import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonths,
  attention,
  cleanLink,
  currentScore,
  daysBetween,
  emptyState,
  frameworkStats,
  getPosture,
  isValidDate,
  matchesRequirement,
  nextReview,
  normalizeControl,
  normalizeRisk,
  normalizeState,
  parseRequirementLines,
  postureSummary,
  removeControl,
  reqKey,
  setPosture,
  riskLevel,
  setAssessment,
  splitKey,
  toggleMapping,
} from '../app/model.js';

const fw = {
  id: 'demo',
  short: 'Demo',
  name: 'Demo framework',
  groups: [{ id: 'g', name: 'G' }],
  requirements: [
    { id: 'R1', group: 'g', title: 'Access is reviewed', text: 'Review who has access.' },
    { id: 'R2', group: 'g', title: 'Backups are tested', text: '' },
    { id: 'R3', group: 'g', title: 'Fire safety', text: '' },
    { id: 'R4', group: 'g', title: 'Training', text: '' },
  ],
};

test('dates: validity, month arithmetic at month ends, day differences', () => {
  assert.equal(isValidDate('2026-02-29'), false);
  assert.equal(isValidDate('2028-02-29'), true);
  assert.equal(isValidDate('2026-13-01'), false);
  assert.equal(isValidDate(20260101), false);
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28');
  assert.equal(addMonths('2026-05-15', -6), '2025-11-15');
  assert.equal(daysBetween('2026-12-20', '2027-01-01'), 12);
  assert.equal(daysBetween('2026-03-01', '2026-02-27'), -2);
});

test('keys split at the first colon only', () => {
  assert.equal(reqKey('gdpr', 'Art. 5(1)'), 'gdpr:Art. 5(1)');
  assert.deepEqual(splitKey('hipaa:164.308(a)(1)(ii)(A)'), ['hipaa', '164.308(a)(1)(ii)(A)']);
});

test('only http(s) links survive cleaning', () => {
  assert.equal(cleanLink('https://example.com/a b'), 'https://example.com/a%20b');
  assert.equal(cleanLink('javascript:alert(1)'), '');
  assert.equal(cleanLink('data:text/html,hi'), '');
  assert.equal(cleanLink('not a url'), '');
  assert.equal(cleanLink(''), '');
});

test('readiness leaves not-applicable requirements out and counts coverage by controls in place', () => {
  const s = emptyState();
  setAssessment(s, 'demo:R1', { status: 'implemented' });
  setAssessment(s, 'demo:R2', { status: 'in-progress' });
  setAssessment(s, 'demo:R3', { status: 'not-applicable' });
  s.controls.push(normalizeControl({ name: 'Access reviews', status: 'in-place', maps: ['demo:R1', 'demo:R3'] }).control);
  s.controls.push(normalizeControl({ name: 'Backups', status: 'planned', maps: ['demo:R2'] }).control);
  const st = frameworkStats(fw, s);
  assert.equal(st.total, 4);
  assert.equal(st.applicable, 3);
  assert.equal(st.na, 1);
  assert.equal(st.done, 1);
  assert.equal(st.inProgress, 1);
  assert.equal(st.notStarted, 1);
  assert.equal(st.readiness, 1 / 3);
  assert.equal(st.mapped, 2); // R1 and R2 (R3 is not applicable)
  assert.equal(st.covered, 1); // only R1 has a control in place
});

test('a blank assessment is dropped rather than stored', () => {
  const s = emptyState();
  setAssessment(s, 'demo:R1', { owner: 'Sam' });
  assert.ok(s.reqs['demo:R1']);
  setAssessment(s, 'demo:R1', { owner: '' });
  assert.equal(s.reqs['demo:R1'], undefined);
});

test('mappings toggle, and removing a control unlinks it from risks', () => {
  const s = emptyState();
  const { control } = normalizeControl({ id: 'c1', name: 'MFA' });
  s.controls.push(control);
  s.risks.push(normalizeRisk({ title: 'Phishing', controls: ['c1'] }).risk);
  assert.equal(toggleMapping(s, 'c1', 'demo:R1', true), true);
  assert.equal(toggleMapping(s, 'c1', 'demo:R1', true), false, 'already linked');
  assert.deepEqual(s.controls[0].maps, ['demo:R1']);
  assert.equal(toggleMapping(s, 'c1', 'demo:R1', false), true);
  removeControl(s, 'c1');
  assert.equal(s.controls.length, 0);
  assert.deepEqual(s.risks[0].controls, []);
});

test('reviews: never reviewed is due now, otherwise last review plus the cadence', () => {
  const today = '2026-12-20';
  assert.equal(nextReview({ frequency: 'quarterly', lastReviewed: '' }, today), today);
  assert.equal(nextReview({ frequency: 'quarterly', lastReviewed: '2026-11-30' }, today), '2027-02-28');
  assert.equal(nextReview({ frequency: 'none', lastReviewed: '2026-01-01' }, today), null);
});

test('risk levels and the current score prefer the residual score once assessed', () => {
  assert.equal(riskLevel(4), 'low');
  assert.equal(riskLevel(5), 'medium');
  assert.equal(riskLevel(10), 'high');
  assert.equal(riskLevel(15), 'critical');
  assert.equal(currentScore({ likelihood: 4, impact: 5, residualLikelihood: 0, residualImpact: 0 }), 20);
  assert.equal(currentScore({ likelihood: 4, impact: 5, residualLikelihood: 2, residualImpact: 3 }), 6);
});

test('normalizeRisk clamps scores and keeps 0 for "not assessed"', () => {
  const { risk } = normalizeRisk({ title: ' Flood ', likelihood: 9, impact: '2', residualLikelihood: 0, residualImpact: 7, treatment: 'ignore' });
  assert.equal(risk.title, 'Flood');
  assert.equal(risk.likelihood, 3); // out of range → middle
  assert.equal(risk.impact, 2);
  assert.equal(risk.residualLikelihood, 0);
  assert.equal(risk.residualImpact, 0);
  assert.equal(risk.treatment, 'mitigate');
  assert.equal(normalizeRisk({ title: '' }).error, 'a risk has no title');
});

test('attention lists overdue and upcoming work, most urgent first, only for frameworks turned on', () => {
  const today = '2026-12-20';
  const s = emptyState();
  s.frameworks = ['demo'];
  setAssessment(s, 'demo:R1', { status: 'in-progress', due: '2026-12-15' });
  setAssessment(s, 'demo:R2', { status: 'implemented', due: '2026-12-01' }); // done: ignored
  setAssessment(s, 'demo:R4', { status: 'not-started', due: '2027-06-01' }); // too far away
  setAssessment(s, 'demo:R3', { evidence: [{ name: 'Fire cert', expires: '2026-12-25' }] });
  s.controls.push(normalizeControl({ id: 'c1', name: 'Backups', status: 'in-place', frequency: 'monthly', lastReviewed: '2026-11-25' }).control);
  s.controls.push(normalizeControl({ id: 'c2', name: 'Planned thing', status: 'planned', frequency: 'monthly' }).control);
  s.risks.push(normalizeRisk({ title: 'Ransomware', likelihood: 4, impact: 5, treatment: 'mitigate' }).risk);
  s.risks.push(normalizeRisk({ title: 'Minor', likelihood: 1, impact: 2 }).risk);
  const items = attention(s, [fw], today);
  assert.deepEqual(
    items.map((i) => [i.kind, i.days]),
    [
      ['requirement', -5],
      ['review', 5],
      ['evidence', 5],
      ['unmitigated', Infinity],
    ],
  );
  assert.equal(items[0].tone, 'danger');
  s.frameworks = [];
  assert.equal(attention(s, [fw], today).filter((i) => i.kind === 'requirement').length, 0);
});

test('requirement search matches every word across id, title, text, owner and linked controls', () => {
  const r = fw.requirements[0];
  assert.equal(matchesRequirement(r, null, { query: 'review access' }), true);
  assert.equal(matchesRequirement(r, null, { query: 'r1' }), true);
  assert.equal(matchesRequirement(r, { status: 'implemented', owner: 'Priya' }, { query: 'priya', status: 'implemented' }), true);
  assert.equal(matchesRequirement(r, { status: 'implemented' }, { status: 'in-progress' }), false);
  assert.equal(matchesRequirement(r, null, { query: 'mfa' }, [{ code: 'IAM-01', name: 'MFA' }]), true);
});

test('pasted requirement lines become ids, titles, descriptions and groups', () => {
  const { groups, requirements } = parseRequirementLines(
    '1.1 Firewall rules are documented\n\n1.2: Default passwords changed | Before anything goes live\nSection: Access\nA.7 Least privilege\nEveryone is trained\n1.1 Duplicate id',
  );
  assert.deepEqual(groups.map((g) => g.name), ['Requirements', 'Access']);
  assert.deepEqual(
    requirements.map((r) => [r.id, r.title, r.text, r.group]),
    [
      ['1.1', 'Firewall rules are documented', '', 'g0'],
      ['1.2', 'Default passwords changed', 'Before anything goes live', 'g0'],
      ['A.7', 'Least privilege', '', 'g2'],
      ['4', 'Everyone is trained', '', 'g2'],
      ['1.1-5', 'Duplicate id', '', 'g2'],
    ],
  );
});

test('normalizeState drops bad entries, reports them and never enables unknown frameworks', () => {
  const { state, errors } = normalizeState(
    {
      frameworks: ['soc2', 'made-up', 'soc2'],
      org: { name: '  Acme  ' },
      reqs: { 'soc2:CC6.1': { status: 'implemented', evidence: [{ name: 'x', link: 'javascript:alert(1)' }] }, nonsense: { status: 'implemented' } },
      controls: [{ id: 'c1', name: 'One' }, { id: 'c1', name: 'Duplicate id' }, { name: '' }],
      risks: [{ title: 'R', controls: ['c1', 'gone'] }],
      log: [{ at: 1, text: 'hello' }, { at: 'x', text: 'bad' }],
    },
    ['soc2'],
  );
  assert.deepEqual(state.frameworks, ['soc2']);
  assert.equal(state.org.name, 'Acme');
  assert.equal(state.reqs['soc2:CC6.1'].evidence[0].link, '');
  assert.equal(state.controls.length, 2);
  assert.notEqual(state.controls[0].id, state.controls[1].id);
  assert.deepEqual(state.risks[0].controls, ['c1']);
  assert.equal(state.log.length, 1);
  assert.equal(errors.length, 2); // the unrecognized key and the nameless control
  assert.deepEqual(normalizeState([], []).errors, ['This is not Trustboard data.']);
});

test('posture: have or working toward, cleaned, dropped when blank, and summarized', () => {
  const s = emptyState();
  s.frameworks = ['demo'];
  assert.deepEqual(getPosture(s, 'demo'), { status: 'want', certified: '', expires: '', body: '', target: '', scope: '' });
  setPosture(s, 'demo', { status: 'have', certified: '2026-01-10', expires: '2027-01-09', body: '  Some Body  ', scope: 'x' });
  assert.equal(s.posture.demo.status, 'have');
  assert.equal(s.posture.demo.body, 'Some Body');
  setPosture(s, 'demo', { status: 'nonsense', expires: 'not a date' });
  assert.equal(s.posture.demo.status, 'want');
  assert.equal(s.posture.demo.expires, '');
  setPosture(s, 'demo', { certified: '', body: '', scope: '', target: '' });
  assert.equal(s.posture.demo, undefined, 'a default posture is not stored');

  setPosture(s, 'demo', { status: 'have', expires: '2027-01-15' });
  const sum = postureSummary(s, [fw], '2026-12-20');
  assert.equal(sum.have, 1);
  assert.equal(sum.want, 0);
  assert.deepEqual(sum.renewals.map((r) => [r.framework.id, r.days]), [['demo', 26]]);
  const items = attention(s, [fw], '2026-12-20');
  assert.deepEqual(items.map((i) => [i.kind, i.days, i.ref.type]), [['certificate', 26, 'framework']]);

  setPosture(s, 'demo', { status: 'want', expires: '', target: '2026-12-25' });
  assert.deepEqual(attention(s, [fw], '2026-12-20').map((i) => [i.kind, i.days]), [['target', 5]]);
  assert.equal(postureSummary(s, [fw], '2026-12-20').targets.length, 1);
  s.frameworks = [];
  assert.equal(attention(s, [fw], '2026-12-20').length, 0, 'frameworks turned off are ignored');
});

test('normalizeState keeps posture only for known frameworks', () => {
  const { state } = normalizeState(
    { frameworks: ['soc2'], posture: { soc2: { status: 'have', expires: '2027-03-01' }, ghost: { status: 'have' }, iso27001: { status: 'want' } } },
    ['soc2', 'iso27001'],
  );
  assert.deepEqual(Object.keys(state.posture), ['soc2']);
  assert.equal(state.posture.soc2.expires, '2027-03-01');
});

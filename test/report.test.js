import test from 'node:test';
import assert from 'node:assert/strict';
import { csvCell, controlRows, frameworkRows, riskRows, slug, soaRows, toCsv } from '../app/report.js';
import { emptyState, normalizeControl, normalizeRisk, setAssessment } from '../app/model.js';
import iso from '../app/catalog/iso27001.js';
import soc2 from '../app/catalog/soc2.js';

test('CSV cells are quoted when needed and formulas are neutralized', () => {
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a, b'), '"a, b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
  assert.equal(csvCell('=HYPERLINK("http://evil")'), '"\'=HYPERLINK(""http://evil"")"');
  assert.equal(csvCell('+1'), "'+1");
  assert.equal(csvCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(12), '12');
});

test('toCsv starts with a byte-order mark and uses CRLF', () => {
  const text = toCsv([['a', 'b'], ['1', '2']]);
  assert.equal(text, '\ufeffa,b\r\n1,2\r\n');
});

test('framework export has one row per requirement with status, owner, controls and evidence', () => {
  const s = emptyState();
  setAssessment(s, 'soc2:CC6.1', { status: 'implemented', owner: 'IT', evidence: [{ name: 'MFA report', link: 'https://example.com/r' }] });
  s.controls.push(normalizeControl({ code: 'IAM-01', name: 'MFA', maps: ['soc2:CC6.1'] }).control);
  const rows = frameworkRows(soc2, s);
  assert.equal(rows.length, soc2.requirements.length + 1);
  const row = rows.find((r) => r[2] === 'CC6.1');
  assert.equal(row[4], 'Done');
  assert.equal(row[5], 'IT');
  assert.equal(row[7], 'IAM-01 MFA');
  assert.equal(row[8], 'MFA report <https://example.com/r>');
  assert.equal(rows.find((r) => r[2] === 'CC1.1')[4], 'Not started');
});

test('Statement of Applicability lists the 93 Annex A controls and marks exclusions', () => {
  const s = emptyState();
  setAssessment(s, 'iso27001:A.7.4', { status: 'not-applicable', notes: 'No premises of our own' });
  const rows = soaRows(iso, s);
  assert.equal(rows.length, 94);
  const excluded = rows.find((r) => r[0] === 'A.7.4');
  assert.equal(excluded[2], 'No');
  assert.equal(excluded[4], 'No premises of our own');
  assert.equal(rows.find((r) => r[0] === 'A.5.1')[2], 'Yes');
});

test('control and risk exports', () => {
  const s = emptyState();
  s.controls.push(normalizeControl({ id: 'c1', code: 'BCP-01', name: 'Continuity', status: 'in-place', frequency: 'yearly', lastReviewed: '2026-01-10', maps: ['soc2:A1.2', 'iso27001:A.5.30'] }).control);
  s.risks.push(normalizeRisk({ title: 'Outage', likelihood: 3, impact: 4, residualLikelihood: 2, residualImpact: 2, controls: ['c1'] }).risk);
  s.risks.push(normalizeRisk({ title: 'Breach', likelihood: 5, impact: 5 }).risk);
  const c = controlRows(s, [soc2, iso], '2026-12-20');
  assert.deepEqual(c[1].slice(0, 8), ['BCP-01', 'Continuity', 'In place', '', 'Yearly', '2026-01-10', '2027-01-10', 'SOC 2 A1.2; ISO 27001 A.5.30']);
  const r = riskRows(s);
  assert.equal(r[1][0], 'Breach', 'highest current score first');
  assert.equal(r[2][4], 12);
  assert.equal(r[2][8], 4);
  assert.equal(r[2][9], 'Low');
  assert.equal(r[2][12], 'BCP-01 Continuity');
});

test('slug makes safe file names', () => {
  assert.equal(slug('NIST CSF 2.0'), 'nist-csf-2-0');
  assert.equal(slug('Société / Ünïcode'), 'societe-unicode');
  assert.equal(slug('***'), 'export');
});

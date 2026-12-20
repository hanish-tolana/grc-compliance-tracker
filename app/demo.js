// Sample data for "Try it with sample data": a made-up company partway through SOC 2, ISO 27001 and NIST CSF.
// Generated from a fixed seed, so it looks the same every time.
import { starterControls } from './catalog/starter-controls.js';
import { addDays, addMonths, emptyState, normalizeState, reqKey } from './model.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OWNERS = ['IT lead', 'Head of Engineering', 'Operations', 'People team', 'Privacy lead', 'CTO'];

const RISKS = [
  ['Phishing leads to a stolen staff account', 'Security', 4, 4, 2, 3, ['IAM-01', 'HR-01'], 'Operations'],
  ['Ransomware stops customer services', 'Security', 3, 5, 2, 4, ['DAT-03', 'OPS-02', 'BCP-01'], 'IT lead'],
  ['Former staff keep access to systems', 'Security', 3, 4, 1, 4, ['IAM-03'], 'People team'],
  ['Key supplier suffers a breach of our data', 'Third party', 3, 4, 0, 0, [], 'Operations'],
  ['Unpatched server is exploited', 'Security', 3, 4, 2, 4, ['OPS-01'], 'Head of Engineering'],
  ['Customer data kept longer than needed', 'Privacy', 3, 3, 0, 0, [], 'Privacy lead'],
  ['Cloud region outage', 'Operational', 2, 4, 2, 2, ['BCP-01'], 'Head of Engineering'],
  ['Laptop lost with customer data on it', 'Security', 3, 3, 3, 1, ['DAT-01'], 'IT lead'],
  ['A breach is not reported to regulators in time', 'Legal & regulatory', 2, 5, 0, 0, [], 'CTO'],
];

export function demoState(frameworks, today, now = Date.now()) {
  const rand = seeded(20261220);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const ids = ['nist-csf-2', 'soc2', 'iso27001'];
  const enabled = frameworks.filter((f) => ids.includes(f.id));
  const raw = emptyState();
  raw.org.name = 'Sample Co.';
  raw.frameworks = enabled.map((f) => f.id);
  // Where the company stands: ISO 27001 certified with the renewal coming up, SOC 2 report in progress.
  raw.posture = {
    iso27001: { status: 'have', certified: addDays(today, -320), expires: addDays(today, 45), body: 'Example Certification Ltd.', scope: 'Cloud platform and customer support operations' },
    soc2: { status: 'want', target: addDays(today, 100), scope: 'Type 2 report covering security and availability' },
  };

  // Controls: most in place, a few planned, two needing attention, review dates spread out (some overdue).
  raw.controls = starterControls(enabled, now).map((c, i) => {
    const roll = rand();
    const status = i === 4 || i === 15 ? 'needs-attention' : roll < 0.78 ? 'in-place' : 'planned';
    const months = { monthly: 1, quarterly: 3, 'half-yearly': 6, yearly: 12 }[c.frequency] || 12;
    const ago = Math.floor(rand() * (months * 30 + 25));
    return {
      ...c,
      id: `c-demo-${i + 1}`,
      status,
      owner: pick(OWNERS),
      lastReviewed: status === 'planned' ? '' : addDays(today, -ago),
      evidence:
        status === 'in-place' && rand() < 0.5
          ? [{ id: `ev-c${i}`, name: `${c.name} – evidence pack`, link: '', collected: addDays(today, -ago), expires: addMonths(addDays(today, -ago), months) }]
          : [],
    };
  });

  const inPlace = new Set();
  for (const c of raw.controls) if (c.status === 'in-place') for (const k of c.maps) inPlace.add(k);

  for (const f of enabled) {
    for (const r of f.requirements) {
      const key = reqKey(f.id, r.id);
      const x = rand();
      let status;
      if (inPlace.has(key)) status = x < 0.85 ? 'implemented' : 'in-progress';
      else if (f.id === 'iso27001' && r.group === 'A.7' && x < 0.35) status = 'not-applicable';
      else status = x < 0.3 ? 'implemented' : x < 0.55 ? 'in-progress' : x < 0.62 ? 'not-applicable' : 'not-started';
      const a = { status };
      if (status !== 'not-applicable' && status !== 'not-started' && rand() < 0.6) a.owner = pick(OWNERS);
      if (status === 'in-progress' && rand() < 0.4) a.due = addDays(today, Math.floor(rand() * 75) - 15);
      if (status === 'not-applicable') a.notes = 'Not relevant to how we operate (no on-site data center).';
      raw.reqs[key] = a;
    }
  }

  const byCode = new Map(raw.controls.map((c) => [c.code, c.id]));
  raw.risks = RISKS.map(([title, category, l, i, rl, ri, codes, owner], n) => ({
    id: `r-demo-${n + 1}`,
    title,
    category,
    likelihood: l,
    impact: i,
    residualLikelihood: rl,
    residualImpact: ri,
    treatment: n === 6 ? 'accept' : 'mitigate',
    owner,
    controls: codes.map((c) => byCode.get(c)).filter(Boolean),
    status: 'open',
    reviewDate: addDays(today, Math.floor(rand() * 90) - 20),
  }));

  raw.log = [
    { at: now - 3600e3 * 2, text: 'Marked SOC 2 CC6.1 as Done' },
    { at: now - 3600e3 * 26, text: 'Reviewed IAM-02 Access approval and regular access reviews' },
    { at: now - 3600e3 * 50, text: 'Added risk “Former staff keep access to systems”' },
    { at: now - 3600e3 * 98, text: 'Turned on ISO/IEC 27001:2022' },
  ];

  return normalizeState(raw, frameworks.map((f) => f.id), now).state;
}

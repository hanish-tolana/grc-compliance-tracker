// Spreadsheet (CSV) exports: requirement status per framework, an ISO 27001 Statement of Applicability,
// the control library, the risk register and where you stand with each framework. Pure functions, so they are tested without a browser.
import {
  CONTROL_STATUS_LABEL,
  FREQUENCY_LABEL,
  IMPACT_LABEL,
  LIKELIHOOD_LABEL,
  POSTURE_LABEL,
  RISK_LEVEL_LABEL,
  STATUS_LABEL,
  TREATMENT_LABEL,
  controlsByRequirement,
  currentScore,
  frameworkStats,
  getPosture,
  nextReview,
  reqKey,
  riskLevel,
  riskScore,
  splitKey,
} from './model.js';

/**
 * One CSV cell. A value starting with = + - @ (or a tab or carriage return) would run as a formula when the
 * file is opened in a spreadsheet, so it gets a leading apostrophe, as OWASP recommends.
 */
export function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV text with a byte-order mark, so Excel opens accented letters correctly. */
export function toCsv(rows) {
  return `\ufeff${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

const controlLabel = (c) => (c.code ? `${c.code} ${c.name}` : c.name);
const groupName = (framework, id) => framework.groups.find((g) => g.id === id)?.name || id;

export function frameworkRows(framework, state, byReq = controlsByRequirement(state)) {
  const rows = [['Framework', 'Group', 'Requirement', 'Title', 'Status', 'Owner', 'Due', 'Controls', 'Evidence', 'Notes']];
  for (const r of framework.requirements) {
    const key = reqKey(framework.id, r.id);
    const a = state.reqs[key];
    rows.push([
      framework.short,
      groupName(framework, r.group),
      r.id,
      r.title,
      STATUS_LABEL[a?.status || 'not-started'],
      a?.owner || '',
      a?.due || '',
      (byReq.get(key) || []).map(controlLabel).join('; '),
      (a?.evidence || []).map((e) => (e.link ? `${e.name} <${e.link}>` : e.name)).join('; '),
      a?.notes || '',
    ]);
  }
  return rows;
}

/** ISO/IEC 27001 Statement of Applicability: every Annex A control, whether it applies, and why. */
export function soaRows(iso, state, byReq = controlsByRequirement(state)) {
  const rows = [['Annex A control', 'Our name for it', 'Applicable', 'Status', 'Justification and notes', 'Implemented by', 'Evidence']];
  for (const r of iso.requirements.filter((x) => x.id.startsWith('A.'))) {
    const key = reqKey(iso.id, r.id);
    const a = state.reqs[key];
    const status = a?.status || 'not-started';
    rows.push([
      r.id,
      r.title,
      status === 'not-applicable' ? 'No' : 'Yes',
      status === 'not-applicable' ? '' : STATUS_LABEL[status],
      a?.notes || '',
      (byReq.get(key) || []).map(controlLabel).join('; '),
      (a?.evidence || []).map((e) => e.name).join('; '),
    ]);
  }
  return rows;
}

export function controlRows(state, frameworks, today) {
  const fw = new Map(frameworks.map((f) => [f.id, f]));
  const rows = [['Code', 'Control', 'Status', 'Owner', 'Review', 'Last reviewed', 'Next review', 'Covers', 'Description']];
  for (const c of state.controls) {
    rows.push([
      c.code,
      c.name,
      CONTROL_STATUS_LABEL[c.status],
      c.owner,
      FREQUENCY_LABEL[c.frequency],
      c.lastReviewed,
      c.status === 'planned' ? '' : nextReview(c, today) || '',
      c.maps
        .map((k) => {
          const [fid, rid] = splitKey(k);
          return `${fw.get(fid)?.short || fid} ${rid}`;
        })
        .join('; '),
      c.description,
    ]);
  }
  return rows;
}

export function riskRows(state) {
  const byId = new Map(state.controls.map((c) => [c.id, c]));
  const rows = [
    [
      'Risk',
      'Category',
      'Likelihood',
      'Impact',
      'Score',
      'Level',
      'Residual likelihood',
      'Residual impact',
      'Residual score',
      'Current level',
      'Treatment',
      'Owner',
      'Controls',
      'Status',
      'Next review',
      'Description',
    ],
  ];
  const sorted = [...state.risks].sort((a, b) => currentScore(b) - currentScore(a));
  for (const r of sorted) {
    const inherent = riskScore(r.likelihood, r.impact);
    const residual = r.residualLikelihood && r.residualImpact ? riskScore(r.residualLikelihood, r.residualImpact) : '';
    rows.push([
      r.title,
      r.category,
      `${r.likelihood} ${LIKELIHOOD_LABEL[r.likelihood]}`,
      `${r.impact} ${IMPACT_LABEL[r.impact]}`,
      inherent,
      RISK_LEVEL_LABEL[riskLevel(inherent)],
      r.residualLikelihood ? `${r.residualLikelihood} ${LIKELIHOOD_LABEL[r.residualLikelihood]}` : '',
      r.residualImpact ? `${r.residualImpact} ${IMPACT_LABEL[r.residualImpact]}` : '',
      residual,
      RISK_LEVEL_LABEL[riskLevel(currentScore(r))],
      TREATMENT_LABEL[r.treatment],
      r.owner,
      r.controls.map((id) => byId.get(id)).filter(Boolean).map(controlLabel).join('; '),
      r.status === 'closed' ? 'Closed' : 'Open',
      r.reviewDate,
      r.description,
    ]);
  }
  return rows;
}

/** A safe file name part: "NIST CSF 2.0" → "nist-csf-2-0". */
export function slug(s) {
  return (
    String(s)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'export'
  );
}

/** Where the organization stands with each framework turned on: have it or working toward it, dates and progress. */
export function postureRows(state, frameworks, byReq = controlsByRequirement(state)) {
  const rows = [['Framework', 'Status', 'Certified or attested', 'Expires', 'Certification body or auditor', 'Target date', 'Done', 'Requirements', 'Scope']];
  for (const f of frameworks) {
    if (!state.frameworks.includes(f.id)) continue;
    const p = getPosture(state, f.id);
    const s = frameworkStats(f, state, byReq);
    rows.push([f.name, POSTURE_LABEL[p.status], p.certified, p.expires, p.body, p.target, `${Math.round(s.readiness * 100)}%`, `${s.done} of ${s.applicable}`, p.scope]);
  }
  return rows;
}

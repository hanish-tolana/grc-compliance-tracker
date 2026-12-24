// Covenara's data model and every number shown on screen. Pure functions: no DOM, no storage,
// so the same code runs in the browser, the desktop app and the tests.

export const DATA_VERSION = 1;

/* ------------------------------------------------------------------ vocabularies */

export const STATUSES = ['not-started', 'in-progress', 'implemented', 'not-applicable'];
export const STATUS_LABEL = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  implemented: 'Done',
  'not-applicable': 'Not applicable',
};

export const CONTROL_STATUSES = ['planned', 'in-place', 'needs-attention'];
export const CONTROL_STATUS_LABEL = { planned: 'Planned', 'in-place': 'In place', 'needs-attention': 'Needs attention' };

/** Review cadence, in months. */
export const FREQUENCIES = { none: 0, monthly: 1, quarterly: 3, 'half-yearly': 6, yearly: 12 };
export const FREQUENCY_LABEL = {
  none: 'No set review',
  monthly: 'Monthly',
  quarterly: 'Every 3 months',
  'half-yearly': 'Every 6 months',
  yearly: 'Yearly',
};

export const TREATMENTS = ['mitigate', 'accept', 'transfer', 'avoid'];
export const TREATMENT_LABEL = { mitigate: 'Reduce it', accept: 'Accept it', transfer: 'Transfer it', avoid: 'Avoid it' };
export const RISK_CATEGORIES = [
  'Security',
  'Privacy',
  'Operational',
  'Third party',
  'Legal & regulatory',
  'Financial',
  'People',
  'Other',
];
export const LIKELIHOOD_LABEL = ['', 'Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain'];
export const IMPACT_LABEL = ['', 'Minor', 'Moderate', 'Significant', 'Major', 'Severe'];

/** How far ahead "coming up" looks, in days. */
export const SOON_DAYS = 30;

/**
 * Where the organization stands with a framework as a whole: working toward it, or already there
 * (certified, attested, assessed or simply compliant). Kept separate from the requirement statuses,
 * which say how much of the work is done.
 */
export const POSTURES = ['want', 'have'];
export const POSTURE_LABEL = { want: 'Working toward it', have: 'We have it' };
/** How far ahead a certificate or attestation expiry is flagged, in days. */
export const CERT_SOON_DAYS = 90;

export const LIMITS = {
  customFrameworks: 20,
  customRequirements: 1000,
  controls: 1000,
  risks: 1000,
  evidence: 50,
  maps: 500,
  log: 200,
};

/* ------------------------------------------------------------------ dates ("YYYY-MM-DD", no timezone) */

const DAY_MS = 86400000;
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad = (n, w = 2) => String(n).padStart(w, '0');

export function isValidDate(s) {
  if (typeof s !== 'string') return false;
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  return y >= 1 && mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

const toUTC = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Today in the user's own timezone. */
export function todayLocal(now = new Date()) {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(s, n) {
  const t = new Date(toUTC(s) + n * DAY_MS);
  return `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Adds months, keeping the day where it exists (Jan 31 + 1 month → Feb 28 or 29). */
export function addMonths(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${pad(ny, 4)}-${pad(nm)}-${pad(Math.min(d, daysInMonth(ny, nm)))}`;
}

/** Whole days from a to b (negative when b is earlier). */
export function daysBetween(a, b) {
  return Math.round((toUTC(b) - toUTC(a)) / DAY_MS);
}

/* ------------------------------------------------------------------ keys */

/** A requirement is addressed as "framework:requirement", e.g. "soc2:CC6.1". Framework ids have no colon. */
export const reqKey = (frameworkId, reqId) => `${frameworkId}:${reqId}`;

export function splitKey(key) {
  const i = key.indexOf(':');
  return i < 0 ? [key, ''] : [key.slice(0, i), key.slice(i + 1)];
}

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const KEY_RE = /^[a-z0-9-]{1,64}:[^\s:][^:]{0,79}$/;

export function newId(prefix = '') {
  const raw = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix + raw;
}

/* ------------------------------------------------------------------ cleaning (forms, storage and backup files) */

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const text = (v, max) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').slice(0, max) : '');
const date = (v) => (isValidDate(v) ? v : '');
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);
const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);
const level = (v, allowZero = false) => {
  const n = Math.round(Number(v));
  if (allowZero && (v === 0 || v === null || v === undefined || v === '')) return 0;
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : allowZero ? 0 : 3;
};

/** Only web links: a "javascript:" or "data:" link in a shared backup must never become clickable. */
export function cleanLink(v) {
  const s = str(v, 2000);
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

export function normalizeEvidence(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const name = str(raw.name, 160);
    if (!name) continue;
    out.push({
      id: typeof raw.id === 'string' && ID_RE.test(raw.id) ? raw.id : newId('ev-'),
      name,
      link: cleanLink(raw.link),
      collected: date(raw.collected),
      expires: date(raw.expires),
    });
    if (out.length >= LIMITS.evidence) break;
  }
  return out;
}

export function normalizeAssessment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    status: oneOf(raw.status, STATUSES, 'not-started'),
    owner: str(raw.owner, 80),
    due: date(raw.due),
    notes: text(raw.notes, 4000),
    evidence: normalizeEvidence(raw.evidence),
    updatedAt: num(raw.updatedAt, 0),
  };
}

/** True when an assessment holds nothing worth saving (so it can be dropped). */
export function isBlankAssessment(a) {
  return !a || (a.status === 'not-started' && !a.owner && !a.due && !a.notes && a.evidence.length === 0);
}

export function normalizeControl(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object') return { error: 'not an object' };
  const name = str(raw.name, 120);
  if (!name) return { error: 'a control has no name' };
  const maps = Array.isArray(raw.maps) ? raw.maps.filter((k) => typeof k === 'string' && KEY_RE.test(k)) : [];
  return {
    control: {
      id: typeof raw.id === 'string' && ID_RE.test(raw.id) ? raw.id : newId('c-'),
      code: str(raw.code, 20),
      name,
      description: text(raw.description, 4000),
      owner: str(raw.owner, 80),
      status: oneOf(raw.status, CONTROL_STATUSES, 'planned'),
      frequency: Object.hasOwn(FREQUENCIES, raw.frequency) ? raw.frequency : 'yearly',
      lastReviewed: date(raw.lastReviewed),
      maps: [...new Set(maps)].slice(0, LIMITS.maps),
      evidence: normalizeEvidence(raw.evidence),
      createdAt: num(raw.createdAt, now),
      updatedAt: num(raw.updatedAt, now),
    },
  };
}

export function normalizeRisk(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object') return { error: 'not an object' };
  const title = str(raw.title, 160);
  if (!title) return { error: 'a risk has no title' };
  const ids = Array.isArray(raw.controls) ? raw.controls.filter((id) => typeof id === 'string' && ID_RE.test(id)) : [];
  return {
    risk: {
      id: typeof raw.id === 'string' && ID_RE.test(raw.id) ? raw.id : newId('r-'),
      title,
      description: text(raw.description, 4000),
      category: oneOf(raw.category, RISK_CATEGORIES, 'Other'),
      likelihood: level(raw.likelihood),
      impact: level(raw.impact),
      // 0 = not assessed yet
      residualLikelihood: level(raw.residualLikelihood, true),
      residualImpact: level(raw.residualImpact, true),
      treatment: oneOf(raw.treatment, TREATMENTS, 'mitigate'),
      owner: str(raw.owner, 80),
      controls: [...new Set(ids)].slice(0, LIMITS.maps),
      status: raw.status === 'closed' ? 'closed' : 'open',
      reviewDate: date(raw.reviewDate),
      createdAt: num(raw.createdAt, now),
      updatedAt: num(raw.updatedAt, now),
    },
  };
}

export function normalizeCustomFramework(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'not an object' };
  const name = str(raw.name, 80);
  if (!name) return { error: 'a custom framework has no name' };
  const id = typeof raw.id === 'string' && /^custom-[a-z0-9-]{1,48}$/.test(raw.id) ? raw.id : `custom-${newId().slice(0, 8)}`;
  const groups = [];
  const seenGroups = new Set();
  for (const g of Array.isArray(raw.groups) ? raw.groups : []) {
    const gid = str(g?.id, 40);
    if (!gid || seenGroups.has(gid)) continue;
    seenGroups.add(gid);
    groups.push({ id: gid, name: str(g.name, 80) || gid, description: str(g.description, 300) });
  }
  if (!groups.length) groups.push({ id: 'all', name: 'Requirements', description: '' });
  const requirements = [];
  const seenReqs = new Set();
  for (const r of Array.isArray(raw.requirements) ? raw.requirements : []) {
    const rid = str(r?.id, 40).replace(/:/g, '-');
    const title = str(r?.title, 120);
    if (!rid || !title || seenReqs.has(rid)) continue;
    seenReqs.add(rid);
    requirements.push({
      id: rid,
      group: seenGroups.has(r.group) ? r.group : groups[0].id,
      section: '',
      sectionName: '',
      title,
      text: text(r.text, 2000),
    });
    if (requirements.length >= LIMITS.customRequirements) break;
  }
  return {
    framework: {
      id,
      name,
      short: str(raw.short, 14) || name.slice(0, 14),
      publisher: 'You',
      version: str(raw.version, 40),
      url: cleanLink(raw.url),
      wording: 'custom',
      note: 'A framework you added yourself.',
      custom: true,
      groups,
      requirements,
    },
  };
}

/** A first word that looks like a requirement id: has a digit, e.g. "1.2", "A.5.1", "CC6.1", "Req-3". */
const LINE_ID_RE = /^[A-Za-z]{0,8}[-.]?\d[\w.()/-]{0,30}$/;

/**
 * Reads pasted requirement lines for a custom framework:
 *   "1.1 Firewall rules are documented"     → id 1.1
 *   "1.2 Title | longer description"         → with a description
 *   "Section: Access control"                → starts a new group
 * Lines without an id are numbered.
 */
export function parseRequirementLines(input) {
  const groups = [];
  const requirements = [];
  let group = null;
  let n = 0;
  const used = new Set();
  for (const raw of String(input || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const section = /^(section|group)\s*:\s*(.+)$/i.exec(line);
    if (section) {
      group = { id: `g${groups.length + 1}`, name: section[2].trim().slice(0, 80) };
      groups.push(group);
      continue;
    }
    if (!group) {
      group = { id: 'g0', name: 'Requirements' };
      groups.push(group);
    }
    n += 1;
    const [word, ...rest] = line.split(/\s+/);
    const first = word.replace(/[:.,;]+$/, ''); // "1.2:" and "A.5." are ids too
    const hasId = first !== '' && LINE_ID_RE.test(first) && rest.length > 0;
    let id = hasId ? first : String(n);
    const body = hasId ? rest.join(' ').replace(/^[-–—:|]\s*/, '') : line;
    while (used.has(id)) id = `${id}-${n}`;
    used.add(id);
    const [title, ...more] = body.split(/\s+\|\s+/);
    requirements.push({ id: id.replace(/:/g, '-'), group: group.id, title: title.slice(0, 120), text: more.join(' | ').slice(0, 2000) });
  }
  return { groups: groups.filter((g) => requirements.some((r) => r.group === g.id)), requirements };
}

export function emptyState() {
  return { version: DATA_VERSION, org: { name: '' }, frameworks: [], custom: [], posture: {}, reqs: {}, controls: [], risks: [], log: [], meta: {} };
}

/** Cleans one framework's posture record. Returns null when there is nothing worth keeping. */
export function normalizePosture(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const p = {
    status: oneOf(raw.status, POSTURES, 'want'),
    certified: date(raw.certified), // date of the certificate, report or assessment
    expires: date(raw.expires), // when it has to be renewed
    body: str(raw.body, 120), // certification body, auditor or assessor
    target: date(raw.target), // when you want to be there (for "working toward it")
    scope: text(raw.scope, 500), // what the certificate or program covers
  };
  return p;
}

export function isBlankPosture(p) {
  return !p || (p.status === 'want' && !p.certified && !p.expires && !p.body && !p.target && !p.scope);
}

/**
 * Cleans a whole saved state or backup file. Returns { state, errors }: errors lists what had to be dropped,
 * so the caller can keep a copy of the original instead of silently losing it.
 * builtInIds: ids of the bundled frameworks, so an unknown framework id is not enabled.
 */
export function normalizeState(raw, builtInIds = [], now = Date.now()) {
  const errors = [];
  const state = emptyState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { state, errors: ['This is not Covenara data.'] };

  state.org.name = str(raw.org?.name, 120);
  state.meta = raw.meta && typeof raw.meta === 'object' && !Array.isArray(raw.meta) ? { ...raw.meta } : {};

  for (const f of Array.isArray(raw.custom) ? raw.custom.slice(0, LIMITS.customFrameworks) : []) {
    const { framework, error } = normalizeCustomFramework(f);
    if (framework && !state.custom.some((c) => c.id === framework.id)) state.custom.push(framework);
    else if (error) errors.push(error);
  }

  const known = new Set([...builtInIds, ...state.custom.map((c) => c.id)]);
  for (const id of Array.isArray(raw.frameworks) ? raw.frameworks : []) {
    if (typeof id === 'string' && known.has(id) && !state.frameworks.includes(id)) state.frameworks.push(id);
  }

  if (raw.posture && typeof raw.posture === 'object' && !Array.isArray(raw.posture)) {
    for (const [id, value] of Object.entries(raw.posture)) {
      if (!known.has(id)) continue;
      const p = normalizePosture(value);
      if (p && !isBlankPosture(p)) state.posture[id] = p;
    }
  }

  if (raw.reqs && typeof raw.reqs === 'object' && !Array.isArray(raw.reqs)) {
    for (const [key, value] of Object.entries(raw.reqs)) {
      if (!KEY_RE.test(key)) {
        errors.push(`an assessment for "${key.slice(0, 40)}" was not recognized`);
        continue;
      }
      const a = normalizeAssessment(value);
      if (a && !isBlankAssessment(a)) state.reqs[key] = a;
    }
  }

  const controlIds = new Set();
  for (const c of Array.isArray(raw.controls) ? raw.controls : []) {
    const { control, error } = normalizeControl(c, now);
    if (!control) {
      errors.push(error);
      continue;
    }
    if (controlIds.has(control.id)) control.id = newId('c-');
    controlIds.add(control.id);
    state.controls.push(control);
    if (state.controls.length >= LIMITS.controls) break;
  }

  const riskIds = new Set();
  for (const r of Array.isArray(raw.risks) ? raw.risks : []) {
    const { risk, error } = normalizeRisk(r, now);
    if (!risk) {
      errors.push(error);
      continue;
    }
    if (riskIds.has(risk.id)) risk.id = newId('r-');
    riskIds.add(risk.id);
    risk.controls = risk.controls.filter((id) => controlIds.has(id));
    state.risks.push(risk);
    if (state.risks.length >= LIMITS.risks) break;
  }

  for (const e of Array.isArray(raw.log) ? raw.log : []) {
    if (e && Number.isFinite(e.at) && typeof e.text === 'string' && e.text.trim()) {
      state.log.push({ at: e.at, text: str(e.text, 200) });
    }
  }
  state.log = state.log.sort((a, b) => b.at - a.at).slice(0, LIMITS.log);
  return { state, errors };
}

/* ------------------------------------------------------------------ changes */

/** Adds a line to the activity history (newest first, capped). */
export function addLog(state, line, now = Date.now()) {
  state.log.unshift({ at: now, text: String(line).slice(0, 200) });
  if (state.log.length > LIMITS.log) state.log.length = LIMITS.log;
}

export function getPosture(state, frameworkId) {
  return state.posture?.[frameworkId] || { status: 'want', certified: '', expires: '', body: '', target: '', scope: '' };
}

/** Merges a change into a framework's posture, dropping the record again when it is back to the default. */
export function setPosture(state, frameworkId, patch) {
  if (!state.posture) state.posture = {};
  const next = normalizePosture({ ...getPosture(state, frameworkId), ...patch });
  if (isBlankPosture(next)) delete state.posture[frameworkId];
  else state.posture[frameworkId] = next;
  return next;
}

/**
 * The whole-board picture: how many frameworks you have, how many you are working toward, and the
 * certificates coming up for renewal (soonest first).
 */
export function postureSummary(state, frameworks, today, soon = CERT_SOON_DAYS) {
  const out = { have: 0, want: 0, renewals: [], targets: [] };
  for (const f of frameworks) {
    if (!state.frameworks.includes(f.id)) continue;
    const p = getPosture(state, f.id);
    if (p.status === 'have') {
      out.have += 1;
      if (p.expires) {
        const days = daysBetween(today, p.expires);
        if (days <= soon) out.renewals.push({ framework: f, days, date: p.expires });
      }
    } else {
      out.want += 1;
      if (p.target) out.targets.push({ framework: f, days: daysBetween(today, p.target), date: p.target });
    }
  }
  out.renewals.sort((a, b) => a.days - b.days);
  out.targets.sort((a, b) => a.days - b.days);
  return out;
}

export function getAssessment(state, key) {
  return state.reqs[key] || { status: 'not-started', owner: '', due: '', notes: '', evidence: [], updatedAt: 0 };
}

/** Merges a change into one requirement's assessment, dropping it again when it becomes blank. */
export function setAssessment(state, key, patch, now = Date.now()) {
  const next = normalizeAssessment({ ...getAssessment(state, key), ...patch, updatedAt: now });
  if (isBlankAssessment(next)) delete state.reqs[key];
  else state.reqs[key] = next;
  return next;
}

/** Removes a control everywhere it is referenced. */
export function removeControl(state, id) {
  state.controls = state.controls.filter((c) => c.id !== id);
  for (const r of state.risks) r.controls = r.controls.filter((c) => c !== id);
}

/** Links or unlinks a requirement and a control (the link is stored on the control). */
export function toggleMapping(state, controlId, key, on, now = Date.now()) {
  const c = state.controls.find((x) => x.id === controlId);
  if (!c) return false;
  const has = c.maps.includes(key);
  if (on && !has) {
    if (c.maps.length >= LIMITS.maps) return false;
    c.maps.push(key);
  } else if (!on && has) c.maps = c.maps.filter((k) => k !== key);
  else return false;
  c.updatedAt = now;
  return true;
}

/* ------------------------------------------------------------------ numbers */

/** requirement key → controls that cover it. */
export function controlsByRequirement(state) {
  const map = new Map();
  for (const c of state.controls) {
    for (const k of c.maps) {
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(c);
    }
  }
  return map;
}

/**
 * Progress for one framework.
 * readiness = done ÷ requirements that apply (a requirement marked "not applicable" leaves the count).
 * covered = requirements with at least one control that is in place.
 */
export function frameworkStats(framework, state, byReq = controlsByRequirement(state)) {
  const s = { total: 0, applicable: 0, done: 0, inProgress: 0, notStarted: 0, na: 0, covered: 0, mapped: 0, readiness: 0 };
  for (const r of framework.requirements) {
    const key = reqKey(framework.id, r.id);
    const status = state.reqs[key]?.status || 'not-started';
    s.total += 1;
    if (status === 'not-applicable') {
      s.na += 1;
      continue;
    }
    s.applicable += 1;
    if (status === 'implemented') s.done += 1;
    else if (status === 'in-progress') s.inProgress += 1;
    else s.notStarted += 1;
    const controls = byReq.get(key) || [];
    if (controls.length) s.mapped += 1;
    if (controls.some((c) => c.status === 'in-place')) s.covered += 1;
  }
  s.readiness = s.applicable ? s.done / s.applicable : 0;
  return s;
}

/** Progress for each group (Function, category, clause…) of a framework. */
export function groupStats(framework, state) {
  const out = new Map(framework.groups.map((g) => [g.id, { total: 0, applicable: 0, done: 0 }]));
  for (const r of framework.requirements) {
    const g = out.get(r.group);
    if (!g) continue;
    const status = state.reqs[reqKey(framework.id, r.id)]?.status || 'not-started';
    g.total += 1;
    if (status !== 'not-applicable') g.applicable += 1;
    if (status === 'implemented') g.done += 1;
  }
  return out;
}

export function nextReview(control, today) {
  const months = FREQUENCIES[control.frequency] || 0;
  if (!months) return null;
  if (!control.lastReviewed) return today; // never reviewed: due now
  return addMonths(control.lastReviewed, months);
}

export const riskScore = (likelihood, impact) => likelihood * impact;

export function riskLevel(score) {
  if (score >= 15) return 'critical';
  if (score >= 10) return 'high';
  if (score >= 5) return 'medium';
  return 'low';
}
export const RISK_LEVEL_LABEL = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };

/** The score that counts now: residual when it has been assessed, otherwise inherent. */
export function currentScore(risk) {
  return risk.residualLikelihood && risk.residualImpact
    ? riskScore(risk.residualLikelihood, risk.residualImpact)
    : riskScore(risk.likelihood, risk.impact);
}

/**
 * Everything that needs a look, most urgent first: overdue and upcoming deadlines, reviews, expiring evidence,
 * and serious risks with nothing reducing them. Each entry: { kind, tone, days, date, title, detail, ref }.
 */
export function attention(state, frameworks, today, soon = SOON_DAYS) {
  const out = [];
  const enabled = frameworks.filter((f) => state.frameworks.includes(f.id));
  const fwById = new Map(frameworks.map((f) => [f.id, f]));
  const reqTitle = (key) => {
    const [fid, rid] = splitKey(key);
    const f = fwById.get(fid);
    const r = f?.requirements.find((x) => x.id === rid);
    return { f, r, label: r ? `${f.short} ${r.id} · ${r.title}` : key };
  };
  const push = (entry) => {
    entry.tone = entry.days < 0 ? 'danger' : entry.days <= 7 ? 'warn' : 'info';
    out.push(entry);
  };
  const evidenceCheck = (list, owner, ref) => {
    for (const ev of list) {
      if (!ev.expires) continue;
      const days = daysBetween(today, ev.expires);
      if (days > soon) continue;
      push({ kind: 'evidence', days, date: ev.expires, title: ev.name, detail: owner, ref });
    }
  };

  for (const [key, a] of Object.entries(state.reqs)) {
    const { f, r, label } = reqTitle(key);
    if (!f || !r || !enabled.includes(f)) continue;
    if (a.due && a.status !== 'implemented' && a.status !== 'not-applicable') {
      const days = daysBetween(today, a.due);
      if (days <= soon) push({ kind: 'requirement', days, date: a.due, title: label, detail: a.owner, ref: { type: 'req', key } });
    }
    if (a.status !== 'not-applicable') evidenceCheck(a.evidence, label, { type: 'req', key });
  }

  for (const c of state.controls) {
    const label = c.code ? `${c.code} · ${c.name}` : c.name;
    if (c.status !== 'planned') {
      const due = nextReview(c, today);
      if (due) {
        const days = daysBetween(today, due);
        if (days <= soon) {
          push({
            kind: 'review',
            days,
            date: due,
            title: label,
            detail: c.lastReviewed ? c.owner : 'Never reviewed',
            ref: { type: 'control', id: c.id },
          });
        }
      }
    }
    evidenceCheck(c.evidence, label, { type: 'control', id: c.id });
  }

  for (const f of enabled) {
    const p = getPosture(state, f.id);
    if (p.status === 'have' && p.expires) {
      const days = daysBetween(today, p.expires);
      if (days <= CERT_SOON_DAYS) {
        push({ kind: 'certificate', days, date: p.expires, title: `${f.short} certificate or report`, detail: p.body || 'Renewal', ref: { type: 'framework', id: f.id } });
      }
    } else if (p.status === 'want' && p.target) {
      const days = daysBetween(today, p.target);
      if (days <= soon && frameworkStats(f, state).readiness < 1) {
        push({ kind: 'target', days, date: p.target, title: `${f.short} target date`, detail: `${Math.round(frameworkStats(f, state).readiness * 100)}% done`, ref: { type: 'framework', id: f.id } });
      }
    }
  }

  for (const r of state.risks) {
    if (r.status !== 'open') continue;
    if (r.reviewDate) {
      const days = daysBetween(today, r.reviewDate);
      if (days <= soon) push({ kind: 'risk-review', days, date: r.reviewDate, title: r.title, detail: r.owner, ref: { type: 'risk', id: r.id } });
    }
    const score = currentScore(r);
    if (riskLevel(score) !== 'low' && riskLevel(score) !== 'medium' && r.treatment === 'mitigate' && r.controls.length === 0) {
      out.push({
        kind: 'unmitigated',
        tone: 'warn',
        days: Infinity,
        date: '',
        title: r.title,
        detail: `${RISK_LEVEL_LABEL[riskLevel(score)]} risk with no control linked`,
        ref: { type: 'risk', id: r.id },
      });
    }
  }

  return out.sort((a, b) => a.days - b.days || a.title.localeCompare(b.title));
}

/** Free-text and status filter for the requirement list. */
export function matchesRequirement(req, assessment, { query = '', status = 'all' } = {}, controls = []) {
  const st = assessment?.status || 'not-started';
  if (status !== 'all' && st !== status) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [req.id, req.title, req.text, req.sectionName, assessment?.owner, assessment?.notes, ...controls.map((c) => `${c.code} ${c.name}`)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return q.split(/\s+/).every((word) => hay.includes(word));
}

/* ------------------------------------------------------------------ backup and merge */

export function exportState(state, now = new Date()) {
  const { meta, ...rest } = state;
  return JSON.stringify({ app: 'covenara', exportedAt: now.toISOString(), ...rest, version: DATA_VERSION }, null, 2);
}

/** True when nothing has been entered on this board. */
export function isBlankState(s) {
  return !s.org.name && !s.frameworks.length && !s.custom.length && !s.controls.length && !s.risks.length && !Object.keys(s.reqs).length && !Object.keys(s.posture || {}).length;
}

/** The first record, with its empty fields filled in from the second and the evidence of both. */
function fillFrom(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (out[k] === '' || out[k] === 0) out[k] = v;
  if (a.evidence) {
    const same = (x, y) => x.id === y.id || (x.name === y.name && x.link === y.link);
    out.evidence = [...a.evidence, ...b.evidence.filter((e) => !a.evidence.some((x) => same(x, e)))];
  }
  return out;
}

const newerFirst = (a, b) => (b.updatedAt > a.updatedAt ? [b, a] : [a, b]);

function mergeAssessment(mine, theirs) {
  const [a, b] = newerFirst(mine, theirs);
  const out = fillFrom(a, b);
  if (a.notes && b.notes) out.notes = a.notes.includes(b.notes) ? a.notes : b.notes.includes(a.notes) ? b.notes : `${a.notes}\n\n${b.notes}`;
  return out;
}

/** The same control on two boards. One that was never changed since it was added does not count against one that was. */
function mergeControl(mine, theirs) {
  const touched = (c) => c.updatedAt > c.createdAt;
  const [a, b] = touched(mine) === touched(theirs) ? newerFirst(mine, theirs) : touched(mine) ? [mine, theirs] : [theirs, mine];
  const maps = touched(b) || !touched(a) ? [...new Set([...a.maps, ...b.maps])] : a.maps;
  return { ...fillFrom(a, b), id: mine.id, maps };
}

/**
 * Joins two boards into one, for someone who has used both. Nothing entered on either is dropped: where both say
 * something about the same requirement, the newer status counts, and notes and evidence are kept from both.
 * Sample data never mixes with a real board: the real one wins.
 * Returns { state, errors }, where errors lists what did not fit within the app's limits.
 */
export function mergeStates(mine, theirs, builtInIds = []) {
  if (theirs.meta?.demo && !isBlankState(mine)) return { state: mine, errors: [] };
  const base = mine.meta?.demo ? emptyState() : mine;

  const reqs = { ...base.reqs };
  for (const [key, a] of Object.entries(theirs.reqs)) reqs[key] = reqs[key] ? mergeAssessment(reqs[key], a) : a;

  // Starter controls get a new id on every board, so the same one is also recognized by its text.
  const controls = [...base.controls];
  const ids = new Map(); // their id → the id on the joined board
  const taken = new Set();
  const text = (c) => JSON.stringify([c.code, c.name, c.description]);
  const myTexts = base.controls.map(text);
  const theirIds = new Set(theirs.controls.map((c) => c.id));
  for (const c of theirs.controls) {
    const own = text(c);
    let i = controls.findIndex((m) => m.id === c.id);
    if (i < 0) i = base.controls.findIndex((m, n) => myTexts[n] === own && !taken.has(m.id) && !theirIds.has(m.id));
    if (i < 0) {
      controls.push(c);
      ids.set(c.id, c.id);
    } else {
      controls[i] = mergeControl(controls[i], c);
      ids.set(c.id, controls[i].id);
      taken.add(controls[i].id);
    }
  }

  const risks = [...base.risks];
  for (const raw of theirs.risks) {
    const r = { ...raw, controls: raw.controls.map((id) => ids.get(id) ?? id) };
    const i = risks.findIndex((m) => m.id === r.id);
    if (i < 0) risks.push(r);
    else risks[i] = { ...fillFrom(...newerFirst(risks[i], r)), controls: [...new Set([...risks[i].controls, ...r.controls])] };
  }

  const posture = { ...theirs.posture };
  for (const [id, p] of Object.entries(base.posture || {})) posture[id] = posture[id] ? fillFrom(p, posture[id]) : p;

  const lines = new Set();
  const joined = {
    version: DATA_VERSION,
    org: { name: base.org.name || theirs.org.name },
    frameworks: [...new Set([...base.frameworks, ...theirs.frameworks])],
    custom: [...base.custom, ...theirs.custom.filter((f) => !base.custom.some((m) => m.id === f.id))],
    posture,
    reqs,
    controls,
    risks,
    log: [...base.log, ...theirs.log].filter((e) => !lines.has(`${e.at} ${e.text}`) && lines.add(`${e.at} ${e.text}`)),
    meta: { ...theirs.meta, ...base.meta },
  };
  const { state, errors } = normalizeState(joined, builtInIds);
  // Cleaning cuts a list or a text that is too long. Say so, so the original can be kept.
  const cut = (what, before, after) => before > after && errors.push(`too many or too long: ${what}`);
  cut('frameworks of your own', joined.custom.length, state.custom.length);
  cut('controls', controls.length, state.controls.length);
  cut('risks', risks.length, state.risks.length);
  for (const c of [...controls, ...risks]) {
    const kept = state.controls.find((x) => x.id === c.id) || state.risks.find((x) => x.id === c.id);
    if (kept?.evidence) cut('evidence', c.evidence.length, kept.evidence.length);
    if (kept?.maps) cut('requirements of a control', c.maps.length, kept.maps.length);
  }
  for (const [key, a] of Object.entries(reqs)) {
    cut('evidence', a.evidence.length, state.reqs[key]?.evidence.length ?? 0);
    cut('notes', a.notes.length, state.reqs[key]?.notes.length ?? 0);
  }
  return { state, errors };
}

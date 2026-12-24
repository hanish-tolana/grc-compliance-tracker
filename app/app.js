import { capsule, countUp, haptic, initFx, initSegmented, reducedMotion, viewTransition } from './fx.js';
import { BUILT_IN, BUILT_IN_IDS, BUNDLES, CATEGORIES, allFrameworks, frameworkById, metaFor } from './catalog/index.js';
import { STARTER_CONTROLS, starterControls } from './catalog/starter-controls.js';
import { demoState } from './demo.js';
import {
  CERT_SOON_DAYS,
  CONTROL_STATUS_LABEL,
  FREQUENCY_LABEL,
  IMPACT_LABEL,
  LIKELIHOOD_LABEL,
  POSTURE_LABEL,
  RISK_CATEGORIES,
  RISK_LEVEL_LABEL,
  SOON_DAYS,
  STATUSES,
  STATUS_LABEL,
  TREATMENT_LABEL,
  addLog,
  attention,
  controlsByRequirement,
  currentScore,
  daysBetween,
  emptyState,
  exportState,
  frameworkStats,
  getAssessment,
  getPosture,
  groupStats,
  matchesRequirement,
  nextReview,
  normalizeControl,
  normalizeCustomFramework,
  normalizeEvidence,
  normalizeRisk,
  normalizeState,
  parseRequirementLines,
  postureSummary,
  removeControl,
  reqKey,
  riskLevel,
  riskScore,
  setAssessment,
  setPosture,
  splitKey,
  todayLocal,
  toggleMapping,
} from './model.js';
import { controlRows, frameworkRows, postureRows, riskRows, slug, soaRows, toCsv } from './report.js';
import { OLD_STORAGE_KEY, STORAGE_KEY, createStore } from './store.js';
import { initSuite } from './suite.js';

initFx();
if (location.protocol === 'app:') document.documentElement.classList.add('is-desktop');

// On phones the tab bar floats at the bottom of the screen. It has to leave the navbar for that: the navbar's
// frosted glass (backdrop-filter) would otherwise pin a fixed-position child to the navbar instead of the screen.
{
  const tabbar = document.getElementById('tabbar');
  const actions = document.querySelector('.nav-actions');
  const phone = matchMedia('(max-width: 760px)');
  const place = () => (phone.matches ? document.body.append(tabbar) : actions.before(tabbar));
  phone.addEventListener('change', place);
  place();
}

const locale = navigator.language || 'en';
const $ = (sel) => document.querySelector(sel);
const today = () => todayLocal();

/* ------------------------------------------------------------------ small DOM helpers */

/** Builds an element. Text always goes in as text, never as HTML. */
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'dataset') Object.assign(n.dataset, v);
    else if (k === 'style') n.style.cssText = v; // CSSOM, so the strict CSP (no inline style attributes) allows it
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else n.setAttribute(k, String(v));
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    n.append(kid instanceof Node ? kid : String(kid));
  }
  return n;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
  shield: '<path d="M12 3l7 3v5.2c0 4.4-3 8.1-7 9.8-4-1.7-7-5.4-7-9.8V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  file: '<path d="M14 3.5H7A2.5 2.5 0 0 0 4.5 6v12A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9L14 3.5z"/><path d="M14 3.5V9h5.5"/>',
  warn: '<path d="M12 3l9.5 17h-19L12 3z"/><path d="M12 10v4M12 17.5h.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
  trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6 7l1 12.2A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.8L18 7M9 7V4.5h6V7"/>',
  external: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  cert: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
};

function icon(name, stroke = 2) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', String(stroke));
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] || '';
  return svg;
}

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString(locale)} ${n === 1 ? one : many}`;
const pct = (x) => `${Math.round(x * 100)}%`;

function fmtDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, opts).format(new Date(y, m - 1, d));
}

const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
function ago(ms) {
  const s = Math.round((ms - Date.now()) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(Math.round(s), 'second');
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(s / 86400), 'day');
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms));
}

/** "Overdue by 3 days", "Due today", "In 12 days". */
function dueText(days, { past = 'Overdue by', zero = 'Due today', future = 'Due in' } = {}) {
  if (days < 0) return `${past} ${plural(-days, 'day')}`;
  if (days === 0) return zero;
  if (days === 1 && future === 'Due in') return 'Due tomorrow';
  return `${future} ${plural(days, 'day')}`;
}

const toneFor = (days) => (days < 0 ? 'danger' : days <= 7 ? 'warn' : '');

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function debounce(fn, ms) {
  let t = 0;
  const run = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
  run.flush = () => {
    if (!t) return;
    clearTimeout(t);
    t = 0;
    fn();
  };
  return run;
}

/* ------------------------------------------------------------------ storage */

function pickStorage() {
  let s = null;
  try {
    s = window.localStorage;
    const probe = '__covenara_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    // Full (the space is shared with other apps on this address) or blocked. A saved board is still shown;
    // saving then reports the error instead of the board looking empty.
    try {
      if (s && (s.getItem(STORAGE_KEY) !== null || s.getItem(OLD_STORAGE_KEY) !== null)) return s;
    } catch {
      /* blocked: fall back to memory */
    }
    $('#storage-warning').hidden = false;
    const mem = new Map();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  }
}

const store = createStore(pickStorage(), BUILT_IN_IDS);
/** The saved board. While a copy of unreadable data is kept, the message that offers it stays. */
function readBoard() {
  const board = store.read();
  if (store.unreadableCopy() !== null) board.unreadable = true;
  return board;
}

let state = readBoard();
// A board from when the app was called Trustboard.
const broughtOver = store.bringOver(state);
if (broughtOver) state = broughtOver.state;
let saveWarned = false;

function save() {
  try {
    store.write(state);
    saveWarned = false;
    return true;
  } catch (err) {
    if (!saveWarned) {
      saveWarned = true;
      const full = err && /quota/i.test(`${err.name} ${err.message}`);
      setTimeout(() => {
        capsule.show(
          store.canSave()
            ? full
              ? 'Could not save: this browser’s storage is full. Download a backup from Reports.'
              : 'Could not save your change. Download a backup from Reports.'
            : 'Download the copy of your unreadable data first, then your changes will be saved.',
          { tone: 'danger', duration: 6000 },
        );
      }, 400);
    }
    return false;
  }
}

/**
 * Applies a change, saves, redraws. With `undo`, the previous board can be restored from the status capsule.
 */
function commit(mutate, { log, undo, toast, tone = 'ok' } = {}) {
  const before = undo ? JSON.stringify(state) : null;
  mutate(state);
  if (log) addLog(state, log);
  save();
  render();
  if (undo) {
    // Undo puts the whole board back as it was. That is only right while nothing else has changed since.
    const after = JSON.stringify(state);
    capsule.show(undo, {
      tone,
      action: {
        label: 'Undo',
        onClick: () => {
          saveReqFields.flush();
          if (JSON.stringify(state) !== after) {
            capsule.show('Too late to undo: the board has changed since', { tone: 'warn' });
            return;
          }
          state = normalizeState(JSON.parse(before), BUILT_IN_IDS).state;
          save();
          render();
          refreshOpenSheets();
          capsule.show('Undone', { tone: 'ok', duration: 1800 });
        },
      },
    });
  } else if (toast) capsule.show(toast, { tone, duration: 2200 });
}

// Another window changed the board: show its version instead of overwriting it later.
addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY) return;
  state = readBoard();
  render();
  refreshOpenSheets();
});

/* ------------------------------------------------------------------ routing */

const VIEWS = ['overview', 'frameworks', 'controls', 'risks', 'reports'];
const ui = {
  view: 'overview',
  fw: null,
  reqQuery: '',
  reqStatus: 'all',
  ctlQuery: '',
  ctlFilter: 'all',
  riskFilter: 'open',
  heatMode: 'inherent',
  attAll: false,
};

const enabledFrameworks = () => allFrameworks(state).filter((f) => state.frameworks.includes(f.id));
const started = () => state.frameworks.length > 0;

function readHash() {
  let hash = '';
  try {
    hash = decodeURIComponent(location.hash.slice(1));
  } catch {
    /* a broken link such as "#%": open the overview */
  }
  const [view, arg] = hash.split('/');
  ui.view = VIEWS.includes(view) ? view : 'overview';
  if (ui.view === 'frameworks' && arg) ui.fw = arg;
  if (!started()) ui.view = 'overview';
}

addEventListener('hashchange', () => {
  const prev = ui.view;
  readHash();
  viewTransition(() => render());
  if (prev !== ui.view) {
    scrollTo({ top: 0, behavior: 'instant' });
    $('#main').focus({ preventScroll: true });
  }
});

/* ------------------------------------------------------------------ render */

function render() {
  const isStarted = started();
  $('#tabbar').hidden = !isStarted;
  for (const a of document.querySelectorAll('#tabbar a')) {
    if (a.dataset.view === ui.view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  for (const v of VIEWS) $(`#view-${v}`).hidden = v !== ui.view;
  const org = state.org.name;
  $('#org-chip').hidden = !org;
  $('#org-chip').textContent = org;
  $('#demo-banner').hidden = !(state.meta?.demo && isStarted);
  $('#unreadable-banner').hidden = !state.unreadable;
  document.title =
    ui.view === 'overview' || !isStarted
      ? 'Covenara: one private board for every compliance framework'
      : `${ui.view[0].toUpperCase()}${ui.view.slice(1)} · Covenara`;
  renderOwners();

  if (ui.view === 'overview') renderOverview();
  else if (ui.view === 'frameworks') renderFrameworks();
  else if (ui.view === 'controls') renderControls();
  else if (ui.view === 'risks') renderRisks();
  else if (ui.view === 'reports') renderReports();
}

function renderOwners() {
  const owners = new Set();
  for (const a of Object.values(state.reqs)) if (a.owner) owners.add(a.owner);
  for (const c of state.controls) if (c.owner) owners.add(c.owner);
  for (const r of state.risks) if (r.owner) owners.add(r.owner);
  $('#owner-list').replaceChildren(...[...owners].sort().slice(0, 60).map((o) => el('option', { value: o })));
}

/* ------------------------------------------------------------------ overview */

function renderOverview() {
  const isStarted = started();
  $('#onboard').hidden = isStarted;
  $('#dashboard').hidden = !isStarted;
  if (!isStarted) return renderOnboard();

  const t = today();
  $('#dash-eyebrow').textContent = state.org.name || 'Overview';
  $('#dash-date').textContent = fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const byReq = controlsByRequirement(state);
  renderPostureStrip(t);
  const rings = enabledFrameworks().map((f, i) => ringCard(f, frameworkStats(f, state, byReq), i, t));
  $('#ring-row').replaceChildren(...rings);

  renderAttention();
  renderMiniHeat();

  $('#log-list').replaceChildren(
    ...(state.log.length
      ? state.log.slice(0, 8).map((e) => el('li', {}, el('span', { text: e.text }), el('time', { class: 'small muted', datetime: new Date(e.at).toISOString(), text: ago(e.at) })))
      : [el('li', { class: 'muted small', text: 'Changes you make will show up here.' })]),
  );
}

function renderAttention() {
  const items = attention(state, allFrameworks(state), today());
  const shown = ui.attAll ? items : items.slice(0, 6);
  $('#att-count').textContent = items.length ? String(items.length) : '';
  $('#att-count').hidden = !items.length;
  $('#att-list').replaceChildren(...shown.map(attentionItem));
  $('#att-empty').hidden = items.length > 0;
  const more = $('#att-more');
  more.hidden = items.length <= 6;
  more.textContent = ui.attAll ? 'Show fewer' : `Show all ${items.length}`;
}

function renderPostureStrip(t) {
  const sum = postureSummary(state, enabledFrameworks(), t);
  const stat = (n, label, cls, title) =>
    el(
      'a',
      { class: `glass posture-stat ${cls}`, href: '#frameworks', title },
      el('span', { class: 'posture-num', text: String(n) }),
      el('span', { class: 'small muted', text: label }),
    );
  const overdue = sum.renewals.filter((r) => r.days < 0).length;
  $('#posture-strip').replaceChildren(
    stat(sum.have, sum.have === 1 ? 'framework you have' : 'frameworks you have', 'have', 'Certified, attested, assessed or compliant'),
    stat(sum.want, 'working toward', 'want', 'Not there yet'),
    stat(
      sum.renewals.length,
      overdue ? `renewal${sum.renewals.length === 1 ? '' : 's'} due, ${overdue} overdue` : `renewal${sum.renewals.length === 1 ? '' : 's'} in ${CERT_SOON_DAYS} days`,
      overdue ? 'danger' : sum.renewals.length ? 'warn' : 'quiet',
      sum.renewals.map((r) => `${r.framework.short}: ${fmtDate(r.date)}`).join(', ') || 'No certificate or report expires soon',
    ),
  );
}

function postureTag(f, p, t) {
  if (p.status === 'have') {
    const soon = p.expires && daysBetween(t, p.expires) <= CERT_SOON_DAYS;
    const late = p.expires && daysBetween(t, p.expires) < 0;
    return el('span', { class: `fw-badge have${late ? ' late' : soon ? ' soon' : ''}`, title: p.expires ? `${late ? 'Expired' : 'Renews'} ${fmtDate(p.expires)}` : 'We have it' }, icon('cert'), late ? 'Expired' : soon ? 'Renew soon' : 'Have it');
  }
  return el('span', { class: 'fw-badge want', title: p.target ? `Target ${fmtDate(p.target)}` : 'Working toward it' }, icon('target'), p.target ? fmtDate(p.target, { month: 'short', year: 'numeric' }) : 'Working on it');
}

function ringCard(f, s, i, t) {
  const C = 2 * Math.PI * 42;
  const bar = el('span');
  const card = el(
    'a',
    { class: 'glass ring-card', href: `#frameworks/${encodeURIComponent(f.id)}`, 'data-reveal': '', style: `--reveal-delay:${i * 60}ms` },
    postureTag(f, getPosture(state, f.id), t),
    el('span', { class: 'ring', 'aria-hidden': 'true' }),
    el(
      'span',
      { class: 'ring-info' },
      el('span', { class: 'ring-name', text: f.short }),
      el('span', { class: 'small muted', text: `${s.done} of ${s.applicable} done` }),
      el('span', { class: 'small muted', text: s.inProgress ? `${s.inProgress} in progress` : '\u00a0' }),
      el(
        'span',
        { class: 'cover', title: 'Requirements with at least one control in place' },
        el('span', { class: 'cover-bar' }, bar),
        el('span', { class: 'small muted', text: `Controls cover ${pct(s.applicable ? s.covered / s.applicable : 0)}` }),
      ),
    ),
  );
  const ring = card.querySelector('.ring');
  ring.innerHTML = `<svg viewBox="0 0 100 100"><circle class="ring-track" cx="50" cy="50" r="42"/><circle class="ring-bar" cx="50" cy="50" r="42" transform="rotate(-90 50 50)" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>`;
  const num = el('span', { class: 'ring-num' });
  ring.append(num);
  card.setAttribute('aria-label', `${f.name}: ${pct(s.readiness)} done, ${s.done} of ${s.applicable} requirements. Open its requirements.`);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      card.querySelector('.ring-bar').style.strokeDashoffset = String(C * (1 - s.readiness));
      bar.style.width = pct(s.applicable ? s.covered / s.applicable : 0);
    }),
  );
  countUp(num, Math.round(s.readiness * 100), { from: 0, format: (n) => `${Math.round(n)}%` });
  setTimeout(() => card.classList.add('in'), 30);
  return card;
}

const KIND_ICON = { requirement: 'calendar', review: 'clock', evidence: 'file', 'risk-review': 'warn', unmitigated: 'warn', certificate: 'cert', target: 'target' };

function attentionText(item) {
  if (item.kind === 'evidence') return dueText(item.days, { past: 'Expired', zero: 'Expires today', future: 'Expires in' }).replace(/^Expired (.+)$/, 'Expired $1 ago');
  if (item.kind === 'review') return dueText(item.days, { past: 'Review overdue by', zero: 'Review due today', future: 'Review due in' });
  if (item.kind === 'risk-review') return dueText(item.days, { past: 'Risk review overdue by', zero: 'Risk review due today', future: 'Risk review in' });
  if (item.kind === 'unmitigated') return item.detail;
  if (item.kind === 'certificate') return dueText(item.days, { past: 'Expired', zero: 'Expires today', future: 'Expires in' }).replace(/^Expired (.+)$/, 'Expired $1 ago');
  if (item.kind === 'target') return dueText(item.days, { past: 'Target passed', zero: 'Target is today', future: 'Target in' }).replace(/^Target passed (.+)$/, 'Target passed $1 ago');
  return dueText(item.days);
}

function attentionItem(item) {
  const when = attentionText(item);
  const detail = item.kind === 'unmitigated' ? '' : item.detail;
  return el(
    'li',
    {},
    el(
      'button',
      { type: 'button', class: `att-item tone-${item.tone}`, onclick: () => openRef(item.ref) },
      el('span', { class: 'att-icon' }, icon(KIND_ICON[item.kind])),
      el('span', { class: 'att-body' }, el('span', { class: 'att-title', text: item.title }), detail ? el('span', { class: 'small muted', text: detail }) : null),
      el('span', { class: 'att-when small', text: when }),
    ),
  );
}

function openRef(ref) {
  if (ref.type === 'framework') {
    location.hash = `#frameworks/${encodeURIComponent(ref.id)}`;
    setTimeout(() => openPosture(ref.id), 60);
  } else if (ref.type === 'req') openReq(ref.key);
  else if (ref.type === 'control') openControl(ref.id);
  else if (ref.type === 'risk') openRisk(ref.id);
}

$('#att-more').addEventListener('click', () => {
  ui.attAll = !ui.attAll;
  renderAttention();
});

function riskPosition(r, mode) {
  if (mode === 'residual') return r.residualLikelihood && r.residualImpact ? [r.residualLikelihood, r.residualImpact] : null;
  return [r.likelihood, r.impact];
}
const currentPosition = (r) => riskPosition(r, 'residual') || riskPosition(r, 'inherent');

function renderMiniHeat() {
  const open = state.risks.filter((r) => r.status === 'open');
  const counts = new Map();
  for (const r of open) {
    const [l, i] = currentPosition(r);
    counts.set(`${l}-${i}`, (counts.get(`${l}-${i}`) || 0) + 1);
  }
  const cells = [];
  for (let i = 5; i >= 1; i -= 1) {
    for (let l = 1; l <= 5; l += 1) {
      const n = counts.get(`${l}-${i}`) || 0;
      cells.push(el('span', { class: `mcell lv-${riskLevel(riskScore(l, i))}${n ? ' has' : ''}`, text: n ? String(n) : '' }));
    }
  }
  const levels = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const r of open) levels[riskLevel(currentScore(r))] += 1;
  const heat = $('#mini-heat');
  heat.replaceChildren(...cells);
  heat.setAttribute(
    'aria-label',
    open.length
      ? `${plural(open.length, 'open risk')}: ${levels.critical} critical, ${levels.high} high, ${levels.medium} medium, ${levels.low} low.`
      : 'No open risks recorded.',
  );
  const top = [...open].sort((a, b) => currentScore(b) - currentScore(a)).slice(0, 3);
  $('#top-risks').replaceChildren(
    ...(top.length
      ? top.map((r) => {
          const lv = riskLevel(currentScore(r));
          return el(
            'li',
            {},
            el(
              'button',
              { type: 'button', class: 'top-risk', onclick: () => openRisk(r.id) },
              el('span', { class: `score lv-${lv}`, text: String(currentScore(r)), title: RISK_LEVEL_LABEL[lv] }),
              el('span', { class: 'top-risk-title', text: r.title }),
            ),
          );
        })
      : [el('li', { class: 'small muted', text: 'Add risks under Risks to see them here.' })]),
  );
}

/* ------------------------------------------------------------------ onboarding */

/* ------------------------------------------------------------------ framework picker */

const REGION_ORDER = ['Global', 'US', 'EU', 'UK', 'Singapore', 'India', 'Australia', 'Canada', 'Brazil', 'China'];

function pickerRegions(frameworks) {
  const regions = new Set();
  for (const f of frameworks) {
    const r = metaFor(f).region;
    if (r) regions.add(r);
  }
  const rank = (r) => (REGION_ORDER.includes(r) ? REGION_ORDER.indexOf(r) : 99);
  return [...regions].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

function pickerMatches(f, m, query, region) {
  if (region && m.region !== region && m.region !== 'Global') return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [f.id, f.short, f.name, f.publisher, m.blurb, m.region, m.category].filter(Boolean).join(' ').toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}

/**
 * The pick-and-choose list of frameworks, grouped by category, with search, a region filter and quick picks.
 * Used on first run and in the Manage frameworks sheet. `opts`:
 *   frameworks        every framework to offer
 *   selected(id)      whether it is turned on; posture(id) → 'have' | 'want'
 *   onToggle(id, on), onPosture(id, status), onBundle(ids), onDelete(f) for custom frameworks
 *   stats(f)          progress to show on a selected tile (optional)
 * The search box and filters stay as they are between renders; only the tiles are rebuilt.
 */
function renderPicker(host, opts) {
  let st = host._picker;
  if (!st) {
    st = host._picker = { query: '', region: '' };
    const input = el('input', { type: 'search', placeholder: 'Search frameworks, laws and marks', autocomplete: 'off', 'aria-label': 'Search frameworks' });
    input.addEventListener('input', () => {
      st.query = input.value;
      st.renderList();
    });
    st.regions = el('div', { class: 'picker-regions', role: 'group', 'aria-label': 'Region' });
    st.bundles = el('div', { class: 'picker-bundles' });
    st.summary = el('p', { class: 'small muted picker-summary', 'aria-live': 'polite' });
    st.list = el('div', { class: 'picker-list' });
    host.replaceChildren(el('div', { class: 'picker-bar' }, el('label', { class: 'search' }, icon('search'), input), st.regions), st.bundles, st.summary, st.list);
    st.renderList = () => pickerList(st);
  }
  st.opts = opts;

  // region chips
  const regions = ['', ...pickerRegions(opts.frameworks)];
  st.regions.replaceChildren(
    ...regions.map((r) => {
      const b = el('button', { type: 'button', class: `chip region-chip${st.region === r ? ' on' : ''}`, 'aria-pressed': String(st.region === r), text: r || 'All regions' });
      b.addEventListener('click', () => {
        st.region = r;
        renderPicker(host, st.opts);
      });
      return b;
    }),
  );

  // quick picks
  const have = new Set(opts.frameworks.map((f) => f.id));
  const bundles = BUNDLES.filter((b) => b.frameworks.filter((id) => have.has(id)).length >= 2);
  st.bundles.replaceChildren(
    bundles.length ? el('span', { class: 'small muted', text: 'Quick picks:' }) : null,
    ...bundles.map((b) => {
      const ids = b.frameworks.filter((id) => have.has(id));
      const all = ids.every((id) => opts.selected(id));
      const btn = el('button', { type: 'button', class: `chip bundle-chip${all ? ' on' : ''}`, title: `${b.description} Turns on ${ids.map((id) => opts.frameworks.find((f) => f.id === id).short).join(', ')}.`, text: b.name });
      btn.addEventListener('click', () => opts.onBundle(ids));
      return btn;
    }),
  );

  st.renderList();
}

function pickerList(st) {
  const { opts } = st;
  const active = document.activeElement;
  const focusId = active && st.list.contains(active) ? active.closest('.fw-tile')?.dataset.id : null;
  const focusWhat = focusId ? active.dataset.posture || 'input' : null;

  const sections = [];
  let selected = 0;
  let haveCount = 0;
  let shown = 0;
  const cats = [...CATEGORIES, { id: 'custom', name: 'Your own', description: 'Frameworks and questionnaires you added.' }];
  for (const cat of cats) {
    const all = opts.frameworks.filter((f) => metaFor(f).category === cat.id);
    if (!all.length) continue;
    const picked = all.filter((f) => opts.selected(f.id));
    selected += picked.length;
    haveCount += picked.filter((f) => opts.posture(f.id) === 'have').length;
    const visible = all.filter((f) => pickerMatches(f, metaFor(f), st.query, st.region));
    if (!visible.length) continue;
    shown += visible.length;
    sections.push(
      el(
        'section',
        { class: 'picker-cat', 'aria-label': cat.name },
        el(
          'header',
          { class: 'picker-cat-head' },
          el('div', {}, el('h3', { class: 'picker-cat-name', text: cat.name }), el('p', { class: 'small muted', text: cat.description })),
          el('span', { class: 'chip', text: picked.length ? `${picked.length} of ${all.length} on` : `${all.length}` }),
        ),
        el('div', { class: 'fw-tiles' }, visible.map((f) => pickerTile(f, st))),
      ),
    );
  }
  st.list.replaceChildren(
    ...(sections.length ? sections : [el('p', { class: 'glass pad empty-note', text: 'No frameworks match. Try another word, or add your own below.' })]),
  );
  st.summary.textContent = selected
    ? `${plural(selected, 'framework')} turned on: ${haveCount} you have, ${selected - haveCount} working toward${shown < opts.frameworks.length ? ` · showing ${shown} of ${opts.frameworks.length}` : ''}`
    : `Nothing turned on yet. ${opts.frameworks.length} to choose from; pick as many as you like.`;

  if (focusId) {
    const tile = st.list.querySelector(`.fw-tile[data-id="${CSS.escape(focusId)}"]`);
    const target = focusWhat === 'input' ? tile?.querySelector('input') : tile?.querySelector(`[data-posture="${focusWhat}"]`);
    (target || tile?.querySelector('input'))?.focus({ preventScroll: true });
  }
}

function pickerTile(f, st) {
  const { opts } = st;
  const m = metaFor(f);
  const on = opts.selected(f.id);
  const posture = opts.posture(f.id);
  const input = el('input', { type: 'checkbox', value: f.id, name: 'fw', checked: on });
  input.addEventListener('change', () => opts.onToggle(f.id, input.checked));
  const postureBtn = (v, label) => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(posture === v), class: posture === v ? 'on' : null, dataset: { posture: v }, text: label });
    b.addEventListener('click', (e) => {
      e.preventDefault();
      if (posture !== v) opts.onPosture(f.id, v);
    });
    return b;
  };
  const s = on && opts.stats ? opts.stats(f) : null;
  const chips = [
    el('span', { class: 'chip', text: plural(f.requirements.length, 'requirement') }),
    m.region ? el('span', { class: 'chip', text: m.region }) : null,
    m.certifiable ? el('span', { class: 'chip cert-chip', title: 'A third party can certify, attest or assess it' }, icon('cert'), 'Certifiable') : null,
    s && s.done ? el('span', { class: 'chip ok', text: `${pct(s.readiness)} done` }) : null,
  ];
  return el(
    'label',
    { class: `fw-tile glass${on ? ' on' : ''}`, dataset: { id: f.id } },
    input,
    el('span', { class: 'fw-check', 'aria-hidden': 'true' }, icon('check', 3)),
    el('span', { class: 'fw-tile-name', text: f.short }),
    el('span', { class: 'small muted fw-tile-full', text: f.name !== f.short ? f.name : '' }),
    el('span', { class: 'small muted fw-tile-blurb', text: m.blurb }),
    el('span', { class: 'fw-tile-meta' }, chips),
    on
      ? el('span', { class: 'fw-posture', role: 'radiogroup', 'aria-label': `${f.short}: where you stand` }, postureBtn('want', 'Working on it'), postureBtn('have', 'We have it'))
      : null,
    f.custom && opts.onDelete
      ? el('button', { type: 'button', class: 'btn icon sm plain fw-tile-delete', 'aria-label': `Delete ${f.name}`, onclick: (e) => (e.preventDefault(), opts.onDelete(f)) }, icon('trash'))
      : null,
  );
}

/* ------------------------------------------------------------------ onboarding */

/** First-run choices: framework id → 'want' | 'have'. */
const obSel = new Map();

function renderOnboard() {
  const host = $('#fw-tiles');
  renderPicker(host, {
    frameworks: BUILT_IN,
    selected: (id) => obSel.has(id),
    posture: (id) => obSel.get(id) || 'want',
    onToggle: (id, on) => {
      if (on) obSel.set(id, obSel.get(id) || 'want');
      else obSel.delete(id);
      haptic(6);
      renderPicker(host, host._picker.opts);
    },
    onPosture: (id, v) => {
      obSel.set(id, v);
      haptic(6);
      renderPicker(host, host._picker.opts);
    },
    onBundle: (ids) => {
      let added = 0;
      for (const id of ids) if (!obSel.has(id)) (obSel.set(id, 'want'), (added += 1));
      haptic(10);
      renderPicker(host, host._picker.opts);
      capsule.show(added ? `Turned on ${plural(added, 'framework')}` : 'Already turned on', { tone: 'ok', duration: 1600 });
    },
  });
}

$('#onboard-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const chosen = BUILT_IN.map((f) => f.id).filter((id) => obSel.has(id));
  const err = $('#ob-error');
  if (!chosen.length) {
    err.textContent = 'Pick at least one framework to start.';
    err.hidden = false;
    $('#fw-tiles input')?.focus();
    return;
  }
  err.hidden = true;
  const withStarters = $('#ob-starter').checked;
  const org = $('#ob-org').value.trim().slice(0, 120);
  let startersAdded = 0;
  commit((s) => {
    // Coming from the sample board: none of the made-up company's data may end up in the real one.
    if (s.meta?.demo) Object.assign(s, emptyState());
    s.frameworks = chosen;
    for (const id of chosen) if (obSel.get(id) === 'have') setPosture(s, id, { status: 'have' });
    s.org.name = org || s.org.name;
    s.meta = {};
    if (withStarters) startersAdded = addStarters(s);
    addLog(s, `Started tracking ${chosen.map((id) => frameworkById(s, id).short).join(', ')}`);
  });
  obSel.clear();
  haptic(12);
  capsule.show(startersAdded ? `Your board is ready, with ${plural(startersAdded, 'starter control')}` : 'Your board is ready', { tone: 'ok' });
  location.hash = '#overview';
  render();
  scrollTo({ top: 0, behavior: 'instant' });
});

$('#ob-demo').addEventListener('click', () => {
  state = demoState(BUILT_IN, today());
  state.meta = { demo: true };
  save();
  ui.view = 'overview';
  location.hash = '#overview';
  render();
  scrollTo({ top: 0, behavior: 'instant' });
  capsule.show('Sample data loaded. Explore freely.', { tone: 'ok' });
});

$('#demo-clear').addEventListener('click', () => {
  commit(
    (s) => {
      Object.assign(s, emptyState());
    },
    { undo: 'Sample data cleared' },
  );
  location.hash = '#overview';
});

/** Adds starter controls that are missing (by code), mapped across every bundled framework. Returns how many. */
function addStarters(s) {
  const have = new Set(s.controls.map((c) => c.code));
  let added = 0;
  for (const raw of starterControls(BUILT_IN)) {
    if (have.has(raw.code)) continue;
    const { control } = normalizeControl(raw);
    s.controls.push(control);
    added += 1;
  }
  return added;
}

/* ------------------------------------------------------------------ frameworks view */

function renderFrameworks() {
  const enabled = enabledFrameworks();
  $('#fw-empty').hidden = enabled.length > 0;
  $('#fw-body').hidden = enabled.length === 0;
  $('#fw-switch').hidden = enabled.length === 0;
  if (!enabled.length) return;
  if (!enabled.some((f) => f.id === ui.fw)) ui.fw = enabled[0].id;
  const f = enabled.find((x) => x.id === ui.fw);
  const byReq = controlsByRequirement(state);

  $('#fw-switch').replaceChildren(
    ...enabled.map((x) => {
      const s = frameworkStats(x, state, byReq);
      return el(
        'a',
        {
          href: `#frameworks/${encodeURIComponent(x.id)}`,
          'aria-current': x.id === f.id ? 'true' : null,
          class: 'fw-tab',
        },
        el('span', { text: x.short }),
        el('span', { class: 'fw-tab-pct', text: pct(s.readiness) }),
      );
    }),
  );

  renderFwHero(f, frameworkStats(f, state, byReq));
  renderReqList(f, byReq);
}

function postureLine(f) {
  const p = getPosture(state, f.id);
  const t = today();
  const parts = [];
  if (p.status === 'have') {
    if (p.body) parts.push(p.body);
    if (p.certified) parts.push(`since ${fmtDate(p.certified)}`);
    if (p.expires) parts.push(`${daysBetween(t, p.expires) < 0 ? 'expired' : 'renews'} ${fmtDate(p.expires)}`);
  } else if (p.target) parts.push(`target ${fmtDate(p.target)}`);
  return el(
    'p',
    { class: 'fw-posture-line' },
    postureTag(f, p, t),
    el('span', { class: 'small muted', text: parts.join(' · ') }),
    el('button', { type: 'button', class: 'btn sm plain', onclick: () => openPosture(f.id) }, p.status === 'have' || p.target || p.scope ? 'Edit' : 'Set where you stand'),
  );
}

function renderFwHero(f, s) {
  const seg = (cls, n, label) => (n ? el('span', { class: `seg ${cls}`, style: `flex-grow:${n}`, title: `${label}: ${n}` }) : null);
  const legend = (cls, n, label) => el('span', { class: 'legend-item' }, el('span', { class: `swatch ${cls}` }), `${label} `, el('b', { text: String(n) }));
  const source =
    f.wording === 'official'
      ? 'Official text, public domain.'
      : f.wording === 'paraphrased'
        ? `Described in Covenara’s own words. The exact wording is in the official ${f.publisher} document.`
        : f.wording === 'summary'
          ? 'Plain-language summaries with legal references. Not legal advice.'
          : 'A framework you added.';
  $('#fw-hero').replaceChildren(
    el(
      'div',
      { class: 'fw-hero-top' },
      el(
        'div',
        {},
        el('h2', { class: 'headline', text: f.name }),
        el('p', { class: 'small muted' }, [f.publisher, f.version].filter(Boolean).join(' · ')),
        postureLine(f),
        el(
          'p',
          { class: 'small muted' },
          source,
          f.url ? ' ' : null,
          f.url ? el('a', { href: f.url, target: '_blank', rel: 'noopener noreferrer' }, 'Official source', icon('external')) : null,
        ),
      ),
      el('div', { class: 'fw-big' }, el('span', { class: 'fw-big-num', text: pct(s.readiness) }), el('span', { class: 'small muted', text: 'done' })),
    ),
    el(
      'div',
      { class: 'stack', role: 'img', 'aria-label': `${s.done} done, ${s.inProgress} in progress, ${s.notStarted} to do, ${s.na} not applicable` },
      seg('st-implemented', s.done, 'Done'),
      seg('st-in-progress', s.inProgress, 'In progress'),
      seg('st-not-started', s.notStarted, 'To do'),
      seg('st-not-applicable', s.na, 'Not applicable'),
    ),
    el(
      'div',
      { class: 'legend small' },
      legend('st-implemented', s.done, 'Done'),
      legend('st-in-progress', s.inProgress, 'In progress'),
      legend('st-not-started', s.notStarted, 'To do'),
      legend('st-not-applicable', s.na, 'N/A'),
      el('span', { class: 'legend-item muted' }, `Controls in place cover ${s.covered} of ${s.applicable}`),
    ),
  );
}

function renderReqList(f, byReq) {
  const gstats = groupStats(f, state);
  const filter = { query: ui.reqQuery, status: ui.reqStatus };
  const groups = [];
  let shown = 0;
  for (const g of f.groups) {
    const reqs = f.requirements.filter((r) => r.group === g.id);
    const rows = [];
    let lastSection = '';
    for (const r of reqs) {
      const key = reqKey(f.id, r.id);
      const a = state.reqs[key];
      const controls = byReq.get(key) || [];
      if (!matchesRequirement(r, a, filter, controls)) continue;
      if (r.section && r.sectionName && r.section !== lastSection) {
        lastSection = r.section;
        rows.push(el('li', { class: 'req-sub', 'aria-hidden': 'true' }, el('span', { class: 'mono', text: r.section }), ` ${r.sectionName}`));
      }
      rows.push(el('li', {}, reqRow(f, r, a, controls)));
      shown += 1;
    }
    if (!rows.length) continue;
    const gs = gstats.get(g.id);
    groups.push(
      el(
        'section',
        { class: 'req-group glass', 'aria-label': g.name },
        el(
          'header',
          { class: 'req-group-head' },
          el('div', {}, el('h2', { class: 'req-group-name' }, g.id !== g.name && f.groups.length > 1 && !/^g\d+$|^all$/.test(g.id) ? el('span', { class: 'mono subtle', text: `${g.id} ` }) : null, g.name), g.description ? el('p', { class: 'small muted', text: g.description }) : null),
          el(
            'span',
            { class: 'group-prog', title: `${gs.done} of ${gs.applicable} done` },
            el('span', { class: 'mini-bar' }, el('span', { style: `width:${gs.applicable ? (gs.done / gs.applicable) * 100 : 0}%` })),
            el('span', { class: 'small muted', text: `${gs.done}/${gs.applicable}` }),
          ),
        ),
        el('ul', { class: 'req-rows' }, rows),
      ),
    );
  }
  $('#req-groups').replaceChildren(...groups);
  $('#req-none').hidden = shown > 0;
}

function reqRow(f, r, a, controls) {
  const key = reqKey(f.id, r.id);
  const status = a?.status || 'not-started';
  const t = today();
  const meta = [];
  if (controls.length) {
    const inPlace = controls.filter((c) => c.status === 'in-place').length;
    meta.push(el('span', { class: `meta${inPlace ? ' ok' : ''}`, title: `${inPlace} of ${controls.length} linked controls in place` }, icon('shield'), String(controls.length)));
  }
  if (a?.evidence?.length) meta.push(el('span', { class: 'meta', title: plural(a.evidence.length, 'piece of evidence', 'pieces of evidence') }, icon('file'), String(a.evidence.length)));
  if (a?.owner) meta.push(el('span', { class: 'meta owner' }, icon('user'), a.owner));
  if (a?.due && status !== 'implemented' && status !== 'not-applicable') {
    const days = daysBetween(t, a.due);
    meta.push(el('span', { class: `meta due ${toneFor(days)}` }, icon('calendar'), days < 0 ? dueText(days) : fmtDate(a.due, { day: 'numeric', month: 'short' })));
  }
  return el(
    'button',
    { type: 'button', class: `req-row st-row-${status}`, dataset: { key }, 'aria-keyshortcuts': '1 2 3 4' },
    el('span', { class: `st-dot st-${status}`, title: STATUS_LABEL[status] }),
    el('span', { class: 'visually-hidden', text: `${STATUS_LABEL[status]}. ` }),
    el('span', { class: 'req-id mono', text: r.id }),
    el('span', { class: 'req-title', text: r.title }),
    el('span', { class: 'req-meta' }, meta),
  );
}

$('#req-groups').addEventListener('click', (e) => {
  const row = e.target.closest('.req-row');
  if (row) openReq(row.dataset.key);
});

// 1-4 set the status of the focused requirement without opening it.
$('#req-groups').addEventListener('keydown', (e) => {
  const row = e.target.closest?.('.req-row');
  if (!row || e.ctrlKey || e.metaKey || e.altKey) return;
  const status = { 1: 'not-started', 2: 'in-progress', 3: 'implemented', 4: 'not-applicable' }[e.key];
  if (!status) return;
  e.preventDefault();
  const key = row.dataset.key;
  setReqStatus(key, status);
  requestAnimationFrame(() => document.querySelector(`.req-row[data-key="${CSS.escape(key)}"]`)?.focus());
});

function reqLabel(key) {
  const [fid, rid] = splitKey(key);
  const f = frameworkById(state, fid);
  return f ? `${f.short} ${rid}` : key;
}

function setReqStatus(key, status) {
  if (getAssessment(state, key).status === status) return;
  const before = getAssessment(state, key).status;
  commit((s) => setAssessment(s, key, { status }), { log: `Marked ${reqLabel(key)} as ${STATUS_LABEL[status]}` });
  haptic(8);
  capsule.show(`${reqLabel(key)}: ${STATUS_LABEL[status]}`, {
    tone: status === 'implemented' ? 'ok' : 'info',
    action: {
      label: 'Undo',
      onClick: () => {
        commit((s) => setAssessment(s, key, { status: before }));
        refreshOpenSheets();
      },
    },
  });
}

$('#req-search').addEventListener('input', (e) => {
  ui.reqQuery = e.target.value;
  renderFrameworks();
});
initSegmented($('#req-filter'), (v) => {
  ui.reqStatus = v;
  renderFrameworks();
});

/* ------------------------------------------------------------------ dialogs (shared) */

for (const dialog of document.querySelectorAll('dialog.sheet')) {
  // Selecting text and releasing the mouse outside the sheet also "clicks" the backdrop.
  // Close only when the press started on the backdrop too, so a half-filled form is never thrown away.
  let pressedOn = null;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOn = e.target;
  });
  dialog.addEventListener('click', (e) => {
    const onBackdrop = e.target === dialog && (pressedOn === dialog || pressedOn === null);
    pressedOn = null;
    if (onBackdrop || e.target.closest('[data-close]')) dialog.close('cancel');
  });
}

function showSheet(dialog) {
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

/** Builds the small "add evidence" form inside a sheet. onAdd(evidence) returns nothing. */
function evidenceForm(host, onAdd) {
  const name = el('input', { class: 'input', type: 'text', maxlength: '160', placeholder: 'What it is, e.g. “Q3 access review”', 'aria-label': 'Evidence name' });
  const link = el('input', { class: 'input', type: 'url', maxlength: '2000', placeholder: 'Link (optional)', 'aria-label': 'Link to the evidence', inputmode: 'url', spellcheck: 'false' });
  const collected = el('input', { class: 'input', type: 'date', 'aria-label': 'Date collected' });
  const expires = el('input', { class: 'input', type: 'date', 'aria-label': 'Expires (optional)' });
  const err = el('p', { class: 'form-error', role: 'alert', hidden: true });
  const add = () => {
    const n = name.value.trim();
    if (!n) {
      err.textContent = 'Give the evidence a name.';
      err.hidden = false;
      name.focus();
      return;
    }
    if (link.value.trim() && !/^https?:\/\//i.test(link.value.trim())) {
      err.textContent = 'Links must start with https:// or http://';
      err.hidden = false;
      link.focus();
      return;
    }
    const [ev] = normalizeEvidence([{ name: n, link: link.value, collected: collected.value || today(), expires: expires.value }]);
    if (ev.expires && ev.collected && ev.expires < ev.collected) {
      err.textContent = 'The expiry date is before the date it was collected.';
      err.hidden = false;
      expires.focus();
      return;
    }
    err.hidden = true;
    name.value = '';
    link.value = '';
    collected.value = '';
    expires.value = '';
    onAdd(ev);
    name.focus();
  };
  for (const input of [name, link, collected, expires]) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        add();
      }
    });
  }
  host.replaceChildren(
    el('div', { class: 'ev-inputs' }, name, link, el('label', { class: 'ev-date' }, el('span', { class: 'small muted', text: 'Collected' }), collected), el('label', { class: 'ev-date' }, el('span', { class: 'small muted', text: 'Expires' }), expires)),
    el('button', { type: 'button', class: 'btn sm', onclick: add }, icon('plus', 2.4), 'Add evidence'),
    err,
  );
}

function evidenceList(list, onRemove) {
  const t = today();
  if (!list.length) return [el('li', { class: 'small muted ev-empty', text: 'None yet. Add a name and, if you like, a link to where it is kept.' })];
  return list.map((ev) => {
    const days = ev.expires ? daysBetween(t, ev.expires) : null;
    const dates = [ev.collected ? `Collected ${fmtDate(ev.collected)}` : '', ev.expires ? (days < 0 ? `Expired ${fmtDate(ev.expires)}` : `Expires ${fmtDate(ev.expires)}`) : ''].filter(Boolean).join(' · ');
    return el(
      'li',
      { class: 'ev-item' },
      icon('file'),
      el(
        'span',
        { class: 'ev-body' },
        ev.link ? el('a', { href: ev.link, target: '_blank', rel: 'noopener noreferrer', text: ev.name }) : el('span', { text: ev.name }),
        dates ? el('span', { class: `small ${days !== null && days <= SOON_DAYS ? `tone-text-${days < 0 ? 'danger' : 'warn'}` : 'muted'}`, text: dates }) : null,
      ),
      el('button', { type: 'button', class: 'btn icon sm plain', 'aria-label': `Remove ${ev.name}`, onclick: () => onRemove(ev) }, icon('trash')),
    );
  });
}

function refreshOpenSheets() {
  if ($('#req-sheet').open && openReqKey) fillReq(openReqKey, { keepFields: true });
  if ($('#fw-sheet').open) renderManage();
}

/* ------------------------------------------------------------------ requirement sheet */

let openReqKey = null;
const reqSheet = $('#req-sheet');
const reqStatusSeg = initSegmented($('#req-status'), (v) => {
  if (!openReqKey) return;
  saveReqFields.flush();
  setReqStatus(openReqKey, v);
  fillReq(openReqKey, { keepFields: true });
  flashSaved();
});

function flashSaved() {
  const n = $('#req-saved');
  n.textContent = 'Saved';
  clearTimeout(flashSaved.t);
  flashSaved.t = setTimeout(() => (n.textContent = ''), 1600);
}

const saveReqFields = debounce(() => {
  if (!openReqKey) return;
  const key = openReqKey;
  const patch = { owner: $('#req-owner').value, due: $('#req-due').value, notes: $('#req-notes').value };
  const a = getAssessment(state, key);
  if (a.owner === patch.owner.trim() && a.due === patch.due && a.notes === patch.notes) return;
  setAssessment(state, key, patch);
  save();
  flashSaved();
}, 450);

for (const id of ['#req-owner', '#req-notes']) $(id).addEventListener('input', saveReqFields);
$('#req-due').addEventListener('change', () => {
  saveReqFields();
  saveReqFields.flush();
});

reqSheet.addEventListener('close', () => {
  saveReqFields.flush();
  const key = openReqKey;
  openReqKey = null;
  render();
  if (key) requestAnimationFrame(() => document.querySelector(`.req-row[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }));
});

function openReq(key) {
  openReqKey = key;
  fillReq(key);
  showSheet(reqSheet);
}

function fillReq(key, { keepFields = false } = {}) {
  // Text typed a moment ago may still be waiting to be saved; save it before the fields are refilled.
  if (keepFields && key === openReqKey) saveReqFields.flush();
  const [fid, rid] = splitKey(key);
  const f = frameworkById(state, fid);
  const r = f?.requirements.find((x) => x.id === rid);
  if (!f || !r) return;
  const a = getAssessment(state, key);
  $('#req-code').textContent = `${f.short} ${r.id}`;
  $('#req-title').textContent = r.title;
  $('#req-text').textContent = r.text || r.title;
  const src =
    f.wording === 'official'
      ? `Official text of ${f.name}${r.sectionName ? `, ${r.sectionName}` : ''}.`
      : f.wording === 'paraphrased'
        ? `Our own description. See the official ${f.publisher} document for the exact wording.`
        : f.wording === 'summary'
          ? `Plain-language summary of ${f.short} ${r.id}. Not legal advice.`
          : `From your framework ${f.name}.`;
  $('#req-source').textContent = src;
  reqStatusSeg.select(a.status);
  if (!keepFields || document.activeElement !== $('#req-owner')) $('#req-owner').value = a.owner;
  if (!keepFields || document.activeElement !== $('#req-due')) $('#req-due').value = a.due;
  if (!keepFields || document.activeElement !== $('#req-notes')) $('#req-notes').value = a.notes;
  $('#req-notes-label').textContent = a.status === 'not-applicable' ? 'Why it does not apply' : 'Notes';

  // Linked controls
  const linked = state.controls.filter((c) => c.maps.includes(key));
  $('#req-controls').replaceChildren(
    ...(linked.length
      ? linked.map((c) =>
          el(
            'li',
            { class: `link-chip cs-${c.status}` },
            el('span', { class: 'cs-dot', title: CONTROL_STATUS_LABEL[c.status] }),
            el('span', { class: 'mono', text: c.code || '' }),
            el('span', { text: c.name }),
            el('span', { class: 'visually-hidden', text: `, ${CONTROL_STATUS_LABEL[c.status]}` }),
            el(
              'button',
              {
                type: 'button',
                class: 'chip-x',
                'aria-label': `Unlink ${c.name}`,
                onclick: () => {
                  commit((s) => toggleMapping(s, c.id, key, false), { log: `Unlinked ${c.code || c.name} from ${reqLabel(key)}`, undo: `Unlinked ${c.code || c.name}` });
                  fillReq(key, { keepFields: true });
                },
              },
              icon('x', 2.4),
            ),
          ),
        )
      : [el('li', { class: 'small muted', text: 'No control linked yet.' })]),
  );
  const options = state.controls.filter((c) => !c.maps.includes(key));
  const select = $('#req-link');
  select.replaceChildren(
    el('option', { value: '', text: state.controls.length ? (options.length ? 'Link a control…' : 'Every control is linked') : 'No controls yet: add them under Controls' }),
    ...options.map((c) => el('option', { value: c.id, text: c.code ? `${c.code} · ${c.name}` : c.name })),
  );
  select.disabled = !options.length;

  $('#req-evidence').replaceChildren(
    ...evidenceList(a.evidence, (ev) => {
      commit((s) => setAssessment(s, key, { evidence: getAssessment(s, key).evidence.filter((x) => x.id !== ev.id) }), { undo: `Removed “${ev.name}”`, tone: 'info' });
      fillReq(key, { keepFields: true });
    }),
  );
}

$('#req-link').addEventListener('change', (e) => {
  const id = e.target.value;
  if (!id || !openReqKey) return;
  const key = openReqKey;
  const c = state.controls.find((x) => x.id === id);
  commit((s) => toggleMapping(s, id, key, true), { log: `Linked ${c?.code || c?.name} to ${reqLabel(key)}`, toast: `Linked ${c?.code || c?.name}` });
  fillReq(key, { keepFields: true });
  $('#req-link').focus();
});

evidenceForm(document.querySelector('[data-ev-form="req"]'), (ev) => {
  if (!openReqKey) return;
  const key = openReqKey;
  commit((s) => setAssessment(s, key, { evidence: [...getAssessment(s, key).evidence, ev] }), { log: `Added evidence “${ev.name}” to ${reqLabel(key)}` });
  fillReq(key, { keepFields: true });
  flashSaved();
});

/* ------------------------------------------------------------------ controls view */

function controlReview(c, t) {
  if (c.status === 'planned') return { text: 'Not in place yet', tone: '' };
  const due = nextReview(c, t);
  if (!due) return { text: 'No set review', tone: '' };
  if (!c.lastReviewed) return { text: 'Never reviewed', tone: 'warn', days: 0 };
  const days = daysBetween(t, due);
  return { text: dueText(days, { past: 'Review overdue by', zero: 'Review due today', future: 'Review in' }), tone: toneFor(days), days };
}

function coverageBadges(c) {
  const enabled = enabledFrameworks();
  const counts = new Map();
  for (const k of c.maps) {
    const [fid] = splitKey(k);
    counts.set(fid, (counts.get(fid) || 0) + 1);
  }
  return enabled.filter((f) => counts.get(f.id)).map((f) => el('span', { class: 'cov-badge', text: `${f.short} · ${counts.get(f.id)}` }));
}

function renderControls() {
  const t = today();
  const q = ui.ctlQuery.trim().toLowerCase();
  const list = state.controls.filter((c) => {
    if (ui.ctlFilter === 'review') {
      const r = controlReview(c, t);
      if (r.days === undefined || r.days > SOON_DAYS) return false;
    } else if (ui.ctlFilter !== 'all' && c.status !== ui.ctlFilter) return false;
    if (!q) return true;
    const hay = `${c.code} ${c.name} ${c.description} ${c.owner}`.toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  });
  const missing = STARTER_CONTROLS.filter((s) => !state.controls.some((c) => c.code === s.code)).length;
  const starters = $('#add-starters');
  starters.hidden = missing === 0 || state.controls.length === 0;
  starters.textContent = `Add ${plural(missing, 'starter control')}`;
  $('#ctl-empty').hidden = state.controls.length > 0;
  $('#ctl-none').hidden = state.controls.length === 0 || list.length > 0;

  $('#ctl-grid').replaceChildren(
    ...list.map((c) => {
      const rv = controlReview(c, t);
      const badges = coverageBadges(c);
      return el(
        'button',
        { type: 'button', class: `ctl-card glass cs-${c.status}`, dataset: { id: c.id }, onclick: () => openControl(c.id) },
        el(
          'span',
          { class: 'ctl-top' },
          c.code ? el('span', { class: 'chip mono', text: c.code }) : el('span'),
          el('span', { class: `chip cs-chip cs-${c.status}` }, el('span', { class: 'cs-dot' }), CONTROL_STATUS_LABEL[c.status]),
        ),
        el('span', { class: 'ctl-name', text: c.name }),
        el(
          'span',
          { class: 'ctl-meta small' },
          c.owner ? el('span', { class: 'muted' }, icon('user'), c.owner) : null,
          el('span', { class: rv.tone ? `tone-text-${rv.tone}` : 'muted' }, icon('clock'), rv.text),
        ),
        el('span', { class: 'cov' }, badges.length ? badges : el('span', { class: 'small muted', text: 'Not linked to any requirement yet' })),
      );
    }),
  );
}

$('#ctl-search').addEventListener('input', (e) => {
  ui.ctlQuery = e.target.value;
  renderControls();
});
initSegmented($('#ctl-filter'), (v) => {
  ui.ctlFilter = v;
  renderControls();
});

$('#add-starters').addEventListener('click', () => {
  const missing = STARTER_CONTROLS.filter((x) => !state.controls.some((c) => c.code === x.code)).length;
  if (!missing) return capsule.show('All starter controls are already here', { tone: 'info' });
  commit(
    (s) => {
      const n = addStarters(s);
      addLog(s, `Added ${plural(n, 'starter control')}`);
    },
    { undo: `Added ${plural(missing, 'starter control')}` },
  );
});

$('#add-control').addEventListener('click', () => openControl(null));

/* ------------------------------------------------------------------ control sheet */

const ctlSheet = $('#ctl-sheet');
let draft = null;
const ctlStatusSeg = initSegmented($('#c-status'), (v) => {
  if (draft) draft.status = v;
});
$('#c-frequency').replaceChildren(...Object.entries(FREQUENCY_LABEL).map(([v, label]) => el('option', { value: v, text: label })));

function openControl(id) {
  const existing = id ? state.controls.find((c) => c.id === id) : null;
  draft = existing
    ? structuredClone(existing)
    : { id: null, code: '', name: '', description: '', owner: '', status: 'planned', frequency: 'yearly', lastReviewed: '', maps: [], evidence: [] };
  $('#ctl-title').textContent = existing ? 'Edit control' : 'Add control';
  $('#ctl-save').textContent = existing ? 'Save' : 'Add control';
  $('#ctl-delete').hidden = !existing;
  $('#ctl-error').hidden = true;
  $('#c-code').value = draft.code;
  $('#c-name').value = draft.name;
  $('#c-desc').value = draft.description;
  $('#c-owner').value = draft.owner;
  $('#c-frequency').value = draft.frequency;
  $('#c-reviewed').value = draft.lastReviewed;
  ctlStatusSeg.select(draft.status);
  const fwSel = $('#c-map-fw');
  const enabled = enabledFrameworks();
  fwSel.replaceChildren(...enabled.map((f) => el('option', { value: f.id, text: f.short })));
  fwSel.disabled = !enabled.length;
  $('#c-map-q').value = '';
  renderDraftMaps();
  renderMapResults();
  renderDraftEvidence();
  showSheet(ctlSheet);
  if (!existing) requestAnimationFrame(() => $('#c-name').focus());
}

function renderDraftMaps() {
  const enabled = enabledFrameworks();
  const byFw = new Map(enabled.map((f) => [f.id, []]));
  let hidden = 0;
  for (const k of draft.maps) {
    const [fid, rid] = splitKey(k);
    if (byFw.has(fid)) byFw.get(fid).push([k, rid]);
    else hidden += 1;
  }
  const groups = [];
  for (const f of enabled) {
    const list = byFw.get(f.id);
    if (!list.length) continue;
    groups.push(
      el(
        'div',
        { class: 'map-group' },
        el('span', { class: 'map-fw small', text: f.short }),
        ...list.map(([k, rid]) => {
          const r = f.requirements.find((x) => x.id === rid);
          return el(
            'span',
            { class: 'map-chip', title: r?.title || rid },
            el('span', { class: 'mono', text: rid }),
            el(
              'button',
              {
                type: 'button',
                class: 'chip-x',
                'aria-label': `Remove ${f.short} ${rid}`,
                onclick: () => {
                  draft.maps = draft.maps.filter((x) => x !== k);
                  renderDraftMaps();
                  renderMapResults();
                },
              },
              icon('x', 2.4),
            ),
          );
        }),
      ),
    );
  }
  $('#c-maps').replaceChildren(...(groups.length ? groups : [el('p', { class: 'small muted', text: 'Not linked yet. Find requirements below and add them.' })]));
  const fwCount = [...byFw.values()].filter((l) => l.length).length;
  const visible = draft.maps.length - hidden;
  $('#c-map-count').textContent = `${visible ? `${plural(visible, 'requirement')} in ${plural(fwCount, 'framework')}` : ''}${hidden ? `${visible ? ' · ' : ''}+${hidden} in frameworks turned off` : ''}`;
}

function renderMapResults() {
  const f = frameworkById(state, $('#c-map-fw').value);
  const q = $('#c-map-q').value.trim();
  const out = $('#c-map-results');
  if (!f || !q) {
    out.replaceChildren();
    return;
  }
  const matches = f.requirements.filter((r) => !draft.maps.includes(reqKey(f.id, r.id)) && matchesRequirement(r, null, { query: q })).slice(0, 30);
  out.replaceChildren(
    ...(matches.length
      ? matches.map((r) =>
          el(
            'li',
            {},
            el(
              'button',
              {
                type: 'button',
                class: 'map-result',
                onclick: (e) => {
                  draft.maps.push(reqKey(f.id, r.id));
                  renderDraftMaps();
                  const next = e.currentTarget.closest('li').nextElementSibling?.querySelector('button');
                  renderMapResults();
                  (next ? out.querySelector(`[data-rid="${CSS.escape(next.dataset.rid)}"]`) : $('#c-map-q'))?.focus();
                },
                dataset: { rid: r.id },
              },
              icon('plus', 2.4),
              el('span', { class: 'mono', text: r.id }),
              el('span', { text: r.title }),
            ),
          ),
        )
      : [el('li', { class: 'small muted', text: 'No matching requirements left to link.' })]),
  );
}

$('#c-map-q').addEventListener('input', renderMapResults);
$('#c-map-q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    $('#c-map-results button')?.click();
  }
});
$('#c-map-fw').addEventListener('change', renderMapResults);

function renderDraftEvidence() {
  $('#c-evidence').replaceChildren(
    ...evidenceList(draft.evidence, (ev) => {
      draft.evidence = draft.evidence.filter((x) => x.id !== ev.id);
      renderDraftEvidence();
    }),
  );
}
evidenceForm(document.querySelector('[data-ev-form="ctl"]'), (ev) => {
  if (!draft) return;
  draft.evidence.push(ev);
  renderDraftEvidence();
});

$('#c-today').addEventListener('click', () => {
  $('#c-reviewed').value = today();
  if (draft.status === 'planned') ctlStatusSeg.select((draft.status = 'in-place'));
});

$('#ctl-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('#ctl-error');
  const name = $('#c-name').value.trim();
  if (!name) {
    err.textContent = 'Give the control a name.';
    err.hidden = false;
    $('#c-name').focus();
    return;
  }
  if ($('#c-reviewed').value && $('#c-reviewed').value > today()) {
    err.textContent = 'The last review date is in the future.';
    err.hidden = false;
    $('#c-reviewed').focus();
    return;
  }
  const existing = draft.id ? state.controls.find((c) => c.id === draft.id) : null;
  const { control } = normalizeControl({
    ...draft,
    id: draft.id || undefined,
    code: $('#c-code').value,
    name,
    description: $('#c-desc').value,
    owner: $('#c-owner').value,
    frequency: $('#c-frequency').value,
    lastReviewed: $('#c-reviewed').value,
    createdAt: existing?.createdAt,
    updatedAt: Date.now(),
  });
  const reviewed = existing && control.lastReviewed && control.lastReviewed !== existing.lastReviewed;
  commit(
    (s) => {
      const i = s.controls.findIndex((c) => c.id === control.id);
      if (i >= 0) s.controls[i] = control;
      else s.controls.push(control);
    },
    {
      log: existing ? (reviewed ? `Reviewed ${control.code || control.name}` : `Updated ${control.code || control.name}`) : `Added control ${control.code || control.name}`,
      toast: existing ? 'Saved' : 'Control added',
    },
  );
  ctlSheet.close('saved');
});

$('#ctl-delete').addEventListener('click', () => {
  const id = draft.id;
  const c = state.controls.find((x) => x.id === id);
  ctlSheet.close('deleted');
  commit((s) => removeControl(s, id), { log: `Deleted control ${c?.code || c?.name}`, undo: `Deleted ${c?.code || c?.name}`, tone: 'info' });
});

ctlSheet.addEventListener('close', () => {
  draft = null;
});

/* ------------------------------------------------------------------ risks view */

function sortedRisks() {
  return [...state.risks].sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1) || currentScore(b) - currentScore(a) || a.title.localeCompare(b.title));
}

function renderRisks() {
  const ordered = sortedRisks();
  const number = new Map(ordered.map((r, i) => [r.id, i + 1]));
  const open = ordered.filter((r) => r.status === 'open');
  renderHeat(open, number);

  const list = ordered.filter((r) => ui.riskFilter === 'all' || r.status === ui.riskFilter);
  $('#risk-empty').hidden = state.risks.length > 0;
  const t = today();
  const byId = new Map(state.controls.map((c) => [c.id, c]));
  $('#risk-list').replaceChildren(
    ...(list.length || !state.risks.length
      ? list.map((r) => {
          const score = currentScore(r);
          const lv = riskLevel(score);
          const inherent = riskScore(r.likelihood, r.impact);
          const days = r.reviewDate ? daysBetween(t, r.reviewDate) : null;
          const ctl = r.controls.map((id) => byId.get(id)).filter(Boolean);
          return el(
            'li',
            {},
            el(
              'button',
              { type: 'button', class: `risk-row glass${r.status === 'closed' ? ' closed' : ''}`, onclick: () => openRisk(r.id) },
              el('span', { class: 'risk-num mono', text: String(number.get(r.id)) }),
              el('span', { class: `score lv-${lv}`, title: `${RISK_LEVEL_LABEL[lv]} (${score})` }, String(score)),
              el(
                'span',
                { class: 'risk-body' },
                el('span', { class: 'risk-title', text: r.title }),
                el(
                  'span',
                  { class: 'small muted risk-meta' },
                  [
                    r.category,
                    r.owner,
                    TREATMENT_LABEL[r.treatment],
                    ctl.length ? plural(ctl.length, 'control') : r.treatment === 'mitigate' ? 'No controls linked' : '',
                    score !== inherent ? `${inherent} before controls` : '',
                  ]
                    .filter(Boolean)
                    .join(' · '),
                ),
              ),
              r.status === 'closed'
                ? el('span', { class: 'chip', text: 'Closed' })
                : days !== null
                  ? el('span', { class: `small risk-review ${days < 0 ? 'tone-text-danger' : days <= 7 ? 'tone-text-warn' : 'muted'}`, text: days < 0 ? `Review overdue` : `Review ${fmtDate(r.reviewDate, { day: 'numeric', month: 'short' })}` })
                  : el('span'),
            ),
          );
        })
      : [el('li', { class: 'small muted pad-note', text: 'No risks here.' })]),
  );
}

function renderHeat(open, number) {
  const heat = $('#heat');
  const mode = ui.heatMode;
  const cells = [];
  for (let i = 5; i >= 1; i -= 1) {
    for (let l = 1; l <= 5; l += 1) {
      const lv = riskLevel(riskScore(l, i));
      cells.push(
        el(
          'div',
          { class: `cell lv-${lv}`, dataset: { l: String(l), i: String(i) }, title: `${LIKELIHOOD_LABEL[l]} × ${IMPACT_LABEL[i]} = ${riskScore(l, i)}` },
          el('span', { class: 'cell-dots' }),
        ),
      );
    }
  }
  heat.replaceChildren(...cells);
  let unplaced = 0;
  for (const r of open) {
    const pos = riskPosition(r, mode);
    if (!pos) {
      unplaced += 1;
      continue;
    }
    const [l, i] = pos;
    const cell = heat.querySelector(`.cell[data-l="${l}"][data-i="${i}"] .cell-dots`);
    const lv = riskLevel(riskScore(l, i));
    cell.append(
      el('button', {
        type: 'button',
        class: `risk-dot lv-${lv}`,
        dataset: { id: r.id },
        text: String(number.get(r.id)),
        title: r.title,
        'aria-label': `${r.title}. Likelihood ${l}, ${LIKELIHOOD_LABEL[l]}; impact ${i}, ${IMPACT_LABEL[i]}. Arrow keys move it, Enter opens it.`,
      }),
    );
  }
  const note = $('#heat-unplaced');
  note.hidden = !unplaced;
  note.textContent = unplaced ? `${plural(unplaced, 'open risk has', 'open risks have')} no “after controls” score yet. Open ${unplaced === 1 ? 'it' : 'them'} to add one.` : '';
}

$('#ticks-x').replaceChildren(...[1, 2, 3, 4, 5].map((l) => el('span', { text: LIKELIHOOD_LABEL[l] })));
$('#ticks-y').replaceChildren(...[5, 4, 3, 2, 1].map((i) => el('span', { text: IMPACT_LABEL[i] })));

initSegmented($('#heat-mode'), (v) => {
  ui.heatMode = v;
  renderRisks();
});
initSegmented($('#risk-filter'), (v) => {
  ui.riskFilter = v;
  renderRisks();
});

function moveRisk(id, l, i, mode = ui.heatMode) {
  const r = state.risks.find((x) => x.id === id);
  if (!r || l < 1 || l > 5 || i < 1 || i > 5) return false;
  const [cl, ci] = riskPosition(r, mode) || [0, 0];
  if (cl === l && ci === i) return false;
  commit(
    (s) => {
      const x = s.risks.find((y) => y.id === id);
      if (mode === 'residual') {
        x.residualLikelihood = l;
        x.residualImpact = i;
      } else {
        x.likelihood = l;
        x.impact = i;
      }
      x.updatedAt = Date.now();
    },
    { log: `Moved “${r.title}” to ${LIKELIHOOD_LABEL[l].toLowerCase()} × ${IMPACT_LABEL[i].toLowerCase()}${mode === 'residual' ? ' (after controls)' : ''}` },
  );
  haptic(10);
  return true;
}

// Drag a dot to another square. A press without movement opens the risk.
(function heatDrag() {
  const heat = $('#heat');
  let drag = null;
  heat.addEventListener('pointerdown', (e) => {
    const dot = e.target.closest('.risk-dot');
    if (!dot || e.button !== 0) return;
    e.preventDefault();
    drag = { dot, id: dot.dataset.id, x: e.clientX, y: e.clientY, moved: false, target: null };
    dot.setPointerCapture(e.pointerId);
  });
  heat.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    drag.dot.classList.add('dragging');
    drag.dot.style.transform = `translate(${dx}px, ${dy}px) scale(1.15)`;
    drag.dot.style.pointerEvents = 'none';
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cell');
    if (under !== drag.target) {
      drag.target?.classList.remove('drop');
      drag.target = under && heat.contains(under) ? under : null;
      drag.target?.classList.add('drop');
    }
  });
  const end = (e, cancelled) => {
    if (!drag) return;
    const { dot, id, moved, target } = drag;
    drag = null;
    target?.classList.remove('drop');
    dot.classList.remove('dragging');
    dot.style.removeProperty('transform');
    dot.style.removeProperty('pointer-events');
    if (cancelled) return;
    if (!moved) return openRisk(id);
    if (target && moveRisk(id, Number(target.dataset.l), Number(target.dataset.i))) {
      requestAnimationFrame(() => $(`#heat .risk-dot[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }));
    }
  };
  heat.addEventListener('pointerup', (e) => end(e, false));
  heat.addEventListener('pointercancel', (e) => end(e, true));
  heat.addEventListener('click', (e) => {
    // Keyboard activation (Enter / Space) arrives as a click with no pointer press.
    const dot = e.target.closest('.risk-dot');
    if (dot && e.detail === 0) openRisk(dot.dataset.id);
  });
  heat.addEventListener('keydown', (e) => {
    const dot = e.target.closest('.risk-dot');
    if (!dot) return;
    const step = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const r = state.risks.find((x) => x.id === dot.dataset.id);
    const pos = r && riskPosition(r, ui.heatMode);
    if (!pos) return;
    const id = r.id;
    if (moveRisk(id, pos[0] + step[0], pos[1] + step[1])) {
      requestAnimationFrame(() => $(`#heat .risk-dot[data-id="${CSS.escape(id)}"]`)?.focus());
    }
  });
})();

$('#add-risk').addEventListener('click', () => openRisk(null));

/* ------------------------------------------------------------------ risk sheet */

const riskSheet = $('#risk-sheet');
let riskDraft = null;
$('#r-category').replaceChildren(...RISK_CATEGORIES.map((c) => el('option', { value: c, text: c })));

function scaleButtons(host, labels, withNone) {
  const buttons = [];
  if (withNone) buttons.push(el('button', { type: 'button', role: 'radio', dataset: { value: '0' }, 'aria-label': 'Not assessed', title: 'Not assessed', text: '–' }));
  for (let n = 1; n <= 5; n += 1) buttons.push(el('button', { type: 'button', role: 'radio', dataset: { value: String(n) }, 'aria-label': `${n}, ${labels[n]}`, title: labels[n], text: String(n) }));
  buttons[0].setAttribute('aria-checked', 'true');
  // initFx() already gave this control its sliding thumb: keep it, add the buttons after it.
  host.querySelectorAll(':scope > button').forEach((b) => b.remove());
  host.append(...buttons);
}
scaleButtons($('#r-l'), LIKELIHOOD_LABEL, false);
scaleButtons($('#r-i'), IMPACT_LABEL, false);
scaleButtons($('#r-rl'), LIKELIHOOD_LABEL, true);
scaleButtons($('#r-ri'), IMPACT_LABEL, true);

const riskSegs = {};
for (const [id, field] of [
  ['#r-l', 'likelihood'],
  ['#r-i', 'impact'],
  ['#r-rl', 'residualLikelihood'],
  ['#r-ri', 'residualImpact'],
]) {
  riskSegs[field] = initSegmented($(id), (v) => {
    if (!riskDraft) return;
    riskDraft[field] = Number(v);
    // Both halves of the "after" score go together.
    if (field === 'residualLikelihood' && riskDraft[field] && !riskDraft.residualImpact) riskSegs.residualImpact.select(String((riskDraft.residualImpact = riskDraft.impact)));
    if (field === 'residualImpact' && riskDraft[field] && !riskDraft.residualLikelihood) riskSegs.residualLikelihood.select(String((riskDraft.residualLikelihood = riskDraft.likelihood)));
    if (field.startsWith('residual') && !riskDraft[field]) {
      riskDraft.residualLikelihood = 0;
      riskDraft.residualImpact = 0;
      riskSegs.residualLikelihood.select('0');
      riskSegs.residualImpact.select('0');
    }
    renderScores();
  });
}
const treatmentSeg = initSegmented($('#r-treatment'), (v) => {
  if (riskDraft) riskDraft.treatment = v;
});

function renderScores() {
  const out = (node, l, i) => {
    if (!l || !i) {
      node.className = 'score-out muted';
      node.textContent = 'Not assessed yet';
      return;
    }
    const s = riskScore(l, i);
    const lv = riskLevel(s);
    node.className = `score-out lv-text-${lv}`;
    node.replaceChildren(el('span', { class: `score lv-${lv}`, text: String(s) }), ` ${RISK_LEVEL_LABEL[lv]}`);
  };
  out($('#r-score'), riskDraft.likelihood, riskDraft.impact);
  out($('#r-rscore'), riskDraft.residualLikelihood, riskDraft.residualImpact);
}

function openRisk(id) {
  const existing = id ? state.risks.find((r) => r.id === id) : null;
  riskDraft = existing
    ? structuredClone(existing)
    : { id: null, title: '', description: '', category: 'Security', likelihood: 3, impact: 3, residualLikelihood: 0, residualImpact: 0, treatment: 'mitigate', owner: '', controls: [], status: 'open', reviewDate: '' };
  $('#risk-title').textContent = existing ? 'Edit risk' : 'Add risk';
  $('#risk-save').textContent = existing ? 'Save' : 'Add risk';
  $('#risk-delete').hidden = !existing;
  $('#risk-error').hidden = true;
  $('#r-title').value = riskDraft.title;
  $('#r-desc').value = riskDraft.description;
  $('#r-category').value = riskDraft.category;
  $('#r-owner').value = riskDraft.owner;
  $('#r-review').value = riskDraft.reviewDate;
  $('#r-closed').checked = riskDraft.status === 'closed';
  riskSegs.likelihood.select(String(riskDraft.likelihood));
  riskSegs.impact.select(String(riskDraft.impact));
  riskSegs.residualLikelihood.select(String(riskDraft.residualLikelihood));
  riskSegs.residualImpact.select(String(riskDraft.residualImpact));
  treatmentSeg.select(riskDraft.treatment);
  renderScores();
  renderRiskControls();
  showSheet(riskSheet);
  if (!existing) requestAnimationFrame(() => $('#r-title').focus());
}

function renderRiskControls() {
  const host = $('#r-controls');
  $('#r-controls-empty').hidden = state.controls.length > 0;
  host.replaceChildren(
    ...state.controls.map((c) => {
      const on = riskDraft.controls.includes(c.id);
      return el(
        'button',
        {
          type: 'button',
          class: `pick-chip cs-${c.status}`,
          'aria-pressed': String(on),
          onclick: (e) => {
            const now = !riskDraft.controls.includes(c.id);
            riskDraft.controls = now ? [...riskDraft.controls, c.id] : riskDraft.controls.filter((x) => x !== c.id);
            e.currentTarget.setAttribute('aria-pressed', String(now));
          },
        },
        el('span', { class: 'pick-check', 'aria-hidden': 'true' }, icon('check', 3)),
        c.code ? el('span', { class: 'mono', text: c.code }) : null,
        el('span', { text: c.name }),
      );
    }),
  );
}

$('#risk-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('#r-title').value.trim();
  const err = $('#risk-error');
  if (!title) {
    err.textContent = 'Describe the risk in a few words.';
    err.hidden = false;
    $('#r-title').focus();
    return;
  }
  const existing = riskDraft.id ? state.risks.find((r) => r.id === riskDraft.id) : null;
  const { risk } = normalizeRisk({
    ...riskDraft,
    id: riskDraft.id || undefined,
    title,
    description: $('#r-desc').value,
    category: $('#r-category').value,
    owner: $('#r-owner').value,
    reviewDate: $('#r-review').value,
    status: $('#r-closed').checked ? 'closed' : 'open',
    createdAt: existing?.createdAt,
    updatedAt: Date.now(),
  });
  risk.controls = risk.controls.filter((id) => state.controls.some((c) => c.id === id));
  commit(
    (s) => {
      const i = s.risks.findIndex((r) => r.id === risk.id);
      if (i >= 0) s.risks[i] = risk;
      else s.risks.push(risk);
    },
    {
      log: existing ? (existing.status !== risk.status ? `${risk.status === 'closed' ? 'Closed' : 'Reopened'} risk “${risk.title}”` : `Updated risk “${risk.title}”`) : `Added risk “${risk.title}”`,
      toast: existing ? 'Saved' : 'Risk added',
    },
  );
  riskSheet.close('saved');
});

$('#risk-delete').addEventListener('click', () => {
  const id = riskDraft.id;
  const r = state.risks.find((x) => x.id === id);
  riskSheet.close('deleted');
  commit(
    (s) => {
      s.risks = s.risks.filter((x) => x.id !== id);
    },
    { log: `Deleted risk “${r?.title}”`, undo: 'Risk deleted', tone: 'info' },
  );
});

riskSheet.addEventListener('close', () => {
  riskDraft = null;
});

/* ------------------------------------------------------------------ manage frameworks */

const fwSheet = $('#fw-sheet');
function openManage() {
  renderManage();
  $('#cfw-error').hidden = true;
  showSheet(fwSheet);
}
$('#manage-fw').addEventListener('click', openManage);

function renderManage() {
  const byReq = controlsByRequirement(state);
  renderPicker($('#fw-manage'), {
    frameworks: allFrameworks(state),
    selected: (id) => state.frameworks.includes(id),
    posture: (id) => getPosture(state, id).status,
    stats: (f) => frameworkStats(f, state, byReq),
    onToggle: toggleFramework,
    onPosture: (id, v) => {
      const f = frameworkById(state, id);
      commit((s) => setPosture(s, id, { status: v }), { log: `${f.short}: ${POSTURE_LABEL[v]}`, toast: `${f.short}: ${POSTURE_LABEL[v]}`, tone: v === 'have' ? 'ok' : 'info' });
      renderManage();
    },
    onBundle: (ids) => {
      const missing = ids.filter((id) => !state.frameworks.includes(id));
      if (!missing.length) return capsule.show('Already turned on', { tone: 'info', duration: 1600 });
      commit(
        (s) => {
          s.frameworks = [...new Set([...s.frameworks, ...missing])];
          const order = allFrameworks(s).map((x) => x.id);
          s.frameworks.sort((a, b) => order.indexOf(a) - order.indexOf(b));
        },
        { log: `Turned on ${missing.map((id) => frameworkById(state, id).short).join(', ')}`, toast: `Turned on ${plural(missing.length, 'framework')}` },
      );
      renderManage();
    },
    onDelete: deleteCustom,
  });
}

/* ------------------------------------------------------------------ where you stand with a framework */

const postureSheet = $('#posture-sheet');
let postureFw = null;
const postureSeg = initSegmented($('#po-status'), (v) => postureFields(v));

function postureFields(v) {
  postureSheet.querySelector('.po-have').hidden = v !== 'have';
  postureSheet.querySelector('.po-want').hidden = v !== 'want';
  $('#po-hint').textContent =
    v === 'have'
      ? `Add the expiry date and the renewal shows up under Needs attention ${CERT_SOON_DAYS} days before.`
      : 'Working toward it: certification, attestation, assessment or simply being compliant is still ahead. A target date shows up under Needs attention as it gets close.';
}

function openPosture(id) {
  const f = frameworkById(state, id);
  if (!f) return;
  postureFw = id;
  const p = getPosture(state, id);
  $('#po-title').textContent = f.name;
  postureSeg.select(p.status);
  postureFields(p.status);
  $('#po-certified').value = p.certified;
  $('#po-expires').value = p.expires;
  $('#po-body').value = p.body;
  $('#po-target').value = p.target;
  $('#po-scope').value = p.scope;
  showSheet(postureSheet);
}

$('#posture-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = frameworkById(state, postureFw);
  if (!f) return postureSheet.close();
  const status = $('#po-status [aria-checked="true"]')?.dataset.value || 'want';
  const patch = {
    status,
    certified: $('#po-certified').value,
    expires: $('#po-expires').value,
    body: $('#po-body').value,
    target: $('#po-target').value,
    scope: $('#po-scope').value,
  };
  commit((s) => setPosture(s, f.id, patch), { log: `${f.short}: ${POSTURE_LABEL[status]}`, toast: `${f.short}: ${POSTURE_LABEL[status]}`, tone: status === 'have' ? 'ok' : 'info' });
  postureSheet.close();
});

function toggleFramework(id, on) {
  const f = frameworkById(state, id);
  commit(
    (s) => {
      s.frameworks = on ? [...new Set([...s.frameworks, id])] : s.frameworks.filter((x) => x !== id);
      // keep the bundled order
      const order = allFrameworks(s).map((x) => x.id);
      s.frameworks.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    },
    { log: `${on ? 'Turned on' : 'Turned off'} ${f.name}`, toast: on ? `${f.short} turned on` : `${f.short} turned off. Its data is kept.`, tone: on ? 'ok' : 'info' },
  );
  if (!started()) {
    fwSheet.close();
    location.hash = '#overview';
  } else renderManage();
}

function deleteCustom(f) {
  commit(
    (s) => {
      s.custom = s.custom.filter((x) => x.id !== f.id);
      s.frameworks = s.frameworks.filter((x) => x !== f.id);
      for (const k of Object.keys(s.reqs)) if (splitKey(k)[0] === f.id) delete s.reqs[k];
      for (const c of s.controls) c.maps = c.maps.filter((k) => splitKey(k)[0] !== f.id);
    },
    { log: `Deleted framework ${f.name}`, undo: `Deleted ${f.short}`, tone: 'info' },
  );
  if (started()) renderManage();
  else fwSheet.close();
}

$('#cfw-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('#cfw-error');
  const name = $('#cfw-name').value.trim();
  const parsed = parseRequirementLines($('#cfw-reqs').value);
  if (!name) {
    err.textContent = 'Give the framework a name.';
    err.hidden = false;
    $('#cfw-name').focus();
    return;
  }
  if (!parsed.requirements.length) {
    err.textContent = 'Add at least one requirement, one per line.';
    err.hidden = false;
    $('#cfw-reqs').focus();
    return;
  }
  if (state.custom.length >= 20) {
    err.textContent = 'You can add up to 20 frameworks of your own.';
    err.hidden = false;
    return;
  }
  const { framework } = normalizeCustomFramework({ name, short: $('#cfw-short').value, groups: parsed.groups, requirements: parsed.requirements });
  err.hidden = true;
  commit(
    (s) => {
      s.custom.push(framework);
      s.frameworks.push(framework.id);
    },
    { log: `Added framework ${framework.name}`, toast: `${framework.short} added with ${plural(framework.requirements.length, 'requirement')}` },
  );
  $('#cfw-form').reset();
  $('#add-fw').open = false;
  renderManage();
});

document.addEventListener('click', (e) => {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (action === 'manage-fw') openManage();
  else if (action === 'starters') $('#add-starters').click();
  else if (action === 'add-control') openControl(null);
  else if (action === 'add-risk') openRisk(null);
});

/* ------------------------------------------------------------------ reports */

function renderReports() {
  const t = today();
  const buttons = [];
  const byReq = controlsByRequirement(state);
  for (const f of enabledFrameworks()) {
    buttons.push(
      repButton(`${f.short} requirements`, plural(f.requirements.length, 'row'), () =>
        download(`covenara-${slug(f.short)}-${t}.csv`, toCsv(frameworkRows(f, state, byReq)), 'text/csv;charset=utf-8'),
      ),
    );
    if (f.id === 'iso27001') {
      buttons.push(
        repButton('ISO 27001 Statement of Applicability', 'Annex A controls, applicability and justification', () =>
          download(`covenara-statement-of-applicability-${t}.csv`, toCsv(soaRows(f, state, byReq)), 'text/csv;charset=utf-8'),
        ),
      );
    }
  }
  buttons.push(
    repButton('Where we stand', `${plural(enabledFrameworks().length, 'framework')}: have or working toward, dates, progress`, () =>
      download(`covenara-where-we-stand-${t}.csv`, toCsv(postureRows(state, allFrameworks(state), byReq)), 'text/csv;charset=utf-8'),
    ),
    repButton('Control library', plural(state.controls.length, 'control'), () =>
      download(`covenara-controls-${t}.csv`, toCsv(controlRows(state, allFrameworks(state), t)), 'text/csv;charset=utf-8'),
    ),
    repButton('Risk register', plural(state.risks.length, 'risk'), () => download(`covenara-risks-${t}.csv`, toCsv(riskRows(state)), 'text/csv;charset=utf-8')),
  );
  $('#rep-buttons').replaceChildren(...buttons);
  if (document.activeElement !== $('#org-name')) $('#org-name').value = state.org.name;
}

function repButton(title, sub, onclick) {
  return el(
    'button',
    { type: 'button', class: 'rep-btn', onclick: () => (onclick(), capsule.show(`Downloaded ${title}`, { tone: 'ok', duration: 1800 })) },
    el('span', { class: 'rep-icon' }, icon('table')),
    el('span', { class: 'rep-text' }, el('span', { text: title }), el('span', { class: 'small muted', text: sub })),
    icon('download'),
  );
}

$('#org-name').addEventListener('change', (e) => {
  const name = e.target.value.trim().slice(0, 120);
  if (name === state.org.name) return;
  commit((s) => (s.org.name = name), { toast: 'Saved' });
});

$('#export-btn').addEventListener('click', () => {
  download(`covenara-backup-${today()}.json`, exportState(state), 'application/json');
  state.meta.lastBackup = Date.now();
  save();
  capsule.show('Backup downloaded. Keep it somewhere safe.', { tone: 'ok' });
});

$('#import-btn').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) return capsule.show('That file is too large to be a Covenara backup.', { tone: 'danger' });
  let raw;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    return capsule.show('That file could not be read. Choose a Covenara backup (.json).', { tone: 'danger' });
  }
  if (!raw || typeof raw !== 'object' || (raw.app !== 'covenara' && !Array.isArray(raw.frameworks))) {
    return capsule.show('That file is not a Covenara backup.', { tone: 'danger' });
  }
  const { state: next, errors } = normalizeState(raw, BUILT_IN_IDS);
  commit(
    (s) => {
      const meta = s.meta;
      Object.assign(s, next);
      s.meta = { ...meta, demo: false };
      const exported = new Date(raw.exportedAt);
      addLog(s, `Restored a backup${raw.exportedAt && !Number.isNaN(+exported) ? ` from ${fmtDate(todayLocal(exported))}` : ''}`);
    },
    { undo: errors.length ? `Backup restored. ${plural(errors.length, 'entry', 'entries')} could not be read.` : 'Backup restored', tone: errors.length ? 'warn' : 'ok' },
  );
  location.hash = '#overview';
});

$('#unreadable-download').addEventListener('click', () => {
  const copy = store.unreadableCopy();
  if (copy) download(`covenara-unreadable-${today()}.json`, copy, 'application/json');
  // The user has the copy now: stop keeping it, stop warning, and save normally again.
  store.discardUnreadable();
  delete state.unreadable;
  save();
  render();
});

function confirmSheet(title, text, okLabel) {
  const d = $('#confirm-sheet');
  $('#confirm-title').textContent = title;
  $('#confirm-text').textContent = text;
  $('#confirm-ok').textContent = okLabel;
  d.returnValue = '';
  showSheet(d);
  return new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue === 'ok'), { once: true }));
}

$('#erase-btn').addEventListener('click', async () => {
  const ok = await confirmSheet('Erase this board?', 'Every framework choice, status, control, risk and note on this device will be removed. You can undo straight after, but download a backup first if you might want it later.', 'Erase');
  if (!ok) return;
  commit((s) => Object.assign(s, emptyState()), { undo: 'Board erased', tone: 'info' });
  location.hash = '#overview';
});

/* ------------------------------------------------------------------ printable summary */

$('#print-btn').addEventListener('click', () => {
  buildPrint();
  window.print();
});

function buildPrint() {
  const t = today();
  const byReq = controlsByRequirement(state);
  const fwRows = enabledFrameworks().map((f) => {
    const s = frameworkStats(f, state, byReq);
    return el('tr', {}, el('td', { text: f.name }), el('td', { text: pct(s.readiness) }), el('td', { text: String(s.done) }), el('td', { text: String(s.inProgress) }), el('td', { text: String(s.notStarted) }), el('td', { text: String(s.na) }), el('td', { text: pct(s.applicable ? s.covered / s.applicable : 0) }));
  });
  const att = attention(state, allFrameworks(state), t).slice(0, 15);
  const risks = sortedRisks().filter((r) => r.status === 'open').slice(0, 12);
  const byId = new Map(state.controls.map((c) => [c.id, c]));
  const ctl = { planned: 0, 'in-place': 0, 'needs-attention': 0 };
  for (const c of state.controls) ctl[c.status] += 1;
  const table = (head, rows) => el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { text: h })))), el('tbody', {}, ...rows));
  $('#print-report').replaceChildren(
    el('header', {}, el('p', { class: 'p-eyebrow', text: state.org.name || 'Compliance summary' }), el('h1', { text: 'Compliance summary' }), el('p', { text: `Prepared ${fmtDate(t, { day: 'numeric', month: 'long', year: 'numeric' })} with Covenara` })),
    el('h2', { text: 'Frameworks' }),
    table(['Framework', 'Progress', 'Done', 'In progress', 'To do', 'Not applicable', 'Covered by controls'], fwRows),
    el('h2', { text: 'Controls' }),
    el('p', { text: `${plural(state.controls.length, 'control')}: ${ctl['in-place']} in place, ${ctl.planned} planned, ${ctl['needs-attention']} needing attention.` }),
    el('h2', { text: 'Needs attention' }),
    att.length ? table(['Item', 'When'], att.map((a) => el('tr', {}, el('td', { text: a.title }), el('td', { text: attentionText(a) })))) : el('p', { text: 'Nothing due in the next 30 days.' }),
    el('h2', { text: 'Top open risks' }),
    risks.length
      ? table(
          ['Risk', 'Level', 'Owner', 'Decision', 'Controls'],
          risks.map((r) => el('tr', {}, el('td', { text: r.title }), el('td', { text: `${RISK_LEVEL_LABEL[riskLevel(currentScore(r))]} (${currentScore(r)})` }), el('td', { text: r.owner }), el('td', { text: TREATMENT_LABEL[r.treatment] }), el('td', { text: r.controls.map((id) => byId.get(id)?.code || byId.get(id)?.name).filter(Boolean).join(', ') }))),
        )
      : el('p', { text: 'No open risks recorded.' }),
    el('p', { class: 'p-foot', text: 'Covenara helps organize compliance work. It is not legal advice and does not replace an audit.' }),
  );
}

/* ------------------------------------------------------------------ start */

readHash();
render();
if (location.hash && !started()) history.replaceState(null, '', location.pathname + location.search);
if (broughtOver?.moved) {
  if (!broughtOver.saved) capsule.show('Your Trustboard board is shown, but there was no room to save it. Free some browser storage and reload.', { tone: 'warn', duration: 9000 });
  else capsule.show(broughtOver.joined ? 'Your Trustboard board was joined with this one' : 'Your board was brought over from Trustboard', { tone: 'ok', duration: 7000 });
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ------------------------------------------------------------------ quick actions */

initSuite({
  id: 'covenara',
  commands: () => {
    if (!started()) return [{ label: 'Try it with sample data', hint: 'A made-up company', words: 'demo example', run: () => $('#ob-demo').click() }];
    const go = (hash) => () => (location.hash = hash);
    return [
      { label: 'Add a control', hint: 'Something you do to stay compliant', words: 'new create', run: () => openControl(null) },
      { label: 'Add a risk', hint: 'With likelihood and impact', words: 'new create register', run: () => openRisk(null) },
      { label: 'Turn frameworks on or off', hint: 'More than 40 built in', words: 'add manage standard law', run: openManage },
      { label: 'Download a backup', hint: 'Everything in one file', words: 'export save', run: () => $('#export-btn').click() },
      { label: 'Print a summary', hint: 'Or save it as a PDF', words: 'report audit', run: () => $('#print-btn').click() },
      ...VIEWS.map((v) => ({ group: 'Go to', label: v[0].toUpperCase() + v.slice(1), words: 'open page view', run: go(`#${v}`) })),
      ...enabledFrameworks().map((f) => ({ group: 'Frameworks', label: f.short, hint: f.name, run: go(`#frameworks/${encodeURIComponent(f.id)}`) })),
      ...state.controls.map((c) => ({ group: 'Controls', label: c.name, hint: c.code, words: c.owner, run: () => openControl(c.id) })),
      ...state.risks.map((r) => ({ group: 'Risks', label: r.title, hint: r.category, words: r.owner, run: () => openRisk(r.id) })),
    ];
  },
});

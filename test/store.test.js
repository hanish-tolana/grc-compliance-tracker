import test from 'node:test';
import assert from 'node:assert/strict';
import { OLD_STORAGE_KEY, OLD_UNREADABLE_KEY, STORAGE_KEY, UNREADABLE_KEY, createStore } from '../app/store.js';
import { emptyState, exportState, normalizeControl, normalizeState } from '../app/model.js';

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) };
}

test('empty storage gives an empty board; writes round-trip', () => {
  const mem = memory();
  const store = createStore(mem, ['soc2']);
  const s = store.read();
  assert.deepEqual(s.frameworks, []);
  s.frameworks = ['soc2'];
  s.org.name = 'Acme';
  store.write(s);
  const again = createStore(mem, ['soc2']).read();
  assert.deepEqual(again.frameworks, ['soc2']);
  assert.equal(again.org.name, 'Acme');
  assert.equal(again.unreadable, undefined);
});

test('unreadable data is kept aside before anything can overwrite it', () => {
  const mem = memory({ [STORAGE_KEY]: '{not json' });
  const store = createStore(mem, []);
  const s = store.read();
  assert.equal(s.unreadable, true);
  assert.equal(mem.getItem(UNREADABLE_KEY), '{not json');
  store.write(emptyState());
  assert.equal(mem.getItem(UNREADABLE_KEY), '{not json', 'the copy survives a save');
});

test('data from a newer version is kept aside too', () => {
  const raw = JSON.stringify({ version: 99, frameworks: [] });
  const mem = memory({ [STORAGE_KEY]: raw });
  assert.equal(createStore(mem, []).read().unreadable, true);
  assert.equal(mem.getItem(UNREADABLE_KEY), raw);
});

test('when there is no room for the copy, saving waits until it is released', () => {
  const mem = memory({ [STORAGE_KEY]: '[]' });
  const full = { ...mem, setItem: () => { throw new Error('QuotaExceededError'); } };
  const store = createStore(full, []);
  store.read();
  assert.equal(store.canSave(), false);
  assert.throws(() => store.write(emptyState()), /not been kept/);
  assert.equal(store.unreadableCopy(), '[]');
  store.release();
  assert.equal(store.canSave(), true);
});

test('a backup restores to the same board', () => {
  const s = emptyState();
  s.frameworks = ['soc2'];
  s.reqs['soc2:CC6.1'] = { status: 'implemented', owner: 'IT', due: '', notes: '', evidence: [], updatedAt: 5 };
  s.log.push({ at: 1, text: 'x' });
  const back = normalizeState(JSON.parse(exportState(s)), ['soc2']);
  assert.deepEqual(back.errors, []);
  assert.deepEqual(back.state.reqs, s.reqs);
  assert.deepEqual(back.state.frameworks, ['soc2']);
});

/* ------------------------------------------------------------------ boards from when the app was called Trustboard */

const board = (over = {}) => ({ ...emptyState(), ...over });
const control = (id, over = {}) => normalizeControl({ id, name: `Control ${id}`, createdAt: 1, updatedAt: 1, ...over }).control;
const answer = (over) => ({ status: 'not-started', owner: '', due: '', notes: '', evidence: [], updatedAt: 1, ...over });
const FW = ['soc2', 'iso27001'];
const open = (initial, wrap = (m) => m) => {
  const mem = memory(Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])));
  const store = createStore(wrap(mem), FW);
  const old = store.bringOver(store.read());
  return { mem, store, old, saved: () => JSON.parse(mem.getItem(STORAGE_KEY)) };
};

test('an old board moves into an empty one, once', () => {
  const was = board({ org: { name: 'Acme' }, frameworks: ['soc2'], reqs: { 'soc2:CC6.1': answer({ status: 'implemented' }) }, controls: [control('a')] });
  const { mem, store, old, saved } = open({ [OLD_STORAGE_KEY]: was });
  assert.deepEqual([old.moved, old.joined, old.saved], [true, false, true]);
  assert.equal(mem.getItem(OLD_STORAGE_KEY), null);
  assert.deepEqual([saved().org, saved().frameworks, saved().reqs, saved().controls], [was.org, was.frameworks, was.reqs, was.controls]);
  assert.equal(store.bringOver(store.read()), null, 'nothing is left to move');
  assert.equal(open({}).old, null, 'nothing happens for someone new');
});

test('two boards are joined and nothing entered on either is lost', () => {
  const link = (id) => ({ id, name: `File ${id}`, link: '', collected: '', expires: '' });
  const was = board({
    org: { name: 'Old name' }, frameworks: ['soc2'], posture: { soc2: { status: 'have', expires: '2027-05-01', body: 'Auditor' } },
    reqs: { 'soc2:CC6.1': answer({ status: 'implemented', owner: 'IT', notes: 'old note', evidence: [link('x')] }), 'soc2:CC6.2': answer({ status: 'in-progress' }) },
    controls: [control('a')], risks: [{ id: 'r', title: 'Phishing', likelihood: 4, impact: 4, controls: ['a'] }], log: [{ at: 1, text: 'old line' }],
  });
  const now = board({
    org: { name: 'Acme' }, frameworks: ['iso27001'], posture: { soc2: { status: 'have', expires: '2028-01-01' } },
    reqs: { 'soc2:CC6.1': answer({ status: 'in-progress', notes: 'new note', evidence: [link('y')], updatedAt: 9 }) }, controls: [control('b')],
  });
  const { old, saved } = open({ [OLD_STORAGE_KEY]: was, [STORAGE_KEY]: now });
  assert.equal(old.joined, true);
  const s = saved();
  assert.equal(s.org.name, 'Acme');
  assert.deepEqual(s.frameworks, ['iso27001', 'soc2']);
  assert.deepEqual([s.posture.soc2.expires, s.posture.soc2.body], ['2028-01-01', 'Auditor']);
  const a = s.reqs['soc2:CC6.1'];
  assert.deepEqual([a.status, a.owner, a.notes, a.evidence.map((e) => e.id)], ['in-progress', 'IT', 'new note\n\nold note', ['y', 'x']]);
  assert.equal(s.reqs['soc2:CC6.2'].status, 'in-progress');
  assert.deepEqual(s.controls.map((c) => c.id), ['b', 'a']);
  assert.deepEqual(s.risks[0].controls, ['a']);
  assert.ok(s.log.some((e) => e.text === 'old line'));
});

test('a starter control on both boards stays one control and keeps the work done on it', () => {
  const same = { code: 'IAM-01', name: 'Multi-factor sign-in', description: 'Everyone' };
  const was = board({ controls: [control('a', { ...same, status: 'in-place', owner: 'IT', maps: ['soc2:CC6.1'], updatedAt: 5 })], risks: [{ id: 'r', title: 'Phishing', controls: ['a'] }] });
  const now = board({ controls: [control('b', { ...same, maps: ['soc2:CC6.1', 'soc2:CC6.2'], createdAt: 9, updatedAt: 9 })] });
  const s = open({ [OLD_STORAGE_KEY]: was, [STORAGE_KEY]: now }).saved();
  assert.deepEqual(s.controls.map((c) => [c.id, c.status, c.owner, c.maps]), [['b', 'in-place', 'IT', ['soc2:CC6.1']]]);
  assert.deepEqual(s.risks[0].controls, ['b'], 'the risk points to the joined control');
});

test('sample data never mixes with a real board', () => {
  const real = board({ org: { name: 'Acme' }, frameworks: ['soc2'] });
  const sample = board({ org: { name: 'Sample Co.' }, frameworks: ['iso27001'], meta: { demo: true } });
  const a = open({ [OLD_STORAGE_KEY]: real, [STORAGE_KEY]: sample });
  assert.deepEqual([a.saved().org.name, a.saved().frameworks, a.saved().meta.demo, a.old.joined], ['Acme', ['soc2'], undefined, false]);
  const b = open({ [OLD_STORAGE_KEY]: sample, [STORAGE_KEY]: real });
  assert.deepEqual([b.saved().org.name, b.saved().frameworks, b.saved().meta.demo, b.old.moved], ['Acme', ['soc2'], undefined, false]);
  assert.equal(b.mem.getItem(OLD_STORAGE_KEY), null);
});

test('with no room to save, the old board is shown and stays where it is; joining it again changes nothing', () => {
  const was = board({ org: { name: 'Acme' }, reqs: { 'soc2:CC6.1': answer({ notes: 'note' }) }, controls: [control('a')] });
  const { mem, old } = open({ [OLD_STORAGE_KEY]: was }, (m) => ({ ...m, setItem: () => { throw new Error('QuotaExceededError'); } }));
  assert.deepEqual([old.state.org.name, old.moved, old.saved], ['Acme', true, false]);
  assert.ok(mem.getItem(OLD_STORAGE_KEY));
  const s = open({ [OLD_STORAGE_KEY]: was, [STORAGE_KEY]: old.state }).saved();
  assert.deepEqual([s.controls.length, s.reqs['soc2:CC6.1'].notes], [1, 'note']);
});

test('an old board that cannot be read, or does not fit, is kept as the copy to download', () => {
  const broken = open({ [OLD_STORAGE_KEY]: '{broken', [STORAGE_KEY]: board({ org: { name: 'Acme' } }) });
  assert.deepEqual([broken.old.state.unreadable, broken.old.state.org.name, broken.mem.getItem(UNREADABLE_KEY), broken.mem.getItem(OLD_STORAGE_KEY)], [true, 'Acme', '{broken', null]);
  const kept = open({ [OLD_UNREADABLE_KEY]: 'earlier copy' });
  assert.deepEqual([kept.old.state.unreadable, kept.mem.getItem(UNREADABLE_KEY), kept.mem.getItem(OLD_UNREADABLE_KEY)], [true, 'earlier copy', null]);
  const taken = open({ [OLD_STORAGE_KEY]: '{broken', [UNREADABLE_KEY]: 'another copy' });
  assert.deepEqual([taken.mem.getItem(UNREADABLE_KEY), taken.mem.getItem(OLD_STORAGE_KEY)], ['another copy', '{broken'], 'neither copy is overwritten');
  const many = (p) => Array.from({ length: 600 }, (_, i) => control(`${p}${i}`));
  const big = open({ [OLD_STORAGE_KEY]: board({ controls: many('a') }), [STORAGE_KEY]: board({ controls: many('b') }) });
  assert.equal(big.saved().controls.length, 1000);
  assert.equal(JSON.parse(big.mem.getItem(UNREADABLE_KEY)).controls.length, 600, 'the whole old board is in the copy');
});

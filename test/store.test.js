import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, UNREADABLE_KEY, createStore } from '../app/store.js';
import { emptyState, exportState, normalizeState } from '../app/model.js';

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

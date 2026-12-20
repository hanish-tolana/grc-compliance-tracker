import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN } from '../app/catalog/index.js';
import { STARTER_CONTROLS, starterControls } from '../app/catalog/starter-controls.js';
import { demoState } from '../app/demo.js';
import { attention, frameworkStats, normalizeState } from '../app/model.js';

test('every starter mapping points at a real requirement', () => {
  const ids = new Map(BUILT_IN.map((f) => [f.id, new Set(f.requirements.map((r) => r.id))]));
  const missing = [];
  for (const c of STARTER_CONTROLS) {
    for (const [fid, list] of Object.entries(c.maps)) {
      assert.ok(ids.has(fid), `${c.code} maps to unknown framework ${fid}`);
      for (const id of list) if (!ids.get(fid).has(id)) missing.push(`${c.code} → ${fid} ${id}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('starter controls have unique codes, names and at least two frameworks each', () => {
  assert.equal(STARTER_CONTROLS.length, 28);
  assert.equal(new Set(STARTER_CONTROLS.map((c) => c.code)).size, 28);
  for (const c of STARTER_CONTROLS) {
    assert.ok(c.name.length <= 120 && c.description.length > 20, c.code);
    assert.ok(Object.keys(c.maps).length >= 2, `${c.code} spans only one framework`);
  }
  const built = starterControls(BUILT_IN);
  assert.equal(built.length, 28);
  assert.ok(built.every((c) => c.status === 'planned' && c.maps.length));
});

test('sample data is valid, repeatable and looks partly done', () => {
  const now = Date.UTC(2026, 11, 20);
  const a = demoState(BUILT_IN, '2026-12-20', now);
  const b = demoState(BUILT_IN, '2026-12-20', now);
  assert.deepEqual(a, b);
  const again = normalizeState(JSON.parse(JSON.stringify(a)), BUILT_IN.map((f) => f.id), now);
  assert.deepEqual(again.errors, []);
  assert.deepEqual(a.frameworks, ['nist-csf-2', 'soc2', 'iso27001']);
  for (const f of BUILT_IN.filter((x) => a.frameworks.includes(x.id))) {
    const s = frameworkStats(f, a);
    assert.ok(s.readiness > 0.2 && s.readiness < 0.9, `${f.id} readiness ${s.readiness}`);
  }
  assert.equal(a.risks.length, 9);
  assert.ok(attention(a, BUILT_IN, '2026-12-20').length > 0);
});

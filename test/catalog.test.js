import test from 'node:test';
import assert from 'node:assert/strict';
import { userInfo } from 'node:os';
import nist from '../app/catalog/nist-csf-2.js';
import soc2 from '../app/catalog/soc2.js';
import iso27001 from '../app/catalog/iso27001.js';
import gdpr from '../app/catalog/gdpr.js';
import hipaa from '../app/catalog/hipaa.js';
import { BUILT_IN, BUILT_IN_IDS, BUNDLES, CATEGORIES, META, metaFor } from '../app/catalog/index.js';

// Every bundled catalog is checked the same way; the five original ones also have checks of their own below.
const catalogs = BUILT_IN;
const WORDINGS = ['official', 'paraphrased', 'summary'];
const HIPAA_KINDS = ['standard', 'required', 'addressable'];
// No local paths or credits in the data, and not the name of whoever runs this (unless it is a build machine).
const me = userInfo().username.replace(/[^\w-]/g, '');
const FORBIDDEN = new RegExp(`${me.length > 3 && !/^(runner\w*|root|user|admin\w*)$/i.test(me) ? `\\b${me}\\b|` : ''}\\w:\\\\Users|\\bApp` + 'Data|claude|anthropic', 'i');

const nonEmpty = (value, label) => {
  assert.equal(typeof value, 'string', `${label} should be a string`);
  assert.ok(value.trim().length > 0, `${label} should not be empty`);
};

test('the original five catalogs keep their stable ids and come first', () => {
  assert.deepEqual(BUILT_IN_IDS.slice(0, 5), ['nist-csf-2', 'soc2', 'iso27001', 'gdpr', 'hipaa']);
  assert.deepEqual([nist, soc2, iso27001, gdpr, hipaa].map((c) => c.id), BUILT_IN_IDS.slice(0, 5));
  assert.equal(new Set(BUILT_IN_IDS).size, BUILT_IN_IDS.length, 'duplicate framework id');
  assert.ok(BUILT_IN.length >= 40, `only ${BUILT_IN.length} frameworks bundled`);
});

test('every bundled framework has picker metadata and a lowercase id', () => {
  const catIds = new Set(CATEGORIES.map((c) => c.id));
  for (const f of BUILT_IN) {
    assert.match(f.id, /^[a-z0-9-]+$/, `${f.id} is not a safe id`);
    const m = META[f.id];
    assert.ok(m, `${f.id} has no META entry`);
    assert.ok(catIds.has(m.category), `${f.id} has unknown category ${m.category}`);
    assert.equal(typeof m.region, 'string');
    assert.equal(typeof m.certifiable, 'boolean');
    assert.ok(m.blurb.length > 20 && m.blurb.length <= 120, `${f.id} blurb length ${m.blurb.length}`);
    assert.equal(metaFor(f), m);
  }
  assert.deepEqual(metaFor({ id: 'custom-x' }).category, 'custom');
  for (const b of BUNDLES) {
    assert.ok(b.frameworks.length >= 2, `${b.id} bundle is too small`);
    for (const id of b.frameworks) assert.ok(BUILT_IN_IDS.includes(id), `${b.id} bundle names unknown ${id}`);
  }
  for (const c of CATEGORIES) assert.ok(BUILT_IN.some((f) => META[f.id].category === c.id), `category ${c.id} is empty`);
});

test('no catalog text contains anything private or any tool name', () => {
  for (const f of BUILT_IN) {
    const blob = JSON.stringify(f);
    assert.ok(!FORBIDDEN.test(blob), `${f.id} contains forbidden text`);
  }
});

for (const cat of catalogs) {
  test(`${cat.id}: top-level fields are present and valid`, () => {
    for (const key of ['id', 'name', 'short', 'publisher', 'version', 'url', 'wording', 'note']) {
      nonEmpty(cat[key], `${cat.id}.${key}`);
    }
    assert.ok(cat.short.length <= 14, `${cat.id}.short is longer than 14 characters`);
    assert.ok(WORDINGS.includes(cat.wording), `${cat.id}.wording "${cat.wording}" is not valid`);
    assert.match(cat.url, /^https:\/\//, `${cat.id}.url should be https`);
    assert.ok(Array.isArray(cat.groups) && cat.groups.length > 0, `${cat.id} needs groups`);
    assert.ok(Array.isArray(cat.requirements) && cat.requirements.length > 0, `${cat.id} needs requirements`);
  });

  test(`${cat.id}: groups have unique ids, names and descriptions`, () => {
    const ids = new Set();
    for (const g of cat.groups) {
      nonEmpty(g.id, `${cat.id} group id`);
      nonEmpty(g.name, `${cat.id} group ${g.id} name`);
      nonEmpty(g.description, `${cat.id} group ${g.id} description`);
      assert.ok(!ids.has(g.id), `${cat.id} has duplicate group id ${g.id}`);
      ids.add(g.id);
    }
  });

  test(`${cat.id}: requirements are well formed`, () => {
    const groupIds = new Set(cat.groups.map((g) => g.id));
    const ids = new Set();
    for (const r of cat.requirements) {
      const where = `${cat.id} ${r.id}`;
      for (const key of ['id', 'group', 'title', 'text']) nonEmpty(r[key], `${where}.${key}`);
      assert.equal(typeof r.section, 'string', `${where}.section should be a string`);
      assert.equal(typeof r.sectionName, 'string', `${where}.sectionName should be a string`);
      if (r.section) nonEmpty(r.sectionName, `${where}.sectionName`);
      assert.ok(!ids.has(r.id), `${cat.id} has duplicate requirement id ${r.id}`);
      ids.add(r.id);
      assert.ok(groupIds.has(r.group), `${where} uses unknown group ${r.group}`);
      assert.ok(r.title.length <= 60, `${where} title is ${r.title.length} characters (max 60)`);
      assert.equal(r.title, r.title.trim(), `${where} title has stray whitespace`);
      assert.equal(r.text, r.text.trim(), `${where} text has stray whitespace`);
      if (r.kind !== undefined) assert.ok(typeof r.kind === 'string' && r.kind.length <= 24, `${where} has a bad kind`);
      assert.ok(r.text.length >= 20, `${where} text is too short`);
    }
  });

  test(`${cat.id}: every group is used`, () => {
    const used = new Set(cat.requirements.map((r) => r.group));
    for (const g of cat.groups) assert.ok(used.has(g.id), `${cat.id} group ${g.id} has no requirements`);
  });
}

test('NIST CSF 2.0 has 6 functions, 22 categories and 106 subcategories', () => {
  assert.equal(nist.wording, 'official');
  assert.equal(nist.groups.length, 6);
  assert.deepEqual(nist.groups.map((g) => g.id), ['GV', 'ID', 'PR', 'DE', 'RS', 'RC']);
  assert.equal(new Set(nist.requirements.map((r) => r.section)).size, 22);
  assert.equal(nist.requirements.length, 106);
  for (const r of nist.requirements) {
    assert.match(r.id, /^(GV|ID|PR|DE|RS|RC)\.[A-Z]{2}-\d{2}$/, `bad NIST id ${r.id}`);
    assert.ok(r.id.startsWith(`${r.section}-`), `${r.id} is not in section ${r.section}`);
    assert.ok(r.section.startsWith(`${r.group}.`), `${r.section} is not in group ${r.group}`);
  }
  const withdrawn = ['ID.AM-06', 'PR.DS-03', 'DE.CM-04', 'RS.AN-01', 'RC.CO-01'];
  for (const id of withdrawn) {
    assert.ok(!nist.requirements.some((r) => r.id === id), `withdrawn id ${id} is present`);
  }
});

test('SOC 2 has all 61 criteria', () => {
  assert.equal(soc2.wording, 'paraphrased');
  assert.equal(soc2.requirements.length, 61);
  const counts = {};
  for (const r of soc2.requirements) counts[r.group] = (counts[r.group] || 0) + 1;
  assert.deepEqual(counts, {
    CC1: 5, CC2: 3, CC3: 4, CC4: 2, CC5: 3, CC6: 8, CC7: 5, CC8: 1, CC9: 2,
    A1: 3, C1: 2, PI1: 5, P: 18,
  });
  const ids = new Set(soc2.requirements.map((r) => r.id));
  for (const id of ['CC1.1', 'CC6.8', 'CC9.2', 'A1.3', 'C1.2', 'PI1.5', 'P1.1', 'P2.1', 'P3.2', 'P4.3', 'P5.2', 'P6.7', 'P7.1', 'P8.1']) {
    assert.ok(ids.has(id), `SOC 2 is missing ${id}`);
  }
});

test('ISO 27001:2022 has 25 clause requirements and 93 Annex A controls', () => {
  assert.equal(iso27001.wording, 'paraphrased');
  const clauses = iso27001.requirements.filter((r) => r.group === 'clauses');
  const annex = iso27001.requirements.filter((r) => r.group !== 'clauses');
  assert.equal(clauses.length, 25);
  assert.equal(annex.length, 93);
  assert.deepEqual(clauses.map((r) => r.id), [
    '4.1', '4.2', '4.3', '4.4', '5.1', '5.2', '5.3', '6.1.1', '6.1.2', '6.1.3', '6.2', '6.3',
    '7.1', '7.2', '7.3', '7.4', '7.5', '8.1', '8.2', '8.3', '9.1', '9.2', '9.3', '10.1', '10.2',
  ]);
  const expected = [];
  for (const [theme, n] of [['A.5', 37], ['A.6', 8], ['A.7', 14], ['A.8', 34]]) {
    for (let i = 1; i <= n; i++) expected.push([`${theme}.${i}`, theme]);
  }
  assert.deepEqual(annex.map((r) => [r.id, r.group]), expected);
});

test('GDPR has at least 25 requirements, all cited by article', () => {
  assert.equal(gdpr.wording, 'summary');
  assert.ok(gdpr.requirements.length >= 25, `only ${gdpr.requirements.length} GDPR requirements`);
  for (const r of gdpr.requirements) assert.match(r.id, /^Art\. \d+/, `bad GDPR id ${r.id}`);
  const ids = new Set(gdpr.requirements.map((r) => r.id));
  for (let art = 15; art <= 22; art++) assert.ok(ids.has(`Art. ${art}`), `GDPR is missing Art. ${art}`);
  for (const id of ['Art. 6', 'Art. 25', 'Art. 28', 'Art. 30', 'Art. 32', 'Art. 33', 'Art. 34', 'Art. 35']) {
    assert.ok(ids.has(id), `GDPR is missing ${id}`);
  }
});

test('HIPAA uses valid kinds and citations', () => {
  assert.equal(hipaa.wording, 'summary');
  assert.match(hipaa.note, /2025/, 'HIPAA note should mention the 2025 proposed update');
  for (const r of hipaa.requirements) {
    assert.ok(HIPAA_KINDS.includes(r.kind), `${r.id} has invalid kind ${r.kind}`);
    assert.match(r.id, /^164\.3(08|10|12|14|16)\([a-e]\)(\((\d+|[ivx]+|[A-E])\))*$/, `bad HIPAA citation ${r.id}`);
    if (r.kind === 'standard') assert.equal(r.section, r.id, `${r.id} standard should be its own section`);
    else assert.ok(r.id.startsWith(r.section.replace(/\(\d+\)$/, '')), `${r.id} is not under ${r.section}`);
  }
  const byId = Object.fromEntries(hipaa.requirements.map((r) => [r.id, r.kind]));
  assert.equal(byId['164.308(a)(1)(ii)(A)'], 'required');
  assert.equal(byId['164.308(a)(2)'], 'standard');
  assert.equal(byId['164.308(a)(5)(ii)(D)'], 'addressable');
  assert.equal(byId['164.312(a)(2)(iv)'], 'addressable');
  assert.equal(byId['164.316(b)(2)(i)'], 'required');
  for (const section of ['164.308', '164.310', '164.312', '164.314', '164.316']) {
    assert.ok(hipaa.requirements.some((r) => r.id.startsWith(section)), `HIPAA is missing ${section}`);
  }
});

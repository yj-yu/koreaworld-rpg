import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { appendSite, selectParts, LOW, CAP } from '../public/nature/kit.js';
import * as yard from '../public/countryside/yard/index.js';
import * as village from '../public/countryside/village/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { buildSite, testEnv } from './lib/countryside.mjs';

function choose(parts, cap) {
  const use = [];
  const n = selectParts(parts, cap, use);
  assert.equal(n, use.reduce((sum, p) => sum + p.g.n, 0));
  assert(n <= cap);
  return use;
}

test('a skipped base cannot leave its lettering or decorations floating', () => {
  const gate = { R: 240, F: 45, far: { n: 180 }, near: { n: 36 }, words: { n: 18 } };
  const parts = [];
  appendSite(parts, [], 'gate', gate, 10, true);
  appendSite(parts, [], 'grass', { ...gate, far: { n: 0 }, words: null }, 11, true);
  assert.deepEqual(choose(parts, 54).map(p => p.id), ['grass+']);
  assert.deepEqual(choose(parts, 198).map(p => p.id), ['gate', 'gate"']);
  assert.deepEqual(choose(parts, CAP), parts);
  const big = [], ordinary = [];
  appendSite(ordinary, big, 'large', { ...gate, own: true }, 30, true);
  assert.deepEqual(choose(big, 36), []);
  assert.deepEqual(choose(big, CAP).map(p => p.id), ['large', 'large+']);
  assert.deepEqual(choose(ordinary, LOW).map(p => p.id), ['large"']);
});

test('an absent yard suppresses washing but leaves independent drying mats', () => {
  const parts = [];
  const site = { R: 120, F: 42, far: { n: 30 }, near: { n: 6 } };
  appendSite(parts, [], 'yard:sun:a', { ...site, requires: 'yard:a' }, 0, true);
  appendSite(parts, [], 'yard:sun:b', site, 10, true);
  appendSite(parts, [], 'distant', site, 67, true);
  assert.deepEqual(choose(parts, LOW).map(p => p.id), ['yard:sun:b', 'yard:sun:b+']);
});

const read = path => readFileSync(new URL('../public/data/country/' + path, import.meta.url));

test('sample real village layouts on clear flat ground with shared mobile geometry budgets', async () => {
  const index = JSON.parse(read('index.json'));
  const towns = index.towns.map(name => {
    const [sido, county, town] = name.split('|');
    return { sido, county, town };
  });
  let nearby;
  const env = await testEnv({
    day: 257, hour: 12, H: () => 0,
    villages: { near: () => nearby, town: v => towns[v.town] },
  });
  let scenes = 0, orphans = 0, washing = 0, signs = 0;
  const provinces = new Set();
  for (const key of index.tiles) {
    const rows = decodeVillages(...key.split('_').map(Number), read('v_' + key + '.bin'));
    if (!rows.length) continue;
    const centre = rows[Math.floor(rows.length / 2)];
    const { x, z } = centre.gate;
    nearby = rows.filter(v => Math.hypot(v.x - x, v.z - z) < 400);
    const parts = [];
    for (const m of [village, yard]) {
      for (const site of m.sites(null, x, z, m.R + 40, env)) {
        const { shapes: [far, near], texts, requires } = buildSite(m, site, env);
        if (requires) {
          assert.equal(requires, 'yard:' + site.k.slice(yard.follows.length));
          washing++;
        }
        // Two triangles per non-space glyph, no browser atlas needed.
        const n = texts.reduce((sum, [word]) => sum + word.replaceAll(' ', '').length * 6, 0);
        if (n) signs++;
        const d = Math.hypot(site.x - x, site.z - z) - site.r;
        const b = { far, near, requires, R: m.R, F: m.FINE, words: n ? { n } : null };
        appendSite(parts, [], m.id + ':' + site.k, b, d, true);
      }
    }
    parts.sort((a, b) => a.d - b.d);
    assert.deepEqual(choose(parts, Infinity), parts);
    // The same pool also serves other nearby scenery. Exercise three
    // occupancy levels without making assumptions about actual frame rates.
    for (const cap of [LOW, LOW / 2, LOW / 10]) {
      let left = cap;
      const prior = new Set();
      for (const p of parts) {
        if (p.g.n > left) continue;
        if (p.requires && !prior.has(p.requires)) {
          orphans++;
          provinces.add(towns[centre.town].sido);
        }
        prior.add(p.id);
        left -= p.g.n;
      }
      const selected = new Set();
      for (const p of choose(parts, cap)) {
        if (p.requires) assert(selected.has(p.requires), p.id);
        selected.add(p.id);
      }
    }
    scenes++;
  }
  assert(washing && signs && orphans && provinces.size > 5);
  console.log({ scenes, washing, signs, orphans, provinces: provinces.size });
});

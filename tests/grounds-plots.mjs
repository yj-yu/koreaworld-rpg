// Allotments, gardens, flowerbeds, vineyards and nurseries outside Seoul: the calendar, rows and outlines, every kind built through the year on level and rough ground
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTile, tileName, TILE } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { bloomsOn, roseOn } from '../public/grounds/plots/blooms.js';
import { KINDS, PITCH, decode, encode } from '../public/grounds/plots/format.js';
import { SHADED } from '../public/grounds/plots/nursery.js';
import { PROGRAMMES, bedOn, programmeOf } from '../public/grounds/plots/programmes.js';
import { SORTS, vineOn } from '../public/grounds/plots/vines.js';
import * as theme from '../public/grounds/plots/theme.js';
import { cellsOf } from '../scripts/lib/grounds/plots/cells.mjs';
import { formOf } from '../scripts/lib/grounds/plots/garden.mjs';
import { patches } from '../scripts/lib/grounds/plots/patches.mjs';
import { over } from '../scripts/lib/grounds/plots/room.mjs';
import { area, inside } from '../scripts/lib/grounds/shapes.mjs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);
const on = (month, day) => (Date.UTC(2026, month - 1, day) - Date.UTC(2026, 0, 1)) / 864e5;
const [NORTH, SOUTH] = [37.8, 34.8];

// ---- the year ----

const growing = (programme, lat, day) => bedOn(programme, lat, .5, day).crop;
assert.equal(growing('garlic+soybean', SOUTH, on(1, 15)), 'garlic', 'garlic stands over the winter');
assert(bedOn('garlic+soybean', SOUTH, .5, on(1, 15)).cover > 0, 'with leaves in the south');
assert.equal(bedOn('garlic+soybean', NORTH, .5, on(1, 15)).cover, 0, 'and without in the north');
assert.equal(growing('garlic+soybean', SOUTH, on(8, 1)), 'soybean');
for (const lat of [NORTH, SOUTH]) {
  assert.equal(growing('lettuce+cabbage', lat, on(5, 20)), 'lettuce');
  assert.equal(growing('lettuce+cabbage', lat, on(7, 20)), null);
  assert.equal(growing('lettuce+cabbage', lat, on(10, 20)), 'cabbage');
  assert.equal(growing('lettuce+cabbage', lat, on(12, 28)), null, 'after kimjang the bed is bare');
  assert.equal(growing('pepper', lat, on(7, 15)), 'pepper');
  assert.equal(growing('pepper', lat, on(3, 1)), null);
  assert.equal(growing('sweetPotato', lat, on(8, 1)), 'sweetPotato');
  assert.equal(growing('tomato+cabbage', lat, on(7, 1)), 'tomato');
}
const young = [0, 1, 2, 3].map(k => bedOn('lettuce+cabbage', SOUTH, .5, on(9, 8) + 20 * k));
assert(young[0].tunnel && !young.at(-1).tunnel, 'fleece in the first month only');
assert(young.at(-1).height > young[0].height);
const drawn = new Map();
for (let i = 0; i < 2800; i++) drawn.set(programmeOf((i + .5) / 2800), (drawn.get(programmeOf((i + .5) / 2800)) || 0) + 1);
const sum = PROGRAMMES.reduce((s, p) => s + p[1], 0);
for (const [name, share] of PROGRAMMES) close(drawn.get(name) / 2800, share / sum, .002, name);
for (const [name] of PROGRAMMES) {
  for (const lat of [NORTH, SOUTH]) {
    for (let day = 0; day < 365; day++) {
      const bed = bedOn(name, lat, .3, day);
      assert(bed.soil.every(v => v >= 0 && v <= 1) && bed.height >= 0 && bed.cover >= 0 && bed.cover <= 1 && (!bed.crop || bed.colour.every(v => v >= 0 && v <= 1)), `${name} on ${day}`);
    }
  }
}

const vine = (sort, month, day) => vineOn(sort, on(month, day));
assert.equal(vine(0, 1, 20).leaf, 0);
assert(!vine(0, 1, 20).film && vine(0, 7, 1).film && !vine(2, 7, 1).film);
assert(vine(0, 7, 1).leaf > .95 && vine(0, 5, 1).leaf < .5);
assert(vine(0, 8, 20).bags && !vine(0, 9, 5).bags && vine(1, 9, 5).bags, 'Campbell Early is cut at the end of August, Shine Muscat later');

const winter = new Set();
for (let seed = 0; seed < 60; seed++) {
  assert.equal(bloomsOn(on(4, 1), seed, 0).name, 'pansy');
  assert(['petunia', 'marigold', 'salvia'].includes(bloomsOn(on(7, 1), seed, 0).name));
  assert.equal(bloomsOn(on(10, 10), seed, 1).name, 'chrysanthemum');
  const w = bloomsOn(on(1, 10), seed, 0);
  winter.add(w.name || w.cover);
}
assert.deepEqual([...winter].sort(), ['cabbage', 'soil', 'straw']);
assert(roseOn(on(5, 25)).share > .5 && roseOn(on(1, 10)).cover === 'straw');

// ---- laying out ----

const free = inRing => ({ free: r => [...over(r)].every(p => inside(...p, inRing)), take() {} });
const slanted = [[-20, -8], [12, -8], [20, 8], [-20, 8]];
const laid = patches(free(slanted), { long: 40, wide: 16 }, { pitch: PITCH.beds, target: 6, most: 8 });
assert(laid.reduce((s, p) => s + p.long * p.wide, 0) > area(slanted) * .7, 'most of a slanted plot is used');
for (const [i, p] of laid.entries()) {
  for (const q of over({ ...p, long: p.long - .1, wide: p.wide - .1 })) assert(inside(...q, slanted), 'inside the plot');
  for (const q of laid.slice(i + 1)) assert(Math.abs(p.u - q.u) >= (p.long + q.long) / 2 - .01 || Math.abs(p.v - q.v) >= (p.wide + q.wide) / 2 - .01, 'patches lie beside each other');
}
const square = [[-9, -9], [9, -9], [9, 9], [-9, 9]];
const whole = cellsOf(square, { buildings: [], lines: [] }, { size: 7, least: 1 });
close(whole.reduce((s, c) => s + Math.abs(area(c.P)), 0), 324, .1, 'the pieces fill the outline');
close(whole.reduce((s, c) => s + c.P.reduce((l, p, i) => l + (c.edges / 2 ** i & 1 ? Math.hypot(p[0] - c.P[(i + 1) % c.P.length][0], p[1] - c.P[(i + 1) % c.P.length][1]) : 0), 0), 0), 72, .1, 'a kerb all round');
const crossed = cellsOf(square, { buildings: [], lines: [{ a: [-20, 0], b: [20, 0], half: 1, kind: 8 }] }, { size: 7, least: 1 });
for (const { P } of crossed) for (const p of P) assert(Math.abs(p[1]) > 1.2, 'off the footpath');
assert(crossed.reduce((s, c) => s + Math.abs(area(c.P)), 0) > 324 - 18 * 3.4);
assert.equal(formOf({ 'garden:style': 'kitchen' }, 'park'), 'kitchen');
assert.equal(formOf({ 'garden:type': 'rosegarden' }, 'estate'), 'rose');
assert.equal(formOf({}, 'estate'), 'estate');

// ---- rows of the tiles and what is built from them ----

const DATA = new URL('../public/data/grounds/', import.meta.url);
const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.plots;
const samples = new Map();
for (let i = 0; i < tiles.length; i += 2) {
  const rows = decodeTile(new Uint8Array(readFileSync(new URL(tileName('plots', tiles[i], tiles[i + 1]), DATA))));
  const [ox, oz] = [tiles[i] * TILE, tiles[i + 1] * TILE];
  for (const row of rows) {
    const s = decode(row, ox + row[0] / 10, oz + row[1] / 10);
    const k = `${s.kind} ${s.look % 6}`;
    if (!samples.has(k)) samples.set(k, []);
    const list = samples.get(k);
    if (list.length < 3) list.push(row);
    else if (s.r > decode(list[0], 0, 0).r) list[0] = row; // the largest of its kind is the hardest
  }
}
for (const kind of KINDS) assert(samples.has(`${kind} 0`), kind);
for (let look = 0; look <= SHADED; look++) assert(samples.has(`nursery ${look}`));
for (let look = 0; look < SORTS.length; look++) assert(samples.has(`vines ${look}`));

const ROUGH = (x, z) => 20 + .05 * x + .5 * Math.sin(x / 9) * Math.cos(z / 12);
const grounds = { level: () => 12, rough: ROUGH };
const FLAT = new Set(['lawn', 'path', 'tree']);
const most = {};
for (const [name, H] of Object.entries(grounds)) {
  for (const day of [15, 95, 135, 165, 200, 255, 295, 325]) {
    const env = await testEnv({ H, day, bare: day < 95 || day > 330 });
    for (const list of samples.values()) {
      for (const [n, row] of list.entries()) {
        if ((name === 'rough' || day % 2) && n) continue;
        for (const z of n ? [0] : [0, 270000]) { // central and southern
          const site = decode(row, 0, z);
          const a = checkSite(theme, site, env, { deep: 1.2, high: 3.3 });
          if (!z) assert(outward(a.shapes[0]) > .97, `${site.k} on ${day}: ${outward(a.shapes[0]).toFixed(3)} looks outward`); // far from the origin thin posts are lost in 32 bits; leaves near by are lit from above on both sides
          const m = most[site.kind] ||= [0, 0];
          a.tris.forEach((t, i) => { m[i] = Math.max(m[i], t); });
          if (site.kind === 'flowers' && day > 100 && day < 300 && Math.abs(area(site.P)) > 3) assert(a.tris[1] > 10, `${site.k} has no flowers on ${day}`);
          if (site.kind === 'tree') assert.equal(a.planted.length, 1);
          else assert(a.tris[0] > 0, site.k);
          const solid = ['vines', 'shrubs', 'pergola', 'shed', 'butt', 'board', 'compost'].includes(site.kind);
          if (solid && name === 'level') assert(a.solids.length, `${site.kind} blocks walkers`);
          if (['beds', 'flowers', ...FLAT].includes(site.kind)) assert.equal(a.solids.length, 0);
        }
      }
    }
  }
}
console.log('triangles far and near at most:', JSON.stringify(most));

// ---- the store ----

const [gx, gz] = tiles;
const files = { 'index.json': { groups: { plots: [gx, gz] } }, [tileName('plots', gx, gz)]: new Uint8Array(readFileSync(new URL(tileName('plots', gx, gz), DATA))) };
const store = createStore('plots', decode, { get: async name => files[name] });
const first = decodeTile(files[tileName('plots', gx, gz)])[0];
const [x, z] = [gx * TILE + first[0] / 10, gz * TILE + first[1] / 10];
const wait = () => new Promise(r => setTimeout(r, 5));
theme.sites(store, x, z, theme.R, { day: 100 });
await wait();
theme.sites(store, x, z, theme.R, { day: 100 });
await wait();
const near = theme.sites(store, x, z, theme.R, { day: 100 });
assert(near.length && new Set(near.map(s => s.k)).size === near.length, 'every site has a key of its own');
const versions = near.map(s => s.version);
const later = theme.sites(store, x, z, theme.R, { day: 160 });
assert(later.every((s, i) => s === near[i]), 'the same objects while they are listed');
assert(later.some((s, i) => s.version !== versions[i]) || near.every(s => s.version === undefined), 'what grows is built anew');
assert.deepEqual(theme.away(store), []);
assert.deepEqual(encode({ kind: 'bench', x: 5, z: 5, yaw: 0, look: 3 }), [KINDS.indexOf('bench'), 0, 3]);
console.log(`[PASS] ${samples.size} sorts of sites through the year`);

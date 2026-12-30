// The mapped playgrounds outside Seoul: rows, free space round the equipment, nothing on buildings, roads and rails, surfaces of concave outlines, every piece built
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTile, encodeTile, tileName, TILE } from '../public/grounds/format.js';
import { LIFT } from '../public/grounds/drape.js';
import { NAMES, PIECES, roomOf, turned, turnedBox } from '../public/grounds/playgrounds/equipment.js';
import { spansOf } from '../public/grounds/playgrounds/fence.js';
import { SETTINGS, decodePlayground, encodePlayground } from '../public/grounds/playgrounds/format.js';
import { mesh, split } from '../public/grounds/playgrounds/surface.js';
import * as theme from '../public/grounds/playgrounds/theme.js';
import { store } from '../public/grounds/playgrounds/real.js';
import { ears } from '../public/nature/play-parks.js';
import { isFree, onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { cut, trim } from '../scripts/lib/grounds/playgrounds/place.mjs';
import { layOut } from '../scripts/lib/grounds/playgrounds/layout.mjs';
import { area, fromSegment, inside } from '../scripts/lib/grounds/shapes.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);
const DATA = new URL('../public/data/grounds/', import.meta.url);

// ---- rules ----

assert.deepEqual([0, 1, 2, 3].map(q => turned(2, 1, q)), [[2, 1], [1, -2], [-2, -1], [-1, 2]]);
for (const q of [0, 1, 2, 3]) {
  const a = q * Math.PI / 2; // as sculpt() turns
  turned(2, 1, q).forEach((v, i) => close(v, [2 * Math.cos(a) + Math.sin(a), Math.cos(a) - 2 * Math.sin(a)][i], 1e-9));
}
assert.deepEqual(turnedBox([-1, 3, -2, 5], 2), [-3, 1, -5, 2]);
for (const name of NAMES) for (const sand of [false, true]) roomOf(name, sand).forEach((v, i) => assert(i % 2 ? v >= PIECES[name].box[i] : v <= PIECES[name].box[i], `${name}: free space round it`));
assert(roomOf('swings', true)[3] - roomOf('swings', false)[3] > .49, 'more room on sand');
assert(roomOf('roundabout')[1] - PIECES.roundabout.box[1] >= 2);

const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
close(area(cut(square, [4, 0], [1, 0])), 60, 1e-9);
assert.equal(cut(square, [-1, 0], [1, 0]), square);
assert.deepEqual(cut(square, [11, 0], [1, 0]), []);
const comb = [[0, 0], [10, 0], [10, 10], [7, 10], [7, 2], [4, 2], [4, 10], [0, 10]]; // two teeth above 2, of 4 and 3 m
close(area(cut(comb, [0, 5], [0, 1])), 20, 1e-9, 'the larger tooth');
close(area(cut(comb, [0, 5], [0, -1])), 20 + 12 + 9, 1e-9, 'the whole foot');
close(area(trim(square, { buildings: [[[8, -5], [20, -5], [20, 20], [8, 20]]], lines: [] })), 76, .01, 'cut along a wall');
close(area(trim(square, { buildings: [], lines: [{ a: [-5, 0], b: [20, 0], half: 2, kind: 5 }] })), 76, .01, 'cut along a road');
assert.equal(trim(square, { buildings: [], lines: [{ a: [-5, 5], b: [20, 5], half: 1, kind: 8 }] }), square, 'a footpath may cross');

const plain = { setting: 'park', sand: false, seed: 5, entrance: [12, 0], machines: 2, blocks: { lines: [], buildings: [] } };
const wide = layOut([[0, 0], [24, 0], [24, 18], [0, 18]], plain).pieces.map(p => p.name);
for (const name of ['castle', 'swings', 'seesaw', 'rider', 'notice', 'seat', 'machine']) assert(wide.includes(name), `${name} in ${wide}`);

// ---- surfaces ----

const star = Array.from({ length: 14 }, (_, i) => [(i % 2 ? 9 : 22) * Math.cos(i / 7 * Math.PI), (i % 2 ? 9 : 22) * Math.sin(i / 7 * Math.PI)]);
const hilly = (u, v) => 1.2 * Math.sin(u / 11) * Math.cos(v / 9);
for (const step of [11, 6, 3.4]) {
  const T = split(ears(star).map(t => t.map(i => star[i])), step);
  close(T.reduce((s, t) => s + area(t), 0), area(star), 1e-6, 'the star is filled');
  const edges = new Map();
  for (const t of T) {
    assert(area(t) > 0, 'none is turned over');
    t.forEach((p, i) => {
      const k = [p, t[(i + 1) % 3]].map(q => q.map(v => v.toFixed(5)).join()).sort().join(' ');
      edges.set(k, (edges.get(k) || 0) + 1);
    });
  }
  for (const [k, n] of edges) {
    if (n === 2) continue;
    const m = k.split(' ').map(q => q.split(',').map(Number)).reduce((a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    assert(star.some((p, i) => fromSegment(...m, p, star[(i + 1) % 14]) < 1e-3), 'no gap inside');
  }
}
assert(mesh(star, () => 3, 200).T.length < mesh(star, hilly, 200).T.length, 'finer on rough ground');
assert(mesh(star, hilly, 200).T.length <= 200);

// ---- all rows ----

const index = JSON.parse(readFileSync(new URL('index.json', DATA)));
assert(/OpenStreetMap/.test(index.source));
const tiles = index.groups.playgrounds;
const all = [];
const count = Object.fromEntries(NAMES.map(n => [n, 0]));
for (let i = 0; i < tiles.length; i += 2) {
  const rows = decodeTile(new Uint8Array(readFileSync(new URL(tileName('playgrounds', tiles[i], tiles[i + 1]), DATA))));
  for (const row of rows) {
    const p = decodePlayground(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10);
    assert.deepEqual(encodePlayground(p), row.slice(2), 'a row comes back');
    all.push(p);
  }
}
assert.deepEqual(decodeTile(encodeTile([[1, 2, ...encodePlayground(all[0])]]))[0].slice(2), encodePlayground(all[0]));
assert(all.length > 7000, `${all.length} playgrounds`);
let checked = 0;
for (const [n, p] of all.entries()) {
  const name = `${p.x}, ${p.z}`;
  assert(Math.hypot(p.x, p.z) > 11000 && SETTINGS.includes(p.setting));
  const size = area(p.ring);
  assert(size >= 39 && p.ring.length <= 24, `${name}: ${size} m2, ${p.ring.length} corners`);
  close(ears(p.local).reduce((s, t) => s + area(t.map(i => p.local[i])), 0), size, size * .03, `${name}: filled`);
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const world = (u, v) => [p.x + c * u + s * v, p.z - s * u + c * v];
  // the outline and its middle keep off buildings, roads and rails
  for (const [i, a] of p.ring.entries()) {
    const b = p.ring[(i + 1) % p.ring.length];
    for (const t of [.02, .5]) {
      const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      assert(!onBuilding(x, z) && !onRoad(x, z) && !onRail(x, z), `${name}: the edge at ${x}, ${z} is taken`);
      checked++;
    }
  }
  const rooms = p.pieces.map(q => {
    count[q.name]++;
    const [a, b, d, e] = turnedBox(roomOf(q.name, p.sand), q.q);
    return [q.u + a, q.u + b, q.v + d, q.v + e];
  });
  for (const [i, [a, b, d, e]] of rooms.entries()) {
    const what = `${name}: ${p.pieces[i].name}`;
    for (const [u, v] of [[a, d], [b, d], [b, e], [a, e], [(a + b) / 2, d], [(a + b) / 2, e]]) assert(inside(u, v, p.local), `${what} reaches out`);
    for (const [k, o] of rooms.entries()) if (k > i) assert(Math.min(b, o[1]) - Math.max(a, o[0]) < .11 || Math.min(e, o[3]) - Math.max(d, o[2]) < .11, `${what} in the space of ${p.pieces[k].name}`);
    const [bu, bv] = [p.pieces[i].u, p.pieces[i].v];
    assert(isFree(...world(bu, bv), .3, 9), `${what} on a building, road or path`);
  }
  assert(p.pieces.length < 25, `${name}: ${p.pieces.length} pieces`);
  if (n % 2000 === 0) for (const e of spansOf(p.local, p.entrance)) for (const q of e) assert(Math.hypot(q[0] - p.entrance[0], q[1] - p.entrance[1]) > 1.2, 'the way in is open');
}
for (const [name, n] of Object.entries(count)) assert(n > 100, `${name} stands ${n} times`);

// ---- every piece, on level and on rough ground ----

const level = await testEnv({ H: () => 12 });
const rough = await testEnv({ H: (x, z) => 20 + .04 * x + .5 * Math.sin(x / 9) * Math.cos(z / 12) });
const most = {};
const seen = new Set();
const test = (site, env) => {
  const a = checkSite(theme, site, env, { deep: 1, high: 5 });
  a.shapes.forEach((g, i) => assert(outward(g) > .985, `${site.kind}: ${outward(g).toFixed(3)} of side ${i} looks outward`));
  const m = most[site.kind] ||= [0, 0];
  a.tris.forEach((t, i) => { m[i] = Math.max(m[i], t); });
  return a;
};
const move = p => { // to the middle of the world of the test
  const at = q => [q[0] - p.x, q[1] - p.z];
  return { ...p, x: 0, z: 0, ring: p.ring.map(at), sites: undefined };
};
for (const [i, whole] of all.entries()) {
  const kinds = theme.sitesOf(whole);
  assert.equal(new Set(kinds.map(s => s.k)).size, kinds.length, 'every site has a key of its own');
  if (i % 97 && kinds.every(s => seen.has(s.kind + whole.seed % 6))) continue;
  kinds.forEach(s => seen.add(s.kind + whole.seed % 6));
  for (const site of theme.sitesOf(move(whole))) {
    const a = test(site, level);
    test(site, rough);
    const solid = !['surface', 'sandpit'].includes(site.kind);
    assert.equal(a.solids.length > 0, solid, `${site.kind} ${solid ? 'blocks' : 'does not block'} walkers`);
    if (site.layout || !PIECES[site.kind]) continue;
    const [u0, u1, v0, v1] = PIECES[site.kind].box;
    const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
    for (const g of a.shapes) {
      for (let q = 0; q < g.p.length; q += 3) {
        const [x, z] = [g.p[q] - site.x, g.p[q + 2] - site.z];
        const [u, v] = [c * x - s * z, s * x + c * z];
        assert(u > u0 - .06 && u < u1 + .06 && v > v0 - .06 && v < v1 + .06, `${site.kind}: ${u.toFixed(2)}, ${v.toFixed(2)} is out of its space`);
      }
    }
  }
}
// decks: together inside the space of their structure
for (const name of ['tower', 'castle', 'fort']) {
  for (const layout of PIECES[name].towers) {
    const { shapes } = buildSite(theme, { kind: name, x: 0, z: 0, yaw: 0, r: 9, layout, seed: 3, colours: theme.sitesOf(all[0])[0].colours, play: all[0] }, level);
    const [u0, u1, v0, v1] = PIECES[name].box;
    for (const g of shapes) for (let q = 0; q < g.p.length; q += 3) assert(g.p[q] > u0 - .06 && g.p[q] < u1 + .06 && g.p[q + 2] > v0 - .06 && g.p[q + 2] < v1 + .06, `${name}: ${g.p[q].toFixed(2)}, ${g.p[q + 2].toFixed(2)} is out of its space`);
  }
}
// the surface lies on the ground
const big = move(all.reduce((a, b) => (area(b.ring) > area(a.ring) && area(b.ring) < 1500 ? b : a), all[0]));
const gentle = await testEnv({ H: (x, z) => 20 + .03 * x + .15 * Math.sin(x / 12) });
for (const site of theme.sitesOf(big).filter(s => s.kind === 'surface')) {
  const g = test(site, gentle).shapes[0];
  for (let q = 0; q < g.p.length; q += 3) {
    const h = g.p[q + 1] - gentle.H(g.p[q], g.p[q + 2]);
    assert(h > LIFT - .01 && h < LIFT + .08, `the surface lies ${h.toFixed(3)} m above the ground`);
  }
}
assert.equal(buildSite(theme, theme.sitesOf(big).find(s => s.kind === 'seat'), Object.create(level, { free: { value: () => false } })).tris[0], 0, 'nothing is put where something stands');

// ---- the store ----

const fetched = globalThis.fetch;
globalThis.fetch = async url => {
  const bytes = readFileSync(new URL(String(url).split('/').pop(), DATA));
  return { ok: true, json: async () => JSON.parse(bytes), arrayBuffer: async () => new Uint8Array(bytes).buffer };
};
const at = all[Math.floor(all.length / 2)];
for (let i = 0; i < 9 && !store.ready(at.x, at.z); i++) await new Promise(r => setTimeout(r, 10));
assert(store.ready(at.x, at.z));
const near = theme.sites(null, at.x, at.z, theme.R);
assert(near.length > 4 && near.some(s => s.kind === 'surface'));
assert(theme.sites(null, at.x, at.z, theme.R).every((s, i) => s === near[i]), 'the same objects every time');
globalThis.fetch = fetched;
console.log(`[PASS] ${all.length} playgrounds, ${checked} places on their edges free; most triangles far, near:`, Object.entries(most).map(([k, v]) => `${k} ${v.join('/')}`).join(', '));

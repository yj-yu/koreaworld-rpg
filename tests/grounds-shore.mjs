// Breakwaters, piers, quays, pontoons and their lights: middle lines of outlines, on which side a light is red, all baked rows in the water and off roads and buildings,
// every kind built on the sea and on the ground of the game, joints without a gap, what one walks on, and guesses that give way
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as harbour from '../public/countryside/harbour/index.js';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { armour } from '../public/grounds/shore/armour.js';
import { crownOf, slopesOf } from '../public/grounds/shore/body.js';
import { NOTE, RUNS, SLOPED, THINGS, decode, packRun, packThing, setback } from '../public/grounds/shore/format.js';
import { RED } from '../public/grounds/shore/lights.js';
import { piecesOf } from '../public/grounds/shore/pieces.js';
import { fromRun, shoreRound, store } from '../public/grounds/shore/real.js';
import * as skyline from '../public/grounds/shore/skyline.js';
import * as theme from '../public/grounds/shore/theme.js';
import { createStore } from '../public/grounds/store.js';
import { sculpt } from '../public/nature/kit.js';
import { onBuilding, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { meanWidth, middleOf, runAlong, runsOf, widthOf } from '../scripts/lib/grounds/shore/axis.mjs';
import { lightsOf } from '../scripts/lib/grounds/shore/heads.mjs';
import { readShore } from '../scripts/lib/grounds/shore/water.mjs';
import { area } from '../scripts/lib/grounds/shapes.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const DATA = new URL('../public/data/grounds/', import.meta.url);
const close = (a, b, e, what) => assert(Math.abs(a - b) <= e, `${what}: ${a} is not ${b}`);

// ---- middle lines ----

const covered = runs => runs.reduce((sum, { run }) => sum + run.slice(1).reduce((s, b, i) => {
  const a = run[i];
  return s + Math.abs(area([[a[0], a[1]], [a[2], a[3]], [b[2], b[3]], [b[0], b[1]]]));
}, 0), 0);
const turned = ring => ring.map(([x, z]) => [5000 + .8 * x - .6 * z, 7000 + .6 * x + .8 * z]);
const SHAPES = {
  bar: [[[0, 0], [100, 0], [100, 8], [0, 8]], 1],
  bent: [[[0, 0], [100, 0], [100, 60], [92, 60], [92, 8], [0, 8]], 1],
  tee: [[[0, 0], [100, 0], [100, 8], [54, 8], [54, 40], [46, 40], [46, 8], [0, 8]], 2],
};
for (const [name, [ring, count]] of Object.entries(SHAPES)) {
  for (const P of [turned(ring), turned(ring).reverse()]) {
    const runs = runsOf(P);
    assert.equal(runs.length, count, name);
    close(covered(runs) / Math.abs(area(P)), 1, .06, name);
    close(widthOf(runs[0].run[8]), 8, .5, name);
  }
}
close(meanWidth(SHAPES.bar[0]), 8, 1e-6, 'width');
const straight = runAlong([[0, 0], [60, 0]], 2);
assert(straight.every(s => s[1] === -2 && s[3] === 2), 'left of the way east lies north');

// ---- red to starboard ----

// land in the north, two moles that come out of it and bend towards each other: ships come in from the south, heading north, with the east on their right
const mole = (points, open, port = true) => ({ form: 'units', long: 200, stations: runAlong(points, 4).map(s => [...s, 3]), ends: [false, true], open, port, look: 0 });
const [west, east] = [mole([[-200, 0], [-200, 180], [-40, 200]], [500, 9000]), mole([[200, 0], [200, 180], [40, 200]], [9000, 500])];
const colours = list => list.map(l => [Math.sign(l.x), l.look & 1]).sort((a, b) => a[0] - b[0]);
assert.deepEqual(colours(lightsOf([west, east], () => false)), [[-1, 1 - RED], [1, RED]], 'green on the left, red on the right');
// each alone tells the same from its calm side
for (const m of [west, east]) assert.equal(lightsOf([m], () => false)[0].look & 1, m === east ? RED : 1 - RED);
assert.equal(lightsOf([west], () => true).length, 0, 'none beside a lighthouse');
assert.equal(lightsOf([mole([[0, 0], [0, 200]], [8000, 8000], false)], () => false).length, 0, 'none where nothing is sheltered');

// ---- rows ----

const run = { kind: 'units', look: 517, notes: NOTE.head | NOTE.left, faces: ['units', 'wall'], water: 0, stations: [[0, -5, 0, 5, 2.4], [30, -5, 30, 5, 3], [50, -6, 52, 5, 3]], open: [0, 2] };
const packed = packRun(run);
const back = decode([0, 0, ...packed.row], packed.x, packed.z);
back.stations.forEach((s, i) => s.forEach((v, k) => close(v, run.stations[i][k], .051, 'station')));
assert.deepEqual([back.kind, back.look, back.notes, back.faces, back.open], ['units', 517, run.notes, run.faces, run.open]);
const thing = packThing({ kind: 'boat', x: 5, z: 6, yaw: 1, long: 8, wide: 2.5, top: 0, water: 0, look: 4 });
assert.equal(decode([0, 0, ...thing.row], 5, 6).long, 8);
assert.deepEqual(setback({ ...run, water: 0 }, 1).map(v => +v.toFixed(2)), [4.5, 0], 'a slope of 1 in 1.5 on one side');

// ---- all baked rows ----

const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.shore;
const all = [];
for (let i = 0; i < tiles.length; i += 2) {
  const rows = decodeTile(new Uint8Array(readFileSync(new URL(tileName('shore', tiles[i], tiles[i + 1]), DATA))));
  for (const row of rows) all.push(decode(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10));
}
assert(all.length > 8500);
assert.equal(new Set(all.map(s => s.k)).size, all.length, 'no two sites have one key');
const of = kind => all.filter(s => s.kind === kind);
for (const kind of [...RUNS, ...THINGS]) assert(of(kind).length > 100, `${kind}: ${of(kind).length}`);
assert(of('light').length < 814, 'not more lights than the country has');
const red = of('light').filter(l => l.look & 1).length / of('light').length;
assert(red > .4 && red < .6, 'as many red ones as green ones');

const terrain = readShore();
const runs = all.filter(s => s.stations);
let [looks, bad, dry, low] = [0, 0, 0, 0];
for (const s of runs) {
  assert(Math.hypot(s.x, s.z) > 12000 && s.stations.length > 1 && s.open.length === s.stations.length - 1);
  let wet = false;
  for (let i = 1; i < s.stations.length; i++) {
    for (const t of [.2, .5, .8]) {
      const [a, b, c, d, top] = s.stations[i - 1].map((v, k) => v + (s.stations[i][k] - v) * t);
      const w = Math.hypot(a - c, b - d) || 1;
      for (const e of [1, -1]) for (const out of [1, 6, 12, 17]) wet ||= terrain.wet((e > 0 ? a : c) + (a - c) / w * out * e, (e > 0 ? b : d) + (b - d) / w * out * e);
      if (s.notes & NOTE.bare) continue;
      for (const u of [.1, .5, .9]) {
        const [x, z] = [a + (c - a) * u, b + (d - b) * u];
        looks++;
        if (onBuilding(x, z) || onRoad(x, z, 0, 9)) bad++;
        if (!(terrain.height(x, z) <= top + .3)) low++;
      }
    }
  }
  if (!wet) dry++;
}
assert(bad < looks * .0005, `${bad} of ${looks} places on a road or building`);
assert(low < looks * .01, `${low} of ${looks} places under the ground of the game`);
assert(dry < runs.length * .01, `${dry} of ${runs.length} runs without water beside them`);

const squares = new Map();
for (const s of runs) {
  for (let i = Math.floor((s.x - s.r) / 100); i <= (s.x + s.r) / 100; i++) for (let j = Math.floor((s.z - s.r) / 100); j <= (s.z + s.r) / 100; j++) {
    const k = i + ',' + j;
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push(s);
  }
}
const at = (x, z) => (squares.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)) || []).filter(s => fromRun(s, x, z) === 0);
for (const l of of('light')) {
  assert(at(l.x, l.z).length > 0, `the light at ${l.x}, ${l.z} stands on nothing`);
  assert.equal(of('light').filter(o => Math.hypot(o.x - l.x, o.z - l.z) < 40).length, 1, 'one light for each end');
}
for (const b of of('boat')) assert(terrain.wet(b.x, b.z) && !at(b.x, b.z).length, `boat at ${b.x}, ${b.z}`);

// ---- every kind, on the sea and on the ground of the game ----

// far from Seoul the numbers of a shape are not fine enough for a check, so a site is built near the middle of the world, with its own ground under it
const from = { x: 0, z: 0, water: 0 };
const orWater = h => (Number.isFinite(h) ? h : from.water);
const sea = await testEnv({ H: () => from.water, cover: () => 3 });
const game = await testEnv({ H: (x, z) => orWater(terrain.height(x + from.x, z + from.z)), cover: (x, z) => terrain.cover(x + from.x, z + from.z) });
const brought = site => {
  Object.assign(from, { x: site.x, z: site.z, water: site.water });
  return { ...site, x: 0, z: 0, stations: site.stations?.map(([a, b, c, d, y]) => [a - site.x, b - site.z, c - site.x, d - site.z, y]) };
};
const own = m => ({ ...m, build: (s, env, out) => m.build(s, env, Object.assign(out, { coll: [] })) });
const [mass, near] = [own(skyline), own(theme)];
const most = {};
const check = (m, site, env, what) => {
  const a = checkSite(m, site, env, { high: 24, deep: 9 }); // the ground of the game falls away under a mole
  a.shapes.forEach((g, i) => assert(outward(g) > .985, `${what}: ${outward(g).toFixed(3)} of side ${i} looks outward`));
  a.tris.forEach((t, i) => { (most[what] ||= [0, 0])[i] = Math.max(most[what][i], t); });
  return a;
};
for (const kind of [...RUNS, ...THINGS]) {
  const list = of(kind);
  for (let q = 0; q < 24; q++) {
    const site = list[Math.floor(q / 24 * list.length)];
    for (const env of [sea, game]) {
      if (!['boat', 'gangway'].includes(kind)) assert(check(mass, brought(site), env, kind).tris[0] > 0, `${kind} is seen`);
      if (THINGS.includes(kind) && kind !== 'light') check(near, brought(site), env, kind);
      if (site.stations) for (const p of piecesOf(site).slice(0, 4)) check(near, brought(p), env, kind + ' near');
    }
  }
}

// two sites of one run share the points of their joint, so that no gap opens
let joints = 0;
const ends = new Map();
for (const s of runs) ends.set(s.kind + s.water + s.stations[0].join(), s);
for (const s of runs) {
  const next = ends.get(s.kind + s.water + s.stations.at(-1).join());
  if (!next || next === s || s.notes & NOTE.head) continue;
  joints++;
  const [a, b] = [crownOf(s).at(-1), crownOf(next)[0]];
  for (const side of ['left', 'right']) [0, 1, 2].forEach(k => close(a[side][k] + [s.x, 0, s.z][k], b[side][k] + [next.x, 0, next.z][k], 1e-6, 'joint'));
  const [p, q] = [slopesOf(s), slopesOf(next)].map(list => list.filter(o => o.stretch >= 0));
  if (p.length) assert.equal(p.filter(o => !o.side || !SLOPED.has(s.faces[0])).at(-1).draws[1], q[0].draws[0], 'and the same roughness');
}
assert(joints > 3000, String(joints));

// ---- walking ----

const long = of('units').find(s => s.notes & NOTE.left && !(s.notes & NOTE.bare) && s.stations.every(p => p[4] === s.stations[0][4]) && s.r > 25);
const out = { ways: [], coll: [], path(...a) { out.ways.push(a); }, text() {}, far: sculpt(), near: sculpt() };
for (const p of piecesOf(long)) for (const _ of theme.build(p, sea, out));
const length = out.ways.reduce((s, w) => s + w[4].at(-1)[0] - .7, 0);
const real = long.stations.slice(1).reduce((s, b, i) => s + Math.hypot(...middleOf(b).map((v, k) => v - middleOf(long.stations[i])[k])), 0);
close(length, real, .5, 'one can walk along the whole of it');
assert(out.ways.every(w => w[4].every(([, h]) => Math.abs(w[2] + h - long.stations[0][4]) < .05)), 'on the crown');
assert(out.coll.some(c => c.top > long.stations[0][4] + 1) && out.coll.some(c => c.top < long.stations[0][4]), 'the parapet stops a walker, the mole a boat');

// armour lies on the slope and not on dry land
const dug = await testEnv({ H: () => 30 });
const hidden = { far: sculpt(), near: sculpt() };
for (const _ of armour(piecesOf(long)[0], dug, hidden));
assert.equal(hidden.near.tris, 0);

// ---- the store, and guesses that give way ----

assert(!shoreRound(long.x, long.z, 50).any, 'nothing is asked for, and nothing known');
const read = async name => (name.endsWith('.json') ? JSON.parse(readFileSync(new URL(name, DATA))) : new Uint8Array(readFileSync(new URL(name, DATA))));
const mine = createStore('shore', decode, { get: read });
for (let i = 0; i < 2; i++) {
  mine.near(long.x, long.z, 100);
  await new Promise(r => setTimeout(r, 50));
}
Object.assign(store, { near: mine.near, tiles: mine.tiles });
const look = () => theme.sites(null, long.x, long.z, 170, sea);
const first = look();
assert(first.length > 3 && look().every((s, i) => s === first[i]), 'the same objects each time');
assert(skyline.sites(null, long.x, long.z, 650).length >= skyline.sites(null, long.x, long.z, 200).length);
const round = shoreRound(long.x, long.z, 60);
const [mx, mz] = middleOf(long.stations[1]);
assert(round.any && round.covers(mx, mz) && !round.covers(mx + 2000, mz));
// a guessed place of a fishing harbour on the mole keeps off it
const spot = { x: mx, z: mz, yaw: 0, open: true, port: false, mole: true, county: '경북 영덕군' };
const shore = await testEnv({ H: (x, z) => (z < mz + 6 ? 2.6 : Math.max(0, 2.6 - (z - mz - 6) * .26)), cover: (x, z) => (z < mz + 12 ? 0 : 3) });
const guess = () => buildSite(harbour, { x: mx, z: mz, r: 28, k: 'at', spot, kind: 'armour', day: 100, hour: 12 }, shore).tris[0];
const given = guess();
Object.assign(store, { tiles: new Map() });
assert(guess() > given, 'fewer guessed tetrapods where the map has a breakwater');

console.log(`[PASS] ${all.length} sites, ${of('light').length} lights, ${joints} joints; most triangles far and near:`, Object.entries(most).map(([k, t]) => `${k} ${t.join('+')}`).join(', '));

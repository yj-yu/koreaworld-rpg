// Golf courses outside Seoul: the bake, the rules of the game, surfaces on level and rough ground, every baked row, and the site module with its store
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as golf from '../public/grounds/golf/theme.js';
import { HOLE, STICK } from '../public/grounds/golf/course.js';
import { KINDS, decode } from '../public/grounds/golf/format.js';
import { cut, dense, grow, lay, soften } from '../public/grounds/golf/surface.js';
import { TILE, decodeTile } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { frame } from '../public/countryside/hill/frame.js';
import { sculpt } from '../public/nature/kit.js';
import { SIZE, bake, shapes } from '../scripts/bake-grounds-golf.mjs';
import { isFree, onBuilding, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { colours, link, markersAt, pinOf, stakesOf } from '../scripts/lib/grounds/golf/holes.mjs';
import { edgeGap, simple } from '../scripts/lib/grounds/golf/outline.mjs';
import { writeGroup } from '../scripts/lib/grounds/pack.mjs';
import { area, centroid, inside } from '../scripts/lib/grounds/shapes.mjs';
import { checkSite, outward, testEnv } from './lib/countryside.mjs';

const DIR = new URL('../public/data/grounds/', import.meta.url);
const close = (a, b, e, text = '') => assert(Math.abs(a - b) <= e, `${text} ${a} is not ${b}`);

// ---- rules ----

assert.equal(HOLE * 2, .108, 'a hole is 108 mm wide');
assert(STICK >= 2.13, 'a flagstick is 7 feet high at least');

// one hole: tees in the west, fairway to the east, green at its end
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const shape = (points, tags = {}) => ({ points, tags, middle: centroid(points) });
const hole = {
  fairway: [shape(box(150, -15, 380, 15))],
  green: [shape(box(390, -12, 415, 12)), shape(box(20, 150, 40, 170))],
  tee: [shape(box(-5, -4, 5, 4)), shape(box(25, -4, 35, 4)), shape(box(60, -4, 70, 4)), shape(box(20, 20, 30, 28))],
};
link(hole);
colours(hole.tee);
assert.equal(hole.fairway[0].green, hole.green[0]);
assert.equal(hole.fairway[0].start[0], 150, 'played from the end away from the green');
assert(hole.tee.slice(0, 3).every(t => t.green === hole.green[0] && t.aim[0] === 150));
assert.deepEqual(hole.tee.slice(0, 3).map(t => t.colour), [0, 1, 2], 'back, middle, front');
assert(hole.tee[3].green, 'every tee near a green has a target');
const stakes = stakesOf(hole.fairway[0]);
assert.deepEqual(stakes.map(s => s.metres).sort(), [100, 100, 150, 150]);
for (const s of stakes) {
  close(Math.hypot(s.x - hole.green[0].middle[0], s.z - hole.green[0].middle[1]), s.metres, .01, 'metres to the green');
  assert(!inside(s.x, s.z, hole.fairway[0].points) && edgeGap(s.x, s.z, hole.fairway[0].points) < 4, 'at the edge of the fairway');
}
const pin = pinOf(hole.green[0].points);
assert(inside(...pin, hole.green[0].points) && edgeGap(...pin, hole.green[0].points) >= 4, 'four paces from the edge');
assert.equal(markersAt(box(-4, -4, 4, 4), [0, 0], Math.PI / 2), 2.5);
assert.equal(markersAt(box(-4, -.5, 4, .5), [0, 0], Math.PI / 2), 0, 'no markers on a strip');

// ---- surfaces ----
const soft = soften(box(0, 0, 20, 10));
assert(soft.length >= 20 && soft.every(([u, v]) => u >= 0 && u <= 20 && v >= 0 && v <= 10), 'rounded within its outline');
assert(Math.min(...soft.map(p => Math.hypot(...p))) > 2, 'no corner is left');

const kidney = Array.from({ length: 18 }, (_, i) => {
  const [t, r] = [i * Math.PI / 9, 14 + 5 * Math.sin(i * Math.PI / 4.5) + (i === 5 ? -7 : 0)];
  return [r * Math.cos(t), r * Math.sin(t)];
});
for (const step of [16, 7, 3.5]) {
  const tris = cut(kidney, step);
  close(tris.reduce((s, t) => s + Math.abs(area(t)), 0), area(kidney), .01, 'the triangles fill the outline');
  for (const t of tris) for (const k of [0, 1]) assert(Math.floor(Math.min(...t.map(p => p[k])) / step + 1e-9) + 1 >= Math.max(...t.map(p => p[k])) / step - 1e-9, 'no triangle over a line of the grid');
}
assert(area(grow(kidney, 1)) > area(kidney) && area(grow(kidney, -1)) < area(kidney));
assert(dense(kidney, 2).every((p, i, all) => Math.hypot(p[0] - all[(i + 1) % all.length][0], p[1] - all[(i + 1) % all.length][1]) <= 2 + 1e-9));
const wavy = (x, z) => 20 + .8 * Math.sin(x / 9) * Math.cos(z / 11);
{
  const S = sculpt();
  lay(S, frame({ x: 1000, z: 2000, yaw: 0 }, { H: wavy }), kidney, .07, [.3, .5, .3], 400);
  const { p, v } = S.done();
  for (let i = 0; i < p.length; i += 3) close(p[i + 1] - wavy(p[i], p[i + 2]), .07, .01, 'height of a surface');
  for (let i = 0; i < v.length; i += 4) assert(v[i + 1] > 0, 'surfaces look up');
}
const ring = simple(Array.from({ length: 200 }, (_, i) => [30 * Math.cos(i * Math.PI / 100), -20 * Math.sin(i * Math.PI / 100)]), .3, 20);
assert(ring.length <= 20 && area(ring) > .95 * Math.PI * 600, 'few corners, the same size, turned the right way');

// ---- the bake ----

const again = bake();
assert.deepEqual(writeGroup('golf', again.items, again.meta, { check: true }).differ.filter(n => n !== 'index.json'), [], 'run node scripts/bake-grounds-golf.mjs');
const { counts } = again;
assert(counts.green > 1700 && counts.tee > 1200 && counts.bunker > 2200 && counts.stake > 1500 && counts.net > 500 && counts.bays >= 10, JSON.stringify(counts));

const all = [];
for (const name of readdirSync(DIR).filter(n => /^golf_.*bin$/.test(n))) {
  const [gx, gz] = name.match(/-?\d+/g).map(Number);
  for (const row of decodeTile(new Uint8Array(readFileSync(new URL(name, DIR))))) all.push(decode(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
}
assert.equal(all.length, again.items.length);
assert.equal(new Set(all.map(s => s.k)).size, all.length, 'every site has a key of its own');
for (const s of all) {
  assert(Math.hypot(s.x, s.z) > 12900 && s.r < 95, s.k);
  if (s.P) {
    const { least, corners } = SIZE[s.kind];
    assert(s.P.length > 2 && s.P.length <= corners && area(s.P) > least / 2 - 1, `${s.k}: outline`);
    for (const [u, v] of s.P) assert(!onBuilding(s.x + u, s.z + v, .4) && !onRoad(s.x + u, s.z + v, .4), `${s.k}: on a building or road`);
  }
  if (s.kind === 'green') assert(inside(...s.pin, soften(s.P)), `${s.k}: the pin stands on the green`);
  if (s.half) for (const q of [-1, 1]) assert(inside(q * s.half * Math.cos(s.dir), -q * s.half * Math.sin(s.dir), s.P), `${s.k}: markers on the tee`);
  if (s.kind === 'stake') assert([100, 150].includes(s.metres) && isFree(s.x, s.z, .4), s.k);
  if (s.kind === 'net') for (let t = -1; t <= 1; t += .1) assert(isFree(s.x + s.end[0] * t, s.z + s.end[1] * t, .3), `${s.k}: a net over a road or building`);
  if (s.kind === 'bays') for (const u of [-.5, 0, .5]) for (const v of [-3, 3]) {
    const [a, b] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    assert(isFree(s.x + b * u * s.long + a * v, s.z - a * u * s.long + b * v, .5), `${s.k}: a hall over a road or building`);
  }
}

// a hall stands at the end of its range and looks along it
const ranges = shapes().by.driving_range;
for (const s of all.filter(q => q.kind === 'bays')) assert(ranges.some(q => [0, 15, 30].every(d => inside(s.x + d * Math.sin(s.yaw), s.z + d * Math.cos(s.yaw), q.points))), `${s.k}: looks out of the range`);

// ---- shapes: the plainest, the largest and the one with most corners of every kind, on level, sloping and rough ground ----

const grounds = {
  level: () => 30,
  slope: (x, z) => 200 + .06 * x - .04 * z,
  rough: (x, z) => 40 + .8 * Math.sin(x / 9) * Math.cos(z / 11),
};
const LIMITS = { green: [450, 60], tee: [450, 200], bunker: [450, 0], water: [450, 0], stake: [40, 0], net: [300, 900], bays: [450, 900] };
const most = {};
for (const kind of KINDS) {
  const own = all.filter(s => s.kind === kind).sort((a, b) => a.r - b.r);
  const corners = s => s.P?.length || 0;
  const picks = new Set([own[0], own[own.length >> 1], own.at(-1), own.reduce((a, b) => (corners(b) > corners(a) ? b : a)), ...own.filter(s => s.hole).slice(0, 2), ...own.filter((_, i) => i % Math.ceil(own.length / 40) === 0)]);
  for (const [name, H] of Object.entries(grounds)) {
    for (const day of [15, 190]) {
      const env = await testEnv({ H, day });
      for (const at of picks) {
        // far south a 32 bit number moves in steps of 3 cm, wider than a cable (the game counts from a point near by): look at them near the origin
        const s = at.kind === 'net' ? { ...at, x: at.x % 1000, z: at.z % 1000 } : at;
        const built = checkSite(golf, s, env, { far: LIMITS[kind][0], near: LIMITS[kind][1], high: 31, deep: 1.6 });
        most[kind] = built.tris.map((n, i) => Math.max(n, most[kind]?.[i] || 0));
        const empty = (kind === 'water' || kind === 'bays') && name !== 'level'; // these need level ground
        assert(built.tris[0] > 0 || empty, `${s.k}: nothing there on ${name} ground`);
        built.shapes.forEach(g => assert(outward(g) > .95, `${s.k}: ${outward(g)} on ${name} ground`));
        if (kind === 'net') assert(built.solids.length >= 2);
        if (kind === 'stake') assert.deepEqual(built.texts.map(t => t[0]), [String(s.metres)]);
        if (s.hole && s.half) assert.deepEqual(built.texts.map(t => t[0]), [String(s.hole)]);
      }
    }
  }
}
const pond = all.find(s => s.kind === 'water');
checkSite(golf, pond, await testEnv({ H: grounds.level, cover: () => 3 }), { far: 0, near: 0 });

// tees are straw in winter, greens stay green
const colour = async (kind, day) => checkSite(golf, all.find(s => s.kind === kind), await testEnv({ H: grounds.level, day }), {}).shapes[0].c.slice(0, 3);
const [winter, summer] = [await colour('green', 15), await colour('green', 190)];
assert([winter, summer].every(c => c[1] > c[0] && c[1] > 2 * c[2]) && winter[0] > summer[0], 'bent grass stays green, duller in winter');
assert((await colour('tee', 15))[0] > (await colour('tee', 190))[0] * 1.5);

// ---- a visit ----

const get = async name => {
  const bytes = readFileSync(new URL(name, DIR));
  return name.endsWith('.json') ? JSON.parse(bytes) : new Uint8Array(bytes);
};
const store = createStore('golf', decode, { get });
const settle = () => new Promise(r => setTimeout(r, 20));
const middle = all.filter(s => s.kind === 'green')[900];
const look = () => golf.sites(store, middle.x, middle.z, golf.R);
look();
await settle();
look();
await settle();
const seen = look();
assert(seen.length > 0 && seen.some(s => s.k === middle.k) && seen.every((s, i) => s === look()[i]));
assert.deepEqual(golf.away(store), []);
assert.equal(store.tiles.size, 0);

// what is in view from the greens, against the 10,000 triangles of the shared mesh (nearest first, the rest is left out)
const env = await testEnv({ H: grounds.slope });
const views = [];
for (const g of all.filter((s, i) => s.kind === 'green' && i % 20 === 0)) {
  let tris = 0;
  for (const s of all) {
    const d = Math.hypot(s.x - g.x, s.z - g.z) - s.r;
    if (d > golf.R) continue;
    const { tris: [far, near] } = checkSite(golf, s, env, { far: 450, near: 900, high: 31 });
    tris += far + (d < golf.FINE ? near : 0);
  }
  views.push(tris);
}
views.sort((a, b) => a - b);
assert(views[views.length >> 1] < 5000 && views.at(-1) < 10000, `${views}`);
console.log(`[PASS] golf: ${all.length} sites ${JSON.stringify(counts)}; most triangles far and near ${JSON.stringify(most)}; ${views[views.length >> 1]} in view from a usual green, ${views.at(-1)} at most`);

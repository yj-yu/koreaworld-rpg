// Gas risers on villa walls and convex mirrors at alley mouths (public/props-ext/alley-life.js)
//  1. a 4 storey villa whose long wall faces an alley gets a yellow riser by a wall end, a meter row at the legal 1.6 to 2.0 m band and a
//     branch into the wall at each upper floor; every box hugs that wall (within 0.3 m) and none goes inside the footprint
//  2. no riser on a wall that faces a main road, on a tower, on a big block, or when a neighbour building stands against that wall end
//  3. a mirror stands at the corner of the alley mouth, off every road surface, facing back up the alley; none when the corner is not free
// Run: node tests/alley-life.mjs
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { AC_BOXES, placeUnits, createAlleyLife, parkedIn, riser, wallKit, sideKit, mirrorSpot, cctvSpot, binSpots, keepSpots, saltSpots, GRIT_GAP, segGrid, pip } from '../public/props-ext/alley-life.js';
import { wallSigns } from '../public/props-ext/wall-signs.js';

// Keep the coarse rejection in pkTile in sync with the actual alley
// catalogue. An empty tile consists of just the eight byte header.
const catalog = JSON.parse(readFileSync(new URL('../public/data/parked-tiles.json',import.meta.url)));
for (const k of catalog.parking.split(',')) {
  const [x,z] = k.split('_').map(Number);
  if (Math.abs(x)>10 || Math.abs(z)>8) {
    assert.equal(statSync(new URL('../public/data/parking/p_'+k+'.bin',import.meta.url)).size, 8, k);
  }
}
// Node has neither a browser asset resolver nor a base URL. An attempted
// fetch at this regional chunk would fail before pkTile could catch it.
assert.deepEqual(await parkedIn(47,-165), []);

// a 10 x 12 m villa, alley (class 5, 4 m wide) along its south wall at z = 14, local street (class 4) along x = -3
const P = [0, 0, 10, 0, 10, 12, 0, 12];
const ways = { '0,0': [{ c: 5, w: 4, pts: [[-3, 14], [60, 14]] }, { c: 4, w: 6, pts: [[-3, -40], [-3, 60]] }] };
const cls = segGrid((a, b) => ways[a + ',' + b] || [], 0, 0);
assert.equal(cls(20, 14, .5), 5); assert.equal(cls(-3, 5, .5), 4); assert.equal(cls(20, 30, .5), 9);
// Two ways meet in a negative grid cell at a chunk boundary. The wider
// surface reaches into the next cell. Preserve way order and class limits.
const diagonal = { c: 4, w: 7, pts: [[-10, -10], [-10, 20]] };
const side = { c: 6, w: 4, pts: [[-12, -5], [1, -5]] };
const first = { c: 5, w: 3, pts: [[-12, -5], [1, -5]] };
const corner = segGrid((a, b) => b ? [] : a === -1 ? [
  { ...side, c: 2 }, { ...first, bridge: 1 }, { ...first, ys: [1, 1] }, diagonal, side,
] : a ? [] : [first], 0, 0);
assert.equal(corner.crossUpTo(5)(-10, -5, 0, 1), first, 'skip parallel, bridges and class 6');
assert.equal(corner.crossUpTo(6)(-10, -5, 0, 1), side, 'first qualifying road across chunks');
assert.equal(corner.crossUpTo(5)(-13.99, 1, 1, 0), diagonal, 'allow the road margin across cells');
assert.equal(corner.crossUpTo(5)(-14, 1, 1, 0), null, 'strict half width plus half a metre');

let made = 0, fails = 0;
for (let seed = 0; seed < 400; seed++) {
  const B = riser(P, 0, 13.3, cls, () => false, seed);
  if (!B) continue;
  made++;
  const ys = B.filter(b => b[6] === 8).map(b => b[1]);
  assert.ok(ys.length >= 1 && ys.length <= 4, 'meter count');
  for (const y of ys) assert.ok(y >= 1.6 && y <= 2, 'meter centre height ' + y);
  // meters stay inside the 0.85 m between the wall end and the first window
  for (const b of B.filter(b => b[6] === 8)) { const e = Math.min(Math.hypot(b[0], b[2] - 12), Math.hypot(b[0] - 10, b[2] - 12), Math.hypot(b[0], b[2]), Math.hypot(b[0] - 10, b[2]), Math.hypot(b[0] - 10, b[2] - 12)); assert.ok(e < .9, 'meter by the wall end ' + e.toFixed(2)); }
  assert.equal(B.filter(b => b[6] === 0 && b[4] > 5).length, 1, 'one tall riser');
  assert.equal(B.filter(b => b[6] === 0 && b[3] > .5 && b[1] > 4).length, 3, 'a branch at each of the 3 upper floors');
  for (const [x, , z] of B) {
    if (pip(x, z, P)) fails++;
    const d = Math.min(Math.abs(z - 12), Math.abs(z), Math.abs(x), Math.abs(x - 10));
    assert.ok(d < .3, 'box hugs the wall ' + d.toFixed(2));
  }
}
assert.equal(fails, 0, 'no box inside the footprint');
assert.ok(made > 220 && made < 340, 'about 70 % of houses ' + made);
// de-icing boxes: only on a street that climbs, back to a wall, 3 m of the street clear, GRIT_GAP apart, never where something stands
{
  const way = [[0, 0], [150, 0], [300, 0]], wall = (x, z) => z > 3.2, at = (g, free = () => true, w = 5) => saltSpots(way, w, () => g, wall, free, 7);
  const hill = at(.1);
  assert.ok(hill.length >= 3 && hill.length <= 4, 'boxes on a 300 m hill ' + hill.length);
  for (const [x, z, yaw] of hill) {
    assert.ok(x >= 8 && x <= 292 && z - .35 + 2.5 >= 3 && z + .31 < 3.2 && z + .45 > 3.15, 'against the wall ' + z);
    assert.ok(Math.cos(yaw) < -.99, 'front to the street');
  }
  for (let i = 1; i < hill.length; i++) assert.ok(hill[i][0] - hill[i - 1][0] >= GRIT_GAP - 1e-6, 'far apart');
  assert.deepEqual(at(.1), hill, 'same answer twice');
  assert.deepEqual(at(-.1).length, hill.length, 'downhill too');
  assert.equal(at(.03).length, 0, 'none on the flat'); assert.equal(at(.1, () => false).length, 0, 'none where something stands');
  assert.equal(saltSpots(way, 2, () => .1, (x, z) => z > 1.2, () => true, 7).length, 0, 'none where the street would be too narrow');
}
// main road frontage, tower, big block, neighbour against the wall
const main = segGrid(() => [{ c: 2, w: 20, pts: [[-40, 22], [60, 22]] }, { c: 2, w: 20, pts: [[-12, -40], [-12, 60]] }], 0, 0);
for (let seed = 0; seed < 50; seed++) {
  assert.equal(riser(P, 0, 13.3, main, () => false, seed), null, 'main road frontage');
  assert.equal(riser(P, 0, 40, cls, () => false, seed), null, 'tower');
  assert.equal(riser([0, 0, 40, 0, 40, 30, 0, 30], 0, 13, cls, () => false, seed), null, 'big block');
  assert.equal(riser(P, 0, 13.3, cls, () => true, seed), null, 'neighbour against the wall');
}
// downpipes and air conditioner units on the same villa wall
let pipes = 0, acs = 0, kits = 0;
for (let seed = 0; seed < 400; seed++) {
  const r = riser(P, 0, 13.3, cls, () => false, seed), K = wallKit(P, 13.3, 0, cls, () => false, seed, r ? [[r[0][0], r[0][2]]] : []);
  if (!K) continue;
  kits++;
  const tall = K.filter(b => b[4] > 5);
  pipes += tall.length;
  assert.ok(tall.length <= 1, 'one downpipe');
  if (r && tall.length) assert.ok(Math.hypot(tall[0][0] - r[0][0], tall[0][2] - r[0][2]) > 1, 'downpipe away from the gas riser');
  const units = K.filter(b => b[6] === 5);
  acs += units.length;
  for (const u of units) {
    const f = (u[1] - .4) / ((13.3 - .9) / 4);
    assert.ok(Math.abs(f - Math.round(f)) < .01 && Math.round(f) >= 1, 'unit hung at an upper floor level ' + u[1].toFixed(2));
  }
  for (const [x, , z] of K) {
    assert.ok(!pip(x, z, P), 'kit box outside the footprint');
    const d = Math.min(Math.abs(z - 12), Math.abs(z), Math.abs(x), Math.abs(x - 10));
    assert.ok(d < .62, 'kit box near the wall ' + d.toFixed(2));
  }
}
assert.ok(pipes > 280 && pipes < 400, 'downpipes on most such houses ' + pipes);
assert.ok(acs > 300 && acs < 700, 'about 0.4 units per upper floor ' + acs);
// outdoor units and shop signs on the same wall (z = 12, facing +z): a unit under a name board or a projecting sign goes to the nearest free place, with
// its brackets and pipes, or is left out; the others stay where they were
{
  let rev = 0, moved = 0, dropped = 0, stayed = 0;
  const street = (rects, blades = []) => ({ signRev: ++rev, committedCount: 0, root: { children: [{ children: [{ userData: { rects, blades } }, { userData: {} }] }] } });
  const board = [3, 12.1, 2.9, 3.9, 2.2, 0, 1], blade = [7, 12, 5.8, 7.2], signs = wallSigns(street(board, blade));
  assert.ok(signs.hit(4.9, 12, 0, 1, 3.3, 4, .5) && !signs.hit(6, 12, 0, 1, 3.3, 4, .5) && !signs.hit(3, 12, 0, 1, 4, 5, .5) && !signs.hit(3, 14, 0, 1, 3.3, 4, .5), 'board');
  assert.ok(signs.hit(7.5, 12, 0, 1, 6, 6.5, .5) && !signs.hit(7.8, 12, 0, 1, 6, 6.5, .5), 'projecting sign');
  const far = wallSigns(street([21, 12, 3, 4, 20, 0, 1]));
  assert.ok(far.hit(2, 12, 0, 1, 3, 4, .5) && !far.hit(.4, 12, 0, 1, 3, 4, .5), 'the end of a very long board');
  for (let seed = 0; seed < 400; seed++) {
    const K = wallKit(P, 13.3, 0, cls, () => false, seed, [], true), plain = wallKit(P, 13.3, 0, cls, () => false, seed, [], false);
    if (!K?.units.length || K.units[0].nz < .9) continue;
    assert.equal(K.filter(b => b[6] === 5).length, K.units.length);
    assert.equal(K[K.length - K.units.length * AC_BOXES][6], 5, 'units come last');
    assert.ok(plain.units.every((u, i) => u.moves.length === 0 && u.x === K.units[i].x && u.y === K.units[i].y), 'same places with and without a shop');
    const hung = placeUnits(K.units, signs);
    assert.deepEqual(placeUnits(K.units, signs), hung, 'same answer twice');
    dropped += K.units.length - hung.length;
    for (const [u, a, h] of hung) {
      const x = u.x + a * u.ux, y = u.y + h;
      assert.ok(x > .69 && x < 9.31 && y > 3 && y < 11 && Math.abs(a) + Math.abs(h) <= 7, 'still on the wall at an upper floor');
      assert.ok(x + .4 < .8 || x - .4 > 5.2 || y - .1 > 3.9 || y + .6 < 2.9, 'clear of the board');
      assert.ok(Math.abs(x - 7) > .5 || y - .1 > 7.2 || y + .6 < 5.8, 'clear of the projecting sign');
      assert.ok(hung.every(([v, b, k]) => v === u || Math.abs(v.y + k - y) > .8 || Math.abs(v.x + b * v.ux - x) > .9), 'not on another unit');
      if (a || h) moved++; else stayed++;
    }
    assert.equal(placeUnits(K.units, wallSigns(street([3, 12.1, 0, 14, 9, 0, 1]))).length, 0, 'a wall full of boards carries none');
    assert.deepEqual(placeUnits(K.units, wallSigns(street([]))).map(q => [q[1], q[2]]), K.units.map(() => [0, 0]), 'no signs, nothing moves');
    for (const [v, , up] of placeUnits(K.units.map(v => ({ ...v, low: 4.2 })), wallSigns(street([])))) assert.ok(v.y + up >= 4.3, 'above the painted board of a shop front');
    const [u] = K.units, [[, a, h]] = placeUnits([u], wallSigns(street([])), [[u.x + .3, u.y, u.z]]);
    assert.ok(a || h, 'aside of a unit of another layer');
  }
  assert.ok(moved > 60 && stayed > moved && dropped < moved / 4, JSON.stringify({ moved, dropped, stayed }));
}
// a one storey house on the same alley: pipes, meter, flue and vent stay between the ground and the roof edge, hug the wall and keep off the window
{
  const Q = [0, 6, 5, 6, 5, 12, 0, 12], seen = { riser: 0, flue: 0, vent: 0 };
  for (let seed = 0; seed < 80; seed++) {
    const r = riser(Q, 0, 3.8, cls, () => false, seed), K = wallKit(Q, 3.8, 0, cls, () => false, seed, r ? [[r[0][0], r[0][2]]] : []) || [];
    for (const b of [...r || [], ...K]) assert.ok(b[1] - b[4] / 2 > -.01 && b[1] + b[4] / 2 < 3.81 && !pip(b[0], b[2], Q), 'low house: ' + b);
    const south = K.length && K[0][2] > 12, flue = K.find(b => b[5] === .07 && b[3] === .13), vent = K.find(b => b[3] === .24 && b[4] === .2);
    seen.riser += !!r; seen.flue += !!flue; seen.vent += !!vent;
    if (south) for (const b of [flue, vent]) if (b) assert.ok(Math.min(b[0], 5 - b[0]) < .7, 'beside the window');
  }
  assert.ok(Object.values(seen).every(n => n > 15), 'low houses are dressed: ' + JSON.stringify(seen));
  assert.equal(riser(Q, 0, 3, cls, () => false, 1), null, 'too low for the meters');
}
for (let seed = 0; seed < 30; seed++) assert.equal(wallKit(P, 13.3, 0, main, () => false, seed), null, 'no kit on main road frontage');
// blank side walls: the east wall of the villa looks at a neighbour 3 m away; the others stay as they are
{
  const beside = (x, z) => x > 13 && x < 23 && z > 0 && z < 12, no = () => false, kinds = {};
  let dressed = 0;
  for (const Q of [P, [0, 12, 10, 12, 10, 0, 0, 0]]) for (let seed = 0; seed < 300; seed++) {
    const S = sideKit(Q, 13.3, beside, beside, seed);
    dressed += S.length > 0;
    for (const b of S) {
      kinds[b[5]] = (kinds[b[5]] || 0) + 1;
      const front = b[0] + b[5] / 2;
      assert.ok(front > 10 && front < 10.08 && b[2] - b[3] / 2 > .7 && b[2] + b[3] / 2 < 11.3, 'on the blank wall, clear of its ends ' + b);
      assert.ok(b[1] - b[4] / 2 > .5 && b[1] + b[4] / 2 < 13.3, 'between ground and roof ' + b);
      assert.ok(Math.abs(b[8] + 1 * Math.sign(b[8])) === 2 && b[8] < 0, 'local +z points out of the wall');
    }
    const raised = sideKit(Q, 13.3, beside, beside, seed, [], true);
    assert.ok(raised.every(b => b[1] - b[4] / 2 > 3.1), 'nothing hangs in an open parking bay');
  }
  assert.ok(dressed > 400 && dressed < 540, 'most blank walls, not all ' + dressed);
  assert.ok([.1317, .0417, .016].every(d => kinds[d] > 20), JSON.stringify(kinds));
  assert.deepEqual(sideKit(P, 13.3, no, no, 1), [], 'a wall with windows');
  const tight = (x, z) => x > 10.3 && z > 0 && z < 12;
  for (let seed = 0; seed < 50; seed++) assert.deepEqual(sideKit(P, 13.3, tight, tight, seed), [], 'gap too narrow to see into');
}
// mirror: alley (class 5, 4 m) running north and ending at z = 0 on an east-west local street (class 4, 6 m)
const W = { '0,0': [{ c: 5, w: 4, pts: [[0, 40], [0, 0]] }, { c: 4, w: 6, pts: [[-60, -3], [60, -3]] }] };
const mc = segGrid((a, b) => W[a + ',' + b] || [], 0, 0);
const cross = (x, z, ux, uz) => (Math.abs(uz) > .6 && Math.abs(z + 3) < 3.5 ? W['0,0'][1] : null);
let ms = 0;
for (let seed = 0; seed < 200; seed++) {
  const s = mirrorSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed);
  if (!s) continue;
  ms++;
  const [x, z, yaw] = s;
  assert.equal(mc(x, z, .15), 9, 'off the road surfaces');
  assert.ok(Math.abs(Math.abs(x) - 2.35) < .01 && z > 3 && z < 4.5, 'at the mouth corner ' + x.toFixed(2) + ',' + z.toFixed(2));
  assert.ok(Math.cos(yaw) > .8, 'faces up the alley');
  assert.equal(mirrorSpot([0, 0], [0, 10], 4, mc, cross, () => false, seed), null, 'corner taken');
  assert.equal(mirrorSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed, () => false), null, 'open corner: no pavement or wall');
  assert.ok(mirrorSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed, (x, z, ox) => Math.abs(x + ox * 1.2) > 3.4), 'wall 1.2 m behind the post');
}
assert.ok(ms > 70 && ms < 130, 'about half of the mouths ' + ms);
assert.equal(mirrorSpot([0, 0], [0, 10], 4, mc, () => null, () => true, 3), null, 'no street at the end');
// 4. CCTV poles: about 30 % of dense alley ends, off every road surface, facing the junction; none in sparse blocks
let cs = 0;
for (let seed = 0; seed < 400; seed++) {
  const s = cctvSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed, true);
  assert.equal(cctvSpot([0, 0], [0, 10], 4, mc, cross, () => true, seed, false), null, 'sparse block');
  if (!s) continue;
  cs++;
  assert.equal(mc(s[0], s[1], .2), 9, 'pole off the road');
  const fx = Math.sin(s[2]), fz = Math.cos(s[2]), tx = -s[0], tz = -s[1], l = Math.hypot(tx, tz);
  assert.ok((fx * tx + fz * tz) / l > .99, 'arm turned to the junction');
}
assert.ok(cs > 80 && cs < 160, 'about 30 % of the ends ' + cs);
// 5. clothing bins: against the wall (walls at |x| > 3.5 beside a 4 m alley along z), inside it never, facing the alley, the alley kept 2.6 m clear
let bs = 0, groups = 0;
const wallAt = (x, z) => Math.abs(x) > 3.5 && z > 0, freeB = (x, z) => !wallAt(x, z);
for (let seed = 0; seed < 1000; seed++) {
  assert.deepEqual(binSpots([0, 0], [0, 20], 4, wallAt, freeB, seed, false), [], 'sparse block');
  assert.deepEqual(binSpots([0, 0], [0, 20], 4, () => false, freeB, seed, true), [], 'no wall to stand against');
  const B = binSpots([0, 0], [0, 20], 4, wallAt, freeB, seed, true);
  if (!B.length) continue;
  groups++; bs += B.length;
  assert.ok(B.length <= 3);
  for (const [x, z, yaw] of B) {
    assert.ok(Math.abs(Math.abs(x) - 2.95) < .25, 'back near the wall ' + x.toFixed(2));
    assert.ok(z > 3.5 && z < 13, 'a few metres into the alley ' + z.toFixed(2));
    assert.ok(Math.sin(yaw) * -Math.sign(x) > .99, 'faces the alley');
  }
  // a narrow alley (2.4 m between walls at 1.2): never
  assert.deepEqual(binSpots([0, 0], [0, 20], 2.4, (x, z) => Math.abs(x) > 1.2, (x, z) => Math.abs(x) <= 1.2, seed, true), [], 'too narrow');
}
assert.ok(groups > 80 && groups < 160, 'about 12 % of ends ' + groups);
// 6. 주차금지 markers: just inside the road edge (|x| = 2 - 0.35 beside a 4 m alley), only where a wall is near, about 10 % of 15 m samples
let ks = 0;
for (let seed = 0; seed < 300; seed++) {
  assert.deepEqual(keepSpots([[0, 0], [0, 300]], 4, () => false, () => true, seed), [], 'no wall');
  for (const [x, z, yaw, part] of keepSpots([[0, 0], [0, 300]], 4, (x) => Math.abs(x) > 3, () => true, seed)) {
    ks++;
    assert.ok(Math.abs(Math.abs(x) - 1.65) < 1e-6, 'at the road edge ' + x);
    assert.ok(z > 4 && z < 296 && part >= 3 && part <= 5);
  }
}
assert.ok(ks / 300 > 1.6 && ks / 300 < 3.2, 'markers per 300 m ' + (ks / 300).toFixed(2));
// Run the layer with the game's collider and a controlled frame queue.
// A slow shop file must not keep the generator running or restore old posts.
async function streamedAlleys() {
  const scene = new THREE.Scene(), collider = new ChunkCollider(), roads = new Map();
  const frames = new Map(), requests = [], saved = new Map();
  const pos = { x: 47 * 500 + 250, z: 250 };
  const other = { x0: 1, z0: 1, x1: 3, z1: 3, pts: [1,1,3,1,3,3,1,3], top: 2 };
  collider.addExtra([other]);
  function build(tx) {
    const x = tx * 500 + 85, houses = [], key = tx + ',0';
    const ways = [{ c: 4, w: 6, pts: [[x, 85], [x, 415]] }];
    for (const z of [235, 266, 297]) {
      ways.push({ c: 5, w: 4, pts: [[x, z], [x + 38, z]] });
      for (const d of [5, 17, 29]) {
        const x0 = x + d, z0 = z + 2.5, x1 = x0 + 10, z1 = z0 + 12;
        houses.push({ x0, x1, z0, z1, top: 13.3, pts: [x0,z0,x1,z0,x1,z1,x0,z1] });
      }
    }
    roads.set(key, ways);
    collider.setChunk(key, houses);
  }
  let tick, layer, frame = 0, time = 0, resume;
  const slow = new Promise(resolve => { resume = resolve; });
  const streamer = {
    collider, committedCount: 0,
    isChunkLoaded: (x, z) => roads.has(x + ',' + z),
    roadsOfChunk: (x, z) => roads.get(x + ',' + z) || [],
    shopsAt(x) { requests.push(x); return x === 47 ? slow : Promise.reject(new Error('offline')); },
  };
  async function flush() {
    for (let i = 0; i < 10; i++) {
      await new Promise(resolve => setImmediate(resolve));
      if (!frames.size) return;
      const jobs = [...frames.values()];
      frames.clear();
      for (const job of jobs) job();
    }
    assert.fail('pending network work kept requesting frames');
  }
  const context = { fillRect() {}, fillText() {}, strokeRect() {} };
  const globals = {
    __game: { st: { pos }, streamer, heightAt: () => 0 },
    document: { baseURI: 'http://localhost/', createElement: () => ({ getContext: () => context }) },
    fetch: async () => ({ json: async () => [] }),
    requestAnimationFrame(fn) { frames.set(++frame, fn); return frame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setInterval(fn) { tick = fn; return 1; },
    clearInterval() { tick = null; },
    performance: { now: () => time += .1 },
  };
  try {
    for (const [k, value] of Object.entries(globals)) {
      saved.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
      Object.defineProperty(globalThis, k, { configurable: true, value });
    }
    build(47); build(51);
    layer = createAlleyLife({ THREE }, scene);
    tick(); await flush();
    tick(); await flush();
    assert.deepEqual(requests, [47], 'one request for a pending chunk');
    pos.x += 2000;
    tick(); await flush();
    assert.deepEqual(requests, [47, 51]);
    assert.ok(layer.count.every(n => n > 0));
    const posts = collider.extra.slice(1);
    assert.ok(posts.length && posts.every(p => p.x0 > 51 * 500));
    const p = { x: (posts[0].x0 + posts[0].x1) / 2, z: (posts[0].z0 + posts[0].z1) / 2 };
    assert.ok(collider.hits(p, .05));
    resume([]); await flush();
    assert.deepEqual(collider.extra, [other, ...posts], 'late result ignored');

    // Replace the near chunk, reload it, then demote it to mid. The
    // player and the streamer's coarse commit counter never move.
    const original = layer.count;
    collider.lastRoof = posts[0];
    collider.setChunk('51,0', [other]); roads.set('51,0', []);
    tick(); await flush();
    assert.deepEqual(layer.count, [0, 0]);
    assert.equal(collider.lastRoof, null);
    assert.equal(collider.hits(p, .05), false);
    build(51); tick(); await flush();
    assert.deepEqual(layer.count, original);
    collider.setChunk('51,0', null);
    tick(); await flush();
    assert.deepEqual(layer.count, [0, 0]);
    assert.deepEqual(collider.extra, [other]);
    // Both chunks are in range. The first waits while the second draws.
    // Completing the earlier request after disposal must not revive it.
    let finish;
    const waiting = new Promise(resolve => { finish = resolve; });
    const started = [];
    streamer.shopsAt = x => { started.push(x); return x === 50 ? waiting : []; };
    pos.x = 51 * 500;
    build(50); build(51); tick(); await flush();
    assert.deepEqual(started, [50, 51]);
    assert.ok(layer.count.every(n => n > 0));
    assert.ok(collider.extra.length > 1 && collider.extra.slice(1).every(q => q.x0 > pos.x));
    layer.dispose();
    finish([]); await flush();
    assert.deepEqual(layer.count, [0, 0]);
    assert.deepEqual(collider.extra, [other]);
    assert.equal(scene.children.length, 0);
    assert.equal(frames.size, 0);
    assert.equal(tick, null);
  } finally {
    layer?.dispose();
    for (const [k, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor);
      else delete globalThis[k];
    }
  }
}
await streamedAlleys();

// garden walls: a coping and a shadow box a piece, piers at both ends and no closer than 2.4 m between, other civic boxes left alone
{
  const { pickets, wallStyle, wallTrim } = await import('../public/props-ext/house-walls.js');
  const piece = (x, y = 0, l = 2, yaw = 0) => ({ x, y, z: 0, yaw, s: [l, 2.1, .19], col: [.5, .25, .16] });
  const run = [{ x: 0, y: 0, z: 0, yaw: 0, s: [5, .3, 3], col: [1, 1, 1] }, piece(0), piece(2, .2), piece(4, .3), piece(30)], brick = () => ({ kind: 0, red: true, col: [.5, .25, .16], fence: null }), out = wallTrim(run, brick);
  const piers = out.filter(b => b[4] === .31), caps = out.filter(b => b[6] === .27);
  assert.equal(caps.length, 4);
  assert.deepEqual(piers.map(p => p[0]), [-1, 3, 5, 29, 31]);
  assert.ok(piers.every(p => p[1] + p[5] / 2 > 2.1 && p[1] - p[5] / 2 <= .3), 'piers from the ground to above the coping');
  assert.deepEqual(wallTrim([run[0]]), []);
  // school gate posts and the slab over the door: columns on the side away from the building, standing on the ground, none without one
  const { gateTrim, isPorch, isPost } = await import('../public/props-ext/house-walls.js');
  const post = { x: 3.3, y: -.3, z: 0, yaw: 0, s: [.6, 2.2, .6], col: [1, 1, 1] }, slab = { x: 0, y: 2.8, z: 0, yaw: 0, s: [5, .3, 3], col: [1, 1, 1] };
  assert.ok(isPost(post) && !isPost(slab) && isPorch(slab) && !isPorch(piece(0)));
  const gate = gateTrim([post, slab], () => 0, (x, z) => z < -1.5), cols = gate.filter(q => q[4] === .11);
  assert.deepEqual(cols.map(q => q[2]), [1.25, 1.25]);
  assert.ok(cols.every(q => q[1] - q[5] / 2 < .001 && q[1] + q[5] / 2 > 2.8) && gate.every(q => q.slice(0, 7).every(Number.isFinite)));
  assert.equal(gate.filter(q => q[4] === 2.46 && q[2] === -1.45).length, 1, 'a double door at the wall');
  assert.equal(gateTrim([slab], x => x * .2, (x, z) => z < -1.5).filter(q => q[4] === 2.46).length, 0, 'no door across a slope');
  assert.equal(gateTrim([slab], () => 0, () => false).filter(q => q[4] === .11).length, 0);
  const shaft = gate.filter(q => q[0] === 3.3); assert.ok(Math.max(...shaft.map(q => q[1] + q[5] / 2)) <= 2.05);
  // render has no piers, a fence stays open over the gate in the middle piece, pickets stay few and near
  const long = [piece(0, 0, 4), piece(4, 0, 4), piece(8, 0, 4)], fences = [];
  const made = wallTrim(long, () => ({ kind: 1, red: true, col: [.5, .5, .4], fence: [.1, .1, .1] }), fences);
  assert.ok(!made.some(b => b[4] === .31) && fences.length === 4);
  assert.ok(fences.every(([x, , , , l]) => Math.abs(x - 4) - l / 2 > 1.15), 'clear of the gate');
  const bars = pickets(fences, 4, 2);
  assert.ok(bars.length > 60 && bars.length <= 90 && !pickets(fences, 4, 60).length);
  const kinds = new Set(), n = 600;
  let fenced = 0;
  for (let i = 0; i < n; i++) { const s = wallStyle([{ ...piece(i * 7.3), z: i * 3.7 }]); kinds.add(s.kind); fenced += !!s.fence; assert.equal(s.kind === 0, s.col[2] * 2 <= s.col[0]); }
  assert.ok(kinds.size === 5 && fenced > n * .15 && fenced < n * .4);
}

console.log('PASS alley-life', { risers: made, mirrors: ms, kits, pipes, acs, cctv: cs, binGroups: groups, bins: bs, keep: ks });

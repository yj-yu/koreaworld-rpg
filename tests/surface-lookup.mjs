// The ground under a point is asked for thousands of times a second (src/road-near.js, ChunkCollider in src/streamer.js). The answers
// have to be those of a plain look through every triangle, from few triangles, and the walls round the player have to be ready early.
import assert from 'node:assert/strict';
import { placeStreetlightsSteps } from '../src/props/streetlight-placement.js';
import { ChunkCollider, pickY, triHitY } from '../src/streamer.js';
import { trisNear } from '../src/road-near.js';

let seed = 5;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * random();

// 1. A busy tile: roads, pavements, pads and bridge decks of every size over each other, some across the edges of cells and tiles
const CODES = [0, 1, 1, 1, 2, 2, 10, 1120, 1408, 12];
function tile(n, x0, z0, side) {
  const pos = [], norm = [], idx = [], detail = [], uv = [];
  for (let t = 0; t < n; t++) {
    const x = x0 + random() * side, z = z0 + random() * side, r = t % 40 ? between(.3, 4) : between(20, 60), y = random() < .8 ? 0 : 6, k = CODES[Math.floor(random() * CODES.length)], turn = random() * 7;
    for (let c = 0; c < 3; c++) { const a = turn + c * 2.1; idx.push(detail.length); pos.push(x + Math.cos(a) * r, y + random() * .3, z + Math.sin(a) * r * between(.05, 1)); norm.push(0, 1, 0); detail.push(k); uv.push(random() * 5, random()); }
  }
  return { pos: Float32Array.from(pos), norm: Float32Array.from(norm), idx: Uint32Array.from(idx), detail: Float32Array.from(detail), uv: Float32Array.from(uv) };
}
const c = new ChunkCollider(), packs = [tile(9000, -20, -20, 260), tile(3000, 440, 0, 200)];
c.setRoad('0,0', packs[0]); c.setRoad('1,0', packs[1]);
// Every triangle of the cells the collider itself names, in order: the look without squares
const all = (x, z) => c._rc(x, z).flatMap(({ p, s, d, uv }) => { const rows = []; for (let i = 0; i < s.length; i += 3) { const y = triHitY(p, s[i], s[i + 1], s[i + 2], x, z); if (y === y) rows.push({ y, k: d[s[i] / 3], a: s[i], b: s[i + 1], c: s[i + 2], p, uv }); } return rows; });
const spots = [];
for (let i = 0; i < 5000; i++) spots.push([between(-25, 245), between(-25, 245)]);
for (let i = 0; i < 1500; i++) spots.push([between(436, 660), between(0, 205)]);
for (let i = 0; i < 400; i++) spots.push([Math.floor(between(0, 60)) * 4, between(0, 240)], [between(0, 240), Math.floor(between(0, 60)) * 4]); // on the edge of a square
for (let i = 0; i < 600; i++) { const P = packs[0].pos, a = Math.floor(random() * P.length / 3) * 3; spots.push([P[a], P[a + 2]], [P[a] + between(-.01, .01), P[a + 2] + between(-.01, .01)]); } // on corners, where a hair decides
let surfaces = 0;
for (const [x, z] of spots) {
  const hits = all(x, z), at = `${x}, ${z}`, top = f => hits.reduce((m, h) => f(h.k) ? Math.max(m, h.y) : m, -Infinity); surfaces += hits.length;
  assert.equal(c.sidewalkAt(x, z), top(k => k === 1), at);
  assert.equal(c.sidewalkAt(x, z, 2), top(k => k >= 1 && k <= 2), at);
  assert.equal(c.sidewalkAt(x, z, 12), top(k => k >= 1 && k <= 12), at);
  for (const [max, ref] of [[Infinity, Infinity], [3, 0], [9, 6]]) assert.equal(c.roadAt(x, z, max, ref), hits.reduce((m, h) => h.y <= max ? pickY(m, h.y, ref) : m, -Infinity), at);
  let edge = null, best = -Infinity; // the pavement on top, the first of equals
  for (const h of hits) if (h.k === 1 && h.y > best) { best = h.y; edge = h; }
  const said = c.walkEdge(x, z); assert.equal(said === null, edge === null, at);
  if (edge) { const e = [edge.a, edge.b, edge.c].map(v => edge.uv[v / 3 * 2]); assert.ok(said > Math.min(...e) - .02 && said < Math.max(...e) + .02, at); }
  for (const level of [undefined, 0, 6]) {
    const near = hits.filter(h => level === undefined || Math.abs(h.y - level) <= 1.4), seen = near.length ? near : hits;
    assert.equal(c.kindAt(x, z, false, level), seen.some(h => h.k === 1) ? 2 : seen.length ? 1 : 0, at);
  }
  const lane = hits.filter(h => Math.abs(h.y) <= 1.4), high = f => Math.max(...lane.filter(f).map(h => h.y));
  assert.equal(c.inTrafficLane(x, z, 0), high(h => h.k === 1) < high(h => h.k >= 10) + .05, at);
  assert.equal(c.inTrafficLane(x, z, 0, true), lane.some(h => h.k >= 10), at);
  const told = []; c._sc(x, z, y => told.push(y)); assert.deepEqual(told, hits.map(h => h.y), at);
}
assert.ok(surfaces > spots.length);

// 2. Few triangles are looked at, and the squares are made once for a set of triangles
let looked = 0, there = 0, made = 0;
for (let i = 0; i < 2000; i++) { const x = between(0, 240), z = between(0, 240); for (const cell of c._rc(x, z)) { const F = trisNear(cell, () => { made++; return cell.bb; }, 20, x, z); looked += F.to - F.from; there += cell.s.length / 3; } }
assert.equal(made, 0, 'the squares stay as long as the triangles do');
assert.ok(looked < there * .35, `${looked} of ${there} triangles looked at`);
c.setRoad('0,0', tile(400, 0, 0, 120));
for (let i = 0; i < 400; i++) { const x = between(0, 120), z = between(0, 120); assert.equal(c.sidewalkAt(x, z), all(x, z).reduce((m, h) => h.k === 1 ? Math.max(m, h.y) : m, -Infinity), 'a new road, new squares'); }

// 3. The walls of the tiles round the player are sorted before the first question, a piece at a time, and answer as if sorted at once
const box = () => { const x = between(5, 480), z = between(5, 480), w = between(4, 20); return { pts: [x, z, x + w, z, x + w, z + w, x, z + w], x0: x, x1: x + w, z0: z, z1: z + w, top: between(3, 40) }; };
const houses = Array.from({ length: 900 }, box), early = new ChunkCollider(), late = new ChunkCollider();
early.setChunk('0,0', houses); late.setChunk('0,0', houses);
assert.ok(!early._bg.get(houses).m);
const clock = performance.now; let turns = 0;
try {
  let t = 0; performance.now = () => t += .01; // the clock moves when it is looked at: a slice ends after a number of looks, not of milliseconds
  while (!early._bg.get(houses).m) { early.warm(.05, 250, 250); assert.ok(++turns < 100); if (turns === 2) { const more = box(); houses.push(more); early.roofAt(more.x0 + 1, more.z0 + 1, Infinity); break; } }
} finally { performance.now = clock; }
assert.equal(turns, 2, 'more than one piece');
assert.ok(early._bg.get(houses).m, 'a question in between finishes the rest at once');
const other = Array.from({ length: 300 }, box); early.setChunk('1,0', other); late.setChunk('1,0', other);
early.warm(50, 480, 250); assert.ok(early._bg.get(other).m, 'the neighbour is ready as well');
for (let i = 0; i < 3000; i++) {
  const p = { x: between(0, 500), z: between(0, 500) };
  assert.equal(early.roofAt(p.x, p.z, Infinity), late.roofAt(p.x, p.z, Infinity)); assert.equal(early.lastRoof, late.lastRoof); assert.equal(early.hits(p, .4), late.hits(p, .4));
}

// 4. Street lamps wait until the road cells under them are ready, then stand where they stood before
{
  const road = { roads: [{ c: 1, w: 14, pts: [[-150, 0], [150, 0]] }], cx: 0, cz: 0, R: 420, maxCount: 600, heightAt: () => 0, coverAt: () => 1, isBlocked: () => false, asphaltAt: (x, z) => Math.abs(z) < 8 };
  const place = steps => { let r, n = 0; do { r = steps.next(); n++; } while (!r.done); return [r.value.map(l => ({ ...l })), n]; };
  let cold = 5, asked = 0;
  const warmAt = () => { asked++; return cold-- <= 0; }, asphaltAt = (x, z) => { assert.ok(cold < 0, 'asked before the cells were ready'); return road.asphaltAt(x, z); };
  const [plain, few] = place(placeStreetlightsSteps(road)), [waited, more] = place(placeStreetlightsSteps({ ...road, warmAt, asphaltAt }));
  assert.ok(plain.length > 5); assert.deepEqual(waited, plain); assert.equal(more - few, 5); assert.ok(asked > plain.length);
  // A tile whose cells never come does not hold the lamps for good
  assert.deepEqual(place(placeStreetlightsSteps({ ...road, warmAt: () => false }))[0], plain);
}
console.log(`PASS surface-lookup (${spots.length} places, ${looked} of ${there} triangles looked at)`);

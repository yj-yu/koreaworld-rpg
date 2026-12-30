// A road that turns sharply at one of its own points, with no junction there (regional lanes are drawn that way: 10% of the
// roads round Bono-dong in Ansan have such a corner over 30 degrees). A car followed the drawn line through the corner at
// full speed and its body swung round within a frame or two. Now the line is rounded over 3.5 metres either way and the
// car slows for the bend. Regional graphs only: Seoul's junctions are surveyed and its tests hold the path there as it is.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildRoadGraph, sampleEdgeAt, sharpBends, bendSpeeds } from '../src/traffic/road-graph.js';
import { copyEdge } from '../src/traffic/edge.js';

// One road as the graph makes it, between two side roads so that both its ends are junctions. regional: built the way
// public/traffic-ext/regional.js builds a city (opt.arms) and marked kr; otherwise the way Seoul is built.
function road(pts, regional = true) {
  const n = pts.length, roads = [[3, 6, ...pts], [3, 6, pts[0], pts[1], pts[0], pts[1] - 80], [3, 6, pts[n - 2], pts[n - 1], pts[n - 2] + 80, pts[n - 1]]];
  const g = buildRoadGraph(roads, null, null, '000', undefined, regional ? { arms: 1 } : undefined);
  const e = g.edges.find(q => q.pts.length === n && q.pts[0] === Math.fround(pts[0]) && q.pts[1] === Math.fround(pts[1]) && q.pts[2] === Math.fround(pts[2]));
  assert.ok(e, 'the road is in the graph'); if (regional) e.kr = 1; return e;
}
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const corner = turn => [0, 0, 60, 0, 60 + 40 * Math.cos(rad(turn)), 40 * Math.sin(rad(turn))];
// the path a car's middle takes: the largest turn of the heading and the largest move over `step` metres of road, how near
// the path comes to the point (cx, cz), and how far it ever is from the drawn line
function drive(e, cx, cz, step = .18) {
  const o = [0, 0, 0, 0], m = [0]; let turn = 0, move = 0, near = 1e9, off = 0, ph = null, px = 0, pz = 0;
  for (let s = 0; s <= e.L; s += step) {
    m[0] = s; sampleEdgeAt(e, m, o); const h = Math.atan2(o[3], o[2]);
    assert.ok(Math.abs(Math.hypot(o[2], o[3]) - 1) < 1e-6, 'the heading is a unit direction');
    if (ph != null) { turn = Math.max(turn, Math.abs(deg(Math.atan2(Math.sin(h - ph), Math.cos(h - ph))))); move = Math.max(move, Math.hypot(o[0] - px, o[1] - pz)); }
    ph = h; px = o[0]; pz = o[1]; near = Math.min(near, Math.hypot(o[0] - cx, o[1] - cz));
    let d = 1e9; for (let i = 0; i + 3 < e.pts.length; i += 2) { const ax = e.pts[i], az = e.pts[i + 1], bx = e.pts[i + 2], bz = e.pts[i + 3], l = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((o[0] - ax) * (bx - ax) + (o[1] - az) * (bz - az)) / l)); d = Math.min(d, Math.hypot(o[0] - ax - (bx - ax) * t, o[1] - az - (bz - az) * t)); }
    off = Math.max(off, d);
  }
  return { turn, move, near, off };
}

// ---- one corner of 47 degrees (Bono-dong, Ansan): at 40 km/h a frame is .18 m of road
{
  const e = road(corner(47)); assert.equal(sharpBends(e), 1);
  const r = drive(e, 60, 0);
  assert.ok(r.turn < 2, `the heading turns ${r.turn.toFixed(2)} degrees a frame at most (it was all 47 at once)`);
  assert.ok(r.move < .19, 'and the car never jumps');
  assert.ok(r.near > .4 && r.near < 1, `the corner is cut by ${r.near.toFixed(2)} m, inside a lane`);
  assert.ok(r.off < 1, 'nowhere further than that from the drawn road');
  // both ends are where they were, so the next road and the turn curves meet it as before
  const o = [0, 0, 0, 0]; sampleEdgeAt(e, [0], o); assert.ok(Math.hypot(o[0], o[1]) < 1e-4 && Math.abs(o[2] - 1) < 1e-4);
  sampleEdgeAt(e, [e.L], o); assert.ok(Math.hypot(o[0] - e.pts[4], o[1] - e.pts[5]) < 1e-4 && Math.abs(o[2] - Math.cos(rad(47))) < 1e-4);
  // well away from the corner the car is on the drawn line
  sampleEdgeAt(e, [30], o); assert.ok(Math.abs(o[0] - 30) < 1e-4 && Math.abs(o[1]) < 1e-4 && Math.abs(o[2] - 1) < 1e-4);
  // slow for it: one bend, at the corner, taken at the speed that pushes sideways with 3.5 m/s2
  const bv = bendSpeeds(e); assert.equal(bv.length, 2); assert.ok(Math.abs(bv[0] - 60) < 2, `at ${bv[0]}`); assert.ok(bv[1] > 4 && bv[1] < 7, `${bv[1].toFixed(1)} m/s`);
  assert.equal(bendSpeeds(e), bv, 'found once a road');
}
// ---- a right angle drawn over three points 1.5 m apart
{
  const e = road([0, 0, 50, 0, 51.3, .75, 52.05, 2.05, 52.05, 42]); assert.equal(sharpBends(e), 1);
  const r = drive(e, 52.05, 0); assert.ok(r.turn < 4, `${r.turn.toFixed(2)} degrees a frame`); assert.ok(r.move < .19);
  const bv = bendSpeeds(e); assert.equal(bv.length, 2); assert.equal(bv[1], 4, 'never slower than 4 m/s');
}
// A straight exit far from the map origin. Float32 rounds the last distance up or down
// a few micrometres. A 16 cm step must pass the end of the smoothing window in 16 cm.
for (const x of [183736, 183740]) {
  const e = road([183800, 267000, x, 267102, x, 267135]);
  assert.equal(sharpBends(e), 1);
  const a = [], b = [], end = [];
  sampleEdgeAt(e, [e.L - .4], a);
  sampleEdgeAt(e, [e.L - .24], b);
  sampleEdgeAt(e, [e.L], end);
  assert.ok(Math.hypot(end[0] - x, end[1] - 267135) < 1e-4, 'preserve the endpoint');
  assert.ok(Math.hypot(a[0] - b[0], a[1] + .16 - b[1]) < 1e-4, 'no jump on the last straight');
}
// ---- the sharper the corner the slower
assert.ok(bendSpeeds(road(corner(30)))[1] > bendSpeeds(road(corner(70)))[1]);

// ---- roads left alone: gentle ones, short ones, and the ones with a shape of their own
{
  const gentle = road([0, 0, 60, 0, 100, 5.6]); assert.equal(sharpBends(gentle), 0); assert.equal(bendSpeeds(gentle), null);
  const o = [0, 0, 0, 0]; for (const s of [10, 58, 60, 62, 90]) { sampleEdgeAt(gentle, [s], o); const y = s <= 60 ? 0 : (s - 60) * 5.6 / Math.hypot(40, 5.6); assert.ok(Math.abs(o[1] - y) < 1e-4, `on the drawn line at ${s}`); }
  assert.equal(sharpBends(road([0, 0, 40, 0])), 0, 'a straight piece');
  for (const [name, e] of [['ring', copyEdge(road(corner(47)), { ring: 1 })], ['fitted', copyEdge(road(corner(47)), { fitted: true })], ['deck, its heights given after the graph is made', copyEdge(road(corner(47)), { ys: new Float32Array(3) })]]) { assert.equal(sharpBends(e), 0, name); assert.equal(bendSpeeds(e), null); const o = [0, 0, 0, 0, 0, 0]; sampleEdgeAt(e, [60], o); assert.ok(Math.hypot(o[0] - 60, o[1]) < 1e-4, `${name}: through the drawn point`); }
  // Seoul's roads (no kr) keep the drawn line: their junctions are surveyed and tested as they are
  { const e = road(corner(47), false), o = [0, 0, 0, 0]; assert.equal(e.rare, null, 'and no second object for the flag (tests/road-graph-size.mjs)'); assert.equal(sharpBends(e), 0); assert.equal(bendSpeeds(e), null); sampleEdgeAt(e, [60], o); assert.ok(Math.hypot(o[0] - 60, o[1]) < 1e-4); }
  // every road keeps one object shape (tests/traffic-shapes.mjs): the flag lives with the other rare fields
  assert.equal(road([0, 0, 40, 0]).rare, null); assert.equal(gentle.rare, null); assert.equal(road(corner(47)).rb, 1);
}

// ---- the cars use it: slowing ahead of a bend, and junction curves that start along the lane as it is driven
{
  const src = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
  assert.ok(/if \(!ag\.pursuit\) \{ const bv = bendSpeeds\(e\);/.test(src), 'every car but one in a chase slows for a bend');
  assert.ok(src.includes('e.kr === 1 && _lp[2] * e.dx1 + _lp[3] * e.dz1 < .995') && src.includes('n.kr === 1 && _lp[2] * n.dx0 + _lp[3] * n.dz0 < .995'), 'a turn starts and ends along the sampled lane where that differs from the road end');
}
console.log('road-sharp-bends: ok');

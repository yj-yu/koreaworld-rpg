// Visitors of Magic Island: they keep to the promenade, never jump, get on and off by turns, and stay away while the park is shut.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { createVisitors, seatWays, groups, crowd, boarding, SIT, LATE, PACE } from '../public/rides/visitors.js';
import { LENGTH, STAY, stage, boat, rail } from '../public/rides/ride-motion.js';

const buf = read('public/rides/magic-island.bin'), head = JSON.parse(buf.subarray(0, buf.indexOf(10))), by = Object.fromEntries(head.parts.map(p => [p.name, p]));
const parts = { drop: by.drop, swing: by.disc, bungee: by.bungee, chairs: by.chairs, spin: by.spin };
const site = JSON.parse(read('scripts/blender/data/a79-magic-island-site.json')), walls = site.coll.filter(c => c.h > 1.4 && (c.low ?? 0) < 2.8);
const inside = (x, z, r) => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; };

for (const p of Object.values(parts)) assert.ok(head.walk.ways[p.name].length >= 6, p.name + ' can be reached on foot');
for (const n of [1, 14, 34]) assert.equal(groups(n).flat().length, n);
for (const g of groups(200)) assert.ok(g[0].age >= 14, 'no child walks about alone');
assert.deepEqual([9, 15, 22.5].map(h => crowd(h) > 0), [false, true, false]);

// everybody who left is out, and everybody who rides is seated, before a ride starts
for (const [kind, p] of Object.entries(parts)) for (const { far } of seatWays(kind, p.seats, head.walk.ways[p.name])) for (const late of [0, LATE]) {
  assert.equal(boarding(true, STAY - .5, far, late).k, 1, `${kind}: seated in time after ${far.toFixed(1)} m`);
  assert.equal(boarding(false, STAY - .5, far, late).k, 0);
  assert.equal(boarding(true, 0, far, late).k, 0); assert.equal(boarding(false, 0, far, late).k, 1);
}

let hour = 15, me = null, now = 1.8e9; const P = { x: 22, y: 1, z: 25 };
const tours = Object.fromEntries(['boat', 'boat2', 'rail', 'rail2'].map(k => { const b = k[0] === 'b'; return [k, { seats: b ? 6 : 18, size: 6, act: b, way: b ? boat : rail, out: (t, c) => (b ? boat(t).seen : rail(t, c).open) }]; }));
const seat = (kind, i) => { if (tours[kind]) { const b = tours[kind].way(stage(kind, now).t, Math.floor(i / 6)), a = Math.atan2(b.f[0], b.f[2]); return { p: { x: b.p[0], y: b.p[1], z: b.p[2] }, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; } const p = parts[kind], [r, y, n] = p.seats, a = 2 * Math.PI * i / n; return { p: { x: p.at[0] + Math.sin(a) * r, y: p.at[1] + y, z: p.at[2] + Math.cos(a) * r }, q: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }; };
const v = createVisitors({ X: 0, Y: 0, Z: 0, walk: head.walk, parts, tours, now: k => stage(k, now), seat, hour: () => hour, mine: () => me });
assert.equal(new Set(v.list.map(q => q.id)).size, v.list.length); assert.ok(v.list.length < 150);
const D = 1 / 30, was = new Map(), went = new Map(), seated = new Set(); let walls_ = 0, looks = 0;
for (let k = 0; k < 30 * 420; k++) {
  now += D; v.update(D, P, now);
  for (const q of v.list) {
    if (q.y === -1e4) { was.delete(q); continue; }
    const o = was.get(q); assert.ok([q.x, q.y, q.z, q.yaw].every(Number.isFinite), q.id);
    if (o) { const d = Math.hypot(q.x - o[0], q.z - o[1]); assert.ok(d < (q.mode === 'sit' || o[2] === 'sit' ? .6 : 2.6 * D), `${q.id} jumps ${d.toFixed(2)} m`); went.set(q, (went.get(q) || 0) + d); }
    was.set(q, [q.x, q.z, q.mode]); if (q.mode === 'sit') seated.add(q.id);
    if (k % 15 === 0 && q.id.includes('walk')) { looks++; walls_ += walls.some(c => inside(q.x, q.z, c.pts)); }
  }
}
assert.ok(walls_ < looks * .002, `${walls_} of ${looks} looks found a stroller inside a wall`);
const strollers = v.list.filter(q => q.id.includes('walk')), moved = strollers.filter(q => (went.get(q) || 0) > 40).length; assert.ok(moved > strollers.length * .8, `${moved} of ${strollers.length} strollers got anywhere`);
assert.ok(seated.size > 40, `${seated.size} people rode`);
// nobody sits in a ride that has just let them out, and the rider's own seat stays free
{ const o = v.riders.find(r => r.kind === 'drop' && r.side === 0); me = { kind: 'drop', i: o.i }; for (let k = 0; k < 3000; k++) { now += .1; v.update(.05, P, now); if (stage('drop', now).on) assert.ok(v.riders.every(r => r.kind !== 'drop' || r.i !== o.i || r.q.mode !== 'sit' || r.q.y === -1e4)); } me = null; }
// riders of the boats are only there while the boat is out of the rock
for (let k = 0; k < 1700; k++) { now += .1; v.update(.05, P, now); for (const o of v.tours) { const s = stage(o.kind, now); if (o.q.y !== -1e4) assert.ok(s.on && o.T.out(s.t, o.car)); } }
hour = 23; assert.equal(v.update(D, P, now), false); assert.ok(v.list.every(q => q.y === -1e4));
hour = 15; assert.equal(v.update(D, { x: 900, y: 0, z: 0 }, now), false);
const t0 = performance.now(); for (let k = 0; k < 2000; k++) { now += D; v.update(D, P, now); } const ms = (performance.now() - t0) / 2000; assert.ok(ms < .5, `${ms.toFixed(3)} ms a frame`);
console.log('magic-island-visitors', v.list.length, 'people,', seated.size, 'rode,', moved, 'of', strollers.length, 'strolled,', ms.toFixed(3), 'ms');

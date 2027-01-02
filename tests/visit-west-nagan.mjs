// Naganeupseong: season, hours, the houses of the map with room before them, the roof that is worked on, the weaving.
import assert from 'node:assert/strict';
import { ChunkCollider, walkSupport } from '../src/streamer.js';
import { game, landmark, open, sound } from './visit-west-kit.mjs';
import * as R from '../public/visit/west/nagan/rules.js';
import { yard } from '../public/visit/west/nagan/build.js';
import { create } from '../public/visit/west/nagan/index.js';

assert.ok(R.inSeason(10) && R.inSeason(12) && !R.inSeason(1) && !R.inSeason(9)); assert.deepEqual(R.openHours(12), [9, 17.5]); assert.deepEqual(R.openHours(7), [8.5, 18.5]); assert.deepEqual(R.openHours(3), [9, 18]);
assert.equal(R.rowsAt(8), 0); assert.equal(R.rowsAt(17), R.ROWS); let last = 0; for (let h = 9; h < 17; h += .1) { assert.ok(R.rowsAt(h) >= last); last = R.rowsAt(h); }
// roofs: eaves at the edge, the ridge on top, and every place of work lies outside all houses
const inside = (P, x, z) => P.every((p, i) => { const q = P[(i + 1) % 4]; return (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]) > 0; }) || P.every((p, i) => { const q = P[(i + 1) % 4]; return (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]) < 0; });
for (const P of R.HOUSES) { const r = R.roofOf(P); assert.ok(r.long >= r.deep && r.rise >= 1.3 && r.rise <= 2.7); assert.ok(inside(P, ...R.over(r, 0, 0)) && inside(P, ...R.over(r, r.long - .3, r.deep - .3)) && !inside(P, ...R.over(r, r.long + .3, 0))); assert.equal(R.roofHeight(r, 0, r.B), 0); assert.equal(R.roofHeight(r, 0, 0), r.rise); assert.ok([1, -1].some(s => Object.values(yard(r, s)).every(([x, z]) => R.HOUSES.every(Q => !inside(Q, x, z)))), 'room on one side'); }
{ // the stairs and the top of the south gate can be walked: every floor lies over a wall of the model, turned as the model is
  const e = landmark('suncheon-naganeupseong-gate'), c = Math.cos(e.ry), s = Math.sin(e.ry); let over = 0; for (const f of e.plat) { const x = f.pts.reduce((a, p) => a + p[0], 0) / f.pts.length, z = f.pts.reduce((a, p) => a + p[1], 0) / f.pts.length, u = x * c - z * s, v = x * s + z * c; over += e.coll.some(([a, b, d, g]) => u > a - .1 && u < b + .1 && v > d - .1 && v < g + .1); } assert.ok(over >= 5, `${over} of ${e.plat.length} floors over a wall`);
}
// weaving: even hands, tight mat
const weave = gaps => { const m = R.createMat(); let t = 0, got; for (let i = 0; i < R.HANDFULS; i++) got = m.add(t += gaps(i)); assert.equal(got, 'done'); return R.grade(m.tight); };
assert.equal(weave(() => .8), 2); assert.ok(weave(i => (i % 2 ? .4 : 2)) < 2); { const m = R.createMat(); m.add(1); assert.equal(m.add(1.1), 'soon'); assert.equal(m.n, 1); }

const real = Date.now, at = iso => { Date.now = () => Date.parse(iso + '+09:00'); }, map = R.HOUSES.map(P => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); return { k: 2, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: 43, pts: P.flat() }; });
async function day(iso, hour) { at(iso + 'T12:00:00'); const g = game({ x: 31900, z: 295150, ground: () => 40, hour }); g.streamer.collider = new ChunkCollider(() => 40); g.streamer.collider.byChunk = new Map([['63,590', map]]); return [g, await open('nagan', create)]; }
{ const [g, v] = await day('2026-12-26', 13); assert.equal(v.it.people.list.length, 5, 'the crew'); const up = v.it.people.list.filter(q => q.floor > 43); assert.equal(up.length, 2, 'two on the roof'); const S = v.it.c.spots; v.go(...S.mat); const clock = performance.now; let t = 1000; performance.now = () => t;
  for (let i = 0; i < R.HANDFULS; i++) { await v.press(i ? '한 줌' : '엮어 보기'); t += 700; } assert.ok(g.said.at(-1).includes('촘촘한'), g.said.at(-1)); v.run(.2); await v.press('올리기'); v.run(2); assert.equal(globalThis.__god.s.visit.nagan.rows, 1); performance.now = clock; const porter = v.it.people.list.find(q => q.id === 'nagan-e'), x = porter.x; v.run(4); assert.notEqual(porter.x, x, 'one carries'); sound(v, 'nagan'); console.log(`${v.triangles} triangles`); }
{ const [g, v] = await day('2026-07-04', 11); assert.equal(v.it.people.list.length, 1); v.go(...v.it.c.spots.mat);
  const { x, z } = g.st.pos;
  const y = walkSupport(g.streamer.collider, g.st, x, z, 0, 40, -Infinity);
  assert.ok(Math.abs(y - 40.055) < .001, 'step onto the straw mat');
  await v.press('새끼'); g.hour = 21; v.run(1); assert.equal(v.it.people.list.length, 0); v.it.dispose(); }
Date.now = real; console.log('visit-west-nagan ok');

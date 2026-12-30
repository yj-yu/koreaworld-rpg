// The lift of Yeongju station: stands in the shaft of the model, carries somebody from the street to the bridge and back, never opens onto
//   an empty shaft (node tests/yeongju-lift.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { LIFT as SHAFT, AT, RY, out } from '../scripts/lib/r4-north/yeongju-link.mjs';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { LIFT, toL, toW, motion, create } from '../public/places/yeongju-station.js';

{ const [x, z] = out((SHAFT.s0 + SHAFT.s1) / 2, SHAFT.t); assert.ok(Math.hypot(AT.x + x - LIFT.x, AT.z + z - LIFT.z) < .05); assert.ok(Math.abs(LIFT.yaw - RY) < 1e-4); assert.deepEqual(LIFT.floors, [SHAFT.low, SHAFT.high]); }
{ const [s, t] = toL(...toW(3, -2)); assert.ok(Math.hypot(s - 3, t + 2) < 1e-9); }
{ const m = motion(); let n = 0; m.call(1); while (m.at !== 1 && n++ < 400) { const o = m.open; m.tick(.05); if (m.moving) assert.equal(m.open, 0); assert.ok(m.open <= o + .05); } assert.ok(n > 180 && n < 300, 'about 11 s: ' + n * .05); assert.ok(Math.abs(m.y - 7.7) < 1e-9); }
{ const m = motion(); m.call(1); for (let i = 0; i < 100; i++) m.tick(.05, true); assert.equal(m.at, 0, 'waits for somebody in the door'); }

// the walls of the model leave both doors free
const meta = JSON.parse(fs.readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url), 'utf8')).meta.find(m => m.id === 'yeongju-station-link');
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const wall = (s, t, y) => { const [x, z] = toW(s, t); return meta.coll.some(c => inside(c.pts, x - AT.x, z - AT.z) && (c.low ?? -9) < y + 1.7 && c.h > y + .3); };
for (let s = 0; s < 6; s += .05) assert.ok(!wall(s, 0, .1), 'street side at ' + s); for (let s = 0; s > -5; s -= .05) assert.ok(!wall(s, 0, 7.7), 'bridge side at ' + s);
for (const t of [-1.45, 1.45]) assert.ok(wall(0, t, 4)); assert.ok(wall(1.4, 0, 7.7) && wall(-1.4, 0, .1), 'no door on the far side');

// the whole ride with the solids of the game
const collider = { solids: createSolids() }, scene = new THREE.Scene(), base = 141.9, floor = toW(0, 0);
const st = { pos: new THREE.Vector3(floor[0], base + .1, floor[1]), mode: 'walk' }, g = { scene, st, streamer: { collider }, heightAt: () => base, surfaceAt: (x, z, y) => y > base + 7.7 ? base + 7.7 : base + .1 }; globalThis.__game = g;
const said = [], K = { THREE, g, closed: false, coll: () => collider, get p() { return st.pos; }, onFoot: () => true, dark: () => 0, cue: n => said.push(n), toast: t => said.push(t), add: m => (scene.add(m), m), prompt: (o, q) => { const d = Math.hypot(q.x - st.pos.x, q.z - st.pos.z); if (d < q.r && (!q.ok || q.ok())) o.push(q); } };
const lift = await create(K), near = () => { const o = []; lift.near(st.pos.x, st.pos.z, o); return o; };
assert.ok(lift.test.mesh.geometry.index.count / 3 < 700);
for (const [label, y] of [['승강기 타고 보행교로 올라가기', 7.7], ['승강기 타고 내려가기', .1]]) {
  const o = near(); assert.equal(o.length, 1); assert.equal(o[0].label, label); o[0].run(); for (let i = 0; i < 300; i++) lift.tick(.05); assert.ok(Math.abs(st.pos.y - base - y) < .02, 'rides along to ' + st.pos.y);
}
{ const [x, z] = toW(-2.6, 0); st.pos.set(x, base + 7.7, z); const o = near(); assert.equal(o[0]?.label, '승강기 부르기'); o[0].run(); for (let i = 0; i < 300; i++) lift.tick(.05); assert.equal(lift.test.M.at, 1); assert.equal(near().length, 0); }
lift.dispose(); assert.equal(collider.solids.list.length, 0);
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const k of ['승강기 부르기', '승강기 타고 내려가기', '승강기 타고 보행교로 올라가기', '승강기가 오고 있어요']) assert.ok(en[k], k);
console.log('[PASS] Yeongju station lift: shaft and doors fit the model, the car carries a walker both ways, doors shut on the way');

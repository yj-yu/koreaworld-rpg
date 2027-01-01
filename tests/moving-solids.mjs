// 배와 경찰 헬기의 충돌 판정(public/traffic-ext/moving-solids.js): 윤곽이 모형과 맞는지, 옆에서는 막히고 위에서는 갑판에 서는지,
// 움직이는 배가 탄 사람을 싣고 가는지, 슈트 비행이 선체를 뚫지 않는지 본다.
// Run: node tests/moving-solids.mjs
import assert from 'node:assert/strict';
import * as M from '../public/traffic-ext/boat-models.js';
import { fishingCabin, HELM } from '../public/traffic-ext/boat-cabins.js';
import { SHAPES, createSolids, solidsOf } from '../public/traffic-ext/moving-solids.js';
import { ChunkCollider } from '../src/streamer.js';
import { DECK_Y } from '../public/traffic-ext/ferries.js';

const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} vs ${b}`);
const inside = (pts, x, z, pad) => pts.every(([x1, z1], i) => { const [x0, z0] = pts.at(i - 1), ex = x1 - x0, ez = z1 - z0; return ((x - x0) * ez - (z - z0) * ex) / Math.hypot(ex, ez) <= pad; });
// A sloped walkway has a parallel soffit. A solid embankment still has a
// level underside. Check the camera from above and below in both directions.
for (const uphill of [false,true]) for (const thin of [false,true]) {
  const decks=createSolids(), a=uphill ? 2 : 6, b=8-a;
  const surface={low:1.75, top:6, pts:[[-1,0],[1,0],[1,8],[-1,8]], rise:[0,a,8,b]};
  if (thin) surface.thickness=.25;
  const deck=decks.add([surface]);
  decks.move(deck,0,0,0,0,1);
  const p={x:0,y:1,z:4}, ceiling=thin ? 3.75 : 1.75;
  near(decks.top(0,4,8),4,1e-6,'midpoint');
  near(decks.ceil(0,4,1,9),ceiling,1e-6,'clearance below the ramp');
  near(decks.sight(p,0,6,0),(ceiling-1)/6,1e-6,'up to the underside');
  near(decks.sight({x:0,y:7,z:4},0,-6,0),.5,1e-6,'down to the deck');
  near(decks.sight({x:-3,y:3,z:4},6,0,0),thin ? 1 : 1/3,1e-6,'underpass');
  assert.equal(!!decks.push({...p},.3,3,3,{}),!thin);
  assert.ok(decks.push({...p},.3,3.9,3.9,{}));
  decks.remove(deck);
}
for (const name of ['fishingBoat', 'coastalFerry', 'carFerry', 'riverBus', 'riverCruiser']) {
  const G = M[name](name === 'fishingBoat' || name === 'carFerry' ? 0 : 1), P = [], add = p => { for (let i = 0; i < p.length; i += 3) P.push(p.slice(i, i + 3)); }; add(G.p); if (name === 'fishingBoat') add(fishingCabin().p);
  const parts = SHAPES[name], all = parts.flatMap(p => p.pts);
  for (const [k, q] of [[0, 0], [2, 1]]) for (const f of [Math.min, Math.max]) near(f(...all.map(p => p[q])), f(...P.map(p => p[k])), .45, `${name} axis ${k}`);
  // 수면 위 모든 꼭짓점이 어느 층의 윤곽 안(0.75 m 여유)이고, 층마다 그 높이에 실제 면이 있다
  const out = P.filter(([x, y, z]) => y > .1 && !parts.some(p => inside(p.pts, x, z, .75)));
  assert.equal(out.length, 0, `${name}: outside ${out.slice(0, 3).join(' | ')}`);
  for (const p of parts) assert.ok(P.some(([x, y, z]) => Math.abs(y - p.top) < .16 && inside(p.pts, x, z, .3)), `${name}: nothing at ${p.top}`);
}
near(SHAPES.carFerry[0].top, DECK_Y, .01, 'car deck');

// 옆에서 막힌다: 네 방향, 여러 방위. 밀린 자리는 다시 밀리지 않는다
const S = createSolids(), out = {};
for (const [name, parts] of Object.entries(SHAPES)) for (const yaw of [0, .7, 2.4, -1.9]) {
  const b = S.add(parts); S.move(b, 100, 0, -50, Math.sin(yaw), Math.cos(yaw));
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, p = { x: 100, z: -50 }; let hit = null, y = name === 'helicopter' ? 1.5 : .4;
    p.x += Math.sin(a) * 60; p.z += Math.cos(a) * 60;
    for (let i = 0; i < 600 && !hit; i++) { p.x -= Math.sin(a) * .1; p.z -= Math.cos(a) * .1; hit = S.push(p, .35, y, y, out); }
    assert.ok(hit, `${name} stops an approach`); near(Math.hypot(hit.nx, hit.nz), 1, 1e-9, 'normal');
    const q = { ...p }; S.push(q, .35, y, y, out); near(q.x, p.x, 1e-6, 'settled'); near(q.z, p.z, 1e-6, 'settled');
  }
  const p = { x: 100, z: -50 }, top = Math.max(...parts.map(q => q.top));
  assert.equal(S.push(p, .35, top + .1, top + .1, out), null, 'free above');
  if (name !== 'helicopter') { const d = S.top(100, -50, Infinity); assert.ok(d > 0 && S.push(p, .35, d - .5, d + 1, out) === null, 'a descent lands instead of being pushed off'); }
  S.remove(b);
}
// 충돌기에 붙는다: 바닥 높이, 밀기, 슈트 비행
const coll = new ChunkCollider(); globalThis.__game = { streamer: { collider: coll } };
const solids = solidsOf(); assert.equal(coll.solids, solids); assert.equal(solidsOf(), solids);
const ferry = solids.add(SHAPES.coastalFerry); solids.move(ferry, 0, 0, 0, 0, 1);
assert.equal(coll.surfaceAt(0, 0, 9, 1.6), 10.51 <= 10.6 && inside(SHAPES.coastalFerry[3].pts, 0, 0, 0) ? 10.51 : 8.33);
{
  const q = { x: 0, y: 2, z: 60 }, v = { x: 0, y: 0, z: -270 }, t = { x: 0, y: 2, z: 60 - 27 * 2 };
  assert.ok(coll.slideFlight(q, t, v, .2)); assert.ok(t.z > 22, 'the suit stops at the bow: ' + t.z); near(v.z, 0, 1e-6, 'speed into the hull');
}
// 갑판에 선 사람과 세워 둔 헬기를 싣고 간다. 크게 옮겨지면(다시 그리기) 두고 간다
const st = globalThis.__game.st = { mode: 'walk', yaw: 0, camYaw: 0, pos: { x: 1, y: 5.83, z: -18 }, car: { yaw: 0, pos: { x: 500, y: 0, z: 0 } } };
for (let i = 1; i <= 100; i++) { const a = i * .01; solids.move(ferry, i * .14, .05, 0, Math.sin(a), Math.cos(a)); }
{ const a = 1; near(st.pos.x, 14 + 1 * Math.cos(a) - 18 * Math.sin(a), 1e-6, 'carried x'); near(st.pos.z, -1 * Math.sin(a) - 18 * Math.cos(a), 1e-6, 'carried z'); near(st.pos.y, 5.88, 1e-9, 'carried y'); near(st.yaw, 1, 1e-9, 'turned'); near(st.car.pos.x, 500, 0, 'the car ashore stays'); }
const keep = { ...st.pos }; solids.move(ferry, 400, 0, 0, 0, 1); assert.deepEqual({ ...st.pos }, keep);
ferry.on = false; assert.equal(coll.surfaceAt(400, 0, 9, 1.6), new ChunkCollider().surfaceAt(400, 0, 9, 1.6));
{ // 움직이고 흔들리는 배 안의 방: 벽, 문, 천장, 경사로, 카메라, E 키 자리
  const box = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ...o }), IN = { in: true };
  const room = [box(-3, 3, -8, 8, -9, 1), box(-1.5, -1.42, -2, 2, 1, 3.2, IN), box(1.42, 1.5, -2, 2, 1, 3.2, IN), box(-1.5, 1.5, 1.92, 2, 1, 3.2, IN), box(-1.5, -.35, -2, -1.92, 1, 3.2, IN), box(.35, 1.5, -2, -1.92, 1, 3.2, IN),
    box(-1.6, 1.6, -2.1, 2.1, 3.2, 3.3), box(-3, -2, -7, -3, 1, 3, { rise: [-7, 3, -3, 1] }), box(2.9, 3, -8, 8, 1, 1.6, { see: true })];
  const c2 = new ChunkCollider(); globalThis.__game = { streamer: { collider: c2 }, camera: { position: { x: 0, y: 9, z: 0 } } };
  const S = solidsOf(), b = S.add(room), st = globalThis.__game.st = { mode: 'walk', yaw: 0, camYaw: 0, pos: { x: 1000, y: 1, z: 0 } }, P = st.pos, q = {};
  // 배는 초속 6 m로 돌며 나아가고 앞뒤, 옆으로 흔들린다. 그 위를 아무 데로나 뛰어다녀도 방 밖으로 새지 않는다
  let t = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, local = () => { const dx = P.x - b.x, dz = P.z - b.z; return [dx * b.fz - dz * b.fx, dx * b.fx + dz * b.fz]; };
  const sail = dt => { t += dt; const y = t * .2; S.move(b, 1000 + t * 6 * Math.sin(.4), Math.sin(t) * .1, t * 6 * Math.cos(.4), Math.sin(y), Math.cos(y), Math.sin(t * .8) * .06, Math.sin(t * 1.3) * .05); };
  sail(0); S.place(b, [0, 1, 0], P);
  const walk = (dir, v, dt = 1 / 30) => { P.x += Math.sin(dir) * v * dt; P.z += Math.cos(dir) * v * dt; c2.push(P, .35, P.y + .5); P.y = c2.surfaceAt(P.x, P.z, P.y, 1.2); };
  let dir = 0;
  for (let i = 0; i < 6000; i++) { if (i % 20 === 0) dir = rnd() * 6.283; const [s0, a0] = local(); if (a0 < -1.5) dir = Math.atan2(b.fx, b.fz); walk(dir, 5); sail(1 / 30); const [s, a] = local(); assert.ok(Math.abs(s) < 1.42 && Math.abs(a) < 2.3, `kept in the room ${s} ${a} from ${s0} ${a0}`); near(P.y, S.place(b, [s, 1, a], q).y, 1e-6, 'feet on the deck'); }
  // 문(폭 0.7 m)으로 나간다. 난간은 걷는 사람을 막는다
  S.place(b, [0, 1, 0], P); for (let i = 0; i < 90; i++) { walk(Math.atan2(-b.fx, -b.fz), 1.4); sail(1 / 30); } assert.ok(local()[1] < -3, 'out through the door ' + local());
  for (let i = 0; i < 150; i++) { walk(Math.atan2(b.fz, -b.fx), 1.4); sail(1 / 30); } assert.ok(local()[0] > 2 && local()[0] < 2.9, 'stopped by the bulwark ' + local());
  // 경사로를 오른다
  S.place(b, [-2.5, 1, -2.6], P); for (let i = 0; i < 90; i++) { walk(Math.atan2(-b.fx, -b.fz), 1.4); sail(1 / 30); } { const [s, a] = local(); near(P.y, S.place(b, [s, 3 - (a + 7) / 2, a], q).y, 1e-6, 'on the ramp'); assert.ok(a < -6); }
  assert.equal(S.under(P), b); assert.equal(S.under({ x: 0, y: 1, z: 0 }), null);
  // 천장과 카메라. 카메라는 난간 너머로는 물러난다
  S.move(b, 0, 0, 0, 0, 1); near(c2.roadCeilAt(0, 0, 1, 3.5), 3.2, 1e-9, 'ceiling'); assert.equal(c2.roadCeilAt(0, 0, 1, 3), Infinity); assert.equal(c2.roadCeilAt(0, 5, 1, 9), Infinity);
  const e = { x: 0, y: 2.6, z: 0 }; near(S.sight(e, 0, 0, 8), 1.92 / 8, 1e-9, 'front wall'); near(S.sight(e, 0, 6, 0), .1, 1e-9, 'roof'); assert.equal(S.sight(e, 0, 0, -1.8), 1); assert.equal(S.sight({ x: 2.4, y: 1.4, z: 5 }, 9, 0, 0), 1, 'over the bulwark'); assert.ok(S.sight({ x: 0, y: 2, z: 14 }, 0, -1.4, -8) < .8, 'the hull');
  // 다른 배가 카메라를 옮긴 뒤 움직이면 카메라도 함께 간다
  P.x = 0; P.y = 1; P.z = 0; const cam = globalThis.__game.camera.position; cam.x = 0; cam.y = 9; cam.z = 5; S.move(b, 1, .1, 2, 0, 1); near(cam.x, 1, 1e-9, 'camera x'); near(cam.y, 9.1, 1e-9, 'camera y'); near(cam.z, 7, 1e-9, 'camera z');
}
{ // 어선: 키 옆에서 문으로 나가 옆 갑판을 지나 뱃머리까지, 다시 조타실로 걸어서 다닌다. 뛰지 않으면 물에 빠지지 않는다
  const c3 = new ChunkCollider(); globalThis.__game = { streamer: { collider: c3 } }; const S = solidsOf(), b = S.add(SHAPES.fishingBoat), P = { x: 0, y: 0, z: 0 }; S.move(b, 0, 0, 0, 0, 1); S.place(b, HELM.stand, P);
  const go = (x, z, v = 1.4) => { for (let i = 0; i < 400; i++) { const d = Math.hypot(x - P.x, z - P.z); if (d < .12) return; const k = Math.min(d, v / 30) / d; P.x += (x - P.x) * k; P.z += (z - P.z) * k; c3.push(P, .35, P.y + .5); P.y = c3.surfaceAt(P.x, P.z, P.y, 1.2); } assert.fail(`stuck at ${P.x.toFixed(2)} ${P.y.toFixed(2)} ${P.z.toFixed(2)} on the way to ${x} ${z}`); };
  assert.ok(Math.abs(P.y - .82) < .01); near(c3.roadCeilAt(P.x, P.z, P.y, P.y + 3), 3, .01, 'wheelhouse roof'); { const e = { x: .04, y: 2.3, z: -2.6 }; near(S.sight(e, 0, 2, -8), 1.25 / 8, 1e-6, 'the camera stays in the room behind an open door'); assert.equal(S.sight({ ...e, z: -4.2 }, 0, 2, -8), 1, 'and swings free under the awning'); }
  const route = [[.04, -2.6], [.04, -4.2], [-1.4, -4.1], [-1.4, -.75], [0, -.7], [0, 1.9], [.6, 2.6], [0, 3.6]];
  for (const q of route) go(...q); assert.ok(P.y > 1.3, 'on the foredeck ' + P.y); for (const q of [...route].reverse()) go(...q); go(HELM.stand[0], HELM.stand[2]); assert.ok(Math.abs(P.y - .82) < .01, 'back in the wheelhouse');
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0, a = 0; i < 40000; i++) { if (i % 15 === 0) a = rnd() * 6.283; const v = 5 / 30; P.x += Math.sin(a) * v; P.z += Math.cos(a) * v; c3.push(P, .35, P.y + .5); P.y = Math.max(0, c3.surfaceAt(P.x, P.z, P.y, 1.2)); assert.ok(P.y > .8 && P.y < 2.1, `aboard ${P.x} ${P.y} ${P.z}`); }
}
console.log('moving solids: outlines, push, decks, carry and flight OK');

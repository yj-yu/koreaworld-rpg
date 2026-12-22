// 배와 경찰 헬기의 충돌 판정(public/traffic-ext/moving-solids.js): 윤곽이 모형과 맞는지, 옆에서는 막히고 위에서는 갑판에 서는지,
// 움직이는 배가 탄 사람을 싣고 가는지, 슈트 비행이 선체를 뚫지 않는지 본다.
// Run: node tests/moving-solids.mjs
import assert from 'node:assert/strict';
import * as M from '../public/traffic-ext/boat-models.js';
import { SHAPES, createSolids, solidsOf } from '../public/traffic-ext/moving-solids.js';
import { ChunkCollider } from '../src/streamer.js';
import { DECK_Y } from '../public/traffic-ext/ferries.js';

const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} vs ${b}`);
const inside = (pts, x, z, pad) => pts.every(([x1, z1], i) => { const [x0, z0] = pts.at(i - 1), ex = x1 - x0, ez = z1 - z0; return ((x - x0) * ez - (z - z0) * ex) / Math.hypot(ex, ez) <= pad; });
for (const name of ['fishingBoat', 'coastalFerry', 'carFerry', 'riverBus', 'riverCruiser']) {
  const G = M[name](1), P = []; for (let i = 0; i < G.p.length; i += 3) P.push(G.p.slice(i, i + 3));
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
console.log('moving solids: outlines, push, decks, carry and flight OK');

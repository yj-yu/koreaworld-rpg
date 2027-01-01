// 사이렌이 울리면 보통 차가 깜빡이를 켜고 비켜 주는지 본다 (public/traffic-ext/make-way.js). node tests/make-way.mjs
// 1부: 만든 상황. 2부는 실제 서울대입구 도로에서 신호 앞에 꽉 찬 줄을 만들고 사이렌을 보낸다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createMakeWay } from '../public/traffic-ext/make-way.js';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { laneCount, laneOffset } from '../src/traffic/lanes.js';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

{ // 동쪽(+x)으로 뻗은 편도 2차로 길. lo가 +면 오른쪽(+z)
  const HALF = 6.6, road = o => ({ id: 1, L: 300, u: 1, v: 2, sep: 1, ow: 0, c: 3, w: 14, el: -1, ea: 0, dx0: 1, dz0: 0, dx1: 1, dz1: 0, ...o }), things = [];
  const M = createMakeWay({ laneMin: (e, w) => (e.sep ? 0 : -HALF) + w / 2 + .3, laneRight: () => HALF, light: () => [288, 0], obs: (x, z, r, f) => { for (const a of things) f({ kind: 0, ref: a, x: a.motion[4], z: a.motion[6], y: 0 }); } });
  const car = (e, s, lo, v = 0, dir = 1, more) => { const m = new Float64Array(14); m[0] = s; m[1] = v; m[4] = dir > 0 ? s : e.L - s; m[6] = lo * dir; m[7] = dir; return { motion: m, edge: e, lo, lane: lo > 3.3 ? 1 : 0, len: 4.6, wid: 1.9, slot: 3, bx: -1, ...more }; };
  const hear = (a, n, sirs, T = 2) => { let w; for (let t = 0; t < T; t += .1) w = M.of(a, a.edge, n, sirs, a.motion[1], .1); return w; };
  const two = road(), amb = car(two, 50, 3.3, 15, 1, { sr: true });
  let a = car(two, 80, 1.65), b = car(two, 80, 4.95);
  assert.equal(M.of(a, two, 2, [amb], 0, .1), null, 'a driver needs a moment');
  let w = hear(a, 2, [amb]); assert.equal(w.side, -1, 'the inner lane goes left'); assert.equal(w.sig, 1, 'with the left indicator'); assert.ok(w.cap <= 5, 'slowly');
  assert.ok(M.place(a, two, 1.65, 2) < 1.4); w = hear(b, 2, [amb]); assert.equal(w.side, 1, 'the outer lane goes right'); assert.equal(w.sig, 2); assert.ok(M.place(b, two, 4.95, 2) > 5.2);
  assert.equal(M.sig(a, .1), 0); assert.equal(M.of(a, two, 2, [], 0, .1), null); assert.equal(M.sig(a, .1), 2, 'and signals the other way when it returns');
  a = car(two, 120, 1.65, 10); w = hear(a, 2, [amb]); assert.equal(w.want, 1, 'a moving car changes to the outer lane while the siren is far'); assert.equal(w.side, 0);
  a = car(two, 40, 1.65); assert.equal(hear(a, 2, [amb]), null, 'behind the siren nobody moves'); a = car(two, 200, 1.65); assert.equal(hear(a, 2, [amb]), null, 'nor far away');
  a = car(two, 80, 1.65); assert.equal(hear(a, 2, [{ ...amb, quiet: true }]), null, 'nor for one without siren'); assert.equal(hear(a, 2, [{ ...amb, wild: true }]), null);
  assert.equal(hear(a, 2, [{ ...amb, sr: false, pursuit: true }]).side, -1, 'a patrol car in a chase counts too');
  a = car(road({ id: 2 }), 200, 1.65, 0, -1); assert.equal(hear(a, 2, [amb]), null, 'the other side of a divided road drives on');
  const lane = road({ sep: 0 }), s2 = car(lane, 50, 1.6, 12, 1, { sr: true }); b = car(lane, 80, 1.6); w = hear(b, 1, [s2]); assert.equal(w.side, 1); assert.ok(M.place(b, lane, 1.6, 1) > 5, 'one lane each way: to the kerb');
  b = car(road({ id: 2, sep: 0 }), 200, 1.6, 0, -1); w = hear(b, 1, [s2]); assert.equal(w?.side, 1, 'and so does oncoming traffic');
  const parked = car(lane, 80, 5.3); things.push(parked); b = car(lane, 80, 1.6); hear(b, 1, [s2]); assert.ok(M.place(b, lane, 1.6, 1) < 5.3 - 1.9 - .25, 'not into a parked car'); things.length = 0;
  const E = road({ id: 5, el: 7, v: 9, sr: 12 }), X = road({ id: 6, el: 7, v: 9, sr: 12, ea: 1, dx1: 0, dz1: 1, dx0: 0, dz0: 1 }); const go = car(E, 260, 3, 15, 1, { sr: true }), wait = car(X, 270, 3, 8);
  assert.ok(M.cross(wait, X, 14, [go], .1) < 10, 'cross traffic waits before the junction'); assert.equal(M.cross(car(E, 270, 3, 8), E, 14, [go], .1), 14, 'the same approach goes on'); assert.equal(M.cross(car(X, 270, 3, 8, 1, { bx: 7 }), X, 14, [go], .1), 14, 'who is inside leaves');
  { // 플레이어가 모는 구급차
    const st = { mode: 'drive', car: { pos: { x: 50, y: 0, z: 3.3 }, yaw: -Math.PI / 2, speed: 15 } }, L = []; globalThis.__game = { fleet: { sirenOn: false } };
    M.mine(st, L, .1); assert.equal(L.length, 0); __game.fleet.sirenOn = true; M.mine(st, L, .1); assert.equal(L.length, 1, 'the player with the siren on');
    assert.equal(hear(car(two, 80, 1.65), 2, L).side, -1); assert.equal(hear(car(two, 80, 4.95), 2, L).side, 1); st.car.pos.x = 260; M.mine(st, L, .1); const c = car(X, 270, 3, 8); c.motion[7] = 0; c.motion[8] = 1; assert.ok(M.cross(c, X, 14, L, .1) < 10);
    st.car.speed = 0; for (let k = 0; k < 160; k++) { L.length = 0; M.mine(st, L, .1); } assert.equal(L.length, 0, 'parked at the scene'); delete globalThis.__game;
  }
  for (let k = 0; k < 130; k++) M.cross(wait, X, 14, [go], .1); assert.equal(M.cross(wait, X, 14, [go], .1), 14, 'nobody waits for ever');
  console.log('OK make-way 1: lanes, indicators, oncoming, parked car, chase, junction, player');
}

const json = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8')), bin = f => { const b = fs.readFileSync('public/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = json('data/traffic-meta.json'), world = json('data/world-static.json'), base = json('chunks/manifest.json'), tunnels = json('data/tunnel-roads.json');
const extra = ['road-links', 'side-roads', 'turn-links'].map(n => json(`data/${n}.json`));
const manifest = { ...base, mapRoads: base.mapRoads.concat(tunnels, ...extra.map(q => q.roads)), mapOW: base.mapOW + '0'.repeat(tunnels.length) + extra.map(q => q.ow).join('') };
const CELL=20, grid=new Map(), SPOTS = [[-2185, 9373]];
let clock = 0; performance.now = () => clock += .02; // 게임은 실제 시계로 일을 나눠 한다. 시계를 고정해 느린 기계에서도 같은 거리가 나오게 한다
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const chunkOf = await createRealChunkReader(), seen=new Set();
for (const [X,Z] of SPOTS){const tx = Math.floor(X / CHUNK_SIZE), tz = Math.floor(Z / CHUNK_SIZE);
for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if(!seen.has(tx+i+','+(tz+j))&&seen.add(tx+i+','+(tz+j))) for (const r of chunkOf(tx + i, tz + j)?.roads || []) if (!r.bridge && r.c <= 5) for (let k = 1; k < r.pts.length; k++) {
  const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], hw = r.w * .5, sw = r.sidewalkRuns?.length ? 4 : 0, pad = hw + sw;
  for (let gx = Math.floor((Math.min(ax, bx) - pad) / CELL); gx <= Math.floor((Math.max(ax, bx) + pad) / CELL); gx++)
    for (let gz = Math.floor((Math.min(az, bz) - pad) / CELL); gz <= Math.floor((Math.max(az, bz) + pad) / CELL); gz++) { const q = gx * 100003 + gz; if (!grid.has(q)) grid.set(q, []); grid.get(q).push([ax, az, bx, bz, hw, sw]); }
}
}
const kindAt = (x, z) => {
  let walk = 0;
  for (const [ax, az, bx, bz, hw, sw] of grid.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)) || []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d <= hw) return 1;
    if (d <= hw + sw) walk = 2;
  }
  return walk;
};
const files = { 'traffic-pack.fmb': 'models/traffic-pack.fmb', 'seoul-signal.glb': 'models/seoul-signal.glb', 'seoul-signals.bin': 'data/seoul-signals.bin' };

const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [], remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
globalThis.dispatchEvent = () => true;
globalThis.fetch = async u => { const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, ''); return fs.existsSync(p) ? { ok: true, status: 200, arrayBuffer: async () => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) } : { ok: false, status: 404 }; };
try {
  setTrafficMeta(meta); setFleetSpecs(world.fleetSpecs);
  await loadTrafficPack('models/traffic-pack.fmb');
  globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' }, manifest };
  const st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  const coll = { hasRoad: () => true, roadAt: (x, z) => kindAt(x, z) ? 0 : -Infinity, sidewalkAt: (x, z) => kindAt(x, z) === 2 ? .16 : -Infinity, kindAt, push: () => null };
  const traffic = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: world.busLines });
  await traffic.readySignals;

  const npc = { active: [], crowd: [] }, T = traffic, tick = ms => new Promise(r => setTimeout(r, ms)), run = n => { for (let i = 0; i < n; i++, clock += 1000 / 30) T.update(1 / 30, st.pos, null, npc); };
  const obb = (a, b) => { const p = a.motion, q = b.motion, dx = q[4] - p[4], dz = q[6] - p[6], c = Math.abs(p[7] * q[7] + p[8] * q[8]), s = Math.abs(p[7] * q[8] - p[8] * q[7]);
    const f = (m, A, B) => Math.min((A.len + c * B.len + s * B.wid) / 2 - Math.abs(dx * m[7] + dz * m[8]), (A.wid + c * B.wid + s * B.len) / 2 - Math.abs(dx * m[8] - dz * m[7])); return Math.min(f(p, a, b), f(q, b, a)); };
  const [X, Z] = SPOTS[0], at = (e, s) => { const o = [s, 0, 0, 0]; sampleEdgeAt(e, o, o); return o; }; let queues = 0, cars = 0, aside = 0;
  for (const kind of ['ambulance', 'firetruck', 'tow']) {
    st.pos.set(X + 14, 0, Z + 14); T.onTeleport(st.pos); run(300);
    for (let k = 0; k < 200 && !T.dispatch?.bases('fire').length; k++) { await tick(20); run(1); }
    const D = T.dispatch, Q = []; let r = null; for (let k = 0; k < 60 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: 6, min: 4 }); await tick(2); run(15); }
    assert.ok(r, `${kind}: ${D.why}`); const a = r.ag, m = a.motion; let e = null, t = 0, hit = 0, near = 0, lit = 0, shifted = 0;
    for (let k = 0; r.state === 'drive' && k < 30 * 200 && (!e || a.edge === e); k++) {
      run(1); if (r.away || !a.edge) { if (k % 30 === 0) await tick(1); continue; }
      if (!e && !a.yard && !a.cv && m[1] > 5 && a.edge.el >= 0 && a.edge.L - m[0] > 65 + m[1] ** 2 / 9 && m[0] > 5 && !a.edge.ys && r.plan?.e !== a.edge) { // 정지선 앞 45 m를 모든 차로에 꽉 채운다 (그 길에 서는 차는 지나갈 일이 없다)
        e = a.edge; const gone = b => { b.active = false; b.edge = null; }, far = b => Math.hypot(b.motion[4] - m[4], b.motion[6] - m[6]), sr = e.sr || 12;
        for (const b of T.agents) if (b !== a && b.active && !b.em && b.edge === e && b.motion[0] > m[0] - 2) gone(b);
        for (let l = 0; l < laneCount(e); l++) for (let s = e.L - sr - 3 - l * .7; s > e.L - sr - 45 && s > m[0] + 14 + m[1] ** 2 / 9;) {
          const b = T.agents.filter(b => b !== a && b.active && b.edge && !b.em && !b.sr && !b.isBus && !b.hl && b.len < 7 && !Q.includes(b)).sort((x, y) => far(y) - far(x))[0]; if (!b) break;
          s -= b.len / 2; const q = b.motion, o = laneOffset(e, l, b.wid, s), p = at(e, s); b.edge = b._le = e; b.lane = b.l0 = l; b.cv = b.hl = b.nf = b.nx = b.shiftE = b.mw = null; b.turn = 0; b.lo = b.at0 = o; b.bx = -1;
          q[0] = s; q[1] = q[2] = 0; q[4] = p[0] - p[3] * o; q[5] = m[5]; q[6] = p[1] + p[2] * o; q[7] = p[2]; q[8] = p[3]; q[9] = Math.atan2(p[2], p[3]); Q.push(b); s -= b.len / 2 + 1.8;
        }
        continue;
      }
      if (!e) continue; t += 1 / 30;
      for (const b of Q) { if (!b.active || b.edge !== e) continue; const d = b.motion[0] - m[0]; if (d > 4 && d < 25 && t > 3) { near++; if (b.sig) lit++; } if (Math.abs(b.lo - b.at0) > .5) b.moved = true; if (Math.hypot(b.motion[4] - m[4], b.motion[6] - m[6]) < 12 && obb(a, b) > .12) hit++; }
    }
    if (!e) { r.cancel(); run(5); continue; } queues++; shifted = Q.filter(b => b.moved).length;
    assert.notEqual(a.edge, e, `${kind}: stands in the queue`); assert.ok(t < 45, `${kind}: ${t.toFixed(0)} s through the queue`); assert.ok(hit < 4, `${kind}: touches the queue`);
    assert.ok(lit > near * .85, `${kind}: ${lit} of ${near} show an indicator`); const free = Q.filter(b => b.l0 < laneCount(e) - 1); cars += free.length; aside += free.filter(b => b.moved).length; // 맨 바깥 차로는 이미 가장자리라 거의 움직일 자리가 없다
    console.log(`[PASS] 2. ${kind}: ${Q.length} cars in ${laneCount(e)} lanes, through in ${t.toFixed(0)} s, ${shifted} moved aside, indicators ${Math.round(lit / Math.max(1, near) * 100)} %`);
    for (const b of Q) { delete b.moved; delete b.l0; } r.cancel(); run(5);
  }
  assert.ok(queues > 0, 'no queue was met');
  assert.ok(aside > cars * .6, `only ${aside} of ${cars} inner cars in ${queues} queues moved aside`); // 한 줄만 보면 우연히 적을 때가 있어 합쳐서 본다
} catch (e) { console.error(e); process.exit(1); }
process.exit(0);

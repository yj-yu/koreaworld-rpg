// 급한 차의 운전(public/traffic-ext/rush.js): 신호와 차선을 따르지 않고 빈 곳으로 빠져나가되 부딪히지 않는다. node tests/emergency-rush.mjs
//  1. 서 있는 차들 옆의 빈 자리를 고르고, 막힌 쪽과 옆에 나란한 차 쪽으로는 가지 않고, 앞이 막히면 그 앞에 선다
//  2. 실제 서울대입구 길과 교통에서 구급차와 견인차를 부른다: 사이렌을 켜고, 빨간불을 지나고, 빨리 도착하고, 다른 차와 겹치지 않는다
import assert from 'node:assert/strict';
import { createRush, topSpeed, passing } from '../public/traffic-ext/rush.js';
import { KINDS } from '../public/traffic-ext/dispatch.js';
import fs from 'node:fs';
import * as THREE from 'three';
import { createTrafficManager, setFleetSpecs } from '../src/traffic/index.js';
import { signalPhaseState } from '../src/traffic/signals.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { CHUNK_SIZE } from '../src/chunk-format.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

{ // 1
  const e = { u: 1, v: 2, L: 300, w: 14, c: 2, ow: 1, dx0: 1, dz0: 0, dx1: 1, dz1: 0 }, OB = 10, cells = new Map(), put = a => { const k = Math.floor(a.motion[4] / OB) + ',' + Math.floor(a.motion[6] / OB); if (!cells.has(k)) cells.set(k, []); cells.get(k).push({ x: a.motion[4], y: 0, z: a.motion[6], r: 0, kind: 0, ref: a }); };
  const car = (x, z, v = 0) => { const m = new Float64Array(16); m[0] = m[4] = x; m[6] = z; m[7] = 1; m[1] = v; return { motion: m, len: 4.7, wid: 1.85, lo: z, edge: e, active: true, slot: 1, order: 1 }; };
  const R = createRush({ sample: (_, i, o) => { o[0] = i[0]; o[1] = 0; o[2] = 1; o[3] = 0; }, laneMin: (_, w) => -7 + w / 2 + .3, laneRight: () => 7, obAt: (x, z) => cells.get(x + ',' + z), OB, st: {}, agents: [] });
  const van = (z = 0, v = 15) => Object.assign(car(50, z, v), { len: 5.3, wid: 1.9, slot: 0, order: 0 }), set = (...L) => { cells.clear(); L.forEach(put); };
  set(); let a = van(); assert.ok(Math.abs(R.steer(a, e, .03, 0, false)) < .5, 'an empty road: straight on'); assert.equal(R.ahead(a, 25), 25);
  set(car(80, 0), car(80, -3.4)); a = van(); let lo = R.steer(a, e, .03, 0, false); assert.ok(lo > 2.1, 'round the queue on its free side: ' + lo); assert.ok(a.rh.cap > 8);
  set(car(80, 0), car(80, 3.4), car(80, 6)); a = van(); lo = R.steer(a, e, .03, 0, false); assert.ok(lo < -2.1, 'or on the other: ' + lo);
  set(car(80, 0), car(51, 3)); a = van(); lo = R.steer(a, e, .03, 0, false); assert.ok(lo < .9, 'never into the car beside it: ' + lo);
  { const lead = car(80, 0, 8); set(lead); a = van(); a.leader = lead; R.steer(a, e, .03, 0, false); const c = a.rh.cap; a = van(); R.steer(a, e, .03, 0, false); assert.ok(Math.abs(a.rh.lo) > 1.5 && a.rh.cap > c, 'passes a slow car but not the one that leads it'); }
  { // 옆에서 함께 달리는 차 쪽으로 끼어들지 않는다 (예전에는 이미 다 옮겨 간 것으로 셈해 그 차를 뚫고 갔다)
    set(car(52, 3.2, 7), car(120, 0, 0)); a = van(0, 7); lo = R.steer(a, e, .03, 5.6, true); assert.ok(lo < 1.2, 'not through the moving car beside it: ' + lo);
    const b = car(54.6, 1.2); set(b); a = van(0, 1); a.rh = { lo: 0, cap: 9, on: 1 }; a.rhX = 3; assert.ok(R.ahead(a, 25) < .3, 'never squeezes through a car that stands in its way');
    const w = van(0, 0), cross = car(50, -9, 7); w.ru = true; cross.motion[7] = 0; cross.motion[8] = 1; cross.edge = { ...e, dx0: 0, dz0: 1 };
    const Q = createRush({ sample: (_, i, o) => { o[0] = 50; o[1] = i[0]; o[2] = 0; o[3] = 1; }, laneMin: () => -5, laneRight: () => 7, obAt: () => null, OB, st: {}, agents: [] }); cross.motion[0] = -9; cross.lo = 0;
    assert.ok(Q.mind(cross, 14, [w]) < 9, 'a crossing car brakes for it'); w.motion[4] = 70; assert.equal(Q.mind(cross, 14, [w]), 14, 'but not when it is out of the way');
    const near = car(50, 2.6, 5); w.motion[4] = 50; assert.ok(R.hold(near, -.5, [w]) > 2.0, 'nor does the car beside it move over into it'); assert.equal(R.hold(near, 5, [w]), 5);
    // 나란히 달리다 방향을 바꿔도 횡속도는 한동안 남는다. 20 Hz에서
    // 초속 3 m로 15 cm 더 밀리면 남은 10.5 cm를 넘어 옆차와 겹친다.
    for (const dir of [-1, 1]) {
      const peer = Object.assign(car(49, dir * 1.98, 31), { ru: true });
      const vanA = Object.assign(van(0, 31), { ru: true, lv: dir * 3 });
      set(peer);
      const away = -dir * 3;
      assert.equal(R.steer(vanA, e, .05, away, true), vanA.lo, 'stop drifting into the other responder');
      vanA.lv = 0;
      assert.equal(R.steer(vanA, e, .05, away, true), away, 'steer away as soon as the drift stops');
      peer.motion[5] = 7;
      vanA.lv = dir * 3;
      assert.equal(R.steer(vanA, e, .05, away, true), away, 'no lateral hold for a responder on a bridge');
    }
  }
  { // 도착한 차는 뒤차보다 출동 순서가 늦어도 더는 비켜 줄 수 없다.
    const parked = Object.assign(car(55.8, 0), { ru: true, em: { state: 'there' } });
    const behind = Object.assign(van(0, 0), { ru: true, em: { left: 20 } });
    set(parked);
    assert.equal(R.ahead(behind, 10), 0, 'a parked emergency vehicle is an obstacle');
    parked.em.state = 'drive';
    assert.ok(R.ahead(behind, 10) > 0, 'two responding vehicles can still yield in order');
  }
  { // 빨간불: 지나갈 때 상자에 있을 차가 없으면 줄이지 않는다
    const side = car(150, -30, 10), Q = createRush({ sample() {}, laneMin: () => 0, laneRight: () => 7, obAt: () => null, OB, st: {}, agents: [side] }), L = [150, 0, 0, 0, 0, 0, 0, 12]; side.motion[7] = 0; side.motion[8] = 1;
    a = van(0, 30); assert.ok(Q.red(a, L, 88) < 40, 'slows for a car that would meet it in the box'); side.motion[6] = 40; assert.ok(Q.red(a, L, 88) > 40, 'not for one that has left it'); side.motion[6] = -30; side.motion[1] = 0; assert.ok(Q.red(a, L, 88) > 40, 'nor for one that waits');
  }
  { // 길을 가로지르는 우회 차량을 앞차로 보고 따라가면 뒤 모서리와 부딪힌다.
    const crossing = car(52.55, -1.98, 2.38);
    crossing.motion[7] = Math.cos(.51);
    crossing.motion[8] = Math.sin(.51);
    crossing.yard = { path: [{ d: 1 }, { d: 1 }], i: 0 };
    set(crossing);
    assert.equal(R.ahead(car(50, 0, 1.24), 10), 0, 'yield to a responder turning across our path');
    const lead = car(58, 0, 1.8);
    set(lead);
    for (const type of ['path', 'P']) {
      lead.yard = { [type]: [{ d: 1 }, { d: -1 }], i: 0 };
      assert.equal(R.ahead(car(50, 0, 2), 10), 0, 'a reversing vehicle is coming towards us');
      lead.yard[type][1].d = 1;
      assert.ok(R.ahead(car(50, 0, 2), 10) > 0, 'continue once it pulls away');
    }
  }
  const wall = [-5.5, -2.8, 0, 2.8, 5.5].map(z => car(75, z)); set(...wall); a = van(); R.steer(a, e, .03, 0, false); const v = R.ahead(a, 25); assert.ok(v < 18, 'brakes for a full road: ' + v);
  a = van(0, 0); a.motion[0] = a.motion[4] = 66; R.steer(a, e, .03, 0, false); assert.ok(R.ahead(a, 25) < .3, 'and stands before it'); assert.equal(a._who, 0);
  assert.ok(topSpeed(18, 2, 5) > topSpeed(10, 3, 5) && topSpeed(10, 3, 5) > topSpeed(5, 5, 5)); assert.ok(topSpeed(18, 2, 5) * 3.6 > 115 && topSpeed(18, 2, 8.6) * 3.6 > 90, 'full speed on a big road'); assert.equal(passing(0), 0); assert.ok(passing(1) > passing(.3));
  for (const k of ['ambulance', 'firetruck', 'police', 'tow']) assert.ok(KINDS[k].siren, k + ' answers a call with its siren on'); assert.ok(!KINDS.taxi.siren);
  { // 좁은 길에서 코를 맞댄 보통 차는 뒤로 비켜 준다. 뒤가 막혀 있으면 서 있는다
    const L = [], Q = createRush({ sample: () => {}, laneMin: () => 0, laneRight: () => 6, obAt: () => null, OB, st: {}, agents: L }), him = car(56, 0), me = van(0, 0); me.ru = true; me.rhT = 3; me.motion[7] = -1; me.motion[4] = 63; me.motion[0] = 1; me._wr = him; him._wr = me; him.motion[0] = 30; L.push(him, me);
    const back = () => { const m = him.motion; for (let t = 0; t < 8; t += .05) { const s = m[0]; Q.give(him, .05); m[4] += m[0] - s; } return 30 - m[0]; };
    const far = back(); assert.ok(far > 5 && far < 9, 'it rolls back ' + far); assert.equal(him.motion[1], 0);
    him.motion[0] = 30; him.motion[4] = 56; him.gvW = null; L.push(car(51, 0)); assert.equal(back(), 0, 'not into the car behind it');
  }
  console.log('[PASS] 1. steering');
}
const json = f => JSON.parse(fs.readFileSync('public/' + f, 'utf8')), bin = f => { const b = fs.readFileSync('public/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = json('data/traffic-meta.json'), world = json('data/world-static.json'), base = json('chunks/manifest.json'), tunnels = json('data/tunnel-roads.json');
const extra = ['road-links', 'side-roads', 'turn-links'].map(n => json(`data/${n}.json`));
const manifest = { ...base, mapRoads: base.mapRoads.concat(tunnels, ...extra.map(q => q.roads)), mapOW: base.mapOW + '0'.repeat(tunnels.length) + extra.map(q => q.ow).join('') };
const CELL=20, grid=new Map(), SPOTS = [[-2185, 9373]];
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

  const npc = { active: [], crowd: [] }, T = traffic, tick = ms => new Promise(r => setTimeout(r, ms)), run = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, null, npc); };
  const obb = (a, b) => { const p = a.motion, q = b.motion, dx = q[4] - p[4], dz = q[6] - p[6], c = Math.abs(p[7] * q[7] + p[8] * q[8]), s = Math.abs(p[7] * q[8] - p[8] * q[7]);
    const f = (m, A, B) => Math.min((A.len + c * B.len + s * B.wid) / 2 - Math.abs(dx * m[7] + dz * m[8]), (A.wid + c * B.wid + s * B.len) / 2 - Math.abs(dx * m[8] - dz * m[7])); return Math.min(f(p, a, b), f(q, b, a)); };
  const [X, Z] = SPOTS[0]; let reds = 0; const best = {};
  for (const kind of ['ambulance', 'tow', 'ambulance', 'tow']) { // 두 번씩: 빠르기는 나은 쪽으로 본다(교통은 매번 다르다)
    st.pos.set(X + 14, 0, Z + 14); T.onTeleport(st.pos); run(300);
    for (let k = 0; k < 200 && !T.dispatch?.bases('fire').length; k++) { await tick(20); run(1); }
    const D = T.dispatch, { lights } = T.graph; let r = null, why = '';
    for (let k = 0; k < 60 && !r; k++) { r = D.call({ kind, x: X, z: Z, y: 0, along: 6, min: 4, onEnd: (_, w) => { why = w; } }); await tick(2); run(15); }
    assert.ok(r, `${kind}: ${D.why}`); const a = r.ag, m = a.motion; let t = 0, d0 = 0, hit = 0, top = 0, box = -1;
    for (let n = 0; r.state === 'drive' && n < 30 * 200; n++) {
      run(1); if (r.state !== 'drive') break; if (r.away || a.yard || r.tuck) { if (n % 30 === 0) await tick(1); continue; } // 길가로 붙는 동안(kerb.js)은 사이렌을 끈다
      d0 ||= r.left; t += 1 / 30; top = Math.max(top, m[1]); assert.ok(a.sr && !a.quiet, 'its siren is on');
      if (a.bx >= 0 && a.bx !== box && a.bxE === a.edge && signalPhaseState(lights[a.bx], T.getSignalState().simTime, a.edge.ea, {}).veh > .9) reds++; box = a.bx;
      for (const b of T.agents) if (b !== a && b.active && b.edge && !b.edge.ys && Math.hypot(b.motion[4] - m[4], b.motion[6] - m[6]) < 14 && obb(a, b) > .15) hit++;
    }
    assert.equal(r.state, 'there', `${kind} arrives (${why})`); const kmh = d0 / t * 3.6;
    console.log(`[PASS] 2. ${kind}: ${d0.toFixed(0)} m in ${t.toFixed(0)} s, ${kmh.toFixed(0)} km/h, top ${(top * 3.6).toFixed(0)}`);
    best[kind] = Math.max(best[kind] || 0, kmh); assert.ok(kmh > 12, `${kind}: ${kmh.toFixed(0)} km/h on the way`); assert.ok(top > 14); assert.ok(hit < 15, `${kind}: overlaps another car for ${hit} frames`);
    if (kind === 'tow') { r.haul(); run(60); assert.ok(a.sr && !a.quiet, 'and with a wreck behind it'); } r.cancel(); run(5);
  }
  for (const k in best) assert.ok(best[k] > 40, `${k}: ${best[k].toFixed(0)} km/h at best`);
  console.log('red lights passed', reds);
} catch (e) { console.error(e); process.exit(1); }
process.exit(0);

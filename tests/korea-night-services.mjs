// Regional night services (public/traffic-ext/night-services.js, hooked into src/traffic/index.js; sweepers:
// scripts/patches/sweeper-agents.mjs): garbage compactor trucks on local streets 02:00 to 05:00 with short kerb stops, road sweepers
// on the arterials 04:30 to 07:00 with spinning brushes; none outside the hours. Real Busan tiles and the real traffic manager, offline.
//  1. pure parts: hours, which roads each works, the junction choice, the sweeper agent row;
//  2. 03:00: garbage trucks running on local streets at walking-truck speed, stopping at the kerb with hazard lights every 20 to 40 m,
//     no sweepers; no garbage truck runs into another car;
//  3. 05:30: sweepers on the arterials at 3 m/s in the kerb lane with brushes drawn; garbage trucks done;
//  4. noon: neither, brushes hidden; wiring (Seoul's street-traffic.js night run stands aside in regional cities).
// Run: node tests/korea-night-services.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createNightServices, inHours, works, pickNext, GARBAGE_H, SWEEP_H, GV, SV, GAP, STOP } from '../public/traffic-ext/night-services.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

// 1) pure parts
{
  for (const [h, g, s] of [[1.9, 0, 0], [2, 1, 0], [4.6, 1, 1], [5, 0, 1], [6.9, 0, 1], [7, 0, 0], [12, 0, 0], [26.5, 1, 0]]) { assert.equal(inHours(h, GARBAGE_H), !!g, `garbage at ${h}`); assert.equal(inHours(h, SWEEP_H), !!s, `sweep at ${h}`); }
  assert.ok(works('garbage', 4) && works('garbage', 3) && !works('garbage', 2) && works('sweeper', 1) && works('sweeper', 2) && !works('sweeper', 3) && !works('sweeper', 0));
  const cur = { id: 1, u: 0, v: 1, dx1: 1, dz1: 0 }, E = (c, dx, dz, u = 1, v = 9) => ({ c, dx0: dx, dz0: dz, u, v, L: 50, id: c * 10 + dx });
  const outs = [E(2, 1, 0), E(4, 0, 1), E(3, 0, -1), { ...E(4, -1, 0), v: 0 }];
  assert.equal(pickNext('garbage', cur, outs, 1).c, 4, 'garbage turns into the local street'); assert.equal(pickNext('sweeper', cur, outs, 1).c, 2, 'sweeper keeps to the arterial');
  assert.equal(pickNext('sweeper', cur, [E(4, 1, 0)], 1), null);
  assert.equal(pickNext('garbage', cur, [{ ...E(4, 1, 0), cf: 1 }], 1), null, 'no way into a car-free street');
  // A truck used to enter its first local street at 5 m/s. Check the
  // approach itself, independently of which roads the regional fleet picks.
  const service = createNightServices({ THREE, scene:new THREE.Scene() });
  for (const [kind, c, work, limit] of [['garbage',2,3,GV], ['sweeper',3,2,SV]]) {
    assert.equal(service.entrySpeed(kind, work, 6), limit, 'new service vehicle already on its route');
    assert.equal(service.entrySpeed(kind, work, 1), 1, 'preserve a slower start');
    assert.equal(service.entrySpeed(kind, c, 6), 6, 'transfer road speed stays unchanged');
    const road = { c, L:80 };
    const a = { ns:{kind,gd:30}, len:6, motion:[0,5,0], nf:road, nx:{c:work} };
    const speed = (s, v=12) => service.speed(a,road,s,v,1/30,0);
    assert.equal(speed(0),12);
    assert.ok(speed(65) < 12 && speed(65) > limit);
    assert.equal(speed(77),limit);
    assert.equal(speed(78,1),1, 'keep a stricter obstacle limit');
    assert.equal(a.ns.gd,30, 'do not count the approach as work');
    a.nf = null;
    assert.equal(speed(78),12, 'ignore stale next road');
  }
  service.dispose();
  const TM = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), row = TM.agentSpec.find(r => r[0] === 'sweeper');
  assert.ok(row && row[1] === 'truck_1t' && row[2] === 'pack' && row[3] > 0 && row.length === 8 && TM.freightSpec.sweeper.z === 'sweep', 'sweeper row');
  console.log('[PASS] 1. hours, roads, junction choice, sweeper row');
}

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
// Busan, Seomyeon and the residential streets around it
const LAT = +(process.argv[2] || 35.1565), LON = +(process.argv[3] || 129.0590), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
}
const loaded = new Map();
let cc = 1;
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const a = loaded.get(tx + ',' + tz); if (a) yield* a; } },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
setTrafficMeta(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')));
const ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
await loadTrafficPack('models/traffic-pack.fmb');
// 일요일, 공휴일 새벽 수거 쉼(collectDay)은 실제 요일 따라 바뀌므로 수요일로 고정 (쉬는 날은 tests/garbage-days.mjs)
globalThis.__game = { env: { tod: 'night' }, hour: 3, weekday: 3 };
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const tick = async (n, dt = 1 / 30) => { for (let k = 0; k < n; k++) { T.update(dt, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
await tick(30);


const near = (a, r = 900) => Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) < r;
const kindOn = k => T.agents.filter(a => a.active && !a.off && a.kind === k && near(a));
// Two bodies in each other, from where they really stand and face (separating axes; the same 0.5 m and 0.3 m of tolerance in length and
// width as before). The distance along the road is wrong for a car still on its turning curve: a taxi that had turned in and waited
// 6.6 m behind a garbage truck counted as 3.8 m, a crash. Cars on other roads count too.
const bodiesMeet = (a, b) => {
  const p = a.motion, q = b.motion, dx = q[4] - p[4], dz = q[6] - p[6];
  if (dx * dx + dz * dz > ((a.len + b.len) / 2 + 3) ** 2) return false;
  const half = (v, m, x, z) => Math.abs(m[7] * x + m[8] * z) * (v.len / 2 - 0.25) + Math.abs(m[7] * z - m[8] * x) * (v.wid / 2 - 0.15);
  return [[p[7], p[8]], [-p[8], p[7]], [q[7], q[8]], [-q[8], q[7]]].every(([x, z]) => Math.abs(dx * x + dz * z) < half(a, p, x, z) + half(b, q, x, z));
};
{
  const body = (x, z, h = 0) => ({ len: 6, wid: 2, motion: [0, 0, 0, 0, x, 0, z, Math.cos(h), Math.sin(h)] });
  const at = body(0, 0);
  assert.ok(bodiesMeet(at, body(5, 0)) && bodiesMeet(at, body(3, 2, Math.PI / 2)) && bodiesMeet(at, body(0, 1.6)), 'a rear end, side and scrape crash are seen');
  assert.ok(!bodiesMeet(at, body(6.6, 0)) && !bodiesMeet(at, body(0, 2.5)) && !bodiesMeet(at, body(5, 4.5, Math.PI / 2)), 'cars standing clear are not a crash');
}
// 2) 03:00
{
  await tick(30 * 30);
  const stops = [], over = [], spd = [];
  let onLocal = 0, samples = 0, maxG = 0;
  for (let k = 0; k < 30 * 300; k++) {
    T.update(1 / 30, st.pos, null, null);
    if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
    const G = kindOn('garbage'); maxG = Math.max(maxG, G.length);
    for (const a of G) {
      samples++; if (works('garbage', a.edge.c)) onLocal++;
      if (a.motion[2] > 0 && !a._st) { a._st = 1; stops.push({ dwell: a.motion[2], sig: a.sig, c: a.edge.c }); } else if (a.motion[2] <= 0) a._st = 0;
      if (works('garbage', a.edge.c) && a.motion[1] > 0.1) spd.push(a.motion[1]);
      for (const b of T.agents) if (b !== a && b.active && bodiesMeet(a, b)) over.push([k, b.kind, b.edge === a.edge]);
    }
  }
  const S = T.stats().nightServices;
  console.log(`[info] 03:00, 5 min: ${JSON.stringify(S)}; garbage trucks running ${maxG}, on local streets ${(onLocal / samples * 100).toFixed(0)} % of samples, top speed there ${Math.max(...spd).toFixed(1)} m/s; stops ${stops.length} (${stops.slice(0, 6).map(s => s.dwell.toFixed(0)).join(',')} s); sweepers ${kindOn('sweeper').length}; overlaps ${over.length}`);
  assert.ok(maxG >= 2, 'garbage trucks out');
  assert.ok(onLocal / samples > 0.7, 'mostly on local streets');
  assert.ok(Math.max(...spd) <= GV + 0.05, 'slow on local streets');
  assert.ok(stops.length >= 6 && stops.every(s => s.sig === 3 && s.dwell <= STOP[1] + 0.1 && s.c >= 3), 'kerb stops with hazard lights on local streets');
  assert.equal(kindOn('sweeper').length, 0, 'no sweepers at 03:00');
  assert.equal(over.length, 0, `no garbage truck runs into another car ${JSON.stringify(over.slice(0, 3))}`);
  console.log(`[PASS] 2. 03:00: ${maxG} garbage trucks on local streets, ${stops.length} kerb stops in 5 min, no overlaps`);
}
// 3) 05:30
{
  globalThis.__game.hour = 5.5;
  await tick(30 * 60);
  const spd = [], lane = []; let onArt = 0, samples = 0, maxS = 0, brushMax = 0;
  for (let k = 0; k < 30 * 180; k++) {
    T.update(1 / 30, st.pos, null, null);
    if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
    const W = kindOn('sweeper'); maxS = Math.max(maxS, W.length);
    for (const a of W) { samples++; if (works('sweeper', a.edge.c)) { onArt++; if (a.motion[1] > 0.1) spd.push(a.motion[1]); } }
    const B = scene.getObjectByName('regional-sweeper-brushes'); if (B?.visible) brushMax = Math.max(brushMax, B.count);
  }
  const S = T.stats().nightServices;
  console.log(`[info] 05:30, 3 min: ${JSON.stringify(S)}; sweepers ${maxS}, on arterials ${(onArt / samples * 100).toFixed(0)} %, top speed ${Math.max(...spd).toFixed(1)} m/s, brushes drawn ${brushMax}; garbage ${kindOn('garbage').length}`);
  assert.ok(maxS >= 1 && onArt / samples > 0.7 && Math.max(...spd) <= SV + 0.05, 'sweepers along the arterials, slowly');
  assert.ok(brushMax >= 2 * maxS - 1, 'two brushes per sweeper');
  assert.equal(kindOn('garbage').length, 0, 'garbage round over');
  console.log(`[PASS] 3. 05:30: ${maxS} sweepers on the arterials at up to ${Math.max(...spd).toFixed(1)} m/s, brushes drawn, no garbage trucks`);
}
// 4) noon
{
  globalThis.__game.hour = 12;
  await tick(30 * 60);
  assert.equal(kindOn('garbage').length + kindOn('sweeper').length, 0, 'none at noon');
  assert.ok(!scene.getObjectByName('regional-sweeper-brushes')?.visible, 'brushes hidden');
  const st2 = fs.readFileSync(path.join(ROOT, 'public/carjack/street-traffic.js'), 'utf8'), ix = fs.readFileSync(path.join(ROOT, 'src/traffic/index.js'), 'utf8');
  assert.match(st2, /if \(tr\.regional\) \{ for \(const ag of tr\.agents\) if \(ag\.kind === 'garbage' && ag\._c0 !== undefined\) ag\.c0 = ag\._c0; return; \}/);
  assert.match(ix, /get regional\(\) \{ return krN > 0; \}/); assert.equal(T.regional, true);
  console.log('[PASS] 4. noon: none; Seoul\'s night garbage run stands aside in regional cities');
}
// 5) 일요일 03:00: 수거 쉼 (collectDay), 청소차 규칙은 그대로
{
  globalThis.__game.hour = 3; globalThis.__game.weekday = 0;
  await tick(30 * 60);
  assert.equal(kindOn('garbage').length, 0, 'no garbage round in the small hours of a Sunday');
  globalThis.__game.weekday = 3;
  console.log('[PASS] 5. Sunday 03:00: no garbage round');
}
T.dispose?.();
console.log('=== KOREA NIGHT SERVICES TESTS PASSED ===');

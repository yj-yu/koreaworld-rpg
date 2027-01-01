// [BLDG-A] V53 regional evening home deliveries (public/traffic-ext/freight.js eveW, homeAt, vanW, mealRoad; src/traffic/index.js;
//   public/data/home-hubs.bin from scripts/bake-home-hubs.mjs; estimated):
//   1) data: residential cells only inside the Busan and Daegu boxes, hundreds in each, none in downtown Seomyeon; bake --check.
//   2) hours: the evening weight is 1 from 18:30 to 21:30 and 0 before 18:00 and from 22:00.
//   3) Busan Hwamyeong and Daegu Beommeo (apartment districts) at 19:30: delivery bikes run on the residential streets (2 or more at
//      once; at most 15 % of samples on arterials and 10 % away from homes and restaurants, the lunch bars of regional-meal-delivery), box vans and 1 t trucks run in a larger share than at 15:00 and 55 % or more of
//      them are on residential streets, more than at 15:00 (Daegu Beommeo is mostly residential streets anyway); at 15:00 and 23:00 no delivery bikes.
//   4) Daejeon Dunsan (no home cells, outside the two cities) at 19:30: no evening home weight.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createFreight } from '../public/traffic-ext/freight.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);
const ROOT = process.cwd(), manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const TM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(TM);
await loadTrafficPack('models/traffic-pack.fmb');

// 1) data
const B = fs.readFileSync(path.join(ROOT, 'public/data/home-hubs.bin')), N = B.readUInt32LE(4), H = [];
assert.equal(B.readUInt32LE(0), 0x454d4f48); assert.equal(B.length, 8 + N * 9);
for (let i = 0; i < N; i++) H.push([B.readInt32LE(8 + i * 9), B.readInt32LE(12 + i * 9), B[16 + i * 9]]);
const ll = ([x, z]) => [O.lat - z / O.kz, O.lon + x / O.kx], xz = (la, lo) => [(lo - O.lon) * O.kx, (O.lat - la) * O.kz];
const busan = H.filter(h => { const [la, lo] = ll(h); return la >= 34.88 && la <= 35.40 && lo >= 128.76 && lo <= 129.31; }), daegu = H.filter(h => { const [la, lo] = ll(h); return la >= 35.70 && la <= 36.05 && lo >= 128.35 && lo <= 128.78; });
assert.equal(busan.length + daegu.length, N, 'home cells only in the Busan and Daegu boxes');
assert.ok(busan.length > 500 && daegu.length > 500, `home cells Busan ${busan.length}, Daegu ${daegu.length}`);
{ const [sx, sz] = xz(35.1578, 129.0597); assert.equal(H.filter(h => Math.hypot(h[0] - sx, h[1] - sz) < 300).length, 0, 'no home cell in downtown Seomyeon'); }
if (fs.existsSync(path.join(ROOT, 'public/korea'))) execFileSync(process.execPath, ['scripts/bake-home-hubs.mjs', '--check'], { cwd: ROOT, stdio: 'inherit' });

// 2) hours
{
  // 저녁 택배(vanW)는 일요일, 공휴일 쉼(freight.js restDay): 실제 요일 따라 흔들리지 않게 화요일로 고정
  globalThis.__game = { weekday: 2 };
  const F = createFreight({ assetUrl: p => p, origin: O });
  for (const [h, w] of [[17.5, 0], [18, 0], [18.5, 1], [19.5, 1], [21.5, 1], [22, 0], [23, 0], [15, 0]]) assert.ok(Math.abs(F.eveW(h) - w) < 1e-9, `evening weight at ${h} h: ${F.eveW(h)}`);
  const [hx, hz] = xz(35.234, 129.012); F.update(hx, hz); await new Promise(r => setTimeout(r, 400));
  assert.ok(F.stats.homeHh >= 6000 && F.homeAt(19.5) === 1 && F.vanW('kcar_box', 19.5) === 2.5 && F.vanW('sedan', 19.5) === 1 && F.vanW('truck', 15) === 1, `Hwamyeong households ${F.stats.homeHh}, van weights`);
}

// 3), 4) runtime
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
await kr.readyP;
const chunksAt = async (X, Z, R = 3) => {
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), m = new Map();
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw); m.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; })); }
  return m;
};
const near = (x, z, r) => H.some(h => (h[0] - x) ** 2 + (h[1] - z) ** 2 < r * r);
async function run(la, lo, secs, hour) {
  const X = (lo - O.lon) * O.kx, Z = (O.lat - la) * O.kz, full = await chunksAt(X, Z);
  let cc = 1;
  const streamer = { get committedCount() { return cc; }, *roadWaysAround(x, z, r) { for (const [k, v] of full) { const [a, b] = k.split(',').map(Number); if (Math.abs((a + .5) * CHUNK_SIZE - x) < r + CHUNK_SIZE && Math.abs((b + .5) * CHUNK_SIZE - z) < r + CHUNK_SIZE) yield* v; } }, roadSegsAround: () => [] };
  const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
  globalThis.__game = { env: { tod: hour < 6 || hour >= 20 ? 'night' : hour >= 17 ? 'sunset' : 'noon' }, hour, weekday: 2 };
  const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true }, scene = new THREE.Scene();
  const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
  await T.readySignals; T.onTeleport(st.pos);
  const S = { frames: 0, bike: 0, bikeMax: 0, bikeArt: 0, bikeFar: 0, van: 0, vanRes: 0, gen: 0 };
  for (let f = 0; f < secs * 10; f++) {
    T.update(0.1, st.pos, null, null);
    if (f % 10 === 0) await new Promise(r => setTimeout(r, 5));
    if (f < 100 || f % 10) continue;
    S.frames++; let b = 0;
    for (const a of T.agents) {
      if (!a.active || !a.edge) continue;
      const e = a.edge;
      if (a.kind === 'meal') { S.bike++; b++; if (!e.kr || e.c < 2 || e.c > 4) S.bikeArt++; if (!(near(e.mx, e.mz, 300) || T.freightZones?.nearHub(e.mx, e.mz, 400))) S.bikeFar++; }
      else if (!a.fz && !a.isBus) { S.gen++; if (a.kind === 'kcar_box' || a.kind === 'truck') { S.van++; if (e.kr && e.c >= 3 && near(e.mx, e.mz, 150)) S.vanRes++; } }
    }
    S.bikeMax = Math.max(S.bikeMax, b);
  }
  S.hh = T.freightZones?.stats.homeHh; S.homeAt = T.freightZones?.homeAt(hour);
  return S;
}
const vanShare = S => S.van / Math.max(1, S.gen), resShare = S => S.vanRes / Math.max(1, S.van);
const out = [];
for (const [name, la, lo] of [['busan-hwamyeong', 35.234, 129.012], ['daegu-beommeo', 35.858, 128.63]]) {
  const E = await run(la, lo, 70, 19.5), D = await run(la, lo, 50, 15), L = await run(la, lo, 40, 23);
  console.log(`[info] ${name}: households within 800 m ${E.hh}; 19:30 delivery bikes up to ${E.bikeMax} at once (${E.bike} samples, ${E.bikeArt} on arterials, ${E.bikeFar} over 300 m from homes and 400 m from restaurants), box vans and trucks ${(vanShare(E) * 100).toFixed(0)} % of general traffic (${(resShare(E) * 100).toFixed(0)} % of them on residential streets); 15:00 bikes ${D.bike}, vans ${(vanShare(D) * 100).toFixed(0)} % (${(resShare(D) * 100).toFixed(0)} %); 23:00 bikes ${L.bike}`);
  assert.ok(E.bikeMax >= 2, `${name}: delivery bikes in the evening (${E.bikeMax})`);
  // same bars as tests/regional-meal-delivery.mjs at lunch: at most 15 % of samples on arterials, at most 10 % away from the delivery streets
  assert.ok(E.bikeArt <= E.bike * 0.15, `${name}: bikes mostly on c2..c4 streets (${E.bikeArt} of ${E.bike} on arterials)`);
  assert.ok(E.bikeFar <= E.bike * 0.1, `${name}: bikes near homes or restaurants (${E.bikeFar} of ${E.bike} away)`);
  assert.equal(D.bike + L.bike, 0, `${name}: no delivery bikes at 15:00 and 23:00`);
  // the 12 box van and truck slots (traffic-meta agentSpec) are nearly all running by 19:30, so the share rises only a little; the
  // evening shows mainly in where they drive
  assert.ok(vanShare(E) > vanShare(D), `${name}: more box vans and trucks at 19:30 (${(vanShare(E) * 100).toFixed(0)} % against ${(vanShare(D) * 100).toFixed(0)} %)`);
  assert.ok(resShare(E) >= 0.55 && resShare(E) > resShare(D), `${name}: box vans keep to residential streets in the evening (${(resShare(E) * 100).toFixed(0)} % against ${(resShare(D) * 100).toFixed(0)} %)`);
  out.push(`${name} bikes up to ${E.bikeMax}, vans ${(vanShare(D) * 100).toFixed(0)} to ${(vanShare(E) * 100).toFixed(0)} %`);
}
{
  const S = await run(36.351, 127.378, 15, 19.5);
  assert.ok(!S.hh && !S.homeAt, `Daejeon Dunsan: no evening home weight (${S.hh}, ${S.homeAt})`);
}
console.log(`[PASS] regional evening home deliveries: ${busan.length} Busan and ${daegu.length} Daegu home cells (estimated); ${out.join('; ')}; none at 15:00 and 23:00; no home weight in Daejeon`);

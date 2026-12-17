// 연말연시 음주단속 검문(public/traffic-ext/roadworks.js checkpointOn, 검문 구역 z.chk): 12월, 1월 수요일과 금요일 밤 22시 ~ 다음날 2시에
//   플레이어 둘레 간선 한 곳의 바깥 차로를 라바콘으로 막고 순찰차와 경찰관이 서며, 열린 차로 차는 경찰관 앞에서 CHK_STOP초 서고 간다.
//  1. checkpointOn 날짜, 요일, 시간 경계(새벽은 전날 밤, 다음날 아침 출근길), 요일 고정 점검은 __game.chk
//  2. 부산 금요일 23시: 보이지 않는 곳에 검문 구역 하나(순찰차가 든 한 메시), 차가 서서 검사받고 지나감, 라바콘 안으로 들어간 차 없음
//  3. 12시가 되면 보이지 않을 때 걷힘
// 실행: node tests/drink-checkpoints.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import * as RWM from '../public/traffic-ext/roadworks.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

// 1) 날짜와 시간
{
  const { checkpointOn: on } = RWM, KST = (y, m, d, h) => Date.UTC(y, m - 1, d, h - 9);
  const g0 = {};
  assert.equal(on(23, KST(2026, 12, 18, 23), g0), true, '12월 금요일 23시');
  assert.equal(on(1, KST(2026, 12, 19, 1), g0), true, '토요일 1시는 금요일 밤');
  assert.equal(on(2, KST(2026, 12, 19, 2), g0), false, '2시부터 없음');
  assert.equal(on(21.9, KST(2026, 12, 18, 21), g0), false, '22시 전');
  assert.equal(on(23, KST(2026, 12, 16, 23), g0), true, '수요일');
  assert.equal(on(23, KST(2026, 12, 17, 23), g0), false, '목요일');
  assert.equal(on(23, KST(2027, 1, 29, 23), g0), true, '1월 금요일');
  assert.equal(on(23, KST(2027, 2, 5, 23), g0), false, '2월은 특별단속 끝');
  assert.equal(on(23, KST(2026, 11, 27, 23), g0), false, '11월');
  assert.equal(on(23, KST(2026, 12, 17, 23), { weekday: 4 }), false, '요일 고정 점검은 꺼짐');
  assert.equal(on(23, KST(2026, 12, 17, 23), { weekday: 4, chk: true }), true, '__game.chk면 켬');
  assert.equal(on(12, KST(2026, 12, 18, 12), { weekday: 5, chk: true }), false, '낮엔 없음');
  assert.equal(on(7, KST(2026, 12, 17, 7), g0), true, '수요일 밤 다음날(목) 아침 출근길');
  assert.equal(on(7, KST(2026, 12, 19, 7), g0), true, '금요일 밤 다음날(토) 아침');
  assert.equal(on(7, KST(2026, 12, 18, 7), g0), false, '금요일 아침은 아님');
  assert.equal(on(8.5, KST(2026, 12, 17, 8), g0), false, '8시 30분까지');
  assert.equal(on(6.4, KST(2026, 12, 17, 6), g0), false, '6시 30분부터');
  const G = { P: [], N: [], C: [], mk: (ox, oy, oz) => (x, y, z) => [ox + x, oy + y, oz + z], box() { this.P.push(0); }, quad() {}, frustum() {} };
  RWM.patrolCar(G, 0, 0, 0, 0); assert.ok(G.P.length >= 8, '순찰차 상자');
}
{ const src = fs.readFileSync('public/traffic-ext/roadworks.js', 'utf8'); assert.match(src, /customProgramCacheKey = \(\) => 'roadworks-glow'/, '밤 불빛 셰이더'); assert.ok(RWM.GLOW_DAY < RWM.GLOW_DUSK && RWM.GLOW_DUSK < 1, '낮 < 노을 < 밤'); }
{ const feed = fs.readFileSync('public/phone/feed.js', 'utf8'); assert.ok(feed.includes("[3, 5].includes(new Date(now + 9 * 36e5).getUTCDay()) && (now + 9 * 36e5) % 864e5 >= 17 * 36e5 && 'drinkChk'"), '폰 소식 키: 12, 1월 수, 금 17시부터');
  assert.ok(JSON.parse(fs.readFileSync('public/data/phone-feed.json', 'utf8')).sz.drinkChk?.length >= 2, '시민 글'); }
console.log('[PASS] 1. 날짜, 요일, 시간, 밤 불빛, 폰 소식');

// The site is the nearby arterial with the smallest (place, night) hash, and the night comes from Date.now(), so the scenario below used to
//   change with the day the test ran (it broke when Korea time passed midnight into 18 December 2026). Pin the night to Friday 18 December 2026,
//   23:00 KST; the clock still advances from there.
{ const real = Date.now.bind(Date), t0 = real(), FRI = Date.UTC(2026, 11, 18, 14); Date.now = () => FRI + (real() - t0); }
const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, '').replace(/^file:\/\/.*?\/public\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
// a Busan construction site by an arterial (site-veh dump-truck spot)
const LAT = +(process.argv[2] || 35.13429), LON = +(process.argv[3] || 129.08162), X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE), full = new Map();
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
  full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, o: r.flags & 1 ? 1 : 0, pts }; }));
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
// The checkpoint site is drawn per night (roadworks.js chkNight(Date.now())), so pin the clock to one night: 2026-12-17 23:00 KST.
// Otherwise the test checks a different arterial every day, and on some nights (2026-12-18) only one car reaches the officer in 5 min.
{ const real = Date.now.bind(Date), t0 = real(), FIXED = Date.UTC(2026, 11, 17, 14); Date.now = () => FIXED + (real() - t0); }
globalThis.__game = { env: { tod: 'night' }, hour: 23, weekday: 5, chk: true }; // 금요일 밤, 검문 켬(요일 고정 점검은 __game.chk)
const st = { pos: new THREE.Vector3(X, 0, Z), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0 };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
const tick = async (n, dt = 1 / 30) => { for (let k = 0; k < n; k++) { T.update(dt, st.pos, null, null); if (k % 30 === 29) await new Promise(r => setTimeout(r, 1)); } };
T.onTeleport(st.pos);
for (const k of full.keys()) loaded.set(k, full.get(k)); cc++;
await tick(30);

// 2) 검문 구역이 보이지 않는 곳에 생김
let rw = T.stats().roadworks, zone = null;
for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2, 0, Math.PI]) { zone = [...(T.roadworks?.zones.values() || [])].find(z => z.chk); if (zone) break; st.camYaw = yaw; await tick(150); }
rw = T.stats().roadworks;
assert.ok(zone, `검문 구역 (${JSON.stringify(rw)})`);
assert.equal([...T.roadworks.zones.values()].filter(z => z.chk).length, 1, '한 곳');
assert.ok(zone.ch[0].e.c >= 2 && zone.ch[0].e.c <= 3, '간선 c2~3');
const mesh = scene.getObjectByName('regional-roadworks');
assert.ok(mesh && mesh.geometry.attributes.position.count > 500, '라바콘, 순찰차, 경찰관 한 메시');
console.log(`[info] checkpoint chain c${zone.ch[0].e.c}, ${zone.lane + 1} lanes, ${zone.L | 0} m, cones ${zone.s0 | 0}..${zone.s3 | 0}`);
// 3) 5분: 차가 서서 검사받고 지나감
const S = a => a.edge.rw.o + a.motion[0];
// The observer stands on the verge (half the road width + 4 m off the centre line), not on the carriageway: on the centre line a car in the
//   inner lane stops for the person, the lane backs up before the cones, and on the nights the site hash picks such a spot under two cars get checked.
const [mx, mz] = (() => {
  const [e, s] = RWM.chainLoc(zone.ch, zone.s0 - 40); let i = 0; for (; i + 2 < e.cumLen.length && e.cumLen[i + 1] < s; i++);
  const dx = e.pts[i * 2 + 2] - e.pts[i * 2], dz = e.pts[i * 2 + 3] - e.pts[i * 2 + 1], d = Math.hypot(dx, dz) || 1, off = (e.w || 12) / 2 + 4;
  return [e.pts[i * 2] - dz / d * off, e.pts[i * 2 + 1] + dx / d * off];
})();
st.pos.set(mx, 0, mz);
const viol = [];
let stopped = 0;
for (let k = 0; k < 300 * 30; k++) {
  T.update(1 / 30, st.pos, null, null);
  if (k % 30 === 29) await new Promise(r => setTimeout(r, 1));
  for (const a of T.agents) {
    if (!a.active || a.edge?.rw?.z !== zone) continue;
    const s = S(a), hl = a.len * 0.5;
    if (s + hl > zone.s1 && s - hl < zone.s2 && a.lane === zone.lane) viol.push([k, a.slot, s | 0]);
    if (a.lane === zone.lane - 1 && a.motion[1] < 0.3 && Math.abs(s + hl - (zone.s1 + RWM.CHK_AT - 1.5)) < 2.5) stopped++;
  }
}
rw = T.stats().roadworks;
console.log(`[info] 5 min: checked ${rw.checked || 0}, through ${rw.through}, stopped samples at the officer ${stopped}, inside the cones ${viol.length}`);
assert.ok((rw.checked || 0) >= 2, '차가 경찰관 앞에서 서서 검사받음');
assert.ok(rw.through >= 2, '검사 뒤 지나감');
assert.equal(viol.length, 0, '라바콘 안으로 들어간 차 없음');
console.log('[PASS] 2. 금요일 밤 검문: 차가 서서 검사받고 지나감');
// 3b) 플레이어 차가 경찰관 앞에 서면 검사 통과 알림 한 번
{ const R = T.roadworks; assert.ok(zone.ox != null, '경찰관 자리'); st.mode = 'drive'; st.pos.set(zone.ox, 0, zone.oz); await tick(90); st.mode = 'walk';
  assert.equal(R.stats.meOk, 1, `통과 알림 (${JSON.stringify(R.stats)})`); }
{ const R = T.roadworks, z2 = zone; z2.told = 0; z2.pT = 0; globalThis.__game.drankRecent = () => true; st.mode = 'drive'; st.pos.set(z2.ox, 0, z2.oz); await tick(90); st.mode = 'walk'; delete globalThis.__game.drankRecent;
  assert.equal(R.stats.meDui, 1, `술 마신 뒤면 감지기 반응 (${JSON.stringify(R.stats)})`); }
console.log('[PASS] 2b. 플레이어 차 검사 통과 알림, 술 마신 뒤면 감지기 반응');
// 4) 낮 12시: 보이지 않으면 걷힘
globalThis.__game.hour = 12;
st.pos.set(X + 3000, 0, Z);
await tick(60);
assert.equal([...T.roadworks.zones.values()].filter(z => z.chk).length, 0, '낮엔 검문 없음');
console.log('[PASS] 3. 낮에는 걷힘');
console.log('[PASS] drink-checkpoints');
process.exit(0);

// 어린이보호구역 단속 카메라(traffic-ext/school-cam.js): 30 + 11 km/h 넘으면 한 번, 과태료(도로교통법 시행령 별표 6), 카메라 몫 0.73(전국 2024)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCAM, SCAM_EXEMPT, SCAM_MSG, camOn, fineFor, edgeHere, createSchoolCam } from '../public/traffic-ext/school-cam.js';
assert.equal(fineFor(40, 10), 0, '허용 폭 안'); assert.equal(fineFor(42, 10), 70000); assert.equal(fineFor(50, 10), 70000);
assert.equal(fineFor(51, 10), 100000); assert.equal(fineFor(71, 10), 130000); assert.equal(fineFor(91, 10), 160000);
assert.equal(fineFor(45, 21), 40000, '밤은 일반 도로'); assert.equal(fineFor(95, 3), 130000); assert.equal(fineFor(45, 8), 70000); assert.equal(fineFor(45, 20), 40000);
// 카메라 몫: 많은 길 가운데 약 68 %
let n = 0; for (let i = 0; i < 4000; i++) if (camOn({ pts: [i * 37.3, i * 11.7 - 900] })) n++;
assert.ok(Math.abs(n / 4000 - SCAM.share) < .03, 'share ' + n / 4000);
// 가짜 길: 동서 200 m, 폭 8 m
const mk = (sz, x0 = 0) => ({ pts: [x0, 0, x0 + 200, 0], w: 8, szR: sz });
let E = [];
for (let i = 0; !E.length && i < 200; i++) { const e = mk(true, i * 1000); if (camOn(e)) E = [e]; }
const toasts = [], ctx = { edgesNear: () => E, drive: () => true, toast: m => toasts.push(m) };
assert.equal(edgeHere(ctx, E[0].pts[0] + 50, 3), E[0]); assert.equal(edgeHere(ctx, E[0].pts[0] + 50, 9), null);
let won = 100000; globalThis.__game = { ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }) };
const run = (v, secs, h = 10, x0 = E[0].pts[0] + 5) => { const C = createSchoolCam(); let x = x0; for (let t = 0; t < secs; t += .05) { x += v * .05; C.update(.05, x, 0, h, ctx); } return C; };
let C = run(30 / 3.6, 5); assert.equal(C.stats.shots, 0, '30 km/h');
C = run(40 / 3.6, 5); assert.equal(C.stats.shots, 0, '40 km/h 허용');
C = run(55 / 3.6, 8); assert.equal(C.stats.shots, 1, '55 km/h 한 번만'); assert.equal(C.stats.won, 100000);
await new Promise(r => setTimeout(r, 10)); assert.equal(won, 20000, '사전 납부 20 % 감경: 80,000원'); assert.match(toasts.at(-1), /시속 55 km\(제한 30\), 과태료 100,000원, 바로 내서 20 % 감경된 80,000원을 냈어요/); assert.equal(C.stats.paid, 80000);
C = run(55 / 3.6, 4, 10); await new Promise(r => setTimeout(r, 10)); assert.ok(toasts.at(-1).endsWith(SCAM_MSG.short), '지갑 모자람');
C = run(50 / 3.6, 4, 23); await new Promise(r => setTimeout(r, 10)); assert.match(toasts.at(-1), /밤이라 일반 도로 과태료 40,000원/);
// 긴급차는 없음
globalThis.__game.st = { car: { vid: 'ambulance' } }; C = run(60 / 3.6, 4); assert.equal(C.stats.shots, 0, '구급차'); globalThis.__game.st = null; assert.ok(SCAM_EXEMPT.has('firetruck'));
// 비행기, 헬기, 배는 보호구역 위를 지나가도 없음
for (const kind of ['plane', 'heli', 'boat']) { globalThis.__game.fleet = { currentSpec: { kind } }; C = run(60 / 3.6, 4); assert.equal(C.stats.shots, 0, kind); }
globalThis.__game.fleet = { currentSpec: { kind: 'bus' } }; C = run(60 / 3.6, 4); assert.equal(C.stats.shots, 1, 'bus'); delete globalThis.__game.fleet;
// 보호구역 아니거나 걸어가면 없음
E = [Object.assign(mk(false, E[0].pts[0]))]; C = run(60 / 3.6, 4); assert.equal(C.stats.shots, 0);
// 순간이동은 아님
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const k of Object.values(SCAM_MSG)) assert.ok(en[k], k);
assert.match(readFileSync(new URL('../public/traffic-ext/roadworks.js', import.meta.url), 'utf8'), /cam\.update\(dt, x, z, h, ctx\); stats\.cam = cam\.stats;/);
// 제한속도 표지도 보호구역 길에서는 30(카메라와 같은 구역 e.szR, e.sz)
{ const st = (await import('node:fs')).readFileSync('public/carjack/street-traffic.js', 'utf8'); assert.match(st, /const szn = !!\(be && \(be\.szR \|\| be\.sz\)\), kmh = be \? \(szn \? 30 :/); assert.ok(st.includes("szn ? '어린이보호구역'")); }
// 주정차 위반: 세워 두고 20 m 넘게 떠나 5분이 지나면 주민신고 구역(보호구역, 정류소 10 m, 신호 교차로 모퉁이)만 한 번
{ const M = await import('../public/traffic-ext/school-cam.js'), { PARK, PARK_MSG, parkZone, parkFine } = M;
  const road = { pts: [0, 0, 200, 0], w: 8 }, zone = { pts: [0, 0, 200, 0], w: 8, szR: true }, G = { busStops: [{ x: 50, z: 4 }], lights: [[150, 0, 0, 0, 0, 0, 0, 16]] };
  let EE = [road]; const cx = { edgesNear: () => EE, drive: () => false, toast: m => toasts.push(m) };
  assert.equal(parkZone(cx, G, 100, 2), null); assert.equal(parkZone(cx, G, 52, 2), 'bus'); assert.equal(parkZone(cx, G, 138, 2), 'cross'); assert.equal(parkZone(cx, G, 100, 20), null, '길 밖');
  EE = [zone]; assert.equal(parkZone(cx, G, 100, 2), 'sz'); EE = [road];
  assert.equal(parkZone(cx, G, 100, 20, () => 2), 'walk', '인도'); assert.equal(parkZone(cx, G, 100, 2, () => 1), null, '차도'); assert.equal(parkFine('walk', 10), 40000);
  assert.equal(parkFine('sz', 10), 120000); assert.equal(parkFine('sz', 21), 40000); assert.equal(parkFine('bus', 10), 40000);
  won = 100000; globalThis.__game = { ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }), traffic: { graph: G }, st: { mode: 'walk', car: { pos: { x: 52, z: 2 }, vid: 'suv_c' } } };
  const walk = (secs, px, C = createSchoolCam(), pz = 40) => { for (let t = 0; t < secs; t += .25) C.update(.25, px, pz, 10, cx); return C; };
  let P = walk(200, 52); assert.equal(P.stats.parked || 0, 0, '5분 전');
  P = walk(200, 52, P); assert.equal(P.stats.parked, 1); await new Promise(r => setTimeout(r, 10)); assert.equal(won, 100000 - 32000, '4만 원 사전 납부 3만 2천'); assert.match(toasts.at(-1), /버스정류소 앞에 세운 차가 주민신고로 단속됐어요. 과태료 40,000원/);
  P = walk(600, 52, P); assert.equal(P.stats.parked, 1, '한 자리 한 번');
  P = walk(600, 60, undefined, 10); assert.equal(P.stats.parked || 0, 0, '차 옆(20 m 안)에 있으면 없음');
  globalThis.__game.st.car.pos = { x: 100, z: 2 }; P = walk(600, 100); assert.equal(P.stats.parked || 0, 0, '구역 아닌 길'); assert.equal(P.stats.parkChecks, 1);
  globalThis.__game.st.car.vid = 'ambulance'; globalThis.__game.st.car.pos = { x: 52, z: 2 }; P = walk(600, 52); assert.equal(P.stats.parkChecks || 0, 0, '긴급차');
  // 전기차 충전구역: 일반차는 5분 뒤 10만 원(사전 납부 8만), 전기차는 1시간 넘기면 10만 원, 1시간 안은 없음
  globalThis.__game.st.car = { pos: { x: 100, z: 2 }, vid: 'suv_c' }; globalThis.__game.fuelStationsOsm = { evNear: (x, z, r) => Math.hypot(x - 101, z - 2) < r ? { x: 101, z: 2, d: 1, bays: 2 } : null };
  won = 100000; P = walk(400, 100); assert.equal(P.stats.parked, 1); await new Promise(r => setTimeout(r, 10)); assert.equal(won, 20000); assert.match(toasts.at(-1), /전기차 충전구역에 일반차를 세워 과태료 100,000원/);
  globalThis.__game.st.car = { pos: { x: 100, z: 2 }, vid: 'suv_ev', ev: true }; P = walk(3000, 100); assert.equal(P.stats.parked || 0, 0, '전기차 1시간 안');
  won = 100000; P = walk(700, 100, P, 3); assert.equal(P.stats.parked, 1, '1시간 넘김(차 옆에 있어도)'); await new Promise(r => setTimeout(r, 10)); assert.match(toasts.at(-1), /1시간 넘게/);
  delete globalThis.__game.fuelStationsOsm;
  for (const k of Object.values(PARK_MSG)) assert.ok(en[k], k);
  assert.ok(PARK.wait >= 60); }
console.log('school-cam OK');

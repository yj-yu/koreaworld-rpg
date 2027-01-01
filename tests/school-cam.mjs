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
console.log('school-cam OK');

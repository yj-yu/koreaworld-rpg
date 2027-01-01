// 서울 중앙 버스전용차로 단속(traffic-ext/bus-lane-cam.js): 노면 글자로 차로 판정, 잠깐 들어온 차, 카메라 밀도, 과태료, 면제 차량
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BCAM, BCAM_MSG, busCamOn, createBusLaneCam, hwyOn, wordPassed } from '../public/traffic-ext/bus-lane-cam.js';
import { createSchoolCam } from '../public/traffic-ext/school-cam.js';
import { decodeBusLanes } from '../scripts/lib/seoul-bus-lanes.mjs';
const src = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

assert.ok(hwyOn(7) && hwyOn(20.9) && !hwyOn(21) && !hwyOn(6.9) && hwyOn(31));
// 카메라 밀도: 저장소의 전용차로 선 길이 합 / 46대, 글자는 약 60 m마다
let km = 0;
for (const { pts: P } of decodeBusLanes(readFileSync(new URL('../data/roads/seoul-bus-lanes-oa22396.bin', import.meta.url)))) for (let i = 2; i < P.length; i += 2) km += Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1]) / 1000;
assert.ok(Math.abs(km / 46 - BCAM.spacing / 1000) < .05, km + ' km');
{ let n = 0; const N = 200000; for (let i = 0; i < N; i++) if (busCamOn([i * 37.3 % 30000, i * 11.7 - 900])) n++; assert.ok(Math.abs(n / N / (60 / BCAM.spacing) - 1) < .1, n / N); }

// 동쪽으로 난 버스차로: 60 m마다 글자
const row = (cam, x0 = 0) => { for (let k = x0; ; k += 7) { const L = Array.from({ length: 6 }, (_, i) => [k + 30 + 60 * i, 0, 1, 0, .8, 4.8]), hit = L.filter(busCamOn); if (cam ? hit.length === 1 && hit[0] === L[3] : !hit.length) return { x: k, lists: [L] }; } };
const cam = row(true), free = row(false), w0 = free.lists[0][0];
assert.equal(wordPassed(free.lists, w0[0] - 5, 1, w0[0] + 5, 1), w0);
assert.equal(wordPassed(free.lists, w0[0] - 5, 3.2, w0[0] + 5, 3.2), null, '옆 일반 차로');
assert.equal(wordPassed(free.lists, w0[0] + 5, 0, w0[0] - 5, 0), null, '맞은편');
assert.equal(wordPassed(free.lists, w0[0], -5, w0[0], 5), null, '가로질러 건넘');
assert.equal(wordPassed(null, 0, 0, 9, 0), null, '글자 목록이 아직 없음');

let won = 100000, c = 1;
const toasts = [], ctx = { drive: () => true, toast: m => toasts.push(m), edgesNear: () => [{ pts: [-1e5, 0, 1e6, 0], w: 20, c }] };
const G = globalThis.__game = { ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }), st: { car: { vid: 'sedan' } }, fleet: { currentSpec: { kind: 'car' } } };
const run = async ({ x, lists }, z = 0, h = 12, v = 12, m = 380) => {
  const C = createBusLaneCam(createSchoolCam().pay, () => lists); toasts.length = 0;
  for (let s = 0; s < m; s += v * .05) C.update(.05, x + s, typeof z === 'function' ? z(s) : z, h, ctx);
  await new Promise(r => setTimeout(r, 5)); return C.stats;
};
let S = await run(cam);
assert.deepEqual(S, { words: 6, shots: 1, won: 50000, told: 1 }); assert.equal(won, 60000, '바로 내서 20 % 감경: 40,000원');
assert.match(toasts[0], /중앙 버스전용차로예요\(24시간\).*50,000원/); assert.ok(toasts[1].startsWith('📸 버스전용차로 단속 카메라: 과태료 50,000원'), toasts[1]);
S = await run(free); assert.equal(S.shots, 0); assert.equal(toasts.length, 1, '카메라가 없으면 안내만 한 번');
for (const v of [3, 30, 50]) assert.equal((await run(cam, 0, 3, v)).shots, 1, `${v} m/s, 새벽에도`);
assert.equal((await run(cam, 3.2)).words, 0, '일반 차로');
S = await run(cam, s => s > 190 && s < 230 ? 0 : 3.2); assert.equal(S.words, 1); assert.equal(S.shots + S.told, 0, '잠깐 들어온 차');
// 고속도로는 7~21시
c = 0; assert.equal((await run(cam, 0, 23)).shots, 0); S = await run(cam); assert.equal(S.shots, 1); assert.match(toasts[0], /고속도로/); c = 1;
// 이륜차 4만 원, 버스와 긴급차, 자동 주행, 헬기, 걷기는 없음
G.fleet.currentSpec.kind = 'moto'; assert.equal((await run(cam)).won, 40000);
for (const kind of ['bus', 'heli']) { G.fleet.currentSpec.kind = kind; assert.equal((await run(cam)).words, 0, kind); }
G.fleet.currentSpec.kind = 'car';
for (const car of [{ vid: 'ambulance' }, { vid: 'sedan', ai: {} }]) { G.st.car = car; assert.equal((await run(cam)).words, 0, car.vid); }
G.st.car = { vid: 'sedan' }; ctx.drive = () => false; assert.equal((await run(cam)).words, 0);

const en = JSON.parse(src('public/i18n/en.json')); for (const k of Object.values(BCAM_MSG)) assert.ok(en[k], k);
assert.match(src('public/traffic-ext/roadworks.js'), /busCam\.update\(dt, x, z, h, ctx\)/);
// 글자는 청크 일꾼이 도로에 실어 보내고 충돌 격자가 청크와 함께 들고 있다
assert.match(src('public/structs/road-structs.js'), /road\.words=words/); assert.match(src('src/streamer.js'), /busWords\(x, z\)/);
console.log('bus-lane-cam OK', km.toFixed(1), 'km');

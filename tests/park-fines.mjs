// 주정차 위반(traffic-ext/park-fines.js, park-watch.js): 구역, 차종별 과태료, 소화전 거리, 겹친 구역, 신고까지 걸리는 시간, 이륜차, 전기차 충전구역
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARK_MSG, hydrantGap, parkClass, parkFine, parkZones, worstZone } from '../public/traffic-ext/park-fines.js';
import { WATCH, createParkWatch } from '../public/traffic-ext/park-watch.js';
import { createSchoolCam } from '../public/traffic-ext/school-cam.js';
const src = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// 값: 시행령 별표 6
assert.deepEqual(['walk', 'fire', 'sz'].map(k => parkFine(k, 10)), [40000, 80000, 120000]);
assert.deepEqual(['bus', 'fire', 'sz'].map(k => parkFine(k, 10, 'bus')), [50000, 90000, 130000]);
assert.deepEqual([7.9, 8, 19.9, 20, 34].map(h => parkFine('sz', h)), [40000, 120000, 120000, 40000, 120000], '보호구역은 8~20시만 비싸다');
assert.deepEqual(worstZone(['fire', 'sz', 'bus'], 10, 'car'), ['sz', 120000]); assert.deepEqual(worstZone(['fire', 'sz'], 22, 'car'), ['fire', 80000]);
assert.equal(worstZone([], 10, 'car'), null);
assert.deepEqual([parkClass(), parkClass('car', 'sedan_c'), parkClass('bus', 'shuttle'), parkClass('moto', 'scooter_125'), parkClass('car', 'ambulance'), parkClass('bus', 'firetruck'), parkClass('heli')], ['car', 'car', 'bus', null, null, null, null]);

// 소화전 거리: 차 끝에서 잰다
const hydrant = (x, z) => ({ x0: x - .2, x1: x + .2, z0: z - .2, z1: z + .2, hydrant: 'x' }), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ' + b);
const east = { x: 100, z: 2, yaw: Math.PI / 2, len: 5 };
near(hydrantGap(east, [hydrant(106, 2)]), 3.5); near(hydrantGap(east, [hydrant(100, 6)]), 4); near(hydrantGap({ ...east, len: 11 }, [hydrant(106, 2)]), .5);
assert.equal(hydrantGap(east, [{ x0: 99, x1: 101, z0: 3, z1: 4 }]), Infinity, '다른 소품'); assert.equal(hydrantGap(east), Infinity);

// 구역
const road = { pts: [0, 0, 200, 0], w: 8 }, zone = { ...road, szR: true }, graph = { busStops: [{ x: 50, z: 4 }], lights: [[150, 0, 0, 0, 0, 0, 0, 16]] };
let edges = [road], props = [], kind = 1; const toasts = [], collider = { nearbyProps: () => props, kindAt: () => kind };
const ctx = { edgesNear: () => edges, drive: () => false, toast: m => toasts.push(m) }, at = (x, z = 2) => parkZones(ctx, graph, { ...east, x, z }, collider);
assert.deepEqual([at(100), at(52), at(138), at(100, 20)], [[], ['bus'], ['cross'], []]);
edges = [zone]; assert.deepEqual(at(52), ['sz', 'bus']); edges = [road];
props = [hydrant(100, 5)]; assert.deepEqual([at(100), at(120), at(100, 9)], [['fire'], [], []], '길에서 벗어난 곳은 빼고 5 m 안만');
kind = 2; assert.deepEqual(at(100), ['fire', 'walk']); kind = 1; props = [];
assert.deepEqual(parkZones(ctx, undefined, east, undefined), [], '아직 불러오지 않은 거리');

// 세워 두고 떠나기
let won, spec = { kind: 'car', length: 4.7 };
const G = globalThis.__game = { ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }), traffic: { graph }, streamer: { collider }, fleet: { get currentSpec() { return spec; } }, st: { mode: 'walk' } };
const put = (x, o = {}) => { G.st.car = { pos: { x, z: 2 }, yaw: Math.PI / 2, vid: 'suv_c', ...o }; };
const walk = (secs, px, W = createParkWatch(createSchoolCam().pay), pz = 40) => { for (let t = 0; t < secs; t += .25) W.update(.25, px, pz, 10, ctx); return W; };
const paid = async f => { await new Promise(r => setTimeout(r)); won = 1e6; const W = f(); await new Promise(r => setTimeout(r)); return [W.stats.fined, W.stats.won, 1e6 - won]; };
put(52); let W = walk(200, 52); assert.equal(W.stats.fined, 0, '5분 전');
assert.deepEqual(await paid(() => walk(200, 52, W)), [1, 40000, 32000], '사전 납부 20 % 감경'); assert.match(toasts.at(-1), /버스정류소 앞에 세운 차가 주민신고로 단속됐어요. 과태료 40,000원/);
walk(600, 52, W); assert.equal(W.stats.fined, 1, '한 자리 한 번');
assert.equal(walk(600, 60, undefined, 10).stats.fined, 0, '차 옆(20 m 안)에 있으면 없음');
put(100); W = walk(600, 100); assert.deepEqual([W.stats.fined, W.stats.checks], [0, 1], '구역 아닌 길');
props = [hydrant(100, 5)]; assert.deepEqual(await paid(() => walk(400, 100)), [1, 80000, 64000]); assert.match(toasts.at(-1), /소화전 옆 5 m 안에 세운 차가 .*80,000원/);
W = walk(10, 100); props = []; walk(400, 400, W); assert.equal(W.stats.won, 80000, '멀리 가서 소화전이 내려가도 그대로');
props = [hydrant(100, 5)]; spec = { kind: 'bus', length: 11 }; put(100, { vid: 'shuttle' }); assert.deepEqual(await paid(() => walk(400, 100)), [1, 90000, 72000], '승합');
spec = { kind: 'moto', length: 1.9 }; put(100, { vid: 'scooter_125' }); assert.equal(walk(600, 100).stats.checks, 0, '이륜차는 과태료 기준이 없음');
spec = { kind: 'car' }; put(100, { vid: 'ambulance' }); assert.equal(walk(600, 100).stats.checks, 0, '긴급차');
put(100); W = walk(200, 100); put(120); walk(200, 120, W); assert.equal(W.stats.fined, 0, '차를 옮기면 처음부터'); props = [];
W = walk(200, 52); ctx.drive = () => true; walk(1, 52, W); ctx.drive = () => false; walk(200, 52, W); assert.equal(W.stats.fined, 0, '다시 타도 처음부터');
// 전기차 충전구역
G.fuelStationsOsm = { evNear: (x, z, r) => (Math.hypot(x - 101, z - 2) < r ? { x: 101, z: 2, d: 1, bays: 2 } : null) };
put(100); assert.deepEqual(await paid(() => walk(400, 100)), [1, 100000, 80000]); assert.match(toasts.at(-1), /전기차 충전구역에 일반차를 세워 과태료 100,000원/);
put(100, { vid: 'suv_ev', ev: true }); W = walk(3000, 100); assert.equal(W.stats.fined, 0, '전기차 1시간 안');
walk(700, 100, W, 3); assert.equal(W.stats.fined, 1, '1시간 넘김(차 옆에 있어도)');

assert.ok(WATCH.wait >= 60);
const en = JSON.parse(src('public/i18n/en.json')); for (const k of Object.values(PARK_MSG)) assert.ok(en[k], k);
assert.match(src('public/traffic-ext/roadworks.js'), /parkWatch\.update\(dt, x, z, h, ctx\)/);
console.log('park-fines OK');

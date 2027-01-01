// 한 번 내는 다리와 터널 통행료(traffic-ext/toll-flat.js): 요금소 하나에서 바로 냄, 평일 무료 시간, 휴일 할인, 경차, 무료가 된 곳
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOLL_FLAT, FLAT, FLAT_MSG, flatToll } from '../public/traffic-ext/toll-flat.js';
import { createTollPlazas } from '../public/traffic-ext/toll-plazas.js';
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const data = read('../public/data/korea-highway.json'), en = read('../public/i18n/en.json');
const row = k => data.tolls.find(t => t[1] + ',' + t[2] === k), key = n => Object.keys(TOLL_FLAT).find(k => TOLL_FLAT[k].n === n);
for (const [k, r] of Object.entries(TOLL_FLAT)) { assert.ok(row(k), '자료에 있는 요금소 ' + k); if (r.n) assert.ok(en[r.n], r.n); }
for (const m of Object.values(FLAT_MSG)) assert.ok(en[m], m);
const R = n => TOLL_FLAT[key(n)], won = (n, o) => flatToll(R(n), o).won;
assert.equal(won('인천대교'), 2000); assert.equal(won('인천대교', { car: .5 }), 1000); assert.equal(won('인천대교', { holiday: true }), 0);
assert.equal(won('거가대교', { rest: true }), 8000); assert.equal(won('거가대교', { rest: true, car: .5 }), 5000, '경차는 반값 하나만');
assert.equal(won('마창대교', { h: 8 }), 2000); assert.equal(won('마창대교', { h: 8, rest: true }), 2500); assert.equal(won('마창대교', { h: 9 }), 2500);
assert.equal(won('산성터널', { h: 6 }), 0); assert.equal(won('산성터널', { h: 9 }), 1500); assert.equal(won('산성터널', { h: 18, rest: true }), 1500);
assert.equal(won('원적산터널', { h: 17.5 }), 800); assert.equal(won('원적산터널', { h: 18 }), 0);

// 실제 요금소 자료에서 차를 몰아 지난다
const toasts = []; let wallet = 1e5, now = Date.parse('2026-12-15T03:00Z');
const real = Date.now; Date.now = () => now;
const G = globalThis.__game = { st: { mode: 'drive', car: { vid: 'sedan_c' } }, weekday: 2, clockH: () => 12, toast: m => toasts.push(m), ensureQuests: async () => ({ stats: () => ({ won: wallet }), addWon: d => { wallet += d; } }) };
const T = createTollPlazas({ THREE: null, scene: null, heightAt: () => 0, coll: null, lowSpec: true }, data);
let time = 0;
async function pass(k, dir = 1) { const [, x, z, a] = row(k), w = wallet, n = toasts.length; for (let u = -200; u <= 200; u += 10) T.update(true, x + Math.sin(a) * u * dir, z + Math.cos(a) * u * dir, time += .6); await new Promise(r => setTimeout(r, 0)); return [w - wallet, toasts.length > n ? toasts.at(-1) : '']; }
assert.deepEqual(await pass(key('인천대교')), [2000, '🛣️ 인천대교: 통행료 2,000원']); assert.equal(T.entry, null, '들어온 기록을 남기지 않음');
assert.deepEqual(await pass(key('인천대교'), -1), [0, ''], '1분 안에 되돌아 나옴'); now += FLAT.again; assert.equal((await pass(key('인천대교'), -1))[0], 2000, '돌아오는 길');
G.st.car.vid = 'suv_ev'; assert.equal((await pass(key('인천공항고속도로')))[0], 2200, '고속도로 전기차 30 %'); assert.equal((await pass(key('천마터널')))[0], 1400, '시가 정하는 터널은 전기차 할인 없음');
G.st.car.vid = 'ambulance'; assert.deepEqual(await pass(key('미시령터널')), [0, '🛣️ 미시령터널: 통행료 면제 차량']);
G.st.car.vid = 'scooter_125'; now += 1e5; assert.match((await pass(key('인천대교')))[1], /이륜차/); assert.deepEqual(await pass(key('산성터널')), [0, '']);
G.st.car.vid = 'sedan_c';
const [east, west] = Object.keys(TOLL_FLAT).filter(k => TOLL_FLAT[k].n === '거가대교');
G.weekday = 6; assert.deepEqual(await pass(east), [8000, '🛣️ 거가대교: 통행료 8,000원 (휴일 할인 20 %)']); now += 10 * 60e3;
assert.deepEqual(await pass(west), [0, ''], '한 번 건너면 한 번만'); now += 10 * 60e3; assert.equal((await pass(west, -1))[0], 8000, '돌아오는 길은 다시'); assert.equal((await pass(east, -1))[0], 0);
G.weekday = 2; G.clockH = () => 7.5; assert.deepEqual(await pass(key('산성터널')), [0, '🛣️ 산성터널: 출퇴근 시간이라 통행료 무료']); assert.match((await pass(key('마창대교')))[1], /2,000원 \(출퇴근 할인 20 %\)/);
for (const k of ['178533.6,264120.2', '148720.8,193106.5', '149965.1,190318.5']) assert.deepEqual(await pass(k), [0, ''], '무료가 된 곳 ' + k);
assert.equal(T.entry, null);
wallet = 100; now += 1e6; G.clockH = () => 12; assert.match((await pass(key('부산항대교')))[1], /1,400원 .*미납/); assert.equal(wallet, 100);
delete G.weekday; now = Date.parse('2026-09-25T03:00Z'); wallet = 1e5; assert.deepEqual(await pass(key('거가대교')), [0, '🛣️ 거가대교: 명절 연휴라 통행료 면제']);
Date.now = real; console.log('toll-flat OK');

// 남산 1, 3호 터널 혼잡통행료(traffic-ext/congestion-toll.js): 실제 터널 자료 위를 양쪽으로 달려, 평일 낮에 도심으로 들어갈 때만 한 번 내는지 본다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTunnels } from '../public/structs/tunnels.js';
import { setGameDay } from '../public/lib/game-day.js';
import { CTOLL, CTOLL_MSG, carToll, passTunnel, tollTime } from '../public/traffic-ext/congestion-toll.js';

// 요금: 승용 2,000원, 경차 반값, 전기차, 택시, 화물, 버스, 긴급차 면제, 이륜차 대상 아님
for (const [id, kind, won] of [[undefined, undefined, 2000], ['sedan_c', 'car', 2000], ['kcar_box', 'car', 1000], ['suv_ev', 'car', 0], ['sedan_mid', 'car', 0],
  ['truck_1t', 'car', 0], ['ambulance', 'car', 0], ['scooter_125', 'moto', 0], ['any', 'bus', 0]]) assert.equal(carToll(id, kind), won, String(id));
// 시간과 방향 (z는 남쪽이 큼)
const S = [0, 100], N = [0, 0], T = '남산3호터널';
assert.ok(tollTime(T, S, N, 7, false) && tollTime(T, S, N, 20.99, false));
assert.ok(!tollTime(T, S, N, 6.99, false) && !tollTime(T, S, N, 21, false) && !tollTime(T, S, N, 12, true), '이른 아침, 밤, 쉬는 날');
assert.ok(!tollTime(T, N, S, 12, false), '도심에서 나갈 때'); assert.ok(!tollTime('남산2호터널', S, N, 12, false));

let won = 9000; const toasts = [], WED = Date.parse('2026-12-23T03:00Z'), XMAS = Date.parse('2026-12-25T03:00Z');
const G = globalThis.__game = { st: { car: { vid: 'sedan_c' } }, clockH: () => 12, toast: m => toasts.push(m), ensureQuests: async () => ({ stats: () => ({ won }), addWon: d => { won += d; } }) };
assert.equal(await passTunnel(T, S, N, WED), 2000); assert.equal(won, 7000); assert.match(toasts.at(-1), /남산3호터널 혼잡통행료 2,000원을 냈어요/);
assert.equal(await passTunnel(T, S, N, XMAS), 0, '성탄절 금요일'); assert.equal(won, 7000);
{ const R = Date.now; Date.now = () => WED; setGameDay('2026-12-27', true); assert.equal(await passTunnel(T, S, N), 0, '게임 날짜 일요일'); setGameDay(null, true); assert.equal(await passTunnel(T, S, N), 2000, '수요일'); Date.now = R; }
won = 500; assert.equal(await passTunnel(T, S, N, WED), 0); assert.equal(won, 500); assert.match(toasts.at(-1), /미납/);
G.st.car.vid = 'suv_ev'; assert.equal(await passTunnel(T, S, N, WED), 0); assert.match(toasts.at(-1), /면제 차량/);

// 실제 터널 자료: 남산 터널 여섯 굴을 두 방향으로 끝까지 달린다
const bin = fs.readFileSync('public/data/road-structures.bin'), realFetch = globalThis.fetch;
const p = { x: 0, y: 0, z: 0 }, st = G.st = { mode: 'drive', car: { pos: p, vid: 'sedan_c' } };
globalThis.fetch = async path => ({ ok: path.endsWith('road-structures.bin'), arrayBuffer: async () => bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length) });
let hook; const api = createTunnels({ assetUrl: f => f, st, streamer: { setHeightHook: f => { hook = f; } } });
await new Promise(r => setTimeout(r, 20)); globalThis.fetch = realFetch;
G.weekday = 3; won = 1e6;
const settle = () => new Promise(r => setTimeout(r, 20));
async function run(P, Y, { step = .7, stop = Infinity } = {}) {
  st.mode = 'fly'; api.update(1 / 30, p); st.mode = 'drive';
  const ext = (a, b, d) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) / l * d, a[1] + (a[1] - b[1]) / l * d]; };
  const Q = [ext(P[0], P[1], 12), ...P, ext(P.at(-1), P.at(-2), 25)], Z = [Y[0], ...Y, Y.at(-1)], before = won; let s = 0, entered = false;
  for (let i = 1; i < Q.length; i++) { const l = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
    for (let d = 0; d < l && s < stop; d += step, s += step) { const f = d / l; p.x = Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * f; p.z = Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * f; p.y = Z[i - 1] + (Z[i] - Z[i - 1]) * f; api.update(1 / 30, p); entered ||= !!api.inside; } }
  assert.ok(entered, 'entered the bore');
  if (stop < Infinity) { p.x += 500; api.update(1 / 30, p); api.update(1 / 30, p); } // 중간에 순간이동
  assert.ok(!api.inside); await settle(); return before - won;
}
const bores = api.tunnels.filter(t => t.t === 2 && /^남산[123]호터널$/.test(t.nm || ''));
assert.equal(bores.length, 6);
for (const t of bores) {
  const south = t.P[0][1] > t.P.at(-1)[1], P = south ? t.P : [...t.P].reverse(), Y = south ? t.Y : [...t.Y].reverse(), due = CTOLL.tunnels.has(t.nm) ? CTOLL.won : 0;
  for (const step of [.3, .7, 1.4]) assert.equal(await run(P, Y, { step }), due, t.nm + ' 도심으로 ' + step);
  assert.equal(await run([...P].reverse(), [...Y].reverse()), 0, t.nm + ' 도심에서');
  assert.equal(await run(P, Y, { stop: 300 }), 0, t.nm + ' 중간에 벗어남');
}
G.weekday = 6; { const t = bores.find(b => b.nm === T), south = t.P[0][1] > t.P.at(-1)[1]; assert.equal(await run(south ? t.P : [...t.P].reverse(), south ? t.Y : [...t.Y].reverse()), 0, '토요일'); }

const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')); for (const k of [...Object.values(CTOLL_MSG), ...CTOLL.tunnels]) assert.ok(en[k], k);
console.log('congestion-toll OK', { bores: bores.length });

// 알바는 일한 몸의 것이다: 근무 중에 몸을 바꾸면 다음 몸이 임금을 받지 않고, 다시 불러와도 같은 날 두 번 일하지 않는다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const SRC = new URL('../public/', import.meta.url);
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k in t ? t[k] : (t[k] = el())), set: (t, k, v) => ((t[k] = v), true), apply: () => el() });
globalThis.document = { baseURI: 'https://economy.test/', createElement: el, body: el(), head: el(), getElementById: () => null, querySelector: () => null };
const bus = new EventTarget(); globalThis.addEventListener = bus.addEventListener.bind(bus); globalThis.removeEventListener = bus.removeEventListener.bind(bus);
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
globalThis.fetch = async u => { try { return new Response(readFileSync(new URL(new URL(u).pathname.slice(1), SRC))); } catch { return new Response(null, { status: 404 }); } };
let now = Date.parse('2026-12-15T12:00:00+09:00'), loop; Date.now = () => now;
globalThis.setInterval = fn => (loop = fn); globalThis.clearInterval = () => {};
const { createEconomy } = await import('../public/economy/economy.js');
let hour = 12, wallet = 0; const citizen = u => ({ n: { uuid: u, age: 30, occupation: '무직', plan: [] }, done: new Set() });
const saved = {}; // 몸의 생활 저장 (life.v1)
const boot = async life => { const G = { st: { pos: { x: 0, z: 0 } }, clockH: () => hour, npc: { life, advClock(m) { hour += m / 60; } }, life: { state: saved, save() {} }, quests: { addWon: w => { wallet += w; } } }; return [G, await createEconomy({ G })]; };
const shop = { name: '한식당', cat: 0, x: 0, z: 0, id: 'FOOD', icon: '', hourly: 11000, hours: 4 };
const minute = () => { for (let i = 0; i < 62; i++) { now += 1000; loop(); } };
let [G, app] = await boot(citizen('a'));
app.takeJob({ ...shop }); loop(); now += 10000; loop();
bus.dispatchEvent(new Event('koop:body-save')); G.npc.life = null; // A가 일하던 중 나의 캐릭터로
minute(); assert.equal(wallet, 0, 'the next body must not receive the wage');
G.npc.life = citizen('a'); app.takeJob({ ...shop }); minute(); minute(); assert.ok(wallet > 0, 'a full shift is paid');
const once = wallet; app.dispose(); hour = 13;
[G, app] = await boot(citizen('a')); // 다시 불러오기: life.done이 새로 생긴다
app.takeJob({ ...shop }); minute(); minute(); assert.equal(wallet, once, 'one shift per game day survives a reload');
G.npc.life.done = new Set(); hour = 11; loop(); app.takeJob({ ...shop }); minute(); minute(); assert.ok(wallet > once, 'the next day allows a shift');
app.dispose(); console.log('[PASS] part-time shifts belong to the body that worked, once per day');
process.exit(0);

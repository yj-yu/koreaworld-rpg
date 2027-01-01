// 경찰이 세운 차와의 이야기 (public/traffic-ext/traffic-stop.js): 경찰관이 내려 창가로 오고, 벌금을 내면 수배가 풀리고, 돌아가 탄다.
// 거부, 답하지 않음, 모자란 돈, 도중에 달아남. 실행: node tests/traffic-stop.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
globalThis.fetch = async u => { const b = fs.readFileSync(new URL('../public/' + String(u).replace(/^.*\/public\//, '').replace(/^\.?\//, ''), import.meta.url)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { createService, TEXTS } = await import('../public/traffic-ext/traffic-stop.js');
const tick = () => new Promise(r => setImmediate(r)), FINE = [0, 30000, 100000];
function world({ won = 1e6, lvl = 2 } = {}) {
  const toasts = [], cards = [], ends = [], scene = new THREE.Scene(); let alive = 0, L = [];
  const body = () => { alive++; return { size: 1, obj: new THREE.Object3D(), dispose() { alive--; }, step() {}, acts: { start: name => ({ g: { name } }) } }; };
  const wanted = { level: lvl, reason: '폭행', clear() { wanted.level = 0; } }, quests = { won, stats: () => ({ won: quests.won }), addWon: w => quests.won + w >= 0 && (quests.won += w, true) };
  const st = { mode: 'drive', pos: { x: 0, y: 0, z: 0 }, car: { pos: { x: 0, y: 0, z: 0 }, yaw: Math.PI, speed: 0 } };
  globalThis.__game = { st, avatar: { makeDouble: async () => body() }, traffic: { wanted, wantedSpec: { fine: FINE } }, fleet: { currentSpec: { kind: 'car', width: 1.9, length: 4.6, mass: 1.5 } }, ensureQuests: async () => quests };
  const ag = { slot: 1, kind: 'police', active: true, spawnN: 3, len: 4.8, wid: 1.9, motion: Object.assign(new Float64Array(14), { 6: -10, 8: 1 }) }, h = { ag, spawn: 3, lvl, over: false };
  const chase = { halt: h, finish(q, paid) { q.over = true; chase.halt = null; ends.push(paid); } };
  const card = async (html, list, pick) => { L = []; const el = { html, list, isConnected: true, pick: i => { el.isConnected = false; pick(i); }, no: () => { for (const f of L) f({ target: { closest: () => true } }); el.isConnected = false; }, addEventListener: (k, f) => L.push(f), remove() { el.isConnected = false; } }; cards.push(el); return el; };
  const S = createService({ THREE, scene, st, toast: s => toasts.push(s), agents: [ag], coll: { push: () => false }, surf: () => 0, pursuit: () => ({ chase }), card });
  const w = { S, st, ag, h, chase, toasts, cards, ends, wanted, quests, scene, async go(sec, until) { for (let i = 0; i < sec * 30 && !until?.(); i++) { S.frame(1 / 30, i / 30, () => {}); if (i % 5 === 0) await tick(); } await tick(); await tick(); return !until || until(); },
    clean() { assert.equal(S.job, null); assert.equal(scene.children.length, 0); assert.equal(alive, 0); assert.ok(ag.motion[2] < 1 && !ag.vacant, '순찰차가 다시 움직일 수 있다'); } };
  return w;
}
{ // 벌금을 낸다
  const w = world(); assert.ok(await w.go(30, () => w.cards.length), '경찰관이 와서 말을 건다'); const m = w.S.job.man;
  assert.ok(w.ag.motion[2] > 1e5, '이야기하는 동안 순찰차는 서 있다'); assert.ok(m.x > .9 && Math.hypot(m.x, m.z) < 2.6, '운전석 창가에 선다'); assert.match(w.cards[0].html, /폭행/); assert.match(w.cards[0].html, /100,000/);
  assert.equal(w.quests.won, 1e6, '고르기 전에는 내지 않는다'); w.cards[0].pick(0); await w.go(.2);
  assert.equal(w.quests.won, 9e5); assert.equal(w.wanted.level, 0); assert.deepEqual(w.ends, [true]); assert.ok(w.toasts.at(-1).includes('안전 운전')); assert.ok(await w.go(40, () => !w.S.job), '돌아가 탄다'); w.clean();
}
{ // 모자라면 있는 만큼, 답하지 않으면 고지서
  const w = world({ won: 4000, lvl: 1 }); await w.go(30, () => w.cards.length); w.cards[0].isConnected = false; await w.go(3); assert.equal(w.quests.won, 0); assert.equal(w.wanted.level, 0); assert.ok(w.toasts.at(-1).includes('4,000')); await w.go(40, () => !w.S.job); w.clean();
}
{ // 거부하면 수배가 남고 체포로 이어진다
  const w = world(); await w.go(30, () => w.cards.length); w.cards[0].no(); await w.go(.2); assert.deepEqual(w.ends, [false]); assert.equal(w.wanted.level, 2); assert.equal(w.quests.won, 1e6); await w.go(40, () => !w.S.job); w.clean();
}
{ // 다가오는 동안 달아난다
  const w = world(); await w.go(30, () => w.S.job?.man?.o.visible); w.h.over = true; w.chase.halt = null; await w.go(40, () => !w.S.job); assert.equal(w.cards.length, 0); assert.equal(w.wanted.level, 2); assert.equal(w.S.stats.fled, 1); w.clean();
}
console.log('traffic-stop ok');

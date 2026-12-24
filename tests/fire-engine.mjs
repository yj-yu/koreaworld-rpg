// 불이 나면 소방차가 와서 소방대원이 끄는 일 (public/traffic-ext/fires.js, fire-crew.js).
// 신고, 도착, 호스 전개, 물, 진압, 옆의 불, 철수, 갈 수 없을 때와 도중에 불이 사라질 때, 건물 불, 몸은 새 인물의 뼈대와 동작으로 본다.
// Run: node tests/fire-engine.mjs
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { personDouble } from './helpers/person-double.mjs';

const three = await import('../src/three-ns.js');          // 게임이 쓰는 THREE: 없는 것을 쓰면 여기서 걸린다
globalThis.__koopLib = { THREE: { ...three } };
let alive = 0;
const avatar = { makeDouble: async (...a) => { const d = personDouble(...a), off = d.dispose; alive++; d.dispose = () => { alive--; off(); }; return d; } };
const scene = new THREE.Scene(), G = globalThis.__game = { avatar, ensureAvatar: async () => avatar, scene, st: { mode: 'walk', pos: { x: 0, y: 0, z: 0 }, car: { pos: { x: 900, y: 0, z: 0 }, yaw: 0, speed: 0 } } };

const { createService, secondsFor } = await import('../public/traffic-ext/fires.js');
const { witness } = await import('../public/life/witness.js');          // 시민이 없는 시험: 안 보이는 사람이 신고한다
const DT = 1 / 20, calls = [], said = [], tended = new Map();
let fires = [], refuse = null, now = 0;
globalThis.__koopWear = { recs: new Map(), fx: null, fires: () => fires.filter(f => f.strength > 0).map(f => ({ ...f })), douse: (id, k) => { const f = fires.find(q => q.id === id); return f ? (f.strength = Math.max(0, f.strength - k)) : 0; }, tend: (id, v) => tended.set(id, v) };
// 가짜 출동: 불 앞 along m 에 10초 뒤 선다
const dispatch = {
  why: '', get now() { return now; },
  call(o) {
    calls.push(o); if (refuse) { dispatch.why = refuse; return null; }
    const ag = { slot: 1, len: 8.4, wid: 2.5, active: true, motion: [0, 0, 0, 0, o.x - 4, 0, o.z - o.along, 0, 1] };
    const r = dispatch.run = { ag, state: 'drive', left: 100, t: 0, plan: {}, base: { name: '신림119안전센터' }, aim() {}, release() { r.end('done'); }, cancel() { r.end('cancel'); }, end(why) { if (r.state === 'over') return; r.state = 'over'; r.why = why; o.onEnd?.(r, why); }, stop() { r.state = 'there'; o.onStop(r); } };
    return r;
  },
};
const ctx = { THREE: three, scene, coll: { push: () => false }, surf: () => 0, agents: [], toast: s => said.push(s), dispatch, G: () => G };
const S = createService(ctx), waits = [], obs = [];
const tick = async (n = 1) => { for (let i = 0; i < n; i++) { now += DT; const r = dispatch.run; if (r?.state === 'drive' && (r.t += DT) > 10) r.stop(); witness.step(DT); S.frame(DT, now, (...a) => obs.push(a)); if (i % 20 === 0) await new Promise(f => setTimeout(f)); } };
const until = async (f, max = 120) => { const t = now; while (!f() && now - t < max) await tick(); assert.ok(f(), 'in time: ' + f); return now - t; };
const phase = p => () => S.crew?.phase === p;

{ // 하늘의 헬기와 먼 불에는 가지 않는다
  fires = [{ id: 'heli', x: 5, y: 80, z: 0, strength: 1, length: 9, aloft: true }, { id: 'far', x: 700, y: 0, z: 0, strength: 1, length: 4.6 }]; await tick(200); assert.equal(calls.length, 0);
}
{ // 터진 차 하나와 옆 차: 신고 뒤 한 대만 와서 차례로 끈다
  const a = { id: 'a', x: 20, y: 0, z: 10, strength: 1, length: 4.6, wrecked: true }, b = { id: 'b', x: 24, y: 0, z: 14, strength: 1, length: 4.6, wrecked: true };
  fires = [a, b]; await tick(200); assert.equal(calls.length, 0, 'nobody has called yet'); await until(() => calls.length); assert.equal(calls[0].kind, 'firetruck'); await tick(2); assert.ok(said[0].includes('신림119안전센터에서'), 'says which station sent it');
  const first = calls[0].x === 20 ? a : b, second = first === a ? b : a; assert.equal(tended.get(first.id), true, 'it keeps burning until somebody comes');
  await until(phase('advance')); assert.equal(S.crew.hose.visible, true); assert.equal(alive, 3, 'three people'); assert.equal(first.strength, 1);
  await until(phase('spray')); const [n, k] = S.crew.crew, d = Math.hypot(n.x - first.x, n.z - first.z); assert.ok(d > 4 && d < 10, 'nozzle at ' + d.toFixed(1) + ' m'); assert.ok(Math.hypot(n.x - k.x, n.z - k.z) < 2.2, 'the second right behind');
  assert.ok(Math.abs(Math.atan2(Math.sin(Math.atan2(first.x - n.x, first.z - n.z) - n.yaw), Math.cos(Math.atan2(first.x - n.x, first.z - n.z) - n.yaw))) < .3, 'faces the fire');
  await tick(40); assert.ok(S.crew.water.visible && first.strength < 1, 'water'); assert.ok(obs.length, 'traffic waits for the crew');
  { const p = S.crew.water.geometry.attributes.position.array, c = S.crew.water.geometry.drawRange.count / 6; let near = 1e9; for (let i = 0; i < c; i++) near = Math.min(near, Math.hypot(p[i * 12] - n.x, p[i * 12 + 2] - n.z)); assert.ok(near < 1.4, 'the jet leaves the nozzle'); for (const v of S.crew.hose.geometry.attributes.position.array) assert.ok(Number.isFinite(v) && v < 500); }
  assert.equal(tended.get(second.id), true, 'the one beside it waits its turn');
  { // 치이면 물이 멎고, 일어나 다시 끈다
    n.down = { vx: 1, vy: 1, vz: 0, spin: 1, t: 0 }; await tick(20); const s = first.strength; await tick(20); assert.equal(first.strength, s, 'no water while down'); await until(() => first.strength < s, 30);
  }
  await until(() => first.strength === 0, 40); assert.equal(calls.length, 1); await until(() => second.strength === 0, 60); assert.equal(S.stats.out, 2);
  await until(phase('back'), 10); await until(() => !S.run, 60); assert.equal(dispatch.run.why, 'done'); assert.equal(alive, 0, 'bodies are given back'); assert.equal(S.crew.hose.visible, false); assert.equal(calls.length, 1, 'one engine');
  assert.ok(said.at(-1).includes('껐습니다')); assert.equal(tended.get(second.id), false);
  await until(() => !S.crew.water.visible, 120);
}
{ // 오는 길에 불이 사라지면 돌아간다
  calls.length = 0; fires = [{ id: 'c', x: 0, y: 0, z: 20, strength: 1, length: 4.6 }]; await until(() => calls.length); await tick(20); fires = []; await tick(20); assert.equal(dispatch.run.state, 'over'); assert.equal(S.run, null);
}
{ // 길이 없으면 몇 번 묻고 놓아준다
  calls.length = 0; refuse = 'no road'; fires = [{ id: 'd', x: 0, y: 0, z: 20, strength: 1, length: 4.6 }]; await until(() => tended.get('d') === false, 120); const n = calls.length; assert.ok(n < 20); await tick(400); assert.equal(calls.length, n, 'does not keep asking'); refuse = null; fires = [];
}
{ // 건물 불(news.js 가 G.fires 에 적는다): 앞면 정면 쪽에 서서 끈다
  calls.length = 0; const f = { id: 'news-1', x: 30, y: 0, z: -30, nx: 0, nz: -1, yaw: Math.PI / 2, length: 5, height: 3.6, strength: 1 }; G.fires = [f]; await until(() => calls.length); await until(phase('spray')); const m = S.crew.crew[0]; assert.ok((m.z - f.z) * f.nz > 3, 'in front of the wall'); await until(() => f.strength === 0, 60); await until(() => !S.run, 60);
}
assert.ok(secondsFor(4.6) > 15 && secondsFor(4.6) < 30 && secondsFor(70) <= 90 && secondsFor(1) >= 9);
S.dispose(); assert.equal(alive, 0); assert.ok(!scene.children.some(o => /fire/.test(o.name)), 'nothing left in the scene');
console.log('[PASS] fire engine: call, hose, water, two fires in turn, knocked over, given up, building fire, back aboard');

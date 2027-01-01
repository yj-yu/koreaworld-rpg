// 일정 따라가기: 집에 온 사람은 문 앞을 맴돌지 않고 머문다. 공원에서는 앞으로 이어 걷는다. 돌아가는 길이 너무 길면 산책하지 않는다.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../public/', import.meta.url).href;
const el = () => {
  const e = { style: {}, classList: { contains: () => false, add() {}, remove() {} }, append() {}, remove() {}, setAttribute() {}, children: [],
    getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }) };
  Object.defineProperty(e, 'innerHTML', { set() { e.firstChild = el(); e.lastChild = el(); } });
  return e;
};
globalThis.document = { baseURI: root, hidden: false, body: el(), head: el(), createElement: el, getElementById: () => null, addEventListener() {}, removeEventListener() {} };
Object.assign(globalThis, { addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, innerWidth: 900, innerHeight: 600, __game: { weekday: 3 },
  getComputedStyle: () => ({ display: 'none' }), CustomEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } } });
globalThis.fetch = async () => ({ ok: false, json: async () => { throw Error('offline'); } });
const { create, strollAhead } = await import('../public/npc/npc-life.js');
const { walker } = await import('../public/nav/nav.js');
const rest = () => new Promise(r => setTimeout(r, 0));

// 폭 6 m로 동서로 뻗은 보도(z -3..3), 그 남쪽 z 8이 차도 가운데
const collider = { push: () => false, kindAt: (x, z) => Math.abs(z) <= 3 ? 2 : 0, sidewalkAt: (x, z) => Math.abs(z) <= 3 ? 0 : -Infinity };
async function live(act, seconds) {
  const goes = [], st = { mode: 'walk', onGround: true, yaw: 0, camYaw: 0, pos: { x: 0, y: 0, z: 0 } };
  const g = { st, keys: new Set(), heightAt: () => 0, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } }, life: { state: { n: { hun: 90, ene: 90, fun: 90, soc: 90, hyg: 90 } } },
    streamer: { collider, root: { children: [] }, nearestRoad: () => ({ x: st.pos.x, z: 8 }) } };
  // 다음 틱에 바로 도착하는 걷기
  const nav = { walker: () => ({ on: false, job: null, stop() {}, step() {}, run() {}, go: async (x, z, o) => { if (Math.hypot(x - st.pos.x, z - st.pos.z) <= o.r) return 'arrived'; goes.push([st.pos.x, st.pos.z, x, z]); st.yaw = Math.atan2(x - st.pos.x, z - st.pos.z); st.pos.x = x; st.pos.z = z; return 'arrived'; } }) };
  const n = { uuid: 'stay', displayName: '진', age: 40, anchors: { home: { lat: 37.5, lon: 127, label: '집' } }, plan: [[0, 24, act, 'home']] };
  let button; document.body.append = e => { button = e; };
  const lx = create({ g, nav, data: JSON.parse(readFileSync(new URL('../public/data/npc/life.json', import.meta.url))), ui: { ak: {} }, active: () => [], find: () => null });
  const ctx = { ff: 0, n, b: n.plan[0], an: n.anchors.home, tx: 0, tz: 0, d: 0, h: 14, done: true, fin() {}, adv() {}, orders: null };
  lx.step(.1, ctx);
  button.onclick();
  for (let t = 0; t < seconds; t += .1) { lx.step(.1, { ...ctx, d: Math.hypot(st.pos.x, st.pos.z) }); await rest(); }
  const on = lx.on;
  lx.end();
  return { goes, st, on };
}

{
  const { goes, st, on } = await live('home_rest', 150);
  assert.ok(on);
  assert.equal(goes.length, 0, 'someone at home must not wander round the door: ' + goes.length + ' walks');
  assert.ok(Math.abs(st.yaw) < .05, 'and stands facing the street');
}
{
  const { goes } = await live('park_leisure', 60);
  assert.ok(goes.length > 3, 'a walk in the park goes on');
  let back = 0;
  for (let i = 1; i < goes.length; i++) {
    const [a, b, c, d] = goes[i - 1], [e, f, g, h] = goes[i];
    assert.ok(Math.hypot(g - e, h - f) >= 15, 'in long legs, not a few metres at a time');
    if ((c - a) * (g - e) + (d - b) * (h - f) < 0) back++;
  }
  assert.ok(back <= Math.ceil(goes.length / 3), 'and turns round only now and then: ' + back + ' of ' + goes.length);
}
{
  const g = { st: { pos: { x: 0, y: 0, z: 0 } }, heightAt: () => 0, streamer: { collider } };
  const [east] = strollAhead(g, Math.PI / 2);
  assert.ok(east.x > 40 && Math.abs(east.z) < 1, 'straight on along the pavement first');
  const wall = { ...collider, sidewalkAt: (x, z) => x < 10 ? collider.sidewalkAt(x, z) : -Infinity };
  const [west] = strollAhead({ ...g, streamer: { collider: wall } }, Math.PI / 2);
  assert.ok(west.x < -15, 'turn round where the pavement ends');
}
// 높이 60 m 담장 너머 10 m: 산책 목적지로는 가지 않는다. 가야 하는 곳이면 돌아서 간다
{
  const wall = { x0: 4, x1: 6, z0: -30, z1: 30, pts: [4, -30, 6, -30, 6, 30, 4, 30] };
  const game = () => ({ st: { mode: 'walk', pos: { x: 0, y: 0, z: 0 }, camYaw: 0 }, keys: new Set(), heightAt: () => 0, streamer: { collider: { byChunk: new Map([['0,0', [wall]], ['0,-1', [wall]]]), extra: [] } } });
  const a = walker(game(), { budget: 1e9 });
  assert.equal(await a.go(10, 0, { detour: 1.6 }), 'failed', 'a stroll does not go all the way round a wall');
  const b = walker(game(), { budget: 1e9 }), trip = b.go(10, 0, {});
  for (let i = 0; i < 100 && !b.job?.pts; i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(b.job?.pts?.length > 2, 'an errand still does');
  b.stop(); assert.equal(await trip, 'stopped');
}
// 걷는 동안 청크가 새로 실려도, 걷던 길이 그대로 열려 있으면 되돌아서지 않는다. 길이 막혔을 때만 바꾼다
for (const blocked of [false, true]) {
  const st = { mode: 'walk', pos: { x: 0, y: 0, z: 0 }, camYaw: Math.PI }, keys = new Set(), byChunk = new Map([['0,0', []], ['0,-1', []]]);
  const g = { st, keys, heightAt: () => 0, streamer: { collider: { byChunk, extra: [] } } };
  const w = walker(g, { budget: 1e9, pace: true }); let result;
  void w.go(0, 40, { r: 2 }).then(r => { result = r; });
  const wall = { x0: -8, x1: 5, z0: 20, z1: 22, pts: [-8, 20, 5, 20, 5, 22, -8, 22] };
  let back = 0, far = 0, stops = 0;
  for (let f = 0; f < 1800 && !result; f++) {
    if (f % 90 === 60) for (const k of byChunk.keys()) byChunk.set(k, blocked ? [wall] : []); // 같은 내용이라도 새 객체
    w.step(1 / 30);
    if (keys.has('KeyW')) { const x = -Math.sin(st.camYaw) * 1.4 / 30, z = -Math.cos(st.camYaw) * 1.4 / 30; st.pos.x += x; st.pos.z += z; if (z < -.005) back++; } else if (st.pos.z > 1) stops++;
    far = Math.max(far, Math.abs(st.pos.x));
    if (f % 3 === 0) await new Promise(r => setTimeout(r, 1));
  }
  assert.equal(result, 'arrived');
  assert.equal(back, 0, 'never walks back');
  assert.ok(stops < 20, 'does not stop for each new chunk: ' + stops);
  assert.ok(blocked ? far > 4 : far < 1.5, 'goes round a new wall only: ' + far);
}
// 집 안의 하루 (life-home.mjs). 전역 문서를 따로 꾸미므로 다른 프로세스에서 돌린다
execFileSync(process.execPath, [fileURLToPath(new URL('./life-home.mjs', import.meta.url))], { stdio: 'inherit' });
console.log('life-stay ok');
process.exit(0);

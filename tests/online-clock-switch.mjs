// node tests/online-clock-switch.mjs
// 27차 비평: 함께하기를 켜고(서버 없음) 끄면 시계가 실제 시각과 혼자 시계 사이를 오가며 1분에 게임 24시간이 쌓였다.
//   시계 출처가 바뀌는 것은 건너뛰기가 아니다: gameTime, syncDay, 하루 마감, 연결 중 시계를 본다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gameTime, syncDay, dayTurn, lifeHour } from '../public/npc/daily-life.js';

const saved = globalThis.__game;
const g = { online: {} };
try {
  globalThis.__game = g;
  // 혼자 19:22에서 1분(실제) 동안 놀다가 함께하기에 들어가(14:16, 실제 시각) 다시 나온다.
  const S = { simClockH: 19.37 }, life = { done: new Set(['a']) };
  let h = lifeHour(S, 0); syncDay(life, h); dayTurn(life);
  const gt0 = life.gt || 0, done0 = life.done;
  for (let i = 0; i < 30; i++) { h = lifeHour(S, 1); syncDay(life, h); }
  g.online.hour = 14.27;                                   // 방에 들어감: 뒤로 5시간
  for (let i = 0; i < 30; i++) { g.online.hour += 1 / 3600; h = lifeHour(S, 1); syncDay(life, h); }
  assert.ok(life.srcJump, '입장은 출처 바뀜으로 표시한다');
  delete g.online.hour;                                    // 나옴: 앞으로 5시간
  h = lifeHour(S, 1); syncDay(life, h);
  const dg = (life.gt || 0) - gt0;
  assert.ok(dg >= 0 && dg < 1, `출처 바뀜은 게임 시간 0으로 센다 (쌓인 ${dg.toFixed(2)}시간)`);
  assert.equal(life.done, done0, '입장과 이탈로 일과 완료를 초기화하지 않는다');
  assert.equal(dayTurn(life), false, '1분 사이에 하루 마감(주거비)이 다시 오지 않는다');
  assert.ok(Math.abs(h - (19.37 + 31 / 90)) < 1e-6, '혼자 시계는 나온 자리에서 이어진다');

  // 같은 출처 안의 흔들림과 앞으로 건너뛰기는 예전처럼 센다.
  const l2 = {};
  gameTime(l2, 10, false); gameTime(l2, 9.9, false); assert.ok(Math.abs(l2.gt + .1) < 1e-9);
  gameTime(l2, 16, false); assert.ok(Math.abs(l2.gt - 6) < 1e-9);
  gameTime(l2, 12, true); assert.ok(Math.abs(l2.gt - 6) < 1e-9, '혼자 > 실제: 0');
  gameTime(l2, 12.5, true); assert.ok(Math.abs(l2.gt - 6.5) < 1e-9);
  gameTime(l2, 20, false); assert.ok(Math.abs(l2.gt - 6.5) < 1e-9, '실제 > 혼자: 0');
} finally {
  if (saved === undefined) delete globalThis.__game; else globalThis.__game = saved;
}

// 연결 중(conn)에는 시계를 바꾸지 않고, 실제로 방에 들어간 뒤에만. 10초 안에 못 들어가면 알린다.
const on = readFileSync(new URL('../public/online/univ-online.js', import.meta.url), 'utf8');
assert.match(on, /get inSession\(\) \{ return joined && state !== 'offline'; \}/);
assert.match(on, /state = 'online'; joined = true;/);
assert.match(on, /setTimeout\(\(\) => \{ failT = -1; if \(!joined && state === 'connecting'\) toast/);
const src = readFileSync(new URL('../src/univ-online.js', import.meta.url), 'utf8');
assert.match(src, /live\.inSession \?\? live\.status\(\)\.state === 'online'/);
const life = readFileSync(new URL('../public/life/life.js', import.meta.url), 'utf8');
assert.match(life, /if \(on !== lastOn\) \{ lastSh = NaN; lastOn = on; \}/, '욕구도 출처가 바뀐 걸음은 0시간');
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
console.log('OK: Together clock switch is not a skip; clock waits for an actual join; failure notice');

// 30차 비평: 실패 알림이 세션에 한 번뿐이었다. 누를 때마다(시도마다) 10초 안에 한 번, 같은 시도 안 재시도에서는 다시 띄우지 않는다.
//   첫 안내 카드가 떠 있어도 보이게 누른 일의 답(pri true)으로 보낸다. 끌 때도 짧은 글.
{
  assert.ok(en['⚠️ 함께하기 서버에 연결하지 못했어요 ({0}번째 시도). 혼자 계속하며 다시 시도해요']);
  assert.ok(en['🌐 함께하기 서버에 연결 중이에요...']);
  assert.match(src, /status\(\)\.state === 'offline'\) onToast\?\.\('🌐 함께하기 서버에 연결 중이에요\.\.\.', true\)/, 'connecting text within a second of the press, before the module arrives');
  const element = () => { const e = { style: {}, dataset: {}, hidden: false, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild(c) { e.children.push(c); return c; }, append() {}, remove() {}, addEventListener() {}, setAttribute(k, v) { e[k] = v; }, querySelector: () => null, focus() {}, blur() {} }; return e; };
  const timers = [];
  const saved = { document: globalThis.document, location: globalThis.location, WebSocket: globalThis.WebSocket, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, addEventListener: globalThis.addEventListener, localStorage: globalThis.localStorage };
  const btn = element();
  globalThis.document = { getElementById: id => (id === 'mb-net' ? null : element()), body: element(), head: element(), createElement: element, addEventListener() {}, hidden: false };
  globalThis.location = { href: 'http://localhost/' };
  globalThis.addEventListener = () => {};
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  const sockets = [];
  globalThis.WebSocket = class { constructor() { sockets.push(this); this.readyState = 0; } close() { this.readyState = 3; } send() {} };
  globalThis.setTimeout = (fn, ms) => { const t = { fn, ms, on: true }; timers.push(t); return t; };
  globalThis.clearTimeout = t => { if (t && typeof t === 'object') t.on = false; };
  const toasts = [];
  try {
    const { createOnline } = await import('../public/online/univ-online.js');
    const THREE = await import('three');
    const online = createOnline({ THREE, scene: { add() {}, remove() {} }, st: { mode: 'walk', pos: { x: 0, y: 0, z: 0 } }, toast: (m, p) => toasts.push([m, p]), btn,
      PP: () => ({ get: () => ({ id: 'synthetic', name: 'Tester' }), set() {} }), WORLD_ID: 'seoulworld-rpg', SERVER: 'wss://blocked.invalid/', COLORS: ['#778899'], OKEY: 'test', cleanRoom: r => r, makePerson: () => new THREE.Group() });
    // 8초 실패 알림 타이머만 돌린다 (재시도 타이머와 구분)
    const fire = () => { for (const t of timers.splice(0)) if (t.on && t.ms === 8e3) t.fn(); };
    const fails = () => toasts.filter(([m]) => m.startsWith('⚠️ 함께하기 서버에 연결하지 못했어요'));
    online.button();                                   // 1번째 시도
    assert.equal(online.status().state, 'connecting');
    assert.equal(btn.dataset.st, 'conn');
    fire();
    assert.equal(fails().length, 1, 'first attempt: one notice');
    assert.equal(fails()[0][1], true, 'the notice is the answer to a press (not held back by the guide card)');
    assert.match(fails()[0][0], /1번째 시도/);
    for (let k = 0; k < 3; k++) {                      // 같은 시도 안의 재시도: 소켓이 닫히면 잠시 뒤 다시 붙는다
      sockets.at(-1).onclose({});
      for (const t of timers.splice(0)) if (t.on && t.ms !== 8e3) t.fn();
      fire();
    }
    assert.equal(fails().length, 1, 'retries within an attempt do not repeat the notice');
    online.button();                                   // 연결 중에 누르면 끈다
    assert.equal(online.status().state, 'offline');
    assert.ok(toasts.some(([m, p]) => m === '🔌 함께하기를 껐어요. 혼자 하기' && p === true), 'turning off says so');
    online.button();                                   // 2번째 시도: 다시 알린다
    fire();
    assert.equal(fails().length, 2, 'every attempt gets its own notice');
    assert.match(fails()[1][0], /2번째 시도/);
    assert.ok(sockets.length >= 5);
  } finally {
    for (const [k, v] of Object.entries(saved)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
  }
  console.log('OK: Together connecting text, one failure notice per attempt, off notice');
}

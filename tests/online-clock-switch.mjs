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
assert.ok(en['⚠️ 함께하기 서버에 연결하지 못했어요. 혼자 계속하며 다시 시도해요']);
console.log('OK: Together clock switch is not a skip; clock waits for an actual join; failure notice');

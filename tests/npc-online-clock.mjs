// node tests/npc-online-clock.mjs
import assert from 'node:assert/strict';
import { advanceLife, lifeHour, syncDay, hourSeconds, SECONDS_PER_HOUR } from '../public/npc/daily-life.js';
import { schedulePace } from '../public/npc/pace.js';
import { createPace } from '../public/npc/will.js';

const S = { simClockH: 20 }, life = { done: new Set(['breakfast']) };
const g = { online: {}, st: { mode: 'walk', pos: { x: 0, y: 0, z: 0 } }, life: { state: { n: { ene: 75 } } } };
const saved = globalThis.__game;
try {
  globalThis.__game = g;
  const pace = createPace(g, SECONDS_PER_HOUR);
  const commute = () => pace(6, { n: {}, b: [8, 9, 'commute_transit'], h: 8 }, { ph: 'go', q: { plan: 1 } }, { canRun: true, remaining: 140 }, []);
  const citizen = { hs0: 3, spd: 1.4 };
  const rush = () => { schedulePace(citizen, [8, 9, 'commute_transit'], 8.9, 160); return citizen._brisk; };

  assert.equal(lifeHour(S, 90), 21);
  const today = syncDay(life, 21);
  assert.ok(commute() && rush());
  g.online.hour = 1;
  assert.equal(hourSeconds(), 3600);
  assert.equal(lifeHour(S, 90), 1);
  assert.equal(syncDay(life, 1), today, '입장으로 일과 보상을 초기화하지 않는다');
  assert.ok(!commute() && !rush(), '같은 시민의 도보 140m는 현실 한 시간 안에 충분하다');
  advanceLife(S, 30);
  assert.equal(S.simClockH, 21);
  assert.equal(lifeHour(S, .016), 1);
  g.online.hour += 90 / 3600;
  assert.equal(lifeHour(S, .016), 1.025, '백그라운드 복귀 시 실제 경과 시간 사용');
  g.online.hour = 23.99;
  syncDay(life, g.online.hour);
  g.online.hour = 0;
  assert.equal(lifeHour(S, 3), 0);
  const next = syncDay(life, 0);
  assert.notEqual(next, today);
  assert.equal(next.size, 0);
  assert.equal(syncDay(life, 0), next);
  delete g.online.hour;
  assert.equal(lifeHour(S, 0), 21);
  assert.equal(syncDay(life, 21), next);
  assert.ok(commute() && rush());
  advanceLife(S, 30);
  assert.equal(lifeHour(S, 90), 22.5);
} finally {
  if (saved === undefined) delete globalThis.__game;
  else globalThis.__game = saved;
}
console.log('OK: NPC multiplayer clock, midnight, pace, solo restore');

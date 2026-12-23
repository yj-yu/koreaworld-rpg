// 바람이 세면 여객선, 카페리가 항구에 묶인다 (ferries.js gale): 실황 바람 11 m/s 이상(풍랑주의보 바다 14 m/s의 육지 대용, 추정), 고른 날씨 강풍
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const F = await import('../public/traffic-ext/ferries.js');
assert.equal(F.gale(null), false);
assert.equal(F.gale({ liveOn: true, liveData: { windSpeedMs: 4 }, mode: 'clear' }), false);
assert.equal(F.gale({ liveOn: true, liveData: { windSpeedMs: 12.5 }, mode: 'wind' }), true);
assert.equal(F.gale({ liveOn: true, liveData: { windSpeedMs: 9 }, mode: 'wind' }), false, '실황 강풍 모드(8.5 m/s~)라도 11 m/s 아래는 운항');
assert.equal(F.gale({ liveOn: false, liveData: { windSpeedMs: 2 }, mode: 'wind' }), true, '고른 강풍');
assert.equal(F.gale({ liveOn: false, liveData: { windSpeedMs: 20 }, mode: 'rain' }), false, '고른 날씨가 바람이 아니면 실황 바람은 안 봄');
assert.match(readFileSync(new URL('../public/traffic-ext/ferries.js', import.meta.url), 'utf8'), /ok = inService\(h\) && !gale\(\) && !fogHold\(\)/);
// 안개: 시정 1 km 미만 운항 통제(VTS)
assert.equal(F.fogHold(null), false);
assert.equal(F.fogHold({ liveOn: true, liveData: { visM: 800 } }), true);
assert.equal(F.fogHold({ liveOn: true, liveData: { visM: 5000 } }), false);
assert.equal(F.fogHold({ liveOn: true, liveData: { visM: null }, foggy: true }), true, '안개 코드');
assert.equal(F.fogHold({ liveOn: false, liveData: { visM: 300 }, foggy: false }), false, '고른 날씨는 실황 안 봄');
// 운항 시각: 게임 시계 먼저, 다음 __game.hour, 없으면 한국 시각
assert.equal(F.ferryHour({ clockH: () => 23.5, hour: 12 }), 23.5);
assert.equal(F.ferryHour({ hour: 12 }), 12);
assert.equal(F.ferryHour({ clockH: () => undefined, hour: 26 }), 2);
assert.equal(F.ferryHour(null, Date.UTC(2026, 11, 13, 15, 30)), .5, 'UTC 15:30 = KST 0:30');
assert.match(readFileSync(new URL('../public/traffic-ext/ferries.js', import.meta.url), 'utf8'), /const hour = \(\) => ferryHour\(G\(\)\);/);
console.log('ferry-gale OK');
// 평년 날씨(climOn)의 센 바람(태풍)도 묶음, 평소 바람은 운항
{ const { gale: g2 } = await import('../public/traffic-ext/ferries.js');
  if (!g2({ climOn: true, mode: 'rain', liveData: { windSpeedMs: 15 } })) throw Error('climate typhoon wind holds the ferries');
  if (g2({ climOn: true, mode: 'clear', liveData: { windSpeedMs: 4 } })) throw Error('climate calm sails');
  console.log('ferry gale climate OK'); }

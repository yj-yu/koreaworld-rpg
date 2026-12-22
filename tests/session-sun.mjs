// 함께 하기(서버 시각) 하늘도 그 자리 실제 해 시각으로: src/session-time.js phase, main.js가 lib/sun-times.js sunPhase를 넘김
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sessionTime, seoulHour, fixedPhase } from '../src/session-time.js';
import { sunPhase, sunTimes } from '../public/lib/sun-times.js';

const run = (t0, hours, lat, lon, phase) => {
  let now = t0; const out = [];
  const game = { online: { get hour() { return seoulHour(now); } }, env: { tod: 'noon', pinnedTod: '', pinTod() {}, syncTime(id) { this.tod = id; } } };
  const sync = sessionTime(game, phase && (h => phase(h, lat, lon, now)));
  for (const h of hours) { now = t0 + h * 36e5; sync(); out.push(game.env.tod); }
  return out;
};
const dec = Date.UTC(2026, 11, 12, 15), jun = Date.UTC(2026, 5, 20, 15); // 그 날 KST 0시
// 겨울 서울: 해가 17시 15분쯤 지니 18시는 밤 (고정 경계로는 노을)
const s = sunTimes(37.5665, 126.978, dec + 12 * 36e5);
assert.ok(s.set > 17 && s.set < 17.5, 'Seoul December sunset ' + s.set);
assert.deepEqual(run(dec, [18], 37.5665, 126.978, sunPhase), ['night']);
assert.deepEqual(run(dec, [18], 37.5665, 126.978, null), ['sunset']);
// 여름 서울: 19시 40분 지나 해 지니 19.6시는 아직 노을 (고정 경계로는 밤)
assert.deepEqual(run(jun, [19.6], 37.5665, 126.978, sunPhase), ['sunset']);
assert.equal(fixedPhase(19.6), 'night');
// 겨울 아침 7시: 해 뜨기 전(7시 40분쯤)이라 밤, 서쪽(목포)이 동쪽(강릉)보다 늦게 밝음
assert.deepEqual(run(dec, [6.75], 37.5665, 126.978, sunPhase), ['night']);
assert.ok(sunTimes(34.81, 126.39, dec).rise > sunTimes(37.75, 128.9, dec).rise, 'west rises later');
// 해 시각을 못 받으면(또는 이상한 값이면) 고정 경계
assert.deepEqual(run(dec, [6.49, 6.5, 10, 17, 19.5], 0, 0, () => null), ['night', 'morning', 'noon', 'sunset', 'night']);
assert.deepEqual(run(dec, [12], 0, 0, () => { throw new Error('x'); }), ['noon']);
// main.js 배선
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.match(main, /new URL\('lib\/sun-times\.js', D\.baseURI\)\.href\)\.then\(m => \{ sunPh = m\.sunPhase; \}/);
assert.match(main, /sessionTime\(G, h => \{ const ll = sunPh && toLL\(P\.x, P\.z\); return ll && sunPh\(h, ll\[0\], ll\[1\]\); \}\)/);
console.log('session-sun OK');

// 문화가 있는 날 영화 할인 (lib/shop-hours.js cultureDay): 2026-05부터 매달 둘째, 마지막 수요일 17~21시 성인 10,000원, 청소년 8,000원.
// 그 전은 마지막 수요일 7,000원. 관람료 셈(lib/cinema-fare.js)이 씀, 시험은 tests/cinema-fare.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cultureDay, CULTURE_DAY } from '../public/lib/shop-hours.js';
const at = (y, m, d) => Date.UTC(y, m - 1, d, 3); // 그날 정오 KST
// 2026-12: 수요일 2, 9, 16, 23, 30 -> 둘째 9일, 마지막 30일
assert.deepEqual(cultureDay(18, at(2026, 12, 9), null), { adult: 10000, youth: 8000 });
assert.deepEqual(cultureDay(18, at(2026, 12, 30), null), { adult: 10000, youth: 8000 });
assert.equal(cultureDay(18, at(2026, 12, 2), null), null, '첫째 수요일 아님');
assert.equal(cultureDay(18, at(2026, 12, 16), null), null, '셋째 아님');
assert.equal(cultureDay(16.9, at(2026, 12, 9), null), null, '17시 전');
assert.equal(cultureDay(21, at(2026, 12, 9), null), null, '21시부터 아님');
assert.equal(cultureDay(18, at(2026, 12, 10), null), null, '목요일');
// 2026-03 (확대 전): 마지막 수요일 25일만 7,000원
assert.deepEqual(cultureDay(18, at(2026, 3, 25), null), { adult: 7000, youth: 7000 });
assert.equal(cultureDay(18, at(2026, 3, 11), null), null);
// 요일 고정 점검에서는 끔
assert.equal(cultureDay(18, at(2026, 12, 9), 3), null);
assert.equal(CULTURE_DAY.at(-1)[0], '2026-05-01');
// 배선
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
assert.ok(J.menu && JSON.stringify(J.menu).includes('영화 관람권'));
console.log('culture-day ok');
// 뉴스: 그 수요일엔 전국 소식(시도 없음) 하나
{
  const { dayEvents } = await import('../public/news/news.js');
  const rd = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
  const EJ = rd('../public/data/news/events.json'), PU = rd('../public/data/news/pulse.json');
  const g0 = globalThis.__game; globalThis.__game = {};
  const c9 = dayEvents(at(2026, 12, 9), EJ, PU).filter(e => e.k === 'cult');
  assert.equal(c9.length, 1); assert.ok(!c9[0].sd, '전국'); assert.match(c9[0].b, /10,000/);
  assert.equal(dayEvents(at(2026, 12, 16), EJ, PU).filter(e => e.k === 'cult').length, 0);
  globalThis.__game = g0;
  console.log('culture-day news ok');
}
// 휴대폰 시민 글(feed.js J.n[e.k]): 문화가 있는 날 소식에 붙는 글
{
  const F = JSON.parse(fs.readFileSync(new URL('../public/data/phone-feed.json', import.meta.url), 'utf8'));
  assert.ok(F.n.cult?.length >= 3);
  assert.match(fs.readFileSync(new URL('../public/phone/feed.js', import.meta.url), 'utf8'), /pool = J\.n\[e\.fk\] \|\| J\.n\[e\.k\] \|\| J\.n\.def/);
  console.log('culture-day feed ok');
}

// 영화 관람료 (lib/cinema-fare.js): 나이, 요일, 조조, 문화가 있는 날. 가게 카드와 시민의 의지가 같은 셈을 쓴다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TICKET, cinemaWeekend, cinemaWon } from '../public/lib/cinema-fare.js';
const at = (y, m, d) => Date.UTC(y, m - 1, d, 3); // 그날 정오 KST
const won = (t, h, age) => cinemaWon(TICKET, { age, h }, t, null);
const THU = at(2026, 12, 3), FRI = at(2026, 12, 4), SAT = at(2026, 12, 5), SUN = at(2026, 12, 6), MON = at(2026, 12, 7), WED2 = at(2026, 12, 9), HOL = at(2027, 3, 1);
// 주말 요금: 금, 토, 일, 공휴일
assert.deepEqual([THU, FRI, SAT, SUN, MON, HOL].map(t => cinemaWeekend(t, null)), [false, true, true, true, false, true]);
assert.deepEqual([1, 4, 5, 6, 0].map(w => cinemaWeekend(THU, w)), [false, false, true, true, true], '점검에서 정한 요일');
// [조조, 낮] x [어른, 청소년, 우대]
const row = t => [9.9, 10].map(h => [30, 16, 65].map(a => won(t, h, a)));
assert.deepEqual(row(THU), [[10000, 8000, 7000], [14000, 11000, 7000]]);
assert.deepEqual(row(SAT), [[11000, 9000, 7000], [15000, 12000, 7000]]);
assert.deepEqual([18, 19, 64, null, undefined, NaN].map(a => won(THU, 14, a)), [11000, 14000, 14000, 14000, 14000, 14000], '나이 경계, 모르면 어른');
assert.equal(won(THU, 0.5, 30), 14000, '자정 뒤는 조조가 아니다');
// 문화가 있는 날 17~21시. 우대가 더 싸면 우대
assert.deepEqual([30, 16, 70].map(a => won(WED2, 18, a)), [10000, 8000, 7000]);
assert.equal(won(WED2, 14, 30), 14000);
assert.equal(cinemaWon('팝콘 콤보', { age: 30, h: 14 }, THU, null), null);
// 배선: 값은 한 곳에서
const rd = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8'), J = JSON.parse(rd('../public/data/city-interact.json'));
assert.equal(J.menu.cinema[0][0], TICKET);
for (const k of ['dayPrice', 'timePrice', 'cultureDay']) assert.ok(!(k in J), k);
assert.match(rd('../public/interact/city-interact.js'), /\?\? cinemaWon\(name, who\)/);
assert.match(rd('../public/npc/will.js'), /cinemaWon\(name, \{ age: n\.age, h \}\)/);
console.log('cinema-fare ok');

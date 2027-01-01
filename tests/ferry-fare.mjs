// What one passenger pays on the coastal ferries (public/harbours/fare.js) against published fares of 2026, the resident fares and the wallet log.
// Run: node tests/ferry-fare.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LINES } from '../public/harbours/ports.js';
import { ferryFare, ferryAge } from '../public/harbours/fare.js';
import { logSpend, recentSpend } from '../public/lib/spend-log.js';
const L = id => LINES.find(l => l.id === id), won = (l, e, n, o) => ferryFare(typeof l === 'string' ? L(l) : l, e, n, o).won, seoul = age => ({ age, region: '서울 마포구' });
const near = (a, b, m) => assert.ok(Math.abs(a - b) <= 100, `${m}: ${a}, published ${b}`), rest = { rest: true };

// published: Incheon to Baengnyeong, Korea Pride 71,700 (weekend 78,700) and Korea Princess 66,500 by age and day
assert.equal(won('baengnyeong', 0, seoul(40)), 71700); near(won('baengnyeong', 0, seoul(40), rest), 78700, 'weekend');
const princess = { ...L('baengnyeong'), fare: 66500 };
for (const [age, wd, we] of [[40, 66500, 73000], [16, 60000, 65800], [70, 53500, 58700], [8, 33250, 36450]]) { near(won(princess, 0, seoul(age)), wd, `${age} weekday`); near(won(princess, 0, seoul(age), rest), we, `${age} weekend`); }
// Incheon to Jawol: 20,800 out with the terminal fee, 19,300 back without it
for (const [age, out, back] of [[40, 20800, 19300], [16, 18900, 17400], [70, 17000, 15500], [8, 10450, 9700]]) { near(won('jawol', 0, seoul(age)), out, `Jawol ${age}`); near(won('jawol', 1, seoul(age)), back, `Jawol back ${age}`); }

// ages: a baby is free, no age or no citizen pays as an adult
assert.deepEqual([0, 1, 11, 12, 18, 19, 64, 65, null, undefined].map(ferryAge), ['baby', 'child', 'child', 'youth', 'youth', 'adult', 'adult', 'elder', 'adult', 'adult']);
assert.equal(won('ulleung', 0, seoul(0)), 0); assert.equal(won('ulleung', 0, null), 78000);

// residents of Incheon: 1,500, 1,050 and 600 won on the island lines of Incheon, both ways and at weekends, nowhere else
for (const region of ['인천 강화군', '인천광역시 중구']) for (const id of ['baengnyeong', 'jawol', 'jangbong']) for (const e of [0, 1]) for (const o of [{}, rest])
  assert.deepEqual([40, 16, 70, 8].map(age => won(id, e, { age, region }, o)), [1500, 1050, 1500, 600]);
assert.deepEqual(ferryFare(L('jawol'), 0, { age: 30, region: '인천 남동구' }), { won: 1500, who: 'incheon' });
assert.equal(ferryFare(L('ulleung'), 0, { age: 30, region: '인천 남동구' }).who, null);
// Ulleung 7,000 both ways; Pohang 20 % and 10 % from 2026-12-23, or the discount by age if that is larger
assert.deepEqual(ferryFare(L('ulleung2'), 1, { age: 50, region: '경북 울릉군' }), { won: 7000, who: 'ulleung' });
const pohang = age => ({ age, region: '경상북도 포항시 남구' });
assert.equal(won('ulleung', 0, pohang(40), { day: '2026-12-22' }), 78000); assert.deepEqual(ferryFare(L('ulleung'), 0, pohang(40), { day: '2026-12-23' }), { won: 62700, who: 'pohang' });
assert.equal(won('ulleung', 0, pohang(40), { day: '2026-12-26', ...rest }), won('ulleung', 0, seoul(16), rest), '10 % at weekends, like a student');
assert.equal(ferryFare(L('ulleung'), 0, pohang(8), { day: '2026-12-26' }).who, null, 'a child already pays half');

// the short crossing has no weekend surcharge, the cruise ship one price; no fare is ever odd
assert.equal(won('jangbong', 0, seoul(40), rest), 3400); assert.equal(won('cruise', 0, seoul(8), rest), 260000);
for (const l of LINES) for (const e of [0, 1]) for (const age of [null, 0, 5, 15, 40, 80]) for (const o of [{}, rest]) { const w = won(l, e, seoul(age), o); assert.ok(Number.isInteger(w) && w % 100 === 0 && w >= 0 && w <= l.fare * 1.1 + 100, `${l.id} ${w}`); }

// the harbour charges this fare at the counter and on board, and the wallet app lists it
const src = fs.readFileSync('public/harbours/runtime.js', 'utf8');
assert.ok(!/P\.l\.fare/.test(src), 'no flat fare left in the runtime'); assert.equal((src.match(/fareOf\(P\)/g) || []).length, 3);
const m = new Map(), box = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
assert.ok(logSpend('⛴️', '여객선 승선권', 1500, Date.UTC(2026, 11, 26), box)); assert.deepEqual(recentSpend(1, box)[0].slice(1), ['⛴️', '여객선 승선권', 1500]);
console.log('[PASS] ferry fares by age, day and home');

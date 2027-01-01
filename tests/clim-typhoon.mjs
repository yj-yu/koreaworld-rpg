// 평년 날씨 태풍(public/app-ext/weather.js climTyphoon): 해마다 평년 수(기상청 1991~2020 영향 태풍 6~10월 3.4개)만큼, 남쪽이 세고
// 북쪽은 늦게, 그동안 비(wetAt), 비 세기(climRainMm), 바람(climWind)이 커짐. 추정 모형
// Run: node tests/clim-typhoon.mjs
import assert from 'node:assert/strict';
const W = await import(new URL('../public/app-ext/weather.js', import.meta.url).href);
let n = 0; const byM = new Array(12).fill(0);
for (let y = 2025; y < 2325; y++) for (const e of W.typhoons(y)) { n++; byM[new Date(e.t0 + 9 * 36e5).getUTCMonth()]++; assert.ok(e.sev >= .55 && e.sev <= 1); }
const per = n / 300; assert.ok(per > 3 && per < 3.8, 'about 3.4 a year: ' + per);
assert.equal(byM.slice(0, 5).concat(byM.slice(10)).reduce((a, b) => a + b, 0), 0, 'June to October only');
assert.ok(byM[7] > byM[8] && byM[6] > byM[8] && byM[8] > byM[5] && byM[5] > byM[9], 'August most, then July, September: ' + byM.slice(5, 10));
assert.deepEqual(W.typhoons(2028), W.typhoons(2028), 'same every call');
const e = W.typhoons(2028)[0], peak = la => e.t0 + (W.TY_H / 2 + (la - W.TY_LAT0) * W.TY_LAG) * 36e5;
const kJ = W.climTyphoon(peak(33.5), 33.5), kB = W.climTyphoon(peak(35.1), 35.1), kS = W.climTyphoon(peak(37.57), 37.57);
assert.ok(kJ > kB && kB > kS && kS > 0, `south strongest ${kJ} ${kB} ${kS}`);
assert.ok(W.climTyphoon(peak(35.1), 37.57) < kS, 'Seoul later than Busan');
assert.equal(W.climTyphoon(e.t0 - 36e5, 33.5), 0); assert.equal(W.climTyphoon(Date.parse('2028-01-15T12:00+09:00'), 33.5), 0);
const J = W.CLIM_ST.find(c => c[0] === 'jeju');
assert.ok(W.wetAt(peak(J[1]), J[3]), 'rain under the typhoon');
const calm = W.climWind(peak(J[1]), 14, true, false), ty = W.climWind(peak(J[1]), 14, true, false, J[1]);
assert.ok(ty.s > calm.s * 3.5 && ty.s > 12, `typhoon wind ${ty.s} vs ${calm.s}`);
const mm = W.climRainMm(peak(J[1]), J[3], J[4]); assert.ok(mm >= W.TY_MM * W.climTyphoon(peak(J[1]), J[1]), 'heavier rain ' + mm);
console.log(`clim typhoon OK: ${per} a year, months ${byM.slice(5, 10)}, k ${kJ} ${kB} ${kS}, wind ${ty.s} m/s`);

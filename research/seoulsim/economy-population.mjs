// Offline cross-check of the 17 historical economic regions against the
// November 2026 resident register, which reports 16 province totals.
import { readFileSync } from 'node:fs';
import { deepStrictEqual, ok, strictEqual } from 'node:assert';

const registry = new URL('../../data/social/korea-sigungu-age-2026-11.json', import.meta.url);
const merged = '전남광주통합특별시';
// The economic series predates the merger. Its short IDs index the jobs
// and commuting arrays, while the population join uses the full names.
const economicRegions = new Map([
  ['서울', '서울특별시'], ['부산', '부산광역시'], ['대구', '대구광역시'],
  ['인천', '인천광역시'], ['광주', '광주광역시'], ['대전', '대전광역시'],
  ['울산', '울산광역시'], ['세종', '세종특별자치시'], ['경기', '경기도'],
  ['강원', '강원특별자치도'], ['충북', '충청북도'], ['충남', '충청남도'],
  ['전북', '전북특별자치도'], ['전남', '전라남도'], ['경북', '경상북도'],
  ['경남', '경상남도'], ['제주', '제주특별자치도'],
]);
const wards = new Map([
  ['12210', '동구'], ['12240', '서구'], ['12270', '남구'], ['12300', '북구'], ['12330', '광산구'],
]);

export function economyPopulation(national, age = JSON.parse(readFileSync(registry))) {
  const { ids, names, population, estimates } = national;
  deepStrictEqual(new Set(ids), new Set(economicRegions.keys()), 'Economy region IDs mismatch');
  deepStrictEqual(names, ids.map(id => economicRegions.get(id)), 'Economy ID and name order mismatch');
  ok(age.source.includes('2026년 11월'), 'Wrong resident registration month');
  deepStrictEqual(age.cols.slice(0, 3), ['code5', 'name', 'total']);
  const older = age.cols.indexOf('age65p');
  ok(older >= 3, 'Missing age 65+ column');
  const provinces = new Map(), seen = new Set();
  const city = { total: 0, age65: 0 }, rural = { total: 0, age65: 0 };
  let wardCount = 0, otherCount = 0;
  for (const row of age.rows) {
    const [code, name, total] = row, age65 = row[older];
    if (!code.endsWith('000') && !code.startsWith('12')) continue;
    ok(/^\d{5}$/.test(code) && !seen.has(code), 'Invalid or repeated registry code ' + code);
    seen.add(code);
    ok(Number.isSafeInteger(total) && total > 0 && Number.isSafeInteger(age65) &&
      age65 >= 0 && age65 <= total, 'Invalid resident count for ' + name);
    if (code.endsWith('000')) {
      ok(!provinces.has(name), 'Repeated province ' + name);
      if (code === '12000') strictEqual(name, merged);
      provinces.set(name, { total, age65 });
      continue;
    }
    const ward = wards.has(code);
    if (ward) {
      strictEqual(name, wards.get(code), 'Mismatched Gwangju ward ' + code);
      wardCount++;
    } else {
      ok(/[시군]$/.test(name), 'Unknown Jeonnam district ' + name);
      otherCount++;
    }
    const group = ward ? city : rural;
    group.total += total;
    group.age65 += age65;
  }
  strictEqual(wardCount, 5, 'Missing Gwangju ward');
  strictEqual(otherCount, 22, 'Missing Jeonnam city or county');
  deepStrictEqual(provinces.get(merged), {
    total: city.total + rural.total, age65: city.age65 + rural.age65,
  }, 'Merged province age or population mismatch');
  provinces.delete(merged);
  provinces.set('광주광역시', city);
  provinces.set('전라남도', rural);
  strictEqual(names.length, 17);
  strictEqual(provinces.size, 17);
  deepStrictEqual(new Set(names), new Set(provinces.keys()), 'Economy province names mismatch');
  deepStrictEqual(population, names.map(name => provinces.get(name).total), 'Economy population mismatch');
  const age65 = names.reduce((sum, name) => sum + provinces.get(name).age65, 0);
  const coverage = estimates.pensionCoverage65;
  ok(Number.isFinite(coverage) && coverage >= 0 && coverage <= 1, 'Invalid pension coverage');
  // Apply the model assumption once, after summing, to avoid local rounding.
  return { provinces, age65, seniors: Math.round(age65 * coverage) };
}

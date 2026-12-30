import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { regionalSigns } from '../scripts/regional-services/signs.mjs';
import { boundaryTowns } from '../scripts/lib/country/town-boundaries.mjs';

const data = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const shops = data.shop.map(([kind, pattern]) => [kind, pattern && new RegExp(pattern, 'i')]);
const categories = data.byCat.map(([pattern, category, kind]) => [new RegExp(pattern), category, kind]);
const first = data.byCat.findIndex(([pattern]) => pattern.includes('카정비'));
assert.ok(first > 0);
const legacy = categories.slice(0, first);

// Same precedence as shopsOn() in public/interact/city-interact.js. A
// classification is an E-key menu candidate, not proof of a reachable door.
function classify(name, category) {
  let [kind, pattern] = shops.find(([, re]) => !re || re.test(name));
  if (category === 0 && data.notFood.includes(kind)) [kind, pattern] = shops.at(-1);
  if (pattern) return kind;
  const extra = categories.find(([re, c]) => c === category && re.test(name));
  return extra?.[2] ?? (category === 0 ? kind : 'info');
}

const cases = [
  [1, 'mart', '민구수퍼', '회곡종합수퍼', '광명수퍼마켓', '벽제농협로컬푸드직매장'],
  [1, 'butcher', '영광식육점', '홍성광천한우직판장'],
  [4, 'car', '홍천카서비스', '우림카써비스', '현대카정비', '성진오토서비스', '강변부분정비'],
  [4, 'carwash', '오케이카워시', '클린카워쉬'],
  [4, 'hair', '향호이용소', '킹남성커트'],
  [5, 'stay', '하얀집팬션', '마동717풀빌라', '화원684글램핑']
];

test('local sign spellings select existing playable menus only in their matching industry', () => {
  for (const [category, kind, ...names] of cases) {
    assert.ok(data.menu[kind].length);
    assert.ok(shops.some(([k, re]) => k === kind && re));
    for (const name of names) {
      assert.equal(classify(name, category), kind, name);
      for (const c of [0, 1, 2, 3, 4, 5]) if (c !== category) assert.notEqual(classify(name, c), kind, name);
    }
  }
  assert.ok(data.drive.includes('car') && data.drive.includes('carwash'));
});

test('mixed shops, non-car services and accommodation suppliers do not claim dedicated menus', () => {
  for (const [category, kind, ...names] of [
    [1, 'mart', '삼성바다낚시수퍼', '송정펫수퍼', '태성공구수퍼', '수퍼스타'],
    [1, 'butcher', '유정식당.유정식육점', '보동슈퍼식육점', '미성식당식육점'],
    [4, 'car', '세종환경정비', '제주렌터카서비스', '중앙농기계부분정비', '삼성지게차경정비', '대형카부분정비', '마을오토바이부분정비'],
    [4, 'carwash', '셀프카워시', '카워시용품'],
    [4, 'hair', '공동이용소', '자원이용소'],
    [5, 'stay', '자연산송이버섯&풀빌라', '애견풀빌라', '미소풀빌라청소', '해변캠핑장', '하늘야영장']
  ]) for (const name of names) assert.notEqual(classify(name, category), kind, name);
  assert.equal(classify('우리세탁소', 4), 'laundry');
  assert.equal(classify('희망식당', 0), 'food');
  assert.equal(classify('중앙스튜디오', 4), 'photo');
  assert.equal(classify('GS25시장점', 1), 'conv');
});

test('coverage on the regional SEMAS sign slots and SGIS town boundaries', t => {
  const locate = boundaryTowns();
  const additions = categories.slice(first);
  const towns = new Set(), districts = new Set(), provinces = new Set();
  const counts = Object.fromEntries(cases.map(([, kind]) => [kind, 0]));
  let total = 0, rural = 0;
  for (const { name, category, x, z } of regionalSigns()) {
    if (name.includes('서울') || !additions.some(([re, c]) => c === category && re.test(name))) continue;
    if (shops.some(([, re]) => re && re.test(name)) ||
        legacy.some(([re, c]) => c === category && re.test(name))) continue;
    const kind = classify(name, category);
    if (!Object.hasOwn(counts, kind)) continue;
    const town = locate(x, z);
    if (!town) continue;
    const [province, district, part] = town.split('|');
    counts[kind]++;
    total++;
    provinces.add(province);
    districts.add(province + '|' + district);
    if (/[읍면]$/.test(part)) { towns.add(town); rural++; }
  }
  t.diagnostic(JSON.stringify({ total, rural, counts, towns: towns.size, districts: districts.size, provinces: provinces.size }));
  assert.ok(total > 2500 && districts.size > 180 && provinces.size >= 15);
  assert.ok(towns.size > 250 && rural > 600);
  for (const [kind, n] of Object.entries(counts)) assert.ok(n > 50, kind);
});

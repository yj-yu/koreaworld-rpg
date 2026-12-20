// 지방 식당 값: 같은 지역, 같은 가게에서 벽 메뉴판, 계산대, 자리와 자동 생활 가격이 일치한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REGIONS, scaleMealPrice } from '../public/lib/kr-life-economy.js';
import { mealBoard, mealPrice } from '../public/lib/meal-options.js';
import { createWill } from '../public/npc/will.js';
const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
const data = file => JSON.parse(fs.readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const J = data('data/city-interact'), en = data('i18n/en');
const mb = src.match(/const MEAL_BY = ([^\n]+);\n/); assert.ok(mb);
const MEAL_BY = new Function('REGIONS', 'return ' + mb[1])(REGIONS);
const won = (sd, n) => mealPrice(n, MEAL_BY[sd] ?? 1);
assert.equal(MEAL_BY['서울'], 1); assert.equal(MEAL_BY['서울 강남권'], undefined);
// 1. 휴대폰 생활비(scaleMealPrice)와 같은 값: 서울 9,000원 메뉴가 시도마다
for (const r of Object.values(REGIONS)) if (r.id !== 'national' && r.id !== 'gangnam') assert.equal(won(r.label, 9000), scaleMealPrice(9000, r), r.label);
// 2. 지방 시도는 모두 서울보다 싸거나 같다 (참가격 2026-08 8개 메뉴 기하평균)
for (const sd of ['부산', '광주', '전북', '제주', '충북']) assert.ok(won(sd, 9000) <= 9000, sd);
// 3. 서울 모드(시도 없음)는 그대로, 메뉴판 안내도 서울 문구
assert.equal(won(null, 9000), 9000);
assert.match(src, /\[mk === 1 \? T\.boardSub : T\.boardSubKr,/); assert.ok(J.t.boardSubKr.includes('추정'));
assert.match(src, /board = mealBoard\(J, c\.sk, c\.name\)/);
assert.match(src, /\[n, mealPrice\(pr, mk\)\]/);
assert.match(src, /board: kind === 'rest' \? menuAt\(c\)\.items/);
assert.match(src, /\[meal0\[0\], mealPrice\(Math.round\(meal0\[1\] .*'FOOD'/);
console.log('meal-region-prices OK', won('부산', 9000), won('전남', 9000));

// 4. 서울대입구역의 실제 업소명. 한 업종 안의 다른 메뉴판이 서로 섞이지 않아야 한다.
const shops = [...data('chunks/s_-5_18'), ...data('chunks/s_-5_19')];
const examples = [['와플샵', /와플/], ['장수왕만두', /만두|만둣국/], ['은행골', /초밥/], ['진우리참치', /참치/], ['칠리향도삭면', /도삭면/]];
for (const [name, dish] of examples) {
  assert.ok(shops.some(s => s[4] === name && s[3] === 0), name);
  assert.ok(mealBoard(J, 'food', name).every(([n]) => dish.test(n)), name);
}
// 명동의 음식점 간판에서 음식 이름을 읽은 경우만 추정 메뉴를 바꾼다.
const myeongdong = [...data('chunks/s_1_0'), ...data('chunks/s_1_1')];
for (const [name, first] of [
  ['명동교자명동', '고기만두'], ['오다리집간장게장', '간장게장 정식'], ['쇼미더크랩', '게살볶음밥'],
  ['다미 죽', '야채죽'], ['홍수계찜닭', '간장 찜닭 정식'], ['명동해물탕', '해물탕'], ['구슬함박', '함박스테이크'],
]) {
  assert.ok(myeongdong.some(s => s[4] === name && s[3] === 0), name);
  const kind = J.shop.find(([, re]) => !re || new RegExp(re, 'i').test(name))[0];
  assert.equal(mealBoard(J, kind, name)[0][0], first, name);
}
for (const name of ['명장반죽','에그폭죽','케이크랩','함박웃음식당','휴게장'])
  assert.equal(mealBoard(J, 'food', name), J.board.food, name);
assert.equal(mealBoard(J, 'food', '동네식당'), J.board.food);
assert.equal(mealBoard(J, 'food', '한국밥상'), J.board.food);
assert.equal(mealBoard(J, 'food', '장수 왕만두'), mealBoard(J, 'food', '장수왕만두'));
assert.ok(mealBoard(J, 'food', '제임스시카고피자').every(([n]) => n.includes('피자')));
assert.equal(mealBoard(J, 'conv', 'GS25 와플샵 옆'), undefined);
assert.equal(mealBoard({ board: J.board }, 'food', '와플샵'), J.board.food);
for (const [kind, groups] of Object.entries(J.specialties)) if (Array.isArray(groups)) {
  assert.ok(J.board[kind] && J.meal[kind] && J.rooms[kind] === 'rest');
  for (const { items } of groups) {
    assert.ok(items.length >= 2 && items.length <= 6, 'fit the wall and allow a different return order');
    for (const [dish, price, measured] of items) {
      assert.ok(price > 0 && measured === 0 && en[dish], dish);
      assert.ok(!J.minor.drinks.includes(dish), dish);
    }
  }
}

// 5. 같은 업종의 저렴한 가게가 멀어도 후보에 남는다. 지갑보다 비싼 집은 건너뛰고 단골도 다시 주문한다.
J.re = J.shop.map(([k, re, icon]) => [k, re && new RegExp(re, 'i'), icon]);
for (const [name, kind] of [['텔미노래바', 'pub'], ['스터디엔터', 'study']])
  assert.equal(J.re.find(([, re]) => !re || re.test(name))[0], kind, 'not a generic lunch stop');
globalThis.__game = { weekday: 3 };
const n = { uuid: 'table', age: 26, plan: [[11, 14, 'lunch_local']] };
const signs = [[0, 0, 0, '은행골', 0], [28, 0, 0, '장수왕만두', 0], [150, 0, 0, '와플샵', 0]];
for (const region of [REGIONS.seoul, REGIONS.jeju, REGIONS.jeonbuk]) {
  const p = { x: 0, z: 0, y: 0 }, g = {
    traffic: { regional: region !== REGIONS.seoul }, manifest: { origin: { lat: 37, lon: 127, kx: 88900, kz: 111000 } },
    streamer: { root: { children: [{ children: [{ userData: { signInfo: signs } }] }] }, korea: { detectRegion: () => ({ sido: region.label }) } },
  };
  const w = await createWill({ g, n, ci: J });
  const price = v => scaleMealPrice(v, region);
  const pick = (money, h = 11.25) => w.choose({ n, b: n.plan[0], h }, { p, need: { hun: 0 }, won: money })?.do.shop;
  assert.equal(pick(price(3200) - 1), undefined);
  const waffle = pick(price(3200));
  assert.equal(waffle.name, '와플샵');
  assert.deepEqual(waffle.item, ['사과잼 와플', price(3200), 'eat']);
  w.cur = { do: { shop: waffle } };
  assert.equal(pick(price(5500)).name, waffle.name, 'moving toward a feasible order');
  w.failed(w.cur);
  const first = pick(price(5500));
  assert.equal(first.name, '장수왕만두');
  assert.equal(first.item[1], price(5500));
  w.seen(first.key, 11.25, first.k, first.item);
  assert.equal(pick(price(5500), 11.4), undefined);
  const later = pick(price(5500), 12.5);
  assert.notEqual(later.item[0], first.item[0]);
  assert.match(later.item[0], /만두/);
  w.failed({ do: { shop: later } });
  assert.equal(pick(price(14000), 12.5).item[0], '모둠초밥');
}
console.log('specialty menus and local prices OK');

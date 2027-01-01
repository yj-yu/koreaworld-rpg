// Fictional recipes. Prices are festival tokens, prep and heating are turns.
// Columns: name, English, station, ingredients, prep, heat, season (spring first).
export const courses = [
  ['한 그릇', 'Mains'],
  ['곁들임', 'Sides'],
  ['국물', 'Soups'],
  ['달콤한 간식', 'Sweets'],
  ['마실 것', 'Drinks'],
];
export const stations = [
  ['솥', 'Pot'],
  ['철판', 'Griddle'],
  ['찜기', 'Steamer'],
  ['냉조리대', 'Cold bench'],
];

const book = [
  [
    ['봄나물 비빔밥', 'Spring greens and rice', 0, 4, 2, 3, 0],
    ['들기름 메밀국수', 'Perilla oil buckwheat noodles', 3, 3, 2, 2, 1],
    ['표고버섯 솥밥', 'Shiitake rice', 0, 5, 1, 5, 2],
    ['묵은지 볶음밥', 'Aged kimchi fried rice', 1, 3, 2, 4, 3],
    ['두부 채소 덮밥', 'Tofu and vegetable rice', 1, 4, 1, 3, 0],
    ['단호박 찰밥', 'Squash and sticky rice', 2, 5, 2, 4, 2],
    ['오이 냉국수', 'Chilled cucumber noodles', 3, 2, 3, 2, 1],
    ['팥 칼국수', 'Red bean noodle bowl', 0, 3, 2, 5, 3],
  ],
  [
    ['쑥 부침개', 'Mugwort pancake', 1, 2, 1, 3, 0],
    ['찰옥수수 찜', 'Steamed sticky corn', 2, 2, 1, 5, 1],
    ['밤 묵무침', 'Chestnut jelly salad', 3, 3, 2, 2, 2],
    ['배추전', 'Napa cabbage pancake', 1, 2, 2, 3, 3],
    ['달래 두부구이', 'Grilled tofu with wild chives', 1, 4, 1, 3, 0],
    ['토마토 냉채', 'Chilled tomato salad', 3, 3, 1, 2, 1],
    ['표고 채소만두', 'Shiitake dumplings', 2, 3, 3, 3, 2],
    ['우엉 조림', 'Braised burdock', 0, 2, 2, 4, 3],
  ],
  [
    ['냉이 된장국', 'Soybean soup with spring greens', 0, 3, 1, 4, 0],
    ['오이 미역냉국', 'Cold seaweed and cucumber soup', 3, 2, 2, 2, 1],
    ['토란 들깨탕', 'Taro and perilla soup', 0, 4, 1, 5, 2],
    ['무 맑은국', 'Clear radish soup', 0, 2, 1, 3, 3],
    ['쑥 완자탕', 'Mugwort dumpling soup', 0, 3, 2, 3, 0],
    ['콩물 냉국', 'Cold soy milk soup', 3, 3, 1, 3, 1],
    ['단호박 수프', 'Squash soup', 0, 3, 2, 3, 2],
    ['수제비', 'Hand-torn dough soup', 0, 2, 3, 4, 3],
  ],
  [
    ['진달래 화전', 'Azalea rice cake', 1, 4, 2, 3, 0],
    ['수박 화채', 'Watermelon punch', 3, 3, 1, 2, 1],
    ['밤 송편', 'Chestnut rice crescents', 2, 3, 2, 4, 2],
    ['호두 호떡', 'Walnut sugar pancake', 1, 2, 2, 4, 3],
    ['쑥 설기', 'Steamed mugwort cake', 2, 3, 1, 4, 0],
    ['복숭아 빙수', 'Peach shaved ice', 3, 4, 2, 2, 1],
    ['고구마 구이', 'Griddled sweet potato', 1, 2, 1, 5, 2],
    ['단팥 찐빵', 'Steamed red bean bun', 2, 2, 3, 4, 3],
  ],
  [
    ['매화차', 'Plum blossom tea', 0, 3, 1, 2, 0],
    ['미숫가루 한 잔', 'Roasted grain shake', 3, 2, 1, 2, 1],
    ['배숙', 'Poached pear punch', 2, 3, 1, 4, 2],
    ['생강 대추차', 'Ginger and date tea', 0, 2, 2, 4, 3],
    ['딸기 우유', 'Strawberry milk', 3, 4, 2, 2, 0],
    ['참외 주스', 'Melon juice', 3, 3, 2, 2, 1],
    ['오미자차', 'Five-flavour berry tea', 0, 2, 1, 3, 2],
    ['귤차', 'Mandarin tea', 0, 3, 1, 3, 3],
  ],
];

export const recipes = book.map((row,course) =>
  row.map(([ko,en,station,cost,prep,heat,season],i) =>
    ({ id: course*8+i, name:[ko,en], course, station, cost, prep, heat, season })));

export function draw(seed) {
  let word = seed >>> 0;
  return limit => {
    word = (Math.imul(word,1664525) + 1013904223) >>> 0;
    return Math.floor(word * limit / 4294967296);
  };
}

export function shuffle(items, rand) {
  const mixed = items.slice();
  for (let i = mixed.length-1; i > 0; i--) {
    const j = rand(i+1);
    [mixed[i],mixed[j]] = [mixed[j],mixed[i]];
  }
  return mixed;
}

export function flavour(seed, region, month) {
  let out = seed ^ Math.imul(month, 0x45d9f3b);
  for (const c of String(region)) out = Math.imul(out ^ c.charCodeAt(0), 16777619);
  return out >>> 0;
}

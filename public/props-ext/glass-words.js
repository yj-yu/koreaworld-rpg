// Cut vinyl letters on the glass of real shops: what the trade offers, at the top of the big panes under the transom, and "pull" on the door.
//   Estimate: the words follow the trade in the shop's own name or category. They are general trade words, never opening hours,
//   prices or anything else that would be a claim about that shop. About three open shops in five have them.
//   The letters join the floor signs mesh, so they cost no draw call. Closed shutters and convenience stores (deal posters) get none.
import { sample } from './facade-relief.js';
import { shopFronts, shopShut, HEIGHT, folds } from './shop-frames.js';
import { bayKey } from './cafe-fronts.js';
import { garages, headOf } from './garages.js';

export const REACH = 80, SHARE = .62, PULL = '당기세요';
const FRONT = .06, MIDDLE = 2.04, LETTER = .27, OUT = .012; // metres: height above the pavement (awnings end above it), letter height, distance from the wall
// Colour of the film by trade: dark on the pale rooms, cream on the dim ones (grills, pubs, cafes).
const CREAM = '#f3ead6', RED = '#8f1c1b', GREEN = '#0d5637', NAVY = '#1b3f86', WINE = '#7a1f3a';
const TRADES = [
  [/편의점|^CU$|^GS25|세븐일레븐|이마트24|미니스톱/, []],
  [/약국/, [['처방', '조제'], ['약', '처방조제']], GREEN],
  [/커피|카페|coffee|cafe/i, [['커피', '디저트'], ['COFFEE', 'TEA'], ['커피', '음료']], CREAM],
  [/베이커리|제과|빵|디저트|케이크/, [['빵', '케이크'], ['제과', '제빵']], WINE],
  [/헤어|미용|이발|바버/, [['커트', '펌'], ['펌', '염색'], ['CUT', 'PERM']], NAVY],
  [/네일/, [['네일', '페디']], WINE],
  [/부동산|공인중개/, [['매매', '전세', '월세'], ['상가', '사무실']], RED],
  [/폰|모바일|텔레콤|통신/, [['신규', '기기변경'], ['휴대폰', '개통']], RED],
  [/안경/, [['안경', '렌즈']], NAVY],
  [/빨래|코인워시|셀프.?세탁|런드리|^워시|워시(큐|팡팡|엔조이|피플|쿱|앤)/, [['세탁', '건조'], ['빨래', '건조'], ['세탁', '건조', '이불']], NAVY],
  [/세탁|크리닝/, [['세탁', '수선']], NAVY],
  [/꽃|플라워|화원/, [['꽃다발', '화분']], GREEN],
  [/치과|의원|병원|내과|외과|안과|피부과|클리닉/, [['진료', '상담']], NAVY],
  [/학원|교습|수학|영어|논술/, [['수강', '상담'], ['상담', '문의']], NAVY],
  [/갈비|고기|삼겹|곱창|막창|화로|정육/, [['생고기', '숯불구이'], ['고기', '식사']], CREAM],
  [/술집|주점|포차|호프|맥주|이자카야|비어/, [['생맥주', '안주'], ['맥주', '소주']], CREAM],
  [/치킨|통닭/, [['치킨', '생맥주']], CREAM],
  [/의류|옷|패션|빈티지|부티크/, [['의류', '잡화'], ['NEW', 'IN']], WINE],
];
// On the shutter housing of an open work bay (garages.js), repair, tyre and hardware shops: general work and wares of the trade (추정)
export const WORKSHOP = [[['엔진오일', '밧데리', '타이어'], ['경정비', '브레이크', '오일'], ['오일교환', '하체', '밧데리']], [['타이어', '휠', '펑크'], ['타이어교환', '밧데리'], ['펑크수리', '휠', '타이어']], [['공구', '전기', '수도'], ['철물', '건재', '공구'], ['페인트', '배관', '공구']]];
const FOOD = [['식사', '안주'], ['점심', '저녁'], ['식사', '포장'], ['한끼', '식사']];
// Words and film colour for one shop. No words when the trade is not clear from the data.
export function wordsOf(cat, name, h) {
  const [, list, ink] = TRADES.find(([test]) => test.test(name)) || [0, cat === 0 ? FOOD : [], h * 7 % 1 < .5 ? RED : CREAM];
  return [list.length ? list[Math.floor(h * list.length)] : [], ink];
}
// Panes of a bay, the door's first: [middle, width]. The same posts as bayBars in shop-frames.js.
export function panes(width, odd) {
  const door = odd ? .325 : width - 1.275, a = odd ? door + .97 : .205, b = odd ? width - .205 : door - .02, m = (width - 1.05) / 2 + (odd ? 1.05 : 0);
  const cut = width >= 3.65 ? [[a, m - .025], [m + .025, b]] : [[a, b]];
  return [[door + .475, .9], ...cut.map(([p, q]) => [(p + q) / 2, q - p])];
}

// Leaves of a folding front, as many as there are words: the posts between them would hide a letter. Same leaves as windowParts in shop-frames.js.
export function leaves(width, odd, words) {
  const door = odd ? .325 : width - 1.275, a = odd ? door + .97 : .205, b = odd ? width - .205 : door - .02, n = Math.max(2, 2 * Math.round((b - a) / 1.4)), w = (b - a) / n;
  return Array.from({ length: Math.min(n, words) }, (_, j) => [a + w * (Math.floor((j + .5) * n / Math.min(n, words)) + .5), w - .1]);
}

// write(x, z, nx, nz, distance, word, width, y, letter height, colour). shops: signInfo of the street signs, [x, z, y, name, cat, nx, nz, floor].
export function* glassWords(geometry, shops, px, pz, write, { night = 0, rate = 1, open } = {}) {
  const { position, normal, uv } = geometry?.attributes || {};
  if (!position?.array?.length || !normal?.array?.length || !uv?.array?.length) return 0;
  const near = shops.filter(s => s[7] === 1 && Math.abs(s[0] - px) < REACH + 6 && Math.abs(s[1] - pz) < REACH + 6);
  let count = 0;
  yield;
  for (const f of near.length ? shopFronts(position.array, normal.array, uv.array, px, pz, REACH) : []) {
    const [x, z, rx, rz, nx, nz, y, height, width, first, dir, bays, seed] = f, k = height / HEIGHT, done = new Set();
    for (const s of near) {
      const dx = s[0] - x, dz = s[1] - z, t = dx * rx + dz * rz, i = Math.floor(t / width), bay = first + i * dir;
      if (i < 0 || i >= bays || done.has(i) || Math.abs(dx * nx + dz * nz) > 1.2 || s[5] * nx + s[6] * nz < .9) continue;
      done.add(i);
      const g = garages.on && geometry.userData?.garage?.get(bayKey(f, i));
      if (g) {
        const list = WORKSHOP[g.tyres], words = list[Math.floor(sample(seed, bay, 71) * list.length)], step = (width - .6) / words.length, at = g.floor + headOf(g) - .17;
        words.forEach((word, j) => { const m = .3 + step * (j + .5); write(g.x + rx * m, g.z + rz * m, nx, nz, FRONT + .02, word, Math.min(step * .8, [...word].length * .27), at, .22, g.paint >= .5 ? CREAM : g.q * 5 % 1 < .5 ? RED : NAVY); });
        count++;
        continue;
      }
      if (sample(seed, bay, 67) > SHARE || shopShut(f, i, night, rate, open)) continue;
      const [words, ink] = wordsOf(s[4], s[3], sample(seed, bay, 71));
      if (!words.length) continue;
      const odd = ((bay % 2) + 2) % 2 === 1, [door, ...whole] = panes(width, odd), rest = folds(width, seed, bay) ? leaves(width, odd, words.length) : whole;
      const put = (m, word, w, at, h, c = ink) => write(x + rx * (i * width + m), z + rz * (i * width + m), nx, nz, OUT, word, w, y + at * k, h * k, c);
      // One word a pane, the last pane takes the others.
      rest.forEach(([m, w], j) => { const word = j < rest.length - 1 ? words[j] : words.slice(j).join(' '); if (word) put(m, word, w * .8, MIDDLE, LETTER); });
      put(door[0] - .2, PULL, .24, 1.55, .055, CREAM);
      count++;
    }
    yield;
  }
  return count;
}

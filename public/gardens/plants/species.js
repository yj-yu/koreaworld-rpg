// The plants of the theme gardens and when they flower. A day is a day of the year (0 for the first of January) as it is in Seoul; bloom.js moves it for the south
// and for the north. Colours are sRGB 0 to 1.
// Fixed points from records: full bloom of azalea and cherry at the arboretums of the forest service (korea.kr 148900291, bravo.etoday.co.kr 13186), tulips of
// Suncheon in the second week of April (newsis NISX20260414_0003590605), roses of Midongsan and Jeonju from the end of May into June (jjan.kr 20170526612204),
// bleeding hearts of Daea in April and May (mosey-wanju 77), spring flowers of Ulsan in the middle of May. ESTIMATED: all other days, sizes and colours, by the usual
// flowering time of each kind in the middle of the country.
const STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const on = (month, date) => STARTS[month - 1] + date - 1;
const from = (m0, d0, m1, d1) => [on(m0, d0), on(m1, d1)];

const LEAF = [.27, .42, .19];
const DEEP = [.16, .31, .16];
const PALE = [.42, .52, .28];
const YELLOW = [.78, .62, .2];
const RED = [.66, .2, .12];
const BROWN = [.52, .37, .2];

/**
 * ko: name on its label, form: how it is drawn (forms.js), high: metres, leaf: colour, ever: green all year, turn: colour in autumn, tint: colours of the flowers, size: metres across a
 * flower, or a head of small ones, or a fruit where there are no flowers,
 * bloom: spans of days, early: it flowers before it has leaves, fruit: [colour, span of days], pool: tree of the game that stands for it
 */
export const PLANTS = {
  // small trees
  magnolia: { ko: '목련', form: 'tree', high: 5, size: .14, leaf: LEAF, turn: BROWN, tint: [[.95, .93, .88], [.86, .62, .72]], bloom: [from(3, 28, 4, 15)], early: true },
  plum: { ko: '매실나무', form: 'tree', high: 3.6, size: .036, leaf: LEAF, turn: YELLOW, tint: [[.96, .92, .92], [.84, .36, .5]], bloom: [from(3, 15, 4, 5)], early: true },
  cherry: { ko: '왕벚나무', form: 'tree', high: 5.4, size: .036, leaf: LEAF, turn: [.7, .3, .14], tint: [[.96, .84, .87]], bloom: [from(4, 8, 4, 21)], early: true },
  maple: { ko: '단풍나무', form: 'tree', high: 4.6, leaf: LEAF, turn: [.76, .16, .1], tint: [], bloom: [] },
  persimmon: { ko: '감나무', form: 'tree', high: 4.6, size: .08, leaf: DEEP, turn: [.76, .36, .12], tint: [], bloom: [], fruit: [[.87, .42, .1], from(10, 1, 11, 25)] },
  apple: { ko: '사과나무', form: 'tree', high: 3.4, size: .08, leaf: LEAF, turn: YELLOW, tint: [[.96, .9, .9]], bloom: [from(4, 22, 5, 5)], fruit: [[.74, .14, .1], from(9, 10, 11, 5)] },
  styrax: { ko: '때죽나무', form: 'tree', high: 4.8, size: .036, leaf: LEAF, turn: YELLOW, tint: [[.95, .95, .92]], bloom: [from(5, 18, 6, 5)] },
  crape: { ko: '배롱나무', form: 'tree', high: 3.8, size: .16, leaf: LEAF, turn: [.72, .34, .14], tint: [[.83, .24, .46]], bloom: [from(7, 15, 9, 20)] },
  camellia: { ko: '동백나무', form: 'tree', high: 3.4, size: .08, leaf: DEEP, ever: true, tint: [[.76, .1, .14]], bloom: [from(1, 1, 4, 12), from(12, 1, 12, 31)] },
  holly: { ko: '호랑가시나무', form: 'tree', high: 3, size: .036, leaf: DEEP, ever: true, tint: [], bloom: [], fruit: [[.78, .1, .08], from(10, 20, 12, 31), from(1, 1, 3, 15)] },
  camphor: { ko: '녹나무', form: 'tree', high: 6, leaf: LEAF, ever: true, tint: [], bloom: [] },
  machilus: { ko: '후박나무', form: 'tree', high: 5.6, leaf: DEEP, ever: true, tint: [], bloom: [] },
  redOak: { ko: '붉가시나무', form: 'tree', high: 5.8, leaf: DEEP, ever: true, tint: [], bloom: [] },
  ilex: { ko: '감탕나무', form: 'tree', high: 4.6, size: .036, leaf: DEEP, ever: true, tint: [], bloom: [], fruit: [[.76, .14, .1], from(10, 25, 12, 31), from(1, 1, 2, 25)] },
  // trees of the game
  redpine: { ko: '소나무', form: 'crown', pool: 'pine', high: 10, wide: .7, tint: [], bloom: [], ever: true },
  fir: { ko: '전나무', form: 'crown', pool: 'pine', high: 13, wide: .45, tint: [], bloom: [], ever: true },
  zelkova: { ko: '느티나무', form: 'crown', pool: 'zelk', high: 9, wide: .9, tint: [], bloom: [] },
  oak: { ko: '상수리나무', form: 'crown', pool: 'zelk', high: 11, wide: .7, tint: [], bloom: [] },
  ginkgo: { ko: '은행나무', form: 'crown', pool: 'gink', high: 10, wide: .55, tint: [], bloom: [] },
  birch: { ko: '자작나무', form: 'birch', pool: 'zelk', high: 9, wide: .4, tint: [], bloom: [] },
  // shrubs
  azalea: { ko: '진달래', form: 'shrub', high: 1.5, size: .05, leaf: LEAF, turn: RED, tint: [[.85, .42, .67]], bloom: [from(4, 3, 4, 20)], early: true },
  royalAzalea: { ko: '철쭉', form: 'shrub', high: 1, size: .08, leaf: LEAF, turn: RED, tint: [[.88, .36, .5], [.93, .62, .74], [.95, .93, .93]], bloom: [from(4, 26, 5, 16)] },
  rhododendron: { ko: '만병초', form: 'shrub', high: 1.3, size: .1, leaf: DEEP, ever: true, tint: [[.95, .9, .88], [.86, .5, .66]], bloom: [from(4, 28, 5, 28)] },
  mugunghwa: { ko: '무궁화', form: 'shrub', high: 1.9, size: .08, leaf: LEAF, turn: YELLOW, tint: [[.86, .62, .8], [.95, .93, .94], [.72, .5, .8]], bloom: [from(7, 5, 9, 30)] },
  hydrangea: { ko: '수국', form: 'shrub', high: 1.1, size: .16, leaf: LEAF, turn: BROWN, tint: [[.42, .52, .84], [.72, .5, .8], [.9, .6, .74]], bloom: [from(6, 12, 7, 22)] },
  rose: { ko: '장미', form: 'rose', high: 1, size: .08, leaf: DEEP, turn: BROWN, tint: [[.76, .07, .12], [.93, .55, .62], [.95, .84, .5], [.95, .93, .9]], bloom: [from(5, 18, 6, 30), from(9, 15, 10, 25)] },
  treePeony: { ko: '모란', form: 'shrub', high: 1.2, size: .16, leaf: LEAF, turn: BROWN, tint: [[.72, .14, .38], [.94, .82, .86]], bloom: [from(4, 28, 5, 14)] },
  forsythia: { ko: '개나리', form: 'shrub', high: 1.6, size: .036, leaf: LEAF, turn: YELLOW, tint: [[.95, .8, .16]], bloom: [from(3, 27, 4, 14)], early: true },
  box: { ko: '회양목', form: 'shrub', high: .7, leaf: DEEP, ever: true, tint: [], bloom: [] },
  yew: { ko: '주목', form: 'clipped', high: 2.2, leaf: DEEP, ever: true, tint: [], bloom: [], fruit: [[.8, .16, .12], from(9, 1, 10, 20)] },
  spindle: { ko: '사철나무', form: 'hedge', high: 1.4, size: .036, leaf: DEEP, ever: true, tint: [], bloom: [], fruit: [[.84, .42, .22], from(10, 15, 12, 31), from(1, 1, 1, 31)] },
  rosemary: { ko: '로즈마리', form: 'shrub', high: .7, size: .036, leaf: [.36, .44, .34], ever: true, tint: [[.6, .64, .86]], bloom: [from(4, 5, 5, 25)] },
  // herbs: they die back in winter unless they are evergreen
  peony: { ko: '작약', form: 'herb', high: .7, size: .1, leaf: LEAF, tint: [[.88, .36, .56], [.95, .9, .9]], bloom: [from(5, 12, 6, 1)], up: from(3, 25, 9, 30) },
  tulip: { ko: '튤립', form: 'herb', high: .45, size: .07, leaf: PALE, tint: [[.83, .12, .12], [.95, .78, .14], [.92, .5, .62], [.52, .2, .5]], bloom: [from(4, 12, 5, 6)], up: from(3, 10, 5, 25), stiff: true },
  iris: { ko: '붓꽃', form: 'herb', high: .7, size: .09, leaf: LEAF, tint: [[.36, .26, .66], [.9, .82, .3]], bloom: [from(5, 14, 6, 14)], up: from(3, 25, 10, 31), stiff: true },
  flag: { ko: '꽃창포', form: 'herb', high: .9, size: .1, leaf: LEAF, tint: [[.46, .2, .58]], bloom: [from(6, 5, 7, 8)], up: from(4, 1, 10, 31), stiff: true },
  lily: { ko: '참나리', form: 'herb', high: 1.1, size: .1, leaf: LEAF, tint: [[.9, .42, .14], [.95, .92, .88]], bloom: [from(6, 20, 8, 5)], up: from(4, 10, 10, 10), stiff: true },
  daylily: { ko: '원추리', form: 'herb', high: .8, size: .1, leaf: PALE, tint: [[.95, .66, .14]], bloom: [from(6, 22, 8, 8)], up: from(3, 20, 10, 25) },
  hosta: { ko: '비비추', form: 'herb', high: .5, size: .05, leaf: LEAF, tint: [[.68, .56, .84]], bloom: [from(7, 5, 8, 28)], up: from(4, 10, 10, 31) },
  chrysanthemum: { ko: '국화', form: 'herb', high: .5, size: .06, leaf: DEEP, tint: [[.93, .74, .14], [.95, .93, .88], [.66, .2, .42]], bloom: [from(10, 12, 11, 18)], up: from(4, 10, 11, 28) },
  sedum: { ko: '기린초', form: 'herb', high: .25, size: .036, leaf: PALE, tint: [[.93, .82, .2]], bloom: [from(6, 5, 7, 20)], up: from(3, 20, 11, 5) },
  adonis: { ko: '복수초', form: 'herb', high: .2, size: .04, leaf: LEAF, tint: [[.96, .8, .1]], bloom: [from(2, 25, 4, 5)], up: from(2, 20, 5, 31) },
  pinks: { ko: '술패랭이꽃', form: 'herb', high: .4, size: .04, leaf: PALE, tint: [[.86, .5, .68]], bloom: [from(6, 25, 8, 31)], up: from(4, 1, 10, 31) },
  balloonflower: { ko: '도라지', form: 'herb', high: .7, size: .05, leaf: LEAF, tint: [[.42, .4, .78], [.95, .94, .95]], bloom: [from(7, 1, 8, 31)], up: from(4, 15, 10, 20) },
  angelica: { ko: '참당귀', form: 'herb', high: 1.1, size: .1, leaf: LEAF, tint: [[.5, .16, .34]], bloom: [from(8, 10, 9, 15)], up: from(4, 10, 10, 20) },
  bleeding: { ko: '금낭화', form: 'herb', high: .5, size: .036, leaf: PALE, tint: [[.88, .36, .54]], bloom: [from(4, 20, 5, 31)], up: from(4, 1, 8, 15) },
  lycoris: { ko: '상사화', form: 'herb', high: .55, size: .12, leaf: LEAF, tint: [[.9, .56, .72], [.82, .14, .1]], bloom: [from(8, 5, 9, 25)], up: from(7, 31, 9, 28), stiff: true },
  lavender: { ko: '라벤더', form: 'herb', high: .5, size: .036, leaf: [.45, .52, .42], ever: true, tint: [[.5, .4, .76]], bloom: [from(6, 5, 7, 12)] },
  indigo: { ko: '쪽', form: 'herb', high: .6, size: .036, leaf: DEEP, tint: [[.85, .45, .6]], bloom: [from(8, 15, 9, 30)], up: from(5, 10, 10, 20) },
  lilyturf: { ko: '맥문동', form: 'herb', high: .35, size: .036, leaf: DEEP, ever: true, tint: [[.5, .36, .7]], bloom: [from(7, 25, 9, 5)] },
  moss: { ko: '솔이끼', form: 'moss', high: .08, leaf: [.3, .42, .14], ever: true, tint: [], bloom: [] },
  silvergrass: { ko: '억새', form: 'grass', high: 1.5, size: .1, leaf: PALE, tint: [[.82, .77, .66]], bloom: [from(9, 15, 12, 31), from(1, 1, 2, 25)], up: from(4, 15, 11, 5) },
  fern: { ko: '고비', form: 'grass', high: .8, leaf: LEAF, tint: [], bloom: [], up: from(4, 15, 10, 31) },
  bamboo: { ko: '왕대', form: 'bamboo', high: 8, leaf: PALE, ever: true, tint: [], bloom: [] },
  wisteria: { ko: '등', form: 'vine', high: 2.6, size: .1, leaf: LEAF, turn: YELLOW, tint: [[.62, .5, .82]], bloom: [from(5, 1, 5, 20)] },
  // water
  lotus: { ko: '연꽃', form: 'water', high: .9, leaf: [.34, .5, .3], tint: [[.93, .66, .76], [.95, .93, .9]], bloom: [from(7, 1, 8, 28)], up: from(5, 15, 10, 15) },
  waterlily: { ko: '수련', form: 'water', high: .06, leaf: LEAF, tint: [[.95, .85, .9], [.93, .84, .4]], bloom: [from(6, 1, 9, 15)], up: from(4, 25, 10, 31) },
  // under glass there is no winter
  cactus: { ko: '금호선인장', form: 'cactus', high: .6, leaf: [.3, .46, .26], ever: true, tint: [[.93, .84, .4]], bloom: [], inside: true },
  cereus: { ko: '기둥선인장', form: 'cactus', high: 2.4, leaf: [.28, .43, .3], ever: true, tint: [], bloom: [], inside: true },
  palm: { ko: '야자나무', form: 'palm', high: 3.8, leaf: LEAF, ever: true, tint: [], bloom: [], inside: true },
  banana: { ko: '바나나', form: 'palm', high: 3, leaf: PALE, ever: true, tint: [], bloom: [], inside: true },
  bougainvillea: { ko: '부겐빌레아', form: 'shrub', high: 1.6, size: .05, leaf: LEAF, ever: true, tint: [[.83, .16, .48]], bloom: [from(1, 1, 12, 31)], inside: true },
  orchid: { ko: '한란', form: 'herb', high: .5, size: .05, leaf: DEEP, ever: true, tint: [[.76, .7, .4]], bloom: [from(10, 20, 12, 31), from(1, 1, 1, 25)], inside: true },
};

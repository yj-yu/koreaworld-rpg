// What a county sells at the road, and when. Only counties known for a crop have stands.
// Sources: corn stands on the national road of Goseong, South Gyeongsang, from the middle of June until early September, for over thirty years (Seoul Shinmun
// 2021-07-12); corn on the verge of national road 47 in Pocheon in June (Seoul Shinmun 2026-06-09); over 70 % of Korean melons from Seongju (Kyongnam
// Shinmun), best from March to June (Wikitree); watermelon of Haman sold at its rest areas early in June (Asia Business Daily 2025-06-09).
// Specialities of the other counties are common knowledge. ESTIMATED: all other dates, by the usual harvest of open fields and unheated greenhouses.
import { date, within } from './calendar.js';

// form: how it is laid out, see goods.js. skin: its colour, size: radius of one in metres
export const CROPS = {
  chamoe: { name: '참외', form: 'heap', skin: [.96, .78, .14], size: .055 },
  watermelon: { name: '수박', form: 'floor', skin: [.16, .36, .14], size: .13 },
  melon: { name: '멜론', form: 'heap', skin: [.66, .73, .46], size: .085 },
  corn: { name: '찰옥수수', form: 'ears', skin: [.95, .84, .48], size: .03 },
  strawberry: { name: '딸기', form: 'punnets', skin: [.84, .1, .1], size: .025 },
  grape: { name: '포도', form: 'bunches', skin: [.24, .13, .33], size: .05 },
  peach: { name: '복숭아', form: 'heap', skin: [.95, .62, .52], size: .05 },
  plum: { name: '자두', form: 'punnets', skin: [.68, .14, .2], size: .035 },
  pear: { name: '배', form: 'boxes', skin: [.82, .66, .36], size: .065 },
  apple: { name: '사과', form: 'boxes', skin: [.78, .12, .11], size: .055 },
  persimmon: { name: '단감', form: 'heap', skin: [.93, .5, .1], size: .05 },
  jujube: { name: '대추', form: 'punnets', skin: [.47, .17, .09], size: .025 },
  chestnut: { name: '밤', form: 'sacks', skin: [.36, .18, .09], size: .025 },
  sweetpotato: { name: '고구마', form: 'boxes', skin: [.6, .24, .27], size: .045 },
  onion: { name: '양파', form: 'sacks', skin: [.8, .5, .2], size: .05 },
  garlic: { name: '마늘', form: 'strings', skin: [.88, .84, .78], size: .045 },
  chili: { name: '건고추', form: 'sacks', skin: [.66, .07, .05], size: .03 },
  yuja: { name: '유자', form: 'heap', skin: [.95, .8, .1], size: .045 },
  tangerine: { name: '감귤', form: 'boxes', skin: [.97, .56, .08], size: .035 },
};

const TIMES = {
  chamoe: [date(4, 1), date(7, 31)],
  watermelon: [date(6, 1), date(8, 12)],
  melon: [date(6, 1), date(9, 20)],
  corn: [date(6, 15), date(9, 5)],
  strawberry: [date(12, 20), date(4, 30)],
  grape: [date(8, 5), date(10, 5)],
  peach: [date(7, 1), date(9, 10)],
  plum: [date(6, 20), date(8, 5)],
  pear: [date(9, 1), date(11, 5)],
  apple: [date(9, 10), date(12, 5)],
  persimmon: [date(10, 10), date(11, 30)],
  jujube: [date(9, 25), date(11, 5)],
  chestnut: [date(9, 10), date(10, 31)],
  sweetpotato: [date(9, 10), date(12, 10)],
  onion: [date(6, 1), date(7, 31)],
  garlic: [date(6, 5), date(8, 10)],
  chili: [date(8, 20), date(10, 20)],
  yuja: [date(11, 5), date(12, 20)],
  tangerine: [date(10, 20), date(2, 15)],
};

const KNOWN = {
  chamoe: '성주 고령 칠곡',
  watermelon: '고창 함안 음성 진천 부여 양구 창녕',
  melon: '곡성 나주',
  corn: '홍천 횡성 평창 정선 영월 괴산 포천 경남고성',
  strawberry: '논산 산청 담양 진주 밀양',
  grape: '영동 김천 영천 옥천 안성 화성 경산',
  peach: '청도 영천 경산 음성 이천 전주 옥천',
  plum: '의성 김천',
  pear: '나주 천안 울주 상주 하동 안성',
  apple: '청송 영주 안동 봉화 문경 거창 장수 예산 충주 의성 밀양 함양 무주',
  persimmon: '창원 김해 진주 창녕 청도 상주 순천',
  jujube: '보은 경산',
  chestnut: '공주 부여',
  sweetpotato: '해남 여주 강화 영암',
  onion: '무안 창녕 함양 신안',
  garlic: '의성 남해 서산 단양 태안',
  chili: '영양 괴산 청양 봉화',
  yuja: '고흥 완도',
  tangerine: '제주 서귀포',
};

const sold = new Map(); // county -> crops, in the order of the list above
for (const [crop, counties] of Object.entries(KNOWN)) {
  for (const c of counties.split(' ')) sold.set(c, [...(sold.get(c) || []), crop]);
}

/** Name of a county as people use it: Seongju-gun is Seongju. There are two Goseongs, so the southern one goes with its province */
export function shortName({ sido, county }) {
  const short = county.length > 2 ? county.replace(/[시군구]$/, '') : county;
  return short === '고성' && sido === '경남' ? '경남고성' : short;
}

/** Crops a county is known for */
export const cropsOf = region => (region && sold.get(shortName(region))) || [];

/** The crop on sale on a day, or null. Where two are in season, draw (0 to 1) picks */
export function onSale(region, day, draw = 0) {
  const now = cropsOf(region).filter(c => within(day, ...TIMES[c]));
  return now.length ? now[Math.floor(draw * now.length)] : null;
}

/** What the board of a stand says */
export const boardOf = (region, crop) => `${shortName(region).replace('경남', '')} ${CROPS[crop].name}`;

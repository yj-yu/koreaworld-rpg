// Cooperative lot model. Prices, quantities, production windows and shelf
// lives are estimates for play, not market reports or food safety advice.
// Sales of existing roadside crops follow their own narrower daily windows.
import { CROPS } from '../../countryside/roadside/crops.js';

// Window is inclusive and may cross New Year. Quantities are for a local
// collection point, not county production. Reserved stock is processed or
// stored produce and can be sent separately outside the picking season.
function product(name, start, end, kg, base, output, life, reserve, sector = 'field') {
  return { name, start, end, kg, base, output, life, reserve, sector };
}
export const goods = {
  cabbage: product('고랭지 배추', 7, 10, 10, 14500, 44, 3, '절임배추'),
  beef: product('한우 정육', 1, 12, 2, 97000, 8, 1, null, 'cattle'),
  chili: product(CROPS.chili.name, 8, 10, 3, 55000, 16, 7, '고춧가루'),
  ginseng: product('수삼', 9, 11, 2, 64000, 9, 4, '홍삼'),
  rice: product('햅쌀', 9, 11, 10, 28000, 54, 10, '저장미'),
  tea: product('녹차', 4, 7, 1, 48000, 14, 8, '덖음차'),
  kelp: product('다시마', 5, 7, 5, 12500, 32, 2, '건다시마', 'sea'),
  apple: product(CROPS.apple.name, 9, 11, 5, 23500, 26, 5, '저장 사과'),
  garlic: product(CROPS.garlic.name, 5, 6, 5, 32000, 23, 6, '저장 마늘'),
  anchovy: product('멸치', 4, 6, 3, 19000, 19, 1, '마른멸치', 'sea'),
  tangerine: product(CROPS.tangerine.name, 10, 2, 5, 13500, 36, 5, '감귤 가공품'),
  corn: product(CROPS.corn.name, 6, 9, 5, 16000, 27, 2, '냉동 옥수수'),
  yuja: product(CROPS.yuja.name, 11, 12, 3, 18000, 17, 4, '유자청'),
  onion: product(CROPS.onion.name, 6, 7, 10, 14000, 35, 6, '저장 양파'),
  pear: product('나주 배', 9, 11, 5, 24500, 25, 5, '저장 배'),
  sweetpotato: product(CROPS.sweetpotato.name, 9, 11, 5, 14500, 30, 6, '저장 고구마'),
  chestnut: product('공주 알밤', 9, 10, 4, 23000, 18, 6, '깐밤'),
  strawberry: product(CROPS.strawberry.name, 12, 4, 2, 21000, 20, 1, '딸기잼'),
  grape: product(CROPS.grape.name, 8, 10, 3, 18000, 22, 2, '포도즙'),
  chamoe: product(CROPS.chamoe.name, 4, 7, 5, 22500, 24, 3, '참외장아찌'),
  watermelon: product(CROPS.watermelon.name, 6, 8, 8, 17000, 19, 3, '수박즙'),
  melon: product(CROPS.melon.name, 6, 9, 4, 21000, 18, 3, '멜론 가공품'),
  peach: product(CROPS.peach.name, 7, 9, 3, 19000, 22, 2, '복숭아 병조림'),
  persimmon: product(CROPS.persimmon.name, 10, 11, 5, 18000, 21, 4, '말린 단감'),
  jujube: product(CROPS.jujube.name, 9, 11, 2, 24000, 13, 4, '건대추'),
  nut: product(CROPS.chestnut.name, 9, 10, 4, 23000, 18, 6, '깐밤'),
  // Harbour activities supply approximate seasonal cues. Quantities,
  // quality, prices and trading windows are fictional.
  squid: product('오징어', 9, 1, 3, 24500, 23, 1, '마른오징어', 'sea'),
  laver: product('물김', 12, 3, 5, 14500, 31, 1, '마른김', 'sea'),
  mustard: product('생미역', 3, 5, 5, 12000, 22, 2, '건미역', 'sea'),
  webfoot: product('주꾸미', 9, 11, 2, 32000, 15, 1, '냉동 주꾸미', 'sea'),
  octopus: product('문어', 7, 11, 3, 41000, 13, 1, '자숙 문어', 'sea'),
  oyster: product('굴', 10, 3, 3, 26000, 21, 1, '건굴', 'sea'),
  plum: product(CROPS.plum.name, 6, 8, 3, 15000, 18, 2, '자두청'),
};

export function season(product, month) {
  const length = (product.end - product.start + 12) % 12 + 1;
  const offset = (month - product.start + 12) % 12;
  if (offset >= length) return 0;
  if (length === 12) return 1;
  return .65 + .35 * Math.sin(Math.PI * (offset + .5) / length);
}

// Work rotations at the packing point. Reduced loading capacity during
// handoff and on the night shift still permits small deliveries.
const duties = {
  field: [[5, '밭 준비'], [7, '수확 작업'], [13, '선별 작업'], [16, '출하 준비']],
  sea: [[4, '출항 준비'], [6, '해상 작업'], [10, '위판 준비'], [14, '저온 포장']],
  cattle: [[5, '사료 급여'], [9, '축사 관리'], [13, '냉장 검수'], [17, '저온 포장']],
  storage: [[6, '재고 점검'], [9, '가공 작업'], [13, '포장 작업'], [16, '출하 준비']],
};

export function shift(product, month, hour) {
  const role = season(product, month) ? product.sector : 'storage';
  const shifts = duties[role];
  let i = shifts.length - 1;
  while (i >= 0 && !(hour >= shifts[i][0])) i--;
  const onDuty = shifts[i];
  if (!onDuty || hour >= 20) return { task: '야간 당직', limit: 1 };
  if (hour === 12) return { task: '교대 시간', limit: 2 };
  return { task: onDuty[1], limit: 12 };
}

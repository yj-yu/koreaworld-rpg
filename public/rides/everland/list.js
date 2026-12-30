// The rides as people know them: name, where to get on (metres from the anchor of the model), how near. `kinds` leave from the same place.
import { TENTS, TOPSPIN } from './sizes.js';
import { TURNING } from './turning.js';
import { WAYS, partOf } from './ways.js';
import { FIXED, TOURS } from './tours.js';

export const RIDES = [
  { name: '롤링 엑스 트레인', kinds: ['xtrain'], gate: [-4, 27], r: 13 }, { name: 'T익스프레스', kinds: ['texpress'], gate: [69, 19], r: 17 }, { name: '레이싱 코스터', kinds: ['racing'], gate: [-22, 6], r: 9 },
  { name: '썬더폴스', kinds: ['boatfall', 'boatfall#1', 'boatfall#2'], gate: [44, -8], r: 10 }, { name: '아마존 익스프레스', kinds: [0, 1, 2, 3].map(i => 'boatriver' + (i ? '#' + i : '')), gate: 'start', r: 11 },
  { name: '페스티벌 트레인', kinds: ['train'], gate: [-27, -38], r: 12, icon: '🚂' }, { name: '허리케인', kinds: ['hurricane'], gate: [0, 0], r: 16 }, { name: '렛츠 트위스트', kinds: ['twist'], gate: [0, 0], r: 11 }, { name: '챔피언쉽 로데오', kinds: ['rodeo'], gate: [0, 0], r: 14.5 },
  { name: '더블 락스핀', kinds: ['topspin'], gate: TOPSPIN.at, r: 15 }, { name: '콜럼버스 대탐험', kinds: ['ship', 'ship2'], gate: [2.3, -5], r: 18 },
  ...['로보트카', '피터팬', '회전컵', '비행기', '스카이댄싱'].map((name, k) => ({ name, kinds: ['tent' + k], gate: TENTS[k].slice(0, 2), r: TENTS[k][2] + 1 })),
  { name: '메가스톰', kinds: ['boatstorm', 'boatstorm#1'], gate: [25, 46], r: 11, bay: true }, { name: '타워 래프트', kinds: ['boatraft'], gate: [-12, -3], r: 7, bay: true }, { name: '타워 부메랑고', kinds: ['boatgo'], gate: [-5, 4], r: 7, bay: true }, { name: '아쿠아루프', kinds: ['boatloop'], gate: [-31.5, 7], r: 8, bay: true },
  ...TOURS,
];
export const KINDS = RIDES.flatMap(r => r.kinds);
export const base = kind => kind.split('#')[0], runOf = kind => +(kind.split('#')[1] || 0);

/** Which moving parts there are, and on which model they stand */
export function partList() {
  const out = [];
  for (const [kind, R] of Object.entries(TURNING)) for (const name of Object.keys(R.pose(0))) out.push({ name, at: R.at, kind });
  for (const [kind, W] of Object.entries(WAYS)) for (let run = 0; run < (W.runs || 1); run++) for (let c = 0; c < W.cars; c++) out.push({ name: partOf(kind, run, c), at: W.at, kind, car: c });
  for (const { name, at } of FIXED) out.push({ name, at });
  return out;
}
export const wayOf = kind => WAYS[base(kind)] && (WAYS[base(kind)].way || base(kind));

// What grows on the dry fields of a county.
// Sources: 1,964 ha of sweet potatoes in Haenam, a tenth of the country (Wikitree 1077900); 1,152 ha of spring onions planned in Jindo (Sidae 2021-04-23), which with
//   Sinan supplies the country from December to May (Kyongbuk Maeil 2025-07-08); Haenam is the largest grower of autumn and winter cabbage (Weekly Kyunghyang 2026-12-14); highland
//   radish: 86 % of the country's 2,645 ha in Gangwon (state.gwd.go.kr, 2024), a quarter of the crop in Naemyeon of Hongcheon above 600 m (Kyeongin Ilbo 1605597);
//   highland cabbage on Anbandegi, Maebongsan and Gwinemi, some 300 ha together (JAKO201734963727052), above 600 to 800 m (nongsaro); Hadong had 1,048 ha of tea in
//   2008 (RDA webzine 2020-09), from the Seomjin river up the valley of Hwagae (korea.kr 148842894); garlic of the north in Uiseong, Danyang and Seosan, of the
//   south along the coast (korea.kr 156589417).
// ESTIMATED: every share below, and the crops of counties without a speciality.

/** Shares of programmes (calendar.js) by name of the mix; soil: key of SOILS in look.js */
export const MIXES = {
  north: { soil: 'brown', grow: { pepper: 2, maize: 2, 'potato+radish': 2, soybean: 3, perilla: 2, sesame: 1 } },
  middle: { soil: 'brown', grow: { pepper: 3, soybean: 3, perilla: 1, sesame: 2, 'potato+cabbage': 2, sweetPotato: 1 } },
  south: { soil: 'brown', grow: { 'garlic+sesame': 2, 'onion+soybean': 2, soybean: 2, pepper: 2, sesame: 1, sweetPotato: 1, 'potato+cabbage': 2 } },
  honam: { soil: 'red', grow: { 'onion+soybean': 2, 'garlic+sesame': 1, sweetPotato: 2, pepper: 2, soybean: 2, sesame: 1, 'potato+cabbage': 2 } },
  highland: { soil: 'dark', grow: { highCabbage: 6, highRadish: 3, highPotato: 3 } },
  muan: { soil: 'red', grow: { 'onion+soybean': 5, 'garlic+sesame': 2, sweetPotato: 2, 'potato+cabbage': 2, scallion: 1 } },
  sinan: { soil: 'red', grow: { scallion: 5, 'garlic+sesame': 3, 'onion+soybean': 3, pepper: 1 } },
  jindo: { soil: 'red', grow: { scallion: 6, winterCabbage: 3, sweetPotato: 1, 'garlic+sesame': 2 } },
  haenam: { soil: 'red', grow: { cabbage: 3, winterCabbage: 3, sweetPotato: 3, 'garlic+sesame': 1, 'onion+soybean': 1, radish: 1 } },
  changnyeong: { soil: 'brown', grow: { 'garlic+soybean': 5, 'onion+soybean': 5, pepper: 1, soybean: 1 } },
  namhae: { soil: 'brown', grow: { 'garlic+sesame': 8, sweetPotato: 1, soybean: 1, scallion: 2 } },
  uiseong: { soil: 'brown', grow: { 'garlic+soybean': 7, pepper: 2, soybean: 2, sesame: 1 } },
  yeongyang: { soil: 'brown', grow: { pepper: 7, soybean: 2, sesame: 1, 'potato+cabbage': 2 } },
  goesan: { soil: 'brown', grow: { 'maize+cabbage': 4, pepper: 4, soybean: 3, sesame: 1 } },
  hongcheon: { soil: 'brown', grow: { maize: 6, pepper: 1, soybean: 2, 'potato+radish': 2, perilla: 1 } },
  yeoju: { soil: 'red', grow: { sweetPotato: 6, soybean: 2, pepper: 1, perilla: 1, sesame: 1, 'potato+radish': 1 } },
  gochang: { soil: 'red', grow: { sweetPotato: 3, pepper: 3, 'onion+soybean': 2, 'potato+cabbage': 2, soybean: 1, sesame: 1 } },
  westGarlic: { soil: 'red', grow: { 'garlic+soybean': 5, pepper: 2, sweetPotato: 2, soybean: 1, sesame: 1, 'potato+radish': 1 } },
  danyang: { soil: 'red', grow: { 'garlic+soybean': 5, maize: 3, pepper: 2, soybean: 2 } },
  pepper: { soil: 'brown', grow: { pepper: 6, soybean: 2, sesame: 2, perilla: 1, 'potato+cabbage': 1 } },
  onion: { soil: 'brown', grow: { 'onion+soybean': 6, 'garlic+soybean': 2, soybean: 2, pepper: 1, sesame: 1 } },
  sweetPotato: { soil: 'red', grow: { sweetPotato: 5, pepper: 2, soybean: 2, sesame: 1, 'potato+cabbage': 2 } },
  tea: { soil: 'brown', grow: { tea: 1 } },
  buckwheat: { soil: 'brown', grow: { buckwheat: 9, maize: 1, highPotato: 2 } },
  rapeseed: { soil: 'brown', grow: { rapeseed: 9, 'garlic+sesame': 2, soybean: 1 } },
};

const COUNTIES = {
  muan: ['무안군'], sinan: ['신안군'], jindo: ['진도군'], haenam: ['해남군'], changnyeong: ['창녕군'], namhae: ['남해군'], uiseong: ['의성군'], yeongyang: ['영양군'],
  goesan: ['괴산군'], hongcheon: ['홍천군'], yeoju: ['여주시'], gochang: ['고창군'], westGarlic: ['서산시', '태안군'], danyang: ['단양군'],
  pepper: ['청송군', '봉화군', '안동시', '음성군', '청양군', '제천시', '임실군', '순창군'], onion: ['함양군', '합천군', '거창군', '산청군', '함평군', '고령군'],
  sweetPotato: ['당진시', '영암군', '익산시', '이천시', '강화군'],
  honam: ['강진군', '고흥군', '곡성군', '광산구', '광양시', '구례군', '나주시', '담양군', '목포시', '보성군', '순천시', '여수시', '영광군', '완도군', '장성군', '장흥군', '화순군',
    '김제시', '부안군', '완주군', '전주시', '정읍시', '남원시', '군산시'],
};
const OF = new Map(Object.entries(COUNTIES).flatMap(([mix, names]) => names.map(n => [n, mix])));

/** Counties with farms on the high plains and ridges, and the height in metres from which they grow summer vegetables */
const HIGHLAND = new Set(['강릉시', '태백시', '정선군', '평창군', '삼척시', '영월군', '홍천군', '횡성군', '인제군', '무주군', '장수군']);
export const HIGH = 600;

/** Places known for one crop: [name, latitude, longitude, metres round it, mix] */
export const PLACES = [
  ['Bongpyeong in Pyeongchang', 37.615, 128.375, 4200, 'buckwheat'],
  ['Hagwon farm in Gochang', 35.365, 126.545, 1500, 'buckwheat'],
  ['Hwagae in Hadong', 35.225, 127.645, 5200, 'tea'],
  ['Agyang in Hadong', 35.155, 127.705, 2200, 'tea'],
  ['Hoecheon and Botjae in Boseong', 34.7, 127.083, 3600, 'tea'],
  ['Maengbang in Samcheok', 37.392, 129.215, 1800, 'rapeseed'],
  ['Namji in Changnyeong', 35.387, 128.475, 1800, 'rapeseed'],
];

/** Name of the mix at a place. xz(lat, lon) -> [x, z] as env.xz; y: metres above the sea */
export function mixAt(county, lat, x, z, y, xz) {
  for (const [, a, b, r, mix] of PLACES) {
    const [px, pz] = xz(a, b);
    if ((x - px) ** 2 + (z - pz) ** 2 < r * r) return mix;
  }
  if (y > HIGH && HIGHLAND.has(county)) return 'highland';
  return OF.get(county) || (lat > 37.1 ? 'north' : lat > 35.75 ? 'middle' : 'south');
}

export const SLOTS = 12;

/** The twelve kinds of fields of a mix: [{ programme, t }]. One programme fills neighbouring slots, from its first to its last fields of the year */
export function slotsOf(name) {
  const grow = Object.entries(MIXES[name].grow);
  const sum = grow.reduce((n, [, w]) => n + w, 0);
  const out = [];
  let upTo = 0;
  for (const [programme, w] of grow) {
    upTo += w;
    const n = Math.round(upTo / sum * SLOTS) - out.length;
    for (let k = 0; k < n; k++) out.push({ programme, t: (k + .5) / n });
  }
  return out;
}

// Which counties are known for what grows under cover, for scripts/bake-country-houses.mjs: [pattern of 'sido|county', kind, most yards].
// Sources
//   Sweet peppers: Pyeongchang and Hwacheon, Jinju and Haman, Gimje and Namwon, Hwasun and Yeonggwang are the main places (Jeju Agricultural Research and
//     Extension Services, agri.jeju.go.kr, with the figures of 2011).
//   Strawberries: Damyang is one of the main places (newdaily.co.kr 2026-02-23).
//   Cut flowers: Gimhae for roses, Gimhae, Changwon, Taean and Gurye for gypsophila (gimhae.go.kr 00510/00513/03742).
//   Cattle: the share of cattle farms in public/data/nature/farmland.json, see data/farm/README.md.
// ESTIMATED (common knowledge): peppers in Cheorwon, strawberries in Nonsan, Jinju, Miryang and Sancheong, shiitake in Jangheung and Buyeo, button mushrooms in
//   Buyeo and Boryeong, winter mushrooms in Cheongdo, flowers in Goyang and Paju, and how many yards a county gets.
const KNOWN = [
  [/^경남\|(진주시|함안군)$/, 'glass', 7],
  [/^전북\|(김제시|남원시)$/, 'glass', 7],
  [/^전남\|(화순군|영광군)$/, 'glass', 6],
  [/^강원\|(철원군|평창군|화천군)$/, 'glass', 6],
  [/^충남\|논산시$/, 'berry', 14],
  [/^전남\|담양군$/, 'berry', 12],
  [/^경남\|(진주시|밀양시|산청군)$/, 'berry', 10],
  [/^전남\|장흥군$/, 'logs', 16],
  [/^충남\|부여군$/, 'logs', 8],
  [/^충남\|(부여군|보령시)$/, 'shroom', 10],
  [/^경북\|청도군$/, 'shroom', 8],
  [/^전남\|장흥군$/, 'shroom', 5],
  [/^경기\|(고양시|파주시)$/, 'flower', 9],
  [/^경남\|(김해시|창원시)$/, 'flower', 10],
  [/^충남\|태안군$/, 'flower', 12],
  [/^전남\|구례군$/, 'flower', 5],
];

export const knownFor = area => KNOWN.filter(([where]) => where.test(area)).map(([, kind, most]) => ({ kind, most }));

/** Yards with a night cover and spare film: beside greenhouses anywhere, so many in a county with this number of greenhouses */
export const coversOf = greenhouses => Math.min(12, Math.round(greenhouses / 25));

/** Farmyards for cattle in a county, by its share of cattle farms (.05 where nothing is known, .2 in Hongseong) */
export const cattleOf = share => Math.round(4 + 110 * Math.max(0, share - .05));

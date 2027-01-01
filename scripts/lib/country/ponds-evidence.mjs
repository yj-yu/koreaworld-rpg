// Where fish, shrimp, lotus root and water parsley are farmed inland: bus stops named after a farm, and counties known for one.
//   Stops: data/bus/official/stops.tsv.gz, Korea Transportation Safety Authority, data.go.kr, no restrictions on use. The farm lies near its stop, not on it.
//   Trout: first raised below the dam of Hwacheon in 1965 (segye.com 20261128503335); Pyeongchang yields 30 percent of the country's trout (knnews.co.kr 1352705),
//     the oldest farms are in Mitan-myeon.
//   Eel: South and North Jeolla yield 71.9 and 21.3 percent, 202 of the 236 farms of South Jeolla are pond farms (National Fisheries Research and Development
//     Institute, koreascience.or.kr JAKO201127250032643).
//   Shrimp: the shrimp station of the National Institute of Fisheries Science is in Taean (mt.co.kr 2020110812122681683); farms in Hwado-myeon and on Jumundo,
//     Ganghwa (incheon.go.kr FI010301 12070).
//   Lotus root: Ansim (Banyawol) in Dong-gu and Bongchon-ri in Habin-myeon, Daegu (imaeil.com 2009111911310828481, 2012030111254768206); the white lotus of Muan is
//     one of the two varieties grown on farms (nongsaro.go.kr 207254).
//   Water parsley: Pyeongyang-ri in Cheongdo-eup, the valley of Hanjae, under film (encykorea.aks.ac.kr E0080046).
// ESTIMATED (common knowledge, no source looked up): Jeongseon and Yeongwol for trout beyond the farms named by stops, the counties within Jeolla for eel, Sinan and
//   Seosan for shrimp, Gimje and Jeongeup for catfish, Haman for lotus root, Jeonju and Naju for water parsley. How many farms a county gets is a guess for all.
import { nationalStops } from '../../bus/lib.mjs';
import { xz } from '../korea-cells.mjs';

const HOME = 13000; // the area of Seoul, public/countryside/index.js

/** Names in full or in part that mean a farm. A plain 'fish farm' does not say which fish: earth ponds are the usual ones in the lowland */
const NAMED = [
  ['trout', /송어장(?!낚시)|송어양식장/],
  ['eel', /^양만장(앞|입구)?$|장어양식장/],
  ['shrimp', /새우양식장/],
  ['catfish', /양어장(앞|입구|$)|메기양식장/],
  ['snail', /우렁(이)?농장/],
  ['tunnels', /미나리농(원|장)/],
];

export function kindOfStop(name) {
  return NAMED.find(([, words]) => words.test(name.replace(/\s+/g, '')))?.[0] ?? null;
}

/** [{ kind, x, z, name }], one for the stops on both sides of a road */
export function farmStops(stops = nationalStops()) {
  const out = [];
  for (const { name, lat, lon } of stops) {
    const kind = kindOfStop(name);
    if (!kind) continue;
    const [x, z] = xz(lon, lat);
    if (Math.hypot(x, z) < HOME || out.some(s => s.kind === kind && Math.hypot(s.x - x, s.z - z) < 600)) continue;
    out.push({ kind, x, z, name });
  }
  return out.sort((a, b) => a.x - b.x || a.z - b.z);
}

/** [towns 'sido|county|town', kind, farms at most] */
export const CLUSTERS = [
  [/^강원\|평창군\|미탄면$/, 'trout', 4], [/^강원\|평창군\|(평창읍|방림면|대화면|용평면|진부면|봉평면)$/, 'trout', 6],
  [/^강원\|정선군\|/, 'trout', 5], [/^강원\|영월군\|/, 'trout', 5], [/^강원\|화천군\|/, 'trout', 4],
  [/^전북\|고창군\|/, 'eel', 9], [/^전남\|영광군\|/, 'eel', 9], [/^전남\|나주시\|/, 'eel', 6], [/^전남\|강진군\|/, 'eel', 6],
  [/^전남\|신안군\|/, 'shrimp', 12], [/^충남\|태안군\|/, 'shrimp', 8], [/^충남\|서산시\|/, 'shrimp', 5], [/^인천\|강화군\|/, 'shrimp', 7],
  [/^전북\|김제시\|/, 'catfish', 9], [/^전북\|정읍시\|/, 'catfish', 7],
  [/^전남\|무안군\|/, 'lotus', 7], [/^대구\|동구\|/, 'lotus', 6], [/^대구\|달성군\|하빈면$/, 'lotus', 5], [/^경남\|함안군\|/, 'lotus', 6],
  [/^경북\|청도군\|청도읍$/, 'tunnels', 9], [/^전북\|전주시[^|]*\|/, 'parsley', 5], [/^전남\|나주시\|/, 'parsley', 4],
];

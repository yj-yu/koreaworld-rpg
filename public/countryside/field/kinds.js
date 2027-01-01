// What may stand at a place, by its surroundings and the day. Pure rules.
// A thing that is built stays all year, so it is drawn first and without looking at the day. The places left over belong to the seasons.
// Every kind has a draw of its own: when one season ends, the things of another do not move.
// ESTIMATED: every share, and the lists of counties, which follow what a county is known for.
import { hash } from '../../nature/kit.js';
import { drying, guarded, harvest, honey, latitude, manured, planting, wired } from './calendar.js';

/** Leaf tobacco was, and here and there still is, a cash crop of the hills: earth walled curing barns are left in these counties */
export const TOBACCO = new Set(['영월군', '정선군', '평창군', '횡성군', '홍천군', '원주시', '괴산군', '음성군', '보은군', '제천시', '단양군', '충주시',
  '안동시', '예천군', '문경시', '봉화군', '영양군', '청송군', '의성군', '상주시', '진안군', '임실군', '장수군']);
/** Watermelons and melons of the open field */
export const MELONS = new Set(['고창군', '함안군', '의령군', '부여군', '논산시', '음성군', '진천군',
  '안동시', '봉화군', '양구군', '곡성군', '영암군', '나주시', '창원시']);

/**
 * place: { i, j, z, rice (a paddy next to it), slope, wood (forest within 90 m), county }
 * Kinds that stay: [name, seed, share]
 */
function staying(p) {
  if (p.rice) return [['canal', 201, .26], ['well', 202, .08], ['hut', 203, .05]];
  return [
    ['lookout', 204, MELONS.has(p.county) ? .2 : .05],
    ['hut', 203, .12],
    ['well', 202, .08],
    ['hives', 205, p.wood ? .06 : .01],
  ];
}

function seasonal(p, day) {
  const lat = latitude(p.z);
  const out = [];
  if (p.rice) {
    if (planting(day, lat)) out.push(['planting', 211, .34]);
    if (harvest(day, lat)) out.push(['harvest', 212, .22]);
    if (guarded(day, lat)) out.push(['scarecrows', 213, .3]);
    // small sloping paddies in the hills are still cut by hand
    if (drying(day, lat) && p.wood) out.push(['sheaves', 214, .22]);
  }
  if (honey(day, lat) && p.wood) out.push(['hives', 215, .3]);
  if (wired(day) && p.wood && !p.rice) out.push(['fence', 216, .4]);
  if (manured(day)) out.push(['manure', 217, .24]);
  return out;
}

const draw = (p, list) => list.find(([, seed, share]) => hash(p.i, p.j, seed) < share)?.[0] || null;

/** The kind at a place on a day, or null */
export const kindOf = (p, day) => draw(p, staying(p)) || draw(p, seasonal(p, day));

/** What a village has at its edge: a curing barn in the tobacco hills, else now and then a rice mill or a grain store. v: { x, z, houses } */
export function villageKind(v, county, rice) {
  const x = Math.round(v.x);
  const z = Math.round(v.z);
  if (TOBACCO.has(county) && hash(x, z, 221) < .2) return 'barn';
  if (!rice || v.houses < 25) return null;
  const q = hash(x, z, 222);
  return q < .12 ? 'mill' : q < .27 ? 'store' : null;
}

// What an industrial site makes and what its yard holds.
//   MEASURED: for some 630 of them the map says it (industrial=*, product=*). ESTIMATED: all others, drawn from the trade of the region (REGIONS: the towns that are known for
//   their steel, ships, cars or chemicals; circles and shares by hand) and from the size of the site. No company is meant.
import { hash } from '../../../../public/nature/kit.js';
import { xz } from '../../korea-cells.mjs';

/** Sites of the map that are something else, or that another module draws */
const NONE = new Set(['mine', 'port', 'container_terminal', 'water', 'water_works', 'wellsite', 'substation', 'electrical', 'telecommunication', 'communication', 'wastewater_plant', 'water_purification',
  'concrete_plant', 'bus_depot', 'agriculture', 'arms', 'utilities']);
const NO_MAKING = new Set(['pier', 'breakwater', 'embankment', 'water_works', 'wastewater_plant', 'sewage_works', 'pumping_station', 'dam']);

const OF_INDUSTRY = {
  depot: 'depot', warehouse: 'goods', storage: 'goods', logistics: 'goods', distribution: 'goods', distributor: 'goods', scrap_yard: 'scrap', auto_wrecker: 'scrap', shipyard: 'ship',
  steelmaking: 'steel', steel: 'steel', oil: 'chemical', refinery: 'chemical', natural_gas: 'chemical', gas_storage: 'chemical', gas_plant: 'chemical', gas: 'chemical', lpg: 'chemical',
  oil_storage: 'chemical', petroleum_terminal: 'chemical', timber: 'timber', forestry: 'timber', paper_mill: 'timber', brickyard: 'mineral', glass: 'mineral', slaughterhouse: 'food',
  food_industry: 'food', food: 'food', bakery: 'food', brewery: 'food', grinding_mill: 'food', automotive_industry: 'car', automotive_parts: 'parts', machine_shop: 'parts', plastics: 'light', ink: 'light',
  waste_disposal: 'scrap', incinerator: 'mineral',
};
const OF_PRODUCT = {
  concrete: 'mineral', asphalt_concrete: 'mineral', bricks: 'mineral', rice: 'food', food: 'food', tea: 'food', honey: 'food', cars: 'car', car: 'car', car_bumpers: 'parts', tyres: 'light', steel: 'steel',
  wood: 'timber', semiconductor: 'clean', electronics: 'clean',
};

/** Trades of a region: [latitude, longitude, km, shares]. The first that holds a place counts */
const REGIONS = [
  [36.0, 129.39, 7, { steel: .7, parts: .3 }],                    // Pohang
  [34.93, 127.73, 7, { steel: .65, goods: .15, parts: .2 }],      // Gwangyang
  [36.97, 126.7, 9, { steel: .6, parts: .25, goods: .15 }],       // Dangjin
  [37.0, 126.42, 7, { chemical: .75, goods: .25 }],               // Daesan
  [34.84, 127.69, 8, { chemical: .8, goods: .2 }],                // Yeosu
  [35.44, 129.34, 6, { chemical: .55, steel: .2, parts: .25 }],   // Onsan
  [35.51, 129.35, 4.5, { chemical: .6, parts: .25, goods: .15 }], // Ulsan, south
  [35.53, 129.43, 4, { ship: .8, parts: .2 }],                    // Ulsan, east
  [35.56, 129.36, 6, { parts: .6, car: .15, steel: .25 }],        // Ulsan, north
  [34.89, 128.66, 11, { ship: .75, steel: .1, parts: .15 }],      // Geoje
  [34.98, 128.4, 9, { ship: .6, parts: .4 }],                     // Goseong and Tongyeong
  [34.77, 126.45, 7, { ship: .6, steel: .15, parts: .25 }],       // Yeongam
  [35.21, 128.65, 9, { parts: .6, steel: .3, goods: .1 }],        // Changwon
  [35.95, 126.58, 9, { car: .1, ship: .15, chemical: .15, food: .15, parts: .3, goods: .15 }], // Gunsan
  [37.48, 126.64, 5, { steel: .4, timber: .3, goods: .2, scrap: .1 }], // Incheon, by the old harbour
  [36.1, 128.38, 8, { clean: .5, light: .3, parts: .2 }],         // Gumi
  [35.09, 128.86, 6, { parts: .5, steel: .25, goods: .25 }],      // Noksan
  [37.32, 126.75, 9, { parts: .5, light: .3, steel: .1, goods: .1 }], // Banwol and Sihwa
  [37.2, 127.42, 16, { goods: .6, light: .25, food: .15 }],       // Icheon and Yongin
];
const ELSEWHERE = { parts: .26, light: .24, goods: .18, food: .14, steel: .05, timber: .05, mineral: .05, scrap: .03 };

const middles = REGIONS.map(([la, lo, km, shares]) => [...xz(lo, la), km * 1000, shares]);

function drawn(shares, seed) {
  const all = Object.entries(shares);
  let t = hash(seed, 1, 121) * all.reduce((s, e) => s + e[1], 0);
  return (all.find(([, share]) => (t -= share) < 0) || all[0])[0];
}

const known = (table, words) => (words || '').split(';').map(w => table[w.trim()]).find(Boolean);

/** The use of a site: { use, said (the map says it) }, or null for what is no yard of a factory */
export function useOf({ kind, tags }, x, z, seed) {
  if (kind === 'garages') return { use: 'depot', said: true };
  if (NO_MAKING.has(tags.man_made) || NONE.has(tags.industrial) || tags.floating || tags.animal || tags.produce || tags.construction || tags.product === 'weapons') return null;
  const said = known(OF_PRODUCT, tags.product) || known(OF_INDUSTRY, tags.industrial);
  if (said) return { use: said, said: true };
  const region = middles.find(([a, b, r]) => Math.hypot(a - x, b - z) < r);
  return { use: drawn(region?.[3] || ELSEWHERE, seed), said: false };
}

/** The use of one hall in a district that the map draws whole: its neighbours make other things */
export const useIn = (use, x, z, seed) => (hash(seed, 2, 122) < .35 ? use : useOf({ kind: 'industrial', tags: {} }, x, z, seed).use);

/**
 * What a yard holds by its use.
 *   wall: things along the halls and the edge of the site, the first ones wanted most, yard: things that stand free in open ground, serve: what serves a large hall,
 *   small: a small one
 *   dock: share of the halls with loading docks, shift: share of large plants that work through the night, fence: walls or fences, lorry: types of lorry, load: loads of a flat bed
 */
export const USES = {
  goods: { wall: ['goods:film', 'goods:carton', 'boxes', 'forklift', 'goods:empty'], yard: ['boxes', 'goods:film'], serve: [], dock: .9, shift: .5, fence: ['mesh', 'chain'], lorry: ['van', 'rigid', 'box', 'rigid'] },
  parts: { wall: ['goods:empty', 'turnings', 'steel', 'goods:film', 'forklift', 'boxes'], yard: ['steel', 'part:vessel', 'boxes'], serve: ['filter', 'cooler'], small: 'cyclone', dock: .3, shift: .3, fence: ['block', 'mesh', 'chain'], lorry: ['rigid', 'flat', 'rigid'], load: [1, 2] },
  light: { wall: ['goods:carton', 'goods:empty', 'goods:drums', 'boxes', 'forklift', 'goods:bags'], yard: ['boxes', 'goods:film'], serve: ['cooler', 'filter', 'silos'], dock: .5, shift: .35, fence: ['mesh', 'block', 'chain'], lorry: ['rigid', 'van', 'box'] },
  clean: { wall: ['goods:film', 'boxes', 'goods:empty'], yard: ['boxes'], serve: ['cooler', 'cooler', 'columns'], dock: .7, shift: .8, fence: ['mesh'], lorry: ['rigid', 'van', 'tank'] },
  food: { wall: ['goods:empty', 'goods:bags', 'forklift', 'goods:carton', 'boxes'], yard: ['silos', 'goods:film'], serve: ['silos', 'cooler'], small: 'flue', dock: .8, shift: .4, fence: ['mesh', 'chain'], lorry: ['rigid', 'van', 'rigid'] },
  steel: { wall: ['coils', 'steel', 'steel', 'turnings', 'coils', 'forklift', 'boxes'], yard: ['gantry', 'coils', 'steel', 'steel'], serve: ['filter', 'filter', 'cooler'], dock: .1, shift: .7, fence: ['block', 'chain'], lorry: ['flat'], load: [0, 0, 1, 2] },
  ship: { wall: ['steel', 'part:block', 'steel', 'goods:drums', 'turnings', 'boxes'], yard: ['gantry', 'part:block', 'part:block', 'steel'], serve: ['filter'], dock: .05, shift: .3, fence: ['block', 'mesh', 'chain'], lorry: ['flat'], load: [1, 1, 2] },
  car: { wall: ['boxes', 'goods:empty', 'goods:film', 'forklift'], yard: ['cars', 'cars', 'cars', 'boxes'], serve: ['filter', 'cooler', 'cooler'], dock: .8, shift: .8, fence: ['mesh', 'block'], lorry: ['van', 'rigid', 'box'] },
  chemical: { wall: ['goods:drums', 'goods:bags', 'boxes', 'rack', 'forklift'], yard: ['columns', 'rack', 'columns', 'goods:drums'], serve: ['columns', 'cooler', 'silos'], dock: .3, shift: .95, fence: ['chain', 'mesh'], lorry: ['tank', 'tank', 'box'] },
  timber: { wall: ['goods:boards', 'goods:boards', 'logs', 'forklift', 'goods:empty'], yard: ['logs', 'logs', 'goods:boards', 'grab'], serve: ['filter', 'silos'], small: 'cyclone', dock: .15, shift: .1, fence: ['sheets', 'chain'], lorry: ['flat', 'rigid'], load: [3] },
  mineral: { wall: ['bunker', 'goods:film', 'goods:bags', 'forklift', 'bunker'], yard: ['bunker', 'goods:film', 'silos'], serve: ['silos', 'filter'], dock: .1, shift: .4, fence: ['sheets', 'chain'], lorry: ['flat', 'rigid'], load: [1] },
  scrap: { wall: ['scrap', 'bales', 'turnings', 'bales', 'boxes'], yard: ['scrap', 'grab', 'scrap'], serve: [], dock: 0, shift: 0, fence: ['sheets'], lorry: ['flat', 'rigid'], load: [2] },
  depot: { wall: ['boxes', 'goods:empty'], yard: ['lorry', 'lorry', 'boxes'], serve: [], dock: .1, shift: .4, fence: ['chain', 'mesh'], lorry: ['box', 'van', 'rigid'] },
};

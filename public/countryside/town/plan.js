// What stands at a place of a town today, and where: pure rules, tested by tests/countryside-town.mjs.
//   u runs along the road, to the right for somebody who looks at the road from the place, v towards the road, both from the middle of the place.
//   A piece is { shape, u, v, r, turn, part }: r the radius of the ground it needs, turn against the direction to the road. Pieces of another part are drawn as a site
//   of their own, so that the mesh can leave some of a full yard out.
// ESTIMATED: which town has parcel lockers or an arch of lights, and how the things are set out.
import { hash } from '../../nature/kit.js';
import { away, bedding, busHere, cold, greeting, heat, message, parasolOpen, scooters, squareShow, trade, walkers, wreaths } from './calendar.js';
import { isEup } from './regions.js';

const SIDEWAYS = Math.PI / 2;
export const seedOf = p => Math.round(p.x) * 31 + Math.round(p.z);

/**
 * The day of a place as short words: what has to be built anew when it changes. now: { day, hour, weekday, holiday, wind }
 * Everything that layout() asks of the calendar is in here
 */
export function stateOf(place, { day, hour, weekday, holiday, wind }) {
  const seed = seedOf(place);
  const draw = k => hash(seed, k, 21);
  switch (place.role) {
    case 'notice': return { ...message(day, seed & 255), lockers: draw(1) < (isEup(place.town) ? .5 : .15) };
    case 'crossing': return { open: parasolOpen(day, wind) };
    case 'rest': return { sign: heat(day) ? '무더위쉼터' : cold(day) ? '한파쉼터' : '쉼터', walkers: walkers(day, hour, seed) };
    case 'square': {
      const show = squareShow(day, draw(2) < (isEup(place.town) ? .75 : .35));
      return { show, bed: bedding(day), arch: draw(3) < .4, words: show === 'lights' ? greeting(day) : '' };
    }
    case 'clinic': {
      if (holiday) return { scooters: 0, bus: false }; // the health post is shut and its round falls out
      const bus = busHere(day, hour, weekday, seed);
      return { scooters: Math.min(bus ? 2 : 3, scooters(day, hour, weekday, seed)), bus };
    }
    case 'lot': return { trade: trade(day, hour, weekday, seed, place) };
    case 'rental': return away(day);
    case 'memorial':
    case 'march': return { wreaths: wreaths(day, place.role === 'march') };
    default: return {};
  }
}

const LOTS = {
  rice: [
    ['truck', 0, 3.7, 2.7, SIDEWAYS, { load: 'bags' }],
    ['bags', -3.6, -.6, 1.7, 0, { n: 3 }],
    ['bags', -1.2, -3.6, 1.7, 0, { n: 2 }],
    ['pallet', -.4, -.4, .9, .06, { goods: 'rice', layers: 5 }],
    ['pallet', 1.3, -.5, .9, -.05, { goods: 'rice', layers: 3 }],
    ['forklift', 3.9, -.6, 1.6, -.6, {}],
    ['inspection', 2.6, -3.8, 1.2, 0, {}],
  ],
  cabbage: [
    ['truck', -.6, 2.6, 2.7, SIDEWAYS, { load: 'cabbage' }],
    ['heap', -2.4, -.9, 1.5, 0, {}],
    ['netting', .6, -.7, 1, .2, { goods: 'radish' }],
    ['price', 2.9, 2.4, .5, 0, { words: ['김장 배추', '무'] }],
  ],
  onion: [
    ['pallet', -3.6, 1, .9, .04, { goods: 'onion', layers: 7 }],
    ['pallet', -2.1, 1.1, .9, -.03, { goods: 'onion', layers: 7 }],
    ['pallet', -3.5, -.7, .9, 0, { goods: 'onion', layers: 7 }],
    ['pallet', -2, -.6, .9, .05, { goods: 'onion', layers: 5 }],
    ['truck', 2.7, 0, 2.7, .1, { load: 'onion' }],
  ],
  garlic: [
    ['pallet', -3.4, 1.2, .9, .04, { goods: 'garlic', layers: 6 }],
    ['pallet', -1.9, 1.3, .9, -.05, { goods: 'garlic', layers: 6 }],
    ['pallet', -2.6, -.5, .9, .1, { goods: 'garlic', layers: 4 }],
    ['truck', 2.7, 0, 2.7, -.1, { load: 'garlic' }],
  ],
  seedlings: [
    ['trays', -1.9, 2.2, 1.7, 0, { crop: 0 }],
    ['trays', 1.6, 2.1, 1.7, 0, { crop: 1 }],
    ['trays', -1.8, -.2, 1.7, 0, { crop: 2 }],
    ['price', 3.8, 1.6, .5, 0, { words: ['고추 모종', '가지, 토마토'] }],
    ['truck', 0, -3.4, 2.7, SIDEWAYS, { load: null }],
  ],
  fertiliser: [
    ['pallet', -3, .6, .9, .05, { goods: 'compost', layers: 7 }],
    ['pallet', -1.4, .7, .9, -.04, { goods: 'compost', layers: 7 }],
    ['pallet', .2, .6, .9, .02, { goods: 'fertiliser', layers: 6 }],
    ['pallet', -2.2, -1.1, .9, .08, { goods: 'compost', layers: 7 }],
    ['pallet', 2, .5, .9, -.1, { goods: 'fertiliser', layers: 3 }],
  ],
};

/** Pieces of a place in a state */
export function layout(place, state) {
  const seed = seedOf(place);
  const out = [];
  const put = (shape, u, v, r, turn = 0, more = {}) => out.push({ shape, u, v, r, turn, seed: Math.floor(hash(seed, out.length, 22) * 1e4), ...more });

  switch (place.role) {
    case 'notice':
      put('mapBoard', -1.2, .9, 1.1, 0, { town: place.town, county: place.county });
      put('led', 1.3, 1.1, .5, 0, { town: place.town, text: state.text, col: state.col });
      if (state.lockers) put('lockers', 1.1, -1.2, .95);
      break;
    case 'crossing':
      put('parasol', 0, 0, .3, 0, { open: state.open });
      break;
    case 'rest':
      put('shelter', 0, -.6, 1.5, 0, { sign: state.sign });
      for (let i = 0; i < state.walkers; i++) put('walker', i ? -1.75 : 1.75, .75, .4, (hash(seed, i, 23) - .5) * 1.4);
      break;
    case 'square':
      if (state.show === 'flowers') put('flowerTower', 0, 0, 1.3, 0, { bed: state.bed });
      if (state.show === 'lights') put(state.arch ? 'lightArch' : 'lightTree', 0, 0, 1.7, 0, { words: state.words });
      for (const [u, v] of [[-2.9, 1.4], [2.9, 1.4], [-2.9, -1.4], [2.9, -1.4]]) put('tub', u, v, .75, 0, { bed: state.bed });
      break;
    case 'clinic':
      put('charger', -3.1, 2.6, .5);
      for (let i = 0; i < state.scooters; i++) put('scooter', -1.9 + i * 1.15, 2.6, .5, Math.PI + (hash(seed, i, 24) - .5) * .3);
      if (state.bus) put('healthBus', 0, -1.3, 3, SIDEWAYS);
      break;
    case 'lot':
      for (const [shape, u, v, r, turn, more] of LOTS[state.trade] || []) put(shape, u, v, r, turn, more);
      break;
    case 'rental':
      put('rentalSign', 0, 6, 1.2);
      put('rotavator', -3.6, 3.4, 1.1);
      put('trencher', -.6, 3.4, .9);
      put('rotavator', 2.6, 3.3, 1.1, .08);
      if (!state.combine) put('combine', -5, -1.6, 1.5, 0, { part: 1 });
      if (!state.tractor) put('tractor', -1.8, -1.4, 1.4, 0, { part: 2 });
      if (!state.transplanter) put('transplanter', 1.2, -1.3, 1.4, 0, { part: 3 });
      put('tiller', 4.3, -1.2, 1.2, -SIDEWAYS, { part: 3 });
      break;
    case 'memorial':
    case 'march':
      put('monument', 0, -.4, 1.9, 0, { words: place.role === 'march' ? '삼일운동 기념비' : '충혼탑' });
      for (const u of [-2.7, 2.7]) put('juniper', u, -1, .6);
      if (state.wreaths) for (const u of [-.8, .8]) put('wreath', u, 2, .5);
      break;
  }
  return out;
}

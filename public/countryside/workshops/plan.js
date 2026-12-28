// What stands in a yard today, and where: pure rules, tested by tests/countryside-workshops.mjs.
//   u runs along the wall behind the yard, to the left for somebody who leaves the building, v away from the wall, both from the middle of the yard.
//   A piece is { shape, u, v, r, turn, part }: r the radius of the ground it needs, turn against the front of the yard. Pieces of another part are drawn as a site of
//   their own, so that the mesh can leave some of a full yard out.
// ESTIMATED: all of it. The yards follow what is usual in the trade, no single one was surveyed.
import { hash } from '../../nature/kit.js';
import * as cal from './calendar.js';

const SIDEWAYS = Math.PI / 2;
export const seedOf = p => Math.round(p.x) * 31 + Math.round(p.z);

/** Stone by county: the black one of Boryeong, else granite */
export const stoneOf = county => (county === '보령시' ? 'black' : county === '익산시' ? 'pale' : 'grey');

/** Outline of the jars, see JARS of public/countryside/yard/regions.js */
export function jarsOf(sido) {
  if (/경남|경북|울산|부산|대구/.test(sido)) return 'south';
  if (/전남|전북|광주/.test(sido)) return 'west';
  return { 강원: 'east', 제주: 'jeju' }[sido] || 'middle';
}

/** The day of a yard as short words: it is built anew when they change. now: { day, hour, weekday, holiday } */
export function stateOf(place, now) {
  const seed = seedOf(place);
  const { day, hour } = now;
  const open = cal.working(now, seed);
  const moving = cal.moving(now, seed);
  const spot = moving ? 1 + hour % 2 : 0; // the fork lift truck is somewhere else every hour, and inside when nobody works
  const visit = moving && hash(seed, day * 24 + hour, 42) < .4; // a lorry is being loaded
  switch (place.kind) {
    case 'goods': return { open, spot, visit };
    case 'metal': return { spot, visit };
    case 'rice': return { open, intake: cal.riceIntake(day), visit: moving && (cal.riceIntake(day) || visit) };
    case 'mix': return { open, frost: cal.frost(day), mixers: moving ? Math.floor(hash(seed, day * 24 + hour, 43) * (cal.frost(day) ? 1.3 : 2.6)) : open ? 2 : 1 };
    case 'saw': return { spot, layers: cal.logLayers(day) };
    case 'stone': return { spot };
    case 'block': return { spot, visit };
    case 'onggi': return { clay: cal.clayOutside(day, hour) };
    case 'fruit': return { open, spot, full: cal.apples(day), visit };
    case 'brine': return { season: cal.brineSeason(day), visit };
    case 'ginseng': return { drying: cal.ginsengDrying(day, hour), open };
    case 'scrap': return { visit };
    case 'gate': return { bikes: open ? 3 + Math.floor(hash(seed, day, 44) * 4) : 1 };
    case 'scale': return { open, visit: moving && hash(seed, day * 24 + hour, 45) < .6 };
    default: return {};
  }
}

/** Pieces of a yard in a state */
export function layout(place, state) {
  const seed = seedOf(place);
  const draw = k => hash(seed, k, 46);
  const out = [];
  const put = (shape, u, v, r, turn = 0, more = {}) => out.push({ shape, u, v, r, turn, seed: Math.floor(hash(seed, out.length, 47) * 1e4), ...more });
  const askew = () => (hash(seed, out.length, 48) - .5) * .14;
  /** The two places a fork lift truck goes to and fro between: [u, v, turn] */
  const forklift = (...spots) => { if (state.spot) put('forklift', ...spots[state.spot - 1].slice(0, 2), 1.5, spots[state.spot - 1][2], { part: 1 }); };

  switch (place.kind) {
    case 'goods': {
      const packed = draw(1) < .5 ? 'carton' : 'film';
      put('office', -4, -5.2, 2.6, 0, { lit: state.open });
      for (let i = 0; i < 3; i++) put('wrapped', .6 + i * 1.45, -5.4, .8, askew(), { packed, high: 1 + Math.floor(draw(10 + i) * 2) });
      for (let i = 0; i < 2; i++) put('wrapped', 1.3 + i * 1.5, -3.9, .8, askew(), { packed, high: 1 });
      put('empties', 5.4, -4.2, .8, askew(), { n: 6 + Math.floor(draw(4) * 6), plastic: draw(5) < .5 });
      put('empties', 5.5, -2.8, .8, askew(), { n: 3 + Math.floor(draw(6) * 5), plastic: draw(5) < .5 });
      if (draw(7) < .6) put('rack', -5.6, -.6, 1.6, SIDEWAYS, { part: 1 });
      put('flood', 6.8, -.6, .3, -SIDEWAYS, { part: 1 });
      forklift([1.6, -.8, Math.PI], [-1.6, 1.2, SIDEWAYS]);
      if (state.visit) put('truck', 2.4, 4, 2.7, SIDEWAYS, { load: null, part: 2 });
      break;
    }
    case 'metal':
      put('cyclone', -4.6, -4.3, 1.9);
      put('pipes', 2.6, -5.2, 2.2, SIDEWAYS, { part: 1 });
      put('beams', 2.6, -2.9, 2.2, SIDEWAYS, { part: 2, rust: draw(2) < .5 });
      put('turnings', -5.4, .4, 1.6, SIDEWAYS, { part: 1 });
      put('empties', -1.8, -5.6, .8, askew(), { n: 5, plastic: false });
      forklift([-1.2, -1.6, SIDEWAYS], [3.4, .6, Math.PI]);
      if (state.visit) put('truck', .4, 4, 2.7, SIDEWAYS, { load: null, part: 2 });
      break;
    case 'rice':
      put('silos', -2.2, -4, 5.4);
      put('flood', 5.4, -7.2, .3);
      if (state.intake) {
        put('bags', 5.4, -3.6, 1.7, 0, { n: 4, part: 1 });
        put('bags', 5.6, .2, 1.7, 0, { n: 4, part: 2 });
      } else {
        put('empties', 5.2, -4, .8, askew(), { n: 10, plastic: true, part: 1 });
        put('empties', 5.2, -2.5, .8, askew(), { n: 8, plastic: true, part: 1 });
      }
      if (state.visit) put('truck', -1.2, 4.4, 2.7, SIDEWAYS, { load: state.intake ? 'bags' : null, part: 2 });
      break;
    case 'mix':
      put('bunkers', -5, -5, 4.6, 0, { frost: state.frost });
      put('batch', 4, -4.8, 4.3, 0, { part: 1 });
      if (state.mixers > 0) put('mixer', -4.6, 3.4, 3.6, SIDEWAYS, { part: 2 });
      if (state.mixers > 1) put('mixer', 4.4, 3.6, 3.6, SIDEWAYS, { part: 3 });
      put('flood', -.4, -8.6, .3);
      break;
    case 'saw':
      put('logs', -4, -4.4, 2.3, SIDEWAYS, { layers: state.layers });
      put('logs', -4, -.6, 2.3, SIDEWAYS, { layers: state.layers - 1, part: 1 });
      put('bandsaw', 2.6, -4.6, 2.8, 0, { part: 2 });
      put('planks', 1.4, .2, 1.5, 0, { n: 6, part: 2 });
      put('planks', 3.2, .3, 1.5, 0, { n: 4, part: 2 });
      put('sawdust', 6.6, -2.4, 1.3);
      forklift([.6, 4, 0], [4.6, 3.6, 2.6]);
      break;
    case 'stone': {
      const stone = stoneOf(place.county);
      put('gangsaw', -4.4, -4.4, 2.8, 0, { stone, part: 1 });
      put('rawblocks', 2.6, -5, 2.8, 0, { stone });
      put('slabs', 6.6, -1.6, 1.3, -SIDEWAYS, { stone });
      put('kerbs', .4, -.8, .9, askew(), { stone });
      put('kerbs', 2.1, -.7, .9, askew(), { stone });
      if (stone === 'black' || draw(3) < .4) put('steles', -4.8, 1.2, 1.8, 0, { stone, part: 1 });
      forklift([.8, 2.4, Math.PI], [4.2, 2.6, SIDEWAYS]);
      break;
    }
    case 'block':
      for (let i = 0; i < 6; i++) put('blocks', -5 + (i % 3) * 1.5, -5 + Math.floor(i / 3) * 1.6, .8, askew(), { made: i % 3 === 2 ? 'paver' : 'block', high: 1 + (draw(20 + i) < .4 ? 1 : 0), part: i < 3 ? 0 : 1 });
      put('rings', 2.6, -4.6, 1.8, 0, { part: 2 });
      put('empties', 5.8, -3.4, .8, askew(), { n: 9, plastic: false });
      forklift([-3.4, -.6, Math.PI], [1.4, -.8, Math.PI]);
      if (state.visit) put('truck', -.6, 4, 2.7, SIDEWAYS, { load: null, part: 2 });
      break;
    case 'onggi': {
      const style = jarsOf(place.sido);
      for (let i = 0; i < 3; i++) put('potrows', -3.7 + i * 3.6, -4.2 + (i === 1 ? -.9 : 0), 1.8, 0, { style, part: i });
      put('smallpots', -3.4, -.6, 1.6, 0, { style, part: 3 });
      if (state.clay) put('greenware', 2.6, -.8, 1.9, 0, { style, part: 3 });
      break;
    }
    case 'fruit':
      for (let i = 0; i < 4; i++) put('crates', -4.6 + (i % 2) * 2.7, -5 + Math.floor(i / 2) * 2.8, 1.7, 0, { full: state.full > (i ? i > 1 ? 2 : 1 : 0), high: state.full > 1 ? 6 : 7, part: i });
      put('wrapped', 1.6, -5.8, .8, askew(), { packed: 'carton', high: 1 });
      put('wrapped', 3.1, -5.9, .8, askew(), { packed: 'carton', high: state.full > 1 ? 2 : 1 });
      put('flood', 6.9, -3.2, .3, -SIDEWAYS);
      forklift([1.2, -2.8, SIDEWAYS], [4.4, -1.4, 2.6]);
      if (state.visit) put('truck', 2.4, 3.8, 2.7, SIDEWAYS, { load: null, part: 2 });
      break;
    case 'brine':
      put('drums', -3.2, -3.8, 1.7, 0, { n: state.season ? 10 : 6 });
      if (state.season) put('drums', .6, -4.1, 1.7, 0, { n: 10, part: 1 });
      put('pallet', 3.7, -3.9, .9, askew(), { goods: 'fertiliser', layers: state.season ? 6 : 4, part: 1 }); // white sacks: salt
      put('trolley', 1.2, -1.6, .7, .5, { part: 2 });
      put('tubs', -3.4, -1, 1.2, 0, { part: 2 });
      if (state.visit) put('truck', .8, 2.8, 2.7, SIDEWAYS, { load: null, part: 2 });
      break;
    case 'ginseng':
      put('washing', -4, -3.4, 1.5);
      for (let i = 0; i < 2; i++) put('drying', -.6 + i * 3.4, -2.9, 1.7, 0, { full: state.drying, part: i });
      put('shadenets', 4.2, .4, 1.2);
      if (state.open) put('empties', -4.6, -.6, .8, askew(), { n: 4, plastic: true });
      break;
    case 'scrap':
      put('heap', -3.2, -3.4, 3.1);
      put('bales', 2.4, -5, 1.8, 0, { part: 1 });
      put('turnings', 5.4, -2, 1.6, SIDEWAYS, { part: 1 });
      if (state.visit) put('truck', .6, 3.6, 2.7, SIDEWAYS, { load: null, part: 2 });
      break;
    case 'gate':
      put('parksign', .4, 2, 1.9, 0, { words: place.sign });
      put('bikes', .4, -2, 1.9, 0, { n: state.bikes, part: 1 });
      put('busstop', -3.2, .3, .8);
      break;
    case 'scale':
      put('weighbridge', 1, 1, 3.4, SIDEWAYS);
      put('cabin', 1, -3, 1.4, 0, { lit: state.open });
      put('flood', -4.4, -3.2, .3);
      if (state.visit) put('truck', 1, 1, 2.7, SIDEWAYS, { load: 'bags', part: 1 });
      break;
  }
  return out;
}

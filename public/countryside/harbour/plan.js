// What a place at the water side holds: pure rules, tested by tests/countryside-harbour.mjs.
//   u runs along the shore, v towards the sea from the edge of the quay, so everything stands at v below 0. Only tetrapods lie in the water: they have no v.
//   A piece is { shape, u, v, r, turn, n }: radius of its ground, turn against the direction to the sea, n a fixed number for its looks.
// ESTIMATED: all of it, but which gear and which work belongs where, see regions.js and seasons.js. Heaps lie in one line along the edge with a way behind them, racks and larger things behind that way.
import { hash } from '../../nature/kit.js';
import { coastOf, oysters, potsOf } from './regions.js';
import { ashore, outNow, strung, workAt } from './seasons.js';

export const RADIUS = 28; // of a site: the edge may be 14 m off the baked place
export const SIDE = 9.5;  // metres to either side

/** 'drying', 'bulteok', 'armour', 'oysters', 'landing', 'gear' or null: a fifth of the quiet shore stays empty */
export function kindOf(spot, day) {
  const draw = q => hash(spot.x, spot.z, q);
  const coast = coastOf(spot.x, spot.z);
  if (coast === 'jeju' && !spot.port && draw(1) < .3) return 'bulteok';
  if (workAt(spot.county, day, draw(2))) return 'drying';
  if (spot.open && !spot.port && (spot.mole || draw(3) < .3)) return 'armour';
  if (oysters(spot.county) && draw(4) < .3) return 'oysters';
  if (spot.port && draw(5) < .55) return 'landing';
  return spot.port || draw(6) < .8 ? 'gear' : null;
}

// A village keeps to one kind of pot. Its share on land changes by season.
function potOf(spot) {
  const kinds = potsOf(spot.county);
  return kinds[Math.floor(hash(spot.x, spot.z, 10) * kinds.length)];
}

const numberAshore = (pots, day) => pots ? Math.round(2 * ashore(pots, day)) : 0;

// Include only inputs that can change the mesh at a fixed location. The
// oyster pile changes size daily, while gear often lasts for months.
export function phaseOf(spot, kind, day) {
  if (kind === 'drying') return workAt(spot.county, day, hash(spot.x, spot.z, 2)).id;
  if (kind === 'oysters') return kind + day;
  if (kind === 'bulteok') return kind;
  return kind + numberAshore(potOf(spot), day);
}

/** Things for the edge of the quay, most typical of the coast first */
function gear(spot, day) {
  const coast = coastOf(spot.x, spot.z);
  const out = [];
  const pots = potOf(spot);
  for (let k = numberAshore(pots, day); k > 0; k--) out.push(pots);
  out.push('heap', 'heap', 'coil', 'anchor');
  if (coast === 'east') out.push('flags', 'floats', 'heap');
  if (coast === 'south') out.push('drums', 'drums', 'floats');
  if (coast === 'west') out.push('anchor', 'drums', 'flags');
  if (coast === 'jeju') out.push('tewak', 'floats', 'flags', 'coil');
  return out;
}

const LANDING = ['crates', 'crates', 'tub', 'boxes', 'cart', 'pallets', 'vat', 'coil'];

/** Takes n things from a bag in a fixed order for the place, no thing twice before the bag is empty */
function draw(bag, n, spot, seed) {
  const order = bag.map((shape, i) => [hash(spot.x + i * 7, spot.z - i * 13, seed), shape]).sort((a, b) => a[0] - b[0]);
  return Array.from({ length: Math.min(n, order.length) }, (_, i) => order[i][1]);
}

export function layout(spot, kind, day, hour) {
  const out = [];
  const q = k => hash(spot.x, spot.z, k);
  const put = (shape, u, v, r, turn = 0, more = {}) => out.push({ shape, u, v, r, turn, n: Math.floor(q(out.length + 40) * 1e4), ...more });
  // a line of small things along the edge, 3.1 m apart, each a little out of line
  const line = (shapes, from, v, seed) => shapes.forEach((shape, i) => {
    put(shape, from + i * 3.1 + .5 * (q(seed + i) - .5), v + .5 * (q(seed + 9 + i) - .5), 1.25, (q(seed + 18 + i) - .5) * 1.1);
  });
  const flip = q(20) < .5 ? -1 : 1;

  if (kind === 'drying') {
    const work = workAt(spot.county, day, q(2));
    const busy = outNow(work, hour);
    // racks and mats turn to the noon sun whichever way the quay runs
    for (const side of [-1, 1]) put(work.id, side * 4.9, -8.2, 4.5, -spot.yaw, { busy });
    if (work.id === 'anchovy') put('stove', flip * 7.6, -2.1, 1.3, Math.PI);
    line(draw(['crates', 'tub', 'boxes', 'pallets'], 2, spot, 5), flip > 0 ? -5.6 : 1.9, -2.1, 60);
  } else if (kind === 'bulteok') {
    put('bulteok', 0, -5.5, 3.1, Math.PI);
    put('tewak', flip * 5, -4.2, 1.25);
    put('tewak', flip * 7.8, -5.4, 1.25, 1);
  } else if (kind === 'armour') {
    for (let k = -2; k <= 2; k++) put('tetrapod', k * 2.6 + .5 * (q(70 + k) - .5), undefined, 1.2, q(80 + k) * 6);
    put('warning', flip * 8, -2.4, .4, Math.PI);
    line(draw(gear(spot, day), 2, spot, 6), -1.6, -4.2, 60);
  } else if (kind === 'oysters') {
    put('mound', flip * 4.6, -7.6, 3.7);
    put(strung(day) ? 'strings' : 'drums', flip * -3.6, -6.6, 2.4);
    line(draw(['drums', 'tub', 'coil', 'pallets', 'crates'], 3, spot, 7), -3.4, -2, 60);
  } else {
    const landing = kind === 'landing';
    const things = draw(gear(spot, day), 6, spot, 8);
    line(landing ? draw(LANDING, 4, spot, 9) : things.slice(2), -4.65, -2.9, 60);
    line(things.slice(0, 2), flip > 0 ? -8 : 4.9, -9.4, 90);
    const beacon = landing || q(21) < .3;
    put(beacon ? 'beacon' : 'hung', flip * 3.4, -9, beacon ? .8 : 2.6, beacon ? 0 : (q(22) - .5) * .5);
  }
  return out;
}

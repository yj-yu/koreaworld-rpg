// What stands at a place and where, as { shape, u, v, turn, w, d, ... } in its frame, each a rectangle for itself, as in ../works/plan.js.
//   A hall: u along the wall with the loading side, v away from it, v = 0 the wall itself.   A store: the frame of its building.   A yard: the frame of the ground.
// ESTIMATED: all of it, sized to the wall or the ground that the bake found. Pure rules, tested by tests/countryside-freight.mjs.
import { hash } from '../../nature/kit.js';
import { enclosure } from '../works/plan.js';

const { PI, floor, max, min, round } = Math;
const BAY = 4.5;    // metres from door to door of a loading dock
const STALL = 5;    // and from post to post of an auction hall
const EACH = 4;     // doors of one thing, so that only the near ones show their details
export const DOCK = 3.4;  // depth of the canopy over the doors
export const OPEN = 4.6;  // and of the one before an auction hall
export const TRAILER = { w: 2.6, d: 13 };
const LORRY = { w: 2.2, d: 5.6 };
const PARKED = 14;  // vehicles in a lorry park, as many as the shared mesh can show together
const INSET = 3;    // metres from the edge of a yard to the things in it

export const seedOf = p => round(p.x) * 31 + round(p.z);
/** Height of the canopy under the eaves of a building that is h metres high */
export const canopyOf = h => min(5.1, h - .4);

/** The bays along a wall in threes and fours: [{ u, w, n, first }] */
function runs(w, pitch) {
  const n = max(1, floor(w / pitch));
  const parts = Math.ceil(n / EACH);
  const out = [];
  for (let k = 0, first = 0; k < parts; k++) {
    const own = floor((n - first) / (parts - k));
    out.push({ u: (first + own / 2 - n / 2) * pitch, w: own * pitch, n: own, first });
    first += own;
  }
  return { n, out };
}

const beside = place => place.things.map((q, i) => ({ turn: 0, ...q, no: i }));

function hallPlan(place, { open }) {
  const { w, d, h, sign, kind } = place;
  const seed = seedOf(place);
  const cold = kind !== 'logistics';
  const { n, out } = runs(w, BAY);
  const pieces = out.map(q => ({ shape: 'docks', wall: true, loose: true, u: q.u, v: DOCK / 2, w: q.w, d: DOCK, n: q.n, first: q.first, up: canopyOf(h), open, cold, turn: 0 }));
  pieces.push({ shape: 'board', wall: true, loose: true, u: 0, v: DOCK + .15, w: min(w, [...sign].length * 1.1 + 1), d: .3, up: canopyOf(h), sign, turn: 0 });
  const long = d >= TRAILER.d + 3;
  let trailers = 0;
  for (let k = 0; k < n; k++) {
    const q = hash(seed, k, 81);
    const u = (k + .5 - n / 2) * BAY;
    if (long && q < .4 && trailers < 6) {
      pieces.push({ shape: 'trailer', u, v: 1 + TRAILER.d / 2, ...TRAILER, cold, turn: 0, no: k });
      trailers++;
    } else if (open && q > (long ? .78 : .5)) pieces.push({ shape: 'lorry', u, v: 1 + LORRY.d / 2, ...LORRY, turn: 0 });
  }
  return [...pieces, ...beside(place)];
}

function auctionPlan(place, { open, full }) {
  const { w, d, h, sign, goods } = place;
  const seed = seedOf(place);
  const { n, out } = runs(w, STALL);
  const up = min(canopyOf(h), 4.6);
  const pieces = out.map(q => ({ shape: 'stalls', wall: true, loose: true, u: q.u, v: OPEN / 2, w: q.w, d: OPEN, n: q.n, first: q.first, up, open, turn: 0 }));
  pieces.push({ shape: 'board', wall: true, loose: true, u: 0, v: OPEN + .15, w: min(w, [...sign].length * 1.1 + 1), d: .3, up, sign, turn: 0 });
  // the sorting line runs under the canopy, at the end where the goods come in; before the other bays they wait on pallets
  const line = w >= 20 && goods !== 'fish' ? 2 : 0;
  if (line) pieces.push({ shape: 'line', u: (line / 2 - n / 2) * STALL, v: 2.4, w: line * STALL - 1, d: 2, goods, full, open, turn: 0 });
  for (let k = line; k < n && full; k++) {
    if (hash(seed, k, 82) < full * .3) pieces.push({ shape: 'boxes', u: (k + .5 - n / 2) * STALL, v: 2.6, w: 3.8, d: 2.6, few: true, goods, full, turn: 0 });
  }
  if (open) for (let k = 0; k < n; k++) if (hash(seed, k, 83) < .35 && d >= 12) pieces.push({ shape: 'lorry', u: (k + .5 - n / 2) * STALL, v: OPEN + .8 + LORRY.d / 2, ...LORRY, turn: 0 });
  return [...pieces, ...beside(place).map(q => ({ ...q, goods, full }))];
}

function storePlan(place, { open }) {
  const things = place.yard.map((q, i) => ({ ...q, turn: q.side * PI / 2, no: i })).filter(q => q.shape !== 'lorry' || open);
  // the lorry of town/truck.js drives along +z: it stands along the wall
  const shell = { shape: 'shed', shell: true, loose: true, u: 0, v: 0, w: place.w, d: place.d, h: place.h, front: place.front, sign: place.sign, open, turn: 0, over: 1 };
  return [shell, ...things.map(q => (q.shape === 'lorry' ? { ...q, turn: q.turn + PI / 2, w: q.d, d: q.w } : q))];
}

/** Rows of pens under two roofs, the ring with its benches, the scale and the ramp by the gate */
function cattlePlan(place, { open, full }) {
  const { w, d } = place;
  const [iw, id] = [w - 2 * INSET, d - 2 * INSET];
  const front = 11;                          // depth that the ring and the ramp need along the gate
  const rows = id - front - 9 >= 11 ? 2 : 1; // roofs of pens, one behind the other
  const wide = min(12, iw / 2 - .5);
  const cols = min(3, floor(iw / (wide + 1)));
  const out = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) out.push({ shape: 'pens', u: (i + .5 - cols / 2) * (wide + 1), v: -d / 2 + INSET + 4.5 + j * 12, w: wide, d: 9, cells: max(2, round(wide / 4)), full, turn: 0 });
  }
  const line = d / 2 - INSET - 5;
  out.push({ shape: 'ring', u: w / 2 - INSET - 5.5, v: line, w: 11, d: 10, full, turn: 0 });
  out.push({ shape: 'scales', u: -w / 2 + INSET + 2, v: line - 2, w: 4, d: 2.6, full, turn: 0 });
  if (w >= 50) out.push({ shape: 'ramp', u: -w / 2 + INSET + 7.6, v: line - 1.5, w: 2.4, d: 6, turn: 0 }, { shape: 'office', u: w / 2 - INSET - 14.5, v: line, w: 5, d: 3.4, lit: open, turn: 0 });
  if (open && w >= 50) out.push({ shape: 'lorry', u: -w / 2 + INSET + 11, v: line - 1, ...LORRY, turn: 0 });
  return [...out, ...enclosure(place, -w * .12)];
}

/** Stacks of car shells along the back and the sides, the crane in the middle, bales and tyres by the gate */
function scrapPlan(place, { open }) {
  const { w, d } = place;
  const [iw, id] = [w - 2 * INSET, d - 2 * INSET];
  const out = [];
  const n = floor(iw / 6.6);
  for (let k = 0; k < n; k++) out.push({ shape: 'shells', u: (k + .5 - n / 2) * iw / n, v: -d / 2 + INSET + 2.4, w: 5.8, d: 4.8, turn: 0, no: k });
  const deep = floor((id - 4.8 - 1.5 - 5) / 6.4); // beside the crane, down to the strip along the gate
  for (let k = 0; k < deep; k++) out.push({ shape: 'shells', u: w / 2 - INSET - 2.9, v: -d / 2 + INSET + 4.8 + 1.5 + (k + .5) * 6.2, w: 5.8, d: 4.8, turn: 0, no: 20 + k });
  const v = d / 2 - INSET - 2;
  out.push({ shape: 'crane', u: -iw * .12, v: -d / 2 + INSET + 11.5, w: 9, d: 8, turn: 0, open });
  out.push({ shape: 'bales', u: -w / 2 + INSET + 2.2, v: -d / 2 + INSET + 8, w: 4, d: 1.6, turn: PI / 2 });
  out.push({ shape: 'tyres', u: -w / 2 + INSET + 1.8, v: -d / 2 + INSET + 13.2, w: 3.6, d: 3, turn: 0 });
  out.push({ shape: 'office', u: w / 2 - INSET - 2.6, v, w: 5, d: 3.4, lit: open, turn: 0 });
  if (w >= 44) out.push({ shape: 'turnings', u: w / 2 - INSET - 7.6, v, w: 3.2, d: 1.9, turn: 0 });
  return [...out, ...enclosure(place, -w * .16)];
}

/** Rows of trailers and lorries with a lane between them, the office and lights by the gate. By day more of them are on the road */
function lorryPlan(place, { open }) {
  const { w, d } = place;
  const seed = seedOf(place);
  const iw = w - 2 * INSET;
  const pitch = 3.9;
  const n = floor(iw / pitch);
  const rows = d >= 56 ? [-d / 2 + INSET + 6.5, -d / 2 + INSET + 32] : [-d / 2 + INSET + 6.5];
  const out = [];
  rows.forEach((v, j) => {
    for (let k = 0; k < n; k++) {
      const q = hash(seed, j * 40 + k, 84);
      if (q > (open ? .45 : .75) || out.length >= PARKED) continue;
      const u = (k + .5 - n / 2) * iw / n;
      if (q < .3) out.push({ shape: 'trailer', u, v, ...TRAILER, turn: 0, no: j * 40 + k });
      else out.push({ shape: 'lorry', u, v: v + 3, ...LORRY, turn: 0 });
    }
  });
  out.push({ shape: 'office', u: w / 2 - INSET - 3, v: d / 2 - INSET - 2, w: 5, d: 3.4, lit: open, turn: 0 });
  for (const e of [-1, 1]) out.push({ shape: 'flood', u: e * (w / 2 - 2.2), v: -d / 2 + INSET + 15, w: 1.4, d: .8, turn: -e * PI / 2 });
  return [...out, ...enclosure(place, -w * .1)];
}

const PLANS = { logistics: hallPlan, meat: hallPlan, cold: hallPlan, auction: auctionPlan, store: storePlan, cattle: cattlePlan, scrap: scrapPlan, lorries: lorryPlan };
export const piecesOf = (place, state) => PLANS[place.kind](place, state);

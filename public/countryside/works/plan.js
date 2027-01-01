// How the yard of a works is laid out: its things as { shape, u, v, turn, w, d, ... } in the frame of the yard (u to the right, v to the front, where the gate is),
// each a rectangle for itself. w and d are its own width and depth before it is turned. ESTIMATED: a usual order of such yards, sized to the ground that was found.
import { LOW } from './tank.js';

const { PI, floor, max, min, round } = Math;
const EDGE = 1;    // the fence stands this far inside the yard
const INSET = 3;   // and everything else this far
const GAP = 2;
const GATE = 6;
const SIGN = 3.2;  // wall with the name, left of the gate

const PANEL = 24;  // metres: longer sides of the fence are several things, so that only the near ones show their mesh

/** One side of the fence, its middle at u, v. gap: [from, to] along it, left open */
function side(u, v, turn, long, gap) {
  const n = Math.ceil(long / PANEL);
  const w = long / n;
  return Array.from({ length: n }, (_, k) => {
    const t = (k + .5 - n / 2) * w;
    return { shape: 'fence', u: u + t * Math.cos(turn), v: v - t * Math.sin(turn), turn, w, d: .3, gap: gap && gap.map(q => q - t) };
  });
}

/** The fence on four sides and the gate, its middle at u */
export function enclosure({ w, d, sign }, u) {
  const [a, b] = [w - 2 * EDGE, d - 2 * EDGE];
  return [
    ...side(0, b / 2, 0, a, [u - GATE / 2 - SIGN, u + GATE / 2 + .4]), ...side(0, -b / 2, 0, a),
    ...side(-a / 2, 0, PI / 2, b), ...side(a / 2, 0, PI / 2, b),
    { shape: 'gate', u, v: b / 2, turn: 0, w: GATE, d: .6, over: SIGN, sign },
  ];
}

/** Filters, clear water tank and chemicals round the settling basins */
export function waterPlan(work) {
  const { w, d } = work;
  const iw = w - 2 * INSET;
  const strip = 7;                              // depth along the front: chemicals and the way in
  const back = -d / 2 + INSET;
  const deep = d - 2 * INSET - strip - GAP;
  const basin = { w: iw * .55, d: min(deep, 34) };
  const side = iw * .45 - GAP;
  const filters = min(13, deep * .55);
  const clear = min(24, deep - filters - GAP);
  const right = w / 2 - INSET - side / 2;
  return [
    { shape: 'basin', u: -w / 2 + INSET + basin.w / 2, v: back + basin.d / 2, ...basin, cells: max(2, round(basin.w / 6.5)) },
    { shape: 'clearwater', u: right, v: back + clear / 2, w: side, d: clear },
    { shape: 'filters', u: right, v: back + clear + GAP + filters / 2, w: side, d: filters },
    { shape: 'chemicals', u: w / 2 - INSET - 8.5, v: d / 2 - INSET - strip / 2, w: 17, d: strip },
    ...enclosure(work, -w * .2),
  ];
}

/** The number of round tanks that fills a rectangle best: { nu, nv, r } */
export function tanksIn(w, d) {
  let best = null;
  for (let nu = 1; nu <= 3; nu++) {
    for (let nv = 1; nv <= 3; nv++) {
      const r = min(15, w / nu / 2 - .8, d / nv / 2 - .8);
      if (best && r < 5) continue;
      const fill = nu * nv * r * r;
      if (!best || fill > best.fill + 1e-6) best = { nu, nv, r, fill };
    }
  }
  return best;
}

/** Aeration tanks on the left, round settling tanks on the right, digesters and the sludge house along the front */
export function sewagePlan(work) {
  const { w, d } = work;
  const iw = w - 2 * INSET;
  const strip = 10;
  const back = -d / 2 + INSET;
  const deep = d - 2 * INSET - strip - GAP;
  const half = iw / 2 - GAP / 2;
  const out = [{ shape: 'aeration', u: -iw / 2 + half / 2, v: back + min(deep, 38) / 2, w: half, d: min(deep, 38), cells: max(2, round(half / 7)) }];
  const { nu, nv, r } = tanksIn(half, deep);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) out.push({ shape: 'clarifier', u: iw / 2 - half + (i + .5) * half / nu, v: back + (j + .5) * deep / nv, w: 2 * r, d: 2 * r, on: 0 });
  }
  const front = d / 2 - INSET - strip / 2;
  out.push({ shape: 'sludge', u: iw / 2 - 7, v: front, w: 14, d: 7 });
  if (w >= 70) for (const u of [-5, 5.5]) out.push({ shape: 'digester', u, v: front, w: 9, d: 9 });
  return [...out, ...enclosure(work, -w * .28)];
}

const BAYS = 9;
const TOWER = { w: 8, d: 9 };
/** The middle of the tower */
const towerOf = (w, d) => ({ u: w / 2 - INSET - 6, v: -d / 2 + INSET + 6 + TOWER.d / 2 });
const TRUCK = { w: 2.6, d: 8.6, pitch: 3.8 };

/** Aggregate bays along the left, the belt from them up to the batching tower at the right, silos behind it */
export function concretePlan(work) {
  const { w, d } = work;
  const back = -d / 2 + INSET;
  const long = min(34, d - 2 * INSET - 5);
  const tower = towerOf(w, d);
  const from = -w / 2 + INSET + BAYS + 1;
  const run = tower.u - TOWER.w / 2 - from - .6;
  const rise = min(13.5, 1.5 + run * .42); // a belt steeper than some 23 degrees lets the gravel roll back
  const out = [
    { shape: 'bays', u: -w / 2 + INSET + BAYS / 2, v: back + long / 2, turn: PI / 2, w: long, d: BAYS, cells: max(3, round(long / 8)) },
    { shape: 'conveyor', u: from + run / 2, v: tower.v, w: run, d: 2.4, rise },
    { shape: 'tower', ...tower, ...TOWER, inlet: rise },
    { shape: 'silos', u: tower.u, v: back + 2.4, w: 11.4, d: 4.6, n: 3 },
    { shape: 'pit', u: w / 2 - INSET - 4.5, v: d / 2 - INSET - 3, w: 9, d: 6 },
    { shape: 'office', u: w / 2 - INSET - 9 - GAP - 3.5, v: d / 2 - INSET - 2.5, w: 7, d: 4.6 },
  ];
  return [...out, ...enclosure(work, -w * .1)];
}

/** Where mixers stand in such a yard: one under the tower being filled, and up to four in a row before the belt. [{ u, v, w, d }], along v */
export function mixerSpots({ w, d }) {
  const tower = towerOf(w, d);
  const from = -w / 2 + INSET + BAYS + 1;
  const n = min(4, floor((tower.u - TOWER.w / 2 - 1 - from) / TRUCK.pitch));
  const row = Array.from({ length: n }, (_, k) => ({ u: from + (k + .5) * TRUCK.pitch, v: tower.v + 2 + TRUCK.d / 2 }));
  return [tower, ...row].map(q => ({ ...q, w: TRUCK.w, d: TRUCK.d }));
}

/** The shell over the building of the map, and what the bake found room for beside it */
export function millPlan(work) {
  const things = work.yard.map(q => {
    const bins = /^bins(\d)$/.exec(q.shape);
    return { ...q, shape: bins ? 'bins' : q.shape, turn: q.side * PI / 2, ...(bins && { n: +bins[1] }) };
  });
  return [{ shape: 'hall', u: 0, v: 0, w: work.w, d: work.d, h: work.h, front: work.front, sign: work.sign, big: work.kind === 'rpc', over: 2 }, ...things];
}

const tankPlan = work => work.tanks.map(([u, v, r]) => ({ shape: 'clarifier', u, v, w: 2 * r, d: 2 * r, on: LOW }));

const PLANS = { water: waterPlan, sewage: sewagePlan, concrete: concretePlan, mill: millPlan, rpc: millPlan };
export const piecesOf = work => (work.tanks ? tankPlan(work) : PLANS[work.kind](work));

// How a place where buses turn or stand is laid out: its things as { shape, u, v, turn, w, d, ... } in the frame of the ground (u to the right, v to the front, where
// the street is), each a rectangle for itself. ESTIMATED: a usual order of such places, sized to the ground that was found.
import { enclosure } from '../works/plan.js';

const { floor, min } = Math;
const STRIP = 3.6;                       // along the back of a turning place: what the drivers use
const BUS = { w: 2.5, d: 11 };           // the parked city bus of the game
const BAY = { w: 3.6, d: 12.4 };
const INSET = 3;
const SHED = { w: 15, d: 11 };

/** The circle a bus drives on such a pad: { u, v, r }, r to the middle of its track */
export const circleOf = ({ w, d }) => ({ u: 0, v: STRIP / 2, r: min(w, d - STRIP) / 2 - 1.9 });

function terminusPlan({ w, d, way, sign, paved }) {
  const back = -d / 2 + STRIP / 2;
  const left = -w / 2;
  const wide = w >= 22;
  const hut = wide ? { w: 6, d: 2.4 } : { w: 3, d: 2.4 };
  const out = [
    { shape: 'pad', u: 0, v: 0, w, d, way, paved, ring: circleOf({ w, d }) },
    { shape: 'hut', u: left + 1 + hut.w / 2, v: back - .3, ...hut },
    { shape: 'bench', u: left + hut.w + 2.6, v: back - .7, w: 1.8, d: .5 },
    { shape: 'board', u: left + hut.w + 4.7, v: back - .7, w: 1.1, d: .3 },
    { shape: 'tap', u: w / 2 - 1.6, v: back - .8, w: .9, d: .9 },
    { shape: 'tyres', u: 1.5, v: -d / 2 + STRIP - .2, w: min(8, w * .4), d: .4 },
    { shape: 'mirror', u: w / 2 - .7, v: d / 2 - .7, w: .6, d: .6 },
  ];
  if (sign) out.push({ shape: 'stone', u: left + 1.5, v: d / 2 - 1.2, w: 2.2, d: 1.2, sign });
  return out;
}

/** Bays along the back, right of the shed: { n, from, v } */
function baysOf({ w, d }) {
  const from = -w / 2 + INSET + SHED.w + 2;
  return { n: floor((w / 2 - INSET - from) / BAY.w), from, v: -d / 2 + INSET + BAY.d / 2 };
}

const gateOf = w => -w * .08;

function depotPlan(place) {
  const { kind, w, d, way } = place;
  const front = d / 2 - INSET;
  const right = w / 2 - INSET;
  const gate = gateOf(w);
  const out = [{ shape: 'yard', u: 0, v: 0, w, d, way, gate }];
  if (kind === 'depot') {
    const { n, from, v } = baysOf(place);
    out.push({ shape: 'bays', u: from + n * BAY.w / 2, v, w: n * BAY.w, d: BAY.d, n });
  }
  return [
    ...out,
    { shape: 'shed', u: -w / 2 + INSET + SHED.w / 2, v: -d / 2 + INSET + SHED.d / 2, ...SHED },
    { shape: 'wash', u: -w / 2 + INSET + 2.4, v: front - 3.4, w: 4.8, d: 6.4 },
    { shape: 'office', u: right - 3.75, v: front - 2.4, w: 7.5, d: 4.6 },
    ...(w >= 36 ? [{ shape: 'fuel', u: kind === 'depot' ? right - 11.5 : right - 3, v: kind === 'depot' ? front - 2 : -d / 2 + INSET + 2.4, w: 5.6, d: 4 }] : []),
    ...enclosure(place, gate),
  ];
}

export const piecesOf = place => (place.kind === 'terminus' ? terminusPlan(place) : depotPlan(place));

/** Where buses stand, their front to the street: [{ u, v, w, d }]. A pad too small for one beside the circle has none */
export function busSpots(place) {
  const { kind, w, d } = place;
  if (kind === 'terminus') return w >= 26 ? [{ u: w / 2 - 2.6, v: d / 2 - 2.2 - BUS.d / 2, ...BUS }] : [];
  if (kind !== 'depot') return [];
  const { n, from, v } = baysOf(place);
  return Array.from({ length: n }, (_, k) => ({ u: from + (k + .5) * BAY.w, v, ...BUS }));
}
export { BAY };

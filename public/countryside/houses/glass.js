// A glasshouse of several bays: ridge vents that open with the warmth, the crop behind the panes, white paint against the summer sun, a silver curtain and
// lamps on winter nights. The shared mesh has no transparent surfaces, so what is seen through the glass is painted on it.
// Source: 7 m wide bays, eaves at 4.5 m and ridge at 6.5 m are the measures of the multi-span house that was designed for tomatoes in Korea (koreascience.kr
//   JAKO201213459004452); 35 of the 46 registered types of multi-span houses are 8 to 8.5 m wide (Gunsan city, list of storm-proof types). ESTIMATED: the number of
//   bays, the length, the size of the vents, all colours, and that lamps and curtains are seen from outside like this.
import { mix, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, LAYER, LEAF, STEEL, face, pane, sidePane } from './parts.js';

export const BAY = 7;
export const EAVES = 4.5;
export const RIDGE = 6.5;
const PLINTH = .4;
const PANE = [.66, .76, .77];
const WASHED = [.87, .88, .85];
const CURTAIN = [.78, .8, .8];
const LAMP = [1, .83, .5];
const PINK = [.93, .6, .86];
const FLAP = 1.1; // metres down the roof
const RISE = [0, .28, .62]; // how far the free edge of a vent is lifted

/** Colours of walls and roof. state: [vents, curtain drawn, lamps, height of the crop 0 to 3, whitewash] */
export function look([, curtain, lamps, crop, washed], seed) {
  const light = seed % 5 ? LAMP : PINK;
  const roof = washed ? WASHED : curtain ? CURTAIN : PANE;
  return {
    roof: tint(roof, 1.04),
    upper: lamps ? mix(PANE, light, .7) : mix(PANE, roof, .6),
    lower: lamps ? mix(light, LEAF, .3) : mix(PANE, LEAF, crop ? .5 : 0),
    green: crop * 1.05,
    glow: lamps ? .16 : 0,
  };
}

export function* glasshouse(h, state, { bays }) {
  const { far, near, d, drop, seed } = h;
  const w = bays * BAY;
  const z = d / 2;
  const c = look(state, seed);
  const lift = RISE[state[0]];
  far.box(0, -drop, 0, w, drop + PLINTH, d, CONCRETE);
  const split = PLINTH + c.green;

  // walls: the crop below, the empty air of the house above it
  far.mark(0, c.glow);
  for (const way of [-1, 1]) {
    if (c.green) {
      sidePane(far, way * w / 2, PLINTH, 0, d, c.green, c.lower, way);
      pane(far, 0, PLINTH, way * z, w, c.green, c.lower, way);
    }
    sidePane(far, way * w / 2, split, 0, d, EAVES - split, c.upper, way);
    pane(far, 0, split, way * z, w, EAVES - split, c.upper, way);
    for (let b = 0; b < bays; b++) {
      const x = (b - (bays - 1) / 2) * BAY;
      face(far, [[x - BAY / 2, EAVES, way * z], [x + BAY / 2, EAVES, way * z], [x, RIDGE, way * z]], c.upper, [0, 0, way]);
    }
  }
  far.mark();
  yield;

  const slope = (RIDGE - EAVES) / (BAY / 2);
  for (let b = 0; b < bays; b++) {
    const x = (b - (bays - 1) / 2) * BAY;
    for (const e of [-1, 1]) {
      const at = (t, up, v) => [x + e * t, RIDGE - t * slope + up, v];
      face(far, [at(0, 0, -z), at(0, 0, z), at(BAY / 2, 0, z), at(BAY / 2, 0, -z)], c.roof, [e, 2, 0]);
      for (let i = 0; i <= 6; i++) { // glazing bars
        const v = (i / 6 - .5) * (d - .1);
        face(near, [at(.05, LAYER, v - .04), at(.05, LAYER, v + .04), at(BAY / 2, LAYER, v + .04), at(BAY / 2, LAYER, v - .04)], STEEL, [e, 2, 0]);
      }
      if (e < 0) continue;
      // the vent hangs from the ridge on the lee side; under the open flap it is dark
      const l = z - 1;
      const edge = [at(FLAP, .07 + lift, -l), at(FLAP, .07 + lift, l)];
      const hinge = [at(0, .07, -l), at(0, .07, l)];
      face(far, [hinge[0], hinge[1], edge[1], edge[0]], tint(c.roof, 1.05), [1, 2, 0]);
      if (!lift) continue;
      face(far, [hinge[0], hinge[1], edge[1], edge[0]], tint(c.roof, .7), [-1, -2, 0]);
      face(far, [at(.05, .035, -l), at(.05, .035, l), at(FLAP, .035, l), at(FLAP, .035, -l)], tint(PANE, .5), [1, 2, 0]);
      for (const v of [-.8, -.27, .27, .8]) near.bar(at(FLAP * .7, 0, v * l), at(FLAP - .05, .05 + lift, v * l), .025, .025, 3, STEEL);
    }
    yield;
  }
  // gutters between the bays, ridge caps
  for (let b = 0; b <= bays; b++) far.box((b - bays / 2) * BAY, EAVES - .08, 0, .26, .16, d + .1, tint(STEEL, 1.1), { bottom: true });
  for (let b = 0; b < bays; b++) near.box((b - (bays - 1) / 2) * BAY, RIDGE - .02, 0, .12, .12, d + .08, STEEL, { bottom: true });

  // frame of the walls
  for (const way of [-1, 1]) {
    for (let i = 0; i <= 8; i++) sidePane(near, way * (w / 2 + LAYER), PLINTH, (i / 8 - .5) * (d - .1), .08, EAVES - PLINTH, STEEL, way);
    for (let i = 0; i <= bays * 3; i++) {
      const x = (i / (bays * 3) - .5) * (w - .1);
      const top = RIDGE - Math.abs(((x + w / 2) % BAY) - BAY / 2) * slope;
      pane(near, x, PLINTH, way * (z + LAYER), .08, top - PLINTH - .05, STEEL, way);
    }
    sidePane(near, way * (w / 2 + LAYER), 2.4, 0, d, .08, STEEL, way);
    pane(near, 0, 2.4, way * (z + LAYER), w, .08, STEEL, way);
    yield;
  }
  // sliding door for trolleys in the front, on its rail
  const x = -(bays - 1) / 2 * BAY;
  pane(near, x, .02, z + 2 * LAYER, 2.6, 2.7, tint(PANE, .82));
  for (const e of [-1, 0, 1]) pane(near, x + e * 1.26, .02, z + 3 * LAYER, .08, 2.7, STEEL);
  near.box(x + .7, 2.74, z + .1, 4.2, .1, .1, DARK, { bottom: true });
  h.block(0, 0, w, d, RIDGE);
}

// Buildings of the fields: field hut, lookout over the melons, tobacco barn, rice mill, grain store. Metres, +z is the front.
// Hut: up to 20 square metres of floor are allowed without a house permit (Enforcement Rule of the Farmland Act), so it is a box of 6 by 3 m.
// Tobacco barn: bays of 12 by 18 shaku (3.64 by 5.45 m), walls 15 shaku (4.54 m) high and vents along the ridge, as in the drying rooms of the Chungju
// office on drawings kept by the National Archives; the farms built them of earth blocks. ESTIMATED: all other sizes, colours and wear.
import { hash, mix, tint } from '../../nature/kit.js';
import { CONCRETE, DARK, GLASS, STEEL, STRAW, WOOD, gable, gableEnds, hip, panel } from './parts.js';

const RUST = [.46, .27, .17];
const ROOFS = [[.22, .38, .5], [.5, .2, .15], [.42, .44, .44], [.24, .4, .3]];
const roofOf = seed => ROOFS[seed % ROOFS.length];

/** Uneven upright stripes on a wall of corrugated iron */
function sheets(S, side, out, length, y, h, col, seed) {
  const n = Math.round(length / .95);
  for (let k = 0; k < n; k++) {
    if (hash(seed, k, side + 31) < .4) continue;
    const c = mix(col, RUST, hash(seed, k, side + 35) ** 2 * .75);
    panel(S, side, out + .04, ((k + .5) / n - .5) * length, y, length / n * .94, h, tint(c, .9 + .2 * hash(seed, k, side + 39)));
  }
}

export const HUT = { w: 6, d: 3, h: 2.5 };
/** Field hut: an insulated box on blocks with a deck before it. deep: from its floor down to the lowest ground */
export function hut(far, near, seed, deep, lit) {
  const { w, d, h } = HUT;
  const c = [[.82, .8, .74], [.66, .72, .74], [.75, .68, .55]][seed % 3];
  for (const x of [-2.6, 0, 2.6]) far.box(x, -deep - .15, 0, .4, deep + .16, 2.6, CONCRETE);
  far.box(0, 0, 0, w, h, d, c, { bottom: true });
  far.box(0, h, 0, w + .1, .08, d + .1, tint(c, .75), { bottom: true });
  far.box(-.6, -.18, d / 2 + .85, 4.2, .12, 1.6, WOOD, { bottom: true });
  panel(far, 0, d / 2 + .05, .55, .02, .85, 2.02, tint(roofOf(seed), 1.1));
  far.mark(0, lit ? .5 : 0);
  panel(far, 0, d / 2 + .05, -1.4, .95, 1.5, 1.0, lit ? [.95, .82, .55] : GLASS);
  far.mark();
  panel(far, 1, w / 2 + .05, 0, 1.2, .9, .7, GLASS);
  // awning of corrugated plastic over the deck
  far.quad([-2.75, 2.12, d / 2 + 1.7], [1.55, 2.12, d / 2 + 1.7], [1.55, h, d / 2], [-2.75, h, d / 2], [.55, .66, .62]);
  far.quad([1.55, 2.1, d / 2 + 1.7], [-2.75, 2.1, d / 2 + 1.7], [-2.75, h - .02, d / 2], [1.55, h - .02, d / 2], [.42, .5, .47]);
  for (const x of [-2.65, 1.45]) {
    far.box(x, -deep - .1, d / 2 + 1.6, .07, deep + 2.22, .07, STEEL);
  }
  panel(near, 0, d / 2 + .08, -1.4, .95, .04, 1.0, STEEL);
  panel(near, 0, d / 2 + .08, .84, .95, .05, .16, STEEL);
  for (let k = 1; k < 5; k++) near.box(-.6, -.055, d / 2 + .05 + k * .32, 4.2, .006, .02, tint(WOOD, .5));
  // a gas bottle, a chair and a wash tub
  near.bar([2.2, -deep, d / 2 + .3], [2.2, .75 - deep, d / 2 + .3], .16, .16, 8, [.55, .56, .54], 1);
  near.box(-1.7, .32, d / 2 + 1.05, .44, .05, .42, [.2, .42, .3], { bottom: true });
  near.box(-1.7, .37, d / 2 + .84, .44, .42, .05, [.2, .42, .3], { bottom: true });
  for (const [x, z] of [[-.18, -.17], [.18, -.17], [.18, .17], [-.18, .17]]) near.box(-1.7 + x, -.06, d / 2 + 1.05 + z, .04, .38, .04, [.2, .42, .3]);
  near.bar([1.0, -.06, d / 2 + 1.0], [1.0, .16, d / 2 + 1.0], .22, .3, 9, [.62, .2, .16], 1);
}

export const LOOKOUT = { w: 2.3, floor: 1.15, eaves: 2.75 };
/** Raised platform under a roof, for watching over ripe melons and for a nap. thatch: straw, else sheet iron. feet: ground below each post */
export function lookout(far, near, seed, thatch, feet) {
  const { w, floor, eaves } = LOOKOUT;
  const c = tint(WOOD, 1.05);
  const e = w / 2 - .1;
  [[-e, e], [e, e], [e, -e], [-e, -e]].forEach(([x, z], k) => far.bar([x, feet[k] - .3, z], [x, eaves + .1, z], .065, .055, 5, tint(WOOD, .85)));
  far.box(0, floor, 0, w, .1, w, c, { bottom: true });
  if (thatch) {
    hip(far, eaves, w + 1.0, w + 1.0, 1.25, tint(STRAW, .86), tint(STRAW, .5));
    far.bar([0, eaves + 1.1, 0], [0, eaves + 1.42, 0], .16, .07, 6, tint(STRAW, .68), 1);
    for (let k = 0; k < 28; k++) { // loose ends along the eaves
      const side = Math.floor(k / 7);
      const t = (k % 7 + .5 + .5 * (hash(seed, k, 41) - .5)) / 7 - .5;
      const [x, z] = [[t, .5], [.5, t], [t, -.5], [-.5, t]][side].map(q => q * (w + 1.0));
      near.blade(x, eaves + .06, z, -.22, .2, side * Math.PI / 2, .03, tint(STRAW, .66 + .2 * hash(seed, k, 42)));
    }
  } else hip(far, eaves, w + .7, w + .7, .8, roofOf(seed), tint(roofOf(seed), .5));
  // a rail on three sides, the ladder on the fourth
  far.bar([-e, floor + .5, -e], [e, floor + .5, -e], .025, .025, 4, c);
  for (const x of [-e, e]) far.bar([x, floor + .5, -e], [x, floor + .5, e], .025, .025, 4, c);
  for (const x of [-.25, .25]) near.bar([x, feet[0], e + .75], [x, floor + .1, e + .1], .03, .03, 4, c);
  for (let k = 1; k < 4; k++) {
    const y = feet[0] + (floor + .1 - feet[0]) * k / 4;
    near.bar([-.25, y, e + .75 - .65 * k / 4], [.25, y, e + .75 - .65 * k / 4], .022, .022, 4, c);
  }
  near.box(.3, floor + .1, -.2, 1.1, .02, 1.7, [.68, .6, .4]); // rush mat
  near.box(.3, floor + .12, -.9, .42, .11, .2, [.5, .2, .22]); // pillow
}

export const BARN = { w: 3.64, d: 5.45, h: 4.54 };
/** Curing barn for leaf tobacco. deep: height of its stone footing */
export function tobaccoBarn(far, near, seed, deep) {
  const { w, d, h } = BARN;
  const earth = [[.62, .47, .32], [.66, .53, .38], [.57, .45, .33]][seed % 3];
  const beam = tint(WOOD, .62);
  const roof = seed % 2 ? [.36, .37, .37] : mix(roofOf(seed >> 1), RUST, .35);
  far.box(0, -deep - .2, 0, w + .24, deep + .55, d + .24, [.46, .45, .42]);
  far.box(0, .35, 0, w, h - .35, d, earth);
  gableEnds(far, 0, h, 0, w, d, 1.15, tint(earth, .93));
  gable(far, 0, h, 0, w, d, 1.15, .42, roof, tint(WOOD, .5));
  // the little roof over the vents along the ridge
  far.box(0, h + .8, 0, .7, .75, 2.5, tint(WOOD, .8));
  gable(far, 0, h + 1.5, 0, .7, 2.5, .28, .2, roof, tint(WOOD, .5));
  // a lean-to where the leaves were strung, on its right side
  far.box(w / 2 + 1.75, -deep - .2, d / 2 - .4, .14, deep + 2.3, .14, beam);
  far.box(w / 2 + 1.75, -deep - .2, -d / 2 + .4, .14, deep + 2.3, .14, beam);
  far.quad([w / 2 + 2.1, 2.05, d / 2], [w / 2 + 2.1, 2.05, -d / 2], [w / 2, 2.9, -d / 2], [w / 2, 2.9, d / 2], roof);
  far.quad([w / 2 + 2.1, 2.0, -d / 2], [w / 2 + 2.1, 2.0, d / 2], [w / 2, 2.85, d / 2], [w / 2, 2.85, -d / 2], tint(WOOD, .5));
  panel(far, 0, d / 2 + .1, 0, .35, .85, 1.7, tint(WOOD, .75));
  panel(far, 0, d / 2 + .17, -1.2, -.05, .5, .38, [.08, .07, .06]); // mouth of the furnace
  far.bar([-w / 2 - .25, -deep, -d / 2 + .7], [-w / 2 - .25, h + .9, -d / 2 + .7], .13, .11, 7, [.52, .36, .28], 1);
  // timber in the walls, a pane to read the thermometer through, vents near the ground
  for (const side of [0, 1, 2, 3]) {
    const [out, length] = side % 2 ? [w / 2, d] : [d / 2, w];
    for (const y of [1.75, 3.15, h - .16]) panel(near, side, out + .07, 0, y, length, .14, beam);
    for (const u of [-.5, .5]) panel(near, side, out + .07, u * (length - .14), .35, .14, h - .35, beam);
    if (side % 2) for (const u of [-1.5, 1.5]) panel(near, side, out + .08, u, .5, .3, .22, DARK);
  }
  panel(near, 0, d / 2 + .14, 0, 1.45, .22, .26, GLASS);
  panel(near, 0, d / 2 + .06, 0, h - 1.0, .5, .55, tint(WOOD, .5));
  // where the plaster has come off the blocks show
  for (let k = 0; k < 9; k++) {
    const side = Math.floor(hash(seed, k, 45) * 4);
    const [out, length] = side % 2 ? [w / 2, d] : [d / 2, w];
    panel(near, side, out + .04, (hash(seed, k, 46) - .5) * (length - .9), .5 + hash(seed, k, 47) * 3.2, .4 + .4 * hash(seed, k, 48), .2 + .3 * hash(seed, k, 49), tint(earth, .72));
  }
  for (const e of [-.62, 0, .62]) panel(near, 1, .39, e, h + 1.0, .5, .4, DARK);
  for (const e of [-.62, 0, .62]) panel(near, 3, .39, e, h + 1.0, .5, .4, DARK);
}

export const MILL = { w: 7, d: 10.4, h: 3.9 };
/** Small rice mill of timber and corrugated iron: a long shed with a tower over the elevators of the machines */
export function riceMill(far, near, seed, deep) {
  const { w, d, h } = MILL;
  const c = [[.5, .55, .56], [.47, .52, .47], [.56, .5, .43]][seed % 3];
  const roof = mix(roofOf(seed >> 2), RUST, .4);
  far.box(0, -deep - .2, 0, w + .2, deep + .4, d + .2, tint(CONCRETE, .9));
  far.box(0, .2, 0, w, h - .2, d, c);
  gableEnds(far, 0, h, 0, w, d, 1.7, tint(c, .92));
  gable(far, 0, h, 0, w, d, 1.7, .35, roof, tint(WOOD, .5));
  const tower = [0, -2.4, 3.2, 3.4]; // x, z, w, d
  far.box(tower[0], h + .7, tower[1], tower[2], 2.2, tower[3], tint(c, 1.04));
  gableEnds(far, tower[0], h + 2.9, tower[1], tower[2], tower[3], .75, tint(c, .92));
  gable(far, tower[0], h + 2.9, tower[1], tower[2], tower[3], .75, .25, roof, tint(WOOD, .5));
  panel(far, 0, d / 2 + .05, -.9, .2, 2.5, 2.75, tint(WOOD, .85));
  panel(far, 0, tower[1] + tower[3] / 2 + .05, 0, h + 1.75, 1.3, .7, GLASS);
  for (const side of [1, 3]) for (const u of [-3, 0, 3]) panel(far, side, w / 2 + .09, u, 1.7, 1.3, .8, GLASS);
  // a pipe blows the husks out at the back
  far.bar([w / 2 - .7, 2.6, -d / 2 - .02], [w / 2 - .7, 2.9, -d / 2 - 1.2], .17, .17, 7, STEEL, 1);
  far.rock(w / 2 - .8, -deep, -d / 2 - 1.5, .95, .5, .8, [.72, .6, .36], { seed, rough: .1, sunk: .25, sides: 8, rows: 2 });
  for (const side of [1, 3]) sheets(near, side, w / 2, d, .2, h - .3, c, seed);
  sheets(near, 0, d / 2, w, 3.0, .85, c, seed);
  sheets(near, 2, d / 2, w, .2, h - .3, c, seed);
  panel(near, 0, d / 2 + .09, -.9, .2, .05, 2.75, DARK);
  near.box(-.9, 3.0, d / 2 + .07, 3.4, .1, .12, STEEL, { bottom: true }); // the rail the door slides on
  for (const side of [1, 3]) for (const u of [-3, 0, 3]) for (const e of [-.22, .22]) panel(near, side, w / 2 + .13, u + e, 1.7, .05, .8, tint(WOOD, 1.2));
  for (let k = 0; k < 4; k++) near.box(1.6 + (k % 2) * .62, (k >> 1) * .22, d / 2 + .5, .58, .22, .8, [.83, .8, .7], { taper: .92 }); // sacks at the door
}

export const STORE = { w: 7.2, d: 10.2, h: 4.4 };
/** Grain store of cement block with piers along its sides and one big door */
export function grainStore(far, near, seed, deep) {
  const { w, d, h } = STORE;
  const c = [[.8, .79, .73], [.72, .72, .69], [.79, .75, .64]][seed % 3];
  const roof = roofOf(seed >> 2);
  far.box(0, -deep - .2, 0, w + .3, deep + .55, d + .3, tint(CONCRETE, .88));
  far.box(0, .35, 0, w, h - .35, d, c);
  gableEnds(far, 0, h, 0, w, d, 1.75, c);
  gable(far, 0, h, 0, w, d, 1.75, .4, roof, tint(roof, .5));
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) far.box(e * (w / 2 + .1), .35, (k / 3 - .5) * (d - .4), .22, h - .8, .4, tint(c, .93));
  panel(far, 0, d / 2 + .09, 0, .35, 2.9, 3.0, tint(roof, .85));
  far.box(0, -deep - .2, d / 2 + .8, 3.1, deep + .52, 1.3, tint(CONCRETE, .97)); // loading step
  for (const side of [1, 3]) for (const u of [-3.2, 0, 3.2]) panel(far, side, w / 2 + .05, u, h - 1.05, .8, .45, DARK);
  for (const u of [-1.45, -.72, 0, .72, 1.45]) panel(near, 0, d / 2 + .13, u * .98, .35, .06, 3.0, tint(roof, .6));
  near.box(0, 3.42, d / 2 + .09, 6.0, .1, .16, STEEL, { bottom: true });
  near.bar([0, h + .75, d / 2], [0, h + .75, d / 2 + .05], .32, .32, 10, DARK, 1); // vent in the gable
  for (const side of [0, 1, 2, 3]) {
    const [out, length] = side % 2 ? [w / 2, d] : [d / 2, w];
    panel(near, side, out + .04, 0, .35, length, .5, mix(c, [.42, .4, .34], .45)); // damp foot of the wall
  }
  for (const e of [-1, 1]) near.bar([e * (w / 2 + .12), -deep, d / 2 - .12], [e * (w / 2 + .12), h - .15, d / 2 - .12], .05, .05, 5, [.5, .52, .52]); // rain pipes
}

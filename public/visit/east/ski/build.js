// The shapes of the ski ground: the board and the rack of the rental at the base, a pair of skis with poles, a snowboard, a lift pylon,
// a length of rope, a chair for four and a gondola cabin. Each is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead.
// All of them are drawn from general knowledge of such things, not from the ones of Yongpyong: sizes and colours are ESTIMATES.
const STEEL = 0x8d969c, DARK = 0x2a3036, WOOD = 0x6d5238, COLOURS = [0xd8362c, 0x2f6fc4, 0xf0b52a, 0x2a9d6a, 0xe9e9e4, 0x8a4fb0];

/** the board with the runs and the hours, on two posts */
export function board(T, b) {
  T.box(b, WOOD, -.9, .8, 0, .09, 1.6, .09).box(b, WOOD, .9, .8, 0, .09, 1.6, .09).box(b, 0x1f4f86, 0, 1.5, 0, 2.0, 1.0, .07).box(b, 0xf4f8fb, 0, 1.5, .04, 1.8, .8, .01);
  // coloured bars as on a map of runs
  [0x2a9d6a, 0x2f6fc4, 0xd8362c, 0x1c1f22].forEach((c, i) => T.box(b, c, -.55 + i * .37, 1.5 - (i % 2) * .16, .047, .26, .05, .004));
}
/** an open rack of skis and boards with a small roof */
export function rack(T, b) {
  for (const x of [-1.6, 1.6]) T.box(b, WOOD, x, 1.1, 0, .1, 2.2, .1);
  T.box(b, WOOD, 0, .95, -.12, 3.3, .07, .07).box(b, WOOD, 0, .3, -.12, 3.3, .07, .07).box(b, 0x8f3b2c, 0, 2.28, .1, 3.7, .08, 1.1, { rx: -.12 });
  for (let i = 0; i < 6; i++) { const x = -1.35 + i * .3, c = COLOURS[i % COLOURS.length]; for (const d of [-.055, .055]) T.box(b, c, x + d, .84, .02, .085, 1.62, .016, { rx: .05 }); }
  for (let i = 0; i < 3; i++) T.box(b, COLOURS[(i + 2) % COLOURS.length], .62 + i * .36, .78, .02, .26, 1.5, .018, { rx: .06 });
}
/** one ski; the boot stands on the origin */
export function ski(T, b, hex) {
  T.box(b, hex, 0, .012, -.06, .085, .016, 1.42).box(b, hex, 0, .04, .72, .085, .016, .2, { rx: -.36 }).box(b, DARK, 0, .045, -.02, .07, .05, .3).box(b, STEEL, 0, .05, .2, .06, .05, .07).box(b, STEEL, 0, .055, -.22, .06, .06, .08);
}
/** a pole that hangs from the grip at the origin down along -y */
export function pole(T, b) {
  T.box(b, DARK, 0, -.02, 0, .028, .14, .028).box(b, STEEL, 0, -.62, 0, .014, 1.1, .014).box(b, DARK, 0, -1.1, 0, .075, .012, .075);
}
/** a snowboard that points along z, both bindings across it */
export function snowboard(T, b, hex) {
  T.box(b, hex, 0, .012, 0, .255, .016, 1.22).box(b, hex, 0, .035, .68, .235, .016, .19, { rx: -.3 }).box(b, hex, 0, .035, -.68, .235, .016, .19, { rx: .3 });
  for (const z of [-.26, .26]) T.box(b, DARK, 0, .035, z, .29, .03, .12, { ry: z > 0 ? .26 : -.1 }).box(b, DARK, -.13, .08, z, .03, .1, .11, { ry: z > 0 ? .26 : -.1 });
}
/** a pylon of 1 m: the bone is scaled to the height of the rope. The arm carries a wheel train on each side, GAUGE from the middle */
export function pylon(T, b, gauge) {
  T.box(b, STEEL, 0, .5, 0, .055, 1, .055).box(b, STEEL, 0, .985, 0, gauge * 2 / 9.5 + .04, .03, .04);
  for (const s of [-1, 1]) T.box(b, DARK, s * gauge / 9.5, 1.0, 0, .02, .022, .26);
  T.box(b, 0x6b7176, 0, .03, 0, .16, .06, .16);
}
/** 1 m of rope along z; the bone stretches it between two pylons */
export const rope = (T, b) => T.box(b, DARK, 0, 0, .5, .04, .04, 1);
/** a chair for four: the seat is the origin, the grip on the rope `hang` above */
export function chair(T, b, hang, hex = 0x9c2f2a) {
  T.box(b, hex, 0, -.03, 0, 2.2, .06, .46).box(b, hex, 0, .28, -.24, 2.2, .5, .05, { rx: -.12 }).box(b, STEEL, 0, -.42, .3, 2.1, .03, .03);
  for (const x of [-1.08, 1.08]) T.box(b, STEEL, x, .2, -.02, .04, .46, .5).box(b, STEEL, x, -.2, .3, .03, .44, .03);
  T.box(b, STEEL, 0, .62 + (hang - .9) / 2, -.26, .07, hang - .9 + .5, .07).box(b, STEEL, 0, .86, -.26, 2.2, .05, .05).box(b, DARK, 0, hang, -.1, .09, .1, .5);
  T.box(b, STEEL, 0, .5, .28, 2.1, .03, .03);          // the bar over the knees
}
/** a cabin for eight: the floor is the origin */
export function cabin(T, b, hang, hex = 0xc23a2e) {
  T.box(b, hex, 0, .05, 0, 1.9, .1, 2.1).box(b, hex, 0, .5, -1.03, 1.9, .9, .05).box(b, hex, 0, .5, 1.03, 1.9, .9, .05).box(b, 0xe9eef2, 0, 2.08, 0, 2.0, .1, 2.2);
  for (const x of [-.93, .93]) T.box(b, hex, x, .5, 0, .05, .9, 2.1).box(b, 0x27343f, x, 1.5, 0, .03, 1.06, 2.0);
  for (const z of [-1.03, 1.03]) T.box(b, 0x27343f, 0, 1.5, z, 1.8, 1.06, .03);
  for (const [x, z] of [[-.93, -1.03], [.93, -1.03], [-.93, 1.03], [.93, 1.03]]) T.box(b, STEEL, x, 1.1, z, .07, 2.0, .07);
  T.box(b, STEEL, 0, 2.1 + (hang - 2.1) / 2, 0, .09, hang - 2.1, .09).box(b, DARK, 0, hang, 0, .1, .12, .7);
}

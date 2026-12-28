// The shapes of the ski ground: the board and the rack of the rental at the base, a pair of skis with poles, a snowboard, a lift pylon,
// a length of rope, chairs and cabins, the stations, and what stands beside the runs: masts, snow guns, nets, the groomer. Each is bound to one bone of the mesh (../../rig.js); z of a bone looks ahead.
// All of them are drawn from general knowledge of such things, not from the ones of Yongpyong: sizes and colours are ESTIMATES.
const { PI } = Math;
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
// Sections along a ski or board: distance from centre, rise, half width. A continuous
// edge from tail to tip avoids a gap or an overlap where the ends turn up.
function runner(T, b, hex, sections) {
  const rows = sections.map(([z, y, w]) => [[-w, y + .008, z], [w, y + .008, z], [w, y - .008, z], [-w, y - .008, z]]);
  function panel(a, d, e, f, normal, colour) {
    const p = [a, d, e, a, e, f], rgb = [colour >> 16 & 255, colour >> 8 & 255, colour & 255].map(v => (v / 255) ** 2.2);
    T.raw(b, p.flat(), p.flatMap(() => normal), p.flatMap(() => rgb));
  }
  for (let i = 1; i < rows.length; i++) {
    const p = rows[i - 1], q = rows[i], dz = q[0][2] - p[0][2], a = Math.atan2(q[0][1] - p[0][1], dz), taper = Math.atan2(q[1][0] - p[1][0], dz);
    panel(p[0], q[0], q[1], p[1], [0, Math.cos(a), -Math.sin(a)], hex);
    panel(p[3], p[2], q[2], q[3], [0, -Math.cos(a), Math.sin(a)], DARK);
    panel(p[0], p[3], q[3], q[0], [-Math.cos(taper), 0, -Math.sin(taper)], STEEL);
    panel(p[1], q[1], q[2], p[2], [Math.cos(taper), 0, -Math.sin(taper)], STEEL);
  }
  panel(...rows[0], [0, 0, -1], DARK); panel(...rows.at(-1).reverse(), [0, 0, 1], DARK);
}
/** one ski; the boot stands on the origin */
export function ski(T, b, hex) {
  runner(T, b, hex, [[-.79, .014, .05], [-.04, .012, .042], [.64, .012, .054], [.78, .044, .055], [.84, .078, .026]]);
  T.box(b, DARK, 0, .045, 0, .084, .05, .3).box(b, STEEL, 0, .065, .156, .08, .072, .044).box(b, STEEL, 0, .075, -.149, .08, .094, .065);
}
/** a pole that hangs from the grip at the origin down along -y */
export function pole(T, b) {
  T.box(b, DARK, 0, -.02, 0, .028, .14, .028).box(b, STEEL, 0, -.62, 0, .014, 1.1, .014).box(b, DARK, 0, -1.1, 0, .075, .012, .075);
}
// Right foot forward, toes slightly apart. The boot solver uses the very same plates.
export const stance = [{ z: -.26, ry: .1 }, { z: .26, ry: -.26 }];
/** a snowboard that points along z, both bindings across it */
export function snowboard(T, b, hex) {
  runner(T, b, hex, [[-.77, .072, .08], [-.71, .033, .135], [-.58, .012, .128], [.58, .012, .128], [.71, .033, .135], [.77, .072, .08]]);
  for (const { z, ry } of stance) T.box(b, DARK, 0, .035, z, .29, .03, .12, { ry }).box(b, DARK, -.13 * Math.cos(ry), .115, z + .13 * Math.sin(ry), .03, .17, .11, { ry });
}
const METRE = 1 / 9.5;          // pylons are drawn 1 m high and scaled to the height of the rope
/** a pylon of 1 m: the bone is scaled to the height of the rope. A tapered steel tube with a ladder and a padded foot; the arm carries a wheel train on each side, gauge from the middle */
export function pylon(T, b, gauge) {
  const m = METRE, g = gauge * m; T.skin(b, [[0, 0, 0, .34 * m, .34 * m, STEEL], [0, .5, 0, .27 * m, .27 * m, STEEL], [0, .97, 0, .22 * m, .22 * m, STEEL]], 8);
  T.skin(b, [[0, .02, 0, .5 * m, .5 * m, 0x2a5fae], [0, 2.1 * m, 0, .5 * m, .5 * m, 0x2a5fae], [0, 2.12 * m, 0, .3 * m, .3 * m, 0x2a5fae]], 8).box(b, 0xd9b23a, 0, 1.15 * m, 0, 1.03 * m, .3 * m, 1.03 * m);
  T.box(b, STEEL, 0, .965, 0, 2 * g + .5 * m, .3 * m, .26 * m).box(b, 0x6b7176, 0, 1.0 + .35 * m, 0, 2 * g + .3 * m, .07 * m, .07 * m);
  for (const s of [-1, 1]) {
    T.box(b, DARK, s * g, 1 - .2 * m, 0, .12 * m, .16 * m, 2.6 * m).box(b, 0x6b7176, s * g, 1.0 + .12 * m, 0, .08 * m, .5 * m, .08 * m); for (const z of [-.95, 0, .95]) T.skin(b, [[s * g - .05 * m, 1 - .08 * m, z * m, .16 * m, .16 * m, DARK], [s * g + .07 * m, 1 - .08 * m, z * m, .16 * m, .16 * m, DARK]], 6, false);
    T.skin(b, [[s * .2 * m, .22, .4 * m, .03 * m, .03 * m, 0x6b7176], [s * .2 * m, .95, .3 * m, .03 * m, .03 * m, 0x6b7176]], 3);
  }
    T.box(b, 0xe8eaea, -.02 * m, .36, -.31 * m, .5 * m, .5 * m, .03 * m);          // its number
}
/** 1 m of rope along z; the bone stretches it between two pylons */
export const rope = (T, b) => T.box(b, DARK, 0, 0, .5, .04, .04, 1);
/** a chair for four: the seat is the origin, the grip on the rope `hang` above. Round steel frame, padded seats, the bar with its foot rests down over the knees */
export function chair(T, b, hang, hex = 0x23272d) {
  const rod = (p, q, r = .022, c = STEEL) => T.skin(b, [[...p, r, r, c], [...q, r, r, c]], 4, false);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .56; T.box(b, hex, x, -.05, .02, .52, .09, .46, { rx: .06 }).box(b, hex, x, .3, -.24, .52, .5, .07, { rx: -.16 }); }
  for (const x of [-1.17, 1.17]) { rod([x, -.1, .24], [x, -.12, -.2]); rod([x, -.12, -.2], [x, .74, -.36]); rod([x, .74, -.36], [x * .3, 1.02, -.34]); rod([x, .5, -.3], [x, .3, .42], .016); rod([x * .62, .3, .42], [x * .62, -.4, .5], .014); rod([x * .62 - .2, -.4, .5], [x * .62 + .2, -.4, .5], .016); }
  rod([-1.17, -.12, -.2], [1.17, -.12, -.2]); rod([-1.17, .3, .42], [1.17, .3, .42], .02, 0xd9b23a); rod([-.36, 1.02, -.34], [.36, 1.02, -.34], .03);
  rod([0, 1.02, -.34], [0, hang - .5, -.3], .04); rod([0, hang - .5, -.3], [0, hang - .05, 0], .04); T.box(b, DARK, 0, hang + .02, 0, .14, .2, .5);
}
/** the same from afar: 30 triangles and four places */
export function chairFar(T, b, hang) { T.box(b, 0x23272d, 0, -.04, .02, 2.3, .08, .46).box(b, 0x23272d, 0, .3, -.24, 2.3, .5, .06, { rx: -.16 }).box(b, STEEL, 0, (hang + .48) / 2, -.28, .08, hang - .48, .08); }
/** a mast for three floodlights, 9 m; they are a part of their own (lamps) */
export function mast(T, b) {
  T.skin(b, [[0, 0, 0, .13, .13, 0x767e84], [0, 9, 0, .07, .07, 0x767e84]], 6).box(b, 0x5d6469, 0, .15, 0, .5, .3, .5).box(b, 0x767e84, 0, 8.9, .05, 1.9, .08, .08);
}
/** the floodlights by themselves, for the pylon of a lift */
export function lamps(T, b, x = 0, y = 0, z = 0) { for (const s of [-1, 0, 1]) { T.box(b, DARK, x + s * .72, y + .06, z + .06, .5, .4, .16, { rx: .6 }); T.lit = 1; T.box(b, 0xf4f6ff, x + s * .72, y + .02, z + .14, .42, .32, .02, { rx: .6 }); T.lit = 0; } }
/** a fan gun on its tower, 4.5 m, blowing along z */
export function gun(T, b) {
  T.skin(b, [[0, 0, 0, .11, .11, 0xd9b23a], [0, 3.6, 0, .09, .09, 0xd9b23a]], 6).box(b, 0xd9b23a, 0, 3.65, 0, .7, .1, .6).box(b, DARK, .1, 1.3, -.2, .4, .7, .25);
  T.skin(b, [[0, 4.12, -.62, .3, .3, 0xd9b23a], [0, 4.16, -.45, .43, .43, 0xd9b23a], [0, 4.3, .5, .36, .36, 0xd9b23a], [0, 4.32, .56, .3, .3, DARK], [0, 4.28, .3, .05, .05, DARK]], 9, false);
  for (const s of [-1, 1]) T.box(b, 0xd9b23a, s * .42, 3.95, 0, .06, .6, .3); T.skin(b, [[.1, 1.0, -.2, .04, .04, DARK], [.3, .1, -.9, .04, .04, DARK], [.4, .04, -2.2, .04, .04, DARK]], 4, false);
}
/** 1 m of safety net along z, 1.7 m high; the bone stretches it from post to post (10 m) */
export function net(T, b, hex = 0xe2622a) {
  T.skin(b, [[0, 0, 0, .03, .003, 0xd8d8d2], [0, 1.85, .0, .025, .0025, 0xd8d8d2]], 4).skin(b, [[0, 0, .5, .03, .003, 0xd8d8d2], [0, 1.85, .5, .025, .0025, 0xd8d8d2]], 4);
  const strip = (y0, z0, y1, z1, t) => { const n = [1, 0, 0], d = [[0, y0, z0], [0, y0 + t, z0], [0, y1 + t, z1], [0, y0, z0], [0, y1 + t, z1], [0, y1, z1]], c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => (v / 255) ** 2.2); T.raw(b, d.flat(), d.flatMap(() => n), d.flatMap(() => c)); };
  for (const y of [.12, 1.7]) strip(y, 0, y, 1, .05); for (let i = 0; i < 5; i++) strip(.38 + i * .26, 0, .38 + i * .26, 1, .022); for (let i = 0; i < 12; i++) { const z = (i + .5) / 12, w = .0018; T.raw(b, [0, .12, z - w, 0, 1.72, z - w, 0, 1.72, z + w, 0, .12, z - w, 0, 1.72, z + w, 0, .12, z + w], [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], Array.from({ length: 6 }, () => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => (v / 255) ** 2.2)).flat()); }
}
/** the open station of a chair lift: the origin on the snow under the middle of the ropes, z along the lift, way out of it. gauge: metres to each rope, up: height of the ropes */
export function station(T, b, gauge, up) {
  const w = gauge + .75; for (const z of [-1.4, 2.6]) T.skin(b, [[0, 0, z, .32, .32, STEEL], [0, up + .2, z, .26, .26, STEEL]], 8);
  // housing with rounded ends, the big wheel under it
  T.skin(b, [[0, up + .35, -4.2, w * .7, .25, 0xdfe3e5], [0, up + .55, -3.4, w, .5, 0xdfe3e5], [0, up + .55, 4.2, w, .5, 0xdfe3e5], [0, up + .4, 5, w * .75, .28, 0xdfe3e5]], 8, false).box(b, 0x2a5fae, 0, up + .5, .4, 2 * w + .06, .16, 7.4);
  T.skin(b, [[0, up - .12, -1.4, gauge, gauge, DARK], [0, up + .02, -1.4, gauge, gauge, DARK]], 18); for (const a of [0, 1, 2]) T.box(b, STEEL, 0, up - .13, -1.4, gauge * 2, .06, .12, { ry: a * PI / 3 });
  // the hut of the attendant beside the line, its window to the chairs
  const x = -gauge - 2.9; T.box(b, 0xe4e0d6, x, 1.15, 1.2, 1.7, 2.3, 2.2).box(b, 0x3b4148, x, 2.4, 1.2, 2.1, .16, 2.6).box(b, 0x27343f, x + .86, 1.5, 1.2, .03, .8, 1.6).box(b, 0x27343f, x, 1.5, .09, 1.1, .8, .03).box(b, 0x7a4b2c, x, .95, 2.31, .8, 1.9, .03);
}
/** a snow groomer, 9 m with its blade and tiller; z ahead */
export function groomer(T, b) {
  const red = 0xb5281f; for (const s of [-1, 1]) { T.skin(b, [[s * 1.55, .5, -2.4, .62, .5, DARK], [s * 1.55, .5, 2.2, .62, .5, DARK]], 8, false); for (let i = 0; i < 5; i++) T.box(b, 0x54595e, s * 1.55, .5, -1.9 + i * .95, 1.3, .62, .5); }
  T.box(b, red, 0, 1.05, 0, 2.4, .6, 4.6).box(b, red, 0, 1.6, 1.0, 2.2, .6, 1.9).box(b, 0x1e2a33, 0, 2.25, .95, 2.05, .95, 1.8).box(b, red, 0, 2.78, .9, 2.15, .12, 2.0).box(b, 0x2b2f34, 0, 1.5, -1.2, 2.2, .35, 2.2);
  T.box(b, 0x9aa1a6, 0, .75, 3.5, 4.6, 1.0, .12, { rx: -.15 }).box(b, DARK, 0, .8, 2.8, .9, .16, 1.2).box(b, DARK, 0, .45, -3.5, 4.8, .4, .7).box(b, DARK, 0, .7, -2.8, .9, .16, 1);
  T.lit = 1; for (const x of [-.8, -.3, .3, .8]) T.box(b, 0xfff4d8, x, 2.9, 1.75, .26, .16, .06); T.box(b, 0xffa028, .7, 2.95, .2, .16, .2, .16); T.lit = 0;
}
/** a cabin for eight: the floor is the origin */
export function cabin(T, b, hang, hex = 0xc23a2e) {
  T.box(b, hex, 0, .05, 0, 1.9, .1, 2.1).box(b, hex, 0, .5, -1.03, 1.9, .9, .05).box(b, hex, 0, .5, 1.03, 1.9, .9, .05).box(b, 0xe9eef2, 0, 2.08, 0, 2.0, .1, 2.2);
  for (const x of [-.93, .93]) T.box(b, hex, x, .5, 0, .05, .9, 2.1).box(b, 0x27343f, x, 1.5, 0, .03, 1.06, 2.0);
  for (const z of [-1.03, 1.03]) T.box(b, 0x27343f, 0, 1.5, z, 1.8, 1.06, .03);
  for (const [x, z] of [[-.93, -1.03], [.93, -1.03], [-.93, 1.03], [.93, 1.03]]) T.box(b, STEEL, x, 1.1, z, .07, 2.0, .07);
  T.box(b, STEEL, 0, 2.1 + (hang - 2.1) / 2, 0, .09, hang - 2.1, .09).box(b, DARK, 0, hang, 0, .1, .12, .7);
}

/** What these things throw as a shadow: a few plain boxes on the same bones. The mesh is drawn into the shadow map as well, and there nobody sees a bolt */
export const shade = {
  pylon: (T, b, gauge) => T.skin(b, [[0, 0, 0, .4 * METRE, .4 * METRE, 0], [0, .97, 0, .25 * METRE, .25 * METRE, 0]], 5).box(b, 0, 0, .965, 0, (2 * gauge + .5) * METRE, .3 * METRE, .3 * METRE),
  chair: (T, b, hang) => T.box(b, 0, 0, -.05, .02, 2.2, .1, .46).box(b, 0, 0, .3, -.24, 2.2, .5, .07, { rx: -.16 }).skin(b, [[0, 1, -.3, .05, .05, 0], [0, hang, 0, .05, .05, 0]], 3, false),
  cabin: (T, b) => T.box(b, 0, 0, 1.07, 0, 1.95, 2.1, 2.15),
  station(T, b, gauge, up) { for (const z of [-1.4, 2.6]) T.skin(b, [[0, 0, z, .32, .32, 0], [0, up + .2, z, .26, .26, 0]], 4); T.box(b, 0, 0, up + .5, .4, 2 * gauge + 1.4, .9, 9).box(b, 0, -gauge - 2.9, 1.24, 1.2, 1.9, 2.48, 2.4); },
  mast: (T, b) => T.skin(b, [[0, 0, 0, .13, .13, 0], [0, 9, 0, .07, .07, 0]], 3),
  gun: (T, b) => T.skin(b, [[0, 0, 0, .11, .11, 0], [0, 3.6, 0, .09, .09, 0]], 3).box(b, 0, 0, 4.25, 0, .8, .8, 1.1),
  groomer: (T, b) => T.box(b, 0, 0, .95, 0, 4.3, 1.1, 5.4).box(b, 0, 0, 2.2, .95, 2.15, 1.3, 1.95).box(b, 0, 0, .75, 3.5, 4.6, 1, .12, { rx: -.15 }),
};

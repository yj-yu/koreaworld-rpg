// The shapes of a line, each bound to one bone of the mesh (visit/rig.js): towers, ropes, cabins, a small station. z of a bone looks along the
// line, y up. They are drawn from general knowledge of such machines, not from those of a maker: every size here is an ESTIMATE.
const STEEL = 0x9aa3a8, DARK = 0x2b3136, CONC = 0xa9a69d, RUBBER = 0x1c1f22, WOOD = 0x8a6a48, GLASS = 0x5e7480;

/** the shaft of a tower: 1 m high, the bone stretches it. The foot goes a little into the ground */
export function shaft(T, b, THREE, jig) {
  if (!jig) return T.geo(b, new THREE.CylinderGeometry(.62, 1, 1.06, 10, 1, true), STEEL, 0, .47, 0).box(b, CONC, 0, .0, 0, 3.2, .03, 3.2);
  // four legs that lean together, with braces
  for (const x of [-1, 1]) for (const z of [-1, 1]) T.box(b, STEEL, x * 1.35, .47, z * 1.35, .2, 1.07, .2, { rx: -z * .55, rz: x * .55 });
  for (let i = 0; i < 4; i++) { const y = .16 + i * .23, w = 3.3 - i * .36; for (const s of [-1, 1]) T.box(b, STEEL, s * w / 2, y, 0, .1, .012, w).box(b, STEEL, 0, y, s * w / 2, w, .012, .1); }
  T.box(b, CONC, 0, 0, 0, 4.6, .03, 4.6);
}
/** the head of a tower at the height of the rope: a cross arm with a train of wheels under both tracks and a ladder walk */
export function head(T, b, gauge) {
  T.box(b, STEEL, 0, -.95, 0, gauge * 2 + 1, .5, .5);
  for (const s of [-1, 1]) {
    T.box(b, STEEL, s * gauge, -.62, 0, .16, .3, 3).box(b, DARK, s * (gauge - .75), -.55, 0, .5, .05, 3.2).box(b, STEEL, s * (gauge - 1), .0, 0, .04, 1.05, 3.2);
    for (const z of [-1.2, -.4, .4, 1.2]) T.box(b, RUBBER, s * gauge, -.27, z, .1, .4, .42);
  }
}
/** 1 m of the ropes of both tracks; the bone stretches it along z. Two bearing ropes for cabins that pull each other */
export function ropes(T, b, gauge, jig) {
  for (const s of [-1, 1]) for (const o of jig ? [-.22, .22] : [0]) T.box(b, DARK, s * gauge + o, 0, .5, .07, .07, 1);
}
/** A cabin that hangs `hang` metres under its bone, the bone is the clamp on the rope. Windows are open frames, so one looks through it and out of
 *  it. glass: no floor plate but a frame, w and d: width and length inside */
export function cabin(T, b, rgb, hang, { w = 1.95, d = 2.1, h = 2.15, glass = false, bench = true } = {}) {
  const X = w / 2, Z = d / 2, y = v => v - hang, top = h, sill = glass ? .45 : .85;
  if (glass) { for (const s of [-1, 1]) T.box(b, DARK, s * X, y(-.04), 0, .12, .1, d).box(b, DARK, 0, y(-.04), s * Z, w, .1, .12); T.box(b, DARK, 0, y(-.04), 0, w, .08, .07); }
  else T.box(b, DARK, 0, y(-.05), 0, w, .1, d);
  T.box(b, rgb, 0, y(top + .05), 0, w + .12, .12, d + .12).box(b, STEEL, 0, y(top + .16), 0, w * .6, .12, d * .7);
  for (const s of [-1, 1]) {
    T.box(b, rgb, s * X, y(sill / 2), 0, .05, sill, d).box(b, rgb, 0, y(sill / 2), s * Z, w, sill, .05);
    T.box(b, DARK, s * X, y(sill + .02), 0, .07, .05, d).box(b, DARK, 0, y(sill + .02), s * Z, w, .05, .07);
    for (const z of d > 3 ? [-1, -.34, .34, 1] : [-1, 1]) T.box(b, DARK, s * X, y((top + sill) / 2), z * Z, .07, top - sill, .07);
    if (d > 3) T.box(b, DARK, 0, y((top + sill) / 2), s * Z, .06, top - sill, .06);
    if (bench) T.box(b, WOOD, 0, y(.45), s * (Z - .24), w - .1, .06, .42);
    else T.box(b, STEEL, s * (X - .12), y(1.05), 0, .04, .04, d - .2);
  }
  const was = T.lit; T.lit = .9; T.box(b, 0xffe2b0, 0, y(top - .03), 0, w * .5, .03, d * (d > 3 ? .7 : .4)); T.lit = was; // the lamp in the ceiling
  T.box(b, DARK, 0, (top + .2 - hang) / 2, 0, .14, hang - top - .2, .14).box(b, STEEL, 0, 0, 0, .16, .3, d > 3 ? 3.2 : .8);
}
/** a station where the map has no building: a floor on the ground, a roof on posts, the big wheel, a gate. The line leaves along z */
export function station(T, b, deck, gauge, hang) {
  const W = gauge * 2 + 5, D = 15, H = hang + 2.2;
  T.box(b, CONC, 0, deck / 2 - 2, -2, W, deck + 4, D).box(b, WOOD, 0, deck + .02, -2, W - .3, .06, D - .3).box(b, 0x6d7579, 0, deck + H, -1, W + 1.6, .35, D + 3);
  for (const s of [-1, 1]) for (const z of [-8.5, -2, 4.5]) T.box(b, STEEL, s * (W / 2 - .3), deck + H / 2, z, .3, H, .3);
  for (const s of [-1, 1]) T.box(b, GLASS, s * (W / 2 - .3), deck + .55, -2, .06, 1.1, D - 1); T.box(b, GLASS, 0, deck + H * .36, -9.2, W - 1, H * .7, .1);
  T.box(b, STEEL, 0, deck + hang + .35, -4, gauge * 2, .22, .5).box(b, STEEL, 0, deck + hang + .35, -4, .5, .22, gauge * 2).box(b, DARK, 0, deck + hang + 1.1, -4, 1, 1.4, 2.6);
  const n = Math.max(1, Math.round(deck / .19)); if (deck < 9) for (let i = 0; i < n; i++) T.box(b, CONC, W / 2 + .3 + (n - i) * .28, deck * (i + .5) / n / 1, -6, .3, deck / n + .3, 2.2); // steps down to the ground
  const was = T.lit; T.lit = .8; for (const z of [-6, 1]) T.box(b, 0xfff0d0, 0, deck + H - .25, z, W * .6, .06, .3); T.lit = was;
}

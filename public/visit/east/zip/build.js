// The shapes of a zip line: the launch tower with its stair and roof, the landing deck, a stretch of the two cables, and the pulley with
// the strap and seat that the rider hangs in. Each is bound to one bone of the mesh (../../rig.js); z of a bone looks down the line.
// Drawn from general knowledge of such rides, not from this operator's: sizes and colours are ESTIMATES.
const STEEL = 0x8d969c, DARK = 0x2a3036, WOOD = 0x8a6a48, ROOF = 0x2c6e8f, RED = 0xd8362c, CABLE = 0x3b4046;
export const GAP = 2.6;          // metres between the two lines

/** a platform `high` metres up on four legs with braces, a rail, and a stair up the back; the origin is the ground under its middle */
function stand(T, b, high, w, d) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) T.box(b, STEEL, sx * w / 2, high / 2, sz * d / 2, .16, high, .16);
  for (const s of [-1, 1]) T.box(b, STEEL, s * w / 2, high / 2, 0, .07, Math.hypot(high, d), .07, { rx: Math.atan2(d, high) * s }).box(b, STEEL, 0, high / 2, s * d / 2, .07, Math.hypot(high, w), .07, { rz: Math.atan2(w, high) * s });
  T.box(b, WOOD, 0, high, 0, w + .4, .14, d + .4);
  for (const s of [-1, 1]) T.box(b, STEEL, s * (w / 2 + .15), high + 1.05, 0, .05, .05, d + .4).box(b, STEEL, s * (w / 2 + .15), high + .55, 0, .05, 1.1, .05);
  T.box(b, STEEL, 0, high + 1.05, -d / 2 - .15, w + .4, .05, .05);
  // the stair: one flight for every 3.4 m, to and fro behind the platform
  const n = Math.max(1, Math.round(high / 3.4)), rise = high / n;
  for (let i = 0; i < n; i++) { const s = i % 2 ? -1 : 1; T.box(b, STEEL, 0, rise * (i + .5), -d / 2 - 1.1, Math.hypot(rise, w), .08, .9, { rz: Math.atan2(rise, w) * s }); }
}
export function tower(T, b, high) {
  stand(T, b, high, 5.2, 4.2);
  for (const s of [-1, 1]) T.box(b, STEEL, s * 2.6, high + 1.6, -2.1, .12, 3.2, .12).box(b, STEEL, s * 2.6, high + 1.6, 2.1, .12, 3.2, .12);
  T.box(b, ROOF, 0, high + 3.3, 0, 6.2, .12, 5.2, { rx: .08 }).box(b, RED, 0, high + 2.9, 2.2, 5.2, .5, .06);
  // the beam that the two cables are made fast to
  T.box(b, DARK, 0, high + 2.45, 1.6, GAP + 1.2, .22, .22);
}
export function deck(T, b, high) {
  stand(T, b, high, 6, 5);
  for (const s of [-1, 1]) T.box(b, STEEL, s * 2.2, high + 1.5, -2.2, .14, 3, .14); T.box(b, DARK, 0, high + 2.9, -2.2, GAP + 2, .22, .22).box(b, RED, 0, high + 1.4, -2.3, GAP + 1.2, 1.6, .2);
}
/** `long` metres of both cables along z, the middle on the origin */
export function cables(T, b, long) { for (const s of [-1, 1]) T.box(b, CABLE, s * GAP / 2, 0, 0, .045, .045, long); }
/** the pulley on the cable (origin), the strap and the seat harness under it */
export function pulley(T, b, hang) {
  T.box(b, RED, 0, -.02, 0, .08, .16, .5).box(b, DARK, 0, .03, .16, .1, .12, .12).box(b, DARK, 0, .03, -.16, .1, .12, .12);
  T.box(b, DARK, 0, -.1 - (hang - 1.25) / 2, 0, .04, hang - 1.25, .02).box(b, DARK, 0, -hang + 1.0, -.1, .46, .3, .06, { rx: .25 }).box(b, DARK, 0, -hang + .82, .02, .44, .05, .34);
}

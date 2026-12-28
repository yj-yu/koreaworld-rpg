// The shapes of a rail bike: a cart for four with pedals under every seat and a roof against the sun, a tunnel with
// lights, a ticket booth. z of a bone looks ahead, y = 0 is the top of the rails. Sizes and colours are ESTIMATES of a common cart.
const STEEL = 0x8f989d, DARK = 0x24292d, SEAT = 0x2c3338, GAUGE = .7175;
export const SEATS = [[.42, .62], [-.42, .62], [.42, -.55], [-.42, -.55]], SIT = .62; // x and z of the four seats, their height; the player takes the first

export function cart(T, b, THREE, rgb) {
  for (const s of [-1, 1]) {
    T.box(b, STEEL, s * .82, .3, 0, .08, .1, 2.9).box(b, rgb, s * .86, .42, 0, .05, .16, 2.7).box(b, STEEL, s * .84, 1.3, -1.25, .05, 1.9, .05).box(b, STEEL, s * .84, 1.3, 1.3, .05, 1.9, .05);
    for (const z of [-1, 1]) T.geo(b, new THREE.CylinderGeometry(.2, .2, .07, 12), DARK, s * GAUGE, .2, z, { rz: Math.PI / 2 }).geo(b, new THREE.CylinderGeometry(.24, .24, .02, 12), STEEL, s * (GAUGE - .045), .2, z, { rz: Math.PI / 2 });
  }
  T.box(b, STEEL, 0, .27, 0, 1.6, .05, 2.8).box(b, rgb, 0, 2.27, 0, 1.95, .05, 3).box(b, DARK, 0, .3, 1.52, 1.5, .16, .1).box(b, DARK, 0, .3, -1.52, 1.5, .16, .1);
  for (const [x, z] of SEATS) T.box(b, SEAT, x, SIT - .05, z - .1, .42, .08, .42).box(b, SEAT, x, SIT + .24, z - .32, .42, .5, .06, { rx: -.15 }).box(b, STEEL, x, .42, z + .42, .05, .3, .05).box(b, STEEL, x, SIT + .3, z + .42, .3, .035, .035);
  T.box(b, STEEL, 0, .75, .62, .035, .7, .035).box(b, 0xb8322a, 0, 1.12, .62, .05, .1, .05); // the brake between the front seats
  const was = T.lit; T.lit = .9; T.box(b, 0xfff2cf, 0, .5, 1.5, .24, .12, .04).box(b, 0xc62a22, 0, .5, -1.5, .3, .07, .04); T.lit = was;
}
/** the pedals of one row of seats, turned round x by the bone */
export function cranks(T, b) {
  T.box(b, STEEL, 0, 0, 0, 1.3, .035, .035);
  for (const x of [SEATS[0][0], SEATS[1][0]]) for (const s of [-1, 1]) T.box(b, DARK, x + s * .13, s * .075, 0, .03, .17, .03).box(b, DARK, x + s * .17, s * .15, 0, .1, .03, .09);
}
export const BORE = 96, RING = 6; // metres of tunnel that go along with the cart, metres between two rings of light
/** the inside of a tunnel round the cart: dark walls, a ring of coloured light every 6 m, darkness at both ends */
export function bore(T, b, THREE) {
  T.geo(b, new THREE.CylinderGeometry(3.1, 3.1, BORE, 14, 1, true), 0x2a2724, 0, 1.6, 0, { rx: Math.PI / 2 }).box(b, 0x1d1b19, 0, -.62, 0, 5.4, .06, BORE);
  for (const s of [-1, 1]) T.box(b, 0x050505, 0, 1.6, s * BORE / 2, 6.4, 6.4, .1);
  const was = T.lit, hue = [0xff4f6d, 0xffb347, 0x57d5ff, 0x8f6bff]; T.lit = 1;
  for (let i = 0; i * RING < BORE; i++) for (let k = 0; k < 7; k++) { const a = (k / 6 - .5) * 3.6; T.box(b, hue[i % 4], Math.sin(a) * 2.98, 1.6 + Math.cos(a) * 2.98, i * RING - BORE / 2 + 3, 1.2, .07, .07, { rz: -a }); }
  T.lit = was;
}
/** a ticket booth with a board of the timetable, front to z */
export function booth(T, b, rgb) {
  T.box(b, 0xd9d4c6, 0, 1.2, 0, 2.6, 2.4, 2).box(b, rgb, 0, 2.5, .1, 3.1, .18, 2.7).box(b, 0x33414a, 0, 1.5, 1.01, 1.7, .9, .05).box(b, 0x8a6a48, 0, .98, 1.12, 2, .08, .34).box(b, rgb, 0, 2.2, 1.02, 2.6, .3, .06);
  T.box(b, STEEL, 2.1, .8, .8, .07, 1.6, .07).box(b, 0xf2efe6, 2.1, 1.7, .8, .9, 1.1, .06); for (let i = 0; i < 5; i++) T.box(b, 0x3a4650, 2.1, 2.1 - i * .19, .84, .7, .05, .01);
  const was = T.lit; T.lit = .8; T.box(b, 0xffe4b5, 0, 1.92, 1.04, 1.6, .05, .04); T.lit = was;
}

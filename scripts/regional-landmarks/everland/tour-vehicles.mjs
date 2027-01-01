// The vehicles of the park tours, drawn round their own middle, +z to the front: the bus of Safari World, the amphibious vehicle of Lost Valley, and the
// cabins and chairs that hang from a rope. Rows of seats: public/rides/everland/tours.js. No logos, names or lettering.
import { PI, WALL, LIT, bar, box, cos, flat, lathe, rect, sin, tube } from './kit.mjs';
import { shell } from './vehicles.mjs';
import { AMPHIBIAN, BUS, CABIN, CHAIR, rowZ } from '../../../public/rides/everland/tour-sizes.js';

/** A thin panel that is seen from both sides */
const panel = (b, q, hex, inner = hex) => { b.pushQuad(WALL, ...q, hex); b.pushQuad(WALL, ...[...q].reverse(), inner); };
const wheel = (b, x, y, z, r) => { // tyre with its outer side closed and a bright hub
  const s = Math.sign(x), rim = (R, k, d) => [x + s * d, y + R * sin(k / 3.5 * PI), z + R * cos(k / 3.5 * PI)];
  tube(b, [[x - .13, y, z], [x + .13, y, z]], r, '#2c2e31', { sides: 7 });
  for (let k = 0; k < 7; k++) for (const [R, d, hex] of [[r, .13, '#33363a'], [r * .5, .14, '#a9adb0']]) { const f = [[x + s * d, y, z], rim(R, k, d), rim(R, k + 1, d)]; b.pushTri(WALL, ...(s > 0 ? f.reverse() : f), hex); }
};
/** Benches for two on both sides of an aisle */
function benches(b, { rows, seat, inner, outer }, z0, hex) {
  for (let i = 0; i < rows; i++) for (const s of [-1, 1]) {
    const z = rowZ({ rows, z0 }, i), x0 = s * (inner - .22), x1 = s * (outer + .2);
    flat(b, rect(Math.min(x0, x1), Math.max(x0, x1), z - .22, z + .24), seat - .04, hex);
    panel(b, [[x0, seat - .3, z - .22], [x1, seat - .3, z - .22], [x1, seat + .56, z - .32], [x0, seat + .56, z - .32]], hex);
  }
}

/** Electric bus with open sides: people look over a low wall, a cage of bars keeps the animals out */
function bus(b) {
  const { half: w, front, back, floor, sill, roof } = BUS, BODY = '#5f7044', CREAM = '#efe3c4', FRAME = '#3f4a30';
  flat(b, rect(-w, w, back, front), floor, '#6a655b');
  for (const s of [-1, 1]) {
    const side = (y0, y1, hex) => panel(b, [[s * w, y0, back], [s * w, y0, front], [s * w, y1, front], [s * w, y1, back]], hex, CREAM);
    side(.34, .92, BODY); side(.92, sill, CREAM);
    // slanted dark bands like the coat of a zebra
    for (let k = 0; k < 7; k++) { const z = back + .7 + k * 1.15, x = s * (w + .015), q = [[x, .5, z], [x, .5, z + .26], [x, sill - .06, z + .5], [x, sill - .06, z + .32]]; b.pushQuad(WALL, ...(s > 0 ? q.reverse() : q), '#3a3427'); }
    for (let k = 0; k <= 5; k++) { const z = back + (front - back) * k / 5; bar(b, [s * w, sill, z], [s * w, roof, z], .05, FRAME); }
    bar(b, [s * w, sill + .52, back], [s * w, sill + .52, front], .022, FRAME);
    for (const z of [front - 1.5, back + 1.7]) wheel(b, s * (w - .1), .46, z, .46);
  }
  for (const [z, top] of [[back, sill], [front, 1.3]]) panel(b, [[-w, .34, z], [w, .34, z], [w, top, z], [-w, top, z]], BODY, CREAM);
  box(b, -w - .06, w + .06, roof, roof + .12, back - .1, front + .25, CREAM, { roofHex: '#d9cba4' });
  box(b, -.7, .7, roof + .12, roof + .34, -2.4, 1.2, '#c4b78f');
  for (const s of [-1, 1]) bar(b, [s * .85, .72, front], [s * .85, .72, front + .05], .13, '#fff0c0', { bucket: LIT, caps: true });
  benches(b, BUS, BUS.z0, '#8a5a35');
}

/** Boat on wheels: a hull with a pointed bow and a striped canopy */
function amphibian(b) {
  const { half: w, front, back, floor, roof } = AMPHIBIAN, HULL = '#c9853f', DECK = '#6d5a43';
  shell(b, [[w, floor + .5], [w, floor - .1], [w * .72, .42], [-w * .72, .42], [-w, floor - .1], [-w, floor + .5]], back, front, HULL, 1.2, DECK);
  flat(b, rect(-w, w, back, front), floor, DECK);
  for (const s of [-1, 1]) {
    bar(b, [s * w, floor + .5, back], [s * w, floor + .5, front], .07, '#f3e6c8', { caps: true });
    b.pushQuad(WALL, ...[[s * w * .99, floor, back], [s * w * .99, floor, front], [s * w * .99, floor + .5, front], [s * w * .99, floor + .5, back]].slice()[s > 0 ? 'reverse' : 'slice'](), DECK);
    for (let k = 0; k <= 4; k++) { const z = back + .1 + (front - back - .2) * k / 4; bar(b, [s * w * .94, floor + .5, z], [s * w * .94, roof, z], .045, '#7a4f2a'); }
    for (const z of [front - 1.4, back + 1.2, back + 2.4]) wheel(b, s * (w * .84), .5, z, .5);
    bar(b, [s * .5, floor + .1, front + .55], [s * .5, floor + .1, front + .7], .12, '#fff0c0', { bucket: LIT, caps: true });
  }
  const n = 8; for (let k = 0; k < n; k++) for (const s of [-1, 1]) {
    const z0 = back - .2 + (front - back + .4) * k / n, z1 = z0 + (front - back + .4) / n, q = [[0, roof + .36, z0], [0, roof + .36, z1], [s * (w + .12), roof, z1], [s * (w + .12), roof, z0]];
    panel(b, s > 0 ? q : q.reverse(), k % 2 ? '#4f7f5c' : '#f3e6c8', '#cfc3a4');
  }
  benches(b, AMPHIBIAN, AMPHIBIAN.z0, '#3f6b73');
}

const PAINT = ['#c8483c', '#3f7fb5', '#e0a437', '#4f9160'];
/** Cabin for eight, open above the wall. The grip on the rope is at 0. */
function cabin(b, c) {
  const { r, floor, sill, top, seat } = CABIN, hex = PAINT[c % PAINT.length], sides = 7;
  lathe(b, 0, 0, [[.3, floor - .22], [r * .86, floor - .12], [r, floor + .3], [r, sill]], ['#d9d4c6', hex, hex], { sides });
  lathe(b, 0, 0, [[r - .04, sill], [r - .04, floor + .02], [0, floor + .02]], ['#efe8d6', '#8b8579'], { sides });
  lathe(b, 0, 0, [[r + .03, top], [r * .9, top + .26], [.24, top + .46], [0, top + .48]], ['#f1ebdc', hex, hex], { sides });
  lathe(b, 0, 0, [[0, top + .02], [r + .03, top]], '#cfc8b6', { sides });
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * 2 * PI, x = (r - .02) * sin(a), z = (r - .02) * cos(a); bar(b, [x, sill, z], [x, top, z], .035, '#5b5f61'); }
  bar(b, [0, top + .4, 0], [0, 0, 0], .05, '#5b5f61'); bar(b, [0, 0, -.3], [0, 0, .3], .09, '#3a3d40');
  for (const s of [-1, 1]) flat(b, rect(-.9, .9, Math.min(s * .3, s * .74), Math.max(s * .3, s * .74)), seat - .03, '#7a6a55');
}
/** Chair for two */
function chair(b, c) {
  const { seat, half } = CHAIR, hex = PAINT[c % PAINT.length], POLE = '#8b9093';
  bar(b, [0, 0, -.25], [0, 0, .25], .07, '#3a3d40');
  bar(b, [0, 0, 0], [0, -.5, -.42], .035, POLE); bar(b, [0, -.5, -.42], [0, seat + .75, -.42], .035, POLE);
  bar(b, [-half, seat + .7, -.34], [half, seat + .7, -.34], .035, POLE);
  panel(b, [[-half, seat - .04, .24], [half, seat - .04, .24], [half, seat - .04, -.2], [-half, seat - .04, -.2]], hex);
  panel(b, [[-half, seat, -.2], [half, seat, -.2], [half, seat + .6, -.34], [-half, seat + .6, -.34]], hex);
  bar(b, [-half, seat + .26, .3], [half, seat + .26, .3], .03, POLE);
}
export const TOUR_CAR = { safaribus: bus, boatvalley: amphibian, skycruise: cabin, humansky: chair };

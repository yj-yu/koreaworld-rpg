// Ordinary motels and inns (모텔, 여관, 여인숙). Their name boards hung over the glass front of a cafe or a chemist, with dance schools upstairs.
//   Motel: a stone or tile clad ground storey over up to two bays, the way in to the parking behind a curtain of hanging cloth strips, striped
//   corner guards, a small lit board (P 주차장), and beside it a plain dark door under a flat canopy with the word MOTEL. Upstairs most room windows
//   are shuttered or covered with frosted film. Many have a line of white LED light along the roof edge and down the corners after dark.
//   Inn: one tiled bay with an aluminium door in frosted glass, a barred window, a concrete canopy and a small lit box (여관, 여인숙).
//   Who: real shops of the map whose board hangs on the street floor and whose name says so (isMotel). Hotels, guest houses and study rooms do not count.
//   Estimates (추정): that the way in is under the board, everything about it, which motels have parking, shutters and light lines, colours and sizes.
//   The boards show the names. Written here are only the words MOTEL, 여관, 여인숙, 주차장 and P.
//   Curtain only where a car could drive in: LANE metres of open, nearly level ground before it, a road behind that, no tree, pole, bus stop, board,
//   pot or parked car on it. Else the motel has the door alone. Bays under another shop's board or behind a store front, awning or canopy of
//   rooftops.js stay as they are.
//   storefronts.js (guest, owns) passes the bays on to shop-frames.js, shop-fronts.js and shop-alley-dress.js: no shop door, step, awning or goods there.
//   floor-signs.js puts no made up tenants upstairs (lodges).
//   Frame: x to the right as seen from the street, y up, z out of the wall. Drawing: the shared street box pool (box-pool.js), +0 draw calls. No light.
import { boxPool } from './box-pool.js';
import { hash, isBldg, parkedIn, pip } from './alley-life.js';
import { wallSigns, signsRev } from './wall-signs.js';
import { GLYPH, maker } from './bathhouses.js';
import { STORE } from './shop-words.js';
import { windowRows } from './window-words.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

const { PI, sin, cos, abs, min, max, hypot, atan2, floor, round } = Math;
export const FAR = 420, MID = 150, NEAR = 70, CLOSE = 32, TALL = 42, SLOPE = .45, LANE = 5, MAX = 2200, FACE = .205;
const KEY = 'motels', STONE = .2313; // a depth that box-surface.js lays with bricks or pale tiles
const DARK = [.016, .016, .018], METAL = [.07, .072, .076], STEEL = [.33, .335, .33], ALU = [.45, .46, .46], CONCRETE = [.34, .33, .3], YELLOW = [.62, .38, .03], BLUE = [.02, .1, .36], WHITE = [.55, .55, .52];
const CLAD = [[.4, .36, .29], [.3, .3, .29], [.16, .155, .15], [.36, .31, .27], [.18, .1, .078], [.44, .43, .4]];
const TILES = [[.46, .47, .43], [.47, .43, .35], [.36, .44, .44], [.2, .105, .08], [.44, .4, .37]];
// Strips: one cloth, or two in turn. Blue, wine, green, grey, brown and beige are the usual ones (추정)
const CLOTH = [[[.035, .075, .22]], [[.2, .03, .04]], [[.04, .13, .09]], [[.035, .075, .22], [.4, .4, .37]], [[.13, .13, .14]], [[.17, .1, .055], [.36, .31, .22]], [[.09, .05, .13]]];
const SHUTTER = [[.12, .075, .045], [.2, .2, .195], [.4, .385, .34], [.07, .085, .1]];
const tint = (c, k) => c.map(v => v * k), lamp = (e, day = WHITE) => Object.assign([4 + e, .6, .6], { day });

const NAME = /모텔|여관|여인숙/, NOT = /호텔|게스트|한옥|고시|리빙|임대|머니|탕$|식당|부동산/;
/** A motel or inn by its name and trade (5: lodging and leisure)? */
export const isMotel = (name, cat) => cat === 5 && NAME.test(name) && !NOT.test(name);
/** 0 motel, 1 여관, 2 여인숙 */
export const kindOf = name => /여인숙/.test(name) ? 2 : /여관/.test(name) ? 1 : 0;
/** Is building b one of them, by the boards on it ([x, z, y, name, cat, nx, nz, floor])? Then no school or billiard hall is made up for its upper floors. */
export const lodges = (b, signs) => signs.some(s => isMotel(s[3], s[4]) && s[0] > b.x0 - 1 && s[0] < b.x1 + 1 && s[1] > b.z0 - 1 && s[1] < b.z1 + 1 && pip(s[0] - s[5] * .8, s[1] - s[6] * .8, b.pts));

// Letters in a unit cell, y up, as in bathhouses.js: strokes x0 y0 x1 y1, ['o', x, y, r] a ring
const A = [[.8, .98, .8, .42], [.8, .72, .98, .72]], JA = [[.08, .92, .64, .92], [.36, .92, .08, .55], [.36, .92, .64, .55]], O = [['o', .5, .18, .15]];
export const LETTERS = {
  ...GLYPH,
  주: [[.14, .94, .86, .94], [.5, .94, .16, .6], [.5, .94, .84, .6], [.04, .4, .96, .4], [.5, .4, .5, .03]],
  차: [[.26, .97, .5, .97], [.08, .8, .66, .8], [.37, .8, .06, .14], [.37, .8, .68, .14], [.82, .98, .82, .02], [.82, .5, .99, .5]],
  장: [...JA, ...A, ...O],
  관: [[.1, .94, .58, .94], [.58, .94, .54, .66], [.32, .74, .32, .54], [.06, .5, .68, .5], [.8, .98, .8, .32], [.8, .66, .98, .66], [.2, .3, .2, .06], [.2, .06, .86, .06]],
  인: [['o', .32, .72, .19], [.82, .98, .82, .34], [.2, .32, .2, .06], [.2, .06, .86, .06]],
  숙: [[.5, .97, .18, .68], [.5, .97, .82, .68], [.05, .54, .95, .54], [.5, .54, .5, .38], [.18, .3, .8, .3], [.8, .3, .8, .02]],
  P: [[.24, .03, .24, .97], [.24, .94, .66, .94], [.24, .5, .66, .5], [.76, .86, .76, .58]],
  M: [[.12, .03, .12, .97], [.88, .03, .88, .97], [.12, .95, .5, .4], [.88, .95, .5, .4]], O: [[.14, .16, .14, .84], [.86, .16, .86, .84], [.24, .95, .76, .95], [.24, .05, .76, .05]],
  T: [[.5, .03, .5, .95], [.08, .95, .92, .95]], E: [[.18, .03, .18, .97], [.18, .95, .84, .95], [.18, .5, .74, .5], [.18, .05, .84, .05]], L: [[.18, .03, .18, .97], [.18, .05, .84, .05]],
};
const LEAF = .98;

/**
 * The ground storey, 2 w wide, over ground that falls `drop` m along it.
 *   q: { w, top: clear height below the boards, high: upper edge of the shop band, drop, seed, kind, gate: 0 none, else the side of the parking entrance (-1, 1),
 *        holes: [x0, x1, y0, y1] of the boards that hang here, falls: height of the ground at five even steps from -w to w }
 * Boxes as in bathhouses.js: [x, y, z, sx, sy, sz, colour, from, to, turn, roll, face], levels 0 far, 1 MID, 2 NEAR, 3 CLOSE.
 */
export function frontBoxes(q) {
  const { w, top, high, drop, seed, kind, gate } = q, m = maker(), r = k => hash(seed, 90 + k), foot = -drop - .25, z = FACE;
  const list = kind ? TILES : CLAD, skin = list[floor(r(1) * list.length)], pale = skin[0] + skin[1] > .4, trim = pale ? METAL : [.32, .31, .29];
  const wall = (x0, x1, y0, y1) => { if (x1 - x0 > .02 && y1 - y0 > .02) m.box((x0 + x1) / 2, (y0 + y1) / 2, z - STONE / 2, x1 - x0, y1 - y0, STONE, skin); };
  const text = (word, x, y, h, Z, c, from) => { const s = h * LEAF; [...word].forEach((ch, i) => m.ink(LETTERS[ch], x + (i - [...word].length / 2) * h * 1.08 + h * .05, y - s / 2, s, Z, c, 0, from, 3, h * .13)); };
  const spec = { gate: null, door: 0 }, holes = [];
  const gw = gate ? min(4.6, max(2.7, w * 2 * .54)) : 0, gh = min(2.42, top - .42);
  if (gate) { const c = gate * (w - .32 - gw / 2); spec.gate = [c, gw, gh]; holes.push([c - gw / 2, c + gw / 2, gh]); }
  // the door in what is left of the wall
  const dh = min(2.1, top - .5), dw = kind ? .92 : 1.04;
  let door = kind ? (r(2) < .5 ? -1 : 1) * w * .3 : (r(2) < .5 ? -1 : 1) * w * .22;
  if (gate) { const free = 2 * w - .32 - gw; door = -gate * (w - free / 2 - (free > 2.6 ? .25 : 0)); }
  // the door goes down to the ground before it
  const fall = u => { const t = min(3.999, max(0, (u / w + 1) * 2)), i = floor(t), g = q.falls || [0, 0, 0, 0, 0]; return g[i] + (g[i + 1] - g[i]) * (t - i); }, sill = min(0, fall(door - .5), fall(door + .5));
  spec.door = door; holes.push([door - dw / 2, door + dw / 2, dh]); holes.sort((a, b) => a[0] - b[0]);
  // cladding round the openings, and past the boards up to the edge of the shop band
  let x = -w; const belt = max(gh, dh) + .02;
  for (const [a, b, h] of holes) { wall(x, a, foot, belt); wall(a, b, h, belt); x = b; }
  wall(x, w, foot, belt);
  x = -w;
  for (const [a, b, y0, y1] of [...q.holes].sort((a, b) => a[0] - b[0])) { const l = max(x, a), e = min(w, b); if (e <= l) continue; wall(x, l, belt, high); wall(l, e, belt, max(belt, min(high, y0))); wall(l, e, max(belt, y1), high); x = e; }
  wall(x, w, belt, high);
  if (!q.holes.some(h => h[3] > high - .05)) m.box(0, high + .03, .13, w * 2 + .04, .07, .3, trim);
  // a darker foot course
  x = -w;
  for (const [a, b] of [...holes, [w, w]]) { if (a - x > .06) m.box((x + a) / 2, (foot + .3) / 2, z + .006, a - x, .3 - foot, .034, tint(pale ? skin : CONCRETE, .55), 1); x = b; }

  if (gate) {
    const [c] = spec.gate, e = gw / 2, cloth = CLOTH[floor(r(3) * CLOTH.length)], hang = .36 + r(4) * .16, n = round(gw / .29), pitch = gw / n;
    m.box(c, gh / 2 - .1, .03, gw, gh + .2, .04, DARK);
    m.box(c, -.02 - drop / 2, .2, gw, .07 + drop, .42, CONCRETE, 1);
    m.box(c, .018, .34, gw - .1, .012, .14, METAL, 2); // the drain across the way in
    // strips a hand's breadth apart in depth that turn a little on their hooks; from afar five broad ones
    for (let i = 0; i < 5; i++) m.box(c - e + (i + .5) * gw / 5, (hang + gh) / 2, .13 + i % 2 * .012, gw / 5, gh - hang, .012, tint(cloth[i % cloth.length], .85 + r(20 + i) * .25), 0, 1);
    for (let i = 0; i < n; i++) {
      const low = hang + (r(30 + i) - .5) * .05, a = (r(60 + i) - .5) * .5 + (i % 2 ? .12 : -.12);
      m.box(c - e + (i + .5) * pitch, (low + gh) / 2, .128 + i % 2 * .022, pitch * 1.07, gh - low, .012, tint(cloth[i % cloth.length], .8 + r(90 + i) * .38), 2, 3, a, (r(120 + i) - .5) * .016);
    }
    m.box(c, gh - .045, .17, gw, .09, .09, trim, 1);
    for (const s of [-1, 1]) m.box(c + s * (e + .045), .6, z + .045, .13, 1.12, .1007, YELLOW, 1);
    // the lit board over it
    const h = min(.42, top - gh - .08), y = gh + .05 + h / 2;
    if (h > .22) { m.box(c, y, z + .05, h * 4.9, h, .1, BLUE); m.box(c, y, z + .02, h * 4.9 + .06, h + .06, .08, STEEL, 1); text('P', c - h * 1.75, y, h * .8, z + .108, lamp(.75), 1); text('주차장', c + h * .52, y, h * .72, z + .108, lamp(.6), 2); }
  }

  if (kind) {
    // aluminium door: frosted glass over a low panel, letter slot, step
    m.box(door, (dh + sill) / 2, .1, dw, dh - sill, .06, ALU);
    m.box(door, dh * .6, .14, dw - .2, dh * .68, .03, [.33, .37, .37], 1);
    m.box(door, dh * .57, .16, dw - .18, .05, .03, ALU, 2);
    m.box(door, .28, .14, dw - .2, .36, .03, tint(ALU, .75), 1);
    m.box(door + dw * .32, 1.02, .19, .035, .3, .04, STEEL, 3);
    m.box(door, sill - .01, .3, dw + .3, .11, .42, CONCRETE, 1);
    // barred window of the keeper's room (drawn by box-surface.js on this depth)
    const s = door > 0 ? -1 : 1, free = w + abs(door) - dw / 2, ww = min(1.15, free - .7), wx = door + s * (dw / 2 + free / 2);
    if (ww > .6) { m.box(wx, 1.5, z + .066, ww, .86, .1317, tint(STEEL, .7), 1); m.box(wx, 1.03, z + .05, ww + .16, .06, .16, CONCRETE, 2); }
    // canopy and the lit box
    m.box(door, dh + .12, .47, dw + .7, .1, .62, tint(CONCRETE, 1.05)); m.box(door, dh + .12, .785, dw + .74, .14, .025, trim, 1);
    const word = kind === 1 ? '여관' : '여인숙', h = min(.36, top - dh - .24), len = word.length * h + .16;
    if (h > .18) { const y = dh + .2 + h / 2; m.box(door, y, .34, len + .06, h + .05, .2, METAL); m.box(door, y, .355, len, h - .01, .2, lamp(.42)); text(word, door, y, h * .72, .468, r(5) < .5 ? [.36, .03, .03] : BLUE, 1); }
  } else {
    // a dark door flush in a steel frame, a long pull, frosted bands over the glass, a light bar beside it
    m.box(door, (dh + sill) / 2, .09, dw, dh - sill, .06, METAL);
    m.glass(door, (dh + sill) / 2 - .01, .1, dw - .12, dh - sill - .12, [.05, .055, .06]);
    for (let i = 0; i < 4; i++) m.box(door, .5 + i * .3, .144, dw - .13, .17, .006, [.2, .215, .22], 2);
    const s = gate ? -gate : door > 0 ? 1 : -1;
    m.box(door + s * -.36, 1.1, .18, .035, 1.0, .035, STEEL, 2);
    m.box(door, sill - .01, .28, dw + .5, .1, .4, tint(CONCRETE, .8), 1);
    const bar = door + s * (dw / 2 + .2); if (abs(bar) < w - .08) { m.box(bar, 1.3, z + .02, .07, 1.1, .05, METAL, 1); m.box(bar, 1.3, z + .035, .035, 1.0, .05, lamp(.5), 1); }
    const cw = min(dw + .8, 2 * (w - abs(door)) + .1), cy = dh + .14;
    m.box(door, cy, z + .4, cw, .13, .82, METAL); m.box(door, cy - .068, z + .45, cw * .6, .02, .1, lamp(.7), 1); m.box(door, cy - .02, z + .815, cw, .025, .02, lamp(.55), 1);
    const h = min(.2, top - cy - .14, cw / 6); if (h > .11) text('MOTEL', door, cy + .08 + h / 2, h, z + .76, lamp(.5), 3);
    // slit windows under the ceiling of the hall where there is wall left
    const ends = [...holes, [w, w, 0]]; x = -w;
    for (const [a, b] of ends) { const g = a - x; if (g > 1.7 && !(gate && b === w && abs(bar - (x + a) / 2) < .5)) { const l = min(1.5, g - .9), c = (x + a) / 2; m.box(c, 1.86, z + .006, l + .1, .5, .03, METAL, 1); m.glass(c, 1.86, z - .012, l, .4, [.1, .11, .115], 1); } x = b; }
  }
  return { B: m.B, ...spec };
}

/** Upper storeys: rows [{ y0, y1, list: [[x, width]] }] of the real windows and the span x0 to x1 of the wall, roof edge at `roof`. led: with a line of light */
export function upperBoxes(rows, x0, x1, from, roof, seed, led) {
  const m = maker(), r = k => hash(seed, 300 + k), film = r(1) < .42, share = .45 + r(2) * .4, c = film ? [[.17, .195, .2], [.21, .215, .2], [.12, .14, .15]][floor(r(4) * 3)] : SHUTTER[floor(r(3) * SHUTTER.length)];
  let n = 0;
  for (const { y0, y1, list } of rows) for (const [x, w] of list) {
    if (y0 < from + .2 || w > 4.2 || r(10 + n++) > share) continue;
    const y = (y0 + y1) / 2, h = y1 - y0;
    if (film) {
      // film on each sash, the frame shows between; behind one in six a room is lit after dark
      const s = max(1, round(w / 1.3)), day = tint(c, .9 + r(400 + n) * .2), skin = r(200 + n) < .17 ? lamp(.05, day) : day;
      m.box(x, y, .008, w - .06, h - .06, .012, skin, 1, 1);
      m.box(x, y, .008, w - .06, h - .06, .012, METAL, 2);
      for (let i = 0; i < s; i++) m.box(x + (i + .5 - s / 2) * (w - .08) / s, y, .018, (w - .08) / s - .06, h - .18, .012, skin, 2);
    } else {
      // pairs of leaves with slats, closed
      const s = max(2, round(w / .95));
      m.box(x, y, .012, w + .06, h + .06, .03, tint(c, .55), 2); m.box(x, y, .034, w, h, .034, c, 1, 1);
      for (let i = 0; i < s; i++) {
        const X = x + (i + .5 - s / 2) * w / s, l = w / s - .025;
        m.box(X, y, .034, l, h, .034, c, 2);
        for (let k = 0, e = 4; k < e; k++) m.box(X, y - h / 2 + (k + .5) * h / e, .055, l - .13, h / e - .07, .014, tint(c, .72), 3);
      }
    }
  }
  if (led) {
    const e = [(x0 + x1) / 2, x1 - x0 - .06], y = roof - .14, glow = lamp(1.1);
    m.box(e[0], y, .075, e[1], .075, .05, glow); m.box(e[0], y + .045, .06, e[1], .03, .09, METAL, 2);
    for (const x of [x0 + .06, x1 - .06]) m.box(x, (from + .1 + y) / 2, .075, .06, y - from - .1, .052, glow);
  }
  return m.B;
}

/**
 * The bays for a front. b: building, s: its board, rects: all boards near, H: height of the ground,
 *   lane(x, z, nx, nz, half, y): can a car drive in there?
 * Returns null or { x, z, nx, nz, w, y, top, high, drop, kind, gate, holes, seed, wall }.
 */
export function plan(b, s, rects, H, lane) {
  const [sx, sz, , name, , nx, nz] = s, P = b.pts, n = P.length / 2, rx = nz, rz = -nx, kind = kindOf(name);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, L = hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]), ux = (P[j * 2] - P[i * 2]) / L, uz = (P[j * 2 + 1] - P[i * 2 + 1]) / L, way = ux * rx + uz * rz;
    if (L < 3 || abs(way) < .99) continue;
    const ax = P[(way > 0 ? i : j) * 2], az = P[(way > 0 ? i : j) * 2 + 1], t = (sx - ax) * rx + (sz - az) * rz;
    if (t < 0 || t > L || abs((sx - ax) * nx + (sz - az) * nz) > .6) continue;
    const bays = max(1, round(L / 4.5)), bay = L / bays, mine = min(bays - 1, floor(t / bay)), shop = b.tops?.[i], at = (u, o = 0) => [ax + rx * u + nx * o, az + rz * u + nz * o];
    const y0 = shop > -1e8 ? shop - 4.2 : H(...at(t, .6));
    const boards = rects.map(q => { const u = (q[0] - ax) * rx + (q[1] - az) * rz; return abs((q[0] - ax) * nx + (q[1] - az) * nz) < 1.2 && u + q[4] > 0 && u - q[4] < L && q[2] < y0 + 4.6 && q[3] > y0 ? [u - q[4], u + q[4], q[2], q[3], abs(q[0] - sx) + abs(q[1] - sz) < .1] : null; }).filter(Boolean);
    const open = k => k >= 0 && k < bays && !boards.some(q => !q[4] && q[0] < (k + 1) * bay - .25 && q[1] > k * bay + .25);
    if (!open(mine)) return null;
    const spans = kind || bay > 6 ? [[mine, 1]] : [[mine, 2], [mine - 1, 2], [mine, 1]].filter(([k, c]) => c === 1 || open(k) && open(k + 1));
    let best = null;
    for (const [k, count] of spans) {
      const mid = (k + count / 2) * bay, w = min(count * bay / 2 - .002, 4.9), gr = [-1, -.5, 0, .5, 1].map(e => H(...at(mid + e * w, .6))), y = max(...gr) + .01, drop = y - min(...gr);
      if (w < 1.3 || drop > SLOPE || abs(y - y0) > .6) continue;
      const over = boards.filter(q => q[0] < mid + w && q[1] > mid - w), top = min(y0 + 3.14, ...over.map(q => q[2] - .05)) - y;
      if (top < 2.62) continue;
      const seed = round(sx * 4) * 7919 + round(sz * 4), gates = kind || w < 2.05 ? [] : hash(seed, 7) < .5 ? [1, -1] : [-1, 1];
      const gw = min(4.6, max(2.7, w * 2 * .54)), gate = gates.find(e => { const u = mid + e * (w - .32 - gw / 2); return lane(...at(u), nx, nz, gw / 2 - .15, y); }) || 0, [x, z] = at(mid);
      const f = { x, z, nx, nz, w, y, top, high: shop > -1e8 ? max(y0 + 4.2 - y, top + .1) : top, drop, falls: gr.map(v => v - y), kind, gate, seed, holes: over.map(q => [q[0] - .03 - mid, q[1] + .03 - mid, q[2] - .03 - y, q[3] + .03 - y]), wall: [-mid, L - mid], edge: { ax, az, rx, rz, nx, nz, len: L }, mid };
      if (!best || !best.gate && gate) best = f;
    }
    return best;
  }
  return null;
}

export function createMotels({ THREE }, scene, relief) {
  const G = () => globalThis.__game, PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3), cars = new Map();
  const mat = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Euler();
  const low = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
  const stats = globalThis.__motels = { list: [], rects: [], boxes: 0, gates: 0, ms: 0, off: false }; // off: for comparisons
  let sites = new Map(), pool = null, key = '', seenAt = '', dead = false, again = 0, job = null, guests = '';
  // storefronts.js asks this for the bays it does not own itself
  const guest = { rev: 0, at: (x, z) => stats.list.some(f => { const u = x - f.x, v = z - f.z; return abs(u * f.nz - v * f.nx) < f.w && abs(u * f.nx + v * f.nz) < 2.6; }) };

  function lane(x, z, nx, nz, half, y) {
    const g = G(), st = g.streamer, coll = st.collider, H = g.heightAt, tx = floor(x / 500), tz = floor(z / 500);
    const inside = (p, m) => { const u = p.x - x, v = p.z - z, o = u * nx + v * nz; return o > -.3 && o < LANE + m && abs(u * nz - v * nx) < half + m; };
    for (const [list, m] of [[st.boulevardTrees, .5], [g.streetlights?.lamps, .3], [g.streetPoles?.items, .3], [g.busStops?.stops, 2.5], [g.boards?.items, .3], [g.alleyPots?.items, .3]]) if ((list || []).some(p => inside(p, m))) return false;
    for (const c of cars.get(tx + ',' + tz) || []) if (inside({ x: c[0], z: c[1] }, 1.1)) return false;
    for (let o = .7; o <= LANE; o += .7) for (const a of [-1, 0, 1]) {
      const X = x + nx * o + nz * a * half, Z = z + nz * o - nx * a * half;
      if (coll.hits?.({ x: X, y: y + 1, z: Z }, .1) || abs(H(X, Z) - y) > .3 + o * .14) return false;
    }
    const X = x + nx * 2.5, Z = z + nz * 2.5, r = st.nearestRoad?.(X, Z, 12);
    return !!r && ((r.x - x) * nx + (r.z - z) * nz > .5 || hypot(r.x - X, r.z - Z) < 3);
  }
  // Convenience store fronts, awnings and glass canopies of rooftops.js, in the layout of the boards. They come and go with their own distances.
  function frontsNear(x, z) {
    const out = [];
    for (const [name, half] of [['seoul-convenience-front', STORE[0]], ['commercial-awning', 1.6], ['building-glass-canopy', 1.8]]) {
      const m = scene.children.find(o => o.name === name), A = m?.instanceMatrix?.array;
      for (let i = 0, o = 0; i < (A ? m.count : 0); i++, o += 16) if (abs(A[o + 12] - x) < 14 && abs(A[o + 14] - z) < 14) { const l = hypot(A[o + 8], A[o + 10]) || 1; out.push([A[o + 12], A[o + 14], A[o + 13], A[o + 13] + 3.4, half * (hypot(A[o], A[o + 2]) || 1), A[o + 8] / l, A[o + 10] / l]); }
    }
    return out;
  }
  const meshesOf = g => (g.streamer.root?.children || []).flatMap(q => q.children).filter(q => q.userData.signInfo && q.userData.rects);

  // [x0, x1, z0, z1] of a list of boards
  const extents = new WeakMap(), extent = r => { let e = extents.get(r); if (!e) { e = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i + 6 < r.length; i += 7) { e[0] = min(e[0], r[i]); e[1] = max(e[1], r[i]); e[2] = min(e[2], r[i + 1]); e[3] = max(e[3], r[i + 1]); } extents.set(r, e); } return e; };

  // Boards of motels within reach. A place is laid out anew for the first 15 seconds, while trees, poles and boards still come in.
  function* read(px, pz) {
    const g = G(), st = g.streamer, coll = st.collider, next = new Map(), reach = FAR + 40, now = performance.now(), meshes = meshesOf(g), rev = signsRev(st);
    for (const { userData: u } of meshes) {
      const e = extent(u.rects); if (e[0] > px + reach || e[1] < px - reach || e[2] > pz + reach || e[3] < pz - reach) continue;
      yield;
      for (const s of u.signInfo) {
        if (s[7] !== 1 || abs(s[0] - px) > reach || abs(s[1] - pz) > reach || !isMotel(s[3], s[4])) continue;
        const id = s[0].toFixed(1) + ',' + s[1].toFixed(1), old = sites.get(id), ix = s[0] - s[5] * .8, iz = s[1] - s[6] * .8, tile = floor(ix / 500) + ',' + floor(iz / 500), F = relief.faces(tile);
        const t0 = old?.t0 ?? now, before = frontsNear(s[0], s[1]), shops = before.map(q => round(q[0]) + ',' + round(q[1])).sort().join(' ');
        if (old && old.own === coll.byChunk.get(tile) && old.F === F && old.shops === shops && old.cars === cars.has(tile) && (old.rev === rev || now - t0 > 15000) && (now - t0 > 15000 || now - old.at < 3500)) { next.set(id, old); continue; }
        const own = coll.byChunk.get(tile), b = (own || []).find(b => ix > b.x0 && ix < b.x1 && iz > b.z0 && iz < b.z1 && isBldg(b) && pip(ix, iz, b.pts));
        const q = { b, own, F, shops, rev, at: now, t0, cars: cars.has(tile), f: null };
        next.set(id, q);
        if (!q.cars && !cars.has('?' + tile)) { cars.set('?' + tile, 1); const [tx, tz] = tile.split(',').map(Number); parkedIn(tx, tz).then(list => cars.set(tile, list)); }
        if (!b || b.gw || b.k === 1 || b.pil || b.ridge || b.porch || !q.cars || b.top - g.heightAt(s[0], s[1]) > TALL) continue;
        yield;
        // the first question in a new place builds the lists of the collider and the roads
        st.nearestRoad?.(s[0], s[1], 12);
        yield;
        coll.hits?.({ x: s[0] + s[5], y: b.top, z: s[1] + s[6] }, .1);
        yield;
        const rects = before;
        for (const { userData: { rects: r } } of meshes) if ((e => e[0] < s[0] + 40 && e[1] > s[0] - 40 && e[2] < s[1] + 40 && e[3] > s[1] - 40)(extent(r))) for (let i = 0; i + 6 < r.length; i += 7) if (abs(r[i] - s[0]) < 40 && abs(r[i + 1] - s[1]) < 40) rects.push(r.subarray ? r.subarray(i, i + 7) : r.slice(i, i + 7));
        yield;
        const f = plan(b, s, rects, g.heightAt, lane);
        if (!f || [...next.values()].some(p => p.f && hypot(p.f.x - f.x, p.f.z - f.z) < p.f.w + f.w - .1)) continue;
        yield;
        let up = [];
        const from = f.y + f.high, tall = b.top - from;
        if (!f.kind && tall > 2.5 && ![...next.values()].some(p => p !== q && p.up && p.b === b && p.f.edge.ax === f.edge.ax && p.f.edge.az === f.edge.az)) {
          q.up = true;
          const signs = wallSigns(st), rows = F ? windowRows(F, f.edge).map(r => ({ y0: r.y0 - f.y, y1: r.y1 - f.y, list: r.list.filter(([t, w]) => !signs.hit(f.edge.ax + f.edge.rx * t, f.edge.az + f.edge.rz * t, f.nx, f.nz, r.y0, r.y1, w / 2)).map(([t, w]) => [t - f.mid, w]) })) : [];
          up = upperBoxes(rows, ...f.wall, f.high, b.top - f.y, f.seed, hash(f.seed, 8) < .6);
        }
        const made = frontBoxes(f);
        q.f = Object.assign(f, { yaw: atan2(f.nx, f.nz), B: [...made.B, ...up], way: made.gate, door: made.door, name: s[3] });
        yield;
      }
    }
    return next;
  }
  function draw(px, pz, night) {
    const g = G(), far = low || g.mobile?.lowSpecActive ? .6 : 1, near = [];
    if (!stats.off) for (const { f } of sites.values()) if (f) { const d = hypot(f.x - px, f.z - pz); if (d < FAR * far) near.push([d, f]); }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, f] of near) {
      const level = d < CLOSE * far ? 3 : d < NEAR * far ? 2 : d < MID * far ? 1 : 0;
      T.makeRotationY(f.yaw).setPosition(f.x, f.y, f.z);
      for (const [x, y, z, sx, sy, sz, c, from, to, turn, roll] of f.B) {
        if (level < from || level > to || n >= MAX) continue;
        // turned half round: smooth paint without chips and rust (box-surface.js); the light bars are plain white covers by day
        mat.makeRotationFromEuler(E.set(0, turn, 0)).multiply(Q.makeRotationZ(roll + (cos(roll) > 0 ? PI : 0))).setPosition(x, y, z).premultiply(T).scale(S.set(sx, sy, sz)).toArray(PM, n * 16);
        PC.set(!night && c.day || c, n * 3); n++;
      }
    }
    stats.list = near.map(q => q[1]); stats.boxes = n; stats.gates = stats.list.filter(f => f.gate).length;
    if (n || pool) (pool ||= boxPool(THREE, scene)).set(KEY, PM, PC, n);
    const own = stats.list.map(f => round(f.x * 4) + ',' + round(f.z * 4) + f.gate).sort().join(' ');
    if (own !== guests) {
      guests = own; guest.rev++;
      stats.rects = stats.list.flatMap(f => [f.x, f.z, f.y + f.top, f.y + f.high + .5, f.w, f.nx, f.nz]); // floor-signs.js: no trade word, and no shop to enter, on these bays
      const goods = scene.userData.streetGoods; // no outdoor unit of an air conditioner before the doors (shop-ac.js)
      if (goods) { goods.by.set(KEY, stats.list.flatMap(f => { const at = (u, o, a, b) => [f.x + f.nz * u + f.nx * o, f.z - f.nx * u + f.nz * o, a, b, f.yaw]; return [at(0, .6, f.w, .75), ...f.way ? [at(f.way[0], 1.8, f.way[1] / 2, 1.8)] : []]; })); goods.v++; }
      if (globalThis.__storefronts) globalThis.__storefronts.guest = guest;
      for (const h of globalThis.__storefrontsChanged || []) h();
    }
    if (globalThis.__storefronts) globalThis.__storefronts.guest = guest;
  }
  // At most 1 ms at a time
  function pump() {
    again = 0;
    const g = G(), st = g?.streamer, P = g?.camera?.position;
    if (dead || !P || !st?.collider?.byChunk || !g.heightAt) return;
    const t0 = performance.now(), night = (st.relief?.night?.value ?? 0) > .5;
    let changed = false;
    const k = round(P.x / 25) + ',' + round(P.z / 25) + ',' + signsRev(st) + ',' + floor(t0 / 4000);
    if (!job && k !== seenAt) { seenAt = k; job = read(P.x, P.z); }
    while (job) {
      const r = job.next();
      if (r.done) { job = null; changed = r.value.size !== sites.size || [...r.value].some(([id, q]) => sites.get(id) !== q); sites = r.value; }
      if (performance.now() - t0 > 1) { if (job) again = nextTurn(pump); break; }
    }
    const next = round(P.x / 8) + ',' + round(P.z / 8) + ',' + night + stats.off + !!globalThis.__storefronts;
    if (changed || next !== key) { key = next; draw(P.x, P.z, night); }
    stats.ms = max(stats.ms, performance.now() - t0);
  }
  const timer = setInterval(() => { if (!again) pump(); }, 700);
  return { dispose() { dead = true; clearInterval(timer); dropTurn(again); if (pool) { pool.clear(KEY); pool.release(); pool = null; } if (scene.userData.streetGoods?.by.delete(KEY)) scene.userData.streetGoods.v++; if (globalThis.__storefronts?.guest === guest) delete globalThis.__storefronts.guest; delete globalThis.__motels; } };
}

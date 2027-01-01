// LH startup housing, 6 Changeop-ro 40beon-gil: 281 homes, 3 storeys below and 10 above ground, in two blocks on a long podium.
// No mapped outline: the lot comes from the road, the official layout map and bright roofs in Sentinel-2 images. White frame, dark panels,
// yellow accents, the open slot and the striped tower follow official renderings and a press photograph (looked at, not copied). Dimensions are estimated.
import { along, offset, parapet, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, planter, plant, prism, solar } from '../../facades.mjs';

// u metres along Changeop-ro to the east, v metres back from the pavement edge.
const w = (u, v) => [10390.4 + .907 * u - .421 * v, 17111.5 - .421 * u - .907 * v];
const box = (u0, u1, v0, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)];
const DECK = 93, H = 2.95, TOP = DECK + 10 * H, WHITE = 0xe8e8e4, DARK = 0x3b3d40, ROOF = 0xc9c7c0, YELLOW = 0xd8a63c, ORANGE = 0xc0622f, RED = 0x9c3a2c;
const MAIN = box(26, 72, 21, 47), TOWER = box(-6, 13, 9, 31), BASE = box(14, 84, 5, 21), YARD = box(13, 76, 21, 50);
export const lot = box(-8, 86, 3, 52);

const flat = (a, e, s, k, y0, y1, o, hex, bucket = 0, b = a.b) => e.quad(b, s, k, a.up(y0), a.up(y1), o, hex, bucket);
/** Plain wall with a window a room and coloured panels here and there. */
function rooms(a, e, y0, floors, wall, { step = 3.4, ww = 1.9, wh = 1.45, accent = [], share = .2, lit = .25 }) {
  flat(a, e, 0, e.len, y0, y0 + floors * H, 0, wall);
  const n = Math.max(1, Math.floor(e.len / step)), k = e.len / n;
  for (let f = 0; f < floors; f++) for (let c = 0; c < n; c++) {
    const s = (c + .5) * k, y = y0 + f * H + .95, on = a.rnd() < lit;
    flat(a, e, s - ww / 2, s + ww / 2, y, y + wh, .04, on ? 0x6d7a80 : 0x33495a, on ? GLOW : GLASS);
    if (accent.length && a.rnd() < share) flat(a, e, s + ww / 2, Math.min(e.len, s + ww / 2 + 1), y - .3, y + wh, .05, accent[Math.floor(a.rnd() * accent.length)]);
    flat(a, e, s - .04, s + .04, y, y + wh, .07, 0xc6cacb, 0, a.d);
  }
}

export function build(a) {
  // White frame: two storeys and one bay a cell, the slot in the third bay runs up six storeys.
  a.walls(MAIN, (e, i) => {
    if (i === 0) {
      const n = 8, side = 3, k = (e.len - side) / n;
      flat(a, e, 0, e.len, DECK, TOP, -.9, DARK);
      for (let c = 0; c < n; c++) for (let f = 0; f < 10; f++) {
        if (c === 2 && f < 6) continue;
        for (const t of [.12, .56]) {
          const s = (c + t) * k + .2, y = DECK + f * H + .35, on = a.rnd() < .25;
          flat(a, e, s, s + k * .27, y, y + 2.1, -.86, on ? 0x6b7f8c : 0x345571, on ? GLOW : GLASS);
          if ((f + (t > .5 ? 1 : 0) + c) % 2 === 0) flat(a, e, s, s + k * .27, y, y + .85, -.82, YELLOW);
          flat(a, e, s + k * .15, s + k * .17, y, y + 2.1, -.8, 0xd5d8d8, 0, a.d);
        }
      }
      flat(a, e, 2 * k, 3 * k, DECK, DECK + 6 * H, -.8, 0xd2d2cd);
      for (let f = 0; f <= 5; f++) fin(a.b, e, 0, e.len, a.up(DECK + f * 2 * H) - .32, a.up(DECK + f * 2 * H) + .32, -.9, .1, WHITE);
      for (let c = 0; c <= n; c++) fin(a.b, e, Math.max(0, c * k - .32), c * k + .32, a.up(DECK), a.up(TOP + 2.2), -.9, .12, WHITE);
      flat(a, e, e.len - side + .3, e.len, DECK, TOP + 2.2, .1, WHITE);
      for (let f = 0; f < 10; f++) flat(a, e, e.len - 1.9, e.len - .5, DECK + f * H + .5, DECK + f * H + 2.4, .13, 0x345571, GLASS);
      fin(a.b, e, 0, e.len, a.up(TOP + 1.5), a.up(TOP + 2.2), -.6, .12, WHITE);
    } else if (i === 1) { rooms(a, e, DECK, 10, WHITE, { step: 6.5, ww: 1.2, wh: 1.6 }); }
    else rooms(a, e, DECK, 10, DARK, { accent: [YELLOW, ORANGE], share: .22 });
  });
  parapet(a.b, a.ring(MAIN), a.up(TOP), 1.1, WHITE, ROOF);
  { const r = box(40, 60, 29, 41); prism(a, r, TOP, TOP + 3.2, 0xb6b7b5); solar(a, w(42, 40.5), w(58, 40.5), TOP + 3.2, { rows: 3 }); }
  // Striped tower at the crossing, over a glazed corner shop.
  const T0 = a.ground(...w(0, 9)) - .2, FLOORS = 11, F0 = TOP - 4 - FLOORS * H;
  a.walls(TOWER, (e, i) => {
    rooms(a, e, F0, FLOORS, 0x424448, { step: 3.2, ww: 1.5, wh: 1.3 });
    if (i !== 2) for (let f = 0; f < FLOORS; f++) for (let r = 0; r < 3; r++) {
      if (a.rnd() < .18) continue;
      const y = F0 + f * H + [.08, .5, 2.42][r], l = 4 + a.rnd() * 9, s = a.rnd() * Math.max(.1, e.len - l), hex = [YELLOW, ORANGE, RED, 0xc98a34][Math.floor(a.rnd() * 4)];
      flat(a, e, s, Math.min(e.len, s + l), y, y + .38, .03, hex);
    }
    for (let f = 0; f < FLOORS; f++) for (const y of [.5, 1.3, 2.1]) flat(a, e, 0, e.len, F0 + f * H + y, F0 + f * H + y + .03, .015, 0x3f4144, 0, a.d);
    if (F0 > T0 + 4) { shopfront(a, e, { low: T0 - 4, top: F0, o: -.3, wall: 0x8f9294, head: Math.max(.6, F0 - T0 - 4.6) }); }
  });
  parapet(a.b, a.ring(TOWER), a.up(TOP - 4), 1.3, 0x424448, ROOF);
  prism(a, box(0, 6, 17, 23), TOP - 4, TOP + .4, 0x6a6c70);
  // Podium: shops under a long dark band.
  a.slab(BASE, DECK, ROOF); a.slab(YARD, DECK - .02, 0xaeb1a6); a.floor(BASE, DECK); a.floor(YARD, DECK);
  a.walls(BASE, (e, i) => {
    const m = e.p(e.len / 2, 0), low = Math.min(...[0, .5, 1].map(t => { const p = e.p(e.len * t, 0); return a.ground(p[0] + a.X, p[2] + a.Z); })) - 1;
    if (i !== 0) return flat(a, e, 0, e.len, low, DECK + 1, 0, 0x44474a);
    shopfront(a, e, { low, top: DECK - 3.6, o: -1.6, bay: 3.4, lit: .7, head: .4 });
    fin(a.b, e, 0, e.len, a.up(DECK - 3.6), a.up(DECK + 1), -1.6, 0, 0x4b4e52);
    a.lip(e, DECK, DECK + 1, -1.6, 0);
    for (let s = .3; s < e.len; s += 10) fin(a.b, e, s, s + .6, a.up(low), a.up(DECK - 3.6), -1.6, -.1, 0x44474a);
    for (let y = DECK - 3; y < DECK + .8; y += .42) flat(a, e, 0, e.len, y, y + .05, .015, 0x4a4d50, 0, a.d);
    for (let s = 6; s < e.len - 6; s += 13) flat(a, e, s, s + 7, DECK - 2.6, DECK - 1.2, .02, 0x37464e, GLASS);
  });
  a.walls(YARD, (e, i) => { if (i) flat(a, e, 0, e.len, 84, DECK, 0, 0x8a8c89); });
  for (const t of [.05, .28, .52, .76]) planter(a, along(w(15, 7), w(83, 7), t), along(w(15, 7), w(83, 7), t + .2), DECK, { w: 1.6 });
  planter(a, w(17, 24), w(17, 44), DECK, { w: 3 });

  a.mass(MAIN, DECK - 1, TOP + 1.2, 0xa9aaa8, { wall: 2 }); a.mass(TOWER, 80, TOP - 2.7, 0x6d6560); a.mass(BASE, 76, DECK, 0x4b4e52); a.mass(YARD, 80, DECK, 0x8a8c89, { box: false });
  return { h: TOP + 1.2 - 84 };
}

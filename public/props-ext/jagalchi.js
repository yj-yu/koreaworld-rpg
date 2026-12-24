// Jagalchi market street and BIFF square, Busan (자갈치시장, 비프광장): what stands on the street in front of the shops.
//   Jagalchi: fish tables with crushed ice under parasols, red rubber basins with live fish and shells, racks with drying fish, stacks of
//   white fish boxes, on both sides of the harbour road wherever no house, crossing or road is in the way.
//   BIFF square: food carts with striped awnings, bronze hand plates in the paving, strings of bulbs, a frame with the letters of the square.
//   Streets: OpenStreetMap (ODbL). Estimates: every stall, its goods and place, the carts, the plates and the frame. No shop names.
import { rnd, walk } from './site-kit.js';

const QUAY = [[181349, 273974], [181255, 273982.5], [181138, 273995.5], [181039, 274024], [180945, 274050.5], [180811, 274088.5], [180750, 274107]];
const BIFF = [[180880, 273789.5], [180974, 273783], [180996, 273777.5], [181059, 273777], [181122, 273784], [181199, 273802], [181250, 273820]];
const CROSS = [[181255, 273982], [181133, 273998], [181040, 274023], [180943, 274050], [180810, 274088], [180749, 274107]];
const RUB = 0x9c3f33, RUB2 = 0x7f3128, ICE = 0xe4edf0, WATER = 0x5f7f86, STY = 0xf1f1ec, STEEL = 0xb9bec1, WOOD = 0x8a6a48;
const FISH = [0xaab4ba, 0x7f93a3, 0xc9ced0, 0xb8685a, 0x8d8a78, 0xc4a86a], PARA = [0xc9453a, 0x2f66a8, 0x2f8a5a, 0xe0a52e, 0xe8e4d8, 0x7a4f9a];

const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const KEYS = ['361,547', '361,548', '362,547', '362,548', '360,548'];
const homes = sr => KEYS.flatMap(k => [...(sr?.collider?.byChunk?.get?.(k) || [])]).filter(b => b.pts?.length > 5 && !b.ledge);

// one fish lying flat, nose to -z, length l
function fishy(K, x, y, z, l, col, turn = 0) { const c = Math.cos(turn), s = Math.sin(turn), q = (u, v, h) => [x + u * c + v * s, y + h, z - u * s + v * c], w = l * .15; K.quad(q(0, -l / 2, 0), q(-w, -l * .1, 0), q(0, l * .3, .02), q(0, -l * .1, .05), col); K.quad(q(0, -l / 2, 0), q(0, -l * .1, .05), q(0, l * .3, .02), q(w, -l * .1, 0), col); K.tri(q(0, l * .26, .02), q(-w * .8, l / 2, .01), q(w * .8, l / 2, .01), col, 0, [0, 1, 0]); }
function parasol(K, x, z, h, r, col, alt) {
  K.box(x, 0, z, .05, h, .05, STEEL, { skip: 'bt' });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, b = (i + 1) / 8 * 6.283; K.tri([x, h + .42, z], [x + Math.cos(b) * r, h, z + Math.sin(b) * r], [x + Math.cos(a) * r, h, z + Math.sin(a) * r], i & 1 ? alt : col); }
}
function basin(K, x, y, z, r, inner) { K.lathe(x, z, [[r * .78, y], [r, y + r * .55]], RUB, { n: 7 }); K.lathe(x, z, [[r * .9, y + r * .42], [0, y + r * .42]], inner, { n: 7 }); }
const bulb = (K, x, y, z) => K.box(x, y, z, .13, .16, .13, 0xffe2a4, { g: 1, skip: 't' });
// stalls face +z, 3 m wide
export function fishTable(K, v) {
  K.box(0, 0, 0, 2.5, .62, 1.0, STY); K.quad([-1.3, .72, .62], [1.3, .72, .62], [1.3, .95, -.55], [-1.3, .95, -.55], ICE); K.box(0, .6, .6, 2.6, .16, .05, STEEL);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) fishy(K, -1.0 + i * .5, .8 + r * .1, .3 - r * .52, .62, FISH[(Math.floor(v * 40) + (i >> 1) + r * 2) % 6], .2);
  parasol(K, -.2, -.65, 2.25, 1.55, PARA[Math.floor(v * 97) % 6], v < .5 ? 0xf0ece0 : PARA[Math.floor(v * 97) % 6]); bulb(K, .2, 1.95, -.2);
}
export function basins(K, v) {
  for (let i = 0; i < 4; i++) basin(K, i > 2 ? .35 : -.95 + i * .95, i > 2 ? .3 : 0, i > 2 ? -.55 : .3, .43, [WATER, 0x3c4a4c, 0xa88f7a, WATER, 0xc9b49a][(i + Math.floor(v * 9)) % 5]);
  K.box(.4, 0, -.6, 2.0, .3, .8, WOOD); K.box(-1.0, 0, -.75, .5, .34, .5, 0x3f6fb0); fishy(K, -.1, .5, -.5, .5, FISH[1], .8); fishy(K, .9, .5, -.5, .5, FISH[0], -.5);
  parasol(K, .1, -1.0, 2.3, 1.5, PARA[Math.floor(v * 61) % 6], PARA[Math.floor(v * 61) % 6]); bulb(K, -.3, 1.95, -.5);
}
export function rack(K, v) {
  for (const x of [-1.1, 1.1]) K.box(x, 0, 0, .06, 1.75, .06, STEEL, { skip: 'bt' });
  for (const y of [1.7, 1.12]) { K.box(0, y, 0, 2.3, .04, .04, STEEL, { skip: '' }); for (let i = 0; i < 8; i++) { const x = -.95 + i * .27, l = .4 + .06 * (i % 3), c = [0xb9a684, 0xa8916b, 0xc8b592][(i + (y > 1.5)) % 3]; K.quad([x - .02, y, .03], [x - .085, y - l * .45, .05], [x, y - l, .03], [x + .085, y - l * .45, .05], c); } }
  for (let i = 0; i < 3; i++) K.box(-.7 + i * .7, 0, .45, .62, .22 + .22 * (rnd(i, v * 50) > .5), .42, STY);
}
export function cart(K, v) {
  const c = [0xc8463a, 0x2f7f63, 0xe0a030, 0x33639a, 0xb84f7e][Math.floor(v * 53) % 5];
  K.box(0, .28, 0, 2.2, .62, 1.05, c); K.box(0, .9, 0, 2.3, .07, 1.15, STEEL, { skip: '' }); for (const x of [-.8, .8]) K.cyl(x, 0, .3, .2, .12, 0x2b2b2b, { n: 5, cap: false });
  K.cyl(-.45, .97, .05, .42, .05, 0x3a3835, { n: 8 }); for (let i = 0; i < 4; i++) K.box(-.45 + Math.cos(i * 1.57) * .22, 1.02, .05 + Math.sin(i * 1.57) * .22, .17, .04, .17, 0xc98f45, { top: .8, skip: 'bnew' });
  K.box(.55, .97, -.1, .8, .26, .5, 0xd6e2e4); for (let i = 0; i < 2; i++) K.box(.36 + i * .36, 1.23, -.1, .22, .14, .32, [0xd9b36a, 0xb5452f][i]);
  for (const x of [-1.08, 1.08]) for (const z of [-.5, .5]) K.box(x, .95, z, .045, 1.25, .045, STEEL, { skip: 'bt' });
  for (let i = 0; i < 6; i++) { const a = -1.3 + i * .4333, b = a + .4333, k = i & 1 ? 0xf2ede2 : c; K.quad([a, 2.14, .95], [b, 2.14, .95], [b, 2.5, -.6], [a, 2.5, -.6], k); K.quad([a, 1.94, .96], [b, 1.94, .96], [b, 2.14, .95], [a, 2.14, .95], k); }
  for (let i = 0; i < 2; i++) bulb(K, -.6 + i * 1.2, 1.98, .45);
}
const GLYPH = { B: [[0, 0, .24, 1.4], [0, 0, .85, .24], [0, .58, .8, .24], [0, 1.16, .85, .24], [.66, .1, .24, .56], [.66, .74, .24, .56]], I: [[.3, 0, .26, 1.4]], F: [[0, 0, .24, 1.4], [0, .62, .7, .24], [0, 1.16, .88, .24]] };
function frame(K, w) {
  for (const s of [-1, 1]) K.box(s * w / 2, -.5, 0, .42, 5.6, .42, 0x4b5157); K.box(0, 4.6, 0, w + .4, .5, .5, 0x4b5157, { skip: '' }); K.box(-.15, 5.1, 0, 5.2, 1.62, .16, 0x23303c);
  for (const s of [0, Math.PI]) K.at(0, 5.1, 0, s, () => { [...'BIFF'].forEach((ch, i) => { for (const [x, y, a, b] of GLYPH[ch]) K.box(-2.3 + i * 1.15 + x + a / 2, y, .13, a, b, .24, 0xe2b03c, { g: .8, skip: 'n' }); }); });
}

export const site = {
  id: 'jagalchi', x: 181030, z: 273920, show: 620, near: 330,
  probes: [[181349, 273974], [181138, 273995], [180945, 274051], [180811, 274089], [180974, 273783], [181199, 273802]],
  sign: ({ streamer }) => KEYS.reduce((n, k) => n + (streamer.collider?.byChunk?.get?.(k)?.length || 0), 0),
  ready: ({ streamer }) => KEYS.slice(0, 4).every(k => streamer.collider?.byChunk?.get?.(k)?.length),
  *build(K, { ground, streamer }) {
    const H = homes(streamer), hit = (x, z) => H.some(b => (b.x0 === undefined || x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1) && inside(b.pts, x, z));
    // room for a stall w wide and d deep at (x, z), along (ux, uz)
    const free = (x, z, ux, uz, w, d) => { for (const a of [-w / 2, 0, w / 2]) for (const b of [-d / 2, d / 2]) if (hit(x + ux * a - uz * b, z + uz * a + ux * b)) return false; return true; };
    let n = 0; const count = {}; this.count = count;
    const put = (x, z, ux, uz, side, kind, f, v, w, d) => { const y = ground(x, z), tilt = Math.abs(ground(x + ux * 1.4, z + uz * 1.4) - ground(x - ux * 1.4, z - uz * 1.4)); if (tilt > .9) return; K.at(x, y - .04, z, Math.atan2(uz * side, -ux * side), () => { f(K, v); K.block(0, -.1, w, d, 1.2); }); count[kind] = (count[kind] || 0) + 1; n++; };
    yield; for (const side of [-1, 1]) { K.near(() => {
      for (const [x, z, ux, uz, s] of walk(QUAY, 4.6)) {
        if (K.tris > 14500) break; const v = rnd(x, z + side), o = 6.3, px = x - uz * o * side, pz = z + ux * o * side; if (v < .3 || CROSS.some(([a, b]) => Math.hypot(a - px, b - pz) < 11) || !free(px, pz, ux, uz, 3, 2.4)) continue;
        const k = v < .62 ? 0 : v < .86 ? 1 : 2; put(px, pz, ux, uz, side, ['table', 'basins', 'rack'][k], [fishTable, basins, rack][k], rnd(s, side), 2.6, 1.5);
      }
    }); yield; }
    K.near(() => {
      // BIFF square: carts back to back with the shop fronts, open to the middle
      for (const side of [-1, 1]) for (const [x, z, ux, uz, s] of walk(BIFF, 9.6)) for (const o of [5.2, 4.2, 3.3]) { if (K.tris > 17500) break; const px = x - uz * o * side, pz = z + ux * o * side; if (rnd(s, side) < .2 || [[180977, 273779], [181122, 273784], [181203, 273797]].some(([a, b]) => Math.hypot(a - px, b - pz) < 6)) break; if (!free(px, pz, ux, uz, 2.8, 2.2)) continue; put(px, pz, ux, uz, side, 'cart', cart, rnd(s * 3, side), 2.3, 1.2); break; }
    });
    yield; K.near(() => {
      // bronze plates with hand prints down the middle
      for (const [x, z, ux, uz, s] of walk(BIFF, 2.6)) { const o = rnd(s, 7) - .5, px = x - uz * o, pz = z + ux * o, q = (a, b) => { const X = px + ux * a - uz * b, Z = pz + uz * a + ux * b; return [X, ground(X, Z) + .045, Z]; }; K.quad(q(-.22, .22), q(.22, .22), q(.22, -.22), q(-.22, -.22), 0x7a6748); }
      // bulbs over the square
      for (const [x, z, ux, uz, s] of walk(BIFF, 19)) { if (!free(x, z, ux, uz, 2, 9)) continue; const a = [x + uz * 4.6, 0, z - ux * 4.6], b = [x - uz * 4.6, 0, z + ux * 4.6], y = ground(x, z) + 4.9; for (const p of [a, b]) K.box(p[0], ground(p[0], p[2]) - .2, p[2], .09, y - ground(p[0], p[2]) + .3, .09, 0x4b5157, { skip: 'bt' }); const q = t => [a[0] + (b[0] - a[0]) * t, y - Math.sin(Math.PI * t) * .5, a[2] + (b[2] - a[2]) * t]; K.tube([0, .25, .5, .75, 1].map(q), .015, 0x333333, { n: 3 }); for (let i = 1; i < 7; i++) { const p = q(i / 7); bulb(K, p[0], p[1] - .2, p[2]); } }
    });
    { const x = 180893, z = 273788.6; K.at(x, ground(x, z), z, Math.PI / 2 + .07, () => frame(K, 11)); }
  },
};

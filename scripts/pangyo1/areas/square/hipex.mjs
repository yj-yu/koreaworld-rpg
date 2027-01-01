// Samhwan Hipex, 230 and 240 Pangyoyeok-ro: two blocks of 93 by 37 m, 10 storeys and 43 m, block A with a low rounded annex
// of 3 storeys (OpenStreetMap, ODbL). Block A follows a photograph from the crossing at its north-west corner: a plain pale
// panel at the corner, a glass wall that runs back from it, a glass box hung in front of the south end, light panes
// scattered over the blue ones, and a pale band over the shops. The white roofs with their slanting west edge and sunk
// cooling units follow aerial pictures of both blocks. Estimates: storey heights, bays, the south and east walls,
// entrances, and all walls of block B, which take the parts of block A in mirror image.
import { offset, groundSpan, roundCorner, fin, GLASS } from '../../site.mjs';
import { planter, prism } from '../../../lib/district/facades.mjs';
import { roof } from '../../../lib/district/offices.mjs';
import { sheet, entrance, shopfront } from './walls.mjs';

// Corners in the order north-west, south-west, south-east, north-east: wall 0 faces Pangyoyeok-ro.
const A = [[11644, 18217.6], [11644.3, 18254.8], [11737.3, 18254.1], [11737.1, 18217.1]], B = [[11643.7, 18320.8], [11643.9, 18358.4], [11737.2, 18358], [11737.1, 18320.3]];
const LOW = [[11706.6, 18254.3], [11706.7, 18268.3], [11709.6, 18271.1], [11728.2, 18271], [11731.1, 18268.3], [11731, 18254.1]];
const H = 4.1, SHOP = 5.4, BAND = 5, FLOORS = 8, STONE = 0xb4b7b5, WHITE = 0xe4e3dd, PANEL = 10;
const TONES = [0x4f7894, 0x4a718c, 0x567f9a];
const box = (x0, z0, x1, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];

/** Light panes scattered over a glass wall, a third of a bay wide (which ones is a guess, the same on every run). */
function glints(a, e, { s0 = 0, s1 = e.len, y0, floors, share = .24 }) {
  const n = Math.round((s1 - s0) / 1.5), w = (s1 - s0) / n;
  for (let c = 0; c < n; c++) for (let f = 0; f < floors; f++) if (a.rnd() < share) e.quad(a.b, s0 + c * w + .06, s0 + (c + 1) * w - .06, a.up(y0 + f * H) + .1, a.up(y0 + (f + 1) * H) - .1, .05, 0x93abba, GLASS);
}
/** Stretch of a wall measured from its west or north end, whichever way the wall runs. */
const from = (a, e, s0, s1) => { const p = e.p(0, 0), q = e.p(e.len, 0); return p[0] + p[2] < q[0] + q[2] ? { s0, s1 } : { s0: e.len - s1, s1: e.len - s0 }; };

/** Shops, the pale band and the storeys above. `up` is the outline of the storeys, `corner` the end of wall 0 with the panel. */
function tower(a, ring, up, corner) {
  const [lo, hi] = groundSpan(ring), y0 = hi + .15 + SHOP, y1 = y0 + BAND, top = y1 + FLOORS * H, inner = offset(ring, -1.4);
  a.walls(inner, e => shopfront(a, e, { low: lo - 2, top: y0, bay: 4.1, lit: .5, glow: 0x6d6a60 }));
  a.slab(ring, y0, 0xa9adae, { down: true });
  a.walls(offset(ring, -.3), e => { const n = Math.round(e.len / 8.2); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .8, c * e.len / n); a.post(e, s, .8, lo - 2, y0, STONE); } });
  a.walls(ring, (e, i) => {
    if (i) { sheet(a, e, { y0, floors: 1, h: BAND, tones: [0x35505f, 0x3a5767], lit: .3 }); fin(a.b, e, 0, e.len, a.up(y0), a.up(y0) + 1.1, 0, .35, STONE); return; }
    e.quad(a.b, 0, e.len, a.up(y0), a.up(y1) + .9, 0, STONE); for (let k = 1; k < 5; k++) e.quad(a.d, 0, e.len, a.up(y0) + k, a.up(y0) + k + .04, .02, 0x969a99);
    const w = from(a, e, ...(corner ? [2, 11] : [e.len - 11, e.len - 2])); e.quad(a.b, w.s0, w.s1, a.up(y1) - 1.9, a.up(y1) - .5, .03, 0x2f3d46, GLASS);
  });
  a.slab(ring, y1, 0xa8a69e);
  a.walls(up, (e, i) => {
    const spec = { y0: y1, floors: FLOORS, h: H, tones: TONES };
    if (i) {
      sheet(a, e, spec); if (i === 2) return;
      glints(a, e, { ...from(a, e, 0, 30), y0: y1 + H, floors: FLOORS - 1 });
      const s = from(a, e, 30, e.len - 1); e.quad(a.b, s.s0, s.s1, a.up(top) - 2.3, a.up(top) - .1, .18, 0x2b353c); // the open strip under the roof
      return;
    }
    const wall = corner ? [e.len - PANEL, e.len] : [0, PANEL], glass = corner ? [0, e.len - PANEL] : [PANEL, e.len], p = from(a, e, ...wall), g = from(a, e, ...glass);
    fin(a.b, e, p.s0, p.s1, a.up(y1), a.up(top), 0, .3, STONE);
    for (let s = p.s0 + 1; s < p.s1; s++) e.quad(a.d, s - .02, s + .02, a.up(y1), a.up(top), .32, 0x969a99);
    sheet(a, e, { ...spec, ...g, floors: FLOORS - 1 }); e.quad(a.b, g.s0, g.s1, a.up(top - H), a.up(top), 0, 0x2b353c);
  });
  // The glass box at the other end of the street front, on columns over the band and one storey short of the roof.
  const z = corner ? ring[0][1] - .4 : ring[1][1] - 12.4, hung = box(ring[0][0] - .5, z, ring[0][0] + 13, z + 12.8), b0 = y1 + 3, b1 = top - .8 * H, fl = Math.round((b1 - b0) / H);
  a.walls(hung, (e, i) => { sheet(a, e, { y0: b0, floors: fl, h: (b1 - b0) / fl, tones: TONES }); if (i === 0) glints(a, e, { y0: b0, floors: fl - 1, share: .4 }); });
  a.slab(hung, b0, 0x9a9f9f, { down: true }); a.slab(hung, b1, 0x8f9493);
  for (const s of [.6, 12]) prism(a, box(hung[0][0] + .6, z + s, hung[0][0] + 1.4, z + s + .8), y1, b0, STONE);
  a.mass(inner, lo - 2, y0, 0x7d868a); a.mass(ring, y0, y1, STONE); a.mass(up, y1, top + .7, 0x54809f, { open: true }); a.mass(hung, b0, b1, 0x6c93ad, { open: true });
  return { lo, top, y1 };
}
/** White roof that stands a little over the walls, with cooling units sunk into it. `units` = x0, z0, x1, z1. */
function lid(a, up, top, units) {
  roof(a, offset(up, .6), top, { hex: WHITE, h: .7, floor: 0xd9d7ce, core: null }); a.slab(offset(up, .6), top, 0xc9c9c4, { down: true });
  const [x0, z0, x1, z1] = units, n = 5; a.slab(box(...units), top + .06, 0x3b4246);
  for (let c = 0; c < n; c++) for (const s of [.08, .56]) { const w = (x1 - x0) / n, d = z1 - z0; prism(a, box(x0 + c * w + .4, z0 + s * d, x0 + (c + 1) * w - .4, z0 + (s + .36) * d), top, top + 1.6, 0x9ba2a5, { roof: 0x59636a }); }
}
const front = (a, ring, i) => {
  const p = ring[i], q = ring[(i + 1) % 4]; entrance(a, ring, i, .5, { y: a.ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), w: 10 });
};
export const a = {
  lot: [[11639.5, 18213], [11639.8, 18259.3], [11702, 18259], [11702, 18275.5], [11735.6, 18275.5], [11735.6, 18258.8], [11741.8, 18258.6], [11741.6, 18212.6]],
  build(k) {
    const up = [A[0], [11651, 18254.6], A[2], A[3]], { lo, top } = tower(k, A, up, false); front(k, A, 0); front(k, A, 3);
    lid(k, up, top, [11711, 18237.6, 11734, 18249]);
    // The annex: two storeys of ribbon glass over shops, on the slope to the south.
    let ring = LOW; const base = groundSpan(ring)[0], y1 = k.ground(11719, 18256) + 12.6;
    ring = roundCorner(roundCorner(ring, 4, 3, 3), 1, 3, 3);
    k.walls(ring, e => { if (e.len < 3) return e.quad(k.b, 0, e.len, k.up(base - 2), k.up(y1), 0, STONE); shopfront(k, e, { low: base - 2, top: y1 - 8, bay: 3.4, lit: .6 }); sheet(k, e, { y0: y1 - 8, floors: 2, h: 4, bay: 3.4, tones: [0x5b7f93, 0x55788c] }); });
    roof(k, ring, y1, { hex: STONE, h: 1, core: null, green: offset(ring, -2.5) }); k.mass(LOW, base - 2, y1 + 1, 0x7b919e);
    return { h: top + .7 - lo };
  },
};
export const b = {
  lot: offset(B, 4.5),
  build(k) {
    const up = [[11656, 18320.7], B[1], B[2], B[3]], { lo, top } = tower(k, B, up, true); front(k, B, 0); front(k, B, 3);
    lid(k, up, top, [11712, 18323.4, 11733.6, 18333.9]);
    for (const x of [11664, 11682, 11704]) planter(k, [x, 18316.6], [x + 11, 18316.6], Math.max(k.ground(x, 18316.6), k.ground(x + 11, 18316.6)) + .02);
    return { h: top + .7 - lo };
  },
};

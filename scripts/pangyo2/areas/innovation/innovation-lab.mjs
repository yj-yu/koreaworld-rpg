// Pangyo Innovation Lab, 7 Geumto-ro 80beon-gil: office tower of 14 storeys and a block of public housing over 3 basements, 57,668 m2.
// Plan: mapped outlines (OpenStreetMap contributors, Overture Maps, ODbL) and the official layout map. The white grid framed by a glass crown,
// the low glass corner with a roof garden, the car entrance and the metal end walls of the housing follow published renderings (looked at, not
// copied), so the finished building may differ. The storeys of the housing block, storey heights, rear walls and levels are estimated.
import { offset, groundSpan, parapet, fin, GLASS } from '../../site.mjs';
import { lattice, finned, shopfront, deck, planter, solar, plant, rail, columns } from '../../facades.mjs';

const G = 69.6, P2 = G + 9.4, H = 4.1, TOP = P2 + 12 * H, CROWN = TOP - 3 * H, F = 3.1, BASE = G + 8.6, HOME = BASE + 11 * F;
const WHITE = 0xe3e4e1, GREY = 0x80868a, METAL = 0xb4bbbe, GOLD = 0xa89a5a, STONE = 0x8d8a84;
const T = [[9441, 17786.6], [9505.1, 17781.4], [9507.3, 17808.2], [9443, 17813.6]];
const LOW = [[9488, 17809.8], [9507.3, 17808.2], [9508.9, 17829], [9496.7, 17830], [9496.1, 17839.7], [9491, 17842.9]];
const LINK = [[9443, 17813.6], [9460, 17812.2], [9460.8, 17821.7], [9444, 17824.4]];
const D = [[9450, 17822.5], [9471, 17820.9], [9472.4, 17837.1], [9483.9, 17838.8], [9508.5, 17853.2], [9496.8, 17873.2], [9446.1, 17843.5], [9450.9, 17835.3]];
export const lot = [[9436.9, 17786], [9462, 17783.8], [9506.5, 17780], [9510.5, 17829], [9511, 17853], [9497.5, 17876], [9443.5, 17845], [9435.5, 17799.5]];

export function build(a) {
  const low = r => groundSpan(r)[0] - 2.5;
  // Tower.
  a.walls(T, (e, i) => {
    const n = e.len, glassy = [0, 9, 0, 0][i], s1 = i === 2 ? n : n - glassy, s0 = i === 2 ? 10 : 0;
    shopfront(a, e, { low: low(T), top: P2, o: -.3, bay: 3.2, wall: WHITE, lit: .5, head: .8 });
    fin(a.b, e, 0, n, a.up(G + 4.6), a.up(G + 5.1), -.3, 0, STONE);
    lattice(a, e, { s0, s1, y0: P2, floors: 9, h: H, bay: 2.25, post: .75, band: .95, wall: WHITE, glass: 0x466177, lit: .13 });
    finned(a, e, { y0: CROWN, floors: 3, h: H, bay: 1.8, band: .35, proud: .3, wall: 0x9db3bc, glass: 0x4d7082, fins: false });
    if (s0 || s1 < n) { // glass runs down the street end and frames the grid
      const [p, q] = s0 ? [0, s0] : [s1, n];
      finned(a, e, { s0: p, s1: q, y0: P2, floors: 9, h: H, bay: 1.8, band: .35, proud: .3, wall: 0x9db3bc, glass: 0x4d7082, fins: false });
      fin(a.b, e, s0 || s1 - .3, (s0 || s1 - .3) + .3, a.up(P2), a.up(CROWN), 0, .55, GOLD);
    }
    fin(a.b, e, s0, s1, a.up(CROWN) - .3, a.up(CROWN) + .1, 0, .55, GOLD);
  });
  parapet(a.b, a.ring(offset(T, .3)), a.up(TOP), 1.3, 0x8a9499, 0x9a9994);
  { const c = [9476, 17797], [u, v] = a.at(c); plant(a.L, u, v, a.up(TOP), 15, 9, 4.2, 0xa9aeb0); }
  for (const [p, q] of [[[9446, 17791], [9462, 17789.7]], [[9446, 17808], [9466, 17806.4]], [[9488, 17786.5], [9501, 17785.4]], [[9489, 17804], [9502, 17803]]]) planter(a, p, q, TOP + .1, { w: 2.4 });

  // Low block at the street: glass corner, white storey above the car entrance, garden on the roof.
  const L2 = G + 12.8;
  a.walls(LOW, (e, i) => {
    if (i === 0) return;
    const street = i === 1, s1 = street ? 12 : e.len;
    if (street) {
      shopfront(a, e, { s1, low: low(LOW), top: G + 8.4, bay: 2.6, wall: WHITE, lit: .7 });
      e.quad(a.b, 0, s1, a.up(G + 8.4), a.up(L2), .9, WHITE); e.quad(a.b, 0, 0.01, a.up(G + 8.4), a.up(L2), .9, WHITE);
      lattice(a, { ...e, quad: (b, p, q, y, t, o, ...r) => e.quad(b, p, q, y, t, o + 1.3, ...r), p: (s, y, o = 0) => e.p(s, y, o + 1.3) }, { s1, y0: G + 8.4, floors: 1, h: 4.4, bay: 2, post: .8, band: 1, wall: WHITE });
      for (const [p, q] of [[1.2, 2.4], [9.4, 10.6]]) fin(a.b, e, p, q, a.up(low(LOW)), a.up(G + 5.2), 0, 1.4, STONE);
      fin(a.b, e, 1.2, 10.6, a.up(G + 4), a.up(G + 5.4), 0, 1.45, STONE); e.quad(a.b, 2.4, 9.4, a.up(low(LOW)), a.up(G + 4), .06, 0x2c3236);
      finned(a, e, { s0: s1, y0: G - 1.6, floors: 3, h: (L2 - G + 1.6) / 3, bay: 2.2, band: .16, proud: .05, wall: 0xaebcc2, glass: 0x5c7a86, fins: false, lit: .45 });
    } else finned(a, e, { y0: G - 1.6, floors: 3, h: (L2 - G + 1.6) / 3, bay: 2.2, band: .16, proud: .05, wall: 0xaebcc2, glass: 0x5c7a86, fins: false, lit: .4 });
  });
  a.slab(LOW, L2, 0xb3ada1);
  for (const [p, q] of [[[9492, 17814], [9505, 17813]], [[9492.5, 17822], [9492.8, 17837]], [[9500, 17826.5], [9506.5, 17826]]]) planter(a, p, q, L2 + .02, { w: 1.7 });
  a.walls(LOW, (e, i) => { if (i) { e.quad(a.b, 0, e.len, a.up(L2), a.up(L2) + .15, 0, WHITE); rail(a, [e.p(.1, a.up(L2), -.15), e.p(e.len - .1, a.up(L2), -.15)]); } });

  // Five storeys between tower and housing.
  const K = G + 21.5;
  a.walls(LINK, (e, i) => { if (i % 2) finned(a, e, { y0: low(LINK), floors: 6, h: (K - low(LINK)) / 6, bay: 2, band: .8, wall: 0x8b7a6c, glass: 0x4b5f6a, proud: .05, fins: false }); });
  a.slab(LINK, K, 0xa09b90);

  // Housing: dark two storey base, white frames with coloured louvres, metal panels at the street end.
  a.walls(D, (e, i) => {
    const n = e.len;
    shopfront(a, e, { low: low(D), top: BASE, o: -.5, bay: 3.6, head: 1.4, wall: GREY, frame: 0x55595b, lit: .55 });
    fin(a.b, e, 0, n, a.up(G + 4), a.up(G + 4.8), -.5, 0, GREY);
    if (i === 4) { // street end: metal on both sides of a glass slot
      const p = n * .4, q = n * .6;
      for (const [s, t] of [[0, p], [q, n]]) {
        fin(a.b, e, s, t, a.up(BASE) - .4, a.up(HOME) + .9, 0, .6, METAL);
        for (let k = 1; k < 5; k++) e.quad(a.b, s + (t - s) * k / 5 - .05, s + (t - s) * k / 5 + .05, a.up(BASE), a.up(HOME) + .6, .62, 0x8d9598);
      }
      for (let f = 0; f < 11; f++) e.quad(a.b, n - 2.6, n - 1.4, a.up(BASE) + f * F + .9, a.up(BASE) + f * F + 2.3, .64, 0x3b4c58, GLASS);
      finned(a, e, { s0: p, s1: q, y0: BASE, floors: 11, h: F, bay: 1.6, band: .5, proud: .04, wall: 0x6d7a80, glass: 0x46606e, fins: false, lit: .3 });
      return;
    }
    lattice(a, e, { y0: BASE, floors: 11, h: F, bay: 3.3, post: .7, band: .55, wall: 0xdfe0dc, glass: 0x415564, lit: .24, glow: 0x7d7663 });
    const c = Math.max(1, Math.round(n / 3.3)), w = n / c;
    for (let f = 0; f < 11; f++) for (let k = 0; k < c; k++) if ((f + k * 2) % 5 < 2) e.quad(a.b, k * w + .35, (k + 1) * w - .35, a.up(BASE) + f * F + .28, a.up(BASE) + f * F + 1.05, -.2, (f + k) % 3 ? 0x9ba36a : 0xb9a45c);
  });
  parapet(a.b, a.ring(D), a.up(HOME), 1.2, 0xc9ccca, 0x9a9994);
  solar(a, [9474, 17848], [9494, 17859.8], HOME, { rows: 2 }); { const [u, v] = a.at([9460, 17832]); plant(a.L, u, v, a.up(HOME), 9, 7, 3.4); }

  // Yard between the two, open to the street on the low side.
  const yard = [[9460, 17812.2], [9488, 17809.8], [9491, 17842.9], [9483.9, 17838.8], [9472.4, 17837.1], [9471, 17820.9], [9460.8, 17821.7]], Y = G - .1;
  deck(a, yard, Y, { skip: [0, 1, 2, 3, 4, 5, 6], floor: 0xb1aba0 });
  planter(a, [9474, 17815], [9484, 17814.2], Y, { w: 2.2 }); planter(a, [9478, 17821], [9480, 17833], Y, { w: 2.2 });
  const way = [[9491, 17842.9], [9496.1, 17839.7], [9496.7, 17830], [9508.9, 17829], [9510, 17851], [9508.5, 17853.2]];
  a.slab(way, Y, 0xb6b0a5); a.floor(way, Y); planter(a, [9500, 17838.5], [9507, 17842.5], Y, { w: 2 }); planter(a, [9500, 17833], [9507, 17832.4], Y, { w: 1.6 });
  columns(a, [[9502.5, 17812.4]], G, G + 8.4, .4, STONE);

  const S = 0xaab6bd, top = TOP + 1.3;
  a.mass(T, low(T) - 2, top, S); a.mass(LINK, low(LINK), K, 0x7c7066);
  a.mass(LOW.slice(0, 4), low(LOW), L2, 0x8fa3ac); a.mass([LOW[0], LOW[3], LOW[4], LOW[5]], low(LOW), L2, 0x8fa3ac, { box: false });
  a.mass([D[0], D[1], D[2], D[7]], low(D), HOME + 1.2, 0xb9bcb8); a.mass([D[7], [9483.9, 17838.8], [9508.5, 17853.2], [9496.8, 17873.2], [9446.1, 17843.5]], low(D), HOME + 1.2, 0xb9bcb8);
  a.mass([yard[0], yard[1], yard[2], [9480, 17838.3]], 66, Y, 0xb1aba0, { box: false }); a.mass([way[0], way[1], way[4], way[5]], 66, Y, 0xb6b0a5, { box: false }); a.mass([way[1], way[2], way[3], way[4]], 66, Y, 0xb6b0a5, { box: false });
  return { h: top - G };
}

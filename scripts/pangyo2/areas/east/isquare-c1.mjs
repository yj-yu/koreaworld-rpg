// I-Square C1, 18 Changeop-ro: a three storey mall under two bars of seven storeys, studio flats to the north west and a hotel to the south east.
// Plan: published site plan laid over the mapped outline. Facades follow the published photographs (looked at, not copied).
// The hill side and the court side of the bars follow the elevation drawings only. Storey heights and levels are estimated.
import { roofSurface, offset, along, parapet, fin, tube, GLASS } from '../../site.mjs';
import { finned, columns, planter, plant, prism } from '../../facades.mjs';
import { W, R, planOf, climb, shops, folded, F1, F2, F3, F4, STONE, DARK, WHITE, PAVE } from './kit.mjs';

const H = 3.75, TOP = F4 + 7 * H, BASE = 0x8f9294, RED = 0x7d3029;
const MALL = [[1025, 72], [1338, 438], [1335, 610], [1058, 866], [905, 680], [800, 640], [797, 688], [688, 688], [655, 650], [603, 645], [592, 510], [600, 450], [825, 250]];
const FLATS = [[1035, 82], [1215, 275], [1128, 360], [1040, 245], [885, 345], [800, 440], [797, 688], [688, 688], [688, 560], [645, 515], [592, 455], [625, 425], [860, 235]];
const HOTEL = [[905, 680], [985, 600], [1080, 705], [1245, 550], [1245, 512], [1338, 515], [1335, 610], [1058, 866]];
export const lot = R([[1025, 55], [1356, 430], [1356, 620], [1080, 880], [905, 735], [690, 715], [590, 660], [540, 470], [610, 420], [820, 230]]);

export function build(a) {
  const mall = R(MALL), flats = R(FLATS), hotel = R(HOTEL);
  // The corner under the hotel stands on two storey columns, with the shops set back.
  const low = R([[1025, 72], [1338, 438], [1335, 610], [1080, 838], [1030, 790], [900, 640], [800, 640], [797, 688], [688, 688], [655, 650], [603, 645], [592, 510], [600, 450], [825, 250]]);
  a.walls(low, e => {
    const { v, nu, nv } = planOf(a, e), hill = nv < -.3 || nu < -.9 && v < 640;
    if (hill) { e.quad(a.b, 0, e.len, a.up(F1 - 9), a.up(F3), 0, BASE); for (let s = 4; s < e.len; s += 8) e.quad(a.d, s, s + .06, a.up(F1), a.up(F3), .03, 0x6f7274); return; }
    shops(a, e, { low: F1, top: F2, bay: 3.2, lit: .7, wall: 0x6b6e70 }); shops(a, e, { low: F2, top: F3, bay: 3.2, lit: .5, wall: 0x6b6e70 });
    if (nu > .3 && nv > .3) for (let s = 0; s < e.len; s += 9) { fin(a.b, e, s, s + .9, a.up(F1), a.up(F3), 0, .5, STONE); fin(a.b, e, s + .9, Math.min(e.len, s + 9), a.up(F2) - 1.6, a.up(F2) - .2, 0, .9, WHITE); }
  });
  // Plinth down to the lower street on the east, with the lower lobby of the hotel.
  const plinth = offset(R([[1025, 72], [1338, 438], [1335, 610], [1058, 866], [905, 680], [1000, 560], [1000, 250]]), .5);
  a.walls(plinth, (e, i) => { if (i > 3) return; if (i === 2) shops(a, e, { low: 53, top: F1, bay: 4, lit: .35, wall: WHITE }); else e.quad(a.b, 0, e.len, a.up(52), a.up(F1), 0, 0xa5a7a6); });
  a.slab(R([[1335, 610], [1058, 866], [905, 680], [800, 640], [1000, 500]]), F1, PAVE);
  a.slab(offset(R([[905, 680], [1058, 866], [1335, 610], [1000, 560]]), .5), F3 - .1, 0x7d8082, { down: true });
  columns(a, R([[912, 684], [948, 727], [984, 770], [1020, 814], [1055, 856], [1085, 832]]), F1 - 7, F3, .55);

  // Third storey: tall white blades over glass, and the red framed box above the shops.
  a.walls(mall, e => {
    const { nu, nv, v } = planOf(a, e), hill = nv < -.3 || nu < -.9 && v < 640;
    if (hill) { finned(a, e, { y0: F3, floors: 1, h: F4 - F3, bay: 3, wall: BASE, dark: 0x707476, glass: 0x55626a, proud: .15 }); return; }
    e.quad(a.b, 0, e.len, a.up(F3), a.up(F4), 0, 0x3f5450, GLASS);
    for (const y of [F3, F4 - .5]) fin(a.b, e, 0, e.len, a.up(y), a.up(y) + .5, 0, .5, WHITE);
    a.lip(e, F4 - .5, F4, 0, .5);
    for (let s = 0; s < e.len; s += 1.3) fin(a.b, e, s, s + .16, a.up(F3 + .5), a.up(F4 - .5), 0, .4, WHITE);
    if (nu > .3 && nv > .3 && e.len > 40) { // red box
      const flip = planOf(a, { len: 0, p: e.p }).v > v, s0 = flip ? 2 : e.len - 33, s1 = flip ? 33 : e.len - 2, y0 = a.up(F3 - .6), y1 = a.up(F4 + .2), o = 2.2;
      e.quad(a.b, s0, s1, y0, y1, o - .5, 0x4a5a5c, GLASS); a.b.pushQuad(0, e.p(s0, y0, 0), e.p(s1, y0, 0), e.p(s1, y0, o), e.p(s0, y0, o), RED, [0, -1, 0]);
      for (const [k0, k1] of [[y0, y0 + .7], [y1 - .7, y1]]) fin(a.b, e, s0, s1, k0, k1, 0, o, RED);
      for (const s of [s0, s1 - .7]) fin(a.b, e, s, s + .7, y0, y1, 0, o, RED);
      for (let s = s0 + 1.7; s < s1 - 1; s += 1.1) fin(a.b, e, s, s + .12, y0 + .7, y1 - .7, o - .5, o - .2, 0xd8d8d4);
    }
  });

  // Mall roof with a garden and the skylight.
  a.cap(mall, F3, F4);
  parapet(a.b, a.ring(mall), a.up(F4), 1.1, WHITE, 0x9b9d9a);
  a.slab(R([[805, 445], [890, 350], [1040, 250], [1125, 362], [1235, 480], [1240, 545], [1082, 700], [985, 596], [905, 672], [805, 635]]), F4 + .06, 0x71805a);
  const sky = R([[850, 520], [965, 405], [1085, 402], [1190, 500], [1180, 533], [1055, 552], [985, 540], [930, 490], [862, 545]]);
  a.walls(sky, e => e.quad(a.b, 0, e.len, a.up(F4), a.up(F4 + 1.6), 0, 0x8d9698)); a.cap(sky, F4, F4 + 1.6); a.slab(sky, F4 + 1.6, 0x7f98a4, { bucket: GLASS });
  for (let i = 1; i < 9; i++) { const p = a.at(along(W(965, 408), W(1085, 405), i / 9)), q = a.at(along(W(985, 538), W(1178, 530), i / 9)); a.d.pushQuad(0, [p[0], a.up(F4 + 1.63), p[1]], [p[0] + .15, a.up(F4 + 1.63), p[1]], [q[0] + .15, a.up(F4 + 1.63), q[1]], [q[0], a.up(F4 + 1.63), q[1]], 0xe0e2e0, [0, 1, 0]); }

  // Bars: folded white window panels, dark stone ends.
  const bar = (ring, glassTop) => {
    a.walls(ring, e => {
      const { u, v, nu, nv } = planOf(a, e), end = nv > .9 && v > 680 && u < 800, corner = nu > .3 && nv > .3 && e.len > 40, y = a.up(F4);
      if (end) { e.quad(a.b, 0, e.len, y, a.up(TOP) + 2, .05, STONE); for (let k = 1; k < 9; k++) e.quad(a.d, 0, e.len, y + k * 3, y + k * 3 + .05, .08, 0x3a3836); return e.quad(a.b, e.len * .62, e.len * .62 + .9, y + 1, a.up(TOP), .07, 0x2c3a44, GLASS); }
      if (e.len < 3) return e.quad(a.b, 0, e.len, y, a.up(TOP), 0, WHITE);
      if (!corner) return folded(a, e, { y0: F4, floors: 7, h: H });
      // Stone slab at the south corner, a glazed top storey along the rest.
      const flip = planOf(a, { len: 0, p: e.p }).v > v, d = 5.5, sub = flip ? { len: e.len - d, p: (s, h, o) => e.p(s + d, h, o), quad: (b, s0, s1, ...r) => e.quad(b, s0 + d, s1 + d, ...r) } : { len: e.len - d, p: e.p, quad: e.quad };
      const [k0, k1] = flip ? [0, d] : [e.len - d, e.len];
      e.quad(a.b, k0, k1, y, a.up(TOP) + 2, .3, STONE);
      const b0 = flip ? d : e.len - d - 1.6, b1 = flip ? d + 1.6 : e.len - d; e.quad(a.b, b0, b1, y, a.up(TOP), .05, WHITE);
      folded(a, sub, { y0: F4, floors: glassTop ? 6 : 7, h: H });
      if (glassTop) finned(a, sub, { y0: F4 + 6 * H, floors: 1, h: H, bay: 1.7, band: .3, every: 1e3, proud: .05, wall: WHITE, glass: 0x5c7680, dark: 0xaab4b8 });
    });
    // The two upper bars turn around the courtyard. Keep their
    // recesses open over the garden instead of spanning them with boxes.
    a.cap(ring, F4, TOP);
    parapet(a.b, a.ring(ring), a.up(TOP), 1.2, WHITE, 0xa3a49f);
  };
  bar(flats, false); bar(hotel, true);
  // Slim dark frame over the hotel roof.
  a.walls(offset(hotel, .6), e => {
    if (e.len <= 5) return;
    const rail = [e.p(0, 0), e.p(e.len, 0), e.p(e.len, 0, -2.2), e.p(0, 0, -2.2)];
    roofSurface(a.b, rail.map(([x, , z]) => [x, z]), a.up(TOP) + 2, a.up(TOP) + 2.4);
    fin(a.b, e, 0, e.len, a.up(TOP) + 2, a.up(TOP) + 2.4, -2.2, 0, 0x33363a);
  });
  a.walls(offset(hotel, -.4), e => { for (let s = 1; s < e.len; s += 7) { const p = e.p(s, a.up(TOP) + 1), q = e.p(s, a.up(TOP) + 2.1); tube(a.b, [p, q], .1, 0x33363a, { sides: 4 }); } });
  for (const [u, v, w, l] of [[1015, 200, 8, 9], [983, 225, 7, 9], [770, 445, 8, 7], [718, 490, 8, 10], [690, 510, 7, 7], [1268, 538, 8, 9], [1105, 715, 9, 9], [1070, 755, 6, 6], [1140, 670, 5, 7]]) { const [x, z] = a.at(W(u, v)); plant(a.L, x, z, a.up(TOP), w, l, 3); }

  // Stepped beds and stairs between Changeop-ro and the columns.
  for (const [p, q, y] of [[[930, 742], [968, 790], 61.6], [[912, 752], [948, 800], 61], [[985, 808], [1020, 850], 61], [[968, 818], [1000, 858], 60.4]]) planter(a, W(...p), W(...q), y, { w: 2.4, h: .7, hex: 0xc9c7c0 });
  climb(a, W(885, 760), W(900, 705), a.ground(...W(885, 760)), F1, 5, 0xc9c6bd);
  prism(a, R([[800, 690], [905, 690], [900, 712], [800, 712]]), F1 - 3, F1, PAVE);

  const S = 0xcfd1cf, solid = (pts, lo, hi, hex = S, open = false, box = true) => a.mass(R(pts), lo, hi, hex, { open, box, roof: Math.min(hi, F4) });
  solid([[1025, 72], [1338, 438], [1335, 610], [1000, 640], [825, 250]], 50, F4, BASE);
  // The white bridge reaches the shopfront at v=640. The far box spans
  // the recess, but people on the bridge must fit beside the flats.
  const west = [[825, 250], [1000, 560], [900, 640], [800, 688], [688, 688], [603, 645], [592, 510], [600, 450]];
  a.mass(R(west), 54, F4, BASE, { roof: F1 });
  a.cap(R([...west.slice(0, 3), [800, 640], [797, 688], ...west.slice(4)]), F1, F3);
  solid([[1335, 610], [1080, 838], [1030, 790], [900, 640], [1000, 600]], 50, F3, BASE, false, false);
  solid([[905, 680], [1000, 560], [1335, 610], [1058, 866]], F3, F4, S, true); solid([[905, 680], [1000, 560], [1335, 610], [1058, 866]], 52, F1, PAVE, false, false);
  solid([[800, 640], [905, 680], [900, 712], [800, 712]], F1 - 5, F1, PAVE, false, false);
  solid([[1035, 82], [1215, 275], [1128, 360], [945, 158]], F4, TOP + 1.2, WHITE); solid([[625, 425], [945, 158], [1040, 245], [760, 490]], F4, TOP + 1.2, WHITE);
  solid([[592, 455], [625, 425], [760, 490], [690, 562]], F4, TOP + 1.2, WHITE);
  solid([[688, 490], [800, 440], [797, 688], [688, 688]], F4, TOP + 1.2, WHITE);
  solid([[905, 680], [985, 600], [1080, 705], [1140, 790], [1058, 866]], F4, TOP + 2, WHITE); solid([[1080, 705], [1245, 550], [1338, 515], [1335, 610], [1140, 790]], F4, TOP + 2, WHITE);
  return { h: TOP - F1 + 2 };
}
export const trees = R([[938, 752], [955, 775], [922, 765], [938, 787], [995, 820], [1010, 838], [976, 828], [990, 846], [1110, 868], [1150, 832], [1190, 795], [1230, 757], [1270, 720], [1310, 683], [1345, 645]]);

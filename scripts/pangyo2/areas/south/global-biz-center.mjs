// Pangyo Global Biz Center, 43 Changeop-ro: 10 storeys above ground, 4 below, 95,588 m2, three blocks. Not on the map yet:
// the plan is read from the official layout map of the district and may be 3 to 10 m off. Leaning white panels, the block with stepped window
// frames, the colonnade, the glass bridge and the footbridge over the street follow the architect's photographs of 2024 (looked at, not copied).
// Storey heights, levels and the far ends of the bridges are estimated.
import { offset, along, groundSpan, parapet, fin, GLASS } from '../../site.mjs';
import { finned, shopfront, prism, deck, columns, solar, planter, plant, rail } from '../../facades.mjs';
import { leaning, stepped, climb } from './parts.mjs';

const P = 82.4, F2 = P + 4.5, BASE = P + 9, H = 4.1, ROOF = BASE + 8 * H, WHITE = 0xe6e7e6, DARK = 0x4a4340, BRIDGE = 88;
// A stands along the street, B behind it, C at the north end.
const A = [[10349.2, 17209.1], [10388.1, 17158.6], [10404.5, 17171.2], [10394.5, 17183.3], [10369.7, 17213.8]];
const B = [[10404.5, 17171.2], [10415.1, 17177.4], [10467.6, 17161.5], [10473, 17177.5], [10469.9, 17182], [10414.6, 17199.8], [10399.6, 17219.6], [10384.6, 17215.9], [10404.1, 17190.7], [10394.5, 17183.3]];
const C = [[10417.4, 17139.3], [10454.5, 17124.1], [10462.9, 17150.7], [10429.9, 17161.1]];
const PLAZA = [[10344.5, 17211], [10386, 17155.8], [10398, 17164], [10413.5, 17137], [10455.8, 17119.8], [10466.8, 17151.5], [10476.5, 17177.8], [10472.5, 17185], [10416.5, 17203], [10401.5, 17223], [10371.5, 17217.5]];
export const lot = PLAZA;

export function build(a) {
  const side = (ring, skip) => {
    const n = ring.length;
    a.walls(ring, (e, i) => {
      const mid = e.p(e.len / 2, 0), low = Math.min(P, a.ground(mid[0] + a.X, mid[2] + a.Z)) - 2;
      if (skip.includes(i)) return;
      leaning(a, e, { y0: BASE, rows: 4, h: H });
      shopfront(a, e, { low, top: BASE, o: -.35, bay: 4, head: .7, wall: WHITE, lit: .4 });
      fin(a.b, e, 0, e.len, a.up(F2) - .2, a.up(F2) + .25, -.35, 0, 0x9aa7ac);
      fin(a.b, e, 0, e.len, a.up(BASE) - .25, a.up(BASE) + .15, -.35, .3, WHITE);
    });
    parapet(a.b, a.ring(ring), a.up(ROOF), 1.1, WHITE, 0x9b9a94); return n;
  };
  side(A, [2]); side(B, [9]);
  // Dark corner panel beside the footbridge, as on the photographs.
  a.walls(offset(A, .55), (e, i) => { if (i === 0) e.quad(a.b, 1, 9, a.up(BASE - 2.4), a.up(BASE + 4.4), 0, DARK); });

  // C: a glass block between two faces of stepped window frames that start one storey above the colonnade.
  const S = BASE + 4.1;
  a.walls(C, (e, i) => {
    const mid = e.p(e.len / 2, 0), low = Math.min(P, a.ground(mid[0] + a.X, mid[2] + a.Z)) - 2, framed = i === 0 || i === 2, s0 = i === 0 ? 5 : 0, s1 = i === 2 ? e.len - 4 : e.len;
    shopfront(a, e, { low, top: BASE, o: -.35, bay: 4.4, wall: WHITE });
    if (framed) {
      finned(a, e, { y0: BASE, floors: 1, h: 4.1, bay: 2.15, fins: false, band: .3, wall: 0x9fb4bb });
      stepped(a, { ...e, quad: (b, p, q, y, t, o, ...r) => e.quad(b, p, q, y, t, o + .5, ...r), p: (s, y, o = 0) => e.p(s, y, o + .5) }, { s0, s1, y0: S, floors: 7, h: H });
      for (const [p, q] of i === 0 ? [[0, s0]] : [[s1, e.len]]) finned(a, e, { s0: p, s1: q, y0: S, floors: 7, h: H, band: .22, bay: 1.7, fins: false, glass: 0x4a6e78, wall: 0x9fb4bb });
    } else finned(a, e, { y0: BASE, floors: 8, h: H, band: 1.3, bay: 2.1, fins: false, proud: .06, glass: 0x45606f, wall: WHITE });
  });
  parapet(a.b, a.ring(C), a.up(ROOF), 1.1, WHITE, 0x9b9a94);
  // Colonnade along the street and the west side of C.
  const porch = [along(C[3], C[0], 0, 0), along(C[3], C[0], 1, 0), along(C[0], C[1], 1, 0)], out = offset(C, 3.4);
  const roof = [[porch[0], porch[1], out[0], out[3]], [porch[1], porch[2], out[1], out[0]]];
  for (const r of roof) { a.cap(r, BASE - 1.1, BASE - .4); a.slab(r, BASE - .4, 0xcfd2d2); a.slab(r, BASE - 1.1, WHITE, { down: true }); }
  a.walls(out, (e, i) => {
    if (i !== 0 && i !== 3) return;
    fin(a.b, e, 0, e.len, a.up(BASE) - 1.3, a.up(BASE) - .3, -.3, 0, WHITE);
    for (let s = .3; s < e.len; s += 2.2) { const g = e.p(s, 0); fin(a.b, e, s - .12, s + .12, a.up(Math.min(P, a.ground(g[0] + a.X, g[2] + a.Z)) - 1), a.up(BASE) - 1.3, -.4, 0, WHITE); }
  });

  // Glass bridge between C and B, two storeys high.
  const p = along(C[3], C[2], .42), q = along(C[3], C[2], .66), u = [p[0] + .289 * 13, p[1] + .957 * 13], v = [q[0] + .289 * 13, q[1] + .957 * 13], sky = [p, q, v, u], y0 = BASE + 4 * H, y1 = y0 + 2 * H;
  a.walls(sky, (e, i) => { if (i % 2) finned(a, e, { y0, floors: 2, h: H, bay: 1.6, band: .5, wall: 0x77858c, proud: .02 }); });
  a.slab(sky, y1, 0x8d979b); a.slab(sky, y0 - .3, 0x7e8a90, { down: true });

  // Low canopy bridge between A and C over the way into the yard.
  const link = [[10400.2, 17167.8], [10402.6, 17171.2], [10426.6, 17155.6], [10424.3, 17152]];
  prism(a, link, BRIDGE - .9, BRIDGE, WHITE); a.slab(link, BRIDGE - .9, 0xc9cdcd, { down: true });
  for (const [s, t] of [[link[0], link[3]], [link[1], link[2]]]) rail(a, [s, t].map(k => { const [x, z] = a.at(k); return [x, a.up(BRIDGE), z]; }), { h: 1.15, gap: 3, bars: 2 });

  // Yard on the level of the street. Its far side stands above the old valley floor.
  deck(a, PLAZA, P, { skip: [0, 1, 2, 3, 9, 10] });
  for (const [s, t] of [[[10383.5, 17210], [10396, 17194]], [[10440, 17164.8], [10458, 17159.4]]]) planter(a, s, t, P + .1, { w: 1.5 });
  columns(a, [[10391, 17161.5], [10351.5, 17212], [10366, 17215.6]], P - 1, BASE - .3, .5);

  // Footbridge from the first upper level over Changeop-ro to the raised plaza of the LH growth center.
  const from = [10356.5, 17199.6], to = [10286.6, 17226.2], way = [along(from, to, 0, 2), along(from, to, 1, 2), along(from, to, 1, -2), along(from, to, 0, -2)];
  a.slab(way, BRIDGE, 0xaaa79f); a.slab(way, BRIDGE - .9, WHITE, { down: true });
  a.walls(way, (e, i) => { fin(a.b, e, 0, e.len, a.up(BRIDGE) - 1, a.up(BRIDGE) + .15, 0, .1, WHITE); if (i % 2 === 0) e.quad(a.b, .2, e.len - .2, a.up(BRIDGE) + .15, a.up(BRIDGE) + 1.2, .04, 0x8fa8b2, GLASS); });
  for (const t of [.16, .8]) { const c = along(from, to, t); columns(a, [c], a.ground(...c) - 1, BRIDGE - .9, .55); }

  // Landing at the building and a stair (both estimated, not seen on a photograph) down to the pavement of the yard.
  const run = Math.hypot(A[1][0] - A[0][0], A[1][1] - A[0][1]), on = (s, o) => along(A[0], A[1], s / run, o), pad = [on(8.5, .5), on(15.2, .5), on(15.2, 3.6), on(8.5, 3.6)];
  prism(a, pad, BRIDGE - .9, BRIDGE - .01, WHITE, { roof: 0xaaa79f }); a.slab(pad, BRIDGE - .9, WHITE, { down: true });
  climb(a, on(33, 2.1), on(15.2, 2.1), P, BRIDGE, 2.8); a.mass(pad, BRIDGE - .9, BRIDGE, WHITE, { open: true, box: false });
  for (const r of [way, link, pad]) a.floor(r, BRIDGE);

  // Roofs.
  solar(a, [10362, 17207], [10391, 17169.5], ROOF, { rows: 3 }); solar(a, [10419, 17184], [10463, 17170.2], ROOF, { rows: 2 }); solar(a, [10428, 17141], [10452, 17131], ROOF, { rows: 3 });
  for (const [x, z, w, l, h] of [[10385, 17176, 7, 5, 3], [10406, 17187, 8, 8, 3.2], [10460, 17176, 7, 5, 2.6], [10445, 17148, 11, 6, 3]]) { const [m, n] = a.at([x, z]); plant(a.L, m, n, a.up(ROOF), w, l, h); }

  const low = r => groundSpan(r)[0] - 4, top = ROOF + 1.1, HEX = 0xb5c0c7;
  for (const r of [[A[0], A[1], A[2], A[4]], [A[2], B[1], [10414.6, 17199.8], A[3]], [B[1], B[2], B[3], B[4], B[5]], [[10404.1, 17190.7], [10414.6, 17199.8], B[6], B[7]], C]) a.mass(r, low(r), top, HEX);
  a.mass(sky, y0, y1, 0x7c8d96, { open: true }); a.mass(way, BRIDGE - .9, BRIDGE, WHITE, { open: true, wall: 10 }); a.mass(link, BRIDGE - .9, BRIDGE, WHITE, { open: true, box: false });
  const yard = [[PLAZA[0], PLAZA[1], A[2], PLAZA[10]], [[10386, 17155.8], [10398, 17164], [10415.1, 17177.4], [10404.5, 17171.2]], [[10398, 17164], [10413.5, 17137], [10429.9, 17161.1], [10415.1, 17177.4]], [C[0], PLAZA[3], PLAZA[4], C[1]], [PLAZA[4], PLAZA[5], C[2]], [C[3], PLAZA[5], PLAZA[6], B[1]], [[10369.7, 17213.8], [10394.5, 17183.3], [10404.1, 17190.7], [10384.6, 17215.9]], [PLAZA[6], PLAZA[7], B[3]], [B[4], PLAZA[7], PLAZA[8], B[5]], [B[5], PLAZA[8], PLAZA[9], B[6]], [PLAZA[10], [10369.7, 17213.8], B[6], PLAZA[9]]];
  for (const r of yard) a.mass(r, P - 9, P, 0xb9b7b0, { box: false });
  return { h: top - P };
}

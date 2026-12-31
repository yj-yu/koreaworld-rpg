// The data centre campus and five offices at the north end of the street. Mapped outlines (OpenStreetMap, ODbL), corners simplified.
// SK Pangyo Campus, Pangyo-ro 255beon-gil 46 (A, 6 storeys above ground, 4 below, in use since 2014) and 38 (B). C's Tower, no. 58: 8 above, 2 below, 22,641 m2, 2014.
// I&C, no. 24: 9 above, 4 below, 14,399 m2, reinforced concrete, 2013. Soulbrain (34), DHK (28) and Wonik (20) have 9 storeys on the map.
// The street side and the north side of A and the front of I&C follow press photographs (looked at, not copied). No picture was found of the others:
// their walls, colours and entrances are estimates, made to differ the way such a street does.
import { offset, groundSpan, ringArea, fin, along, GLASS, GLOW } from '../../site.mjs';
import { lattice } from '../../../lib/district/facades.mjs';
import { office, ribbons, uprights, punched, roof, beds, shrink } from '../../../lib/district/offices.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];
const tower = (ring, spec, bed) => ({ lot: offset(ring, 2.2), build(a) { const top = office(a, ring, spec); if (bed != null) beds(a, ring, bed, 2.6); return { h: high(ring, top) }; } });

/** Row of cooling units on a roof between two world points. */
function coolers(a, from, to, y, n) {
  for (let i = 0; i < n; i++) {
    const r = [along(from, to, (i + .08) / n, 2), along(from, to, (i + .92) / n, 2), along(from, to, (i + .92) / n, -2), along(from, to, (i + .08) / n, -2)];
    a.walls(r, e => { e.quad(a.b, 0, e.len, a.up(y), a.up(y + 2.6), 0, 0xb4babd); e.quad(a.d, .2, e.len - .2, a.up(y + .6), a.up(y + 1.9), .02, 0x5d666b); }); a.slab(r, y + 2.6, 0x7d8588); a.cap(r, y, y + 2.6);
  }
}

/** Smooth metal panels with joints. */
function panels(a, e, s0, s1, y0, y1, hex = 0x868e94) {
  e.quad(a.b, s0, s1, a.up(y0), a.up(y1), 0, hex);
  for (let y = y0 + 1.45; y < y1 - .3; y += 1.45) e.quad(a.d, s0, s1, a.up(y), a.up(y) + .05, .015, 0x6a7277); for (let s = s0 + 3.2; s < s1 - 1; s += 3.2) e.quad(a.d, s - .025, s + .025, a.up(y0), a.up(y1), .015, 0x6a7277);
}
/** Tall dark window slits in pairs between metal piers, from the first floor to the roof. */
function slits(a, e, s0, s1, y0, y1) {
  const n = Math.max(1, Math.round((s1 - s0) / 3.7)), w = (s1 - s0) / n, m = y1 - 1.3;
  e.quad(a.b, s0, s1, a.up(y0), a.up(m), -.3, 0x3a5468, GLASS); fin(a.b, e, s0, s1, a.up(m), a.up(y1), -.3, 0, 0x868e94); fin(a.b, e, s0, s1, a.up(y0), a.up(y0 + .8), -.3, 0, 0x868e94);
  for (let c = 0; c <= n; c++) fin(a.b, e, Math.max(s0, s0 + c * w - .7), Math.min(s1, s0 + c * w + .7), a.up(y0), a.up(m), -.3, 0, 0x868e94);
  for (let c = 0; c < n; c++) { fin(a.b, e, s0 + (c + .5) * w - .12, s0 + (c + .5) * w + .12, a.up(y0), a.up(m), -.3, .1, 0xb0b8bd); for (let y = y0 + 5.8; y < m; y += 5.8) e.quad(a.b, s0 + c * w + .7, s0 + (c + 1) * w - .7, a.up(y) - .5, a.up(y) + .4, -.27, 0x6d777d); if (a.rnd() < .35) { const f = Math.floor(a.rnd() * 5); e.quad(a.b, s0 + c * w + .75, s0 + (c + .5) * w - .15, a.up(y0 + f * 5.8 + 1), a.up(y0 + f * 5.8 + 4.8), -.26, 0x566a73, GLOW); } }
}
// A: one long block of smooth grey metal. Tall window slits along the street, blank panels at the east corner, a single glass strip on the
// north side, a broad canopy over the entrance. Cooling units behind a screen on the roof (an estimate).
export const skA = (() => {
  const R = [[10601.1, 17773.5], [10556.6, 17835.6], [10613.6, 17876.8], [10668.7, 17799.9], [10631.2, 17772.7], [10623.6, 17783], [10608.5, 17772.3]];
  return { lot: offset([[10603, 17771], [10556.6, 17835.6], [10613.6, 17876.8], [10668.7, 17799.9], [10631.2, 17772.7]], 3), build(a) {
    const top = office(a, R, { floors: 5, h: 5.8, lobby: 6.4, back: 1.8, core: null, solid: false, posts: 10, hex: 0x7c848a, soffit: 0xc4c9cc, skin: (a, e, s) => {
      const y1 = s.y0 + s.floors * s.h;
      if (s.i === 2) { slits(a, e, 5, e.len * .84, s.y0, y1); panels(a, e, 0, 5, s.y0, y1); panels(a, e, e.len * .84, e.len, s.y0, y1); }
      else if (s.i === 3) { const c = e.len * .76; panels(a, e, 0, c, s.y0, y1); uprights(a, e, { ...s, s0: c, s1: c + 4, bay: 1.3, post: .08, out: .1, group: 0, wall: 0xb9c4c9, glass: 0x41667e }); panels(a, e, c + 4, e.len, s.y0, y1); }
      else if (e.len > 40) { panels(a, e, 0, e.len * .2, s.y0, y1); slits(a, e, e.len * .2, e.len * .8, s.y0, y1); panels(a, e, e.len * .8, e.len, s.y0, y1); }
      else panels(a, e, 0, e.len, s.y0, y1);
    }, roofing: { h: 1.4 } });
    const lo = groundSpan(R)[0] - 2; a.mass([R[6], R[0], R[1], R[2], [10661.5, 17809.9]], lo, top + 1.4, 0x868e94, { wall: 10 }); a.mass([R[5], [10661.5, 17809.9], R[3], R[4]], lo, top + 1.4, 0x868e94, { wall: 10 });
    const y = top - 29, o = 4 * Math.sign(ringArea(R)), roofing = [along(R[2], R[3], .5), along(R[2], R[3], 1), along(R[2], R[3], 1, o), along(R[2], R[3], .5, o)]; a.slab(roofing, y - .4, 0xc3c8cb); a.slab(roofing, y - 1.2, 0xd9dcdd, { down: true }); a.walls(roofing, e => e.quad(a.b, 0, e.len, a.up(y - 1.2), a.up(y - .4), 0, 0xb7bdc1));
    const yard = shrink([[10604, 17778], [10562, 17836], [10613, 17872], [10656, 17812]], .74, .7); a.walls(yard, e => { e.quad(a.b, 0, e.len, a.up(top), a.up(top + 3.2), 0, 0x9aa3a8); a.b.pushQuad(0, e.p(0, a.up(top), -.02), e.p(0, a.up(top + 3.2), -.02), e.p(e.len, a.up(top + 3.2), -.02), e.p(e.len, a.up(top), -.02), 0x848d92, [-e.dz, 0, e.dx]); });
    for (const t of [.25, .5, .75]) coolers(a, along(along(yard[0], yard[3], t), along(yard[1], yard[2], t), .08), along(along(yard[0], yard[3], t), along(yard[1], yard[2], t), .92), top, 7);
    beds(a, R, 1); return { h: high(R, top + 2) };
  } };
})();
// B: the office block of the campus, in the same metal with more glass.
export const skB = tower([[10761, 17845.6], [10779.7, 17819.8], [10747, 17796.2], [10728.6, 17821.9]], { floors: 8, h: 4.1, lobby: 5.4, skin: uprights, spec: { bay: 2.1, post: .34, out: .45, group: 2, band: .7, wall: 0x98a1a7, glass: 0x41667e }, hex: 0x8d969c, far: 0x84959f, core: [.45, .42] }, 3);
// Pale stone with upright windows and a glazed corner strip to the street.
export const soulbrain = tower([[10784, 17823.7], [10762.3, 17854.1], [10792, 17876], [10814.3, 17845.2]], { floors: 8, h: 4.3, lobby: 5.8, hex: 0xcfc9bb, far: 0xb3b0a6, core: [.4, .45], skin: (a, e, s) => {
  const k = e.len - 8; punched(a, e, { ...s, s1: k, bay: 3.1, win: .58, tall: .66, wall: 0xd5cfc1, glass: 0x3f5868 }); ribbons(a, e, { ...s, s0: k, band: .4, out: .1, wall: 0x8fa0a8, glass: 0x4a7086, bay: 1.6 });
} }, 1);
// Dark metal bands and clear ribbon windows.
export const dhk = tower([[10818.3, 17847.6], [10794.3, 17881.2], [10812.3, 17894.8], [10837.1, 17861.1]], { floors: 8, h: 4.35, lobby: 5.6, back: 1.5, skin: ribbons, spec: { band: 1.25, out: .3, wall: 0x6d767c, glass: 0x54717f, line: 0x9ba4a9, bay: 2.8, pier: .4 }, hex: 0x747d83, far: 0x6e7d86, core: [.4, .5] }, 1);
// A glass box in a fine pale grid. To the street the right third is lighter glass up to the roof, and the top floor opens as a terrace at the left
// corner under a thin frame. A white line runs above the dark lobby.
export const inc = (() => {
  const R = [[10881.7, 17893.3], [10852.7, 17872.2], [10838, 17893.2], [10866.8, 17914.2]], F = 7, H = 4.35;
  const grid = (a, e, s0, s1, y0, y1, glass, line = 0xb9c8ca) => {
    if (s1 - s0 < .1) return; const n = Math.max(1, Math.round((s1 - s0) / 1.7)), w = (s1 - s0) / n; e.quad(a.b, s0, s1, a.up(y0), a.up(y1), 0, glass, GLASS);
    for (let y = y0; y < y1 - .5; y += H) { e.quad(a.b, s0, s1, a.up(y) - .08, a.up(y) + .08, .04, line); e.quad(a.b, s0, s1, a.up(y) + 1.05, a.up(y) + 1.12, .04, line); for (let c = 0; c < n; c++) if (a.rnd() < .12) e.quad(a.b, s0 + c * w + .08, s0 + (c + 1) * w - .08, a.up(y) + 1.2, a.up(y) + H - .15, .02, 0x566a73, GLOW); }
    for (let c = 0; c <= n; c++) { const s = Math.min(s1 - .05, Math.max(s0 + .05, s0 + c * w)); e.quad(a.b, s - .05, s + .05, a.up(y0), a.up(y1), .05, line); }
  };
  return { lot: offset(R, 2.2), build(a) {
    const top = office(a, R, { floors: F, h: H, lobby: 9.6, back: 1.4, posts: 10, core: [.4, .5], hex: 0xc9d2d4, far: 0x88a0a4, front: { bay: 2.2, wall: 0x5d6669 }, soffit: 0xd9dcdb, skin: (a, e, s) => {
      const y1 = s.y0 + F * H, yt = y1 - H, green = 0x68898a, pale = 0x93a7b3;
      if (s.i === 2) { const k = e.len * .68; grid(a, e, 0, 14, s.y0, yt, green); grid(a, e, 14, k, s.y0, y1, green); grid(a, e, k, e.len, s.y0, y1, pale, 0xd3dcdf); }
      else if (s.i === 1) { grid(a, e, 0, e.len - 6, s.y0, y1, green); grid(a, e, e.len - 6, e.len, s.y0, yt, green); } else grid(a, e, 0, e.len, s.y0, y1, s.i ? green : pale);
      fin(a.b, e, 0, e.len, a.up(s.y0) - .5, a.up(s.y0) + .3, 0, .5, 0xe3e6e4);
    } });
    // The terrace: floor, two inner walls, the frame above.
    const o = Math.sign(ringArea(R)), p = R[2], u = along(R[2], R[3], 14 / 35.6), v = along(R[2], R[1], 6 / 25.6), q = [u[0] + v[0] - p[0], u[1] + v[1] - p[1]], y = top - H; a.slab([p, u, q, v], y, 0x8f8a7c); a.slab([p, u, q, v], top - .9, 0xb9bfc0, { down: true });
    a.walls([u, p, v, q], (e, i) => { if (i < 2) { fin(a.b, e, 0, e.len, a.up(top - .9), a.up(top), -.5, .05, 0xd3dadb); fin(a.b, e, 0, e.len, a.up(y) - .1, a.up(y + 1.1), -.1, .05, 0xa5bcbd); } });
    a.walls([p, v, q, u], (e, i) => { if (i === 1 || i === 2) a.b.pushQuad(GLASS, e.p(0, a.up(y), 0), e.p(0, a.up(top - .9), 0), e.p(e.len, a.up(top - .9), 0), e.p(e.len, a.up(y), 0), 0x4a6468, [-e.dz, 0, e.dx]); });
    beds(a, R, 2, 2.6, [[.05, .4]]); return { h: high(R, top) };
  } };
})();
// A deep grid of warm grey panels.
export const wonik = tower([[10910.5, 17914.5], [10892.6, 17901.4], [10868.3, 17935.4], [10886.2, 17948.5]], { floors: 8, h: 4.35, lobby: 5.6, back: 1.6, skin: lattice, spec: { bay: 2.7, post: .6, band: .9, depth: .45, wall: 0xb8b1a6, glass: 0x425a68 }, hex: 0xb0a99e, far: 0x98968f, core: [.5, .4] }, 1);
// C's Tower: two wings joined at the back round a court that opens to the street.
export const cs = (() => {
  const R = [[10558.5, 17857.3], [10537.7, 17885.8], [10544.6, 17890.8], [10530.9, 17910.2], [10566.6, 17935.6], [10579.9, 17917.6], [10561.7, 17904.5], [10569.1, 17893.4], [10581.3, 17901.7], [10594.1, 17883.5]];
  return { lot: offset([[10558.5, 17857.3], [10530.9, 17910.2], [10566.6, 17935.6], [10594.1, 17883.5]].map((p, i) => i === 1 ? [10529.5, 17909] : p), 2.6), build(a) {
    const top = office(a, R, { floors: 7, h: 4.15, lobby: 5.4, back: 1.2, core: null, solid: false, hex: 0xd2d6d6, skin: (a, e, s) => {
      if (s.i >= 5 && s.i <= 7) return uprights(a, e, { ...s, bay: 1.7, post: .1, out: .2, group: 0, wall: 0xc4cdd1, glass: 0x4d7284, lit: .2 });
      ribbons(a, e, { ...s, band: 1.2, out: .28, wall: s.i === 1 || s.i === 2 ? 0x9da5a8 : 0xdde0df, glass: 0x415f70, bay: 3 });
    } });
    const lo = groundSpan(R)[0] - 2, X = [10545.6, 17875.1], Y = [10561.7, 17904.5];
    for (const m of [[R[0], X, R[8], R[9]], [X, R[1], Y, R[7]], [[10544.6, 17890.8], R[3], R[4], R[5]]]) a.mass(m, lo, top + 1.2, 0xa9b3b7);
    for (const c of [[[10560, 17868], [10554, 17876], [10569, 17887], [10575, 17879]], [[10548, 17901], [10543, 17908], [10558, 17919], [10563, 17912]]]) { a.walls(c, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4), 0, 0xaeb4b5)); a.slab(c, top + 4, 0x8f918e); a.mass(c, top, top + 4, 0xaeb4b5, { wall: 10, open: true }); }
    a.slab([[10562.6, 17904], [10580, 17916.6], [10590, 17902.6], [10581.6, 17902.4], [10569.8, 17894.4]], groundSpan(R)[1] + .06, 0xaaa69b);
    beds(a, R, 9, 2.4); return { h: high(R, top) };
  } };
})();

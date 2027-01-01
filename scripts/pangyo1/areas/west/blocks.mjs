// The large blocks across the street. Mapped outlines (OpenStreetMap, ODbL), corners simplified. Press photographs were looked at, not copied.
// Samsung Heavy Industries R&D Center, Pangyo-ro 227beon-gil 23: 8 storeys above ground, 5 below, 57,460 m2, 2014. Its two street sides follow photographs.
// Silicon Park, Pangyo-ro 255beon-gil 35: 9 above, 4 below, 54,675 m2, 2012. One corner follows a photograph, the other sides continue it.
// Bridge Tower, Pangyo-ro 227beon-gil 6: shops, a car park for 556 cars on floors 2 to 5 and 183 one-room flats above, 2015. It follows a drawing from
// the sale of the flats, so what was built may differ.
import { offset, groundSpan, ringArea, fin, along, surface, GLASS, GLOW } from '../../site.mjs';
import { office, uprights, punched, roof, beds } from '../../../lib/district/offices.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];

// Blue glass behind full height pale fins, a glazed ground floor, and in the middle of the south side a glass bowl like a ship's bow in a recess.
export const heavy = (() => {
  const Q = [[10663.1, 17933.8], [10624.9, 17987.4], [10678.2, 18026.4], [10716.5, 17972.4]], S = Math.sign(ringArea(Q)), T0 = .36, T1 = .66, D = 4;
  const A = along(Q[2], Q[3], T0), B = along(Q[2], Q[3], T1), A2 = along(Q[2], Q[3], T0, -D * S), B2 = along(Q[2], Q[3], T1, -D * S), R = [Q[0], Q[1], Q[2], A, A2, B2, B, Q[3]];
  return { lot: offset(Q, 3), build(a) {
    const top = office(a, R, { floors: 7, h: 4.4, lobby: 6.2, back: 1.8, core: null, solid: false, hex: 0xaab6bd, posts: 9, front: { lit: .8 }, skin: (a, e, s) => uprights(a, e, { ...s, bay: 2.4, post: .2, out: .6, group: 0, wall: 0x9fb0ba, glass: 0x36566c, line: 0x59707e, lit: .16 }) });
    const lo = groundSpan(R)[0] - 2, y0 = top - 7 * 4.4, m = t => along(Q[1], Q[0], t);
    a.mass([Q[1], Q[2], A, m(T0)], lo, top + 1.2, 0x7f98a6); a.mass([m(T0), A2, B2, m(T1)], lo, top + 1.2, 0x7f98a6); a.mass([m(T1), B, Q[3], Q[0]], lo, top + 1.2, 0x7f98a6);
    a.walls([A2, B2, m(T1), m(T0)], (e, i) => {
      if (i) return;
      // Upright sides, a round bottom: k is the width at height v.
      const c = e.len / 2, k = v => Math.sqrt(1 - (1 - Math.min(1, .02 + v * 1.25)) ** 3), at = (u, v) => { const g = Math.PI * u, w = k(v); return e.p(c - Math.cos(g) * (c - .7) * w, a.up(y0 - 1 + v * (top + 1.4 - y0)), Math.sin(g) * (D + 2.6) * w * (.75 + .25 * v)); };
      surface(a.b, at, 12, 12, 0x5f8496, GLASS);
      const line = (u, v) => { const p = at(u, v), q = e.p(c, p[1], 0); return p.map((n, k) => n + (n - q[k]) * .012); }, face = [e.dz, 0, -e.dx], pale = 0xc9d6dc;
      for (let v = 1; v < 12; v++) for (let u = 0; u < 12; u++) { const p = line(u / 12, v / 12), q = line((u + 1) / 12, v / 12), up = n => [n[0], n[1] + .14, n[2]]; a.b.pushQuad(0, p, up(p), up(q), q, pale, face); if (u && u % 2 === 0) { const r = line(u / 12, (v + 1) / 12), w = n => [n[0] + e.dx * .1, n[1], n[2] + e.dz * .1]; a.b.pushQuad(0, p, r, w(r), w(p), pale, face); } }
      const lid = Array.from({ length: 13 }, (_, n) => at(n / 12, 1)); for (let n = 1; n < 12; n++) a.b.pushTri(0, lid[0], lid[n], lid[n + 1], 0x9fb0b8);
      fin(a.b, e, .5, e.len - .5, a.up(y0 - 2.4), a.up(y0 - 2), 0, D + 3.5, 0xd5dadd);
    });
    const core = [[10668, 17956], [10650, 17981], [10668, 17994], [10686, 17969]]; a.walls(core, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4.2), 0, 0xaab3b7)); a.slab(core, top + 4.2, 0x8f979a); a.mass(core, top, top + 4.2, 0xaab3b7, { wall: 10, open: true });
    a.slab([[10680, 18013], [10690, 17999], [10683, 17994], [10673, 18008]], top + .12, 0x66794a);
    beds(a, Q, 1); return { h: high(R, top) };
  } };
})();

/** Mirror blue glass with fine floor lines and tall windows set in it here and there. */
function mirror(a, e, { y0, floors, h }) {
  const lo = a.up(y0), n = Math.max(1, Math.round(e.len / 1.6)), w = e.len / n; e.quad(a.b, 0, e.len, lo, lo + floors * h, 0, 0x5d8199, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h; e.quad(a.b, 0, e.len, y, y + .1, .03, 0xa9bfcc); e.quad(a.d, 0, e.len, y + .9, y + .96, .03, 0x8ba5b5);
    for (let c = 1 + f % 2; c < n - 1; c += 2) { const r = a.rnd(); if (r > .36) { if (r > .92) e.quad(a.b, c * w, (c + 1) * w, y + 1, y + h - .1, .02, 0x566a73, GLOW); continue; } e.quad(a.b, c * w, c * w + 1.15, y + .75, y + h - .3, .04, 0xc3cfd6); e.quad(a.b, c * w + .13, c * w + 1.02, y + .88, y + h - .43, .06, 0x2c4250, GLASS); }
  }
  for (let c = 1; c < n; c++) e.quad(a.d, c * w - .025, c * w + .025, lo, lo + floors * h, .03, 0x8ba5b5);
}
// One block of mirror glass, stepped back at both ends, with a strip of slim fins beside each step. Dark louvres and a white line at the foot.
export const silicon = (() => {
  const R = [[10691.4, 17876.6], [10668, 17909.8], [10727.4, 17951.5], [10748, 17922.2], [10754.5, 17926.9], [10768.9, 17906.7], [10707.6, 17863.4], [10695.9, 17879.7]];
  return { lot: [[10690.6, 17872.6], [10664, 17910.6], [10728.2, 17955.6], [10748.8, 17926.6], [10755.2, 17931], [10773, 17906], [10706.8, 17859.4], [10695.2, 17875.6]], build(a) {
    const F = 7, H = 4.35, base = groundSpan(R)[1] + .15, y0 = base + 9.4;
    const top = office(a, R, { base, floors: F, h: H, lobby: 9.4, back: .9, posts: 200, core: null, solid: false, hex: 0x9db4c2, front: { wall: 0xe4e8ea, head: .9, bay: 3.4, lit: .3 }, skin: (a, e, s) => e.len < 28 && e.len > 12 && s.i !== 4 ? uprights(a, e, { ...s, bay: 2, post: .14, out: .35, group: 0, wall: 0xc9d5dc, glass: 0x55788e }) : mirror(a, e, s) });
    a.walls(offset(R, -.9), e => { for (let k = 0; k < 9; k++) e.quad(k % 2 ? a.d : a.b, 0, e.len, a.up(base + 1 + k * .42), a.up(base + 1.24 + k * .42), .12, 0x5d666b); });
    const lo = groundSpan(R)[0] - 2; a.mass([R[0], R[1], R[2], R[3]], lo, top + 1.2, 0x7f9db0); a.mass([R[7], R[3], R[4], R[5], R[6]], lo, top + 1.2, 0x7f9db0);
    const core = [[10697, 17892], [10688, 17904.6], [10722, 17928.6], [10731, 17916]]; a.walls(core, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 4.4), 0, 0xaeb2b3)); a.slab(core, top + 4.4, 0x8f918e); a.mass(core, top, top + 4.4, 0xaeb2b3, { wall: 10, open: true });
    beds(a, R, 1); beds(a, R, 5); return { h: high(R, top) };
  } };
})();

export const bridge = (() => {
  const P = [[10686.3, 18085], [10657.6, 18110], [10716.1, 18184.5], [10747.8, 18157.3]], T = [[10686.3, 18089.1], [10661.5, 18110.7], [10716.6, 18178.6], [10744.3, 18156.9], [10735.3, 18146.6], [10718.8, 18161.3], [10678.5, 18115.4], [10696, 18100.7]];
  return { lot: offset(P, 2.4), build(a) {
    const base = groundSpan(P)[1] + .1, lo = groundSpan(P)[0] - 2, y1 = base + 6.2, H = 3.3, y2 = y1 + 4 * H, h = 3.6, top = y2 + .6 + 3 * h;
    a.walls(P, e => {
      // Arcade of round arched shop windows in pale stone.
      const n = Math.round(e.len / 5.4), w = e.len / n; e.quad(a.b, 0, e.len, a.up(lo), a.up(y1), 0, 0xe2d6bd);
      for (let c = 0; c < n; c++) {
        const s = (c + .5) * w, r = 1.75, y = a.up(base + 3.6), arc = Array.from({ length: 7 }, (_, k) => e.p(s - Math.cos(k * Math.PI / 6) * r, y + Math.sin(k * Math.PI / 6) * r, .04));
        e.quad(a.b, s - r, s + r, a.up(lo), y, .04, 0x50636c, GLASS); for (let k = 1; k < 6; k++) a.b.pushTri(GLASS, arc[0], arc[k], arc[k + 1], 0x50636c, [e.dz, 0, -e.dx]);
        if (a.rnd() < .6) e.quad(a.b, s - r + .15, s + r - .15, a.up(base + .2), y - .1, .06, 0x7d7663, GLOW);
        fin(a.d, e, s - .06, s + .06, a.up(lo), y + r, .04, .12, 0x4a4d4c); fin(a.d, e, s - r - .3, s + r + .3, y - .1, y + .05, 0, .16, 0xcdbf9f);
      }
      // Car park: open floors between broad pale bands.
      e.quad(a.b, 0, e.len, a.up(y1), a.up(y2 + .6), -.5, 0x3b4043);
      for (let f = 0; f <= 4; f++) fin(a.b, e, 0, e.len, a.up(y1 + f * H - (f ? .5 : .3)), a.up(y1 + f * H + (f < 4 ? 1.3 : .9)), -.5, f ? .1 : .3, f ? 0xe0d8c6 : 0xd6c8a8);
      const m = Math.round(e.len / 10.8); for (let c = 0; c <= m; c++) { const s = Math.min(e.len - .5, c * e.len / m); fin(a.b, e, s, s + .5, a.up(y1), a.up(y2 + .6), -.5, 0, 0xcfc6b2); }
    });
    a.slab(P, y2 + .3, 0x7f8c62); a.mass(P, lo, y2 + .6, 0xb6b3aa);
    a.walls(T, e => e.len < 2 ? e.quad(a.b, 0, e.len, a.up(y2), a.up(top), 0, 0xd4c096) : punched(a, e, { y0: y2 + .3, floors: 3, h, bay: 3.5, win: .56, tall: .6, wall: 0xd4c096, joint: 0xb39d72, glass: 0x435b69, lit: .3, glow: 0x7d7663 }));
    roof(a, T, y2 + .3 + 3 * h, { hex: 0xc4a873 });
    for (const m of [[T[0], T[1], T[6], T[7]], [T[1], T[2], T[5], T[6]], [T[2], T[3], T[4], T[5]]]) a.mass(m, y2, top + .9, 0xcfb27c, { open: true });
    return { h: high(P, top - .3) };
  } };
})();

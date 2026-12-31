// The four offices between the Gyeongbu expressway and Pangyo-ro 255beon-gil, north to south. Mapped outlines (OpenStreetMap, ODbL), corners simplified.
// Photographs of Ubiquoss by its architect (Haeahn, m.haeahn.com, project 736) were looked at, not copied. One of them shows all four from the expressway.
// The street corner of no. 62 follows a press photograph of 2020.
// No. 62, PharmaResearch, once Crucialtec: 10 storeys above ground, 3 below, 12,710 m2, 2014. No. 68, Ubiquoss: 16,486 m2. The storeys of the other three are as mapped.
import { offset, groundSpan, ringArea, along, fin, slab, roofSurface, GLASS, GLOW } from '../../site.mjs';
import { columns } from '../../../lib/district/facades.mjs';
import { office, ribbons, uprights, punched, roof, beds, shrink } from '../../../lib/district/offices.mjs';

const high = (ring, top) => top + 1.2 - groundSpan(ring)[1];
/** Shallow box in front of edge i of a ring, from s0 to s1 metres along it. Its outer face is edge 2. */
export const bay = (ring, i, s0, s1, out) => {
  const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), o = out * (ringArea(ring) > 0 ? 1 : -1);
  return [along(p, q, s1 / l), along(p, q, s0 / l), along(p, q, s0 / l, o), along(p, q, s1 / l, o)].reverse();
};
/** Glass box standing out from a wall: pale frame lines, a top and an underside. */
function glassBox(a, ring, y0, floors, h, spec) {
  a.walls(ring, (e, i) => { if (i !== 2) ribbons(a, e, { y0, floors, h, band: .3, out: .06, bay: 1.6, lit: .1, ...spec }); });
  a.slab(ring, y0, 0x4b5a64, { down: true }); a.slab(ring, y0 + floors * h, 0x5c6a73);
}

// Blue glass. To the street a scatter of white upright panels, to the expressway fine lines on a curved front. A glass box wraps the north corner
// below the top floor, a dark screen stands on the roof.
export const pharma = (() => {
  const R = [[10562, 17963.8], [10557.2, 17971.2], [10550.4, 17978.3], [10538.5, 17988], [10530, 17975.6], [10525.3, 17957.4], [10525.7, 17945.7], [10527, 17936.6], [10536.8, 17938.6]], F = 9, H = 3.95;
  return { lot: offset(R, 3), build(a) {
    const top = office(a, R, { floors: F, h: H, lobby: 5.2, back: 1.6, core: [.42, .36], hex: 0x5a6a74, far: 0x4c7f9f, skin: (a, e, s) => {
      if (s.i < 3) return ribbons(a, e, { ...s, band: .8, out: .14, wall: 0x6d9bb3, glass: 0x3a7ba3, bay: 2.4 });
      uprights(a, e, { ...s, bay: 2.2, post: .1, out: s.i === 8 ? .1 : .2, group: 0, wall: 0x9cc0d2, glass: s.i === 8 ? 0x4a90b8 : 0x336c98, line: 0x7aa9c2, lit: .08 });
      if (s.i !== 8) return;
      const n = Math.round(e.len / 2.4), w = e.len / n;
      for (let f = 0; f < F; f++) for (let c = 0; c < n; c++) if ((c * 2 + f * 3) % 5 < 3) { const x = c * w + (f % 2 ? .3 : 1.1); e.quad(a.b, x, x + .75, a.up(s.y0) + f * H + .3, a.up(s.y0) + (f + 1) * H + .25, .14, 0xe6ebee); }
    } });
    const y = top - 3 * H, wrap = [R[8], R[7], R[6], along(R[6], R[5], .55)], grown = offset(R, 1.4), W = [along(R[8], R[0], .36), ...wrap, along(grown[6], grown[5], .55), grown[6], grown[7], grown[8], along(grown[8], grown[0], .36)];
    a.walls(W, (e, i) => { if (i > 3) ribbons(a, e, { y0: y, floors: 2, h: H, band: .3, out: .05, wall: 0x9fc4d6, glass: 0x4a8fbd, bay: 1.5, lit: .08 }); });
    a.slab(W, y, 0x41515b, { down: true }); a.slab(W, y + 2 * H, 0x6f8b9a);
    a.walls(offset(R, -.6), (e, i) => { if (i > 2 && i < 7) { fin(a.b, e, 0, e.len, a.up(top + .6), a.up(top + 3.6), -.4, 0, 0x4d5860); for (let k = 1; k < 5; k++) e.quad(a.d, 0, e.len, a.up(top + .6 + k * .6), a.up(top + .66 + k * .6), .02, 0x353e44); } });
    beds(a, R, 8); return { h: high(R, top + 2.4) };
  } };
})();

// Grey blue glass behind slim pale fins that run on above the roof, and a glass box high on the expressway side.
export const iconix = (() => {
  const R = [[10562.3, 17985.5], [10582.6, 17998.4], [10563.8, 18025.2], [10547.5, 18008]];
  return { lot: offset(R, 3), build(a) {
    const F = 9, H = 4.1;
    const top = office(a, R, { floors: F, h: H, lobby: 5.2, back: 1.8, core: [.42, .4], hex: 0xaab6bd, far: 0x71858f, skin: uprights, spec: { bay: 1.75, post: .13, out: .42, group: 0, wall: 0xdde4e7, glass: 0x3f5d70, line: 0x566b78 } });
    a.walls(R, e => { const n = Math.round(e.len / 1.75); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .07, Math.max(.07, c * e.len / n)); fin(a.b, e, s - .065, s + .065, a.up(top), a.up(top + 2.3), .29, .42, 0xdde4e7); } fin(a.b, e, 0, e.len, a.up(top + 2.15), a.up(top + 2.3), .25, .42, 0xdde4e7); });
    glassBox(a, bay(R, 2, 5, 12.5, 1.5), top - 3.5 * H, 2, H, { wall: 0x5d8199, glass: 0x3c749a });
    beds(a, R, 0); return { h: high(R, top + 1.1) };
  } };
})();

// A cube of dark granite and pale metal: double stone bands on every floor, upright metal panels between the windows, a stone crown. It stands
// on an open ground floor two storeys high. The entrance is at the north corner, under the cube.
export const ubiquoss = (() => {
  const R = [[10621.9, 18037.1], [10592.7, 18016.1], [10571.4, 18045.9], [10600.6, 18066.6]], stone = 0x57585c, panel = 0xd9dcdd;
  return { lot: offset(R, 2.6), build(a) {
    const base = groundSpan(R)[1] + .1, y0 = base + 6.6, F = 7, H = 4.05, top = y0 + F * H + 2.4, lo = groundSpan(R)[0] - 2, at = v => a.up(v);
    a.walls(R, e => {
      const n = 13, w = e.len / n;
      e.quad(a.b, 0, e.len, at(y0), at(y0 + F * H), -.35, 0x55737c, GLASS);
      for (let f = 0; f <= F; f++) {
        const y = y0 + f * H;
        if (f < F) { fin(a.b, e, -.3, e.len + .3, at(y), at(y + .5), -.35, .3, stone); e.quad(a.b, 0, e.len, at(y + .5), at(y + 1), -.02, 0x4a4b4f); }
        else { fin(a.b, e, 0, e.len, at(y - .2), at(y + 2.4), -.35, .14, stone); fin(a.b, e, -.35, e.len + .35, at(y + 2.1), at(y + 2.4), .14, .35, stone); }
        for (let c = 0; c < n; c++) {
          const s = c * w + w * .08;
          if (f === F) { e.quad(a.b, s + w * .34, s + w * .42, at(y - .1), at(y + 2.1), .2, panel); continue; }
          fin(a.b, e, s, s + w * .42, at(y + .34), at(y + H), -.35, .12, panel);
          if (a.rnd() < .22) e.quad(a.b, s + w * .44, s + w * .98, at(y + 1.05), at(y + H - .1), -.32, 0x5f7074, GLOW);
          e.quad(a.d, s + w * .7, s + w * .73, at(y + 1), at(y + H), -.3, 0x3f474b); e.quad(a.d, s + w * .42, s + w, at(y + 2), at(y + 2.06), -.3, 0x3f474b);
        }
      }
    });
    a.slab(R, y0, 0x77787a, { down: true });
    const room = [[10616, 18036.6], [10597.6, 18023.4], [10577.8, 18046.4], [10600.2, 18062.2]];
    a.walls(room, (e, i) => {
      e.quad(a.b, 0, e.len, at(lo), at(y0), 0, i ? 0x66676a : 0x4d6066, i ? 0 : GLASS);
      if (i < 2) { const n = Math.round(e.len / 1.6), end = i ? 9 : e.len; if (i) e.quad(a.b, 0, end, at(base), at(y0), .02, 0x4d6066, GLASS); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .05, c * e.len / n); if (s <= end) e.quad(a.b, s, s + .07, at(lo), at(y0), .05, 0xb4bcc0); if (s < end - 1 && a.rnd() < .7) e.quad(a.b, s + .1, s + 1.5, at(base + .2), at(y0 - .5), .03, 0x8f8160, GLOW); } }
      if (!i) { fin(a.b, e, e.len - 9, e.len - 3, at(lo), at(base + 3.1), 0, .5, 0x2c2e31); e.quad(a.b, e.len - 8.6, e.len - 3.4, at(base), at(base + 2.8), .52, 0x6d6a58, GLASS); }
    });
    a.walls(offset(R, -1), e => { for (let c = 0; c < 4; c++) { const s = Math.min(e.len - 1.1, c * e.len / 4); fin(a.b, e, s, s + 1.1, at(lo), at(y0), -1.1, 0, 0xb9bcbe); for (let k = 1; k < 5; k++) e.quad(a.d, s, s + 1.1, at(base + k * 1.3), at(base + k * 1.3 + .03), .01, 0x7d8184); } });
    const core = [[10602, 18034], [10592, 18048], [10601, 18054.4], [10611, 18040.4]];
    roof(a, offset(R, -.2), top - .4, { hex: 0x606165, h: .5, floor: 0x8a8983 }); a.walls(core, e => e.quad(a.b, 0, e.len, at(top - .4), at(top + 2.6), 0, 0x84878a)); a.slab(core, top + 2.6, 0x77787a);
    a.walls(R, e => a.lip(e, top - .4, top, -.2, 0));
    a.mass(room, lo, y0, 0x6b6e70, { open: false }); a.mass(R, y0, top, 0x8b9092, { open: true }); a.mass(core, top - .4, top + 2.6, 0x84878a, { wall: 10, open: true });
    return { h: high(R, top - 1.2) };
  } };
})();

// Sea green glass with a screen of slanting pale slats to the expressway, a dark glass box on the south side, white panels to the street, and a
// roof terrace under a thin canopy that ends in a tilted metal crown.
export const top = (() => {
  const R = [[10635, 18037.9], [10609.5, 18074], [10627.5, 18092], [10654.2, 18057]], F = 8, H = 4.2, S = Math.sign(ringArea(R));
  const lot = [[10634.6, 18034], [10605.8, 18074.2], [10627.4, 18096], [10645.6, 18077], [10662, 18062], [10654.5, 18054.2]];
  return { lot, build(a) {
    const green = { band: .45, out: .08, wall: 0xb5cfc9, glass: 0x6d9d95, bay: 1.7, lit: .12 }, white = 0xdfe2e4;
    const y = office(a, R, { floors: F, h: H, lobby: 5.4, back: 2.2, core: null, hex: 0xd5dad9, far: 0x86aaa5, skin: (a, e, s) => {
      if (s.i === 3) { punched(a, e, { ...s, s1: e.len * .55, bay: 3.6, win: .34, tall: .36, wall: white, joint: 0xb7bdc0 }); ribbons(a, e, { ...s, s0: e.len * .55, band: 2.5, out: .12, wall: white, line: 0xa9b1b5, bay: 2 }); }
      else ribbons(a, e, { ...s, ...green });
    } }), y0 = y - F * H;
    // The screen: leaning patches of slats, every other patch turned.
    a.walls(R, (e, i) => {
      if (i !== 1) return;
      const cols = 4, w = (e.len - 4) / cols, rows = 6, rh = (F * H - 1) / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (let k = 0; k < 9; k++) {
        const up = (c + r) % 2 ? .16 : -.22, s0 = .4 + c * w + k * .13, s1 = Math.min(e.len - 2, s0 + w * ((c + r) % 2 ? .82 : 1)), v = a.up(y0) + .8 + r * rh + k * rh / 9.4, p = (s, d) => e.p(s, v + (s - s0) * up + d, .55);
        a.b.pushQuad(0, p(s0, 0), p(s0, .17), p(s1, .17), p(s1, 0), 0xdfe5e2, [e.dz, 0, -e.dx]);
      }
      for (let c = 0; c <= cols; c++) fin(a.d, e, .4 + c * w, .5 + c * w, a.up(y0 + .3), a.up(y - .3), .1, .5, 0xaebbb7);
    });
    // The dark box, seven floors, with white floor lines.
    const len = Math.hypot(R[3][0] - R[2][0], R[3][1] - R[2][1]); glassBox(a, bay(R, 2, 11, len - .2, 1.6), y0, F - 1, H, { band: .28, wall: 0xb9c9cc, glass: 0x2f5862, bay: 2, lit: .08 });
    // Roof terrace, canopy and crown.
    roof(a, offset(R, .05), y, { hex: 0xb5cfc9, core: shrink(R, .5, .42), coreH: 4, coreHex: 0xd8dcdc });
    const lid = [along(R[0], R[1], .1), along(R[0], R[1], 1), along(R[1], R[2], .62), along(R[0], R[3], .6)]; a.slab(lid, y + 5.6, 0xc9cdcc); a.slab(lid, y + 5.1, 0xb7bcbb, { down: true }); a.walls(lid, e => e.quad(a.b, 0, e.len, a.up(y + 5.1), a.up(y + 5.6), 0, 0xe2e5e4));
    columns(a, [along(R[0], R[1], .35, -S), along(R[0], R[1], .65, -S), along(R[0], R[1], .96, -S)], y, y + 5.1, .28);
    const crown = [along(R[1], R[2], .62, .3 * S), along(R[1], R[2], 1, .3 * S), along(R[2], R[3], .28, .3 * S), along(R[2], R[3], .28, -5 * S), along(R[1], R[2], .62, -6 * S)], C = a.ring(crown), m = C.reduce((s, p) => [s[0] + p[0] / 5, s[1] + p[1] / 5], [0, 0]), T = C.map(([x, z]) => [m[0] + (x - m[0]) * 1.1, m[1] + (z - m[1]) * 1.1]);
    C.forEach((p, i) => { const j = (i + 1) % 5, q = C[j], nx = (p[0] + q[0]) / 2 - m[0], nz = (p[1] + q[1]) / 2 - m[1], l = Math.hypot(nx, nz); a.b.pushQuad(0, [p[0], a.up(y + .4), p[1]], [T[i][0], a.up(y + 6), T[i][1]], [T[j][0], a.up(y + 6), T[j][1]], [q[0], a.up(y + .4), q[1]], 0xa9b1b5, [nx / l, 0, nz / l]); });
    slab(a.b, T, a.up(y + 6), 0xaab0b2);
    a.cap(lid, y + 5.1, y + 5.6);
    roofSurface(a.b, T, a.up(y + .4), a.up(y + 6));
    // Canopy over the ramp to the car park.
    const ramp = [[10649, 18075.6], [10659, 18061.7], [10655.5, 18058.9], [10645.5, 18072.8]], g = groundSpan(ramp)[1] + 3.4; a.slab(ramp, g + .6, 0xdedfdb); a.slab(ramp, g, 0xc9cbc7, { down: true }); a.walls(ramp, e => e.quad(a.b, 0, e.len, a.up(g), a.up(g + .6), 0, 0xc98f55)); columns(a, ramp.map(p => p.map((v, k) => v + ([10652.3, 18067.3][k] - v) * .1)), g - 5, g, .18, 0xd4d6d3);
    return { h: high(R, y + 4.8) };
  } };
})();

// LIG Defense & Aerospace, Pangyo-ro 333 (2011): 6 storeys on the slope. A metal shell bent round four laboratory floors, open to the south with
// glass, broken in the middle of its roof, stands on slanting columns over a glass lobby; a timber pergola on a pavilion in front.
// Shape and colours follow the architect's photographs. Heights, the north side and everything on the slope side are estimates.
import { groundSpan, roofSurface, addStrut, GLASS, GLOW, edge } from '../../site.mjs';
import { shopfront, planter } from '../../../lib/district/facades.mjs';
import { ribbons } from '../../../lib/district/offices.mjs';

const SW = [11743.5, 17977.4], SE = [11811.1, 17944.3], NE = [11779.6, 17872.1], NW = [11714.3, 17909.6], W = 75.3, D = 76;
export const lot = [[11738, 17984], [11765, 17993], [11802, 17975], [11818, 17946], [11783, 17866], [11708, 17908]];
/** World point: u metres along the front from its west end, v metres into the building. */
const at = (u, v) => { const s = u / W, t = v / D, k = (p, q) => [0, 1].map(i => p[i] + (q[i] - p[i]) * s), f = k(SW, SE), b = k(NW, NE); return [0, 1].map(i => f[i] + (b[i] - f[i]) * t); };
const box = (u0, u1, v0, v1) => [at(u0, v1), at(u1, v1), at(u1, v0), at(u0, v0)];
const SHELL = 0xc3c7ca, DARK = 0x7f868c;

export function build(a) {
  const G = 59.7, y0 = G + 8.4, H = 19.6, h = 4.3, P = (u, y, v) => { const [x, z] = a.at(at(u, v)); return [x, a.up(y0 + y), z]; };
  const arc = (cx, cy, r, from, to) => Array.from({ length: 6 }, (_, i) => { const t = (from + (to - from) * i / 5) * Math.PI / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
  // The section of the shell: from the break in the roof down the west side, under the floors and up the east side.
  const outer = [[24, H - .1], ...arc(2.9, H - 3.1, 2.8, 95, 175), ...arc(5.6, 3, 3, 185, 270), ...arc(W - 5.6, 3, 3, 270, 355), ...arc(W - 2.9, H - 2.4, 2.8, 5, 85), [52, H + 1], [38, H - 3.6]];
  const mid = [W / 2, H / 2], inner = outer.map(([u, y], i) => { const p = outer[Math.max(0, i - 1)], q = outer[Math.min(outer.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], s = n[0] * (mid[0] - u) + n[1] * (mid[1] - y) > 0 ? 1 : -1; return [u + n[0] * s * 1.05, y + n[1] * s * 1.05]; });
  const front = y => .6 - 3.4 * Math.max(0, y) / H, glass = 3.4, nrm = (p, q, k) => { const c = [0, 1, 2].map(i => (p[i] + q[i]) / 2), m = P(W / 2, H / 2, 30); return [(c[0] - m[0]) * k, (c[1] - m[1]) * k, (c[2] - m[2]) * k]; };
  for (let i = 0; i + 1 < outer.length; i++) {
    const [u, y] = outer[i], [s, t] = outer[i + 1], [m, n] = inner[i], [o, r] = inner[i + 1], roofed = i === 0 || i >= outer.length - 3;
    // The two curved edges extend to the back. The roof above the glass
    // folds only over the entrance. Start each slope on its high edge.
    if (Math.min(y, t) > H - 4 && Math.abs(u - s) > .12) {
      const back = roofed ? 9 : D;
      const pair = (x, h) => [a.at(at(x, front(h))), a.at(at(x, back))];
      const [p, q] = y > t ? pair(u, y) : pair(s, t);
      const [r, v] = y > t ? pair(s, t) : pair(u, y);
      const distance = ([x, z]) => Math.abs((x - p[0]) * (q[1] - p[1]) - (z - p[1]) * (q[0] - p[0])) / Math.hypot(q[0] - p[0], q[1] - p[1]);
      roofSurface(a.b, [p, q, v, r], a.up(y0 + Math.min(y, t) - 1.05), a.up(y0 + Math.max(y, t)),
        { fall: [Math.abs(y - t), (distance(r) + distance(v)) / 2] });
    }
    a.b.pushQuad(0, P(u, y, front(y)), P(s, t, front(t)), P(s, t, roofed ? 9 : D), P(u, y, roofed ? 9 : D), SHELL, nrm(P(u, y, 30), P(s, t, 30), 1));
    a.b.pushQuad(0, P(m, n, front(n)), P(o, r, front(r)), P(o, r, glass), P(m, n, glass), DARK, nrm(P(m, n, 30), P(o, r, 30), -1));
    a.b.pushQuad(0, P(u, y, front(y)), P(s, t, front(t)), P(o, r, front(r)), P(m, n, front(n)), 0xd3d6d8, nrm(P(0, 0, -40), P(W, H, -40), 1));
  }
  // South glass: four floors, a service walk with louvres before each, panes at night.
  const e = edge(a.at(at(1.6, glass)), a.at(at(W - 1.6, glass)), -1), lo = v => a.up(y0 + v);
  e.quad(a.b, 1, e.len - 1, lo(.9), lo(H - 1.5), 0, 0x86a3ae, GLASS);
  for (let f = 0; f < 4; f++) {
    const y = .9 + f * h; for (let c = 0; c < 24; c++) if (a.rnd() < .3) e.quad(a.b, 1.4 + c * 2.9, 4.1 + c * 2.9, lo(y + .4), lo(y + h - .8), .04, 0x7f8a8c, GLOW);
    if (f) { e.bar(a.b, 1, e.len - 1, lo(y - .1), lo(y + .02), 0, 1, 0xb9bfc2); e.quad(a.b, 1, e.len - 1, lo(y - 1), lo(y - .55), .5, 0xa7b2b7); e.quad(a.d, 1, e.len - 1, lo(y + .75), lo(y + .82), .95, 0xaab2b6); }
    for (let c = 1; c < 48; c++) e.quad(a.d, .8 + c * 1.45, .86 + c * 1.45, lo(y), lo(y + h), .05, 0x6d7b82);
  }
  // Side skins: short rounded windows in pairs. Longer groups toward the street.
  for (const [p, q, out] of [[at(0, 0), at(0, D), 1], [at(W, 0), at(W, D), -1]]) {
    const E = edge(a.at(p), a.at(q), out), lean = y => .03 - 2.5 * (1 - Math.min(1, (y - 2.74) / (H - 5.6)));
    for (let f = 0; f < 4; f++) for (let c = 0; c < 13; c++) for (let k = 0; k < 2; k++) {
      if (c === 2 || c === 9) continue;
      const s = 6 + c * 5.2, y = 3.2 + f * 3.9 + k * 1.25, w = c < 2 ? 1.9 : 1.35, t = .42, pt = (ds, dy) => E.p(s + ds, lo(y + dy), lean(y + dy)), n = E.p(0, 0, 1).map((v, i) => v - E.p(0, 0, 0)[i]);
      a.b.pushQuad(GLASS, pt(-w + t, -t), pt(-w + t, t), pt(w - t, t), pt(w - t, -t), 0x4c5c64, n);
      for (const m of [-1, 1]) a.b.pushQuad(GLASS, pt(m * (w - t), -t), pt(m * (w - t), t), pt(m * w, t * .45), pt(m * w, -t * .45), 0x4c5c64, n);
    }
  }
  // North wall, roof and soffit.
  const north = edge(a.at(at(3, D - .2)), a.at(at(W - 3, D - .2)), 1); ribbons(a, north, { y0: y0 + .6, floors: 4, h, band: 1.6, wall: SHELL, glass: 0x5f7178, out: .15, bay: 3.6 });
  const top = y0 + H - 1.4, court = box(26, 52, 24, 46), deck = top - 4 * h;
  a.slab(box(1.5, W - 1.5, glass, D - .3), top, 0x9b9a94, { holes: [court] }); a.slab(court, deck, 0x7d8a63); a.slab(box(12, 24, 12, 40), top + .1, 0x66794a);
  a.walls(court, w => { w.quad(a.b, 0, w.len, a.up(deck), a.up(top), 0, 0x61757b, GLASS); for (let f = 1; f < 5; f++) w.quad(a.b, 0, w.len, a.up(deck + f * h - .9), a.up(deck + f * h), -.05, SHELL); });
  for (const r of [box(1, 25, 8.9, 9), box(37, W - 1, 8.9, 9)]) a.walls(r, w => w.len > 5 && w.quad(a.b, 0, w.len, a.up(top), a.up(y0 + H - 1), 0, SHELL));
  const plantRoom = box(26, 50, 62, 71); a.walls(plantRoom, w => w.quad(a.b, 0, w.len, a.up(top), a.up(top + 3.4), 0, 0xb3b8b9)); a.slab(plantRoom, top + 3.4, 0x8f918e);
  // Lobby and the floor above it, set back under the shell and cut into the slope behind.
  const lobby = box(9, W - 7, 13, D - 3), deep = groundSpan(box(0, W, 0, D))[0] - 2;
  a.walls(lobby, (w, i) => shopfront(a, w, { low: deep, top: y0 + .2, bay: i === 2 ? 3.4 : 4.2, lit: i === 2 ? .85 : .35, glow: 0x8c8668 }));
  a.slab([at(0, 13), at(W, 13), at(W, -9), at(0, -9)], G + .05, 0xb9b3a8); // forecourt
  a.walls([at(0, 13), at(W, 13), at(W, -9), at(0, -9)], e => e.quad(a.b, 0, e.len, a.up(deep - 2), a.up(G + .05), 0, 0xa8a297));
  a.mass([at(0, 13), at(W, 13), at(W, -9), at(0, -9)], deep - 2, G + .05, 0xa8a297, { box: false });
  a.floor([at(0, 13), at(W, 13), at(W, -9), at(0, -9)], G + .05);
  for (const u of [11, 30, 62]) for (const k of [-1, 1]) { const [x, z] = a.at(at(u + k * .7, 5.2)), [m, n] = a.at(at(u + k * 3.6, 5.2)); addStrut(a.b, [x, a.up(G - .6), z], [m, a.up(y0 + .3), n], .62, 0x9aa1a7); }
  // Pavilion with its pergola of slats.
  const pav = box(38, 54, -7.5, 2), py = G + 3.6; a.walls(pav, w => shopfront(a, w, { low: G - 3, top: py, bay: 2.4, lit: .4, head: .7, wall: 0xc9cdcf })); a.slab(pav, py, 0xb9bcbb); a.mass(pav, G - 3, py, 0x93a0a3, { box: false });
  for (let i = 0; i < 20; i++) {
    const u = 48 + i, ty = 3.9 + i * .1, [x0, z0] = a.at(at(u, 4)), [x1, z1] = a.at(at(u, -9.5)), [x2, z2] = a.at(at(u, -7.6)), b = i % 2 ? a.d : a.b;
    addBeam(b, [x0, a.up(G + ty + 1.6), z0], [x1, a.up(G + ty), z1]); if (i > 6) addBeam(b, [x1, a.up(G + ty), z1], [x2, a.up(G), z2]);
  }
  for (const [u, v] of [[6, -6], [24, -6]]) planter(a, at(u, v), at(u + 9, v), G + .05);
  a.mass(box(9, W - 7, 13, D - 3), deep, y0, 0x93a0a3); a.mass(box(1.5, W - 1.5, .5, D), y0, y0 + H, 0xaeb6ba, { open: true, roof: deck });
  // The sunken court is four storeys below the roof. Keep its opening
  // between the surrounding strips instead of covering it with the shell.
  for (const strip of [box(1.5, 26, 9, D), box(52, W - 1.5, 9, D), box(26, 52, 9, 24), box(26, 52, 46, D)]) {
    a.cap(strip, deck, top);
  }
  a.cap(box(1.5, W - 1.5, .5, 9), deck, top);
  a.cap(plantRoom, top, top + 3.4);
  return { h: y0 + H - groundSpan(box(0, W, 0, D))[1] };
}
/** Timber slat between two model points, one face seen from both sides. */
function addBeam(b, p, q) { const low = v => [v[0], v[1] - .32, v[2]]; b.pushQuad(0, p, q, low(q), low(p), 0x9a6a4a); }

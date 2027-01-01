// Ulsan Petroglyph Museum (2008), a timber building shaped like a whale at the Bangudae valley mouth.
// Sources: position and 2,025 m2 building area, outdoor reproductions of the carvings:
// https://www.ktriptips.com/eng/culture/1957136 . Whale-like building: https://www.famtimes.co.kr/news/articleView.html?idxno=706559 .
// Curved plan and 11 m height: OpenStreetMap footprint (ODbL). The roof curve, ribs, cladding,
// openings, base and colours are estimated.
import { addBox, createLeveled, ribbon, slab, surface, GLASS } from '../leveled-kit.mjs';
import { lerp, prism, range, stair } from './shared.mjs';

const ZINC = 0x7d868b, ZINC2 = 0x949ca0, WOOD = 0x937a61, WOOD2 = 0x74593f, BEAM = 0xa88b69, STONE = 0xa9a398, GLAZE = 0x4d626c;
const O = [18, 6];                                        // origin inside the footprint frame
// The stair, doors and rocks face the lower ground on the inner side of the curve.
const OUT = [[2.9, -11.2], [-2.8, -8.9], [-4.6, -2.6], [-4.3, 4.3], [-2.2, 12.6], [1.7, 20.2], [7.2, 26.4], [13.9, 30.2], [21, 31.2], [30.8, 30.7]];
const INN = [[16, -4.8], [16, 0], [15.8, 4.3], [18.1, 8.6], [21.3, 11], [25.3, 12.5], [29.2, 13.1], [33.3, 13.2]];

/** Smooth curve through points, by arc length. */
function curve(pts) {
  const fine = [];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 8; k++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], t = k / 8;
    fine.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)));
  }
  fine.push(pts.at(-1));
  const s = [0]; for (let i = 1; i < fine.length; i++) s.push(s[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return u => { const q = u * s.at(-1); let i = 1; while (i < s.length - 1 && s[i] < q) i++; const t = (q - s[i - 1]) / (s[i] - s[i - 1]); return [lerp(fine[i - 1][0], fine[i][0], t) - O[0], lerp(fine[i - 1][1], fine[i][1], t) - O[1]]; };
}
const outer = curve(OUT), inner = curve(INN);
const eave = u => 4.4 + 1.5 * Math.sin(Math.PI * Math.min(1, .16 + u * .8));
const crown = u => 5.4 + 5.2 * Math.sin(Math.PI * Math.min(1, .2 + .78 * u) ** .72) ** .85;
/** Roof point: v 0 outer eave, 1 inner eave. */
function roof(u, v, over = 0) {
  const a = outer(u), c = inner(u), w = -over + v * (1 + 2 * over);
  const k = 1 - Math.abs(2 * v - 1) ** 2.3;
  return [lerp(a[0], c[0], w), lerp(eave(u), crown(u), k), lerp(a[1], c[1], w)];
}

export function build() {
  const L = createLeveled({ flat: true, seed: 67 }), { b, d } = L, n = 22, us = range(n + 1).map(i => i / n), OV = .055;
  surface(b, (u, v) => { const p = roof(u, v, OV); return p; }, n, 12, (u, v) => Math.abs(v - .5) < .05 ? ZINC2 : ZINC);
  // Standing seams across the back, and the eave edge with a timber soffit.
  for (let i = 1; i < n; i++) ribbon(b, range(13).map(k => { const p = roof(us[i], k / 12, OV); p[1] += .04; return p; }), .13, 0x646d72, { across: [.6, 0, .6] });
  for (const v of [0, 1]) for (let i = 0; i < n; i++) {
    const [p, q, r, s] = [roof(us[i], v, OV), roof(us[i + 1], v, OV), roof(us[i + 1], v), roof(us[i], v)], dn = (c, k) => [c[0], c[1] - k, c[2]];
    b.pushQuad(0, p, q, dn(q, .38), dn(p, .38), BEAM); b.pushQuad(0, dn(p, .38), dn(q, .38), dn(r, .2), dn(s, .2), WOOD2, [0, -1, 0]);
  }
  // Side walls: glulam posts, slatted timber or glass between, on a stone base.
  const wall = (f, sgn, glazed) => {
    for (let i = 0; i < n; i++) {
      const [p, q] = [f(us[i]), f(us[i + 1])], [y, z] = [eave(us[i]), eave(us[i + 1])], g = glazed(us[i]);
      const at = (c, yy, o = 0) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [c[0] + (q[1] - p[1]) / l * o * sgn, yy, c[1] - (q[0] - p[0]) / l * o * sgn]; };
      const nn = at([0, 0], 0, 1);
      b.pushQuad(0, at(p, -4.5, .12), at(q, -4.5, .12), at(q, .55, .12), at(p, .55, .12), STONE, nn);
      b.pushQuad(0, at(p, .55, .12), at(q, .55, .12), at(q, .55), at(p, .55), 0xbab4a8, [0, 1, 0]);
      b.pushQuad(g ? GLASS : 0, at(p, .55), at(q, .55), at(q, z), at(p, y), g ? GLAZE : WOOD, nn);
      ribbon(b, [at(p, .55, .16), at(p, y - .1, .16)], .3, BEAM, { across: [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), 0, (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])] });
      const m = g ? 2 : 11;
      for (let k = 1; k <= m; k++) { const h = lerp(.55, Math.min(y, z) - .1, k / (m + 1)); ribbon(d, [at(p, h, .05), at(q, h, .05)], g ? .08 : .1, g ? BEAM : k % 2 ? WOOD2 : 0xa3876a); }
      if (!g && i % 4 === 2) { ribbon(b, [at(p, 2.1, .08), at(q, 2.1, .08)], .75, GLAZE); ribbon(d, [at(p, 2.52, .1), at(q, 2.52, .1)], .1, BEAM); ribbon(d, [at(p, 1.68, .1), at(q, 1.68, .1)], .1, BEAM); }
    }
  };
  wall(outer, -1, () => false);
  wall(inner, 1, u => u > .22 && u < .72);
  // End walls: the blunt head is glazed between curved ribs, the tail end is slatted.
  for (const [u, sgn, glz] of [[0, -1, true], [1, 1, false]]) {
    const a = outer(u), c = inner(u), l = Math.hypot(c[0] - a[0], c[1] - a[1]), m = 10, dir = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], nn = [dir[1] * -sgn, 0, dir[0] * sgn];
    const out = k => [nn[0] * k, nn[2] * k], pt = (v, y, k = 0) => [lerp(a[0], c[0], v) + out(k)[0], y, lerp(a[1], c[1], v) + out(k)[1]];
    b.pushQuad(0, pt(0, -4.5, .12), pt(1, -4.5, .12), pt(1, .55, .12), pt(0, .55, .12), STONE, nn);
    for (let i = 0; i < m; i++) {
      const [v0, v1] = [i / m, (i + 1) / m], [y0, y1] = [roof(u, v0)[1], roof(u, v1)[1]];
      const g = glz && i > 0 && i < m - 1;
      b.pushQuad(g ? GLASS : 0, pt(v0, .55), pt(v1, .55), pt(v1, y1), pt(v0, y0), g ? GLAZE : WOOD, nn);
      if (i) ribbon(b, [pt(v0, .55, .14), pt(v0, y0 - .05, .14)], .22, BEAM, { across: [dir[0], 0, dir[1]] });
      b.pushQuad(0, pt(v0, y0 - .05, .7), pt(v1, y1 - .05, .7), pt(v1, y1 - .05), pt(v0, y0 - .05), WOOD2, [0, -1, 0]);
      b.pushQuad(0, pt(v0, y0 - .4, .72), pt(v1, y1 - .4, .72), pt(v1, y1, .72), pt(v0, y0, .72), BEAM, nn);
      b.pushQuad(0, pt(v0, y0, .72), pt(v1, y1, .72), pt(v1, y1), pt(v0, y0), ZINC, [0, 1, 0]);
      if (glz) for (const h of [2.2, 4.2]) ribbon(d, [pt(v0, h, .08), pt(v1, h, .08)], .09, BEAM);
      else for (let k = 1; k < 9; k++) if (.55 + k * .55 < Math.min(y0, y1)) ribbon(d, [pt(v0, .55 + k * .55, .05), pt(v1, .55 + k * .55, .05)], .1, WOOD2);
    }
  }
  // Entrance on the inner curve: landing, steps, doors and a thin canopy.
  const e0 = inner(.33), e1 = inner(.52), l = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]), t = [(e1[0] - e0[0]) / l, (e1[1] - e0[1]) / l], o = [t[1], -t[0]];
  const q = (s, k) => [e0[0] + t[0] * s + o[0] * k, e0[1] + t[1] * s + o[1] * k];
  prism(b, [q(-.5, -.4), q(l + .5, -.4), q(l + .5, 4.2), q(-.5, 4.2)], -4.5, .5, STONE, { top: 0xbdb7ab });
  stair(b, ...q(l / 2, 4.2), o, l - 1, -1.1, .5, 3, 0xb4aea2, { cheek: .35 });
  prism(b, [q(.2, -.2), q(l - .2, -.2), q(l - .2, 3.6), q(.2, 3.6)], 3.35, 3.6, BEAM, { top: ZINC, under: true });
  for (const s of [.6, l - .6]) ribbon(b, [[q(s, 3.3)[0], .5, q(s, 3.3)[1]], [q(s, 3.3)[0], 3.35, q(s, 3.3)[1]]], .24, WOOD2, { across: [t[0], 0, t[1]] });
  for (const s of [.6, l - .6]) ribbon(b, [[q(s, 3.3)[0], .5, q(s, 3.3)[1]], [q(s, 3.3)[0], 3.35, q(s, 3.3)[1]]], .24, WOOD2, { across: [o[0], 0, o[1]] });
  for (const s of [l / 2 - 1.8, l / 2, l / 2 + 1.8]) ribbon(d, [[...q(s, .62)].toSpliced(1, 0, .5), [...q(s, .62)].toSpliced(1, 0, 3)], .1, 0x3d4448, { across: [t[0], 0, t[1]] });
  // Two reproduced carved rock faces in the forecourt.
  for (const [cx, cz, a, w, h] of [[8.5, -8.5, .5, 6.4, 3.4], [16.4, -4, .15, 4.6, 2.8]]) {
    const c = Math.cos(a), s = Math.sin(a), P = (x, z) => [cx + c * x - s * z, cz + s * x + c * z], y = cx < 10 ? -2.3 : -1.7;
    const lo = [P(-w / 2, -.8), P(w / 2, -.7), P(w / 2 - .1, .8), P(-w / 2 + .2, .9)], hi = [P(-w / 2 + .3, -.4), P(w / 2 - .5, -.3), P(w / 2 - .4, .4), P(-w / 2 + .5, .45)], tops = [h * .8, h, h * .94, h * .72];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(0, [lo[i][0], y - 1.5, lo[i][1]], [lo[j][0], y - 1.5, lo[j][1]], [hi[j][0], y + tops[j], hi[j][1]], [hi[i][0], y + tops[i], hi[i][1]], i % 2 ? 0x8d857a : 0x9a9185); }
    b.pushQuad(0, ...hi.map((p, i) => [p[0], y + tops[i], p[1]]), 0xa59c8f, [0, 1, 0]);
    // Whale outlines pecked on the side that faces the drive.
    for (const [x, yy, k, up] of [[-w * .24, 1.35, 1.35, 1], [w * .06, 1.7, 1.9, 1], [w * .3, 1.5, 1.2, -1]]) {
      const F = (u, v) => { const f = Math.min(1, (yy + v * k) / h), z = lerp(-.75, -.36, f) - .05; const g = P(x + u * k, z); return [g[0], y + yy + v * k, g[1]]; };
      const pts = [[0, .5], [.16, .3], [.17, 0], [.06, -.42], [.2, -.58], [-.2, -.58], [-.06, -.42], [-.17, 0], [-.16, .3], [0, .5]].map(([u, v]) => F(u, v * up));
      ribbon(d, pts, .07, 0xd6cdbd); ribbon(d, pts, .07, 0xd6cdbd, { across: [c, 0, s] });
    }
  }
  return L;
}

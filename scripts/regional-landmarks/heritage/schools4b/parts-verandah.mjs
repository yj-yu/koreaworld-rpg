// White concrete office blocks of the 1960s: storeys behind a narrow outer walk, a leaning parapet and a roof room that widens upwards.
import { GLOW, addStrut, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { flat, inset, outward } from '../../../lib/modern-kit.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

/**
 * One storey seen across its outer walk. The frame f lies in the outer edge of the walk, the glass `deep` behind it. y: floor,
 * h: height to the next floor, n fields between u0 and u1 with a slim post at every division.
 */
export function walkStorey(b, f, u0, u1, y, h, n, { deep = 1.5, white = 0xe4e3dc, up = .55, down = .4, strip = 0x4f8a6c, frame = 0x3a4042, glass = 0x3b4a52, lit = .22, post = .24, blinds = 0xb9c4b4 } = {}) {
  const w = (u1 - u0) / n, top = y + h - down, head = top - .62;
  slab(b, f, u0, u1, y - down, y + up, 0, white, { d: 0 }); panel(b, f, u0, u1, y, y + .9, -deep, shade(white, .8));
  b.pushQuad(0, f(u0, y - down, -deep), f(u1, y - down, -deep), f(u1, y - down, 0), f(u0, y - down, 0), shade(white, .62));
  b.pushQuad(0, f(u0, y + up, 0), f(u1, y + up, 0), f(u1, y + up, -.18), f(u0, y + up, -.18), shade(white, 1.03));
  b.pushQuad(0, f(u0, y + .05, -.18), f(u1, y + .05, -.18), f(u1, y + .05, -deep), f(u0, y + .05, -deep), shade(white, .72));
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w, c = a + w, on = b.rng() < lit, m = a + w * (b.rng() < .5 ? .25 : .5);
    panel(b, f, a, c, y + .9, head, -deep, on ? 0xc8bd96 : jitter(b, glass, .12), on ? GLOW : 1); panel(b, f, a, c, head, top, -deep, jitter(b, strip, .08), 1);
    if (!on && b.rng() < .6) panel(b, f, m, m + w * .25, y + .9, head, -deep + .02, jitter(b, blinds, .08), 1);
    for (let k = 0; k < 4; k++) panel(b, f, a + w * k / 4 - .05, a + w * k / 4 + .05, y + .9, top, -deep + .04, frame);
    panel(b, f, a, c, head - .05, head + .05, -deep + .045, frame);
    if (i) for (const [p, q, d] of [[a - post / 2, a + post / 2, -.02]]) { panel(b, f, p, q, y + up, y + h - down, d, white); for (const [u, s, e] of [[p, -.45, d], [q, d, -.45]]) b.pushQuad(0, f(u, y + up, s), f(u, y + up, e), f(u, y + h - down, e), f(u, y + h - down, s), shade(white, .82)); }
  }
}

/** Parapet over the outline P that leans outwards by `lean` over its height h, with a coping and an inner face. */
export function leaningParapet(b, P, y, h, { lean = .45, t = .35, white = 0xe4e3dc } = {}) {
  const lo = outward(P), hi = inset(lo, lean), inn = inset(lo, lean - t);
  lo.forEach((p, i) => {
    const j = (i + 1) % lo.length, q = lo[j], at = (v, e) => [v[0], e, v[1]];
    b.pushQuad(0, at(q, y), at(p, y), at(hi[i], y + h), at(hi[j], y + h), white);
    b.pushQuad(0, at(hi[i], y + h), at(inn[i], y + h), at(inn[j], y + h), at(hi[j], y + h), shade(white, 1.03));
    b.pushQuad(0, at(inn[i], y), at(inn[j], y), at(inn[j], y + h), at(inn[i], y + h), shade(white, .85));
  });
}

/** Rails on slim posts along a closed or open line [[x, z], ...] at height y. */
export function deckRail(b, pts, y, { rails = [.35, .75], h = .85, step = 5.5, hex = 0x8a6a4c } = {}) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [cx, cz] = pts[i], n = Math.max(1, Math.round(Math.hypot(cx - ax, cz - az) / step));
    for (const r of rails) addStrut(b, [ax, y + r, az], [cx, y + r, cz], .06, hex);
    for (let k = 0; k < n; k++) addStrut(b, [ax + (cx - ax) * k / n, y, az + (cz - az) * k / n], [ax + (cx - ax) * k / n, y + h, az + (cz - az) * k / n], .05, hex);
  }
}

/** Room on a roof whose walls lean outwards: base rectangle [x0, x1, z0, z1] at y0, wider by `out` at y1, strip windows under its edge. */
export function flaredRoom(b, [x0, x1, z0, z1], y0, y1, out, { white = 0xe4e3dc, neck = 0, lights = [] } = {}) {
  const lo = outward([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), hi = inset(lo, out), at = (v, e) => [v[0], e, v[1]];
  if (neck) lo.forEach((p, i) => { const [a, c] = [inset(lo, -.8)[i], inset(lo, -.8)[(i + 1) % 4]]; b.pushQuad(0, at(c, y0 - neck), at(a, y0 - neck), at(a, y0), at(c, y0), 0x4c5052); });
  flat(b, lo, y0, shade(white, .6), { up: false }); flat(b, hi, y1, 0x8f9189);
  lo.forEach((p, i) => {
    const j = (i + 1) % 4, q = lo[j], P = (s, t) => { const g = (a, c) => a + (c - a) * s, e = k => g(p[k], q[k]) + (g(hi[i][k], hi[j][k]) - g(p[k], q[k])) * t; return [e(0), y0 + (y1 - y0) * t, e(1)]; };
    b.pushQuad(0, P(1, 0), P(0, 0), P(0, 1), P(1, 1), white);
    for (const [s0, s1] of lights) { const n = [(q[1] - p[1]), -(q[0] - p[0])].map(v => v / Math.hypot(q[0] - p[0], q[1] - p[1]) * .05), m = v => [v[0] + n[0], v[1], v[2] + n[1]]; b.pushQuad(1, m(P(s1, .52)), m(P(s0, .52)), m(P(s0, .8)), m(P(s1, .8)), 0x3b4a52); }
  });
}

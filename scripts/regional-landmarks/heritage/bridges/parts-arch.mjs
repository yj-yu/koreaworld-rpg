// Open stone arches: rings of single voussoirs on both faces, the vault between them laid in long slabs, and the wall around
// them cut to the arch. Faces are Kit frames with the wall in the plane z 0, looking along +z, x to the right.
// An arch is { cx, r, y, foot, t, n }: middle, radius, height of the springing, foot of the upright stones, ring depth, stones.
import { plane } from '../works/parts-masonry.mjs';
import { lerp, range } from '../works/parts-site.mjs';

const { abs, cos, hypot, max, min, PI, round, sin, sqrt } = Math;
const pick = (k, list) => list[k.rng() * list.length | 0];

// The two faces of a bridge w wide: draw(frame, side), where x on the face is side times x along the bridge.
export const faces = (k, w, draw) => { draw(k.at(0, w / 2), 1); draw(k.at(0, -w / 2, PI), -1); };
export const mirrored = (arches, s) => arches.map(a => ({ ...a, cx: a.cx * s }));

// Stations round an opening from the right foot over the crown to the left foot: [inner x, y, outward x, y].
function stations({ cx, r, y, foot, n, rise = r, block = .5 }) {
  const m = max(0, round((y - foot) / block)), up = range(m, i => lerp(foot, y, i / m));
  return [...up.map(v => [cx + r, v, 1, 0]), ...range(n + 1, i => { const a = PI * i / n, l = hypot(cos(a) * rise, sin(a) * r); return [cx + r * cos(a), y + rise * sin(a), cos(a) * rise / l, sin(a) * r / l]; }), ...up.reverse().map(v => [cx - r, v, -1, 0])];
}

// Upper edge of the ring over x, or null beside it.
export const crown = (a, x, part = 1) => { const R = a.r + a.t * part, d = abs(x - a.cx); return d < R ? a.y + sqrt(1 - (d / R) ** 2) * ((a.rise ?? a.r) + a.t * part) : null; };

/** Ring of voussoirs on a face. proud: how far it stands out, wild: uneven depth of the stones. */
export function ring(f, a, { tones, proud = .05, wild = .2, gap = .014, lip = .3 }) {
  const S = stations(a);
  for (let i = 0; i + 1 < S.length; i++) {
    const [p, q] = [S[i], S[i + 1]], t = a.t * (1 - wild * f.rng()), z = proud * (.6 + .7 * f.rng()), c = f.v(pick(f, tones), .1), d = c.map(v => v * .62), l = hypot(q[0] - p[0], q[1] - p[1]);
    const P = (s, o, u) => { const e = u * gap / l; return [lerp(s[0], u > 0 ? q[0] : p[0], abs(e)) + s[2] * o, lerp(s[1], u > 0 ? q[1] : p[1], abs(e)) + s[3] * o, z]; };
    const [A, B, C, D] = [P(p, 0, 1), P(p, t, 1), P(q, t, -1), P(q, 0, -1)], back = (v, b) => [v[0], v[1], b];
    f.poly([A, B, C, D], c);
    f.poly([B, back(B, -.02), back(C, -.02), C], c.map(v => v * .85));
    f.poly([back(A, -lip), A, D, back(D, -lip)], d);
  }
}

/** Underside of the vault between the faces: every course has its own joints. */
export function vault(k, a, w, { tones, lip = .3, parts = 3, dark = .6 }) {
  const S = stations(a), z0 = -w / 2 + lip, z1 = w / 2 - lip;
  for (let i = 0; i + 1 < S.length; i++) {
    const [p, q] = [S[i], S[i + 1]], m = max(1, parts - (i % 2)), cut = [0, ...range(m - 1, j => (j + 1 + (k.rng() - .5) * .5) / m), 1].map(t => lerp(z0, z1, t));
    const under = (s, z) => [s[0] + s[2] * .06, s[1] + s[3] * .06, z]; // joints show dark stone, not the sky
    k.poly([under(p, -w / 2), under(p, w / 2), under(q, w / 2), under(q, -w / 2)], '#2f2d29');
    for (let j = 0; j < m; j++) {
      const c = k.v(pick(k, tones), .12).map(v => v * dark), g = .008, dy = .02 * k.rng(), at = (s, z) => [s[0] + s[2] * dy, s[1] + s[3] * dy, z];
      k.poly([at(p, cut[j] + g), at(p, cut[j + 1] - g), at(q, cut[j + 1] - g), at(q, cut[j] + g)], c);
    }
  }
}

// Pushes a point out of the rings, straight away from the middle of the arch or sideways below the springing.
function clear(arches, [x, y], gap) {
  for (const a of arches) {
    const R = a.r + a.t + gap, h = (a.rise ?? a.r) + a.t + gap, dx = x - a.cx, dy = y - a.y;
    if (dy <= 0) { if (abs(dx) < R) x = a.cx + (dx < 0 ? -R : R); continue; }
    const l = hypot(dx / R, dy / h); if (l < 1) { x = a.cx + dx / (l || 1e-3); y = a.y + dy / (l || 1e-3); }
  }
  return [x, y];
}
const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Wall between and beside the arches. low, high: ground line and upper edge as functions of x. style 'rubble': rough boulders,
 *  'squared': dressed blocks in courses. Stones that meet a ring are cut to it. */
export function spandrel(f, x0, x1, low, high, arches, { tones, mortar, style = 'rubble', size = .5, row = size * .7, gap = .035, proud = .045, deep = -6, block = 1.5 }) {
  // The backing reaches in behind the ring, whose stones are not all of one depth.
  const lower = x => { let y = deep; for (const a of arches) y = max(y, crown(a, x, .55) ?? deep); return y; };
  const cuts = [x0, x1, ...arches.flatMap(a => range(13, i => a.cx - (a.r + a.t * .55) * cos(PI * i / 12)))].filter(x => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], c = cuts[i + 1], e = 1e-4; if (c - a > .01) plane(f, a, c, x => lower(max(a + e, min(c - e, x))), high, mortar, { n: max(1, round((c - a) / 1.2)) }); }
  const xs = range(25, i => lerp(x0, x1, i / 24)), y0 = min(...xs.map(low)), y1 = max(...xs.map(high));
  for (let y = y0, r = 0; y < y1 - .08; r++) {
    const h = style === 'rubble' ? size * (.6 + .5 * f.rng()) : row * (.85 + .3 * f.rng());
    for (let x = x0 - size * f.rng(); x < x1;) {
      const w = size * (style === 'rubble' ? .75 + .8 * f.rng() : block * (.6 + .8 * f.rng())), a = max(x0, x) + gap / 2, c = min(x1, x + w) - gap / 2, m = lerp(a, c, .3 + .4 * f.rng());
      x += w;
      if (c - a < .1 || y + h < low((a + c) / 2) || y > high((a + c) / 2)) continue;
      const j = s => (f.rng() - .5) * size * s, e = style === 'rubble' ? .26 : .05, b = y + gap / 2, t = y + h - gap / 2;
      const P = [[a, b + j(e)], [m, b + j(e * .6)], [c, b + j(e)], [c - (e > .1 ? gap * f.rng() : 0), t + j(e)], [m, t + j(e * .6)], [a + (e > .1 ? gap * f.rng() : 0), t + j(e)]]
        .map(([p, q]) => clear(arches, [p, min(high(p) - .02, q)], gap));
      const wide = P.map(p => p[0]); // a stone on both sides of an opening has no place
      if (area(P) < .12 * w * h || max(...wide) - min(...wide) > (c - a) * 1.5) continue;
      const z = proud * (.5 + f.rng()); f.poly(P.map(([p, q]) => [p, q, z]), f.v(pick(f, tones), .1));
    }
    y += h;
  }
}

/** The whole body from -x to x: vaults, and on both faces the rings and the wall over ground at(x, z) up to wall(x). */
export function arcade(k, { arches, w, x, wall, at, stone, field, mortar, ringOpt = {}, wallOpt = {} }) {
  for (const a of arches) vault(k, a, w, { tones: stone });
  faces(k, w, (f, s) => {
    const own = mirrored(arches, s);
    for (const a of own) ring(f, a, { tones: stone, ...ringOpt });
    spandrel(f, -x, x, v => min(at(s * v, s * w / 2), wall(s * v) - .3) - .5, v => wall(s * v), own, { tones: field, mortar, ...wallOpt });
  });
}

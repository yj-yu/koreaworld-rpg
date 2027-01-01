// Small shape kit shared by the Chuncheon landmark generators. Metres, +Y up, vertex colours only.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';
import { createHeritageBuilder, exportHeritageGlb, hexToLinear, mulberry32 } from '../../lib/heritage-park-kit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const lerp = (a, b, t) => a + (b - a) * t;
const mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));

const STROKES = {
  ㄱ: [[0, 0, 1, 0], [1, 0, 1, 1]], ㄴ: [[0, 0, 0, 1], [0, 1, 1, 1]], ㄷ: [[0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 1, 1]],
  ㄹ: [[0, 0, 1, 0], [1, 0, 1, .5], [0, .5, 1, .5], [0, .5, 0, 1], [0, 1, 1, 1]], ㅁ: [[0, 0, 1, 0], [1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 0, 1]],
  ㅂ: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5], [0, 1, 1, 1]], ㅅ: [[.5, 0, 0, 1], [.5, .1, 1, 1]],
  ㅇ: [[.3, 0, .7, 0], [.7, 0, 1, .3], [1, .3, 1, .7], [1, .7, .7, 1], [.7, 1, .3, 1], [.3, 1, 0, .7], [0, .7, 0, .3], [0, .3, .3, 0]],
  ㅈ: [[0, 0, 1, 0], [.5, 0, 0, 1], [.5, .1, 1, 1]], ㅊ: [[.35, -.12, .65, -.12], [0, .12, 1, .12], [.5, .12, 0, 1], [.5, .2, 1, 1]],
  ㅋ: [[0, 0, 1, 0], [1, 0, 1, 1], [0, .5, 1, .5]], ㅌ: [[0, 0, 1, 0], [0, 0, 0, 1], [0, .5, 1, .5], [0, 1, 1, 1]],
  ㅍ: [[0, 0, 1, 0], [.3, 0, .3, 1], [.7, 0, .7, 1], [0, 1, 1, 1]], ㅎ: [[.35, -.1, .65, -.1], [0, .15, 1, .15], [.3, .4, .7, .4], [.7, .4, .85, .7], [.85, .7, .7, 1], [.7, 1, .3, 1], [.3, 1, .15, .7], [.15, .7, .3, .4]],
};
const LEAD = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], VOWEL = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const TAIL = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const SIDE = { ㅏ: [[.78, 0, .78, 1], [.78, .5, 1, .5]], ㅐ: [[.72, 0, .72, 1], [.72, .5, .95, .5], [.95, 0, .95, 1]], ㅓ: [[.95, 0, .95, 1], [.72, .5, .95, .5]], ㅔ: [[.8, 0, .8, 1], [.62, .5, .8, .5], [.98, 0, .98, 1]], ㅕ: [[.95, 0, .95, 1], [.7, .33, .95, .33], [.7, .66, .95, .66]], ㅣ: [[.9, 0, .9, 1]], ㅑ: [[.78, 0, .78, 1], [.78, .33, 1, .33], [.78, .66, 1, .66]] };
const UNDER = { ㅗ: [[.5, .7, .5, 1], [0, 1, 1, 1]], ㅜ: [[0, .78, 1, .78], [.5, .78, .5, 1.05]], ㅠ: [[0, .78, 1, .78], [.33, .78, .33, 1.05], [.67, .78, .67, 1.05]], ㅡ: [[0, .95, 1, .95]], ㅛ: [[.33, .7, .33, 1], [.67, .7, .67, 1], [0, 1, 1, 1]] };
/** Bars [x0, y0, x1, y1] of one syllable in a unit box, y down. */
export function syllable(ch) {
  const n = ch.codePointAt(0) - 0xac00;
  if (n < 0 || n > 11171) throw new Error('Unsupported sign letter ' + ch);
  const v = VOWEL[Math.floor(n % 588 / 28)], tail = TAIL[n % 28], h = tail ? .56 : 1, out = [];
  const put = (list, x, y, w, k) => { for (const s of list) out.push([x + s[0] * w, y + s[1] * k, x + s[2] * w, y + s[3] * k]); };
  const both = { ㅝ: ['ㅜ', 'ㅓ'], ㅘ: ['ㅗ', 'ㅏ'], ㅟ: ['ㅜ', 'ㅣ'], ㅢ: ['ㅡ', 'ㅣ'], ㅚ: ['ㅗ', 'ㅣ'] }[v];
  const lead = STROKES[LEAD[Math.floor(n / 588)]];
  if (both) { put(lead, .06, .02, .5, h * .5); put(UNDER[both[0]], 0, 0, .64, h); put(SIDE[both[1]], 0, 0, 1, h); }
  else if (UNDER[v]) { put(lead, .18, .02, .64, h * .56); put(UNDER[v], 0, 0, 1, h); }
  else { put(lead, 0, h * .1, .55, h * .8); put(SIDE[v], 0, 0, 1, h); }
  if (tail) put(STROKES[tail], .18, .7, .7, .3);
  return out;
}

export function createKit({ seed = 1, emissive = [.8, .62, .34], rough = .72, metal = .04 } = {}) {
  const b = createHeritageBuilder({ seed, emissive, matteOpts: { rough, metal } });
  const rng = mulberry32(seed + 7);
  let M = [1, 0, 0, 0, 0]; // cos, sin, tx, ty, tz
  const at = p => [M[2] + p[0] * M[0] + p[2] * M[1], M[3] + p[1], M[4] - p[0] * M[1] + p[2] * M[0]];
  const cache = new Map();
  const shade = (hex, k) => { const c = cache.get(hex) ?? cache.set(hex, hexToLinear(hex)).get(hex); return c.map(v => Math.min(1, v * k)); };
  const K = {
    b, rng, jitter: .07,
    /** Run fn in a frame moved to x,y,z and turned by ry. */
    in(x, y, z, ry, fn) {
      const old = M, o = at([x, y, z]), c = Math.cos(ry), s = Math.sin(ry);
      M = [old[0] * c - old[1] * s, old[1] * c + old[0] * s, ...o];
      fn(); M = old;
    },
    q(a, p, c, d, hex, k = 1) { b.pushQuad(0, at(a), at(p), at(c), at(d), shade(hex, k * (1 + (rng() - .5) * 2 * K.jitter))); },
    t(a, p, c, hex, k = 1) { b.pushTri(0, at(a), at(p), at(c), shade(hex, k * (1 + (rng() - .5) * 2 * K.jitter))); },
    glow(a, p, c, d, hex = '#ffdf9e', k = 1) { b.pushQuad(2, at(a), at(p), at(c), at(d), shade(hex, k)); },
    /** Box. faces: any of n s e w t b, default no bottom. */
    box(x0, x1, y0, y1, z0, z1, hex, faces = 'nsewt', k = 1) {
      if (faces.includes('s')) K.q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex, k);
      if (faces.includes('n')) K.q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex, k * .94);
      if (faces.includes('e')) K.q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex, k * .97);
      if (faces.includes('w')) K.q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, k * .97);
      if (faces.includes('t')) K.q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], hex, k * 1.03);
      if (faces.includes('b')) K.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, k * .55);
    },
    cyl(x, z, y0, y1, r0, r1, n, hex, { cap = true, under = false, k = 1, off = 0 } = {}) {
      const p = (i, r, y) => { const a = off + i / n * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
      const jit = K.jitter; K.jitter = jit * .4;
      for (let i = 0; i < n; i++) {
        K.q(p(i + 1, r0, y0), p(i, r0, y0), p(i, r1, y1), p(i + 1, r1, y1), hex, k);
        if (cap && r1 > .01) K.t([x, y1, z], p(i + 1, r1, y1), p(i, r1, y1), hex, k);
        if (under) K.t([x, y0, z], p(i, r0, y0), p(i + 1, r0, y0), hex, k * .5);
      }
      K.jitter = jit;
    },
    /** Straight member with a w by h section between two points. */
    beam(p, q, w, h, hex, k = 1, ends = false) {
      const d = q.map((v, i) => v - p[i]), L = Math.hypot(d[0], d[2]) || 1e-6, len = Math.hypot(...d) || 1;
      const s = L < 1e-4 ? [w / 2, 0, 0] : [-d[2] / L * w / 2, 0, d[0] / L * w / 2];
      const f = d.map(v => v / len), u = L < 1e-4 ? [0, 0, h / 2] : [-f[1] * d[0] / L * h / 2, L / len * h / 2, -f[1] * d[2] / L * h / 2];
      const c = (o, i, j) => o.map((v, n) => v + s[n] * i + u[n] * j), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const m = R[i], n = R[(i + 1) % 4]; K.q(c(p, ...m), c(p, ...n), c(q, ...n), c(q, ...m), hex, i === 0 ? k * .6 : k); }
      if (ends) for (const o of [p, q]) K.q(c(o, -1, -1), c(o, 1, -1), c(o, 1, 1), c(o, -1, 1), hex, k);
    },
    path(points, w, h, hex, k) { for (let i = 1; i < points.length; i++) K.beam(points[i - 1], points[i], w, h, hex, k); },
    /** Vertical prism over a plan [[x, z]...]. */
    prism(plan, y0, y1, hex, { top = hex, bottom = false, k = 1, sides = true } = {}) {
      const tris = ShapeUtils.triangulateShape(plan.map(p => new Vector2(...p)), []);
      if (sides) plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length]; K.q([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex, k); });
      const up = ShapeUtils.area(plan.map(p => new Vector2(...p))) < 0 ? [0, 1, 2] : [2, 1, 0];
      const jit = K.jitter; K.jitter = 0;
      for (const t of tris) {
        const v = up.map(i => plan[t[i]]);
        if (top) K.t(...v.map(p => [p[0], y1, p[1]]), top, k);
        if (bottom) K.t(...v.slice().reverse().map(p => [p[0], y0, p[1]]), bottom === true ? hex : bottom, k * .5);
      }
      K.jitter = jit;
    },
    /** Frame looking at a wall from p to q ([x, z]); u runs along it, z is out of the wall. */
    face(p, q, y, fn) { K.in(p[0], y, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), () => fn(Math.hypot(q[0] - p[0], q[1] - p[1]))); },
    /** Punched windows in a wall of width w (call inside face). Recessed glass, sill, frame and mullions. */
    windows(w, h, { cols, rows, hex, winW = .62, sill = .28, head = .14, depth = .28, glass = '#33434d', frame = '#c9cbc6', lit = .22, mull = 1, bar = true, trim = null, skip = null, base = 0, ends = 0 }) {
      const cw = (w - 2 * ends) / cols, rh = h / rows, jit = K.jitter; K.jitter = jit * .35;
      if (ends) for (const x of [0, w - ends]) K.q([x, base, 0], [x + ends, base, 0], [x + ends, base + h, 0], [x, base + h, 0], hex);
      for (let i = 0; i <= cols; i++) { // continuous piers
        const a = ends + (i === 0 ? 0 : (i - 1) * cw + cw * (1 + winW) / 2), c = ends + (i === cols ? cols * cw : i * cw + cw * (1 - winW) / 2);
        K.q([a, base, 0], [c, base, 0], [c, base + h, 0], [a, base + h, 0], hex);
      }
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
        const x0 = ends + i * cw + cw * (1 - winW) / 2, x1 = ends + i * cw + cw * (1 + winW) / 2, yb = base + r * rh, yt = yb + rh, y0 = yb + rh * sill, y1 = yt - rh * head;
        if (skip?.(r, i)) { K.q([x0, yb, 0], [x1, yb, 0], [x1, yt, 0], [x0, yt, 0], hex); continue; }
        K.q([x0, yb, 0], [x1, yb, 0], [x1, y0, 0], [x0, y0, 0], hex, .96);
        K.q([x0, y1, 0], [x1, y1, 0], [x1, yt, 0], [x0, yt, 0], hex, .96);
        K.q([x0, y0, 0], [x0, y0, -depth], [x0, y1, -depth], [x0, y1, 0], hex, .72);
        K.q([x1, y0, -depth], [x1, y0, 0], [x1, y1, 0], [x1, y1, -depth], hex, .72);
        K.q([x0, y1, -depth], [x1, y1, -depth], [x1, y1, 0], [x0, y1, 0], hex, .5);
        K.box(x0 - .08, x1 + .08, y0 - .1, y0, -depth, .09, trim ?? hex, 'stew', 1.08);
        const on = rng() < lit, g = [[x0, y0, -depth], [x1, y0, -depth], [x1, y1, -depth], [x0, y1, -depth]];
        if (on) K.glow(...g, '#9c8a68', .55 + rng() * .5); else K.q(...g, glass, .8 + rng() * .5);
        for (let m = 1; m <= mull; m++) { const x = lerp(x0, x1, m / (mull + 1)); K.q([x - .035, y0, -depth + .04], [x + .035, y0, -depth + .04], [x + .035, y1, -depth + .04], [x - .035, y1, -depth + .04], frame); }
        if (bar) { const y = lerp(y0, y1, .68); K.q([x0, y - .03, -depth + .05], [x1, y - .03, -depth + .05], [x1, y + .03, -depth + .05], [x0, y + .03, -depth + .05], frame); }
      }
      K.jitter = jit;
    },
    /** Curtain wall of width w (inside face): tinted panes, fins and transoms. */
    curtain(w, h, { cols, rows, base = 0, glass = '#46606c', frame = '#c4cace', fin = .16, lit = .3, tint = '#b6c4c0' }) {
      const cw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
        const p = [[i * cw, base + r * rh, 0], [(i + 1) * cw, base + r * rh, 0], [(i + 1) * cw, base + (r + 1) * rh, 0], [i * cw, base + (r + 1) * rh, 0]];
        if (rng() < lit) K.glow(...p, tint, .28 + rng() * .3); else K.q(...p, glass, .72 + rng() * .5);
      }
      for (let i = 0; i <= cols; i++) K.box(i * cw - .05, i * cw + .05, base, base + h, 0, fin, frame, 'sew');
      for (let r = 0; r <= rows; r++) K.box(0, w, base + r * rh - .06, base + r * rh + .06, 0, fin * .7, frame, 'stb');
    },
    /** Lettering in the wall plane, centred on x, base at y. */
    sign(text, x, y, size, z, hex, { glow = false, gap = .16, weight = .075, k = 1 } = {}) {
      const chars = [...text], step = size * (1 + gap), jit = K.jitter; K.jitter = 0;
      chars.forEach((ch, i) => {
        if (ch === ' ') return;
        const ox = x + (i - (chars.length - 1) / 2) * step - size / 2;
        for (const [x0, y0, x1, y1] of syllable(ch)) {
          const a = [ox + x0 * size, y + (1 - y0) * size], c = [ox + x1 * size, y + (1 - y1) * size], d = Math.hypot(c[0] - a[0], c[1] - a[1]), h = size * weight;
          const u = [(c[0] - a[0]) / d * h, (c[1] - a[1]) / d * h], n = [-u[1], u[0]];
          const p = [[a[0] - u[0] - n[0], a[1] - u[1] - n[1], z], [c[0] + u[0] - n[0], c[1] + u[1] - n[1], z], [c[0] + u[0] + n[0], c[1] + u[1] + n[1], z], [a[0] - u[0] + n[0], a[1] - u[1] + n[1], z]];
          glow ? K.glow(...p, hex, k) : K.q(...p, hex, k);
        }
      });
      K.jitter = jit;
    },
    /** Straight flight falling along +z from y1 at z0 to y0 at z1. */
    steps(x0, x1, y0, y1, z0, z1, hex, { n = Math.max(1, Math.round((y1 - y0) / .17)), cheek = 0, skirt = 0 } = {}) {
      for (let i = 0; i < n; i++) { const y = lerp(y1, y0, (i + 1) / (n + 1)), a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n); K.box(x0, x1, y0 - skirt, y, a, c, hex, 'st', i % 2 ? .95 : 1.05); }
      for (const x of [x0, x1]) {
        const s = x === x0 ? -1 : 1, a = Math.min(x, x + s * (cheek || .02)), c = Math.max(x, x + s * (cheek || .02));
        for (const e of [a, c]) K.q([e, y0 - skirt, z0], [e, y0 - skirt, z1], [e, y0 + .1, z1], [e, y1, z0], hex, .85);
        K.q([a, y0 + .1, z1], [c, y0 + .1, z1], [c, y1, z0], [a, y1, z0], hex, 1.06); K.q([a, y0 - skirt, z1], [c, y0 - skirt, z1], [c, y0 + .1, z1], [a, y0 + .1, z1], hex);
      }
    },
    /** Squared or rubble stone courses on a wall face of width w, inside face(). */
    masonry(w, h, { base = 0, course = .45, len = .9, hex = '#9b958a', joint = '#6d685f', relief = .05 } = {}) {
      K.q([0, base, 0], [w, base, 0], [w, base + h, 0], [0, base + h, 0], joint, .8);
      const rows = Math.max(1, Math.round(h / course)), rh = h / rows, jit = K.jitter; K.jitter = .17;
      for (let r = 0; r < rows; r++) {
        const n = Math.max(1, Math.round(w / len)); let x = 0;
        for (let i = 0; i < n; i++) {
          const x1 = i === n - 1 ? w : (i + 1) * w / n + (rng() - .5) * len * .5, y0 = base + r * rh, g = .025, o = relief * (.6 + rng() * .8);
          K.q([x + g, y0 + g, o], [x1 - g, y0 + g, o], [x1 - g, y0 + rh - g, o], [x + g, y0 + rh - g, o], hex); x = x1;
        }
      }
      K.jitter = jit;
    },
    /** Tiled roof slope. e(u) and r(u) give the eave and ridge points for u in 0..1. */
    slope(e, r, width, { sag = .1, pitch = .34, segs = 4, hex = '#4a5058', lift = .075, eave = '#33383e', lo = false } = {}) {
      const n = Math.max(2, Math.round(width / pitch)), P = (u, t, l) => { const p = mix(e(u), r(u), t); return [p[0], p[1] - sag * 4 * t * (1 - t) + l, p[2]]; };
      for (let i = 0; i < n; i++) {
        const u0 = i / n, u1 = (i + .46) / n, u2 = (i + .73) / n, u3 = (i + 1) / n, tone = .86 + rng() * .3;
        for (let s = 0; s < segs; s++) {
          const a = s / segs, c = (s + 1) / segs, k = tone * (.94 + rng() * .12);
          if (lo) { const m = (u0 + u3) / 2; K.q(P(u0, a, 0), P(m, a, lift * 1.6), P(m, c, lift * 1.6), P(u0, c, 0), hex, k * 1.1); K.q(P(m, a, lift * 1.6), P(u3, a, 0), P(u3, c, 0), P(m, c, lift * 1.6), hex, k * .84); continue; }
          K.q(P(u0, a, 0), P(u1, a, 0), P(u1, c, 0), P(u0, c, 0), hex, k * .74);
          K.q(P(u1, a, 0), P(u2, a, lift), P(u2, c, lift), P(u1, c, 0), hex, k * 1.12);
          K.q(P(u2, a, lift), P(u3, a, 0), P(u3, c, 0), P(u2, c, lift), hex, k);
        }
        if (lo) { K.q(P(u0, 0, -.12), P(u3, 0, -.12), P(u3, 0, .06), P(u0, 0, .06), '#5d6163'); continue; }
        K.q(P(u0, 0, -.1), P(u1, 0, -.13), P(u1, 0, .01), P(u0, 0, .01), eave, 1.2);
        K.q(P(u1, 0, -.08), P(u3, 0, -.08), P(u3, 0, .0), P(u2, 0, lift + .02), '#7b7d7c', 1.05);
      }
    },
    /** Boarding under a slope, kept below its sag. */
    soffit(e, r, a, c, sag, hex) {
      const T = [0, .25, .6, 1], P = (u, t) => mixY(mix(e(u), r(u), t), -.15 - sag * 4 * t * (1 - t) - .05 * t);
      for (let i = 0; i < 3; i++) K.q(P(a, T[i]), P(a, T[i + 1]), P(c, T[i + 1]), P(c, T[i]), hex, .5);
    },
    /** Gable roof with its ridge on x. */
    gable({ hx, hz, eave, ridge, upEnd = .22, sag = .12, pitch = .34, segs = 4, hex, rafters = .5, under = '#6d4a35', rafter = '#5b7a68', board = '#7c3a2b', wall = null, ridgeHex = '#3a3f45', ridgeH = .34, wallX = hx - .9, plate = 0, lo = false }) {
      const curve = u => (2 * u - 1) ** 2, X = u => (2 * u - 1) * hx;
      for (const s of [-1, 1]) {
        const e = u => [X(s > 0 ? u : 1 - u), eave + upEnd * curve(u) ** 1.5, s * hz], r = u => [X(s > 0 ? u : 1 - u), ridge + upEnd * .5 * curve(u), 0];
        K.slope(e, r, hx * 2, { sag, pitch, segs, hex, lo });
        for (const [a, c] of [[0, .5], [.5, 1]]) K.soffit(e, r, a, c, sag, under);
        if (rafters) { const n = Math.round(hx * 2 / rafters); for (let i = 0; i <= n; i++) { const u = lerp(.012, .988, i / n), p = e(u), q = r(u), t = .42; K.beam([p[0], p[1] - .2, p[2] - s * .1], mixY(mix(p, q, t), -.24 - sag * 4 * t * (1 - t)), .11, .11, rafter, .85, segs > 3); } }
      }
      for (const s of [-1, 1]) {
        const top = ridge + upEnd * .5, low = eave + upEnd, x = s * (hx - .04);
        for (const z of [-1, 1]) { K.beam([x, low - .28, z * hz * .98], [x, top - .32, 0], .09, .42, board); K.beam([s * (hx - .1), low + .12, z * hz], [s * (hx - .1), top + .06, 0], .26, .2, ridgeHex); }
        if (wall) K.t([s * wallX, plate || low - .2, -hz * .82], [s * wallX, plate || low - .2, hz * .82], [s * wallX, top - .25, 0], wall, .8);
      }
      const n = 8; for (let i = 0; i < n; i++) { const p = t => [lerp(-hx, hx, t), ridge + upEnd * .5 * (2 * t - 1) ** 2 + ridgeH / 2, 0]; K.beam(p(i / n), p((i + 1) / n), .3, ridgeH, ridgeHex); K.beam(mixY(p(i / n), ridgeH / 2 + .05), mixY(p((i + 1) / n), ridgeH / 2 + .05), .2, .1, '#4d5359'); }
      for (const s of [-1, 1]) K.box(s * hx - .17, s * hx + .17, ridge + upEnd * .5, ridge + upEnd * .5 + ridgeH + .28, -.17, .17, ridgeHex);
    },
    /** Hip and gable roof with its ridge on x. */
    paljak({ hx, hz, eave, ridge, rx = hx - hz * .62, corner = .55, sag = .16, pitch = .34, segs = 4, hex, rafters = .5, rafter = '#5b7a68', under = '#6d4a35', board = '#7c3a2b', ridgeHex = '#3a3f45', lo = false }) {
      const g = .5, gz = hz * (1 - g), gy = lerp(eave, ridge, .42), up = v => corner * Math.abs(v) ** 3;
      for (const s of [-1, 1]) {
        const e = u => { const v = 2 * u - 1; return [v * hx * s, eave + up(v), s * hz]; }, m = u => { const v = 2 * u - 1; return [v * rx * s, gy + up(v) * .25, s * gz]; };
        const r = u => { const v = 2 * u - 1; return [v * rx * s, ridge + .25 * v * v, 0]; };
        K.slope(e, m, hx * 2, { sag: sag * .5, pitch, segs: Math.ceil(segs / 2), hex, lo });
        K.slope(m, r, rx * 2, { sag: sag * .5, pitch: pitch * rx / hx, segs: Math.ceil(segs / 2), hex, eave: hex, lo });
        const he = u => { const v = 2 * u - 1; return [s * hx, eave + up(v), -v * hz * s]; }, hm = u => { const v = 2 * u - 1; return [s * rx, gy + up(v) * .25, -v * gz * s]; };
        K.slope(he, hm, hz * 2, { sag: sag * .5, pitch, segs: Math.ceil(segs / 2), hex, lo });
        for (const [f, w] of [[e, m], [he, hm]]) {
          for (const [a, c] of [[0, .25], [.25, .75], [.75, 1]]) K.soffit(f, w, a, c, sag * .5, under);
          const L = f === e ? hx * 2 : hz * 2, n = Math.round(L / rafters);
          for (let i = 0; i <= n; i++) { const u = lerp(.01, .99, i / n), p = f(u), q = w(u); K.beam([p[0] * .985, p[1] - .2, p[2] * .985], mixY(mix(p, q, .75), -.27), .11, .11, rafter, .85); }
        }
        const x = s * (rx + .02), top = ridge + .25;
        K.t([x - s * .25, gy + corner * .2, gz], [x - s * .25, gy + corner * .2, -gz], [x - s * .25, top - .2, 0], board, .8);
        for (const z of [-1, 1]) {
          K.beam([x, gy + corner * .25 + .12, z * gz], [x, top + .06, 0], .26, .26, ridgeHex);
          K.beam([x, gy + corner * .25 + .1, z * gz], [s * hx, eave + corner + .1, z * hz], .26, .24, ridgeHex);
        }
        K.box(s * rx - .18, s * rx + .18, ridge + .2, ridge + .85, -.17, .17, ridgeHex);
      }
      for (let i = 0; i < 8; i++) { const p = t => [lerp(-rx, rx, t), ridge + .25 * (2 * t - 1) ** 2 + .18, 0]; K.beam(p(i / 8), p((i + 1) / 8), .3, .38, ridgeHex); }
    },
    /** Thatch over a closed or open centre line; the section is a soft hump with a thick shaggy edge. */
    thatch(line, half, eave, rise, { closed = false, hex = '#b39a67', rope = true, bands = 5, inner = half } = {}) {
      const N = line.length, dir = i => { const g = j => closed ? line[(j + N) % N] : line[Math.max(0, Math.min(N - 1, j))], a = g(i - 1), c = g(i + 1), p = g(i); const n1 = nrm(p, c), n2 = nrm(a, p); if (c === p) return n2; if (a === p) return n1; const m = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(...m) || 1, d = (m[0] * n1[0] + m[1] * n1[1]) / l; return [m[0] / l / Math.max(.45, d), m[1] / l / Math.max(.45, d)]; };
      const sec = []; for (let j = -bands; j <= bands; j++) { const v = j / bands; sec.push([v, rise * Math.pow(Math.cos(v * Math.PI / 2 * .93), .8)]); }
      const ring = line.map((p, i) => { const n = dir(i); return sec.map(([v, h]) => { const w = v < 0 ? inner : half; return [p[0] + n[0] * v * w, eave + h + (rng() - .5) * .06, p[1] + n[1] * v * w]; }); });
      const S = closed ? N : N - 1, low = p => [p[0], eave - .32 + (rng() - .5) * .07, p[2]];
      for (let i = 0; i < S; i++) {
        const a = ring[i], c = ring[(i + 1) % N];
        for (let j = 0; j < sec.length - 1; j++) K.q(a[j], c[j], c[j + 1], a[j + 1], hex, .82 + .22 * (1 - Math.abs(sec[j][0])) + (j % 2 ? .07 : 0));
        for (const j of [0, sec.length - 1]) { K.q(low(a[j]), low(c[j]), c[j], a[j], '#7f6a44', .8); }
        K.q(low(a[0]), low(c[0]), low(c[sec.length - 1]), low(a[sec.length - 1]), '#6a553a', .5);
        if (rope) for (const v of [-.62, .62]) { const j = Math.round((v + 1) * bands); K.beam(mixY(a[j], .05), mixY(c[j], .05), .05, .05, '#8b7548', .8); }
        if (rope && i % 2 === 0) for (let j = 0; j < sec.length - 1; j++) K.beam(mixY(a[j], .045), mixY(a[j + 1], .045), .045, .045, '#8b7548', .75);
      }
      if (!closed) for (const e of [ring[0], ring[N - 1]]) { const m = e[bands]; for (let j = 0; j < sec.length - 1; j++) K.t([m[0], eave - .32, m[2]], e[j], e[j + 1], '#8d774b', .8); for (const j of [0, sec.length - 1]) K.t([m[0], eave - .32, m[2]], low(e[j]), e[j], '#7f6a44', .8); }
    },
    /** Small broadleaf or conifer mass, enough for a yard corner. */
    tree(x, y, z, h, r, { hex = '#4a6b38', trunk = '#5d4a3a', pine = false } = {}) {
      K.cyl(x, z, y - .4, y + h * .5, r * .1 + .05, r * .06 + .03, 6, trunk, { cap: false });
      const layers = pine ? [[.2, 1, .24], [.34, .86, .23], [.48, .7, .22], [.62, .52, .2], [.76, .34, .25]] : [[.35, .62, .16], [.48, 1, .22], [.68, .82, .2], [.85, .42, .15]];
      if (pine) for (const [f, w, t] of layers) K.cyl(x, z, y + h * f, y + h * (f + t), r * w, .05, 8, hex, { cap: false, under: true, off: rng() * 3, k: .85 + rng() * .3 });
      else for (let i = 0; i < layers.length - 1; i++) { const [f, w] = layers[i], [f2, w2] = layers[i + 1]; K.cyl(x, z, y + h * f, y + h * f2, r * w, r * w2, 9, hex, { cap: i === layers.length - 2, under: i === 0, off: i * .3, k: .8 + i * .16 }); }
    },
    rail(points, h, hex, { step = 1.6, bars = 3, r = .04 } = {}) {
      for (let i = 1; i < points.length; i++) {
        const p = points[i - 1], q = points[i], L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(L / step));
        for (let b2 = 1; b2 <= bars; b2++) K.beam(mixY(p, h * b2 / bars), mixY(q, h * b2 / bars), r * (b2 === bars ? 1.6 : 1), r * (b2 === bars ? 1.6 : 1), hex);
        for (let j = 0; j <= n; j++) { const m = mix(p, q, j / n); K.box(m[0] - r, m[0] + r, m[1], m[1] + h, m[2] - r, m[2] + r, hex, 'nsew'); }
      }
    },
    triangles: () => b.buckets.reduce((n, k) => n + k.idx.length / 3, 0),
    async save(id) {
      const r = await exportHeritageGlb(b, { prefix: id, outPath: path.join(ROOT, 'public/models/heroes', id + '.glb') });
      console.log(id, r.triangles, 'triangles, top', r.maxY.toFixed(2));
    },
  };
  return K;
}
const mixY = (p, y) => [p[0], p[1] + y, p[2]];
function nrm(a, c) { const d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d) || 1; return [-d[1] / l, d[0] / l]; }

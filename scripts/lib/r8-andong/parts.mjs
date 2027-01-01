// Shared helpers for the photo-matched fronts of the Andong area: stroke lettering for public place
// names, flat faces with holes on a wall edge, and irregular cells for crackle and rubble stone.
import { ShapeUtils, Vector2 } from 'three';

// Strokes of the letter parts in a unit box, y up.
const ring = (x, y, r) => Array.from({ length: 9 }, (_, i) => [x + Math.cos(i / 4 * Math.PI) * r, y + Math.sin(i / 4 * Math.PI) * r]);
const CON = {
  ㄱ: [[[0, 1], [1, 1], [.85, 0]]], ㄴ: [[[0, 1], [0, 0], [1, 0]]], ㄷ: [[[1, 1], [0, 1], [0, 0], [1, 0]]], ㄹ: [[[0, 1], [1, 1], [1, .5], [0, .5], [0, 0], [1, 0]]],
  ㅁ: [[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]], ㅂ: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, .5], [1, .5]]], ㅅ: [[[.5, 1], [.5, .7], [0, 0]], [[.5, .7], [1, 0]]], ㅈ: [[[0, 1], [1, 1]], [[.5, 1], [0, 0]], [[.5, .7], [1, 0]]], ㅇ: [ring(.5, .5, .5)],
};
const I = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], V = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], F = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
function syllable(ch) {
  const n = ch.charCodeAt(0) - 0xac00, i = I[n / 588 | 0], v = V[(n % 588) / 28 | 0], f = F[n % 28], y = f ? .44 : 0, out = [];
  const put = (c, x0, x1, y0, y1) => CON[c].forEach(l => out.push(l.map(([a, b]) => [x0 + (x1 - x0) * a, y0 + (y1 - y0) * b])));
  if ('ㅏㅣㅓㅕ'.includes(v)) { put(i, .08, .54, y + (f ? .08 : .2), .95); out.push([[.78, 1], [.78, y]]); if (v === 'ㅏ') out.push([[.78, y + (1 - y) * .5], [.98, y + (1 - y) * .5]]); if (v === 'ㅕ') for (const k of [.4, .68]) out.push([[.58, y + (1 - y) * k], [.78, y + (1 - y) * k]]); }
  else if (v === 'ㅘ') { put(i, .06, .56, y + .3, .95); out.push([[.32, y + .26], [.32, y + .1]], [[.02, y + .08], [.66, y + .08]], [[.8, 1], [.8, y]], [[.8, y + .3], [.98, y + .3]]); }
  else { const h = y + (1 - y) * .32; put(i, .2, .8, h + (v === 'ㅗ' ? .2 : .05), .97); out.push([[.03, h - (v === 'ㅗ' ? .06 : 0)], [.97, h - (v === 'ㅗ' ? .06 : 0)]]); out.push(v === 'ㅗ' ? [[.5, h + .15], [.5, h - .06]] : [[.5, h], [.5, h - (f ? .12 : .24)]]); }
  if (f) put(f, .2, .8, 0, .3);
  return out;
}
/** Place name on a plane: put(x, y) gives the 3D point, x from the middle of the line. */
export function lettering(b, text, size, put, normal, hex, { w = .055, gap = .14, bucket = 0 } = {}) {
  const total = text.length * size * (1 + gap) - size * gap;
  [...text].forEach((ch, i) => { if (ch === ' ') return; const x0 = -total / 2 + i * size * (1 + gap);
    for (const l of syllable(ch)) for (let k = 0; k + 1 < l.length; k++) {
      const p = l[k].map(v => v * size), q = l[k + 1].map(v => v * size), n = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / n * w * size, (q[1] - p[1]) / n * w * size];
      const c = [[p[0] - e[0] - e[1], p[1] - e[1] + e[0]], [q[0] + e[0] - e[1], q[1] + e[1] + e[0]], [q[0] + e[0] + e[1], q[1] + e[1] - e[0]], [p[0] - e[0] + e[1], p[1] - e[1] - e[0]]];
      b.pushQuad(bucket, ...c.map(([x, y]) => put(x0 + x, y)), hex, normal);
    } });
}

/** Flat polygon with holes on a wall: pts are [s, y], put(s, y) gives the 3D point. */
export function face(b, pts, put, normal, hex, holes = [], bucket = 0) { // hex may be a function of the triangle number
  let n = 0;
  const all = [pts, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(pts.map(p => new Vector2(...p)), holes.map(h => h.map(p => new Vector2(...p))))) b.pushTri(bucket, ...t.map(i => put(...all[i])), hex.call ? hex(n++) : hex, normal);
}

/** Voronoi cells of the points, shrunk by `gap`, cut to a box. */
export function cells(points, box, gap = .05) {
  const [x0, y0, x1, y1] = box;
  return points.map((p, i) => {
    let poly = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    points.forEach((q, j) => { if (i === j || Math.hypot(q[0] - p[0], q[1] - p[1]) > 6) return;
      const n = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...n), d = l / 2 - gap, f = v => ((v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]) / l - d, out = [];
      poly.forEach((a, k) => { const c = poly[(k + 1) % poly.length], u = f(a), w = f(c); if (u <= 0) out.push(a); if (u * w < 0) out.push([a[0] + (c[0] - a[0]) * u / (u - w), a[1] + (c[1] - a[1]) * u / (u - w)]); }); poly = out; });
    return poly;
  });
}

/** Wall of fitted boulders on an edge: dark joints, each stone a facet with bevelled rim. top(s) is the wall height. */
export function boulders(b, e, { y0, top, size = .62, hex = 0xa39b8f, seed = 1, depth = .13, joint = 0x6d6457, rng, tone }) {
  const T = Array.from({ length: 9 }, (_, i) => e.len * i / 8), N = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), P = o => (s, y) => e.p(s, y, o);
  face(b, [[0, y0], [e.len, y0], ...T.slice().reverse().map(s => [s, top(s)])], P(0), N, joint);
  const pts = [], H = Math.max(...T.map(top)), rows = Math.round((H - y0) / (size * .8)); for (let r = 0; r < rows; r++) { const y = y0 + (r + .5) * (H - y0) / rows, n = Math.round(e.len / size * (.8 + rng() * .35)); for (let c = 0; c < n; c++) pts.push([(c + .5 + (rng() - .5) * .5) * e.len / n, y + (rng() - .5) * size * .4]); }
  cells(pts, [0, y0, e.len, H], .014).forEach(c => { if (c.length < 3) return; c = c.map(([s, y]) => [s, Math.min(y, top(s) + .04)]); const m = [0, 1].map(k => c.reduce((s, p) => s + p[k], 0) / c.length); if (m[1] > top(m[0]) - .06 || c.every(p => p[1] > top(p[0]) - .1)) return;
    const q = c.map(p => [m[0] + (p[0] - m[0]) * .74, m[1] + (p[1] - m[1]) * .74]), o = depth * (.7 + rng() * .6), h = tone(hex, .8 + rng() * .36);
    face(b, q, P(o), N, h); c.forEach((p, i) => { const j = (i + 1) % c.length, u = [(p[0] + c[j][0]) / 2 - m[0], (p[1] + c[j][1]) / 2 - m[1]], l = Math.hypot(...u) || 1, out = e.p(u[0] / l, 0, .8).map((v, k) => v - e.p(0, 0, 0)[k]); out[1] = u[1] / l; b.pushQuad(0, P(.01)(...p), P(.01)(...c[j]), P(o)(...q[j]), P(o)(...q[i]), tone(h, .9 + .12 * u[1] / l), out); }); });
}

/** Flat fitted rubble in pale mortar on an edge, cheaper than boulders. */
export function rubble(b, e, { y0, y1, size = .75, row = .5, hexes = [0x7f7a72, 0x9c8e78], mortar = 0xb0a58c, gap = .04, rng, tone }) {
  const P = (s, y) => e.p(s, y, .025), N = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]), pts = [], R = Math.max(1, Math.round((y1 - y0) / row)), n = Math.round(e.len / size);
  e.quad(b, 0, e.len, y0, y1, 0, mortar);
  for (let r = 0; r < R; r++) for (let c = 0; c < n; c++) pts.push([(c + .3 + (rng() - .5) * .6 + (r % 2) * .4) * e.len / n, y0 + (r + .5 + (rng() - .5) * .45) * (y1 - y0) / R]);
  cells(pts, [.02, y0, e.len - .02, y1 - .02], gap).forEach(c => c.length > 2 && face(b, c, P, N, tone(hexes[rng() * hexes.length | 0], .82 + rng() * .34)));
}

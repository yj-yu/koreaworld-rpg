// Main hall of Songnimsa after the written description in the Encyclopedia of Korean Culture
// (https://encykorea.aks.ac.kr/Article/E0073302): five bays, the end ones narrow; middle bay of four
// leaves, two square lattice doors between fixed flower lattices; three diagonal lattice leaves beside
// it, one square lattice leaf at each end; brackets between the posts except in the end bays, none on the sides.
import { addQuad } from '../leveled-kit.mjs';
import { giwaRoof, outEdges, tone } from '../r7-new/hanok.mjs';
import { walls4, P } from '../r7-new/temple.mjs';

const clip = (s0, s1, y0, y1, c, k) => { // line y = c + k s inside a rectangle
  const pts = [[s0, c + k * s0], [s1, c + k * s1], [(y0 - c) / k, y0], [(y1 - c) / k, y1]].filter(([s, y]) => s >= s0 - 1e-6 && s <= s1 + 1e-6 && y >= y0 - 1e-6 && y <= y1 + 1e-6).sort((a, b) => a[0] - b[0]);
  return pts.length > 1 ? [pts[0], pts.at(-1)] : null;
};
/** One door leaf: frame, dado board, paper, and its lattice up close. */
function leaf({ b, d }, e, s0, s1, y0, y1, kind, pal, dado = .27) {
  const f = .085, hip = y0 + (y1 - y0) * dado, bar = tone(pal.door, .78), a = s0 + f, c = s1 - f, lo = hip + f, hi = y1 - f;
  e.quad(b, s0, s1, y0, y1, -.05, pal.paper); e.quad(b, s0, s1, y0, hip, -.03, pal.door);
  for (const [u, v] of [[s0 + .012, a], [c, s1 - .012]]) e.quad(b, u, v, y0, y1, 0, pal.door);
  for (const [u, v] of [[y0, y0 + f], [hip, lo], [hi, y1]]) e.quad(b, a, c, u, v, 0, pal.door);
  e.quad(d, a + .06, c - .06, y0 + f + .06, hip - .06, -.015, tone(pal.door, 1.14));
  const w = .022, nx = Math.max(3, Math.round((c - a) / .19));
  if (kind === 'square') {
    for (let k = 1; k < nx; k++) { const s = a + (c - a) * k / nx; e.quad(d, s - w / 2, s + w / 2, lo, hi, -.02, bar); }
    const ny = Math.round((hi - lo) / .2); for (let k = 1; k < ny; k++) { const y = lo + (hi - lo) * k / ny; e.quad(d, a, c, y - w / 2, y + w / 2, -.018, bar); }
    return;
  }
  const gap = .31, h = w * .7;
  for (const k of [1, -1]) for (let t = Math.ceil((lo - Math.max(k * a, k * c)) / gap) * gap; t < hi - Math.min(k * a, k * c); t += gap) {
    const l = clip(a, c, lo, hi, t, k); if (!l || l[1][0] - l[0][0] < .05) continue;
    const [[p, q], [u, v]] = l; d.pushQuad(0, e.p(p, q - h, -.02), e.p(u, v - h, -.02), e.p(u, v + h, -.02), e.p(p, q + h, -.02), bar);
  }
  if (kind === 'flower') for (let y = lo + .2, r = 0; y < hi - .1; y += .31, r++) for (let s = a + .16 + (r % 2) * .155; s < c - .08; s += .31) {
    const m = .075; d.pushQuad(0, e.p(s - m, y, -.012), e.p(s, y + m, -.012), e.p(s + m, y, -.012), e.p(s, y - m, -.012), r % 2 ? 0x8c5243 : 0x9c8350);
  }
}

export function mainHall(L, { xs, zs, y0, colH, br, over, rise, pal, r }) {
  const { b, d } = L, wx = xs.at(-1), wz = zs.at(-1), y1 = y0 + colH, head = .42, X = wx + over * .8, Z = wz + over, f = t => .6 * t + .4 * t * t;
  walls4(L, { xs, zs, y0, y1, r, head, pal, sides: { front: 'open', right: ['wall', 'wall', 'door'], left: ['door', 'wall', 'wall'], back: 'wall' }, leaves: 2, lattice: 'plain' });
  const e = outEdges(-wx, wx, -wz, wz)[0], top = y1 - head, plan = [['square'], ['cross', 'cross', 'cross'], ['flower', 'square', 'square', 'flower'], ['cross', 'cross', 'cross'], ['square']];
  plan.forEach((kinds, i) => {
    let s0 = xs[i] + wx + r * .75, s1 = xs[i + 1] + wx - r * .75; e.quad(b, s0, s1, y0, y0 + .24, .06, pal.post);
    if (kinds.length === 1) { // one leaf between plaster strips
      const m = (s0 + s1) / 2, h = .6; for (const [a, c] of [[s0, m - h - .1], [m + h + .1, s1]]) e.quad(b, a, c, y0 + .24, top, -.05, pal.plaster);
      for (const a of [m - h - .1, m + h]) e.quad(b, a, a + .1, y0 + .24, top, .02, pal.post); s0 = m - h; s1 = m + h;
    }
    kinds.forEach((k, j) => leaf(L, e, s0 + (s1 - s0) * j / kinds.length, s0 + (s1 - s0) * (j + 1) / kinds.length, y0 + .24, top, k, pal));
  });
  // Brackets: on every post, and between posts only in the three middle bays.
  const y2 = y1 + br, drop = Math.min(br * .5, .8 * rise * .72 / Z + .05), yo = y2 - drop, out = .8, tones = [pal.green, pal.blue];
  outEdges(-wx, wx, -wz, wz).forEach((q, i) => {
    q.quad(b, 0, q.len, y1 + .06, y2, .02, pal.cream); if (i % 2) return;
    const at = [xs[0], xs[1], xs[1] + (xs[2] - xs[1]) / 3, xs[1] + (xs[2] - xs[1]) * 2 / 3, xs[2], xs[2] + (xs[3] - xs[2]) / 3];
    [...at, ...at.map(x => -x)].map(x => x + wx).forEach((s, n) => {
      const c = tones[n % 2], w = .4, A = [s - w * .4, s + w * .4], B = [s - w, s + w], g = y1 + .06;
      b.pushQuad(0, q.p(A[0], g, .06), q.p(A[1], g, .06), q.p(B[1], yo, out), q.p(B[0], yo, out), c);
      for (const k of [0, 1]) { b.pushTri(0, q.p(A[k], g, .02), q.p(A[k], g, .06), q.p(B[k], yo, out), tone(c, .8)); b.pushTri(0, q.p(A[k], g, .02), q.p(B[k], yo, out), q.p(B[k], y2, .02), tone(c, .8)); }
      if (!i) for (let j = 1; j <= 3; j++) { const t = j / 3.4, o = .16 + (out - .06) * t, y = g + (br - drop) * t, h = w * (1.15 + .2 * j); q.quad(d, s - h, s + h, y - .06, y + .08, o, [pal.red, pal.ochre, pal.greenDark][j - 1]); }
      if (!i) q.quad(d, s - w * .4, s + w * .4, yo - .26, yo - .07, out + .03, pal.ochre);
    });
  });
  // Plain side: a beam and king post on plaster in place of brackets.
  for (const i of [1, 3]) { const q = outEdges(-wx, wx, -wz, wz)[i]; q.quad(b, .3, q.len - .3, y1 + .5, y1 + .8, .08, pal.post); for (const s of [q.len / 2 - 1.8, q.len / 2 + 1.8]) q.quad(b, s - .14, s + .14, y1 + .06, y2, .06, pal.post); }
  const y = y2 + .34 - rise * f((Z - wz) / Z) + .02;
  const roof = giwaRoof(L, { X, Z, y, h: rise, wx, wz, kind: 'matbae', nu: 6, gap: 1.2, lift: .35, flat: true, soffit: pal.soffit, rafter: pal.rafter, gable: pal.board, rafters: 2.6, ridgeH: .42, ribW: .11, ornament: .35 });
  const p = 1.3, a = y1 - .15, c = y1 + .75, o = wz + .64;
  addQuad(b, [-p, a, o], [p, a, o], [p, c, o + .22], [-p, c, o + .22], pal.ochre); addQuad(b, [-p + .1, a + .1, o + .05], [p - .1, a + .1, o + .05], [p - .1, c - .1, o + .24], [-p + .1, c - .1, o + .24], P.plaque);
  b.pushQuad(0, [-p, a, o], [p, a, o], [p, a, o - .25], [-p, a, o - .25], pal.red, [0, -1, 0]);
  return roof;
}
/** Close the gable ends of a light hall: plaster, tie beam and posts up to the gable plate. */
export function gableEnds({ b }, X, zs, y0, y1, { wood, plaster }) {
  outEdges(-X, X, zs[0], zs.at(-1)).forEach((e, i) => {
    if (i % 2 === 0) return;
    e.quad(b, 0, e.len, y0, y1, 0, plaster); e.bar(b, 0, e.len, y1 - .24, y1, 0, .09, wood);
    for (const z of zs) { const s = z - zs[0]; e.quad(b, Math.max(0, s - .15), Math.min(e.len, s + .15), y0, y1 - .24, .06, wood); }
    e.quad(b, e.len / 2 - .13, e.len / 2 + .13, y1, y1 + 1.5, .03, wood);
  });
}

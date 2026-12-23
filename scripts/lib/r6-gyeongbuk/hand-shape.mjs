// A naturalistic open hand as a smooth distance field, meshed with cells that are taller than wide.
// Unit hand: x across (thumb side +), y up from the crease of the wrist at .05 to the finger tips at about .69, the arm runs down below 0, z toward the palm side.
import { hexToLinear } from '../leveled-kit.mjs';

const deg = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
/** Round cone like capsule from a to b with radii r0 and r1, flattened by fz in z. */
function capsule(p, a, b, r0, r1, fz = 1) {
  const pa = [p[0] - a[0], p[1] - a[1], (p[2] - a[2]) / fz], ba = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / fz];
  const t = Math.max(0, Math.min(1, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)));
  return Math.hypot(pa[0] - ba[0] * t, pa[1] - ba[1] * t, pa[2] - ba[2] * t) - mix(r0, r1, t);
}
// Knuckle place, phalanx lengths, sideways lean, bend toward the palm at each joint, radius.
const FINGERS = [
  { at: [.1, .35, .01], len: [.14, .085, .066], lean: 9, bend: [16, 15, 10], r: .05 },
  { at: [-.012, .36, 0], len: [.155, .092, .07], lean: 1, bend: [13, 15, 10], r: .052 },
  { at: [-.122, .345, .002], len: [.15, .088, .07], lean: -4, bend: [15, 16, 11], r: .05 },
  { at: [-.214, .305, .012], len: [.14, .085, .064], lean: -9, bend: [18, 17, 11], r: .044 },
].map(f => { let p = f.at, a = 0; const pts = [p]; f.len.forEach((l, i) => { a += f.bend[i] * deg; const s = f.lean * deg; p = [p[0] + l * Math.sin(s), p[1] + l * Math.cos(s) * Math.cos(a), p[2] + l * Math.sin(a)]; pts.push(p); }); return { pts, r: f.r }; });
const THUMB = { pts: [[.11, .1, .03], [.2, .215, .075], [.252, .325, .11], [.235, .425, .15]], r: [.07, .064, .058, .046] };

export function handField(p) {
  // Palm: four metacarpals melted together, thumb ball and little finger side pad.
  let d = 9; for (const [i, f] of FINGERS.entries()) d = smin(d, capsule(p, [f.pts[0][0] * .66, .1, 0], f.pts[0], .07, .058, .92), .075);
  d = smin(d, capsule(p, [0, -.55, -.006], [-.008, .05, 0], .182, .152, .82), .1);
  d = smin(d, capsule(p, [.09, .13, .06], [.15, .2, .07], .068, .058), .08);
  d = smin(d, capsule(p, [-.13, .13, .05], [-.18, .25, .045], .06, .05), .08);
  let t = 9; for (let i = 0; i < 3; i++) t = smin(t, capsule(p, THUMB.pts[i], THUMB.pts[i + 1], THUMB.r[i], THUMB.r[i + 1]), .02);
  d = smin(d, t, .06);
  let g = 9; for (const { pts, r } of FINGERS) { let f = 9; for (let i = 0; i < 3; i++) { f = smin(f, capsule(p, pts[i], pts[i + 1], r * (1 - i * .07), r * (.93 - i * .07)), .012); if (i) f = smin(f, Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]) - r * (1.03 - i * .07), .03); } g = Math.min(g, f); }
  return smin(d, g, .045);
}

// Level heights: wide steps over the palm, close ones at the finger tips.
function rows(y, c) { const out = [y]; while (y < .8) { y += y < 0 ? c * 3 : y < .3 ? c * 1.6 : c; out.push(y); } return out; }

/** Mesh of the hand. put(p) turns a unit point into model metres, side -1 mirrors. */
export function addHand(b, put, turn, { cell = [.0345, .0335, .0345], base = 0, hex, tone }) {
  const lo = [-.36, base - .02, -.2], ys = rows(lo[1], cell[1]), n = [Math.ceil(.74 / cell[0]), ys.length - 1, Math.ceil(.58 / cell[2])], id = (i, j, k) => (k * (n[1] + 1) + j) * (n[0] + 1) + i;
  const P = (i, j, k) => [lo[0] + i * cell[0], ys[j], lo[2] + k * cell[2]], V = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1));
  for (let k = 0; k <= n[2]; k++) for (let j = 0; j <= n[1]; j++) for (let i = 0; i <= n[0]; i++) V[id(i, j, k)] = handField(P(i, j, k));
  const grad = p => { const e = 1e-3, g = [0, 1, 2].map(a => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return handField(q) - handField(r); }), l = Math.hypot(...g) || 1; return g.map(v => v / l); };
  const at = [], normals = [], colors = [], index = [], cellId = new Map();
  const vertex = (i, j, k) => {
    const key = id(i, j, k); if (cellId.has(key)) return cellId.get(key);
    const c = [0, 0, 0]; let m = 0;
    for (const a of [0, 1, 2]) for (const u of [0, 1]) for (const v of [0, 1]) { const o = [[0, u, v], [u, 0, v], [u, v, 0]][a], q = [...o]; q[a] = 1; const A = [i + o[0], j + o[1], k + o[2]], B = [i + q[0], j + q[1], k + q[2]], va = V[id(...A)], vb = V[id(...B)]; if (va < 0 === vb < 0) continue; const t = va / (va - vb), pa = P(...A), pb = P(...B); for (const w of [0, 1, 2]) c[w] += mix(pa[w], pb[w], t); m++; }
    let p = c.map(v => v / m); for (let r = 0; r < 4; r++) { const g = grad(p), d = handField(p) * .8; p = p.map((v, w) => v - g[w] * d); }
    const g = grad(p); at.push(put(p)); normals.push(turn(g)); colors.push(hexToLinear(tone(p, g, hex)));
    cellId.set(key, at.length - 1); return at.length - 1;
  };
  for (let k = 1; k < n[2]; k++) for (let j = 1; j < n[1]; j++) for (let i = 1; i < n[0]; i++) for (const a of [0, 1, 2]) {
    const q = [i, j, k]; q[a]++; const v0 = V[id(i, j, k)], v1 = V[id(...q)]; if (v0 < 0 === v1 < 0) continue;
    const [s, t] = [[1, 2], [2, 0], [0, 1]][a], c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => { const w = [i, j, k]; w[s] -= x; w[t] -= y; return vertex(...w); });
    index.push(c[0], c[1], c[2], c[0], c[2], c[3]);
  }
  b.pushIndexedMesh(0, at, normals, colors, index); return index.length / 3;
}

/** Bronze shading: darker in the folds and creases, nails and worn tops lighter. */
export function bronze({ dark = 0x3d3830, base = 0x6a5c48, light = 0x8b7c62, gulls = 0, streak = 0, foot = 0 } = {}) {
  const rgb = h => [h >> 16, h >> 8 & 255, h & 255], pack = c => c.reduce((s, v) => s << 8 | Math.max(0, Math.min(255, Math.round(v))), 0), lerp = (a, c, t) => a.map((v, i) => mix(v, c[i], t));
  return (p, g) => {
    // Openness: how fast the field grows away from the surface.
    const open = Math.max(0, Math.min(1, handField(p.map((v, i) => v + g[i] * .09)) / .09));
    let c = lerp(rgb(dark), rgb(base), open ** 1.4); c = lerp(c, rgb(light), Math.max(0, g[1]) * .45 * open);
    // Palm lines.
    if (g[2] > .3) for (const [x0, y0, x1, y1, q] of [[.1, .27, 0, .06, -.05], [.12, .28, -.14, .22, .03], [-.21, .24, .05, .31, -.02], [-.15, .05, .13, .06, 0]]) { const t = Math.max(0, Math.min(1, ((p[0] - x0) * (x1 - x0) + (p[1] - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2))), d = Math.hypot(p[0] - mix(x0, x1, t) - q * Math.sin(t * Math.PI), p[1] - mix(y0, y1, t)); if (d < .022) c = lerp(c, rgb(dark), .55 * (1 - d / .022)); }
    // Finger nails on the back of the last joint.
    for (const f of [...FINGERS, THUMB]) { const e = f.pts.at(-1), s = f.pts.at(-2), m = [0, 1, 2].map(i => mix(s[i], e[i], .82)); if (g[2] < -.35 && Math.hypot(p[0] - m[0], p[1] - m[1]) < .034) c = lerp(c, rgb(light), .6); }
    // Pale runs of rain and birds: strong at the tips, thin streaks down the palm and arm.
    if (gulls && p[1] > .44) c = lerp(c, rgb(0xbdbaa2), gulls * Math.min(1, (p[1] - .44) / .16) * (.75 + .25 * Math.max(0, g[1])));
    if (streak) { const w = Math.max(0, Math.sin(p[0] * 71 + Math.sin(p[0] * 23) * 3 + p[2] * 9)) ** 3; c = lerp(c, rgb(0xaab3a9), streak * w * Math.max(0, Math.min(1, (p[1] + .35) / .5)) * open); }
    if (foot && p[1] < -.32) c = lerp(c, rgb(0x4a3f31), foot * Math.min(1, (-.32 - p[1]) / .08));
    return pack(c);
  };
}

// Furniture and machines of the big terminals. Every piece is drawn once at three levels (near, standard, far) and copied by
// hub-build.js to all its places. Local frame: s to the right, y up, t away from the passenger, whose side is -t. Shapes and
// sizes follow what such machines share; no maker's mark is shown. Measures are estimates.
const { min, max, abs, cos, sin, hypot, round, sqrt, PI } = Math;
const linear = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255].map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
export const MATTE = 0, LIT = -1, SIGN = 3, METAL = 6, SATIN = 7; // how hub-build.js paints a corner; LIT gives its own light
const steel = 0xb9c0c4, dark = 0x24282c, black = 0x15181b, rubber = 0x2b2f33, white = 0xe9ebea, pale = 0xd2d6d8, screen = 0x1c4d6b, green = 0x57d69a, blue = 0x4fb4ff;

/** Collects the faces of one piece at one level: 2 near, 1 standard, 0 far. */
function maker(level) {
  const solid = { pos: [], col: [], uv: [], idx: [] }, clear = { pos: [], col: [], uv: [], idx: [] };
  let ox = 0, oy = 0, oz = 0, ca = 1, sa = 0;
  const shade = (n, y) => (.75 + .21 * n[1] + (n[2] < 0 ? .07 * -n[2] : -.05 * n[2]) + .045 * n[0]) * (.74 + .26 * min(1, max(0, y) / .55));
  function corner(g, p, n, c, m, uv) {
    const x = p[0] * ca - p[2] * sa + ox, z = p[0] * sa + p[2] * ca + oz, y = p[1] + oy, k = m === LIT || m === SIGN || g === clear ? 1 : shade(n, y);
    g.pos.push(x, y, z); for (let j = 0; j < 3; j++) g.col.push(round(sqrt(min(1, c[j] * k)) * 255)); g.col.push(m === LIT ? 0 : m);
    g.uv.push(uv ? round(uv[0] * 32767) : 0, uv ? round(uv[1] * 32767) : 0); return g.pos.length / 3 - 1;
  }
  const flat = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1; return n.map(e => e / l); };
  /** Four corners; ns one normal or four. */
  function quad(a, b, c, d, tone, m = MATTE, ns = null, uv = null, g = solid) {
    const k = typeof tone === 'number' ? linear(tone) : tone, n = ns || flat(a, b, c), each = Array.isArray(n[0]), p = [a, b, c, d];
    const i = p.map((q, j) => corner(g, q, each ? n[j] : n, k, m, uv && uv[j])); g.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]);
  }
  /** A box from y up, its edges cut by r when seen from near. */
  function box(x, y, z, w, h, d, tone, m = MATTE, r = .012) {
    const big = max(w, h, d); if (level < 2 && big < (level ? .12 : .45)) return;
    const X = w / 2, Z = d / 2, k = linear(tone); r = level > 1 && m !== LIT ? min(r, w / 3, h / 3, d / 3) : 0;
    const P = (i, e, f, axis) => { const v = [i * X, e > 0 ? h : 0, f * Z]; for (let j = 0; j < 3; j++) if (j !== axis) v[j] -= [i, e, f][j] * r; return [v[0] + x, v[1] + y, v[2] + z]; };
    const S = [-1, 1], N = (...n) => { const l = hypot(...n); return n.map(v => v / l); };
    for (const a of S) {
      quad(P(a, -1, -1, 0), P(a, -1, 1, 0), P(a, 1, 1, 0), P(a, 1, -1, 0), k, m, [a, 0, 0]); quad(P(-1, -1, a, 2), P(1, -1, a, 2), P(1, 1, a, 2), P(-1, 1, a, 2), k, m, [0, 0, a]);
      if (a > 0 || y > .3) quad(P(-1, a, -1, 1), P(1, a, -1, 1), P(1, a, 1, 1), P(-1, a, 1, 1), k, m, [0, a, 0]);
    }
    if (r) for (const a of S) for (const b of S) { // bevels: the upright edges and those of the top
      quad(P(a, -1, b, 0), P(a, 1, b, 0), P(a, 1, b, 2), P(a, -1, b, 2), k, m, N(a, .3, b)); if (b > 0) { quad(P(a, 1, -1, 0), P(a, 1, 1, 0), P(a, 1, 1, 1), P(a, 1, -1, 1), k, m, N(a * .6, 1, 0)); quad(P(-1, 1, a, 2), P(1, 1, a, 2), P(1, 1, a, 1), P(-1, 1, a, 1), k, m, N(0, 1, a * .6)); }
    }
  }
  /** An outline [z, y] drawn out along s from x0 to x1. smooth rounds the shade over its corners. */
  function run(pts, x0, x1, tone, m = MATTE, { smooth = false, open = false, caps = true } = {}) {
    if (level < 1 && pts.length > 8) pts = pts.filter((p, i) => pts.length === 20 ? i % 5 === 0 || i % 5 === 4 : i % 2 === 0); const n = pts.length, k = linear(tone); let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const o = area > 0 ? 1 : -1, N = i => { const a = pts[(i + n) % n], b = pts[(i + 1 + n) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [0, -(b[0] - a[0]) / l * o, (b[1] - a[1]) / l * o]; };
    const mix = (a, b) => { const v = a.map((e, j) => e + b[j]), l = hypot(...v) || 1; return v.map(e => e / l); };
    for (let i = 0; i < n - +open; i++) { const a = pts[i], b = pts[(i + 1) % n], e = N(i), u = smooth ? mix(N(i - 1), e) : e, v = smooth ? mix(e, N(i + 1)) : e; quad([x0, a[1], a[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x0, b[1], b[0]], k, m, [u, u, v, v]); }
    if (caps && !open) { const c = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]); for (const [x, e] of [[x0, -1], [x1, 1]]) for (let i = 0; i < n; i += 2) { const a = pts[i], b = pts[(i + 1) % n], q = pts[(i + 2) % n]; quad([x, c[1], c[0]], [x, a[1], a[0]], [x, b[1], b[0]], i + 1 < n ? [x, q[1], q[0]] : [x, b[1], b[0]], k, m, [e, 0, 0]); } }
  }
  const sides = r => level > 1 ? r > .3 ? 20 : r > .06 ? 12 : 8 : level ? r > .3 ? 10 : r > .06 ? 7 : 4 : r > .3 ? 6 : 4;
  /** A turned shape about the upright through (x, z): pts [radius, y]. */
  function turn(x, z, pts, tone, m = MATTE, n = sides(max(...pts.map(p => p[0]))), arc = [0, 2 * PI], sz = 1) {
    if (level < 1 && max(...pts.map(p => p[0])) < .06 && abs(pts[0][1] - pts[pts.length - 1][1]) < .8) return;
    const k = linear(tone); for (let i = 0; i + 1 < pts.length; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], l = hypot(r1 - r0, y1 - y0) || 1, up = (r0 - r1) / l, side = (y1 - y0) / l; if (r0 < 1e-4 && r1 < 1e-4) continue; for (let j = 0; j < n; j++) { const a = arc[0] + (arc[1] - arc[0]) * j / n, b = arc[0] + (arc[1] - arc[0]) * (j + 1) / n, p = (r, y, t) => [x + cos(t) * r, y, z + sin(t) * r * sz], u = [cos(a) * side, up, sin(a) * side], v = [cos(b) * side, up, sin(b) * side]; quad(p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r1, y1, a), k, m, [u, v, v, u]); } }
  }
  /** A bar along the points of a path. */
  function rod(path, r, tone, m = METAL) {
    if (level < 1 && r < .018 || level < 2 && r < .01) return; const n = level > 1 ? 7 : level ? 4 : 3, k = linear(tone);
    const rings = path.map((p, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], d = b.map((v, j) => v - a[j]), l = hypot(...d) || 1, w = d.map(v => v / l), e = abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let u = [e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]]; const q = hypot(...u); u = u.map(v => v / q); const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; return Array.from({ length: n }, (_, j) => { const t = j / n * 2 * PI, o = u.map((x, i) => x * cos(t) + v[i] * sin(t)); return [p.map((x, i) => x + o[i] * r), o]; }); });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j]; quad(a[0], b[0], c[0], d[0], k, m, [a[1], b[1], c[1], d[1]]); }
  }
  /** A flat face with writing, facing -t (out 1) or +t (-1), leaning back by lean. */
  function label(cell, x, y, z, w, h, out = 1, lean = 0) {
    const a = x - w / 2 * out, b = x + w / 2 * out, z1 = z + lean * out; quad([a, y, z], [b, y, z], [b, y + h, z1], [a, y + h, z1], 0xffffff, SIGN, [0, 0, -out], [[cell[0], cell[1]], [cell[2], cell[1]], [cell[2], cell[3]], [cell[0], cell[3]]]);
  }
  const glow = (x, y, z, w, h, tone, out = 1, lean = 0) => quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z + lean * out], [x - w / 2, y + h, z + lean * out], tone, LIT, [0, 0, -out]);
  const plate = (x, y, z, w, d, tone, m = MATTE) => { if (level > 1 || max(w, d) > .35) quad([x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], tone, m, [0, 1, 0]); };
  const glass = (a, b, c, d, tone = 0xc4dde2) => quad(a, b, c, d, tone, MATTE, [0, 0, 1], null, clear);
  const pane = (x, y, z, w, h, along = true) => along ? glass([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]) : glass([x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2]);
  /** The dark under a piece: hub-build.js softens it towards its rim. */
  const under = (x, z, w, d) => { if (level) quad([x - w / 2, .012, z - d / 2], [x + w / 2, .012, z - d / 2], [x + w / 2, .012, z + d / 2], [x - w / 2, .012, z + d / 2], 0, 2, [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], clear); };
  /** Draw with another origin and turn. */
  function at(x, y, z, a, draw) { const was = [ox, oy, oz, ca, sa], c = cos(a), n = sin(a); ox += x * ca - z * sa; oz += x * sa + z * ca; oy += y; [ca, sa] = [ca * c - sa * n, sa * c + ca * n]; draw(); [ox, oy, oz, ca, sa] = was; }
  return { level, near: level > 1, solid, clear, quad, box, run, turn, rod, label, glow, plate, pane, glass, under, at };
}
const round4 = (z0, z1, y0, y1, r, n = 4) => { const out = []; for (const [cz, cy, a] of [[z1 - r, y0 + r, -PI / 2], [z1 - r, y1 - r, 0], [z0 + r, y1 - r, PI / 2], [z0 + r, y0 + r, PI]]) for (let i = 0; i <= n; i++) out.push([cz + cos(a + i / n * PI / 2) * r, cy + sin(a + i / n * PI / 2) * r]); return out; };

// ---- things that stand on desks ----
/** A screen on its foot, seen from +t. */
const monitor = (g, x, y, z, w = .5, turn = 0, tone = 0x9fc9dd) => g.at(x, y, z, turn, () => {
  const h = w * .58; g.box(0, .13, 0, w, h, .03, dark, SATIN, .008); g.glow(0, .142, .0165, w - .024, h - .026, tone, -1);
  if (g.near) { g.glow(-w * .12, .142 + h * .62, .0172, w * .6, h * .2, 0xf5f8f9, -1); for (let i = 0; i < 3; i++) g.glow(-w * .1, .16 + i * h * .16, .0172, w * .64, .012, 0x2a6684, -1); g.box(0, .19, -.03, .09, .09, .04, dark); }
  g.rod([[0, 0, -.05], [0, .2, -.045]], .016, dark, SATIN); g.box(0, 0, -.03, .2, .012, .15, dark, SATIN, .005);
});
const keyboard = (g, x, y, z) => { if (!g.near) return; g.box(x, y, z, .4, .016, .13, 0x33383c, SATIN, .005); for (let i = 0; i < 4; i++) g.plate(x - .02, y + .0175, z - .045 + i * .03, .33, .02, 0x676e73); g.box(x + .27, y, z, .055, .025, .09, 0x33383c, SATIN, .01); };
const stool = (g, x, z, tone = 0x2d3338) => { g.turn(x, z, [[.26, .03], [.24, .07], [.035, .09], [.03, .42]], dark, SATIN); g.box(x, .42, z, .44, .07, .42, tone, MATTE, .025); g.box(x, .56, z + .2, .4, .34, .045, tone, MATTE, .02); };
/** Rounded pillar with a tilted touch screen: self check-in and bag drop. */
function terminal(g, look, words) {
  g.under(0, .05, .95, .85); g.box(0, 0, .06, .6, .05, .5, dark, SATIN, .02); g.run(round4(-.04, .24, .05, 1.02, .07), -.2, .2, white, SATIN, { smooth: true });
  g.run([[-.2, .86], [-.22, .9], [.02, 1.66], [.07, 1.68], [.1, 1.64], [.1, .98], [.06, .86]], -.3, .3, white, SATIN); // head
  const lean = z => (z - .9) / (1.66 - .9) * .24 - .22; const face = (x, y0, y1, w, tone, off) => g.quad([x - w / 2, y0, lean(y0) - off], [x + w / 2, y0, lean(y0) - off], [x + w / 2, y1, lean(y1) - off], [x - w / 2, y1, lean(y1) - off], tone, LIT, [0, 0, -1]);
  g.quad([-.275, 1.02, lean(1.02) - .004], [.275, 1.02, lean(1.02) - .004], [.275, 1.64, lean(1.64) - .004], [-.275, 1.64, lean(1.64) - .004], black, SATIN); face(0, 1.05, 1.61, .5, 0x1d6f9b, .006); face(0, 1.5, 1.61, .5, 0x0d3a57, .008);
  if (g.level) { for (const x of [-.12, .12]) { face(x, 1.32, 1.45, .21, 0xf3f8fa, .008); face(x, 1.15, 1.28, .21, x < 0 ? 0xf3f8fa : 0xffcf4a, .008); } if (words) { const y = 1.515; g.quad([-.23, y, lean(y) - .01], [.23, y, lean(y) - .01], [.23, y + .08, lean(y + .08) - .01], [-.23, y + .08, lean(y + .08) - .01], 0xffffff, SIGN, [0, 0, -1], [[words[0], words[1]], [words[2], words[1]], [words[2], words[3]], [words[0], words[3]]]); } }
  // Below the screen: passport reader, card slot, printer with its lit mouth.
  g.box(0, .9, -.27, .56, .07, .16, 0x3b4146, SATIN, .02); if (g.near) { g.glow(-.16, .972, -.33, .15, .001, green, 1, .1); g.plate(-.16, .973, -.27, .15, .1, 0x1c3f33); g.box(.03, .955, -.29, .09, .03, .1, black, SATIN, .008); g.box(.2, .955, -.27, .13, .035, .11, black, SATIN, .01); g.glow(.2, .985, -.3, .1, .006, blue, 1, .02); g.box(0, .3, -.045, .24, .3, .01, pale, SATIN, .004); g.box(.07, .44, -.053, .02, .05, .01, steel, METAL, .003); }
  g.box(0, 1.68, .05, .14, .035, .06, green, LIT);
}

export const pieces = {
  // ---- check-in ----
  desk(g, { look, say }) { // the agent stands at +t; scales and take-away belt at s -1.35
    const body = look.wood ? 0xd9c5a0 : 0xe4e3dd, stone = look.wood ? 0x5a4331 : 0x3c4349;
    g.under(0, 0, 2.05, 1.15); g.under(-1.35, .55, 1.15, 3.2); g.box(0, 0, .02, 1.6, .1, .62, dark, SATIN, .004);
    g.box(0, .1, -.3, 1.7, .9, .05, body, SATIN, .01); for (const x of [-.83, .83]) g.box(x, .1, .03, .045, .96, .66, body, SATIN, .01);
    if (g.level) { g.box(0, .97, -.315, 1.62, .018, .05, 0xfff0cf, LIT); g.box(0, .12, -.33, 1.7, .1, .012, steel, METAL, .004); if (g.near) for (const x of [-.42, .42]) g.box(x, .24, -.327, .78, .68, .006, look.wood ? 0xc7ae82 : 0xf0efea, SATIN, .003); }
    g.box(0, 1.0, -.27, 1.78, .045, .36, stone, SATIN, .012); g.box(0, .74, .1, 1.6, .035, .5, 0xcfd2d0, SATIN, .008); g.box(0, .8, -.12, 1.62, .2, .03, pale); g.box(.5, .12, .12, .5, .62, .44, 0xb4b9bc); g.box(-.55, .12, .12, .42, .62, .44, 0xb4b9bc);
    monitor(g, .3, .775, .02, .5, PI * 0); keyboard(g, .3, .777, .25); if (g.level) { g.box(-.12, .775, .16, .15, .1, .2, dark, SATIN, .02); g.box(-.42, .775, .05, .22, .2, .3, 0x3d4449, SATIN, .02); g.box(-.7, .775, .08, .2, .24, .26, 0xc9cdcf, SATIN, .02); }
    if (g.near) { g.glow(-.12, .88, .1, .1, .001, green, -1, .1); g.box(-.42, .94, -.06, .1, .002, .16, 0xffffff); g.box(-.7, .93, .23, .06, .002, .16, 0xf6f6f2); g.box(.7, .775, .2, .17, .05, .2, dark, SATIN, .015); g.box(.66, .83, .2, .045, .035, .2, black, SATIN, .012); for (let i = 0; i < 5; i++) for (const x of [.5, -.55]) if (i < 3) g.box(x, .2 + i * .19, .345, .16, .012, .012, steel, METAL, .003); g.box(-.05, 1.045, -.3, .2, .12, .006, 0xf2f2ee); g.box(.6, 1.045, -.28, .12, .005, .16, 0x274b63); }
    stool(g, .35, .85);
    // Scales: steel cheeks round a ribbed belt, then the belt that takes the bag away.
    for (const x of [-1.77, -.93]) g.box(x, 0, -.1, .05, .43, 1.5, steel, METAL, .012); g.box(-1.35, .02, -.83, .8, .33, .03, steel, METAL, .008); g.box(-1.35, .3, -.1, .78, .06, 1.44, rubber, MATTE, .01); g.box(-1.35, .12, 1.36, .78, .26, 1.42, rubber, MATTE, .01); for (const x of [-1.77, -.93]) g.box(x, .0, 1.36, .05, .5, 1.42, pale, METAL, .01);
    if (g.near) { for (let i = 0; i < 12; i++) g.plate(-1.35, .362, -.74 + i * .118, .74, .012, 0x474d52); g.box(-1.35, .36, .64, .78, .03, .05, 0xf0c63c); for (const x of [-1.77, -.93]) g.box(x, .1, -.86, .035, .05, .012, 0xf0c63c, MATTE, .003); }
    g.rod([[-.94, .4, -.72], [-.94, .98, -.72]], .018, steel); g.box(-.94, .98, -.72, .2, .11, .06, dark, SATIN, .012); if (g.level) g.label(say('00.0 kg', { h: 40, bg: '#071510', fg: '#66f0a4', pad: 6 }), -.94, .995, -.752, .17, .075);
    for (const x of [-1.72, 1.12]) g.rod([[x, 2.95, 1.9], [x, 3.0, 1.9]], .02, steel); g.box(-.3, 2.33, 1.91, 2.94, .67, .09, black, SATIN, .015);
  },
  drop(g, { look, say }) { // the traveller does it alone: a lit hood over the scales, a screen beside it
    g.under(-1.35, .1, 1.5, 2.3); g.under(-.45, -.1, .9, .9);
    for (const x of [-1.83, -.87]) { g.run(round4(-.8, .75, 0, 1.45, .16), x - .05, x + .05, white, SATIN, { smooth: true }); if (g.level) g.box(x + (x < -1 ? .055 : -.055), .5, -.1, .006, .02, 1.3, blue, LIT); }
    g.box(-1.35, 1.36, .28, .98, .1, .92, white, SATIN, .03); g.box(-1.35, 1.32, .28, .7, .03, .6, 0xf5fbff, LIT); g.box(-1.35, .3, -.05, .84, .06, 1.5, rubber, MATTE, .01); g.box(-1.35, .02, -.78, .84, .3, .04, steel, METAL, .01); g.box(-1.35, .1, 1.4, .8, .28, 1.4, rubber); for (const x of [-1.77, -.93]) g.box(x, 0, 1.4, .05, .5, 1.36, pale, METAL, .01);
    g.box(-1.35, .36, .72, .84, .96, .02, 0x2a3036); if (g.near) { for (let i = 0; i < 12; i++) g.plate(-1.35, .362, -.7 + i * .118, .78, .012, 0x474d52); g.box(-1.35, 1.29, .1, .1, .05, .1, black); for (const x of [-1.6, -1.1]) g.box(x, .92, .7, .12, .14, .03, 0x20262b); }
    g.label(say('수하물을 올려 주세요  Place your bag', { h: 40, bg: '#0f6fa8', fg: '#ffffff', pad: 12 }), -1.35, 1.375, -.185, .84, .07);
    g.at(-.38, 0, -.35, 0, () => terminal(g, look, say('셀프 수하물', { h: 48, bg: '#0d3a57', fg: '#ffffff', pad: 10 })));
    g.box(.45, 0, .05, .9, 1.05, .5, look.wood ? 0xd9c5a0 : 0xe4e3dd, SATIN, .015); g.box(.45, 1.05, .05, .94, .03, .54, 0x3c4349, SATIN, .01); g.box(-.3, 2.33, 1.91, 2.94, .67, .09, black, SATIN, .015);
  },
  kiosk(g, { look, say }) { terminal(g, look, say('셀프 체크인', { h: 48, bg: '#0d3a57', fg: '#ffffff', pad: 10 })); },
  /** Post of a belt barrier; the belt is drawn between two posts. */
  post(g) { g.under(0, 0, .55, .55); g.turn(0, 0, !g.level ? [[.16, .02], [.03, .05], [.03, .98]] : !g.near ? [[.17, .0], [.16, .03], [.03, .05], [.03, .86], [.04, .97], [0, .98]] : [[.17, .0], [.17, .02], [.14, .035], [.03, .05], [.028, .86], [.04, .865], [.04, .96], [.028, .985], [0, .99]], 0xa7adb1, METAL, g.near ? 10 : g.level ? 5 : 4); if (g.near) g.box(0, .885, 0, .09, .055, .04, dark, SATIN, .008); },
  info(g, { look, say, plan }) { // a long counter with rounded ends and a lit pillar
    const wood = plan.stone ? 0x6d5a48 : 0xb98f5f, n = g.near ? 12 : g.level ? 6 : 3, x0 = 1.9; g.under(0, .1, 5.8, 2.3);
    const wall = (r, y, h, tone, m) => { for (const [x, a] of [[x0, -PI / 2], [-x0, -PI / 2]]) g.turn(x, .55, [[r, y], [r, y + h]], tone, m, n >> 1, x > 0 ? [a, 0] : [a, -PI]); g.quad([-x0, y, .55 - r], [x0, y, .55 - r], [x0, y + h, .55 - r], [-x0, y + h, .55 - r], tone, m, [0, 0, -1]); };
    const top = (r, r1, y, tone) => { for (const [x, a, e] of [[x0, -PI / 2, 0], [-x0, -PI / 2, -PI]]) g.turn(x, .55, [[r, y], [r, y + .045], [r1, y + .045]], tone, SATIN, n >> 1, [a, e]); g.box(0, y, .55 - (r + r1) / 2, x0 * 2, .045, r - r1, tone, SATIN, .004); };
    wall(.98, 0, .1, dark, SATIN); wall(1.05, .1, .96, wood, SATIN); if (g.level) { wall(1.056, .98, .02, 0xffeec8, LIT); if (g.near) for (let i = 0; i < 26; i++) g.box(-x0 + (i + .5) * x0 * 2 / 26, .12, -.51, .05, .84, .03, wood, SATIN, .006); }
    top(1.12, .7, 1.06, 0xe9e7e0); g.box(0, .74, .1, 3.9, .035, .55, 0xd8d4c8, SATIN); for (const x of [-1.1, 1.0]) { monitor(g, x, .775, .02, .48); keyboard(g, x, .777, .24); stool(g, x, .82); }
    if (g.near) { for (const x of [-.1, .1, .3]) g.box(x, 1.105, -.35, .11, .16, .05, [0xe8b84a, 0x4e93b8, 0xd8dcdc][round((x + .1) * 5)], MATTE, .004); g.rod([[1.75, 1.1, -.3], [1.75, 1.3, -.32], [1.72, 1.36, -.38]], .008, dark); }
    g.box(2.55, 0, -1.1, .55, 2.5, .16, 0x1d5f86, SATIN, .03); g.label(say('i', { h: 160, w: 160, bg: '#1d5f86', fg: '#ffffff' }), 2.55, 1.86, -1.19, .5, .5); g.label(say('i', { h: 160, w: 160, bg: '#1d5f86', fg: '#ffffff' }), 2.55, 1.86, -1.01, .5, .5, -1); g.under(2.55, -1.1, .9, .5);
  },
  // ---- baggage hall ----
  carousel(g) { // crescent plates on an oval, a steel skirt outside, a smooth hump inside. Bags ride at 1.15 m from the middle line.
    const H = 5.5, path = (r, u) => { const L = H * 4 + 2 * PI * r; u = ((u % 1) + 1) % 1 * L; if (u < H * 2) return [r, u - H, 0]; u -= H * 2; if (u < PI * r) { const a = u / r; return [cos(a) * r, H + sin(a) * r, a]; } u -= PI * r; if (u < H * 2) return [-r, H - u, PI]; u -= H * 2; const a = PI + u / r; return [cos(a) * r, -H + sin(a) * r, a]; };
    const n = g.near ? 64 : g.level ? 28 : 12, ring = (r0, y0, r1, y1, tone, m, tone2) => { for (let i = 0; i < n; i++) { const w = n % 1, U = (r, j) => { // the same share of the straight and of the bend for every radius
      const k = j / n * 4, e = k - Math.floor(k) + w, q = Math.floor(k) % 4, a = (q >> 1) * PI + e * PI; return q % 2 ? [cos(a) * r, (q === 1 ? H : -H) + sin(a) * r, a] : [q ? -r : r, q ? H - e * 2 * H : e * 2 * H - H, q ? PI : 0]; }, a0 = U(r0, i), b0 = U(r0, i + 1), a1 = U(r1, i), b1 = U(r1, i + 1), l = hypot(r1 - r0, y1 - y0), up = abs(r1 - r0) / l, out = (y1 - y0) / l * (r1 <= r0 ? 1 : -1), N = a => [cos(a) * out, up, sin(a) * out]; g.quad([a0[0], y0, a0[1]], [b0[0], y0, b0[1]], [b1[0], y1, b1[1]], [a1[0], y1, a1[1]], tone2 && i % 2 ? tone2 : tone, m, [N(a0[2]), N(b0[2]), N(b1[2]), N(a1[2])]); } };
    g.under(0, 0, 4.4, 15.6); ring(1.66, 0, 1.66, .1, dark, SATIN); ring(1.74, .1, 1.74, .34, steel, METAL); ring(1.74, .34, 1.62, .375, rubber, SATIN); ring(1.62, .362, .74, .362, 0x33383c, MATTE, 0x3c4246); ring(.74, .36, .7, .46, steel, METAL); ring(.7, .46, .58, .78, 0xcfd3d4, SATIN); ring(.58, .78, .3, .92, 0xdcdfe0, SATIN); ring(.3, .92, 0, .95, 0xdcdfe0, SATIN);
    if (g.near) for (let i = 0; i < 40; i++) { const p = path(1.2, i / 40), q = [cos(p[2]), sin(p[2])]; g.quad([p[0] - q[0] * .42 + q[1] * .012, .368, p[1] - q[1] * .42 - q[0] * .012], [p[0] + q[0] * .42 + q[1] * .012, .368, p[1] + q[1] * .42 - q[0] * .012], [p[0] + q[0] * .42 - q[1] * .012, .368, p[1] + q[1] * .42 + q[0] * .012], [p[0] - q[0] * .42 - q[1] * .012, .368, p[1] - q[1] * .42 + q[0] * .012], 0x1d2124, MATTE, [0, 1, 0]); }
    g.box(0, .9, 0, .9, .3, .5, 0x3a4147, SATIN, .03); g.rod([[0, 1.1, 0], [0, 2.3, 0]], .06, steel); for (const z of [-3.4, 3.4]) { g.box(0, .92, z, .34, .5, .34, 0x3a4147, SATIN, .03); g.turn(0, z, [[.05, 1.42], [.05, 1.52], [0, 1.54]], 0xff9d2e, LIT); }
  },
  cart(g) { // four trolleys pushed into each other
    g.under(0, .1, .8, 2.1); const n = g.level ? 4 : 2; for (let i = 0; i < n; i++) g.at(0, 0, i * .26 * (4 / n) - .5, 0, () => {
      for (const s of [-.27, .27]) { g.rod([[s * .7, .1, -.55], [s, .13, .3], [s, .2, .42], [s, .98, .56]], .015, steel); if (g.near) { g.turn(s, .36, [[.0, .02], [.05, .03], [.05, .1], [0, .11]], black, SATIN, 6); } }
      g.box(0, 1.0, .57, .6, .05, .06, 0x2f7fb5, SATIN, .02); if (i === 0 || g.near) { g.box(0, .14, -.12, .46, .025, .8, steel, METAL, .006); g.box(0, .52, .47, .52, .34, .02, 0x2d6f9d, SATIN, .008); if (g.near) for (let k = 0; k < 4; k++) g.rod([[-.25, .24 + k * .07, .44], [.25, .24 + k * .07, .44]], .0101, steel); g.box(0, .74, .42, .5, .02, .18, steel, METAL, .005); }
      if (g.near) g.turn(0, -.5, [[0, .02], [.05, .03], [.05, .1], [0, .11]], black, SATIN, 6);
    });
  },
  suitcase(g, { tone = 0, out = true }) { // hard shell on four wheels, its handle pulled out; tone -1: white, coloured by the one who draws it
    const c = tone < 0 ? 0xffffff : [0x24476b, 0x7d2f38, 0x2d2f33, 0xb8bcc0, 0x3f5b4f][tone], line = tone < 0 ? 0xb9b9b9 : 0x1f2225; if (tone >= 0) g.under(0, 0, .7, .5);
    g.box(0, .06, 0, .43, .6, .25, c, SATIN, .045); if (g.level) { for (let i = 0; i < 4; i++) g.box(-.135 + i * .09, .1, -.127, .03, .52, .012, c, SATIN, .004); if (out) for (const x of [-.09, .09]) g.box(x, .64, .09, .014, .36, .014, 0x9fa6aa, METAL, .002); g.box(0, out ? .99 : .655, .09, .21, .03, .03, 0x24282c, SATIN, .008); g.box(0, .06, 0, .436, .6, .008, line); for (const x of [-.17, .17]) g.box(x, 0, 0, .04, .06, .22, 0x1c1e20, SATIN, .01); }
  },
  // ---- security ----
  pass(g) { // two cabinets with rounded ends: boarding pass readers. s -.75 and .75, 1.3 deep
    for (const s of [-.75, .75]) { g.under(s, 0, .5, 1.6); const n = g.near ? 5 : g.level ? 3 : 1; for (const [z, a] of [[-.53, PI], [.53, 0]]) g.turn(s, z, [[.12, .0], [.12, .96], [.1, 1], [0, 1.01]], 0xdde1e2, SATIN, n * 2, [a, a + PI]); g.box(s, 0, 0, .24, 1, 1.06, 0xdde1e2, SATIN, .004); g.box(s, 1, 0, .2, .012, 1.1, black, SATIN, .004);
      if (g.level) { for (const e of [-.123, .123]) { g.box(s + e, .28, 0, .004, .03, 1.02, green, LIT); if (g.near) g.box(s + e, .5, .0, .004, .36, .5, 0x99a3a8, METAL, .002); } } if (s > 0) { g.box(s, 1.01, -.42, .19, .09, .22, dark, SATIN, .03); g.glow(s, 1.1, -.5, .13, .012, green, 1, .15); g.box(s, 1.01, -.2, .15, .16, .03, dark, SATIN, .01); g.glow(s, 1.03, -.217, .13, .11, 0x7fe0b2); } }
  },
  lane(g, { say }) { // 14 m of roller tables and belt with a CT scanner in the middle. s 0 is the belt's middle, t runs with the trays
    g.under(0, 0, 2.1, 13.4); const legs = (z0, z1) => { for (let z = z0; z <= z1 + .01; z += (z1 - z0) / 2) for (const s of [-.5, .5]) g.rod([[s, 0, z], [s, .7, z]], .025, steel); };
    for (const [z0, z1] of [[-5.6, -1.9], [1.9, 5.6]]) { const c = (z0 + z1) / 2, L = z1 - z0; if (g.level) legs(z0 + .2, z1 - .2); for (const s of [-.56, .56]) g.box(s, .62, c, .07, .2, L, 0xc3c9cc, METAL, .015); g.box(0, .66, c, 1.06, .06, L, 0x5c6368); if (g.near) for (let i = 0; i < 30; i++) { const z = z0 + .08 + i * (L - .16) / 29; g.run([[z - .03, .722], [z - .018, .745], [z + .018, .745], [z + .03, .722]], -.52, .52, 0xb4bbbf, METAL, { open: true, smooth: true }); } else if (g.level) for (let i = 0; i < 12; i++) g.plate(0, .73, z0 + .15 + i * (L - .3) / 11, 1.04, .12, 0xaab1b5, METAL); if (g.level) g.box(0, .24, c, 1.0, .03, L - .5, 0x7d868b); }
    // Scanner: a rounded housing, lead curtains in its mouths, a band in the colour of the hall.
    const hood = round4(-1.55, 1.55, .18, 1.78, .22, g.near ? 5 : 2); g.run(hood, -.95, .95, 0xe6e9e9, SATIN, { smooth: true }); for (const e of [-1, 1]) { g.run([[e * 1.5, .5], [e * 1.95, .56], [e * 1.95, 1.36], [e * 1.5, 1.42]], -.68, .68, 0xd3d8d9, SATIN); g.quad([-.52, .745, e * 1.956], [.52, .745, e * 1.956], [.52, 1.24, e * 1.956], [-.52, 1.24, e * 1.956], black, MATTE, [0, 0, e]); if (g.near) for (let i = 0; i < 9; i++) g.box(-.46 + i * .115, .75, e * 1.962, .1, .48, .006, i % 2 ? 0x2c3237 : 0x23282c, MATTE, .002); }
    g.box(0, .1, 0, 1.7, .1, 2.9, dark); for (const s of [-.956, .956]) { g.box(s, 1.2, 0, .012, .14, 2.5, 0x2b6f86, SATIN, .004); if (g.level) { g.box(s, .4, -.7, .012, .66, 1.2, 0xdadedf, SATIN, .004); g.box(s, .4, .7, .012, .66, 1.2, 0xdadedf, SATIN, .004); } if (g.near) { g.turn(s, -1.2, [[.0, 1.44], [.04, 1.44], [.04, 1.5], [0, 1.5]], 0xd23b32, SATIN, 8); g.box(s, 1.42, 1.1, .016, .1, .2, 0x2c3237, SATIN, .004); } }
    g.turn(.7, 0, [[.045, 1.78], [.045, 1.95], [0, 1.98]], green, LIT); g.label(say('X-RAY', { h: 40, bg: '#2b6f86', fg: '#ffffff', pad: 8 }), 0, 1.5, -1.545, .5, .14);
    // Belt through the machine, spare trays at the start, more trays coming back below.
    g.box(0, .7, 0, 1.0, .04, 3.8, rubber); const stack = (x, y, z, n) => { if (!g.level) return g.box(x, y, z, .62, .05 * n, .44, 0x54778c); for (let i = 0; i < (g.near ? n : 1); i++) { const h = g.near ? .055 : .05 * n; g.box(x, y + i * .05, z, .62, h, .44, i % 2 ? 0x5d8197 : 0x54778c, SATIN, .02); } if (g.level) g.plate(x, y + n * .05 + .007, z, .54, .36, 0x3f5d6f); };
    stack(0, .27, -4.6, 6); stack(0, .27, -3.7, 4); stack(0, .27, 4.4, 5);
    // The officer's place: two screens on a sloping desk behind a low glass.
    g.box(-1.45, 0, 1.3, .62, .74, 1.5, 0x4a535a, SATIN, .02); g.box(-1.45, .74, 1.3, .7, .03, 1.56, 0xc9cdce, SATIN, .01); for (const z of [.95, 1.62]) g.at(-1.3, .77, z, PI / 2, () => monitor(g, 0, 0, 0, .54, 0, 0x2d8f7f)); g.at(-1.55, .772, 1.3, PI / 2, () => keyboard(g, 0, 0, 0)); g.at(-2.1, 0, 1.3, PI / 2, () => stool(g, 0, 0));
    if (g.near) for (const [a, b, c2, t] of [[0, .02, .16, 0xe08a2e], [.12, -.03, .1, 0x3b7fd0], [-.12, .03, .12, 0x46b37b]]) for (const z of [.95, 1.62]) g.at(-1.3, .77, z, PI / 2, () => g.glow(a, .2 + b + .02, .0178, c2, .11, t, -1));
    g.pane(.98, .85, -3.6, 3.2, .75, false); g.box(.98, .82, -3.6, .03, .04, 3.2, steel, METAL, .008);
  },
  arch(g) { // metal detector: s -.72 and .72
    for (const s of [-.72, .72]) { g.under(s, 0, .5, 1); g.run(round4(-.36, .36, 0, 2.28, .12), s - .11, s + .11, 0xeef0ef, SATIN, { smooth: true }); if (g.level) { g.box(s - Math.sign(s) * .113, .25, 0, .006, 1.75, .3, 0xd4dadc, SATIN, .003); for (let i = 0; i < 6; i++) g.box(s, .4 + i * .28, -.364, .05, .1, .006, i === 2 ? 0xff7a5a : green, LIT); } }
    g.box(0, 2.18, 0, 1.6, .24, .62, 0xeef0ef, SATIN, .04); g.box(0, 2.24, -.315, .5, .11, .01, black, SATIN, .004); g.glow(0, 2.26, -.323, .44, .07, green); g.plate(0, .014, 0, 1.2, .8, 0x4a5156);
  },
  booth(g) { // body scanner: a round cabin of clear walls between two steel masts, a mat with footprints
    g.under(0, 0, 2, 2); g.turn(0, 0, [[.98, .0], [.98, .05], [.9, .07], [0, .07]], 0x50585e, SATIN); g.turn(0, 0, [[0, 2.22], [.96, 2.22], [1.0, 2.26], [1.0, 2.42], [.94, 2.5], [0, 2.5]], 0xe9ecec, SATIN);
    const n = g.near ? 8 : 4; for (const side of [0, PI]) { for (let i = 0; i < n; i++) { const a = side - .95 + 1.9 * i / n, b = side - .95 + 1.9 * (i + 1) / n, p = (t, y) => [cos(t) * .92, y, sin(t) * .92]; g.glass(p(a, .07), p(b, .07), p(b, 2.22), p(a, 2.22)); } g.box(cos(side) * .9, .07, 0, .1, 2.15, .24, 0xdfe3e4, SATIN, .03); if (g.level) g.box(cos(side) * .845, .3, 0, .008, 1.7, .05, blue, LIT); for (const e of [-.95, .95]) g.rod([[cos(side + e) * .92, .07, sin(side + e) * .92], [cos(side + e) * .92, 2.22, sin(side + e) * .92]], .022, steel); }
    if (g.level) { for (const s of [-.14, .14]) g.plate(s, .076, 0, .1, .28, 0xffd23c); g.glow(0, 2.31, -1.003, .5, .1, green); }
  },
  repack(g) { // a bench to put belts and laptops back, a bin for bottles
    g.under(0, 0, 1, 2.7); g.box(0, .76, 0, .62, .04, 2.2, 0xd9dcdb, SATIN, .015); for (const z of [-.9, .9]) g.box(0, 0, z, .5, .76, .05, steel, METAL, .01); g.box(0, .3, 0, .5, .03, 1.8, 0x8f989d, METAL, .01); g.box(0, .42, 1.42, .4, .06, .4, dark, SATIN, .02); g.box(0, 0, 1.42, .42, .8, .42, 0x6d767b, METAL, .03); g.box(0, .8, 1.42, .43, .03, .43, dark, SATIN, .01);
  },
  autogate(g) { // automatic passport gate: cabinets at s -.62 and .62, 2.6 deep, camera column on the left
    for (const s of [-.62, .62]) { g.under(s, 0, .55, 3); g.run(round4(-1.3, 1.3, 0, 1.06, .16), s - .12, s + .12, 0xdfe3e4, SATIN, { smooth: true }); if (g.level) for (const e of [-.123, .123]) { g.box(s + e, .82, 0, .005, .025, 2.2, blue, LIT); g.box(s + e, .22, .2, .005, .5, 1.3, 0xb4bdc2, METAL, .002); } }
    g.box(-.62, 1.05, -.95, .2, .1, .3, dark, SATIN, .03); g.glow(-.62, 1.152, -1.05, .15, .012, green, 1, .18); g.box(.62, 1.05, -.6, .18, .08, .22, dark, SATIN, .03); g.glow(.62, 1.132, -.68, .1, .01, green, 1, .1);
    g.box(-.62, 1.05, .62, .14, .95, .1, 0xc9ced0, METAL, .03); g.box(-.6, 1.42, .555, .3, .46, .05, black, SATIN, .02); g.glow(-.6, 1.45, .527, .25, .34, 0x2a7fae); g.glow(-.6, 1.52, .524, .1, .16, 0xcfe9f5); g.box(-.6, 1.84, .55, .08, .02, .02, green, LIT);
  },
  officer(g, { say }) { // staffed passport desk: a raised booth with glass on three sides
    g.under(0, .1, 2.5, 2.1); g.box(0, 0, .15, 2.1, .12, 1.7, 0x59636a, SATIN); for (const [x, z, w, d] of [[0, -.68, 2.1, .1], [-1.0, .15, .1, 1.7], [1.0, .15, .1, 1.7]]) g.box(x, .0, z, w, 1.08, d, 0xe2e2dc, SATIN, .015); g.box(0, 1.08, -.72, 2.2, .045, .4, 0x3c4349, SATIN, .012); g.box(0, .16, -.735, 2.1, .1, .012, steel, METAL, .004);
    g.box(0, .8, -.3, 1.8, .035, .6, 0xcfd2d0, SATIN, .008); monitor(g, -.5, .835, -.32, .46, .35); keyboard(g, -.1, .837, -.12); g.box(.35, .835, -.25, .2, .13, .24, dark, SATIN, .02); stool(g, 0, .5);
    g.pane(-.62, 1.12, -.62, .84, .85); g.pane(.62, 1.12, -.62, .84, .85); for (const x of [-1, 1]) { g.pane(x, 1.1, .15, 1.6, .87, false); g.rod([[x, 1.08, -.62], [x, 2.02, -.62]], .022, steel); } g.box(0, 1.98, -.62, 2.1, .06, .07, steel, METAL, .01); g.box(0, 2.04, -.62, 1.2, .34, .08, black, SATIN, .015); g.label(say('여권 심사  Passport', { h: 56, bg: '#0f3f63', fg: '#ffffff', pad: 12 }), 0, 2.06, -.664, 1.1, .29);
    if (g.near) { g.box(.1, 1.125, -.78, .2, .02, .15, 0x20262b, SATIN, .008); g.box(-.15, 1.125, -.8, .09, .13, .06, dark, SATIN, .02); g.glow(-.15, 1.19, -.8315, .05, .05, blue); }
  },
  // ---- waiting ----
  seats(g, { look }) { // four seats on a beam: bent shells with cushions, looped arms, sockets between
    const wood = look.wood, shell = wood ? 0x5b3f2c : 0x2b3136, pad = wood ? 0x8a6243 : 0x3f4a53; g.under(0, .06, 2.9, 1);
    g.box(0, .3, .02, 2.5, .065, .085, steel, METAL, .012); for (const x of [-.93, .93]) { g.run([[-.3, 0], [-.3, .025], [-.02, .075], [-.02, .31], [.06, .31], [.06, .075], [.36, .025], [.36, 0]], x - .03, x + .03, steel, METAL); if (g.near) for (const z of [-.28, .34]) g.turn(x, z, [[.04, 0], [.04, .02], [0, .022]], dark, SATIN, 6); }
    // Side view of a shell: seat, bend, back; then the cushion on it.
    const back = [[-.27, .40], [-.24, .415], [.1, .385], [.19, .42], [.255, .56], [.31, .9], [.335, .9], [.285, .55], [.215, .385], [.12, .345], [-.24, .375]];
    const soft = [[-.25, .417], [-.2, .455], [.06, .43], [.13, .455], [.19, .56], [.255, .85], [.302, .87], [.25, .56], [.19, .424], [.1, .39]];
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .62; if (g.level) { g.run(back, x - .275, x + .275, shell, SATIN, { smooth: g.near }); g.run(soft, x - .25, x + .25, pad, MATTE, { smooth: g.near, caps: g.near }); } else { g.run([[-.26, .37], [-.24, .45], [.1, .42], [.3, .9], [.33, .9], [.2, .37]], x - .27, x + .27, pad); } }
    for (let i = 0; i < 5; i++) { const x = (i - 2) * .62; if (g.level) { g.rod([[x, .33, .12], [x, .6, .15], [x, .635, .1], [x, .64, -.18], [x, .6, -.215], [x, .36, -.1]], .013, steel); g.box(x, .635, -.04, .05, .025, .26, dark, SATIN, .01); } }
    if (g.near) { g.box(0, .3, -.06, .16, .07, .05, dark, SATIN, .01); for (const x of [-.04, .04]) g.box(x, .32, -.087, .04, .03, .004, white); g.box(0, .365, -.08, .03, .008, .008, green, LIT); }
  },
  podium(g, { look, plan, say }) { // gate desk, 2.1 wide
    const body = look.wood || plan.wood ? 0x9a7448 : 0x34495a; g.under(0, 0, 2.5, 1.3); g.box(0, 0, .02, 1.96, .1, .62, dark, SATIN); g.run([[-.36, .1], [-.42, .98], [-.34, .98], [-.3, .1]], -1.03, 1.03, body, SATIN); for (const x of [-1.01, 1.01]) g.box(x, .1, .03, .05, .9, .7, body, SATIN, .012);
    if (g.level) { g.box(0, .955, -.425, 2.0, .015, .012, 0xffeec8, LIT); g.box(0, .11, -.372, 2.04, .1, .012, steel, METAL, .004); g.quad([-.7, .3, -.379], [.7, .3, -.379], [.7, .82, -.413], [-.7, .82, -.413], look.accent, SATIN, [0, 0, -1]); }
    g.box(0, .98, -.28, 2.14, .045, .36, 0xe6e4dc, SATIN, .012); g.box(0, .76, .1, 1.96, .035, .52, 0xc9cccb, SATIN, .01); for (const x of [-.55, .45]) { monitor(g, x, .795, .02, .46); keyboard(g, x, .797, .24); g.box(x, .1, .12, .5, .66, .4, 0x8d979d); }
    if (g.level) { g.box(0, .795, .06, .22, .19, .28, 0x3d4449, SATIN, .02); if (g.near) { g.box(0, .97, .19, .1, .003, .1, 0xffffff); g.rod([[.86, .8, 0], [.86, 1.12, -.02], [.84, 1.2, .06]], .009 + .002, dark, SATIN); g.box(.84, 1.18, .07, .03, .05, .03, black, SATIN, .01); g.box(-.85, .795, .1, .16, .05, .2, dark, SATIN, .015); g.box(-.7, 1.025, -.3, .2, .14, .006, 0xf2f2ee); } } stool(g, .55, .9);
  },
  reader(g) { // boarding pass reader on its cabinet at the bridge door
    g.under(0, 0, .6, .8); g.run(round4(-.28, .28, 0, 1.02, .1), -.13, .13, 0xdfe3e4, SATIN, { smooth: true }); g.run([[-.3, .98], [-.3, 1.05], [.02, 1.2], [.1, 1.18], [.1, .98]], -.125, .125, dark, SATIN); g.quad([-.1, 1.055, -.297], [.1, 1.055, -.297], [.1, 1.19, -.012], [-.1, 1.19, -.012], 0x123a2b, SATIN, [0, .9, -.4]); if (g.level) g.quad([-.07, 1.075, -.27], [.07, 1.075, -.27], [.07, 1.15, -.105], [-.07, 1.15, -.105], green, LIT, [0, .9, -.4]); g.box(0, 1.17, .09, .24, .22, .03, black, SATIN, .012); g.glow(0, 1.19, .073, .2, .17, 0x7fe0b2); if (g.level) g.box(.133, .5, 0, .004, .03, .46, green, LIT);
  },
  totem(g, { look }) { g.under(0, 0, .95, .95); g.box(0, 0, 0, .62, .06, .62, steel, METAL, .015); g.box(0, .06, 0, .5, 3.3, .5, black, SATIN, .035); if (g.level) { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(x * .235, .3, z * .235, .02, 2.1, .02, 0xffd98a, LIT); } }, // the number is on it already
  notice(g, { say }) { // upright screen with what is going on, 1.9 m high
    g.under(0, 0, 1.1, .6); g.box(0, 0, 0, .8, .03, .42, steel, METAL, .01); g.box(0, .03, .02, .78, 1.88, .09, black, SATIN, .025); g.glow(0, .36, -.027, .7, 1.48, 0x174a6b); g.glow(0, 1.5, -.029, .7, .34, 0x0d2f48);
    const c = say('여행 안내  Travel info', { h: 48, bg: '#0d2f48', fg: '#ffffff', pad: 10 }); g.label(c, 0, 1.6, -.031, .62, .1); if (g.level) for (let i = 0; i < 4; i++) { g.glow(-.23, 1.24 - i * .26, -.03, .14, .14, [0xffc94d, 0x7fd6b0, 0x7fc2ef, 0xf29a7a][i]); g.glow(.09, 1.32 - i * .26, -.03, .4, .035, 0xeaf4f9); g.glow(.05, 1.26 - i * .26, -.03, .32, .02, 0x8fb7cd); }
  },
  bins(g) { // three openings: rubbish, bottles, paper
    g.under(0, 0, 1.7, .8); g.box(0, 0, 0, 1.36, .05, .44, dark, SATIN); for (let i = 0; i < 3; i++) { const x = (i - 1) * .46, c = [0x5b646a, 0x3d7fa8, 0x4d8f63][i]; g.box(x, .05, 0, .44, .92, .46, 0xcdd2d3, METAL, .03); g.box(x, .97, 0, .44, .06, .46, c, SATIN, .02); g.box(x, .72, -.234, .3, .12, .01, black, SATIN, .004); if (g.level) g.box(x, .5, -.234, .22, .12, .006, c, SATIN, .003); }
  },
  water(g) { // two drinking fountains at two heights
    g.under(0, 0, 1.2, .8); g.box(0, 0, .16, 1, 1.35, .1, 0xc9ced0, METAL, .02); for (const [x, y] of [[-.25, .86], [.25, .68]]) { g.box(x, .1, .0, .26, y - .25, .24, 0xb2babe, METAL, .03); g.turn(x, -.06, [[.08, y - .16], [.2, y - .06], [.2, y], [.16, y], [.05, y - .07], [0, y - .08]], steel, METAL); g.rod([[x + .1, y - .02, .06], [x + .1, y + .07, .03], [x + .06, y + .09, -.02]], .011, steel); } if (g.level) g.box(0, 1.12, .105, .3, .14, .008, 0x2f86b8, SATIN, .003);
  },
  safety(g, { say }) { // defibrillator and extinguisher in a niche box, back to a wall at +t
    g.box(0, .5, 0, .7, 1.2, .2, 0xe6e8e6, SATIN, .02); g.box(0, .56, -.103, .3, .62, .01, 0x4b5257, SATIN); g.turn(0, -.12, [[.08, .6], [.085, .62], [.085, 1.0], [.03, 1.07], [.03, 1.12], [0, 1.12]], 0xc8272c, SATIN); g.label(say('AED', { h: 48, bg: '#d43a2f', fg: '#ffffff', pad: 10 }), 0, 1.32, -.106, .5, .26);
  },
  plant(g, { look, seed = 0 }) { // long trough with broad leaves
    g.under(0, 0, 2, 1); g.box(0, 0, 0, 1.6, .5, .62, look.wood ? 0xd9d2c2 : 0xe9e8e3, SATIN, .03); if (g.near) g.box(0, 0, 0, 1.52, .04, .54, dark); g.plate(0, .505, 0, 1.46, .48, 0x3b2f24); leaves(g, 0, .5, 0, 1.3, .3, g.near ? 34 : g.level ? 16 : 8, .85, seed);
  },
  tree(g, { look, seed = 0 }) { // a young tree in a round tub, ringed by a bench
    g.under(0, 0, 3.4, 3.4); g.turn(0, 0, [[1.3, .06], [1.3, .4], [1.25, .44], [.85, .44]], look.wood ? 0xc39a66 : 0xd8d5cc, SATIN); g.turn(0, 0, [[1.18, 0], [1.18, .06]], dark); g.turn(0, 0, [[.85, .44], [.84, .72], [.76, .74], [.72, .66], [0, .66]], 0xe6e3da, SATIN); g.rod([[0, .6, 0], [.05, 1.4, .03], [-.03, 2.2, -.02], [.02, 3.0, 0]], .05, 0x6b5743, MATTE); leaves(g, 0, .64, 0, .55, .5, g.near ? 14 : 6, .5, seed + 3);
    const n = g.near ? 90 : g.level ? 38 : 16, tone = [0x47683a, 0x577a48, 0x3a5834, 0x688a55]; for (let i = 0; i < n; i++) { const a = i * 2.39996, v = (i + .5) / n, y = 2.05 + v * 1.7, r = sin(min(1, v * 1.12) * PI) * .95 + .12, w = g.near ? .3 : g.level ? .45 : .7, x = cos(a) * r, z = sin(a) * r, d = sin(i * 7.1) * .22; g.quad([x - sin(a) * w * .6, y - w * .4 + d, z + cos(a) * w * .6], [x + cos(a) * w * .6, y - w * .5, z + sin(a) * w * .6], [x + sin(a) * w * .6, y + w * .35 - d, z - cos(a) * w * .6], [x - cos(a) * w * .35, y + w * .5, z - sin(a) * w * .35], tone[i % 4], MATTE, [cos(a) * .4, .1 + v * .8, -.35]); }
  },
  column(g, { look, tall }) { // round cladding in two shells with a steel ring, a lit collar and a skirting
    const r = .48; g.under(0, 0, 1.6, 1.6); g.turn(0, 0, [[r + .06, 0], [r + .06, .16], [r + .02, .2]], look.trim, METAL); g.turn(0, 0, [[r, .16], [r, 2.7]], look.column, SATIN); g.turn(0, 0, [[r + .015, 2.7], [r + .015, 2.78]], steel, METAL); g.turn(0, 0, [[r, 2.78], [r, tall - .3]], look.column, SATIN); g.turn(0, 0, [[r, tall - .3], [r + .3, tall]], look.ceil, MATTE); if (g.level) g.turn(0, 0, [[r + .012, tall - .36], [r + .012, tall - .32]], 0xfff2d4, LIT);
  },
  truss(g, { long }) { // a triangular roof beam of tubes, hung from y 0
    const c = 0xdfe2e2, r = .07, n = max(2, round(long / 1.9)), L = long / 2, w = .55, h = 1.05; if (!g.level) { g.box(0, -h - .08, 0, .16, .16, long, c); for (const s of [-w, w]) g.box(s, -.3, 0, .14, .14, long, c); }
    else { g.rod([[0, -h, -L], [0, -h, L]], r * 1.35, c, SATIN); for (const s of [-w, w]) g.rod([[s, -.24, -L], [s, -.24, L]], r, c, SATIN); }
    for (let i = 0; i < n; i++) { const a = -L + i * long / n, b = a + long / n, m = (a + b) / 2; for (const s of [-w, w]) for (const [p, q] of [[a, m], [m, b]]) { const up = p === a; if (g.level) g.rod([[up ? s : 0, up ? -.24 : -h, p], [up ? 0 : s, up ? -h : -.24, q]], .035, c, SATIN); else g.quad([up ? s : 0, up ? -.24 : -h, p], [up ? s : 0, up ? -.24 : -h, p + .09], [up ? 0 : s, up ? -h : -.24, q + .09], [up ? 0 : s, up ? -h : -.24, q], c, MATTE, [0, -.2, -.3]); } if (g.level) g.rod([[-w, -.24, a], [w, -.24, a]], .03, c, SATIN); }
  },
  head(g, { look }) { // end of a check-in island: rounded panel, lit seams, picture frames, a shelf of steel at the foot
    const stone = look.end; g.under(0, 0, 7.6, 1.7); g.box(0, 0, 0, 6.4, .14, .74, dark, SATIN); g.box(0, .14, 0, 4.1, 4.16, .6, stone, SATIN, .02);
    for (const s of [-1, 1]) { g.at(s * 2.05, 0, 0, 0, () => g.box(s * .31, .14, 0, .62, 4.16, .6, stone, SATIN, .02)); g.turn(s * 2.98, 0, [[.3, .14], [.3, 4.3], [0, 4.3]], stone, SATIN, g.near ? 20 : 10); g.box(s * 1.28, .3, -.305, .025, 3.9, .02, 0xfff0cf, LIT); g.box(s * 2.3, .93, -.325, 1.42, 2.49, .06, steel, METAL, .012); }
    g.box(0, 1.86, -.33, 2.24, 2.24, .08, 0x1b2126, SATIN, .03); g.box(0, 1.2, -.31, 1.9, .05, .02, 0xc9a86a, METAL, .006); g.box(0, 4.3, 0, 6.6, .12, .8, steel, METAL, .02); g.box(0, .14, -.31, 6, .12, .02, steel, METAL, .005);
  },
  /** Cleaner's trolley. */
  trolley(g) {
    g.under(0, 0, .8, 1.3); g.box(0, .14, 0, .5, .05, 1.05, 0x4b5b66, SATIN, .02); g.box(0, .2, -.32, .46, .62, .34, 0x3f7fae, SATIN, .03); g.box(0, .5, .02, .46, .03, .32, 0x4b5b66, SATIN); g.box(0, .95, .02, .46, .03, .32, 0x4b5b66, SATIN); g.turn(0, .38, [[.16, .2], [.2, .9], [.21, .92], [.2, .94]], 0xe3bd35, MATTE); for (const x of [-.23, .23]) g.rod([[x, .16, -.14], [x, 1.05, -.14]], .015, steel); if (g.level) { g.rod([[.18, .3, -.4], [.2, 1.45, -.46]], .013, 0xd0d4d5); g.turn(.18, -.4, [[.1, .2], [.12, .3], [.02, .36]], 0xe6e6e0); for (const [x, c] of [[-.14, 0x61b4d8], [-.02, 0xe38b3a], [.1, 0xf0f0ec]]) g.turn(x, .02, [[.035, .98], [.04, 1.12], [.015, 1.18], [0, 1.2]], c, SATIN, 6); } if (g.near) for (const [x, z] of [[-.2, -.45], [.2, -.45], [-.2, .45], [.2, .45]]) g.turn(x, z, [[0, .01], [.05, .03], [.05, .11], [0, .14]], black, SATIN, 6);
  },
  /** Wet floor sign. */
  wet(g, { say }) { for (const e of [-1, 1]) g.quad([-.15, .01, e * .14], [.15, .01, e * .14], [.12, .62, e * .02], [-.12, .62, e * .02], 0xf2c230, SATIN, [0, .2, e]); if (g.level) g.label(say('미끄럼 주의', { h: 40, bg: '#f2c230', fg: '#1a1a1a', pad: 6 }), 0, .34, -.082, .2, .06, 1, .012); },
  // ---- shops: 2.2 m wide fixtures ----
  wallshelf(g, { seed = 0 }) { // lit shelves with bottles and boxes against the back wall
    g.box(0, 0, .2, 2.24, 2.35, .05, 0xf3f1ec); for (const x of [-1.12, 1.12]) g.box(x, 0, 0, .04, 2.35, .44, 0xe4dfd4, SATIN, .01); g.box(0, 0, .02, 2.2, .3, .42, 0xd9d4c8, SATIN, .01); g.box(0, 2.27, 0, 2.24, .1, .46, 0xe4dfd4, SATIN, .01); g.under(0, 0, 2.5, .8);
    for (let h = 0; h < 4; h++) { const y = .34 + h * .48; g.box(0, y, .02, 2.18, .025, .38, 0xfbfaf6, SATIN, .005); if (g.level) g.box(0, y - .012, -.168, 2.16, .012, .008, 0xfff1d2, LIT); goods(g, 0, y + .025, .0, 2.05, seed + h, .3); }
  },
  gondola(g, { seed = 0 }) { // low island: glass top with testers, drawers below
    g.under(0, 0, 2.6, 1); g.box(0, 0, 0, 2.1, .08, .5, dark); g.box(0, .08, 0, 2.2, .78, .6, 0xf4f2ec, SATIN, .02); g.box(0, .86, 0, 2.26, .04, .66, 0xd8c9a6, SATIN, .01); if (g.level) { g.box(0, .1, -.306, 2.1, .012, .01, 0xfff1d2, LIT); for (const x of [-.72, 0, .72]) g.box(x, .3, -.303, .68, .46, .008, 0xfbfaf7, SATIN, .003); } g.box(0, .9, .06, 1.9, .16, .3, 0xffffff, SATIN, .02); goods(g, 0, .9, -.2, 1.9, seed, .16); goods(g, 0, 1.06, .06, 1.8, seed + 5, .24); 
  },
  till(g) { g.under(0, 0, 2.2, 1.1); g.box(0, 0, 0, 1.8, 1.0, .6, 0x3a3f45, SATIN, .02); g.box(0, 1.0, -.03, 1.9, .04, .72, 0xe9e6de, SATIN, .012); if (g.level) g.box(0, .12, -.304, 1.7, .012, .008, 0xffeec8, LIT); g.at(.35, 1.04, .05, 0, () => monitor(g, 0, 0, 0, .36)); g.box(-.1, 1.04, -.18, .1, .06, .16, black, SATIN, .02); g.box(-.55, 1.04, 0, .3, .3, .16, 0xe3ded2, MATTE, .01); if (g.near) g.rod([[-.62, 1.34, 0], [-.6, 1.42, 0], [-.5, 1.42, 0], [-.48, 1.34, 0]], .0101, 0x7a6a50); },
  bar(g, { say, tall = 0 }) { // cafe counter, 4 m wide: pastry case, espresso machine, till, menu above
    g.under(0, .1, 4.5, 1.4); g.box(0, 0, 0, 3.9, .1, .66, dark); g.box(0, .1, 0, 4, .95, .72, 0x7d5d42, SATIN, .02); if (g.near) for (let i = 0; i < 28; i++) g.box(-1.93 + i * .143, .14, -.37, .09, .86, .018, i % 3 ? 0x8a6849 : 0x755639, SATIN, .005); g.box(0, 1.05, -.02, 4.1, .05, .8, 0xece7dc, SATIN, .012); if (g.level) g.box(0, 1.02, -.385, 3.96, .012, .01, 0xffe9bf, LIT);
    g.box(-1.15, 1.1, .1, 1.4, .03, .46, 0xf2efe8, SATIN); g.box(-1.15, 1.32, .12, 1.4, .02, .4, 0xdfeaec, METAL, .004); g.box(-1.15, 1.52, .14, 1.42, .03, .44, steel, METAL, .008); g.pane(-1.15, 1.1, -.14, 1.42, .43); g.box(-1.15, 1.5, .1, 1.3, .01, .06, 0xffe2ad, LIT); if (g.level) for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) g.near ? g.turn(-1.72 + i * .19, .06, [[.06, 1.13 + r * .215], [.07, 1.16 + r * .215], [.03, 1.2 + r * .215], [0, 1.205 + r * .215]], [0xc98a45, 0xe0b06a, 0x8a4f2a, 0xf0dfc0][(i + r) % 4], MATTE, 7) : g.box(-1.72 + i * .19, 1.13 + r * .215, .06, .12, .07, .12, [0xc98a45, 0xe0b06a, 0x8a4f2a, 0xf0dfc0][(i + r) % 4]);
    g.box(.55, 1.1, .12, .8, .42, .46, 0xc3c9cb, METAL, .05); g.box(.55, 1.3, -.13, .74, .16, .04, 0x2a2f33, SATIN, .01); if (g.near) { for (const x of [.32, .55, .78]) { g.turn(x, -.12, [[.035, 1.24], [.035, 1.3]], dark, SATIN, 6); g.rod([[x, 1.26, -.13], [x, 1.255, -.26]], .012, dark); } for (let i = 0; i < 6; i++) g.turn(.3 + i * .1, .14, [[.03, 1.52], [.04, 1.6], [.038, 1.6]], 0xf5f3ee, SATIN, 7); }
    g.at(1.45, 1.1, 0, 0, () => monitor(g, 0, 0, 0, .34)); g.box(1.75, 1.1, -.15, .1, .05, .15, black, SATIN, .02);
    for (const x of [-1.35, 0, 1.35]) g.label(say(['커피  Coffee', '차  Tea', '빵  Bakery'][round(x / 1.35) + 1], { h: 56, bg: '#241c17', fg: '#ffe9bf', w: 300 }), x, 2.2, 1.25, 1.25, .34);
    for (const x of [-.68, .68]) { g.turn(x, -.15, [[.2, 2.08], [.12, 2.24], [.03, 2.3]], 0x2b2f33, SATIN); g.turn(x, -.15, [[0, 2.1], [.17, 2.1]], 0xffe8bd, LIT); g.rod([[x, 2.3, -.15], [x, 3.02, -.15]], .0101, dark); }
  },
  table(g, { wood = true }) { // small round table and two chairs at s -.75 and .75
    g.under(0, 0, 2.2, .95); g.turn(0, 0, [[.24, 0], [.24, .015], [.04, .03], [.03, .7], [.12, .71]], dark, SATIN); g.turn(0, 0, [[.36, .71], [.38, .72], [.38, .745], [.36, .752], [0, .752]], wood ? 0xb98d5c : 0xe9e6de, SATIN);
    for (const e of [-1, 1]) g.at(e * .75, 0, 0, e * PI / 2, () => { const c = 0x4a4038; for (const [x, z] of [[-.18, -.17], [.18, -.17], [-.18, .19], [.18, .19]]) g.rod([[x * .92, .45, z * .92], [x * 1.08, 0, z * 1.1]], .015, 0x3a3029, SATIN); g.run([[.21, .43], [.2, .46], [-.16, .45], [-.23, .52], [-.27, .84], [-.29, .84], [-.25, .5], [-.17, .42]].map(([z, y]) => [-z, y]), -.21, .21, c, SATIN, { smooth: g.near }); });
    if (g.near) { g.turn(-.12, .05, [[.028, .752], [.038, .85], [.036, .85]], 0xf5f3ee, SATIN, 8); g.turn(.13, -.08, [[.07, .752], [.075, .765], [0, .766]], 0xf5f3ee, SATIN, 8); }
  },
};
const TONES = [0xd8c9ae, 0x2b3440, 0xc6a25a, 0xeae5d9, 0x7d2f38, 0xd9b3ab, 0x51655c, 0xf1eee7, 0x8a5a3c, 0x9db3bd];
/** A row of boxes and bottles, w wide, none higher than h. */
function goods(g, x, y, z, w, seed, h) {
  const n = g.near ? round(w / .13) : g.level ? round(w / .2) : 5, step = w / n; for (let i = 0; i < n; i++) { const c = TONES[(i / (g.near ? 3 : 2) + seed * 3 | 0) % 10], t = h * (.6 + .4 * abs(sin(i * 1.7 + seed))), a = x - w / 2 + (i + .5) * step; if (g.near && (i / 3 + seed | 0) % 2) g.turn(a, z, [[step * .32, y], [step * .32, y + t * .62], [step * .13, y + t * .72], [step * .13, y + t * .9], [0, y + t * .92]], c, SATIN, 6); else g.box(a, y, z, step * (g.near ? .82 : .9), t, .16, c, SATIN, .004); }
}
function leaves(g, x, y, z, w, d, n, h, seed) {
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, u = x + ((i * .618 + seed * .3) % 1 - .5) * w, v = z + ((i * .381) % 1 - .5) * d, l = h * (.55 + .45 * abs(sin(i * 3.3 + seed))), r = .16 + l * .3, k = .055 + .03 * (i % 3), c = [0x3a5c3a, 0x4c7045, 0x5f8252, 0x2f4c33][i % 4], ex = cos(a), ez = sin(a) * .7, p = (f, e) => { const o = r * f * f, yy = y + l * (f * 1.25 - f * f * .45); return [u + ex * o - ez * e * k, yy, v + ez * o + ex * e * k]; };
    if (g.near) { const N = [ex * -.3, .8, -.4]; g.quad(p(0, -.2), p(0, .2), p(.5, 1), p(.5, -1), c, MATTE, [[0, -.6, -.3], [0, -.6, -.3], N, N]); g.quad(p(.5, -1), p(.5, 1), p(1, .08), p(1, -.08), c, MATTE, N); } else g.quad(p(0, -.3), p(0, .3), p(1, 1), p(1, -1), c, MATTE, [[0, -.6, 0], [0, -.6, 0], [0, .8, -.3], [0, .8, -.3]]); }
}

/** Every piece once, at its three levels, as number arrays: { name: [far, standard, near] }. Made when first asked for. */
export function assets(o) {
  const done = new Map();
  return (name, extra = {}) => {
    const key = name + JSON.stringify(extra); let p = done.get(key); if (p) return p;
    p = [0, 1, 2].map(level => { const g = maker(level); pieces[name](g, { ...o, ...extra }); return [g.solid, g.clear].map(l => ({ pos: Float32Array.from(l.pos), col: Uint8Array.from(l.col), uv: Int16Array.from(l.uv), idx: Uint16Array.from(l.idx) })); });
    p.name = name; let r = 0; const a = p[2][0].pos; for (let i = 0; i < a.length; i += 3) r = max(r, hypot(a[i], a[i + 2])); p.r = r; done.set(key, p); return p;
  };
}

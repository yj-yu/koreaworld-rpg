// The main altar on the summit of Taebaeksan: an oval ring of dry laid stones, open to the south, with a square altar
// inside. Evidence and estimates: contributions/assets/taebaek-cheonjedan.json. Model +Z is south, y 0 is the ground.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('taebaek-cheonjedan', { seed: 228, emissive: [.8, .5, .25] });
const C = { a: '#888884', b: '#6f7071', c: '#9d9c97', moss: '#74756b', dark: '#33322f', earth: '#7f796e', slab: '#99958a' };
const tone = () => mix(mix(C.a, C.b, s.rng()), s.rng() < .15 ? C.moss : C.c, s.rng() * .6);
const A = 4.75, B = 4.45, floor = 1.05, gap = .3, H = 2.75, FOOT = -1.8, lean = .2;
const at = (a, k, y) => [Math.sin(a) * (A + k), y, Math.cos(a) * (B + k)];
// A dry wall face of thin flat rubble: jittered facets, each tilted a little, over a dark core. P(t, y, out) gives a point.
function rubble(P, L, y0, y1, { w = .42, h = .178, relief = .07 } = {}) {
  let y = y0, row = 0;
  while (y < y1 - .05) {
    const k = h * (.75 + s.rng() * .6), n = Math.max(1, Math.round(L / (w * (.85 + s.rng() * .35)))), cut = range(n + 1, i => i === 0 || i === n ? i / n : (i + (s.rng() - .5) * .55) / n);
    for (let i = 0; i < n; i++) { const e = .025 / L, j = () => (s.rng() - .5) * k * .42, o = () => .015 + s.rng() * relief, a = cut[i] + e, b = cut[i + 1] - e; s.face([P(a, y + .015 + j() * .5, o()), P(b, y + .015 + j() * .5, o()), P(b, y + k - .012 + j(), o()), P(a, y + k - .012 + j(), o())], tone(), { vary: .1, shade: [.72, .72, 1.06, 1.06] }); }
    y += k; row++;
  }
}
// Angle 0 is south, where the steps climb through the ring. The outer face leans in as it rises.
const batter = y => (H - y) * lean, sweep = Math.PI * 2 - gap * 2, N = 40;
rubble((t, y, o) => at(gap + sweep * t, batter(y) + o, y), 28, FOOT, H);
rubble((t, y, o) => at(-gap - sweep * t, -1.05 - o, y), 21, floor - .1, H, { w: .56, h: .25 });
for (let i = 0; i < N; i++) {
  const a0 = gap + sweep * i / N, a1 = gap + sweep * (i + 1) / N;
  s.face([at(a0, batter(FOOT) - .02, FOOT), at(a1, batter(FOOT) - .02, FOOT), at(a1, -.02, H), at(a0, -.02, H)], C.dark, { shade: [.7, .7, 1, 1] });
  s.face([at(a1, -1.03, floor - .1), at(a0, -1.03, floor - .1), at(a0, -1.03, H), at(a1, -1.03, H)], C.dark);
  s.face([at(a0, 0, H), at(a1, 0, H), at(a1, -1.05, H), at(a0, -1.05, H)], C.b);
}
range(46, i => { const a = gap + .05 + (sweep - .1) * (i + .5) / 46, p = at(a, i % 2 ? -.3 : -.72, 0); s.stone(p[0], H - .06, p[2], .62 + s.rng() * .2, .14 + s.rng() * .12, .56, tone(), { turn: -a, vary: .1 }); });
// Earth floor with flat slabs.
s.face([...range(28, i => at(-i / 28 * Math.PI * 2, -1, floor))].reverse(), C.earth);
const slab = (x, z, y, w, d, h, col = tone()) => { const n = 6, r = range(n, () => .86 + s.rng() * .2), q = range(n, i => { const a = i / n * Math.PI * 2 + .5; return [x + Math.cos(a) * w / 2 * r[i], z + Math.sin(a) * d / 2 * r[i]]; }); s.face(q.map(p => [p[0], y, p[1]]).reverse(), col); range(n, i => { const a = q[i], b = q[(i + 1) % n]; s.face([[b[0], y - h, b[1]], [a[0], y - h, a[1]], [a[0], y, a[1]], [b[0], y, b[1]]], col, { shade: [.6, .6, .9, .9] }); }); };
for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.7) slab(x * 1.15, z * 1.1, floor + .05, 1.15, 1.1, .1);
// Low broad steps of big slabs between the wall ends, and the paved landing in front.
range(7, i => { const y = floor + .02 - i * .17; range(3, j => s.box(-.78 + j * .78 + (s.rng() - .5) * .06, y - 1, B - .9 + i * .36, .76, y - s.rng() * .025, .4, tone(), { lo: .7 })); });
for (const k of [-1, 1]) {
  const P = (u, y, o) => { const r = k > 0 ? u : 1 - u, q = at(k * gap, -1.05 + (1.05 + batter(y)) * r, y); return [q[0] - k * o, y, q[2]]; };
  s.face([P(0, floor - 2.4, -.01), P(1, floor - 2.4, -.01), P(1, H, -.01), P(0, H, -.01)], C.dark); rubble(P, 1.5, floor - 2.4, H, { w: .8, h: .32, relief: .1 });
}
range(4, r => { const z = B + 1.5 + r * .95, y = floor - 1.18 - r * .1; range(5, j => slab(-1.9 + j * .96 + (r % 2) * .35, z, y, 1.1, 1.06, .9, mix(C.slab, C.b, s.rng() * .5))); });
// Two rough ledges round the southern foot.
for (const [k, y, h] of [[2.2, .1, .55], [3.7, -.28, .5]]) for (const [a0, a1] of [[.55, 1.75], [-1.75, -.55]]) { const q = t => a0 + (a1 - a0) * t; rubble((t, v, o) => at(q(t), k + o, v), 8, y - h - 1.7, y, { w: .7, h: .34 }); range(9, i => { const u = q(i / 9), v = q((i + 1) / 9); s.face([at(u, k + .05, y), at(v, k + .05, y), at(v, k - 1.7, y), at(u, k - 1.7, y)], C.earth, { vary: .08 }); }); }
// Square altar of nine courses with the inscribed tablet on it.
range(3, r => { const w = 2.05 - r * .1; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { const q = -w / 2 + w * (i + .3 + r % 2 * .4) / 4, e = w / 2 - .2, [x, z] = [[q, e], [q, -e], [e, q], [-e, q]][k]; s.stone(x, floor + r * .3, z - 1, .7, .36, .52, tone(), { turn: i + r }); } });
s.box(0, floor, -1, 1.7, floor + .9, 1.7, C.dark); s.box(0, floor + .9, -1, 1.95, floor + 1.04, 1.95, C.c, { vary: .05, bottom: true });
s.box(0, floor + 1.04, -1.25, .74, floor + 1.18, .42, C.b); 
const stele = [[-.25, 0], [.25, 0], [.26, .78], [.14, .92], [-.13, .93], [-.26, .8]], Y = floor + 1.16;
s.face(stele.map(([x, y]) => [x, Y + y, -1.15]), '#8a887f'); s.face([...stele].reverse().map(([x, y]) => [x, Y + y, -1.34]), '#77756d');
stele.forEach((p, i) => { const q = stele[(i + 1) % 6]; s.face([[p[0], Y + p[1], -1.15], [p[0], Y + p[1], -1.34], [q[0], Y + q[1], -1.34], [q[0], Y + q[1], -1.15]], '#807e75'); });
// Red strokes of the three syllables on the tablet, drawn as plain bars.
const ink = (x, y, u, v) => { const d = Math.hypot(u - x, v - y), nx = -(v - y) / d * .012, ny = (u - x) / d * .012; s.face([[x - nx, Y + y - ny, -1.146], [u - nx, Y + v - ny, -1.146], [u + nx, Y + v + ny, -1.146], [x + nx, Y + y + ny, -1.146]].map(p => p), '#8c2d22'); };
const glyph = (cy, strokes) => strokes.forEach(([x, y, u, v]) => ink(-.1 + x * .02, cy + .1 - y * .02, -.1 + u * .02, cy + .1 - v * .02));
glyph(.68, [[2, 0, 4, 0], [0, 1.6, 6, 1.6], [1.5, 3, 4.5, 3], [4.5, 3, 4.5, 5], [4.5, 5, 1.5, 5], [1.5, 5, 1.5, 3], [8, 0, 8, 6], [8, 3, 10, 3], [2, 7, 2, 10], [2, 10, 9, 10]]);
glyph(.44, [[1, 0, 1, 5], [5, 0, 5, 5], [1, 2.5, 5, 2.5], [1, 5, 5, 5], [7, 0, 7, 6], [9.5, 0, 9.5, 6], [7, 3, 9.5, 3]]);
glyph(.2, [[1, 0, 6, 0], [6, 0, 2, 5], [8.5, 0, 8.5, 5], [6.3, 2.5, 8.5, 2.5], [2, 6.5, 8, 6.5], [8, 6.5, 8, 10], [8, 10, 2, 10], [2, 10, 2, 6.5]]);
// Offering candles in a windproof case.
for (const x of [-.7, .7]) { s.box(x, floor + 1.04, -.4, .22, floor + 1.3, .2, '#4a4640'); s.box(x, floor + 1.1, -.29, .1, floor + 1.22, .03, '#ffc46a', { glow: true }); }
// Loose rubble at the foot, the inscribed summit stone and the low curved wall that starts from it.
range(26, i => { const a = .5 + i / 26 * 5.3, d = 1.3 + s.rng() * 2.2, p = at(a, d, 0); s.stone(p[0], -.35 - Math.max(0, Math.cos(a)) * .5 - s.rng() * .15, p[2], .35 + s.rng() * .6, .4, .4 + s.rng() * .3, tone(), { turn: i }); });
s.at(21.9, 1.5, 12.2, -.7, () => {
  s.stone(0, -1, 0, 1.9, 1.5, 1.5, C.b); s.box(0, .3, 0, .72, 2.9, .42, '#b1aea5', { lo: .85 }); s.face([[-.36, 2.9, .21], [.36, 2.9, .21], [.3, 3.02, -.1], [-.3, 3.02, -.1]], '#b8b5ac');
  const g = (cy, L) => L.forEach(([x, y, u, v]) => { const d = Math.hypot(u - x, v - y), nx = -(v - y) / d * .024, ny = (u - x) / d * .024; s.face([[x - nx, cy + y - ny, .222], [u - nx, cy + v - ny, .222], [u + nx, cy + v + ny, .222], [x + nx, cy + y + ny, .222]], '#3a2c28'); });
  g(2.3, [[-.24, .12, .24, .12], [-.01, .26, -.01, .1], [-.24, -.24, -.01, .1], [-.01, .1, .24, -.24], [-.08, -.14, -.02, -.2]]);
  g(1.6, [[-.2, .16, .2, .16], [-.2, -.24, -.2, .16], [.2, -.24, .2, .16], [-.2, -.04, .2, -.04], [-.2, -.24, .2, -.24], [-.1, .16, 0, .27]]);
  g(.9, [[-.22, -.22, .22, -.22], [-.22, -.22, -.22, .08], [.22, -.22, .22, .08], [0, -.22, 0, .24]]);
});
const W = [[21.2, 13.2], [21, 17], [20.2, 21], [18.8, 25], [16.8, 29], [15.6, 31]], wall = t => { const q = Math.min(4.999, t * 5), i = q | 0, f = q - i; return [W[i][0] + (W[i + 1][0] - W[i][0]) * f, W[i][1] + (W[i + 1][1] - W[i][1]) * f]; };
const top = t => 2 - 4.5 * t ** 1.35;
for (const k of [1, -1]) rubble((t, y, o) => { const u = k > 0 ? 1 - t : t, p = wall(u); return [p[0] + k * (.35 + o), top(u) + y, p[1]]; }, 19, -1.5, 0, { w: .7, h: .3 });
range(12, i => { const a = i / 12, b = (i + 1) / 12, p = wall(a), q = wall(b); s.face([[p[0] - .42, top(a), p[1]], [q[0] - .42, top(b), q[1]], [q[0] + .42, top(b), q[1]], [p[0] + .42, top(a), p[1]]], C.c, { vary: .15 }); for (const k of [1, -1]) { const m = k > 0 ? q : p, n = k > 0 ? p : q, u = k > 0 ? b : a, v = k > 0 ? a : b; s.face([[m[0] + k * .34, top(u) - 1.6, m[1]], [n[0] + k * .34, top(v) - 1.6, n[1]], [n[0] + k * .34, top(v), n[1]], [m[0] + k * .34, top(u), m[1]]], C.dark); } });
await s.save();

// Byeongbangchi skywalk: a U shaped glass floored walk held out 11 m from the cliff beside its low visitor hall.
// Evidence and estimates: contributions/assets/sky-jeongseon-byeongbangchi.json. Model +Z looks out over the river bend.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('sky-jeongseon-byeongbangchi', { seed: 583 });
const C = { white: '#d9dbd8', steel: '#aab1b5', dark: '#3d4447', conc: '#9a968c', conc2: '#837f76', glass: '#23343c', sky: '#8fb3bd', wood: '#7d5a3d', wood2: '#94704d', cedar: '#9a6338', roof: '#565d61', rail: '#c9ced0' };
const F = 2.4;
// Plinth on the mapped triangular plan, board marked concrete toward the drop.
const plan = [[-22.6, -5.8], [-18.4, 8.1], [3, 8.1], [4, 10.6], [13.2, 10.6], [27, 3], [25, -12.4]];
s.mound(plan, F - .35, 17, .8, C.conc2, { topColor: C.conc });
for (let i = 0; i < plan.length; i++) {
  const p = plan[i], q = plan[(i + 1) % plan.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  s.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => {
    s.box(0, F - .4, 0, L + .3, F - .06, .7, C.white, { bottom: true, vary: .03 });
    if (i >= 1 && i < 5) { range(Math.round(L / 2.4), k => s.box(-L / 2 + 1.2 + k * L / Math.round(L / 2.4), -9, .32, .35, F - .4, .5, C.conc, { lo: .55 })); for (const y of [-6.5, -4.2, -1.9, .3]) s.box(0, y, .1, L, y + .08, .16, C.dark); }
  });
}
// Timber terrace.
const inside = (x, z) => { let c = false; for (let i = 0, j = plan.length - 1; i < plan.length; j = i++) { const [a, b] = [plan[i], plan[j]]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
for (let k = 0; k < 55; k++) { const z = -11.6 + k * .4; let a = null, b = null; for (let x = -22; x <= 27; x += .25) if (inside(x, z)) { a ??= x; b = x; } if (a !== null && b - a > 1) s.box((a + b) / 2, F - .36, z, b - a - .4, F, .36, k % 2 ? C.wood : C.wood2, { vary: .12 }); }
// Rail of slim posts, wires and a round cap along open edges.
function rail(path, y, { h = 1.2, gap = 1.35, out = 0 } = {}) {
  for (let i = 0; i + 1 < path.length; i++) {
    const [p, q] = [path[i], path[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / gap));
    s.bar([p[0], y + h, p[1]], [q[0], y + h, q[1]], .09, .07, C.rail);
    for (const w of [.25, .5, .75, 1]) s.bar([p[0], y + w, p[1]], [q[0], y + w, q[1]], .02, .025, C.steel);
    for (let k = 0; k < n; k++) { const t = k / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; s.box(x, y - .1, z, .07, y + h, .07, C.steel, { top: false }); }
  }
}
// The skywalk. Centre line: two straight legs joined by a half circle.
const CX = -8, R = 4.7, Z0 = 3.5, ZC = 13.2, W = 2.1, seg = 14;
const side = o => { const r = R + o; return [[CX - r, Z0], [CX - r, 8.1], [CX - r, ZC - 2.5], ...range(seg + 1, i => { const a = Math.PI - Math.PI * i / seg; return [CX + Math.cos(a) * r, ZC + Math.sin(a) * r]; }), [CX + r, ZC - 2.5], [CX + r, 8.1], [CX + r, Z0]]; };
const outer = side(W / 2), inner = side(-W / 2), K = outer.length, up = (p, y) => [p[0], y, p[1]];
for (let i = 1; i + 2 < K; i++) {
  const n = i < 3 || i > K - 5 ? 3 : 1;
  for (let k = 0; k < n; k++) {
    const L = (A, t) => [A[i][0] + (A[i + 1][0] - A[i][0]) * t, A[i][1] + (A[i + 1][1] - A[i][1]) * t], a = L(outer, k / n), b = L(outer, (k + 1) / n), c = L(inner, (k + 1) / n), d = L(inner, k / n);
    const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    // Laminated panels, two across, between flat steel bars.
    for (const [u, v] of [[.04, .49], [.51, .96]]) { const f = [m(a, d, u), m(b, c, u), m(b, c, v), m(a, d, v)].map(p => up(p, F)); s.face(f, C.sky, { vary: .08 }); s.face(f.map(p => [p[0], F - .06, p[2]]).reverse(), '#5c7a84'); }
    s.bar(up(a, F - .06), up(d, F - .06), .1, .16, C.steel);
    if (k === 0) s.bar(up(a, F - .42), up(d, F - .42), .2, .5, C.white);
  }
}
for (const E of [outer, inner]) for (let i = 1; i + 2 < K; i++) {
  s.bar(up(E[i], F - .4), up(E[i + 1], F - .4), .26, .78, C.white, { vary: .02 });
  s.bar(up(E[i], F - .84), up(E[i + 1], F - .84), .42, .08, C.steel); 
}
rail(outer.slice(1, -1), F); rail(inner.slice(1, -1), F);
// Raking struts from the cliff face to the underside, with plates.
for (const x of [CX - R, CX + R]) for (const o of [-.75, .75]) { s.bar([x + o, F - 6.6, 8.3], [x + o, F - .85, 13.4], .34, .42, C.white); s.box(x + o, F - 7.3, 8.3, .9, F - 6, .3, C.steel); }
for (const y of [-5.2, -3.4]) { const z = 8.3 + (y + 6.6) / 5.75 * 5.1; for (const x of [CX - R, CX + R]) s.bar([x - .75, F + y, z], [x + .75, F + y, z], .16, .16, C.steel); }
s.bar([CX - R, F - 3.4, 11.1], [CX + R, F - 3.4, 11.1], .2, .2, C.steel);
// Terrace rails left and right of the walk.
rail([[-22.4, -5.6], [-18.3, 7.9], [CX - R - 1.1, 7.9]], F); rail([[CX - R + 1.1, 7.9], [CX + R - 1.1, 7.9]], F); rail([[CX + R + 1.1, 7.9], [3.1, 7.9], [4.1, 10.4], [13.1, 10.4], [26.8, 2.9]], F);
// Visitor hall: glazed lookout room and ticket counter below one long shed roof.
s.at(3, F, -3.4, 0, () => {
  const hx = 15, hz = 3.9, h0 = 4.4, h1 = 3.4;
  s.box(0, -.4, 0, hx * 2 + .3, .12, hz * 2 + .3, C.conc2);
  s.face([[hx, 0, -hz], [-hx, 0, -hz], [-hx, h1, -hz], [hx, h1, -hz]], C.white); 
  range(30, i => s.box(-hx + .5 + i, .1, -hz - .04, .82, h1 - .05, .09, C.cedar, { vary: .16, lo: .8 }));
  for (const g of [1, -1]) { const f = [[g * hx, 0, hz], [g * hx, 0, -hz], [g * hx, h1, -hz], [g * hx, h0, hz]]; s.face(g > 0 ? f : f.reverse(), C.white); range(8, i => { const z = hz - .5 - i * .97; s.box(g * hx, .1, z, .1, h0 - (hz - z) * (h0 - h1) / (2 * hz) - .08, .8, C.cedar, { vary: .16, lo: .8 }); }); }
  // Glass front with mullions, a dim interior and lit panels.
  s.face([[-hx, 0, hz], [hx, 0, hz], [hx, h0, hz], [-hx, h0, hz]], C.dark);
  range(16, i => { const x = -hx + .94 + i * 1.875, door = i === 5 || i === 10, lit = i % 5 === 2; s.face([[x - .84, .16, hz + .02], [x + .84, .16, hz + .02], [x + .84, 2.6, hz + .02], [x - .84, 2.6, hz + .02]], lit ? '#e9c48a' : C.glass, { vary: .15, glow: lit, shade: [.8, .8, 1.1, 1.1] }); s.face([[x - .84, 2.75, hz + .02], [x + .84, 2.75, hz + .02], [x + .84, h0 - .2, hz + .02], [x - .84, h0 - .2, hz + .02]], mix(C.glass, C.sky, .25), { vary: .1 }); s.box(x - .94, 0, hz + .06, .1, h0, .14, C.white, { top: false }); if (door) for (const d of [-.1, .1]) s.box(x + d, .9, hz + .08, .04, 1.9, .06, C.rail); });
  for (const y of [.02, 2.6]) s.box(0, y, hz + .06, hx * 2, y + .14, .12, C.white);
  // Roof slab with ribs, deep eave on timber brackets.
  const e = 2.3, Y = z => h0 + (z - hz) * (h0 - h1) / (2 * hz), T = [[-hx - .8, hz + e], [hx + .8, hz + e], [hx + .8, -hz - .7], [-hx - .8, -hz - .7]];
  s.face(T.map(([x, z]) => [x, Y(z) + .34, z]), C.roof); s.face([...T].reverse().map(([x, z]) => [x, Y(z), z]), C.cedar, { shade: [.7, .7, .55, .55] });
  T.forEach(([x, z], i) => { const [u, v] = T[(i + 1) % 4]; s.face([[x, Y(z) - .02, z], [u, Y(v) - .02, v], [u, Y(v) + .4, v], [x, Y(z) + .4, z]], C.white); });
  range(25, i => { const x = -hx - .4 + i * 1.283; s.bar([x, Y(hz + e) + .37, hz + e], [x, Y(-hz - .7) + .37, -hz - .7], .05, .09, '#666d71'); });
  range(9, i => { const x = -hx + .1 + i * 3.73; s.bar([x, Y(hz + e - .2) - .14, hz + e - .2], [x, Y(hz) - .2, hz], .14, .24, C.wood, { ends: true }); if (i % 2 === 0) s.bar([x, 0, hz + e - .4], [x, Y(hz + e - .4) - .2, hz + e - .4], .16, .16, C.white); });
  range(8, i => s.box(-hx + 2 + i * 3.73, Y(hz + 1) - .1, hz + 1, .3, Y(hz + 1) - .02, .3, '#ffdba6', { glow: true, bottom: true }));
  // Counter and shoe cover bench by the walk.
  s.box(-11, 0, hz + 1.4, 3, 1.05, .7, C.cedar); s.box(-11, 1.05, hz + 1.4, 3.2, 1.13, .85, C.white); 
});
for (const x of [-15.6, 1.2, 5.6, 8.4]) { s.box(x, F, 5.4, 1.5, F + .46, .5, C.wood2, { vary: .1 }); }
// Coin telescopes and floor lights.
for (const [x, z] of [[-17.2, 7.2], [1.6, 7.2], [8, 9.6]]) { s.turn(x, z, [[F, .22], [F + .1, .2], [F + .12, .07], [F + 1.1, .06]], C.dark, { sides: 8 }); s.bar([x, F + 1.18, z - .35], [x, F + 1.3, z + .35], .22, .24, C.steel, { ends: true }); }
for (let i = 3; i < K - 4; i += 3) { const p = outer[i]; s.box(p[0], F + .02, p[1], .1, F + .12, .1, '#cfe9f2', { glow: true }); }
await s.save();

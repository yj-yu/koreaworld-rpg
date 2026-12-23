// Taebaek station house on its mapped plan, 46 m along the tracks with a projecting entrance hall toward the square.
// Evidence and estimates: contributions/assets/station-branch-taebaek.json. Model +Z faces the square, -Z the platform.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('station-branch-taebaek', { seed: 1973, emissive: [.85, .74, .5] });
const C = { panel: '#d6d4cc', panel2: '#c6c3b9', stone: '#8d877c', granite: '#a09b91', glass: '#25363f', glass2: '#3c5661', frame: '#e4e6e5', dark: '#33383b', roof: '#4c5a66', roof2: '#566572', fascia: '#e9e8e2', blue: '#1d4c86', steel: '#9aa1a4', brick: '#8a5a43', wood: '#7a573c' };
const lit = () => s.rng() < .3;
// Wall in a frame facing +z: 1.1 m panels with open joints and a stone base.
function wall(x0, x1, y0, y1, base = 1) {
  s.face([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], C.dark);
  const n = Math.max(1, Math.round((x1 - x0) / 1.55)), w = (x1 - x0) / n, r = Math.max(1, Math.round((y1 - y0 - base) / 1.05)), h = (y1 - y0 - base) / r;
  for (let i = 0; i < n; i++) { const a = x0 + i * w + .02, b = a + w - .04; if (base) s.face([[a, y0, .07], [b, y0, .07], [b, y0 + base - .03, .07], [a, y0 + base - .03, .07]], C.stone, { vary: .12, shade: [.7, .7, 1, 1] }); for (let j = 0; j < r; j++) { const y = y0 + base + j * h, k = j === r - 1 ? .84 : 1; s.face([[a, y + .02, .04], [b, y + .02, .04], [b, y + h - .02, .04], [a, y + h - .02, .04]], C.panel, { vary: .035, shade: [1, 1, k, k] }); } }
}
function windows(x0, x1, y0, y1, n, { band = true, rows = 2 } = {}) {
  s.box((x0 + x1) / 2, y0 - .12, .08, x1 - x0 + .2, y0, .24, C.frame); s.box((x0 + x1) / 2, y1, .08, x1 - x0 + .2, y1 + .1, .2, C.frame, { bottom: true });
  s.face([[x0, y0, .07], [x1, y0, .07], [x1, y1, .07], [x0, y1, .07]], C.dark);
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, g = lit(); s.box(a, y0, .11, .08, y1, .1, C.frame, { top: false }); for (let j = 0; j < rows; j++) { const p = y0 + (y1 - y0) * (j ? .34 : 0) + .05, q = y0 + (y1 - y0) * (rows === 1 || j ? 1 : .34) - .05; s.face([[a + .08, p, .09], [b - .06, p, .09], [b - .06, q, .09], [a + .08, q, .09]], g && j ? '#f0d9a4' : mix(C.glass, C.glass2, s.rng()), { glow: g && !!j, shade: [.85, .85, 1.15, 1.15] }); } }
  s.box(x1, y0, .11, .08, y1, .1, C.frame, { top: false });
}
const X0 = -19.6, X1 = 26.2, ZB = -6, ZF = 4.7, H = 8.3;
s.box((X0 + X1) / 2, -4, (ZB + ZF) / 2, X1 - X0 + .3, .03, ZF - ZB + .3, C.stone, { lo: .5 });
// Main body: platform side, square side and ends.
s.at(0, 0, ZF, 0, () => {
  wall(10.2, X1, 0, H); windows(11.4, 25.2, 1.1, 3.3, 9); windows(11.4, 25.2, 4.9, 7.1, 9);
  wall(X0, .8, 0, H); windows(-18.6, -8.6, 1.1, 3.3, 7); windows(-18.6, -.4, 4.9, 7.1, 12);
  s.box((X0 + .8) / 2, 4, .1, .8 - X0, 4.18, .2, C.fascia); s.box((10.2 + X1) / 2, 4, .1, X1 - 10.2, 4.18, .2, C.fascia);
});
s.at(0, 0, ZB, Math.PI, () => { wall(-X1, -X0, 0, H); windows(-25, -10, 1.1, 3.3, 10); windows(-2, 18.2, 1.1, 3.3, 13); windows(-25, 18.4, 4.9, 7.1, 26, { rows: 1 }); s.box(-6, 0, .1, 6.4, 3.5, .16, C.frame); range(4, i => s.face([[-8.9 + i * 1.5, .1, .2], [-7.6 + i * 1.5, .1, .2], [-7.6 + i * 1.5, 2.9, .2], [-8.9 + i * 1.5, 2.9, .2]], '#e9d6ab', { glow: i === 1, vary: .1 })); });
s.at(X1, 0, (ZF + ZB) / 2, Math.PI / 2, () => { wall(-5.35, 5.35, 0, H); windows(-3.4, 3.4, 4.9, 7.1, 5); windows(-3.4, .6, 1.1, 3.3, 3); s.box(2.8, 0, .1, 1.2, 2.3, .12, C.wood); });
s.at(X0, 0, (ZF + ZB) / 2, -Math.PI / 2, () => { wall(-5.35, 5.35, 0, H); windows(-3.4, 3.4, 4.9, 7.1, 5); windows(-3.4, 3.4, 1.1, 3.3, 5); });
// Standing seam roofs: long hipped roof with a deep eave, then the entrance gable cutting into it.
function hipRoof(x0, x1, z0, z1, y, rise, o = .9) {
  const a = x0 - o, b = x1 + o, c = z0 - o, d = z1 + o, m = (c + d) / 2, r = (d - c) / 2, yt = y + rise;
  s.face([[a, y - .02, d], [a, y - .02, c], [b, y - .02, c], [b, y - .02, d]], C.fascia, { shade: [.62, .62, .62, .62] });
  for (const [p, q] of [[[a, d], [b, d]], [[b, d], [b, c]], [[b, c], [a, c]], [[a, c], [a, d]]]) s.face([[p[0], y - .02, p[1]], [q[0], y - .02, q[1]], [q[0], y + .42, q[1]], [p[0], y + .42, p[1]]], C.fascia, { shade: [.85, .85, 1, 1] });
  const L = x => Math.max(0, Math.min(r, Math.min(x - a, b - x)));
  const n = Math.round((b - a) / .62); for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n, col = i % 2 ? C.roof : C.roof2; for (const k of [1, -1]) { const E = k > 0 ? d : c, f = [[u, y + .42, E], [v, y + .42, E], [v, y + .42 + rise * L(v) / r, E - k * L(v)], [u, y + .42 + rise * L(u) / r, E - k * L(u)]]; s.face(k > 0 ? f : f.reverse(), col, { vary: .04 }); if (L(u) > 1) s.bar([u, y + .46, E], [u, y + .46 + rise * L(u) / r, E - k * L(u)], .05, .08, '#657481'); } }
  const w = Math.round((d - c) / .62), M = z => Math.min(z - c, d - z); for (let i = 0; i < w; i++) { const u = c + (d - c) * i / w, v = c + (d - c) * (i + 1) / w; for (const k of [1, -1]) { const E = k > 0 ? b : a, f = [[E, y + .42, v], [E, y + .42, u], [E - k * M(u), y + .42 + rise * M(u) / r, u], [E - k * M(v), y + .42 + rise * M(v) / r, v]]; s.face(k > 0 ? f : f.reverse(), i % 2 ? C.roof : C.roof2, { vary: .04 }); } }
  s.bar([a + r, yt + .5, m], [b - r, yt + .5, m], .34, .2, C.roof2); for (const [x, k] of [[a, 1], [b, -1]]) for (const z of [c, d]) s.bar([x, y + .47, z], [x + k * r, yt + .48, m], .26, .14, C.roof2);
}
hipRoof(X0, X1, ZB, ZF, H, 2.5);
// Lower ticket wing beside the hall.
s.box(-3.45, -4, 6.6, 8.5, .03, 4.1, C.stone, { lo: .5 });
s.at(0, 0, 8.5, 0, () => { wall(-7.7, .8, 0, 4.1); windows(-6.9, .2, 1.1, 3.1, 5); }); s.at(-7.7, 0, 6.6, -Math.PI / 2, () => { wall(-1.9, 1.9, 0, 4.1); windows(-1.2, 1.2, 1.1, 3.1, 2); });
s.box(-3.6, 4.05, 6.75, 9, 4.5, 4.5, C.fascia, { bottom: true, hi: 1 }); s.box(-3.6, 4.5, 6.75, 8.6, 4.56, 4.1, '#6c7073');
// Entrance hall: tall glazed gable.
const ex = 5.5, ew = 4.7, ez = 11.7, eh = 8.6, er = 4;
s.box(ex, -4, 8.2, ew * 2 + .2, .03, 7.2, C.stone, { lo: .5 });
for (const k of [-1, 1]) s.at(ex + k * ew, 0, 8.2, k * Math.PI / 2, () => { wall(-3.5, 3.5, 0, eh); windows(-2.5, 2.5, k < 0 ? 5 : 1.1, 7.4, 4); });
s.at(ex, 0, ez, 0, () => {
  s.face([[-ew, 0, 0], [ew, 0, 0], [ew, eh, 0], [0, eh + er, 0], [-ew, eh, 0]], C.dark);
  for (const k of [-1, 1]) { s.box(k * (ew - .45), 0, .1, .9, eh + .1, .3, C.panel, { lo: .8 }); s.box(k * (ew - .45), 0, .14, .94, 1, .34, C.stone); }
  const Y = x => eh + er * (1 - Math.abs(x) / ew) - .55, cols = 8, w = (ew * 2 - 1.8) / cols;
  for (let i = 0; i < cols; i++) {
    const a = -ew + .9 + i * w, b = a + w, ys = [.12, 2.7, 4.2, 5.6, 7, 8.4]; if (i) s.box(a, 0, .1, .09, Y(a), .16, C.frame, { top: false });
    for (let j = 0; j < ys.length; j++) { const p = ys[j], q = j < 5 ? ys[j + 1] - .08 : null, g = j < 2 ? i % 3 !== 0 : s.rng() < .35, col = g ? '#f1dcab' : mix(C.glass, C.glass2, s.rng()); if (j === 2) continue; const f = q ? [[a + .06, p, .04], [b - .06, p, .04], [b - .06, q, .04], [a + .06, q, .04]] : [[a + .06, p, .04], [b - .06, p, .04], [b - .06, Math.max(p, Y(b - .06)), .04], [a + .06, Math.max(p, Y(a + .06)), .04]]; s.face(f, col, { vary: .06, glow: g, shade: [.85, .85, 1.1, 1.1] }); }
  }
  for (const y of [2.62, 5.52, 6.92, 8.32]) s.box(0, y, .1, ew * 2 - 1.8, y + .1, .16, C.frame, { bottom: true });
  // Name board with plainly drawn letters.
  s.box(0, 4.18, .16, 7.7, 5.48, .22, C.blue, { bottom: true });
  const st = (cx, k, S) => S.forEach(([x, y, u, v]) => { const d = Math.hypot(u - x, v - y), nx = -(v - y) / d * .055, ny = (u - x) / d * .055, P = (a, b) => [cx + (a - 5) * k + 0, 4.83 + (5 - b) * k]; const A = P(x, y), B = P(u, v); s.face([[A[0] - nx, A[1] + ny, .285], [A[0] + nx, A[1] - ny, .285], [B[0] + nx, B[1] - ny, .285], [B[0] - nx, B[1] + ny, .285]].reverse(), '#ffffff', { glow: true }); });
  st(-1.6, .092, [[1, .5, 5.5, .5], [1, 2.7, 5.2, 2.7], [1, .5, 1, 5.2], [1, 5.2, 5.5, 5.2], [7, 0, 7, 9], [9.3, 0, 9.3, 9.6], [7, 4, 9.3, 4]]);
  st(-.1, .092, [[1, 0, 1, 5], [5, 0, 5, 5], [1, 2.5, 5, 2.5], [1, 5, 5, 5], [7, 0, 7, 5.6], [9.3, 0, 9.3, 5.8], [7, 2.6, 9.3, 2.6], [2, 7, 9.3, 7], [9.3, 7, 9.3, 10]]);
  st(1.45, .092, [[1.2, .6, 4.6, .6], [4.6, .6, 4.6, 4.6], [4.6, 4.6, 1.2, 4.6], [1.2, 4.6, 1.2, .6], [6, 1.6, 9, 1.6], [6, 3.6, 9, 3.6], [9, 0, 9, 5.6], [2, 7, 9, 7], [9, 7, 9, 10]]);
  // Doors, canopy.
  for (const x of [-1.5, -.5, .5, 1.5]) { s.box(x, .1, .12, .06, 2.6, .1, C.steel, { top: false }); s.box(x + .12, 1, .16, .04, 1.6, .05, C.dark); }
  s.box(0, 3.1, 1.75, ew * 2 + 1, 3.45, 3.6, C.fascia, { bottom: true }); s.box(0, 3.02, 1.75, ew * 2 - 1, 3.1, 2.6, C.wood, { bottom: true });
  for (const x of [-4.2, -1.4, 1.4, 4.2]) { s.turn(x, 3.1, [[-1.2, .16], [3.1, .16]], C.steel, { sides: 10, cap: false }); s.box(x, 2.99, 1.4, .5, 3.03, .5, '#fff0cc', { glow: true, bottom: true }); }
  // Clock.
  const P = r => range(20, i => [Math.cos(i / 10 * Math.PI) * r, 9.6 + Math.sin(i / 10 * Math.PI) * r]); s.face(P(.8).map(p => [...p, .2]), C.dark); s.face(P(.7).map(p => [...p, .22]), '#f6f3e6', { glow: true }); s.bar([0, 9.6, .25], [-.28, 9.85, .25], .06, .03, C.dark); s.bar([0, 9.6, .25], [.1, 10.18, .25], .05, .03, C.dark);
});
{ // entrance roof
  const z0 = -.7, z1 = ez + 1.1, o = .9, sl = er / ew, yb = eh - o * sl; for (const k of [-1, 1]) { const n = 22; for (let i = 0; i < n; i++) { const p = z1 + (z0 - z1) * i / n, q = z1 + (z0 - z1) * (i + 1) / n, f = [[ex + k * (ew + o), yb + .3, p], [ex + k * (ew + o), yb + .3, q], [ex, eh + er + .3, q], [ex, eh + er + .3, p]]; s.face(k > 0 ? f : f.reverse(), i % 2 ? C.roof : C.roof2, { vary: .04 }); s.bar([ex + k * (ew + o), yb + .34, p], [ex, eh + er + .34, p], .05, .08, '#657481'); }
    const g = [[ex + k * (ew + o), yb - .02, z1], [ex, eh + er - .02, z1], [ex, eh + er + .36, z1], [ex + k * (ew + o), yb + .36, z1]]; s.face(k > 0 ? g : g.reverse(), C.fascia); const u = [[ex, eh + er - .02, z1], [ex, eh + er - .02, ez - 1], [ex + k * (ew + o), yb - .02, ez - 1], [ex + k * (ew + o), yb - .02, z1]]; s.face(k > 0 ? u.reverse() : u, C.wood, { shade: [.7, .7, .7, .7] }); s.face(k > 0 ? [[ex + k * (ew + o), yb - .02, z1], [ex + k * (ew + o), yb - .02, z0], [ex + k * (ew + o), yb + .36, z0], [ex + k * (ew + o), yb + .36, z1]] : [[ex + k * (ew + o), yb - .02, z0], [ex + k * (ew + o), yb - .02, z1], [ex + k * (ew + o), yb + .36, z1], [ex + k * (ew + o), yb + .36, z0]], C.fascia); }
  s.bar([ex, eh + er + .42, z1], [ex, eh + er + .42, z0], .3, .16, C.roof2, { ends: true });
}
// Steps, ramp, rails, planters, flagpoles and a bench row in front.
range(8, i => s.box(ex, -3, ez + 3.7 + i * .36, 11.4, -.02 - i * .15, .37, C.granite, { vary: .06 })); s.box(ex, -3, ez + 1.85, 11.4, -.01, 3.5, C.granite);
for (const x of [ex - 5.4, ex, ex + 5.4]) { s.bar([x, .95, ez + 3.6], [x, -.25, ez + 6.5], .06, .06, C.steel); for (const [z, y] of [[3.7, .95], [6.4, -.2]]) s.box(x, y - 1.2, ez + z, .06, y, .06, C.steel); }
s.face([[-7.6, -1.3, 12.9], [-7.6, -1.3, 11.4], [ex - 5.7, -.01, 11.8], [ex - 5.7, -.01, 13.3]].reverse(), C.granite, { shade: [.9, .9, .9, .9] }); s.box(-3.9, -3, 13.2, 7.4, -.9, .2, C.stone);
for (const x of [14, 18.5, 23]) { s.box(x, -3, 7.4, 3.6, -.25, 1.5, C.granite, { lo: .6 }); range(5, i => s.turn(x - 1.3 + i * .65, 7.4 + (i % 2 - .5) * .3, [[-.3, .3], [.15, .48], [.55, .34], [.72, 0]], mix('#38522d', '#6f8a45', s.rng()), { sides: 6, cap: false, vary: .1 })); }
for (const x of [-15, -13, -11]) { s.box(x, -3, 7.6, .7, -.6, .7, C.granite); s.turn(x, 7.6, [[-.6, .06], [8.2, .035]], C.frame, { sides: 6 }); s.turn(x, 7.6, [[8.2, .1], [8.35, 0]], '#c9a24a', { sides: 6, cap: false }); }
await s.save();

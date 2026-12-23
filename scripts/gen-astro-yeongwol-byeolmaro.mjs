// Byeolmaro observatory on the summit ridge of Bongnaesan: a long hall between a domed round tower and a round stair
// tower, with a sliding roof observation deck. Evidence and estimates: contributions/assets/astro-yeongwol-byeolmaro.json.
// Model +Z faces the valley and the town below, -Z the arrival yard.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('astro-yeongwol-byeolmaro', { seed: 799, emissive: [.8, .66, .42] });
const C = { wall: '#d3d2cb', wall2: '#bdbcb4', base: '#8b867b', glass: '#21323c', glass2: '#3b5663', frame: '#e6e8e8', dark: '#2f3437', dome: '#c3c9cd', dome2: '#aab2b7', seam: '#8f989d', roof: '#6d7274', steel: '#a4abae', wood: '#7c5b41', granite: '#9a948a' };
const F = 3.2, S1 = 3.7, top = F + S1 * 3, X0 = -19.3, X1 = 17.5, ZB = -8, ZF = 5.5;
function wall(x0, x1, y0, y1, { w = 1.7, h = 1.23, color = C.wall } = {}) {
  s.face([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], C.base);
  const n = Math.max(1, Math.round((x1 - x0) / w)), r = Math.max(1, Math.round((y1 - y0) / h)), a = (x1 - x0) / n, b = (y1 - y0) / r;
  for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const p = x0 + i * a + .02, q = y0 + j * b + .02; s.face([[p, q, .04], [p + a - .04, q, .04], [p + a - .04, q + b - .04, .04], [p, q + b - .04, .04]], color, { vary: .04 }); }
}
function windows(x0, x1, y0, y1, n, { light = .25 } = {}) {
  s.face([[x0 - .1, y0 - .1, .07], [x1 + .1, y0 - .1, .07], [x1 + .1, y1 + .1, .07], [x0 - .1, y1 + .1, .07]], C.frame);
  s.box((x0 + x1) / 2, y0 - .18, .16, x1 - x0 + .4, y0 - .06, .22, C.frame);
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n + .05, b = x0 + (x1 - x0) * (i + 1) / n - .05, g = s.rng() < light; for (const [p, q] of [[y0, y0 + (y1 - y0) * .66 - .04], [y0 + (y1 - y0) * .66 + .04, y1]]) s.face([[a, p, .1], [b, p, .1], [b, q, .1], [a, q, .1]], g ? '#e8cf9c' : mix(C.glass, C.glass2, s.rng()), { glow: g, shade: [.8, .8, 1.2, 1.2] }); }
}
function rail(path, y) { for (let i = 0; i + 1 < path.length; i++) { const [p, q] = [path[i], path[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.5)); for (const h of [.35, .7, 1.12]) s.bar([p[0], y + h, p[1]], [q[0], y + h, q[1]], h > 1 ? .07 : .03, h > 1 ? .06 : .03, C.steel); for (let k = 0; k <= n; k++) s.box(p[0] + (q[0] - p[0]) * k / n, y, p[1] + (q[1] - p[1]) * k / n, .06, y + 1.1, .06, C.steel, { top: false }); } }
// Foundations down the slope.
s.box((X0 + X1) / 2, -14, (ZB + ZF) / 2, X1 - X0 + .2, F - S1 + .02, ZF - ZB + .2, C.base, { lo: .5, vary: .02 });
// Hall: lower storey opens to the valley, three storeys above the yard.
s.at(0, 0, ZF, 0, () => {
  wall(X0, X1, F - S1, top + .5);
  windows(-6, 14.5, F - 2.9, F - .8, 9, { light: .3 });
  for (let f = 0; f < 2; f++) { windows(-17.2, -9.6, F + .9 + f * S1, F + 3 + f * S1, 4); windows(-7.4, 7.4, F + .55 + f * S1, F + 3.1 + f * S1, 8, { light: .35 }); windows(9.6, 15.8, F + .9 + f * S1, F + 3 + f * S1, 3); }
  windows(-17.2, -9.6, F + .9 + 2 * S1, F + 2.8 + 2 * S1, 4); windows(9.6, 15.8, F + .9 + 2 * S1, F + 2.8 + 2 * S1, 3);
  for (let f = 0; f < 3; f++) s.box((X0 + X1) / 2, F - .28 + f * S1, .12, X1 - X0, F - .04 + f * S1, .24, C.wall2, { bottom: true });
  for (const x of [-8.5, 8.5]) s.box(x, F - S1, .15, .8, top + .5, .5, C.wall2, { lo: .8 });
});
s.at(0, 0, ZB, Math.PI, () => {
  wall(-X1, -X0, F - 1, top + .5); windows(-16, -5.6, F + .9, F + 2.9, 6); windows(6.4, 17.4, F + .9, F + 2.9, 6); for (const f of [1, 2]) windows(-16, 17.4, F + .9 + f * S1, F + 2.8 + f * S1, 18, { light: .15 });
  for (let f = 1; f < 3; f++) s.box((-X1 - X0) / 2, F - .28 + f * S1, .12, X1 - X0, F - .04 + f * S1, .24, C.wall2, { bottom: true });
  // Entrance: glazed lobby under a curved canopy on two columns.
  s.box(.4, F - 1.5, 1.5, 9.4, F, 3, C.granite, { lo: .7 });
  windows(-3.8, 4.6, F + .1, F + 3.1, 6, { light: .7 });
  range(7, i => { const a = -.5 + i / 7, b = -.5 + (i + 1) / 7, Y = t => F + 3.9 - 1.5 * t * t * 1.4, x = t => .4 + t * 10.4; s.face([[x(a), Y(a) + .2, -.1], [x(a), Y(a) + .2, 3.6], [x(b), Y(b) + .2, 3.6], [x(b), Y(b) + .2, -.1]], C.dome, { vary: .05 }); s.face([[x(a), Y(a), 3.6], [x(b), Y(b), 3.6], [x(b), Y(b) + .2, 3.6], [x(a), Y(a) + .2, 3.6]], C.frame); s.face([[x(b), Y(b), -.1], [x(b), Y(b), 3.6], [x(a), Y(a), 3.6], [x(a), Y(a), -.1]], C.wood, { shade: [.7, .7, .7, .7] }); });
  for (const x of [-3.7, 4.5]) s.turn(x, 3.1, [[F - 1.5, .2], [F + 3.35, .17]], C.steel, { sides: 10, cap: false });
  for (const x of [-1.6, 2.4]) s.box(x, F + 3.5, 1.8, .5, F + 3.56, .5, '#ffe9bd', { glow: true, bottom: true });
  range(4, i => s.box(.4, F - 2.4, 3.2 + i * .36, 9.4, F - .14 - i * .16, .37, C.granite, { vary: .05 }));
});
s.at(X1, 0, (ZB + ZF) / 2, Math.PI / 2, () => { wall(-6.75, 6.75, F - S1, top + .5); });
s.at(X0, 0, (ZB + ZF) / 2, -Math.PI / 2, () => { wall(-6.75, 6.75, F - S1, top + .5); });
// Roof deck, parapet and the sliding roof house on its rails.
s.box((X0 + X1) / 2, top - .2, (ZB + ZF) / 2, X1 - X0 - .1, top + .04, ZF - ZB - .1, C.roof);
for (const [x, z, w, d] of [[(X0 + X1) / 2, ZF, X1 - X0 + .3, .3], [(X0 + X1) / 2, ZB, X1 - X0 + .3, .3], [X0, (ZB + ZF) / 2, .3, ZF - ZB], [X1, (ZB + ZF) / 2, .3, ZF - ZB]]) s.box(x, top + .02, z, w, top + .72, d, C.frame, { vary: .03 });
rail([[X0 + .3, ZF - .2], [X1 - .3, ZF - .2], [X1 - .3, ZB + .2], [X0 + .3, ZB + .2]], top + .7);
s.at(3.5, top, -1.6, 0, () => {
  for (const z of [-4.1, 4.1]) { s.box(0, 0, z, 15.4, 1.5, .25, C.wall2, { vary: .03 }); s.box(3.6, 1.5, z, 23, 1.68, .28, C.steel); for (const x of [9, 12, 14.8]) s.box(x - .2, 0, z, .2, 1.5, .2, C.steel, { top: false }); }
  for (const x of [-7.6, 7.6]) s.box(x, 0, 0, .25, 1.5, 8.2, C.wall2);
  // Roof carriage drawn half open, telescopes standing in the open end.
  const N = 10, a0 = 3.2, L0 = -7.8, L1 = 2.4, P = t => { const a = Math.PI * t; return [-Math.cos(a) * 4.35, 1.7 + Math.sin(a) * 2.7]; };
  for (let i = 0; i < N; i++) { const [z0, y0] = P(i / N), [z1, y1] = P((i + 1) / N); range(5, k => { const x0 = L0 + (L1 - L0) * k / 5, x1 = L0 + (L1 - L0) * (k + 1) / 5; s.face([[x0, y1, z1], [x0, y0, z0], [x1, y0, z0], [x1, y1, z1]].reverse(), (i + k) % 2 ? C.dome : C.dome2, { vary: .04 }); }); for (const x of [L0, L1]) s.bar([x, y0, z0], [x, y1, z1], .2, .24, C.frame); }
  const endcap = range(N + 1, i => { const [z, y] = P(i / N); return [L0 + .05, y, z]; }); s.face([[L0 + .05, 1.7, 4.35], ...endcap.slice(1, -1).reverse(), [L0 + .05, 1.7, -4.35]].reverse(), C.wall2);
  for (const [x, z, r] of [[4.2, 0, .2], [6.2, -2, .14], [6.2, 2, .14], [3.6, 2.6, .12]]) { s.turn(x, z, [[0, .26], [1.5, .2]], C.dark, { sides: 8 }); s.bar([x - .5, 1.5, z], [x + .7, 2.7, z + .3], r * 2, r * 2, '#eceeee', { ends: true }); s.bar([x - .3, 1.7, z], [x - .55, 1.45, z], r * 2.3, r * 2.3, C.dark, { ends: true }); }
});
// Main round tower with the silver observing dome.
const TX = -24, TZ = -1.6, TR = 4.9, ty = top + 1.9, seg = 24;
s.turn(TX, TZ, [[-12, TR], [F - S1, TR]], C.base, { sides: seg, cap: false, shade: [.5, .9] });
range(seg, i => { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, P = (t, r, y) => [TX + Math.sin(t) * r, y, TZ + Math.cos(t) * r]; const H = [F - S1, F, F + S1, F + 2 * S1, ty];
  for (let j = 0; j < 4; j++) { s.face([P(a, TR, H[j]), P(b, TR, H[j]), P(b, TR, H[j + 1]), P(a, TR, H[j + 1])], C.wall, { vary: .03 }); if (j && j < 4 && i % 3 && (i < 7 || i > 14)) { const g = s.rng() < .25, k = (b - a) * .1; s.face([P(a + k, TR + .06, H[j] + .8), P(b - k, TR + .06, H[j] + .8), P(b - k, TR + .06, H[j] + 2.8), P(a + k, TR + .06, H[j] + 2.8)], g ? '#e8cf9c' : mix(C.glass, C.glass2, s.rng()), { glow: g, shade: [.8, .8, 1.2, 1.2] }); s.bar(P(a + k * .4, TR + .08, H[j] + .8), P(a + k * .4, TR + .08, H[j] + 2.8), .1, .1, C.frame); } } });
for (const y of [F, F + S1, F + 2 * S1]) s.turn(TX, TZ, [[y - .28, TR], [y - .28, TR + .16], [y - .04, TR + .16], [y - .04, TR]], C.wall2, { sides: seg, cap: false, flat: true });
s.turn(TX, TZ, [[ty - .1, TR], [ty - .1, TR + 1.1], [ty + .15, TR + 1.1], [ty + .15, 3.9]], C.frame, { sides: seg, cap: false, flat: true });
rail(range(17, i => { const a = i / 16 * Math.PI * 2; return [TX + Math.cos(a) * (TR + 1), TZ + Math.sin(a) * (TR + 1)]; }), ty + .15);
s.turn(TX, TZ, [[ty + .1, 4.05], [ty + 1.5, 4.05]], C.wall2, { sides: seg, cap: false }); s.turn(TX, TZ, [[ty + 1.45, 4.3], [ty + 1.75, 4.3]], C.steel, { sides: seg });
const DR = 4.15, dy = ty + 1.75, D = (a, e, r = DR) => [TX + Math.sin(a) * Math.cos(e) * r, dy + .5 + Math.sin(e) * r, TZ + Math.cos(a) * Math.cos(e) * r];
s.turn(TX, TZ, [[dy, DR], [dy + .5, DR]], C.dome, { sides: seg, cap: false });
for (let i = 0; i < seg; i++) for (let j = 0; j < 7; j++) { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, e = j / 7 * Math.PI / 2, f = (j + 1) / 7 * Math.PI / 2; s.face(j < 6 ? [D(a, e), D(b, e), D(b, f), D(a, f)] : [D(a, e), D(b, e), D(a, f)], i % 2 ? C.dome : C.dome2, { vary: .04 }); if (i % 2 === 0 && j < 6) s.bar(D(a, e, DR + .02), D(a, f, DR + .02), .05, .06, C.seam); }
// Shutter slot, raised rims, with the telescope inside.
for (let j = 0; j < 9; j++) { const e = .12 + j * .165, f = e + .165, r = DR + .1, q = (o, t, R) => { const c = D(.35, t, R); return [c[0] + Math.cos(.35) * o, c[1], c[2] - Math.sin(.35) * o]; }; s.face([q(-.72, e, r), q(.72, e, r), q(.72, f, r), q(-.72, f, r)], j < 6 ? '#14191c' : C.dome); for (const o of [-.8, .8]) s.bar(q(o, e, r + .06), q(o, f, r + .06), .18, .24, C.frame); }
{ const c = D(.35, .75, DR - .2), d = D(.35, .75, DR + .55); s.bar(c, d, .85, .85, '#e4e6e6', { ends: true }); }
// Round stair tower at the east end.
s.turn(19.1, -1.4, [[-14, 3.9], [F - S1, 3.9]], C.base, { sides: 20, cap: false, shade: [.5, .9] }); s.turn(19.1, -1.4, [[F - S1, 3.9], [top + 2.2, 3.9]], C.wall, { sides: 20, cap: false }); s.turn(19.1, -1.4, [[top + 2.2, 4.3], [top + 2.6, 4.3], [top + 3.6, .3]], C.dome2, { sides: 20 }); s.turn(19.1, -1.4, [[top + 2.2, 0], [top + 2.2, 4.3]], C.frame, { sides: 20, cap: false });
range(5, i => { const a = .5 + i * .42, w = .15, P = (t, y) => [19.1 + Math.sin(t) * 3.97, y, -1.4 + Math.cos(t) * 3.97]; for (let f = 0; f < 5; f++) { const y = F - 2.6 + f * 3.05, g = s.rng() < .3; s.face([P(a - w, y), P(a + w, y), P(a + w, y + 2.5), P(a - w, y + 2.5)], g ? '#e8cf9c' : C.glass2, { glow: g, vary: .1 }); } });
// Arrival yard and valley side lookout terrace.
s.mound([[-16, -19], [14, -19], [14, -7.9], [-16, -7.9]], F - .62, 10, 4, '#837a68', { topColor: '#8f8b82' });
s.box(1, -12, 9.1, 24, F - S1, 7.2, C.base, { lo: .5 }); s.box(1, F - S1, 9.1, 24.3, F - S1 + .12, 7.5, C.wood, { bottom: true }); range(15, i => s.box(1, F - S1 + .12, 5.9 + i * .48, 24.2, F - S1 + .16, .44, C.wood, { vary: .14 }));
rail([[-11, 5.8], [-11, 12.7], [13, 12.7], [13, 5.8]], F - S1 + .14);
for (const x of [-6, 1, 8]) { s.turn(x, 12, [[F - S1, .2], [F - S1 + 1.1, .07]], C.dark, { sides: 8 }); s.bar([x, F - 2.5, 11.7], [x, F - 2.35, 12.45], .24, .26, C.steel, { ends: true }); }
// Low red shielded path lights.
for (const [x, z, y] of [[-14, -17, F - .6], [-5, -18, F - .6], [5, -18, F - .6], [12.6, -17, F - .6], [-10.4, 9, F - 3.5], [12.4, 9, F - 3.5]]) { s.box(x, y - .3, z, .16, y + .7, .16, C.dark); s.box(x, y + .55, z, .19, y + .64, .19, '#ff7a4a', { glow: true }); }
await s.save();

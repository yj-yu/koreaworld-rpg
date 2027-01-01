// Hwaam Cave: the log entrance hall on its paved yard with two mine headframes, and the monorail station by the car
// park below with the track that climbs away from it.
// Evidence and estimates: contributions/assets/cave-jeongseon-hwaam.json. y = 0 is 448 m, about the car park level.
import { range, Site } from './gen-taebaek-kit.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

const s = new Site('cave-jeongseon-hwaam', { seed: 1934 }), RY = -1.854, Y = 30;
const C = { log: '#7e4b27', log2: '#8f5a30', post: '#a1683a', tile: '#4b4f52', ridge: '#35393b', frame: '#5a3a33', plank: '#7a4a35', pave: '#b5614a', dark: '#1c1a18', white: '#e4e2da', terra: '#b4532f', brick: '#a4553a', steel: '#3a3d3e', stone: '#8d877c', yellow: '#e2b32a', grey: '#a7abad', blue: '#2a84b8', deck: '#5b4a43' };
const M = ([x, z]) => [x * Math.cos(RY) - z * Math.sin(RY), x * Math.sin(RY) + z * Math.cos(RY)];
const map = fn => s.at(0, 0, 0, -RY, fn);

// Entrance hall: stacked logs, a gable front with trussed porch and a dark passage.
s.mound([[2, -14], [-14, -6], [-22, 20], [-4, 24], [16, 14], [20, -4]].map(M), Y, 11, 9, '#6b6a4d', { topColor: C.pave });
s.mound([[-4, 24.2], [-22, 20.2], [-25, 50], [-14, 56], [-5, 40]].map(M), Y, 11, 9, '#6b6a4d', { topColor: C.pave });
{ const hx = 7.4, z0 = -17, z1 = -2.6, e = 4.3, r = 8.4, R = 9.2, F = .9;
  s.box(0, Y - 3, (z0 + z1) / 2, hx * 2, Y + e, z1 - z0, C.log, { skip: 'flr', top: false, lo: .7 });
  const logs = (L, n, k = .42) => range(n, i => { for (const [a, b, sh] of [[0, k / 2, .72], [k / 2, k, 1.1]]) { const p = a ? .13 : 0, q = a ? 0 : .13; s.face([[-L / 2, i * k + a, p], [L / 2, i * k + a, p], [L / 2, i * k + b, q], [-L / 2, i * k + b, q]], i % 2 ? C.log : C.log2, { vary: .05, shade: [sh, sh, 1, 1] }); } });
  for (const k of [-1, 1]) s.at(k * hx, Y, (z0 + z1) / 2, k * Math.PI / 2, () => logs(z1 - z0, 11));
  s.at(0, Y, z1, 0, () => {
    logs(hx * 2, 11); range(9, i => { const y = e + .1 + i * .42, w = R * (1 - (y - e + .5) / (r - e + .5)) - .3; if (w > .3) s.box(0, y, -.3, w * 2, y + .4, .5, i % 2 ? C.log : C.log2, { vary: .05, skip: 'b' }); });
    s.box(-.1, 0, .1, 3.4, 3.2, .3, C.dark); for (const x of [-1.95, 1.75]) s.box(x, 0, .16, .3, 3.4, .34, C.post); s.box(-.1, 3.2, .16, 4, 3.6, .36, C.post);
    // Porch of round posts under a log beam with rafter ends.
    for (const x of [-7, -2.6, 2.4, 7]) s.turn(x, 1.7, [[0, .27], [3.7, .24]], C.post, { sides: 8 });
    s.bar([-7.4, 3.8, 1.7], [7.4, 3.8, 1.7], .42, .42, C.post, { ends: true }); range(15, i => s.bar([-7 + i, 4.12, -.2], [-7 + i, 4.12, 2.2], .2, .2, C.post, { ends: true }));
    s.face([[-7.4, 4.24, 2.1], [7.4, 4.24, 2.1], [7.4, 4.4, .1], [-7.4, 4.4, .1]], C.log2);
    s.bar([0, 4.5, 1.5], [0, r - .4, 1.5], .3, .3, C.post); s.bar([-4.6, 5.9, 1.5], [4.6, 5.9, 1.5], .3, .3, C.post); for (const k of [-1, 1]) s.bar([0, 5.2, 1.5], [k * 3.2, 6.6, 1.5], .22, .24, C.post);
    write(s, '화암동굴', 0, 5.2, 1.86, 1.05, '#f1ead6', { gap: .3, w: .17 });
    for (const x of [-4.8, 4.8]) s.box(x, 2.6, .4, .3, 3.1, .3, '#ffd58a', { glow: true, bottom: true });
  });
  for (const k of [-1, 1]) {
    const n = 20, zf = z1 + 2.6, zb = z0 - F, P = (z, t, d = 0) => [k * R * (1 - t), Y + e - .5 + (r - e + .5) * t + d, z], w = (zf - zb) / n, f = (p, c, o) => s.face(k > 0 ? p : [...p].reverse(), c, o);
    range(n, i => { const a = zf - i * w, m = a - w / 2, b = a - w; f([P(a, 0), P(m, 0, .1), P(m, 1, .1), P(a, 1)], C.tile, { shade: [.7, 1.05, 1.15, .8] }); f([P(m, 0, .1), P(b, 0), P(b, 1), P(m, 1, .1)], C.tile, { shade: [1.05, .7, .8, 1.15] }); });
    f([P(zf, 0, -.24), P(zf, 1, -.24), P(zb, 1, -.24), P(zb, 0, -.24)], C.log, { shade: [.6, .6, .6, .6] });
    for (const z of [zf - .06, zb + .06]) { s.bar(P(z, 0, -.12), P(z, 1, -.12), .16, .42, C.post); s.bar(P(z, 0, .12), P(z, 1, .12), .34, .16, C.ridge); }
    s.bar(P(zf, 0, -.12), P(zb, 0, -.12), .1, .24, C.ridge);
  }
  s.bar([0, Y + r + .15, z1 + 2.7], [0, Y + r + .15, z0 - F], .42, .46, C.ridge, { ends: true }); s.box(0, Y + r + .3, z1 + 2.5, .3, Y + r + 1.05, .4, C.ridge);
  // Low side annex and the grey service cabin on the right.
  s.box(13, Y - 4, -11.5, 10.4, Y + 2.9, 11, '#6d5a49', { lo: .7 }); s.box(13, Y + 2.9, -11.5, 11, Y + 3.2, 11.6, C.tile, { bottom: true }); s.box(9.4, Y, -3.2, 2.4, Y + 3, 3, '#8f979b'); s.box(9.4, Y + .1, -1.68, 1.2, Y + 2.2, .06, '#5d666b');
}
// Lattice headframe with its wheel, arm and hanging board.
const tower = (x, z, w, h, n) => s.at(x, Y, z, 0, () => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(a * w, 0, b * w, .32, h, .32, C.frame); s.box(a * w, 0, b * w, .5, .5, .5, C.steel); }
  range(n + 1, i => { const y = .7 + i * (h - .9) / n; for (const k of [-1, 1]) { s.bar([-w, y, k * w], [w, y, k * w], .2, .28, C.frame); s.bar([k * w, y, -w], [k * w, y, w], .2, .28, C.frame); if (i < n) { const q = y + (h - .9) / n, d = i % 2 ? 1 : -1; s.bar([-w * d, y, k * w], [w * d, q, k * w], .16, .24, C.frame); s.bar([k * w, y, w * d], [k * w, q, -w * d], .16, .24, C.frame); } } });
});
const wheel = (x, y, z, r, ax) => { const p = i => { const a = i / 14 * Math.PI * 2; return ax ? [x, y + Math.sin(a) * r, z + Math.cos(a) * r] : [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; s.tube(range(15, p), .07, C.steel, { sides: 5 }); for (const i of [0, 2, 4, 5]) s.bar(p(i), p(i + 7), .06, .06, C.steel); };
const board = (x, y, z, w, h, text) => { s.box(x, y, z, w, y + h, .16, C.plank, { bottom: true }); range(3, i => s.box(x, y + (i + 1) * h / 4, z + .02, w, y + (i + 1) * h / 4 + .035, .16, '#4e2e21', { skip: 'blr' })); for (const k of [-1, 1]) s.bar([x + k * w * .36, y + h, z], [x + k * w * .36, y + h + .9, z], .05, .05, C.steel); if (text) write(s, text, x, y + h / 2, z + .12, .58, '#f1ead6', { gap: .08, w: .085 }); };
tower(7.6, 7, .75, 11.4, 6); wheel(7.6, Y + 10.4, 7.95, .62, false); s.bar([1.2, Y + 8.6, 7], [14, Y + 8.6, 7], .28, .36, C.frame, { ends: true }); board(3.4, Y + 5.9, 7, 3.6, 1.8, '');
// Raking headframe over an ore box.
s.at(-7.4, Y, 7.4, 0, () => {
  s.box(0, 0, 0, 3.4, 2.1, 2.6, C.frame, { lo: .8 }); range(3, i => s.box(0, .5 + i * .5, 0, 3.46, .55 + i * .5, 2.66, '#40281f')); s.box(2.4, .3, 0, 1.4, 2.2, 2.2, C.frame);
  for (const z of [-1, 1]) { s.box(-1.4, 2.1, z, .3, 7.2, .3, C.frame); s.box(-.3, 2.1, z, .3, 7.2, .3, C.frame); s.box(.8, 2.1, z, .3, 10.4, .3, C.frame); s.bar([-1.5, 7.1, z], [.8, 9.4, z], .24, .3, C.frame); s.bar([.8, 9.2, z], [3.1, 5.9, z], .24, .3, C.frame); s.bar([3.1, 6, z], [1, 3.2, z], .24, .3, C.frame); s.bar([-1.5, 4.2, z], [1, 4.2, z], .2, .28, C.frame); s.bar([-1.5, 7.2, z], [1.2, 7.2, z], .2, .28, C.frame); }
  for (const [x, y] of [[.8, 10.2], [.8, 9], [-1.4, 7.2], [3.1, 6], [1, 3.4]]) s.bar([x, y, -1], [x, y, 1], .24, .28, C.frame);
}); wheel(-7.1, Y + 9.6, 8.7, .62, false); s.bar([-13, Y + 7.3, 7.4], [-.4, Y + 7.3, 7.4], .28, .34, C.frame, { ends: true }); board(-2.4, Y + 4.7, 7.4, 3.9, 1.7, '정선화암동굴');

// Monorail station beside the car park, in map axes.
map(() => s.at(-84.5, 0, 24, -.22, () => {
  const g = .4; // local z runs south along the car park
  s.box(-.6, -4, 8.4, 12.6, g, 16.4, '#a9604a'); s.box(1.6, -4, -8, 8, 6.2, 17, C.white, { lo: .75 }); s.box(1.6, 6.2, -8, 8.8, 6.7, 17.8, C.terra, { bottom: true });
  s.box(1.2, g, 6.4, 8.4, 3.7, 11, C.brick, { lo: .75, top: false }); s.box(-3.1, g, 6, .1, 3.6, 8, C.dark, { top: false }); s.box(1, g + .2, 11.95, 6, 3.4, .1, C.dark);
  for (const [x, z] of [[-6.3, 16], [-6.3, 10.6], [-6.3, 5.4], [-6.3, .8], [-.4, 16], [5, 16]]) s.turn(x, z, [[g, .34], [3.8, .34]], C.terra, { sides: 8, cap: false });
  s.box(-.6, 3.7, 8.4, 13, 7.4, 17, '#4b4742', { bottom: true, skip: 'f' }); s.box(-.6, 3.7, 8.4, 13.6, 4.2, 17.6, '#d9b6a4', { bottom: true }); s.box(-.6, 7.1, 8.4, 13.7, 7.6, 17.7, C.white, { bottom: true });
  s.box(-.6, 4.2, 16.95, 13, 7.1, .1, '#8d8b88', { skip: 'b' }); s.box(-1.4, 4.4, 17.02, 9.6, 6.9, .1, '#5b3f97'); for (let i = 0; i < 5; i++) s.box(-6.4 + i * 1.55 + 1, 5, 17.08, i % 2 ? .9 : 1.2, 5.3 + (i % 3) * .3, .04, '#e9e3ef', { skip: 'blr' });
  s.at(-7.14, 0, 8.4, -Math.PI / 2, () => { s.face([[-8, 4.4, 0], [8, 4.4, 0], [8, 6.9, 0], [-8, 6.9, 0]], '#24303a'); range(9, i => s.box(-8 + i * 2, 4.4, .02, .12, 6.9, .08, '#9aa0a2', { skip: 'b' })); });
  s.face([[-7.4, 7.62, 17.2], [6.2, 7.62, 17.2], [6.2, 8.3, 8.4], [-7.4, 8.3, 8.4]], C.terra); s.face([[6.2, 7.62, -.4], [-7.4, 7.62, -.4], [-7.4, 8.3, 8.4], [6.2, 8.3, 8.4]], C.terra); for (const k of [-1, 1]) { const x = k > 0 ? 6.2 : -7.4, t = [[x, 7.6, 17.2], [x, 7.6, -.4], [x, 8.3, 8.4]]; s.face(k > 0 ? t : t.reverse(), C.terra); }
  s.box(3, 7.4, 4, 5, 10.6, 8, C.brick, { hi: 1.1 }); s.box(3, 10.6, 4, 5.4, 10.9, 8.4, C.terra);
  s.at(-2.45, 0, -8, -Math.PI / 2, () => range(5, i => { s.box(-6.4 + i * 3.2, 1, .02, 2, 2.6, .08, '#33424c'); s.box(-6.4 + i * 3.2, 3.8, .02, 2, 5.2, .08, i % 3 ? '#33424c' : '#dcd0a4', { glow: i % 3 === 0 }); }));
}));
// Rack track: twin rails on a dark truss with short posts, and a stepped three part car.
map(() => {
  const T = [[-80.4, 1.6, 36], [-80.6, 2, 42], [-81, 3.2, 50], [-81.8, 4.9, 58], [-82.6, 7.1, 66], [-83.2, 9.6, 74], [-83.8, 12.2, 82], [-84.8, 14.9, 90], [-86.4, 16.8, 98], [-88.6, 18.8, 106]];
  T.forEach((p, i) => { if (i === T.length - 1) return; const q = T[i + 1], n = 4, L = k => p.map((v, j) => v + (q[j] - v) * k / n); for (const d of [-.45, .45]) s.bar([p[0] + d, p[1], p[2]], [q[0] + d, q[1], q[2]], .16, .22, C.steel); s.bar([p[0], p[1] - .7, p[2]], [q[0], q[1] - .7, q[2]], .16, .16, C.steel); range(n, k => { const a = L(k), b = L(k + 1); s.bar([a[0] - .45, a[1] - .1, a[2]], [b[0], b[1] - .7, b[2]], .07, .07, C.steel); s.bar([a[0], a[1] - .7, a[2]], [b[0] + .45, b[1] - .1, b[2]], .07, .07, C.steel); }); for (const k of [0, 2]) { const a = L(k); s.box(a[0], a[1] - 7, a[2], .34, a[1] - .6, .34, C.steel); } });
  const e = T[9]; s.box(e[0], e[1] - 6, e[2] + .9, 2.4, e[1] + 1, .8, C.stone);
  range(3, i => { const z = 59 + i * 4.3, y = 5.6 + i * 1.28, x = -81.9 - i * .38; s.at(x, y, z, -.09, () => {
    s.box(0, 0, 0, 2, 1.25, 4, C.grey, { bottom: true, lo: .85 }); s.box(0, 1.25, 0, 2, 2.8, 4, C.yellow, { top: false }); s.face([[-1, 2.8, 2], [1, 2.8, 2], [1, 3.35, -0], [-1, 3.35, 0]].map(([a, b, c]) => [a, b + (c ? .5 : 0), c]), C.yellow); s.face([[-1, 3.35, 0], [1, 3.35, 0], [1, 2.8, -2], [-1, 2.8, -2]], C.yellow);
    for (const k of [-1, 1]) { s.at(k * 1.01, 0, 0, k * Math.PI / 2, () => { s.face([[-1.8, 1.4, 0], [-.05, 1.4, 0], [-.05, 2.7, 0], [-1.8, 2.7, 0]], '#1d2226'); s.face([[.05, 1.4, 0], [1.8, 1.4, 0], [1.8, 2.7, 0], [.05, 2.7, 0]], '#1d2226'); }); const f = [[k, 2.8, 2], [k, 2.8, -2], [k, 3.35, 0], [k, 3.3, 2]]; s.face(k > 0 ? f : f.reverse(), C.yellow); }
  }); });
  // Retired blue car on a timber deck.
  s.at(-91, 0, 52, -.2, () => { s.box(0, -4, 0, 4, 1.4, 12, C.deck, { lo: .7 }); for (const z of [-3, 3]) { s.box(.2, 1.5, z, 2, 2.4, 5.4, C.blue); s.box(.2, 3.8, z, 2.1, 4.2, 5.6, C.blue, { bottom: true }); s.box(.2, 4.2, z, 1, 4.5, 1.6, C.white); for (const a of [-2.6, -.9, .9, 2.6]) for (const k of [-.9, 1.3]) s.box(k, 2.4, z + a, .16, 3.8, .2, C.white, { top: false }); } for (const y of [.5, 1]) s.bar([-1.95, 1.4 + y, -6], [-1.95, 1.4 + y, 6], .08, .1, C.deck); });
});
await s.save();

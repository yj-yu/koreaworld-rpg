// The gates of Jungbu market: gates 1 and 2 on Euljiro under one long white board, gate 5 on the south side, and the end of the arcade over gate 1.
//   Read off Kakao Map road view of June 2026 by eye (sizes +-0.3 m, 추정). The round mark is our own drawing, not the market's.
import { pic, ratio } from './jungbu-art.js';
import { SIGN } from './jungbu-goods.js';
const WHITE = '#eceff1', GREY = '#8f9599', { PI, sin, cos } = Math;
export const GATES = [
  { id: 'north', x: 1943.3, z: -16.2, posts: [0, 11.1, 30.2], turn: PI, long: 30.2 }, // looks north, over Euljiro
  { id: 'south', x: 1970.4, z: 213.6, posts: [0, 18.6], turn: 0, long: 18.6 },
];
function word(B, n, x, y, z, h) { const w = h * ratio(n); B.face(x, y, z, w, h, '#ffffff', pic(n), SIGN); return w; }
/** ground(x, z): height; F: height every part of the gate is built from */
export function gate(B, g, ground, far) {
  const lo = 4.4, hi = 6.1, y = Math.max(...g.posts.map(p => ground(g.x + p, g.z))), T = .42;
  for (const p of g.posts) { const q = ground(g.x + p, g.z); B.at(g.x + p, q, g.z).box(0, -.1, 0, .44, hi - .1 + y - q, .44, '#a5abaf', { sides: 'flrb' }).box(0, 0, 0, .62, .5, .62, '#7f8589', { sides: 'flrbt' }); }
  const m = g.x + g.long / 2; B.at(m, y, g.z).box(0, lo, 0, g.long + .5, hi - lo, T, WHITE, { sides: 'lrtu' }).box(0, lo - .09, 0, g.long + .5, .09, T + .1, '#c9595c', { sides: 'flrbtu' }).box(0, hi, 0, g.long + .6, .08, T + .12, GREY, { sides: 'flrbt' });
  const n = far ? 4 : Math.round(g.long / 2.5), w = (g.long + .5) / n, z = T / 2 + .015;
  for (const back of [0, 1]) {
    const f = g.turn + back * PI, X = v => (g.turn ? -1 : 1) * v; B.at(m, y, g.z, f); for (let i = 0; i < n; i++) B.face(-(g.long + .5) / 2 + (i + .5) * w, lo, T / 2, w, hi - lo, '#ffffff', i % 2 ? pic('gplain') : pic('gplain', 1, 0, 0, 1), SIGN);
    if (g.id === 'south') { word(B, 'g5', -7.6, lo + .5, z, .7); word(B, 'gmark', -3.5, lo + .14, z, 1.42); word(B, 'gname', 1.1, lo + .16, z, 1.36); if (!far) word(B, 'ghan', 7, lo + .5, z, .55); continue; }
    // seen from Euljiro the span of gate 1 is on the left hand, from inside it is on the right
    const a = back ? -1 : 1, one = 30.2 / 2 - 5.55, two = one - 15.1; // middles of the two spans, along the board as one faces it
    word(B, 'g1', a * one + (back ? 3.9 : -4.4 + 0), lo + .45, z, .72); word(B, 'gmark', a * one - 1.9, lo + .14, z, 1.42); word(B, 'gname', a * one + 1.95, lo + .2, z, 1.22);
    word(B, 'gbest', a * two - .6, lo + .42, z, 1.06); word(B, 'g2', a * two + 6.2, lo + .45, z, .72); word(B, 'ghan', a * two - 7, lo + .5, z, .6);
  }
  if (g.id === 'north') { // the lamp crown on the middle post
    B.at(g.x + 11.1, y + hi, g.z); B.box(0, 0, 0, .3, .55, .3, '#6e7478', { sides: 'flrb' }); for (let k = 0; k < 7; k++) { const x = -1.2 + k * .4, h = .62 - Math.abs(k - 3) * .02; B.box(x, .5 + Math.abs(k - 3) ** 2 * .035, 0, .36, h * .8, .8, k % 2 ? '#c8352c' : '#d9453a', { sides: 'flrbt' }); } B.box(0, 1.15, 0, .09, 1.5, .09, '#33383c', { sides: 'flrb' }); for (const s of [0, PI]) B.at(g.x + 11.1, y + hi, g.z, g.turn + s).face(0, 1.35, .06, 1.15, 1.15, '#ffffff', pic('gmark', 0, .18, 1, 1), SIGN);
  }
}
/** what stands behind gate 1: the thin curved canopy, the banner, louvres, the band of circles and the half round panel */
export function mouth(B, ground, far) {
  const x = 1947.6, z = -13.6, y = ground(x, z), W = 9.2, R = (W * W / 4 + .9 * .9) / 1.8, a0 = Math.asin(W / 2 / R), n = far ? 4 : 8; B.at(x, y, z, PI);
  const P = (k, r = 0) => { const a = -a0 + 2 * a0 * k / n; return [(R + r) * sin(a), 3.7 + (R + r) * cos(a) - (R - .9), 0]; };
  for (let k = 0; k < n; k++) { const p = P(k), q = P(k + 1), t = (v, d) => [v[0], v[1], d]; B.quad(t(p, 2.3), t(q, 2.3), t(q, -.2), t(p, -.2), '#ffffff', pic('poly')); const u = P(k, .14), v = P(k + 1, .14); B.quad(t(p, 2.34), t(q, 2.34), t(v, 2.34), t(u, 2.34), '#e4e7e8'); if (!far) B.line([p[0], p[1] - .03, 2.2], [p[0], p[1] - .03, 2.26], .05, '#b9bec1'); }
  for (const s of [-1, 1]) B.box(s * W / 2, 0, 2.1, .16, 3.8, .16, '#c3c8ca', { sides: 'flrb' });
  B.face(0, 2.72, 2.2, 5.4, .84, '#ffffff', pic('gban')); B.at(x, y, z).face(0, 2.72, -2.18, 5.4, .84, '#ffffff', pic('gban')).at(x, y, z, PI);
  const L = 10.4, bot = 6.35; B.box(0, bot, -.3, L, 3.3, .5, '#cfd2d0', { sides: 'lrtbu' }); const m = far ? 2 : 6; for (let i = 0; i < m; i++) { const X = -L / 2 + (i + .5) * L / m; B.face(X, bot, -.04, L / m, 2.3, '#ffffff', pic('louv')); if (!far) B.box(X + L / m / 2, bot, 0, .09, 2.3, .1, '#f1f3f2', { sides: 'flr' }); }
  ['#b4483f', '#3f6da0', '#4a8a55', '#d9b341'].forEach((c, i) => B.box(0, bot + 1.72 + i * .13, .01, L, .1, .05, c, { sides: 'f' }));
  for (let i = 0; i < 2; i++) B.face((i - .5) * L / 2, bot + 2.3, 0, L / 2, 1.0, '#ffffff', i ? pic('gmos', 1, 0, 0, 1) : pic('gmos'));
  // the half round panel, cut out of its picture
  const [u0, v0, u1, v1] = pic('gsun'), r = 4.1, h = 3.9, k = far ? 6 : 12, y0 = bot + 3.3; for (let i = 0; i < k; i += 2) { const q = j => { const t = PI * j / k; return [r * cos(t), y0 + h * sin(t), -.05]; }; B.quadUv([0, y0, -.05], q(i), q(i + 1), q(i + 2), p => [u0 + (u1 - u0) * (.5 + p[0] / r * .49), v0 + (v1 - v0) * (.02 + (p[1] - y0) / h * .96)], SIGN); B.quad([0, y0, -.2], q(i + 2).map((v, j) => j === 2 ? -.2 : v), q(i + 1).map((v, j) => j === 2 ? -.2 : v), q(i).map((v, j) => j === 2 ? -.2 : v), '#a9a287'); }
}

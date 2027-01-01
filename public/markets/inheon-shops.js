// The shop fronts of Inheon Market, drawn into the row of kit/row.js: a fixed brown canopy before the house, from its edge a long striped awning that rolls out over the lane, under it a board with raised
// letters and a plate with the number of the stall, wide metal lamps, and the open shop with its goods. Round boards with the name hang across the way. Seen by eye, see inheon-signs.js.
import { SHEETS, lin, stock } from './yeongcheon-shops.js';
import { GOODS, parasol } from './yongmun-shops.js';
import { AWN, PAPERS } from './inheon-signs.js';
export { GOODS, SHEETS, lin };
const { min, max, floor, round, sin, cos, PI } = Math, mul = (c, k) => c.map(v => v * k), dot = s => s.replaceAll('|', '\u00b7');
const POST = lin('#8a7a63'), SKIRT = lin('#3a332d'), DARK = lin('#232425'), STEEL = lin('#a9adae'), WHITE = [1, 1, 1], WALLS = ['#cdc6b8', '#c4c8c6', '#c8bda6', '#b5b9ba'].map(lin);
/** Heights in metres: TOP of the open front, board over it, canopy above, where the cloth starts and where it ends */
export const H = { top: 2.5, board: .58, lid: 3.5, from: 3.44, to: 2.64, hang: .3 };
/** How far the cloth reaches over the lane from the front: never over the middle */
export const reach = s => min(s.front - .38, 2.35);
const STRIPE = .125;
/** The awning: stripes that run down towards the lane, a hanging edge, the tube at the front, folding arms below */
function awning(M, at, box, s, far) {
  const a = s.w / 2 - .03, [c0, c1, line] = AWN[s.sign.awn || 0].map(lin), f0 = .12, f1 = reach(s), n = max(2, round(a * 2 / (far ? STRIPE * 2 : STRIPE))), d = a * 2 / n, both = (P, c, lit = .1) => { M.face(...P, { col: c, lit }); M.face(P[1], P[0], P[3], P[2], { col: mul(c, .62), lit: lit + .12 }); };
  const mid = (f0 + f1) / 2, um = (H.from + H.to) / 2 - .035; // the cloth sags a little
  for (let i = 0; i < n; i++) { const x0 = -a + i * d, x1 = x0 + d, c = mul(far ? c0.map((v, k) => (v + c1[k]) / 2) : i % 2 ? c1 : c0, .94 + .12 * s.r('aw' + (i >> 3))), e = far ? 0 : .012;
    if (far) both([at(x0, H.to, f1), at(x1, H.to, f1), at(x1, H.from, f0), at(x0, H.from, f0)], i % 2 ? mul(c, .86) : c);
    else for (const [fa, ua, fb, ub] of [[f0, H.from, mid, um], [mid, um, f1, H.to]]) { both([at(x0, ub, fb), at(x1 - e, ub, fb), at(x1 - e, ua, fa), at(x0, ua, fa)], c); M.face(at(x1 - e, ub, fb), at(x1, ub, fb), at(x1, ua, fa), at(x1 - e, ua, fa), { col: line, lit: .1 }); }
    both([at(x0, H.to - H.hang, f1), at(x1 - e, H.to - H.hang, f1), at(x1 - e, H.to, f1), at(x0, H.to, f1)], far && i % 2 ? c1 : far ? c0 : c, .06); if (!far) M.face(at(x1 - e, H.to - H.hang, f1), at(x1, H.to - H.hang, f1), at(x1, H.to, f1), at(x1 - e, H.to, f1), { col: line, lit: .06 }); }
  box(0, H.to - .03, f1 - .03, a * 2, .05, .05, STEEL); box(0, H.from - .02, .07, a * 2 + .04, .12, .15, lin('#d9d6cc'));
  if (!far) for (const k of [-1, 1]) { const x = k * (a - .25), p = [at(x - .02, 2.98, .06), at(x + .02, 2.98, .06), at(x + .02 - k * .2, 2.72, f1 - .06), at(x - .02 - k * .2, 2.72, f1 - .06)]; M.face(...p, { col: STEEL }); M.face(p[1], p[0], p[3], p[2], { col: STEEL }); }
}
/** A wide metal shade on a cord with its bulb: what hangs over the goods everywhere here */
function lamp(M, at, x, u, f, on) {
  const P = (k, R, y) => at(x + cos(k * PI / 4) * R, u + y, f + sin(k * PI / 4) * R); M.box(...at(x, u + .2, f), 0, .012, H.top + .1 - u, .012, DARK); M.box(...at(x, u + .13, f), 0, .09, .1, .09, DARK);
  for (let k = 0; k < 8; k++) { M.face(P(k + 1, .2, 0), P(k, .2, 0), P(k, .06, .14), P(k + 1, .06, .14), { col: [.5, .51, .5] }); M.face(P(k, .2, 0), P(k + 1, .2, 0), P(k + 1, .06, .14), P(k, .06, .14), { col: [.8, .78, .7], lit: on * .5 }); M.face(P(k, .065, .03), P(k + 1, .065, .03), at(x, u - .02, f), at(x, u - .02, f), { col: [1, .96, .85], lit: on }); }
}
/** The open end of a row: steel sheets in cream paint or dark boards, each with its joint, a darker foot where the street splashes it */
function side(M, at, k, a, deep, h, t, s) {
  const wood = s.r('end') < .4, base = lin(wood ? '#5d4a3a' : '#d3ccb4'), n = max(1, round(deep / (wood ? .22 : .46))), x = k * (a + .004);
  for (let i = 0; i < n; i++) { const f1 = .03 - deep * i / n, f0 = .03 - deep * (i + 1) / n, c = mul(base, .9 + .14 * s.r('e' + k + i)); for (const [u0, u1, m] of [[0, .25, .68], [.25, h, 1]]) { const q = (fa, fb, d) => M.face(...t([at(x, u0, fb), at(x, u0, fa), at(x, u1, fa), at(x, u1, fb)]), { col: mul(c, m * d) }); q(f0 + .014, f1, 1); q(f0, f0 + .014, .45); } }
}
/** one shop: kit/row.js calls it in place of its own drawing. r right, u up, f towards the lane */
export function draw(s, M, { at, box, panel, far }) {
  const q = s.sign, K = GOODS[s.trade], w = s.w, a = w / 2, D = s.depth, { yaw, r } = s, top = H.top, back = max(0, (s.wall || 0) - s.front - D), G = (n, x, u, f, o) => (n === 'gangjeong' ? M.tray('tteokbokki', ...at(x, u, f), yaw, { far, ...o, col: [.78, .62, .42] }) : M.tray(n, ...at(x, u, f), yaw, { far, ...o })), flat = (x0, x1, u, f0, f1, o) => M.face(at(x0, u, f1), at(x1, u, f1), at(x1, u, f0), at(x0, u, f0), o);
  const wall = WALLS[floor(r('wall') * 4)], closed = s.shut || s.trade === 'shut';
  // posts, the canopy with its brown edge, the ends of a row
  box(-a + .07, 0, -.02, .14, top + H.board, .14, POST); box(-a + .05, 0, -D / 2, .08, top + H.board, D, mul(wall, .55)); flat(-a, a, H.lid, -D - back, .06, { col: mul(STEEL, .55) }); panel(-a, a, top + H.board, H.lid, .05, { col: SKIRT }); M.face(at(-a, top + H.board, .05), at(-a, top + H.board, -D), at(a, top + H.board, -D), at(a, top + H.board, .05), { col: DARK, lit: closed ? 0 : .16 });
  for (const k of s.bare) { const x = k * (a + .004), e = [at(x, top + H.board, .05), at(x, top + H.board, -D - back), at(x, H.lid, -D - back), at(x, H.lid, .05)], t = P => (k > 0 ? P : [P[1], P[0], P[3], P[2]]); M.face(...t(e), { col: SKIRT }); side(M, at, k, a, D + back, top + H.board, t, s); if (s.more.corner) { const f0 = -D / 2 + .1, W2 = D + .7, at2 = (x, u, f) => at(k * (a + f), u, f0 - k * x); awning(M, at2, (x, u, f, bw, bh, bd, c) => M.box(...at2(x, u, f), yaw + k * PI / 2, bw, bh, bd, c), { ...s, w: W2, front: 1.38 }, far); } if (k > 0) box(a - .07, 0, -.02, .14, top + H.board, .14, POST); }
  awning(M, at, box, s, far);
  if (closed) {
    panel(-a + .14, a, 0, top, -.06, { cell: 'shutter', col: s.more.foot ? [.8, .62, .42] : [[.86, .87, .86], [.62, .7, .78], [.78, .75, .66], [.6, .62, .6]][floor(r('c') * 4)] });
    if (!far && r('left') < .75) for (let i = 0; i < 5; i++) box(-a + .6 + (i % 3) * .46, floor(i / 3) * .3, .3, .43, .29, .36, lin('#c79a63'), { cell: i % 2 ? 'carton' : 'crate', tint: i % 2 ? WHITE : [.3, .5, .9], all: true });
    return M;
  }
  // inside: walls, a picture of the back, tubes of light
  const pink = K.front === 'case', B = -D + .05, glow = pink ? [1, .6, .64] : [1, .97, .9]; panel(-a + .1, a, 0, top + H.board, B, { col: wall.map((v, i) => v * glow[i] * .7), lit: .3 }); flat(-a + .1, a, .012, B, .02, { col: [.2, .2, .19] });
  for (const k of [-1, 1]) { const x = k * (a - .012) - (k < 0 ? -.1 : 0), p = [at(x, 0, B), at(x, 0, -.05), at(x, top, -.05), at(x, top, B)]; M.face(...(k > 0 ? p : [p[1], p[0], p[3], p[2]]), { col: mul(wall, .5), lit: .2 }); if (K.back && !far) { const c = k > 0 ? x - .012 : x + .012, z = [at(c, .84, B), at(c, .84, -.1), at(c, top - .05, -.1), at(c, top - .05, B)], o = k > 0 ? .02 : .3; M.face(...(k > 0 ? z : [z[1], z[0], z[3], z[2]]), { cell: K.back, part: [o, o + min(.65, max(.1, (D - .15) / 3.2))], lit: .26, col: [.82, .8, .76] }); } }
  if (K.back) { const k = w > 4.4 ? 2 : 1, W = (w - .12) / k, wide = min(1, W / 3.2), o = r('back') * (1 - wide); for (let i = 0; i < k; i++) { const v = (r('mir') < .5) !== (i % 2 > 0); panel(-a + .11 + W * i, -a + .11 + W * (i + 1), .84, top - .05, B + .02, { cell: K.back, part: v ? [o + wide, o] : [o, o + wide], lit: .36, col: pink ? [1, .84, .84] : [1, .98, .94] }); } }
  for (let i = 0; i < (w > 4 ? 2 : 1); i++) box(w > 4 ? (i - .5) * w * .5 : 0, top - .09, -.32, min(1.5, w * .5), .045, .06, pink ? [1, .36, .42] : [1, .98, .93], { lit: 1 });
  // lamps over the goods
  if (!far && K.front !== 'glass') { const n = max(2, round(w / 1.25)); for (let i = 0; i < n; i++) lamp(M, at, -a + (i + .5) * w / n + (r('l' + i) - .5) * .2, 2.06 + r('u' + i) * .1, .45 + r('lf' + i) * .2, 1); }
  stock(s, M, { at, box, panel, far, G, flat }, K, top);
  if (!far && ['crates', 'ice'].includes(K.front)) for (const e of [0, 1]) { const n = 1 + floor(r('cn' + e) * 4), x = (e ? 1 : -1) * (a - .32); let u = 0; for (let i = 0; i < n; i++) { const v = r('cb' + e + i), h = .2 + r('ch' + e + i) * .12, c = K.front === 'ice' || v < .3 ? 'foam' : v < .5 ? 'crate' : 'carton', t = [[.1, .36, .24], [.2, .5, .9], [.25, .16, .1]][floor(v * 97) % 3]; M.box(...at(x + (v - .5) * .08, u, s.out + .28), yaw + (r('cj' + e + i) - .5) * .3, .46, h, .36, c === 'crate' ? mul(t, .5) : c === 'foam' ? [.85, .87, .87] : lin('#c79a63'), { cell: c, all: true, tint: c === 'crate' ? t : WHITE }); u += h; } }
  if (s.trade === 'kitchen' && !far) for (let i = 0; i < floor(w / .8); i++) { const x = -a + .45 + i * .8, n = 3 + floor(r('t' + i) * 4), c = [lin('#b3302a'), lin('#2f6fb0'), lin('#b8bcbd'), lin('#d8a53a'), lin('#4a8f5a')][floor(r('tc' + i) * 5)]; for (let j = 0; j < n; j++) box(x, j * .11, s.out + .1, .56 - j * .012, .095, .56 - j * .012, mul(c, j % 2 ? .82 : 1)); }
  if (s.trade === 'plants' && !far) for (let i = 0; i < 7; i++) { const x = -a + .3 + i * (w - .5) / 6, h = .5 + r('ph' + i) * .5, f = s.out + .12; box(x, 0, f, .26, .24, .26, lin(['#7a4a34', '#e8e4da', '#5a5f60'][i % 3])); for (let k = 0; k < 9; k++) { const c = k * 2.4 + i, R = .13 + .1 * r('l' + i + k), b = at(x + cos(c) * R, .24 + h * (k + 1) / 10, f + sin(c) * R); M.box(...b, c, .2, .035, .11, mul(lin(k > 6 && i % 2 ? '#d0486a' : '#3f7a3a'), .7 + r('lc' + k) * .6)); } box(x, .24, f, .03, h * .8, .03, lin('#5a4630')); }
  // stacked brown tubs beside the fish, as at 제일수산
  if (s.more.pots && !far) for (const e of [0, 1]) for (let j = 0; j < 9 - e * 3; j++) box(a - .34 - e * .5, j * .085, s.out + .3, .46, .075, .34, mul(lin('#4a3128'), j % 2 ? .8 : 1.15));
  if (s.more.parasol) parasol(M, ...at((r('px') - .5) * w * .3, 0, s.out + .2), 1.1, [[lin('#c8345f'), lin('#7c78c4'), lin('#e3d84a'), lin('#2aa898')], [lin('#c8345f'), lin('#7c78c4'), lin('#e3d84a'), lin('#2aa898')], [lin('#b3a2cf'), lin('#c4b6da')]][s.more.parasol - 1], far, 2.3);
  return M;
}
const wide = (s, h) => [...s].reduce((q, c) => q + (c === ' ' ? .3 : /[0-9.,|A-Z-]/.test(c) ? .6 : .93), 0) * h;
/** The number of a stall, 가-12: counted from the north on each side */
export const stall = s => `${s.side > 0 ? '가' : '나'}-${s.sign.no}`;
/** the boards of one shop for kit/signs.js. put(r, u, f, turn, board) */
export function signs(s, put) {
  const q = s.sign, w = s.w, a = w / 2, h = H.board, out = [], X = s.more, both = (r, u, f, b) => { for (const t of [PI / 2, -PI / 2]) out.push(put(r, u, f, t, b)); };
  const W = w - .16, parts = [['box', .06, 0, W, h - .04, .06, q.back, .4, '#3a332d'], ['box', -a + .5, 0, .6, .27, .08, '#454b4c', .4, '#2f9c93'], ['band', -a + .5, .125, .6, .025, .084, '#35a59b', .45], ['print', stall(s), -a + .5, -.01, min(.5, wide(stall(s), .15) * 1.05), .15, .086, '#dfe3e0', 9, .02, .45]];
  if (q.name) { const l = -a + .9, room = a - .1 - l, line = q.sub && room > 1.6, k = min((h - .06) * (line ? .62 : q.h || .76), room / wide(q.name, 1)), n = wide(q.name, k) * 1.03, m = l + room / 2, v = line ? .07 : 0;
    parts.push(q.flat ? ['print', dot(q.name), m, v, n, k, .064, q.ink, q.face || 9, .03, .5] : ['raise', q.name, m, v, n, k, .05, .14, q.ink, q.edge, .55, q.face || 9, .03]);
    if (line) { const e = min(.12, room / wide(q.sub, 1)); parts.push(['print', dot(q.sub), m, -h / 2 + .1, wide(q.sub, e) * 1.05, e, .064, '#efe9dc', 9, .05, .45]); }
    // the round board across the way, read from both sides
    const t = q.name.split(/[|\s]/)[0], L = t.length > 4 ? [t.slice(0, Math.ceil(t.length / 2)), t.slice(Math.ceil(t.length / 2))] : [t], R = .3, bg = s.h % 4 ? '#f3f2ec' : '#37544f', ink = s.h % 4 ? '#3d4a63' : '#f3f2ec', g = min(.17, .44 / max(...L.map(x => wide(x, 1))));
    both(s.side * (a - .12), 2.34, .5 + R, { w: R * 2, h: R * 2, parts: [['disc', 0, 0, R, .04, '#9ba3a5', .4], ['disc', 0, 0, R - .025, .046, bg, .75], ...L.map((x, i) => ['print', x, 0, (L.length / 2 - .5 - i) * (g + .03), wide(x, g) * 1.03, g, .05, ink, 9, 0, .6]), ['band', 0, -.2, .22, .012, .05, ink, .4]] }); }
  out.push(put(0, H.top + h / 2, -.02, 0, { w, h, age: 6, parts }));
  if (X.upper) { const [t, bg, ink, W0] = X.upper, W1 = min(W0, w - .2), k = min(.5, (W1 - .4) / wide(t, 1)); out.push(put(0, 4.35, -s.depth - .05, 0, { w: W1, h: .8, age: 5, parts: [['box', 0, 0, W1, .8, .12, bg, .5, '#7d8183'], ['print', t, 0, 0, wide(t, k) * 1.04, k, .126, ink, 9, .02, .55]] })); }
  if (X.blade) { const [t, bg, ink, ink2] = X.blade, c = [...t], n = c.length, h0 = 2.9, st = (h0 - .2) / n; both(s.side * (a - .3), 5.1, -s.depth + .55, { w: .56, h: h0, parts: [['box', 0, 0, .56, h0, .14, bg, .7, '#8b8f8e'], ...c.map((x, i) => ['print', x, 0, h0 / 2 - .1 - st * (i + .5), .37, st * .84, .146, i > 1 && i < 5 ? ink2 : ink, 9, 0, .6])] }); }
  if (X.banner) { const t = X.banner, W1 = w - .2, k = min(.26, (W1 - .5) / wide(t, 1)); out.push(put(0, H.to - H.hang - .1, reach(s) - .12, 0, { w: W1, h: .36, parts: [['box', 0, 0, W1, .36, .01, '#f2efe8', .4], ['print', t, 0, 0, wide(t, k) * 1.04, k, .014, '#a8282a', 9, .04, .45]] })); }
  if (X.foot) { const [t, bg, ink] = X.foot; both(-s.side * 0 + s.side * (a - .1), 1.25, .45, { w: .62, h: 2.1, parts: [['box', 0, 0, .62, 2.1, .1, bg, .5, '#b98a22'], ...[...t].map((x, i) => ['print', x, 0, .15 - i * .55, .46, .44, .106, ink, 2, 0, .5])] }); }
  if (!s.shut && s.trade !== 'shut' && PAPERS[s.trade] && (X.menu || s.r('paper') < .5)) { const L = PAPERS[s.trade], g = .15, hh = g * L.length + .14; out.push(put(-s.side * (a - .48), 1.78, .1, 0, { w: .56, h: hh, parts: [['box', 0, 0, .56, hh, .008, ['#f3e27a', '#fbf7ea', '#cfe8c8'][floor(s.r('pc') * 3)], .3], ...L.map((x, i) => ['print', x, 0, hh / 2 - .14 - i * g, min(.48, x.length * .115), .115, .012, ['#b3261f', '#22356f'][i % 2], 6, 0, .3])] })); }
  return out;
}

// The shop fronts of Yongmun Market, drawn into the row of kit/row.js. In the open street a board hangs on the wall of the house, below it a deep teal or red awning with its printed lower
// edge, and under that the open shop with its goods in crates, bare bulbs and price cards. Some shops have a plain front with a glass door. Under the roof: a band of pale wood with
// lit letters, dark louvres over it, white lit boxes on arms. Read by eye off the road view and the picture named in yongmun-signs.js; which goods lie where is an estimate (추정).
import { SHEETS, T as TRADES, lin, stock } from './yeongcheon-shops.js';
import { PAPERS } from './yongmun-signs.js';
export { SHEETS, lin };
const { min, max, floor, round, sin, cos, PI } = Math, mul = (c, k) => c.map(v => v * k), dot = s => s.replaceAll('|', '\u00b7');
const T = { ...Object.fromEntries(Object.entries(TRADES).map(([k, v]) => [k, { ...v, neat: 1 }])), kitchen: { ...TRADES.mart, front: 'wares' }, tofu: { front: 'counter', goods: ['ricecake-half', 'bean', 'ricecake-half'], who: 'food', packs: 1, back: 'back-kitchen' }, plants: { front: 'crates', goods: ['spinach', 'lettuce', 'spinach', 'scallion'], who: 'greens', back: 'back-produce', flat: 1 } };
export const GOODS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { ...v, boards: [''] }]));
const POST = lin('#77736c'), DARK = lin('#26282a'), ALU = lin('#8d9294'), STEEL = lin('#a9adae'), PINE = lin('#c79a63'), WALLS = ['#d9d3c4', '#c9ccca', '#cdbfa6', '#b7babb'].map(lin), WHITE = [1, 1, 1];
export const OPEN = { top: 2.58, board: 3.12, bh: .8 }, ROOFED = { top: 2.6, board: 2.68, bh: .66 }, FLAT = { board: 2.66, bh: .78 };
const r2 = v => { const q = sin(v * 91.7) * 43758.5; return q - floor(q); };
/** An eight-sided parasol: cloth in turns of two colours, both sides, on a pole */
export function parasol(M, x, y, z, R, cols, far, h = 2.45) {
  const n = far ? 6 : 8, P = (k, r, u) => [x + cos(k / n * 2 * PI) * r, y + u, z + sin(k / n * 2 * PI) * r];
  for (let k = 0; k < n; k++) { const c = cols[k % cols.length], a = P(k, R, h - .42), b = P(k + 1, R, h - .42), t = [x, y + h, z]; M.face(b, a, t, t, { col: c, lit: .12 }); M.face(a, b, t, t, { col: mul(c, .6), lit: .1 }); if (!far) { const a1 = P(k, R, h - .56), b1 = P(k + 1, R, h - .56); M.face(b1, a1, a, b, { col: mul(c, .9) }); M.face(a1, b1, b, a, { col: mul(c, .55) }); } }
  M.box(x, y, z, 0, .045, h - .05, .045, STEEL); if (!far) M.box(x, y, z, .4, .42, .09, .42, [.5, .5, .48]);
}
/** A sheet from the wall (f0, u0) down to its edge (f1, u1), seen from both sides, with its hanging edge */
function awning(M, at, x0, x1, [f0, u0], [f1, u1], col, edge, far, { scallop, seams = true } = {}) {
  const n = far || !seams ? 1 : max(2, round((x1 - x0) / 1.05));
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, sag = far ? 0 : .035, m = (a + b) / 2, k = .86 + r2(at(a, 0, 0)[0]) * .2, c = mul(col, k), up = u => u - sag;
    // the cloth hangs a little between its ribs
    for (const [p, q, up0, up1] of far ? [[a, b, 0, 0]] : [[a, m, 0, 1], [m, b, 1, 0]]) { const y = (u, d) => (d ? up(u) : u), P = [at(p, y(u1, up0), f1), at(q, y(u1, up1), f1), at(q, y(u0, 0), f0), at(p, y(u0, 0), f0)]; M.face(...P, { col: c, lit: .1 }); M.face(P[1], P[0], P[3], P[2], { col: mul(c, .6), lit: .22 }); }
    if (!far) M.box(...at(a, u1 - .02, f1 - .02), 0, .03, .03, .03, STEEL);
  }
  const N = scallop && !far ? round((x1 - x0) / .3) : 1; // the printed edge
  for (let i = 0; i < N; i++) { const a = x0 + (x1 - x0) * i / N, b = x0 + (x1 - x0) * (i + 1) / N, d = N > 1 ? .3 : .27, e = N > 1 ? .07 : 0, P = [at(a + e, u1 - d, f1), at(b - e, u1 - d, f1), at(b, u1, f1), at(a, u1, f1)]; M.face(...P, { col: edge, lit: .06 }); M.face(P[1], P[0], P[3], P[2], { col: mul(edge, .55), lit: .1 }); }
  for (const [x, turn] of [[x0, 0], [x1, 1]]) { const P = [at(x, u1 - .02, f1), at(x, u0 - .5, f0), at(x, u0, f0), at(x, u1, f1)]; if (!far) { M.face(...(turn ? [P[0], P[1], P[2], P[3]] : [P[1], P[0], P[3], P[2]]), { col: mul(col, .8), lit: .05 }); M.face(...(turn ? [P[1], P[0], P[3], P[2]] : [P[0], P[1], P[2], P[3]]), { col: mul(col, .5), lit: .12 }); } }
}
/** Where the board and the awning of an open shop hang */
export const hang = s => { const q = s.sign, roofed = s.S.id === 'yongmun', f = q.flat || roofed ? .04 : -s.depth + .06; return { roofed, f, y: (roofed ? ROOFED.board : q.flat ? FLAT.board + (q.low ? -.2 : 0) : s.more.high ? 4.3 : OPEN.board), h: roofed ? ROOFED.bh : q.bh || (q.flat ? FLAT.bh : OPEN.bh), edge: [s.out + .7, q.twice ? 2.34 : 2.38] }; };

/** one shop: kit/row.js calls it in place of its own drawing. r right, u up, f towards the street */
export function draw(s, M, { at, box, panel, far }) {
  const q = s.sign, K = T[s.trade], w = s.w, a = w / 2, D = s.depth, { yaw, r } = s, H = hang(s), top = H.roofed ? ROOFED.top : q.low ? 2.36 : OPEN.top, G = (n, x, u, f, o) => (n === 'gangjeong' ? M.tray('tteokbokki', ...at(x, u, f), yaw, { far, ...o, col: [.78, .62, .42] }) : M.tray(n, ...at(x, u, f), yaw, { far, ...o })), flat = (x0, x1, u, f0, f1, o) => M.face(at(x0, u, f1), at(x1, u, f1), at(x1, u, f0), at(x0, u, f0), o);
  const wall = WALLS[floor(r('wall') * 4)], up = H.y + H.h, back = max(0, (s.wall || 0) - s.front - D);
  // the front between posts, its flat roof back to the house
  box(-a + .06, 0, -.02, .12, top, .14, q.wood ? lin('#5a3a28') : POST); box(-a + .05, 0, -D / 2, .08, top, D, mul(wall, .55)); const lid = H.roofed || q.flat ? up + .04 : top + .06; flat(-a, a, lid, -D - back, .06, { col: mul(STEEL, .8) }); M.face(at(-a, top, .06), at(-a, top, -D), at(a, top, -D), at(a, top, .06), { col: DARK, lit: s.shut ? 0 : .14 });
  if (!H.roofed && !q.flat) panel(-a, a, top, lid, .06, { col: STEEL });
  for (const k of s.bare) { const x = k * (a + .004), e = [at(x, 0, .05), at(x, 0, -D - back), at(x, lid, -D - back), at(x, lid, .05)]; M.face(...(k > 0 ? e : [e[1], e[0], e[3], e[2]]), { cell: 'louvre', col: [.7, .7, .67] }); if (k > 0) box(a - .06, 0, -.02, .12, top, .14, POST); }
  // the band of the board
  if (H.roofed) { for (let i = 0; i < 4; i++) panel(-a, a, top + (up - top) * i / 4, top + (up - top) * (i + 1) / 4 - .012, .02, { col: mul(PINE, .86 + r('pn' + i) * .22), lit: s.shut ? .05 : .16 }); panel(-a, a, top, up, .012, { col: mul(PINE, .3) }); flat(-a, a, up + .05, -.02, .07, { col: PINE }); panel(-a, a, up, up + .05, .07, { col: PINE }); const eave = 4.75, n = max(2, round(w / 1.2)); for (let i = 0; i < n; i++) panel(-a + w * i / n, -a + w * (i + 1) / n, up + .05, eave, -.06, { cell: 'louvre', col: [.30, .32, .33], lit: .1 }); for (const [c, u] of [['#a02a2a', .34], ['#2a4c94', .6], ['#d0a02c', .86]]) panel(-a, a, eave - u, eave - u + .09, -.05, { col: lin(c), lit: .1 }); }
  else if (q.flat) { panel(-a, a, top, up + .04, .02, { col: q.wood ? lin('#5a3a28') : mul(lin(q.bg), .7) }); if (q.low) { const tile = lin('#6a4334'), n = far ? 1 : 5; for (let i = 0; i < n; i++) { const f0 = .75 - i * .5, u0 = up + .06 + i * .2; M.face(at(-a - .1, u0, f0), at(a + .1, u0, f0), at(a + .1, u0 + .2, f0 - .5), at(-a - .1, u0 + .2, f0 - .5), { col: mul(tile, i % 2 ? .9 : 1.1) }); if (!far) box(0, u0 - .03, f0 - .03, w + .2, .05, .06, mul(tile, .8)); } } }
  if (q.dish && M.cells[q.dish] && !H.roofed) panel(a - H.h * 1.35, a - .12, H.y + .07, H.y + H.h - .07, H.f + .13, { cell: q.dish, lit: .3, col: WHITE });
  // the gable at the end of a renewed board: white, its edge in colour, a little house on it
  if (q.crest && !H.roofed) { const g = H.h * 1.12, x0 = -a + .06, x1 = x0 + g, xm = x0 + g / 2, u = H.y + H.h - .03, t = u + .34, f = H.f + .1, W = [.86, .86, .82], c = lin(q.crest); M.face(at(x0, u, f), at(x1, u, f), at(xm, t, f), at(xm, t, f), { col: W, lit: .3 }); for (const [p, q0, r0, v] of [[x0, u, xm, t], [xm, t, x1, u]]) { M.face(at(p, q0, f + .05), at(r0, v, f + .05), at(r0, v + .1, f + .05), at(p, q0 + .1, f + .05), { col: c, lit: .25 }); M.face(at(p, q0 + .1, f + .05), at(r0, v + .1, f + .05), at(r0, v + .1, f - .1), at(p, q0 + .1, f - .1), { col: c, lit: .2 }); M.face(at(r0, v, f + .05), at(p, q0, f + .05), at(p, q0, f - .1), at(r0, v, f - .1), { col: mul(c, .5) }); } }
  // awning
  if (q.awn && !H.roofed) {
    const c = mul(lin(q.awn), 1.15), e = lin(q.val || q.awn).map((v, i) => (q.val ? v : v * .8)); if (q.twice) awning(M, at, -a - .05, a + .05, [-D - back + .02, 3.95], [s.out - .1, 3.05], mul(c, .8), e, far); awning(M, at, -a + .02, a - .02, [-D - back + .03, 3.06], H.edge, c, e, far, q);
    if (!far) for (const k of [-1, 1]) { const x = k * (a - .12), p = H.edge; M.face(at(x - .015, p[1] - .02, p[0] - .05), at(x + .015, p[1] - .02, p[0] - .05), at(x + .015, 2.05, -.0), at(x - .015, 2.05, -.0), { col: STEEL }); M.face(at(x + .015, p[1] - .02, p[0] - .05), at(x - .015, p[1] - .02, p[0] - .05), at(x - .015, 2.05, 0), at(x + .015, 2.05, 0), { col: STEEL }); }
  }
  if (s.shut || s.trade === 'shut') {
    panel(-a + .12, a, 0, top, -.06, { cell: 'shutter', col: [[.86, .87, .86], [.62, .7, .78], [.78, .75, .66], [.6, .62, .6]][floor(r('c') * 4)] }); if (r('st') < .4) panel(-a + .12, a, .55, .7, -.05, { col: mul(lin('#a82a2a'), .7) });
    if (!far && r('left') < .75) for (let i = 0; i < 5; i++) box(-a + .5 + (i % 3) * .46, floor(i / 3) * .3, .3, .43, .29, .36, PINE, { cell: i % 2 ? 'carton' : 'crate', tint: i % 2 ? WHITE : [.3, .5, .9], all: true });
    if (!s.more.stall || s.shut) return M;
  } else {
    // inside: walls, shelves or a picture of the back, lamps
    const pink = K.front === 'case', B = -D + .05, glow = pink ? [1, .55, .6] : [1, .97, .9]; panel(-a + .1, a, 0, top, B, { col: wall.map((v, i) => v * glow[i] * .7), lit: .3 }); flat(-a + .1, a, .012, B, .02, { col: [.17, .165, .16] });
    for (const k of [-1, 1]) { const x = k * (a - .012) - (k < 0 ? -.1 : 0), p = [at(x, 0, B), at(x, 0, -.05), at(x, top, -.05), at(x, top, B)]; M.face(...(k > 0 ? p : [p[1], p[0], p[3], p[2]]), { col: mul(wall, .5), lit: .2 }); if (K.back && !far) { const c = k > 0 ? x - .012 : x + .012, z = [at(c, .84, B), at(c, .84, -.1), at(c, top - .05, -.1), at(c, top - .05, B)], o = k > 0 ? .02 : .3; M.face(...(k > 0 ? z : [z[1], z[0], z[3], z[2]]), { cell: K.back, part: [o, o + min(.65, (D - .15) / 3.2)], lit: .26, col: [.82, .8, .76] }); } }
    if (K.back) { const k = w > 4.4 ? 2 : 1, W = (w - .12) / k, wide = min(1, W / 3.2), o = r('back') * (1 - wide); for (let i = 0; i < k; i++) { const v = (r('mir') < .5) !== (i % 2 > 0); panel(-a + .11 + W * i, -a + .11 + W * (i + 1), .84, top - .05, B + .02, { cell: K.back, part: v ? [o + wide, o] : [o, o + wide], lit: .36, col: pink ? [1, .84, .84] : [1, .98, .94] }); } }
    for (let i = 0; i < (w > 4 ? 2 : 1); i++) box(w > 4 ? (i - .5) * w * .5 : 0, top - .09, -.32, min(1.5, w * .5), .045, .06, pink ? [1, .3, .36] : [1, .98, .93], { lit: 1 });
  }
  // bare bulbs on a cord under the awning
  if (!far && (q.awn || H.roofed) && K.front !== 'glass') { const n = max(2, floor(w / (H.roofed ? .95 : .62))), f = H.roofed ? .25 : H.edge[0] - .22, u = H.roofed ? 2.1 : 2.2; if (!H.roofed) box(0, u + .1, f, w - .2, .012, .012, DARK); for (let i = 0; i < n; i++) { const x = -a + (i + .5) * w / n + (r('l' + i) - .5) * .2, d = r('u' + i) * .1; box(x, u + .02 - d, f, .012, .16 + d + (H.roofed ? .35 : -.06), .012, DARK); box(x, u - .05 - d, f, .05, .06, .05, DARK); const c = r('bc' + i) < .7 ? [1, .82, .4] : [.95, 1, 1], P = (k, R, y) => at(x + cos(k * PI / 3) * R, u - .09 - d - y, f + sin(k * PI / 3) * R); for (const [R0, y0, R1, y1] of [[.03, 0, .058, .05], [.058, .05, .05, .09], [.05, .09, .004, .12]]) for (let k = 0; k < 6; k++) M.face(P(k + 1, R1, y1), P(k, R1, y1), P(k, R0, y0), P(k + 1, R0, y0), { col: c, lit: 1 }); } }
  const deal = s.more.stall ? T[s.more.stall] : K; if (deal.front !== 'shut') stock(s, M, { at, box, panel, far, G, flat }, deal, top);
  if (!far && ['crates', 'ice'].includes(deal.front)) for (const e of [0, 1]) { const n = 1 + floor(r('cn' + e) * 4), x = (e ? 1 : -1) * (a - .3); let u = 0; for (let i = 0; i < n; i++) { const v = r('cb' + e + i), h = .2 + r('ch' + e + i) * .12, c = deal.front === 'ice' || v < .3 ? 'foam' : v < .5 ? 'crate' : 'carton', t = [[.9, .7, .1], [.2, .5, .9], [.3, .7, .4]][floor(v * 97) % 3]; M.box(...at(x + (v - .5) * .08, u, s.out + .28), yaw + (r('cj' + e + i) - .5) * .3, .46, h, .36, c === 'crate' ? mul(t, .5) : c === 'foam' ? [.85, .87, .87] : PINE, { cell: c, all: true, tint: c === 'crate' ? t : WHITE }); u += h; } }
  if (s.trade === 'kitchen' && !far) for (let i = 0; i < floor(w / .8); i++) { const x = -a + .45 + i * .8, n = 3 + floor(r('t' + i) * 4), c = [lin('#b3302a'), lin('#2f6fb0'), lin('#b8bcbd'), lin('#d8a53a'), lin('#4a8f5a')][floor(r('tc' + i) * 5)]; for (let j = 0; j < n; j++) box(x, j * .11, s.out + .1, .56 - j * .012, .095, .56 - j * .012, mul(c, j % 2 ? .82 : 1)); }
  if (s.trade === 'plants' && !far) for (let i = 0; i < 7; i++) { const x = -a + .3 + i * (w - .5) / 6, h = .5 + r('ph' + i) * .5, f = s.out + .12; box(x, 0, f, .26, .24, .26, lin(['#7a4a34', '#e8e4da', '#5a5f60'][i % 3])); for (let k = 0; k < 9; k++) { const c = k * 2.4 + i, R = .13 + .1 * r('l' + i + k), y = .24 + h * (k + 1) / 10, b = at(x + cos(c) * R, y, f + sin(c) * R); M.box(...b, c, .2, .035, .11, mul(lin(k > 6 && i % 2 ? '#d0486a' : '#3f7a3a'), .7 + r('lc' + k) * .6)); } box(x, .24, f, .03, h * .8, .03, lin('#5a4630')); }
  if (s.more.parasol) { const p = at((r('px') - .5) * w * .3, 0, s.out + .35); parasol(M, ...p, 1.35, [[lin('#c4302b'), lin('#efece0')], [lin('#2a5fae'), lin('#efece0')], [lin('#e0a52a'), lin('#c4302b')]][floor(r('pc') * 3)], far); }
  if (s.more.straw) parasol(M, ...at(.4, 0, s.out + .3), 1.15, [lin('#c7a86a'), lin('#b8975a')], far);
  if (s.more.tank && !far) { for (let j = 0; j < 2; j++) { box(-a + 1, .08 + j * .82, .35, 1.4, .74, .55, [.12, .3, .36], { lit: .25 }); box(-a + 1, .06 + j * .82, .35, 1.46, .05, .6, ALU); box(-a + 1, .8 + j * .82, .35, 1.46, .04, .6, ALU); for (let i = 0; i < 4; i++) G('mackerel', -a + .5 + i * .33, .1 + j * .82, .635, { w: .3, d: .02, lit: .3 }); } }
  return M;
}

const wide = (s, h) => [...s].reduce((q, c) => q + (c === ' ' ? .3 : /[0-9.,|A-Z]/.test(c) ? .6 : .93), 0) * h;
/** A printed board on its frame, letters stand a little out of it. W, H in metres */
export function board(q, W, H) {
  const lit = .42, parts = [['box', 0, 0, W, H, .1, q.bg, lit, '#7d8183']], P = (...a) => parts.push(a), roof = q.top ? .1 : 0, foot = q.foot ? H * .16 : 0; let l = -W / 2 + .1, r = W / 2 - .1, top = H / 2 - .05 - roof, low = -H / 2 + .05 + foot;
  if (q.top) { P('box', 0, H / 2 - .03, W + .08, .09, .17, q.top, .4); P('band', 0, H / 2 - roof - .015, W - .04, .02, .104, q.top, .3); } if (q.foot) P('band', 0, -H / 2 + foot / 2, W - .02, foot, .104, q.foot, .4);
  if (q.crest) { const h = (top - low) * .72, x = l + h * .55, y = (top + low) / 2; P('box', x, y - h * .1, h * .82, h * .7, .13, '#f4f3ec', .5, q.crest); P('box', x, y + h * .32, h * 1.02, h * .16, .16, q.crest, .45); P('box', x, y + h * .46, h * .6, h * .14, .15, q.crest, .45); P('band', x, y - h * .16, h * .4, h * .3, .134, q.crest, .45); P('band', x, y - h * .16, h * .2, h * .16, .136, '#f0c83a', .5); l += h * 1.2; }
  if (q.dish) r -= H * 1.25; if (q.seal) { const R = (top - low) * .36; P('disc', l + R, (top + low) / 2, R, .108, '#b3312b', .45); P('print', q.seal, l + R, (top + low) / 2, R * 1.5, R * .7, .112, '#f4e6b0', 9); l += R * 2 + .08; }
  if (q.plate) { const h = (top - low) * .52, ww = wide(q.plate[0], h * .62) + .16; P('box', l + ww / 2, (top + low) / 2, ww, h, .115, q.plate[1], .45); P('print', q.plate[0], l + ww / 2, (top + low) / 2, ww - .12, h * .6, .12, '#ffffff', 9); l += ww + .08; }
  const line = q.over || q.sub, room = top - low, small = line ? room * .26 : 0, h = min(room * (q.h || (line ? .66 : .8)), (r - l) / wide(q.name, 1)), y = q.over ? low + (room - small) / 2 : low + small + (room - small) / 2, n = min(r - l, wide(q.name, h) * 1.04), m = (l + r) / 2;
  if (q.name) P('raise', q.name, m, y, n, h, .1, .135, q.ink, '#6d6a64', .5, q.face || 9, .02);
  if (line) { const k = min(small * .92, (r - l) / wide(line, 1)); P('print', dot(line), m, q.over ? top - small * .52 : low + small * .46, min(r - l, wide(line, k) * 1.05), k, .106, q.subInk || q.ink, 9, .05, .45); }
  return { w: W, h: H, age: 5, parts };
}
const RIM = '#1c1d1f';
/** the boards of one shop for kit/signs.js. put(r, u, f, turn, board) */
export function signs(s, put) {
  const q = s.sign, H = hang(s), w = s.w, a = w / 2, out = [], X = s.more, both = (r, u, f, b) => { for (const t of [PI / 2, -PI / 2]) out.push(put(r, u, f, t, b)); };
  if (H.roofed) { if (!q.name) return out; // letters lit from inside on the wood, a white box on its arm
    const h = min(.44, (w - .5) / wide(q.name, 1)), n = wide(q.name, h) * 1.04, day = 2.8; out.push(put(0, H.y + H.h / 2 + (q.sub ? .06 : 0), .02, 0, { w, h: H.h, parts: [['raise', q.name, 0, 0, n, h, .02, .085, q.ink, '#d9d6cc', day, q.face || 9, .03], ...(q.sub ? [['print', dot(q.sub), 0, -h / 2 - .1, wide(q.sub, .11) * 1.05, .11, .03, '#4a3524', 9, .03, .5]] : [])] }));
    const t = q.name.length > 5 ? q.name.slice(-4) : q.name, W = max(.62, wide(t, .17) + .14); both(s.side * (a - .15), H.y + H.h + .32, .42, { w: W, h: .34, parts: [['box', 0, 0, W, .34, .07, '#f5f4ee', 2.7, '#3a3c3e'], ['print', t.replaceAll(' ', ''), 0, 0, W - .1, .17, .076, q.ink, 9, 0, 2.6]] }); return out; }
  if (q.name || q.wood) out.push(put(0, H.y + H.h / 2, H.f, 0, board(q.name ? q : { ...q, name: '' }, w - .12, H.h)));
  if (q.awn) { const t = q.print || (s.h % 3 ? '용산용문시장' : ''), dark = q.val === '#f2f1ea', y = H.edge[1] - .135; if (t && !q.scallop) { const k = max(1, floor(w / 4.2)); for (let i = 0; i < k; i++) out.push(put(-a + w * (i + .5) / k, y, H.edge[0] + .006, 0, { w: 2, h: .2, parts: [['print', t, .06, 0, min(w / k - .5, wide(t, .15) * 1.12), .15, .006, dark ? '#23603f' : '#efeee4', 9, .06, .3], ['band', -min(w / k - .5, wide(t, .15) * 1.12) / 2 - .08, .01, .12, .035, .006, dark ? '#23603f' : '#efeee4', .3], ['band', -min(w / k - .5, wide(t, .15) * 1.12) / 2 - .08, -.045, .075, .05, .006, dark ? '#23603f' : '#efeee4', .3]] })); } }
  if (q.upper || X.upper) { const [t, bg, ink] = q.upper || X.upper, W = min(w - .4, wide(t, .52) + .5); out.push(put(0, 5.2, -s.depth + .02, 0, board({ name: t, bg, ink, face: 9 }, W, .85))); }
  if (X.blade) { const [t, bg, ink, tall = 0] = X.blade, L = t.split(' '), c = tall ? [...t.replaceAll(' ', '')] : L, W = tall ? .62 : max(.7, ...L.map(x => wide(x, .24))) + .16, hh = tall || .3 * L.length + .2, step = (hh - .16) / c.length, u = tall ? 5.1 : 4.35; both(s.side * (a - .3), u, -s.depth + .25 + W / 2, { w: W, h: hh, parts: [['box', 0, 0, W, hh, .1, bg, .5, RIM], ...c.map((x, i) => ['print', x, 0, hh / 2 - .08 - step * (i + .5), tall ? min(.44, step * .9) : W - .14, tall ? min(.44, step * .86) : .23, .106, ink, 9, 0, .5])] }); }
  // a menu or a price list by hand
  if (!s.shut && q.name && s.trade !== 'shut' && s.r('paper') < .55) { const words = PAPERS[s.trade]; if (words) { const c = ['#f3e27a', '#fbf7ea', '#f2c9c4'][floor(s.r('pc') * 3)], h = .15 * words.length + .14; out.push(put(-s.side * (a - .5), 1.75, .1, 0, { w: .5, h, parts: [['box', 0, 0, .5, h, .008, c, .3], ...words.map((x, i) => ['print', x, 0, h / 2 - .14 - i * .15, min(.42, x.length * .12), .12, .012, ['#b3261f', '#22356f'][i % 2], 6, 0, .3])] })); } }
  return out;
}

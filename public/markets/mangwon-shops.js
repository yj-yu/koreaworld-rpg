// The shops of Mangwon and World Cup markets as somebody walking there sees them: counter with food in trays, glass cases, crates of fruit and vegetables, what stands behind the counter,
//   lamps, bags, green curtains. Drawn with the shared goods material (kit/build.js), signs with kit/signs.js. dress(m, shop, far) puts one shop into a mesh.
//   Looked at (not copied): Kakao Map road view inside both markets, June and July 2026. The goods on the counters are an estimate (추정).
import { frame } from './mangwon-plan.js';
import { arm, face, flag } from './mangwon-signs.js';
const { sin, cos, atan2, min, max, floor, PI } = Math;
export const SHEETS = ['raw', 'cooked', 'shop', 'sides', 'backs', 'backs2', 'seafood'];
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const STEEL = lin(0xb4b8ba), STEEL_D = lin(0x7e8386), WHITE = lin(0xecebe5), CREAM = lin(0xdcd5c2), BLACK = lin(0x1f1f20), WOOD = lin(0x8a5a30), PALE = lin(0xc79a62), GREEN = lin(0x1d5a3c), GREEN_D = lin(0x164a31), RED = lin(0xb3241c), YELLOW = lin(0xe8b61e), BLUE = lin(0x22509a), BULB = [1, .86, .58], TUBE = [1, 1, .96], ONE = [1, 1, 1], TILE = lin(0xd9dbd6), ICE = lin(0xdfe8ec);
export const DEPTH = 1.5;           // metres from the back wall to the front edge of a counter
/** Local frame of a shop: r metres to the right of a customer who looks at it, f metres out of the back wall */
export function place(q, y0) {
  const a = frame(q.lane).at(q.s), k = q.side, nx = -a.nx * k, nz = -a.nz * k, yaw = atan2(nx, nz), c = cos(yaw), s = sin(yaw), bx = a.x + a.nx * k * q.back, bz = a.z + a.nz * k * q.back;
  const at = (r, f) => [bx + c * r + s * f, bz - s * r + c * f], [mx, mz] = at(0, 1.2); return { at, yaw, y: y0(mx, mz), w: q.w };
}
/** The second front of a shop on a crossing, on its wall along the side street: { q, P } to be drawn like a shop of its own, or null */
export function corner(q, P) {
  if (!q.corner) return null; const e = -q.corner * q.side, yaw = P.yaw + e * PI / 2, c = cos(yaw), s = sin(yaw), w = 3.9, [bx, bz] = P.at(e * (q.w / 2 + q.turn), -2.2);
  return { q: { ...q, id: q.id + '/corner', w, corner: 0, sign: q.sign.far || q.sign, arm: null, h: (q.h ^ 0x5a5) >>> 0, side: e * q.side }, e, P: { at: (r, f) => [bx + c * r + s * f, bz - s * r + c * f], yaw, y: P.y, w } };
}
const rnd = seed => { let s = seed % 2147483646 + 1; return (a = 0, b = 1) => a + (b - a) * ((s = s * 16807 % 2147483647) / 2147483647); };

/** far: from about 45 m on, fewer pieces and coarse heaps. open: lit and served, else the curtain is down */
export function dress(m, q, P, { far = false, open = true, night = 0 } = {}) {
  const R = rnd(q.h), W = q.w - .14, yw = P.yaw, Y = P.y, b = (r, y, f, w, h, d, col, o) => { const [x, z] = P.at(r, f); m.box(x, Y + y, z, yw, w, h, d, col, { ...o, lit: max(.24, o?.lit || 0) }); }, tray = (n, r, y, f, w, d, o = {}) => { const [x, z] = P.at(r, f); m.tray(n, x, Y + y, z, yw, { w, d, far, ...o, lit: max(.52, o.lit || 0) }); }, card = (n, r, y, f, w, h, o) => { const [x, z] = P.at(r, f); m.card(n, x, Y + y, z, yw, { w, h, ...o, lit: max(.4, o?.lit || 0) }); };
  const seller = R(-.3, .3), lit = open ? .55 : .12;
  // the wall behind and the piers to the neighbours
  b(0, 0, .02, q.w, 3.72, .06, q.kind === 'food' || q.kind === 'meat' ? TILE : CREAM, { lit: lit * .5 });
  for (const e of [-1, 1]) b(e * q.w / 2, 0, .3, .12, 3.5, .56, e * q.side > 0 ? CREAM : WHITE, { lit: .12 });
  if (open) { const [x, z] = P.at(0, .056), c = cos(yw), s = sin(yw), a = W / 2 - .04, pt = (r, y) => [x + c * r, Y + y, z - s * r]; const n = max(1, Math.round(a * 2 / 3.3)), t = a * 2 / n; for (let i = 0; i < n; i++) m.face(pt(-a + i * t, .86), pt(-a + (i + 1) * t, .86), pt(-a + (i + 1) * t, 2.52), pt(-a + i * t, 2.52), { cell: 'back-' + q.pic, lit: .75, part: q.h >> 4 & 1 ? [1, 0] : [0, 1] }); }
  photos(m, q, P);
  b(0, 2.6, .9, q.w - .02, .74, .07, CREAM, { lit: .15 });
  // the ceiling of the shop and its tubes
  b(0, 2.56, .5, W, .05, .95, WHITE, { lit: lit * .7 }); if (open) for (const e of far ? [0] : [-.8, .8]) b(e, 2.52, .72, 1.05, .035, .05, TUBE, { lit: 1 });
  if (q.corner) { const e = -q.corner * q.side, t = max(.3, q.turn + .6), r = e * (q.w / 2 + t / 2); b(r, 0, .1, t, 3.5, .5, [.17, .085, .062], { lit: .1 }); if (!far) for (let i = 1; i < 24; i++) b(r, i * .146, .1, t + .008, .013, .508, [.235, .15, .12], { lit: .1 }); if (!far) for (let i = 0; i < 2 + (t > 1); i++) for (let j = 0; j < 2 + ((q.h >>> i) & 1); j++) b(r + (i - .7) * .5, j * .3, .56, .48, .29, .36, PALE, { cell: (q.h >>> (i + j)) & 1 ? 'carton' : 'foam', lit: .2 }); } // the brick at the corner
  if (!open) { // a tarpaulin over the closed front
    b(0, .02, 1.0, W, 2.52, .05, lin(0x3a392e), far ? {} : { cell: 'cover', tint: q.h & 1 ? ONE : q.h & 2 ? [.62, .8, 1.25] : [.7, 1, .8] }); return;
  }
  const T = q.trade;
  if (q.kind === 'food' && T !== 'noodle') cooked(); else if (T === 'noodle') noodle(); else if (T === 'fruit' || T === 'greens' || T === 'dried') crates(); else if (T === 'fish') fish(); else if (T === 'meat') meat(); else if (T === 'bedding') bedding(); else if (T === 'clothes') clothes(); else if (T === 'front') front(); else if (T === 'shoes') shoes(); else goods();
  // pictures of the food on a strip under the board, as at most counters there
  { const F = { chicken: ['photo-chicken'], croquette: ['photo-croquette'], bunsik: ['photo-tteok', 'photo-croquette'], banchan: ['photo-pancake', 'photo-tteok'], jeon: ['photo-pancake'], galbi: ['trotters', 'patty', 'sundae'], mandu: ['photo-pancake'] }[T];
    if (F && !far && q.h % 5 < 3) { const n = 2 + q.h % 3, w = .62, o = R(-.5, .5) * max(0, W - n * w - .7); b(o, 2.14, 1.0, n * w + .06, .44, .03, q.h & 16 ? WHITE : q.h & 32 ? YELLOW : [.55, .06, .05], { lit: .4 }); for (let i = 0; i < n; i++) card(F[(i + q.h) % F.length], o + (i - (n - 1) / 2) * w, 2.17, 1.022, w - .05, .38, { lit: .5 }); } }
  if (far) return;
  // bags on a hook, a green curtain gathered at one pier, bulbs on their cords
  if (!['bedding', 'clothes', 'front', 'shoes'].includes(T)) card('bags', (q.h & 4 ? 1 : -1) * (W / 2 - .28), 1.75, .92, .36, .46);
  if (q.h % 3 && T !== 'front') card('curtain', (q.h & 8 ? 1 : -1) * (W / 2 - .1), .5, 1.18, .44, 2.06, { lit: .12, back: true });
  if (q.kind !== 'cloth') { const n = q.h % 3 === 0 ? 3 : 2; for (let i = 0; i < n; i++) { const r = (i - (n - 1) / 2) * 1.0 + .1, y = 2.02 + .06 * ((q.h >>> i) & 1); b(r, y + .1, 1.12, .012, 2.62 - y - .1, .012, BLACK); b(r, y + .07, 1.12, .05, .05, .05, BLACK); b(r, y, 1.12, .062, .075, .062, BULB, { lit: 1 }); } }

  function table(front, top = STEEL, h = .84, d = .66) { b(0, .08, DEPTH - d / 2, W, h - .12, d - .06, front); b(0, 0, DEPTH - d / 2, W - .1, .09, d - .16, BLACK); b(0, h - .045, DEPTH - d / 2, W + .02, .045, d, top, { lit: .12 }); }
  function pictures(names) { if (far) return; const n = min(3, floor(W / .9)); for (let i = 0; i < n; i++) card(names[(i + q.h) % names.length], -W / 2 + W * (i + .5) / n, .12, DEPTH - .022, W / n - .06, .64, { lit: .12 }); }
  function price(r, y, f, i) { if (!far && !q.price) card('card' + (1 + (i + q.h) % 4), r, y, f, .17, .12, { lean: .03, lit: .15 }); }
  function scale(r) { if (!far) { card('scale', r, .84, .98, .26, .31); } }
  function cooked() {
    const front = { chicken: YELLOW, croquette: WOOD, hotteok: PALE, jeon: WHITE, bunsik: RED, banchan: STEEL, tteok: PALE, galbi: BLACK, mandu: WHITE }[T], PH = { chicken: ['photo-chicken'], croquette: ['photo-croquette'], jeon: ['photo-pancake'], bunsik: ['photo-tteok', 'photo-croquette', 'photo-tteok'], banchan: ['photo-pancake', 'photo-tteok'], galbi: ['trotters', 'patty', 'sundae'], mandu: ['photo-pancake'] }[T];
    table(front); if (PH && q.h % 4) pictures(PH);
    const n = max(3, floor(W / .5)), tw = W / n, G = q.goods, steam = T === 'mandu', dark = T === 'hotteok' || T === 'jeon' || T === 'galbi';
    for (let i = 0; i < n; i++) {
      const r = -W / 2 + tw * (i + .5), g = G[(i + (q.h >>> 3)) % G.length], w = tw - .05, d = .5; if (T === 'mandu') { const [x, z] = P.at(r, DEPTH - .33); b(r, .84, DEPTH - .33, w, .11, d, PALE); m.tray(g, x, Y + .945, z, yw, { w: w - .05, d: d - .05, far, fine: !far, lit: .3 }); continue; }
      b(r, .835, DEPTH - .33, w + .03, .045, d + .03, dark ? BLACK : STEEL_D); tray(g, r, .872, DEPTH - .33, w, d, { tilt: .05, lit: .34, fine: !far && (T === 'chicken' || T === 'croquette') }); price(r + .02, .885, DEPTH - .055, i);
    }
    if (T === 'banchan' && !far) for (let i = 0; i < n; i++) { const r = -W / 2 + tw * (i + .5), g = G[(i + 5 + (q.h >>> 3)) % G.length]; b(r, 1.1, DEPTH - .56, tw - .03, .03, .3, STEEL_D); tray(g, r, 1.125, DEPTH - .56, tw - .06, .27, { tilt: .03, lit: .3 }); }
    // the glass case: a frame, a top with a row of ready packed food
    if (T !== 'jeon' && T !== 'mandu') { const y = T === 'banchan' ? 1.42 : 1.3, f0 = DEPTH - .62, f1 = DEPTH - .2; for (const e of [-1, 0, 1]) for (const f of [f0, f1]) b(e * (W / 2 - .02), .84, f, .022, y - .84, .022, STEEL); b(0, y, (f0 + f1) / 2, W, .03, f1 - f0 + .05, STEEL, { lit: .25 }); if (!far) { b(0, y - .035, (f0 + f1) / 2, W - .1, .022, .04, TUBE, { lit: 1 }); const k = floor(W / .3); for (let i = 0; i < k; i++) if (R() < .72) { const r = -W / 2 + W * (i + .5) / k; b(r, y + .03, f0 + .17, .22, .05, .16, i % 3 ? WHITE : PALE); if (R() < .6) b(r, y + .08, f0 + .17, .21, .045, .15, i % 2 ? PALE : WHITE); tray(G[i % G.length], r, y + .075 + (R() < .5 ? .045 : 0), f0 + .17, .19, .13, { far: true, up: .35, lit: .3 }); } } }
    if (dark && !far) { b(seller > 0 ? -.8 : .8, .84, .56, .62, .2, .42, BLACK); b(seller > 0 ? -.8 : .8, 1.04, .56, .6, .02, .4, STEEL_D); }
  }
  function noodle() {
    b(0, 0, .72, W, .72, .1, WOOD, { lit: .15 }); for (const r of [-W / 2 + .05, -W / 6, W / 6, W / 2 - .05]) b(r, .72, .72, .07, 1.82, .09, WOOD, { lit: .15 }); b(0, 2.42, .72, W, .12, .1, WOOD, { lit: .15 });
    // a counter board along the front with stools, bowls of noodles on it
    b(0, .72, 1.02, W, .05, .46, PALE, { lit: .2 }); for (const r of [-W / 2 + .2, W / 2 - .2]) b(r, 0, 1.1, .06, .72, .06, BLACK); if (far) return;
    for (let i = 0; i < 3; i++) { const r = (i - 1) * (W / 3.1); if (i !== q.h % 3) { const [x, z] = P.at(r, 1.08); m.box(x, Y + .77, z, yw, .19, .05, .19, WHITE); m.tray('noodles', x, Y + .79, z, yw, { w: .30, d: .225, up: .7, lit: .25 }); } b(r, .42, 1.5, .3, .05, .3, RED); b(r, 0, 1.5, .05, .42, .05, STEEL_D); b(r, 0, 1.5, .26, .02, .26, STEEL_D); b(r + .24, .77, 1.16, .05, .11, .05, i % 2 ? RED : STEEL); }
  }
  function crates() {
    const G = q.goods, n = max(5, floor(W / .5)), tw = W / n, rows = T === 'dried' ? [[1.3, .42], [.86, .74]] : [[1.62, .2], [1.2, .46], [.8, .72]];
    rows.forEach(([f, y], j) => { for (let i = 0; i < n; i++) {
      const r = -W / 2 + tw * (i + .5), g = G[(floor(i / (T === 'fruit' ? 2 : 1)) + j * 2 + (q.h >>> 3)) % G.length], w = tw - .03, d = .4, c = (q.h >>> (i % 7)) % 4;
      if (j < 2 || i % 2 === 0) b(r, 0, f - .02, w, y - .02, d - .04, c === 0 ? WHITE : WOOD, far ? { lit: .12 } : { cell: c === 0 ? 'foam' : c === 1 ? 'crate' : 'carton', tint: c === 1 ? (j ? BLUE : GREEN) : [1, 1, 1], lit: .12 });
      b(r, y - .02, f, w, .1, d, T === 'fruit' ? PALE : c === 1 ? GREEN : c === 2 ? RED : WHITE, { lit: .15 }); tray(g, r, y + .055, f, w - .03, d - .03, { tilt: .1, lit: .3, up: g === 'anchovy' || g === 'black-bean' ? 1 : .8 }); if (j < 2) price(r, y + .02, f + d / 2 + .012, i + j);
    } });
    // behind: cartons in stacks, sacks, a scale
    if (!far) { for (let i = 0; i < 4; i++) { const r = (i - 1.5) * .74; if (Math.abs(r - seller) < .42) continue; const k = 2 + ((q.h >>> i) & 1); for (let j = 0; j < k; j++) b(r + R(-.02, .02), j * .3, .3, .5, .29, .36, PALE, { cell: (q.h >>> (i + j)) & 1 ? 'carton' : 'foam', lit: .2 }); if (T === 'greens' && i % 2) card('netbag', r, k * .3, .34, .42, .52, { lit: .2 }); } }
  }
  function fish() {
    const G = q.goods, n = floor(W / .56), tw = W / n; b(0, .06, DEPTH - .36, W, .5, .7, BLUE); b(0, 0, DEPTH - .36, W - .1, .08, .6, BLACK); b(0, .56, DEPTH - .36, W + .02, .04, .74, YELLOW, { lit: .15 });
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const r = -W / 2 + tw * (i + .5), f = DEPTH - .2 - j * .37, y = .6 + j * .1; b(r, y, f, tw - .03, .1, .34, WHITE, far ? { lit: .2 } : { cell: 'foam', lit: .2 }); tray(G[(i + j * n + (q.h >>> 3)) % G.length], r, y + .07, f, tw - .06, .31, { tilt: .06, lit: .36 }); if (!j) price(r, y + .1, f + .165, i); }
    if (!far) { b(seller > 0 ? -.9 : .9, 0, .4, .7, .82, .5, STEEL); b(seller > 0 ? -.9 : .9, .82, .4, .62, .03, .42, WHITE); for (const r of [-.9, 0, .9]) { b(r, 1.86, 1.3, .012, .76, .012, BLACK); b(r, 1.78, 1.3, .14, .08, .14, STEEL_D); b(r, 1.72, 1.3, .3, .07, .3, STEEL_D); b(r, 1.7, 1.3, .1, .03, .1, BULB, { lit: 1 }); } }
  }
  function meat() {
    b(0, .1, DEPTH - .36, W, .55, .7, WHITE); b(0, 0, DEPTH - .36, W - .1, .1, .6, BLACK); b(0, .65, DEPTH - .36, W, .03, .7, STEEL); b(0, .5, DEPTH - .005, W, .08, .01, RED);
    const n = max(5, Math.round(W / .55)), tw = W / n; for (let i = 0; i < n; i++) { const r = -W / 2 + tw * (i + .5); b(r, .68, DEPTH - .3, tw - .03, .03, .5, WHITE); tray(i % 3 === 1 ? 'pork' : 'beef', r, .7, DEPTH - .3, tw - .06, .46, { tilt: .08, lit: .5 }); price(r, .74, DEPTH - .06, i); }
    for (const e of [-1, 1]) for (const f of [DEPTH - .68, DEPTH - .04]) b(e * (W / 2 - .02), .68, f, .03, .52, .03, STEEL); b(0, 1.2, DEPTH - .42, W, .05, .56, WHITE, { lit: .3 }); b(0, 1.165, DEPTH - .3, W - .1, .03, .05, [1, .62, .58], { lit: 1 });
  }
  function goods() {
    const C = [RED, BLUE, YELLOW, WHITE, GREEN, lin(0xe58fa4), lin(0x7a4a9a), lin(0x3fa08a), PALE]; for (const [y, f, d] of [[.36, 1.32, .5], [.72, 1.0, .4]]) { b(0, y - .03, f, W, .03, d, STEEL); for (const e of [-1, 1]) b(e * (W / 2 - .04), 0, f, .04, y, .04, STEEL_D); let r = -W / 2 + .05; while (r < W / 2 - .2) { if (!far) { const w = min(W / 2 - .05 - r, R(.62, .8)); if (w > .3) card('wares', r + w / 2, y, f + d * .3, w, .5 * R(.9, 1.1) * (y < .5 ? .7 : 1), { lit: .14 }); b(r + w / 2, y, f - d * .1, w * .94, .04, d * .7, C[floor(R(0, 9))], { lit: .1 }); r += w + .02; continue; } const w = R(.14, .3), k = R(); const h = R(.08, .26), c = C[floor(R(0, C.length))]; if (k < .4) for (let i = 0; i < (far ? 1 : 4); i++) b(r + w / 2, y + i * .035, f, w * (1 - i * .02), far ? .14 : .03, d * .7, c, { lit: .12 }); else b(r + w / 2, y, f, w, h, d * .7, c, { lit: .12 }); r += w + .03; } }
    if (!far) { b(0, .02, 1.3, W - .1, .28, .4, PALE, { cell: 'carton', lit: .1 }); for (let i = 0; i < 6; i++) { const r = -W / 2 + .3 + i * (W - .6) / 5; b(r, 1.72 + R(0, .15), 1.0, .2, R(.2, .36), .06, C[i % C.length], { lit: .15 }); } }
  }
  // shoes in pairs on two sloping boards, the boxes they came in below
  function shoes() {
    const n = max(2, Math.round(W / .78)), tw = W / n, side = (r, f, y, g, u) => { const [a, c] = P.at(r, f), [d, e] = P.at(r, g), p = [a, Y + y, c], t = [d, Y + y, e], h = [d, Y + u, e]; m.face(p, t, h, h, { col: CREAM, lit: .1 }); m.face(t, p, h, h, { col: CREAM, lit: .1 }); };
    [[1.5, .28], [1.04, .64]].forEach(([f, y], j) => {
      b(0, 0, f - .23, W, y, .46, j ? CREAM : PALE, { lit: .15 }); b(0, y, f, W, .035, .025, CREAM, { lit: .2 }); for (const e of [-W / 2, W / 2]) side(e, f, y, f - .46, y + .33);
      for (let i = 0; i < n; i++) { const r = -W / 2 + tw * (i + .5); if (far) { b(r, y, f - .3, tw * .9, .2, .3, i % 2 ? PALE : STEEL_D, { lit: .15 }); continue; } card((i + j + q.h) % 2 ? 'shoes-a' : 'shoes-b', r, y + .01, f - .01, tw, .33, { lean: .46, lit: .5 }); if ((i + j) % 2) price(r + tw * .25, y + .03, f + .015, i + j); }
    });
  }
  // a glass front with its door, the shelves behind it
  function front() {
    const n = max(3, Math.round(W / 1.05)), tw = W / n, door = q.h % n; b(0, 2.46, .92, W, .1, .08, STEEL); b(0, 0, .92, W, .05, .1, STEEL_D);
    for (let i = 0; i <= n; i++) b(-W / 2 + .03 + (W - .06) * i / n, 0, .92, .055, 2.5, .08, STEEL); for (let i = 0; i < n; i++) { const r = -W / 2 + tw * (i + .5); if (i === door) { b(r + tw * .32, .95, .985, .03, .42, .03, BLACK); b(r, .86, .93, tw - .08, .03, .03, STEEL); continue; } b(r, .05, .9, tw - .06, .42, .05, WHITE, { lit: .15 }); if (!far) card('wares', r, .5, .7, tw - .1, .42, { lit: .3 }); b(r, .46, .66, tw - .06, .03, .4, WHITE, { lit: .2 }); }
  }
  // folded clothes in piles on a low table, the best ones spread on top
  function clothes() {
    const n = max(3, Math.round(W / .8)), tw = W / n; b(0, 0, 1.12, W, .34, .7, PALE, { lit: .1 }); b(0, .34, 1.12, W - .04, .34, .56, far ? lin(0x8fa9c8) : lin(0x3a3a40), { lit: .1 });
    if (!far) for (let i = 0; i < n; i++) { const r = -W / 2 + tw * (i + .5); card('stacks', r, .34, 1.42, tw - .01, .48, { lit: .2 }); card('folded', r, .69, 1.41, tw - .01, .03, { lean: .57, lit: .5 }); if (i % 2) price(r, .36, 1.46, i); }
  }
  function bedding() {
    const C = [0xe58fa4, 0xf3e3e6, 0x9cb7d6, 0xf4f1e8, 0xc9a7c8, 0xb8d0b0, 0xd9b88a, 0x8c3b4a, 0x4b5f8a].map(lin), n = max(3, Math.round(W / .82)), tw = W / n; b(0, 0, 1.12, W, .34, .7, PALE, { lit: .1 }); for (let i = 0; i < n; i++) { let y = .34; const k = 4 + (q.h >>> i) % 3; for (let j = 0; j < k; j++) { const h = R(.08, .12); b(-W / 2 + tw * (i + .5) + R(-.02, .02), y, 1.1 + R(-.02, .02), tw - .05, h, .56, C[(i * 3 + j * 5 + q.h) % C.length], { lit: .14 }); y += h + .004; } if (!far) card('quilts', -W / 2 + tw * (i + .5), .33, 1.4, tw - .02, y - .32, { lit: .14 }); }
  }
}
/** Where the merchant of a shop stands and the customer in front of it */
export const stand = (q, P) => { const r = rnd(q.h)(-.3, .3), [x, z] = P.at(r, .46), [cx, cz] = P.at(r, 1.95); return { x, z, yaw: P.yaw, cx, cz, cyaw: P.yaw + PI }; };

/** The boards of the shops as they hang there (mangwon-signs.js): the fascia over the counter, the board round the corner at a crossing, the lit box on an arm over the lane */
export function boardsOf(list) {
  const out = [];
  for (const { q, P } of list.map(a => ({ q: a.q, P: a.P ||= place(a.q, () => 0) }))) {
    const put = (r, f, y, turn, w, h, parts, kind = 'flex') => { const [x, z] = P.at(r, f); out.push({ x, y: P.y + y, z, yaw: P.yaw + turn, w, h, kind, parts }); }, W = q.w - .06, H = .86;
    put(0, .945, 3.06, 0, W, H, face(q.name, q.sign, W, H));
    const C = corner(q, P); if (C) {
      const [x, z] = C.P.at(0, .945), w = C.q.w; out.push({ x, y: P.y + 3.06, z, yaw: C.P.yaw, w, h: H, kind: 'flex', parts: face(q.name, C.q.sign, w, H) });
      if (q.flag) { const [a, b] = C.P.at(-C.e * .5, 1.3); out.push({ x: a, y: P.y + 2.3, z: b, yaw: C.P.yaw, w: 2.6, h: .58, kind: 'flex', parts: flag(q.flag, 2.6, .58) }); }
    }
    if (q.arm) for (const e of [1, -1]) put(q.w / 2 - .28, 1.42, 3.02, e * PI / 2, .56, .68, arm(q.arm, { no: q.no, pen: q.pen, dim: q.dim, cup: q.lane !== 'mangwon', left: e > 0 }));
  }
  return out;
}
/** Pictures of food at the ends of a board, from the sheets of the market goods */
function photos(m, q, P) {
  const s = q.sign, H = .86, put = (n, r, w, h, dy = 0) => { const [x, z] = P.at(r, 1.045); m.card(n, x, P.y + 3.06 - h / 2 + dy, z, P.yaw, { w, h, lit: .5 }); };
  s.photo?.forEach((n, i) => { if (n) put(n, (i ? 1 : -1) * ((q.w - .06) / 2 - H * .56), H * 1.02, H * .84); });
  // where the name is not known, a board with pictures of what is sold
  if (s.blank) { const G = { chicken: ['photo-chicken', 'chicken-gold'], banchan: ['kimchi', 'photo-pancake', 'squid-red', 'namul-spinach'], meat: ['beef', 'pork'], noodle: ['noodles', 'dumpling'] }[q.trade] || q.goods, n = 2 + q.h % 3, all = q.h & 64, w = all ? (q.w - .2) / n : H * 1.05; for (let i = 0; i < n; i++) put(G[(i + (q.h >>> 3)) % G.length], all ? (i - (n - 1) / 2) * w : (i % 2 ? 1 : -1) * ((q.w - .1) / 2 - w * (.5 + (i >> 1))), w - .05, all ? H * .72 : H * .86, all ? .04 : 0); }
}

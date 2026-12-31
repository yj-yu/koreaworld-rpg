// The shop fronts of Yeongcheon Market under their orange boards, drawn into the row of kit/row.js: grey posts, an open shop with its lamps, and in
// front of it what that shop needs. A butcher has a cold case with pink light, a fishmonger ice in foam boxes, a snack bar a steel counter with trays,
// a restaurant a glass front with a menu on it. Seen by eye in the pictures named in yeongcheon-signs.js; which goods lie where is an estimate (추정).
import { fascia, box as litBox, strip, OLD, STAND } from './yeongcheon-signs.js';
const { min, max, floor, PI } = Math; export const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
export const SHEETS = ['raw', 'shop', 'backs', 'yeongcheon'];
export const FACE = { y: 2.56, h: .78, eave: 4.85 };
const STEEL = lin('#9ea3a5'), POST = lin('#77736c'), DARK = lin('#2b2a2a'), ALU = lin('#8d9294'), CREAM = lin('#e8e2d2'), RED = lin('#c4303a'), WOOD = lin('#8a6238');
// goods: what lies there, the most common first. front: how the shop meets the lane. who: what the merchant wears and does
export const T = {
  veg: { front: 'crates', goods: ['cabbage', 'radish', 'scallion', 'lettuce', 'spinach', 'cucumber', 'carrot', 'potato', 'onion', 'greenchilli', 'mushroom', 'garlic'], who: 'greens', back: 'back-produce' },
  fruit: { front: 'crates', goods: ['apple', 'tangerine', 'pear', 'persimmon', 'strawberry', 'tangerine', 'apple'], who: 'fruit', back: 'back-produce' },
  dried: { front: 'crates', goods: ['anchovy', 'pollack', 'anchovy', 'jujube', 'bean', 'pollack'], who: 'dried', back: 'back-produce', flat: 1 },
  grain: { front: 'crates', goods: ['bean', 'jujube', 'bean', 'bean', 'jujube'], who: 'dried', back: 'back-produce', flat: 1 },
  health: { front: 'crates', goods: ['jujube', 'jujube', 'redchilli', 'garlic'], who: 'dried', back: 'back-produce', flat: 1 },
  fish: { front: 'ice', goods: ['mackerel', 'squid', 'clam', 'mackerel', 'pollack'], who: 'fish', back: 'back-fish' },
  meat: { front: 'case', goods: ['beefthin', 'porkbelly', 'beefthin', 'porkbelly'], who: 'meat', back: 'back-butcher' },
  jokbal: { front: 'glass', goods: ['trotters', 'trotters'], who: 'food', back: 'back-kitchen' }, chicken: { front: 'counter', goods: ['gangjeong', 'gangjeong', 'smalljeon'], who: 'food', back: 'back-kitchen' },
  snack: { front: 'counter', goods: ['tteokbokki', 'egg-roll', 'smalljeon', 'kimbap', 'tteokbokki', 'dumpling'], who: 'food', back: 'back-kitchen' }, fried: { front: 'counter', goods: ['twist', 'twist', 'loaf', 'twist'], who: 'food', back: 'back-kitchen' },
  kimbap: { front: 'counter', goods: ['kimbap', 'tteokbokki', 'egg-roll', 'kimbap', 'smalljeon'], who: 'food', back: 'back-kitchen' }, dumpling: { front: 'counter', goods: ['dumpling', 'dumpling', 'egg-roll'], who: 'food', back: 'back-kitchen' },
  bread: { front: 'counter', goods: ['loaf'], who: 'food', back: 'back-kitchen-warm' }, tteok: { front: 'counter', goods: ['ricecake-half', 'dumpling', 'ricecake-half'], who: 'food', packs: 1, back: 'back-kitchen-warm' },
  banchan: { front: 'counter', goods: ['kimchi', 'spinach', 'egg-roll', 'smalljeon', 'kimchi', 'anchovy'], who: 'food', packs: 1, back: 'back-kitchen' }, kimchi: { front: 'counter', goods: ['kimchi', 'kimchi', 'greenchilli'], who: 'food', back: 'back-fish' },
  food: { front: 'glass', goods: ['kimchi', 'dumpling'], who: 'food', back: 'back-noodle-room' }, mart: { front: 'wares', goods: ['wares'], who: 'goods', back: 'back-goods' }, shoes: { front: 'shoes', goods: ['shoesT'], who: 'goods', back: 'back-produce' },
  clothes: { front: 'clothes', goods: ['sleeves2'], who: 'cloth' }, window: { front: 'glass', goods: ['bean'], who: 'goods', back: 'back-goods' }, keys: { front: 'wares', goods: ['wares'], who: 'goods', back: 'back-goods' }, shut: { front: 'shut', goods: [] },
};
export const GOODS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { ...v, boards: [''] }]));

/** one shop: kit/row.js calls it in place of its own drawing. r right, u up, f towards the lane */
export function draw(s, M, { at, box, panel, far }) {
  const q = s.sign, K = T[s.trade], w = s.w, a = w / 2, D = s.depth, { yaw, r } = s, top = FACE.y, up = top + FACE.h, eave = FACE.eave, out = s.out, G = (n, x, u, f, o) => (n === 'gangjeong' ? M.tray('tteokbokki', ...at(x, u, f), yaw, { far, ...o, col: [.78, .62, .42] }) : M.tray(n, ...at(x, u, f), yaw, { far, ...o })), flat = (x0, x1, u, f0, f1, o) => M.face(at(x0, u, f1), at(x1, u, f1), at(x1, u, f0), at(x0, u, f0), o);
  // above the board: a strip of steel, then white panes in grey frames up to the roof
  panel(-a, a, top, up, .0, { col: STEEL }); flat(-a, a, up, -.3, .1, { col: STEEL }); M.face(at(-a, top, .1), at(-a, top, -D), at(a, top, -D), at(a, top, .1), { col: DARK, lit: s.shut ? 0 : .12 });
  const n = max(2, Math.round(w / 1.25)); for (let i = 0; i < n; i++) { const x0 = -a + w * i / n, x1 = x0 + w / n; panel(x0, x1, up, eave, -.14, { col: POST }); panel(x0 + .04, x1 - .04, up + .12, eave - .42, -.125, { col: [[.74, .77, .76], [.66, .71, .72], [.80, .80, .75]][floor(r('pane' + i) * 3)], lit: .34 }); if (!far) box(x0 + w / n / 2, up + .16, -.115, .03, eave - up - .54, .02, ALU); } box(0, eave - .3, -.06, w, .2, .16, lin('#4b4c4e'));
  const pic = !q.old.startsWith('dark') && fascia(q, w, FACE.h).dish; if (pic && M.cells[q.dish]) { const c = pic, y = top + FACE.h / 2 + c.v; panel(c.u - c.w / 2, c.u + c.w / 2, y - c.h / 2, y + c.h / 2, c.d + .022, { cell: q.dish, lit: .36, col: [1, 1, 1] }); }
  // posts at the joint, wires and a gas pipe on them, the wall to the neighbour, floor
  const wall = [CREAM, lin('#cfd3d2'), lin('#d8cbb2'), lin('#b9c4c6')][floor(r('wall') * 4)], mul = (c, k) => c.map(v => v * k);
  box(-a + .07, 0, .02, .13, top, .13, POST); box(-a + .05, 0, -D / 2, .08, top, D, mul(wall, .6)); if (!far) { box(-a + .2, .3, .03, .03, top - .3, .03, lin('#c8c4b8')); if (r('ext') < .3) { box(-a + .1, .25, .15, .15, .42, .15, lin('#b3211f')); box(-a + .1, .67, .15, .05, .1, .05, DARK); } if (r('box') < .4) box(-a + .1, 1.35, .13, .24, .3, .1, lin('#b9b6aa')); }
  for (const k of s.bare) { box(k * (a - .03), 0, -D / 2, .06, top, D, mul(wall, .8)); const x = k * (a + .004), e = [at(x, 0, .02), at(x, 0, -D), at(x, up, -D), at(x, up, .02)]; M.face(...(k > 0 ? e : [e[1], e[0], e[3], e[2]]), { cell: 'louvre', col: [.78, .78, .74] }); } // the end of a row: sheet metal
  if (s.trade === 'shut') { // a roller shutter with a stripe of blue, yellow and red
    panel(-a + .13, a, 0, top, -.06, { cell: 'shutter', col: [.62, .62, .6] }); [['#25406e', 1.72], ['#d9a51e', 1.12], ['#a82a2a', .55]].forEach(([c, u]) => panel(-a + .13, a, u, u + .11, -.05, { col: mul(lin(c), .8) })); if (!far && r('left') < .8) { for (let i = 0; i < 5; i++) box(-a + .6 + (i % 3) * .47, floor(i / 3) * .3, .3, .44, .29, .36, WOOD, { cell: 'carton', tint: [1, 1, 1], all: true }); }
    return M;
  }
  if (s.shut) { panel(-a + .13, a, 0, top, -.06, { cell: 'shutter', col: [[.9, .9, .9], [.62, .72, .8], [.8, .78, .7]][floor(r('c') * 3)] }); return M; }
  // inside: walls with shelves or papers, tubes under the ceiling, a fridge
  const pink = K.front === 'case', B = -D + .05, glow = pink ? [1, .5, .56] : [1, .97, .9]; panel(-a + .1, a, 0, top, B, { col: wall.map((v, i) => v * glow[i] * .7), lit: .3 }); flat(-a + .1, a, .012, B, 0, { col: [.17, .165, .16] });
  for (const k of [-1, 1]) { const x = k * (a - .01) - (k < 0 ? -.11 : 0), p = [at(x, 0, B), at(x, 0, -.05), at(x, top, -.05), at(x, top, B)]; M.face(...(k > 0 ? p : [p[1], p[0], p[3], p[2]]), { col: mul(wall, .5), lit: .2 });
    if (K.back && !far) { const c = k > 0 ? x - .012 : x + .012, z = [at(c, .84, B), at(c, .84, -.1), at(c, top - .05, -.1), at(c, top - .05, B)], o = k > 0 ? .02 : .3; M.face(...(k > 0 ? z : [z[1], z[0], z[3], z[2]]), { cell: K.back, part: [o, o + (D - .15) / 3.2], lit: .26, col: [.82, .8, .76] }); } }
  if (K.back) { const k = w > 4.4 ? 2 : 1, W = (w - .12) / k, wide = min(1, W / 3.2), o = r('back') * (1 - wide); for (let i = 0; i < k; i++) { const v = (r('mir') < .5) !== (i % 2 > 0); panel(-a + .11 + W * i, -a + .11 + W * (i + 1), .84, top - .05, B + .02, { cell: K.back, part: v ? [o + wide, o] : [o, o + wide], lit: .36, col: pink ? [1, .84, .84] : [1, .98, .94] }); } }
  else if (K.front !== 'glass') { for (let i = 0; i < (far ? 1 : 3); i++) { const x = -a + .5 + i * (w - .8) / 3; box(x + .3, 1.35 + (i % 2) * .1, B + .03, .5, .62, .02, [lin('#f5f1e2'), lin('#f3d95a'), lin('#e9eef2')][i % 3], { lit: .3 }); } if (r('fr') < .6) { box(a - .5, 0, B + .3, .72, 1.85, .55, lin('#d7dadb')); panel(a - .82, a - .2, .5, 1.7, B + .58, { col: lin('#5f7f8f'), lit: .3 }); if (!far) for (let i = 0; i < 3; i++) box(a - .5, .6 + i * .36, B + .585, .54, .2, .02, [lin('#3c8c4a'), lin('#c9882a'), lin('#b8302c')][i], { lit: .3 }); } }
  for (let i = 0; i < (w > 4 ? 2 : 1); i++) { const x = w > 4 ? (i - .5) * w * .5 : 0; box(x, top - .09, -.32, min(1.5, w * .5), .045, .06, pink ? [1, .30, .36] : [1, .98, .93], { lit: 1 }); }
  if (!far) for (let i = 0; i < floor(w / 1.5); i++) { const x = -a + (i + .5) * w / floor(w / 1.5) + (r('l' + i) - .5) * .3, u = top - .5 - r('u' + i) * .12; if (r('lamp' + i) < .4) { flat(x - .11, x + .11, top - .012, -.02, .08, { col: [1, .98, .92], lit: 1 }); continue; } box(x, u + .1, .28, .01, top - u - .1, .01, DARK); box(x, u + .07, .28, .07, .07, .07, DARK); for (let k = 0; k < 4; k++) { const c = k * PI / 2 + PI / 4, e = c + PI / 2, P = (q, R, h) => at(x + Math.cos(q) * R, u + h, .28 + Math.sin(q) * R); M.face(P(e, .15, .02), P(c, .15, .02), P(c, .045, .1), P(e, .045, .1), { col: DARK }); } box(x, u - .02, .28, .09, .07, .09, [1, .88, .62], { lit: 1 }); }

  return stock(s, M, { at, box, panel, far, G, flat }, K, top);
}

/** What stands in front of a shop and in its door, by K.front: also for the fronts of yongmun-shops.js. top: metres to its ceiling */
export function stock(s, M, { at, box, panel, far, G, flat }, K, top) {
  const w = s.w, a = w / 2, D = s.depth, out = s.out, B = -D + .05, { yaw, r } = s;
  const x0 = -a + .22, x1 = a - .08, L = x1 - x0, m = (x0 + x1) / 2, pick = i => K.goods[floor(r('g' + i) * 7919 + i) % K.goods.length], card = (x, u, f, k = 0, big = 1) => { if (!far) M.card('card' + (1 + floor(r('cd' + k + x.toFixed(1)) * 4)), ...at(x, u, f), yaw, { w: .2 * big, h: .14 * big, lean: .03 }); };
  if (K.front === 'case') { // cold case: white body with a red strip, sloping glass edge, meat on black trays in two steps, pink light over it
    const d = .86, f = out - d / 2 - .1; box(m, .0, f, L, .1, d - .1, DARK); box(m, .1, f, L, .72, d, lin('#eceded')); box(m, .74, f + d / 2, L - .02, .03, .014, RED); box(m, .1, f + d / 2, L - .02, .06, .014, lin('#5a5d5f')); box(m, .82, f - d / 2 + .06, L, .5, .1, lin('#dfe2e2')); box(m, 1.3, f - .12, L, .035, d * .62, lin('#cdd6d8')); if (!far) for (let i = 0; i <= 3; i++) box(x0 + .015 + (L - .03) * i / 3, .82, f + .08, .02, .49, .02, ALU);
    box(m, 1.265, f, L - .1, .03, .05, [1, .42, .48], { lit: .95 }); const c = max(2, Math.round(L / .5)); for (let j = 0; j < 2; j++) for (let i = 0; i < c; i++) if (!far || i % 2 === j) G(K.goods[(i + j + (s.h % 3)) % K.goods.length], x0 + L * (i + .5) / c, .84 + j * .1, f + .18 - j * .34, { w: L / c - .03, d: .33, tilt: .05, col: [1, .9, .9], lit: .26 });
    if (!far) { for (let i = 0; i < c; i++) if (r('k' + i) < .6) card(x0 + L * (i + .5) / c, .88, f + .37, i); M.card('scale', ...at(x0 + L * .2, 1.335, f - .15), yaw, { back: true }); box(x0 + L * .62, 1.335, f - .18, .46, .34, .34, lin('#b9bec0')); box(x0 + L * .62, 1.6, f - .16, .3, .05, .3, STEEL); for (let i = 0; i < 4; i++) box(x0 + L * (.15 + i * .23), top - .62 - r('h' + i) * .1, -.18, .3, .4, .1, [lin('#c23b52'), lin('#a9334a'), lin('#d06a70')][i % 3], { cell: 'porkbelly', all: true, tint: [1, .8, .8] }); }
  } else if (K.front === 'ice') { // blue tubs and foam boxes, slanting to the lane, ice between
    const rows = 3, d = (out + .15) / rows; for (let j = 0; j < rows; j++) { const f = out - d * (j + .5), u = .36 + j * .13, c = max(2, Math.round(L / .6)); box(m, 0, f, L, u - .1, d - .02, j ? lin('#3a5f80') : lin('#2f6fb0')); for (let i = 0; i < c; i++) { if (far && i % 2) continue; const x = x0 + L * (i + (far ? 1 : .5)) / c, ww = L / c * (far ? 2 : 1) - .03; if (!far) box(x, u - .1, f, ww, .15, d - .02, [.92, .94, .95], { cell: 'foam', tint: [1, 1, 1], open: true }); G(pick(j * 7 + i), x, u, f, { w: ww - .04, d: d - .05, tilt: .06 }); if (r('c' + j + i) < .5) card(x, u + .1, f - d * .2, i); } }
    box(m, 1.02, -.2, L * .6, .04, .4, STEEL); if (!far) M.card('scale', ...at(x1 - .5, .98, .02), yaw, { back: true });
  } else if (K.front === 'crates') {
    const rows = far ? 2 : 3, d = (out + .3) / rows, c = max(2, floor(L / .5)), low = .3 + r('low') * .15; box(m, 0, .3, L, low - .06, out * 1.1, r('skirt') < .5 ? WOOD : lin('#31486a'));
    for (let j = 0; j < rows; j++) for (let i = 0; i < c; i++) { if (far && i % 2) continue; const f = out - .05 - d * (j + .5), u = low + j * (K.flat ? .11 : .15), ww = L / c * (far ? 2 : 1), x = x0 + ww * (far ? i / 2 + .5 : i + .5), g = pick(j * 11 + floor(i / 2)), v = r('t' + j + i), tint = [lin('#2f6fb0'), lin('#c9342a'), lin('#2f8a4a'), lin('#d98a1e'), lin('#d8d6cc')][floor(v * 5)]; if (!far) box(x, u - .11, f, ww - .03, .15, d - .02, tint, { cell: v < .55 ? 'crate' : v < .85 ? 'carton' : 'foam', tint: v < .55 ? tint.map(k => min(1, k * 1.8 + .05)) : [1, 1, 1], open: true }); if (x + ww / 2 <= x1 + .1) G(g, x, u, f, { w: ww - .06, d: d - .06, tilt: .07 }); if (r('p' + j + i) < .4) card(x, u + .14, f - d * .25, i); }
    if (!far) { if (!K.neat) for (let i = 0; i < 2; i++) M.card(r('sk' + i) < .5 ? 'sack' : 'netbag', ...at(x1 - .3 - i * .48, 0, out + .1), yaw + (r('sy' + i) - .5) * .5, { w: .42, h: .55 }); let y = 0; for (let i = 0; i < 2 + floor(r('st') * 3); i++) { box(x0 + .28 + (r('j' + i) - .5) * .06, y, out + .18, .42, .22, .32, WOOD, { cell: 'carton', all: true, tint: [1, 1, 1] }); y += .22; } }
  } else if (K.front === 'counter') { // steel counter with a wooden edge, trays or packs on it, a hood or glass at the back
    const d = .74, f = out - d / 2 - .06, c = max(3, Math.round(L / .52)), u = .86, skin = [STEEL, lin('#b8bcbd'), lin('#a8352c'), lin('#dcd2b4')][floor(r('skin') * 4)]; box(m, .06, f, L, u - .1, d - .06, skin); box(m, u - .04, f, L + .02, .04, d, lin('#c4c8c9')); if (!far) { box(m, .06, f + d / 2 - .03, L, .05, .02, DARK); }
    for (let j = 0; j < (far ? 1 : 2); j++) for (let i = 0; i < c; i++) { const x = x0 + L * (i + .5) / c, ww = L / c - .05, g = pick(j * 5 + i), z = f + .17 - j * .35, y = u + .02 + j * .07; if (!far) box(x, y - .02, z, ww, .05, .33, K.packs ? lin('#e9e7df') : ALU, { open: true }); G(g, x, y, z, { w: ww - .03, d: far ? .6 : .29, tilt: .03, lit: .1 }); if (!far && r('q' + j + i) < .35) card(x, y + .08, z - .12, i); }
    if (!far) { box(m, 1.28, f - d / 2 + .08, L * .9, .02, .22, lin('#cfd8da')); for (let i = 0; i <= 2; i++) box(x0 + .1 + (L - .2) * i / 2, u, f - d / 2 + .08, .02, .42, .02, ALU); for (let i = 0; i < 3; i++) box(x0 + L * (.2 + i * .3), 1.3, f - d / 2 + .08, .16, .1 + r('pk' + i) * .1, .14, [lin('#f1efe8'), lin('#c9302a'), lin('#e8d9a8')][i]);
      if (s.trade === 'snack' || s.trade === 'fried' || s.trade === 'dumpling') { box(x1 - .5, 0, -.45, .8, .85, .5, STEEL); box(x1 - .5, .85, -.45, .5, .28, .42, lin('#8f9496')); } }
  } else if (K.front === 'glass') { // aluminium front: two sliding doors with a menu stuck on, a small case beside it, a banner on a stand
    const t = top - .4, k = max(3, Math.round(L / 1)), open = floor(r('open') * k), light = s.trade === 'window'; for (let i = 0; i < k; i++) { const p0 = x0 + L * i / k, p1 = p0 + L / k; if (i === open) continue; if (M.cells.door) { const v = floor(r('d' + i) * 4), e = v & 1 ? [0, .5] : [.5, 1]; panel(p0, p1, 0, t, -.05, { cell: v & 2 ? 'door2' : 'door', part: e, lit: light ? .34 : .2, col: [1, 1, 1] }); } }
    box(m, t, -.03, L, .05, .08, ALU); panel(x0, x1, t + .05, top, -.05, { col: [.35, .4, .42], lit: .3 }); if (!far) for (let i = 0; i <= k; i++) box(x0 + L * i / k, 0, -.02, .045, top, .06, ALU);
    if (!light) { const c = open < k / 2 ? x1 - .75 : x0 + .75, f = out * .42; box(c, 0, f, 1.3, .8, .56, lin('#cfd3d4')); box(c, 1.2, f, 1.3, .03, .56, lin('#c9d3d6')); for (const e of [-1, 1]) for (const z of [-1, 1]) box(c + e * .635, .8, f + z * .265, .02, .42, .02, ALU); for (let i = 0; i < 3; i++) G(K.goods[i % K.goods.length], c - .42 + i * .42, .82, f, { w: .39, d: .48, lit: .16 }); }
  } else if (K.front === 'shoes') { for (let j = 0; j < 2; j++) for (let i = 0; i < (far ? 2 : 3); i++) { const c = far ? 2 : 3; box(m, 0, out * .6 - j * .7, L, .42 + j * .3, .62, lin('#6d5a45')); G('shoesT', x0 + L * (i + .5) / c, .45 + j * .3, out * .6 - j * .7, { w: L / c - .04, d: .66, tilt: .1, up: .5 }); } if (!far) for (let i = 0; i < 4; i++) box(x0 + .3 + i * L / 4.2, 1.35, B + .16, .34, .9, .22, [lin('#e3dccb'), lin('#a8522e'), lin('#38618c'), lin('#dad6ce')][i], { cell: 'carton', tint: [1, 1, 1] });
  } else if (K.front === 'clothes') { for (let i = 0; i < (far ? 1 : 2); i++) { const c = far ? 1 : 2, x = x0 + L * (i + .5) / c; M.card('sleeves2', ...at(x, .7, i ? .35 : .1), yaw, { w: L / c - .12, h: 1.12 }); if (!far) box(x, 1.82, i ? .33 : .08, L / c - .1, .03, .03, ALU); } panel(x0, x1, .3, top - .3, B + .03, { cell: 'sleeves2', lit: .2, col: [.8, .8, .8] }); box(m, 0, .62, L * .7, .5, .6, WOOD); G('sleeves2', m, .52, .62, { w: L * .68, d: .58, up: .12 });
  } else { // a shop full of things: basins and baskets in stacks, brooms, packets
    const c = max(2, floor(L / .85)); for (let j = 0; j < (far ? 1 : 2); j++) for (let i = 0; i < c; i++) { const x = x0 + L * (i + .5) / c, f = out * .72 - j * .6; box(x, 0, f, L / c - .04, .34 + j * .34, .52, j ? lin('#7b858a') : WOOD); M.card('wares', ...at(x, .34 + j * .34, f), yaw, { w: L / c - .06, h: .55, back: true }); if (!far) { box(x, .34 + j * .34, f - .16, L / c - .1, .3, .12, [lin('#d8a34a'), lin('#4f86b5'), lin('#c05a4a')][(i + j) % 3], { cell: 'carton', tint: [1, 1, 1] }); card(x, .4 + j * .34, f + .2, i); } }
    if (!far) for (let i = 0; i < 4; i++) box(x0 + .3 + i * .16, .1, .02, .025, 1.6, .025, [lin('#c9a26a'), lin('#2f6fb0'), lin('#b8302c'), lin('#3f8a4a')][i]);
  }
  return M;
}

/** the boards of one shop for kit/signs.js. put(r, u, f, turn, board) */
export function signs(s, put) {
  const q = s.sign, w = s.w, F = FACE.y + FACE.h / 2, out = [put(0, F, .02, 0, fascia(q, w, FACE.h))], r0 = s.side * (w / 2 - .12); if (!q.name) return out; // r0: the end of the front towards the north gate
  const both = (r, u, f, b) => { for (const t of [PI / 2, -PI / 2]) out.push(put(r, u, f, t, b)); };
  // the white box on its arm, square to the lane
  const arm = { w: .3, h: .1, parts: [['box', 0, 0, .34, .1, .03, '#4c4745', .3]] }; both(r0, FACE.y + FACE.h + .12, .56, litBox(q)); both(r0, FACE.y + FACE.h + .02, .16, arm);
  (OLD[q.old] || []).forEach((b, i) => both(r0 - s.side * (.75 + i * .5), FACE.y - .16 - b.h / 2 + (i ? -.06 : .1), .34 + b.w / 2 + i * .12, b));
  if (s.more.shut) return out; // counters, papers and stands are taken in at night
  if (q.small && ['counter', 'case'].includes(T[q.sells].front)) out.push(put(.07, T[q.sells].front === 'case' ? .47 : .56, T[q.sells].front === 'case' ? s.out - .1 : s.out - .09, 0, strip(q, w * .78, T[q.sells].front === 'case' ? 4 : s.h % 4)));
  if (T[q.sells].front === 'glass' && q.sells !== 'window') { const L = w - .3, k = max(3, Math.round(L)), m = .07; // as in draw(): the small case stands away from the open door
    const c = floor(s.r('open') * k) < k / 2 ? m + L / 2 - .75 : m - L / 2 + .75; out.push(put(c, .44, s.out * .42 + .285, 0, strip(q, 1.2, s.h % 5))); }
  // papers by hand: the name on yellow, a menu on the glass or on the post
  if (q.small && s.trade !== 'shut' && s.r('paper') < .75) { const t = q.small.split(' '), c = ['#f3e27a', '#fbf7ea', '#cfe36a', '#f7f2dc'][floor(s.r('pc') * 4)], ink = ['#b3261f', '#1f5a33', '#22356f'], h = .13 * t.length + .16; out.push(put(-s.side * (w / 2 - .62), 1.98 - h / 2 + .3, .16, 0, { w: .5, h, parts: [['box', 0, 0, .5, h, .008, c, .3], ...t.map((x, i) => ['print', x, 0, h / 2 - .15 - i * .13, min(.42, x.length * .1), .105, .012, ink[(i + floor(s.r('pi') * 3)) % 3], 6, 0, .3])] })); }
  if (q.old === 'jokbal') { // the banner on its stand before the door
    out.push(put(r0 * .45, .98, 1.0, 0, STAND)); }
  return out;
}

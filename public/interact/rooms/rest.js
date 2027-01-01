// Restaurants: a dining hall of seven tables before a kitchen with a hatch, fitted out by what the place sells. Ten usual Seoul
// fit-outs chosen from the trade and the name on the sign. Not a survey of a real shop and not the look of a chain.
// Seats, tables, the till and the hatch keep their places, so guests, staff and saved seats work the same in every fit-out.
import { createKit } from '../room-kit.js';
import * as A from '../room-goods.js';
import { local, framed, tv, tvArt, clock, clockArt, cooler, panelLight, ceilingBits, extinguisher, umbrellas, cardReader } from '../room-parts.js';
import { downlight, pendant, track, pot, leafy } from './shop-bits.js';
import * as B from './dine-bits.js';
import { goodsFor, bentwood } from './real-goods.js';
const { PI, sin, cos, min, max, floor } = Math, NONE = { cast: false }, FLAT = { cast: false, bevel: 0 };

// What kind of place it is
export const styleOf = (sk, name = '') => {
  const n = name.replace(/\s+/g, '');
  if (sk === 'meat') return /족발|보쌈|갈비탕/.test(n) ? 'bap' : 'meat';
  if (sk === 'chicken' || sk === 'pub' || sk === 'burger' || sk === 'snack') return sk;
  if (/초밥|스시|라멘|우동|소바|돈[까가]스|돈[카까]츠|이자카야|텐동|규동|참치/.test(n)) return 'japan';
  if (/짬뽕|짜장|자장면|반점|중화|마라(?!톤)|도삭면|양꼬치|훠궈|딤섬/.test(n)) return 'china';
  if (/피자|파스타|스테이크|샐러드|포케|브런치|와플|비스트로|함박|키친/.test(n)) return 'west';
  return sk === 'noodle' ? 'noodle' : 'bap';
};
// floor, wall and ceiling surfaces; dado: what the lower wall wears; chair, table: kinds in dine-bits.js; light: the lamps
const LOOK = {
  bap: { floor: [['porcelain', '#948b7d'], ['terrazzo', '#948b7d'], ['planks', '#7b634b']], wall: ['paper', '#d8cdb8'], ceil: ['acoustic', '#efede8'], dado: 'wood', trim: '#6b4a30', oak: ['#b08d66', '#94714c'], chair: 'padded', seat: ['#523c30', '#3b3632', '#5a332b'], frame: '#29292a', table: 'legs', cloth: '#8a2f26', menu: ['#33261d', '#f7ead0', '#b08e62', '#ffd98a'], light: 'panel', ware: 'korean' },
  noodle: { floor: [['terrazzo', '#968f83'], ['porcelain', '#908d86'], ['terrazzo', '#8b867e']], wall: ['paint', '#d9d1bf'], ceil: ['acoustic', '#efede8'], dado: 'tile', dadoCol: ['#dfe5df', '#e6dfd0', '#d3dedf'], trim: '#7a5637', oak: ['#b99a72', '#9d7b56'], chair: 'wood', seat: ['#a07a53', '#8f6a47', '#ab8a63'], frame: '#8e6340', table: 'legs', cloth: '#2f4f6a', menu: ['#f6efdf', '#3a2a1e', '#a98757', '#a5331f'], light: 'panel', ware: 'korean' },
  snack: { floor: [['vinyl', '#8f8d86'], ['porcelain', '#96918a'], ['vinyl', '#878c8a']], wall: ['paint', '#dcd7ca'], ceil: ['acoustic', '#f0efec'], dado: 'tile', dadoCol: ['#b8974a', '#c9c9c2', '#a86a44'], trim: '#7d4326', oak: ['#cfc8b8', '#bdb39f'], chair: 'stool', seat: ['#9c4f2a', '#8a3329', '#36635a'], frame: '#c9ced3', table: 'legs', cloth: '#93352a', menu: ['#fff6da', '#33241a', '#d9822f', '#c9301f'], light: 'panel', ware: 'korean' },
  china: { floor: [['porcelain', '#8a8076'], ['terrazzo', '#938779'], ['porcelain', '#7b736b']], wall: ['paint', '#cfbd9f'], ceil: ['acoustic', '#e9e4da'], dado: 'wood', trim: '#6a2018', oak: ['#5c3a2a', '#4a261c'], chair: 'padded', seat: ['#5e1c19', '#2b2422', '#4a2a22'], frame: '#2a2020', table: 'pedestal', cloth: '#a51f1a', menu: ['#7c1713', '#ffe9b8', '#d3a24a', '#ffd46a'], light: 'lantern', ware: 'korean', lantern: '#b3261c' },
  meat: { floor: [['concrete', '#8d8a85'], ['porcelain', '#8b8781'], ['concrete', '#7f7a74']], wall: ['paint', '#a29b92'], ceil: ['concrete', '#3b3938'], dado: 'corr', trim: '#4a3527', oak: ['#6b4a34', '#54382a'], chair: 'bin', seat: ['#2c2725', '#2c2725', '#2c2725'], frame: ['#bcc2c6', '#8e322c', '#9c8b64'], table: 'grill', cloth: '#7a2a20', menu: ['#1f1b19', '#f6ead2', '#8f7350', '#ff9d4a'], light: 'bare', ware: 'drink', open: 1 },
  chicken: { floor: [['concrete', '#98928a'], ['planks', '#7f5d42'], ['porcelain', '#77716a']], wall: ['brick', '#93654f'], ceil: ['paint', '#45403c'], dado: 'wood', trim: '#3f2c20', oak: ['#86623f', '#6b4a31'], chair: 'wood', seat: ['#7d5232', '#6a4329', '#8b5e3a'], frame: '#4a3020', table: 'pedestal', cloth: '#93352a', menu: ['#201b18', '#fff0d2', '#c98a3a', '#ffb84a'], light: 'cone', ware: 'drink', open: 1 },
  pub: { floor: [['planks', '#6d4c34'], ['concrete', '#7d7872'], ['planks', '#5e4331']], wall: ['panel', '#735440'], ceil: ['paint', '#2e2927'], dado: 'wood', trim: '#2f2119', oak: ['#74523a', '#593b29'], chair: 'padded', seat: ['#472a22', '#2c3532', '#54402e'], frame: '#201f1f', table: 'pedestal', cloth: '#2f3f5a', menu: ['#1b2622', '#f3efe2', '#7f9486', '#ffd46a'], light: 'globe', ware: 'drink', open: 1 },
  burger: { floor: [['porcelain', '#9f9b95'], ['terrazzo', '#a59f96'], ['vinyl', '#a19c93']], wall: ['whitetile', '#eceae2'], ceil: ['paint', '#5a5653'], dado: 'none', trim: '#2f3a3a', oak: ['#a98560', '#8d6a48'], chair: 'padded', seat: ['#84352b', '#35544b', '#a37a3a'], frame: '#242526', table: 'pedestal', cloth: '#a63a2a', menu: ['#1c1d1f', '#ffffff', '#c9a04a', '#ffcf5a'], light: 'track', ware: 'west', booth: 1, open: 1 },
  japan: { floor: [['porcelain', '#8f8a82'], ['planks', '#75604b'], ['concrete', '#9a948b']], wall: ['paint', '#d3c7ae'], ceil: ['panel', '#a88a66'], dado: 'slats', trim: '#8a6038', oak: ['#a3855f', '#8a6c4a'], chair: 'wood', seat: ['#b39168', '#a3815a', '#987450'], frame: '#93714a', table: 'legs', tableFrame: '#a3805a', cloth: '#22365a', menu: ['#efe2c4', '#2d2218', '#a37c48', '#22365a'], light: 'lantern', ware: 'korean', lantern: '#f3e4bf' },
  west: { floor: [['planks', '#86694e'], ['terrazzo', '#aaa399'], ['planks', '#735a45']], wall: ['paint', '#cfc5b3'], ceil: ['paint', '#e6dfd2'], dado: 'paint', dadoCol: ['#5b6f62', '#7a4b3a', '#4b5c70'], trim: '#3d2f26', oak: ['#8f6a4a', '#755038'], chair: 'bistro', seat: ['#8f6845', '#3a2a20', '#69462f'], frame: '#2f231b', table: 'pedestal', cloth: '#5b6f62', menu: ['#23302b', '#f4f1e6', '#a9b8a8', '#f0d9a0'], light: 'woven', ware: 'west' },
};

export function rest({ THREE, name, sk, fit, variant, opt }) {
  const W = 9, D = 10, H = 3.2, low = opt.low, style = styleOf(sk, name), S = { ...LOOK[style] }, v3 = (fit.seed >>> 9) % 3, dark = !!S.open;
  S.dadoCol = S.dadoCol?.[v3]; S.seatCol = S.seat[(fit.seed >>> 12) % 3]; const frame = Array.isArray(S.frame) ? S.frame[(fit.seed >>> 14) % 3] : S.frame, [oak, oak2] = S.oak, trim = S.trim;
  const drink = sk === 'pub' || sk === 'chicken' || sk === 'meat', seatH = drink ? .455 : .47, drums = style === 'meat' && fit.booth;
  const K = createKit(THREE, { W, D, H, low, px: 1536, seed: fit.seed, hour: opt.hour, floor: S.floor[v3], wall: S.wall, ceil: S.ceil, level: dark ? .74 : .95, bounceTint: dark ? '#ffe9cf' : '#fff4e2' });
  const { box, glow, print, tube, rnd } = K, solid = [], seats = [], seatTables = [], cast = [];
  const C = (x, y, w = 1, h = 1) => [x, y, w, h], c = { menu: C(0, 2, 4, 2), name: C(4, 2, 4, 1), tv: C(4, 3, 2, 1), ink: C(6, 3, 2, 1), dish: [0, 1, 2, 3].map(i => C(i, 4)), permit: C(4, 4), cal: C(5, 4), memo: C(6, 4), memo2: C(7, 4), soju: C(0, 5), beer: C(1, 5), cola: C(2, 5), mak: C(3, 5), water: C(0, 6), cider: C(1, 6), screen: C(4, 5), head: C(5, 5, 2, .5), exit: C(5, 5.5, 2, .5), clock: C(7, 5), soup: C(2, 6), grill: C(3, 6), noren: C(4, 6, 2, 1), top: C(6, 6, 2, 1), origin: C(0, 7), self: C(1, 7, 2, .67), kiosk: C(3, 7), lantern: C(4, 7), poster: C(5, 7) };
  const goods = goodsFor(low, S.chair === 'bistro' ? { chair: C(6, 7, 2, 1) } : {}), tint = S.chair === 'bistro' && ['#ffffff', '#6e5a4c', '#c9a98c'][(fit.seed >>> 12) % 3];   // natural, dark and warm brown wood
  K.front({ dw: 1.8, dh: 2.2, sill: style === 'west' || style === 'burger' ? .3 : .55, head: 2.55, frame: { west: '#2d2a27', japan: '#8a6038', bap: '#5b4232' }[style] || '#3a3f44', tag: style === 'japan' || style === 'bap' ? 'wood' : 'metal' });
  const x0 = -W / 2, x1 = W / 2, bz = -D / 2, KZ = bz + 1.7, P0 = -2.6, P1 = .4, D0 = 2.5, D1 = 3.5, wallc = S.wall[1], face = KZ + .06;

  // ---- the wall before the kitchen, with its hatch and doorway
  const part = (a, b, y0, y1) => { K.wall(a, b, y0, y1, face, 0, 'wall', wallc); K.wall(-b, -a, y0, y1, .06 - KZ, PI, 'wall', '#e9ebe8'); K.shadow(a, y0, KZ - .06, b, y1, face); };
  part(x0, P0, 0, H); part(P1, D0, 0, H); part(D1, x1, 0, H); part(D0, D1, 2.1, H); K.wall(P0, P1, 0, 1.02, face, 0, 'wall', wallc); part(P0, P1, 2.03, H); K.shadow(P0, 0, KZ - .06, P1, 1.02, face); solid.push([x0, bz, x1, KZ + .1]);
  box((D0 + D1) / 2, .006, KZ + .42, 1, .012, .6, '#3b3b3b', 'cloth', FLAT); for (const x of [D0, D1]) box(x, 1.05, KZ, .06, 2.1, .16, trim, 'wood', NONE); box((D0 + D1) / 2, 2.12, KZ, 1.06, .06, .16, trim, 'wood', NONE);
  B.kitchen(K, { trim, cloth: S.cloth }, c, { x0: P0, x1: P1, d0: D0, d1: D1, kz: KZ, z: bz });
  cast.push({ x: -2.4, z: bz + 1.02, yaw: PI, m: 'staff', top: '#f4f4f4', y0: 0, role: 'cook' });

  // ---- lower walls
  const dado = (along, at, a, b, y = .95) => {
    const m = (a + b) / 2, l = b - a, X = along === 'x', s = X ? 1 : at < 0 ? 1 : -1, put = (q, yy, ll, hh, t, col, tag, o = NONE) => (X ? box(q, yy, at + t / 2, ll, hh, t, col, tag, o) : box(at + s * t / 2, yy, q, t, hh, ll, col, tag, o));
    if (S.dado === 'none') return put(m, .05, l, .1, .015, '#4a4744', 'plastic', FLAT);
    if (S.dado === 'corr') { const n = Math.round(l / .09); const f = (u, v) => { const q = a + u * l, d = .014 + sin(u * n * PI * 2) * .011; return X ? [q, .1 + v * (y - .1), at + d] : [at + s * d, .1 + v * (y - .1), s > 0 ? a + (1 - u) * l : q]; }; K.sheet(f, n * (low ? 2 : 4), 1, '#a7adb0', 'metal'); }
    else if (S.dado === 'tile') put(m, y / 2 + .03, l, y - .06, .014, S.dadoCol, 'tile');
    else if (S.dado === 'paint') { put(m, y / 2 + .04, l, y - .08, .012, S.dadoCol, ''); for (let i = 0, n = Math.round(l / .85); i < n; i++) { const q = a + (i + .5) * l / n, w = l / n - .16; for (const yy of [.24, y - .1]) put(q, yy, w, .016, .024, S.dadoCol, '', FLAT); for (const e of [-1, 1]) put(q + e * w / 2, y / 2 + .07, .016, y - .34, .024, S.dadoCol, '', FLAT); } }
    else if (S.dado === 'slats') { put(m, y / 2, l, y, .012, oak2, 'wood'); for (let i = 0, n = Math.round(l / (low ? .2 : .13)); i < n; i++) put(a + (i + .5) * l / n, y / 2 + .03, .065, y - .06, .03, oak, 'wood', { ...FLAT, open: X ? 'Z' : at < 0 ? 'X' : 'x' }); }
    else { put(m, y / 2, l, y, .016, oak2, 'wood'); for (let i = 1, n = Math.round(l / .6); i < n; i++) put(a + i * l / n, y / 2 + .03, .01, y - .14, .019, trim, 'wood', FLAT); }
    put(m, y + .012, l, .045, .045, trim, 'wood', { cast: false, bevel: .008 }); put(m, .05, l, .1, .03, trim, 'wood', { cast: false, bevel: .004 });
  };
  dado('z', x0, face, D / 2); dado('z', x1, face, D / 2); dado('x', face, x0, P0 - .08); dado('x', face, P1 + .08, D0 - .06); dado('x', face, D1 + .06, x1);
  if (S.dado !== 'none') { const n = low ? 12 : 22, l = P1 - P0; box((P0 + P1) / 2, .5, face + .01, l, .98, .02, oak2, 'wood', NONE); if (style !== 'snack') for (let i = 0; i < n; i++) box(P0 + (i + .5) * l / n, .53, face + .03, l / n * .62, .9, .024, oak, 'wood', { ...FLAT, open: 'Z' }); } else box((P0 + P1) / 2, .5, face + .01, P1 - P0, .98, .02, S.cloth, 'gloss', NONE);

  // ---- tables. The door-side row moves sideways only: a chair in the way in would catch whoever enters
  const pitch = [2.75, 2.52, 2.86][variant], shift = [0, .46, -.35][variant], T7 = [[-pitch, -1.85], [0, -1.85 + max(0, shift)], [pitch, -1.85], [-pitch, 1], [shift * .45, 1], [pitch, 1], [-2.9, 3.45]];
  const wares = { bap: ['mak'], china: ['beer'], meat: ['soju', 'beer'], chicken: ['beer', 'cola'], pub: ['beer', 'soju'] }[style] || [];
  T7.forEach(([tx, tz], i) => {
    const L = local(K, tx, tz, 0), id = seats.length, bench = !drink && Math.abs(tx) > 1 && (S.booth || fit.booth && (style === 'bap' || style === 'west'));
    const stone = style === 'burger' || style === 'snack';
    B.table(L, drums ? { round: .64, top: '#c9ced1', edge: '#b9bec2', base: 'drum', frame: ['#8e2f27', '#3f5563', '#55585a'][v3] } : { top: S.table === 'grill' ? '#d8cfc6' : '#ffffff', cell: c.top, edge: trim, base: S.table === 'grill' ? 'pedestal' : S.table, frame: S.tableFrame || (stone ? '#b9bec2' : '#2a2a2b') });
    if (style === 'meat') { B.grillTop(L, c, i % 3 !== 2); B.hose(L, drums ? H - .42 : H - .42); if (!drums) B.tableware(L, { kit: 'drink', rnd }); else for (const [a, h, r] of [[.56, .1, .036], [-.56, .09, .036]]) K.lathe(tx + a, .75, tz, [[r * .8, 0], [r, .01], [r, h], [r * .9, h]], '#d3d7da', 'chrome', { seg: 10, cap: false }); }
    else B.tableware(L, { kit: S.ware, rnd });
    // 족발, 보쌈 and 갈비탕 use the bap fit-out, which has only one bottle type.
    if (drink && wares.length && i % 4 !== 3) {
      const first = wares[i % wares.length], second = wares[(i + 1) % wares.length];
      B.drinks(L, drums ? [[first, 0, .26], [wares[0], 0, -.27]] : [[first, .27, 0], [second, -.27, .01]], c);
    }
    solid.push([tx - .7, tz - .45, tx + .7, tz + .45]);
    for (const s of [-1, 1]) {
      if (bench) B.booth(local(K, tx, tz + s * .65, s > 0 ? PI : 0), seatH, { col: S.seatCol, frame: oak2 });
      for (const u of [-.35, .35]) {
        const x = tx + u, z = tz + s * .65, yaw = s > 0 ? PI : 0; seatTables.push(id); seats.push([x, z, yaw, seatH]); if (bench) continue;
        const q = local(K, x, z, yaw); if (S.chair !== 'bistro' || !bentwood(goods, q, seatH, tint)) B.CHAIRS[S.chair](q, seatH, { col: S.seatCol, frame }); q.K.shadow(x - .17, seatH - .06, z - .17, x + .17, seatH - .01, z + .17);
      }
    }
  });

  // ---- lamps and ceiling
  const lampCol = { china: '#ffd9a0', japan: '#ffe2b4' }[style] || '#ffdca8';
  if (S.light === 'panel') { for (const x of [-2.4, 0, 2.4]) for (const z of [-1.9, .9, 3.4]) panelLight(K, x, z, .3, 1.2, '#fffaf0', .75); ceilingBits(K, [[1.2, .9], [-1.2, 3.4]]); if (style !== 'snack') for (const x of [-1.9, -.4]) downlight(K, x, KZ + .5, '#ffe6c4', 2.4); }
  else if (S.light === 'track') { for (const x of [-2.75, 0, 2.75]) track(K, x, -.2, 6.2, 'z', low ? 4 : 6, x > 0 ? -1 : 1, '#fff0d8', 3.4); }
  else if (style !== 'meat') for (const [tx, tz] of T7) {
    if (S.light === 'lantern') { const y = 2.12, r = .17, seg = low ? 11 : 14, prof = []; for (let i = 0, n = low ? 8 : 10; i <= n; i++) { const t = i / n * PI; prof.push([r * (.42 + .58 * sin(t)) * (i % 2 ? 1.02 : .985), i / n * .34]); } K.lathe(tx, y, tz, prof, style === 'china' ? S.lantern : '#f6e6bf', 'lit', { seg, cap: false }); for (const q of [0, .34]) K.lathe(tx, y + q - .01, tz, [[.08, 0], [.085, .01], [.08, .025]], '#241a14', 'plastic', { seg: 12 }); tube([[tx, y + .36, tz], [tx, H, tz]], .004, '#241a14', 'plastic', 4); glow(tx, y - .03, tz, .14, .01, .14, lampCol, 18, { round: true }); if (style === 'china') { for (let i = 0; i < 5; i++) tube([[tx + (i - 2) * .008, y - .02, tz], [tx + (i - 2) * .012, y - .16, tz]], .003, '#d8a53a', 'cloth', 3); } }
    else pendant(K, tx, tz, S.light === 'globe' ? 2.05 : 2.0, S.light, { cone: ['#26282a', '#7c2c22', '#2f4a40'][v3] }[S.light] || '#8a6a3a', lampCol, 5);
  }
  if (style === 'meat') { for (const z of [...new Set(T7.map(t => t[1]))]) { const xs = T7.filter(t => t[1] === z).map(t => t[0]); B.duct(K, 'x', z, z > 3 ? x0 : x0 + .02, xs.length > 1 ? max(...xs) + .3 : xs[0] + .3, H - .26, .13); } B.duct(K, 'z', x0 + .3, KZ + .06, 3.9, H - .27, .19); for (const [x, z] of [[-1.4, -.4], [1.4, -.4], [-1.4, 2.3], [1.4, 2.3], [-3.2, -.4], [3.2, 2.2], [1.6, 4.0], [3.2, -.4]]) { tube([[x, H, z], [x, 2.5, z]], .004, '#1f1f1f', 'plastic', 4); K.lathe(x, 2.42, z, [[.03, .08], [.034, .04], [.15, .0], [.155, -.006]], '#26282a', 'metal', { seg: low ? 12 : 18, cap: false }); K.lathe(x, 2.42, z, [[.15, 0], [.03, .038], [0, .04]].reverse().map(([r, y]) => [r, y]).reverse(), '#efe7d6', 'lit', { seg: 12, cap: false }); glow(x, 2.43, z, .07, .05, .07, '#ffe0ac', 34, { round: true }); } }
  if (dark) { for (const [x, r] of [[1.35, .018], [1.41, .012], [-3.7, .018]]) tube([[x, H - .05, KZ + .06], [x, H - .05, D / 2]], r, '#8b8f92', 'metal', 6); if (style !== 'meat') B.duct(K, 'z', style === 'burger' ? 1.4 : -1.45, KZ + .06, 4.6, H - .24, .17, dark && style === 'pub' ? '#3a3634' : '#a9aeb2'); for (let i = 0; i < 3; i++) downlight(K, -2.2 + i * 1.1, KZ + .45, '#ffdfae', 3); }
  if (style === 'japan' || style === 'bap' && variant === 2) for (const z of [-2.3, -.4, 2.2, 4.1]) box(0, H - .07, z, W, .14, .12, trim, 'wood', NONE);
  cooler(K, .02, 2.55);
  { const [x, z] = [-1.35, -.45]; K.lathe(x, H - .05, z, [[.02, 0], [.05, .02], [.055, .05]], '#f0f0ec', 'plastic', { seg: 10 }); }

  // ---- the back wall: name over the hatch, menu, notices
  const nameY = 2.6; if (['bap', 'noodle', 'japan', 'china'].includes(style)) box((P0 + P1) / 2, nameY, face + .02, 2.7, .46, .04, style === 'china' ? '#7c1713' : oak2, 'wood', NONE); print((P0 + P1) / 2, nameY, face + .043, 2.5, .4, 0, c.name, { lit: true, col: dark ? '#e6e0d6' : '#cfc9bf' }); if (!['bap', 'noodle', 'japan', 'china'].includes(style)) box((P0 + P1) / 2, nameY, face + .02, 2.6, .5, .035, '#1d1c1b', 'metal', NONE);
  const mx = (P1 + D0) / 2; box(mx, 1.86, face + .018, 1.92, 1.0, .036, S.menu[2], 'wood', NONE); print(mx, 1.86, face + .0375, 1.86, .94, 0, c.menu, { lit: style === 'burger' || style === 'snack', col: style === 'burger' || style === 'snack' ? '#dedad2' : '#ffffff' });
  { const L = local(K, 4.02, face, 0); framed(L, 0, 1.72, .34, .44, c.permit, { col: '#8a6a3a' }); clock(L, 0, 2.35, c.clock, .15); extinguisher(local(K, 4.2, face + .22, 0), 0, 0); const M = local(K, -3.55, face, 0); if (style === 'china' || style === 'japan' || style === 'west') framed(M, 0, 1.72, 1.2, .6, c.ink, { col: trim, edge: .035 }); else { framed(M, -.42, 1.72, .5, .5, c.dish[0]); framed(M, .22, 1.72, .5, .5, c.dish[1]); } }

  // ---- left wall: water, dishes on the wall. Right wall: television, fridge
  const LW = local(K, x0, 0, PI / 2), RW = local(K, x1, 0, -PI / 2), left = (z, y, f) => { LW.a = z; f(-z, y); };
  B.waterCorner(local(K, x0 + .02, -.4, PI / 2), c); solid.push([x0, -.88, x0 + .44, .08]);
  // The slim display case leaves a route between its handle and the end chairs.
  { const L = local(K, x1 - .02, -.42, -PI / 2), kinds = { pub: [['beer', 'soju'], ['beer'], ['soju', 'mak'], ['cola', 'cider', 'water']], meat: [['soju', 'beer'], ['soju'], ['beer', 'mak'], ['cola', 'cider', 'water']], chicken: [['beer'], ['cola', 'cider'], ['beer', 'soju'], ['water', 'cola']] }[style] || [['cola', 'cider'], ['water'], ['soju', 'beer', 'mak'], ['cola', 'water', 'cider']]; B.fridge(L, c, kinds, { d: .44, head: c.head, col: dark ? '#2b2d2f' : '#e9ebeb' }); solid.push([x1 - .54, -.87, x1, .03]); }
  const wy = 1.78; if (style === 'west' || style === 'japan') { framed(LW, -1.0 - .1, wy, 1.4, .7, c.ink, { col: trim, edge: .03 }); framed(LW, 1.85, wy, .52, .52, c.dish[2], { col: trim }); framed(LW, -3.1, wy, .52, .52, c.dish[3], { col: trim }); }
  else { for (let i = 0; i < 4; i++) framed(LW, -.62 - i * .66, wy + .1, .56, .56, c.dish[i], { col: style === 'snack' ? '#d9822f' : '#2d2723', lit: style === 'burger', edge: .018 }); print(x0 + .012, 1.62, -2.1, .36, .36, PI / 2, c.memo); print(x0 + .012, 1.72, -1.62, .34, .34, PI / 2, c.memo2); }
  framed(LW, -3.55, wy, .5, .66, c.poster, { col: '#2d2723' });
  tv(RW, .95, 2.3, 1.05, c.tv); for (const [z, cell, h] of [[-1.55, c.poster, .66], [-2.35, c.dish[3], .5], [1.95, c.origin, .52]]) framed(RW, z, 1.72, h * .76, h, cell, { col: cell === c.origin ? '#d9dad6' : '#2d2723', edge: .014 }); if (dark || style === 'snack') B.wallFan(local(K, x0, 2.05, PI / 2), 2.42);
  framed(RW, 3.02, 1.74, .3, .42, c.cal, { col: '#e9e7e0', edge: .008 });

  // ---- the till at the right of the door
  { const L = local(K, 3.6, 3.3, -PI / 2), h = 1.03; L.box(0, h / 2, 0, 1.46, h - .02, .54, oak2, 'wood'); L.box(0, .05, .01, 1.42, .1, .55, '#221f1d', '', NONE); const n = low ? 12 : 20; for (let i = 0; i < n; i++) L.box((i + .5) * 1.46 / n - .73, .56, .28, 1.46 / n * .6, .86, .022, S.dado === 'tile' || style === 'burger' ? trim : oak, 'wood', { ...FLAT, open: 'Z' }); B.board(L, 0, h + .035, .01, 1.56, .04, .66, dark ? '#3b3634' : '#ddd6c9', 'stone', { r: .04 });
    const y = h + .035; A.register(K, 3.62, y, 3.02, -PI / 2, c.screen); L.lathe(.5, y, .12, [[.05, 0], [.085, .035], [.09, .05], [.08, .048], [.04, .012]], '#e9e4d8', 'gloss', { seg: 14, cap: false }); for (let i = 0; i < 9; i++) { const t = i * 2.4; L.lathe(.5 + sin(t) * .045, y + .03 + (i > 5 ? .012 : 0), .12 + cos(t) * .045, [[.004, 0], [.012, .006], [.004, .012]], ['#d8432f', '#f0c23c', '#f6f3ea'][i % 3], 'gloss', { seg: 6 }); }
    L.lathe(.66, y, .1, [[.02, 0], [.022, .06], [.018, .06]], '#4b7a5a', 'gloss', { seg: 9, cap: false }); L.lathe(.35, y, .2, [[.015, 0], [.015, .05]], '#c94a35', 'plastic', { seg: 7 }); cardReader(L, .24, y, .16, 0);
    pot(K, 3.72, y, 3.98, .075, .11, '#e8e3d7', 'gloss'); leafy(K, 3.72, y + .09, 3.98, { n: low ? 8 : 14, len: .22, wide: .038, up: 1.1, droop: .35, stem: .16 });
    solid.push([3.3, 2.55, 3.9, 4.05], [3.9, 2.5, x1, 4.1]); cast.push({ x: 4.15, z: 3.3, yaw: -PI / 2, m: 'staff', top: fit.accent, y0: 0, role: 'staff' });
    for (const yy of [1.42, 1.78]) { box(x1 - .1, yy, 3.75, .2, .025, .8, oak, 'wood', NONE); for (let i = 0; i < 6; i++) { const z = 3.42 + i * .13; yy < 1.6 ? B.bottle(local(K, x1 - .1, z, -PI / 2), 0, yy + .013, 0, ['mak', 'soju', 'cola', 'beer', 'cider', 'soju'][(i + variant) % 6], c) : i % 2 ? K.lathe(x1 - .1, yy + .013, z, [[.04, 0], [.055, .04], [.05, .1], [.02, .13], [.026, .15]], ['#7c4a2c', '#d8cdb8', '#3f5a52'][i % 3], 'gloss', { seg: 10 }) : box(x1 - .1, yy + .06, z, .13, .1, .1, ['#caa36a', '#8a2f26', '#e6e1d4'][i % 3], 'paper', NONE); } } }
  const till = { x: 3.42, y: 1.065, z: 3.5, yaw: -PI / 2 }, counter = [2.75, 3.3];

  // ---- by the door
  // The corner chair needs an aisle on the wall side as well.
  B.standAC(local(K, x0 + .25, D / 2 - .02, PI)); solid.push([x0, D / 2 - .40, x0 + .5, D / 2]); { const L = local(K, 0, D / 2 - .06, PI); L.box(0, 2.74, .1, 1.3, .2, .2, '#eceeed', 'plastic', { bevel: .03 }); L.box(0, 2.635, .1, 1.1, .008, .08, '#6b7074', 'mesh', FLAT); L.box(0, 3.0, .03, .5, .17, .05, '#e6e8e6', 'plastic', NONE); L.print(0, 3.0, .0565, .46, .13, c.exit, { lit: true, col: '#dff5e6' }); }
  umbrellas(local(K, 1.55, D / 2 - .3, PI), 0, 0); solid.push([1.38, D / 2 - .47, 1.72, D / 2]);
  if (style === 'burger') {
    // Face the dining room beside the umbrellas, clear of the walk to the till.
    const x = 2.04, z = D / 2 - .30;
    B.kiosk(local(K, x, z, PI), c.kiosk);
    solid.push([x - .24, z - .24, x + .24, z + .24]);
  }
  else if (style === 'pub' || style === 'chicken' || style === 'meat') { for (let i = 0; i < 3; i++) { const y = .15 + i * .29, x = 4.18, z = 4.6; box(x, y, z, .48, .27, .34, ['#2f7a4c', '#2f7a4c', '#b98a2f'][i], 'plastic', NONE); for (const e of [-.04, .06]) box(x - .245, y + e, z, .012, .03, .2, '#1f2a24', '', FLAT); } solid.push([3.92, 4.4, x1, D / 2]); }
  else { pot(K, 4.12, 0, 4.58, .17, .34, '#d9d2c4', 'gloss'); leafy(K, 4.12, .3, 4.58, { n: low ? 10 : 16, len: .5, wide: .075, up: 1.0, stem: .75, droop: .5 }); solid.push([3.9, 4.36, x1, D / 2]); }
  if (style === 'chicken' || style === 'pub') { // beer tap on the hatch
    const L = local(K, 0, KZ, 0); L.lathe(.05, 1.05, .1, [[.09, 0], [.06, .02], [.045, .05], [.045, .34], [.06, .38], [.03, .42]], '#d9b45a', 'chrome', { seg: 14 }); for (const s of [-1, 1]) { L.tube([[.05 + s * .03, 1.36, .12], [.05 + s * .05, 1.36, .2], [.05 + s * .05, 1.3, .22]], .012, '#d3d7da', 'chrome', 6); L.lathe(.05 + s * .05, 1.38, .19, [[.012, 0], [.02, .08], [.014, .11]], '#1f1f20', 'gloss', { seg: 9 }); } for (let i = 0; i < 5; i++) L.lathe(-.35 - i * .11, 1.05, .15, [[.036, 0], [.042, .012], [.044, .15], [.04, .15], [.036, .02]], '#dbe8ea', 'gloss', { seg: 10, cap: false });
  }

  const items = (opt.board || []).slice(0, 6), names = items.map(q => q[0]), dishes = [0, 1, 2, 3].map(i => names[i % max(1, names.length)] || '');
  const art = (at, r) => {
    const put = (q, f) => at(...q, f); put(c.menu, B.menuArt(items, S.menu, '게임 속 메뉴와 가격은 추정치입니다. 실제 메뉴는 가게 정보에서 확인하세요'));
    put(c.name, (g, w, h) => { const [bg, fg] = { bap: [oak2, '#2a1a10'], noodle: [oak2, '#2a1a10'], japan: [oak2, '#23180f'], china: ['#7c1713', '#ffd77a'] }[style] || ['#1d1c1b', '#fff3dc']; g.fillStyle = bg; g.fillRect(0, 0, w, h); if (style in { bap: 1, noodle: 1, japan: 1 }) for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(50,26,8,${r() * .12})`; g.fillRect(0, r() * h, w, .6 + r() * 1.6); } A.words(g, name, w / 2, h * .53, w * .92, h * .62, fg); });
    put(c.tv, tvArt('오늘의 날씨와 생활', '뉴스')); put(c.ink, B.inkArt(r)); dishes.forEach((n, i) => put(c.dish[i], B.dishArt(B.dishOf(n), r, n))); put(c.permit, B.permitArt); put(c.cal, B.calendarArt);
    put(c.memo, B.memoArt(['추가 반찬', '셀프'], '#fffbe8', '#2b2b2b')); put(c.memo2, B.memoArt(['외부 음식', '반입 금지'], '#f6fbff', '#2b2b2b')); put(c.soju, B.labelArt('소주', '#e9f3e6', '#2f7a4c')); put(c.beer, B.labelArt('맥주', '#f6e6b8', '#7a3a18')); put(c.cola, B.labelArt('콜라', '#b8241c', '#fff')); put(c.mak, B.labelArt('막걸리', '#f7f5e8', '#3d7a52')); put(c.water, B.labelArt('생수', '#e6f3fb', '#3a7fc0')); put(c.cider, B.labelArt('사이다', '#eaf7ea', '#2f9a50'));
    put(c.screen, A.screenArt); put(c.head, A.sign('시원한 음료', '#2f6f9a')); put(c.exit, B.exitArt); put(c.clock, clockArt); put(c.soup, B.soupArt(r)); put(c.grill, B.grillArt(r)); put(c.noren, B.norenArt('주 방', S.cloth, '#f3ead6'));
    put(c.top, style === 'meat' ? B.stoneArt(r, '#5d5752', ['rgba(200,190,180,.35)', 'rgba(20,18,16,.4)', 'rgba(140,130,120,.4)']) : style === 'burger' ? B.stoneArt(r, '#e6e1d6', ['rgba(120,110,100,.3)', 'rgba(255,255,255,.6)', 'rgba(170,140,110,.3)']) : style === 'snack' ? B.topArt(r, '#f0eadd', '#e2d8c4') : B.topArt(r, oak, oak2));
    put(c.origin, B.originArt); put(c.self, A.sign('물은 셀프입니다', '#f4f6f4', '#2a5a86')); put(c.poster, B.dishArt(drink ? 'beer' : B.dishOf(dishes[0]), r, drink ? '시원한 생맥주' : '오늘의 추천')); goods.paint(at);
    put(c.kiosk, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = S.cloth; g.fillRect(0, 0, w, h * .13); A.words(g, '주문하기', w / 2, h * .07, w * .6, h * .07, '#fff'); for (let i = 0; i < 9; i++) { const x = w * (.05 + (i % 3) * .31), y = h * (.17 + floor(i / 3) * .23); g.fillStyle = '#f3efe6'; g.fillRect(x, y, w * .28, h * .2); g.fillStyle = ['#c9822f', '#d9a53a', '#8a3a22'][i % 3]; g.beginPath(); g.ellipse(x + w * .14, y + h * .075, w * .08, h * .05, 0, 0, 7); g.fill(); g.fillStyle = '#6a655c'; g.fillRect(x + w * .05, y + h * .15, w * .18, 3); } g.fillStyle = S.cloth; g.fillRect(w * .05, h * .88, w * .9, h * .09); });
  };
  return { kit: K, W, D, H, c1: fit.accent, solid, seats, seatTables, spots: [], counter, cast, till, art };
}

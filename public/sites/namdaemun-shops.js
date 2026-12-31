// The shops of Namdaemun Market filled with goods: the sheets of public/markets/sheets (our own 3D models) with their relief.
//   Under the roof a shop is open to the street and full from the floor to the canopy: a sloping tray in front, two rows on the back wall, goods on
//   both side walls, pieces that hang at the front, a printed sign under the canopy. Outside a table with a tray and a wall of goods behind it.
//   Seen on Kakao road view of June 2026 and the city's pictures of 2026 (looked at only). Which goods lie where is an estimate.
import { BOARDS, PRINTS } from './namdaemun-words.js';
/** goods of a kind: wall, tray, side walls, hanging pieces, colour of the shop's back and of the front of its table */
const SET = {
  heap: [['sleeves', 'dresses'], ['heapT', 'heapT'], 'sleeves', 'pPrints', 0xe9e7e0, 0x8a4038], rack: [['coats', 'dresses'], null, 'sleeves', 'pClothes', 0xefeee9, 0xd8d5cc],
  hats: [['hats', 'tees2'], ['hatsT', 'hatsT'], 'tees2', null, 0xe4e6e4, 0x5b2f22], socks: [['scarves', 'kids'], ['socksT', 'socksT'], 'scarves2', null, 0xf0eee8, 0x46698c],
  bags: [['bags', 'packs'], ['bagsT', 'bagsT'], 'totes', 'pBags', 0x2c2d30, 0x3a3a3c], kids: [['kids', 'tees'], ['scarfT', 'heapT'], 'tees', 'pPrints', 0xf4e6e6, 0xe3b7c0],
  ginseng: [['gifts', 'sweets'], ['sweetsT', 'sweetsT'], 'sweets', null, 0x6e2a22, 0x7d1d20], gim: [['sweets', 'gifts'], ['sweetsT', 'sweetsT'], 'gifts', null, 0xe8e2d2, 0x2f5b3c],
  kitchen: [['kitchen', 'ladles'], ['kitchen', 'kitchen'], 'kitchen', null, 0xe6e8e8, 0x6c7075], glasses: [['glasses', 'glasses'], ['glassesT', 'glassesT'], 'glasses', null, 0xf4f5f4, 0xdfe5e8],
  dolls: [['souvenir', 'keys'], ['sweetsT', 'scarfT'], 'souvenir', 'pPrints', 0xeae3d4, 0x9a3036], camera: [['cameras', 'cameras'], ['glassesT', 'glassesT'], 'cameras', null, 0x2a2622, 0x2a2622],
  scarf: [['scarves', 'scarves2'], ['scarfT', 'scarfT'], 'scarves2', 'pPrints', 0xf1efe9, 0xb8aa92], shoes: [['sneaks2', 'sneaks'], ['sneaksT', 'sneaksT'], 'sneaks2', null, 0xecebe6, 0x54463c],
  toys: [['toys', 'toys'], ['toysT', 'toysT'], 'toys', null, 0xf6eef2, 0xd99bb4],
};
/** cells of the sheets that this market does not show */
export const USED = [...new Set(Object.values(SET).flatMap(q => [...q[0], ...(q[1] || []), q[2], q[3]]).filter(Boolean)), 'rail'];
const SPREAD = { pClothes: 1.44, pPrints: 1.44, pBags: 1.12 }, CLOTH = [0xf1efe8, 0xd9c3a5, 0xb3bfae, 0xd8a7a0, 0x9fb3c8, 0xffffff, 0xc9b9d2, 0xe6d9a8];

export function shops({ THREE, s, C, goods, letters }) {
  const lamp = new THREE.SphereGeometry(.075, 7, 5), WHITE = 0xe9e9e4;
  // wall of goods: r to the right, h up, v out. turn: 0 the back wall, 1 and -1 side walls
  const back = (F, u, h, v) => (a, b, up) => F.P(u + a, h + b, v + up);
  const side = (F, e, u, h, v) => (a, b, up) => F.P(u - e * up, h + b, v + e * a);
  const pane = (F, u0, u1, h0, h1, v, o) => s.quad(F.P(u0, h0, v), F.P(u1, h0, v), F.P(u1, h1, v), F.P(u0, h1, v), o);
  function print(F, kind, no, h, v, wide) {
    const list = PRINTS[kind]; if (!list) return; const [big, small, ground, ink, ink2, face] = list[(no >> 1) % list.length], w = Math.min(wide, Math.max(1.5, big.length * .27 + .5)), u = (no % 3 - 1) * (wide - w) / 2, r = [F.c, -F.q], n = [F.q, F.c], t = .46;
    s.box(F.X(u, v), F.y + h, F.Z(u, v), w, t, .05, { yaw: F.yaw, color: ground, cell: C.sign, skip: 'n' }); if (!letters) return;
    letters.word(big, F.P(u, h + .28, v + .03), r, n, { size: .235, wide: w - .2, face, ink, em: .75, age: .1 }); letters.word(small, F.P(u, h + .085, v + .03), r, n, { size: .095, wide: w - .3, face: 'black', ink: ink2, em: .75, age: .1 });
  }
  /** a clear single piece sheet hung up: one row of three things, in a colour */
  const hang = (F, name, u, h, v, w, no, part) => goods.stand(s, C, name, back(F, u, h, v), { w: w || SPREAD[name], h: (w || SPREAD[name]) * .75 * (part ? 1 : 1), nx: 6, ny: 4, color: name === 'pClothes' ? CLOTH[no % 8] : 0xffffff });
  const tray = (F, kind, h, v, w, d, tilt, no) => SET[kind][1].forEach((q, i) => goods.lay(s, C, q, (a, b, c) => F.P((i - .5) * w + a, h + b, v + c), { w, d, tilt, nx: 8, ny: 6, flip: (no + i) % 2 === 1 }));
  return {
    has: k => !!SET[k],
    /** a shop under the roof. d: depth to the wall, inside the frame of its stall */
    shop(F, kind, d, no) {
      const q = SET[kind] || [0, 0, 0, 0, 0xc9a877], W = 1.56, B = -d / 2 - .06, dark = q[4], top = 3.2;
      pane(F, -W, W, .02, top, B, { color: dark, cell: C.pale }); for (const e of [-1, 1]) { const u = e * (W + .015), a = F.P(u, .02, B), b = F.P(u, .02, d / 2 + .12), c = F.P(u, top, d / 2 + .12), f = F.P(u, top, B); s.quad(...(e > 0 ? [b, a, f, c] : [a, b, c, f]), { color: kind === 'bags' || kind === 'camera' ? 0x3a3a3c : WHITE, cell: C.pale }); pane(F, u - .03, u + .03, .02, top, d / 2 + .13, { color: 0xc9cbc8 }); }
      const printed = no % 4 !== 3; if (kind === 'snack') { print(F, kind, no, 2.4, d / 2 - .1, 2.9); for (const u of [-.8, 0, .8]) s.add(lamp, F.P(u, 2.1, .1), { cell: C.bulb }); return; }
      // back wall: a full row and, over it, what fits below the sign
      q[0].forEach((n, i) => { const u = (i - .5) * 1.52; goods.stand(s, C, n, back(F, u, .74, B + .02), { w: 1.52, h: 1.02, nx: 6, ny: 4, flip: no & 1 }); const o = q[0][1 - i], h = printed ? .62 : .92; goods.stand(s, C, o, back(F, u, 1.76, B + .02), { w: 1.52, h, nx: 6, ny: printed ? 3 : 4, part: [0, printed ? .35 : 0, 1, 1], flip: i }); });
      if (printed) print(F, kind, no, 2.5, B + .3, 2.95);
      for (const e of [-1, 1]) for (const h of [.72, 1.7]) goods.stand(s, C, q[2], side(F, e, e * W, h, .06), { w: d + .1, h: .96, part: e > 0 ? [0, 0, .78, 1] : [.22, 0, 1, 1], nx: 4, ny: 4 });
      if (!q[1]) { for (const e of [-1, 1]) goods.stand(s, C, 'rail', back(F, e * .77, .22, d / 2 - .22), { w: 1.5, h: 1.14, nx: 8, ny: 3, flip: e > 0 }); for (const u of [-1.5, 0, 1.5]) pane(F, u - .015, u + .015, .02, 1.36, d / 2 - .2, { color: 0xb9bcbd }); }
      else {
        const h = kind === 'heap' ? .55 : .5, v = d / 2 + .3, w = 1.54; pane(F, -W, W, .03, h - .02, v - .02, { color: q[5], cell: no % 3 ? C.cloth : C.wood }); pane(F, -W, W, h - .04, h + .03, v, { color: 0xe4e2da }); tray(F, kind, h, v, w, .98, .44, no);
        for (const e of [-1, 1]) { const a = F.P(e * W, .03, v), b = F.P(e * W, .03, B), c = F.P(e * W, h + .42, B + .3), f = F.P(e * W, h, v); s.quad(...(e > 0 ? [a, b, c, f] : [b, a, f, c]), { color: q[5] }); }
      }
      if (q[3]) hang(F, q[3], (no & 1 ? 1 : -1) * .82, kind === 'rack' ? 1.45 : 1.62, d / 2 + .08, q[3] === 'pBags' ? 1.3 : 1.4, no);
      for (const u of [-1, 0, 1]) { const x = u + (no % 5) * .05; s.add(lamp, F.P(x, 2.8, d / 2 - .02), { cell: C.bulb }); pane(F, x - .006, x + .006, 2.86, top, d / 2 - .02, { color: 0x3a3a3a }); }
    },
    /** goods of a table outside: w 2.6 */
    table(F, kind, d, no, centre, h) {
      const q = SET[kind], v = d / 2 + .03;
      if (!q[1]) { for (const [e, y] of [[-1, .12], [1, -.2]]) goods.stand(s, C, 'rail', back(F, e * .65, .72, y), { w: 1.3, h: 1.26, nx: 8, ny: 3, flip: e > 0 }); goods.stand(s, C, q[2], (a, b, up) => F.P(-a, .72 + b, -.3 - up), { w: 2.5, h: 1.2, nx: 8, ny: 3 }); return; }
      tray(F, kind, h, v, 1.29, centre ? .98 : .9, centre ? .2 : .32, no);
      if (!centre) { q[0].forEach((n, i) => goods.stand(s, C, n, back(F, (i - .5) * 1.28, h + .28, -d / 2 + .02), { nx: 6, ny: 4, flip: no & 1 })); for (const n of [q[2]]) goods.stand(s, C, n, back(F, 0, h + 1.24, -d / 2 + .01), { w: 2.56, h: .42, nx: 6, ny: 2, part: [0, .5, 1, 1] }); }
      else { if (q[3]) for (const e of [-1, 1]) hang(F, q[3], e * .62, 1.08, -.42, 1.24, no + e + 1); goods.lay(s, C, q[1][0], (a, b, c) => F.P(-a, h + .02 + b, -v - c), { w: 2.5, d: .45, tilt: .1, part: [0, .5, 1, 1], nx: 8, ny: 3 }); }
    },
    word: (kind, no) => { const l = BOARDS[kind] || BOARDS.bags; return l[no % l.length]; },
    close() { lamp.dispose(); },
  };
}

// The signs of Garak Market (가락시장) as they really hang there, read one by one from road view of June 2026 (looked at, no picture kept): the boards of the wholesalers on
//   the south lane and what lies about under them. Names, numbers, colours, places: ../structs/garak-row.js. The plates themselves stand in the wall of the tile
//   (../structs/garak-halls.js); here are the words, marks, outdoor units, hoses and sheets of canvas for those who come near.
import { ROW, HOUSES, BOARDS, AWNINGS, SHEETS, LANES, hemOf, LOOKS } from '../structs/garak-row.js';
import { ART, GATES, ROOFTOP, FLOORS, PLATES, COMPANY, MALL } from '../structs/garak-fascia.js';
import { HALL, ROWS } from '../structs/garak-plan.js';
const { sin, cos, PI, min, max, floor, abs, round, exp, sqrt } = Math, rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const HOUSE = { S: '서울청과', Y: '서울청과', N: '농협', J: '중앙청과', D: '동화청과', B: '동화청과', G: '한국청과', L: '한국청과' };
/** every letter the signs need: kit.text() sets a word from single letters when the sheet does not hold it whole */
export const LETTERS = words => [...new Set(words.join('').replace(/\s/g, ''))].map(c => ['\u0001' + c, 9]);
export const ROW_WORDS = [...BOARDS.flatMap(b => [b[1], b[2]]), ...AWNINGS.flatMap(a => a.slice(4).map(w => w[1])), ...Object.values(HOUSE), 'TEL.0123456789-중도매인', 'Toilets', '구내식당', '닭도리탕,삼계탕', '마늘.양파.우엉.나물류', '신들리', '콩나물, 숙주, 고사리, 도라지, 버섯, 두부', '정석농산', '버섯', '고추', '식자재'];

/** a round plate standing in the plane z = const, facing +z */
const round_ = (K, x, y, z, r, col, n = 20) => K.sheet(n, 1, (u, v) => [x + cos(u * 2 * PI) * r * (1 - v), y + sin(u * 2 * PI) * r * (1 - v), z], col);
const flat = (K, x0, x1, y0, y1, z, col, more) => K.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col, more);

/** a board of the wholesalers, 2.44 by .5 m, its middle at 0, y */
function board(K, ink, y, [s, name, no, look]) {
  const [, tone, left, tab, fig] = LOOKS[look], h = .25, w = 1.22, z = .115, q = rnd(s, 7), old = look === 'L' ? .3 : look === 'D' ? .2 : .12; K.paint({ d: .25 });
  for (const e of [-1, 1]) { K.quad([[-w, y + e * h - .012, z], [w, y + e * h - .012, z], [w, y + e * h + .012, z], [-w, y + e * h + .012, z]], 0xc9cccb); flat(K, e * w - .012, e * w + .012, y - h, y + h, z, 0xc9cccb); }
  if (look !== 'S' && look !== 'Y') flat(K, -w + .02, -w + .44, y - h + .015, y + h - .015, z, left);
  // the mark of the wholesale company as a plain shape, its name under it
  const mx = -w + .24, my = y + .05; if (look === 'S' || look === 'Y') K.tube(Array.from({ length: 11 }, (_, i) => { const a = .25 + i * .5; return [mx + .03 + cos(a) * .17, my + sin(a) * .1, z + .004]; }), .007, 0x70736a, 3);
  else if (look === 'N') { round_(K, mx, my + .01, z + .003, .1, 0xe9b233); round_(K, mx, my, z + .005, .045, 0x8fc03a); }
  else if (look === 'J') { flat(K, mx - .11, mx + .11, my - .1, my + .12, z + .003, 0x9a9da2); for (const a of [.4, 1.7, 2.9]) K.tube([[mx, my, z + .006], [mx + cos(a) * .08, my + sin(a) * .08, z + .006]], .012, 0xe2e4e8, 3); }
  else if (look === 'D' || look === 'B') { K.quad([[mx - .13, my + .1, z + .003], [mx - .13, my - .01, z + .003], [mx + .13, my - .06, z + .003], [mx + .13, my + .1, z + .003]], look === 'B' ? 0xc4552c : 0xb98a62); K.quad([[mx - .13, my - .01, z + .004], [mx - .13, my - .09, z + .004], [mx + .13, my - .09, z + .004], [mx + .13, my - .01, z + .004]], look === 'B' ? 0x3d8a4a : 0x9a7a58); }
  else { round_(K, mx, my + .02, z + .003, .115, look === 'L' ? 0xd9dcc0 : 0xc3d3cf); for (const e of [-.05, .05]) K.tube([[mx - .1, my + .02 + e, z + .006], [mx + .1, my + .02 + e, z + .006]], .004, 0x7f9f97, 3); }
  K.text(ink, HOUSE[look], mx, y - .165, z + .006, .1, look === 'N' ? 0xf4f6ea : look === 'S' || look === 'Y' ? 0x6a6d64 : look === 'G' || look === 'L' ? 0xe8efe2 : 0x5a5650, { wide: .34 });
  // the number: a slanting red corner, a yellow disc or plain figures
  const nx = w - .22; if (look === 'S' || look === 'Y') { K.paint({ d: .1 }).quad([[w - .33, y - h + .015, z + .002], [w - .015, y - h + .015, z + .002], [w - .015, y + h - .015, z + .002], [w - .47, y + h - .015, z + .002]], tab); K.text(ink, no, w - .2, y + .1, z + .005, .27, fig, { wide: .36 }); for (const e of [-.06, -.14]) flat(K, w - .3 + (e < -.1 ? .02 : 0), w - .08, y + e - .02, y + e + .02, z + .005, 0xf0b9c6); }
  else if (look === 'D' || look === 'B') K.text(ink, no, nx, y - .02, z + .004, .29, fig, { wide: .36 });
  else { if (look !== 'J') flat(K, w - .44, w - .02, y - h + .015, y + h - .015, z, tab); round_(K, nx, y + .03, z + .003, .15, look === 'J' ? 0xe9eaee : no ? 0xf0cf3a : 0xe6c64e); if (look === 'J') K.tube(Array.from({ length: 19 }, (_, i) => [nx + cos(i * PI / 9) * .15, y + .03 + sin(i * PI / 9) * .15, z + .005]), .008, 0x555b70, 3); if (no) K.text(ink, no, nx, y + .025, z + .008, .2, fig, { wide: .26 }); K.text(ink, '중도매인', nx, y - .185, z + .006, .075, look === 'J' ? 0x4a4f62 : 0xeff3e4, { wide: .3 }); }
  K.text(ink, name, -.03, y + .055, z + .006, look === 'S' ? .37 : .36, tone, { wide: 1.34 }); K.text(ink, `TEL.000-${String(4000 + round(abs(s) * 31) % 900)}`, -.03, y - .165, z + .006, .1, tone, { wide: 1 });
  if (q < .5) K.paint({ a: old, d: .4 }).quad([[-w, y - h, z + .012], [w, y - h, z + .012], [w, y - h + .14 + q * .2, z + .012], [-w, y - h + .1, z + .012]], 0x4d4a42); K.paint();
}

/** an outdoor unit w wide standing at x, y, z, its fan to +z */
export function unit(K, x, y, z, w, h, q, twin = false) {
  const C = [0xdcddd6, 0xd2d3c9, 0xc6c4b6, 0xe6e6e1][floor(q * 4)]; K.paint({ d: .55 }).block(C, x, y, z, w, h, .34, .015); const f = twin ? [.27, .73] : [.5];
  for (const k of f) { const r = min(h / f.length, w) * .4, cx = x - w * .12, cy = y + h * k; if (q > .72) flat(K, cx - r, cx + r * 1.2, cy - r, cy + r, z + .175, 0x23282a); else { round_(K, cx, cy, z + .174, r, 0x24292b, 16); round_(K, cx, cy, z + .178, r * .28, 0xb9bdba, 8); for (let i = 0; i < 3; i++) K.tube([[cx - r, cy + (i - 1) * r * .55, z + .182], [cx + r, cy + (i - 1) * r * .55, z + .182]], .004, 0x8b9190, 3); } }
  for (const e of [-1, 1]) K.block(0x6d7270, x + e * w * .32, y - .06, z, .06, .06, .3, .005);
}

/** the south lane: words on the boards and hems, sheets over the gaps, units on the roof and over the lean-to, hoses, curtains */
export function* southRow(K, ink) {
  const R = ROW, Y = R.top + .03;
  for (const [i, b] of BOARDS.entries()) { K.place('b' + i, b[0], R.edge, 80).at(b[0], R.edge, PI); board(K, ink, Y, b);
    const q = rnd(i, 31); // hoses and cables from the roof down the wall
    if (q < .75) { const x = (q < .4 ? 1 : -1) * 1.36, c = q < .5 ? 0xd6d5cc : 0x26292a; K.paint({ d: .4 }).tube([[x + .1, Y + .55, -.3], [x + .04, Y + .42, .06], [x, Y - .3, .1], [x - .08, Y - .8, -.5], [x + .1, Y - 1.35, -1]], .032, c, 5); if (q < .3) K.tube([[x + .14, Y + .5, -.2], [x + .16, Y - .1, .08], [x + .02, Y - .7, -.3]], .018, 0x1e2122, 4); }
    if (i % 10 === 9) yield; }
  for (const [h, [a, b]] of HOUSES.entries()) for (let s = a + 1.2, i = 0; s < b - 1; i++) { const q = rnd(i, h + 41), p = rnd(i, h + 47), w = q < .7 ? .82 : .62; K.place(`ac${h}-${i}`, s, R.edge, 62).at(s, R.edge, PI);
    if (p < .16) unit(K, 0, Y + .06, -.95, .92, 1.36, q * .7, true); else if (p < .92) unit(K, 0, Y + .06, -.75, w, .62, q);
    if (rnd(i, h + 53) < .62) unit(K, .5, ROW.top - 1.14, -.42, .74, .52, rnd(i, h + 59)); if (rnd(i, h + 61) < .09) { K.paint({ d: .3 }).tube([[.9, Y, -.6], [.9, Y + .7, -.6]], .02, 0xb7bcbb, 5).sheet(12, 3, (u, v) => { const r = v * .36; return [.9 + cos(u * 2 * PI) * r, Y + .8 + sin(u * 2 * PI) * r, -.4 - r * r * .9]; }, 0xd4d6d2, { back: true }); }
    s += 1.15 + rnd(i, h + 67) * 1.7; if (i % 14 === 13) yield; }
  for (const [i, [s1, s0, col, ribbed, ...words]] of AWNINGS.entries()) { const m = (s0 + s1) / 2; for (const [j, [s, word]] of words.entries()) { K.place(`hem${i}-${j}`, s, R.front, 70).at(s, R.front, PI).paint({ d: .3 }); K.text(ink, word, 0, hemOf(ribbed) + .12, .02, .19, 0xf1f2ee, { wide: 2.6 }); }
    // clear sheets and curtains tied back at the ends, posts of steel tube
    K.place('cur' + i, m, R.front, 60).at(m, R.front, PI); const W = s1 - s0; for (const e of [-1, 1]) { const q = rnd(i, e + 71); if (q > .62) continue; const c = [0x8f8f84, 0x9c9486, 0x707b72, 0xb3b6b0][floor(q * 6.4)]; K.paint({ d: .5 }).sheet(14, 5, (u, v) => { const p = 1 - .5 * exp(-(((v - .45) / .2) ** 2)), x = e * (W / 2 - .12) - e * u * .75 * p; return [x, .06 + v * (hemOf(ribbed) + .1), -.34 + .07 * sin(u * 26 + i) * (1.1 - v * .6)]; }, c, { back: true, tint: u => .8 + .3 * abs(sin(u * 13 + i)) }); } }
  yield;
  for (const [i, [s, w, col]] of SHEETS.entries()) { const low = AWNINGS.some(a => a[3] && s > a[1] - .8 && s < a[0] + .8), e = hemOf(low) + .2, T = low ? 3.4 : 3.74, D = low ? R.eave + .35 - R.front : R.eave + 1.3 - R.front; const q = rnd(i, 83), lean = (q - .5) * .7; K.place('sh' + i, s, R.front, 75).at(s, R.front, PI).paint({ d: .4 });
    K.sheet(12, 8, (u, v) => { const sag = 1 - v, x = (u - .5) * w * (.72 + .5 * sag) + lean * sag, f = .05 * sin(u * 15 + i) * (.5 + sag) + .03 * sin(u * 31 + v * 9); return [x, e + v * (T - e) + f + .06 * sin(v * PI), .12 - v * D - .02 + (v < .15 ? .06 : 0)]; }, col, { back: true, tint: (u, v) => .8 + .24 * abs(sin(u * 8 + i + v * 2)) + .1 * v });
    K.sheet(12, 2, (u, v) => { const x = (u - .5) * w * 1.22 + lean, d = .22 + .16 * abs(sin(u * 5 + i)); return [x, e + .04 - v * d, .13 + .03 * sin(u * 19)]; }, col, { back: true, flip: true, tint: () => .74 }); if (i % 12 === 11) yield; }
  // plates with the number of the lane, street lamps on the edge of the roof
  for (const [i, [s, no]] of LANES.entries()) { K.place('lane' + i, s, R.edge, 80).at(s, R.edge, PI).paint({ d: .25 }); for (const e of [-1, 1]) K.tube([[e * .1, Y - .1, .06], [e * .1, Y + .4, .06]], .025, 0xd9dbd8, 5); for (const e of [-1, 1]) K.on(e * .16, Y + .34, .12, e * .75, k => { flat(k, -.21, .21, .19, .62, 0, 0xf0ead2, { back: true }); flat(k, -.21, .21, 0, .19, 0, 0xc63a3a, { back: true }); k.text(ink, String(no), 0, .4, .006, .46, 0x4c5a48, { wide: .38 }); }); }
  for (let s = -196, i = 0; s < 204; s += 14.6 + rnd(i++, 91) * 3) { if (!HOUSES.some(h => s > h[0] + 1 && s < h[1] - 1)) continue; K.place('arm' + i, s, R.edge, 85).at(s, R.edge, PI).paint({ d: .3 }).tube([[0, Y, -.7], [0, Y + 1.7, -.7], [0, Y + 2.05, -.4], [0, Y + 2.15, .4], [0, Y + 2.05, .75]], .032, 0xb9bebc, 5).tube([[0, Y + 2.1, .7], [0, Y + 1.98, .95]], [.07, .17], 0x9fa6a4, 9, true); }
  K.place('stairs', 14.1, R.edge, 95).at(14.1, R.edge, PI).paint({ d: .5 }).block(0xd6d6c8, 0, Y, -2.4, 2.3, 2.1, 2.2, .02).block(0xb9baae, 0, Y + 2.1, -2.4, 2.5, .1, 2.4, .01);
  // single things: the toilets sign, the canteen's red board, the pink board and the orange one on their awnings
  const one = (id, s, y, w, h, col, f) => { K.place(id, s, R.edge, 80).at(s, R.edge, PI).paint({ d: .2 }).block(0xb9bcb9, 0, y, .1, w, h, .06, .01); flat(K, -w / 2 + .02, w / 2 - .02, y + .02, y + h - .02, .135, col); f(K); };
  for (const [i, s] of [-16.7, 12.7].entries()) one('wc' + i, s, 5.36, 1.36, .5, 0xf0e2c8, k => { k.text(ink, 'Toilets', 0, 5.64, .14, .26, 0x3b3f42, { wide: .8 }); for (const [e, c] of [[-1, 0xc23a34], [1, 0x2c4f8c]]) { round_(k, e * .52, 5.76, .14, .045, c, 10); k.quad([[e * .52 - .06, 5.45, .14], [e * .52 + .06, 5.45, .14], [e * .52 + .06, 5.7, .14], [e * .52 - .06, 5.7, .14]], c); } });
  one('canteen', -13.2, 4.86, 3.9, .82, 0xc9262c, k => { k.text(ink, '구내식당', -.6, 5.28, .14, .66, 0xf6f2e8, { wide: 2.5 }); k.text(ink, '닭도리탕,삼계탕', 1.28, 5.13, .14, .24, 0x1c1a1a, { wide: 1.2 }); });
  const low = (id, s, y, w, h, col, words) => { K.place(id, s, R.front, 70).at(s, R.front - .08, PI).paint({ d: .2 }).block(col, 0, y, 0, w, h, .03, .005); for (const [word, x, dy, th, c, wide] of words) K.text(ink, word, x, y + dy, .02, th, c, { wide }); };
  low('pink', 52.9, 2.2, 2.5, .36, 0xb8317c, [['마늘.양파.우엉.나물류', -.62, .18, .16, 0xf6e9f0, 1.1], ['신들리', .52, .18, .34, 0xffffff, 1]]); low('orange', -157.6, 1.98, 1.8, .36, 0xc98a3a, [['(주)미야상사', -.48, .24, .17, 0x3c2413, .8], ['콩나물, 숙주, 고사리, 도라지, 버섯, 두부', .1, .1, .12, 0x3c2413, 1.6]]);
  low('notice', 21.5, 1.72, .82, .52, 0xe8d62f, [['(주)정석농산', 0, .4, .15, 0x2a2a22, .7], ['식자재', 0, .15, .15, 0x2a2a22, .7]]); low('greens', -19.2, .2, .5, .95, 0xeef0ea, [['버섯', 0, .72, .24, 0x2f7a3a, .4], ['고추', 0, .46, .24, 0xb82c2c, .4], ['식자재', 0, .2, .2, 0x2f7a3a, .44]]);
  K.paint();
}

// ---- the big hall and the sheds: drawings on the painted edge, plates, boards of the auction floors, names on the roof
export const HALL_WORDS = [...ROOFTOP.map(r => r[4]), ...FLOORS.map(f => f[3]), '감자.고구마 경매장', '서울청과', '농협', '중앙청과', '동화청과', '한국청과', '0123456789-'];
const ring = (K, x, y, r, w, z, c, a = 0, b = 2 * PI, sq = 1) => K.sheet(max(6, round((b - a) * 4)), 1, (u, v) => { const t = a + (b - a) * u, q = r - w * v; return [x + cos(t) * q, y + sin(t) * q * sq, z]; }, c);
/** a flat line w wide through points [x, y] */
const line = (K, P, w, z, c) => K.sheet(P.length - 1, 1, (u, v) => { const i = min(P.length - 2, floor(u * (P.length - 1))), f = u * (P.length - 1) - i, a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = (v - .5) * w; return [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / l * s, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / l * s, z]; }, c);
const arc = (x, y, r, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => [x + cos(a + (b - a) * i / n) * r, y + sin(a + (b - a) * i / n) * r]);
/** vegetables and fruit as plain line drawings about 2 m high round 0, y */
const MOTIF = {
  ring: (K, y, z, c) => ring(K, 0, y, .72, .14, z, c),
  orange: (K, y, z, c) => { ring(K, 0, y, .95, .15, z, c); for (let i = 0; i < 9; i++) ring(K, .5 * cos(i * 2.4) * (i % 3) / 2, y + .5 * sin(i * 2.4) * (i % 3) / 2, .04, .04, z, c); line(K, [[0, y + .8], [.05, y + 1.1]], .1, z, c); },
  rings: (K, y, z, c) => { for (const [x, d] of [[-.5, .42], [.35, .5], [-.1, -.3], [.66, -.42], [-.75, -.62]]) ring(K, x, y + d, .42, .15, z, c); },
  apple: (K, y, z, c) => { ring(K, -.12, y - .3, .68, .16, z, c, PI * .62, PI * 2.36); line(K, [[-.12, y + .1], [-.06, y + .62]], .12, z, c); ring(K, .3, y + .68, .4, .13, z, c, PI, PI * 1.9); },
  drop: (K, y, z, c) => { for (const [x, d] of [[-.6, .3], [.6, .3], [0, -.42]]) { line(K, [...arc(x, y + d - .18, .42, PI * .86, PI * 2.14, 12), [x, y + d + .62], arc(x, y + d - .18, .42, PI * .86, PI, 1)[0]], .13, z, c); } },
  pepper: (K, y, z, c) => { for (const x of [-.55, 0, .55]) ring(K, x, y - .1, .36, .13, z, c, PI, 2 * PI, 1.9); line(K, [[-.85, y - .1], [-.8, y + .35], [-.4, y + .5], [0, y + .36], [.4, y + .5], [.8, y + .35], [.85, y - .1]], .14, z, c); line(K, [[0, y + .36], [.08, y + .85]], .16, z, c); },
  worm: (K, y, z, c) => { for (const [x, a] of [[-.55, 1], [.45, 1]]) { const P = [...arc(x + .32, y + .42, .26, PI * -.2, PI * .8), ...arc(x - .32, y - .42, .26, PI * .8, PI * 1.8)]; line(K, [...P, P[0]], .14, z, c); line(K, [[x - .18, y - .22], [x + .16, y + .24]], .07, z, c); } },
  lotus: (K, y, z, c) => { ring(K, 0, y, .95, .14, z, c); for (let i = 0; i < 4; i++) ring(K, .46 * cos(i * PI / 2 + PI / 4), y + .46 * sin(i * PI / 2 + PI / 4), .27, .1, z, c); ring(K, 0, y, .15, .08, z, c); },
  melon: (K, y, z, c) => { ring(K, 0, y, .92, .13, z, c); for (const x of [-.45, 0, .45]) line(K, Array.from({ length: 11 }, (_, i) => { const h = sqrt(max(0, .7 - x * x)); return [x + .08 * sin(i * 1.5), y - h + 2 * h * i / 10]; }), .09, z, c); },
  leaf: (K, y, z, c) => { for (const [x, d, a] of [[-.45, -.25, .7], [.5, .35, .9]]) { const C = cos(a), S = sin(a), T = (u, v) => [x + u * C - v * S, y + d + u * S + v * C], P = Array.from({ length: 17 }, (_, i) => { const t = i / 8 * PI; return T(cos(t) * .8, sin(t) * .36 * abs(sin(t))); }); line(K, P, .11, z, c); line(K, [T(-.7, 0), T(.7, 0)], .08, z, c); for (const u of [-.3, 0, .3]) line(K, [T(u, 0), T(u + .18, .2)], .06, z, c); } },
  citrus: (K, y, z, c) => { for (const [x, d, r] of [[-.45, .35, .62], [.5, -.3, .68]]) { ring(K, x, y + d, r, .09, z, c); for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.quad([[x + cos(a - .24) * r * .7, y + d + sin(a - .24) * r * .7, z], [x + cos(a) * r * .14, y + d + sin(a) * r * .14, z], [x + cos(a + .24) * r * .7, y + d + sin(a + .24) * r * .7, z], [x + cos(a) * r * .8, y + d + sin(a) * r * .8, z]], c); } } },
  berry: (K, y, z, c) => { for (const [x, d] of [[-.45, .3], [.5, -.2]]) { const P = [[x - .46, y + d + .22], [x - .3, y + d + .42], [x + .3, y + d + .42], [x + .46, y + d + .22], [x + .16, y + d - .46], [x - .16, y + d - .46]]; line(K, [...P, P[0]], .15, z, c); for (const [a, b] of [[-.16, .15], [.14, .18], [0, -.12]]) ring(K, x + a, y + d + b, .045, .045, z, c); } },
  carrot: (K, y, z, c) => { for (const x of [-.5, .5]) { line(K, [[x - .34, y + .3], [x + .3, y + .3], [x + .1, y - .95], [x - .1, y - .95], [x - .34, y + .3]], .13, z, c); for (const e of [-.22, 0, .22]) line(K, [[x + e * .4, y + .34], [x + e, y + .9]], .09, z, c); for (const d of [0, -.35]) line(K, [[x - .14, y + d], [x + .06, y + d]], .07, z, c); } },
};
/** a board of an auction floor, w by h, words in the middle, the company's light field on the left */
function floorBoard(K, ink, words, look, w = 4.2, h = .92) {
  const [bg, tone, co] = { J: [0x7a5ea2, 0xf2eff6, '중앙청과'], E: [0x3c4a48, 0xeceeea, '동화청과'], N: [0xf0efe2, 0x4a6a34, '농협'], V: [0x27408c, 0xf3f5fa, '중앙청과'], P: [0xb9cf3a, 0x26301c, '한국청과'] }[look];
  K.paint({ d: .3 }).block(0x9a9e9c, 0, 0, 0, w, h, .1, .01); flat(K, -w / 2 + .02, w / 2 - .02, .02, h - .02, .054, bg); flat(K, -w / 2 + .02, -w / 2 + h, .02, h - .02, .057, 0xe9e8e2); ring(K, -w / 2 + h * .52, h * .6, h * .2, h * .09, .06, look === 'E' ? 0xc07a3a : 0x7d8a86); K.text(ink, co, -w / 2 + h * .52, h * .2, .062, h * .24, 0x55534e, { wide: h * .8 }); K.text(ink, words, h * .45, h * .53, .062, h * .72, tone, { wide: w - h - .4 });
}
export function* hallSigns(K, ink) {
  const { t0, t1, soffit: so, top } = HALL, mid = (so + top) / 2 + .08;
  for (const [i, [side, a, b, , motif, col]] of ART.entries()) { const s = (a + b) / 2, t = side ? t0 : t1; K.place('art' + i, s, t, 105).at(s, t, side ? PI : 0).paint({ d: .3 }); MOTIF[motif](K, mid, b > a ? .1 : .03, col); if (i % 8 === 7) yield; }
  for (const [i, [side, s, no]] of GATES.entries()) { K.place('gate' + i, s, side ? t0 : t1, 90).at(s, side ? t0 : t1, side ? PI : 0).paint({ d: .25 }); for (const e of [-1, 1]) K.on(e * .19, so + 1.15, .3, e * .7, k => { flat(k, -.25, .25, .26, .86, 0, 0xf0ead2, { back: true }); flat(k, -.25, .25, 0, .26, 0, 0xc63a3a, { back: true }); k.text(ink, String(no), 0, .56, .006, .6, 0x4c5a48, { wide: .46 }); }); K.tube([[0, so + 1, .02], [0, so + 2, .02]], .03, 0xb9bebc, 5); }
  // floodlights along the edge
  for (let i = 0; i < 36; i++) for (const d of [0, 1]) { const s = HALL.s0 + 6 + i * 12.1; K.place(`fl${d}-${i}`, s, d ? t0 : t1, 62).at(s, d ? t0 : t1, d ? PI : 0).paint({ d: .3 }).tube([[0, top + .1, .05], [0, top + .32, .05]], .03, 0x4a4f50, 4).tube([[0, top + .42, -.08], [0, top + .38, .2]], [.17, .24], 0x3a3f41, 10).sheet(10, 1, (u, v) => [cos(u * 2 * PI) * .22 * (1 - v), top + .38 + sin(u * 2 * PI) * .22 * (1 - v), .2], 0xb9b7a4); }
  yield;
  for (const [i, [a, b, c, d, name, , tone]] of ROOFTOP.entries()) for (const [e, p, q, t] of [[0, a, b, t1 - 1.6], [1, c, d, t0 + 1.6]]) {
    const s = (p + q) / 2, W = q - p, y = top + 2.6, n = name.length, w = W - 6.4, h = min(3.7, w / n * 1.35); K.place(`roof${i}-${e}`, s, t, 260).at(s, t, e ? PI : 0).paint({ d: .3 });
    for (const [z, k] of [[.25, .42], [.32, .5], [.39, .58], [.46, 1]]) [...name].forEach((ch, j) => K.text(ink, ch, 2.7 + (j + .5 - n / 2) * w / n, y, z, h, [16, 8, 0].reduce((o, m) => o | round((tone >> m & 255) * k) << m, 0)));
    // the company's field: a plain round instead of its mark, old paint coming off
    ring(K, -W / 2 + 2.6, y, 1.05, .34, .26, [0x3f6f8c, 0xd9ae74, 0xe4e6e6, 0x4f8f6a, 0xd98a2c, 0xa9b43a][i]); if (i === 0) { flat(K, -W / 2 + .1, W / 2 - .1, top + 1.18, top + 1.42, .245, 0x2f8f6a); flat(K, -W / 2 + .1, W / 2 - .1, top + 1.42, top + 1.5, .245, 0xf0efe6); }
    K.tube([[-W / 2, top + 1.12, .26], [W / 2, top + 1.12, .26]], .05, 0x3a3f41, 4);
  }
  for (const [i, [row, side, s, words, look]] of FLOORS.entries()) { const r = ROWS.find(q => q.id === row), t = side ? r.t1 : r.t0; K.place('floor' + i, s, t, 110).at(s, t, side ? 0 : PI, r.eave + .35); if (row === 'C' && side) { K.paint({ d: .4 }).tube([[-8, -.05, 0], [8, -.05, 0]], .09, 0x4a5450, 6); K.on(0, 0, .3, 0, k => floorBoard(k, ink, words, look, 6.4, 1)); } else K.on(0, 0, .3, 0, k => floorBoard(k, ink, words, look, words.length > 9 ? 5.4 : 4.2)); }
  K.place('floorK', 144.3, t1, 100).at(144.3, t1, 0, so + 1); floorBoard(K, ink, '감자.고구마 경매장', 'P', 4.6, 1.05); K.paint();
}
/** the round plate of a shed: white with a rim, black, blue or bleached figures, the company's name bent along its foot */
export function plate(K, ink, row, i, south, y) {
  const no = PLATES(row, i, south); if (no === null) return false; const n = parseInt(no) || 0, pale = no === '', old = n > 66 && n < 70, peach = n > 69 && n < 74, dark = n > 49 && n < 57, face = pale ? 0xc9ccc8 : peach ? 0xd6b795 : old ? 0xdfe0dc : 0xeceee9, fig = dark ? 0x2a2e31 : old ? 0xa9aeb0 : peach ? 0x6f7f93 : 0x2f62aa;
  K.paint({ d: .3 }); round_(K, 0, y, .16, .5, face, 24); ring(K, 0, y, .53, .06, .165, dark || old || pale || n > 73 ? 0xb9beba : 0x3f74b8); K.tube([[0, y + .5, .12], [0, y + .78, .1]], .015, 0x5a605e, 4); if (pale) return true;
  K.text(ink, no, 0, y + .08, .17, no.length > 3 ? .44 : .62, fig, { wide: .78 }); const co = [...(row === 'C' ? COMPANY(i) : '')]; co.forEach((c, k) => { const a = (k - (co.length - 1) / 2) * .42; K.text(ink, c, sin(a) * .36, y - cos(a) * .36, .17, .17, fig); }); return true;
}

// ---- the shops of Garak Mall: boards after press photos of the fish and meat lanes
/** cuts on the price boards of the butchers, last the head of the board */
export const CUTS = ['꽃등심', '삼겹살', '국거리', '앞다리', '불고기', '목살', '안심', '국내산 한우'];
export const MALL_WORDS = [...CUTS, ...MALL.flat(), '홍어전문', '수산호', '축산물', '수산물', '건어물', 'ABC0123456789', '동태포', '홍어', '한치', '산낙지 전복', '아나고.한치', '국내산 한우', '택배', '꽃등심 안심 채끝', '삼겹살 목살 앞다리', '갈비 불고기 국거리', '국내산 암퇘지', '한우 암소 전문', '10,000', '7,000'];
/** letters cut from board, h high, standing 8 cm before the plane z */
const raised = (K, ink, word, x, y, z, h, tone, wide) => { for (const [d, k] of [[.02, .45], [.045, .55], [.07, .65], [.085, 1]]) K.text(ink, word, x, y, z + d, h, [16, 8, 0].reduce((o, m) => o | round((tone >> m & 255) * k) << m, 0), { wide }); };
/** butchers: a band of wire mesh on a frame, white letters standing before it, a small red box at its left */
export function meatBoard(K, ink, name, q) {
  K.paint({ d: .3 }); for (const y of [2.62, 3.0, 3.38]) K.tube([[-2.22, y, .1], [2.22, y, .1]], .016, 0x3a3e40, 4); for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) K.tube([[x, 2.62, .1], [x, 3.38, .1]], .013, 0x3a3e40, 4); flat(K, -2.2, 2.2, 2.62, 3.38, .02, 0x24282a);
  if (!name) return; K.paint({ d: .1, g: 3 }); const L = .5 + .12 * q, x0 = -.95 + q * .3; raised(K, ink, name, x0 + 1.05, 3, .12, L, 0xf5f4ef, 2.7);
  K.paint({ d: .15, g: 3 }).block(0xb5161f, -1.8, 2.76, .16, .5, .5, .1, .015); K.text(ink, '국내산 한우', -1.8, 3.01, .215, .17, 0xffffff, { wide: .42 }); K.paint({ g: 2, d: .2 });
}
/** fish: a blue sheet board with the name, a plate hanging across the lane, small yellow and red slips */
export function fishBoard(K, ink, name, q, i) {
  const [bg, fg] = [[0x1d4f9f, 0xffffff], [0x2a69b4, 0xfff06a], [0xeef1f0, 0x1c4a94], [0x17417f, 0xffffff], [0x3f8fc4, 0xffffff]][(i * 2 + floor(q * 5)) % 5], y0 = 2.68 + q * .06, h = .54 + q * .16;
  K.paint({ d: .25 }).block(0xc4c9ca, 0, y0 - .03, .58, 4.4 - q * .5, h + .06, .08, .008); const w = 2.17 - q * .25; K.paint({ d: .2, g: 2 }); flat(K, -w, w, y0, y0 + h, .626, bg); if (name === '번영상회') { for (let k = 0; k < 3; k++) K.sheet(10, 1, (u, v) => [-w + .9 * u, y0 + v * (.12 + .04 * k) + .02 * sin(u * 14 + k), .632 - k * .002], [0x2f8fb8, 0x58a9c8, 0x8cc6da][k]); }
  K.text(ink, name, -.12, y0 + h * .52, .634, h * .84, fg, { wide: 2.7 }); if (name === '번영상회') K.text(ink, '홍어전문', 1.6, y0 + h * .5, .634, h * .34, 0xffe45a, { wide: .9 }); else if (q > .4) K.text(ink, '택배', 1.6, y0 + h * .3, .634, .15, fg);
  const slips = ['동태포', '홍어', '한치', '산낙지 전복', '아나고.한치']; for (let k = 0; k < 3; k++) if (rnd(k, i + q) < .75) { const x = -1.5 + k * 1.25 + rnd(i, k) * .4, r = rnd(k + 5, i) < .6; K.on(x, 2.28 - rnd(k, i) * .06, .6, (rnd(i, k + 3) - .5) * .2, m => { flat(m, -.3, .3, 0, .3, 0, r ? 0xf5d92c : 0xc61e25, { back: true }); m.text(ink, slips[(i + k * 2) % 5], 0, .15, .006, .24, r ? 0xb3141c : 0xffffff, { wide: .54 }); m.tube([[-.24, .3, 0], [-.24, .42, 0]], .004, 0xdddddd, 3).tube([[.24, .3, 0], [.24, .42, 0]], .004, 0xdddddd, 3); }); }
  K.paint({ d: .15 }).on(1.75, 3.5, 1.1, PI / 2, k => { k.block(0x1f5fae, 0, 0, 0, .8, .3, .03, .01).tube([[-.32, .3, 0], [-.32, 1.1, 0]], .006, 0x33373a, 4).tube([[.32, .3, 0], [.32, 1.1, 0]], .006, 0x33373a, 4); for (const b of [0, PI]) k.on(0, 0, 0, b, m => { if (name === '목포수산') { m.text(ink, '18호', -.27, .15, .018, .15, 0xfff06a, { wide: .22 }); m.text(ink, name, .1, .15, .018, .2, 0xffffff, { wide: .5 }); } else m.text(ink, name, 0, .15, .018, .21, 0xffffff, { wide: .7 }); }); });
}
/** dried goods and greens: a lit box, a printed canvas or painted sheet, no two alike in a row */
export function dryBoard(K, ink, name, q, i, green) {
  const [bg, fg, kind] = green ? [[0x2e7d46, 0xffffff, 0], [0xf3f1e4, 0x2a7a3e, 1], [0xf6d63a, 0x1d5a30, 0]][i % 3] : [[0xf2ede0, 0x9a1f1a, 1], [0x7a2f1c, 0xf7e4b0, 2], [0xf4f4f0, 0x20458c, 0], [0xc3392b, 0xffffff, 0], [0x33453c, 0xf4efd8, 2]][(i * 3) % 5], y = 2.66 + q * .05, h = [.62, .78, .56][kind], w = [2.15, 2.2, 1.9][kind];
  K.paint({ d: .25 }).block([0xb9bec0, 0x8b8f90, 0x54402e][kind], 0, y - .03, .02, w * 2 + .06, h + .06, [.2, .05, .06][kind], .01); const z = [.124, .05, .054][kind]; K.paint({ d: .15, g: kind ? 1 : 2 }); if (kind === 1) K.sheet(12, 1, (u, v) => [-w + 2 * w * u, y + h * v - .015 * sin(u * PI * 3) * (1 - v), z + .012 * sin(u * 19)], bg); else flat(K, -w, w, y, y + h, z, bg);
  if (kind === 2) raised(K, ink, name, 0, y + h * .5, z - .01, h * .8, fg, 3); else { K.text(ink, name, kind ? .1 : -.4, y + h * .54, z + .02, h * .82, fg, { wide: 2.6 }); flat(K, -w, w, y + .015, y + .06, z + .016, fg); if (!kind) { flat(K, w - .75, w - .06, y + .12, y + h - .08, z + .008, fg); K.text(ink, '택배', w - .4, y + h * .52, z + .02, h * .36, bg, { wide: .6 }); } }
}

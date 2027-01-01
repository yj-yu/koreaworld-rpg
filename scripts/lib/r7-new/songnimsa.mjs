// Songnimsa, Chilgok: the five storey brick pagoda (Treasure 189), the main hall, the east hall and the raised lecture hall.
// Places, outlines and angles: aerial view and OpenStreetMap (ODbL). Known: pagoda about 16 m high with a copper
// finial, main hall five by three bays with a gable roof and multi brackets
// (https://encykorea.aks.ac.kr/Article/E0073302). Shapes and colours compared with public tourism photographs.
// Doors, narrow end bays and brackets of the main hall follow the same article.
// Estimated: storey heights read off a photograph, bay widths, halls' heights, balustrade and terrace sizes.
import { addBox, addPolyFrustum, addTaperedBox, addStoneLantern, createLeveled, mulberry32, edge } from '../leveled-kit.mjs';
import { place, boxPts, C, tone, frame, gable, stoneBase, outEdges, masonry } from './hanok.mjs';
import { stairs, rubbleTerrace, P } from './temple.mjs';
import { mainHall, gableEnds } from '../r8-daegu/songnim-hall.mjs';

const M = { x: -10.9, y: .9, z: -28.4, ry: .045 }, E_ = { x: 18.9, y: .5, z: -12.8, ry: .04 - Math.PI / 2 }, S = { x: -12.8, y: -.7, z: 31.2, ry: -.02 };
export const SITE = { lat: 35.982172, lon: 128.577652, near: 900, name: '칠곡 송림사', nameEn: 'Songnimsa Temple, Chilgok', gu: '경북 칠곡군',
  notes: 'Places and outlines from OpenStreetMap (ODbL) and an aerial view; form from https://encykorea.aks.ac.kr/Article/E0073302 and public tourism photographs used only to compare. Estimated: storey heights of the pagoda within its 16 m, bay widths and heights of the halls, balustrade and terraces.',
  note: '송림사의 5층 전탑이 층층이 들여쌓은 벽돌 처마와 금동 상륜부까지 보이고, 뒤로 단청이 바랜 맞배지붕 대웅전, 옆으로 동쪽 전각과 누마루 강당이 서 있습니다.' };
export const POLY = [[-24.5, -39], [8, -41], [27, -27], [31, 0], [21, 6], [9, 14], [2, 39], [-28, 40], [-28, 12], [-28, -18]];

const OLD = { ...P, post: 0x6a4637, green: 0x6b5a48, greenDark: 0x55463a, blue: 0x6e5a4b, red: 0x59483a, ochre: 0x9a7a50, cream: 0xd8d1be, door: 0x5f5142, paper: 0x8f8a78, soffit: 0x6b5140, rafter: 0x5c4133, board: 0x74503f, plaster: 0xd6cfbd };
const TEAL = { ...P, post: 0x74392f, door: 0x4d7d74, paper: 0x55877d, green: 0x467a66 };

/** One face course of bricks round a square, stepping out or in. */
function pagoda(L) {
  const { b, d } = L, rng = mulberry32(189), BR = 0x776f63, y0 = .75;
  const sq = (w, a, c, hex, w1 = w) => addTaperedBox(b, -w / 2, w / 2, -w / 2, w / 2, -w1 / 2, w1 / 2, -w1 / 2, w1 / 2, a, c, hex);
  // earth mound and granite footing, the lowest bricks are redder
  addTaperedBox(b, -4.6, 4.6, -4.6, 4.6, -3, 3, -3, 3, -1, .55, 0x80705c);
  sq(4.9, .4, y0, 0x9b958a, 4.75);
  // [body width, body foot, corbel foot, eave height, eave width]
  const T = [[4.0, .75, 3.55, 4.15, 5.35], [3.05, 5.05, 5.75, 6.3, 4.3], [2.5, 7.05, 7.6, 8.1, 3.55], [2.0, 8.75, 9.25, 9.7, 2.85], [1.55, 10.25, 10.7, 11.1, 2.15]];
  T.forEach(([w, a, c, e, W], i) => {
    const next = T[i + 1]?.[0] ?? 1.05, top = T[i + 1]?.[1] ?? 11.65;
    sq(w * 1.015, a, c, BR, w);
    // bricks of uneven tone, visible from the court
    outEdges(-w / 2, w / 2, -w / 2, w / 2).forEach((q, k) => {
      const rows = Math.round((c - a) / (i ? .52 : .38)), h = (c - a) / rows;
      for (let r = 0; r < rows; r++) { let s = 0; while (s < w - .05) { const n = Math.min(w, s + 1.05 + rng() * 1.1), low = !i && r < 3; q.quad(d, s + .01, n - .01, a + r * h + .012, a + (r + 1) * h - .012, .035, low && rng() > .35 ? tone(0x7c6052, .85 + rng() * .3) : tone(BR, .78 + rng() * .42)); s = n; } }
    });
    const up = 4, dn = i < 4 ? 6 : 4;
    for (let k = 0; k < up; k++) { const t = (k + 1) / up, u = w + (W - w) * t, y = c + (e - c) * k / up; addBox(b, -u / 2, u / 2, y, y + (e - c) / up, -u / 2, u / 2, tone(BR, .8 + .1 * (k % 2) + .06 * t), 0, { bottom: true, top: false }); }
    addBox(b, -W / 2 - .05, W / 2 + .05, e, e + .11, -W / 2 - .05, W / 2 + .05, tone(BR, 1.08), 0, { bottom: true });
    for (let k = 0; k < dn; k++) { const u = W - (W - next * 1.03) * (k + .6) / dn, y = e + .11 + (top - e - .11) * k / dn, h = (top - e - .11) / dn; addBox(b, -u / 2, u / 2, y, y + h, -u / 2, u / 2, tone(k % 2 ? 0x6c6a58 : BR, .88 + .1 * (k % 2) + rng() * .08)); }
  });
  // copper finial
  const F = 0x5f6a5f, f = (a, c, r0, r1, n = 8, h = F) => addPolyFrustum(b, { cx: 0, cz: 0, y0: a, y1: c, r0, r1, sides: n, hex: h, capBot: false });
  sq(1.15, 11.65, 11.85, 0x7b7466); addBox(b, -.42, .42, 11.85, 12.15, -.42, .42, F); f(12.15, 12.4, .22, .34); f(12.4, 12.5, .4, .2);
  f(12.4, 15.9, .05, .03, 5); for (const [y, r] of [[12.75, .36], [13.1, .34], [13.45, .3], [13.8, .24]]) { f(y - .09, y, r * .5, r); f(y, y + .1, r, r * .45); }
  f(14.25, 14.4, .06, .2); f(14.4, 14.6, .2, .05); f(14.95, 15.05, .05, .14); f(15.05, 15.2, .14, .04); f(15.55, 15.65, .03, .1); f(15.65, 16.1, .1, .01);
}
/** Stone rail with turned balusters round the pagoda. */
function rails({ b, d }, X, Z, y) {
  const G = 0xb9b5aa; addBox(b, -X - .25, X + .25, -1.5, y, -Z - .25, Z + .25, 0xa9a49a, 0, { top: false });
  b.pushQuad(0, [-X - .25, y, -Z - .25], [-X - .25, y, Z + .25], [X + .25, y, Z + .25], [X + .25, y, -Z - .25], 0x8c7f68, [0, 1, 0]);
  outEdges(-X, X, -Z, Z).forEach(e => {
    e.bar(b, 0, e.len, y, y + .14, -.12, .12, tone(G, .9)); e.bar(b, 0, e.len, y + .78, y + .92, -.1, .1, G); e.quad(b, 0, e.len, y + .78, y + .92, -.1, G);
    const n = Math.round(e.len / 1.55);
    for (let i = 0; i < n; i++) { const s = e.len * i / n, p = e.p(s, 0, 0); addBox(b, p[0] - .14, p[0] + .14, y, y + 1.12, p[2] - .14, p[2] + .14, tone(G, .95 + (i % 3) * .05)); addPolyFrustum(d, { cx: p[0], cz: p[2], y0: y + 1.12, y1: y + 1.34, r0: .15, r1: .04, sides: 5, hex: G });
      for (const k of [.27, .5, .73]) { const q = e.p(s + e.len / n * k, 0, 0); addPolyFrustum(k === .5 ? b : d, { cx: q[0], cz: q[2], y0: y + .14, y1: y + .78, r0: .1, r1: .07, sides: 3, hex: tone(G, .92), capTop: false, capBot: false }); } }
  });
}
/** Painted beam and bracket band between the lintel and the soffit. */
function band({ b, d }, X, Z, y0, y1) {
  outEdges(-X, X, -Z, Z).forEach((e, i) => { if (i % 2) return; e.quad(b, 0, e.len, y0, y1, .04, 0xc9bfa6); e.quad(b, 0, e.len, y0, y0 + .3, .07, 0x4f7a68);
    const n = Math.round(e.len / 2.1); for (let k = 0; k <= n; k++) { const s = e.len * k / n; e.bar(i ? d : b, s - .16, s + .16, y0 + .2, y1 - .35, .04, .3, k % 2 ? 0x8a4a3b : 0x4d6f78); } });
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .84 } }), { b, d } = L;
  pagoda(L); place(L, { x: -.3, z: -.2 }, () => rails(L, 6, 6.2, .3));
  addBox(b, -6, 5.6, -1, .1, 6.6, 9.6, 0x8d8b86); addBox(b, -1.1, 1.1, .1, .95, 6.9, 7.7, 0xb2aea3); addBox(d, -1.3, 1.3, .95, 1.1, 6.8, 7.8, 0xbdb9ae);
  place(L, M, () => { // main hall on its wide dressed terrace
    const fy = 1.05;
    rubbleTerrace(L, -13.6, 22, -8, 10.4, -2.4, .35, { faces: [0, 1], course: .5, len: 2, hex: 0x86857f, floor: 0xb7a98c });
    stoneBase(L, -9.6, 9.6, -6, 6, -1, fy - .2); stairs(L, 1, 6.2, 10.46, 12.6, -1.2, .35, { hex: 0x8f8e88 });
    mainHall(L, { xs: [-8.6, -6.3, -2.3, 2.3, 6.3, 8.6], zs: [-5.1, -1.8, 1.8, 5.1], y0: fy - .2, colH: 3.7, br: 1.15, over: 2.35, rise: 3.7, pal: OLD, r: .27 });
  });
  place(L, E_, () => { stoneBase(L, -9, 9, -4.6, 4.6, -2, .45); const xs = [-8, -4.8, -1.6, 1.6, 4.8, 8], y1 = 3.6;
    frame(L, { xs, zs: [-3.4, 0, 3.4], y0: .45, y1, r: .2, wood: TEAL.post, sides: { front: ['window', 'door', 'door', 'door', 'window'], back: 'wall', left: 'wall', right: 'wall' }, opt: { paper: TEAL.paper, plaster: 0xd6cdb6, leaves: 4 } });
    gable(L, { X: 9.8, Z: 5.3, y: 3.95, h: 2.7, wx: 8, wz: 3.4, nu: 4, gap: 2.5 }); band(L, 8, 3.4, 3.6, 4.6); gableEnds(L, 8, [-3.4, 0, 3.4], 3.6, 5.05, { wood: TEAL.post, plaster: 0xd6cdb6 }); addBox(b, -.9, .9, 3.2, 3.75, 3.6, 3.7, P.plaque); });
  place(L, S, () => { // lecture hall: timber floor raised on tall stones
    addBox(b, -12.2, 12.2, -2.5, .25, -5.6, 5.6, 0x9c9383); outEdges(-12.2, 12.2, -5.6, 5.6).forEach((e, i) => { if (i < 2) masonry(d, e, { y0: -1, y1: .2, course: .5, len: 1.4, seed: 9 + i, o: .02, hex: 0x988f7f }); });
    const xs = [-10.6, -6.4, -2.1, 2.1, 6.4, 10.6], zs = [-4.2, 0, 4.2]; for (const x of xs) for (const z of zs) addTaperedBox(b, x - .32, x + .32, z - .32, z + .32, x - .22, x + .22, z - .22, z + .22, .25, 1.15, 0xc2beb4);
    addBox(b, -11, 11, 1.1, 1.45, -4.6, 4.6, 0x77402f, 0, { bottom: true });
    frame(L, { xs, zs, y0: 1.4, y1: 4.7, r: .2, wood: TEAL.post, sides: { front: 'door', back: 'door', left: 'door', right: 'door' }, opt: { paper: 0x6fa296, plaster: 0xd6cdb6, leaves: 4 } });
    gable(L, { X: 12.5, Z: 6.2, y: 5.1, h: 3.1, wx: 10.6, wz: 4.2, nu: 4, gap: 2.5 }); band(L, 10.6, 4.2, 4.7, 5.75); gableEnds(L, 10.6, zs, 4.7, 6.2, { wood: TEAL.post, plaster: 0xd6cdb6 }); addBox(b, -1.1, 1.1, 4.25, 4.85, 4.35, 4.45, P.plaque);
    for (let i = 0; i < 5; i++) addBox(b, -1.2, 1.2, -1, 1.3 - i * .25, 4.6 + i * .32, 4.92 + i * .32, 0xa7a195);
  });
  for (const x of [-7.6, 8.4]) { addPolyFrustum(b, { cx: x, cz: 11, y0: -.6, y1: .25, r0: .5, r1: .4, sides: 6, hex: 0xaaa699 }); addPolyFrustum(b, { cx: x, cz: 11, y0: .25, y1: 1.3, r0: .15, r1: .15, sides: 6, hex: 0xb1ada1 }); addPolyFrustum(b, { cx: x, cz: 11, y0: 1.3, y1: 1.8, r0: .32, r1: .3, sides: 6, hex: 0xb1ada1 }); addPolyFrustum(b, { cx: x, cz: 11, y0: 1.8, y1: 2.25, r0: .55, r1: .08, sides: 6, hex: 0xa09c90 }); }
  return L;
}
export const COLL = () => [[-6.4, 5.8, -6.5, 6.2, 1.2], [-2, 2, -2, 2, 12], { pts: boxPts(M, -13.6, 22, -8, 10.4), h: 1.2 }, { pts: boxPts(M, -8.7, 8.7, -5.2, 5.2), h: 7 }, { pts: boxPts(E_, -8.2, 8.2, -3.6, 3.6), h: 6 }, { pts: boxPts(S, -11, 11, -4.6, 4.6), h: 7 }];

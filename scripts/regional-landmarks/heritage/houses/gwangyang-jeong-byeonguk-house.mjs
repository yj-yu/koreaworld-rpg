// House of Jeong Byeong-uk, Gwangyang, 1925: brewery and home under one roof on the quay of Mangdeok, where the poems of Yun Dong-ju were hidden.
// Documented: built in 1925 as a brewery with a dwelling, one storey, 176.5 square metres.
// From photographs: the shop with its gable to the road, wide glazed sliding doors over boards, a pent roof on struts below a gable of corrugated
// sheets, a lower white wing with a timber frame on the left, corrugated roofs, a square chimney, fences of sheet metal, a wooded slope behind.
// Mapped: an outline of 17 by 11.5 m along the road, which gives 195 square metres with the eaves.
import { finish, quad, start } from './parts-site.mjs';
import { gable, pent, slope } from '../modern-east/parts-roofs.mjs';
import { boards, core, faces, timbers, triangle } from '../modern-east/parts-walls.mjs';
import { sash } from '../modern-east/parts-openings.mjs';
import { shopBay, struts } from '../civic-west/parts-timber.mjs';
import { corrugated } from '../industry/parts-cladding.mjs';
import { board, pot } from '../churches-east/parts-yard.mjs';
import { bush } from './parts-yard.mjs';

const at = { lat: 34.970977, lon: 127.759008, ry: 1.8162 };
const { k } = start({ ...at, seed: 341 }), { PI, abs } = Math;
const WOOD = '#6b4630', DARK = '#49311f', WHITE = '#e4e2da', SHEET = '#aab3b5', RUST = '#7d5a48';
const COVER = { step: 0.36, rows: 3, round: 0.75, lo: '#868d8e', hi: '#a4aaa9', ridge: '#6f7677', under: '#7a6a58', edge: '#5d5f5e', rw: 0.3, rh: 0.12 };

// ---- shop and brewery: ridge at right angles to the road ------------------------------------------------------------
const cx = 3.1, X = 5.1, Z = 5.35, TOP = 2.95, P = 0.44, S = k.at(cx, 0), front = S.at(0, Z), peak = TOP + 0.17 + P * X;
core(S, X, Z, TOP, WHITE, { plinth: 0.28, base: '#9c988e' });
for (const [s, f, w] of faces(S, X, Z)) if (s !== 's') {
  const n = Math.round(w / 0.9); timbers(f, Array.from({ length: n + 1 }, (_, i) => -w + 2 * w * i / n), [0.36, 1.1, TOP - 0.08], 0.28, TOP, { hex: WOOD, half: w, w: 0.14 });
  if (s === 'n') { boards(f, TOP, peak - 0.12, y => X - (y - TOP) / P, { hex: RUST, h: 0.24 }); for (const u of [-2.4, 2.4]) sash(f, u, 1.3, 1.5, 1, { cols: 4, rows: 2, rail: 0, hex: WOOD, lit: u > 0 }); }
}
const G = S.at(0, 0, PI / 2); gable(G, { X: Z, Z: X, top: TOP, pitch: P, over: 0.6, end: 0.38, cover: COVER, board: DARK });
{ // a few newer and a few rusted sheets lie on the slopes
  const y = d => TOP + 0.17 + P * (X - d) + 0.03;
  for (const [s, z0, d0, d1, hex] of [[1, -3.6, 0.2, 1.9, '#8d7364'], [1, -2.88, 0.2, 3.7, '#927a6b'], [1, 1.44, 1.9, 5.4, '#b3b8b6'], [-1, -1.44, 0.2, 1.9, '#8f776a'], [-1, 2.16, 1.9, 5.4, '#b0b5b3']]) {
    const A = [s * d1, y(d1), z0], B = [s * d1, y(d1), z0 + 0.72], C = [s * d0, y(d0), z0 + 0.72], D = [s * d0, y(d0), z0]; S.poly(s > 0 ? [B, A, D, C] : [A, B, C, D], S.v(hex, 0.05));
  }
}
// Front: posts, four bays of sliding doors, board band, pent roof, gable of corrugated sheets with a small vent.
const Q = [-X, -2.95, -0.25, 2.45, X], HD = 2.12;
Q.slice(1).forEach((b, i) => {
  const a = Q[i]; shopBay(front.at(0, 0.03), a + 0.07, b - 0.07, 0.14, HD, { leaves: i ? 4 : 2, grid: [2, 3], wood: WOOD, paper: 0.42, foot: 0.4, lit: i === 1 });
  boards(front.at((a + b) / 2, 0.02), HD + 0.08, TOP, (b - a) / 2, { hex: WOOD, h: 0.21 });
});
for (const x of Q) front.box(x - 0.09, x + 0.09, 0, TOP, 0, 0.15, DARK, { skip: 'nb' });
front.box(-X, X, HD, HD + 0.12, 0, 0.13, DARK, { skip: 'n' }); front.box(-X, X, -1.5, 0.14, 0, 0.42, '#a5a198', { skip: 'nb' });
corrugated(front, -X, X, TOP, u => peak - 0.1 - abs(u) * P, { hex: SHEET, pitch: 0.24, sheet: 4, z: 0.02 });
front.box(-0.13, 0.13, TOP + 0.75, TOP + 1.2, 0.02, 0.07, RUST, { skip: 'n' });
pent(front, -X - 0.25, X + 0.25, TOP - 0.34, TOP + 0.02, 0.95, { cover: { ...COVER, rows: 1 } });
struts(front, Q, HD - 0.4, TOP - 0.47, 0.78, WOOD, 0.09);

// ---- dwelling on the left: lower, white between posts, ridge along the road -----------------------------------------
const wx = -5.15, W = 3.1, D = 4.7, LOW = 2.42, H = k.at(wx, 0.35), wing = { hex: WOOD, w: 0.13 };
core(H, W, D, LOW, WHITE, { plinth: 0.24, base: '#8f8a80' });
const roof = gable(H, { X: W, Z: D, top: LOW, pitch: 0.36, over: 0.55, end: 0.35, cover: COVER, board: DARK });
for (const [s, f, w] of faces(H, W, D)) {
  if (s === 'e') continue;
  if (s === 's') { // window of two leaves, glazed door beside the shop
    timbers(f, [-W, -2.55, -0.55, 0.35, 1.55, 2.65, W], [0.3, 0.82, 1.95, LOW - 0.07], 0.24, LOW, { ...wing, half: w, gaps: [[1.55, 2.65]] });
    sash(f, -1.55, 0.9, 1.8, 0.98, { cols: 4, rows: 3, rail: 0, hex: WOOD, border: 0.07, lit: true });
    sash(f, 2.1, 0.12, 0.98, 1.88, { cols: 2, rows: 4, rail: 0.42, hex: DARK, border: 0.08 }); f.box(1.5, 2.7, -1.2, 0.1, 0, 0.45, '#a5a198', { skip: 'nb' });
  } else {
    const n = s === 'w' ? 5 : 3; timbers(f, Array.from({ length: n + 1 }, (_, i) => -w + 2 * w * i / n), [0.3, 1.05, LOW - 0.07], 0.24, LOW, { ...wing, half: w });
    sash(f, s === 'w' ? 2.82 : 0, 1.12, 1.35, 0.9, { cols: 4, rows: 2, rail: 0, hex: WOOD, lit: s === 'n' });
    if (s === 'w') { triangle(f, D, LOW - 0.02, roof.y - 0.14, WHITE); f.box(-0.07, 0.07, LOW, roof.y - 0.2, 0, 0.06, WOOD, { skip: 'nbt' }); f.box(-2.5, 2.5, LOW + 0.72, LOW + 0.85, 0, 0.06, WOOD, { skip: 'n' }); }
  }
}
// Chimney of the brewery behind the wing, and a stove pipe.
k.box(-6.9, -6.05, 0, 5.1, -3.9, -3.05, '#7f7a72', { skip: 'b', low: 0.8 }); k.box(-7, -5.95, 5.1, 5.28, -4, -2.95, '#69655e', { skip: '' });
for (let i = 1; i < 7; i++) k.box(-6.915, -6.035, i * 0.72, i * 0.72 + 0.03, -3.915, -3.035, '#5f5b55', { skip: 'bt' });
k.cyl(-3.1, -1.6, 3.6, 5, 0.08, 0.08, 6, '#b6bbbc'); k.cyl(-3.1, -1.6, 5, 5.16, 0.16, 0.03, 6, '#9da2a3', { cap: true });

// ---- lean-to at the right, sheet metal fences, board, pots ----------------------------------------------------------
{
  const x0 = 8.2, x1 = 9.6, f = k.at(0, 3.4), yo = 1.95, yi = 2.5;
  k.box(x0, x1, -2.5, yo - 0.05, -3.4, 3.4, '#cfccc2', { skip: 'bwt' }); f.poly([[x0, yo - 0.05, 0.002], [x1, yo - 0.05, 0.002], [x0, yi - 0.05, 0.002]], '#cfccc2');
  slope(k, [x1 + 0.25, yo, 3.7], [x1 + 0.25, yo, -3.7], [x0, yi + 0.1, 3.7], [x0, yi + 0.1, -3.7], COVER, { t: 0.08 }); corrugated(f.at((x0 + x1) / 2, 0.03), -(x1 - x0) / 2, (x1 - x0) / 2, -0.5, yo - 0.06, { hex: SHEET, pitch: 0.2 });
}
for (const [a, b, h, hex] of [[9.6, 12.8, 2.15, '#9fb0b7'], [-11.9, -8.35, 1.95, '#a9b2b2']]) {
  const f = k.at(0, 4.55); corrugated(f, a, b, -1.4, h, { hex, pitch: 0.2, sheet: 4 }); corrugated(k.at(0, 4.5, PI), -b, -a, -1.4, h, { hex, pitch: 0.4, sheet: 2 });
  f.box(a, b, h - 0.03, h + 0.04, -0.07, 0.03, '#7c8587', { skip: '' });
}
board(k, -7.4, 5.75, 0, 0, { w: 1.2, h: 0.8, foot: 0.55 }); for (const [x, s] of [[-6.1, 0.9], [-5.5, 0.7]]) pot(k, x, 5.55, 0.02, s);
for (const [x, z, r] of [[-9.6, -4.6, 1.2], [-3, -7.4, 1], [2.2, -7.8, 1.3], [7.4, -7.3, 1.1]]) bush(k, x, z, 0.1, r, { h: r * 0.9, seed: 7 + r * 5, sub: 1 });
quad(k.at(0, -Z - 0.6, PI), -8, 8, -2, 0.02, 0, '#8d877c');

await finish(k, {
  id: 'gwangyang-jeong-byeonguk-house', name: '윤동주 유고 보존 정병욱 가옥', en: 'House of Jeong Byeong-uk, Keeper of Yun Dong-ju\'s Poems', gu: '광양', enGu: 'Gwangyang', ...at, town: true,
  yard: { level: 7.75, outline: [[-10, -6.6], [10.4, -6.6], [10.4, 5.9], [-10, 5.9]], edge: 2.5, reach: 11 },
  footprint: [[-8.9, -6.2], [9.9, -6.2], [9.9, 4.4], [12.9, 4.4], [12.9, 5], [8.6, 6.3], [-8.3, 6.3], [-12, 5], [-12, 4.4], [-8.9, 4.4]],
  coll: [[cx - X, cx + X, -Z, Z, TOP + 1.6], [wx - W, wx + W, 0.35 - D, 0.35 + D, LOW + 1], [8.2, 9.6, -3.4, 3.4, 2.4], [9.6, 12.8, 4.4, 4.7, 2.1], [-11.9, -8.35, 4.4, 4.7, 1.9]],
  notes: 'House modelled from the Korea Heritage Service open API (https://www.khs.go.kr), record 79-0003410000000-36: built in 1925 by the father of Jeong Byeong-uk as a brewery with a dwelling, one storey, 176.5 square metres; the manuscript of Yun Dong-ju was kept here before it was printed in 1948. Gable to the road with corrugated sheets, pent roof, glazed sliding doors, white timber framed wing, chimney and sheet metal fences are read from the official photographs, which show the state before later repairs. Position, heading and size follow the mapped outline (17 by 11.5 m). Estimated: how the plan is divided, heights, side and rear walls, roof over the wing, lean-to at the right and the patches on the roof.',
});

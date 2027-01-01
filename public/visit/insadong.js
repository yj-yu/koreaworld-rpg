// Insadong-gil, from the north square at Anguk to the south end by Tapgol Park: the paving, the big brush, goods set out before the
//   shops, signs in Hangul, carts; and three things to do: write with a brush, cut a name seal, eat a hotteok that is too hot.
//   Street line: Insadong-gil of data/gwanghwamun/overture-insadong.json (Overture Maps, OpenStreetMap contributors, ODbL).
//   Seen in free photographs of March 2025 and before (Wikimedia Commons, Category:Insadong), never stored: dark grey stone slabs from
//   wall to wall, two lines of pale granite where the wheels run between, rough granite blocks to sit on, black lamps with four boxes,
//   tables of brushes, paper and souvenirs under awnings, small boards one over the other on the walls; the bronze brush whose tip
//   draws a black ring on a sloping round of pale stone. The older brick paving is no longer what lies there. Brush about 7 m, ring
//   about 7 m, black slate, 2007: mediahub.seoul.go.kr archives/169610.
//   Estimates: the exact spot of the brush (the open corner of the map there), which shop has what in front, boards and their words
//   (trades, no real shop), sizes, colours, carts, prices (paper 3,000, stone 15,000, hotteok 2,000, ice cream 3,000, jujube tea 4,000 won) and hours.
//   The second cart follows the season: hot jujube tea from November to March, ice cream in the other months.
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass), the steam of the carts one more within 26 m.
import { hash, isBldg, pip } from '../props-ext/alley-life.js';
import { lin, newPart, shaper, smooth, solid, vert } from '../props-ext/red-road.js';
import * as C from './insadong-core.js';
import { LINE } from './insadong-line.js';
import { visitor } from '../lib/visitor.js';

const { sin, cos, hypot, max, min, atan2, PI, abs, floor } = Math;
export { LINE };
export const BRUSH = [477, -990.5], SHOW = 260;
const TILES = [[0, -2], [1, -2]], STEP = 2.6, PAVE = 3.5, COLS = 6, NOL = [0, 0, 0, 0], GAP = 2.35;
const PRICE = { sheet: 3000, seal: 15000, hotteok: 2000, ice: 3000, tea: 4000 };
const cold = (m = new Date(Date.now() + 9 * 36e5).getUTCMonth()) => m > 9 || m < 3;

// rows along the line: [x, z, ux, uz, s]
export function rows(line = LINE, step = STEP) {
  const out = []; let s0 = 0, next = 0; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, L = hypot(dx, dz); for (; next < s0 + L; next += step) { const t = (next - s0) / L; out.push([ax + dx * t, az + dz * t, 0, 0, next]); } s0 += L; }
  const n = out.length, S = out.map((_, i) => { const m = min(3, i, n - 1 - i); let x = 0, z = 0; for (let j = i - m; j <= i + m; j++) { x += out[j][0]; z += out[j][1]; } return [x / (2 * m + 1), z / (2 * m + 1)]; });
  return S.map((p, i) => { const a = S[max(0, i - 1)], b = S[min(n - 1, i + 1)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [...p, (b[0] - a[0]) / L, (b[1] - a[1]) / L, out[i][4]]; });
}

// ---- pictures, on a plan of 1024 x 512
const BOARDS = [['필방', '#2b1c12', '#f2dfb4'], ['지업사', '#f1ead8', '#2a221c'], ['도자기', '#24332c', '#f0ead6'], ['전통찻집', '#3a2417', '#f3e2ba'], ['탈 공방', '#5c1f17', '#f6e7c4'], ['부채', '#f3ecdc', '#7a2018'], ['인장 도장', '#1d2836', '#f1ead6'], ['화랑', '#efe9dc', '#1f2022'], ['고미술', '#2a2420', '#e8d3a0'], ['한지 공예', '#ece2c8', '#31462f'], ['표구사', '#40281a', '#f2e6c8'], ['떡 한과', '#f4ecd9', '#8a3d1c']];
const TALL = [['찻집', '#1c1c1d', '#f4f1e8'], ['갤러리', '#f3f1ea', '#1b1b1d'], ['고서화', '#4a2a18', '#f5e6bf'], ['붓과 먹', '#f3eedf', '#1d1b1a']];
export const CELL = {
  board: i => [i % 4 * 192, (i >> 2) * 64, 192, 64], tall: i => [768 + i * 64, 0, 64, 192], fan: i => [i * 128, 192, 128, 96], mask: i => [384 + i * 96, 192, 96, 112], cards: [768, 192, 128, 112], price: [896, 192, 128, 112],
  sheet: i => [i * 96, 304, 96, 144], hanji: [288, 304, 160, 144], hotteok: [448, 304, 256, 64], ice: [448, 368, 256, 64], banner: [0, 448, 704, 64], ribbon: [704, 304, 320, 64], stones: [704, 368, 128, 80], paint: i => [832 + i * 96, 368, 96, 144],
};
function* drawAtlas(cv, kept) {
  cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); if (!g) return; const SERIF = '"Nanum Myeongjo","Batang","AppleMyungjo",serif';
  const fit = (t, x, y, w, h, col, font = `800 60px ${SERIF}`) => { g.save(); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; const m = g.measureText(t).width || 60, k = min(w / m, h / 54); g.translate(x + w / 2, y + h / 2 + 2 * k); g.scale(k, k); g.fillText(t, 0, 0); g.restore(); };
  g.clearRect(0, 0, 1024, 512);
  BOARDS.forEach(([t, a, b], i) => { const [x, y, w, h] = CELL.board(i); g.fillStyle = a; g.fillRect(x, y, w, h); g.strokeStyle = b; g.globalAlpha = .45; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.globalAlpha = 1; fit(t, x + 18, y + 9, w - 36, h - 18, b); });
  TALL.forEach(([t, a, b], i) => { const [x, y, w, h] = CELL.tall(i), k = [...t.replace(' ', '')]; g.fillStyle = a; g.fillRect(x, y, w, h); g.strokeStyle = b; g.globalAlpha = .5; g.strokeRect(x + 4, y + 4, w - 8, h - 8); g.globalAlpha = 1; k.forEach((c, j) => fit(c, x + 9, y + 14 + j * (h - 28) / k.length, w - 18, (h - 28) / k.length, b)); }); yield;
  // folding fans: ribs, paper, one ink drawing each
  ['#f4ecd8', '#c23b2e', '#2f5d7a'].forEach((col, i) => { const [x, y, w] = CELL.fan(i), cx = x + w / 2, cy = y + 88; g.fillStyle = '#6b4526'; g.beginPath(); g.moveTo(cx, cy + 4); g.arc(cx, cy, 40, PI * 1.08, PI * 1.92); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(cx, cy, 82, PI * 1.13, PI * 1.87); g.arc(cx, cy, 34, PI * 1.87, PI * 1.13, true); g.fill(); g.strokeStyle = '#0003'; for (let k = 0; k <= 14; k++) { const a = PI * (1.13 + .74 * k / 14); g.beginPath(); g.moveTo(cx + cos(a) * 34, cy + sin(a) * 34); g.lineTo(cx + cos(a) * 82, cy + sin(a) * 82); g.stroke(); } g.strokeStyle = i ? '#f7edd6' : '#2a2522'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 36, cy - 40); g.quadraticCurveTo(cx - 6, cy - 72, cx + 40, cy - 44); g.stroke(); g.fillStyle = i ? '#f3d27a' : '#b3372c'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx - 26 + k * 11, cy - 52 - sin(k * 1.3) * 7, 4, 0, 7); g.fill(); } g.lineWidth = 1; });
  // wooden masks: the laughing nobleman, the bride with her red dots, the butcher, the scholar (own drawings of the types)
  [['#a8683a', 0], ['#ead9bd', 1], ['#8c3f28', 2], ['#c08a55', 3]].forEach(([col, k], i) => {
    const [x, y, w, h] = CELL.mask(i), cx = x + w / 2, cy = y + 56; g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, 38, 50, 0, 0, 7); g.fill(); g.fillStyle = '#0002'; g.beginPath(); g.ellipse(cx + 12, cy + 4, 26, 44, 0, 0, 7); g.fill(); g.strokeStyle = '#1d120c'; g.lineCap = 'round'; g.lineWidth = 5;
    for (const s of [-1, 1]) { g.lineWidth = 6; g.beginPath(); g.arc(cx + s * 16, cy - 10, 10, PI * 1.12, PI * 1.88); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(cx + s * 7, cy - 28); g.quadraticCurveTo(cx + s * 18, cy - (k === 2 ? 26 : 37), cx + s * 28, cy - (k === 2 ? 36 : 27)); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(cx + s * 20, cy + 10, 11, s > 0 ? -.5 : PI * .7, s > 0 ? PI * .3 : PI * 1.5); g.stroke(); }
    g.fillStyle = '#0003'; g.beginPath(); g.moveTo(cx - 3, cy - 12); g.lineTo(cx - 10, cy + 12); g.lineTo(cx + 10, cy + 12); g.lineTo(cx + 3, cy - 12); g.fill(); g.fillStyle = k === 1 ? '#b3271b' : '#1d0c08'; g.beginPath(); if (k === 1) g.ellipse(cx, cy + 27, 8, 4, 0, 0, 7); else { g.moveTo(cx - 20, cy + 20); g.quadraticCurveTo(cx, cy + 48, cx + 20, cy + 20); g.quadraticCurveTo(cx, cy + 30, cx - 20, cy + 20); } g.fill(); if (k === 1) for (const [a, b] of [[-23, 12], [23, 12], [0, -38]]) { g.beginPath(); g.arc(cx + a, cy + b, 5, 0, 7); g.fill(); } g.lineWidth = 1;
  }); yield;
  { const [x, y, w, h] = CELL.cards; g.fillStyle = '#5a4433'; g.fillRect(x, y, w, h); for (let i = 0; i < 20; i++) { const a = x + 5 + i % 5 * 24.4, b = y + 4 + (i / 5 | 0) * 27; g.fillStyle = ['#efe6d0', '#cfe0dd', '#e8c9b6', '#d9d7e6', '#f1d98f'][(i * 7) % 5]; g.fillRect(a, b, 21, 23); g.fillStyle = ['#2f5b46', '#a5382c', '#29466e', '#35302c'][(i * 5) % 4]; g.beginPath(); g.moveTo(a + 2, b + 20); g.quadraticCurveTo(a + 8, b + 4 + i % 3 * 3, a + 12, b + 14); g.quadraticCurveTo(a + 16, b + 6, a + 19, b + 20); g.fill(); } }
  { const [x, y, w, h] = CELL.price; g.fillStyle = '#f6e9b8'; g.fillRect(x, y, w, h); fit('씨앗 호떡', x + 10, y + 8, w - 20, 34, '#7a2413'); fit('2,000원', x + 8, y + 46, w - 16, 34, '#1d1a18', '900 60px sans-serif'); fit('뜨거워요!', x + 26, y + 84, w - 52, 22, '#b3271b'); }
  // sheets on the line: two of the shop's own, the third (cell 0) belongs to the player
  [['', 0], ['벗', 1], ['꽃', 2]].forEach(([t, i]) => { const [x, y, w, h] = CELL.sheet(i); g.fillStyle = '#f2ead8'; g.fillRect(x, y, w, h); if (t) { fit(t, x + 8, y + 26, w - 16, 84, '#1c1917', `800 60px ${SERIF}`); g.fillStyle = '#b3271b'; g.fillRect(x + 70, y + 116, 14, 14); } else { g.globalAlpha = .3; fit('?', x + 26, y + 46, 44, 48, '#8a7a5c'); g.globalAlpha = 1; } });
  { const [x, y, w, h] = CELL.hanji; ['#e9dcc0', '#c9564a', '#e5b64a', '#7da077', '#486f93', '#8c6aa0', '#eee7d8', '#c98a9a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(x + i % 4 * 40, y + (i >> 2) * 72, 40, 72); g.strokeStyle = '#fff5'; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x + i % 4 * 40 + (k * 17) % 38, y + (i >> 2) * 72 + (k * 29) % 60); g.lineTo(x + i % 4 * 40 + (k * 23) % 38, y + (i >> 2) * 72 + (k * 41) % 70); g.stroke(); } }); }
  for (const [c, t, a, b] of [[CELL.hotteok, '호 떡', '#a92a1d', '#fff1cf'], cold() ? [CELL.ice, '대추차', '#4a2318', '#f6e2b4'] : [CELL.ice, '아이스크림', '#2f6f86', '#fdf8ea']]) { g.fillStyle = a; g.fillRect(...c); fit(t, c[0] + 16, c[1] + 7, c[2] - 32, 50, b, '900 60px sans-serif'); }
  { const [x, y, w, h] = CELL.banner; g.fillStyle = '#efe9da'; g.fillRect(x, y, w, h); g.fillStyle = '#8f2d22'; g.fillRect(x, y, 16, h); g.fillStyle = '#2d5a6b'; g.fillRect(x + w - 16, y, 16, h); fit('전통과 문화의 거리  인사동', x + 40, y + 8, w - 80, 46, '#2a2320'); }
  { const [x, y, w, h] = CELL.ribbon; g.fillStyle = '#201c1a'; g.fillRect(x, y, w, h); fit('붓글씨 한 장 써 보세요', x + 12, y + 8, w - 24, 46, '#f1e6cb'); }
  { const [x, y, w, h] = CELL.stones; g.fillStyle = '#f1e8d4'; g.fillRect(x, y, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = '#b3271b'; g.fillRect(x + 8 + i % 4 * 29, y + 8 + (i >> 2) * 35, 24, 28); fit('복수강녕길상여의'[i], x + 10 + i % 4 * 29, y + 10 + (i >> 2) * 35, 20, 24, '#f7eddb'); } } yield;
  for (let i = 0; i < 2; i++) { const [x, y, w, h] = CELL.paint(i); g.fillStyle = '#efe5cd'; g.fillRect(x, y, w, h); g.fillStyle = i ? '#54483a' : '#5b6d70'; for (let k = 0; k < 4; k++) { g.globalAlpha = .25 + k * .16; g.beginPath(); g.moveTo(x, y + 60 + k * 18); for (let a = 0; a <= w; a += 8) g.lineTo(x + a, y + 52 + k * 20 - abs(sin(a * .05 + k * 2 + i)) * (34 - k * 6)); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#6b3f22'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.lineWidth = 1; }
  if (kept?.ink) { const S = await_sheet(); if (S) S.drawSheet(g, ...CELL.sheet(0).slice(0, 3), kept); }
}
let sheetMod = null; const await_sheet = () => sheetMod;
const uvOf = ([x, y, w, h], p = .6) => [[x + p, y + h - p], [x + w - p, y + h - p], [x + w - p, y + p], [x + p, y + p]].map(([u, v]) => [u / 1024, 1 - v / 512]);

// ---- colours
const WOOD = lin(0x6a4529), DARKWOOD = lin(0x3a2618), CLOTH = [0x2c3e5a, 0x6e2a26, 0xe4d9c0, 0x34503f].map(lin), GRANITE = lin(0xc4c0b6), KERB = lin(0x8f8d86), SLOPE = lin(0xd2cec4), INK = lin(0x1c1e20), BRONZE = lin(0x7a715e), HAIR = lin(0x56534b), STEEL = lin(0x9a9da0), BLACK = lin(0x1b1b1c), CREAM = lin(0xefe6d2), BULB = lin(0xffdca0);
const AWN = [0x23614a, 0x9c2b22, 0x2b4a78, 0x6b4a2c, 0xb9862c].map(lin), GLAZE = [0x9fb9a4, 0xe8e4d8, 0x5d3a24, 0x6f8fa3, 0xc9b48c].map(lin), PAPERS = [0xf0e6cc, 0xc9564a, 0xe5b64a, 0x7da077, 0x486f93, 0xeee7d8].map(lin);
const WHITE = [1, 1, 1], LIT = 6;

/** Two sided picture or plain sheet standing at z, from x - w/2, y up. dir 1 looks to +z */
const pic = (T, cell, x, y, z, w, h, dir = 1, tilt = 0) => { const a = w / 2 * dir; T.quad([[x - a, y, z], [x + a, y, z], [x + a, y + h, z - tilt * dir], [x - a, y + h, z - tilt * dir]], [0, tilt * .5, dir], WHITE, 2, uvOf(cell)); };
function lathe(T, x, y, z, prof, seg, cols, kind = LIT) { // prof: [[radius, height], ...], flat shaded sides
  for (let j = 1; j < prof.length; j++) for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, b = (i + 1) / seg * 2 * PI, [r0, y0] = prof[j - 1], [r1, y1] = prof[j], m = (a + b) / 2, up = (r0 - r1) / (hypot(r1 - r0, y1 - y0) || 1); T.quad([[x + sin(a) * r0, y + y0, z + cos(a) * r0], [x + sin(b) * r0, y + y0, z + cos(b) * r0], [x + sin(b) * r1, y + y1, z + cos(b) * r1], [x + sin(a) * r1, y + y1, z + cos(a) * r1]], [sin(m), up, cos(m)], Array.isArray(cols[0]) ? cols[min(j - 1, cols.length - 1)] : cols, kind); }
}
const hangBrush = (T, x, y, z, k) => { const L = .16 + .08 * k; lathe(T, x, y - L, z, [[.010 + .004 * k, 0], [.009 + .004 * k, L]], 3, k > .5 ? WOOD : lin(0xc9a566)); lathe(T, x, y - L - .1, z, [[.001, 0], [.020 + .008 * k, .1]], 4, k > .3 ? CREAM : INK); };

// Goods of a stand in its own frame: z out of the wall, 0 at its back, x along. w wide
const GOODS = {
  brushes(T, w, r) { T.box(0, .74, .12, w - .2, .04, .05, DARKWOOD); for (const x of [-1, 1]) T.box(x * (w / 2 - .12), .74, .12, .05, .72, .05, DARKWOOD, LIT); T.box(0, 1.42, .12, w - .1, .05, .06, DARKWOOD, LIT); const n = 11; for (let i = 0; i < n; i++) hangBrush(T, (i / (n - 1) - .5) * (w - .45), 1.42, .13, r(i)); for (let i = 0; i < 3; i++) { const x = (i - 1) * .55; lathe(T, x, .74, .5, [[.06, 0], [.065, .14]], 6, DARKWOOD); for (let k = 0; k < 3; k++) lathe(T, x + (k - 1) * .03, .86, .5 + (k & 1) * .03, [[.007, 0], [.009, .14 + .06 * r(i * 3 + k)]], 3, k ? WOOD : lin(0xc9a566)); } },
  paper(T, w, r) { for (let i = 0; i < 7; i++) { const x = (i / 6 - .5) * (w - .3); lathe(T, x, .74, .2, [[.05, 0], [.05, .5 + .25 * r(i)]], 5, PAPERS[i % 6]); } for (let i = 0; i < 4; i++) T.box((i - 1.5) * .42, .74, .55, .34, .05 + .07 * r(i + 20), .3, PAPERS[(i * 5 + 1) % 6], LIT); pic(T, CELL.hanji, 0, 1.42, .06, w - .2, .55); },
  pots(T, w, r) { T.box(0, 1.08, .16, w - .1, .04, .3, WOOD, LIT); for (let i = 0; i < 5; i++) { const k = .85 + .4 * r(i), x = (i / 4 - .5) * (w - .45), c = GLAZE[i * 3 % 5]; lathe(T, x, 1.12, .16, i & 1 ? [[.05 * k, 0], [.11 * k, .11 * k], [.04 * k, .23 * k], [.05 * k, .28 * k]] : [[.04 * k, 0], [.12 * k, .11 * k]], 6, c); } for (let i = 0; i < 5; i++) lathe(T, (i / 4 - .5) * (w - .45), .74, .5 + .1 * (i & 1), [[.04, 0], [.11, .09]], 6, GLAZE[(i + 1) % 5]); },
  fans(T, w) { T.box(0, .74, .04, w - .1, 1.02, .03, DARKWOOD, LIT); for (let i = 0; i < 6; i++) pic(T, CELL.fan(i % 3), (i % 3 - 1) * w * .31, .80 + (i > 2 ? .47 : 0), .075 + (i > 2 ? 0 : .06), w * .33, .42, 1, .03); for (let i = 0; i < 3; i++) T.box((i - 1) * .5, .74, .52, .3, .05, .3, [DARKWOOD, CLOTH[1], CREAM][i], LIT); },
  masks(T, w) { T.box(0, .74, .04, w - .1, 1.12, .03, lin(0x2a201a), LIT); for (let i = 0; i < 8; i++) { const x = (i % 4 - 1.5) * w * .23, y = .80 + (i > 3 ? .54 : 0); pic(T, CELL.mask((i * 3 + (i > 3 ? 1 : 0)) % 4), x, y, .13, .34, .42, 1, .02); } T.box(0, .74, .55, w - .4, .08, .24, CLOTH[1], LIT); },
  cards(T, w) { pic(T, CELL.cards, 0, .78, .3, w - .1, .72, 1, .22); T.box(0, .74, .55, w - .2, .10, .28, lin(0xb8903e), LIT); T.quad([[-w / 2 + .05, .78, .3], [w / 2 - .05, .78, .3], [w / 2 - .05, 1.5, .08], [-w / 2 + .05, 1.5, .08]].reverse(), [0, 0, -1], DARKWOOD); },
  art(T, w) { for (let i = 0; i < 3; i++) pic(T, CELL.paint(i & 1), (i - 1) * w * .32, .76, .22, w * .29, .82, 1, .14); T.box(0, .74, .55, w - .3, .05, .22, CREAM, LIT); },
};
const KINDS = [['masks', 4], ['cards', 9], ['pots', 2], ['fans', 5], ['paper', 1], ['art', 7], ['cards', 11], ['brushes', 0], ['fans', 5], ['pots', 8], ['masks', 4], ['cards', 3], ['paper', 10], ['art', 7]];
function stand(T, kind, board, i, w = 2.1) {
  const r = k => hash(i * 31 + 7, k), col = CLOTH[i % 4]; T.box(0, 0, .38, w, .72, .68, i & 1 ? WOOD : DARKWOOD); T.box(0, .71, .38, w + .05, .035, .74, col, LIT); T.quad([[-w / 2 - .02, .3, .755], [w / 2 + .02, .3, .755], [w / 2 + .02, .73, .755], [-w / 2 - .02, .73, .755]], [0, 0, 1], col, LIT); GOODS[kind](T, w, r);
  // awning on the wall with its bulb, the name board above it
  const a = AWN[(i * 3 + 1) % 5], y = 2.55, d = 1.35, e = w / 2 + .3; T.quad([[-e, y - .42, d], [e, y - .42, d], [e, y, .03], [-e, y, .03]], [0, .9, .35], a); T.quad([[-e, y, .03], [e, y, .03], [e, y - .42, d], [-e, y - .42, d]], [0, -.9, -.2], a, LIT); T.quad([[-e, y - .62, d], [e, y - .62, d], [e, y - .42, d], [-e, y - .42, d]], [0, 0, 1], a); T.quad([[-.05, y - .42, .7], [.05, y - .42, .7], [.05, y - .3, .7], [-.05, y - .3, .7]], [0, 0, 1], BULB, 3);
  T.box(0, y + .1, .06, 1.98, .7, .08, DARKWOOD); pic(T, CELL.board(board), 0, y + .14, .105, 1.86, .62);
}
/** A small board out of the wall, seen from both ways along the street */
function blade(T, i, y) { T.box(0, y + 1.5, .32, .05, .05, .64, BLACK); T.box(0, y, .42, .12, 1.5, .5, BLACK); const uv = uvOf(CELL.tall(i % 4)); for (const s of [1, -1]) T.quad([[s * .065, y + .02, .42 + s * .24], [s * .065, y + .02, .42 - s * .24], [s * .065, y + 1.48, .42 - s * .24], [s * .065, y + 1.48, .42 + s * .24]], [s, 0, 0], WHITE, 2, uv); }
const wheel = (T, x, y, z, r, dir) => { const at = i => [x + sin(i * PI / 5) * r * dir, y - cos(i * PI / 5) * r, z + dir * .03]; for (let i = 0; i < 4; i++) T.quad([at(i), at(i + 1), at(9 - i), at(10 - i)], [0, 0, dir], BLACK); T.quad([-1, 1, 1, -1].map((a, i) => [x + a * dir * .05, y + (i > 1 ? .05 : -.05), z + dir * .04]), [0, 0, dir], STEEL); };
function cart(T, ice, tea = ice && cold()) { // the open side with the plate looks to +z
  const body = tea ? WOOD : ice ? lin(0xe6eef0) : lin(0xb8bcc0), top = tea ? AWN[4] : ice ? lin(0x3d8199) : AWN[1]; T.box(0, .22, 0, 1.7, .68, .86, body, LIT); T.box(0, .90, .02, 1.84, .05, .96, STEEL, LIT); for (const x of [-.62, .62]) for (const z of [-.44, .44]) wheel(T, x, .19, z, .19, Math.sign(z)); for (const x of [-.86, .86]) for (const z of [-.4, .4]) T.box(x, .94, z, .035, 1.2, .035, STEEL);
  T.quad([[-1.1, 2.08, .72], [1.1, 2.08, .72], [1.1, 2.4, 0], [-1.1, 2.4, 0]], [0, .9, .4], top); T.quad([[1.1, 2.08, -.72], [-1.1, 2.08, -.72], [-1.1, 2.4, 0], [1.1, 2.4, 0]], [0, .9, -.4], top); T.quad([[-1.1, 2.4, 0], [1.1, 2.4, 0], [1.1, 2.08, .72], [-1.1, 2.08, .72]], [0, -.9, 0], top, LIT); T.quad([[1.1, 2.4, 0], [-1.1, 2.4, 0], [-1.1, 2.08, -.72], [1.1, 2.08, -.72]], [0, -.9, 0], top, LIT);
  for (const s of [1, -1]) pic(T, ice ? CELL.ice : CELL.hotteok, 0, 1.78, s * .73, 1.5, .28, s); T.box(0, 1.98, .1, .1, .12, .1, BULB, 3);
  if (tea) { const brass = lin(0xb08a3e); lathe(T, -.32, .95, .05, [[.15, 0], [.24, .1], [.22, .24], [.10, .33], [.03, .36], [.035, .40], [.001, .41]], 10, brass); T.quad([[-.14, 1.08, .06], [-.10, 1.02, .06], [.06, 1.25, .06], [.02, 1.27, .06]], [0, 0, 1], brass); T.quad([[.02, 1.27, .05], [.06, 1.25, .05], [-.10, 1.02, .05], [-.14, 1.08, .05]], [0, 0, -1], brass); for (let i = 0; i < 6; i++) { const x = .28 + i % 3 * .2, z = -.05 + (i / 3 | 0) * .24; lathe(T, x, .95, z, [[.03, 0], [.045, .075]], 7, i % 2 ? GLAZE[1] : GLAZE[0]); lathe(T, x, 1.018, z, [[.043, 0], [0, .001]], 7, lin(0x5a1f12)); } }
  else if (ice) { T.box(-.45, .95, 0, .5, .75, .5, STEEL, LIT); lathe(T, -.45, 1.0, .3, [[.02, 0], [.02, .12]], 5, BLACK); for (let i = 0; i < 4; i++) { const x = .1 + i * .19; lathe(T, x, .95, .2, [[.008, 0], [.04, .17]], 6, lin(0xc98f4c)); lathe(T, x, 1.12, .2, [[.05, 0], [.052, .05], [.03, .11], [.002, .17]], 6, [CREAM, lin(0x8fb27a), lin(0x6b4028), CREAM][i]); } }
  else { pic(T, CELL.price, 0, .30, .455, .62, .54); lathe(T, -.32, .95, .05, [[.42, 0], [.42, .05], [0, .052]], 14, [BLACK, lin(0x2a2725)]); for (let i = 0; i < 7; i++) { const a = i / 6 * 2 * PI, k = i < 6 ? .26 : 0; lathe(T, -.32 + sin(a) * k, 1.004, .05 + cos(a) * k, [[.096, 0], [.085, .02], [0, .023]], 7, [lin(0xb87631), lin(0xb06d2d)]); } T.box(.5, .95, 0, .42, .14, .5, CREAM, LIT); for (let i = 0; i < 4; i++) lathe(T, .38 + i % 2 * .2, 1.09, -.1 + (i >> 1) * .2, [[.03, 0], [.042, .09]], 6, lin(0xf6f1e6)); lathe(T, .72, 0, -.62, [[.15, 0], [.15, .5], [.06, .6]], 8, lin(0x8b8f94)); }
}

// The bronze brush on its round of pale stone. Frame: x to where the tip points.
const TRUNK = [[-2.55, .60, .03, .03], [-1.9, .66, .11, .10], [-1.2, .76, .24, .19], [-.55, .98, .40, .36], [-.05, 1.42, .53, .56], [.14, 2.0, .60, .60], [.2, 2.75, .62, .62], [.2, 2.95, .58, .58], [.19, 4.4, .47, .47], [.16, 5.9, .33, .33], [.15, 6.35, .25, .25], [.15, 6.5, .27, .27], [.15, 6.6, .19, .19], [.15, 6.78, .23, .23], [.15, 7.0, .18, .18], [.15, 7.2, .25, .25], [.15, 7.32, .20, .20], [.15, 7.33, .001, .001]];
export function bigBrush(T) {
  const n = 36, R0 = 4.4, R1 = 3.55, H = .52; for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, m = (a + b) / 2, at = (r, y, q) => [sin(q) * r, y, cos(q) * r], sec = (r0, y0, r1, y1, col, N) => T.quad([at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a)], N, col, LIT);
    const joint = i % 3 ? 1 : .93, up = [0, 1, 0]; sec(R0, -.25, R0, .12, GRANITE, [sin(m), 0, cos(m)]); sec(R0, .12, R1, H, SLOPE.map(v => v * joint), [sin(m) * .4, .9, cos(m) * .4]);
    // the stroke: a ring that starts broad under the tip (at -x) and runs out in dry streaks before it closes
    const q = ((m / (2 * PI) + .25) % 1 + 1) % 1, w = q < .86 ? .62 - .22 * q : 0, in_ = 2.35 - w / 2, out = 2.35 + w / 2; sec(R1, H, w ? out : 2.5, H, SLOPE.map(v => v * .94), up); if (w) sec(out, H, in_, H, q > .7 ? INK.map((v, k) => v + (SLOPE[k] - v) * (i & 1 ? .5 : .15)) : INK, up); sec(w ? in_ : 2.5, H, 0, H, SLOPE.map(v => v * .9), up);
  }
  const S = 14; let prev = null; TRUNK.forEach(([x, y, r, ry], j) => { const p = TRUNK[max(0, j - 1)], q = TRUNK[min(TRUNK.length - 1, j + 1)]; let tx = q[0] - p[0], ty = q[1] - p[1]; const l = hypot(tx, ty) || 1; tx /= l; ty /= l; if (j > 6) { tx = 0; ty = 1; } const ring = Array.from({ length: S }, (_, i) => { const a = i / S * 2 * PI, s = sin(a), c = cos(a); return [[x + ty * c * ry, y - tx * c * ry, s * r], [ty * c, -tx * c, s]]; }); if (prev) for (let i = 0; i < S; i++) { const k = (i + 1) % S, N = [0, 1, 2].map(e => prev[i][1][e] + ring[k][1][e]), l2 = hypot(...N) || 1; const hair = j <= 6; T.quad([prev[k][0], prev[i][0], ring[i][0], ring[k][0]], N.map(v => v / l2), (hair ? HAIR : BRONZE).map(v => v * (hair ? .75 + .5 * hash(i, j >> 1) : .95 + .1 * hash(i, j))), 5); } prev = ring; });
}

const HEAD_V = 'attribute vec4 aG;varying vec4 vG;varying vec2 vS;varying vec3 vSW;\n';
const HEAD_F = `varying vec4 vG;varying vec2 vS;varying vec3 vSW;uniform sampler2D uAtlas;uniform vec3 uFill;uniform float uGlow;
float sH(vec2 p){p=mod(p,997.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1.,0.)),f.x),mix(sH(i+vec2(0.,1.)),sH(i+1.),f.x),f.y);}
vec3 insa(){
  if(vG.w<0.)discard;
  float s=vS.x,d=vS.y,fw=max(length(fwidth(vS)),.0005),near=1.-smoothstep(.02,.10,fw),aa=clamp(fw*.7,.004,.16),big=sN(vS*.13),pat=sN(vS*vec2(.6,.9)+9.),grit=sN(vS*46.);
  // slabs of dark stone, 600 x 300 mm, their long side across the street; rough setts for a few metres now and then
  float road=1.-step(${GAP.toFixed(2)},abs(d)),rough=road*step(.88,sH(vec2(floor(s/6.),4.)));vec2 sz=mix(vec2(.3,.6),vec2(.2,.24),rough);
  float row=floor(s/sz.x),jx=fract(s/sz.x),bx=d/sz.y+.5*mod(row,2.),jy=fract(bx),tone=sH(vec2(row,floor(bx)+300.));
  float gap=min(min(jx,1.-jx)*sz.x,min(jy,1.-jy)*sz.y),joint=(1.-smoothstep(mix(.003,.014,rough),mix(.007,.03,rough)+fw*.7,gap))*near;
  vec3 c=mix(vec3(.094,.099,.112),vec3(.128,.132,.143),big);c*=(.9+.2*pat)*(1.+(tone-.5)*mix(.10,.34,near))*(1.+.16*(grit-.5)*near);c*=1.-rough*.18;
  // two lines of pale granite beside the wheels, a band across every 24 m
  float edge=abs(abs(d)-${GAP.toFixed(2)}-.12),line=1.-smoothstep(.12-aa*.5,.12+aa,edge),band=(1.-smoothstep(.16,.16+aa,abs(mod(s,24.)-12.)))*step(${GAP.toFixed(2)},abs(d));
  vec3 pale=vec3(.27,.265,.25)*(.84+.3*pat)*(1.+.2*(grit-.5)*near);float pj=(1.-smoothstep(.004,.008+fw*.7,min(fract(s),1.-fract(s))))*near*line;
  joint*=1.-line;c=mix(c,pale,max(line,band*.85));c*=1.-.45*max(joint,pj*.7);
  float e=min(d+vG.y,vG.z-d);c=mix(c,vec3(.075,.072,.068),(1.-smoothstep(0.,.5,e))*.4);c*=1.-smoothstep(.72,.9,sN(vS*vec2(.8,1.2)+51.))*.22;return c;
}
`;

export function create(K) {
  const { THREE, scene, L } = K, G = () => globalThis.__game, st = () => G().st, R = rows(), uFill = { value: new THREE.Color(0) }, uGlow = { value: 0 }, uAtlas = { value: null }, cue = (n, g, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o);
  let mesh = null, tex = null, cv = null, job = null, built = null, listed = [], shown = false, dead = false, lamp = null, wait = 0, tickT = 0, maxMs = 0, busy = false;
  const spots = { write: null, seal: null, carts: [], ice: null, seats: [] };

  function material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uFill, uGlow, uAtlas }); s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG*.001;vS=uv;vSW=position;');
      s.fragmentShader = HEAD_F + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float sK=floor(vG.x+.5);
if(sK<.5)diffuseColor.rgb=insa();
else if(sK>1.5&&sK<2.5){vec4 p=texture2D(uAtlas,vS);if(p.a<.5)discard;diffuseColor.rgb=p.rgb;}
else diffuseColor.rgb*=.88+.2*sN(vSW.xz*11.+vSW.y*13.);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(sK<.5){float side=exp(-(vS.y+vG.y)*.4)+exp(-(vG.z-vS.y)*.4);totalEmissiveRadiance+=uFill*min(diffuseColor.rgb/.17,vec3(1.3))+uGlow*diffuseColor.rgb*(vec3(.30,.25,.19)+vec3(.62,.46,.28)*side*(.45+.8*sN(vS*vec2(.16,.1)+3.)));}
else if(sK>2.5&&sK<3.5)totalEmissiveRadiance+=diffuseColor.rgb*(.12+uGlow*4.);
else totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(sK>5.5?.6:sK>4.5?1.15:sK>1.5?.75:.10);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(sK<.5)roughnessFactor=.72+.16*sN(vS*2.);else if(sK>4.5&&sK<5.5)roughnessFactor=.42;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(sK>4.5&&sK<5.5)metalnessFactor=.2;');
    };
    m.customProgramCacheKey = () => 'insadong-1'; return m;
  }

  function* build() {
    const g = G(), sr = g.streamer, coll = sr.collider, B = [], W = [], o = newPart(), solids = [];
    for (const [tx, tz] of TILES) {
      // a chunk seen from afar has its roads but no walls yet: wait, or the street stays without shops
      if (!sr.isChunkLoaded?.(tx, tz) || !coll.hasRoad?.(tx, tz) || !coll.byChunk?.get(tx + ',' + tz)?.length) return null;
      for (const b of coll.byChunk?.get(tx + ',' + tz) || []) if (isBldg(b) && b.x1 > 430 && b.x0 < 850 && b.z1 > -1020 && b.z0 < -505) B.push(b);
      for (const w of sr.roadsOfChunk(tx, tz, true) || []) if (w.c < 4 && w.pts) for (let k = 1; k < w.pts.length; k++) W.push([...w.pts[k - 1], ...w.pts[k], w.w / 2 + 2.6]); yield;
    }
    if (coll.warmAt) for (let i = 0; i < R.length; i += 14) { for (let k = 0; k < 400 && coll.warmAt(R[i][0], R[i][1], 1) === false; k++) yield; yield; }
    const grid = new Map(), key = (x, z) => floor(x / 20) + ',' + floor(z / 20); for (const b of B) for (let x = floor(b.x0 / 20); x <= floor(b.x1 / 20); x++) for (let z = floor(b.z0 / 20); z <= floor(b.z1 / 20); z++) { const k = x + ',' + z; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); }
    const inB = (x, z) => (grid.get(key(x, z)) || []).some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts));
    const segs = W.filter(w => R.some((r, i) => !(i % 5) && min(hypot(w[0] - r[0], w[1] - r[1]), hypot(w[2] - r[0], w[3] - r[1])) < 80));
    const drive = (x, z) => { let m = 9; for (const [ax, az, bx, bz, h] of segs) { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = min(m, hypot(ax + dx * t - x, az + dz * t - z) - h); } return m; };
    const top = (x, z) => { const h = g.heightAt(x, z), t = coll.roadAt(x, z, h + .6); return max(h, t > h - .2 ? t : h); };
    function* pave() {
    const R = rows(LINE, PAVE), E = [[], []], F = [[], []];
    for (let i = 0; i < R.length; i++) {
      const [x, z, ux, uz, s0] = R[i]; for (const s of [0, 1]) { const sd = s ? 1 : -1, lim = s0 < 44 && !s ? 17 : 14; let e = lim, wall = 0; for (let d = .6; d < lim; d += .3) if (inB(x - uz * d * sd, z + ux * d * sd)) { e = d - .3; wall = 1; break; }
        // the drawn pavement ends at a step down to the lots on many blocks: the slabs go on below it, from there to the wall
        F[s].push(wall ? e + .3 : min(e, 6)); const Y = []; for (let d = 3; d < e; d += .2) { Y.push(top(x - uz * d * sd, z + ux * d * sd)); if (max(...Y.slice(-4)) - Y.at(-1) > .08) { e = d - .25; break; } } E[s].push(max(0, e - .08)); } yield;
    }
    const LL = smooth(E[0], 1), RR = smooth(E[1], 1), FF = F.map(q => smooth(q, 1)), n = R.length, w = COLS + 1, P = new Float32Array(n * w * 2), Q = new Float32Array(n * w), id = new Int32Array(n * w), kerb = [3.6, 3.6];
    for (let i = 0; i < n; i++) {
      // columns: edge, both sides of the drawn kerb, middle, both sides of the kerb, edge, so the paving steps up where feet do
      const [x, z, ux, uz, s] = R[i], a = LL[i], b = RR[i], e = [a, b], ds = [-a, 0, 0, 0, 0, 0, b];
      for (const q of [0, 1]) { const sd = q ? 1 : -1, y = d => top(x - uz * d * sd, z + ux * d * sd); let y0 = y(1.2); for (let d = 1.35; d < min(9, e[q]); d += .15) { const y1 = y(d); if (y1 - y0 > .06) { kerb[q] = d - .07; break; } y0 = y1; } const k = min(kerb[q], e[q] - .2); ds[q ? 4 : 2] = sd * max(0, k - .15); ds[q ? 5 : 1] = sd * max(0, k + .09); }
      ds.forEach((d, k) => { const j = i * w + k, px = x - uz * d, pz = z + ux * d; P[j * 2] = px; P[j * 2 + 1] = pz; Q[j] = drive(px, pz); id[j] = vert(o, px, top(px, pz) + .02, pz, 0, 1, 0, WHITE, s, d, [0, a, b, max(-9, Q[j])], NOL); }); yield;
    }
    // where the drawn ground comes through inside a cell, the corners go up a little
    const up = new Float32Array(n * w);
    for (let i = 0; i + 1 < n; i++) { for (let k = 0; k < COLS; k++) { const q = [i * w + k, i * w + k + 1, (i + 1) * w + k, (i + 1) * w + k + 1], Y = q.map(j => o.P[id[j] * 3 + 1]); for (const [u, v] of [[.5, 0], [.5, .5], [0, .5], [.25, .5], [.75, .5]]) { const f = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], at = c => q.reduce((m, j, e) => m + P[j * 2 + c] * f[e], 0), low = top(at(0), at(1)) + .02 - q.reduce((m, _, e) => m + Y[e] * f[e], 0); if (low > 0) q.forEach((j, e) => { if (f[e]) up[j] = max(up[j], min(.12, low)); }); } } yield; }
    for (let j = 0; j < n * w; j++) o.P[id[j] * 3 + 1] += up[j];
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < COLS; k++) { const a = i * w + k, c = (i + 1) * w + k; if (max(Q[a], Q[a + 1], Q[c], Q[c + 1]) > 0) o.I.push(id[a], id[a + 1], id[c + 1], id[a], id[c + 1], id[c]); } yield;
    // below the step: a low granite kerb and slabs to the wall
    for (const q of [0, 1]) { const sd = q ? 1 : -1, id2 = []; for (let i = 0; i < n; i++) {
      const [x, z, ux, uz, s] = R[i], e = (q ? RR : LL)[i], f = max(e + .05, FF[q][i]), at = d => [x - uz * d * sd, z + ux * d * sd], a = i * w + (q ? COLS : 0), y0 = o.P[id[a] * 3 + 1], g0 = at(e + .05), g1 = at((e + f) / 2), g2 = at(f), Y = [g0, g1, g2].map(v => top(...v) + .02), lift = max(0, Y[1] - (Y[0] + Y[2]) / 2), [k0, k1] = [g0, g2].map(v => drive(...v));
      id2.push({ open: f - e > .35, drop: y0 - Y[0], k: max(k0, k1), a: vert(o, g0[0], Y[0] + lift, g0[1], 0, 1, 0, WHITE, s, e * sd, [0, FF[0][i], FF[1][i], max(-9, k0)], NOL), b: vert(o, g2[0], Y[2] + lift, g2[1], 0, 1, 0, WHITE, s, f * sd, [0, FF[0][i], FF[1][i], max(-9, k1)], NOL), t: vert(o, o.P[id[a] * 3], y0, o.P[id[a] * 3 + 2], -uz * sd, .3, ux * sd, KERB, s, 0, [LIT, 0, 0, 0], NOL), u: vert(o, g0[0], Y[0] - .03, g0[1], -uz * sd, .3, ux * sd, KERB, s, 0, [LIT, 0, 0, 0], NOL) }); }
      for (let i = 0; i + 1 < n; i++) { const A = id2[i], B2 = id2[i + 1], tri = (a, b, c, d) => q ? o.I.push(a, b, d, a, d, c) : o.I.push(b, a, c, b, c, d); if (!A.open && !B2.open || max(A.k, B2.k) <= 0) continue; tri(A.a, A.b, B2.a, B2.b); if (max(A.drop, B2.drop) > .05) tri(A.t, A.u, B2.t, B2.u); } yield; }
    return { LL: along(LL), RR: along(RR) };
    }
    const n = R.length, along = q => R.map(r => q[min(q.length - 1, Math.round(r[4] / PAVE))]), { LL, RR } = yield* pave(), paving = o.I.length / 3;
    // ---- places along the walls. A place: middle on the wall, the way out of it, how far the street line is
    const used = [], signs = []; for (const [tx, tz] of TILES) for (const q of sr.relief?.tiles?.get(tx + ',' + tz)?.signMesh?.userData?.signInfo || []) signs.push(q);
    const free = (x, z, r) => !inB(x, z) && drive(x, z) > .3 && !used.some(q => hypot(q[0] - x, q[1] - z) < q[2] + r) && !coll.hits?.({ x, y: top(x, z), z }, r * .8);
    function wallAt(i, sd, half) {
      const [x, z, ux, uz] = R[i], dx = -uz * sd, dz = ux * sd; let best = null;
      for (let q = 3; q < 13 && !best; q += 4) for (const b of grid.get(key(x + dx * q, z + dz * q)) || []) { const p = b.pts, m = p.length; if (b.top < g.heightAt(x, z) + 3) continue; for (let k = 0; k < m; k += 2) { const ax = p[k], az = p[k + 1], ex = p[(k + 2) % m] - ax, ez = p[(k + 3) % m] - az, det = dx * -ez + ex * dz; if (abs(det) < 1e-6) continue; const t = ((ax - x) * -ez + ex * (az - z)) / det, u = (dx * (az - z) - dz * (ax - x)) / det, len = hypot(ex, ez); if (t < 3 || t > 13 || u < 0 || u > 1 || best && best.d <= t) continue; let nx = ez / len, nz = -ex / len; if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } best = { d: t, x: x + dx * t, z: z + dz * t, nx, nz, room: min(u, 1 - u) * len, square: -(nx * dx + nz * dz), i, sd, h: b.top }; } }
      return best && best.room > half && best.square > .8 ? best : null;
    }
    // the rows of a side in order, asked for the first good one from row a on
    const seek = (a, b, sd, half, deep, ok = () => true) => { for (let i = a; i < b; i++) { const q = wallAt(i, sd, half); if (!q || q.d - deep < 2.55) continue; const cx = q.x + q.nx * deep * .55, cz = q.z + q.nz * deep * .55; if (![-half * .8, 0, half * .8].every(k => free(cx + q.nz * k, cz - q.nx * k, .5)) || !ok(q)) continue; return q; } return null; };
    const put = (q, half, deep, h) => { const T = shaper(o, q.x, q.y = min(top(q.x + q.nx * .5, q.z + q.nz * .5), top(q.x + q.nx * deep, q.z + q.nz * deep)), q.z, q.yaw = atan2(q.nx, q.nz)); used.push([q.x + q.nx * .4, q.z + q.nz * .4, half + .5]); if (h) solids.push(solid([[-half, .02], [half, .02], [half, deep], [-half, deep]].map(([a, b]) => T.W(a, b)), q.y + h)); return T; };
    const out = (q, x, z) => ({ x: q.x + q.nx * z + q.nz * x, z: q.z + q.nz * z - q.nx * x });
    const door = q => !signs.some(v => hypot(v[0] - q.x, v[1] - q.z) < 1.3), rowAt = s => max(0, R.findIndex(r => r[4] >= s));
    // the brush shop with its writing table and the drying line, the seal cutter close by
    { const q = [-1, 1].map(sd => seek(rowAt(92), rowAt(230), sd, 1.9, 1.5)).filter(Boolean).sort((a, b) => a.i - b.i)[0]; if (q) {
      const T = put(q, 1.7, 1.45, .8); stand(T, 'brushes', 0, 0, 2.0); T.box(0, 0, 1.15, 2.2, .70, .56, DARKWOOD); T.box(0, .70, 1.15, 2.3, .04, .62, lin(0x7c2f28), LIT); T.box(-.1, .742, 1.17, .42, .004, .5, lin(0xf2ead8), LIT); T.box(.42, .74, 1.12, .2, .035, .28, BLACK, LIT); lathe(T, .74, .74, 1.1, [[.05, 0], [.055, .13]], 7, GLAZE[1]); for (let k = 0; k < 4; k++) T.box(.71 + k * .02, .84, 1.09 + (k & 1) * .02, .01, .16 + .02 * k, .01, WOOD, LIT);
      pic(T, CELL.ribbon, 0, .16, 1.445, 1.9, .38); T.box(0, 2.0, 1.36, 2.5, .02, .02, BLACK); for (const [k, x] of [[1, -.85], [0, 0], [2, .85]]) for (const s of [1, -1]) pic(T, CELL.sheet(k), x, 1.32, 1.36 + s * .012, .44, .66, s);
      Object.assign(spots, { write: { ...out(q, 0, 1.95), y: q.y, at: { ...out(q, -.1, 1.2), y: q.y + .78 }, master: { ...out(q, 1.55, .75), yaw: q.yaw }, q } }); } yield; }
    { const from = spots.write ? spots.write.q.i + 1 : rowAt(120), q = [-1, 1].map(sd => seek(from, from + 60, sd, 1.35, .95, door)).filter(Boolean).sort((a, b) => a.i - b.i)[0]; if (q) {
      const T = put(q, 1.1, .8, .8); stand(T, 'cards', 6, 3, 2.1); T.box(0, .745, .56, 1.9, .02, .34, lin(0x2a2f38), LIT); for (let k = 0; k < 11; k++) T.box((k / 10 - .5) * 1.7, .765, .5 + (k & 1) * .13, .075, .11 + .07 * hash(k, 3), .075, [lin(0x9db3a8), lin(0xc9b7a0), lin(0x6d7f78), lin(0xd7d2c6)][k % 4], LIT); pic(T, CELL.stones, 0, .28, .775, .95, .42);
      spots.seal = { ...out(q, 0, 1.3), y: q.y, at: { ...out(q, .1, .6), y: q.y + .86 }, q }; } yield; }
    // carts stand a step from the wall, their plate to the street
    for (const [s, sd, ice] of [[262, 1, 0], [165, -1, 1], [455, -1, 0]]) { const a = rowAt(s), q = seek(a, a + 30, sd, 1.4, 1.75, door) || seek(a, a + 30, -sd, 1.4, 1.75, door); if (!q) continue; const c = out(q, 0, 1.15), y = top(c.x, c.z), T = shaper(o, c.x, y, c.z, atan2(q.nx, q.nz)); cart(T, ice); used.push([c.x, c.z, 1.7]); solids.push(solid([[-.95, -.5], [.95, -.5], [.95, .5], [-.95, .5]].map(([u, v]) => T.W(u, v)), y + 1)); const spot = { ...out(q, -.2, 2.1), y, plate: { ...out(q, -.32, 1.2), y: y + 1.0 }, seller: { ...out(q, .1, .38), yaw: atan2(q.nx, q.nz) }, q }; if (ice) { spots.ice = spot; spot.tea = cold(); } else spots.carts.push(spot); yield; }
    // goods before the shops and boards on the walls
    let stands = 0, blades = 0; for (const sd of [-1, 1]) for (let i = rowAt(50), k = sd > 0 ? 5 : 0; i < n && stands < 40; i += 2) { const q = seek(i, min(n, i + 6), sd, 1.3, .95, door); if (!q) { i += 3; continue; } i = q.i; if (i >= rowAt(575)) break; const kd = KINDS[k++ % KINDS.length], T = put(q, 1.08, .78, .75); stand(T, kd[0], kd[1], k + (sd > 0 ? 40 : 0)); stands++; i += 1 + (hash(i, 9) * 2.2 | 0) + (i > rowAt(330) ? 4 : 0); if (stands === 22 && sd < 0) break; yield; }
    for (let i = rowAt(60), k = 0; i < n - 6 && blades < 34; i += 3) { const sd = k & 1 ? 1 : -1, q = wallAt(i, sd, .6); k++; if (!q || q.h < g.heightAt(q.x, q.z) + 7.5 || q.d < 3.4 || signs.some(v => hypot(v[0] - q.x, v[1] - q.z) < .9)) continue; { const T = shaper(o, q.x, top(q.x + q.nx, q.z + q.nz), q.z, atan2(q.nx, q.nz)), y = 3.5 + (k % 3) * .3; blade(T, k * 3 + (k >> 2), y); blades++; if (k % 5 < 3 && q.h > y + 4) { blade(T, k + 1, y + 1.62); blades++; } } yield; }
    // granite blocks to sit on, along the pale lines
    for (let i = rowAt(54), k = 0; i < n - 4 && spots.seats.length < 24; i += 8, k++) for (const sd of k & 1 ? [1, -1] : [-1, 1]) { const [x, z, ux, uz] = R[i], d = GAP + .85, px = x - uz * d * sd, pz = z + ux * d * sd; if ((sd > 0 ? RR : LL)[i] < d + 1.5 || !free(px, pz, .75)) continue; const y = top(px, pz), T = shaper(o, px, y, pz, atan2(-uz, ux) + PI / 2 + (sd > 0 ? 0 : PI)), yaw = atan2(uz * sd, -ux * sd); T.box(0, -.05, 0, .44, .47, 1.15, GRANITE.map(v => v * (.86 + .2 * hash(i, 5)))); used.push([px, pz, .8]); solids.push(solid([[-.22, -.57], [.22, -.57], [.22, .57], [-.22, .57]].map(([u, v]) => T.W(u, v)), y + .42)); spots.seats.push({ x: px, z: pz, y, yaw }); break; }
    yield;
    // the brush, and the banner over the mouth of the street
    { const [x, z] = BRUSH; let y = 1e9; for (let a = 0; a < 6; a++) y = min(y, top(x + sin(a) * 3.8, z + cos(a) * 3.8)); if (y < 1e8) { const yaw = .55; bigBrush(shaper(o, x, y, z, yaw)); solids.push(solid(Array.from({ length: 12 }, (_, i) => [x + sin(i / 12 * 2 * PI) * .8, z + cos(i / 12 * 2 * PI) * .8]), y + 7)); solids.push(solid(Array.from({ length: 16 }, (_, i) => [x + sin(i / 16 * 2 * PI) * 3.9, z + cos(i / 16 * 2 * PI) * 3.9]), y + .5)); spots.brush = { x, z, y }; for (let i = 0; i < 6; i++) { const a = 1.7 + i * .55; spots.seats.push({ x: x + sin(a) * 4.0, z: z + cos(a) * 4.0, y, yaw: a }); } } }
    { const i = rowAt(66), [x, z, ux, uz] = R[i], y = top(x, z) + 4.7, T = shaper(o, x, y, z, atan2(ux, uz)), a = min(LL[i], 6.4), b = min(RR[i], 6.4), w2 = min(7, a + b - 1); for (const s of [1, -1]) pic(T, CELL.banner, 0, 0, s * .01, w2, w2 / 11, s); for (const s of [1, -1]) T.box(s * (w2 / 2 + .5), w2 / 22, 0, 1.0, .015, .015, BLACK); } yield;

    const geo = new THREE.BufferGeometry(), nv = o.P.length / 3, org = R[n >> 1], A = (k, a, c, norm) => geo.setAttribute(k, new THREE.BufferAttribute(a, c, norm)), N8 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) N8[i * 4 + k] = Math.round(o.N[i * 3 + k] * 127); yield;
    const pos = new Float32Array(o.P); for (let i = 0; i < pos.length; i += 3) { pos[i] -= org[0]; pos[i + 2] -= org[1]; } A('position', pos, 3); A('normal', N8, 4, true); yield; A('uv', new Float32Array(o.U), 2); A('color', new Uint16Array(o.C.map(v => Math.round(max(0, min(1, v)) * 65535))), 3, true); yield; A('aG', new Int16Array(o.G.map(v => Math.round(max(-20, min(20, v)) * 1000))), 4);
    geo.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(o.I) : new Uint32Array(o.I), 1)); yield; geo.computeBoundingSphere();
    cv = document.createElement('canvas'); if (K.kept.sheet) sheetMod ||= yield import('./insadong-sheet.js').catch(() => null); yield* drawAtlas(cv, K.kept.sheet);
    return { geo, org, solids, stats: { tris: o.I.length / 3, paving, stands, blades, seats: spots.seats.length, carts: spots.carts.length } };
  }

  function show(on) {
    if (on === shown || on && !built) return; shown = on; const coll = G()?.streamer?.collider; if (listed.length) { coll?.removeExtra?.(listed); listed = []; }
    if (!on) {
      for (const f of folk.values()) f.leave?.();
      folk.clear(); mesh.removeFromParent(); return;
    }
    if (!mesh) { tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; uAtlas.value = tex; mesh = new THREE.Mesh(built.geo, material()); mesh.name = 'insadong-gil'; mesh.receiveShadow = true; mesh.position.set(built.org[0], 0, built.org[1]); }
    scene.add(mesh); coll?.addExtra?.(listed = built.solids.slice());
  }
  function pump() { if (dead || !job) return; const t0 = performance.now(); let r; do { r = job.next(job.back); job.back = undefined; } while (!r.done && !r.value?.then && performance.now() - t0 < 4); maxMs = max(maxMs, performance.now() - t0); if (r.value?.then) { r.value.then(v => { if (job) { job.back = v; pump(); } }); return; } if (!r.done) { setTimeout(pump, 12); return; } job = null; built = r.value; if (built) scene.userData.insadong = { ...built.stats, maxMs }; else { Object.assign(spots, { write: null, seal: null, carts: [], ice: null, seats: [] }); wait = performance.now() + 1500; } }

  // ---- people: the old master by the writing table and the hotteok seller, only while the player is close
  const folk = new Map();
  function person(k, spot, o, doing, open) {
    const P = st().pos, d = spot ? hypot(P.x - spot.x, P.z - spot.z) : 1e9, f = folk.get(k);
    if (d < 26 && open && !f) {
      const e = {}; folk.set(k, e);
      const forget = () => { if (folk.get(k) === e) folk.delete(k); };
      K.person({ ...o, x: spot.x, z: spot.z, yaw: spot.yaw, id: 'insadong-' + k }, e).then(A => {
        if (!A) return forget();
        if (dead || folk.get(k) !== e) return A.leave();
        e.A = A; A.home = spot.yaw; K.keepDoing(A, doing);
      }, forget);
    } else if (f && (d > 34 || !open)) { folk.delete(k); f.leave?.(); }
  }
  const act = (k, name) => folk.get(k)?.A?.d?.acts?.start(name, { side: 'R' });
  const openAt = (a, b) => { const h = K.hour(); return h >= a && h < b; };

  // ---- steam: soft puffs over the plates and over a hot hotteok in the hand, drawn only close by
  let steam = null, puffs = null, sc = null, time = 0;
  function steamAt(P) { for (const c of spots.carts) if (hypot(c.x - P.x, c.z - P.z) < 24) return c; const t = spots.ice; return t?.tea && hypot(t.x - P.x, t.z - P.z) < 24 ? t : null; }
  function steamStep(dt) {
    const P = st().pos, src = openAt(10, 21) ? steamAt(P) : null, on = !!src || !bun?.ice && bun?.deg > C.BURN - 8; if (!on) { if (steam) { K.drop(steam); steam = null; } return; } time += dt;
    if (!steam) { // 22 round puffs of 8 slices that always face the eye, clear at the rim: no picture and no points, those did not show in the game
      const geo = new THREE.BufferGeometry(), I = []; for (let i = 0; i < 22; i++) for (let k = 0; k < 8; k++) I.push(i * 9, i * 9 + 1 + k, i * 9 + 1 + (k + 1) % 8); geo.setIndex(I);
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(22 * 27), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(22 * 36), 4));
      steam = K.show(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide }))); steam.name = 'insadong-steam'; steam.frustumCulled = false; steam.renderOrder = 2; }
    const A = steam.geometry.attributes, p = A.position.array, c = A.color.array, o = src?.plate || P, E = G().camera.matrixWorld.elements, night = 1 - .65 * min(1, uGlow.value * 1.5); steam.position.set(o.x, o.y || 0, o.z);
    for (let i = 0; i < 22; i++) { const own = i >= 16, k = (time * (own ? .7 : .42) + i * .137) % 1, a = own ? (!bun?.ice && bun?.deg > C.BURN - 8 ? (bun.deg - C.BURN + 10) / 32 : 0) : src ? 1 : 0, b = own && bun ? bun.at : null, x = b ? b[0] - o.x : (hash(i, 1) - .5) * .55, y = b ? b[1] - (o.y || 0) + .04 : 0, z = b ? b[2] - o.z : (hash(i, 2) - .5) * .5; const X = x + sin(time * 1.3 + i) * .05 * k + k * (own ? .03 : .16), Y = y + k * (own ? .28 : .95), Z = z + cos(time + i * 2) * .05 * k, w = (own ? .05 : .13) + k * (own ? .06 : .2);
      for (let q = 0; q < 9; q++) { const n = (i * 9 + q) * 3, m = (i * 9 + q) * 4, u = q ? cos(q * PI / 4) * w : 0, v = q ? sin(q * PI / 4) * w : 0; p[n] = X + E[0] * u + E[4] * v; p[n + 1] = Y + E[1] * u + E[5] * v; p[n + 2] = Z + E[2] * u + E[6] * v; c[m] = c[m + 1] = c[m + 2] = night; c[m + 3] = q ? 0 : a * sin(PI * min(1, k * 1.05)) * (own ? .45 : .6); } }
    A.position.needsUpdate = A.color.needsUpdate = true;
  }

  // ---- a hotteok in the right hand
  let bun = null, hand = null;
  const wrist = () => { const p = G().getPerson?.(); if (!p) return null; if (hand?.p === p && hand.R?.parent) return hand; hand = { p }; p.traverse(b => { if (b.name === 'WristR') hand.R = b; else if (b.name === 'LowerArmR') hand.E = b; }); return hand; };
  function bunModel(left) { const S = K.shapes(); S.at(0, 0, 0); S.post(0xf3ece0, 0, -.045, 0, .036, .05, .07, 10); for (let i = 0; i < left; i++) { const a = i / C.BITES * 5.6 + .4; S.add(new THREE.CylinderGeometry(.056, .053, .017, 5, 1, false, a, 5.6 / C.BITES), i & 1 ? 0xb5722f : 0xc4853c, 0, .04, 0, { rx: 1.25 }); } if (left < C.BITES) S.add(new THREE.SphereGeometry(.014, 6, 4), 0x5a2c0e, 0, .04, .008); const m = S.mesh('insadong-hotteok', { shadow: false, roughness: .55, side: THREE.DoubleSide }); m.geometry.translate(m.position.x, m.position.y, m.position.z); return m; }
  function coneModel(left) { const S = K.shapes(), k = left / C.BITES; S.at(0, 0, 0); S.add(new THREE.CylinderGeometry(.031, .006, .11, 8), 0xc98f4c, 0, -.01, 0); if (k > .2) { S.add(new THREE.CylinderGeometry(.030, .036, .03, 9), 0xf4ecda, 0, .06, 0); S.add(new THREE.ConeGeometry(.032, .02 + .06 * k, 9), 0xf4ecda, 0, .08 + .03 * k, 0); } const m = S.mesh('insadong-ice', { shadow: false, roughness: .6 }); m.geometry.translate(m.position.x, m.position.y, m.position.z); return m; }
  function cupModel(left) { const S = K.shapes(); S.at(0, 0, 0); S.post(0xeee8dc, 0, -.045, 0, .030, .043, .085, 12); S.add(new THREE.CylinderGeometry(.041, .041, .002, 12), 0x5a1f12, 0, .0415, 0); if (left > 2) for (const [x, z] of [[-.012, .01], [.016, -.008]]) S.add(new THREE.SphereGeometry(.006, 5, 3), 0xe9d9b0, x, .044, z); const m = S.mesh('insadong-tea', { shadow: false, roughness: .4 }); m.geometry.translate(m.position.x, m.position.y, m.position.z); return m; }
  // A hand can finish after a teleport. Only charge for a snack actually received
  // in this visit, before attaching its mesh, hand pose and any hot food button.
  async function receive(c, kind, hold, short) {
    const current = visitor(K), valid = () => !dead && current() && K.onFoot() &&
      hypot(c.x - st().pos.x, c.z - st().pos.z) < 2.9;
    if (!valid()) return false;
    const at = { x:c.plate.x, y:c.plate.y + (kind === 'ice' ? .15 : .1), z:c.plate.z };
    const move = { away:.8, hand:'cup', palm:[-.3,-.9,0], hold };
    if (kind === 'hotteok') { act('hotteok', 'give'); move.sound = 'sizzle'; move.gain = .18; }
    if (!await (G().hands?.do('use_at', at, move) ?? true) || !valid()) return false;
    if (!await K.pay(PRICE[kind], valid)) {
      if (valid()) short();
      return false;
    }
    return valid();
  }
  async function buyTea(c) { if (busy || bun) return; busy = true; try {
    if (!await receive(c, 'tea', .3, () => K.say('찻값이 모자라요. {w}원입니다.', { w: PRICE.tea.toLocaleString() }))) return;
    cue('puddle', .1); cue('card_pay', .25); bun = { tea: 1, deg: C.HOT, left: C.BITES, at: [c.x, c.y + 1.2, c.z], burnt: 0, t: 0, rest: 0 }; drawBun(); G().hands?.carry?.('cup'); K.say('대추차 한 잔이 손을 녹입니다. 불어 식히거나, 돌에 앉아 천천히 마셔 보세요.'); face(); } finally { busy = false; } }
  function sip() { // hot tea burns like the syrup does
    const how = C.bite(bun.deg); G().hands?.react?.('sip', { seconds: 1.3 }); if (how === 'burn') { bun.burnt++; bun.deg -= 9; G().hands?.react?.('surprise', { seconds: 1.3 }); K.say('앗, 혀를 데겠어요! 호호 불어 가며 마셔요.'); shake(); face(); return; }
    bun.left--; cue('puddle', .05); if (bun.left > 0) { if (bun.left === C.BITES - 1) K.say(how === 'cold' ? '식은 대추차도 진하고 달아요.' : '진하고 달아요. 가슴까지 따뜻해집니다.'); return; }
    const sat = bun.sat; endBun(); K.reward(sat ? 25 : 12); K.say(sat ? '돌에 앉아 거리를 보며 한 잔을 다 비웠어요. 이런 게 인사동이지요.' : '한 잔을 다 비웠어요. 손끝이 따뜻합니다.');
  }
  async function buyIce(c) { if (busy || bun) return; busy = true; try {
    if (!await receive(c, 'ice', .2, () => K.say('아이스크림 값이 모자라요. {w}원입니다.', { w: PRICE.ice.toLocaleString() }))) return;
    cue('card_pay', .25); bun = { ice: 1, deg: 50, left: C.BITES, at: [c.x, c.y + 1.2, c.z], burnt: 0, t: 0 }; drawBun(); G().hands?.carry?.('cup'); } finally { busy = false; } }
  function lick() { bun.left--; G().hands?.react?.('snack', { seconds: 1.6 }); cue('step_snow', .08, undefined, undefined, { rate: 1.9 }); if (bun.left > 0) { drawBun(); if (bun.left === C.BITES - 2) { const m = K.kst().getUTCMonth(); K.say(m > 10 || m < 2 ? '이가 시려요! 그래도 겨울에 먹는 아이스크림은 천천히 녹네요.' : '달고 시원해요. 녹기 전에 얼른!'); if (m > 10 || m < 2) { shake(); G().hands?.react?.('warm', { seconds: 1.6 }); } } return; } endBun(); K.reward(10); K.say('콘 끝까지 바삭하게 다 먹었어요.'); }
  function drawBun() { const old = bun.o; bun.o = K.show(bun.tea ? cupModel(bun.left) : bun.ice ? coneModel(bun.left) : bunModel(bun.left)); if (old) K.drop(old); }
  function endBun() { if (!bun) return; if (bun.o) K.drop(bun.o); bun = null; G().hands?.carry?.(null); bar?.remove(); bar = null; }
  async function buy(c) {
    if (busy || bun) return; busy = true;
    try {
      if (!await receive(c, 'hotteok', .35, () => K.say('호떡 값이 모자라요. {w}원입니다.', { w: PRICE.hotteok.toLocaleString() }))) return;
      cue('card_pay', .25);
      bun = { deg: C.HOT, left: C.BITES, at: [c.x, c.y + 1.2, c.z], burnt: 0, t: 0 }; drawBun(); G().hands?.carry?.('cup'); K.say('뜨거워요! 속에 든 설탕물이 펄펄 끓습니다. 호호 불어 식혀 드세요.'); face(); } finally { busy = false; }
  }
  let bar = null, barS = '';
  function face() { // two small buttons while it is too hot to be sensible: E blows, this one bites anyway
    const want = bun && C.bite(bun.deg) === 'burn' && K.onFoot(); if (!want) { bar?.remove(); bar = null; return; } if (bar) return; bar = document.createElement('button'); bar.type = 'button'; bar.id = 'insa-bite'; bar.textContent = '🔥 ' + (bun.tea ? L('그냥 마시기') : L('그냥 베어 물기')); bar.style.cssText = 'position:fixed;left:50%;bottom:calc(196px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:41;min-height:44px;padding:8px 16px;border:1px solid #ffffff40;border-radius:22px;background:#3a1a10d9;color:#ffe9c9;font:600 14px system-ui;cursor:pointer'; for (const e of ['pointerdown', 'touchstart', 'mousedown']) bar.addEventListener(e, q => q.stopPropagation()); bar.onclick = e => { e.stopPropagation(); bar.blur(); bite(); }; document.body.append(bar); }
  function puff() { if (busy || !bun) return; bun.deg = C.blow(bun.deg); G().hands?.react?.('sip', { seconds: .9 }); cue('wind', .12, undefined, undefined, { dur: .55, rate: 1.8, lp: 1800 }); if (C.bite(bun.deg) !== 'burn') K.say(bun.tea ? '마시기 좋게 식었어요.' : '딱 좋게 식었어요. 이제 한 입!'); face(); }
  function bite() {
    if (busy || !bun) return; if (bun.ice) return lick(); if (bun.tea) return sip(); const how = C.bite(bun.deg); bun.left--; G().hands?.react?.('snack', { seconds: 1.6 });
    if (how === 'burn') { bun.burnt++; bun.deg -= 9; bun.left++; cue('sizzle', .1, undefined, undefined, { dur: .4 }); G().hands?.react?.('surprise', { seconds: 1.3 }); K.say(bun.burnt > 1 ? '앗 뜨거워! 입천장이 데겠어요. 조금만 더 기다려요.' : '앗 뜨거워! 꿀 같은 설탕물이 흘러나왔어요.'); shake(); face(); return; }
    cue('step_snow', .16, undefined, undefined, { rate: 1.5 }); if (bun.left > 0) { drawBun(); if (bun.left === C.BITES - 1) K.say(how === 'cold' ? '식어서 조금 딱딱하지만 고소해요.' : '겉은 바삭, 속은 계피 설탕과 씨앗이 가득!'); return; }
    const good = how === 'good' && !bun.burnt; endBun(); K.kept.hotteok = (K.kept.hotteok || 0) + 1; K.save(); K.reward(good ? 25 : 12); K.say(good ? '손끝까지 따뜻해졌어요. 하나도 데지 않고 다 먹었네요!' : '다 먹었어요. 손가락에 묻은 설탕까지 싹싹!');
  }
  let shakeT = 0; const shake = () => { shakeT = .35; };
  function bunStep(dt) { if (!bun) return; if (st().mode !== 'walk' || G().interact?.inside) { endBun(); return; } bun.t += dt; if (bun.tea && st().seat && !busy) { bun.sat = 1; if (C.bite(bun.deg) !== 'burn' && (bun.rest += dt) > 3.2) { bun.rest = 0; sip(); if (!bun) return; } else if (C.bite(bun.deg) === 'burn' && (bun.rest += dt) > 2.2) { bun.rest = 0; puff(); } } if (!bun.ice) bun.deg = C.cool(bun.deg, dt * (hypot(G().velVec?.x || 0, G().velVec?.z || 0) < .3 ? 1 : 1.25), 3); if (bun.o) { const h = wrist(), P = st().pos, y = st().yaw; if (h?.R && h.E) { h.R.updateWorldMatrix(true, false); const a = h.R.matrixWorld.elements, b = h.E.matrixWorld.elements, l = hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) || 1; for (let i = 0; i < 3; i++) bun.at[i] = a[12 + i] + (a[12 + i] - b[12 + i]) / l * .09; bun.at[1] += .035; } else { bun.at[0] = P.x + sin(y) * .35 - cos(y) * .2; bun.at[1] = P.y + 1.15; bun.at[2] = P.z + cos(y) * .35 + sin(y) * .2; } shakeT = max(0, shakeT - dt); bun.o.position.set(bun.at[0], bun.at[1] + sin(shakeT * 60) * .02 * shakeT, bun.at[2]); bun.o.rotation.y = y; } if (bar && C.bite(bun.deg) !== 'burn') { face(); K.say(bun.tea ? '마시기 좋게 식었어요.' : '딱 좋게 식었어요. 이제 한 입!'); } }

  // ---- brush and knife. The body stands at the table while the hands are busy.
  async function sit(point, run) {
    const s = st(), current = visitor(K);
    if (!current() || !await (G().hands?.do('use_at', point, { away:.6, hold:.15, palm:[-.3,-.9,0] }) ?? true)) return null;
    if (!current() || !K.onFoot()) return null;
    const hold = () => { if (s.seat !== hold) return false; G().velVec?.set(0, 0, 0); return true; };
    hold.doing = { do:'prep', side:'R', still:true, arg:{ height:.8 } };
    s.seat = hold;
    const hud = document.body.classList;
    hud.add('insa-on');
    try {
      sheetMod ||= await import('./insadong-sheet.js');
      return current() && s.seat === hold ? await run(sheetMod) : null;
    } finally {
      hud.remove('insa-on');
      if (s.seat === hold) s.seat = null;
    }
  }
  /** left without a finished piece: the shop gives the money back */
  const back = async won => { (await G().ensureQuests?.().catch(() => null))?.addWon?.(won); K.say('그만두었어요. {w}원은 돌려받았습니다.', { w: won.toLocaleString() }); };
  const day = () => K.kst().toISOString().slice(0, 10);
  function redrawSheet() { if (!cv || !sheetMod || !K.kept.sheet) return; const g = cv.getContext('2d'); sheetMod.drawSheet(g, ...CELL.sheet(0).slice(0, 3), K.kept.sheet); if (tex) tex.needsUpdate = true; }
  async function writeIt() {
    if (busy) return; busy = true; try { if (!await K.pay(PRICE.sheet)) { K.say('종이 값이 모자라요. 한 장에 {w}원입니다.', { w: PRICE.sheet.toLocaleString() }); return; } act('master', 'nod');
      const v = await sit(spots.write.at, S => S.write(L, C.unpackSeal(K.kept.seal), K.signal)); if (!v) return void back(PRICE.sheet); if (dead) return; const first = K.kept.wrote !== day(); K.kept.sheet = v; K.kept.wrote = day(); K.kept.sheets = (K.kept.sheets || 0) + 1; K.save(); redrawSheet(); K.fun(); K.reward(first ? 40 : 10); act('master', 'clap'); K.say(v.at ? '내 글씨가 가게 앞 줄에 걸렸어요. 다음에 와도 그대로 있습니다.' : '내 글씨가 가게 앞 줄에 걸렸어요. 이름 도장을 새겨 오면 낙관도 찍을 수 있습니다.'); } catch (e) { console.warn('[insadong]', e); } finally { busy = false; }
  }
  async function carveIt() {
    if (busy) return; busy = true; try { if (!await K.pay(PRICE.seal)) { K.say('도장 돌 값이 모자라요. {w}원입니다.', { w: PRICE.seal.toLocaleString() }); return; } const N = G().npc?.life?.n || (typeof G().npc === 'function' ? G().npc()?.life?.n : null);
      const cells = await sit(spots.seal.at, S => S.carve(L, N?.displayName, K.signal)); if (!cells) return void back(PRICE.seal); if (dead) return; const first = !K.kept.seal; K.kept.seal = C.packSeal(cells); K.save(); K.fun(); K.reward(first ? 60 : 15); K.say('세상에 하나뿐인 이름 도장이 생겼어요. 붓글씨를 쓰면 끝에 찍을 수 있습니다.'); } catch (e) { console.warn('[insadong]', e); } finally { busy = false; }
  }

  const keyOf = { write: {}, seal: {}, bun: {} };
  function seats(x, z, out) {
    for (const s of spots.seats) { const d = hypot(s.x - x, s.z - z); if (d < 1.25) out.push({ kind: 'seat', s, x: s.x, z: s.z, y: s.y, yaw: s.yaw, seatHeight: .42, d, r: 1.25, low: 1, icon: '🪨', label: L('돌에 앉아 쉬기') }); }
  }
  function near(x, z, out) {
    if (!shown || busy) return; const add = (s, p, r, icon, label, run, low = -1) => { const d = hypot(p.x - x, p.z - z); if (d < r + 1) out.push({ kind: 'visit', s, x: p.x, z: p.z, d, r, low, icon, label: label(), run }); };
    if (bun) { const b = C.bite(bun.deg); if (bun.tea) { const n = out.length; seats(x, z, out); if (out.length > n) return; } out.push({ kind: 'visit', s: keyOf.bun, x, z, d: 0, r: 2, low: -1, icon: b === 'burn' ? '💨' : bun.tea ? '🍵' : bun.ice ? '🍦' : '🥞', label: b === 'burn' ? L('호호 불기') : bun.tea ? L('한 모금 마시기') : L('한 입 베어 물기'), run: b === 'burn' ? puff : bite }); return; }
    if (spots.write && openAt(10, 21)) add(keyOf.write, spots.write, 1.7, '🖌️', () => K.L('붓글씨 쓰기 ({w}원)', { w: PRICE.sheet.toLocaleString() }), writeIt);
    if (spots.seal && openAt(10, 21)) add(keyOf.seal, spots.seal, 1.6, '🔖', () => K.L('이름 도장 새기기 ({w}원)', { w: PRICE.seal.toLocaleString() }), carveIt);
    if (openAt(10, 21)) for (const c of spots.carts) add(c, c, 1.9, '🥞', () => K.L('뜨거운 호떡 사기 ({w}원)', { w: PRICE.hotteok.toLocaleString() }), () => buy(c));
    if (spots.ice && openAt(10, 21)) add(spots.ice, spots.ice, 1.9, spots.ice.tea ? '🍵' : '🍦', () => spots.ice.tea ? K.L('뜨거운 대추차 사기 ({w}원)', { w: PRICE.tea.toLocaleString() }) : K.L('아이스크림 사기 ({w}원)', { w: PRICE.ice.toLocaleString() }), () => spots.ice.tea ? buyTea(spots.ice) : buyIce(spots.ice));
    seats(x, z, out);
  }
  function step(dt) {
    if (dead) return; bunStep(dt); if (shown) steamStep(dt); for (const f of folk.values()) if (f.A) { const P = st().pos, d = hypot(P.x - f.A.x, P.z - f.A.z); f.A.yaw += (sin(atan2(P.x - f.A.x, P.z - f.A.z) - f.A.home) * (d < 5 ? .35 : 0) - (f.A.yaw - f.A.home)) * min(1, dt * 3); f.A.step(dt); }
    if ((tickT -= dt) > 0) return; tickT = .5; const g = G(), p = g.st?.pos, sr = g.streamer; if (!p || !sr?.collider?.roadAt || !sr.roadsOfChunk) return;
    let d = 1e9; for (let i = 0; i < R.length; i += 6) d = min(d, hypot(p.x - R[i][0], p.z - R[i][1])); if (!built && !job && performance.now() > wait) { job = build(); setTimeout(pump, 0); } show(!!built && d < SHOW); if (!shown) return;
    if (sr.mats?.road?.emissive) uFill.value.copy(sr.mats.road.emissive); lamp ||= scene.getObjectByName?.('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0;
    const open = openAt(10, 21); person('master', spots.write?.master, { age: 68, body: 'm' }, 'polite', open); person('hotteok', spots.carts.find(c => hypot(c.x - p.x, c.z - p.z) < 34)?.seller, { age: 54, body: 'f' }, 'prep', open); face();
  }
  function dispose() { dead = true; job = null; endBun(); if (shown) show(false); K.clear(); built?.geo.dispose(); mesh?.material.dispose(); tex?.dispose(); }
  function destination() {
    if (dead || !shown || busy) return null;
    const p = st().pos, out = [];
    if (bun) {
      near(p.x, p.z, out);
      return out.length ? { x: p.x, z: p.z, r: 1, label: out[0].label } : null;
    }
    const closest = list => list.reduce((a, b) => !a || hypot(p.x - b.x, p.z - b.z) < hypot(p.x - a.x, p.z - a.z) ? b : a, null);
    // The live street builder may omit individual stalls. Never guide to a fallback building.
    const { write, seal, ice, carts } = spots, k = K.kept;
    const shop = openAt(10, 21) && ((!k.sheet && write) || (!k.seal && seal) || (!k.hotteok && closest(carts)) || ice || write || seal || closest(carts));
    if (shop) {
      near(shop.x, shop.z, out);
      const a = out.find(v => v.kind === 'visit' && v.d < .01);
      return a ? { x: shop.x, z: shop.z, r: a.r, label: a.label } : null;
    }
    const s = closest(spots.seats);
    return s ? { x: s.x + .8 * sin(s.yaw), z: s.z + .8 * cos(s.yaw), r: .4, label: L('돌에 앉아 쉬기') } : null;
  }
  return { destination, near, step, dispose, spots, get mesh() { return mesh; }, get stats() { return scene.userData.insadong; }, get bun() { return bun; }, buy, buyTea, buyIce, puff, bite, writeIt, carveIt, redrawSheet };
}

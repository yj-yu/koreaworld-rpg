// Pictures of Garosu-gil: one sheet for everything still (colour and glow), one for glass and lamps, and the small one that is painted while playing.
//   All names, pictures and patterns are invented. No real shop, brand or artwork.
import { sheet } from './shapes.js';
const F = '"Pretendard","Noto Sans KR",sans-serif', { sin, cos, PI, floor } = Math, W = 1024;
let seed = 7; const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (a - b) * (seed / 2147483647); };
const at = (x, y, w, h, s = W, i = 1) => [(x + i) / s, 1 - (y + h - i) / s, (x + w - i) / s, 1 - (y + i) / s];
export const SIGNS = [['MORU', 0], ['오후 세시', 1], ['LANE 57', 0], ['소소옥', 2], ['atelier noon', 3], ['여백', 0], ['봄날의 온도', 1], ['DANHA', 3], ['온도 COFFEE', 2], ['무늬상점', 1], ['HEUM', 0], ['가로수 마당', 2]];
// cells of the still sheet
export const C = {
  room: i => at(i % 3 * 341, (i / 3 | 0) * 214, 340, 212), up: i => at(i * 258, 430, 256, 128),
  brick: at(516, 430, 128, 128), stone: at(646, 430, 128, 128), wood: at(776, 430, 128, 128), wall: at(906, 430, 116, 128),
  sign: i => at(i % 4 * 256, 562 + (i / 4 | 0) * 50, 252, 48), lease: i => at(i * 112, 716, 110, 150), menu: at(224, 716, 110, 150),
  face: i => at(336 + i * 102, 716, 100, 130), look: i => at(540 + i * 112, 716, 110, 150), rings: at(764, 716, 200, 60), paper: at(764, 780, 200, 86),
  flower: i => at(4 + i * 92, 872, 90, 138, W, 2), bush: at(284, 872, 138, 138, W, 2), leaves: at(426, 872, 138, 138, W, 2), grate: at(568, 872, 138, 138), slab: at(710, 872, 138, 138), price: at(852, 872, 60, 40), glow: at(920, 880, 16, 16), cards: at(852, 920, 160, 90),
};
// cells of the glass sheet (512)
export const T = { glass: at(0, 0, 126, 126, 512), wrap: at(130, 0, 126, 254, 512), net: at(260, 0, 250, 250, 512), neon: at(0, 260, 254, 100, 512), pool: at(260, 256, 126, 126, 512), steam: at(390, 256, 60, 120, 512) };
const words = (g, s, px, x, y, col, w, weight = 700, face = F) => { g.fillStyle = col; g.font = `${weight} ${px}px ${face}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const speck = (g, x, y, w, h, n, dark, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? dark : '255,255,255'},${rnd(a)})`; g.fillRect(x + rnd(w), y + rnd(h), rnd(3, 1), rnd(3, 1)); } };

// a room seen from the pavement: ceiling, back wall, floor, lamps and what is sold. k: 0 coats, 1 bags and shoes, 2 small things, 3 cafe, 4 furniture, 5 empty
export function room(g, X, Y, w, h, k, lit = 1) {
  g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  const base = [['#cfc6ba', '#b3a28e', '#efe9df'], ['#b9bdb8', '#8c8a83', '#e3e4df'], ['#d9cec6', '#a99a90', '#f3ece6'], ['#8a6f58', '#5f4a3a', '#a58e77'], ['#c8c3b4', '#94826c', '#e6e1d4'], ['#8f8d88', '#6e6b66', '#a6a49f']][k];
  const x0 = w * .14, x1 = w * .86, y0 = h * .2, y1 = h * .74, poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill(); };
  poly(base[2], [0, 0], [w, 0], [x1, y0], [x0, y0]); poly(base[1], [0, h], [w, h], [x1, y1], [x0, y1]); box(g, x0, y0, x1 - x0, y1 - y0, base[0]);
  g.globalAlpha = .82; poly(base[0], [0, 0], [x0, y0], [x0, y1], [0, h]); poly(base[0], [w, 0], [x1, y0], [x1, y1], [w, h]); g.globalAlpha = 1;
  const sh = g.createLinearGradient(0, y0, 0, y1); sh.addColorStop(0, 'rgba(0,0,0,.05)'); sh.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = sh; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const cloth = ['#3a3d42', '#c9b79a', '#7a6a58', '#e8e1d3', '#5b6470', '#8b4a3c', '#a9a48f', '#23262b'];
  const rail = (a, b, y, len) => { box(g, a, y, b - a, 2, '#26272a'); for (let x = a + 3; x < b - 6; x += 6.5) { const c = cloth[floor(rnd(8))], l = len * rnd(1, .72); box(g, x, y + 2, 6, l, c); box(g, x + 4.5, y + 3, 1.5, l - 1, 'rgba(0,0,0,.3)'); } };
  const shelf = (a, b, y, f) => { box(g, a, y, b - a, 3, '#4a4038'); box(g, a, y + 3, b - a, 4, 'rgba(0,0,0,.25)'); for (let x = a + 4; x < b - 10; x += f(x, y) + 5); };
  if (k === 0) { rail(x0 + 8, w * .42, h * .33, h * .3); rail(w * .56, x1 - 8, h * .33, h * .32); box(g, w * .455, h * .3, w * .075, h * .42, '#e9e4da'); box(g, w * .462, h * .32, w * .06, h * .38, '#a8b2b5'); box(g, w * .34, h * .76, w * .32, h * .06, '#6b5747'); for (let i = 0; i < 7; i++) box(g, w * .36 + i * w * .04, h * (.735 - .01 * (i % 3)), w * .034, h * .03, cloth[i]); }
  if (k === 1) for (let r = 0; r < 4; r++) shelf(x0 + 8, x1 - 8, h * (.34 + r * .12), (x, y) => { const s = rnd(16, 9); g.fillStyle = cloth[floor(rnd(8))]; if (r % 2) { g.fillRect(x, y - s * .75, s, s * .75); g.strokeStyle = '#2a2522'; g.lineWidth = 1.2; g.beginPath(); g.arc(x + s / 2, y - s * .75, s * .28, PI, 0); g.stroke(); } else { g.beginPath(); g.ellipse(x + s / 2, y - 3, s / 2, 3, 0, 0, 7); g.fill(); g.fillRect(x, y - 7, s * .4, 6); } return s; });
  if (k === 2) { for (let r = 0; r < 3; r++) shelf(x0 + 6, x1 - 6, h * (.36 + r * .15), (x, y) => { const s = rnd(8, 4), t = rnd(18, 9); box(g, x, y - t, s, t, ['#d8c3b4', '#a7b3a2', '#f1ece3', '#8d6f61', '#c7a86a'][floor(rnd(5))]); box(g, x + 1, y - t - 3, s - 2, 3, '#4b4540'); return s; }); box(g, w * .3, h * .72, w * .4, h * .2, '#efe8de'); box(g, w * .3, h * .72, w * .4, 4, '#b79f88'); }
  if (k === 3) { box(g, x0, h * .56, w * .5, h * .2, '#3e2f26'); box(g, x0, h * .55, w * .5, 4, '#b98f62'); box(g, x0 + 14, h * .46, 34, h * .09, '#9a9c9c'); box(g, x0 + 58, h * .47, 40, h * .08, '#d7dfe0'); for (let i = 0; i < 14; i++) box(g, x0 + 12 + i * 9, h * .37, 6, 8, i % 3 ? '#e9e2d6' : '#a55f42'); box(g, x0 + 8, h * .41, w * .42, 3, '#2b211b'); for (let i = 0; i < 3; i++) { const x = w * (.68 + i * .08); box(g, x, h * .66, w * .06, 3, '#2b211b'); box(g, x + 8, h * .66, 2, h * .14, '#2b211b'); } box(g, w * .7, h * .28, w * .1, h * .16, '#2c2b29'); for (let i = 0; i < 4; i++) box(g, w * .715, h * (.31 + i * .03), w * .07, 1.5, '#cfc7b8'); }
  if (k === 4) { box(g, w * .22, h * .58, w * .3, h * .13, '#6f7a70'); box(g, w * .2, h * .5, w * .34, h * .1, '#7f8a80'); box(g, w * .23, h * .71, 4, 9, '#3c2d22'); box(g, w * .5, h * .71, 4, 9, '#3c2d22'); box(g, w * .63, h * .4, w * .15, h * .32, '#9b7550'); box(g, w * .64, h * .5, w * .13, 2, '#5b422c'); box(g, w * .3, h * .3, w * .09, h * .12, '#efe9dc'); g.fillStyle = '#a4553e'; g.beginPath(); g.arc(w * .345, h * .36, 9, 0, 7); g.fill(); box(g, w * .4, h * .8, w * .24, 5, '#b98f62'); }
  if (k === 5) { speck(g, 0, 0, w, h, 500, '30,30,28', .16); box(g, w * .3, h * .62, w * .12, h * .12, '#8b7a63'); box(g, w * .62, h * .3, 3, h * .44, '#4a4846'); g.strokeStyle = '#3a3836'; g.beginPath(); g.moveTo(w * .5, 0); g.bezierCurveTo(w * .52, h * .2, w * .46, h * .25, w * .5, h * .34); g.stroke(); }
  if (k !== 5 && lit) for (let i = 0; i < 6; i++) { const x = w * (.18 + i * .128), y = h * (k === 3 ? .24 : .11); if (k === 3) { box(g, x, 0, 1, y, '#1d1814'); } const q = g.createRadialGradient(x, y, 0, x, y, 20); q.addColorStop(0, 'rgba(255,240,205,1)'); q.addColorStop(.2, 'rgba(255,226,170,.8)'); q.addColorStop(1, 'rgba(255,215,150,0)'); g.fillStyle = q; g.fillRect(x - 20, y - 20, 40, 40); const p = g.createLinearGradient(0, y0, 0, y1); p.addColorStop(0, 'rgba(255,225,170,.32)'); p.addColorStop(1, 'rgba(255,225,170,0)'); poly(p, [x - 6, y0], [x + 6, y0], [x + 26, y1], [x - 26, y1]); }
  if (!lit) { g.fillStyle = 'rgba(18,20,26,.62)'; g.fillRect(0, 0, w, h); }
  g.restore();
}
const leaf = (g, x, y, r, c, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, r * .9); g.quadraticCurveTo(-r * .2, 0, -r, -r * .35); g.quadraticCurveTo(-r * .5, -r, 0, -r * .6); g.quadraticCurveTo(r * .5, -r, r, -r * .35); g.quadraticCurveTo(r * .2, 0, 0, r * .9); g.fill(); g.restore(); };
function still(g) {
  seed = 11; g.clearRect(0, 0, W, W);
  for (let i = 0; i < 6; i++) room(g, i % 3 * 341, (i / 3 | 0) * 214, 340, 212, i);
  for (let i = 0; i < 2; i++) { // upper windows from below: ceiling, lamps, a rail of clothes or a blind
    const x = i * 258, y = 430; const q = g.createLinearGradient(0, y, 0, y + 128); q.addColorStop(0, i ? '#d9cfbf' : '#cfd2cf'); q.addColorStop(1, i ? '#6f6253' : '#5a6064'); g.fillStyle = q; g.fillRect(x, y, 256, 128);
    for (let k = 0; k < 5; k++) { box(g, x + 14 + k * 50, y + 18 + (k % 2) * 6, 30, 4, '#fff6df'); } box(g, x, y + 70, 256, 2, '#2e2c2a');
    for (let k = 0; k < 26; k++) box(g, x + 8 + k * 9.4, y + 72, 8, 56, i ? ['#c9b79a', '#8b4a3c', '#e8e1d3', '#5b6470'][k * 7 % 4] : ['#33363b', '#8d8f8c', '#d9d7d0'][k * 5 % 3]);
    if (i) for (let k = 0; k < 3; k++) box(g, x + 30 + k * 80, y + 44, 26, 84, '#efe7da');
  }
  { const x = 516, y = 430; box(g, x, y, 128, 128, '#8d8278'); for (let r = 0; r < 32; r++) for (let c = -1; c < 12; c++) { const v = rnd(20, -20) | 0, a = x + c * 10.667 + (r % 2) * 5.333, u = Math.max(x, a), e = Math.min(x + 128, a + 9.9); if (e > u) box(g, u, y + r * 4, e - u, 3.3, `rgb(${134 + v},${76 + v * .7 | 0},${60 + v * .6 | 0})`); } speck(g, x, y, 128, 128, 700, '40,20,14', .2); }
  { const x = 646, y = 430; box(g, x, y, 128, 128, '#a09e99'); speck(g, x, y, 128, 128, 1500, '60,60,60', .1); g.strokeStyle = 'rgba(50,50,50,.45)'; g.strokeRect(x + .5, y + .5, 127, 127); for (const [a, b] of [[24, 24], [104, 24], [24, 104], [104, 104]]) { g.fillStyle = '#6a6864'; g.beginPath(); g.arc(x + a, y + b, 2.6, 0, 7); g.fill(); } }
  { const x = 776, y = 430; for (let i = 0; i < 8; i++) { const v = rnd(22, -14) | 0; box(g, x, y + i * 16, 128, 15, `rgb(${136 + v},${104 + v},${74 + v})`); box(g, x, y + i * 16 + 15, 128, 1, '#3c2e22'); for (let k = 0; k < 9; k++) box(g, x + rnd(90), y + i * 16 + rnd(14), rnd(38, 12), 1, 'rgba(60,40,24,.2)'); } }
  { const x = 906, y = 430; box(g, x, y, 116, 128, '#dcd9d1'); speck(g, x, y, 116, 128, 900, '110,106,98', .06); for (let i = 0; i < 9; i++) { const a = x + rnd(112), q = g.createLinearGradient(0, y, 0, y + 128); q.addColorStop(0, 'rgba(120,114,104,.16)'); q.addColorStop(1, 'rgba(120,114,104,0)'); g.fillStyle = q; g.fillRect(a, y, rnd(5, 1), 128); } }
  SIGNS.forEach(([s, k], i) => { const x = i % 4 * 256, y = 562 + (i / 4 | 0) * 50; box(g, x, y, 254, 50, ['#17181a', '#e7e2d7', '#3a2a20', '#cfcac0'][k]); g.save(); if ('letterSpacing' in g) g.letterSpacing = /[A-Za-z]{4}/.test(s) ? '5px' : '3px'; words(g, s, 28, x + 127, y + 26, ['#f7f2e6', '#2b2926', '#f3dfbf', '#26262a'][k], 236, k === 3 ? 400 : 700, k === 3 || k === 1 ? 'Georgia,"Nanum Myeongjo",serif' : F); g.restore(); });
  for (let i = 0; i < 2; i++) { const x = i * 112; box(g, x, 716, 110, 150, i ? '#f4f1e8' : '#e9c74a'); words(g, '임대', 44, x + 55, 750, i ? '#b3261e' : '#1c1c1c', 100, 900); words(g, i ? '1층 전체 85평' : '점포 1, 2층', 14, x + 55, 790, '#222', 100); words(g, '권리금 없음', 13, x + 55, 812, '#222', 100); words(g, '문의 관리사무소', 12, x + 55, 844, '#444', 100); }
  { const x = 224; box(g, x, 716, 110, 150, '#23302a'); words(g, '오늘의 메뉴', 15, x + 55, 732, '#f3ecd8', 100); [['따뜻한 라떼', '5,500'], ['아메리카노', '4,500'], ['유자차', '6,000'], ['핫초코', '6,000'], ['사과 파이', '7,000']].forEach(([a, b], i) => { g.textBaseline = 'middle'; g.font = `500 11px ${F}`; g.fillStyle = '#e8dfc8'; g.textAlign = 'left'; g.fillText(a, x + 9, 760 + i * 21); g.textAlign = 'right'; g.fillText(b, x + 101, 760 + i * 21); }); }
  for (let i = 0; i < 2; i++) { const x = 336 + i * 102; box(g, x, 716, 100, 130, '#ece5d6'); g.save(); g.translate(x, 716); g.scale(100 / 200, 130 / 260); for (const f of drawing(i ? { body: 'f', colors: { hair: '#3a2a22', top: '#8b4a3c' }, long: 1 } : { body: 'm', colors: { hair: '#1f1d1c', top: '#5b6470' }, glass: 1 }, 5 + i)) f(g); g.restore(); }
  for (let i = 0; i < 2; i++) { const x = 540 + i * 112; box(g, x, 716, 110, 150, i ? '#b9a48c' : '#8e9a9b'); g.fillStyle = i ? '#7d3b2f' : '#dcd6c8'; g.beginPath(); g.moveTo(x + 32, 866); g.lineTo(x + 38, 778); g.quadraticCurveTo(x + 55, 764, x + 72, 778); g.lineTo(x + 82, 866); g.fill(); g.fillStyle = '#c99f82'; g.beginPath(); g.ellipse(x + 55, 750, 11, 15, 0, 0, 7); g.fill(); g.fillStyle = '#2a211d'; g.beginPath(); g.ellipse(x + 55, 742, 14, 13, 0, PI, 7.2); g.fill(); words(g, i ? 'WINTER' : 'NEW IN', 15, x + 55, 730, '#fff', 100, 400, 'Georgia,serif'); }
  box(g, 764, 716, 200, 60, '#e9e0cc'); words(g, '손으로 만든 은반지', 19, 864, 737, '#4a3527', 190); words(g, '하나씩 껴 보세요', 13, 864, 760, '#7a5b44', 190, 500);
  box(g, 764, 780, 200, 86, '#a98f6c'); speck(g, 764, 780, 200, 86, 500, '60,44,26', .14); for (let i = 1; i < 4; i++) box(g, 764 + i * 50, 780, 1.5, 86, 'rgba(70,50,30,.4)'); words(g, '새 단장 중', 18, 864, 823, '#3d2e20', 180, 500);
  const petals = [['#d8c9c4', '#b56b6b', '#e9dfd0'], ['#c99a3f', '#e3cf9d', '#a8623a'], ['#8f7fa3', '#e8e4ea', '#b8a5c4']];
  for (let i = 0; i < 3; i++) { const x = 4 + i * 92, y = 872; for (let k = 0; k < 26; k++) { const a = rnd(1.2, -1.2); g.strokeStyle = ['#4e6240', '#5f7350', '#3c4f33'][k % 3]; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 45, y + 137); g.quadraticCurveTo(x + 45 + a * 18, y + 90, x + 45 + a * 34, y + 40 + rnd(50)); g.stroke(); leaf(g, x + 45 + a * 30, y + 70 + rnd(50), 7, '#56693f', a); } for (let k = 0; k < 34; k++) { const X = x + 45 + rnd(36, -36), Y = y + 12 + rnd(58), c = petals[i][k % 3], r = rnd(8.5, 5); for (let p = 0; p < 6; p++) { g.fillStyle = c; g.beginPath(); g.ellipse(X + cos(p * 1.05) * r * .55, Y + sin(p * 1.05) * r * .55, r * .5, r * .36, p * 1.05, 0, 7); g.fill(); } g.fillStyle = 'rgba(70,40,30,.6)'; g.beginPath(); g.arc(X, Y, r * .22, 0, 7); g.fill(); } }
  for (let k = 0; k < 230; k++) { const a = rnd(6.28), r = Math.sqrt(rnd()) * 58, v = rnd(38, -20) | 0; leaf(g, 353 + cos(a) * r, 941 + sin(a) * r, rnd(9, 5), `rgb(${66 + v},${84 + v},${52 + v * .7 | 0})`, rnd(6)); }
  for (let k = 0; k < 95; k++) { const a = rnd(6.28), r = Math.pow(rnd(), .7) * 62, v = rnd(30, -30) | 0; leaf(g, 495 + cos(a) * r, 941 + sin(a) * r, rnd(8, 5), `rgb(${196 + v},${158 + v},${58 + v * .5 | 0})`, rnd(6)); }
  box(g, 568, 872, 138, 138, '#35363a'); for (let a = 0; a < 48; a++) { g.save(); g.translate(637, 941); g.rotate(a / 48 * 2 * PI); box(g, 26, -1.6, 36, 3.2, '#17181a'); g.restore(); } g.fillStyle = '#3b3026'; g.beginPath(); g.arc(637, 941, 22, 0, 7); g.fill();
  box(g, 710, 872, 138, 138, '#8f8b84'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const v = rnd(9, -9) | 0; box(g, 711 + j * 69, 873 + i * 46, 67, 44, `rgb(${160 + v},${156 + v},${148 + v})`); } speck(g, 710, 872, 138, 138, 1300, '70,66,60', .12);
  box(g, 852, 872, 60, 40, '#efe9da'); words(g, '한 다발', 12, 882, 884, '#4a3527', 56); words(g, '8,000', 14, 882, 901, '#4a3527', 56);
  box(g, 916, 876, 24, 24, '#ffe9c4');
  box(g, 852, 920, 160, 90, '#d8cfbd'); for (let i = 0; i < 10; i++) { const x = 858 + i % 5 * 31, y = 926 + (i / 5 | 0) * 42; box(g, x, y, 27, 36, '#f5f1e6'); g.fillStyle = ['#7d8f77', '#b9835e', '#6f7f92', '#c9b06a', '#9a5b4e'][i * 3 % 5]; g.beginPath(); i % 2 ? g.arc(x + 13, y + 17, 9, 0, 7) : g.rect(x + 5, y + 7, 17, 17); g.fill(); }
}
export function stillSheets(THREE) {
  const map = sheet(THREE, W, W, still); map.anisotropy = 8;
  // what glows: rooms, upper windows, signs and lamps. Half the size
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  if (g) { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); const put = (x, y, w, h, a) => { g.globalAlpha = a; g.drawImage(map.image, x, y, w, h, x / 2, y / 2, w / 2, h / 2); }; put(0, 0, 1023, 212, 1); put(0, 214, 682, 212, 1); put(682, 214, 341, 212, .06); put(0, 430, 514, 128, .8); put(0, 562, 1022, 150, .5); put(224, 716, 110, 150, .35); put(540, 716, 222, 150, .6); put(916, 876, 24, 24, 1); put(4, 872, 274, 138, .3); put(284, 872, 138, 138, .22); put(764, 716, 200, 60, .55); put(336, 716, 202, 130, .5); put(852, 920, 160, 90, .5); put(906, 430, 116, 128, .2);
    g.globalAlpha = 1; g.fillStyle = '#352a20'; g.fillRect(355, 436, 69, 69); g.fillStyle = '#35261a'; g.fillRect(388, 215, 64, 64); }
  const glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace; return { map, glow };
}
export function glassSheets(THREE) {
  seed = 23; const make = lit => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); if (!g) return new THREE.CanvasTexture(c); if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); } return [c, g]; };
  const [a, g] = make(0), [b, e] = make(1);
  { const q = g.createLinearGradient(0, 0, 126, 126); q.addColorStop(0, 'rgba(196,212,220,.26)'); q.addColorStop(.42, 'rgba(120,135,142,.08)'); q.addColorStop(.5, 'rgba(210,222,228,.2)'); q.addColorStop(.62, 'rgba(120,135,142,.07)'); q.addColorStop(1, 'rgba(90,104,112,.16)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const dot = (x, y, r) => { g.fillStyle = 'rgba(60,54,44,.9)'; g.fillRect(x - 1.1, y - 1.1, 2.2, 2.2); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(120,104,76,.9)'); q.addColorStop(1, 'rgba(120,104,76,0)'); g.fillStyle = q; g.globalAlpha = .22; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; e.fillStyle = '#ffd9a0'; e.beginPath(); e.arc(x, y, r, 0, 7); e.fill(); e.fillStyle = '#fff3d8'; e.beginPath(); e.arc(x, y, r * .4, 0, 7); e.fill(); };
  for (let i = 0; i < 11; i++) for (let k = 0; k < 6; k++) dot(134 + k * 21 + rnd(5), 6 + i * 22 + k * 3.6 + rnd(4), 4.2);
  for (let s = 0; s < 9; s++) { const x0 = 385, y0 = 248, A = -PI / 2 + (s - 4) * .24, L = 150 + rnd(80); for (let i = 1; i < 13; i++) { const t = i / 13, bend = (s - 4) * .1 * t; dot(x0 + cos(A + bend) * L * t * .95 + rnd(3, -3), y0 + sin(A + bend) * L * t + rnd(3, -3), 3); } }
  const neon = (q, w, c, blur) => { q.save(); q.strokeStyle = c; q.lineWidth = w; q.lineJoin = 'round'; q.font = `italic 600 52px Georgia,"Nanum Pen Script","Nanum Myeongjo",${F}`; q.textAlign = 'center'; q.textBaseline = 'middle'; if (blur) { q.shadowColor = c; q.shadowBlur = blur; } q.strokeText('오늘의 우리', 127, 310, 236); q.restore(); };
  neon(g, 14, 'rgba(255,214,190,.10)'); neon(g, 4, '#c9a08c'); neon(e, 9, '#8a3a26', 10); neon(e, 4, '#ffd2b4');
  { const q = g.createRadialGradient(323, 319, 0, 323, 319, 62); q.addColorStop(0, 'rgba(120,112,100,.42)'); q.addColorStop(1, 'rgba(120,112,100,0)'); g.fillStyle = q; g.fillRect(260, 256, 126, 126); const r = e.createRadialGradient(323, 319, 0, 323, 319, 62); r.addColorStop(0, '#7a5a34'); r.addColorStop(1, '#2a1c0e'); e.fillStyle = r; e.fillRect(260, 256, 126, 126); }
  // left half: glass and lamps, right half: whatever changes while somebody is there
  const tex = c => { const w = document.createElement('canvas'); w.width = 1024; w.height = 512; w.getContext('2d')?.drawImage(c, 0, 0); const t = new THREE.CanvasTexture(w); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const map = tex(a), glow = tex(b);
  return {
    map, glow,
    /** Copies the 512 x 512 picture c. Only its lower half, the shop windows, gives light, dimmed to fit the strong lamps of this material */
    live(c) {
      const q = map.image.getContext('2d'), w = glow.image.getContext('2d'); if (!q || !w) return;
      q.drawImage(c, 512, 0); w.fillStyle = '#000'; w.fillRect(512, 0, 512, 512); w.globalAlpha = .36; w.drawImage(c, 0, 258, 512, 254, 512, 258, 512, 254); w.globalAlpha = 1; map.needsUpdate = glow.needsUpdate = true;
    },
  };
}

/** A pencil portrait in small steps, 200 x 260. p: the player's looks (body, hair, colors, acc) */
export function drawing(p = {}, s0 = 3) {
  let s = s0; const r = (a = 1) => { s = (s * 48271) % 2147483647; return (s / 2147483647 - .5) * 2 * a; };
  const c = p.colors || {}, hair = c.hair || '#2a2320', top = c.top || '#6f7a86', skin = c.skin || '#e2b797', f = p.body === 'f', id = String(p.hair || p.head || ''), long = p.long ?? (f && !/short|crop|bob|bun|tie|pony/i.test(id)), glass = p.glass ?? !!(p.acc && (p.acc.glasses || p.acc.eyes || p.acc.eye));
  const line = (g, pts, w = 1.6, col = 'rgba(48,42,38,.85)') => { for (let k = 0; k < 2; k++) { g.strokeStyle = col; g.lineWidth = w * (k ? .6 : 1); g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => { const X = x + r(1.1), Y = y + r(1.1); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); } };
  const arc = (x, y, a, b, t0, t1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * i / n; return [x + cos(t) * a, y + sin(t) * b]; });
  const hatch = (g, x0, y0, x1, y1, col, a, gap = 5, inside) => { g.globalAlpha = a; for (let q = x0 - (y1 - y0); q < x1; q += gap) { const P = []; for (let t = 0; t <= 1; t += .05) { const x = q + (y1 - y0) * t, y = y1 - (y1 - y0) * t; if (inside(x, y)) P.push([x, y]); else if (P.length > 1) { line(g, P.splice(0), 2.4, col); } else P.length = 0; } if (P.length > 1) line(g, P, 2.4, col); } g.globalAlpha = 1; };
  const jaw = f ? 36 : 40, inFace = (x, y) => ((x - 100) / jaw) ** 2 + ((y - 108) / 50) ** 2 < 1;
  return [
    g => line(g, arc(100, 108, jaw, 50, .1, PI - .1), 1.8),
    g => { line(g, [[86, 152], [85, 176]]); line(g, [[114, 152], [115, 176]]); line(g, arc(100 - jaw - 1, 110, 5, 11, 1.2, 5)); line(g, arc(100 + jaw + 1, 110, 5, 11, -1.8, 1.8)); },
    g => hatch(g, 60, 58, 140, 160, skin, .38, 4, inFace),
    g => { for (const x of [82, 118]) { line(g, arc(x, 108, 8, 5, PI, 2 * PI), 2.2); line(g, arc(x, 107, 8, 4, .4, PI - .4), .9); g.fillStyle = '#2b2420'; g.beginPath(); g.arc(x, 107, 3.4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + .6, 104.6, 1.6, 1.6); } },
    g => { for (const x of [82, 118]) line(g, arc(x, 98, 10, f ? 4 : 3, PI + .3, 2 * PI - .3), f ? 1.6 : 2.8, hair); },
    g => { line(g, [[99, 106], [97, 121], [101, 124], [105, 122]], 1.2); line(g, arc(100, 131, 11, 7, .35, PI - .35), 1.8, '#94483f'); line(g, [[91, 134], [100, 135.5], [109, 134]], 1.1, '#94483f'); },
    g => { const y0 = long ? 176 : 112; line(g, arc(100, 98, jaw + 7, 46, PI * .98, PI * 2.02), 2.6, hair); if (long) { line(g, [[52, 98], [50, 140], [56, y0]], 2.6, hair); line(g, [[148, 98], [150, 140], [144, y0]], 2.6, hair); } },
    g => { const y0 = long ? 176 : 110; hatch(g, 48, 48, 152, y0, hair, .85, 3, (x, y) => { const d = ((x - 100) / (jaw + 8)) ** 2 + ((y - 98) / 48) ** 2; return y < 98 ? d < 1 && (y < 78 + Math.abs(x - 92) * .16 || !inFace(x, y)) : long ? Math.abs(x - 100) > jaw - 1 && Math.abs(x - 100) < jaw + 11 : Math.abs(x - 100) > jaw - 1 && d < 1.05; }); },
    ...(glass ? [g => { for (const x of [81, 119]) line(g, arc(x, 108, 14, 12, 0, 2 * PI, 20), 1.8); line(g, [[95, 106], [105, 106]], 1.8); }] : []),
    g => { line(g, [[85, 174], [58, 186], [36, 204], [28, 258]], 2); line(g, [[115, 174], [142, 186], [164, 204], [172, 258]], 2); line(g, arc(100, 176, 18, 12, .1, PI - .1), 1.8); },
    g => hatch(g, 28, 182, 172, 258, top, .75, 4, (x, y) => y > 184 + Math.abs(x - 100) * .22 - (Math.abs(x - 100) < 18 ? -8 : 0) && Math.abs(x - 100) < 64 + (y - 200) * .14),
    g => { g.globalAlpha = .5; for (const x of [74, 126]) hatch(g, x - 8, 118, x + 8, 128, '#c9705f', .5, 4, () => true); g.globalAlpha = 1; line(g, [[150, 246], [158, 238], [163, 248], [170, 240], [178, 247]], 1.4); },
  ];
}

/** One geometry of the live parts and the glass before them, each with its half of the sheets */
export function together(THREE, live, glass) {
  const L = live.geometry(), G = glass.geometry(), o = new THREE.BufferGeometry(), n = L.attributes.position.count, U = [L, G].map((x, k) => x.attributes.uv.array.map((v, i) => i % 2 ? v : v / 2 + (k ? 0 : .5)));
  for (const k of ['position', 'normal', 'color']) o.setAttribute(k, new THREE.Float32BufferAttribute([...L.attributes[k].array, ...G.attributes[k].array], 3));
  o.setAttribute('uv', new THREE.Float32BufferAttribute([...U[0], ...U[1]], 2)); o.setIndex([...L.index.array, ...G.index.array.map(i => i + n)]); o.computeBoundingSphere(); L.dispose(); G.dispose(); return o;
}

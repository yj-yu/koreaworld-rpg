// The picture sheet of the street stalls (stall-models.js): banners with drawn dishes, lit names, hand written price cards, goods on
//   wire walls and the sauce in the pan. All of it is drawn here; no photographs, no shop names, no brands.
//   One sheet of 1024 x 1024 for every stall in the city, uploaded with 16 bits a dot (2.7 MB with its smaller copies).
import { BANNER, PRICE, SELLS } from './stall-rules.js';
export const SHEET = 1024;
const M = 2, FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', { sin, cos, floor, PI } = Math;
const kinds = Object.keys(SELLS), eats = kinds.filter(k => !['gear', 'socks', 'hats'].includes(k));
const BOX = {}; // x, y, w, h in dots
eats.forEach((k, i) => { BOX[k + ':menu'] = [i % 3 * 341, floor(i / 3) * 84, 341, 84]; });
kinds.forEach((k, i) => { BOX[k + ':name'] = [i % 4 * 256, 336 + floor(i / 4) * 51, 256, 51]; BOX[k + ':price'] = [460 + i % 7 * 80, 540 + floor(i / 7) * 92, 80, 92]; });
eats.filter(k => k !== 'tent').forEach((k, i) => { BOX[k + ':tall'] = [i * 46, 540, 46, 184]; });
Object.assign(BOX, { cards: [0, 724, 256, 200], rings: [256, 724, 180, 200], sauce: [436, 724, 140, 140], 'socks:wall': [576, 724, 448, 150], 'hats:wall': [576, 874, 448, 150], 'gear:wall': [0, 924, 256, 100] });
/** place of each picture as [left, bottom, right, top] from 0 to 1, a little inside its box */
export const CELLS = Object.fromEntries(Object.entries(BOX).map(([k, [x, y, w, h]]) => [k, [(x + M) / SHEET, 1 - (y + h - M) / SHEET, (x + w - M) / SHEET, 1 - (y + M) / SHEET]]));

const rnd = seed => { let n = seed * 7919; return (a = 0, b = 1) => { n = (Math.imul(n ^ (n >>> 15), 2246822519) + 374761393) | 0; return a + (b - a) * (((n ^ (n >>> 13)) >>> 0) / 4294967296); }; };
const blob = (c, x, y, a, b, s, r = 0) => { c.fillStyle = s; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
const words = (c, s, x, y, px, col, wide, { edge = '', align = 'center', weight = 900 } = {}) => {
  c.font = `${weight} ${px}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (edge) { c.strokeStyle = edge; c.lineWidth = px * .2; c.strokeText(s, x, y, wide); } c.fillStyle = col; c.fillText(s, x, y, wide);
};
/** a dish seen from above and a little from the front, r dots wide to each side */
function dish(c, k, x, y, r, q) {
  const plate = (col = '#f4f1ea') => { blob(c, x, y + r * .12, r, r * .72, 'rgba(0,0,0,.45)'); blob(c, x, y, r, r * .72, col); blob(c, x, y, r * .84, r * .58, '#dcd6ca'); };
  const many = (n, a, b, f) => { for (let i = 0; i < n; i++) { const t = q(0, 7), d = Math.sqrt(q()); f(x + cos(t) * d * r * a, y + sin(t) * d * r * b, i); } };
  if (k === 'tteok' || k === 'tent') { plate(); blob(c, x, y, r * .78, r * .52, '#a81e08'); many(16, .6, .38, (a, b) => { blob(c, a, b, r * .19, r * .075, '#e2582a', q(0, 3)); blob(c, a - r * .03, b - r * .025, r * .1, r * .02, '#ffb08a', q(0, 3)); }); many(7, .5, .3, (a, b) => blob(c, a, b, r * .05, r * .025, '#5c9a2e')); }
  else if (k === 'sundae') { plate(); many(15, .62, .36, (a, b) => { blob(c, a, b, r * .15, r * .11, '#2a1512'); blob(c, a, b - 1, r * .11, r * .075, '#6b4a3c'); }); }
  else if (k === 'chicken') { plate(); for (let i = -1; i < 2; i++) { c.strokeStyle = '#d9b36c'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(x - r * .95, y + i * r * .26 + r * .1); c.lineTo(x + r * .75, y + i * r * .26 - r * .1); c.stroke(); for (let j = 0; j < 6; j++) blob(c, x - r * .55 + j * r * .23, y + i * r * .26 + r * .06 - j * r * .027, r * .13, r * .1, j % 3 === 2 ? '#a8c05a' : ['#9a3a12', '#b8501a'][j % 2]); } }
  else if (k === 'hotteok') { plate(); for (const [a, b] of [[-.3, .08], [.32, .1], [0, -.18]]) { blob(c, x + a * r, y + b * r, r * .4, r * .29, '#9a5418'); blob(c, x + a * r, y + b * r - 2, r * .37, r * .26, '#dd9a45'); blob(c, x + a * r, y + b * r - 2, r * .22, r * .13, '#a8601f'); } many(18, .5, .25, (a, b) => blob(c, a, b, r * .035, r * .02, '#e8dcae')); }
  else if (k === 'bung') { plate(); for (const [a, b] of [[-.22, -.2], [.2, .02], [-.12, .25]]) { const X = x + a * r, Y = y + b * r; blob(c, X, Y, r * .42, r * .19, '#8f4e16'); blob(c, X, Y - 2, r * .38, r * .16, '#d58f3c'); c.fillStyle = '#c67f30'; c.beginPath(); c.moveTo(X + r * .33, Y); c.lineTo(X + r * .6, Y - r * .17); c.lineTo(X + r * .54, Y); c.lineTo(X + r * .6, Y + r * .17); c.fill(); blob(c, X - r * .25, Y - r * .04, r * .03, r * .03, '#3a1c06'); } }
  else if (k === 'egg') { plate(); for (const [a, b] of [[-.28, -.12], [.26, -.1], [0, .18]]) { blob(c, x + a * r, y + b * r, r * .36, r * .22, '#b9742a'); blob(c, x + a * r, y + b * r - 2, r * .27, r * .15, '#fff3da'); blob(c, x + a * r, y + b * r - 2, r * .12, r * .08, '#f2a11c'); } }
  else if (k === 'potato') { c.strokeStyle = '#d9b36c'; c.lineWidth = r * .06; c.beginPath(); c.moveTo(x - r, y + r * .4); c.lineTo(x + r, y - r * .4); c.stroke(); for (let i = 0; i < 9; i++) { const t = i / 8, a = x - r * .75 + t * r * 1.55, b = y + r * .3 - t * r * .62, h = r * (.3 + .18 * sin(t * PI)); blob(c, a, b, r * .085, h, '#8a5210', .37); blob(c, a - 2, b, r * .06, h * .92, '#f0bc4a', .37); } }
  else if (k === 'fruit') { for (const [o, col, hi] of [[-.34, '#c31320', '#ff9a94'], [.02, '#7fae2c', '#e3f5a8'], [.38, '#e5701a', '#ffd9a0']]) { c.strokeStyle = '#d9b36c'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(x + o * r - r * .3, y + r * .8); c.lineTo(x + o * r + r * .24, y - r * .8); c.stroke(); for (let j = 0; j < 5; j++) { const a = x + o * r - r * .17 + j * r * .09, b = y + r * .42 - j * r * .27; blob(c, a, b, r * .17, r * .16, col); blob(c, a - r * .05, b - r * .06, r * .05, r * .035, hi); } } }
  else if (k === 'tako') { plate(); for (let i = 0; i < 8; i++) { const a = x + (i % 4 - 1.5) * r * .4, b = y + (i > 3 ? .2 : -.2) * r; blob(c, a, b, r * .2, r * .19, '#a8601c'); blob(c, a - r * .02, b - r * .05, r * .15, r * .11, '#d8963c'); c.strokeStyle = '#3f1606'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(a - r * .15, b - r * .05); c.lineTo(a + r * .14, b + r * .03); c.stroke(); } many(24, .75, .45, (a, b) => blob(c, a, b, r * .035, r * .015, ['#6c8c2c', '#f1d6b4'][floor(q(0, 2))], q(0, 3))); }
  else { blob(c, x, y + r * .15, r * .95, r * .72, 'rgba(0,0,0,.45)'); blob(c, x, y, r * .95, r * .72, '#fbfaf6'); blob(c, x, y, r * .8, r * .58, '#efe9da'); many(26, .62, .4, (a, b, i) => blob(c, a, b, r * .13, r * .08, ['#a3401a', '#c96a30', '#7d2a10', '#3f5f22'][i % 4], q(0, 3))); blob(c, x + r * .05, y - r * .05, r * .34, r * .24, '#fffdf6'); blob(c, x + r * .08, y - r * .06, r * .14, r * .11, '#f5a71e'); }
}
// ground colour, letters, small letters of the banner of each stall
const DYE = { tteok: ['#a5130c', '#ffe23c', '#ffffff'], chicken: ['#1b1512', '#ff9d2a', '#f6e8cf'], hotteok: ['#e9a71d', '#5a1a08', '#8c2a10'], bung: ['#8b1a10', '#fff2cf', '#ffd76a'], egg: ['#f3c62c', '#b5180f', '#3a1c08'], potato: ['#f07a12', '#ffffff', '#4b1b04'], fruit: ['#d6336c', '#ffffff', '#ffe3ec'], tako: ['#12306b', '#ffffff', '#ffd23c'], rice: ['#0f5a34', '#ffee5a', '#ffffff'], sundae: ['#b3160d', '#ffffff', '#ffe23c'], gear: ['#262026', '#f1d9b0', '#d6c8c8'], socks: ['#f4f1e6', '#c2160f', '#1c2c5a'], hats: ['#20242b', '#ffffff', '#e8b13a'], tent: ['#e9ddb8', '#b3160d', '#1b1b1b'] };
const PAINT = {
  menu(c, k, w, h, q) {
    const [bg, a, b] = DYE[k], g = c.createLinearGradient(0, 0, 0, h); c.fillStyle = bg; c.fillRect(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const [big, small] = BANNER[k], other = { tteok: 'sundae', sundae: 'tteok' }[k] || k, r = h * .43; dish(c, k, r + 5, h * .5, r, q); dish(c, other, w - r - 5, h * .5, r, q);
    words(c, big, w / 2, h * .4, h * .42, a, w - 4 * r - 18, { edge: a === '#ffffff' || a === '#ffe23c' || a === '#ffee5a' || a === '#ff9d2a' || a === '#fff2cf' ? 'rgba(20,6,2,.85)' : 'rgba(255,248,230,.9)' }); words(c, small, w / 2, h * .8, h * .2, b, w - 4 * r - 18, { weight: 700 });
  },
  name(c, k, w, h) { const [bg, a] = DYE[k]; c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = a; c.globalAlpha = .5; c.lineWidth = 2; c.strokeRect(5, 5, w - 10, h - 10); c.globalAlpha = 1; words(c, BANNER[k][0], w / 2, h * .53, h * .62, a, w - 24); },
  tall(c, k, w, h) { const [bg, a] = DYE[k], s = [...BANNER[k][0].replace(/ /g, '')].slice(0, 6), p = Math.min(w * .82, (h - 14) / s.length * .95); c.fillStyle = bg; c.fillRect(0, 0, w, h); s.forEach((e, i) => words(c, e, w / 2, 7 + (h - 14) * (i + .5) / s.length, p, a, w - 6)); },
  price(c, k, w, h, q) { // marker on card, not quite level
    c.fillStyle = ['#efe7cf', '#e9c97e', '#f7f4ea', '#f3df5e'][floor(q(0, 4))]; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(q(-.05, .05)); words(c, PRICE[k][0], 0, -h * .2, 25, '#1b1a1c', w - 8, { weight: 700 }); words(c, PRICE[k][1], 0, h * .2, 25, '#b3140d', w - 6, { weight: 900 }); c.strokeStyle = '#b3140d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-w * .4, h * .39); c.lineTo(w * .38, h * .37); c.stroke(); c.restore();
  },
  cards(c, _, w, h, q) { // earrings on small cards, hung in rows
    c.fillStyle = '#2a272b'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(210,210,210,.35)'; c.lineWidth = 1; for (let i = 0; i < w; i += 12) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i < h; i += 12) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) { const x = 5 + i * 22.6 + q(-1, 1), y = 4 + j * 32.5 + q(-1, 1), col = ['#f3efe6', '#e8d9c8', '#f0cdd2', '#cfdde6', '#1d1c1f'][floor(q(0, 5))], m = ['#d9a83c', '#c9ccd2', '#d6705e', '#5d86b8', '#e9e4da'][floor(q(0, 5))]; c.fillStyle = col; c.fillRect(x, y, 18, 27); for (const u of [5.5, 12.5]) { c.strokeStyle = m; c.lineWidth = 1.4; if ((i + j) % 3 === 0) { c.beginPath(); c.arc(x + u, y + 14, 3.2, 0, 7); c.stroke(); } else { c.beginPath(); c.moveTo(x + u, y + 7); c.lineTo(x + u, y + 14); c.stroke(); blob(c, x + u, y + 16, 2.2, 2.8, m); } } }
  },
  rings(c, _, w, h, q) { // rows of rings and bracelets in velvet grooves
    c.fillStyle = '#17141a'; c.fillRect(0, 0, w, h); for (let j = 0; j < 9; j++) { const y = 11 + j * 22; c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(4, y - 7, w - 8, 14); for (let i = 0; i < 12; i++) { const x = 11 + i * 14.4, m = ['#e2b452', '#cfd3d8', '#b9bec4', '#d98c74'][floor(q(0, 4))]; c.strokeStyle = m; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 4.6, 5.6, 0, 0, 7); c.stroke(); if (q() > .5) blob(c, x, y - 6, 2.4, 2, ['#e8f4ff', '#c0203c', '#2f63b8', '#3fa06a'][floor(q(0, 4))]); } }
  },
  sauce(c, _, w, h, q) {
    c.fillStyle = '#961c07'; c.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) blob(c, q(0, w), q(0, h), q(5, 20), q(3, 10), ['rgba(190,50,14,.35)', 'rgba(110,14,3,.35)', 'rgba(230,96,30,.22)'][i % 3], q(0, 3)); for (let i = 0; i < 20; i++) { const x = q(0, w), y = q(0, h), a = q(0, 3); blob(c, x, y, 13, 4.6, '#8a1604', a); blob(c, x, y - 1, 12, 3.8, '#cf4a20', a); blob(c, x - 1, y - 2, 7, 1.1, '#f29a72', a); } for (let i = 0; i < 26; i++) blob(c, q(0, w), q(0, h), 2.2, 1.3, '#4f7f24', q(0, 3));
  },
  wall(c, k, w, h, q) {
    c.fillStyle = '#34322f'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(215,215,210,.4)'; c.lineWidth = 1; for (let i = 0; i < w; i += 11) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i < h; i += 11) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    const D = ['#e9e4d8', '#1e2230', '#b8262a', '#2f5d86', '#d9a13a', '#47704a', '#d58a95', '#5b5148', '#8f8f94'], pick = () => D[floor(q(0, 9))];
    if (k === 'socks') for (let j = 0; j < 3; j++) for (let i = 0; i < 19; i++) { const x = 5 + i * 23.2, y = 4 + j * 49, a = pick(), b = pick(); c.fillStyle = a; c.fillRect(x, y + 4, 11, 27); blob(c, x + 9, y + 34, 10.5, 6.5, a, .2); c.fillStyle = b; if (i % 3) for (let t = 0; t < 3; t++) c.fillRect(x, y + 10 + t * 7, 11, 3); else blob(c, x + 5.5, y + 19, 3.4, 3.4, b); c.fillStyle = '#f7f3ea'; c.fillRect(x - 1, y, 13, 7); }
    else if (k === 'hats') for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const x = 26 + i * 49, y = 31 + j * 49, a = pick(); if ((i + j) % 2) { blob(c, x, y - 4, 18, 17, a); c.fillStyle = '#34322f'; c.fillRect(x - 20, y + 6, 40, 12); c.fillStyle = a; c.fillRect(x - 18, y - 2, 36, 9); blob(c, x + 13, y + 6, 17, 4.5, a, .15); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - 5, y - 11, 10, 6); } else { blob(c, x, y - 4, 16, 18, a); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 17, y + 3, 34, 10); c.fillStyle = a; c.fillRect(x - 17, y + 2, 34, 9); for (let t = -14; t < 16; t += 5) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + t, y - 16, 1.5, 28); } blob(c, x, y - 23, 5.5, 5, '#efe9dd'); } }
    else for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const x = 4 + i * 28, y = 4 + j * 48, a = pick(); c.fillStyle = a; c.beginPath(); c.roundRect ? c.roundRect(x, y, 22, 42, 4) : c.rect(x, y, 22, 42); c.fill(); c.fillStyle = '#17181a'; c.fillRect(x + 3, y + 3, 7, 9); blob(c, x + 13, y + 26, 6, 6, pick()); }
  },
};
/** draws the sheet a few pictures at a time: a generator, so that no frame waits for all of it */
export function* drawSheet(cv) {
  cv.width = cv.height = SHEET; const c = cv.getContext('2d'); c.fillStyle = '#6b6560'; c.fillRect(0, 0, SHEET, SHEET); let n = 0;
  for (const [key, [x, y, w, h]] of Object.entries(BOX)) {
    const [k, what] = key.includes(':') ? key.split(':') : [key, key]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); PAINT[what](c, k, w, h, rnd(++n + 40)); c.restore();
    if (n % 5 === 0) yield n;
  }
  // colours fade, rain and grease leave marks
  const q = rnd(5); for (let i = 0; i < 420; i++) { const a = q(0, SHEET), b = q(0, 724), l = q(8, 40); c.fillStyle = `rgba(${q() > .5 ? '30,20,12' : '225,215,195'},${q(.015, .06)})`; c.fillRect(a, b, q(1, 3), l); }
  return n;
}

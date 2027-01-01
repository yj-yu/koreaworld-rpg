// Pictures and shapes of the food on the Myeongdong carts. Everything is drawn here by hand; no photographs, no shop names.
import { hash, berries, GRAPE, FOODS } from './myeongdong-stalls-rules.js';
import { parts } from '../lib/paint-turns.js';
const { sin, cos, PI, floor, max } = Math, FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const rnd = seed => { let n = seed * 131; return (a = 0, b = 1) => a + (b - a) * hash(n++); };
const fillAll = (c, w, h, s) => { c.fillStyle = s; c.fillRect(0, 0, w, h); };
const blob = (c, x, y, a, b, s, r = 0) => { c.fillStyle = s; c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
const line = (c, x, y, a, b, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke(); };
function words(c, s, x, y, size, color, wide, weight = 800) {
  c.font = `${weight} ${size}px ${FONT}`; const k = Math.min(1, wide / c.measureText(s).width); if (k < 1) c.font = `${weight} ${size * k}px ${FONT}`; c.fillStyle = color; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
// under the bulbs of the cart the food shows its own colours at night
const under = (f, k) => function* (c, w, h) { yield* parts(f(c, w, h)); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(22,8,0,${1 - k})`; c.fillRect(0, 0, w, h); };

// ---- skins of the food, one small picture each
const skin = {
  potato(c, w, h) { // a ribbon of potato wound round the stick: the gaps between the turns are cut out
    c.clearRect(0, 0, w, h); const n = 9, s = h / n, r = rnd(3);
    for (let i = -1; i <= n; i++) for (const [o, t, k] of [[0, .74, '#a8590f'], [.05, .56, '#eeb03e'], [.13, .28, '#ffd873']]) { c.strokeStyle = k; c.lineWidth = s * t; c.beginPath(); c.moveTo(-2, (i + o) * s); for (let x = 0; x <= w; x += 6) c.lineTo(x, (i + o + x / w) * s + sin(x * .5 + i) * 1.1); c.stroke(); }
    c.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 110; i++) blob(c, r(0, w), r(0, h), 1.4, .9, ['#c0401a', '#7d8a2c', '#8a4410'][floor(r(0, 3))]); c.globalCompositeOperation = 'source-over';
  },
  chicken(c, w, h) {
    fillAll(c, w, h, '#8a3210'); const r = rnd(5); for (let i = 0; i < 5; i++) { const y = (i + .5) * h / 5, leek = i === 1 || i === 3; blob(c, w / 2, y, w * .7, h * .092, leek ? '#cfd694' : '#c65f1c'); for (let j = 0; j < 7; j++) blob(c, r(0, w), y + r(-5, 5), r(4, 11), r(1.5, 4), leek ? '#8fa845' : ['#e8892f', '#f5ad4e', '#6d230b'][j % 3], r(-.5, .5)); fillAll2(c, 0, (i + 1) * h / 5 - 1.5, w, 3, '#401506'); }
    for (let i = 0; i < 40; i++) blob(c, r(0, w), r(0, h), 1.2, .8, '#ffe9b5');
  },
  hotteok(c, w, h) {
    fillAll(c, w, h, '#a85a1c'); const r = rnd(8), g = c.createRadialGradient(w * .5, h * .5, 4, w * .5, h * .5, w * .52); g.addColorStop(0, '#e6a24a'); g.addColorStop(.6, '#cd7c2b'); g.addColorStop(.85, '#f0c27c'); g.addColorStop(1, '#b97431'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const a = r(0, 7), d = r(0, w * .36); blob(c, w / 2 + cos(a) * d, h / 2 + sin(a) * d, r(2, 7), r(2, 5), 'rgba(110,48,12,.42)', a); }
    c.fillStyle = 'rgba(66,24,4,.75)'; c.fillRect(w * .24, h * .47, w * .52, h * .08); for (let i = 0; i < 22; i++) blob(c, w * r(.24, .76), h * r(.4, .62), 3, 1.8, ['#e9d9a2', '#7f9a4e', '#caa05a'][i % 3], r(0, 3));
    c.strokeStyle = 'rgba(255,240,205,.6)'; c.lineWidth = 3; c.beginPath(); c.arc(w * .5, h * .5, w * .37, 3.5, 4.7); c.stroke();
  },
  egg(c, w, h) {
    const g = c.createRadialGradient(w * .5, h * .5, 6, w * .5, h * .5, w * .55); g.addColorStop(0, '#f6cf74'); g.addColorStop(.7, '#e09a3c'); g.addColorStop(1, '#a5611d'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(12);
    blob(c, w * .5, h * .5, w * .33, h * .32, '#fff6e2', .3); blob(c, w * .5, h * .5, w * .19, h * .2, '#ffab1c'); blob(c, w * .45, h * .43, w * .06, h * .05, '#ffe08a'); for (let i = 0; i < 26; i++) blob(c, w * r(.15, .85), h * r(.15, .85), 2, 1.2, i % 2 ? '#4f7a2c' : '#a53a1c', r(0, 3));
  },
  lobster(c, w, h) { // u across the tail, v along it. Meat under melted cheese in the middle, shell on both sides
    fillAll(c, w, h, '#b5230f'); const r = rnd(15); for (let i = 0; i < 6; i++) { fillAll2(c, 0, i * h / 6, w, 3, '#6f0f07'); fillAll2(c, 0, i * h / 6 + 3, w, 3, '#ec5a2c'); }
    c.fillStyle = '#f7e6cf'; c.fillRect(w * .24, 0, w * .52, h); for (let i = 0; i < 22; i++) blob(c, w * r(.3, .7), r(0, h), r(5, 12), r(4, 9), ['#ffcf57', '#ffe08c', '#f3b13a'][i % 3], r(0, 3)); for (let i = 0; i < 20; i++) blob(c, w * r(.3, .7), r(0, h), r(2, 5), r(1, 3), 'rgba(133,62,14,.75)', r(0, 3));
    for (let i = 0; i < 16; i++) blob(c, w * r(.28, .72), r(0, h), 2, 1.2, '#4d7c2d');
  },
  rice(c, w, h) { // tteokbokki in its sauce
    fillAll(c, w, h, '#a32208'); const r = rnd(19); for (let i = 0; i < 46; i++) { const x = r(-6, w), y = r(0, h), a = r(-.6, .6), L = r(16, 26), X = x + cos(a) * L, Y = y + sin(a) * L; c.lineCap = 'round'; line(c, x, y + 2, X, Y + 2, 9, '#6f1404'); line(c, x, y, X, Y, 8, i % 5 ? '#e4501a' : '#e9b56a'); line(c, x, y - 2, X, Y - 2, 2, '#ffa066'); } c.lineCap = 'butt';
    for (let i = 0; i < 30; i++) blob(c, r(0, w), r(0, h), 2.4, 1.4, i % 3 ? '#6e9a3a' : '#fff0c4', r(0, 3));
  },
};
function fillAll2(c, x, y, w, h, s) { c.fillStyle = s; c.fillRect(x, y, w, h); }
const mochi = berry => (c, w, h) => { // the cut half: skin, bean paste, fruit
  fillAll(c, w, h, '#fbf3ee'); blob(c, w / 2, h / 2, w * .31, h * .31, berry ? '#8a4650' : '#e9e2b4'); blob(c, w / 2, h * .51, w * .235, h * .26, berry ? '#df2438' : '#a9c84c'); blob(c, w / 2, h * .53, w * .1, h * .15, berry ? '#ffd9d6' : '#dcec9c'); for (let i = 0; i < 12; i++) blob(c, w / 2 + cos(i * .52) * w * .175, h * .51 + sin(i * .52) * h * .2, 1.4, 1.8, berry ? '#ffd35a' : '#c5de77');
};
const liquid = (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#7e0b22'); g.addColorStop(.3, '#e0304c'); g.addColorStop(.42, '#ff9aa6'); g.addColorStop(.55, '#c4142f'); g.addColorStop(1, '#6d0a1c'); c.fillStyle = g; c.fillRect(0, 0, w, h); fillAll2(c, 0, 0, w, h * .12, '#f6f3ee'); fillAll2(c, 0, h * .12, w, 3, '#d9d2c8'); fillAll2(c, w * .3, h * .42, w * .4, h * .3, '#fff'); blob(c, w * .5, h * .57, w * .1, h * .1, '#c4142f'); };
const pome = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e2583c'); g.addColorStop(.6, '#b8242a'); g.addColorStop(1, '#6f1018'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(23); for (let i = 0; i < 18; i++) blob(c, r(0, w), r(0, h), r(2, 6), r(1, 3), 'rgba(255,190,120,.3)', r(0, 3)); };
const coals = (c, w, h) => { fillAll(c, w, h, '#191413'); const r = rnd(29); for (let i = 0; i < 60; i++) blob(c, r(0, w), r(0, h), r(3, 7), r(2, 5), ['#5a2a1a', '#2c2423', '#c8481a', '#77706c'][i & 3], r(0, 3)); for (let x = 4; x < w; x += 9) fillAll2(c, x, 0, 2.5, h, '#8d8f92'); };
const embers = (c, w, h) => { fillAll(c, w, h, '#1c0500'); const r = rnd(29); for (let i = 0; i < 60; i++) blob(c, r(0, w), r(0, h), r(3, 7), r(2, 5), ['#a02c04', '#2a0800', '#ff6a14', '#3a0c00'][i & 3], r(0, 3)); for (let x = 4; x < w; x += 9) fillAll2(c, x, 0, 2.5, h, '#1b0c06'); };
const plate = (c, w, h) => { fillAll(c, w, h, '#3b3735'); const r = rnd(31); for (let i = 0; i < 40; i++) blob(c, r(0, w), r(0, h), r(4, 14), r(1, 4), i % 2 ? 'rgba(200,150,80,.16)' : 'rgba(0,0,0,.25)', r(0, 3)); c.strokeStyle = '#8b8681'; c.lineWidth = 3; c.strokeRect(1, 1, w - 2, h - 2); };
const paper = (c, w, h) => { fillAll(c, w, h, '#f1ead9'); for (let i = 0; i < 5; i++) fillAll2(c, 0, i * h / 5, w, 2, '#e2d6bc'); };
const garland = (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#1b1a1c'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, 5 + 10 * sin(((x / w * 2) % 1) * PI)); c.stroke(); for (let i = 0; i < 8; i++) { const x = (i + .5) * w / 8, y = 5 + 10 * sin(((x / w * 2) % 1) * PI); fillAll2(c, x - 3, y, 6, 8, '#26221f'); blob(c, x, y + 15, 7, 8.5, '#ffe9b4'); blob(c, x, y + 15, 3, 4, '#fff'); } };
const garlandLit = (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = (i + .5) * w / 8, y = 5 + 10 * sin(((x / w * 2) % 1) * PI); blob(c, x, y + 15, 7, 8.5, '#ffbe62'); blob(c, x, y + 15, 4, 5, '#ffe9b8'); } };
// The real sign: "We'll take your trash", a picture and the same line in English, Chinese and Japanese on every cart since October 2025
//   (hankyung.com 2026022792567, koreaherald.com 10960300). The drawing is our own.
const trash = function* (c, w, h) { fillAll(c, w, h, '#fff'); fillAll2(c, 0, 0, w, h * .3, '#157a4a'); words(c, '쓰레기 버려 드립니다', 6, h * .16, 17, '#fff', w - 12); yield; c.strokeStyle = '#157a4a'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
  c.fillStyle = '#157a4a'; c.fillRect(12, h * .5, 25, 32); c.fillRect(8, h * .44, 33, 4); c.fillRect(19, h * .39, 11, 4); for (let i = 0; i < 3; i++) fillAll2(c, 17 + i * 7, h * .56, 2, 22, '#fff'); for (const [s, y] of [["We'll take your trash", .44], ['ゴミをお預かりします', .63], ['帮您扔垃圾', .82]]) { words(c, s, 50, h * y, 13, '#20302a', w - 56, 700); yield; } };
const bag = (c, w, h) => { fillAll(c, w, h, '#e6ecef'); const r = rnd(41); for (let i = 0; i < 18; i++) line(c, r(0, w), 0, r(0, w), h, r(1, 4), i % 2 ? '#c3ccd2' : '#f8fbfc'); words(c, '50L', w * .34, h * .38, 11, '#5d86a8', w * .4); for (let i = 0; i < 9; i++) blob(c, r(4, w - 4), h * r(.6, .95), r(3, 8), r(3, 6), ['rgba(190,60,40,.3)', 'rgba(230,180,70,.35)', 'rgba(110,80,50,.25)'][i % 3]); };
const tarp = (c, w, h) => { fillAll(c, w, h, '#2f4a63'); for (let i = 0; i < 9; i++) { const g = c.createLinearGradient(i * w / 9, 0, (i + 1) * w / 9, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = g; c.fillRect(i * w / 9, 0, w / 9, h); } line(c, 0, h * .7, w, h * .7, 2, '#d9c08a'); };

// ---- boards
function nameBoard(f, i) { return function* (c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, f.bg); g.addColorStop(1, shade(f.bg, .82)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = f.ink; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8); words(c, f.ko, 20, h * .53, 38, f.ink, w * .5, 900); yield; words(c, f.en, w * .57, h * .33, 19, f.ink, w * .4); yield; words(c, f.ja + '  ' + f.zh, w * .57, h * .7, 14, f.ink, w * .4, 700); }; }
function shade(hex, k) { const n = parseInt(hex.slice(1).length === 3 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1), 16); return `rgb(${(n >> 16 & 255) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})`; }
function priceBoard(f) { return function* (c, w, h) { fillAll(c, w, h, '#fffaf0'); fillAll2(c, 0, 0, w, 32, f.bg); words(c, f.ko, 8, 17, 22, f.ink, w - 16, 900); yield; for (const [i, s] of [f.en, f.ja, f.zh].entries()) { words(c, s, 8, 44 + i * 18, 14, '#2b2522', w * (f.won < 1e4 ? .58 : i ? .43 : .62), 700); yield; } c.textAlign = 'right'; words(c, f.won.toLocaleString('en-US'), w - 24, 66, 31, '#c81e1e', w * .5, 900); c.textAlign = 'left'; words(c, '원', w - 22, 70, 17, '#c81e1e', 20, 900); yield; fillAll2(c, 0, h - 22, w, 22, '#2b2522'); words(c, '카드 OK   CARD   カード   刷卡', 8, h - 11, 12, '#ffe9b0', w - 16, 700); }; }
function photoBoard(f, berry) { return (c, w, h) => { // a big picture of the dish, as every cart shows one
  const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .6); g.addColorStop(0, '#5a3a26'); g.addColorStop(1, '#1d1210'); c.fillStyle = g; c.fillRect(0, 0, w, h); const put = (s, x, y, a, b, r = 0, round = 1) => { const e = document.createElement('canvas'); e.width = e.height = 96; s(e.getContext('2d'), 96, 96); c.save(); c.translate(x, y); c.rotate(r); if (round) { c.beginPath(); if (round === 2) c.roundRect(-a, -b, a * 2, b * 2, a * .8); else c.ellipse(0, 0, a, b, 0, 0, 7); c.clip(); } c.drawImage(e, -a, -b, a * 2, b * 2); c.restore(); };
  if (f.id === 'potato') for (let i = 0; i < 4; i++) { c.save(); c.translate(38 + i * 57, h / 2); c.rotate(.3); line(c, 0, -h * .56, 0, h * .8, 4, '#d8b57a'); c.restore(); put(skin.potato, 38 + i * 57, h * .46, 21, h * .43, .3, 0); }
  else if (f.id === 'chicken') for (let i = 0; i < 4; i++) { c.save(); c.translate(36 + i * 58, h / 2); c.rotate(.42); line(c, 0, 0, 0, h * .8, 4, '#e0c08a'); c.restore(); put(skin.chicken, 38 + i * 58, h * .44, 15, h * .44, .42, 2); }
  else if (f.id === 'lobster') for (let i = 0; i < 2; i++) { const x = w * (.28 + i * .45); for (const a of [-.55, 0, .55]) blob(c, x + 52, h * .5 + a * 44, 22, 11, '#b5230f', a); put(skin.lobster, x, h * .5, 31, 54, -PI / 2, 1); }
  else if (f.id === 'hotteok' || f.id === 'egg') [[.2, .56], [.5, .44], [.8, .57]].forEach(([x, y], i) => put(skin[f.id], w * x, h * y, f.id === 'egg' ? 41 : 44, f.id === 'egg' ? 34 : 42, i));
  else if (f.id === 'mochi') [[.18, .55], [.5, .47], [.82, .56]].forEach(([x, y]) => put(mochi(berry), w * x, h * y, 40, 40));
  else { for (let i = 0; i < 3; i++) { blob(c, w * (.13 + i * .15), h * .7, 25, 24, '#c2322e'); blob(c, w * (.13 + i * .15) - 6, h * .62, 9, 6, '#ee8a68'); } for (let i = 0; i < 2; i++) put(liquid, w * (.6 + i * .24), h * .5, 23, h * .42, 0, 2); }
}; }

/** paints the sheet, in steps for paint-turns.js */
export function* paint(s, month) {
  const berry = berries(month), foods = FOODS.map(f => f.id === 'mochi' && !berry ? { ...f, ...GRAPE } : f), C = {}, put = function* (k, w, h, f, l) { C[k] = yield* s.cellSteps(w, h, f, l === undefined ? under(f, .72) : l || undefined); yield; };
  yield* put('potato', 80, 80, skin.potato); yield* put('chicken', 80, 80, skin.chicken); yield* put('hotteok', 80, 80, skin.hotteok); yield* put('egg', 80, 80, skin.egg); yield* put('lobster', 80, 80, skin.lobster); yield* put('mochi', 80, 80, mochi(berry)); yield* put('rice', 80, 80, skin.rice); yield* put('liquid', 56, 80, liquid); yield* put('pome', 56, 80, pome); yield* put('coals', 80, 80, coals, embers); yield* put('plate', 80, 80, plate);
  yield* put('garland', 320, 34, garland, garlandLit); yield* put('trash', 176, 80, trash, under(trash, .35)); yield* put('bag', 56, 80, bag, under(bag, .16)); yield* put('tarp', 128, 80, tarp, null); yield* put('paper', 40, 40, paper, under(paper, .3)); yield* put('wood', 40, 40, (c, w, h) => fillAll(c, w, h, '#d9bb86'), (c, w, h) => fillAll(c, w, h, '#4f3c20'));
  C.name = []; C.price = []; C.photo = []; const add = function* (a, w, h, f, k) { a.push(yield* s.cellSteps(w, h, f, under(f, k))); yield; };
  for (const f of foods) { yield* add(C.price, 246, 112, priceBoard(f), .42); yield* add(C.photo, 246, 112, photoBoard(f, berry), .75); }
  for (const [i, f] of foods.entries()) yield* add(C.name, 500, 58, nameBoard(f, i), .85);
  return { cells: C, foods };
}

// ---- shapes. at(u, y, v): a point of the cart in the world
/** a leaning tube with the picture wrapped once round it; caps only on top */
export function tube(s, at, a, b, ra, rb, n, cell, color, cap) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); d.forEach((v, i) => { d[i] = v / l; }); const flat = Math.abs(d[1]) > .7 ? [1, 0, 0] : [0, 1, 0];
  let e = cross(flat, d); e = unit(e); const g = cross(d, e), P = (o, r, k) => { const t = k / n * 2 * PI, x = cos(t) * r, y = sin(t) * r; return at(o[0] + e[0] * x + g[0] * y, o[1] + e[1] * x + g[1] * y, o[2] + e[2] * x + g[2] * y); };
  for (let k = 0; k < n; k++) { const u0 = cell[0] + (cell[2] - cell[0]) * k / n, u1 = cell[0] + (cell[2] - cell[0]) * (k + 1) / n; s.quad(P(a, ra, k), P(a, ra, k + 1), P(b, rb, k + 1), P(b, rb, k), { cell: [u0, cell[1], u1, cell[3]], color }); }
  if (cap && rb > 0) for (let k = 1; k + 1 < n; k += 2) s.quad(P(b, rb, 0), P(b, rb, k), P(b, rb, k + 1), P(b, rb, Math.min(n, k + 2)), { cell: cap, color });
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
/** a low round cake: the picture lies on top and runs down the side */
export function cake(s, at, x, y, z, r, h, cell, { n = 8, long = 1, turn = 0, color, dome = .82, foot = 1 } = {}) {
  const cu = (cell[0] + cell[2]) / 2, cv = (cell[1] + cell[3]) / 2, ru = (cell[2] - cell[0]) / 2, rv = (cell[3] - cell[1]) / 2, P = (k, q, yy) => { const a = turn + k / n * 2 * PI; return at(x + cos(a) * r * q * long, yy, z - sin(a) * r * q); }, U = (k, q) => [cu + cos(k / n * 2 * PI) * ru * q, cv + sin(k / n * 2 * PI) * rv * q];
  const four = (ps, us, normal) => { const i = s.u.length; s.quad(...ps, { color, normal }); us.forEach((u, j) => { s.u[i + j * 2] = u[0]; s.u[i + j * 2 + 1] = u[1]; }); };
  for (let k = 0; k < n; k++) four([P(k, foot, y), P(k + 1, foot, y), P(k + 1, dome, y + h), P(k, dome, y + h)], [U(k, .99), U(k + 1, .99), U(k + 1, dome), U(k, dome)]);
  for (let k = 1; k + 1 < n; k += 2) four([P(0, dome, y + h), P(k, dome, y + h), P(k + 1, dome, y + h), P(Math.min(n, k + 2), dome, y + h)], [U(0, dome), U(k, dome), U(k + 1, dome), U(Math.min(n, k + 2), dome)], [0, 1, 0]);
}
/** half a lobster tail on its back shell, cheese up, along z */
export function tail(s, at, x, y, z, k, C, turn = 0) {
  const c = cos(turn), q = sin(turn), Q = (u, h, v) => at(x + (u * c + v * q) * k, y + h * k, z + (-u * q + v * c) * k), rows = [[-.085, .034, .020], [-.02, .038, .030], [.05, .027, .024], [.085, .015, .012]], e = C.lobster;
  for (let i = 0; i < 3; i++) { const [z0, w0, h0] = rows[i], [z1, w1, h1] = rows[i + 1], v0 = e[1] + (e[3] - e[1]) * i / 3, v1 = e[1] + (e[3] - e[1]) * (i + 1) / 3, X = [[-1, 0], [-.55, 1], [.55, 1], [1, 0]]; for (let j = 0; j < 3; j++) { const [a, ah] = X[j], [b, bh] = X[j + 1]; s.quad(Q(b * w0, bh * h0, z0), Q(a * w0, ah * h0, z0), Q(a * w1, ah * h1, z1), Q(b * w1, bh * h1, z1), { cell: [e[0] + (e[2] - e[0]) * [.24, .76, 1][j], v0, e[0] + (e[2] - e[0]) * [0, .24, .76][j], v1] }); } }
  for (const a of [-.03, 0, .03]) s.quad(Q(a - .012, .012, .08), Q(a * 1.7 - .016, .004, .13), Q(a * 1.7 + .016, .004, .13), Q(a + .012, .012, .08), { color: 0xa81d0c, normal: [0, 1, 0] });
}
/** what lies on one cart, 100 to 210 triangles. The two pans lie at u = -.445 and .445, their tops 1.045 m over the ground */
export function dish(s, at, id, C, seed) {
  const r = rnd(seed * 17 + 5), Y = 1.05, put = (u, y, v, w, h, d, o) => { const p = (i, j, k) => at(u + i * w / 2, y + j * h, v + k * d / 2); s.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1), o); s.quad(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1), o); s.quad(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1), o); s.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), { ...o, cell: o.top || o.cell }); };
  s.quad(at(-.89, 1.049, .39), at(.89, 1.049, .39), at(.89, 1.049, -.33), at(-.89, 1.049, -.33), { cell: /mochi|juice|egg|lobster/.test(id) ? C.paper : C.plate }); // over the painted pans of the bare cart
  const stick = (a, b) => tube(s, at, a, b, .0035, .0035, 3, C.wood);
  if (id === 'potato') { put(-.445, Y, 0, .84, .07, .5, { cell: C.plate }); put(.445, Y, 0, .8, .02, .62, { cell: C.plate });
    for (let i = 0; i < 6; i++) { const u = -.79 + i * .138, v = (i % 2 ? -.1 : .1) + r(-.02, .02), l = r(-.05, .05); stick([u, Y + .05, v], [u + l, Y + .47, v - .03]); tube(s, at, [u + l * .25, Y + .16, v - .005], [u + l * .92, Y + .44, v - .028], .036, .03, 6, C.potato); }
    for (let i = 0; i < 4; i++) { const v = -.2 + i * .13; tube(s, at, [.12, Y + .055, v], [.56, Y + .055 + r(0, .02), v + r(-.03, .03)], .035, .031, 6, C.potato); stick([.56, Y + .055, v], [.75, Y + .055, v]); } }
  if (id === 'chicken') { put(0, Y, 0, 1.76, .06, .5, { cell: C.plate, top: C.coals }); for (let i = 0; i < 11; i++) { const u = -.77 + i * .154 + r(-.02, .02), y = Y + .085; tube(s, at, [u, y, -.2], [u + r(-.02, .02), y, .16], .025, .022, 5, C.chicken, i % 3 === 0 ? 0xc99a80 : 0xffffff); stick([u, y, .16], [u, y + .01, .36]); } }
  if (id === 'hotteok') { put(-.3, Y, 0, 1.1, .03, .66, { cell: C.plate }); for (let i = 0; i < 6; i++) cake(s, at, -.68 + (i % 3) * .3 + r(-.03, .03), Y + .03, (i > 2 ? .15 : -.16) + r(-.02, .02), .1, .022, C.hotteok, { n: 8, turn: r(0, 6), color: i % 4 === 3 ? 0xffe9cc : 0xffffff }); for (let i = 0; i < 6; i++) cake(s, at, (i > 2 ? .75 : .47) + r(-.015, .015), Y + .005 + (i % 3) * .03, r(-.04, .04), .105, .03, C.hotteok, { n: 7, turn: r(0, 6) }); }
  if (id === 'egg') { put(-.42, Y, 0, .9, .05, .6, { cell: C.plate }); for (let i = 0; i < 6; i++) cake(s, at, -.72 + (i % 3) * .29, Y + .045, i > 2 ? .15 : -.15, .062, .034, C.egg, { n: 7, long: 1.75 }); for (let i = 0; i < 6; i++) { const up = i > 4 ? 1 : 0; cake(s, at, up ? .5 : .3 + (i % 3) * .24 + (i > 2 ? .1 : 0), Y + .005 + up * .05, up ? .02 : i > 2 ? -.15 : .13, .066, .05, C.egg, { n: 7, long: 1.55 }); } }
  if (id === 'lobster') { put(-.4, Y, 0, .94, .06, .58, { cell: C.plate, top: C.coals }); for (let i = 0; i < 4; i++) tail(s, at, -.72 + i * .215, Y + .062, .02 + r(-.03, .03), 1.75, C, r(-.12, .12)); put(.46, Y, 0, .76, .025, .56, { cell: C.paper }); for (let i = 0; i < 3; i++) tail(s, at, .24 + i * .22, Y + .028, .02, 1.6, C, r(-.3, .3)); }
  if (id === 'mochi') { for (let i = 0; i < 2; i++) put(0, Y + i * .09, .12 - i * .26, 1.72, .05 + i * .02, .26, { cell: C.paper }); for (let i = 0; i < 16; i++) cake(s, at, -.75 + (i % 8) * .214, Y + .05 + (i > 7 ? .11 : 0), i > 7 ? -.14 : .12, .074, .06, C.mochi, { n: 7, foot: .66, dome: 1 }); }
  if (id === 'juice') { put(.0, Y, -.18, 1.72, .1, .24, { cell: C.paper }); for (let i = 0; i < 10; i++) { const back = i > 4, u = -.76 + (i % 5) * .2, v = back ? -.18 : .1, y = Y + (back ? .1 : 0); tube(s, at, [u, y, v], [u, y + .175, v], .038, .047, 5, C.liquid, 0xffffff, C.paper); } for (let i = 0; i < 5; i++) { const back = i > 2, u = .34 + (i % 3) * .19 + (back ? .09 : 0), v = back ? -.16 : .1, y = Y + (back ? .1 : 0); tube(s, at, [u, y, v], [u, y + .055, v], .045, .066, 6, C.pome); tube(s, at, [u, y + .055, v], [u, y + .115, v], .066, .02, 6, C.pome); } }
}
/** The food in the hand, about the grip and with y up. Rubbish first, then bite by bite, the first bite last. Answers how many indices to draw after k bites. */
export function handful(s, id, C, bites) {
  const at = (x, y, z) => [x, y, z], marks = [], mark = () => marks.unshift(s.i.length);
  const cup = (h, r) => tube(s, at, [0, -.045, 0], [0, h, 0], r * .72, r, 8, C.paper);
  if (id === 'potato') { tube(s, at, [0, -.09, 0], [0, .36, 0], .003, .002, 4, C.wood); mark(); for (let i = 0; i < bites; i++) { const a = C.potato, k = i / bites, q = (i + 1) / bites; tube(s, at, [0, .05 + k * .29, 0], [0, .05 + q * .29, 0], .036 - k * .008, .036 - q * .008, 9, [a[0], a[1] + (a[3] - a[1]) * k, a[2], a[1] + (a[3] - a[1]) * q]); mark(); } }
  else if (id === 'chicken') { tube(s, at, [0, -.09, 0], [0, .25, 0], .003, .002, 4, C.wood); mark(); for (let i = 0; i < bites; i++) { const a = C.chicken, k = i / bites, q = (i + 1) / bites, m = .035 + (k + q) / 2 * .2; tube(s, at, [0, .037 + k * .2, 0], [0, m, 0], .017, .026, 8, [a[0], a[1] + (a[3] - a[1]) * k, a[2], a[1] + (a[3] - a[1]) * (k + q) / 2]); tube(s, at, [0, m, 0], [0, .033 + q * .2, 0], .026, .016, 8, [a[0], a[1] + (a[3] - a[1]) * (k + q) / 2, a[2], a[1] + (a[3] - a[1]) * q], 0xffffff, a); mark(); } }
  else if (id === 'juice') { tube(s, at, [0, -.075, 0], [0, .085, 0], .029, .04, 10, C.liquid, 0xffffff, C.paper); tube(s, at, [.008, .08, 0], [.02, .16, 0], .0035, .0035, 5, C.paper); for (let i = 0; i <= bites; i++) mark(); }
  else if (id === 'lobster') { tube(s, at, [0, -.02, 0], [0, .012, 0], .055, .078, 8, C.paper, 0xffffff, C.paper); mark(); for (let i = 0; i < bites; i++) { if (i === 0) tail(s, at, 0, .014, .0, .95, C); else cake(s, at, (i % 2 ? .02 : -.02), .04, -.055 + i * .024, .021, .014, C.lobster, { n: 6 }); mark(); } }
  else { cup(.045, .046); mark(); const e = C[id]; for (let i = 0; i < bites; i++) { const a = (i / bites - .5) * 1.2; cake(s, at, Math.sin(a) * .018, .022 + i * .013, -.008 + i * .005, id === 'mochi' ? .036 : .043, id === 'mochi' ? .034 : .02, e, { n: 9, long: id === 'egg' ? 1.2 : 1, dome: id === 'mochi' ? 1 : .8, foot: id === 'mochi' ? .7 : 1 }); mark(); } }
  return marks;
}

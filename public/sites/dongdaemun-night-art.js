// The picture sheet of the Dongdaemun night: tarpaulin, clothes, bundles, lorry and coach. All drawn by hand, no marks of any maker.
const { random, floor, PI, sin } = Math;
const R = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)];
const CLOTH = ['#2d3440', '#8a2f2b', '#d8d2c4', '#5b6b50', '#c79a3c', '#38506e', '#1f1f22', '#b98a72', '#7c7f86', '#e9e6df', '#6b3f55', '#2f5d57'];
const warm = (c, w, h, k = .5) => { c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${255 * k | 0},${205 * k | 0},${140 * k | 0})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; };

function tarp(c, w, h) {
  c.fillStyle = '#e2ae1c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = R(0, w), g = c.createLinearGradient(x - 14, 0, x + 14, 0), a = R(.03, .13); g.addColorStop(0, 'rgba(90,50,0,0)'); g.addColorStop(.45, `rgba(90,50,0,${a})`); g.addColorStop(.6, `rgba(255,240,170,${a})`); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(x - 14, 0, 28, h); }
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(80,55,20,${R(.03, .1)})`; c.fillRect(R(0, w), R(0, h), R(2, 22), R(1, 5)); }
  c.strokeStyle = 'rgba(120,75,0,.35)'; c.lineWidth = 2; c.strokeRect(3, 3, w - 6, h - 6);
}
const lamp = (c, w, h, x, y, r, a = '#e09a34', b = '#5a3206') => { const g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
function shirt(c, x, y, w, h, col, trousers) {
  c.fillStyle = col; c.beginPath();
  if (trousers) { c.moveTo(x - w * .3, y); c.lineTo(x + w * .3, y); c.lineTo(x + w * .34, y + h); c.lineTo(x + w * .06, y + h); c.lineTo(x, y + h * .35); c.lineTo(x - w * .06, y + h); c.lineTo(x - w * .34, y + h); }
  else { c.moveTo(x - w * .12, y); c.lineTo(x + w * .12, y); c.lineTo(x + w * .5, y + h * .16); c.lineTo(x + w * .42, y + h * .62); c.lineTo(x + w * .3, y + h * .6); c.lineTo(x + w * .3, y + h); c.lineTo(x - w * .3, y + h); c.lineTo(x - w * .3, y + h * .6); c.lineTo(x - w * .42, y + h * .62); c.lineTo(x - w * .5, y + h * .16); }
  c.closePath(); c.fill(); c.save(); c.clip();
  for (let i = 0; i < 6; i++) { c.fillStyle = i & 1 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.16)'; c.fillRect(x + R(-.5, .5) * w, y, R(1, 5), h); }
  if (!trousers && random() < .35) { c.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 6; k++) c.fillRect(x - w * .5, y + h * (.22 + k * .13), w, h * .03); }
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - .7, y + h * .05, 1.5, h * .9); c.restore();
}
function folded(c, w, h, kind) { // the table from above
  c.fillStyle = '#4a4038'; c.fillRect(0, 0, w, h);
  if (kind < 2) { const nx = kind ? 7 : 6, ny = 4; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (i + .06) * w / nx, y = (j + .07) * h / ny, a = w / nx * .88, b = h / ny * .86; c.save(); c.translate(x + a / 2, y + b / 2); c.rotate(R(-.07, .07)); c.fillStyle = pick(CLOTH); c.fillRect(-a / 2, -b / 2, a, b); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-a / 2, b * .28, a, b * .22); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-a / 2, -b / 2, a, b * .1); c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(0, -b * .42, a * .16, 0, PI); c.stroke(); c.restore(); } }
  else if (kind === 2) for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const x = (i + .5) * w / 8, y = (j + .5) * h / 3; c.fillStyle = pick(CLOTH); c.beginPath(); c.ellipse(x, y, w * .05, h * .11, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + h * .09, w * .045, h * .05, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x - 3, y - 4, 3, 0, 7); c.fill(); }
  else for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = (i + .12) * w / 6, y = (j + .28) * h / 2, a = w / 6 * .78, b = h / 2 * .6; c.strokeStyle = '#2b1c12'; c.lineWidth = 3; c.beginPath(); c.arc(x + a / 2, y, a * .28, PI, 0); c.stroke(); c.fillStyle = pick(['#5b3521', '#1d1b1c', '#8b5a33', '#6d2a26', '#b9a184', '#2c3c4b']); c.fillRect(x, y, a, b); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + b * .34, a, 2); c.fillStyle = '#c8a24a'; c.fillRect(x + a * .44, y + b * .3, a * .12, b * .14); }
  for (let i = 0; i < 5; i++) { c.fillStyle = '#f4efe2'; const x = R(.05, .85) * w; c.fillRect(x, h - 17, 24, 13); c.fillStyle = '#b3261e'; c.fillRect(x + 4, h - 13, 16, 5); }
}
function bag(c, w, h, base, see) { // a big vinyl bag full of clothes, taped
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  if (see) for (let i = 0; i < 60; i++) { c.fillStyle = pick(CLOTH); c.globalAlpha = .28; c.beginPath(); c.ellipse(R(0, w), R(0, h), R(8, 26), R(5, 12), R(0, 3), 0, 7); c.fill(); c.globalAlpha = 1; }
  for (let i = 0; i < 70; i++) { c.strokeStyle = random() < .5 ? `rgba(255,255,255,${R(.08, .3)})` : `rgba(0,0,0,${R(.06, .22)})`; c.lineWidth = R(.6, 2.4); const x = R(0, w), y = R(0, h); c.beginPath(); c.moveTo(x, y); c.lineTo(x + R(-22, 22), y + R(-22, 22)); c.stroke(); }
  c.fillStyle = 'rgba(196,150,86,.85)'; c.fillRect(0, h * .46, w, h * .07); c.fillRect(w * .24, 0, w * .045, h); c.fillRect(w * .74, 0, w * .045, h);
  c.fillStyle = '#f5f1e6'; c.fillRect(w * .42, h * .3, w * .16, h * .13); c.fillStyle = '#23262b'; for (let k = 0; k < 3; k++) c.fillRect(w * .435, h * (.32 + k * .035), w * R(.07, .13), h * .013);
}
const glass = (c, x, y, w, h, lit) => { c.fillStyle = lit || '#1c252c'; c.fillRect(x, y, w, h); if (!lit) { c.fillStyle = 'rgba(190,215,230,.18)'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * .5, y); c.lineTo(x + w * .75, y); c.lineTo(x + w * .25, y + h); c.fill(); } };
export const SIGNS = ['별빛니트', '새벽데님', '달토끼상사', '부산행', '대구행', '광주행'];

/** all cells of the sheet, by name */
export function art(s) {
  const W = s.w, H = s.h;
  // cut out pictures: the paper is taken away, also from the margin, so that no white line stays round them
  const cut = (w, h, draw, light) => {
    const uv = s.cell(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); draw(c, a, b); }, light), x = uv[0] * W, y = (1 - uv[3]) * H, c = s.day;
    c.clearRect(x - 4, y - 4, w + 8, 4); c.clearRect(x - 4, y + h, w + 8, 4); c.clearRect(x - 4, y - 4, 4, h + 8); c.clearRect(x + w, y - 4, 4, h + 8); return uv;
  };
  // the same picture by day and, as the bulbs show it, by night
  const both = (w, h, draw, k = .5) => { let pic; return s.cell(w, h, (c, a, b) => { draw(c, a, b); pic = c.getImageData(s.sx - 4 - a, s.sy + 4, a, b); }, (c, a, b) => { c.putImageData(pic, s.sx - 4 - a, s.sy + 4); warm(c, a, b, k); }); };
  const A = {};
  A.roof = s.cell(240, 120, tarp, (c, w, h) => { lamp(c, w, h, w / 2, h * .75, w * .62, '#8f5f18', '#33200a'); });
  A.wall = s.cell(240, 160, tarp, (c, w, h) => { lamp(c, w, h, w / 2, h * .18, w * .7, '#b27a28', '#3d2408'); });
  A.hem = s.cell(240, 28, (c, w, h) => { c.fillStyle = '#d29a12'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3e9cf'; c.fillRect(0, h * .62, w, 4); c.fillStyle = 'rgba(90,50,0,.3)'; for (let x = 0; x < w; x += 20) c.fillRect(x, 0, 2, h); }, (c, w, h) => { c.fillStyle = '#4a2f0c'; c.fillRect(0, 0, w, h); });
  A.goods = [0, 1, 2, 3].map(k => both(168, 84, (c, w, h) => folded(c, w, h, k), .5));
  A.back = both(240, 130, (c, w, h) => { tarp(c, w, h); c.fillStyle = '#777'; c.fillRect(0, 8, w, 3); for (let i = 0; i < 9; i++) shirt(c, 15 + i * 26.5, 11, 32, R(74, 112), pick(CLOTH), i % 4 === 3); }, .48);
  A.rail = cut(150, 118, (c, w, h) => { for (let i = 0; i < 9; i++) shirt(c, 13 + i * 15.5, 4, 28, R(80, 110), pick(CLOTH), i % 5 === 4); c.fillStyle = '#9a9a9a'; c.fillRect(0, 1, w, 4); }, (c, w, h) => { lamp(c, w, h, w / 2, 0, w, '#6a4a28', '#1c1208'); });
  A.bulb = cut(28, 40, (c, w) => { c.fillStyle = '#222'; c.fillRect(w / 2 - 4, 0, 8, 13); c.fillStyle = '#fff6da'; c.beginPath(); c.arc(w / 2, 26, 12, 0, 7); c.fill(); }, (c, w) => { c.fillStyle = '#fff0c4'; c.beginPath(); c.arc(w / 2, 26, 13, 0, 7); c.fill(); });
  A.stack = both(96, 64, (c, w, h) => { for (let k = 0; k < 9; k++) { c.fillStyle = pick(CLOTH); c.fillRect(0, k * h / 9, w, h / 9 + 1); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, (k + 1) * h / 9 - 2, w, 2); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, k * h / 9, w, 1.5); } }, .42);
  A.cloth = both(96, 64, (c, w, h) => { c.fillStyle = '#7d1f26'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 12) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x + R(0, 6), 0, 5, h); } }, .3);
  A.bags = [['#2f62a8', 0], ['#cfd6d8', 1], ['#1b1c20', 0], ['#a9b5a6', 1]].map(([col, see]) => both(120, 120, (c, w, h) => bag(c, w, h, col, see), .2));
  A.front = s.cell(110, 110, (c, w, h) => { c.fillStyle = '#e8e9e6'; c.fillRect(0, 0, w, h); glass(c, 8, 12, w - 16, 42); c.fillStyle = '#25282b'; c.fillRect(0, h - 20, w, 20); c.fillRect(30, 64, 50, 12); c.fillStyle = '#f2efe0'; c.fillRect(6, 64, 20, 13); c.fillRect(w - 26, 64, 20, 13); c.fillStyle = '#e9e9e9'; c.fillRect(38, h - 17, 34, 10); }, (c, w) => { c.fillStyle = '#ffefc8'; c.fillRect(7, 65, 18, 11); c.fillRect(w - 25, 65, 18, 11); });
  A.cab = s.cell(110, 110, (c, w, h) => { c.fillStyle = '#e8e9e6'; c.fillRect(0, 0, w, h); glass(c, 22, 14, 62, 38); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.strokeRect(16, 9, 74, 84); c.fillStyle = '#222'; c.fillRect(74, 60, 11, 4); c.fillRect(0, h - 12, w, 12); });
  A.bed = s.cell(160, 40, (c, w, h) => { c.fillStyle = '#2f5f9e'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 20) { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x, 0, 3, h); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x + 3, 0, 2, h); } c.fillStyle = 'rgba(70,45,25,.35)'; for (let i = 0; i < 14; i++) c.fillRect(R(0, w), R(0, h), R(2, 9), 2); }, (c, w, h) => { c.fillStyle = '#8c1410'; c.fillRect(1, h - 12, 7, 6); c.fillRect(w - 8, h - 12, 7, 6); });
  A.wheel = cut(64, 64, (c, w) => { const m = w / 2, d = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(m, m, r, 0, 7); c.fill(); }; d(31, '#17181a'); d(20, '#8d9093'); d(16, '#5e6266'); d(6, '#b7babd'); for (let i = 0; i < 6; i++) { c.fillStyle = '#222'; c.beginPath(); c.arc(m + 11 * sin(i * PI / 3), m + 11 * Math.cos(i * PI / 3), 2.4, 0, 7); c.fill(); } });
  A.coach = s.cell(440, 124, (c, w, h) => { c.fillStyle = '#dfe3e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#29507f'; c.beginPath(); c.moveTo(0, 86); c.lineTo(w * .6, 70); c.lineTo(w, 86); c.lineTo(w, 100); c.lineTo(0, 100); c.fill(); for (let i = 0; i < 8; i++) glass(c, 10 + i * 48, 20, 45, 40); c.fillStyle = '#23282d'; c.fillRect(398, 18, 32, 92); glass(c, 401, 21, 26, 60); c.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.strokeRect(80 + i * 62, 80, 58, 28); },
    (c, w) => { for (let i = 0; i < 8; i++) { const g = c.createLinearGradient(0, 20, 0, 60); g.addColorStop(0, '#8f7a4a'); g.addColorStop(1, '#2c2415'); c.fillStyle = g; c.fillRect(11 + i * 48, 21, 43, 38); c.fillStyle = '#1b1714'; for (let k = 0; k < 2; k++) c.fillRect(17 + i * 48 + k * 20, 42, 13, 18); } c.fillStyle = '#6a5a36'; c.fillRect(402, 22, 24, 56); });
  A.nose = s.cell(110, 124, (c, w, h) => { c.fillStyle = '#dfe3e6'; c.fillRect(0, 0, w, h); glass(c, 6, 20, w - 12, 52); c.fillStyle = '#111'; c.fillRect(22, 5, w - 44, 12); c.fillStyle = '#29507f'; c.fillRect(0, 84, w, 14); c.fillStyle = '#efece0'; c.fillRect(6, 100, 22, 11); c.fillRect(w - 28, 100, 22, 11); }, (c, w) => { c.fillStyle = '#ff9a2e'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillText('전세 대구', w / 2, 15); c.fillStyle = '#ffeec2'; c.fillRect(7, 101, 20, 9); c.fillRect(w - 27, 101, 20, 9); });
  const sign = t => (c, w, h) => { c.fillStyle = /행$/.test(t) ? '#17457c' : '#8c1f1b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `bold ${h * .62 | 0}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * .54, w - 12); };
  A.signs = SIGNS.map(t => both(128, 40, sign(t), 1));
  return A;
}

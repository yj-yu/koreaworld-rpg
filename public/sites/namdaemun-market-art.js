// The picture sheet of Namdaemun Market, drawn by hand in code: goods, awnings, handwritten price cards, market signs.
// Every cell draws the same picture twice: by day, and darker and warmer for the light of the bulbs at night.
const { sin, cos, PI, floor, min } = Math;
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
let seed = 1; const R = () => (seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((seed ^ seed >>> 13) >>> 0) / 4294967296), pick = a => a[floor(R() * a.length)], rr = (a, b) => a + R() * (b - a);
const CLOTH = ['#b3262e', '#27406f', '#e6dfd0', '#2d2d33', '#c98a2b', '#5c7d4d', '#8d4a77', '#7fa6c4', '#d9c3a5', '#6b4a35', '#d8677c', '#3f7f86', '#f1efe8', '#8b8f96'];
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } };
const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const text = (c, s, x, y, px, fill, o = {}) => { c.font = `${o.weight || 700} ${px}px ${FONT}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; if (o.line) { c.strokeStyle = o.line; c.lineWidth = o.lw || 4; c.lineJoin = 'round'; c.strokeText(s, x, y, o.max); } c.fillText(s, x, y, o.max); };
const shade = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, a); g.addColorStop(1, b); rect(c, x, y, w, h, g); };
// soft folds over what is already painted
function folds(c, x, y, w, h, n, dark = .22) { for (let i = 0; i < n; i++) { const a = rr(x, x + w), b = rr(y, y + h * .5), l = rr(h * .25, h * .7), k = rr(-w * .06, w * .06); c.strokeStyle = i & 1 ? `rgba(0,0,0,${dark})` : 'rgba(255,255,255,.16)'; c.lineWidth = rr(1, 3); c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + k * 2, b + l / 2, a + k, b + l); c.stroke(); } }
function pattern(c, x, y, w, h) {
  const t = R();
  if (t < .16) for (let i = 0; i < w; i += 9) rect(c, x + i, y, 4, h, 'rgba(255,255,255,.3)');
  else if (t < .3) for (let i = 0; i < h; i += 10) rect(c, x, y + i, w, 4, 'rgba(255,255,255,.35)');
  else if (t < .42) { for (let i = 0; i < h; i += 11) rect(c, x, y + i, w, 3, 'rgba(0,0,0,.3)'); for (let i = 0; i < w; i += 11) rect(c, x + i, y, 3, h, 'rgba(255,240,200,.28)'); }
  else if (t < .6) for (let i = 0; i < w * h / 130; i++) { c.fillStyle = pick(['#f6d6de', '#ffe9a8', '#fff', '#e0485a']); c.beginPath(); c.arc(rr(x, x + w), rr(y, y + h), rr(1.2, 3), 0, 7); c.fill(); }
}
// one garment on a hanger, front view, inside w x h
function garment(c, x, y, w, h, type, col) {
  const p = (a, b) => [x + a * w, y + b * h]; c.save();
  c.strokeStyle = '#8f9499'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(...p(.5, 0)); c.lineTo(...p(.5, .05)); c.stroke();
  const top = [p(.36, .05), p(.5, .1), p(.64, .05), p(.82, .11), p(.98, .5), p(.85, .55), p(.76, .32), p(.78, .97), p(.22, .97), p(.24, .32), p(.15, .55), p(.02, .5), p(.18, .11)];
  const pants = [p(.27, .05), p(.73, .05), p(.83, .98), p(.57, .98), p(.5, .4), p(.43, .98), p(.17, .98)];
  const dress = [p(.36, .04), p(.5, .1), p(.64, .04), p(.8, .13), p(.74, .28), p(.66, .24), p(.68, .45), p(.92, .97), p(.08, .97), p(.32, .45), p(.34, .24), p(.26, .28), p(.2, .13)];
  const hanbok = [p(.36, .05), p(.5, .15), p(.64, .05), p(.98, .3), p(.96, .42), p(.66, .34), p(.95, .98), p(.05, .98), p(.34, .34), p(.04, .42), p(.02, .3)];
  poly(c, { top, vest: top, coat: top, pants, dress, hanbok }[type]); c.fillStyle = col; c.fill(); c.clip();
  if (type === 'hanbok') { rect(c, x, y, w, h * .36, pick(['#f3d34a', '#e9eef0', '#7cc48a'])); poly(c, [p(.44, .1), p(.56, .3), p(.5, .36), p(.38, .12)], '#fff'); rect(c, x + w * .5, y + h * .3, w * .07, h * .34, '#b9203a'); folds(c, x, y + h * .4, w, h * .6, 12); }
  else {
    if (type !== 'coat') pattern(c, x, y, w, h);
    if (type === 'coat') { for (let i = .16; i < 1; i += .1) { rect(c, x, y + i * h, w, 1.6, 'rgba(0,0,0,.35)'); rect(c, x, y + i * h + 2, w, 1.6, 'rgba(255,255,255,.2)'); } rect(c, x + w * .49, y, 2.2, h, '#d8d8d8'); }
    if (type === 'top' && R() < .5) { rect(c, x + w * .495, y + h * .08, 1.5, h, 'rgba(0,0,0,.4)'); for (let i = .18; i < .95; i += .12) rect(c, x + w * .515, y + i * h, 2, 2, '#fff'); }
    folds(c, x, y, w, h, 9);
  }
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(0,0,0,.38)'); g.addColorStop(.3, 'rgba(255,255,255,.08)'); g.addColorStop(.7, 'rgba(0,0,0,.02)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); rect(c, x, y, w, h, g);
  c.restore();
}
const rail = (types, n, cols, lift = 0) => (c, w, h) => { c.clearRect(0, 0, w, h); const s = w / n; for (let i = 0; i < n; i++) garment(c, i * s - s * .1, 1 + lift * R() * h, s * 1.2, h * rr(.86, .98), pick(types), pick(cols)); rect(c, 0, 0, w, 2, '#9aa0a5'); };
function capShape(c, x, y, r, col, kind) {
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 2, y + 4, r * 1.05, r * .62, 0, 0, 7); c.fill();
  const g = c.createRadialGradient(x - r * .3, y - r * .5, 1, x, y, r * 1.3); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
  const lay = f => { c.fillStyle = col; f(); c.fill(); c.fillStyle = g; f(); c.fill(); };
  if (kind === 1) lay(() => { c.beginPath(); c.ellipse(x, y + r * .3, r * 1.15, r * .42, 0, 0, 7); });
  lay(() => { c.beginPath(); c.arc(x, y, r * .8, PI, 0); c.lineTo(x + r * .8, y + r * .35); c.lineTo(x - r * .8, y + r * .35); c.closePath(); });
  if (kind === 0) lay(() => { c.beginPath(); c.ellipse(x + r * .25, y + r * .42, r * .85, r * .22, 0, 0, 7); });
  if (kind === 2) { rect(c, x - r * .82, y + r * .1, r * 1.64, r * .32, 'rgba(255,255,255,.75)'); c.fillStyle = '#eee'; c.beginPath(); c.arc(x, y - r * .85, r * .24, 0, 7); c.fill(); }
  else rect(c, x - r * .8, y + r * .12, r * 1.6, r * .16, 'rgba(0,0,0,.4)');
}
const grid = (c, w, h, bg, line) => { rect(c, 0, 0, w, h, bg); for (let i = 0; i < w; i += 12) rect(c, i, 0, 1.4, h, line); for (let i = 0; i < h; i += 12) rect(c, 0, i, w, 1.4, line); };
function bag(c, x, y, w, h, col) {
  c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * .28, y + h * .4); c.bezierCurveTo(x + w * .3, y - h * .05, x + w * .7, y - h * .05, x + w * .72, y + h * .4); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + 4, y + h * .36, w, h * .62); poly(c, [[x + w * .08, y + h * .34], [x + w * .92, y + h * .34], [x + w, y + h * .95], [x, y + h * .95]], col);
  shade(c, x, y + h * .34, w, h * .61, 'rgba(255,255,255,.22)', 'rgba(0,0,0,.35)'); rect(c, x + w * .2, y + h * .58, w * .6, 1.6, 'rgba(0,0,0,.45)'); rect(c, x + w * .44, y + h * .42, w * .12, h * .06, '#d9b65a');
}
const card = (a, b, bg, ink, ink2) => (c, w, h) => { rect(c, 0, 0, w, h, bg); shade(c, 0, 0, w, h, 'rgba(255,255,255,.2)', 'rgba(90,60,20,.18)'); c.save(); c.translate(w / 2, h / 2); c.rotate(-.035); text(c, a, 0, -h * .2, h * .34, ink, { weight: 900, max: w * .92 }); text(c, b, 0, h * .22, h * .36, ink2, { weight: 900, max: w * .92 }); c.fillStyle = ink2; c.fillRect(-w * .38, h * .43, w * .76, 2.5); c.restore(); };
const plate = (s, bg, ink) => (c, w, h) => { rect(c, 0, 0, w, h, bg); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8); const n = s.length, p = min((h - 12) / n, w * .72); for (let i = 0; i < n; i++) text(c, s[i], w / 2, 6 + (i + .5) * (h - 12) / n, p, ink, { weight: 900 }); };

/** paints everything, a cell at a time; pause() is awaited whenever a slice has taken its share */
export async function paint(s, pause) {
  const C = {}; let k = 0, t = performance.now();
  const cell = async (id, w, h, draw, light = .42) => {
    const n = 7919 * ++k, go = c => { seed = n; draw(c, w, h); };
    C[id] = s.cell(w, h, go, light && (c => { go(c); c.globalCompositeOperation = 'source-atop'; rect(c, 0, 0, w, h, `rgba(20,9,0,${1 - light})`); c.globalCompositeOperation = 'source-over'; }));
    if (performance.now() - t > 5) { await pause(); t = performance.now(); }
  };
  // 256 high
  await cell('heap', 256, 256, (c, w, h) => { // clothes thrown together: folded scraps over each other, light from above
    rect(c, 0, 0, w, h, '#3a3038');
    for (let i = 0; i < 210; i++) { const x = rr(-10, w), y = rr(-10, h), l = rr(24, 62), q = rr(12, 30), a = rr(0, 6.3), col = pick(CLOTH); c.save(); c.translate(x, y); c.rotate(a); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 5; c.shadowOffsetY = 3; c.beginPath(); c.moveTo(-l / 2, -q / 2); c.quadraticCurveTo(0, -q * rr(.4, .9), l / 2, -q / 2); c.quadraticCurveTo(l * .62, 0, l / 2, q / 2); c.quadraticCurveTo(0, q * rr(.2, .9), -l / 2, q / 2); c.closePath(); c.fillStyle = col; c.fill(); c.shadowColor = 'transparent'; c.clip(); pattern(c, -l / 2, -q / 2, l, q); folds(c, -l / 2, -q / 2, l, q * 1.5, 3, .35); c.restore(); }
  });
  await cell('hats', 248, 256, (c, w, h) => { grid(c, w, h, '#dfe3e2', '#a9b0b1'); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) capShape(c, 22 + i * 41 + (j & 1) * 3, 28 + j * 41, 19, pick(CLOTH), floor(R() * 3)); });
  await cell('bags', 248, 256, (c, w, h) => { grid(c, w, h, '#e6e2da', '#b5b0a6'); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) bag(c, 4 + i * 49 + rr(-2, 2), 2 + j * 63, rr(38, 46), rr(54, 62), pick(['#6b3f28', '#1f1f24', '#a2582c', '#b9a07c', '#7b1f2b', '#2d4465', '#d7c6a3', '#46563a', '#c36a7d'])); });
  await cell('kids', 216, 256, (c, w, h) => { grid(c, w, h, '#f3ead7', '#cdbfa4'); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) garment(c, i * 43, 4 + j * 84, 44, 80, pick(['top', 'dress', 'pants', 'hanbok', 'top']), pick(['#f2a0b0', '#8fc7e8', '#ffd75e', '#a6d49a', '#e4574f', '#f7f3ea', '#5a7fc0', '#c79be0'])); }, .72);
  // 168 high
  await cell('garA', 320, 168, rail(['coat', 'top', 'top', 'vest', 'coat'], 6, CLOTH), .72);
  await cell('garB', 320, 168, rail(['dress', 'pants', 'top', 'dress'], 6, ['#c9415a', '#23325c', '#e9ddc4', '#5a7d56', '#d98f3b', '#7a4f86', '#2b2b30', '#96b6cb']), .72);
  await cell('scarf', 240, 168, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 13; i++) { const x = i * 18.4 + 1, l = h * rr(.72, .97), col = pick(['#c2304a', '#e8b23a', '#2f7a84', '#ece4d4', '#7d4a94', '#e07a9a', '#2c3f70', '#8aa65c', '#c9662e']); c.save(); c.beginPath(); c.rect(x, 0, 17.4, l); c.clip(); rect(c, x, 0, 18, l, col); pattern(c, x, 0, 18, l); folds(c, x, 0, 18, l * 1.5, 7, .3); shade(c, x, 0, 3, l, 'rgba(0,0,0,.4)', 'rgba(0,0,0,.4)'); for (let q = 0; q < 6; q++) c.clearRect(x + q * 3, l - 7, 1.4, 7); c.restore(); } });
  await cell('tarp', 112, 168, (c, w, h) => { rect(c, 0, 0, w, h, '#2f62a0'); for (let i = 0; i < w; i += 4) rect(c, i, 0, 1, h, 'rgba(255,255,255,.08)'); for (let i = 0; i < h; i += 4) rect(c, 0, i, w, 1, 'rgba(0,0,0,.1)'); folds(c, -10, -20, w + 20, h * 1.7, 34, .34); c.strokeStyle = '#e6d9a8'; c.lineWidth = 2.4; for (const a of [.3, .72]) { c.beginPath(); c.moveTo(0, h * a); c.quadraticCurveTo(w / 2, h * a + 7, w, h * a); c.stroke(); } }, .12);
  // 128 high: trays and shelves
  await cell('socks', 248, 128, (c, w, h) => { rect(c, 0, 0, w, h, '#c9b48e'); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const x = 3 + i * 27.3, y = 3 + j * 31, col = pick(CLOTH.concat('#f2b8c6', '#ffe08a', '#bfe0c8')); rect(c, x + 2, y + 3, 24, 27, 'rgba(0,0,0,.45)'); rect(c, x, y, 24, 27, col); c.save(); c.beginPath(); c.rect(x, y, 24, 27); c.clip(); pattern(c, x, y, 24, 27); c.restore(); rect(c, x + 11.4, y, 1.4, 27, 'rgba(0,0,0,.4)'); rect(c, x, y + 9, 24, 8, '#f4f0e4'); rect(c, x + 5, y + 12, 14, 2, '#b13a3a'); shade(c, x, y, 24, 27, 'rgba(255,255,255,.2)', 'rgba(0,0,0,.25)'); } });
  await cell('glasses', 248, 128, (c, w, h) => { rect(c, 0, 0, w, h, '#f1f0ec'); for (let j = 0; j < 5; j++) { rect(c, 0, j * 25.6 + 21, w, 3, '#b9bcbd'); for (let i = 0; i < 7; i++) { const x = 5 + i * 35, y = j * 25.6 + 12, col = pick(['#141416', '#5a2d18', '#8d2433', '#24364f', '#b48a3c', '#3c3c3c']), sun = R() < .4; c.strokeStyle = col; c.lineWidth = 2.4; for (const a of [6, 21]) { c.beginPath(); c.ellipse(x + a, y, 6.4, 5.4, 0, 0, 7); c.fillStyle = sun ? pick(['#2a2a30', '#4c3524', '#2b4a48']) : 'rgba(190,215,225,.6)'; c.fill(); c.stroke(); } c.beginPath(); c.moveTo(x + 12, y - 2); c.lineTo(x + 15, y - 2); c.moveTo(x, y - 2); c.lineTo(x - 2, y - 7); c.moveTo(x + 27, y - 2); c.lineTo(x + 29, y - 7); c.stroke(); } } }, .8);
  await cell('camera', 248, 128, (c, w, h) => { rect(c, 0, 0, w, h, '#33291f'); for (let j = 0; j < 3; j++) { shade(c, 0, j * 43, w, 40, 'rgba(255,236,190,.5)', 'rgba(60,40,20,.2)'); rect(c, 0, j * 43 + 38, w, 5, '#c9c4b8'); for (let i = 0; i < 6; i++) { const x = 6 + i * 41, y = j * 43 + 12, col = pick(['#17181a', '#17181a', '#2b2b2e', '#5b3b27']); rect(c, x, y + 4, 33, 22, col); rect(c, x, y + 4, 33, 6, '#b9bcbe'); rect(c, x + 11, y, 11, 6, '#a4a8ab'); c.fillStyle = '#0a0a0c'; c.beginPath(); c.arc(x + 16.5, y + 17, 8.6, 0, 7); c.fill(); c.strokeStyle = '#8d9194'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#38538a'; c.beginPath(); c.arc(x + 16.5, y + 17, 4.2, 0, 7); c.fill(); rect(c, x + 13.5, y + 13.5, 2.6, 2.6, '#dfe9ff'); rect(c, x + 26, y + 29, 9, 6, '#fff'); } } }, .95);
  await cell('ginseng', 248, 128, (c, w, h) => { rect(c, 0, 0, w, h, '#5f7d44'); for (let i = 0; i < 260; i++) { c.fillStyle = pick(['#4c6b35', '#7f9a57', '#3d5a2c']); c.fillRect(rr(0, w), rr(0, h), 9, 2); } for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { const x = 9 + i * 20.4 + rr(-2, 2), y = 4 + j * 42, l = rr(17, 22); const col = pick(['#e2c58d', '#d5b173', '#ead3a4', '#c99b5e']); c.strokeStyle = 'rgba(30,20,5,.55)'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(x + 2, y + 6); c.lineTo(x + 2, y + l); c.stroke(); c.strokeStyle = col; c.lineWidth = 8; c.beginPath(); c.moveTo(x, y + 5); c.lineTo(x + rr(-1, 1), y + l); c.stroke(); c.lineWidth = 3; for (const q of [-1, 0, 1]) { c.beginPath(); c.moveTo(x, y + l); c.quadraticCurveTo(x + q * 4, y + l + 7, x + q * 7 + rr(-2, 2), y + 38); c.stroke(); } c.strokeStyle = 'rgba(110,70,20,.45)'; c.lineWidth = 1; for (let q = 6; q < l; q += 4) { c.beginPath(); c.moveTo(x - 4, y + q); c.lineTo(x + 4, y + q); c.stroke(); } } });
  // 128 high, the rest
  await cell('gim', 160, 128, (c, w, h) => { shade(c, 0, 0, w, h, '#143b24', '#0c2617'); rect(c, 0, 0, w, 14, '#d5ad46'); rect(c, 0, h - 14, w, 14, '#d5ad46'); c.fillStyle = '#0a0f0b'; c.fillRect(14, 26, 52, 76); for (let i = 0; i < 90; i++) { c.fillStyle = pick(['#1f3a26', '#314f33', '#111']); c.fillRect(rr(14, 62), rr(26, 100), rr(2, 6), 1); } text(c, '구운', 112, 42, 26, '#f7e7b8'); text(c, '김', 112, 78, 44, '#fff', { weight: 900 }); }, .4);
  await cell('dolls', 248, 128, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = 16 + i * 30.8, g = i % 2; poly(c, [[x - 5, 52], [x + 5, 52], [x + 15, 126], [x - 15, 126]], g ? pick(['#2d4f96', '#5c5f66']) : pick(['#c92f49', '#e06a8c', '#7b3f8f'])); folds(c, x - 13, 54, 26, 80, 7); poly(c, [[x - 6, 36], [x + 6, 36], [x + 15, 60], [x + 11, 65], [x + 6, 55], [x - 6, 55], [x - 11, 65], [x - 15, 60]], pick(['#f3d24a', '#eef0ea', '#8fd0a4', '#f7c6cf'])); rect(c, x - 1, 46, 3, 26, '#b7203a'); c.fillStyle = '#f3d3b5'; c.beginPath(); c.ellipse(x, 24, 8.5, 10, 0, 0, 7); c.fill(); c.fillStyle = '#17120f'; c.beginPath(); c.arc(x, 20, 9.6, PI, 0); c.fill(); if (g) { rect(c, x - 14, 13, 28, 3, '#17120f'); rect(c, x - 6, 2, 12, 12, '#17120f'); } else { c.beginPath(); c.arc(x, 7, 5, 0, 7); c.fill(); rect(c, x - 8, 15, 16, 2.4, '#d8323f'); } rect(c, x - 4, 24, 2, 2, '#222'); rect(c, x + 2, 24, 2, 2, '#222'); rect(c, x - 1.5, 29, 3, 1.5, '#c23'); } });
  await cell('tools', 200, 128, (c, w, h) => { c.clearRect(0, 0, w, h); rect(c, 0, 3, w, 3, '#7c8185'); for (let i = 0; i < 9; i++) { const x = 12 + i * 22, t = i % 4, l = rr(62, 82); rect(c, x - 1.6, 5, 3.4, l, '#aeb4b8'); rect(c, x + .8, 5, 1, l, '#eef2f4'); c.fillStyle = '#c3c9cc'; c.beginPath(); if (t === 0) c.arc(x, l + 10, 10, 0, 7); else if (t === 1) { c.arc(x, l + 14, 10, 0, 7); } else if (t === 2) c.rect(x - 8, l, 16, 30); else c.ellipse(x, l + 12, 7, 14, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(40,46,52,.55)'; c.beginPath(); c.ellipse(x + 2, l + 13, 5, 6, 0, 0, 7); c.fill(); if (t === 2) for (let q = 0; q < 3; q++) c.clearRect(x - 5 + q * 4, l + 5, 1.8, 20); } });
  await cell('sack', 128, 128, (c, w, h) => { shade(c, 0, 0, w, h, '#e9ecee', '#aab2b8'); for (let i = 0; i < 26; i++) { c.globalAlpha = .35; c.fillStyle = pick(CLOTH); c.beginPath(); c.ellipse(rr(0, w), rr(0, h), rr(10, 26), rr(8, 18), rr(0, 3), 0, 7); c.fill(); } c.globalAlpha = 1; for (let i = 0; i < 44; i++) { const x = rr(0, w), y = rr(0, h); c.strokeStyle = i % 3 ? 'rgba(255,255,255,.65)' : 'rgba(40,50,60,.3)'; c.lineWidth = rr(.8, 2.6); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + rr(-14, 14), y + 12, x + rr(-24, 24), y + rr(10, 34)); c.stroke(); } c.strokeStyle = '#d23a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 40); c.lineTo(w, 46); c.moveTo(0, 90); c.lineTo(w, 86); c.stroke(); }, .22);
  await cell('carton', 96, 128, (c, w, h) => { shade(c, 0, 0, w, h, '#c79d66', '#a67c48'); for (let i = 0; i < 40; i++) rect(c, 0, rr(0, h), w, 1, 'rgba(90,55,20,.12)'); rect(c, 0, h * .44, w, 15, 'rgba(222,196,140,.9)'); text(c, '남대문', w * .5, 26, 22, '#3a2b1a'); text(c, '취급주의', w * .5, 98, 17, '#b0302a'); }, .25);
  for (const [id, a] of [['red', '#c4252c'], ['blue', '#2458a6']]) await cell('st' + id, 64, 128, (c, w, h) => { for (let i = 0; i < 4; i++) rect(c, i * 16, 0, 16, h, i & 1 ? '#f1ece0' : a); shade(c, 0, 0, w, h, 'rgba(255,255,255,.1)', 'rgba(60,40,20,.22)'); for (let i = 0; i < 12; i++) rect(c, rr(0, w), rr(0, h * .6), 1, rr(20, 60), 'rgba(60,45,30,.18)'); }, .3);
  // 88 high: signs
  await cell('gate', 392, 88, (c, w, h) => { shade(c, 0, 0, w, h, '#1d3b78', '#152c5c'); c.strokeStyle = '#e2bd62'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); text(c, '남대문시장', w * .5, h * .41, 47, '#fff', { weight: 900 }); text(c, 'NAMDAEMUN MARKET', w * .5, h * .8, 17, '#f2d48a'); }, .95);
  for (const n of ['2', '5']) await cell('n' + n, 88, 88, (c, w, h) => { rect(c, 0, 0, w, h, '#1d3b78'); c.fillStyle = '#e9b93f'; c.beginPath(); c.arc(w / 2, h / 2, 40, 0, 7); c.fill(); text(c, n, w / 2, h * .43, 54, '#17264a', { weight: 900 }); text(c, 'GATE', w / 2, h * .8, 14, '#17264a', { weight: 900 }); }, .95);
  await cell('stgreen', 64, 88, (c, w, h) => { for (let i = 0; i < 4; i++) rect(c, i * 16, 0, 16, h, i & 1 ? '#efe9da' : '#2f7a4c'); shade(c, 0, 0, w, h, 'rgba(255,255,255,.1)', 'rgba(60,40,20,.22)'); }, .3);
  const SG = [['아동복', '#e8b52f', '#26324f'], ['그릇도매', '#f3f1ea', '#b0252c'], ['안경', '#1f6a4a', '#fff'], ['모자', '#b0252c', '#fff'], ['인삼', '#7c1f22', '#ffe08a'], ['카메라', '#20232a', '#ffd34d'], ['수입상가', '#24509a', '#fff'], ['가방', '#5b3b27', '#fff'], ['액세서리', '#a5377a', '#fff'], ['스카프', '#f3f1ea', '#5b3c8c']];
  C.plates = SG.map((_, i) => 'p' + i);
  for (let i = 0; i < 5; i++) await cell('p' + i, 58, 88, plate(...SG[i]), .95);
  for (let i = 5; i < 10; i++) await cell('p' + i, 58, 88, plate(...SG[i]), .95);
  const CD = [['골라 골라!', '무조건 5,000원', '#ffe24d', '#1a1a1a', '#cf1f26'], ['양말 10켤레', '10,000원', '#fbfaf3', '#1c3f8f', '#cf1f26'], ['신상 입고', '한 장 만 원', '#ff9ec0', '#1a1a1a', '#1c3f8f'], ['모자 전부', '7,000원부터', '#fbfaf3', '#cf1f26', '#1a1a1a'], ['두 개 사면', '더 싸요!', '#b6ef7a', '#1a1a1a', '#cf1f26']];
  for (let i = 0; i < CD.length; i++) await cell('c' + i, 124, 88, card(...CD[i]), .6);
  // 64 high: plain matters
  await cell('wood', 64, 64, (c, w, h) => { rect(c, 0, 0, w, h, '#a98258'); for (let i = 0; i < 34; i++) rect(c, 0, rr(0, h), w, rr(.6, 1.6), pick(['rgba(70,40,15,.14)', 'rgba(255,235,200,.16)'])); rect(c, 0, 31, w, 1, 'rgba(40,20,5,.4)'); }, .3);
  await cell('pot', 128, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); for (const [a, b] of [[0, '#777d82'], [.15, '#f4f6f7'], [.3, '#9da3a8'], [.55, '#e9edef'], [.7, '#6a7075'], [.88, '#cdd2d5'], [1, '#777d82']]) g.addColorStop(a, b); rect(c, 0, 0, w, h, g); rect(c, 0, 0, w, 5, '#f7f9fa'); rect(c, 0, 6, w, 2, 'rgba(0,0,0,.35)'); }, .5);
  await cell('jar', 128, 64, (c, w, h) => { shade(c, 0, 0, w, h, '#c98a34', '#8a5418'); for (let i = 0; i < 9; i++) { c.strokeStyle = '#f0d9a6'; c.lineWidth = 5; const x = 7 + i * 14; c.beginPath(); c.moveTo(x, 12); c.lineTo(x + rr(-3, 3), 34); c.stroke(); c.lineWidth = 1.6; for (const q of [-5, 0, 5]) { c.beginPath(); c.moveTo(x, 34); c.lineTo(x + q, 58); c.stroke(); } } rect(c, 0, 0, w, 9, '#b5272b'); rect(c, 10, 10, 5, 50, 'rgba(255,255,255,.4)'); rect(c, 74, 10, 5, 50, 'rgba(255,255,255,.3)'); }, .6);
  await cell('wheel', 64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#1c1c1e'; c.lineWidth = 7; c.beginPath(); c.arc(32, 32, 27.5, 0, 7); c.stroke(); c.strokeStyle = '#9aa0a5'; c.lineWidth = 2.4; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + cos(i * PI / 4) * 26, 32 + sin(i * PI / 4) * 26); c.stroke(); } c.fillStyle = '#55595d'; c.beginPath(); c.arc(32, 32, 5, 0, 7); c.fill(); }, 0);
  await cell('membrane', 128, 64, (c, w, h) => { shade(c, 0, 0, w, h, '#f6f1e4', '#e8e0cd'); for (let i = 0; i < 8; i++) rect(c, i * 16, 0, 1, h, 'rgba(120,100,70,.28)'); }, .2);
  await cell('cloth', 128, 64, (c, w, h) => { rect(c, 0, 0, w, h, '#efebe2'); for (let i = 0; i < 15; i++) { const x = i * 9 + rr(-2, 2), g = c.createLinearGradient(x, 0, x + 9, 0); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(.45, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); rect(c, x, 0, 9, h, g); } shade(c, 0, 0, w, h, 'rgba(0,0,0,.28)', 'rgba(70,55,35,.3)'); }, .25);
  await cell('bulb', 16, 64, (c, w, h) => { rect(c, 0, 0, w, h, '#fff3d2'); }, 1);
  return C;
}

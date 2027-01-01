// Pictures of the Itaewon place: one sheet of signs, flags, menus and rugs and a second small one for what glows at night.
//   All shop names, dishes on the menus and patterns are invented. Flags are plain national flags drawn from their public geometry.
//   Cells are [x, y, w, h] in pixels of a 1024 sheet, y down.
const F = 'system-ui,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif', S = 'Georgia,"Times New Roman","Noto Serif KR",serif';
export const N = 1024;
// boards 256 x 64: ground, ink, big line, small line, third colour, serif
const BOARDS = [
  ['#7d1f1a', '#f7e9c8', 'ALTIN DÖNER', '알튼 되네르 케밥', '#e3b04a'], ['#1f5a3c', '#fff3d6', 'LA LUNA VERDE', '타케리아 멕시코 타코', '#e2632e'],
  ['#c8641c', '#fff4dc', 'मसाला घर', 'MASALA GHAR 인도 커리', '#5a1f4a'], ['#1d5f6b', '#f3ead2', 'رياض الأطلس', 'RIAD ATLAS 모로코 찻집', '#d9a441', 1],
  ['#1b1c20', '#e9d9ad', 'THE CROOKED ANCHOR', 'PUB & KITCHEN', '#9c2f26', 1], ['#4a2a63', '#ffe9b8', 'บ้านมะลิ', 'BAAN MALI 태국 음식', '#e5a93b'],
  ['#efe6d0', '#8a1e1c', 'Trattoria Nonno Elio', '화덕 피자, 파스타', '#2d6a42', 1], ['#23303a', '#f0c987', 'OLD HARBOUR TAPROOM', '2F  CRAFT BEER', '#c8752c'],
  ['#0f2338', '#8fd0e8', 'BLUE LANTERN', 'LOUNGE  B1', '#e9c46a', 1], ['#e9efe2', '#1c5b3a', 'PHỞ SÔNG XANH', '베트남 쌀국수', '#c0392b'],
  ['#2b211c', '#ffb25e', 'EL PATIO', '3F 루프탑  ROOFTOP', '#7fb069'], ['#e8eef2', '#1f4f8a', 'ΤΑΒΕΡΝΑ ΜΠΛΕ', '그리스 식당', '#1f4f8a', 1],
  ['#c9a227', '#141414', 'KING SIZE', '빅사이즈 옷  2XL ~ 8XL', '#8a1c1c'], ['#16202e', '#e9dcc0', 'MR. OH TAILOR', '맞춤 양복  CUSTOM SUITS', '#a88a4a', 1],
  ['#4a2c18', '#f2d9a8', 'LEATHER HOUSE', '가죽 재킷 맞춤, 수선', '#c98a3c'], ['#f4f1e6', '#1c3f7a', 'PATCH & STITCH', '자수, 오바로크, 와펜', '#c8302a'],
  ['#a82424', '#fff', 'SOUVENIR', '기념품  おみやげ  礼品', '#ffd84a'], ['#0f4f3c', '#fff', 'MONEY EXCHANGE', '환전  両替  换钱', '#ffd84a'],
  ['#2a1a14', '#dcb878', 'Rosewood Antiques', '로즈우드 앤틱', '#8c5a34', 1], ['#e6dfcf', '#4a3a2c', 'Muguet Antiquités', '은방울 앤틱', '#6f8a6a', 1],
  ['#2f3f38', '#e8dab4', 'OLD PORT FURNITURE', '수입 고가구', '#b58a4a', 1], ['#5b1f27', '#f0dcb0', 'LAMP & MIRROR', '램프와 거울', '#d9b36a', 1],
  ['#1e3444', '#efe3c8', 'CLOCK & CHINA', '괘종시계, 찻잔', '#c49a56', 1], ['#3a2a1e', '#ead7ae', '이태원 앤틱가구거리', 'ITAEWON ANTIQUE FURNITURE STREET', '#b98d4c', 1],
  ['#e8e0c8', '#1f5b3a', 'مخبز النور', 'AL NOOR BAKERY 할랄 빵집', '#b5832e'], ['#1f6b3a', '#fff', 'حلال  HALAL MART', '할랄 식품, 수입 식료품', '#ffd76a'],
  ['#12555c', '#fbe7b2', 'İPEK BAKLAVA', '튀르키예 디저트', '#e8a33c'], ['#8c3a14', '#fff0cf', 'بهارات  SPICE ROAD', '향신료, 콩, 바스마티 쌀', '#f0b23c'],
  ['#1d3f78', '#fff', 'سفر  SAFAR TRAVEL', '항공권, 비자  VISA', '#f2c230'], ['#0d5c3f', '#fff', 'ঢাকা বাজার', 'DHAKA BAZAR 식료품', '#e33a2f'],
  ['#6d1f2c', '#f7e6c0', 'مطعم الياسمين', 'YASMIN 아랍 음식', '#d9a441'], ['#30343a', '#e8e4da', 'BARBER', '남성 이발  حلاق', '#b8322a'],
];
export const board = i => [i % 4 * 256, (i >> 2) * 64, 256, 64];
const BLADES = [['#7d1f1a', '#f7e9c8', '케밥', '#e3b04a'], ['#e2632e', '#fff6dc', 'TACOS', '#1f5a3c'], ['#f0b23c', '#4a1f3a', '커리', '#a8321f'], ['#17181b', '#ffcf6b', 'PUB', '#9c2f26'], ['#0f2338', '#9ad8ee', 'LOUNGE', '#e9c46a'], ['#16202e', '#f0e2c0', '맞춤양복', '#a88a4a'], ['#4a2c18', '#f5dcae', '가죽수선', '#c98a3c'], ['#c9a227', '#141414', '빅사이즈', '#8a1c1c'], ['#e6dfcf', '#4a3a2c', 'ANTIQUE', '#8c5a34'], ['#2a1a14', '#dcb878', '앤틱가구', '#8c5a34'], ['#1f6b3a', '#fff', 'HALAL', '#ffd76a'], ['#e8e0c8', '#1f5b3a', '할랄식품', '#b5832e'], ['#1b3a2a', '#ffdf8a', 'BAR 2F', '#c8752c'], ['#4a2a63', '#ffe9b8', 'THAI', '#e5a93b'], ['#8c1f1f', '#fff', '환전', '#ffd84a'], ['#efe6d0', '#8a1e1c', 'PIZZA', '#2d6a42']];
export const blade = i => [i * 64, 512, 64, 192];
export const disc = i => [i * 96, 704, 96, 96];          // round signs: mug, taco, teapot, crescent loaf, chair, scissors, pepper, lamp
export const menu = i => [768 + i % 2 * 128, 704 + (i >> 1) * 160, 128, 160];          // 0 to 3
export const flag = i => [i % 12 * 64, 800 + (i / 12 | 0) * 44, 64, 44];          // 0 to 15
export const FLAGS = 16;
export const RUG = [0, 892, 192, 92], RUG2 = [192, 892, 192, 92], PLAQUE = [384, 892, 128, 92], RULES = [512, 892, 100, 128], PICS = i => [616 + i * 50, 892, 48, 62], SHELF = [256, 844, 256, 44], SUIT = [616, 958, 148, 62], STAMP = [512, 844, 256, 44], LOT = [124, 986, 256, 36];
export const GLOW = [48, 1000, 1, 1], BULB = [72, 1000, 1, 1], LAMP = [96, 1000, 1, 1], WHITE = [20, 1004, 1, 1];
export const uv = ([x, y, w, h]) => [x / N, 1 - (y + h) / N, (x + w) / N, 1 - y / N];

const fit = (g, t, px, x, y, w, col, f = F, wt = 800) => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${wt} ${px}px ${f}`; g.fillText(t, x, y, w); };
function flags(g) {
  const V = (...c) => (x, y, w, h) => c.forEach((k, i) => { g.fillStyle = k; g.fillRect(x + w * i / c.length, y, w / c.length + .5, h); });
  const H = (...c) => (x, y, w, h) => { const s = c.reduce((a, b) => a + (b[1] || 1), 0); let t = 0; for (const k of c) { const n = k[1] || 1; g.fillStyle = k[0]; g.fillRect(x, y + h * t / s, w, h * n / s + .5); t += n; } };
  const star = (x, y, r, k, n = 5, a = 0) => { g.fillStyle = k; g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = a - Math.PI / 2 + i * Math.PI / n, s = i % 2 ? r * .4 : r; g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); } g.fill(); };
  const dot = (x, y, r, k) => { g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const cross = (b, c, d) => (x, y, w, h) => { g.fillStyle = b; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x + w * .3, y, 9, h); g.fillRect(x, y + h / 2 - 4.5, w, 9); if (d) { g.fillStyle = d; g.fillRect(x + w * .3 + 2.5, y, 4, h); g.fillRect(x, y + h / 2 - 2, w, 4); } };
  const L = [V('#1f3d8f', '#f2f0ea', '#c8202c'), V('#1c7a45', '#f2f0ea', '#c22a30'), H(['#1a1a1a'], ['#c0211f'], ['#e7b52c']), (x, y, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(x, y, w, h); dot(x + w / 2, y + h / 2, 12, '#b81f34'); },
    H(['#a81f2f'], ['#f1efe9'], ['#252b55', 2], ['#f1efe9'], ['#a81f2f']), V('#1a7a4a', '#f2f0ea', '#1a7a4a'), cross('#1d5a94', '#efc22e'), (x, y, w, h) => { g.fillStyle = '#c41f2a'; g.fillRect(x, y, w, h); dot(x + 24, y + h / 2, 11, '#f4f2ec'); dot(x + 27, y + h / 2, 9, '#c41f2a'); star(x + 38, y + h / 2, 5.5, '#f4f2ec', 5, -.3); },
    H(['#2a64ad'], ['#efca2f']), H(['#c0252f'], ['#f2f0ea'], ['#c0252f']), H(['#edc52f', 2], ['#24428a'], ['#bd2430']), V('#1f8a56', '#f2f0ea', '#e07f33'),
    (x, y, w, h) => { g.fillStyle = '#b8222a'; g.fillRect(x, y, w, h); star(x + w / 2, y + h / 2, 12, '#1d5f3c'); }, (x, y, w, h) => { g.fillStyle = '#c5232a'; g.fillRect(x, y, w, h); star(x + w / 2, y + h / 2, 12, '#efcf3c'); },
    H(['#dd8a34'], ['#f2f0ea'], ['#23804a']), cross('#f1efe9', '#264a92')];
  L.forEach((f, i) => { const [x, y, w, h] = flag(i); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(x, y, w, h); if (i === 14) { dot(x + w / 2, y + h / 2, 5.5, '#2a3f86'); dot(x + w / 2, y + h / 2, 3.8, '#f2f0ea'); } g.restore(); });
}
function rug(g, [x, y, w, h], a, b, c) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h); g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.strokeStyle = b; g.lineWidth = 5; g.strokeRect(x + 13, y + 13, w - 26, h - 26);
  for (let i = 0; i < 4; i++) { const cx = x + w * (i + .5) / 4 * .8 + w * .1, cy = y + h / 2; for (let k = 3; k > 0; k--) { g.fillStyle = [c, a, b][k % 3]; g.beginPath(); g.moveTo(cx, cy - k * 9); g.lineTo(cx + k * 7, cy); g.lineTo(cx, cy + k * 9); g.lineTo(cx - k * 7, cy); g.fill(); } }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${.05 + i % 5 * .02})`; g.fillRect(x + i * 71 % w, y + i * 37 % h, 3, 1); } g.restore();
}
const ICON = [
  g => { g.fillRect(-14, -14, 24, 32); g.lineWidth = 5; g.strokeRect(10, -6, 10, 16); g.beginPath(); for (const [a, b] of [[-12, -16], [-2, -20], [8, -16]]) g.arc(a, b, 8, 0, 7); g.fill(); },
  g => { g.beginPath(); g.arc(0, 10, 26, Math.PI, 0); g.fill(); g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 6; i++) g.arc(-20 + i * 8, -12 - 6 * Math.sin((i + .5) * .55), 6, Math.PI, 0); g.stroke(); },
  g => { g.beginPath(); g.ellipse(0, 6, 17, 15, 0, 0, 7); g.fill(); g.fillRect(-6, -18, 12, 12); g.fillRect(-2, -25, 4, 8); g.lineWidth = 4; g.beginPath(); g.arc(20, 4, 10, -1.4, 1.6); g.stroke(); g.beginPath(); g.moveTo(-14, 8); g.quadraticCurveTo(-28, 0, -26, -14); g.stroke(); },
  g => { g.beginPath(); g.ellipse(0, 0, 28, 13, -.5, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(i * 9 - 4, -6 - i * 5); g.lineTo(i * 9 + 4, 6 - i * 5); g.stroke(); } },
  g => { g.lineWidth = 5; g.beginPath(); g.arc(0, -16, 11, 0, 7); g.moveTo(-14, 4); g.lineTo(14, 4); g.moveTo(-12, 4); g.lineTo(-16, 28); g.moveTo(12, 4); g.lineTo(16, 28); g.moveTo(-9, -8); g.lineTo(-12, 4); g.moveTo(9, -8); g.lineTo(12, 4); g.stroke(); },
  g => { g.lineWidth = 5; g.beginPath(); g.arc(-12, 18, 8, 0, 7); g.stroke(); g.beginPath(); g.arc(12, 18, 8, 0, 7); g.moveTo(-8, 11); g.lineTo(12, -26); g.moveTo(8, 11); g.lineTo(-12, -26); g.stroke(); },
  g => { g.beginPath(); g.moveTo(-6, -16); g.quadraticCurveTo(22, -16, 10, 26); g.quadraticCurveTo(-18, 14, -6, -16); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(2, -26, 12, -26); g.stroke(); },
  g => { g.beginPath(); g.moveTo(-10, -26); g.lineTo(10, -26); g.lineTo(22, 2); g.lineTo(-22, 2); g.fill(); g.fillRect(-2, 2, 4, 20); g.fillRect(-12, 22, 24, 5); },
];
const MENUS = [
  ['#1c2420', '#f2ead6', 'KEBAP', ['치킨 랩  9,000', '양고기 랩  11,000', '플레이트  15,000', '아이란  3,000', 'FRESH DAILY']], ['#20242b', '#ffe2a8', 'HAPPY HOUR', ['DRAFT  6,000', 'HOUSE WINE  8,000', 'LEMONADE  6,000', '5 PM ~ 8 PM', 'WELCOME!']],
  ['#efe6d2', '#54301c', 'TODAY', ['TACO  5,000', 'SAMOSA  4,000', 'MINT TEA  4,000', 'SATAY  5,000', '포장 됩니다']], ['#f3efe4', '#1d4f36', 'حلال', ['피타빵  2,000', '바클라바  3,500', '대추야자  9,000', '병아리콩  6,000', 'HALAL']],
];
/** Paints the sheet. night: only what glows, on black */
export function paint(g, night) {
  g.fillStyle = night ? '#000' : '#6d675e'; g.fillRect(0, 0, N, N); const dim = night ? .62 : 1;
  BOARDS.forEach(([bg, ink, big, small, third, serif], i) => {
    const [x, y, w, h] = board(i), old = i >= 18 && i < 24; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = night && old ? .55 : 1; // the antique dealers' boards are painted wood under a lamp
    g.fillStyle = bg; g.fillRect(x, y, w, h); if (night) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, w, h); }
    g.strokeStyle = third; g.lineWidth = 2; if (serif) g.strokeRect(x + 4, y + 4, w - 8, h - 8); else { g.fillStyle = third; g.fillRect(x, y + h - 5, w, 5); }
    const px = [...big].length > 15 ? 24 : 30; fit(g, big, px, x + w / 2, y + 24, w - 22, ink, serif ? S : F, serif ? 700 : 900); fit(g, small, 15, x + w / 2, y + 48, w - 24, serif ? third : ink, F, 700); g.restore();
  });
  BLADES.forEach(([bg, ink, t, third], i) => {
    const [x, y, w, h] = blade(i), latin = /^[A-Z0-9 ]+$/.test(t); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = bg; g.fillRect(x, y, w, h); if (night) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y, w, h); } g.fillStyle = third; g.fillRect(x, y, w, 7); g.fillRect(x, y + h - 7, w, 7);
    if (latin) { g.translate(x + w / 2, y + h / 2); g.rotate(Math.PI / 2); fit(g, t, 46, 0, 2, h - 34, ink, F, 900); } else [...t].forEach((c, k, a) => fit(g, c, a.length > 3 ? 40 : 50, x + w / 2, y + h * (k + .5) / a.length * .9 + h * .05, 54, ink, F, 900)); g.restore();
  });
  const DC = [['#1b1c20', '#ffcf6b'], ['#1f5a3c', '#ffd98a'], ['#1d5f6b', '#f3ead2'], ['#8c3a14', '#ffe3ac'], ['#2a1a14', '#dcb878'], ['#16202e', '#e9dcc0'], ['#a8321f', '#ffe9c0'], ['#5b1f27', '#f0dcb0']];
  DC.forEach(([bg, ink], i) => { const [x, y, w, h] = disc(i); g.fillStyle = bg; g.fillRect(x, y, w, h); g.save(); g.translate(x + w / 2, y + h / 2); if (night) g.globalAlpha = .9; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 43, 0, 7); g.stroke(); g.fillStyle = g.strokeStyle = ink; g.lineCap = 'round'; ICON[i](g); g.restore(); });
  MENUS.forEach(([bg, ink, t, l], i) => { const [x, y, w, h] = menu(i); g.save(); g.globalAlpha = night ? .5 : 1; g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = ink; g.strokeRect(x + 5, y + 5, w - 10, h - 10); fit(g, t, 23, x + w / 2, y + 26, w - 20, ink, S); l.forEach((s, k) => fit(g, s, 13, x + w / 2, y + 56 + k * 21, w - 18, ink, F, 600)); g.restore(); });
  if (!night) {
    flags(g); rug(g, RUG, '#7a2420', '#d9c39a', '#1f3350'); rug(g, RUG2, '#23405c', '#c9a46a', '#8a2f26');
    { const [x, y, w, h] = PLAQUE; g.fillStyle = '#e9e7e1'; g.fillRect(x, y, w, h); fit(g, '기억합니다', 22, x + w / 2, y + 28, w - 14, '#33363a', S, 600); fit(g, 'We remember', 14, x + w / 2, y + 52, w - 14, '#4b4f54', S, 500); fit(g, '2022. 10. 29', 13, x + w / 2, y + 73, w - 14, '#4b4f54', S, 500); }
    { const [x, y, w, h] = LOT; g.fillStyle = '#f2f2ee'; g.fillRect(x, y, w, h); fit(g, '거주자우선주차구역', 25, x + w / 2, y + 19, w - 10, '#1f3f66'); }
    { const [x, y, w, h] = RULES; g.fillStyle = '#f1eee4'; g.fillRect(x, y, w, h); fit(g, 'WELCOME', 14, x + w / 2, y + 17, w - 10, '#1f5b3a'); fit(g, 'أهلا وسهلا', 14, x + w / 2, y + 36, w - 10, '#1f5b3a', S); ['단정한 옷차림', '조용히', '신발은 신발장에', '사진은 물어보고'].forEach((s, k) => fit(g, s, 11, x + w / 2, y + 58 + k * 17, w - 10, '#333', F, 600)); }
    for (let i = 0; i < 3; i++) { const [x, y, w, h] = PICS(i); g.fillStyle = ['#8a9aa0', '#c9b48a', '#4d3a35'][i]; g.fillRect(x, y, w, h); if (i === 0) { g.fillStyle = '#5b6e58'; g.fillRect(x, y + 38, w, 24); g.fillStyle = '#d8c9a8'; g.beginPath(); g.arc(x + 32, y + 18, 6, 0, 7); g.fill(); } else if (i === 1) { g.fillStyle = '#7a3a2c'; g.beginPath(); g.ellipse(x + 24, y + 40, 12, 14, 0, 0, 7); g.fill(); g.fillStyle = '#4f6b45'; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + 10 + k * 5, y + 20 + k % 2 * 6, 4, 8, k, 0, 7); g.fill(); } } else { g.fillStyle = '#c8a184'; g.beginPath(); g.ellipse(x + 24, y + 24, 8, 11, 0, 0, 7); g.fill(); g.fillStyle = '#26201f'; g.beginPath(); g.ellipse(x + 24, y + 56, 19, 20, 0, 0, 7); g.fill(); } }
  }
  { // shelves behind a counter: jars, bottles and plates in warm light
    const [x, y, w, h] = SHELF; g.fillStyle = night ? '#a8763c' : '#9a7a52'; g.fillRect(x, y, w, h); for (let i = 0; i < 44; i++) { const k = i * 7919 % 97 / 97, c = ['#8c3a24', '#c98f2e', '#5a6b34', '#d9cba6', '#6a3b22', '#365a66'][i % 6], r = i / 22 | 0; g.fillStyle = c; g.globalAlpha = dim; g.fillRect(x + 4 + i % 22 * 11.4, y + 3 + r * 22 + (1 - k) * 6, 8, 16 - (1 - k) * 6); } g.globalAlpha = 1; g.fillStyle = '#4a3320'; g.fillRect(x, y + 20, w, 3); g.fillRect(x, y + 41, w, 3);
  }
  { const [x, y, w, h] = SUIT; g.fillStyle = night ? '#8a6a3e' : '#b8a88c'; g.fillRect(x, y, w, h); for (let i = 0; i < 9; i++) { g.globalAlpha = dim; g.fillStyle = ['#22304a', '#4a4d52', '#6b5136', '#1b1c20', '#7a2b2b', '#8a8778'][i % 6]; g.beginPath(); g.moveTo(x + 6 + i * 16, y + 12); g.lineTo(x + 18 + i * 16, y + 12); g.lineTo(x + 20 + i * 16, y + 56); g.lineTo(x + 4 + i * 16, y + 56); g.fill(); } g.globalAlpha = 1; }
  // plain cells: white for everything without a picture, warm light, bulb, lampshade
  g.fillStyle = night ? '#000' : '#fff'; g.fillRect(0, 984, 40, 40);
  for (const [c, a, b] of [[GLOW, '#fff0d0', '#ffb765'], [BULB, '#fff6df', '#ffdca0'], [LAMP, '#e9c58c', '#ff9f48']]) { g.fillStyle = night ? b : a; g.fillRect(c[0] - 10, c[1] - 14, 22, 38); }
}

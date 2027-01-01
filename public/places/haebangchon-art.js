// Pictures of Haebangchon: one sheet for the stairs and the roof terrace (haebangchon-stairs.js, -roof.js), one for the play rooms of the market (-market.js).
//   Everything is drawn here: the painted steps, the map, shop names and posters are invented. A cell is [x, y, w, h] in pixels from the top left.
import { sheet } from './shapes.js';
const { sin, cos, PI, max, min } = Math;
const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
const KO = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
/** how dark it is, also under a sky that somebody pinned: K.dark() follows the clock only */
export const nightOf = K => { const p = K.g.env?.pinnedTod; return p ? p === 'night' ? 1 : /sunset|dusk|dawn/.test(p) ? .3 : 0 : K.dark(); };
export const uvOf = (W, H) => c => [(c[0] + 1) / W, 1 - (c[1] + c[3] - 1) / H, (c[0] + c[2] - 1) / W, 1 - (c[1] + 1) / H];

function into(g, c, f) { g.save(); g.beginPath(); g.rect(...c); g.clip(); g.translate(c[0], c[1]); f(g, c[2], c[3]); g.restore(); }
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, c, p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const dot = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
const line = (g, c, w, p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
function word(g, t, x, y, px, c, o = {}) { g.fillStyle = c; g.font = `${o.w || 700} ${px}px ${o.f || KO}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; if (o.max) g.fillText(t, x, y, o.max); else g.fillText(t, x, y); }
/** specks, stains and scratches of age */
function wear(g, w, h, n, r, dark = '40,34,28', k = .1) { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = r(); g.fillStyle = s > .5 ? `rgba(${dark},${k * r()})` : `rgba(240,234,222,${k * r()})`; g.fillRect(x, y, 1 + r() * 3, 1 + r() * 2); } for (let i = 0; i < n / 40; i++) { const x = r() * w, L = h * (.2 + r() * .5); g.fillStyle = `rgba(${dark},${k * .22})`; g.fillRect(x, r() * h * .5, 1 + r() * 3, L); } }

// ---------------------------------------------------------------- outdoors, 1024 x 512: the stairs and the terrace
export const OW = 1024, OH = 512;
export const C = {
  mur0: [8, 8, 150, 236], mur1: [166, 8, 150, 236], mur2: [324, 8, 150, 236],
  map: [484, 8, 256, 176], lift: [748, 8, 268, 40], liftSmall: [748, 52, 130, 30], stairs: [886, 52, 130, 30], roof: [748, 88, 268, 44], num: [748, 138, 268, 46],
  conc: [8, 256, 118, 60], concLit: [134, 256, 118, 60], wall: [8, 324, 180, 120], deck: [196, 324, 120, 120], half: [260, 256, 120, 60], halfLit: [388, 256, 120, 60],
  gate: [324, 324, 116, 150], leaf: [516, 192, 90, 90], dry: [612, 192, 70, 90], kale: [688, 192, 70, 70], glass: [764, 192, 24, 24], lamp: [796, 192, 24, 24], warm: [828, 192, 24, 24], panel: [856, 192, 60, 84], hazard: [920, 192, 96, 24], cloth: [764, 224, 60, 50], menu: [448, 324, 90, 150], menuLit: [546, 324, 90, 150], red: [828, 224, 20, 20],
};
const cellNum = i => [C.num[0] + i % 6 * 44, C.num[1] + (i / 6 | 0) * 23, 42, 22]; // 10, 20 ... 100, 108
export { cellNum };

function hills(g, w, h, r, sky, far, wall, roofs, moon) {
  const k = g.createLinearGradient(0, 0, 0, h); sky.forEach((c, i) => k.addColorStop(i / (sky.length - 1), c)); g.fillStyle = k; g.fillRect(0, 0, w, h);
  if (moon) { dot(g, moon, w * .74, h * .14, 13); for (let i = 0; i < 26; i++) dot(g, 'rgba(255,250,220,.8)', r() * w, r() * h * .3, .8 + r()); }
  poly(g, far, [0, h * .36, w * .2, h * .25, w * .42, h * .2, w * .6, h * .27, w, h * .38, w, h, 0, h]);
  R(g, far, w * .4, h * .09, 5, h * .14); dot(g, far, w * .4 + 2.5, h * .1, 7, 5); R(g, far, w * .4 + 1.6, h * .03, 2, h * .1); // a mast on the hill
  for (let y = h * .3; y < h + 20; y += 17) for (let x = -10 + r() * 12; x < w; x += 20 + r() * 12) {
    const W = 18 + r() * 12, H = 16 + r() * 10, c = wall[r() * wall.length | 0], q = roofs[r() * roofs.length | 0];
    R(g, c, x, y, W, H); poly(g, q, [x - 2, y, x + W / 2, y - 7, x + W + 2, y]); R(g, 'rgba(0,0,0,.12)', x + W * .7, y, W * .3, H);
    R(g, r() > .45 ? '#f0cd7c' : '#5d6670', x + 4, y + 5, 5, 5); if (W > 22) R(g, r() > .5 ? '#f0cd7c' : '#5d6670', x + 13, y + 5, 5, 5);
  }
}
const PEAK = [[0, 82], [22, 74], [40, 68], [60, 66], [80, 70], [104, 78], [130, 84], [150, 90]];
function drawMap(g, w, h) {
  R(g, '#e9e1cc', 0, 0, w, h); R(g, '#2f5a4c', 0, 0, w, 26); word(g, '해방촌 마을 지도', w / 2, 14, 15, '#f7f0dc');
  poly(g, '#9fb58a', [w * .52, 26, w, 26, w, h * .55, w * .82, h * .5, w * .7, h * .34]); word(g, '남산', w * .86, h * .3, 13, '#33502f');
  g.lineCap = g.lineJoin = 'round';
  const road = (c, W) => { line(g, c, W, [w * .72, h * .96, w * .66, h * .8, w * .56, h * .74, w * .6, h * .62, w * .7, h * .55, w * .62, h * .44, w * .44, h * .4, w * .3, h * .3, w * .24, h * .2]); line(g, c, W * .7, [w * .08, h * .3, w * .1, h * .6, w * .22, h * .95]); line(g, c, W * .5, [w * .44, h * .4, w * .4, h * .62, w * .56, h * .74]); };
  road('#b9ab8d', 9); road('#fffaf0', 6);
  for (let i = 0; i < 14; i++) line(g, '#8c4a34', 1.6, [w * .1 + i * 5.2, h * .47 - i * 1 - 5, w * .1 + i * 5.2, h * .47 - i * 1 + 5]);
  word(g, '108계단', w * .24, h * .57, 12, '#8c3b26'); dot(g, '#c8d9e2', w * .5, h * .58, 15, 11); line(g, '#5c7f93', 1.5, [w * .44, h * .58, w * .5, h * .54, w * .56, h * .58]); word(g, '신흥시장', w * .5, h * .7, 12, '#23455a');
  word(g, '신흥로', w * .76, h * .74, 11, '#6b5f49'); word(g, '후암동', w * .12, h * .86, 11, '#6b5f49'); word(g, '해방교회', w * .36, h * .24, 10, '#6b5f49');
  dot(g, '#c2412d', w * .345, h * .4, 4.5); word(g, '현위치', w * .345, h * .335, 10, '#c2412d');
}
function drawLeaf(g, w, h, r, cols, n, L) { for (let i = 0; i < n; i++) { const a = -PI / 2 + (r() - .5) * 2.7, d = r() * h * .52, x = w / 2 + cos(a) * d * (w / h), y = h - 4 + sin(a) * d * 1.6; g.save(); g.translate(x, y); g.rotate(a + (r() - .5)); g.fillStyle = cols[r() * cols.length | 0]; g.beginPath(); g.ellipse(L * .4, 0, L, L * .36, 0, 0, 7); g.fill(); g.restore(); } }

function outdoors(g, W, H, glow) {
  const r = rnd(77), cell = (c, f) => into(g, c, f);
  if (glow) { R(g, '#000', 0, 0, W, H); } else R(g, '#8f8b84', 0, 0, W, H);
  if (!glow) {
    cell(C.mur0, (g, w, h) => { hills(g, w, h, r, ['#6f93a8', '#b8c4bd', '#dcc9a4'], '#6f8a78', ['#d8c8ad', '#c9b094', '#b9c0b4', '#d3b7a0'], ['#8f5140', '#4f6a72', '#6d6a5c']); wear(g, w, h, 1400, r, '110,104,96', .34); });
    cell(C.mur1, (g, w, h) => { R(g, '#a9a293', 0, 0, w, h); for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (.12 + r() * .86), s = 7 + r() * 9, c = ['#b4553f', '#c99a3e', '#c7c0ae', '#8b6a8f'][r() * 4 | 0]; line(g, '#5f7a55', 2.4, [x, y, x + (r() - .5) * 14, h]); for (let k = 0; k < 6; k++) dot(g, c, x + cos(k * 1.05) * s * .6, y + sin(k * 1.05) * s * .6, s * .42); dot(g, '#e2c777', x, y, s * .3); } wear(g, w, h, 1500, r, '110,104,96', .34); });
    cell(C.mur2, (g, w, h) => { hills(g, w, h, r, ['#26344f', '#4d5877', '#a98077'], '#27364a', ['#6d6a74', '#7d6f6a', '#5d6674'], ['#4d3b3f', '#35495a', '#5f4a40'], '#efe3b4'); wear(g, w, h, 1300, r, '110,104,96', .3); });
    cell(C.map, drawMap);
    for (const [c, f] of [[C.conc, 0], [C.concLit, 1]]) cell(c, (g, w, h) => { R(g, '#c3beb4', 0, 0, w, h); wear(g, w, h, 420, r, '60,54,46', .22); line(g, 'rgba(70,62,54,.35)', 1, [w * .3, 0, w * .36, h * .5, w * .33, h]); });
    cell(C.wall, (g, w, h) => { R(g, '#a39d92', 0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = -1; x < 6; x++) { const X = (x + (y % 2) / 2) * 36, v = 150 + r() * 34 | 0; R(g, `rgb(${v},${v - 5},${v - 14})`, X + 1.5, y * 24 + 1.5, 33, 21); } wear(g, w, h, 900, r, '46,44,36', .22); for (let i = 0; i < 5; i++) { const x = r() * w; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(38,36,28,.32)'); q.addColorStop(1, 'rgba(38,36,28,0)'); g.fillStyle = q; g.fillRect(x, 0, 4 + r() * 12, h); } });
    cell(C.deck, (g, w, h) => { for (let i = 0; i < 8; i++) { const v = r() * 22; R(g, `rgb(${134 + v},${120 + v},${104 + v})`, 0, i * 15, w, 14); R(g, '#4a3b2c', 0, i * 15 + 14, w, 1); } wear(g, w, h, 400, r, '50,38,26', .22); });
    cell(C.leaf, (g, w, h) => { g.clearRect(0, 0, w, h); drawLeaf(g, w, h, r, ['#4d6039', '#5d6f42', '#3d5033', '#6f7a4a'], 150, 7); });
    cell(C.dry, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const a = (r() - .5) * 1.3, x = w / 2 + sin(a) * h * .85, y = h - cos(a) * h * .85; line(g, ['#8b7450', '#7a6346', '#9a8560'][i % 3], 2, [w / 2, h, w / 2 + sin(a) * h * .4, h * .55, x, y]); dot(g, '#a4885a', x, y + 3, 3.4, 2.4); } });
    cell(C.kale, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 3; k >= 0; k--) for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI + k; dot(g, ['#a77790', '#93708a', '#7c8a68', '#66794f'][k], w / 2 + cos(a) * k * 7.5, h / 2 + sin(a) * k * 7.5, 8); } });
    g.clearRect(...C.glass); g.fillStyle = 'rgba(196,216,222,.27)'; g.fillRect(...C.glass);
    cell(C.panel, (g, w, h) => { R(g, '#b9bdc0', 0, 0, w, h); R(g, '#20262b', 12, 8, 36, 18); for (let i = 0; i < 4; i++) { dot(g, '#e9ecee', w / 2, 36 + i * 13, 5); word(g, String(4 - i), w / 2, 36.5 + i * 13, 8, '#222'); } });
    cell(C.hazard, (g, w, h) => { R(g, '#c9a227', 0, 0, w, h); for (let i = -1; i < 8; i++) poly(g, '#2b2a27', [i * 16, h, i * 16 + 8, h, i * 16 + 20, 0, i * 16 + 12, 0]); wear(g, w, h, 150, r); });
    cell(C.cloth, (g, w, h) => { R(g, '#7c4b56', 0, 0, w, h); for (let i = 0; i < 7; i++) { R(g, 'rgba(230,196,120,.45)', i * 9, 0, 3, h); R(g, 'rgba(60,90,96,.5)', 0, i * 8, w, 3); } });
    R(g, '#ad4a32', ...C.red);
    cell(C.gate, (g, w, h) => { R(g, '#3b6257', 0, 0, w, h); for (const x of [0, w / 2]) { for (const [y, H] of [[8, 58], [74, 66]]) { g.strokeStyle = '#28473f'; g.lineWidth = 3; g.strokeRect(x + 7, y, w / 2 - 14, H); g.strokeStyle = 'rgba(190,214,200,.35)'; g.lineWidth = 1; g.strokeRect(x + 9.5, y + 2.5, w / 2 - 18, H - 4); } dot(g, '#b89a55', x + w / 4, 34, 9); dot(g, '#3b6257', x + w / 4, 34, 5.5); } R(g, '#1e2f2b', w / 2 - 1, 0, 2, h); R(g, '#e6e1d2', w / 2 + 8, 68, 22, 9); wear(g, w, h, 500, r, '80,44,24', .3); });
  }
  // things that shine at night
  const sign = (c, bg, fg, t, px, o) => cell(c, (g, w, h) => { R(g, glow ? o?.g || '#111' : bg, 0, 0, w, h); word(g, t, w / 2, h / 2 + 1, px, fg, { max: w - 10 }); });
  sign(C.lift, '#27313a', '#f2efe4', '108계단 경사형 승강기', 23); sign(C.liftSmall, '#27313a', '#f2efe4', '승강기 타는 곳', 15); sign(C.stairs, '#6d3b2b', '#f5ead2', '108계단', 18);
  sign(C.roof, '#2b2622', '#f0c987', '옥상 달빛 루프탑', 27);
  for (let i = 0; i < 11; i++) cell(cellNum(i), (g, w, h) => { if (!glow) R(g, '#b7b1a5', 0, 0, w, h); word(g, i > 9 ? '108' : String((i + 1) * 10), w / 2, h / 2 + 1, 19, glow ? '#000' : i > 9 ? '#a33a26' : '#4a443b'); });
  const half = (c, lit) => cell(c, (g, w, h) => {
    if (glow) { if (lit) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#caa066'); q.addColorStop(1, '#7d5a34'); g.fillStyle = q; g.fillRect(7, 7, w - 14, h - 14); } }
    else { R(g, '#cfccc4', 0, 0, w, h); R(g, lit ? '#b7a68a' : '#59646a', 7, 7, w - 14, h - 14); if (lit) { R(g, '#d9c8a6', 7, 7, 34, h - 14); R(g, '#5a6b52', 78, 34, 12, 20); } else R(g, 'rgba(210,222,226,.25)', 14, 9, 30, h - 18); }
    R(g, glow ? '#000' : '#cfccc4', w / 2 - 2, 0, 4, h); for (let x = 12; x < w; x += 11) R(g, glow ? '#000' : '#6a665e', x, 4, 2, h - 8); R(g, glow ? '#000' : '#6a665e', 4, h / 2, w - 8, 2);
  });
  half(C.half, 0); half(C.halfLit, 1);
  if (glow) {
    R(g, '#fff1d0', ...C.lamp); R(g, '#ffb765', ...C.warm); cell(C.concLit, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#2c2010'); q.addColorStop(.5, '#0c0805'); q.addColorStop(1, '#2c2010'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    cell(C.map, (g, w, h) => { g.globalAlpha = .34; drawMap(g, w, h); }); cell(C.panel, (g, w, h) => { R(g, '#d04a2a', 20, 12, 20, 10); });
  } else { R(g, '#f3ead6', ...C.lamp); R(g, '#e2b673', ...C.warm); }
  const board = c => cell(c, (g, w, h) => { R(g, glow ? '#0b0906' : '#2c302d', 0, 0, w, h); const k = glow && c !== C.menuLit ? '#1c1812' : '#efe6d2'; word(g, '옥상 달빛', w / 2, 20, 17, glow && c !== C.menuLit ? '#1c1812' : '#f0c987'); ['유자차  6.0', '뱅쇼  8.0', '생맥주  7.0', '군고구마  5.0'].forEach((t, i) => word(g, t, w / 2, 52 + i * 22, 12, k)); word(g, '노을 6시', w / 2, 138, 11, k); });
  board(C.menu); board(C.menuLit);
}
/** { map, glow }: two pictures with the same cells */
export function streetSheets(THREE) {
  const glow = sheet(THREE, OW / 2, OH / 2, (g, w, h) => { g.scale(.5, .5); outdoors(g, OW, OH, true); g.setTransform(1, 0, 0, 1, 0, 0); }); // its corner is painted white by sheet(): plain parts must not glow
  const c = glow.image?.getContext?.('2d'); if (c) { c.setTransform(.5, 0, 0, .5, 0, 0); c.fillStyle = '#000'; c.fillRect(0, OH - 12, 12, 12); }
  const map = sheet(THREE, OW, OH, (g, w, h) => { outdoors(g, w, h, false); });
  // the light of the lane's lamps on the painted steps, the concrete and the deck: no light of its own out here
  if (c && map.image) for (const [q, a] of [[C.mur0, .3], [C.mur1, .3], [C.mur2, .42], [C.conc, .2], [C.deck, .5]]) { c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(...q); c.globalAlpha = a; c.drawImage(map.image, ...q, ...q); c.globalAlpha = a * .5; c.fillStyle = 'rgba(255,170,80,.35)'; c.fillRect(...q); }
  return { map, glow };
}

// ---------------------------------------------------------------- the play rooms of the market, 2048 x 512
export const MW = 2048, MH = 512;
export const M = {
  boxes: [1768, 272, 270, 150], bulb: [310, 176, 24, 24], cab: [[1106, 176, 90, 190], [1200, 176, 90, 190], [1294, 176, 90, 190]], carpet: [1188, 8, 160, 160], fabric: [[1768, 176, 90, 90], [1862, 176, 90, 90], [1956, 176, 86, 90]],
  keys: [440, 302, 160, 64], lampW: [400, 176, 24, 24], neon: [340, 176, 24, 24], neon2: [370, 176, 24, 24], note: [720, 302, 120, 90],
  poster: [1824, 8, 100, 160], poster2: [1930, 8, 110, 160], room: [1020, 8, 160, 160], scr: [[440, 176, 160, 120], [606, 176, 160, 120], [772, 176, 160, 120], [938, 176, 160, 120]], wood: [852, 8, 160, 160],
  yarn: [1616, 8, 200, 160],
};
function shutter(g, w, h, r, base, txt, fg, rust) { for (let y = 0; y < h; y += 7) { R(g, base, 0, y, w, 7); R(g, 'rgba(255,255,255,.16)', 0, y, w, 2); R(g, 'rgba(0,0,0,.28)', 0, y + 5, w, 2); } word(g, txt[0], w / 2, h * .42, 34, fg, { max: w - 20 }); if (txt[1]) word(g, txt[1], w / 2, h * .66, 17, fg, { max: w - 20 }); for (let i = 0; i < rust; i++) { g.fillStyle = `rgba(${118 + r() * 30},${62 + r() * 20},34,${.12 + r() * .3})`; g.beginPath(); g.ellipse(r() * w, h - r() * r() * h * .8, 2 + r() * 16, 1 + r() * 6, 0, 0, 7); g.fill(); } wear(g, w, h, 900, r, '50,34,22', .25); R(g, '#4b4640', 0, h - 6, w, 6); }
export const SCREEN = [
  (g, w, h) => { R(g, '#10142c', 0, 0, w, h); for (let i = 0; i < 40; i++) R(g, '#fff', i * 37 % w, i * 53 % 70, 1, 1); for (let i = 0; i < 9; i++) { R(g, ['#7a4a52', '#4a5a7a', '#6a6a4a'][i % 3], i * 20 - 6, 74 - i % 4 * 7, 18, 60); R(g, '#ffd36a', i * 20 - 1, 82 - i % 4 * 7, 4, 4); } R(g, '#3a3f4c', 0, 104, w, 16); word(g, '달동네 연탄배달', w / 2, 34, 18, '#ffd36a'); word(g, '100원 두 개', w / 2, 58, 11, '#8fe0ff'); },
  (g, w, h) => { R(g, '#0b2b22', 0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) R(g, ['#d95f4e', '#e0b04a', '#58b0a0', '#7a78c8'][(x + y) % 4], 8 + x * 16, 14 + y * 9, 14, 7); R(g, '#e8e8e8', 60, 106, 34, 4); dot(g, '#fff', 84, 82, 3); },
  (g, w, h) => { R(g, '#241038', 0, 0, w, h); for (let i = 0; i < 7; i++) line(g, '#b04ad0', 1, [w / 2, 58, i * w / 6, h]); for (let i = 0; i < 5; i++) line(g, '#b04ad0', 1, [0, 60 + i * i * 3.6, w, 60 + i * i * 3.6]); dot(g, '#f08a4a', w / 2, 46, 20); poly(g, '#e8e8f0', [w / 2 - 14, 108, w / 2, 90, w / 2 + 14, 108]); },
  (g, w, h) => { R(g, '#1a1a1a', 0, 0, w, h); for (let i = 0; i < 28; i++) R(g, ['#e05a4a', '#4aa0e0', '#e0c04a', '#5ac06a'][i * 7 % 4], 44 + i * 5 % 8 * 9, h - 10 - (i / 8 | 0) * 9, 8, 8); g.strokeStyle = '#888'; g.strokeRect(43, 6, 73, 112); },
];
function market(g, W, H, glow) {
  const r = rnd(4211), cell = (c, f) => into(g, c, f), day = !glow; R(g, glow ? '#000' : '#9a958c', 0, 0, W, H);
  if (day) {
    cell(M.wood, (g, w, h) => { for (let i = 0; i < 10; i++) { const v = r() * 24; R(g, `rgb(${142 + v},${116 + v},${88 + v})`, 0, i * 16, w, 15); R(g, '#4a3423', 0, i * 16 + 15, w, 1); } wear(g, w, h, 400, r, '60,40,22', .2); });
    cell(M.room, (g, w, h) => { R(g, '#d8ccb6', 0, 0, w, h); wear(g, w, h, 500, r, '90,74,56', .12); });
    cell(M.carpet, (g, w, h) => { R(g, '#2c2a3c', 0, 0, w, h); for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h; R(g, ['#6b4a7c', '#3c6a78', '#8a6a3a'][i % 3], x, y, 5 + r() * 7, 2.4); } wear(g, w, h, 300, r); });
    cell(M.yarn, (g, w, h) => { R(g, '#6b5a48', 0, 0, w, h); const c = ['#a8433a', '#c9a24a', '#3f6476', '#d9d0bc', '#5e7452', '#7a5a80', '#c27a4a']; for (let y = 0; y < 5; y++) { R(g, '#3f3226', 0, y * 32 + 29, w, 3); for (let x = 0; x < 9; x++) { const k = c[(x * 3 + y * 2) % 7]; poly(g, k, [x * 22 + 3, y * 32 + 29, x * 22 + 8, y * 32 + 5, x * 22 + 15, y * 32 + 5, x * 22 + 20, y * 32 + 29]); for (let q = 0; q < 6; q++) R(g, 'rgba(0,0,0,.13)', x * 22 + 5, y * 32 + 7 + q * 4, 13, 1); } } });
    cell(M.poster, (g, w, h) => { R(g, '#d9cba6', 0, 0, w, h); dot(g, '#b04a36', w / 2, 62, 32); poly(g, '#2f4a56', [10, 110, 34, 60, 52, 96, 72, 54, 92, 110]); word(g, '골목 음악회', w / 2, 126, 15, '#2b2723'); word(g, '토요일 저녁 7시', w / 2, 144, 10, '#2b2723'); });
    cell(M.poster2, (g, w, h) => { R(g, '#2f4a56', 0, 0, w, h); for (let i = 0; i < 9; i++) line(g, ['#d9b25a', '#d9cba6', '#b0573e'][i % 3], 4, [0, 40 + i * 6, 30, 26 + i * 6, 60, 46 + i * 6, 110, 24 + i * 6]); word(g, '손뜨개 모임', w / 2, 118, 16, '#efe6d2'); word(g, '초보 환영', w / 2, 140, 11, '#efe6d2'); });
    cell(M.keys, (g, w, h) => { R(g, '#23232a', 0, 0, w, h); dot(g, '#111', 40, 34, 13); dot(g, '#c33f35', 40, 32, 9); [['#d8b13a', 88, 40], ['#3f86c0', 112, 28], ['#4fa060', 136, 24]].forEach(q => { dot(g, '#0e0e12', q[1], q[2] + 1, 11); dot(g, q[0], q[1], q[2], 8.5); }); });
    M.cab.forEach((c, i) => cell(c, (g, w, h) => { R(g, ['#23344f', '#4a2730', '#29423a'][i], 0, 0, w, h); poly(g, ['#c98a3a', '#c9b24a', '#c0603f'][i], [0, 60, w, 20, w, 44, 0, 90]); poly(g, 'rgba(240,235,220,.8)', [0, 100, w, 58, w, 66, 0, 110]); wear(g, w, h, 300, r, '10,10,10', .3); }));
    M.fabric.forEach((c, i) => cell(c, (g, w, h) => { const P = [['#a8433a', '#d9d0bc'], ['#3f5a50', '#c9a24a'], ['#3f4f6e', '#c9b9a4']][i]; R(g, P[0], 0, 0, w, h); for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) { if ((x / 6 + y / 6) % 7 === 0 || (y / 6 | 0) % 8 === 3 && x / 6 % 2 === 0) R(g, P[1], x, y, 6, 6); line(g, 'rgba(0,0,0,.18)', 1, [x, y, x + 3, y + 5, x + 6, y]); } }));
    cell(M.boxes, (g, w, h) => { R(g, '#3a2c20', 0, 0, w, h); const c = ['#b0493a', '#3d6d86', '#d0a03e', '#597d55', '#7a5788', '#d6c9ae']; for (let y = 0; y < 4; y++) { let x = 4; while (x < w - 20) { const W = 22 + r() * 26; for (let k = 0; k < 3; k++) R(g, c[r() * 6 | 0], x, y * 38 + 4 + k * 10, W - 2, 9); x += W; } R(g, '#5a4532', 0, y * 38 + 34, w, 4); } });
    cell(M.note, (g, w, h) => { R(g, '#efe7d3', 0, 0, w, h); word(g, '숙련공 모집', w / 2, 20, 15, '#7c2f25'); word(g, '요코 편직 1978', w / 2, 44, 11, '#4a4038'); word(g, '월급 상담', w / 2, 64, 11, '#4a4038'); wear(g, w, h, 160, r, '120,84,40', .4); });
  }
  M.scr.forEach((c, i) => cell(c, (g, w, h) => { SCREEN[i](g, w, h); }));
  R(g, '#ffe2ae', ...M.bulb); R(g, '#e85aa0', ...M.neon); R(g, '#4ac0d8', ...M.neon2); R(g, '#eef2ee', ...M.lampW);
}
export function marketSheets(THREE) {
  const glow = sheet(THREE, MW / 2, MH / 2, (g, w, h) => { g.scale(.5, .5); market(g, MW, MH, true); g.setTransform(1, 0, 0, 1, 0, 0); });
  const c = glow.image?.getContext?.('2d'); if (c) { c.fillStyle = '#000'; c.fillRect(0, MH / 2 - 6, 6, 6); }
  return { map: sheet(THREE, MW, MH, (g, w, h) => market(g, MW, MH, false)), glow };
}

// The hall itself: three bookcase towers through two floors, gallery, escalators, white lattice roof, furniture and the winter piece.
//   Room metres: y 0 = gallery (level 1), LO = floor of level B1, -z = north. One comes in at the south wall, z = 21.
import { shapes } from './shapes.js';
import { paintAtlas, FIELDS, STRIP, CELL, ROWS } from './starfield-library-books.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, ceil, random, round } = Math;
export const LO = -6, HIGH = 13, PITCH = .39;
const OUT = { x: 0, z: 0, hx: 27, hz: 21, r: 8 }, VOID = { x: 0, z: 0, hx: 19, hz: 13.5, r: 6 };
const TOWERS = [{ x: -15, z: -3.5, hx: 4.5, hz: 7, r: 3 }, { x: 15.5, z: -4, hx: 4.2, hz: 6.5, r: 3 }, { x: 16, z: 12.2, hx: 3.7, hz: 3.7, r: 2.9 }];
export const TREE = { x: 1.5, z: -4.2 };
/** Where one stands for a picture, and where the camera is then: [from, to, angle] */
export const PHOTO = { x: -8.3, z: -10.5, yaw: 2.35, cam: [[-5.9, LO + .5, -12.9], [-10.3, LO + 4.7, -8.3], 80] };
/** Ways between the floors: middle x, width inside, dir of the belt along z (0 = stairs) */
export const LANES = [{ x: -5.85, w: 1.15, dir: -1 }, { x: -7.45, w: 1.15, dir: 1 }, { x: 9.2, w: 2.2, dir: 0 }];
export const Z0 = 2.6, Z1 = 13; const laneY = z => max(0, min(1, (z - Z0) / (Z1 - Z0))) * -LO + LO;
const sd = (T, x, z) => { const a = abs(x - T.x) - T.hx + T.r, b = abs(z - T.z) - T.hz + T.r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - T.r; };
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => max(a, min(b, v));

/** Contour of a rounded box. at(s) -> [x, z, nx, nz], s runs to the right for somebody who looks at it from outside (or inside) */
function contour(T, inside) {
  const a = 2 * (T.hx - T.r), b = 2 * (T.hz - T.r), q = T.r * PI / 2, L = 2 * a + 2 * b + 4 * q, cx = T.hx - T.r, cz = T.hz - T.r;
  const out = s => {
    s = ((s % L) + L) % L;
    for (let i = 0; i < 4; i++) { // +z, +x, -z, -x
      const w = i & 1 ? b : a, nx = [0, 1, 0, -1][i], nz = [1, 0, -1, 0][i], tx = nz, tz = -nx;
      if (s < w) { const k = s - w / 2; return [T.x + nx * T.hx + tx * k, T.z + nz * T.hz + tz * k, nx, nz]; } s -= w;
      if (s < q) { const g = s / T.r, c = cos(g), d = sin(g), mx = nx * c + tx * d, mz = nz * c + tz * d; return [T.x + (nx + tx) * cx + mx * T.r, T.z + (nz + tz) * cz + mz * T.r, mx, mz]; } s -= q;
    }
    return [T.x, T.z, 0, 1];
  };
  const bays = []; let s = 0; for (let i = 0; i < 4; i++) for (const [w, bend] of [[i & 1 ? b : a, 0], [q, 1]]) { const n = max(1, round(w / .98)); for (let k = 0; k < n; k++) bays.push([s + w * k / n, s + w * (k + 1) / n, bend ? 3 : 1]); s += w; }
  if (!inside) return { L, at: out, bays };
  return { L, at: s => { const p = out(L - s); return [p[0], p[1], -p[2], -p[3]]; }, bays: bays.map(([u, v, n]) => [L - v, L - u, n]).reverse() };
}
const line = (x0, z0, x1, z1) => { const L = hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / L, tz = (z1 - z0) / L, n = round(L / .98); return { L, at: s => [x0 + tx * s, z0 + tz * s, -tz, tx], bays: [...Array(n)].map((_, i) => [L * i / n, L * (i + 1) / n, 1]) }; };

/** Plain quads without normals, for lit-by-hand surfaces */
function quads(THREE) {
  const P = [], C = [], U = [], I = [], memo = new Map(), cc = new THREE.Color(); let used = 0;
  const lin = h => { if (typeof h !== 'string') return h; let v = memo.get(h); if (!v) { cc.set(h); memo.set(h, v = [cc.r, cc.g, cc.b]); } return v; };
  const Q = {
    lin,
    /** four corners counter-clockwise from lower left, light k per corner, uv [u0, v0, u1, v1] */
    q(a, b, c, d, col, ka = 1, kb = ka, kc = ka, kd = ka, uv) {
      const n = P.length / 3, k = lin(col); P.push(...a, ...b, ...c, ...d); for (const f of [ka, kb, kc, kd]) C.push(k[0] * f, k[1] * f, k[2] * f);
      if (uv) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); else U.push(.0005, .0005, .0005, .0005, .0005, .0005, .0005, .0005); I.push(n, n + 1, n + 2, n, n + 2, n + 3); used++;
    },
    get count() { return used; },
    mesh(mat, name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const big = P.length / 3 > 65535; g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; return m; },
  };
  return Q;
}

const F = '"Noto Sans KR","Apple SD Gothic Neo",sans-serif';
/** Everything flat and bright: view outside, shop fronts, screen, covers, signs */
function paintSheet(THREE, night, show) {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, G = (x, y, w, h, ...s) => { const l = g.createLinearGradient(0, y, 0, y + h); s.forEach((q, i) => l.addColorStop(i / (s.length - 1), q)); R(x, y, w, h, l); };
  // the street and towers beyond the tall windows
  g.save(); g.beginPath(); g.rect(0, 0, 2048, 512); g.clip(); night ? G(0, 0, 2048, 512, '#0a1020', '#1a2436', '#3a3430') : G(0, 0, 2048, 512, '#b9d3e6', '#dde8ee', '#e8eae6');
  for (let i = 0, x = -40; x < 2048; i++) {
    const w = 110 + random() * 190, h = 190 + random() * 320, y = 512 - h, b = night ? ['#141b28', '#1b2330', '#10151f'][i % 3] : ['#8fb0c2', '#b8c3c6', '#a3b8c4', '#c9c5ba'][i % 4]; G(x, y, w, h, b, night ? '#262a30' : '#cfd8da');
    for (let v = y + 8; v < 500; v += 15) for (let u = x + 6; u < x + w - 8; u += 13) { if (night ? random() < .34 : random() < .8) R(u, v, 9, 9, night ? ['#e9c684', '#f3dcae', '#9fb6cc'][random() * 3 | 0] : ['rgba(70,110,135,.42)', 'rgba(230,242,248,.5)', 'rgba(50,85,108,.38)'][random() * 3 | 0]); }
    x += w + random() * 70;
  }
  for (let i = 0; i < 120; i++) { g.fillStyle = night ? '#141a18' : ['#5f6d57', '#70735c', '#7d7560'][i % 3]; g.globalAlpha = .75; g.beginPath(); g.arc(random() * 2048, 500 + random() * 10, 12 + random() * 26, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore();
  // shop fronts of the mall, all invented
  const shop = (i, name, sub, back, wood, kind) => {
    const x = 512 * i, y = 512; R(x, y, 512, 512, '#211c18'); G(x + 10, y + 96, 492, 416, back, '#fff0d4', back);
    for (let k = 0; k < 7; k++) { const sx = x + 24 + k * 68; if (kind === 0) { for (let j = 0; j < 4; j++) { R(sx, y + 170 + j * 74, 58, 5, wood); for (let b = 0; b < 4; b++) R(sx + 3 + b * 14, y + 138 + j * 74 + random() * 8, 9, 30, ['#e8ddc8', '#7b9a8a', '#b5674a', '#d8b45e', '#55616e'][random() * 5 | 0]); } } else if (kind === 1) { R(sx + 26, y + 150, 4, 26, '#4a4038'); g.fillStyle = ['#38465a', '#d9d2c5', '#8d4a3f', '#6d7a63', '#c9a66b'][k % 5]; g.beginPath(); g.moveTo(sx + 6, y + 190); g.lineTo(sx + 28, y + 172); g.lineTo(sx + 50, y + 190); g.lineTo(sx + 46, y + 330); g.lineTo(sx + 10, y + 330); g.fill(); } else { R(sx, y + 300 + (k % 3) * 20, 50, 140, wood); g.fillStyle = '#ffd98f'; g.beginPath(); g.arc(sx + 25, y + 180, 14, 0, 7); g.fill(); R(sx + 24, y + 96, 2, 70, '#3a3028'); } }
    R(x + 10, y + 430, 492, 82, 'rgba(60,40,25,.4)'); for (let k = 0; k <= 4; k++) R(x + 6 + k * 123, y + 92, 7, 420, '#2a2622'); g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(x + 150, y + 96); g.lineTo(x + 260, y + 96); g.lineTo(x + 120, y + 512); g.lineTo(x + 10, y + 512); g.fill();
    R(x, y, 512, 92, '#2b2521'); g.fillStyle = '#fff1d2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 46px ${F}`; g.fillText(name, x + 256, y + 40); g.font = `500 17px ${F}`; g.fillStyle = '#c9b797'; g.fillText(sub, x + 256, y + 74);
  };
  shop(0, '종이와 연필', 'PAPER & PENCIL', '#e3c79a', '#8a6238', 0); shop(1, '온실옷장', 'KNIT / COAT', '#ded6ca', '#77624b', 1); shop(2, '느린커피', 'SLOW COFFEE', '#c99a63', '#5b3d26', 2);
  { // a passage of the mall
    const x = 1536, y = 512; R(x, y, 512, 512, '#cfc5b4'); const cx = x + 256, cy = y + 230, poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill(); };
    poly('#f3efe6', [x, y], [x + 512, y], [cx + 60, cy - 46], [cx - 60, cy - 46]); poly('#b79a78', [x, y + 512], [x + 512, y + 512], [cx + 60, cy + 40], [cx - 60, cy + 40]); poly('#e9cf9f', [x, y], [cx - 60, cy - 46], [cx - 60, cy + 40], [x, y + 512]); poly('#d6d9d6', [x + 512, y], [cx + 60, cy - 46], [cx + 60, cy + 40], [x + 512, y + 512]); R(cx - 60, cy - 46, 120, 86, '#fff4dc');
    for (let i = 1; i < 6; i++) { const k = 1 - 1 / (1 + i * .75), a = mix(x, cx - 60, k), b = mix(x + 512, cx + 60, k), t = mix(y, cy - 46, k), f = mix(y + 512, cy + 40, k); R(a, t, 7 * (1 - k) + 2, f - t, '#4b3c2e'); R(b, t, 7 * (1 - k) + 2, f - t, '#4b3c2e'); R(a + (b - a) * .3, t, (b - a) * .4, 9 * (1 - k) + 1, '#ffffff'); }
    for (let i = 0; i < 12; i++) { const k = random() * .8, h = mix(150, 34, k), u = cx + (random() - .5) * mix(330, 90, k), v = mix(y + 470, cy + 36, k); g.fillStyle = ['#3a3f49', '#7c6d5e', '#565b52', '#8b4f45'][i % 4]; g.beginPath(); g.ellipse(u, v - h * .45, h * .13, h * .4, 0, 0, 7); g.fill(); g.fillStyle = '#c9a084'; g.beginPath(); g.arc(u, v - h * .92, h * .075, 0, 7); g.fill(); }
  }
  // the screen behind the stage
  { const y = 1024, l = g.createLinearGradient(0, y, 1024, y + 512); l.addColorStop(0, show === 'talk' ? '#1c3348' : '#2c2438'); l.addColorStop(1, show === 'talk' ? '#3d6477' : '#6d4a56'); R(0, y, 1024, 512, l); for (let i = 0; i < 90; i++) { g.globalAlpha = .25 + random() * .6; R(random() * 1024, y + random() * 512, 3, 3, '#fff3cf'); } g.globalAlpha = 1; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffe9b8'; g.font = `600 30px ${F}`; g.fillText(show === 'talk' ? '별마당 이야기 자리' : show === 'piano' ? '별마당 피아노' : '오늘의 무대', 70, y + 96); g.fillStyle = '#fff'; g.font = `800 78px ${F}`; (show === 'talk' ? ['다 읽지 않아도', '괜찮은 책 이야기'] : show === 'piano' ? ['겨울 서가를 위한', '작은 왈츠'] : ['피아노는', '열려 있습니다']).forEach((t, i) => g.fillText(t, 70, y + 220 + i * 100)); g.font = `500 27px ${F}`; g.fillStyle = '#d6dde0'; g.fillText('짝수 시 피아노    홀수 시 이야기    10:30 - 22:00', 70, y + 448); }
  // magazine covers, all invented
  const T = ['산책', '두부', '밤기차', '오늘집', '식물', '바퀴', '소리', '여름', '달력', '부엌', '파도', '의자', '산', '빵', '도시', '실']; for (let i = 0; i < 16; i++) { const x = 1024 + (i % 4) * 128, y = 1024 + (i >> 2) * 128, a = ['#d9cdb8', '#7f9a95', '#b7614a', '#e2bd62', '#40566b', '#a9b79a', '#c98f8a', '#ece7dc'][(i * 5) % 8], b = ['#2f3c46', '#f0e6d0', '#5a3a2e', '#6e8a7a'][(i * 3) % 4]; R(x, y, 128, 128, '#17120e'); R(x + 14, y + 4, 100, 122, a); g.fillStyle = b; g.beginPath(); if (i % 3 === 0) g.arc(x + 64, y + 82, 28, 0, 7); else if (i % 3 === 1) { g.moveTo(x + 14, y + 126); g.lineTo(x + 58, y + 62); g.lineTo(x + 114, y + 126); } else g.rect(x + 40, y + 52, 48, 60); g.fill(); g.textAlign = 'center'; g.fillStyle = b; g.font = `800 26px ${F}`; g.fillText(T[i], x + 64, y + 34); }
  // black tags on the shelves
  FIELDS.forEach((t, i) => { const y = 1024 + i * 85; R(1536, y, 512, 85, '#17120e'); g.fillStyle = '#ffeccb'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `800 50px ${F}`; g.fillText(t, 1536 + 120, y + 44); R(1536 + 24, y + 16, 68, 54, '#ffeccb'); g.fillStyle = '#17120e'; g.textAlign = 'center'; g.font = `800 40px ${F}`; g.fillText('ABCDEF'[i], 1536 + 58, y + 45); g.textAlign = 'right'; g.fillStyle = '#b79c70'; g.font = `600 26px ${F}`; g.fillText(['Poetry', 'Fiction', 'Science', 'Travel', 'Cooking', 'Children'][i], 2024, y + 46); });
  // the name along the rim of a tower: letters only
  g.clearRect(0, 1536, 2048, 320); g.fillStyle = '#ffe2a0'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; { const w = '별마당도서관', S = [290, 205, 205, 190, 190, 190]; let x = 60; for (let i = 0; i < 6; i++) { g.font = `800 ${S[i]}px ${F}`; g.fillText(w[i], x + S[i] / 2, 1812); x += S[i] * 1.12 + (i === 2 ? 40 : 14); } }
  R(0, 1860, 1024, 184, '#2b2018'); g.fillStyle = '#ffe9c4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 82px ${F}`; g.fillText('별마당 도서관', 512, 1930); g.font = `600 36px ${F}`; g.fillText('안내  Information', 512, 2006); R(1030, 1860, 1012, 184, '#1d1916'); g.fillStyle = '#fff'; g.font = `700 60px ${F}`; g.fillText('나가는 곳  Exit', 1536, 1952);
  g.fillStyle = '#fff'; g.fillRect(0, 2040, 8, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const cell = (x, y, w, h) => [(x + 1) / 2048, 1 - (y + h - 1) / 2048, (x + w - 1) / 2048, 1 - (y + 1) / 2048];

function tile(THREE, n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const planks = THREE => tile(THREE, 1024, (g, n) => { // 3.2 m of boards 16 cm wide
  const h = n / 20; for (let i = 0; i < 20; i++) { let x = -((i * 389) % 512); while (x < n) { const w = 512, l = 42 + random() * 11; for (const o of [0, n]) { g.fillStyle = `hsl(${23 + (i * 7 + x) % 5},${27 + random() * 5}%,${l}%)`; if (!o || x < 0) g.fillRect(x + o, i * h, w, h); } g.strokeStyle = 'rgba(50,28,14,.13)'; for (let k = 0; k < 9; k++) { const y = i * h + random() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * .3, y + 4, x + w * .6, y - 4, x + w, y + 1); g.stroke(); } g.fillStyle = 'rgba(28,14,6,.55)'; g.fillRect(x, i * h, 2, h); x += w; } g.fillStyle = 'rgba(28,14,6,.5)'; g.fillRect(0, i * h, n, 1.6); }
});
const stones = THREE => tile(THREE, 512, (g, n) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = j * 256 + (i % 2) * 128, y = i * 128; for (const o of [0, -n]) { g.fillStyle = `hsl(28,9%,${46 + (i * 3 + j * 5) % 7}%)`; g.fillRect(x + o, y, 256, 128); g.strokeStyle = 'rgba(40,30,24,.55)'; g.lineWidth = 2; g.strokeRect(x + o, y, 256, 128); } } for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${random() < .5 ? '30,22,16' : '230,215,195'},${random() * .07})`; g.fillRect(random() * n, random() * n, 2 + random() * 5, 2 + random() * 3); } });
const lattice = (THREE, night) => tile(THREE, 1024, (g, n) => { // white pierced panels laid like slanting bricks, light in the joints, the trusses faint behind them
  g.fillStyle = night ? '#23282c' : '#b9c2c1'; g.fillRect(0, 0, n, n); g.lineCap = 'butt';
  g.strokeStyle = night ? 'rgba(10,12,14,.5)' : 'rgba(92,108,112,.36)'; g.lineWidth = 13; for (let i = -4; i < 8; i++) for (const s of [1, -1]) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256 + s * 512, n); g.stroke(); } g.lineWidth = 9; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 256 + 128); g.lineTo(n, i * 256 + 128); g.stroke(); }
  g.fillStyle = night ? 'rgba(0,0,0,.16)' : 'rgba(70,86,90,.17)'; for (let y = 0; y < n; y += 8) for (let x = y % 16 / 2; x < n; x += 8) g.fillRect(x, y, 3, 3);
  const h = 64, w = 256, k = 64; for (let r = 0; r < 16; r++) for (let j = -2; j < 6; j++) { const y = r * h, x = j * w + (r % 4) * 64, long = (r + j) % 3; g.strokeStyle = night ? 'rgba(140,150,150,.35)' : 'rgba(238,244,243,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + k, y + h); g.stroke(); g.strokeStyle = night ? '#e9d3a0' : '#ffffff'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 10, y + 7); g.lineTo(x + (long ? 92 : 52), y + 7); g.stroke(); }
});

export function buildHall(THREE, { low, hour, show }) {
  const night = hour >= 18.2 || hour < 6.8, root = new THREE.Group(), S = shapes(THREE), L = shapes(THREE), B = quads(THREE), T = quads(THREE), W = quads(THREE), walls = [], seats = [], picks = [], tex = [];
  const atlas = paintAtlas(2048), At = new THREE.CanvasTexture(atlas.canvas); At.colorSpace = THREE.SRGBColorSpace; At.anisotropy = low ? 4 : 8; tex.push(At);
  const solid = (l, x0, x1, z0, z1) => walls.push({ l, x0: min(x0, x1), x1: max(x0, x1), z0: min(z0, z1), z1: max(z0, z1) });
  const DAY = night ? .8 : 1, WARM = '#ffcf8a';

  // ---- shelves ----
  const near = []; // [centre x, y, z, list of books to stand in front, mesh]
  function shelf(path, y0, rows, { taper = 0, from = -1e9, to = 1e9, ok, zone, reach = [], wood = '#b5773f', depth = .3, level = 1 } = {}) {
    const pt = (s, y, o) => { const p = path.at(s), k = o + taper * (y - LO) / HIGH; return [p[0] + p[2] * k, y, p[1] + p[3] * k]; };
    const glow = y => DAY * (.74 + .26 * clamp((y - LO) / HIGH)) * (level ? 1 : .94); let chunk = null, n = 0;
    for (const [s0, s1, seg] of path.bays) {
      if (s0 < from || s1 > to || ok && !ok(path.at((s0 + s1) / 2))) { chunk = null; continue; }
      const p = path.at((s0 + s1) / 2), side = night ? 1 : .88 + .12 * max(0, p[3] * .8 + p[2] * .3), Hh = y0 + rows * PITCH;
      for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) {
        const a = mix(s0, s1, i / seg), b = mix(s0, s1, (i + 1) / seg), y = y0 + j * PITCH, k = glow(y) * side, t = y + .032;
        B.q(pt(a, y, 0), pt(b, y, 0), pt(b, t, 0), pt(a, t, 0), wood, k * 1.16); // front edge
        if (j && y > LO + 1.2) B.q(pt(a, y, -depth), pt(b, y, -depth), pt(b, y, 0), pt(a, y, 0), '#e8ad62', k * .75, k * .75, k * 1.25, k * 1.25); // lit underside
        if (j < rows && y < 2) B.q(pt(a, t, 0), pt(b, t, 0), pt(b, t, -depth), pt(a, t, -depth), wood, k * .95, k * .95, k * .5, k * .5);
      }
      for (let i = 0, m = max(2, ceil(rows / 6)); i < m; i++) { // uprights
        const u = mix(y0, Hh, i / m), v = mix(y0, Hh, (i + 1) / m), k = glow(u) * side; B.q(pt(s0 - .018, u, -.006), pt(s0 + .018, u, -.006), pt(s0 + .018, v, -.006), pt(s0 - .018, v, -.006), wood, k); B.q(pt(s0 + .018, u, -.006), pt(s0 + .018, u, -depth), pt(s0 + .018, v, -depth), pt(s0 + .018, v, -.006), wood, k * .8, k * .5, k * .5, k * .8); B.q(pt(s0 - .018, u, -depth), pt(s0 - .018, u, -.006), pt(s0 - .018, v, -.006), pt(s0 - .018, v, -depth), wood, k * .5, k * .8, k * .8, k * .5);
      }
      for (let j = 0; j < rows; j++) {
        const y = y0 + j * PITCH + .032, r = zone ? zone(j, p) : random() * 7 | 0, list = atlas.strips[r], w = (s1 - s0) / STRIP; let u = 0; for (let q = 0; q < 12; q++) { const c = list[random() * list.length | 0]?.u0 || 0; if (c + w < 1) { u = c; break; } }
        const v1 = 1 - r / ROWS - .0006, v0 = 1 - (r + 1) / ROWS + .0006, k = glow(y) * side, close = !!reach[j] || reach === true, o = close ? -depth + .02 : -.075;
        for (let i = 0; i < seg; i++) { const a = mix(s0, s1, i / seg), b = mix(s0, s1, (i + 1) / seg); B.q(pt(a, y, o), pt(b, y, o), pt(b, y + CELL - .003, o), pt(a, y + CELL - .003, o), '#ffffff', k, k, k, k, [u + w * i / seg, v0, u + w * (i + 1) / seg, v1]); }
        if (close) { if (!chunk || n >= 7) { chunk = { x: p[0], y, z: p[1], cells: [], mesh: null }; near.push(chunk); n = 0; } chunk.cells.push({ pt, s0, y, u, w, r, k, len: s1 - s0 }); }
      }
      n++;
    }
    return pt;
  }
  function relief(c) { // the same books again, now with a back, a top and pages
    const Q = quads(THREE);
    for (const { pt, s0, y, u, w, r, k, len } of c.cells) for (const b of atlas.strips[r]) {
      const a0 = max(b.u0, u), a1 = min(b.u1, u + w); if (a1 - a0 < .002) continue;
      const s = s0 + (a0 - u) / w * len + .001, e = s0 + (a1 - u) / w * len - .001, j = ((b.u0 * 977) % 1) * .035, f = b.face ? -.1 : -.05 - j, d = f - (b.face ? .03 : .15), h = y + b.v * CELL, v0 = 1 - (r + 1) / ROWS + .0006, v1 = 1 - (r + 1 - b.v) / ROWS;
      Q.q(pt(s, y, f), pt(e, y, f), pt(e, h, f), pt(s, h, f), '#ffffff', k, k, k, k, [a0, v0, a1, v1]); Q.q(pt(s, h, f), pt(e, h, f), pt(e, h, d), pt(s, h, d), b.face ? b.c : '#e9dfc6', k * 1.05, k * 1.05, k * .7, k * .7);
      Q.q(pt(e, y, f), pt(e, y, d), pt(e, h, d), pt(e, h, f), b.c, k * .55, k * .3, k * .4, k * .75); Q.q(pt(s, y, d), pt(s, y, f), pt(s, h, f), pt(s, h, d), b.c, k * .3, k * .55, k * .75, k * .4);
    }
    const m = Q.mesh(bookMat, 'starfield-books'); return m;
  }
  const bookMat = new THREE.MeshBasicMaterial({ map: At, vertexColors: true }), reachLow = [1, 1, 1, 1, 1, 1], reachBoth = [...Array(33)].map((_, j) => j < 6 || j > 15 && j < 22);
  const zone = j => j > 13 && j < 20 && j % 7 < 5 ? 7 + (random() * 2 | 0) : j === 2 || j === 3 ? (random() < .6 ? 8 : 5) : j > 27 ? (random() < .5 ? 9 : random() * 5 | 0) : random() * 7 | 0;
  const paths = TOWERS.map(t => contour(t)), pts = paths.map(p => shelf(p, LO + .1, 33, { taper: .4, zone, reach: reachBoth, depth: .32 }));
  TOWERS.forEach((t, i) => { // plinth, rim and lid
    const P = paths[i], pt = pts[i]; for (const [s0, s1, seg] of P.bays) for (let q = 0; q < seg; q++) { const a = mix(s0, s1, q / seg), b = mix(s0, s1, (q + 1) / seg), y = LO + .1 + 33 * PITCH; B.q(pt(a, LO, .02), pt(b, LO, .02), pt(b, LO + .1, .02), pt(a, LO + .1, .02), '#3a2616', .8); B.q(pt(a, y, .03), pt(b, y, .03), pt(b, y + .22, .03), pt(a, y + .22, .03), '#a86c38', DAY * 1.1); const c = [t.x, y + .22, t.z]; B.q(pt(a, y + .22, .03), pt(b, y + .22, .03), c, c, '#4a3423', .8); }
  });
  // low shelves along the outer wall of the gallery, and the darker ones on B1
  const rim = contour(OUT, 1), wallAt = (s, y, o = 0) => { const p = rim.at(s); return [p[0] + p[2] * o, y, p[1] + p[3] * o]; }, door = p => p[1] > 20 && abs(p[0]) < 2.6;
  const front = p => p[1] > 20 && abs(p[0]) < 11 || abs(p[0]) > 26 && abs(p[1]) < 10; // where the shops of B1 are
  shelf({ ...rim, at: s => { const p = rim.at(s); return [p[0] + p[2] * .34, p[1] + p[3] * .34, p[2], p[3]]; } }, .1, 8, { ok: p => !door(p), reach: [1, 1, 1, 1, 1, 1], wood: '#8c5a30', zone: () => random() < .2 ? 7 + (random() * 2 | 0) : random() * 7 | 0 });
  shelf({ ...rim, at: s => { const p = rim.at(s); return [p[0] + p[2] * .34, p[1] + p[3] * .34, p[2], p[3]]; } }, LO + .1, 10, { ok: p => !front(p), reach: reachLow, wood: '#7a4c28', level: 0 });
  shelf(line(-3.4, -16.6, 6.4, -16.6), LO + .1, 9, { wood: '#8c5a30', level: 0 }); shelf(line(6.4, -16.95, -3.4, -16.95), LO + .1, 9, { wood: '#8c5a30', reach: reachLow, level: 0 }); S.box(1.5, LO, -16.775, 9.84, 3.68, .1, '#5b3a20'); S.box(1.5, LO + 3.6, -16.775, 9.9, .1, 1, '#6b4526'); solid(0, -3.5, 6.5, -17.3, -16.3);

  // ---- floors, ceilings, roof ----
  const edge = (t, a) => { if (!t) return 0; let u = 0, v = 60; for (let i = 0; i < 26; i++) { const m = (u + v) / 2; sd(t, sin(a) * m, cos(a) * m) < 0 ? u = m : v = m; } return u; };
  function sheetOf(inner, outer, nt, nr, y, light, uv, down, c = '#ffffff') {
    const Q = quads(THREE), P = []; for (let i = 0; i <= nt; i++) { const a = i / nt * 2 * PI, r0 = edge(inner, a), r1 = edge(outer, a), R = []; for (let j = 0; j <= nr; j++) { const r = mix(r0, r1, j / nr), x = sin(a) * r, z = cos(a) * r; R.push([x, typeof y === 'function' ? y(x, z) : y, z]); } P.push(R); }
    for (let i = 0; i < nt; i++) for (let j = 0; j < nr; j++) { const A = P[i][j], b = P[i][j + 1], d = P[i + 1][j + 1], e = P[i + 1][j], q = down ? [e, d, b, A] : [A, b, d, e]; Q.q(...q, c, ...q.map(p => light(p[0], p[2]))); } return { Q, uv };
  }
  function finish({ Q, uv }, mat, name) { const m = Q.mesh(mat, name), p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / uv, p.getZ(i) / uv); root.add(m); return m; }

  // ---- furniture. S is lit by the lamps of the room, L shines by itself ----
  const DARK = '#26231f', OAK = '#a8703c', LEATHER = '#5a3424', STEEL = '#8f9496';
  const lamp = (x, y, z) => { S.tube(x, y, z, .075, .07, .02, DARK, 14); S.tube(x, y, z, .012, .012, .2, DARK, 6); L.tube(x, y + .17, z, .085, .085, .24, '#ffdc9a', 16); };
  const chair = (x, y, z, yaw, c = '#4d5a50') => { S.move(x, y, z, yaw); S.box(0, .4, 0, .44, .07, .44, c).box(0, .56, -.21, .42, .34, .045, c).box(0, .5, -.215, .1, .1, .03, '#5a4029'); for (const [a, b] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) S.bar([a, .4, b], [a * 1.12, 0, b * 1.12], .016, '#5a4029', 5); S.at(); };
  const arm = (x, y, z, yaw) => { S.move(x, y, z, yaw); S.box(0, .14, .02, .62, .28, .62, LEATHER).box(0, .4, .05, .56, .05, .56, '#6b4030').box(0, .3, -.33, .82, .62, .16, LEATHER).box(-.37, .14, .0, .14, .5, .7, LEATHER).box(.37, .14, .0, .14, .5, .7, LEATHER); S.ball(-.37, .64, .33, .075, LEATHER, 8); S.ball(.37, .64, .33, .075, LEATHER, 8); for (const a of [-.34, .34]) for (const b of [-.3, .3]) S.tube(a, 0, b, .018, .025, .14, '#3b2a1c', 6); S.at(); };
  const openBook = (x, y, z, yaw, c) => { S.move(x, y, z, yaw); S.box(0, 0, 0, .3, .008, .21, c); for (const s of [-1, 1]) S.quad([s < 0 ? -.145 : 0, s < 0 ? .012 : .022, .1], [s < 0 ? 0 : .145, s < 0 ? .022 : .012, .1], [s < 0 ? 0 : .145, s < 0 ? .022 : .012, -.1], [s < 0 ? -.145 : 0, s < 0 ? .012 : .022, -.1], '#efe7d2'); S.at(); };
  const stack = (x, y, z, n) => { for (let i = 0, t = y; i < n; i++) { const h = .018 + random() * .02; S.box(x, t, z, .15 + random() * .03, h, .21 + random() * .02, ['#33506b', '#a24a3c', '#e8e0cd', '#5d7a62', '#c79a45', '#51392b'][random() * 6 | 0], random() * .5 - .25); t += h; } };
  const laptop = (x, y, z, yaw) => { S.move(x, y, z, yaw); S.box(0, 0, 0, .32, .014, .22, '#5e6266'); S.geo(new THREE.BoxGeometry(.32, .21, .008), '#4b4f53', new THREE.Matrix4().makeRotationX(.28).setPosition(0, .11, .14)); S.at(); L.move(x, y, z, yaw); L.geo(new THREE.PlaneGeometry(.29, .18), '#dfe8ee', new THREE.Matrix4().makeRotationY(PI).multiply(new THREE.Matrix4().makeRotationX(-.28)).setPosition(0, .112, .134)); L.at(); };
  // the long table of B1
  const tx = 1.5, tz = 7.2, ty = LO + .74; S.box(tx, ty - .06, tz, 8.2, .06, 1.15, OAK).box(tx, ty - .14, tz, 7.6, .08, .7, '#7d5028'); for (const a of [-3.6, 0, 3.6]) S.box(tx + a, LO, tz, .09, .62, .8, '#33291f'); solid(0, tx - 4.1, tx + 4.1, tz - .575, tz + .575); solid(0, tx - 3.7, tx + 3.7, tz - 1.05, tz + 1.05);
  for (let i = 0; i < 4; i++) lamp(tx - 3 + i * 2, ty, tz); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = tx - 3.42 + i * 1.14, z = tz + s * .86, yaw = s > 0 ? PI : 0; chair(x, LO, z, yaw, s > 0 ? '#50604f' : '#6b4a35'); seats.push({ id: 'table', x, y: LO, z, yaw, h: .46, table: .74 }); }
  // counters with lamps on the edge of the gallery
  const counter = (x0, x1, z, s) => { const m = (x0 + x1) / 2, w = x1 - x0; S.box(m, .68, z, w, .06, .6, OAK).box(m, 0, z - s * .24, w - .1, .68, .05, '#4a3524'); for (let x = x0 + .1; x <= x1; x += (w - .2) / 3) S.box(x, 0, z, .06, .68, .5, '#33291f'); solid(1, x0, x1, z - .3, z + .32 + (s > 0 ? .25 : 0)); solid(1, x0, x1, z - .3 - (s < 0 ? .27 : 0), z + .3); for (let x = x0 + .55, i = 0; x < x1 - .3; x += 1.1, i++) { chair(x, 0, z + s * .62, s > 0 ? PI : 0, '#7a6a55'); seats.push({ id: 'counter', x, y: 0, z: z + s * .62, yaw: s > 0 ? PI : 0, h: .46, table: .74 }); if (i % 2 === 0) lamp(x + .55, .74, z - s * .12); } };
  counter(1.7, 7.4, 14.2, 1); counter(-4.6, 7.6, -14.2, -1); laptop(3.35, .74, 14.15, PI); laptop(-1.85, .74, -14.15, 0);
  // armchairs
  for (const [x, y, z, a] of [[-6.6, LO, -5.4, PI / 2], [-6.6, LO, -2.6, PI / 2], [-24.2, 0, 7.4, PI / 2], [-24.2, 0, 9.4, PI / 2], [24.2, 0, 6.8, -PI / 2], [24.2, 0, 4.8, -PI / 2], [-13.6, 0, 17, PI], [-11.6, 0, 17, PI]]) { arm(x, y, z, a); solid(y ? 0 : 1, x - .42, x + .42, z - .42, z + .42); seats.push({ id: 'arm', x: x + sin(a) * .08, y, z: z + cos(a) * .08, yaw: a, h: .45 }); }
  for (const [x, y, z] of [[-6.7, LO, -4], [-24.3, 0, 8.4], [24.3, 0, 5.8], [-12.6, 0, 17.1]]) { S.tube(x, y, z, .2, .2, .02, DARK, 16).tube(x, y, z, .025, .025, .5, DARK, 8).tube(x, y + .5, z, .27, .27, .025, OAK, 20); lamp(x + .05, y + .525, z - .05); stack(x - .12, y + .525, z + .08, 3); solid(y ? 0 : 1, x - .25, x + .25, z - .25, z + .25); }
  // two steps to sit on along the east tower
  for (const [x, h] of [[10.45, .42], [11.05, .84]]) { S.box(x, LO, -4, .62, h - .05, 8.4, '#2a211a').box(x, LO + h - .05, -4, .64, .05, 8.44, '#96622f'); L.box(x - .3, LO + h - .075, -4, .02, .02, 8.3, WARM); } solid(0, 10.12, 11.6, -8.25, .25); for (const z of [-7, -5.6, -3.4, -2.2, -.6]) seats.push({ id: 'step', x: 10.42, y: LO, z, yaw: -PI / 2, h: .43 });
  // information under the escalator
  S.box(-4.5, LO, 9.4, .6, 1.02, 3.6, '#8f5b2f').box(-4.5, LO + 1.02, 9.4, .74, .06, 3.76, '#24201c'); for (let i = 1; i < 6; i++) S.box(-4.19, LO + i * .17, 9.4, .012, .008, 3.6, '#4a2e17'); L.face(-4.185, LO + .4, 9.4, 2.4, .43, PI / 2, cell(0, 1860, 1024, 184)); lamp(-4.5, LO + 1.08, 8); lamp(-4.5, LO + 1.08, 10.9); stack(-4.45, LO + 1.08, 10.3, 4); solid(0, -4.9, -4.1, 7.5, 11.3);
  // magazines: a long stand with five sloping tiers on both sides, and three black trolleys
  const mag = i => cell(1024 + (i % 4) * 128 + 13, 1024 + (i >> 2) * 128 + 3, 102, 124), rack = (x, z, w, tiers, h) => {
    S.box(x, LO, z, w + .1, .12, 1, DARK).box(x - w / 2 - .02, LO, z, .05, h, .9, '#3a2a1c').box(x + w / 2 + .02, LO, z, .05, h, .9, '#3a2a1c').box(x, LO, z, w, h, .04, '#2f2319'); solid(0, x - w / 2 - .1, x + w / 2 + .1, z - .5, z + .5);
    for (let t = 0; t < tiers; t++) for (const s of [1, -1]) { const y = LO + .16 + t * (h - .2) / tiers, d = .4 - t * .055; S.box(x, y, z + s * d, w, .03, .12, '#7d5028'); L.box(x, y + (h - .2) / tiers - .03, z + s * (d - .04), w, .012, .012, WARM); for (let i = 0, n = floor(w / .27); i < n; i++) L.geo(new THREE.PlaneGeometry(.215, .27), night ? '#d8c6a8' : '#e9e3d8', new THREE.Matrix4().makeRotationY(s > 0 ? 0 : PI).multiply(new THREE.Matrix4().makeRotationX(-.32)).setPosition(x + (i - (n - 1) / 2) * .27, y + .16, z + s * d), mag((i * 7 + t * 3 + (s > 0 ? 0 : 5)) % 16)); }
  };
  rack(-13.6, 8.2, 5.2, 5, 1.75); rack(-2.6, -8.6, 1.7, 3, .95); rack(7.2, 1.2, 1.7, 3, .95); rack(6.6, -9.4, 1.7, 3, .95);
  // stage with a piano, chairs in front
  S.box(1.5, LO, -14.7, 9.2, .3, 3, '#7b4f2a').box(1.5, LO + .3, -14.7, 9.24, .03, 3.04, '#96643a'); L.box(1.5, LO + .24, -13.17, 9.1, .025, .02, WARM); solid(0, -3.2, 6.2, -16.3, -13.1);
  S.box(.2, LO + .98, -16.5, 4.7, 2.42, .1, '#14120f'); L.face(.2, LO + 1.06, -16.44, 4.5, 2.25, 0, cell(0, 1024, 1024, 512));
  { // grand piano: the curved side on the audience's side
    const px = 3.9, pz = -14.9, y = LO + .33, K = [[-.75, .95], [.75, .95], [.75, -.2], [.62, -.62], [.3, -.85], [-.05, -1.02], [-.4, -1.1], [-.7, -.95], [-.75, -.6]], ink = '#141314'; S.move(px, y, pz, -PI / 2);
    for (let i = 0; i < K.length; i++) { const [a, b] = K[i], [c, d] = K[(i + 1) % K.length]; S.quad([c, .62, d], [a, .62, b], [a, .96, b], [c, .96, d], ink).quad([a, .62, b], [c, .62, d], [c, .96, d], [a, .96, b], ink); if (i > 0 && i < K.length - 1) S.quad([K[0][0], .93, K[0][1]], [a, .93, b], [c, .93, d], [c, .93, d], '#6d4d24'); }
    const up = ([a, b]) => { const h = a + .75; return [-.75 + h * .74, .97 + h * .67, b]; }; for (let i = 2; i < K.length - 1; i++) { const p = up(K[1]), q = up(K[i]), r = up(K[i + 1]); S.quad(p, q, r, r, ink).quad(p, r, q, q, ink); } S.bar([.68, .95, .2], [.18, 1.62, .2], .012, '#8d7440');
    S.box(0, .66, 1.05, 1.42, .06, .26, ink); L.box(0, .72, 1.08, 1.24, .02, .15, '#efe8d8'); for (let i = 0; i < 36; i++) if (![2, 6].includes(i % 7)) S.box(-.6 + i * .0345, .735, 1.04, .014, .018, .09, '#0c0c0c'); S.box(0, .96, .72, .7, .26, .02, ink); for (const [a, b] of [[-.62, .75], [.62, .75], [-.4, -.7]]) S.tube(a, 0, b, .03, .05, .62, ink, 8); S.box(0, .42, 1.62, .74, .07, .34, '#241d1a'); for (const a of [-.3, .3]) for (const b of [1.5, 1.74]) S.tube(a, 0, b, .02, .02, .42, ink, 6); S.at();
  }
  S.box(-1.5, LO + .33, -14.1, .5, 1.02, .34, '#5d3d22').box(-1.5, LO + 1.35, -14.08, .56, .03, .42, '#8a5a30'); S.bar([-1.5, LO + 1.36, -14.18], [-1.5, LO + 1.6, -13.98], .008, DARK).ball(-1.5, LO + 1.61, -13.97, .022, '#1a1a1a', 8);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = -1.2 + i * 1.08, z = -11.4 + r * 1; chair(x, LO, z, PI, '#3f4a55'); seats.push({ id: 'stage', x, y: LO, z, yaw: PI, h: .46 }); solid(0, x - .2, x + .2, z - .18, z + .18); }
  S.tube(PHOTO.x, LO + .012, PHOTO.z, .42, .42, .008, '#e8dcc0', 28).tube(PHOTO.x, LO + .02, PHOTO.z, .36, .36, .004, '#7c2f2a', 28); for (const s of [-1, 1]) S.box(PHOTO.x + s * .1, LO + .024, PHOTO.z, .085, .003, .26, '#f3ead6', PHOTO.yaw);
  // planters
  const leafy = (x, y, z, w) => { S.box(x, y, z, w, .42, .5, '#3d3831').box(x, y + .4, z, w - .08, .03, .42, '#2a1d14'); solid(y ? 0 : 1, x - w / 2, x + w / 2, z - .25, z + .25); for (let i = 0, n = round(w * 26); i < n; i++) { const a = random() * 7, bx = x + (random() - .5) * (w - .2), bz = z + (random() - .5) * .3, l = .38 + random() * .5, o = .12 + random() * .32, ww = .05 + random() * .035, c = sin(a), d = cos(a), m = [bx + c * o * .55, y + .42 + l * .75, bz + d * o * .55], e = [bx + c * o * 1.3, y + .42 + l * .82, bz + d * o * 1.3], g1 = ['#2f5a34', '#3c6b3a', '#27492d', '#4c7742'][random() * 4 | 0], p = [bx, y + .42, bz], s1 = [m[0] - d * ww, m[1], m[2] + c * ww], s2 = [m[0] + d * ww, m[1], m[2] - c * ww]; S.quad(p, s1, e, s2, g1).quad(p, s2, e, s1, g1); } };
  leafy(-9.6, LO, 9.6, 2); leafy(-9.7, LO, 5.4, 1.6); leafy(7.2, LO, 11.4, 1.3); leafy(-2.2, 0, 14.0, 2.2); leafy(-11.6, 0, 14.05, 2.6); leafy(20.6, 0, -13.6, 2.4); leafy(-20.6, 0, -13.6, 2.4);

  // ---- ways between the floors ----
  const step = LO / -10.4, glass = (a, b, c, d) => { W.q(a, b, c, d, '#ffffff'); };
  LANES.forEach((l, i) => {
    const h = l.w / 2 + .12, y = z => laneY(z), x0 = l.x - h, x1 = l.x + h, belt = l.dir !== 0;
    for (const [x, s] of [[x0, -1], [x1, 1]]) {
      const a = [x, y(Z0) - .02, Z0 - 1.3], b = [x, y(Z0) - .02, Z0], c = [x, .02, Z1], d = [x, .02, Z1 + .8], ub = [x, LO, Z0 + 1.6], uc = [x, -1.05, Z1 + .5], P = (...q) => { s > 0 ? S.quad(q[3], q[2], q[1], q[0], belt ? '#3d4347' : '#8a5c33') : S.quad(...q, belt ? '#3d4347' : '#8a5c33'); }, up = p => [p[0], p[1] + (belt ? .28 : .18), p[2]];
      P(ub, [x, LO, Z0], up(b), up([x, y(Z0 + 1.6), Z0 + 1.6])); P(uc, ub, up([x, y(Z0 + 1.6), Z0 + 1.6]), up(c)); const g0 = up(b), g1 = up(c), q = p => [p[0], p[1] + .68, p[2]]; glass(g0, g1, q(g1), q(g0)); if (belt) { glass(up(a), g0, q(g0), q(up(a))); S.quad(...(s > 0 ? [[x, LO, Z0], a, up(a), g0] : [a, [x, LO, Z0], g0, up(a)]), '#3d4347'); S.bar(q(up(a)), q(g0), .035, '#17181a', 8).bar([x, LO + .3, Z0 - 1.42], q(up(a)), .035, '#17181a', 8); L.bar([x - s * .02, g0[1] - .02, g0[2]], [x - s * .02, g1[1] - .02, g1[2]], .012, '#cfe6e4', 4); } S.bar(q(g0), q(g1), belt ? .035 : .024, belt ? '#17181a' : STEEL, 8).bar(q(g1), [x, .98, Z1 + .75], belt ? .035 : .024, belt ? '#17181a' : STEEL, 8); glass(g1, [x, .28, Z1 + .75], [x, .96, Z1 + .75], q(g1));
    }
    S.quad([x0, LO, Z0 + 1.6], [x1, LO, Z0 + 1.6], [x1, -1.05, Z1 + .5], [x0, -1.05, Z1 + .5], '#4a5054'); // underside
    if (belt) for (const [za, zb, yy] of [[Z0 - 1.3, Z0 + .05, LO + .015], [Z1 - .05, Z1 + 1.1, .015]]) { S.box(l.x, yy - .02, (za + zb) / 2, l.w, .024, zb - za, '#9aa0a2'); S.box(l.x, yy, l.dir > 0 === yy < -1 ? za + .1 : zb - .1, l.w, .008, .06, '#c9a227'); }
    else { const n = 36, dz = (Z1 - Z0) / n; for (let k = 0; k < n; k++) { const z = Z0 + dz * (k + .5), y1 = LO + (k + 1) * 6 / n; S.box(l.x, y1 - .06, z, l.w + .2, .06, dz + .02, k % 2 ? '#9c6a3a' : '#a37040').box(l.x, y1 - .17, z - dz / 2 + .01, l.w + .2, .12, .02, '#7d5029'); S.box(l.x, y1, z - dz / 2 + .02, l.w, .004, .03, '#d8c9a8'); } }
  });
  const under = z => z > Z0 - .2 && z < Z1 + .5; solid(0, -8.25, -5.05, Z0 + .1, Z0 + 4.6); solid(0, 7.95, 10.45, Z0 + .1, Z0 + 4.6);

  // ---- edge of the gallery, outer wall, roof ----
  const inn = contour(VOID, 1), IN = (s, y, o = 0) => { const p = inn.at(s); return [p[0] + p[2] * o, y, p[1] + p[3] * o]; }, hole = p => p[1] > 13 && LANES.some(l => abs(p[0] - l.x) < l.w / 2 + .2), tw = p => TOWERS.some(t => sd(t, p[0], p[1]) < .02);
  { const n = round(inn.L / .5); for (let i = 0; i < n; i++) { const a = i / n * inn.L, b = (i + 1) / n * inn.L, p = inn.at((a + b) / 2), h = hole(p); if (tw(p)) continue; const c = '#a8987f'; T.q(IN(a, -1.25, .02), IN(b, -1.25, .02), IN(b, h ? 0 : .12, .16), IN(a, h ? 0 : .12, .16), c, .62, .62, 1, 1); if (h) continue; T.q(IN(a, .12, .16), IN(b, .12, .16), IN(b, .12, -.1), IN(a, .12, -.1), '#b8aa92', 1.05); T.q(IN(b, 0, -.1), IN(a, 0, -.1), IN(a, .12, -.1), IN(b, .12, -.1), c, .8); glass(IN(a, .12, .03), IN(b, .12, .03), IN(b, 1.02, .03), IN(a, 1.02, .03)); S.bar(IN(a, 1.06, .03), IN(b, 1.06, .03), .026, STEEL, 6); if (i % 4 === 0) S.bar(IN(a, .1, -.02), IN(a, 1.05, -.02), .014, STEEL, 5); if (i % 9 === 4) { S.geo(new THREE.CylinderGeometry(.07, .07, .05, 12), '#4b453c', new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p[2], 0, p[3]))).setPosition(...IN((a + b) / 2, -.62, .1))); } } }
  const roofY = (x, z) => { const k = clamp(-sd(OUT, x, z) / 13); return 6.35 + 3.5 * (1 - (1 - k) ** 2) + .16 * sin(x * .22) * cos(z * .26) * k; };
  { // tall windows above the shelves, posts between them; shop fronts and passages below
    const n = 88, w = rim.L / n; for (let i = 0; i < n; i++) { const a = i * w, b = a + w, u = i % 44 / 44, p = rim.at((a + b) / 2), P = cell(0, 0, 2048, 512), v = [mix(P[0], P[2], u), P[1], mix(P[0], P[2], u + 1 / 44), P[3]]; const Q = (y0, y1, o, uv, c, s = a, e = b, yb = y1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...wallAt(s, y0, o), ...wallAt(e, y0, o), ...wallAt(e, yb, o), ...wallAt(s, y1, o)], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); L.geo(g, c, null, uv); g.dispose(); };
      Q(3.2, 6.5, .02, v, night ? '#c8c8c8' : '#ffffff'); T.q(wallAt(a, 0, .01), wallAt(b, 0, .01), wallAt(b, 3.3, .01), wallAt(a, 3.3, .01), '#4a3a2c', .8); for (const y of [3.25, 4.4, 5.5]) S.bar(wallAt(a, y, .08), wallAt(b, y, .08), y < 3.3 ? .05 : .025, '#d5d8d6', 6); if (i % 2 === 0) S.bar(wallAt(a, 3.2, .1), wallAt(a, 6.6, .1), i % 6 ? .035 : .11, '#d9dcda', i % 6 ? 6 : 12);
      T.q(wallAt(a, LO, .01), wallAt(b, LO, .01), wallAt(b, -1.1, .01), wallAt(a, -1.1, .01), '#5c4936', .55, .55, .9, .9); }
    const fronts = [[0, 0, 21, PI, 1], [1, -7, 21, PI, 1], [2, 7, 21, PI, 1], [2, -27, -6, PI / 2, 0], [3, -27, 0, PI / 2, 0], [0, -27, 6, PI / 2, 0], [1, 27, -6, -PI / 2, 0], [3, 27, 0, -PI / 2, 0], [2, 27, 6, -PI / 2, 0]]; fronts[0][0] = 3; for (const [i, x, z, yaw] of fronts) { const o = .3; L.face(x + sin(yaw) * o, LO + .02, z + cos(yaw) * o, 5.8, 4.3, yaw, cell(512 * i, 512, 512, 512), '#f4ead8'); S.move(x + sin(yaw) * .3, LO, z + cos(yaw) * .3, yaw); S.box(-3, 0, 0, .3, 4.4, .5, '#4a3726').box(3, 0, 0, .3, 4.4, .5, '#4a3726').box(0, 4.3, 0, 6.2, .4, .5, '#4a3726'); S.at(); }
    // the way out
    L.face(0, 0, 20.72, 4.6, 2.9, PI, cell(1536, 512, 512, 512), '#f4ead8'); S.box(-2.45, 0, 20.6, .34, 3.3, .7, '#5a3d25').box(2.45, 0, 20.6, .34, 3.3, .7, '#5a3d25').box(0, 2.85, 20.6, 5.2, .45, .7, '#5a3d25'); for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) S.box(x, 0, 20.5, .05, 2.85, .06, STEEL); for (const x of [-.14, .14]) S.bar([x, .85, 20.4], [x, 1.35, 20.4], .016, STEEL, 6); W.q([2.2, 0, 20.5], [-2.2, 0, 20.5], [-2.2, 2.85, 20.5], [2.2, 2.85, 20.5], '#ffffff'); L.face(0, 2.92, 20.24, 1.7, .31, PI, cell(1030, 1860, 1012, 184)); solid(1, -2.7, 2.7, 20.3, 21); }
  // name along the rim of the west tower, and of the east one
  const letters = (i, s, w) => { const h = w * 320 / 2048, C = cell(0, 1536, 2048, 320), y = 5.45; for (let k = 0; k < 24; k++) { const a = s + w * k / 24, b = s + w * (k + 1) / 24, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...pts[i](a, y, .12), ...pts[i](b, y, .12), ...pts[i](b, y + h, .12), ...pts[i](a, y + h, .12)], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); L.geo(g, '#ffffff', null, [mix(C[0], C[2], k / 24), C[1], mix(C[0], C[2], (k + 1) / 24), C[3]]); g.dispose(); } };
  letters(0, 2.1, 8.4); letters(1, 34.4 - 5.2, 7.4);
  // tags of the subjects. A pick is where one stands to take a book
  const tag = (i, s, y0, f) => { const p = paths[i].at(s), x = p[0] + p[2] * .14, z = p[1] + p[3] * .14, yaw = atan2(p[2], p[3]), k = .4 * (y0 + 2.4 - LO) / HIGH; S.move(x + p[2] * k, y0 + 2.36, z + p[3] * k, yaw); S.box(0, 0, 0, 1.36, .27, .05, '#17120e'); S.at(); L.face(x + p[2] * (k + .032), y0 + 2.38, z + p[3] * (k + .032), 1.32, .22, yaw, cell(1536, 1024 + f * 85, 512, 85)); picks.push({ x: p[0] + p[2] * .72, z: p[1] + p[3] * .72, y: y0, yaw: atan2(-p[2], -p[3]), f, wall: [p[0] + p[2] * .02, y0 + 1.42, p[1] + p[3] * .02] }); };
  const len = i => paths[i].L, face = (i, k) => { const t = TOWERS[i], a = 2 * (t.hx - t.r), b = 2 * (t.hz - t.r), q = t.r * PI / 2; return [a / 2, a + q + b / 2, a * 1.5 + 2 * q + b, a * 2 + 3 * q + b * 1.5][k]; }; // middle of the face to +z, +x, -z, -x
  tag(0, face(0, 1) - 2.4, LO, 0); tag(0, face(0, 1) + 2.4, LO, 1); tag(0, face(0, 0), LO, 0); tag(1, face(1, 0), LO, 2); tag(1, face(1, 2), LO, 3); tag(2, face(2, 3), LO, 4); tag(2, face(2, 2), LO, 5); tag(0, face(0, 3), 0, 1); tag(1, face(1, 1) - 1.5, 0, 3); tag(1, face(1, 1) + 2, 0, 2); tag(2, face(2, 0) - .4, 0, 5); tag(2, face(2, 1), 0, 4);
  const downlight = (x, y, z) => { L.geo(new THREE.CircleGeometry(.085, 14), '#ffe6b8', new THREE.Matrix4().makeRotationX(PI / 2).setPosition(x, y, z)); }; for (let i = 0; i < 64; i++) { const p = inn.at(i / 64 * inn.L), q = 1.4 + (i % 3) * 2.2; downlight(p[0] - p[2] * q, -1.115, p[1] - p[3] * q); }

  // ---- light and shade baked into the floors ----
  const shade = (l, x, z) => { let k = 1; for (const w of walls) if (w.l === l) { const d = hypot(max(w.x0 - x, 0, x - w.x1), max(w.z0 - z, 0, z - w.z1)); if (d < .55) k = min(k, .5 + .5 * d / .55); } for (const t of TOWERS) { const d = sd(t, x, z); if (d < 1.6) k = min(k, .55 + .45 * clamp(d / 1.6)); } const o = -sd(OUT, x, z); if (o < 1.6) k = min(k, .6 + .4 * clamp(o / 1.6)); if (l) return k; const v = sd(VOID, x, z), roof = clamp((v + 2.5) / 5); for (const c of LANES) if (abs(x - c.x) < c.w / 2 + .9 && under(z)) k *= mix(.55, 1, clamp((z - Z0) / 11)); return k * mix(1, night ? .92 : .66, roof); };
  const wood = planks(THREE), rock = stones(THREE), roofT = lattice(THREE, night); tex.push(wood, rock, roofT);
  const mirror = !low, wet = o => ({ vertexColors: true, roughness: .42, metalness: .02, transparent: mirror, opacity: mirror ? o : 1 });
  const fl = finish(sheetOf(null, OUT, low ? 96 : 176, low ? 24 : 46, LO, (x, z) => shade(0, x, z), 3.2), new THREE.MeshStandardMaterial({ map: wood, ...wet(.87) }), 'starfield-floor');
  finish(sheetOf(VOID, OUT, low ? 96 : 176, low ? 6 : 14, 0, (x, z) => shade(1, x, z), 3.2), new THREE.MeshStandardMaterial({ map: wood, vertexColors: true, roughness: .5 }), 'starfield-gallery');
  finish(sheetOf(VOID, OUT, 72, 3, -1.12, (x, z) => .82 + .18 * clamp(1 - sd(VOID, x, z) / 4), 4, true, '#d8cdbb'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, emissive: '#6b5a44', emissiveIntensity: .35 }), 'starfield-soffit');
  const roof = finish(sheetOf(null, OUT, 96, 16, roofY, (x, z) => night ? 1 : .84 + .24 * clamp(.5 + .5 * sin(x * .16 + 1) * cos(z * .2 - .6)), 8.4, true), new THREE.MeshBasicMaterial({ map: roofT, vertexColors: true }), 'starfield-roof');
  { // stone paving around the middle and from the escalator to it
    const Q = quads(THREE), y = LO + .006, n = 72; for (let i = 0; i < n; i++) for (const [r0, r1] of [[3.55, 4.6], [4.6, 5.7]]) { const p = (a, r) => [TREE.x + sin(a) * r, y, TREE.z + cos(a) * r], a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, q = [p(a, r0), p(a, r1), p(b, r1), p(b, r0)]; Q.q(...q, '#ffffff', ...q.map(c => shade(0, c[0], c[2]))); }
    for (let i = 0; i < 10; i++) { const f = k => { const t = k / 10; return [mix(-6.6, TREE.x - 4.4, t), mix(1.2, TREE.z + 2.6, t)]; }, [ax, az] = f(i), [bx, bz] = f(i + 1), w = 1.5, q = [[ax - .35 * w, y + .002, az - w], [ax + .35 * w, y + .002, az + w], [bx + .35 * w, y + .002, bz + w], [bx - .35 * w, y + .002, bz - w]]; Q.q(...q, '#ffffff', ...q.map(c => shade(0, c[0], c[2]))); }
    finish({ Q, uv: 2.4 }, new THREE.MeshStandardMaterial({ map: rock, ...wet(.9) }), 'starfield-stone'); }

  // ---- winter piece: a tree of open books that rise like snow. My own design ----
  const X = new THREE.Group(); X.position.set(TREE.x, LO, TREE.z); root.add(X); const tq = quads(THREE); { const w = .17, d = .125; for (const [o, c, k] of [[0, '#ffffff', 1], [-.012, '#7a5238', .9]]) for (const s of [-1, 1]) { const e = w + (o ? .012 : 0), dd = d + (o ? .01 : 0), pts = [[0, .015 + o, dd], [s * e * .5, .06 + o, dd], [s * e, .05 + o, dd]]; for (let i = 0; i < 2; i++) { const a = pts[i], b = pts[i + 1], r = [a, b, [b[0], b[1], -dd], [a[0], a[1], -dd]]; s > 0 === !o ? tq.q(...r, c, k * .9, k, k, k * .9) : tq.q(r[1], r[0], r[3], r[2], c, k, k * .9, k * .9, k); } } }
  const snow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, emissive: '#ffe0ae', emissiveIntensity: night ? .16 : .06 }), one = tq.mesh(snow), nb = low ? 340 : 560, books = new THREE.InstancedMesh(one.geometry, snow, nb), M = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one3 = new THREE.Vector3(), cc = new THREE.Color(); books.name = 'starfield-tree';
  const TONE = ['#fbf6ea', '#f3ead6', '#fffdf6', '#efe4cc', '#fbf6ea', '#f7f0e0', '#9e3a30', '#2f5a48', '#d2a54c'], coneR = h => 2.35 * (1 - (h / 7.6)) ** .82 + .06;
  for (let i = 0; i < nb; i++) { const f = i / nb, loose = f > .86; let h, r, a; if (loose) { const g = (f - .86) / .14; h = 3 + g * 9.4; a = g * 13; r = 2.6 + 1.5 * sin(g * PI) + random() * .5; } else { h = 7.6 * (1 - (1 - f / .86) ** .58) * .985 + .3; a = i * 2.39996; r = coneR(h) * (.86 + random() * .2); } p.set(sin(a) * r, h, cos(a) * r); E.set(loose ? random() * .8 - .4 : .62 + random() * .4, a, random() * .5 - .25, 'YXZ'); q.setFromEuler(E); const s = loose ? .8 + random() * .5 : 1.32 - h * .07 + random() * .25; M.compose(p, q, one3.setScalar(s)); books.setMatrixAt(i, M); books.setColorAt(i, cc.set(TONE[random() * TONE.length | 0])); }
  X.add(books); const bulb = new THREE.SphereGeometry(.024, 5, 4), nl = low ? 260 : 520, lights = new THREE.InstancedMesh(bulb, new THREE.MeshBasicMaterial({ color: '#ffffff' }), nl), glowAt = []; lights.name = 'starfield-lights';
  for (let i = 0; i < nl; i++) { const f = i / nl, h = .35 + 7.4 * (1 - (1 - f) ** .62), a = f * 2 * PI * 13, r = coneR(h) * 1.06 + .1; M.makeTranslation(sin(a) * r, h, cos(a) * r); lights.setMatrixAt(i, M); lights.setColorAt(i, cc.set('#ffd48a')); glowAt.push(h); } X.add(lights);
  L.move(TREE.x, LO, TREE.z); L.tube(0, .3, 0, .5, .1, 7.4, '#c98f45', 14); L.at(); S.move(TREE.x, LO, TREE.z); S.tube(0, .002, 0, 3.55, 3.55, .012, '#555a58', 48).tube(0, 0, 0, 2.5, 2.42, .3, '#6a4526', 40).tube(0, .3, 0, 2.46, 2.46, .03, '#a8703c', 40); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI + random() * .1, r = 2.02 + random() * .2, c = ['#8d3b32', '#e9dfca', '#33564a', '#c49a4c', '#40566b'][i % 5], w = .26 + random() * .16, h = .1 + random() * .2, m = new THREE.Matrix4().makeRotationY(a + random()); m.setPosition(sin(a) * r, .33 + h / 2, cos(a) * r); S.geo(new THREE.BoxGeometry(w, h, w * .72), c, m); S.geo(new THREE.BoxGeometry(w + .006, h + .006, .03), '#d9c08a', m); S.geo(new THREE.BoxGeometry(.03, h + .006, w * .72 + .006), '#d9c08a', m); } S.at();
  L.move(TREE.x, LO + 8.05, TREE.z); { const v = (a, r) => [sin(a) * r, cos(a) * r, 0]; for (let i = 0; i < 10; i++) { const a = i * PI / 5, b = a + PI / 5, r = i % 2 ? .2 : .5, s = i % 2 ? .5 : .2, A = v(a, r), Bq = v(b, s); L.quad([0, 0, .13], Bq, A, A, i % 2 ? '#ffe9ac' : '#ffd36e').quad([0, 0, -.13], A, Bq, Bq, i % 2 ? '#ffe9ac' : '#ffd36e'); } } L.at();
  solid(0, TREE.x - 1.8, TREE.x + 1.8, TREE.z - 1.8, TREE.z + 1.8);

  // ---- meshes ----
  const sheetT = paintSheet(THREE, night, show); tex.push(sheetT); const lit = new THREE.MeshBasicMaterial({ map: sheetT, vertexColors: true, alphaTest: .5 });
  const std = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), glassM = new THREE.MeshStandardMaterial({ color: '#c5dcd8', transparent: true, opacity: .16, roughness: .12, metalness: .1, side: THREE.DoubleSide, depthWrite: false });
  const towers = B.mesh(bookMat, 'starfield-towers'), glow = L.mesh(lit, 'starfield-lit'), solidM = S.mesh(std, 'starfield-solid'), band = T.mesh(std, 'starfield-band'), panes = W.mesh(glassM, 'starfield-glass'); panes.renderOrder = 3; for (const m of [towers, glow, solidM, band, panes]) { m.castShadow = m.receiveShadow = false; root.add(m); }
  if (mirror) for (const m of [towers, glow, books, lights, roof]) { const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, m.material, m.count) : new THREE.Mesh(m.geometry, m.material); if (m.isInstancedMesh) { c.instanceMatrix = m.instanceMatrix; c.instanceColor = m.instanceColor; } const g = new THREE.Group(); g.position.y = 2 * LO; g.scale.y = -1; c.name = m.name + '-mirror'; if (m.parent === X) { c.position.copy(X.position); (X.userData.twin ||= []).push(c); } g.add(c); root.add(g); }
  // moving steps
  const ns = 27, belt = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, .2, .405), new THREE.MeshStandardMaterial({ color: '#5d6265', roughness: .55, metalness: .35 }), ns * 2); belt.name = 'starfield-steps'; belt.instanceMatrix.setUsage?.(THREE.DynamicDrawUsage); root.add(belt);
  // light patches that fall through the joints of the roof
  let sun = null; if (!night) { const t = tile(THREE, 256, (g, n) => { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(255,240,205,.5)'; for (let r = 0; r < 4; r++) for (let j = 0; j < 3; j++) { g.save(); g.translate(j * 96 + (r % 2) * 40, r * 64 + 20); g.transform(1, .28, .5, 1, 0, 0); g.globalAlpha = .25 + random() * .6; g.fillRect(0, 0, 40, 9); g.restore(); } }); tex.push(t); const Q = quads(THREE); for (let x = -9; x < 11; x += 2) for (let z = -11; z < 11; z += 2) { const k = (a, b) => clamp(1.25 - hypot((a - 1.5) / 10, (b + 1) / 10)) * .5; Q.q([x, LO + .012, z + 2], [x + 2, LO + .012, z + 2], [x + 2, LO + .012, z], [x, LO + .012, z], '#ffffff', k(x, z + 2), k(x + 2, z + 2), k(x + 2, z), k(x, z)); } sun = finish({ Q, uv: 4.6 }, new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 'starfield-sun'); sun.renderOrder = 2; }

  const key = new THREE.DirectionalLight(night ? '#ffd9a6' : '#f4f7fa', night ? .55 : 1.25); key.position.set(-7, 14, 6); const warm = new THREE.PointLight('#ffcf8a', night ? 26 : 12, 14, 1.8); warm.position.set(TREE.x, LO + 4, TREE.z + 3.4); const spot = new THREE.PointLight('#ffe2b4', 14, 8, 1.7); spot.position.set(1.4, LO + 3.6, -12.4);

  // ---- rules for walking ----
  const onLane = (x, z, y) => { for (const l of LANES) if (abs(x - l.x) < l.w / 2 + .02 && z > Z0 && z < Z1 && abs(laneY(z) - y) < .9) return l; return null; };
  const hit = (x, z, y) => {
    const l = onLane(x, z, y); if (l) return abs(x - l.x) > l.w / 2 - .22;
    if (y < -1.5 && y > LO + 1.2) return true;
    if (sd(OUT, x, z) > -.72) return true; const up = y > -3, lift = up ? .55 : .32; for (const t of TOWERS) if (sd(t, x, z) < lift) return true;
    if (up) { if (sd(VOID, x, z) < .34 && !(z > Z1 - .35 && LANES.some(l => abs(x - l.x) < l.w / 2 - .22))) return true; }
    if (!up && hypot(x - TREE.x, z - TREE.z) < 2.78) return true;
    for (const w of walls) if (w.l === (up ? 1 : 0) && x > w.x0 - .27 && x < w.x1 + .27 && z > w.z0 - .27 && z < w.z1 + .27) return true;
    return false;
  };
  let run = 0; const twin = X.userData.twin || [];
  return {
    group: root, start: { x: -.6, z: 17.2, yaw: PI }, lights: [key, warm, spot], back: night ? '#0c1018' : '#cfd9de', sky: night ? ['#ffe3bd', '#8a6748', 1.35] : ['#f3f6f8', '#a98d70', 1.9], exposure: night ? .62 : .72, camMax: 4.2,
    seats, picks, night, walls, near, onLane, laneY, lit, lights2: lights, books,
    hit, floor: (x, z, y) => { const l = onLane(x, z, y); return l ? laneY(z) : y > -3 && sd(VOID, x, z) > -.7 ? 0 : LO; },
    block: (x, y, z) => { if (sd(OUT, x, z) > -.45 || y > roofY(x, z) - .2) return true; for (const t of TOWERS) if (sd(t, x, z) < .45) return true; if (hypot(x - TREE.x, z - TREE.z) < 2.75 * (1 - (y - LO) / 9) + .15) return true; return y < .08 && y > -1.3 && sd(VOID, x, z) > -.2; },
    push: (x, z, y, dt) => { const l = onLane(x, z, y); if (l) return l.dir ? [(l.x - x) * min(1, dt * 3), l.dir * .5 * dt] : null; for (const l of LANES) if (l.dir && abs(x - l.x) < l.w / 2) { const top = y > -1, z1 = top ? Z1 : Z0; if (abs(z - z1) < .5) return [(l.x - x) * min(1, dt * 3), l.dir * .5 * dt]; } return null; },
    /** wave > 0: a wave of light runs up the tree. t: seconds since it began */
    wave(t) { for (let i = 0; i < nl; i++) { const d = glowAt[i] - t * 3.2, k = clamp(1 - abs(d) / 1.1); cc.set('#ffd48a'); cc.r += k * 1.2; cc.g += k * 1.4; cc.b += k * 2; lights.setColorAt(i, cc); } lights.instanceColor.needsUpdate = true; },
    step(dt, P) {
      run = (run + dt * .5) % .4; X.rotation.y += dt * .05; for (const c of twin) c.rotation.y = X.rotation.y;
      for (let j = 0; j < 2; j++) for (let i = 0; i < ns; i++) { const l = LANES[j], z = Z0 - .1 + i * .4 + (l.dir > 0 ? run : .4 - run); M.makeTranslation(l.x, laneY(z) - .1 + .01, z); belt.setMatrixAt(j * ns + i, M); } belt.instanceMatrix.needsUpdate = true;
      const R = low ? 7 : 11; let made = 0; for (const c of near) { const d = hypot(c.x - P.x, c.z - P.z) + abs(c.y - P.y) * .8; if (d < R && !c.mesh && !made) { made = 1; c.mesh = relief(c); root.add(c.mesh); c.mesh.layers.enable(5); } if (c.mesh) { c.mesh.visible = d < R + 1.5; if (d > 26) { c.mesh.removeFromParent(); c.mesh.geometry.dispose(); c.mesh = null; } } }
    },
    dispose() { for (const c of near) c.mesh?.geometry.dispose(); for (const t of tex) t.dispose(); },
  };
}

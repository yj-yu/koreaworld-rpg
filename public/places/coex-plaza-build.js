// Shapes of the COEX plazas (coex-plaza.js): three groups, each one still mesh and one mesh of lights.
//   square: round dance floor, seating steps on the slope, bench, hoops of light, food truck, fish cake cart, heater, screen show
//   hands:  the two crossed hands with paving, plinth and steps up the bank
//   north:  tree of light with two pedal stands
// All sizes are estimates except the outline of the hands (about 8.3 m wide, 5.3 m high, press reports of April 2016).
import { shapes, sheet } from './shapes.js';
const { sin, cos, atan2, hypot, min, max, abs, PI, floor, sqrt, round } = Math;
export const ALONG = [.373, .928], UP = [-.928, .373]; // along Yeongdong-daero to the south, and away from it up the slope
const STONE = '#a6a49f', STONE2 = '#8d8b87', DARK = '#6b6a68', WOOD = '#8a6c4e', STEEL = '#54585c', BARK = '#5b5048';

// ---- picture sheet, 1024 x 1024. cell(): px from the upper left
const SZ = 1024, cell = (x, y, w, h, i = 1) => [(x + i) / SZ, 1 - (y + h - i) / SZ, (x + w - i) / SZ, 1 - (y + i) / SZ];
export const C = {
  pave: cell(0, 0, 256, 256), granite: cell(256, 0, 128, 128), slat: cell(384, 0, 128, 128), bronze: cell(520, 8, 48, 48), lit: cell(640, 0, 128, 128), rim: cell(768, 0, 128, 128),
  truck: cell(0, 256, 512, 128), menu: cell(512, 256, 256, 192), cart: cell(0, 384, 512, 96), price: cell(768, 256, 256, 192),
  dance: cell(0, 512, 320, 512), pedal: cell(320, 512, 384, 192), stand: cell(320, 704, 320, 320), fish: cell(704, 512, 64, 64), hands: cell(704, 576, 320, 200),
};
const FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif';
export function makeSheet(THREE) {
  let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  const map = sheet(THREE, SZ, SZ, g => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, SZ, SZ);
    const grain = (x, y, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } };
    // paving: six slabs, thin joints, a few stains
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const v = 214 + rnd() * 30 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; const o = j % 2 ? 64 : 0; g.fillRect(i * 128 + o, j * 64, 128, 64); if (o && i) g.fillRect(0, j * 64, 64, 64); }
    grain(0, 0, 256, 256, 5200, .10); g.strokeStyle = 'rgba(70,66,60,.55)'; g.lineWidth = 2;
    for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, j * 64 + 1); g.lineTo(256, j * 64 + 1); for (let i = 0; i < 2; i++) { const x = i * 128 + (j % 2 ? 64 : 0); g.moveTo(x + 1, j * 64); g.lineTo(x + 1, j * 64 + 64); } g.stroke(); }
    for (const x of [256, 640, 768]) { g.fillStyle = '#e6e4e0'; g.fillRect(x, 0, 128, 128); grain(x, 0, 128, 128, 2600, .16); } // granite: plain, lit after dark, lit from one edge
    g.fillStyle = '#e9e2d8'; g.fillRect(384, 0, 128, 128); for (let i = 0; i < 4; i++) { const v = 205 + rnd() * 45 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(384, i * 32, 128, 30); g.fillStyle = 'rgba(40,28,18,.85)'; g.fillRect(384, i * 32 + 29, 128, 3); for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(70,45,25,${.08 + rnd() * .14})`; g.fillRect(384, i * 32 + rnd() * 28, 128, 1 + rnd()); } }
    const text = (s, x, y, px, c, w = 700, mw) => { g.font = `${w} ${px}px ${FONT}`; g.fillStyle = c; g.fillText(s, x, y, mw); };
    g.textBaseline = 'middle'; g.textAlign = 'center';
    const board = ([u0, v0, u1, v1], c) => { const x = u0 * SZ, y = (1 - v1) * SZ, w = (u1 - u0) * SZ, h = (v1 - v0) * SZ; g.fillStyle = c; g.fillRect(x - 1, y - 1, w + 2, h + 2); return [x, y, w, h]; };
    const fish = (x, y, k, c) => { g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 20, 11, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(15, 0); g.lineTo(31, -11); g.lineTo(28, 0); g.lineTo(31, 11); g.fill(); g.strokeStyle = 'rgba(90,45,15,.8)'; g.lineWidth = 1.6; for (const a of [-3, 4, 10]) { g.beginPath(); g.arc(a - 6, 0, 8, -1, 1); g.stroke(); } g.fillStyle = '#4a2410'; g.beginPath(); g.arc(-12, -3, 1.8, 0, 7); g.fill(); g.restore(); };
    let b = board(C.truck, '#7d2f27'); text('겨울 붕어빵', b[0] + b[2] / 2, b[1] + 68, 64, '#f6e6c8', 800); fish(b[0] + 48, b[1] + 64, 1.4, '#d99a4e'); fish(b[0] + b[2] - 58, b[1] + 64, 1.4, '#d99a4e');
    b = board(C.menu, '#23302b'); text('오늘 굽는 것', b[0] + 128, b[1] + 30, 26, '#f0dfae'); [['팥 붕어빵', '3개 2,000'], ['슈크림', '3개 2,000'], ['핫초코', '3,000']].forEach(([a, p], i) => { g.textAlign = 'left'; text(a, b[0] + 16, b[1] + 76 + i * 38, 24, '#fff'); g.textAlign = 'right'; text(p, b[0] + 240, b[1] + 76 + i * 38, 22, '#f2c572'); }); g.textAlign = 'center';
    b = board(C.cart, '#f0e6d2'); text('뜨끈한 어묵  국물은 그냥 드려요', b[0] + b[2] / 2, b[1] + 50, 38, '#8a2f22', 800, 490);
    b = board(C.price, '#f3ead6'); text('어묵 꼬치', b[0] + 128, b[1] + 52, 36, '#5a2a18', 800); text('1개 1,500원', b[0] + 128, b[1] + 104, 34, '#a33a24', 800); text('국물 무료', b[0] + 128, b[1] + 152, 26, '#5a2a18');
    // banner of the dance circle: an own drawing of three dancers made of ribbons
    b = board(C.dance, '#1f2340'); for (let i = 0; i < 9; i++) { g.strokeStyle = ['#e0607e', '#f0b25a', '#5fb7c9'][i % 3]; g.globalAlpha = .5; g.lineWidth = 7; g.beginPath(); g.moveTo(b[0], b[1] + 230 + i * 26); g.bezierCurveTo(b[0] + 110, b[1] + 130 + i * 34, b[0] + 190, b[1] + 380 + i * 8, b[0] + 320, b[1] + 220 + i * 26); g.stroke(); } g.globalAlpha = 1;
    [[80, '#f0b25a'], [160, '#f6e6e0'], [240, '#5fb7c9']].forEach(([x, c], i) => { x += b[0]; const y = b[1] + 300 + (i % 2) * -16; g.strokeStyle = g.fillStyle = c; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - 58, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + 6, y + 30); g.lineTo(x - 22, y + 86); g.moveTo(x + 6, y + 30); g.lineTo(x + 32, y + 78); g.moveTo(x, y - 26); g.lineTo(x - 36, y - 62 + i * 30); g.moveTo(x, y - 26); g.lineTo(x + 36, y - 54 + (2 - i) * 24); g.stroke(); });
    text('랜덤 플레이', b[0] + 160, b[1] + 62, 50, '#fff', 800, 300); text('댄스', b[0] + 160, b[1] + 122, 64, '#f0b25a', 900); text('매일 저녁 5시부터', b[0] + 160, b[1] + 436, 30, '#fff'); text('누구나 들어오세요', b[0] + 160, b[1] + 476, 28, '#bcd8e4');
    b = board(C.pedal, '#20352c'); text('페달을 밟으면', b[0] + 192, b[1] + 54, 42, '#fff', 800); text('트리에 불이 켜져요', b[0] + 192, b[1] + 108, 40, '#f4cf7a', 800); text('왼발 오른발 번갈아 꾹꾹', b[0] + 192, b[1] + 158, 26, '#cfe0d6');
    // the marked spot under the hands: two soles in a ring
    b = board(C.stand, '#77736c'); grain(b[0], b[1], 318, 318, 4000, .14); const cx = b[0] + 159, cy = b[1] + 159; g.strokeStyle = '#e9d8ab'; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, 140, 0, 7); g.stroke();
    g.fillStyle = '#e9d8ab'; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * 44, cy + 8); g.rotate(s * .16); g.beginPath(); g.ellipse(0, -26, 23, 38, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 38, 17, 20, 0, 0, 7); g.fill(); g.restore(); } text('여기 서 보세요', cx, cy - 98, 30, '#f7ecd0', 800); text('두 손을 겹치고 달그닥', cx, cy + 102, 22, '#f7ecd0');
    b = board(C.fish, '#c58a45'); fish(b[0] + 27, b[1] + 32, .95, '#8f5423');
    b = board(C.hands, '#6e5a3c'); text('겹친 두 손', b[0] + 160, b[1] + 74, 48, '#f0e2bd', 800); text('말춤을 추는 손목', b[0] + 160, b[1] + 132, 28, '#e0cfa4');
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  // roughness (green) and metalness (blue) for the same cells: only the bronze differs
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); if (g) { g.fillStyle = 'rgb(255,224,0)'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgb(255,108,110)'; g.fillRect(64, 0, 9, 9); }
  const orm = new THREE.CanvasTexture(c); return { map, orm };
}
export function materials(THREE) {
  const { map, orm } = makeSheet(THREE);
  // light of the plinth lamps on the bronze: black everywhere but in the bronze cell, there it grows from left to right
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillRect(0, 0, 256, 256); const f = x.createLinearGradient(131, 0, 141, 0); for (let i = 0; i <= 5; i++) { const k = (i / 5) ** 1.3; f.addColorStop(i / 5, `rgb(${236 * k | 0},${176 * k | 0},${112 * k | 0})`); } x.fillStyle = f; x.fillRect(130, 2, 12, 12);
  const e = x.createLinearGradient(0, 32, 0, 0); e.addColorStop(0, '#a58a66'); e.addColorStop(.35, '#6f6353'); e.addColorStop(1, '#544e47'); x.fillStyle = e; x.fillRect(192, 0, 32, 32); x.fillStyle = '#544e47'; x.fillRect(160, 0, 32, 32); // stone round the ring of light and on the steps
  const lit = new THREE.CanvasTexture(c); lit.colorSpace = THREE.SRGBColorSpace; lit.generateMipmaps = false; lit.minFilter = THREE.LinearFilter;
  const still = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, emissive: '#ffffff', emissiveMap: lit, emissiveIntensity: 0 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, map, side: THREE.DoubleSide });
  for (const m of [still, glow]) m.userData.keep = true; // shared by three groups, freed by coex-plaza.js
  return { still, glow, free() { map.dispose(); orm.dispose(); lit.dispose(); still.dispose(); glow.dispose(); } };
}

// ---- helpers
const mixC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), tint = (h, k) => rgb(h).map(v => min(1, v * k));
const poly = L => { const pts = new Float32Array(L.flat()), xs = L.map(p => p[0]), zs = L.map(p => p[1]); return { pts, x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs) }; };
export const wall = (x, z, w, d, yaw, top) => { const c = cos(yaw), s = sin(yaw); return { ...poly([[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => [x + (a * c + b * s) / 2, z + (-a * s + b * c) / 2])), top }; };
const part = (L, top, low) => { let a = 0; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; a += p[0] * q[1] - q[0] * p[1]; }); return { pts: a < 0 ? L.slice().reverse() : L, top, low, see: true }; };
const tetra = THREE => { const g = new THREE.BufferGeometry(), v = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].flat().map(c => c * .82); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3]); return g; };

/** Collects a group: S still parts, L lights. Lights keep a base colour; night() dims the lamps by day, pictures stay */
function group(K, id) {
  const T = K.THREE, S = shapes(T), L = shapes(T), oct = tetra(T), M = new T.Matrix4(), marks = []; let count = 0;
  const g = {
    S, L, solids: [], parts: [], marks,
    /** From here on lights belong to this kind: 'lamp' follows the dark, 'steady' always the same */
    kind(k) { marks.push([count, k]); },
    lamp(x, y, z, r, c) { L.geo(oct, c, M.makeScale(r, r, r).setPosition(x, y, z)); count += 4; },
    lq(a, b, c, d, col, uv) { L.quad(a, b, c, d, col, uv); count += 4; },
    get lights() { return count; },
  };
  return g;
}
function finish(K, G, mat, id) {
  const still = G.S.mesh(mat.still, `place-coex-plaza-${id}-levels`), glow = G.L.mesh(mat.glow, `place-coex-plaza-${id}-glow`); glow.castShadow = glow.receiveShadow = false; if (G.extra) append(K.THREE, still.geometry, G.extra);
  { const N = still.geometry.attributes.normal.array; for (let i = 0; i < N.length; i += 3) if (N[i] ** 2 + N[i + 1] ** 2 + N[i + 2] ** 2 < .2) { N[i] = i ? N[i - 3] : 0; N[i + 1] = i ? N[i - 2] : 1; N[i + 2] = i ? N[i - 1] : 0; } } // a quad that ends in a point has no direction there
  still.userData.place = glow.userData.place = 'coex-plaza'; still.matrixAutoUpdate = glow.matrixAutoUpdate = false;
  const col = glow.geometry.attributes.color, base = col.array.slice(); G.still = still; G.glow = glow;
  /** k: dark 0 to 1. from..to: vertices of lamps, boost(i) optional */
  G.night = k => { let m = 0, kind = 'lamp'; const list = G.marks; for (let i = 0, a = col.array; i < col.count; i++) { while (m < list.length && list[m][0] <= i) kind = list[m++][1]; const lamp = kind === 'lamp', f = lamp ? .16 + 1.29 * k : kind === 'wave' || kind === 'tree' ? 0 : .62 + .38 * k; const w = lamp ? .34 * (1 - k) : 0; if (f) { a[i * 3] = base[i * 3] * f + w; a[i * 3 + 1] = base[i * 3 + 1] * f + w; a[i * 3 + 2] = base[i * 3 + 2] * f + w * .94; } } col.needsUpdate = true; };
  G.base = base; G.col = col; return G;
}

/** Bare winter tree. lights: number of small lamps wound round trunk and boughs */
function tree(G, x, y, z, h, seed, lights = 0, warm = '#ffc676') {
  let q = seed * 7919 + 13; const r = () => (q = q * 16807 % 2147483647) / 2147483647, segs = [];
  const grow = (p, d, len, rad, n) => {
    const e = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]; const A = p, g = new G.T.CylinderGeometry(rad * .72, rad, len, n > 2 ? 7 : 4, 1, true); G.S.geo(g, tint(BARK, .85 + r() * .3), new G.T.Matrix4().compose(new G.T.Vector3((A[0] + e[0]) / 2, (A[1] + e[1]) / 2, (A[2] + e[2]) / 2), new G.T.Quaternion().setFromUnitVectors(new G.T.Vector3(0, 1, 0), new G.T.Vector3(...d)), new G.T.Vector3(1, 1, 1))); g.dispose();
    if (n > 1) segs.push([p, e, rad]); if (!n) return; const m = n > 3 ? 4 : n > 1 ? 3 : 2, a0 = r() * 6.3;
    for (let i = 0; i < m; i++) { const a = a0 + i / m * 2 * PI + r() * .7, o = .42 + r() * .3; let v = [d[0] + cos(a) * o, d[1] + .12, d[2] + sin(a) * o]; const l = hypot(...v); v = v.map(c => c / l); grow(e, v, len * (.62 + r() * .16), rad * .62, n - 1); }
  };
  grow([x, y, z], [0, 1, 0], h * .34, h * .021, 4);
  for (let i = 0; i < lights; i++) { const s = segs[i % segs.length], t = (floor(i / segs.length) + r()) / max(1, lights / segs.length), a = i * 2.4; G.lamp(s[0][0] + (s[1][0] - s[0][0]) * t + cos(a) * (s[2] + .02), s[0][1] + (s[1][1] - s[0][1]) * t, s[0][2] + (s[1][2] - s[0][2]) * t + sin(a) * (s[2] + .02), .026, warm); }
}
/** Raised planter with a stone rim, soil, low evergreen balls and a tree */
function planter(G, x, y, z, w, d, yaw, seed, lights) {
  const S = G.S; S.move(x, y, z, yaw); const h = .46, t = .16;
  for (const s of [-1, 1]) { S.box(0, -.5, s * (d / 2 - t / 2), w, h + .5, t, STONE).box(s * (w / 2 - t / 2), -.5, 0, t, h + .5, d - 2 * t, STONE); S.box(0, h, s * (d / 2 - t / 2 - .02), w + .05, .05, t + .08, STONE2).box(s * (w / 2 - t / 2 - .02), h, 0, t + .08, .05, d - 2 * t, STONE2); }
  S.box(0, h - .12, 0, w - 2 * t, .04, d - 2 * t, '#4a3d31'); let q = seed; const r = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647;
  for (let i = 0; i < round(w * 2.2); i++) { const a = -w / 2 + .35 + r() * (w - .7), b = (r() < .5 ? -1 : 1) * (d / 2 - .36); if (abs(a) > .35) S.ball(a, h + .06, b, .17 + r() * .1, tint(['#4d5a3c', '#5c6443', '#6a5b43'][i % 3], .8 + r() * .4), 7, .85); }
  S.at(); G.solids.push(wall(x, z, w, d, yaw, y + h)); tree(G, x, y + h - .1, z, 5.2 + (seed % 5) * .3, seed, lights);
}
/** Steps cut into a bank. cols: [x, z, dx, dz] feet of the lines that run uphill. Each row is one height all along, its edge follows the contour */
function terraces(G, ground, cols, { rise = .45, rows = 5, reach = 18, tread = .85, wood = k => k % 2 === 1 }) {
  const S = G.S, y0 = min(...cols.map(c => ground(c[0], c[1]))), at = [];
  for (let k = 0; k <= rows; k++) at.push(cols.map(([x, z, dx, dz], j) => { if (ground(x, z) >= y0 + rise * (k + 1) - .02) return 0; let s = k && at[k - 1][j] ? at[k - 1][j] + tread : k && ground(x, z) < y0 + rise * k - .1 ? tread : 0; const lim = c => c >= reach || ground(x + dx * c, z + dz * c) >= y0 + rise * k - .03; while (!lim(s)) s += .1; return min(s, reach + k * tread); }));
  const P = (j, s, y) => { const c = cols[j]; return [c[0] + c[2] * s, y, c[1] + c[3] * s]; }, seats = [];
  for (let k = 0; k < rows; k++) { const y = y0 + rise * (k + 1); for (let j = 0; j + 1 < cols.length; j++) {
    const a = at[k][j], b = at[k][j + 1], c = at[k + 1][j + 1], d = at[k + 1][j], A = P(j, a, y), B = P(j + 1, b, y), Q = P(j + 1, c + .02, y), R = P(j, d + .02, y); if (a >= reach && b >= reach || c - b < .06 && d - a < .06) continue;
    const flip = (B[0] - A[0]) * (R[2] - A[2]) - (B[2] - A[2]) * (R[0] - A[0]) > 0, F = (p, q, r, s, col, uv) => flip ? S.quad(q, p, s, r, col, uv) : S.quad(p, q, r, s, col, uv), sh = .92 + ((j * 7 + k * 3) % 5) * .035;
    F(A, B, Q, R, tint(STONE, sh), C.lit); const n = .035, low = y - rise - .25;
    F([A[0], low, A[2]], [B[0], low, B[2]], [B[0], y - .06, B[2]], [A[0], y - .06, A[2]], tint(DARK, sh), C.granite); const E = (q, o) => { const cc = cols[q]; return [-cc[2] * o, -cc[3] * o]; }, ea = E(j, n), eb = E(j + 1, n), A2 = [A[0] + ea[0], y, A[2] + ea[1]], B2 = [B[0] + eb[0], y, B[2] + eb[1]], dn = p => [p[0], y - .07, p[2]];
    F(A2, B2, B, A, tint(STONE, sh * 1.06), C.granite); F(dn(A2), dn(B2), B2, A2, tint(STONE, sh), C.granite);
    G.parts.push(part([[A[0], A[2]], [B[0], B[2]], [Q[0], Q[2]], [R[0], R[2]]], y, y - 3));
    if (wood(k, j) && min(d - a, c - b) > .55) { const w = .46, u = P(j, a + .05, y + .045), v = P(j + 1, b + .05, y + .045), u2 = P(j, a + .05 + w, y + .045), v2 = P(j + 1, b + .05 + w, y + .045), i = .05, l = (p, q, t) => p.map((e, m) => e + (q[m] - e) * t); const a1 = l(u, v, i), b1 = l(u, v, 1 - i), a2 = l(u2, v2, i), b2 = l(u2, v2, 1 - i), D = p => [p[0], y, p[2]]; F(a1, b1, b2, a2, WOOD, C.slat); F(D(a1), D(b1), b1, a1, tint(WOOD, .7)); F(D(b2), D(a2), a2, b2, tint(WOOD, .7)); F(D(a2), D(a1), a1, a2, tint(WOOD, .7)); F(D(b1), D(b2), b2, b1, tint(WOOD, .7)); }
    const m = [(A[0] + B[0]) / 2, (A[2] + B[2]) / 2], dir = [cols[j][2] + cols[j + 1][2], cols[j][3] + cols[j + 1][3]], dl = hypot(...dir), feet = max(k ? y - rise : -1e9, ground(m[0] - dir[0] / dl * .3, m[1] - dir[1] / dl * .3)); if (y - feet > .3 && y - feet < .52) seats.push({ x: m[0] + dir[0] / dl * .16, z: m[1] + dir[1] / dl * .16, y: feet, h: y - feet + (wood(k, j) ? .045 : 0), yaw: atan2(-dir[0], -dir[1]), row: k, col: j });
  } for (const [j, s] of [[0, 1], [cols.length - 1, -1]]) { const a = P(j, at[k][j], y), b = P(j, at[k + 1][j], y), o = p => [p[0], y - rise - .6, p[2]]; for (const w of [[o(a), o(b), b, a], [o(b), o(a), a, b]]) S.quad(...w, tint(DARK, .95), C.granite); } }
  return seats;
}
/** Ring sector as quads, seen from above, y(a, r) */
function sector(S, cx, cz, r0, r1, a0, a1, n, y, col, uv) { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, p = (r, t) => [cx + cos(t) * r, y, cz + sin(t) * r]; const c = typeof col === 'function' ? col(i) : col; if (r0 < .01) S.quad(p(r1, b), p(r1, a), [cx, y, cz], [cx, y, cz], c, uv); else S.quad(p(r1, b), p(r1, a), p(r0, a), p(r0, b), c, uv); } }
function heater(G, x, y, z) { const S = G.S; S.at(); S.tube(x, y, z, .24, .22, .5, STEEL, 12).tube(x, y + .5, z, .035, .035, 1.35, '#8c9094', 8).tube(x, y + 1.85, z, .11, .14, .28, '#3b3d40', 12).tube(x, y + 2.13, z, .43, .1, .13, '#a9adb0', 18); G.kind('steady'); G.lamp(x, y + 1.99, z, .155, [1, .36, .10]); G.solids.push(wall(x, z, .44, .44, 0, y + 1.9)); }

// ---- the square before the Artium
export const SQ = { x: 7430.5, z: 6313.5, r: 5.4 };
export function square(K, mat) {
  const G = group(K, 'square'), S = G.S, g = K.ground, T = G.T = K.THREE, { x: X, z: Z, r: R0 } = SQ, N = 48; G.id = 'square';
  // dance floor: a round granite stage, level over the hollow of the slope, with three rings of steps
  let top = -1e9; for (let i = 0; i < 24; i++) for (const r of [2, 4, R0]) top = max(top, g(X + cos(i * PI / 12) * r, Z + sin(i * PI / 12) * r)); top += .03; G.top = top;
  const rings = [[0, 1.1, '#6f6f70'], [1.1, 2.5, '#acaba8'], [2.5, 2.75, '#55565a'], [2.75, 4.1, '#9b9a98'], [4.1, 4.95, '#b3b2ae'], [5.1, R0, '#8a8987']];
  for (const [a, b, c] of rings) sector(S, X, Z, a, b, 0, 2 * PI, a < .1 ? 24 : N, top, i => tint(c, .93 + (i * 5 % 7) * .022), b === 4.95 ? C.rim : C.lit);
  G.kind('lamp'); for (let i = 0; i < N; i++) { const p = (r, t) => [X + cos(t) * r, top + .002, Z + sin(t) * r], a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI; G.lq(p(5.1, b), p(5.1, a), p(4.95, a), p(4.95, b), i % 4 ? [.95, .72, .42] : [.55, .8, .95]); }
  for (let k = 0; k < 5; k++) { const y = top - k * .17, r = R0 + k * .38; if (k) sector(S, X, Z, r - .38, r, 0, 2 * PI, N, y, i => tint(STONE, .9 + (i * 3 % 5) * .03), C.lit); for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, p = (t, h) => [X + cos(t) * r, h, Z + sin(t) * r]; S.quad(p(b, y - (k === 4 ? 1.2 : .17)), p(a, y - (k === 4 ? 1.2 : .17)), p(a, y), p(b, y), tint(DARK, 1.05), C.granite); } const L = []; for (let i = 0; i < 20; i++) L.push([X + cos(i * PI / 10) * r, Z + sin(i * PI / 10) * r]); G.parts.push(part(L, y, y - 3)); }
  // seating steps up the slope, facing the floor and the road
  const cols = []; for (let i = 0; i <= 8; i++) { const a = PI - .13 - i * .14; cols.push([X + cos(a) * 7.6, Z + sin(a) * 7.6, cos(a), sin(a)]); } G.seats = terraces(G, g, cols, { rows: 9, reach: 12.5, tread: 1.0 });
  // long timber bench on the road side: one looks over the floor up to the screen
  for (const p of G.parts) G.solids.push({ ...poly(p.pts), top: p.top }); G.bench = []; const rb = 8.75; for (let i = 0; i < 9; i++) { const a = -.78 + i * .13, b = a + .122, m = (a + b) / 2, x = X + cos(m) * rb, z = Z + sin(m) * rb, y = max(g(x, z), g(X + cos(a) * rb, Z + sin(a) * rb), g(X + cos(b) * rb, Z + sin(b) * rb)); S.move(x, y, z, atan2(-cos(m), -sin(m))); S.box(0, .37, 0, 1.08, .07, .5, WOOD); S.quad([-.54, .443, .25], [.54, .443, .25], [.54, .443, -.25], [-.54, .443, -.25], '#a78563', C.slat); for (const s of [-.4, .4]) S.box(s, -.4, 0, .1, .77, .4, STEEL); S.at(); G.parts.push(part([[-.54, -.25], [.54, -.25], [.54, .25], [-.54, .25]].map(([u, v]) => { const w = atan2(-cos(m), -sin(m)); return [x + u * cos(w) + v * sin(w), z - u * sin(w) + v * cos(w)]; }), y + .44, y - 1)); G.bench.push({ x: x + cos(m) * .02, z: z + sin(m) * .02, y: g(x - cos(m) * .5, z - sin(m) * .5), h: .44, yaw: atan2(-cos(m), -sin(m)) }); }
  // loudspeakers on tripods and the banner
  for (const a of [2.62, -2.55]) { const x = X + cos(a) * 6.9, z = Z + sin(a) * 6.9, y = g(x, z, top); S.move(x, y, z, atan2(-cos(a), -sin(a))); S.tube(0, .3, 0, .03, .03, 1.2, '#2c2d30', 8); for (const b of [0, 2.1, 4.2]) S.bar([0, .55, 0], [sin(b) * .5, 0, cos(b) * .5], .02, '#2c2d30', 5); S.box(0, 1.45, 0, .42, .68, .38, '#232427'); const c = new T.CylinderGeometry(.15, .12, .03, 16); S.geo(c, '#4a4c50', new T.Matrix4().makeRotationX(PI / 2).setPosition(0, 1.66, .195)); S.geo(c, '#4a4c50', new T.Matrix4().makeRotationX(PI / 2).scale(new T.Vector3(.5, 1, .5)).setPosition(0, 1.95, .195)); c.dispose(); S.at(); G.solids.push(wall(x, z, .5, .5, 0, y + 2.1)); }
  { const a = .98, x = X + cos(a) * 8.6, z = Z + sin(a) * 8.6, y = g(x, z), w = 1.95; S.move(x, y, z, w); S.box(0, .02, 0, .9, .05, .5, STEEL); for (const s of [-.47, .47]) S.bar([s, .05, 0], [s, 2.05, 0], .02, STEEL); S.bar([-.47, 2.05, 0], [.47, 2.05, 0], .02, STEEL); S.face(0, .42, .012, .92, 1.6, 0, C.dance).face(0, .42, -.012, .92, 1.6, PI, C.dance); S.at(); G.solids.push(wall(x, z, 1, .3, w, y + 2)); }
  // hoops of light over the way from the station exit
  G.hoops = []; for (let i = 0; i < 7; i++) {
    const x = 7445.2 - i * .95, z = 6354.5 - i * 3.35, y = g(x, z), yaw = atan2(-.27, -.96), r = 1.95 + .22 * sin(i * 1.3), roll = (i % 2 ? 1 : -1) * .10, cy = r * .80, n = 26, a0 = -.93, a1 = PI + .93, pt = (t, q, o) => { const u = cos(t) * q, v = sin(t) * q; return [u * cos(roll) - v * sin(roll), cy + u * sin(roll) + v * cos(roll), o]; };
    S.move(x, y, z, yaw); for (let k = 0; k < n; k++) { const t = a0 + (a1 - a0) * k / n, u = a0 + (a1 - a0) * (k + 1) / n; for (const [q0, z0, q1, z1] of [[r + .07, .08, r + .07, -.08], [r + .07, -.08, r - .02, -.08], [r - .02, .08, r + .07, .08]]) S.quad(pt(t, q0, z0), pt(t, q1, z1), pt(u, q1, z1), pt(u, q0, z0), '#6a6d70'); }
    for (const s of [-1, 1]) { const e = pt(s > 0 ? a0 : a1, r, 0); S.box(e[0], -.3, 0, .5, .36, .5, STONE2); G.solids.push(wall(x + e[0] * cos(yaw), z - e[0] * sin(yaw), .5, .5, yaw, y + 1.4)); }
    S.at(); G.L.move(x, y, z, yaw); G.kind('lamp'); const c = mixC([1, .70, .36], [.62, .80, 1], i / 6); for (let k = 0; k < n; k++) { const t = a0 + (a1 - a0) * k / n, u = a0 + (a1 - a0) * (k + 1) / n; G.lq(pt(t, r - .022, .06), pt(u, r - .022, .06), pt(u, r - .022, -.06), pt(t, r - .022, -.06), c); } G.L.at(); G.hoops.push({ x, y, z });
  }
  // planters with wound trees, kept off the way between the exit and the floor
  [[7449.6, 6343.5, 3, 1.3, 1.19, 3, 90], [7431.6, 6334.5, 2.6, 1.3, 1.19, 5, 90], [7434.2, 6344.6, 2.6, 1.3, 1.19, 8, 80], [7404.5, 6318.6, 3, 1.3, 1.19, 11, 80], [7398.5, 6305.0, 2.6, 1.3, 1.19, 14, 70]].forEach(([x, z, w, d, yaw, seed, n]) => { let lo = 1e9, hi = -1e9; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h = g(x + (u * w * cos(yaw) + v * d * sin(yaw)) / 2, z + (-u * w * sin(yaw) + v * d * cos(yaw)) / 2); lo = min(lo, h); hi = max(hi, h); } if (hi - lo < 1.2 && !K.coll()?.kindAt?.(x, z, true)) { G.kind('lamp'); planter(G, x, hi - .12, z, w, d, yaw, seed, K.low ? n >> 1 : n); } });
  heater(G, 7429.4, g(7429.4, 6300.2) + (0), 6300.2); G.heater = { x: 7429.4, z: 6300.2 };
  // everything after this belongs to the sellers and is only drawn while they are here
  waveParts(G, K); G.dayTris = S.triangles; G.dayLights = G.L.triangles; G.shopSolids = [];
  { const x = 7421.4, z = 6288.2, yaw = atan2(.928, -.373), ys = [[-2, -.9], [2, -.9], [2, .9], [-2, .9]].map(([u, v]) => g(x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw))), y = max(...ys) - .06; truck(G, x, y, z, yaw); G.truck = { x: x + sin(yaw) * 1.75, z: z + cos(yaw) * 1.75, sx: x + sin(yaw) * .15, sz: z + cos(yaw) * .15, y, yaw, cx: x + sin(yaw) * 1.05, cz: z + cos(yaw) * 1.05 }; G.shopSolids.push(wall(x, z, 4.5, 1.9, yaw, y + 2.7)); }
  { const x = 7432.0, z = 6301.6, yaw = atan2(.373, .928), y = max(g(x - .8, z), g(x + .8, z), g(x, z - .8), g(x, z + .8)); cart(G, x, y, z, yaw); G.cart = { x: x + sin(yaw) * 1.05, z: z + cos(yaw) * 1.05, sx: x - sin(yaw) * .95, sz: z - cos(yaw) * .95, y, yaw, px: x + sin(yaw) * .12, pz: z + cos(yaw) * .12, py: y + 1.12 }; G.shopSolids.push(wall(x, z, 2, .95, yaw, y + 2.4)); }
  return finish(K, G, mat, 'square');
}
function truck(G, x, y, z, yaw) {
  const S = G.S, T = G.T, RED = '#8a3a30', CREAM = '#d9cdb4'; S.move(x, y, z, yaw);
  const c = new T.CylinderGeometry(.33, .33, .22, 18), c2 = new T.CylinderGeometry(.17, .17, .24, 12); for (const a of [-1.35, 1.45]) for (const s of [-.78, .78]) { const m = new T.Matrix4().makeRotationX(PI / 2).setPosition(a, .33, s); S.geo(c, '#1d1d1f', m); S.geo(c2, '#9a9da0', m); } c.dispose(); c2.dispose();
  S.box(-.45, .3, 0, 3.5, .1, 1.7, '#2b2c2e').box(-.45, .4, 0, 3.5, .62, 1.84, RED).box(-.45, 1.02, -.9, 3.5, 1.2, .05, CREAM); for (const a of [-2.17, 1.27]) S.box(a, 1.02, 0, .06, 1.2, 1.84, CREAM);
  S.box(-.45, 2.22, 0, 3.6, .09, 1.92, '#b9ae98').box(-.45, 2.31, 0, 3.4, .05, 1.7, CREAM).box(-.45, .98, .98, 3.4, .05, .38, '#8d9194').box(-.45, 1.03, .9, 3.5, .08, .04, RED);
  for (const a of [-2.12, 1.22]) S.box(a, 1.02, .9, .12, 1.2, .05, CREAM); S.box(-.45, 2.08, .9, 3.5, .16, .05, CREAM);
  S.quad([-2.15, 2.2, .93], [1.25, 2.2, .93], [1.25, 2.52, 1.95], [-2.15, 2.52, 1.95], tint(RED, .75)); S.quad([1.25, 2.23, .93], [-2.15, 2.23, .93], [-2.15, 2.55, 1.95], [1.25, 2.55, 1.95], RED); for (const a of [-2.05, 1.15]) S.bar([a, 1.9, .93], [a, 2.5, 1.88], .014, '#9a9da0', 5);
  // cab: low nose, raked windscreen, side windows, lamps
  S.box(1.78, .34, 0, .92, .72, 1.74, RED).box(1.6, 1.98, 0, .62, .1, 1.66, RED); S.quad([2.24, 1.06, .87], [2.24, 1.06, -.87], [1.9, 2.0, -.80], [1.9, 2.0, .80], '#27323a'); for (const s of [1, -1]) { const q = [[1.3, 1.06, s * .87], [2.24, 1.06, s * .87], [1.9, 2.0, s * .82], [1.3, 2.0, s * .82]]; S.quad(...(s > 0 ? q : q.reverse()), '#2c363d'); S.box(1.34, 1.06, s * .86, .08, .94, .04, RED); S.box(2.255, .62, s * .62, .03, .16, .28, '#d8d6cc'); S.box(1.95, 1.2, s * .97, .06, .2, .14, '#222'); } S.box(2.27, .36, 0, .06, .14, 1.7, '#3a3b3d');
  // inside: steel wall, griddle with moulds, fish keeping warm on the rack, cups
  S.box(-.45, 1.0, -.55, 3.3, .04, .6, '#7f8386').box(-.9, 1.03, .45, 1.3, .1, .55, '#2f2f31'); for (let i = 0; i < 6; i++) S.box(-1.42 + i * .21, 1.13, .45, .17, .035, .42, '#48484a'); S.box(.45, 1.03, .62, .8, .03, .36, '#a8abad');
  for (let i = 0; i < 12; i++) { const a = .14 + (i % 6) * .125, b = .53 + floor(i / 6) * .17; S.ball(a, 1.085, b, .055, tint('#b87a3a', .85 + (i * 7 % 5) * .08), 7, .6); S.box(a, 1.07, b + .06, .035, .03, .06, '#a86a30'); } for (let i = 0; i < 4; i++) S.tube(.98 + (i % 2) * .1, 1.05, .55 + (i >> 1) * .12, .035, .045, .3, '#e3ddd0', 8);
  S.at(); const L = G.L; L.move(x, y, z, yaw); G.kind('steady');
  const f = (a, b, w, h, d, uv) => G.lq([a - w / 2, b, d], [a + w / 2, b, d], [a + w / 2, b + h, d], [a - w / 2, b + h, d], [1, 1, 1], uv); f(-.45, .44, 2.2, .55, .925, C.truck); f(-1.98 + .55, 1.38, .72, .54, -.86, C.menu);
  G.kind('lamp'); for (let i = 0; i < 13; i++) G.lamp(-2.1 + i * .275, 2.44 - .05 * sin(i * PI / 3) ** 2, 1.93, .035, [1, .74, .40]); for (const a of [-1.3, .4]) G.lq([a - .3, 2.2, -.1], [a + .3, 2.2, -.1], [a + .3, 2.2, .1], [a - .3, 2.2, .1], [1, .88, .68]);
  G.lq([-2.1, 1.05, -.87], [1.2, 1.05, -.87], [1.2, 2.2, -.87], [-2.1, 2.2, -.87], [.50, .40, .28]); L.at();
}
function cart(G, x, y, z, yaw) {
  const S = G.S, T = G.T; S.move(x, y, z, yaw); S.box(0, .28, 0, 1.9, .62, .82, '#8c7a62').box(0, .9, 0, 2.0, .05, .92, '#94989b'); for (const a of [-.7, .7]) { const c = new T.CylinderGeometry(.24, .24, .06, 16); for (const s of [-.36, .36]) S.geo(c, '#26272a', new T.Matrix4().makeRotationX(PI / 2).setPosition(a, .24, s)); c.dispose(); }
  for (const a of [-.94, .94]) for (const s of [-.42, .42]) S.bar([a, .9, s], [a, 2.12, s], .018, STEEL, 6);
  for (let i = 0; i < 8; i++) { const a = -1.08 + i * .27, c = i % 2 ? '#c9bfae' : '#a4503c'; for (const s of [1, -1]) { const q = [[a, 2.12, s * .78], [a + .27, 2.12, s * .78], [a + .27, 2.42, 0], [a, 2.42, 0]], r = [[a, 1.96, s * .8], [a + .27, 1.96, s * .8], [a + .27, 2.12, s * .78], [a, 2.12, s * .78]]; for (const w of [q, r]) { S.quad(...w, c); S.quad(...w.slice().reverse(), tint(c, .7)); } } }
  // two steel wells with broth, skewers leaning on the divider, ladle, sauce jar, cups
  for (const a of [-.45, .32]) { for (const s of [-1, 1]) S.box(a, .95, .1 + s * .24, .66, .17, .02, '#b3b7ba').box(a + s * .33, .95, .1, .02, .17, .5, '#b3b7ba'); S.box(a, 1.02, .1, .64, .02, .46, '#b99a62'); for (let i = 0; i < 8; i++) { const u = a - .26 + i * .075; S.bar([u, 1.02, .0 + (i % 3) * .05], [u + .02, 1.27, .28 + (i % 2) * .03], .006, '#cdb48a', 4); S.box(u, 1.0, .06 + (i % 3) * .05, .045, .06, .13, tint('#c79d63', .9 + (i % 3) * .08)); } }
  S.tube(.82, .95, .2, .06, .06, .15, '#6a2b1e', 10); for (let i = 0; i < 3; i++) S.tube(.78 + i * .08, .95, -.2, .034, .042, .22 + i * .05, '#e8e2d4', 8);
  S.at(); G.L.move(x, y, z, yaw); G.kind('steady'); G.lq([-.92, .42, .415], [.92, .42, .415], [.92, .76, .415], [-.92, .76, .415], [1, 1, 1], C.cart); G.lq([-.9, 1.45, -.41], [-.35, 1.45, -.41], [-.35, 1.86, -.41], [-.9, 1.86, -.41], [1, 1, 1], C.price); G.kind('lamp'); for (let i = 0; i < 9; i++) G.lamp(-1 + i * .25, 1.93, .81, .032, [1, .74, .40]); G.lamp(0, 2.05, .1, .07, [1, .86, .62]); G.L.at();
}
// ---- the show on the corner screen of the Artium: five swells of light before the glass. Local metres of the building model (scripts/blender/station_artium.py led())
const COLS = 64, SEG = [22.72, 5.341, 56.95], LEN = SEG[0] + SEG[1] + SEG[2], Y0 = 11.3, Y1 = 33.76;
function along(u) { const s = u * LEN; if (s < SEG[0]) return [12.76 + s, 31.6, 0, 1]; if (s < SEG[0] + SEG[1]) { const a = (s - SEG[0]) / 3.4; return [35.48 + 3.4 * sin(a), 28.2 + 3.4 * cos(a), sin(a), cos(a)]; } return [38.88, 28.2 - (s - SEG[0] - SEG[1]), 1, 0]; }
const LAYERS = [{ h: .70, a: 1.2, k: 5.2, v: .35, out: .2, c0: [.004, .018, .05], c1: [.020, .085, .16] }, { h: .56, a: 1.6, k: 7.1, v: -.5, out: .5, c0: [.004, .025, .06], c1: [.022, .15, .24] }, { h: .42, a: 2.1, k: 6.0, v: .7, out: .95, c0: [.004, .03, .07], c1: [.035, .24, .32] }, { h: .27, a: 2.5, k: 8.3, v: -.9, out: 1.45, c0: [.004, .025, .06], c1: [.075, .36, .42] }];
function waveParts(G, K) {
  G.kind('wave'); G.waveAt = G.lights; const c = [0, 0, 0], q = () => G.lq(c, c, c, c, [0, 0, 0]);
  for (let i = 0; i < COLS * 2; i++) q(); for (const _ of LAYERS) for (let i = 0; i < COLS * 3; i++) q(); for (let i = 0; i < 9; i++) q(); // back, swells with foam, boats
  G.waveEnd = G.lights;
}
/** Draws the show at time t (s) with strength 0 to 1. m: matrix of the building. Writes only its own vertices */
export function waveShow(G, m, t, force, light) {
  const P = G.glow.geometry.attributes.position, A = P.array, Q = G.col.array, e = m.elements; let i = G.waveAt * 3; const top = Y1 - .1;
  if (!G.edge) { G.edge = new Float32Array((COLS + 1) * 4); for (let j = 0; j <= COLS; j++) G.edge.set(along(j / COLS), j * 4); G.crest = new Float32Array((COLS + 1) * 2); }
  const E = G.edge, H = G.crest, put = (u, y, out, r, g, b) => { const j = min(COLS - 1, floor(u)), w = u - j, o = j * 4, x = E[o] + (E[o + 4] - E[o]) * w + (E[o + 2] + (E[o + 6] - E[o + 2]) * w) * out, z = E[o + 1] + (E[o + 5] - E[o + 1]) * w + (E[o + 3] + (E[o + 7] - E[o + 3]) * w) * out; A[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; A[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; A[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; Q[i] = r * light; Q[i + 1] = g * light; Q[i + 2] = b * light; i += 3; };
  // night sky behind the water: dark above, a cold band of dawn on the horizon
  const dawn = .5 + .5 * sin(t * .11);
  for (let r = 0; r < 2; r++) for (let j = 0; j < COLS; j++) { const y0 = r ? 21 : Y0, y1 = r ? top : 21, a = .10 + .30 * dawn, lo = r ? [a * .9, a * .75, .30] : [.02, .07, .16], hi = r ? [.012, .02, .07] : [a * .9, a * .75, .30]; put(j, y0, .16, ...lo); put(j + 1, y0, .16, ...lo); put(j + 1, y1, .16, ...hi); put(j, y1, .16, ...hi); }
  const surge = max(0, sin(t * .42)) ** 3 * force;
  for (let n = 0; n < LAYERS.length; n++) {
    const L = LAYERS[n], last = n === 3; for (let j = 0; j <= COLS; j++) { const u = j / COLS, s = sin(u * L.k * 2 * PI + t * L.v * 2) * .6 + sin(u * L.k * 3.7 + t * L.v * 1.3 + n) * .4, swell = max(0, cos((u - ((t * .055 + n * .03) % 1.3 - .15)) * 9)) ** 6; H[j * 2] = min(top - .3, Y0 + (top - Y0) * L.h * (.62 + .38 * force) + s * L.a * (.35 + .65 * force) + swell * (2.2 + n) * force + surge * (1.4 + n * 1.2)); H[j * 2 + 1] = (L.out + swell * 1.6 * force + surge * .7 * (n / 3)) * min(1, j / 4, (COLS - j) / 4) + .22 + n * .05; }
    for (let j = 0; j < COLS; j++) { // deep water, then the thin lit part under the crest, brighter on slopes that face the moon
      const a = H[j * 2], b = H[j * 2 + 2], oa = H[j * 2 + 1], ob = H[j * 2 + 3], o = .20 + n * .05, d = 1.7 + n * .5, f = max(.5, min(1.7, 1 + (b - a) * .42)), r = L.c1[0] * f, gg = L.c1[1] * f, bb = L.c1[2] * f, m = .30, ya = max(Y0, a - d), yb = max(Y0, b - d);
      put(j, Y0, o, ...L.c0); put(j + 1, Y0, o, ...L.c0); put(j + 1, yb, o + (ob - o) * .55, r * m, gg * m, bb * m); put(j, ya, o + (oa - o) * .55, r * m, gg * m, bb * m);
      put(j, ya, o + (oa - o) * .55, r * m, gg * m, bb * m); put(j + 1, yb, o + (ob - o) * .55, r * m, gg * m, bb * m); put(j + 1, b, ob, r, gg, bb); put(j, a, oa, r, gg, bb);
    }
    for (let j = 0; j < COLS; j++) { const a = H[j * 2], b = H[j * 2 + 2], oa = H[j * 2 + 1] + .05, ob = H[j * 2 + 3] + .05, w = q => (.05 + .05 * n) * (1 + 2.2 * max(0, sin(q * 1.3 + t * 1.9) * sin(q * .37 - t * .6))), k = last ? .80 : .10 + n * .13, wa = w(j), wb = w(j + 1); put(j, a - wa, oa, k * .5, k * .8, k * .85); put(j + 1, b - wb, ob, k * .5, k * .8, k * .85); put(j + 1, min(top, b + wb * .5), ob + .08, k, k, k); put(j, min(top, a + wa * .5), oa + .08, k, k, k); }
    if (n === 2) { G.boats ||= []; for (let k = 0; k < 3; k++) { const u = ((t * .017 + k * .37) % 1.1) * COLS, on = u < COLS - 5 && u > 2 ? 1 : 0, c = max(1, min(COLS - 5, u)), j = floor(c), w = c - j; G.boats[k] = [c, H[j * 2] * (1 - w) + H[j * 2 + 2] * w - .25, H[j * 2 + 1] + .5, on, max(-.35, min(.35, (H[j * 2 + 4] - H[j * 2]) / 5))]; } } // paper boats between the third and the front swell
  }
  for (let k = 0; k < 3; k++) { const [c, y, o, on, tilt] = G.boats[k], q = (x, h, b, d = 0) => put(c + x * on, y + on * (h + x * tilt * 1.33), o + d, b, b * .90, b * .74);
    q(-1.25, .95, .85); q(-.75, 0, .7); q(0, 0, .7); q(0, .72, .95); q(0, .72, .62); q(0, 0, .45); q(.75, 0, .45); q(1.25, .95, .62); q(-.62, .72, .95, -.06); q(.0, .5, .9, -.06); q(.62, .72, .55, -.06); q(0, 1.95, .95, -.06); }
  P.needsUpdate = G.col.needsUpdate = true;
}
export function waveOff(G) { const A = G.glow.geometry.attributes.position; A.array.fill(0, G.waveAt * 3, G.waveEnd * 3); A.needsUpdate = true; }

// ---- the hands
export const HD = { x: 7299.6, z: 6014.4 };
const V = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
function handField() {
  // one forearm out of the ground, wrist at the top, fist hanging over beyond the crossing. x to the side, y up, z to the viewer
  const W = [.35, 4.28, .62], n = [.50, .866, 0], a = [.866, -.50, 0], b = [0, 0, 1], M = 1.2, at = (p, q, r) => V(V(V(W, a, p * M), n, q * M), b, r * M), caps = [];
  const cap = (A, B, r0, r1, k) => { const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; caps.push({ A, d, l: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-6, r0, r1, k }); };
  const hand = (A, B, r0, r1, k) => cap(A, B, r0 * M, r1 * M, k), foot = [-3.35, -.35, .50]; cap(foot, W, .92, .60, .1); hand(at(-.1, 0, 0), at(.55, .06, 0), .60, .60, .35);           // forearm, heel of the hand
  for (const s of [-1, 1]) hand(at(.55, .02, s * .34), at(1.45, .08, s * .42), .44, .42, .30);                              // back of the hand
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .415, l = [.92, 1, .96, .82][i], k = at(1.62 + .05 * l, .12, z), p = at(1.80, -.66 * l, z), m = at(1.18, -.98 * l, z * .97), t = at(1.02, -.62 * l, z * .95); hand(at(1.05, .10, z * .9), k, .22, .245, .10); hand(k, p, .245, .225, .035); hand(p, m, .225, .205, .035); hand(m, t, .20, .18, .035); }
  hand(at(.35, -.15, .55), at(1.0, -.50, .92), .33, .27, .20); hand(at(1.0, -.50, .92), at(1.62, -.88, .80), .26, .235, .05); hand(at(1.62, -.88, .80), at(1.92, -1.02, .38), .23, .19, .05);          // thumb over the fingers
  const axis = [W[0] - foot[0], W[1] - foot[1], W[2] - foot[2]], AL = hypot(...axis), ax = axis.map(v => v / AL);
  return (x, y, z) => {
    let d = 9; for (const c of caps) { const px = x - c.A[0], py = y - c.A[1], pz = z - c.A[2], t = max(0, min(1, (px * c.d[0] + py * c.d[1] + pz * c.d[2]) / c.l)), q = hypot(px - c.d[0] * t, py - c.d[1] * t, pz - c.d[2] * t) - c.r0 - (c.r1 - c.r0) * t, h = max(0, c.k - abs(d - q)) / c.k; d = min(d, q) - h * h * c.k * .25; }
    // sleeve with soft folds, a cuff edge and the shirt below it
    const px = x - foot[0], py = y - foot[1], pz = z - foot[2], s = px * ax[0] + py * ax[1] + pz * ax[2], r = hypot(px - ax[0] * s, py - ax[1] * s, pz - ax[2] * s), round = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return max(a, b) + h * h * k * .25; }, fold = .05 * sin(s * 4.3 + pz * 2.1 + px * .8) * min(1, (4.0 - s) * 1.2), sl = round(r - (1.24 - .052 * s + fold), s - 3.95, .22), sh = round(r - (1.06 - .05 * s), s - 4.38, .16);
    return min(d, sl, sh);
  };
}
/** Smooth mesh of a field by surface nets, a few slices at a time so that no frame waits */
async function nets(f, lo, hi, c, K) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / c) + 1), F = new Float32Array(n[0] * n[1] * n[2]), I = (i, j, k) => i + n[0] * (j + n[1] * k); let t = performance.now();
  const rest = async () => { if (performance.now() - t > 5) { await new Promise(r => setTimeout(r)); t = performance.now(); } return K.closed; };
  for (let k = 0; k < n[2]; k++) { for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[I(i, j, k)] = f(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c); if (await rest()) return null; }
  const id = new Int32Array(F.length).fill(-1), P = [], X = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let m = 0, sx = 0, sy = 0, sz = 0; for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, A = [0, 0, 0]; A[(ax + 1) % 3] = u; A[(ax + 2) % 3] = v; const B = A.slice(); B[ax] = 1; const p = F[I(i + A[0], j + A[1], k + A[2])], q = F[I(i + B[0], j + B[1], k + B[2])]; if (p < 0 === q < 0) continue; const w = p / (p - q); m++; sx += A[0] + (B[0] - A[0]) * w; sy += A[1] + (B[1] - A[1]) * w; sz += A[2] + (B[2] - A[2]) * w; } if (m) { id[I(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / m) * c, lo[1] + (j + sy / m) * c, lo[2] + (k + sz / m) * c); } }
  if (await rest()) return null;
  const st = [1, n[0], n[0] * n[1]]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const o = I(i, j, k); for (let ax = 0; ax < 3; ax++) { const p = F[o] < 0, q = F[o + st[ax]] < 0; if (p === q) continue; const u = st[(ax + 1) % 3], v = st[(ax + 2) % 3], a = id[o], b = id[o - u], d = id[o - u - v], e = id[o - v]; if (min(a, b, d, e) < 0) continue; if (p) X.push(a, b, d, a, d, e); else X.push(a, d, b, a, e, d); } }
  const N = new Float32Array(P.length), S = new Float32Array(P.length / 3), h = .03; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), d = f(x, y, z + h) - f(x, y, z - h), l = hypot(a, b, d) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = d / l; let o = 0; for (const r of [.12, .30]) o += min(1, max(0, f(x + a / l * r, y + b / l * r, z + d / l * r) / r)); S[i / 3] = o / 2; if (!(i % 600) && await rest()) return null; }
  return { P, N, X, S };
}
export async function hands(K, mat) {
  const G = group(K, 'hands'), S = G.S, T = G.T = K.THREE, g = K.ground, { x: X, z: Z } = HD, yaw = atan2(-UP[0], -UP[1]), at = (t, s) => [X + ALONG[0] * t + UP[0] * s, Z + ALONG[1] * t + UP[1] * s]; G.id = 'hands';
  const net = await nets(handField(), [-5.05, -.35, -1.0], [2.8, 5.45, 2.3], K.low ? .2 : .184, K); if (!net) return null;
  let y = -1e9; for (const t of [-4.8, 0, 4.8]) for (const s of [-2.1, 0, 2.1]) y = max(y, g(...at(t, s))); y += .10; G.y = y;
  // paving on the bare bank side of the pavement, following the ground
  const c = K.coll(), st = 1.5, free = (x, z) => !c?.kindAt?.(x, z, true), hy = (x, z) => { const h = g(x, z), m = (g(x + .75, z) + g(x - .75, z) + g(x, z + .75) + g(x, z - .75)) / 4; return h + .045 + max(0, h - m); }; const memo = new Map(), H = (a, b) => { const k = a + ',' + b; let v = memo.get(k); if (!v) { const [x, z] = at(a * st, b * st); memo.set(k, v = { p: [x, hy(x, z), z], free: free(x, z) }); } return v; };
  const foot = min(...Array.from({ length: 13 }, (_, i) => g(...at(-14 + i * 2.35, 3.0)))); for (let a = -11; a < 11; a++) for (let b = -6; b < 7; b++) { if (b > 1 && [H(a, b), H(a + 1, b), H(a + 1, b + 1), H(a, b + 1)].some(v => v.p[1] > foot + .16)) continue; const q = [H(a, b), H(a + 1, b), H(a + 1, b + 1), H(a, b + 1)]; if (q.every(v => v.free)) S.quad(...q.map(v => v.p).reverse(), tint('#b1aba1', .94 + (abs(a * 7 + b * 13) % 5) * .025), C.pave); }
  // plinth
  S.move(X, y, Z, yaw); S.box(0, -.75, 0, 9.9, .67, 4.3, DARK).box(0, -.08, 0, 10.1, .08, 4.5, STONE); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const a = -5.04 + i * 1.44, b = -2.24 + j * 1.493; S.quad([a, .003, b + 1.48], [a + 1.43, .003, b + 1.48], [a + 1.43, .003, b], [a, .003, b], tint(STONE, .92 + ((i * 3 + j * 5) % 4) * .035), C.lit); }
  S.quad([-.8, .012, .85], [.8, .012, .85], [.8, .012, -.75], [-.8, .012, -.75], '#ffffff', C.stand); S.box(0, 0, 2.02, .9, .04, .3, '#5a4a30').quad([-.44, .045, 2.16], [.44, .045, 2.16], [.44, .045, 1.88], [-.44, .045, 1.88], '#ffffff', [C.hands[0], C.hands[1], C.hands[2], C.hands[3]]);
  const cc = [(C.bronze[0] + C.bronze[2]) / 2, (C.bronze[1] + C.bronze[3]) / 2]; // both arms: the second is the mirror image, one wrist behind
  const tones = shade(net); for (const m of [1, -1]) { const n = net.P.length / 3, p = new Float32Array(n * 3), q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = net.P[i * 3] * m; p[i * 3 + 1] = net.P[i * 3 + 1] - (m < 0 ? .10 : 0); p[i * 3 + 2] = net.P[i * 3 + 2] - (m < 0 ? 1.34 : 0); q[i * 3] = net.N[i * 3] * m; q[i * 3 + 1] = net.N[i * 3 + 1]; q[i * 3 + 2] = net.N[i * 3 + 2]; }
    const X3 = m > 0 ? net.X : net.X.slice(); if (m < 0) for (let i = 0; i < X3.length; i += 3) { const a = X3[i]; X3[i] = X3[i + 1]; X3[i + 1] = a; } (G.extra ||= []).push({ p, q, c: tones, i: X3, uv: cc, w: glowOf(p, q, net.S), m: new T.Matrix4().makeRotationY(yaw).setPosition(X, y, Z) }); }
  S.at(); G.parts.push(part([[-5.05, -2.25], [5.05, -2.25], [5.05, 2.25], [-5.05, 2.25]].map(([a, b]) => [X + a * cos(yaw) + b * sin(yaw), Z - a * sin(yaw) + b * cos(yaw)]), y, y - 2));
  for (const m of [-1, 1]) for (const [a, w] of [[3.55, 2.1], [2.35, 1.5]]) G.solids.push(wall(X + -m * a * cos(yaw) + (m * .55) * sin(yaw), Z + m * a * sin(yaw) + (m * .55) * cos(yaw), w, 1.9, yaw, y + (a > 3 ? 3 : 2.6)));
  // lamps in the plinth that light the hands from below: warm discs
  G.L.move(X, y, Z, yaw); G.kind('lamp'); for (const a of [-1.55, 1.55]) for (const b of [-1.95, 1.95]) for (let i = 0; i < 10; i++) { const p = (t, r) => [a + cos(t) * r, .008, b + sin(t) * r], u = i / 10 * 2 * PI, v = (i + 1) / 10 * 2 * PI; G.lq(p(v, .15), p(u, .15), [a, .008, b], [a, .008, b], [1, .80, .50]); } G.L.at();
  // steps up the bank behind
  const cols = []; for (let i = 0; i <= 12; i++) { const [x, z] = at(-14 + i * 2.35, 3.0); cols.push([x, z, UP[0], UP[1]]); } G.seats = terraces(G, g, cols, { rows: 11, reach: 21, tread: .6, wood: (k, j) => k % 3 === 1 && j % 4 !== 3 });
  for (const p of G.parts) G.solids.push({ ...poly(p.pts), top: p.top }); G.spot = { x: X, z: Z, y, yaw }; G.kind('lamp'); for (const s of G.seats) if (s.row % 3 === 0 && s.col % 2) { G.L.move(s.x, s.y, s.z, s.yaw); G.lq([-.5, s.h - .10, .19], [.5, s.h - .10, .19], [.5, s.h - .075, .19], [-.5, s.h - .075, .19], [1, .76, .45]); G.L.at(); }
  for (const [t, s, seed] of [[-13.2, -4.4, 4], [13.4, -4.2, 9]]) { const [x, z] = at(t, s); if (free(x, z)) { G.kind('lamp'); planter(G, x, max(g(x - .6, z), g(x + .6, z)) - .02, z, 3, 1.3, yaw, seed, 70); } }
  return finish(K, G, mat, 'hands');
}
/** How much of the four plinth lamps reaches every corner of the bronze, 0 to 1 */
function glowOf(p, q, open) {
  const n = p.length / 3, w = new Float32Array(n), L = [[-1.55, -1.95], [1.55, -1.95], [-1.55, 1.95], [1.55, 1.95]]; for (let i = 0; i < n; i++) { let e = 0; const o = i * 3; for (const [a, b] of L) { const x = a - p[o], y = -.1 - p[o + 1], z = b - p[o + 2], d = hypot(x, y, z), k = (x * q[o] + y * q[o + 1] + z * q[o + 2]) / d; if (k > -.15) e += (k + .15) * 3.2 / (1.2 + d * d * .30); } w[i] = (1 - Math.exp(-e * 1.15)) * (.35 + .65 * open[i] ** 1.5); }
  return w;
}
// bronze: dark in the creases, worn bright where hands reach it, a little green under the edges
function shade(net) {
  const n = net.P.length / 3, out = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const o = net.S[i], y = net.P[i * 3 + 1], up = net.N[i * 3 + 1]; const x = net.P[i * 3], run = .5 + .5 * sin(x * 9 + sin(y * 2.1) * 2.2) * sin(x * 23 + 1.3); let c = mixC([.075, .058, .042], [.46, .355, .235], o ** 1.5); c = mixC(c, [.62, .51, .34], max(0, o - .72) * 1.7 * max(0, 1 - abs(y - 1.3) / 1.2) + max(0, up - .7) * .25); c = mixC(c, [.23, .33, .28], max(0, -up) * .25 + (1 - o) * .25 + run * .16 * (1 - abs(up))); for (let k = 0; k < 3; k++) out[i * 3 + k] = c[k] ** 2.2; }
  return out;
}
/** Appends meshes with a colour of their own for every corner to a finished geometry */
function append(T, geo, list) {
  const A = geo.attributes, add = (name, size, f) => { const old = A[name].array, a = new Float32Array(old.length + list.reduce((n, e) => n + e.p.length / 3, 0) * size); a.set(old); let o = old.length; for (const e of list) { f(e, a, o); o += e.p.length / 3 * size; } geo.setAttribute(name, new T.BufferAttribute(a, size)); };
  let b = A.position.count; const I = Array.from(geo.index.array), v = new T.Vector3(); for (const e of list) { for (const i of e.i) I.push(b + i); b += e.p.length / 3; }
  const spin = (key, dir) => (e, a, o) => { for (let i = 0; i < e[key].length; i += 3) { v.fromArray(e[key], i); dir ? v.transformDirection(e.m) : v.applyMatrix4(e.m); v.toArray(a, o + i); } };
  add('position', 3, spin('p')); add('normal', 3, spin('q', 1)); add('color', 3, (e, a, o) => a.set(e.c, o)); add('uv', 2, (e, a, o) => { for (let i = 0; i < e.p.length / 3; i++) { a[o + i * 2] = C.bronze[0] + (C.bronze[2] - C.bronze[0]) * (.10 + .80 * e.w[i]); a[o + i * 2 + 1] = e.uv[1]; } });
  geo.setIndex(I); geo.computeBoundingSphere();
}

// ---- north gate square
export const NO = { x: 7079.6, z: 5866.4 };
export function north(K, mat) {
  const G = group(K, 'north'), S = G.S, T = G.T = K.THREE, g = K.ground, { x: X, z: Z } = NO, y = g(X, Z), H = 9.6, R = 2.9; G.id = 'north'; G.H = H; G.y = y;
  // tree: mast, hoops and strands, lamps on the strands. Rows of lamps are kept from the foot up for the pedals
  S.tube(X, y - .3, Z, .16, .07, H + .3, '#4a4d50', 10).tube(X, y - .3, Z, R + .35, R + .28, .55, STONE, 28).tube(X, y + .25, Z, R + .02, R - .5, .05, '#4d5b41', 28); const n = 16;
  for (let k = 0; k < 6; k++) { const f = k / 6, r = R * (1 - f) + .04, h = y + .55 + f * (H - .8); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI; S.bar([X + cos(a) * r, h, Z + sin(a) * r], [X + cos(b) * r, h, Z + sin(b) * r], .018, '#50545a', 4); } }
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; S.bar([X + cos(a) * R, y + .5, Z + sin(a) * R], [X, y + H - .25, Z], .010, '#3e4a40', 4); } G.solids.push(wall(X, Z, 2 * R + .5, 2 * R + .5, 0, y + H));
  // fir needles of tinsel between the strands: dark green, seen by day
  let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < (K.low ? 420 : 900); i++) { const f = 1 - sqrt(r()), a = r() * 2 * PI, rr = R * (1 - f) * (.86 + r() * .16) + .03, h = y + .5 + f * (H - .9), w = .30 * (1 - f * .5), p = [X + cos(a) * rr, h, Z + sin(a) * rr], t = [-sin(a), 0, cos(a)], o = [cos(a) * .22, -.16, sin(a) * .22], c = tint(['#33452f', '#3d5236', '#2a3b2b'][i % 3], .8 + r() * .5); S.quad(V(p, t, -w), V(V(p, t, -w * .4), o, 1.5), V(V(p, t, w * .4), o, 1.5), V(p, t, w), c); }
  G.kind('tree'); G.rows = []; const N = K.low ? 22 : 34; for (let k = 0; k < N; k++) { const f = k / N, m = max(3, round(15 * (1 - f))), from = G.lights; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI + k * .37, rr = R * (1 - f) + .14; G.lamp(X + cos(a) * rr, y + .6 + f * (H - 1), Z + sin(a) * rr, .045, (i + k) % 7 ? [1, .74, .38] : (i + k) % 2 ? [.95, .30, .22] : [.45, .75, 1]); } G.rows.push([from, G.lights]); }
  { const from = G.lights; for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + PI / 2, p = (t, k, d) => [X + cos(t) * k, y + H + .32 + sin(t) * k, Z + d]; for (const d of [-.08, .08]) G.lq(p(a, .5, 0), p(a + PI / 5, .2, 0), [X, y + H + .32, Z + d], p(a - PI / 5, .2, 0), [1, .88, .55]); } G.rows.push([from, G.lights]); }
  // two pedal stands on the paving toward Bongeunsa-ro
  G.bikes = [[7075.6, 5857.9], [7078.9, 5857.2]].map(([x, z]) => { const w = atan2(X - x, Z - z), h = g(x, z); S.move(x, h, z, w); S.box(0, 0, .1, .62, .06, 1.55, '#4d5054').box(0, .06, .72, .34, .5, .34, '#7b3a2f'); const b = (a, c, r = .022, col = '#b9b2a2') => S.bar(a, c, r, col, 7); b([0, .06, -.32], [0, .86, -.12]); b([0, .32, .22], [0, .75, -.15]); b([0, .32, .22], [0, .98, .48]); b([0, .75, -.13], [0, .90, .44]); b([0, .06, .62], [0, 1.05, .46]); b([-.24, 1.07, .42], [.24, 1.07, .42], .016, '#2a2b2d'); S.box(0, .86, -.14, .17, .06, .27, '#232425'); const c = new T.CylinderGeometry(.10, .10, .02, 18); S.geo(c, '#8d9194', new T.Matrix4().makeRotationZ(PI / 2).setPosition(.05, .32, .22)); c.dispose(); S.at(); G.solids.push(wall(x + sin(w) * .4, z + cos(w) * .4, .5, .7, w, h + 1)); return { x: x - sin(w) * .12, z: z - cos(w) * .12, y: h + .06, yaw: w }; });
  { const x = 7072.7, z = 5858.6, h = g(x, z), w = atan2(-.2, -1); S.move(x, h, z, w); S.box(0, 0, 0, 1.5, .06, .4, STEEL); for (const s of [-.68, .68]) S.bar([s, 0, 0], [s, 1.5, 0], .025, STEEL); S.box(0, .72, 0, 1.5, .78, .04, '#1c2f27'); S.at(); G.L.move(x, h, z, w); G.kind('steady'); for (const s of [.024, -.024]) { const e = s > 0 ? 1 : -1; G.lq([-.73 * e, .74, s], [.73 * e, .74, s], [.73 * e, 1.47, s], [-.73 * e, 1.47, s], [.96, .96, .96], C.pedal); } G.L.at(); G.solids.push(wall(x, z, 1.5, .4, w, h + 1.5)); }
  // curved benches round the island on the paved side
  G.seats = []; for (const [x, z] of [[7083.4, 5856.9], [7086.9, 5856.6], [7092.2, 5861.2], [7093.2, 5866.0]]) { const w = atan2(X - x, Z - z), h = g(x, z); S.move(x, h, z, w); S.box(0, .37, 0, 1.6, .07, .46, WOOD).quad([-.8, .443, .23], [.8, .443, .23], [.8, .443, -.23], [-.8, .443, -.23], '#a78563', C.slat); for (const s of [-.6, .6]) S.box(s, -.2, 0, .1, .57, .38, STEEL); S.at(); G.solids.push(wall(x, z, 1.6, .46, w, h + .44)); for (const s of [-.4, .4]) G.seats.push({ x: x + s * cos(w), z: z - s * sin(w), y: h, h: .44, yaw: w }); }
  finish(K, G, mat, 'north');
  /** level 0 to 1: how far up the tree is lit, spark: twinkle phase */
  G.light = (level, dark, t) => { const a = G.col.array, b = G.base, n = G.rows.length; for (let k = 0; k < n; k++) { const on = max(0, min(1, level * n - k)); for (let i = G.rows[k][0]; i < G.rows[k][1]; i++) { const f = (.16 + .10 * dark) + on * (.75 + .75 * dark) * (.8 + .2 * sin(t * 5 + (i / 6 | 0) * 2.1)); a[i * 3] = b[i * 3] * f; a[i * 3 + 1] = b[i * 3 + 1] * f; a[i * 3 + 2] = b[i * 3 + 2] * f; } } G.col.needsUpdate = true; };
  return G;
}

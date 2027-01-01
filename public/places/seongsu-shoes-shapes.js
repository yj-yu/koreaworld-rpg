// Shapes and pictures of the Seongsu shoe yard (seongsu-shoes.js). Two meshes: `still` (outdoor things, casts shadows) and `lit`
//   (what stands under the lamps, signs, pictures). Lit things glow through a second canvas: every colour gets a patch of its own there.
//   Local frame of the yard: s along the wall of the corner block to the east, t away from the wall to the south.
import { shapes, underside } from './shapes.js';

export const AT = { x: 6917, z: 2491.4, yaw: -.3505 };
const CO = Math.cos(AT.yaw), SI = Math.sin(AT.yaw);
export const wx = (s, t) => AT.x + CO * s + SI * t, wz = (s, t) => AT.z - SI * s + CO * t;
export const YAW = { out: AT.yaw, in: AT.yaw + Math.PI, east: AT.yaw + Math.PI / 2, west: AT.yaw - Math.PI / 2 };

// ---- a shoe, lofted from sections along its length. x across, z to the toe, stands on y 0
const lerp = (T, t) => { let i = 1; while (i < T.length - 1 && T[i][0] < t) i++; const [a, p] = T[i - 1], [b, q] = T[i], k = Math.min(1, Math.max(0, (t - a) / (b - a))); return p + (q - p) * k * k * (3 - 2 * k); };
const WIDE = [[0, .014], [.03, .08], [.1, .115], [.22, .122], [.42, .114], [.56, .142], [.68, .168], [.8, .164], [.9, .132], [.97, .078], [1, .025]];
const KINDS = {
  derby: { heel: .085, open: .44, high: [[0, .235], [.1, .25], [.28, .218], [.42, .25], [.55, .215], [.7, .152], [.85, .124], [.95, .09], [1, .045]] },
  loafer: { heel: .07, open: .5, high: [[0, .215], [.1, .22], [.3, .185], [.48, .215], [.6, .185], [.75, .14], [.9, .108], [1, .04]] },
  pump: { heel: .25, open: .66, thin: .42, high: [[0, .2], [.1, .195], [.3, .14], [.5, .112], [.66, .115], [.8, .108], [.95, .07], [1, .03]] },
  boot: { heel: .11, open: .36, high: [[0, .5], [.2, .5], [.35, .5], [.46, .36], [.6, .22], [.75, .155], [.9, .125], [1, .045]] },
  last: { heel: .0, open: 0, high: [[0, .27], [.1, .32], [.24, .33], [.36, .27], [.52, .215], [.7, .15], [.85, .12], [.95, .085], [1, .04]] },
};
const OPEN = [[1, 0], [1.04, .2], [1, .45], [.93, .75], [.86, 1], [.78, 1], [.62, .2], [0, .15]], FINE = [...Array(15).keys()], COARSE = [0, 2, 4, 5, 7, 9, 10, 12, 14];
export function shoe(THREE, S, { kind = 'derby', L = .285, color = '#6b2f1c', sole = '#2b1c12', lining = '#a88457', fine = false, trim = '', left = false, m = null } = {}) {
  const K = KINDS[kind], J = fine ? FINE : COARSE, T = fine ? [0, .012, .035, .08, .15, .25, .34, .42, .455, .5, .56, .63, .7, .77, .8, .805, .85, .9, .94, .97, .99, 1] : [0, .04, .18, K.open ? K.open - .02 : .34, K.open ? K.open + .05 : .5, .7, .9, 1];
  const thick = kind === 'last' ? 0 : kind === 'pump' ? .018 : .032, side = left ? -1 : 1;
  const mid = t => side * .022 * Math.sin(Math.PI * Math.min(1, t * 1.05)), ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const foot = t => thick + K.heel * (1 - ease((t - .24) / .4)) + .035 * Math.max(0, (t - .72) / .28) ** 2;
  const P = []; // rows of points
  for (const t of T) {
    const w = lerp(WIDE, t), h = lerp(K.high, t), y = foot(t), open = K.open > t;
    P.push(J.map(j => {
      const q = j > 7 ? 14 - j : j, a = Math.PI * j / 14, c = Math.cos(a), flip = j > 7 ? -1 : 1;
      const [ox, oy] = OPEN[q], o = open ? ease((K.open - t) / (fine ? .12 : .03) + (fine ? 0 : .3)) : 0, X = ox * flip * o + Math.sign(c) * Math.abs(c) ** .72 * (1 - o), Y = oy * o + Math.sin(a) ** .78 * (1 - o);
      return [(mid(t) + X * w * (kind === 'boot' && open ? 1 - .14 * oy : 1)) * L, (y + Y * h) * L, (t - .5) * L];
    }));
  }
  const groups = { up: [], in: [] }, n = J.length;
  for (let i = 0; i < T.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    const inside = K.open && J[j] >= 5 && J[j + 1] <= 9 && T[i] < K.open, q = [P[i][j], P[i][j + 1], P[i + 1][j + 1], P[i + 1][j]];
    groups[inside ? 'in' : 'up'].push(q);
  }
  for (let j = 0; j < (K.open ? J.indexOf(5) : (n - 1) / 2); j++) groups.up.push([P[0][n - 1 - j], P[0][n - 2 - j], P[0][j + 1], P[0][j]]);
  { const e = P.at(-1); for (let j = 0; j < (n - 1) / 2; j++) groups.up.push([e[j], e[j + 1], e[n - 2 - j], e[n - 1 - j]]); }
  const put = (quads, col) => {
    if (!quads.length) return; const pos = [], idx = [], at = new Map(), id = p => { let k = at.get(p); if (k == null) { k = pos.length / 3; at.set(p, k); pos.push(...p); } return k; };
    for (const [a, b, c, d] of quads) { const [A, B, C, D] = [a, b, c, d].map(id); idx.push(A, B, C, A, C, D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); S.geo(g, col, m); g.dispose();
  };
  put(groups.up, color); put(groups.in, lining);
  if (kind !== 'last') {
    const rim = t => [lerp(WIDE, t) * 1.07 + .006, foot(t)], side4 = [], under = [];
    const R = T.map(t => { const [w, y] = rim(t), z = (t - .5) * L, c = mid(t); return [[(c + w) * L, y * L, z], [(c + w) * L, (y - thick) * L, z], [(c - w) * L, y * L, z], [(c - w) * L, (y - thick) * L, z]]; });
    for (let i = 0; i < R.length - 1; i++) { const a = R[i], b = R[i + 1]; side4.push([a[1], a[0], b[0], b[1]], [a[2], a[3], b[3], b[2]]); under.push([a[3], a[1], b[1], b[3]]); if (fine) side4.push([a[0], a[2], b[2], b[0]]); }
    { const e = R.at(-1); side4.push([R[0][3], R[0][2], R[0][0], R[0][1]], [e[1], e[0], e[2], e[3]]); } put(side4, sole); if (fine) put(under, '#a97c4c');
    // heel block: narrower towards the ground on a pump
    const H = (fine ? [0, .012, .035, .08, .16, .25] : [0, .04, .25]), k = K.thin || .96, hp = [], hb = [], c0 = .1;
    const A = H.map(t => { const [w, y] = rim(t), t2 = c0 + (t - c0) * k, z = (t - .5) * L, z2 = (t2 - .5) * L; return [[w * L, (y - thick) * L, z], [w * k * L, 0, z2], [-w * L, (y - thick) * L, z], [-w * k * L, 0, z2]]; });
    for (let i = 0; i < A.length - 1; i++) { const a = A[i], b = A[i + 1]; hp.push([a[1], a[0], b[0], b[1]], [a[2], a[3], b[3], b[2]]); hb.push([a[3], a[1], b[1], b[3]]); }
    const e = A.at(-1), f = A[0]; hp.push([e[1], e[0], e[2], e[3]], [f[3], f[2], f[0], f[1]]); put(hp, sole); if (fine) put(hb, sole);
  }
  if (fine && kind === 'loafer') { // the strap across the instep
    const q = [], ring = t => { const w = lerp(WIDE, t) * 1.03, h = lerp(K.high, t) * 1.035 + .004, y = foot(t); return FINE.map(j => { const a = Math.PI * j / 14, c = Math.cos(a); return [(mid(t) + Math.sign(c) * Math.abs(c) ** .72 * w) * L, (y + Math.sin(a) ** .78 * h) * L, (t - .5) * L]; }); }, A = [ring(.47), ring(.51), ring(.57), ring(.63)];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 14; j++) q.push([A[i][j], A[i][j + 1], A[i + 1][j + 1], A[i + 1][j]]); put(q, trim || color);
  }
  // what the eye looks for from close: laces, eyelets, the seam of the toe cap
  if (fine && kind === 'derby') {
    const M4 = new THREE.Matrix4(), top = t => { const i = T.findIndex(x => x >= t), a = P[i - 1][7], b = P[i][7], k = (t - T[i - 1]) / (T[i] - T[i - 1]); return a.map((v, q) => v + (b[q] - v) * k); };
    const bar = (a, b, r, col) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, 5, 1, true); M4.compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); if (m) M4.premultiply(m); S.geo(g, col, M4); g.dispose(); };
    for (let i = 0; i < 5; i++) { const p = top(.47 + i * .036), d = L * .042, u = L * .008; bar([p[0] - d, p[1] + u * .1, p[2] - L * .008], [p[0], p[1] + u * 1.4, p[2]], L * .0055, '#d8cdb8'); bar([p[0], p[1] + u * 1.4, p[2]], [p[0] + d, p[1] + u * .1, p[2] + L * .008], L * .0055, '#d8cdb8'); }
    const cap = P[T.indexOf(.8)]; for (let j = 0; j < n - 1; j++) { const o = v => [v[0] * 1.008, v[1] * 1.012, v[2]]; bar(o(cap[j]), o(cap[j + 1]), L * .0035, '#2a0f0a'); }
  }
}
// the outline of a sole, for stacks of blanks
function soles(THREE, S, x, y, z, n, col, yaw) {
  const R = [0, .06, .2, .42, .68, .86, 1], ring = [...R.map(t => [lerp(WIDE, t), t]), ...R.slice().reverse().map(t => [-lerp(WIDE, t), t])], k = Math.cos(yaw), q = Math.sin(yaw), W = ([a, t], h) => { const X = a * .285, Zz = (t - .5) * .285; return [x + X * k + Zz * q, h, z - X * q + Zz * k]; };
  for (let i = 0, m = ring.length; i < m; i++) { const a = ring[i], b = ring[(i + 1) % m]; S.quad(W(b, y), W(a, y), W(a, y + n), W(b, y + n), col); }
  for (let i = 0; i < R.length - 1; i++) { const m = ring.length - 1; S.quad(W(ring[i], y + n), W(ring[m - i], y + n), W(ring[m - i - 1], y + n), W(ring[i + 1], y + n), col); }
}

// ---- pictures, 1024 units square
const F = 'sans-serif', CELL = { sign: [[0, 0], [512, 0], [0, 60], [512, 60]].map(([x, y]) => [x, y, 512, 60]), mural: [0, 122, 1024, 124], pillar: [0, 1, 2, 3].map(i => [i * 192, 248, 190, 254]), shine: [770, 248, 252, 84], coffee: [770, 334, 252, 168], tools: [0, 504, 512, 254], leather: [512, 504, 512, 254], old: [0, 760, 512, 238], deck: [512, 760, 254, 158], brick: [768, 760, 254, 158], menu: [512, 920, 126, 78], posterA: [640, 920, 78, 78], posterB: [720, 920, 78, 78], plinth: [800, 920, 222, 38], way: [800, 960, 222, 38] };
const uv = ([x, y, w, h]) => [(x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024];
const rnd = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const text = (g, s, x, y, px, col, w, align = 'center', weight = 800) => { g.fillStyle = col; g.font = `${weight} ${px}px ${F}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
// outline of a shoe seen from the side, h: heel height. For murals, pillars and signs
function side(g, x, y, k, h, fill, line, laces) {
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.moveTo(4, -58 - h); g.quadraticCurveTo(-3, -30 - h, 3, -8 - h); g.lineTo(5, 0); g.lineTo(h > 12 ? 12 : 30, 0); g.lineTo(h > 12 ? 17 : 31, -6 - h * .7); g.quadraticCurveTo(50, -8 - h * .3, 66, 0); g.lineTo(112, 0); g.quadraticCurveTo(124, -4, 117, -14); g.quadraticCurveTo(98, -28 - h * .1, 78, -38 - h * .4); g.quadraticCurveTo(62, -50 - h * .8, 52, -62 - h); g.quadraticCurveTo(30, -48 - h, 4, -58 - h); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = 2.2 / Math.sqrt(k); g.stroke(); if (laces) { g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(56 + i * 7, -52 + i * 5 - h * .6); g.lineTo(64 + i * 7, -42 + i * 4 - h * .6); } g.moveTo(94, -26); g.quadraticCurveTo(88, -14, 92, -2); g.stroke(); } } g.restore();
}
const cell = (g, c, f) => { g.save(); g.beginPath(); g.rect(...c); g.clip(); g.translate(c[0], c[1]); f(c[2], c[3]); g.restore(); };
const stain = (g, w, h, n, seed, a = .10) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd(seed + i) < .5 ? '20,16,12' : '240,230,210'},${a * rnd(seed + i * 3)})`; g.fillRect(rnd(seed + i * 5) * w, rnd(seed + i * 7) * h, 2 + rnd(i) * 26, 1 + rnd(i + 9) * 8); } };
export function draw(g) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  [['한땀 수제화 공방', '맞춤 제작 / 밑창 체험', '#243029', '#efe6d0'], ['연무 가죽 부자재', '가죽  장식  밑창  도소매', '#5a2a1c', '#f2e3c6'], ['오십년 구두', '수선  골씌움  since 1974', '#d9cfb8', '#2c211a'], ['벽돌집 커피볶는곳', '매일 아침 볶습니다', '#2a2320', '#e8b36a']].forEach(([a, b, bg, fg], i) => cell(g, CELL.sign[i], (w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); text(g, a, 24, h / 2 + 1, 36, fg, 300, 'left', 900); text(g, b, w - 22, h / 2 + 2, 17, fg, 170, 'right', 600); stain(g, w, h, 30, i * 50); }));
  // seven steps of a pair, painted on the concrete
  cell(g, CELL.mural, (w, h) => {
    g.fillStyle = '#b9b2a4'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f3a28'; g.fillRect(0, h - 30, w, 30); g.fillStyle = '#d3a04a'; g.fillRect(0, h - 34, w, 4);
    text(g, '구두 한 켤레가 되기까지', 16, 18, 21, '#2b2622', 260, 'left', 900);
    ['발 재기', '골 깎기', '가죽 자르기', '박음질', '골 씌우기', '밑창 박기', '광내기'].forEach((s, i) => {
      const x = 74 + i * 146; g.strokeStyle = '#2b2622'; g.fillStyle = '#2b2622'; g.lineWidth = 3;
      if (i === 0) { g.beginPath(); g.ellipse(x - 8, 66, 34, 13, 0, 0, 7); g.stroke(); for (let k = 0; k < 7; k++) g.fillRect(x - 44 + k * 13, 84, 2, k % 2 ? 4 : 8); }
      else if (i === 2) { g.fillStyle = '#7d3a22'; g.beginPath(); g.moveTo(x - 46, 44); g.quadraticCurveTo(x, 30, x + 40, 48); g.quadraticCurveTo(x + 52, 74, x + 26, 86); g.quadraticCurveTo(x - 20, 78, x - 40, 88); g.closePath(); g.fill(); g.setLineDash([5, 4]); g.strokeStyle = '#efe6d0'; g.beginPath(); g.ellipse(x, 62, 26, 12, .2, 0, 7); g.stroke(); g.setLineDash([]); }
      else side(g, x - 46, 88, .78, i === 1 ? 0 : 6, [0, '#c29a62', 0, '#a5573a', '#8a4a30', '#6b2f1c', '#4c1d14'][i], '#2b2622', i > 2);
      if (i === 5) { g.fillStyle = '#2b2622'; g.fillRect(x - 8, 40, 5, 30); g.fillRect(x - 18, 34, 25, 10); } if (i === 6) { g.fillStyle = '#f0e2b8'; g.fillRect(x + 28, 58, 12, 3); g.fillRect(x + 33, 53, 3, 13); }
      text(g, `${i + 1}  ${s}`, x, h - 14, 17, '#f3e9d6', 130);
    });
    stain(g, w, h, 160, 9, .16);
  });
  // viaduct pillars: painted, with what happened when (mediahub.seoul.go.kr/archives/1194155)
  [['1925', '서울역 뒤', '가죽 창고와 구두 수선점', '#2f4a4c', '#e9dfc6', 6], ['1970', '명동', '살롱화 전성시대', '#8c3b2a', '#f3e3c4', 26], ['1998', '성수동', '공장과 장인이 모이다', '#c08a35', '#2a211a', 6], ['2013', '성수역', '구두 테마역', '#39424f', '#efe6d4', 12]].forEach(([a, b, c, bg, fg, hh], i) => cell(g, CELL.pillar[i], (w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.globalAlpha = .18; for (let k = 0; k < 7; k++) { g.fillStyle = fg; g.beginPath(); g.arc(w * .5, h * .62, 24 + k * 22, 0, 7); g.lineWidth = 5; g.strokeStyle = fg; g.stroke(); } g.globalAlpha = 1;
    text(g, a, w / 2, 34, 48, fg, 170, 'center', 900); text(g, b, w / 2, 72, 24, fg, 170); side(g, w / 2 - 74, 196, 1.2, hh, fg, bg, 1); text(g, c, w / 2, h - 26, 16, fg, 176, 'center', 700); stain(g, w, h, 60, i * 90 + 5, .14);
  }));
  cell(g, CELL.shine, (w, h) => { g.fillStyle = '#1f3a2e'; g.fillRect(0, 0, w, h); text(g, '구두 닦음', w / 2, 33, 40, '#f1e7cf', 230, 'center', 900); text(g, '광택  굽갈이  염색', w / 2, 67, 18, '#e0b45c', 230); });
  cell(g, CELL.coffee, (w, h) => { g.fillStyle = '#5b3a26'; g.fillRect(0, 0, w, h); for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#4b2f1f' : '#694632'; g.fillRect(0, k * 34, w, 32); } for (let r = 0; r < 2; r++) { g.fillStyle = '#2c1b12'; g.fillRect(8, 74 + r * 78, w - 16, 7); for (let k = 0; k < 9; k++) { const y = 34 + r * 78; g.fillStyle = ['#c9b18a', '#8d6a44', '#d8d0c0', '#3a2a22'][Math.floor(rnd(k + r * 9) * 4)]; g.fillRect(14 + k * 26, y, 20, 40); g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(17 + k * 26, y + 14, 14, 11); } } });
  // boards behind the benches
  cell(g, CELL.tools, (w, h) => {
    g.fillStyle = '#a58a63'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,42,24,.5)'; for (let y = 8; y < h; y += 13) for (let x = 7; x < w; x += 13) g.fillRect(x, y, 2, 2);
    for (let i = 0; i < 15; i++) { const x = 26 + i * 33, y = 42 + (i % 2) * 6; g.save(); g.translate(x, y); g.fillStyle = ['#c69c63', '#8b5a34', '#2a2522', '#b98a55'][i % 4]; g.beginPath(); g.moveTo(-6, 34); g.quadraticCurveTo(-11, 12, -8, 0); g.quadraticCurveTo(-13, -24, -3, -32); g.quadraticCurveTo(10, -30, 10, -8); g.quadraticCurveTo(6, 8, 8, 30); g.quadraticCurveTo(1, 40, -6, 34); g.fill(); g.restore(); }
    for (let i = 0; i < 20; i++) { const x = 20 + i * 25, y = 104, k = i % 5; g.fillStyle = '#6d4526'; g.fillRect(x, y, 5, 34); g.fillStyle = '#4c4f53'; if (k === 0) g.fillRect(x - 7, y - 8, 19, 9); else if (k === 1) { g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 7, y); g.lineTo(x + 2.5, y - 22); g.fill(); } else if (k === 2) { g.fillRect(x - 3, y - 18, 11, 18); } else if (k === 3) { g.fillRect(x - 4, y - 22, 4, 40); g.fillRect(x + 4, y - 22, 4, 40); } else { g.beginPath(); g.arc(x + 2, y - 8, 8, 0, 7); g.fill(); } }
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#8f2f22', '#d9cba8', '#1d1d1f', '#4a6a55', '#c98a3a'][i % 5]; g.beginPath(); g.arc(16 + i * 19.4, 162, 7, 0, 7); g.fill(); g.fillStyle = '#efe4cc'; g.fillRect(12 + i * 19.4, 158, 8, 8); }
    for (let i = 0; i < 7; i++) { g.save(); g.translate(36 + i * 72, 212); g.rotate((rnd(i) - .5) * .16); g.fillStyle = '#e8dfc8'; g.fillRect(-26, -26, 52, 54); side(g, -21, 14, .36, 6, null, '#3a3028', 1); g.restore(); }
  });
  cell(g, CELL.leather, (w, h) => {
    g.fillStyle = '#d2c5aa'; g.fillRect(0, 0, w, h); const c = ['#7a3b20', '#a4632f', '#1e1c1c', '#5a1f1b', '#39452f', '#26344a', '#c9a878', '#8a8175', '#6d2a35', '#3c2618'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = 8 + i * 31.5, y = 10 + r * 70; g.fillStyle = c[(i * 3 + r * 5) % 10]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y); g.lineTo(x + 26, y + 50); g.quadraticCurveTo(x + 14, y + 62, x, y + 54); g.fill(); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x + 4, y + 2, 5, 46); g.fillStyle = '#e8e2d0'; g.fillRect(x + 9, y - 3, 8, 6); }
    for (let i = 0; i < 44; i++) { const x = 16 + (i % 22) * 23, y = 170 + (i > 21 ? 44 : 0); g.strokeStyle = i % 3 ? '#a57f35' : '#77797c'; g.lineWidth = 3; g.beginPath(); if (i % 4 === 0) g.arc(x + 6, y + 8, 7, 0, 7); else g.rect(x, y, 13, 16); g.moveTo(x + 6, y); g.lineTo(x + 6, y + 16); g.stroke(); }
  });
  cell(g, CELL.old, (w, h) => {
    g.fillStyle = '#8b7a5f'; g.fillRect(0, 0, w, h); stain(g, w, h, 120, 77, .2);
    for (let i = 0; i < 9; i++) { const x = 16 + i * 55, y = 14 + (i % 2) * 12, sw = 44, sh = 34 + (i % 3) * 8; g.fillStyle = '#2c2018'; g.fillRect(x - 3, y - 3, sw + 6, sh + 6); g.fillStyle = '#c9bfa8'; g.fillRect(x, y, sw, sh); g.fillStyle = '#6f675a'; g.fillRect(x, y + sh * .55, sw, sh * .45); g.fillStyle = '#3c362e'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + 9 + k * 13, y + sh * .4, 3.6, 0, 7); g.fill(); g.fillRect(x + 4 + k * 13, y + sh * .5, 10, sh * .4); } }
    g.fillStyle = '#efe6cf'; g.fillRect(400, 84, 96, 104); text(g, '12월', 448, 100, 15, '#a33022', 80); for (let k = 0; k < 28; k++) text(g, String(k + 1), 409 + (k % 7) * 13, 122 + Math.floor(k / 7) * 17, 9, k % 7 ? '#33302a' : '#a33022', 12);
    text(g, '구두는 발이 주인이다', 196, 108, 25, '#2c2018', 350, 'center', 900);
  });
  cell(g, CELL.deck, (w, h) => { for (let y = 0; y < h; y += 14) { const v = 92 + rnd(y) * 30; g.fillStyle = `rgb(${v | 0},${v * .8 | 0},${v * .6 | 0})`; g.fillRect(0, y, w, 13); g.fillStyle = '#2c231a'; g.fillRect(0, y + 13, w, 1); g.fillRect(rnd(y + 3) * w, y, 1.5, 13); } stain(g, w, h, 90, 31, .18); });
  cell(g, CELL.brick, (w, h) => { g.fillStyle = '#9b9086'; g.fillRect(0, 0, w, h); for (let r = 0; r * 11 < h; r++) for (let x = -(r % 2) * 14; x < w; x += 28) { const v = rnd(r * 31 + x) * 34; g.fillStyle = `rgb(${122 + v | 0},${58 + v * .5 | 0},${42 + v * .4 | 0})`; g.fillRect(x + 1, r * 11 + 1, 26, 9); } stain(g, w, h, 60, 41, .16); });
  cell(g, CELL.menu, (w, h) => { g.fillStyle = '#23201d'; g.fillRect(0, 0, w, h); text(g, '오늘의 원두', w / 2, 14, 15, '#e8b36a', 110); [['고소한 콩', '4,500'], ['새콤한 콩', '5,000'], ['원두 200g', '14,000']].forEach(([a, b], i) => { text(g, a, 8, 35 + i * 17, 12, '#eee4d0', 64, 'left', 600); text(g, b, w - 8, 35 + i * 17, 12, '#eee4d0', 44, 'right', 600); }); });
  cell(g, CELL.posterA, (w, h) => { g.fillStyle = '#d8462c'; g.fillRect(0, 0, w, h); side(g, 8, 58, .52, 24, '#f4ead4', null); text(g, '맨발 환영', w / 2, 69, 13, '#f4ead4', 70); });
  cell(g, CELL.posterB, (w, h) => { g.fillStyle = '#ece3cd'; g.fillRect(0, 0, w, h); side(g, 9, 48, .5, 6, '#2f4a4c', null); text(g, '굽 갈아 드림', w / 2, 62, 13, '#2c2622', 70); });
  cell(g, CELL.plinth, (w, h) => { g.fillStyle = '#3b3a38'; g.fillRect(0, 0, w, h); text(g, '성수 수제화 거리', w / 2, h / 2 + 1, 25, '#dcc48e', 214, 'center', 900); });
  cell(g, CELL.way, (w, h) => { g.fillStyle = '#6e2a1d'; g.fillRect(0, 0, w, h); side(g, 8, 31, .4, 6, '#f1e6cc', null); text(g, '구두마당', 128, h / 2 + 1, 24, '#f1e6cc', 130, 'center', 900); });
}
// how brightly each picture shines by itself: [top, bottom] of the cell
const GLOW = [...CELL.sign.map(c => [c, .95, .8]), [CELL.mural, .13, .05], ...CELL.pillar.map(c => [c, .3, .16]), [CELL.shine, .9, .8], [CELL.coffee, .85, .5], [CELL.tools, .85, .42], [CELL.leather, .85, .42], [CELL.old, .8, .4], [CELL.deck, .42, .42], [CELL.brick, .22, .16], [CELL.menu, .8, .7], [CELL.posterA, .5, .4], [CELL.posterB, .5, .4], [CELL.plinth, .5, .4], [CELL.way, .8, .8]];
function glow(g, colours) {
  draw(g); g.globalCompositeOperation = 'multiply';
  for (const [[x, y, w, h], a, b] of GLOW) { const q = g.createLinearGradient(0, y, 0, y + h), c = v => `rgb(${255 * v | 0},${222 * v | 0},${172 * v | 0})`; q.addColorStop(0, c(a)); q.addColorStop(1, c(b)); g.fillStyle = q; g.fillRect(x, y, w, h); }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 1000, 1024, 24);
  colours.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 16, 1002, 16, 22); });
}

// ---- the yard. H(s, t): height of the ground there
export const BAYS = [[9.2, 14.6], [14.6, 19.6], [19.6, 24.6]], ROAST = [2.4, 7.3], BACK = 6.3, FRONT = 9.9;
export const BENCHES = [[27.2, 13.4, .35], [36.4, 13.6, -.5]], BIG = { s: 32.6, t: 8.6, L: 4.3, turn: .95 };
export function build(THREE, H, pillars, mural) {
  const S = shapes(THREE), L = Object.assign(shapes(THREE), { unseen: underside }), colours = [], M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), solids = [];
  const g0 = L.geo, C = new THREE.Color();
  // every lit colour gets a patch of its own glow, warmed by the lamps. A bright one ('!#rrggbb') is a lamp
  const patch = col => { const lamp = col[0] === '!', dim = col[0] === '~', k = lamp || dim ? col.slice(1) : col; let i = colours.findIndex(c => c.k === col); if (i < 0) { if (colours.length > 60) { C.set(k); let best = 9; colours.forEach((c, j) => { const d = Math.abs(c.r - C.r) + Math.abs(c.g - C.g) + Math.abs(c.b - C.b); if (d < best && c.k[0] !== '!') { best = d; i = j; } }); } else { C.set(k); const f = lamp ? 1 : dim ? .3 : .62, h = x => Math.round(255 * Math.min(1, x)); const [r, g, b] = [C.r, C.g, C.b].map(v => v ** (1 / 2.2)); i = colours.push({ k: col, r: C.r, g: C.g, b: C.b, css: `rgb(${h(r * f * (lamp ? 1 : 1.05))},${h(g * f * (lamp ? 1 : .92))},${h(b * f * (lamp ? 1 : .74))})` }) - 1; } } const u = (i * 16 + 8) / 1024, v = 10 / 1024; return [u, v, u, v]; };
  L.geo = (g, col, m, cellOf) => g0(g, typeof col === 'string' && /^[!~]/.test(col) ? col.slice(1) : col, m, cellOf || patch(col));
  const at = (s, t, y, turn = 0) => { const x = wx(s, t), z = wz(s, t); S.move(x, y, z, AT.yaw + turn); L.move(x, y, z, AT.yaw + turn); };
  const put = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const wall = (s0, t0, s1, t1, top) => { const p = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => [wx(s, t), wz(s, t)]), X = p.map(q => q[0]), Z = p.map(q => q[1]); solids.push({ pts: new Float32Array(p.flat()), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top }); };
  const lying = (B, x, y, z, r, len, col, turn = 0, seg = 9) => { const g = new THREE.CylinderGeometry(r, r, len, seg); B.geo(g, col, put(x, y, z, turn, 0, Math.PI / 2)); g.dispose(); };
  const pair = (B, x, y, z, turn, o) => { const k = o.L || .285; for (const e of [-1, 1]) shoe(THREE, B, { ...o, left: e < 0, m: put(x + e * k * .2 * Math.cos(turn), y, z - e * k * .2 * Math.sin(turn), turn) }); };
  const STEEL = '#3d4243', WOOD = '#8a6a45', DARK = '#4b3826', HIDE = ['#7a3b20', '#a4632f', '#26211f', '#5a1f1b', '#46503a', '#2f3d52', '#c0a077', '#7b4a38'];
  const level = (a, b, t0, t1) => Math.max(H(a, t0), H(b, t0), H(a, t1), H(b, t1), H((a + b) / 2, (t0 + t1) / 2));

  // open steel frame with a deck, a back board, a sloping sheet roof and a sign over the front
  function stall(s0, s1, y, sign, board, ends) {
    const w = s1 - s0, d = FRONT - BACK, m = (s0 + s1) / 2; at(m, (BACK + FRONT) / 2, y);
    S.box(0, -.5, 0, w, .54, d, '#6f6a62'); L.quad([-w / 2, .045, d / 2], [w / 2, .045, d / 2], [w / 2, .045, -d / 2], [-w / 2, .045, -d / 2], '#ffffff', uv(CELL.deck));
    for (const [x, z, h] of [[-1, -1, 2.72], [1, -1, 2.72], [-1, 1, 3.12], [1, 1, 3.12]]) S.box(x * (w / 2 - .04), 0, z * (d / 2 - .04), .08, h, .08, STEEL);
    S.box(0, 3.02, d / 2 - .04, w, .1, .08, STEEL); S.box(0, 2.62, -d / 2 + .04, w, .1, .08, STEEL);
    const e = d / 2 + .45, b = -d / 2 - .12, yf = 3.24, yb = 2.74, r = w / 2 + .06;
    S.quad([-r, yf, e], [r, yf, e], [r, yb, b], [-r, yb, b], '#6d7472'); S.quad([-r, yf - .05, e], [-r, yb - .05, b], [r, yb - .05, b], [r, yf - .05, e], '#8d8a80'); S.quad([-r, yf - .05, e], [r, yf - .05, e], [r, yf, e], [-r, yf, e], '#59605f');
    for (let x = -r + .15; x < r; x += .42) { S.bar([x, yf + .012, e], [x, yb + .012, b], .022, '#79807d', 3); }
    S.box(0, .04, -d / 2 + .03, w - .1, 2.6, .05, '#4d5a55'); L.quad([-w / 2 + .06, .05, -d / 2 + .07], [w / 2 - .06, .05, -d / 2 + .07], [w / 2 - .06, 2.6, -d / 2 + .07], [-w / 2 + .06, 2.6, -d / 2 + .07], '#ffffff', uv(board));
    S.box(0, 2.5, d / 2 + .06, w - .12, .56, .07, '#2c2b29'); L.face(0, 2.52, d / 2 + .1, w - .2, .52, 0, uv(sign));
    // sign lamps on arms and the tube over the bench
    for (const x of [-w * .3, w * .3]) { S.bar([x, 3.06, d / 2 + .08], [x, 3.16, d / 2 + .4], .012, '#262626', 5); L.box(x, 3.09, d / 2 + .4, .34, .035, .06, '!#ffe2ae'); }
    S.box(0, 2.36, .55, w * .62, .05, .16, '#cfcfc8'); L.box(0, 2.335, .55, w * .6, .025, .05, '!#fff0d2'); for (const x of [-w * .27, w * .27]) S.bar([x, 2.4, .55], [x, 2.98, .55], .008, '#333333', 4);
    for (const x of ends) { S.box(x * (w / 2 - .03), .04, -.4, .04, 1.15, d - .9, '#5f6d66'); S.box(x * (w / 2 - .03), 1.19, -.4, .07, .04, d - .9, WOOD); }
    wall(s0, BACK, s1, BACK + .12, y + 2.7); if (ends.includes(-1)) wall(s0, BACK, s0 + .08, BACK + 2.8, y + 1.2); if (ends.includes(1)) wall(s1 - .08, BACK, s1, BACK + 2.8, y + 1.2);
    wall(s0, FRONT - .1, s0 + .1, FRONT, y + 3); wall(s1 - .1, FRONT - .1, s1, FRONT, y + 3);
  }
  const shelf = (x, y, z, w) => { L.box(x, y, z, w, .03, .3, WOOD); for (const e of [-1, 1]) L.bar([x + e * w * .42, y, z - .12], [x + e * w * .42, y - .16, z - .14], .012, STEEL, 4); };
  const bench = (x, z, w, d, h) => { L.box(x, h - .07, z, w, .07, d, '#94703f'); for (const a of [-1, 1]) for (const b of [-1, 1]) L.box(x + a * (w / 2 - .06), 0, z + b * (d / 2 - .06), .07, h - .07, .07, DARK); L.box(x, .2, z, w - .1, .03, d - .1, DARK); };
  const stool = (B, x, z, h, col = '#5a2f22') => { B.tube(x, h - .06, z, .17, .17, .06, col, 12); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; B.bar([x + Math.sin(a) * .1, h - .06, z + Math.cos(a) * .1], [x + Math.sin(a) * .17, 0, z + Math.cos(a) * .17], .014, STEEL, 5); } };

  // 1 the workshop
  const y1 = level(...BAYS[0], BACK, FRONT + .3); let m0 = (BAYS[0][0] + BAYS[0][1]) / 2; stall(...BAYS[0], y1, CELL.sign[0], CELL.tools, [-1]); const z = t => t - (BACK + FRONT) / 2, X = s => s - m0;
  at(m0, (BACK + FRONT) / 2, y1 + .045);
  bench(X(10.9), z(9.2), 2.5, .66, .82); wall(9.65, 8.87, 12.15, 9.53, y1 + .85);
  shelf(X(11.9), 1.5, z(6.55), 4.7); shelf(X(11.9), 1.88, z(6.55), 4.7);
  [['derby', '#1f1a18'], ['pump', '#8c1f1f'], ['boot', '#3a2a1e'], ['derby', '#a4632f']].forEach(([k, c], i) => pair(L, X(10.05 + i * 1.2), 1.53, z(6.56), .12, { kind: k, color: c }));
  [['boot', '#7a4a28'], ['derby', '#5a1f1b'], ['loafer', '#8a8175']].forEach(([k, c], i) => pair(L, X(10.6 + i * 1.25), 1.91, z(6.56), -.1, { kind: k, color: c }));
  pair(L, X(9.95), .82, z(9.25), .5, { kind: 'last', color: '#c69c63' }); pair(L, X(11.85), .82, z(9.2), -.6, { kind: 'last', color: '#b98a55' }); shoe(THREE, L, { kind: 'derby', color: '#8a4a2a', m: put(X(10.85), 1.02, z(9.12), Math.PI / 2, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI)) }); L.box(X(10.85), .82, z(9.12), .2, .1, .1, '#33373a');
  for (let i = 0; i < 6; i++) L.tube(X(11.25) + (i % 3) * .1, .82, z(9.08) + (i > 2 ? .12 : 0), .035, .035, .05, ['#8f2f22', '#1d1d1f', '#c98a3a'][i % 3], 8);
  L.box(X(10.35), .82, z(9.3), .26, .02, .2, '#d9d0ba'); L.bar([X(10.3), .85, z(9.2)], [X(10.55), .85, z(9.36)], .012, WOOD, 5);
  // iron foot for hammering, low stool, stitching machine, footprint board
  L.tube(X(13.3), 0, z(8.98), .15, .1, .05, '#2f3234', 10); L.tube(X(13.3), .05, z(8.98), .03, .025, .4, '#3b3f41', 8); L.box(X(13.3), .44, z(8.98), .085, .035, .2, '#4d5254'); wall(13.15, 8.86, 13.45, 9.1, y1 + .5);
  stool(L, X(13.3), z(8.33), .42);
  L.box(X(14.05), 0, z(6.95), .62, .74, .46, '#3a4644'); L.box(X(14.05), .74, z(6.95), .8, .04, .5, '#94703f'); L.box(X(14.25), .78, z(6.95), .13, .34, .16, '#26302e'); L.box(X(14.03), 1.05, z(6.95), .5, .1, .13, '#26302e'); L.box(X(13.82), .84, z(6.95), .07, .22, .1, '#26302e'); L.tube(X(13.82), .78, z(6.95), .035, .03, .07, '#7d8284', 8); { const g = new THREE.CylinderGeometry(.1, .1, .03, 14); L.geo(g, '#6d7173', put(X(14.36), 1.05, z(6.95), 0, 0, Math.PI / 2)); g.dispose(); } wall(13.65, 6.7, 14.45, 7.2, y1 + 1.1);
  L.box(X(10.9), -.02, z(10.55), .56, .05, .52, '#caa772'); L.box(X(10.9), .03, z(10.55), .46, .006, .44, '#ece4d0'); for (const e of [-1, 1]) L.box(X(10.9) + e * .1, .036, z(10.55), .09, .003, .27, '#b8a888');
  // finished pairs out at the front
  S.box(X(9.75), -.04, z(10.5), .8, .34, .34, DARK); S.box(X(9.75), -.04, z(10.2), .8, .62, .3, DARK); pair(L, X(9.55), .3, z(10.5), .15, { kind: 'derby', color: '~#4c1d14' }); pair(L, X(9.95), .3, z(10.5), -.1, { kind: 'pump', color: '~#7c1c1c' }); pair(L, X(9.55), .58, z(10.2), .1, { kind: 'boot', color: '~#26211f' }); pair(L, X(9.95), .58, z(10.2), 0, { kind: 'loafer', color: '~#a4632f' }); wall(9.35, 10.05, 10.15, 10.68, y1 + .6);

  // 2 leather, buckles and soles
  const y2 = level(...BAYS[1], BACK, FRONT + 1.2); m0 = (BAYS[1][0] + BAYS[1][1]) / 2; stall(...BAYS[1], y2, CELL.sign[1], CELL.leather, []); at(m0, (BACK + FRONT) / 2, y2 + .045);
  bench(X(18.2), z(9.2), 1.9, .6, .86); wall(17.25, 8.9, 19.15, 9.5, y2 + .9);
  for (let i = 0; i < 6; i++) soles(THREE, L, X(17.5 + i * .27), .86, z(9.2), .05 + rnd(i) * .1, ['#c69c63', '#2a2522', '#8b5a34'][i % 3], .1 * (i - 2));
  for (let i = 0; i < 9; i++) { const r = .05 + rnd(i + 20) * .035, h = 1.15 + rnd(i + 30) * .35; L.tube(X(15 + (i % 5) * .24 + rnd(i) * .05), .02, z(6.7 + Math.floor(i / 5) * .24), r, r, h, HIDE[i % 8], 9); }
  // the rack at the kerb: rolls on three rails
  const rk = z(10.75), y9 = -.045; for (const x of [15.1, 16.75]) { S.box(X(x), y9, rk - .3, .05, 1.5, .05, STEEL); S.box(X(x), y9, rk + .3, .05, .62, .05, STEEL); S.bar([X(x), 1.44, rk - .3], [X(x), .58, rk + .3], .025, STEEL, 5); }
  for (let r = 0; r < 4; r++) { const k = r / 3, y = 1.34 - k * .8, zz = rk - .24 + k * .56; S.bar([X(15), y, zz], [X(16.85), y, zz], .018, STEEL, 5); const a = .075 + rnd(r + 3) * .03; lying(L, X(15.9) + rnd(r) * .1, y + a + .02, zz + .05, a, 1.5 + rnd(r + 8) * .3, '~' + HIDE[(r * 3 + 1) % 8], 0, 10); if (r < 3) lying(L, X(15.93), y + a + .09, zz + .19, .06, 1.4, '~' + HIDE[(r * 5 + 2) % 8], .02, 9); }
  wall(15, 10.35, 16.9, 11.15, y2 + 1.4);

  // 3 the old master's room: lasts up to the roof
  const y3 = level(...BAYS[2], BACK, FRONT); m0 = (BAYS[2][0] + BAYS[2][1]) / 2; stall(...BAYS[2], y3, CELL.sign[2], CELL.old, [1]); at(m0, (BACK + FRONT) / 2, y3 + .045);
  for (const h of [.5, .9]) { shelf(X(21.3), h, z(6.58), 2.9); for (let i = 0; i < 6; i++) shoe(THREE, L, { kind: 'last', color: ['#c69c63', '#a97c4c', '#d2b07a', '#8f6a40'][(i + h * 10) % 4 | 0], L: .28 + rnd(i) * .03, left: i % 2 > 0, m: put(X(20.1 + i * .47), h + .015, z(6.6), (rnd(i + h * 9) - .5) * .4) }); }
  bench(X(23.3), z(9.1), 1.7, .62, .74); wall(22.45, 8.8, 24.15, 9.4, y3 + .78); L.box(X(23.7), .74, z(9.1), .3, .3, .22, '#6b4a2c'); shoe(THREE, L, { kind: 'loafer', color: '#5a1f1b', m: put(X(23.1), .74, z(9.12), 1.2) }); L.tube(X(22.75), .74, z(9.15), .045, .045, .1, '#b9b4a6', 9); lying(L, X(23.4), .8, z(8.95), .05, .4, '#a4632f', .5);
  stool(L, X(21.2), z(9.0), .45); stool(L, X(22), z(8), .45, '#3c3a36'); wall(20.95, 6.4, 21.5, 6.8, y3 + 1); // an empty rack for the roll
  S.box(X(20.1), 0, z(9.3), .5, .32, .4, DARK); lying(S, X(20.1), .4, z(9.24), .075, .85, HIDE[1]); wall(19.75, 9.05, 20.5, 9.55, y3 + .5);

  // the roaster: brick counter, drum, sacks
  const yr = level(...ROAST, BACK, FRONT); m0 = (ROAST[0] + ROAST[1]) / 2; stall(...ROAST, yr, CELL.sign[3], CELL.coffee, [-1, 1]); at(m0, (BACK + FRONT) / 2, yr + .045);
  const br = uv(CELL.brick), cx = X(5.6), cz = z(9.25); for (const [a, b] of [[[-1.45, .33], [1.45, .33]], [[1.45, .33], [1.45, -.27]], [[-1.45, -.27], [-1.45, .33]]]) L.quad([cx + a[0], 0, cz + a[1]], [cx + b[0], 0, cz + b[1]], [cx + b[0], .95, cz + b[1]], [cx + a[0], .95, cz + a[1]], '#ffffff', [br[0], br[1], br[0] + (br[2] - br[0]) * (a[1] === b[1] ? 1 : .24), br[3]]); L.box(cx, .95, cz, 3, .05, .68, '#6d5034'); wall(4.12, 8.93, 7.08, 9.6, yr + 1);
  L.box(cx + .95, 1, cz - .02, .56, .4, .42, '#a9aba9'); L.box(cx + .95, 1.4, cz - .02, .6, .04, .46, '#33373a'); for (const e of [-.12, .12]) { L.tube(cx + .95 + e, 1.12, cz + .24, .03, .03, .06, '#33373a', 8); } for (let i = 0; i < 4; i++) L.tube(cx + .72 + i * .15, 1.44, cz, .04, .045, .16, '#eee7da', 9); L.face(cx - .9, 1.0, cz + .2, .56, .35, 0, uv(CELL.menu)); L.box(cx - .9, 1, cz + .17, .6, .38, .03, DARK);
  for (let i = 0; i < 3; i++) { L.tube(cx - .35 + i * .2, 1, cz - .05, .06, .06, .2, '#dfe3dd', 9); L.tube(cx - .35 + i * .2, 1.01, cz - .05, .052, .052, .13, '#4a2c1a', 9); }
  { const x = X(3.35), q = z(7.9); L.box(x, 0, q, .8, .62, .5, '#2f3a38'); lying(L, x, .95, q, .33, .72, '#4a5553', 0, 16); lying(L, x + .4, .95, q, .27, .08, '#b08a4a', 0, 16); L.tube(x - .05, 1.24, q, .07, .24, .34, '#b08a4a', 14); L.tube(x - .22, 1.2, q - .16, .06, .06, 1.35, '#8f9492', 9); L.tube(x + .68, .5, q + .1, .36, .36, .1, '#8f9492', 16); L.tube(x + .68, .6, q + .1, .33, .33, .012, '#5a3620', 16); L.tube(x + .68, 0, q + .1, .05, .05, .5, STEEL, 7); wall(2.9, 7.6, 4.4, 8.4, yr + 1.2); }
  for (const [x, q, r, h] of [[2.95, 10.32, .1, .62], [3.5, 10.36, -.2, .5]]) { const o = put(X(x), 0, z(q), r), g = new THREE.CylinderGeometry(.235, .25, h, 10); S.geo(g, '#a08457', o.clone().multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0))); g.dispose(); const e = new THREE.TorusGeometry(.215, .04, 5, 10); S.geo(e, '#b59868', o.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, h, 0))); e.dispose(); S.tube(X(x), h - .02, z(q), .2, .12, .05, '#4a2c1a', 10); S.box(X(x) + Math.sin(r) * .24, h * .35, z(q) + Math.cos(r) * .24, .2, .16, .02, '#e6dcc4', r); } wall(2.7, 10.1, 3.85, 10.65, yr + .5);

  // behind the stalls: shoe boxes stacked on a shelf, posters
  const yb = level(9, 24, 5.6, BACK); at(0, 0, yb); for (const h of [.42, 1.0]) S.box(14.6, h, 6.02, 5, .03, .36, WOOD); for (const x of [12.2, 14.6, 17]) S.box(x, 0, 6.02, .04, 1.5, .36, DARK);
  for (let i = 0; i < 16; i++) { const x = 12.42 + (i % 8) * .6, h = i > 7 ? 1.03 : .45, k = 1 + Math.floor(rnd(i) * 3); for (let j = 0; j < k; j++) S.box(x, h + j * .125, 6.02, .32, .12, .2, ['#b7a78a', '#8f3a28', '#dcd5c5', '#3e4a4f'][(i + j * 3) % 4], (rnd(i + j) - .5) * .12); } wall(12.1, 5.82, 17.1, 6.3, yb + 1.5);
  L.face(10.6, 1.05, 6.24, .8, .8, Math.PI, uv(CELL.posterA)); L.face(18.8, 1.05, 6.24, .8, .8, Math.PI, uv(CELL.posterB)); L.face(21, 1.05, 6.24, .8, .8, Math.PI, uv(CELL.posterA));

  // the big shoe on its plinth
  const { s, t, L: BL, turn } = BIG, y4 = Math.min(H(s - 2, t), H(s + 2, t), H(s, t - 1), H(s, t + 1)); at(s, t, y4, turn); S.box(0, -.3, 0, 2, .62, 4.9, '#7d7972'); S.box(0, .32, 0, 1.86, .05, 4.76, '#8d8981'); shoe(THREE, L, { kind: 'derby', L: BL, color: '~#7a1e19', sole: '~#241712', lining: '~#b08a5e', fine: true, m: put(0, .37, 0) }); shoe(THREE, S, { kind: 'last', L: BL * .93, color: '#7a1e19', m: put(0, .4, 0).multiply(M.makeScale(.9, .55, 1)) }); // the second one is inside and only throws the shadow
  for (const e of [1, -1]) L.face(e * 1.004, .04, .2, 1.55, .26, e * Math.PI / 2, uv(CELL.plinth)); L.face(0, .04, 2.454, 1.4, .24, 0, uv(CELL.plinth));
  for (const [x, q] of [[1.25, 1.5], [-1.25, 1.5], [1.25, -1.4]]) { S.tube(x, -.05, q, .07, .07, .14, '#2b2d2e', 8); L.tube(x, .09, q, .055, .055, .012, '#fff0d2', 8); }
  { const c = Math.cos(turn), n = Math.sin(turn), p = [[-1, -2.45], [1, -2.45], [1, 2.45], [-1, 2.45]].map(([a, b]) => [wx(s + a * c + b * n, t - a * n + b * c), wz(s + a * c + b * n, t - a * n + b * c)]), Xs = p.map(q => q[0]), Zs = p.map(q => q[1]); solids.push({ pts: new Float32Array(p.flat()), x0: Math.min(...Xs), x1: Math.max(...Xs), z0: Math.min(...Zs), z1: Math.max(...Zs), top: y4 + 1.6 }); }
  // benches shaped like loafers
  BENCHES.forEach(([a, b, r], i) => { const y = H(a, b); at(a, b, y, Math.PI / 2 + r); shoe(THREE, S, { kind: 'loafer', L: 2.2, color: ['#a3743f', '#3f5560'][i], sole: '#2b211a', trim: ['#7d5227', '#2c3f49'][i], lining: '#c9a878', fine: true, m: put(0, -.02, 0) }); S.box(0, .3, -.56, .37, .13, .66, '#94703f'); const c = Math.cos(Math.PI / 2 + r), n = Math.sin(Math.PI / 2 + r), p = [[-.27, -1.1], [.27, -1.1], [.35, 1.05], [-.35, 1.05]].map(([u, v]) => [wx(a + u * c + v * n, b - u * n + v * c), wz(a + u * c + v * n, b - u * n + v * c)]), Xs = p.map(q => q[0]), Zs = p.map(q => q[1]); solids.push({ pts: new Float32Array(p.flat()), x0: Math.min(...Xs), x1: Math.max(...Xs), z0: Math.min(...Zs), z1: Math.max(...Zs), top: y + .5 }); });

  // shoe-shine stand: two high chairs under a tin roof
  const ys = level(38.2, 41.4, 8, 10); at(39.8, 9, ys); S.box(0, -.3, -.1, 3, .62, 1.3, '#4a5650'); L.box(0, .32, -.1, 3.04, .04, 1.34, '~#6f7a73'); S.box(0, 0, -.72, 3, 2.35, .04, '#3d4d45'); L.box(0, .36, -.69, 2.9, 1.95, .03, '~#55695f'); for (const e of [-1, 1]) { S.box(e * 1.47, 0, .5, .06, 2.4, .06, STEEL); S.box(e * 1.47, .3, -.1, .04, .8, 1.2, '#3d4d45'); } S.box(0, 2.38, -.05, 3.3, .06, 1.8, '#5d6a64'); S.box(0, 2.1, .82, 3.2, .34, .05, '#26352e'); L.face(0, 2.11, .85, 1.02, .32, 0, uv(CELL.shine)); L.box(0, 2.34, .3, 2.2, .03, .06, '!#fff0d2');
  for (const x of [-.72, .72]) { L.box(x, .36, -.3, .6, .36, .52, '#2b2622'); L.box(x, .72, -.3, .56, .09, .5, '~#6d2a22'); L.box(x, .8, -.54, .56, .62, .09, '~#6d2a22'); for (const e of [-1, 1]) L.box(x + e * .32, .72, -.28, .06, .22, .5, '#33291f'); for (const e of [-.11, .11]) { L.tube(x + e, .36, .32, .04, .025, .14, '#b08a4a', 8); L.box(x + e, .5, .32, .08, .025, .24, '#b08a4a'); } stool(S, x, 1.42, .34, '#333333'); }
  for (let i = 0; i < 5; i++) L.tube(-.2 + i * .1, .36, .42, .035, .035, .04, ['#8f2f22', '#1d1d1f', '#c98a3a', '#d9cba8', '#3c2618'][i], 9);
  shoe(THREE, L, { kind: 'derby', color: '#2a1712', m: put(.61, .525, .32) }); shoe(THREE, L, { kind: 'derby', color: '#2a1712', left: true, m: put(.83, .525, .32) }); wall(38.3, 8.2, 41.3, 9.56, ys + 2.4);

  // where the rolls come in, and the sign towards the street
  const yp = H(.9, 13.4); at(.9, 13.4, yp); for (const x of [-.5, 0, .5]) S.box(x, 0, 0, .1, .1, 1, '#9b7b50'); for (let i = 0; i < 5; i++) S.box(0, .1, -.42 + i * .21, 1.2, .022, .14, '#a98659'); for (let i = 0; i < 6; i++) { const r = i > 2 ? 1 : 0; lying(S, .02 * i, .21 + r * .17, -.28 + (i % 3) * .24 + r * .1, .09, 1.35, HIDE[(i * 3) % 8], .02 * i, 10); } wall(.3, 12.9, 1.5, 13.9, yp + .5);
  const yw = H(42.4, 12.2); at(42.4, 12.2, yw, Math.PI / 2); S.box(0, 0, 0, .09, 2.75, .09, STEEL); S.box(0, 2.1, 0, 1.52, .3, .06, '#4d1d14'); L.face(0, 2.12, .034, 1.48, .26, 0, uv(CELL.way)); L.face(0, 2.12, -.034, 1.48, .26, Math.PI, uv(CELL.way)); wall(42.33, 12.13, 42.47, 12.27, yw + 2.7);
  // bulbs from the stalls to the poles
  const yl = H(20, 14.5); for (const s of [12, 25]) { at(s, 15.2, yl - .1); S.tube(0, 0, 0, .05, .035, 3.7, STEEL, 7); S.tube(0, 0, 0, .2, .2, .18, '#6f6a62', 10); wall(s - .1, 15.1, s + .1, 15.3, yl + 3.5); }
  at(0, 0, yl); const line = (a, b, n) => { let p = a; for (let i = 1; i <= n; i++) { const k = i / n, q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * .38, a[2] + (b[2] - a[2]) * k]; S.bar(p, q, .007, '#222222', 3); if (i < n) L.ball(q[0], q[1] - .05, q[2], .042, '!#ffd38c', 4); p = q; } };
  line([9.2, 3.1, 10.2], [12, 3.55, 15.2], 8); line([12, 3.55, 15.2], [19.6, 3.1, 10.2], 11); line([19.6, 3.1, 10.2], [25, 3.55, 15.2], 9);

  // painted pillars under the viaduct and the wall across the lane: pictures a finger off the concrete
  L.at(null); pillars.forEach(([x, zz, y, yaw, w], i) => L.face(x, y, zz, w, w * 1.34, yaw, uv(CELL.pillar[i % 4]))); if (mural) L.face(mural[0], mural[2], mural[1], mural[4], mural[4] / 8.26, mural[3], uv(CELL.mural));
  return { S, L, solids, y: { shop: y1 + .045, hide: y2 + .045, old: y3 + .045, roast: yr + .045, shine: ys, pallet: yp, big: y4 }, colours: colours.map(c => c.css), glow };
}
export function pictures(THREE, colours, low, glow) {
  const make = (px, f) => { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / 1024, px / 1024); f(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return [make(low ? 1024 : 1536, draw), make(low ? 512 : 1024, g => glow(g, colours))];
}
export function hammer(THREE) { const S = shapes(THREE); S.bar([0, 0, -.05], [0, 0, .24], .012, '#7a5230', 7); S.box(0, -.055, .24, .026, .10, .028, '#54585b'); S.tube(0, -.075, .24, .021, .017, .025, '#63686b', 10); S.box(0, .04, .24, .03, .012, .05, '#54585b'); return S.geometry(); }
export function roll(THREE) { const S = shapes(THREE), g = new THREE.CylinderGeometry(.09, .09, 1.3, 16); S.geo(g, '#a4632f', new THREE.Matrix4().makeRotationZ(Math.PI / 2)); g.dispose(); for (const x of [-.4, .4]) { const b = new THREE.CylinderGeometry(.092, .092, .03, 16); S.geo(b, '#d8cdb8', new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, 0, 0)); b.dispose(); } return S.geometry(); }
export function onePair(THREE, kind) { const S = shapes(THREE); shoe(THREE, S, { kind, color: '#ffffff', sole: '#3a2a1e', lining: '#c9a878', fine: true }); return S.geometry(); }

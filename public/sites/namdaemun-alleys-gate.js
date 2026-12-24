// The ground around Sungnyemun: the paved walk to the arch with its low fence, the city wall on both sides, the board, the two dragons on
//   the vault, the drum, and the guards with their change. The gate itself is the game's surveyed model.
//   Wall: 16 m to the west and 53 m to the east were rebuilt (https://mediahub.seoul.go.kr/archives/1282854). The model has 10 m and 14 m of it. The west
//   is completed here; the east gets 22 m more, bent along the pavement, because today's road runs where the rest stands (simplified).
//   Fence, walk, flags, drum place and uniforms are estimates; the thick floor stones are the Ganghwa ones (https://weekly.khan.co.kr/article/201305061638031).
import { gateOpen, visitHours, onGuard, round, ROUNDS, march, clock } from './namdaemun-alleys-rules.js';
const { sin, cos, abs, atan2, hypot, max, min, PI, floor } = Math;
const rnd = n => { const x = sin(n * 91.7 + 3.3) * 43758.5453; return x - floor(x); };
const F = (n, w = 700) => `${w} ${n}px "Noto Serif KR","Noto Sans KR",serif`;
const GX = -238.2, GZ = 723.4, V = 1.15;
const WALK = [[GX, 743.5], [GX, 752], [-237.4, 760], [-234.6, 768], [-229.4, 775.5], [-222, 781.5], [-215.6, 785.5]];
const POSTS = [[-242.4, 733.1], [-244.9, 733.1], [-234, 733.1], [-231.5, 733.1]], REST = [[-246, 712.4], [-247.4, 712.4], [-248.8, 712.4], [-250.2, 712.4]], LEAD = [-244.2, 711.6];
const DRUM = [-249.6, 734.2], STAND = [-229.4, 733.3], BOARD = [-234.6, 746.6];

/** a surface turned round the y axis from [radius, height] points, bottom first (the game's three.js has no LatheGeometry) */
function turned(T, pts, n) {
  const p = [], m = [], ix = [], N = pts.map((_, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[1] - a[1], b[0] - a[0]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
  for (const [i, [r, y]] of pts.entries()) for (let k = 0; k <= n; k++) { const s = sin(k / n * 2 * PI), c = cos(k / n * 2 * PI); p.push(r * s, y, r * c); m.push(N[i][0] * s, N[i][1], N[i][0] * c); if (i && k) { const q = i * (n + 1) + k, o = q - n - 1; ix.push(o - 1, o, q, o - 1, q, q - 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(m, 3)); g.setIndex(ix); return g;
}

export function createGate(kit, net) {
  const { THREE: T, st } = kit, off = [];
  let shape = null, mesh = null, state = 0, shown = false, openEnd = 0, allEnd = 0, open = null, shut = null, suit = null, coats = null, far = 1e9;
  const crew = [], M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), A = new T.Vector3(), B = new T.Vector3(), step = { x: 0, z: 0, yaw: 0, walk: false, done: false };
  let change = -1, seen = null, ride = null;

  function* pictures(s) {
    const stone = (c, w, h, tone, rows, k) => {
      c.fillStyle = '#857b6b'; c.fillRect(0, 0, w, h); const rh = h / rows;
      for (let r = 0; r < rows; r++) for (let x = -w * rnd(r + k) * .3, i = 0; x < w; i++) { const l = w * (.22 + .2 * rnd(r * 7 + i + k)), v = (rnd(r * 11 + i * 3 + k) - .5) * 26, [a, b, d] = tone; c.fillStyle = `rgb(${a + v},${b + v},${d + v * .8})`; c.fillRect(x + 1, r * rh + 1, l - 2, rh - 2); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 1, r * rh + 1, l - 2, 2); c.fillStyle = 'rgba(40,30,20,.16)'; c.fillRect(x + 1, (r + 1) * rh - 4, l - 2, 3); x += l; }
      for (let i = 0; i < w * h / 34; i++) { c.fillStyle = i & 1 ? 'rgba(255,250,240,.13)' : 'rgba(50,40,30,.12)'; c.fillRect(rnd(i) * w, rnd(i * 3) * h, 2, 2); }
    };
    const C = {};
    C.wall = s.cell(256, 256, (c, w, h) => { stone(c, w, h, [203, 191, 170], 6, 1); c.fillStyle = 'rgba(70,72,50,.12)'; for (let i = 0; i < 12; i++) c.fillRect(rnd(i) * w, 0, 14 * rnd(i * 5), h * rnd(i * 3)); });
    C.slab = s.cell(256, 256, (c, w, h) => { c.fillStyle = '#8f897d'; c.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) { let x = -rnd(r * 5) * 40; const y = r * h / 5; for (let i = 0; x < w; i++) { const l = 44 + 50 * rnd(r * 9 + i), v = (rnd(r * 3 + i * 7) - .5) * 30; c.fillStyle = `rgb(${184 + v},${177 + v},${163 + v})`; c.beginPath(); const j = k => (rnd(r * 31 + i * 17 + k) - .5) * 7; c.moveTo(x + 3 + j(1), y + 3 + j(2)); c.lineTo(x + l - 2 + j(3), y + 3 + j(4)); c.lineTo(x + l - 2 + j(5), y + h / 5 - 2 + j(6)); c.lineTo(x + 3 + j(7), y + h / 5 - 2 + j(8)); c.fill(); x += l; } } for (let i = 0; i < 2400; i++) { c.fillStyle = i & 1 ? 'rgba(255,255,255,.12)' : 'rgba(40,36,30,.12)'; c.fillRect(rnd(i) * w, rnd(i * 3) * h, 2, 2); } });
    yield;
    // Two dragons among clouds, as on the boards of the vault
    const dragons = (c, w, h) => {
      c.fillStyle = '#24566a'; c.fillRect(0, 0, w, h);
for (let i = 0; i < 30; i++) { const x = rnd(i) * w, y = rnd(i * 3) * h, r = 9 + 9 * rnd(i * 7), q = ['#d98a6a', '#8fb8a8', '#e3c07a', '#efe2cd'][i % 4]; for (const [k, z] of [[1, '#1c3f4d'], [.82, q], [.42, '#f3ead6']]) { c.fillStyle = z; for (let e = -2; e < 3; e++) { c.beginPath(); c.ellipse(x + e * r * .85, y + abs(e) * r * .28, r * k, r * k * .72, 0, 0, 7); c.fill(); } } c.strokeStyle = '#1c3f4d'; c.lineWidth = 1.4; for (let e = -1; e < 2; e++) { c.beginPath(); c.arc(x + e * r * .85, y, r * .3, 0, 4.6); c.stroke(); } }
      const dragon = (x0, y0, dir, body, belly) => {
        const P = []; for (let i = 0; i <= 90; i++) { const u = i / 90; P.push([x0 + dir * u * w * .43, y0 + sin(u * 9.2) * h * .23 * (1 - u * .35), 19 * (1 - u * .82) + 3]); }
        for (const [k, col] of [[1.3, '#221c18'], [1.08, body], [.52, belly]]) { c.strokeStyle = col; c.lineCap = 'round'; for (let i = 1; i < P.length; i++) { c.lineWidth = P[i][2] * 2 * k; c.beginPath(); c.moveTo(P[i - 1][0], P[i - 1][1]); c.lineTo(P[i][0], P[i][1]); c.stroke(); } }
        for (let i = 4; i < 88; i += 3) { const [x, y, r] = P[i]; c.strokeStyle = 'rgba(20,16,12,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r * .9, -1, 1.8); c.stroke(); c.fillStyle = '#c8402c'; c.beginPath(); c.moveTo(x - 5, y - r); c.lineTo(x, y - r - 9); c.lineTo(x + 5, y - r); c.fill(); }
        for (const i of [22, 58]) for (const q of [-1, 1]) { const [x, y, r] = P[i]; c.strokeStyle = body; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + q * 20, y + r + 18); c.lineTo(x + q * 34, y + r + 12); c.stroke(); c.strokeStyle = '#f4ecd8'; c.lineWidth = 3; for (let e = -1; e < 2; e++) { c.beginPath(); c.moveTo(x + q * 34, y + r + 12); c.lineTo(x + q * 44, y + r + 12 + e * 8); c.stroke(); } }
        const [hx, hy] = P[0], d = -dir; c.fillStyle = '#221c18'; c.beginPath(); c.ellipse(hx + d * 12, hy, 36, 27, 0, 0, 7); c.fill(); c.fillStyle = body; c.beginPath(); c.ellipse(hx + d * 8, hy - 2, 29, 22, 0, 0, 7); c.ellipse(hx + d * 32, hy + 4, 20, 13, 0, 0, 7); c.fill();
        c.fillStyle = '#c8402c'; c.beginPath(); c.ellipse(hx + d * 34, hy + 12, 15, 5, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(hx + d * 16, hy - 9, 7, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(hx + d * 18, hy - 9, 3, 0, 7); c.fill();
        c.strokeStyle = '#f0e2bf'; c.lineWidth = 5; for (const q of [0, 9]) { c.beginPath(); c.moveTo(hx - d * (2 + q), hy - 18); c.quadraticCurveTo(hx - d * 26, hy - 38, hx - d * (36 + q), hy - 30); c.stroke(); } c.strokeStyle = '#e8c86a'; c.lineWidth = 2.5; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(hx + d * 44, hy + 2); c.quadraticCurveTo(hx + d * 66, hy + q * 24, hx + d * 58, hy + q * 40); c.stroke(); }
      };
      dragon(w * .54, h * .3, 1, '#d9a62e', '#f4e0a0'); dragon(w * .46, h * .7, -1, '#3f7fae', '#cfe4ea');
      const G = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 26); G.addColorStop(0, '#fff'); G.addColorStop(.4, '#f3b34a'); G.addColorStop(1, 'rgba(200,60,30,0)'); c.fillStyle = G; c.fillRect(w / 2 - 26, h / 2 - 26, 52, 52);
      c.strokeStyle = 'rgba(20,20,20,.35)'; c.lineWidth = 1; for (let y = h / 7; y < h; y += h / 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    };
    C.dragon = s.cell(512, 330, dragons, (c, w, h) => { dragons(c, w, h); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, w, h); });
    yield;
    C.leaf = s.cell(200, 256, (c, w, h) => { c.fillStyle = '#5f231b'; c.fillRect(0, 0, w, h); for (let y = 0; y < 12; y++) { c.fillStyle = y & 1 ? '#3c3d40' : '#46474a'; c.fillRect(0, y * h / 12 + 1, w, h / 12 - 2); for (let x = 0; x < 9; x++) { c.fillStyle = '#1e1f22'; c.beginPath(); c.arc(12 + x * 22, y * h / 12 + 11, 4.6, 0, 7); c.fill(); c.fillStyle = '#84878c'; c.beginPath(); c.arc(11 + x * 22, y * h / 12 + 9.5, 1.8, 0, 7); c.fill(); } } });
    const face = (c, w, h) => {
      c.fillStyle = '#3a352f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2ecdd'; c.fillRect(8, 8, w - 16, h - 16); c.fillStyle = '#7a2318'; c.fillRect(8, 8, w - 16, 44); c.fillStyle = '#fff4d8'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = F(30, 900); c.fillText('숭례문 崇禮門', 22, 31); c.font = F(15); c.textAlign = 'right'; c.fillText('국보', w - 22, 32); c.textAlign = 'left'; c.fillStyle = '#2b2723'; c.font = F(15, 600);
      ['한양도성의 남쪽 정문. 1398년 완공.', '돌로 쌓은 문 위에 두 층의 문루를 올렸다.', '2008년 화재로 문루가 불타 5년 동안', '전통 재료와 연장으로 복구해', '2013년 5월 다시 문을 열었다.'].forEach((t, i) => c.fillText(t, 22, 76 + i * 23));
      c.fillStyle = '#4c5a55'; const x = w - 78, y = 178; c.fillRect(x - 40, y, 80, 18); c.fillStyle = '#f2ecdd'; c.beginPath(); c.arc(x, y + 12, 8, PI, 0); c.fill(); c.fillRect(x - 8, y + 12, 16, 6); c.fillStyle = '#2d3a44'; for (const [q, r] of [[-3, 40], [-19, 33]]) { c.beginPath(); c.moveTo(x - r, y + q); c.quadraticCurveTo(x, y + q - 7, x + r, y + q); c.lineTo(x + r - 12, y + q - 9); c.lineTo(x - r + 12, y + q - 9); c.fill(); c.fillRect(x - r + 14, y + q, r * 2 - 28, 5); }
    };
    yield;
    C.board = s.cell(336, 216, face, (c, w, h) => { face(c, w, h); c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(0, 0, w, h); });
    C.skin = s.cell(96, 96, (c, w, h) => { c.fillStyle = '#e8d9b8'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); for (const [q, k] of [['#c5362a', 0], ['#2a57a0', PI]]) { c.fillStyle = q; c.beginPath(); c.arc(0, 0, 26, k, k + PI); c.arc((k ? 1 : -1) * 13, 0, 13, k + PI, k, !0); c.fill(); c.beginPath(); c.arc((k ? -1 : 1) * 13, 0, 13, 0, 7); c.fill(); } c.strokeStyle = '#6d2a1c'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.stroke(); });
    C.flag = ['#b3261e', '#2a4f93', '#e2b23a', '#f1ece0'].map((q, i) => s.cell(64, 96, (c, w, h) => { c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = i === 3 ? '#b3261e' : '#f2e3b8'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = i === 2 || i === 3 ? '#7a1f16' : '#f6e8c4'; c.font = F(38, 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(['守', '門', '崇', '禮'][i], w / 2, h / 2 + 2); }));
    C.lamp = s.cell(16, 16, (c, w, h) => { c.fillStyle = '#f5ecd2'; c.fillRect(0, 0, w, h); }, (c, w, h) => { c.fillStyle = '#ffd99a'; c.fillRect(0, 0, w, h); });
    return C;
  }

  function* build() {
    const s = shape = new kit.Shape(T, { w: 1024, h: 1024 }), C = yield* pictures(s), gy = kit.ground, solids = []; yield;
    // paving: a strip that follows the ground. left, right: offsets from the line; every corner lies on the terrain
    const LIFT = .07, P = (x, z) => [x, gy(x, z) + LIFT, z];
    const strip = (L, half, n) => {
      const N = L.map((p, i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
      for (let i = 1; i < L.length; i++) for (let j = 0; j < n; j++) { const o0 = -half + j * 2 * half / n, o1 = o0 + 2 * half / n, q = (k, o) => P(L[k][0] + N[k][0] * o, L[k][1] + N[k][1] * o); s.quad(q(i - 1, o1), q(i, o1), q(i, o0), q(i - 1, o0), { cell: C.slab, normal: [0, 1, 0], color: 0xcdc6b9 }); }
      return N;
    };
    const fine = []; for (let i = 1; i < WALK.length; i++) { const a = WALK[i - 1], b = WALK[i], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = i > 1 ? 1 : 0; k <= n; k++) fine.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const N = strip(fine, 2.4, 2); yield;
    for (let x = -252; x < -224.5; x += 2) for (let z = 730; z < 743.4; z += 2) s.quad(P(x, z + 2), P(x + 2, z + 2), P(x + 2, z), P(x, z), { cell: C.slab, normal: [0, 1, 0], color: 0xcdc6b9 });
    yield;
    // kerb and the knee high fence beside the walk, open where one steps onto the grass
    const post = (x, z) => s.box(x, gy(x, z) - .1, z, .06, .66, .06, { color: 0x3a3d40 }), rail = (a, b) => { for (const h of [.28, .5]) s.bar([a[0], gy(...a) + h, a[1]], [b[0], gy(...b) + h, b[1]], .02, { sides: 3, color: 0x4a4e52 }); };
    const line = Q => { for (let i = 0; i < Q.length; i++) { post(...Q[i]); if (i) rail(Q[i - 1], Q[i]); } };
    for (const sd of [-1, 1]) { const Q = fine.map((p, i) => [p[0] + N[i][0] * 2.62 * sd, p[1] + N[i][1] * 2.62 * sd]); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]); s.box(m[0], min(gy(...a), gy(...b)) - .1, m[1], l + .05, .24 + Math.abs(gy(...a) - gy(...b)), .16, { yaw: atan2(-(b[1] - a[1]), b[0] - a[0]), color: 0x9d9688 }); } line(Q.slice(1, 8)); line(Q.slice(10, Q.length - 1)); }
    line([[-251.6, 744], [-249, 744], [-246.4, 744], [-243.8, 744]]); line([[-232.6, 744], [-230, 744], [-227.4, 744], [-224.6, 744]]); yield;
    // the wall: big stones below, a parapet with a stone cap above, stepping down to a cut end
    const wall = (a, b, h, th, cap = 1) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = min(gy(...a), gy(...b), gy(x, z)) - .5, yaw = atan2(-(b[1] - a[1]), b[0] - a[0]), top = h - y;
      s.box(x, y, z, l + .02, top, th, { yaw, cell: C.wall, tile: 3, color: 0xeadfcc });
      if (cap) { const c = sin(yaw), d = cos(yaw), o = (th / 2 - .35) * cap; s.box(x + c * o, h, z + d * o, l, .85, .6, { yaw, cell: C.wall, tile: 2.6 }); s.box(x + c * o, h + .85, z + d * o, l + .06, .16, .82, { yaw, color: 0xaaa294, skip: '' }); }
      solids.push({ x, z, w: l, d: th, yaw, y0: y - 1, y1: h + (cap ? 1 : 0) });
    };
    wall([-269.4, 722.6], [-266.4, 722.6], 48.2, 4.6); wall([-266.4, 722.6], [-263.3, 722.6], 49.2, 5.2);
    const E = [[-211, 725.4], [-211.1, 729.4], [-211.7, 733.6], [-212.6, 737.6], [-213.7, 741.4], [-214.9, 745]], H = [50, 49.6, 49.1, 48.5, 47.4]; for (let i = 1; i < E.length; i++) wall(E[i - 1], E[i], H[i - 1], 2.6, 1); wall(E[5], [-215.4, 746.4], 46.6, 2.4, 0); yield;
    // two dragons under the vault: the model's arch springs 3 m up and is 4.5 m wide; the painting hangs 5 cm below it
    const AR = [[-2.3, 3.27], [-1.8, 3.84], [-1.3, 4.18], [-.8, 4.38], [-.3, 4.48], [.2, 4.49], [.7, 4.39], [1.2, 4.19], [1.7, 3.86], [2.2, 3.3]], ay = 45.79 + 1.5 - .06, Z0 = 718.6, Z1 = 724.6, D = C.dragon;
    for (let i = 1; i < AR.length; i++) { const u = k => D[0] + (D[2] - D[0]) * k, f = k => (AR[k][0] + 2.3) / 4.5, a = AR[i - 1], b = AR[i], v0 = D[1] + (D[3] - D[1]) * f(i - 1), v1 = D[1] + (D[3] - D[1]) * f(i), k = s.p.length / 3; s.quad([GX + a[0], ay + a[1], Z0], [GX + b[0], ay + b[1], Z0], [GX + b[0], ay + b[1], Z1], [GX + a[0], ay + a[1], Z1]); [[0, v0], [0, v1], [1, v1], [1, v0]].forEach(([p, v], j) => { s.u[(k + j) * 2] = u(p); s.u[(k + j) * 2 + 1] = v; }); }
    // information board, turned to the walk
    { const [x, z] = BOARD, y = gy(x, z), yaw = -PI / 2, c = cos(yaw), n = sin(yaw), q = (a, h, b) => [x + a * c + b * n, y + h, z - a * n + b * c]; for (const a of [-.62, .62]) s.box(...q(a, -.2, -.05), .09, 1.05, .22, { yaw, color: 0x77716a }); s.quad(q(-.85, .78, .3), q(.85, .78, .3), q(.85, 1.28, -.32), q(-.85, 1.28, -.32), { cell: C.board }); s.quad(q(.85, .74, .3), q(-.85, .74, .3), q(-.85, 1.24, -.32), q(.85, 1.24, -.32), { color: 0x4a443d }); s.quad(q(-.85, .74, .3), q(.85, .74, .3), q(.85, .78, .3), q(-.85, .78, .3), { color: 0x4a443d }); solids.push({ x, z, w: 1.7, d: .6, yaw, y0: y, y1: y + 1.1 }); }
    // drum on its stand, flags beside the forecourt, low lamps
    { const [x, z] = DRUM, y = gy(x, z) + LIFT, c = new T.CylinderGeometry(.5, .5, .72, 18, 1, true); c.rotateX(PI / 2); s.add(c, [x, y + 1.32, z], { color: 0xa3281d }); c.dispose(); for (const k of [0, PI]) { const d = new T.CircleGeometry(.5, 18); s.add(d, [x, y + 1.32, z + (k ? -.361 : .361), k], { cell: C.skin }); d.dispose(); } for (const e of [-.62, .62]) { s.box(x + e, y - .1, z, .1, 2.05, .1, { color: 0x3b2116 }); s.box(x + e, y - .02, z, .12, .1, .95, { color: 0x3b2116 }); } s.box(x, y + 1.95, z, 1.6, .1, .12, { color: 0x3b2116 }); s.box(x, y + .62, z, 1.2, .09, .1, { color: 0x3b2116 }); solids.push({ x, z, w: 1.4, d: .9, y0: y, y1: y + 2 }); }
    for (const [i, x] of [-252.4, -247.2, -228.6, -224.2].entries()) { const z = 735.8, y = gy(x, z); s.bar([x, y - .2, z], [x, y + 4.3, z], .035, { sides: 5, color: 0x3a2418 }); s.add(new T.CylinderGeometry(0, .06, .24, 6, 1, true), [x, y + 4.4, z], { color: 0xc9a23c }); const w = .95, a = i < 2 ? -1 : 1, p = [[x + a * .04, y + 2.5, z], [x + a * w, y + 2.42, z + .12], [x + a * w, y + 4.02, z + .1], [x + a * .04, y + 4.12, z]], q = a > 0 ? p : [p[1], p[0], p[3], p[2]]; s.quad(...q, { cell: C.flag[i] }); s.quad(q[1], q[0], q[3], q[2], { cell: C.flag[i] }); }
    for (let i = 4; i < fine.length; i += 6) for (const sd of [-1, 1]) { const x = fine[i][0] + N[i][0] * 3 * sd, z = fine[i][1] + N[i][1] * 3 * sd, y = gy(x, z); s.box(x, y - .1, z, .14, .5, .14, { color: 0x55585c }); s.box(x, y + .4, z, .16, .12, .16, { cell: C.lamp }); }
    yield; openEnd = s.i.length;
    // closed leaves of the gate, drawn outside visiting hours only (the end of the index)
    { const y = 45.55, z = 726.4; for (const sd of [-1, 1]) s.box(GX + sd * 1.32, y, z, 2.62, 3.5, .14, { cell: C.leaf }); s.box(GX, y + 3.5, z, 5.2, 2.2, .14, { color: 0x4c2018 }); s.box(GX, y + 1.35, z + .16, 1.5, .16, .14, { color: 0x3b2116, skip: '' }); }
    allEnd = s.i.length;
    mesh = s.mesh({ roughness: .9 }); off.push(kit.glow(mesh.material, 1.4)); mesh.name = 'site-sungnyemun-ground'; mesh.visible = false; kit.scene.add(mesh); off.push(kit.solid(solids)); yield;
    uniform(); return true;
  }

  // ---------------------------------------------------------------- guards: citizens of the game in the uniform of a gate guard. The coat is a mesh worn over them, one draw for all nine.
  function uniform() {
    const s = suit = new kit.Shape(T, { w: 16, h: 16 }), lathe = (pts, sx, sz, color, n = 9) => { const g = turned(T, pts, n); s.add(g, new T.Matrix4().makeScale(sx, 1, sz), { color }); g.dispose(); };
    const RED = 0x701f19, NAVY = 0x1a2238;
    lathe([[.34, .13], [.31, .35], [.255, .7], [.215, 1]], 1, .82, RED); lathe([[.315, .6], [.282, .8], [.224, 1.02], [.225, 1.22], [.235, 1.36], [.15, 1.47], [.075, 1.52]], 1.02, .8, NAVY); // robe, and the sleeveless coat over it
    lathe([[.22, .99], [.225, 1.03], [.22, 1.08]], 1.02, .82, 0x3f74b8); s.box(.07, .52, .24, .07, .5, .012, { color: 0x3f74b8 }); s.box(-.02, .6, .235, .06, .42, .012, { color: 0x3f74b8 }); lathe([[.09, 1.46], [.072, 1.55]], 1, 1, 0xf2eee2, 8);
    for (const k of [-1, 1]) { s.bar([k * .12, 1.41, 0], [k * .225, 1.36, 0], .075, { sides: 6, color: RED }); s.bar([k * .215, 1.41, 0], [k * .29, 1.1, 0], .078, { sides: 6, color: RED }); s.bar([k * .29, 1.12, 0], [k * .315, .82, .05], .08, { sides: 6, color: RED }); s.bar([k * .313, .86, .045], [k * .318, .8, .055], .085, { sides: 6, color: 0xf0ebdd }); }
    lathe([[.225, 1.625], [.21, 1.645], [.125, 1.66], [.122, 1.72], [.1, 1.79], [.05, 1.825], [0, 1.83]], 1, 1.08, 0x17171a, 10); lathe([[.225, 1.625], [.12, 1.64]].reverse(), 1, 1.08, 0x2a1512, 10); lathe([[.129, 1.662], [.127, 1.69]], 1, 1.08, 0xb8862c, 9); // the felt hat
    lathe([[.012, 1.82], [.045, 1.85], [.03, 1.91], [0, 1.93]], 1, 1, 0xc62f1f, 7); s.box(.1, 1.72, .1, .035, .13, .035, { color: 0xc62f1f });
    s.bar([-.42, .02, .12], [-.42, 2.35, .12], .016, { sides: 5, color: 0x3a2216 }); s.add(new T.CylinderGeometry(0, .035, .3, 4, 1, true), [-.42, 2.5, .12], { color: 0xc9ced2 }); s.add(new T.CylinderGeometry(0, .06, .2, 7, 1, true), [-.42, 2.25, .12], { color: 0xc62f1f });
    const m = s.mesh({ roughness: .86, side: T.DoubleSide }), w = coats = new T.InstancedMesh(m.geometry, m.material, 9); s.out = w; w.castShadow = w.receiveShadow = true; w.name = 'site-sungnyemun-guards'; w.instanceMatrix.setUsage(T.DynamicDrawUsage); w.count = 0; w.visible = false; w.frustumCulled = false; kit.scene.add(w);
    for (let i = 0; i < 9; i++) crew.push({ id: 'sung-guard-' + i, uid: 'sung-guard-' + i, sex: '남자', age: 23 + floor(rnd(i * 7) * 10), mode: 'stand', duty: true, inside: true, col: 0x7d2019, smile: 0, x: 0, z: 0, y: 0, yaw: 0, p: rnd(i) });
    lay(0);
  }
  /** everybody at their place: unit 0 or 1 is on post, the other rests at the north side, the leader (8) with it */
  function lay(unit) { for (let i = 0; i < 9; i++) { const q = crew[i], on = i < 8 && (i >> 2) === unit, [x, z] = i === 8 ? LEAD : (on ? POSTS : REST)[i & 3]; q.x = x; q.z = z; q.yaw = on ? 0 : PI; q.mode = 'stand'; q.y = kit.ground(x, z) + (on ? .07 : 0); } lay.unit = unit; }
  const way = (from, to, i, there) => there ? [from, [GX - .3, 711.6], [GX, 715], [GX, 733], [GX, 736.4], [to[0], 735.4], to] : [from, [from[0], 735.6], [GX, 736.4], [GX, 733], [GX, 715], [GX - .3, 710.6], [to[0], 710.4], to];
  const DUR = 108;
  function drill(t) { // the change: out through the arch, a salute, the others go home the same way
    const on = lay.unit, neu = 1 - on;
    for (let i = 0; i < 9; i++) {
      const q = crew[i]; let r;
      if (i === 8) { r = march([LEAD, [GX - .3, 710.6], [GX, 715], [GX, 733], [GX, 738.6]], t - 4, V, step); if (r.done) r.yaw = PI; if (t > 60) { const o = march([[GX, 738.6], [GX, 733], [GX, 715], [GX - .3, 710.6], LEAD], t - 60, V, step); if (o.done) o.yaw = PI; r = o; } }
      else if ((i >> 2) === neu) { r = march(way(REST[i & 3], POSTS[i & 3], i, 1), t - 6 - (i & 3) * 1.5, V, step); if (r.done) r.yaw = 0; else if (!r.walk) r.yaw = PI; }
      else { r = march(way(POSTS[i & 3], REST[i & 3], i, 0), t - 62 - (3 - (i & 3)) * 1.5, V, step); if (r.done) r.yaw = PI; else if (!r.walk) r.yaw = 0; }
      q.x = r.x; q.z = r.z; const d = atan2(sin(r.yaw - q.yaw), cos(r.yaw - q.yaw)); q.yaw += d * .16; q.mode = r.walk ? 'walk' : 'stand'; q.y = max(kit.ground(q.x, q.z), q.z > 716 && q.z < 731.5 ? surface(q.z) : -99) + (q.z > 731.5 ? .07 : 0);
    }
  }
  const surface = z => z < 719 ? 45.3 + (z - 714) * .12 : 45.8 - (z - 720) * .008; // floor stones of the model's passage
  const beat = (n, gap = .8) => { for (let i = 0; i < n; i++) globalThis.__koopSfx?.cue?.('hit_tree', .85, DRUM[0], DRUM[1], { rate: .42, lp: 240, delay: i * gap }); };

  function guards(dt) {
    const h = kit.hour(), { day } = net.date(), on = (onGuard(h, day) || change >= 0) && far < 74 && coats;
    if (!on) { if (coats?.visible) { coats.visible = false; net.people(null); } change = -1; seen = null; return; }
    const r = round(h).i; if (seen === null) { seen = r; lay(((r % 2) + 2) % 2); }
    if (r !== seen && change < 0) { if (r > seen && far < 60) { change = 0; beat(3); kit.sfx('tap'); } else lay(((r % 2) + 2) % 2); seen = r; }
    if (change >= 0) { const was = change; change += dt; drill(change); if (was < 52 && change >= 52) beat(2, .5); if (change >= DUR) { change = -1; lay(1 - lay.unit); kit.once('watched', 20).then(ok => ok && kit.toast('숭례문 수문군 교대를 처음부터 끝까지 봤어요. 경험치 {n}', { n: 20 })); } }
    const ok = net.people(crew); coats.visible = ok; if (!ok) return;
    let n = 0; for (const q of crew) { const k = (q.lk?.hM || 1.74) / 1.74; M.compose(A.set(q.x, q.y, q.z), Q.setFromAxisAngle(UP, q.yaw), B.set(1, k, 1)); coats.setMatrixAt(n++, M); } coats.count = n; coats.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- what a visitor does
  const LINES = ['바람이 불어도 눈동자만 움직여요.', '아이들이 앞에서 웃겨 보려고 해요. 참아요!', '버스가 경적을 울렸어요. 그래도 꼼짝하지 않아요.', '비둘기가 발등 옆까지 왔어요. 숨만 쉬어요.'];
  function stand() {
    let k = 0, best = kit.note('still') || 0; const y = kit.ground(...STAND) + .07, p = { x: STAND[0], y, z: STAND[1], yaw: 0 };
    kit.toast('30초 동안 수문군처럼 서 있어 보세요. 움직이면 끝나요.'); let time = 0;
    ride = kit.ride({ leave: true, at: (t) => { time = t; if (t > 6 + k * 6 && k < 4) kit.toast(LINES[(k++ + floor(best)) % 4]); return t < 30 ? p : null; }, done: () => { ride = null; if (time >= 30) { beat(1); kit.act('flash', '🫡'); kit.note('still', best + 1); kit.once('still', 40).then(ok => kit.toast(ok ? '30초를 버텼어요! 옆의 수문군이 살짝 고개를 끄덕였어요. 경험치 {n}' : '오늘도 꼼짝하지 않았어요. 수문군이 알아보고 눈인사를 해요.', { n: 40 })); } else kit.toast('{n}초 만에 움직였어요. 수문군은 저녁까지 이렇게 서 있어요.', { n: floor(time) }); } });
    st.camYaw = PI * 1.12; st.camPitch = .12;
  }
  function board() {
    const h = kit.hour(), { day, month } = net.date(), [a, b] = visitHours(month), next = round(h).next, on = onGuard(h, day);
    kit.menu('숭례문', [kit.fill('관람 {a}부터 {b}까지, 무료예요. 월요일은 쉬어요.', { a: clock(a), b: clock(b) }), day === 1 ? '오늘은 월요일이라 문도 수문군도 쉬어요.' : on && next ? kit.fill('다음 수문군 교대는 {t}에 있어요.', { t: clock(next) }) : on ? '오늘 마지막 근무예요. 15시 40분에 문을 닫는 의식을 해요.' : h < 10 ? '수문군은 10시에 나와요.' : '오늘 수문군 근무는 끝났어요.'], [
      ['불탄 뒤 어떻게 다시 지었나요?', null, () => { kit.toast('기와는 가마에서 굽고 돌은 정으로 쪼았어요. 5년 3개월이 걸렸고, 살아남은 옛 나무도 다시 썼어요.'); kit.once('board', 10); return false; }],
      ['현판 글씨는 왜 세로인가요?', null, () => { kit.toast('불기운이 센 관악산을 글씨를 세워 막으려 했다는 이야기가 전해요.'); return false; }],
      ['성벽은 어디까지 이어졌나요?', null, () => { kit.toast('원래 남산과 서소문까지 이어졌어요. 1907년부터 헐렸고, 2013년에 문 양쪽 일부만 다시 쌓았어요.'); return false; }]]);
  }
  function look() {
    st.camPitch = -.6; kit.toast(kit.hour() >= 17 || kit.hour() < 8 ? '어둑한 천장에서 두 용이 불빛을 받아 꿈틀거려요.' : '황룡과 청룡이 구름 사이에서 여의주를 두고 마주 봐요.');
    kit.once('dragon', 20).then(ok => ok && kit.toast('숭례문 천장의 두 용을 만났어요. 경험치 {n}', { n: 20 }));
  }
  function doors() {
    const { day, month } = net.date(), o = gateOpen(kit.hour(), day, month); if (o === open || !o && open !== null && hypot(st.pos.x - GX, st.pos.z - 726.4) < 5) return;
    const first = open === null; open = o; mesh.geometry.setDrawRange(0, o ? openEnd : allEnd); shut?.(); shut = o ? null : kit.solid([{ x: GX, z: 726.4, w: 5.2, d: .3, y0: 45, y1: 51 }]); if (!first && far < 40) beat(1);
  }
  let wait = 0;
  return {
    far: (x, z) => hypot(x - GX, z - 738), get parts() { return { mesh, coats, crew, get change() { return change; }, set change(v) { change = v; }, lay, drill }; },
    near(x, z, out) {
      if (state < 2 || ride) return;
      kit.point(out, x, z, { x: BOARD[0] - .7, z: BOARD[1], r: 2, icon: '📜', name: '숭례문', label: '안내판 읽기', run: board });
      if (open) kit.point(out, x, z, { x: GX, z: 721.6, r: 2.6, y: 45.8, icon: '🐉', name: '숭례문 홍예', label: '천장의 용 올려다보기', run: look });
      if (coats?.visible && change < 0) kit.point(out, x, z, { x: STAND[0], z: STAND[1], r: 1.8, icon: '🫡', name: '숭례문 수문군', label: '수문군 옆에 꼼짝 않고 서 보기', run: stand });
    },
    show(on, d) { far = d; if (on && !state) { state = 1; net.build(build(), () => { state = 2; mesh.visible = shown; }); } if (on !== shown) { shown = on; if (mesh) mesh.visible = on; if (!on && coats) coats.visible = false; } if (state === 2 && on) doors(); },
    step(dt) { if (state < 2) return; if (change < 0 && coats && !coats.visible && (wait -= dt) > 0) return; wait = .5; guards(dt); },
    dispose() { ride?.stop(); for (const f of off) f(); shut?.(); shape?.dispose(); suit?.dispose(); },
  };
}

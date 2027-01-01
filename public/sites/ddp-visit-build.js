// The still things around the DDP in one mesh: water gate, stadium lamp towers and torch stand, the excavation yard, two sculptures,
// benches, projector cabins, the design plinth. Positions x east, z south in metres from the landmark's anchor.
// Known: Igansumun has two arches, about 4 m high, 3.3 m wide, 7.4 m long, wooden bars, no parapet (namu.wiki 이간수문; opened again in 2009), and stands
//   in the city wall (OSM). Two lamp towers from the stadium's repair of 1968 and the torch stand of the 1966 national games stand outside the
//   memorial hall (smarttour.junggu.seoul.kr dthSn=370). In the yard lie six building footings, two cisterns and three wells (mediahub 175038).
// Estimates: height and exact spot of the towers (32 m) and the torch stand, the plan of the yard, our own sculptures on the two artwork spots of OSM.
// The real gate lies some metres below the street; the terrain here is level, so it stands on it.
import { chairInto } from './ddp-visit-chair.js';
const { cos, sin, hypot, PI, max, min, round } = Math;
export const GATE = { x: 107.5, z: -196, tx: .26, tz: .9656 }, TOWERS = [[166, -112], [207, -108]], TORCH = [177, -104], PLINTH = [-34, -42], CABINS = [[-63, 7], [-24, -78]], POSTS = [[91, -91], [110, -119]],
  BENCHES = [[-59, -21, 1.95], [-52, -32, 2.15], [-44, -46, 2.4], [116, -98, -1.6], [118, -108, -1.4], [96, -176, .9]], ART = [[-31, -56], [-72, 37]], BOARD = [-70, 27], DESK = [13, -67], SPOT = [-61, -13];
const rnd = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

export function makeSheet(kit) {
  const s = new kit.Shape(kit.THREE, { w: 1024, h: 1024 }), C = {};
  const speck = (c, w, h, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? `rgba(255,255,255,${a})` : `rgba(30,24,16,${a})`; c.fillRect(rnd(i) * w, rnd(i + 999) * h, 1 + rnd(i + 5) * 3, 1 + rnd(i + 6) * 2); } };
  // masonry of the gate, 12.6 x 6.2 m: old grey blocks low down, pale restored ones above
  C.wall = s.cell(504, 248, (c, w, h) => {
    c.fillStyle = '#57503f'; c.fillRect(0, 0, w, h); let y = 0, n = 0; while (y < h) { const row = 16 + rnd(n * 7) * 7; let x = -rnd(n * 3) * 30; while (x < w) { const b = 22 + rnd(n * 5 + x) * 26, old = y / h > .45 + rnd(n + x) * .3, v = (old ? 142 : 190) + rnd(x + n * 9) * 28; c.fillStyle = `rgb(${v},${v * .95 | 0},${v * (old ? .87 : .84) | 0})`; c.beginPath(); c.roundRect(x + .8, y + .8, b - 1.6, row - 1.6, 3); c.fill(); x += b; } y += row; n++; } speck(c, w, h, 1500, .07);
  });
  C.vous = s.cell(48, 64, (c, w, h) => { c.fillStyle = '#8b877c'; c.fillRect(0, 0, w, h); c.fillStyle = '#bdb9ae'; c.beginPath(); c.roundRect(1, 1, w - 2, h - 2, 5); c.fill(); speck(c, w, h, 90, .1); });
  C.stone = s.cell(96, 96, (c, w, h) => { c.fillStyle = '#b6b2a8'; c.fillRect(0, 0, w, h); speck(c, w, h, 420, .1); });
  C.conc = s.cell(128, 128, (c, w, h) => { c.fillStyle = '#c6c6c2'; c.fillRect(0, 0, w, h); speck(c, w, h, 500, .05); c.fillStyle = 'rgba(60,60,60,.25)'; c.fillRect(0, 63, w, 1); });
  C.steel = s.cell(32, 64, (c, w, h) => { c.fillStyle = '#d2d5d4'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(130,80,45,.35)'; for (let i = 0; i < 12; i++) c.fillRect(rnd(i) * w, rnd(i + 40) * h, 2 + rnd(i) * 6, 1 + rnd(i + 3) * 8); });
  const lamp = (c, w, h, on) => { c.fillStyle = on ? '#000' : '#4a4f52'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = (i + .5) * w / 6, y = (j + .5) * h / 4, g = c.createRadialGradient(x, y, 1, x, y, 13); g.addColorStop(0, on ? '#7a7568' : '#fbfbf5'); g.addColorStop(.7, on ? '#3a362c' : '#b9c0c2'); g.addColorStop(1, on ? '#000' : '#595e61'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); } };
  C.lamps = s.cell(192, 128, (c, w, h) => lamp(c, w, h, 0), (c, w, h) => lamp(c, w, h, 1));
  C.metal = s.cell(128, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#e6e8ea'); g.addColorStop(1, '#d6d9dc'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '90,95,100'},.06)`; c.fillRect(0, rnd(i) * h, w, 1); } });
  C.ply = s.cell(128, 128, (c, w, h) => { c.fillStyle = '#ecd9b4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(150,105,55,${.12 + rnd(i) * .2})`; c.lineWidth = 1 + rnd(i + 2) * 2; c.beginPath(); const y = rnd(i + 9) * h; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 9 * rnd(i + 4), w * .6, y - 9 * rnd(i + 8), w, y + 3); c.stroke(); } });
  C.gloss = s.cell(64, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#fff'); g.addColorStop(.26, '#dcdcdc'); g.addColorStop(1, '#c4c4c4'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  C.felt = s.cell(128, 128, (c, w, h) => { c.fillStyle = '#d3d3d0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { c.strokeStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(70,70,70,.16)'; const x = rnd(i) * w, y = rnd(i + 77) * h, a = rnd(i + 7) * 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 * cos(a), y + 5 * sin(a)); c.stroke(); } });
  C.wood = s.cell(64, 96, (c, w, h) => { c.fillStyle = '#7b5f45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(40,25,12,${.1 + rnd(i) * .2})`; c.fillRect(rnd(i + 3) * w, 0, 1 + rnd(i) * 2, h); } });
  const text = (c, lines, x, y, size, col, lh = 1.4) => { c.fillStyle = col; lines.forEach((t, i) => { c.font = `${i ? 500 : 800} ${i ? size * .62 : size}px "Noto Sans KR",sans-serif`; c.fillText(t, x, y + i * size * lh); }); };
  const board = (title, body, pic) => { const f = (c, w, h, lit) => { c.fillStyle = lit ? '#1b1d20' : '#2b2f34'; c.fillRect(0, 0, w, h); c.textBaseline = 'top'; text(c, [title, ...body], 14, 14, 21, lit ? '#8d8a80' : '#f3f1ea'); c.strokeStyle = lit ? '#8a7440' : '#d9b45c'; c.lineWidth = 3; pic(c, w, h); }; return s.cell(200, 256, (c, w, h) => f(c, w, h, 0), (c, w, h) => f(c, w, h, 1)); };
  C.story = board('땅이 기억하는 것', ['1396 물이 나가던 성문', '1925 공이 튀던 운동장', '2014 이음매 없는 광장'], (c, w) => { c.beginPath(); c.moveTo(14, 230); for (const x of [40, 74]) { c.lineTo(x - 13, 230); c.lineTo(x - 13, 212); c.arc(x, 212, 13, PI, 0); c.lineTo(x + 13, 230); } c.lineTo(104, 230); c.lineTo(108, 172); c.lineTo(98, 172); c.lineTo(98, 160); c.lineTo(122, 160); c.lineTo(122, 172); c.lineTo(112, 172); c.lineTo(116, 230); c.bezierCurveTo(124, 176, 176, 180, w - 12, 230); c.stroke(); });
  C.design = board('오늘의 의자', ['당신이 고른 의자를', '여기에 두 배로', '세워 드려요'], (c) => { c.beginPath(); c.moveTo(62, 236); c.lineTo(110, 236); c.quadraticCurveTo(136, 212, 108, 196); c.lineTo(76, 199); c.lineTo(62, 150); c.stroke(); });
  C.roof = board('지붕 둘레길', ['잔디 지붕을 걷는 길', '안전줄을 매고 걸어요', '비, 눈 오는 날은 쉬어요'], (c, w) => { c.beginPath(); c.moveTo(14, 220); c.bezierCurveTo(60, 140, 120, 210, w - 14, 176); c.stroke(); c.beginPath(); c.arc(96, 160, 6, 0, 7); c.moveTo(96, 166); c.lineTo(96, 184); c.stroke(); });
  C.strip = s.cell(16, 16, c => { c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, 16, 16); }, c => { c.fillStyle = '#ffe2b4'; c.fillRect(0, 0, 16, 16); });
  C.lens = s.cell(64, 64, (c) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#5a6a7c'; c.beginPath(); c.arc(32, 32, 20, 0, 7); c.fill(); }, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 28); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#a8c4ff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  return { s, C };
}

export async function buildStill(kit, { s, C }, ax, az, tick) {
  const G = (x, z) => kit.ground(ax + x, az + z), solids = [], T = kit.THREE;
  const poly = (P, uv, cell, color = 0xffffff, out) => { // any flat face with its own uv (0..1 of the cell), turned towards out
    const k = s.p.length / 3, a = P[0], b = P[1], d = P[P.length - 1]; let n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]; const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0, l = hypot(...n) * (flip ? -1 : 1) || 1; s.col.set(color);
    P.forEach((p, i) => { s.p.push(...p); s.n.push(n[0] / l, n[1] / l, n[2] / l); s.u.push(cell[0] + (cell[2] - cell[0]) * uv[i][0], cell[1] + (cell[3] - cell[1]) * uv[i][1]); s.c.push(s.col.r, s.col.g, s.col.b); });
    for (let i = 1; i < P.length - 1; i++) flip ? s.i.push(k, k + i + 1, k + i) : s.i.push(k, k + i, k + i + 1);
  };
  // ---- the water gate: a block 7.4 m deep around the wall, two vaults cut 2.4 m into either side
  {
    const g = GATE, y0 = min(G(g.x - 5, g.z), G(g.x + 5, g.z), G(g.x, g.z)), HT = 5.5, HW = 6.3, D = 3.7, R = 1.65, SP = 2.35, yb = y0 - .7, yaw = Math.atan2(-g.tz, g.tx);
    for (const e of [1, -1]) {
      const pt = (u, y, d) => [ax + g.x + g.tx * u + g.tz * d * e, y0 + y, az + g.z + g.tz * u - g.tx * d * e], F = [g.tz * e, 0, -g.tx * e], S = k => [g.tx * k, 0, g.tz * k], UP = [0, 1, 0], uv = (u, y) => [(u + HW) / (2 * HW), min(1, max(0, (y + .7) / 6.2))];
      const face = (Q, d, cell, col) => poly(Q.map(([u, y]) => pt(u, y, d)), cell === C.wall ? Q.map(q => uv(...q)) : [[0, 0], [1, 0], [1, 1], [0, 1]], cell, col, F);
      for (const [a, b] of [[-HW, -4.1], [-.8, .8], [4.1, HW]]) face([[a, -.7], [b, -.7], [b, HT], [a, HT]], D, C.wall);
      for (const c of [-2.45, 2.45]) {
        const N = 10, A = [[c - R, 0], ...Array.from({ length: N + 1 }, (_, i) => [c - R * cos(i / N * PI), SP + R * sin(i / N * PI)]), [c + R, 0]];
        for (let i = 1; i <= N; i++) { face([A[i], A[i + 1], [A[i + 1][0], HT], [A[i][0], HT]], D, C.wall); const o = q => [c + (q[0] - c) * 1.3, SP + (q[1] - SP) * 1.3]; face([A[i], A[i + 1], o(A[i + 1]), o(A[i])], D + .07, C.vous, 0xf4efe2); }
        for (let i = 0; i < A.length - 1; i++) poly([pt(...A[i], D + .07), pt(...A[i + 1], D + .07), pt(...A[i + 1], 1.25), pt(...A[i], 1.25)], [[0, 1], [1, 1], [1, 0], [0, 0]], C.stone, i ? 0x96938b : 0x86837b, (([u, y]) => { const m = [c - u, SP * .7 - y]; return [g.tx * m[0], m[1], g.tz * m[0]]; })([(A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2]));
        for (const k of [-1, 1]) for (let j = 0; j < 3; j++) { const u0 = c + k * R, u1 = c + k * R * 1.3, q = [[min(u0, u1), j * SP / 3], [max(u0, u1), j * SP / 3], [max(u0, u1), (j + 1) * SP / 3], [min(u0, u1), (j + 1) * SP / 3]]; face(q, D + .07, C.vous, 0xe6dfcf); }
        face([[c - R, -.7], [c + R, -.7], [c + R, SP + R], [c - R, SP + R]], 1.27, C.wood, 0x1c1914); // the dark of the passage, where the wall stands
        for (let i = 0; i < 6; i++) { const u = c - R + (i + .5) * R / 3, top = SP + Math.sqrt(R * R - (u - c) ** 2); s.bar(pt(u, -.1, 3.05), pt(u, top, 3.05), .055, { cell: C.wood }); }
        s.bar(pt(c - R, 1.5, 3.05), pt(c + R, 1.5, 3.05), .07, { cell: C.wood });
      }
      // a pier like a ship's bow parts the stream on the side towards Namsan
      if (e < 0) for (const k of [-1, 1]) { const q = [pt(k * .8, -.6, D), pt(0, -.6, D + 1.7), pt(0, 1.9, D + 1.7), pt(k * .8, 2.4, D)]; poly(q, [[.1, 0], [.24, 0], [.24, .42], [.1, .5]], C.wall, 0xf0ede6, S(k)); }
      if (e < 0) poly([pt(-.8, 2.4, D), pt(0, 1.9, D + 1.7), pt(.8, 2.4, D)], [[0, 0], [.5, 1], [1, 0]], C.stone, 0xe6e2d8, UP);
      const LW = e < 0 ? 6.6 : 2.2, FR = e < 0 ? 3 : 1; // towards Namsan the banks are long, on the street side there is a pavement
      for (const k of [-1, 1]) { // wing walls lead the water in and sink as they open out
        const S0 = .34, w = (u, d) => pt(k * (HW - .45 + u + d * S0), 0, D + d), gy = p => G(p[0] - ax, p[2] - az), h = d => 3.9 - 2.5 * d / 6.6, up = (p, y) => [p[0], y, p[2]], N = e < 0 ? 3 : 1;
        for (let i = 0; i < N; i++) {
          const d0 = i * LW / N - (i ? 0 : .1), d1 = (i + 1) * LW / N, a = w(0, d0), b = w(0, d1), c = w(.8, d1), d = w(.8, d0), B = min(gy(a), gy(b)) - .4, ya = gy(a) + h(d0), yb2 = gy(b) + h(d1), uA = .05 + d0 / 12.6, uB = .05 + d1 / 12.6, vt = y => min(1, (y - B) / 6.2);
          for (const [q, r, o] of [[a, b, S(-k)], [d, c, S(k)]]) poly([up(q, B), up(r, B), up(r, yb2), up(q, ya)], [[uA, 0], [uB, 0], [uB, vt(yb2)], [uA, vt(ya)]], C.wall, 0xffffff, o);
          poly([up(a, ya), up(b, yb2), up(c, yb2), up(d, ya)], [[0, 0], [1, 0], [1, 1], [0, 1]], C.vous, 0xeae6da, UP); if (i === N - 1) poly([up(b, B), up(c, B), up(c, yb2), up(b, yb2)], [[0, 0], [.07, 0], [.07, vt(yb2)], [0, vt(yb2)]], C.wall, 0xffffff, F);
          const m = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2]; solids.push({ x: m[0], z: m[1], w: .9, d: LW / N + .2, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), y0: B, y1: yb2 });
        }
      }
      for (let i = 0; i < 4; i++) for (let j = 0; j < FR; j++) { const U = i => -5.6 + i * 2.8, V = j => D + j * 2.3, q = [[U(i), V(j)], [U(i + 1), V(j)], [U(i + 1), V(j + 1)], [U(i), V(j + 1)]].map(([u, d]) => { const p = pt(u, 0, d); p[1] = G(p[0] - ax, p[2] - az) + .07; return p; }); poly(q, [[.04, .04], [.96, .04], [.96, .96], [.04, .96]], C.vous, rnd(i * 4 + j) > .5 ? 0xa3a199 : 0x8b8982, UP); }
      poly([pt(-HW, HT, 0), pt(-HW, HT, D), pt(HW, HT, D), pt(HW, HT, 0)], [[0, 0], [0, 1], [1, 1], [1, 0]], C.stone, 0xc9c0ac, UP);
      for (const k of [-1, 1]) poly([pt(k * HW, -.7, 0), pt(k * HW, -.7, D), pt(k * HW, HT, D), pt(k * HW, HT, 0)], [[0, 0], [.3, 0], [.3, 1], [0, 1]], C.wall, 0xffffff, S(k));
    }
    solids.push({ x: ax + g.x, z: az + g.z, w: 7.4, d: 12.6, yaw: Math.atan2(g.tx, g.tz), y0: yb, y1: y0 + HT, roof: true });
  }
  await tick();
  // ---- lamp towers of the old baseball ground
  for (const [x, z] of TOWERS) {
    const y = G(x, z), X = ax + x, Z = az + z, L = 7, HT = 28, half = t => 1.75 - .95 * t, yaw = -PI / 2 + .25, c = cos(yaw), n = sin(yaw), at = (i, j, t) => { const a = i * half(t), b = j * half(t); return [X + a * c + b * n, y + .5 + t * HT, Z - a * n + b * c]; };
    s.box(X, y - .6, Z, 5, 1.1, 5, { yaw, cell: C.conc }); const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) { const [a, b] = Q[k], [d, e] = Q[(k + 1) % 4]; s.bar(at(a, b, 0), at(a, b, 1), .11, { sides: 5, cell: C.steel }); for (let i = 0; i < L; i++) { const f = i % 2; s.bar(at(f ? a : d, f ? b : e, i / L), at(f ? d : a, f ? e : b, (i + 1) / L), .055, { sides: 3, cell: C.steel }); s.bar(at(a, b, (i + 1) / L), at(d, e, (i + 1) / L), .05, { sides: 3, cell: C.steel }); } }
    s.box(X, y + 28.3, Z, 9.4, .25, 2.2, { yaw, cell: C.steel, skip: '' }); s.box(X + n * .5, y + 28.7, Z + c * .5, 9, 5.2, .45, { yaw, cell: C.steel, skip: 's' }); s.box(X + n * .74, y + 28.8, Z + c * .74, 8.8, 5, .06, { yaw, cell: C.lamps, skip: 'btnew' });
    for (const k of [-1, 1]) s.bar([X + k * 3.4 * c - n * .9, y + 28.4, Z - k * 3.4 * n - c * .9], [X + k * 3.4 * c + n * .3, y + 32.6, Z - k * 3.4 * n + c * .3], .08, { sides: 4, cell: C.steel });
    solids.push({ x: X, z: Z, w: 5, d: 5, yaw, y0: y - .5, y1: y + .5, roof: true }, { x: X, z: Z, w: 3.6, d: 3.6, yaw, y0: y, y1: y + 28 });
  }
  { // torch stand of 1966
    const [x, z] = TORCH, y = G(x, z), X = ax + x, Z = az + z; s.box(X, y - .5, Z, 4.4, .9, 4.4, { cell: C.conc }); s.box(X, y + .4, Z, 3.2, .4, 3.2, { cell: C.conc });
    for (const a of [0, 1, 2]) { const t = a * PI * 2 / 3; s.box(X + sin(t) * .55, y + .8, Z + cos(t) * .55, .5, 5.2, .9, { yaw: t, cell: C.conc, tileY: 2.4, tile: 2.4 }); }
    for (const [r0, r1, h, y1] of [[.35, 1.35, .9, 5.9], [1.45, 1.55, .3, 6.8]]) { const q = new T.CylinderGeometry(r1, r0, h, 18, 1); s.add(q, [X, y + y1 + h / 2, Z], { cell: C.steel, color: 0xb9a98a }); q.dispose(); }
    solids.push({ x: X, z: Z, w: 4.4, d: 4.4, y0: y - .5, y1: y + .4, roof: true }, { x: X, z: Z, w: 1.9, d: 1.9, y0: y, y1: y + 7 });
  }
  await tick();
  // ---- excavation yard: footings of six buildings in rows, three wells, two cisterns
  [[92.5, -110, 3, 2, .1], [101, -112, 4, 2, .1], [92, -101.5, 2, 3, -.08], [99.5, -103, 4, 2, 0], [105, -96, 2, 2, .15], [97, -94.5, 3, 2, -.05]].forEach(([x, z, nx, nz, yaw], b) => {
    const c = cos(yaw), n = sin(yaw), P = (i, j) => [x + 5.5 + i * 2.1 * c + j * 2.1 * n, z - i * 2.1 * n + j * 2.1 * c];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [a, d] = P(i, j), k = b * 20 + i * 5 + j, w = .4 + rnd(k) * .16, y = G(a, d), h = .16 + rnd(k + 2) * .12, col = [0xd2cec3, 0xb4b0a6, 0xdedad0][k % 3], O = Array.from({ length: 6 }, (_, q) => { const t = q / 6 * PI * 2 + rnd(k), r = w * (.82 + rnd(k * 7 + q) * .34); return [ax + a + r * cos(t), az + d + r * sin(t), r, t]; }); poly(O.map(q => [q[0], y + h, q[1]]), O.map((_, q) => [.5 + .4 * cos(q), .5 + .4 * sin(q)]), C.stone, col, [0, 1, 0]); O.forEach((q, m) => { const r = O[(m + 1) % 6]; poly([[q[0] + cos(q[3]) * .05, y - .2, q[1] + sin(q[3]) * .05], [r[0] + cos(r[3]) * .05, y - .2, r[1] + sin(r[3]) * .05], [r[0], y + h, r[1]], [q[0], y + h, q[1]]], [[0, 0], [1, 0], [1, .5], [0, .5]], C.stone, col, [q[0] - ax - a, 0, q[1] - az - d]); }); }
    { const e = (i, j) => { const [a, d] = P(-.55 + (nx + .1) * i / 3, -.75 + (nz + .5) * j / 2); return [ax + a, G(a, d) + .045, az + d]; }; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) poly([e(i, j), e(i + 1, j), e(i + 1, j + 1), e(i, j + 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], C.stone, 0x77736a, [0, 1, 0]); }
    for (let i = 0; i < nx * 2 - 1; i++) { const [a, d] = P(i / 2, -.42); s.box(ax + a, G(a, d) - .25, az + d, .96, .4, .3, { yaw, cell: C.vous, top: C.stone, color: rnd(i + b) > .5 ? 0xdedacf : 0xbdb9af }); }
  });
  for (const [x, z, r] of [[101, -106.3, .75], [113.5, -103.5, .65], [108.5, -107.5, .7]]) { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, X = x + r * cos(a), Z = z + r * sin(a); s.box(ax + X, G(X, Z) - .3, az + Z, .5, .52 + rnd(i) * .12, .34, { yaw: -a + PI / 2, cell: C.vous, top: C.stone, color: 0xd9d5ca }); } const y = G(x, z) + .09; poly([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, d]) => [ax + x + a * r * .72, y, az + z + d * r * .72]), [[0, 0], [1, 0], [1, 1], [0, 1]], C.stone, 0x1a1c1b, [0, 1, 0]); }
  // ---- two sculptures of our own on the plaza's artwork spots: a turning stack of metal plates and a gate of thin rings
  { const [x, z] = ART[0], y = G(x, z); s.box(ax + x, y - .4, az + z, 2.6, .6, 2.6, { cell: C.conc }); for (let i = 0; i < 20; i++) { const k = i / 19, w = 1.75 - 1.05 * sin(k * PI) ** 1.5 * .8; s.box(ax + x + .22 * sin(k * 5), y + .2 + i * .26, az + z + .22 * cos(k * 5), w, .15, w * .42, { yaw: k * PI * 1.15, cell: C.metal, skip: '' }); } solids.push({ x: ax + x, z: az + z, w: 2.4, d: 2.4, y0: y, y1: y + 5.4 }); }
  { const [x, z] = ART[1], y = G(x, z), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), ring = new T.TorusGeometry(1.7, .08, 5, 18); s.box(ax + x, y - .4, az + z, 1.4, .5, 4.4, { yaw: .5, cell: C.conc }); for (let i = 0; i < 5; i++) { q.setFromAxisAngle(up, .5 + (i - 2) * .24); const k = 1 - Math.abs(i - 2) * .09; m.compose(new T.Vector3(ax + x + sin(.5) * (i - 2) * .85, y + .05 + 1.72 * k, az + z + cos(.5) * (i - 2) * .85), q, new T.Vector3(k, k, k)); s.add(ring, m, { cell: C.metal, color: 0xf0f2f4 }); } ring.dispose(); solids.push({ x: ax + x, z: az + z, w: 1.4, d: 4.4, yaw: .5, y0: y, y1: y + 3.3 }); }
  // ---- benches: a white slab that folds down at both ends
  for (const [x, z, yaw] of BENCHES) { const y = G(x, z), c = cos(yaw), n = sin(yaw); s.box(ax + x, y + .36, az + z, 2.4, .1, .52, { yaw, cell: C.conc, skip: '', color: 0xf2f2f0 }); for (const k of [-1, 1]) s.box(ax + x + k * 1.13 * c, y - .3, az + z - k * 1.13 * n, .12, .67, .5, { yaw, cell: C.conc, color: 0xe6e6e4 }); solids.push({ x: ax + x, z: az + z, w: 2.4, d: .52, yaw, y0: y, y1: y + .46, roof: true }); }
  // ---- projector cabins on scaffolds, as they stand in the plaza during the show
  for (const [x, z] of CABINS) { const y = G(x, z), yaw = Math.atan2(-14 - x, -40 - z), c = cos(yaw), n = sin(yaw), at = (a, h, d) => [ax + x + a * c + d * n, y + h, az + z - a * n + d * c]; for (const i of [-1, 1]) { for (const j of [-1, 1]) s.bar(at(i * 1.15, -.2, j * 1.1), at(i * 1.15, 3, j * 1.1), .035, { sides: 5, cell: C.steel }); s.bar(at(i * 1.15, .3, -1.1), at(i * 1.15, 2.7, 1.1), .025, { sides: 4, cell: C.steel }); s.bar(at(-1.15, i > 0 ? 2.7 : .3, i * 1.1), at(1.15, i > 0 ? .3 : 2.7, i * 1.1), .025, { sides: 4, cell: C.steel }); } s.box(ax + x, y + 2.9, az + z, 2.6, 1.75, 2.6, { yaw, cell: C.conc, color: 0x3a3e44, skip: '' }); for (const i of [-.6, .6]) { const p = at(i, 3.35, 1.34); s.box(p[0], p[1], p[2], .85, .85, .1, { yaw, cell: C.lens }); } solids.push({ x: ax + x, z: az + z, w: 2.5, d: 2.4, yaw, y0: y, y1: y + 4.7 }); }
  for (const [x, z] of POSTS) { const y = G(x, z); s.box(ax + x, y - .3, az + z, .42, 1.35, .42, { cell: C.conc, color: 0x34383d, top: C.lens }); solids.push({ x: ax + x, z: az + z, w: .42, d: .42, y0: y, y1: y + 1.05 }); }
  // ---- boards and the plinth
  for (const [[x, z], yaw, cell] of [[BOARD, -2.5, C.story], [DESK, -2.5, C.roof], [[PLINTH[0] - 4.2, PLINTH[1] - 1.6], -2.1, C.design]]) { const y = G(x, z); s.box(ax + x, y - .3, az + z, 1.1, 2.15, .14, { yaw, cell: C.steel, color: 0x4a4e54 }); s.box(ax + x + sin(yaw) * .08, y + .5, az + z + cos(yaw) * .08, 1, 1.28, .02, { yaw, cell, skip: 'btnew' }); solids.push({ x: ax + x, z: az + z, w: 1.1, d: .2, yaw, y0: y, y1: y + 1.85 }); }
  { const [x, z] = PLINTH, y = plinthTop(kit, ax, az); s.box(ax + x, y - 1.6, az + z, 3.4, 1.6, 3.4, { yaw: PLYAW, cell: C.conc, color: 0xf4f4f2, tile: 1.7, tileY: 1.6 }); s.box(ax + x, y - .2, az + z, 3.44, .07, 3.44, { yaw: PLYAW, cell: C.strip, skip: 'tb' }); solids.push({ x: ax + x, z: az + z, w: 3.4, d: 3.4, yaw: PLYAW, y0: y - 1.6, y1: y, roof: true }); }
  return solids;
}
export const PLYAW = -2.1;
export const plinthTop = (kit, ax, az) => max(...[[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([a, b]) => kit.ground(ax + PLINTH[0] + a, az + PLINTH[1] + b))) + .38;
export function addChair(s, C, kit, ax, az, chair, color) { const cell = [C.metal, C.ply, C.gloss, C.felt][chair[1]]; chairInto(s, chair[0], { cell, color }, ax + PLINTH[0], plinthTop(kit, ax, az), az + PLINTH[1], PLYAW, 2); }

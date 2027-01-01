// Myeongdong Cathedral as its visitors know it: the grotto of Our Lady on the hill behind the church with its candles, the bells, and
// in December the crib and the garden of light roses before the front door. Loaded as a site of its own (id myeongdong-cathedral).
//   Facts: votive candles in coloured glasses on the hill behind the church (https://mediahub.seoul.go.kr/archives/1504452), a crib and light
//   decoration on the approach (https://mediahub.seoul.go.kr/archives/2009703), the rose garden and light festival of 2025 ran until 4 January
//   (https://www.seoul.co.kr/news/life/2025/12/18/20251218500091). The child is laid in the crib at the night Mass of 24 December, as everywhere.
//   Estimates (추정): the shapes and exact spots, the price of a candle, that the roses come back at the same time every year, and the hours
//   of the bells: the three hours of the Angelus prayer (6, 12, 18), three times three strokes. No timetable of the church was found.
//   The ground here is flat in the terrain data, so the high steps up from Myeongdong-gil are not built.
//   Draws: one mesh, and the candle flames as a second small one.
import { gatherPeople, slices, today, turned } from './shinsegae-square-people.js';
const { min, max, sin, cos, abs, hypot, PI } = Math;
const AT = [37.56327, 126.98731], RY = -2.6245; // the model's own place and turn; +z is before the front door
export const CANDLE = 2000, BELLS = [6, 12, 18], CUPS = 96;
/** strokes of the Angelus: seconds after the hour. Three times three, then a peal. */
export const angelus = () => { const out = []; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) out.push(i * 11 + k * 2.4); for (let k = 0; k < 14; k++) out.push(36 + k * 1.7); return out; };
/** the hour of a bell that was passed between two looks at the clock, or null. A jump of the clock rings nothing. */
export const bellBetween = (a, b) => b > a && b - a < .1 ? BELLS.find(h => a < h && b >= h) ?? null : null;
/** hours until the next bell */
export const toBell = h => { const n = BELLS.find(b => b > h) ?? BELLS[0] + 24; return n - h; };
/** what stands before the church: crib from 10 December to 10 January, the child in it from the evening of the 24th, roses until 4 January */
export const feast = (m, d, h = 12) => { const x = m === 12 ? d : m === 1 ? d + 31 : 0; return { crib: x >= 10 && x <= 41, child: x > 24 && x <= 41 || x === 24 && h >= 21, roses: x >= 1 && x <= 35 }; };
/** glasses that already burn when one comes: few in the morning, many in the evening and at Christmas */
export const burning = (h, m, d) => Math.round((h < 5 ? 14 : 14 + 40 * min(1, (h - 5) / 15)) * (m === 12 && d >= 24 && d <= 25 ? 1.5 : 1));
/** candles lit today; older ones have burnt down. list: [{ day, who }] */
export const mine = (list, day) => (list || []).filter(c => c.day === day);
export const WHO = [['가족', '가족을 위해 켜기'], ['친구', '친구를 위해 켜기'], ['멀리 있는 사람', '멀리 있는 사람을 위해 켜기'], ['아픈 사람', '아픈 사람을 위해 켜기'], ['나 자신', '나 자신을 위해 켜기']];
// Our Lady's niche in the church's own metres: behind the apse, looking at it
const G = [0, -60], RACK = [[-3.6, -55.4], [3.6, -55.4]], PEW = [[-2.3, -50.6], [2.3, -50.6]], CRIB = [12, 47], ROSE = [[27, 45], [27, 51], [40, 48]];

export async function create(kit) {
  const breathe = slices(), { THREE, st } = kit, [ox, oz] = kit.xz(...AT), c = cos(RY), s = sin(RY), world = (x, z) => [ox + x * c + z * s, oz - x * s + z * c];
  const Y0 = kit.ground(...world(0, -50)), gy = (x, z) => kit.ground(...world(x, z)) - Y0, B = new kit.Shape(THREE, { w: 1024, h: 512 }), solids = [], day = today(), F = feast(day.m, day.d, kit.hour());
  const solid = (x, z, w, d, y0, y1, yaw = 0) => { const [X, Z] = world(x, z); solids.push({ x: X, z: Z, w, d, yaw: RY + yaw, y0: Y0 + y0, y1: Y0 + y1 }); };
  const noise = (q, w, h, n, cols, r = 6) => { for (let i = 0; i < n; i++) { q.fillStyle = cols[i % cols.length]; q.globalAlpha = .35; q.beginPath(); q.ellipse((i * 61.8) % w, (i * 37.3) % h, r * (.4 + (i * 7 % 10) / 10), r * .5, i, 0, 7); q.fill(); } q.globalAlpha = 1; };
  // ---- pictures ----
  const rock = B.cell(180, 180, (q, w, h) => { q.fillStyle = '#7d776c'; q.fillRect(0, 0, w, h); noise(q, w, h, 420, ['#5f5a52', '#958f82', '#6d685e', '#a39c8c', '#59604a'], 11); q.strokeStyle = 'rgba(38,34,30,.5)'; for (let i = 0; i < 16; i++) { q.lineWidth = 1 + i % 2; q.beginPath(); q.moveTo((i * 53) % w, (i * 31) % h); q.lineTo((i * 53) % w + 26 - i % 7 * 7, (i * 31) % h + 22); q.stroke(); } }, (q, w, h) => { q.fillStyle = '#1d1812'; q.fillRect(0, 0, w, h); noise(q, w, h, 160, ['#2c251a', '#120f0b'], 9); });
  const warm = B.cell(60, 60, (q, w, h) => { q.fillStyle = '#847a6a'; q.fillRect(0, 0, w, h); noise(q, w, h, 60, ['#6d6456', '#9c917e'], 7); }, (q, w, h) => { const g = q.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#d9a05a'); g.addColorStop(.5, '#a8743a'); g.addColorStop(1, '#4a2f16'); q.fillStyle = g; q.fillRect(0, 0, w, h); });
  const stone = B.cell(120, 120, (q, w, h) => { q.fillStyle = '#b4aea2'; q.fillRect(0, 0, w, h); noise(q, w, h, 240, ['#c8c2b6', '#9c968a', '#a8a296'], 3); });
  const robe = B.cell(60, 60, (q, w, h) => { const g = q.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#e4e4e2'); g.addColorStop(.5, '#fbfaf6'); g.addColorStop(1, '#dadbdc'); q.fillStyle = g; q.fillRect(0, 0, w, h); }, (q, w, h) => { const g = q.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a8926c'); g.addColorStop(.3, '#5e4f39'); g.addColorStop(.7, '#4a3f2e'); g.addColorStop(1, '#a8926c'); q.fillStyle = g; q.fillRect(0, 0, w, h); });
  const metal = B.cell(30, 30, (q, w, h) => { q.fillStyle = '#4c4a46'; q.fillRect(0, 0, w, h); });
  // a plain colour with a share k of itself as light, so that small things keep their colours at night
  const tones = {}, tone = (col, k = .3) => tones[col + ':' + k] ||= B.cell(14, 14, (q, w, h) => { q.fillStyle = '#' + col.toString(16).padStart(6, '0'); q.fillRect(0, 0, w, h); }, (q, w, h) => { q.fillStyle = `rgb(${[16, 8, 0].map((b, i) => (col >> b & 255) * k * [1.15, 1, .8][i] | 0).join()})`; q.fillRect(0, 0, w, h); });
  const wood = B.cell(120, 60, (q, w, h) => { for (let y = 0; y < h; y += 15) { q.fillStyle = ['#6f4a2e', '#7c5535', '#66432a', '#745030'][y / 15]; q.fillRect(0, y, w, 14); q.fillStyle = '#2a1a10'; q.fillRect(0, y + 14, w, 1); } });
  const straw = B.cell(60, 60, (q, w, h) => { q.fillStyle = '#b8924a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#e2c27a'; for (let i = 0; i < 90; i++) { q.strokeStyle = ['#e2c27a', '#8c6a30', '#cfa85a'][i % 3]; q.beginPath(); q.moveTo((i * 37) % w, (i * 23) % h); q.lineTo((i * 37) % w + 12, (i * 23) % h + (i % 9) - 4); q.stroke(); } }, (q, w, h) => { q.fillStyle = '#5a4018'; q.fillRect(0, 0, w, h); });
  const cabin = B.cell(100, 60, (q, w, h) => { for (let y = 0; y < h; y += 12) { q.fillStyle = ['#7c5535', '#6f4a2e', '#805a39', '#745030', '#66432a'][y / 12]; q.fillRect(0, y, w, 11); q.fillStyle = '#2a1a10'; q.fillRect(0, y + 11, w, 1); } }, (q, w, h) => { for (let y = 0; y < h; y += 12) { q.fillStyle = ['#5a3718', '#4e2f14', '#5e3a1a', '#523216', '#482b12'][y / 12]; q.fillRect(0, y, w, 11); } });
  const turf = B.cell(60, 60, (q, w, h) => { q.fillStyle = '#4c5a34'; q.fillRect(0, 0, w, h); noise(q, w, h, 120, ['#3d4a2a', '#5f6f42', '#7a7a4c'], 4); });
  const bush = B.cell(120, 90, (q, w, h) => { q.clearRect(-4, -4, w + 8, h + 8); for (let i = 0; i < 330; i++) { const a = i * 2.4, r = Math.sqrt(i / 330); q.fillStyle = ['#2f4a2c', '#3c5c36', '#243b24', '#4a6b3f'][i % 4]; q.beginPath(); q.ellipse(60 + cos(a) * r * 54, 48 + sin(a) * r * 38, 6, 3.4, i, 0, 7); q.fill(); } }, (q, w, h) => { q.fillStyle = '#0b130a'; q.fillRect(0, 0, w, h); noise(q, w, h, 90, ['#1a2a16', '#060a05'], 6); });
  await breathe();
  const rose = B.cell(64, 96, (q, w, h) => {
    q.clearRect(-4, -4, w + 8, h + 8); q.strokeStyle = '#2f6a3a'; q.lineWidth = 5; q.beginPath(); q.moveTo(32, 96); q.lineTo(32, 40); q.stroke(); q.fillStyle = '#3a7c46'; for (const i of [-1, 1]) { q.beginPath(); q.ellipse(32 + i * 12, 66 + i * 5, 12, 5, i * -.5, 0, 7); q.fill(); }
    for (let k = 4; k >= 0; k--) for (let i = 0; i < 5; i++) { const a = i * 1.257 + k * .6; q.fillStyle = ['#ffffff', '#f3ecec', '#fffaf6', '#e9dfe0', '#fff'][k]; q.beginPath(); q.arc(32 + cos(a) * k * 4.4, 26 + sin(a) * k * 4, 9.5, 0, 7); q.fill(); q.strokeStyle = 'rgba(150,120,125,.55)'; q.lineWidth = 1.2; q.stroke(); }
  }, q => { q.fillStyle = '#0a1a0c'; q.fillRect(28, 44, 8, 50); const g = q.createRadialGradient(32, 26, 2, 32, 26, 27); g.addColorStop(0, '#fff6e6'); g.addColorStop(.7, '#e2c8ba'); g.addColorStop(1, '#5a4640'); q.fillStyle = g; q.beginPath(); q.arc(32, 26, 28, 0, 7); q.fill(); q.strokeStyle = 'rgba(150,95,70,.6)'; q.lineWidth = 1.8; for (let k = 1; k < 5; k++) for (let i = 0; i < 4; i++) { const a = i * 1.57 + k * .9; q.beginPath(); q.arc(32, 26, k * 5, a, a + 1.1); q.stroke(); } });
  const note = B.cell(200, 120, (q, w, h) => { q.fillStyle = '#3a2a1e'; q.fillRect(0, 0, w, h); q.fillStyle = '#efe2c6'; q.fillRect(6, 6, w - 12, h - 12); q.fillStyle = '#3a2a1e'; q.textAlign = 'center'; q.font = '700 22px "Nanum Myeongjo","Noto Serif CJK KR",serif'; q.fillText('초 봉헌', 100, 40); q.font = '500 15px "Noto Sans KR","Noto Sans CJK KR",sans-serif'; q.fillText('조용히 기도하는 곳입니다', 100, 70); q.fillText('촛불을 옮기지 말아 주세요', 100, 94); });

  await breathe();
  // ---- the grotto: a rock face with a pointed niche, built as a height field looking at the church ----
  {
    const NX = 26, NY = 16, J0 = 4, J1 = 13, I0 = 10, I1 = 16, gx = G[0], gz = G[1], base = gy(gx, gz), rnd = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    // The middle columns follow the edge of a pointed arch, so that the hole between rows J0 and J1 has a clean rim.
    const top = x => 5.3 - .15 * x * x - .3 * sin(x * 2.3) ** 2, half = j => j <= J0 ? 1.12 : j < J1 ? 1.12 * cos(max(0, (j - J0) / (J1 - J0) - .45) / .55 * PI / 2) : (j - J1) * .28;
    const P = (i, j) => { const w = half(j), x = i < I0 ? -4.7 + i / I0 * (4.7 - w) : i > I1 ? w + (i - I1) / (NX - I1) * (4.7 - w) : -w + (i - I0) / (I1 - I0) * 2 * w, rim = i >= I0 && i <= I1 ? .25 : 1, y = j / NY * top(x), r = rnd(i, j) - .5, u = rnd(i + 40, j) - .5; return [gx + x + u * .16 * rim, base + y - .15 + (j ? r * .14 * rim : 0), gz + .75 * cos(x / 4.9 * PI / 2) - y * .16 + (rnd(i, j + 9) - .5) * .5 * rim]; };
    const V = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) V.push(P(i, j)); const at = (i, j) => V[j * (NX + 1) + i];
    const sub = (cell, i, j) => { const a = (i % 5) / 5, b = (j % 5) / 5, w = cell[2] - cell[0], h = cell[3] - cell[1]; return [cell[0] + a * w, cell[1] + b * h, cell[0] + (a + .2) * w, cell[1] + (b + .2) * h]; };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (i >= I0 && i < I1 && j >= J0 && j < J1) continue; const k = .78 + rnd(i + 7, j + 3) * .34, h = Math.round(min(1, k) * 255); B.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), { cell: sub(rock, i, j), color: h << 16 | h << 8 | h }); }
    { const back = p => [gx + (p[0] - gx) * .86, p[1], gz - 1.25], band = j => { const h = warm[3] - warm[1], n = J1 - J0; return { cell: [warm[0], warm[1] + (j - J0) / n * h, warm[2], warm[1] + (j + 1 - J0) / n * h] }; }; // the niche: two cheeks, a back wall lit from below, a floor
      for (let j = J0; j < J1; j++) { const a = at(I0, j), b = at(I0, j + 1), d = at(I1, j), e = at(I1, j + 1), o = band(j); B.quad(a, back(a), back(b), b, o); B.quad(back(d), d, e, back(e), o); B.quad(back(a), back(d), back(e), back(b), o); }
      const a = at(I0, J0), d = at(I1, J0); B.quad(a, d, back(d), back(a), { cell: sub(rock, 1, 2) }); }
    for (let i = 0; i < NX; i++) { const a = at(i, NY), b = at(i + 1, NY); const m = p => [p[0], base + (p[1] - base) * .8, gz - 2]; B.quad(a, b, m(b), m(a), { cell: turf }); B.quad(m(a), m(b), [b[0], base - .3, gz - 3.4], [a[0], base - .3, gz - 3.4], { cell: turf }); } // the back of the mound, clear of the niche
    solid(gx, gz - .9, 8.6, 3.4, base - .4, base + 4.5);
    // Our Lady: a robe turned on the lathe, veil, sash, hands together
    const py = base + 1.12, z = gz - .62, L = (pts, x, y, zz, color, k = 1, cell = robe) => { const q = turned(THREE, pts, 14); B.add(q, [x, y, zz, 0, k], { cell, color }); q.dispose(); }, ball = (x, y, zz, r, color, cell = robe) => { const q = new THREE.SphereGeometry(r, 12, 9); B.add(q, [x, y, zz], { cell, color }); q.dispose(); };
    B.box(gx, py - .2, z, 1, .24, .8, { cell: stone }); L([[.3, 0], [.29, .08], [.24, .5], [.2, .85], [.235, 1.16], [.2, 1.3], [.08, 1.38]], gx, py + .04, z, 0xffffff); L([[.215, .8], [.222, .86], [.214, .92]], gx, py + .04, z, 0x6d9ad0);
    ball(gx, py + 1.55, z + .02, .115, 0xffffff, tone(0xf4e6da, .55)); { const q = turned(THREE, [[.29, 0], [.27, .34], [.17, .56], [.15, .72], [.1, .82], [.01, .87]], 14, .75, PI * 2 - 1.5); B.add(q, [gx, py + .9, z - .02], { cell: robe, color: 0xf3f6ff }); q.dispose(); }
    for (const k of [-1, 1]) B.bar([gx + k * .2, py + 1.12, z + .05], [gx + k * .03, py + 1.08, z + .25], .05, { cell: robe, sides: 6 }); B.bar([gx, py + 1.02, z + .25], [gx, py + 1.22, z + .27], .04, { cell: robe, color: 0xf4e6da, sides: 6 });
    for (const [x, zz, k] of [[-5, .4, 1.5], [-4.3, 1.25, 1], [5, .5, 1.6], [4.35, 1.3, 1.1], [-1.7, .95, .55], [1.8, 1, .6], [-5.7, -1.4, 1.7], [5.7, -1.5, 1.8]]) for (const a of [0, PI / 2]) { const w = .9 * k, h = 1.05 * k, X = gx + x, Z = gz + zz, y = base - .06, u = cos(a + x) * w, v = sin(a + x) * w; B.quad([X - u, y, Z - v], [X + u, y, Z + v], [X + u, y + h, Z + v], [X - u, y + h, Z - v], { cell: bush, normal: [0, .9, .43] }); }
    for (let i = 0; i < 2; i++) B.box(gx, base - .3, gz + 2.1 - i * .55, 6.6 - i * .9, .42 + i * .14, 1.1, { cell: stone, tile: 1.3 });
    const nx = gx + 5.6, nz = gz + 4.3, ny = gy(nx, nz); B.box(nx, ny, nz, .08, 1, .06, { cell: metal }); B.quad([nx - .42, ny + .95, nz + .05], [nx + .42, ny + .95, nz + .05], [nx + .42, ny + 1.45, nz - .06], [nx - .42, ny + 1.45, nz - .06], { cell: note }); B.quad([nx + .42, ny + .95, nz + .03], [nx - .42, ny + .95, nz + .03], [nx - .42, ny + 1.45, nz - .08], [nx + .42, ny + 1.45, nz - .08], { cell: metal });
  }
  await breathe();
  // ---- two stands of coloured glasses in four steps ----
  const cup = new THREE.CylinderGeometry(.038, .03, .085, 6, 1, true), cups = []; for (const [rx, rz] of RACK) {
    const y = gy(rx, rz); for (const k of [-1, 1]) { B.box(rx + k * 1, y, rz, .05, .8, .8, { cell: metal }); }
    for (let r = 0; r < 4; r++) { const yy = y + .62 + r * .13, zz = rz + .3 - r * .2; B.box(rx, yy, zz, 2.1, .03, .19, { cell: metal, skip: 'n' }); for (let i = 0; i < 12; i++) { const x = rx - .935 + i * .17, n = cups.length; B.add(cup, [x, yy + .072, zz], { cell: tone([0xd23a2e, 0x3a70cc, 0x35a060, 0xe8a834, 0xe8e2d2][(n * 7 + r) % 5], .55) }); cups.push([x, yy + .135, zz]); } }
    solid(rx, rz, 2.1, .85, y - .2, y + 1.1);
  }
  cup.dispose();
  const pews = PEW.map(([x, z]) => { const y = gy(x, z); for (const k of [-1, 1]) B.box(x + k * 1.45, y, z, .08, .44, .4, { cell: wood }); B.box(x, y + .42, z, 3.2, .06, .44, { cell: wood }); solid(x, z, 3.2, .45, y - .2, y + .48); return [...world(x, z), Y0 + y]; });
  await breathe();
  // ---- the crib, only in its season ----
  if (F.crib) {
    const [x, z] = CRIB, y = gy(x, z), b = (dx, dy, dz, w, h, d, o) => B.box(x + dx, y + dy, z + dz, w, h, d, o), W = { cell: cabin, tile: 1.4 };
    b(0, -.1, 0, 5.4, .26, 3.4, { cell: straw, tile: 1.1 }); for (const [i, k] of [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.3], [2.4, 1.3]]) b(i, .1, k, .16, 2.4, .16, { cell: wood }); b(0, .1, -1.45, 4.9, 2.4, .08, W); for (const i of [-1, 1]) b(i * 2.44, .1, -.5, .08, 2.1, 1.8, W);
    for (const i of [-1, 1]) { const e = [x + i * 2.95, y + 2.25, 0], r = [x, y + 3.55, 0], q = (p, dz) => [p[0], p[1], z + dz]; i > 0 ? B.wall(q(e, 1.75), q(e, -1.7), q(r, -1.7), q(r, 1.75), W) : B.wall(q(e, -1.7), q(e, 1.75), q(r, 1.75), q(r, -1.7), W); for (let j = 0; j < 9; j++) { const a = j / 9, b = (j + 1) / 9, p = (t, d) => [e[0] + (r[0] - e[0]) * t, e[1] + (r[1] - e[1]) * t - d, z + 1.77], n = i > 0 ? [a, b] : [b, a]; B.quad(p(n[0], .16 + (j * 5 % 3) * .06), p(n[1], .16 + (j * 7 % 3) * .06), p(n[1], -.04), p(n[0], -.04), { cell: straw, normal: [0, .3, .95] }); } }
    B.quad([x - 2.5, y + 2.45, z - 1.42], [x + 2.5, y + 2.45, z - 1.42], [x, y + 3.5, z - 1.42], [x, y + 3.5, z - 1.42], { cell: wood });
    const figure = (dx, dz, h, cloth, veil, turn, kneel = 0) => { const q = turned(THREE, [[.27, 0], [.25, .25], [.2, .7], [.2, 1.05], [.16, 1.2], [.06, 1.28]].map(([r, t]) => [r, t * (kneel ? .72 : 1)]), 12), k = h / 1.6, y1 = y + .16, X = x + dx, Z = z + dz, t = kneel ? .72 : 1; B.add(q, [X, y1, Z, turn, k], { cell: tone(cloth) }); q.dispose(); const e = new THREE.SphereGeometry(.12, 10, 8); B.add(e, [X + sin(turn) * .03, y1 + (1.28 * t + .1) * k, Z + cos(turn) * .03, 0, k], { cell: tone(0xd9a884) }); e.dispose(); const v = new THREE.SphereGeometry(.15, 12, 8, 0, PI * 2, 0, PI * .62); v.rotateX(-.55); B.add(v, [X - sin(turn) * .015, y1 + (1.28 * t + .11) * k, Z - cos(turn) * .015, turn, k], { cell: tone(veil) }); v.dispose(); for (const i of [-1, 1]) { const p = (u, w, q) => [X + cos(turn) * u + sin(turn) * w, y1 + q * t * k, Z - sin(turn) * u + cos(turn) * w]; B.bar(p(i * .19 * k, 0, 1.08), p(i * .04, .27 * k, .95), .05 * k, { cell: tone(cloth), sides: 6 }); } };
    figure(-.85, -.35, 1.45, 0x9db8dc, 0x5d86bf, .75, 1); figure(.85, -.45, 1.65, 0x8a6a48, 0x6a4c30, -.7); figure(-1.9, .75, 1.5, 0x7d7f6a, 0x9c8a62, 1.5); if (F.child && day.m === 1 && day.d >= 6) for (const [i, a, v] of [[0, 0x8a2f3a, 0xd9a93c], [1, 0x2f4f8a, 0xd9a93c], [2, 0x3f7a4c, 0xd9a93c]]) figure(1.7 + i * .1, .95 + i * .85, 1.6, a, v, -2.2);
    const beast = (dx, dz, k, col, horn, turn) => { const X = x + dx, Z = z + dz, u = [sin(turn), cos(turn)], p = (f, h) => [X + u[0] * f * k, y + .16 + h * k, Z + u[1] * f * k]; const q = new THREE.SphereGeometry(.34, 12, 8); q.scale(.8, .85, 1.6); B.add(q, [X, y + .16 + .42 * k, Z, turn, k], { cell: tone(col) }); q.dispose(); B.bar(p(.45, .55), p(.72, .82), .13 * k, { cell: tone(col) }); const e = new THREE.SphereGeometry(.15, 10, 7); e.scale(.8, .85, 1.35); B.add(e, [...p(.84, .84), turn, k], { cell: tone(col) }); e.dispose(); for (const i of [-1, 1]) B.bar([X + u[0] * .74 * k + u[1] * i * .1 * k, y + .16 + .95 * k, Z + u[1] * .74 * k - u[0] * i * .1 * k], [X + u[0] * .7 * k + u[1] * i * (horn ? .2 : .13) * k, y + .16 + 1.16 * k, Z + u[1] * .7 * k - u[0] * i * (horn ? .2 : .13) * k], (horn ? .025 : .04) * k, { cell: tone(horn ? 0xe8dcc0 : col), sides: 5 }); };
    beast(-1.2, -1, 1.1, 0x7a5236, 1, 1); beast(1.55, -1.02, 1, 0x8b8680, 0, -1); beast(-1.2, 1.15, .62, 0xeee6d4, 0, 1.9); beast(1, 1.25, .55, 0xe6dcc8, 0, -2.2);
    for (const i of [-1, 1]) for (const k of [-1, 1]) B.bar([x + i * .3, y + .16, z + .3 + k * .25], [x - i * .22, y + .62, z + .3 + k * .25], .03, { cell: wood, sides: 5 }); b(0, .5, .3, .9, .16, .5, { cell: straw, top: straw });
    b(0, 2.2, .9, .16, .22, .16, { cell: tone(0xffe2a0, .95) });
    for (let i = 0; i < 5; i++) { const p = (j, r) => [x + sin(j * PI / 5) * r, y + 3.95 + cos(j * PI / 5) * r, z + 1.72]; B.quad([x, y + 3.95, z + 1.78], p(i * 2 + 1, .2), p(i * 2, .46), p(i * 2 - 1, .2), { cell: tone(0xffd35c, .95) }); } solid(x, z - .4, 5.2, 2.6, y - .2, y + 2.6);
  }
  await breathe();
  // ---- light roses ----
  let roses = 0; if (F.roses) for (const [x, z] of ROSE) {
    const w = 8, d = 3.4, y = gy(x, z); for (let i = 0; i < 18; i++) for (let j = 0; j < 8; j++) {
      const X = x - w / 2 + (i + .5) * w / 18 + sin(i * 9 + j * 5) * .1, Z = z - d / 2 + (j + .5) * d / 8 + cos(i * 5 + j * 7) * .1, h = .56 + ((i * 7 + j * 3) % 5) * .045, r = h * .33, a = i * 1.7 + j, Y = gy(X, Z) - .02;
      for (const t of [a, a + PI / 2]) { const u = cos(t) * r, v = sin(t) * r; B.quad([X - u, Y, Z - v], [X + u, Y, Z + v], [X + u, Y + h, Z + v], [X - u, Y + h, Z - v], { cell: rose, normal: [0, 1, 0] }); } roses++;
    }
    await breathe();
    for (const [i, j, a, l] of [[0, -d / 2 - .2, 0, w + .4], [0, d / 2 + .2, 0, w + .4], [-w / 2 - .2, 0, 1, d + .4], [w / 2 + .2, 0, 1, d + .4]]) for (const h of [.22]) { const p = (q) => { const X = x + i + (a ? 0 : q), Z = z + j + (a ? q : 0); return [X, gy(X, Z) + h, Z]; }; B.bar(p(-l / 2), p(l / 2), .025, { cell: metal, sides: 4 }); }
    solid(x, z, w, d, y - .3, y + .7);
  }
  await breathe();
  // The child goes in last: until the Mass on the 24th the mesh is drawn without its end.
  const bare = B.i.length;
  if (F.crib) { const [x, z] = CRIB, y = gy(x, z); const q = new THREE.SphereGeometry(.13, 10, 8); q.scale(1.9, .8, .95); B.add(q, [x + .05, y + .73, z + .3], { cell: robe }); q.dispose(); const e = new THREE.SphereGeometry(.075, 10, 8); B.add(e, [x - .24, y + .75, z + .3], { cell: tone(0xe8bc9c) }); e.dispose(); }
  const mat = B.material({ alphaTest: .45, side: THREE.DoubleSide, roughness: .85 }), mesh = B.mesh(), all = mesh.geometry.index.count, child = () => feast(today().m, today().d, kit.hour()).child, cradle = () => mesh.geometry.setDrawRange(0, F.crib && !child() ? bare : all); cradle(); mesh.name = 'myeongdong-cathedral-yard'; mesh.position.set(ox, Y0, oz); mesh.rotation.y = RY; mesh.updateMatrix(); kit.scene.add(mesh);
  const unglow = kit.glow(mat, 1.35), unsolid = kit.solid(solids);

  // ---- flames: drawn in the order in which the glasses are lit, one's own first in the middle of the lower steps ----
  const order = cups.map((_, i) => i).sort((a, b) => (a * 37 + 11) % CUPS - (b * 37 + 11) % CUPS), own = [5, 6, 53, 54, 17, 18, 65, 66], seq = [...own, ...order.filter(i => !own.includes(i))];
  const fg = new THREE.BufferGeometry(), fp = new Float32Array(CUPS * 18), fi = new Uint16Array(CUPS * 24);
  seq.forEach((q, i) => { const [x, y, z] = cups[q], r = .014; fp.set([x, y - .025, z, x + r, y + .005, z, x, y + .005, z + r, x - r, y + .005, z, x, y + .005, z - r, x, y + .055, z], i * 18); for (let k = 0; k < 4; k++) { const a = i * 6, b = a + 1 + k, e = a + 1 + (k + 1) % 4; fi.set([a, b, e, a + 5, e, b], i * 24 + k * 6); } });
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setIndex(new THREE.BufferAttribute(fi, 1)); fg.computeBoundingSphere();
  const fm = new THREE.MeshBasicMaterial({ color: 0xffb347, side: THREE.DoubleSide }), flames = new THREE.Mesh(fg, fm); flames.position.copy(mesh.position); flames.rotation.y = RY; flames.matrixAutoUpdate = false; flames.updateMatrix(); flames.name = 'myeongdong-candles'; kit.scene.add(flames);
  const lit = () => { const t = today(), m = min(own.length, mine(kit.note('candles'), t.key).length), n = min(CUPS - own.length, burning(kit.hour(), t.m, t.d)); fg.setDrawRange((own.length - m) * 24, (m + n) * 24); return m; }; // the own glasses nearest to the others are lit first, so one range is enough

  // ---- light on the ground at the niche, the crib and the roses ----
  const rows = [[G[0], G[1] + 2.6, 1.5], [RACK[0][0], RACK[0][1] + .9, 1.1], [RACK[1][0], RACK[1][1] + .9, 1.1], ...(F.crib ? [[CRIB[0], CRIB[1] + 1.6, 1.6]] : []), ...(F.roses ? ROSE.flatMap(([x, z]) => [[x - 2.6, z, 1.2], [x + 2.6, z, 1.2]]) : [])].map(([x, z, k]) => { const [X, Z] = world(x, z); return [X, Z, Y0 + gy(x, z) + 1.6, '', 0, s, c, 1, k, 2.4, 1]; });
  let spill = false; const light = on => { const l = globalThis.__game?.streetlights; if (!l || on === spill) return; spill = on; if (on) (l.areaFronts ||= new Map()).set(kit.id, rows); else l.areaFronts?.delete(kit.id); };
  const pray = [[-3.4, -53.3], [3, -53.2], [4.4, -53.5], [-.9, -54.6], [1.2, -52.4], [-5.2, -53.4]].map(([x, z], i) => { const [X, Z] = world(x, z), [a, b] = world(G[0], G[1]); return { i: 'mc:' + i, x: X, z: Z, y: kit.face(X, Z, a, b), q: 11 + i * 97, ph: false, ac: 'work_focus' }; });
  const people = gatherPeople((x, z) => hypot(x - ox, z - oz) > 160 ? null : pray.slice(0, kit.hour() < 6 || kit.hour() > 22 ? 1 : today().m === 12 ? 6 : 3));

  // ---- what one can do ----
  let sat = 0, seat = null, rung = null, strokes = angelus(), k = 0, last = kit.hour();
  const candles = () => mine(kit.note('candles'), today().key);
  async function offer(who) {
    if (!await kit.pay(CANDLE, '초를 하나 받아 불을 옮겨 붙였어요.')) return false;
    kit.note('candles', [...candles(), { day: today().key, who }].slice(-own.length)); lit(); kit.act('gift', '🕯️'); kit.once('candle', 30); globalThis.__koopSfx?.cue?.('ripple_chime', .25);
    setTimeout(() => kit.toast('촛불이 오늘 밤까지 이 자리에서 타요. 마음에 떠올린 이: {who}', { who: kit.tr(who) }), 1800);
  }
  function stand() {
    const list = candles(), sub = ['빛깔 유리잔에 담긴 초예요. 잠시 마음을 모으고 한 사람을 떠올려 보세요.'];
    if (list.length) sub.unshift(kit.fill('오늘 켠 초 {n}개가 아직 타고 있어요: {who}', { n: list.length, who: list.map(q => kit.tr(q.who)).join(', ') }));
    kit.menu('🕯️ ' + kit.tr('초 봉헌'), sub, list.length >= own.length ? [['가만히 바라보기', null, () => { kit.act('heal', '🕯️'); }]] : WHO.map(([who, say]) => [say, CANDLE, () => offer(who)]));
  }
  const rest = p => { const [a, b] = world(G[0], G[1]), yaw = kit.face(p[0], p[1], a, b); sat = 0; st.camYaw = yaw + PI; seat = kit.ride({ at: (t, dt) => { sat += dt; return { x: p[0], y: p[2], z: p[1], yaw }; }, sit: .46, leave: true, done: () => { seat = null; } }); };
  const bellText = () => { const n = toBell(kit.hour()); return n < 1 ? kit.fill('다음 종까지 {n}분 남았어요.', { n: Math.max(1, Math.round(n * 60)) }) : kit.fill('다음 종은 {h}시에 울려요.', { h: BELLS.find(b => b > kit.hour()) ?? BELLS[0] }); };
  const rackAt = RACK.map(([x, z]) => world(x, z + 1.1)), cribAt = world(CRIB[0], CRIB[1] + 2.6), roseAt = [[27, 48], [33.6, 48]].map(p => world(...p)), door = world(4.5, 41.5);
  let wait = 0;
  return {
    offer, ring: () => { rung = 0; k = 0; }, roses,
    near(x, z, out) {
      for (const [a, b] of rackAt) kit.point(out, x, z, { x: a, z: b, r: 1.7, icon: '🕯️', label: candles().length ? '내가 켠 촛불 보기' : '초 하나 켜기', run: stand });
      for (const p of pews) kit.point(out, x, z, { x: p[0], z: p[1], r: 1.5, icon: '🪑', label: '조용히 앉아 있기', run: () => rest(p) });
      if (F.crib) kit.point(out, x, z, { x: cribAt[0], z: cribAt[1], r: 2.2, icon: '⭐', label: '구유 들여다보기', run: () => { const born = child(); kit.menu('⭐ ' + kit.tr('성탄 구유'), born ? ['아기가 구유에 누워 있어요.', '성탄 밤 미사에서 아기를 이 자리에 모셔요.'] : ['구유가 아직 비어 있어요.', '24일 밤 미사가 되면 아기를 이 자리에 모셔요. 그때 다시 와 보세요.'], [['가만히 바라보기', null, () => { kit.act('heal', '⭐'); kit.once(born ? 'crib-child' : 'crib', 20); }]]); } });
      if (F.roses) for (const [a, b] of roseAt) kit.point(out, x, z, { x: a, z: b, r: 2, icon: '🌹', label: '빛 장미 사이에서 사진 찍기', run: () => { globalThis.__koopSfx?.cue?.('shutter', .7); kit.act('flash', '📸'); if (kit.night() < .4) return kit.toast('낮에는 하얀 꽃밭이에요. 해가 지면 송이마다 불이 켜져요.'); kit.once('roses', 20); kit.toast('장미 {n}송이의 빛이 얼굴을 비춰요.', { n: roses }); } });
      kit.point(out, x, z, { x: door[0], z: door[1], r: 1.8, low: 1, icon: '🔔', label: '성당 안내판 읽기', run: () => kit.menu('🔔 ' + kit.tr('명동대성당'), ['1898년에 지은 고딕 벽돌 성당이고, 종탑은 십자가까지 약 47미터예요.', bellText(), '성당 뒤로 돌아가면 성모동굴과 초를 켜는 곳이 있어요.'], [['고개 끄덕이기', null, () => { kit.once('sign', 10); }]]) });
    },
    step(dt, far) {
      const h = kit.hour(), b = bellBetween(last, h); last = h; if (b != null) { rung = 0; k = 0; }
      if (rung != null) { rung += dt; while (k < strokes.length && strokes[k] <= rung) { globalThis.__koopSfx?.cue?.('temple_bell', .9, ...world(0, 34), { own: true, rate: 1.75 + (k > 8 && k % 2 ? .22 : 0) }); k++; } if (k >= strokes.length) rung = null; if (rung > 20 && rung - dt <= 20 && far < 120) kit.once('bell', 30).then(first => first && kit.toast('종소리가 마당을 채우는 동안 모두가 잠시 멈췄어요.')); }
      if (seat && sat > 20) { sat = -1e9; kit.act('heal', '🕯️'); kit.once('sit', 20).then(() => kit.toast('촛불이 조용히 흔들려요. 마음이 조금 가벼워졌어요.')); }
      if ((wait -= dt) > 0) return; wait = .14; const n = kit.night(); fm.color.setRGB(1, .52 + .1 * Math.random(), .16).multiplyScalar(1.1 + n * (.9 + Math.random() * .5));
      if ((this.slow = (this.slow || 0) + 1) % 8 === 1) { lit(); cradle(); people.hook(); light(n > .3); }
    },
    dispose() { seat?.stop?.(); people.dispose(); light(false); unglow(); unsolid(); flames.removeFromParent(); fg.dispose(); fm.dispose(); B.dispose(); },
  };
}

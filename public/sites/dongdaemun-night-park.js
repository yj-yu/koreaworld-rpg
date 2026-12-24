// Heunginjimun Park on the slope north of the gate and the Hanyang wall that climbs from it to Naksan: lawn, stone steps, silver
//   grass, benches with the view over the gate to the towers, lights at the foot of the wall.
// Facts: the park lies on the ground of a former hospital (2010, 11,519 m2), silver grass and the look down on the gate, inscribed
//   stones in the wall by the road (mediahub.seoul.go.kr/archives/2000448, 2012748); the inscription of 1706 with the chief mason
//   O Yu-seon (sidae.com/article/2017022107508068701); wall path 2.1 km, about an hour, soft light on the wall at night
//   (mediahub.seoul.go.kr/archives/2017555). Estimates: heights and line of the wall between the fixed points, the name stone at the
//   entrance, number and places of benches, lamps and steps.
import { hash, SKIES, skyOf, inFrame } from './dongdaemun-night-rules.js';
const { sin, cos, hypot, atan2, max, min, round, floor, random, PI, abs } = Math, R = (a, b) => a + random() * (b - a);
const EDGE = [2711, -691, 2710, -679, 2694, -678, 2677, -694, 2650, -692, 2719, -584, 2736, -564, 2742, -560, 2756, -557, 2794, -565, 2792, -613, 2779, -645, 2762, -662, 2746, -668];
const PATHS = [ // the climb through the park first, then its other paths and the pavement along the road (from the map of the game)
  [2758, -561, 2753, -576, 2759, -585, 2769, -586, 2778, -586, 2780, -589, 2780, -601, 2777, -616, 2773, -623, 2766, -644, 2758, -654], [2769, -586, 2762, -594, 2755, -598, 2743, -600, 2736, -601, 2731, -599, 2714, -587, 2702, -581],
  [2735, -596, 2744, -589, 2751, -581, 2753, -576], [2712, -541, 2723, -552, 2739, -562, 2741, -565, 2751, -561, 2758, -561, 2766, -559, 2782, -562, 2794, -565], [2741, -565, 2732, -565, 2714, -587, 2698, -614, 2679, -640, 2658, -665, 2652, -678, 2642, -692],
  [2672, -622, 2686, -631, 2697, -638, 2698, -648, 2693, -655, 2698, -661, 2711, -648, 2717, -632, 2724, -606, 2731, -599], [2716, -640, 2728, -638, 2740, -629, 2773, -623]];
const LOW = [[2794, -572], [2793.4, -590], [2791.5, -606], [2787, -622], [2781, -637], [2771, -651], [2760, -662], [2751, -669.5]];
const HIGH = [[2730, -697], [2732, -714], [2735, -731], [2735.6, -745], [2735, -760], [2737, -776], [2739, -790], [2738, -802], [2735.6, -815], [2734, -830], [2734, -846], [2735, -863]];
const GATE = [2791, -516], VIEW = [2747, -606], LOOK = atan2(GATE[0] - VIEW[0], GATE[1] - VIEW[1]) - .3; // the benches look between the gate and the towers
const far = (list, x, z) => { let d = 1e9; for (const p of list) for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, t = max(0, min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))); d = min(d, hypot(ax + bx * t - x, az + bz * t - z)); } return d; };
const inside = (P, x, z) => { let c = false; for (let i = 0, n = P.length / 2; i < n; i++) { const j = (i + n - 1) % n, b = P[2 * i + 1], f = P[2 * j + 1]; if (b > z !== f > z && x < (P[2 * j] - P[2 * i]) * (z - b) / (f - b) + P[2 * i]) c = !c; } return c; };

function sheet(s) {
  const month = globalThis.__game?.month ?? new Date().getMonth() + 1, dry = month >= 11 || month <= 3, A = { dry };
  const stones = (c, w, h, rows, round_) => { c.fillStyle = '#857b6b'; c.fillRect(0, 0, w, h); const rh = h / rows; for (let j = 0; j < rows; j++) { let x = -(j % 2) * rh * .4; while (x < w) { const a = rh * R(.85, round_ ? 1.9 : 1.35), l = R(58, 74); c.fillStyle = `hsl(${R(30, 42)},${R(9, 20)}%,${l}%)`; c.beginPath(); c.roundRect(x + 1.4, j * rh + 1.4, min(a, w - x + (x < 0 ? x : 0) + rh) - 2.8, rh - 2.8, round_ ? rh * .2 : 4); c.fill(); c.fillStyle = 'rgba(255,250,235,.16)'; c.fillRect(x + 4, j * rh + 3, a - 9, 2.5); c.fillStyle = 'rgba(40,32,20,.18)'; c.fillRect(x + 4, (j + 1) * rh - 6, a - 9, 3); for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(${random() < .5 ? '50,42,30' : '235,228,210'},${R(.05, .16)})`; c.fillRect(x + R(2, a - 5), j * rh + R(2, rh - 5), R(1, 6), R(1, 4)); } x += a; } } };
  const foot = (a, b) => (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'multiply'; for (let x = 0; x < w; x += w / 2) { const q = c.createRadialGradient(x + w / 4, h, 4, x + w / 4, h * .8, w * .36); q.addColorStop(0, '#fff'); q.addColorStop(1, '#8a8274'); c.fillStyle = q; c.fillRect(x, 0, w / 2, h); } c.globalCompositeOperation = 'source-over'; };
  A.square = s.cell(488, 236, (c, w, h) => stones(c, w, h, 4, 0), foot('#a8763c', '#54371a')); A.squareUp = s.cell(488, 236, (c, w, h) => stones(c, w, h, 4, 0), foot('#54371a', '#20150b'));
  A.loaf = s.cell(488, 236, (c, w, h) => stones(c, w, h, 5, 1), foot('#a8763c', '#54371a')); A.loafUp = s.cell(488, 236, (c, w, h) => stones(c, w, h, 5, 1), foot('#54371a', '#20150b'));
  A.merlon = s.cell(244, 76, (c, w, h) => { stones(c, w, h, 3, 0); c.fillStyle = '#14110d'; for (const x of [.2, .5, .8]) c.fillRect(w * x - 5, h * .4, 10, 15); c.fillStyle = '#6b6152'; c.fillRect(0, 0, 2, h); }, (c, w, h) => { c.fillStyle = '#2b1a0b'; c.fillRect(0, 0, w, h); });
  A.cap = s.cell(116, 28, (c, w, h) => { c.fillStyle = '#a79f90'; c.fillRect(0, 0, w, h); c.fillStyle = '#6f6759'; for (let x = 0; x < w; x += 29) c.fillRect(x, 0, 2, h); });
  A.text = s.cell(244, 150, (c, w, h) => { stones(c, w, h, 5, 0); const st = (x, y, a, b, lines) => { c.fillStyle = '#c9c0ae'; c.fillRect(x, y, a, b); c.strokeStyle = '#6a604f'; c.lineWidth = 2; c.strokeRect(x, y, a, b); c.fillStyle = '#3b3325'; c.font = `bold ${(b - 8) / 4.4 | 0}px serif`; c.textAlign = 'center'; c.textBaseline = 'top'; lines.forEach((t, i) => [...t].forEach((ch, k) => c.fillText(ch, x + a - (i + .5) * a / lines.length, y + 5 + k * (b - 8) / 4.1))); };
    st(150, 30, 58, 60, ['訓局', '一牌頭']); st(86, 30, 60, 60, ['石手', '都邊首', '吳有善']); st(10, 30, 72, 60, ['康熙四', '十五年', '四月日', '改築']); }, foot('#e0a050', '#8a5a26'));
  A.grass = s.cell(244, 244, (c, w, h) => { c.fillStyle = dry ? '#8d8260' : '#5f7a3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { c.strokeStyle = dry ? `hsl(${R(38, 58)},${R(13, 26)}%,${R(33, 56)}%)` : `hsl(${R(78, 104)},${R(28, 46)}%,${R(24, 44)}%)`; c.lineWidth = R(.6, 1.5); const x = R(0, w), y = R(0, h); for (const [a, b] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) if (x + a > -9 && x + a < w + 9 && y + b > -9 && y + b < h + 9) { c.beginPath(); c.moveTo(x + a, y + b); c.lineTo(x + a + R(-3, 3), y + b - R(3, 8)); c.stroke(); } } }, (c, w, h) => { c.fillStyle = '#0f0d08'; c.fillRect(0, 0, w, h); });
  A.slab = s.cell(116, 116, (c, w, h) => { c.fillStyle = '#b3ada2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${random() < .5 ? '60,56,50' : '240,236,228'},${R(.08, .25)})`; c.fillRect(R(0, w), R(0, h), 1.6, 1.6); } c.strokeStyle = '#7d776c'; c.lineWidth = 2; c.strokeRect(0, 0, w, h / 2); c.strokeRect(-w / 2, h / 2, w, h / 2); }, (c, w, h) => { c.fillStyle = '#2b2317'; c.fillRect(0, 0, w, h); });
  A.wood = s.cell(116, 28, (c, w, h) => { c.fillStyle = '#7a5333'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${random() < .5 ? '40,22,10' : '190,140,90'},.18)`; c.fillRect(0, R(0, h), w, 1); } }, (c, w, h) => { c.fillStyle = '#20140a'; c.fillRect(0, 0, w, h); });
  A.name = s.cell(244, 70, (c, w, h) => { c.fillStyle = '#bdb6a8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(50,46,40,${R(.05, .2)})`; c.fillRect(R(0, w), R(0, h), 2, 2); } c.fillStyle = '#2c2721'; c.font = 'bold 34px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('흥인지문공원', w / 2, h * .54, w - 24); }, (c, w, h) => { c.fillStyle = '#4a3a24'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c0906'; c.font = 'bold 34px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('흥인지문공원', w / 2, h * .54, w - 24); });
  const board = dim => (c, w, h) => { c.fillStyle = dim ? '#5c5648' : '#f1ece0'; c.fillRect(0, 0, w, h); c.fillStyle = dim ? '#1d2a22' : '#2c4a3a'; c.fillRect(0, 0, w, 24); c.fillStyle = dim ? '#cfc7b4' : '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.fillText('한양도성 순성길 낙산구간', w / 2, 17, w - 10); c.strokeStyle = dim ? '#8e3a26' : '#b8482f'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * .7, h - 18); c.bezierCurveTo(w * .8, h * .6, w * .45, h * .6, w * .5, h * .4); c.quadraticCurveTo(w * .5, 36, w * .25, 38); c.stroke(); c.fillStyle = dim ? '#15120d' : '#333'; c.font = '10px sans-serif'; c.fillText('흥인지문', w * .72, h - 6); c.fillText('낙산공원', w * .7, h * .42); c.fillText('혜화문', w * .2, 54); c.fillText('2.1km 약 1시간', w * .26, h - 20); };
  A.board = s.cell(170, 116, board(0), board(1));
  A.lamp = s.cell(20, 20, (c, w, h) => { c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h); }, (c, w, h) => { c.fillStyle = '#ffdc9c'; c.fillRect(0, 0, w, h); });
  { // silver grass, cut out: the margin is emptied too
    const W = 116, H = 150, uv = A.reed = s.cell(W, H, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = R(w * .34, w * .66), e = x + R(-.42, .42) * w, t = R(h * .18, h * .6); c.strokeStyle = dry ? `hsl(${R(36, 48)},${R(28, 45)}%,${R(38, 62)}%)` : `hsl(${R(75, 100)},35%,${R(28, 45)}%)`; c.lineWidth = R(1.2, 2.4); c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x, h * .5, e, t); c.stroke(); } if (month >= 9 || month <= 3) for (let i = 0; i < 12; i++) { const x = R(w * .15, w * .85), y = R(6, 34); c.strokeStyle = '#c9b68c'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(w / 2 + (x - w / 2) * .3, h); c.quadraticCurveTo(w / 2 + (x - w / 2) * .5, h * .5, x, y + 26); c.stroke(); for (let k = 0; k < 16; k++) { c.strokeStyle = `rgba(${R(222, 245) | 0},${R(210, 232) | 0},${R(190, 214) | 0},1)`; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + k * 1.7); c.lineTo(x + R(-6, 6), y + k * 1.7 + R(2, 8)); c.stroke(); } } });
    const x = uv[0] * s.w, y = (1 - uv[3]) * s.h, c = s.day; c.clearRect(x - 4, y - 4, W + 8, 4); c.clearRect(x - 4, y + H, W + 8, 4); c.clearRect(x - 4, y, 4, H); c.clearRect(x + W, y, 4, H); }
  return A;
}

export async function create(kit) {
  const { THREE, st } = kit, G = () => globalThis.__game, tr = kit.tr, next = () => new Promise(requestAnimationFrame), Y = kit.ground, solids = [];
  const s = new kit.Shape(THREE, { w: 1024, h: 1024 }), A = sheet(s); await next();
  const roofed = (x, z) => { const r = kit.coll.roofAt?.(x, z, Infinity); return Number.isFinite(r) && r > Y(x, z) + 1.5; };

  // ---- lawn: squares of 4 m, cut along the paths, the edge of the park, the houses and the terrace
  const STEP = 3.2, UP = [cos(LOOK), -sin(LOOK)], edge = [[...EDGE, EDGE[0], EDGE[1]]], field = new Map(), wallLine = [LOW.flat()], sub = [A.grass[0] + .016, A.grass[1] + .016, A.grass[2] - A.grass[0] - .032, A.grass[3] - A.grass[1] - .032];
  const f = (x, z) => { const k = x * 4096 + z; let v = field.get(k); if (v === undefined) field.set(k, v = !inside(EDGE, x, z) || roofed(x, z) || roofed(x + 1.6, z) || roofed(x - 1.6, z) || roofed(x, z + 1.6) || roofed(x, z - 1.6) ? -1.2 : min(3, far(edge, x, z) - 2.6, far(PATHS, x, z) - 1.7, far(wallLine, x, z) - 1.3, max(abs((x - VIEW[0]) * UP[0] + (z - VIEW[1]) * UP[1]) - 6.3, abs((x - VIEW[0]) * sin(LOOK) + (z - VIEW[1]) * cos(LOOK) - .7) - 3.2) + .3)); return v; };
  const flat = new THREE.Color(); let made = 0, line = 0;
  for (let z = -696; z < -556; z += STEP) { for (let x = 2652; x < 2796; x += STEP) {
    const c = [[x, z + STEP], [x + STEP, z + STEP], [x + STEP, z], [x, z]], v = c.map(p => f(...p)); if (v.every(q => q <= 0)) continue; const poly = [];
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], p = v[i], q = v[(i + 1) % 4]; if (p > 0) poly.push(a); if (p > 0 !== q > 0) { const t = p / (p - q); poly.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
    if (poly.length < 3) continue; const k = s.p.length / 3; flat.setHSL(.11, .1, .82 + .12 * hash(x, z));
    for (const [a, b] of poly) { s.p.push(a, Y(a, b) + .1, b); s.n.push(0, 1, 0); s.u.push(sub[0] + sub[2] * (a - x) / STEP, sub[1] + sub[3] * (z + STEP - b) / STEP); s.c.push(flat.r, flat.g, flat.b); } for (let i = 1; i + 1 < poly.length; i++) s.i.push(k, k + i, k + i + 1); made++;
  } if (++line % 6 === 0) await next(); }

  // ---- the wall. Inside one looks over the parapet, outside it stands high above the street
  function wall(line, up, low) {
    const pts = []; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], [c, d] = line[i + 1], n = max(1, round(hypot(c - a, d - b) / 4)); for (let k = 0; k < n; k++) pts.push([a + (c - a) * k / n, b + (d - b) * k / n]); } pts.push(line.at(-1));
    const N = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // to the east, outside
    const tops = pts.map(([x, z], i) => { const [n, m] = N[i]; return max(Y(x - n * 1.6, z - m * 1.6) + .25, Y(x + n * 1.8, z + m * 1.8) + up); }); for (let k = 0; k < 2; k++) for (let i = 1; i + 1 < tops.length; i++) tops[i] = max(tops[i] * .5 + (tops[i - 1] + tops[i + 1]) * .25, tops[i] - .3);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], [an, am] = N[i], [bn, bm] = N[i + 1], O = (o, y0, y1) => [[ax + an * o, y0[0], az + am * o], [bx + bn * o, y0[1], bz + bm * o], [bx + bn * o, y1[0], bz + bm * o], [ax + an * o, y1[1], az + am * o]];
      const t = [tops[i], tops[i + 1]], g = o => [Y(ax + an * o, az + am * o) - .3, Y(bx + bn * o, bz + bm * o) - .3], face = (o, base, cells, back) => { const h = max(t[0] - base[0], t[1] - base[1]), rows = max(1, round(h / 2)); for (let j = 0; j < rows; j++) { const q = O(o, [0, 1].map(e => base[e] + (t[e] - base[e]) * j / rows), [1, 0].map(e => base[e] + (t[e] - base[e]) * (j + 1) / rows)); back ? s.quad(q[1], q[0], q[3], q[2], { cell: cells[min(1, j)] }) : s.quad(...q, { cell: cells[min(1, j)] }); } };
      const cells = low ? [A.square, A.squareUp] : [A.loaf, A.loafUp], P = [t[0] + 1.12, t[1] + 1.12], up2 = [P[1], P[0]], o1 = O(.92, t, up2), o2 = O(.3, t, up2);
      face(1, g(1), low && i === 2 ? [A.text, A.squareUp] : cells, false); if (max(t[0] - g(-1)[0], t[1] - g(-1)[1]) > .5) face(-1, g(-1), cells, true);
      s.quad(...o1, { cell: A.merlon }).quad(o2[1], o2[0], o2[3], o2[2], { cell: A.merlon });
      const r0 = O(1.02, up2, up2), mid = O(.61, [P[0] + .16, P[1] + .16], [P[1] + .16, P[0] + .16]), r1 = O(.2, up2, up2), e = { cell: A.cap, normal: [an, 1.4, am] }, w = { cell: A.cap, normal: [-an, 1.4, -am] };
      r0[0][1] = r1[0][1] = P[0] - .02; r0[1][1] = r1[1][1] = P[1] - .02; s.quad(r0[0], r0[1], mid[1], mid[0], e).quad(r1[1], r1[0], mid[0], mid[1], w);
      const w0 = O(.3, t, t), w1 = O(-1, t, t); s.quad(w1[0], w0[0], w0[1], w1[1], { cell: A.cap, normal: [0, 1, 0] });
      solids.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: 2, d: hypot(bx - ax, bz - az) + .1, yaw: atan2(bx - ax, bz - az), y0: min(...g(1), ...g(-1)), y1: min(...P) });
    }
    for (const i of [0, pts.length - 1]) { const [x, z] = pts[i], [n, m] = N[i], y = min(Y(x + n, z + m), Y(x - n, z - m)) - .4; s.box(x, y, z, 2.14, tops[i] + .1 - y, .6, { yaw: atan2(m, -n), cell: low ? A.square : A.loaf, tile: 2.2, tileY: 2 }); s.box(x + n * .61, tops[i] + .1, z + m * .61, .8, 1.2, .5, { yaw: atan2(m, -n), cell: A.cap, tile: 1, tileY: .4 }); }
  }
  wall(LOW, 2.3, true); await next(); wall(HIGH, 2.6, false); await next();

  // ---- terrace, benches, steps, stones, lamps, grass
  const look = LOOK;
  // the paving lies on the slope itself: the walking code lifts nobody onto a low platform (it needs a metre of air), so there is none
  const at = (a, d) => [VIEW[0] + a * cos(look) + d * sin(look), VIEW[1] - a * sin(look) + d * cos(look)], P = (a, d, y = 0) => { const q = at(a, d); return [q[0], Y(...q) + .07 + y, q[1]]; };
  { const A0 = -6.4, D0 = -2.5, W = 1.6; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const a = A0 + i * W, d = D0 + j * W; s.wall(P(a, d + W), P(a + W, d + W), P(a + W, d), P(a, d), { cell: A.slab, tile: W, color: 0xcfcabf }); }
    const rim = [...Array(8)].flatMap((_, i) => [[A0 + i * W, D0 + 4 * W, A0 + (i + 1) * W, D0 + 4 * W], [A0 + (i + 1) * W, D0, A0 + i * W, D0]]).concat([...Array(4)].flatMap((_, j) => [[A0 + 8 * W, D0 + (j + 1) * W, A0 + 8 * W, D0 + j * W], [A0, D0 + j * W, A0, D0 + (j + 1) * W]])); for (const [a, d, e, g] of rim) s.wall(P(a, d, -.35), P(e, g, -.35), P(e, g), P(a, d), { cell: A.cap, tile: W }); }
  const seats = [], bench = (x, z, yaw, view) => { const y = Y(x, z) + (view ? .07 : .04), at = (a, d) => [x + a * cos(yaw) + d * sin(yaw), z - a * sin(yaw) + d * cos(yaw)], b = (a, h, d, w, t, l, o) => { const p = at(a, d); s.box(p[0], y + h, p[1], w, t, l, { yaw, ...o }); }; for (const a of [-.66, .66]) b(a, -.14, 0, .07, .56, .42, { color: 0x33363a }); for (const d of [-.15, 0, .15]) b(0, .42, d, 1.7, .045, .13, { cell: A.wood, skip: '' }); for (const h of [.6, .78]) b(0, h, -.25, 1.7, .13, .035, { cell: A.wood, skip: '' }); for (const a of [-.66, .66]) b(a, .42, -.25, .05, .5, .05, { color: 0x33363a }); seats.push({ x, z, y, yaw, view }); solids.push({ x, z, w: 1.7, d: .5, yaw, y0: y - .2, y1: y + .9 }); };
  for (const [a, d] of [[-3.5, .2], [-1.2, .5], [1.2, .5], [3.5, .2]]) bench(VIEW[0] + a * cos(look) + d * sin(look), VIEW[1] - a * sin(look) + d * cos(look), look - a * .05, true);
  bench(2768.4, -597.4, .5); bench(2786.6, -604, -PI / 2 - .2); bench(2741, -585.6, .5);
  for (const p of [PATHS[0].slice(0, 20)]) { let lx = p[0], lz = p[1], last = Y(lx, lz); for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = hypot(dx, dz); for (let t = 0; t < l; t += .5) { const x = p[i] + dx * t / l, z = p[i + 1] + dz * t / l, y = Y(x, z); if (abs(y - last) > .13 && hypot(x - lx, z - lz) > .45 && abs(Y(x + dx / l, z + dz / l) - Y(x - dx / l, z - dz / l)) > .14) { s.box(x, y - .12, z, 2.5, .2, .36, { yaw: atan2(dx, dz), cell: A.cap }); last = y; lx = x; lz = z; } } } }
  { const x = 2749.6, z = -567.4, y = Y(x, z); s.box(x, y - .1, z, 3.5, .3, .95, { cell: A.cap, yaw: .12 }); s.box(x, y + .2, z, 3.1, .92, .5, { yaw: .12, skip: 'bnewt', cell: A.name }); s.box(x, y + .2, z, 3.1, .92, .5, { yaw: .12, skip: 'bs', color: 0xb7b0a2 }); solids.push({ x, z, w: 3.5, d: .95, yaw: .12, y0: y - .2, y1: y + 1.1 }); }
  const map = [2759.8, -564.6, .1]; { const [x, z, yaw] = map, y = Y(x, z); for (const a of [-.62, .62]) s.box(x + a * cos(yaw), y, z - a * sin(yaw), .07, 1.95, .07, { color: 0x3a3d40 }); s.box(x, y + .92, z, 1.36, .94, .07, { yaw, cell: A.board, skip: 'tbewn' }); s.box(x, y + .92, z, 1.36, .94, .07, { yaw, color: 0x4a4d50, skip: 's' }); solids.push({ x, z, w: 1.4, d: .2, yaw, y0: y, y1: y + 1.9 }); }
  const lamps = []; for (const p of PATHS) { let run = 5; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = hypot(dx, dz); while (run < l) { const x = p[i] + dx * run / l - dz / l * 1.75, z = p[i + 1] + dz * run / l + dx / l * 1.75; if (f(x, z) > -.05 && !roofed(x, z) && !lamps.some(q => hypot(q[0] - x, q[1] - z) < 7) && hypot(x - VIEW[0], z - VIEW[1]) > 8) { const y = Y(x, z); s.box(x, y, z, .13, .62, .13, { color: 0x3b3e41, skip: 'bt' }); s.box(x, y + .62, z, .15, .16, .15, { cell: A.lamp }); s.box(x, y + .78, z, .19, .03, .19, { color: 0x2c2f31 }); lamps.push([x, z]); } run += 10; } run -= l; } }
  const reed = (x, z, k) => { const y = Y(x, z) - .05, h = 1.15 + .55 * hash(k, 1), w = .55 + .2 * hash(k, 2), a = hash(k, 3) * PI; for (const q of [a, a + PI / 2]) { const e = [x - cos(q) * w, y, z - sin(q) * w], g = [x + cos(q) * w, y, z + sin(q) * w], u = [g[0], y + h, g[2]], v = [e[0], y + h, e[2]], o = { cell: A.reed, normal: [0, 1, 0] }; s.quad(e, g, u, v, o).quad(g, e, v, u, o); } };
  let reeds = 0; for (let k = 0; k < 900 && reeds < 130; k++) { const j = floor(hash(k, 51) * (LOW.length - 2)), t = hash(k, 52), o = 1.9 + 3.4 * hash(k, 53), [a, b] = LOW[j], [c, d] = LOW[j + 1], x = a + (c - a) * t - o, z = b + (d - b) * t - o * .3 * (j > 3 ? -1 : 0); if (k % 3 && f(x, z) > .1 && far(PATHS, x, z) > 2) { reed(x, z, k); reeds++; } else if (!(k % 3)) { const u = 2743 + 13 * hash(k, 54), v = -574 - 9 * hash(k, 55); if (f(u, v) > .3 && hypot(u - 2749.6, v + 567) > 4) { reed(u, v, k); reeds++; } } }
  await next();
  const mesh = s.mesh({ alphaTest: .5, roughness: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), offGlow = kit.glow(mesh.material, .8), off = kit.solid(solids); kit.scene.add(mesh);

  // ---- sitting down to watch the lights, the skies one has seen, the picture
  const hour = () => kit.hour(), sky = () => skyOf(hour(), G()?.weather?.mode || ''), had = () => SKIES.filter((_, i) => kit.done('sky' + i)).length; let sat = null, clock = 0, told = 0;
  const TALK = [ // by the sky one sees, then by day
    ['첫차 불빛이 종로로 들어와요.', '밤새 일한 짐꾼들이 국밥집으로 내려가요.', '성벽 조명이 하나씩 꺼지고 하늘이 옅어져요.'],
    ['지붕 끝에 해가 걸렸어요. 단청이 제일 붉은 때예요.', '두타 쪽 창문이 한 칸씩 켜지기 시작해요.', '퇴근하는 버스가 문을 한 바퀴 돌아 나가요.'],
    ['문루 아래로 차 불빛이 강물처럼 흘러요.', '저 너머 쇼핑몰은 이제 막 손님이 몰릴 시간이에요.', '저녁 8시가 넘으면 노란 천막에도 불이 들어와요.'],
    ['남들이 잘 때 도매상가 불은 더 환해요.', '지방으로 가는 트럭이 새벽 3시쯤 떠나요.', '택시 몇 대뿐이라 신호등 바뀌는 게 다 보여요.'],
    ['젖은 도로에 불빛이 두 배로 번져요.', '기와 끝에서 빗물이 줄지어 떨어져요.', '우산들이 횡단보도를 한꺼번에 건너요.'],
    ['지붕 골마다 눈이 쌓여요.', '눈이 오면 동대문도 조금 조용해져요.', '성벽 위로 눈송이가 불빛을 지나가요.']];
  const DAY = ['낮에는 옹성이 문을 감싼 모양이 잘 보여요.', '이 자리는 옛날에 병원이 있던 언덕이에요.', '해 질 무렵에 다시 오면 다른 곳 같을 거예요.'];
  function sit(q) {
    const at = { x: q.x + sin(q.yaw) * .04, y: q.y, z: q.z + cos(q.yaw) * .04, yaw: q.yaw }; st.camYaw = q.yaw + PI; st.camPitch = .1; clock = 3; told = floor(hour() * 7) % 3;
    sat = kit.ride({ at: () => at, sit: .45, leave: true, done: () => { sat = null; } }); sat.view = q.view; sat.t = 0; sat.said = 0; kit.toast(q.view ? '앉았어요. 천천히 둘러보세요. 걷는 키를 누르면 일어나요.' : '잠깐 쉬어 가요. 걷는 키를 누르면 일어나요.');
  }
  function photo() { G()?.ui?.photo ? G().ui.photo(1) : G()?.ensureUi?.().then(u => u?.photo?.(1)); }
  const shot = e => {
    if (e.detail?.fx !== 'flash' || hypot(st.pos.x - VIEW[0], st.pos.z - VIEW[1]) > 45) return; const c = G()?.camera; if (!c) return; const m = c.matrixWorld.elements; if (!inFrame(-m[8], -m[10], GATE[0] - m[12], GATE[1] - m[14])) return kit.toast('흥인지문이 사진 밖에 있어요. 조금만 돌려 볼까요?');
    const n = sky(), key = 'photo' + n; kit.once(key, n >= 0 ? 25 : 10).then(first => kit.toast(!first ? '이번 사진도 잘 나왔어요.' : n >= 0 ? '흥인지문과 도시 불빛이 한 장에! {s} 사진을 남겼어요.' : '흥인지문이 딱 들어왔어요. 밤에도 한 장 남겨 보세요.', { s: n >= 0 ? tr(SKIES[n]) : '' }));
  };
  addEventListener('koop:act', shot);
  const album = () => kit.menu('성곽 언덕의 하늘', [kit.fill('이 언덕에서 본 하늘 {n}가지 / {k}가지', { n: had(), k: SKIES.length }), '벤치에 잠시 앉아 있으면 그때의 하늘이 남아요.'], SKIES.map((t, i) => [t, kit.done('sky' + i) ? '봤어요' : '아직', () => false]));

  return {
    info: { mesh, tris: () => mesh.geometry.index.count / 3, seats, reeds, lamps: lamps.length },
    near(x, z, out) {
      if (hypot(x - 2765, z + 600) > 95) return;
      if (sat) { if (sat.view) kit.point(out, x, z, { x, z, low: -2, icon: '📸', label: '이 풍경 사진 찍기', run: photo }); return; }
      for (const q of seats) kit.point(out, x, z, { x: q.x + sin(q.yaw) * .7, z: q.z + cos(q.yaw) * .7, r: 1.5, icon: q.view ? '🌃' : '🪑', label: q.view ? sky() < 0 ? '벤치에 앉아 흥인지문 내려다보기' : '벤치에 앉아 도시 불빛 보기' : '벤치에 앉기', run: () => sit(q) });
      kit.point(out, x, z, { x: map[0], z: map[1] + .9, r: 2, icon: '🗺️', label: '성곽길 안내판 보기', run: () => kit.menu('한양도성 순성길 낙산구간', ['흥인지문에서 낙산을 넘어 혜화문까지 2.1km, 한 시간쯤 걸려요.', '성벽 안쪽 길은 낮은 담 너머로 도시가 보이고, 바깥 길은 돌 하나하나가 잘 보여요.'], [['이 언덕에서 본 하늘 모아 보기', null, () => { album(); return false; }]]) });
      kit.point(out, x, z, { x: 2796.3, z: -582, r: 2.6, icon: '🪨', label: '글자 새긴 성돌 읽기', run: async () => { kit.menu('글자 새긴 성돌', ['1706년 4월에 다시 쌓았다고 적혀 있어요. 훈련도감이 맡은 구간이에요.', '돌장이 우두머리 오유선. 무너지면 누가 쌓았는지 바로 알 수 있게 이름을 새겼어요.'], []); if (await kit.once('stone', 15)) kit.toast('300년 전 공사 실명제를 찾았어요!'); } });
    },
    step(dt) {
      if (!sat) return; sat.t += dt; if (sat.view && (clock -= dt) <= 0 && sat.said < 3) {
        clock = 9; const n = sky(); kit.toast((n < 0 ? DAY : TALK[n])[(told + sat.said) % 3]);
        if (++sat.said === 2 && n >= 0) kit.once('sky' + n, 15).then(ok => { if (ok) kit.toast('{s} 하늘을 마음에 담았어요. {n}가지째예요.', { s: tr(SKIES[n]), n: had() }); });
      }
    },
    dispose() { sat?.stop(); removeEventListener('koop:act', shot); offGlow(); off(); s.dispose(); },
  };
}

// Shapes of forest-park.js: the brook with its boulders, slabs and stepping stones, relaid track with a crossing post, timber decks, low lamps,
//   the mat rental, the busker's corner and picnic mats. One mesh for everything solid and one for the water. Parts are sorted along the park, so
//   only the stretch round the camera is drawn (drawRange). All sizes, signs and colours are estimates. Pictures and words are our own.
import { shapes } from './shapes.js';
import { PARK, STREAM, TRUNKS, PATH, RAILS, DECKS, MATS, STAND, STAGE, STONES, SLABS } from './forest-park-plan.js';
const { hypot, sin, cos, atan2, min, max, abs, PI, floor, round } = Math;
const AX = -.539, AZ = -.842; // the park's own direction, north-west
export const along = (x, z) => (x + 4640) * AX + (z - 880) * AZ;
const rnd = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };

export const inPark = (x, z) => { let c = false; for (let i = 0, j = PARK.length - 1; i < PARK.length; j = i++) { const a = PARK[i], b = PARK[j]; if ((b[1] > z) !== (a[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const nearest = (list, x, z) => { let d = 1e9; for (const p of list) d = min(d, hypot(p[0] - x, p[1] - z)); return d; };
export const trunkAt = (x, z) => nearest(TRUNKS, x, z), brookAt = (x, z) => nearest(STREAM, x, z), matAt = (x, z) => nearest(MATS, x, z);
export const railAt = (x, z) => { let d = 1e9; for (const [a, b, r, L] of RAILS) { const t = max(0, min(L, (x - a) * cos(r) + (z - b) * sin(r))); d = min(d, hypot(a + cos(r) * t - x, b + sin(r) * t - z)); } return d; };
export const pathAt = (x, z) => { let d = 1e9; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i], dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); d = min(d, hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } return d; };

// ---- picture sheet, 1024 x 1024. Cells in pixels: x, y, w, h
const N = 1024, CELL = {
  gravel: [0, 0, 256, 256], plank: [256, 0, 256, 128], plank2: [256, 128, 256, 128], mat0: [512, 0, 256, 192], mat1: [768, 0, 256, 192], mat2: [512, 192, 256, 192], mat3: [768, 192, 256, 192],
  tuft0: [0, 256, 128, 128], tuft1: [128, 256, 128, 128], rent: [256, 256, 192, 256], menu: [0, 512, 256, 192], cross: [256, 512, 448, 56], stop: [256, 576, 224, 80], busk: [512, 576, 176, 224], line: [704, 400, 320, 128], glow: [704, 544, 64, 64], red: [784, 544, 64, 64], warm: [256, 832, 256, 112], under: [544, 832, 128, 64], cloth: [704, 832, 128, 64],
};
const uv = k => { const [x, y, w, h] = CELL[k]; if (k === 'glow' || k === 'red') { const u = (x + w / 2) / N, v = 1 - (y + h / 2) / N; return [u, v, u, v]; } /* one texel: small bulbs keep their light far away */ return [(x + 1) / N, 1 - (y + h - 1) / N, (x + w - 1) / N, 1 - (y + 1) / N]; };
const F = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
function words(g, s, px, x, y, col, w, face = '700') { g.fillStyle = col; g.font = `${face} ${px}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, w); }
function paint(g, lit) {
  const at = (k, f) => { const [x, y, w, h] = CELL[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, fill = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); } else {
    at('gravel', (w, h) => { fill('#8a847b', w, h); for (let i = 0; i < 2600; i++) { const v = 95 + rnd(i, 1) * 125 | 0, r = 2 + rnd(i, 2) * 4.2; g.fillStyle = `rgb(${v},${v * .97 | 0},${v * .92 | 0})`; g.beginPath(); g.ellipse(rnd(i, 3) * w, rnd(i, 4) * h, r, r * (.55 + rnd(i, 5) * .4), rnd(i, 6) * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,36,32,.35)'; g.lineWidth = .8; g.stroke(); } });
    for (const [k, q] of [['plank', 0], ['plank2', 9], ['warm', 4]]) at(k, (w, h) => { fill('#c9c0b4', w, h); for (let i = 0; i < 90; i++) { const y = rnd(i, 20 + q) * h, v = 130 + rnd(i, 21 + q) * 100 | 0; g.strokeStyle = `rgba(${v},${v * .93 | 0},${v * .85 | 0},.5)`; g.lineWidth = .6 + rnd(i, 22) * 2; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5 * (rnd(i, 23) - .5), w * .7, y + 7 * (rnd(i, 24) - .5), w, y); g.stroke(); } for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(70,52,40,.5)'; g.beginPath(); g.ellipse(rnd(i, 25 + q) * w, rnd(i, 26 + q) * h, 7, 3.4, 0, 0, 7); g.fill(); } });
    at('mat0', (w, h) => { fill('#d9d2c1', w, h); g.globalAlpha = .55; for (let i = 0; i < 8; i++) { g.fillStyle = '#7f95a8'; g.fillRect(i * 32, 0, 16, h); g.fillRect(0, i * 32, w, 16); } g.globalAlpha = 1; });
    at('mat1', (w, h) => { fill('#6f7f63', w, h); for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? '#8d9a7c' : '#d8cfb2'; g.fillRect(0, i * 17, w, i % 3 ? 3 : 5); } });
    at('mat2', (w, h) => { fill('#b9756a', w, h); g.fillStyle = '#d9b9a4'; for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) { g.beginPath(); g.arc(x * 30 + (y % 2) * 15 + 6, y * 30 + 8, 5, 0, 7); g.fill(); } });
    at('mat3', (w, h) => { fill('#a9aeb1', w, h); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + h, h); g.moveTo(i * 16 + h, 0); g.lineTo(i * 16, h); g.stroke(); } });
    for (const k of ['mat0', 'mat1', 'mat2', 'mat3']) at(k, (w, h) => { g.strokeStyle = '#6d6a66'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); g.fillStyle = 'rgba(60,50,40,.10)'; for (const u of [.33, .66]) g.fillRect(w * u, 0, 3, h); });
    for (const [k, q] of [['tuft0', 0], ['tuft1', 50]]) at(k, (w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = w * (.32 + .36 * rnd(i, 30 + q)), lean = (rnd(i, 31 + q) - .5) * 90, top = h * (.04 + .6 * rnd(i, 32 + q)), v = rnd(i, 33 + q); g.strokeStyle = `rgb(${120 + v * 70 | 0},${116 + v * 58 | 0},${74 + v * 34 | 0})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + lean * .25, (h + top) / 2, x + lean * .8, top); g.stroke(); } });
  }
  const dim = lit ? .5 : 1, tone = c => { if (!lit) return c; const n = parseInt(c.slice(1), 16); return `rgb(${(n >> 16) * dim | 0},${(n >> 8 & 255) * dim | 0},${(n & 255) * dim | 0})`; };
  at('rent', (w, h) => { fill(tone('#2c332f'), w, h); g.strokeStyle = tone('#8a6a48'); g.lineWidth = 12; g.strokeRect(0, 0, w, h); words(g, '돗자리', 46, w / 2, 48, tone('#f3efe2'), 160, '800'); words(g, '빌려드려요', 25, w / 2, 86, tone('#f0c878'), 160); const L = [['돗자리', '3,000'], ['담요', '2,000'], ['보증금', '5,000']]; L.forEach(([a, b], i) => { words(g, a, 21, 56, 128 + i * 32, tone('#e8e4d8'), 80, '500'); words(g, b, 21, 138, 128 + i * 32, tone('#e8e4d8'), 80, '500'); }); words(g, '잔디는 아껴 주세요', 16, w / 2, 230, tone('#a9c79a'), 160, '500'); });
  at('menu', (w, h) => { fill(tone('#e9e1cf'), w, h); words(g, '숲길 한잔', 40, w / 2, 40, tone('#3d3a34'), 230, '800'); g.fillStyle = tone('#b0643f'); g.fillRect(28, 68, w - 56, 3); [['생맥주', '5,000'], ['따뜻한 유자차', '4,000'], ['감자튀김', '5,000']].forEach(([a, b], i) => { words(g, a, 23, 84, 96 + i * 34, tone('#3d3a34'), 130, '600'); words(g, b, 23, 206, 96 + i * 34, tone('#8a3f26'), 80, '600'); }); });
  if (!lit) {
    at('cross', (w, h) => { fill('#e2b32c', w, h); g.strokeStyle = '#1d1c1a'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); words(g, '철 길 건 널 목', 38, w / 2, h / 2 + 2, '#1d1c1a', w - 40, '900'); });
    at('stop', (w, h) => { fill('#f0ece2', w, h); g.strokeStyle = '#a5271f'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); words(g, '일단 멈춤', 42, w / 2, h / 2 + 2, '#a5271f', w - 24, '900'); });
    at('line', (w, h) => { fill('#5b4634', w, h); g.fillStyle = 'rgba(255,240,215,.05)'; for (let i = 0; i < 9; i++) g.fillRect(0, i * 15, w, 5); words(g, '경의선숲길', 44, w / 2, 46, '#efe6d2', w - 30, '800'); words(g, '여기로 기차가 다녔어요', 21, w / 2, 92, '#d8c9a8', w - 30, '500'); });
  } else { at('stop', (w, h) => fill('#1a0503', w, h)); }
  at('busk', (w, h) => { fill(tone('#25282d'), w, h); g.strokeStyle = tone('#9a7b56'); g.lineWidth = 10; g.strokeRect(0, 0, w, h); words(g, '숲길', 40, w / 2, 48, tone('#f4eddc'), 150, '800'); words(g, '작은 공연', 30, w / 2, 90, tone('#f4eddc'), 150, '700'); words(g, '신청곡은 없어요', 17, w / 2, 138, tone('#e9b56a'), 150, '500'); words(g, '제 노래만 해요', 17, w / 2, 162, tone('#e9b56a'), 150, '500'); words(g, '♪', 34, w / 2, 196, tone('#9fc0b2'), 60); });
  at('glow', (w, h) => fill(lit ? '#ffc887' : '#efe4cf', w, h)); at('red', (w, h) => fill(lit ? '#701008' : '#8e1c12', w, h));
  for (const [k, a, b] of [['warm', '#8a5a30', '#1c1008'], ['under', '#a87443', '#7a5230'], ['cloth', '#4a3a28', '#33281c']]) if (lit || k !== 'warm') at(k, (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, lit ? a : '#ffffff'); q.addColorStop(1, lit ? b : '#ffffff'); g.fillStyle = q; g.fillRect(0, 0, w, h); }); // light of the bulbs on the stand
  if (!lit) { g.fillStyle = '#fff'; g.fillRect(0, N - 72, 72, 72); }
}
export function materials(THREE) {
  const tex = lit => { const c = document.createElement('canvas'); c.width = c.height = N; paint(c.getContext('2d'), lit); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#76828a'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 240; i++) { const x = rnd(i, 60) * 128, y = rnd(i, 61) * 256, l = 8 + rnd(i, 62) * 34, v = rnd(i, 63); g.strokeStyle = v > .7 ? 'rgba(235,242,240,.34)' : v > .35 ? 'rgba(170,188,184,.3)' : 'rgba(70,84,80,.3)'; g.lineWidth = .7 + rnd(i, 64) * 1.6; for (const o of [-256, 0, 256]) { g.beginPath(); g.moveTo(x, y + o); g.quadraticCurveTo(x + 9 * (rnd(i, 65) - .5), y + l / 2 + o, x + 6 * (rnd(i, 66) - .5), y + l + o); g.stroke(); } }
  const flow = new THREE.CanvasTexture(c); flow.colorSpace = THREE.SRGBColorSpace; flow.wrapS = flow.wrapT = THREE.RepeatWrapping; flow.anisotropy = 4;
  const still = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex(false), alphaTest: .5, emissive: '#ffffff', emissiveMap: tex(true), emissiveIntensity: 0, roughness: .88 });
  const water = new THREE.MeshStandardMaterial({ vertexColors: true, map: flow, transparent: true, opacity: .5, roughness: .07, metalness: .05, depthWrite: false });
  for (const m of [still, water]) m.userData.keep = 1;
  return { still, water, free() { still.map.dispose(); still.emissiveMap.dispose(); still.dispose(); flow.dispose(); water.dispose(); } };
}

const GREY = ['#b5b0a5', '#a19c92', '#c4bdaf', '#918e88', '#c9bfab'], IRON = '#33363a', RUST = '#6b4a38', WOOD = ['#8f7a63', '#84705a', '#9a846b', '#7b6853'];

export function build(K, mat) {
  const { THREE } = K, G = (x, z) => K.ground(x, z), jobs = [], S = shapes(THREE), Wt = shapes(THREE), solids = [], plates = [], out = { seats: [], mats: [], stones: [], rails: [] };
  const job = (x, z, f, o) => jobs.push({ s: along(x, z), f, o }), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), V2 = new THREE.Vector3();
  const mx = (x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V2.set(sx, sy, sz));
  // lumpy stones: a few ball shapes with their points pushed about
  const SHOE = new THREE.SphereGeometry(1, 6, 3);
  const rocks = [0, 1, 2, 3, 4, 5].map(k => { let g = new THREE.SphereGeometry(1, 5 + k % 2, k < 4 ? 2 : 3); { const q = g.toNonIndexed(); g.dispose(); g = q; } const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = .74 + .46 * rnd(round(x * 9) + k * 17, round(z * 9) + round(y * 9) * 3); p.setXYZ(i, x * h, min(.62, y * h), z * h); } g.computeVertexNormals(); return g; });
  const rock = (x, y, z, r, k) => S.geo(rocks[r > .26 ? 4 + floor(k * 97) % 2 : floor(k * 97) % 4], GREY[floor(k * 53) % 5], mx(x, y, z, k * .35 - .15, k * 40, 0, r * (1.05 + k * .45), r * .85, r * (.8 + .3 * rnd(k, 3))), uv('gravel'));
  const box = (m, x, y, z, w, h, d, c, u) => { const g = new THREE.BoxGeometry(w, h, d); S.geo(g, c, m.clone().multiply(new THREE.Matrix4().makeTranslation(x, y + h / 2, z)), u && uv(u)); g.dispose(); };
  const wall = (m, w, d, h, x = 0, z = 0) => { const P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => V.set(x + a, 0, z + b).applyMatrix4(m).clone()), xs = P.map(p => p.x), zs = P.map(p => p.z); return { pts: new Float32Array(P.flatMap(p => [p.x, p.z])), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: P[0].y + h }; };
  const plate = (m, w, d, h) => { const P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => V.set(a, 0, b).applyMatrix4(m).clone()); plates.push({ pts: P.map(p => [p.x - K.x, p.z - K.z]), low: P[0].y - .4, top: P[0].y + h }); };

  // ---- the brook. It rides on the lawn in a low bed of soil and boulders, since the ground itself cannot be cut
  const c = K.coll(), n = STREAM.length, W = STREAM.map(([x, z]) => max(.34, min(.74, trunkAt(x, z) - .4))), H = [], open = [];
  for (let k = 0; k < 2; k++) for (let i = 1; i < n - 1; i++) W[i] = min(W[i], (W[i - 1] + 2 * W[i] + W[i + 1]) / 4);
  const nor = i => { const a = STREAM[max(0, i - 1)], b = STREAM[min(n - 1, i + 1)], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
  for (let i = 0; i < n; i++) {
    const [x, z] = STREAM[i], [a, b] = nor(i), w = W[i] + .45; H.push(max(G(x, z), G(x + a * w, z + b * w), G(x - a * w, z - b * w)));
    open.push(![0, W[i] + .35, -W[i] - .35].some(o => c?.kindAt?.(x + a * o, z + b * o, true) || c?.hits?.({ x: x + a * o, z: z + b * o }, .1)));
  }
  for (let i = 1; i < n - 1; i++) if (open[i] && !open[i - 1] && !open[i + 1]) open[i] = false;
  const h2 = H.map((v, i) => (H[max(0, i - 1)] + v * 2 + H[min(n - 1, i + 1)]) / 4);
  const at = (i, o, y) => { const [x, z] = STREAM[i], [a, b] = nor(i); return [x + a * o, h2[i] + y, z + b * o]; }, low = (i, o) => { const p = at(i, o, 0); p[1] = G(p[0], p[2]) - .03; return p; };
  out.brook = { at, open, W, h: h2 };
  for (let i = 0; i < n - 1; i++) if (open[i] && open[i + 1]) {
    const j = i + 1, [x, z] = STREAM[i], pebble = uv('gravel');
    job(x, z, () => {
      const A = W[i], B = W[j];
      S.quad(at(i, -A, .015), at(i, A, .015), at(j, B, .015), at(j, -B, .015), '#8f8a78', pebble);
      for (const s of [1, -1]) { const e = (a, b, d, f, col, u) => s < 0 ? S.quad(a, b, d, f, col, u) : S.quad(b, a, f, d, col, u); // inner side, then the shoulder down to the lawn
        e(at(j, s * B, .01), at(j, s * (B + .10), .15), at(i, s * (A + .10), .15), at(i, s * A, .01), '#a59c88', pebble);
        e(at(j, s * (B + .10), .15), low(j, s * (B + .52)), low(i, s * (A + .52)), at(i, s * (A + .10), .15), '#a89b7e', pebble);
        for (let k = 0; k < 3; k++) { const q = rnd(i * 3 + k, s + 5); if (q < (z < 250 ? .66 : .42)) continue; const t = (k + rnd(i, k + s * 7) * .8) / 3, r = q > .92 ? .3 : .10 + (q - .2) * .17, p = at(i, 0, 0), q2 = at(j, 0, 0), o = s * (A + (B - A) * t + .06 + r * .25), nn = nor(i); rock(p[0] + (q2[0] - p[0]) * t + nn[0] * o, h2[i] + (h2[j] - h2[i]) * t + .08 + r * .1, p[2] + (q2[2] - p[2]) * t + nn[1] * o, r, q); }
        if (rnd(i, 40 + s) > .45) { const p = at(i, s * (A + .36), 0), r = rnd(i, 44 + s) * 3, w = .5 + .3 * rnd(i, 45), hh = .34 + .26 * rnd(i, 46), y = G(p[0], p[2]) - .02; for (const o of [0, 1.6]) for (const f of [0, PI]) S.face(p[0], y, p[2], w, hh, r + o + f, uv(rnd(i, 47) > .5 ? 'tuft0' : 'tuft1'), '#cfc9a4'); }
      }
      if (!open[i - 1] || !open[j + 1]) { const q = open[i - 1] ? j : i, o = q === i ? .05 : -.05, [a, b] = nor(q), yaw = atan2(-b, a); const m = mx(STREAM[q][0], h2[q], STREAM[q][1], 0, yaw, 0); box(m, 0, -.05, o, W[q] * 2 + .5, .27, .24, '#8a867c'); box(m, 0, .22, o, W[q] * 2 + .6, .06, .3, '#9b968b'); }
    });
    Wt.quad(at(i, -W[i] - .05, .075), at(i, W[i] + .05, .075), at(j, W[j] + .05, .075), at(j, -W[j] - .05, .075), rnd(i, 9) > .5 ? '#c3c6bf' : '#b6bcb5', [0, -i * .75, 1, -(i + 1) * .75]);
  }
  // stepping stones down the brook
  { const line = []; for (let i = STONES[0]; i <= STONES[1]; i++) line.push([...STREAM[i], h2[i]]); let k = 0, left = 0;
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = hypot(b[0] - a[0], b[1] - a[1]); let t = left; for (; t < L; t += .98 + .34 * rnd(k, 71)) { const u = t / L, o = (rnd(k, 72) - .5) * .34, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, p = { x: a[0] + (b[0] - a[0]) * u + nx * o, z: a[1] + (b[1] - a[1]) * u + nz * o, y: a[2] + (b[2] - a[2]) * u + .21, r: .25 + .06 * rnd(k, 73) }; out.stones.push(p); k++; } left = t - L; }
    out.stones.forEach((p, i) => job(p.x, p.z, () => { const g = new THREE.CylinderGeometry(p.r, p.r * 1.16, .22, 9, 1), q = g.attributes.position; for (let v = 0; v < q.count; v++) { const an = atan2(q.getZ(v), q.getX(v)), s = 1 + .16 * sin(an * 2 + i) + .07 * sin(an * 3 + i * 2); q.setX(v, q.getX(v) * s); q.setZ(v, q.getZ(v) * s); } g.computeVertexNormals(); S.geo(g, ['#8f8a7f', '#837e74', '#9a9385'][i % 3], mx(p.x, p.y - .11, p.z, 0, i, 0), uv('gravel')); g.dispose(); }));
  }
  for (const i of SLABS) if (open[i]) { const [x, z] = STREAM[i], [a, b] = nor(i), m = mx(x, h2[i], z, 0, atan2(-b, a), 0); plate(m, W[i] + .5, .36, .2); job(x, z, () => { for (const [d, w, col] of [[-.19, 0, '#a39e92'], [.19, .1, '#958f84']]) box(m, w - .05, .1, d, W[i] * 2 + .95, .1, .36, col); for (const s of [-1, 1]) box(m, s * (W[i] + .22), -.04, 0, .3, .15, .6, '#7f7b72'); }); }

  // ---- track: ballast, sleepers, rails that are still shiny on top where people walk
  RAILS.forEach(([x0, z0, r, L], q) => {
    const ux = cos(r), uz = sin(r), vx = -uz, vz = ux, P = (t, o, y) => { const x = x0 + ux * t + vx * o, z = z0 + uz * t + vz * o; return [x, G(x0 + ux * t, z0 + uz * t) + y, z]; }, yaw = atan2(ux, uz);
    out.rails.push({ P, L, yaw, ends: [P(.3, .75, 0), P(.3, -.75, 0), P(L - .3, .75, 0), P(L - .3, -.75, 0)] });
    for (let t = 0; t < L; t += 2) { const e = min(L, t + 2), p = P(t, 0, 0); job(p[0], p[2], () => {
      const y = .06, u = uv('gravel'); S.quad(P(t, 1.3, y), P(e, 1.3, y), P(e, -1.3, y), P(t, -1.3, y), '#a19a8e', u);
      for (const s of [1, -1]) { const a = P(t, s * 1.3, y), b = P(e, s * 1.3, y), d = P(e, s * 1.62, 0), f = P(t, s * 1.62, 0); for (const v of [d, f]) v[1] = G(v[0], v[2]) - .03; s > 0 ? S.quad(b, a, f, d, '#8d8577', u) : S.quad(a, b, d, f, '#8d8577', u); }
      for (let k = t + .3; k < e; k += .62) { const c0 = P(k, (rnd(k, q) - .5) * .06, .0), v = rnd(k, q + 3); box(mx(c0[0], c0[1], c0[2], 0, yaw + (v - .5) * .03, 0), 0, 0, 0, 2.3, .115 + v * .015, .22, ['#6a5949', '#75634f', '#5e5146'][floor(v * 3)], v > .5 ? 'plank' : 'plank2'); }
      const a = P(t, 0, 0), b = P(e, 0, 0), pitch = atan2(b[1] - a[1], e - t);
      for (const s of [1, -1]) { const m0 = P((t + e) / 2, s * .7525, .12), m = mx(m0[0], (a[1] + b[1]) / 2 + .12, m0[2], -pitch, yaw, 0), l = e - t + .01; box(m, 0, 0, 0, .125, .018, l, RUST); box(m, 0, .018, 0, .02, .1, l, '#5d4335'); box(m, 0, .115, 0, .066, .035, l, '#a39d94'); }
    }); }
    for (const t of [-.15, L + .15]) { const p = P(max(0, min(L, t)), 0, 0); job(p[0], p[2], () => { const m = mx(p[0] + ux * (t < 0 ? -.2 : .2), p[1], p[2] + uz * (t < 0 ? -.2 : .2), 0, yaw, 0); box(m, 0, -.03, 0, 2.7, .16, .2, '#8f8a80'); }); }
  });
  // crossing post beside the start of a track
  for (const q of [0, 1]) { const R = out.rails[q], p = R.P(-.9, q ? -2.0 : 2.0, 0), y = G(p[0], p[2]), m = mx(p[0], y, p[2], 0, R.yaw + PI, 0);
    solids.push(wall(m, .12, .12, 2.9)); job(p[0], p[2], () => {
      box(m, 0, -.05, 0, .42, .14, .42, '#8f8a80'); for (let k = 0; k < 9; k++) S.geo(TUBE, k % 2 ? '#26251f' : '#d6a72c', m.clone().multiply(mx(0, .22 + k * .3, 0, 0, 0, 0, .048, .3, .048)));
      for (const s of [1, -1]) for (const b of [0, 1]) { const a = m.clone().multiply(mx(0, 2.62, .062 + (s > 0 ? .022 : 0), 0, 0, s * .62)); if (b) a.multiply(mx(0, 0, -.02, 0, PI, 0)); const g = new THREE.PlaneGeometry(1.3, .165); S.geo(g, '#ffffff', a, uv('cross')); g.dispose(); }
      box(m, 0, 2.02, .06, .74, .05, .05, IRON); for (const s of [1, -1]) { const a = m.clone().multiply(mx(s * .3, 2.045, .1, PI / 2, 0, 0)); S.geo(DISC, IRON, a.clone().multiply(mx(0, -.03, 0, 0, 0, 0, .15, .02, .15))); S.geo(DISC, IRON, a.clone().multiply(mx(0, 0, 0, 0, 0, 0, .088, .08, .088))); S.geo(DISC, '#ffffff', a.clone().multiply(mx(0, .045, 0, 0, 0, 0, .075, .012, .075)), uv('red')); }
      { const g = new THREE.PlaneGeometry(.62, .22); S.geo(g, '#fff', m.clone().multiply(mx(0, 1.68, .055, 0, 0, 0)), uv('stop')); S.geo(g, '#8d8b86', m.clone().multiply(mx(0, 1.68, .05, 0, PI, 0))); g.dispose(); }
    });
  }
  // name board by the first track
  { const R = out.rails[0], p = R.P(12, -2.5, 0), m = mx(p[0], G(p[0], p[2]), p[2], 0, R.yaw - PI / 2, 0); if (trunkAt(p[0], p[2]) > .7) { solids.push(wall(m, .72, .08, 1.5)); job(p[0], p[2], () => { for (const s of [-1, 1]) box(m, s * .62, -.1, 0, .1, 1.62, .1, WOOD[1], 'plank'); box(m, 0, .84, 0, 1.36, .56, .05, '#54422f'); for (const f of [0, PI]) { const g = new THREE.PlaneGeometry(1.3, .52); S.geo(g, '#fff', m.clone().multiply(mx(0, 1.12, 0, 0, f, 0)).multiply(mx(0, 0, .028, 0, 0, 0)), uv('line')); g.dispose(); } }); } }

  // ---- decks to sit on
  DECKS.forEach(([x, z, r], q) => { const y = G(x, z), m = mx(x, y, z, 0, atan2(cos(r), sin(r)), 0), w = 1.05, d = 1.6; plate(m, w, d, .4); for (const o of [-.95, -.1, .8]) for (const s of [1, -1]) { const p = V.set(s * .8, 0, o).applyMatrix4(m), dx = p.x - x, dz = p.z - z; out.seats.push({ x: p.x, z: p.z, y: y, h: .4, yaw: atan2(cos(r), sin(r)) + s * PI / 2, deck: q, dx, dz }); }
    job(x, z, () => { box(m, 0, -.25, 0, w * 2 - .16, .55, d * 2 - .16, '#4f4438'); for (let k = 0; k < 14; k++) { const v = rnd(k, q + 80); box(m, 0, .35, -d + (k + .5) * d / 7, w * 2, .05, d / 7 - .012, WOOD[floor(v * 4)], v > .5 ? 'plank' : 'plank2'); } for (const s of [1, -1]) { box(m, 0, .02, s * (d - .03), w * 2 - .04, .32, .03, WOOD[1], 'plank2'); const e = m.clone().multiply(mx(s * (w - .03), 0, 0, 0, PI / 2, 0)); box(e, 0, .02, 0, d * 2 - .04, .32, .03, WOOD[0], 'plank'); } }); });

  // ---- knee-high lamps along the brook and the track
  const lamp = (x, z, yaw) => { if (trunkAt(x, z) < .5 || c?.kindAt?.(x, z, true) || c?.hits?.({ x, z }, .15)) return; (out.lamps ||= []).push([x, z, 2.6, .8]); const m = mx(x, G(x, z), z, 0, yaw, 0); solids.push(wall(m, .06, .06, .72)); job(x, z, () => { box(m, 0, -.05, 0, .1, .61, .1, IRON); box(m, 0, .56, 0, .082, .1, .082, '#ffffff', 'glow'); box(m, 0, .66, 0, .12, .035, .12, IRON); }); };
  for (let i = 4; i < n - 2; i += 7) if (open[i]) { const s = i % 2 ? 1 : -1, p = at(i, s * (W[i] + .85), 0); lamp(p[0], p[2], 0); }
  for (const R of out.rails) for (let t = 3; t < R.L; t += 7.5) { const p = R.P(t, 1.95, 0); lamp(p[0], p[2], R.yaw); }

  // ---- the mat rental
  { const { x, z } = STAND, yaw = atan2(-4792 - x, 635 - z), y = G(x, z), m = mx(x, y, z, 0, yaw, 0), T = (a, b, d) => { const p = V.set(a, b, d).applyMatrix4(m); return { x: p.x, y: p.y, z: p.z }; };
    (out.lamps ||= []).push([x + sin(yaw) * 1.2, z + cos(yaw) * 1.2, 6.5, .9]); out.stand = { x, z, y, yaw, front: T(0, 0, 1.05), seller: T(0, 0, -.62), top: T(.2, .98, .1), board: T(1.75, 0, .9) }; solids.push(wall(m, 1.0, .36, .95), wall(m, .3, .24, .9, 1.72, .75), wall(m, .42, .34, .7, -1.62, .1));
    job(x, z, () => {
      box(m, 0, -.05, 0, 1.92, .92, .6, '#6f5c49'); for (let k = 0; k < 12; k++) box(m, -.88 + k * .16, .02, .31, .148, .84, .025, WOOD[k * 7 % 4], 'warm'); box(m, 0, .88, .02, 2.06, .05, .78, '#a58f74', 'warm');
      for (const a of [-1, 1]) for (const b of [-.62, .5]) box(m, a * 1.08, -.05, b, .055, b > 0 ? 2.2 : 2.42, .055, WOOD[1], 'plank');
      { const a = 1.32, f = .95, k = -.86, yF = 2.12, yB = 2.44, P = (q, w, e) => V.set(q, w, e).applyMatrix4(m).toArray(); for (let i = 0; i < 8; i++) { const u = -a + i * a / 4, v = u + a / 4, col = i % 2 ? '#d8d0bd' : '#64786a'; S.quad(P(u, yF, f), P(v, yF, f), P(v, yB, k), P(u, yB, k), col); S.quad(P(u, yB - .012, k), P(v, yB - .012, k), P(v, yF - .012, f), P(u, yF - .012, f), '#8f8a7c', uv('under')); S.quad(P(u, yF - .2, f + .02), P(v, yF - .2, f + .02), P(v, yF, f), P(u, yF, f), col, uv('cloth')); S.quad(P(v, yF - .2, f + .015), P(u, yF - .2, f + .015), P(u, yF, f - .005), P(v, yF, f - .005), '#8f8a7c', uv('under')); } }
      // crate of rolled mats, a stack of folded blankets, urn, cups, boxes
      box(m, -1.62, -.03, .1, .78, .06, .62, WOOD[2]); for (const s of [1, -1]) { box(m, -1.62, .1, .1 + s * .3, .78, .34, .025, WOOD[0], 'plank'); box(m, -1.62 + s * .38, .1, .1, .025, .34, .6, WOOD[3], 'plank2'); }
      const roll = ['#8ba0b1', '#7d8a6d', '#b57a6f', '#a5a9ab']; for (let k = 0; k < 9; k++) { const a = V.set(-1.86 + (k % 3) * .24, .06, -.08 + floor(k / 3) * .19).applyMatrix4(m).toArray(), b = V.set(-1.88 + (k % 3) * .25, .74 + rnd(k, 90) * .12, -.12 + floor(k / 3) * .2).applyMatrix4(m).toArray(); S.bar(a, b, .072, roll[k % 4], 8); }
      ['#7a6a72', '#8f7f6a', '#5f6e78', '#a3917c'].forEach((q, k) => box(m, -.68 + rnd(k, 91) * .02, .93 + k * .058, .02, .42, .055, .32, q));
      S.geo(TUBE, '#a9abac', m.clone().multiply(mx(.72, 1.12, -.04, 0, 0, 0, .14, .38, .14))); S.geo(TUBE, IRON, m.clone().multiply(mx(.72, 1.34, -.04, 0, 0, 0, .146, .05, .146))); box(m, .72, 1.0, .12, .035, .035, .08, IRON);
      for (let k = 0; k < 5; k++) S.geo(CUP, '#d9d0bf', m.clone().multiply(mx(.3 + (k % 3) * .1, .985, .1 + floor(k / 3) * .1, 0, 0, 0, .04, .11, .04)));
      box(m, 1.05, .0, -.3, .5, .34, .4, '#8f7c62'); box(m, 1.05, .34, -.32, .46, .3, .36, '#84725a');
      { const g = new THREE.PlaneGeometry(.92, .69); S.geo(g, '#fff', m.clone().multiply(mx(0, .47, .328, 0, 0, 0, .92, .92, 1)), uv('menu')); g.dispose(); }
      for (const [s, f] of [[.17, 0], [-.17, PI]]) { const g = new THREE.PlaneGeometry(.6, .8), a = m.clone().multiply(mx(1.72, .43, .75, 0, .35, 0)).multiply(mx(0, 0, 0, 0, f, 0)).multiply(mx(0, 0, .15, -.2, 0, 0)); S.geo(g, '#fff', a, uv('rent')); S.geo(g, '#5a4836', a.clone().multiply(mx(0, 0, -.015, 0, PI, 0))); g.dispose(); }
      for (let k = 0; k < 9; k++) { const u = -1.2 + k * .3; S.geo(BULB, '#fff', m.clone().multiply(mx(u, 1.83 - .05 * sin((k % 4.5) / 4.5 * PI), .97, 0, 0, 0, .042, .052, .042)), uv('glow')); }
    }); }

  // ---- the busker's corner: amp, microphone, open case, board and three stools for listeners
  { (out.lamps ||= []).push([STAGE.x, STAGE.z, 6, .7]); const { x, z } = STAGE, yaw = atan2(4, 7), y = G(x, z), m = mx(x, y, z, 0, yaw, 0), T = (a, d) => { const p = V.set(a, 0, d).applyMatrix4(m); return { x: p.x, z: p.z, y: G(p.x, p.z), yaw }; };
    out.stage = { ...T(0, 0), case: { ...T(.15, 1.45) }, stools: [[-1.25, 3.7], [0, 4.0], [1.25, 3.7]].map(([a, b]) => T(a, b)).filter(p => trunkAt(p.x, p.z) > .6 && !c?.hits?.(p, .3)).map(p => ({ ...p, yaw: atan2(x - p.x, z - p.z), h: .42 })) }; solids.push(wall(m, .27, .2, .6, -1.05, -.25), wall(m, .3, .1, .9, 1.35, .3));
    job(x, z, () => {
      box(m, -1.05, 0, -.25, .5, .48, .3, '#2b2a2a'); box(m, -1.05, .05, -.095, .44, .36, .012, '#4c4a45'); box(m, -1.05, .42, -.095, .44, .04, .014, '#8c8576'); for (let k = 0; k < 4; k++) S.geo(BULB, '#fff', m.clone().multiply(mx(-1.2 + k * .07, .44, -.085, 0, 0, 0, .009, .009, .009)), uv('glow'));
      S.geo(DISC, IRON, m.clone().multiply(mx(.06, .02, .55, 0, 0, 0, .14, .03, .14))); S.bar(V.set(.06, .02, .55).applyMatrix4(m).toArray(), V.set(.06, 1.25, .55).applyMatrix4(m).toArray(), .011, IRON); S.bar(V.set(.06, 1.25, .55).applyMatrix4(m).toArray(), V.set(.01, 1.44, .27).applyMatrix4(m).toArray(), .009, IRON); S.geo(BULB, '#3b3c3e', m.clone().multiply(mx(.0, 1.46, .24, 0, 0, 0, .026, .03, .04)));
      const cs = m.clone().multiply(mx(.15, 0, 1.45, 0, .12, 0)); box(cs, 0, 0, 0, 1.06, .03, .4, '#6d2f33'); for (const s of [1, -1]) { box(cs, 0, 0, s * .2, 1.1, .1, .02, '#241f1e'); box(cs, s * .54, 0, 0, .02, .1, .4, '#241f1e'); } const lid = cs.clone().multiply(mx(0, .1, -.2, -1.1, 0, 0)); box(lid, 0, 0, 0, 1.1, .4, .03, '#241f1e'); box(lid, 0, .02, .02, 1.02, .36, .012, '#6d2f33');
      for (let k = 0; k < 13; k++) S.geo(DISC, k % 3 ? '#b9b3a4' : '#b98a52', cs.clone().multiply(mx((rnd(k, 95) - .5) * .8, .034, (rnd(k, 96) - .5) * .28, 0, 0, 0, .013, .004, .013))); for (let k = 0; k < 3; k++) box(cs.clone().multiply(mx(-.2 + k * .22, .032, (rnd(k, 97) - .5) * .14, 0, k * 1.3, 0)), 0, 0, 0, .15, .003, .068, ['#8fa38f', '#a98f86', '#8fa38f'][k]);
      for (const [s, f] of [[1, 0], [-1, PI]]) { const g = new THREE.PlaneGeometry(.55, .7), a = m.clone().multiply(mx(1.35, .38, .3, 0, -.3 + f, 0)).multiply(mx(0, 0, .12, -.18, 0, 0)); S.geo(g, '#fff', a, uv('busk')); S.geo(g, '#4a3c30', a.clone().multiply(mx(0, 0, -.014, 0, PI, 0))); g.dispose(); }
      for (const p of out.stage.stools) { const a = mx(p.x, p.y, p.z, 0, p.yaw, 0); box(a, 0, .38, 0, .4, .04, .34, WOOD[2], 'plank'); for (const s of [1, -1]) { box(a, s * .16, 0, 0, .035, .38, .28, WOOD[1], 'plank2'); } box(a, 0, .2, 0, .3, .04, .03, WOOD[0]); }
    }); }

  // ---- picnic mats with what people bring. Hidden by forest-park.js when nobody would be there
  MATS.forEach(([x, z], q) => { if (c?.kindAt?.(x, z, true) || c?.hits?.({ x, z }, 1)) return; const yaw = rnd(q, 100) * PI, y = G(x, z), g = (a, b) => { const p = V.set(a, 0, b).applyMatrix4(FL); return p; }, FL = mx(x, y, z, 0, yaw, 0), k = q % 4, o = { x, z, y, yaw, i: q, sit: [] };
    for (const [a, b] of [[-.58, .15], [.55, -.1], [.05, .52]]) { const p = g(a, b); o.sit.push({ x: p.x, z: p.z, y: G(p.x, p.z), yaw: yaw + atan2(-a, -b * .9) }); }
    out.mats.push(o); job(x, z, () => {
      const P = (a, b) => { const p = g(a, b); return [p.x, G(p.x, p.z) + .022, p.z]; }, u = uv('mat' + k), hu = [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2];
      for (const i of [0, 1]) for (const j of [0, 1]) S.quad(P(-1 + i, .75 - j * .75), P(i, .75 - j * .75), P(i, 0 - j * .75), P(-1 + i, 0 - j * .75), '#fff', [i ? hu[0] : u[0], j ? hu[1] : u[1], i ? u[2] : hu[0], j ? u[3] : hu[1]]);
      const s = (a, b, h, w, t, d, col, r = 0) => { const p = P(a, b); box(mx(p[0], p[1] + h, p[2], 0, yaw + r, 0), 0, 0, 0, w, t, d, col); };
      s(.72, .5, 0, .34, .26, .15, ['#5f6b5c', '#6d5b52', '#46505c', '#8a7a62'][k], .5); s(0, -.08, 0, .3, .05, .22, '#b89d78', .2); s(0, -.08, .05, .28, .012, .2, '#d9c7a2', .2);
      for (const [a, b] of [[-.22, .1], [.24, .16]]) { const p = P(a, b); S.geo(CUP, '#d8cdb8', mx(p[0], p[1] + .05, p[2], 0, 0, 0, .037, .1, .037)); }
      for (let i = 0; i < 2; i++) for (const e of [-.06, .06]) { const p = P(-1.16, -.45 + i * .42 + e), m = mx(p[0], p[1] - .02, p[2], 0, yaw - PI / 2 + e * 2, 0), col = ['#cfcac0', '#3b3b3e', '#7a5b48', '#8f8a80'][(q + i) % 4]; box(m, 0, 0, 0, .078, .024, .24, '#c9c4b8'); S.geo(SHOE, col, m.clone().multiply(mx(0, .028, .05, 0, 0, 0, .038, .036, .07))); S.geo(SHOE, col, m.clone().multiply(mx(0, .034, -.055, 0, 0, 0, .036, .058, .062))); }
      { const p = P(-.02, .3); S.geo(TUBE, '#ffffff', mx(p[0], p[1] + .07, p[2], 0, 0, 0, .036, .12, .036), uv('glow')); S.geo(TUBE, IRON, mx(p[0], p[1] + .145, p[2], 0, 0, 0, .042, .03, .042)); }
    }, o); });

  // ---- a few bicycles on their stands
  for (const [x, z, yaw, col] of [[-4779.2, 660.6, .9, '#4f6b66'], [-4736.6, 728.6, 1.1, '#8a4a3c'], [-4796.9, 603.4, 2.2, '#3f4a5c']]) { if (trunkAt(x, z) < .8 || c?.kindAt?.(x, z, true)) continue; const m = mx(x, G(x, z) + .33, z, 0, yaw, .07); solids.push(wall(m, .25, .8, .9)); job(x, z, () => {
    const B = (a, b, r, k = col) => S.bar(V.set(0, ...a).applyMatrix4(m).toArray(), V.set(0, ...b).applyMatrix4(m).toArray(), r, k, 5); for (const d of [-.52, .52]) { S.geo(RING, '#26272a', m.clone().multiply(mx(0, 0, d, 0, PI / 2, 0, .33, .33, .33))); for (let k = 0; k < 4; k++) { const a = k * PI / 4 + d; B([sin(a) * .31, d + cos(a) * .31], [-sin(a) * .31, d - cos(a) * .31], .002, '#8d9092'); } }
    B([0, -.52], [-.04, -.05], .011); B([-.04, -.05], [.46, -.2], .015); B([0, -.52], [.38, -.18], .009); B([-.04, -.05], [.4, .37], .017); B([.42, -.18], [.46, .36], .014); B([0, .52], [.62, .32], .013); S.bar(V.set(-.27, .64, .28).applyMatrix4(m).toArray(), V.set(.27, .64, .28).applyMatrix4(m).toArray(), .012, IRON); box(m, 0, .47, -.21, .14, .05, .25, '#2c2624'); box(m, 0, .36, .58, .3, .2, .24, '#6f665a'); }); }

  // put together, from the entrance to the north
  jobs.sort((a, b) => a.s - b.s); const sAt = [], iAt = []; for (const j of jobs) { sAt.push(j.s); iAt.push(S.triangles * 3); const v0 = S.triangles * 3; S.at(null); j.f(); if (j.o) j.o.range = [v0, S.triangles * 3]; } iAt.push(S.triangles * 3);
  out.still = S.mesh(mat.still, 'place-forest-park-levels'); out.water = Wt.mesh(mat.water, 'place-forest-park-water'); out.water.castShadow = false; out.water.renderOrder = 1;
  for (const m of [out.still, out.water]) { m.userData.place = 'forest-park'; m.matrixAutoUpdate = false; }
  // the stretch that is drawn, metres along the park. Answers the number of triangles
  let a0 = -1, b0 = -1; out.window = (lo, hi) => { let a = 0, b = sAt.length; while (a < b && sAt[a] < lo) a++; while (b > a && sAt[b - 1] > hi) b--; if (a !== a0 || b !== b0) { a0 = a; b0 = b; out.still.geometry.setDrawRange(iAt[a], iAt[b] - iAt[a]); } return (iAt[b] - iAt[a]) / 3; };
  // mats without guests sink out of sight
  out.show = list => { const p = out.still.geometry.attributes.position, ix = out.still.geometry.index; let ch = 0; for (const o of out.mats) { const want = !!list[o.i]; if ((o.on ?? true) === want) continue; o.on = want; ch = 1; const seen = new Set(); for (let i = o.range[0]; i < o.range[1]; i++) { const v = ix.getX(i); if (!seen.has(v)) { seen.add(v); p.setY(v, p.getY(v) + (want ? 60 : -60)); } } } if (ch) p.needsUpdate = true; };
  for (const g of rocks) g.dispose(); out.solids = solids; out.plates = plates; out.triangles = S.triangles; return out;
}
// unit shapes, made once per game and scaled in place
let TUBE, DISC, CUP, BULB, RING;
export function units(THREE) { TUBE ||= new THREE.CylinderGeometry(1, 1, 1, 10); DISC ||= new THREE.CylinderGeometry(1, 1, 1, 12); CUP ||= new THREE.CylinderGeometry(1, .72, 1, 9); BULB ||= new THREE.SphereGeometry(1, 6, 4); RING ||= new THREE.TorusGeometry(1, .055, 5, 18); }
/** things in the hand or in the air: rolled mat, spread mat, flying disc, coin. Each is shown only while it is needed */
export function loose(K, mat) {
  const { THREE } = K, make = f => { const S = shapes(THREE); f(S); const m = S.mesh(mat.still, 'place-forest-park-thing'); m.castShadow = false; m.visible = false; m.userData.place = 'forest-park'; return K.add(m); }, u = uv('mat0');
  return {
    roll: make(S => { S.bar([-.42, 0, 0], [.42, 0, 0], .075, '#8ba0b1', 12); for (const x of [-.2, .2]) S.bar([x - .012, 0, 0], [x + .012, 0, 0], .08, '#4a4640', 12); }),
    mat: make(S => { S.quad([-1, .024, .75], [1, .024, .75], [1, .024, -.75], [-1, .024, -.75], '#ffffff', u); for (const [a, b] of [[-1.13, .2], [-1.13, .33]]) S.box(a, 0, b, .26, .08, .09, '#d8d3c8'); }),
    rug: make(S => { const g = new THREE.SphereGeometry(1, 14, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 + .07 * Math.sin(z * 7)), Math.max(-.05, y) * (1 - .22 * z) + .05 * Math.sin(x * 9 + z * 5) * (y > 0), z); } g.computeVertexNormals(); S.geo(g, '#7a6a72', new THREE.Matrix4().makeScale(.36, .2, .44).setPosition(0, .03, .38)); g.dispose(); }),
    disc: make(S => { S.tube(0, -.012, 0, .135, .118, .024, '#c8663c', 20); S.tube(0, .012, 0, .085, .08, .003, '#e6d9bf', 16); }),
    spot: make(S => { const g = new THREE.TorusGeometry(.62, .022, 5, 32); S.geo(g, '#e8d9b0', new THREE.Matrix4().makeRotationX(PI / 2)); g.dispose(); }),
    coin: make(S => S.tube(0, 0, 0, .016, .016, .004, '#c9c2b0', 12)),
  };
}

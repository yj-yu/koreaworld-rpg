// The two waiting halls of the Seoul Express Bus Terminal, each a room of its own (hall.js).
//   Honam (Central City): after photographs of 2009 to 2010 on Wikimedia Commons, looked at only: marble piers with dark collars and lamps, arched
//   white tube trusses, dark slats above, white ticket counters below a curved dark canopy, red ticket machines, gate boxes in blue and red.
//   Gyeongbu and Yeongdong: no photograph of the inside was at hand. 추정 (estimates): its finish, both ceiling heights, shops, the timetable.
// Room metres: z runs along the gates, the gates are on the left hand side (-x), y 0 is the floor.
import { openHall } from './hall.js';
import { shapes } from './shapes.js';
import { visitors, acts } from './seongsu-popups-hall.js';
import { BAYS, GATES, gateOf, toWorld, CONCOURSE, yardLevel, YARDS } from './express-terminal-plan.js';
import { farCoach } from './express-terminal-yard.js';
const { PI, min, max, abs, sin, cos, hypot, floor, ceil, random } = Math;
const MARBLE = '#e6e6e0', DARK = '#2c3036', WHITE = '#eceeec', STEEL = '#aeb4b8', RED = '#b3271e', WOOD = '#a87f55';
/** Half a room wide, long, high; z of a bay in the room; where the street door is */
export const HALLS = {
  honam: { name: '센트럴시티터미널 호남선 대합실', W: 34, D: 170.5, H: 7.2, zOf: v => v - CONCOURSE.z0, street: { end: true, x: 6, z: 1.7, yaw: 0, out: [-107, -80.6] }, wallU: -119.2, desk: 74, shops: [18, 34, 50, 112, 128, 144], machines: [44, 84, 124], piers: [-7, 7] },
  gyeongbu: { name: '서울고속버스터미널 경부 영동선 대합실', W: 24, D: 128, H: 4.8, zOf: v => 62 - v, street: { x: 10.4, z: 37.5, yaw: -PI / 2, out: [35.6, 24.5] }, wallU: 88.9, desk: 17, shops: [58, 72, 86, 100], machines: [30, 66, 108], piers: [-2] },
};
const MEAN = { 부산: 30, 광주: 10, 대전: 13, 세종: 23, 천안: 13, 청주: 22, 공주: 25, 제천: 35, 전주: 15, 조치원: 52, 동대구: 30, 강릉: 30, 원주: 20 }; // minutes between coaches; those not here: 60 (estimate)
/** Next departures after `hour`: [minute of the day, name, first bay] */
export function timetable(id, hour, n = 12) {
  const now = hour * 60, out = []; for (const [a, , t, more] of GATES[id]) { if (t === '예비' || t === '하차장') continue; const step = MEAN[t] || 60; let m = 360 + floor((a * 7) % min(step, 30) / 5) * 5; // on the five minutes, as timetables are
     while (m <= now) m += step; for (const k of step < 20 ? [m, m + step] : [m]) { const r = ceil(k / 5) * 5; if (r <= 1420) out.push([r, t, a]); } }
  return out.sort((p, q) => p[0] - q[0]).slice(0, n);
}
export const clock = m => String(floor(m / 60) % 24).padStart(2, '0') + ':' + String(floor(m % 60)).padStart(2, '0');

const SHOPS = [['편의점', '#1f6f54'], ['호두과자', '#7a4a26'], ['커피', '#3c2c25'], ['김밥 우동', '#b5421f'], ['약국', '#1f7a3f'], ['서점', '#33507a']];
function picture(THREE, id, hour) {
  const c = document.createElement('canvas'), W = 1024, H = 1024; c.width = W; c.height = H; const g = c.getContext('2d'), uv = {}, put = (k, x, y, w, h) => { uv[k] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H]; };
  const F = (px, w = 700) => { g.font = `${w} ${px}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; }, T = (s, x, y, px, col, al = 'left', room = 1e3) => { F(px); const w = g.measureText(s).width; if (w > room) F(px * room / w); g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  put('board', 0, 0, 512, 384); g.fillStyle = '#0d1420'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#1d4a80'; g.fillRect(0, 0, 512, 46); T('출발', 24, 24, 26, '#fff'); T('행선지', 190, 24, 26, '#fff'); T('승차홈', 398, 24, 26, '#fff');
  timetable(id, hour, 8).forEach(([m, t, a], i) => { const y = 67 + i * 41; if (i % 2) { g.fillStyle = '#152135'; g.fillRect(0, y - 20, 512, 41); } T(clock(m), 24, y, 28, '#ffd35a'); T(t, 190, y, 28, '#f3f5f7'); T(String(a), 440, y, 28, '#7fe0a3', 'center'); });
  const sign = (k, x, y, w, h, bg, fg, s, sub) => { put(k, x, y, w, h); g.fillStyle = bg; g.fillRect(x, y, w, h); T(s, x + w / 2, y + h * (sub ? .38 : .52), h * (sub ? .46 : .56), fg, 'center', w * .9); if (sub) T(sub, x + w / 2, y + h * .78, h * .24, fg, 'center', w * .9); };
  ['승차권 예매', '당일 승차권', '심야 매표', '환불', '안내방송'].forEach((s, i) => sign('desk' + i, 512 + (i % 2) * 256, (i >> 1) * 64, 256, 64, '#f4f3ea', '#22262a', s));
  sign('machine', 512, 192, 512, 64, '#1c57a5', '#fff', '무인 발권기'); sign('out', 512, 256, 512, 64, '#1f5f3e', '#fff', '나가는 곳'); sign('gates', 512, 320, 512, 64, '#17457e', '#fff', '고속버스 타는 곳');
  SHOPS.forEach(([s, col], i) => sign('shop' + i, (i % 3) * 341, 384 + (i / 3 | 0) * 72, 340, 70, col, '#fff', s));
  put('marble', 0, 528, 256, 256); g.fillStyle = '#dcdcd5'; g.fillRect(0, 528, 256, 256); for (let i = 0; i < 260; i++) { const a = random(); g.fillStyle = `rgba(${a < .5 ? '120,126,122' : '250,250,246'},${.02 + random() * .04})`; g.beginPath(); g.ellipse(random() * 256, 528 + random() * 256, 6 + random() * 40, .6 + random() * 2, random() * 3, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.fillRect(0, 784, 256, 40); g.strokeStyle = 'rgba(110,112,108,.5)'; g.strokeRect(0, 528, 256, 256); g.beginPath(); g.moveTo(128, 528); g.lineTo(128, 784); g.moveTo(0, 656); g.lineTo(256, 656); g.stroke();
  put('slats', 256, 528, 128, 128); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#7c878d' : '#8a969c'; g.fillRect(256 + i * 16, 528, 16, 128); g.fillStyle = '#4f585e'; g.fillRect(256 + i * 16, 528, 2, 128); }
  put('goods', 384, 528, 256, 128); g.fillStyle = '#efe9dc'; g.fillRect(384, 528, 256, 128); for (let r = 0; r < 4; r++) { g.fillStyle = '#8d8a82'; g.fillRect(384, 555 + r * 32, 256, 4); for (let x = 0; x < 256; x += 14) { g.fillStyle = `hsl(${random() * 360 | 0} 45% ${42 + random() * 26 | 0}%)`; g.fillRect(385 + x, 534 + r * 32 + random() * 5, 11, 20); } }
  put('screen', 640, 528, 128, 128); g.fillStyle = '#12365f'; g.fillRect(640, 528, 128, 128); T('승차권', 704, 556, 24, '#fff', 'center'); for (let i = 0; i < 6; i++) { g.fillStyle = i ? '#e8eef5' : '#ffcf4a'; g.fillRect(650 + (i % 2) * 56, 576 + (i >> 1) * 25, 50, 20); }
  put('poster', 768, 528, 256, 128); const q = g.createLinearGradient(0, 528, 0, 656); q.addColorStop(0, '#1f7fb8'); q.addColorStop(1, '#bfe4ee'); g.fillStyle = q; g.fillRect(768, 528, 256, 128); g.fillStyle = '#2f7d5b'; g.beginPath(); g.moveTo(768, 656); g.lineTo(830, 590); g.lineTo(880, 630); g.lineTo(940, 580); g.lineTo(1024, 656); g.fill(); T('겨울 바다 여행', 896, 560, 28, '#fff', 'center');
  g.fillStyle = '#fff'; g.fillRect(0, H - 6, 6, 6); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { map: t, uv };
}

export function plan(THREE, K, A, api, id, start, { low, hour }) {
  const Q = HALLS[id], { W, D, H } = Q, X = W / 2, honam = id === 'honam', pic = picture(THREE, id, hour), uv = pic.uv, S = shapes(THREE), G = shapes(THREE), B = shapes(THREE), solids = [], group = new THREE.Group(), day = hour > 7 && hour < 17.6;
  const box = (x0, z0, x1, z1, top = 9) => solids.push([min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1), top]), cell = api.pic.cell;
  // ---- floor: pale marble with pairs of dark strips along the hall
  const step = honam ? 5.6 : 6, nx = Math.round(W / step), nz = Math.round(D / step); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = -X + W * i / nx, x1 = -X + W * (i + 1) / nx, z0 = D * j / nz, z1 = D * (j + 1) / nz, u = [...uv.marble]; if (i % 2) [u[0], u[2]] = [u[2], u[0]]; if (j % 2) [u[1], u[3]] = [u[3], u[1]]; S.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], honam ? '#ffffff' : '#f6f1e8', u); }
  for (const x of honam ? [-4.2, -3.2, 3.2, 4.2, 12] : [3.4, 8.6]) S.quad([x - .22, .006, D], [x + .22, .006, D], [x + .22, .006, 0], [x - .22, .006, 0], '#6d706e');
  S.quad([-X + .7, .007, D], [-X + 1, .007, D], [-X + 1, .007, 0], [-X + .7, .007, 0], '#d8b23c');
  // ---- ceiling
  const cz = Math.round(D / 5.7); if (honam) for (let j = 0; j < cz; j++) for (let i = 0; i < 6; i++) S.quad([-X + W * i / 6, H, D * j / cz], [-X + W * (i + 1) / 6, H, D * j / cz], [-X + W * (i + 1) / 6, H, D * (j + 1) / cz], [-X + W * i / 6, H, D * (j + 1) / cz], '#ffffff', uv.slats);
  else S.quad([-X, H, 0], [X, H, 0], [X, H, D], [-X, H, D], '#e9ebea');
  const lamps = honam ? [-11.5, 0, 11.5] : [-7.5, 3, 8.6]; for (const x of lamps) for (let z = 3; z < D; z += honam ? 5.9 : 5) honam ? G.quad([x - .16, H - .02, z - .7], [x + .16, H - .02, z - .7], [x + .16, H - .02, z + .7], [x - .16, H - .02, z + .7], '#fff7e6') : G.quad([x - .6, H - .02, z - .6], [x + .6, H - .02, z - .6], [x + .6, H - .02, z + .6], [x - .6, H - .02, z + .6], '#fdfbf4');
  // ---- piers, and in the Honam hall the arches that spring from them
  const gap = honam ? 11.7 : 7.4, first = honam ? 8.45 : 8.6, pz = []; for (let z = first; z < D - 3; z += gap) pz.push(z);
  for (const x of Q.piers) for (const z of pz) {
    if (honam) { S.box(x, 0, z, 1.06, .3, 1.06, DARK); S.box(x, .3, z, .96, 3, .96, MARBLE); for (const [a, b, w] of [[0, .49, 0], [.49, 0, PI / 2], [0, -.49, PI], [-.49, 0, -PI / 2]]) S.face(x + a, .3, z + b, .98, 3, w, [uv.marble[0], uv.marble[1], uv.marble[0] + .06, uv.marble[3]], '#f4f4ee'); S.tube(x, 3.3, z, .5, .62, .6, DARK, 8); S.tube(x, 3.9, z, .55, .95, .1, '#dfe9e4', 4); G.quad([x - .3, 4.02, z + .3], [x + .3, 4.02, z + .3], [x + .3, 4.02, z - .3], [x - .3, 4.02, z - .3], '#eafff4'); S.tube(x, 4, z, .3, .3, H - 4, WHITE, 10); }
    else { S.box(x, 0, z, .8, .25, .8, DARK); S.box(x, .25, z, .74, H - .25, .74, '#e2dccf'); }
    box(x - .5, z - .5, x + .5, z + .5);
  }
  if (honam) {
    const arch = (a, b, y0, rise, r, n = 5) => { let p = null; for (let i = 0; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, y0 + rise * sin(t * PI), a[1] + (b[1] - a[1]) * t]; if (p) S.bar(p, q, r, WHITE, 5); if (i && i < n) S.bar(q, [q[0], H - .35, q[2]], .035, WHITE, 4); p = q; } };
    for (const z of pz) { arch([-7, z], [7, z], 4.3, 1.9, .11, 6); arch([-7, z], [-X, z], 4.3, 1.5, .09, 4); arch([7, z], [X, z], 4.3, 1.5, .09, 4); S.bar([-X, H - .35, z], [X, H - .35, z], .08, WHITE, 5); }
    for (const x of [-7, 7]) { for (let i = 1; i < pz.length; i++) arch([x, pz[i - 1]], [x, pz[i]], 4.3, 1.6, .09, 5); S.bar([x, H - .35, 0], [x, H - .35, D], .08, WHITE, 5); }
  }
  // ---- the wall of gates: glass, a pair of doors and a number for every bay, coaches behind it
  const bays = BAYS[id].filter(b => honam || b.to === 'west').map(b => ({ ...b, z: Q.zOf(b.v) })), sky = day ? '#b9c9d2' : '#141a24', pave = day ? '#8a8c8c' : '#34363a';
  const half = honam ? 1.95 : 3.6; G.quad([-X - 26, -.1, 0], [-X - 26, -.1, D], [-X - 26, 9, D], [-X - 26, 9, 0], sky); B.quad([-X - 26, -.12, D], [-X, -.12, D], [-X, -.12, 0], [-X - 26, -.12, 0], pave); for (const e of [0, D]) G.quad([-X - 26, -.1, e], [-X, -.1, e], [-X, 9, e], [-X - 26, 9, e], sky);
  B.quad([-X - 7, honam ? 4.6 : 4.2, 0], [-X, honam ? 4.6 : 4.2, 0], [-X, honam ? 4.6 : 4.2, D], [-X - 7, honam ? 4.6 : 4.2, D], '#a8aaa8');
  const doorTop = 2.45; S.box(-X, doorTop, D / 2, .2, .18, D, STEEL); S.quad([-X + .02, honam ? 4.5 : 3.9, D], [-X + .02, honam ? 4.5 : 3.9, 0], [-X + .02, H, 0], [-X + .02, H, D], honam ? WHITE : '#dfe0dc');
  for (let z = 0; z <= D; z += honam ? 3.9 : 3.7) S.box(-X, 0, z, .16, H, .12, STEEL); box(-X - 1, 0, -X + .1, D);
  for (const b of bays) {
    for (const q of [-.95, 0, .95]) S.box(-X, 0, b.z + q, .1, doorTop, .07, '#8d9498'); for (const q of [-.12, .12]) S.box(-X + .09, .9, b.z + q, .05, .5, .04, STEEL);
    S.box(-X + .08, doorTop + .26, b.z, .12, honam ? .9 : 1.04, honam ? 3 : 3.5, DARK);
  }
  const coach = farCoach(THREE), m4 = new THREE.Matrix4(), paint = ['#e8eaec', '#e9e2d2', '#c7ccd1', '#5a2029', '#1f3252', '#2a5040'], list = api.yards.find(Y => Y.y.id === id).list, buses = new THREE.InstancedMesh(coach, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), bays.length), tint = new THREE.Color(); buses.frustumCulled = false;
  const berths = () => { bays.forEach((b, i) => { const q = list[b.n - 1], in_ = q.on && api.yards.every(Y => Y.run?.q !== q); buses.setMatrixAt(i, in_ ? m4.makeRotationY(PI / 2).setPosition(-X - (honam ? 14.6 : 18), -.1, b.z) : m4.makeTranslation(0, -60, 0)); buses.setColorAt(i, tint.set(paint[(b.n * 5) % 6])); }); buses.instanceMatrix.needsUpdate = true; if (buses.instanceColor) buses.instanceColor.needsUpdate = true; }; berths(); group.add(buses);
  // ---- the ends and the inner wall
  for (const [z, yaw] of [[0, 0], [D, PI]]) S.move(yaw ? X : -X, 0, z, yaw).quad([0, 0, 0], [W, 0, 0], [W, H, 0], [0, H, 0], honam ? '#d9d7cf' : '#e6e1d6'), S.at(null);
  S.quad([X, 0, 0], [X, 0, D], [X, H, D], [X, H, 0], honam ? '#e4e3dd' : '#e9e4d8'); S.box(X - .03, 0, D / 2, .05, .16, D, DARK);
  const glassDoor = (x, z, yaw, w) => { S.move(x, 0, z, yaw); G.move(x, 0, z, yaw); G.quad([-w / 2, 0, .03], [w / 2, 0, .03], [w / 2, 2.6, .03], [-w / 2, 2.6, .03], day ? '#c5d4da' : '#222d3a'); for (let i = 0; i <= w / 1.1; i++) S.box(-w / 2 + i * 1.1, 0, .06, .07, 2.65, .08, STEEL); S.box(0, 2.6, .07, w, .14, .12, STEEL); G.face(0, 2.85, .06, 3.6, .45, 0, uv.out); S.at(null); G.at(null); };
  if (Q.street.end) glassDoor(Q.street.x, 0, 0, 8.8); else glassDoor(X, Q.street.z, -PI / 2, 8.8);
  // ---- ticket counters: white desk, windows, lit names, a dark curved canopy with boards on it
  const dz = Q.desk, dl = honam ? 24 : 17, n = 5, dx = X - 2.6; S.move(X, 0, dz, -PI / 2); G.move(X, 0, dz, -PI / 2);
  S.box(0, 0, 2.6, dl, .14, .5, DARK); S.box(0, .14, 2.6, dl, .92, .46, WHITE); S.box(0, 1.06, 2.62, dl, .06, .66, DARK); G.quad([-dl / 2, 1.1, .06], [dl / 2, 1.1, .06], [dl / 2, 2.75, .06], [-dl / 2, 2.75, .06], '#f3f1e8'); S.box(0, 2.72, 1.4, dl, .08, 2.7, '#cfd1cf');
  for (let i = 0; i < n; i++) { const u = -dl / 2 + dl * (i + .5) / n; G.face(u, 2.3, 2.7, dl / n - .3, .56, 0, uv['desk' + i]); S.box(u - dl / n / 2, 1.06, 2.6, .09, 1.7, .1, STEEL); S.box(u - .5, 1.12, 2.35, .5, .34, .05, DARK); S.box(u + .7, 1.12, 2.45, .16, .1, .22, '#454b50'); } S.box(dl / 2, 1.06, 2.6, .09, 1.7, .1, STEEL);
  if (honam) { let p = null; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI / 2, q = [2.75 + .95 * sin(a), 2.95 + .95 * (1 - cos(a))]; if (p) S.quad([-dl / 2 - .3, p[1], p[0]], [dl / 2 + .3, p[1], p[0]], [dl / 2 + .3, q[1], q[0]], [-dl / 2 - .3, q[1], q[0]], '#52565a'); p = q; } S.box(0, 3.88, 2, dl + .6, .06, 3.5, '#52565a'); }
  const by = honam ? 3.98 : 2.92, bh = honam ? 2.1 : 1.6; S.box(0, by, 2.3, dl, bh + .1, .5, DARK); for (let i = 0; i < 6; i++) { const w = dl / 6, u = -dl / 2 + w * (i + .5), poster = i === 0 || i === 5; G.face(u, by + .05, 2.56, w - .16, bh, 0, poster ? uv.poster : uv.board); }
  S.at(null); G.at(null); box(X - 2.95, dz - dl / 2, X, dz + dl / 2);
  // ---- shops along the inner wall
  Q.shops.forEach((z, i) => { const w = 9.4, k = i % SHOPS.length; S.move(X, 0, z, -PI / 2); G.move(X, 0, z, -PI / 2); G.quad([-w / 2, 0, .05], [w / 2, 0, .05], [w / 2, 2.8, .05], [-w / 2, 2.8, .05], '#e9dfcb'); for (const u of [-3.1, 0, 3.1]) G.face(u, .25, .1, 2.9, 2.2, 0, uv.goods, '#e8e4da'); S.box(0, 0, 2, w - 2.6, 1.02, .6, k === 2 || k === 1 ? '#5a4030' : '#d8d2c6'); S.box(0, 1.02, 2, w - 2.4, .05, .74, WOOD); for (const u of [-w / 2, w / 2]) S.box(u, 0, 1.2, .16, 3.4, 2.4, '#d5d0c4'); S.box(0, 2.8, 1.25, w, .9, 2.5, SHOPS[k][1]); G.face(0, 2.86, 2.52, 3.8, .78, 0, uv['shop' + k]); S.box(1.2, 1.07, 2, .34, .26, .3, DARK); S.at(null); G.at(null); box(X - 2.4, z - w / 2 + 1.2, X - 1.6, z + w / 2 - 1.2, 1.1); for (const s of [-1, 1]) box(X - 2.4, z + s * w / 2 - .1, X, z + s * w / 2 + .1); });
  // ---- red ticket machines in the middle, with their blue sign
  const mx = honam ? -11.6 : -5.6, machines = []; for (const z of Q.machines) { for (let i = 0; i < 5; i++) { const q = z - 2 + i; for (const s of [-1, 1]) { S.box(mx + s * .3, 0, q, .56, 1.75, .9, RED); G.face(mx + s * .59, 1.02, q, .56, .56, s * PI / 2, uv.screen); S.box(mx + s * .6, .78, q, .06, .1, .5, DARK); machines.push({ x: mx + s * 1.15, z: q, yaw: s > 0 ? -PI / 2 : PI / 2 }); } } S.box(mx, 2.2, z, .14, .74, 5, DARK); for (const s of [-1, 1]) { G.face(mx + s * .08, 2.26, z, 4.9, .62, s * PI / 2, uv.machine); S.box(mx, 1.75, z + s * 2, .07, .5, .07, STEEL); } box(mx - .6, z - 2.5, mx + .6, z + 2.5, 2.9); }
  // ---- benches between the piers, plants, hanging boards
  const seats = [], bench = (x, z) => { S.box(x, .4, z, .9, .07, 3.2, STEEL); S.box(x, .47, z, .06, .42, 3.2, STEEL); for (const s of [-1.2, 1.2]) S.box(x, 0, z + s, .6, .4, .08, DARK); box(x - .45, z - 1.6, x + .45, z + 1.6, .9); for (const s of [-1, 1]) for (const q of [-1.1, 0, 1.1]) seats.push([x + s * .27, z + q, s * PI / 2, 'sit', .47]); };
  for (let i = 1; i < pz.length; i++) { const z = (pz[i - 1] + pz[i]) / 2; for (const x of Q.piers) if (!Q.machines.some(m => abs(m - z) < 4.6 && abs(mx - x) < 3)) bench(x, z); if (i % 3 === 1 && honam) bench(0, pz[i]); }
  for (let i = 0; i < pz.length; i += 2) { const x = Q.piers[i % Q.piers.length] + (honam ? 0 : .9), z = pz[i] + .95; S.tube(x, 0, z, .2, .26, .42, DARK, 8); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .3 + (k % 3) * .1; S.bar([x, .4, z], [x + cos(a) * r * .5, 1.1 + (k % 4) * .18, z + sin(a) * r * .5], .015, '#4d5a35', 3); S.ball(x + cos(a) * r, 1.2 + (k % 4) * .2, z + sin(a) * r, .2, k % 2 ? '#3c6b3a' : '#2f5a33', 6, .55); } }
  for (let z = honam ? 20 : 24; z < D - 6; z += honam ? 39 : 37) { const x = honam ? 0 : 5.5, y = honam ? 3.5 : 2.95; S.box(x, y, z, 2.5, 1.5, .16, DARK); for (const s of [-1, 1]) { G.face(x, y + .06, z + s * .09, 1.84, 1.38, s > 0 ? 0 : PI, uv.board); S.bar([x + s, y + 1.5, z], [x + s, H, z], .025, STEEL, 4); } }

  for (const z of honam ? [10, 60, 110] : [32, 84]) { const x = honam ? -9.6 : -8.4, y = honam ? 4.1 : 3.55; S.box(x, y, z, 5, .7, .12, DARK); for (const s of [-1, 1]) G.face(x, y + .04, z + s * .07, 4.9, .62, s > 0 ? 0 : PI, uv.gates); for (const q of [-2, 2]) S.bar([x + q, y + .7, z], [x + q, H, z], .025, STEEL, 4); }
  for (let i = 0; i < 4; i++) G.face(X - 4 - i * (W - 8) / 3, 1, D - .06, 4.6, 2.3, PI, uv.poster);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: pic.map, roughness: .5 }), lit = new THREE.MeshBasicMaterial({ vertexColors: true, map: pic.map }), gates = new THREE.MeshBasicMaterial({ vertexColors: true, map: api.pic.map }); gates.userData.keep = true;
  // gate signs use the picture of the yard, everything else that shines the one of this hall
  const GG = shapes(THREE); for (const b of bays) GG.face(-X + .165, doorTop + .3, b.z, honam ? 2.9 : 3.4, honam ? .82 : .96, PI / 2, cell[id + b.n], '#f4f4f4');
  for (const [q, m, k] of [[S, mat, ''], [B, mat, '-yard'], [G, lit, '-lit'], [GG, gates, '-gates']]) { const e = q.mesh(m, 'express-hall' + k); e.castShadow = e.receiveShadow = false; group.add(e); }

  // ---- people
  const staff = [0, 1, 2, 3, 4].map(i => ({ x: X - 2, z: dz - dl / 2 + dl * (i + .5) / n, yaw: -PI / 2, duty: true, col: 0x27405f, age: [24, 58], stay: 1 })), spots = [...seats.filter((s, i) => i % 2 === 0)]; for (const b of bays) if (b.n % 3 === 0) spots.push([-X + 1.9, b.z + .9, -PI / 2]);
  for (let i = 0; i < n; i++) spots.push([X - 3.6, dz - dl / 2 + dl * (i + .5) / n, PI / 2], [X - 4.5, dz - dl / 2 + dl * (i + .5) / n + .1, PI / 2]); for (const z of Q.shops) spots.push([X - 3.1, z + .6, PI / 2]); for (const m of machines) if (m.z % 2) spots.push([m.x, m.z, m.yaw]);
  const busy = hour < 5.5 ? .15 : hour < 7 || hour > 21.5 ? .5 : 1, V = visitors(spots.filter(s => abs(s[1] - start.z) < 75), Math.round((low ? 12 : 42) * busy), { lane: honam ? 2.6 : 5.4, seed: hour * 9 | 0 });
  const hit = (x, z, y = 0) => { if (abs(x) > X - .32 || z < .4 || z > D - .35) return true; for (const b of solids) if (y < b[4] - .1 && x > b[0] - .26 && x < b[2] + .26 && z > b[1] - .26 && z < b[3] + .26) return true; return false; };
  const block = (x, y, z) => { if (abs(x) > X - .2 || z < .2 || z > D - .2 || y > (honam ? 4.6 : H - .2)) return true; for (const b of solids) if (y < b[4] + .05 && x > b[0] - .1 && x < b[2] + .1 && z > b[1] - .1 && z < b[3] + .1) return true; return false; };

  // ---- what one does
  let sat = null, on = false, t = 0; const ask = async () => {
    if (on) return; on = true; try { const next = timetable(id, K.hour(), 40), pick = [...new Set(next.map(q => q[1]))].sort(() => random() - .5).slice(0, 3); if (!pick.length) { A.say(staff[1], '오늘 막차까지 다 떠났어요. 첫차는 새벽 6시쯤이에요', 5); return; }
      const i = await K.ask('매표소', '어디로 가세요?', pick); if (i < 0 || A.closed) return; const q = next.find(r => r[1] === pick[i]); A.say(staff[1], '{t}에 떠나는 차가 있어요. {n}번 승차홈으로 가세요', 6, { t: clock(q[0]), n: q[2] }); await K.reward('ask', 10); } finally { on = false; } };
  const things = [{ x: X - 3.4, z: staff[1].z, r: 1.6, icon: '🎫', label: '차 시간 물어보기', run: ask }];
  const eat = [['편의점', '삼각김밥', 1500], ['호두과자', '호두과자', 4000], ['커피', '따뜻한 커피', 3000], ['김밥 우동', '우동', 6000]]; Q.shops.forEach((z, i) => { const e = eat[i % SHOPS.length]; if (e) things.push({ x: X - 2.95, z, r: 1.8, icon: ['🍙', '🌰', '☕', '🍜'][i % SHOPS.length], label: ['삼각김밥 사 먹기 (1,500원)', '호두과자 사 먹기 (4,000원)', '커피 사 마시기 (3,000원)', '우동 먹기 (6,000원)'][i % SHOPS.length], run: async () => { if (on) return; on = true; try { if (!await K.pay(e[2]) || A.closed) return; K.cue('card_pay', .3); A.doing('eat'); await A.pause(3); A.doing(null); if (!A.closed) await K.reward('food' + i, 8, { fx: 'eat', icon: '🍴' }); } finally { on = false; } } }); });
  const chair = { r: 1.2, icon: '🪑', label: '앉아서 기다리기', run: () => { const s = chair.s; sat = s; A.hall.pose({ x: s[0], z: s[1], yaw: s[2] }, { seat: s[4], doing: 'hands_lap', stop: '일어나기', onEnd: () => { sat = null; const k = s[2] > 0 ? 1 : -1; A.hall.move(s[0] + k * .5, s[1], 0, s[2]); } }); } };
  const gate = { r: 1.7, icon: '🚌', label: '승차장으로 나가기', x: -X + 1, z: 0, run: () => A.leave(gate.b) };
  return { group, start, hit, block, floor: () => 0, people: [...staff, ...V.list], sky: honam ? ['#fbfcfa', '#bdbcb6', 2.9] : ['#fffdf8', '#c6c0b4', 3], back: day ? '#aebdc6' : '#10151d', exposure: .66, camMax: 4.2,
    exits: [{ x: Q.street.end ? Q.street.x : X - .9, z: Q.street.end ? 1 : Q.street.z, r: 1.9, label: '거리로 나가기', run: () => A.leave(null) }],
    near(p, out) { if (!A.hall) return; const b = bays.reduce((a, c) => abs(c.z - p.z) < abs(a.z - p.z) ? c : a); gate.b = b; gate.z = b.z; A.hall.offer(out, gate); for (const q of things) if (!on) A.hall.offer(out, q); let m = 1.2; chair.s = null; for (const s of seats) { const d = hypot(s[0] - p.x, s[1] - p.z); if (d < m && !V.list.some(v => hypot(v.x - s[0], v.z - s[1]) < .5)) { m = d; chair.s = s; } } if (chair.s) { chair.x = chair.s[0]; chair.z = chair.s[1]; A.hall.offer(out, chair); } },
    tick(dt, p) { if (!A.hall) return; A.tick(dt); V.tick(dt, p); if ((t += dt) > 2) { t = 0; berths(); } }, dispose() { A.close(); buses.dispose(); }, test: { triangles: [S, G, B, GG].reduce((a, s) => a + s.triangles, 0) + bays.length * coach.index.count / 3, bays, seats, things, V } };
}
/** door: number of a bay, or 'street' */
export async function enter(K, id, door, api) {
  const Q = HALLS[id], A = acts(K), b = BAYS[id].find(q => q.n === door), start = b ? { x: -Q.W / 2 + 1.5, z: Q.zOf(b.v), yaw: PI / 2 } : { x: Q.street.end ? Q.street.x : Q.W / 2 - 1.6, z: Q.street.z, yaw: Q.street.yaw };
  A.leave = bay => { // out by the door one stands at, not the one one came in by
    const g = K.g, [u, v] = bay ? [Q.wallU, bay.v] : Q.street.out, [x, z] = toWorld(u, v), [ax, az] = toWorld(u + (bay ? (id === 'honam' ? -1 : 1) : Q.street.end ? 0 : -1), v + (bay ? 0 : Q.street.end ? -1 : 0)), H = A.hall; if (!H) return;
    H.exit(false, true); const y = bay ? yardLevel(YARDS.find(q => q.id === id), u) + .2 : K.ground(x, z); g.st.pos.set(x, y, z); g.st.yaw = Math.atan2(ax - x, az - z); g.st.camYaw = g.st.yaw + PI;
  };
  return openHall(K, { guards: true, name: Q.name, build: (T, o) => plan(T, K, A, api, id, start, o), onEnter: h => { A.hall = h; }, onExit: () => A.close() });
}

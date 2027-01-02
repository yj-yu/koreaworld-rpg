// 쌀잠상회 (invented): a rice shop's pop-up in a former warehouse. Three stamps: polish rice on a hand mill, weigh out 500 grams, and throw oneself
// into a room of pillows, for a turn of the capsule machine and a bag of rice to carry out. The mill and scale are simplified. Metres, z from the door.
import { openHall } from './hall.js';
import { shell, acts, visitors, capsules, capsuleGame, smooth } from './seongsu-popups-hall.js';
import { cushion } from './seongsu-popups-street.js';
import { shapes } from './shapes.js';
import { words, grain, RICE, SAGE, rng } from './seongsu-popups-art.js';
const { sin, cos, PI, min, max, abs, hypot, random } = Math, W = 14.4, D = 24, H = 4.6;
const GRADES = ['현미', '5분도', '7분도', '백미'], TINT = ['#a8824f', '#c4a672', '#dac79c', '#f1ead8'];
const PRIZES = ['쌀알 모양 비누가', '나무 주걱이', '누룽지 한 봉지가', '베개 모양 열쇠고리가'];
const memory = { stamps: {}, coin: 0, bag: false };
const Z0 = 12.2, Z1 = 23.2, X1 = 6.6;
/** height of the pillows one walks on */
export const pile = (x, z) => { const e = min(X1 - abs(x), z - Z0, Z1 + .5 - z); if (e < 0) return 0; return min(1, e / .9) * (.34 + .20 * (1 + sin(x * .9 + 1) * cos(z * .75)) + .30 * smooth((z - 17) / 5)); };

function cells() {
  const slab = (bg, ink, t, sub) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); words(g, t, w / 2, h * (sub ? .40 : .53), h * (sub ? .40 : .5), ink, { w: 900, max: w * .9 }); if (sub) words(g, sub, w / 2, h * .78, h * .17, ink, { w: 600, max: w * .9 }); };
  return [['hero', 0, 512, 512, 160, (g, w, h) => { g.fillStyle = SAGE; g.fillRect(0, 0, w, h); const R = rng(9); for (let i = 0; i < 26; i++) grain(g, w * (.72 + R() * .28), R() * h, h * .07, R() * 3, 'rgba(246,240,224,.85)'); words(g, '쌀도 쉬어야', w * .06, h * .33, h * .25, '#f6f0e0', { w: 900, align: 'left' }); words(g, '밥이 됩니다', w * .06, h * .66, h * .25, '#f6f0e0', { w: 900, align: 'left' }); }],
    ['mill', 0, 676, 256, 80, slab('#f0e8d6', '#51604a', '깎기', '원하는 만큼만')], ['weigh', 256, 676, 256, 80, slab('#f0e8d6', '#51604a', '달기', '딱 500 g')], ['nap', 0, 760, 256, 80, slab('#f0e8d6', '#51604a', '눕기', '신발은 벗은 셈 치고')], ['caps', 256, 760, 256, 80, slab(SAGE, '#f6f0e0', '쌀 캡슐')],
    ['dial', 512, 512, 256, 256, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.strokeStyle = '#4a443a'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, w * .47, 0, 7); g.stroke(); for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 1.6 - PI * .8, b = i % 5 === 0; g.save(); g.rotate(a); g.fillStyle = i === 20 ? '#a8432f' : '#4a443a'; g.fillRect(-(i === 20 ? 3.5 : 1.5), -w * .45, i === 20 ? 7 : 3, w * (b ? .09 : .05)); g.restore(); if (b) words(g, String(i * 25), sin(a) * w * .30, -cos(a) * w * .30, w * .068, i === 20 ? '#a8432f' : '#4a443a', { w: 800 }); } words(g, 'g', 0, w * .2, w * .10, '#4a443a'); }],
    ['card', 768, 512, 256, 150, (g, w, h) => { g.fillStyle = '#f0e8d6'; g.fillRect(0, 0, w, h); words(g, '낮잠 도장표', w / 2, h * .18, h * .15, '#51604a', { w: 900 }); ['깎기', '달기', '눕기'].forEach((t, i) => { g.strokeStyle = '#8a917c'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.arc(w * (.2 + i * .3), h * .60, h * .20, 0, 7); g.stroke(); words(g, t, w * (.2 + i * .3), h * .60, h * .12, '#8a917c', { w: 700 }); }); }],
    ['sack', 768, 666, 256, 170, (g, w, h) => { g.fillStyle = RICE; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,70,.12)'; for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } words(g, '쌀잠', w / 2, h * .45, h * .38, '#51604a', { w: 900 }); words(g, '한숨 잔 쌀', w / 2, h * .76, h * .12, '#51604a', { w: 700 }); }],
    ['grains', 512, 772, 128, 128, (g, w, h) => { g.fillStyle = '#cfc4a8'; g.fillRect(0, 0, w, h); const R = rng(31); for (let i = 0; i < 420; i++) grain(g, R() * w, R() * h, 5, R() * 3.1, ['#f4eedd', '#e6dcc2', '#fbf7ea'][R() * 3 | 0]); }], ['moon', 640, 772, 128, 128, (g, w, h) => { const q = g.createRadialGradient(w * .5, h * .5, 0, w * .5, h * .5, w * .7); q.addColorStop(0, '#fff6df'); q.addColorStop(1, '#f1d6a4'); g.fillStyle = q; g.fillRect(0, 0, w, h); }]];
}

export function plan(THREE, K, A, { low, hour }) {
  const h = shell(THREE, { W, D, H, roof: 'gable', cells: cells(), hour, tint: [.98, .97, .95], rest: '#cfc6b2' }), { S, G, T, uv } = h, part = T.part, OAK = '#a98458', OAKD = '#7f6240', CREAM = '#e6dcc6';
  const desk = (x, z, w, d) => { S.box(x, 0, z, w - .1, .96, d - .1, '#5b6852'); for (let i = 0; i < w / .16 - 1; i++) S.box(x - w / 2 + .12 + i * .16, .06, z - d / 2 + .03, .03, .86, .03, OAK); S.box(x, .96, z, w, .06, d, OAK); h.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 1.05); };
  // ---- entry
  desk(-4.4, 3.3, 2.6, .7); S.box(0, 0, 5.3, 5.4, 2.6, .18, SAGE); G.face(0, .75, 5.2, 5.0, 5.0 * .3125, PI, uv.hero, '#cbc6ba'); S.box(0, 2.6, 5.3, 5.5, .07, .26, OAKD); h.box(-2.7, 5.2, 2.7, 5.4, 2.7); for (let i = 0; i < 17; i++) S.box(-2.56 + i * .32, .05, 5.41, .22, 2.5, .03, OAK);
  for (let r = 0; r < 3; r++) { S.box(6.9, .55 + r * .62, 3.4, .42, .05, 3.2, OAK); for (let i = 0; i < 6; i++) { const z = 2.1 + i * .52, c = ['#efe6d0', '#8a6a42', '#2e2523', '#c9a468', '#7a4a3a', '#dcc79c'][(i + r * 2) % 6]; S.tube(6.9, .60 + r * .62, z, .12, .12, .26, c, 12); S.tube(6.9, .86 + r * .62, z, .10, .10, .05, '#d9d4c6', 12); S.tube(6.9, .91 + r * .62, z, .115, .115, .05, OAKD, 12); } } for (const z of [1.85, 4.95]) S.box(6.9, 0, z, .42, 2.2, .05, OAKD); h.box(6.65, 1.8, 7.2, 5, 2.2);
  const sacks = (x, z, n, yaw) => { for (let i = 0; i < n; i++) { const g = cushion(THREE, .78, .52, .26, 7); g.rotateX(-PI / 2); S.geo(g, '#f0ebdf', new THREE.Matrix4().makeRotationY(yaw + sin(i * 7) * .14).setPosition(x + sin(i * 3) * .04, .14 + i * .20, z), i === n - 1 ? uv.sack : part('sack', .02, .02, .1, .1)); g.dispose(); } h.box(x - .4, z - .4, x + .4, z + .4, .3 + n * .2); }; sacks(-6.4, 6.0, 5, .3); sacks(-6.3, 6.8, 3, 1.2); sacks(6.4, 10.9, 4, -.3); sacks(5.6, 11.0, 2, .2);
  // ---- hand mill: hopper, cast body, spout over a box of rice. The wheel moves
  const mx = -4.6, mz = 9.0; S.box(mx, 0, mz, 1.5, .10, 1.0, OAKD); for (const x of [-.55, .55]) for (const z of [-.32, .32]) S.bar([mx + x, .1, mz + z], [mx + x * .7, 1.0, mz + z * .7], .05, OAK, 4); S.box(mx, .95, mz, 1.05, .08, .7, OAK); S.tube(mx, 1.03, mz, .27, .27, .42, '#4d5a4a', 18); S.tube(mx, 1.45, mz, .11, .11, .10, '#4d5a4a', 12); S.tube(mx, 1.55, mz, .10, .42, .42, '#b8ad95', 4); S.tube(mx, 1.93, mz, .36, .38, .04, '#d9c08a', 4); for (const y of [1.06, 1.42]) S.tube(mx, y, mz, .29, .29, .03, '#b59a62', 18); S.bar([mx - .30, 1.24, mz], [mx + .52, 1.24, mz], .035, '#8f918d', 8);
  S.quad([mx - .16, 1.10, mz + .24], [mx + .16, 1.10, mz + .24], [mx + .16, .90, mz + .56], [mx - .16, .90, mz + .56], '#b8ad95'); S.box(mx, .10, mz + .62, .62, .32, .42, OAK); S.box(mx, .42, mz + .62, .52, .01, .32, '#4a3a28'); h.box(mx - .75, mz - .5, mx + .85, mz + .85, 2); G.face(-6.98, 1.93, mz, 2.2, .69, PI / 2, uv.mill, '#d8d2c4'); h.lamp(mx, 2.95, mz + .3, H, .3, SAGE);
  // ---- scale: a hopper on a frame, a pan, a dial of 60 cm
  const sx = 4.6, sz = 9.0; S.box(sx, 0, sz, 1.5, .84, .8, '#5b6852'); S.box(sx, .84, sz, 1.6, .06, .9, OAK); for (const x of [-.62, .62]) S.box(sx + x, .9, sz + .28, .06, 1.75, .06, OAKD); S.box(sx, 2.62, sz + .28, 1.36, .07, .12, OAKD); S.tube(sx - .32, 1.72, sz, .06, .34, .55, '#b8ad95', 14); S.tube(sx - .32, 2.27, sz, .34, .34, .30, '#b8ad95', 14); G.geo(new THREE.CircleGeometry(.31, 16), '#d8cfb8', new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(sx - .32, 2.52, sz), uv.grains); S.bar([sx - .32, 2.0, sz + .2], [sx - .32, 2.0, sz + .3], .02, OAKD, 5);
  S.tube(sx - .32, .90, sz, .14, .10, .10, '#4d5a4a', 14); S.tube(sx - .32, 1.0, sz, .22, .28, .06, '#b59a62', 18); S.box(sx + .34, .9, sz + .05, .16, .22, .16, '#4d5a4a'); { const g = new THREE.CylinderGeometry(.33, .33, .10, 28); g.rotateX(PI / 2); S.geo(g, '#4d5a4a', new THREE.Matrix4().makeTranslation(sx + .34, 1.42, sz + .05)); g.dispose(); const f = new THREE.CircleGeometry(.30, 28); f.rotateY(PI); G.geo(f, '#ded8ca', new THREE.Matrix4().makeTranslation(sx + .34, 1.42, sz - .005), uv.dial); f.dispose(); } h.box(sx - .8, sz - .45, sx + .8, sz + .45, 2.4); G.face(6.98, 1.93, sz, 2.2, .69, -PI / 2, uv.weigh, '#d8d2c4'); h.lamp(sx, 2.95, sz - .5, H, .3, SAGE);
  // ---- the pillow room
  for (const s of [-1, 1]) S.box(s * (X1 + .12), 0, (Z0 + Z1) / 2, .16, .42, Z1 - Z0 + .2, OAK); for (const [x, w] of [[-4.6, 4.1], [4.6, 4.1]]) S.box(x, 0, Z0 - .05, w, .34, .16, OAK); h.box(-6.7, Z0 - .12, -2.55, Z0 + .02, .34); h.box(2.55, Z0 - .12, 6.7, Z0 + .02, .34); G.face(0, 2.15, D - .04, 2.4, .75, PI, uv.nap, '#d8d2c4'); S.quad([-X1, .02, Z1 + .7], [X1, .02, Z1 + .7], [X1, .02, Z0], [-X1, .02, Z0], '#b7ab92');
  { const g = new THREE.SphereGeometry(1, 26, 16); G.geo(g, '#f3ead6', new THREE.Matrix4().makeRotationZ(.22).multiply(new THREE.Matrix4().makeScale(1.55, .56, .56)).setPosition(0, 4.15, 17.6), uv.moon); g.dispose(); for (const x of [-.8, .8]) S.bar([x, 4.5, 17.6], [x, 6.4, 17.6], .008, '#5a4a36', 3); } // a lit grain of rice, three metres long
  for (const [x, z, y] of [[-4.6, 15, 3.0], [4.4, 14.2, 3.3], [-3.6, 20.6, 3.2], [4.8, 20.2, 2.9]]) { const g = new THREE.SphereGeometry(1, 14, 9); G.geo(g, '#e8dcc0', new THREE.Matrix4().makeScale(.42, .20, .20).setPosition(x, y, z), uv.moon); g.dispose(); S.bar([x, y + .2, z], [x, H + 1, z], .006, '#5a4a36', 3); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 12.8 + i * 1.3, w = .62; S.quad([s * 7.12, H - .15, z - w], [s * 7.12, H - .15, z + w], [s * (7.05 - .10 * (i & 1)), .5, z + w * .96], [s * (7.05 - .10 * (i & 1)), .5, z - w * .96], i & 1 ? '#e6ddc8' : '#d9cfb8'); } // linen on the walls
  const caps = capsules(THREE, h, 6.5, 6.8, -PI / 2, { sign: 'caps', body: '#5b6852' }), group = h.finish();

  // ---- moving things
  const own = (f, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })) => { const s = shapes(THREE); f(s); const m = s.mesh(mat, 'pop-part'); m.castShadow = m.receiveShadow = false; group.add(m); return m; };
  const wheel = own(s => { for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, b = (i + 1) / 20 * 2 * PI; s.bar([0, cos(a) * .46, sin(a) * .46], [0, cos(b) * .46, sin(b) * .46], .028, '#4d5a4a', 6); } for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; s.bar([0, 0, 0], [0, cos(a) * .46, sin(a) * .46], .018, '#4d5a4a', 5); } s.bar([-.02, 0, 0], [.06, 0, 0], .06, '#8f918d', 10); s.bar([0, .40, 0], [.20, .40, 0], .024, '#a98458', 8); }); wheel.position.set(mx + .56, 1.24, mz);
  const riceMat = () => new THREE.MeshStandardMaterial({ map: h.sheet.map, vertexColors: true, roughness: .8, color: TINT[0] }), heap = (r, y) => { const s = shapes(THREE), g = new THREE.CylinderGeometry(.02, r, y, 16, 3); s.geo(g, '#ffffff', new THREE.Matrix4().makeTranslation(0, y / 2, 0), uv.grains); const m = s.mesh(riceMat(), 'pop-rice'); m.castShadow = false; group.add(m); return m; };
  const boxHeap = heap(.20, .20), panHeap = heap(.20, .16); boxHeap.position.set(mx, .42, mz + .62); panHeap.position.set(sx - .32, 1.055, sz); boxHeap.scale.setScalar(.01); panHeap.scale.setScalar(.01); panHeap.material.color.set('#ffffff');
  const flow = own(s => s.tube(0, 0, 0, .022, .014, 1, '#ffffff', 7), new THREE.MeshStandardMaterial({ vertexColors: true, color: '#efe7d2' })), fall = own(s => s.quad([-.10, 0, 0], [.10, 0, 0], [.07, .3, -.05], [-.07, .3, -.05], '#ffffff'), new THREE.MeshStandardMaterial({ vertexColors: true, color: TINT[0], side: THREE.DoubleSide })); flow.position.set(sx - .32, 1.08, sz); flow.scale.y = .64; fall.position.set(mx, .55, mz + .60); fall.scale.y = 1.25; flow.visible = fall.visible = false;
  const needle = own(s => { s.box(0, -.05, 0, .014, .29, .006, '#a8432f'); s.ball(0, 0, 0, .022, '#4a443a', 8); }); needle.position.set(sx + .34, 1.42, sz - .02); const aim = g => { needle.rotation.z = -PI * .8 + min(1.06, g / 1000) * PI * 1.6; };
  const marks = [0, 1, 2].map(i => { const m = own(s => { const g = new THREE.CylinderGeometry(.10, .10, .006, 20); s.geo(g, '#a8432f'); g.dispose(); s.box(-.03, .003, -.03, .06, .006, .06, '#e6c9b8', .7); }); m.position.set(-4.98 + i * .26, 1.055, 3.18); m.visible = false; return m; });
  { const c = own(s => { const g = new THREE.PlaneGeometry(.88, .515); g.rotateX(-PI / 2); g.rotateY(PI); s.geo(g, '#ffffff', null, uv.card); g.dispose(); }, new THREE.MeshStandardMaterial({ map: h.sheet.map, vertexColors: true, roughness: .9 })); c.position.set(-4.72, 1.03, 3.22); }
  // pillows
  const R = rng(5), N = low ? 70 : 128, pg = cushion(THREE, 1.15, .82, .40, low ? 7 : 9); pg.rotateX(-PI / 2); const pm = new THREE.MeshStandardMaterial({ roughness: .92 }), PL = [], pil = new THREE.InstancedMesh(pg, pm, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), col = new THREE.Color(); pil.frustumCulled = false; group.add(pil);
  const cols = low ? 8 : 12, rows = ceilDiv(N, cols); for (let i = 0; i < N; i++) { const c = i % cols, r = i / cols | 0, x = -X1 + .55 + (c + (r & 1) * .5) * (2 * X1 - 1.1) / (cols - .5) + (R() - .5) * .3, z = Z0 + .5 + r * (Z1 - Z0 - .5) / (rows - 1) + (R() - .5) * .3, y = pile(x, z); PL.push({ x, y: y - .14 + R() * .06, z, a: R() * 7, tx: (R() - .5) * .35, tz: (R() - .5) * .35, s: .92 + R() * .3, k: 0, v: 0 }); pil.setColorAt(i, col.set(['#ece3cf', '#e2d6bb', '#f3ecdd', '#b9c0a6', '#d5c4a0'][R() * 5 | 0]).multiplyScalar(.9)); }
  const lay = i => { const p = PL[i], k = p.k; pil.setMatrixAt(i, M.compose(P3.set(p.x, p.y - k * .16, p.z), Q.setFromEuler(E.set(p.tx * (1 - k), p.a, p.tz * (1 - k))), S3.set(p.s * (1 + k * .12), p.s * (1 - k * .45), p.s * (1 + k * .12)))); }; for (let i = 0; i < N; i++) lay(i);
  let hitAt = null; const squash = (dt, me) => { let ch = false; for (let i = 0; i < N; i++) { const p = PL[i]; let w = 0; if (me.z > Z0 - .5) w = max(w, 1 - hypot(p.x - me.x, p.z - me.z) / .8); if (hitAt) w = max(w, (1 - hypot(p.x - hitAt.x, p.z - hitAt.z) / 1.5) * hitAt.k); w = max(0, w); const a = (w - p.k) * 90 - p.v * 9; if (abs(a) + abs(p.v) < .02) continue; p.v += a * dt; p.k += p.v * dt; ch = true; lay(i); } if (ch) pil.instanceMatrix.needsUpdate = true; };

  // ---- people
  const staff = [{ x: -4.4, z: 4.0, yaw: PI, duty: true, col: 0x5b6852, age: [22, 36], stay: 1 }, { x: -3.3, z: 9.5, yaw: -2.6, duty: true, col: 0x5b6852, age: [50, 68], stay: 1 }, { x: 3.4, z: 9.6, yaw: 2.5, duty: true, col: 0x5b6852, age: [22, 36], stay: 1 }];
  const sit = (x, z, yaw) => [x, z, yaw, 'sit', .30, pile(x, z) - .12], spots = [[5.7, 3.2, 1.6], [5.7, 4.4, 1.5], [-2.7, 6.9, -2.4], [2.6, 7.3, 2.2], [-1.6, 11.3, .2], [1.8, 11.2, -.2], [5.2, 6.4, 1.6], [-5.6, 7.0, -1.8], [-3.2, 11.2, .5], [3.6, 11.0, -.3], sit(-5.2, 14.2, 1.2), sit(-4.6, 15.3, .4), sit(5.2, 15.0, -1.4), sit(4.6, 18.6, -1.9), sit(-5.0, 19.2, 1.5), sit(-2.2, 21.9, 2.8), sit(2.4, 21.6, 3.3)], V = visitors(spots, low ? 8 : 14, { lane: 0, seed: hour * 5 + 2 | 0 });
  const st = memory, api = { group, start: { x: 0, z: 1.7, yaw: 0 }, exits: [{ x: 0, z: 1.1, r: 1.3 }], floor: (x, z) => pile(x, z), hit: h.hit, block: h.block, people: [...staff, ...V.list], sky: h.day ? ['#fffaf0', '#d8cbb2', 4.4] : ['#ffe9c8', '#a8967c', 2.8], back: h.day ? '#dfe5e4' : '#151a24', camMax: 3.8, lights: [[0, 3.3, 17.4, 18], [0, 3.2, 7.4, 13]].map(([x, y, z, i]) => { const l = new THREE.PointLight('#ffe0b0', h.day ? i * 1.5 : i * 2.4, 15, 1.7); l.position.set(x, y, z); return l; }) };

  // ---- what one does
  let busy = false, press = 0, live = null, t = 0; const count = () => Object.keys(st.stamps).length, show = () => marks.forEach((m, i) => { m.visible = !!st.stamps[['mill', 'weigh', 'nap'][i]]; });
  function stamp(k) {
    // A successful game is repeatable. Its stamp and the full-card prize are not.
    const first = !st.stamps[k], nap = k === 'nap';
    K.reward(k, nap && first ? 25 : 0, { fx: 'fun', icon: nap ? '🛏️' : '🌾' });
    if (!first) return;
    st.stamps[k] = 1;
    show(); K.cue('switch', .5);
    const n = count();
    if (n < 3) K.say('도장 {n}개째예요. 셋이면 캡슐 한 번!', { n });
    else {
      st.coin++;
      K.toast('도장 셋 완성! 캡슐 기계를 돌리고, 입구에서 쌀도 받아 가세요');
      K.reward('stamps', 45);
    }
  }
  const off = at => A.closed || hypot(A.hall.at.x - at.x, A.hall.at.z - at.z) > 1.1, key = { icon: '✋', r: 3, label: '멈추기', run: () => { press = 1; } };
  const mill = { x: mx + 1.5, z: mz, r: 1.5, icon: '🌾', label: '정미기 돌리기', run: async () => {
    if (busy) return; busy = true; const want = 1 + (random() * 3 | 0), at = { x: mx + 1.12, z: mz + .1 }; A.hall.move(at.x, at.z, 0, -PI / 2); A.say(staff[1], '{g}로 부탁해요. 쌀 색을 보다가 멈추면 돼요', 7, { g: K.tr(GRADES[want]) }); await A.pause(.8); press = 0; live = { ...key, ...at, label: '멈추기' }; A.doing('valve'); fall.visible = true; let u = 0, last = -1; K.cue('switch', .3);
    await A.until(dt => { u += dt / 2.0; wheel.rotation.x += dt * 4.2; const i = min(3, u | 0), f = min(1, u - i); boxHeap.material.color.set(TINT[i]).lerp(col.set(TINT[min(3, i + 1)]), min(1, f) * .8); fall.material.color.copy(boxHeap.material.color); boxHeap.scale.setScalar(min(1, .2 + u * .2)); if (i !== last) { last = i; K.cue('kiosk_tap', .2); K.toast(GRADES[i]); } return press || u > 4.6 || off(at); }, 30);
    A.doing(null); live = null; fall.visible = false; busy = false; if (off(at)) return; const got = min(3, u | 0); if (u > 4.4) A.say(staff[1], '너무 깎았네요. 싸라기가 됐어요. 떡이나 해야지', 5); else if (got === want) { A.say(staff[1], '그렇지! 딱 좋게 깎였네', 5); stamp('mill'); } else A.say(staff[1], got < want ? '조금 더 깎아야 해요. 아직 누렇잖아요' : '아이고, 하얘졌네. 다시 한 번 해 봐요', 5); } };
  const weigh = { x: sx - .32, z: sz - 1.0, r: 1.5, icon: '⚖️', label: '쌀 500g 달기', run: async () => {
    if (busy) return; busy = true; const at = { x: sx - .2, z: sz - .82 }; A.hall.move(at.x, at.z, 0, 0); let g = 0, r = 0; aim(0); panHeap.scale.setScalar(.01); A.say(staff[2], '손잡이를 열면 쌀이 쏟아져요. 500g에서 닫아 보세요', 6); live = { ...key, ...at, icon: '🫳', label: '손잡이 열기' }; press = 0; if (!await A.until(() => press || off(at), 40) || off(at)) { live = null; busy = false; return; }
    press = 0; live.label = '손잡이 닫기'; A.doing('handle', { k: .2, jig: 0 }); flow.visible = true; K.cue('puddle', .3); const put = () => { aim(g + sin(t * 30) * r * .02); panHeap.scale.set(.35 + min(1, g / 900) * .75, max(.02, min(1.3, g / 520)), .35 + min(1, g / 900) * .75); };
    await A.until(dt => { r = min(170, r + dt * 200); g += r * dt; put(); return press || g > 990 || off(at); }, 20); await A.until(dt => { r = max(0, r - dt * 420); g += r * dt; put(); return r <= 0; }, 3); flow.visible = false; A.doing(null); live = null; busy = false; if (off(at)) return;
    const n = Math.round(g); K.say('{n}g', { n }); if (abs(n - 500) <= 25) { A.say(staff[2], n === 500 ? '와, 1그램도 안 틀렸어요!' : '이 정도면 눈대중 합격이에요', 5); stamp('weigh'); } else A.say(staff[2], n > 500 ? '인심이 후하시네요. 조금만 덜어 볼까요?' : '조금 모자라요. 한 번 더 해 보세요', 5); } };
  const nap = { x: 0, z: 13, r: 99, icon: '🛏️', label: '베개에 몸 던지기', run: async () => {
    if (busy) return; busy = true; const p = A.hall.at, yaw = K.g.st.yaw, s = sin(yaw), c = cos(yaw), to = { x: max(-5.4, min(5.4, p.x + s * 1.7)), z: max(Z0 + 1.2, min(Z1 - 1.3, p.z + c * 1.7)) }, a = { x: p.x, z: p.z, y: p.y, yaw }, y1 = pile(to.x, to.z) - .05, fly = { v: 1, kind: 2 }, pose = A.hall.pose(a, { lock: true, stop: '일어나기' }); A.doing('leap', fly);
    await A.run(.75, u => { a.x = p.x + (to.x - p.x) * u; a.z = p.z + (to.z - p.z) * u; a.y = p.y + (y1 - p.y) * u + 2.6 * u * (1 - u); fly.v = 1 - 2 * u; }); if (A.closed) return; hitAt = { ...to, k: 1.5 }; A.doing('knocked_down'); K.cue('wings', .5); K.g.st.camPitch = .5; await A.run(.5, u => { hitAt.k = 1.5 - .55 * u; }); if (A.closed) return;
    V.list.filter(q => q.mode === 'sit').slice(0, 2).forEach((q, i) => A.say(q, ['저도 아까 그렇게 떨어졌어요', '여기서 십 분만 자도 돼요?'][i], 4)); await A.pause(2.6); if (A.closed) return; K.toast('쌀알처럼 푹 꺼졌어요. 움직이면 일어나요'); pose.lock = false; pose.onEnd = () => { A.doing(null); hitAt = null; busy = false; }; stamp('nap'); } };
  const card = { x: -4.4, z: 2.45, r: 1.5, icon: '🎫', label: '도장표 보기', run: async () => {
    if (count() < 3) { A.say(staff[0], '깎기, 달기, 눕기. 도장이 지금 {n}개예요', 5, { n: count() }); A.hall.pose({ x: -4.4, z: 2.5, yaw: 0 }, { doing: 'listen' }); if (await A.pause(1.6)) A.hall.stand(); return; } if (st.bag) { A.say(staff[0], '밥은 불리기 전에 한숨 재우세요. 또 오세요', 5); return; }
    busy = true; A.hall.move(-4.4, 2.5, 0, 0); A.doing('take'); A.say(staff[0], '도장 셋이네요! 한숨 잔 쌀 500g이에요', 5); await A.pause(1.5); A.doing(null); busy = false; if (A.closed) return; st.bag = true; K.toast('쌀이 든 가방을 받았어요. 나가면 손에 들고 있어요'); K.reward('bag', 20); } };
  st.need = '도장 셋을 모으면 캡슐 기계를 돌릴 수 있어요'; const cap = capsuleGame(K, A, caps, st, PRIZES, 'capsule'); show(); aim(0);
  api.near = (p, out) => { if (!A.hall) return; if (live) { A.hall.offer(out, live); return; } if (busy) return; if (p.z > Z0 - .1) { nap.x = p.x; nap.z = p.z; A.hall.offer(out, Object.assign(nap, { y: p.y })); } for (const q of [mill, weigh, card]) A.hall.offer(out, q); cap(out); };
  api.tick = (dt, p) => { if (!A.hall) return; t += dt; A.tick(dt); V.tick(dt, p); caps.tick(dt); squash(min(dt, .033), p); if (!busy) wheel.rotation.x += dt * .02; };
  api.dispose = () => A.close(); api.test = { st, mill, weigh, nap, card, key, cap, get live() { return live; }, get busy() { return busy; }, needle, boxHeap }; return api;
}
const ceilDiv = (a, b) => Math.ceil(a / b);

export async function enter(K, { onExit, onTote } = {}) {
  const A = acts(K), hall = await openHall(K, { name: '쌀잠상회', build: (T, o) => plan(T, K, A, o), onEnter: h => { A.hall = h; }, onExit: () => { A.close(); if (memory.bag) onTote?.('rice'); onExit?.(); } });
  if (!hall) { A.close(); onExit?.(); } else A.hall = hall; return hall;
}

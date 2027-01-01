// 예비군 훈련장 실내 두 곳의 모양 (번들 밖 모듈): 접수장(reception.js)과 심폐소생술 실습실(cpr.js)
// 공개 기사에 나온 것: 신분증을 대어 등록, 스마트워치와 무인 단말기, 실습실 앞 화면에 압박 깊이와 속도와 횟수. 방의 크기, 배치, 가구, 색은 모두 추정이다.
// 실제 부대의 평면이나 표지를 옮기지 않았다. 3D 글자는 한국어로 둔다.
// 좌표: 가운데가 원점, 바닥 y = 0, +z가 들어오는 문.
import { kit } from '../../life/er-build.js';
import { DEPTH, RATE } from './cpr-core.js';
const { sin, cos, PI, min, max, abs } = Math, F = '"Pretendard Variable",Pretendard,sans-serif';
const WALL = '#efeee8', BAND = '#7c8873', RAIL = '#5d6956', STEEL = '#aeb6b6', DARK = '#262c2f', WHITE = '#f3f4f0', OAK = '#c4a67c', SEAT = '#55614f';

function canvas(doc, w, h, draw) { const c = doc.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }

/** 두 방이 함께 쓰는 껍데기: 벽, 바닥, 천장, 등, 글자판 한 장 */
export function shell(THREE, doc, { W, D, H, name, door, floor, lamps, open = false }) {
  const b = kit(THREE), g = kit(THREE), group = new THREE.Group(), own = [], hw = W / 2, hd = D / 2;
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; own.push(t); return t; };
  const put = (geo, mat, n) => { const m = new THREE.Mesh(geo, mat); m.name = n; own.push(geo, mat); group.add(m); return m; };
  const wall = (x0, z0, x1, z1, y0 = 0, y1 = H) => {
    const along = abs(x1 - x0) > abs(z1 - z0), l = max(abs(x1 - x0), abs(z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, bar = (c, a, e, t = 0) => b.box(c, cx, (a + e) / 2, cz, along ? l : .12 + t, e - a, along ? .12 + t : l);
    if (y0 > 1.1) return bar(WALL, y0, y1); bar(WALL, 1.1, y1); bar(BAND, .12, 1.1, .004); bar(RAIL, 1.08, 1.13, .03); bar('#474f45', 0, .12, .02);
  };
  if (!open) { wall(-hw, -hd - .06, hw, -hd - .06); wall(-hw - .06, -hd, -hw - .06, hd); wall(hw + .06, -hd, hw + .06, hd); } // open: the caller puts up the other three (screen-build.js)
  wall(-hw, hd + .06, door - 1, hd + .06); wall(door + 1, hd + .06, hw, hd + .06); wall(door - 1, hd + .06, door + 1, hd + .06, 2.25);
  // 두 짝 유리문: 바깥빛이 든다
  for (const s of [-1, 0, 1]) b.box('#7d8788', door + s * .97, 1.12, hd + .02, .07, 2.24, .08); b.box('#7d8788', door, 2.22, hd + .02, 2, .08, .09); b.box('#7d8788', door, .05, hd + .02, 1.95, .10, .06);
  for (const s of [-1, 1]) { g.box('#c7d9e2', door + s * .49, 1.13, hd + .05, .9, 2.1, .01); b.tube(STEEL, [door + s * .1, .9, hd - .04], [door + s * .1, 1.4, hd - .04], .014); }
  /** 창문: 남쪽(+z)이나 옆 벽 */
  const pane = (x, z, w, side) => {
    const f = (k, c, u, y, ww, h, t) => side ? k.box(c, x, y, z + u, t, h, ww) : k.box(c, x + u, y, z, ww, h, t);
    f(g, '#cfe0e8', 0, 1.8, w, 1.1, .012); for (const u of [-w / 2, 0, w / 2]) f(b, '#e3e5e1', u, 1.8, .06, 1.2, .07); for (const y of [1.22, 2.38]) f(b, '#e3e5e1', 0, y, w + .06, .06, .07); f(b, '#dcdcd4', 0, 1.17, w + .16, .035, .2); };
  // 바닥과 천장
  const flat = () => { const p = new THREE.PlaneGeometry(W, D); p.rotateX(-PI / 2); return p; };
  const fm = put(flat(), new THREE.MeshStandardMaterial({ map: tex(canvas(doc, 1024, Math.round(1024 * D / W), (x, w, h) => floor(x, w, h, w / W))), roughness: .42 }), name + '-floor'); fm.receiveShadow = true;
  { const p = new THREE.PlaneGeometry(W, D); p.rotateX(PI / 2); const u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i));
    const m = put(p, new THREE.MeshBasicMaterial({ toneMapped: false, map: tex(canvas(doc, 768, Math.round(768 * D / W), (x, w, h) => {
      const s = w / W; x.fillStyle = '#d2d3cc'; x.fillRect(0, 0, w, h); x.strokeStyle = '#aaada5'; x.lineWidth = 1.2; for (let u = .3; u < W; u += .6) { x.beginPath(); x.moveTo(u * s, 0); x.lineTo(u * s, h); x.stroke(); } for (let u = .3; u < D; u += .6) { x.beginPath(); x.moveTo(0, u * s); x.lineTo(w, u * s); x.stroke(); }
      for (const [a, c] of lamps) { const px = (a + hw) * s, pz = (c + hd) * s, q = x.createRadialGradient(px, pz, 3, px, pz, 1.6 * s); q.addColorStop(0, '#ffffffb0'); q.addColorStop(1, '#ffffff00'); x.fillStyle = q; x.fillRect(px - 1.6 * s, pz - 1.6 * s, 3.2 * s, 3.2 * s); x.fillStyle = '#fff'; x.fillRect(px - .6 * s, pz - .15 * s, 1.2 * s, .3 * s); x.strokeStyle = '#9aa09b'; x.strokeRect(px - .6 * s, pz - .15 * s, 1.2 * s, .3 * s); } })) }), name + '-ceiling'); m.position.y = H; }
  // 글자판: 한 장에 모두 그리고 판마다 제자리를 비춘다
  const jobs = []; let sx = 0, sy = 0, row = 0; const SW = 2048, SH = 1024;
  /** 벽이나 가구에 판을 붙인다. w, h: 미터, ry: 보는 쪽(0이면 +z), px: 가로 점 수, draw(x, 너비, 높이) */
  const sign = (cx, cy, cz, w, h, ry, px, draw) => { const pw = px, ph = Math.round(px * h / w); if (sx + pw > SW) { sx = 0; sy += row + 4; row = 0; } if (sy + ph > SH) throw new Error('sign sheet full'); jobs.push({ x: sx, y: sy, pw, ph, draw, cx, cy, cz, w, h, ry }); sx += pw + 4; row = max(row, ph); };
  function finish() {
    const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), m = put(b.done(), solid, name + '-room'); m.receiveShadow = true; put(g.done(), glow, name + '-light');
    const t = tex(canvas(doc, SW, SH, x => { for (const j of jobs) { x.save(); x.translate(j.x, j.y); x.beginPath(); x.rect(0, 0, j.pw, j.ph); x.clip(); x.textBaseline = 'middle'; x.textAlign = 'center'; j.draw(x, j.pw, j.ph); x.restore(); } })), P = [], U = [];
    for (const j of jobs) { const s = sin(j.ry), c = cos(j.ry); for (const [a, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(j.cx + c * a * j.w / 2, j.cy + q * j.h / 2, j.cz - s * a * j.w / 2); U.push((j.x + (a < 0 ? 1 : j.pw - 1)) / SW, 1 - (j.y + (q < 0 ? j.ph - 1 : 1)) / SH); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeVertexNormals(); put(q, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: '#e6e6e6' }), name + '-signs');
  }
  return { b, g, group, own, put, tex, wall, pane, sign, finish, hw, hd, tris: () => group.children.reduce((a, m) => a + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 * (m.count ?? 1), 0) };
}
export const text = (x, s, px, cx, cy, wide = 1e4, weight = 700) => { do x.font = `${weight} ${px}px ${F}`; while (x.measureText(s).width > wide && (px -= 2) > 10); x.fillText(s, cx, cy); };
export const plate = (ko, en, bg = '#3d4a3b', no = '') => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; const l = no ? h : 0; if (no) { x.fillStyle = '#e3b94a'; x.fillRect(0, 0, h, h); x.fillStyle = '#25301f'; text(x, no, h * .62, h / 2, h * .53); x.fillStyle = '#fff'; } text(x, ko, h * .42, l + (w - l) / 2, h * .38, (w - l) * .9); text(x, en, h * .19, l + (w - l) / 2, h * .76, (w - l) * .9, 500); };
export const speckle = (x, w, h, base, dots, n) => { x.fillStyle = base; x.fillRect(0, 0, w, h); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { x.fillStyle = dots[i % dots.length]; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
/** 넷이 앉는 긴 의자. face: 보는 쪽(1이면 +z) */
export function bench(b, x, z, face, n = 4) { const w = n * .56; for (let i = 0; i < n; i++) { const u = x - w / 2 + .28 + i * .56; b.soft(SEAT, u, .43, z, .5, .06, .46, .02); b.soft(SEAT, u, .74, z - face * .24, .5, .42, .05, .02, { rx: -face * .12 }); } b.box(DARK, x, .37, z, w, .05, .08); for (const s of [-1, 1]) { b.box(DARK, x + s * (w / 2 - .3), .2, z, .05, .36, .05); b.box(DARK, x + s * (w / 2 - .3), .02, z, .06, .04, .5); } }
export function extinguisher(b, x, z) { b.tube('#c0261f', [x, .06, z], [x, .44, z], .075, 12); b.tube('#c0261f', [x, .44, z], [x, .5, z], .075, 12, .03); b.tube(DARK, [x, .5, z], [x, .57, z], .022); b.box(DARK, x + .03, .58, z, .12, .025, .03); b.box(STEEL, x, .03, z, .24, .05, .24); }
/** 벽에 단 자동심장충격기 함 */
function aedBox(b, g, sign, x, y, z, ry) { const s = Math.round(sin(ry)), c = Math.round(cos(ry)), w = s ? .16 : .4, d = s ? .4 : .16; b.soft('#f1f2ee', x, y, z, w, .46, d, .02); g.box('#d7e8dc', x + s * .083, y + .02, z + c * .083, s ? .004 : .3, .28, s ? .3 : .004); b.soft('#3f8c5a', x + s * .07, y - .02, z + c * .07, s ? .04 : .2, .16, s ? .2 : .04, .015); sign(x + s * .02, y + .42, z + c * .02, .4, .3, ry, 128, (q, W, H) => { q.fillStyle = '#1f7a45'; q.fillRect(0, 0, W, H); q.fillStyle = '#fff'; text(q, 'AED', H * .42, W / 2, H * .34); text(q, '자동심장충격기', H * .2, W / 2, H * .74, W * .92); }); }

// ---- 접수장 ----
export const HALL = {
  W: 17, D: 12.4, H: 3.2, door: [0, 5.5],
  desks: [-4.4, -.6, 3.2].map(x => ({ x, z: -3.35 })),        // 신분 확인 창구: 직원은 뒤(-z)에 선다
  watch: { x: 6.7, z: -1.5 },                                  // 스마트워치 수령대: 직원은 동쪽
  kiosks: [-2.6, -.9, .8].map(z => ({ x: -7.75, z })),         // 무인 단말기: 서쪽 벽, 동쪽을 본다
  seats: [1.2, 2.7].flatMap(z => [0, 1, 2, 3].map(i => [2.46 + i * .56, z + .02, PI])),
};
HALL.solid = [
  [-6, -3.75, 4.8, -2.95], [4.7, -HALL.D / 2, 4.9, -2.95], [-6.1, -HALL.D / 2, -5.9, -2.95], [HALL.watch.x - .42, HALL.watch.z - 1.5, HALL.watch.x + .42, HALL.watch.z + 1.5],
  ...HALL.kiosks.map(k => [-8.5, k.z - .32, k.x + .22, k.z + .32]), ...[1.2, 2.7].map(z => [2.1, z - .3, 4.5, z + .32]), [6.6, 2.2, 8.5, 5.4], [-8.5, 3.2, -7.9, 5.8], [-3.2, 5.7, -2.2, 6.2],
];
export function buildReception(THREE, { title = '', D: doc = document } = {}) {
  const { W, D, H } = HALL, lamps = []; for (const x of [-6.2, -2.1, 2.1, 6.2]) for (const z of [-4.6, -1.6, 1.4, 4.4]) lamps.push([x, z]);
  const S = shell(THREE, doc, { W, D, H, name: 'reserve-hall', door: 0, lamps, floor: (x, w, h, s) => { speckle(x, w, h, '#a5a69c', ['#94958b', '#b4b5ab', '#8a8c83'], 9000); x.strokeStyle = '#8b8d84'; x.lineWidth = 1; for (let u = 0; u < W; u += .9) { x.beginPath(); x.moveTo(u * s, 0); x.lineTo(u * s, h); x.stroke(); } for (let u = 0; u < D; u += .9) { x.beginPath(); x.moveTo(0, u * s); x.lineTo(w, u * s); x.stroke(); }
    // 바닥의 줄: 신분 확인, 시계, 단말기로 이어지는 길
    x.strokeStyle = '#d2a637'; x.lineWidth = .08 * s; x.lineJoin = 'round'; const P = (a, c) => [(a + W / 2) * s, (c + D / 2) * s]; x.beginPath(); x.moveTo(...P(0, 5.6)); x.lineTo(...P(-.6, -1.9)); x.stroke(); x.strokeStyle = '#5d86a8'; x.beginPath(); x.moveTo(...P(-.3, -1.7)); x.lineTo(...P(5.5, -1.5)); x.stroke(); x.strokeStyle = '#6f9a63'; x.beginPath(); x.moveTo(...P(5.5, -1.1)); x.lineTo(...P(-6.6, -.9)); x.stroke(); } });
  const { b, g, sign } = S, hd = D / 2, hw = W / 2;
  // 창구: 긴 카운터, 창구마다 신분증 판독기와 화면. 뒤에 책상과 서류장
  b.box('#59654f', -.6, .5, -3.35, 10.8, 1.0, .62); b.soft('#e4e1d6', -.6, 1.04, -3.35, 10.96, .07, .84, .03); b.box('#3e4838', -.6, .06, -3.03, 10.7, .12, .04); for (let i = 0; i <= 12; i++) b.box('#4c5744', -6 + i * .9, .55, -3.035, .012, .8, .012);
  for (const [i, { x, z }] of HALL.desks.entries()) {
    b.soft('#2a3033', x + .05, 1.10, z + .22, .2, .06, .15, .015); g.box(i === 1 ? '#5fd08a' : '#4f9ed0', x + .05, 1.133, z + .22, .13, .004, .09); // 신분증을 대는 판독기
    b.soft(DARK, x - .5, 1.33, z - .05, .5, .32, .03, .01); b.box(DARK, x - .5, 1.12, z - .05, .05, .14, .05); b.box(DARK, x - .5, 1.08, z - .05, .22, .015, .16); g.box('#87a7ba', x - .5, 1.33, z - .068, .46, .28, .004);
    b.soft('#2f3538', x - .5, 1.085, z - .3, .4, .018, .13, .006); b.box(WHITE, x + .42, 1.085, z - .12, .22, .02, .3); b.tube('#3b5f86', [x + .7, 1.075, z - .1], [x + .7, 1.17, z - .1], .035, 12); for (const u of [-.01, .012]) b.tube(u > 0 ? '#22252a' : '#b5402d', [x + .7 + u, 1.12, z - .1], [x + .7 + u * 2.4, 1.24, z - .1 + u], .005, 5);
    b.tube(STEEL, [x - .9, 1.07, z + .3], [x - .9, 1.35, z + .3], .012); sign(x - .9, 1.45, z + .3, .3, .2, 0, 96, (q, w, h) => { q.fillStyle = '#e3b94a'; q.fillRect(0, 0, w, h); q.fillStyle = '#25301f'; text(q, String(i + 1), h * .8, w / 2, h * .55); });
  }
  sign(-.6, 2.62, -3.0, 5.2, .52, 0, 900, plate('신분 확인', 'ID Check')); b.box('#3d4a3b', -.6, 2.62, -3.05, 5.26, .58, .06); for (const u of [-2.4, 2.4]) b.tube(STEEL, [-.6 + u, 2.9, -3.05], [-.6 + u, H, -3.05], .012);
  for (const x of [-6, 4.8]) { b.box(WALL, x, 1.1, -4.6, .1, 2.2, 3.1); b.box('#8d978a', x, 2.22, -4.6, .12, .05, 3.14); }
  for (let i = 0; i < 6; i++) { const x = -5.2 + i * 1.1; b.box('#8f9a91', x, .95, -hd + .24, 1.04, 1.9, .46); for (const y of [.5, 1.35]) for (const s of [-1, 1]) { b.box('#a4aea5', x + s * .255, y, -hd + .475, .49, .8, .012); b.box(DARK, x + s * .05, y, -hd + .487, .015, .12, .015); } }
  for (const x of [1.9, 2.5, 3.1, 3.7]) { b.box(OAK, x, .7, -hd + .3, .56, 1.4, .5); for (let k = 0; k < 4; k++) b.box(['#3d5a78', '#6a7f58', '#9b7a44', '#7c3f3a'][(k + x * 10 | 0) % 4], x - .18 + k * .12, 1.56, -hd + .3, .07, .3, .24); }
  // 위쪽 큰 화면: 오늘의 과목
  b.soft(DARK, -3, 2.5, -hd + .06, 3.3, 1.0, .08, .02); sign(-3, 2.5, -hd + .108, 3.18, .9, 0, 760, (x, w, h) => { x.fillStyle = '#10212b'; x.fillRect(0, 0, w, h); x.fillStyle = '#e3b94a'; text(x, '오늘의 훈련', h * .2, w / 2, h * .15); x.textAlign = 'left'; ['1  영상모의사격', '2  실내사격', '3  시가지 전술훈련', '4  드론 조종과 대공사격', '5  심폐소생술'].forEach((s, i) => { x.fillStyle = i % 2 ? '#1c3644' : '#18303d'; x.fillRect(w * .03, h * (.27 + i * .142), w * .94, h * .126); x.fillStyle = '#eef4f6'; text(x, s, h * .092, w * .06, h * (.336 + i * .142)); x.textAlign = 'right'; x.fillStyle = '#93c5a5'; text(x, '자율 선택', h * .076, w * .94, h * (.336 + i * .142), 999, 500); x.textAlign = 'left'; }); x.textAlign = 'center'; });
  // 스마트워치 수령대: 충전대에 줄지어 놓인 시계
  { const { x, z } = HALL.watch; b.box('#59654f', x, .46, z, .7, .92, 2.9); b.soft('#e4e1d6', x, .95, z, .84, .06, 3.04, .025);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const u = z - 1.2 + i * .3, v = x + .06 + r * .2; if (r === 0 && (i === 4 || i === 5)) continue; b.box('#d9dbd5', v, 1.0, u, .15, .045, .2, { rz: .3 }); b.soft('#1d2124', v - .01, 1.05, u, .042, .014, .042, .006, { rz: .3 }); b.box('#2b3034', v - .01, 1.036, u, .026, .01, .15, { rz: .3 }); g.box(i % 3 ? '#2d6d8f' : '#4fae74', v - .013, 1.0585, u, .03, .003, .03, { rz: .3 }); }
    b.soft(DARK, x + .3, 1.2, z + 1.28, .03, .26, .36, .01); g.box('#87a7ba', x + .283, 1.2, z + 1.28, .004, .22, .32);
    sign(x, 2.62, z, 2.6, .46, -PI / 2, 560, plate('스마트워치 수령', 'Smartwatch Pick-up', '#31516b')); b.box('#31516b', x + .04, 2.62, z, .06, .52, 2.66); for (const u of [-1.1, 1.1]) b.tube(STEEL, [x + .04, 2.88, z + u], [x + .04, H, z + u], .012); }
  // 무인 단말기 셋
  for (const k of HALL.kiosks) { b.soft('#dfe2dd', k.x, .55, k.z, .28, 1.1, .5, .04); b.box('#8d978a', k.x, .03, k.z, .4, .06, .56); b.soft('#2a3033', k.x - .02, 1.42, k.z, .07, .78, .52, .025, { rz: .16 }); b.soft('#2a3033', k.x + .16, 1.02, k.z + .12, .12, .03, .14, .01); g.box('#5fd08a', k.x + .16, 1.037, k.z + .12, .07, .003, .08);
    sign(k.x + .0185, 1.424, k.z, .46, .7, PI / 2, 200, (x, w, h) => { x.fillStyle = '#f2f5f3'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d4a3b'; x.fillRect(0, 0, w, h * .14); x.fillStyle = '#fff'; text(x, '훈련 안내', h * .07, w / 2, h * .075); ['#5b8bb0', '#b06a4a', '#6b8f5a', '#b5493f'].forEach((c, i) => { const px = w * (.07 + (i % 2) * .46), py = h * (.24 + (i / 2 | 0) * .25); x.fillStyle = c; x.fillRect(px, py, w * .4, h * .21); x.fillStyle = '#fff'; text(x, ['영상사격', '실내사격', '시가지', '심폐소생'][i], h * .048, px + w * .2, py + h * .11); }); x.fillStyle = '#25301f'; text(x, '시계를 대세요', h * .062, w / 2, h * .86); }); }
  sign(-hw + .07, 2.45, -.9, 2.6, .46, PI / 2, 560, plate('훈련 과목 확인', 'Training Kiosks', '#4b6a42'));
  // 대기 의자, 보관함, 정수기, 게시판, 소화기, 충격기 함
  bench(b, 3.3, 1.2, -1); bench(b, 3.3, 2.7, -1);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const z = 2.4 + i * .4; b.box('#6e7b68', hw - .02 - .5, .32 + j * .47, z, .94, .45, .38); b.box(j % 2 ? '#8b9884' : '#7f8c78', hw - 1.0, .32 + j * .47, z, .02, .42, .36); b.box(DARK, hw - 1.014, .32 + j * .47, z + .12, .015, .06, .02); g.box(i * 3 % 5 === j ? '#d06a4a' : '#5fd08a', hw - 1.013, .42 + j * .47, z + .12, .006, .015, .03); }
  sign(hw - .004, 2.4, 3.8, 1.8, .36, -PI / 2, 420, plate('개인 물품 보관함', 'Lockers'));
  b.soft('#eceee9', -8.2, .6, 3.7, .36, 1.2, .36, .03); b.box(DARK, -8.02, .92, 3.7, .01, .22, .22); b.tube('#a9cfe0', [-8.2, 1.2, 3.7], [-8.2, 1.56, 3.7], .13, 14); g.box('#c0483a', -8.014, 1.08, 3.65, .006, .02, .03); g.box('#4a86c0', -8.014, 1.08, 3.75, .006, .02, .03);
  b.soft('#6b5a42', -8.44, 1.7, 1.95, .05, 1.1, 1.5, .02); sign(-hw + .09, 1.7, 1.95, 1.4, 1.0, PI / 2, 420, (x, w, h) => { x.fillStyle = '#f5f3ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d4a3b'; text(x, '접수 순서', h * .12, w / 2, h * .12); x.textAlign = 'left'; ['① 신분증을 판독기에 댑니다', '② 스마트워치를 받아 찹니다', '③ 단말기에 시계를 대고', '    과목을 확인합니다', '④ 원하는 순서로 훈련합니다'].forEach((s, i) => { x.fillStyle = '#25301f'; text(x, s, h * .085, w * .08, h * (.29 + i * .14), w * .86, 600); }); x.textAlign = 'center'; });
  b.soft('#4a5045', -2.7, .38, 5.95, .5, .76, .34, .03); b.soft('#394036', -2.7, .78, 5.95, .52, .05, .36, .02); extinguisher(b, 1.45, 5.95); aedBox(b, g, sign, hw - .08, 1.35, 1.35, -PI / 2);
  for (const x of [-5.6, 4.2]) S.pane(x, hd + .02, 2.6); if (title) sign(0, 2.72, hd - .006, 3.6, .5, PI, 640, (x, w, h) => { x.fillStyle = '#2f3a2d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; text(x, title, h * .5, w / 2, h * .53, w * .92); });
  for (const [x, z] of [[-4.2, -.2], [4.2, -.2]]) { b.soft('#e6e8e3', x, H - .02, z, .9, .05, .9, .02); b.box('#c3c8c2', x, H - .05, z, .5, .01, .5); } // 천장 냉난방기
  S.finish(); return room(S, HALL);
}
export const room = (S, R, more = {}) => ({ group: S.group, W: R.W, D: R.D, H: R.H, solid: R.solid.map(q => q.slice()), door: R.door, triangles: S.tris, dispose() { S.group.removeFromParent(); for (const o of S.own) o.dispose(); }, ...more });

// ---- 심폐소생술 실습실 ----
export const CPR = { W: 13.4, D: 11, H: 3.1, door: [4.9, 4.8], lead: [-4.9, -3.3, .75], aed: { x: 5.4, z: -4.3 } };
/** 실습 자리 여덟: x, z는 무릎 꿇는 사람. 마네킹은 앞(-z)에 눕고 머리는 서쪽 */
CPR.places = [-.35, 2.35].flatMap(z => [-4.5, -1.5, 1.5, 4.5].map(x => ({ x, z })));
CPR.mine = 2; CPR.reach = .43; CPR.chest = .235;                // 내 자리, 무릎에서 가슴 한가운데까지, 누르지 않은 가슴 높이(m)
CPR.solid = [...CPR.places.map(p => [p.x - .62, p.z - .68, p.x + .6, p.z - .2]), [CPR.aed.x - .4, CPR.aed.z - .3, CPR.aed.x + .4, CPR.aed.z + .3], [-6.7, 3.0, -6.0, 5.2], [-4.0, 4.7, -.2, 5.3]];

function doll(b, x, z) { // 상반신만 있는 실습 마네킹: 눌리는 가슴판은 따로 그린다
  const SKIN = '#d6a98b', T = '#5d7f94';
  b.soft(T, x + .03, .085, z, .62, .17, .40, .07); b.soft(T, x - .2, .1, z, .16, .18, .48, .07); b.soft(T, x + .36, .08, z, .16, .15, .36, .06);     // 등과 어깨, 배
  for (const s of [-1, 1]) b.soft(T, x + .02, .135, z + s * .165, .5, .13, .08, .035);
  b.tube(SKIN, [x - .27, .12, z], [x - .38, .13, z], .055, 12);
  b.soft(SKIN, x - .47, .125, z, .235, .19, .165, .078); b.soft(SKIN, x - .415, .14, z, .12, .15, .12, .05); b.soft('#4a3a31', x - .54, .115, z, .12, .17, .172, .058);
  b.soft(SKIN, x - .455, .228, z, .05, .035, .026, .012); b.soft('#b06f62', x - .405, .213, z, .016, .012, .05, .005); for (const s of [-1, 1]) { b.box('#4a3a31', x - .492, .215, z + s * .033, .006, .008, .032); b.soft(SKIN, x - .465, .12, z + s * .084, .05, .035, .018, .008); }
}
export function buildCpr(THREE, { D: doc = document } = {}) {
  const { W, D, H } = CPR, lamps = []; for (const x of [-4.6, 0, 4.6]) for (const z of [-3.4, -.6, 2.2, 4.4]) lamps.push([x, z]);
  const S = shell(THREE, doc, { W, D, H, name: 'reserve-cpr', door: CPR.door[0], lamps, floor: (x, w, h, s) => { speckle(x, w, h, '#b6a582', ['#a99874', '#c2b190', '#ae9d79'], 5000); x.strokeStyle = '#9a8a69'; x.lineWidth = 1; for (let v = 0; v < D; v += .15) { x.beginPath(); x.moveTo(0, v * s); x.lineTo(w, v * s); x.stroke(); } for (let v = 0, i = 0; v < D; v += .15, i++) for (let u = (i * .37) % 1.2; u < W; u += 1.2) { x.beginPath(); x.moveTo(u * s, v * s); x.lineTo(u * s, (v + .15) * s); x.stroke(); } } });
  const { b, g, sign } = S, hd = D / 2, hw = W / 2;
  // 매트와 마네킹
  CPR.places.forEach((p, i) => { const z = p.z - CPR.reach; b.soft(i === CPR.mine ? '#3f6f5b' : '#44607a', p.x - .05, .012, p.z - .16, 1.9, .03, 1.45, .012); doll(b, p.x, z);
    b.soft('#e6e8e3', p.x + .72, .06, z - .1, .2, .09, .16, .02); g.box('#5fd08a', p.x + .72, .107, z - .1, .05, .004, .03); b.tube('#2b3034', [p.x + .42, .05, z], [p.x + .64, .045, z - .08], .007, 5);
  });
  // 앞 화면: 자리마다 깊이, 속도, 횟수
  b.soft(DARK, 0, 1.86, -hd + .07, 6.3, 1.98, .1, .03); b.box('#4a5247', 0, .82, -hd + .1, 6.3, .06, .16);
  const c = doc.createElement('canvas'); c.width = 1280; c.height = 384; const tv = S.tex(c), q = new THREE.PlaneGeometry(6.12, 1.836), sm = S.put(q, new THREE.MeshBasicMaterial({ map: tv, toneMapped: false }), 'reserve-cpr-screen'); sm.position.set(0, 1.86, -hd + .125);
  // 교육용 충격기 수레, 선반, 긴 의자, 벽보
  { const { x, z } = CPR.aed; for (const y of [.12, .5, .84]) b.soft('#dfe2dd', x, y, z, .7, .03, .46, .012); for (const u of [-.32, .32]) for (const v of [-.2, .2]) { b.tube(STEEL, [x + u, .06, z + v], [x + u, .96, z + v], .012); b.tube(DARK, [x + u - .012, .035, z + v], [x + u + .012, .035, z + v], .035, 10); } b.soft('#e6e8e3', x - .15, .56, z, .3, .09, .24, .02); b.soft('#b5493f', x + .17, .6, z, .26, .17, .3, .03); b.box(WHITE, x + .17, .6, z + .152, .1, .03, .004); b.box(WHITE, x + .17, .6, z + .152, .03, .1, .004); }
  b.box(OAK, -6.36, .05, 4.1, .6, .06, 2.2); for (const y of [.55, 1.05, 1.55]) b.box(OAK, -6.36, y, 4.1, .6, .035, 2.2); for (const z of [3.0, 4.1, 5.2]) b.box('#a98a5f', -6.36, .8, z, .6, 1.56, .035); for (let i = 0; i < 6; i++) b.soft(['#44607a', '#3f6f5b'][i % 2], -6.36, .22 + (i / 2 | 0) * .5, 3.55 + (i % 2) * 1.1, .5, .26, .84, .06); b.soft('#e6e8e3', -6.36, 1.68, 3.5, .4, .2, .5, .03);
  bench(b, -2.9, 5.05, -1); bench(b, -1.0 + .3, 5.05, -1, 2); extinguisher(b, 3.4, 5.2); aedBox(b, g, sign, hw - .08, 1.4, -2.2, -PI / 2);
  const poster = (cx, cz, ry, title, rows, bg) => sign(cx, 1.75, cz, 1.05, 1.4, ry, 330, (x, w, h) => { x.fillStyle = '#f7f6f0'; x.fillRect(0, 0, w, h); x.fillStyle = bg; x.fillRect(0, 0, w, h * .15); x.fillStyle = '#fff'; text(x, title, h * .07, w / 2, h * .08, w * .92); rows.forEach(([a, s], i) => { const y = h * (.255 + i * .165); x.fillStyle = bg; x.beginPath(); x.arc(w * .13, y, h * .045, 0, 2 * PI); x.fill(); x.fillStyle = '#fff'; text(x, String(i + 1), h * .055, w * .13, y + 1); x.textAlign = 'left'; x.fillStyle = '#25301f'; text(x, a, h * .052, w * .25, y - h * .024, w * .7); x.fillStyle = '#5c665a'; text(x, s, h * .036, w * .25, y + h * .034, w * .7, 500); x.textAlign = 'center'; }); });
  poster(-hw + .012, -1.4, PI / 2, '심폐소생술', [['반응 확인', '어깨를 두드리며 묻기'], ['119 신고', '자동심장충격기도 요청'], ['호흡 확인', '10초 이내로 보기'], ['가슴압박', '약 5 cm, 분당 100~120회'], ['반복', '구급대가 올 때까지']], '#a83a32');
  poster(-hw + .012, .4, PI / 2, '자동심장충격기', [['전원 켜기', '안내 음성을 따르기'], ['패드 붙이기', '빗장뼈 아래, 겨드랑이 아래'], ['분석 중 물러나기', '아무도 닿지 않기'], ['충격 버튼', '모두 떨어졌는지 보기'], ['바로 가슴압박', '멈추지 않고 다시']], '#1f7a45');
  sign(CPR.door[0], 2.62, hd - .006, 2.2, .4, PI, 400, plate('나가는 곳', 'Exit', '#1f7a45')); sign(0, 2.98, -hd + .012, 3, .2, 0, 520, (x, w, h) => { x.fillStyle = WALL; x.fillRect(0, 0, w, h); x.fillStyle = '#3d4a3b'; text(x, '심폐소생술 실습실', h * .8, w / 2, h * .55); });
  for (const x of [-4.6, 1.2]) S.pane(x, hd + .02, 2.2); S.finish();
  // 눌리는 가슴판: 자리마다 하나, 한 번에 그린다
  const k = kit(THREE); k.soft('#668aa0', 0, .175, 0, .40, .10, .30, .045); k.soft('#5d7f94', -.02, .215, 0, .30, .035, .22, .016); const geo = k.done(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), chest = new THREE.InstancedMesh(geo, mat, CPR.places.length); chest.name = 'reserve-cpr-chest'; chest.receiveShadow = true; chest.frustumCulled = false; S.own.push(geo, mat, chest); S.group.add(chest);
  const m = new THREE.Matrix4(), set = (i, down) => { const p = CPR.places[i]; m.makeTranslation(p.x, -down * .01, p.z - CPR.reach); chest.setMatrixAt(i, m); chest.instanceMatrix.needsUpdate = true; }; CPR.places.forEach((_, i) => set(i, 0));
  // 내 자리의 충격기와 패드: 조교가 가져온 뒤에만 보인다
  const p = CPR.places[CPR.mine], z = p.z - CPR.reach, u = kit(THREE), v = kit(THREE); u.soft('#e8b23a', p.x - .1, .075, z - .52, .30, .1, .24, .03); u.soft('#2a3033', p.x - .15, .128, z - .52, .13, .012, .12, .005); u.soft('#d9542f', p.x - .02, .13, z - .5, .05, .016, .05, .007); u.soft('#3f8c5a', p.x - .02, .13, z - .57, .035, .014, .035, .006);
  for (const [a, y, c, r] of [[p.x - .115, .238, z + .075, .1], [p.x + .10, .208, z - .165, -.35]]) { v.soft('#f4f5f1', a, y, c, .11, .008, .085, .003, { rx: r }); v.soft('#4a86c0', a, y + .005, c, .05, .004, .04, .001, { rx: r }); v.tube('#c8ccc8', [a, y + .004, c], [p.x - .08, .11, z - .40], .004, 5); }
  const am = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), unit = S.put(u.done(), am, 'reserve-cpr-aed'), pads = S.put(v.done(), am, 'reserve-cpr-pads'); unit.visible = pads.visible = false;
  return room(S, CPR, { press: set, unit, pads, canvas: c, refresh() { tv.needsUpdate = true; } });
}

// ---- 앞 화면: 자리 여덟 칸 ----
/** cells: 자리마다 { depth, peak, bpm, n }. turn: 플레이어가 누르는 중인 회차(1, 2), 아니면 0 */
export function drawScreen(c, cells, turn) {
  const head = turn ? `가슴압박 ${turn}회차: 약 5 cm, 분당 100~120회` : '심폐소생술 실습';
  const x = c.getContext('2d'), W = c.width, H = c.height, w = W / 4, h = (H - 44) / 2; x.fillStyle = '#0e1c25'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#e8eef0'; x.font = `700 25px ${F}`; x.fillText(head, W / 2, 24);
  cells.forEach((q, i) => {
    const a = i % 4 * w + 5, b = 44 + (i / 4 | 0) * h + 4, cw = w - 10, ch = h - 9, me = i === CPR.mine; x.fillStyle = me ? '#1f4a3a' : '#182d39'; x.fillRect(a, b, cw, ch); if (me) { x.strokeStyle = '#7be3a5'; x.lineWidth = 3; x.strokeRect(a + 1.5, b + 1.5, cw - 3, ch - 3); }
    x.fillStyle = me ? '#7be3a5' : '#8fa8b3'; x.font = `700 21px ${F}`; x.textAlign = 'left'; x.fillText(`${i + 1}번${me ? ' 나' : ''}`, a + 14, b + 21);
    const by = b + 40, bh = ch - 54; x.fillStyle = '#0b161d'; x.fillRect(a + 14, by, 24, bh); x.fillStyle = '#2f8a55'; x.fillRect(a + 14, by + bh * DEPTH[0] / 7.5, 24, bh * (DEPTH[1] - DEPTH[0]) / 7.5); const d = min(1, q.depth / 7.5); x.fillStyle = '#e8eef0'; x.fillRect(a + 14, by + bh * d - 3, 24, 5);
    const ok = q.bpm >= RATE[0] - 3 && q.bpm <= RATE[1] + 3; [['깊이', q.peak ? q.peak.toFixed(1) : '-', q.peak >= DEPTH[0] - .25 && q.peak <= DEPTH[1] + .25], ['속도', q.bpm || '-', ok], ['횟수', q.n, true]].forEach(([k, v, fine], j) => { const y = b + 50 + j * 36; x.fillStyle = '#8fa8b3'; x.font = `500 19px ${F}`; x.textAlign = 'left'; x.fillText(k, a + 56, y); x.textAlign = 'right'; x.fillStyle = v === '-' ? '#8fa8b3' : fine ? '#7be3a5' : '#ffb35c'; x.font = `700 28px ${F}`; x.fillText(String(v), a + cw - 16, y); });
  });
}

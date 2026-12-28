// The indoor range of the reserve training centre: twenty lanes side by side, a counter with a frame for the rifle, clear panels between the
// people, a small monitor at each place and paper targets that run forward on a rail. From published reports; sizes, colours and the rest are estimates (추정).
import { kit } from '../../life/er-build.js';
import { shell, text, plate, speckle, bench, extinguisher, room } from './hall-build.js';
import { LANES, DIST, RINGS, PAPER } from './shoot-core.js';

const { PI, floor } = Math, F = '"Pretendard Variable",Pretendard,sans-serif', DARK = '#262c2f', STEEL = '#aeb6b6';
export const RANGE = { W: 30, D: 36, H: 3.2, pitch: 1.35, line: 9.3, stand: 9.98, eye: 1.5, mine: 10, door: [0, 17.1] };
export const laneX = i => (i - (LANES - 1) / 2) * RANGE.pitch;
RANGE.far = RANGE.line - .3 - DIST; RANGE.close = RANGE.line - 1.05;
RANGE.solid = [[-15, RANGE.line - .4, 15, RANGE.line + .32], ...Array.from({ length: LANES + 1 }, (_, i) => { const x = laneX(i - .5); return [x - .03, RANGE.line, x + .03, RANGE.line + 1.05]; }), [-14.6, 15.9, -9.6, 17.6], [6, 16.3, 11.4, 17.2]];

/** The paper, with whatever holes it has. size: pixels of the square */
export function paintPaper(x, size, shots = [], mark = -1) {
  const m = size / 2, k = size / PAPER; x.fillStyle = '#efeadb'; x.fillRect(0, 0, size, size); x.strokeStyle = '#c9c3b0'; x.lineWidth = 1; for (let u = -.22; u <= .221; u += .02) { x.beginPath(); x.moveTo(m + u * k, 0); x.lineTo(m + u * k, size); x.moveTo(0, m + u * k); x.lineTo(size, m + u * k); x.stroke(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  [...RINGS].reverse().forEach((r, i) => { x.beginPath(); x.arc(m, m, r * k, 0, 7); x.fillStyle = i < 2 ? '#e3dcc6' : '#23282a'; x.fill(); x.strokeStyle = i < 2 ? '#5b6062' : '#9aa2a4'; x.lineWidth = size / 340; x.stroke(); });
  shots.forEach((s, i) => { x.beginPath(); x.arc(m + s.x * k, m - s.y * k, size * .0095, 0, 7); x.fillStyle = i === mark ? '#ff5a3c' : '#fbf6e6'; x.fill(); x.lineWidth = size / 300; x.strokeStyle = i === mark ? '#7c1d10' : '#6d6a60'; x.stroke(); });
}
export function buildRange(THREE, { D: doc = document } = {}) {
  const { W, D, H, line } = RANGE, lamps = []; for (let x = -13.2; x < 14; x += 3.3) for (const z of [15.6, 12.6, 9.8, 4, -4, -12, -15.4]) lamps.push([x, z]);
  const S = shell(THREE, doc, { W, D, H, name: 'reserve-range', door: 0, lamps, floor: (x, w, h, s) => { speckle(x, w, h, '#8e918c', ['#7f827d', '#9c9f99', '#868983'], 9000); const Z = z => (z + D / 2) * s; x.fillStyle = '#6d756e'; x.fillRect(0, 0, w, Z(-14.8)); x.fillStyle = '#d2a637'; x.fillRect(0, Z(line + 1.5), w, .08 * s); x.fillStyle = '#767a75'; for (let i = 0; i <= LANES; i++) x.fillRect((laneX(i - .5) + W / 2) * s - 1, Z(-14.8), 2, Z(line) - Z(-14.8)); } });
  const { b, g, sign, hw, hd } = S;
  // sound panels along both sides and across the ceiling, the dark rubber of the backstop
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) b.box(i % 2 ? '#5f6963' : '#6b756e', s * (hw - .05), 1.75, -16.6 + i * 1.5, .1, 2.5, 1.44);
  for (let i = 0; i < 6; i++) b.box('#6d766f', 0, H - .2, 6.6 - i * 3.9, W, .4, .12);
  for (let i = 0; i < 15; i++) b.box(i % 2 ? '#4b534e' : '#545d57', -14 + i * 2, 1.5, -hd + .1, 1.96, 3, .16); b.box('#3a403a', 0, .22, -hd + .75, W, .44, 1.2);
  // the counter and what stands at each lane
  b.box('#59654f', 0, .5, line, W, 1, .5); b.soft('#dcd9cd', 0, 1.02, line, W, .06, .66, .02); b.box('#3e4838', 0, .06, line + .26, W, .12, .03);
  const pane = kit(THREE);
  for (let i = 0; i <= LANES; i++) { const x = laneX(i - .5); b.box(STEEL, x, 1.1, line + 1.02, .05, 2.2, .05); b.box(STEEL, x, 1.1, line - .36, .05, 2.2, .05); b.box(STEEL, x, 2.2, line + .33, .05, .05, 1.42); b.box(STEEL, x, .9, line + .33, .04, .05, 1.42); pane.box('#dbeaf0', x, 1.55, line + .33, .012, 1.24, 1.34); }
  for (let i = 0; i < LANES; i++) {
    const x = laneX(i); b.box(DARK, x, 1.07, line - .06, .16, .04, .34); for (const s of [-1, 1]) b.box(DARK, x + s * .05, 1.2, line - .16, .018, .26, .05); b.box('#d8a21c', x, 1.1, line + .08, .07, .04, .04);          // the frame that keeps the muzzle down the lane
    b.tube(DARK, [x + .43, 1.05, line - .2], [x + .43, 1.2, line - .2], .014); b.soft(DARK, x + .43, 1.31, line - .2, .27, .27, .03, .008, { ry: -.35 });
    b.tube(STEEL, [x, H - .42, line - .7], [x, H - .42, RANGE.far - .3], .012, 5); sign(x, 2.42, line - .37, .42, .3, 0, 84, (c, w, h) => { c.fillStyle = '#e3b94a'; c.fillRect(0, 0, w, h); c.fillStyle = '#25301f'; text(c, String(i + 1), h * .8, w / 2, h * .54); });
  }
  b.box('#3d4a3b', 0, 2.42, line - .4, W, .34, .03); bench(b, 8.7, 16.75, -1, 8); extinguisher(b, 3, 17.6); extinguisher(b, -3, 17.6);
  // desk of the control place, with its red and green lamps
  b.box('#59654f', -12.1, .5, 16.4, 4.6, 1, .7); b.soft('#e4e1d6', -12.1, 1.03, 16.4, 4.8, .06, .86, .02); for (const x of [-13.4, -12.1, -10.8]) { b.soft(DARK, x, 1.32, 16.3, .56, .36, .03, .01); b.box(DARK, x, 1.1, 16.3, .05, .1, .05); g.box('#87a7ba', x, 1.32, 16.32, .52, .32, .004); }
  sign(0, 2.78, -hd + .2, 6, .6, 0, 700, plate('안전하게, 통제에 따라', 'Safety first', '#39403c')); sign(-hw + .012, 1.75, 13.4, 1.5, 1.7, PI / 2, 420, (x, w, h) => { x.fillStyle = '#f7f6f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#a83a32'; x.fillRect(0, 0, w, h * .15); x.fillStyle = '#fff'; text(x, '사격장 안전 수칙', h * .075, w / 2, h * .08, w * .9); x.fillStyle = '#25301f'; x.textAlign = 'left'; ['통제관 구령에만 움직인다', '귀마개와 헬멧을 쓴다', '총구는 늘 표적 쪽', '총은 고정틀에 잠근다', '이상하면 손을 든다'].forEach((s, i) => text(x, `${i + 1}. ${s}`, h * .06, w * .06, h * (.26 + i * .145), w * .88, 600)); });
  sign(0, 2.66, hd - .006, 2.2, .4, PI, 400, plate('나가는 곳', 'Exit', '#1f7a45')); S.finish();
  const pm = S.put(pane.done(), new THREE.MeshStandardMaterial({ color: '#dfeef4', roughness: .08, transparent: true, opacity: .16, depthWrite: false }), 'reserve-range-panes'); pm.renderOrder = 3;
  // paper: nineteen alike, and the player's own with its holes; the same picture on the monitors
  const sheet = (px, w, h = px) => { const c = doc.createElement('canvas'); c.width = w || px; c.height = h; return { c, x: c.getContext('2d'), t: S.tex(c) }; };
  const plain = sheet(256), own = sheet(512), tv = sheet(256); for (const [q, n] of [[plain, 256], [own, 512]]) paintPaper(q.x, n);
  const lit = t => new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: '#d8d8d8', side: THREE.DoubleSide }), geo = () => new THREE.PlaneGeometry(PAPER, PAPER), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const many = (gm, mat, n, name) => { const o = new THREE.InstancedMesh(gm, mat, n); o.name = name; o.frustumCulled = false; S.own.push(gm, mat, o); S.group.add(o); return o; };
  const papers = many(geo(), lit(plain.t), LANES, 'reserve-range-papers'), mine = S.put(geo(), lit(own.t), 'reserve-range-mine'), tvs = many(new THREE.PlaneGeometry(.245, .245), lit(plain.t), LANES, 'reserve-range-monitors'), my = S.put(new THREE.PlaneGeometry(.245, .245), lit(tv.t), 'reserve-range-monitor');
  const hang = k => { const h = kit(THREE); h.box('#555c58', 0, .25, 0, PAPER + .04, .025, .03); h.tube(STEEL, [0, .26, 0], [0, H - .42 - RANGE.eye, 0], .008, 5); return many(h.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), k, 'reserve-range-hangers'); }, hangers = hang(LANES);
  const at = (i, z) => { v.set(laneX(i), RANGE.eye, z); if (i === RANGE.mine) { mine.position.copy(v); m.makeScale(0, 0, 0); } else m.makeTranslation(v.x, v.y, v.z); papers.setMatrixAt(i, m); papers.instanceMatrix.needsUpdate = true; hangers.setMatrixAt(i, m.makeTranslation(v.x, v.y, v.z)); hangers.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < LANES; i++) { at(i, RANGE.far); v.set(laneX(i) + .43 - Math.sin(.35) * .018, 1.31, line - .2 + .018); q.setFromEuler(e.set(0, -.35, 0)); if (i === RANGE.mine) { my.position.copy(v); my.quaternion.copy(q); m.makeScale(0, 0, 0); } else m.compose(v, q, one); tvs.setMatrixAt(i, m); }
  function paint(shots, words = '') { paintPaper(own.x, 512, shots); own.t.needsUpdate = true; const x = tv.x; x.save(); paintPaper(x, 256, shots, shots.length - 1); x.fillStyle = '#10212b'; x.fillRect(0, 226, 256, 30); x.fillStyle = '#e8eef0'; x.font = `700 19px ${F}`; x.fillText(words, 128, 242); x.restore(); tv.t.needsUpdate = true; }
  paint([], `${RANGE.mine + 1}번`);
  return room(S, RANGE, { target: at, paint });
}

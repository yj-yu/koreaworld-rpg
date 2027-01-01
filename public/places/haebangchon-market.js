// The three play rooms behind doors of Sinheung Market (신흥시장): an old arcade, a knitting workshop with its machine and a board game den. Each is a hall of its own.
//   The lane with its shops, roof and people stands in the city (public/markets/haebangchon.js); its doors call enter(..., 'arc' | 'knit' | 'den').
//   Facts: the market dates from the settlers of the 1950s and stood in the middle of the knitwear trade in the 1970s and 80s. Rooms, names, prices and people are invented.
import { openHall } from './hall.js';
import { shapes } from './shapes.js';
import { nightOf, marketSheets, M, MW, MH, uvOf, SCREEN } from './haebangchon-art.js';
import { arcade, knitting, tower, taps, ROWS } from './haebangchon-games.js';
import { speak, bubble } from '../street/encounters.js';
const { sin, cos, min, max, abs, hypot, atan2, PI, exp, random } = Math;
const uv = uvOf(MW, MH), OX = 8.4, OZ = 11.6, H1 = 2.7;
const ROOMS = { arc: { x0: -14.4, x1: -OX, z0: -.6, z1: 7.2, door: [2.2, 4.4] }, den: { x0: OX, x1: 14.4, z0: -7.2, z1: .6, door: [-4.4, -2.2] }, knit: { x0: -4.4, x1: 4.4, z0: -17.4, z1: -OZ, door: [-1.1, 1.1] } };

/** What each door leads to. in: where one comes in and goes out again */
const ROOM = {
  arc: { name: '콤콤오락실', in: { x: -OX - .75, z: 3.3, yaw: -PI / 2 }, light: ['#c98ad8', 7, 9, -11.4, 1.9, 3.2], hello: '오래된 오락기가 아직 돌아가요' },
  den: { name: '옷장 속 보드게임 방', in: { x: OX + .75, z: -3.3, yaw: PI / 2 }, light: ['#ffd9a4', 6, 10, 11.4, 1.9, -3.2], hello: '나무 막대 탑을 쌓는 친구가 있어요' },
  knit: { name: '편직 공장', in: { x: 0, z: -OZ - .75, yaw: PI }, light: ['#ffe9cc', 6, 10, 0, 1.9, -13.9], hello: '요코 편직기를 직접 밀어 볼 수 있어요' },
};

function build(T, id, K, st) {
  const dark = nightOf(K), S = shapes(T), sheets = marketSheets(T), mat = new T.MeshStandardMaterial({ vertexColors: true, map: sheets.map, emissiveMap: sheets.glow, emissive: '#ffffff', emissiveIntensity: .38 + dark * .8, roughness: .84, alphaTest: .5 }), obst = [], root = new T.Group();
  const face = (x, y, z, w, h, yaw, c, col) => S.face(x, y, z, w, h, yaw, uv(c), col), hold = (x, z, w, d) => obst.push([x - w / 2 - .27, x + w / 2 + .27, z - d / 2 - .27, z + d / 2 + .27]);
  const floor = (x0, x1, z0, z1, y, c, s, col = '#fff') => { const nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), a = (x1 - x0) / nx, b = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) S.quad([x0 + i * a, y, z0 + j * b + b], [x0 + i * a + a, y, z0 + j * b + b], [x0 + i * a + a, y, z0 + j * b], [x0 + i * a, y, z0 + j * b], col, uv(c)); };
  // a wall seen from the side yaw points to, from (x, z) over w metres, in cells of about two metres
  const wall = (cx, cz, w, y, h, yaw, c, col) => { const n = Math.max(1, Math.round(w / 2.2)), s = w / n; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * s; face(cx + cos(yaw) * o, y, cz - sin(yaw) * o, s, h, yaw, c, col); } };

  const stool = (x, z, h = .43, col = '#7d5a3a') => { S.tube(x, h - .05, z, .16, .165, .05, col, 12); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; S.bar([x + cos(a) * .15, 0, z + sin(a) * .15], [x + cos(a) * .1, h - .05, z + sin(a) * .1], .014, '#3d3a36', 5); } };
  // ---- rooms: shell, then what stands in them
  const shell = (r, open, wc, wcol, fc, fs, ceil) => { floor(r.x0, r.x1, r.z0, r.z1, .005, fc, fs); const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, w = r.x1 - r.x0, d = r.z1 - r.z0; if (open !== 'z') wall(cx, r.z1, w, 0, H1, PI, wc, wcol); wall(cx, r.z0, w, 0, H1, 0, wc, wcol); if (open !== '-x') wall(r.x0, cz, d, 0, H1, PI / 2, wc, wcol); if (open !== 'x') wall(r.x1, cz, d, 0, H1, -PI / 2, wc, wcol); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = r.x0 + w * i / 4, b = r.z0 + d * j / 4; S.quad([a, H1, b], [a + w / 4, H1, b], [a + w / 4, H1, b + d / 4], [a, H1, b + d / 4], ceil); } };
  // the wall to the lane with its glass door. yaw: into the room
  const glass = dark > .5 ? '#3a4660' : '#b9cddb', front = (x, z, w, yaw, o, col) => { // o: middle of the door along the wall
    const tx = cos(yaw), tz = -sin(yaw), at = (a, d) => [x + tx * a + sin(yaw) * d, z + tz * a + cos(yaw) * d], bit = (a, b) => { const [p, q] = at((a + b) / 2, 0); wall(p, q, b - a, 0, H1, yaw, M.room, col); }; bit(-w / 2, o - .62); bit(o + .62, w / 2);
    const [a, b] = at(o, 0); S.box(a, 2.14, b, 1.24, H1 - 2.14, .05, col, yaw).box(a, 2.06, b, 1.24, .08, .12, '#4b4038', yaw).box(a, .02, b, 1.06, 2.04, .03, glass, yaw).box(a, .02, b, 1.06, .3, .05, '#4b4038', yaw); for (const s of [-.57, .57]) { const [p, q] = at(o + s, 0); S.box(p, 0, q, .1, 2.1, .12, '#4b4038', yaw); } const [p, q] = at(o + .4, .05); S.box(p, .95, q, .03, .34, .04, '#c9b98f', yaw);
  };
  const R0 = ROOMS[id];
  if (id === 'arc') { shell(R0, 'x', M.room, '#6d6484', M.carpet, 1.2, '#2b2834'); front(-OX, 3.3, 7.8, -PI / 2, 0, '#6a6480'); } else if (id === 'den') { shell(R0, '-x', M.room, '#d9c4a0', M.wood, 1.3, '#a08a6c'); front(OX, -3.3, 7.8, PI / 2, 0, '#cdb892'); } else { shell(R0, 'z', M.room, '#e4dccb', M.wood, 1.3, '#cfc6b4'); front(0, -OZ, 8.8, PI, 0, '#d9d0be'); }
  // arcade cabinets. yaw: where the player stands
  const cabinet = (x, z, yaw, k, scr) => {
    const c = cos(yaw), s = sin(yaw), v = (a, h, d) => [x + c * a + s * d, h, z - s * a + c * d], L = [[-.4, 0], [.32, 0], [.32, .8], [.4, .9], [.12, .98], [-.02, 1.42], [-.4, 1.42]], w = .34, side = uv(M.cab[k]), dk = '#17171c';
    for (const q of [w, -w]) { for (let i = 1; i < 6; i++) { const t = [L[0], L[i], L[i + 1]].map(p => v(q, p[1], p[0])); if (q > 0) t.reverse(); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3)); const U = [L[0], L[i], L[i + 1]].map(p => [(p[0] + .4) / .8, p[1] / 1.72]); if (q > 0) U.reverse(); G.setAttribute('uv', new T.Float32BufferAttribute(U.flat(), 2)); G.computeVertexNormals(); S.geo(G, '#fff', null, side); G.dispose(); } }
    const strip = (i, col, cell) => S.quad(v(-w, L[i][1], L[i][0]), v(w, L[i][1], L[i][0]), v(w, L[i + 1][1], L[i + 1][0]), v(-w, L[i + 1][1], L[i + 1][0]), col, cell);
    strip(1, dk); strip(2, dk); strip(3, '#fff', uv(M.keys)); strip(4, dk); if (scr != null) { const P = (a, t) => { const h = 1.0 + t * .4, d = .12 - (h - .98) * .318 + .006; return v(a, h, d); }; S.quad(P(-.28, 0), P(.28, 0), P(.28, 1), P(-.28, 1), '#fff', uv(M.scr[scr])); }
    const m = v(0, 1.42, -.07); S.box(m[0], 1.42, m[2], .7, .3, .66, dk, yaw); const f = v(0, 1.45, .262); face(f[0], 1.45, f[2], .64, .24, yaw, M.scr[scr ?? 0], '#fff'); hold(x, z, .72, .72);
    const co = v(.1, .45, .325); S.box(co[0], .4, co[2], .2, .2, .012, '#8a8c8f', yaw);
  };
  if (id === 'arc') {
  const AZ = [.35, 1.35, 2.75, 4.0, 5.0, 6.0]; AZ.forEach((z, i) => cabinet(-13.95, z, PI / 2, i % 3, i === 2 ? null : [1, 2, 0, 3, 1, 2][i])); for (const [x, i] of [[-12.4, 3], [-11.3, 1], [-10.2, 2]]) cabinet(x, 6.75, PI, i % 3, i);
  cabinet(-12.1, -.15, 0, 1, 2); cabinet(-11.1, -.15, 0, 0, 1);
  for (let i = 0; i < 3; i++) stool(-12.45, [.35, 4.0, 5.0][i], .45, '#6b3038'); S.box(-9.35, 0, .1, .5, 1.5, .5, '#8a8c8f').face(-9.35, .5, .355, .42, .6, 0, uv(M.poster2)); hold(-9.35, .1, .5, .5);
  for (const [z, c] of [[.9, M.neon], [3.3, M.neon2], [5.7, M.neon]]) S.quad([-13.6, 2.66, z - .03], [-9.2, 2.66, z - .03], [-9.2, 2.66, z + .03], [-13.6, 2.66, z + .03], '#fff', uv(c)); S.quad([-14.36, 2.2, 7], [-14.36, 2.2, -.4], [-14.36, 2.25, -.4], [-14.36, 2.25, 7], '#fff', uv(M.neon2)); face(-14.37, 1.85, 3.4, .5, .72, PI / 2, M.poster);
  }
  // board game den
  if (id === 'den') for (const [x, z, yaw, w] of [[14.3, -3.3, -PI / 2, 6.4], [11.4, -7.1, 0, 5]]) { S.box(x, 0, z, yaw ? .3 : w, 2.2, yaw ? w : .3, '#5a4532'); const n = Math.round(w / 1.7); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * w / n; face(x + (yaw ? -.155 : o), .1, z + (yaw ? o : .155), w / n - .06, 2.05, yaw, M.boxes); } hold(x, z, yaw ? .3 : w, yaw ? w : .3); }
  const desk = (x, z, w, d, h = .72, col = '#8a6846') => { S.box(x, h - .04, z, w, .04, d, col); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(x + a * (w / 2 - .06), 0, z + b * (d / 2 - .06), .055, h - .04, .055, '#4a3826'); hold(x, z, w, d); };
  const chair = (x, z, yaw, col = '#6d5138') => { S.box(x, .42, z, .4, .035, .4, col, yaw).box(x - sin(yaw) * .19, .62, z - cos(yaw) * .19, .4, .26, .025, col, yaw); for (const a of [-.17, .17]) for (const b of [-.17, .17]) S.tube(x + cos(yaw) * a + sin(yaw) * b, 0, z - sin(yaw) * a + cos(yaw) * b, .014, .014, b < 0 ? .86 : .42, '#3c332a', 5); };
  if (id === 'den') {
  desk(10.6, -.55, 1.3, .8); chair(10.3, .15, PI); chair(10.9, .15, PI); chair(10.6, -1.3, 0); desk(12.3, -3.2, .8, .8); chair(12.3, -2.48, PI); chair(12.3, -3.92, 0); desk(10.3, -5.9, 1.2, .8); chair(10.0, -5.2, PI); chair(10.6, -5.2, PI);
  for (let i = 0; i < 9; i++) S.box(10.2 + (i % 3) * .28, .72, -.72 + (i / 3 | 0) * .16, .2, .008, .13, ['#b0493a', '#3d6d86', '#d0a03e', '#e0d8c4'][i % 4], i); for (let i = 0; i < 6; i++) S.tube(10.15 + i * .06, .72, -5.75 + (i % 3) * .07, .018, .018, .05, ['#b0493a', '#3d6d86', '#597d55'][i % 3], 8);
  for (const [x, z] of [[10.6, -.55], [12.3, -3.2], [10.3, -5.9]]) { S.tube(x, 1.72, z, .17, .06, .15, '#5a4a38', 14); S.bar([x, 1.87, z], [x, H1, z], .008, '#2b2926', 4); S.tube(x, 1.715, z, .15, .15, .006, '#fff', 14); const G = new T.SphereGeometry(.05, 8, 6); S.geo(G, '#fff', new T.Matrix4().makeTranslation(x, 1.74, z), uv(M.bulb)); G.dispose(); }
  }
  // knitting workshop
  const kz = -15.4;
  if (id === 'knit') {
  for (let i = 0; i < 4; i++) face(-3.3 + i * 2.2, .1, -17.36, 2.16, 1.9, 0, M.yarn); S.box(0, 2.0, -17.2, 8.7, .04, .4, '#6b5a48');
  S.box(0, .62, kz, 1.7, .07, .5, '#6d7276').box(0, .69, kz, 1.62, .1, .3, '#9aa0a0'); for (const s of [1, -1]) { S.box(s * .78, 0, kz, .07, .62, .46, '#5b6165').box(s * .78, 0, kz, .1, .05, .6, '#5b6165'); const q = s > 0 ? [[.8, .79, kz + .17], [-.8, .79, kz + .17], [-.8, .88, kz + .02], [.8, .88, kz + .02]] : [[-.8, .79, kz - .17], [.8, .79, kz - .17], [.8, .88, kz - .02], [-.8, .88, kz - .02]]; S.quad(...(s > 0 ? [q[1], q[0], q[3], q[2]] : [q[1], q[0], q[3], q[2]]), '#b9bdbb'); } for (let i = 0; i < 60; i++) S.box(-.77 + i * .026, .845, kz + .055, .005, .012, .13, '#7d8380'); // needles
  for (const s of [1, -1]) S.box(s * .69, .885, kz + .02, .13, .012, .2, '#4f9a5e'); S.bar([-.7, .88, kz - .22], [-.7, 1.62, kz - .3], .012, '#5b6165', 5); S.bar([.7, .88, kz - .22], [.7, 1.62, kz - .3], .012, '#5b6165', 5); S.bar([-.7, 1.62, kz - .3], [.7, 1.62, kz - .3], .012, '#5b6165', 5); [['#a8433a', -.35], ['#e3d9c2', 0], ['#3f5f56', .35]].forEach(([c, x]) => S.tube(x, .7, kz - .42, .085, .035, .2, c, 12)); S.box(0, .66, kz - .42, 1.1, .035, .24, '#6d7276'); hold(0, kz - .1, 1.75, .85);
  desk(-3.2, -14.2, 1.1, 1.6, .74, '#a08a6a'); S.box(-3.2, .74, -14.5, .2, .06, .46, '#cdd0c8').box(-3.2, .8, -14.68, .13, .24, .12, '#cdd0c8').box(-3.2, .98, -14.5, .13, .09, .46, '#cdd0c8').tube(-3.2, .8, -14.31, .012, .012, .2, '#6d7276', 6); chair(-2.4, -14.4, -PI / 2);
  // sweaters on a rail
  const sweater = (x, z, y, yaw, i) => { const c = cos(yaw), s = sin(yaw), at = (a, h) => [x + c * a, y + h, z - s * a], cell = uv(M.fabric[i % 3]); for (const f of [1, -1]) { const q = (a, b, d, e) => f > 0 ? S.quad(at(...a), at(...b), at(...d), at(...e), '#fff', cell) : S.quad(at(...b), at(...a), at(...e), at(...d), '#e6e0d6', cell); q([-.23, 0], [.23, 0], [.25, .56], [-.25, .56]); q([-.4, .1], [-.27, .06], [-.2, .56], [-.27, .54]); q([.27, .06], [.4, .1], [.27, .54], [.2, .56]); } S.tube(x, y + .54, z, .085, .075, .05, ['#a8433a', '#3f5a50', '#3f4f6e'][i % 3], 10); };
  for (let i = 0; i < 6; i++) { sweater(3.9, -16.6 + i * .52, 1.0, -PI / 2 + .25, i); } S.bar([3.9, 1.64, -17], [3.9, 1.64, -13.6], .014, '#5b6165', 6); for (const z of [-17, -13.6]) S.tube(3.9, 0, z, .02, .02, 1.65, '#5b6165', 6); hold(3.9, -15.3, .5, 3.4); face(4.38, 1.1, -12.7, .6, .46, -PI / 2, M.note); face(-4.38, 1.1, -12.6, .7, 1.0, PI / 2, M.poster2); for (const x of [-2, 2]) S.quad([x - .6, 2.67, -14.6], [x + .6, 2.67, -14.6], [x + .6, 2.67, -14.45], [x - .6, 2.67, -14.45], '#fff', uv(M.lampW)); stool(.95, -14.15, .44); hold(.95, -14.15, .1, .1);

  }

  const mesh = S.mesh(mat, 'haebangchon-market'); mesh.castShadow = mesh.receiveShadow = false;
  { // soft dark at the foot of walls, and in the corners of the rooms
    const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, c = mesh.geometry.attributes.color, sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i); const d = min(x - R0.x0, R0.x1 - x, z - R0.z0, R0.z1 - z), f = ny > .9 && y < .1 ? .62 + .38 * sm(0, 1.3, d) : .7 + .3 * sm(0, .9, y) * (1 - .3 * sm(2.1, 2.7, y));
      c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
    }
  }
  root.add(mesh);

  // ---- things that move
  const game = arcade(K.tr, st.save.arcade || 0), tex = new T.CanvasTexture(game.canvas); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.NearestFilter;
  const scr = new T.Mesh(new T.PlaneGeometry(.56, .42), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(-13.95 + .062, 1.2, 2.75); scr.rotation.set(0, PI / 2, 0); scr.rotateX(-.308); if (id === 'arc') root.add(scr);
  const kn = { g: null, tex: null, mesh: new T.Mesh(new T.PlaneGeometry(.96, .62), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .95, side: T.DoubleSide, transparent: true, alphaTest: .4 })) }; kn.mesh.position.set(0, .3, kz + .27); kn.mesh.visible = false; if (id === 'knit') root.add(kn.mesh);
  const CS = shapes(T); CS.box(0, .89, .02, .2, .07, .36, '#4c5a60').box(0, .96, .02, .12, .05, .2, '#c9ccc6').bar([-.09, .97, .16], [.09, .97, .16], .016, '#2c2f31', 6).box(0, .9, -.13, .04, .22, .03, '#8d9296').tube(.05, .96, -.05, .022, .022, .05, '#b0483a', 8); const carr = CS.mesh(null, 'haebangchon-carriage'); carr.castShadow = false; carr.position.set(-.6, 0, kz); if (id === 'knit') root.add(carr);
  const tw = tower(T, new T.MeshStandardMaterial({ color: '#ffffff', roughness: .8 })); tw.mesh.position.set(12.3, .72, -3.2); if (id === 'den') root.add(tw.mesh);

  // ---- people
  const P = [], man = (o) => (P.push(o), o);
  let kid, friend, master; if (id === 'arc') { kid = man({ x: -13.02, z: 5.0, yaw: -PI / 2, age: [9, 16] }); man({ x: -12.95, z: .35, yaw: -PI / 2, age: [14, 25] }); } else if (id === 'den') { friend = man({ x: 12.3, z: -3.92, yaw: 0, mode: 'sit', seatHeight: .43, age: [20, 34] }); man({ x: 10.3, z: .15, yaw: PI, mode: 'sit', seatHeight: .43, age: [18, 34] }); man({ x: -12.95, z: .35, yaw: -PI / 2, age: [14, 25] }); } else master = man({ x: -1.35, z: -14.6, yaw: 2.3, duty: true, age: [62, 80] });

  const hit = (x, z) => x < R0.x0 + .3 || x > R0.x1 - .3 || z < R0.z0 + .3 || z > R0.z1 - .3 || obst.some(o => x > o[0] && x < o[1] && z > o[2] && z < o[3]);
  const block = (x, y, z) => x < R0.x0 + .1 || x > R0.x1 - .1 || z < R0.z0 + .1 || z > R0.z1 - .1 || y > 2.55;
  const pl = (c, k, d, x, y, z) => { const l = new T.PointLight(c, k, d, 1.6); l.position.set(x, y, z); return l; };
  const dim = 1 - dark;
  return { group: root, start: { ...ROOM[id].in }, hit, block, back: dark > .6 ? '#1a2234' : dark > .2 ? '#8d7f93' : '#a9c4d8', sky: [dark > .5 ? '#c8cfe4' : '#f6f8fc', '#a8937c', 2.9 + dim * 2], lights: [pl(...ROOM[id].light)], people: P, camMax: 3.6,
    parts: { game, tex, kn, carr, tw, scr, who: { master, friend, kid }, sheets, triangles: S.triangles }, dispose() { game.stop(); kn.tex?.dispose(); tex.dispose(); } };
}

/** room: 'arc', 'knit' or 'den' */
export async function enter(K, save, keep, room = 'arc') {
  const g = K.g, st = { save }; let H = null, end = null, off = null, says = []; // says: who has a bubble now
  const tell = (q, t, s = 6) => { if (!q || !H) return; const A = says.find(a => a.q === q) || (says.push({ q }), says.at(-1)); A.x = H.origin.x + q.x; A.y = H.origin.y; A.z = H.origin.z + q.z; A.height = q.mode === 'sit' ? 1.22 : 1.72; speak(A, K.tr(t), s); };
  const quiet = () => { off?.(); off = null; end = null; if (H) { H.shot = null; H.hidePlayer = false; } };
  let W, step = null, talkT = 14;
  const plan0 = o => (T, e) => { const p = build(T, room, K, st); W = p.parts; p.near = near; p.tick = tick; return p; };

  // ---- arcade
  async function playArcade() {
    const available = () => H?.current() && !H.posed;
    if (!available()) return;
    if (!save.coin) { save.coin = 1; keep(); tell(W.who.kid, '첫 판은 제 동전으로 해 보세요!', 5); }
    else if (!await K.pay(500, { valid: available }) || !available()) return;
    const G = W.game;
    K.cue('card_pay', .3); G.start();
    const pose = H.pose({ x: -13.12, z: 2.75, yaw: -PI / 2 }, { doing: 'gamepad', stop: '게임 그만하기', onEnd: () => { const s = G.score; G.stop(); quiet(); step = null; if (s > (save.arcade || 0)) { save.arcade = s; keep(); G.best = s; } } });
    H.shot = [[-13.2, 1.44, 2.75], [-13.88, 1.2, 2.75], 40]; H.hidePlayer = true; K.toast('스페이스나 화면을 눌러 뛰어요. 연탄 네 장을 모아 집에 배달!');
    const seated = () => H?.current() && H.posed === pose;
    let overT = 0, retrying = false;
    off = taps(g, async () => {
      if (!seated()) return;
      if (!G.over) { G.tap(); return; }
      if (retrying || performance.now() - overT <= 900) return;
      retrying = true;
      try {
        if (await K.pay(500, { valid: seated }) && seated()) {
          K.cue('card_pay', .3);
          G.start();
        }
      } finally { retrying = false; }
    });
    step = () => { const e = G.ev; G.ev = ''; if (!e) return; K.cue({ jump: 'step_land', coal: 'note', home: 'ripple_chime', hit: 'hit_prop_1', over: 'race_beep' }[e], .35); if (e === 'over') { overT = performance.now(); if (G.score > (save.arcade || 0)) { save.arcade = G.score; G.best = G.score; keep(); } if (G.score >= 40) { K.reward('arcade', 30, { fx: 'leisure', icon: '🕹️' }); tell(W.who.kid, G.score > 250 ? '우와, 진짜 잘한다!' : '오, 제법인데요?', 4); } else tell(W.who.kid, '고양이가 제일 어려워요', 4); } };
  }
  // ---- knitting
  const STORY = ['칠팔십년대엔 이 골목이 온통 요코 소리였지', '한 집 건너 한 집이 스웨터를 짰어. 수출도 많이 했고', '끝까지 밀고, 탁 돌리고. 박자가 전부야', '이제 몇 집 안 남았지만 난 이 소리가 좋아'];
  function knit() {
    const n = save.knit || 0, k = knitting(n), kn = W.kn; kn.tex?.dispose(); kn.tex = new K.THREE.CanvasTexture(k.canvas); kn.tex.colorSpace = K.THREE.SRGBColorSpace; kn.mesh.material.map = kn.tex; kn.mesh.material.needsUpdate = true; kn.mesh.visible = true;
    const pose = H.pose({ x: 0, z: -14.72, yaw: PI }, { doing: 'counter', stop: '손 떼기', onEnd: () => { quiet(); step = null; } }); H.shot = [[.62, 1.5, -13.75], [-.05, .62, -15.4], 50]; H.hidePlayer = true; tell(W.who.master, '손잡이가 초록 칸에 닿으면 스페이스나 화면을 눌러 돌려요', 7); let line = 0, fin = 0;
    const put = () => { kn.tex.needsUpdate = true; }, react = r => { put(); K.cue(r === 'ok' ? 'switch' : 'hit_prop_2', r === 'ok' ? .4 : .22); if (r !== 'ok') tell(W.who.master, '코 빠졌다! 끝까지 밀어요', 3); else if (k.rows % 4 === 0) tell(W.who.master, STORY[line++ % 4], 6); };
    off = taps(g, () => { const r = k.tap(); if (r) react(r); });
    step = dt => { const r = k.tick(dt); if (r) react(r); W.carr.position.x = k.x * .62; const h = max(1, k.rows) / ROWS; kn.mesh.visible = k.rows > 0; kn.mesh.position.y = .62 - .31 + (1 - h) * .5;
      if (k.done && !fin) { fin = 1; setTimeout(async () => { if (!H?.current() || H.posed !== pose) return; H.stand(); const fine = k.good >= ROWS * .75, w = fine ? 6000 : 3000; save.knit = n + 1; keep(); tell(W.who.master, fine ? '곱게 짰네! 품삯이야, 받아요' : '처음엔 다 그래. 그래도 품삯은 줘야지', 6); await K.reward('knit', 40, { won: w, fx: 'leisure', icon: '🧶' }); if (!H?.current()) return; K.cue('card_pay', .4); K.say('{k}줄 가운데 {n}줄을 곱게 짜고 {w}원을 받았어요', { k: ROWS, n: k.good, w: w.toLocaleString() }); }, 1300); } };
  }
  // ---- the tower
  function towerGame() {
    const t = W.tw; t.reset(); let turn = 'me', wait = 0, over = 0, wins = 0; H.pose({ x: 12.3, z: -2.48, y: 0, yaw: PI }, { seat: .43, doing: 'table', stop: '그만 일어나기', onEnd: () => { quiet(); step = null; } }); H.shot = [[12.75, 1.42, -2.35], [12.3, 1.0, -3.3], 48]; H.hidePlayer = true; tell(W.who.friend, '탑이 가만히 설 때 빼는 거예요. 먼저 하세요!', 6);
    off = taps(g, () => { if (turn !== 'me' || t.busy || over) return; const ok = t.steady; t.pull(ok); K.cue(ok ? 'step_indoor_1' : 'hit_prop_1', .4); if (ok) { turn = 'you'; wait = 2.6; wins++; } else { over = 1; wait = 2.4; tell(W.who.friend, '아이고, 무너졌다! 한 판 더요?', 5); } });
    step = dt => { if (t.busy) return; if (over && (wait -= dt) < 0) { const won = over === 2; over = 3; H.stand(); if (won || wins >= 4) K.reward('tower', 30, { fx: 'leisure', icon: '🧱' }); K.say(won ? '이겼어요! 막대 {n}개를 뺐어요' : '막대 {n}개를 빼고 무너뜨렸어요', { n: wins }); return; }
      if (turn === 'you' && !over && (wait -= dt) < 0) { const bad = random() < .04 + t.pulls * .035; t.pull(!bad); K.cue(bad ? 'hit_prop_1' : 'step_indoor_2', .4); if (bad) { over = 2; wait = 2.4; tell(W.who.friend, '앗, 제가 졌네요!', 5); } else { turn = 'me'; if (random() < .5) tell(W.who.friend, ['떨린다, 떨려', '이제 진짜 조심해야 해요', '손이 덜덜'][random() * 3 | 0], 3); } } };
  }
  const Q = [{ in: 'arc', x: -13.0, z: 2.75, r: 1.5, icon: '🕹️', label: '오락하기 (500원)', run: playArcade }, { in: 'knit', x: 0, z: -14.6, r: 1.7, icon: '🧶', label: '편직기 돌려 보기', run: knit }, { in: 'den', x: 12.3, z: -2.4, r: 1.6, icon: '🧱', label: '나무 막대 탑 쌓기 한 판', run: towerGame }].filter(q => q.in === room);
  function near(p, out) { for (const q of Q) H?.offer(out, q); }
  function tick(dt, at) {
    if (!H) return; step?.(dt); if (H.posed == null && step) { step = null; quiet(); }
    if (hypot(at.x + 13.5, at.z - 2.75) < 9 && W.game.tick(dt)) W.tex.needsUpdate = true; if (W.tw.busy || W.tw.fallen || hypot(at.x - 12.3, at.z + 3.2) < 3) W.tw.tick(dt);
    if ((talkT -= dt) < 0 && !H.posed) { talkT = 18 + random() * 14; const w = [[W.who.kid, '저기요, 동전 좀 바꿔 주실래요?'], [W.who.master, '스웨터 한번 짜 볼래요?'], [W.who.friend, '한 판 하실래요? 자리 비었어요']].find(a => a[0]); if (w && hypot(w[0].x - at.x, w[0].z - at.z) < 7) tell(w[0], w[1], 4); }
    for (const A of says) bubble(A, dt);
  }
  H = await openHall(K, { name: ROOM[room].name, build: (T, e) => plan0()(T, e), onEnter: h => { H = h; K.toast(ROOM[room].hello); }, onExit: () => { off?.(); off = null; for (const A of says) A.el?.remove(); says = []; H = null; } });
  if (H) K.market = { H, get W() { return W; } }; return H;
}

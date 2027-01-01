// What stands in Inheon Market besides its shops: concrete poles with their wires, the board of the market and a planter at the north mouth, small grey paving blocks on the floor.
// Read by eye off Kakao road view of July 2026; sizes are estimates (추정). The cartoon figure on the board is left out.
import { CROSS, LINE, along, length, place } from './inheon-line.js';
import { maker } from './kit/build.js';
import { SHEETS, lin } from './inheon-shops.js';
import { TITLE } from './inheon-signs.js';
import { hash } from './merchants.js';
const { sin, cos, atan2, PI, min, round, floor } = Math, r = k => (hash('ih' + k) % 1000) / 1000, mul = (c, k) => c.map(v => v * k), DARK = lin('#1f2124'), POLE = lin('#a39f96');
/** The board of the market, seen from the crossing: metres south on the map, metres from the middle (east is minus) */
export const BOARD = { z: 10104.9, off: -3.3, w: 1.9, low: .3, mid: 1.75, top: 3.45 };
/** The white sign that stands at the corner over the way from it */
export const STAND = { z: 10103.6, off: 3.6, w: .78, h: 2.3 };
/** Poles: metres south on the map, side, height */
export const POLES = [[10124.6, 3.5], [10152.4, 3.7], [10171.6, 3.2], [10203.4, 3.4], [10236.4, 3.4]];
const spot = (z, off) => place(LINE, along(z), off);
/** y(s, off): height of the ground. Gives a maker of kit/build.js with all of it */
export async function street(y, pause) {
  const O = spot(10180, 0), M = maker({ x: O.x, y: y(along(10180), 0), z: O.z }, SHEETS), at = (z, off, up) => { const p = spot(z, off); return [p.x, y(along(z), off) + up, p.z]; };
  for (const [z, off] of POLES) { const p = at(z, off, 0), n = 8, R = u => .18 - u * .008; for (const [u0, u1] of [[-.2, 4.5], [4.5, 9.4]]) for (let i = 0; i < n; i++) { const P = (q, u) => [p[0] + cos(q / n * 2 * PI) * R(u), p[1] + u, p[2] - sin(q / n * 2 * PI) * R(u)]; M.face(P(i, u0), P(i + 1, u0), P(i + 1, u1), P(i, u1), { col: mul(POLE, .9 + .1 * (i % 3)) }); }
    for (const [u, l] of [[8.9, 1.6], [8.2, 1.2]]) { M.box(p[0], p[1] + u, p[2], .05, l, .08, .08, lin('#8f9391')); for (const e of [-.42, 0, .42]) M.box(p[0] + e * l, p[1] + u + .08, p[2] - e * l * .05, 0, .07, .12, .07, lin('#d8d5cc')); } M.box(p[0] - .3, p[1] + 6.2, p[2], .1, .46, .85, .46, lin('#9a9d9c')); M.box(p[0] + .22, p[1] + 5.2, p[2], .1, .3, .42, .2, lin('#c9ccca')); }
  await pause();
  // wires from pole to pole, a thick bundle below and three thin ones on the arms, and a few across to the houses
  const wire = (a, b, sag, th, n = 8) => { const q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < n; k++) { const u = q(k / n), v = q((k + 1) / n); for (const [c, d] of [[u, v], [v, u]]) M.face(c, d, [d[0], d[1] + th, d[2]], [c[0], c[1] + th, c[2]], { col: DARK }); } };
  for (let i = 1; i < POLES.length; i++) { const [za, oa] = POLES[i - 1], [zb, ob] = POLES[i]; for (const [u, e, sag, th] of [[9, -.66, .5, .016], [9, 0, .55, .016], [9, .66, .5, .016], [6.9, .1, .6, .07], [6.5, -.1, .7, .05]]) wire(at(za, oa + e, u), at(zb, ob + e, u), sag, th); }
  for (const [i, [z, off]] of POLES.entries()) for (let k = 0; k < 4; k++) { const e = k % 2 ? 1 : -1; if (k === 3 && i === 2) continue; wire(at(z, off, 6.9), at(z + (k < 2 ? 5 : -6) + r('w' + i + k) * 4, e > 0 ? 5 : -5.2, 5.3 + r('h' + i + k) * .9), .35, .02, 5); }
  await pause();
  // the board: black steel frame, a name plate on top, an arrow in three colours, the map of the market
  { const B = BOARD, g = spot(B.z, B.off), base = y(along(B.z), B.off), pt = (x, u, f) => [g.x + x, base + u, g.z - f], box = (x, u, f, w, h, d, c, o) => M.box(...pt(x, u, f), PI, w, h, d, c, o), q = (x0, x1, u0, u1, f, c, lit = .25) => M.face(pt(x1, u0, f), pt(x0, u0, f), pt(x0, u1, f), pt(x1, u1, f), { col: c, lit }), a = B.w / 2;
    for (const e of [-1, 1]) box(e * (a - .05), -.05, 0, .1, B.top, .12, DARK); box(0, B.low - .1, 0, B.w, B.top - B.low + .1, .09, DARK);
    for (const [i, c] of ['#35b3a2', '#a83a86', '#2860b0'].entries()) { const x = .12 - i * .3, W = .26, L = .3, u0 = B.mid + .1, u1 = B.top - .55, m = (u0 + u1) / 2; for (const [p, s0, s1] of [[u0, 0, L], [m, L, 0]]) { const t = p === u0 ? m : u1, X = (k, o) => x - k + o; M.face(pt(X(s0, 0), p, .055), pt(X(s0, -W), p, .055), pt(X(s1, -W), t, .055), pt(X(s1, 0), t, .055), { col: lin(c), lit: .3 }); } }
    q(-a + .1, a - .1, B.low + .1, B.mid - .05, .05, lin('#4d9a6a')); q(-a + .1, a - .1, B.mid - .28, B.mid - .05, .052, lin('#8cc7e6')); // the map: green ground, a white cross of lanes, small coloured lots
    for (const [x0, x1, u0, u1] of [[-.05, .07, B.low + .14, B.mid - .3], [-.75, .75, .95, 1.03], [-.75, .75, .5, .56]]) q(x0, x1, u0, u1, .054, lin('#f0efe8')); for (let i = 0; i < 22; i++) { const e = i % 2 ? 1 : -1, u = B.low + .16 + floor(i / 2) * .096; if (Math.abs(u - .95) < .1 || Math.abs(u - .5) < .07) continue; q(e > 0 ? .1 : -.34, e > 0 ? .36 : -.08, u, u + .07, .056, lin(['#e8c24a', '#e07a5a', '#f4f3ee', '#7ab0d8'][floor(r('m' + i) * 4)])); } }
  // a wooden planter with two conifers
  { const g = spot(10103.4, -5.4), base = y(along(10104), -5.2), W = lin('#6e3f2c'); for (let j = 0; j < 4; j++) M.box(g.x, base + .1 + j * .15, g.z, .12, 1.7, .14, .8, mul(W, j % 2 ? .85 : 1)); M.box(g.x, base + .66, g.z, .12, 1.56, .03, .66, lin('#3a2c22'));
    for (const e of [-.42, .42]) for (let k = 0; k < 320; k++) { const t = k / 320, c = k * 2.4, R = (.4 * (1 - t) + .02) * (.45 + .55 * r('lr' + e + k)), h = .72 + t * 1.2, q = (d, u, o) => [g.x + e + cos(c) * (R + d) - sin(c) * o, base + h + u, g.z + sin(c) * (R + d) + cos(c) * o], P = [q(0, -.05, -.045), q(0, -.05, .045), q(.1, .11, .012), q(.1, .11, -.012)], col = mul(lin('#47734f'), .55 + r('lf' + e + k) * .75 + t * .15); M.face(...P, { col }); M.face(P[1], P[0], P[3], P[2], { col }); } }
  // the white standing sign at the other corner of the mouth
  { const g = spot(STAND.z, STAND.off), base = y(along(10104), STAND.off); M.box(g.x, base - .05, g.z, PI, STAND.w + .1, .12, .5, lin('#b9bdbd')); M.box(g.x, base + .05, g.z, PI, STAND.w, STAND.h, .16, lin('#eeeee9')); M.box(g.x + STAND.w / 2 - .1, base + .05, g.z - .005, PI, .12, STAND.h, .17, lin('#2f6fb5')); }
  return M;
}
/** The words on the board and on the sign at the other corner, for kit/signs.js */
export function streetBoards(y) {
  const B = BOARD, g = spot(B.z, B.off), base = y(along(B.z), B.off);
  return [{ x: g.x, z: g.z - .05, y: base + B.top - .27, yaw: PI, w: B.w, h: .54, age: 3, parts: [['print', TITLE, 0, .07, 1.66, .25, .02, '#f4f3ee', 9, .02, .6], ['print', 'INHEON MARKET INFORMATION', 0, -.16, 1.66, .1, .02, '#c8ccca', 9, .02, .5]] },
    (() => { const p = spot(STAND.z, STAND.off), b = y(along(10104), STAND.off); return { x: p.x - .05, z: p.z - .08, y: b + 1.25, yaw: PI, w: .6, h: 2, age: 4, parts: [...[...TITLE.slice(0, 4)].map((c, i) => ['print', c, 0, .72 - i * .36, .3, .3, .012, '#2a4f8f', 9, 0, .4]), ['print', 'INHEON', 0, -.72, .46, .09, .012, '#3a3f45', 9, .02, .4], ['print', 'MARKET', 0, -.86, .46, .09, .012, '#3a3f45', 9, .02, .4]] }; })()];
}
/** The floor: small grey blocks laid in rows, darker where the water runs off. Its own mesh, drawn over the paving below */
export async function floorMesh(THREE, y, pause) {
  const O = spot(10180, 0), Y = y(along(10180), 0), P = [], C = [], U = [], I = [], half = 3.3;
  for (const [from, to] of [[-2.4, along(CROSS[0]) + 1.3], [along(CROSS[1]) - 1.3, length(LINE) + 2.4]]) { const n = round((to - from) / 1.2), k = 7, o = P.length / 3;
    for (let i = 0; i <= n; i++) { for (let j = 0; j <= k; j++) { const s = from + (to - from) * i / n, off = -half + 2 * half * j / k, p = place(LINE, s, off), m = (.86 + .2 * r(`n${round(s / 3)},${j}`)) * (1 - .22 * Math.abs(off / half) ** 3), t = r(`p${floor(s / 5)}`) < .2 ? .88 : 1; P.push(p.x - O.x, y(s, off) + .03 - Y, p.z - O.z); C.push(.47 * m * t, .47 * m * t, .46 * m * t); U.push(off / 1.2, s / 1.2); } if (i % 24 === 23) await pause(); }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = o + i * (k + 1) + j, b = a + k + 1; I.push(a, b + 1, b, a, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(), F = (k, a, q) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), q)); F('position', P, 3); F('color', C, 3); F('uv', U, 2); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  const N = 256, D = new Uint8Array(N * N * 4); // six by twelve blocks of 20 by 10 cm, every second row moved by half
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = j / N * 12, row = floor(v), u = (i / N * 6 + (row % 2) / 2) % 6, col = floor(u), e = min((u - col) * 2, (1 - u + col) * 2, v - row, 1 - v + row) * 10, k = min(1, e / .7), q = (.62 + .38 * k) * (.82 + .18 * r(`b${row},${col}`)) * (.94 + .06 * r(i * 7 + j * N)), o = (j * N + i) * 4; D[o] = D[o + 1] = D[o + 2] = round(255 * min(1, q)); D[o + 3] = 255; }
  const map = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .35, polygonOffset: true, polygonOffsetFactor: -2.4, polygonOffsetUnits: -7 })); mesh.name = 'market-inheon-floor'; mesh.position.set(O.x, Y, O.z); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); return mesh;
}

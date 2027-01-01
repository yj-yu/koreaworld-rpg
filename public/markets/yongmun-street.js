// What stands and lies in the streets of Yongmun Market besides its shops: the red floor with its round stone flowers, bulbs on cords across the open street, wires along the houses, the
// blue gate of the roofed street on 효창원로 and the wooden frame at its south end. Read by eye off Kakao road view of July 2026; sizes are estimates (추정). The mascot on the gate is left out.
import { COVERED, OPEN, length, place } from './yongmun-line.js';
import { maker } from './kit/build.js';
import { SHEETS, lin, parasol } from './yongmun-shops.js';
import { hash } from './merchants.js';
const { sin, cos, atan2, PI, min, max, round, floor, hypot } = Math, r = k => (hash('ym' + k) % 1000) / 1000, mul = (c, k) => c.map(v => v * k);
export const GATE = { s: -.6, half: 3.7, top: 6.1, low: 4.2 };
const STONE = lin('#ecc648'), RED = lin('#e2ae9d'), PAVER = lin('#c98b78'), DARK = lin('#1f2124'), BLUE = lin('#22386e'), PINE = lin('#c79a63');
/** y(line, s, off): height of the ground. pause: gives the frame back now and then */
export async function street(y, pause) {
  const O = place(OPEN, 80), M = maker({ x: O.x, y: y(OPEN, 80, 0), z: O.z }, SHEETS), at = (L, s, off, up) => { const p = place(L, s, off); return [p.x, y(L, s, off) + up, p.z]; };
  // cords across the open street, bulbs on them
  for (let s = 6, i = 0; s < 178; s += 5.2, i++) { if (s > 33.6 && s < 40.8 || s > 65.6 && s < 73.4 || s > 96.6 && s < 102) continue; const h = 4.55 + r('h' + i) * .25, slant = i % 2 ? 1.6 : -1.6, a = at(OPEN, s - slant, -4.6, h), b = at(OPEN, s + slant, 4.6, h), n = 9, q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - .5 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let k = 0; k < n; k++) { const p = q(k / n), e = q((k + 1) / n); for (const f of [0, 1]) { const [u, v] = f ? [e, p] : [p, e]; M.face(u, v, [v[0], v[1] + .022, v[2]], [u[0], u[1] + .022, u[2]], { col: DARK }); } if (k) { M.box(p[0], p[1] - .07, p[2], 0, .045, .07, .045, DARK); M.box(p[0], p[1] - .17, p[2], .6, .085, .1, .085, [1, .86, .55], { lit: 1 }); } } }
  // bundles of wire along the houses of the west side
  for (const [off, up] of [[4.5, 5.0], [4.65, 5.25], [-4.6, 5.3]]) for (let s = 6; s < 98; s += 4) { if (off < 0 && (s > 30 && s < 41 || s > 62 && s < 73)) continue; const a = at(OPEN, s, off, up + r('w' + s) * .1), b = at(OPEN, s + 4, off, up + r('w' + (s + 4)) * .1); for (const [u, v] of [[a, b], [b, a]]) M.face(u, v, [v[0], v[1] + .05, v[2]], [u[0], u[1] + .05, u[2]], { col: DARK }); }
  await pause();
  // the gate on 효창원로: a dark blue frame, its upper edge like a roof, a yellow sun behind it, a yellow plate with the number of the gate
  { const g = place(COVERED, GATE.s), yaw = atan2(-g.ux, -g.uz), rx = [cos(yaw), -sin(yaw)], base = y(COVERED, .5, 0), box = (x, u, f, w, h, d, c, o) => M.box(g.x + rx[0] * x - g.ux * f, base + u, g.z + rx[1] * x - g.uz * f, yaw, w, h, d, c, o), pt = (x, u, f) => [g.x + rx[0] * x - g.ux * f, base + u, g.z + rx[1] * x - g.uz * f], { half: a, top, low } = GATE;
    for (const e of [-1, 1]) { box(e * a, -.3, 0, .55, low + .5, .6, BLUE); box(e * a, 0, 0, .68, .5, .72, lin('#8f9290')); }
    box(0, low, 0, a * 2 + .55, top - low, .62, BLUE); box(0, low - .06, 0, a * 2 + .7, .1, .72, lin('#e8e6dc')); box(0, top, 0, a * 2 + .8, .12, .8, lin('#e8e6dc'));
    for (const f of [.33, -.33]) { const n = 5, P = [[-a - .5, top + .1], [-a * .55, top + .75], [-a * .3, top + .45], [.1, top + 1.05], [a * .5, top + .5], [a + .5, top + .1]]; for (let i = 0; i < n; i++) { const [x0, u0] = P[i], [x1, u1] = P[i + 1], q = [pt(x0, top + .1, f), pt(x1, top + .1, f), pt(x1, u1, f), pt(x0, u0, f)]; M.face(...(f > 0 ? q : [q[1], q[0], q[3], q[2]]), { col: BLUE, lit: .1 }); } }
    for (const f of [.4, -.4]) { const R = .55, C = [a * .62, top + .75], n = 14; for (let k = 0; k < n; k++) { const A = q => pt(C[0] + R * cos(q / n * 2 * PI), C[1] + R * sin(q / n * 2 * PI), f), q = [A(k), A(k + 1), pt(C[0], C[1], f), pt(C[0], C[1], f)]; M.face(...(f > 0 ? q : [q[1], q[0], q[3], q[2]]), { col: lin('#e8b52e'), lit: .5 }); } } }
  // the south mouth: boards of pale wood round the roof
  { const L = length(COVERED), g = place(COVERED, L + .1), yaw = atan2(g.ux, g.uz), rx = [cos(yaw), -sin(yaw)], base = y(COVERED, L - .5, 0), box = (x, u, w, h, d, c, o) => M.box(g.x + rx[0] * x, base + u, g.z + rx[1] * x, yaw, w, h, d, c, o); for (const e of [-1, 1]) box(e * 3.1, -.2, .22, 4.9, .3, lin('#3f7a5c')); for (let i = 0; i < 7; i++) box(-2.7 + i * .9, 3.75, .88, 1.05, .16, mul(PINE, .85 + r('b' + i) * .3), { cell: 'slats', tint: [1, .82, .58] }); box(0, 3.68, 6.4, .08, .22, lin('#3f7a5c')); box(0, 4.8, 6.4, .08, .22, lin('#3f7a5c')); }
  // concrete poles with a striped foot
  for (const s of [31.5, 61.8, 74.6, 100.9, 130.6, 163.4]) { const p = at(OPEN, s, -4.35, 0), n = 8, R = u => .17 - u * .008; for (const [u0, u1, k] of [[0, .4, 1], [.4, .8, 2], [.8, 1.2, 1], [1.2, 1.6, 2], [1.6, 9.2, 0]]) for (let i = 0; i < n; i++) { const P = (q, u) => [p[0] + cos(q / n * 2 * PI) * R(u), p[1] + u, p[2] - sin(q / n * 2 * PI) * R(u)]; M.face(P(i, u0), P(i + 1, u0), P(i + 1, u1), P(i, u1), { col: k === 1 ? lin('#e0b52e') : k ? DARK : lin('#a5a39b') }); } for (const [u, l] of [[8.6, 1.5], [7.9, 1.1]]) M.box(p[0], p[1] + u, p[2], .43, l, .08, .08, lin('#8f9391')); M.box(p[0] + .25, p[1] + 6.4, p[2], .4, .5, .8, .5, lin('#9a9d9c')); }
  // parasols where side streets come in
  for (const [s, off, i] of [[35.6, -4.4, 0], [98.4, -4.3, 1], [109, 5.6, 2]]) { const p = at(OPEN, s, off, 0); parasol(M, ...p, 1.3, [[lin('#2a5fae'), lin('#efece0')], [lin('#c4302b'), lin('#e8b52e')], [lin('#3f8a52'), lin('#efece0')]][i], false); }
  return M;
}
/** The floor: concrete stamped with stones, painted a red that has faded on the open street, with round yellow places in it. Its own mesh, drawn over the paving below. */
export async function floorMesh(THREE, y, pause) {
  const O = place(OPEN, 80), Y = y(OPEN, 80, 0), P = [], C = [], U = [], I = [], vert = (L, s, off, up, c, k = 1.05, turn = 0) => { const p = place(L, s, off), u = p.x / k, v = p.z / k; P.push(p.x - O.x, y(L, s, off) + up - Y, p.z - O.z); C.push(...c); U.push(u * cos(turn) - v * sin(turn), u * sin(turn) + v * cos(turn)); return P.length / 3 - 1; };
  const noise = (a, b) => { const i = floor(a), j = floor(b), f = a - i, g = b - j, q = (m, n) => r('n' + m + ',' + n), s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g); return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
  for (const [L, half, col, from, to] of [[OPEN, 3.9, RED, 2, 181], [COVERED, 2.7, PAVER, .4, length(COVERED) - .3]]) { const n = round((to - from) / 1.1), k = round(half * 2 / .87), o = P.length / 3; for (let i = 0; i <= n; i++) { for (let j = 0; j <= k; j++) { const s = from + (to - from) * i / n, off = -half + 2 * half * j / k, edge = Math.abs(off) / half, dirt = noise(s / 3.1, off / 1.3), worn = noise(s / 9 + 40, off / 2.2 + 9), m = (.84 + .26 * worn) * (1 - .3 * edge ** 4) * (dirt < .28 ? .84 : 1); vert(L, s, off, L === COVERED ? .06 : .03, [col[0] * m, col[1] * m * (.94 + .12 * dirt), col[2] * m * (.94 + .12 * dirt)]); } if (i % 24 === 23) await pause(); }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = o + i * (k + 1) + j, b = a + k + 1; I.push(a, b + 1, b, a, a + 1, b + 1); } }
  for (const [i, s] of [12, 22, 47, 59, 80, 90, 107, 118, 132, 143, 155, 168].entries()) { const n = 24, R = 1.05, m = .92 + r('d' + i) * .2, c = vert(OPEN, s, 0, .037, mul(STONE, m), .62, i), o = P.length / 3; for (let k = 0; k <= n; k++) { const q = k / n * 2 * PI; vert(OPEN, s + R * cos(q), R * sin(q), .037, mul(STONE, m * (.86 + r(i + 'e' + k) * .16)), .62, i); } for (let k = 0; k < n; k++) I.push(c, o + k + 1, o + k); }
  const g = new THREE.BufferGeometry(), F = (k, a, q) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), q)); F('position', P, 3); F('color', C, 3); F('uv', U, 2); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
  // stones of all shapes with sunken joints between them: the next two of a set of scattered points
  const N = 256, pts = [...Array(56)].map((_, i) => [(i % 8 + .15 + .7 * r('x' + i)) / 8, (floor(i / 8) + .15 + .7 * r('z' + i)) / 7, .84 + .16 * r('t' + i)]), D = new Uint8Array(N * N * 4), wrap = v => v - round(v);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 9, b = 9, tone = 1; for (const [x, z, t] of pts) { const d = hypot(wrap(i / N - x), wrap(j / N - z)); if (d < a) { b = a; a = d; tone = t; } else if (d < b) b = d; } const e = min(1, (b - a) / .016), v = (.84 + .16 * e) * tone * (.95 + .05 * r(i * 7 + j * N)), o = (j * N + i) * 4; D[o] = D[o + 1] = D[o + 2] = round(255 * min(1, v)); D[o + 3] = 255; }
  const map = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .92, metalness: 0, envMapIntensity: .35, polygonOffset: true, polygonOffsetFactor: -2.4, polygonOffsetUnits: -7 })); mesh.name = 'market-yongmun-floor'; mesh.position.set(O.x, Y, O.z); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); return mesh;
}
/** The words on the gate, for kit/signs.js */
export function gateBoards(y) {
  const g = place(COVERED, GATE.s), base = y(COVERED, .5, 0), out = [], m = (GATE.low + GATE.top) / 2;
  for (const t of [0, 1]) { const e = t ? 1 : -1, yaw = atan2(g.ux * e, g.uz * e); out.push({ x: g.x + g.ux * e * .31, z: g.z + g.uz * e * .31, y: base + m, yaw, w: 7, h: 1.8, parts: [['raise', '용산용문시장', -.45, .22, 4.9, .82, .01, .1, '#f4f3ec', '#9fb0d0', 2.7, 8, .04], ['print', 'Yong San Yong Moon Market', -.45, -.5, 4.3, .26, .02, '#e8c43e', 9, .02, .6], ['box', 2.95, -.05, .82, .82, .08, '#e8b52e', .5, '#8a6a1c'], ['print', '7문', 2.95, -.05, .62, .4, .085, '#22386e', 8, 0, .5]] }); }
  return out;
}

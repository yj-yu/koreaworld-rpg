// Iksan Jewelry Museum, Wanggung (opened 2002), laid out from above: a dark
// faceted pyramid turned 45 degrees to the street, set through a lower block
// with sloping glass corners, a long green barrel roof behind, a strip building
// with a rounded green roof along the plaza, and a covered bridge to the round
// hall of jewellery shops in the north. The front (+z) faces the plaza.
// Heights come from shadow lengths and are estimates, as are walls, doors and
// windows. Two draws. Ground at the pivot is y = 9.6.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2002, [.6, .58, .52]), id = 'iksan-jewelry-museum';
const slate = 0x47515e, seam = 0x8b959b, glass = 0x4d6e73, pale = 0x93a7a6, granite = 0xaaa192, plinth = 0x7f776c, frame = 0x6d787c, white = 0xc4c3bc, green = 0x4c9a62, sea = 0x568f85;
const mix = (a, c, t) => a + (c - a) * t, lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const E = [.777, -.629], S = [.629, .777], A = [-23.8, 14.4], at = (x, z, y) => [A[0] + x * E[0] + z * S[0], y, A[1] + x * E[1] + z * S[1]];
// Wall frame from p to q, seen from outside left to right.
function edge(p, q) {
  const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  return { len, f: (u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d] };
}
// Flat polygon looking up.
function up(P, y, hex) {
  let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; });
  const v = (a > 0 ? [...P].reverse() : P).map(p => [p[0], y, p[1]]);
  for (let i = 1; i < v.length - 1; i++) addTri(b, v[0], v[i], v[i + 1], hex);
}
// Glazed wall: panes and thin mullions.
function glaze(e, u0, u1, y0, y1, n, m, lit = .3) {
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const on = b.rng() < lit, w = (u1 - u0) / n, h = (y1 - y0) / m; panel(b, e.f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, .02, on ? shade(0x8b9b98, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= n; i++) { const u = mix(u0, u1, i / n); panel(b, e.f, u - .05, u + .05, y0, y1, .07, frame); }
  for (let j = 1; j < m; j++) { const y = mix(y0, y1, j / m); panel(b, e.f, u0, u1, y - .05, y + .05, .08, frame); }
}

// Great pyramid: square to north, apex over the hall. The street front and the
// north wall of the lower block cut its corners off.
function cut(P, hex) {
  for (const [s, m] of [[1, 35], [-1, 10.6]]) { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = m - s * p[2], c = m - s * q[2]; if (a >= 0) o.push(p); if (a * c < 0) o.push(lerp(p, q, a / (a - c))); }); P = o; }
  for (let i = 1; i < P.length - 1; i++) addTri(b, P[0], P[i], P[i + 1], hex);
}
const R = 20, TIP = 26.4, FOOT = 3.4, N = 9;
for (let q = 0; q < 4; q++) {
  const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], g = (u, y, d) => at(u * c + d * s, -u * s + d * c, y);
  const v = (i, j, k = 0) => { const t = j / N, u = (2 * i + j) / N - 1; return g(u * R, mix(FOOT, TIP, t) + k, R * (1 - t) + k); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N - j; i++) {
    cut([v(i, j), v(i + 1, j), v(i, j + 1)], jitter(b, slate, .07));
    if (i < N - j - 1) cut([v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)], jitter(b, slate, .07));
  }
  for (let j = 1; j < N; j += 2) { const p = v(0, j, .04), r = v(N - j, j, .04), h = (o, k) => { const t = k / N; return [mix(o[0], A[0], t), o[1] + k, mix(o[2], A[1], t)]; }; cut([p, r, h(r, .09), h(p, .09)], shade(seam, .75)); }
  cut([g(-R, 0, R), g(R, 0, R), g(R, FOOT, R), g(-R, FOOT, R)], plinth);
  const o = g(R, FOOT, R), t = o[2] > 35.2 ? (o[2] - 35.2) / (o[2] - A[1]) : o[2] < -10.7 ? (-10.7 - o[2]) / (A[1] - o[2]) : 0; addStrut(b, lerp(o, [A[0], TIP, A[1]], t), [A[0], TIP, A[1]], .13, seam);
}
for (const k of BOTH) addStrut(b, [A[0] + k * .5, TIP - .7, A[1]], [A[0] + k * .5, TIP + .6, A[1]], .16, white);

// Lower block with sloping glass bands round its corners.
const U0 = -32.8, V0 = -10.7, V1 = 35.1, UC = -13.2, UE = 3.4, OUT = 13.6, IN = 16.6, F = 6.6;
{
  const roof = [[-26.1, -5.6], [UE, -5.6], [UE, 17.5], [-2.4, 16.6], [UC, 26.8], [UC, 30.3], [-26.1, 30.3]]; up(roof, IN, slate);
  for (let i = 2; i < 5; i++) { const e = edge(roof[i + 1], roof[i]); panel(b, e.f, 0, e.len, 8, IN, 0, slate); panel(b, e.f, 0, e.len, IN - .3, IN + .05, .04, seam); }
  addQuad(b, [UC, 0, V1], [UC, 0, 30.3], [UC, IN, 30.3], [UC, OUT, V1], shade(granite, .8));
  const band = (p, q, r, s, n) => { // p-q outer edge, s-r inner edge
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const z = (t, k) => lerp(lerp(p, q, t), lerp(s, r, t), k), on = b.rng() < .22;
      addQuad(b, z(i / n, j / 2), z((i + 1) / n, j / 2), z((i + 1) / n, (j + 1) / 2), z(i / n, (j + 1) / 2), on ? shade(pale, .85) : jitter(b, 0x5f7f7f, .13), on ? GLOW : 0);
    }
    for (let i = 0; i <= n; i++) { const o = lerp(p, q, i / n), t = lerp(s, r, i / n), d = q.map((v, m) => (v - p[m]) / 260); const l = (a, k) => [a[0] + d[0] * k, a[1] + .06, a[2] + d[2] * k]; addQuad(b, l(o, -1), l(o, 1), l(t, 1), l(t, -1), seam); }
    addStrut(b, p, q, .2, white); addStrut(b, s, r, .17, white);
  };
  band([U0, OUT, V1], [UC, OUT, V1], [UC, IN, 30.3], [-26.1, IN, 30.3], 8);
  band([U0, OUT, V0], [U0, OUT, V1], [-26.1, IN, 30.3], [-26.1, IN, -5.6], 16);
  band([UE, OUT, V0], [U0, OUT, V0], [-26.1, IN, -5.6], [UE, IN, -5.6], 12);
  addStrut(b, [U0, OUT, V1], [-26.1, IN, 30.3], .2, white); addStrut(b, [U0, OUT, V0], [-26.1, IN, -5.6], .2, white);
  const front = edge([U0, V1], [UC, V1]), west = edge([U0, V0], [U0, V1]), north = edge([UE, V0], [U0, V0]), east = edge([UE, 18.5], [UE, V0]);
  for (const e of [front, west, north, east]) panel(b, e.f, 0, e.len, 0, F, 0, plinth);
  glaze(front, 0, front.len, F, OUT, 10, 3, .4); glaze(west, 0, 13.6, F, OUT, 6, 3); glaze(west, 31, west.len, F, OUT, 6, 3); glaze(north, 17, north.len, F, OUT, 9, 3);
  panel(b, east.f, 0, east.len, F, IN, 0, granite); glaze(east, 0, 10.5, 12.5, IN - .4, 4, 1);
  // Name, canopy and doors towards the plaza.
  bar(b, front.f, 2, 17.6, 10.2, 11.8, .05, .5, 0x3f474d); signText(b, front.f, '익산 보석박물관', 9.8, 10.5, 1, { d: .54, hex: 0xd2cfc2, bucket: GLOW });
  bar(b, front.f, 5, 14.6, F + 3, F + 3.25, 0, 3, frame); for (const u of [5.6, 14]) addStrut(b, front.f(u, F, 2.7), front.f(u, F + 3, 2.7), .11, seam);
  for (let i = 0; i < 4; i++) { const u = 6.4 + i * 1.75; panel(b, front.f, u, u + 1.6, F, F + 2.6, .1, 0x9a9c86, GLOW); panel(b, front.f, u + .77, u + .83, F, F + 2.6, .13, frame); bar(b, front.f, u + .9, u + .96, F + .8, F + 1.7, .12, .2, seam); }
  // Forecourt on the slope: broad steps that run into the rising ground.
  const n = 14, x0 = U0 - .5, x1 = UC - .6; addBox(b, x0, x1, 0, F, V1, V1 + 4, granite); for (let i = 1; i < n; i++) { const z = V1 + 4 + (i - 1) * .4, y = F - i * .17; panel(b, (u, h, d) => [u, h, z + d], x0, x1, y, y + .17, 0, shade(granite, .75)); addQuad(b, [x0, y, z + .4], [x1, y, z + .4], [x1, y, z], [x0, y, z], jitter(b, granite, .06)); }
  { const z = V1 + 4 + (n - 1) * .4, y = F - (n - 1) * .17; panel(b, (u, h, d) => [u, h, z + d], x0, x1, 0, y, 0, plinth); for (const k of BOTH) { const x = k > 0 ? x1 : x0, a = [x, 0, V1 + 4], c = [x, 0, z], d = [x, y, z], e = [x, F, V1 + 4]; addQuad(b, ...(k > 0 ? [c, a, e, d] : [a, c, d, e]), plinth); } handrail(b, [[x0 + 9.6, F, V1 + 4], [x0 + 9.6, y, z]], { h: 1, step: 2.6, rails: 2 }); handrail(b, [[x0 + .2, F, V1 + .3], [x0 + .2, F, V1 + 4], [x0 + .2, y, z]], { h: 1, step: 2.6, rails: 2 }); }
}
// Glass crystal between the two dark volumes.
{ const y = IN, P = [[-26.1, y, -4.9], [-19.8, y, .2], [-18.4, y + 1.2, 9.2], [-27.8, y, 3.3]].reverse(), t = [-22.6, y + 3.9, 3.2]; P.forEach((p, i) => { const q = P[(i + 1) % 4], m = lerp(p, q, .5); addTri(b, p, m, t, jitter(b, 0xaab5b0, .1), GLOW); addTri(b, m, q, t, jitter(b, 0x9aa8a5, .1), GLOW); addStrut(b, p, t, .08, white); }); }

// Long vaults: a profile of [z, y, left end], ribbed along x, with end walls.
function vault(P, x1, n, hex, wall, y0 = 0) {
  for (let k = 0; k < P.length - 1; k++) {
    const [z, y, l] = P[k], [z2, y2, l2] = P[k + 1];
    for (let i = 0; i < n; i++) { const a = mix(l, x1, i / n), c = mix(l, x1, (i + 1) / n), d = mix(l2, x1, i / n), e = mix(l2, x1, (i + 1) / n); addQuad(b, [a, y, z], [c, y, z], [e, y2, z2], [d, y2, z2], jitter(b, hex(k), .045)); }
    addQuad(b, [l2, y0, z2], [l, y0, z], [l, y, z], [l2, y2, z2], wall); addQuad(b, [x1, y0, z], [x1, y0, z2], [x1, y2, z2], [x1, y, z], wall);
  }
  for (let i = 1; i < n; i++) for (let k = 0; k < P.length - 1; k++) { const [z, y, l] = P[k], [z2, y2, l2] = P[k + 1], a = mix(l, x1, i / n), d = mix(l2, x1, i / n); addQuad(b, [a - .07, y + .06, z], [a + .07, y + .06, z], [d + .07, y2 + .06, z2], [d - .07, y2 + .06, z2], shade(hex(k), .7)); }
}
// Exhibition hall under the green barrel roof.
vault([[7, 16.7, -4], [5, 18.5, -5.5], [1.5, 20, -8.7], [-2.6, 20.6, -12.7], [-7, 20, -12.5], [-10.5, 18.5, -12.4], [-12.5, 16.7, -12.3]], 35.9, 11, k => [0x48915c, green, 0x57a56a, 0x5caa70, 0x57a56a, green][k], granite);
{
  const n = edge([35.9, -12.5], [-12.3, -12.5]), s = edge([UE, 7], [35.9, 7]), e = edge([35.9, 7], [35.9, -12.5]);
  panel(b, n.f, 0, n.len, 0, 16.7, 0, granite); panel(b, s.f, 0, s.len, 0, 16.7, 0, granite);
  for (const w of [n, s, e]) { bar(b, w.f, 0, w.len, 16.3, 16.8, 0, .4, 0x3f7a50); for (let u = 4; u < w.len - 3; u += 5.5) { panel(b, w.f, u - .06, u + .06, 5, 16.3, .03, plinth); if (w !== s) { panel(b, w.f, u + 1.2, u + 4.2, 13.6, 15.3, .05, b.rng() < .4 ? pale : glass, b.rng() < .4 ? GLOW : 0); } } }
  panel(b, e.f, 8, 11.5, 10, 14, .06, 0x5d666b);
}
// Sunken court between hall and strip with two cooling towers.
{
  up([[UE, 7], [35.2, 7], [35.2, 17.5], [UE, 17.5]], 13, 0x4b7059); panel(b, edge([35.2, 17.5], [35.2, 7]).f, 0, 10.5, 0, 13.5, 0, granite);
  for (const [x, z] of [[20.3, 12.8], [25.8, 13.1]]) { addCyl(x, z, 2.3, 13, 15.6, 0xb5b6b0, 12); addCyl(x, z, 1.5, 15.62, 15.66, 0x4f5659, 12); }
}
function addCyl(x, z, r, y0, y1, hex, n) { const p = [...Array(n)].map((_, i) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)]); if (y1 - y0 > .1) p.forEach((v, i) => panel(b, edge(p[(i + 1) % n], v).f, 0, 2 * r * Math.sin(Math.PI / n), y0, y1, 0, jitter(b, hex, .05))); up(p, y1, hex); }

// Strip building along the plaza under its rounded sea-green roof.
{
  const x1 = 35.2, Z = 37.2; vault([[Z, 12.2, -11.7], [35.6, 14, -12], [32.4, 15.2, -12.5], [26.8, 15.9, -13.2], [22, 16, -8], [17.2, 15.5, -2.2]], x1, 13, k => [0x3f8058, 0x4a8a6b, sea, 0x5f988f, sea][k], granite);
  const f = edge([-11.7, Z], [x1, Z]); panel(b, f.f, 0, f.len, 0, 12.2, 0, granite); bar(b, f.f, -.2, f.len + .2, 11.8, 12.3, 0, .5, 0x3f7a58);
  for (let i = 0; i < 12; i++) { const u = 1 + i * 3.8, lit = i % 3 === 1; panel(b, f.f, u, u + 3, 9.3, 11.4, .04, lit ? pale : jitter(b, glass, .1), lit ? GLOW : 0); panel(b, f.f, u + 1.45, u + 1.55, 9.3, 11.4, .08, frame); bar(b, f.f, u - .1, u + 3.1, 9.1, 9.3, 0, .2, shade(granite, 1.15)); }
  for (const [u, w] of [[13, 1.2], [23, 2.6]]) for (let i = 0; i < 2; i++) { const q = 16.05; addQuad(b, [u + i * 3 - 11, q, 26], [u + i * 3 - 11 + w, q, 26], [u + i * 3 - 11 + w, q + .08, 22.3], [u + i * 3 - 11, q + .08, 22.3], pale); }
}

// Covered white bridge and the low green-roofed link.
{
  addBox(b, -31.9, -29.3, 10.2, 13.2, -32.6, V0 + .1, white, 0, { bottom: true }); for (const s of BOTH) { const e = s < 0 ? edge([-31.9, -32], [-31.9, -11]) : edge([-29.3, -11], [-29.3, -32]); for (let i = 0; i < 6; i++) panel(b, e.f, .5 + i * 3.45, 3.5 + i * 3.45, 11.1, 12.6, .03, glass); }
  for (const z of [-18, -25]) addBox(b, -31, -30.2, 0, 10.2, z - .4, z + .4, granite);
  const P = [[-35.3, -32.3], [2, -35.5], [2, -46.5], [-35.3, -43.4]], y = 12.6; up(P, y, 0x4f8261);
  P.forEach((p, i) => { if (i === 1) return; const e = edge(p, P[(i + 1) % 4]); });
  const south = edge(P[0], P[1]), end = edge(P[3], P[0]), back = edge(P[2], P[3]);
  for (const e of [south, end, back]) { panel(b, e.f, 0, e.len, 0, y, 0, white); bar(b, e.f, -.1, e.len + .1, y, y + .6, -.4, .12, white); }
  for (let i = 0; i < 9; i++) { const u = 1.2 + i * 4; panel(b, south.f, u, u + 3.2, 9.6, 11.4, .04, i % 3 ? glass : pale, i % 3 ? 0 : GLOW); if (i < 5) panel(b, south.f, u, u + 3.2, 5.6, 7.6, .04, glass); }
  signText(b, end.f, '보석판매센터', end.len / 2, 10.2, 1.25, { d: .06, hex: 0x3b4347 }); glaze(end, 1.2, end.len - 1.2, 3.2, 7.2, 5, 1, .6);
}
// Round hall of jewellery shops with a pale flat roof.
{
  const C = [-4, -72], r = 32, n = 20, a0 = -Math.PI / 2 + Math.asin(13 / r), a1 = -Math.PI - Math.atan2(25, 20), P = [];
  for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); P.push([C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]); }
  P.push([-9, -46.4], [2, -46.4], [2, -39], [9.6, -39]); const y = 19.4; up(P, y - .5, 0xb3b3ac);
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], e = edge(p, q), round = i < n;
    panel(b, e.f, 0, e.len, 0, y, 0, round ? jitter(b, white, .03) : white); bar(b, e.f, 0, e.len, y - .5, y + .5, -.5, .15, shade(white, 1.06));
    if (e.len < 8 && !round) return;
    const m = Math.max(1, Math.round(e.len / 5)), w = e.len / m;
    for (let k = 0; k < m; k++) for (const h of [9.6, 14.4]) { if (h < 10 && i < 5) continue; const lit = b.rng() < .3; panel(b, e.f, k * w + .25, (k + 1) * w - .25, h, h + 2.6, .04, lit ? pale : jitter(b, glass, .12), lit ? GLOW : 0); }
  });
  for (const x of [-20.7, -7.9]) { const h = 5.4, z = -73.3, T = [[x - h, y - .5, z + h], [x + h, y - .5, z + h], [x + h, y - .5, z - h], [x - h, y - .5, z - h]], t = [x, y + 2.2, z]; T.forEach((p, i) => { const q = T[(i + 1) % 4]; addTri(b, p, q, t, jitter(b, i % 2 ? 0x9a978c : 0xb0aca0, .05)); addStrut(b, p, q, .2, white); }); }
  addBox(b, -8, -1, y - .5, y + 2.2, -60, -53.5, 0x4d6791); addBox(b, 1, 6.5, y - .5, y + 1.6, -58, -50, 0x9b9d9a); addBox(b, 3, 7, y - .5, y + 1.3, -97, -92, 0x7d8387);
}
await finishModel(b, id, { quantum: .004, fine: 1 });

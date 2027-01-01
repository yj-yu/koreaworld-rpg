// Bangju Church, Seogwipo (Itami Jun): a church shaped like an ark, 52 m long,
// standing in a long pool that runs all round it. Sourced: zinc roof in three
// tones that reflect differently, timber posts every 750 mm, pond all round. The
// plan follows the aerial picture: gabled nave, pool of about 21 x 68 m in steps,
// a low wing crossing the west pool, a pale walk and two footbridges on the east
// side, a glass-roofed light court beside it. Heights, roof curve, water levels
// and fronts are estimated.
// Pivot: middle of the nave, ground y = G; +Z is the prow, looking downhill.
import { BOTH, HUE, addBox, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2010), id = 'seogwipo-bangju-church', G = 8, W1 = G + 2.6, WN = G + 3.5, WS = G + .5, F = W1 + .12, mix = (a, c, t) => a + (c - a) * t;
const zinc = [0x9aa1a5, 0x777f85, 0x555c62], wood = 0x8d6a47, woodDark = 0x5d4530, glass = 0x465a63, water = 0x2c3a41, stone = 0x8d8a83, pale = 0xb9a596;
// Ground relative to the pivot (elevation tiles), u -24..17, v -30..42.
const GU = [-24, -20, -14, -11, -5, 0, 5, 10, 13, 17], GV = [-30, -28, -20, -10, 0, 10, 20, 30, 40, 42], DEM = [[.4, .9, 1.6, 1.9, 2.6, 3.1, 3.6, 4.1, 4.3, 4.5], [.3, .8, 1.5, 1.8, 2.4, 2.9, 3.4, 3.9, 4.1, 4.2], [0, .4, .9, 1.1, 1.5, 1.9, 2.4, 2.9, 3.1, 3.2], [-.5, 0, .4, .5, .7, 1, 1.3, 1.6, 1.7, 1.6], [-1.3, -.9, -.5, -.3, -.1, 0, .1, .1, 0, -.1], [-2.7, -2.3, -1.9, -1.7, -1.4, -1.3, -1.3, -1.4, -1.6, -1.8], [-4.4, -4.1, -3.6, -3.4, -3, -2.7, -2.7, -2.8, -2.9, -3.1], [-5.6, -5.4, -4.9, -4.7, -4.4, -4.2, -4.1, -4, -4, -4], [-6.9, -6.5, -5.9, -5.7, -5.5, -5.4, -5.2, -4.9, -4.8, -4.6], [-7.1, -6.7, -6.1, -5.9, -5.7, -5.6, -5.4, -5.1, -4.9, -4.8]];
const gr = (u, v) => { const k = (A, x) => { x = Math.min(A.at(-1), Math.max(A[0], x)); let i = 0; while (i < A.length - 2 && A[i + 1] < x) i++; return [i, (x - A[i]) / (A[i + 1] - A[i])]; }, [i, s] = k(GU, u), [j, t] = k(GV, v); return G + mix(mix(DEM[j][i], DEM[j][i + 1], s), mix(DEM[j + 1][i], DEM[j + 1][i + 1], s), t); };
const out = (p, q, r, s, c, hex) => { const u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = p.map((w, i) => (w + q[i] + r[i]) / 3 - c[i]); n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? addQuad(b, s, r, q, p, hex) : addQuad(b, p, q, r, s, hex); };
const tri = (p, q, r, c, hex) => { const u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = p.map((w, i) => w - c[i]); n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? addTri(b, p, r, q, hex) : addTri(b, p, q, r, hex); };

// Pool in three levels, dark water, thin stone rim, weirs between the levels.
const PX = [-10.7, 10.2], LV = [[-28.2, -24.6, WN], [-24.6, 20.4, W1], [20.4, 40, WS]];
for (const [z0, z1, y] of LV) {
  addBox(b, PX[0], PX[1], .4, y - .3, z0, z1, 0x55534e, 0); addQuad(b, [PX[0], y, z1], [PX[1], y, z1], [PX[1], y, z0], [PX[0], y, z0], water);
  for (const s of BOTH) { const x = s < 0 ? PX[0] : PX[1], n = Math.max(1, Math.round((z1 - z0) / 7.5)); for (let i = 0; i < n; i++) addBox(b, x - .22, x + .22, y - 1.1, y + .15, mix(z0, z1, i / n) + .02, mix(z0, z1, (i + 1) / n) - .02, jitter(b, stone, .08)); }
  for (let i = 0; i < (z1 - z0) * 1.6; i++) { const s = i % 2 ? 1 : -1, x = (z0 > 20 && z1 > 30 ? mix(-9.6, 8.4, b.rng()) : s * mix(5.4, 8.6, b.rng())) , z = mix(z0 + .3, z1 - .5, b.rng()), l = .5 + b.rng() * 1.1; if (z0 > 20 && z < 29 && Math.abs(x) < 6) continue; addQuad(b, [x, y + .012, z + .05], [x + l, y + .012, z + .05], [x + l, y + .012, z], [x, y + .012, z], 0x51636a); }
}
addBox(b, PX[0], PX[1], WS - .2, W1 + .05, 20.3, 20.75, 0x6d6a63); addBox(b, PX[0], PX[1], W1 - .2, WN + .06, -24.95, -24.5, 0x6d6a63); for (let i = 0; i < 22; i++) { const x = mix(PX[0] + .4, PX[1] - .8, i / 21); if (Math.abs(x) < 5) continue; panel(b, (u, v, d) => [u, v, 20.75 + d], x, x + .55, WS, W1 + .02, .02, jitter(b, 0x66787d, .15)); }
for (const [z, y] of [[-28.2, WN], [40, WS]]) for (let i = 0; i < 3; i++) addBox(b, mix(PX[0] - .22, PX[1] + .22, i / 3), mix(PX[0] - .22, PX[1] + .22, (i + 1) / 3) - .02, y - 1.1, y + .15, z - .22, z + .22, jitter(b, stone, .08));
// Grass bank from the rim down to the slope, basalt kerb wall where it is steep.
{ const lev = v => v < -24.6 ? WN : v < 20.4 ? W1 : WS, edge = (p, dir) => { const y = Math.max(lev(p[1] - .01) - .35, 0), h = Math.max(0, y - gr(p[0] + dir[0] * 2, p[1] + dir[1] * 2)), w = .3 + h * .95; const o = [p[0] + dir[0] * w, 0, p[1] + dir[1] * w]; o[1] = Math.min(y, gr(o[0], o[2]) - .35); return [[p[0], y, p[1]], [mix(p[0], o[0], .45), mix(y, o[1], .38), mix(p[1], o[2], .45)], o]; }, bank = (P, dir) => { for (let i = 0; i + 1 < P.length; i++) { const A = edge(P[i], dir), B = edge(P[i + 1], dir); for (let k = 0; k < 2; k++) out(A[k], B[k], B[k + 1], A[k + 1], [P[i][0] - dir[0] * 3, -20, P[i][1] - dir[1] * 3], jitter(b, k ? 0x6c6a4a : 0x747150, .06)); } };
  const zs = [-28, -20, -12, -4, 4, 12, 20.3]; bank(zs.map(z => [PX[0] - .2, z]), [-1, 0]); bank([20.45, 27, 33, 40].map(z => [PX[0] - .2, z]), [-1, 0]); bank([8.8, 14, 20.3].map(z => [PX[1] + .2, z]), [1, 0]); bank([20.45, 27, 33, 40].map(z => [PX[1] + .2, z]), [1, 0]); bank([-10.9, -4, 3, 10.4].map(x => [x, 40.2]), [0, 1]);
  bank([[-21.05, -.9], [-21.05, 4.7]], [-1, 0]); for (const [z, d] of [[-.95, -1], [4.75, 1]]) bank([[-21, z], [-16, z], [-11, z]], [0, d]); bank([-20, -12, -4, 1.6].map(z => [13.12, z]), [1, 0]); bank([1.6, 6, 11.6].map(z => [16.22, z]), [1, 0]); bank([[10.4, 11.62], [16.2, 11.62]], [0, 1]);
  const corner = (p, d, e) => { const A = edge(p, d), B = edge(p, e), c = [p[0] - (d[0] + e[0]) * 3, -20, p[1] - (d[1] + e[1]) * 3], m = [0, 1, 2].map(k => mix(A[2][k], B[2][k], .5) + (k === 1 ? 0 : k ? (d[1] + e[1]) * .5 : (d[0] + e[0]) * .5)); tri(A[0], A[1], B[1], c, 0x716e4d); out(A[1], B[1], B[2], A[2], c, 0x6b6949); tri(A[2], B[2], m, c, 0x6b6949); };
  for (const s of BOTH) corner([s < 0 ? PX[0] - .2 : PX[1] + .2, 40.1], [s, 0], [0, 1]); for (const [z, d] of [[-.95, -1], [4.75, 1]]) corner([-21.05, z], [-1, 0], [0, d]); corner([16.22, 11.62], [1, 0], [0, 1]); }

// Hull: straight sides, ridge rising to both ends, a raked prow over the water.
const Z0 = -23.8, Z1 = 25.2, EW = 4.75, WL = 3.75;
const eaveY = z => F + 2.75 + .9 * Math.max(0, (z - 4) / 21) ** 2 + .3 * Math.max(0, (-z - 12) / 12) ** 2, ridge = z => F + 6.4 + 2.1 * Math.max(0, (z + 2) / 27) ** 1.7 + .7 * Math.max(0, (-z - 4) / 20) ** 1.6;
const skin = (z, t, s) => { const y0 = eaveY(z), y1 = ridge(z), k = Math.max(0, (z - 17) / (Z1 - 17)); return [s * EW * (1 - t), mix(y0, y1, 1 - (1 - t) ** 1.18), z + 2.7 * t * k]; };
const N = 32, K = 4; let last = 0;
for (const s of BOTH) for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) {
  const z0 = mix(Z0, Z1, i / N), z1 = mix(Z0, Z1, (i + 1) / N), p = skin(z0, k / K, s), q = skin(z1, k / K, s), r = skin(z1, (k + 1) / K, s), t = skin(z0, (k + 1) / K, s), c = [0, F + 2, (z0 + z1) / 2];
  const tone = () => { last = (last + 1 + Math.floor(b.rng() * 2)) % 3; return jitter(b, zinc[last], .06); };
  if ((i + k) % 2) { tri(p, q, r, c, tone()); tri(p, r, t, c, tone()); } else { tri(p, q, t, c, tone()); tri(q, r, t, c, tone()); }
}
for (const s of BOTH) for (let i = 0; i < 16; i++) { const z0 = mix(Z0, Z1, i / 16), z1 = mix(Z0, Z1, (i + 1) / 16), p = skin(z0, 0, s), q = skin(z1, 0, s), low = v => [v[0], v[1] - .2, v[2]], inn = z => [s * WL, eaveY(z) - .1, z]; out(low(p), low(q), q, p, [0, p[1], z0], 0x454b50); out(low(p), low(q), inn(z1), inn(z0), [p[0], p[1] + 5, z0], wood); }
for (let i = 0; i < 12; i++) { const a = skin(mix(Z0, Z1, i / 12), 1, 1), e = skin(mix(Z0, Z1, (i + 1) / 12), 1, 1); addStrut(b, [0, a[1] + .02, a[2]], [0, e[1] + .02, e[2]], .1, 0x6a7177, 0); }
// Plinth just above the water, glass behind timber posts at 750 mm.
addBox(b, -WL - .15, WL + .15, WS - .3, F, Z0 + 1.2, 23.6, 0x6f6c66); 
const cut = (s, z) => s > 0 ? (z > -23 && z < -20.7) || (z > .7 && z < 4) : z > -.9 && z < 4.7;
for (const s of BOTH) {
  for (let i = 0; i < 16; i++) { const z0 = mix(-22.6, 23.4, i / 16), z1 = mix(-22.6, 23.4, (i + 1) / 16), a = WL - .16, m = [0, F, (z0 + z1) / 2]; out([s * a, F, z0], [s * a, F, z1], [s * a, eaveY(z1) - .1, z1], [s * a, eaveY(z0) - .1, z0], m, jitter(b, glass, .16)); out([s * (a + .02), F, z0], [s * (a + .02), F, z1], [s * (a + .02), F + .22, z1], [s * (a + .02), F + .22, z0], m, 0x5a5a56); }
  for (let i = 0; i <= 61; i++) { const z = -22.5 + i * .75; if (cut(s, z)) continue; const y = eaveY(z), h = .045, D = WL + .05, B = WL - .15; out([s * D, F, z - h], [s * D, F, z + h], [s * D, y, z + h], [s * D, y, z - h], [0, F, z], jitter(b, wood, .1)); for (const k of BOTH) out([s * D, F, z + k * h], [s * B, F, z + k * h], [s * B, y, z + k * h], [s * D, y, z + k * h], [s * WL, F, z], shade(woodDark, 1.2)); }
}
// Doors on the two east bridges.
for (const [z, w] of [[-21.9, 1.05], [2.3, 1.3]]) { const f = wallFrame('right', WL - .1); bar(b, f, -z - w - .15, -z + w + .15, F + 2.4, F + 2.6, 0, .5, woodDark); for (const u of [-w, 0, w]) bar(b, f, -z + u - .05, -z + u + .05, F, F + 2.4, 0, .12, 0x3d4447); for (const s of BOTH) bar(b, f, -z + s * .16 - .025, -z + s * .16 + .025, F + .8, F + 1.8, .1, .18, 0xa7a9a6); }
// Glazed gables at both ends, with timber fins up to the roof slope; cross over the road end.
const roofAt = (z, u) => { const t = 1 - Math.abs(u) / EW; return mix(eaveY(z), ridge(z), 1 - (1 - t) ** 1.18) - .16; };
for (const [side, D, Z] of [['back', 22.6, -22.6], ['front', 23.4, 23.4]]) { const f = wallFrame(side, D), z = side === 'back' ? Z : 22;
  for (let i = 0; i < 12; i++) { const a = -WL + i * WL / 6, e = a + WL / 6; addQuad(b, f(a, F, 0), f(e, F, 0), f(e, roofAt(z, e), side === 'front' ? 1 : 0), f(a, roofAt(z, a), side === 'front' ? 1 : 0), jitter(b, glass, .14)); }
  for (let i = 0; i <= 14; i++) { const u = -WL + i * WL / 7, y = roofAt(z, u) - (side === 'back' ? 0 : .15); if (side === 'back') { bar(b, f, u - .05, u + .05, F, y, 0, .3, wood); continue; } for (const k of BOTH) { const q = [f(u + k * .05, F, 0), f(u + k * .05, F, .3), f(u + k * .05, y, 1.3), f(u + k * .05, y, 1)]; out(...q, f(u, F, .1), woodDark); } addQuad(b, f(u - .05, F, .3), f(u + .05, F, .3), f(u + .05, y, 1.3), f(u - .05, y, 1.3), wood); }
  const E = side === 'back' ? Z0 : Z1; for (const s of BOTH) for (let k = 0; k < K; k++) { const p = skin(E, k / K, s), q = skin(E, (k + 1) / K, s), lo = v => [v[0], v[1] - .24, v[2]], bk = v => [v[0], v[1] - (side === 'back' ? .3 : .9), side === 'back' ? -22.5 : 23.5]; out(lo(p), lo(q), q, p, [0, F, 0], 0x454b50); out(lo(p), lo(q), bk(q), bk(p), [p[0], 99, E], wood); }
  if (side === 'back') { bar(b, f, -.07, .07, F + 2.9, F + 6, .32, .42, 0xe0ded6); bar(b, f, -.65, .65, F + 4.95, F + 5.09, .32, .43, 0xe0ded6); } }

// Low wing across the west pool: timber slats, pale ribbed metal roof.
{ const [x0, x1, z0, z1] = [-21, -3.7, -.9, 4.7], h = 3.05, y = F + h; addBox(b, x0, -10.8, .2, F, z0, z1, 0x6f6c66); addBox(b, -10.8, x1, W1 - .1, F, z0, z1, 0x6f6c66); addBox(b, x0 + .1, x1, F, y, z0 + .1, z1 - .1, glass);
  addBox(b, x0 - .5, x1, y - .1, y + .25, z0 - .5, z1 + .5, 0x666d72, 0, { bottom: true }); const n = 22; for (let i = 0; i < n; i++) { const a = mix(x0 - .5, x1, i / n), e = mix(x0 - .5, x1, (i + 1) / n), m = (z0 + z1) / 2; addQuad(b, [a + .06, y + .26, z1 + .5], [e - .06, y + .26, z1 + .5], [e - .06, y + .5, m], [a + .06, y + .5, m], i % 2 ? 0xa3a9ac : 0x959ca0); addQuad(b, [a + .06, y + .5, m], [e - .06, y + .5, m], [e - .06, y + .26, z0 - .5], [a + .06, y + .26, z0 - .5], i % 2 ? 0x959ca0 : 0xa3a9ac); } tri([x0 - .5, y + .25, z0 - .5], [x0 - .5, y + .25, z1 + .5], [x0 - .5, y + .5, 1.9], [0, y, 1.9], 0x666d72);
  for (const [side, D, a, e] of [['left', 20.9, z0, z1], ['front', z1 - .1, x0, -4.4], ['back', .8, 4.4, -x0]]) { const f = wallFrame(side, D), q = Math.round((e - a) / .75); for (let i = 0; i <= q; i++) bar(b, f, mix(a, e, i / q) - .05, mix(a, e, i / q) + .05, F, y - .1, 0, .16, jitter(b, wood, .1)); panel(b, f, a, e, F, F + .4, .02, 0x7d7a73); panel(b, f, a, e, F + 2.35, F + 2.5, .03, woodDark); } }

// Pale walk along the east pool, bridges to the doors, light court, seats.
const slabs = (x0, x1, z0, z1, n, m, low = W1 + .16) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = mix(x0, x1, i / n) + .02, e = mix(x0, x1, (i + 1) / n) - .02, c = mix(z0, z1, j / m) + .02, d = mix(z0, z1, (j + 1) / m) - .02, y = q => Math.max(low, gr((a + e) / 2, q) + .1); addQuad(b, [a, y(d), d], [e, y(d), d], [e, y(c), c], [a, y(c), c], jitter(b, pale, .07)); } };
slabs(10.45, 13.1, -27.6, 9, 2, 22); slabs(8, 10.45, -24.4, -20, 1, 2, W1 + .3); addBox(b, 3.9, 10.4, W1 - .3, W1 + .13, -23.4, -20.6, 0x9d8d80); slabs(3.9, 10.4, -23.4, -20.6, 4, 2); addBox(b, 3.9, 10.4, W1 - .3, W1 + .13, .8, 4, 0x9d8d80); slabs(3.9, 10.4, .8, 4, 4, 2);
addBox(b, 10.4, 13.1, .5, W1 + .1, -20, 9, 0x77736b); slabs(-7, 8, -29.6, -28.5, 8, 1, 0);
{ const [x0, x1, z0, z1] = [13.1, 16.2, 1.6, 11.6], y = W1 + .1; addBox(b, x0, x1, 1, y, z0, z1, 0x7a766f); for (const [a, e, c, d] of [[x0, x0 + .3, z0, z1], [x1 - .3, x1, z0, z1], [x0, x1, z0, z0 + .3], [x0, x1, z1 - .3, z1]]) addBox(b, a, e, y, y + .5, c, d, 0xa39c90); for (let i = 0; i < 5; i++) addQuad(b, [x0 + .3, y + .38, mix(z0 + .3, z1 - .3, (i + 1) / 5) - .06], [x1 - .3, y + .38, mix(z0 + .3, z1 - .3, (i + 1) / 5) - .06], [x1 - .3, y + .38, mix(z0 + .3, z1 - .3, i / 5)], [x0 + .3, y + .38, mix(z0 + .3, z1 - .3, i / 5)], jitter(b, 0x5b8193, .1)); }
{ const x = 13, z = 15.5, y = gr(x, z); addBox(b, x - 1.6, x + 1.6, y - .4, y + .45, z - .3, z + .3, 0xa8a297); addBox(b, x - .6, x + .6, y - .4, y + .75, z + 1.2, z + 2.4, 0xa8a297); }
// Name wall facing the car park.
{ const x = -15, z = -28, y = gr(x, z); addBox(b, x - 2.4, x + 2.4, y - 1, y + 1.35, z, z + .35, 0x9b978d, 0); signText(b, wallFrame('back', -z), '방주교회', -x, y + .42, .62, { d: .02, hex: 0x2f3234, bucket: 0 }); }
await finishModel(b, id, { quantum: .002, fine: .5 });

// Visitor centre of Dadohaehaesang National Park at the Gugyedeung pebble beach,
// Wando (Gugyedeung-gil 48). Rebuilt from the satellite picture: a white three
// storey bar 31 m long with a lower strip on the car park side that makes the
// plan an L, a dark green roof carrying solar panels and a plant room behind a
// broad white parapet, an outside stair at the east end, and on the sea side a
// fan-shaped deck with a curved white wall and a paved court. Height comes from
// the shadow; windows, materials, doors, signs and storeys are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(48, [.6, .52, .34]), id = 'npark-dadohaehaesang-wando', G = 2.4;
const white = 0xcfcdc6, frame = 0x53595c, glass = 0x415a66, wood = 0x8d6747, slab = 0xa8a499, dark = 0x3f4345, roofc = 0x3f6157;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return [l, (u, y, d = 0) => [p[0] + tx * u - tz * d, y, p[1] + tz * u + tx * d]]; };
const post = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .86)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .86)); };
// Flat plate of any outline, cut in strips; down turns it into a ceiling.
const plate = (pts, y, hex, down = false) => {
  const xs = [...new Set(pts.map(p => +p[0].toFixed(3)))].sort((a, c) => a - c);
  for (let i = 1; i < xs.length; i++) {
    const [x0, x1] = [xs[i - 1], xs[i]], m = (x0 + x1) / 2, z = []; if (x1 - x0 < .01) continue;
    pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; if ((p[0] - m) * (q[0] - m) < 0) { const at = x => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); z.push([at(x0), at(x1), at(m)]); } });
    z.sort((a, c) => a[2] - c[2]);
    for (let k = 0; k + 1 < z.length; k += 2) { const v = [[x0, y, z[k + 1][0]], [x1, y, z[k + 1][1]], [x1, y, z[k][1]], [x0, y, z[k][0]]]; addQuad(b, ...(down ? v.reverse() : v), hex); }
  }
};
const grow = (P, d) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, m = n(a, p), o = n(p, c), k = d / Math.max(.5, 1 + m[0] * o[0] + m[1] * o[1]); return [p[0] + (m[0] + o[0]) * k, p[1] + (m[1] + o[1]) * k]; });
// Wall faced with beach pebbles: rounded stones in uneven courses.
function pebbles(f, u0, u1, y0, y1, r = .24, d = .03) {
  panel(b, f, u0, u1, y0, y1, 0, 0x62645f); const n = Math.max(1, Math.round((u1 - u0) / r / 2.15)), m = Math.max(1, Math.round((y1 - y0) / r / 1.5)), w = (u1 - u0) / n, h = (y1 - y0) / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n - j % 2; i++) { const u = u0 + (i + .5 + (j % 2) / 2) * w, y = y0 + (j + .44 + b.rng() * .12) * h, a = w * (.36 + b.rng() * .13), c = h * (.36 + b.rng() * .12), hex = jitter(b, [0x74797b, 0x666b6c, 0x86847d, 0x5d6468][Math.floor(b.rng() * 4)], .1); addQuad(b, f(u - a * .55, y - c, d), f(u + a * .55, y - c, d), f(u + a, y - c * .1, d), f(u - a, y + c * .1, d), hex); addQuad(b, f(u - a, y + c * .1, d), f(u + a, y - c * .1, d), f(u + a * .5, y + c, d), f(u - a * .6, y + c, d), hex); }
}
function glazing(f, u0, u1, ys, step, { lit = .5, fin = 0, hex = frame } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) for (let k = 0; k + 1 < ys.length; k++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, ys[k], ys[k + 1], 0, on ? shade(0x72898c, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= n; i++) post(f, u0 + i * w - .035, u0 + i * w + .035, ys[0], ys.at(-1), 0, .08, hex);
  for (const y of ys) bar(b, f, u0, u1, y - .035, y + .035, 0, .06, hex);
  if (fin) for (let i = 0; i <= n; i++) post(f, u0 + i * w - .05, u0 + i * w + .05, ys[0] - .1, ys.at(-1), .1, fin, wood);
}


// Model frame while drawing: x along the bar to the east-south-east, z to the sea.
// The whole is turned half round at the end so that +z is the car park side.
const F = G + .55, L1 = F + 4.1, L2 = F + 8, L3 = F + 12, X0 = -15.5, X1 = 15.5, Z0 = -5.4, Z1 = 5.4, S = -3.6, N = -2.5; // S: where the low strip starts, N: its upper wall
const mix = (a, c, t) => a + (c - a) * t;
const site = ([x, z]) => { const c = Math.cos(-.356), s = Math.sin(-.356); x -= 10; z -= 2; return [x * c - z * s, x * s + z * c]; }; // metres east and south of the old pin
// A white panelled wall with a row of windows a storey.
function wall(p, q, floors, { win = 3.1, skip = () => false, fins = false, sill = 1, head = .55 } = {}) {
  const [l, f] = edge(p, q);
  for (const [y0, y1] of floors) { const n = Math.max(1, Math.round(l / win)), w = l / n, a = y0 + sill, c = y1 - head;
    for (let i = 0; i < n; i++) { const u = i * w, no = skip(i, n, y0); if (no) { for (let k = 0; k < 3; k++) panel(b, f, u + .012, u + w - .012, mix(y0, y1, k / 3) + .012, mix(y0, y1, (k + 1) / 3) - .012, 0, jitter(b, white, .03)); continue; }
      panel(b, f, u + .012, u + w - .012, y0, a, 0, jitter(b, white, .03)); panel(b, f, u + .012, u + w - .012, c, y1 - .012, 0, jitter(b, white, .03)); for (const [e, g] of [[u, u + .22], [u + w - .22, u + w]]) panel(b, f, e, g, a, c, 0, white);
      const on = b.rng() < .45; panel(b, f, u + .22, u + w - .22, a, c, -.16, on ? shade(0x72898c, .85 + b.rng() * .25) : jitter(b, glass, .14), on ? GLOW : 0); addQuad(b, f(u + .22, a, 0), f(u + w - .22, a, 0), f(u + w - .22, a, -.16), f(u + .22, a, -.16), shade(slab, 1.1)); addQuad(b, f(u + .22, c, -.16), f(u + w - .22, c, -.16), f(u + w - .22, c, 0), f(u + .22, c, 0), shade(white, .7)); for (const e of [u + .22, u + w / 2, u + w - .22]) panel(b, f, e - .035, e + .035, a, c, -.12, frame); panel(b, f, u + .22, u + w - .22, a + .75, a + .81, -.12, frame);
      if (fins) for (let k = 1; k < 5; k++) post(f, u + k * w / 5 - .04, u + k * w / 5 + .04, a - .1, c + .1, 0, .24, wood); } }
  panel(b, f, 0, l, floors[0][0], floors.at(-1)[1], -.2, dark); if (floors[0][0] === F) panel(b, f, 0, l, 0, F, .03, shade(slab, .8)); return [l, f];
}
const up = [[L1, L2], [L2, L3]], full = [[F, L1], ...up];
// Sea side: glazed ground floor behind white piers, timber fins above.
{ const [l, f] = edge([X0, Z1], [X1, Z1]), n = 10, w = l / n; panel(b, f, 0, l, 0, F, .03, shade(slab, .8)); for (let i = 0; i < n; i++) { const u = i * w; if (i > 1) glazing((x, y, d) => f(x, y, d - .5), u + .3, u + w - .3, [F + .02, F + 2.7, L1 - .55], 1.25, { lit: .55 }); else pebbles((x, y, d) => f(x, y, d - .1), u + .3, u + w - .3, F, L1 - .55, .2); for (const e of [u, u + w]) post(f, Math.max(0, e - .3), Math.min(l, e + .3), F, L1 - .5, -.5, 0, white); panel(b, f, u, u + w, L1 - .55, L1, 0, white); addQuad(b, f(u, F, 0), f(u + w, F, 0), f(u + w, F, -.5), f(u, F, -.5), slab); addQuad(b, f(u, L1 - .55, -.5), f(u + w, L1 - .55, -.5), f(u + w, L1 - .55, 0), f(u, L1 - .55, 0), shade(white, .7)); }
  wall([X0, Z1], [X1, Z1], up, { fins: true, sill: .9 }); }
wall([X0, Z0], [X0, Z1], full, { win: 2.7, skip: i => i === 0 || i === 3 });
wall([S, Z0], [X0, Z0], full, { win: 2.9, skip: (i, n, y) => i === 0 && y > F });
wall([S, N], [S, Z0], [[L2, L3]], { win: 2.9, skip: () => true });
wall([X1, N], [S, N], [[L2, L3]], { win: 3.2 });
wall([X1, Z1], [X1, N], full, { win: 2.6, skip: i => i === 2 });
wall([X1, N], [X1, Z0], [[F, L1], [L1, L2]], { win: 2.9, skip: () => true });
{ // Car park side of the low strip with the doors at its east end
  const [l, f] = edge([X1, Z0], [S, Z0]); wall([X1, Z0], [S, Z0], [[L1, L2]], { win: 3.2 }); panel(b, f, 0, l, 0, F, .03, shade(slab, .8)); glazing((u, y, d) => f(u, y, d - .3), 1.2, 8.4, [F + .02, F + 2.6, L1 - .5], 1.2, { lit: .75 }); for (const [a, c] of [[0, 1.2], [8.4, 9.2]]) panel(b, f, a, c, F, L1, 0, white); panel(b, f, 1.2, 8.4, L1 - .5, L1, 0, white); addQuad(b, f(1.2, F, 0), f(8.4, F, 0), f(8.4, F, -.3), f(1.2, F, -.3), slab); pebbles(f, 9.2, l, F, L1 - .02, .2);
  for (const u of [4.75, 4.95]) post(f, u - .02, u + .02, F + .8, F + 1.6, -.25, -.12, 0xa3a7a6);
  bar(b, f, .6, 9, F + 3.05, F + 3.3, 0, 2.6, dark); addQuad(b, f(9, F + 3.04, 0), f(.6, F + 3.04, 0), f(.6, F + 3.04, 2.6), f(9, F + 3.04, 2.6), 0x9b7a59); for (const u of [1, 8.6]) post(f, u - .08, u + .08, 0, F + 3.05, 2.2, 2.36, frame);
  bar(b, f, .6, 9, 0, F, 0, 2.9, slab); for (let i = 1; i < 4; i++) bar(b, f, 1.4, 8.2, 0, F - i * .16, 2.9 + (i - 1) * .34, 2.9 + i * .34, i % 2 ? 0x9d998f : 0x949086);
  bar(b, f, 9.7, 17.7, L1 + .15, L1 + .85, 0, .05, white); signText(b, f, '다도해해상국립공원', 13.8, F + 3.02, .7, { d: .12, hex: 0xe6e2d4, gap: .1, w: .13 }); signText(b, f, '완도 탐방안내소', 13.8, F + 2.1, .52, { d: .12, hex: 0xe6e2d4, gap: .12 }); }
// Parapets, roofs, solar panels and the plant room.
const parapet = (P, y, t = .55, h = .95) => P.forEach((p, i) => { const q = P[(i + 1) % P.length], [l, f] = edge(p, q); panel(b, f, -.12, l + .12, y - .05, y + h, .12, jitter(b, white, .03)); addQuad(b, f(-.12, y + h, .12), f(l + .12, y + h, .12), f(l - t, y + h, -t), f(t, y + h, -t), shade(white, 1.08)); addQuad(b, f(l - t, y + .1, -t), f(t, y + .1, -t), f(t, y + h, -t), f(l - t, y + h, -t), shade(white, .85)); addQuad(b, f(-.12, y - .05, 0), f(l + .12, y - .05, 0), f(l + .12, y - .05, .12), f(-.12, y - .05, .12), shade(white, .6)); });
{ const P = [[X0, Z1], [X1, Z1], [X1, N], [S, N], [S, Z0], [X0, Z0]], Q = [[S, N], [X1, N], [X1, Z0], [S, Z0]]; plate(P, L3 + .15, roofc); parapet(P, L3); plate(Q, L2 + .12, 0x4a6a5f); Q.slice(1).forEach((p, i) => { const q = Q[(i + 2) % 4]; if (i > 1) return; const [l, f] = edge(p, q); panel(b, f, -.1, l + .1, L2 - .05, L2 + .7, .1, white); addQuad(b, f(-.1, L2 + .7, .1), f(l + .1, L2 + .7, .1), f(l, L2 + .7, -.35), f(0, L2 + .7, -.35), shade(white, 1.08)); addQuad(b, f(l, L2 + .1, -.35), f(0, L2 + .1, -.35), f(0, L2 + .7, -.35), f(l, L2 + .7, -.35), shade(white, .85)); });
  const y = L3 + .4; for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const x = -6.6 + i * 1.6, z = 4.3 - r * 1.5; if (r === 3 && x < 3.4) continue; addQuad(b, [x, y, z], [x + 1.5, y, z], [x + 1.5, y + .5, z - 1.15], [x, y + .5, z - 1.15], jitter(b, 0x2c4152, .12)); if (i % 13 === 12 || !i) void 0; } for (let r = 0; r < 4; r++) { const z = 4.3 - r * 1.5, x = r === 3 ? 4.6 : -6.6; addQuad(b, [14.1, L3 + .15, z - 1.17], [x, L3 + .15, z - 1.17], [x, y + .5, z - 1.17], [14.1, y + .5, z - 1.17], 0x7d8487); }
  addBox(b, -1, 2, L3 + .1, L3 + 2.5, -1.95, .05, 0xc2c0b9); addBox(b, -1.15, 2.15, L3 + 2.5, L3 + 2.68, -2.1, .2, 0xd4d2cb); for (const [x, z] of [[-9, -3], [-11.5, -3], [-12.6, 2.6]]) { addBox(b, x - .8, x + .8, L3 + .1, L3 + 1.2, z - .5, z + .5, 0x9a9f9f); panel(b, (u, h, d) => [x + u, h, z + .51 + d], -.65, .65, L3 + .3, L3 + 1.05, 0, 0x565c5e); } }
// Outside stair at the east end, between white walls.
{ const x0 = X1, x1 = X1 + 2.9, z0 = -2.4, z1 = 5.2; for (const x of [x1 - .2, x0 + 1.35]) addBox(b, x, x + .2, 0, L1 + 1, z0, z1, jitter(b, white, .03)); addBox(b, x0, x1, 0, L1 + 1, z0 - .2, z0, white); addBox(b, x0, x1, L1 - .2, L1, z0, z0 + 1.6, slab); const n = 11; for (let i = 0; i < n; i++) addBox(b, x0 + 1.55, x1 - .2, 0, L1 - .12 - i * (L1 - F) / n, z0 + 1.6 + i * .52, z0 + 2.12 + i * .52, i % 2 ? 0xa19d93 : 0x97938a); addBox(b, x0, x0 + 1.4, 0, L1 - .02, z0 + 1.6, z1, 0xbdbbb4); addBox(b, x0 - .02, x1 + .15, L1 + 3, L1 + 3.15, z0 - .3, z1 + .3, 0xbfc1be, 0, { bottom: true }); for (const z of [z0, z1]) addBox(b, x1 - .16, x1 - .04, L1 + .9, L1 + 3, z - .06, z + .06, frame); }
// Sea side: fan-shaped deck, curved white wall with its path, paved court.
{ const E = F - .12, inn = [[-27.3, 3.8], [-19, 4.6], [-11.4, 5.4], [.4, 6.4]].map(site), out = [[-23.8, 8.6], [-15.9, 13.6], [-9.5, 17.2], [.2, 18.6]].map(site), at = (K, t) => { const s = Math.min(2.9999, t * 3), i = Math.floor(s), f = s - i; return [mix(K[i][0], K[i + 1][0], f), mix(K[i][1], K[i + 1][1], f)]; };
  const n = 26, m = 5; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const g = (t, v) => { const p = at(inn, t), q = at(out, t); return [mix(p[0], q[0], v), E, mix(p[1], q[1], v)]; }, a = i / n, c = (i + .9) / n; addQuad(b, g(a, (j + 1) / m), g(c, (j + 1) / m), g(c, j / m), g(a, j / m), jitter(b, j === m - 1 ? 0x77756b : 0xb09f86, .05)); }
  plate([...inn, ...[...out].reverse()], E - .03, 0x6b604f); { const p = [...inn].reverse(); for (let i = 0; i < 3; i++) { const [l, f] = edge(p[i], p[i + 1]); panel(b, f, 0, l, 0, E, 0, 0x8f8b80); } const [l, f] = edge(p[3], out[0]); panel(b, f, 0, l, 0, E, 0, 0x8f8b80); }
  const W = [...out].map((p, i) => { const q = site([[-24.6, 9.8], [-16.4, 14.8], [-10, 18.6], [.4, 20]][i]); return [p, q]; }); for (let i = 0; i < 3; i++) { const [l, f] = edge(W[i][0], W[i + 1][0]), [k, g] = edge(W[i][1], W[i + 1][1]), h = E + 1; panel(b, f, 0, l, 0, h, .3, jitter(b, white, .03)); panel(b, (u, y, d) => f(l - u, y, -d), 0, l, E, h, 0, shade(white, .92)); addQuad(b, f(0, h, .3), f(l, h, .3), f(l, h, 0), f(0, h, 0), shade(white, 1.08)); addQuad(b, [W[i][1][0], G + .12, W[i][1][1]], [W[i + 1][1][0], G + .3, W[i + 1][1][1]], [W[i + 1][0][0], G + .3, W[i + 1][0][1]], [W[i][0][0], G + .12, W[i][0][1]], 0xbcb8ae); panel(b, g, 0, k, 0, G + .3, 0, 0x9a968c); const t = Math.round(l / 1.9); for (let j = 0; j <= t; j++) addStrut(b, f(j * l / t, h, .15), f(j * l / t, h + .5, .15), .025, frame); addStrut(b, f(0, h + .5, .15), f(l, h + .5, .15), .035, wood); }
  const C = [[.4, 6.4], [.3, 19.4], [5.7, 17.8], [7.9, 8.4]].map(site); plate(C, E + .02, 0xb3aa9a); C.forEach((p, i) => { if (i === 3) return; const [l, f] = edge(p, C[i + 1]); panel(b, f, 0, l, 0, E + .02, 0, 0x8f8b80); }); const [l, f] = edge(C[1], C[2]); for (let i = 1; i < 3; i++) bar(b, f, .6, l - .6, 0, E - i * .16, (i - 1) * .35, i * .35, 0x9d998f);
  // A plain block bench and a trail board on the court.
  const [x, z] = site([3.4, 11.6]); addBox(b, x - .35, x + .35, E, E + .5, z - 1.4, z + 1.4, 0x8a857a); const [p, q] = [x - .2, z + 4.4], g = (u, y, d = 0) => [p + u, E + y, q + d]; for (const s of BOTH) addBox(b, p + s * 1.3 - .07, p + s * 1.3 + .07, E, E + 2.1, q - .07, q + .07, 0x5d4433); for (const k of [1, -1]) { const h = (u, y, d = 0) => g(u * k, y, d * k); bar(b, h, -1.35, 1.35, .75, 2, -.02, .05, 0x5e4635); panel(b, h, -1.2, 1.2, .85, 1.6, .06, 0x9fb0ac); panel(b, h, -.9, .5, 1, 1.4, .065, 0x6a7d57); signText(b, h, '정도리 구계등', 0, 1.68, .22, { d: .065, hex: 0xe5dcc3, gap: .12 }); } }
// Half turn: +z becomes the car park side.
for (const k of b.buckets) for (const a of [k.pos, k.norm]) for (let i = 0; i < a.length; i += 3) { a[i] = -a[i]; a[i + 2] = -a[i + 2]; }
await finishModel(b, id, { fine: .8, quantum: .002 });

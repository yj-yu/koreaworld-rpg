// Dongmun Traditional Market, Jeju: the white covered lanes seen from the air,
// about 260 m of arcade over the real alleys (a long main lane, a branch to the
// main road, two short southern stubs and the south-western lane), with name
// gates at the street ends and stalls between the posts. The shops behind are
// the ordinary mapped buildings. Lanes follow the mapped alleys, in world axes
// (x east, z south); floor levels follow the terrain. Section, posts, gates,
// stalls and signs are estimates. Ground at the pivot is y = 4.1.
import { writeFileSync } from 'node:fs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { hareubang } from './lib/jeju-kit.mjs';

const b = startModel(1945, [.72, .56, .34]), id = 'jeju-dongmun-market', X0 = -1.7, Z0 = -30.2, Y0 = 6;
const skin = 0xd4d7d3, steel = 0xb9bfbd, post = 0x7d8788, dark = 0x4a4f52, coll = [];
// a, c: lane ends from the old pivot; w: half width; off: shift to the right hand
// side of a -> c; h: eave height; g: terrain level at equal steps along the lane.
const lanes = {
  main: { a: [46.5, -56.3], c: [-93, 19.9], w: 3.45, off: .55, h: 6.3, g: [11.5, 11.1, 10.7, 10.3, 10.05, 10, 10.3, 10.8, 11, 10.8, 10.2, 9.7, 9.35, 9.3, 9.1, 9.1, 9.3] },
  north: { a: [-38.4, -74.2], c: [-4.4, -34], w: 2.5, off: 0, h: 5.7, g: [7.3, 8.4, 9.3, 9.8, 10.1, 10.3, 10.2] },
  stub1: { a: [.4, -26.4], c: [9.4, 0], w: 2.8, off: -1, h: 5.4, g: [10.1, 10.1, 10.3, 10.6, 11.1] },
  stub2: { a: [-30.2, -11], c: [-23.6, 8], w: 2.4, off: 0, h: 5.4, g: [10.9, 11, 11.1, 11.4] },
  south: { a: [-92.6, 24.4], c: [-82.6, 56.9], w: 3.1, off: 0, h: 5.9, g: [9.6, 10, 10.5, 11.1, 11.9] },
};
const words = ['과일', '건어물', '한과', '수산', '감귤', '반찬', '떡', '옥돔', '갈치', '오메기떡', '채소', '분식'];
const goods = [[0xc97a25, 0xb9681f], [0xa7adac, 0x8d989d], [0xc9b98f, 0xa8543a], [0x6f8c4c, 0x9aa35c], [0xd0a04c, 0xa87f70], [0x7a4a3a, 0xc58d6c]];
let shop = 0;
for (const [key, L] of Object.entries(lanes)) {
  const ax = L.a[0] - X0, az = L.a[1] - Z0, len = Math.hypot(L.c[0] - L.a[0], L.c[1] - L.a[1]), dx = (L.c[0] - L.a[0]) / len, dz = (L.c[1] - L.a[1]) / len;
  const ox = ax - dz * L.off, oz = az + dx * L.off, gl = s => { const t = Math.max(0, Math.min(.9999, s / len)) * (L.g.length - 1), i = Math.floor(t); return L.g[i] + (L.g[i + 1] - L.g[i]) * (t - i) - Y0; };
  const at = (s, v, y) => [ox + dx * s - dz * v, y, oz + dz * s + dx * v]; // v to the right of the walk
  Object.assign(L, { len, dx, dz, at, gl });
  const n = Math.round(len / 5), d = len / n, seg = 5, rise = L.w * .42;
  const arch = (i, k, up = 0, wide = 0) => { const a = Math.PI * (.09 + .82 * k / seg), y = Math.sin(a) - Math.sin(Math.PI * .09); return at(i * d, -Math.cos(a) / Math.cos(Math.PI * .09) * (L.w + wide), gl(i * d) + L.h + y * rise + up); };
  // White vaulted skin, its raised ridge vent, ribs, eave gutters and tie rods.
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < seg; k++) addQuad(b, arch(i, k, 0, .15), arch(i, k + 1, 0, .15), arch(i + 1, k + 1, 0, .15), arch(i + 1, k, 0, .15), jitter(b, skin, .035));
    const r = (s, v, y) => at(s, v, gl(s) + L.h + rise * .72 + y), s0 = i * d + .25, s1 = s0 + d - .5;
    for (const k of BOTH) addQuad(b, r(s0, k * .62, .2), r(s1, k * .62, .2), r(s1, 0, .55), r(s0, 0, .55), 0xc3c9c8);
    for (const k of BOTH) { const e = k < 0 ? 0 : seg; addQuad(b, arch(i, e, -.16, .2), arch(i + 1, e, -.16, .2), arch(i + 1, e, .1, .2), arch(i, e, .1, .2), 0xa9b0af); addQuad(b, r(s0, k * .6, -.1), r(s1, k * .6, -.1), r(s1, k * .6, .2), r(s0, k * .6, .2), 0x7f8887); }
  }
  for (let i = 0; i <= n; i++) {
    const s = i * d, g = gl(s), big = i % 2 === 0;
    for (let k = 0; k < seg; k++) if (big) addStrut(b, arch(i, k, -.07), arch(i, k + 1, -.07), .07, steel); else { const p = arch(i, k, -.05), q = arch(i, k + 1, -.05), w = v => [v[0] + dx * .1, v[1], v[2] + dz * .1]; addQuad(b, p, q, w(q), w(p), steel); }
    for (const k of BOTH) {
      const p = at(s, k * (L.w - .12), 0);
      if (big) addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g - 1.2, y1: g + L.h + .05, r0: .13, r1: .11, sides: 5, hex: post });
    }
    if (big) { addStrut(b, at(s, -L.w + .1, g + L.h), at(s, L.w - .1, g + L.h), .035, steel); const y = g + L.h - .5; const p = at(s, 0, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y - .28, y1: y, r0: .26, r1: .1, sides: 4, hex: 0xffe7b4, bucket: GLOW, capBot: true }); }
  }
  // Stalls outside the walking lane, between the posts, on the clear sides.
  for (const k of BOTH) for (let i = 0; i < n; i++) {
    if (key === 'north' || key === 'stub2' || (key === 'stub1' && k > 0) || (key === 'south' && k < 0)) continue;
    const s = (i + .5) * d, p = at(s, k * L.w, 0);
    let clear = i > 0 && i < n - 1;
    for (const M of Object.values(lanes)) if (M !== L && M.at) for (let q = 0; q <= M.len; q += 2) { const m = M.at(q, 0, 0); if (Math.hypot(m[0] - p[0], m[2] - p[2]) < 4.6) clear = false; }
    if (key === 'main') for (const M of ['north', 'stub1', 'stub2', 'south']) for (const e of ['a', 'c']) if (Math.hypot(lanes[M][e][0] - X0 - p[0], lanes[M][e][1] - Z0 - p[2]) < 6.2) clear = false;
    if (!clear) continue;
    const g = Math.min(gl(s - 2), gl(s + 2)), f = (u, y, q = 0) => at(s - k * u, k * (L.w - q), g + y), W = d / 2 - .22, c = goods[shop % 6], deep = k > 0 || key !== 'main' ? 1.15 : .75;
    // Counter with sloping trays and heaps, lit back shelf, sign band, striped awning.
    const body = [0x6d6256, 0x6c7f86, 0x77736c][shop % 3];
    panel(b, f, -W, W, -.5, .72, -.02, body); addQuad(b, f(-W, .72, -.02), f(W, .72, -.02), f(W, 1.06, -deep), f(-W, 1.06, -deep), shade(body, .7));
    for (const u of BOTH) addQuad(b, f(u * W, -.5, -.02), f(u * W, -.5, -deep), f(u * W, 1.06, -deep), f(u * W, .72, -.02), shade(body, .85));
    for (let j = 0; j < 3; j++) { const u0 = -W + j * W / 1.5 + .05, u1 = u0 + W / 1.5 - .1, m = (u0 + u1) / 2, h = jitter(b, c[j % 2], .15), o = jitter(b, c[(j + 1) % 2], .15), q0 = -.05, q1 = -deep + .12, q = (q0 + q1) / 2; // a heap is a low ridge
      addQuad(b, f(u0, .74, q0), f(m, .76, q0), f(m, 1.12, q), f(u0, 1.02, q), h); addQuad(b, f(m, .76, q0), f(u1, .74, q0), f(u1, 1.02, q), f(m, 1.12, q), shade(c[j % 2], .8));
      addQuad(b, f(u0, 1.0, q), f(u1, 1.0, q), f(u1, 1.3, q1), f(u0, 1.3, q1), o); }
    panel(b, f, -W, W, 1.06, 2.95, -deep, 0x8c7c62); panel(b, f, -W + .1, W - .1, 2.2, 2.4, -deep + .03, 0xfff0cc, GLOW);
    for (let j = 0; j < 3; j++) panel(b, f, -W + .1 + j * W * .65, -W + .1 + j * W * .65 + W * .5, 1.42, 1.72 + (j % 3) * .12, -deep + .05, jitter(b, [0xa8543a, 0xc9b98f, 0x5e7a55, 0xc08a35, 0x5e7488][(j + shop) % 5], .12));
    const col = [0x2f5b63, 0x8a4630, 0x3f6a4d, 0x355178, 0x9a6a2c][shop % 5];
    panel(b, f, -W, W, 2.95, 3.7, -.06, col); panel(b, (u, y, q) => f(-u, y, -.24 - q), -W, W, 2.95, 3.7, 0, 0x6d7476); addQuad(b, f(-W, 3.7, -.06), f(W, 3.7, -.06), f(W, 3.7, -.24), f(-W, 3.7, -.24), 0x8d9594);
    for (const u of BOTH) panel(b, f, u * (W - .05) - .05, u * (W - .05) + .05, .7, 2.95, -.12, 0x6b6f70);
    if (shop % 7 === 1) signText(b, f, words[Math.floor(shop / 7) % words.length], 0, 3.1, .46, { d: -.045, hex: 0xf1ead2, bucket: GLOW });
    for (let j = 0; j < 5; j++) { const u0 = -W + j * W / 2.5, u1 = u0 + W / 2.5; addQuad(b, f(u0, 2.42, .55), f(u1, 2.42, .55), f(u1, 2.95, -.05), f(u0, 2.95, -.05), j % 2 ? 0xd2c8b4 : shade(col, 1.5)); }
    const [x, , z] = at(s, k * (L.w + deep / 2), 0); L.boxes = [...(L.boxes || []), [x, z, W, deep / 2, g + 1.1]];
    shop++;
  }
  // Collision: posts and counters, and the vault as a high slab.
  const ry = Math.atan2(-dz, dx), cs = Math.cos(ry), sn = Math.sin(ry), add = (x, z, hx, hz, top, low) => { const u = x * cs - z * sn, v = x * sn + z * cs, r = q => +q.toFixed(2); coll.push([r(u - hx), r(u + hx), r(v - hz), r(v + hz), r(top), +ry.toFixed(4), ...(low ? [r(low)] : [])]); };
  for (let i = 0; i <= n; i += 2) for (const k of BOTH) { const p = at(i * d, k * (L.w - .12), 0); add(p[0], p[2], .13, .13, gl(i * d) + L.h); }
  for (const q of L.boxes || []) add(...q);
  for (let i = 0; i < n; i += 4) { const m = Math.min(n, i + 4), s = (i + m) / 2 * d, p = at(s, 0, 0), y = [gl(i * d), gl(s), gl(m * d)]; add(p[0], p[2], (m - i) * d / 2, L.w + .1, Math.max(...y) + L.h + rise * .7, Math.min(...y) + L.h - .05); }
}

// Name gates: two round posts, a bowed board on a truss, three tangerines.
function gate(L, end, text, { size = .9, stone = true, half = L.w + .9, fruit = true } = {}) {
  const s = end ? L.len + .5 : -.5, k = end ? 1 : -1, g = L.gl(end ? L.len : 0), f = (u, y, q = 0) => L.at(s + k * q, -k * u, g + y), top = L.h + .1, H = 1.65;
  const bow = u => .85 * (1 - (u / half) ** 2), m = 10;
  for (const e of BOTH) { const p = f(e * (L.w + .1), 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g - 1.2, y1: g + 1.1, r0: .44, r1: .4, sides: 8, hex: 0x5c5a57 }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: g + 1.1, y1: g + top + .4, r0: .24, r1: .2, sides: 8, hex: 0xc6cac7 }); if (stone) { const q = f(e * (L.w + .15), 0, 1.15); hareubang(b, q[0], q[2], g, .95); } }
  for (let i = 0; i < m; i++) {
    const u0 = -half + 2 * half * i / m, u1 = u0 + 2 * half / m, y0 = top + bow(u0), y1 = top + bow(u1);
    addQuad(b, f(u0, y0, .25), f(u1, y1, .25), f(u1, y1 + H, .25), f(u0, y0 + H, .25), 0x2f5f6b);
    addQuad(b, f(u1, y1, -.1), f(u0, y0, -.1), f(u0, y0 + H, -.1), f(u1, y1 + H, -.1), 0x6c777a);
    addQuad(b, f(u0, y0 + H, .25), f(u1, y1 + H, .25), f(u1, y1 + H, -.1), f(u0, y0 + H, -.1), 0x9aa1a2); addQuad(b, f(u0, y0, -.1), f(u1, y1, -.1), f(u1, y1, .25), f(u0, y0, .25), 0x59646a);
    for (const y of [0, H]) addStrut(b, f(u0, y0 + y, .28), f(u1, y1 + y, .28), .07, 0xd0d3cf);
  }
  signText(b, (u, y, q) => f(u, y + bow(u), .26 + q), text, 0, top + (H - size) / 2, size, { bucket: GLOW, hex: 0xf3edd8 });
  if (fruit) for (const [u, y, r] of [[-.72, .3, .5], [.72, .28, .48], [0, .42, .58]]) { const p = f(u, top + H + .85 + y, .1); addBlob(b, { x: p[0], y: p[1], z: p[2], rx: r, ry: r * .88, rz: r, hex: 0xc47a26, sub: 1, jit: .02, flattenBottom: 1, seed: 5 }); addQuad(b, f(u, top + H + .85 + y + r * .84, 0), f(u + .16, top + H + .9 + y + r * .84, .2), f(u + .42, top + H + .85 + y + r * .84, .1), f(u + .2, top + H + .92 + y + r * .84, -.12), 0x4d6b38); }
}
gate(lanes.main, 0, '제주동문시장'); gate(lanes.north, 0, '동문재래시장', { size: .68, half: 3.6, stone: false });
gate(lanes.main, 1, '동문시장', { stone: false, fruit: false }); gate(lanes.south, 1, '제주동문시장', { size: .78, stone: false, fruit: false });
gate(lanes.stub1, 1, '동문시장', { size: .66, half: 3.2, stone: false, fruit: false });
if (process.env.COLL) writeFileSync(process.env.COLL, JSON.stringify(coll));
await finishModel(b, id, { quantum: .004, fine: 1, slack: .004 });

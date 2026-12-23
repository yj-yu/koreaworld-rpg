// Balwangsan summit: the cable car summit house and the skywalk with its round viewing deck.
// Also the plain wall, window and shingle roof helpers of the Pyeongchang group.
// node scripts/gen-obs-pyeongchang-balwangsan.mjs && node scripts/regional-landmarks/gangwon/finish.mjs obs-pyeongchang-balwangsan
import { painted, frame, block, bar, lathe, tint, save, isMain, tris } from './gen-pyeongchang-woljeongsa-pagoda.mjs';

const { PI, cos, sin, min, max, abs, round, hypot } = Math;

// Wall on z = 0 looking to +z, bottom centre at the origin. cells(i, j) picks each window: null, 'door' or a size [w, h].
export function facade(b, w, h, { nx, ny = 1, size = [1.2, 1.5], wall = '#d8cfba', trim = '#8a5a3c', glass = '#5f7780', lit = 3, sill = .9, cells = () => size, base = 0, baseHex = '#8f8878' }) {
  const cw = w / nx, ch = h / ny, q = (x0, x1, y0, y1, z, col, bk = 0) => b.pushQuad(bk, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = -w / 2 + i * cw, x1 = x0 + cw, y0 = j * ch, y1 = y0 + ch, c = cells(i, j), xm = (x0 + x1) / 2, col = base && y1 <= base + .01 ? baseHex : wall;
    if (!c) { q(x0, x1, y0, y1, 0, col); continue; }
    const s = c === 'door' ? [min(2.2, cw - .4), min(2.6, ch - .4)] : c, a = xm - s[0] / 2, d = xm + s[0] / 2, lo = y0 + (c === 'door' ? .05 : min(sill, ch - s[1] - .25)), hi = lo + s[1], r = .18;
    q(x0, a, y0, y1, 0, col); q(d, x1, y0, y1, 0, col); q(a, d, y0, lo, 0, col); q(a, d, hi, y1, 0, col);
    const g = (i * 3 + j * 5) % lit === 0; q(a, d, lo, hi, -r, g ? '#c9b98c' : glass, g ? 2 : 0);
    b.pushQuad(0, [a, lo, 0], [a, lo, -r], [a, hi, -r], [a, hi, 0], tint(trim, .8)); b.pushQuad(0, [d, lo, -r], [d, lo, 0], [d, hi, 0], [d, hi, -r], tint(trim, .8)); b.pushQuad(0, [a, hi, -r], [d, hi, -r], [d, hi, 0], [a, hi, 0], tint(trim, .6));
    for (const [u, v, k, m] of [[a - .1, a, lo - .1, hi + .1], [d, d + .1, lo - .1, hi + .1], [a, d, hi, hi + .1], [a, d, lo - .1, lo]]) q(u, v, k, m, .04, trim);
    const n = max(1, round(s[0] / .9)); for (let k = 1; k < n; k++) { const x = a + s[0] * k / n; q(x - .03, x + .03, lo, hi, -r + .04, trim); } if (s[1] > 1.2 && c !== 'door') q(a, d, lo + s[1] * .62, lo + s[1] * .62 + .06, -r + .04, trim);
  }
}

// Shingled pitched roof, ridge along x. hip = length cut from each ridge end.
export function pitched(b, { w, d, y, rise, over = .7, hip = 0, hex = '#6e3a2d', rows = 7, wall = '#d8cfba', trim = '#e2dccb', n = 0 }) {
  const X = w / 2 + over, Z = d / 2 + over, k = rise / (d / 2), y0 = y - over * k, R = y + rise, N = n || round(2 * X / 1.5);
  const hx = z => hip ? X - (hip + over) * (1 - z / Z) : X, col = (i, j) => tint(hex, .8 + .38 * abs(sin(i * 4.3 + j * 7.7)));
  for (const s of [1, -1]) {
    for (let j = 0; j < rows; j++) { const z0 = Z * (1 - j / rows), z1 = Z * (1 - (j + 1) / rows), a = y0 + (R - y0) * j / rows + .07, c = y0 + (R - y0) * (j + 1) / rows;
      for (let i = 0; i < N; i++) { const u = -1 + 2 * i / N, v = u + 2 / N, p = [[u * hx(z0), a, s * z0], [v * hx(z0), a, s * z0], [v * hx(z1), c, s * z1], [u * hx(z1), c, s * z1]]; b.pushQuad(0, ...(s > 0 ? p : p.reverse()), col(i, j)); }
      if (hip) { const M = max(3, round(N * d / w)), x0 = hx(z0), x1 = hx(z1); for (let i = 0; i < M; i++) { const u = -1 + 2 * i / M, v = u + 2 / M, p = [[s * x0, a, u * z0], [s * x0, a, v * z0], [s * x1, c, v * z1], [s * x1, c, u * z1]]; b.pushQuad(0, ...(s > 0 ? p.reverse() : p), col(i + 3, j)); } } }
    const e = [[-X, y0 - .25, s * Z], [X, y0 - .25, s * Z], [X, y0 + .07, s * Z], [-X, y0 + .07, s * Z]]; b.pushQuad(0, ...(s > 0 ? e : e.reverse()), trim);
    b.pushQuad(0, [-X, y0 - .2, s * Z], [X, y0 - .2, s * Z], [X, y - .12, s * d / 2], [-X, y - .12, s * d / 2], tint(trim, .6));
    if (hip) { const q = [[s * X, y0 - .25, Z], [s * X, y0 - .25, -Z], [s * X, y0 + .07, -Z], [s * X, y0 + .07, Z]]; b.pushQuad(0, ...(s > 0 ? q : q.reverse()), trim); b.pushQuad(0, [s * X, y0 - .2, Z], [s * X, y0 - .2, -Z], [s * w / 2, y - .12, -d / 2], [s * w / 2, y - .12, d / 2], tint(trim, .6)); }
    else { const t = [[s * w / 2, y - .1, d / 2], [s * w / 2, y - .1, -d / 2], [s * w / 2, R - .1, 0]]; b.pushTri(0, ...(s > 0 ? t : t.reverse()), wall);
      for (const q of [1, -1]) { const p = [[s * X, y0 - .3, q * Z], [s * X, y0 + .1, q * Z], [s * X, R + .1, 0], [s * X, R - .3, 0]]; b.pushQuad(0, ...(s * q > 0 ? p.reverse() : p), trim); } }
  }
  bar(b, [-hx(0), R + .04, 0], [hx(0), R + .04, 0], .14, tint(hex, .7));
}

export function wing(b, { w, d, h, y = 0, skirt = 4, roof, nx, nz, ny = 1, ...o }) { // rectangular block with windows on four sides
  if (skirt) block(b, 0, y - skirt, 0, w + .3, skirt, d + .3, o.baseHex || '#8f8878');
  [[w, d, 0, nx], [d, w, PI / 2, nz], [w, d, PI, nx], [d, w, -PI / 2, nz]].forEach(([a, c, r, n], k) => facade(frame(frame(b, 0, y, 0, r), 0, 0, c / 2), a, h, { ...o, nx: n, ny, cells: (i, j) => (o.pick ? o.pick(k, i, j) : undefined) === undefined ? o.size || [1.2, 1.5] : o.pick(k, i, j) }));
  if (roof) pitched(b, { w, d, y: y + h, wall: o.wall, ...roof });
}

function turret(b, x, z, r, h, cone) {
  lathe(b, x, z, [[-4, r + .25], [1.2, r + .25], [1.21, r]], '#8a8272', 16, { smooth: false }); lathe(b, x, z, [[1.2, r], [h, r]], '#d9cfb8', 16, { smooth: false });
  for (let k = 0; k < 3; k++) for (let i = 0; i < 16; i += 2) { const a = (i + .5) / 16 * 2 * PI, f = frame(b, x + sin(a) * r * cos(PI / 16), 2.4 + k * 4, z + cos(a) * r * cos(PI / 16), a), g = (i + k) % 3 === 0; f.pushQuad(g ? 2 : 0, [-.36, 0, .05], [.36, 0, .05], [.36, 1.7, .05], [-.36, 1.7, .05], g ? '#c9b98c' : '#55707a'); block(f, 0, -.12, .04, .95, .12, .16, '#8a5a3c'); block(f, 0, 1.7, .04, .95, .12, .16, '#8a5a3c'); }
  lathe(b, x, z, [[h - .3, r], [h, r + .6], [h + .15, r + .6]], '#e2dccb', 16, { smooth: false }); for (let j = 0; j < 6; j++) lathe(b, x, z, [[h + .15 + cone * j / 6, (r + .6) * (1 - j / 6) + .05], [h + .1 + cone * (j + 1) / 6, (r + .6) * (1 - (j + 1) / 6)]], j % 2 ? '#7a4132' : '#69372a', 16, { smooth: false });
  bar(b, [x, h + cone, z], [x, h + cone + 1.7, z], .05, '#c9a24a');
}

function castle(b) {
  const o = { wall: '#d9cfb8', trim: '#8a5a3c', base: 3.7, baseHex: '#958b79' };
  wing(b, { w: 30, d: 20, h: 11, ny: 3, nx: 9, nz: 6, size: [1.5, 1.9], ...o, roof: { rise: 8.5, hip: 5, rows: 9, over: 1 }, pick: (k, i, j) => k === 0 && !j && (i === 4 || i === 3) ? 'door' : undefined });
  const g = frame(b, 0, 0, -14); wing(g, { w: 18, d: 16, h: 9, ny: 2, nx: 5, nz: 4, size: [1.5, 1.9], ...o, base: 4.5, roof: { rise: 5.5, hip: 3, rows: 6 } });
  // Cross gable over the entrance
  const e = frame(b, 0, 0, 10.5); wing(e, { w: 11, d: 5, h: 11.5, ny: 3, nx: 3, nz: 1, size: [1.7, 2.1], ...o, pick: (k, i, j) => k === 2 ? null : k === 0 && !j ? 'door' : undefined });
  const gr = frame(b, 0, 0, 7.5, PI / 2); pitched(gr, { w: 11.2, d: 11, y: 11.5, rise: 6.6, wall: '#cbbb98', rows: 7, over: .8 });
  for (const s of [-1, 0, 1]) block(e, s * 2.2, 11.6, 2.62, .22, s ? 3.4 : 6, .1, '#7a4c33'); block(e, 0, 13.6, 2.64, 7, .22, .1, '#7a4c33');
  block(e, 0, 3.4, 3.4, 8, .25, 2.4, '#6f4634', 0, { bottom: true }); for (const s of [-1, 1]) block(e, s * 3.6, -.5, 4.3, .4, 4, .4, '#7a4c33');
  // Dormers
  for (const s of [-1, 1]) for (const x of [-10.2, 10.2]) { const f = frame(b, x, 12.1, s * 7.4, s > 0 ? 0 : PI); facade(frame(f, 0, 0, 1.6), 2.6, 2.4, { nx: 1, ...o, base: 0, size: [1.4, 1.4], sill: .4, lit: 1 }); for (const q of [-1, 1]) f.pushQuad(0, ...[[q * 1.3, 0, 1.6], [q * 1.3, 0, -1.5], [q * 1.3, 2.4, -1.5], [q * 1.3, 2.4, 1.6]], '#cfc4aa'); pitched(frame(f, 0, 0, 0, PI / 2), { w: 3.4, d: 2.6, y: 2.4, rise: 1.6, rows: 3, over: .35, wall: '#d9cfb8', n: 3 }); }
  turret(b, -15, 9.5, 3.1, 14.2, 7.5); turret(b, 15, 9.5, 2.6, 12.6, 6.2);
  for (const [x, z] of [[-6, -3], [8, 2.5]]) { block(b, x, 14, z, 1.3, 7, 1.1, '#8d7f6c'); block(b, x, 21, z, 1.6, .3, 1.4, '#6f6455'); }
  // Open cable car dock on the north end
  const c = frame(b, 0, 0, -25.5); block(c, 0, -7, 0, 15, 7.6, 8, '#9b978d'); block(c, 0, 6.6, -.5, 17, .5, 10, '#6c7579', 0, { bottom: true }); for (const s of [-1, 1]) for (const z of [-4, 3.5]) block(c, s * 7.4, .6, z, .45, 6, .45, '#7d868a'); for (const s of [-1, 1]) { bar(c, [s * 3, 5.6, 4], [s * 3, 5.6, -5], .16, '#4f585c'); }
  for (const s of [-1, 1]) { const q = frame(c, s * 3, 1.5, -1.5); block(q, 0, 0, 0, 1.9, 2.1, 1.7, '#d7dcdc'); block(q, 0, .75, 0, 1.94, .95, 1.74, '#4f6a75'); bar(q, [0, 2.1, 0], [0, 4.1, 0], .07, '#5a6468'); }
}

function skywalk(b) {
  const H = 22, steel = '#dfe3e2', dark = '#6d787c', glass = '#9cb7bd', ax = -24, az = 13; // stair and lift tower, then a long deck out over the slope
  const t = frame(b, ax, 0, az); block(t, 0, -4, 0, 7.4, 4.3, 7.4, '#a19d94');
  for (const x of [-3, 3]) for (const z of [-3, 3]) block(t, x, .3, z, .42, H + 2.6, .42, steel);
  for (let y = 4; y < H + 3; y += 4.4) for (const s of [-1, 1]) { block(t, 0, y, s * 3, 6, .28, .28, steel, 0, { bottom: true }); block(t, s * 3, y, 0, .28, .28, 6, steel, 0, { bottom: true }); bar(t, [-3, y - 4.2, s * 3], [3, y, s * 3], .09, dark); bar(t, [s * 3, y - 4.2, 3], [s * 3, y, -3], .09, dark); }
  block(t, -1.4, .3, -1.4, 2.4, H + 2, 2.4, glass); for (let y = 3; y < H; y += 3) block(t, -1.4, y, -1.4, 2.5, .15, 2.5, dark);
  for (let k = 0; k < 10; k++) { const y = .3 + k * H / 10, s = k & 1 ? -1 : 1; for (let i = 0; i < 4; i++) block(t, 1.6, y + i * H / 40, s * (-2.2 + i * 1.3), 1.9, .14, 1.35, '#8a9396', 0, { bottom: true }); bar(t, [.7, y + 1, -s * 2.6], [.7, y + H / 10 + 1, s * 2.6], .05, steel); }
  block(t, 0, H + 2.9, 0, 7.6, .3, 7.6, '#c9cfce', 0, { bottom: true });
  // Bridge from the summit house terrace
  const rail = (f, x0, x1, z) => { for (let x = x0, i = 0; x < x1 - .1; x += 2, i++) { const e = min(x1, x + 2); f.pushQuad(0, [x + .05, .1, z], [e - .05, .1, z], [e - .05, 1.2, z], [x + .05, 1.2, z], tint(glass, 1.1)); block(f, x, -.1, z, .08, 1.4, .08, dark); } block(f, (x0 + x1) / 2, 1.24, z, x1 - x0, .08, .1, '#b9c0c0', 0, { bottom: true }); };
  const br = frame(b, -15, 11.2, 3); block(br, 0, -.4, 0, 5, .4, 3, '#a9afae', 0, { bottom: true });
  const lk = frame(b, ax + 3, 11.2, az - 1, .62), Ln = 12; block(lk, Ln / 2, -.4, 0, Ln, .4, 2.6, '#a9afae', 0, { bottom: true }); for (const z of [-1.3, 1.3]) rail(lk, 0, Ln, z);
  // Main deck toward the south west
  const L = 34, d = frame(b, ax, H, az, -2.45), w = 1.7; for (let i = 0; i < 17; i++) { const x = 3 + i * (L - 3) / 17, c = x + (L - 3) / 34; const see = i > 10; block(d, c, -.12, 0, (L - 3) / 17 - .05, .12, 2 * w, see ? '#a9c6cb' : '#8f7a5e', 0, { bottom: true }); }
  for (const s of [-1, 1]) { rail(d, 3, L, s * w); block(d, L / 2 + 1, -.75, s * w, L - 2, .6, .22, steel, 0, { bottom: true }); bar(d, [3, -2.4, s * w * .7], [L + 1, -2.4, s * w * .7], .14, steel); for (let i = 0; i < 9; i++) { const x = 3 + i * (L - 3) / 9; bar(d, [x, -.7, s * w * .8], [x + (L - 3) / 18, -2.4, s * w * .7], .08, dark); bar(d, [x + (L - 3) / 18, -2.4, s * w * .7], [x + (L - 3) / 9, -.7, s * w * .8], .08, dark); } d.pushQuad(2, ...(s > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2]).map(k => [[3, -.12], [L, -.12], [L, .02], [3, .02]][k]).map(([x, y]) => [x, y, s * (w + .13)]), '#cfe2e4'); }
  // Round turning deck at the end
  const r = frame(d, L + 5, 0, 0); lathe(r, 0, 0, [[-2.6, .9], [-.8, 5.4], [-.55, 5.9], [.02, 5.9], [.03, 4.9]], steel, 28, { smooth: false }); lathe(r, 0, 0, [[.03, 4.9], [.06, 4.88], [.061, .02]], '#a88f6d', 28, { smooth: false });
  for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, c = (i + 1) / 28 * 2 * PI, P = (u, y) => [cos(u) * 5.75, y, sin(u) * 5.75]; if (cos((a + c) / 2) < -.95) continue; r.pushQuad(0, P(c, .1), P(a, .1), P(a, 1.2), P(c, 1.2), tint(glass, 1.1)); bar(r, P(a, 1.24), P(c, 1.24), .05, '#b9c0c0'); bar(r, P(a, 0), P(a, 1.24), .04, dark); r.pushQuad(2, ...[[c, -.3], [a, -.3], [a, -.1], [c, -.1]].map(([u, y]) => [cos(u) * 5.95, y, sin(u) * 5.95]), '#cfe2e4'); }
  // Raking steel legs
  for (const [x, dx, foot] of [[15, 0, -2.4], [L + 5, -2, -8]]) { const B = -H + foot; block(d, x + dx, B - 5, 0, 5, 5.6, 7, '#a19d94'); for (const s of [-1, 1]) { bar(d, [x + dx, B + .4, s * 2.6], [x, -2.5, s * .9], .34, steel); bar(d, [x + dx + 2, B + .4, s * 2.6], [x + .5, -2.5, s * .8], .22, steel); } for (const y of [-16, -9]) bar(d, [x + dx * .6, y, -2.6 + (y + H) * .09], [x + dx * .6, y, 2.6 - (y + H) * .09], .16, steel); }
}

if (isMain(import.meta.url)) {
  const root = painted(41, [.75, .62, .38]), b = frame(root, 0, 0, 0);
  for (const part of [castle, skywalk]) { const n = tris(root); part(b); console.log(part.name, tris(root) - n); }
  await save(root, 'obs-pyeongchang-balwangsan');
}

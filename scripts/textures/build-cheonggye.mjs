// Cheonggyecheon stream surfaces, original and seeded: no photograph goes in.
//   public/textures/cheonggye_detail.webp  384 px (drawn at 512), tiles. R rough-hewn granite (height), G rounded pebbles (height), B ivy (leaf height)
//   public/textures/cheonggye_plants.webp  576 x 288 (drawn at 1024 x 512) with alpha, four cards: silver grass, reeds, pussy willow, low sedge
// Usage: node scripts/textures/build-cheonggye.mjs
import sharp from 'sharp';
const { floor, min, max, sin, cos, PI, hypot, abs, sqrt } = Math;
let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y, k) => { let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(k, 83492791); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const N = 512, smooth = t => t * t * (3 - 2 * t), cl = v => max(0, min(1, v));
const noise = (u, v, n, k) => { const x = u * n, y = v * n, i = floor(x), j = floor(y), a = smooth(x - i), b = smooth(y - j), h = (p, q) => hash((p + n) % n, (q + n) % n, k); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
const fbm = (u, v, n, k, oct) => { let s = 0, a = .5, t = 0; for (let o = 0; o < oct; o++, a *= .55, n *= 2) { s += a * noise(u, v, n, k + o); t += a; } return s / t; };
// distance to the nearest and second nearest scattered point, and which one it is
const cells = (u, v, n, k) => { const x = u * n, y = v * n, i = floor(x), j = floor(y); let a = 9, b = 9, id = 0, dx = 0, dy = 0; for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) { const P = (p + n) % n, Q = (q + n) % n, ex = x - p - .15 - .7 * hash(P, Q, k), ey = y - q - .15 - .7 * hash(P, Q, k + 1), d = hypot(ex, ey); if (d < a) { b = a; a = d; id = hash(P, Q, k + 2); dx = ex; dy = ey; } else if (d < b) b = d; } return [a, b, id, dx, dy]; };
const D = Buffer.alloc(N * N * 3);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const u = x / N, v = y / N, o = (y * N + x) * 3;
  // chiselled face: broad facets, pits and crystal speckle
  const f = cells(u + .02 * noise(u, v, 16, 90), v + .02 * noise(u, v, 16, 91), 14, 11), speck = hash(x, y, 5) * .6 + hash(x >> 1, y >> 1, 6) * .4;
  D[o] = 255 * cl(.1 + .55 * fbm(u, v, 8, 21, 6) + .16 * (f[1] - f[0]) + .1 * f[2] + .22 * (speck - .5) + .05);
  let g = 0; // two sizes of pebble, the large ones on top
  for (const [n, k, h] of [[34, 41, .62], [15, 51, 1]]) { const [a, b, id] = cells(u + .006 * noise(u, v, 40, 60), v + .006 * noise(u, v, 40, 61), n, k), r = sqrt(cl((b - a) * 1.6)); if (n > 20 || id > .35) g = max(g, r * h * (.62 + .38 * id)); }
  D[o + 1] = 255 * cl(g * .92 + .08 * speck);
  let l = 0; // overlapping three-lobed leaves
  for (let k = 0; k < 3; k++) { const [a, , id, dx, dy] = cells(u, v, 22, 70 + k * 5), t = Math.atan2(dy, dx) + id * 6.28, r = .52 * (.72 + .28 * cos(3 * t)); if (a < r) l = max(l, (.38 + .2 * k + .22 * id) * (1 - .35 * a / r) - .12 * (abs(sin(1.5 * t)) < .12)); }
  D[o + 2] = 255 * cl(l);
}
await sharp(D, { raw: { width: N, height: N, channels: 3 } }).resize(384, 384, { kernel: 'lanczos3' }).webp({ quality: 90 }).toFile('public/textures/cheonggye_detail.webp');

// The cards are drawn as curves, root at the bottom edge. Colours are the plants in winter; the shader turns them green in season.
const W = 256, H = 512, out = [], F = v => v.toFixed(1);
const hex = (r, g, b, k) => `rgb(${floor(min(255, r * k))},${floor(min(255, g * k))},${floor(min(255, b * k))})`;
const blade = (x, h, lean, w, c) => { const X = x + lean, Y = H - h, mx = x + lean * .25, my = H - h * .62; return `<path d="M${F(x - w)} ${H}Q${F(mx - w)} ${F(my)} ${F(X)} ${F(Y)}Q${F(mx + w)} ${F(my)} ${F(x + w)} ${H}Z" fill="${c}"/>`; };
const card = (i, body) => out.push(`<svg x="${i * W}" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`);
const leaves = (n, h0, h1, spread, w, col, dark = .55) => { let s = ''; for (let i = 0; i < n; i++) { const d = i / n, c = 128 + (rnd() - .5) * spread, side = (c - 128) / (spread / 2 + 1), h = h0 + (h1 - h0) * rnd(); s += blade(c, h, max(-c + 6, min(250 - c, (side * .55 + (rnd() - .5) * 1.5) * h * .26)), w * (.6 + .8 * rnd()), hex(...col, (dark + (1 - dark) * d) * (.8 + .4 * rnd()))); } return s; };
let s = leaves(210, 110, 350, 200, 1.9, [188, 162, 110], .65);
for (let i = 0; i < 15; i++) { // silver grass: a stem and a feathery plume bent to one side
  const x = 128 + (rnd() - .5) * 150, h = 330 + 150 * rnd(), lean = (x - 128) * .3 + (rnd() - .5) * 26, X = x + lean, Y = H - h; s += blade(x, h, lean, 1.7, hex(176, 148, 98, .8 + .3 * rnd()));
  for (let k = 0; k < 46; k++) { const t = k / 46, px = X - lean * .22 * t, py = Y + t * 74, a = (rnd() - .35) * 1.5, l = 5 + 13 * sin(PI * min(1, t * .85 + .12)); s += `<path d="M${F(px)} ${F(py)}q${F(sin(a) * l * .5)} ${F(-l * .35)} ${F(sin(a) * l)} ${F(l * .25 * rnd())}" stroke="${hex(204, 186, 156, .74 + .3 * rnd())}" stroke-width="${F(1.1 + .8 * rnd())}" fill="none"/>`; }
}
card(0, s);
s = leaves(150, 130, 400, 190, 2.6, [182, 156, 104], .6);
for (let i = 0; i < 9; i++) { const x = 128 + (rnd() - .5) * 170, h = 350 + 130 * rnd(), lean = (x - 128) * .3, X = x + lean, Y = H - h; s += blade(x, h, lean, 2, hex(150, 122, 78, 1)); for (let k = 0; k < 26; k++) s += `<path d="M${F(X)} ${F(Y + k * 2)}q${F((rnd() - .3) * 22)} ${F(8 + 8 * rnd())} ${F((rnd() - .3) * 26)} ${F(24 * rnd() + 8)}" stroke="${hex(120, 92, 66, .7 + .5 * rnd())}" stroke-width="2.2" fill="none"/>`; }
card(1, s);
s = ''; // pussy willow: upright red-brown twigs that fork, silver catkins
const twig = (x, y, a, l, w, d) => { const X = x + sin(a) * l, Y = y - cos(a) * l; s += `<path d="M${F(x)} ${F(y)}Q${F(x + sin(a * .5) * l * .55)} ${F(y - l * .5)} ${F(X)} ${F(Y)}" stroke="${hex(118, 94, 70, .6 + .55 * rnd())}" stroke-width="${F(w)}" fill="none" stroke-linecap="round"/>`; for (let k = 1; k < 6; k++) if (rnd() < (d ? .07 : .22)) { const t = k / 6; s += `<ellipse cx="${F(x + (X - x) * t + (k % 2 ? 3 : -3))}" cy="${F(y + (Y - y) * t)}" rx="1.8" ry="4" fill="${hex(168, 158, 138, .8 + .4 * rnd())}"/>`; } if (d) for (let k = 0; k < 3; k++) { const t = .35 + .6 * rnd(); twig(x + (X - x) * t, y + (Y - y) * t, a + (rnd() - .5) * .9, l * (.42 + .25 * rnd()), w * .6, d - 1); } };
for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * .62; twig(128 + a * 34, H, a * .8 + (rnd() - .5) * .16, 170 + 70 * rnd(), 4, 2); }
card(2, s);
card(3, leaves(210, 120, 330, 190, 3, [168, 150, 92], .4) + leaves(60, 200, 440, 150, 2, [190, 168, 116]));
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512">${out.join('')}</svg>`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => {
  // bleed colour into the empty pixels, so the edges do not go dark in the smaller mip levels
  const w = info.width, h = info.height; for (let c = 0; c < 4; c++) { let r = 0, g = 0, b = 0, n = 0; for (let y = 0; y < h; y += 2) for (let x = c * W; x < c * W + W; x += 2) { const o = (y * w + x) * 4, a = data[o + 3]; r += data[o] * a; g += data[o + 1] * a; b += data[o + 2] * a; n += a; } for (let y = 0; y < h; y++) for (let x = c * W; x < c * W + W; x++) { const o = (y * w + x) * 4, a = data[o + 3]; if (a < 90) { const t = a / 90; data[o] = data[o] * t + r / n * (1 - t); data[o + 1] = data[o + 1] * t + g / n * (1 - t); data[o + 2] = data[o + 2] * t + b / n * (1 - t); } } }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).resize(576, 288, { kernel: 'lanczos3' }).webp({ quality: 86, alphaQuality: 90, exact: true }).toFile('public/textures/cheonggye_plants.webp');
});

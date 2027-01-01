// Wonju Severance Christian Hospital. Outlines and roofs measured on satellite pictures, the forecourt side from a photograph.
// Model axes follow the map: +X east, +Z south. y = 0 is the ground at the origin; the hill climbs about 12 m to the south.
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { Kit } from './regional-landmarks/gangwon/wonju-hanok.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

const k = new Kit({ seed: 1959, emissive: [0.95, 0.82, 0.58], rough: 0.6 });
const lin = (h, f = 1) => hexToLinear(h).map(v => Math.min(1, v * f));
const WHITE = '#dedfda', CLAY = '#cf9872', BAND = '#aeb1af', GLASS = ['#39505c', '#435e6b', '#2f434e', '#4d6875'], DARK = '#2b3038', GREEN = '#5d8f45', LIT = '#e9d3a2', STONE = '#a7a49c';
const wallAt = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [k.at(a[0], a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])), L]; };
const quad = (f, a, b, y0, y1, z, c, u = 0) => f.poly([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], c, u);
const pane = (f, a, b, y0, y1, z, p = 0.18) => { const lit = k.rng() < p; quad(f, a, b, y0, y1, z, lit ? lin(LIT) : k.v(GLASS[Math.floor(k.rng() * 4)], 0.1), lit ? 2 : 0); };
// flat roof with parapet; P runs clockwise seen from above (west, south, east, north corners in turn give outward walls)
const roof = (P, y, c, par = 1.1, col = WHITE) => { k.poly(P.map(([x, z]) => [x, y, z]), c); for (let i = 0; i < P.length; i++) { const [f, L] = wallAt(P[i], P[(i + 1) % P.length]); f.box(-0.1, L + 0.1, y - 0.1, y + par, -0.35, 0.12, col, { skip: 'bew' }); } };
// white ward wall: rows of paired windows with thin sill lines
const ward = (a, b, base, y0, y1, h, bay, { skirt = -8, dark = [], col = WHITE } = {}) => {
  const [f, L] = wallAt(a, b), n = Math.max(1, Math.round(L / bay)), w = L / n, m = Math.round((y1 - y0) / h);
  quad(f, 0, L, skirt, base, 0.04, lin(STONE, 0.75)); quad(f, 0, L, Math.min(base, y0), y1, 0, [lin(col, 0.86), lin(col, 0.86), lin(col), lin(col)]);
  for (let j = 0; j < m; j++) { const y = y0 + j * h; if (y + 0.8 < base) continue; quad(f, 0, L, y + 0.72, y + 0.86, 0.05, lin(col, 0.78)); for (let i = 0; i < n; i++) if (!dark.includes(i)) { pane(f, i * w + w * 0.14, i * w + w * 0.48, y + 0.95, y + h - 0.75, 0.05); pane(f, i * w + w * 0.53, i * w + w * 0.87, y + 0.95, y + h - 0.75, 0.05, 0.1); } }
  for (const i of dark) { f.box(i * w + 0.3, (i + 1) * w - 0.3, base - 1, y1 + 2.2, 0, 0.5, DARK, { skip: 'nb' }); for (let y = base + 1; y < y1 + 2; y += 1.6) quad(f, i * w + 0.32, (i + 1) * w - 0.32, y, y + 0.14, 0.52, '#4b525c'); }
};

// outpatient centre: open two storey drop off, then four floors of folded clay panels between grey bands
{
  const P = [[-41.6, -52.7], [-18.7, 7.8], [18.7, -6.5], [-4.2, -67.1]], g = -3.4, y0 = g + 8.6, h = 4.25, y1 = y0 + 4 * h;
  const clay = (a, b, { from = 0, bay = 4.1 } = {}) => {
    const [f, L] = wallAt(a, b), n = Math.round(L / bay), w = L / n;
    for (let j = from; j < 4; j++) { const y = y0 + j * h; f.box(-0.05, L + 0.05, y - 0.55, y + 0.3, -0.3, 0.55, BAND, { skip: 'nb' }); k.rng();
      for (let i = 0; i < n; i++) { const x = i * w, c = k.v(CLAY, 0.07); f.poly([[x, y + 0.3, 0.45], [x + w * 0.42, y + 0.3, -0.05], [x + w * 0.42, y + h - 0.5, -0.05], [x, y + h - 0.5, 0.45]], c); f.poly([[x + w * 0.88, y + 0.3, -0.05], [x + w, y + 0.3, 0.45], [x + w, y + h - 0.5, 0.45], [x + w * 0.88, y + h - 0.5, -0.05]], c.map(v => v * 0.7)); pane(f, x + w * 0.42, x + w * 0.88, y + 0.3, y + h - 0.5, -0.05, 0.22); f.box(x + w * 0.42, x + w * 0.88, y + 1.35, y + 1.45, -0.05, 0.03, '#3f474d', { skip: 'new' }); } }
    f.box(-0.05, L + 0.05, y1 - 0.55, y1 + 0.7, -0.3, 0.55, BAND, { skip: 'nb' });
  };
  clay(P[0], P[1]); clay(P[1], P[2], { bay: 5 }); clay(P[2], P[3]); clay(P[3], P[0]);
  roof(P, y1, '#c4cace', 0.7, BAND);
  // west and south base are closed, the east side opens as a porch 13 m deep
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], I0 = lerp(P[2], P[1], 0.33), I1 = lerp(P[3], P[0], 0.33);
  for (const [a, b] of [[I1, P[0]], [P[0], P[1]], [P[1], P[2]]]) { const [f, L] = wallAt(a, b), n = Math.round(L / 6); quad(f, 0, L, -8, y0 - 0.5, 0, k.v(STONE, 0.05)); for (let i = 0; i < n; i++) pane(f, L * i / n + 0.8, L * (i + 1) / n - 0.8, g + 4.6, g + 7, 0.06, 0.3); }
  { const [f, L] = wallAt(I0, I1), n = 18; for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n; pane(f, a, b, g, g + 3.6, 0, 0.75); pane(f, a, b, g + 3.6, y0 - 1.5, 0, 0.25); f.box(a - 0.05, a + 0.05, g, y0 - 0.5, 0, 0.15, DARK, { skip: 'nbt' }); } quad(f, 0, L, g + 3.5, g + 3.75, 0.05, '#59626a'); quad(f, 0, L, y0 - 1.5, y0 - 0.5, 0.02, '#4a5056'); quad(f, 0, L, -8, g, 0, STONE);
    k.poly([[P[2][0], y0 - 0.55, P[2][1]], [I0[0], y0 - 0.55, I0[1]], [I1[0], y0 - 0.55, I1[1]], [P[3][0], y0 - 0.55, P[3][1]]], lin('#8d7355', 0.8)); }
  { const [f, L] = wallAt(P[2], P[3]); f.box(0, L, y0 - 1.9, y0 - 0.5, -0.5, 0.2, '#4a5056', { skip: 'ewt' }); for (let i = 0; i < 9; i++) { const x = 3 + i * (L - 6) / 8; f.box(x - 0.75, x + 0.75, g - 2, y0 - 0.5, -1.5, -0.1, '#bdbbb4', { skip: 'bt', low: 0.8 }); } for (let i = 0; i < 12; i++) f.box(3 + i * 5, 3.9 + i * 5, y0 - 0.6, y0 - 0.56, -7, -6.1, '#fff0cc', { skip: 't', bucket: 2 }); }
  for (const [u, v] of [[-27, -44], [-24, -37]]) { k.box(u - 3, u + 3, y1, y1 + 1.8, v - 2.6, v + 2.6, '#b9bebc'); k.cyl(u - 1.4, v, y1 + 1.8, y1 + 2.1, 1.1, 1.1, 8, '#5c676b', { cap: true }); k.cyl(u + 1.5, v, y1 + 1.8, y1 + 2.1, 1.1, 1.1, 8, '#5c676b', { cap: true }); }
  k.box(-14, -6, y1, y1 + 3.2, -3, 3.5, '#c3c6c3');
}

// curved glass link from the porch to the clock slab: glazed foot, one clay floor, grey deck with a rail
{
  const g = -3.4, C = [[19, -7], [23, -13.5], [27, -19.5], [30.5, -25], [33.7, -30.5]].map(([x, z], i) => [x + [0, 2.6, 3.4, 2.4, 0][i], z]);
  for (let i = 0; i < 4; i++) { const [f, L] = wallAt(C[i], C[i + 1]); for (let j = 0; j < 4; j++) { const a = L * j / 4, b = L * (j + 1) / 4; pane(f, a, b, g, g + 4.3, 0, 0.5); f.box(a - 0.04, a + 0.04, g, g + 4.8, 0, 0.12, DARK, { skip: 'nbt' }); if (j % 2) pane(f, a, b, g + 5.1, g + 8.2, 0.02); else quad(f, a, b, g + 5.1, g + 8.2, 0.1, k.v(CLAY, 0.08)); } f.box(-0.05, L + 0.05, g + 4.3, g + 5.1, -0.2, 0.4, BAND, { skip: 'n' }); f.box(-0.05, L + 0.05, g + 8.2, g + 9, -0.2, 0.5, BAND, { skip: 'n' }); f.box(0, L, g + 10, g + 10.08, 0, 0.08, '#c9cdcc', { skip: 'n' }); quad(f, 0, L, -8, g, 0, STONE); }
  const [f] = wallAt([38.6, -32], [33.6, -30.2]); f.box(0, 5.2, -8, g + 13, -1.2, 0.2, '#cfcbc2', { low: 0.85 }); { const c = [2.6, g + 10.6], R = 1.35; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = i % 3 ? 0.3 : 0.5, s = Math.sin(a), q = Math.cos(a), w = 0.06; f.poly([[c[0] + s * R - q * w, c[1] + q * R + s * w, 0.24], [c[0] + s * (R - l) - q * w, c[1] + q * (R - l) + s * w, 0.24], [c[0] + s * (R - l) + q * w, c[1] + q * (R - l) - s * w, 0.24], [c[0] + s * R + q * w, c[1] + q * R - s * w, 0.24]], DARK); } quad(f, c[0] - 0.05, c[0] + 0.05, c[1], c[1] + 1, 0.25, DARK); quad(f, c[0], c[0] + 0.7, c[1] - 0.05, c[1] + 0.05, 0.25, DARK); }
  // low wing with the roof garden
  const P = [[33.7, -30.4], [42.2, 0.2], [77.3, -11.4], [69.3, -41]], y = g + 9; for (const [a, b, n] of [[P[3], P[0], 9], [P[2], P[3], 7], [P[1], P[2], 9]]) { const [f, L] = wallAt(a, b); quad(f, 0, L, -8, y, 0, k.v(STONE, 0.05)); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { pane(f, L * i / n + 0.5, L * (i + 1) / n - 0.5, g + 0.8 + j * 4.3, g + 3.6 + j * 4.3, 0.06, 0.35); } quad(f, 0, L, g + 4.2, g + 4.7, 0.06, BAND); }
  k.poly([C[0], [28, -2], P[1], P[0], C[4], C[3], C[2], C[1]].map(([x, z]) => [x, y, z]), '#9a9d99'); roof(P, y, '#8c7d62', 1, BAND); for (const [x, z, w, d, c] of [[47, -23, 8, 9, '#a8a7a0'], [59, -27, 11, 7, '#5f7f4c'], [55, -13, 14, 6, '#a8a7a0'], [66, -19, 6, 8, '#64824f']]) k.box(x - w / 2, x + w / 2, y, y + 0.5, z - d / 2, z + d / 2, c);
}

// two white ward towers with green roofs, dark louvre shaft toward the forecourt
{
  const N = [[-2.6, 16.5], [4.1, 38.9], [36.5, 26.1], [28, -2.8], [4.8, 0.3]], S = [[-24.7, 33.8], [-14.7, 60], [11.4, 50.6], [1.6, 24]], h = 3.75, yN = 39.4, yS = 43.2;
  ward(N[4], N[0], 0.5, 1.9, yN, h, 6.2); ward(N[0], N[1], 4, 1.9, yN, h, 7); ward(N[1], N[2], 6, 1.9, yN, h, 5.8); ward(N[2], N[3], 1, 1.9, yN, h, 6); ward(N[3], N[4], -1, 1.9, yN, h, 5.8, { dark: [2] }); roof(N, yN, GREEN);
  ward(S[0], S[1], 6, 5.7, yS, h, 5.4); ward(S[1], S[2], 8.6, 5.7, yS, h, 4.7); ward(S[2], S[3], 7, 5.7, yS, h, 5.6); ward(S[3], S[0], 3, 5.7, yS, h, 5.4); roof(S, yS, '#548a3c');
  const box = (x, z, r, w, d, y, H, c, t) => { const f = k.at(x, z, r); f.box(-w / 2, w / 2, y, y + H, -d / 2, d / 2, c, { skip: 'bt' }); f.box(-w / 2 - 0.15, w / 2 + 0.15, y + H, y + H + 0.3, -d / 2 - 0.15, d / 2 + 0.15, t); };
  box(-8, 40, 0.36, 8, 12, yS, 4, WHITE, '#6b9950'); box(19, 6, 0.36, 11, 9, yN, 3.6, WHITE, '#5d8f45'); box(9, 12, 0.36, 4.5, 6, yN, 5, '#c8cac6', '#b8bab7'); k.cyl(26, 16.5, yN, yN + 2, 3, 3, 12, '#d8dad6'); k.cyl(26, 16.5, yN + 2, yN + 2.6, 3, 2, 12, '#eceeea', { cap: true });
  // treatment floors between the towers and the outpatient centre
  const M = [[-18.7, 8], [-24.7, 33.8], [1.6, 24], [28, -2.8], [18.7, -6.5]]; k.poly([[-18.7, 8], [-24.5, 33.5], [2, 40], [30, 30], [28, -2.8], [18.7, -6.5]].map(([x, z]) => [x, 12.6, z]), '#4d7f3a'); ward([19.5, -6.2], [28.5, -2.6], -2, -2.6, 12.6, 3.8, 5); ward(M[0], M[1], 1.5, 1.2, 12.6, 3.8, 6);
}

// emergency and trauma centre with the square rooftop helipad
{
  const P = [[25.3, 25.8], [33.3, 47.1], [84.5, 34], [77.5, 7.6]], y1 = 30.4, h = 3.9, y0 = y1 - 7 * h;
  const grid = (a, b, base) => { const [f, L] = wallAt(a, b), n = Math.round(L / 4.4), w = L / n; quad(f, 0, L, -8, y1, 0, lin('#b9bab4', 0.9)); for (let j = 0; j < 7; j++) { const y = y0 + j * h; if (y + 1 < base) continue; f.box(0, L, y - 0.25, y + 0.55, 0, 0.35, '#cfd0ca', { skip: 'newb' }); for (let i = 0; i < n; i++) if (i && i < n - 1 || n < 7) pane(f, i * w + 0.35, (i + 1) * w - 0.35, y + 0.55, y + h - 0.3, 0.05, 0.25); } for (let i = 1; i < n; i++) f.box(i * w - 0.22, i * w + 0.22, base, y1, 0, 0.38, '#cfd0ca', { skip: 'nbt' }); };
  grid(P[0], P[1], 4); grid(P[1], P[2], 7); grid(P[2], P[3], 3); grid(P[3], P[0], -1); roof(P, y1, '#5a8a49', 1.1, '#cfd0ca');
  const f = k.at(60.5, 25.5, 0.26), y = y1 + 3; f.box(-13.5, 13.5, y - 2.6, y - 0.5, -12, 12, '#a9adad', { skip: 'b' }); f.box(-10.6, 10.6, y - 0.5, y, -10.6, 10.6, '#2d55a8', { skip: 'b' }); f.box(-12, 12, y - 0.35, y - 0.25, -12, 12, '#9aa3a6', { skip: 'b' });
  const flat = (a, b, c, d, col, e = 0.03) => f.poly([[a, y + e, d], [b, y + e, d], [b, y + e, c], [a, y + e, c]], col); flat(-8.8, 8.8, -8.8, 8.8, '#3f6cc4', 0.02); flat(-6, 6, -1.9, 1.9, '#f2f2ec'); flat(-1.9, 1.9, -6, -1.9, '#f2f2ec'); flat(-1.9, 1.9, 1.9, 6, '#f2f2ec'); for (const [a, b, c, d] of [[-0.9, -0.45, -1.2, 1.2], [0.45, 0.9, -1.2, 1.2], [-0.45, 0.45, -0.2, 0.2]]) flat(a, b, c, d, '#b3382e', 0.05);
  for (const [a, b] of [[-10.4, -10.4], [10.4, -10.4], [10.4, 10.4], [-10.4, 10.4]]) f.box(a - 0.15, a + 0.15, y, y + 0.3, b - 0.15, b + 0.15, '#d8f0c0', { bucket: 2 });
  k.box(79, 86, 20, y1 + 1, 8, 15, '#cfd0ca'); k.box(38, 44, y1, y1 + 3.4, 33, 40, '#c9cac5');
  { const [g, L] = wallAt(P[3], P[0]); g.box(8, 34, 2.4, 3.6, 0, 7, '#e4e4df', { skip: 'n' }); g.box(7.9, 34.1, 2.5, 3.5, 7, 7.15, '#b23a30', { skip: 'nb' }); write({ face: (q, c) => g.poly(q, c, 2) }, '응급센터', 21, 3.0, 7.2, 0.8, '#fff6ea'); for (const x of [9, 21, 33]) g.box(x - 0.3, x + 0.3, -3, 2.4, 6.2, 6.8, '#c9c9c3', { skip: 'bt' }); }
}

// older west wing and the long blue metal roof in front of it
{
  const P = [[-71.5, 27.4], [-63.6, 42], [-24.9, 34], [-32, 17]], y = 19; ward(P[0], P[1], 5, 4.6, y, 3.6, 5.4); ward(P[1], P[2], 7, 4.6, y, 3.6, 4.6); ward(P[3], P[0], 3, 4.6, y, 3.6, 5); roof(P, y, '#4f8440'); k.box(-56, -40, y, y + 2.8, 24.5, 32, '#93a1a6');
  const a = [-62.6, 20.6], b = [-9.4, 1], c = [-7.4, 7.8], d = [-60.6, 26.2], yy = 10.6; const [f, L] = wallAt(b, a); for (let i = 0; i < 12; i++) { quad(f, L * i / 12, L * (i + 1) / 12, -8, yy, 0, k.v('#c2c5c3', 0.04)); pane(f, L * i / 12 + 0.6, L * (i + 1) / 12 - 0.6, 5.4, 8.6, 0.05); } const m = [[-61.6, 23.4], [-8.4, 4.4]];
  k.poly([[b[0], yy, b[1]], [a[0], yy, a[1]], [m[0][0], yy + 1.7, m[0][1]], [m[1][0], yy + 1.7, m[1][1]]], '#5f86ab'); k.poly([[m[1][0], yy + 1.7, m[1][1]], [m[0][0], yy + 1.7, m[0][1]], [d[0], yy, d[1]], [c[0], yy, c[1]]], '#547ba0'); { const [g, l] = wallAt(a, d); quad(g, 0, l, -8, yy, 0, '#b4b8b6'); }
}
await k.save('hospital-wonju-severance');

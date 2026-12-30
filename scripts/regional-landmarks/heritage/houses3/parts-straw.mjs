// Straw roofs for whole ranges: a thick eave cut round the corners, slopes that flatten towards a long ridge with its braided cover.
import { keep } from '../halls-south/parts-site.mjs';
import { wing } from '../houses2/parts-wing.mjs';
import { C } from '../houses2/parts-site.mjs';

const STRAW = { tones: ['#998a72', '#938469', '#9e8f77', '#90806a'], rim: '#695943', under: '#5a4631', braid: '#84745c' };

/** Rounded rectangle, counter clockwise from above, with the same number of points at every size. */
function ring(hx, hz, R, nx, nz, nc = 3) {
  const P = [], X = hx - R, Z = hz - R, arc = (cx, cz, a) => { for (let i = 0; i <= nc; i++) { const t = a + i / nc * Math.PI / 2; P.push([cx + R * Math.sin(t), cz + R * Math.cos(t)]); } };
  const run = (a, b, n) => { for (let i = 1; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  arc(X, Z, 0); run([hx, Z], [hx, -Z], nz); arc(X, -Z, Math.PI / 2); run([X, -hz], [-X, -hz], nx); arc(-X, -Z, Math.PI); run([-hx, -Z], [-hx, Z], nz); arc(-X, Z, Math.PI * 1.5); run([-X, hz], [X, hz], nx);
  return P;
}

/** Roof over walls of half size X, Z whose plate lies at y. over: eaves, h: height of the ridge over the eave, t: thickness of the straw, rafters: their distance in front (0 for none). */
export function straw(f, { X, Z, y, over = 1.05, h = 1.7, t = 0.34, step = 1.5, rafters = 0.75, tint = {} }) {
  const { tones, rim, under, braid } = { ...STRAW, ...tint }, hx = X + over, hz = Z + over, nx = Math.max(2, Math.round(2 * hx / step)), nz = Math.max(1, Math.round(2 * hz / step / 1.3)), low = y + 0.08;
  const level = (u, v, g = 0) => ring(hx - g - (hz - 0.12) * u * 0.92, hz - g - (hz - 0.12) * u, 1.1 * (1 - u) + 0.05, nx, nz).map(([a, b], i) => [a, low + t + h * v + (u ? 0 : 0.04 * Math.sin(i * 2.3)), b]);
  const L = [level(0, 0), level(0.36, 0.5), level(0.72, 0.86), level(1, 1)], foot = level(0, 0, 0.1).map(([a, , b]) => [a, low, b]), wall = ring(X, Z, 0.06, nx, nz).map(([a, b]) => [a, y + 0.28, b]), n = foot.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, c = f.v(tones[(i * 7) % 4], 0.07), e = f.v(rim, 0.12);
    for (let m = 0; m < 3; m++) f.poly([L[m][i], L[m][j], L[m + 1][j], L[m + 1][i]], c.map(v => v * (0.9 + 0.07 * m)));
    f.poly([foot[i], foot[j], L[0][j], L[0][i]], [e.map(v => v * 0.7), e.map(v => v * 0.7), c, c]); f.poly([wall[i], wall[j], foot[j], foot[i]], under);
  }
  const R = hx - (hz - 0.12) * 0.92 + 0.1, top = low + t + h; f.poly([...L[3]], tones[0]);
  f.beam([-R, top + 0.03, 0], [R, top + 0.03, 0], 0.62, 0.2, braid, { ends: 'both', under: false });
  for (let i = 0, m = rafters ? Math.round(2 * X / rafters) : 0; i <= m; i++) { const x = -X + 2 * X * i / m; f.spar([x, y + 0.2, Z], [x * (1 + 0.6 / hx), low - 0.02, hz - 0.2], 0.12, 0.12, C.red, C.greenHi); }
}

/** wing() of ../houses2 under straw instead of tiles; takes the same options, thatch: those of straw(). */
export function strawWing(s, { thatch = {}, over = 1.05, y = 0.4, H = 2.4, B = 0.16, ...o }) {
  const [x, z, turn] = [o.x ?? 0, o.z ?? 0, o.turn ?? 0], plate = y + H + B; let w;
  keep(s.k, (a, b) => b < plate + 0.225, () => { w = wing(s, { ...o, y, H, B, over, ends: ['hip', 'hip'], out: [over, over], rise: 1, look: { rafters: 0 } }); });
  straw(s.k.at(x, z, turn), { X: w.X, Z: w.Z, y: plate, over, ...thatch });
  return w;
}

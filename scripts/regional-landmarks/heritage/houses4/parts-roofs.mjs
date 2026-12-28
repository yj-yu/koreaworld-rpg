// Hip and gable roofs of Japanese style houses with straight slopes, and tiled walls of the yards round them.
import { COVER, gable, hip } from '../modern-east/parts-roofs.mjs';

const { max, round } = Math;
export const GREY = { ...COVER.tile, step: .3, lo: '#3f4448', hi: '#676d72', ridge: '#33373b' };

/**
 * Hipped skirt over the walls X, Z (half sizes) that ends at an inner rectangle of half depth iz, and a gable roof on top of it.
 * field: colour of the small gable walls, board: its barge boards. Returns the ridge height.
 */
export function hipGable(k, { X, Z, top, pitch = .5, over = .8, iz = Z * .5, end = .3, cover = GREY, board = '#4a3a2e', field = '#d9d4c6', slats = 0 }) {
  const r = hip(k, { X, Z, top, pitch, over, iz, cover }), low = r.y - .17, y1 = r.y + pitch * iz;
  gable(k, { X: r.x, Z: iz, top: low, pitch, over: .03, end, cover: { ...cover, rows: 1 }, board });
  for (const s of [1, -1]) {
    const g = k.at(s * (r.x + .03), 0, s * Math.PI / 2); g.poly([[-iz, r.y - .1, 0], [iz, r.y - .1, 0], [0, y1 - .1, 0]], field);
    for (let i = 1; i < slats; i++) { const u = -iz + 2 * iz * i / slats, h = (y1 - r.y) * (1 - Math.abs(u) / iz); g.box(u - .025, u + .025, r.y - .05, r.y + h - .12, 0, .04, board, { skip: 'nbt' }); }
  }
  return y1;
}

/** Wall from x 0 to L, seen from both sides: cast blocks or render, with a cap. cap: 'flat' or a cover for two small tiled slopes. */
export function yardWall(k, p, q, h, { t = .18, hex = '#a7a196', cap = 'flat', capHex = '#c2bcae', block = null, deep = 3 } = {}) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), f = k.at(p[0], p[1], Math.atan2(p[1] - q[1], q[0] - p[0]));
  f.box(0, L, -deep, h, -t / 2, t / 2, hex, { low: .82 });
  if (block) for (const s of [1, -1]) {
    const g = s > 0 ? f : f.at(L, 0, Math.PI), n = max(1, round(L / block)), m = round((h - .05) / .22);
    for (let j = 1; j < m; j++) g.poly([[0, h * j / m - .008, t / 2 + .006], [L, h * j / m - .008, t / 2 + .006], [L, h * j / m + .008, t / 2 + .006], [0, h * j / m + .008, t / 2 + .006]], '#7d776c');
    for (let j = 0; j < m; j++) for (let i = 1; i < n; i++) if ((i + j) % 2) { const u = L * i / n; g.poly([[u - .008, h * j / m, t / 2 + .007], [u + .008, h * j / m, t / 2 + .007], [u + .008, h * (j + 1) / m, t / 2 + .007], [u - .008, h * (j + 1) / m, t / 2 + .007]], '#7d776c'); }
  }
  if (cap === 'flat') f.box(-.03, L + .03, h, h + .08, -t / 2 - .05, t / 2 + .05, capHex, { skip: '' });
  else gable(f.at(L / 2, 0), { X: L / 2, Z: t / 2, top: h - .1, pitch: .55, over: .2, end: .02, cover: { ...cap, rows: 1 } });
  return f;
}

/**
 * Roof in two tiers: a wide shallow skirt from the walls X, Z up to an upper wall of height band that stands `back` inside them, and a
 * hip and gable roof on that. up: options of hipGable. wall: colours of the plaster and the timber of the band.
 */
export function twoTier(k, { X, Z, top, pitch = .32, over = 1.3, back = .9, band = .55, cover = GREY, up = {}, wall = ['#cfcabd', '#4a3d33'] }) {
  const r = hip(k, { X, Z, top, pitch, over, iz: Z - back, cover }), y = r.y + band;
  k.box(-r.x, r.x, r.y - .2, y, -r.z, r.z, wall[0], { skip: 'bt' });
  for (const s of [0, 1, 2, 3]) {
    const [L, D] = s % 2 ? [r.z, r.x] : [r.x, r.z], a = s * Math.PI / 2, f = k.at(D * Math.sin(a), D * Math.cos(a), a), n = round(L * 2 / .95);
    f.box(-L, L, r.y - .02, r.y + .12, 0, .05, wall[1], { skip: 'new' }); f.box(-L, L, y - .1, y + .05, 0, .06, wall[1], { skip: 'new' });
    for (let i = 0; i <= n; i++) { const x = -L + 2 * L * i / n; f.box(x - .05, x + .05, r.y, y, 0, .05, wall[1], { skip: 'nbt' }); }
  }
  return hipGable(k, { X: r.x, Z: r.z, top: y, pitch: .42, over: .6, cover, ...up });
}

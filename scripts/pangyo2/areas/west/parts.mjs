// Walls and a plain office tower used by both areas west of the expressway. World metres and metres above sea level, like site.mjs.
import { offset, groundSpan, ringArea, parapet, fin, along, GLASS, GLOW } from '../../site.mjs';
import { shopfront, planter, solar } from '../../facades.mjs';

/** Some windows with the light on (an estimate, the same on every run). Neighbouring panes are joined into one. */
function lights(a, e, s0, w, n, y0, y1, o, p, glow = 0x566a73) {
  for (let c = 0; c < n; c++) if (a.rnd() < p) { const k = Math.min(n - c, 1 + Math.floor(a.rnd() * 3)); e.quad(a.b, s0 + c * w + .08, s0 + (c + k) * w - .08, y0, y1, o, glow, GLOW); c += k; }
}
/** Tall slim uprights over glass, thin floor lines, a broad line every `group` floors. */
export function uprights(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 2.6, post = .3, out = .5, group = 3, band = .45, wall = 0xe9eae8, line = 0x8d9aa2, glass = 0x3d5a72, lit = .12, glow }) {
  const lo = a.up(y0), hi = lo + floors * h, n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  e.quad(a.b, s0, s1, lo, hi, 0, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h; lights(a, e, s0, w, n, y + .5, y + h - .2, .02, lit, glow);
    if (group && (floors - f) % group === 0) fin(a.b, e, s0, s1, y - band / 2, y + band / 2, 0, out * .7, wall); else e.quad(a.b, s0, s1, y - .14, y + .14, .03, line);
    e.quad(a.d, s0, s1, y + h * .3, y + h * .3 + .06, .03, 0x7f8c94);
  }
  fin(a.b, e, s0, s1, hi - band, hi, 0, out * .7, wall);
  for (let c = 0; c <= n; c++) { const s = Math.min(s1 - post / 2, Math.max(s0 + post / 2, s0 + c * w)); fin(a.b, e, s - post / 2, s + post / 2, lo, hi, 0, out, wall); if (c < n) e.quad(a.d, s0 + (c + .5) * w - .03, s0 + (c + .5) * w + .03, lo, hi, .04, 0x6f7c84); }
}
/** Ribbon windows between projecting floor bands. `wall` may be a list of colours taken in turn. */
export function ribbons(a, e, { s0 = 0, s1 = e.len, y0, floors, h, band = 1.3, out = .35, wall = 0xd9dadb, glass = 0x40596a, bay = 3, lit = .14, line = 0, pier = 0, glow }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, reach = out * .95; // bands meet at the corners
  e.quad(a.b, s0, s1, lo, lo + floors * h, 0, glass, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h, hex = Array.isArray(wall) ? wall[f % wall.length] : wall;
    fin(a.b, e, s0 - (s0 ? 0 : reach), s1 + (s1 < e.len ? 0 : reach), y, y + band, 0, out, hex); lights(a, e, s0, w, n, y + band, y + h, .02, lit, glow);
    if (line) e.quad(a.b, s0, s1, y + band * .45, y + band * .45 + .14, out + .015, line);
    for (let c = 1; c < n; c++) e.quad(a.d, s0 + c * w - .04, s0 + c * w + .04, y + band, y + h, .04, 0x98a2a7);
  }
  if (pier) for (let c = 0; c <= n; c += 2) { const s = Math.min(s1 - pier / 2, Math.max(s0 + pier / 2, s0 + c * w)); fin(a.b, e, s - pier / 2, s + pier / 2, lo, lo + floors * h, 0, out + .12, Array.isArray(wall) ? wall[0] : wall); }
}
/** Stone or metal wall with separate upright windows. */
export function punched(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 3, win = .55, tall = .62, wall = 0xd8d4ca, glass = 0x3c5262, lit = .14, joint = 0xaaa69c, glow }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, sill = h * (1 - tall) * .55;
  e.quad(a.b, s0, s1, lo, lo + floors * h, -.3, glass, GLASS);
  for (let f = 0; f <= floors; f++) fin(a.b, e, s0, s1, f ? lo + f * h - (h * (1 - tall) - sill) : lo, f < floors ? lo + f * h + sill : lo + f * h, -.3, 0, wall);
  for (let c = 0; c <= n; c++) fin(a.b, e, Math.max(s0, s0 + (c - (1 - win) / 2) * w), Math.min(s1, s0 + (c + (1 - win) / 2) * w), lo, lo + floors * h, -.3, 0, wall);
  for (let f = 0; f < floors; f++) { lights(a, e, s0, w, n, lo + f * h + sill, lo + (f + 1) * h - (h * (1 - tall) - sill), -.28, lit, glow); e.quad(a.d, s0, s1, lo + f * h - .02, lo + f * h + .02, .015, joint); }
}
/** Roof with parapet, machines and an optional solar field, over a world ring. */
export function roof(a, ring, y, { hex = 0xc9cbca, h = 1.2, floor = 0x9b9a94, core, coreH = 4.2, coreHex = 0xb7babb, green, sun } = {}) {
  parapet(a.b, a.ring(ring), a.up(y), h, hex, floor);
  if (core) { a.walls(core, e => { e.quad(a.b, 0, e.len, a.up(y), a.up(y + coreH), 0, coreHex); for (let i = 1; i < 6; i++) e.quad(a.d, 0, e.len, a.up(y + coreH * i / 6), a.up(y + coreH * i / 6) + .06, .02, 0x868b8d); }); a.slab(core, y + coreH, 0x8f918e); a.mass(core, y, y + coreH, coreHex, { wall: 10, open: true }); }
  if (green) a.slab(green, y + .12, 0x66794a);
  if (sun) solar(a, ...sun[0], y, sun[1]);
}
const mid = r => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
/** Ring shrunk towards its centre: a plain outline for roof cores. */
export const shrink = (r, kx, kz = kx) => { const c = mid(r), p = r[0], q = r[1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return r.map(([x, z]) => { const s = (x - c[0]) * u[0] + (z - c[1]) * u[1], t = -(x - c[0]) * u[1] + (z - c[1]) * u[0]; return [c[0] + s * kx * u[0] - t * kz * u[1], c[1] + s * kx * u[1] + t * kz * u[0]]; }); };
/**
 * Office tower on a convex plan: a set-back glass lobby, `floors` storeys above it and a roof.
 * skin(a, e, i, spec) draws one wall; default is ribbons. Returns the roof height above sea level.
 */
export function office(a, ring, { base = groundSpan(ring)[1] + .15, lobby = 5.4, lobbyFloors = 1, floors, h = 4.2, back = 2, skin = ribbons, spec = {}, hex = 0xb8bcbe, soffit = 0xb9bbb8, front = {}, roofing = {}, core = [.45, .5], far = 0x8d979d, plinth = 0xa9a79f, posts = 8, solid = true } = {}) {
  const lo = groundSpan(ring)[0] - 2, y0 = base + lobby, top = y0 + floors * h, inner = offset(ring, -back);
  a.walls(inner, e => shopfront(a, e, { low: lo, top: y0, bay: 2.8, lit: .5, ...front }));
  if (back > .8) {
    a.slab(ring, y0, soffit, { down: true });
    a.walls(offset(ring, -.35), e => { const n = Math.max(1, Math.round(e.len / posts)); for (let c = 0; c < n; c++) { const s = Math.min(e.len - .7, c * e.len / n); fin(a.b, e, s, s + .7, a.up(lo), a.up(y0), -.7, 0, hex); } });
  }
  a.walls(ring, (e, i) => { if (e.len < 1.6) return e.quad(a.b, 0, e.len, a.up(y0), a.up(top), 0, Array.isArray(spec.wall) ? spec.wall[0] : spec.wall ?? 0xd9dadb); skin(a, e, { y0, floors, h, ...spec, i }); });
  roof(a, offset(ring, .05), top, { hex, core: core && shrink(ring, ...core), ...roofing });
  if (solid) a.mass(ring, lo, top + 1.2, far);
  return top;
}
/** Low shrub beds along the front of a building, `o` metres out from edge i of a ring. */
export function beds(a, ring, i, o = 3.4, parts = [[.08, .34], [.62, .92]]) {
  const p = ring[i], q = ring[(i + 1) % ring.length], s = ringArea(ring) > 0 ? 1 : -1;
  for (const [t0, t1] of parts) { const u = along(p, q, t0, o * s), v = along(p, q, t1, o * s); planter(a, u, v, Math.max(a.ground(...u), a.ground(...v)) + .02); }
}

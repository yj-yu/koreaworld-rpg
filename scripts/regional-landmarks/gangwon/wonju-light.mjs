// Low triangle buildings, balustrades and yard walls that stand beside the main halls of the Wonju group.
import { C, roof } from './wonju-hanok.mjs';
export const RED = '#8c2f25', OCH = '#c79d4c';
const GRN = C.green;

// light parts for the secondary buildings: walled body with a tiled roof, balustrade, tiled yard wall
export const shed = (f, X, Z, h, { over = 0.9, overEnd = 0.6, rise = 1.5, kind = 'matbae', pitch = 1.4, rafters = 0, base = 0.4, body = OCH, open = false, ends = true, gable = OCH, trim = RED, beam = GRN, lift = 0.2, rows = 1 } = {}) => {
  f.box(-X - 0.5, X + 0.5, -4, base, -Z - 0.5, Z + 0.5, C.stone, { low: 0.7 });
  const col = [-X, X].flatMap(x => [[x, -Z], [x, Z]]); for (const [x, z] of col) f.box(x - 0.14, x + 0.14, base, base + h, z - 0.14, z + 0.14, trim, { skip: 'bt' });
  if (!open) f.box(-X, X, base, base + h, -Z, Z, body, { skip: 'bt' }); else if (ends) for (const x of [-X, X]) f.box(x - 0.06, x + 0.06, base, base + h, -Z, Z, body, { skip: 'btns' });
  for (const z of [-Z, Z]) f.beam([-X - 0.4, base + h - 0.05, z], [X + 0.4, base + h - 0.05, z], 0.34, 0.34, beam, { ends: 'both', endCol: C.ochre });
  roof(f, { lod: 2, EX: X + (kind === 'matbae' ? overEnd : over), EZ: Z + over, eave: base + h + 0.25, rise, kind, pitch, rows, rafters, plate: base + h, wallX: X, wallZ: Z, lift, rafterCol: C.red, tip: C.greenHi, gable });
};
export const rail = (f, p, q, h, c) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), g = f.at(p[0], p[2], Math.atan2(-(q[2] - p[2]), q[0] - p[0]), p[1]), n = Math.max(1, Math.round(L / 3)); g.box(0, L, h - 0.09, h, -0.06, 0.06, c, { skip: 'ew' }); g.box(0, L, 0, 0.12, -0.06, 0.06, c, { skip: 'ewb' }); g.box(0, L, 0.16, h * 0.55, -0.02, 0.02, C.greenHi, { skip: 'ewb' }); for (let i = 0; i <= n; i++) g.box(L * i / n - 0.05, L * i / n + 0.05, 0.1, h + 0.1, -0.05, 0.05, c, { skip: 'b' }); };
export const wall = (k, p, h = 2.2, body = '#a5785a') => { for (let i = 0; i + 1 < p.length; i++) { const [x0, z0, g0 = 0] = p[i], [x1, z1, g1 = 0] = p[i + 1], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)), y = [g0 + h - 0.35, g1 + h - 0.35], b = f.v(body, 0.1), st = f.v(C.stone, 0.12);
  for (const s of [1, -1]) { const F = (u0, u1, v0, v1, z0, z1, c) => { const q = [[0, u0, s * z0], [L, u1, s * z0], [L, v1, s * z1], [0, v0, s * z1]]; f.poly(s > 0 ? q : q.reverse(), c); }; F(-3, -3, g0 + 0.7, g1 + 0.7, 0.27, 0.27, st); F(g0 + 0.7, g1 + 0.7, y[0], y[1], 0.25, 0.25, [b, b, b.map(v => v * 0.6), b.map(v => v * 0.6)]); F(y[0], y[1], y[0] + 0.32, y[1] + 0.32, 0.55, 0.1, f.v(C.tile, 0.1)); }
  f.beam([0, y[0] + 0.36, 0], [L, y[1] + 0.36, 0], 0.22, 0.2, C.ridge, { ends: 'both', under: false }); for (const [x, g, yy] of [[0, g0, y[0]], [L, g1, y[1]]]) f.box(x - 0.02, x + 0.02, g - 1, yy + 0.1, -0.26, 0.26, C.stone, { skip: 'nsbt' }); } };

// The stream round a bridge: loose boulders, dressed or boulder walls along the banks and a sheet of still water where the game draws none.
import { boulder } from '../halls-south/parts-rock.mjs';
import { GLASS } from '../../../lib/modern-kit.mjs';
import { lerp, range } from '../works/parts-site.mjs';
import { spandrel } from './parts-arch.mjs';

/** Boulders half sunk in the ground at(x, z). places: [x, z, size factor]. */
export function boulders(k, at, places, { tones, size = .7, detail = { nu: 9, nv: 5 } }) {
  places.forEach(([x, z, s = 1], i) => { const r = size * s * (.7 + .5 * k.rng());
    boulder(k, x, at(x, z) + r * .1, z, r * (.9 + .5 * k.rng()), r * .75, r, tones[i % tones.length], i * 7 + 3, detail);
  });
}

/** Water at height y within x and z half sizes. Its outline follows the ground, so that the sheet ends at the shore. */
export function pool(k, at, { y, x, z, cx = 0, hex = '#53605a', n = 10 }) {
  const shore = (v, s) => { let u = 0; while (u < x && at(cx + s * (u + .5), v) < y + .05) u += .5; return cx + s * Math.max(.01, u); };
  const rows = range(n + 1, i => { const v = lerp(-z, z, i / n); return at(cx, v) < y ? [v, shore(v, -1), shore(v, 1)] : null; });
  for (let i = 0; i < n; i++) if (rows[i] && rows[i + 1]) { const [a, l, r] = rows[i], [c, m, q] = rows[i + 1]; k.poly([[m, y, c], [q, y, c], [r, y, a], [l, y, a]], k.v(hex, .03), GLASS); }
}

/** Retaining wall from [x, z] to [x, z], seen from its right-hand side when walking along it, top(t) and foot(t) along the way 0 to 1. */
export function bankWall(k, [x0, z0], [x1, z1], top, foot, opt) {
  const l = Math.hypot(x1 - x0, z1 - z0), f = k.at((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), t = x => Math.min(1, Math.max(0, x / l + .5));
  spandrel(f, -l / 2, l / 2, x => foot(t(x)) - .4, x => top(t(x)), [], opt);
}

/** Tufts of dry reeds or tall grass: crossed blades on the ground. places: [x, z, height]. */
export function reeds(k, at, places, { tones = ['#a8945e', '#94824f', '#b8a571', '#87803f'], blades = 14, spread = .55 } = {}) {
  for (const [x, z, h] of places) for (let i = 0; i < blades; i++) {
    const a = k.rng() * 6.28, r = spread * Math.sqrt(k.rng()), X = x + r * Math.cos(a), Z = z + r * Math.sin(a), y = at(X, Z) - .1, t = h * (.55 + .5 * k.rng()), b = k.rng() * 3.14, dx = .06 * Math.cos(b), dz = .06 * Math.sin(b), l = .3 * t * (k.rng() - .5), c = k.v(tones[i % tones.length], .1);
    const P = [[X - dx, y, Z - dz], [X + dx, y, Z + dz], [X + l + dz, y + t, Z + l - dx]]; k.poly(P, c); k.poly([...P].reverse(), c);
  }
}

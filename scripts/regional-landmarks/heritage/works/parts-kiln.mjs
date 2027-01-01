// Climbing kilns: clay vaults that follow a slope, firewood, jars, earth banks. Works on the Kit of wonju-hanok.
import { hexToLinear } from '../../../lib/heritage-park-kit.mjs';
import { sheet } from '../../../lib/modern-kit.mjs';
import { lerp, range } from './parts-site.mjs';

const { sin, cos, PI, abs, sign, max, min } = Math;
export const mixHex = (a, b, t) => { const p = hexToLinear(a), q = hexToLinear(b), s = min(1, max(0, t)); return p.map((v, i) => lerp(v, q[i], s)); };
// Smooth unevenness of hand laid clay, about -1 to 1.
export const lumps = (x, z) => .5 * sin(x * 2.3 + z * 1.7) + .3 * sin(x * 5.1 - z * 3.9 + 1.3) + .2 * sin(x * 9.7 + z * 7.3 + .4);

// Vault along x: half width, crown height and floor are functions of x. round 1 is a circle, less is boxier. tone(x, t) gives the
// colour, t = 0 at the foot and 1 on the crown.
export function vault(k, x0, x1, { half, crown, floor, tone, nu = 60, nv = 14, round = .8, rough = .03, sink = .5 }) {
  const f = (u, v) => {
    const x = lerp(x0, x1, u), c = cos(PI * v), s = sin(PI * v), e = rough * lumps(x, v * 5), y = crown(x) * (max(0, s) ** round);
    return k.w([x, floor(x) + y + e * s - (s < .02 ? sink : 0), -sign(c) * abs(c) ** round * (half(x) + e)]);
  };
  sheet(k.b, f, nu, nv, (u, v) => tone(lerp(x0, x1, u), sin(PI * v)));
}
// Flat end of a vault at x, dir 1 looks along +x.
export function vaultEnd(k, x, dir, { half, crown, floor, round = .8, sink = .5 }, hex, n = 12) {
  const P = range(n + 1, i => { const a = PI * i / n, c = cos(a); return [x, floor + crown * max(0, sin(a)) ** round - (i % n ? 0 : sink), sign(c) * abs(c) ** round * half]; });
  k.poly(dir > 0 ? P : P.reverse(), hex);
}

// Bank of earth as a grid: the higher of its own shape and the ground, which it leaves below the surface at the rim.
export function bank(k, [x0, x1, z0, z1], shape, ground, { nu = 28, nv = 20, tones = ['#6f7a4c', '#8a7f58', '#7c6d50'], bury = .35 } = {}) {
  const y = (x, z) => { const g = ground(x, z), s = shape(x, z); return s > g ? s : g - bury; };
  sheet(k.b, (u, v) => { const x = lerp(x0, x1, u), z = lerp(z0, z1, v); return k.w([x, y(x, z), z]); }, nu, nv,
    (u, v) => { const x = lerp(x0, x1, u), z = lerp(z0, z1, v), n = .5 + .5 * lumps(x * .5, z * .6); return mixHex(tones[0], n > .6 ? tones[1] : tones[2], .7 * n); });
}

// Stack of split logs, ends towards +z: w wide, h high, d deep. The ends are drawn one by one.
export function woodpile(k, x, y, z, w, h, d, { log = .17, tones = ['#b98f5e', '#a27a4e', '#c7a272', '#8f6a45', '#b08355'] } = {}) {
  const top = i => h * (.9 + .1 * sin(i * 1.7)), n = max(2, Math.round(w / log)), m = Math.round(h / log);
  k.box(x - w / 2, x + w / 2, y - .1, y + h * .93, z - d, z - .04, '#5a4633');
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const r = log * (.42 + .1 * k.rng()), cx = x - w / 2 + (i + .5 + (j % 2) * .3 - .15) * log, cy = y + (j + .5) * log * .97, a0 = k.rng() * 2, s = 3 + (k.rng() * 3 | 0), o = z + (k.rng() - .5) * .12;
    if (cy > y + top(i)) continue;
    k.poly(range(s, t => { const a = a0 + t / s * 2 * PI; return [cx + r * cos(a), cy + r * sin(a), o]; }), k.v(tones[k.rng() * tones.length | 0], .12));
  }
}

// Glazed storage jar (onggi) with its lid, s = height in metres.
export function jar(k, x, z, y, s, { hex = '#4a2f22', n = 8, lid = true } = {}) {
  const P = [[.2, 0], [.36, .3], [.4, .55], [.33, .8], [.24, .9], [.28, .96]].map(([r, v]) => [r * s, y + v * s]), c = k.v(hex, .15);
  for (let i = 0; i + 1 < P.length; i++) k.cyl(x, z, P[i][1], P[i + 1][1], P[i][0], P[i + 1][0], n, i === 2 ? c.map(v => v * 1.35) : c);
  if (lid) k.cyl(x, z, y + .96 * s, y + 1.05 * s, .31 * s, .1 * s, n, c.map(v => v * .85), { cap: true }); else k.cyl(x, z, y + .955 * s, y + .96 * s, .28 * s, .27 * s, n, '#1c1410', { cap: true });
}

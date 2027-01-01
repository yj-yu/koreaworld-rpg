// What turns under the canopies of Magic Land: robot cars, boats, tea cups and planes.
import { PI, sin, cos, WALL, bar, lathe } from './kit.mjs';
import { TENT_SEAT, tentCount } from '../../../public/rides/everland/sizes.js';

const PAINT = { cars: ['#d23b34', '#f2b632', '#3b83c4', '#4f9f5a'], boats: ['#8a5a34', '#a06c3e'], cups: ['#f3e7d8', '#e79fb4', '#8fbcd4'], planes: ['#f0c23c', '#d8483e', '#4a90c0'] };
export function canopyRide(b, kind, r) {
  const n = tentCount(r), q = r * .62, C = PAINT[kind], y = .12; lathe(b, 0, 0, [[r * .84, y + .18], [r * .84, y + .38], [r * .22, y + .38]], ['#8f8578', '#c8bca4'], { sides: 24, smooth: false }); lathe(b, 0, 0, [[r * .21, y + .3], [r * .21, y + 2.6]], '#ded5c2', { sides: 12 });
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, cx = q * cos(a), cz = q * sin(a), c = C[i % C.length], t = [-sin(a), cos(a)], at = (u, h, w) => [cx + t[0] * u + cos(a) * w, h, cz + t[1] * u + sin(a) * w];
    if (kind === 'cups') { lathe(b, cx, cz, [[.4, y + .4], [.95, y + 1.3], [.86, y + 1.3], [.5, y + .75], [0, y + .75]], [c, '#fff6e6', '#b98a5c', '#b98a5c'], { sides: 10 }); continue; }
    const lift = TENT_SEAT[kind][0] + (kind === 'planes' ? .5 * sin(a * 2) : kind === 'boats' ? .3 * sin(a * 3) : 0), L = kind === 'boats' ? 1.5 : 1.15, W = .5; if (kind !== 'cars') bar(b, [r * .2 * cos(a), 1.8, r * .2 * sin(a)], at(0, lift + .2, -.5), .07, '#d9dcd8');
    const hi = lift + .55, S = [at(-L * .8, lift, -W), at(L * .7, lift, -W), at(L * .7, lift, W), at(-L * .8, lift, W)], T = [at(-L, hi, -W * 1.1), at(L, hi + .15, -W * .5), at(L, hi + .15, W * .5), at(-L, hi, W * 1.1)];
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; b.pushQuad(WALL, S[k], S[m], T[m], T[k], c); b.pushQuad(WALL, S[m], S[k], T[k], T[m], '#5a4634'); } b.pushQuad(WALL, ...S.map(p => [p[0], p[1] + .1, p[2]]).reverse(), '#3d3a38'); bar(b, at(-.5, hi - .1, 0), at(-.62, hi + .55, 0), .34, '#2f3034', { r2: .06, caps: true });
    if (kind === 'planes') { const w = [at(.45, lift + .3, 1.4), at(-.1, lift + .3, 1.4), at(-.1, lift + .3, -1.4), at(.45, lift + .3, -1.4)]; b.pushQuad(WALL, ...w, '#f4efe2'); b.pushQuad(WALL, ...w.reverse(), '#e4dcc8'); }
  }
}

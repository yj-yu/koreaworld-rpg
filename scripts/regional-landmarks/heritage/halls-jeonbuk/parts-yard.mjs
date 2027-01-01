// Things that stand in a temple yard: lanterns, small pagodas, steles and shrubs.
import { addStoneLantern, addBlob } from '../../../lib/heritage-park-kit.mjs';
import { C } from '../../gangwon/wonju-hanok.mjs';

export function shrub(k, x, z, y, r, { hex = '#4f7a3c', sub = 1, h = r * .8 } = {}) { addBlob(k.b, { x, y: y + h * .75, z, rx: r, ry: h, rz: r, hex, jit: .16, sub }); }
export const lantern = (k, x, z, y, s = 1, glow = true) => addStoneLantern(k.b, { x, z, y, scale: s, glow });
// Three to seven storey stone pagoda: stepped plinth, bodies and wide thin roof stones that shrink upwards.
export function pagoda(k, x, z, y, { w = 1.1, n = 3, fall = .8, body = .62, first = 1.3, tone = '#b3ada1' } = {}) {
  const f = k.at(x, z), slab = (a, y0, y1, h, o = {}) => f.box(-a, a, y0, y1, -a, a, h || tone, { skip: 'b', amt: .06, low: .85, ...o });
  slab(w * .95, y - 1, y + .18); slab(w * .72, y + .18, y + .62); slab(w * .84, y + .62, y + .74);
  let q = y + .74, a = w * .5;
  for (let i = 0; i < n; i++) {
    const h = body * (i ? .5 * fall ** (i - 1) : first), e = a * 1.62, t = .16 * fall ** i + .05; slab(a, q, q + h); q += h;
    slab(a * 1.25, q, q + t * .6); q += t * .6;
    const P = [[-e, e], [e, e], [e, -e], [-e, -e]], u = a * .86; f.box(-e, e, q, q + t * .5, -e, e, tone, { skip: 't', amt: .06, low: .7 });
    P.forEach(([X, Z], j) => { const [X2, Z2] = P[(j + 1) % 4], m = u / e; f.poly([[X, q + t * .5, Z], [X2, q + t * .5, Z2], [X2 * m, q + t * 1.7, Z2 * m], [X * m, q + t * 1.7, Z * m]], k.v(tone, .08)); }); q += t * 1.7; a *= fall;
  }
  slab(a * .5, q - .02, q + .16); f.cyl(0, 0, q + .16, q + .5, a * .42, a * .1, 6, tone, { cap: true });
  return q + .5;
}
export const stele = (k, x, z, y, h = 1.6, w = .55) => { k.box(x - w, x + w, y - .6, y + .3, z - .3, z + .3, C.stone); k.box(x - w * .62, x + w * .62, y + .3, y + h, z - .11, z + .11, '#6c6a66'); k.box(x - w * .8, x + w * .8, y + h, y + h + .22, z - .22, z + .22, C.stone, { skip: '' }); };

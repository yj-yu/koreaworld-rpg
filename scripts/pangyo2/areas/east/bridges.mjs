// Two footbridges over Changeop-ro between the I-Square blocks: a white truss at the second floor and a curved deck on forked columns at the third.
import { tube, along } from '../../site.mjs';
import { rail } from '../../facades.mjs';
import { W, strip, stripMass, gallery, fork, F2, F3, WHITE, PAVE } from './kit.mjs';

export function build(a) {
  // White truss, between C1 and the walk round the pond.
  const line = [[812, 640], [738, 935], [700, 1088], [668, 1150]].map(p => W(...p)), s = strip(line, [5.4, 5.4, 5.6, 6]);
  gallery(a, s.ring, F2, { closed: [3, 7], thick: 1.1, fascia: WHITE, handrail: false }); stripMass(a, s, F2 - 1.1, F2);
  for (const side of [s.left, s.right]) {
    const n = 8, p = side[0], q = side[1], at = (t, y) => { const [x, z] = a.at(along(p, q, t)); return [x, a.up(y), z]; }, hi = F2 + 3.3;
    tube(a.b, [at(.03, hi), at(1, hi)], .3, WHITE, { sides: 4 }); tube(a.b, [at(0, F2 + .1), at(1, F2 + .1)], .34, WHITE, { sides: 4 });
    for (let i = 0; i < n; i++) tube(a.b, [at(i / n, i % 2 ? hi : F2), at((i + 1) / n, i % 2 ? F2 : hi)], .3, WHITE, { sides: 4 });
    rail(a, side.map(r => { const [x, z] = a.at(r); return [x, a.up(F2) + .1, z]; }), { h: 1.1, gap: 3, bars: 2, hex: 0xb9c0c3 });
  }
  for (const t of [.12, .97]) { const [x, z] = a.at(along(line[0], line[1], t)), g = a.ground(...along(line[0], line[1], t)); tube(a.b, [[x, a.up(g - 2), z], [x, a.up(F2 - 1), z]], .8, 0xc4c3be, { sides: 8 }); }

  // Curved deck to the terrace of the tower: broad at both ends, a slim waist, pale panels below.
  const c = [[868, 655], [878, 715], [890, 790], [905, 865], [922, 940], [940, 1000], [952, 1032]].map(p => W(...p)), w = [8, 5.6, 4.6, 4.2, 4.6, 6.2, 9];
  const deck = strip(c, w), keel = strip(c, w.map(v => v * .55));
  gallery(a, deck.ring, F3, { closed: [6, 13], thick: .5, fascia: WHITE, floor: PAVE, soffit: 0xd8d3cb }); stripMass(a, deck, F3 - 1.8, F3);
  const P = ([x, z], y) => { const [u, v] = a.at([x, z]); return [u, a.up(y), v]; };
  for (let i = 0; i + 1 < c.length; i++) {
    for (const [o, k] of [[deck.left, keel.left], [deck.right, keel.right]]) { const n = [o[i][0] - c[i][0], -1.5, o[i][1] - c[i][1]], l = Math.hypot(...n); a.b.pushQuad(0, P(o[i], F3 - .5), P(o[i + 1], F3 - .5), P(k[i + 1], F3 - 1.8), P(k[i], F3 - 1.8), 0xe0dbd2, n.map(v => v / l)); }
    a.b.pushQuad(0, P(keel.left[i], F3 - 1.8), P(keel.left[i + 1], F3 - 1.8), P(keel.right[i + 1], F3 - 1.8), P(keel.right[i], F3 - 1.8), 0xd8d3cb, [0, -1, 0]);
  }
  for (const t of [1, 5]) fork(a, c[t], a.ground(...c[t]) - 2, F3 - 1.7, [1.5, .4]);
}

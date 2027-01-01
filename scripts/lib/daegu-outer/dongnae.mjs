// Bukjangdae, north command post of the Dongnae town wall, on its hilltop, with the
// restored wall just below it on the north side.
// Published (encykorea.aks.ac.kr E0016385): north command post, wall and parapet restored
// from 1979; standing stone wall 1.5 to 3 m high and about 2.4 m wide at the top. Position
// and the 11.5 by 9.5 m roof plan: map footprint (OpenStreetMap, ODbL). Ground: terrain
// model. Estimated: three by two bays, heights, colours, line and stones of the wall.
// Frame: true axes, x east, z south. The front looks south over the town.
import { createLeveled, addBox } from '../leveled-kit.mjs';
import { place, tone, terrace, steps, C } from './hanok.mjs';
import { STONE, CAP, TURF, facing, face, parapet, pavilion } from './rampart.mjs';

/** Wall line [x, z, ground on the outer side] from west to east, along the ridge. */
export const LINE = [[-48, -7, -4.6], [-38, -9.5, -3], [-26, -11, -2.5], [-12, -11.6, -2.1], [4, -11.6, -1.6], [16, -11, -2], [28, -10, -3], [38, -9, -3.7], [48, -7.5, -3.9]];
const HT = 2.6, W = 2.4;

export function dongnae() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, seed: 22 }), { b, d } = L;
  place(L, { ry: -.04 }, L => {
    const y = 1.1;
    terrace(L.b, -5.6, 5.6, -4.5, 4.5, -1.6, y, { course: .5, len: 1.1, hex: STONE, cap: CAP }); steps(L.b, -1.3, 1.3, 4.5, 6.2, -.6, y, 5, CAP); for (const s of [-1, 1]) addBox(L.b, s * 1.3 - .16 + s * .16, s * 1.3 + .16 + s * .16, -.8, y + .05, 4.5, 5.5, tone(STONE, 1.05));
    pavilion(L, { xs: [-4.1, -1.45, 1.45, 4.1], zs: [-3, 0, 3], y, h: 3.75, floor: .75, X: 5.85, Z: 4.75, rise: 3, r: .2, brackets: 3 });
    steps(L.b, -.9, .9, 3.35, 4.2, y, y + .75, 3, 0x8d6c4c);
  });
  // Wall: outer face, walk, low inner face, turf shoulder. Parapet on the walk.
  LINE.slice(1).forEach(([x1, z1, g1], i) => {
    const [x0, z0, g0] = LINE[i], top = Math.max(g0, g1) + HT, l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l * W, nz = -(x1 - x0) / l * W; // outward is north
    const e = facing([x0, z0], [x1, z1], [x0 + nx * 20, z0 + nz * 20]), I = [[x0 - nx, z0 - nz], [x1 - nx, z1 - nz]], lo = Math.min(g0, g1);
    face(b, e, lo - .3, top, { seed: 30 + i, course: .5, len: 1.05, base: .8, foot: 2 }); parapet(L, e, top, { seed: i, step: 2.4, h: 1 });
    b.pushQuad(0, [x0, top, z0], [x1, top, z1], [I[1][0], top, I[1][1]], [I[0][0], top, I[0][1]], 0xa59a80, [0, 1, 0]);
    const q = facing(I[0], I[1], [x0 - nx * 20, z0 - nz * 20]); q.quad(b, 0, q.len, lo - 1.5, top, 0, tone(STONE, .9)); for (let k = 1; k < 4; k++) q.quad(d, 0, q.len, top - k * .5 - .015, top - k * .5 + .015, .01, C.joint); q.quad(d, 0, q.len, top - .14, top, .05, CAP);
    b.pushQuad(0, q.p(0, top - 1.1, .02), q.p(q.len, top - 1.1, .02), q.p(q.len, Math.min(top - 1.4, 0) - .9, 3), q.p(0, Math.min(top - 1.4, 0) - .9, 3), TURF, [-nx, W * 1.4, -nz]);
    for (const [x, z, a, c, k] of [[x0, z0, I[0][0], I[0][1], -1], [x1, z1, I[1][0], I[1][1], 1]]) b.pushQuad(0, [x, lo - 2, z], [a, lo - 2, c], [a, top, c], [x, top, z], tone(STONE, .85), [k * (x1 - x0), 0, k * (z1 - z0)]);
  });
  const seg = LINE.slice(1).map(([x1, z1, g1], i) => { const [x0, z0, g0] = LINE[i], l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l * W, nz = -(x1 - x0) / l * W; return { pts: [[x0, z0], [x1, z1], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]].map(p => p.map(v => +v.toFixed(2))), h: +(Math.max(g0, g1) + HT + 1).toFixed(2) }; });
  return { L, coll: [...[-4.1, -1.45, 1.45, 4.1].flatMap(x => [-3, 0, 3].filter(z => z || Math.abs(x) > 2).map(z => [x - .22, x + .22, z - .22, z + .22, 5].map(v => +v.toFixed(2)))), ...seg] };
}

// Priests' house of Eonyang: two storeys on the low side of the slope, one on the high side, ridge along x.
// The gable with the chimney looks to +x (down the slope), dormers and lean-to to -z, the verandah to +z.
import { box, rubble } from '../churches-east/parts-walls.mjs';
import { slope } from '../churches-east/parts-roofs.mjs';
import { board, shrub } from '../churches-east/parts-yard.mjs';
import { chimney } from './parts-brickwork.mjs';
import { dress, wall } from './parts-openings.mjs';

const BLUE = '#4d9fbd', LINE = '#6db3cc', EDGE = '#3c7f99', PAINT = '#e9e8e2', BRICK = { tones: ['#96523f', '#a05c48', '#8a4a39'], line: '#b98f7e' };
const roof = { hex: BLUE, seam: LINE, pitch: 1.2, soffit: '#d9d7cf', fascia: EDGE, t: .12 }, sashes = { trim: '#c4c0b4', tw: .14, td: .06, frame: PAINT, glass: '#46535a', warm: '#b18d55', nv: 2, nh: 3, d: .16, sillHex: '#c4c0b4' };

/** L along the ridge, D across. Floor of the upper storey at y 0, the cellar opens 2.6 m lower on the side of +x. */
export function priestsHouse(k, { L, D, stone, bed, cut }) {
  const X = L / 2, Z = D / 2, EAVE = 3.2, RIDGE = 6.5, BASE = -6, all = (f, P, H, from, o) => { wall(f, P, H, bed, { ...sashes, ...o }); rubble(f, P.map(([u, y]) => [u, Math.max(y, from)]), H, { h: .6, w: 1.4, tones: stone, d: .04, gap: .022 }); };
  const quoins = (f, half, from, y1) => { for (const s of [-1, 1]) for (let i = 0, y = from; y < y1 - .3; i++, y += .8) { const w = i % 2 ? .62 : .4, u = s * (half - w / 2); f.box(u - w / 2, u + w / 2, y + .02, y + .78, 0, .06, cut, { skip: 'nbt' }); } };
  { // gable down the slope: attic, floor and cellar, with the blue cellar door
    const f = k.at(X, 0, Math.PI / 2), P = [[-Z, BASE], [Z, BASE], [Z, EAVE], [0, RIDGE - .1], [-Z, EAVE]], H = [box(0, 3.35, 1, 1.45), box(.1, .55, 1, 1.5), box(2.7, -.5, .9, .95)], A = box(-2.6, -1.75, .95, 1.75); all(f, P, [...H, A], -3.2, { lit: 0, nv: 1, nh: 1, tw: 0, sillHex: null, frame: '#79a8b8', glass: '#79a8b8' }); dress(f, H, { ...sashes, d: .12, lit: 2 }); f.box(-3.15, -2.05, .04, .18, 0, .1, cut, { skip: 'n' }); quoins(f, Z, -3, EAVE);
  }
  { const f = k.at(-X, 0, -Math.PI / 2); all(f, [[-Z, BASE], [Z, BASE], [Z, EAVE], [0, RIDGE - .1], [-Z, EAVE]], [box(0, 3.35, 1, 1.45), box(-2, .75, 1, 1.5), box(2, .75, 1, 1.5)], -.2, { lit: 2 }); quoins(f, Z, 0, EAVE); }
  { // long side with dormers and the lean-to
    const f = k.at(0, -Z, Math.PI); all(f, box(0, BASE, L, EAVE - BASE), [box(-3.6, .6, 1.05, 1.5), box(-1.5, 1.2, .8, .75)], -2.8, { lit: 1 }); quoins(f, X, -2.6, EAVE);
    const u0 = .4, u1 = X - .1, d = 2.3, g = f.at((u0 + u1) / 2, d), w = (u1 - u0) / 2; g.box(-w, w, BASE, 2.15, -d, 0, stone[1], { skip: 'nbt' }); rubble(g, box(0, -1.6, 2 * w, 3.75), [box(1.1, .1, 2.3, 1.85)], { h: .6, w: 1.4, tones: stone, d: .04, gap: .022 });
    g.box(-.15, 2.35, .05, 1.95, 0, .14, '#d9d6cb', { skip: 'n' }); g.poly([[.02, .2, .15], [2.18, .2, .15], [2.18, 1.8, .15], [.02, 1.8, .15]], '#355448'); for (const u of [.74, 1.46]) g.box(u - .03, u + .03, .2, 1.8, .14, .19, '#d9d6cb', { skip: 'nb' }); // green notice boards under the small roof
    slope(f, [[u0 - .3, 2.2, d + .4], [u1 + .35, 2.2, d + .4], [u1 + .35, 3.75, -.45], [u0 - .3, 3.75, -.45]], roof);
    for (const x of [-3.7, 0, 3.7]) dormer(f, x, 1.05, EAVE, RIDGE, Z);
    f.box(-.55, -.45, -2.4, EAVE - .1, .02, .12, '#9fa39f', { skip: 'nb' });
  }
  { // verandah in two tiers on posts, its slope a continuation of the roof
    const f = k.at(0, Z); all(f, box(0, BASE, L, EAVE - BASE), [box(-4, 0, 1, 2.1), box(-1.3, .6, 1, 1.5), box(1.4, .6, 1, 1.5), box(4.1, 0, 1, 2.1)], -2.8, { lit: 2 });
    const d = 2; f.box(-X, X, -.18, 0, 0, d, '#c9c5ba', { skip: 'n' }); for (let i = 0; i < 6; i++) { const u = -X + .12 + (L - .24) * i / 5; f.box(u - .09, u + .09, BASE, 2.35, d - .2, d - .02, PAINT, { skip: 'b' }); } f.box(-X, X, 2.3, 2.5, d - .2, d, PAINT, { skip: '' });
    for (const y of [.42, .85]) f.box(-X, X, y, y + .07, d - .13, d - .07, PAINT, { skip: '' }); for (let i = 1; i < 16; i++) f.box(-X + L * i / 16 - .02, -X + L * i / 16 + .02, 0, .85, d - .12, d - .08, PAINT, { skip: 'nbt' });
    slope(f, [[-X - .3, 2.42, d + .3], [X + .3, 2.42, d + .3], [X + .3, EAVE + .28, -.42], [-X - .3, EAVE + .28, -.42]], roof);
  }
  const e = EAVE - .12, z = Z + .35, x = X + .45; slope(k, [[-x, e, z], [x, e, z], [x, RIDGE, 0], [-x, RIDGE, 0]], roof); slope(k, [[x, e, -z], [-x, e, -z], [-x, RIDGE, 0], [x, RIDGE, 0]], roof); k.beam([-x, RIDGE + .04, 0], [x, RIDGE + .04, 0], .26, .1, EDGE, { ends: 'both', under: false });
  chimney(k, X - .55, -.2, RIDGE - 1, RIDGE + 1.5, .85, .7, BRICK, { pots: 1 }); chimney(k, -X + 1.6, -.9, RIDGE - 1.4, RIDGE + 1.3, .7, .7, BRICK, { pots: 1 });
  board(k, X - 1.6, -Z - 3.6, .75, Math.PI, { w: .9 }); [[1.2, 1], [2.9, .8], [4.4, .75]].forEach(([u, r], i) => shrub(k, u, -Z - 1.1, .15 - i * .15, r * .8, { h: r * .7, seed: 81 + i }));
}
/** Dormer with a two light window on the slope towards +z of f. */
function dormer(f, u, w, eave, ridge, run) {
  const zf = -.55, y0 = eave + (ridge - eave) * .55 / run, y1 = y0 + 1.05, back = z => -run * (z - eave) / (ridge - eave), F = f.at(u, zf);
  F.poly([[-w / 2, y0 - .1, 0], [w / 2, y0 - .1, 0], [w / 2, y1, 0], [0, y1 + .42, 0], [-w / 2, y1, 0]], PAINT); F.poly([[-w / 2 + .1, y0 + .12, .02], [w / 2 - .1, y0 + .12, .02], [w / 2 - .1, y1 - .04, .02], [-w / 2 + .1, y1 - .04, .02]], '#46535a', 1); F.box(-.03, .03, y0 + .12, y1 - .04, .02, .05, PAINT, { skip: 'nbt' });
  const zb = back(y1) - zf, zt = back(y1 + .42) - zf, o = .16; for (const s of [-1, 1]) { const T = [[s * w / 2, y0 - .1, 0], [s * w / 2, y1, zb], [s * w / 2, y1, 0]]; F.poly(s > 0 ? T : T.reverse(), PAINT); const Q = [[s * (w / 2 + o), y1 - .11, o], [s * (w / 2 + o), y1 - .11, zb + .1], [0, y1 + .46, zt], [0, y1 + .46, o]]; F.poly(s > 0 ? Q : Q.reverse(), BLUE); const B = [[s * (w / 2 + o), y1 - .11, o], [0, y1 + .46, o], [0, y1 + .34, o], [s * (w / 2 + o), y1 - .23, o]]; F.poly(s > 0 ? B : B.reverse(), EDGE); }
}

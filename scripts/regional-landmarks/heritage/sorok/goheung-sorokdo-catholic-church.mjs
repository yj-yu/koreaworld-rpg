// Catholic church for the patients of Sorokdo (1961), built with their own hands: a rendered brick nave in pale yellow under a green
// sheet roof with blue eaves, a broad flat tower before its gable, a figure of Mary on a corbel, round headed windows along the sides.
//   node scripts/regional-landmarks/heritage/sorok/goheung-sorokdo-catholic-church.mjs
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { buttress, cornice, fill } from '../churches-east/parts-walls.mjs';
import { cross, gable, hipEnd, slope } from '../churches-east/parts-roofs.mjs';
import { board, shrub, statue, terrace } from '../churches-east/parts-yard.mjs';
import { drain } from '../industry/parts-cladding.mjs';
import { publish, range } from '../stations/parts-site.mjs';
import { arched, body, centres, door, fit, pediment, row, win } from './parts-fabric.mjs';
import { ballTree } from './parts-grounds.mjs';

const k = new Kit({ seed: 1961, rough: .9 }), { PI } = Math;
const CREAM = '#e9e6c2', WHITE = '#f1f0e8', GREY = '#a3a5a2', GREEN = '#4d7348', BLUE = '#2f5f93', BROWN = '#4a322b';
// Nave x -6.8..6.8, z -7..18.7; the wider east part with the sanctuary behind it; tower before the gable.
const X = 6.8, Z0 = -7, Z1 = 18.7, FL = .35, EAVE = 5.6, RIDGE = 8.9, TW = 2.55, TZ = 21, TOP = 10.7;
const stained = { trim: CREAM, tw: .2, td: .07, frame: WHITE, glass: '#2b3336', warm: '#8a6a3c', nv: 2, nh: 4, d: .2, sillHex: WHITE, bar: .07 };
const roof = { hex: GREEN, seam: '#5a8353', pitch: .95, soffit: '#d7d6cb', fascia: BLUE, t: .16 };
const plinth = (f, o = 0) => f.box(-f.half - o, f.half + o, -3, FL, 0, .07, GREY, { skip: 'nb' });

terrace(k, [[-9.6, -15], [-9.6, 27.5], [9.6, 27.5], [9.6, -15]], .04, { deep: 3, top: '#a8a49b', side: '#8d897f', rim: '#aaa69c' });

// ---- nave: seven round headed windows a side, flat strips between them, a side door under its own small roof --------------------------
{
  const zm = (Z0 + Z1) / 2, U = centres(7, 3.35), light = u => arched(u, 1.5, 1.15, 2.75, stained);
  // On the right flank the first bay behind the tower has the door, seen from outside it lies on the left.
  const holes = { e: [...U.slice(1).map(light), door(U[0], FL, 1.35, 2.25, { n: 1, hex: '#3f4a45', panels: [[.05, .4, 'panel'], [.46, .95, 'glass']] })], w: U.map(light) };
  const F = body(k, [-X, X], [Z0, Z1], [-3, EAVE], CREAM, { holes, skip: 'n', style: stained, glow: 2 });
  for (const s of 'ew') {
    const f = F[s]; plinth(f); cornice(f, -f.half, f.half, [[EAVE - .42, EAVE - .24, .08], [EAVE - .24, EAVE - .06, .16]], CREAM, { ends: '' });
    for (const u of centres(8, 3.35)) buttress(f, u, .42, [[-1, 3.9, .24]], CREAM, { slope: .35 });
    for (const u of [-11.3, 2.1, 11.3]) drain(f.at(u, 0), 0, EAVE - .1, .5, '#d9dad2', .09);
  }
  const f = F.e.at(U[0], 0); slope(f, [[-1.1, 2.95, 1], [1.1, 2.95, 1], [1.1, 3.4, .02], [-1.1, 3.4, .02]], { hex: '#5f7a66', pitch: .3, soffit: CREAM, fascia: '#53695a', t: .1 });
  for (const m of [-1, 1]) f.box(m * .92 - .06, m * .92 + .06, 2.5, 2.95, 0, .7, CREAM, { skip: 'nt' });
  f.box(-1.15, 1.15, -1, FL, 0, 1.1, '#b1afa7'); f.poly([[-.8, .05, 2.9], [.8, .05, 2.9], [.8, FL + .01, 1.1], [-.8, FL + .01, 1.1]], '#3f8a55');
  range(2, i => { const x = i ? .8 : -1.15; f.poly([[x, .05, 2.9], [x + .35, .05, 2.9], [x + .35, FL + .1, 1.1], [x, FL + .1, 1.1]], '#b1afa7'); });
  // Front gable with its raised edge.
  const g = F.s; plinth(g); pediment(g, X, EAVE, RIDGE, k.v(CREAM, .01));
  for (const m of [-1, 1]) { g.beam([m * (X + .1), EAVE + .16, -.1], [0, RIDGE + .2, -.1], .42, .32, CREAM, { ends: 'both' }); g.box(m * 6.4 - .4, m * 6.4 + .4, -3, EAVE + .1, 0, .16, CREAM, { skip: 'nb' }); }
  gable(k.at(0, zm), { X: X + .5, z0: Z0 - zm - .3, z1: Z1 - zm - .12, eave: EAVE - .02, ridge: RIDGE + .02, ...roof });
}
// ---- tower: a plain slab with moulded shoulders, a taller strip in its middle that ends in a point, stepped flanks --------------------
{
  const z0 = Z1 - .1, D = door(0, FL, 1.9, 2.6, null), F = body(k, [-TW, TW], [z0, TZ], [-3, TOP], CREAM, { holes: { s: [D] }, skip: 'n', t: .9 }), f = F.s;
  k.box(-TW, TW, TOP - 6, TOP, z0 - .6, z0, CREAM, { skip: 'bs' }); k.poly([[-TW, TOP, TZ], [TW, TOP, TZ], [TW, TOP, z0 - .6], [-TW, TOP, z0 - .6]], WHITE);
  fit(f.at(0, -.7), [door(0, FL, 1.9, 2.6, { d: 0, n: 2, hex: BROWN, stile: .16, handle: '#c4b07a', panels: [[.05, .36, 'glass'], [.42, .94, 'glass']], glass: '#2a2526' })]);
  for (const s of 'sew') { const g = F[s]; plinth(g); for (const [a, b, o] of [[TOP - .5, TOP - .3, .1], [TOP - .3, TOP + .06, .2]]) g.box(-g.half - (s === 's' ? o : 0), g.half + (s === 's' ? o : 0), a, b, 0, o, CREAM, { skip: 'n' }); }
  // Piers of the doorway carry a flat hood.
  for (const m of [-1, 1]) { f.box(m * 1.5 - .3, m * 1.5 + .3, -1, 2.95, 0, .5, CREAM, { skip: 'nb' }); f.box(m * 1.5 - .36, m * 1.5 + .36, 2.8, 2.98, 0, .57, WHITE, { skip: 'nb' }); buttress(F[m < 0 ? 'w' : 'e'], m * -.55, .9, [[-1, 5.2, .5], [5.2, 7.9, .24]], CREAM, { slope: .5 }); }
  f.box(-1.95, 1.95, 2.98, 3.24, 0, .68, CREAM, { skip: 'n' }); k.box(-1.8, 1.8, -1, FL, TZ, TZ + 1.1, '#b5b2a8'); k.box(-2.1, 2.1, -1, FL / 2, TZ + 1.1, TZ + 1.45, '#aba89e');
  const p = .78, zf = .34, tip = 7.5, top = 12.3; // the raised strip
  f.poly([[-p, tip + .9, zf], [0, tip, zf], [p, tip + .9, zf], [p, top, zf], [-p, top, zf]], k.v(CREAM, .01)); for (const m of [-1, 1]) { const A = [[m * p, tip + .9, zf], [m * p, tip + .9, -.8], [m * p, top, -.8], [m * p, top, zf]], B = [[0, tip, zf], [0, tip, 0], [m * p, tip + .9, 0], [m * p, tip + .9, zf]]; f.poly(m > 0 ? A : A.reverse(), CREAM); f.poly(m > 0 ? B : B.reverse(), '#c9c6a5'); }
  f.box(-p, p, TOP, top, -.8, -.6, CREAM, { skip: 'sewb' }); f.box(-p - .1, p + .1, top, top + .2, -.9, zf + .1, CREAM, { skip: '' });
  f.poly([[-.3, 5.05, .01], [.3, 5.05, .01], [.3, 7, .01], [-.3, 7, .01]], '#dcd9b8'); f.box(-.42, .42, 4.42, 4.6, 0, .55, WHITE, { skip: 'n' }); f.poly([[-.3, 4.42, 0], [.3, 4.42, 0], [.3, 4.42, .42], [-.3, 4.42, .42]], '#cfccac'); f.poly([[-.12, 3.95, 0], [.12, 3.95, 0], [.36, 4.42, .5], [-.36, 4.42, .5]], CREAM);
  statue(f, 0, .27, 4.6, { h: 1.65, base: .16, w: .36, stone: WHITE, robe: '#f6f5ef' });
  cross(k, 0, TZ - .2, top + .2, 2.05, BROWN, { t: .07, arm: .62, at: .64, clover: true });
}
// ---- the wider part behind the nave and the sanctuary, lower and plain ------------------------------------------------------------------
{
  const H = 4.5, R = 6.2, Z = [-12.4, Z0], xs = [-8.8, 8.2], sq = { ...stained, tw: .1 }, F = body(k, xs, Z, [-3, H], CREAM, { holes: { e: row([-1.3, 1.3], 1.5, 1.1, 1.5, sq), w: [win(1.2, 1.5, 1.1, 1.5, sq), door(-1.3, FL, 1, 2.1, { n: 1, hex: '#6c756d' })], s: [], n: row([-6.4, 6.4], 1.5, 1.1, 1.5, sq) }, style: { nv: 2, nh: 2 }, glow: 3 });
  for (const s of 'senw') plinth(F[s]);
  k.at(0, Z0, PI).poly([[-X, H - 1, 0], [X, H - 1, 0], [X, EAVE, 0], [0, RIDGE, 0], [-X, EAVE, 0]], CREAM);
  const [a, b] = [xs[0] - .4, xs[1] + .4], c = Z[0] - .4, d = Z0, r = 2.6;
  slope(k, [[b, H, c], [a, H, c], [a + r, R, d], [b - r, R, d]], roof); slope(k, [[b, H, d], [b, H, c], [b - r, R, d], [b - r, R, d]], roof); slope(k, [[a, H, c], [a, H, d], [a + r, R, d], [a + r, R, d]], roof);
  // The far wall breaks out in three faces.
  const E = [[4.6, Z[0]], [2.4, -14.1], [-2.4, -14.1], [-4.6, Z[0]]], h = 3.9;
  range(3, i => { const [x, z] = E[i], [u, v] = E[i + 1]; k.poly([[x, -3, z], [u, -3, v], [u, h, v], [x, h, z]], k.v(CREAM, .02)); });
  hipEnd(k, E.map(([x, z]) => [x * 1.06, h, z - .15]), [0, 4.95, Z[0] + .4], roof); fill(k.at(0, -14.1, PI), arched(0, 1.4, 1, 1.7), .02, '#6d5a3c', 1);
}
// ---- the two pruned evergreens at the door, beds along the front, the information board -----------------------------------------------------
for (const m of [-1, 1]) { ballTree(k, m * 4.6, 23, .04, 4.8, 2.1, { seed: 5 + m }); shrub(k, m * 6.9, 21.2, .04, .6, { h: .5, seed: 9 + m }); shrub(k, m * 2.9, 21.9, .04, .5, { h: .42, seed: 12 + m }); }
board(k, 8, 25.2, .04, -.3);

await publish(k, {
  id: 'goheung-sorokdo-catholic-church', name: '고흥 소록도 병사성당', en: 'Sorokdo Catholic Church, Goheung', gu: '고흥', enGu: 'Goheung', lat: 34.50914, lon: 127.120542, ry: -1.195, town: false,
  yard: { level: 14.9, outline: [[-9.6, -15], [9.6, -15], [9.6, 27.5], [-9.6, 27.5]], edge: 1, reach: 8 },
  footprint: [[-9.6, -15], [9.6, -15], [9.6, 27.5], [-9.6, 27.5]],
  coll: [[-X, X, Z0, Z1, RIDGE - 1], [-TW, TW, Z1, TZ, TOP], [-8.8, 8.2, -12.4, Z0, 5], [-3.4, 3.4, -14.1, -12.4, 4.4], [-1.8, 1.8, TZ, TZ + 1.1, .35], [X, X + 1.1, 14.75, 17.05, .35], [-9.6, 9.6, -15, 27.5, .04]],
  code: '79/0006590000000/36',
  documented: 'brick church of 1961 on the hospital island, 507 m2, in whose building the residents who lived with Hansen\'s disease took part themselves, a place of comfort for them. The pale render, the broad tower with its raised pointed strip, cross and figure of Mary, the porch, the green roof with blue eaves, the side door with its small roof, the round headed windows of coloured glass and the two pruned evergreens follow the official photographs.',
  estimated: 'outline and heading come from the mapped shape of 461 m2, whose small projection in the west is taken for the tower. All heights (tower 12.5 m, ridge 8.9 m), the number of windows, the left side and the plain rear parts are not in the photographs. The stained glass scenes and the interior are left out.',
});

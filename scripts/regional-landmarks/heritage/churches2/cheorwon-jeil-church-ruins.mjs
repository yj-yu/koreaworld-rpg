// Ruins of the old Cheorwon Jeil Church (1936), destroyed in the Korean War: thick broken walls of dark volcanic stone and
// cement, the clustered granite piers and worn steps of the entrance, an arched doorway behind them and two tall stumps.
//   node scripts/regional-landmarks/heritage/churches2/cheorwon-jeil-church-ruins.mjs
import { finish, source } from '../churches-east/parts-finish.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { box, round_ } from '../churches-east/parts-walls.mjs';
import { board, shrub, terrace } from '../churches-east/parts-yard.mjs';
import { brokenWall, fallen, grass, plaster, stack } from './parts-ruin.mjs';

const k = new Kit({ seed: 23, rough: .95 }), LAVA = ['#6a645b', '#5b554d', '#7a7266', '#4e4943', '#857b6d'], BED = '#8d8576', GRANITE = ['#b9b2a3', '#aba494', '#c4bdaf', '#a39c8c'], LIME = '#c9c0ac', wall = { bed: BED, tones: LAVA };
const HW = 6.5, ZB = -11.2, ZF = 8.4, FL = .75;

terrace(k, [[-7.6, ZB - 1.2], [-7.6, 9.4], [7.6, 9.4], [7.6, ZB - 1.2]], .04, { deep: 6.5, top: '#76864a', side: '#77705f', rim: '#7d8a50' });
// ---- wall behind the porch with the arched doorway, high beside the door and broken down to the right --------------------------
{
  const D = round_(0, FL, 1.75, 2.45, { rise: .5, n: 9 }), top = [[-HW, 2.7], [-4.6, 3.1], [-2, 3.5], [0, 3.75], [1.6, 3.7], [2.6, 3.1], [3.6, 1.9], [4.8, 1.3], [HW, 1]], [f, g] = brokenWall(k, [-HW, ZF], [HW, ZF], top, { ...wall, holes: [D], t: .62 });
  plaster(f, [[.95, 1.9], [2.2, 1.75], [2.5, 2.7], [1.9, 3.2], [.95, 3.22]], LIME); plaster(f, [[-.7, 3.25], [.95, 3.25], [.8, 3.42], [.2, 3.5], [-.6, 3.42]], LIME); plaster(f, [[-1.95, .9], [-1.05, .9], [-1.05, 2.6], [-1.5, 3], [-2.05, 2.4]], '#bfb6a2'); plaster(g, [[-2.3, .5], [-1, .5], [-1, 2.8], [-1.7, 3], [-2.4, 1.9]], LIME); plaster(g, [[1, .4], [3.1, .4], [3.4, 1.4], [2.5, 2.4], [1, 2.8]], '#c2b9a5');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const w = i % 2 ? .3 : .42; f.box(s * (.9 + w / 2) - w / 2, s * (.9 + w / 2) + w / 2, FL + i * .37, FL + i * .37 + .35, 0, .13, GRANITE[(i + s + 1) % 4], { skip: 'n' }); } // granite jambs
  for (let i = 0; i < 9; i++) f.box(-HW + .2 + i * .52, -HW + .68 + i * .52, -.6, .42, 0, .2, GRANITE[i % 4], { skip: 'nb' }); // squared stones along the foot
}
// ---- porch: paved floor, side walls, two piers each side of the steps --------------------------------------------------------------
{
  k.box(-2.35, 2.35, -4, FL, ZF - .6, 11, '#aaa69c', { skip: 'b' }); k.box(-2.1, 2.1, FL, FL + .03, ZF - .55, 10.8, '#b9b6ad', { skip: 'b' });
  brokenWall(k, [-2.45, 8.4], [-2.45, 10.4], [[-1, 2.9], [0, 2.3], [1, 1.9]], { ...wall, t: .5 }); brokenWall(k, [2.45, 10.4], [2.45, 8.4], [[-1, 1.5], [0, 1.25], [1, 1.5]], { ...wall, t: .5 });
  const P = (x, z, w, d, c, o) => stack(k, x, z, w, d, c, GRANITE, o);
  P(-2.5, 11.15, .92, .95, [.95, .62, .5, .42], { slip: .02 }); const a = P(-1.82, 10.75, .56, .75, [.95, .72, .62, .6, .42]); P(-3.15, 10.7, .5, .7, [.95, .6, .42]); k.box(-2.95, -2.15, 2.5, 2.72, 10.75, 11.45, '#8d8576', { skip: '' });
  P(2.5, 11.15, .95, .95, [.95, .74, .7, .52], { slip: .02 }); const c = P(1.8, 10.75, .58, .75, [.95, .5, .6, .58, .38]); P(3.18, 10.75, .5, .72, [.95, .72, .7]);
  fallen(k, 1.7, 2.8, 10.5, 11.2, c + .02, 5, LAVA, { size: .38 }); fallen(k, -2, -1.6, 10.6, 10.9, a + .02, 2, LAVA, { size: .3 }); fallen(k, 2.95, 3.3, 10.5, 11, 2.4, 2, LAVA, { size: .3 });
  for (let i = 0; i < 5; i++) { const y = FL - .02 - i * .17, z = 11 + i * .4, w = 1.95 + i * .13; for (const [u, v] of [[-w, -.35 - (i % 2) * .4], [-.33 - (i % 2) * .4, w * .45], [w * .45 + .02, w]]) k.at((u + v) / 2, z, (k.rng() - .5) * .025).box((u - v) / 2 + .01, (v - u) / 2 - .01, -3, y - k.rng() * .03, -.05, .4, GRANITE[(i + (u > 0)) % 4], { skip: 'nb' }); }
  k.box(-3.6, 3.6, -5, -.16, 13, 13.75, '#a9a293', { skip: 'b' }); const s = k.at(2.5, 12.5, .5, .1); s.beam([-.6, 0, 0], [.6, .22, 0], .5, .2, GRANITE[1], { ends: 'both' }); // slab that slid off the steps
}
// ---- side walls, stumps of the window piers, rear wall --------------------------------------------------------------------------------
{
  const L = (ZF - ZB) / 2; brokenWall(k, [-HW, ZB], [-HW, ZF - .62], [[-L + .31, 1.2], [-6.4, 1.9], [-3.4, 1.5], [-.6, 2.2], [2.6, 2.6], [5.8, 2.3], [L - .31, 2.7]], { ...wall, holes: [box(-4.7, .9, 1.1, .75), box(1.2, .9, 1.1, 1.05)] });
  brokenWall(k, [HW, ZF - .62], [HW, -1.4], [[-4.59, 1], [-2.2, .7], [.6, 1.2], [2.8, .8], [4.59, .5]], wall); brokenWall(k, [HW, -7.6], [HW, ZB], [[-1.8, .8], [0, 1.4], [1.8, 1.1]], wall);
  for (const [z, h, w] of [[-3.1, 4.4, 1], [-5.6, 3.5, 1.2]]) { const [, g] = brokenWall(k, [HW, z + w / 2], [HW, z - w / 2], [[-w / 2, h], [0, h + .15], [w / 2, h - .3]], { ...wall, t: .75, rough: .1 }), e = k.at(HW - .37, z + w / 2, 0), n = k.at(HW - .37, z - w / 2, Math.PI); for (const [m, a, b] of [[e, .4, h - .5], [n, .7, h - 1]]) plaster(m, [[-.3, a], [.3, a], [.32, b * .7], [.18, b], [-.25, b - .2]], LIME, .07); plaster(g, [[-w * .4, 1], [w * .4, .8], [w * .35, h * .7], [-w * .3, h * .55]], '#bdb49f', .11); }
  brokenWall(k, [HW - .6, ZB], [-HW + .6, ZB], [[-HW + .6, 1], [-3, 1.5], [0, .7], [2.6, .9], [HW - .6, 1.2]], wall);
}
// ---- what lies about: stones, weeds, bushes at the foot of the walls, the board by the path --------------------------------------------------
fallen(k, -5.6, 5.4, -10, 6.6, .02, 26, LAVA, { size: .45 }); fallen(k, 6.9, 7.5, -10, 6, .02, 10, LAVA, { size: .4 }); fallen(k, 3.8, 6.6, 9.1, 9.4, .02, 4, GRANITE, { size: .55 });
grass(k, 110, i => { const r = k.rng(), s = k.rng(), e = i % 4; return e === 0 ? [-HW + .9 + r * .5, ZB + 1 + s * 18, .03] : e === 1 ? [HW - .9 - r * .6, ZB + 1 + s * 18, .03] : e === 2 ? [-HW + 1 + r * 11, ZB + .9 + s * 1, .03] : [(r < .5 ? -1 : 1) * (2.9 + s * 3.6), 8.9 + r * .4, .03]; });
[[-4.6, 9.1, .5], [4.9, 9, .42], [-5.4, -8.6, .6], [5.2, -9.4, .55], [5.4, -4.3, .4], [-5.3, 2.2, .4]].forEach(([x, z, r], i) => shrub(k, x, z, .03, r, { h: r * .9, seed: 15 + i, hex: i % 2 ? '#5d7a39' : '#4d6b35' })); board(k, 6.3, 12.6, -.05, -.25, { foot: .9 });

await finish(k, {
  id: 'cheorwon-jeil-church-ruins', name: '구 철원 제일교회', en: 'Old Cheorwon Jeil Church Ruins', gu: '철원', enGu: 'Cheorwon', lat: 38.250665, lon: 127.203696, ry: -1.394, near: 1200, night: 1, town: false,
  yard: { level: 230.9, outline: [[-7.6, -12.4], [7.6, -12.4], [7.6, 15], [-7.6, 15]], edge: 0, reach: 11 },
  footprint: [[-7.7, -12.5], [7.7, -12.5], [7.7, 13.9], [-7.7, 13.9]],
  coll: [[-HW, -1, ZF - .62, ZF, 2.9], [1, HW, ZF - .62, ZF, 1.8], [-HW, -HW + .6, ZB, ZF, 2], [HW - .6, HW, -1.4, ZF, 1], [HW - .75, HW, -6.2, -2.6, 3.6], [HW - .6, HW, ZB, -7.6, 1.1], [-HW, HW, ZB, ZB + .6, 1.1], [-3.4, -1.55, 8.4, 11.6, 2.6], [1.5, 3.45, 8.4, 11.6, 2.6], [-2.1, 2.1, ZF - .6, 11, FL]],
  notes: source(23, '79/0000230000000/32') + ': church of 1936 on a hillside by the road, mostly destroyed in the Korean War, what stands are thick walls of volcanic stone and cement, 292.8 m2. Granite piers and steps of the entrance, the arched doorway with plaster, dark rubble walls and two tall stumps follow the official photographs. The map has no outline: the plan of 13 x 22.5 m is laid out from the registered area, and its heading (front down the slope towards the road), the course and height of the side and rear walls, the place of the stumps and the fallen stones are estimated. The hillside is levelled under the walls.',
});

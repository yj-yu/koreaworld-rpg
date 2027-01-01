// Reeds and silver grass at the water line: tufts of blades that sway, green in summer, straw in winter, with plumes from September to spring.
// Common reed (Phragmites) stands along still water and low rivers, silver grass (Miscanthus sacchariflorus) on the gravel of running ones.
// ESTIMATED: height of 1.5 to 2.4 m, density, colours, the split between the two by the height of the river above the sea.
import { hash, mix, tint } from '../../nature/kit.js';
import { lineAt } from './bank.js';

const PLUME = { reed: [.5, .38, .3], silver: [.86, .82, .74] };
const REED_LEVEL = 12; // metres above the sea

/** Every step-th blade of a tuft, in a frame that stands on the ground at its foot */
function tuft(S, season, kind, seed, blades, first, step) {
  const tall = (kind === 'reed' ? 2 : 1.75) * season.tall * (.85 + .35 * hash(seed, 1));
  S.mark(0, 0, tall);
  for (let i = first; i < blades; i += step) {
    const a = i / blades * 2 * Math.PI + hash(seed, i, 2);
    const off = .06 + .3 * hash(seed, i, 3);
    const h = tall * (.7 + .3 * hash(seed, i, 4));
    const lean = .25 + .35 * hash(seed, i, 5);
    const x = Math.sin(a) * off;
    const z = Math.cos(a) * off;
    const col = tint(season.leaf, .8 + .4 * hash(seed, i, 6));
    S.blade(x, 0, z, h, .13, a, lean, col);
    if (i % 4 > 1 || season.plume < .15) continue;
    // the plume sits on the upper part of its stem and nods the same way
    const long = .42 * season.plume;
    S.blade(x + Math.sin(a) * lean * .72, h * .8, z + Math.cos(a) * lean * .72, long, .16, a, .16, mix(col, PLUME[kind], season.plume));
  }
  S.mark();
}

/** Tufts along the water between two places of the shore, half of their blades only near by. keep(u): false leaves a gap */
export function* fringe(env, out, bank, season, [from, to], seed, { blades = 7, keep = () => true, step = 1.7 } = {}) {
  const kind = bank.lake || bank.level < REED_LEVEL ? 'reed' : 'silver';
  for (let u = from, i = 0; u <= to; u += step, i++) {
    if (!keep(u) || hash(seed, i, 11) < .2) continue;
    const line = lineAt(env, bank, u);
    if (line === null || Math.abs(line) > 4) continue; // the shore turns away
    const [x, z] = bank.at(u + .8 * hash(seed, i, 12), line - .3 - 1.5 * hash(seed, i, 13));
    if (env.road(x, z, 1)) continue;
    [out.far, out.near].forEach((S, k) => {
      S.at(x, env.H(x, z) - .05, z, hash(seed, i, 14) * 6);
      tuft(S, season, kind, seed + i * 17, blades, k, 2);
    });
    if (i % 3 === 2) yield;
  }
}

/** A dense belt of its own */
export function* reeds({ bank, seed }, env, out, { reeds: season }) {
  yield* fringe(env, out, bank, season, [-10, 10], seed, { blades: 12, step: 1.1 });
}

// Finds the lip of a waterfall on the terrain of the game: the steepest stretch of a stream bed near the place the maps give. The result is written by hand into
//   public/nature/falls-list.js (lip, turn). The ground must be loaded, so it is run in the page of the game, next to the fall:
//     const { locate, note } = await import('/scripts/nature/find-fall-lips.mjs'); note(locate(__game.heightAt, x, z, h, reach, taken), __game.manifest.origin)
import { runOf } from '../../public/nature/falls-site.js';

const { cos, hypot, max, min, sin, PI } = Math;
const STEP = 14; // metres between the places looked at
export const WAYS = 16;
const CHANNEL = 22; // metres to either side where the ground of a stream bed rises

/** { lip: [x, z], dir: [x, z] downhill, run, top, foot }: the best place within reach of x, z, or null. H: height of the ground.
 * taken: whether a road or a house is there, which a fall never comes down on */
export function locate(H, x, z, h, reach, taken = () => false) {
  const run = runOf(h);
  const n = Math.ceil(reach / STEP);
  let best = null;
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const off = hypot(i, j) * STEP;
      if (off > reach) continue;
      const [a, b] = [x + i * STEP, z + j * STEP];
      const top = H(a, b);
      if (!Number.isFinite(top)) return null;
      for (let k = 0; k < WAYS; k++) {
        const [c, s] = [cos(k * 2 * PI / WAYS), sin(k * 2 * PI / WAYS)];
        const foot = H(a + c * run, b + s * run);
        const drop = top - foot;
        if (drop < h * .2) continue;
        // a bed: the ground is higher to both sides, at the lip and half way down
        const bed = f => {
          const [u, v] = [a + c * run * f, b + s * run * f];
          const here = H(u, v);
          return min(H(u - s * CHANNEL, v + c * CHANNEL), H(u + s * CHANNEL, v - c * CHANNEL)) - here;
        };
        const hollow = max(-6, min(6, bed(0))) + max(-6, min(6, bed(.5)));
        const score = min(1.25, drop / h) + hollow * .045 - .55 * (off / reach) ** 2;
        if (best && score <= best.score) continue;
        if ([.55, .8, 1, 1.25].some(f => taken(a + c * run * f, b + s * run * f))) continue;
        best = { score, lip: [a, b], dir: [c, s], turn: k, run, top, foot };
      }
    }
  }
  return best;
}

/** A result as it stands in the list */
export const note = (site, o) => ({ lip: [+(o.lat - site.lip[1] / o.kz).toFixed(6), +(o.lon + site.lip[0] / o.kx).toFixed(6)], turn: site.turn });

// Gyeongdong Market and Seoul Yangnyeongsi (경동시장, 서울약령시): the herb street with its gate, shops and lanterns, the entrances of the market, the canopies over
//   the pavements, and the merchants. Two halves 200 m apart, only the nearer one is loaded, once its tiles are there: before that the ground is coarse. Models: public/models/markets/gyeongdong-*.glb.
import { herbs } from './gyeongdong-herbs.js';
import { gates } from './gyeongdong-gates.js';

/** middle, what stands there, its tiles */
export const HALF = [[5211, -1560, herbs, [[10, -3], [10, -4]]], [5400, -1540, gates, [[10, -3], [10, -4], [11, -3], [11, -4]]]];

export function create(K) {
  let site = null, wait = 0;
  return {
    near: (x, z, out) => site?.near?.(x, z, out),
    step(dt) {
      site?.step(dt); if ((wait -= dt) > 0) return; wait = .5;
      const P = K.G().st.pos, d = HALF.map(([x, z]) => Math.hypot(P.x - x, (P.z - z) * .2)), i = d.indexOf(Math.min(...d));
      if (site && site.make !== HALF[i][2]) { site.dispose(); site = null; } if (!site && HALF[i][3].every(t => K.G().streamer?.isChunkLoaded?.(...t) !== false)) { site = HALF[i][2](K); site.make = HALF[i][2]; }
    },
    dispose() { site?.dispose(); },
  };
}

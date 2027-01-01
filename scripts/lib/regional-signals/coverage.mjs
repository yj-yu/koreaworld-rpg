// Where the survey says that there is NO signal: surveyed lanes at ground level, in a batch that did record lamps close by, with none
// within CLEAR metres. Anything less certain stays out, and the game keeps its estimate there.
import { CELL } from '../../../public/traffic-ext/signal-survey/codec.js';
import { buckets } from './grid.mjs';
import { AT_GRADE, EXPRESSWAY, batchOf } from './rows.mjs';

const CLEAR = 45, STEP = 12;
const NEAR = 1000; // a lamp of the same batch within this distance shows that the crew recorded lamps here
const KINDS = new Set([1, 4, 6]); // through a junction, bus lane, ordinary lane

export function createCoverage() {
  const seen = new Map(), key = (i, j) => (i + 32768) * 65536 + j + 32768, at = v => Math.floor(v / CELL);
  return {
    link(l) {
      if (l.road !== AT_GRADE || l.rank === EXPRESSWAY || !KINDS.has(l.kind)) return;
      const batch = batchOf(l.id);
      for (const P of l.paths) for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP));
        for (let k = 0; k <= n; k++) {
          const c = key(at(ax + (bx - ax) * k / n), at(az + (bz - az) * k / n)), b = seen.get(c);
          if (!b) seen.set(c, [batch]); else if (!b.includes(batch)) b.push(batch);
        }
      }
    },
    // lamps: every C1 row, whatever it is. places: [x, z] of the junctions and stop lines worked out from them.
    empty(lamps, places) {
      const proof = new Map(), full = buckets(CLEAR), out = [];
      for (const q of lamps) { const b = batchOf(q.id); (proof.get(b) || proof.set(b, buckets(NEAR)).get(b)).add(q.x, q.z, q); full.add(q.x, q.z, [q.x, q.z]); }
      for (const [x, z] of places) full.add(x, z, [x, z]);
      const within = (it, x, z, r) => { for (const q of it.near(x, z, r)) if (Math.hypot((q.x ?? q[0]) - x, (q.z ?? q[1]) - z) < r) return true; return false; };
      for (const [c, batches] of seen) {
        const i = Math.floor(c / 65536) - 32768, j = c % 65536 - 32768, x = (i + .5) * CELL, z = (j + .5) * CELL;
        if (within(full, x, z, CLEAR)) continue;
        // Two batches may overlap: the newer one may have added a lamp the older one lacks, so all of them must have looked.
        if (batches.every(b => proof.has(b) && within(proof.get(b), x, z, NEAR))) out.push([i, j]);
      }
      return out;
    },
  };
}

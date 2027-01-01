// A cave is never whole in memory: stretches of the trail are built ahead of the visitor in small steps and given back behind them.
import { createBuilder } from './builder.js';
import { buildBats } from './bats.js';
import { buildGrowth } from './growth.js';
import { buildKnown } from './known.js';
import { buildLamps, lampsOf, lightFrom } from './lamps.js';
import { caveMesh } from './mesh.js';
import { buildRock } from './rock.js';
import { buildTrail } from './trail.js';
import { buildWater } from './water.js';

export const LONG = 32;                 // metres of trail in a piece
const AHEAD = 118, BEHIND = 60, SLACK = 24, SLICE = 2.5; // metres built both ways; metres kept beyond; ms a frame

/** Generator: one piece; returns the arrays of its mesh */
export function* buildPiece(R, lamps, k, { low = false, asleep = false } = {}) {
  const from = k * LONG, to = Math.min(R.L, from + LONG), B = createBuilder(lightFrom(lamps, from, to));
  const ceiling = yield* buildRock(B, R, from, to, low ? 24 : 36);
  yield;
  yield* buildWater(B, R, from, to);
  yield* buildTrail(B, R, from, to);
  buildLamps(B, R, lamps, from, to);
  const detail = { ...R, ceiling };
  yield* buildKnown(B, detail, from, to);
  yield* buildGrowth(B, detail, from, to, low);
  buildBats(B, R, from, to, asleep);
  yield;
  return B.done();
}
export const piecesOf = R => Math.ceil(R.L / LONG);

export function createPieces(THREE, R, root, material, options) {
  const live = new Map(), lamps = lampsOf(R), last = piecesOf(R) - 1;
  let job = null, at = -1;
  const drop = k => { const m = live.get(k); live.delete(k); m.removeFromParent(); m.geometry.dispose(); };
  const wanted = s => {
    const lo = Math.max(0, Math.floor((s - BEHIND) / LONG)), hi = Math.min(last, Math.floor((s + AHEAD) / LONG)), here = Math.floor(s / LONG);
    let best = -1;
    for (let k = lo; k <= hi; k++) if (!live.has(k) && (best < 0 || Math.abs(k - here) < Math.abs(best - here))) best = k;
    return best;
  };
  return {
    live, lamps,
    /** s: where the visitor is. Works for `slice` ms at most. -> everything near is there */
    step(s, slice = SLICE) {
      for (const k of live.keys()) if (k * LONG > s + AHEAD + SLACK || (k + 1) * LONG < s - BEHIND - SLACK) drop(k);
      const end = performance.now() + slice;
      do {
        if (!job) { at = wanted(s); if (at < 0) return true; job = buildPiece(R, lamps, at, options); }
        const r = job.next();
        if (!r.done) continue;
        const mesh = caveMesh(THREE, r.value, material);
        live.set(at, mesh); root.add(mesh); mesh.updateMatrixWorld();
        job = null;
      } while (performance.now() < end);
      return false;
    },
    dispose() { job = null; for (const k of [...live.keys()]) drop(k); },
  };
}

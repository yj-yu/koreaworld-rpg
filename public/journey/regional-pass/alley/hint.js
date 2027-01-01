import { moves, step, won } from './steps.js';

// Edge weights are one or two beats. Process whole buckets in increasing
// time, and settle each position only once for each illumination phase.
// Elapsed time itself has no effect other than parity and final score.
export function hint(block,start) {
  const queue = [[{state:start,next:null}]];
  const seen = new Set();
  for (let cost=0; cost<queue.length; cost++) {
    for (const {state,next} of queue[cost] || []) {
      if (won(block,state)) return {next,cost};
      const key = [state.at,state.found,state.folded,state.beats%2].join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      for (const to of moves(block,state)) {
        const child = step(block,state,to);
        const distance = child.beats-start.beats;
        (queue[distance] ??= []).push({state:child,next:next ?? to});
      }
    }
  }
  return null;
}

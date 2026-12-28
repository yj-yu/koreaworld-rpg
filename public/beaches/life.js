// Wakes the moving part of the beach that the player is near (visit.js: people, swimmers, surfers, gulls, prompts) and puts it away again. Only the look at the
// boxes of the beaches runs elsewhere, on the clock of the street layer (public/lib/nearby.js).
import { followNearby } from '../lib/nearby.js';
import { locate, near } from './places.js';

const IN = 260; // metres from the line of the beach
const OUT = 330;

let stop = null;
let owner = null;
let shown = null; // { b, it } it: null while it loads

function close() {
  shown?.it?.dispose();
  shown = null;
}

async function open(b, scene, env) {
  const mine = shown = { b, it: null };
  try {
    const { createVisit } = await import('./visit.js');
    if (shown !== mine) return;
    const it = await createVisit(b, scene, env);
    if (shown === mine) mine.it = it;
    else it.dispose();
  } catch (e) {
    console.warn('[beach]', b.id, e);
  }
}

function start(list, env) {
  const { scene } = globalThis.__game;
  stop = followNearby(scene, {
    period: 1,
    scan(P, below) {
      if (below) close();
      else {
        if (shown && locate(shown.b, P.x, P.z).off > OUT) close();
        if (!shown) {
          let best = null;
          let far = IN;
          for (const b of near(list, P.x, P.z, IN)) {
            const { off } = locate(b, P.x, P.z);
            if (off < far) [best, far] = [b, off];
          }
          if (best) open(best, scene, env);
        }
      }
      return !!shown;
    },
    near(x, z, out) { shown?.it?.near(x, z, out); },
    step(dt) { shown?.it?.step(dt); },
  });
}

export const life = {
  /** What is awake now, for tests and the console */
  get shown() { return shown; },
  tick(list, env) {
    if (owner && owner !== list) life.stop();
    if (!stop && globalThis.__game?.scene) {
      start(list, env);
      owner = list;
    }
  },
  stop(list) {
    if (list && owner !== list) return [];
    owner = null;
    close();
    stop?.();
    stop = null;
    return [];
  },
};

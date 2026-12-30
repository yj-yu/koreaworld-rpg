// The moving part of a beach (visit.js) owns its people, prompts and
// lifeguard information. Only one beach is active per scene.
import { followNearby } from '../lib/nearby.js';
import { locate, near } from './places.js';

const IN = 260, OUT = 330; // metres from the line of the beach
const LEAD = 16; // keep the current beach while walking along a boundary

function destination(list, P, shown) {
  const off = shown ? locate(shown.b, P.x, P.z).off : Infinity;
  const keep = off <= OUT;
  // Let an ongoing ride return to its own shore. A distant warp still
  // releases the ride and everything else at the old beach.
  if (keep && (off <= LEAD || shown.it?.rental?.ride)) return shown.b;
  let best = keep ? shown.b : null;
  let far = keep ? Math.min(IN, off - LEAD) : IN;
  for (const b of near(list, P.x, P.z, far)) {
    if (b === shown?.b) continue;
    const d = locate(b, P.x, P.z).off;
    if (d < far) { best = b; far = d; }
  }
  return best;
}

export function createBeachLife(load = () => import('./visit.js')) {
  let stop, owner, scene, shown = null;

  function close() {
    const old = shown;
    shown = null;
    old?.it?.dispose();
  }

  async function open(b, env, delay = 2000) {
    const mine = shown = { b, it: null };
    try {
      const { createVisit } = await load();
      if (shown !== mine) return;
      const it = await createVisit(b, scene, env);
      if (shown === mine) mine.it = it;
      else it.dispose();
    } catch (e) {
      if (shown !== mine) return;
      // Retry on a later proximity scan, without a timer or a second
      // request in flight. Leaving also forgets the delay.
      mine.retry = performance.now() + delay;
      mine.delay = Math.min(60000, delay * 2);
      if (delay === 2000) console.warn('[beach]', b.id, e);
    }
  }

  function start(list, env) {
    scene = globalThis.__game.scene;
    owner = list;
    stop = followNearby(scene, {
      period: 1,
      scan(P, below) {
        const next = below ? null : destination(list, P, shown);
        if (next !== (shown?.b ?? null)) {
          close();
          if (next) open(next, env);
        } else if (shown?.retry && performance.now() >= shown.retry) {
          open(next, env, shown.delay);
        }
        return !!shown;
      },
      near(x, z, out) { shown?.it?.near(x, z, out); },
      step(dt) { shown?.it?.step(dt); },
    });
  }

  function release(list) {
    if (list && owner !== list) return [];
    owner = scene = null;
    close();
    stop?.();
    stop = null;
    return [];
  }

  return {
    get shown() { return shown; },
    tick(list, env) {
      const current = globalThis.__game?.scene;
      if (owner && (owner !== list || scene !== current)) release();
      if (!stop && current) start(list, env);
    },
    stop: release,
  };
}

export const life = createBeachLife();

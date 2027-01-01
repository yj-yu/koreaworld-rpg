// Which of the places of kinds.js are near the player: fetches the module of a sort when the first one is, asks it for prompts, lets it go when none is left.
// Runs on the clock of the street layer (public/lib/nearby.js), only outside Seoul. One thing is done at a time: kit.js holds it.
import { followNearby } from '../lib/nearby.js';
import { visitor } from '../lib/visitor.js';
import { KINDS } from './kinds.js';
import { createKit } from './kit.js';

const AGAIN = 20000; // ms until a module that could not be had is asked for again

export function createLife(scene, env, { kinds = KINDS, kit = createKit } = {}) {
  const K = kit(scene, env);
  const live = new Map(); // id -> { it, items, failed }
  let dead = false;

  async function wake(kind, items) {
    const row = { it: null, items, failed: 0 };
    live.set(kind.id, row);
    try {
      const it = await (await kind.load()).create(K);
      if (dead || live.get(kind.id) !== row) it.dispose?.();
      else row.it = it;
    } catch (e) {
      row.failed = performance.now();
      console.warn('[uses]', kind.id, e);
    }
  }
  function sleep(id) {
    const row = live.get(id);
    live.delete(id);
    row.it?.dispose?.();
  }
  function scan(P, below) {
    if (below) K.stop('below');
    for (const kind of kinds) {
      const row = live.get(kind.id);
      const items = below ? [] : kind.store.near(P.x, P.z, kind.reach).filter(kind.is);
      if (!items.length) {
        if (row && K.act?.of !== kind.id) sleep(kind.id);
        continue;
      }
      if (!row || (row.failed && performance.now() - row.failed > AGAIN)) wake(kind, items);
      else row.items = items;
    }
    return live.size > 0 || !!K.act;
  }
  function near(x, z, out) {
    if (K.act) {
      const { icon, stop } = K.act;
      out.push({ kind: 'visit', x, z, d: 0, r: 1, low: -5, icon, label: K.L(stop), run: () => K.stop() });
      return;
    }
    if (!K.onFoot() || K.G().hands?.busy) return;
    const current = visitor(K);
    for (const [id, row] of live) {
      row.it?.near(x, z, row.items, (px, pz, r, icon, label, run, slots) => {
        const d = Math.hypot(px - x, pz - z);
        if (d > r) return;
        const go = () => {
          if (!current() || K.act || !K.onFoot()) return;
          K.of = id;
          run();
        };
        out.push({ kind: 'visit', x: px, z: pz, d, r, low: 0, icon, label: K.L(label, slots), run: go });
      });
    }
  }
  const leave = followNearby(scene, { period: 1, scan, near, step: dt => K.step(dt) });
  return {
    K, live,
    dispose() {
      if (dead) return;
      dead = true;
      leave();
      K.dispose();
      for (const id of [...live.keys()]) sleep(id);
    },
  };
}

let now = null;
export const life = {
  /** What is awake, for tests and the console */
  get now() { return now; },
  tick(env) {
    const scene = globalThis.__game?.scene;
    if (!now && scene) now = createLife(scene, env);
  },
  stop() {
    now?.dispose();
    now = null;
  },
};

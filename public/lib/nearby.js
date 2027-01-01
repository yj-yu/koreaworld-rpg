// The street layer owns the world tick in both quality modes. Register a group
// once per scene. It checks distance occasionally and wakes immediately on travel.
import { interruptVisitors } from './visitor.js';

const actions = new WeakMap();

// The street loader has no imports. It calls this scene's two hooks even
// when reduced detail skips roof decoration. Remove both with the last group.
function join(scene, update) {
  const data = scene.userData ||= {};
  if (!data.nearby) {
    const groups = new Set();
    const below = P => {
      interruptVisitors(globalThis.__game?.st);
      for (const fn of groups) fn(0, P, true);
    };
    data.nearby = {
      below,
      step(dt, P) {
        // The first update can finish loading when the player is already underground.
        if (globalThis.__game?.st?.metro) return below(P);
        for (const fn of groups) fn(dt, P);
      },
      register(fn) {
        groups.add(fn);
        return () => {
          if (groups.delete(fn) && !groups.size && data.nearby === this) delete data.nearby;
        };
      },
    };
  }
  return data.nearby.register(update);
}

// interact.register can only append. Leave one empty forwarder when the
// last group goes to sleep, never a reference to a previous scene.
function prompts(service) {
  let current = actions.get(service);
  if (!current) {
    current = new Set();
    service.register({ near(x, z, out) { for (const ask of current) ask(x, z, out); } });
    actions.set(service, current);
  }
  return current;
}

export function followNearby(scene, { period, scan, near, step }) {
  let x = 0, z = 0, left = 0, live = false, input = null, bound = null, warned = false;
  function report(error) {
    if (!warned) { warned = true; console.warn('[nearby]', error); }
  }
  function ask(x, z, out) {
    const first = out.length;
    try { near(x, z, out); }
    catch (error) { out.length = first; report(error); }
  }
  function bind(service) {
    if (!near || input === service) return;
    bound?.delete(ask);
    input = service;
    bound = service?.register ? prompts(service) : null;
    bound?.add(ask);
  }
  function update(dt, P, below = false) {
    try {
      if (below) {
        left = 0;
        bind(null);
        if (live) live = scan(P, true);
        return;
      }
      if ((left -= dt) <= 0 || (x - P.x) ** 2 + (z - P.z) ** 2 > 40 ** 2) {
        left = period; x = P.x; z = P.z;
        live = scan(P);
        if (!live) bind(null);
      }
      if (live) {
        bind(globalThis.__game?.interact);
        step?.(Math.min(.1, dt), P);
      }
    } catch (error) {
      // A broken activity must not interrupt other sights or the street layer.
      live = false; bind(null);
      report(error);
    }
  }
  const leave = join(scene, update);
  return () => { leave(); bind(null); };
}

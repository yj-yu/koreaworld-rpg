// Places with a door that one can walk through, such as museums and caves: only the list of doors is in the entry of a kind of place. What stands behind a door is
// fetched when the player comes near it, on the clock of the street layer, and given back when the player goes.
import { followNearby } from '../lib/nearby.js';

const LEAVE = 1.15;

/** tag: name in scene.userData and in warnings; places: [id, x, z, metres from which it is awake][]; load(id) -> a function that makes the site */
export function createSites(scene, { tag, places, load }) {
  const live = new Map();
  let told = false;

  function fail(id, visit, e) {
    if (live.get(id) !== visit) return;
    if (!told) { told = true; console.warn(`[${tag}]`, id, e); }
    visit.it?.dispose();
    visit.it = null; visit.retry = performance.now() + 15000;
  }
  async function wake(id) {
    const visit = { it: null, retry: Infinity };
    live.set(id, visit);
    try {
      const make = await load(id);
      if (live.get(id) === visit) visit.it = make();
    } catch (e) { fail(id, visit, e); }
  }
  function sleep(id) { const v = live.get(id); live.delete(id); v?.it?.dispose(); }
  function scan(at, below) {
    if (below || !globalThis.__game?.heightAt) { for (const id of [...live.keys()]) sleep(id); return false; }
    for (const [id, x, z, r] of places) {
      const d = Math.hypot(at.x - x, at.z - z), v = live.get(id);
      if (v && d > r * LEAVE) sleep(id);
      else if (d < r && (!v || v.retry < performance.now())) wake(id);
    }
    return live.size > 0;
  }
  const each = f => { for (const [id, v] of live) if (v.it) try { f(v.it); } catch (e) { fail(id, v, e); } };
  const stop = followNearby(scene, {
    period: 1, scan,
    near: (x, z, out) => each(it => it.near(x, z, out)),
    step: dt => each(it => it.step(dt)),
  });
  scene.userData[tag] = live;
  return { live, dispose() { stop(); for (const id of [...live.keys()]) sleep(id); delete scene.userData[tag]; } };
}

export async function readTable(path) {
  const r = await fetch(new URL(path, document.baseURI));
  if (!r.ok) throw Error(`${path} ${r.status}`);
  return r.json();
}

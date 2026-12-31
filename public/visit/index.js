// Things to do at the sights of old Seoul and of other regions (out of the main bundle, loaded by props-ext/area-streets.js).
// Each place is one module in this folder or in the folder of its region. It is fetched when the player comes near and given back after they leave.
//   export function create(K) -> { near(x, z, out), step(dt), dispose() }   all three optional, K: kit.js
// near() is asked by the E key lookup on foot (interact/city-interact.js), step() runs once a frame while the place is awake.
import { followNearby } from '../lib/nearby.js';
import { visitor } from '../lib/visitor.js';
import { PLACES } from './places.js';

const LEAVE = 1.25;          // a place sleeps again this much farther out than it wakes

export function createVisit({ THREE }, scene) {
  const g = () => globalThis.__game, live = new Map(); let dead = false, tools, accepted;
  function near(x, z, out) {
    for (const p of live.values()) {
      const first = out.length;
      try {
        p.it?.near?.(x, z, out);
        if (out.length === first) continue;
        const current = visitor(p.kit);
        for (let i = first; i < out.length; i++) {
          const q = out[i];
          if (q.run) out[i] = { ...q, placeId: p.id, run: (...args) => {
            if (!current()) return false;
            if (p.it && 'settling' in p.it) accepted = { p, current };
            return q.run(...args);
          } };
        }
      } catch (e) { out.length = first; fail(p, e); }
    }
  }
  function fault(p, e) { if (!p.told) { p.told = 1; console.warn('[visit]', p.id, e); } }
  function release(p) {
    if (accepted?.p === p) accepted = null;
    const { it, kit } = p;
    p.it = p.kit = null;
    try { it?.dispose?.(); } catch (e) { fault(p, e); }
    finally { kit?.clear(); }
  }
  function fail(p, e) {
    if (dead || live.get(p.id) !== p) return;
    fault(p, e);
    release(p);
    p.retry = performance.now() + 15000;
  }
  function step(dt) {
    for (const p of live.values()) try { p.it?.step?.(dt); } catch (e) { fail(p, e); }
  }
  async function wake(place) {
    const p = { id: place.id, it: null }; live.set(place.id, p);
    const current = () => !dead && live.get(place.id) === p;
    function outside() {
      const st = g()?.st, at = st?.pos;
      return !at || st.metro || (at.x - place.x) ** 2 + (at.z - place.z) ** 2 > (place.r * LEAVE) ** 2;
    }
    try {
      // Load the shared models and people in parallel with the first place.
      const [m, kit] = await Promise.all([place.load(), tools || import('./kit.js')]);
      if (!current()) return;
      if (outside()) return sleep(place.id);
      tools = kit;
      p.kit = kit.makeKit({ THREE, scene, place });
      const it = await m.create(p.kit);
      if (!current()) { it?.dispose?.(); return; }
      p.it = it;
      if (outside()) sleep(place.id);
    } catch (e) { fail(p, e); }
  }
  function sleep(id) {
    const p = live.get(id); live.delete(id);
    release(p);
  }
  function scan(at, below = false) {
    // The same entrance may be used on the way back. Release the surface
    // visit immediately, including its dialogs, timers and pending payments.
    if (below) {
      for (const id of live.keys()) sleep(id);
      return false;
    }
    const G = g(); if (!G?.heightAt) return false;
    G.visit = api;
    for (const place of PLACES) {
      const d2 = (at.x - place.x) ** 2 + (at.z - place.z) ** 2, p = live.get(place.id);
      if (p && d2 > (place.r * LEAVE) ** 2) sleep(place.id);
      else if (p?.it?.needsRefresh) {
        // Some sites build a different scene for the day. Reuse the
        // normal ownership and cleanup path, including the exit margin.
        try {
          if (p.it.needsRefresh()) { sleep(place.id); wake(place); }
        } catch (e) { fail(p, e); }
      }
      else if (d2 < place.r ** 2 && (!p || p.retry && p.retry <= performance.now())) wake(place);
    }
    return live.size > 0;
  }
  const stop = followNearby(scene, { period: 1, scan, near, step });
  const api = {
    live, get(id) { return live.get(id)?.it; },
    // The far landing can be outside the phone shortcut. Only a site where
    // this visitor actually acted may keep E and F between offers.
    get settling() { return !!accepted?.current() && !!accepted.p.it?.settling; },
    get reservesKey() { return !!accepted?.current() && !!accepted.p.it?.reservesKey; },
    dispose() {
      if (dead) return;
      dead = true; stop();
      const G = g(); if (G?.visit === api) delete G.visit;
      for (const id of [...live.keys()]) sleep(id);
    },
  };
  return api;
}

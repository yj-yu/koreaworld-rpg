// Things to do at the sights of old Seoul and of other regions (out of the main bundle, loaded by props-ext/area-streets.js).
// Each place is one module in this folder or in the folder of its region. It is fetched when the player comes near and given back after they leave.
//   export function create(K) -> { near(x, z, out), step(dt), dispose() }   all three optional, K: kit.js
// near() is asked by the E key lookup on foot (interact/city-interact.js), step() runs once a frame while the place is awake.
import { makeKit } from './kit.js';
import { PLACES } from './places.js';

const LEAVE = 1.25;          // a place sleeps again this much farther out than it wakes

export function createVisit({ THREE }, scene) {
  const g = () => globalThis.__game, live = new Map(); let dead = false, raf = 0, last = 0, asked = false;
  function near(x, z, out) { for (const p of live.values()) try { p.it?.near?.(x, z, out); } catch (e) { fault(p, e); } }
  function fault(p, e) { if (!p.told) { p.told = 1; console.warn('[visit]', p.id, e); } }
  function frame(now) {
    raf = 0; if (dead) return; const dt = Math.min(.1, (now - last) / 1e3); last = now; let more = false;
    for (const p of live.values()) if (p.it?.step) { more = true; try { p.it.step(dt); } catch (e) { fault(p, e); } }
    if (more) raf = requestAnimationFrame(frame);
  }
  function wake(place) {
    const p = { id: place.id, it: null }; live.set(place.id, p);
    place.load().then(m => { if (dead || live.get(place.id) !== p) return; p.it = m.create(makeKit({ THREE, scene, place })); if (!raf && p.it.step) { last = performance.now(); raf = requestAnimationFrame(frame); } })
      .catch(e => { fault(p, e); setTimeout(() => live.get(place.id) === p && live.delete(place.id), 15000); });
  }
  function sleep(id) { const p = live.get(id); live.delete(id); try { p.it?.dispose?.(); } catch (e) { fault(p, e); } }
  let api = null;
  const tick = setInterval(() => {
    const G = g(), at = G?.st?.pos; if (dead || !at || !G.heightAt) return;
    G.visit = api; if (!asked && G.interact?.register) { asked = true; G.interact.register({ near }); }
    for (const place of PLACES) {
      const d = Math.hypot(at.x - place.x, at.z - place.z), on = live.has(place.id);
      if (!on && d < place.r) wake(place); else if (on && d > place.r * LEAVE) sleep(place.id);
    }
  }, 1000);
  api = { live, get(id) { return live.get(id)?.it; }, dispose() { dead = true; clearInterval(tick); cancelAnimationFrame(raf); for (const id of [...live.keys()]) sleep(id); } };
  return api;
}

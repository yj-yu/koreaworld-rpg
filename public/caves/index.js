// Caves and a mine outside Seoul that one can walk into (data/caves/caves.json: facts, sources, what is estimated). This entry holds only where their gates are.
// The table and the modules are fetched when the player comes near a gate, on the clock of the street layer; the cave itself (room.js) exists only during a visit.
import { followNearby } from '../lib/nearby.js';
import { PLACES } from './places.js';

const LEAVE = 1.15;

export function createCaves({ THREE }, scene) {
  const live = new Map();
  let table = null, told = false;
  const facts = id => (table ||= fetch(new URL('data/caves/caves.json', document.baseURI)).then(r => { if (!r.ok) throw Error('caves ' + r.status); return r.json(); }).catch(e => { table = null; throw e; })).then(rows => rows.find(r => r.id === id));

  function fail(id, visit, e) {
    if (live.get(id) !== visit) return;
    if (!told) { told = true; console.warn('[caves]', id, e); }
    visit.it?.dispose();
    visit.it = null; visit.retry = performance.now() + 15000;
  }
  async function wake(id) {
    const visit = { it: null, retry: Infinity };
    live.set(id, visit);
    try {
      const [m, cave] = await Promise.all([import('./site.js'), facts(id)]);
      if (live.get(id) === visit) visit.it = m.createSite({ THREE, scene }, cave);
    } catch (e) { fail(id, visit, e); }
  }
  function sleep(id) { const v = live.get(id); live.delete(id); v?.it?.dispose(); }
  function scan(at, below) {
    if (below || !globalThis.__game?.heightAt) { for (const id of [...live.keys()]) sleep(id); return false; }
    for (const [id, x, z, r] of PLACES) {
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
  scene.userData.caves = live;
  return { live, dispose() { stop(); for (const id of [...live.keys()]) sleep(id); delete scene.userData.caves; } };
}

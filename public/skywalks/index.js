// Suspension footbridges outside Seoul (데이터: data/skywalks/footbridges.json). This entry holds only where they are. The table and the modules are fetched
// when the player comes near one of them, on the clock of the street layer, and given back after they leave.
import { followNearby } from '../lib/nearby.js';
import { PLACES } from './places.js';

const LEAVE = 1.15;

export function createSkywalks({ THREE }, scene) {
  const live = new Map();
  let table = null, told = false;
  const far = (p, at) => Math.hypot(at.x - p[1], at.z - p[2]);
  const facts = id => (table ||= fetch(new URL('data/skywalks/footbridges.json', document.baseURI)).then(r => { if (!r.ok) throw Error('footbridges ' + r.status); return r.json(); }).catch(e => { table = null; throw e; })).then(rows => rows.find(r => r.id === id));

  function fail(id, visit, e) {
    if (live.get(id) !== visit) return;
    if (!told) { told = true; console.warn('[skywalks]', id, e); }
    visit.it?.dispose();
    visit.it = null; visit.retry = performance.now() + 15000;
  }
  async function wake(id) {
    const visit = { it: null, retry: Infinity };
    live.set(id, visit);
    try {
      const known = /bridge$/.test(id);
      const [m, b] = await Promise.all([known ? import('./known.js') : import('./visit.js'), facts(id)]);
      if (live.get(id) === visit) visit.it = known ? m.createKnown({ THREE, scene }, b) : m.createBridge({ THREE, scene }, b);
    } catch (e) { fail(id, visit, e); }
  }
  function sleep(id) { const v = live.get(id); live.delete(id); v?.it?.dispose(); }
  function scan(at, below) {
    if (below || !globalThis.__game?.heightAt) { for (const id of [...live.keys()]) sleep(id); return false; }
    for (const p of PLACES) {
      const d = far(p, at), v = live.get(p[0]);
      if (v && d > p[3] * LEAVE) sleep(p[0]);
      else if (d < p[3] && (!v || v.retry < performance.now())) wake(p[0]);
    }
    return live.size > 0;
  }
  const each = f => { for (const [id, v] of live) if (v.it) try { f(v.it); } catch (e) { fail(id, v, e); } };
  const stop = followNearby(scene, {
    period: 1, scan,
    near: (x, z, out) => each(it => it.near(x, z, out)),
    step: (dt, P) => each(it => it.step(dt, P)),
  });
  scene.userData.skywalks = live;
  return { live, dispose() { stop(); for (const id of [...live.keys()]) sleep(id); delete scene.userData.skywalks; } };
}

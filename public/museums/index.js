// National museums that one can walk into (data/museums/museums.json: halls, pieces, sizes, sources, what is estimated). This entry holds only where
// their doors are. A museum's own file and the modules are fetched when the player comes near its door; the halls (room.js) exist only during a visit.
import { followNearby } from '../lib/nearby.js';
import { PLACES } from './places.js';

// The Seoul landmark has its own east wing plan, outside the regional data bake.
const doors = [...PLACES, ['seoul', 175, 4720, 185]];
const LEAVE = 1.15;

export function createMuseums({ THREE }, scene) {
  const live = new Map();
  let told = false;
  const row = async id => { const r = await fetch(new URL(`data/museums/${id}.json`, document.baseURI)); if (!r.ok) throw Error('museum ' + r.status); return r.json(); };

  function fail(id, visit, e) {
    if (live.get(id) !== visit) return;
    if (!told) { told = true; console.warn('[museums]', id, e); }
    visit.it?.dispose();
    visit.it = null; visit.retry = performance.now() + 15000;
  }
  async function wake(id) {
    const visit = { it: null, retry: Infinity };
    live.set(id, visit);
    try {
      const [m, museum] = await Promise.all([import('./site.js'), id === 'seoul' ? import('./seoul.js').then(m => m.seoul) : row(id)]);
      if (live.get(id) === visit) visit.it = m.createSite({ THREE, scene }, museum);
    } catch (e) { fail(id, visit, e); }
  }
  function sleep(id) { const v = live.get(id); live.delete(id); v?.it?.dispose(); }
  function scan(at, below) {
    if (below || !globalThis.__game?.heightAt) { for (const id of [...live.keys()]) sleep(id); return false; }
    for (const [id, x, z, r] of doors) {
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
  scene.userData.museums = live;
  return { live, dispose() { stop(); for (const id of [...live.keys()]) sleep(id); delete scene.userData.museums; } };
}

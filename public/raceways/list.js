// Only these five centres are needed before approaching a circuit.
import { followNearby } from '../lib/nearby.js';

export const sites = [
  ['inje', 115770, -48245], ['paju', -9250, -41063], ['taebaek', 179965, 53582],
  ['yeongam', -49874, 313650], ['yongin', 20586, 29905],
];

export function createRaceways({ THREE }, scene) {
  let current, controller, visit;
  function sleep() {
    controller?.abort();
    visit?.dispose();
    current = visit = controller = null;
  }
  async function wake(id, signal) {
    try {
      const { loadSite } = await import('./read.js');
      if (signal.aborted) return;
      const [data, mod] = await Promise.all([loadSite(id, signal), import('./track.js')]);
      if (!signal.aborted) visit = mod.openTrack(THREE, scene, data);
    } catch (e) {
      if (!signal.aborted) { sleep(); console.warn('[raceways]', id, e); }
    }
  }
  const stop = followNearby(scene, {
    period: 1,
    scan(p, below) {
      const row = !below && sites.find(([id, x, z]) => Math.hypot(p.x-x, p.z-z) < (id === current ? 2050 : 1800));
      if (!row) { if (current) sleep(); return false; }
      if (current !== row[0]) {
        sleep();
        current = row[0];
        controller = new AbortController();
        wake(current, controller.signal);
      }
      return true;
    },
    step(dt, p) { visit?.step(dt, p); },
  });
  return { dispose() { stop(); sleep(); } };
}

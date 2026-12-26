// The surveyed rest areas for props/rest-areas.js: which of them a chunk draws, and which sites of the estimated list they replace.
import { restStore } from './store.js';
import { createRestSigns } from './signs.js';
import { surveyBoxes } from './boxes.js';
import { lotOf } from './lot.js';
import { middleOf } from './frame.js';

const CHUNK = 500, { floor } = Math;
export function createRestSurvey({ THREE, scene, heightAt, lots, near = restStore() }) {
  const signs = createRestSigns({ THREE, scene, heightAt }), shown = new Map(); let tick = 0;
  return {
    // Boxes of the sites in the middle of this chunk, and the list ids the estimated layout must leave out. null: no survey to be had.
    *chunk({ tx, tz, H, ter, ok }) {
      let sites; while ((sites = near(tx, tz)) === undefined) yield 'wait';
      if (!sites) return null;
      const items = [];
      for (const s of sites) {
        const [x, z] = middleOf(s); if (floor(x / CHUNK) !== tx || floor(z / CHUNK) !== tz) continue;
        const r = yield* surveyBoxes(s, H, ter), lot = lotOf(s, r.free, ok); for (const i of r.items) items.push(i);
        lots.set(lot.id, lot); shown.set(lot.id, s);
      }
      return { items, ids: new Set(sites.map(s => s.id)) };
    },
    update(p) {
      if (!p || ++tick % 30 !== 1) return;
      for (const [id, s] of shown) if (Math.hypot(s.mid[0] - p.x, s.mid[1] - p.z) > 1500) { shown.delete(id); lots.delete(id); }
      signs.update([...shown.values()], p);
    },
    dispose() { signs.dispose(); shown.clear(); },
  };
}

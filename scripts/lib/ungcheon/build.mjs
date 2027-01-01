import { exportLeveled, ringArea } from '../leveled-kit.mjs';
import { registerTower } from '../songdo-office.mjs';
import { labels } from '../regional-highrises/build.mjs';
import { glazing } from './windows.mjs';
import { suite } from './elevation.mjs';
import { gallery } from './street.mjs';

// A service lane in the game turns under one corner of 102. Set the
// base back and retain the outline of the accommodation above it.
export async function waterfront(site, outline) {
  if (ringArea(outline) < 0) outline.reverse();
  const { id, top, number, entry } = site;
  const plan = outline.slice();
  if (number === 102) plan[5] = [-2.42, 14.77];
  const L = glazing(site);
  const far = suite(L, site, plan, outline);
  const coll = [{ pts: plan, h: top - 10 }];
  if (number === 101) coll.push(gallery(L));
  if (number === 102) coll.push({ pts: outline, low: 10.26, h: top - 10 });
  const m = await exportLeveled({ ...L, everyDevice: true, fineMargin: 85 }, id, { finish: L.finish });
  console.log(id, m.full, m.standard, m.drawCalls, m.bytes);
  const radius = Math.ceil(Math.max(...coll.flatMap(c => c.pts.map(p => Math.hypot(...p))))) + 5;
  const groundOffset = plan[entry].map((x, i) => +((x + plan[(entry + 1) % plan.length][i]) / 2).toFixed(2));
  labels(site);
  registerTower({
    ...site, plan, radius, far, coll, walls: [2, 10, 0],
    groundOffset, preserveRelief: !site.oldName, groundsByOutline: true, treeRadius: 12,
    notes: 'Original exterior from scripts/gen-regional-highrises.mjs. ' +
      'Plan adapted from the KR map by OpenStreetMap contributors (ODbL). ' +
      'Numbering from GS E&C. Balcony profiles, garage approach, crown and windows estimated. ' +
      'See audit/regional-landmarks/jeju-city.md for sources and model limits.',
  });
  return 'public/models/heroes/' + id + '.glb';
}

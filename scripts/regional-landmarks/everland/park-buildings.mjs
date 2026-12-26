// The houses of the park, a model for each quarter. Footprints: buildings.json. Looks: houses.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { builder, groundOf, insideOf, max, min, round } from './kit.mjs';
import { QUARTERS } from './quarters.mjs';
import { place } from './plan.mjs';
import { house, dome, heightOf } from './houses.mjs';

const MAP = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'buildings.json'), 'utf8'));
const near = (Q, k) => MAP[k].map(h => ({ ...h, pts: h.pts.filter(p => p[1] < (Q.south ?? Infinity)).map(([x, z]) => [+(x - Q.at[0]).toFixed(2), +(z - Q.at[1]).toFixed(2)]) }));
/** floor of a house: just above the middle of the ground round it; the walls go down to the lowest corner */
export function floorOf(P, g) { const G = P.map(p => g(...p)), high = max(...G), low = min(...G); return { y: low + (high - low) * .6 + .15, below: (high - low) * .6 + 1.5, high }; }

export function quarter(k) {
  const Q = QUARTERS[k], at = place(...Q.at), houses = near(Q, k);
  return {
    houses,
    build() {
      const b = builder(1976 + Q.id.length), g = groundOf(at.lat, at.lon), low = min(...Q.outline.map(([x, z]) => g(x - Q.at[0], z - Q.at[1]))) - 2.5; // no wall ends above the lowest ground of the quarter
      houses.forEach((h, i) => {
        const { y, below } = floorOf(h.pts, g), { top, roofed } = house(b, h.pts, y, max(below, y - low), Q.style, i + Q.id.length); if (Q.style !== 'fair' || roofed) return;
        // Domes over the inner corners of the big houses: grey-green in the satellite picture. Their places are an estimate.
        const xs = h.pts.map(p => p[0]), zs = h.pts.map(p => p[1]), c = [(min(...xs) + max(...xs)) / 2, (min(...zs) + max(...zs)) / 2], w = max(...xs) - min(...xs), d = max(...zs) - min(...zs);
        for (const [u, v, r] of [[0, 0, 3.6], [-.36, -.3, 2.4], [.36, .3, 2.4], [.34, -.32, 2.2], [-.34, .32, 2.2]]) { const x = c[0] + u * w, z = c[1] + v * d; if ([[r, 0], [-r, 0], [0, r], [0, -r]].every(([p, q]) => insideOf(h.pts, x + p, z + q))) dome(b, x, z, top + .3, r, '#7f9a92', '#efe6d2'); }
      });
      return b;
    },
    site: () => ({
      id: Q.id, name: Q.name, en: Q.en, ...at, lines: true, footprint: Q.outline.map(([x, z]) => [round((x - Q.at[0]) * 10) / 10, round((z - Q.at[1]) * 10) / 10]),
      trees: houses.map(({ pts }) => { const c = [0, 1].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length); return [...c.map(v => +v.toFixed(1)), max(...pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))) + 1.5].map(v => +v.toFixed(1)); }),
      coll: houses.map(({ pts }) => ({ pts, h: +max(.6, floorOf(pts, groundOf(at.lat, at.lon)).y + heightOf(pts)).toFixed(2) })),
      notes: `Original procedural model by scripts/regional-landmarks/everland/park-buildings.mjs. Footprints and names: OpenStreetMap (ODbL), ways ${houses.map(h => h.way).join(', ')}. It takes the place of the ordinary buildings that the city generator would put here. Estimates: heights, walls, shop fronts, awnings, colours and roofs; what the satellite picture shows between the trees (Esri World Imagery, viewed only) is white flat roofs with domes at Global Fair. No signs or brands.`,
    }),
  };
}
export const QUARTER_SITES = Object.keys(QUARTERS).map(quarter);

// Coverage for the real-shop bake. The streamer needs a display radius,
// but an office above the original storefronts owns only its fitted lots.
import { fitLots } from '../../src/station-spans.js';

export const inside = (x, z, p) => {
  let odd = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) odd = !odd;
  return odd;
};

export function retainedLobbies(roofParts, buildingsAt) {
  const plots = new Map();
  for (const [key, parts] of Object.entries(roofParts)) {
    if (!Object.values(parts).some(p => p.fitted && p.deck != null)) continue;
    const buildings = buildingsAt(key);
    if (!buildings) continue;
    // fitLots substitutes the podium height. Keep the cached survey intact.
    const fitted = fitLots(buildings.slice(), parts);
    for (const [index, part] of Object.entries(fitted)) {
      if (part.fitted && part.deck != null) plots.set(key + '#' + index, buildings[index].pts);
    }
  }
  const outlines = [...plots.values()];
  return {
    has: (key, i) => plots.has(key + '#' + i),
    covers: (model, x, z) => !!(model.inline && model.roofLift && outlines.some(p => inside(x, z, p))),
  };
}

// The reserve training centres one can visit: [id, latitude, longitude, metres at which it wakes, loader]. Only this line is loaded with the rest of
// the game. Another centre is one more row in regions/ (its plan comes from grounds/region.js); the parts (rooms, exercise, record) are shared.
// Position: middle of the grounds of grounds/plan.js, an estimate laid out for the game round the published address.
import { REGIONS } from './regions/index.js';
export const RESERVE = [
  ['reserve-seocho', 37.45155, 127.08320, 260, async () => {
    const [site, { PLAN, walls }] = await Promise.all([import('./index.js'), import('./grounds/plan.js')]);
    return site.centre(PLAN, { walls: () => walls(PLAN) });
  }],
  ...REGIONS.map(row => ['reserve-' + row.id, row.lat, row.lon, 260, async () => {
    const [site, { regionPlan, walls }] = await Promise.all([import('./index.js'), import('./grounds/region.js')]), PLAN = regionPlan(row);
    return site.centre(PLAN, { walls: () => walls(PLAN) });
  }]),
];

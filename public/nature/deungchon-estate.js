// The ground of 힐스테이트 등촌역 (redevelopment zone Deungchon 1): drives, walks, courts, play areas, beds, two gates and the small park in the west.
//   A doorstep: the ground is laid as in Imun (imun-estates.js, imun-ground.js), what stands on it comes from deungchon-shapes.js, the walls of the blocks from deungchon-walls.js.
//   Layout with sources and estimates: scripts/deungchon-estate/ground.py
import { DEUNGCHON } from '../lib/imun-range.js';
import { load as open } from './imun-estates.js';
export { R, FINE, NEAR, AWAY, sites, build } from './imun-estates.js';
export const id = 'deungchon-estate';
export const load = env => open(env, { plots: DEUNGCHON, file: 'nature/deungchon-ground.bin', kit: () => import('./deungchon-shapes.js') });

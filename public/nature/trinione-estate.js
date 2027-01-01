// The ground of 래미안 트리니원 (Banpo Jugong 1, third part): drives, the turning ring with its hackberry, the forest in the middle with stream and pond, gardens, play areas, gates.
//   A doorstep: the ground is laid as in Imun (imun-estates.js, imun-ground.js), what stands on it comes from trinione-shapes.js.
//   Layout with sources and estimates: scripts/banpo-estate/ground.py
import { TRINIONE } from '../lib/imun-range.js';
import { load as open } from './imun-estates.js';
export { R, FINE, NEAR, AWAY, sites, build } from './imun-estates.js';
export const id = 'trinione-estate';
export const load = env => open(env, { plots: TRINIONE, file: 'nature/trinione-ground.bin', kit: () => import('./trinione-shapes.js') });

// The ground of 힐스테이트 메디알레 (redevelopment zone Daejo 1) and its two parks: drives, ochre walks, the rock garden with its tea house, play areas, beds, gates.
//   A doorstep: the ground is laid as in Imun (imun-estates.js, imun-ground.js), what stands on it comes from daejo-shapes.js.
//   Layout with sources and estimates: scripts/daejo-estate/ground.py
import { DAEJO } from '../lib/imun-range.js';
import { load as open } from './imun-estates.js';
export { R, FINE, NEAR, AWAY, sites, build } from './imun-estates.js';
export const id = 'daejo-estate';
export const load = env => open(env, { plots: DAEJO, file: 'nature/daejo-ground.bin', kit: () => import('./daejo-shapes.js') });

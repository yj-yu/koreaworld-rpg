// The ground of 성동자이 리버뷰 (redevelopment of Yongdap-dong, sold as 청계리버뷰자이): the way through the middle, drives, water garden, play areas, beds, gates.
//   Built but not lived in yet: fences still close the gates. A doorstep: the ground is laid as in Imun (imun-estates.js, imun-ground.js), what stands on it comes from yongdap-shapes.js.
//   Layout with sources and estimates: scripts/yongdap-estate/ground.py
import { YONGDAP } from '../lib/imun-range.js';
import { load as open } from './imun-estates.js';
export { R, FINE, NEAR, AWAY, sites, build } from './imun-estates.js';
export const id = 'yongdap-estate';
export const load = env => open(env, { plots: YONGDAP, file: 'nature/yongdap-ground.bin', kit: () => import('./yongdap-shapes.js') });

// The ground of the new estate 라체르보 푸르지오 써밋 (Haengdang 7) and the parks beside it. A doorstep: the work is done by the modules of the estates of Imun.
//   imun-estates.js coming and going    imun-ground.js the surfaces in one mesh    haengdang-shapes.js what stands on them    props-ext/park-planting.js trees and beds
//   Layout with sources and estimates: scripts/haengdang-estate/ground.py, heights: level.mjs beside it
import { HAENGDANG } from '../lib/imun-range.js';
import { load as open } from './imun-estates.js';
export { R, FINE, NEAR, AWAY, sites, build } from './imun-estates.js';
export const id = 'haengdang-estate';
export const load = env => open(env, { plots: HAENGDANG, file: 'nature/haengdang-ground.bin', kit: () => import('./haengdang-shapes.js') });

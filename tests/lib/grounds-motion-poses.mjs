// Where a part is in the world, for the tests of ways
import { inWorld, where } from '../../public/grounds/motion/plan.js';

export { at } from '../../public/grounds/motion/poses.js';
export const inWorldOf = (plan, part, T) => inWorld(plan, where(plan, part, T));

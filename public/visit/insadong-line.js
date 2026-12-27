// Centre line of Insadong-gil in world metres (x east, z south), from Overture Maps (OpenStreetMap contributors, ODbL). Small, so that the
// prop makers can ask for it without loading insadong.js.
import { laneDistance } from '../props-ext/market-lanes.js';
export const LINE = [[448.9, -996.9], [480.2, -975.1], [511.2, -930.1], [534.6, -900.6], [564.5, -872.5], [584.9, -854.2], [610.4, -831.5], [632.9, -810.4], [660.9, -787], [689.7, -763.2], [709.4, -744.2], [726.5, -718.7], [742.8, -694.7], [753.3, -676.1], [770.6, -637.3], [780.6, -612.3], [795.8, -575.5], [809.3, -548.2], [820.3, -525.9]];
/** The lane stands without poles and overhead lines: photographs of its whole length, March 2025 (scripts/jongno/insadong.md). */
export const onInsadongGil = (x, z) => x > 435 && x < 835 && z > -1010 && z < -510 && laneDistance(x, z, LINE) < 11;

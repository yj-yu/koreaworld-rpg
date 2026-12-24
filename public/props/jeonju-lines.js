// Middle lines of the two stone paved streets of Jeonju Hanok Village, world metres (x east, z south), from OpenStreetMap (contributors, ODbL).
// props-ext/jeonju-streets.js paves them, hanok-lanes.js lays no gravel and builds no yard walls along them.
export const TAEJO = [[15055.7, 194468.4], [15108.6, 194450.8], [15171.6, 194430.1], [15273.6, 194396.7], [15336.4, 194376.3], [15404.9, 194355.7], [15482.3, 194331.1], [15533.3, 194315.2], [15590.6, 194295.6]];
export const EUNHAENG = [[15355.2, 194040.2], [15370.6, 194132.1], [15388, 194243.7], [15394.1, 194285.4], [15404.9, 194355.7], [15413.5, 194432.3], [15418.7, 194482], [15428.3, 194556.6], [15436.9, 194624.1], [15443.4, 194676.9]];
export function lineDist(line, x, z) {
  let m = 1e9;
  for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z)); }
  return m;
}

// The last stretch of a regional climb has no paved path in the terrain
// mesh. Its soil and the trail works must meet the actual hillside, without
// the road lift or the edge-to-edge interpolation of mapped Seoul paths.
// wayDown emits equally spaced vertices. Keep their centre line, including
// the short final run, and blend the cross-section over 2 m on either side
// of each bend. Both pieces then use the same cross-section at their join.
export const STEP = 8;
export const HALF = .8;
export const SOIL_LIFT = .02; // just clear of the ground
const { min, max, floor, hypot, abs } = Math;

export function ridgeLine(pts, H) {
  const last = pts.length - 2;
  const len = (last + 1) * STEP;
  return {
    len,
    at(s, d = 0) {
      const q = max(0, min(len, s)) / STEP;
      const i = min(last, floor(q)), t = q - i;
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      let tx = dx, tz = dz;
      if (t < .25 && i > 0) {
        const prev = pts[i - 1], weight = .5 - 2 * t;
        tx += (a[0] - prev[0] - tx) * weight;
        tz += (a[1] - prev[1] - tz) * weight;
      } else if (t > .75 && i < last) {
        const next = pts[i + 2], weight = 2 * t - 1.5;
        tx += (next[0] - b[0] - tx) * weight;
        tz += (next[1] - b[1] - tz) * weight;
      }
      const norm = hypot(tx, tz) || 1;
      tx /= norm;
      tz /= norm;
      const x = a[0] + t * dx - tz * d;
      const z = a[1] + t * dz + tx * d;
      // The edge wanders up to 14% past the nominal width. Boulders and
      // benches beyond this ribbon sit directly on the ground.
      const y = H(x, z) + (abs(d) <= HALF * 1.14 ? SOIL_LIFT : 0);
      return [x, y, z, tx, tz];
    },
  };
}

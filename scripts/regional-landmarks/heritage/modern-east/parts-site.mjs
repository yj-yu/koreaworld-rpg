// What every place of this group shares when it is written out: the county pairs, the source line and the collision of a wall rectangle.
import { finishSite, groundAt, toWorld } from '../../../lib/modern-kit.mjs';
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
const COUNTY = { 진천: 'Jincheon', 양평: 'Yangpyeong', 문경: 'Mungyeong', 제천: 'Jecheon', 괴산: 'Goesan', 옥천: 'Okcheon', 충주: 'Chungju', 밀양: 'Miryang' };
/** k: Kit, s: the site as finishSite wants it, with code (record number) and notes split in known and guess. */
export const finish = (k, { code, known, guess, ...s }) => finishSite(k.b, { enGu: COUNTY[s.gu], near: 1500, ...s,
  notes: `Documented (Korea Heritage Service open API, https://www.khs.go.kr , record ${code}, and its photographs, used for comparison only): ${known} Estimated: ${guess}` });
export const block = (X, Z, h, x = 0, z = 0) => [x - X, x + X, z - Z, z + Z, h];
/** Raw ground height at local x, z above the origin of a site on a slope. */
export function groundOf(lat, lon, ry) {
  const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0];
  return (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; };
}

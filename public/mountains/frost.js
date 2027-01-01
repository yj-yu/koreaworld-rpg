// Snow and rime on what the mountain modules build: the colours of a sculpt() are mixed towards white while its triangles are added. Snow lies on faces
//   that look up; rime grows on the sides that face the wind, so a rimed top is whiter on one side. Letters keep their colour.
import { hash, mix } from '../nature/kit.js';
import { nrm, crs } from '../nature/hill-tops.js';
const SNOW = [.84, .86, .89], RIME = [.84, .87, .91], { max, min } = Math;
/** o: a sculpt; snow 0..2, rime 0..2 (the steps of season.js); wind: [x, z] unit vector towards which the air moves, in the turned frame of the world */
export function frost(o, snow, rime, wind = [1, 0]) {
  if (!snow && !rime) return o;
  const tri = o.tri, at = o.at; let yaw = 0, count = 0;
  o.at = (x, y, z, a = 0) => { yaw = a; return at(x, y, z, a); };
  o.tri = (a, b, c, col, n = null) => {
    const v = n ? n[0] : nrm(crs(a, b, c)), wx = Math.cos(yaw) * v[0] + Math.sin(yaw) * v[2], wz = -Math.sin(yaw) * v[0] + Math.cos(yaw) * v[2];
    const lie = max(0, min(1, (v[1] - .35) * 2.2)) * [0, .4, .78][snow] * (.55 + .45 * hash(count++ >> 1, snow, 3)), grow = max(0, .25 - (wx * wind[0] + wz * wind[1])) / 1.25 * [0, .45, .9][rime];
    return tri(a, b, c, grow > 0 || lie > 0 ? mix(mix(col, RIME, min(1, grow)), SNOW, lie) : col, n);
  };
  return o;
}

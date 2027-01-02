// Doors of houses that can be entered, on the map of the game: before the entrance of a model that the game has (public/models/heroes/), or in the middle of the
// longest wall towards the nearest road of a building of the map.
import fs from 'node:fs';
import { cellOf, inPoly } from './korea-cells.mjs';
import { createGround } from './retreats/ground.mjs';

const root = new URL('../../', import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, root)));
const { origin: O } = read('public/chunks/manifest.json'), { hypot, sin, cos, atan2 } = Math;
export const round = v => Math.round(v * 100) / 100;

/** A point [u, v] of a model turned by ry, on the map */
export const local = (h, ry, [u, v]) => ({ x: (h.lon - O.lon) * O.kx + cos(ry) * u + sin(ry) * v, z: -(h.lat - O.lat) * O.kz - sin(ry) * u + cos(ry) * v });
/** The outline of the map's building that holds or is nearest to a point */
export function outline([x, z]) {
  let best = null, far = Infinity;
  for (let tx = -1; tx < 2; tx++) for (let tz = -1; tz < 2; tz++) for (const P of cellOf(Math.floor(x / 500) + tx, Math.floor(z / 500) + tz).b) {
    let mx = 0, mz = 0;
    for (let i = 0; i < P.length; i += 2) { mx += P[i] * 2 / P.length; mz += P[i + 1] * 2 / P.length; }
    const d = inPoly(x, z, P) ? 0 : hypot(mx - x, mz - z);
    if (d < far) { far = d; best = P; }
  }
  return best;
}
/** Two metres before the middle of the wall of at least `wide` metres that is nearest to a road */
function doorOf(P, wide) {
  const G = createGround(P[0], P[1]), all = [];
  for (let i = 0; i < P.length; i += 2) {
    const [ax, az, bx, bz] = [P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length]], l = hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (l < wide) continue;
    let [nx, nz] = [(bz - az) / l, -(bx - ax) / l];
    if (inPoly(mx + nx * .5, mz + nz * .5, P)) { nx = -nx; nz = -nz; }
    const x = mx + nx * 2, z = mz + nz * 2, [road] = G.roads(mx + nx * 6, mz + nz * 6, 220);
    if (road) all.push({ x, z, yaw: atan2(nx, nz), d: road.d - l * .2 });
  }
  return all.sort((a, b) => a.d - b.d)[0];
}

let models = null;
/** gate: { hero: id of a model, local: [u, v], turn } or { building: [x, z] } -> { x, z, yaw, hero?, ry? } */
export function doorAt(gate, wide = 9) {
  if (!gate.hero) return doorOf(outline(gate.building), wide);
  models ||= { places: read('public/data/world-static.json').heroLandmarks, metas: read('public/data/landmarks-meta.json').meta };
  const hero = models.places.find(q => q.id === gate.hero), ry = models.metas.find(q => q.id === gate.hero).ry || 0;
  return { ...local(hero, ry, gate.local), yaw: ry + gate.turn, hero, ry };
}

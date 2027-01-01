// What every place of the industry group shares when it is written out: county names, the source line, model blocks on a mapped outline.
import { finishSite, groundAt, toLocal, toWorld } from '../../../lib/modern-kit.mjs';
import { latLonToXZ, xzToLatLon } from '../../../lib/heritage-park-kit.mjs';

const COUNTY = { 포항: 'Pohang', 세종특별자치시: 'Sejong Special Self-Governing City', 완주: 'Wanju', 서천: 'Seocheon', 논산: 'Nonsan', 진주: 'Jinju', 철원: 'Cheorwon', 군산: 'Gunsan' };

/** k: Kit, s: the site as finishSite wants it, with code (record number) and notes split in known and guess. */
export const finish = (k, { code, known, guess, ...s }) => finishSite(k.b, { enGu: COUNTY[s.gu], ...s,
  notes: `Documented (Korea Heritage Service open API, https://www.khs.go.kr , record ${code}, and its photographs, used for comparison only): ${known} Estimated: ${guess}` });

/** Collision of a rectangle of half sizes X, Z around x, z. */
export const block = (X, Z, h, x = 0, z = 0) => [x - X, x + X, z - Z, z + Z, h];

/** Frame of a mapped rectangle: corners in metres east and south of the official point, the front edge from its left to its right end
 *  as seen from outside. Returns the middle of the front edge moved `back` metres inwards, the heading, and the width. */
export function onEdge(lat, lon, [ax, az], [bx, bz], back = 0) {
  const [X, Z] = latLonToXZ(lat, lon), w = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / w, uz = (bz - az) / w;
  const [la, lo] = xzToLatLon(X + (ax + bx) / 2 + uz * back, Z + (az + bz) / 2 - ux * back);
  return { lat: la, lon: lo, ry: Math.atan2(-uz, ux), w };
}

/** Frame on a front edge given in metres east and south of the model origin, left to right as seen from outside. The wall is z 0. */
export function edgeFrame(k, ry, a, b, lift = 0) {
  const [ax, az] = toLocal(...a, ry), [bx, bz] = toLocal(...b, ry);
  return { f: k.at((ax + bx) / 2, (az + bz) / 2, Math.atan2(az - bz, bx - ax), lift), w: Math.hypot(bx - ax, bz - az) };
}

/** Collision block of a rectangle lying in a turned frame: x0..x1, z0..z1 of the frame, top h of the model. */
export const turnedBlock = (f, x0, x1, z0, z1, h) => ({ pts: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => { const [X, , Z] = f.w([x, 0, z]); return [X, Z]; }), h: h + f.m[1] });

/** Ground of the game above the model origin at local x, z. town: with the building mounds removed. */
export function groundLevel(lat, lon, ry, pts, town = true) {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[X, Z], ...pts.map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; })], town);
  return H.slice(1).map(h => h - H[0]);
}

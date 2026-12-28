// What a real enforcement camera sees and what it costs. No DOM, no three.js. Cameras: ./codec.js decodeCameras.
// The data does not say which way a camera looks, so it reads both directions (simplification).
import { SCAM } from '../school-cam.js';
import { VCAM, speedFine } from '../speed-cam.js';

export const FIXED = { side: 4, turn: .8, deck: 3, junction: 30 };
const along = (cam, ux, uz) => Math.abs(cam.ux * ux + cam.uz * uz) >= FIXED.turn;

/** Share of the step (x0, z0) -> (x1, z1) at which it passes under the camera along its road, -1 when it does not */
export function passes(cam, x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0);
  if (!d || !along(cam, (x1 - x0) / d, (z1 - z0) / d)) return -1;
  const p = (x0 - cam.x) * cam.ux + (z0 - cam.z) * cam.uz, q = (x1 - cam.x) * cam.ux + (z1 - cam.z) * cam.uz;
  if (p === q || p > 0 === q > 0) return -1;
  const f = p / (p - q), off = (x0 + (x1 - x0) * f - cam.x) * cam.uz - (z0 + (z1 - z0) * f - cam.z) * cam.ux;
  return Math.abs(off) <= cam.half + FIXED.side ? f : -1;
}

/** The car is on the camera's own road and not on one above or below. y: height of the car, top: highest road surface there */
export function onItsRoad(cam, edges, x, z, y, top) {
  let own = false, other = false;
  for (const { dead, c, w, pts: P } of edges || []) {
    if (dead || !P || c > 4) continue;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l = Math.hypot(dx, dz);
      if (l < .1 || !along(cam, dx / l, dz / l)) continue;
      const k = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / l / l));
      if (Math.hypot(P[i] + dx * k - x, P[i + 1] + dz * k - z) > (w || 6) / 2 + FIXED.side) continue;
      if (cam.fast ? c <= 1 : c >= 1) own = true; else other = true;
    }
  }
  if (!own) return false;
  const onTop = !(Math.abs(top - y) > FIXED.deck);
  return cam.deck ? onTop : !other || !onTop; // under an expressway deck: only a car that is not up there. In doubt, no fine
}

/** Fine in won, 0 within the tolerance. Protected areas cost more from 8:00 to 20:00 (school-cam.js table, the same law for older and disabled people) */
export function fixedFine(cam, kmh, kind, h) {
  if (!cam.speed) return 0;
  const q = (h % 24 + 24) % 24, base = speedFine(kmh, cam.limit, kind);
  if (!base || !cam.zone || q < SCAM.day[0] || q >= SCAM.day[1]) return base;
  return SCAM.sz.find(([over]) => kmh - cam.limit <= over)[1];
}

/** The nearest speed camera ahead within the warning distance, on the line the car drives */
export function ahead(cams, x, z, ux, uz) {
  let best = null, bd = VCAM.warn;
  for (const c of cams) {
    if (!c.speed || !along(c, ux, uz)) continue;
    const s = (c.x - x) * ux + (c.z - z) * uz, off = Math.abs((c.x - x) * uz - (c.z - z) * ux);
    if (s > 5 && s < bd && off <= c.half + FIXED.side) { bd = s; best = c; }
  }
  return best;
}

/** A signal camera at the junction of light L ([x, z, ..., half size at 7]) for a car that came along (ux, uz) */
export const signalNear = (cams, L, ux, uz) => cams.some(c => c.signal && along(c, ux, uz) && Math.hypot(c.x - L[0], c.z - L[1]) <= (L[7] || 12) + FIXED.junction);

// Placement and record shared by the eight sites of the modern-west group.
import { startModel } from '../../../lib/honam-kit.mjs';
import { latLonToXZ, xzToLatLon } from '../../../lib/heritage-park-kit.mjs';
import { finishSite } from '../../../lib/modern-kit.mjs';

const TOWN = { mokpo: ['목포', 'Mokpo'], iksan: ['익산', 'Iksan'], nonsan: ['논산', 'Nonsan'], naju: ['나주', 'Naju'], jeongeup: ['정읍', 'Jeongeup'] };
export const start = seed => startModel(seed, [.95, .72, .4]);

// The same builder turned by ry and moved to (cx, cz), for companion buildings that stand at an angle.
export function turned(b, cx, cz, ry) {
  const c = Math.cos(ry), s = Math.sin(ry), P = p => [cx + p[0] * c + p[2] * s, p[1], cz - p[0] * s + p[2] * c], N = n => n && [n[0] * c + n[2] * s, n[1], n[2] * c - n[0] * s];
  return { rng: b.rng, buckets: b.buckets, pushTri: (k, p, q, r, h, n) => b.pushTri(k, P(p), P(q), P(r), h, N(n)), pushQuad: (k, p, q, r, t, h, n) => b.pushQuad(k, P(p), P(q), P(r), P(t), h, N(n)) };
}

/**
 * front: the two ends of the mapped front edge in metres east and south of the official point, left end first as seen from the street.
 * back: how far the model origin lies behind the middle of that edge.
 */
export function placeOn([lat, lon], [[ax, az], [bx, bz]], back) {
  const ry = Math.atan2(-(bz - az), bx - ax), [X, Z] = latLonToXZ(lat, lon);
  const [la, lo] = xzToLatLon(X + (ax + bx) / 2 - Math.sin(ry) * back, Z + (az + bz) / 2 - Math.cos(ry) * back);
  return { lat: la, lon: lo, ry };
}

export function publish(b, { town, record, documented, estimated, ...site }) {
  const [gu, enGu] = TOWN[town];
  return finishSite(b, { gu, enGu, ...site, notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; official photographs were compared by eye only. Outline and heading from the regional map. Estimated: ${estimated}` });
}

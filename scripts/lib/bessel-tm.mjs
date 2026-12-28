// The older Korean grid (EPSG:5174: Bessel 1841, lat0 38, lon0 127 with the 10.405" correction, FE 200000, FN 500000) to WGS84.
// The datum shift is the seven parameter set published with that code (position vector rule), good to a few metres.
import { tmToLatLon } from './tm5186.mjs';

const BESSEL = [6377397.155, 1 / 299.1528128], WGS84 = [6378137, 1 / 298.257223563], RAD = Math.PI / 180, SEC = RAD / 3600;
const SHIFT = [-115.80, 474.99, 674.11], TURN = [1.16, -2.31, -1.63].map(v => v * SEC), SCALE = 1 + 6.43e-6, LON_FIX = 10.405 / 3600;

export function besselToLatLon(x, y) {
  const [lat, lon] = tmToLatLon(x, y, 200000, 500000, BESSEL).map((v, i) => (v + i * LON_FIX) * RAD);
  const e2 = BESSEL[1] * (2 - BESSEL[1]), n = BESSEL[0] / Math.sqrt(1 - e2 * Math.sin(lat) ** 2);
  const X = n * Math.cos(lat) * Math.cos(lon), Y = n * Math.cos(lat) * Math.sin(lon), Z = n * (1 - e2) * Math.sin(lat), [rx, ry, rz] = TURN;
  const p = SHIFT[0] + SCALE * (X - rz * Y + ry * Z), q = SHIFT[1] + SCALE * (rz * X + Y - rx * Z), r = SHIFT[2] + SCALE * (-ry * X + rx * Y + Z);
  const E2 = WGS84[1] * (2 - WGS84[1]), h = Math.hypot(p, q);
  let la = Math.atan2(r, h * (1 - E2));
  for (let i = 0; i < 6; i++) la = Math.atan2(r + E2 * WGS84[0] / Math.sqrt(1 - E2 * Math.sin(la) ** 2) * Math.sin(la), h);
  return [la / RAD, Math.atan2(q, p) / RAD];
}

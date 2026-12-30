// Korea 2000 / Central Belt 2010 (EPSG:5186) TM grid to WGS84 lat/lon (GRS80, lat0 38, lon0 127, k 1, FE 200000, FN 600000)
// Used for Seoul Open Data files whose X/Y columns are in this grid.
const GRS80 = [6378137, 1 / 298.257222101], k0 = 1, lat0 = 38 * Math.PI / 180, lon0 = 127 * Math.PI / 180;
// ellipsoid: [semi-major axis, flattening]. The result is on the datum of the grid (bessel-tm.mjs moves the older one to WGS84).
export function tmToLatLon(x, y, FE = 200000, FN = 600000, [a, f] = GRS80) {
  const e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  const M = p => a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
  const m = M(lat0) + (y - FN) / k0, mu = m / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p1 = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
  const s = Math.sin(p1), c = Math.cos(p1), t = Math.tan(p1), C1 = ep2 * c * c, N1 = a / Math.sqrt(1 - e2 * s * s), R1 = a * (1 - e2) / (1 - e2 * s * s) ** 1.5, D = (x - FE) / (N1 * k0);
  const lat = p1 - (N1 * t / R1) * (D * D / 2 - (5 + 3 * t * t + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D ** 4 / 24 + (61 + 90 * t * t + 298 * C1 + 45 * t ** 4 - 252 * ep2 - 3 * C1 * C1) * D ** 6 / 720);
  const lon = lon0 + (D - (1 + 2 * t * t + C1) * D ** 3 / 6 + (5 - 2 * C1 + 28 * t * t - 3 * C1 * C1 + 8 * ep2 + 24 * t ** 4) * D ** 5 / 120) / c;
  return [lat * 180 / Math.PI, lon * 180 / Math.PI];
}

import { SEOUL_ORIGIN } from '../../src/districts.js';

const { lat: LAT0, lon: LON0, kx: KX, kz: KZ } = SEOUL_ORIGIN;

// GRS80 Transverse Mercator 역투영 (EPSG:5179 GRS80_UTMK: lon0=127.5, lat0=38.0, k0=0.9996, x0=1e6, y0=2e6)
const GRS_A = 6378137.0, GRS_F = 1 / 298.257222101;
const E2 = 2 * GRS_F - GRS_F * GRS_F;
const E1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2));
const EP2 = E2 / (1 - E2);
const M_C0 = 1 - E2 / 4 - 3 * E2 * E2 / 64 - 5 * E2 ** 3 / 256;
const M_C2 = 3 * E2 / 8 + 3 * E2 * E2 / 32 + 45 * E2 ** 3 / 1024;
const M_C4 = 15 * E2 * E2 / 256 + 45 * E2 ** 3 / 1024;
const M_C6 = 35 * E2 ** 3 / 3072;
const meridionalArc = phi => GRS_A * (M_C0 * phi - M_C2 * Math.sin(2 * phi) + M_C4 * Math.sin(4 * phi) - M_C6 * Math.sin(6 * phi));

function makeTmToXZ(lon0Deg = 127.5, lat0Deg = 38.0, x0 = 1000000.0, y0 = 2000000.0, k0 = 0.9996) {
  const lon0 = lon0Deg * Math.PI / 180;
  const M0 = meridionalArc(lat0Deg * Math.PI / 180);
  return (x, y) => {
    const M = M0 + (y - y0) / k0;
    const mu = M / (GRS_A * M_C0);
    const phi1 = mu
      + (3 * E1 / 2 - 27 * E1 ** 3 / 32) * Math.sin(2 * mu)
      + (21 * E1 * E1 / 16 - 55 * E1 ** 4 / 32) * Math.sin(4 * mu)
      + (151 * E1 ** 3 / 96) * Math.sin(6 * mu)
      + (1097 * E1 ** 4 / 512) * Math.sin(8 * mu);
    const sp = Math.sin(phi1), cp = Math.cos(phi1), tp = Math.tan(phi1);
    const denom = 1 - E2 * sp * sp;
    const N1 = GRS_A / Math.sqrt(denom);
    const T1 = tp * tp, C1 = EP2 * cp * cp;
    const R1 = GRS_A * (1 - E2) / (denom * Math.sqrt(denom));
    const D = (x - x0) / (N1 * k0), D2 = D * D;
    const lat = (phi1 - (N1 * tp / R1) * (
      D2 * 0.5
      - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D2 * D2 / 24
      + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D2 * D2 * D2 / 720
    )) * (180 / Math.PI);
    const lon = (lon0 + (
      D
      - (1 + 2 * T1 + C1) * D * D2 / 6
      + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D * D2 * D2 / 120
    ) / cp) * (180 / Math.PI);
    return [(lon - LON0) * KX, -(lat - LAT0) * KZ];
  };
}

const utmkToXZ = makeTmToXZ(127.5, 38.0, 1000000.0, 2000000.0, 0.9996);

function readDbfHeader(buf) {
  const nRec = buf.readUInt32LE(4);
  const hdrLen = buf.readUInt16LE(8);
  const recLen = buf.readUInt16LE(10);
  const fields = {};
  let off = 1;
  for (let p = 32; p < hdrLen && buf[p] !== 0x0d; p += 32) {
    let end = p;
    while (end < p + 11 && buf[end] !== 0) end++;
    const name = buf.subarray(p, end).toString('ascii');
    const len = buf[p + 16];
    fields[name] = { off, len };
    off += len;
  }
  return { nRec, hdrLen, recLen, fields };
}

function dbfStr(buf, recStart, f) {
  let s = recStart + f.off, e = s + f.len;
  while (s < e && (buf[s] === 0x20 || buf[s] === 0)) s++;
  while (e > s && (buf[e - 1] === 0x20 || buf[e - 1] === 0)) e--;
  return buf.subarray(s, e).toString('ascii');
}

export {utmkToXZ, readDbfHeader, dbfStr};

// Douglas-Peucker polyline simplification
export function simplifyLine(pts, tol = 0.65) {
  const n = pts.length >> 1;
  if (n <= 2) return pts;
  const tol2 = tol * tol;
  const keep = new Uint8Array(n);
  keep[0] = 1; keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    if (e - s <= 1) continue;
    const ax = pts[s * 2], az = pts[s * 2 + 1], bx = pts[e * 2], bz = pts[e * 2 + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    let best = -1, bestD2 = tol2;
    for (let i = s + 1; i < e; i++) {
      const px = pts[i * 2], pz = pts[i * 2 + 1];
      let t = l2 > 1e-6 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const d2 = (px - (ax + t * dx)) ** 2 + (pz - (az + t * dz)) ** 2;
      if (d2 > bestD2) { bestD2 = d2; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([s, best], [best, e]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 2], pts[i * 2 + 1]);
  return out;
}

export function section(rCls,roadBt) {
  // Map official Korean road class & surveyed width to game road class & carriageway width
  let c, w;
  if (rCls === 1) { c = 0; w = Math.max(9.0, Math.min(24.0, roadBt * 0.58)); }
  else if (rCls === 2) { c = 1; w = Math.max(8.0, Math.min(26.0, roadBt * 0.68)); }
  else if (rCls === 3) { c = roadBt >= 20 ? 2 : 3; w = Math.max(5.5, Math.min(22.0, roadBt * 0.72)); }
  else { c = roadBt >= 8 ? 3 : 4; w = roadBt <= 6.5 ? Math.max(3.4, Math.min(5.8, roadBt * 0.86)) : Math.max(5.5, Math.min(14.0, roadBt * 0.72)); }
  const w10 = Math.max(30, Math.min(280, Math.round(w * 10)));

  return {c,w10};
}

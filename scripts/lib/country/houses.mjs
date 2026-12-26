// Houses of the country outside Seoul, read from the building tiles of the game (public/korea/m_*.bin: V-World, KOGL Type 1; Overture Maps, ODbL).
import { cellOf } from '../korea-cells.mjs';

const HOUSE = 2;
const TALL = 9;      // metres: a farmhouse has one or two floors
const LARGE = 260;   // m2
const SMALL = 30;    // m2: below it a shed or an outdoor toilet
const TOWN = 170;    // buildings on a chunk of 500 m: above it the place is a town, no village

export function areaOf(P) {
  let a = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1];
  return Math.abs(a) / 2;
}

/** Middle, direction of the longest side and half sizes along and across it */
export function boxOf(P) {
  let long = 0;
  let yaw = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const l = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]);
    if (l > long) {
      long = l;
      yaw = Math.atan2(-(P[i + 1] - P[j + 1]), P[i] - P[j]);
    }
  }
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  let u0 = 1e9; let u1 = -1e9; let v0 = 1e9; let v1 = -1e9;
  for (let i = 0; i < P.length; i += 2) {
    const u = c * P[i] - s * P[i + 1];
    const v = s * P[i] + c * P[i + 1];
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  const u = (u0 + u1) / 2;
  const v = (v0 + v1) / 2;
  return { x: c * u + s * v, z: -s * u + c * v, yaw, hl: (u1 - u0) / 2, hw: (v1 - v0) / 2 };
}

/** The houses of one chunk; [] for Seoul, towns and empty land */
export function housesOf(tx, tz) {
  const cell = cellOf(tx, tz);
  if (cell.seoul || cell.b.length < 3 || cell.b.length > TOWN) return [];
  const out = [];
  cell.b.forEach((P, i) => {
    const [kind, h] = cell.bm[i];
    if (kind !== HOUSE || h > TALL) return;
    const a = areaOf(P);
    if (a >= SMALL && a <= LARGE) out.push({ ...boxOf(P), P });
  });
  return out;
}

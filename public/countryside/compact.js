// How places are written down in the lists of data/country that several themes read: positions as whole decimetres from the middle of their place, directions in 256
// steps, outlines of buildings as one row of numbers. Shared by the bakes and the game.
const TURN = Math.PI * 2;

export const pack = v => Math.round(v * 10);
export const packTurn = yaw => Math.round((yaw % TURN + TURN) % TURN / TURN * 256) & 255;
export const unpackTurn = q => q / 256 * TURN;

/** { x, z, yaw } from a middle */
export const packSpot = (p, m) => [pack(p.x - m.x), pack(p.z - m.z), packTurn(p.yaw || 0)];
export const unpackSpot = ([x, z, q], m) => ({ x: m.x + x / 10, z: m.z + z / 10, yaw: unpackTurn(q) });

/** A row of x, z, x, z ... */
export const packLine = (P, m) => P.map((v, i) => pack(v - (i & 1 ? m.z : m.x)));
export const unpackLine = (P, m) => P.map((v, i) => v / 10 + (i & 1 ? m.z : m.x));

/** A building: outline, number of its front side, height above its lowest ground */
export const packHouse = (b, m) => [packLine(b.P, m), b.front, pack(b.h)];
export function unpackHouse([P, front, h], m) {
  const line = unpackLine(P, m);
  const xs = line.filter((_, i) => !(i & 1));
  const zs = line.filter((_, i) => i & 1);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const z = (Math.min(...zs) + Math.max(...zs)) / 2;
  return { P: line, front, h: h / 10, x, z, r: Math.max(...xs.map((v, i) => Math.hypot(v - x, zs[i] - z))) };
}

/** The side of an outline people come in by: middle, direction outward, width, and the lowest ground under the building */
export function frontWall({ P, front }, H) {
  const n = P.length / 2;
  const j = (front + 1) % n;
  const [ax, az, bx, bz] = [P[2 * front], P[2 * front + 1], P[2 * j], P[2 * j + 1]];
  let area = 0;
  let base = Infinity;
  for (let i = 0, k = P.length - 2; i < P.length; k = i, i += 2) {
    area += P[k] * P[i + 1] - P[i] * P[k + 1];
    base = Math.min(base, H(P[i], P[i + 1]));
  }
  const long = Math.hypot(bx - ax, bz - az);
  const s = (area > 0 ? 1 : -1) / long;
  const [nx, nz] = [(bz - az) * s, -(bx - ax) * s];
  return { x: (ax + bx) / 2, z: (az + bz) / 2, nx, nz, yaw: Math.atan2(nx, nz), long, base };
}

/** Rows by squares of the land; near() answers those whose circle { x, z, r } comes within r metres */
export function createAreas(items, side = 1000) {
  const squares = new Map();
  const most = Math.max(0, ...items.map(p => p.r));
  for (const p of items) {
    const k = Math.floor(p.x / side) + ',' + Math.floor(p.z / side);
    if (!squares.has(k)) squares.set(k, []);
    squares.get(k).push(p);
  }
  return {
    all: items,
    near(x, z, r) {
      const out = [];
      const far = r + most;
      for (let i = Math.floor((x - far) / side); i <= Math.floor((x + far) / side); i++) {
        for (let j = Math.floor((z - far) / side); j <= Math.floor((z + far) / side); j++) {
          for (const p of squares.get(i + ',' + j) || []) if (Math.hypot(p.x - x, p.z - z) < r + p.r) out.push(p);
        }
      }
      return out;
    },
  };
}

// Reverse insertion preserves source order within each occupied square.
// Large out-of-world coordinates retain distinct keys.
const cellKey = (i, j) => Math.abs(i) < 32768 && Math.abs(j) < 32768
  ? i * 65536 + j : i + ',' + j;

export function pointIndex(count, side, xAt, zAt, decode, limit) {
  // Links are one-based, with zero reserved for the end of each cell.
  // Most local lists fit in two bytes per link. A larger one must keep
  // its last point reachable even when every point is in the same cell.
  const heads = new Map(), next = count <= 0xffff ? new Uint16Array(count) : new Uint32Array(count);
  for (let i = count - 1; i >= 0; i--) {
    const key = cellKey(Math.floor(xAt(i) / side), Math.floor(zAt(i) / side));
    next[i] = heads.get(key) || 0;
    heads.set(key, i + 1);
  }
  // Bound decoded layouts during travel. Inventory tools can retain all
  // identities without changing or sorting the raw data.
  const active = new Map();
  return {
    first: (i, j) => (heads.get(cellKey(i, j)) || 0) - 1,
    next: i => next[i] - 1,
    get(i) {
      let value = active.get(i);
      if (value === undefined) {
        value = decode(i);
        if (active.size >= limit) active.delete(active.keys().next().value);
        active.set(i, value);
      }
      return value;
    },
    clear: () => active.clear(),
    retained: () => active.size,
  };
}

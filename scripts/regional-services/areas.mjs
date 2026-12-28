// Offline point-in-polygon join. Never send vertices to the web client.
// ID 0 means that no unique district can be assigned from the polygons.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { O } from '../lib/korea-cells.mjs';

const snapshot = new URL('../../data/places/regional-areas.json.gz', import.meta.url);
const size = 25000; // grid width in microdegrees, a few kilometres
const hash = (x, y) => x * 4096 + y;

function ring(deltas) {
  if (!Array.isArray(deltas) || deltas.length < 6 || deltas.length % 2) throw Error('Invalid boundary ring');
  let left = Infinity, right = -Infinity, top = -Infinity, bottom = Infinity;
  let x = 0, y = 0;
  const points = new Int32Array(deltas.length);
  for (let i = 0; i < deltas.length; i += 2) {
    x += deltas[i];
    y += deltas[i + 1];
    if (!Number.isInteger(x) || !Number.isInteger(y) ||
        x < 124e6 || x > 132e6 || y < 33e6 || y > 39e6) throw Error('Invalid boundary coordinates');
    left = Math.min(left, x);
    right = Math.max(right, x);
    bottom = Math.min(bottom, y);
    top = Math.max(top, y);
    points[i] = x;
    points[i + 1] = y;
  }
  return { left, right, top, bottom, points };
}

// Returns 1 inside, 0 outside and -1 on a segment. A half-open vertical
// interval means rays through a vertex count only the correct crossing.
function contains({ left, right, bottom, top, points }, x, y) {
  if (x < left || x > right || y < bottom || y > top) return 0;
  let inside = 0;
  let ax = points[points.length - 2], ay = points[points.length - 1];
  for (let i = 0; i < points.length; i += 2) {
    const bx = points[i], by = points[i + 1];
    if ((ay > y) !== (by > y)) {
      const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
      if (cross === 0) return -1;
      if ((by > ay) === (cross > 0)) inside ^= 1;
    } else if (ay === y && by === y && x >= Math.min(ax, bx) && x <= Math.max(ax, bx)) {
      return -1;
    } else if (ax === x && ay === y) return -1;
    ax = bx;
    ay = by;
  }
  return inside;
}

function classify(polygon, x, y) {
  const outer = contains(polygon[0], x, y);
  if (outer !== 1) return outer;
  for (let i = 1; i < polygon.length; i++) {
    const hole = contains(polygon[i], x, y);
    if (hole !== 0) return hole === -1 ? -1 : 0;
  }
  return 1;
}

export function areaIndex(districts) {
  const grid = new Map(), names = [''];
  let last = 0;
  for (const [code, name, polys] of districts) {
    if (!/^[0-9]{5}$/.test(code) || +code <= last ||
        !/^[가-힣 ]+$/.test(name) || !polys.length) throw Error('Invalid district');
    last = +code;
    const id = names.length;
    names.push(name);
    for (const polygon of polys) {
      const rings = polygon.map(ring);
      const { left, right, bottom, top } = rings[0];
      const entry = { id, rings };
      for (let a = Math.floor(left / size); a <= Math.floor(right / size); a++) {
        for (let b = Math.floor(bottom / size); b <= Math.floor(top / size); b++) {
          const key = hash(a, b);
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(entry);
        }
      }
    }
  }

  function at(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
    const lon = Math.round((O.lon + x / O.kx) * 1e6);
    const lat = Math.round((O.lat - z / O.kz) * 1e6);
    const candidates = grid.get(hash(Math.floor(lon / size), Math.floor(lat / size)));
    if (!candidates) return 0;
    let found = 0, interior = false;
    for (const { id, rings } of candidates) {
      const status = classify(rings, lon, lat);
      if (status === 0) continue;
      // Do not let arbitrary source order break ties at county borders or overlaps.
      if (found && found !== id) return 0;
      found = id;
      if (status === 1) interior = true;
    }
    return interior ? found : 0;
  }
  return { names: Object.freeze(names), at };
}

export function loadAreas() {
  const data = JSON.parse(gunzipSync(readFileSync(snapshot), { maxOutputLength: 16 * 1024 * 1024 }));
  if (data.version !== 1 || !data.attribution?.includes('SGIS') || data.districts?.length !== 231) {
    throw Error('Unexpected regional district snapshot');
  }
  return areaIndex(data.districts);
}

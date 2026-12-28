// Cross-check station coordinates with independent game data, offline only.
// rw: OSM via Overture, first xyz in decimetres, then triples of deltas.
// bs: MOLIT, TS and OSM bus stop labels. An entrance is not a platform.
// lc: game land cover, 40 m resolution. Not a pedestrian safety check.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

const file = name => new URL('../../public/korea/' + name, import.meta.url);
const side = 16000;
const tile = (x, z) => Math.floor(x / side) + '_' + Math.floor(z / side);
function group(index, key, value) {
  if (!index.has(key)) index.set(key, new Set());
  index.get(key).add(value);
}
function distance(p, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1);
  const s = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - ax - dx * s, p.z - az - dz * s);
}
function nearestTrack(points, rows) {
  for (const [, coords] of rows) {
    let x = coords[0], z = coords[1];
    for (let i = 3; i < coords.length; i += 3) {
      const nx = x + coords[i], nz = z + coords[i + 1];
      for (const p of points) {
        if (Math.abs(p.x - x / 10) > 2000 || Math.abs(p.z - z / 10) > 2000) continue;
        p.track = Math.min(p.track, distance(p, x / 10, z / 10, nx / 10, nz / 10));
      }
      x = nx;
      z = nz;
    }
  }
}
function nearestBus(points, rows) {
  for (const [x, z, , , name] of rows) {
    if (!name?.includes('역')) continue;
    for (const p of points) {
      if (!name.includes(p.label)) continue;
      const d = Math.hypot(p.x - x / 10, p.z - z / 10);
      if (d < 1500 && d < p.bus) { p.bus = d; p.stop = name; }
    }
  }
}
export function inspectGround(stations) {
  const cells = new Map(), neighbours = new Map();
  const points = stations.map(({ name, x, z }) => ({
    name, x, z, label: name.split('(')[0].replace(/역$/, '') + '역',
    track: Infinity, bus: Infinity, water: null,
  }));
  for (const p of points) {
    group(cells, tile(p.x, p.z), p);
    for (const dx of [-1500, 1500]) for (const dz of [-1500, 1500]) {
      group(neighbours, tile(p.x + dx, p.z + dz), p);
    }
  }
  // Stream one tile at a time and include neighbouring tiles at the seam.
  for (const [key, nearby] of neighbours) {
    const tracks = file('rw_' + key + '.json'), buses = file('bs_' + key + '.json');
    if (existsSync(tracks)) nearestTrack(nearby, JSON.parse(readFileSync(tracks)).t);
    if (existsSync(buses)) nearestBus(nearby, JSON.parse(readFileSync(buses)));
  }
  // Seoul uses a separate segmented track layer. Only retry unmatched
  // stations inside this layer's broad envelope, not the whole network.
  const urban = points.filter(p => p.track > 150 && Math.abs(p.x) < 24000 && Math.abs(p.z) < 24000);
  const directory = new URL('../../public/rail/', import.meta.url);
  if (urban.length && existsSync(directory)) {
    for (const name of readdirSync(directory)) {
      if (!/^s_-?\d+_-?\d+\.json$/.test(name)) continue;
      const chunks = JSON.parse(readFileSync(new URL(name, directory))).t;
      for (const segments of Object.values(chunks)) nearestTrack(urban, segments);
    }
  }
  for (const [key, targets] of cells) {
    const path = file('lc_' + key + '.bin');
    if (!existsSync(path)) continue;
    const grid = inflateRawSync(readFileSync(path));
    if (grid.readUInt32LE() !== 0x434c4b53 || grid.readUInt16LE(4) !== 400 ||
        grid.readUInt16LE(6) !== 40 || grid.length < 160008) throw Error('Bad land tile ' + key);
    const [tx, tz] = key.split('_').map(Number);
    for (const p of targets) {
      const i = Math.floor((p.x - tx * side) / 40), j = Math.floor((p.z - tz * side) / 40);
      p.water = grid[8 + j * 400 + i] === 13;
    }
  }
  return points;
}

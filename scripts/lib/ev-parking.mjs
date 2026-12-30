// Check parked vehicle centres against the same ALPK tiles as
// public/traffic-ext/parked-spots.js. Read only candidate tiles.
// The standard parking lot trailer is irrelevant here.
import { readFileSync } from 'node:fs';

const root = new URL('../../public/data/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('parked-tiles.json', root)));
const groups = Object.entries(index).map(([name, keys]) => ({
  name, keys: new Set(keys.split(',')), width: name === 'parking' ? 2000 : 6000,
  // Bus, trailer or heavy vehicle pads receive a larger buffer.
  clearance: ['parking', 'parking-kr', 'parking-std', 'share-veh'].includes(name) ? 3.5 : 8
}));

export function evParkingCheck() {
  const tiles = new Map();
  return function clearOfVehicles(x, z, radius) {
    for (const { name, keys, width, clearance } of groups) {
      const r = radius + clearance;
      for (let i = Math.floor((x - r) / width); i <= Math.floor((x + r) / width); i++) {
        for (let j = Math.floor((z - r) / width); j <= Math.floor((z + r) / width); j++) {
          const id = i + '_' + j;
          if (!keys.has(id)) continue;
          const path = name + '/p_' + id + '.bin';
          if (!tiles.has(path)) {
            const b = readFileSync(new URL(path, root));
            if (b.readUInt32LE(0) !== 0x4b504c41 || b.length < 8 + 6 * b.readUInt32LE(4))
              throw Error('Unknown parking tile: ' + path);
            tiles.set(path, b);
          }
          const tile = tiles.get(path), count = tile.readUInt32LE(4);
          const u = x - i * width, v = z - j * width, q = width / 40000;
          for (let o = 8; o < 8 + count * 6; o += 6) {
            const dx = tile.readUInt16LE(o) * q - u, dz = tile.readUInt16LE(o + 2) * q - v;
            if (dx * dx + dz * dz < r * r) return false;
          }
        }
      }
    }
    return true;
  };
}

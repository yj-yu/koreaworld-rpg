// The worker owns the large decode, vertex, skin and light arrays. Only the
// renderer makes THREE objects. Shared buffers cross the boundary just once.
import { aside, give } from '../lib/aside.js';
import { lampData } from './night-map.js';

function islandFile(buf) {
  const bytes = new Uint8Array(buf), cut = bytes.indexOf(10) + 1;
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(0, cut))), { n, i } = head;
  return { head, pos: new Int16Array(buf, cut, n * 4),
    normal: new Int8Array(buf, cut + n * 8, n * 4), color: new Uint8Array(buf, cut + n * 12, n * 4),
    index: new Uint16Array(buf, cut + n * 16, i) };
}

export function prepare({ head, pos: raw, normal, color, index, ways }) {
  const { n, parts } = head;
  const pos = new Float32Array(n * 3), bone = new Uint8Array(n * 4), weight = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[3 * i + k] = raw[4 * i + k] / 100;
    weight[4 * i] = 255;
  }
  parts.forEach(({ verts: [a, b] }, i) => { for (let v = a; v < b; v++) bone[4 * v] = i; });
  // On Magic Island, the top of each swing chain stays fixed to the canopy.
  const chairs = parts.find(p => p.name === 'chairs' && p.hang != null);
  if (chairs) {
    const tent = parts.findIndex(p => p.name === 'tent');
    for (let v = chairs.verts[0]; v < chairs.verts[1]; v++) {
      if (pos[3 * v + 1] > chairs.hang - .1) bone[4 * v] = tent;
    }
  }
  const lamps = lampData(color, index, n);
  const buffers = new Set([pos, bone, weight, normal, color, index, lamps.uv, lamps.glow].map(a => a.buffer));
  for (const w of Object.values(ways || {})) { buffers.add(w.rows.buffer); buffers.add(w.times.buffer); }
  return give({ head, pos, bone, weight, normal, color, index, ways, lamps }, [...buffers]);
}

export async function decode(buf, island) {
  return prepare(island ? islandFile(buf) : (await import('./everland/unpack.js')).unpack(buf));
}

export const readRide = (buf, island) => aside(import.meta.url, 'decode', [buf, island], [buf]);

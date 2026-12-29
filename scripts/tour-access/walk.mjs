// Offline walk checks for legacy stops outside the normal road screen.
// Use the actual collision query with static buildings and explicit landmark
// walls. Temporary props, moving obstacles and real-world trails are out of scope.
import { accessSync, readFileSync } from 'node:fs';
import { ChunkCollider } from '../../src/streamer.js';
import { CHUNK_SIZE } from '../../src/chunk-decode.js';
import { cellOf, xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';

const data = name => JSON.parse(readFileSync(new URL('../../public/data/' + name + '.json', import.meta.url)));
const landmarks = data('world-static').heroLandmarks;
const metadata = new Map(data('landmarks-meta').meta.map(m => [m.id, m]));

function footprint(pts) {
  const x = pts.filter((_, i) => !(i % 2)), z = pts.filter((_, i) => i % 2);
  return { pts, x0: Math.min(...x), z0: Math.min(...z), x1: Math.max(...x), z1: Math.max(...z) };
}

// Same rectangle and polygon conventions as buildLandmarkFootprints.
// Conservatively include raised walls too, even if a player might fit below.
function walls(x0, z0, x1, z1) {
  const result = [];
  for (const site of landmarks) {
    const [x, z] = xz(site.lon, site.lat);
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    const meta = metadata.get(site.id);
    for (const wall of meta?.coll ?? []) {
      const [a, b, c, d] = Array.isArray(wall) ? wall : [];
      const local = wall.pts ?? [[a, c], [b, c], [b, d], [a, d]];
      const angle = wall.ry ?? wall[5] ?? meta.ry ?? 0;
      const cs = Math.cos(angle), sn = Math.sin(angle);
      result.push(footprint(Float32Array.from(local.flatMap(([u, v]) =>
        [x + u * cs + v * sn, z - u * sn + v * cs]))));
    }
  }
  return result;
}

export function walkObstruction(points) {
  const collider = new ChunkCollider();
  const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
  const chunk = v => Math.floor(v / CHUNK_SIZE);
  const x0 = Math.min(...xs) - CHUNK_SIZE, x1 = Math.max(...xs) + CHUNK_SIZE;
  const z0 = Math.min(...zs) - CHUNK_SIZE, z1 = Math.max(...zs) + CHUNK_SIZE;
  // Include neighbouring cells because footprints can straddle a chunk edge.
  for (let i = chunk(x0); i <= chunk(x1); i++) for (let j = chunk(z0); j <= chunk(z1); j++) {
    // A sparse checkout without building packs must not prove the path clear.
    accessSync(new URL('../../public/korea/m_' + (i >> 5) + '_' + (j >> 5) + '.bin', import.meta.url));
    collider.setChunk(i + ',' + j, cellOf(i, j).b.map(footprint));
  }
  collider.addExtra(walls(x0, z0, x1, z1));
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [u, v] = points[i];
    // At most 0.5 m between samples. The extra 0.25 m above the 0.35 m
    // walking radius covers the space between two successive checks.
    const steps = Math.max(1, Math.ceil(Math.hypot(u - a, v - b) * 2));
    for (let n = 0; n <= steps; n++) {
      const x = a + (u - a) * n / steps, z = b + (v - b) * n / steps;
      if (groundAt(x, z).some(c => c === 10 || c === 13 || c === 255)) return { x, z, cause: 'terrain' };
      if (collider.hits({ x, z }, .6)) return { x, z, cause: 'wall' };
    }
  }
  return null;
}

// Places where a model or a tunnel floor was built to the ground: [x, z, radius] in metres.
// smooth-road-ground.mjs leaves the ground there. A car would jump at the portal, or the wall bank would stand free.
// 터널 입구와 한양도성 둘레의 땅은 고르지 않는다: 차가 튀거나 성벽 흙둑이 떠 보인다.
import fs from 'node:fs';
import path from 'node:path';
import { createTunnels } from '../../public/structs/tunnels.js';

export async function tunnelPortals(root) {
  const b = fs.readFileSync(path.join(root, 'public/data/road-structures.bin')), was = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) });
    const api = createTunnels({ assetUrl: f => f, st: { mode: 'fly' }, streamer: { collider: null, terrainHeightAt: () => 0, setHeightHook() {} } });
    await new Promise(done => setImmediate(done));
    if (!api.portals.length) throw Error('no tunnel portals');
    return api.portals;
  } finally { globalThis.fetch = was; }
}

export function cityWall(root) {
  const read = f => JSON.parse(fs.readFileSync(path.join(root, 'public', f), 'utf8'));
  const { origin: O } = read('chunks/manifest.json'), { heroLandmarks } = read('data/world-static.json'), { farShapes } = read('data/landmarks-meta.json'), out = [];
  for (const { id, lon, lat } of heroLandmarks) if (id.startsWith('hanyang-wall-')) {
    const X = (lon - O.lon) * O.kx, Z = (O.lat - lat) * O.kz;
    for (const [kind, x, , z, width] of farShapes[id]) if (kind === 'b') out.push([X + x, Z + z, width / 2 + 25]);
  }
  return out;
}

export const groundPins = async root => [...(await tunnelPortals(root)).map(p => [p.x, p.z, 25]), ...cityWall(root)];

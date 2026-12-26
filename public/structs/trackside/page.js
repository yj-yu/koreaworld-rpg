// Page side: the tracks and tunnel mouths around a chunk, loaded with it, so no tree is planted on a railway outside Seoul.
// The tiles are the ones the rail mesh reads anyway. One that fails leaves the trees as they were.
import { decodeBores } from '../rail-bores/codec.js';
import { TILE, CHUNK, trackCells } from './lines.js';
import { CLEAR, clearTrees } from './trees.js';
const { floor, hypot, min } = Math, EDGE = 40, INTO = 45;

// The first metres of each tube, which stand in front of the hill, as tracks of a tile of their own.
export function mouthTile(bores) {
  const t = [];
  for (const b of bores) for (const T of b.tracks) for (const [p, q] of b.kind === 2 ? [[T[0], T[1]]] : [[T[0], T[1]], [T.at(-1), T.at(-2)]]) {
    const l = hypot(q[0] - p[0], q[1] - p[1]) || 1, k = min(1, INTO / l);
    t.push([0, [p[0] * 10, p[1] * 10, 0, (q[0] - p[0]) * k * 10, (q[1] - p[1]) * k * 10, 0]]);
  }
  return { t };
}

export function createTrackside({ assetUrl, tileFiles }) {
  const good = r => { if (!r.ok) throw Error('Missing rail tile'); return r; };
  const have = tileFiles(1, async (_, signal) => { const { k } = await good(await fetch(assetUrl('data/railways.json'), { signal })).json(), out = new Set(); for (let i = 0; i < k.length; i += 2) out.add(k[i] + '_' + k[i + 1]); return out; });
  const mouths = tileFiles(1, async (_, signal) => trackCells(mouthTile(decodeBores(await good(await fetch(assetUrl('data/rail-tunnels.bin'), { signal })).arrayBuffer())), CLEAR));
  const files = tileFiles(6, async (k, signal) => trackCells(await good(await fetch(assetUrl(`korea/rw_${k}.json`), { signal })).json(), CLEAR));
  const names = (tx, tz, has) => {
    const out = new Set(), x = tx * CHUNK, z = tz * CHUNK;
    for (const a of [x - EDGE, x + CHUNK + EDGE]) for (const b of [z - EDGE, z + CHUNK + EDGE]) { const k = floor(a / TILE) + '_' + floor(b / TILE); if (has.has(k)) out.add(k); }
    return [...out];
  };
  return {
    async ready(tx, tz) { const has = await have('all'); if (has) await Promise.all([mouths('all'), ...names(tx, tz, has).map(k => files(k))]); },
    // built: the trees of chunk (tx, tz) as the worker sends them
    clear(built) {
      const { tx, tz } = built, has = have.peek('all'); if (!has) return;
      for (const cells of [mouths.peek('all'), ...names(tx, tz, has).map(k => files.peek(k))]) {
        const S = cells?.get(tx + ',' + tz); if (!S) continue;
        for (const k of ['trees0Mats', 'trees1Mats']) if (built[k]) built[k] = clearTrees(built[k], S);
      }
    },
  };
}

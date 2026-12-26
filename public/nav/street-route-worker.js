// Finds the way over the streets away from the frame. See street-graph.js.
import { streetGraph, findWay } from './street-graph.js';

const TILE = 16000;
let base = [];

const unpack = ({ flat, ends }) => { let i = 0; return Array.from(ends, e => { const r = flat.subarray(i, e); i = e; return r; }); };
// The country's streets come in the packs the world itself is built from: 32 x 32 squares of 500 m (src/region-pack.js, SKRR).
async function pack([X, Z, url]) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) return [];
    const dv = new DataView(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), roads = [];
    if (dv.getUint32(0, true) !== 0x52524b53) return [];
    for (let slot = 0; slot < 1024; slot++) {
      let o = dv.getUint32(4 + slot * 4, true);
      if (o === dv.getUint32(8 + slot * 4, true)) continue;
      const x = X * TILE + slot % 32 * 500 + 250, z = Z * TILE + (slot >> 5) * 500 + 250;
      for (let k = dv.getUint16(o, true), p = o + 2; k--;) {
        const n = dv.getUint16(p + 4, true), road = [dv.getUint8(p), 8];
        for (p += 6; road.length < 2 + n * 2; p += 4) road.push(x + dv.getInt16(p, true) * .1, z + dv.getInt16(p + 2, true) * .1);
        roads.push(road);
      }
    }
    return roads;
  } catch { return []; }
}

self.onmessage = async ({ data }) => {
  if (data.base) { base = data.base.map(s => ({ ...s, roads: unpack(s) })); return; }
  const { id, from, to, options, local, tiles } = data;
  let way = null;
  try {
    const regional = (await Promise.all(tiles.map(pack))).flat();
    way = findWay(streetGraph([...base, { roads: regional, reach: 25 }, { roads: unpack(local) }]), from, to, options);
  } catch (e) { console.warn('[route]', e.message); }
  self.postMessage({ id, way });
};

// Finds the way over the streets away from the frame. See street-graph.js.
import { streetGraph, findWay } from './street-graph.js';
import { decodeRounds } from '../structs/roundabouts/codec.js';
import { routeRounds } from './street-roundabouts.js';

const TILE = 16000;
let base = [];

const unpack = ({ flat, ends, flags }) => {
  let i = 0;
  return Array.from(ends, (e, k) => {
    const r = flat.subarray(i, e);
    if (flags?.[k]) r.flags = flags[k];
    i = e;
    return r;
  });
};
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
        const flags = dv.getUint8(p + 1);
        if (flags) road.flags = flags;
        for (p += 6; road.length < 2 + n * 2; p += 4) road.push(x + dv.getInt16(p, true) * .1, z + dv.getInt16(p + 2, true) * .1);
        roads.push(road);
      }
    }
    return roads;
  } catch { return []; }
}

async function circles(url) {
  if (url) try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (r.ok) return decodeRounds(await r.arrayBuffer());
  } catch { /* Keep the original routes if the optional survey is unavailable. */ }
  return [];
}

// At Sorae the built-in pack omits the path. Streamed footways can
// include the bridge but stop at the kerbs on both banks. Fill only
// gaps on these four straight sections for the walking graph.
// OSM 361724779, 226702950, 361724790, © OpenStreetMap contributors
// (ODbL, https://www.openstreetmap.org/copyright).
function sorae(roads) {
  const path = [[-21162.112,18681.828], [-21113.838,18801.021], [-21063.083,18933.928],
    [-21032.518,18998.790], [-21025.327,19010.373]];
  const paths = roads.filter(r => r[0] === 7);
  for (let i = 1; i < path.length; ++i) {
    const [x,z] = path[i-1], [u,v] = path[i];
    const length = Math.hypot(u-x,v-z), dx = (u-x)/length, dz = (v-z)/length;
    // The regional tile rounds each axis to decimetres. Keep measured
    // paths and the branch towards the sea, including reversed segments.
    const along = (a,b) => Math.abs((a-x)*dz-(b-z)*dx) < .5 ? (a-x)*dx+(b-z)*dz : NaN;
    const covered = [[length,length]];
    for (const r of paths) for (let k = 4; k < r.length; k += 2) {
      const a = along(r[k-2],r[k-1]), b = along(r[k],r[k+1]);
      const lo = Math.min(a,b), hi = Math.max(a,b);
      if (hi > 0 && lo < length) covered.push([lo,hi]);
    }
    let at = 0;
    for (const [a,b] of covered.sort((p,q) => p[0]-q[0])) {
      if (a-at > .5) roads.push([7,2.6,x+dx*at,z+dz*at,x+dx*a,z+dz*a]);
      at = Math.max(at,b);
    }
  }
}

self.onmessage = async ({ data }) => {
  if (data.base) { base = data.base.map(s => ({ ...s, roads: unpack(s) })); return; }
  const { id, from, to, options, local, tiles } = data;
  let way = null;
  try {
    const [packs, list] = await Promise.all([Promise.all(tiles.map(pack)), circles(data.rounds)]);
    const roads = unpack(local);
    if (options?.mode === 'walk' && [from,to].some(([x,z]) => Math.hypot(x+21088,z-18867) < 700)) sorae(roads);
    const sets = [...base, { roads: packs.flat(), reach: 25, regional: true },
      { roads, regional: true }];
    way = findWay(streetGraph(routeRounds(sets, list)), from, to, options);
  } catch (e) { console.warn('[route]', e.message); }
  self.postMessage({ id, way });
};

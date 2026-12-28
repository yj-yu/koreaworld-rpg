// What a finished tile needs before it can go to the graphics card. The builder does it beside the game (finish), and the page
// itself for tiles made elsewhere, in slices of a frame (src/shell-pool.js).
import { keepCrossings } from '../npc/crosswalk.js';
import { regroup, split } from './clusters.js';
import { facadeGrid } from './facade-grid.js';

// Large packs are cut into runs of neighbouring triangles, so a tile you stand in does not also draw what is behind you.
// A run ends at RUN triangles, or earlier when it would stretch past SPAN metres. The drawing order never changes.
export const RUN = 512, FEW = 96, SPAN = 60;

// Terrain comes in long rows. Its heights never overlap, so the same
// triangles can be grouped into squares on either side of the worker.
export function* runs(pos, idx, flat, sliced) {
  if (flat) idx = yield* regroup(pos, idx, sliced);
  return [idx, (yield* split(pos, idx, null, sliced, RUN, FEW, SPAN)).data];
}

// Normals go to the card in 8 bytes instead of 12, 16 bits an axis.
// Handled between two pauses. With 4096 one slice in a few hundred took about 2 ms, probably before the browser had compiled the loop.
export const STEP = 1024;
export function* packNormals(norm, sliced) {
  const n = norm.length / 3, out = new Int16Array(n * 4), step = sliced ? STEP : Math.max(1, n);
  for (let k = 0; k < n; k += step) {
    packRange(out, norm, k, Math.min(n, k + step));
    if (k + step < n) yield;
  }
  return new Uint32Array(out.buffer);
}
function packRange(out, src, k, end) {
  for (let i = k * 3, j = k * 4; k < end; k++, i += 3, j += 4) {
    out[j] = Math.max(-1, Math.min(1, src[i])) * 32767; out[j + 1] = Math.max(-1, Math.min(1, src[i + 1])) * 32767; out[j + 2] = Math.max(-1, Math.min(1, src[i + 2])) * 32767;
  }
}

// Called by src/chunk-worker.js for the page's shared buffers: res is the message it is about to send.
export function finish(res, transfers) {
  const packs = [res.wall, res.det, res.glass, res.shop, res.road];
  for (const p of packs) if (p?.norm) {
    transfers.push((p.packed = packNormals(p.norm).next().value).buffer);
    if (p.idx.length > RUN * 6) transfers.push((p.cut = split(p.pos, p.idx, null, false, RUN, FEW, SPAN).next().value.data).buffer);
  }
  // Read the painted triangles in the builder while their colours are
  // still here. The page retains its sliced path for external road tiles.
  const road = res.road;
  if (road && !road.bars) {
    const read = keepCrossings(road);
    while (!read.next().done) {}
    if (road.mid?.byteLength) transfers.push(road.mid.buffer);
  }
  if (res.lod === 'near' && (res.facadeGrid = facadeGrid(packs.slice(0, 4)).next().value)) transfers.push(res.facadeGrid.cells.buffer);
}

// What a finished tile needs before it can go to the graphics card. The builder does it beside the game (finish), and the page
// itself for tiles made elsewhere, in slices of a frame (src/shell-pool.js).
import { keepCrossings } from '../npc/crosswalk.js';
import { groundRuns, regroup, split } from './clusters.js';
import { facadeGrid } from './facade-grid.js';

// Large packs are cut into runs of neighbouring triangles, so a tile you stand in does not also draw what is behind you.
// A run ends at RUN triangles, or earlier when it would stretch past SPAN metres. The drawing order never changes.
export const RUN = 512, FEW = 96, SPAN = 60;

// Terrain comes in long rows. Its heights never overlap, so the same
// triangles can be grouped into squares on either side of the worker.
export function* runs(pos, idx, flat, sliced) {
  // The helper and sliced fallback choose identical cells, even for
  // surveys dense enough for the 64 by 64 ground grid.
  if (flat && idx.length >= 64 * 64 * 32 * 3) return yield* groundRuns(pos, idx, sliced);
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

// 경계를 넘는 램프의 바깥 차로까지 두 칸을 온전히 조회한다. 예열과 주행에 같은 범위를 쓴다.
export const RCELL = 20, ROAD_REACH = 2 * RCELL, rcKey = (x, z) => x * 131072 + z;

// Use actual footprints, including those that cross a chunk boundary.
export function* chunkBounds(list, sliced) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1);
    z0 = Math.min(z0, b.z0); z1 = Math.max(z1, b.z1);
    if (sliced && (i & 127) === 127) yield;
  }
  return { n: list.length, f: list[0], l: list[list.length - 1], x0, z0, x1, z1 };
}

// Index the remote cells before publishing a tile. The page uses the same
// generator in slices if a builder sent raw geometry, or for external roads.
export function* roadCells(tx,tz,roads,sliced,size) {
  const x0 = tx*size-ROAD_REACH, z0 = tz*size-ROAD_REACH;
  const x1 = x0+size+2*ROAD_REACH, z1 = z0+size+2*ROAD_REACH;
  let cells=null, work=0;
  // Ground carriageways also cross ownership boundaries. An A2 link
  // on Gangbyeonbuk-ro starts 96 m outside its source chunk.
  for (const r of roads) if (r.c<=4) {
    const pad = r.w*.5+3;
    for (let j=1; j<r.pts.length; j++) {
      if (sliced && ++work===64) { work=0; yield; }
      const a=r.pts[j-1], b=r.pts[j];
      const l=Math.min(a[0],b[0])-pad, h=Math.max(a[0],b[0])+pad, t=Math.min(a[1],b[1])-pad, u=Math.max(a[1],b[1])+pad;
      if (l>=x0 && h<x1 && t>=z0 && u<z1) continue;
      for (let x=Math.floor(l/RCELL); x<=Math.floor(h/RCELL); x++) for (let z=Math.floor(t/RCELL); z<=Math.floor(u/RCELL); z++) {
        if (sliced && ++work===64) { work=0; yield; }
        if (x*RCELL>=x0 && x*RCELL<x1 && z*RCELL>=z0 && z*RCELL<z1) continue;
        (cells ??= new Set()).add(rcKey(x,z));
      }
    }
  }
  return cells;
}

// Called by src/chunk-worker.js for the page's shared buffers: res is the message it is about to send.
export function finish(res, transfers, size) {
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
  if (res.lod !== 'near') return;
  if ((res.facadeGrid = facadeGrid(packs.slice(0, 4)).next().value)) transfers.push(res.facadeGrid.cells.buffer);
  // null means no remote cells. Only a missing index needs work on the page.
  if (size && res.roadSegs?.length) res.roadCells = roadCells(res.tx, res.tz, res.roadSegs, false, size).next().value;
  if (res.coll?.length >= 48) res.bounds = chunkBounds(res.coll, false).next().value;
}

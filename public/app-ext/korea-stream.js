// 대한민국 전국 실시간 스트리밍 엔진 (1-Tier 2km HDEO, 2-Tier 10m HDEM, 3-Tier SKRB 브이월드+위성+상가 + OpenFreeMap 도로 -> 500m SEOU)
// Out of the game bundle (bundle room, 2026-12-22): src/lazy-entry.js loads this file by URL on the first trip outside Seoul and calls
// make(deps); node tests and scripts import src/korea-stream.js, which calls the same make with the same modules.
// Dist is the districts module namespace: SEOUL_HERO_LANDMARKS is a live binding filled after load, so it is read through it.
// [BLDG-A] V90 mountain sites (public/props/mountain-sites-drop.js, scripts/bake-mountain-sites.mjs: OSM points, 0.6 KB): pavilion boxes left out
//   (public/props/mountain-sites.js draws the pavilions), tall boxes by summit transmitter masts made low equipment houses
//   (MOUNTAIN_DROP, MOUNTAIN_LOWER come in the deps: app-ext modules import nothing from the bundle)
import { catalogueLayers, packTerraces } from './catalogue-layers.js';
import { easeRoadGrades } from './road-grades.js';
import earcut from './earcut.js';
import { hillHome, hillTile, hillView } from '../structs/hill-paint.js';
import { groundOf, coverGround, dressTile, lotOf, schoolRaster, packedSchoolRaster, copySchoolGround } from './campus-ground.js';
import { beachGround, MARGIN as BEACH_M } from './beach-ground.js';
import { BEACHES as SHORE_BEACHES, OVER_SEA, overSea, coastPines, jangsa } from './shore-edits.js';
import { tablesFor, indexRows, freshIn, fitBases } from '../traffic-ext/base-rows.js';
import { createDeckSurvey } from '../structs/deck-survey/page.js';
import { createPlazaGround } from './plaza-ground.js';
import { createTrackside } from '../structs/trackside/page.js';
import { createRounds } from '../structs/roundabouts/index.js';
import { createWalkSurvey } from '../structs/footways/page.js';
import { openShops, deferShopPacking, appendShopSigns } from './region-shops.js';
import { decodeTunnels, tunnelIndex, cutBores, gradeMouths } from '../structs/korea-tunnels.js';
import { tileWays, uncoveredWays } from '../structs/regional-lanes.js';
// Sapgyo Sea Park, Dangjin. The surveyed deck replaces the two bridge
// lines and central loop at water level. Require every point on the deck
// so the inland bridge, ordinary paths and neighbouring piers remain.
export function underSapgyoDeck(pts) {
  if (pts.length < 4) return false;
  for (let i=0;i<pts.length;i+=2) {
    const x=pts[i]+13643.29, z=pts[i+1]-74715.92;
    if (x*x+z*z <= 7*7) continue;
    if (z>0 && z<59 && Math.abs(x+.2776*z)<1.6) continue;
    if (z<0 && z>-68 && Math.abs(x+.814*z)<1.6) continue;
    if ((x-49.2)**2+(z+64.3)**2<=11**2) continue;
    return false;
  }
  return true;
}

// A single terrain request can share its mountain with several neighbouring
// tiles. Own these masks here, not in an imported module that lives forever.
export function mountainGrids() {
  const active = new Map();
  let due = 0;
  function forget(key, entry) {
    if (active.get(key) === entry) active.delete(key);
    entry.stop.abort();
  }
  async function read(key, bounds, load, signal) {
    if (signal?.aborted) return null;
    let entry = active.get(key);
    if (!entry) {
      const stop = new AbortController();
      entry = { bounds, stop, users: 0, ready: false };
      active.set(key, entry);
      entry.result = load(stop.signal).catch(() => null).then(data => {
        if (!data || stop.signal.aborted) {
          forget(key, entry);
          return null;
        }
        entry.ready = true;
        return data;
      });
    }
    entry.left = null;
    entry.users++;
    const leave = () => {
      if (--entry.users === 0 && !entry.ready) forget(key, entry);
    };
    signal?.addEventListener('abort', leave, { once: true });
    const data = await entry.result;
    if (signal?.aborted) return null;
    signal?.removeEventListener('abort', leave);
    leave();
    return data;
  }

  function sweep(pos, loaded, now) {
    if (!active.size || now < due) return;
    due = now + 3000;
    for (const [key, entry] of active) {
      // Keep a margin around the 1 km terrain tiles, and protect pinned destinations.
      const [a, b, c, d] = entry.bounds;
      const near = (x, z) => x >= a - 4 && x <= c + 5 && z >= b - 4 && z <= d + 5;
      if (near(pos.x / 1000, pos.z / 1000)) { entry.left = null; continue; }
      if (entry.left == null) { entry.left = now; continue; }
      if (now - entry.left < 10000) continue;
      let pinned = false;
      for (const chunk of loaded.values()) {
        if (near(chunk.tx / 2 + .25, chunk.tz / 2 + .25)) { pinned = true; break; }
      }
      if (pinned) entry.left = null;
      else forget(key, entry);
    }
  }
  return { read, sweep };
}

// The skyline samples up to 17 km from the camera. Leave 24 km on each
// side, including whole tiles across the boundary. Only a long move can
// separate the old and new views enough to justify dropping warm sources.
export function regionalSourceSweep(project, dem, vectors, macros, empty) {
  let x, z, due = Infinity, follow = false, remote;
  return (pos, loaded, now) => {
    if (x === undefined) { x = pos.x; z = pos.z; return; }
    if (Math.abs(pos.x - x) > 48000 || Math.abs(pos.z - z) > 48000) {
      x = pos.x; z = pos.z;
      due = now + 3000;
      follow = true;
      remote = null;
      return;
    }
    if (now < due) return;
    // A pinned arrival may outlast both sweeps. Keep one key per distant
    // cluster, never the chunk or its buffers. Recheck only those keys
    // until one leaves, then rebuild protection from the current view.
    if (remote) {
      if (remote.every(key => loaded.has(key))) {
        due = now + 3000;
        return;
      }
      remote = null;
      follow = true;
    }
    // An old download can finish after a teleport. Sweep once more after
    // the request timeout, without installing a timer or visiting every frame.
    due = follow ? now + 20000 : Infinity;
    follow = false;
    const centers = [[pos.x, pos.z]];
    // A remote view can be pinned while its destination loads. Protect
    // every still-loaded cluster, even if it is not the current camera.
    for (const [key, chunk] of loaded) {
      const cx = chunk.tx * 500 + 250, cz = chunk.tz * 500 + 250;
      if (centers.some(([a,b]) => Math.abs(cx - a) < 4000 && Math.abs(cz - b) < 4000)) continue;
      centers.push([cx, cz]);
      if (due === Infinity && (Math.abs(cx - pos.x) > 24000 || Math.abs(cz - pos.z) > 24000))
        (remote ??= []).push(key);
    }
    if (remote) due = now + 3000;
    const bounds = centers.map(([a,b]) => [
      a - 24000, b - 24000, a + 24000, b + 24000
    ]);
    const maps = bounds.map(([l,t,r,b]) => [...project(l,t), ...project(r,b)]);
    const outside = (boxes, i, j, scale) => !boxes.some(([l,t,r,b]) =>
      (i + 1) * scale >= l && i * scale <= r && (j + 1) * scale >= t && j * scale <= b);
    for (const [key, value] of dem) if (value) {
      const [zoom, i, j] = key.split('/').map(Number);
      if (outside(maps, i, j, 2 ** (14 - zoom))) dem.delete(key);
    }
    vectors.prune?.((key, tile) => tile !== empty && outside(maps, ...key.split('_').map(Number), 1));
    for (const files of macros) files.prune?.(key => outside(bounds, ...key.split('_').map(Number), files.span || 16000));
  };
}

// Clip a road centreline to the interior of a building in world metres.
// On a measured footprint only the central disk counts, as before. A
// short crossing between two samples must not depend on where a road
// was split. A tangent or a shared wall is not an interior crossing.
export function crossesFootprint(b, ax, az, bx, bz, coreOnly, contains) {
  const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz;
  if (!len2) return false;
  let lo = 0, hi = 1;
  if (coreOnly) {
    const x = b.cx - ax, z = b.cz - az;
    const center = (x * dx + z * dz) / len2;
    const left = Math.min(36, b.a * .2) - (x * dz - z * dx) ** 2 / len2;
    if (left <= 0) return false;
    const radius = Math.sqrt(left / len2);
    lo = Math.max(lo, center - radius);
    hi = Math.min(hi, center + radius);
    if (hi <= lo) return false;
  }
  const p = b.pts;
  const tolerance = Math.sqrt(len2) * 1e-7;
  let walls, cuts;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const x = p[j] - ax, z = p[j + 1] - az;
    const u = p[i] - ax, v = p[i + 1] - az;
    let a = dx * z - dz * x, c = dx * v - dz * u;
    if (Math.abs(a) <= tolerance) a = 0;
    if (Math.abs(c) <= tolerance) c = 0;
    if (a * c > 0) continue;
    if (a === c) {
      const t = (x * dx + z * dz) / len2, s = (u * dx + v * dz) / len2;
      if (t > lo && t < hi) (cuts ??= [lo, hi]).push(t);
      if (s > lo && s < hi) (cuts ??= [lo, hi]).push(s);
      (walls ??= []).push(Math.min(t, s), Math.max(t, s));
    } else {
      const t = (x * v - z * u) / (c - a);
      if (t <= lo + 1e-10 || t >= hi - 1e-10) continue;
      // A crossing strictly inside an edge has interior on one side.
      // At a vertex both adjoining edges may instead turn away.
      if (a && c) return true;
      (cuts ??= [lo, hi]).push(t);
    }
  }
  if (!cuts && !walls) {
    const t = (lo + hi) / 2;
    return contains(ax + dx * t, az + dz * t, p);
  }
  cuts ??= [lo, hi];
  cuts.sort((a, b) => a - b);
  intervals: for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] - cuts[i - 1] < 1e-10) continue;
    const t = (cuts[i - 1] + cuts[i]) / 2;
    if (walls) for (let k = 0; k < walls.length; k += 2) {
      if (t >= walls[k] && t <= walls[k + 1]) continue intervals;
    }
    if (contains(ax + dx * t, az + dz * t, p)) return true;
  }
  return false;
}

// Compare the actual rings. Adjacent homes can share the same rounded
// centre, and the centre of an L-shaped wing may be in the yard next door.
// The signed width of the intersection varies linearly between consecutive
// vertices and edge crossings. Integrating at each strip midpoint therefore
// works for concave outlines as well as simple rectangular sheds.
export function footprintOverlap(p,q,lo,hi,limit=Infinity) {
  const cuts=[lo,hi];
  function edges(r) {
    const list=[];
    for (let i=0,j=r.length-2; i<r.length; j=i,i+=2) {
      const a=r[j+1], b=r[i+1];
      if (a>lo && a<hi) cuts.push(a);
      if (a===b || Math.max(a,b)<=lo || Math.min(a,b)>=hi) continue;
      list.push([r[j],a,(r[i]-r[j])/(b-a),Math.min(a,b),Math.max(a,b)]);
    }
    return list;
  }
  const A=edges(p), B=edges(q);
  for (const a of A) for (const b of B) {
    const bottom=Math.max(lo,a[3],b[3]), top=Math.min(hi,a[4],b[4]);
    if (top<=bottom || a[2]===b[2]) continue;
    const z=bottom+(b[0]-a[0]+(bottom-b[1])*b[2]-(bottom-a[1])*a[2])/(a[2]-b[2]);
    if (z>bottom && z<top) cuts.push(z);
  }
  const asc=(a,b)=>a-b;
  cuts.sort(asc);
  const left=[], right=[];
  function spans(edges,z,out) {
    out.length=0;
    for (const e of edges) if (z>=e[3] && z<e[4]) out.push(e[0]+(z-e[1])*e[2]);
    out.sort(asc);
  }
  let area=0;
  for (let i=1;i<cuts.length;i++) {
    const h=cuts[i]-cuts[i-1];
    if (h<=1e-8) continue;
    const z=cuts[i-1]+h*.5;
    spans(A,z,left);
    spans(B,z,right);
    for (let l=0,r=0;l+1<left.length && r+1<right.length;) {
      const width=Math.min(left[l+1],right[r+1])-Math.max(left[l],right[r]);
      if (width>0) area+=width*h;
      if (area>limit) return area;
      if (left[l+1]<right[r+1]) l+=2;
      else r+=2;
    }
  }
  return area;
}

// A temporary grid per requested chunk, populated only if the vector map
// offers an infill candidate. Never discard a national record in favour of a
// vector roof. Index accepted infill too, including repeats in tile buffers.
function footprintArea(p) {
  let area=0;
  for (let i=0,j=p.length-2;i<p.length;j=i,i+=2) area+=p[i]*p[j+1]-p[i+1]*p[j];
  return Math.abs(area)*.5;
}

export function parcelIndex(existing,contains) {
  const bins=new Map(), cell=v=>Math.floor(v/32), key=(x,z)=>x*65536+z;
  let pass=0;
  function add(b) {
    const item={b,seen:0};
    for (let x=cell(b.x0);x<=cell(b.x1);x++) for (let z=cell(b.z0);z<=cell(b.z1);z++) {
      const id=key(x,z);
      if (!bins.has(id)) bins.set(id,[]);
      bins.get(id).push(item);
    }
  }
  for (const b of existing) add(b);
  function occupied(candidate) {
    const {x0,z0,x1,z1,pts,cx,cz}=candidate;
    // Most duplicates contain the same interior point. Search the centre
    // bin first so that a neighbouring building cannot trigger a full area
    // calculation before the actual match. Check both concave rings.
    const centre=bins.get(key(cell(cx),cell(cz)));
    if (centre && contains && contains(cx,cz,pts)) for (const {b} of centre)
      if (cx>b.x0 && cx<b.x1 && cz>b.z0 && cz<b.z1 && contains(cx,cz,b.pts)) return true;
    pass++;
    for (let x=cell(x0);x<=cell(x1);x++) for (let z=cell(z0);z<=cell(z1);z++) {
      const bin=bins.get(key(x,z));
      if (!bin) continue;
      for (const item of bin) {
        if (item.seen===pass) continue;
        item.seen=pass;
        const b=item.b;
        const dx=Math.min(b.x1,x1)-Math.max(b.x0,x0);
        const lo=Math.max(b.z0,z0), hi=Math.min(b.z1,z1);
        // Ignore incidental slivers at shared walls from 0.1 m quantisation.
        if (dx<=.1 || hi-lo<=.1) continue;
        // Small offsets between the two maps should not erase a separate
        // neighbour. Require at least 15% of the smaller floor plate.
        const tolerance=.15*Math.min(candidate.a ?? footprintArea(pts),item.area ??= footprintArea(b.pts));
        if (dx*(hi-lo)<=tolerance) continue;
        if (footprintOverlap(pts,b.pts,lo,hi,tolerance)>tolerance) return true;
      }
    }
    return false;
  }
  return {add,occupied};
}

// One file per group of landmarks. The baker and the terrain streamer
// share the centres and radii so neighbouring tiles include the same rim.
// Path, name, centre x and z, radius in metres, filter roof mounds.
export const YEONGJU_DEM = [
  ['data/yeongju-buseoksa.bin', '부석사', 150800, 63020, 540],
  ['data/yeongju-sosu.bin', '소수서원 선비촌', 141480, 71030, 600],
  ['data/yeongju-station.bin', '영주역', 145420, 83810, 540, true],
  ['data/yeongju-museom.bin', '무섬마을', 144990, 92600, 540, true],
];

export const SLOPE_DEM = [
  ['data/slopes-hyoseok.bin', '평창 이효석문학관', 122840, -5190, 500],
  ['data/slopes-hangpaduri.bin', '항파두리', -50320, 456420, 480],
  ['data/slopes-bangju.bin', '서귀포 방주교회', -52110, 472810, 460],
  ['data/slopes-altteureu.bin', '제주 알뜨르비행장 격납고', -61690, 483290, 480],
  ['data/slopes-dongmun.bin', '동문시장', -39690, 449790, 510],
];
const SITE_DEM = YEONGJU_DEM.concat(SLOPE_DEM);

export default function make(__lib) {
const { MOUNTAIN_DROP, MOUNTAIN_LOWER, DataTexture, CHUNK_SIZE, TERRAIN_TILE_SIZE, chunkOrigin, chunkCoord, rnd, COVER_COL, encodeChunk, decodeChunk, encodeTerrainTile, decodeTerrainOverview, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE, REGIONAL_ROUTED, BFLAG_GLASS, packRoofFlags, nearestRoofPaletteIndex, regionPack, crossedRoof, tileFiles, waitForMap, firstFile, firstAtlas, crossingIndex, crossingSlot, nearDMZ, pip, segProj, sampleTri, heightAt, coverAt, getCachedT, lruG, lruCap, buildOvMesh, ovSeg, mkCv, KOREA_WORLD_BOUNDS, Dist, decodeDemPatches, patchHeight } = __lib;
const { detectSeoulDistrictStrict, heroLandmarkExclusion, overlapsHeroLandmark } = Dist;
// The page may have asked for a file of the first tiles already (src/streamer.js firstRegion).
const first = async u => { const b = await firstFile?.(u); return b ? new Response(b) : null; };
const KOREA_ATLAS_URL = 'data/korea-atlas.json';
const KOREA_OVERVIEW_URL = 'data/korea-overview.bin';
const BUMP_FLAT = [25, 45], BUMP_OFF = [[0, 0], [1e3, 0], [-1e3, 0], [0, 1e3], [0, -1e3], [700, 700], [-700, 700], [700, -700], [-700, -700]];
const BUMP_R = 4, BUMP_S = 1, BUMP_H = 10, BUMP_REL = [20, 35], BUMP_M = (2 * BUMP_R + BUMP_S + BUMP_H + 2) * 20, BUMP_MAX = 40, BUMP_COV = new Set([0, 4, 6, 12, 13, 14]);
// What the buildings can explain of a bump: their mean height over MASS_R cells each way (90 m) times MASS_K, less MASS_LOW m
const MASS_R = 4, MASS_K = 1.5, MASS_LOW = 3;
/** Cut (m) allowed at each cell of an n x n grid of 10 m cells by the buildings around it. Every building within MASS_R + 1 cells of the grid counts */
const massCut = (blds, n, cell, x0, z0) => {
  const p = MASS_R + 1, N = n + 2 * p, V = new Float32Array(N * N), T = new Float32Array(N * N);
  for (const b of blds) {
    const P = b.pts; let a = 0; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1];
    const f = (v, o) => Mr((v - o) / cell) + p, i0 = f(b.x0, x0), i1 = f(b.x1, x0), j0 = f(b.z0, z0), j1 = f(b.z1, z0), v = Ma(a) / 2 * b.h / (cell * cell * (i1 - i0 + 1) * (j1 - j0 + 1));
    for (let j = Mx(0, j0); j <= Mn(N - 1, j1); j++) for (let i = Mx(0, i0); i <= Mn(N - 1, i1); i++) V[j * N + i] += v;
  }
  const w = 2 * MASS_R + 1, out = new Float32Array(n * n);
  for (let j = 0; j < N; j++) for (let i = p, s = -1; i < n + p; i++) { if (s < 0) { s = 0; for (let k = -MASS_R; k <= MASS_R; k++) s += V[j * N + i + k]; } else s += V[j * N + i + MASS_R] - V[j * N + i - MASS_R - 1]; T[j * N + i] = Mx(0, s) / w; }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let k = -MASS_R; k <= MASS_R; k++) s += T[(j + p + k) * N + i + p]; out[j * n + i] = Mx(0, s / w * MASS_K - MASS_LOW); }
  return out;
};
// ON_HILL: towers that stand on a real hill (Duryusan, woods 119 m); their ground is never cut as a mound of the tower
const TOWER_H = 60, TOWER_R = 120, ON_HILL = new Set(['daegu-83-tower', 'busan-tower']);
const DEM_RETRY_MS = 10e3, DEM_RETRY_MAX = 120e3, DEM_PATCHES_URL = 'data/dem-patches.bin', DEM_TIMEOUT_MS = 15e3;
// [BLDG-D 87] 서울 밖 간판에 '서울' 든 상호 없음(gpu-a shots-1214-u 군산 gs4 '서울약국', 1214-y 목포 ms2,ms4 '서울카페': 서울 상가처럼 읽힘).
//   도시마다가 아닌 전국 규칙: 지방 청크 간판을 그리는 곳(src/streamer.js signC)이 krSigns로 거름. buildChunk().signs(자료 기록 수 그대로, 자리 근거로 쓰는 층들)는 그대로
const NO_SEOUL_SIGN = /서울/;
// [BLDG-D 91] Jeju city base buildings (lead request; estimated, generic). Baked roof colours and the glass flag are hash picks at bake time
// (scripts/patch-korea-buildings-overture.mjs pickRoofAndGlass), not data, so on Jeju they are re-picked by the same kind of hash:
//   low houses (k 2, h <= JEJU_LOW_H) inside JEJU_BOX [lat0, lon0, lat1, lon1] take a roof from JEJU_ROOF (ROOF_PALETTE: 11 blue, 6 terracotta,
//   2 pale coating, 9 slate blue, 15 dark brown), and the old-town circle JEJU_OLD [lat, lon, r m] is a NO_GLASS circle (no glass curtain-wall flag).
//   Heights stay: OSM building:levels (2026-12-13) agree with the chunk heights within 4 m for 166 of 177 old-town buildings that have them.
const JEJU_BOX = [33.10, 126.10, 33.60, 127.00], JEJU_OLD = [33.5130, 126.5270, 900], JEJU_LOW_H = 9, JEJU_ROOF = [11, 6, 2, 9, 11, 6, 15, 2];
const krSigns = a => (a || []).filter(s => !NO_SEOUL_SIGN.test(s?.[4] || ''));
// [BLDG-D 92] One global rule (gpu-a shots-1215-k: 서울카페 at Yeosu ys2, 서울약국 at Daegu sm1/sm4 still drawn after 87): every runtime reader of
//   regional sign names goes through streamer.korea, and src/streamer.js serves krPublic(krMod) there, so buildChunk().signs reaching any layer
//   (town-fronts real shop names, civic-sites, church-lights, and any later one) is krSigns-filtered. The raw module keeps its sign records for the
//   data tests (tests/korea-stream.mjs pins the count). tests/regional-no-seoul-anywhere.mjs scans the readers and the sign word lists.
// [BLDG-D 92] NO_GLASS [id, lat, lon, r m]: no glass curtain-wall flag inside (gpu-a shots-1215-k Daegu Seomun: the market hall at 83 m read as a glass
//   office tower over the stalls). The flag is a bake-time hash pick (scripts/patch-korea-buildings-overture.mjs pickRoofAndGlass), not data.
const PRECINCT_A = 1700, PRECINCT_H = 60, THATCH_A = 260;
// Donggung and Wolji: the two smaller pavilions on the bank are drawn by public/props/gyeongju-sites.js, not as plain blocks.
const WOLJI_DROP = [[198429.5, 192206], [198358.7, 192098.9]];
// Interior points at the Oido lighthouse, annex and exhibition ship,
// four Wolmi stations and the Sihwa tower and culture centre. Test after
// combining both maps. The ship straddles a 5 m deduplication boundary.
const COAST_DROP = [
  jangsa.hull,
  // Both tiles of the keeper's house at Udo have this point inside.
  [-1078, 451999],
  [-25635.55, 24505.98], [-25630.69, 24512.82], [-25592.52, 25075.58],
  // Replace just the octagonal statue outline and the stacked hulls.
  [145633.15, -62130.89], [-54599, 309392],
  [-31892, 10105], [-32884.1, 10022.3], [-32809.33, 10019.38], [-33423.6, 9890.2], [-33578.2, 10665.4],
  // Seuldo lighthouse.
  [216447.74, 231701.65],
  // Oryukdo light station. A pair of adjoining proxy footprints.
  [189600.95, 274634.19], [189606.71, 274621.19],
  [-32539.5, 28128.72], [-32528.87, 28179.8], [-32535.86, 28146.79],
  // The Deokjin island. The centroid of the bent wing is in its court.
  [12820.74, 190538.08], [12834.41, 190555.48],
];
const NO_GLASS = [['daegu-seomun', 35.86943, 128.57991, 230], ['jeju-old', ...JEJU_OLD]];
const krPublic = k => k && new Proxy(k, { get: (t, p) => p === 'buildChunk' ? (...a) => Promise.resolve(t.buildChunk(...a)).then(r => (r && Array.isArray(r.signs) ? { ...r, signs: krSigns(r.signs) } : r)) : t[p] });

const { min: Mn, max: Mx, floor: Mf, ceil: Mc, round: Mr, abs: Ma, hypot: Mh, PI, atan, exp, log, tan, cos, sin } = Math;
const TD = new TextDecoder();
// A national building just outside the city can already be present in
// the Seoul cell. Preserve the local record, including its height source
// and roof flags. Match the quantised ring in either winding and with
// any starting corner. A taller building or different ring stays.
function missingBuildings(tx, tz, local, extra) {
  if (!local.length || !extra.length) return extra;
  const [x,z]=chunkOrigin(tx,tz);
  // Match the same signed 16-bit coordinates the encoder writes. Global
  // rounding differs at half units, notably in west Seoul.
  const point=(p,i)=>chunkCoord(p[i],x)*65536+chunkCoord(p[i+1],z)|0;
  // Border cells usually have few local records. Keep one compact list,
  // including all the buildings sharing a corner.
  const first=new Int32Array(local.length);
  for (let i=0;i<local.length;i++) first[i]=point(local[i].pts,0);
  return extra.filter(b=>{
    const p=b.pts,n=p.length;
    for (let i=0;i<n;i+=2) {
      const key=point(p,i);
      for (let k=first.indexOf(key);k>=0;k=first.indexOf(key,k+1)) {
        const a=local[k];
        if (a.pts.length!==n || Mr(a.h*10)!==Mr(b.h*10)) continue;
        for (let dir=1;dir>=-1;dir-=2) {
          let j=2;
          for (;j<n;j+=2) {
            if (point(a.pts,j)!==point(p,(i+dir*j+n)%n)) break;
          }
          if (j===n) return false;
        }
      }
    }
    return true;
  });
}

const yieldT = () => new Promise(r => setTimeout(r, 0));
// One 8 ms budget shared by every terrain tile and chunk build: a macro tile arriving resolves dozens of waiting builds in the same task,
// and a budget per build let them add up (95 ms on a fast laptop). The first break of a slice sets the deadline and a timer that clears
// it; timers run in order, so the clear comes before any build that yielded after it.
let kDl = 0;
const kBrk = async () => {
  const now = performance.now();
  if (!kDl) { kDl = now + 8; setTimeout(() => { kDl = 0; }, 0); } else if (now > kDl) await yieldT();
};
const l2x = (lo, z) => (lo + 180) / 360 * (1 << z), l2y = (la, z) => { const r = la * PI / 180; return (1 - log(tan(r) + 1 / cos(r)) / PI) / 2 * (1 << z); };
const t2lo = (x, z) => x / (1 << z) * 360 - 180, t2la = (y, z) => { const n = PI - 2 * PI * y / (1 << z); return 180 / PI * atan(.5 * (exp(n) - exp(-n))); };
const rArea = r => { let s = 0; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) s += r[j] * r[i + 1] - r[i] * r[j + 1]; return s; };
const lruS = (m, k, v, c) => (m.delete(k), m.set(k, v), lruCap(m, c), v);
const ovl = (a, x0, z0, x1, z1, p = 0) => a.x1 >= x0 - p && a.x0 <= x1 + p && a.z1 >= z0 - p && a.z0 <= z1 + p;
const LAKE_CLS = new Set(['lake', 'pond', 'reservoir', 'basin']);
// Cells (x0 + i cell, z0 + j cell) of an n x n grid inside flat polygon P, the same cells as testing each with pointInPoly: per row the
// edge crossings xc are the same floats pointInPoly compares against (x < xc), so the count of crossings past x, from the sorted row, has
// the same parity. One pass over the outline per row instead of per cell (a big map land-use polygon took 107 ms on a fast laptop).
// Rings (with inclusive boxes x0..z1 and flat pts) on one grid row z: hit(x) answers arr.some(o => inBox(o, x, z) && pointInPoly(x, z, o.pts))
// for x rising along the row, from each ring's sorted crossings (same floats and parity as above)
function ringRow(arr, z) {
  const R = [];
  for (const o of arr) {
    if (!(z >= o.z0 && z <= o.z1)) continue;
    const P = o.pts, xs = [];
    for (let i = 0, k = P.length - 2; i < P.length; k = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[k], zj = P[k + 1]; if ((zi > z) !== (zj > z)) xs.push((xj - xi) * (z - zi) / (zj - zi) + xi); }
    if (xs.length) R.push({ o, xs: xs.sort((u, v) => u - v), p: 0 });
  }
  return x => { let hit = false; for (const r of R) { const xs = r.xs; while (r.p < xs.length && xs[r.p] <= x) r.p++; if (!hit && (xs.length - r.p) & 1 && x >= r.o.x0 && x <= r.o.x1) hit = true; } return hit; };
}
function scanInside(b, P, x0, z0, n, cell, fn) {
  const xs = [];
  for (let j = Math.max(0, Math.ceil((b.z0 - z0) / cell)), j1 = Math.min(n - 1, Math.floor((b.z1 - z0) / cell)); j <= j1; j++) {
    const z = z0 + j * cell; xs.length = 0;
    for (let i = 0, k = P.length - 2; i < P.length; k = i, i += 2) { const xi = P[i], zi = P[i + 1], xj = P[k], zj = P[k + 1]; if ((zi > z) !== (zj > z)) xs.push((xj - xi) * (z - zi) / (zj - zi) + xi); }
    if (!xs.length) continue;
    xs.sort((u, v) => u - v);
    for (let i = Math.max(0, Math.ceil((b.x0 - x0) / cell)), i1 = Math.min(n - 1, Math.floor((b.x1 - x0) / cell)), p = 0; i <= i1; i++) {
      const x = x0 + i * cell; while (p < xs.length && xs[p] <= x) p++;
      if ((xs.length - p) & 1) fn(j * n + i, x, z);
    }
  }
}
// [BLDG-B] OSM ways closed to motor vehicles that the national road tiles carry as car roads (gpu-a shots-1214-k: the Odongdo causeway in
// Yeosu drawn as a 4-lane road with a centre line). [OSM way id, name, lat, lon, ...] from OpenStreetMap (ODbL, Overpass 2026-12-12):
// way 61958321 highway=service, motor_vehicle=no, motorcar=no, foot=yes, bicycle=yes, name 오동도로. The part of a tile road (class 1 to 4)
// that runs within PED_NEAR m of one of these lines and along it (within 30 degrees; sampled every PED_STEP m, pieces of PED_MIN m or more) is cut out as its own road,
// a pedestrian way: class 6 (paved without lane paint; the regional traffic graph takes class 4 and below, so no cars) PED_W m wide
// (estimated: OSM gives no width; the tiles carry 14.4 m). The rest of the road keeps its class (the island loop, the mainland street)
const PED_WAYS = [[61958321, '오동도로', 34.7412015, 127.7556461, 34.7432319, 127.7600634, 34.7437211, 127.7611277, 34.7442305, 127.7622358, 34.7444672, 127.7627483],
  [0, '담양 메타세쿼이아길', 35.32317, 127.00217, 35.32425, 127.00596, 35.32471, 127.00762]]; // 0: no OSM way id noted, line of the class 3 way in our tiles
const PED_NEAR = 12, PED_W = 8, PED_STEP = 4, PED_MIN = 10, PED_COS = Math.cos(Math.PI / 6);
// pedWay(O) -> r => [r] or its pieces (r: { c, w, flags, pts: [x, z, ...] }; a piece copies r's other fields)
function pedWay(O) {
  const L = PED_WAYS.map(([, , ...ll]) => { const p = []; for (let i = 0; i < ll.length; i += 2) p.push((ll[i + 1] - O.lon) * O.kx, (O.lat - ll[i]) * O.kz); return p; });
  const bb = L.map(p => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Mn(x0, p[i]); x1 = Mx(x1, p[i]); z0 = Mn(z0, p[i + 1]); z1 = Mx(z1, p[i + 1]); } return [x0 - PED_NEAR, z0 - PED_NEAR, x1 + PED_NEAR, z1 + PED_NEAR]; });
  // within PED_NEAR m of a line segment that runs within 30 degrees of the road's direction (ux, uz): a crossing road stays a car road
  const segOk = (x, z, p, ux, uz) => { for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l = Mh(dx, dz) || 1, t = Mx(0, Mn(1, ((x - ax) * dx + (z - az) * dz) / (l * l))); if (Mh(x - ax - dx * t, z - az - dz * t) <= PED_NEAR && Ma(ux * dx + uz * dz) / l > PED_COS) return true; } return false; };
  const near = (x, z, ux, uz) => L.some((p, k) => x >= bb[k][0] && x <= bb[k][2] && z >= bb[k][1] && z <= bb[k][3] && segOk(x, z, p, ux, uz));
  return r => {
    const P = r.pts;
    if (!(r.c >= 1 && r.c <= 4) || P.length < 4) return [r];
    // Only roads near these walks need 4 m samples. Bound the whole line:
    // both ends of a through road can lie beyond the pedestrian section.
    let left = P[0], right = left, top = P[1], bottom = top;
    for (let i = 2; i < P.length; i += 2) {
      left = Mn(left, P[i]); right = Mx(right, P[i]);
      top = Mn(top, P[i + 1]); bottom = Mx(bottom, P[i + 1]);
    }
    if (!bb.some(b => right >= b[0] && bottom >= b[1] && left <= b[2] && top <= b[3])) return [r];
    // the road resampled (its own points kept), each sample in or out
    const S = [];
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], bx = P[i + 2], bz = P[i + 3], sl = Mh(bx - ax, bz - az) || 1, n = Mx(1, Mc(sl / PED_STEP));
      for (let k = i ? 1 : 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; S.push([x, z, near(x, z, (bx - ax) / sl, (bz - az) / sl), k === 0 || k === n]); }
    }
    if (!S.some(q => q[2])) return [r];
    // runs of in or out; an in run shorter than PED_MIN m counts as out
    const runs = []; let cur = null;
    for (const q of S) { if (!cur || cur.in !== q[2]) { const last = cur?.p.at(-1); cur = { in: q[2], p: last ? [last] : [] }; runs.push(cur); } cur.p.push(q); }
    const len = p => p.reduce((a, q, i) => a + (i ? Mh(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
    for (const u of runs) if (u.in && len(u.p) < PED_MIN) u.in = false;
    const out = [];
    for (const u of runs) {
      const prev = out.at(-1);
      if (prev && prev.in === u.in) prev.p.push(...u.p.slice(1)); else out.push({ in: u.in, p: u.p });
    }
    if (out.length === 1 && !out[0].in) return [r];
    // a piece keeps the road's own points and the in/out ends between them
    return out.filter(u => u.p.length > 1).map(u => {
      const pts = []; u.p.forEach((q, i) => { if (q[3] || i === 0 || i === u.p.length - 1) pts.push(q[0], q[1]); });
      return { ...r, c: u.in ? 6 : r.c, w: u.in ? PED_W : r.w, pts: P instanceof Float32Array ? Float32Array.from(pts) : pts };
    });
  };
}
const REGIONAL_BLDG_CAP = 1000;

function computeLakeLevel(samples) {
  const v = [];
  for (let i = 0; i < samples.length; i++) { const h = samples[i]; if (h > .25 && h < 2500) v.push(h); }
  if (!v.length) return 1.6;
  v.sort((a, b) => a - b);
  const n = v.length, q25 = v[Mf(n * .25)], q50 = v[Mf(n * .5)], lo = q25 - Mx(2.2, (q50 - q25) * 1.4);
  let s = 0; while (s < n - 1 && v[s] < lo) s++;
  const m = n - s;
  return Mr(Mx(.6, v[Mn(n - 1, s + Mf(m * .25))] - .15) * 10) * .1;
}

function clipTriRect(ax, az, bx, bz, cx, cz, x0, z0, x1, z1) {
  let poly = [ax, az, bx, bz, cx, cz];
  const edges = [
    [v => v >= x0, (a, b, c, d) => [x0, b + (d - b) * (x0 - a) / (c - a)], 0],
    [v => v <= x1, (a, b, c, d) => [x1, b + (d - b) * (x1 - a) / (c - a)], 0],
    [v => v >= z0, (a, b, c, d) => [a + (c - a) * (z0 - b) / (d - b), z0], 1],
    [v => v <= z1, (a, b, c, d) => [a + (c - a) * (z1 - b) / (d - b), z1], 1],
  ];
  for (const [inside, isect, k] of edges) {
    if (poly.length < 6) return null;
    const out = [];
    for (let i = 0, n = poly.length; i < n; i += 2) {
      const j = (i + 2) % n, sx = poly[i], sz = poly[i + 1], ex = poly[j], ez = poly[j + 1];
      const sIn = inside(k ? sz : sx), eIn = inside(k ? ez : ex);
      if (sIn && eIn) out.push(ex, ez);
      else if (sIn) out.push(...isect(sx, sz, ex, ez));
      else if (eIn) { out.push(...isect(sx, sz, ex, ez)); out.push(ex, ez); }
    }
    poly = out;
  }
  return poly.length >= 6 ? poly : null;
}

// Keep the same hole-aware triangulator as ShapeUtils without allocating a
// Vector2 per vertex, flattening it again, then slicing each triangle.
function appendLakeRing(xz, pts) {
  const start = xz.length;
  for (let i = 0; i < pts.length; i += 2) {
    const end = xz.length;
    if (end === start || xz[end-2] !== pts[i] || xz[end-1] !== pts[i+1]) xz.push(pts[i],pts[i+1]);
  }
  const end = xz.length;
  if (end-start >= 6 && xz[start] === xz[end-2] && xz[start+1] === xz[end-1]) xz.length -= 2;
  if (xz.length-start < 6) xz.length = start;
  return xz.length > start;
}

function triangulateLakePoly(outers, holes, lakeY, clipRect, outPos = [], outIdx = []) {
  const [rx0, rz0, rx1, rz1] = clipRect;
  for (const or of outers) {
    if (or.x1 < rx0 || or.x0 > rx1 || or.z1 < rz0 || or.z0 > rz1) continue;
    const xz = [], hList = [];
    if (!appendLakeRing(xz, or.pts)) continue;
    for (const hr of holes || []) {
      if (hr.x0 < or.x0 - .2 || hr.x1 > or.x1 + .2 || hr.z0 < or.z0 - .2 || hr.z1 > or.z1 + .2) continue;
      let ok = false;
      for (let k = 0; k < hr.pts.length; k += 2) if (pip(hr.pts[k], hr.pts[k + 1], or.pts)) { ok = true; break; }
      const first = xz.length / 2;
      if (ok && appendLakeRing(xz, hr.pts)) hList.push(first);
    }
    const faces = earcut(xz, hList);
    for (let f = 0; f < faces.length; f += 3) {
      const a = 2*faces[f], b = 2*faces[f+1], c = 2*faces[f+2];
      const ax = xz[a], az = xz[a+1];
      let bx = xz[b], bz = xz[b+1], cx = xz[c], cz = xz[c+1];
      const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      if (Ma(ny) < 1e-4) continue;
      if (ny < 0) { const tx = bx, tz = bz; bx = cx; bz = cz; cx = tx; cz = tz; }
      const clipped = clipTriRect(ax, az, bx, bz, cx, cz, rx0, rz0, rx1, rz1);
      if (!clipped) continue;
      const base = outPos.length / 3, nv = clipped.length >> 1;
      for (let i = 0; i < clipped.length; i += 2) outPos.push(clipped[i], lakeY, clipped[i + 1]);
      for (let i = 1; i + 1 < nv; i++) outIdx.push(base, base + i, base + i + 1);
    }
  }
  return { pos: outPos, idx: outIdx };
}
// Feed compressed regional tiles directly to the decoder. File-backed
// adapters without a response stream still expose arrayBuffer().
async function inflateTile(r) {
  const source = r.body?.pipeThrough ? r.body : new Blob([await r.arrayBuffer()]).stream();
  return new Response(source.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}

const fetchR = async (u, s, ms) => {
  const options = s ? { signal: s } : undefined;
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(u, options);
    if (r.ok) return r;
    // Callers use only the status on failure. A proxy error page can
    // otherwise keep streaming alongside the retry or the next region.
    r.body?.cancel().catch(() => {});
    if (r.status === 404 || attempt) return r;
    s?.throwIfAborted();
    await new Promise(resolve => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        s?.removeEventListener('abort', done);
        resolve();
      }
      s?.addEventListener('abort', done, { once: true });
    });
    s?.throwIfAborted();
  }
};

function decodeMVT(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 0;
  const vr = () => { let v = 0, s = 0, b; do { b = u8[p++]; v += (b & 127) * 2 ** s; s += 7; } while (b & 128); return v; };
  const zz = n => (n >>> 1) ^ -(n & 1), str = n => TD.decode(u8.subarray(p, p += n));
  const skip = w => { if (w === 0) vr(); else if (w === 1) p += 8; else if (w === 2) { const n = vr(); p += n; } else if (w === 5) p += 4; };
  const rdV = end => {
    let v = null;
    while (p < end) {
      const t = vr(), f = t >>> 3;
      if (f === 1) v = str(vr());
      else if (f === 2) { v = dv.getFloat32(p, true); p += 4; }
      else if (f === 3) { v = dv.getFloat64(p, true); p += 8; }
      else if (f === 4 || f === 5) v = vr();
      else if (f === 6) v = zz(vr());
      else if (f === 7) v = !!vr();
      else skip(t & 7);
    }
    return v;
  };
  const layers = {};
  while (p < u8.length) {
    const t = vr(); if (t >>> 3 !== 3) { skip(t & 7); continue; }
    const lEnd = vr() + p, keys = [], vals = [], feats = []; let name = '', extent = 4096;
    if (lEnd > u8.length) throw Error('Incomplete map layer');
    while (p < lEnd) {
      const lt = vr(), lf = lt >>> 3;
      if (lf === 1) name = str(vr()); else if (lf === 2) { const fe = vr() + p; feats.push([p, fe]); p = fe; }
      else if (lf === 3) keys.push(str(vr())); else if (lf === 4) vals.push(rdV(vr() + p)); else if (lf === 5) extent = vr(); else skip(lt & 7);
    }
    layers[name] = { extent, keys, vals, feats };
  }
  return name => (layers[name]?.feats || []).map(([f0, fEnd]) => {
    const L = layers[name]; p = f0; let type = 0, t0 = 0, t1 = 0, g0 = 0, g1 = 0;
    while (p < fEnd) {
      const ft = vr(), ff = ft >>> 3;
      if (ff === 2) { const n = vr(); t0 = p; t1 = p += n; } else if (ff === 3) type = vr(); else if (ff === 4) { const n = vr(); g0 = p; g1 = p += n; } else skip(ft & 7);
    }
    const props = {}, rings = [];
    for (p = t0; p < t1;) props[L.keys[vr()]] = L.vals[vr()];
    for (let cx = 0, cy = 0, cur = null, _ = (p = g0); p < g1; void _) {
      const ci = vr(), cmd = ci & 7, cnt = ci >>> 3;
      if (cmd === 1 || cmd === 2) for (let i = 0; i < cnt; i++) { cx += zz(vr()); cy += zz(vr()); if (cmd === 1) rings.push(cur = [cx, cy]); else cur.push(cx, cy); }
      else if (cmd === 7 && cur?.length >= 4 && (cur[0] !== cur.at(-2) || cur[1] !== cur.at(-1))) cur.push(cur[0], cur[1]);
    }
    return { type, props, rings, extent: L.extent };
  });
}

// Smooth value noise in [-1, 1] with wavelength L metres (land cover edge warp; deterministic so tiles agree at seams).
const lcH = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 2147483648 - 1; };
function lcWarp(x, z, L) {
  const u = x / L, v = z / L, i = Mf(u), j = Mf(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const a = lcH(i, j), b = lcH(i + 1, j), c = lcH(i, j + 1), d = lcH(i + 1, j + 1);
  return (a + (b - a) * su) * (1 - sv) + (c + (d - c) * su) * sv;
}
// MVT land use/cover code (korea-atlas cfg lu, lc, lcs) -> terrain cover. 3 commercial, 6 industrial, 7 civic, 11 residential stay paved (0).
// Satellite ground class (scripts/build-korea-school-grounds.py) -> cover: 1 masato, 2 turf, 3 plants, 4 paved yard, 5 tartan,
// 6 asphalt parking, 7 stone plaza, 8 built-up lawn, 9 gravel or dirt parking, 10 built-up tree group (8 and 10 only over plain urban ground),
// 20 + k asphalt parking with stall lines in direction k -> cover 16 + k (chunk-format COVER_COL)
const SG_COV = [0, 4, 2, 5, 0, 13, 14, 6, 2, 12, 15];
const ZK_COV = { 1: 1, 2: 2, 4: 5, 8: 8, 9: 9, 10: 10, 21: 11 };
// Shore ground: low land within 30 m of open sea (beaches) and natural grass within 10 m of rivers becomes sand (cover 8).
// Cells within 6 m of a building footprint stay paved (ports, seawall promenades); steep coastal cells keep rock/forest.
// River banks on the 10 m grid followed 10 m to 40 m map/WorldCover cells, so banks and bars read as stair steps from the air.
// A majority vote over the 5x5 disk (radius 20 m) rounds them into curves: river cells (inland, not lakes) with too few river
// neighbours go back to grass, natural land cells mostly surrounded by river join it. Urban ground and buildings never flood.
// [BLDG-A] V57 only open ground floods (SMOOTH_FLOOD: grass, sand, bare; the stair steps sit there): forest, wetland and crop bars are
//   WorldCover land, and the vote ate their tips (Gapcheon 36.44801,127.39029: 13 forest and 20 crop cells of a bar under the
//   estimated riverside path, a 28 m run off the bank; tests/regional-river-parks-bank.mjs). Cells the neighbour tile also holds
//   (index < SMOOTH_EDGE or > n - 1 - SMOOTH_EDGE: the halo 0, 1 and the shared drawn cells 2 to 4) never change, so both tiles keep
//   the same water on their drawn shared edge (the halo inputs differ between tiles; tests/korea-offline-rivers.mjs, Gapcheon seam), and
//   every vote reads only this tile's drawn cells.
const SMOOTH_FLOOD = new Set([2, 8, 12]), SMOOTH_EDGE = 5;
// Folk villages (Andong Hahoe, gpu-a shots-1215-a): inside the village hero exclusions (palace-kr-hanok-hahoe-N, the folk-house GLBs of
// scripts/blender/gen_palaces.py minga) paved town ground (0, built-up WorldCover and the 6 m building stamp) and stone plaza (6) read as
// city paving between thatched houses; they become bare packed earth (12). Fields, gardens, trees and water stay. Estimated, not surveyed.
// Same cells from world position on both tiles of a seam and on fast tiles (no change when the full tile lands). Returns the cells changed.
const FOLK_GROUND = /^(palace-kr-hanok-hahoe-\d+|thatched-village|earth-yard)$/;
// Naganeupseong and Seongeup have no hero outline: their thatched-village circles (korea-atlas.json cfg.hanok, fourth value 3) stand in for it.
// A fifth value 1 keeps the ground and lanes paved: the houses north of the Seongeup wall stand on asphalt lots in the satellite picture.
// A fifth value 2 gives a temple, seowon or tiled village (fourth value 1 or 2) the same bare earth: their yards are swept sandy soil, not asphalt.
// Their lanes become plain paved ways as in Hahoe, not dirt trails.
// A fifth value 3 also takes the grass and field cells: in Seonbichon the land cover map reads the sandy yards between the houses as grass (estimate).
const folkCircle = ([x, z, r, kind, ground]) => ({ bare: ground === 3, id: kind === 3 ? 'thatched-village' : 'earth-yard', x, z, r, poly: Array.from({ length: 48 }, (_, i) => (i & 1 ? z + r * Math.sin((i >> 1) * Math.PI / 12) : x + r * Math.cos((i >> 1) * Math.PI / 12))) });
function folkGround(n, cell, x0, z0, cover, exs) {
  let k = 0;
  for (const e of exs || []) {
    if (!e?.poly || !FOLK_GROUND.test(e.id)) continue;
    const i0 = Mx(0, Mf((e.x - e.r - x0) / cell)), i1 = Mn(n - 1, Mc((e.x + e.r - x0) / cell)), j0 = Mx(0, Mf((e.z - e.r - z0) / cell)), j1 = Mn(n - 1, Mc((e.z + e.r - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = j * n + i, c = cover[q];
      if ((c === 0 || c === 6 || e.bare && (c === 2 || c === 11)) && pip(x0 + i * cell, z0 + j * cell, e.poly)) { cover[q] = 12; k++; }
    }
  }
  return k;
}
// Folk village lanes (gpu-a shots-1215-c Hahoe hh0, hh2, hh4: asphalt carriageways with curbs and tactile-paved sidewalks between the
// thatched houses, and cars driving through): minor and service roads (4, 5) whose segment midpoints lie 60 % or more inside the
// folk-village hero exclusions become pedestrian ways (6): no sidewalk, curb or carriageway markings in the worker, no car spawns,
// and public/props/hanok-lanes.js still lays its packed-earth lane slab over them (grades 4 to 6). Bridges keep their class.
// In the thatched villages these lanes and the footways (6) also carry RFLAG_BUSLANE, which on class 6 means bare earth: the worker draws them
// as a soft-edged dirt trail (class 7 look) at no extra cost. Satellite pictures show tan earth lanes there; the wide through road (3, 6 m or more) stays paved.
// Copies the changed records (road slots are cached). Returns the count.
function folkLanes(roads, exs) {
  const polys = (exs || []).filter(e => e?.poly && FOLK_GROUND.test(e.id)), thatch = polys.filter(e => e.id === 'thatched-village'); if (!polys.length) return 0;
  let k = 0;
  for (let i = 0; i < roads.length; i++) {
    const r = roads[i], P = r?.pts; if (!r || !(r.c === 4 || r.c === 5 || thatch.length && (r.c === 6 || r.c === 3 && r.w < 6)) || r.flags & RFLAG_BRIDGE || !P || P.length < 4) continue;
    let n = 0, inn = 0, earth = 0;
    for (let j = 0; j + 3 < P.length; j += 2) {
      const mx = (P[j] + P[j + 2]) * .5, mz = (P[j + 1] + P[j + 3]) * .5; n++;
      if (thatch.some(e => (mx - e.x) ** 2 + (mz - e.z) ** 2 <= e.r * e.r)) { inn++; earth = 1; }
      else if (r.c > 3 && r.c < 6 && polys.some(e => Ma(mx - e.x) <= e.r && Ma(mz - e.z) <= e.r && pip(mx, mz, e.poly))) inn++;
    }
    if (n && inn >= (earth ? .3 : .6) * n) { roads[i] = { ...r, c: 6, flags: earth ? r.flags | RFLAG_BUSLANE : r.flags }; k++; }
  }
  return k;
}
// Folk village yards drawn as earth (gpu-a shots-1215-c Hahoe hh0, hh2, hh4: "grey paved plaza" on the bare-earth cells folkGround made):
// the terrain shader (streamer-shaders.json terrain, tFd = clamp((r - b - .12) * 7)) draws cover 12 (r - b .14) about 86 % as urban paving,
// cover 4 (packed school-ground earth, r - b .26) as earth. After folkGround, every 12 cell inside the folk-village exclusions becomes 4.
// Same world-position cells on every tile, fast or full. Returns the cells changed.
function folkYards(n, cell, x0, z0, cover, exs) {
  let k = 0;
  for (const e of exs || []) {
    if (!e?.poly || !FOLK_GROUND.test(e.id)) continue;
    const i0 = Mx(0, Mf((e.x - e.r - x0) / cell)), i1 = Mn(n - 1, Mc((e.x + e.r - x0) / cell)), j0 = Mx(0, Mf((e.z - e.r - z0) / cell)), j1 = Mn(n - 1, Mc((e.z + e.r - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = j * n + i;
      if (cover[q] === 12 && pip(x0 + i * cell, z0 + j * cell, e.poly)) { cover[q] = 4; k++; }
    }
  }
  return k;
}
// Yards of Jeonju Hanok Village: the satellite picture shows gardens, bare earth and gravel behind the walls, not one paved sheet.
// Paved cells (0, 6) inside the village hero exclusions become garden (2), packed earth (4), or stay paved in patches of about 25 m.
// The split (40 %, 15 %, 45 %) is an estimate, bare earth is kept low because it has no grain close up; roads, lanes and houses are drawn on top. Same world-position cells on every tile.
const YARD_GROUND = /^palace-kr-hanok-jeonju-\d+$/;
function yardGround(n, cell, x0, z0, cover, exs) {
  let k = 0;
  for (const e of exs || []) {
    if (!e?.poly || !YARD_GROUND.test(e.id)) continue;
    const i0 = Mx(0, Mf((e.x - e.r - x0) / cell)), i1 = Mn(n - 1, Mc((e.x + e.r - x0) / cell)), j0 = Mx(0, Mf((e.z - e.r - z0) / cell)), j1 = Mn(n - 1, Mc((e.z + e.r - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = j * n + i, x = x0 + i * cell, z = z0 + j * cell;
      if ((cover[q] !== 0 && cover[q] !== 6) || !pip(x, z, e.poly)) continue;
      const h = rnd(Mf(x / 20), Mf(z / 20));
      if (h < .55) { cover[q] = h < .4 ? 2 : 4; k++; }
    }
  }
  return k;
}
// Greenhouses (kind 7) stand on field ground (11). Forest or park cells below them, or within the 7 m a tree may stand off its cell, would put trees
// through the film where a greenhouse reaches into the next chunk, whose trees do not know it.
function greenhouseGround(n, cell, x0, z0, cover, sks) {
  for (const sk of sks) for (const b of sk?.blds || []) {
    if (b.k !== 7 || b.h > 2) continue; // not the tanks
    for (let j = Mx(0, Mf((b.z0 - 7 - z0) / cell)); j <= Mn(n - 1, Mc((b.z1 + 7 - z0) / cell)); j++) for (let i = Mx(0, Mf((b.x0 - 7 - x0) / cell)); i <= Mn(n - 1, Mc((b.x1 + 7 - x0) / cell)); i++) {
      const q = j * n + i, x = x0 + i * cell, z = z0 + j * cell;
      if (cover[q] === 3 || cover[q] === 11) continue;
      // Nine possible tree offsets, without per-cell arrays or callbacks.
      offsets: for (let u = -7; u <= 7; u += 7) for (let v = -7; v <= 7; v += 7) {
        if (pip(x + u, z + v, b.pts)) { cover[q] = 11; break offsets; }
      }
    }
  }
}
// The Han below Seoul stands at sea level, but the radar elevation has mud banks and noise in it, so the river rose in hills of water up to 12 m.
// Middle line of the river and half its width in metres, read off a satellite picture by eye; only water cells within it change.
const LOW_HAN = [[-22294, -8802, 470], [-21127, -7986, 470], [-19961, -6936, 450], [-18794, -6352, 500], [-17627, -6002, 620], [-16694, -5613, 700], [-15838, -4991, 700]];
function flatLowHan(n, cell, x0, z0, cover, heights) {
  for (let q = 0; q < n * n; q++) {
    if (cover[q] !== 3 || !(heights[q] > 0)) continue;
    const x = x0 + q % n * cell, z = z0 + Mf(q / n) * cell;
    for (let k = 1; k < LOW_HAN.length; k++) {
      const [ax, az, aw] = LOW_HAN[k - 1], [bx, bz, bw] = LOW_HAN[k], dx = bx - ax, dz = bz - az, t = Mx(0, Mn(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < aw + (bw - aw) * t) { heights[q] = 0; break; }
    }
  }
}
// A tiny foundation profile is sampled once on tile creation. Two open stair
// sites use the existing 10 m grid, collision surface and terrain shader. Each
// profile holds a tile, an anchor index in the 105-wide mesh (halo included),
// [index offset, rise in decimetres] pairs, an optional needs-DEM flag and
// optional pairs for the river bed (only water cells) and for beaches the
// map leaves in the sea (they turn into sand), then an optional height for the anchor.
// Jecheon already has a level floor on the overview. Gwanghallu's northern
// landing needs the approach grade even when the online DEM is unavailable.
// A site with a level of its own was graded into the ground as it stood. The extra cut fades out over RIM_FADE m from RIM_KEEP m off it, on
// both sides of a tile edge alike, or the site would stand on a step.
// A ceiling only removes excess height. It needs the normal mound filter
// underneath it and in the surrounding park.
const RIM_KEEP = 30, RIM_FADE = 100;
function keepRims(tx, tz, n, pads, cut) {
  const S = new Set(), r = (RIM_KEEP + RIM_FADE) / 10, T = TERRAIN_TILE_SIZE / 10;
  for (const row of pads) {
    if (row[7] == null || row[9] || Math.abs(row[0] - tx) >= 2 || Math.abs(row[1] - tz) >= 2) continue;
    const [x, z, q, cells, , wet = [], sand = [], , paint = []] = row;
    for (const list of [cells, wet, sand, paint]) {
      const packed = list instanceof Int16Array;
      for (let k = 0; k < list.length; k += packed ? 2 : 1) {
        const key = q + (packed ? list[k] : list[k][0]);
        const i = key % n + (x - tx) * T, j = Math.floor(key / n) + (z - tz) * T;
        if (i > -r && j > -r && i < n + r && j < n + r) S.add(i * 1e4 + j);
      }
    }
  }
  if (!S.size) return;
  const P = [...S].map(k => { const i = Math.round(k / 1e4); return [i, k - i * 1e4]; }).filter(([i, j]) => !(S.has((i + 1) * 1e4 + j) && S.has((i - 1) * 1e4 + j) && S.has(i * 1e4 + j + 1) && S.has(i * 1e4 + j - 1)));
  for (let q = 0; q < n * n; q++) if (cut[q]) {
    const i = q % n, j = q / n | 0; let d = r * r; for (const [a, b] of P) d = Math.min(d, (a - i) ** 2 + (b - j) ** 2);
    cut[q] *= Math.max(0, Math.min(1, (Math.sqrt(d) * 10 - RIM_KEEP) / RIM_FADE));
  }
}
function terracePads(tx, tz, heights, cover, noDem, pads) {
  for (const row of pads) {
    if (tx !== row[0] || tz !== row[1]) continue;
    const [, , q, cells, needsDem, wet = [], sand = [], level, paint = [], cutOnly] = row;
    if (cover[q] === 3 || (needsDem && noDem[q])) continue;
    // A site across several tiles brings one level for all: measured from a cell in each tile, their shared edge would tear open.
    const y = level ?? heights[q];
    const packed = cells instanceof Int16Array;
    for (let i = 0; i < cells.length; i += packed ? 2 : 1) {
      const offset = packed ? cells[i] : cells[i][0], rise = packed ? cells[i + 1] : cells[i][1];
      const k = q + offset, target = y + rise * .1;
      if (cover[k] !== 3 && (!cutOnly || !noDem[k] && heights[k] > target)) heights[k] = target;
    }
    for (const [offset, rise] of wet) if (cover[q + offset] === 3) heights[q + offset] = y + rise * .1;
    // [offset, cover, rise]: other ground (2 grass, 3 water at its bed) where the data put a dam under a bridge or bare sand on a kept bank
    for (const [offset, kind, rise] of paint) { cover[q + offset] = kind; if (rise !== undefined) heights[q + offset] = y + rise * .1; }
    for (const [offset, rise] of sand) { cover[q + offset] = 8; heights[q + offset] = y + rise * .1; }
  }
}
function smoothRiver(n, cover, heights, inlandW, lakeYG, bltM) {
  const N = n * n, R = new Uint8Array(N);
  for (let q = 0; q < N; q++) R[q] = cover[q] === 3 && inlandW[q] && lakeYG[q] < -1e8 ? 1 : 0;
  for (let j = SMOOTH_EDGE; j < n - SMOOTH_EDGE; j++) for (let i = SMOOTH_EDGE; i < n - SMOOTH_EDGE; i++) {
    const q = j * n + i; let c = 0, t = 0, hw = 0, hl = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      if (a * a + b * b > 5) continue;
      const p = q + b * n + a; t++;
      if (R[p]) { c++; hw += heights[p]; } else hl += heights[p];
    }
    if (R[q] && c * 2 < t && c < t) { cover[q] = 2; inlandW[q] = 0; heights[q] = Math.max(heights[q], hl / (t - c)); }
    else if (!R[q] && c * 2 > t && !bltM[q] && SMOOTH_FLOOD.has(cover[q])) { cover[q] = 3; inlandW[q] = 1; heights[q] = Math.min(heights[q], hw / c); }
  }
}
// The public elevation tiles hold stray pixels thousands of metres too low (about one z14 tile in five, 8 pixels each). One drew a pit in a
// hillside, and carveStreams took it for a river bank, which sank the Nakdong at Andong 100 m under its bridge. A sample PIT_DROP dm or more
// below all but two of its neighbours takes their middle value; repeated for the few pits that touch. Returns the samples filled.
const PIT_DROP = 200;
function fillPits(h, n = 256) {
  let filled = 0;
  for (let pass = 0, todo = null; pass < 4; pass++) {
    const fix = [], look = q => {
      const t = h[q] + PIT_DROP, x = q % n, y = q / n | 0;
      if (!(x && h[q - 1] > t || x < n - 1 && h[q + 1] > t || y && h[q - n] > t || y < n - 1 && h[q + n] > t)) return;
      const nb = [];
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && x + a >= 0 && x + a < n && y + b >= 0 && y + b < n) nb.push(h[q + b * n + a]);
      nb.sort((a, b) => a - b);
      const m = nb.length >> 1;
      if (nb[Math.min(2, m - 1)] > t) fix.push(q, Math.round((nb[m - 1] + nb[m]) / 2));
    };
    if (todo) todo.forEach(look); else for (let q = 0; q < h.length; q++) { const t = h[q] + PIT_DROP; if (h[q - 1] > t || h[q + 1] > t || h[q - n] > t || h[q + n] > t) look(q); }
    if (!fix.length) break;
    todo = new Set();
    for (let k = 0; k < fix.length; k += 2) { const q = fix[k]; h[q] = fix[k + 1]; filled++; for (const d of [-n - 1, -n, 1 - n, -1, 1, n - 1, n, n + 1]) if (q + d >= 0 && q + d < h.length) todo.add(q + d); }
  }
  return filled;
}
// Inland rivers and streams sit in a channel below their banks (gpu-a shots-1214-p, Daejeon Daejeoncheon 36.32966,127.42912: the map river and
// its waterway line drew a wide water slab at road level, since a 10 m DEM does not resolve a 5 m urban channel and the river lowered it 1.1 m only).
// River cells: cover 3, inland, not a lake (lakes have their own level) and not sea. Bank level per river cell = lowest land height within
// STREAM_BANK_R m (so it follows its own banks along the flow, not the lowest point downstream); cells of wide rivers with no bank that near take
// the nearest bank level + STREAM_SLACK m per 10 m cell (a distance-weighted minimum, so the middle of a wide river keeps its DEM bed);
// water = min(own height, bank - STREAM_DEPTH) (estimate: urban stream embankments are some 3 to 5 m), never raised. River cells under a non-bridge road
// (half width + 3 m) go back to land at their height before the water pass (riverside roads stay whole; bridges keep the channel under them).
// Two 3 x 3 minimum passes over river cells level the surface across the channel. roads: [[ax, az, bx, bz, halfWidth]]
const STREAM_DEPTH = 3, STREAM_SLACK = .3, STREAM_BANK_R = 30, STREAM_ROAD_M = 8, STREAM_FALL = 1;
function carveStreams(n, cell, x0, z0, cover, heights, h0, inlandW, lakeYG, roads = []) {
  const N = n * n;
  let first = 0;
  while (first < N && !(cover[first] === 3 && inlandW[first] && lakeYG[first] < -1e8)) first++;
  if (first === N) return 0;
  // Bound the repeated passes to stream cells. Bank samples can still
  // reach past these bounds, including into adjoining dry terrain.
  const R = new Uint8Array(N);
  let left = n, right = 0, last = first;
  for (let q = first; q < N; q++) {
    if (cover[q] !== 3 || !inlandW[q] || !(lakeYG[q] < -1e8)) continue;
    R[q] = 1;
    const col = q % n;
    left = Math.min(left, col);
    right = Math.max(right, col);
    last = q;
  }
  const top = Math.floor(first / n), bottom = Math.floor(last / n);
  for (const [ax, az, bx, bz, hw] of roads) {
    const m = hw + STREAM_ROAD_M, i0 = Math.max(0, Math.floor((Math.min(ax, bx) - m - x0) / cell)), i1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + m - x0) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - m - z0) / cell)), j1 = Math.min(n - 1, Math.ceil((Math.max(az, bz) + m - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = j * n + i; if (!R[q] || segProj(x0 + i * cell, z0 + j * cell, ax, az, bx, bz)[3] > m * m) continue;
      R[q] = 0; cover[q] = 0; inlandW[q] = 0; heights[q] = Math.max(heights[q], h0[q]);
    }
  }
  const B = new Float32Array(N).fill(1e9), W = q => cover[q] === 3, r = Math.round(STREAM_BANK_R / cell), r2 = r * r + r;
  for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) {
    const q = j * n + i; if (!R[q]) continue;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (a * a + b * b > r2) continue; const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; const p = jj * n + ii; if (!W(p)) B[q] = Math.min(B[q], heights[p]); }
    if (B[q] < 1e8) R[q] = 2; // a river cell with a bank in range
  }
  // The lowest level nearby plus a rise per cell: STREAM_SLACK where no bank is near, STREAM_FALL beside a bank. Without it the only
  // bank within reach of the outer cells under a gorge wall is the wall itself, and the river climbed the cliff (Gossi cave, Yeongwol).
  for (let it = 0; it < 2; it++) {
    for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) { const q = j * n + i; if (!R[q]) continue; let v = B[q]; const s = R[q] === 2 ? STREAM_FALL : STREAM_SLACK, dg = s * Math.SQRT2;
      if (i && R[q - 1]) v = Math.min(v, B[q - 1] + s); if (j && R[q - n]) v = Math.min(v, B[q - n] + s);
      if (i && j && R[q - n - 1]) v = Math.min(v, B[q - n - 1] + dg); if (j && i < n - 1 && R[q - n + 1]) v = Math.min(v, B[q - n + 1] + dg); B[q] = v; }
    for (let j = bottom; j >= top; j--) for (let i = right; i >= left; i--) { const q = j * n + i; if (!R[q]) continue; let v = B[q]; const s = R[q] === 2 ? STREAM_FALL : STREAM_SLACK, dg = s * Math.SQRT2;
      if (i < n - 1 && R[q + 1]) v = Math.min(v, B[q + 1] + s); if (j < n - 1 && R[q + n]) v = Math.min(v, B[q + n] + s);
      if (i < n - 1 && j < n - 1 && R[q + n + 1]) v = Math.min(v, B[q + n + 1] + dg); if (i && j < n - 1 && R[q + n - 1]) v = Math.min(v, B[q + n - 1] + dg); B[q] = v; }
  }
  let carved = 0;
  for (let q = first; q <= last; q++) if (R[q] && B[q] < 1e8) { const t = B[q] - STREAM_DEPTH; if (heights[q] > t) { heights[q] = t; carved++; } }
  // Reuse the bank grid between passes. Keep full precision for callers
  // with wider height samples than the production Float32 terrain.
  const H = heights instanceof Float32Array ? B : new Float64Array(N);
  for (let it = 0; it < 2; it++) {
    H.set(heights);
    for (let j = Math.max(1, top); j <= bottom && j < n - 1; j++) for (let i = Math.max(1, left); i <= right && i < n - 1; i++) { const q = j * n + i; if (!R[q]) continue; let v = H[q];
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = q + b * n + a; if (R[p] && H[p] < v) v = H[p]; } heights[q] = v; }
  }
  return carved;
}
function shoreSand(n, cover, heights, inlandW, lakeYG, bltM, lcW = null, R = 3) {
  const N = n * n;
  // All three rules only replace land with sand. Water seeds and barriers
  // therefore stay fixed even as we paint, and the distance grid can be reused.
  function riverBank(p) {
    if (!bltM[p] && (cover[p] === 2 || cover[p] === 12)) cover[p] = 8;
  }
  let sea = false, water = false, mud = false, low = false;
  for (let q = 0; q < N; q++) {
    const c = cover[q];
    if (c === 3) {
      water = true;
      if (!inlandW[q]) sea = true;
      else if (lakeYG[q] < -1e8) {
        // Stream sand extends exactly one grid step, with no diagonal.
        if (q % n) riverBank(q - 1);
        if (q % n < n - 1) riverBank(q + 1);
        if (q >= n) riverBank(q - n);
        if (q < N - n) riverBank(q + n);
      }
    } else {
      if (lcW && lcW[q]) water = true;
      if (c === 12 && heights[q] < 12) mud = true;
      if ((c === 0 || c === 2) && heights[q] < 7) low = true;
    }
  }
  const coast = sea && (low || (!lcW && mud));
  const flats = lcW && water && mud;
  if (!coast && !flats) return cover;

  // A 105 x 105 tile fits in 16 bits. Each cell enters the queue at most once.
  const queue = N <= 65536 ? new Uint16Array(N) : new Uint32Array(N);
  const distance = new Uint8Array(N);
  function spread(allWater, limit) {
    distance.fill(255);
    let end = 0;
    for (let q = 0; q < N; q++) {
      if (allWater ? lcW[q] || cover[q] === 3 : cover[q] === 3 && !inlandW[q]) {
        distance[q] = 0;
        queue[end++] = q;
      }
    }
    function visit(p, d) {
      if (distance[p] !== 255 || cover[p] === 3) return;
      distance[p] = d;
      queue[end++] = p;
    }
    for (let head = 0; head < end; head++) {
      const q = queue[head], d = distance[q], c = cover[q];
      if (!bltM[q] && c !== 3) {
        if (c === 12 && heights[q] < 12 || !allWater && d <= R && heights[q] < 7 && (c === 0 || c === 2)) cover[q] = 8;
      }
      if (d >= limit) continue;
      if (q % n) visit(q - 1, d + 1);
      if (q % n < n - 1) visit(q + 1, d + 1);
      if (q >= n) visit(q - n, d + 1);
      if (q < N - n) visit(q + n, d + 1);
    }
  }
  // When land cover is available the all-water pass includes every sea seed.
  if (coast) spread(false, !lcW && mud ? 8 : Math.min(8, R));
  if (flats) spread(true, 8);
  return cover;
}

// Regional roads (r_*.bin, Juso road-name map) carry no alleys, service lanes or footpaths; Seoul chunks have them from OSM.
// Add the OSM vector-tile ways of class 4..7 (already fetched for buildings) only where no official road ribbon lies (width = class default, estimated).
// A run that meets an official road keeps its first covered point so the alley still joins the street.
function minorRoadsFill(base, mvts, tx, tz) {
  if (!mvts.length) return [];
  const ways = tileWays(mvts, tx, tz, CHUNK_SIZE);
  if (!ways.length) return [];
  const grid = new Map(), out = [], cell = 32;
  const key = (i,j) => i*100003+j;
  let official = 0, mapped = 0, arterial = 0;
  // The spatial index must cover the widest search, including a boulevard
  // plus its clearance. A fixed halo left holes along cell boundaries.
  let halo = 0;
  for (const {c,w,length} of ways) {
    if (c >= 1 && c <= 4) mapped += length;
    if (c >= 1 && c <= 3) arterial += length;
    halo = Mx(halo,w/2+6);
  }
  for (const {w,pts:p,flags} of base) for (let i=2; i<p.length; i+=2) {
    const a=p[i-2], b=p[i-1], x=p[i], z=p[i+1], radius=w/2+halo;
    const dx=x-a, dz=z-b, l2=dx*dx+dz*dz;
    if (!l2) continue;
    official += Math.sqrt(l2);
    const segment = {a,b,x,z,dx,dz,l2,half:w/2,bridge:flags & RFLAG_BRIDGE};
    for (let u=Mf((Mn(a,x)-radius)/cell); u<=Mf((Mx(a,x)+radius)/cell); u++)
      for (let v=Mf((Mn(b,z)-radius)/cell); v<=Mf((Mx(b,z)+radius)/cell); v++) {
        const k=key(u,v);
        if (!grid.has(k)) grid.set(k,[]);
        grid.get(k).push(segment);
      }
  }
  // Preserve the new-town rule. Buffered copies and the continuation in
  // another chunk must not count towards the local 1 km threshold.
  const art = mapped >= official*1.6 && arterial >= 1000;
  let bridge;
  function covered(x,z,margin,dx,dz) {
    const candidates=grid.get(key(Mf(x/cell),Mf(z/cell)));
    if (!candidates) return false;
    for (const s of candidates) {
      const d2=segProj(x,z,s.a,s.b,s.x,s.z)[3];
      if (d2 >= (s.half+margin)**2) continue;
      // Only suppress a duplicate on the same level. A ground path below
      // an elevated span must not end at the deck's projected edge.
      const across = (dx*s.dz-dz*s.dx)**2 >= .25*(dx*dx+dz*dz)*s.l2;
      if (bridge !== s.bridge && across) continue;
      if (!across || d2 <= s.half*s.half) return true;
    }
    return false;
  }
  for (const way of ways) {
    if (way.c < (art ? 1 : 4) || way.c > 7) continue;
    bridge = way.flags & RFLAG_BRIDGE;
    uncoveredWays(way,covered,out);
  }
  return out;
}

// Road masks affect only satellite greenery, low coastal ground and river
// samples. Build the successor table once per terrain tile: next[row+i]
// points to the next relevant column at or after i, or n at the end.
// The masks only shrink and heights only rise, so no new column can become
// eligible during the scan. A river cell can still need a second, coastal
// correction on a later segment. Keep the original road order.
function fitRoadGround(n,cell,x0,z0,slots,cover,heights,sgG,inlandW,lcRiv,seaDem,shoreB) {
  if (!slots.length) return;
  let next;
  for (let j=0;j<n;j++) {
    let col=n;
    for (let i=n-1;i>=0;i--) {
      const q=j*n+i;
      if (sgG[q] || lcRiv[q] || !inlandW[q] && !seaDem[q] &&
          (heights[q] < (shoreB[q] ? 2.25 : 2.6) || cover[q]===3 && heights[q]<4.5)) {
        if (!next) next=new Uint16Array(n*n).fill(n);
        col=i;
      }
      if (col<n) next[q]=col;
    }
  }
  if (!next) return;
  for (const rs of slots) if (rs) for (const r of rs) {
    if (r.flags & RFLAG_BRIDGE) continue;
    const P=r.pts, green=(r.w*.5+3)**2, bank=(r.w*.5+6)**2;
    for (let k=0;k+3<P.length;k+=2) {
      const ax=P[k], az=P[k+1], bx=P[k+2], bz=P[k+3];
      if (Mx(ax,bx)<x0-30 || Mn(ax,bx)>x0+(n-1)*cell+30 ||
          Mx(az,bz)<z0-30 || Mn(az,bz)>z0+(n-1)*cell+30) continue;
      const i0=Mx(0,Mf((Mn(ax,bx)-30-x0)/cell)), i1=Mn(n-1,Mc((Mx(ax,bx)+30-x0)/cell));
      const j0=Mx(0,Mf((Mn(az,bz)-30-z0)/cell)), j1=Mn(n-1,Mc((Mx(az,bz)+30-z0)/cell));
      if (i1<i0) continue;
      for (let j=j0;j<=j1;j++) {
        const row=j*n;
        for (let i=next[row+i0];i<=i1;i=i===i1?n:next[row+i+1]) {
          const q=row+i, minH=shoreB[q]?2.25:2.6;
          const low=!inlandW[q] && !seaDem[q] && (heights[q]<minH || cover[q]===3 && heights[q]<4.5);
          if (!sgG[q] && !lcRiv[q] && !low) continue;
          const d=segProj(x0+i*cell,z0+j*cell,ax,az,bx,bz)[3];
          if (sgG[q]) {
            // Keep the satellite canopy only beyond the pavement margin.
            if (d<=green) { cover[q]=0; sgG[q]=0; }
          }
          if (lcRiv[q]) {
            if (d<=bank) { cover[q]=0; inlandW[q]=0; lcRiv[q]=0; heights[q]+=1.1; }
          } else if (low && d<=900) {
            if (cover[q]<8) cover[q]=0;
            heights[q]=Mx(minH,heights[q]);
          }
        }
      }
    }
  }
}

// [BLDG-B] satellite stall-line parking (cover 16..31) on a road: a lot aisle or a lane the classifier read as striped lot painted stall
// bars across the lane, read as crosswalk stripes through the lot (gpu-a shots-1214-s, Pyeongtaek 36.9910,127.0850: a 10 m strip of
// cover 25 along 120 m of an OSM service way). Cells touching a road (middle within half width + half a cell, lines: [[pts, w], ...])
// become plain asphalt lot (14); stall rows off the aisle keep their lines. Within 15 m of a road a striped cell left with fewer than
// 2 striped side neighbours goes too (the sliver beside the lane); lots elsewhere are not touched.
function clearLaneStalls(cover, n, cell, x0, z0, lines) {
  const nearS = new Uint8Array(n * n), isS = c => c >= 16 && c <= 31, x1 = x0 + n * cell, z1 = z0 + n * cell;
  for (const [P, w] of lines) for (let k = 0; k + 3 < P.length; k += 2) {
    const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], e = w * .5 + cell * .5, f = w * .5 + 15;
    if (Mx(ax, bx) < x0 - f || Mn(ax, bx) > x1 + f || Mx(az, bz) < z0 - f || Mn(az, bz) > z1 + f) continue;
    const i0 = Mx(0, Mf((Mn(ax, bx) - f - x0) / cell)), i1 = Mn(n - 1, Mc((Mx(ax, bx) + f - x0) / cell));
    const j0 = Mx(0, Mf((Mn(az, bz) - f - z0) / cell)), j1 = Mn(n - 1, Mc((Mx(az, bz) + f - z0) / cell));
    for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) {
      const q = jj * n + ii; if (!isS(cover[q])) continue;
      const d2 = segProj(x0 + ii * cell, z0 + jj * cell, ax, az, bx, bz)[3];
      if (d2 <= e * e) cover[q] = 14; else if (d2 <= f * f) nearS[q] = 1;
    }
  }
  for (let jj = 0; jj < n; jj++) for (let ii = 0; ii < n; ii++) {
    const q = jj * n + ii;
    if (nearS[q] && isS(cover[q]) && (ii > 0 && isS(cover[q - 1])) + (ii < n - 1 && isS(cover[q + 1])) + (jj > 0 && isS(cover[q - n])) + (jj < n - 1 && isS(cover[q + n])) < 2) cover[q] = 14;
  }
  return cover;
}

// [BLDG-B] Regional chunk roads cross without a shared vertex (Juso lines), so chunk-worker painted crosswalk pads and stop lines only at
// the few junctions that happened to share one (21 % of estimated signal junctions at Seomyeon, 32 % at Banwoldang). Citizens cross a road
// only over sidewalk or crosswalk pads (sidewalkAt(x, z, 2), public/npc/npc.js), so they could not cross at most regional junctions.
// Put a shared vertex where at-grade roads of class 1..4 cross and snap T junction ends, with the same noderizeWays the traffic graph uses
// (public/traffic-ext/regional.js, outside the bundle, loaded once). Bridges, class 0 and minor ways (class 5+) are left as they are.
let rxK = null;
// line points from offset o without vertices closer than 0.25 m to the previous kept one; the exact end point is kept (it may be a
// junction vertex shared with other lines); a line that collapses to one point comes back with 2 coordinates (dropped by the caller)
const dropTiny = (a, o = 0) => {
  const p = [a[o], a[o + 1]], n = a.length;
  for (let j = o + 2; j + 1 < n; j += 2) if (Mh(a[j] - p[p.length - 2], a[j + 1] - p[p.length - 1]) >= .25) p.push(a[j], a[j + 1]);
  if (p.length > 2 && (p[p.length - 2] !== a[n - 2] || p[p.length - 1] !== a[n - 1])) {
    p.length -= 2;
    while (p.length > 2 && Mh(a[n - 2] - p[p.length - 2], a[n - 1] - p[p.length - 1]) < .25) p.length -= 2;
    p.push(a[n - 2], a[n - 1]);
  }
  return p;
};
const nodeRoads = async roads => {
  rxK ||= import(/* @vite-ignore */ (typeof document < 'u' ? new URL('traffic-ext/regional.js', document.baseURI) : new URL('../traffic-ext/regional.js', import.meta.url)).href).catch(() => null);
  const rx = await rxK, J = [], keep = [];
  if (!rx) return roads;
  for (const r of roads) (r.c >= 1 && r.c <= 4 && !(r.flags & RFLAG_BRIDGE) &&
    (r.flags<REGIONAL_ROUTED || r.flags>=128) && r.pts.length >= 4 ? J : keep).push(r);
  if (J.length < 2) return roads;
  // Give the junction pass its own writable lines. The packed source points
  // and metadata stay untouched for other consumers of this road tile.
  const lines = J.map(({ c, w, pts }) => {
    const line = new Array(pts.length + 2);
    line[0] = c; line[1] = w;
    for (let i = 0; i < pts.length; i++) line[i + 2] = pts[i];
    return line;
  });
  const [A, O] = rx.noderizeWays(lines, J, undefined, true);
  // [BLDG-B] drop a vertex within 0.25 m of the previous one: noderizeWays puts a crossing or T junction point on a vertex the line
  // already has (the other line's segment ends there), and the zero-length segments gave the worker degenerate ribbon and junction
  // triangles (patchy junction surface, Seomyeon 35.15767,129.05908, gpu-a 1211-d)
  return keep.concat(A.map((a, i) => ({ ...O[i], pts: dropTiny(a, 2) })).filter(r => r.pts.length >= 4));
};
// Long road records are owned by one 500 m chunk even where they cross
// a second kilometre boundary. Include the paved half-width and shoulders
// at both ends, after noding. Most chunks need no extra bounds.
function roadReach(tx,tz,roads) {
  let box;
  for(const {c,w,pts:p} of roads)if(c<=4) {
    const pad=w/2+6;
    let last=false;
    for(let i=0;i<p.length;i+=2) {
      const x=p[i],z=p[i+1];
      const far=Mx(Math.abs(x-tx*500-250),Math.abs(z-tz*500-250))>325;
      if(i && (far || last)) {
        box ||= [x,z,x,z];
        box[0]=Mn(box[0],x-pad,p[i-2]-pad); box[1]=Mn(box[1],z-pad,p[i-1]-pad);
        box[2]=Mx(box[2],x+pad,p[i-2]+pad); box[3]=Mx(box[3],z+pad,p[i-1]+pad);
      }
      last=far;
    }
  }
  return box;
}
// The 2 km overview is shared by four independent 1 km terrain tiles.
// Each RGBA channel hides one quadrant only once the detailed tile is
// actually presented. Fully covered cells still skip both triangles.
function horizonCover({mat,x0,z0,nx,nz}) {
  const origin=[x0/1000,z0/1000],data=new Uint8Array((nx-1)*(nz-1)*4);
  const tex=new DataTexture(data,nx-1,nz-1);
  tex.needsUpdate=true;
  const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-coverage';
  mat.onBeforeCompile=(s,r)=>{
    previous.call(mat,s,r);
    s.uniforms.uTiles={value:tex};
    s.uniforms.uCorner={value:origin};
    s.fragmentShader='uniform sampler2D uTiles;uniform vec2 uCorner;\n'+s.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n'+
      'ivec2 ti=ivec2(floor(vTrW.xz/1000.)-uCorner);'+
      'if(texelFetch(uTiles,ti/2,0)[(ti.x&1)+2*(ti.y&1)]>.5)discard;'
    );
  };
  mat.addEventListener('dispose',()=>tex.dispose());
  return (tx,tz,q,masked)=>{
    data[q*4+((tx-origin[0])&1)+2*((tz-origin[1])&1)]=masked?255:0;
    // One changed texel. Adjacent uploads within the frame are combined.
    tex.addUpdateRange(q*4,4);
    tex.needsUpdate=true;
  };
}

// Terrain-only footprint selection. x0..x1 and z0..z1 already include the halo.
// massCut rounds to the nearest sample on a padded grid. The other passes
// use 30 m (coast), 7 m plus one cell (greenhouse), and 6 m (river).
// Allow one extra metre for the decimetre rounding in decodeBuildingSlot.
function terrainBounds(x0, z0, x1, z1, cell) {
  const pad = Mx((MASS_R + 2) * cell, 30, 7 + cell) + 1;
  return { x0: x0 - pad, z0: z0 - pad, x1: x1 + pad, z1: z1 + pad };
}

function decodeBuildingSlot(m, tx, tz, kp, bounds, onlyGreenhouses = false, signsOnly = false, trade) {
  const { u8, dv } = m, sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
  if (o1 <= o0 + 2) return null;
  let o = o0; const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE, dc = (q, b) => Mr((b - 250 + q / 64) * 10) * .1;
  const nb = dv.getUint16(o, true), blds = signsOnly ? null : bounds ? [] : new Array(nb); o += 2;
  // Reject only footprints entirely beyond the same side of the window.
  // SKRB stores coordinates in 1/64 m relative to the slot minus 250 m.
  let left, right, top, bottom;
  if (bounds) {
    left = (bounds.x0 - cx0 + 250) * 64; right = (bounds.x1 - cx0 + 250) * 64;
    top = (bounds.z0 - cz0 + 250) * 64; bottom = (bounds.z1 - cz0 + 250) * 64;
  }
  for (let k = 0; k < nb; k++) {
    const hd = dv.getUint16(o, true), h8 = u8[o + 2], ay = u8[o + 3], nv = hd & 15, kd = hd >>> 4 & 7; o += 4;
    if (signsOnly) { o += nv ? nv * 4 : 6; continue; }
    if (bounds) {
      if (onlyGreenhouses && !(hd & 8192)) { o += nv ? nv * 4 : 6; continue; }
      if (nv) {
        let outside = 15;
        for (let p = o; outside && p < o + 4 * nv; p += 4) {
          const x = dv.getUint16(p, true), z = dv.getUint16(p + 2, true);
          outside &= (x < left) | (x > right) << 1 | (z < top) << 2 | (z > bottom) << 3;
        }
        if (outside) { o += 4 * nv; continue; }
      } else {
        // The sum of half-sides bounds either rotated axis (quarter metres).
        const x = dv.getUint16(o, true), z = dv.getUint16(o + 2, true), r = (u8[o + 4] + u8[o + 5]) * 16;
        if (x + r < left || x - r > right || z + r < top || z - r > bottom) { o += 6; continue; }
      }
    }
    // KP has 16 roof swatches. Bits 4 and 5 carry the roof profile to its worker module.
    // Bit 13 outside KP: a plastic greenhouse, kind 7 (nothing else here has it). Its block is as high as the side walls and public/props/greenhouses.js puts the arched rows on it.
    // Bit 14 outside KP: a storage tank, a block of kind 7 with BFLAG_FILL (1) that public/props/tanks.js stands the real shape around.
    const green = !kp && hd >>> 13 & 1, vat = !kp && hd >>> 14 & 1, h = green ? 1.6 : h8 <= 180 ? Mx(3.5, h8 * .5) : 90 + (h8 - 180) * 5;
    const flags = packRoofFlags(vat ? 1 : hd >>> 7 & 1 ? BFLAG_GLASS : 0, (hd >>> 8 & 15) | (kp ? (hd >>> 13 & 3) << 4 : 0));
    let pts, cx = 0, cz = 0, x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    if (!nv) {
      cx = dc(dv.getUint16(o, true), cx0); cz = dc(dv.getUint16(o + 2, true), cz0);
      const hw = u8[o + 4] * .25, hd2 = u8[o + 5] * .25, a = ay * PI / 256, ux = cos(a) * hw, uz = sin(a) * hw, nx = -sin(a) * hd2, nz = cos(a) * hd2; o += 6;
      pts = [cx - ux - nx, cz - uz - nz, cx + ux - nx, cz + uz - nz, cx + ux + nx, cz + uz + nz, cx - ux + nx, cz - uz + nz];
      for (let i = 0; i < 8; i += 2) { x0 = Mn(x0, pts[i]); x1 = Mx(x1, pts[i]); z0 = Mn(z0, pts[i + 1]); z1 = Mx(z1, pts[i + 1]); }
    } else {
      pts = new Array(nv * 2);
      for (let i = 0; i < nv * 2; i += 2, o += 4) {
        const px = pts[i] = dc(dv.getUint16(o, true), cx0), pz = pts[i + 1] = dc(dv.getUint16(o + 2, true), cz0);
        cx += px; cz += pz; x0 = Mn(x0, px); x1 = Mx(x1, px); z0 = Mn(z0, pz); z1 = Mx(z1, pz);
      }
      cx /= nv; cz /= nv;
    }
    blds[bounds ? blds.length : k] = { h, k: green || vat ? 7 : kd, hEst: hd >> 12 & 1, flags, outline: !kp && nv >= 4, pts, cx, cz, x0, z0, x1, z1, a: (x1 - x0) * (z1 - z0) };
  }
  if (bounds) return { blds }; // Terrain never reads shop signs.
  const ns = o < o1 ? u8[o++] : 0, signs = [];
  for (let k = 0; k < ns && o + 6 <= o1; k++) {
    const sx = dc(dv.getUint16(o, true), cx0), sz = dc(dv.getUint16(o + 2, true), cz0), ct = u8[o + 4], ln = u8[o + 5]; o += 6;
    if (o + ln > o1) break;
    if (!trade || ct === trade.shop || ct === trade.alternate)
      signs.push([sx, sz, 0, ct, TD.decode(u8.subarray(o, o + ln))]);
    o += ln;
  }
  return { blds, signs };
}

function createKoreaStreamer({ scene, manifest, assetUrl, lakeMat, multi, seoulOv, seoulTilesByNum, seoulTile, terrainDetailInstaller, onWorldChange }) {
  const O = manifest.origin, KB = KOREA_WORLD_BOUNDS;
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
  let kov = null, atlas = null, horizon = null, gHex = 0, sCtx = null;
  let hanokXZ = [], precinctXZ = [], roadR = [], poiR = [], luR = [], urls = ['', ''], roofP = [[1, 2, 6, 8, 9, 15], [1, 3, 4, 5, 10, 14]];
  const demC = new Map(), demI = new Map(), chC = new Map(), chI = new Map(), xwSlotC = new Map(), xwSlotI = new Map(), lakeC = new Map(), lakeYC = new Map(), regXZ = [], placeXZ = [];
  let [hasBuildings, hasCover, hasSchools, hasRoads, hasCrossings, hasShops] = catalogueLayers([null, null, null, null, null, null]);

  const getCtx = () => sCtx ||= typeof OffscreenCanvas < 'u'
    ? new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true })
    : typeof document < 'u' ? mkCv(256, 256, { willReadFrequently: true })[1] : null;

  const roadSpec = (c = '', s = '', r) => {
    const t = `${c} ${s}`.toLowerCase();
    for (const [re, cls, w, rw] of roadR) if (re.test(t)) return cls < 0 ? null : [cls, r ? rw : w];
    return [4, 6.8];
  };
  const poiCat = (c = '', s = '') => { const i = poiR.findIndex(r => r.test(`${c} ${s}`.toLowerCase())); return i < 0 ? 5 : i; };

  // 2 km 격자 원거리 판은 해안 꼭짓점이 바다 쪽으로 1 km 넘게 번져, 섬,해안 앞바다에 평평한 초록 판이 깔렸다.
  // 낮은 해안 꼭짓점(바다 이웃 3칸 이상, 15 m 미만)은 원거리 판에서만 바다로 내린다 (가까운 해안선은 상세 타일이 그린다).
  function horizonOv(ov) {
    const { nx, nz } = ov, cv = ov.cover.slice(), h = ov.heights.slice();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const q = j * nx + i; if (ov.cover[q] === 3 || ov.heights[q] >= 15) continue;
      let n = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if ((di || dj) && a >= 0 && b >= 0 && a < nx && b < nz && ov.cover[b * nx + a] === 3) n++; }
      if (n >= 3) { cv[q] = 3; h[q] = 0; }
    }
    return { ...ov, cover: cv, heights: h };
  }
  function buildHorizon(ov) {
    if (!scene || !ov) return null;
    ov = horizonOv(ov);
    const qW = ov.nx - 1, qH = ov.nz - 1, sq = new Uint8Array(qW * qH);
    const r = buildOvMesh(scene, ov, {
      kr: 1, multi, em: gHex, hook: terrainDetailInstaller, name: atlas?.cfg?.k?.[17] || 'korea-horizon-skirt',
      mask: seoulOv && (idx => {
        const sX0 = seoulOv.x0 + 1e3, sX1 = seoulOv.x0 + (seoulOv.nx - 1) * seoulOv.cell - 1e3, sZ0 = seoulOv.z0 + 1e3, sZ1 = seoulOv.z0 + (seoulOv.nz - 1) * seoulOv.cell - 1e3;
        for (let j = 0; j < qH; j++) for (let i = 0; i < qW; i++) {
          const qx = ov.x0 + i * ov.cell, qz = ov.z0 + j * ov.cell;
          if (qx >= sX0 && qx + ov.cell <= sX1 && qz >= sZ0 && qz + ov.cell <= sZ1) { const q = j * qW + i; sq[q] = 1; idx.fill(0, q * 6, q * 6 + 6); }
        }
      }),
    });
    // Replacing the national overview (north on/off) also retires the
    // two lookup textures used to draw the visible row spans in one call.
    if (multi) r.mesh.geometry.addEventListener('dispose', () => {
      r.mesh._matricesTexture.dispose();
      r.mesh._indirectTexture.dispose();
    });
    return { ...r, coverTile:horizonCover(r), qW, qH, sq, source: ov, mT: new Set(), qC: new Uint8Array(qW * qH) };
  }

  // Detail can arrive before the overview. Replay only the masks still
  // visible when the distant terrain first appears.
  const earlyMasks = new Set();
  function setTileMasked(tx, tz, masked) {
    const h = horizon, k = tx * 65536 + tz;
    if (!h) {
      if (scene) masked ? earlyMasks.add(k) : earlyMasks.delete(k);
      return;
    }
    if (masked === h.mT.has(k)) return;
    masked ? h.mT.add(k) : h.mT.delete(k);
    const qi = Mf((tx * TERRAIN_TILE_SIZE + 500 - h.x0) / h.cell), qj = Mf((tz * TERRAIN_TILE_SIZE + 500 - h.z0) / h.cell);
    if (qi < 0 || qi >= h.qW || qj < 0 || qj >= h.qH) return;
    const q = qj * h.qW + qi; if (h.sq[q]) return;
    h.coverTile(tx,tz,q,masked);
    const prev = h.qC[q], next = h.qC[q] = Mx(0, prev + (masked ? 1 : -1));
    if (north?.relief?.mask(tx, tz, masked, q) || hills?.mask(tx, tz, q) || (prev >= 4) === (next >= 4)) return;
    ovSeg(h, q * 6, 6, next >= 4);
    h.iA.needsUpdate = true;
  }

  let north = null, southern = null, northPending;
  const northURL = globalThis.process?.versions?.node
    ? new URL('north-world.js', import.meta.url).href
    : new URL('app-ext/north-world.js', document.baseURI).href;
  // Keep public feature modules independent. The city renderer is requested
  // only on approach, with the same base URL as the map in Node and browsers.
  const northPart = name => import(/* @vite-ignore */ new URL(name, northURL).href);
  // The armistice landscape is local to the border. Approaching from KR
  // must never activate the KP provider or open a country data request.
  let zone, borderFactory, loadingBorder = false, retryBorder = 0;
  // Hills from 3 km to 17 km (far-hills.js). They end at the border, and Seoul keeps its own finer overview.
  let hills = null, hillsAt = 0;
  const borders = new Map();
  const beyondBorder = (x, z) => {
    if (z > -26000) return false;
    const k = Mf(x / 5000);
    if (k < -7) return true;
    if (!borders.has(k)) {
      const band = [];
      for (let d = 26000; d < 120000; d += 1000) if (nearDMZ(k * 5000, -d)) band.push(d);
      borders.set(k, band.length ? (band[0] + band.at(-1)) / 2 : 26000);
    }
    return -z > borders.get(k) - 2000;
  };
  function farHills(pos, THREE) {
    if (hills) { hills.update(pos.x, pos.z); return; }
    if (hillsAt === Infinity || Date.now() < hillsAt || !horizon || !demCanRead()) return;
    hillsAt = Infinity;
    northPart('far-hills.js').then(m => {
      const colours = COVER_COL.slice();
      colours[11] = [.213, .278, .107]; // the mean of the patchwork of fields (groundMottle)
      hills = m.createFarHills({ THREE, scene, host: {
        origin: O, colours, horizon: () => horizon, segment: ovSeg, installer: terrainDetailInstaller || (() => {}),
        skip: beyondBorder, elevation: (z, x, y) => getH16(z, x, y),
      } });
      hills.light(gHex);
    }).catch(() => { hillsAt = Date.now() + 60000; });
  }
  const mountain = mountainGrids();
  function scenery(pos, loaded, collider, season, tint, THREE, low) {
    const now = performance.now();
    sweep(pos, loaded, now);
    mountain.sweep(pos, loaded, now);
    farHills(pos, THREE);
    north?.update(pos, loaded, collider, season, tint);
    if (!nearDMZ(pos.x, pos.z)) {
      if (zone) { zone.dispose(); zone = null; }
      return;
    }
    if (!borderFactory) {
      if (!loadingBorder && Date.now() >= retryBorder) {
        loadingBorder = true;
        northPart('../dmz/border.js').then(m => { borderFactory = m.createBorder; })
          .catch(() => { retryBorder = Date.now()+60000; })
          .finally(() => { loadingBorder = false; });
      }
      return;
    }
    // An import finishing after a teleport has no side effects. Only the
    // live update can add geometry, using the current terrain and provider.
    zone ??= borderFactory({ THREE, scene, loaded, collider, heightAt, coverAt, terrain:getCachedT });
    zone.update(pos, north, season().k, low);
  }
  // Build a complete catalogue before publishing it. A bad pattern or
  // truncated list must leave the old region and place arrays untouched.
  const loadAtlas = tileFiles(1, async (_, signal) => {
    const bytes = await firstFile?.(KOREA_ATLAS_URL);
    let at;
    if (bytes) at = firstAtlas ? firstAtlas(bytes) : JSON.parse(new TextDecoder().decode(bytes));
    else {
      const r = await fetch(assetUrl(KOREA_ATLAS_URL), { signal });
      if (!r.ok) throw Error('Missing map catalogue');
      at = await r.json();
    }
    if (!at || ![at.mTiles, at.rTiles, at.xwTiles, at.regions].some(Array.isArray))
      throw Error('Invalid map catalogue');
    const layers = catalogueLayers([at.mTiles, at.lcTiles, at.sgTiles, at.rTiles, at.xwTiles]);
    // Shop names lie in files of 4 km, the other layers in files of 16 km.
    layers.push(catalogueLayers([at.shopTiles])[0]);
    const regions = (at.regions || []).map(([sido, sigungu, lat, lon, rKm]) => {
      const [x, z] = toXZ(lat, lon);
      return { sido, sigungu, lat, lon, x, z, rM: (rKm || 8) * 1e3 };
    });
    const places = (at.places || []).map(([name, sub, kind, lat, lon]) => {
      const [x, z] = toXZ(lat, lon);
      return { name, sub, kind, lat, lon, x, z };
    });
    const C = at.cfg;
    packTerraces(C?.pads);
    if (C) {
      const hanok = C.hanok.filter(c => !c[3]).map(([la, lo, r]) => [...toXZ(la, lo), r * r]);
      const precinct = C.hanok.filter(c => c[3]).map(([la, lo, r, kind, paved]) => [...toXZ(la, lo), r, kind, paved]);
      const roads = C.road.map(([re, ...a]) => [new RegExp(re), ...a]);
      const pois = C.poi.map(re => new RegExp(re)), land = C.lu.map(([re, k]) => [new RegExp(re), k]);
      hanokXZ = hanok; precinctXZ = precinct; urls = C.urls; roofP = C.roof;
      roadR = roads; poiR = pois; luR = land;
    }
    for (const region of regions) regXZ.push(region);
    for (const place of places) placeXZ.push(place);
    [hasBuildings, hasCover, hasSchools, hasRoads, hasCrossings, hasShops] = layers;
    atlas = at;
    return at;
  });
  const overview = tileFiles(1, async (_, signal) => {
    const r = await first(KOREA_OVERVIEW_URL) || await fetch(assetUrl(KOREA_OVERVIEW_URL), { signal });
    if (!r.ok) throw Error('Missing terrain overview');
    const buf = await r.arrayBuffer(), grid = decodeTerrainOverview(buf);
    const { x0, z0, nx, nz, cell } = grid;
    if (!Number.isFinite(x0 + z0) || nx < 2 || nz < 2 || cell !== 2 * TERRAIN_TILE_SIZE ||
        buf.byteLength !== 20 + 3 * nx * nz) throw Error('Invalid terrain overview');
    return grid;
  });
  function installOverview(grid) {
    if (!grid || southern) return;
    const base = north ? north.merge(grid) : grid;
    const mesh = buildHorizon(base);
    southern = grid; kov = base; horizon = mesh;
    for (const key of earlyMasks) {
      const tx = Mr(key / 65536);
      setTileMasked(tx, key - tx * 65536, true);
    }
    earlyMasks.clear();
  }
  const readyP = Promise.all([overview(), loadAtlas()]).then(async ([grid]) => {
    await globalThis.__koopWork?.turn();
    installOverview(grid);
    return { kov, atlas };
  });

  // Only the northern provider ever needs to replace or restore the
  // overview. Keep the southern grid and all the lifecycle hooks local.
  function enableNorth() {
    if (north) return Promise.resolve(north);
    return northPending ||= Promise.all([northPart('north-world.js'), northPart('north-land.js'), readyP])
      .then(([m,land]) => m.attachNorth({
        toXZ, scene, land, lakeMat, sampleTri, loadHeritage:northPart,
        horizon: () => horizon, hook: terrainDetailInstaller, build: buildOvMesh, segment: ovSeg
      }, {
        get southern() { return southern; }, buildHorizon, onWorldChange, chC, chI, lakeC, setTileMasked,
        replace(provider,base,mesh) { north=provider; kov=base; horizon=mesh; }
      })).finally(() => { northPending = null; });
  }
  function disableNorth() {
    north?.leave();
  }
  const inside=(t,x,z)=>t?Mn(x-t.x0,z-t.z0,t.x0+(t.nx-1)*t.cell-x,t.z0+(t.nz-1)*t.cell-z):-1;
  const height=(t,x,z)=>sampleTri(t.heights,t.nx,t.nz,t.x0,t.z0,t.cell,x,z);
  const macroHeightAt=(x,z)=>{
    const h=inside(kov,x,z)<0 ? 0 : height(kov,x,z);
    // Where the detailed DEM is unavailable, use the 100 m Seoul
    // overview inside its coverage. Feather into the 2 km grid.
    const d=inside(seoulOv,x,z);
    return d>0 ? h+(height(seoulOv,x,z)-h)*Mn(1,d/850) : h;
  };
  const macroCoverAt = (x, z) => { if (!kov) return 3; const i = Mr((x - kov.x0) / kov.cell), j = Mr((z - kov.z0) / kov.cell); return i < 0 || j < 0 || i >= kov.nx || j >= kov.nz ? 3 : kov.cover[j * kov.nx + i]; };
  const inKoreaTile = (tx, tz) => { const x = tx * TERRAIN_TILE_SIZE, z = tz * TERRAIN_TILE_SIZE; return x >= KB.x0 && x < KB.x1 && z >= KB.z0 && z < KB.z1; };
  const hasLandChunk = (tx, tz) => {
    const cx = tx * CHUNK_SIZE + 250, cz = tz * CHUNK_SIZE + 250;
    if (cx < KB.x0 || cx > KB.x1 || cz < KB.z0 || cz > KB.z1) return false;
    if (!kov || north?.owns(tx, tz)) return true;
    const ci = Mr((cx - kov.x0) / kov.cell), cj = Mr((cz - kov.z0) / kov.cell);
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const i = ci + di, j = cj + dj; if (i >= 0 && j >= 0 && i < kov.nx && j < kov.nz && kov.cover[j * kov.nx + i] !== 3) return true;
    }
    const mc = buildingFiles.peek(`${tx >> 5}_${tz >> 5}`), sl = ((tz & 31) << 5) | (tx & 31);
    return !!(mc && mc.dv.getUint32(8 + sl * 4, true) > mc.dv.getUint32(4 + sl * 4, true));
  };

  const cached = (cMap, iMap, k, fn) => {
    const h = lruG(cMap, k); if (h !== undefined) return Promise.resolve(h);
    let p = iMap.get(k); if (!p) iMap.set(k, p = fn().finally(() => { if (iMap.get(k) === p) iMap.delete(k); })); return p;
  };
  const regionFiles = buildings => tileFiles(18, async (key, signal) => {
    const type = buildings ? 'm' : 'r';
    const r = await first(`korea/${type}_${key}.bin`) || await fetchR(assetUrl(`korea/${type}_${key}.bin`), signal, 240);
    if (!r.ok) throw Error('Regional map unavailable');
    return regionPack(await inflateTile(r), buildings);
  });
  const buildingFiles = regionFiles(true), roadFiles = regionFiles(false);
  // More shop names for the middle of cities, where the building tile was full (scripts/build-regional-shops.mjs). Without the file a street keeps its first 80.
  const shopFiles = tileFiles(16, async (key, signal) => {
    const r = await fetchR(assetUrl(`korea/sn_${key}.json`), signal, 240);
    if (!r.ok) throw Error('Shop names unavailable');
    const tile = await r.json();
    deferShopPacking(shopFiles, key);
    return tile;
  });
  shopFiles.span = 4000; // metres one file covers, for the sweep of far sources
  const moreShops = async (tx, tz) => {
    if (!hasShops(tx >> 3, tz >> 3)) return [];
    const file = await shopFiles(`${tx >> 3}_${tz >> 3}`);
    return file && (file[(tz & 7) << 3 | tx & 7] || []); // null: the file did not arrive, the chunk asks for it again
  };
  const emptyMap = {};
  async function recovered(missing) {
    if (missing.atlas) return !!(atlas || await loadAtlas());
    const reads = missing.vectors?.map(([files, key]) => files(key)) || [];
    if (missing.buildings) reads.push(buildingFiles(missing.key));
    if (missing.roads) reads.push(roadFiles(missing.key));
    const results = await Promise.all(reads);
    // Like an empty crossing slot, a confirmed empty map ends polling
    // without replacing the visible roads or uploading identical geometry.
    if (results.length && results.every(r => r === emptyMap)) return [];
    return results.some(r => r && r !== emptyMap);
  }
  // The atlas lists every expected 16 km tile. An unlisted cell is
  // empty, but a 404 on a listed file can be a temporarily stale mirror.
  // ESA WorldCover 2021 (CC BY 4.0) has 40 m cells and an optional sea
  // bitmap (build-korea-landcover.py, build-korea-sea.mjs). Sentinel-2
  // school and pitch classes use 10 m cells (build-korea-school-grounds.py).
  const inflateGround = async r => {
    if (!r.ok) throw Error('Missing ground map');
    return new Uint8Array(await inflateTile(r));
  };
  const groundFiles = school => tileFiles(school ? 6 : 12, async (mk, signal) => {
    const [gx, gz] = mk.split('_').map(Number);
    const version = school && globalThis.document?.documentElement?.dataset?.sg;
    if (version && /^[a-f0-9]{12}$/.test(version)) {
      // The build publishes these beside the page, even with split assets.
      // A tab kept across a deployment may refer to an expired generation.
      const url = new URL(`korea/sp${version}_${mk}.bin`, document.baseURI).href;
      try {
        const r = await first(url) || await fetch(url, { signal });
        const raster = packedSchoolRaster(await inflateGround(r));
        return { gx, gz, n: 1600, cell: 10, raster };
      } catch (error) {
        if (signal?.aborted) throw error;
      }
    }
    const file = school ? `korea/sg_${mk}.bin` : `korea/lc_${mk}.bin`;
    const r = await first(file) || await fetchR(assetUrl(file), signal, 240);
    const u8 = await inflateGround(r), dv = new DataView(u8.buffer);
    const n = school ? 1600 : 400, cell = school ? 10 : 40, size = 8 + n * n;
    if ((u8.length !== size && (school || u8.length !== size + n * n / 8)) ||
        dv.getUint32(0, true) !== (school ? 0x47534b53 : 0x434c4b53) ||
        dv.getUint16(4, true) !== n || dv.getUint16(6, true) !== cell) throw Error('Invalid ground map');
    return school ? { gx, gz, n, cell, raster: schoolRaster(u8) } : { gx, gz, n, cell, u8 };
  });
  const coverFiles = groundFiles(false), schoolFiles = groundFiles(true);
  // National mid-block crossings are loaded with their 16 km road macro only when a regional chunk needs them.
  const crossingPack = tileFiles(18, async (key, signal) => {
    const r = await first(`korea/xw_${key}.bin`) || await fetchR(assetUrl(`korea/xw_${key}.bin`), signal, 240);
    if (!r.ok) throw Error('Crossings unavailable');
    return crossingIndex(await inflateTile(r));
  });
  const getCrossings = (tx, tz) => {
    const ck = `${tx},${tz}`;
    return cached(xwSlotC, xwSlotI, ck, async () => {
      await readyP;
      if (!atlas && !await loadAtlas()) return null;
      const key = `${tx >> 5}_${tz >> 5}`;
      if (!hasCrossings(tx >> 5, tz >> 5)) return lruS(xwSlotC, ck, [], 384);
      const index = await crossingPack(key);
      return index ? lruS(xwSlotC, ck, await rounds.crossings(crossingSlot(index, tx, tz), tx, tz), 384) : null;
    });
  };
  // [BLDG-B] tile roads along OSM ways closed to motor vehicles become pedestrian ways (PED_WAYS above)
  let pedF = null;
  const pedR = r => (pedF ||= pedWay(O))(r);
  const readRoadSlot = async (tx, tz, missing, rim) => {
    await readyP;
    const key = `${tx >> 5}_${tz >> 5}`;
    const kp = north?.owns(tx, tz);
    const m = kp ? await north.macro('r', tx, tz) : hasRoads(tx >> 5, tz >> 5) && await roadFiles(key);
    if (!m) {
      if (!kp && hasRoads(tx >> 5, tz >> 5)) missing?.(roadFiles, key);
      return null;
    }
    await kBrk(); // a macro tile resolves every slot read waiting on it in one task
    const { u8, dv } = m, sl = ((tz & 31) << 5) | (tx & 31), o0 = dv.getUint32(4 + sl * 4, true), o1 = dv.getUint32(8 + sl * 4, true);
    // A loaded empty cell is still authoritative. The coarse atlas is
    // useful when a file is missing, but a clipped overview line may run
    // through a neighbouring street more than a hundred metres away.
    if (o1 <= o0 + 2) return [];
    let o = o0; const ox = tx * CHUNK_SIZE + 250, oz = tz * CHUNK_SIZE + 250, nr = dv.getUint16(o, true), out = []; o += 2;
    for (let k = 0; k < nr; k++) {
      const c = u8[o++], flags = u8[o++], w = dv.getUint16(o, true) * .1, np = dv.getUint16(o + 2, true); o += 4;
      // The terrain needs only the part of each neighbouring slot that
      // reaches the rim. Test the packed coordinates before allocating.
      // Skip only if every point is beyond the same side. Allow for the
      // 30 m coast test, the stall clearance and a decimetre of rounding.
      if (rim) {
        const pad = Mx(30, w * .5 + 15) + .1;
        const left = (rim.x0 - ox - pad) * 10, right = (rim.x1 - ox + pad) * 10;
        const top = (rim.z0 - oz - pad) * 10, bottom = (rim.z1 - oz + pad) * 10;
        let outside = 15;
        for (let p = o; outside && p < o + 4 * np; p += 4) {
          const x = dv.getInt16(p, true), z = dv.getInt16(p + 2, true);
          outside &= (x < left) | (x > right) << 1 | (z < top) << 2 | (z > bottom) << 3;
        }
        if (outside) { o += 4 * np; continue; }
      }
      const pts = new Array(np * 2);
      for (let i = 0; i < np * 2; i += 2, o += 4) { pts[i] = ox + dv.getInt16(o, true) * .1; pts[i + 1] = oz + dv.getInt16(o + 2, true) * .1; }
      out.push({ c, w, flags, pts });
    }
    const all = out.flatMap(pedR), B = kp ? null : await tunnels('all');
    const open = B ? cutBores(all, B.at(tx, tz)) : all;
    return kp ? open : rounds.roads(open, tx, tz);
  };
  const rounds = createRounds({ assetUrl, tileFiles }); // surveyed roundabouts, one small table
  // Road tunnels outside Seoul (public/structs/korea-tunnels.js). One small table for the country. While it is missing the
  // roads stay on the ground as before, and a later chunk asks again.
  const tunnels = tileFiles(1, async (_, signal) => {
    const r = await fetch(assetUrl('data/korea-tunnels.bin'), { signal });
    if (!r.ok) throw Error('Missing tunnel table');
    return tunnelIndex(decodeTunnels(await r.arrayBuffer()));
  });
  const deckSurvey = createDeckSurvey({ assetUrl, tileFiles }); // surveyed viaducts and bridges
  const plazas = createPlazaGround(); // surveyed toll plazas and rest areas, kept clear of trees
  const trackside = createTrackside({ assetUrl, tileFiles }); // no trees on the railways
  const walkSurvey = createWalkSurvey({ assetUrl, tileFiles, roadPack: roadFiles }); // measured pavements and cycle tracks
  // Ground at both mouths, from the same DEM tiles as the terrain. A sample taken from the 2 km overview is not kept.
  const mouthGround = async ([x, z], sig) => {
    const [la, lo] = toLL(x, z), fx = l2x(lo, 14), fy = l2y(la, 14), mx = Mf(fx), my = Mf(fy), h16 = await getH16(14, mx, my, sig);
    return h16 ? [Mx(0, sampleH16(h16, fx, fy, mx, my)), 1] : [macroHeightAt(x, z), 0];
  };
  const levelTunnels = async (tx, tz) => {
    const B = await tunnels('all'); if (!B) return;
    await Promise.all(B.at(tx, tz).map(async t => {
      if (t.sure) return;
      const [[a, sa], [b, sb]] = await Promise.all([mouthGround(t.P[0]), mouthGround(t.P.at(-1))]);
      t.ya = a; t.yb = b; t.sure = sa && sb;
    }));
  };
  const levelled = t => t.ya != null;
  const boresOf = (tx, tz) => tunnels.peek('all')?.at(tx, tz).filter(levelled).map(({ id, P, D, L, w, ya, yb }) => ({ id, P, D, L, w, ya, yb }));
  const tunnelsNear = (x, z, r) => {
    const B = tunnels.peek('all'), out = new Set(); if (!B) return [];
    for (let a = Mf((x - r) / CHUNK_SIZE); a <= Mf((x + r) / CHUNK_SIZE); a++) for (let b = Mf((z - r) / CHUNK_SIZE); b <= Mf((z + r) / CHUNK_SIZE); b++) for (const t of B.at(a, b)) if (levelled(t)) out.add(t);
    return [...out];
  };
  const readSlot = async (tx, tz, missing, bounds, signsOnly = false) => {
    await readyP;
    const kp = north?.owns(tx, tz), key = `${tx >> 5}_${tz >> 5}`;
    const m = kp ? await north.macro('m', tx, tz) : hasBuildings(tx >> 5, tz >> 5) && await buildingFiles(key);
    if (!m) {
      if (!kp && hasBuildings(tx >> 5, tz >> 5)) missing?.(buildingFiles, key);
      return undefined;
    }
    await kBrk();
    return decodeBuildingSlot(m, tx, tz, kp, bounds, false, signsOnly);
  };

  // Same 500 m cell and trade codes as the sign painter. The existing
  // building and overflow caches share requests with streaming and NPCs.
  function searchShops(tx, tz, cachedTrade) {
    // Extra rural categories can inspect surrounding cells only in packs
    // already loaded by the game. Do not queue cold buildings or overflow
    // tiles, or keep a second sign cache. Skip unrelated UTF-8 strings.
    if (!cachedTrade) return loadShopSigns(tx, tz);
    if (north?.owns(tx, tz)) return [];
    const key = (tx >> 5) + '_' + (tz >> 5);
    const pack = buildingFiles.peek(key);
    if (!pack) return [];
    const slot = decodeBuildingSlot(pack, tx, tz, false, undefined, false, true, cachedTrade);
    if (!slot) return [];
    const extra = shopFiles.peek(`${tx >> 3}_${tz >> 3}`)?.[(tz & 7) << 3 | tx & 7];
    appendShopSigns(extra, tx, tz, (x, z, code, name) => {
      if (code === cachedTrade.shop || code === cachedTrade.alternate)
        slot.signs.push([x, z, 0, code, name]);
    });
    return krSigns(slot.signs);
  }
  async function loadShopSigns(tx, tz) {
    await readyP;
    if (north?.owns(tx, tz)) return [];
    if (!atlas && !await loadAtlas()) return null;
    let missing = false;
    const slot = await readSlot(tx, tz, () => { missing = true; }, undefined, true);
    if (missing) return null;
    if (!slot) return [];
    // build-regional-shops writes overflow only when the 80 places in
    // a regular cell filled up. Sparse villages need no extra request.
    const signs = slot.signs;
    if (signs.length >= 80) {
      appendShopSigns(await moreShops(tx, tz), tx, tz, (x, z, trade, name) => signs.push([x, z, 0, trade, name]));
    }
    return krSigns(signs);
  }

  const tileLoop = (x0, z0, x1, z1, z, fn) => {
    const [laN, loW] = toLL(x0, z0), [laS, loE] = toLL(x1, z1), out = [];
    for (let mx = Mf(l2x(loW, z)), m1 = Mf(l2x(loE, z)); mx <= m1; mx++)
      for (let my = Mf(l2y(laN, z)), y1 = Mf(l2y(laS, z)); my <= y1; my++) out.push(fn(mx, my));
    return out;
  };

  // [BLDG-C] DEM misses (gpu-a shots-1214-y, Mokpo Yudalsan 34.7880,126.3780: ground 15 to 18 m, the 2 km overview mean, on a 199 m DEM hill;
  // every spot of that shot read the overview, so all its terrarium requests failed). A failed request (network error, a non-404 status
  // after the retry) is not cached, but the tile built on the overview was, and it stayed flat for the whole visit. Each tile built while
  // a DEM tile it needed failed is recorded here (where DEM can be read at all: a 2D canvas, createImageBitmap and the tile URL); the
  // streamer treats it as a fast tile and builds it again after DEM_RETRY_MS (doubling per miss, up to DEM_RETRY_MAX), clean builds clear it.
  // A DEM 404 means no elevation there. Locally listed ground files
  // have their own retry clocks. If both fail, respect the DEM delay.
  const demMiss = new Map(), demCanRead = () => !!urls[1] && typeof createImageBitmap !== 'undefined' && !!getCtx();
  // Share the local samples for each region across tiles. A bad download
  // can recover on a later retry even when the online DEM is still down.
  const demPatches = tileFiles(2, async (path, signal) => {
    const r = await fetch(assetUrl(path), { signal });
    if (!r.ok) throw Error('Missing hill samples');
    const samples = decodeDemPatches(await r.arrayBuffer());
    if (!samples.length) throw Error('Incomplete hill samples');
    return samples;
  });
  const demWait = (tx, tz) => {
    const m = demMiss.get(`${tx},${tz}`);
    if (!m || (m.overview && southern) || (m.catalogue && atlas)) return false;
    if (!m.n) return (!m.overview || overview.waiting()) && (!m.catalogue || loadAtlas.waiting()) &&
      !m.layers?.some(([files, name]) => !files.waiting(name));
    return Date.now() < m.t + Mn(DEM_RETRY_MAX, DEM_RETRY_MS * 2 ** (m.n - 1));
  };
  // One elevation image often serves multiple 1 km terrain tiles and
  // the distant hills. A caller owns its wait, never another tile's fetch.
  async function getH16(z, mx, my, sig) {
    sig?.throwIfAborted();
    const key = `${z}/${mx}/${my}`, hit = lruG(demC, key);
    if (hit !== undefined) return hit;
    let job = demI.get(key);
    if (!job) {
      job = { owner: new AbortController(), readers: 0 };
      demI.set(key, job);
      job.result = loadElevation(key, job.owner).finally(() => {
        if (demI.get(key) === job) demI.delete(key);
      });
    }
    job.readers++;
    try { return await waitForMap(sig, () => job.result); }
    finally {
      if (!--job.readers && demI.get(key) === job) {
        demI.delete(key);
        job.owner.abort();
      }
    }
  }

  async function loadElevation(key, owner) {
    const { signal } = owner;
    // Keep the retry timeout independent of the order readers joined,
    // including browsers without AbortSignal.any.
    const deadline = globalThis.AbortSignal?.timeout?.(DEM_TIMEOUT_MS);
    const expire = () => owner.abort(new DOMException('Elevation timed out', 'TimeoutError'));
    const timer = deadline ? null : setTimeout(expire, DEM_TIMEOUT_MS);
    deadline?.addEventListener('abort', expire, { once: true });
    try {
      const ctx = getCtx(); if (!ctx || typeof createImageBitmap > 'u' || !urls[1]) return null;
      const res = await fetchR(`${urls[1]}${key}.png`, signal, 220);
      signal.throwIfAborted();
      if (!res.ok) return res.status === 404 ? lruS(demC, key, null, 96) : null;
      const image = await res.blob();
      signal.throwIfAborted();
      const bmp = await createImageBitmap(image);
      try {
        // The platform decoder cannot be cancelled. A return trip may
        // already own this key by the time the old bitmap arrives.
        signal.throwIfAborted();
        ctx.clearRect(0, 0, 256, 256);
        ctx.drawImage(bmp, 0, 0);
      } finally { bmp.close?.(); }
      const d = ctx.getImageData(0, 0, 256, 256).data, h16 = new Int16Array(65536);
      for (let i = 0, p = 0; i < 65536; i++, p += 4) h16[i] = Mx(-500, Mn(32700, Mr((d[p] * 256 + d[p + 1] + d[p + 2] / 256 - 32768) * 10)));
      fillPits(h16);
      return lruS(demC, key, h16, 96);
    } catch (e) {
      if (e?.name === 'AbortError' && signal.reason?.name !== 'TimeoutError') throw e;
      return null;
    } finally {
      if (timer !== null) clearTimeout(timer);
      deadline?.removeEventListener('abort', expire);
    }
  }

  // The regular 10 m ground and 20 m relief grids share one projection
  // per row. This cursor lives only for the current build, including retries.
  const elevationReader = (tm, zoom) => {
    if (!tm.size) return () => null;
    let lastZ, fy, mx, my, tile;
    return (x, z) => {
      if (lastZ !== z) {
        lastZ = z;
        fy = l2y(O.lat - z / O.kz, zoom);
      }
      const fx = l2x(O.lon + x / O.kx, zoom);
      if (mx !== Mf(fx) || my !== Mf(fy)) {
        mx = Mf(fx); my = Mf(fy);
        tile = tm.get(`${mx}_${my}`);
      }
      return tile ? sampleH16(tile, fx, fy, mx, my) : null;
    };
  };
  const sampleH16 = (h16, fx, fy, mx, my) => {
    const px = Mn(255, Mx(0, (fx - mx) * 256 - .5)), py = Mn(255, Mx(0, (fy - my) * 256 - .5));
    const x0 = Mf(px), y0 = Mf(py), x1 = Mn(255, x0 + 1), y1 = Mn(255, y0 + 1), u = px - x0, v = py - y0, g = (x, y) => h16[y * 256 + x] * .1;
    return (g(x0, y0) * (1 - u) + g(x1, y0) * u) * (1 - v) + (g(x0, y1) * (1 - u) + g(x1, y1) * u) * v;
  };

  const vectorMap = vectorSource();
  const sweep = regionalSourceSweep((x, z) => {
    const [la, lo] = toLL(x, z);
    return [l2x(lo, 14), l2y(la, 14)];
  }, demC, vectorMap, [buildingFiles, roadFiles, coverFiles, schoolFiles, shopFiles, crossingPack], emptyMap);
  function vectorSource() {
    // [BLDG-B] nameRev: count of loaded tiles that brought road names; src/traffic/index.js re-picks the regional signal plates when it
    // changes (a plate placed before its tile loaded stayed hidden: gpu-a shots-1213-x, 0 OSM-named plates in the browser)
    let nameRev = 0;
    // Share the catalogue and each z14 request. A missing endpoint (404)
    // has no features here. A failed download must not settle the cache.
    const template = tileFiles(1, async (_, signal) => {
      const res = await fetch(urls[0], { signal });
      if (res.status === 404) return emptyMap;
      if (!res.ok) throw Error('Map catalogue unavailable');
      const { tiles } = await res.json();
      const tpl = Array.isArray(tiles) && tiles.find(t =>
        typeof t === 'string' && t.includes('{z}') && t.includes('{x}') && t.includes('{y}'));
      if (!tpl) throw Error('Missing map address');
      return tpl;
    });
    const vectors = tileFiles(56, async (key, signal) => {
      const [mx, my] = key.split('_').map(Number), tpl = template.peek();
      const res = await fetchR(tpl.replace('{z}', 14).replace('{x}', mx).replace('{y}', my), signal, 250);
      if (res.status === 404 || res.status === 204) return emptyMap;
      if (!res.ok) throw Error('Map tile unavailable');
      const rd = decodeMVT(await res.arrayBuffer()), C = atlas?.cfg || {}, K = C.k;
      const proj = (r, ext, cl) => {
        const n = r.length - (cl && r.length >= 4 && r[0] === r.at(-2) && r[1] === r.at(-1) ? 2 : 0); if (n < (cl ? 6 : 4)) return null;
        const pts = new Float32Array(n); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, cx = 0, cz = 0;
        for (let i = 0; i < n; i += 2) {
          const wx = Mr((t2lo(mx + r[i] / ext, 14) - O.lon) * O.kx * 10) * .1, wz = Mr(-(t2la(my + r[i + 1] / ext, 14) - O.lat) * O.kz * 10) * .1;
          pts[i] = wx; pts[i + 1] = wz; cx += wx; cz += wz; x0 = Mn(x0, wx); x1 = Mx(x1, wx); z0 = Mn(z0, wz); z1 = Mx(z1, wz);
        }
        return { pts, x0, z0, x1, z1, cx: cx / (n >> 1), cz: cz / (n >> 1) };
      };
      const r0 = [], b0 = [], w0 = [], ww0 = [], z0 = [], p0 = [];
      for (const f of rd(K[0])) {
        const P = f.props; if (f.type !== 2 || P[K[8]] === K[9]) continue;
        const sp = roadSpec(P.class, P[K[16]], !!P.ramp); if (!sp) continue;
        const fl = (P[K[8]] === K[10] ? RFLAG_BRIDGE : 0) | (P[K[11]] ? RFLAG_ONEWAY : 0);
        for (const r of f.rings) { const pr = proj(r, f.extent, 0); if (pr) r0.push(...pedR({ c: sp[0], w: sp[1], fl, ...pr })); }
      }
      for (const f of rd(K[1])) {
        const P = f.props; if (f.type !== 3 || P[K[12]]) continue;
        const rh = +(P[K[13]] || 0), c = /^#[\da-f]{6}$/i.test(P[K[14]]) ? P[K[14]] : null;
        for (const r of f.rings) {
          if (rArea(r) <= 0) continue;
          const pr = proj(r, f.extent, 1); if (!pr || pr.x1 - pr.x0 > 460 || pr.z1 - pr.z0 > 460) continue;
          const Q = pr.pts, nv = Q.length >> 1, a = Ma(rArea(Q)) * .5; if (a < 13) continue;
          let maxE = 0, ax = 1, az = 0, u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
          for (let i = 0; i < nv; i++) { const j = (i + 1) % nv, dx = Q[j * 2] - Q[i * 2], dz = Q[j * 2 + 1] - Q[i * 2 + 1], L = Mh(dx, dz); if (L > maxE) { maxE = L; ax = dx / L; az = dz / L; } }
          for (let i = 0; i < nv; i++) { const u = Q[i * 2] * ax + Q[i * 2 + 1] * az, v = -Q[i * 2] * az + Q[i * 2 + 1] * ax; u0 = Mn(u0, u); u1 = Mx(u1, u); v0 = Mn(v0, v); v1 = Mx(v1, v); }
          const ow = Mx(.5, u1 - u0), od = Mx(.5, v1 - v0), md = Mn(ow, od), as = Mx(ow, od) / md;
          if (md >= 2.3 && as <= 16) b0.push({ ...pr, rh, c, a, md, as });
        }
      }
      for (const f of rd(K[2])) {
        if (f.type !== 3) continue;
        const P = f.props, cls = String(P.class || ''), sea = cls === 'ocean' || cls === 'sea', lake = LAKE_CLS.has(cls), inter = !!P.intermittent, id = P.id || 0;
        const o = [], h = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
        for (const r of f.rings) { const sa = rArea(r), pr = proj(r, f.extent, 1); if (!pr) continue; x0 = Mn(x0, pr.x0); x1 = Mx(x1, pr.x1); z0 = Mn(z0, pr.z0); z1 = Mx(z1, pr.z1); (sa >= 0 ? o : h).push(pr); }
        if (o.length) w0.push({ o, h, x0, z0, x1, z1, cls, sea, lake, inter, id });
      }
      for (const f of rd(K[3])) {
        const P = f.props; if (f.type !== 2 || P[K[8]] === K[9]) continue;
        const w = C.ww?.[P.class] || 9;
        for (const r of f.rings) { const pr = proj(r, f.extent, 0); if (pr) ww0.push({ ...pr, w }); }
      }
      const addZ = (i, fn) => { for (const f of rd(K[i])) { const zk = f.type === 3 && fn(f.props.class, f.props); if (zk) for (const r of f.rings) if (rArea(r) > 0) { const pr = proj(r, f.extent, 1); if (pr) z0.push({ zk, ...pr }); } } };
      addZ(4, c => luR.find(([re]) => re.test(c))?.[1] || 0);
      addZ(5, (c, P) => C.lcs?.[P[K[16]]] || C.lc?.[c] || 0);
      addZ(6, () => 2);
      for (const f of rd(K[7])) {
        const P = f.props, nm = f.type === 1 && f.rings.length && (P[K[15]] || P.name); if (!nm || nm.length < 2) continue;
        const r = f.rings[0], [wx, wz] = toXZ(t2la(my + r[1] / f.extent, 14), t2lo(mx + r[0] / f.extent, 14));
        p0.push([Mr(wx * 10) * .1, Mr(wz * 10) * .1, poiCat(P.class, P[K[16]]), nm, P.class === 'place_of_worship' && P[K[16]] === 'christian']);
      }
      // [BLDG-B] road names for the regional signal plates: OSM name:ko (else name) and name:en of each way (OpenMapTiles layer
      // transportation_name, ODbL), only names with Hangul; c: class as the plate picker ranks it (1 motorway to primary, 2 secondary,
      // 3 tertiary, 4 other). Indexed on first use by roadNamesAt below
      const n0 = [], NC = { motorway: 1, trunk: 1, primary: 1, secondary: 2, tertiary: 3 };
      for (const f of rd('transportation_name')) {
        const P = f.props, ko = f.type === 2 && (P[K[15]] || P.name); if (!ko || !/[\uac00-\ud7a3]/.test(ko)) continue;
        for (const r of f.rings) { const pr = proj(r, f.extent, 0); if (pr) n0.push({ ko, en: P['name:en'] || P.name_en || '', c: NC[P.class] || 4, pts: pr.pts }); }
      }
      if (n0.length) nameRev++;
      const tx0 = (t2lo(mx, 14) - O.lon) * O.kx, tx1 = (t2lo(mx + 1, 14) - O.lon) * O.kx;
      const tz0 = -(t2la(my, 14) - O.lat) * O.kz, tz1 = -(t2la(my + 1, 14) - O.lat) * O.kz;
      return { x0: Mn(tx0, tx1), x1: Mx(tx0, tx1), z0: Mn(tz0, tz1), z1: Mx(tz0, tz1), r: r0, b: b0, w: w0, ww: ww0, z: z0, p: p0, n: n0 };
    });

    // Remember which tiles the view needs even when the first request
    // for the catalogue fails. Its return alone does not change the scene.
    async function retry(key) {
      const tpl = await template();
      return !tpl || tpl === emptyMap ? tpl : vectors(key);
    }
    retry.waiting = key => template.waiting() || vectors.waiting(key);

    async function box(x0, z0, x1, z1, missing, sig) {
      if (!urls[0]) return [];
      const tpl = await template();
      sig?.throwIfAborted();
      if (tpl === emptyMap) return [];
      const tiles = await Promise.all(tileLoop(x0, z0, x1, z1, 14, async (mx, my) => {
        const key = `${mx}_${my}`, data = tpl && await vectors(key);
        if (!data) missing(retry, key);
        return data;
      }));
      return tiles.filter(tile => tile && tile !== emptyMap);
    }
    return { box, peek: vectors.peek, prune: vectors.prune, get nameRev() { return nameRev; } };
  }

  // Water in the baked land cover within BEACH_M of the tile: only then can a beach reach it, and the map tiles around it are worth a request
  async function nearSea(x0, z0, x1, z1, getLc) {
    const L = 16e3;
    for (let gz = Mf((z0 - BEACH_M) / L); gz <= Mf((z1 + BEACH_M) / L); gz++) for (let gx = Mf((x0 - BEACH_M) / L); gx <= Mf((x1 + BEACH_M) / L); gx++) {
      const t = await getLc(gx, gz); if (!t) continue;
      const c = v => Mn(t.n - 1, Mx(0, Mf(v))), s = t.cell || 40, X = t.gx * L, Z = t.gz * L;
      for (let j = c((z0 - BEACH_M - Z) / s), j1 = c((z1 + BEACH_M - Z) / s); j <= j1; j++) for (let i = c((x0 - BEACH_M - X) / s), i1 = c((x1 + BEACH_M - X) / s); i <= i1; i++) { const k = j * t.n + i; if (t.u8[8 + k] === 13 && t.u8[8 + t.n * t.n + (k >> 3)] & (1 << (k & 7))) return true; }
    }
    return false;
  }

  async function buildTerrain(tx, tz, sig, fast = false) {
    await readyP;
    // The catalogue supplies the elevation URL, land cover and hill pads.
    // A first build without those inputs cannot be a final terrain tile.
    if (!southern || !atlas) {
      const [grid] = await Promise.all([
        !southern && overview(),
        !atlas && !north?.terrainAt(tx, tz) && loadAtlas(),
      ]);
      installOverview(grid);
    }
    const key = `${tx},${tz}`, noGrid = !southern;
    const n = 105, cell = 10, halo = 2, x0 = tx * TERRAIN_TILE_SIZE - 20, z0 = tz * TERRAIN_TILE_SIZE - 20, x1 = x0 + 1040, z1 = z0 + 1040, zm = fast ? 12 : 14;
    if (north?.terrainAt(tx, tz)) {
      const owner = north, { heights, cover, lake } = await owner.terrain(tx, tz);
      if (owner !== north) throw new DOMException('Region changed', 'AbortError');
      if (noGrid) demMiss.set(key, { overview: true, n: 0 }); else demMiss.delete(key);
      lruS(lakeC, key, lake, 128);
      const tile = encodeTerrainTile({ tx, tz, cell, n, halo, heights, cover });
      // The northern reader makes both grids anew for each call and keeps neither. The tile holds its own rounded copy,
      // so they leave memory now instead of waiting for the browser's clean up (1.7 MB in 20 s of flight over the capital).
      for (const a of [heights, cover]) if (a.buffer instanceof ArrayBuffer && a.byteLength === a.buffer.byteLength) a.buffer.transfer?.(0);
      return tile;
    }
    const noAtlas = !atlas;
    const land = !fast && hasLandChunk(tx * 2, tz * 2);
    // WorldCover sea fallback (no map tiles: offline, blocked, or a fast tile, which never reads them) and its no-DEM shore easing run on
    // fast tiles too: without them a fast tile drew a lagoon or harbour as paved land 1.7 m up while the full tile drew sea at 0, a grey
    // slab over teal water until the upgrade landed (Sokcho Cheongcho channel, gpu-a shots-1214-p 2)
    const seaFb = land || fast && hasLandChunk(tx * 2, tz * 2);
    // Include the neighbouring files used by the shoreline and river
    // passes. A gap in either pass can change the final height or cover.
    let layers;
    function missing(files, name) {
      // Up to sixteen building or road slots can share one map file.
      if (!layers?.some(([f, k]) => f === files && k === name)) (layers ??= []).push([files, name]);
    }
    async function layer(has, files, gx, gz) {
      if (!has(gx, gz)) return null;
      const name = `${gx}_${gz}`;
      const data = await files(name);
      if (!data) missing(files, name);
      return data;
    }
    const getLc = (gx, gz) => layer(hasCover, coverFiles, gx, gz);
    const LM = 16e3, LCM = BEACH_M + 80, lcs = [];
    for (let gz = Mf((z0 - LCM) / LM); gz <= Mf((z1 + LCM) / LM); gz++) for (let gx = Mf((x0 - LCM) / LM); gx <= Mf((x1 + LCM) / LM); gx++) lcs.push(getLc(gx, gz));
    const sgs = []; if (land) for (let gz = Mf(z0 / LM); gz <= Mf(z1 / LM); gz++) for (let gx = Mf(x0 / LM); gx <= Mf(x1 / LM); gx++) sgs.push(layer(hasSchools, schoolFiles, gx, gz));
    const [dEnt, mvts, sks, rSlots, lcT, sgT] = await Promise.all([
      // DEM box widened by the bump filter's margin (BUMP_M), so the filter sees the same samples on every tile
      Promise.all(tileLoop(x0 - BUMP_M, z0 - BUMP_M, x1 + BUMP_M, z1 + BUMP_M, zm, (mx, my) => getH16(zm, mx, my, sig).then(v => [`${mx}_${my}`, v]))),
      land ? waitForMap(sig, () => vectorMap.box(x0, z0, x1, z1, missing, sig)) : [],
      land ? Promise.all([[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => readSlot(tx * 2 + a, tz * 2 + b, missing))) : [],
      land ? Promise.all([[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => readRoadSlot(tx * 2 + a, tz * 2 + b, missing))) : [],
      Promise.all(lcs),
      Promise.all(sgs),
    ]);
    // The rest is pure computation on these inputs. Tiles that waited on the same DEM requests resume in one microtask run, and each
    //   takes 100 ms or more (Gyeongju arrival: a 0.6 s frame on a fast laptop). Start in a task of its own and hand the frame back about
    //   every 8 ms at the phase and row breaks below; the result is the same, only spread over frames.
    await yieldT();
    const brk = kBrk;
    // 40 m WorldCover cells drawn on the 10 m terrain grid: a nearest lookup gave stair-step blocks. Each sample now takes a
    // tent-weighted vote (radius 1.25 cells) over the 4x4 nearby cells at a gently warped point, so class edges follow smooth, organic curves.
    // Class 14 marks connected sea in the optional WorldCover bitmap.
    // Vote all water as one surface, including at a river mouth.
    const lcValue=(t,k)=>{
      const c=t.u8[8+k];
      return c===13 && (t.u8[8+t.n*t.n+(k>>3)]&(1<<(k&7))) ? 14 : c;
    };
    const lcRaw = (gi, gj) => {
      for (const t of lcT) if (t) { const i = gi - t.gx * t.n, j = gj - t.gz * t.n; if (i >= 0 && j >= 0 && i < t.n && j < t.n) return lcValue(t,j*t.n+i); }
      return 255;
    };
    const lcCell = lcT.find(Boolean)?.cell || 40, lcV = new Float32Array(16);
    // A 40 m cell contributes to many 10 m votes. Decode once per tile,
    // including the beach pass, the 13 m warp and the two outer taps.
    const lo = v => Mf((v - BEACH_M - 13) / lcCell - .5) - 1;
    const hi = v => Mf((v + BEACH_M + 13) / lcCell - .5) + 2;
    const lx = lo(x0), lz = lo(z0), cols = hi(x1) - lx + 1, rows = hi(z1) - lz + 1;
    const votes = new Uint8Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) votes[j * cols + i] = lcRaw(lx + i, lz + j);
    const lcAt = (wx, wz) => {
      const w1 = lcWarp(wx, wz, 23.7), w2 = lcWarp(wx + 517, wz - 331, 23.7);
      const u = (wx + w1 * 13) / lcCell - .5, v = (wz + w2 * 13) / lcCell - .5;
      const i0 = Mf(u), j0 = Mf(v); lcV.fill(0); let best = 255, bw = 0;
      for (let dj = -1; dj <= 2; dj++) { const wz_ = 1 - Ma(j0 + dj - v) / 1.25; if (wz_ <= 0) continue;
        for (let di = -1; di <= 2; di++) { const wx_ = 1 - Ma(i0 + di - u) / 1.25; if (wx_ <= 0) continue;
          let c = votes[(j0 + dj - lz) * cols + i0 + di - lx];
          if(c>14)continue;
          const weight=wx_*wz_;
          if(c===14){lcV[14]+=weight;c=13;}
          const w=lcV[c]+=weight;
          if(w>bw){bw=w;best=c;}
        }
      }
      return best===13&&lcV[14]*2>bw ? 14:best;
    };
    const hasL = new Uint8Array(n * n), lcW = new Uint8Array(n * n);
    // a tile that already missed its DEM (blocked network, not one failed request: that usually recovers on the DEM_RETRY_MS rebuild)
    const missedBefore = demMiss.get(key)?.n || 0;
    const miss = demCanRead() && dEnt.some(([k, v]) => !v && !demC.has(`${zm}/${k.replace('_', '/')}`));
    const dMap = new Map(dEnt.filter(([, v]) => v)), heights = new Float32Array(n * n), cover = new Uint8Array(n * n);
    const elevation = elevationReader(dMap, zm);
    // The fast 120 m terrain averages the river and the ridge into a
    // single hillside. The detailed terrain already has the 30 m source.
    const bend = tx >= 79 && tx <= 81 && (tz === 147 || tz === 148);
    const site = SITE_DEM.find(([, , x, z, r]) =>
      x0 <= x + r && x1 >= x - r && z0 <= z + r && z1 >= z - r);
    const localDem = bend ? 'data/chogang.bin' : site?.[0];
    // The 2 km overview loses both valley floors. Only fill holes in the live DEM, even on fast tiles.
    // Bounds include the 20 m shared rim of each tile (scripts/bake-east-relief.mjs).
    const valley = tx >= 143 && tx <= 147 && tz >= 20 && tz <= 24 ? 'data/arihills.bin'
      : tx >= 120 && tx <= 126 && tz >= 63 && tz <= 68 ? 'data/yangbangsan.bin' : null;
    // Graded streets in Pangyo need their neighbours at the same resolution
    // when a missing elevation tile leaves just the coarse overview.
    const northPangyo = tx >= 8 && tx <= 10 && tz >= 17 && tz <= 18;
    const pangyo = northPangyo || tx >= 10 && tx <= 12 && tz >= 17 && tz <= 19 ? 'data/pangyo.bin' : null;
    const relief = valley || pangyo;
    const missingDEM = (localDem || relief || missedBefore) && dEnt.some(([, v]) => !v);
    const pats = localDem
      ? (fast || missingDEM ? await waitForMap(sig, () => demPatches(localDem)) : null)
      : (missingDEM ? await demPatches(relief || DEM_PATCHES_URL) : null);
    if (relief && missingDEM && !pats) missing(demPatches, relief);
    if (site && (fast || missingDEM) && !pats) missing(demPatches, localDem);
    const chogang = tx === 80 && bend && (pats || !fast && !missingDEM)
      ? await import('./chogang.js').catch(() => null) : null;
    // Avoid a temporary pair per grid point when offline. The inside
    // of a local patch doesn't need a second, coarse elevation lookup.
    // Blend the deeper valley floors back into the overview over 1.2 km.
    // The older Pangyo file contains just the station and first valley.
    const extra = pangyo && pats?.length > 1;
    const terraces = northPangyo && extra ? pats.slice(1) : null;
    const local = extra ? pats.slice(0, 1) : pats;
    const basePatch = (x, z) => local?.length ? patchHeight(local, x, z, valley ? 1200 : pangyo ? 80 : undefined) : null;
    // Fade the northern hills into the existing patch and the overview.
    // The upper edge of the station district keeps its original heights.
    const patch = !terraces ? basePatch : (x, z) => {
      const north = patchHeight(terraces, x, z);
      if (!north || !north[1]) return basePatch(x, z);
      const t = north[1];
      if (t === 1) return north;
      const base = basePatch(x, z);
      if (!base) return north;
      const s = (1 - t) * base[1];
      return [(north[0] * t + base[0] * s) / (s + t), s + t];
    };
    const fallback = (x, z, p = patch(x, z)) => {
      if (p?.[1] === 1) return p[0];
      const m = macroHeightAt(x, z);
      if (!p) return m;
      const t = p[1], w = valley ? t * t * (3 - 2 * t) : t;
      return p[0] * w + m * (1 - w);
    };
    // A coarse DEM can put a harbour on a hillside. Use the precomputed
    // sea connection, independent of which terrain tile loads first.
    const noDem = new Uint8Array(n * n); let anyNoDem = false;
    for (let j = 0; j < n; j++) { if ((j & 15) === 15) await brk(); for (let i = 0, wz = z0 + j * cell; i < n; i++) {
      const wx = x0 + i * cell, q = j * n + i, dh = elevation(wx, wz);
      const p = dh === null ? patch(wx, wz) : null, h = dh ?? fallback(wx, wz, p), mc = macroCoverAt(wx, wz);
      // a cell fully inside a hill patch counts as DEM ground (the offline coast easing below must not pull it down to the shore)
      if (dh === null && p?.[1] !== 1) { noDem[q] = 1; anyNoDem = true; }
      if (h <= .12 && mc === 3) cover[q] = 3; else { heights[q] = Mx(0, h); /* no OSM map tiles (offline, blocked): WorldCover water near sea level stands in for the sea */ const l = lcAt(wx, wz); if (l === 13 || l === 14) { lcW[q] = 1; if (!mvts.length && seaFb && (h < 4 || dh === null && l === 14)) { cover[q] = 3; heights[q] = 0; continue; } } cover[q] = l < 13 ? (hasL[q] = 1, l) : mc === 3 ? 2 : mc; }
    } }
    // Missing samples used the fallback above. Also refine a coarse but valid DEM.
    if (localDem && fast && pats?.length && dMap.size) {
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = j*n+i;
        if (noDem[q]) continue;
        const p = patchHeight(pats, x0+i*cell, z0+j*cell);
        if (p) heights[q] += p[1] * (p[0] - heights[q]);
      }
    }
    let gradeTunnels;
    if (land) { // level ground where a road goes into a tunnel (public/structs/korea-tunnels.js)
      const B = await tunnels('all'), near = new Set();
      for (let a = -1; a < 3; a++) for (let b = -1; b < 3; b++) for (const t of B?.at(tx * 2 + a, tz * 2 + b) || []) near.add(t);
      if (near.size) gradeTunnels = near;
      if (near.size) gradeMouths(heights, n, cell, x0, z0, near, elevation, q => cover[q] === 3);
    }
    await brk();
    // [BLDG-C] Building bumps (gpu-a shots-1215-k: Daegu Dongseongno ds1 63.3 m against 48 to 53 m around, 36 m within 60 m; Gwangju Chungjang-ro
    // cr2 65.9 m against 52 to 56 m, the road rising like a mound). The terrarium DEM here is SRTM, a radar surface model: dense city blocks read
    // as 75 to 100 m wide mounds 15 to 35 m high. A grey opening (minimum then maximum over a (2 BUMP_R + 1) sample square, 180 m, then a 60 m box
    // mean against terraces) removes positive features narrower than that and keeps slopes, valleys and wider hills; it can only lower.
    // Taken on the global 20 m lattice (the source is 30 m SRTM) with a BUMP_M margin, so neighbouring tiles agree at their seams; running
    // min and max cost the same for any window (van Herk / Gil-Werman). Only on built ground (BUMP_COV: town, plazas, bare, parking, school
    // grounds), never forest, parks, town trees, campus greens, wetland or fields (wooded hills, park knolls, tumuli), and at most BUMP_MAX m.
    // Here only the cut (bumpD) is taken; it is applied after the OSM land use and water passes, so an OSM park or wood (Daegu Dalseong) keeps its hill
    // Allocate each correction or landmark grid only on its first use.
    // The opened ground itself is still needed for beaches on unbuilt tiles.
    let bumpD, bumpT, byTower, openG = null;
    // Only sites with urban radar mounds need the extra opening filter.
    const localHills = pats?.length && site?.[5];
    if (dMap.size || (localHills && noDem.includes(0))) {
      let onHill;
      // A tower also lifts the lawn or park beside it in the radar surface (Daejeon City Hall: 85 m against 58 m around, half of it on park cells).
      // Cells within TOWER_R of a landmark of TOWER_H m or more count as built. The flat overview and relief tests still keep real hills.
      for (const l of towers()) {
        const R = l.r + TOWER_R; if (l.x + R < x0 || l.x - R > x0 + (n - 1) * cell || l.z + R < z0 || l.z - R > z0 + (n - 1) * cell) continue;
        const mask = l.hill ? (onHill ??= new Uint8Array(n * n)) : (byTower ??= new Uint8Array(n * n));
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if ((x0 + i * cell - l.x) ** 2 + (z0 + j * cell - l.z) ** 2 < R * R) mask[j * n + i] = 1;
      }
      const G = 20, R = BUMP_R, S = BUMP_S, M = 2 * R + S + BUMP_H + 1, N = Mc((n - 1) * cell / G) + 1 + 2 * M, NN = N * N;
      const E = new Float32Array(NN), T = new Float32Array(NN), Hi = new Float32Array(NN), Lo = new Float32Array(NN), g = new Float32Array(N), h = new Float32Array(N);
      // The station's roofs raise the raw radar samples. Give the opening
      // filter the same detailed heights when working from the local file.
      const ground = localHills ? (x, z) => {
        const h = elevation(x, z);
        if (!fast && h !== null) return h;
        const p = patchHeight(pats, x, z);
        return !p ? h : h === null ? p[0] : h + p[1] * (p[0] - h);
      } : elevation;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) E[j * N + i] = ground(x0 + (i - M) * G, z0 + (j - M) * G) ?? Infinity;
      // running min or max over [k - r, k + r] along rows (dx) or columns, from block prefix g and suffix h; a missing sample is +inf, never lowering
      const run = (A, B, mx, dx, r) => {
        const w = 2 * r + 1;
        // Keep Math.min and Math.max direct in these eight grid passes.
        const pick = (a, b) => mx ? Mx(a, b) : Mn(a, b);
        for (let l = 0; l < N; l++) {
          const o = dx ? l * N : l, st = dx ? 1 : N;
          for (let k = 0; k < N; k++) {
            const v = A[o + k * st];
            g[k] = k % w ? pick(g[k - 1], v) : v;
          }
          for (let k = N - 1; k >= 0; k--) {
            const v = A[o + k * st];
            h[k] = k === N - 1 || k % w === w - 1 ? v : pick(h[k + 1], v);
          }
          for (let k = 0; k < N; k++) {
            const lo = k - r, hi = Mn(N - 1, k + r);
            B[o + k * st] = lo <= 0 ? g[hi] : pick(h[lo], g[hi]);
          }
        }
      };
      run(E, T, 0, 1, R); run(T, E, 0, 0, R); run(E, T, 1, 1, R); run(T, E, 1, 0, R);
      const box = (A, B, dx) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0, c = 0; for (let k = -S; k <= S; k++) { const a = (dx ? i : j) + k; if (a < 0 || a >= N) continue; v += A[dx ? j * N + a : a * N + i]; c++; } B[j * N + i] = v / c; } };
      box(E, T, 1); box(T, E, 0);
      // relief of the opened ground within BUMP_H samples (200 m): over BUMP_REL[0] m it is the flank of a real hill (Mokpo old town spurs under
      // Yudalsan, whose 2 km overview is flat by the coast), and the cut fades out by BUMP_REL[1] m
      run(E, T, 1, 1, BUMP_H); run(T, Hi, 1, 0, BUMP_H); run(E, T, 0, 1, BUMP_H); run(T, Lo, 0, 0, BUMP_H);
      for (let q = 0; q < NN; q++) Hi[q] = Mx(0, Mn(1, (BUMP_REL[1] - Hi[q] + Lo[q]) / (BUMP_REL[1] - BUMP_REL[0])));
      // Only where the 2 km overview is flat: relief of the overview within 1 km (9 points) under BUMP_FLAT[0] m gives the full cut, fading to none
      // at BUMP_FLAT[1] m, so hill towns and city hills (Busan Yongdusan, Sanbok-doro, Jeonju) keep their crests. Taken on a global 100 m lattice.
      const fl = new Map(), flat = (gx, gz) => { const k = gx * 65536 + gz; let w = fl.get(k); if (w === undefined) { let lo = 1e9, hi = -1e9; const x = gx * 100, z = gz * 100;
        for (const [a, b] of BUMP_OFF) { const h = macroHeightAt(x + a, z + b); lo = Mn(lo, h); hi = Mx(hi, h); }
        w = Mx(0, Mn(1, (BUMP_FLAT[1] - hi + lo) / (BUMP_FLAT[1] - BUMP_FLAT[0]))); fl.set(k, w); } return w; };
      // bilinear read of a lattice field at a 10 m cell
      const at = (A, i, j) => { const u = M + i * cell / G, v = M + j * cell / G, a = Mf(u), b = Mf(v), fu = u - a, fv = v - b, Q = b * N + a;
        return (A[Q] * (1 - fu) + A[Q + 1] * fu) * (1 - fv) + (A[Q + N] * (1 - fu) + A[Q + N + 1] * fu) * fv; };
      openG = (i, j) => at(E, i, j);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = j * n + i;
        if (noDem[q] || cover[q] === 3 || !BUMP_COV.has(cover[q]) && !byTower?.[q]) continue;
        const o = at(E, i, j); if (!(o < heights[q])) continue;
        const u = (x0 + i * cell) / 100, v = (z0 + j * cell) / 100, a = Mf(u), b = Mf(v), fu = u - a, fv = v - b;
        const level = (flat(a, b) * (1 - fu) + flat(a + 1, b) * fu) * (1 - fv) + (flat(a, b + 1) * (1 - fu) + flat(a + 1, b + 1) * fu) * fv;
        // beside a tower the overview carries part of the mound itself, so a doubtful overview (30 to 45 m) counts as flat there
        const w = at(Hi, i, j) * (byTower?.[q] ? Mn(1, level * 8) : level);
        const d = heights[q] - Mx(0, heights[q] - BUMP_MAX, o), t = at(Hi, i, j) * d;
        if (w > 0) (bumpD ??= new Float32Array(n * n))[q] = w * d;
        if (t > (bumpD?.[q] ?? 0) + .5 && !onHill?.[q]) (bumpT ??= new Float32Array(n * n))[q] = t;
      }
    }
    await brk();
    // Same offline case: overview heights left the land 50 m above that sea. Ease no-DEM land down to 2 m over 800 m from the fallback sea,
    // with the distance taken on the global 40 m WorldCover grid (margin 880 m), so neighbouring tiles agree at their seams.
    // Every offline coastal tile runs it, also one with no fallback sea of its own: easing only the tiles that had sea left 50 m cliffs
    // at the edges of their inland neighbours (ground missing behind the Nampo-dong buildings, shots-1211-i section 2).
    if (anyNoDem && !mvts.length && seaFb) {
      const R = 800, g0 = Mf((x0 - R - 80) / 40), h0 = Mf((z0 - R - 80) / 40), gn = Mc((x1 + R + 80) / 40) - g0 + 1, hn = Mc((z1 + R + 80) / 40) - h0 + 1, ext = [];
      for (let gz = Mf(h0 * 40 / LM); gz <= Mf((h0 + hn) * 40 / LM); gz++) for (let gx = Mf(g0 * 40 / LM); gx <= Mf((g0 + gn) * 40 / LM); gx++) ext.push(getLc(gx, gz));
      const lcE = (await Promise.all(ext)).filter(Boolean), raw = (gi, gj) => { for (const t of lcE) { const i = gi - t.gx * t.n, j = gj - t.gz * t.n; if (i >= 0 && j >= 0 && i < t.n && j < t.n) return lcValue(t,j*t.n+i); } return 255; };
      const D = new Float32Array(gn * hn).fill(1e9), dg = 56.57;
      for (let b = 0; b < hn; b++) for (let a = 0; a < gn; a++) if (raw(g0 + a, h0 + b) === 14) D[b * gn + a] = 0;
      for (let b = 0; b < hn; b++) for (let a = 0; a < gn; a++) { const q = b * gn + a; if (a) D[q] = Mn(D[q], D[q - 1] + 40); if (b) { D[q] = Mn(D[q], D[q - gn] + 40); if (a) D[q] = Mn(D[q], D[q - gn - 1] + dg); if (a < gn - 1) D[q] = Mn(D[q], D[q - gn + 1] + dg); } }
      for (let b = hn - 1; b >= 0; b--) for (let a = gn - 1; a >= 0; a--) { const q = b * gn + a; if (a < gn - 1) D[q] = Mn(D[q], D[q + 1] + 40); if (b < hn - 1) { D[q] = Mn(D[q], D[q + gn] + 40); if (a < gn - 1) D[q] = Mn(D[q], D[q + gn + 1] + dg); if (a) D[q] = Mn(D[q], D[q + gn - 1] + dg); } }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = j * n + i; if (!noDem[q] || cover[q] === 3 || heights[q] <= 2) continue;
        const u = (x0 + i * cell) / 40 - .5 - g0, v = (z0 + j * cell) / 40 - .5 - h0, a = Mf(u), b = Mf(v), fu = u - a, fv = v - b, Q = b * gn + a;
        const d = Mx(0, (D[Q] * (1 - fu) + D[Q + 1] * fu) * (1 - fv) + (D[Q + gn] * (1 - fu) + D[Q + gn + 1] * fu) * fv - 20);
        if (d < R) { const t = d / R; heights[q] = 2 + (heights[q] - 2) * t * t * (3 - 2 * t); }
      }
    }
    // No map tiles (offline, blocked): inland rivers come from WorldCover water too (online they are MVT water drawn at h - 1.1 as inland water).
    // River class per 40 m WorldCover cell: no water within 1 km lies more than 200 m from land (Taehwa, Geumho, Gapcheon reach 40 to 120 m;
    // Soyang lake, 520 m, and its arms stay land, as the offline lake rule had it). Taken on the global grid with a 1,240 m margin, so tiles agree.
    // Cells near buildings and roads go back to land in the reclaim pass below.
    const lcRiv = new Uint8Array(n * n), hPre = heights.slice();
    if (!mvts.length && land) {
      const M = 1240, g0 = Mf((x0 - M) / 40), h0 = Mf((z0 - M) / 40), gn = Mc((x1 + M) / 40) - g0 + 1, hn = Mc((z1 + M) / 40) - h0 + 1, ext = [];
      let any = false; for (let q = 0; q < n * n && !any; q++) any = lcW[q] && cover[q] !== 3;
      if (any) {
        for (let gz = Mf(h0 * 40 / LM); gz <= Mf((h0 + hn) * 40 / LM); gz++) for (let gx = Mf(g0 * 40 / LM); gx <= Mf((g0 + gn) * 40 / LM); gx++) ext.push(getLc(gx, gz));
        const lcE = (await Promise.all(ext)).filter(Boolean), raw = (gi, gj) => { for (const t of lcE) { const i = gi - t.gx * t.n, j = gj - t.gz * t.n; if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.u8[8 + j * t.n + i]; } return 255; };
        const W = new Uint8Array(gn * hn), D = new Float32Array(gn * hn), dg = 56.57;
        for (let b = 0; b < hn; b++) for (let a = 0; a < gn; a++) { const q = b * gn + a; W[q] = raw(g0 + a, h0 + b) === 13; D[q] = W[q] ? 1e9 : 0; }
        for (let b = 0; b < hn; b++) for (let a = 0; a < gn; a++) { const q = b * gn + a; if (a) D[q] = Mn(D[q], D[q - 1] + 40); if (b) { D[q] = Mn(D[q], D[q - gn] + 40); if (a) D[q] = Mn(D[q], D[q - gn - 1] + dg); if (a < gn - 1) D[q] = Mn(D[q], D[q - gn + 1] + dg); } }
        for (let b = hn - 1; b >= 0; b--) for (let a = gn - 1; a >= 0; a--) { const q = b * gn + a; if (a < gn - 1) D[q] = Mn(D[q], D[q + 1] + 40); if (b < hn - 1) { D[q] = Mn(D[q], D[q + gn] + 40); if (a < gn - 1) D[q] = Mn(D[q], D[q + gn + 1] + dg); if (a) D[q] = Mn(D[q], D[q + gn - 1] + dg); } }
        const riv = new Map(), rivAt = (a, b) => {
          if (a < 25 || b < 25 || a >= gn - 25 || b >= hn - 25 || !W[b * gn + a]) return false;
          const k = b * gn + a; let v = riv.get(k); if (v !== undefined) return v; v = true;
          for (let db = -25; db <= 25 && v; db++) for (let da = -25; da <= 25; da++) if (da * da + db * db <= 625 && D[(b + db) * gn + a + da] > 200) { v = false; break; }
          riv.set(k, v); return v;
        };
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const q = j * n + i; if (!lcW[q] || cover[q] === 3) continue;
          const a = Mf((x0 + i * cell) / 40) - g0, b = Mf((z0 + j * cell) / 40) - h0;
          let ok = rivAt(a, b); if (!ok && !W[b * gn + a]) for (let db = -1; db <= 1 && !ok; db++) for (let da = -1; da <= 1; da++) if (rivAt(a + da, b + db)) { ok = true; break; }
          if (ok) { lcRiv[q] = 1; cover[q] = 3; heights[q] = Mx(0, heights[q] - 1.1); }
        }
      }
    }
    const hasSea = mvts.some(m => m.w.some(w => w.sea && ovl(w, x0, z0, x1, z1)));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i; if (cover[q] === 3 || hasL[q] && cover[q] !== 2) continue;
      const sx = heights[j * n + Mn(n - 1, i + 1)] - heights[j * n + Mx(0, i - 1)], sz = heights[Mn(n - 1, j + 1) * n + i] - heights[Mx(0, j - 1) * n + i];
      if (heights[q] > 95 || Mh(sx, sz) / 20 > .13) cover[q] = 1;
      // Water in the satellite cover at sea level, dry on the map: a rock or islet off the shore (Gyeongpo) or its foot. Bare, not woods.
      if (mvts.length && lcW[q] && cover[q] === 1 && heights[q] < (hasSea ? 12 : 1)) { cover[q] = 12; heights[q] = Mx(.8, heights[q]); }
    }
    const stamp = (wx, wz, hr, v, keepW, minH = 0, markIn = null) => {
      const ci = Mr((wx - x0) / cell), cj = Mr((wz - z0) / cell);
      for (let dj = -hr; dj <= hr; dj++) for (let di = -hr; di <= hr; di++) {
        const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
        const q = jj * n + ii;
        if (!keepW || cover[q] !== 3) cover[q] = v;
        if (markIn) markIn[q] = 1;
        if (minH > 0 && heights[q] < minH) heights[q] = minH;
      }
    };
    const scanP = (b, pad, fn) => {
      if (!ovl(b, x0, z0, x1, z1, pad)) return;
      for (let j = Mx(0, Mc((b.z0 - pad - z0) / cell)), j1 = Mn(n - 1, Mf((b.z1 + pad - z0) / cell)); j <= j1; j++)
        for (let i = Mx(0, Mc((b.x0 - pad - x0) / cell)), i1 = Mn(n - 1, Mf((b.x1 + pad - x0) / cell)); i <= i1; i++) fn(j * n + i, x0 + i * cell, z0 + j * cell);
    };
    const inR = (o, x, z) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1;
    const hitP = (arr, x, z) => arr.some(o => inR(o, x, z) && pip(x, z, o.pts));
    const inlandW = new Uint8Array(n * n), shoreB = new Uint8Array(n * n), lakeYG = new Float32Array(n * n); lakeYG.fill(-1e9);
    // seaDem: OSM sea cells the DEM reads as ground of 6 m or more (lowered to 0 below); they stay water in the low-sea reclaim passes, as when they were held up
    const seaDem = new Uint8Array(n * n);
    for (let q = 0; q < n * n; q++) if (lcRiv[q]) inlandW[q] = 1;
    // The first terrain has no vector layer. Restore Deokjin Lake
    // locally without changing the coverage decisions for other features.
    let waterMaps = mvts;
    if (tz === 190 && (tx === 12 || tx === 13)) {
      const site = await import('../nature/deokjin-pond.js').catch(() => null);
      if (site) waterMaps = site.deokjin(mvts);
    }
    const lakes = [];
    for (const m of waterMaps) for (const w of m.w) if (!w.sea && w.lake && !w.inter) lakes.push(w);
    const nL = lakes.length, par = Array.from({ length: nL }, (_, i) => i);
    const find = i => (par[i] === i ? i : (par[i] = find(par[i])));
    const unite = (a, b) => { a = find(a); b = find(b); if (a !== b) par[b] = a; };
    // async: a big lake (Bomun, Andong) tests every cell of its box against long outlines, so rows break every 8 ms like the rest (same samples, same order)
    const sampleW = async (w, ds, fb) => {
      const gx0 = Mx(w.x0, x0), gx1 = Mn(w.x1, x1), gz0 = Mx(w.z0, z0), gz1 = Mn(w.z1, z1);
      // Deokjin spans a tile seam. Both halves use only
      // the common polygon samples below so tile order cannot tilt it.
      if (!w.wholePond && gx1 >= gx0 && gz1 >= gz0 && ovl(w, x0, z0, x1, z1)) {
        for (let j = Mx(0, Mc((w.z0 - z0) / cell)), j1 = Mn(n - 1, Mf((w.z1 - z0) / cell)); j <= j1; j++) {
          await brk();
          const wz = z0 + j * cell, hO = ringRow(w.o, wz), hH = ringRow(w.h, wz);
          for (let i = Mx(0, Mc((w.x0 - x0) / cell)), i1 = Mn(n - 1, Mf((w.x1 - x0) / cell)); i <= i1; i++) { const wx = x0 + i * cell; if (hO(wx) & !hH(wx)) ds.push(heights[j * n + i]); }
        }
      }
      for (const or of w.o) {
        const sx = (or.x1 - or.x0) / 8, sz = (or.z1 - or.z0) / 8;
        for (let gy = 1; gy < 8; gy++) for (let gx = 1; gx < 8; gx++) {
          const px = or.x0 + sx * gx, pz = or.z0 + sz * gy;
          if (!pip(px, pz, or.pts) || hitP(w.h, px, pz)) continue;
          const dh = elevation(px, pz);
          if (dh !== null) ds.push(dh); else fb.push(fallback(px, pz));
        }
        if (!ds.length) {
          const P = or.pts, step = Mx(2, (P.length >> 5) & ~1);
          for (let k = 0; k < P.length; k += step) {
            const dh = elevation(P[k], P[k + 1]);
            if (dh !== null) ds.push(dh); else fb.push(fallback(P[k], P[k + 1]));
          }
        }
      }
    };
    const rawY = new Float32Array(nL);
    for (let i = 0; i < nL; i++) { await brk(); const ds = [], fb = []; await sampleW(lakes[i], ds, fb); rawY[i] = computeLakeLevel(ds.length ? ds : fb); }
    const polyNear = (a, b) => {
      for (const oa of a.o) for (const ob of b.o) {
        if (!ovl(oa, ob.x0, ob.z0, ob.x1, ob.z1, 10)) continue;
        const P = oa.pts, Q = ob.pts, sp = Mx(2, (P.length >> 6) & ~1), sq = Mx(2, (Q.length >> 6) & ~1);
        for (let i = 0; i < P.length; i += sp) {
          const px = P[i], pz = P[i + 1];
          if (inR(ob, px, pz) && pip(px, pz, Q)) return 1;
          for (let j = 0; j < Q.length; j += sq) if ((px - Q[j]) ** 2 + (pz - Q[j + 1]) ** 2 <= 100) return 1;
        }
      }
      return 0;
    };
    const idFirst = new Map();
    for (let i = 0; i < nL; i++) {
      const id = lakes[i].id;
      if (id) { if (idFirst.has(id)) unite(idFirst.get(id), i); else idFirst.set(id, i); }
    }
    for (let i = 0; i < nL; i++) for (let j = i + 1; j < nL; j++) {
      if (j === i + 1) await brk();
      // The smaller pond across the north bank is a separate basin.
      if (lakes[i].wholePond || lakes[j].wholePond) continue;
      if (find(i) === find(j) || Ma(rawY[i] - rawY[j]) > 9.5) continue;
      if (ovl(lakes[i], lakes[j].x0, lakes[j].z0, lakes[j].x1, lakes[j].z1, 10) && (polyNear(lakes[i], lakes[j]) || polyNear(lakes[j], lakes[i]))) unite(i, j);
    }
    const groups = new Map();
    for (let i = 0; i < nL; i++) { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(lakes[i]); }
    const lakeLvl = new Map();
    for (const ws of groups.values()) {
      await brk();
      let ly;
      for (const w of ws) if (w.id && lakeYC.has(w.id)) { ly = lruG(lakeYC, w.id); break; }
      if (ly === undefined) {
        const ds = [], fb = [];
        for (const w of ws) await sampleW(w, ds, fb);
        ly = computeLakeLevel(ds.length ? ds : fb);
      }
      for (const w of ws) { lakeLvl.set(w, ly); if (w.id) lruS(lakeYC, w.id, ly, 512); }
    }

    const uiam = !mvts.length && tx >= 59 && tx <= 66 && tz >= -40 && tz <= -29
      ? await import('../nature/uiam-lake.js').catch(() => null) : null;
    if (uiam) waterMaps = uiam.uiam(tx, tz, lakeLvl);
    const sgq = new Uint8Array(n * n), sgG = new Uint8Array(n * n); let sgOn = false;
    for (const t of sgT || []) if (t) {
      if (copySchoolGround(t.raster, (x0 - t.gx * LM) / cell, (z0 - t.gz * LM) / cell, sgq, n)) sgOn = true;
    }
    const sgApply = () => { if (sgOn) for (let q = 0; q < n * n; q++) { const v = sgq[q]; if (v && cover[q] !== 3) { if (v >= 20) cover[q] = v - 4; else if (v !== 8 && v !== 10) cover[q] = SG_COV[v]; else if (!cover[q]) { cover[q] = SG_COV[v]; sgG[q] = 1; } } } };
    if (!mvts.length) sgApply(); // no map tiles (offline, blocked): satellite ground still applies
    for (const m of waterMaps) {
      await brk();
      for (const z of m.z) { await brk(); const cv = ZK_COV[z.zk] || 0; if (!ovl(z, x0, z0, x1, z1)) continue; if (z.zk === 11) { /* residential land use keeps WorldCover gardens, fields and woods */ scanInside(z, z.pts, x0, z0, n, cell, q => { if (cover[q] !== 3 && !hasL[q]) cover[q] = cv; }); continue; } scanInside(z, z.pts, x0, z0, n, cell, q => { if (cover[q] !== 3) cover[q] = cv; }); }
      // Satellite ground classes win over the map's school, pitch, parking and plaza zones; built-up green only greens plain urban ground
      sgApply();
      for (const b of m.b) stamp(b.cx, b.cz, 1, 0, 1);
      for (const w of m.w) {
        await brk();
        const ly = lakeLvl.get(w);
        if (ly !== undefined) {
          const inL = (px, pz) => hitP(w.o, px, pz) && !hitP(w.h, px, pz);
          scanP(w, cell, (q, wx, wz) => {
            if (inL(wx, wz)) {
              cover[q] = 3; inlandW[q] = 1; shoreB[q] = 0; heights[q] = ly - 1.15; lakeYG[q] = ly;
            } else if (!inlandW[q]) {
              let hits = 0;
              if (inL(wx + 4.8, wz)) hits++;
              if (inL(wx - 4.8, wz)) hits++;
              if (inL(wx, wz + 4.8)) hits++;
              if (inL(wx, wz - 4.8)) hits++;
              if (hits >= 2) {
                cover[q] = 3; inlandW[q] = 1; shoreB[q] = 0; heights[q] = ly - .65; lakeYG[q] = ly;
              } else if (hits === 1 || inL(wx + 4.2, wz + 4.2) || inL(wx - 4.2, wz + 4.2) || inL(wx + 4.2, wz - 4.2) || inL(wx - 4.2, wz - 4.2)) {
                shoreB[q] = 1;
                heights[q] = Mn(Mx(heights[q], ly + .25), ly + .65);
              }
            }
          });
        } else {
          if (ovl(w, x0, z0, x1, z1)) for (let j = Mx(0, Mc((w.z0 - z0) / cell)), j1 = Mn(n - 1, Mf((w.z1 - z0) / cell)); j <= j1; j++) {
            // rows of the same cells as scan(w) with hitP, from each ring's row crossings (ringRow): sea and river outlines are long
            const wz = z0 + j * cell, hO = ringRow(w.o, wz), hH = ringRow(w.h, wz);
            for (let i = Mx(0, Mc((w.x0 - x0) / cell)), i1 = Mn(n - 1, Mf((w.x1 - x0) / cell)); i <= i1; i++) {
              const q = j * n + i, wx = x0 + i * cell;
              if (!hO(wx) || hH(wx)) continue;
              cover[q] = 3;
              if (!w.sea) inlandW[q] = 1;
              else if (heights[q] >= 6) seaDem[q] = 1;
              // the sea lies at 0 m: a coarse DEM over narrow harbour channels and lagoon mouths reads the banks, bridges and quays
              // (Sokcho Cheongcho mouth 6 to 14 m, shots-1214-p/r) and held the water as a raised slab hiding the shore beyond
              heights[q] = w.sea || heights[q] < 6 ? 0 : heights[q] - 1.1;
            }
          }
        }
      }
      for (const ww of m.ww) {
        if (!ovl(ww, x0, z0, x1, z1) || ww.w < 14) continue;
        const P = ww.pts, hr = Mx(1, Mr(ww.w / 20));
        for (let k = 0; k + 3 < P.length; k += 2) {
          const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], st = Mx(1, Mc(Mh(bx - ax, bz - az) / 8));
          if (chogang && chogang.traced(ww, ax, az, bx, bz)) continue;
          for (let s = 0; s <= st; s++) stamp(ax + (bx - ax) * s / st, az + (bz - az) * s / st, hr, 3, 0, 0, inlandW);
        }
      }
    }
    await brk();
    // Tidal flats (OSM wetland=tidalflat) lie seaward of the coastline, so they replace open sea water after the water pass.
    for (const m of mvts) for (const z of m.z) if (z.zk === 9) { if (!ovl(z, x0, z0, x1, z1)) continue; await brk(); scanInside(z, z.pts, x0, z0, n, cell, q => { if (cover[q] === 3 && !inlandW[q]) { cover[q] = 9; heights[q] = .35; } }); }
    // Keep only this build's filtered outer slots, in the original row order.
    // Never cache a missing file or substitute a terrain view for an active chunk.
    let ring, outer, bounds;
    function neighbours() {
      if (ring) return ring;
      ring = [];
      for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) {
        if (a >= 0 && a <= 1 && b >= 0 && b <= 1) continue;
        ring.push([tx * 2 + a, tz * 2 + b]);
      }
      return ring;
    }
    async function outerBuildings(parallel = false) {
      bounds ??= terrainBounds(x0, z0, x1, z1, cell);
      outer ??= [];
      const cells = neighbours();
      // The river pass already loads its road neighbours concurrently.
      if (parallel) return Promise.all(cells.map(([x,z], i) =>
        outer[i] === undefined ? readSlot(x, z, missing, bounds) : outer[i]));
      for (let i = 0; i < cells.length; i++) if (outer[i] === undefined)
        outer[i] = await readSlot(cells[i][0], cells[i][1], missing, bounds);
      return outer;
    }
    // Building bump cut (see bumpD above), now on the final cover, scaled by the built share of the 7 x 7 cells around: a large OSM park, wood
    // or field (Daegu Dalseong) keeps its hill and its edge tapers, while a pocket park inside a cut block follows the ground down (a one-cell
    // 13 m spike in Mokpo old town otherwise). Water cells are never cut.
    // Beside a mountain the overview is never flat, and a whole city centre kept its bumps (Seomyeon in Busan: 42 m at a tower block on ground
    // of 18 m, so the junction climbed 9 m in 50 m). There the buildings are the witness: a bump goes as far as their mass explains it. A hill
    // with a park or low houses on it has little of that and stays.
    if (bumpT && land) {
      bumpD ??= new Float32Array(n * n);
      const near = sks.slice(0, 4).filter(Boolean).flatMap(s => s.blds);
      for (const slot of await outerBuildings()) if (slot) near.push(...slot.blds);
      const m = massCut(near, n, cell, x0, z0);
      for (let q = 0; q < n * n; q++) if (bumpT[q]) bumpT[q] = Mx(0, Mn(bumpT[q], m[q]) - bumpD[q]);
      keepRims(tx, tz, n, atlas?.cfg?.pads || [], bumpT);
      for (let q = 0; q < n * n; q++) bumpD[q] += bumpT[q];
      await brk();
    }
    if (bumpD) {
      // The horizontal pass overwrites every cell before the vertical read.
      const ex = new Float32Array(n * n), t = bumpT ?? new Float32Array(n * n);
      for (let q = 0; q < n * n; q++) ex[q] = inlandW[q] || cover[q] === 3 || !BUMP_COV.has(cover[q]) && !byTower?.[q] ? 1 : 0;
      for (let k = 0; k < 2; k++) { const A = k ? t : ex, B = k ? ex : t; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0, c = 0; const at = k ? j : i, r = Mn(3, at, n - 1 - at); /* narrower at the rim, so both tiles of an edge see the same cells */ for (let d = -r; d <= r; d++) { const a = at + d; v += A[k ? a * n + i : j * n + a]; c++; } B[j * n + i] = v / c; } }
      for (let q = 0; q < n * n; q++) if (bumpD[q] && !inlandW[q] && cover[q] !== 3) heights[q] -= bumpD[q] * (1 - ex[q]); }
    await brk();
    // Retain low shoreline/dam embankment cells and ease SRTM hillside spikes bordering flat inland lakes
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i;
      if (inlandW[q]) continue;
      let maxLy = -1e9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < n && jj < n) { const ly = lakeYG[jj * n + ii]; if (ly > maxLy) maxLy = ly; }
      }
      if (maxLy > -1e8) {
        if (heights[q] < maxLy + .35 && maxLy - heights[q] < 32) heights[q] = maxLy + .35;
        else if (!shoreB[q] && heights[q] > maxLy + 2.6) heights[q] = maxLy + 2.6 + (heights[q] - maxLy - 2.6) * .35;
      }
    }
    await brk();
    const bltM = new Uint8Array(n * n);
    // piers and a pavilion on piles: no land under them
    if (OVER_SEA.some(([a, b, r]) => a + r > x0 && a - r < x1 && b + r > z0 && b - r < z1)) for (let q = 0; q < n * n; q++) if (cover[q] === 3 && !inlandW[q] && overSea(x0 + q % n * cell, z0 + Mf(q / n) * cell)) seaDem[q] = 1;
    // Reclaim coastal sea/tidal land under buildings (+25m) and non-bridge Juso roads (+30m) without erasing inland MVT lakes.
    // Buildings just over the edge count too, or a quay ends in a 2.6 m step at the tile seam (Gyeongpo, Hyeopjae).
    if (land && mvts.length && heights.some((h, q) => h < 2.6 && !inlandW[q])) sks.push(...await outerBuildings());
    const museum = jangsa.contains(tx, tz, TERRAIN_TILE_SIZE);
    for (const sk of sks) if (sk) for (const b of sk.blds) {
      if (b.x1 < x0 - 30 || b.x0 > x1 + 30 || b.z1 < z0 - 30 || b.z0 > z1 + 30) continue;
      if (museum && pip(jangsa.hull[0], jangsa.hull[1], b.pts)) continue;
      const i0 = Mx(0, Mf((b.x0 - 25 - x0) / cell)), i1 = Mn(n - 1, Mc((b.x1 + 25 - x0) / cell));
      const j0 = Mx(0, Mf((b.z0 - 25 - z0) / cell)), j1 = Mn(n - 1, Mc((b.z1 + 25 - z0) / cell));
      for (let jj = j0; jj <= j1; jj++) for (let ii = i0; ii <= i1; ii++) {
        const q = jj * n + ii;
        if (!inlandW[q]) {
          const minH = shoreB[q] ? 2.25 : 2.6;
          if (!seaDem[q] && ((cover[q] === 3 && heights[q] < 4.5) || heights[q] < minH)) { if (cover[q] < 8) cover[q] = 0; heights[q] = Mx(minH, heights[q]); }
          const bx = x0 + ii * cell, bz = z0 + jj * cell;
          if (bx >= b.x0 - 6 && bx <= b.x1 + 6 && bz >= b.z0 - 6 && bz <= b.z1 + 6) bltM[q] = 1;
        } else if (lcRiv[q]) {
          // offline WorldCover river: built land (building box + 6 m) stays land
          const wx = x0 + ii * cell, wz = z0 + jj * cell;
          if (wx >= b.x0 - 6 && wx <= b.x1 + 6 && wz >= b.z0 - 6 && wz <= b.z1 + 6) { cover[q] = 0; inlandW[q] = 0; lcRiv[q] = 0; heights[q] += 1.1; }
        } else if (b.a >= 120) {
          const wx = x0 + ii * cell, wz = z0 + jj * cell;
          if (wx >= b.x0 && wx <= b.x1 && wz >= b.z0 && wz <= b.z1 && pip(wx, wz, b.pts)) {
            cover[q] = 0; inlandW[q] = 0;
            if (lakeYG[q] > -1e8) heights[q] = Mx(heights[q], lakeYG[q] + .35);
          }
        }
      }
    }
    // The road at a shared DEM sample can belong to either side.
    // Reuse the same neighbours for coastal pavement, inland banks and
    // stream cuts. Dry tiles without satellite greens need only local slots.
    let roadsIncluded = false;
    const rim = { x0, z0, x1, z1 };
    const rimSlot = ([a, b]) => readRoadSlot(a, b, missing, rim);
    async function includeEdges() {
      if (roadsIncluded) return;
      roadsIncluded = true;
      rSlots.push(...await Promise.all(neighbours().map(rimSlot)));
    }
    if (lcRiv.includes(1) || land && heights.some((h,i)=>h<4.5 && !inlandW[i] && !seaDem[i])) await includeEdges();
    // A road in the adjoining 500 m slot can meet a satellite green on
    // the shared edge. Check just those strips in this tile's own pack.
    // The two halo cells on each side give a five-sample overlap.
    let maskRoads = rSlots;
    const greenEdges = !roadsIncluded && sgOn && sgG.includes(1);
    if (greenEdges && !north?.owns(tx * 2, tz * 2)) {
      const width = CHUNK_SIZE / cell, span = width + 2 * halo + 1;
      const near = neighbours().filter(([x, z]) => {
        if ((x >> 5) !== (tx >> 4) || (z >> 5) !== (tz >> 4) || north?.owns(x, z)) return false;
        const a = (x - tx * 2) * width, b = (z - tz * 2) * width;
        for (let j = Mx(0, b); j < Mn(n, b + span); j++)
          for (let i = Mx(0, a); i < Mn(n, a + span); i++)
            if (sgG[j * n + i]) return true;
        return false;
      });
      if (near.length) maskRoads = rSlots.concat(await Promise.all(near.map(rimSlot)));
    }
    if (greenEdges || roadsIncluded) fitRoadGround(n,cell,x0,z0,maskRoads,cover,heights,sgG,inlandW,lcRiv,seaDem,shoreB);
    await brk();
    // [BLDG-B] stall lines off roads (clearLaneStalls above): official and OSM roads of class 1..6, not bridges
    if (cover.some(c=>c>=16 && c<=31)) {
      const L = []; for (const rs of rSlots) if (rs) for (const r of rs) if (!(r.flags & RFLAG_BRIDGE) && r.c >= 1) L.push([r.pts, r.w]);
      for (const m of mvts) for (const r of m.r) if (!(r.fl & RFLAG_BRIDGE) && r.c >= 1 && r.c <= 6) L.push([r.pts, r.w]);
      clearLaneStalls(cover, n, cell, x0, z0, L);
    }
    await brk();
    // Building footprints on the far side also protect the river bank.
    if (lcRiv.includes(1)) {
      outer = await outerBuildings(true);
      const dry = q => { cover[q] = 0; inlandW[q] = 0; lcRiv[q] = 0; heights[q] += 1.1; };
      // Match the local six metre setback across Uiam's eastern inlet.
      // Rounding an outer building box outwards can dry a shared sample
      // up to a grid cell beyond the setback used by the owning tile.
      const inlet = uiam && tz === -34 && (tx === 64 || tx === 65);
      const first = inlet ? Mc : Mf, last = inlet ? Mf : Mc;
      for (const sk of outer) if (sk) for (const b of sk.blds) {
        if (b.x1 + 6 < x0 || b.x0 - 6 > x1 || b.z1 + 6 < z0 || b.z0 - 6 > z1) continue;
        for (let jj = Mx(0, first((b.z0 - 6 - z0) / cell)); jj <= Mn(n - 1, last((b.z1 + 6 - z0) / cell)); jj++) for (let ii = Mx(0, first((b.x0 - 6 - x0) / cell)); ii <= Mn(n - 1, last((b.x1 + 6 - x0) / cell)); ii++) { const q = jj * n + ii; if (lcRiv[q]) dry(q); }
      }
    }
    await brk();
    smoothRiver(n, cover, heights, inlandW, lakeYG, bltM);
    await brk();
    if (chogang) chogang.channel(scanInside, x0, z0, n, cell, q => {
      if (cover[q] === 3 || bltM[q]) return;
      cover[q] = 3;
      inlandW[q] = 1;
      heights[q] -= 1.1;
    });
    // roads from the 12 neighbouring 500 m slots too (a road there can reach this tile's halo), so both tiles of a seam carve the same cells
    let anyRiv = false; for (let q = 0; q < n * n && !anyRiv; q++) anyRiv = cover[q] === 3 && !!inlandW[q] && lakeYG[q] < -1e8;
    if (anyRiv) {
      await includeEdges();
      const rw = []; for (const rs of rSlots) if (rs) for (const r of rs) if (!(r.flags & RFLAG_BRIDGE)) for (let k = 0; k + 3 < r.pts.length; k += 2) rw.push([r.pts[k], r.pts[k + 1], r.pts[k + 2], r.pts[k + 3], r.w * .5]);
      carveStreams(n, cell, x0, z0, cover, heights, hPre, inlandW, lakeYG, rw);
      await brk();
    }
    await brk();
    if (land && !north?.owns(tx * 2, tz * 2))
      easeRoadGrades(n, x0, z0, rSlots, heights, cover, noDem, bltM, gradeTunnels);
    // The outdoor theatre below the Pyeongchang literature hall has
    // a flat sand floor at 579.05 m. Estimate the earth under its eight
    // rows from the model. The fast tile reuses these graded samples.
    if (tx === 122 && tz === -6 && !fast && (!missingDEM || pats?.length)) {
      const q = (122760 - x0) / cell + n * ((-5170 - z0) / cell);
      heights[q] = heights[q + 1] = heights[q + 2] = 579;
      heights[q + n] = heights[q + n + 1] = heights[q + 2 * n] = 579;
      heights[q + n + 2] = 578.5;
    }
    // Fast tiles skip the road pack. The museum file includes a small
    // second grid with the finished driveway, wholly inside one tile.
    if (fast && site && pats?.length > 1) {
      const p = pats[1], a = (p.x0 - x0) / cell, b = (p.z0 - z0) / cell;
      if (p.cell === cell && a >= 0 && b >= 0 && a + p.n <= n && b + p.n <= n)
        for (let j = 0; j < p.n; j++) for (let i = 0; i < p.n; i++)
          heights[(b + j) * n + a + i] = p.h[j * p.n + i] * .1;
    }
    if (uiam && (fast || anyNoDem)) uiam.banks(n, cell, x0, z0, heights, noDem, fast, hPre, inlandW, lakeYG);
    chogang?.level(x0, z0, n, cell, heights, cover, inlandW, lakeYG);
    shoreSand(n, cover, heights, inlandW, lakeYG, bltM, lcW);
    if (mvts.length && await nearSea(x0, z0, x1, z1, getLc)) await beachGround({ n, cell, x0, z0, heights, cover, inlandW, open: openG, wood: (x, z) => lcRaw(Mf(x / lcCell), Mf(z / lcCell)) === 1, ground: lcAt, scanInside, ringRow, brk, outlines: SHORE_BEACHES,
      mvts: await waitForMap(sig, () => vectorMap.box(x0 - BEACH_M, z0 - BEACH_M, x1 + BEACH_M, z1 + BEACH_M, missing, sig)) });
    folkGround(n, cell, x0, z0, cover, folkEx());
    folkYards(n, cell, x0, z0, cover, folkEx());
    yardGround(n, cell, x0, z0, cover, heroEx());
    // Coastal reclamation already uses all twelve neighbours. Inland, a
    // greenhouse can cross the same seam even without a river or a DEM bump.
    // Consult only this tile's resident SKRB, never a pack left by a trip.
    if (sks.length === 4 && !north?.owns(tx * 2, tz * 2)) {
      const gx = tx >> 4, gz = tz >> 4, pack = buildingFiles.peek(`${gx}_${gz}`);
      const rows = pack?.greenhouses;
      if (rows) {
        // Four neighbouring columns, excluding the middle two on the
        // tile's own rows. At the pack edges the mask clips to 32 bits.
        const col = (tx & 15) * 2, row = (tz & 15) * 2;
        const mask = col ? 15 << (col - 1) : 7;
        if (((rows[row - 1] | rows[row + 2]) & mask) ||
            ((rows[row] | rows[row + 1]) & mask & ~(3 << col))) {
          const cells = neighbours();
          for (let i = 0; i < cells.length; i++) {
            const [x, z] = cells[i];
            if ((x >> 5) !== gx || (z >> 5) !== gz || !(rows[z & 31] & 1 << (x & 31)) ||
                north?.owns(x, z)) continue;
            bounds ??= terrainBounds(x0, z0, x1, z1, cell);
            const slot = outer?.[i] ?? decodeBuildingSlot(pack, x, z, false, bounds, true);
            if (slot?.blds.length) sks.push(slot);
          }
        }
      }
    }
    greenhouseGround(n, cell, x0, z0, cover, sks);
    await brk();
    // Build clipped flat polygonal reflective lake water mesh for this 1km terrain tile (1 Draw Call)
    const tx0 = tx * TERRAIN_TILE_SIZE, tz0 = tz * TERRAIN_TILE_SIZE, tx1 = tx0 + TERRAIN_TILE_SIZE, tz1 = tz0 + TERRAIN_TILE_SIZE;
    const lPos = [], lIdx = [];
    for (const m of waterMaps) {
      const cx0 = Mx(m.x0, tx0), cz0 = Mx(m.z0, tz0), cx1 = Mn(m.x1, tx1), cz1 = Mn(m.z1, tz1);
      if (cx1 <= cx0 || cz1 <= cz0) continue;
      const clip = [cx0, cz0, cx1, cz1];
      for (const w of m.w) {
        const ly = lakeLvl.get(w);
        if (ly === undefined || !ovl(w, cx0, cz0, cx1, cz1)) continue;
        // Both terrain tiles need a bed. Let the western one draw the
        // whole small pond, including its 1.7 m tip beyond the tile edge.
        if (w.wholePond && w.x0 < tx0) continue;
        const bounds = w.wholePond ? [cx0, cz0, m.x1, cz1] : clip;
        triangulateLakePoly(w.o, w.h, ly, bounds, lPos, lIdx);
      }
    }
    await brk();
    if (north?.terrainAt(tx, tz)) throw new DOMException('Region changed', 'AbortError');
    if (lPos.length) {
      let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
      for (let k = 0; k < lPos.length; k += 3) {
        const px = lPos[k], py = lPos[k + 1], pz = lPos[k + 2];
        bx0 = Mn(bx0, px); bx1 = Mx(bx1, px); by0 = Mn(by0, py); by1 = Mx(by1, py); bz0 = Mn(bz0, pz); bz1 = Mx(bz1, pz);
      }
      const lcx = (bx0 + bx1) * .5, lcy = (by0 + by1) * .5, lcz = (bz0 + bz1) * .5; let r2 = 0;
      for (let k = 0; k < lPos.length; k += 3) r2 = Mx(r2, (lPos[k] - lcx) ** 2 + (lPos[k + 1] - lcy) ** 2 + (lPos[k + 2] - lcz) ** 2);
      lruS(lakeC, `${tx},${tz}`, { pos: new Float32Array(lPos), idx: new Uint32Array(lIdx), bs: [lcx, lcy, lcz, r2 ** .5] }, 128);
    } else lruS(lakeC, `${tx},${tz}`, null, 128);

    if (tx > -24 && tx < -14 && tz > -11 && tz < -4) flatLowHan(n, cell, x0, z0, cover, heights);
    // Both faces of a shared edge use the same native height. A diagonal
    // neighbour also owns the corner where two regional tiles meet. Only
    // request adjacent Seoul tiles, including on a cold regional arrival.
    if(seoulTile || seoulTilesByNum) {
      let weights,original;
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
        if(!i && !j)continue;
        const a=tx+i,b=tz+j,q=seoulTile ? seoulTile(a,b) : seoulTilesByNum.get(a*65536+b);
        if(!q)continue;
        const nb=await q;
        if(!nb || nb.n!==n)continue;
        weights ||= new Uint8Array(n*n);
        original ||= heights.slice();
        for(let v=Mx(0,100*j-6);v<Mn(n,n+100*j+6);v++)
          for(let u=Mx(0,100*i-6);u<Mn(n,n+100*i+6);u++) {
            const x=u-100*i,z=v-100*j,k=v*n+u;
            const w=Mn(6,7-Mx(2-x,x-102,2-z,z-102));
            if(w<=weights[k])continue;
            // The local terrace samples already include the transition from Seoul.
            // Keep the shared edge exact. Never apply the fade twice at a pad anchor.
            if (terraces && w < 6) {
              const wx = x0 + u * cell, wz = z0 + v * cell;
              if (patchHeight(terraces, wx, wz)?.[1] === 1 && elevation(wx, wz) === null) continue;
            }
            weights[k]=w;
            const p=Mn(104,Mx(0,z))*n+Mn(104,Mx(0,x));
            heights[k]=(nb.heights[p]*w+original[k]*(6-w))/6;
            if(w===6)cover[k]=nb.cover[p];
          }
      }
    }
    await brk();
    terracePads(tx, tz, heights, cover, noDem, atlas?.cfg?.pads || []);
    { const campus = await groundOf(tx, tz); if (campus) coverGround(campus, cover); }
    if (tz > 430) { const g = await import('../nature/jeju-ground.js').catch(() => null); if (g?.near(tx, tz)) g.paint(x0, z0, n, cell, heights, cover); } // rocks of Jeju the 30 m elevation model smooths away
    if (tz > 463 && tz < 469) { const g = await import('../nature/halla-ground.js').catch(() => null), d = g?.near(tx, tz) && await mountain.read('halla', g.bounds, g.load, sig); if (d) g.paint(d, x0, z0, n, cell, heights, cover); } // the summit of Hallasan: crater lake, bare walls, no tall wood above the firs
    if (tx === 144 || tx === 145) { const g = await import('../nature/museom-ground.js').catch(() => null); if (g?.near(tx, tz)) g.paint(x0, z0, n, cell, heights, cover, fast ? lcW : lcRiv, hPre); } // the sand bed of the Naeseongcheon round Museom village
    if (tx === 141 && (tz === 70 || tz === 71) || tx === 150 && (tz === 62 || tz === 63)) { const g = await import('../nature/sosu-ground.js').catch(() => null); if (g?.near(tx, tz)) g.paint(x0, z0, n, cell, heights); } // the level court of the Sosu Museum the brook of Seonbichon and a court of Buseoksa, Yeongju
    if (tx === 37 || tx === 38) { const g = await import('../nature/maisan-ground.js').catch(() => null); if (g?.near(tx, tz)) g.paint(x0, z0, n, cell, heights, cover); } // the two rock peaks of Jinan, which it smears
    { const g = await import('./crags.js').catch(() => null), k = g?.place(tx, tz), rock = k && await mountain.read(k, g.PLACES[k], signal => g.load(k, signal), sig); if (rock) g.paint(rock, x0, z0, n, cell, heights, cover); } // crags of Wolchulsan, Seoraksan and others, seen by satellite
    if (tx > 129 && tx < 133 && tz > -72 && tz < -69) { const g = await import('../nature/ulsan-ground.js').catch(() => null), d = g?.near(tx, tz) && await mountain.read('ulsan', g.bounds, g.load, sig); if (d) g.paint(d, x0, z0, n, cell, heights, cover); } // Ulsanbawi, after the crags: its own surface
    { const g = await import('../mountains/ground.js').catch(() => null), tops = g?.near(tx, tz); if (tops?.length) g.paint(tops, x0, z0, n, cell, (x, z) => elevation(x, z) ?? fallback(x, z), cover); } // open ground, rock and scrub on the summits instead of tall wood
    if (tz === 271 && (tx === 1 || tx === 2)) { const g = await import('../nature/mudeung-ground.js').catch(() => null); if (g?.near(tx, tz)) g.paint(x0, z0, n, cell, heights, cover); } // the stone columns of Mudeungsan, a step it lays down to a slope
    if (tx === 189 && tz === 274) {
      const island = await import('../coast/deungdaeseom.js').catch(() => null);
      island?.paint(x0, z0, n, cell, heights, cover);
    }
    if (miss || noGrid || noAtlas || layers) demMiss.set(key, {
      t: Date.now(), n: miss ? missedBefore + 1 : 0, overview: noGrid, catalogue: noAtlas, layers,
    });
    else demMiss.delete(key);
    return encodeTerrainTile({ tx, tz, cell, n, halo, heights, cover });
  }

  // 경찰서, 소방서, 병원 건물의 표 (traffic-ext/base-rows.js). 받지 못하면 건물은 자료 그대로 서고 다음 칸에서 다시 받는다
  const baseFiles = tileFiles(8, async (id, signal) => {
    const r = await fetch(assetUrl('data/base-buildings/' + id + '.json'), { signal });
    if (!r.ok) throw Error('Missing base buildings');
    return indexRows((await r.json()).rows);
  });
  const basesIn = async (tx, tz) => (await Promise.all(tablesFor(tx * CHUNK_SIZE + 250, tz * CHUNK_SIZE + 250, O).map(baseFiles))).flatMap(m => m?.get(`${tx},${tz}`) || []);

  let hEx = null;
  const folkEx = () => [...heroEx().filter(e => FOLK_GROUND.test(e.id)), ...precinctXZ.filter(c => c[4] > 1 || c[3] === 3 && !c[4]).map(folkCircle)];
  const heroEx = () => hEx ||= Dist.SEOUL_HERO_LANDMARKS.filter(l => l.kr).map(l => heroLandmarkExclusion(l, lo => (lo - O.lon) * O.kx, la => (O.lat - la) * O.kz));
  // A long campus boundary may encompass a ridge and several roads.
  // Keep the usual land-cover correction there without treating the
  // entire site and its surroundings as a single tower.
  let tall; const towers = () => tall ||= Dist.SEOUL_HERO_LANDMARKS
    .filter(l => l.kr && l.h >= TOWER_H && !l.preserveRelief)
    .map(l => ({ hill: ON_HILL.has(l.id), x: (l.lon - O.lon) * O.kx, z: (O.lat - l.lat) * O.kz, r: l.exclusionRadius || 0 }));
  const buildChunk = (tx, tz, sig) => {
    const key = `${tx},${tz}`, gap = chC.get(key)?.missing;
    // Share the provisional result with neighbours and signs. The file
    // cache owns the retry clock. A neighbour can recover a file first.
    if (gap && (gap.atlas && !loadAtlas.waiting() || gap.buildings && !buildingFiles.waiting(gap.key) ||
        gap.roads && !roadFiles.waiting(gap.key) ||
        gap.vectors?.some(([files, name]) => !files.waiting(name)))) chC.delete(key);
    return waitForMap(sig, () => cached(chC, chI, key, () => assembleRegion(tx, tz)));
  };
  // Only the final ordering matches the worker. This includes culling,
  // the building cap and any Seoul buildings before a border addition.
  // Keep replacement triangles tied to the same buffer across retries.
  const roofCaps = new WeakMap(), shopFronts = new WeakMap(), roofRings = [];
  function encodeRegion(tx, tz, buildings, roads) {
    const raw = encodeChunk(tx, tz, buildings, roads);
    let caps;
    for (let i=0; i<buildings.length; i++) {
      const b = buildings[i];
      if (!b.outline) continue;
      const roof = crossedRoof(b.pts, pip, roofRings);
      if (roof) (caps ??= {})[i] = roof;
    }
    if (caps) roofCaps.set(raw, caps);
    return raw;
  }

  async function assembleRegion(tx, tz) {
    await readyP;
    const cx0 = tx * CHUNK_SIZE, cz0 = tz * CHUNK_SIZE, cx1 = cx0 + CHUNK_SIZE, cz1 = cz0 + CHUNK_SIZE;
    const owner = north;
    if (owner?.owns(tx, tz)) {
      const [slot, roads] = await Promise.all([readSlot(tx, tz), readRoadSlot(tx, tz)]);
      const raw = encodeChunk(tx, tz, slot?.blds || [], await nodeRoads(roads || []));
      if (owner !== north) throw new DOMException('Region changed', 'AbortError');
      return lruS(chC, `${tx},${tz}`, { raw, signs: [] }, 96);
    }
    if (!atlas) await loadAtlas();
    const needsAtlas = !atlas, key = `${tx >> 5}_${tz >> 5}`;
    let gaps;
    const missing = (files, name) => (gaps ??= []).push([files, name]);
    const [mvts, sk, rSlot, bases] = await Promise.all([
      vectorMap.box(cx0 - 25, cz0 - 25, cx1 + 25, cz1 + 25, missing),
      readSlot(tx, tz), readRoadSlot(tx, tz), basesIn(tx, tz),
    ]);
    await kBrk();
    // same 8 ms breaks as buildTerrain: a dense city chunk (Daegu centre) took 121 ms in one task after its inputs arrived
    const brk = kBrk;
    const roads = [], rGrid = new Map(), rgK = (x, z) => x * 100003 + z;
    const regRoadSeg = (ax, az, bx, bz, c, fl) => {
      if (!(fl & RFLAG_BRIDGE) && c <= 4) for (let gx = Mf(Mn(ax, bx) / 28), x1 = Mf(Mx(ax, bx) / 28); gx <= x1; gx++)
        for (let gz = Mf(Mn(az, bz) / 28), z1 = Mf(Mx(az, bz) / 28); gz <= z1; gz++) { const k = rgK(gx, gz); (rGrid.get(k) || rGrid.set(k, []).get(k)).push([ax, az, bx, bz, c]); }
    };
    if (rSlot?.length) {
      for (const r of rSlot) {
        roads.push(r);
        for (let i = 0; i + 3 < r.pts.length; i += 2) regRoadSeg(r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], r.c, r.flags);
      }
      const logs = tx === 289 && tz === 185 && (await import('../nature/museom-ground.js').catch(() => null))?.onBridge; // the log footbridge of Museom is a model, not a paved way
      for (const r of minorRoadsFill(rSlot, mvts, tx, tz)) {
        if (logs && logs(r.pts)) continue;
        roads.push(r);
        for (let i = 0; i + 3 < r.pts.length; i += 2) regRoadSeg(r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], r.c, r.flags);
      }
    } else if (mvts.length) {
      for (const { c,w,flags,pts } of tileWays(mvts,tx,tz,CHUNK_SIZE)) {
        roads.push({ c,w,flags,pts });
        for (let i=2; i<pts.length; i+=2)
          regRoadSeg(pts[i-2],pts[i-1],pts[i],pts[i+1],c,flags);
      }
    } else if (!rSlot && atlas?.roads) {
      for (const ar of atlas.roads) for (let i = 2; i + 3 < ar.length; i += 2) {
        const ax = ar[i], az = ar[i + 1], bx = ar[i + 2], bz = ar[i + 3];
        if (Mx(ax, bx) < cx0 - 60 || Mn(ax, bx) > cx1 + 60 || Mx(az, bz) < cz0 - 60 || Mn(az, bz) > cz1 + 60) continue;
        roads.push({ c: ar[0], w: ar[1], flags: 0, pts: [Mn(cx1 + 120, Mx(cx0 - 120, ax)), Mn(cz1 + 120, Mx(cz0 - 120, az)), Mn(cx1 + 120, Mx(cx0 - 120, bx)), Mn(cz1 + 120, Mx(cz0 - 120, bz))] });
      }
    }
    if (tx===-28 && tz===149) {
      for (let i=roads.length-1;i>=0;i--) {
        const {c,flags,pts}=roads[i];
        if (c===7 && flags & RFLAG_BRIDGE && underSapgyoDeck(pts)) roads.splice(i,1);
      }
    }
    const hitsRoad = (b, maxCls, coreOnly) => {
      for (let gx = Mf(b.x0 / 28), x1 = Mf(Mx(b.x0, b.x1) / 28); gx <= x1; gx++)
        for (let gz = Mf(b.z0 / 28), z1 = Mf(Mx(b.z0, b.z1) / 28); gz <= z1; gz++)
          for (const [ax, az, bx, bz, rc] of rGrid.get(rgK(gx, gz)) || []) {
            if (rc > maxCls || Mx(ax, bx) < b.x0 || Mn(ax, bx) > b.x1 || Mx(az, bz) < b.z0 || Mn(az, bz) > b.z1) continue;
            // Each segment is indexed in every cell of its bounds. Test
            // it only in the first cell shared with this footprint.
            if (gx !== Mf(Mx(b.x0, Mn(ax, bx)) / 28) || gz !== Mf(Mx(b.z0, Mn(az, bz)) / 28)) continue;
            if (crossesFootprint(b, ax, az, bx, bz, coreOnly, pip)) return 1;
          }
      return 0;
    };
    const bCands = [];
    let parcels;
    await brk();
    for (const b of sk?.blds || []) {
      await brk();
      if (hitsRoad(b, 2, 1)) continue;
      bCands.push({ h: b.h, k: b.k, hEst: b.hEst, flags: b.flags, outline: b.outline, pts: b.pts, cx: b.cx, cz: b.cz, x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, score: b.h * 4 + Mn(700, b.a) + 25 });
    }
    for (const b of freshIn(bases, tx, tz)) { bCands.push({ ...b, flags: packRoofFlags(0, 4) }); }
    const zP = []; for (const m of mvts) for (const z of m.z) if (ovl(z, cx0, cz0, cx1, cz1) && z.zk >= 3) zP.push(z);
    const inH = hanokXZ.some(([hx, hz, r2]) => (cx0 + 250 - hx) ** 2 + (cz0 + 250 - hz) ** 2 <= r2);
    for (const m of mvts) for (const b of m.b) {
      if (b.cx < cx0 || b.cx >= cx1 || b.cz < cz0 || b.cz >= cz1) continue;
      await brk();
      parcels ??= parcelIndex(bCands,pip);
      if (parcels.occupied(b) || hitsRoad(b, 4, 0)) continue;
      parcels.add(b);
      const zk = zP.find(zp => ovl(zp, b.cx, b.cz, b.cx, b.cz) && pip(b.cx, b.cz, zp.pts))?.zk || 0;
      const hs = rnd(Mr(b.cx * 3), Mr(b.cz * 3)), rs = rnd(Mr(b.cz * 5), Mr(b.cx * 2));
      let kind = zk === 4 || zk === 6 || zk === 7 || zk === 3 ? zk : 0, h = b.rh;
      if (h > 6.5) kind ||= h >= 28 && b.as >= 1.9 && zk !== 3 ? 1 : h <= 11 && b.a < 210 ? 2 : 3;
      else if (inH && b.a < 360) { kind = 2; h = 4.6 + hs * 2.2; }
      else if (kind === 4 || kind === 6) h = (kind === 4 ? 13.5 : 8.5) + hs * 5;
      else if (zk === 11 && b.a >= 340 && b.as >= 2.15 && b.md >= 9 && b.md <= 22) { kind = 1; h = 38 + Mf(hs * 12) * 2.9; }
      else if (zk === 3 || (b.a >= 175 && rs < .52)) { kind = 3; h = 10.5 + Mf(hs * 5) * 3.4; }
      else { kind = 2; h = 6.8 + Mf(hs * 3) * 2.8; }
      h = Mx(3.6, Mn(560, Mr(h * 10) * .1));
      const rc = b.c ? parseInt(b.c.slice(1), 16) : -1;
      const ri = rc >= 0 ? nearestRoofPaletteIndex(rc >> 16, rc >> 8 & 255, rc & 255)
        : inH && h < 10 ? 8 : kind === 6 ? (rs < .6 ? 11 : 9) : roofP[kind === 2 ? 0 : 1][Mf(rs * 6)];
      bCands.push({ h, k: kind, hEst: b.rh > 6.5 ? 0 : 1, flags: packRoofFlags(kind === 3 && h >= 28 && rs < .55 ? BFLAG_GLASS : 0, ri), pts: [...b.pts], score: h * 4 + Mn(600, b.a) });
    }
    // 서울 밖 히어로(불국사, 화성행궁 등 kr 전용 GLB) 배제 구역 안 전국 건물은 뺀다 (서울 청크의 audit-conflicts --fix와 같은 판정)
    await brk();
    const hx = heroEx().filter(e => e.x + e.r > cx0 && e.x - e.r < cx1 && e.z + e.r > cz0 && e.z - e.r < cz1);
    if (hx.length) for (let i = bCands.length; i--;) {
      const b = bCands[i], P = b.pts; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, mx = 0, mz = 0;
      for (let k = 0; k < P.length; k += 2) { x0 = Mn(x0, P[k]); x1 = Mx(x1, P[k]); z0 = Mn(z0, P[k + 1]); z1 = Mx(z1, P[k + 1]); mx += P[k]; mz += P[k + 1]; }
      mx /= P.length / 2; mz /= P.length / 2;
      if (hx.some(e => overlapsHeroLandmark(e, mx, mz, P, x0, z0, x1, z1))) bCands.splice(i, 1);
    }
    // [BLDG-A] V90 gpu-a shots-1215-j Busan Hwangnyeongsan: a 36.5 m commercial box (glass by the procedural rule) stood by the summit
    //   broadcast masts with the slope cutting its walls; Mokpo Yudalsan gazebos were plain boxes. A box holding a drop point is left out;
    //   a box whose middle is within r m of a mast and taller than h becomes an h m equipment house (kind 4, not glass, estimated height)
    const mdp = [...MOUNTAIN_DROP, ...WOLJI_DROP, ...COAST_DROP].filter(([x, z]) => x > cx0 - 60 && x < cx1 + 60 && z > cz0 - 60 && z < cz1 + 60), mlw = MOUNTAIN_LOWER.filter(([x, z, r]) => x + r > cx0 && x - r < cx1 && z + r > cz0 && z - r < cz1);
    if (mdp.length || mlw.length) for (let i = bCands.length; i--;) {
      const b = bCands[i], P = b.pts; let mx = 0, mz = 0;
      for (let k = 0; k < P.length; k += 2) { mx += P[k]; mz += P[k + 1]; }
      mx /= P.length / 2; mz /= P.length / 2;
      if (mdp.some(([x, z]) => pip(x, z, P))) { bCands.splice(i, 1); continue; }
      const lw = mlw.find(([x, z, r, h]) => Math.hypot(mx - x, mz - z) < r && b.h > h);
      if (lw) { b.h = lw[3]; b.k = 4; b.hEst = 1; b.flags &= ~BFLAG_GLASS; }
    }
    for (const [, la, lo, r] of NO_GLASS) {
      const [gx, gz] = toXZ(la, lo);
      if ((cx0 + 250 - gx) ** 2 + (cz0 + 250 - gz) ** 2 > (r + 360) ** 2) continue;
      for (const b of bCands) {
        if (!(b.flags & BFLAG_GLASS)) continue;
        const P = b.pts; let mx = 0, mz = 0; for (let k = 0; k < P.length; k += 2) { mx += P[k]; mz += P[k + 1]; } mx /= P.length / 2; mz /= P.length / 2;
        if ((mx - gx) ** 2 + (mz - gz) ** 2 < r * r) b.flags &= ~BFLAG_GLASS;
      }
    }
    { const [la, lo] = toLL(cx0 + 250, cz0 + 250);
      if (la > JEJU_BOX[0] && la < JEJU_BOX[2] && lo > JEJU_BOX[1] && lo < JEJU_BOX[3]) {
        for (const b of bCands) {
          const P = b.pts; let mx = 0, mz = 0; for (let k = 0; k < P.length; k += 2) { mx += P[k]; mz += P[k + 1]; } mx /= P.length / 2; mz /= P.length / 2;
          if (!(b.k === 2 && b.h <= JEJU_LOW_H)) continue;
          const ri = JEJU_ROOF[Mf(rnd(Mr(mx * 7), Mr(mz * 3)) * JEJU_ROOF.length) % JEJU_ROOF.length];
          b.flags = packRoofFlags(b.flags & 3, ri);
        }
      }
    }
    // Gamcheon hillside village: one to three storeys on tiny lots. The national data gives these houses the height of town villas.
    // Heights are estimates from the lot size. Paint: public/structs/hill-paint.js.
    if (hillTile(cx0, cz0)) for (let i = bCands.length; i--;) {
      const b = bCands[i];
      const P = b.pts, n = P.length; let mx = 0, mz = 0, A = 0;
      for (let k = 0; k < n; k += 2) { mx += P[k]; mz += P[k + 1]; A += P[k] * P[(k + 3) % n] - P[(k + 2) % n] * P[k + 1]; }
      mx /= n / 2; mz /= n / 2; A = Ma(A) / 2;
      if (A > 2300 && Math.hypot(mx - 179368, mz - 273626) < 16) { bCands.splice(i, 1); continue; } // a garage below the ground (OSM layer -1)
      if (!hillHome(mx, mz) || A > 420) continue;
      const v = hillView(mx, mz); // the open side of the viewpoint, 2: no house, 1: one low storey
      if (v > 1) { bCands.splice(i, 1); continue; }
      const q = rnd(Mr(mx * 3), Mr(mz * 3)), f = v || A < 20 ? 0 : A > 150 ? 2 : q < .46 ? 0 : q < .93 || A < 45 ? 1 : 2;
      b.k = 2; b.h = v ? 2.6 : [3, 5.7, 8.3][f] + Mr(q * 7 % 1 * 4) * .1; b.hEst = 1; b.flags = packRoofFlags(0, 3);
    }
    // 절, 서원, 고택 경내(korea-atlas.json cfg.hanok 원 중 넷째 값 1, 위성사진의 기와지붕을 보고 고른 추정 구역): 전국 건물 자료엔 전각이 빌라나 상가 높이로 들어 있어
    //   대웅전 옆에 벽돌집이 섰다. 자료의 높이도 절차적으로 고른 값(금산사 전각이 20.5 m)이라 바닥 넓이 PRECINCT_A m² 아래 건물은 단층 기와집(k 2, 먹기와 8)으로. 높이는 처마 높이를 넓이로 어림한 추정치(100 m²면 3.8 m, 900 m²면 5 m)
    //   넷째 값 3 = 초가 마을(낙안읍성, 성읍민속마을): 넓이 THATCH_A m² 아래는 처마 2.7 ~ 3 m 초가(지붕은 public/props/hanok-roofs.js), 그보다 크면 관아 기와집
    for (const [gx, gz, r, kind] of precinctXZ) {
      if (Math.max(Ma(cx0 + 250 - gx), Ma(cz0 + 250 - gz)) > r + 280) continue;
      for (const b of bCands) {
        const P = b.pts, n = P.length; let mx = 0, mz = 0, A = 0;
        for (let k = 0; k < n; k += 2) { mx += P[k]; mz += P[k + 1]; A += P[k] * P[(k + 3) % n] - P[(k + 2) % n] * P[k + 1]; }
        mx /= n / 2; mz /= n / 2; A = Ma(A) / 2;
        if ((mx - gx) ** 2 + (mz - gz) ** 2 > r * r || A > PRECINCT_A || b.h > PRECINCT_H) continue;
        b.k = 2; b.h = Mr(Mn(b.h, 3.2 + Math.sqrt(A) * .06) * 10) * .1; b.hEst = 1; b.flags = packRoofFlags(0, 8);
        if (kind === 3 && A < THATCH_A) { b.h = Mr((2.7 + Mn(.3, A * .003)) * 10) * .1; b.flags = packRoofFlags(0, 7); }
      }
    }
    // OSM 기독교 예배소(교회,성당) 점이 든 주거,공공 건물(전국 자료엔 종교시설이 k 4)은 종교 k 5로: 옥상 첨탑,십자가(civic-props)와 종교 외벽색. 상가(k 3) 안 교회는 상가 그대로
    for (const m of mvts) for (const p of m.p) if (p[4]) { const b = bCands.find(o => (o.k === 4 || o.k === 2 || o.k === 7 || !o.k) && o.h >= 6 && o.h <= 30 && pip(p[0], p[1], o.pts)); if (b) b.k = 5; }
    fitBases(bases, bCands, b => { b.flags = packRoofFlags(0, 4); });
    // 청크당 건물 상한: m_ 타일 900동(scripts/patch-korea-buildings-overture.mjs M_CAP) + OSM 빈틈. 서울 청크는 같은 워커로 1,449동까지 짓는다
    if (bCands.length > REGIONAL_BLDG_CAP) bCands.sort((a, b) => b.score - a.score).length = REGIONAL_BLDG_CAP;
    const extra = await moreShops(tx, tz), signs = [], seenP = new Set(), addSign = (px, pz, cat, nm, most = 96) => {
      if (signs.length >= most || px < cx0 - 8 || px > cx1 + 8 || pz < cz0 - 8 || pz > cz1 + 8) return;
      const pk = `${Mr(px / 4)},${Mr(pz / 4)}:${nm}`; if (!seenP.has(pk)) { seenP.add(pk); signs.push([px, pz, 0, cat, nm]); }
    };
    for (const s of sk?.signs || []) addSign(s[0], s[1], s[3], s[4]);
    for (const m of mvts) for (const [px, pz, cat, nm] of m.p) addSign(px, pz, cat, nm);
    appendShopSigns(extra, tx, tz, addSign);
    await brk();
    if (jangsa.contains(tx, tz, CHUNK_SIZE)) await jangsa.fit(roads, RFLAG_BRIDGE);
    folkLanes(roads, folkEx());
    const paths=await nodeRoads(roads);
    if (owner !== north && north?.owns(tx, tz)) throw new DOMException('Region changed', 'AbortError');
    // Never retain a temporary MVT or overview substitute as the final
    // source for a listed cell. A successfully decoded empty slot is final.
    await Promise.all([levelTunnels(tx, tz), deckSurvey.ready(tx, tz), trackside.ready(tx, tz), plazas.ready(tx, tz), walkSurvey.ready(tx, tz)]);
    const result = { raw: encodeRegion(tx, tz, bCands, paths), signs, reach: roadReach(tx,tz,paths) };
    shopFronts.set(result.raw, openShops(bCands, krSigns(signs), pip)); // in the order encodeRegion left them
    const noBuildings = sk === undefined && hasBuildings(tx >> 5, tz >> 5), noRoads = !rSlot && hasRoads(tx >> 5, tz >> 5);
    if (needsAtlas || noBuildings || noRoads || gaps)
      result.missing = { key, atlas: needsAtlas, buildings: noBuildings, roads: noRoads, vectors: gaps };
    return lruS(chC, `${tx},${tz}`, result, 96);
  }

  const patchChunk = async (tx, tz, raw, partial) => {
    // 서울 청크에는 서울 밖(경계 청크의 경기도 쪽) 건물만 덧붙인다. 서울 안 전국 건물은 서울 데이터와 겹치고
    // 궁궐, 광화문 같은 히어로 배제 구역을 모른다 (광화문 자리 33 m 상자, 경복궁 안 건물 더미)
    await readyP;
    if (!atlas) await loadAtlas();
    const needsAtlas = !atlas, key = `${tx >> 5}_${tz >> 5}`;
    const slot = await readSlot(tx, tz);
    if (partial && !north?.owns(tx, tz) && (needsAtlas || slot === undefined && hasBuildings(tx >> 5, tz >> 5))) {
      // Only the copy passed to this worker depends on a regional file.
      // Never invalidate or modify the original Seoul payload.
      const copy = raw.slice(0);
      partial.set(copy, { key, atlas: needsAtlas, buildings: true });
      return copy;
    }
    const blds = slot?.blds.filter(b => !detectSeoulDistrictStrict(...toLL(b.cx, b.cz)));
    if (!blds?.length) return raw.slice(0);
    const ch = decodeChunk(raw);
    const extra = missingBuildings(tx, tz, ch.buildings, blds);
    return extra.length ? encodeRegion(tx, tz, [...ch.buildings, ...extra], ch.roads) : raw.slice(0);
  };

  // [BLDG-B] roadNamesAt(x, z): the OSM road names of the loaded z14 vector tile under (x, z), in the form src/traffic/road-names.js
  // pickRoadName takes ({ names: [[ko, en, class]], segs: [ax, az, bx, bz, name, -1] (no address numbers), grid of 64 m cells, skip });
  // null while that tile is not loaded (the regional chunks fetch it before they are built). Built once per tile
  const RN_CELL = 64;
  function roadNamesAt(x, z) {
    const [la, lo] = toLL(x, z), m = vectorMap.peek(`${Mf(l2x(lo, 14))}_${Mf(l2y(la, 14))}`);
    if (!m?.n) return null;
    if (m.rn) return m.rn;
    const names = [], ix = new Map(), segs = [], grid = new Map();
    for (const { ko, en, c, pts } of m.n) {
      const k = ko + '|' + en; let id = ix.get(k);
      if (id === undefined) { ix.set(k, id = names.length); names.push([ko, en, c]); }
      for (let i = 0; i + 3 < pts.length; i += 2) {
        const ax = pts[i], az = pts[i + 1], bx = pts[i + 2], bz = pts[i + 3]; if (Mh(bx - ax, bz - az) <= .5) continue;
        const si = segs.length / 6; segs.push(ax, az, bx, bz, id, -1);
        for (let gx = Mf(Mn(ax, bx) / RN_CELL); gx <= Mf(Mx(ax, bx) / RN_CELL); gx++) for (let gz = Mf(Mn(az, bz) / RN_CELL); gz <= Mf(Mx(az, bz) / RN_CELL); gz++) { const g = gx * 65536 + gz; (grid.get(g) || grid.set(g, []).get(g)).push(si); }
      }
    }
    return (m.rn = { names, numbers: false, segs: new Float32Array(segs), grid, skip: null });
  }

  function detectRegion(lat, lon) {
    const kp = north?.detect(...toXZ(lat, lon));
    if (kp) return kp;
    if (!regXZ.length) return null;
    const [x, z] = toXZ(lat, lon); let best = null, bd = 1e9, nearP = null, pd = 18e3;
    for (const r of regXZ) { const d = Mh(x - r.x, z - r.z); if (d < bd) { bd = d; best = r; } }
    if (!best) return null;
    for (const p of placeXZ) { const d = Mh(x - p.x, z - p.z); if (d < pd) { pd = d; nearP = p; } }
    return { sido: best.sido, sigungu: best.sigungu, label: `${best.sido} ${best.sigungu}`, place: [...best.sigungu.split(' ').reverse().map(t => t.replace(/,/g, ' ')), best.sido].join(', '), nearPlace: nearP, nearDistM: pd };
  }

  return {
    readyP, enableNorth, disableNorth, scenery, get north() { return north; }, get kov() { return kov; }, get atlas() { return atlas; }, get places() { return placeXZ; }, get regions() { return regXZ; },
    get hasCoverTile() { return hasCover; },
    macroHeightAt, macroCoverAt, inKoreaTile, hasLandChunk, searchShops, setTileMasked,
    setGroundFill: hex => { gHex = hex; horizon?.mat?.emissive.setHex(hex); hills?.light(hex); north?.relief?.light(hex); },
    buildTerrain, dressTile, lotOf, buildChunk, roofCaps, shopFronts, recovered, crossings: getCrossings, krSigns, krPublic, patchChunk, detectRegion,
    getLakeData: (tx, tz) => lruG(lakeC, `${tx},${tz}`) || null,
    roadNamesAt, boresOf, decksOf: deckSurvey.of, clearTrack: trackside.clear, groundAt: (x, z) => mouthGround([x, z]), clearPlazas: b => { plazas.clearTrees(b); coastPines(b); }, onPlazas: plazas.at, walksOf: walkSurvey.of, overpassOf: walkSurvey.overpass, tunnelsNear, get nameRev() { return vectorMap.nameRev; },
    hasLakeEntry: (tx, tz) => lakeC.has(`${tx},${tz}`),
    demMissed: (tx, tz) => demMiss.has(`${tx},${tz}`), demWait,
  };
}
return { fitRoadGround, decodeBuildingSlot, terrainBounds, KOREA_ATLAS_URL, KOREA_OVERVIEW_URL, BUMP_FLAT, BUMP_R, DEM_RETRY_MS, NO_SEOUL_SIGN, JEJU_BOX, krSigns, NO_GLASS, krPublic, missingBuildings, ringRow, scanInside, PED_WAYS, PED_NEAR, pedWay, REGIONAL_BLDG_CAP, computeLakeLevel, clipTriRect, triangulateLakePoly, decodeMVT, lcWarp, SMOOTH_FLOOD, FOLK_GROUND, folkGround, folkLanes, folkYards, yardGround, keepRims, terracePads, smoothRiver, STREAM_DEPTH, carveStreams, fillPits, shoreSand, minorRoadsFill, clearLaneStalls, nodeRoads, roadReach, createKoreaStreamer, BUMP_OFF, BUMP_S, BUMP_H, BUMP_REL, BUMP_M, BUMP_MAX, BUMP_COV, massCut, DEM_RETRY_MAX, DEM_PATCHES_URL, DEM_TIMEOUT_MS, JEJU_OLD, JEJU_LOW_H, JEJU_ROOF, PED_W, PED_STEP, PED_MIN, PED_COS, SMOOTH_EDGE, STREAM_SLACK, STREAM_BANK_R, STREAM_ROAD_M, KOREA_WORLD_BOUNDS };
}

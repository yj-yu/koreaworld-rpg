import { firstBoundary } from './region-travel.js';
import { busyRoad, sweptAt, ploughPaths } from './road-snow.js';
import { firstAtlas } from './first-atlas.js';
import { restCanvas } from '../public/lib/canvas-rest.js';
import { tileFiles, retrySources, waitForMap, trimLandHints } from './tile-files.js';
import { steadyBuffer } from './steady-fetch.js';
import { decodeSeoulCrossings } from './crossing-data.js';
import { setSignFinish, loadSignFaces, setSignGlow, getSignAtlas } from './sign-glyphs.js';
import { installPbrTextures, startScans } from './pbr-textures.js';
import { WINDOW_LIGHT_RATES, restRates, windowRatesForHour, occK } from './night-windows.js';
import { createShopSpill, SHOP_EDGES } from './shop-spill.js';
// 쉬는 날(토, 일, 공휴일; 번들 밖 public/lib/kr-holidays.js를 처음 쓸 때 받음, 그 전에는 토, 일만): 업무 빌딩 창 불이 대부분 꺼진다.
//   __game.weekday(0 ~ 6)가 있으면 그 요일 (점검용)
let krHol = null, krHolP = null;
const restDayNow = () => {
  const g = globalThis.__game?.weekday; if (Number.isInteger(g)) return g === 0 || g === 6;
  if (!krHolP && typeof document !== 'undefined') krHolP = import(/* @vite-ignore */ new URL('lib/kr-holidays.js', document.baseURI).href).then(m => { krHol = m; }, () => {});
  return krHol ? krHol.isRestDay() : new Date(Date.now() + 9 * 36e5).getUTCDay() % 6 === 0;
};
// 그 날 그 자리 해 뜨고 지는 시각(KST 시 {rise, set}, lib/sun-times.js 동적, 받기 전 null): 저녁 창 불 오름을 옮기고 아침 불을 줄임 (night-windows-lit.js)
let sunT = null, sunTP = null;
const sunSetAt = (la, lo) => {
  if (!sunTP && typeof document !== 'undefined') sunTP = import(/* @vite-ignore */ new URL('lib/sun-times.js', document.baseURI).href).then(m => { sunT = m; }, () => {});
  return sunT ? sunT.sunTimes(la, lo) : null;
};
import * as THREE from './three-ns.js';
import { facadeGrid } from './facade-grid.js';
import { TILE, drop, spent, wasRead } from './spent.js';
import { trisNear } from './road-near.js';
// The walkers' own file, not a second copy of it in the bundle: a road waits for it before it is built (runCJ).
let crossings = null;
const loadCrossings = () => crossings || import(/* @vite-ignore */ new URL('npc/crosswalk.js', globalThis.process?.versions?.node ? import.meta.url.replace(/\/src\/.*$/, '/public/') : document.baseURI).href).then(m => { crossings = m; }).catch(() => {});
import { boulevardGrates } from './props/boulevard-grates.js';
import { roomLayer, useRooms } from './window-interior.js';
import { lotGrid, lots } from './lot-grid.js';
import { wallMap, layWalls } from './wall-map.js';
import { work } from './frame-work.js';
import { onTrack } from './track-index.js';
import { STRIPS, softenHighlights, roadDepth, wetFrontage, streetLight, tracePass, windowRates, eveningFill } from './street-surfaces.js';
import {
  CHUNK_SIZE, chunkCoords, chunkKey, decodeHLOD,
  TERRAIN_TILE_SIZE, terrainTileKey,
  decodeTerrainTile, prepareSurvey, refineSteps, fineHeight, encodeTerrainTile, decodeTerrainOverview, COVER_COL, groundMottle, ROOF_PALETTE, rnd, quadFlip, quadH,
} from './chunk-format.js';
import { buildSignChunkMesh, createSignChunkTask, setRealSigns, setSignBoards, setSignBrands, setSignFaces } from './signs.js';
import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN, heroLandmarkExclusion, inHeroLandmarkExclusion } from './districts.js';
import { disposeObject3D } from './zero-hitch.js';
import { getWorkerBridges, bridgeSurfaceAt, bridgeCeilAt, pushBridgeWalls, nearDeckWalls } from './han-geo.js';
import { HAN_RIVER_SPINE, HAN_PAL, tSeoulNight, inSeorae } from './hanriver.js';
import { inCgcBand, onCgcLane, cgcFloorAt, cgcUnder, dryTrees, cgcBBox, buildCgcMeshes } from './cheonggyecheon.js';
import { loadGlbGeometries } from './glb-lite.js';
import { createTilePresentation, attachTrees, detachTrees, isTilePresented } from './tile-presentation.js';
import { createShellPool, SMALL, planes } from './shell-pool.js';
import { restBuilders } from './builder-rest.js';
import { createHorizon } from './horizon.js';
import { signView } from './sign-view.js';
import { skylineBox, skylineView } from './skyline-view.js';
import { loadWorkerData, packTreeClear, shopRows } from './worker-init-data.js';
import { hypot as Mh } from './hyp.js';
import { carWet } from './fleet/finish-values.js';

import { chunkSpecies } from './tree-species.js';
import { crownMap, midTreeGeometry, sprayVertices, LEAF_F, PINE_F, TWIG_F } from './tree-distance.js';
import { prepareStands, treeInstances, treePacker } from './tree-shadows.js';
import { fitTreesToWalls, clearOfSignals } from './tree-walls.js';
import { treeSeason, seasonTint, cherryBloom, CHERRY_SHARE } from './season.js';
import { windSync, iceSync, SWAY_GLSL, SWAY_U, SWAY_HEAD, waveLake, SNOW_V, SNOW_F, SNOW_PINE, SNOW_U, SNOW_BARK, BLOOM_V, BLOOM_F, markCherry, snowLineTrees } from './tree-wind.js';
const { min: Mn, floor: Mf, round: Mr, max: Mx, ceil: Mc, PI: MPI, sin: Ms, cos: Mco, abs: Ma, sqrt: Msq, atan2: Mat } = Math;
const ASSET_BASE = (import.meta.env?.VITE_ASSET_BASE_URL || '').replace(/\/+$/, '');
export const assetUrl = p => (!p || /^https?:\/\//i.test(p) ? p : ASSET_BASE ? ASSET_BASE + '/' + String(p).replace(/^\/+/, '') : String(p).replace(/^\/+/, ''));
export const fmt = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const lruG = (m, k) => { const v = m.get(k); if (v !== undefined) { m.delete(k); m.set(k, v); } return v; };
export const lruCap = (m, n) => { while (m.size > n) m.delete(m.keys().next().value); };
export const mkEl = (t, p, par) => { const e = document.createElement(t); if (p) Object.assign(e, p); par?.appendChild(e); return e; };
export const mkCv = (w, h, opt) => { const c = mkEl('canvas', { width: w, height: h }); return [c, c.getContext('2d', opt)]; };
export const ldJ = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } };
export const svJ = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch { return false; } };
export const kd = (keys, a, b) => keys.has(a) || (b && keys.has(b));
export const n3 = fn => { for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) fn(x, z); };
export const axes = k => { const a = SH.ui.ax, w = kd(k, a[0], a[1]), s = kd(k, a[2], a[3]); return [+w - +s, +kd(k, a[4], a[5]) - +kd(k, a[6], a[7]), kd(k, a[8], a[9]), +k.has(a[10]) - +kd(k, a[11], a[12]), w, s]; };
const _cg = new THREE.Color();
export const colGeo = (raw, r, g, b, dropUv, keepIdx) => {
  const geo = !keepIdx && raw.index ? raw.toNonIndexed() : raw; if (geo !== raw) raw.dispose();
  if (g === undefined) { _cg.setHex(r, THREE.SRGBColorSpace); r = _cg.r; g = _cg.g; b = _cg.b; }
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (dropUv) geo.deleteAttribute('uv'); return geo;
};
const mkO = (ks, vs) => Object.fromEntries(ks.map((k, i) => [k, vs[i]]));

let pavementLevel;
let G = null, OV = null, _kr = null, _ovRef = null, SH = null;
const tDataC = new Map(), tDataN = new Map(), tKey = (tx, tz) => tx * 65536 + tz, MAX_TD = 48;
// Builders, their road rules and the tables start with the page, while the map itself is still on its way. src/main.js calls this once.
const roadRules = root => new URL('structs/road-structs.js', root).href;
// also: the tables the road rules ask for once they run.
const newBuilder = also => {
  const w = new Worker(new URL('./chunk-worker.js', import.meta.url), { type: 'module' }), at = f => { const u = new URL(f, document.baseURI).href; return globalThis.__koopKeyed?.(u) ?? u; };
  w.postMessage({ type: 'warm', sm: roadRules(document.baseURI), also: (also || []).map(at) });
  return w;
};
let early;
export function headStart(filesModule) {
  const load = f => import(/* @vite-ignore */ new URL(f, document.baseURI).href);
  early = { filesModule, builders: [newBuilder(['data/deck-ends.json', 'data/pier-veto.json']), newBuilder()], data: loadWorkerData(assetUrl), files: new Map(), hd: load('traffic-ext/hd-roads.js') };
  early.hd.then(h => h.patience(12000)).catch(() => {});
  filesModule?.then(m => m?.warmGround(load)).catch(() => {});
}
const ahead = (u, key = '') => { if (early && !early.files.has(u)) early.files.set(u, steadyBuffer(assetUrl(u + key)).catch(() => null)); return early?.files.get(u); };
// The map arrives before the first view. The optional file list shares
// the same request as the prefetch of people and traffic on the start screen.
export function firstFiles(manifest, { x, z, defer }) {
  if (defer) firstBoundary(x, z);
  const [sx, sz] = chunkCoords(x, z), names = SH.ui.stS.nm;
  if (!manifest.chunks[chunkKey(sx, sz)]) import('./lazy-entry.js').catch(() => {});
  const start = early;
  start?.filesModule?.then(m => start === early && m?.streetTiles(manifest, sx, sz, {
    prefix: names[4], suffix: names[6], hd: start.hd, ahead, firstAtlas, n3, chunkKey, chunkTerrainOffsets, terrainTileKey,
  })).catch(() => {});
}
export const firstFile = u => { const p = early?.files.get(u); early?.files.delete(u); return p; };
// The browser workers and offline PC renderer take their initial data
// and derived chunk fields here. Both consumers use the very same worker.
export function chunkInit(manifest, root, overview, hanBridges, { bldgColors, treeClear, tables, structs, bldgEra }) {
  return { type: 'init', grid: manifest.grid, overview, hanBridges, roofPalette: ROOF_PALETTE,
    // Without road rules the base worker still consumes the original rows.
    bldgColors, treeClear: structs ? undefined : treeClear,
    packedTreeClear: structs ? packTreeClear(treeClear) : undefined,
    tables, haloRoads: haloRoadSegs(manifest.mapRoads), structs, bldgEra,
    sm: structs && roadRules(root) };
}

// Complete the caller's new message in place. Seoul additions belong to
// the patched buffer. A regional transfer copies its source before posting.
export function chunkTask(manifest, region, tx, tz, job, source=job.buffer) {
  job.type = 'build';
  job.roofParts = manifest.roofParts?.[job.key];
  job.caps = region?.roofCaps?.get(source);
  job.shops = region?.shopFronts?.get(source); // public/app-ext/region-shops.js
  job.walls = region?.north?.walls(tx,tz);
  if (job.walls && job.lod==='near') job.cart=region.north.cartRoads?.(tx,tz);
  // One field for the structures handed over with a chunk: a rail truss in the north, else the tunnels under this
  // chunk (public/structs/korea-tunnels.js). The two never share one.
  const bores = region?.boresOf?.(tx,tz), decks = region?.decksOf?.(tx,tz), walks = region?.walksOf?.(tx,tz,job.lod === 'near'); // public/structs/deck-survey, footways
  const overpass = region?.overpassOf?.(tx, tz);
  job.crossing = region?.north?.crossing?.(tx,tz) ?? (bores?.length || decks || walks || overpass ? {bores, decks, walks, overpass} : undefined);
  return job;
}

// 노량진 올림픽대로는 한 청크에 담긴 1.1 km 구간 끝이 동쪽 지형 타일까지 간다.
// 이 청크는 남서쪽 대각선 타일에 닿지 않으므로 같은 네 장으로 덮는다.
export function chunkTerrainOffsets(tx, tz, reach) {
  const x = tx & 1 ? 1 : -1, z = tz & 1 ? 1 : -1;
  const out=[[0, 0], [x, 0], [0, z], tx === -8 && tz === 11 ? [1, 0] : [x, z]];
  // The long Haengju paths run across both kilometre boundaries. Reuse
  // an unused corner on each side instead of loading another DEM tile.
  if(tx===-30 && tz===-7)out[2]=[0,-1];
  if(tx===-30 && tz===-8)out[3]=[-1,1];
  if(reach) {
    const dx=i=>Mf(reach[i]/1000)-(tx>>1), dz=i=>Mf(reach[i]/1000)-(tz>>1);
    for(let i=Mn(0,dx(0));i<=Mx(0,dx(2));i++)
      for(let j=Mn(0,dz(1));j<=Mx(0,dz(3));j++)
        if(!out.some(([a,b])=>a===i && b===j))out.push([i,j]);
  }
  return out;
}
let lTx = 1e9, lTz = 1e9, lTile = null;
export const KOREA_WORLD_BOUNDS = { x0: -256000, x1: 440000, z0: -624000, z1: 504000 };
export const getTerrainOverview = () => OV;
export const getSh = () => SH;
export const bounds = () => ({ x0: G.x0, z0: G.z0, x1: G.x0 + (G.nx - 1) * G.cell, z1: G.z0 + (G.nz - 1) * G.cell });
export { rnd };

export const getCachedT = (x, z) => {
  const tx = Mf(x / TERRAIN_TILE_SIZE), tz = Mf(z / TERRAIN_TILE_SIZE);
  if (tx === lTx && tz === lTz) return lTile;
  const t = tDataN.get(tKey(tx, tz));
  if (t) { lTx = tx; lTz = tz; lTile = t; }
  return t;
};
export function initTerrainOverview(grid, buf) {
  G = grid; OV = decodeTerrainOverview(buf);
  tDataC.clear(); tDataN.clear(); lTx = lTz = 1e9; lTile = null;
}

const inOv = (x, z) => OV && x >= OV.x0 && z >= OV.z0 && x <= OV.x0 + (OV.nx - 1) * OV.cell && z <= OV.z0 + (OV.nz - 1) * OV.cell;
export function sampleTri(H, nx, nz, x0, z0, cell, x, z, CV) {
  const fx = Mn(Mx((x - x0) / cell, 0), nx - 1.0001), fz = Mn(Mx((z - z0) / cell, 0), nz - 1.0001);
  const i = Mf(fx), j = Mf(fz), u = fx - i, v = fz - j, o = j * nx + i;
  return quadH(H[o], H[o + 1], H[o + nx], H[o + nx + 1], u, v, quadFlip(H, CV, o, nx));
}
// Use the same triangle under a foot or a planted object as in the
// rendered mesh, including metre surveys at the river and on the hills.
export function sampleTerrainTile(t,x,z) {
  return fineHeight(t,x,z) ?? sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}
function readH(x, z, out, idx) {
  const t = getCachedT(x, z), cf = _kr?.rockAt?.(x,z) ?? cgcFloorAt(x, z) ?? (z < -11000 ? _kr?.north?.deck?.(x,z) ?? null : null);
  const h = cf !== null ? cf : t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell
    ? sampleTerrainTile(t,x,z)
    : pavementLevel?.(x,z) ?? (inOv(x, z) || (OV && !_kr) ? sampleTri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z, OV.cover)
      : _kr ? _kr.macroHeightAt(x, z) : 0);
  if (out) { out[idx] = h; return; }
  return h;
}
// hOv: 지하차도 진입로처럼 땅을 판 자리의 높이 (public/structs/tunnels.js가 setHeightHook으로 건다)
let hOv;
export const heightAt = (x, z) => { const h = readH(x, z); return hOv ? hOv(x, z, h) : h; };
export const sampleTerrainPair = p => { readH(p[0], p[1], p, 0); readH(p[2], p[3], p, 1); };
// The worker uses raw DEM heights. Re-seat both species on the smoothed
// Bamseom bank and skip roots on the newly submerged edge. Compact once,
// before splitting crowns and trunks so the instance indices stay paired.
function blocksEntrance(x,z,mouths) {
  if(!mouths) return false;
  for(const m of mouths) {
    const dx=x-m.x,dz=z-m.z;
    if(Math.abs(dx)>6 || Math.abs(dz)>6) continue;
    const c=Math.cos(m.yaw),s=Math.sin(m.yaw),along=dx*s+dz*c;
    // Reserve the front approach, including space to turn on the sidewalk.
    if(Math.abs(dx*c-dz*s)<2.38 && along> -5.2 && along<3.65) return true;
  }
  return false;
}
export function settleBankTrees(built, hasTile=getCachedT, elevation=readH, cover=coverAt, mouths) {
  const b = built.treeBs;
  if (!b || (!mouths?.length && Mh(b[0]+3870, b[2]-3320) > b[3]+160)) return;
  for (const key of ['trees0Mats', 'trees1Mats']) {
    const a = built[key];
    if (!a) continue;
    let out = 0;
    for (let i = 0; i < a.length; i += 16) {
      const x = a[i+12], z = a[i+14];
      if (blocksEntrance(x,z,mouths)) continue;
      if (x >= -3960 && x <= -3780 && z >= 3190 && z <= 3450 && hasTile(x,z)) {
        const y = elevation(x,z);
        if (y < 5.8 || cover(x,z) === 3) continue;
        a[i+13] = y;
      }
      if (out !== i) a.copyWithin(out, i, i+16);
      out += 16;
    }
    if (out !== a.length) built[key] = a.subarray(0,out);
  }
}

export function coverAt(x, z) {
  if (_kr?.rockAt?.(x,z) != null) return 6;
  if (z < -11000 && _kr?.north?.deck?.(x,z) != null) return 0;
  const t = getCachedT(x, z);
  if (t) { const i = Mr((x - t.x0) / t.cell), j = Mr((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i]; }
  if (inOv(x, z)) { const i = Mr((x - OV.x0) / OV.cell), j = Mr((z - OV.z0) / OV.cell); return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i]; }
  return _kr ? _kr.macroCoverAt(x, z) : 0;
}

const _one = [null];
export const quadsOf = B => B.in ? B.q ||= Array.from({ length: B.pts.length / 8 }, (_, i) => ({ ...B, pts: B.pts.slice(i * 8, i * 8 + 8) })) : (_one[0] = B, _one);
export function pointInPoly(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
export const _sp = [0, 0, 0, 0, 0];
// 청크 경계 35 m 안 간선(c0~c2, manifest.mapRoads) 조각 [ax, az, bx, bz, 반폭+1.5], 청크 파일은 구간 중점 기준이라
// 이웃 청크 도로를 워커가 못 봐서 경계 근처 수목이 차도에 서던 문제(scripts/audit-trees-on-roads.mjs)를 막는다.
export function haloRoadSegs(mapRoads) {
  const out = [], nr = v => { const r = ((v % 500) + 500) % 500; return r < 35 || r > 465; };
  for (const r of mapRoads || []) if (r[0] <= 2) for (let i = 2; i + 3 < r.length; i += 2) {
    const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3];
    if (nr(ax) || nr(az) || nr(bx) || nr(bz) || Mf(ax / 500) != Mf(bx / 500) || Mf(az / 500) != Mf(bz / 500)) out.push(ax, az, bx, bz, r[1] / 2 + 1.5);
  }
  return new Float32Array(out);
}

export function segProj(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Mx(0, Mn(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0, cx = ax + t * dx, cz = az + t * dz;
  _sp[0] = t; _sp[1] = cx; _sp[2] = cz; _sp[3] = (x - cx) ** 2 + (z - cz) ** 2; _sp[4] = L;
  return _sp;
}

export function setOvMask(tx, tz, masked) {
  const ov = _ovRef; if (!ov) return;
  const { nx, nz, x0, z0, cell, iA, sv, idx } = ov;
  const k = tKey(tx, tz); if (masked === sv.has(k)) return;
  const i0 = Mx(0, Mr((tx * TERRAIN_TILE_SIZE - x0) / cell)), i1 = Mn(nx - 1, Mr(((tx + 1) * TERRAIN_TILE_SIZE - x0) / cell));
  const j0 = Mx(0, Mr((tz * TERRAIN_TILE_SIZE - z0) / cell)), j1 = Mn(nz - 1, Mr(((tz + 1) * TERRAIN_TILE_SIZE - z0) / cell));
  // Regional tiles share this path. A negative end in TypedArray.fill()
  // counts back from the end and would erase most of the Seoul overview.
  if (!(i0 < i1 && j0 < j1)) return;
  // One backing store per tile. Copy rows through temporary views so the
  // first reveal need not loop over every index in JS. Preserve bank flips
  // and short upload ranges, reusing one evicted tile at most.
  const n = (i1 - i0) * 6, length = (j1 - j0) * n;
  const saved = masked ? (ov.spare?.length === length ? ov.spare : new Uint32Array(length)) : sv.get(k);
  if (masked) { sv.set(k, saved); ov.spare = null; }
  else { sv.delete(k); ov.spare = saved; }
  for (let j = j0; j < j1; j++) {
    const r = (j * (nx - 1) + i0) * 6, offset = (j - j0) * n;
    if (masked) {
      saved.set(idx.subarray(r, r + n), offset);
      idx.fill(0, r, r + n);
    } else for (let i = 0; i < n; i++) idx[r + i] = saved[offset + i];
    iA.addUpdateRange(r, n);
  }
  iA.needsUpdate = true;
}

// 숲(cv 1)의 바위 빛: 가파른 비탈(slp)은 화강암 바위로, 높이는 1,300 m 위부터 조금씩(한라산, 지리산 꼭대기 바위와 풀밭).
//   전에는 450 m부터 750 m에서 다 바위(밝은 회색)라 한국 산 대부분이 숲인데도 1년 내내 눈 덮인 듯 하얬다(WorldCover가 숲이라 한 곳). 겨울 눈은 지형 셰이더 uSnowL
export function tCol(col, k, cv, slp, y, x, z, gi, gj, jA, jB, gc, r0 = .55, r1 = 2.2, r2 = 1300, r3 = 500, rc = .58) {
  const c = COVER_COL[cv] || COVER_COL[0], rk = cv == 1 ? Mx(0, Mn(1, (slp - r0) * r1 + (y - r2) / r3)) : 0, jit = cv == 3 ? 1 : jA + rnd(gi, gj) * jB;
  gc[0] = c[0]; gc[1] = c[1]; gc[2] = c[2]; groundMottle(cv, x, z, gc);
  for (let m = 0; m < 3; m++) col[k + m] = (gc[m] * (1 - rk) + rc * rk) * jit;
}
// Where bare rock starts on Seoul's wooded slopes. Summer Sentinel-2 scenes (2024, 2025) show trees on 84 % or more of
// the forest cells below 240 m at every steepness, 97 % at 35 degrees. Grey blotches there looked like spots of light.
// Rock still shows by steepness from 430 m, on the granite tops of Bukhansan and Gwanaksan, and all over Inwangsan,
// where 13 to 29 % of the steep cells above 240 m are bare. terrain.1.glsl (woodLow) has the same rule.
export const seoulRock = (y, x, z) => .55 + 1.5 * (1 - Mx(0, Mn(1, (y - 240) / 190))) * Mx(0, Mn(1, (Mh(x + 1800, z + 2050) - 800) / 300));
// flip(i, j): 물가 칸은 quadFlip 규칙대로 (i,j)-(i+1,j+1) 대각선으로 자름 (sampleTri와 같은 삼각형)
export function fillGridIdx(idx, w, h, flip) {
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 6) {
    const a = j * (w + 1) + i, c = a + w + 1, diagonal = flip && flip(i, j);
    idx[p] = a; idx[p + 1] = c;
    idx[p + 2] = diagonal ? c + 1 : a + 1; idx[p + 3] = diagonal ? a : a + 1;
    idx[p + 4] = diagonal ? c + 1 : c; idx[p + 5] = diagonal ? a + 1 : c + 1;
  }
}
const whOf = (CV, H, q) => CV[q] == 3 && H[q] < 5.8 ? Mn(H[q], 3.2) : H[q];

const mkTerrMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: .02, envMapIntensity: .22 });
const mkBs = a => new THREE.Sphere(new THREE.Vector3(a[0], a[1], a[2]), a[3]);
// The same numbers as computeVertexNormals of three, on the plain arrays: about a third of the time for the wide overview grids.
export function gridNormals(pos, idx) {
  const out = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const bx = pos[b], by = pos[b + 1], bz = pos[b + 2], ux = pos[c] - bx, uy = pos[c + 1] - by, uz = pos[c + 2] - bz, vx = pos[a] - bx, vy = pos[a + 1] - by, vz = pos[a + 2] - bz;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    out[a] += x; out[a + 1] += y; out[a + 2] += z;
    out[b] += x; out[b + 1] += y; out[b + 2] += z;
    out[c] += x; out[c + 1] += y; out[c + 2] += z;
  }
  for (let i = 0; i < out.length; i += 3) {
    const x = out[i], y = out[i + 1], z = out[i + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    out[i] = x * k; out[i + 1] = y * k; out[i + 2] = z * k;
  }
  return out;
}
export function buildOvMesh(scene, ov, o = {}) {
  const mat = mkTerrMat();
  if (o.em) mat.emissive.setHex(o.em);
  (o.hook || installTerrainDetail)(mat);
  const { nx, nz, x0, z0, cell, heights: H, cover: CV } = ov, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), gc = [0, 0, 0];
  const yOf = o.relief ? q => H[q] : o.kr ? q => (CV[q] === 3 ? -1.2 : H[q]) : q => whOf(CV, H, q), sY = o.kr ? q => H[q] : yOf, dY = o.relief ? 0 : o.kr ? 3.2 : 1.5;
  const [r0, r1, rc] = o.kr ? [.35, 2.4, .56] : [];
  let bottom = Infinity, top = -Infinity;
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k += 3) {
    const q = j * nx + i, y = yOf(q), x = x0 + i * cell, z = z0 + j * cell;
    pos[k] = x; pos[k + 1] = y - dY; pos[k + 2] = z;
    bottom = Mn(bottom, pos[k + 1]); top = Mx(top, pos[k + 1]);
    const sx = sY(j * nx + Mn(i + 1, nx - 1)) - sY(j * nx + Mx(i - 1, 0)), sz = sY(Mn(j + 1, nz - 1) * nx + i) - sY(Mx(j - 1, 0) * nx + i);
    tCol(col, k, CV[q], Mh(sx, sz) / (2 * cell), y, x, z, i, j, .94, .12, gc, r0 ?? seoulRock(y, x, z), r1, 1300, 500, rc);
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); fillGridIdx(idx, nx - 1, nz - 1, o.kr ? null : (i, j) => quadFlip(H, CV, j * nx + i, nx));
  if (o.mask) o.mask(idx);
  const iA = new THREE.BufferAttribute(idx, 1), geo = makeGeo({ pos, col });
  geo.setIndex(iA); geo.setAttribute('normal', new THREE.BufferAttribute(gridNormals(pos, idx), 3));
  const mesh = Object.assign(new THREE.Mesh(geo, mat), { name: o.name || SH.ui.stS.nm[0], renderOrder: 2, ...(o.kr && { frustumCulled: false }) });
  // One row-major draw for the overview. Bound the *whole* field in height, then keep of each row only the cells between
  // the camera planes. The height array, tile masks, index order and upload ranges stay intact.
  // With WEBGL_multi_draw the rows go out as one draw of short ranges, otherwise as one range from the first row to the last.
  const stride = (nx - 1) * 6, east = pos[(nx - 1) * 3], many = o.multi && {
    isBatchedMesh: true, _colorsTexture: null, _multiDrawStarts: new Int32Array(nz), _multiDrawCounts: new Int32Array(nz), _multiDrawCount: 0,
    _matricesTexture: new THREE.DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 4, 1, 1023, 1015),
    _indirectTexture: new THREE.DataTexture(new Uint32Array(nz), nz, 1, 1029, 1014),
  };
  if (many) {
    Object.assign(mesh, many);
    many._matricesTexture.needsUpdate = many._indirectTexture.needsUpdate = true;
    // The national grid is already in world space. Keep its original
    // shader math: an extra identity transform can change rasterisation.
    if (o.kr) {
      const compile = mat.onBeforeCompile;
      hookM(mat, mat.customProgramCacheKey() + '-world-rows', (s, r) => {
        compile.call(mat, s, r);
        s.vertexShader = worldVertices(s.vertexShader);
      });
    }
  }
  mesh.onBeforeRender = (r, s, camera) => {
    const ps = planes(camera, mesh.matrixWorld);
    let first = nz, last = 0, n = 0;
    for (let j = 0; j < nz - 1; j++) {
      let lo = x0, hi = east;
      const z = z0 + j * cell;
      for (const { normal: { x, y, z: k }, constant: c } of ps) {
        // Guard one row at either edge against projection error on the horizon.
        const d = c + y * (y > 0 ? top : bottom) + k * (k > 0 ? z + 2 * cell : z - cell);
        if (Ma(x) < 1e-5) { if (d < -cell * 1e-3) hi = -Infinity; } else if (x > 0) lo = Mx(lo, -d / x); else hi = Mn(hi, -d / x);
      }
      if (hi < lo) continue;
      const a = Mx(0, Mf((lo - x0) / cell) - 1), b = Mn(nx - 1, Mc((hi - x0) / cell) + 1);
      first = Mn(first, j); last = j + 1;
      if (many) { mesh._multiDrawStarts[n] = (j * stride + a * 6) * 4; mesh._multiDrawCounts[n++] = (b - a) * 6; }
    }
    mesh._multiDrawCount = n;
    if (!many) geo.setDrawRange(Mn(first, last) * stride, Mx(0, last - first) * stride);
  };
  scene.add(mesh);
  return { mesh, mat, idx, sv: new Map(), iA, nx, nz, x0, z0, cell };
}
// 가린 구간만 원래 인덱스를 보관했다가 되돌린다 (전체 인덱스 사본을 두지 않음, 서울과 전국 판 합쳐 힙 약 5.6 MB 절약)
export function ovSeg(o, p, n, hide) {
  const { idx, sv } = o;
  if (hide) { sv.set(p, idx.slice(p, p + n)); idx.fill(0, p, p + n); } else if (sv.has(p)) { idx.set(sv.get(p), p); sv.delete(p); } else return;
  o.iA.addUpdateRange(p, n); // 바뀐 구간만 GPU로 (전에는 3 MB 인덱스 전체를 타일 하나 바뀔 때마다 다시 올렸다)
}

export function buildTerrainOverview(scene, multi) {
  if (!OV) return null;
  const r = buildOvMesh(scene, OV, { multi });
  _ovRef = r;
  return { mesh: r.mesh, mat: r.mat };
}

export function makeLakeGeo(pk) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pk.pos, 3));
  g.setIndex(new THREE.BufferAttribute(pk.idx, 1));
  if (pk.bed) g.setAttribute('uv', new THREE.BufferAttribute(pk.bed, 2));
  if (pk.bs) g.boundingSphere = mkBs(pk.bs); else g.computeBoundingSphere();
  return g;
}

const mkLakeMat = () => new THREE.ShaderMaterial({
  uniforms: {
    uLakeFrame: { value:null }, uLakeClip: { value:new THREE.Matrix4() }, uLakeValid: { value:0 },
    uTime: _px.uTime, uNight: _px.uNight, uSkyTint: _px.uSkyTint, uHC: { value: HAN_PAL }, uWave: SWAY_U.uWave, uIce: SWAY_U.uIce, // 바람 따라 물결 (tree-wind.js waveK), 겨울 호수 얼음(weather.lakeIce)
    uSunDir: { value: new THREE.Vector3(.3, .85, .4).normalize() },
    uSunCol: { value: new THREE.Color(0xfff5e4) },
    uFogCol: { value: new THREE.Color(0xc8ddf0) },
    uFogNear: { value: 2200 }, uFogFar: { value: 11500 },
  },
  vertexShader: SH?.lake?.[0] || 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: SH?.lake?.[1] ? waveLake(SH.lake[1]) : 'void main(){gl_FragColor=vec4(.06,.22,.32,.95);}',
  transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
});

// Tiles where a corner of a river looks like a pond of its own: short, compact and nearly level. Drawn as a pond it lay flat, up to
// 2.2 m below the sloping water of the next tile. Listed from the whole river: water on the edge of these tiles runs on for over 4 km.
const RIVER_CORNERS = new Set('-10,8 -9,3 -9,6 -9,9 -8,2 -8,4 -8,14 -8,16 -6,-10 4,-1 4,1 5,2 7,-9 8,1 10,8 12,13 13,-2 16,-4 16,-3'.split(' '));
function extractSeoulLakes(H, CV, n, halo, stp, cell, bX, bZ, edgeY, lyg) {
  let any = 0;
  for (let q = 0; q < CV.length; q++) if (CV[q] === 3 && H[q] >= 5.8) { any = 1; break; }
  if (!any) return null;
  const vis = new Uint8Array(n * n);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let hasLake = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q0 = j * n + i; if (vis[q0] || CV[q0] !== 3) continue;
    const st = [q0], cells = [], ch = [], shore = [], shoreQ = [], eKeys = []; vis[q0] = 1;
    let low = 0, minI = n, maxI = 0, minJ = n, maxJ = 0, interior = 0;
    while (st.length) {
      const c = st.pop(), ci = c % n, cj = (c / n) | 0, h = H[c];
      cells.push(c); ch.push(h); if (h < 5.8) low = 1;
      if (ci < minI) minI = ci; if (ci > maxI) maxI = ci; if (cj < minJ) minJ = cj; if (cj > maxJ) maxJ = cj;
      if (ci === halo) eKeys.push(`x:${bX}:${Mf((bZ + (cj - halo) * cell) / 100)}`);
      else if (ci === stp + halo) eKeys.push(`x:${bX + TERRAIN_TILE_SIZE}:${Mf((bZ + (cj - halo) * cell) / 100)}`);
      if (cj === halo) eKeys.push(`z:${bZ}:${Mf((bX + (ci - halo) * cell) / 100)}`);
      else if (cj === stp + halo) eKeys.push(`z:${bZ + TERRAIN_TILE_SIZE}:${Mf((bX + (ci - halo) * cell) / 100)}`);
      let wn = 0;
      for (const [di, dj] of dirs) {
        const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= n || nj >= n) continue;
        const nq = nj * n + ni;
        if (CV[nq] === 3) { wn++; if (!vis[nq]) { vis[nq] = 1; st.push(nq); } } else { shore.push(H[nq]); shoreQ.push(nq); }
      }
      if (wn === 4) interior++;
    }
    if (low || cells.length < 24) continue;
    if ((minI <= halo || minJ <= halo || maxI >= stp + halo || maxJ >= stp + halo) && RIVER_CORNERS.has(terrainTileKey(bX / TERRAIN_TILE_SIZE, bZ / TERRAIN_TILE_SIZE))) continue;
    const span = Mx(maxI - minI, maxJ - minJ) * cell;
    const fill = cells.length / Mx(1, (maxI - minI + 1) * (maxJ - minJ + 1));
    ch.sort((a, b) => a - b); shore.sort((a, b) => a - b);
    const P = (a, f) => a[Mn(a.length - 1, Mf(a.length * f))];
    if (span > 700 || P(ch, .8) - P(ch, .2) > 3.8 || fill < .22 || interior < cells.length * .3) continue;
    let ly;
    if (edgeY) for (const ek of eKeys) if (edgeY.has(ek)) { ly = edgeY.get(ek); break; }
    if (ly === undefined) {
      ly = Mr((shore.length ? Mx(P(ch, .25), Mn(P(shore, .15) - .2, P(ch, .7) + .35)) : P(ch, .5)) * 10) * .1;
      if (edgeY) { for (const ek of eKeys) edgeY.set(ek, ly); lruCap(edgeY, 256); }
    }
    for (const c of cells) { H[c] = Mn(H[c], ly - .95); lyg[c] = ly; }
    for (const sq of shoreQ) {
      if (H[sq] < ly + .25) H[sq] = ly + .25;
      else if (H[sq] > ly + 2) H[sq] = ly + 2 + (H[sq] - ly - 2) * .35;
    }
    hasLake = 1;
  }
  if (!hasLake) return null;
  const lPos = [], lIdx = [], bed = [];
  let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
  const emitTri = (qa, qb, qc, xa, za, xb, zb, xc, zc) => {
    const la = lyg[qa], lb = lyg[qb], lc = lyg[qc];
    const ly = Mx(la, lb, lc); if (ly < -1e8) return;
    if ((la < -1e8 && H[qa] < ly - .15) || (lb < -1e8 && H[qb] < ly - .15) || (lc < -1e8 && H[qc] < ly - .15)) return;
    const o = lPos.length / 3;
    lPos.push(xa, ly, za, xb, ly, zb, xc, ly, zc);
    lIdx.push(o, o + 1, o + 2);
    // Estimated depth above the shaped bed. Signed heights interpolate
    // to zero at the terrain intersection. No change to collision data.
    bed.push(ly-H[qa],1,ly-H[qb],1,ly-H[qc],1);
    bx0 = Mn(bx0, xa, xb, xc); bx1 = Mx(bx1, xa, xb, xc);
    by0 = Mn(by0, ly); by1 = Mx(by1, ly);
    bz0 = Mn(bz0, za, zb, zc); bz1 = Mx(bz1, za, zb, zc);
  };
  for (let j = 0; j < stp; j++) for (let i = 0; i < stp; i++) {
    const li = i + halo, lj = j + halo, q00 = lj * n + li, q10 = q00 + 1, q01 = q00 + n, q11 = q01 + 1;
    if (lyg[q00] < -1e8 && lyg[q10] < -1e8 && lyg[q01] < -1e8 && lyg[q11] < -1e8) continue;
    const x = bX + i * cell, z = bZ + j * cell, x2 = x + cell, z2 = z + cell;
    emitTri(q00, q01, q10, x, z, x, z2, x2, z);
    emitTri(q10, q01, q11, x2, z, x, z2, x2, z2);
  }
  if (!lPos.length) return null;
  const cx = (bx0 + bx1) * .5, cy = (by0 + by1) * .5, cz = (bz0 + bz1) * .5; let r2 = 0;
  for (let k = 0; k < lPos.length; k += 3) r2 = Mx(r2, (lPos[k] - cx) ** 2 + (lPos[k + 1] - cy) ** 2 + (lPos[k + 2] - cz) ** 2);
  return { pos: new Float32Array(lPos), bed:new Float32Array(bed), idx: new Uint32Array(lIdx), bs: [cx, cy, cz, r2 ** .5] };
}

// [STREAM-BANKS] 소하천은 기존 호수 메시와 합치고 물 아래 바닥은 젖은 둑 색으로 그린다.
const STREAM_DY = .25;
let _hanS = null;
function hanSegs() {
  if (_hanS?.spine === HAN_RIVER_SPINE) return _hanS.a;
  const O = SEOUL_ORIGIN, p = HAN_RIVER_SPINE.map(([la, lo, w]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, w * .5 + 150]), a = [];
  for (let i = 0; i + 1 < p.length; i++) a.push([p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], Mx(p[i][2], p[i + 1][2])]);
  if (p.length) a.push([-16800, -4680, -17150, -5080, 350]); // the arm of the river west of Baengma island, below the gates of Singok weir
  _hanS = { spine: HAN_RIVER_SPINE, a }; return a;
}
// [HAN-DUNCHI] 한강 띠 안의 물 칸(cover 3)인데 5.8 m 이상인 곳은 강물(3.2 m)이 아니라 둔치 공원과 제방 비탈이다(OSM 하천 구역이 둔치까지 덮음).
// 물로 칠하면 강 위로 비탈진 물 덩어리처럼 보이므로 잔디로, 강물에 닿는 첫 칸은 호안 돌로 바꾼다(약 3.6 km², 추정). 렌더와 coverAt 이 같은 디코드를 쓴다.
export function dryHanBank(d) {
  const { n, cell, heights: H, cover: CV, x0, z0 } = d, ext = (n - 1) * cell; if (!HAN_RIVER_SPINE.length) return d;
  const near = hanSegs().filter(([ax, az, bx, bz, r]) => Mx(ax, bx) + r >= x0 && Mn(ax, bx) - r <= x0 + ext && Mx(az, bz) + r >= z0 && Mn(az, bz) - r <= z0 + ext);
  if (!near.length) return d;
  const Z = new Uint8Array(n * n), W = new Uint8Array(n * n), wf = d.wf = new Float32Array(n * n);
  let beside = near;
  for (let q = 0; q < n * n; q++) {
    const x = x0 + (q % n) * cell, z = z0 + Mf(q / n) * cell;
    // Only e up to 150 counts: a reach of the river that this row cannot come so close to is left out (a metre to spare).
    if (q % n === 0) beside = near.filter(([, az, , bz, r]) => z >= Mn(az, bz) - r - 1 && z <= Mx(az, bz) + r + 1);
    let e = 1e9; for (let i = 0; i < beside.length; i++) { const s = beside[i]; e = Mn(e, Math.sqrt(segProj(x, z, s[0], s[1], s[2], s[3])[3]) - s[4] + 150); } // 강물 띠 가장자리에서 거리(m)
    if (e > 150) continue; Z[q] = 1;
    // The east tip of Bamseom has a short strip labelled as man-made
    // cover under the bridge. It otherwise bypasses the natural bank
    // interpolation and rises by 12 m in one cell. The island is unbuilt.
    if ((CV[q] === 1 || CV[q] === 11) && x >= -3890 && x <= -3820 && z >= 3220 && z <= 3420) CV[q] = 2;
    // Around Bamseom the ribbon covers both channels. Keep the high banks
    // between them and below Gangbyeonbuk-ro above the shared water plane.
    // The enclosed pond in Guam Park lies within the bank filter but
    // drains separately. Retain its own water level at both tile edges.
    if (CV[q] != 3 || x>=-11100 && x<=-10990 && z>=-140 && z<=-50) continue;
    const bam = x > -5700 && x < -2300 && z > 1900 && z < 5100;
    // Seogang Bridge raises even the river cells in the DEM. Retain a
    // channel through the surveyed water class only. Approximate centre.
    if (bam && H[q] >= 5.8 && segProj(x,z,-4640,2680,-4100,2865)[3] < 105*105) H[q] = 3.2;
    if ((e >= 0 || bam) && H[q] >= 5.8) CV[q] = 2;
    W[q] = H[q] < 5.8;
  }
  // 물가가 10 m 칸 계단이 되지 않게: 반경 40 m 물 비율 f로 물과 땅을 다시 나누고, 높이를 f=.5 선에서 수면(3.55 m)을 지나게 둬서 물 경계가 칸 사이를 매끄럽게 지난다
  // Edge vertices and the samples one step either side used for normals
  // see exactly the same wet cells on both tiles. Keep the full radius
  // parallel to the edge, only clip across it to the common halo.
  const last = n-1, h = d.halo;
  const reach = i => Mn(4, last-i, i<=h+1 ? 2*h-i : 4);
  // Wet cells from the start of a row on: the disc of 49 cells round each of 11,000 becomes nine subtractions.
  const wet = new Uint16Array((n + 1) * n), WIDE = [0, 2, 3, 3, 4, 3, 3, 2, 0]; // half the disc's width, 4 rows down to 4 rows up
  for (let j = 0, k = 0, q = 0; j < n; j++, k++) for (let i = 0; i < n; i++, k++, q++) wet[k + 1] = wet[k] + W[q];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i; if (!Z[q]) continue; let s = 0, c = 0;
    const left = -reach(last-i), right = reach(i), bottom = reach(j);
    for (let b = -reach(last-j); b <= bottom; b++) { const k = (j + b) * (n + 1) + i, w = WIDE[b + 4], l = Mx(left, -w), m = Mn(right, w); if (m >= l) { s += wet[k + m + 1] - wet[k + l]; c += m - l + 1; } }
    const f = s / c, k = CV[q], nat = k == 2 || k == 6 || k == 8;
    if (!f) { if (k == 6) CV[q] = 2; continue; } wf[q] = f;
    if (f >= .5) { if (W[q] || nat) CV[q] = 3, H[q] = Mn(H[q], 3.55 - (f - .5) * 8); }
    else if (W[q]) CV[q] = 2, H[q] = 3.55 + (.5 - f) * 16;
    else if (nat) H[q] = Mn(H[q], 3.55 + (.5 - f) * 16), k == 6 && (CV[q] = 2);
  }
  return d;
}
function streamWaterMask(CV, lyg, n, halo, stp, cell, bX, bZ, H) {
  if (!HAN_RIVER_SPINE.length) return null; // 한강 스파인 전에는 한강 물가와 구분할 수 없으므로 기존 지형 물색만
  let any = 0;
  for (let j = halo; j <= stp + halo && !any; j++) for (let i = halo; i <= stp + halo; i++) { const q = j * n + i; if (CV[q] == 3 && lyg[q] < -1e8) { any = 1; break; } }
  if (!any) return null;
  const x0 = bX - halo * cell, z0 = bZ - halo * cell, ext = (n - 1) * cell, near = hanSegs().filter(([ax, az, bx, bz, r]) => Mx(ax, bx) + r >= x0 && Mn(ax, bx) - r <= x0 + ext && Mx(az, bz) + r >= z0 && Mn(az, bz) - r <= z0 + ext);
  const m = new Uint8Array(n * n); let cnt = 0;
  for (let q = 0; q < n * n; q++) {
    if (CV[q] != 3 || lyg[q] > -1e8) continue;
    const x = x0 + (q % n) * cell, z = z0 + Mf(q / n) * cell;
    let han = inCgcBand(x, z, 12) ? 1 : 0;
    if (!han) for (const [ax, az, bx, bz, r] of near) if (segProj(x, z, ax, az, bx, bz)[3] < r * r) { han = 1; break; }
    // The Banpo side channel belongs to the same Han mesh. A local
    // stream here would draw a second, uneven surface through the river.
    if (!han && inSeorae(x, z)) han = 1;
    m[q] = han ? H[q] < 15 ? 2 : 0 : 1; cnt++; // 2: 한강 물 칸, 강바닥 고도 잡음(5.8 m 넘는 칸)이 수면 위로 회색 섬처럼 튀지 않게 수면 아래로 누른다
  }
  return cnt ? m : null;
}
const streamBankCv = (CV, q, n) => { for (const o of [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1]) { const c = CV[q + o]; if (c !== undefined && c != 3) return c; } return 0; };
// Draw the same diagonals as the ground. One height per grid point keeps the
// shoreline continuous across faces and the shared halo keeps tile edges equal.
function buildStreamWater(H, CV, sw, bed, n, halo, stp, cell, bX, bZ) {
  const pos = [], idx = [], vm = new Uint16Array(n * n);
  const kernel = [1, 5, 8, 5, 1];
  const vertex = q => {
    if (vm[q]) return vm[q] - 1;
    const wet = sw[q] === 1, x = q % n, z = Mf(q / n);
    // Smooth the 10 m mask over the shared two-cell halo. Keep the sign
    // even on one-cell channels. Never cover a path on a low bank.
    let weight = 0, sum = 0, dx = 0, dz = 0, bank = Infinity;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const p = q + j * n + i;
      if (sw[p] === 1) {
        const w = kernel[i + 2] * kernel[j + 2];
        sum += whOf(CV, H, p) * w;
        weight += w; dx += i * w; dz += j * w;
      } else if (i * i + j * j <= 2) bank = Mn(bank, H[p]);
    }
    // Use both coverage and its first moment. A thin centreline and a bank
    // can have the same coverage, but only the bank is strongly one-sided.
    const shift = Mh(dx, dz), y = whOf(CV, H, q);
    // Estimated signed depths in metres, fitted to narrow skew channels.
    const depth = wet ? (weight - .5 * shift) / 180 - .78 : (weight - .75 * shift) / 114 - .53;
    const mean = sum / weight + STREAM_DY;
    // A low outlier on a steep hillside must not cut a deep pit under
    // the walking surface. Limit the estimated drop to one metre.
    const level = wet ? Mx(y - 1, Mn(mean, bank - .15, y + STREAM_DY)) : Mn(mean + .7, y + Mn(-.15, depth));
    // The DEM can include the bridge or embankment. Lower only the visual
    // bed under water, never the shared DEM used by roads and collision.
    if (wet) bed[q] = level - Mx(.15, Mn(.75, depth));
    vm[q] = pos.length / 3 + 1;
    pos.push(bX + (x - halo) * cell, level, bZ + (z - halo) * cell);
    return vm[q] - 1;
  };
  const ground = q => sw[q] === 1 ? bed[q] : sw[q] === 2 ? Mn(H[q], 3.2) : whOf(CV, H, q);
  // Work in the ground's diagonal order (a,d). If it cuts across a
  // corner, split that edge at its midpoint. Interpolate depth along
  // the bank instead. Keep the original faces on steep outliers, where
  // following the bank would introduce a spike in the water surface.
  const quad = (a, b, c, d) => {
    const A = sw[a] === 1, B = sw[b] === 1, C = sw[c] === 1, D = sw[d] === 1;
    if (B === C && (A !== D || (B && !A))) {
      const u = vertex(b), v = vertex(c);
      const left = A || B ? vertex(a) : -1, right = D || B ? vertex(d) : -1;
      const delta = (ground(a) + ground(d) - ground(b) - ground(c)) * .5;
      if (Math.abs(delta) <= 1) {
        const m = pos.length / 3;
        for (let i = 0; i < 3; i++) pos.push((pos[3 * u + i] + pos[3 * v + i]) * .5 + (i === 1 ? delta : 0));
        if (left >= 0) idx.push(left, v, m, left, m, u);
        if (right >= 0) idx.push(u, m, right, m, v, right);
        return;
      }
    }
    if (A || C || D) idx.push(vertex(a), vertex(c), vertex(d));
    if (A || B || D) idx.push(vertex(a), vertex(d), vertex(b));
  };
  for (let j = 0; j < stp; j++) for (let i = 0; i < stp; i++) {
    const a = (j + halo) * n + i + halo, b = a + 1, c = a + n, d = c + 1;
    if (!((sw[a] | sw[b] | sw[c] | sw[d]) & 1)) continue;
    if (quadFlip(H, CV, a, n)) quad(a, b, c, d);
    else quad(b, d, a, c);
  }
  return idx.length ? { pos, idx } : null;
}
function mergeWaterPk(a, b) {
  if (!b) return a;
  const pos = a ? [...a.pos, ...b.pos] : b.pos, o = a ? a.pos.length / 3 : 0, idx = a ? [...a.idx, ...b.idx.map(v => v + o)] : b.idx;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let k = 0; k < pos.length; k += 3) { x0 = Mn(x0, pos[k]); x1 = Mx(x1, pos[k]); y0 = Mn(y0, pos[k + 1]); y1 = Mx(y1, pos[k + 1]); z0 = Mn(z0, pos[k + 2]); z1 = Mx(z1, pos[k + 2]); }
  const cx = (x0 + x1) * .5, cy = (y0 + y1) * .5, cz = (z0 + z1) * .5; let r2 = 0;
  for (let k = 0; k < pos.length; k += 3) r2 = Mx(r2, (pos[k] - cx) ** 2 + (pos[k + 1] - cy) ** 2 + (pos[k + 2] - cz) ** 2);
  const bed = a?.bed && new Float32Array(pos.length / 3 * 2);
  if (bed) bed.set(a.bed);
  return { bed, pos: new Float32Array(pos), idx: new Uint32Array(idx), bs: [cx, cy, cz, r2 ** .5] };
}

// Tiles whose river bank is drawn lower than the stored ground. The road worker lays the riverside paths on them.
const lowBanks = new WeakMap();
// `own` names the Seoul tiles. The banks of other tiles are drawn as stored.
export function lowTiles(bufs, own) {
  const out = [];
  for (const buf of bufs) {
    if (!buf) continue;
    let t = lowBanks.get(buf);
    if (t === undefined) {
      // The bank sampler needs a private copy. Registering its temporary
      // decode as the live grid would break reuse on a quick return.
      // The streamer has usually decoded the same file already: copy that instead of a second 5 to 14 ms.
      const source = tileSources.get(buf), near = source?.spine === HAN_RIVER_SPINE ? source.made.deref() : null;
      const { tx, tz, x0, z0, n, cell, heights: H, cover: CV, wf } = near || decodeTerrainTile(buf, 1, dryHanBank);
      const heights = near ? H.slice() : H, cover = near ? CV.slice() : CV;
      lowBanks.set(buf, t = wf?.some(f => f > 0) && (!own || own.has(terrainTileKey(tx, tz))) ? { tx, tz, x0, z0, n, cell, heights, cover } : null);
    }
    if (t) out.push(t);
  }
  return out;
}
// The raw and decoded LRUs evict independently. Tag the matching pair without
// keeping either alive, and invalidate the match when the river data changes.
const tileSources = new WeakMap();
export function decodeSurfaceTile(buf) {
  const tile = decodeTerrainTile(buf, 1, dryHanBank), source = { spine: HAN_RIVER_SPINE, made: new WeakRef(tile) };
  tileSources.set(buf, source);
  tileSources.set(tile, source);
  return tile;
}
// Neighbours can finish in either order. Remember the rendered posts
// (decimetres) only while the decoded tile is cached. Never request or
// retain another DEM to complete a boundary. The second mesh owns it.
const terrainRims = new WeakMap();
function sharedRims(tile, pos, grids) {
  const { tx, tz } = tile, rim = new Int16Array(404);
  let joins, owned = 0;
  for (let side = 0; side < 4; side++) {
    const vertical = side >= 2, sign = side & 1 ? 1 : -1;
    const other = grids.get(terrainTileKey(tx + (vertical ? sign : 0), tz + (vertical ? 0 : sign)));
    const match = tileSources.get(other)?.spine === HAN_RIVER_SPINE && terrainRims.get(other);
    const prev = match?.rim;
    const a = side * 101, b = (side ^ 1) * 101;
    let diff = !!(tile.fine || other?.fine);
    const first = sign < 0 ? 0 : vertical ? 100 : 10100;
    for (let i = 0; i <= 100; i++) {
      rim[a+i] = Mr(pos[(first + i*(vertical ? 101 : 1))*3+1]*10);
      if (prev && rim[a+i] !== prev[b+i]) diff = true;
    }
    // A rebuild must not draw a second copy over a neighbour's face.
    if (prev && diff && !(match.owned & (1 << (side ^ 1)))) {
      owned |= 1 << side;
      // Always compare west to east or south to north, including
      // when revisiting a previously evicted tile in the other order.
      const x = tx + (side === 3 ? 1 : 0), z = tz + (side === 1 ? 1 : 0);
      const here = { grid: rim.subarray(a, a+101), fine: tile.fine };
      const there = { grid: prev.subarray(b, b+101), fine: other.fine };
      (joins ||= []).push(side === 0 || side === 3
        ? { x, z, vertical, from: here, to: there }
        : { x, z, vertical, from: there, to: here });
    }
  }
  terrainRims.set(tile, { rim, owned });
  return joins;
}
export async function buildTerrainTileMesh(buf, imm, isSeoul = false, edgeY = null, cached, compact = false, grids, render = false) {
  // Regional meshes read the unmodified DEM. A Han bank correction sets wf
  // and can change both cover and height, so never borrow that surface here.
  const source = tileSources.get(buf);
  const reuse = source && source.spine === HAN_RIVER_SPINE && source === tileSources.get(cached) && (isSeoul || !cached.wf && !cached.fine);
  const { tx, tz, cell, n, halo, fine, heights, cover: CV, wf } = reuse ? cached : isSeoul ? decodeTerrainTile(buf, 1, dryHanBank) : decodeTerrainTile(buf, 1);
  // Lake beds and shores are adjusted for rendering only. Keep collision heights intact.
  const H = reuse && isSeoul ? heights.slice() : heights;
  const stp = Mr(TERRAIN_TILE_SIZE / cell), bX = tx * TERRAIN_TILE_SIZE, bZ = tz * TERRAIN_TILE_SIZE, v3 = (stp + 1) ** 2 * 3;
  const lyg = isSeoul ? new Float32Array(n * n).fill(-1e9) : null;
  const lk = isSeoul ? extractSeoulLakes(H, CV, n, halo, stp, cell, bX, bZ, edgeY, lyg) : null;
  const sw = isSeoul ? streamWaterMask(CV, lyg, n, halo, stp, cell, bX, bZ, H) : null;
  // Reuse the lake scratch grid for stream beds after classification.
  const lake = sw ? mergeWaterPk(lk, buildStreamWater(H, CV, sw, lyg, n, halo, stp, cell, bX, bZ)) : lk;
  const pos = new Float32Array(v3), norm = new Float32Array(v3), col = new Float32Array(v3), gc = [0, 0, 0];
  // Sample normals from the uncarved DEM so both sides of a seam see the same halo.
  const yq = q => sw?.[q] == 2 ? Mn(H[q], 3.2) : whOf(CV, H, q), hc = (x, y) => yq(Mx(0, Mn(n - 1, y)) * n + Mx(0, Mn(n - 1, x)));
  let k = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let j = 0; j <= stp; j++) {
    const lj = j + halo, z = bZ + j * cell, gj = Mr(z / cell);
    for (let i = 0; i <= stp; i++, k += 3) {
      const li = i + halo, x = bX + i * cell, q = lj * n + li;
      let y = sw?.[q] == 1 ? lyg[q] : yq(q);
      // Regional tiles hold heights in whole decimetres. Round the rim the same way, or a white crack runs across the river where they meet.
      if (isSeoul && (!i || !j || i === stp || j === stp)) y = Mr(y * 10) / 10;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      x0 = Mn(x0, x); x1 = Mx(x1, x); y0 = Mn(y0, y); y1 = Mx(y1, y); z0 = Mn(z0, z); z1 = Mx(z1, z);
      const dx = (hc(li + 1, lj) - hc(li - 1, lj)) / (2 * cell), dz = (hc(li, lj + 1) - hc(li, lj - 1)) / (2 * cell), inv = 1 / Mh(-dx, 1, -dz);
      norm[k] = -dx * inv; norm[k + 1] = inv; norm[k + 2] = -dz * inv;
      tCol(col, k, CV[q], Mh(dx, dz), y, x, z, Mr(x / cell), gj, .92, .16, gc, isSeoul ? seoulRock(y, x, z) : undefined);
      if (sw?.[q] == 1) { tCol(col, k, streamBankCv(CV, q, n), Mh(dx, dz), y, x, z, Mr(x / cell), gj, .92, .16, gc); for (let m = 0; m < 3; m++) col[k + m] *= .58; }
      // The 40 m filter ran before the survey. A dry bank replacing
      // a water vertex must not inherit that vertex's blue fringe.
      const f = wf?.[q];
      const t = f > 0 && !(f >= .5 && CV[q] === 2) ? Mx(0, Mn(1, .5 + (f - .5) * 9)) : 1;
      if (t < 1) { if (CV[q] == 3) tCol(col, k, 2, Mh(dx, dz), y, x, z, Mr(x / cell), gj, .92, .16, gc); for (let m = 0; m < 3; m++) col[k + m] += (COVER_COL[3][m] - col[k + m]) * t; }
    }
    if (!imm && !((j + 1) % 25)) await work.turn();
  }
  // 땅 종류 경계(잔디,숲,맨땅,도시)가 10 m 칸 톱니로 보이지 않게 경계 꼭짓점 색만 이웃과 섞는다 (물은 제외)
  if (isSeoul) {
    const c0 = col.slice(), w = stp + 1;
    const adjacent = [1, -1, n, -n];
    const offsets = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (let j = 0; j <= stp; j++) for (let i = 0; i <= stp; i++) {
      const q = (j + halo) * n + i + halo, cv = CV[q]; if (cv == 3) continue;
      let edge = false;
      for (const o of adjacent) {
        const next = CV[q + o];
        if (next !== undefined && next != cv && next != 3) { edge = true; break; }
      }
      if (!edge) continue;
      const k = (j * w + i) * 3; let c = 2, r = c0[k] * 2, g = c0[k + 1] * 2, b = c0[k + 2] * 2;
      for (const [a, e] of offsets) {
        const x = i + a, y = j + e; if (x < 0 || y < 0 || x > stp || y > stp || CV[q + e * n + a] == 3) continue;
        const m = (y * w + x) * 3; r += c0[m]; g += c0[m + 1]; b += c0[m + 2]; c++;
      }
      col[k] = r / c; col[k + 1] = g / c; col[k + 2] = b / c;
    }
    spent(c0);
  }
  if (!imm) await work.turn();
  const idx = new Uint16Array(stp * stp * 6); fillGridIdx(idx, stp, stp, (i, j) => quadFlip(H, CV, (j + halo) * n + i + halo, n));
  const cb = isSeoul && cgcBBox();
  if (cb && bX + TERRAIN_TILE_SIZE >= cb[0] && bX <= cb[2] && bZ + TERRAIN_TILE_SIZE >= cb[1] && bZ <= cb[3]) { // [CGC] 청계천 수로 띠 안 지형 삼각형 제외
    const inb = new Uint8Array((stp + 1) ** 2);
    for (let v = 0; v < inb.length; v++) inb[v] = inCgcBand(pos[v * 3], pos[v * 3 + 2]) ? 1 : 0;
    for (let p = 0; p < idx.length; p += 3) if (inb[idx[p]] || inb[idx[p + 1]] || inb[idx[p + 2]]) idx[p] = idx[p + 1] = idx[p + 2] = 0;
  }
  const cx = (x0 + x1) * .5, cy = (y0 + y1) * .5, cz = (z0 + z1) * .5; let r2 = 0;
  for (k = 0; k < pos.length; k += 3) r2 = Mx(r2, (pos[k] - cx) ** 2 + (pos[k + 1] - cy) ** 2 + (pos[k + 2] - cz) ** 2);
  const mesh = { tx, tz, empty: false, pos, norm, col, idx, bs: [cx, cy, cz, r2 ** .5], lake };
  const rims = isSeoul && reuse && grids && stp === 100 && sharedRims(cached, pos, grids);
  if (!fine && !rims) return mesh;
  if (!fine) await prepareSurvey();
  // A few ms in each frame. Timers put up to four such parts, 16 ms, into one frame.
  const steps = refineSteps(mesh, fine, bX, bZ, stp, compact && 'packed', rims, render);
  for (let since = performance.now(); ;) {
    const { done, value } = steps.next();
    if (done) return value;
    if (!imm && performance.now() - since > 4) { await work.turn(); since = performance.now(); }
  }
}

function recipeTex(k) {
  const [sz, ops] = SH.tex[k], [c, g] = mkCv(sz, sz);
  for (const op of ops) {
    if (op[0] === 'r') for (let a = 1; a < op.length; a++) { const [f, ...r] = op[a]; g.fillStyle = f; for (let i = 0; i < r.length; i += 4) g.fillRect(r[i], r[i + 1], r[i + 2], r[i + 3]); }
    else { const gr = g.createLinearGradient(op[1], op[2], op[3], op[4]); for (const [s, v] of op[5]) gr.addColorStop(s, v); g.fillStyle = gr; for (const r of op[6]) g.fillRect(...r); }
  }
  return Object.assign(restCanvas(new THREE.CanvasTexture(c)), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
}

function folTex(pine, sz = treeSeason()) {
  // 수천 번의 곡선 그리기 직후 픽셀을 읽으므로 GPU에서 다시 복사하는 대기를 피한다.
  const F = SH.tex.fol, S = pine ? 512 : 768, W = pine ? S : 2*S, bg = F.bg[+!pine], [c, g] = mkCv(W, S, { willReadFrequently: true }), fc = F.c[+!pine]; let seed = F.s[+!pine];
  const pr = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const qc = (x0, y0, cx, cy, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
  const rgb = tn => `rgb(${Mr(fc[0] + tn * fc[1])},${Mr(fc[2] + tn * fc[3])},${Mr(fc[4] + tn * fc[5])})`;
  g.lineCap = 'round'; g.strokeStyle = F.st[+!pine];
  if (pine) {
    // Short sprays fan out along each woody shoot.
    g.lineWidth = 5;
    for (const [x, y] of SH.tex.hubs) qc(256, 268, 256, y, x, y);
    for (const [x, y] of SH.tex.hubs) for (let i = 0; i < 8; i++) {
      const a = (i + pr() * .7) * MPI / 4, l = 38 + pr() * 40, dx = Mco(a) * l, dy = Ms(a) * l;
      g.strokeStyle = rgb(.17); g.lineWidth = 3;
      qc(x, y, x + dx * .5, y + dy * .5, x + dx, y + dy);
      for (let j = 0; j < 14; j++) {
        const t = (j + pr()) / 14, b = a + (j & 1 ? 1 : -1) * (.3 + pr() * .75);
        const u = x + t * dx, v = y + t * dy, h = 12 + pr() * 16;
        g.strokeStyle = rgb(pr() * .6 + t * .36); g.lineWidth = 2 + pr() * 2;
        qc(u, v, u + Mco(b) * h * .7, v + Ms(b) * h * .7, u + Mco(b) * h, v + Ms(b) * h + 4);
      }
    }
  } else for (let fan = 0; fan < 2; fan++) {
    // Left panel is zelkova, right panel ginkgo. Keep the draws apart
    // even for a long twig crossing the edge of its panel.
    g.save(); g.translate(fan*S, 0); g.scale(S/512, S/512);
    g.beginPath(); g.rect(4,4,504,504); g.clip();
    const bare = sz.k === 'bare';
    g.strokeStyle = bare ? 'rgba(205,198,186,.97)' : F.st[1];
    const leaf = (x, y, a) => {
      const l = 16 + pr() * 21, w = l * (.28 + pr() * .26), tn = pr() * .78;
      g.save(); g.translate(x, y); g.rotate(a); g.scale(l, w * (.82 + .32 * tn));
      // A folded blade catches different light on each side of the rib.
      for (const side of [-1,1]) {
        g.fillStyle = rgb(tn + (side < 0 ? .20 : 0));
        g.beginPath(); g.moveTo(0,0);
        if (fan) {
          g.quadraticCurveTo(.28,.08,.78,.83);
          g.quadraticCurveTo(1,.68,1,.12);
          g.lineTo(.84,0);
        } else {
          for(let j=1;j<=9;j++){
            const t=j/10, h=Ms(t*MPI)*(.67-.26*t);
            g.lineTo(t,h); g.lineTo(t-.013,h-.077);
          }
          g.lineTo(1,0);
        }
        g.fill();
        g.scale(1,-1);
      }
      g.fillStyle=rgb(tn+.32); g.fillRect(0,-.034,.81,.068);
      g.restore();
    };
    // Grow the leaves or fine winter twigs directly from the side shoots.
    for (const [x, y, ex, ey, width] of SH.tex.stems) {
      const dx = ex - x, dy = ey - y, angle = Mat(dy, dx);
      // Narrow the outer shoot instead of drawing a uniform dark rod.
      for (let j = 0; j < 4; j++) {
        g.lineWidth = width * (1.43 - j * .31);
        const t = j * .25;
        qc(x+dx*t, y+dy*t, x+dx*(t+.125), y+dy*(t+.125), x+dx*(t+.25), y+dy*(t+.25));
      }
      for (let i = 0; i < 8; i++) {
        const t = (i + 2) / 9, u = x + t * dx, v = y + t * dy;
        const a = angle + (i & 1 ? -1 : 1) * (.41 + pr() * .82), l = 34 + pr() * 38;
        const h = Mco(a) * l, k = Ms(a) * l;
        g.lineWidth = 1.65; qc(u, v, u + h * .43, v + k * .55, u + h, v + k);
        for (let j = 0; j < 6; j++) {
          const f = (j + 1)/6, b = a + (j === 5 ? 0 : (j & 1 ? 1 : -1) * (.48 + pr() * .77));
          const bx = u + f * h, by = v + f * k;
          if (!bare) leaf(bx, by, b);
          else if (j & 1) {
            g.lineWidth = 2.2; qc(bx, by, bx + Mco(b) * 12, by + Ms(b) * 10, bx + Mco(b) * 21, by + Ms(b) * 24);
          }
        }
      }
    }
    g.restore();
  }
  const img = g.getImageData(0, 0, W, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 16) { d[i] = bg[0]; d[i + 1] = bg[1]; d[i + 2] = bg[2]; }
  g.putImageData(img, 0, 0);
  return Object.assign(restCanvas(new THREE.CanvasTexture(c)), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
}

// apart: unpack and turn the picture over away from the main thread (an ImageBitmap). A plain Image is unpacked when it is first sent to the
// GPU: 0.4 s in one frame for a 3072 px sheet on a slow machine.
export const loadPbr = (rel, srgb, ry, apart) => new Promise(res => {
  if (typeof Image > 'u') return res(null);
  const done = img => {
    const t = new THREE.Texture(img); t.flipY = !apart;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, ry); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    res(t);
  };
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => done(img);
  img.onerror = () => res(null);
  const plain = () => { apart = 0; const u = assetUrl(rel); img.src = globalThis.__koopKey?.(u) ?? u; }; // the address fetch() uses, with its content key
  if (!apart || !globalThis.createImageBitmap) return plain();
  fetch(assetUrl(rel), { priority: 'low' }).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(done).catch(plain);
});

// Shared by Seoul and regional terrain, walls and street chunks. Every layer can fall back independently.
export { tracePass };
const street = {
  uTrace: tracePass, uFrontage: wetFrontage, uRain: { value: 0 },
  uScans: { value: 0 }, uExterior: { value: 0 }
};
for (const key of ['ScanTint', 'ScanRelief']) street['t' + key] = { value: null };
for (const key of ['Turf', 'StreetGrain', 'StreetWear', 'RoadAge']) { street['t' + key] = { value: null }; street['u' + key] = { value: 0 }; }
// Only the wall switches to cladding. Ground and asphalt retain the original scans.
export const cityLight = {
  uBlock: { value: null }, uBlockEye: { value: new THREE.Vector3() }, uBlockMix: { value: 0 },
  uCladding: { value: 0 },
};
const glazing = { ...cityLight }, facade = { ...glazing };
// Coverage below which a bare twig is dropped. Raised for the street capture, which has no multisampling to thin twigs out.
cityLight.uTwigCut = { value: 0 };
for (const key of ['tScanTint', 'tScanRelief', 'uScans'])
  facade[key] = { get value() { return cityLight[key] ?? street[key].value; } };
windowRates.value = WINDOW_LIGHT_RATES.noon;
// The map of the open sea, filled by public/nature/sea.js near a coast. Off (uSea[3] is 0) the water is drawn as before.
const sea = globalThis.__koopSea ||= { tSea: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, uSea: { value: new Float32Array(24) } };
// The year of the rice paddies outside Seoul, filled by public/countryside/paddy. All zero: farmland is drawn as before.
const paddy = globalThis.__koopPaddy ||= { uPad: { value: new Float32Array(8) }, uPadMap: { value: new Uint32Array(72) }, uPadLook: { value: new Uint32Array(56) } };
// Far town of the terrain shader (fcTown): 16 x 16 tiles round the player, a bit per tile that shows its own buildings.
const townAt = new THREE.Vector2(NaN), townRows = new Float32Array(16), townOn = new Set(), uTown = { value: new Float32Array([.3, .85, .4, 0]) };
let townDirty = 0;
const townTile = (tx, tz, on) => { const k = (tx + 32768) * 65536 + tz + 32768; on ? townOn.add(k) : townOn.delete(k); townDirty = 1; };
const townSync = (x, z) => {
  const cx = Mf(x / CHUNK_SIZE) - 8, cz = Mf(z / CHUNK_SIZE) - 8;
  if (!townDirty && cx === townAt.x && cz === townAt.y) return;
  townDirty = 0; townAt.set(cx, cz); townRows.fill(0);
  for (const k of townOn) { const i = Mf(k / 65536) - 32768 - cx, j = k % 65536 - 32768 - cz; if (i >= 0 && i < 16 && j >= 0 && j < 16) townRows[j] += 2 ** i; }
};
const _px = { uTown, uTownAt: { value: townAt }, uTownMask: { value: townRows }, uFrostGrid:{value:new Float32Array(68)}, ...street, ...sea, ...paddy, tLots: { value: lotGrid }, tWall: { value: wallMap }, tSeoulNight: { value: null }, uTime: { value: 0 }, uNight: { value: 0 }, uFacadeFill: eveningFill, uSkyTint: { value: new THREE.Color(0x7bb2e2) }, uWindowRates: windowRates, uWet: carWet, uSnow: SNOW_U, uSweep: { value: new Float32Array(48) }, uSnowAge: { value: 0 }, uHo: { value: new Float32Array(128) }, uSZ: { value: new Float32Array(96) }, uR01O: { value: new THREE.Vector3() } };
// uR01O: 8192 m grid anchor near the camera. Fine world-space detail (wall, roof, road, terrain, ground, shop) reads world position minus this
// (vR01L, v*L in wvV, vGdW) with an exact anchor phase (r03 in data/streamer-shaders.json), so float precision holds 300 km from the Seoul origin.
const cl01 = v => (v > 0 ? (v < 1 ? v : 1) : 0);
export const setParallaxNight = v => { _px.uNight.value = cl01(v); };
export const nightUniform = _px.uNight; // 0(낮)~1(밤). 밤에만 켜지는 소품이 같은 값을 읽는다.
export const treeLamps = { value: new Float32Array(64) }; // lamp heads that light the street trees at night (props/streetlights.js)
export const treeNear = { value: new Float32Array(3) }; // x, z, radius drawn by the detailed trees (public/props-ext/street-trees.js)
// 날씨가 땅 젖음, 눈을 넘길 때(지방 모드에서도 매 프레임) 높은 산 눈 높이도 5초마다(서울 streamer update는 지방에서 안 돌 수 있음)
let snT = 0;
// 반사에 쓰는 하늘색: 시간대마다 맑은 하늘색 하나로 고정돼 있어, 흐린 날에도 유리가 파란 하늘을 비췄다.
// 흐린 하늘은 무채색이고 밝기는 하늘 셰이더에서 잰 값이다(2026-12, 북쪽 고도 48도, 톤매핑 이전 선형 밝기:
// 정오 1.20, 아침 0.54, 노을 0.21, 밤 0.14). 맑은 정오의 하늘색 대 하늘 밝기 비(0.415 / 0.28 = 1.48)를 곱해 같은 반사율이 되게 한다.
// 정오는 1.78이 나오지만 1에서 자른다. 이 색은 눈 색과 유리 바탕색에도 섞여 들어가므로 1을 넘으면 반사율이 1을 넘는다.
export const SKY_OVC = { noon: 1, morning: .8, sunset: .31, night: .21 };
const _skyG = new THREE.Color();
// skyEve: the evening preset starts out as the day (environment.js mate), and so does the sky in the glass.
export const skyTint = (tod, o, out) => { const e = tod === skyTod ? skyEve : 1, n = SKY_OVC.noon; out.setHex(SH.ui.tod[tod] ?? 0x7bb2e2); if (e < 1) out.lerp(_skyG.setHex(0x7bb2e2), 1 - e); return o > 0 ? out.lerp(_skyG.setScalar(n + ((SKY_OVC[tod] ?? n) - n) * e), cl01(o)) : out; };
let skyTod, skyO = 0, skyDark = 0, skyEve = 1;
const _skyN = new THREE.Color();
// Around dusk and dawn the glass mirrors a sky on its way to the night.
const skySync = () => { const c = skyTint(skyTod, skyO, _px.uSkyTint.value); if (skyDark) c.lerp(skyTint('night', skyO, _skyN), skyDark); };
export const setWeatherPbr = (w, s, rain = 0, age = 0) => {
  _px.uSnowAge.value = age; // 0 fresh, 1 old and cleared from roads, -1 frost
  _px.uRain.value = cl01(rain);
  _px.uWet.value = cl01(w);
  _px.uSnow.value = cl01(s);
  const t = Date.now();
  if (Math.abs(t - snT) > 5e3) { snT = t; snowLineSync(); }
};
export function setStreamerShaders(d) { SH = d; setSignFinish(d?.lettering); }
if (!import.meta.env?.PROD) {
  const g = typeof process < 'u' && process.getBuiltinModule;
  if (g) try { const f = g('node:fs'), p = g('node:path'), u = g('node:url'); SH = JSON.parse(f.readFileSync(p.resolve(p.dirname(u.fileURLToPath(import.meta.url)), '../public/data/streamer-shaders.json'), 'utf8')); } catch {}
}

const pFrag = (s, pairs) => { for (const [k, v] of pairs || []) s = s.replace(`#include <${k}>`, `#include <${k}>\n${v}`); return s; };
// t45Cell(data/streamer-shaders.json 창 GLSL 3벌)이 vT45를 정수로 다시 더함: ivec2(floor(vMapUv)) + 반올림 블록*512, 합 약 32,784를 float로 만들지 않아
//   highp(층 경계 0.4% 반올림),mediump(±16층) 모두 정확. 그래서 여기 float 재조합 replaceAll은 뺌. misc.t45v의 vEmissiveMapUv도 #ifdef 가드(bldg-d A5cq 검토 nit ①②)
// 간판 글자는 실제 배치 자료로 따로 그린다. 상가 띠의 s1은 야간 발광 마스크다.
const t45Uv = sh => { sh.vertexShader = pFrag(sh.vertexShader, SH?.misc?.t45v); sh.fragmentShader = pFrag(sh.fragmentShader, [['common', SH.misc.gl[0]]]).replace('vMapUv.y>=512.', 'vT45>=256.'); };
// v*L: world position minus the uR01O anchor, built from the model matrix translation so fine detail keeps float precision far from Seoul
const wvV = (s, p, h = SH.misc.gl[6]) => pFrag(s, [['common', `varying vec3 v${p}W,v${p}N,v${p}L;${SH.misc.r03u}`], [h, `v${p}W=(modelMatrix*vec4(transformed,1.)).xyz;v${p}N=normalize(mat3(modelMatrix)*objectNormal);v${p}L=mat3(modelMatrix)*transformed+(modelMatrix[3].xyz-uR01O);`]]);
const hookM = (m, k, fn) => { m.onBeforeCompile = fn; m.customProgramCacheKey = () => k; return m; };
// Static shell pages and the terrain overview already use world coordinates. Avoid fetching
// a zero draw ID and four identity-matrix columns per vertex. Coloured archetypes still move.
const worldVertices = s => pFrag(s, [['common', '#ifndef USE_BATCHING_COLOR\n#undef USE_BATCHING\n#endif']]);
const pTerr = (sh, c = '', col = '', rgh = '', nrm = '') => {
  const T = SH?.terrain || ['', '', '', ''], gl = SH.misc.gl; Object.assign(sh.uniforms ||= {}, _px, SG_U);
  sh.vertexShader = wvV(T[5] ? pFrag(sh.vertexShader, [['begin_vertex', T[5]]]) : sh.vertexShader, 'Tr');
  if (globalThis.__koopLite?.plain) sh.vertexShader = worldVertices(sh.vertexShader);
  sh.fragmentShader = pFrag(sh.fragmentShader, [['common', T[0] + c], [gl[7], T[1] + col], [gl[8], T[2] + rgh], [gl[9], T[3] + nrm], [gl[10], gl[1]], ['lights_fragment_end', T[6] || ''], ['opaque_fragment', T[4] || '']]);
};
// 땅의 철: 풀과 숲(초록이 도는 땅색)만 겨울엔 마른 잔디와 낙엽 숲의 누런 갈색으로, 단풍철엔 조금 누렇게. 소나무 숲이 섞여 있어 다 바꾸지 않는다(겨울 75%).
// 겨울 색은 밝기도 올린다 (추정): 마른 한국잔디와 낙엽 진 숲 바닥은 여름 초록보다 두 배쯤 밝다 (볏짚색 #bfa972 대 잔디 초록 #4f7a2a의 휘도 약 2.5배). 2026-12-19 전에는 밝기가 여름 그대로라 12월 잔디가 어두운 올리브색이었다.
// 날짜 규칙은 treeSeason(추정). 철 색과 세기는 공용 유니폼(SG_U)이라 플레이어가 남북으로 옮겨 가면 그 위도의 철로 바뀐다(streamer 2초 갱신, sgSync)
export const SG_U = { uSgT: { value: new THREE.Vector3(1, 1, 1) }, uSgA: { value: 0 }, uSnowL: { value: new THREE.Vector2(9999, 0) } };
// 높은 산 겨울 눈(uSnowL: 눈 덮인 해발 m, 세기): weather.snowLine(그날 평년 기온이 높이 따라 -4~-2도 아래인 해발, 추정)부터 150 m에 걸쳐 하얗게.
//   지형 셰이더의 쌓인 눈(trSn, 평평한 곳만)과 같은 식에 max로 더함. 나무는 그대로(추정 단순화)
export const SNOW_LINE_K = .85;
export const snowLineSync = (y = globalThis.__game?.weather?.snowLine?.()) => { iceSync(globalThis.__game?.weather); SG_U.uSnowL.value.set(Number.isFinite(y) ? y : 9999, Number.isFinite(y) && y < 3000 ? SNOW_LINE_K : 0); return SG_U.uSnowL.value; };
export const sgSync = (z = treeSeason()) => { const [t, a] = z.k === 'bare' ? [[2.3, 1.75, .85], .75] : z.k === 'autumn' ? [[1.35, 1, .55], .35 * z.a] : [[1, 1, 1], 0]; SG_U.uSgT.value.set(t[0], t[1], t[2]); SG_U.uSgA.value = a; return a; };
sgSync();
const SG_GLSL = '{float sgN=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,1e-3)*4.,0.,1.);\n#ifdef KR_CANOPY\nsgN*=1.-canopyK;\n#endif\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.42,.16)))*uSgT,sgN*uSgA);}\n';
// 유니폼 선언은 main 바로 앞에(빌드가 GLSL 문자열 끝 줄바꿈을 지워 맨 앞 선언 뒤 #define이 붙어 버림)
const snowLineIn = f => { const i = f.indexOf('trSn=uSnow'), j = i < 0 ? -1 : f.indexOf(';', i); if (j < 0) return f; f = f.replace(/void\s+main\s*\(\s*\)\s*\{/, 'uniform vec2 uSnowL;void main(){'); const k = f.indexOf(';', f.indexOf('trSn=uSnow')); return f.slice(0, k + 1) + 'trSn=max(trSn,uSnowL.y*S(uSnowL.x,uSnowL.x+150.,vTrW.y+(tMs-.5)*90.)*(1.-w0)*S(.45,.88,tN.y));' + f.slice(k + 1); };
export const installTerrainDetail = m => hookM(m, 'seoul-natural-terrain-v3', s => { pTerr(s); Object.assign(s.uniforms, SG_U); s.fragmentShader = '#define KR_SEASON\nuniform vec3 uSgT;uniform float uSgA;\n' + snowLineIn(s.fragmentShader).replace('#include <emissivemap_fragment>', SG_GLSL + '#include <emissivemap_fragment>'); });
export function installGroundDetail(mat) {
  const pH = mat.onBeforeCompile, pK = mat.customProgramCacheKey;
  mat.onBeforeCompile = (s, r) => {
    pH?.call(mat, s, r); const G2 = SH?.ground || ['', '', ''], gl = SH.misc.gl;
    s.vertexShader = pFrag(s.vertexShader, [['common', gl[2]], [gl[6], gl[3]]]);
    s.fragmentShader = pFrag(s.fragmentShader, [['common', G2[0]], [gl[7], G2[1]]]).replace(gl[11], G2[2] + '\n' + gl[11]);
  };
  mat.customProgramCacheKey = () => (pK ? pK.call(mat) + '+' : '') + 'sentinel14c-ground-detail-v1';
}
const keepHook = mat => { mat.clone = function () { const c = Object.getPrototypeOf(this).clone.call(this); c.onBeforeCompile = this.onBeforeCompile; c.customProgramCacheKey = this.customProgramCacheKey; return c; }; };

export function installTerrainHooks(mat) {
  installTerrainDetail(mat);
  installGroundDetail(mat);
  keepHook(mat);
}

export function makeGeo(pk) {
  const g = new THREE.BufferGeometry();
  for (const [k, a, n] of SH.ui.stS.ga) if (pk[k]) g.setAttribute(a, new THREE.BufferAttribute(pk[k], n));
  if (pk.idx) g.setIndex(new THREE.BufferAttribute(pk.idx, 1));
  if (pk.bs) g.boundingSphere = mkBs(pk.bs); else g.computeBoundingSphere();
  return g;
}
const pkBytes = p => p ? SH.ui.stS.ak.reduce((s, k) => s + (p[k]?.byteLength || 0), p.verge?.byteLength || 0) : 0;
const upBytes = b => !b || b.empty ? 0 : b.pos ? pkBytes(b) : SH.ui.stS.pk.reduce((s, k) => s + pkBytes(b[k]), (b.trees0Mats?.byteLength || 0) + (b.trees1Mats?.byteLength || 0));
function collectDisp(root, out) {
  root.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    if (!o.userData?.sharedGeo && o.geometry) out.push(o.geometry);
    if (o.isInstancedMesh && typeof o.dispose === 'function') out.push(o);
    if (o.userData?.ownMat && o.material) for (const m of [].concat(o.material)) if (m) {
      for (const t of [m.map, m.emissiveMap, m.normalMap, m.roughnessMap, m.metalnessMap, m.alphaMap]) if (t) out.push(t);
      out.push(m);
    }
  });
}

// bcK: 32 m 칸 열쇠를 작은 정수(Smi) 범위로(15비트씩, 1,048 km마다 겹치지만 건물 상자 검사로 걸러져 결과 같음). 큰 수 열쇠는 조회마다 힙 숫자를 만들었다
const bcK = (i, j) => ((i & 0x7fff) << 15) | (j & 0x7fff), NOB = [];
const bcPut = (m, b) => { for (let i = Mf((b.x0 - 8) / 32), i1 = Mf((b.x1 + 8) / 32); i <= i1; i++) for (let j = Mf((b.z0 - 8) / 32), j1 = Mf((b.z1 + 8) / 32); j <= j1; j++) { const k = bcK(i, j), a = m.get(k); a ? a.push(b) : m.set(k, [b]); } };
// The extra list (17,000 boxes in Gangnam) loses a few boxes in the middle about twice a second while the player drives. Take just those out of
// the grid instead of filling it again (150 MB of garbage in 15 s). s: the list as the grid knows it, c: the cells each box went into.
// Says false when a grid from scratch is simpler or a box has moved since: the buckets always equal those of a rebuild.
const bcAt = (b, c, o) => { c[o] = Mf((b.x0 - 8) / 32); c[o + 1] = Mf((b.x1 + 8) / 32); c[o + 2] = Mf((b.z0 - 8) / 32); c[o + 3] = Mf((b.z1 + 8) / 32); };
const bcKeep = (G, list, from = 0) => {
  if (!G.c || G.c.length < list.length * 4) { const c = new Int32Array(list.length * 5 + 256); if (G.c) c.set(G.c); G.c = c; }
  for (let i = from; i < list.length; i++) { G.s[i] = list[i]; bcAt(list[i], G.c, i * 4); }
  G.s.length = list.length;
};
// Compact a private copy or a cell in order. Owners can still hold the previous extra list.
const bcDrop = (a, gone) => {
  let n = 0;
  // In Seoul a few props usually leave from the final hundred of
  // 70,000 boxes. Find the first affected slot before checking the
  // suffix. Compact sparse lists and large batches in one pass.
  if (a.length > 4096 && gone.size <= 4 && !a.includes(undefined)) {
    n = a.length;
    for (const b of gone) {
      const i = a.indexOf(b);
      if (i >= 0) n = Mn(n, i);
    }
  }
  for (let i = n; i < a.length; i++) if (i in a && !gone.has(a[i])) {
    if (n !== i) a[n] = a[i];
    n++;
  }
  a.length = n;
  return a;
};
const bcSync = (G, list, fixed) => {
  const first = fixed?.at ?? 0, end = first + (fixed?.n ?? 0);
  const { s, c, m } = G, n = s.length, gone = [], limit = Mx(600, n >> 5);
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (s[i] !== list[j]) { if (gone.push(i) > limit) return false; continue; }
    const b = s[i], o = i * 4;
    // Only the original landmark outlines stay fixed in XZ. Match
    // each reference in case another owner spliced the shared list.
    if (i >= first && i < end && b === fixed.boxes[i - first]) { j++; continue; }
    if (Mf((b.x0 - 8) / 32) !== c[o] || Mf((b.x1 + 8) / 32) !== c[o + 1] ||
        Mf((b.z0 - 8) / 32) !== c[o + 2] || Mf((b.z1 + 8) / 32) !== c[o + 3]) return false;
    j++;
  }
  // An entire elevated line can lose over 750 boxes at once, a small fraction of a city grid.
  // Sweep each affected bucket once. A direct splice may retain one occurrence
  // of a repeated box, in which case an identity set cannot select the right one.
  const bulk = gone.length > 600 ? new Set(gone.map(i => s[i])) : null, seen = bulk && new Set();
  if (bulk) for (let q = 0; q < j; q++) if (bulk.has(list[q])) return false;
  for (const i of gone) for (let x = c[i * 4]; x <= c[i * 4 + 1]; x++) for (let z = c[i * 4 + 2]; z <= c[i * 4 + 3]; z++) {
    const key = bcK(x, z), a = m.get(key);
    if (!a) continue;
    if (bulk) {
      if (seen.has(a)) continue;
      if (bcDrop(a, bulk).length) seen.add(a); else m.delete(key);
    } else {
      const k = a.indexOf(s[i]);
      // A later duplicate may have disappeared while the earlier occurrence stayed.
      if (k >= 0 && a.indexOf(s[i], k + 1) >= 0 && list.includes(s[i])) return false;
      if (k >= 0) {
        a.splice(k, 1);
        if (!a.length) m.delete(key);
      }
    }
  }
  for (let q = j; q < list.length; q++) bcPut(m, list[q]);
  // The survivors' cells were just checked, including boxes that moved.
  // Slide each run once, now that the old slots are no longer needed for
  // removal. Only newcomers at the end need new cell coordinates.
  for (let k = 0; k < gone.length; k++) {
    const start = gone[k] + 1, end = gone[k + 1] ?? n;
    if (start < end) c.copyWithin((start - k - 1) * 4, start * 4, end * 4);
  }
  for (let i = gone[0] ?? j; i < j; i++) s[i] = list[i];
  bcKeep(G, list, j);
  G.n = list.length; G.f = list[0]; G.l = list[list.length - 1];
  return true;
};
const cKey = (tx, tz) => tx * 65536 + tz, RCELL = 20, rcKey = (x, z) => x * 131072 + z;
// 경계를 넘는 램프의 바깥 차로까지 두 칸을 온전히 조회한다. 예열과 주행에 같은 범위를 쓴다.
const ROAD_REACH = 2 * RCELL;
function slopeTop(b, x, z) {
  const r = b.ridge; if (!r) return b.top;
  const dx = r[2] - r[0], dz = r[3] - r[1], L = Mh(dx, dz) || 1, ux = dx / L, uz = dz / L, qx = x - r[0], qz = z - r[1], a = qx * ux + qz * uz;
  const perp = Ma(qx * uz - qz * ux) / r[5], end = r[6] ? Mx(0, -a, a - L) / r[6] : 0, e = Mn(1, Mx(perp, end)), h = L / 2, u = Ma(a - h), U = h + r[6];
  // Rounded greenhouse spans use an elliptical cross section, not a gable.
  if (r[7]) return b.top - r[4] * (1 - Msq(1 - e*e));
  if (!b.gw) return b.top - r[4] * e;
  return b.top - (r[4] + .18) * e + .3 * (end > perp ? perp : (qx * uz - qz * ux) * (a - h) < 0 ? Mn(u / U, perp) : Mx(0, u - h * (1 - perp)) / U) + (perp * r[5] < .15 && a > -.15 && a < L + .15 ? .3 : 0);
}
export function triHitY(P, a, b, c, x, z) {
  const ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Ma(d) < 1e-8) return NaN;
  const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
  if (u < -1e-3 || u > 1.001) return NaN;
  const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
  return v < -1e-3 || u + v > 1.001 ? NaN : u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1];
}

// 삼각형마다 x, z 범위(x0, x1, z0, z1)를 칸에 한 번 만들어 둔다. triHitY는 무게중심 좌표를 -0.001 ~ 1.001까지 받으므로
// 삼각형 밖으로 변 길이의 0.2%까지 맞는다: 범위를 0.25% + 1 mm 넓혀 두면 범위 밖 점은 triHitY가 반드시 NaN이라 건너뛰어도 결과가 같다.
export function triBounds(P, S) {
  const B = new Float32Array(S.length / 3 * 4); // corners are 32 bit already, and rounding never moves a bound past one
  for (let i = 0, j = 0; i < S.length; i += 3, j += 4) {
    const a = S[i], b = S[i + 1], c = S[i + 2], x0 = Mn(P[a], P[b], P[c]), x1 = Mx(P[a], P[b], P[c]), z0 = Mn(P[a + 2], P[b + 2], P[c + 2]), z1 = Mx(P[a + 2], P[b + 2], P[c + 2]);
    const mx = (x1 - x0) * .0025 + .002, mz = (z1 - z0) * .0025 + .002;
    B[j] = x0 - mx; B[j + 1] = x1 + mx; B[j + 2] = z0 - mz; B[j + 3] = z1 + mz;
  }
  return B;
}

// The triangles of a cell that may lie under a point (src/road-near.js)
const nearTris = (cell, x, z) => trisNear(cell, cellBounds, RCELL, x, z);
// Pavement 1, crossing pad 2, everything else 0 for each triangle: pedestrians step from cell to cell and ask only for these.
const walkKinds = ({ s, d }) => { const w = new Uint8Array(s.length / 3); for (let t = 0; t < w.length; t++) { const k = d[s[t * 3] / 3]; if (k === 1 || k === 2) w[t] = k; } return w; };
// The grid is populated incrementally. Reuse only the bounds of the
// current set of triangles. Heights and surface codes remain live.
function cellBounds(cell) {
  return cell.bb?.length * 3 === cell.s.length * 4 ? cell.bb : cell.bb = triBounds(cell.p, cell.s);
}

export const pickY = (b, y, c = Infinity) => {
  if (!(y > -1e8)) return b;
  if (!(b > -1e8) || c >= 1e8) return Mx(b, y);
  const db = Ma(b - c), dy = Ma(y - c);
  return dy <= 1.4 ? (db <= 1.4 ? Mx(b, y) : y) : db <= 1.4 ? b : dy < db + (y > b ? .3001 : -.3) ? y : b;
};

// Use actual footprints, including those that cross a chunk boundary.
function* chunkBounds(list, sliced) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    x0 = Mn(x0, b.x0); x1 = Mx(x1, b.x1);
    z0 = Mn(z0, b.z0); z1 = Mx(z1, b.z1);
    if (sliced && (i & 127) === 127) yield;
  }
  return { n: list.length, f: list[0], l: list[list.length - 1], x0, z0, x1, z1 };
}

// Build the remote 20 m cell index in the same time slices as mesh
// preparation. Do not publish any part of it until the entire tile is
// ready. A cancelled job then leaves the old drivable surface intact.
export function* roadCells(tx,tz,roads,sliced) {
  const x0 = tx*CHUNK_SIZE-ROAD_REACH, z0 = tz*CHUNK_SIZE-ROAD_REACH;
  const x1 = x0+CHUNK_SIZE+2*ROAD_REACH, z1 = z0+CHUNK_SIZE+2*ROAD_REACH;
  let cells=null, work=0;
  // Ground carriageways also cross ownership boundaries. An A2 link
  // on Gangbyeonbuk-ro starts 96 m outside its source chunk.
  for (const r of roads) if (r.c<=4) {
    const pad = r.w*.5+3;
    for (let j=1; j<r.pts.length; j++) {
      if (sliced && ++work===64) { work=0; yield; }
      const a=r.pts[j-1], b=r.pts[j];
      const l=Mn(a[0],b[0])-pad, h=Mx(a[0],b[0])+pad, t=Mn(a[1],b[1])-pad, u=Mx(a[1],b[1])+pad;
      if (l>=x0 && h<x1 && t>=z0 && u<z1) continue;
      for (let x=Mf(l/RCELL); x<=Mf(h/RCELL); x++) for (let z=Mf(t/RCELL); z<=Mf(u/RCELL); z++) {
        if (sliced && ++work===64) { work=0; yield; }
        if (x*RCELL>=x0 && x*RCELL<x1 && z*RCELL>=z0 && z*RCELL<z1) continue;
        (cells ??= new Set()).add(rcKey(x,z));
      }
    }
  }
  return cells;
}

const STEP = .26; // ordinary step, up to the handhold threshold in carjack/street-tops.js

// A bicycle sprint or a long walking frame can cross a thin rail.
// Only split actual travel, leaving relocations by entrances or props alone.
export function pushWalker(coll, st, oldX, oldZ, travel) {
  // Feet can tuck in on the way up, but not above the peak of this jump.
  // With 20 m/s² gravity the remaining rise is vy² / 40.
  const rise = st.onGround ? STEP : st.vy > 0 ? Mn(STEP, st.vy * st.vy / 40) : 0;
  const p = st.pos, radius = .35, probe = p.y + .5, step = p.y + rise + 1e-6;
  // A flat walkable cap keeps its usual grounded approach. In the air it
  // follows the same reach as a plain box. Ramps keep their slope probe.
  const cap = st.onGround ? probe : step;
  if (travel) coll.streetDecks?.slide(p, oldX, oldZ, st.onGround ? STEP : 0);
  if (travel > radius && (st.bike || coll.extra?.length || coll.propObstacles?.length)) {
    const dx = p.x - oldX, dz = p.z - oldZ, distance = Mh(dx, dz);
    if (distance > radius && distance <= travel + 1e-6) {
      const n = Math.ceil((distance - 1e-6) / radius);
      p.x = oldX + dx / n; p.z = oldZ + dz / n;
      for (let i = 1; i < n; i++) {
        coll.push(p, radius, probe, probe, step, cap);
        p.x += dx / n; p.z += dz / n;
      }
    }
  }
  coll.push(p, radius, probe, probe, step, cap);
}

// Query before gravity so a long downward frame cannot pass through a prop.
export function walkSupport(coll, st, oldX, oldZ, travel, deck, roof) {
  const p = st.pos, y = p.y;
  const top = Mx(roof, deck, coll.footingAt?.(p, deck, y + (st.onGround ? STEP : 0)) ?? -Infinity);
  // The body crosses a narrow gap before both feet do. Only bridge a stride
  // while walking with solid support for each foot at the current height.
  if (!travel || !st.onGround || st.bike || top >= y - .1 || !coll.footingAt) return top;
  const dx = p.x - oldX, dz = p.z - oldZ, d = Mh(dx, dz);
  if (d <= 1e-5 || d > travel + 1e-6) return top;
  const u = .35 * dx / d, v = .35 * dz / d;
  return coll.footingAt({ x: p.x - u, z: p.z - v }, deck, y + .02) >= y - .02 &&
    coll.footingAt({ x: p.x + u, z: p.z + v }, deck, y + .02) >= y - .02 ? y : top;
}

// Lists lent to ChunkCollider._rb while it builds the road grid of a tile, and taken back: a few stay for the next tile.
const rbFree = [];
const rbLend = n => { for (let i = rbFree.length - 1; i >= 0; i--) if (rbFree[i].length >= n) return rbFree.splice(i, 1)[0]; return new Uint32Array(Mx(1024, n)); };
const rbGrow = (T, used) => { const N = new Uint32Array(T.length * 2); N.set(T.subarray(0, used)); T.buffer.transfer?.(0); return N; };
const rbBack = T => { if (!T.length) return; if (rbFree.length < 4) rbFree.push(T); else { let k = 0; for (let i = 1; i < 4; i++) if (rbFree[i].length < rbFree[k].length) k = i; if (rbFree[k].length < T.length) { rbFree[k].buffer.transfer?.(0); rbFree[k] = T; } else T.buffer.transfer?.(0); } };
export class ChunkCollider {
  clearedAt(pos) {
    const profile = {};
    return this.kindAt(pos.x, pos.z, true, pos.y, profile) === 1 && (profile.busy || sweptAt(pos));
  }

  constructor(terrainAt = heightAt) {
    // Native sessions own their detailed tile cache. Use it for the
    // road classification, walking surface and overhead clearance alike.
    this._terrainAt = terrainAt;
    this.quads = quadsOf; this.byChunk = new Map(); this._n = new Map();
    this._overhang = new Map(); this._cells = new Map();
    this._p = new Map(); this._g = new Map(); this._pg = new Map(); this._wq = []; this._c = []; this._lastRoad = {}; this._rh = {};
    this._blocks = []; this._blockKey = NaN;
    this._bg = new WeakMap(); this._h = { nx: 0, nz: 0, b: null }; this.extra = []; this.propObstacles = null; this.lastRoof = null;
  }
  _nk(k) { const c = k.indexOf(','); return cKey(+k.slice(0, c), +k.slice(c + 1)); }
  setChunk(key, list, bounds) {
    this._blocks.length = 0; this._blockKey = NaN;
    const nk = this._nk(key);
    if (list?.length >= 48) this._bg.set(list, bounds || chunkBounds(list, false).next().value);
    if (list?.length) { this.byChunk.set(key, list); this._n.set(nk, list); } else { this.byChunk.delete(key); this._n.delete(nk); }
  }
  // Keep the original n3 order for tied roofs and collision response.
  // Cache the owner lists only. The query point and their contents can
  // change on every call, even when the pedestrian has not changed tile.
  _buildingLists(tx, tz) {
    const key = cKey(tx, tz), out = this._blocks;
    if (this._blockKey === key) return out;
    out.length = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const list = this._n.get(cKey(tx + dx, tz + dz));
      if (list) out.push(list);
    }
    this._blockKey = key;
    return out;
  }
  setRoad(key, pk, roads, prepared) {
    this._lastRoad.ck = NaN;
    const nk = this._nk(key), was = this._p.get(nk), half = this._pg.get(nk), grid = this._g.get(nk); this._g.delete(nk); this._pg.delete(nk);
    if (half) rbBack(half.t);
    if (grid) spent(grid.S); // the cells of the old grid are dropped with it, and the list above forgets them: their corners go back now
    if (pk?.idx?.length) { this._p.set(nk, pk); this._wq.push(nk); } else this._p.delete(nk);
    this._was = was === pk ? null : was; // the pack this tile had: the streamer empties it once the old picture of the tile is gone
    // 일부 진입로는 원본 청크에서 수백 m 튀어나온다. 먼 차로의 20 m 칸만
    // 도로를 소유한 청크에 연결한다. 교체나 퇴출 때 같은 칸에서 이전 참조를 뺀다.
    const old = this._cells.get(nk);
    if (old) {
      for (const cell of old) {
        const owners = this._overhang.get(cell);
        owners.delete(nk);
        if (!owners.size) this._overhang.delete(cell);
      }
      this._cells.delete(nk);
    }
    if (!pk?.idx?.length || !roads) return;
    const tx = Math.round(nk/65536), tz = nk-tx*65536;
    const cells=prepared===undefined ? roadCells(tx,tz,roads,false).next().value : prepared;
    if (cells) {
      this._cells.set(nk,cells);
      for (const cell of cells) {
        let owners=this._overhang.get(cell);
        if (!owners) this._overhang.set(cell,owners=new Set());
        owners.add(nk);
      }
    }
  }
  // 둘레 청크에 그려진 '버스전용' 노면 글자 [x, z, 진행 방향 u, v, ...]의 목록들(structs/bus-words.js). 버스전용차로 단속이 씀
  busWords(x, z) {
    const tx = Mf(x / CHUNK_SIZE), tz = Mf(z / CHUNK_SIZE), out = [];
    for (let i = 0; i < 9; i++) { const w = this._p.get(cKey(tx + i % 3 - 1, tz + Mf(i / 3) - 1))?.words; if (w) out.push(w); }
    return out;
  }
  // A cycle track drawn in the pavement here, by up to 1 m of pad. The road it belongs to may start in a neighbouring chunk.
  onTrack(x, z, pad) {
    const tx = Mf(x / CHUNK_SIZE), tz = Mf(z / CHUNK_SIZE);
    for (let i = 0; i < 9; i++) { const rows = this._p.get(cKey(tx + i % 3 - 1, tz + Mf(i / 3) - 1))?.tracks; if (rows && onTrack(rows, x, z, pad)) return true; }
    return false;
  }
  // 도로 충돌 격자는 처음 물을 때 청크 하나를 통째로 만들어 수십 ms 걸렸다. 붙은 청크부터 프레임마다 조금씩(warm) 미리 만들고,
  // 다 안 된 청크를 물으면 이어서 끝까지 만든다(결과 같음)
  warm(ms, x, z) {
    let end = performance.now() + ms; const q = this._wq;
    // 플레이어와 가까운 청크부터(차가 나타나고 플레이어가 밟는 곳이 먼저 필요하다)
    if (x === x && q.length) { let bi = 0, bd = Infinity; for (let i = 0; i < q.length; i++) { const tx = Math.round(q[i] / 65536), tz = q[i] - tx * 65536, d = (tx * CHUNK_SIZE + CHUNK_SIZE / 2 - x) ** 2 + (tz * CHUNK_SIZE + CHUNK_SIZE / 2 - z) ** 2; if (d < bd) bd = d, bi = i; } if (bi) q.unshift(q.splice(bi, 1)[0]); if (bd < (CHUNK_SIZE * .5 + 250) ** 2 * 2) end += 4; }
    while (this._wq.length && performance.now() < end) { const nk = this._wq[0]; if (this._g.has(nk) || !this._p.has(nk) || this._rb(nk, end)) this._wq.shift(); }
    if (x === x && performance.now() < end) this._warmWalls(end, x, z);
  }
  warmAt(x, z, ms = .35) {
    const end = performance.now() + ms;
    for (let tx = Mf((x - ROAD_REACH) / CHUNK_SIZE), x1 = Mf((x + ROAD_REACH) / CHUNK_SIZE); tx <= x1; tx++)
      for (let tz = Mf((z - ROAD_REACH) / CHUNK_SIZE), z1 = Mf((z + ROAD_REACH) / CHUNK_SIZE); tz <= z1; tz++) {
        const nk = cKey(tx, tz);
        if (!this._g.has(nk) && this._p.has(nk)) {
          if (!this._rb(nk, end) || performance.now() > end) return false;
        }
      }
    const extra = this._overhang.get(rcKey(Mf(x/RCELL),Mf(z/RCELL)));
    if (extra) for (const nk of extra) if (!this._g.has(nk) && !this._rb(nk,end)) return false;
    return true;
  }
  _rg(nk) { const g = this._g.get(nk); return g !== undefined ? g : this._p.has(nk) ? (this._rb(nk, Infinity), this._g.get(nk)) : null; }
  _rb(nk, end) {
    const pk = this._p.get(nk); let st = this._pg.get(nk);
    // The corners of a cell's surface triangles were pushed onto a list per cell, which grew by copying: 0.6 MB of short-lived lists a
    // tile, 160 MB behind 40 s of flight. They are noted in one borrowed list (cell number, three corners) and laid out once at the end.
    if (!st) this._pg.set(nk, st = { g: new Map(), i: 0, t: rbLend(pk.idx.length * 2), n: 0, c: 0 });
    const g = st.g, P = pk.pos, N = pk.norm, I = pk.idx, D = pk.detail;
    let T = st.t, tn = st.n, lastK = NaN, lastC = null; // the next triangle mostly lies in the same cell
    const h2 = (u, v) => (P[u] - P[v]) ** 2 + (P[u + 2] - P[v + 2]) ** 2, vE = (u, v) => h2(u, v) < .04 && Ma(P[u + 1] - P[v + 1]) > .44;
    for (let i = st.i; i < I.length; i += 3) {
      if (!(i % 192) && i > st.i && performance.now() > end) { st.i = i; st.n = tn; st.t = T; return false; }
      const i0 = I[i], det = D ? D[i0] : 0;
      if (det >= 3 && det <= 5) continue; // paint only, keep the underlying road height
      const a = i0 * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ny = (N[a + 1] + N[b + 1] + N[c + 1]) / 3;
      // Most triangles are plain road or pavement. Only the raised parts need their heights and edges.
      let y0 = 0, y1 = 0, d0 = 0, d1 = 0, d2 = 0, surf = ny > .45;
      if (det < 0) {
        y0 = Mn(P[a + 1], P[b + 1], P[c + 1]); y1 = Mx(P[a + 1], P[b + 1], P[c + 1]); d0 = h2(a, b); d1 = h2(b, c); d2 = h2(c, a);
        surf &&= Mn(d0, d1, d2) > .15 && y1 < this._terrainAt((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3) + .95;
      }
      const wall = !surf && det < 0 && Ma(ny) <= .45 && (vE(a, b) || vE(b, c) || vE(c, a));
      if (!surf && !wall) continue;
      let nh, e0 = 0, e1 = 0;
      if (wall) { nh = Mh(N[a], N[a + 2]); if (nh < .5) continue; if (d0 >= d1 && d0 >= d2) { e0 = a; e1 = b; } else if (d1 >= d2) { e0 = b; e1 = c; } else { e0 = c; e1 = a; } }
      const pad = wall ? 2.8 : .05, ax = P[a], bx = P[b], cx = P[c], az = P[a + 2], bz = P[b + 2], cz = P[c + 2];
      const x1 = Mf((Mx(ax, bx, cx) + pad) / RCELL), iz0 = Mf((Mn(az, bz, cz) - pad) / RCELL), z1 = Mf((Mx(az, bz, cz) + pad) / RCELL);
      for (let ix = Mf((Mn(ax, bx, cx) - pad) / RCELL); ix <= x1; ix++)
        for (let iz = iz0; iz <= z1; iz++) {
          const ck = rcKey(ix, iz);
          if (ck !== lastK) { lastC = g.get(ck); if (!lastC) g.set(ck, lastC = { p: P, d: D, uv: pk.uv, s: st.c++, w: [] }); lastK = ck; } // s: the cell's number until the end
          const cl = lastC;
          if (surf) { if (tn + 4 > T.length) T = rbGrow(T, tn); T[tn] = cl.s; T[tn + 1] = a; T[tn + 2] = b; T[tn + 3] = c; tn += 4; }
          else cl.w.push(P[e0], P[e0 + 2], P[e1], P[e1 + 2], y0, y1, N[a] / nh, N[a + 2] / nh);
        }
    }
    // The finished cells of a chunk share one packed list of corners, in the order the triangles came.
    const at = rbLend(st.c + 1).fill(0, 0, st.c + 1);
    for (let k = 0; k < tn; k += 4) at[T[k] + 1] += 3;
    for (let k = 0; k < st.c; k++) at[k + 1] += at[k];
    const S = new Uint32Array(at[st.c]);
    let o = 0; for (const cl of g.values()) { cl.s = S.subarray(at[o], at[o + 1]); cl.w = cl.w.slice(); o++; }
    for (let k = 0; k < tn; k += 4) { const q = at[T[k]]; S[q] = T[k + 1]; S[q + 1] = T[k + 2]; S[q + 2] = T[k + 3]; at[T[k]] = q + 3; }
    rbBack(T); rbBack(at);
    g.S = S; this._pg.delete(nk); this._g.set(nk, g); return true;
  }
  hasRoad(tx, tz) { return this._p.get(cKey(tx, tz)) || null; }
  // The paint may belong to the tile across the kerb. Use the same
  // retained crossing list as pedestrians, without building road cells.
  inCrossingMouth(x, z, contains = crossings?.inMouth) {
    if (!contains) return false;
    const x1 = Mf((x + 25) / CHUNK_SIZE), z1 = Mf((z + 25) / CHUNK_SIZE);
    for (let i = Mf((x - 25) / CHUNK_SIZE); i <= x1; i++)
      for (let j = Mf((z - 25) / CHUNK_SIZE); j <= z1; j++)
        if (contains(this.hasRoad(i, j)?.bars, x, z)) return true;
    return false;
  }
  // 반경 r 안의 도로 충돌 격자가 다 만들어졌는지. 아니면 그 청크를 warm 줄 맨 앞으로 당긴다(물으면 한 번에 만들어 수십 ms 걸리므로 급하지 않은 쪽은 기다린다)
  roadReady(x, z, r = ROAD_REACH) {
    let ok = true;
    for (let tx = Mf((x - r) / CHUNK_SIZE), x1 = Mf((x + r) / CHUNK_SIZE); tx <= x1; tx++)
      for (let tz = Mf((z - r) / CHUNK_SIZE), z1 = Mf((z + r) / CHUNK_SIZE); tz <= z1; tz++) {
        const nk = cKey(tx, tz);
        if (this._p.has(nk) && !this._g.has(nk)) { ok = false; const i = this._wq.indexOf(nk); if (i > 0) this._wq.splice(i, 1), this._wq.unshift(nk); else if (i < 0) this._wq.unshift(nk); }
      }
    const extra = this._overhang.get(rcKey(Mf(x/RCELL),Mf(z/RCELL)));
    if (extra) for (const nk of extra) if (!this._g.has(nk)) return false;
    return ok;
  }
  _owner(nk, ck) {
    const cl = this._rg(nk)?.get(ck);
    if (cl && !this._c.includes(cl)) this._c.push(cl);
  }
  _rc(x, z) {
    // Nearby probes often share the same road cells. Reuse only the owner
    // list, keeping the exact chunk bounds and the two outlying viaducts.
    const out = this._c, ck = rcKey(Mf(x / RCELL), Mf(z / RCELL)), last = this._lastRoad;
    const x0 = Mf((x - ROAD_REACH) / CHUNK_SIZE), x1 = Mf((x + ROAD_REACH) / CHUNK_SIZE);
    const z0 = Mf((z - ROAD_REACH) / CHUNK_SIZE), z1 = Mf((z + ROAD_REACH) / CHUNK_SIZE);
    const owner = x>7430 && x<8200 && z>3070 && z<4010 ? (x<7770 ? 7 : 6) : x>-4070 && x<-2950 && z>5430 && z<5720 ? -8 : 0;
    if (ck === last.ck && x0 === last.x0 && x1 === last.x1 && z0 === last.z0 && z1 === last.z1 && owner === last.owner) return out;
    last.ck = ck; last.x0 = x0; last.x1 = x1; last.z0 = z0; last.z1 = z1; last.owner = owner;
    out.length = 0;
    for (let tx = x0; tx <= x1; tx++)
      for (let tz = z0; tz <= z1; tz++) {
        const cl = this._rg(cKey(tx, tz))?.get(ck);
        if (cl) out.push(cl);
      }
    const extra = this._overhang.get(ck);
    if (extra) for (const nk of extra) this._owner(nk,ck);
    // 능동로 고가와 노량진 올림픽대로는 원본 청크 밖으로 수백 m 이어진다.
    if (owner > 0) for (let i=owner;i<=7;i++) this._owner(cKey(15,i),ck);
    if (owner === -8) this._owner(cKey(-8,11),ck);
    return out;
  }
  _sc(x, z, fn) {
    for (const cl of this._rc(x, z)) {
      const { p, s } = cl, { list, from, to } = nearTris(cl, x, z);
      for (let k = from; k < to; k++) { const i = list[k] * 3, y = triHitY(p, s[i], s[i + 1], s[i + 2], x, z); if (y === y) fn(y, cl, s[i]); }
    }
  }
  roadAt(x, z, maxY = Infinity, refY = Infinity) {
    let best = bridgeSurfaceAt(x, z, 1.5, maxY) ?? -Infinity;
    for (const cl of this._rc(x, z)) {
      const { p, s } = cl, { B, list, from, to } = nearTris(cl, x, z);
      for (let k = from; k < to; k++) {
        const i = list[k] * 3, j = list[k] * 4;
        if (x < B[j] || x > B[j + 1] || z < B[j + 2] || z > B[j + 3]) continue;
        const y = triHitY(p, s[i], s[i + 1], s[i + 2], x, z);
        if (y <= maxY) best = pickY(best, y, refY);
      }
    }
    return best;
  }
  // Pedestrians alternate between cells. Keep [start, end, detail] runs
  // on the cell so setRoad discards them with the mesh. Never cache heights.
  _walkRuns({s, d}) {
    const runs = [];
    if (d) for (let i = 0; i < s.length;) {
      const start = i, detail = d[s[i] / 3];
      i += 3;
      if (detail >= 1 && detail <= 2) {
        while (i < s.length && d[s[i] / 3] === detail) i += 3;
        runs.push(start, i, detail);
      }
    }
    return runs;
  }
  // A segment must stay on pavement or the zebra part of a pad. The rest
  // of detail 2 carries stop lines and arrows. Check continuous intervals:
  // even a short gap can fall between two adjacent footsteps.
  crossingPaved(a, b, pavementOnly=false) {
    const [ax,az,ay] = a, [bx,bz,by] = b, dx=bx-ax, dz=bz-az;
    const x0=Mn(ax,bx), z0=Mn(az,bz), x1=Mx(ax,bx), z1=Mx(az,bz);
    const spans=[];
    let lo, hi;
    // Clip t in [0,1] to base + t*slope >= 0.
    const clip=(base,slope)=>{
      if (slope>0) lo=Mx(lo,-base/slope);
      else if (slope<0) hi=Mn(hi,-base/slope);
      else if (!(base>=0)) return false;
      return lo<=hi;
    };
    for (let ix=Mf(x0/RCELL); ix<=Mf(x1/RCELL); ix++)
      for (let iz=Mf(z0/RCELL); iz<=Mf(z1/RCELL); iz++)
        for (const cell of this._rc(Mx(x0,ix*RCELL),Mx(z0,iz*RCELL))) {
          const {p,s,uv}=cell, runs=cell.walk ??= this._walkRuns(cell);
          const B=cellBounds(cell);
          for (let j=0;j<runs.length;j+=3) {
            const pad=runs[j+2]===2;
            if (pad && (pavementOnly || !uv)) continue;
            for (let i=runs[j],k=i/3*4;i<runs[j+1];i+=3,k+=4) {
              if (x1<B[k] || x0>B[k+1] || z1<B[k+2] || z0>B[k+3]) continue;
              const u=s[i],v=s[i+1],w=s[i+2];
              const ex=p[v]-p[u],ez=p[v+2]-p[u+2],fx=p[w]-p[u],fz=p[w+2]-p[u+2];
              const det=ex*fz-ez*fx;
              if (Ma(det)<1e-8) continue;
              const x=ax-p[u],z=az-p[u+2];
              const q=(x*fz-z*fx)/det, dq=(dx*fz-dz*fx)/det;
              const r=(z*ex-x*ez)/det, dr=(dz*ex-dx*ez)/det;
              // Barycentric weights with a small tolerance at shared edges.
              lo=0; hi=1;
              if (!clip(q+1e-4,dq) || !clip(r+1e-4,dr) || !clip(1.0001-q-r,-dq-dr)) continue;
              const ey=p[v+1]-p[u+1],fy=p[w+1]-p[u+1];
              const h=p[u+1]+ey*q+fy*r-ay, dh=ey*dq+fy*dr-(by-ay);
              if (!clip(1.4+h,dh) || !clip(1.4-h,-dh)) continue;
              if (pad) {
                const base=uv[u/3*2+1], e=uv[v/3*2+1]-base, f=uv[w/3*2+1]-base;
                const t=base+q*e+r*f, dt=dq*e+dr*f;
                if (!clip(t,dt) || !clip(3.6-t,-dt)) continue;
              }
              spans.push([lo,hi]);
            }
          }
        }
    spans.sort((a,b)=>a[0]-b[0]);
    // Adjacent chunks round positions to Float32 independently. Allow
    // their coordinate precision at a join, capped at one millimetre.
    const scale=Mx(Ma(ax),Ma(az),Ma(bx),Ma(bz));
    const seam=Mn(.001,scale*2**-23)/Mx(1,Mh(dx,dz));
    let end=0;
    for (const [start,to] of spans) {
      if (start>end+seam) return false;
      end=Mx(end,to);
      if (end>=1) return true;
    }
    return false;
  }
  sidewalkAt(x, z, maxD = 1) {
    let best = -Infinity;
    for (const cell of this._rc(x, z)) {
      const { p, s, d } = cell;
      if (!d) continue;
      const F = nearTris(cell, x, z), { B, list, from, to } = F, walk = F.walk ||= walkKinds(cell);
      for (let k = from; k < to; k++) {
        const i = list[k] * 3, q = list[k] * 4, dt = maxD > 2 ? d[s[i] / 3] : walk[list[k]];
        if (!(dt >= 1 && dt <= maxD) || x < B[q] || x > B[q + 1] || z < B[q + 2] || z > B[q + 3]) continue;
        const y = triHitY(p, s[i], s[i + 1], s[i + 2], x, z);
        if (y > best) best = y;
      }
    }
    return best;
  }
  // Metres from the kerb or open edge of the paving, as the paving shader counts them (guide strip at 2.35), on the top pavement here.
  walkEdge(x, z) {
    let best = -Infinity, edge = null;
    for (const cell of this._rc(x, z)) {
      const { p, s, d, uv } = cell;
      if (!uv || !d) continue;
      const F = nearTris(cell, x, z), { B, list, from, to } = F, walk = F.walk ||= walkKinds(cell);
      for (let k = from; k < to; k++) {
        const i = list[k] * 3, q = list[k] * 4;
        if (walk[list[k]] !== 1 || x < B[q] || x > B[q + 1] || z < B[q + 2] || z > B[q + 3]) continue;
        const a = s[i], b = s[i + 1], c = s[i + 2], y = triHitY(p, a, b, c, x, z);
        if (!(y > best)) continue;
        const ex = p[b] - p[a], ez = p[b + 2] - p[a + 2], fx = p[c] - p[a], fz = p[c + 2] - p[a + 2], dx = x - p[a], dz = z - p[a + 2], D = ex * fz - ez * fx;
        const E = k => uv[k / 3 * 2], u = (dx * fz - dz * fx) / D, v = (dz * ex - dx * ez) / D;
        best = y; edge = E(a) * (1 - u - v) + E(b) * u + E(c) * v;
      }
    }
    return edge;
  }
  // 보도 2, 차도 1, 없음 0: sidewalkAt(x, z) + roadAt(x, z)를 칸 한 번 훑기로 (br이면 한강 교량 상판도 차도)
  // Prefer surfaces at the car's road height. Preserve the old answer
  // where no surface agrees, including uncertain shoulder elevations.
  kindAt(x,z,br,level,paint) {
    let k=0, other=0;
    for (const cell of this._rc(x,z)) {
      const {p,s,d}=cell, {B,list,from,to}=nearTris(cell,x,z);
      for (let j=from;j<to;j++) {
        const i=list[j]*3, q=list[j]*4;
        if (x<B[q] || x>B[q+1] || z<B[q+2] || z>B[q+3]) continue;
        const y=triHitY(p,s[i],s[i+1],s[i+2],x,z);
        if(y!==y)continue;
        const sw=d?.[s[i]/3]===1;
        if(level!=null && Ma(y-level)>1.4) {
          if(sw||!other)other=sw?2:1;
        } else {
          if (sw) { if (paint) paint.code = -1; return 2; }
          // Keep a single asphalt profile. Different overlapping roads
          // make the painted divider ambiguous at this sample.
          if (paint && d?.[s[i]/3] >= 10) {
            const code = d[s[i]/3];
            if (busyRoad(code)) paint.busy = true;
            paint.code = !paint.code || paint.code === code ? code : -1;
          }
          k=1;
        }
      }
    }
    return k || other || (br && bridgeSurfaceAt(x,z,1.5)!==null ? 1:0);
  }
  // At the mouth of a lane both the shared alley and a wide carriageway
  // may cover the same point. Use the actual surface, including overhangs.
  // A raised pavement wins. A flat alley decal or a zebra does not.
  // A raised island over asphalt is walkable but a poor place to
  // generate a row of trees. Planting can request the underlying lane.
  inTrafficLane(x, z, level, underWalk = false) {
    let road = -Infinity, walk = -Infinity;
    for (const cell of this._rc(x,z)) if (cell.d) {
      const {p,s,d}=cell, {B,list,from,to}=nearTris(cell,x,z);
      for (let j=from;j<to;j++) {
        const i=list[j]*3, q=list[j]*4;
        if (x<B[q] || x>B[q+1] || z<B[q+2] || z>B[q+3]) continue;
        const a = s[i], detail = d[a/3];
        if (detail < 10 && (underWalk || detail !== 1)) continue;
        const y = triHitY(p,a,s[i+1],s[i+2],x,z);
        if (!(Ma(y-level) <= 1.4)) continue;
        if (underWalk) return true;
        if (detail === 1) walk = Mx(walk,y);
        else road = Mx(road,y);
      }
    }
    return walk < road + .05;
  }
  // solids: boats and other moving things (public/traffic-ext/moving-solids.js), set once they are loaded
  onCgcLane(x, z, pad) { return onCgcLane(x, z, pad); } // for the street furniture outside the bundle
  surfaceAt(x, z, refY = Infinity, step = 1.6) { return Mx(pickY(cgcUnder(x, z, refY) ?? this._terrainAt(x, z), this.roadAt(x, z, refY + step, refY), refY), this.solids?.top(x, z, refY + step) ?? -Infinity); }
  roadCeilAt(x, z, y0, y1) {
    let best = Mn(bridgeCeilAt(x, z, y0, y1, true), this.solids?.ceil(x, z, y0, y1) ?? Infinity, this.streetDecks?.ceil(x, z, y0, y1) ?? Infinity), gh = NaN;
    this._sc(x, z, y => { const bot = y - 1.38; if (y0 < y - .35 && y1 > bot && bot < best) { if (gh !== gh) gh = this._terrainAt(x, z); if (y > gh + 1.8) best = bot; } }); return best;
  }
  addExtra(list, fixedXZ) {
    // The initial landmarks already have more than 65,535 boxes.
    // Do not pass the entire country as arguments on a mobile browser.
    const at = this.extra.length, n = list.length;
    if (n > 8192) for (let i = 0; i < n; i++) this.extra.push(list[i]);
    else this.extra.push(...list);
    if (fixedXZ === true) this._fixedXZ = { at, n, boxes: list };
  }
  removeExtra(list) {
    if (list === this._fixedXZ?.boxes) this._fixedXZ = null;
    const gone = new Set(list);
    const old = this.extra, grid = this._bg.get(old);
    this.extra = bcDrop(old.slice(), gone);
    // Short lists bypass the grid and would otherwise retain all of its previous boxes.
    if (grid && this.extra.length >= 48) {
      // Transfer ownership. An async replacement can restore the old length and both end references.
      this._bg.delete(old);
      if (this.extra.length !== old.length) grid.f = null;
      this._bg.set(this.extra, grid);
    }
    if (gone.has(this.lastRoof)) this.lastRoof = null;
  }
  // 건물 목록(청크별, extra)이 크면 32m 칸 격자(상자 + 8m)로 나눠 p가 든 칸의 건물만 본다(목록 순서 유지, 길이나 처음,끝 항목이 바뀌면 다시 만든다, 반경 3m 넘으면 전체)
  _bc(list, p, r, margin = 3) {
    if (list.length < 48 || r > margin) return list;
    let G = this._bg.get(list);
    if (!G || G.f !== list[0] || G.v !== list._v || list.length < G.n || G.l !== list[G.n - 1]) {
      if (!G?.s || G.v !== list._v || !bcSync(G, list, this._fixedXZ)) G = { n: list.length, f: list[0], l: list[list.length - 1], v: list._v, m: null };
      this._bg.set(list, G);
    } else if (G.n !== list.length) {
      // Only appended since the grid was built (landmark outlines, zones and street props arrive this way into the 11k extra list):
      // add the new boxes after the old ones, the same buckets in the same order as a rebuild
      // The tile bounds must grow even before the first bucket lookup.
      for (let q = G.n; q < list.length; q++) {
        const b = list[q];
        if (G.x0 !== undefined) {
          G.x0 = Mn(G.x0, b.x0); G.x1 = Mx(G.x1, b.x1);
          G.z0 = Mn(G.z0, b.z0); G.z1 = Mx(G.z1, b.z1);
        }
        if (G.m) bcPut(G.m, b);
      }
      if (G.s) bcKeep(G, list, G.n);
      G.n = list.length; G.l = list[list.length - 1];
    }
    if (G.x0 !== undefined && (p.x < G.x0 - r || p.x > G.x1 + r || p.z < G.z0 - r || p.z > G.z1 + r)) return NOB;
    if (!G.m) {
      this._fill(G, list, Infinity);
      if (list === this.extra) { G.s = []; bcKeep(G, list); }
    }
    return G.m.get(bcK(Mf(p.x / 32), Mf(p.z / 32))) || NOB;
  }
  // The cells of one list of walls, as far as the time goes. True when they are ready.
  _fill(G, list, end) {
    const m = G.half ||= new Map();
    for (let i = G.at | 0; i < G.n; i++) {
      if ((i & 31) === 31 && G.at !== i && performance.now() > end) { G.at = i; return false; }
      bcPut(m, list[i]);
    }
    G.m = m; G.half = null;
    return true;
  }
  // The walls of the tiles round the player, before somebody asks: the first question about a dense tile stood still for 17 to 47 ms.
  _warmWalls(end, x, z) {
    for (const list of this._buildingLists(Mf(x / CHUNK_SIZE), Mf(z / CHUNK_SIZE))) {
      const G = this._bg.get(list);
      if (G && !G.m && G.f === list[0] && G.v === list._v && list.length >= G.n && G.l === list[G.n - 1] && !this._fill(G, list, end)) return;
    }
  }
  // Keep extras first and optional street fixtures second without
  // copying all the building lists into a temporary array per probe.
  _contactList(i, props, buildings) {
    if (i === 0) return this.extra;
    if (props && i === 1) return props;
    return buildings[i - (props ? 2 : 1)];
  }
  // A single 32 m bucket can cover the entire approach. Its outlines
  // already have eight metres of padding. Long moves and tile changes
  // take the full path so adjoining buildings are never skipped.
  _flightWalls(a, b) {
    const r = .6 + .5 * Mx(Ma(b.x - a.x), Ma(b.z - a.z));
    const tx = Mf(a.x / CHUNK_SIZE), tz = Mf(a.z / CHUNK_SIZE);
    if (r > 8 || Mf(b.x / CHUNK_SIZE) !== tx || Mf(b.z / CHUNK_SIZE) !== tz) return true;
    const p = this._mid ||= {};
    p.x = (a.x + b.x) * .5;
    p.z = (a.z + b.z) * .5;
    if (nearDeckWalls(p.x, p.z, r) || this.solids?.near(p, r)) return true;
    const lists = this._buildingLists(tx, tz), props = this.propObstacles;
    for (let i = 0; i < lists.length + (props ? 2 : 1); i++) {
      for (const w of this._bc(this._contactList(i, props, lists), p, r, 8))
        if (!(w.top < Mn(a.y, b.y)) && !w.ledge && w.x0 <= p.x + r && w.x1 >= p.x - r &&
            w.z0 <= p.z + r && w.z1 >= p.z - r) return true;
    }
    return false;
  }
  // Metres of open air around a camera up to 8: the nearest building box, with 6 m above each roof for masts and tanks.
  viewRoom(p) {
    const lists = this._buildingLists(Mf(p.x / CHUNK_SIZE), Mf(p.z / CHUNK_SIZE));
    let d = 64;
    for (let i = 0; i <= lists.length; i++) for (const b of this._bc(this._contactList(i, null, lists), p, 0)) {
      const x = Mx(b.x0 - p.x, p.x - b.x1, 0), z = Mx(b.z0 - p.z, p.z - b.z1, 0), y = Mx(p.y - b.top - 6, 0);
      d = Mn(d, x * x + y * y + z * z);
    }
    return Math.sqrt(d);
  }
  // The suit travels up to 14 m at 20 Hz near the ground.
  // Check the intervening wall contacts at less than a body radius.
  // Leave integration untouched in open space. A wall removes only
  // velocity into its face, so the pilot can slide along the facade.
  slideFlight(q, target, v, dt) {
    // Cover even a 100 ms tick at FLY_TOP after a dive.
    const n = Mn(192, Math.ceil(Mh(v.x, v.z) * dt / .55));
    if (!n) return false;
    const step = dt / n, low = Mn(q.y, target.y);
    let walls = this._flightWalls(q, target), clipped = false;
    for (let i = 1; i <= n; i++) {
      q.x += v.x * step;
      q.z += v.z * step;
      if (!walls) {
        road: for (const { w } of this._rc(q.x, q.z)) {
          for (let k = 5; k < w.length; k += 8) if (low <= w[k] + .25) { walls = true; break road; }
        }
        if (!walls) continue;
      }
      const hit = this.push(q, .6, q.y + v.y * step * i, q.y);
      if (!hit) continue;
      clipped = true;
      // Packed bridge axes are rounded. Project with their actual length.
      const { nx, nz } = hit;
      const into = Mn(0, v.x * nx + v.z * nz) / (nx * nx + nz * nz || 1);
      v.x -= into * nx;
      v.z -= into * nz;
      if (v.x * v.x + v.z * v.z < 1e-10) break;
    }
    if (clipped) { target.x = q.x; target.z = q.z; }
    return clipped;
  }
  push(p, r, y = -Infinity, fromY = y, stepY = y, capY = y) {
    let hit = null; const tx = Mf(p.x / CHUNK_SIZE), tz = Mf(p.z / CHUNK_SIZE), gOnly = y === -Infinity;
    // 지하의 차체를 지상 건물 평면으로 밀지 않는다. 실제 노면의 벽과 높이가 지정된 구조물은 계속 검사한다.
    const underground = !gOnly && this.onTunnelFloor?.(p.x, p.z, y);
    const lists = this._buildingLists(tx, tz), props = this.propObstacles, k0 = props ? 2 : 1;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let li = 0; li < lists.length + k0; li++) for (const b0 of this._bc(this._contactList(li, props, lists), p, r)) {
        // 지붕 소품을 제외하는 보행 검사도 같은 격자를 공유한다.
        if (gOnly && li >= k0 && b0.bx !== undefined) continue;
        if (b0.hydrant && (p === this.impactCar || this.hydrantsDown?.has(b0.hydrant))) continue;
        if (underground && b0.bx == null && b0.rt == null) continue;
        if (p.x < b0.x0 - r || p.x > b0.x1 + r || p.z < b0.z0 - r || p.z > b0.z1 + r) continue;
        // A foot clears a low box. A landmark stair can span two risers
        // within the body radius, and a backrest rises above its seat.
        let probe = y;
        if (li < k0 && !b0._landmark && !this.streetTops?.THINGS[b0.kind]) {
          if (!b0.walkableRoof) probe = stepY;
          else if (!b0.ridge) probe = capY;
        }
        if (probe > b0.top || li < k0 && y < (b0.low ?? -Infinity) || b0.ledge || b0.bx !== undefined && y < (b0.rt ?? b0.top - 3) || probe > slopeTop(b0, p.x, p.z)) continue;
        // A descending pilot can land on a roof from above. Raised signs,
        // bridge rails and walls without a roof still use the height at contact.
        if (fromY > y && (li >= k0 && !b0.in || b0.walkableRoof) && fromY >= slopeTop(b0, p.x, p.z)) continue;
        for (const b of quadsOf(b0)) {
          const P = b.pts, n = P.length / 2; let inside = pointInPoly(p.x, p.z, P), best = Infinity, qx = 0, qz = 0;
          for (let i = 0, j = n - 1; i < n; j = i++) { segProj(p.x, p.z, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]); if (_sp[3] < best) { best = _sp[3]; qx = _sp[1]; qz = _sp[2]; } }
          if (inside || Msq(best) < r) {
            let nx = p.x - qx, nz = p.z - qz; const L = Mh(nx, nz) || 1; nx /= L; nz /= L;
            if (inside) { nx = -nx; nz = -nz; }
            if (b.in) {
              const ix = P[4] + P[6] - P[0] - P[2], iz = P[5] + P[7] - P[1] - P[3], M = Mh(ix, iz) || 1, ux = ix / M, uz = iz / M;
              if ((p.x - P[0]) * ux + (p.z - P[1]) * uz >= 0) { const s = (p.x - P[4]) * ux + (p.z - P[5]) * uz; nx = ux; nz = uz; qx = p.x - s * ux; qz = p.z - s * uz; }
            }
            p.x = qx + nx * (r + .01); p.z = qz + nz * (r + .01); hit = this._h; hit.nx = nx; hit.nz = nz; hit.b = b; moved = true;
          }
        }
      }
      if (!gOnly) {
        const bh = pushBridgeWalls(p, r, y, this._h); if (bh) { hit = bh; moved = true; }
        if (this.solids?.push(p, r, y, fromY, this._h)) { hit = this._h; moved = true; }
        for (const cl of this._rc(p.x, p.z)) for (let wi = 0, W = cl.w; wi < W.length; wi += 8) {
          if (y < W[wi + 4] - .15 || y > W[wi + 5] + .25) continue;
          const [t, cx, cz, d2] = segProj(p.x, p.z, W[wi], W[wi + 1], W[wi + 2], W[wi + 3]), rx = p.x - cx, rz = p.z - cz, d = Msq(d2);
          const nx = W[wi + 6], nz = W[wi + 7], s = rx * nx + rz * nz, mid = t > 0 && t < 1;
          if (d < r && (mid ? s >= -.17 : s > 0)) {
            const k = mid ? r + .01 - s : (r + .01 - d) / (d || 1);
            p.x += (mid ? nx : rx) * k; p.z += (mid ? nz : rz) * k; hit = this._h; hit.nx = nx; hit.nz = nz; hit.b = this._rh; moved = true;
          }
        }
      }
      if (!moved) break;
    }
    this._h.b = hit ? hit.b : null; return hit;
  }
  // 소품을 다시 놓을 때는 상자 객체도 바뀐다. 위 32m 격자의 8m 여유까지 포함한다.
  nearbyProps(p) { return this._bc(this.propObstacles || NOB,p,1); }
  // A local solid can carry a person without becoming a roof for aircraft,
  // photos or roof records. A whole zone or landmark outline is not a floor.
  standable(b, ground) {
    if (b.walkableRoof != null) return b.walkableRoof;
    const h = b.top - (b.low ?? ground);
    // A low landmark outline is often the skirt around several separate
    // treads. Leave that half metre to the authored stairs and ramps.
    if (b.name || b.in || b.ledge || b.ridge || !(h > (b._landmark ? .5 : 0) && h <= 3.5)) return false;
    if ((b.x1 - b.x0) * (b.z1 - b.z0) <= 100) return true;
    // A long, narrow rail rotated across the grid has a large bounding
    // box. Use the two diagonals to measure its actual area.
    const p = b.pts;
    return p.length === 8 && Ma((p[4] - p[0]) * (p[7] - p[3]) - (p[5] - p[1]) * (p[6] - p[2])) <= 200;
  }
  footingAt(p, ground, limit) {
    const { x, z } = p;
    if (this.onTunnelFloor?.(x, z, limit)) return -Infinity;
    let best = Mx(this.streetDecks?.top(x, z, limit) ?? -Infinity, this.parcelTop?.(x, z, limit) ?? -Infinity);
    for (let i = 0; i < 2; i++) {
      const list = i ? this.nearbyProps(p) : this._bc(this.extra, p, 0);
      for (const b of list) {
        if (b.top <= best || b.hydrant && this.hydrantsDown?.has(b.hydrant)) continue;
        // Fountain rims can overhang the collision outline of the basin.
        if (i && this.streetTops?.THINGS[b.kind]) {
          best = Mx(best, this.streetTops.footing(b, x, z, limit));
          continue;
        }
        if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || b.top > limit || b.walkableRoof === false || b.ridge || b.in || b.ledge) continue;
        if (!i && (b.underDeck && b.top < ground + .2 || !this.standable(b, ground))) continue;
        if (pointInPoly(x, z, b.pts)) best = b.top;
      }
    }
    return best;
  }
  // 땅 높이 막힘 검사(소품 자리 고르기): push(p, r)가 무언가를 밀었을지만 답한다. 첫 겹침에서 바로 끝내고 p를 옮기지 않는다
  // (push는 첫 바퀴에서 겹침이 없으면 끝나고, 있으면 그 자리에서 hit이 정해지므로 답이 같다. 버스 정류장,가로등 배치 시간의 대부분이었다)
  // A staged replacement can still have its previous solids in extra.
  // Ignore only those exact objects, never buildings or street fixtures.
  hits(p, r, props = this.propObstacles, ignoreExtra = null) {
    const lists = this._buildingLists(Mf(p.x / CHUNK_SIZE), Mf(p.z / CHUNK_SIZE)), k0 = props ? 2 : 1;
    let hit = false;
    out: for (let li = 0; li < lists.length + k0; li++) for (const b0 of this._bc(this._contactList(li, props, lists), p, r)) {
      if (p.x < b0.x0 - r || p.x > b0.x1 + r || p.z < b0.z0 - r || p.z > b0.z1 + r || li < k0 && b0.low != null || b0.ledge || b0.bx !== undefined && (li >= k0 || (b0.rt ?? b0.top - 3) > -Infinity)) continue;
      if (!li && ignoreExtra?.has(b0)) continue;
      for (const b of quadsOf(b0)) {
        const P = b.pts, n = P.length / 2;
        if (pointInPoly(p.x, p.z, P)) { hit = true; break out; }
        let best = Infinity;
        for (let i = 0, j = n - 1; i < n; j = i++) { segProj(p.x, p.z, P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1]); if (_sp[3] < best) best = _sp[3]; }
        if (Msq(best) < r) { hit = true; break out; }
      }
    }
    return hit;
  }
  // head: a building whose underside is above this height does not count (one that stands over a street).
  roofAt(x, z, y, step = .6, head = Infinity) {
    const tx = Mf(x / CHUNK_SIZE), tz = Mf(z / CHUNK_SIZE), q0 = { x, z }; let best = -Infinity; this.lastRoof = null;
    for (const list of this._buildingLists(tx, tz)) {
      for (const b of this._bc(list, q0, 0)) {
        if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || b.ledge && (y === Infinity || y + step < b.lb)) continue;
        const top = b.ledge ? Mn(b.top, b.lb + Mf((y + step - b.lb) / b.ledge) * b.ledge) : slopeTop(b, x, z);
        if (top > y + step || top <= best || b.in && y < Infinity) continue;
        for (const q of quadsOf(b)) if (pointInPoly(x, z, q.pts)) { best = top; this.lastRoof = q; break; }
      }
    }
    // Only authored roof surfaces are landable. Decorative landmark
    // hitboxes can enclose spires or open courtyards.
    for (const b of this._bc(this.extra, q0, 0)) {
      if (!b.walkableRoof || b.top <= best || b.low > head) continue;
      // A cell may hold dozens of sloped roofs. Leave room for the
      // Float32 vertices to round beyond the original bounds.
      if (x < b.x0 - .5 || x > b.x1 + .5 || z < b.z0 - .5 || z > b.z1 + .5) continue;
      const top = slopeTop(b, x, z);
      if (top > best && top <= y + step && pointInPoly(x, z, b.pts)) {
        best = top; this.lastRoof = b;
      }
    }
    return best;
  }
}

export function buildHLODMesh(scene, buf) {
  const blocks = decodeHLOD(buf);
  if (!blocks.length) return null;
  const geo = skylineBox(), mat = new THREE.MeshStandardMaterial({ roughness: .94, metalness: .04, envMapIntensity: .22 });
  if (SH?.hlod) hookM(mat, 'hlod-facade-v2', sh => { // 원거리 상자: 층,창 띠(해상 안 되면 평균 톤)로 파스텔 상자 대신 건물처럼, 밤엔 약 25% 창 불빛 카펫
    sh.uniforms.uNight = _px.uNight; sh.uniforms.uWindowRates = _px.uWindowRates;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uNight;varying vec3 vHw,vHn;varying vec2 vRoof;varying vec4 vBlock;varying vec2 vSize;').replace('#include <project_vertex>', SH.hlod[0] + '\n#include <project_vertex>');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;uniform vec4 uWindowRates;varying vec3 vHw,vHn;varying vec2 vRoof;varying vec4 vBlock;varying vec2 vSize;').replace('#include <color_fragment>', '#include <color_fragment>\n' + SH.hlod[1]).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SH.hlod[2]);
  });
  const im = Object.assign(new THREE.InstancedMesh(geo, mat, blocks.length), { frustumCulled: false });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const byC = new Map(), refs = new Uint8Array(blocks.length), hidden = new Uint32Array(blocks.length), cMsk = new Set();
  // These upright blocks only rotate about Y. Save the five variable basis
  // entries in pages of 256 slots. A free slot points to the next free one.
  // No per-building allocations when an entire district changes detail.
  const pages = [];
  let free = -1, used = 0;
  const ckOf = (tx, tz) => (tx + 32768) * 65536 + tz + 32768;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i], yaw = b.yaw || 0;
    m4.compose(p.set(b.cx, heightAt(b.cx, b.cz) - 1.5, b.cz), q.setFromAxisAngle(Y, -yaw), s.set(b.w, b.h + 1.5, b.d));
    im.setMatrixAt(i, m4);
    // Keep 12 linear blue bits and use three lower bits for the building type.
    // The skyline culler copies RGB in lockstep with each instance.
    c.setRGB(b.r / 255, b.g / 255, b.b / 255, THREE.SRGBColorSpace);
    c.b = (Math.floor(c.b * 4096) * 8 + (b.kind & 7)) / 32768;
    im.setColorAt(i, c);
    const cs = Ma(Mco(yaw)), sn = Ma(Ms(yaw)), ex = Mx(0, cs * b.w * .5 + sn * b.d * .5 - .5), ez = Mx(0, sn * b.w * .5 + cs * b.d * .5 - .5);
    for (let tx = Mf((b.cx - ex) / CHUNK_SIZE); tx <= Mf((b.cx + ex) / CHUNK_SIZE); tx++)
      for (let tz = Mf((b.cz - ez) / CHUNK_SIZE); tz <= Mf((b.cz + ez) / CHUNK_SIZE); tz++) { const ck = ckOf(tx, tz); (byC.get(ck) || byC.set(ck, []).get(ck)).push(i); }
  }
  const dirty = skylineView(scene, im, _px.uNight);
  function setChunkMasked(tx, tz, hide) {
    const ck = ckOf(tx, tz), wh = !!hide; if (wh === cMsk.has(ck)) return false;
    wh ? cMsk.add(ck) : cMsk.delete(ck);
    result.onMask?.(tx, tz, wh);
    const list = byC.get(ck); if (!list) return false;
    const arr = im.instanceMatrix.array; let ch = false;
    for (const idx of list) {
      if (wh ? refs[idx]++ : --refs[idx]) continue;
      const o = idx * 16;
      const slot = wh ? (free < 0 ? used++ : free) : hidden[idx];
      const basis = pages[slot >> 8] ||= new Float32Array(256 * 5), j = (slot & 255) * 5;
      if (wh) {
        if (free >= 0) free = basis[j];
        hidden[idx] = slot;
        basis[j] = arr[o]; basis[j+1] = arr[o+2]; basis[j+2] = arr[o+5];
        basis[j+3] = arr[o+8]; basis[j+4] = arr[o+10];
        arr[o] = arr[o+2] = arr[o+5] = arr[o+8] = arr[o+10] = 0;
      } else {
        arr[o] = basis[j]; arr[o+2] = basis[j+1]; arr[o+5] = basis[j+2];
        arr[o+8] = basis[j+3]; arr[o+10] = basis[j+4];
        basis[j] = free;
        free = slot;
      }
      dirty(idx);
      ch = true;
    }
    if (ch) im.instanceMatrix.needsUpdate = true;
    return ch;
  }
  // 블록 객체 2만 4천 개와 블록별 청크 목록(힙 약 4.5 MB)은 그린 뒤 들고 있지 않는다. 검사 도구가 읽을 때만 잠깐 다시 만든다.
  let cB = null, cC = null; const tmp = () => setTimeout(() => { cB = cC = null; }, 3e3);
  const result = {
    mesh: im, mat, setChunkMasked, isMasked: (tx, tz) => cMsk.has(ckOf(tx, tz)),
    get blocks() { if (!cB) { cB = decodeHLOD(buf); tmp(); } return cB; },
    get blockChunks() { if (!cC) { cC = Array.from({ length: refs.length }, () => []); for (const [ck, l] of byC) for (const i of l) cC[i].push(ck); tmp(); } return cC; },
  };
  return result;
}

export function createDeckSampler(loaded, committedCount) {
  const ysW = new WeakMap();
  const lnum = new Map(); let lnumK = -1;
  return function deckHeightAt(x, z, curY = Infinity, maxS = 2.8, dirX = 0, dirZ = 0, pad = 0, upper) {
    let best = -Infinity, bestD2 = Infinity, bestEnd = false;
    const lim = curY + maxS, x0 = Mf((x - 250) / CHUNK_SIZE), z0 = Mf((z - 250) / CHUNK_SIZE), x1 = Mf((x + 250) / CHUNK_SIZE), z1 = Mf((z + 250) / CHUNK_SIZE);
    // 고가(ys) 길만 청크별로 한 번 골라 두고, 길 전체 상자 밖이면 건너뛴다(차마다 매 프레임 부르므로)
    // 청크 찾기는 숫자 키 표로: 문자열 키를 차마다 매 프레임 만들던 할당을 없앰
    const lk = committedCount() + loaded.size * 100003;
    if (lk !== lnumK) { lnumK = lk; lnum.clear(); for (const e of loaded.values()) lnum.set((e.tx + 2048) * 4096 + e.tz + 2048, e); }
    for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const e = lnum.get((tx + 2048) * 4096 + tz + 2048); if (e?.lod !== 'near' || !e.rs) continue; let L = ysW.get(e.rs);
    if (!L) {
      L = e.rs.filter(s => s.ys);
      for (const s of L) {
        const r = s.w * .5 + .6;
        let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
        for (const [px, pz] of s.pts) {
          a = Mn(a, px); b = Mx(b, px); c = Mn(c, pz); d = Mx(d, pz);
        }
        s.bb = [a-r,b+r,c-r,d+r];
      }
      ysW.set(e.rs, L);
    }
    for (const s of L) {
      const B = s.bb; if (x < B[0] - pad || x > B[1] + pad || z < B[2] - pad || z > B[3] + pad) continue;
      let bd = Infinity, wy = -Infinity, end = false; const Y = s.ys, r = s.w * .5 + .6 + pad, r2 = r * r;
      // eachSeg + segProj를 풀어 씀(차마다 매 프레임: 콜백 클로저와 구조 분해 할당 없이). 청크 번호와 차량 방향을 구분한다.
      const Pp = s.pts, left = x-r, right = x+r, top = z-r, bottom = z+r;
      for (let i = 0; i + 1 < Pp.length; i++) {
        const pa = Pp[i], pb = Pp[i + 1], ax = pa[0], az = pa[1], bx = pb[0], bz = pb[1];
        if (ax < left && bx < left || ax > right && bx > right || az < top && bz < top || az > bottom && bz > bottom) continue;
        const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Mx(0, Mn(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0, ex = x - (ax + t * dx), ez = z - (az + t * dz), d2 = ex * ex + ez * ez;
        if (d2 <= r2 && (!(dirX || dirZ) || (dirX * dx + dirZ * dz) ** 2 >= .49 * L)) {
          // The wider search can reach a taller oncoming viaduct. Keep
          // both decks under the probe, but never extend a one-way road
          // against the direction of traffic into the extra search band.
          if (pad && s.o && d2 > (r-pad)**2 && dirX*dx+dirZ*dz < 0) continue;
          const y = Y[i] + (Y[i + 1] - Y[i]) * t;
          if (y <= lim && (y > wy + 2.5 || wy <= y + 2.5 && d2 < bd)) { bd = d2; wy = y; end = t === 0 || t === 1; }
        }
      }
      if (wy === -Infinity) continue;
      if (best === -Infinity) {
        best = wy; bestD2 = bd; bestEnd = end;
        continue;
      }
      // 이어진 경사로에서 다른 조각 끝점이 차폭만큼 넘어와 수평 턱을 만들지 않게 한다.
      // 같은 높이 범위(pickY의 1.4m) 안에서만 투영 거리를 비교한다.
      if ((end || bestEnd || dirX || dirZ) && Ma(wy - best) <= 1.4) {
        if (bd >= bestD2) continue;
      } else if (pickY(best, wy, curY) !== wy) continue;
      best = wy; bestD2 = bd; bestEnd = end;
    } }
    // A mid tile has the road mesh but no height samples. A nearby
    // segment's end cannot supply the changing grade beyond the seam.
    if (upper && (bestEnd || best === -Infinity)) {
      const road = upper.roadAt?.(x, z, lim);
      if (road <= lim && (best === -Infinity ? road > -1e8 : Ma(road - best) <= 1.4)) return road;
    }
    return best;
  };
}

// The renderer and the direct PC session own different chunk caches.
// Road selection, edge order and projection must be identical in both.
export function createRoadQueries(loaded) {
  // 청크 하나의 도로(roadWaysAround(청크 중심, 1)과 같은 목록, 복사 없이 원본 배열). 없으면 빈 배열
  const NOR = [], roadsOfChunk = (tx, tz, allowMissing) => {
    const e = loaded.get(chunkKey(tx, tz));
    return e?.lod === 'near' ? e.rs || NOR : allowMissing ? null : NOR;
  };
  function* roadWaysAround(x, z, r) {
    const [x0, z0] = chunkCoords(x - r, z - r), [x1, z1] = chunkCoords(x + r, z + r);
    for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) { const e = loaded.get(chunkKey(tx, tz)); if (e?.lod === 'near' && e.rs) yield* e.rs; }
  }
  const eachSeg = (P, x, z, r, fn) => {
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1];
      if (Mn(ax, bx) <= x + r && Mx(ax, bx) >= x - r && Mn(az, bz) <= z + r && Mx(az, bz) >= z - r) fn(ax, az, bx, bz, i);
    }
  };
  // Geometry is immutable for the lifetime of a road list. Ways may extend
  // across tile edges, so reject on their actual bounds, never the tile grid.
  const bounds = new WeakMap();
  function roadBounds(roads) {
    const box = new Float64Array(4 + 4 * roads.length);
    box[0] = box[2] = Infinity; box[1] = box[3] = -Infinity;
    for (let i = 0; i < roads.length; i++) {
      if (!(roads[i].c <= 5)) continue;
      const points = roads[i].pts, j = 4 + i * 4;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const p of points) {
        x0 = Mn(x0, p[0]); x1 = Mx(x1, p[0]);
        z0 = Mn(z0, p[1]); z1 = Mx(z1, p[1]);
      }
      box[j] = x0; box[j + 1] = x1; box[j + 2] = z0; box[j + 3] = z1;
      box[0] = Mn(box[0], x0); box[1] = Mx(box[1], x1);
      box[2] = Mn(box[2], z0); box[3] = Mx(box[3], z1);
    }
    bounds.set(roads, box);
    return box;
  }
  const outside = (b, i, x, z, d) => b[i] > x + d || b[i + 1] < x - d || b[i + 2] > z + d || b[i + 3] < z - d;
  function nearestRoad(x, z, maxD = 80) {
    const [tx, tz] = chunkCoords(x, z);
    let bd = maxD, winner, cx, cz, dx, dz, length;
    // Keep n3 and segment order for ties. Only allocate the winning result,
    // not a closure per way or an object for every improving projection.
    for (let iz = -1; iz <= 1; iz++) for (let ix = -1; ix <= 1; ix++) {
      const roads = loaded.get(chunkKey(tx + ix, tz + iz))?.rs;
      if (!roads?.length) continue;
      const box = bounds.get(roads) || roadBounds(roads);
      if (outside(box, 0, x, z, bd)) continue;
      for (let i = 0; i < roads.length; i++) {
        const road = roads[i];
        if (!(road.c <= 5) || outside(box, 4 + i * 4, x, z, bd)) continue;
        const pts = road.pts;
        for (let j = 1; j < pts.length; j++) {
          const a = pts[j - 1], b = pts[j];
          if (Mn(a[0], b[0]) > x + bd || Mx(a[0], b[0]) < x - bd ||
              Mn(a[1], b[1]) > z + bd || Mx(a[1], b[1]) < z - bd) continue;
          const p = segProj(x, z, a[0], a[1], b[0], b[1]), d = Msq(p[3]);
          if (d < bd) {
            bd = d; winner = road; cx = p[1]; cz = p[2]; length = p[4];
            dx = b[0] - a[0]; dz = b[1] - a[1];
          }
        }
      }
    }
    if (!winner) return null;
    const l = Msq(length) || 1;
    return { x: cx, z: cz, dx: dx / l, dz: dz / l, w: winner.w };
  }
  function roadSegsAround(x, z, maxR = 80, maxC = 5) {
    const out = [];
    for (const s of roadWaysAround(x, z, maxR)) if (s.c <= maxC) eachSeg(s.pts, x, z, maxR, (ax, az, bx, bz) => out.push({ c: s.c, w: s.w, ax, az, bx, bz }));
    return out;
  }
  return { roadsOfChunk, roadWaysAround, nearestRoad, roadSegsAround };
}

// Prepares a tile a slice at a time until the deadline. A tile whose last slice ends after it.late waits for the next frame, whose
// share is still whole, because showing it costs more than a slice.
export function resumeCommit(it, deadline, now = () => performance.now()) {
  if (it.ready) return it.ready;
  let step;
  do step = it.prep.next(); while (!step.done && now() < deadline);
  if (!step.done || deadline === Infinity || now() < it.late) return step;
  it.ready = step;
  return { done: false };
}

// Where each chunk and DEM job waits, for a test that finds one still in
// flight. Chunk stages live on the job's own in-flight entry. DEM entries
// are bare tokens, so their stages sit beside them and only for the live
// token: drop() whenever the entry goes.
export function jobStages(inFl, tInFl, now = () => performance.now()) {
  const dems = new Map();
  return {
    chunk(k, tok, s) { const f = inFl.get(k); if (f?.tok === tok) { f.s = s; f.at = now(); } },
    dem(k, tok, s) { if (tInFl.get(k) === tok) dems.set(k, [s, tok, now()]); },
    drop: k => dems.delete(k),
    get size() { return dems.size; },
    list() {
      const t = now(), sec = a => a == null ? null : +((t - a) / 1e3).toFixed(1);
      return [...[...inFl].map(([k, f]) => ({ k, lod: f.lod, imm: !!f.imm, stage: f.s || 'queued', sec: sec(f.at) })),
        ...[...tInFl].map(([k, tok]) => { const d = dems.get(k), live = d?.[1] === tok; return { k, dem: 1, stage: live ? d[0] : 'queued', sec: live ? sec(d[2]) : null }; })];
    },
  };
}

export function createChunkStreamer(scene, manifest, overviewBuf, hlodBuf, zeroHitch = null, msaa = false, multi = false) {
  const UI = SH.ui, SS = UI.stS, NM = SS.nm;
  const root = Object.assign(new THREE.Group(), { name: NM[1] }), tGrp = Object.assign(new THREE.Group(), { name: NM[2] });
  scene.add(root, tGrp);
  const terrainMat = mkTerrMat(), lakeMat = mkLakeMat(), seoulLakeY = new Map();
  buildCgcMeshes(root, lakeMat, _px.uNight, _px.uTime);
  const stn = SEOUL_HERO_LANDMARKS.find(l => l.id === NM[3]), stnO = new THREE.Vector2((stn.lon - SEOUL_ORIGIN.lon) * SEOUL_ORIGIN.kx, (SEOUL_ORIGIN.lat - stn.lat) * SEOUL_ORIGIN.kz);
  // 지면은 불투명 패스에서 도로 뒤(ro 1, 셸 풀 페이지가 이어받음), 원거리 개관 지형은 그 뒤(renderOrder 2)에 그려
  // 가려질 픽셀을 조기 깊이 테스트로 버린다. 결과 화면은 같고 겹쳐 그리기만 준다(강남 GPU 프레임 약 19% 감소).
  terrainMat.userData.ro = 1;
  const plazaMat = terrainMat.clone();
  installTerrainHooks(terrainMat);

  const szn = treeSeason(), pTex = folTex(1, szn), lTex = folTex(0, szn), fT = [pTex, lTex];
  const mats = Object.fromEntries(Object.entries(UI.mats).map(([k, d]) => [k, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: d.r, metalness: d.mt, envMapIntensity: d.ev,
    ...(d.m && { map: recipeTex(d.m) }), ...(d.em && { emissiveMap: recipeTex(d.em), emissive: new THREE.Color(d.e), emissiveIntensity: d.ei }),
    ...(d.ns && { normalScale: new THREE.Vector2(d.ns, d.ns) }), ...(d.po && roadDepth),
    ...(d.c != null && { color: d.c }), ...(d.tx != null && { map: fT[d.tx], alphaTest: d.at, side: THREE.DoubleSide }),
  })]));
  // Shade expensive shell walls after opaque street detail has written
  // depth. Cutaway blends the walls with the shop and glass in normal order.
  mats.wall.userData.ro = 1;
  function setWallCutaway(on) {
    const order = on ? 0 : 1;
    mats.wall.userData.ro = order;
    if (shell) for (const pool of shell.pools.values()) {
      if (pool.mat === mats.wall) for (const { m } of pool.pages) m.renderOrder = order;
    }
  }
  { const tt = seasonTint(treeSeason()); mats.tree1.color.setRGB(tt[0], tt[1], tt[2]); } // 활엽 가로수 철 색 (치는 비용 없음: 재질 색 하나)
  const [r01W, r01R] = UI.r01.map(s => Object.fromEntries(s.split(',').map(k => [k, { value: k[0] === 'u' ? 0 : null }])));
  // Bits of the 32 m cells whose window openings public/props-ext/facade-relief.js fills with real parts.
  const uRelief = { value: new Uint32Array(8) }, uReliefAt = { value: new THREE.Vector2() };
  const wallLight = { ...facade, uRelief, uReliefAt, tR01BrickA: {
    get value() { return cityLight.uCladding.value ? cityLight.uBlock.value : r01W.tR01BrickA.value; }
  } };
  // Pavement is a separate mesh from terrain. Share the near stair
  // aperture with it, without cutting through a road on another level.
  const metroOpening=new Float32Array(8);
  const uS = [{ uRS: { value: new THREE.Vector2(.5, 1) }, uRD: { value: .72 } }, r01W, null, r01R];
  for (const [mk, ck, ui, vp, vh, fk, t4] of UI.hk) hookM(mats[mk], ck, (s, renderer) => {
    Object.assign(s.uniforms, uS[ui], _px, mk === 'wall' ? wallLight : mk === 'road' ? null : glazing);
    s.vertexShader = vp === 'r01v' ? pFrag(s.vertexShader, SH?.misc?.r01v) : wvV(s.vertexShader, vp, vh || undefined);
    if (mk === 'shop') s.vertexShader = pFrag(s.vertexShader, [
      ['common', 'flat varying highp int vShopState;'],
      ['color_vertex', '#ifdef USE_COLOR\nvShopState = color.r >= 2. ? floatBitsToInt(color.r) : 0;\n#else\nvShopState = 0;\n#endif'],
    ]);
    if (mk === 'wall' || globalThis.__koopLite?.plain) s.vertexShader = worldVertices(s.vertexShader);
    if (vh === 'rd') s.vertexShader = pFrag(s.vertexShader, [['common', SH.misc.gl[4]], ['worldpos_vertex', SH.misc.gl[5]]]);
    s.fragmentShader = pFrag(s.fragmentShader, SH?.[fk]); if (t4) t45Uv(s);
    if (mk === 'road') {
      s.uniforms.uPlough = ploughPaths;
      s.uniforms.uMetroOpening={value:metroOpening};
      s.fragmentShader=pFrag(s.fragmentShader,[['common','uniform vec4 uMetroOpening[2];'],
        ['color_fragment', `if(uMetroOpening[1].x>0.) {
          vec4 a=uMetroOpening[0], b=uMetroOpening[1];
          vec2 d=vR01W.xz-a.xy;
          if(abs(vR01W.y-b.z)<.8 && abs(dot(d,a.zw))<b.x && abs(dot(d,vec2(-a.w,a.z)))<b.y) discard;
        }`]]);
    }
    if (fk === 'wall' || fk === 'px') useRooms(s, renderer);
    softenHighlights(s, fk);
    streetLight(s);
  });
  // 잎 덩어리는 바람에 휘고 흔들린다 (tree-wind.js, uWind는 2초마다 실황 바람에서)
  // 바람에 휨 + 눈 덮임 + 벚꽃(활엽만)
  // Three passes the renderer as the second argument to a direct material hook.
  const swayV = (s, broadleaf) => {
    const bl = broadleaf === true;
    Object.assign(s.uniforms, SWAY_U, { uSnow: _px.uSnow });
    s.vertexShader = pFrag(s.vertexShader, [['common', SWAY_HEAD + 'varying float vSnUp;' + (bl ? 'varying float vCh;' : '')], ['begin_vertex', SWAY_GLSL + '\n' + SNOW_V + (bl ? '\n' + BLOOM_V : '')]]);
    s.fragmentShader = pFrag(s.fragmentShader, [['common', 'uniform float uSnow;varying float vSnUp;' + (bl ? 'uniform float uBloom,uChShare,uAut;varying float vCh;' : '')], ['color_fragment', SNOW_F + (bl ? BLOOM_F : '')]]);
    s.uniforms.uSnowL = SG_U.uSnowL;
    snowLineTrees(s);
    if (!bl) s.fragmentShader = s.fragmentShader.replace(...SNOW_PINE);
  };
  SWAY_U.uChShare.value = CHERRY_SHARE;
  const lampV = s => { s.uniforms.uLamp = treeLamps; s.uniforms.uTreeNear = treeNear; s.vertexShader = pFrag(s.vertexShader, SH?.misc?.lamp?.[0]); s.fragmentShader = pFrag(s.fragmentShader, SH?.misc?.lamp?.[1]); };
  // Walkers and vehicles take the same lamps, weighed by the surface normal.
  // A shader table cached from before this patch leaves them as they were. An avatar is also drawn
  // in the studio, away from any street: there (street) the light only counts in the tone-mapped view.
  const lampBody = (s, street) => { const v = SH?.misc?.lampBody; if (!v) return; s.uniforms.uLamp = treeLamps; s.vertexShader = pFrag(s.vertexShader, v[0]); s.fragmentShader = pFrag(s.fragmentShader, street ? v[1].map(([k, c], i) => [k, i ? `#ifdef TONE_MAPPING\n${c}\n#endif` : c]) : v[1]); };
  [mats.tree0, mats.tree1].forEach((m, i) => hookM(m, UI.hk2[0] + (i ? '-sway-bl' : '-sway'), s => { s.uniforms.uNight = _px.uNight; s.uniforms.uWet = _px.uWet; s.fragmentShader = pFrag(s.fragmentShader, SH?.misc?.fol); swayV(s, i === 1); lampV(s); }));
  hookM(mats.trunk, 'bark-grain', s => { s.vertexShader = pFrag(s.vertexShader, SH.misc.barkV); s.uniforms.uSnow = _px.uSnow; s.fragmentShader = pFrag(pFrag(s.fragmentShader, [['common', 'uniform float uSnow;'], ['normal_fragment_maps', SNOW_BARK]]), SH.misc.bark); lampV(s); }); if (szn.k === 'bare') mats.tree1.defines.LAMP_K = '2.5';
  // 겨울 잔가지: 알파 테스트는 밉에서 옅어진 1 px 가지를 통째로 버려, 잎 진 가로수의 잔가지가 점으로 끊겨 보였다.
  // 화면에 MSAA가 있으면 알파를 덮는 비율로 써서(alpha to coverage) 옅은 가지도 이어지게 그린다. 잎 달린 철과 소나무, MSAA 없는 화면은 예전 그대로.
  // A twig card seen from its edge, or a small one far away, blurs into a solid blade: the edge view fades out, small cards are thickened later than leaves
  // and stay see-through, in the grey-brown of bare crowns. Leaf light through a twig would make them yellow.
  if (msaa && szn.k === 'bare') {
    const m = mats.tree1, sway = m.onBeforeCompile; m.alphaToCoverage = true;
    hookM(m, UI.hk2[0] + '-sway-bl-twig', s => {
      sway(s); s.uniforms.uTwigCut = cityLight.uTwigCut;
      s.fragmentShader = 'uniform float uTwigCut;\n' + s.fragmentShader
        .replace('if(uSnow+uSnowL.y>0.){', 'float away=smoothstep(.06,.15,length(fwidth(vMapUv)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.117,.097),.85*away);\nif(uSnow+uSnowL.y>0.){')
        .replace('float thin=', 'float thin=(1.-away)*')
        .replace('+2.2*smoothstep(.012,.05,shrunk)', '+(uTwigCut>0.?0.:2.2)*smoothstep(.03,.1,shrunk)')
        .replace('#include <alphatest_fragment>', 'vec2 cu=dFdx(vMapUv),cv=dFdy(vMapUv);float facing=smoothstep(.1,.6,2.*abs(cu.x*cv.y-cu.y*cv.x)/max(dot(cu,cu)+dot(cv,cv),1e-12));\ndiffuseColor.a=clamp((diffuseColor.a*facing-.04)*2.4,0.,uTwigCut>0.?1.:1.-.45*away);if(diffuseColor.a<=uTwigCut)discard;');
    });
  }
  hookM(plazaMat, UI.hk2[1], s => { Object.assign(s.uniforms, r01R, _px, { uPlazaOrigin: { value: stnO } }); pTerr(s, ...(SH?.plaza || [])); });
  [mats.wall, mats.shop, mats.road, mats.glass, mats.tree0, mats.tree1, mats.trunk, plazaMat].forEach(keepHook);

  // One sampler for two maps of the city: where small buildings stand by day (alpha only, 1 MB), its lights from dusk.
  let nightMap, nightTex, townTex, cityNight = 0;
  const cityMap = () => { const day = townTex && !cityNight; uTown.value[3] = +!!day; _px.tSeoulNight.value = day ? townTex : nightTex || null; tSeoulNight.value = nightTex || null; };
  const pbrTexs = [pTex, lTex]; pbrTexs.forEach(t => zeroHitch?.initTexture?.(t));
  const pbrP = installPbrTextures({
    ui: UI, load: loadPbr, mats, uniforms: [r01W, r01R], street, normalMap: NM[8],
    register(t) { pbrTexs.push(t); zeroHitch?.initTexture?.(t); }
  });

  const tGeos = Object.fromEntries(UI.tGeo.map(([k, sp, a, b, c, d, e, ty, r, gv, bv]) => [k, colGeo((sp ? new THREE.SphereGeometry(a, b, c) : new THREE.CylinderGeometry(a, b, c, d, e)).translate(0, ty, 0), r, gv, bv, 0, 1)]));
  for (const k of ['gink', 'plan', 'chry']) { tGeos[k + 'C'] = tGeos.zelkC; tGeos[k + 'T'] = tGeos.zelkT; }
  tGeos.farC = midTreeGeometry();
  tGeos.farZ = midTreeGeometry('zelkova');
  tGeos.farG = midTreeGeometry('ginkgo');
  // Measured now, while the vertices are in memory. Whoever asks for the box of a tree later (the street obstacles of carjack.js
  // tell trunks by it) would otherwise have the card hand the vertices back, which holds the frame until the card has caught up.
  for (const g of new Set(Object.values(tGeos))) g.computeBoundingBox();
  // Distant crowns have a picture of their own, whole and round. The branch cards of the near trees read as one giant leaf each from afar.
  const cTex = crownMap(mkCv, szn.k === 'bare');
  pbrTexs.push(cTex); zeroHitch?.initTexture?.(cTex);
  const farBare = msaa && szn.k === 'bare';
  // V zero marks the trunk. Keep it opaque and independent of the leaf atlas, season tint, blossom and autumn colour.
  const SNOW_AT = 'if(uSnow+uSnowL.y>0.){', farBark = 'if(vMapUv.y==0.)diffuseColor=vec4(vColor.rgb*(1.-.45*min(1.,1.5*uSnow)),1.);\n';
  mats.far = hookM(new THREE.MeshLambertMaterial({ vertexColors: true, map: cTex, alphaTest: .2 }), 'far-tree-sway', s => {
    swayV(s); sprayVertices(s, _px.uNight);
    s.fragmentShader = s.fragmentShader.replace(SNOW_AT, PINE_F + SNOW_AT).replace('#include <alphatest_fragment>', farBark + '#include <alphatest_fragment>');
  });
  mats.farLeaf = hookM(new THREE.MeshLambertMaterial({ vertexColors: true, map: cTex, alphaTest: .2 }), 'far-tree-leaf', s => {
    swayV(s, true); sprayVertices(s, szn.k !== 'bare' && _px.uNight);
    // Cherries among them blossom in April. Their autumn red is part of the mix in LEAF_F.
    s.fragmentShader = s.fragmentShader.replace(SNOW_AT, (szn.k === 'bare' ? 'vec4 raw0=texture2D(map,vMapUv);' + TWIG_F : LEAF_F) + SNOW_AT)
      .replace(BLOOM_F, BLOOM_F.slice(0, BLOOM_F.indexOf(';') + 1))
      // Twigs seen from afar are a thin grey-brown haze, not a black clump.
      .replace('#include <alphatest_fragment>', farBark + (farBare ? 'diffuseColor.a=clamp((diffuseColor.a-.03)*1.9,0.,.72);if(vMapUv.y==0.)diffuseColor.a=1.;if(diffuseColor.a<=uTwigCut*1.25)discard;' : '#include <alphatest_fragment>'));
    if (farBare) { s.uniforms.uTwigCut = cityLight.uTwigCut; s.fragmentShader = 'uniform float uTwigCut;\n' + s.fragmentShader; }
  });
  if (farBare) mats.farLeaf.alphaToCoverage = true;
  mats.farLeaf.color = mats.tree1.color; mats.trunk.userData.near = treeNear; mats.trunk.userData.season = () => szn;
  const tSwap = []; let tGlbDone = false;
  const tGlbP = Promise.all(SS.tr.map(n => loadGlbGeometries(assetUrl(`${NM[5]}${n}.glb?v=2`)).catch(() => null))).then(glbs => {
    // Taper, fluted roots and species-specific UVs are baked together.
    const old = new Set(), sw = (sl, g) => g && (tGeos[sl] && old.add(tGeos[sl]), g.boundingBox || g.computeBoundingBox(), tGeos[sl] = g);
    glbs.forEach((g, i) => {
      if (!g?.Canopy || !g?.Trunk) return;
      const k = SS.tk[i];
      // The centre and tips of each nine-vertex spray bend in opposite
      // directions. Do this once on load, without per-frame vertex noise.
      if (k !== 'pine') {
        const { position: p, uv } = g.Canopy.attributes;
        for (let j = 0; j < p.count; j++) {
          const u = (uv.getX(j) % .5) * 4 - 1, v = uv.getY(j) * 2 - 1;
          const twist = Ms(p.getX(j)*14 + p.getZ(j)*11);
          p.setY(j, p.getY(j) + .021*u*v*twist - .012*(u*u+v*v));
        }
        g.Canopy.computeBoundingSphere();
      }
      for (const s of k === 'zelk' ? [k, 'plan', 'chry'] : [k]) { sw(s + 'C', g.Canopy); sw(s + 'T', g.Trunk); }
    });
    tGlbDone = true; for (const { im, sl } of tSwap) if (im && tGeos[sl]) im.geometry = tGeos[sl]; tSwap.length = 0;
    const live = new Set(Object.values(tGeos)); for (const g of old) if (!live.has(g)) g.dispose();
  }).catch(() => { tGlbDone = true; tSwap.length = 0; });

  const hlod = hlodBuf ? buildHLODMesh(scene, hlodBuf) : null;
  if (hlod) hlod.onMask = townTile, setTimeout(() => loadPbr('textures/seoul-town.webp', false, 1).then(t => {
    if (!t) return;
    t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1;
    townTex = t; pbrTexs.push(t); zeroHitch?.initTexture?.(t); cityMap();
  }), 6e3);
  // Two city builders on phones for the first tiles, then builder-rest.js decides. Four finished no sooner and took 300 MB more while loading.
  const poolSize = SMALL || globalThis.__koopLean ? 2 : Mx(2, Mn(4, navigator.hardwareConcurrency || 2)), workers = [], pendingJobs = new Map(); let nextJobId = 1;

  const initSource = early?.data || loadWorkerData(assetUrl);

  let init; // what every builder is told first
  const builder = () => {
    const sl = { w: early?.builders.pop() || newBuilder(), busy: 0, done: 0 };
    // The start waits for the builders. One that could not load its files (a dropped line) or says nothing for 40 s
    // is replaced, up to four times.
    sl.ready = new Promise(res => {
      let n = 0;
      const watch = w => {
        const on = e => { if (e.type === 'error') { off(); again(w, e.message); } else if (e.data?.type === 'ready') { off(); res(); } };
        const late = setTimeout(() => { off(); again(w, 'no answer'); }, 4e4 * (n + 1));
        const off = () => { clearTimeout(late); w.removeEventListener('message', on); w.removeEventListener('error', on); };
        w.addEventListener('message', on); w.addEventListener('error', on); listen(w);
      };
      const again = (w, why) => {
        console.warn('[city builder]', why || 'not loaded');
        if (++n > 4) return;
        w.terminate(); setTimeout(() => { watch(sl.w = newBuilder()); if (init) sl.w.postMessage(init); }, 400 * n);
      };
      watch(sl.w);
    });
    function listen(w) { w.addEventListener('message', e => {
      const m = e.data; if (m.type !== 'built' && m.type !== 'error') return;
      sl.busy = Mx(0, sl.busy - 1); sl.done++; const j = pendingJobs.get(m.id);
      if (j) { pendingJobs.delete(m.id); m.type === 'error' ? j.reject(Error(m.message)) : j.resolve(m); }
      pumpQ();
    }); }
    if (init) sl.w.postMessage(init);
    return sl;
  };
  for (let i = 0; i < poolSize; i++) workers.push(builder());
  const hanB = getWorkerBridges();
  let communityData = null, commSignsMap = new Map(), signFaces, treeClearC = [];
  const O = SEOUL_ORIGIN, toX = lo => (lo - O.lon) * O.kx, toZ = la => (O.lat - la) * O.kz;
  const lmEx = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const zPolys = (manifest.zones || []).map(z => z.poly).filter(p => p?.length >= 6);
  // shopsAt only needs a readiness signal. Do not pin the source rows in
  // its closure after the packed restart message and main map are ready.
  const initDataP = initSource.then(data => {
    const { signFaces: faces, treeClear, community, commSigns } = data;
    signFaces = faces;
    communityData = community; if (commSigns) commSignsMap = commSigns;
    treeClearC = (treeClear || []).map(([x, z, r2, run]) => [x, z, Msq(r2), run]); bvCmt = -1;
    init = chunkInit(manifest,document.baseURI,overviewBuf ? OV : null,hanB,data);
    init.ready = shell?.ready; // builders finish tiles for the shared buffers (public/lib/tile-ready.js)
    workers.forEach(sl => sl.w.postMessage(init));
  });
  const workersReady = Promise.all(workers.map(sl => sl.ready));
  // Counted from the end of the first tiles: before them the builders are ready long before their first job.
  let rested = !SMALL;
  const rest = () => { if (!rested) rested = true, restBuilders(workers, builder, () => !pendingJobs.size && !cQ.length && !tQ.length); };

  const loaded = new Map(), rawC = new Map(), inFl = new Map(), cQ = [];
  const { roadsOfChunk, roadWaysAround, nearestRoad, roadSegsAround } = createRoadQueries(loaded);
  const tSet = new Set(manifest.terrain?.tiles || []), tKeys = new Map(), cKeys = new Map();
  for (const k of tSet) { const c = k.indexOf(','); tKeys.set(tKey(+k.slice(0, c), +k.slice(c + 1)), k); }
  for (const k in manifest.chunks) { const { tx, tz } = manifest.chunks[k]; cKeys.set(cKey(tx, tz), k); }
  const tTpl = manifest.terrain?.template || NM[4] + NM[6];
  const tRawC = new Map(), tFetch = new Map(), tLoaded = new Map(), tInFl = new Map(), tFast = new Set(), tQ = [], ctrls = new Map(), cmtQ = [], signQ = new Map(), signC = new Map();
  let sgRev = 0, flTok = 1, ctrlId = 1, abF = 0, spLbl = null, lCmt = 0, totCmt = 0, lPX = 0, lPZ = 0, hasP = false, lSpd = 0, lAlt = 0, lCam = null, totBF = 0, shEn = true, sgI = .08, actJ = 0, pDets = 0, lUpT = -1, cmtNx = false, upSer = 0;
  // P: 0:lCMs, 1:mCMs, 2:ovBF, 3:skFS, 4:mUpB, 5:cmtF, 6:defB, 7:dispI, 8:ovCM, 9:cMsN
  const P = new Float64Array(10), MAX_UP = 1572864, cMsRing = new Float32Array(1024), _cDir = new THREE.Vector3(), collider = new ChunkCollider(), MAX_J = poolSize * 2, pins = new Set(), pDisp = [];
  let fields;
  const airData = import(/* @vite-ignore */ new URL('airports/runtime.js',document.baseURI).href)
    .then(m => {
      fields = m.airfields(THREE,scene,collider);
      pavementLevel = fields.pavementLevel;
    }).catch(console.warn);
  // Buildings whose tile is waiting for its upload, or hidden, hide nothing yet.
  const horizon = createHorizon(() => {
    const out = [collider.extra];
    if (root.visible) for (const [k, list] of collider.byChunk) { const e = loaded.get(k); if (e && !e.waiting && e.group?.visible) out.push(list); }
    return out;
  }, heightAt);
  const QS = globalThis.location?.search || '', shell = /[?&]pool=0/.test(QS) ? null : createShellPool(root, scene, presentTiles, () => isFast(), horizon);
  // Match the shops in the published generation, after a staged upload.
  const spill = createShopSpill(loaded), before = scene.onBeforeRender;
  _px.uShopEdge = { value: spill.value };
  scene.onBeforeRender = function (renderer, target, camera, ...args) {
    const result = before?.call(this, renderer, target, camera, ...args);
    if (camera?.matrixWorld?.elements) {
      // A tile with no uploads left can change after the simulation packed
      // the trees. Staged uploads already repacked them in presentTiles.
      if (treeDirty) packTrees(camera);
      spill.update(camera, _px.uNight.value, _px.uWindowRates.value[3], shEn ? SHOP_EDGES : 4);
    }
    return result;
  };
  const ROAD_PACK = [...TILE, 'packed', 'verge'];
  const shellFree = g => {
    for (const h of g.userData.shell || []) h.p ? detachTrees(h) : shell.free(h);
    const was = g.userData.roadWas; // after this call the tile's shapes are disposed: then nothing reads the road arrays it replaced
    if (was) { g.userData.roadWas = null; queueMicrotask(() => drop(was, ROAD_PACK)); }
  };
  const ARCH_ON = /[?&]arch=1/.test(QS), archC = new Map();
  // streamer.korea = krPublic(krMod) (서울 밖 '서울' 상호 없는 buildChunk, BLDG-D 92), krMod가 바뀌면 다시 만듦
  let krPub = null, krPubOf = null;
  let archD = false, archM = null, krMod = null, krProm = null, lGFill = 0, lodCfg = UI.lods.high;
  const archP = ARCH_ON && import('./arch-instancing.js').then(m => m.loadArchPool().then(() => m)).then(m => (archM = m.createArchPool({ root, mats, assetUrl, heightAt, shadows: () => shEn }))).catch(() => null);
  const baseP = import(/* @vite-ignore */ new URL('traffic-ext/base-rows.js', document.baseURI).href).then(m => m.seoulFit(assetUrl('data/base-buildings/seoul.json'))).catch(() => null);
  // After the phone's browser closed the page (index.html, koop.lean) the city is held in a smaller circle, whatever the preset.
  // UI.lods.low is changed in place, since other code compares with it. The far city (HLOD) covers the rest.
  // Fast flight (rushT: since when) is where a phone's memory is highest, so there it goes one step lighter, before a first closing.
  // Not two: at .62 blocks 500 m away lose their windows. That is left to phones that were closed once (.62: 113 MB less at the
  // highest, .8: 41, within the noise; three runs each, Chrome in the cloud, 2026-12-25).
  let rushT = 0;
  const low = { ...UI.lods.low }, leanCfg = () => {
    const n = Mn(2, (globalThis.__koopLean | 0) + (rushT < 0)), f = [1, .8, .62][n], c = UI.lods.low;
    c.nearR = low.nearR * f; c.midR = low.midR * f; c.evictR = c.midR + 450 + 50 * !n; c.cap = low.cap * f | 0;
    return n ? c : null;
  };
  lodCfg = leanCfg() || lodCfg;
  const archSet = (k, a) => { if (a?.length ? archC.set(k, a) : archC.delete(k)) archD = true; };
  const krMetas = new Map(), nearKr = (x, z) => !G || x < G.x0 + 2600 || x > G.x0 + (G.nx - 1) * G.cell - 2600 || z < G.z0 + 2600 || z > G.z0 + (G.nz - 1) * G.cell - 2600
    // 서울 경계가 사각형이 아니라 안쪽 경계(강동, 광명, 부천 쪽)에서도 1.4 km 안에 서울 밖 칸이 있으면 전국 도로,지형을 켠다 (경계에서 도로가 끊겨 보이던 것)
    || [[1400, 0], [-1400, 0], [0, 1400], [0, -1400], [1000, 1000], [-1000, 1000], [1000, -1000], [-1000, -1000]].some(([a, b]) => !cKeys.has(cKey(Mf((x + a) / 500), Mf((z + b) / 500))));
  const getMeta = (tx, tz) => {
    let k = cKeys.get(cKey(tx, tz)), meta = k !== undefined ? manifest.chunks[k] : null;
    if (!meta && krMod?.hasLandChunk(tx, tz)) { k = chunkKey(tx, tz); meta = krMetas.get(k) || krMetas.set(k, { tx, tz, kr: 1, sFile: 1 }).get(k); }
    return meta ? [k, meta] : null;
  };
  const enableKorea = () => krMod ? Promise.resolve(krMod) : (krProm ||= import('./lazy-entry.js').then(async ({ loadKoreaStream }) => {
    const { createKoreaStreamer } = await loadKoreaStream();
    const k = createKoreaStreamer({ scene, manifest, assetUrl, lakeMat, multi, seoulOv: OV, seoulTile:(x,z)=>{
      const key=terrainTileKey(x,z);
      return tSet.has(key) && (tDataC.get(key) || fetchTRaw(x,z,false).then(b=>b && cacheTD(key,b)));
    }, terrainDetailInstaller: installTerrainDetail, onWorldChange });
    k.setGroundFill(lGFill); await k.readyP; _kr = krMod = k; k.setGroundFill(lGFill); lUpT = -1; return k;
  }).catch(e => { krProm = null; throw e; }));

  const cMid = t => (t + .5) * CHUNK_SIZE, tMid = t => (t + .5) * TERRAIN_TILE_SIZE, isFast = () => lSpd > 28 || lAlt > 90;
  const distL = (x, z) => Mh(x - lPX, z - lPZ), isPin = (cx, cz, r) => { for (const p of pins) if (Mh(cx - p.x, cz - p.z) <= r) return true; return false; };
  const farUnp = (cx, cz, r) => distL(cx, cz) > r && !isPin(cx, cz, r);
  const withCtrl = async (cx, cz, ab, fn) => {
    if (!ab) return fn(undefined);
    const id = ctrlId++, ctrl = new AbortController(); ctrls.set(id, { ctrl, cx, cz });
    try { return await fn(ctrl.signal); } finally { ctrls.delete(id); }
  };
  // 길 중간 실제 횡단보도(OSM, scripts/build-seoul-crossings.mjs): 청크별 [판 시작점 x, z, ux, uz, 반폭, 등급]을 워커에 넘긴다
  // 어린이보호구역 근사 사각형(public/data/school-zones.json, scripts/build-school-zones.mjs): 플레이어 가까운 12곳만 도로 셰이더 uSZ로
  // Crossings in school zones are painted yellow since July 2023, on repainting: Seoul did 40 more in 2025 (mediahub.seoul.go.kr/archives/2013448).
  // Which schools have them is not public: six zones in ten (estimate), all crossings of a zone alike.
  const yellowZone = z => +(Ma(Math.round(z[0] * 3 + z[1] * 7)) % 10 < 6);
  let szA = [], szX = 1e9, szZ = 0; fetch(assetUrl('data/school-zones.json')).then(r => r.json()).then(a => { szA = a; }, () => {});
  const noXw = [];
  const seoulPack = tileFiles(1, async (_, signal) => {
    const first = await firstFile('data/seoul-crossings.bin');
    if (first) return decodeSeoulCrossings(first);
    const response = await fetch(assetUrl('data/seoul-crossings.bin'), { signal });
    if (!response.ok) throw Error('Crossings unavailable');
    return decodeSeoulCrossings(await response.arrayBuffer());
  });
  void seoulPack();
  const seoulAt = async (tx, tz) => {
    const map = await seoulPack();
    return map ? map.get(tx + ',' + tz) || noXw : null;
  };
  const tileKey = manifest.tileKey || (() => ''); // the content key behind a tile's address
  const fetchBuf = (u, cx, cz, ab = true) => withCtrl(cx, cz, ab, async sig => await firstFile(u) || steadyBuffer(assetUrl(u + tileKey(u.slice(NM[4].length))), sig));

  let rail;
  const tPools = new Map();
  const getTPool = (sl, m) => {
    let p = tPools.get(sl);
    if (!p) {
      const im = treeInstances(tGeos[sl], m, 8192);
      im.treeSlot = sl; im.userData.sharedGeo = true;
      if (!tGlbDone) tSwap.push({ im, sl });
      root.add(im); tPools.set(sl, p = { im, hs: new Set() });
      if (!sl.startsWith('far')) {
        im.onBeforeShadow = () => { p.full = im.count; im.count = p.near; };
        im.onAfterShadow = () => { im.count = p.full; };
      }
    }
    return p;
  };
  let nChunks;
  // [BLDG-B] bvReal starts as (and falls back to) an all-estimated Seoul grid, so a failed Seoul street tree grid load never drops the 25 building
  // rule for regional chunks (realTrees used to be null then, and every arterial, rural ones included, got estimated trees; reviewer 1211 nit)
  const BV_EST = { at: () => -1 };
  let bvX = 1e9, bvZ = 1e9, bvCmt = -1, bvAv = [], bvList = [], bvH = null, bvFn = null, bvMore = null, bvLite = [], bvReal = BV_EST;
  // Road queries can advance before a tile reaches the GPU. Plant against
  // the same generation as the picture, including during a replacement.
  const BV_RADIUS = 360, BV_PAD = 60, BV_EXTENT = CHUNK_SIZE * .5 + BV_RADIUS + BV_PAD;
  let bvJob = null, grates, streetRevision = 0;
  // 가로수 배치는 생성기로 프레임마다 3 ms까지만 돌린다 (빠른 비행 중 한 번에 20 ms 걸렸다). 다 끝나면 한꺼번에 바꿔 끼우고, 그 전엔 이전 가로수를 그대로 둔다
  const syncBv = (px, pz) => {
    if (!shell || !bvFn || !treeClearC.length) return;
    const cmt = streetRevision;
    if (globalThis.__koopRush ? Mh(px - bvX, pz - bvZ) >= 180 : cmt !== bvCmt || Mh(px - bvX, pz - bvZ) >= 60) startBv(px, pz, cmt);
    if (!bvJob) return farBvStep(px, pz);
    const t0 = performance.now(); let r;
    while (!(r = bvJob.g.next()).done) if (performance.now() - t0 > 3) return;
    const { px: jx, pz: jz } = bvJob; bvJob = null; applyBv(r.value, jx, jz);
  };
  const bvArgs = (px, pz, R) => {
    const roads = [], blds = [];
    const range = R + BV_PAD;
    const [x0, z0] = chunkCoords(px - range, pz - range), [x1, z1] = chunkCoords(px + range, pz + range);
    for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
      const k = chunkKey(tx, tz), e = loaded.get(k), shown = e?.waiting ? e.back : e;
      if (shown?.lod === 'near' && shown.rs) roads.push(...shown.rs);
      const a = collider.byChunk?.get(k); if (a) blds.push(...a);
    }
    return roads.length ? {
      roads, blds, cx: px, cz: pz, R, heightAt, coverAt,
      inTrafficLane: (x, z, y, median) => collider.inTrafficLane(x, z, y, median) || !!krMod?.onPlazas?.(x, z),
      treeClear: treeClearC, landmarks: lmEx, inLandmark: inHeroLandmarkExclusion,
      zones: zPolys, pointInPoly, avoid: bvAv,
      // 서울시 가로수 격자는 서울 청크에서만. 전국 청크는 자료가 없어 건물 25동 넘는(시가지) 청크의 간선 양쪽에 추정 배치(-1), 들판 국도는 비움
      realTrees: { at: (x, z) => { const c = chunkCoords(x, z); return cKeys.has(cKey(...c)) ? bvReal.at(x, z) : collider.byChunk?.get(chunkKey(...c))?.length > 25 ? -1 : 0; } },
    } : null;
  };
  // bvMore: rows the rule for main streets does not know (public/props-ext/stream-trees.js)
  const bvSteps = function* (args) { const l = bvFn.steps ? yield* bvFn.steps(args) : bvFn(args); return bvMore ? bvMore(args, l) : l; };
  const startBv = (px, pz, cmt) => {
    bvX = px; bvZ = pz; bvCmt = cmt;
    const args = bvArgs(px, pz, BV_RADIUS);
    if (args) bvJob = { px, pz, g: bvSteps(args) };
    else { bvJob = null; applyBv([], px, pz); }
  };
  // Street trees beyond the 360 m around the player: the same rule once per near tile, drawn as the light mid-distance trees.
  // Only while nothing nearer waits. farBv: tile key -> { e: the tile it was made for, list, hs: its handles in the far pools }
  const farBv = new Map();
  // The previous ring stays visible while the next local job yields.
  // Signal updates during that job must use the ring on screen.
  let ringX, ringZ, ringMarked;
  let farJob = null, farAt = 0, farCmt = -1;
  const farDrop = v => { v.hs.forEach(detachTrees); v.hs = []; };
  // The scene can change while the far placement pass sleeps for an entire
  // flight. Retire with the visible tile, after its replacement uploads.
  const farSwap = (e, on) => {
    const k = e.key, v = farBv.get(k);
    // Only a street inside the placement query can change the local rows.
    if (Math.abs(cMid(e.tx) - bvX) <= BV_EXTENT && Math.abs(cMid(e.tz) - bvZ) <= BV_EXTENT) streetRevision++;
    if (farJob?.k === k) farJob = null;
    if (on && e.lod === 'near' && e.rs?.length) {
      // Keep the rows until their replacements arrive, never the old mesh.
      if (v) v.e = null;
      farAt = 0;
    } else if (v) { farDrop(v); farBv.delete(k); }
  };
  const farShow = v => {
    farDrop(v);
    const A = {};
    for (const t of v.list) {
      if ((t.x - ringX) ** 2 + (t.z - ringZ) ** 2 <= BV_RADIUS ** 2) continue;
      const a = A[['farG', 'farZ', 'farC'][t.k] || 'farZ'] ||= [];
      a.push(...bvMatrix(t));
    }
    for (const sl in A) { const h = { p: getTPool(sl, sl === 'farC' ? mats.far : mats.farLeaf), a: new Float32Array(A[sl]), b: [0, 0, 0, 1e9], on: false }; attachTrees(h); v.hs.push(h); }
  };
  const farBvStep = (px, pz) => {
    const t0 = performance.now();
    if (farJob) {
      let r;
      while (!(r = farJob.g.next()).done) if (performance.now() - t0 > 1.5) return;
      const { k, e } = farJob; farJob = null;
      if (loaded.get(k) !== e) return;
      const v = farBv.get(k) || { hs: [] }, own = r.value.filter(t => chunkKey(...chunkCoords(t.x, t.z)) === k);
      v.e = e; v.list = settleBv(own, cMid(e.tx), cMid(e.tz), 360); farBv.set(k, v); farShow(v);
      return;
    }
    if (farCmt === bvCmt && t0 < farAt || lSpd > 28) return;
    farAt = t0 + 4000; farCmt = bvCmt;
    let best = null, bd = 1e9;
    for (const [k, e] of loaded) {
      if (e.lod !== 'near' || e.waiting || !e.rs?.length || farBv.get(k)?.e === e) continue;
      const d = Mh(cMid(e.tx) - px, cMid(e.tz) - pz);
      if (d < bd) { bd = d; best = [k, e]; }
    }
    if (!best) return;
    farAt = 0; // the next tile follows at once
    const args = bvArgs(cMid(best[1].tx), cMid(best[1].tz), 354);
    if (args) farJob = { k: best[0], e: best[1], g: bvSteps(args) };
  };
  // Cache the sparse entrance grid until the metro layer shifts origin.
  let metroPins, entranceGrid;
  function entrancesNear(x,z,r) {
    const all=scene.userData.mxSeoul?.();
    if(!all?.length) return;
    if(all!==metroPins) {
      metroPins=all;
      entranceGrid=new Map();
      for(const p of metroPins) {
        const key=Math.floor(p.x/256)*65536+Math.floor(p.z/256);
        if(!entranceGrid.has(key)) entranceGrid.set(key,[]);
        entranceGrid.get(key).push(p);
      }
    }
    const near=[];
    for(let i=Math.floor((x-r-6)/256);i<=Math.floor((x+r+6)/256);i++)
      for(let j=Math.floor((z-r-6)/256);j<=Math.floor((z+r+6)/256);j++) {
        const cell=entranceGrid.get(i*65536+j);
        if(cell) near.push(...cell);
      }
    return near.length?near:undefined;
  }
  const streetTreeX = t => t.k === 1 && (t.e || !bvReal.species) ? t.x : markCherry(t.x, t.k === 4);
  const settleBv = (list, px, pz, R) => {
    const mouths=entrancesNear(px,pz,R);
    if(mouths) list=list.filter(t=>!blocksEntrance(t.x,t.z,mouths));
    // No trunk in front of a crossing: the grid of the street trees knows where a row runs, not where it is broken for the walkers.
    list=list.filter(t=>!collider.inCrossingMouth(t.x,t.z));
    list=list.filter(t=>!onCgcLane(t.x,t.z,.9)); // never in the Cheonggyecheon channel, its walls or the cycle tracks beside it
    if (rail) list = rail.trimStreet(list, streetTreeX);
    // A trunk never stands inside a baked solid prop (a planter, cabinet or bench drawn through it); low ones such as tree grates are fine.
    if (collider.propObstacles) list=list.filter(t=>!collider.nearbyProps({x:t.x,z:t.z}).some(b=>b.top>t.y+.2&&t.x>b.x0-.25&&t.x<b.x1+.25&&t.z>b.z0-.25&&t.z<b.z1+.25));
    return krMod?.north?.filterProps?.(list) || list;
  };
  const bvMatrix = t => {
    const w = t.h * [.92, .84, 1, 1, .85][t.k] * (t.w || 1), c = Mco(t.rot) * w, sn = Ms(t.rot) * w;
    return [c, 0, -sn, 0, 0, t.h, 0, 0, sn, 0, c, 0, streetTreeX(t), t.y, t.z, 1];
  };
  let bvRaw = null, bvSig = [], bvSigKey = '';
  const applyBv = (list, px, pz) => {
    bvRaw = [list, px, pz];
    bvList = settleBv(clearOfSignals(list, bvSig), px, pz, BV_RADIUS);
    if (bvList.length || grates) (grates ||= boulevardGrates(root, collider, heightAt, mats.road.emissive))(bvList, px, pz);
    const A = [[], [], [], [], []];
    const L = {}; // t.lite: rows drawn as mid-distance trees (9 triangles) however near; t.lite(near) gives the smaller ones that fill the crown
    for (const t of bvList) if (t.lite) for (const q of t.lite(Mh(t.x - px, t.z - pz) < 110)) (L[t.k ? 'farZ' : 'farG'] ||= []).push(...(q.m ? [...q.m.slice(0, 12), markCherry(q.m[12], t.k === 4), ...q.m.slice(13)] : bvMatrix(q))); else A[t.k].push(...bvMatrix(t));
    bvLite.forEach(detachTrees); bvLite = Object.keys(L).map(sl => { const h = { p: getTPool(sl, mats.farLeaf), a: new Float32Array(L[sl]), b: [0, 0, 0, 1e9], on: false }; attachTrees(h); return h; });
    // New and replaced rows call farShow individually. Existing ones
    // only need another cut when the boundary or species marking moves.
    if (px !== ringX || pz !== ringZ || ringMarked !== !!bvReal.species) {
      ringX = px; ringZ = pz; ringMarked = !!bvReal.species;
      for (const v of farBv.values()) farShow(v);
    }
    const b = [px, heightAt(px, pz), pz, 390];
    if (!bvH) {
      bvH = [['ginkC', mats.tree1, 0], ['ginkT', mats.trunk, 0], ['zelkC', mats.tree1, 1], ['zelkT', mats.trunk, 1], ['pineC', mats.tree0, 2], ['pineT', mats.trunk, 2], ['planC', mats.tree1, 3], ['planT', mats.trunk, 3], ['chryC', mats.tree1, 4], ['chryT', mats.trunk, 4]].map(([sl, m, k]) => ({ sl, m, b, on: true, k }));
    }
    // The crown and trunk use the same positions, also during rail clearance.
    for (let k = 0; k < A.length; k++) A[k] = new Float32Array(A[k]);
    for (const h of bvH) {
      h.a = A[h.k]; h.b = b;
      if (!h.p && h.a.length) { h.p = getTPool(h.sl, h.m); attachTrees(h); }
      if (h.p) h.p.d = 1;
    }
  };
  let treeFocus, treeDirty = false;
  const treeFill = treePacker(tPools, () => lodCfg === UI.lods.low ? .5 : 1, () => globalThis.__game?.mobile?.enabled);
  function packTrees(camera) {
    treeFill(camera, shEn, treeFocus);
    treeDirty = false;
  }

  const bare = () => SMALL && lodCfg === UI.lods.low && !/[?&]relief=[1-9]/.test(QS);
  function* assemble(built, skipDet, sliced) {
    const g = new THREE.Group(), near = built.lod === 'near';
    built.parts = near && !ARCH_ON && !bare(); // decided once: the preset may change before the tile is in
    // Low turns off the shadow pass on the renderer. Keep the surface
    // roles on resident meshes and ranges so a later quality change
    // lights the whole street without having to rebuild its buffers.
    function* add(k, mat, cs) {
      if (!built[k]) return null;
      if (shell) {
        // Only roads and shop fronts have CPU geometry clients. A pooled
        // facade needs a visibility flag, not a node in every scene traversal.
        const ro = k === 'shop' || k === 'road', flag = { visible: false, userData: {} };
        // Near facades share these arrays with their detail pass. Ground
        // queries and pedestrians still need roads after the upload.
        const spare = k === 'road' ? ['col'] : ro || built.parts ? null : TILE;
        if (k === 'road' && !built.road.bars && crossings) yield* crossings.keepCrossings(built.road);
        const h = yield* shell.prepare(k === 'det' ? 'wall' : k, mat, true, cs, built[k], flag, sliced, spare, !ro && !spare);
        if (h) {
          (g.userData.shell ||= []).push(h);
          if (!ro) return flag;
          // Safe to cancel here. The hidden range belongs to the group.
          if (sliced) yield;
          const { pos, idx, bs, norm, uv, col } = built[k];
          const px = new THREE.Mesh(makeGeo(k === 'road' ? { pos, idx, bs } : { pos, idx, bs, norm, uv, col }), mat);
          px.layers.mask = 0; px.visible = false; g.add(px);
          return h.vis = px;
        }
      }
      const m = new THREE.Mesh(makeGeo(built[k]), mat); m.castShadow = cs; m.receiveShadow = true; g.add(m); return m;
    }
    let complete = false;
    try {
      if (near && !ARCH_ON) {
        built.facadeGrid ||= yield* facadeGrid([built.wall,built.det,built.glass,built.shop], sliced);
        if (sliced && built.facadeGrid) yield;
      }
      // Distant tiles take part too, or the shade of the streets would stop at a tile edge.
      yield* add('wall', mats.wall, true);
      if (sliced && built.wall) yield;
      if (!skipDet && built.det) { g.userData.det = yield* add('det', mats.wall, true); if (sliced) yield; }
      yield* add('glass', mats.glass, true);
      if (sliced && built.glass) yield;
      const sp = yield* add('shop', mats.shop, false); if (sp) g.userData.shopGeo = sp.geometry;
      if (built.shopTrim) g.userData.shopTrim = built.shopTrim;
      if (sliced && sp) yield;
      yield* add('road', mats.road, false);
      if (sliced && built.road) yield;
      if (sliced && near && built.roadSegs?.length) {
        built.roadCells=yield* roadCells(built.tx,built.tz,built.roadSegs,true);
        yield;
      }
      if (sliced && near && built.coll?.length >= 48) {
        built.bounds = yield* chunkBounds(built.coll, true);
        yield;
      }
      if (built.trees0Mats || built.trees1Mats) {
        // The coast can move broadleaves to the pine list. Finish each
        // clearance pass on both lists before starting the next one.
        if (krMod?.north?.clearTrees) { krMod.north.clearTrees(built); if (sliced) yield; }
        if (krMod?.clearTrack) { krMod.clearTrack(built); if (sliced) yield; }
        if (krMod?.clearPlazas) { krMod.clearPlazas(built); if (sliced) yield; }
        dryTrees(built);
        if (sliced) yield;
        const b = built.treeBs, mouths = b && entrancesNear(b[0], b[2], b[3]);
        if (sliced && b) yield;
        settleBankTrees(built, getCachedT, readH, coverAt, mouths);
        if (sliced) yield;
        if (near) for (const k of ['trees0Mats', 'trees1Mats']) { const fit = fitTreesToWalls(built[k], built.coll); let s; while (!(s = fit.next()).done) if (sliced) yield; built[k] = s.value; }
        const tk = chunkSpecies(built.tx, built.tz, built.trees1Mats, !near).slice(0, 4);
        // A ginkgo must not carry the mark of a cherry: it would blossom in April and turn orange in autumn.
        if (near && tk === 'gink' && built.trees1Mats) for (let a = built.trees1Mats, i = 12; i < a.length; i += 16) a[i] = markCherry(a[i], false);
        // Trim once per species. The near crown, trunk and distant mesh
        // must use the same row numbers when a railway arrives later.
        let pines = built.trees0Mats, leaves = built.trees1Mats;
        if (rail && pines) pines = rail.trim(pines);
        if (rail && leaves) leaves = rail.trim(leaves);
        let lodOf;
        for (let [sl, m, arr, rs] of [['pineC', mats.tree0, pines, true], ['pineT', mats.trunk, pines, false], [tk + 'C', mats.tree1, leaves, true], [tk + 'T', mats.trunk, leaves, false]]) {
          if (!near) {
            if (sl.endsWith('T')) continue;
            if (sl === 'pineC') { sl = 'farC'; m = mats.far; }
            else { sl = tk === 'gink' ? 'farG' : 'farZ'; m = mats.farLeaf; }
          }
          if (!arr?.length) continue;
          if (shell) {
            const crown = near && sl.endsWith('C'), pine = sl === 'pineC', lod = near && (crown ? lodOf = { pine, reach: built.treeReach } : lodOf);
            const put = (sl, m) => {
              const p = getTPool(sl, m), h = { p, a: arr, b: built.treeBs || [0, 0, 0, 1e9], on: false, lod };
              // Even the last slice can miss this frame. The owner attaches
              // these handles when it publishes the group.
              (g.userData.shell ||= []).push(h);
            };
            put(sl, m);
            // The same trees away from the camera (tree-shadows.js)
            if (crown) put(pine ? 'farC' : tk === 'gink' ? 'farG' : 'farZ', pine ? mats.far : mats.farLeaf);
            continue;
          }
          const im = new THREE.InstancedMesh(tGeos[sl], m, arr.length >> 4); im.userData.sharedGeo = true; im.instanceMatrix.array.set(arr); im.instanceMatrix.needsUpdate = true; im.receiveShadow = rs;
          if (built.treeBs) im.boundingSphere = mkBs(built.treeBs); else im.computeBoundingSphere();
          if (!tGlbDone) tSwap.push({ im, sl }); g.add(im);
        }
      }
      complete = true;
      return g;
    } finally {
      if (!complete) { shellFree(g); defDisp(g, false); }
    }
  }

  function forgetGrid(k, file) {
    const d = tDataC.get(k);
    if (!d) return;
    // A quick return can reuse this grid until the browser collects it.
    if (file && typeof WeakRef === 'function') {
      const source = tileSources.get(file);
      if (source && source === tileSources.get(d)) source.grid = new WeakRef(d);
    }
    tDataC.delete(k);
    if (tDataN.get(d._nk) === d) tDataN.delete(d._nk);
    if (lTile === d) { lTx = lTz = 1e9; lTile = null; }
  }
  function cacheTD(k, buf, force = false) {
    let d = !force && lruG(tDataC, k);
    if (d) { if (d._nk !== undefined) tDataN.set(d._nk, d); return d; }
    const source = !force && tileSources.get(buf);
    d = (source && source.spine === HAN_RIVER_SPINE && source.grid?.deref()) || decodeSurfaceTile(buf);
    const nk = d._nk = tKey(d.tx, d.tz);
    tDataC.set(k, d); tDataN.set(nk, d);
    if (lTx === d.tx && lTz === d.tz) lTile = d;
    if (tDataC.size > MAX_TD) for (const ck of tDataC.keys()) {
      if (tDataC.size <= MAX_TD) break;
      if (!tLoaded.has(ck)) forgetGrid(ck);
    }
    return d;
  }

  // A failed elevation request may still yield a new hill patch or
  // fresh samples from a neighbour. Compare only on a retry so a
  // prolonged outage never keeps rebuilding the same roads and houses.
  function sameGround(a, b) {
    if (!a || a.byteLength !== b.byteLength) return false;
    const first = new Uint8Array(a), next = new Uint8Array(b);
    for (let i = 0; i < first.length; i++) if (first[i] !== next[i]) return false;
    return true;
  }

  // Track the provisional samples a worker actually received. Several
  // chunks can share a tile, and an extra tile can hold the far end of
  // a road. A mark never keeps the source buffer or a chunk alive.
  const pendingGround = new WeakMap();
  const expired = mark => mark.changed;
  const staleChunk = c => c.staleT || c.ground?.some(expired);
  function groundInputs(primary, others) {
    if (!krMod) return;
    const first = pendingGround.get(primary);
    let marks = first && [first];
    for (const tile of others) {
      const entry = pendingGround.get(tile);
      if (entry) (marks ??= []).push(entry);
    }
    return marks;
  }

  async function fetchTRaw(tx, tz, ab = true) {
    const k = terrainTileKey(tx, tz), isS = tSet.has(k); if (!isS && !krMod?.inKoreaTile(tx, tz)) return null;
    const fast = !isS && ab && lSpd > 28;
    const hit = lruG(tRawC, k);
    // [BLDG-C] a DEM-miss tile keeps its cached build until its retry time (chunk loads ask for their 4 terrain tiles too)
    if (hit && (isS || fast || (!tFast.has(k) && krMod?.hasLakeEntry?.(tx, tz)) || krMod?.demWait?.(tx, tz))) { if (!tDataC.has(k)) cacheTD(k, hit); return hit; }
    if (tFetch.has(k)) {
      const ex = await tFetch.get(k);
      if (fast) return ex;
      // Several chunks share a terrain request. A miss starts its wait
      // for every caller, including those already awaiting the same job.
      if (isS || !tFast.has(k) || krMod?.demWait?.(tx, tz)) {
        if (ex) return ex;
        const rc = tRawC.get(k);
        if (rc) { if (!tDataC.has(k)) cacheTD(k, rc); return rc; }
      }
      if (tFetch.has(k)) return tFetch.get(k);
    }
    const cx = tMid(tx), cz = tMid(tz);
    const pr = (async () => {
      try {
        let buf = isS ? await fetchBuf(tTpl.replace('{tx}', tx).replace('{tz}', tz), cx, cz, ab) : await withCtrl(cx, cz, ab, s => krMod.buildTerrain(tx, tz, s, fast));
        if (!buf) return null;
        if (isS) await prepareSurvey(buf);
        await airData;
        if (isS && ab) await work.turn(); // files arrive together: one is decoded in a frame, 5 to 10 ms
        if (fields) buf = fields.grade(buf,tx,tz,decodeTerrainTile,encodeTerrainTile);
        // [BLDG-C] a regional tile built while its DEM failed (korea-stream demMissed) stays 'fast', so the upgrade below builds it again
        const miss = !isS && !!krMod?.demMissed?.(tx, tz), upgraded = tFast.has(k) && !fast && !miss;
        if (fast || miss) tFast.add(k); else tFast.delete(k);
        // Some samples can improve before all sources are back. A nearby
        // chunk may resolve this request before the terrain job runs.
        const partial = miss && !fast && !sameGround(hit, buf);
        const prev = partial && tLoaded.get(k);
        if (prev) prev.groundChanged = true;
        const mark = !isS && (pendingGround.get(hit) || pendingGround.get(tDataC.get(k)));
        if (mark && (partial || (upgraded && !sameGround(hit, buf)))) mark.changed = true;
        totBF += buf.byteLength; tRawC.set(k, buf); lruCap(tRawC, MAX_TD);
        const grid = cacheTD(k, buf, upgraded || partial);
        if (fast || miss) {
          const next = mark && !mark.changed ? mark : { changed: false };
          pendingGround.set(buf, next);
          pendingGround.set(grid, next);
        }
        return buf;
      } catch (e) { if (e?.name === NM[7]) return null; throw e; }
      finally { if (tFetch.get(k) === pr) tFetch.delete(k); }
    })();
    tFetch.set(k, pr); return pr;
  }

  // Adjacent streets ask for the same files. A read in motion may
  // be cancelled by distance, so a teleport must never wait on it.
  const liveReads = new Map(), initialReads = new Map(), partial = new WeakMap();
  function fetchRaw(k, meta, ab = true) {
    const reads = ab ? liveReads : initialReads;
    let pending = reads.get(k);
    if (!pending) {
      pending = readRaw(k, meta, ab).finally(() => {
        if (reads.get(k) === pending) reads.delete(k);
      });
      reads.set(k, pending);
    }
    return pending;
  }

  async function readRaw(k, meta, ab) {
    const hit = lruG(rawC, k); if (hit) return hit;
    let buf;
    if (meta.kr) {
      const o = await withCtrl(cMid(meta.tx), cMid(meta.tz), ab, s => krMod.buildChunk(meta.tx, meta.tz, s));
      buf = o.raw; meta.reach = o.reach;
      if (o.missing) {
        // Keep the first view usable, but never pin its fallback data in
        // rawC. Track the exact bytes, including a near worker's neighbours.
        partial.set(buf, o.missing);
        totBF += buf.byteLength;
        return buf;
      }
      signC.set(k, krMod.krSigns ? krMod.krSigns(o.signs) : o.signs || []);
      lruCap(signC, lodCfg.cap);
    }
    else buf = await fetchBuf(NM[4] + meta.file, cMid(meta.tx), cMid(meta.tz), ab);
    totBF += buf.byteLength; rawC.set(k, buf); lruCap(rawC, lodCfg.cap); return buf;
  }

  // Share a file between shop lookups, arrivals and the sign queue. A
  // failed read stays pending for the next visit, never an empty street.
  // Real colours of the signs of a shopping street have to be there before the first of them hangs.
  const boardsP = import(/* @vite-ignore */ new URL('props-ext/street-boards.js', document.baseURI).href).then(m => (setSignBoards(m.paintAt), setRealSigns(m.real), m.want), () => 0);
  const seoulShops = tileFiles(UI.lods.high.cap, async (k, signal) => {
    const paint = boardsP.then(want => want && want(...k.split(',').map(Number)));
    const {sFile, s} = manifest.chunks[k];
    const b = await firstFile(NM[4] + sFile), r = b ? new Response(b) : await fetch(assetUrl(NM[4] + sFile + tileKey(sFile)), { signal });
    if (!r.ok) throw Error(sFile);
    const rows = await r.json();
    if (!Array.isArray(rows) || (s != null && rows.length !== s) ||
        !rows.every(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) &&
          Number.isFinite(q[2]) && Number.isFinite(q[3]) && typeof q[4] === 'string' && q[4].trim())) throw Error(sFile);
    await paint;
    return rows;
  });
  async function fetchSigns(k, meta, ab = true) {
    const cs = commSignsMap.get(k);
    if (!meta.sFile) return cs || null;
    if (signC.has(k)) return shopRows(cs, signC.get(k));
    try {
      if (!meta.kr) {
        const rows = await withCtrl(cMid(meta.tx), cMid(meta.tz), ab, s => waitForMap(s, () => seoulShops(k)));
        return rows && shopRows(cs, rows);
      }
      // 지방 청크 간판: 서울 밖 '서울' 든 상호 뺌(korea-stream.js krSigns, BLDG-D 87)
      const region = await withCtrl(cMid(meta.tx), cMid(meta.tz), ab, s => krMod.buildChunk(meta.tx, meta.tz, s));
      const raw = krMod.krSigns ? krMod.krSigns(region?.signs) : region?.signs || [];
      // readRaw also fills this cache. Keep only source rows in both paths.
      if (region && !region.missing && krMetas.get(k) === meta) { signC.set(k, raw); lruCap(signC, lodCfg.cap); }
      return shopRows(cs, raw);
    } catch { return null; }
  }

  async function shopsAt(tx, tz) {
    await initDataP;
    const pair = getMeta(tx, tz);
    if (!pair) return null;
    const [k, meta] = pair;
    return await fetchSigns(k, meta, false) ?? commSignsMap.get(k) ?? null;
  }

  const cCur = (k, lod, tok) => { const f = inFl.get(k); return !!f && f.lod === lod && f.tok === tok; };
  const cClr = (k, tok) => { if (inFl.get(k)?.tok === tok) inFl.delete(k); };
  const stages = jobStages(inFl, tInFl), stage = stages.chunk;
  const tCur = (k, tok) => tInFl.get(k) === tok, tClr = (k, tok) => { if (tInFl.get(k) === tok) { tInFl.delete(k); stages.drop(k); } };
  const skipC = (cur, inf, lod, cx, cz) => (cur && !staleChunk(cur) && (cur.lod === lod || (cur.lod === 'near' && lod === 'mid' && isPin(cx, cz, lodCfg.evictR)))) || (inf && (inf.lod === lod || inf.imm || (inf.lod === 'near' && lod === 'mid')));
  const disp1 = d => { d.isObject3D && !d.isInstancedMesh ? disposeObject3D(d) : d.dispose(); P[7]++; };
  const defDisp = (t, imm) => { if (!t) return; if (imm) (typeof t.dispose === 'function' && !t.isObject3D ? t.dispose() : disposeObject3D(t)); else t.isObject3D ? collectDisp(t, pDisp) : pDisp.push(t); };
  const visual = createTilePresentation(scene, shell, shellFree, defDisp, (e, on) => {
    const { group, tx, tz } = e;
    if (group) { treeDirty = true; farSwap(e, on); hlod?.setChunkMasked(tx, tz, on); }
    else { setOvMask(tx, tz, on); krMod?.setTileMasked(tx, tz, on); }
  });
  const drainDisposals = () => { while (pDisp.length) disp1(pDisp.pop()); };
  const cancelSign = k => { const j = signQ.get(k); if (!j) return; if (j.pm) { j.pm.geometry?.dispose?.(); if (j.pm.userData.ownMat) { j.pm.material?.map?.dispose?.(); j.pm.material?.dispose?.(); } } j.task?.dispose?.(); signQ.delete(k); };
  // A different sign width can move several tenants to other walls. Keep
  // their rows pending while the widths load, without holding up the street.
  let signWidthsReady = false, models = [];
  Promise.resolve(firstFile('data/sign-brands.json')).then(b => b ? new Response(b) : fetch(assetUrl('data/sign-brands.json'), { signal: globalThis.AbortSignal?.timeout?.(8000) }))
    .then(r => r.ok && r.json()).then(j => j && (models = j.look.models, setSignBrands(j.brands, j.look), Promise.race([loadSignFaces(j.look.faces?.files, assetUrl), new Promise(r => setTimeout(r, 6000))])))
    .catch(() => {}).finally(() => { signWidthsReady = true; });
  const sCtx = (g, b, k) => {
    const shop = g.userData.shopGeo;
    let pending;
    const [tx, tz] = k.split(',').map(v => v * 500), near = lmEx.filter(l => l && l.x > tx - 200 && l.x < tx + 700 && l.z > tz - 200 && l.z < tz + 700);
    for (let i = 0; i < models?.length; i += 3) if (Math.abs(models[i] - tx - 250) < 400 && Math.abs(models[i + 1] - tz - 250) < 400) near.push({ x: models[i], z: models[i + 1], r: models[i + 2] });
    const outsideModel = (x, z) => !near.some(l => inHeroLandmarkExclusion(l, x, z));
    return { plain: q => outsideModel((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2), outsideModel,
      shopTrim: g.userData.shopTrim, fronts: init?.tables?.[20],
      shop, blds: b, pip: pointInPoly, signFaces: signFaces?.get(k), bldgColors: init?.bldgColors,
      signMountCm: manifest.signMountCm?.[k], maxSigns: shEn ? 1200 : 400, wide: manifest.chunks[k] ? null : [], trackRooms: true, tileKey: k,
      // Planning and baking can span many frames. The previous doors and
      // opening hours still refer to the old sign mesh until the handover.
      rooms(colors, open, occupants) { pending = { colors, open, occupants }; },
      publish() {
        const data = shop?.userData;
        if (!data || !pending && !data.rooms) return;
        const c = shop.attributes.color;
        data.open = pending?.open;
        data.occupants = pending?.occupants.length ? new Uint32Array(pending.occupants) : undefined;
        data.rooms = pending?.colors;
        data.tenants = data.hours = undefined;
        const range = g.userData.shell?.find(h => h.vis?.geometry === shop);
        if (range) return shell.recolor(range, data.rooms || c.array);
        // The non-batched renderer shares its geometry with placement queries.
        data.tint ||= c.array;
        c.array = data.rooms || data.tint;
        c.needsUpdate = true;
      },
    };
  };
  const enqSign = (k, tx, tz, sg) => {
    if (!signWidthsReady || signQ.has(k)) return;
    const e = loaded.get(k); if (!e || e.lod !== 'near' || !e.redo && (e.signMesh || e.ps === null)) return;
    const ctx = sCtx(e.group, collider.byChunk.get(k), k);
    const task = createSignChunkTask(sg, heightAt, sgI, ctx);
    if (!task) { e.ps = null; e.redo = 0; return; }
    signQ.set(k, { k, tx, tz, task, ctx, market: globalThis.__marketFloor });
  };
  // 시작과 순간이동 때 한꺼번에 읽는 청크들은 같은 글자 아틀라스를 쓴다.
  // 글자를 모두 채운 뒤 한 번만 전송하고 밉맵을 만든다.
  let initialAtlas;
  const attSign = (e, sm, ctx, batch = false) => {
    if (e.signMesh || sm) sgRev++;
    if (e.signMesh) { e.signMesh.removeFromParent(); defDisp(e.signMesh); }
    e.redo = 0; e.ps = null; e.signMesh = sm;
    ctx.publish();
    if (!sm) return; // the market can cover the last shop on this tile
    if (multi) signView(sm, horizon);
    if (batch) initialAtlas = sm.material.map;
    else zeroHitch?.initTexture?.(sm.material?.map);
    e.group.add(sm);
  };
  const reqDefSigns = (k, e) => {
    if (e.sf || !(e.m?.sFile || commSignsMap.has(k)) || (!e.m.kr && seoulShops.waiting(k))) return;
    e.sf = true;
    fetchSigns(k, e.m, true).then(sg => {
      e.sf = false; const cur = loaded.get(k); if (!cur || cur !== e || cur.lod !== 'near' || cur.signMesh && !cur.redo || cur.ps === null) return;
      if (!sg) return;
      cur.ps = sg; if (lSpd <= 28 && lAlt <= 160 && (!hasP || distL(cMid(cur.tx), cMid(cur.tz)) <= 640)) enqSign(k, cur.tx, cur.tz, cur.ps);
    }).catch(() => { e.sf = false; });
  };

  // A queued job keeps its iterator and token until its replacement is ready.
  // A tile that was left before it was drawn: a fast flight throws away one in four.
  const dropBuilt = b => { for (const k of ['wall', 'det', 'glass', 'shop', 'road']) drop(b?.[k], ROAD_PACK); };
  const dropCommit = it => {
    if (it.ready) { const v = it.ready.value; if (it.t) v && shell.free(v); else { shellFree(v); defDisp(v, false); } it.ready = null; }
    else it.prep?.return();
    if (it.t) drop(it.b); else dropBuilt(it.b);
  };

  function cmtChunk(e, deadline = Infinity) {
    const { k, m, lod, b, sg, tk, i } = e, cur = cCur(k, lod, tk);
    if (!i && !cur) return false; if (i && !cur && loaded.get(k)?.lod === lod) return false;
    if (!i && e.ground?.some(expired)) { cClr(k, tk); return false; }
    const cx = cMid(m.tx), cz = cMid(m.tz);
    if (!i && ((lod === 'mid' && loaded.get(k)?.lod === 'near' && isPin(cx, cz, lodCfg.evictR)) || (hasP && farUnp(cx, cz, lodCfg.evictR)))) { cClr(k, tk); return false; }
    const fast = !i && isFast();
    if (!e.prep) { e.deferDet = fast && lod === 'near' && !!b.det; e.prep = assemble(b, e.deferDet, deadline !== Infinity); }
    const step = resumeCommit(e, deadline);
    if (!step.done) return null;
    // Flights can draw several uploads without a tick in between. Partition
    // each species on the completed job, where late railway surveys can
    // still invalidate all three handles sharing its rows (rail-reserve).
    if (fast) for (const h of step.value.userData.shell || []) {
      if (!h.p || (h.lod || h).cells) continue;
      prepareStands(h);
      if (performance.now() >= deadline) { e.ready = step; return null; }
    }
    // Not before now: a finished tile may have waited a frame beside the one it replaces.
    for (const range of step.value.userData.shell || []) if (range.vis) range.vis.visible = true;
    cClr(k, tk); cancelSign(k);
    const prev = loaded.get(k), defD = e.deferDet, group = step.value;
    let signMesh = null, ps = null;
    if (lod === 'near') {
      if ((m.sFile || commSignsMap.has(k)) && sg === null) ps = undefined;
      else if (sg?.length || group.userData.shopGeo) {
        if (i && signWidthsReady) {
          const ctx = sCtx(group, b.coll, k);
          signMesh = buildSignChunkMesh(sg, heightAt, sgI, ctx);
          ctx.publish();
          if (signMesh) { if (multi) signView(signMesh, horizon); initialAtlas = signMesh.material.map; group.add(signMesh); }
        }
        else ps = sg || [];
      }
    }
    root.add(group);
    if (prev) {
      if (prev.pd) { if (!prev.walls) drop(prev.pd, ROAD_PACK); prev.pd = null; pDets = Mx(0, pDets - 1); }
      if (!b.roadSegs) for (const r of prev.rs || []) r.sidewalkSurfaces = undefined;
    }
    if (defD) pDets++;
    // The worker already measured these world bounds. Include deferred detail
    // and unpooled shells, both of which can sample the local panorama.
    const facades = [], parts = b.parts;
    for (const pack of [b.wall, b.det, b.glass, b.shop]) if (pack) facades.push(pack.box);
    loaded.set(k, { walls: parts && b.wall ? [b.wall, b.det] : null, towers: parts && b.glass || null, waitSources: e.waitSources, ground: e.ground, facades, facadeGrid:b.facadeGrid, key: k, tx: m.tx, tz: m.tz, m, lod, group, signMesh, ps, sf: false, pd: defD ? b.det : null, rs: b.roadSegs || prev?.rs || null, wu: 0 });
    visual.replace(loaded.get(k), prev, CHUNK_SIZE);
    collider.setChunk(k, lod === 'near' ? b.coll || [] : null, b.bounds); collider.setRoad(k, b.road, b.roadSegs, b.roadCells);
    // A tile that only changes its level of detail is not evicted, so its old road arrays waited for the collector: 70 MB behind a flight
    // (2026-12-26). The old picture may stay on screen until the new one is ready (tile-presentation.js), so they go when it is taken away.
    { const was = collider._was, cur = loaded.get(k); collider._was = null; if (was) { if (prev && cur.back === prev) (prev.group || prev.mesh).userData.roadWas = was; else drop(was, ROAD_PACK); } }
    if (lod === 'near') { lotQ.delete(k); lotQ.set(k, [m.tx, m.tz, b.coll || [], b.roadSegs || []]); if (i) lotFlush(); }
    if (lod === 'near' || prev?.lod === 'near') layWalls(m.tx, m.tz, lod === 'near' && (b.coll || []));
    if (ARCH_ON) archSet(k, b.arch);
    if (!i && lod === 'near' && ps !== null) { if (fast) P[3]++; else if (ps && (!hasP || distL(cx, cz) <= 640)) enqSign(k, m.tx, m.tz, ps); }
    e._dd = defD ? pkBytes(b.det) : 0; return true;
  }

  function cmtTerr(e, deadline = Infinity) {
    const { k, tx, tz, b, tk, i } = e, cur = tCur(k, tk);
    if (!i && !cur) return false; if (i && !cur && tLoaded.has(k)) return false;
    if (b.empty || (!i && hasP && farUnp(tMid(tx), tMid(tz), lodCfg.evictR + 500))) { tClr(k, tk); return false; }
    const plazaTile = tx === Mf(stnO.x / TERRAIN_TILE_SIZE) && tz === Mf(stnO.y / TERRAIN_TILE_SIZE), mat = plazaTile ? plazaMat : terrainMat;
    let mesh;
    if (shell) {
      if (!e.prep) { const vis = new THREE.Object3D(); vis.visible = false; e.prep = shell.prepare(plazaTile ? 'plaza' : 'terrain', mat, 1, 0, b, vis, deadline !== Infinity, ['pos', 'detail', 'norm', 'col', 'uv', 'idx']); }
      const step = resumeCommit(e, deadline);
      if (!step.done) return null;
      if (step.value) { mesh = step.value.vis; mesh.visible = true; mesh.userData.shell = [step.value]; }
    }
    tClr(k, tk);
    const prev = tLoaded.get(k);
    mesh ||= new THREE.Mesh(makeGeo(b), mat);
    mesh.receiveShadow = shEn; mesh.castShadow = false; tGrp.add(mesh);
    const lakePk = b.lake || (!tSet.has(k) ? krMod?.getLakeData?.(tx, tz) : null);
    let lakeMesh = null;
    if (lakePk?.pos?.length) {
      lakeMesh = new THREE.Mesh(makeLakeGeo(lakePk), krMod?.north?.water(tx, tz, lakeMat) || lakeMat); lakeMesh.name = 'water';
      lakeMesh.renderOrder = 1; lakeMesh.receiveShadow = false; lakeMesh.castShadow = false;
      tGrp.add(lakeMesh);
    }
    // A pending mesh can finish after a neighbouring chunk has already
    // restored this tile. Keep that mesh eligible for the next refresh.
    const groundChanged = e.ground?.changed;
    const fast = !tSet.has(k) && (groundChanged || tFast.has(k));
    tLoaded.set(k, { key: k, tx, tz, mesh, lakeMesh, fast, groundChanged, wu: 0 });
    streetRevision++; // Elevation queries use the committed terrain straight away.
    visual.replace(tLoaded.get(k), prev, TERRAIN_TILE_SIZE);
    return true;
  }

  // The ground between houses reads four texels a near tile (public/app-ext/lot-lay.js). Lay them on the tick after the
  // commit, in commit order: a tile 4 km away shares the texels, so the latest must stay the last one written.
  const lotQ = new Map();
  const lotNext = () => { if (lots.lay) for (const [k, j] of lotQ) { lotQ.delete(k); lots.lay(lotGrid, ...j, krMod?.lotOf, lmEx); return; } };
  const lotFlush = () => { while (lots.lay && lotQ.size) lotNext(); };
  let spikeSeq = 0;
  function presentTiles(batch, camera) {
    // Include the deferred mask/swap work in the flight CPU gate, separately
    // from driver stalls during GL buffer uploads. Keep trees in the same pass.
    const trace = spLbl && spLbl + ':swap' + ++spikeSeq;
    if (trace) performance.mark(trace + '/start');
    const start = trace && performance.now();
    for (const show of batch) show();
    // The tick already packed the trees. A terrain mask alone changes
    // no stands. Street changes still reach this very draw.
    if (treeDirty) packTrees(camera);
    if (trace) {
      const end = performance.now();
      performance.mark(trace + '/end');
      if (end - start > 1.8) performance.measure(trace, { start, end });
    }
  }
  function flushCommits(budget = 1.8, retiredAtStart = P[7]) {
    const fast = budget > 0 && isFast(), canS = (budget <= 0 || (lSpd <= 28 && lAlt <= 160)) && signQ.size > 0, canD = !fast && pDets > 0;
    if (!cmtQ.length && !canS && !canD && !pDisp.length) { P[0] = lCmt = 0; return 0; }
    // Match marks to the same invocation even when Chrome rounds their timestamps.
    const trace = spLbl && budget > 0 && spLbl + ':' + ++spikeSeq;
    if (trace) performance.mark(trace + '/start');
    const t0 = performance.now(); let cmt = 0, sw = false, sa = false, nearC = false, fB = 0, preparing = false;
    // Reserve the rest of a fast frame for the last slice, scene swap, road index and eviction.
    const deadline = budget > 0 ? t0 + budget * (fast ? .10 : .65) : Infinity;
    while (cmtQ.length) {
      if (cmt > 0 && budget > 0 && (nearC || fast || performance.now() - t0 >= budget * .32)) break;
      let bi = 0, bs = Infinity;
      for (let i = 0; i < cmtQ.length; i++) { const s = (cmtQ[i].s ?? 0) - (cmtQ[i].t ? 50 : 0); if (s < bs) { bs = s; bi = i; } }
      const by = cmtQ[bi].y || 0;
      if (budget > 0 && cmt > 0 && fB + by > MAX_UP) { P[6]++; break; }
      const it = cmtQ[bi]; it.late = deadline;
      const result = it.t ? cmtTerr(it, deadline) : cmtChunk(it, deadline);
      if (result === null) { preparing = true; break; }
      const last = cmtQ.pop(); if (bi < cmtQ.length) cmtQ[bi] = last;
      if (!result) dropCommit(it);
      if (result) { fB += Mx(0, by - (it._dd || 0)); if (!it.t && it.lod === 'near') nearC = true; }
      cmt++; totCmt++;
      if (budget > 0 && performance.now() - t0 >= budget) break;
    }
    if (budget <= 0) { drainDisposals(); lotFlush(); }
    else if (pDisp.length && !cmt) {
      // A flight can spend hundreds of frames alternating preparation slices
      // and commits. Retire one detached resource after a short slice too.
      if (fast) {
        if (P[7] === retiredAtStart && (!preparing || performance.now() - t0 < budget * .35)) disp1(pDisp.pop());
      } else if (!preparing) {
        do disp1(pDisp.pop()); while (pDisp.length && performance.now() - t0 < budget * .35);
      }
    }
    const idleOk = budget <= 0 || (!cmt && !cmtQ.length && performance.now() - t0 < budget * .4);
    if (canD && idleOk) {
      for (const r of loaded.values()) if (r.pd) {
        const m = new THREE.Mesh(makeGeo(r.pd), mats.wall); m.castShadow = m.receiveShadow = true;
        r.group.add(m); r.group.userData.det = m; r.pd = null; pDets = Mx(0, pDets - 1); sa = true; if (budget > 0) break;
      }
    }
    if (canS && idleOk) {
      const dl = budget > 0 ? t0 + budget * .78 : Infinity;
      while (signQ.size && (budget <= 0 || performance.now() < dl)) {
        let bk = null, bj = null, bd = Infinity;
        for (const [k, j] of signQ) { const d = hasP ? distL(cMid(j.tx), cMid(j.tz)) : 0; if (d < bd) { bd = d; bk = k; bj = j; } }
        if (!bj) break;
        const e = loaded.get(bk); if (!e || e.lod !== 'near' || e.signMesh && !e.redo || (budget > 0 && hasP && bd > 660)) { cancelSign(bk); continue; }
        // Discard even a completed, unpublished mesh if the market changed
        // during baking. The source rows remain on the tile until attach.
        if (bj.market !== globalThis.__marketFloor) {
          cancelSign(bk); enqSign(bk, e.tx, e.tz, e.ps); continue;
        }
        sw = true;
        let m = bj.pm;
        if (!m && budget > 0) {
          m = bj.task.step(dl, 3, () => sgI);
          if (m) bj.pm = m; // defer the texture upload to the next frame
          if (m || !bj.task.done) break;
        } else if (!m) {
          while (!bj.task.done) m = bj.task.step(Infinity, 32, () => sgI);
        }
        bj.pm = null;
        if (m || e.signMesh) sa = true;
        attSign(e, m, bj.ctx);
        cancelSign(bk);
        if (budget > 0) break;
      }
    }
    const el = performance.now() - t0; P[0] = +el.toFixed(2);
    if (trace) {
      performance.mark(trace + '/end');
      if (el > budget) performance.measure(trace, { start: t0, end: t0 + el });
    }
    lCmt = cmt;
    if (budget > 0 && budget < 50 && (cmt || sw || preparing)) {
      if (el > P[1]) P[1] = P[0]; if (el > budget * 1.5) P[2]++; if (fB > P[4]) P[4] = fB;
      if (cmt > 1 && fB > MAX_UP) P[8]++;
      cMsRing[P[9]++ & 1023] = el; P[5]++;
    }
    if (cmt || sa) { if (zeroHitch && lCam) zeroHitch.cullChunkDetails(loaded, lCam, 520, fast, lPX, lPZ); if (cmt) pumpQ(); }
    return cmt;
  }

  const runW = (msg, xf) => {
    let b = workers[0]; for (let i = 1; i < workers.length; i++) if (workers[i].busy < b.busy) b = workers[i];
    b.busy++; const id = nextJobId++;
    return new Promise((resolve, reject) => { pendingJobs.set(id, { resolve, reject }); b.w.postMessage({ ...msg, id }, xf); });
  };
  const runJob = async (k, tk, i, clr, fn) => {
    try { await fn(); } catch (e) { clr(k, tk); if (e?.name !== NM[7]) console.warn(k, e); if (/^(chunk|DEM)$/.test(e?.message)) dispatchEvent(new Event('koop:skew')); }
    finally { if (!i) { actJ = Mx(0, actJ - 1); pumpQ(); } }
  };
  const runTJ = (it, i = false, tk = it.tk) => runJob(it.k, tk, i, tClr, async () => {
    const { k, tx, tz } = it; stages.dem(k, tk, 'dem');
    const dr = await fetchTRaw(tx, tz, !i); if (!dr) return tClr(k, tk);
    if (!i && !tCur(k, tk)) return;
    stages.dem(k, tk, 'mesh');
    // More terrain ranges only help if the renderer submits them together.
    const b = await buildTerrainTileMesh(dr, i, tSet.has(k), seoulLakeY, tDataC.get(k), SMALL && lodCfg === UI.lods.low, tDataC, !!(shell && multi));
    if (!tSet.has(k)) await krMod?.dressTile?.(b, COVER_COL);
    if (!i && (!tCur(k, tk) || (hasP && farUnp(tMid(tx), tMid(tz), lodCfg.evictR + 500)))) return drop(b), tClr(k, tk);
    const p = { t: 1, k, tx, tz, b, i, tk, ground: pendingGround.get(dr), s: it.s ?? it.d ?? 0, y: upBytes(b) };
    stages.dem(k, tk, 'commit');
    if (!i) cmtQ.push(p); else if (!cmtTerr(p)) drop(b);
  });
  const runCJ = (it, i = false, tk = it.tk) => runJob(it.k, tk, i, cClr, async function build(retry = i) {
    const { k, m, lod } = it, at = s => stage(k, tk, s);
    // Regional bridge ends must agree at both LODs. Reuse the same packed
    // distances without requesting any survey geometry in the mid distance.
    // Keep recovery callbacks on the main thread. They can arrive while
    // the terrain, neighbouring roads or pedestrian crossings are loading.
    let readers;
    const missingRoad = read => (readers ||= []).push(read);
    const hd = (lod === 'near' || m.kr) && typeof document !== 'undefined' &&
      import(/* @vite-ignore */ new URL('traffic-ext/hd-roads.js', document.baseURI).href)
        .then(h => lod === 'near' ? h.hdChunk(m,missingRoad) :
          h.paintChunk(m,missingRoad).then(paint=>paint && {paint})).catch(() => null);
    const ttx = Mf(m.tx / 2), ttz = Mf(m.tz / 2), tKey2 = terrainTileKey(ttx, ttz);
    // 근경 청크는 이웃 8칸 원본도 넘겨 청크 경계 교차로에서 보도 띠가 옆 청크 차로 위에 깔리지 않게 한다 (이웃은 어차피 중경 반경 안이라 곧 받는 파일)
    // 전국(kr) 청크도 같은 규칙: 이웃은 buildChunk 캐시(같은 매크로타일,벡터 타일)라 추가 내려받기가 거의 없다
    const nbP = lod === 'near' ? Promise.all([-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => {
      const g = (a || b) && getMeta(m.tx + a, m.tz + b);
      return g ? fetchRaw(g[0], g[1], !i).catch(() => null) : null;
    }))) : null;
    const dem=([a,b])=>fetchTRaw(ttx+a,ttz+b,!i);
    at('fetch');
    const [raw, dr, dX, dZ, dXZ, sg] = await Promise.all([
      fetchRaw(k, m, !i), ...chunkTerrainOffsets(m.tx, m.tz).map(dem),
      lod === 'near' && (i || !isFast()) ? fetchSigns(k, m, !i) : null, loadCrossings(),
    ]);
    if ((tSet.has(tKey2) || m.kr) && !dr) return cClr(k, tk);
    if (!i && !cCur(k, lod, tk)) return;
    at('arch');
    const am = ARCH_ON && await archP.then(x => x?.prep(m, raw)).catch(() => null);
    if (!i && !cCur(k, lod, tk)) return;
    const tiles=[dX,dZ,dXZ];
    if(m.reach) {
      const extra=chunkTerrainOffsets(m.tx,m.tz,m.reach).slice(4);
      if(extra.length)tiles.push(...await Promise.all(extra.map(dem)));
    }
    at('patch');
    // Keep partial regional coverage attached to its own copy.
    const patched = !m.kr && krMod ? await krMod.patchChunk(m.tx, m.tz, raw, partial) : null;
    const fit = m.kr ? null : await baseP;
    if (!i && !cCur(k, lod, tk)) return;
    at('neighbours');
    const neighbours = nbP ? (await nbP).filter(Boolean) : [];
    at('crossings');
    const xa = nbP ? await seoulAt(m.tx, m.tz) : noXw;
    const regionalXw = m.kr && lod === 'near' && krMod?.crossings ? await krMod.crossings(m.tx, m.tz) : noXw;
    if (!xa) (readers ||= []).push(seoulAt);
    if (!regionalXw) (readers ||= []).push(krMod.crossings);
    if (krMod) {
      const missing = partial.get(m.kr ? raw : patched);
      if (missing) (readers ||= []).push(krMod.recovered.bind(null, missing));
      // Neighbour roads clip the pavement at the border. The worker
      // needs another pass when a missing road at that edge returns.
      let seen;
      for (const other of neighbours) {
        const gap = partial.get(other);
        if (!gap || missing?.atlas || !(gap.atlas || gap.roads)) continue;
        if (!gap.atlas && missing?.roads && gap.key === missing.key) continue;
        const id = gap.atlas ? 'atlas' : gap.key;
        if (seen?.has(id)) continue;
        (seen ||= new Set()).add(id);
        (readers ||= []).push(krMod.recovered.bind(null, { key: gap.key, atlas: gap.atlas, roads: true }));
      }
    }
    if (!i && !cCur(k, lod, tk)) return;
    at('hd');
    const paint = await hd;
    if (!i && !cCur(k, lod, tk)) return;
    const waitSources = readers && { readers, next: performance.now() + 3000 };
    at('workers'); await workersReady; await it.walls;
    if (!i && !cCur(k, lod, tk)) return;
    at('worker');
    if (!i && hasP && farUnp(cMid(m.tx), cMid(m.tz), lodCfg.evictR)) return cClr(k, tk);
    // A flight can abandon the job during any of the awaits above. Copy
    // only when we can transfer to a worker in the same turn. The cached
    // terrain and the eight neighbour buffers are shared by other jobs.
    const own = patched || raw.slice(0), cp = fit?.(m.tx, m.tz, own) || own;
    const dc = dr ? dr.slice(0) : null, ex = tiles.filter(Boolean).map(x => x.slice(0));
    const nb = neighbours.map(x => x.slice(0)), xf = dc ? [cp, dc, ...ex] : [cp, ...ex];
    if (am) xf.push(am.mask.buffer);
    xf.push(...nb);
    const xw = xa?.length || regionalXw?.length ? Float32Array.from([...(xa || []), ...(regionalXw || [])]) : null;
    const b = await runW(chunkTask(manifest,krMod,m.tx,m.tz,{ key:k, lod, buffer:cp, demBuf:dc,
      extraDemBufs:ex, arch:am?.mask, nbBufs:nb, xw, hd:paint, low:lowTiles([dr,...tiles], tSet) },m.kr ? raw : cp), xf);
    if (am) b.arch = am.drop(b.archVeto, b.archRoof);
    if (!i && (!cCur(k, lod, tk) || (hasP && farUnp(cMid(m.tx), cMid(m.tz), lodCfg.evictR)))) { dropBuilt(b); return cClr(k, tk); }
    await it.land;
    const ground = groundInputs(dr, tiles);
    // Initial loads have no update loop to retry a late worker. Read the
    // replacement once here. Further changes go through the normal queue.
    if (retry && ground?.some(expired) && cCur(k, lod, tk)) return build(false);
    const p = { t: 0, k, m, lod, b, sg, i, tk, waitSources, ground, s: it.s ?? it.d ?? 0, y: upBytes(b) };
    at('commit');
    i ? cmtChunk(p) : cmtQ.push(p);
  });

  function pumpQ() {
    while (actJ + cmtQ.length < MAX_J && (tQ.length || cQ.length)) {
      if (tQ.length && (!cQ.length || tQ[0].s <= cQ[0].s)) {
        const it = tQ.shift(); const curT = tLoaded.get(it.k); if ((curT && !curT.fast) || tInFl.has(it.k)) continue;
        const tk = flTok++; tInFl.set(it.k, tk); actJ++; runTJ(it, false, tk);
      } else {
        const it = cQ.shift();
        if (skipC(loaded.get(it.k), inFl.get(it.k), it.lod, cMid(it.m.tx), cMid(it.m.tz))) continue;
        const tk = flTok++; inFl.set(it.k, { lod: it.lod, tok: tk }); actJ++; runCJ(it, false, tk);
      }
    }
  }

  function preempt(x, z) {
    lPX = x; lPZ = z; hasP = true; const cut = lodCfg.evictR;
    for (const [id, e] of ctrls) if (distL(e.cx, e.cz) > cut && !isPin(e.cx, e.cz, cut + 500)) { e.ctrl.abort(); ctrls.delete(id); abF++; }
    cQ.length = tQ.length = 0;
    for (let i = cmtQ.length - 1; i >= 0; i--) {
      const it = cmtQ[i]; if (it.i) continue;
      if (farUnp(it.t ? tMid(it.tx) : cMid(it.m.tx), it.t ? tMid(it.tz) : cMid(it.m.tz), cut + 500)) { (it.t ? tClr : cClr)(it.k, it.tk); dropCommit(it); cmtQ.splice(i, 1); }
    }
    for (const [k, j] of signQ) if (distL(cMid(j.tx), cMid(j.tz)) > 660) cancelSign(k);
  }

  function evictChunk(e) {
    cancelSign(e.key); if (e.pd) { if (!e.walls) drop(e.pd, ROAD_PACK); e.pd = null; pDets = Mx(0, pDets - 1); }
    visual.evict(e); loaded.delete(e.key); if (e.lod === 'near') layWalls(e.tx, e.tz);
    collider.setChunk(e.key, null); collider.setRoad(e.key, null); if (ARCH_ON) archSet(e.key, null); inFl.delete(e.key);
    // The road arrays stayed in memory for the collider and the walkers. With the tile gone nobody reads them, and left to the browser's
    // next big clean up they pile up behind a flight: 47 MB in 40 s at 1,000 km/h on a phone's settings.
    drop(collider._was, ROAD_PACK); collider._was = null;
  }

  // Border tiles can be cached before the player crosses. Invalidate both
  // the meshes and the raw sources for the cells whose provider changed.
  function onWorldChange(kp) {
    lUpT = -1;
    const matches = (k, terrain) => (terrain ? kp.terrainAt : kp.owns)(...k.split(',').map(Number));
    cQ.length = tQ.length = 0;
    for (let i = cmtQ.length - 1; i >= 0; i--) {
      const it = cmtQ[i];
      if (matches(it.k, it.t)) { dropCommit(it); cmtQ.splice(i, 1); }
    }
    for (const e of loaded.values()) if (kp.owns(e.tx, e.tz)) evictChunk(e);
    for (const e of tLoaded.values()) if (kp.terrainAt(e.tx, e.tz)) {
      visual.evict(e); tLoaded.delete(e.key);
    }
    for (const m of [rawC, signC, inFl, liveReads, initialReads, krMetas]) {
      for (const k of m.keys()) if (matches(k, false)) m.delete(k);
    }
    for (const m of [tRawC, tFetch, tInFl, tFast]) {
      for (const k of m.keys()) if (matches(k, true)) m.delete(k);
    }
    for (const k of tDataC.keys()) if (matches(k, true)) forgetGrid(k);
  }

  let winT = 0, lFrT = 0;
  function update(pos, vel = null, force = false, fwdCam = null, ahead = null) {
    if (typeof force === 'object' && force !== null) { fwdCam = force; force = false; }
    if (archM) try { if (archD) { archD = false; archM.flush(archC); } archM.sync(); } catch (e) { archM = null; console.warn(e); }
    let fwd = fwdCam; if (fwdCam?.isCamera) lCam = fwdCam;
    fields?.update(pos);
    // From the air nothing treads the roads. A fast flight built the collision grid of every tile it passed, 160 MB of short-lived
    // lists in 40 s on a phone's settings. Whoever asks for a road still gets its grid at once (roadAt), and the queue goes on, the
    // nearest tile first, as soon as the flight slows or comes down.
    if (!(vel && vel.x * vel.x + vel.z * vel.z > 3600 && pos.y - heightAt(pos.x, pos.z) > 40)) collider.warm(2, pos.x, pos.z);
    // 창 불 점등률: 게임 시계(__game.clockH)가 있으면 시각 곡선(windowRatesForHour: 업무 층은 21시 넘어 꺼지고 주거는 23시부터 잠듦)을 2초마다,
    //   없으면 하늘 시간대 프리셋(setTod) 그대로
    if (--winT <= 0) { winT = 120; windSync(globalThis.__game?.weather); snowLineSync(); { const la = SEOUL_ORIGIN.lat - (pos?.z || 0) / SEOUL_ORIGIN.kz, gy = heightAt(pos?.x || 0, pos?.z || 0), ts = treeSeason(Date.now(), la, gy); SWAY_U.uBloom.value = cherryBloom(Date.now(), la, gy, SEOUL_ORIGIN.lon + (pos?.x || 0) / SEOUL_ORIGIN.kx); SWAY_U.uAut.value = ts.k === 'autumn' ? ts.a : 0; sgSync(ts); const tt = seasonTint(ts); mats.tree1.color.setRGB(tt[0], tt[1], tt[2]); } const h = globalThis.__game?.clockH?.(); if (h >= 0) { const su = sunSetAt(SEOUL_ORIGIN.lat - (pos?.z || 0) / SEOUL_ORIGIN.kz, SEOUL_ORIGIN.lon + (pos?.x || 0) / SEOUL_ORIGIN.kx); _px.uWindowRates.value = windowRatesForHour(h, restDayNow(), su?.set, su?.rise, occK(globalThis.__game?.streamer?.korea?.detectRegion?.(SEOUL_ORIGIN.lat - (pos?.z || 0) / SEOUL_ORIGIN.kz, SEOUL_ORIGIN.lon + (pos?.x || 0) / SEOUL_ORIGIN.kx)?.sido)); } }
    syncBv(pos.x, pos.z);
    if (szA.length && Mh(pos.x - szX, pos.z - szZ) > 60) { szX = pos.x; szZ = pos.z; const u = _px.uSZ.value.fill(0); szA.map(z => [Mh(z[0] - szX, z[1] - szZ), z]).sort((a, b) => a[0] - b[0]).slice(0, 12).forEach(([, z], i) => { u.set(z, i * 8); u[i * 8 + 6] = yellowZone(z); }); }
    lotNext(); visual.prepare(.25);
    treeFocus = pos;
    if (lCam) lCam.updateMatrixWorld(), packTrees(lCam);
    lPX = pos.x; lPZ = pos.z; hasP = true; lSpd = vel ? Mh(vel.x || 0, vel.y || 0, vel.z || 0) : 0; lAlt = pos.y - heightAt(pos.x, pos.z);
    // Over 320 km/h up in the air. Modules that dress the street (public/props-ext) rest until the flight slows down: what they
    // build is centimetres in size and left behind within a second.
    globalThis.__koopRush = lSpd > 90 && lAlt > 60;
    // After 3 s of it, so that a speed around the limit does not drop and fetch tiles in turn. Slower: the full circle at once.
    if (SMALL && lodCfg === UI.lods.low) {
      if (!globalThis.__koopRush) { if (rushT < 0) { rushT = 0; leanCfg(); } rushT = 0; }
      else if (rushT >= 0) { const t = performance.now(); if (!rushT) rushT = t; else if (t - rushT > 3e3) { rushT = -1; leanCfg(); } }
    }
    const now = performance.now(), due = force || now - lUpT >= 160, fast = !force && isFast();
    _px.uTime.value = SWAY_U.uSwayT.value = now * .001;
    krMod?.north?.vehicles?.frame(now,pos);
    { const o = _px.uR01O.value; if (Mh(pos.x - o.x, pos.z - o.z) > 6e3) o.set(Mr(pos.x / 8192) * 8192, 0, Mr(pos.z / 8192) * 8192); }
    townSync(pos.x, pos.z);
    if (due && fast && !cmtNx) cmtNx = true;
    else {
      // The extra slices catch up on preparation, not on disposal. A busy
      // frame may still use any one short slice to retire an old resource.
      const retired = P[7];
      cmtNx = false; flushCommits(1.8);
      // In a fast flight one call prepares for a tenth of its share only, so that showing a tile still fits. One call a frame left
      // the city behind (2 of 45 tiles around the player at 1000 km/h and 13 fps): two calls for each 60th of a second that has
      // passed keep the pace the same on every machine, and all of them together stay under 2 ms of preparing.
      for (let n = fast ? Mn(9, ((now - lFrT) / 17 | 0) * 2 + 1) : 0; n > 0 && cmtQ.length && performance.now() - now < 2; n--) flushCommits(1.8, retired);
      // Slower, a frame has one share for each 60th of a second it took, four at most. Else a phone at 30 fps fills the street in half as fast.
      if (!fast) for (let n = Mn(4, (now - lFrT) / 17 + .5 | 0); n > 1 && cmtQ.length && performance.now() - now < 1.8 * n; n--) flushCommits(1.8, retired);
      lFrT = now;
      if (due && fast) return;
    }
    if (!due) return;
    krMod?.scenery(pos, loaded, collider, treeSeason, seasonTint, THREE, lodCfg === UI.lods.low);
    lUpT = now; const wu = ++upSer;
    if (fwdCam?.isCamera) { fwdCam.getWorldDirection(_cDir); fwd = _cDir; }
    if (zeroHitch && lCam) { zeroHitch.updateFrustum(lCam); zeroHitch.cullChunkDetails(loaded, lCam, 520, isFast(), lPX, lPZ); }
    if (lSpd <= 28 && lAlt <= 160) for (const e of loaded.values()) {
      if (e.waitSources && now >= e.waitSources.next && !inFl.has(e.key)) void retrySources(e, loaded, now);
      // Signs made while the letters of the street before still filled the sheet
      if (e.lod === 'near' && e.signMesh?.userData.lacks && !e.redo && getSignAtlas().room >= Mn(e.signMesh.userData.lacks, 200)) { e.signMesh.userData.lacks = 0; e.redo = 1; e.ps = undefined; }
      if (e.lod !== 'near' || e.signMesh && !e.redo || e.ps === null || signQ.has(e.key) || distL(cMid(e.tx), cMid(e.tz)) > 620) continue;
      e.ps ? enqSign(e.key, e.tx, e.tz, e.ps) : (e.m?.sFile || commSignsMap.has(e.key)) && !e.sf && reqDefSigns(e.key, e);
    }
    let fX = 0, fZ = 0, hF = false; const fv = fwd || vel, fl = fv ? Mh(fv.x || 0, fv.z || 0) : 0;
    if (fl > (fwd ? 1e-3 : 1)) { fX = fv.x / fl; fZ = fv.z / fl; hF = true; }
    // A train knows the next curve. Prioritize its path without enabling
    // flight optimizations that defer nearby signs and building details.
    const lx = ahead?.x ?? pos.x + (vel ? vel.x * 2.5 : 0), lz = ahead?.z ?? pos.z + (vel ? vel.z * 2.5 : 0);
    const scOf = (cx, cz, lim) => {
      const dx = cx - pos.x, dz = cz - pos.z, dn = Mh(dx, dz), d = Mn(dn, Mh(cx - lx, cz - lz));
      return d > lim ? null : { d, s: d / (1 + 1.2 * (hF && dn >= 1 ? Mx(0, Mn(1, (dx * fX + dz * fZ) / Mx(1, dn))) : 0)) };
    };
    // A tile can wait a while for its turn, and at 280 m/s its place in the line is old by then.
    for (const it of cmtQ) if (!it.i) it.s = scOf(it.t ? tMid(it.tx) : cMid(it.m.tx), it.t ? tMid(it.tz) : cMid(it.m.tz), Infinity).s;
    if (!krProm && nearKr(pos.x, pos.z)) enableKorea().catch(() => {});

    const pttx = Mf(pos.x / TERRAIN_TILE_SIZE), pttz = Mf(pos.z / TERRAIN_TILE_SIZE), tR = lodCfg.midR + 500, tEv = lodCfg.evictR + 500, tSp = Mc(tR / TERRAIN_TILE_SIZE) + 1;
    tQ.length = 0;
    for (let dz = -tSp; dz <= tSp; dz++) for (let dx = -tSp; dx <= tSp; dx++) {
      const tx = pttx + dx, tz = pttz + dz, k = tKeys.get(tKey(tx, tz)) ?? (krMod?.inKoreaTile(tx, tz) ? terrainTileKey(tx, tz) : undefined);
      if (k === undefined) continue; const s = scOf(tMid(tx), tMid(tz), tR); if (!s) continue;
      const cur = tLoaded.get(k); if (cur) {
        cur.wu = wu;
        if (!cur.fast || lSpd > 28 || (!cur.groundChanged && krMod?.demWait?.(tx, tz))) continue;
      }
      // The point 2.5 seconds ahead can reach past the eviction circle.
      // A worker result from there would be dropped on arrival and queued
      // again next update. Keep the same pin exceptions as the commit path.
      if (!tInFl.has(k) && !farUnp(tMid(tx), tMid(tz), tEv)) tQ.push({ k, tx, tz, ...s });
    }
    tQ.sort((a, b) => a.s - b.s);
    for (const e of tLoaded.values()) if (e.wu !== wu && farUnp(tMid(e.tx), tMid(e.tz), tEv)) {
      visual.evict(e); tLoaded.delete(e.key); tInFl.delete(e.key); stages.drop(e.key);
      // After a long jump the original Seoul file alone is enough for a return.
      // Keep nearby heights, pinned arrivals and regional DEM retries intact.
      if (tSet.has(e.key) && tRawC.has(e.key) && farUnp(tMid(e.tx), tMid(e.tz), tEv + TERRAIN_TILE_SIZE)) forgetGrid(e.key, tRawC.get(e.key));
    }

    const ptx = Mf(pos.x / CHUNK_SIZE), ptz = Mf(pos.z / CHUNK_SIZE), sp = Mc(lodCfg.midR / CHUNK_SIZE) + 1;
    // A jump can own neighbours before their reads are registered.
    if (!pins.size && krMetas.size) trimLandHints(krMetas, ptx, ptz, sp, loaded, rawC, inFl, liveReads, initialReads, signQ);
    cQ.length = 0;
    for (let dz = -sp; dz <= sp; dz++) for (let dx = -sp; dx <= sp; dx++) {
      const tx = ptx + dx, tz = ptz + dz, gm = getMeta(tx, tz); if (!gm) continue;
      const [k, m] = gm, cx = cMid(tx), cz = cMid(tz), s = scOf(cx, cz, lodCfg.midR); if (!s) continue;
      // Mid has no junction masks. An outlying approach under the player
      // must retain its near paint even when the owning centre is distant.
      const b = m.reach, cur = loaded.get(k);
      const lod = s.d <= lodCfg.nearR || b && Mx(b[0]-pos.x,b[1]-pos.z,pos.x-b[2],pos.z-b[3]) < (cur?.lod==='near'?160:120) ? 'near' : 'mid';
      if (cur) cur.wu = wu;
      if (!skipC(cur, inFl.get(k), lod, cx, cz) && !farUnp(cx, cz, lodCfg.evictR)) cQ.push({ k, m, lod, ...s });
    }
    cQ.sort((a, b) => a.s - b.s); pumpQ();
    for (const e of loaded.values()) if (e.wu !== wu && farUnp(cMid(e.tx), cMid(e.tz), lodCfg.evictR)) {
      evictChunk(e);
    }
  }

  // A direct jump can precede Korea startup. In that case readH clamps
  // to the Seoul overview edge, even for an island off Busan. Share just
  // the destination grid. Leave meshes and neighbours to update().
  async function ensureArrivalGround(x, z) {
    if (getCachedT(x, z)) return;
    if (nearKr(x, z)) await enableKorea();
    await fetchTRaw(Mf(x / TERRAIN_TILE_SIZE), Mf(z / TERRAIN_TILE_SIZE), false);
  }

  async function ensureInitial(x, z, onP) {
    const pin = { x, z }; pins.add(pin);
    try {
      if (nearKr(x, z)) await enableKorea();
      if (hasP && Mh(x - lPX, z - lPZ) > lodCfg.evictR) preempt(x, z);
      lPX = x; lPZ = z; hasP = true;
      const [stx, stz] = chunkCoords(x, z), tJ = [], seenT = new Set(), cJ = [], cKs = new Set(), sH = [];
      n3((dx, dz) => {
        const cx = stx + dx, cz = stz + dz, ttx = Mf(cx / 2), ttz = Mf(cz / 2), tk2 = terrainTileKey(ttx, ttz);
        if ((tSet.has(tk2) || krMod?.inKoreaTile(ttx, ttz)) && !seenT.has(tk2)) {
          seenT.add(tk2);
          const tile = tLoaded.get(tk2);
          if (!tile || (tile.fast && (tile.groundChanged || !krMod?.demWait?.(ttx, ttz)))) {
            const tk = flTok++;
            tInFl.set(tk2, tk);
            tJ.push({ k: tk2, tx: ttx, tz: ttz, tk, d: Mh(tMid(ttx) - x, tMid(ttz) - z) });
          }
        }
        const gm = getMeta(cx, cz); if (!gm) return;
        const [k, m] = gm; cKs.add(k); const cur = loaded.get(k);
        if (cur?.lod === 'near' && !staleChunk(cur)) {
          // A return to the same place can repair the terrain below an
          // already visible chunk during the terrain pass that follows.
          if (cur.ground) cJ.push({ k, m, lod: 'near', check: cur, d: Mh(dx, dz) });
          if (inFl.get(k)?.lod === 'mid') inFl.delete(k);
          if (signWidthsReady && !cur.signMesh && cur.ps !== null) sH.push((async () => {
            const sg = cur.ps ?? await fetchSigns(k, m, false);
            if (sg && loaded.get(k) === cur && !cur.signMesh && cur.ps !== null) {
              cancelSign(k);
              const ctx = sCtx(cur.group, collider.byChunk.get(k), k);
              attSign(cur, buildSignChunkMesh(sg, heightAt, sgI, ctx), ctx, true);
            }
          })());
          return;
        }
        const tk = flTok++; inFl.set(k, { lod: 'near', tok: tk, imm: true }); cJ.push({ k, m, lod: 'near', tk, d: Mh(dx, dz) });
      });
      const prQ = (q, s) => { for (let i = q.length - 1; i >= 0; i--) if (s.has(q[i].k)) q.splice(i, 1); };
      prQ(tQ, seenT); prQ(cQ, cKs);
      for (let i = cmtQ.length - 1; i >= 0; i--) { const it = cmtQ[i]; if (!it.i && (it.t ? seenT : cKs).has(it.k)) { (it.t ? tClr : cClr)(it.k, it.tk); dropCommit(it); cmtQ.splice(i, 1); } }
      tJ.sort((a, b) => a.d - b.d); cJ.sort((a, b) => a.d - b.d);
      // 청크 원본은 지형과 워커 준비를 기다리지 않고 지금 받기 시작한다. runCJ가 같은 요청(initialReads, rawC)을 이어 쓴다.
      for (const j of cJ) if (!j.check) n3((a, b) => { const g = getMeta(j.m.tx + a, j.m.tz + b); if (g) fetchRaw(g[0], g[1], false).catch(() => {}); });
      const tot = Mx(1, tJ.length + cJ.length); let done = 0;
      // 지형은 메인 스레드에서 만든다. 그동안 도로와 건물은 자료를 받아 워커에서 만들고, 화면에는 지형이 확정된 뒤에 붙인다.
      const walls = krMod?.north?.prime(x, z, collider);
      const land = Promise.all([walls, ...tJ.map(j => runTJ(j, true).then(() => onP?.(++done / tot)))]);
      land.catch(() => {});
      for (const j of cJ) if (!j.check) Object.assign(j, { walls, land });
      await Promise.all([land, ...cJ.map(async j => {
        if (!j.check) await runCJ(j, true);
        else if (await land, loaded.get(j.k) === j.check && staleChunk(j.check)) {
          j.tk = flTok++;
          inFl.set(j.k, { lod: j.lod, tok: j.tk, imm: true });
          await runCJ(j, true);
        }
        onP?.(++done / tot);
      })]);
      if (sH.length) await Promise.all(sH);
      flushCommits(0);
      if (initialAtlas) { zeroHitch?.initTexture?.(initialAtlas); initialAtlas = null; }
    } finally { pins.delete(pin); early?.hd.then(h => h.patience()).catch(() => {}); early = null; rest(); }
  }

  const deckHeightAt = createDeckSampler(loaded, () => totCmt);
  const p95 = () => { const n = Mn(P[9], 1024); return n ? +Array.from(cMsRing.subarray(0, n)).sort((a, b) => a - b)[Mn(n - 1, Mf(.95 * n))].toFixed(2) : 0; };

  let snowCrew, crewFactory, loadingCrew = false;
  function updateSnowCrew(dt, pos, weather, lights) {
    if (!(weather.lying >= .22)) {
      snowCrew?.dispose();
      snowCrew = null;
      return;
    }
    // A late import only installs the factory. Check the weather again before attaching.
    if (!crewFactory && !loadingCrew) {
      loadingCrew = true;
      Promise.all([
        import('./snow-crew.js'),
        import(/* @vite-ignore */ new URL('people/snow-worker.js', document.baseURI).href)
      ]).then(([m, people]) => {
        crewFactory = () => m.createCrew(scene, { collider, roadSegsAround, entrancesNear, blocksEntrance, snowPaths: _px.uSweep.value }, people.snowWorker);
      }).catch(e => {
        console.warn(e);
        setTimeout(() => loadingCrew = false, 30000);
      });
    }
    if (crewFactory) {
      snowCrew ??= crewFactory();
      snowCrew.update(dt, pos, weather, lights);
    }
  }

  return {
    // A replacement may own the ground too. Keep the same projected outlines
    // when the near model streams out, without clearing the whole load radius.
    get treeClear() { return treeClearC; },
    yardExclusions: lmEx.filter((e, i) => e.poly && SEOUL_HERO_LANDMARKS[i].excludeYards).map(e => e.poly),
    // The same polygons stay in yardExclusions for open-ground lamps.
    yardClips: lmEx.flatMap(({ poly }, i) => {
      const { name, yardFootprints } = SEOUL_HERO_LANDMARKS[i];
      if (!poly || !yardFootprints) return [];
      const blocks = yardFootprints.map(({ tx, tz, h, pts }) => ({ tx, tz, h, pts: new Float32Array(pts) }));
      return [{ name, poly, blocks }];
    }),
    // Instanced archetypes keep their own bounds outside the tile shells.
    facadeTiles: ARCH_ON ? null : loaded, root, mats, hlod, lakeUniforms: lakeMat.uniforms, collider, terrainHeightAt: readH, groundReady: (x, z) => !!getCachedT(x, z),
    shopsAt, // 청크의 실제 가게 목록 [x, z, 방향, 분류, 이름] (자동 생활 가게 고르기)
    archNear: (cam, normalNear) => archM?.cameraNear(cam, normalNear) ?? normalNear,
    arch: () => ({ chunks: archC.size, ...(archM?.stats() || { on: ARCH_ON }) }),
    // Traffic and collision use CPU data. Decorative meshes need a drawn host.
    isChunkLoaded: (tx, tz, visible) => {
      const tile = loaded.get(chunkKey(tx, tz));
      return visible ? isTilePresented(tile) : !!tile;
    },
    // Boards of a tile once more, when a market has come or gone (public/markets/floor.js). The old ones hang until the new ones are ready.
    redoSigns: k => {
      const e = loaded.get(k);
      if (!e || e.lod !== 'near' || e.ps !== null) return;
      e.redo = 1;
      if (e.m.sFile || commSignsMap.has(k)) { e.ps = undefined; reqDefSigns(k, e); }
      else { e.ps = []; enqSign(k, e.tx, e.tz, e.ps); }
    },
    signState: (tx, tz) => { const e = loaded.get(chunkKey(tx, tz)); return !e || e.lod !== 'near' ? 0 : e.signMesh || e.ps === null ? 2 : 1; }, // 간판: 0 없음(먼 청크), 1 만드는 중, 2 다 만듦 (일과 목표 가게, public/npc/life-goal.js)
    get rail() { return rail; },
    reserveRail(r) {
      rail = r;
      r.refresh(tPools, loaded, farBv, streetTreeX, cmtQ);
      treeDirty = true;
      bvCmt = -1;
    },
    prime: shell?.prime,
    advanceUploads: shell?.advance,
    get pendingUploads() { return shell?.pending || 0; },
    // Chunk and DEM jobs still in flight: key, stage and seconds waited there.
    inFlight: () => [...stages.list(), { workerJobs: pendingJobs.size, busy: workers.map(w => w.busy) }],
    hasTerrainAt: (x, z) => !!getCachedT(x, z),
    isFastFlight: isFast, get committedCount() { return totCmt; }, get terrainLoaded() { return tLoaded.size; }, get signRev() { return sgRev; }, get korea() { return krMod === krPubOf ? krPub : (krPubOf = krMod, krPub = krMod?.krPublic ? krMod.krPublic(krMod) : krMod); }, enableKorea,
    getCommunity: () => communityData,
    addLiveCommunityPlace(p) {
      if (!p) return;
      communityData ||= { version: 1, places: [], buildings: [], signs: [], contributors: [] };
      const idx = (communityData.places ||= []).findIndex(x => x.id === p.id);
      if (idx >= 0) communityData.places[idx] = p; else communityData.places.unshift(p);
    },
    // 청크 밖(캠퍼스 존 등)에서 청크 가로수와 같은 나무를 세운다. kind: 'pine' | 'zelk' | 'gink', mats: 인스턴스 행렬(16 × n, 배율 = 나무 높이 m),
    // bs: 경계 구 [x, y, z, r]. 반환: 해제 함수. 청크 나무와 같은 풀,재질을 쓰므로 Draw Call 이 늘지 않는다.
    addTrees(kind, mats, bs, treeReach) { // treeReach: metres to which these trees keep their full model
      const it = assemble({ lod: 'near', tx: kind === 'gink' ? 1 : 0, tz: 0, [kind === 'pine' ? 'trees0Mats' : 'trees1Mats']: mats, treeBs: bs, treeReach }); // tx 홀짝이 은행/느티를 고른다
      let st; do st = it.next(); while (!st.done); // assemble 은 프레임 예산용 제너레이터다. 나무 몇 그루라 한 번에 끝까지 돌린다.
      const g = st.value;
      root.add(g);
      // Pooled crowns and trunks are not children of g. Share its visibility
      // bit with both ranges without releasing their instance matrices.
      for (const h of g.userData.shell || []) { h.vis = g; attachTrees(h); }
      treeDirty = true;
      const free = () => { shellFree(g); treeDirty = true; root.remove(g); g.traverse(o => o.isInstancedMesh && o.dispose()); };
      free.group = g;
      return free;
    },
    setSpikeLabel: l => { spLbl = l || null; }, drainDisposals,
    get windowRates() { return _px.uWindowRates.value.slice(); }, litShops: spill.fronts,
    setTreePlacer: fn => { bvFn = fn; bvCmt = -1; }, get treePlacer() { return bvFn; }, setMoreTrees: fn => { bvMore = fn; bvCmt = -1; farBv.forEach(v => { v.e = 0; }); }, setTreeGrid: g => { bvReal = g || BV_EST; bvCmt = -1; }, setTreeSignals: a => { const k = a.map(p => (p.x | 0) + ',' + (p.z | 0)).sort().join(); if (k === bvSigKey) return; bvSigKey = k; bvSig = a; if (bvRaw) applyBv(...bvRaw); }, setTreeAvoid: a => { bvAv = a || []; bvCmt = -1; }, get boulevardTrees() { return bvList; },
    update, ensureInitial, ensureArrivalGround, preempt, flushCommits, nearestRoad, roadSegsAround, roadWaysAround, roadsOfChunk, deckHeightAt,
    // A service clock must not depend on which detailed tiles are in
    // one player's cache. Rail profiles use the common overview DEM.
    railGround: (x,z,grid) => {
      // Whole runs are compiled before the first regional tile is visible.
      // Never cache a sea-level station while the national DEM is loading.
      const t=inOv(x,z)?OV:grid;
      return t?sampleTri(t.heights,t.nx,t.nz,t.x0,t.z0,t.cell,x,z,t.cover):_kr?.macroHeightAt(x,z) ?? 0;
    },
    relief: { hoursRevision: 0,
      updateRooms(g, shop) {
        const range = g.userData.shell?.find(h => h.vis?.geometry === shop);
        if (range) shell.recolor(range, shop.userData.rooms);
        else shop.attributes.color.needsUpdate = true;
      },
      roomLayer, tracePass, strips: STRIPS, mask: uRelief.value, at: uReliefAt.value, tiles: loaded, wasRead, wall: mats.wall, night: _px.uNight },
    setWallCutaway, metroOpening, holes: _px.uHo.value, setHeightHook: f => { hOv = f; },
    schoolZones: a => { szA = a; szX = 1e9; }, // zones near the player once outside Seoul (public/lib/school-zones.js)
    lampBody,
    setQuality: lv => { rushT = 0; lodCfg = leanCfg() || UI.lods[lv] || UI.lods.high; shEn = lv !== 'low' || !!globalThis.__koopRenderer; setSignFaces(!globalThis.__koopLean); for (const e of tLoaded.values()) e.mesh.receiveShadow = shEn; },
    // The wide ground and how its tiles are named (src/webgpu/cull/overview.js).
    get overview() { return _ovRef && { ground: _ovRef, tile: TERRAIN_TILE_SIZE, key: tKey }; },
    // A wider circle than that of the quality, or none again (src/webgpu/far-city.js).
    get circle() { return lodCfg; }, setReach: f => { const base = lodCfg.base || lodCfg; lodCfg = f ? { ...base, ...f, base } : base; },
    setSignGlow: v => { setSignGlow(sgI = v); },
    // The wind that bends the trees, for cloth outside the bundle (uWind, uSwayT: tree-wind.js).
    sway: SWAY_U,
    // 유리, 창, 상가 유리, 호수, 젖은 노면이 비추는 하늘색(uSkyTint)을 흐린 정도(0~1)에 맞춘다.
    setSkyCover: o => { o = cl01(o); if (Math.abs(o - skyO) > 2e-3 || (o !== skyO && (o === 0 || o === 1))) { skyO = o; skySync(); } },
    setGroundFill: hex => { lGFill = hex; [mats.road, terrainMat, plazaMat].forEach(m => m.emissive.setHex(hex)); krMod?.setGroundFill(hex); },
    setTod: p => {
      // One asynchronous fetch at dusk. The unbound sampler is black while loading.
      if (p?.nightFactor > .3) nightMap ??= loadPbr('textures/seoul-night.webp', false, 1).then(t => {
        if (t) { t.anisotropy = 1; nightTex = t; pbrTexs.push(t); zeroHitch?.initTexture?.(t); cityMap(); }
      });
      cityNight = p?.nightFactor > .3; cityMap();
      setParallaxNight(p?.nightFactor ?? 0); { const r = WINDOW_LIGHT_RATES[p?.id] ?? WINDOW_LIGHT_RATES.noon; _px.uWindowRates.value = restDayNow() ? restRates(r) : r; } _px.uFacadeFill.value = p?.facadeFill ?? 0; skyEve = p?.eve ?? 1; skyTod = p?.id; skyDark = p?.dark || 0; skySync();
      const u = lakeMat.uniforms;
      if (p?.phi != null && p?.theta != null) { const ph = p.phi * MPI / 180, th = p.theta * MPI / 180, sp = Ms(ph); u.uSunDir.value.set(sp * Ms(th), Mco(ph), sp * Mco(th)).normalize(); u.uSunDir.value.toArray(uTown.value); }
      if (p?.sunColor != null) u.uSunCol.value.setHex(p.sunColor);
      if (p?.fogColor != null) u.uFogCol.value.setHex(p.fogColor);
      if (p?.fogNear != null) u.uFogNear.value = p.fogNear;
      if (p?.fogFar != null) u.uFogFar.value = p.fogFar;
    },
    frostGrid:_px.uFrostGrid.value,
    snowPaths: _px.uSweep.value, updateSnowCrew,
    setWeatherPbr, ensurePbrTextures: () => Promise.race([Promise.all([pbrP, tGlbP]), new Promise(r => setTimeout(r, 25000))]).then(() => pbrTexs) /* late pictures and trees take their place by themselves */, getPbrTextures: () => pbrTexs,
    // Called when the start button is up. A fast line brings the full ground pictures at once, a slow one after the city around the player.
    sharpenGround(renderer) {
      if (!renderer.isWebGLRenderer || globalThis.__koopLite?.plain) return;
      import(/* @vite-ignore */ new URL('lib/ground-scans.js', document.baseURI).href).then(({ fullScans, quietLine, lineRate }) => {
        const fast = lineRate(performance.getEntriesByType('resource')) > 3000, cover = document.getElementById('loading'); // 24 Mbit/s
        return fullScans({
          renderer, street, load: name => loadPbr('textures/' + name + '.webp', false, 1, true), again: () => startScans(loadPbr),
          quiet: () => fast ? null : quietLine({ playing: () => !cover || getComputedStyle(cover).display === 'none', busy: () => cQ.length + tQ.length + inFl.size + tInFl.size + cmtQ.length > 0 }),
        });
      }).catch(e => console.warn('[ground]', e));
    },
    resetPerfCounters: () => P.fill(0),
    stats() {
      let near = 0, mid = 0, sf = 0; for (const e of loaded.values()) { e.lod === 'near' ? near++ : mid++; if (e.sf) sf++; }
      const zh = mkO(UI.zhK, [cmtQ.length, signQ.size, P[0], P[1], P[2], lCmt, totCmt, P[3], P[4], P[5], P[6], P[8], P[7], pDisp.length, sf, p95()]);
      return mkO(UI.stK, [near, mid, loaded.size, nChunks ??= Object.keys(manifest.chunks).length, cQ.length + tQ.length, inFl.size + tInFl.size, MAX_J, cmtQ.length, abF, workers.length, totBF, hlod ? hlod.mesh.count : 0, tLoaded.size, tDataC.size, tSet.size, zh]);
    },
  };
}

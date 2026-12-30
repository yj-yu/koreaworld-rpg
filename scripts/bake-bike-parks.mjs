#!/usr/bin/env node
/**
 * bake-bike-parks.mjs, 따릉이 대여소(13),공원 정자(14),벤치 가로등(15),한강공원 난간,파고라,매점(28,29,30)을
 * 빌드 단계에서 배치(A48 bake 형식 행). 판정은 옛 런타임 src/props/rooftop-props.js rebuild(,R14 구간)를 그대로 옮긴 것.
 *   입력: public/data/{subway-stations,ddareungi-parks,seoul-parks,hanriver-parks}.json + 청크(워커 Near 결과의 충돌체,도로 조각) + DEM(heightAt,cover).
 * 출력: public/chunks/bake.json(, bake-props bakeSlot, 슬롯마다 그 슬롯 행만 교체, 0.1m). 런타임은 rebuild 끝에 400m 안 행을 put만, 대여소 자리는 far(bikes) 간격 판정에도 씀.
 * 사용: node scripts/bake-bike-parks.mjs [--check]
 * 옛 런타임과 다른 점(절차적 추정 그대로, BLDG-C103):
 *   - 대여소 탐욕 배치(36m 간격)를 플레이어 주변 320m가 아니라 전체 앵커 순서(지하철역 → 따릉이 공원)로 한 번, 위치가 플레이어 위치에 따라 바뀌지 않음
 *   - 버스 정류장,지하철 출입구 메시 회피(9.5m)는 그 모듈(src/subway.js*src/props/bus-stop-placement.js,streetlight-placement.js, 다른 루프, 사용만)을
 *     여기서 같은 입력으로 돌려 재현: 지하철 = 청크 스냅 뒤 출구 캐노피,폴대, 버스 = 앵커 자리를 플레이어로 본 반경 420m 배치(가로등 회피 포함). --no-avoid로 끄면 비교용
 */
import fs from 'node:fs';
import path from 'node:path';
import { placementCells, propTerrain, roadSurface } from './lib/prop-surface.mjs';
import { pathToFileURL } from 'node:url';
import { bakeSlot, FILES, heightAt } from './bake-props.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), P = f => pathToFileURL(path.join(ROOT, f)).href;
const CD = path.join(ROOT, 'public/chunks'), man = JSON.parse(fs.readFileSync(path.join(CD, 'manifest.json'), 'utf8'));
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));
const { decodeTerrainOverview } = await import(P('src/chunk-format.js'));
const { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } = await import(P('src/districts.js'));
await import(P('scripts/lib/world-static.mjs'));

// 워커를 Node에서 돌려 Near 결과(충돌체,roadSegs)를 얻음, 런타임과 같은 코드
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
const { nearBuilder } = await import(P('scripts/lib/near-builder.mjs'));
const buildNear = await nearBuilder(man.grid, OV);
const demF = (tx, tz) => { const t = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)); return fs.existsSync(t) ? ab(t) : null; };
const { ChunkCollider, pointInPoly } = await import(P('src/streamer.js'));
const coll = new ChunkCollider(), segs = placementCells(150), ways = new Map(), done = new Set();
// 렌더된 지면: 워커 Near road 버퍼(차도,보도 리본,연석)의 윗면 삼각형(|ny| > 0.7) 최고 y, 4m 격자. 없으면 DEM heightAt(지형 메시)
const surfAt = (x, z) => surface.at(x, z) ?? heightAt(x, z);
// 발판 여러 점의 렌더 지면 중 최고(어느 점도 묻히지 않게), 점끼리 0.15m 넘게 다르면(연석,경사에 걸침) null → 다음 후보 자리로
const groundOf = pts => { const h = pts.map(([x, z]) => surfAt(x, z)), hi = Math.max(...h); return hi - Math.min(...h) > .15 ? null : hi; };
const need = async (x, z, r) => {
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) {
    const k = tx + ',' + tz, f = path.join(CD, `c_${tx}_${tz}.bin`);
    if (done.has(k)) continue;
    done.add(k);
    if (!fs.existsSync(f)) continue;
    const last = await buildNear(k, ab(f), demF(Math.floor(tx / 2), Math.floor(tz / 2)));
    coll.setChunk(k, last.coll || []);
    surface.add(last.road);
    ways.set(k, last.roadSegs || []);
    for (const w of last.roadSegs || []) if (w.c <= 5 && w.pts) for (let i = 0; i + 1 < w.pts.length; i++) {
      const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1];
      segs.add({ c: w.c, w: w.w, ax, az, bx, bz }, ax, az, bx, bz);
    }
  }
};

const { hasTerrainAt, coverAt } = propTerrain(OV, demF);

// ── 옛 런타임과 같은 상수,도우미(src/props/rooftop-props.js 33b26076) ──
const SLIDE = [14, -14, 22, -22, 32, -32, 44, -44, 56, -56, 6, -6];
const PAV_PTS = [[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]];
const HR = [[28, 2.4, .3], [29, 2.1, 1.6], [30, 2.4, 1.4]];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const segD = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, L = dx * dx + dz * dz || 1e-9, t = clamp(((x - a) * dx + (z - b) * dz) / L, 0, 1); return Math.hypot(x - a - dx * t, z - b - dz * t); };
const d2 = (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2;
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = v => (v - LON) * kx, toZ = v => (LAT - v) * kz;
const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
const zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const inR = (x, z) => coll.roofAt(x, z, 1e9) > -1e8;
const rd = (x, z, s) => segD(x, z, s.ax, s.az, s.bx, s.bz) - s.w * .5;
const blk = (x, z, r = 8) => lms.some(l => inHeroLandmarkExclusion(l, x, z, r)) || zones.some(p => pointInPoly(x, z, p));
const clearR = (x, z, pad) => {
  if (inR(x, z) || coverAt(x, z) == 3) return 0;
  for (const s of segs.at(x, z, 90)) {
    if (Math.abs((s.ax + s.bx) * .5 - x) > 90 || Math.abs((s.az + s.bz) * .5 - z) > 90) continue;
    if (rd(x, z, s) < pad) return 0;
  }
  return 1;
};
const spanH = (pts, pad, lim) => {
  let lo = 1e9, hi = -1e9;
  for (const [x, z] of pts) {
    if (!clearR(x, z, pad) || blk(x, z, 2)) return null;
    const y = heightAt(x, z);
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  return hi - lo <= lim ? lo : null;
};
const far = (arr, x, z, r) => !arr.some(([a, b]) => d2(a, b, x, z) < r * r);
const bikePts = (cx, cz, tx, tz, nx, nz) => [-2.55, 0, 2.55].flatMap(u => [-.68, 1.02].map(v => [cx + tx * u - nx * v, cz + tz * u - nz * v]));
const rPts = (cx, cz, tx, tz, nx, nz, u, v) => [[cx + tx * u + nx * v, cz + tz * u + nz * v], [cx - tx * u + nx * v, cz - tz * u + nz * v], [cx + tx * u - nx * v, cz + tz * u - nz * v], [cx - tx * u - nx * v, cz - tz * u - nz * v]];

const rows = {}, row = (slot, x, y, z, yaw) => (rows[slot] ||= []).push([x, y, z, yaw]);
const st = J('subway-stations.json'), stations = Array.isArray(st) ? st : st.stations;
// 실제 따릉이 대여소(Overture ODbL, public/data/seoul-transit-points.bin kind 1)가 있으면 그 자리만 쓴다(근사 앵커 대체, 세 번째 값 2 = 실측).
// 없으면 옛 근사 앵커(지하철역 + 한강공원 진입로).
const { parseTransitPoints, TRANSIT_KIND } = await import(P('src/transit-points.js'));
const TP_FILE = path.join(ROOT, 'public/data/seoul-transit-points.bin');
const tp = fs.existsSync(TP_FILE) ? parseTransitPoints(fs.readFileSync(TP_FILE)) : null;
const realB = [];
for (let i = 0; i < (tp?.count || 0); i++) if (tp.kinds[i] === TRANSIT_KIND.BIKE) realB.push([tp.xs[i], tp.zs[i], 2]);
const bAnc = realB.length ? realB : [...stations.map(s => [toX(s.lon), toZ(s.lat), 0]), ...J('ddareungi-parks.json').map(([la, lo]) => [toX(lo), toZ(la), 1])];
const SNAP_REAL = 30; // 실측 대여소는 점에서 30 m 안 보도에만 둔다
// A rotated foot extends at most hypot(2.55, 1.02) m from the centre.
// Only measured anchors have a hard snap limit. Legacy park and station
// estimates still see every road surface.
const surface = realB.length ? roadSurface(realB, SNAP_REAL + 3) : roadSurface();

// 옛 런타임 avoid(9.5m): 버스 정류장(bus-stops) + 지하철 지상 출구(seoul-metro-network InstancedMesh들) 중 플레이어 400m 안
const AVOID = !process.argv.includes('--no-avoid');
const THREE = await import(P('src/three-ns.js'));
// subway.js의 CSS import,모듈 첫 줄 fetch('data/subway-meta.json')는 scripts/lib/node-shim.mjs가 받음(bake-props.mjs가 import)
const { createSubwaySystem } = await import(P('src/subway.js'));
const { stopAnchors, placeBusStops } = await import(P('src/props/bus-stop-placement.js'));
const { placeStreetlights, createStreetlightPlacementScratch } = await import(P('src/props/streetlight-placement.js'));
const { createPropBlocker } = await import(P('src/props/streetlights.js'));
const { buildRoadGraph } = await import(P('src/traffic/index.js'));
const { fuseBusStops } = await import(P('public/traffic-ext/regional.js'));
const waysAround = (x, z, r) => { const out = []; for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) out.push(...(ways.get(tx + ',' + tz) || [])); return out; };
const stub = { roadSegsAround: (x, z, r, mc = 9) => segs.at(x, z, r + 60).filter(s => s.c <= mc && Math.min(Math.hypot(s.ax - x, s.az - z), Math.hypot(s.bx - x, s.bz - z)) < r + 60), collider: coll, isChunkLoaded: () => true, hasTerrainAt, roadWaysAround: waysAround };
let metro = [], busAnch = [], isBlocked, lampScratch;
if (AVOID) {
  for (const s of stations) await need(toX(s.lon), toZ(s.lat), 200);
  // subway.js는 역 안내 UI(DOM)도 만들므로 빈 DOM 대역, 배치(출구 스냅)에는 쓰이지 않음
  const dom = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k in t ? t[k] : (t[k] = dom()), set: (t, k, v) => (t[k] = v, true), apply: () => dom(), construct: () => dom() });
  globalThis.document ??= dom(); globalThis.window ??= globalThis;
  const sub = createSubwaySystem({ scene: new THREE.Scene(), origin: man.origin, heightAt, mapRoads: man.mapRoads, streamer: stub, stationsRaw: st });
  sub.refreshHeights();
  const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();
  (sub.root || sub.group)?.children?.forEach(im => { if (!im.isInstancedMesh) return; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M4); V3.setFromMatrixPosition(M4); metro.push([V3.x, V3.z]); } });
  const g = buildRoadGraph(man.mapRoads, man.places, man.zones);
  fuseBusStops(g, tp, 0); // TRANSIT_KIND.BUS // 런타임과 같은 실제 정류장 앵커
  busAnch = stopAnchors(g);
  isBlocked = createPropBlocker({ manifest: man, streamer: stub, coll });
  lampScratch = createStreetlightPlacementScratch();
}
const avoidAt = async (px, pz) => {
  if (!AVOID) return [];
  await need(px, pz, 480);
  const roads = waysAround(px, pz, 480);
  const lamps = placeStreetlights({ roads, cx: px, cz: pz, R: 420, maxCount: 600, heightAt, coverAt, isBlocked, requireSidewalk: true }, lampScratch);
  const stops = placeBusStops({ anchors: busAnch, roads, cx: px, cz: pz, R: 420, heightAt, coverAt, isBlocked, avoid: lamps });
  return [...stops.map(p => [p.x, p.z]), ...metro].filter(([x, z]) => d2(x, z, px, pz) < 160000);
};

// 따릉이 대여소 (지하철역 출구 + 공원 진입로 보도 스냅)
const bikes = placementCells(36);
for (const [ax, az, isPark] of bAnc) {
  const real = isPark === 2;
  if (!far(bikes.at(ax, az, 36), ax, az, real ? 24 : 36)) continue;
  await need(ax, az, 200);
  const avoid = await avoidAt(ax, az);
  const near = segs.at(ax, az, real ? SNAP_REAL : 95).filter(s => s.c <= 4 && s.w >= 6).map(s => [segD(ax, az, s.ax, s.az, s.bx, s.bz), s]).filter(e => e[0] < (real ? SNAP_REAL : 95)).sort((a, b) => a[0] - b[0]);
  let ok = 0;
  for (let ni = 0; ni < Math.min(14, near.length) && !ok; ni++) {
    const s = near[ni][1], dx = s.bx - s.ax, dz = s.bz - s.az, L = Math.hypot(dx, dz);
    if (L < 6) continue;
    const tx = dx / L, tz = dz / L, t0 = clamp(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0, 1), fx = s.ax + dx * t0, fz = s.az + dz * t0;
    for (const sd of [1, -1]) {
      const nx = tz * sd, nz = -tx * sd;
      for (const ex of [1.85, 2.35, 1.45, 2.95]) {
        for (const al of SLIDE) {
          const cx = fx + tx * al + nx * (s.w * .5 + ex), cz = fz + tz * al + nz * (s.w * .5 + ex);
          if (real && d2(cx, cz, ax, az) > SNAP_REAL * SNAP_REAL) continue;
          if (!far(avoid, cx, cz, 9.5) || !far(bikes.at(cx, cz, 36), cx, cz, real ? 24 : 36)) continue;
          const feet = bikePts(cx, cz, tx, tz, nx, nz);
          const y0 = spanH(feet, .32, .45);
          const gy = y0 != null && groundOf(feet);
          if (gy != null && gy !== false) { row(13, cx, gy, cz, Math.atan2(-nx, -nz)); // 옛 y0 + SW_Y(차로 등급별 보도 높이 0.46~0.5, 실제 보도 윗면보다 약 0.25m 높고, 보도 없는 곳도 들어 올려 56개 중 51개가 0.15m 넘게 뜸)
            bikes.add([cx, cz], cx, cz); ok = 1; break; }
        }
        if (ok) break;
      }
      if (ok) break;
    }
  }
  if (!ok && isPark === 1) for (let r = 0; r <= 32 && !ok; r += 8) for (let k = 0; k < (r ? 8 : 1); k++) {
    const a = k * .7854, cx = ax + Math.cos(a) * r, cz = az + Math.sin(a) * r, y0 = spanH(bikePts(cx, cz, 1, 0, 0, -1), .32, .45);
    const gy = y0 != null && far(avoid, cx, cz, 9.5) && groundOf(bikePts(cx, cz, 1, 0, 0, -1));
    if (gy != null && gy !== false) { row(13, cx, gy, cz, 0); bikes.add([cx, cz], cx, cz); ok = 1; break; }
  }
}

// 공원 정자,벤치 가로등
for (const k of J('seoul-parks.json')) {
  const P3 = a => a.map(([la, lo, y]) => [toX(lo), toZ(la), y]);
  for (const [x, z, yaw] of P3(k.p)) { await need(x, z, 120); const y0 = spanH(PAV_PTS.map(([u, v]) => [x + u, z + v]), 1.5, .75); if (y0 != null) row(14, x, y0, z, yaw); }
  for (const [x, z, yaw] of P3(k.b)) { await need(x, z, 120); const c = Math.cos(yaw), s = Math.sin(yaw), y0 = spanH([[x, z], [x + c * 1.5, z - s * 1.5], [x - c * 1.5, z + s * 1.5]], 1.0, .55); if (y0 != null) row(15, x, y0, z, yaw); }
}

// 한강공원 수변 소품 (안전난간,그늘막 파고라,라면 매점)
for (const k of J('hanriver-parks.json')) for (const [gi, grp] of [k.r, k.g, k.k].entries()) {
  const [sl, hw, hd] = HR[gi];
  for (const [la, lo, yaw] of grp) {
    const x = toX(lo), z = toZ(la), c = Math.cos(yaw), s = Math.sin(yaw);
    // Estimated shore pergolas must stay off the raised Dalbit stage (public/nature/banpo.js DISC, KTO photo 2770154).
    if (gi === 1 && Math.hypot(x - 1655.13, z - 6075.72) < 12.4) continue;
    await need(x, z, 120);
    const y0 = spanH([[x, z], ...rPts(x, z, c, -s, s, c, hw, hd)], .8, .65);
    if (y0 != null) row(sl, x, y0, z, yaw);
  }
}

// 한강공원 실제 편의점(scripts/lib/hangang-stores.mjs, Overture places): 15 m 안 추정 매점 대신
{ const { hangangStoreRows, mergeStores } = await import('./lib/hangang-stores.mjs'); rows[30] = mergeStores(rows[30] || [], hangangStoreRows(console.log)); }

// apartment-yard benches (15) and pavilions (14) at OSM points, scripts/lib/apt-yards.mjs (bldg-civic); rows within 3 m (bench) / 6 m (pavilion)
//   of a park row above are dropped. Skipped with --no-apt (comparison).
if (!process.argv.includes('--no-apt')) {
  const { aptYardRows } = await import('./lib/apt-yards.mjs');
  const { bench, pav } = await aptYardRows();
  for (const [sl, L, d] of [[15, bench, 3], [14, pav, 6]]) {
    const add = L.filter(([x, , z]) => !(rows[sl] || []).some(r => Math.hypot(r[0] - x, r[2] - z) < d));
    (rows[sl] ??= []).push(...add);
    console.log(`[B98] ${FILES[sl]} +${add.length} (아파트 단지 OSM)`);
  }
}
for (const sl of [13, 14, 15, 28, 29, 30]) bakeSlot(FILES[sl], rows[sl] || []);

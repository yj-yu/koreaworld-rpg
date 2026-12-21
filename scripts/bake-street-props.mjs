#!/usr/bin/env node
/**
 * bake-street-props.mjs, 입면(4,5,6,17,18),도로변(7~12,22~24,27),단지 문주(16),지하철역(20,22,25),교차로(21,26) 소품을
 * 빌드 단계에서 배치해 chunks/bake.json → 1km 타일(bake_{tx}_{tz}.json,)로 굽는다. 런타임 rooftop-props는 옥상 소품(0~3,19)만 판정.
 *   판정 = scripts/lib/street-props-place.mjs(옛 런타임 rebuild 그대로)를 Node에서 250m 칸마다 '플레이어 = 칸 중심'으로 돌려 칸 안 인스턴스만 행으로.
 *   입력: 청크(워커 Near 결과, 충돌체,도로,1층 상가 띠 면), DEM(heightAt,cover), subway-stations(지하철 출구 회피,역 소품), bake 따릉이 행(13).
 *   회피(옛 런타임 avoid): 지하철 지상 출구(src/subway.js 청크 스냅) + 버스 정류장(src/props/bus-stop-placement.js, 칸 중심 420m, 런타임과 같은 식, 가로등 회피 포함).
 *   소화전(11)은 골목 몫(A49 bake-alley-hydrants)과 나눠 굽기 위해 part 'road'.
 * 옛 런타임과 다른 점(절차적 추정 그대로, BLDG-C107):
 *   - 탐욕 배치 간격(소화전 70m 등)을 플레이어 둘레가 아니라 칸마다, 칸 경계 양쪽에 간격보다 가까운 쌍이 생길 수 있음(측정값은 보고서).
 *   - 슬롯 상한 200은 런타임 put에서(가까운 순), 칸 안은 전부.
 * 사용: node scripts/bake-street-props.mjs [--check] [--jobs N](기본 6, 칸 줄 단위 병렬) [--save-rows f | --rows f](개발용: 배치 결과 저장 / 저장본으로 쓰기만)
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';

const ROOT = path.resolve(import.meta.dirname, '..'), P = f => pathToFileURL(path.join(ROOT, f)).href;
const CD = path.join(ROOT, 'public/chunks'), argv = process.argv.slice(2);
export const SLOTS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27];
const chunkList = () => fs.readdirSync(CD).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f)).map(f => f.slice(2, -4).split('_').map(Number));

if (isMainThread) {
  const { bakeSlot, bakeRow, FILES } = await import('./bake-props.mjs');
  const ji = argv.indexOf('--jobs'), jobs = Math.max(1, Math.min(os.cpus().length, ji >= 0 ? +argv[ji + 1] : 6));
  const tzs = [...new Set(chunkList().map(c => c[1]))].sort((a, b) => a - b), per = Math.ceil(tzs.length / jobs);
  const bands = Array.from({ length: jobs }, (_, i) => tzs.slice(i * per, (i + 1) * per)).filter(b => b.length);
  // --rows <f>: 배치 결과(행 목록)를 다시 쓰기만(개발용, 배치 20분 생략), --save-rows <f>: 배치 결과를 저장
  const ri = argv.indexOf('--rows'), si = argv.indexOf('--save-rows');
  const rows = ri >= 0 ? JSON.parse(fs.readFileSync(argv[ri + 1], 'utf8')) : (await Promise.all(bands.map(b => new Promise((res, rej) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { tz0: b[0], tz1: b.at(-1) } });
    w.on('message', res); w.on('error', rej); w.on('exit', c => c && rej(new Error('worker exit ' + c)));
  })))).flat();
  if (si >= 0) fs.writeFileSync(argv[si + 1], JSON.stringify(rows));
  for (const s of SLOTS) {
    const mine = rows.filter(r => r[0] == s).map(r => r.slice(1));
    if (s === 4 && fs.existsSync(path.join(ROOT,'public/models/heroes/bok-head-office.glb'))) {
      const { bokCanopy } = await import('./lib/bok-canopy.mjs');
      const duplicate = bokCanopy(mine.map(row => bakeRow(s,row)));
      if (duplicate >= 0) mine.splice(duplicate,1);
    }
    // 나눠 쓰는 슬롯은 이름표(part)로 제 행만 바꿈: 소화전 11 = 골목(bake-alley-hydrants) + 큰길 'road', 거치대 22 = 단지(bake-apt-yards B97) + 역,보도 'street'
    bakeSlot(FILES[s], mine, s == 11 ? { part: 'road' } : s == 22 ? { part: 'street' } : {});
  }
} else {
  const { tz0, tz1 } = workerData;
  const man = JSON.parse(fs.readFileSync(path.join(CD, 'manifest.json'), 'utf8'));
  const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const { decodeTerrainOverview, decodeTerrainTile, TERRAIN_TILE_SIZE } = await import(P('src/chunk-format.js'));
  await import(P('scripts/lib/world-static.mjs'));
  const { heightAt, FILES } = await import(P('scripts/bake-props.mjs')); // 슬롯 이름 = public/data/rooftop-props-meta.json files(bake-props가 읽음) , bake-props가 node-shim(CSS,상대 fetch)도 이 스레드에 올림
  const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
  const { nearBuilder } = await import(P('scripts/lib/near-builder.mjs'));
  const buildNear = await nearBuilder(man.grid, OV);
  const demF = (tx, tz) => { const t = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)); return fs.existsSync(t) ? ab(t) : null; };
  // 런타임 streamer.coverAt과 같은 식(1km 타일 cover, 없으면 개요)
  const tiles = new Map();
  const coverAt = (x, z) => {
    const tx = Math.floor(x / TERRAIN_TILE_SIZE), tz = Math.floor(z / TERRAIN_TILE_SIZE), k = tx + ',' + tz;
    if (!tiles.has(k)) { const b = demF(tx, tz); tiles.set(k, b ? decodeTerrainTile(b) : null); }
    const t = tiles.get(k);
    if (t) { const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell); if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i]; }
    const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
    return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
  };
  const hasTerrainAt = (x, z) => !!demF(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE)) || (x >= OV.x0 && z >= OV.z0 && x <= OV.x0 + (OV.nx - 1) * OV.cell && z <= OV.z0 + (OV.nz - 1) * OV.cell);
  const THREE = await import(P('src/three-ns.js'));
  const { ChunkCollider } = await import(P('src/streamer.js'));
  const { createRooftopProps } = await import(P('scripts/lib/street-props-place.mjs'));
  const { stopAnchors, placeBusStops } = await import(P('src/props/bus-stop-placement.js'));
  const { placeStreetlights, createStreetlightPlacementScratch } = await import(P('src/props/streetlight-placement.js'));
  const { createPropBlocker } = await import(P('src/props/streetlights.js'));
  const { buildRoadGraph } = await import(P('src/traffic/index.js'));

  // 청크 창(칸 둘레 3×3 청크), 워커 Near 결과 캐시, 지나간 줄은 버림
  // 렌더된 지면: 워커 road 버퍼(차도,보도 리본,연석) 윗면 삼각형(|ny| > 0.7) 최고 y, 4m 격자, 없으면 DEM heightAt(지형 메시)
  const surfIndex = r => {
    const G = new Map();
    if (!r?.pos) return G;
    const { pos, idx } = r;
    for (let t = 0; t < idx.length; t += 3) {
      const T = [idx[t], idx[t + 1], idx[t + 2]].flatMap(o => [pos[o * 3], pos[o * 3 + 1], pos[o * 3 + 2]]);
      const ux = T[3] - T[0], uy = T[4] - T[1], uz = T[5] - T[2], vx = T[6] - T[0], vy = T[7] - T[1], vz = T[8] - T[2], ny = uz * vx - ux * vz;
      if (!(Math.abs(ny) > .7 * Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx))) continue;
      for (let i = Math.floor(Math.min(T[0], T[3], T[6]) / 4); i <= Math.floor(Math.max(T[0], T[3], T[6]) / 4); i++)
        for (let j = Math.floor(Math.min(T[2], T[5], T[8]) / 4); j <= Math.floor(Math.max(T[2], T[5], T[8]) / 4); j++) (G.get(i + ',' + j) || G.set(i + ',' + j, []).get(i + ',' + j)).push(T);
    }
    return G;
  };
  const surfAt = (x, z) => {
    let y = null;
    for (const t of built.get(Math.floor(x / 500) + ',' + Math.floor(z / 500))?.surf.get(Math.floor(x / 4) + ',' + Math.floor(z / 4)) || []) {
      const d = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8]);
      if (!d) continue;
      const l1 = ((t[5] - t[8]) * (x - t[6]) + (t[6] - t[3]) * (z - t[8])) / d, l2 = ((t[8] - t[2]) * (x - t[6]) + (t[0] - t[6]) * (z - t[8])) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const v = l1 * t[1] + l2 * t[4] + l3 * t[7];
      if (y == null || v > y) y = v;
    }
    return y ?? heightAt(x, z);
  };
  // 보도 소품 높이: 옛 런타임은 지면 + SW_Y[등급](0.46~0.5), 옛 도로 높이(world.js ROAD_Y 0.34 + 보도 0.16)에 맞춘 값이라 지금 워커 도로(ROAD_Y 0.1 + 보도 0.13)보다 약 0.26m 높고
  //   보도 메시 없는 자리는 0.5m 그대로 뜸(전 슬롯 96~100%가 0.15m 넘게, BLDG-C107 측정). 중심 + 0.4m 네 점 렌더 지면 최고로(묻힘 없게). x,z,개수 그대로
  const LIFTED = new Set([10, 11, 12, 16, 20, 21, 22, 23, 24, 25, 26, 27]);
  const groundOf = (x, z) => Math.max(...[[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].map(([a, b]) => surfAt(x + a, z + b)));
  const built = new Map();
  const build = async (k, station) => {
    if (built.has(k)) return built.get(k);
    const [tx, tz] = k.split(',').map(Number), f = path.join(CD, `c_${tx}_${tz}.bin`);
    let v = null;
    if (fs.existsSync(f)) {
      const last = await buildNear(k, ab(f), demF(Math.floor(tx / 2), Math.floor(tz / 2)));
      v = { k, coll: last.coll || [], ways: last.roadSegs || [] };
      // Subway exits only need the walls and centre lines. The temporary
      // city-wide set is discarded before any road heights are sampled.
      if (!station) {
        v.shop = last.shop?.pos;
        v.shopN = last.shop?.norm;
        v.surf = surfIndex(last.road);
      }
    }
    built.set(k, v); return v;
  };
  const coll = new ChunkCollider(), SHOP = {};
  let win = [], segs = [], ways = [], commit = 0;
  const setWindow = async (keys, station = false) => {
    for (const k of coll.byChunk.keys()) coll.setChunk(k, null);
    segs = []; ways = []; win = [];
    for (const k of keys) {
      const v = await build(k, station); if (!v) continue;
      coll.setChunk(k, v.coll); win.push(v); ways.push(...v.ways);
      for (const w of v.ways) if (w.c <= 5 && w.pts) for (let i = 0; i + 1 < w.pts.length; i++) segs.push({ c: w.c, w: w.w, ax: w.pts[i][0], az: w.pts[i][1], bx: w.pts[i + 1][0], bz: w.pts[i + 1][1] });
    }
  };
  const streamer = {
    get committedCount() { return commit; },
    roadSegsAround: (x, z, r, mc = 9) => segs.filter(s => s.c <= mc && Math.min(Math.hypot(s.ax - x, s.az - z), Math.hypot(s.bx - x, s.bz - z)) < r + 60),
    roadWaysAround: () => ways,
    root: {
      traverse: cb => { for (const v of win) if (v.shop) cb({ material: SHOP, geometry: { attributes: { position: { array: v.shop } } } }); },
      // 실제 상호 간판 1~2층 자리(streamer 간판 메시 userData.spots와 같은 값): 입면 소품이 비켜 감(d44602a8). 런타임은 가까운 청크 간판이 지어진 뒤에만 있지만 빌드는 창 안 청크 전부
      get children() { return win.map(v => ({ children: [{ userData: { spots: spotsOf(v) } }] })); },
    },
    mats: { shop: SHOP }, collider: coll, isChunkLoaded: () => true, hasTerrainAt,
  };
  // 지하철 출구(seoul-metro-network): 역 둘레 청크로 한 번(런타임 refreshHeights 청크 스냅과 같은 코드)
  const dom = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k in t ? t[k] : (t[k] = dom()), set: (t, k, v) => (t[k] = v, true), apply: () => dom(), construct: () => dom() });
  globalThis.document ??= dom(); globalThis.window ??= globalThis; // subway.js 역 안내 UI용 빈 DOM, 배치엔 안 쓰임
  const st = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/subway-stations.json'), 'utf8')), stations = Array.isArray(st) ? st : st.stations;
  const { lat: LAT, lon: LON, kx, kz } = man.origin, toX = v => (v - LON) * kx, toZ = v => (LAT - v) * kz;
  const sk = new Set();
  for (const s of stations) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) sk.add(Math.floor((toX(s.lon) + a * 200) / 500) + ',' + Math.floor((toZ(s.lat) + b * 200) / 500));
  await setWindow(sk, true);
  const { createSubwaySystem } = await import(P('src/subway.js'));
  const scene = new THREE.Scene();
  const sub = createSubwaySystem({ scene: new THREE.Scene(), origin: man.origin, heightAt, mapRoads: man.mapRoads, streamer, stationsRaw: st });
  sub.refreshHeights();
  scene.add(sub.root);
  built.clear();
  // 버스 정류장(bus-stops): 칸마다 칸 중심 420m(런타임과 같은 입력, 앵커,가로등 회피,막힘 판정)
  const busAnch = stopAnchors(buildRoadGraph(man.mapRoads, man.places, man.zones));
  const isBlocked = createPropBlocker({ manifest: man, streamer, coll }), lampScratch = createStreetlightPlacementScratch();
  const busIM = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 400);
  busIM.name = 'bus-stops'; scene.add(busIM);
  const m4 = new THREE.Matrix4();
  // 옥상,입면 판정 모듈(상한 = 칸 안 전부)
  const bikes = JSON.parse(fs.readFileSync(path.join(CD, 'bake.json'), 'utf8')).filter(r => r[0] == 13).map(r => r.filter(v => typeof v == 'number'));
  globalThis.fetch = async u => {
    u = String(u);
    if (u.endsWith('.glb')) return new Response(fs.readFileSync(path.join(ROOT, 'public/models', u.split('/').at(-1))));
    if (u.includes('data/')) return new Response(fs.readFileSync(path.join(ROOT, 'public', u.slice(u.indexOf('data/')))));
    return new Response(null, { status: 404 }); // bake 타일 목록 없음 → 따릉이는 bk0로
  };
  // 간판 자리: 런타임 streamer fetchSigns(공동체 간판 + s_{tx}_{tz}.json) → signs.js createSignChunkTask(planChunkSigns, 1~2층 항목 → [x, z, 반폭])와 같은 입력,같은 식
  const { planChunkSigns } = await import(P('src/signs.js'));
  const { loadWorkerData } = await import(P('src/worker-init-data.js'));
  const { pointInPoly } = await import(P('src/streamer.js'));
  const { commSigns } = await loadWorkerData(p => p);
  const spotsOf = v => {
    if (v.spots) return v.spots;
    const [tx, tz] = v.k.split(',').map(Number), meta = man.chunks[v.k], cs = commSigns.get(`${tx}_${tz}`);
    const raw = meta?.sFile && fs.existsSync(path.join(CD, meta.sFile)) ? JSON.parse(fs.readFileSync(path.join(CD, meta.sFile), 'utf8')) : null;
    const shops = raw ? (cs ? [...cs, ...raw] : raw) : cs || [];
    const items = v.coll.length ? planChunkSigns(shops, { shop: v.shop && v.shopN ? { pos: v.shop, norm: v.shopN } : undefined, blds: v.coll, pip: pointInPoly, heightAt }) : [];
    return (v.spots = items.filter(it => it[6] <= 2).flatMap(([f, t, hw]) => [f[0] + f[8] * t, f[1] + f[9] * t, hw]));
  };
  const props = createRooftopProps({ scene, manifest: man, heightAt, streamer, coll, isLowSpec: () => false, coverAt, cap: 20000, bk0: bikes });
  await props.readyPromise;
  const want = new Set(SLOTS), rows = [];
  for (const [tx, tz] of chunkList().filter(c => c[1] >= tz0 && c[1] <= tz1).sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    for (const k of [...built.keys()]) if (+k.split(',')[1] < tz - 1) built.delete(k);
    const keys = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) keys.push((tx + a) + ',' + (tz + b));
    await setWindow(keys);
    for (let cx = 0; cx < 2; cx++) for (let cz = 0; cz < 2; cz++) {
      const x0 = tx * 500 + cx * 250, z0 = tz * 500 + cz * 250, px = x0 + 125, pz = z0 + 125;
      const lamps = placeStreetlights({ roads: ways, cx: px, cz: pz, R: 420, maxCount: 600, heightAt, coverAt, isBlocked, requireSidewalk: true }, lampScratch);
      const stops = placeBusStops({ anchors: busAnch, roads: ways, cx: px, cz: pz, R: 420, heightAt, coverAt, isBlocked, avoid: lamps });
      busIM.count = Math.min(400, stops.length);
      for (let i = 0; i < busIM.count; i++) busIM.setMatrixAt(i, m4.makeTranslation(stops[i].x, 0, stops[i].z));
      commit++;
      props.update(1, { x: px, z: pz }, 'day');
      for (const m of scene.children) {
        const slot = FILES.indexOf(m.name);
        if (!want.has(slot) || !m.isInstancedMesh) continue;
        for (let i = 0; i < m.count; i++) {
          const a = m.instanceMatrix.array.subarray(i * 16, i * 16 + 16), x = a[12], z = a[14];
          if (x < x0 || x >= x0 + 250 || z < z0 || z >= z0 + 250) continue;
          rows.push([slot, x, LIFTED.has(slot) ? groundOf(x, z) : a[13], z, Math.atan2(a[8], a[0]), Math.hypot(a[0], a[2]), a[5], Math.hypot(a[8], a[10])]);
        }
      }
    }
  }
  parentPort.postMessage(rows);
}

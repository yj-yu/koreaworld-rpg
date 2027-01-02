// Seoul World RPG 자동 성능 예산, 타일형 DEM, 스트리밍, 거리뷰 회귀 테스트
// 사용: node tests/perf-budget.mjs
import assert from 'node:assert/strict';
import { BOOT_JS_GUARD_KB, TOTAL_JS_GUARD_KB } from '../scripts/lib/js-budget.mjs';
import { publicScriptsIn } from './helpers/public-scripts.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import {
  TERRAIN_TILE_SIZE,
  encodeChunk, decodeChunk, encodeHLOD, decodeHLOD,
  encodeTerrainTile, decodeTerrainTile,
  encodeTerrainOverview, decodeTerrainOverview,
} from '../src/chunk-format.js';
import {
  detectSeoulDistrict, SEOUL_HERO_LANDMARKS, GOCHEOK_DOME_FOOTPRINT,
  heroLandmarkExclusion, inHeroLandmarkExclusion, heroLandmarkHitsBuilding,
  setSeoulDongs, SEOUL_DONGS_URL, setSeoulDistrictBoundaries, SEOUL_DISTRICT_BOUNDARIES_URL,
} from '../src/districts.js';
import '../scripts/lib/world-static.mjs'; // [JS-DIET] SEOUL_HERO_LANDMARKS ← public/data/world-static.json

const manifestOrigin = () => JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin;

const BUDGET = {
  maxInitial3x3MB: 8,
  maxCoreGzipBytes: BOOT_JS_GUARD_KB * 1024,
  maxDrawCalls: 220,
  targetDrawCalls: 120,
  maxMobileDrawCalls: 120,
  maxBootMs: 15000,
  maxFlightCommitMs: 1.8,          // [SENTINEL-08b] 1000 km/h 3패스 각 구간 flushCommits 최대 소요
  maxFlightUploadBytes: 1.5 * 1024 * 1024, // 프레임당 신규 GPU 업로드 상한 (단일 항목 초과분은 그 프레임 단독 커밋)
  minFlightCommits: 10,
};

// 1) 바이너리 청크, HLOD, 2-Tier DEM(HDEM/HDEO) 코덱 단위 검증
{
  const buf = encodeChunk(2, -3, [
    { h: 24.5, k: 3, flags: 0, pts: [1250.2, -1249.8, 1260.4, -1249.8, 1260.4, -1239.2, 1250.2, -1239.2] },
  ], [
    { c: 1, w: 16.0, flags: 6, pts: [1240, -1250, 1270, -1250] },
  ]);
  const dec = decodeChunk(buf);
  assert.equal(dec.tx, 2);
  assert.equal(dec.tz, -3);
  assert.equal(dec.buildings.length, 1);
  assert.ok(Math.abs(dec.buildings[0].h - 24.5) < 0.05);
  assert.equal(dec.roads.length, 1);
  assert.equal(dec.roads[0].flags, 6);

  const hb = encodeHLOD([{ cx: 100, cz: -200, w: 30, d: 20, h: 65, r: 180, g: 190, b: 200, kind: 3 }]);
  const hd = decodeHLOD(hb);
  assert.equal(hd.length, 1);
  assert.equal(hd[0].h, 65);

  // HDEM 1000m 타일 코덱 왕복 검증 (정확히 33,091 B & <= 0.1m 오차)
  const n = 105, halo = 2, cell = 10;
  const th = new Float32Array(n * n);
  const tc = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) {
    th[i] = ((i % 97) - 10) * 1.37;
    tc[i] = i % 8;
  }
  const tBuf = encodeTerrainTile({ tx: -3, tz: 9, cell, n, halo, heights: th, cover: tc });
  assert.equal(tBuf.byteLength, 33091, `Expected 33091 bytes for HDEM tile, got ${tBuf.byteLength}`);
  const tDec = decodeTerrainTile(tBuf);
  assert.equal(tDec.tx, -3);
  assert.equal(tDec.tz, 9);
  assert.equal(tDec.cell, 10);
  assert.equal(tDec.n, 105);
  assert.equal(tDec.halo, 2);
  assert.equal(tDec.x0, -3 * TERRAIN_TILE_SIZE - halo * cell);
  assert.equal(tDec.z0, 9 * TERRAIN_TILE_SIZE - halo * cell);
  for (let i = 0; i < n * n; i += 53) {
    assert.ok(Math.abs(tDec.heights[i] - th[i]) <= 0.1, `HDEM height drift at ${i}`);
    assert.equal(tDec.cover[i], tc[i]);
  }

  // HDEO 전역 개요 코덱 왕복 검증
  const ovH = new Float32Array(12 * 10);
  const ovC = new Uint8Array(12 * 10);
  for (let i = 0; i < 120; i++) { ovH[i] = 15.2 + i * 0.4; ovC[i] = i % 8; }
  const ovBuf = encodeTerrainOverview({ cell: 80, x0: -7410, z0: 7600, nx: 12, nz: 10, heights: ovH, cover: ovC });
  assert.equal(ovBuf.byteLength, 20 + 120 * 3);
  const ovDec = decodeTerrainOverview(ovBuf);
  assert.equal(ovDec.cell, 80);
  assert.equal(ovDec.nx, 12);
  assert.equal(ovDec.nz, 10);
  assert.ok(Math.abs(ovDec.x0 - (-7410)) < 0.01);
  assert.ok(Math.abs(ovDec.heights[42] - ovH[42]) <= 0.1);
  assert.equal(ovDec.cover[42], ovC[42]);
  console.log('[PASS] Binary chunk, HLOD & 2-Tier DEM (HDEM/HDEO) codec roundtrip');
}

// 1b) 자치구 경계 판별(역,학교 실좌표), 히어로 랜드마크 원/실측 외곽 다각형 배제 단위 검증
{
  const cases = [
    ['구로구', 37.4852, 126.9015], ['구로구', 37.4860, 126.8873], ['구로구', 37.4982, 126.8671], // 구로디지털단지,남구로,고척돔
    ['은평구', 37.5838, 126.9097], ['강북구', 37.6133, 127.0300], ['강북구', 37.6206, 127.0408], // 증산,미아사거리,꿈의숲
    ['성북구', 37.6033, 127.0251], ['성북구', 37.6019, 127.0415], // 길음,월곡
    ['마포구', 37.5686, 126.9145], ['서대문구', 37.5694, 126.9150], // 가좌 주변 성산2동,남가좌1동
    ['성북구', 37.62347, 127.0486], ['강북구', 37.62400, 127.04900], // 장월초 정류장 및 장위동-번동 경계 양쪽
    ['성북구', 37.621815, 127.047225], ['은평구', 37.5766, 126.9009], ['마포구', 37.5759, 126.8999], // 장월초,DMC 양쪽
    ['금천구', 37.4815, 126.8827], ['양천구', 37.5243, 126.8750], ['도봉구', 37.6531, 127.0477], ['강동구', 37.5386, 127.1236],
  ];
  // [SENTINEL-08] 동 시드는 런타임과 동일하게 public/data JSON에서 주입
  const dongs = setSeoulDongs(JSON.parse(fs.readFileSync(path.join('public', SEOUL_DONGS_URL), 'utf8')));
  assert.equal(dongs.length, 184, 'seoul-dongs.json row count');
  assert.equal(detectSeoulDistrict(37.5665, 126.9780)?.name, '중구', 'nearest seed is available before boundary load');
  assert.equal(detectSeoulDistrict(NaN, NaN), null);
  const rings = JSON.parse(fs.readFileSync(path.join('public', SEOUL_DISTRICT_BOUNDARIES_URL), 'utf8'));
  assert.equal(Object.keys(rings).length, 25, 'Seoul district boundary count');
  setSeoulDistrictBoundaries(rings);
  for (const [gu, lat, lon] of cases) {
    assert.equal(detectSeoulDistrict(lat, lon)?.name, gu, `detectSeoulDistrict(${lat}, ${lon}) should be ${gu}`);
  }
  // 원형(기존 랜드마크): 중심점 반경 판정 유지
  const circle = heroLandmarkExclusion({ id: 'c', lat: 37.5665, lon: 126.978, exclusionRadius: 10 }, lon => (lon - 126.978) * 88000, lat => -(lat - 37.5665) * 110950);
  assert.ok(inHeroLandmarkExclusion(circle, 6, 8) && !inHeroLandmarkExclusion(circle, 7.2, 7.2));
  assert.ok(!heroLandmarkHitsBuilding(circle, [9, 0, 20, 0, 20, 5], 16, 1.7), 'circle keeps centroid-only semantics');
  // 고척스카이돔: 실제 설정 + OSM way 258637347 북서 돌출 노드(적합 타원 밖 1.16) 기준
  const O = manifestOrigin();
  const toX = lon => (lon - O.lon) * O.kx, toZ = lat => -(lat - O.lat) * O.kz;
  const dome = heroLandmarkExclusion(SEOUL_HERO_LANDMARKS.find(l => l.id === 'gocheok-dome'), toX, toZ);
  assert.ok(dome.poly && dome.poly.length === GOCHEOK_DOME_FOOTPRINT.length * 2, 'gocheok uses OSM footprint polygon');
  const nx = toX(126.8663686), nz = toZ(37.4987842);
  const ul = Math.hypot(nx - dome.x, nz - dome.z), ux = (nx - dome.x) / ul, uz = (nz - dome.z) / ul;
  assert.ok(inHeroLandmarkExclusion(dome, dome.x, dome.z), 'dome centre inside');
  assert.ok(inHeroLandmarkExclusion(dome, nx - ux * 2, nz - uz * 2), 'NW bulge (outside fitted ellipse) is inside footprint');
  assert.ok(inHeroLandmarkExclusion(dome, nx + ux * 2, nz + uz * 2), 'sign margin 3m');
  assert.ok(!inHeroLandmarkExclusion(dome, nx + ux * 10, nz + uz * 10), '10m outside wall is free');
  // 외벽 관통 건물: 중심점은 외벽 밖 6m(여유 밖)지만 안쪽 변이 외벽 1m 안 → 제거 대상
  const rect = (c, half) => [[-half, -3], [half, -3], [half, 3], [-half, 3]]
    .flatMap(([a, b]) => [nx + ux * (c + a) - uz * b, nz + uz * (c + a) + ux * b]);
  assert.ok(!inHeroLandmarkExclusion(dome, nx + ux * 6, nz + uz * 6));
  assert.ok(heroLandmarkHitsBuilding(dome, rect(6, 7), nx + ux * 6, nz + uz * 6), 'wall-crossing building detected');
  assert.ok(!heroLandmarkHitsBuilding(dome, rect(30, 7), nx + ux * 30, nz + uz * 30), 'nearby building kept');
  console.log('[PASS] T20 district boundaries & hero landmark circle/OSM-footprint exclusion');
}

// 2) 청크 매니페스트, 전역 서울 원점, 타일형 DEM & 예산 검증
const manifestPath = 'public/chunks/manifest.json';
assert.ok(fs.existsSync(manifestPath), 'Missing public/chunks/manifest.json, run npm run build-chunks');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

assert.equal(manifest.origin?.lat, 37.5665, `Expected SEOUL_ORIGIN lat 37.5665, got ${manifest.origin?.lat}`);
assert.equal(manifest.origin?.lon, 126.9780, `Expected SEOUL_ORIGIN lon 126.9780, got ${manifest.origin?.lon}`);
assert.equal(manifest.terrain?.tiled, true, 'Expected manifest.terrain.tiled === true');
assert.equal(manifest.terrain?.tileSize, 1000);
assert.ok(Array.isArray(manifest.terrain?.tiles) && manifest.terrain.tiles.length > 0, 'Expected non-empty manifest.terrain.tiles');

const ovPath = path.join('public', manifest.terrain.overview);
assert.ok(fs.existsSync(ovPath), 'Missing overview file ' + ovPath);
const ovRaw = fs.readFileSync(ovPath);
const ovDec = decodeTerrainOverview(ovRaw.buffer.slice(ovRaw.byteOffset, ovRaw.byteOffset + ovRaw.byteLength));
assert.ok(ovDec.nx > 1 && ovDec.nz > 1);

for (const tk of manifest.terrain.tiles.slice(0, 4)) {
  const [tx, tz] = tk.split(',').map(Number);
  const tf = path.join('public', manifest.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
  assert.ok(fs.existsSync(tf), 'Missing terrain tile ' + tf);
  const tr = fs.readFileSync(tf);
  assert.equal(tr.byteLength, 33091, `Tile ${tf} byteLength ${tr.byteLength} !== 33091`);
  const td = decodeTerrainTile(tr.buffer.slice(tr.byteOffset, tr.byteOffset + tr.byteLength));
  assert.equal(td.tx, tx);
  assert.equal(td.tz, tz);
}

const initBytes = manifest.stats.initialBootBytes || manifest.stats.initial3x3Bytes || 0;
const initMB = initBytes / 1e6;
assert.ok(initMB < BUDGET.maxInitial3x3MB, `Initial boot size ${initMB.toFixed(2)}MB exceeds ${BUDGET.maxInitial3x3MB}MB`);
assert.ok(manifest.stats.chunkCount > 0, 'chunkCount must be > 0');

for (const meta of Object.values(manifest.chunks).slice(0, 10)) {
  const f = path.join('public/chunks', meta.file);
  assert.ok(fs.existsSync(f), 'Missing chunk file ' + f);
  const raw = fs.readFileSync(f);
  const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const dec = decodeChunk(ab);
  assert.equal(dec.buildings.length, meta.b);
  assert.equal(dec.roads.length, meta.r);
}
console.log(
  `[PASS] Manifest, Seoul origin (37.5665, 126.9780) & tiled DEM integrity ` +
  `(${manifest.stats.chunkCount} chunks, ${manifest.terrain.tiles.length} DEM tiles, boot = ${(initBytes / 1024).toFixed(1)} KB)`
);

// 3) dist/ 번들 크기(vendor-split 대응 gzip, js-budget.mjs) 및 불필요 world.json 부재 검증
const DIST = path.resolve('dist');
for (const dir of ['tools/pc', 'apps/unreal', 'pc-ue', 'out/pc-ue', 'out/pc', 'out/pc-staging', 'out/web-staging', 'out/pc-native', 'out/pc-export',
  'pc-native', 'pc-export', 'pc-staging', 'web-staging']) {
  assert.ok(!fs.existsSync(path.join(DIST, dir)), 'Offline client files in web build: ' + dir);
}
assert.ok(fs.existsSync(path.join(DIST, 'index.html')), 'Missing dist/index.html, run npm run build');
assert.equal(fs.existsSync(path.join(DIST, 'data/world.json')), false, 'Dead dist/data/world.json must NOT be shipped into dist/');

const assetsDir = path.join(DIST, 'assets');
const jsFiles = fs.readdirSync(assetsDir).filter(f => f.endsWith('.js'));
const entryJs = jsFiles.find(f => /^index-.*\.js$/.test(f));
const workerJs = jsFiles.find(f => /^chunk-worker-.*\.js$/.test(f));
assert.ok(entryJs, 'Missing dist/assets/index-*.js bundle');
assert.ok(workerJs, 'Missing dist/assets/chunk-worker-*.js bundle');
const gzipMap = {};
let totalJsGzip = 0;
const vendorJs = [];
for (const f of jsFiles) {
  const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, f))).length;
  gzipMap[f] = gz;
  totalJsGzip += gz;
  if (f !== entryJs) vendorJs.push(`${f}=${(gz / 1024).toFixed(1)}KB`);
}
const entryGzip = gzipMap[entryJs];
const workerSharedGzip = jsFiles.filter(f => /^chunk-shared-.*\.js$/.test(f))
  .reduce((sum, f) => sum + gzipMap[f], 0);
const workerGzip = gzipMap[workerJs] + workerSharedGzip;
// Count Vite's static dependencies even when chunk names or grouping change.
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const preloaded = new Set(Array.from(html.matchAll(/<link [^>]*rel="modulepreload"[^>]*href="[^"]*\/assets\/([^"]+\.js)"/g), m => m[1]));
// Count each JS file the HTML requests once. The boot budget below also covers the worker.
const initialFiles = jsFiles.filter(f => f === entryJs || preloaded.has(f));
const initialGzip = initialFiles.reduce((s, f) => s + gzipMap[f], 0);
console.log(`[INFO] Entry + modulepreload: ${initialFiles.length} JS files, ${initialGzip} B gzip (entry ${entryGzip} B)`);
const bootCoreGzip = jsFiles
  .filter(f => preloaded.has(f) || /^(index|vendor-three|zero-hitch|districts|BufferGeometryUtils|chunk-worker|chunk-shared)-/.test(f))
  .reduce((s, f) => s + gzipMap[f], 0);
assert.ok(
  entryGzip < 60 * 1024,
  `Core entry JS gzip ${(entryGzip / 1024).toFixed(1)} KB exceeded 60 KB target`
);
assert.ok(
  workerGzip < 16.7 * 1024, // 16.6 -> 16.7 KB (2027-01-02): one line that empties a job's files when it ends (+45 B, 32 B over) takes 47 MB off the builders' peak in a flight. Includes shared imports on a cold worker load. 16.3 -> 16.6 KB (2026-12-23): typed buffers in geo() and a road index per tile (+190 B) keep each builder at 7 MB instead of 23 MB and cut its peak to a third, with byte-identical output. 16.2 -> 16.3 KB (2026-12-17): grid25 on a Map and three explicit colour pushes per vertex (+28 B) cut chunk build CPU in the worker by about 18% with byte-identical output. 16.1 -> 16.2 KB (2026-12-12): low deck parapets open over ground carriageway lanes (+20 B) on top of the era palettes. 2026-12-12 also: bridge parapets open where a low deck lies over a ground carriageway lane (rails no longer wall off lanes at ramp splits, about +20 B). 15.9 -> 16.1 KB (2026-12-12): building completion era facade palettes (eraPalette, eraNoCurtain in src/chunk-decode.js, about +150 B; the sidecar decoder stays on the main thread) pick wall colours from the building register year and structure. 15.8 -> 15.9 KB (2026-12-12): 'SEO3' chunk decoder (header byte planes, first-point deltas, about +100 B) makes chunk downloads about 7% smaller than SEO2. 15.7 -> 15.8 KB (2026-12-11): light cone trees in Mid chunks (forest no longer ends in a line at the Near radius). 15.5 -> 15.6 KB (2026-12-10): real mid-block crosswalks (xw pads). 15.6 -> 15.7 KB (2026-12-11): 'SEO2' varint chunk decoder (+80 B) cuts chunk downloads about 25%.
  `chunk-worker with shared geometry JS gzip ${(workerGzip / 1024).toFixed(1)} KB exceeded 16.7 KB budget`
);
assert.ok(
  bootCoreGzip < BUDGET.maxCoreGzipBytes,
  `Boot core JS gzip ${(bootCoreGzip / 1024).toFixed(1)} KB exceeded ${BOOT_JS_GUARD_KB} KB budget`
);
// 지연 로드 청크까지 합산해 라이브러리 중복 번들링 등 전체 용량 회귀를 검사한다.
assert.ok(
  totalJsGzip < TOTAL_JS_GUARD_KB * 1024,
  `Total JS gzip ${(totalJsGzip / 1024).toFixed(1)} KB exceeded ${TOTAL_JS_GUARD_KB} KB tree-shake guard`
);
// The builders live outside the bundle (public/landmarks). A landmark costs its own file plus the shared shapes it imports.
const HERO_DIR = 'dist/landmarks/';
const HERO_CHUNK_IDS = fs.readdirSync('public/landmarks')
  .filter(f => f.endsWith('.js') && f !== 'shapes.js').map(f => f.slice(0, -3)).sort();
const heroSize = f => zlib.gzipSync(fs.readFileSync(HERO_DIR + f)).length;
const heroParts = f => fs.readFileSync(HERO_DIR + f, 'utf8').match(/[\w-]+\.js(?=[?"'`])/g) || [];
const heroCost = f => [...new Set([f, ...heroParts(f), ...heroParts(f).flatMap(heroParts)])].reduce((n, p) => n + heroSize(p), 0);
// 히어로 id는 [a-z0-9-]만 사용 (정규식 이스케이프 불필요), 해시는 Vite 기본 8자
const HERO_CHUNK_RE = new RegExp('^(' + HERO_CHUNK_IDS.join('|') + ')-[\\w-]{8}\\.js$');
const MAX_HERO_CHUNK_KB = 6;       // 랜드마크 하나 근접 시 추가 전송 상한
const MAX_HERO_LAZY_TOTAL_KB = 40; // 전 히어로 빌더 합계 (랜드마크 추가 회귀 감시)
const MAX_LANDMARK_CORE_KB = 20;   // 매니저,실루엣,충돌 풋프린트 공용 청크
const heroChunks = HERO_CHUNK_IDS.map(id => id + '.js');
const landmarkCore = jsFiles.filter(f => /^landmarks-/.test(f));
assert.ok(HERO_CHUNK_IDS.length > 0, 'Expected lazy hero builders');
assert.ok(!jsFiles.some(f => HERO_CHUNK_RE.test(f)), 'Hero builders stay outside the bundle');
for (const f of heroChunks) {
  assert.ok(heroCost(f) < MAX_HERO_CHUNK_KB * 1024, `Hero chunk ${f} gzip ${(heroCost(f) / 1024).toFixed(1)} KB exceeded ${MAX_HERO_CHUNK_KB} KB`);
}
const heroLazyGzip = fs.readdirSync(HERO_DIR).filter(f => f.endsWith('.js')).reduce((s, f) => s + heroSize(f), 0);
const landmarkCoreGzip = landmarkCore.reduce((s, f) => s + gzipMap[f], 0);
const lazyJsGzip = totalJsGzip - bootCoreGzip;
assert.ok(heroLazyGzip < MAX_HERO_LAZY_TOTAL_KB * 1024, `Hero lazy chunks total ${(heroLazyGzip / 1024).toFixed(1)} KB exceeded ${MAX_HERO_LAZY_TOTAL_KB} KB`);
assert.ok(landmarkCoreGzip < MAX_LANDMARK_CORE_KB * 1024, `Landmark core chunk ${(landmarkCoreGzip / 1024).toFixed(1)} KB exceeded ${MAX_LANDMARK_CORE_KB} KB`);
const heroMax = heroChunks.reduce((m, f) => (!m || heroCost(f) > heroCost(m) ? f : m), '');
console.log(
  `[PASS] JS split: boot=${(bootCoreGzip / 1024).toFixed(1)} KB (< ${BOOT_JS_GUARD_KB} KB), lazy=${(lazyJsGzip / 1024).toFixed(1)} KB ` +
  `[landmark core=${(landmarkCoreGzip / 1024).toFixed(1)} KB (< ${MAX_LANDMARK_CORE_KB} KB), heroes ${heroChunks.length} chunks=${(heroLazyGzip / 1024).toFixed(1)} KB ` +
  `(< ${MAX_HERO_LAZY_TOTAL_KB} KB, max ${heroMax}=${(heroCost(heroMax) / 1024).toFixed(1)} KB < ${MAX_HERO_CHUNK_KB} KB)], total=${(totalJsGzip / 1024).toFixed(1)} KB (< ${TOTAL_JS_GUARD_KB} KB)`
);
console.log(
  `[PASS] Dist hygiene & gzip budget: ${entryJs} gzip=${(entryGzip / 1024).toFixed(1)} KB (< 60 KB), ` +
  `worker=${(workerGzip / 1024).toFixed(1)} KB (< 16.7 KB), bootJS=${(bootCoreGzip / 1024).toFixed(1)} KB (< ${BOOT_JS_GUARD_KB} KB), ` +
  `totalJS=${(totalJsGzip / 1024).toFixed(1)} KB (< ${TOTAL_JS_GUARD_KB} KB)${vendorJs.length ? ' [' + vendorJs.join(', ') + ']' : ''}, no dist/data/world.json`
);

// Inventory only. Most public scripts are fetched on demand, not on every boot.
const publicScripts = publicScriptsIn(DIST);
const publicGzip = publicScripts.reduce((sum, f) => sum + zlib.gzipSync(fs.readFileSync(path.join(DIST, f))).length, 0);
console.log(`[INFO] Public JS gzip ${(publicGzip / 1024).toFixed(1)} KiB across ${publicScripts.length} files outside dist/assets`);

if (process.argv.includes('--static-only')) {
  console.log('[PASS] Quick pre-push performance checks (no browser run)');
  process.exit(0);
}

const [phase, ...extraArgs] = process.argv.slice(2);
assert.ok(!extraArgs.length && [undefined, '--render-only', '--scenes-only', '--flight-only', '--flight-stress'].includes(phase), 'Unknown perf phase');
const stress = phase === '--flight-stress';

// 4) dist/ 실브라우저 WebGL + Web Worker 스트리밍 검증
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    console.warn('[perf] HTTP 404', urlPath);
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/`;

const pyScript = `
import json, os, sys, time
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

url = sys.argv[1]
errors = []

launch_kwargs = {
    "headless": True,
    "args": [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
        "--no-sandbox",
    ],
}
if os.environ.get("CHROMIUM_PATH"):
    launch_kwargs["executable_path"] = os.environ["CHROMIUM_PATH"]
elif os.path.exists("/usr/bin/google-chrome"):
    launch_kwargs["executable_path"] = "/usr/bin/google-chrome"

polling = """
        const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
        // One software drawn frame can hold a busy runner longer than the
        // whole time limit. Give the game its turns before calling it stuck.
        const waitFor = async (probe, timeoutMs = 45000, turns = 20) => {
          const deadline = performance.now() + timeoutMs;
          let result = probe();
          while (!result && (performance.now() < deadline || turns > 0)) {
            await delay(50);
            result = probe();
            turns--;
          }
          return result;
        };
        // [SENTINEL-08b] 청크 GPU 자원은 프레임 예산 안 지연 해제 → 계측 직전 큐를 비워 실누수만 집계
        // 진행 표시: 브라우저 게이트가 멈출 때 어느 단계인지 CI 로그에 남긴다 (python이 [perf] 콘솔을 stderr로 흘림)
        window.__perfMark = window.__perfMark || (s => { window.__perfLast = s; console.log('[perf] ' + Math.round(performance.now() / 1000) + 's ' + s); });
        // A CPU queue can be empty while the nearest chunks still have GPU
        // jobs. Inspect the full scene, including the last material and signs.
        const renderReady = async () => {
          for (let frame = 0; frame < 100; frame++) {
            g.renderer.render(g.scene, g.camera);
            if (!g.streamer.pendingUploads) return;
            await delay(0);
          }
          throw new Error('Pending GPU uploads after 100 frames: ' + g.streamer.pendingUploads);
        };
        const memSnap = () => { window.__game?.streamer?.drainDisposals?.(); return { ...window.__game.renderer.info.memory }; };
        const streamingIdle = stats => stats.inFlight === 0 && stats.queued === 0
          && stats.commitQueueLen === 0 && stats.zeroHitch.signQueue === 0
          && !stats.zeroHitch.pendingDisposals;
"""

def open_game(browser, **options):
    page = browser.new_page(**({"viewport": {"width": 960, "height": 540}} | options))
    page.route("https://cdn.jsdelivr.net/**", lambda route: route.fulfill(status=200, body="", content_type="text/css"))
    # The moment the start button appears. From then on the free line fetches the first minute's files on purpose.
    page.add_init_script("""new MutationObserver((_, seen) => {
      if (document.getElementById('start')?.style.display !== 'block') return;
      window.__startShown = performance.now(); seen.disconnect();
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });""")
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)
    page.on("console", lambda m: print(m.text, file=sys.stderr, flush=True) if m.text.startswith("[perf] ") else None)
    return page

def load_game(page, **options):
    hosted = os.environ.get("GITHUB_ACTIONS") == "true"
    if hosted:
        options.setdefault("touch", 0)
        options["lowspec"] = 1
    # 화면 기본 언어는 English지만 이 검사의 문구 비교(#where, 역 안내)는 한국어 기준이라 lang=ko로 고정
    query = "?" + urlencode(dict(options, lang="ko"))
    page.goto(url + query, wait_until="domcontentloaded", timeout=15000)
    page.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=25000)

    if hosted:
        assert page.evaluate("() => __game.env.quality === 'low' && !__game.renderer.shadowMap.enabled"), "expected low graphics"
        print("[perf] low graphics", query, file=sys.stderr, flush=True)

flight_scenario = """async () => {
        const g = window.__game;
""" + polling + """
        await g.ensureAll?.();
        await g.teleport(0, 0);
        await g.streamer.ensureInitial(0, 0);
        const start = await waitFor(() => {
          g.streamer.flushCommits(0);
          const stats = g.streamer.stats();
          return streamingIdle(stats) && stats;
        });
        if (!start) throw new Error('Flight setup did not settle: ' + JSON.stringify(g.streamer.stats()) + ' in flight: ' + JSON.stringify(g.streamer.inFlight?.()));
        // The nightly sample ends on streaming activity. The manual stress
        // run retains the full 600 ticks and the original four-tick cadence.
        const stress = ${stress};
        const tickLimit = stress ? 600 : 360;
        const renderInterval = stress ? 4 : 40;
        g.setMode('fly');
        g.st.camPitch = 0;
        // Keep the game's own render loop from competing with the test.
        const fpsCap0 = g.st.fpsCap; g.st.fpsCap = 1;
        window.__perfMark?.('flight legs');
        g.keys.add('KeyW');
        g.keys.add('ShiftLeft');
        const legs = [];
        for (const yaw of [-Math.PI * 0.5, 0, Math.PI * 0.5]) {
          g.streamer.resetPerfCounters();
          // 예산 초과 커밋(테스트 틱,게임 rAF 루프 어느 경로든)을 트레이스에 표시 → 스레드 CPU*GC로 귀속 분석
          g.streamer.setSpikeLabel('commit-spike-' + legs.length);
          g.st.camYaw = yaw;
          g.st.pos.y = g.heightAt(g.st.pos.x, g.st.pos.z) + 210;
          const c0 = g.streamer.stats().zeroHitch.totalCommitted;
          const x0 = g.st.pos.x, z0 = g.st.pos.z;
          // Project onto the new heading so velocity from the previous
          // straight cannot satisfy the speed check just after a turn.
          const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
          let topSpeed = 0, ticks = 0, renders = 0;
          while (ticks < tickLimit) {
            g.tick(1, 1/60);
            ticks++;
            const v = g.st.flyVel;
            topSpeed = Math.max(topSpeed, (v.x * dx + v.z * dz) * 3.6);
            let ready = false;
            if (!stress && topSpeed >= 995) {
              const counters = g.streamer.stats().zeroHitch;
              ready = counters.totalCommitted - c0 >= ${BUDGET.minFlightCommits}
                && counters.disposedItems > 0 && counters.maxUploadBytes > 0;
            }
            // Present the last sample before turning. Keep rendering in a
            // separate task so upload time is not attributed to tick CPU.
            if (ready || (ticks - 1) % renderInterval === 0) {
              await delay(0);
              g.renderer.render(g.scene, g.camera);
              renders++;
            }
            if (ready) break;
            await delay(16);
          }
          const z = g.streamer.stats().zeroHitch;
          legs.push({
            ticks, renders, maxCommitMs: z.maxCommitMs, p95CommitMs: z.p95CommitMs, overBudgetFrames: z.overBudgetFrames,
            commitFrames: z.commitFrames, commits: z.totalCommitted - c0, maxUploadBytes: z.maxUploadBytes,
            deferredByBytes: z.deferredByBytes, overCapMultiFrames: z.overCapMultiFrames, disposedItems: z.disposedItems, skippedFastSigns: z.skippedFastSigns,
            meters: Math.round((g.st.pos.x - x0) * dx + (g.st.pos.z - z0) * dz), kmh: topSpeed,
          });
          window.__perfMark?.('flight leg ' + legs.length + ' done');
        }
        g.keys.delete('KeyW');
        g.keys.delete('ShiftLeft');
        // Drain outstanding GPU uploads before unmetered landing work.
        if (g.streamer.pendingUploads) await renderReady();
        g.streamer.setSpikeLabel(null);
        window.__perfMark?.('flight legs done');
        g.setMode('walk');
        g.st.flyVel.set(0, 0, 0);
        g.st.pos.y = g.heightAt(g.st.pos.x, g.st.pos.z);
        // 계측 종료 후 정리: 착지 지점 간판 래스터화 등 잔여 작업은 예산 없이 소진 (drainChunkCycle과 동일)
        const settled = await waitFor(() => {
          g.tick(1, 1/60);
          g.streamer.flushCommits(0);
          return streamingIdle(g.streamer.stats());
        });
        window.__perfMark?.('flight landed and settled');
        g.st.fpsCap = fpsCap0;
        if (!settled) throw new Error('Flight streaming did not settle: ' + JSON.stringify(g.streamer.stats()) + ' in flight: ' + JSON.stringify(g.streamer.inFlight?.()));
        if (g.streamer.pendingUploads) await renderReady();
        g.streamer.drainDisposals();
        const stats = g.streamer.stats();
        const worst = legs.reduce((m, l) => Math.max(m, l.maxCommitMs), 0);
        const commit = e => e.name.startsWith('commit-spike-');
        const measures = performance.getEntriesByType('measure').filter(commit).map(e => [e.name, e.duration]);
        const markCount = performance.getEntriesByType('mark').filter(commit).length;
        return { legs, measures, markCount, maxCommitMs: worst, overBudgetFrames: legs.reduce((s, l) => s + l.overBudgetFrames, 0),
                 commits: legs.reduce((s, l) => s + l.commits, 0), pendingDisposals: stats.zeroHitch.pendingDisposals };
    }"""

def union_ms(iv, a, b):
    # 구간 [a, b]와 겹치는 interval 합집합 길이 (us -> ms)
    cl = sorted((max(x, a), min(y, b)) for x, y in iv if y > a and x < b)
    tot, cur = 0, None
    for x, y in cl:
        if cur is None or x > cur[1]:
            if cur: tot += cur[1] - cur[0]
            cur = [x, y]
        else:
            cur[1] = max(cur[1], y)
    if cur: tot += cur[1] - cur[0]
    return tot / 1000

def attribute_spikes(res, evs, complete):
    # UserTiming measures in the page are the ledger. A missing async b/e
    # trace event must neither erase an overrun nor turn a measured CPU span
    # into CPU = wall. Pair the /start and /end marks by invocation and thread.
    starts, ends, gc = {}, {}, {}
    for e in evs:
        name, thread = e["name"], (e["pid"], e["tid"])
        if name.startswith("commit-spike-"):
            label, _, edge = name.partition("/")
            if edge == "start":
                starts[label] = (thread, e.get("tts"))
            elif edge == "end":
                ends[label] = (thread, e.get("tts"))
        elif "tts" in e and "tdur" in e and ("GC" in name or "Scavenge" in name):
            gc.setdefault(thread, []).append((e["tts"], e["tts"] + e["tdur"]))
    expected = res.pop("markCount")
    res["traceMarks"] = [len(starts) + len(ends), expected]
    res["traced"] = bool(complete and starts and starts.keys() == ends.keys() and 2 * len(starts) == expected)
    for leg in res["legs"]:
        leg["spikes"] = []
    for name, wall in res.pop("measures"):
        li = int(name.partition(":")[0].rsplit("-", 1)[1])
        thread, start = starts.get(name, (None, None))
        other, end = ends.get(name, (None, None))
        cpu, gc_ms, attributed = None, 0, wall
        if thread == other and start is not None and end is not None and start < end:
            cpu = (end - start) / 1000
            gc_ms = union_ms(gc.get(thread, []), start, end)
            attributed = min(wall, max(0.0, cpu - gc_ms))
        # Missing or ambiguous thread time is always charged at full wall cost.
        res["legs"][li]["spikes"].append({"invocation": name, "wallMs": round(wall, 3), "commitCpuMs": cpu,
                                          "gcMs": gc_ms, "attributedMs": round(attributed, 3)})
    for leg in res["legs"]:
        maximum = leg["maxCommitMs"]
        if maximum > ${BUDGET.maxFlightCommitMs} and not any(abs(s["wallMs"] - maximum) < .01 for s in leg["spikes"]):
            leg["spikes"].append({"wallMs": maximum, "commitCpuMs": None, "gcMs": 0, "attributedMs": maximum})
        within = maximum if maximum <= ${BUDGET.maxFlightCommitMs} else 0
        leg["maxCommitCpuMs"] = max([s["attributedMs"] for s in leg["spikes"]] + [within])
    res["maxCommitCpuMs"] = max(l["maxCommitCpuMs"] for l in res["legs"])

def check_spike_matching():
    # No CDP async measure windows. The largest pause is a deschedule; a
    # shorter real CPU overrun must still fail even when its trace is partial.
    events, measures = [], []
    for seq, (wall, cpu) in enumerate(((3.3, 260), (2.4, 2200), (2, 1900))):
        name = "commit-spike-0:" + ("swap" if seq == 1 else "") + str(seq)
        t = 1000 + seq * 4000
        measures.append([name, wall])
        events.extend([dict(pid=1, tid=2, name=name + "/start", ts=t + 130, tts=t),
                       dict(pid=1, tid=2, name=name + "/end", ts=t + wall * 1000 + 120, tts=t + cpu)])
    def check(evs, complete=True):
        result = {"legs": [{"maxCommitMs": 3.3}], "measures": measures, "markCount": 6}
        attribute_spikes(result, evs, complete)
        assert result["legs"][0]["spikes"][1]["invocation"] == "commit-spike-0:swap1"
        return result["traced"], [s["attributedMs"] for s in result["legs"][0]["spikes"]]
    assert check(events) == (True, [0.26, 2.2, 1.9])
    assert check(events[:2] + events[4:]) == (False, [0.26, 2.4, 1.9])
    assert check(events[:-1]) == (False, [0.26, 2.2, 2])
    assert not check(events, False)[0]
    events[-1]["tid"] = 3
    assert check(events)[1][-1] == 2
    # Subtract only the union of nested GC intervals on the same thread.
    events.extend(dict(pid=1, tid=tid, name="V8.GC", tts=5000, tdur=us)
                  for tid, us in [(2, 180), (2, 100), (3, 1700)])
    assert check(events)[1][1] == 2.02

check_spike_matching()

def measure_flight(browser):
    page = open_game(browser)
    try:
        load_game(page)
        cdp = page.context.new_cdp_session(page)
        evs, done, usage = [], [], []
        def collect(data):
            for e in data["value"]:
                name = e.get("name", "")
                if (name.startswith("commit-spike-") and "/" in name) or (
                        e.get("ph") == "X" and ("GC" in name or "Scavenge" in name)):
                    evs.append(e)
        cdp.on("Tracing.dataCollected", collect)
        cdp.on("Tracing.tracingComplete", lambda d: done.append(d))
        cdp.on("Tracing.bufferUsage", lambda d: usage.append(d.get("percentFull", 0)))
        # Do not fill long software-rendered traces with unrelated top-level tasks.
        cdp.send("Tracing.start", {"transferMode": "ReportEvents", "bufferUsageReportingInterval": 10000,
            "traceConfig": {"recordMode": "recordUntilFull", "traceBufferSizeInKb": 131072,
                "includedCategories": ["blink.user_timing", "v8"], "excludedCategories": ["*"]}})
        res = page.evaluate(flight_scenario)
        t_end = time.time()
        print("[perf] flight read, collecting the trace", file=sys.stderr, flush=True)
        cdp.send("Tracing.end")
        while not done and time.time() - t_end < 300:
            page.wait_for_timeout(200)
        res["traceLost"] = not done or bool(done[0].get("dataLossOccurred"))
        attribute_spikes(res, evs, not res["traceLost"])
        print("[perf] flight trace marks, expected:", res["traceMarks"], "buffer peak:", max(usage, default=0),
              "completion:", done, f"after {time.time() - t_end:.0f}s", file=sys.stderr, flush=True)
        return res
    finally:
        page.close()

def measure_mobile(browser):
    page = open_game(browser, viewport={"width": 844, "height": 390},
                     is_mobile=True, has_touch=True, device_scale_factor=2)
    try:
        load_game(page, touch=1, lowspec=1)
        page.wait_for_function("() => __game.mobile.enabled && __game.mobile.lowSpecActive")
        # A slow runner makes the frame guard lower the resolution before the reading. This checks the low preset itself; tests/auto-resolution.mjs covers the guard.
        page.evaluate("() => { if (__game.frameGuard) __game.frameGuard.sample = () => null; }")
        return page.evaluate("""async () => {
            const g = window.__game;
""" + polling + """
            await g.ensureAll?.();
            g.setMode('walk');
            await g.teleport(0, 0);
            g.tick(2, 1/60);
            const stats = await waitFor(() => {
              g.streamer.flushCommits(0);
              const current = g.streamer.stats();
              return streamingIdle(current) && current.near >= 4 && current.terrainLoaded >= 1 && current;
            });
            if (!stats) throw new Error('T50 City Hall mobile streaming did not settle: ' + JSON.stringify(g.streamer.stats()));
            await renderReady();
            return {
              calls: g.renderer.info.render.calls, near: stats.near, mid: stats.mid,
              viewport: [innerWidth, innerHeight], deviceDpr: devicePixelRatio,
              renderDpr: g.renderer.getPixelRatio(), shadows: g.renderer.shadowMap.enabled,
              lowSpec: g.mobile.lowSpecActive,
            };
        }""")
    finally:
        page.close()

with sync_playwright() as p:
    browser = p.chromium.launch(**launch_kwargs)
    if sys.argv[2] == "flight":
        first = measure_flight(browser)
        flight_attempts = [first]
        # Remeasure (fresh page) when the trace was lost. Spikes are attributed via thread CPU, not retried away, with one
        # exception: a commit that the machine itself held up. Its thread was off the CPU for longer than the commit ran
        # (wall at least twice its CPU time), and it comes back to cold caches, which is what pushed 1.9 ms of CPU past
        # the limit inside 7.4 ms of wall on a shared runner. If every commit over the limit was held up like that, the
        # flight is measured once more and that second flight is judged in full, with no exception left.
        over = [s for leg in first["legs"] for s in leg["spikes"] if s["attributedMs"] > ${BUDGET.maxFlightCommitMs}]
        held = [s for s in over if s["commitCpuMs"] is not None and s["wallMs"] >= 2 * s["commitCpuMs"]]
        if not first["traced"] and not first["traceMarks"][0]:
            flight_attempts.append(measure_flight(browser))
        elif over and len(held) == len(over):
            first["heldUp"] = [s["invocation"] for s in held]
            print("[perf] flight measured again, the machine held up", first["heldUp"], file=sys.stderr, flush=True)
            flight_attempts.append(measure_flight(browser))
        # The p95 is wall time and knows nothing of the trace. When no commit used more CPU time than the limit, only a runner that
        # keeps taking the thread away can lift it (main itself came to 1.9 ms once in six flights). Measured once more, judged in full.
        elif not over and any(leg["p95CommitMs"] > ${BUDGET.maxFlightCommitMs} for leg in first["legs"]):
            print("[perf] flight measured again, p95 in wall time", [leg["p95CommitMs"] for leg in first["legs"]], file=sys.stderr, flush=True)
            flight_attempts.append(measure_flight(browser))
        browser.close()
        print(json.dumps({"errors": errors, "flightAttempts": flight_attempts}))
        sys.exit(0)
    page = open_game(browser)

    t0 = time.time()
    load_game(page)
    boot_ms = round((time.time() - t0) * 1000)
    # The same build takes 7 to 17 s on shared runners. One slow start is measured again in a fresh page before it counts.
    if boot_ms > int(sys.argv[3]):
        page.close()
        page = open_game(browser)
        t0 = time.time()
        load_game(page)
        again = round((time.time() - t0) * 1000)
        print(f"[perf] boot {boot_ms} ms, again {again} ms", file=sys.stderr, flush=True)
        boot_ms = min(boot_ms, again)
    boot_js = page.evaluate("() => performance.getEntriesByType('resource').filter(r => !(r.startTime >= window.__startShown)).map(r => new URL(r.name).pathname).filter(n => n.endsWith('.js')).map(n => n.split('/').pop())")

    page.evaluate("() => { document.getElementById('loading').style.display = 'none'; }")

    print("[perf] main tour start", file=sys.stderr, flush=True)
    res = page.evaluate("""async renderOnly => {
        const g = window.__game;
""" + polling + """
        window.__perfMark("main tour: ensureAll");
        await g.ensureAll?.();
        await waitFor(() => {
          const stats = g.streamer.stats();
          return stats.near >= 4 && stats.terrainLoaded >= 1;
        });
        g.tick(5, 1/60);
        await renderReady();
        const s0 = g.streamer.stats();
        const perf0 = g.perf;
        const calls0 = g.renderer.info.render.calls;
        const tris0 = g.renderer.info.render.triangles;
        let signMeshes = 0;
        g.streamer.root.traverse(o => { if (o.isMesh && o.userData.isSign) signMeshes++; });
        const prewarm = g.zeroHitch.info;

        // The hosted tour stays on low. sky-probe.mjs also checks preset
        // transitions without asking the software GPU to draw at high.
        const low = new URLSearchParams(location.search).get('lowspec') === '1';
        window.__perfMark?.(low ? "S-Map 환경 기능 점검 (저화질)" : "S-Map 환경 기능 점검 (중화질, 고화질)");
        const tod1 = g.env.cycleTod().id;
        const liveTod1 = g.env.tod;
        const tod2 = g.env.cycleTod().id;
        const checkWallOrder = order => {
          const wall = g.streamer.mats.wall;
          if (wall.userData.ro !== order) throw Error('Wrong order for new wall pages');
          g.streamer.root.traverse(o => {
            if (o.isBatchedMesh && o.material === wall && o.renderOrder !== order)
              throw Error('Existing wall page kept its old order');
          });
        };
        checkWallOrder(1);
        const cutOn = g.env.toggleCutaway(true);
        checkWallOrder(0);
        const cutWallOn = g.streamer.mats.wall.transparent === true && g.streamer.mats.wall.opacity < 0.5 && g.streamer.mats.wall.depthWrite === false;
        const lmCutOn = g.landmarks?.mats?.glass?.transparent === true && g.landmarks?.mats?.glass?.depthWrite === false;
        g.renderer.render(g.scene, g.camera);
        const cutOff = g.env.toggleCutaway(false);
        checkWallOrder(1);
        const cutWallOff = g.streamer.mats.wall.transparent === false && g.streamer.mats.wall.opacity === 1 && g.streamer.mats.wall.depthWrite === true;
        const lmCutOff = g.landmarks?.mats?.glass?.transparent === false && g.landmarks?.mats?.glass?.depthWrite === true;
        if (low) {
          if (g.env.quality !== 'low' || g.renderer.shadowMap.enabled) throw Error('Lost low preset');
        } else if (g.env.setQuality('med') !== 'med' || g.env.setQuality('high') !== 'high') {
          throw Error('Quality switch failed');
        }
        g.env.applyTod(0);

        // Sky-baked PMREMGenerator IBL 2-pass applyTod(0..3) GPU 무누수 검증
        window.__perfMark?.("Sky-baked PMREMGenerator IBL 2-pass applyTod(0..3) GPU 무누수 검");
        const hasEnvMap = !!g.scene.environment;
        for (const t of [1, 2, 3, 0]) g.env.applyTod(t);
        g.renderer.render(g.scene, g.camera);
        const memTod1 = memSnap();
        for (const t of [1, 2, 3, 0]) g.env.applyTod(t);
        g.renderer.render(g.scene, g.camera);
        const memTod2 = memSnap();

        // 차량, 항공 플릿 17종 반복 교체 GPU 무누수 검증
        window.__perfMark?.("T22 차량 항공 플릿 17종 반복 교체 GPU 무누수 검증");
        const allIds = g.fleet.order.slice();
        for (const id of allIds) g.fleet.selectVehicle(id, true);
        g.fleet.deployParachute(g.scene.getObjectByName('player') || g.fleet.root, true);
        g.fleet.stowParachute(true);
        g.fleet.selectVehicle('avante', true);
        g.renderer.render(g.scene, g.camera);
        const memSwap1 = memSnap();

        for (const id of allIds) g.fleet.selectVehicle(id, true);
        g.fleet.selectVehicle('avante', true);
        g.renderer.render(g.scene, g.camera);
        const memSwap2 = memSnap();

        // The PR renderer probe uses the same real frames and two memory
        // passes. Only the full scene tour needs the subsequent teleports.
        if (renderOnly) return {
            stats: s0, calls: calls0, tris: tris0, prewarm,
            tod1, liveTod1, tod2, cutOn, cutOff, cutWallOn, cutWallOff, lmCutOn, lmCutOff,
            hasEnvMap, memTod1, memTod2, memSwap1, memSwap2,
            cameraFinite: [...g.camera.matrixWorld.elements, ...g.camera.projectionMatrix.elements].every(Number.isFinite)
        };

        // 경찰 경광등 토글, 헬기 상승, 공중 탈출 낙하산, 세스나 이륙
        window.__perfMark?.("경찰 경광등 토글 헬기 상승 공중 탈출 낙하산 세스나 이륙");
        g.fleet.selectVehicle('ioniq5police', true);
        const sirenOn = g.fleet.toggleSiren();
        g.tick(3, 1/60);
        const sirenOff = !g.fleet.toggleSiren();

        g.fleet.selectVehicle('heli', true);
        g.setMode('drive');
        const heliStartY = g.st.car.pos.y;
        g.keys.add('Space');
        g.tick(45, 1/60);
        g.keys.delete('Space');
        const heliClimbY = g.st.car.pos.y;

        g.setMode('walk');
        const paraOpened = g.fleet.paraOpen;
        g.tick(15, 1/60);
        g.fleet.stowParachute(true);

        // Take off from Gimpo's first runway, 140 m in: aircraft now collide, and the old campus road
        // start put a wing into the buildings beside it after 12 m.
        g.fleet.selectVehicle('cessna', true);
        const { airports, point } = await import(new URL('airports/layout.js', document.baseURI).href);
        const runway = airports.find(a => a.code === 'GMP').strips[0], [rx, rz] = point(runway, 140), ryaw = Math.atan2(-runway.u, -runway.v);
        const o = g.manifest.origin;
        const shotTakeoff = await g.shot(o.lat - rz / o.kz, o.lon + rx / o.kx, (Math.atan2(runway.u, -runway.v) * 180 / Math.PI + 360) % 360);
        g.endShot();
        g.st.car.pos.copy(g.st.pos);
        g.st.car.pos.y = shotTakeoff.ground;
        g.st.car.yaw = ryaw;
        g.setMode('drive');
        g.st.car.yaw = ryaw;
        const gStart = g.st.car.pos.y;
        g.keys.add('KeyW');
        g.keys.add('Space');
        g.tick(105, 1/60);
        g.keys.delete('KeyW');
        g.keys.delete('Space');
        const planeClimbY = g.st.car.pos.y;
        const planeSpd = g.st.car.speed;
        g.setMode('walk');
        g.fleet.selectVehicle('avante', true);

        // 거리뷰 시점 __game.shot 점검 (서울대입구역 사거리 관악로 남쪽)
        window.__perfMark?.("거리뷰 시점 __game.shot 점검 (서울대입구역 사거리 관악로 남쪽)");
        const shotInfo = await g.shot(37.4793, 126.9527, 189);
        g.tick(2, 1/60);
        await renderReady();
        const callsShot = g.renderer.info.render.calls;
        g.endShot();

        // Quaternius 모듈러 아바타 프리셋,부품,헤어,표정 교체 & GPU 무누수 검증
        window.__perfMark?.("T21 Quaternius 모듈러 아바타 프리셋부품헤어표정 교체  GPU 무누수 검증");
        g.setSkinMode('avatar', true);
        await g.avatar.ensureReady();
        const avatarPresets = g.avatar.presets.length;
        const avatarParts = g.avatar.parts.length;
        await g.avatar.apply({ preset: 'casual-f', face: 8, brow: 2, mouth: 3, cheek: 1, hair: 'f-soldier-head', colors: { top: '#1a5fb4', hair: '#1d1b1a' } }, false);
        await g.avatar.apply({ preset: 'office', face: 1, brow: 1, mouth: 1, cheek: 0 }, false);
        await g.avatar.apply({ preset: 'punk-f', face: 12, brow: 4, mouth: 5, cheek: 2 }, false);
        await g.avatar.apply({ preset: 'hoodie', face: 2, brow: 0, mouth: 1, cheek: 1 }, false);
        g.tick(4, 1/60);
        g.renderer.render(g.scene, g.camera);
        const callsAvatar = g.renderer.info.render.calls;
        // [SENTINEL-08b] 업로드 예산 분할로 청크 커밋이 여러 프레임에 걸치므로, 아바타 계측 전 스트리밍을 정지 상태로 맞춤
        window.__perfMark?.("SENTINEL-08b 업로드 예산 분할로 청크 커밋이 여러 프레임에 걸치므로 아바타 계측 전 스트리밍을 정");
        // New pedestrians normally enter the scene one rig at a time. Give them
        // a chance to finish at the same location before both whole-scene counts.
        const pedestrians = await g.ensureNpc();
        await pedestrians.readyPromise;
        const settleStreaming = async () => {
          if (await g.settleScene(45000) < 2) throw new Error('Avatar street props did not settle');
          let idle = 0;
          const ready = await waitFor(() => {
            g.streamer.flushCommits(0);
            pedestrians.update(0, g.st.pos, g.env.tod, g.weather?.mode);
            const near = pedestrians.nearAv;
            idle = near && !near.busy && streamingIdle(g.streamer.stats()) ? idle + 1 : 0;
            return idle >= 2;
          });
          if (!ready) throw new Error('Avatar street did not settle: ' + JSON.stringify(g.streamer.stats()));
          await renderReady();
        };
        await settleStreaming();
        let memAvatar1 = memSnap(), memAvatar2, memAvatarTries = 0;
        // A leak in the avatar swap grows on every cycle. A near citizen (public/people/street.js) who
        // walks into view during one cycle adds geometries and textures once: measure up to three cycles and keep the first
        // pair of snapshots with no growth, or the last pair when every cycle grew.
        do {
          if (memAvatar2) memAvatar1 = memAvatar2;
          await g.avatar.apply({ preset: 'casual-f', face: 8, brow: 2, mouth: 3, cheek: 1, hair: 'f-soldier-head', colors: { top: '#1a5fb4', hair: '#1d1b1a' } }, false);
          await g.avatar.apply({ preset: 'office', face: 1, brow: 1, mouth: 1, cheek: 0 }, false);
          await g.avatar.apply({ preset: 'punk-f', face: 12, brow: 4, mouth: 5, cheek: 2 }, false);
          await g.avatar.apply({ preset: 'hoodie', face: 2, brow: 0, mouth: 1, cheek: 1 }, false);
          g.tick(4, 1/60);
          g.renderer.render(g.scene, g.camera);
          await settleStreaming();
          memAvatar2 = memSnap();
        } while (++memAvatarTries < 3 && (memAvatar2.geometries > memAvatar1.geometries || memAvatar2.textures !== memAvatar1.textures));

        g.keys.add('KeyW');
        g.tick(8, 1/60);
        const avatarWalkClip = g.avatar.clip;
        g.keys.delete('KeyW');

        const wardrobeOpened = await g.avatar.toggleWardrobe(true);
        const wardrobeClosed = !(await g.avatar.toggleWardrobe(false));
        g.setSkinMode('suit', true);

        // 서울시내버스 + 도로 그래프 AI 차량 + 신호등 연동 & 버스 탑승 검증
        window.__perfMark?.("T23 서울시내버스 + 도로 그래프 AI 차량 + 신호등 연동  버스 탑승 검증");
        // On arrival, buses placed before the timetable loads are taken back and its routes refill the street
        // within a few game seconds. Give them up to ten before counting.
        let trafficStats = g.traffic.stats();
        for (let i = 0; i < 20 && trafficStats.activeBuses < 6; i++) {
          g.tick(30, 1/60);
          await delay(50);
          trafficStats = g.traffic.stats();
        }
        const posBefore = g.traffic.agents.map(a => [a.x, a.z]);
        g.tick(45, 1/60);
        let maxTrafficMove = 0;
        for (let i = 0; i < g.traffic.agents.length; i++) {
          const a = g.traffic.agents[i];
          if (!a.active) continue;
          const d = Math.hypot(a.x - posBefore[i][0], a.z - posBefore[i][1]);
          if (d > maxTrafficMove) maxTrafficMove = d;
        }
        const busSample = g.traffic.agents.find(a => a.active && a.isBus);
        let busBoarded = false, busAlighted = false;
        if (busSample) {
          g.st.pos.set(busSample.x + 2, busSample.y, busSample.z + 2);
          busBoarded = g.traffic.boarding.seat(busSample); // 문으로 걸어 타기는 tests/bus-boarding.mjs
          g.tick(20, 1/60);
          busAlighted = !g.traffic.toggleBusRide(true);
        }

        // [SENTINEL-03] HLOD 활성 Near/Mid 청크 마스킹 검증 헬퍼
        window.__perfMark?.("SENTINEL-03 HLOD 활성 Near/Mid 청크 마스킹 검증 헬퍼");
        const checkHlodMasking = () => {
          const hlod = g.streamer.hlod;
          if (!hlod) return { ok: true, violations: 0, maskedVerified: 0, visibleVerified: 0 };
          const arr = hlod.mesh.instanceMatrix.array;
          let violations = 0, maskedVerified = 0, visibleVerified = 0;
          let spillMasked = 0;
          for (let i = 0; i < hlod.blocks.length; i++) {
            const b = hlod.blocks[i];
            const tx = Math.floor(b.cx / 500), tz = Math.floor(b.cz / 500);
            // [SENTINEL-11] 블록이 걸친 청크 중 하나라도 로드되면 숨김 (자기 청크 + 경계 삐짐 마스킹)
            const own = g.streamer.isChunkLoaded(tx, tz);
            const cks = hlod.blockChunks ? hlod.blockChunks[i] : [(tx + 32768) * 65536 + (tz + 32768)];
            let isLoaded = false;
            for (const ck of cks) {
              if (g.streamer.isChunkLoaded(Math.floor(ck / 65536) - 32768, (ck % 65536) - 32768)) { isLoaded = true; break; }
            }
            if (isLoaded && !own) spillMasked++;
            const o = i * 16;
            const sx0 = Math.hypot(arr[o], arr[o + 1], arr[o + 2]);
            const sy0 = Math.hypot(arr[o + 4], arr[o + 5], arr[o + 6]);
            const sz0 = Math.hypot(arr[o + 8], arr[o + 9], arr[o + 10]);
            const isZero = sx0 === 0 && sy0 === 0 && sz0 === 0;
            if (isLoaded) {
              if (!isZero) violations++;
              else maskedVerified++;
            } else {
              if (sx0 <= 0 || sy0 <= 0 || sz0 <= 0) violations++;
              else visibleVerified++;
            }
          }
          return { ok: violations === 0, violations, maskedVerified, visibleVerified, spillMasked };
        };
        if (g.streamer.pendingUploads) await renderReady();
        const hlodSnuCheck = checkHlodMasking();

        // 선점 취소(preempt) + 동시성 상한 + 청크/DEM 2회 왕복 GPU 무누수 검증
        window.__perfMark?.("선점 취소(preempt) + 동시성 상한 + 청크/DEM 2회 왕복 GPU 무누수 검증");
        const sx = g.st.pos.x, sz = g.st.pos.z;
        let peakInFlight = 0;
        const maxAllowedInFlight = s0.maxActiveJobs || (s0.workers * 2);
        const drainChunkCycle = async (tx, tz, settleProps = false) => {
          await g.teleport(tx, tz);
          g.zones.update(g.st.pos);
          peakInFlight = Math.max(peakInFlight, g.streamer.stats().inFlight);
          if (tx !== 0 || tz !== 0) await g.streamer.ensureInitial(tx, tz);
          g.tick(2, 1/60);
          const settled = await waitFor(() => {
            g.streamer.flushCommits(0);
            const cur = g.streamer.stats();
            peakInFlight = Math.max(peakInFlight, cur.inFlight);
            if (!streamingIdle(cur)) return false;
            // Confirm that a visibility refresh does not schedule more work.
            g.streamer.update(g.st.pos, null, true, g.camera);
            const refreshed = g.streamer.stats();
            peakInFlight = Math.max(peakInFlight, refreshed.inFlight);
            return streamingIdle(refreshed);
          });
          if (!settled) {
            throw new Error('Streaming did not settle at (' + tx + ', ' + tz + '): '
              + JSON.stringify(g.streamer.stats()) + ' in flight: ' + JSON.stringify(g.streamer.inFlight?.()));
          }
          g.zones.update(g.st.pos);
          if (tx !== 0 || tz !== 0) {
            await waitFor(() => {
              const snu = g.zones.get('snu');
              return !snu || snu.active;
            }, 3000);
          }
          if (settleProps && await g.settleScene(45000) < 2) {
            throw new Error('Street props did not settle at (' + tx + ', ' + tz + ')');
          }
          g.renderer.render(g.scene, g.camera);
        };
        g.teleport(sx + 600, sz - 600);
        peakInFlight = Math.max(peakInFlight, g.streamer.stats().inFlight);
        await drainChunkCycle(0, 0);
        const postPreempt = g.streamer.stats();
        const postPreemptSnuActive = !!g.zones.get('snu')?.active;
        if (g.streamer.pendingUploads) await renderReady();
        const hlodCityCheck = checkHlodMasking();

        const crossShotInfo = await g.shot(37.4793, 126.9527, 189);
        // shot() settles for at most 8 s. On the hosted low-spec runner the
        // last near chunk can still be committing then (near 3 of 4 once in
        // Full regression). Count after the queues drain, as at City Hall:
        // a chunk that shot() never requested stays missing.
        const crossShotStats = await waitFor(() => {
          g.streamer.flushCommits(0);
          const cur = g.streamer.stats();
          return streamingIdle(cur) && cur;
        }) || g.streamer.stats();
        g.endShot();

        await drainChunkCycle(sx, sz);

        // 4대 캠퍼스 등록 + 노원 서울과기대 zone ensureAt + 무누수 복귀 검증
        window.__perfMark?.("T17 4대 캠퍼스 등록 + 노원 서울과기대 zone ensureAt + 무누수 복귀 검증");
        const zoneIds = (g.zones.entries || []).map(e => e.cfg.id);
        const stCenter = g.zones.entries.find(e => e.cfg.id === 'seoultech')?.center;
        let seoultechLoaded = false;
        let callsSeoultech = 0;
        if (stCenter) {
          await g.teleport(stCenter.x, stCenter.z);
          await g.zones.ensureAt(stCenter.x, stCenter.z);
          g.zones.update(g.st.pos);
          g.tick(2, 1/60);
          g.renderer.render(g.scene, g.camera);
          callsSeoultech = g.renderer.info.render.calls;
          seoultechLoaded = !!g.zones.get('seoultech')?.active;
        }

        // 지하철 + 날씨 + 퀘스트(25구) + 모바일 터치 API 연동 검증
        window.__perfMark?.("T18/T24 지하철 + T19 날씨 + T25 퀘스트(25구) + T28 모바일 터치 API 연동 검증");
        const subwayStations = g.subway?.stations?.length ?? 0;
        const nearStation = g.subway?.getNearestStation?.(0, 0) || null;
        g.weather?.setWeather?.('rain', true);
        const rainActive = g.weather?.mode === 'rain';
        g.weather?.setWeather?.('clear', true);

        const qToggleOpen = !!g.quests?.toggle?.(true);
        const qToggleClose = !g.quests?.toggle?.(false);
        const districtVisitedBefore = g.quests?.stats?.()?.visitedDistricts ?? 0;
        g.quests?.onTeleport?.({ x: 0, z: 0 });
        const districtJungOrJongno = g.quests?.visitDistrictAt?.(0, 0)?.name || '';

        const prevTouch = g.mobile.enabled;
        g.mobile.setEnabled(true, true);
        g.setMode('drive');
        g.mobile.refreshContextLabels();
        const vehCycleVisible = !g.mobile.elements.buttons.vehCycle.hidden;
        const beforeVehId = g.fleet.currentId;
        g.mobile.elements.buttons.vehCycle.click();
        const afterVehId = g.fleet.currentId;
        g.fleet.selectVehicle(beforeVehId, true);
        g.setMode('walk');
        document.getElementById('mb-q-quest')?.click();
        const mobileQuestClickOk = !g.quests?.toggle?.(false);
        g.mobile.setEnabled(prevTouch, true);

        // [SENTINEL-06] 지하철 전 역의 주 출구 캐노피와 표지판이 차도를 침범하지 않는지 확인
        window.__perfMark?.("SENTINEL-06 지하철 주 출구와 표지판 도로 이격 검증");
        const ptSegD = (px, pz, ax, az, bx, bz) => {
          const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
          const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
          return Math.hypot(px - ax - t * dx, pz - az - t * dz);
        };
        let subwayRoadViolations = 0;
        const mapRoads = g.manifest.mapRoads || [];
        for (const s of g.subway?.stations || []) {
          if (![s.exitX, s.exitZ, s.totemX, s.totemZ].every(Number.isFinite)) throw Error('Invalid subway exit: ' + s.id);
          for (let j = 0; j < mapRoads.length; j++) {
            const r = mapRoads[j], c = r[0], w = g.manifest.mapW?.[j] || r[1];
            if (c > 4 || c === 8 || r.length < 6) continue;
            for (let i = 2; i + 3 < r.length; i += 2) {
              const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3];
              if (Math.min(ax, bx) > s.exitX + 40 || Math.max(ax, bx) < s.exitX - 40 || Math.min(az, bz) > s.exitZ + 40 || Math.max(az, bz) < s.exitZ - 40) continue;
              if (ptSegD(s.exitX, s.exitZ, ax, az, bx, bz) < w * 0.5 + 1.8) subwayRoadViolations++;
              if (ptSegD(s.totemX, s.totemZ, ax, az, bx, bz) < w * 0.5 + 1.5) subwayRoadViolations++;
            }
          }
        }
        // 시청역 청크 로드 상태에서 실청크 도로(c<=5) 무침범 확인
        window.__perfMark?.("시청역 청크 로드 상태에서 실청크 도로(c5) 무침범 확인");
        await drainChunkCycle(0, 0);
        g.subway?.refreshHeights?.();
        const cityHallStn = g.subway?.stations?.find(s => s.id === 'city-hall');
        let cityHallChunkRoadViolations = 0;
        if (cityHallStn && g.streamer?.roadSegsAround) {
          for (const seg of g.streamer.roadSegsAround(cityHallStn.x, cityHallStn.z, 85, 5)) {
            if (ptSegD(cityHallStn.exitX, cityHallStn.exitZ, seg.ax, seg.az, seg.bx, seg.bz) < seg.w * 0.5 + 1.8) {
              cityHallChunkRoadViolations++;
            }
          }
        }

        // [SENTINEL-07] 960x540 HUD UI 겹침 0건, 25구 -동 즉시 갱신, 큰 지도 토글 검증
        window.__perfMark?.("SENTINEL-07 960x540 HUD UI 겹침 0건 25구 -동 즉시 갱신 큰 지도 토글 검증");
        await g.shot(37.5665, 126.9780, 0);
        const whereCityHall = document.getElementById('where')?.textContent || '';
        g.endShot();
        await g.shot(37.5007, 127.0365, 0);
        const whereGangnam = document.getElementById('where')?.textContent || '';
        g.endShot();
        g.map?.toggleBig?.(g.st);
        const bigMapOpened = !!g.map?.bigOpen;
        g.map?.toggleBig?.(g.st);
        const bigMapClosed = !g.map?.bigOpen;

        // Warm the same route before sampling. A first visit to another district
        // can upload live geometry that a different camera has never rendered.
        window.__perfMark?.("Warm City Hall and SNU with street props, then measure two round trips");
        const chunkRoundTrip = async () => {
          await drainChunkCycle(0, 0, true);
          await drainChunkCycle(sx, sz, true);
          return memSnap();
        };
        const warmChunk = await chunkRoundTrip();
        let memChunk1 = await chunkRoundTrip();
        let memChunk2 = await chunkRoundTrip();
        const trips = [warmChunk, memChunk1, memChunk2];
        // A leak grows on every trip. Something that comes into view for the first time (a passing vehicle, a street prop) grows one trip only.
        while (trips.length < 5 && (memChunk2.geometries > memChunk1.geometries || memChunk2.textures > memChunk1.textures)) {
          memChunk1 = memChunk2;
          memChunk2 = await chunkRoundTrip();
          trips.push(memChunk2);
        }
        console.log('[perf] GPU memory after warm-up and each round trip', JSON.stringify(trips));

        // 서울 핵심 랜드마크 Top 15, Draw Calls, 광화문 홍예문 보행 통과 검증
        window.__perfMark?.("T16 서울 핵심 랜드마크 Top 15 Draw Calls 광화문 홍예문 보행 통과 검증");
        const lmStatsCity = g.landmarks?.stats?.() || {};
        await g.shot(37.5105, 127.1005, 38, 12, 22, 75, 0);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const callsLotte = g.renderer.info.render.calls;
        const lmStatsLotte = g.landmarks?.stats?.() || {};
        g.endShot();

        // Match the 5 m/s sprint in src/walking.js and travel the full approach distance on both sides.
        const runThroughGate = async (gate, bearing, approach) => {
          const dx = -Math.sin(bearing), dz = Math.cos(bearing);
          g.setMode('walk');
          await g.teleport(gate.x + approach * dx, gate.z + approach * dz);
          g.st.camYaw = -bearing;
          g.keys.add('ShiftLeft');
          g.keys.add('KeyW');
          try {
            g.tick(Math.ceil(2 * approach / 5 * 60), 1/60);
          } finally {
            g.keys.delete('KeyW');
            g.keys.delete('ShiftLeft');
          }
          return (g.st.pos.x - gate.x) * dx + (g.st.pos.z - gate.z) * dz;
        };
        let gwanghwamunWalked = false;
        const gwLm = g.landmarks?.get?.('gwanghwamun');
        if (gwLm) {
          const offset = await runThroughGate(gwLm, 0, 10);
          gwanghwamunWalked = offset < -6 && Math.abs(g.st.pos.x - gwLm.x) < 2.2;
        }

        const gateChecks = [];
        // The two city gates are walked along the bearing they are built with, so turning a gate turns its walk too.
        const { HANYANG_GATE_SPECS: hanyang } = (await (await fetch('data/landmarks-meta.json')).json()).specs;
        for (const [id, heading, buckets] of [
          ['sungnyemun', -hanyang.sungnyemun.ry * 180 / Math.PI, 4],
          ['heunginjimun', 180 - hanyang.heunginjimun.ry * 180 / Math.PI, 4], // starts on the city side
          ['dokripmun', 180 - 0.691 * 180 / Math.PI, 4],
          ['peace-gate', 180 + 1.2235 * 180 / Math.PI, 5],
        ]) {
          const gate = g.landmarks.get(id);
          const { kx, kz } = g.manifest.origin;
          const bearing = heading * Math.PI / 180;
          const dx = -Math.sin(bearing), dz = Math.cos(bearing);
          await g.shot(gate.lat - 32 * dz / kz, gate.lon + 32 * dx / kx, heading, 2.2, 9, 65, 0);
          g.tick(2, 1/60);
          g.renderer.render(g.scene, g.camera);
          const meshes = gate.nearGroup.children;
          // The two tiled gates batch against one baked atlas each. Count the
          // actual single-material meshes, including the underside of the arch.
          const atlasGate = id === 'sungnyemun' || id === 'heunginjimun';
          const shared = atlasGate
            ? gate.glbMats?.size === buckets &&
              meshes.every(mesh => mesh.isMesh && gate.glbMats.has(mesh.material)) &&
              new Set(meshes.flatMap(({ material }) => Object.values(material)
                .filter(t => t?.isTexture).map(t => t.source))).size === 1
            : meshes.every(mesh => Object.values(g.landmarks.mats).includes(mesh.material));
          const calls = g.renderer.info.render.calls;
          const visible = gate.nearGroup.visible;
          g.endShot();

          const approach = id === 'peace-gate' ? 22 : 8;
          const offset = await runThroughGate(gate, bearing, approach);
          const walked = offset < -(approach - 1.5);
          gateChecks.push({ id, calls, visible, shared, meshes: meshes.length, buckets, walked });
        }

        const greenhouse = g.landmarks.get('botanic-greenhouse');
        const { kx } = g.manifest.origin;
        await g.shot(greenhouse.lat, greenhouse.lon - 120 / kx, 90, 4, 4, 65, 0);
        g.tick(2, 1/60);
        g.renderer.render(g.scene, g.camera);
        const greenhouseCalls = g.renderer.info.render.calls;
        const greenhouseMeshes = greenhouse.nearGroup.children;
        const greenhouseMaterials = new Set(greenhouseMeshes.map(mesh => mesh.material));
        if (!greenhouse.nearGroup.visible || !greenhouse.demSynced ||
            greenhouseMeshes.length !== 5 || greenhouseMaterials.size !== 5 ||
            greenhouseMeshes.some(mesh => !Object.values(g.landmarks.mats).includes(mesh.material)) ||
            greenhouseMeshes.filter(mesh => mesh.castShadow).length !== 1) {
          throw new Error('Greenhouse visibility, terrain sync or material batching failed');
        }
        for (const mesh of greenhouseMeshes) {
          mesh.geometry.computeBoundingBox();
          if (mesh.geometry.boundingBox.max.y > greenhouse.h + 0.001) {
            throw new Error('Greenhouse geometry exceeds its registered height');
          }
        }
        g.endShot();

        const quests = await g.ensureQuests();
        const questGate = g.scene.getObjectByName('time-machine-gate');
        for (const [questId, landmarkId] of [
          ['sungnyemun', 'sungnyemun'],
          ['heunginjimun', 'heunginjimun'],
          ['yukjo', 'gwanghwamun'],
        ]) {
          const mission = quests.startTimeMachine(questId);
          const landmark = g.landmarks.get(landmarkId);
          if (questGate.visible || Math.hypot(mission.x - landmark.x, mission.z - landmark.z) > 0.01) {
            throw new Error('Time machine gate does not reuse landmark coordinates: ' + questId);
          }
        }
        for (const id of ['donuimun', 'sukjeongmun']) {
          const mission = quests.startTimeMachine(id);
          questGate.position.y += 10;
          quests.update(1/60);
          if (!questGate.visible || Math.abs(questGate.position.y - g.heightAt(mission.x, mission.z)) > 0.01) {
            throw new Error('Time machine fallback gate is missing or off the ground: ' + id);
          }
        }

        return {
            heroNearLoaded: (g.landmarks?.entries || []).filter(e => e.nearLoaded || e.nearFetched).map(e => e.id),
            heroNearTotal: (g.landmarks?.entries || []).length,
            stats: s0,
            perf: perf0,
            prewarm,
            calls: calls0,
            callsShot,
            callsAvatar,
            callsSeoultech,
            callsLotte,
            lmStatsCity,
            lmStatsLotte,
            lmCutOn,
            lmCutOff,
            gwanghwamunWalked,
            gateChecks,
            greenhouseCalls,
            tris: tris0,
            signMeshes,
            tod1, liveTod1, tod2, cutOn, cutOff, cutWallOn, cutWallOff,
            sirenOn, sirenOff,
            heliClimb: +(heliClimbY - heliStartY).toFixed(2),
            paraOpened,
            planeClimb: +(planeClimbY - gStart).toFixed(2),
            planeSpd: +planeSpd.toFixed(1),
            hasEnvMap, memTod1, memTod2,
            memSwap1, memSwap2,
            memChunk1, memChunk2,
            avatarPresets, avatarParts, avatarWalkClip,
            wardrobeOpened, wardrobeClosed,
            memAvatar1, memAvatar2,
            trafficStats, busBoarded, busAlighted, maxTrafficMove: +maxTrafficMove.toFixed(2),
            zoneIds, seoultechLoaded,
            subwayStations, nearStationName: nearStation?.station?.name || '',
            subwayRoadViolations, cityHallChunkRoadViolations,
            whereCityHall, whereGangnam, bigMapOpened, bigMapClosed,
            rainActive, qToggleOpen, qToggleClose, districtVisitedBefore, districtJungOrJongno,
            vehCycleVisible, mobileVehSwitched: beforeVehId !== afterVehId, mobileQuestClickOk,
            shotInfo,
            crossShotInfo,
            crossShotStats,
            peakInFlight,
            maxAllowedInFlight,
            postPreempt,
            postPreemptSnuActive,
            hlodSnuCheck,
            hlodCityCheck,
        };
    }""", sys.argv[2] == "render")

    page.close()
    print("[perf] main tour done", file=sys.stderr, flush=True)
    print("[perf] mobile", file=sys.stderr, flush=True)
    mobile = measure_mobile(browser)
    if sys.argv[2] == "render":
        browser.close()
        print(json.dumps({"bootMs": boot_ms, "bootJs": boot_js, "errors": errors, "mobile": mobile, **res}))
        sys.exit(0)
    # 시작 버튼을 누른 뒤 3초 동안 플레이어,차 위치가 유한해야 한다 (carjack 내 차 충돌 상자 NaN으로 화면이 검게 되던 회귀)
    page = open_game(browser)
    try:
        load_game(page, npc=0)
        page.evaluate("() => document.getElementById('start').click()")
        page.wait_for_timeout(3500)
        start_pos = page.evaluate("() => { const s = window.__game.st; return { p: s.pos.toArray(), c: s.car.pos.toArray(), cj: !!window.__game.cj }; }")
        # Exploration HUD styles and tools mount only after Start. Exercise both
        # real states on this disposable game page, outside the memory samples.
        page.wait_for_function("() => document.body.classList.contains('explore')", timeout=30000)
        hud_overlaps = page.evaluate("""async () => {
          await window.__game.ensureAll();
          await document.fonts.ready;
          const required = id => {
            const el = document.getElementById(id);
            if (!el) throw new Error('Missing HUD element: ' + id);
            return el;
          };
          const metro = required('seoul-metro-prompt'), speed = required('speed');
          const quest = required('quest-hud'), topbar = required('topbar');
          quest.style.display = 'block';
          const title = quest.querySelector('.qh-top');
          title.setAttribute('aria-expanded', 'false');
          title.firstElementChild.textContent = '서울 명소 사진 미션';
          title.lastElementChild.textContent = '1/3';
          const use = required('explore-use');
          required('use-action').querySelector('span').textContent = '시청역 (1호선, 2호선)';
          const failures = [];
          for (const driving of [false, true]) {
            document.body.classList.toggle('road-drive', driving);
            document.body.classList.toggle('nearby-mode', !driving);
            use.hidden = driving;
            metro.style.display = driving ? 'none' : 'block';
            if (metro.offsetWidth) throw new Error('Duplicate metro prompt in nearby mode');
            speed.style.display = driving ? 'block' : 'none';
            const ids = ['topbar', 'hud', 'jump', 'credit', 'mini', 'keys', 'explore-use', 'speed', 'quest-hud'];
            const visible = ids.map(id => document.getElementById(id)).filter(el =>
              el && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.offsetWidth && el.offsetHeight);
            for (const el of [topbar, quest, driving ? speed : use]) {
              if (!visible.includes(el)) throw new Error('Hidden HUD fixture: ' + el.id);
            }
            for (const [i, el] of visible.entries()) for (const other of visible.slice(i+1)) {
              const a = el.getBoundingClientRect(), b = other.getBoundingClientRect();
              if (a.right > b.left + .5 && b.right > a.left + .5 && a.bottom > b.top + .5 && b.bottom > a.top + .5)
                failures.push((driving ? 'drive ' : 'walk ') + el.id + '<->' + other.id);
            }
          }
          return failures;
        }""")
    finally:
        page.close()
    browser.close()
    print(json.dumps({"hudOverlaps": hud_overlaps, "bootMs": boot_ms, "bootJs": boot_js, "errors": errors,
                      "mobile": mobile, "startPos": start_pos, **res}))
`;

async function measure(phase) {
  const out = await new Promise((resolve, reject) => {
    // Windows 명령줄 32K 상한(ENAMETOOLONG) 회피: 스크립트를 임시 파일로 실행
    const pyFile = path.join(os.tmpdir(), `seoulworld-perf-${process.pid}.py`);
    fs.writeFileSync(pyFile, pyScript);
    const child = spawn(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), [pyFile, url, phase, String(BUDGET.maxBootMs)], { stdio: ['ignore', 'pipe', 'pipe'] });
    child.on('close', () => fs.rmSync(pyFile, { force: true }));
    let stdout = '', stderr = '';
    child.stdout.on('data', d => { stdout += d; });
    // [perf] 진행 줄은 바로 출력: 단계 시간 제한으로 끊겨도 마지막 단계가 로그에 남는다
    child.stderr.on('data', d => { stderr += d; for (const ln of String(d).split('\n')) if (ln.startsWith('[perf] ')) console.log('  ' + ln); });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
  if (out.code !== 0) {
    console.error('Playwright stderr:', out.stderr);
    console.error('Playwright stdout:', out.stdout);
    process.exit(1);
  }
  const report = JSON.parse(out.stdout.trim().split('\n').pop());
  assert.equal(report.errors.length, 0, 'Browser runtime errors: ' + report.errors.join('; '));
  return report;
}

function checkRenderer(report) {
  const mobile = report.mobile;
  const mobileScene = `City Hall walk, ${mobile.viewport.join('x')}, near=${mobile.near}, mid=${mobile.mid}`;
  assert.deepEqual(mobile.viewport, [844, 390], 'T50 mobile layout viewport mismatch');
  assert.ok(mobile.lowSpec && mobile.deviceDpr === 2 && mobile.renderDpr === 1 && !mobile.shadows,
    `T50 low-spec renderer state mismatch: ${JSON.stringify(mobile)}`);
  assert.ok(Number.isInteger(mobile.calls) && mobile.calls > 0 && mobile.calls < BUDGET.maxMobileDrawCalls,
    `T50 mobile draw calls: ${mobile.calls}, budget < ${BUDGET.maxMobileDrawCalls} (${mobileScene})`);
  console.log(`  T50 mobile:  ${mobile.calls} draw calls (< ${BUDGET.maxMobileDrawCalls}, ${mobileScene}, lowspec, DPR 2 -> 1, shadows off)`);
  assert.ok(report.bootMs <= BUDGET.maxBootMs, `Boot time ${report.bootMs}ms exceeded ${BUDGET.maxBootMs}ms`);
  // Only what was asked for before the start button showed. Without that moment every file counts.
  const eagerLazy = (report.bootJs || []).filter(f => /^(landmarks|avatar|quests|fleet|models|traffic|subway|weather|mobile-touch|GLTFLoader|meshopt_)/.test(f) || HERO_CHUNK_RE.test(f));
  assert.deepEqual(eagerLazy, [], `SENTINEL-05 lazy modules loaded eagerly at boot: ${eagerLazy.join(', ')}`);
  assert.ok(report.prewarm?.prewarmed, 'Expected shader pre-warming at boot');
  assert.ok(report.stats.near >= 4, `Expected >=4 near chunks loaded, got ${report.stats.near}`);
  assert.ok(report.stats.terrainLoaded >= 1, `Expected >=1 tiled DEM mesh loaded, got ${report.stats.terrainLoaded}`);
  assert.ok(report.calls <= BUDGET.maxDrawCalls, `Draw calls ${report.calls} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.lmCutOn && report.lmCutOff, 'T16 landmarks S-Map cutaway sync failed');
  assert.equal(report.tod1, 'sunset');
  assert.equal(report.liveTod1, 'sunset');
  assert.equal(report.tod2, 'night');
  assert.equal(report.cutOn, true);
  assert.equal(report.cutOff, false);
  assert.ok(report.cutWallOn && report.cutWallOff, 'S-Map cutaway failed to toggle transparent shader variant');
  assert.ok(report.hasEnvMap, 'Expected sky-baked PMREMGenerator scene.environment IBL');
  assert.equal(report.memTod2.textures, report.memTod1.textures, `ToD PMREM texture leak: ${report.memTod1.textures} -> ${report.memTod2.textures}`);
  assert.equal(report.memTod2.geometries, report.memTod1.geometries, `ToD PMREM geometry leak: ${report.memTod1.geometries} -> ${report.memTod2.geometries}`);
  assert.equal(report.memSwap2.geometries, report.memSwap1.geometries, `Fleet geometry leak: ${report.memSwap1.geometries} -> ${report.memSwap2.geometries}`);
  assert.equal(report.memSwap2.textures, report.memSwap1.textures, `Fleet texture leak: ${report.memSwap1.textures} -> ${report.memSwap2.textures}`);
}

function checkScenes(report) {
  checkRenderer(report);
  assert.ok(report.callsShot <= BUDGET.maxDrawCalls, `Shot draw calls ${report.callsShot} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.callsAvatar <= BUDGET.maxDrawCalls, `Avatar draw calls ${report.callsAvatar} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.callsLotte <= BUDGET.maxDrawCalls, `Lotte Tower draw calls ${report.callsLotte} exceeded budget ${BUDGET.maxDrawCalls}`);
  assert.ok(report.greenhouseCalls < BUDGET.maxDrawCalls, `Greenhouse draw calls ${report.greenhouseCalls} exceeded budget`);
  // [SENTINEL-08] 히어로 빌더는 근접한 랜드마크만 내려받는다 (방문한 곳의 청크만 로드, 전체 일괄 로드 금지)
  // (Resource Timing 버퍼는 250건 상한이라 청크,텍스처에 밀려 누락되므로 매니저의 nearLoaded,nearFetched(A14 LRU 해제 후에도 유지) 상태로 판정)
  const heroLoaded = report.heroNearLoaded || [];
  assert.ok(heroLoaded.includes('lotte-tower'), `lotte-tower hero builder not loaded on approach: ${heroLoaded.join(', ')}`);
  assert.ok(heroLoaded.length < report.heroNearTotal, `All ${report.heroNearTotal} hero builders loaded, proximity lazy loading broken`);
  console.log(`  T16 lazy heroes: ${heroLoaded.length}/${report.heroNearTotal} builders fetched during tour (${heroLoaded.join(', ')})`);
  assert.ok((report.lmStatsLotte?.total || 0) >= 15, `Expected >=15 Top Seoul hero landmarks, got ${report.lmStatsLotte?.total}`);
  assert.ok((report.lmStatsLotte?.nearVis || 0) >= 1, 'Expected Lotte Tower near hero landmark visible at Jamsil');
  assert.ok(report.gwanghwamunWalked, 'T16 Gwanghwamun central hongyemun portal was not walkable');
  for (const gate of report.gateChecks) {
    assert.ok(gate.visible && gate.shared && gate.meshes === gate.buckets && gate.walked,
      `Gate visibility, material batching or portal failed: ${JSON.stringify(gate)}`);
    assert.ok(gate.calls < BUDGET.maxDrawCalls, `${gate.id} draw calls ${gate.calls} exceeded budget`);
  }
  assert.ok(report.sirenOn && report.sirenOff, 'Police siren toggle failed');
  assert.ok(report.heliClimb > 2, `Heli failed to climb: ${report.heliClimb}m`);
  assert.ok(report.paraOpened, 'Parachute failed to auto-deploy on airborne aircraft bailout');
  assert.ok(report.planeSpd > 20 && report.planeClimb > 1, `Cessna failed takeoff: spd=${report.planeSpd}, climb=${report.planeClimb}m`);
  assert.ok(report.memChunk2.geometries <= report.memChunk1.geometries, `Chunk geometry leak: ${report.memChunk1.geometries} -> ${report.memChunk2.geometries}`);
  assert.ok(report.memChunk2.textures <= report.memChunk1.textures, `Chunk texture leak: ${report.memChunk1.textures} -> ${report.memChunk2.textures}`);
  assert.ok(report.avatarPresets >= 8 && report.avatarParts >= 80, `Expected >=8 presets and >=80 parts, got ${report.avatarPresets}/${report.avatarParts}`);
  assert.ok(report.avatarWalkClip === 'walk' || report.avatarWalkClip === 'run', `Expected walk/run clip, got ${report.avatarWalkClip}`);
  assert.ok(report.wardrobeOpened && report.wardrobeClosed, 'Avatar wardrobe toggle failed');
  // 월드 스트리밍도 이 카운터에 반영되므로 감소는 누수로 간주하지 않는다.
  assert.ok(report.memAvatar2.geometries <= report.memAvatar1.geometries, `Geometry growth during avatar swaps: ${report.memAvatar1.geometries} -> ${report.memAvatar2.geometries}`);
  assert.equal(report.memAvatar2.textures, report.memAvatar1.textures, `Avatar texture leak: ${report.memAvatar1.textures} -> ${report.memAvatar2.textures}`);
  assert.ok(report.trafficStats.activeBuses >= 6 && report.trafficStats.activeCars >= 10 && report.trafficStats.lights >= 10, `T23 traffic insufficient: ${JSON.stringify(report.trafficStats)}`);
  assert.ok(report.maxTrafficMove > 2, `T23 traffic vehicles did not move: max=${report.maxTrafficMove}m`);
  assert.ok(report.busBoarded && report.busAlighted, 'T23 Seoul city bus boarding/alighting failed');
  assert.ok(typeof report.shotInfo.ground === 'number');
  assert.ok([...report.startPos.p, ...report.startPos.c].every(Number.isFinite), `Player or car position not finite 3s after start: ${JSON.stringify(report.startPos)}`);
  assert.ok(typeof report.perf?.p99 === 'number', 'Expected numeric window.__game.perf.p99');
  assert.ok(
    report.peakInFlight <= report.maxAllowedInFlight,
    `inFlight burst ${report.peakInFlight} exceeded concurrency cap ${report.maxAllowedInFlight}`
  );
  assert.equal(report.postPreempt.inFlight, 0, `inFlight leak after preempt+settle: ${report.postPreempt.inFlight}`);
  assert.equal(report.postPreempt.commitQueueLen, 0, `commitQueue leak after preempt+settle: ${report.postPreempt.commitQueueLen}`);
  assert.equal(report.postPreempt.queued, 0, `queued leak after preempt+settle: ${report.postPreempt.queued}`);
  assert.ok(report.postPreempt.near >= 4, `Expected >=4 near chunks at City Hall (0,0) in 25-gu map, got ${report.postPreempt.near}`);
  assert.equal(report.postPreemptSnuActive, false, 'Expected SNU zone deactivated when settled at City Hall (0,0)');
  assert.ok(report.hlodSnuCheck.ok && report.hlodSnuCheck.maskedVerified > 0, `SENTINEL-03 HLOD active-chunk masking failed at SNU: ${JSON.stringify(report.hlodSnuCheck)}`);
  assert.ok(report.hlodCityCheck.ok && report.hlodCityCheck.maskedVerified > 0, `SENTINEL-03 HLOD active-chunk masking failed at City Hall: ${JSON.stringify(report.hlodCityCheck)}`);
  assert.ok(report.crossShotStats.near >= 4, `Cross-district shot() dropped near chunks: got ${report.crossShotStats.near} (shot settled: ${report.crossShotInfo?.settled}, ${JSON.stringify({ inFlight: report.crossShotStats.inFlight, queued: report.crossShotStats.queued, commitQueueLen: report.crossShotStats.commitQueueLen })})`);
  assert.ok(report.crossShotStats.terrainLoaded >= 1, `Cross-district shot() dropped terrain DEM tiles: got ${report.crossShotStats.terrainLoaded}`);
  assert.ok(typeof report.crossShotInfo?.ground === 'number', `Cross-district shot() invalid ground height: ${report.crossShotInfo?.ground}`);

  for (const zid of ['snu', 'seoultech', 'uos', 'knsu']) {
    assert.ok(report.zoneIds.includes(zid), `Missing T17 campus zone ${zid}`);
  }
  assert.ok(report.seoultechLoaded, 'T17 seoultech zone failed to activate on teleport+ensureAt');
  assert.ok(report.callsSeoultech <= BUDGET.maxDrawCalls, `SeoulTech draw calls ${report.callsSeoultech} exceeded ${BUDGET.maxDrawCalls}`);
  assert.ok(report.subwayStations >= 50 && report.nearStationName, `T18/T24 subway missing stations: count=${report.subwayStations}`);
  assert.ok(report.rainActive, 'T19 weather rain mode activation failed');
  assert.ok(report.qToggleOpen && report.qToggleClose, 'T25 quest modal toggle failed');
  assert.ok(report.districtJungOrJongno === '종로구' || report.districtJungOrJongno === '중구', `Unexpected City Hall district: ${report.districtJungOrJongno}`);
  assert.equal(report.subwayRoadViolations, 0, `SENTINEL-06 subway canopy/totem road violations: ${report.subwayRoadViolations}`);
  assert.equal(report.cityHallChunkRoadViolations, 0, `SENTINEL-06 City Hall chunk road violations: ${report.cityHallChunkRoadViolations}`);
  assert.deepEqual(report.hudOverlaps, [], `SENTINEL-07 960x540 HUD UI overlaps: ${report.hudOverlaps.join(', ')}`);
  assert.equal(report.whereCityHall, '소공동, 중구, 서울', 'SENTINEL-07 City Hall HUD location');
  assert.equal(report.whereGangnam, '역삼동, 강남구, 서울', 'SENTINEL-07 Gangnam HUD location');
  assert.ok(report.bigMapOpened && report.bigMapClosed, 'SENTINEL-07 big map toggle failed');
  assert.ok(report.vehCycleVisible && report.mobileVehSwitched && report.mobileQuestClickOk, 'T28 mobile touch controls/bindings check failed');
  console.log('[PASS] Headless Chromium WebGL + Web Worker Streaming:');
  console.log(`  bootMs:      ${report.bootMs} ms (budget <= ${BUDGET.maxBootMs} ms, shader prewarm: ${report.prewarm.prewarmMs} ms)`);
  console.log(`  drawCalls:   ${report.calls} (shot: ${report.callsShot}, avatar: ${report.callsAvatar}, campus: ${report.callsSeoultech}, lotte: ${report.callsLotte}) / target <= ${BUDGET.targetDrawCalls} / hard cap ${BUDGET.maxDrawCalls}`);
  console.log(`  T16 heroLM:  ${report.lmStatsLotte.total} landmarks OK (lotte calls=${report.callsLotte}, cutaway OK, gwanghwamun portal walkable=${report.gwanghwamunWalked})`);
  console.log(`  Hero gates:  ${report.gateChecks.map(gate => `${gate.id}=${gate.calls} calls, portal walkable`).join(' / ')}`);
  console.log(`  Greenhouse:  ${report.greenhouseCalls} scene calls, five shared material buckets, DEM synced`);
  console.log(`  triangles:   ${report.tris.toLocaleString()} (p99=${report.perf.p99}ms, geo=${report.perf.geometries}, tex=${report.perf.textures})`);
  console.log(`  chunks:      near=${report.stats.near}, mid=${report.stats.mid}, total=${report.stats.totalLoaded}/${report.stats.totalChunks} (workers=${report.stats.workers}, signChunks=${report.signMeshes})`);
  console.log(`  hlodMasking: SNU masked=${report.hlodSnuCheck.maskedVerified} (spill ${report.hlodSnuCheck.spillMasked}, 0 violations), CityHall masked=${report.hlodCityCheck.maskedVerified} (spill ${report.hlodCityCheck.spillMasked}, 0 violations)`);
  console.log(`  subwaySnap:  ${report.subwayStations} stations roadViolations=${report.subwayRoadViolations}, CityHall chunkViolations=${report.cityHallChunkRoadViolations}`);
  console.log(`  hud960x540:  0 overlaps, where=(${report.whereCityHall} / ${report.whereGangnam}), bigMap OK`);
  console.log(`  terrainDEM:  loaded=${report.stats.terrainLoaded}/${report.stats.terrainTotal} (cached=${report.stats.terrainCached}, commitQ=${report.stats.commitQueueLen})`);
  console.log(`  preempt:     peakInFlight=${report.peakInFlight}/${report.maxAllowedInFlight}, postSettle inFlight=${report.postPreempt.inFlight}, CityHall near=${report.postPreempt.near}, aborted=${report.postPreempt.abortedFetches}`);
  console.log(`  crossShot:   City Hall -> SNU Station (~9.9km): near=${report.crossShotStats.near}, terrainLoaded=${report.crossShotStats.terrainLoaded}, ground=${report.crossShotInfo.ground}m`);
  console.log(`  zero-hitch:  geometries=${report.memChunk2.geometries}, textures=${report.memChunk2.textures} (0 leaks across fleet, chunk & avatar cycles)`);
  console.log(`  skyIBL:      hasEnvMap=${report.hasEnvMap}, ToD mem1=(geo=${report.memTod1.geometries}, tex=${report.memTod1.textures}) -> mem2=(geo=${report.memTod2.geometries}, tex=${report.memTod2.textures}) (0 leaks)`);
  console.log(`  T17 campus:  ${report.zoneIds.length} zones OK (seoultech active, calls=${report.callsSeoultech})`);
  console.log(`  T21 avatar:  ${report.avatarPresets} presets / ${report.avatarParts} parts OK (clip=${report.avatarWalkClip}, wardrobe OK, 0 GPU leaks)`);
  console.log(`  T22 fleet:   17 vehicles/aircraft OK (heli +${report.heliClimb}m, cessna +${report.planeClimb}m @ ${report.planeSpd}m/s, parachute OK)`);
  console.log(`  T23 traffic: ${report.trafficStats.activeBuses} buses + ${report.trafficStats.activeCars} cars + ${report.trafficStats.lights} signal intersections (${report.trafficStats.busStops} stops, maxMove=${report.maxTrafficMove}m, bus ride OK)`);
  console.log(`  T18/19/25/28: subway=${report.subwayStations} (${report.nearStationName}), rain OK, quests/25-gu OK (${report.districtJungOrJongno}), mobile touch OK`);
  console.log(`  streamedKB:  ${(report.stats.bytesFetched / 1024).toFixed(1)} KB (HLOD blocks: ${report.stats.hlodBlocks})`);
  console.log(`  S-Map env:   sunset/night/cutaway/quality OK, __game.shot OK (ground=${report.shotInfo.ground}m)`);
}

function checkFlight(report) {
  const flight = report.flightAttempts.at(-1);
  assert.ok(report.flightAttempts.every(attempt => attempt.commits > 0),
    `SENTINEL-04 flight did not exercise streaming commits: ${JSON.stringify(report.flightAttempts)}`);
  for (const run of report.flightAttempts) {
    // Only the first of two flights may set aside commits that the machine held up (see flight_attempts above).
    const heldUp = run !== flight && run.heldUp || [];
    for (const leg of run.legs) for (const sp of leg.spikes) if (sp.commitCpuMs != null && !heldUp.includes(sp.invocation))
      assert.ok(sp.attributedMs <= BUDGET.maxFlightCommitMs, `SENTINEL-08b measured CPU overrun: ${JSON.stringify(sp)}`);
  }
  assert.ok(flight.traced, 'SENTINEL-08b incomplete Chrome thread CPU / GC trace: '
    + JSON.stringify({ lost: flight.traceLost, marksAndExpected: flight.traceMarks }));
  assert.ok(flight.maxCommitCpuMs <= BUDGET.maxFlightCommitMs,
    `SENTINEL-08b 1000km/h 3-pass flight commit cost exceeded ${BUDGET.maxFlightCommitMs} ms${flight.traceLost ? ' (Chrome trace incomplete, missing spikes charged at wall time)' : ''}: ${JSON.stringify(flight.legs)}`);
  assert.equal(flight.legs.length, 3, 'Expected east, north and west flight legs');
  for (const [i, leg] of flight.legs.entries()) {
    const label = `SENTINEL-08b flight leg ${i + 1} (${leg.ticks} ticks)`;
    assert.ok(leg.meters > 0 && Math.abs(leg.kmh - 1000) <= 5,
      `${label} did not reach 1000km/h in the requested direction: ${leg.kmh}km/h, ${leg.meters}m`);
    assert.ok(leg.commits >= BUDGET.minFlightCommits, `${label} committed ${leg.commits}, expected at least ${BUDGET.minFlightCommits}`);
    assert.ok(leg.disposedItems > 0 && leg.maxUploadBytes > 0, `${label} did not exercise both disposal and upload`);
    if (stress) assert.ok(leg.ticks === 600 && leg.renders === 150 && leg.meters >= 1000, `${label} incomplete stress run`);
    assert.ok(leg.p95CommitMs <= BUDGET.maxFlightCommitMs, `SENTINEL-08b flight leg ${i + 1} p95 commit ${leg.p95CommitMs} ms > ${BUDGET.maxFlightCommitMs} ms`);
    assert.equal(leg.overCapMultiFrames, 0,
      `SENTINEL-08b flight leg ${i + 1} batched commits past the ${BUDGET.maxFlightUploadBytes} B/frame upload cap: ${JSON.stringify(leg)}`);
  }
  assert.equal(flight.pendingDisposals, 0, 'SENTINEL-08b deferred GPU disposals leaked after flight settle');
  console.log(`  flight1000:   ${report.flightAttempts.map((a, i) => `attempt ${i + 1}: ` + a.legs.map((l, j) =>
    `leg${j + 1} ${l.meters}m@${l.kmh.toFixed(1)}km/h ticks=${l.ticks} renders=${l.renders} cpuMax=${l.maxCommitCpuMs}ms (wallMax=${l.maxCommitMs}ms, ${l.spikes.length} spikes: ` +
    `${l.spikes.map(sp => `${sp.wallMs}->${sp.attributedMs}${sp.gcMs ? ' gc' + sp.gcMs : ''}`).join('/') || '-'}) p95=${l.p95CommitMs}ms ` +
    `commits=${l.commits} upMax=${(l.maxUploadBytes / 1048576).toFixed(2)}MB deferred=${l.deferredByBytes} disposed=${l.disposedItems}`).join(', ')).join(' | ')}`);
}

try {
  if (!phase || phase === '--scenes-only') checkScenes(await measure('scenes'));
  if (phase === '--render-only') {
    const report = await measure('render');
    checkRenderer(report);
    assert.ok(report.cameraFinite && report.calls > 0 && report.tris > 0, 'Missing camera or rendered geometry');
    console.log('[PASS] Renderer, camera, environment and fleet GPU memory, mobile draw calls');
  }
  if (!phase || phase === '--flight-only' || stress) checkFlight(await measure('flight'));
} finally {
  server.close();
}

// 기존 Gwanak 원점 world.json / height.bin / cover.bin → 서울시청 전역 원점(SEOUL_ORIGIN) 재투영
// 출력: data/world.json, data/height.bin, data/cover.bin (Vite dist/로 복사되지 않는 빌드 중간 산출물)
import fs from 'node:fs';
import path from 'node:path';
import { SEOUL_ORIGIN } from '../src/districts.js';

const SRC_DIR = fs.existsSync('public/data/world.json')
  ? 'public/data'
  : (fs.existsSync('data/world.json') ? 'data' : null);

if (!SRC_DIR) {
  console.error('Missing source world.json in public/data/ or data/');
  process.exit(1);
}

const OUT_DIR = 'data';
const W = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'world.json'), 'utf8'));
const old = W.origin;
const neu = {
  lat: SEOUL_ORIGIN.lat,
  lon: SEOUL_ORIGIN.lon,
  kx: SEOUL_ORIGIN.kx,
  kz: SEOUL_ORIGIN.kz,
};

const alreadyMigrated =
  Math.abs(old.lat - neu.lat) < 1e-6 &&
  Math.abs(old.lon - neu.lon) < 1e-6 &&
  Math.abs(old.kx - neu.kx) < 1e-3 &&
  Math.abs(old.kz - neu.kz) < 1e-3;

fs.mkdirSync(OUT_DIR, { recursive: true });

if (alreadyMigrated) {
  if (SRC_DIR !== OUT_DIR) {
    for (const f of ['world.json', 'height.bin', 'cover.bin']) {
      fs.copyFileSync(path.join(SRC_DIR, f), path.join(OUT_DIR, f));
    }
    console.log('Origin already matches SEOUL_ORIGIN; copied files to', OUT_DIR);
  } else {
    console.log('data/world.json is already on SEOUL_ORIGIN (37.5665, 126.9780). No-op.');
  }
  process.exit(0);
}

// 정확한 아핀 변환:
// lon = old.lon + x / old.kx  →  x_new = (lon - neu.lon) * neu.kx = dx + x * sx
// lat = old.lat - z / old.kz  →  z_new = -(lat - neu.lat) * neu.kz = dz + z * sz
const dx = (old.lon - neu.lon) * neu.kx;
const dz = -(old.lat - neu.lat) * neu.kz;
const sx = neu.kx / old.kx;
const sz = neu.kz / old.kz;

const mapX = x => dx + x * sx;
const mapZ = z => dz + z * sz;
const invX = x => (x - dx) / sx;
const invZ = z => (z - dz) / sz;
const r1 = v => Math.round(v * 10) / 10;

function mapFlat(arr, offset = 0) {
  if (!Array.isArray(arr)) return arr;
  const out = arr.slice();
  for (let i = offset; i + 1 < out.length; i += 2) {
    out[i] = r1(mapX(out[i]));
    out[i + 1] = r1(mapZ(out[i + 1]));
  }
  return out;
}

// 스폰 지점 검증용 기존 위경도 기록
const spawnBefore = (W.places || []).find(p => p.name === '서울대입구');
const spawnLatBefore = spawnBefore ? old.lat - spawnBefore.z / old.kz : null;
const spawnLonBefore = spawnBefore ? old.lon + spawnBefore.x / old.kx : null;

// 1) 벡터 기하 재투영
if (Array.isArray(W.boundary)) W.boundary = mapFlat(W.boundary, 0);
if (Array.isArray(W.b)) W.b = W.b.map(a => mapFlat(a, 2));
if (Array.isArray(W.f)) W.f = W.f.map(a => mapFlat(a, 2));
if (Array.isArray(W.r)) W.r = W.r.map(a => mapFlat(a, 3));
if (Array.isArray(W.places)) {
  W.places = W.places.map(p => ({ ...p, x: r1(mapX(p.x)), z: r1(mapZ(p.z)) }));
}

// SNU 캠퍼스 메타데이터 & 충돌 폴리곤 재투영
if (W.snu) {
  W.snu = {
    ...W.snu,
    ox: mapX(W.snu.ox),
    oz: mapZ(W.snu.oz),
    sx: W.snu.sx * sx,
    sz: W.snu.sz * sz,
    dy: W.snu.dy,
    poly: mapFlat(W.snu.poly || [], 0),
    b: (W.snu.b || []).map(a => mapFlat(a, 2)),
  };
}

// 2) DEM 격자 (height.bin, cover.bin) 10m 스냅 격자로 리샘플링
const og = W.grid;
const cell = og.cell || 10;
const hBuf = fs.readFileSync(path.join(SRC_DIR, 'height.bin'));
const cBuf = fs.readFileSync(path.join(SRC_DIR, 'cover.bin'));
const oldH16 = new Int16Array(hBuf.buffer, hBuf.byteOffset, hBuf.byteLength / 2);
const oldC = new Uint8Array(cBuf.buffer, cBuf.byteOffset, cBuf.byteLength);

let oldSnuCells = 0;
for (let i = 0; i < oldC.length; i++) if (oldC[i] === 7) oldSnuCells++;

const minX = mapX(og.x0);
const maxX = mapX(og.x0 + (og.nx - 1) * cell);
const minZ = mapZ(og.z0);
const maxZ = mapZ(og.z0 + (og.nz - 1) * cell);

const x0 = Math.floor(minX / cell) * cell;
const x1 = Math.ceil(maxX / cell) * cell;
const z0 = Math.floor(minZ / cell) * cell;
const z1 = Math.ceil(maxZ / cell) * cell;
const nx = Math.round((x1 - x0) / cell) + 1;
const nz = Math.round((z1 - z0) / cell) + 1;

const newH16 = new Int16Array(nx * nz);
const newC = new Uint8Array(nx * nz);
let newSnuCells = 0;

for (let j = 0; j < nz; j++) {
  const z = z0 + j * cell;
  const oz = invZ(z);
  const fz = (oz - og.z0) / cell;
  const cfz = Math.min(Math.max(fz, 0), og.nz - 1.0001);
  const j0 = Math.floor(cfz);
  const v = cfz - j0;
  const nj = Math.min(og.nz - 1, Math.max(0, Math.round(fz)));

  for (let i = 0; i < nx; i++) {
    const x = x0 + i * cell;
    const ox = invX(x);
    const fx = (ox - og.x0) / cell;
    const cfx = Math.min(Math.max(fx, 0), og.nx - 1.0001);
    const i0 = Math.floor(cfx);
    const u = cfx - i0;

    // 이중선형 보간 (0.1m Int16)
    const ha = oldH16[j0 * og.nx + i0] / 10;
    const hb = oldH16[j0 * og.nx + i0 + 1] / 10;
    const hc = oldH16[(j0 + 1) * og.nx + i0] / 10;
    const hd = oldH16[(j0 + 1) * og.nx + i0 + 1] / 10;
    const h = (ha * (1 - u) + hb * u) * (1 - v) + (hc * (1 - u) + hd * u) * v;
    newH16[j * nx + i] = Math.round(h * 10);

    // 토지피복 최단 이웃 보간 (cover === 7 서울대 DEM 보존)
    const ni = Math.min(og.nx - 1, Math.max(0, Math.round(fx)));
    const cv = oldC[nj * og.nx + ni];
    newC[j * nx + i] = cv;
    if (cv === 7) newSnuCells++;
  }
}

W.origin = neu;
W.grid = { x0, z0, nx, nz, cell };

fs.writeFileSync(path.join(OUT_DIR, 'world.json'), JSON.stringify(W));
fs.writeFileSync(path.join(OUT_DIR, 'height.bin'), Buffer.from(newH16.buffer));
fs.writeFileSync(path.join(OUT_DIR, 'cover.bin'), Buffer.from(newC.buffer));

const spawnAfter = (W.places || []).find(p => p.name === '서울대입구');
const spawnLatAfter = spawnAfter ? neu.lat - spawnAfter.z / neu.kz : null;
const spawnLonAfter = spawnAfter ? neu.lon + spawnAfter.x / neu.kx : null;
const driftM = spawnAfter && spawnBefore
  ? Math.hypot((spawnLonAfter - spawnLonBefore) * neu.kx, (spawnLatAfter - spawnLatBefore) * neu.kz)
  : 0;

console.log(
  `Migrated origin (${old.lat}, ${old.lon}) → (${neu.lat}, ${neu.lon})\n` +
  `  affine: dx=${dx.toFixed(2)}m, dz=${dz.toFixed(2)}m, sx=${sx.toFixed(6)}, sz=${sz.toFixed(6)}\n` +
  `  grid:   (${og.x0},${og.z0}) ${og.nx}x${og.nz} → (${x0},${z0}) ${nx}x${nz} (cell=${cell}m)\n` +
  `  snu:    cover===7 cells ${oldSnuCells} → ${newSnuCells}, ox=${W.snu?.ox?.toFixed(1)}, oz=${W.snu?.oz?.toFixed(1)}\n` +
  `  spawn:  서울대입구 (${spawnBefore?.x},${spawnBefore?.z}) → (${spawnAfter?.x},${spawnAfter?.z}), WGS84 drift=${driftM.toFixed(3)}m\n` +
  `  output: ${OUT_DIR}/world.json (${(fs.statSync(path.join(OUT_DIR, 'world.json')).size / 1e6).toFixed(2)}MB)`
);

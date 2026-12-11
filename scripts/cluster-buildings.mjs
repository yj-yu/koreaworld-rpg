#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BFLAG_FILL, BFLAG_GLASS, CHUNK_VERSION, decodeChunk, decodeTerrainTile, decodeTerrainOverview, terrainTileCoords, unpackRoofIndex, procGlass, rnd } from '../src/chunk-format.js';
import { detectSeoulDistrict, SEOUL_DISTRICTS, SEOUL_HERO_LANDMARKS, setSeoulDistrictBoundaries } from '../src/districts.js';
import { minAreaRect, polygonArea } from '../src/footprint-metrics.js';
import { heroConflictExclusions } from './lib/conflict-geometry.mjs';
import { createInstanceSafety, instanceFootprintIoU, ROAD_INTRUSION_TOLERANCE_M2 } from './lib/arch-instance-safety.mjs';
import { compoundModels, fitCompound, isConcave } from './lib/compound-footprints.mjs';
import { archStorefrontReasons, loadArchSigns, updateArchStorefrontCoverage } from './lib/arch-storefronts.mjs';
import './lib/world-static.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const chunkDir = path.join(root, 'public/chunks');
const dataDir = path.join(root, 'public/data');
const catalogPath = path.join(dataDir, 'building-archetypes.json');
// The model pipeline can add variants and reviewed palettes to primary types.
const previousCatalog = fs.existsSync(catalogPath) ? JSON.parse(fs.readFileSync(catalogPath, 'utf8')) : null;
const previousArchetypes = new Map(previousCatalog ? previousCatalog.archetypes.map(a => [a.id, a]) : []);
const mapDir = path.join(dataDir, 'arch-map');
const instanceDir = path.join(dataDir, 'arch-inst');
const instanceVersion = 2;
const instanceHeaderBytes = 48;
const instanceRecordBytes = 28;
const check = process.argv.includes('--check');
// [ARCH-COV] 기존 카탈로그가 있으면 표준화(means,deviations)와 군집 중심을 고정해 ID 1~38의 의미를 유지한다.
// 군집 수 선택(엘보,실루엣)은 청크가 조금만 바뀌어도 20↔21개로 흔들려 ID와 손으로 만든 GLB,팔레트가 어긋났다.
// --refit은 처음부터 다시 군집화한다(ID 재배정, 모델,변형,팔레트를 함께 다시 만들어야 함).
const refit = process.argv.includes('--refit');
const pin = !refit && previousCatalog?.means ? previousCatalog : null;
assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Usage: node scripts/cluster-buildings.mjs [--check]');
const sha256 = data => createHash('sha256').update(data).digest('hex');
const round = (n, decimals = 3) => Number(n.toFixed(decimals));
const ratio = (a, b) => round(100 * a / b, 2);
const kindNames = ['기타', '공동주택', '저층 주거', '상업,미분류', '교육', '종교', '산업', '공공,교통'];
const floorHeight = [3.5, 3, 3, 3.5, 3.5, 3.5, 4.5, 3.5];
const parametricRule = { minRectangularity: 0.85, maxVertices: 6 };
// sRGB material swatches and glazing priors for asset design, not measured facade data.
const facadeStyles = [
  [0.25, ['#D6D0C5', '#BDB4A7', '#A29C93', '#84888A']],
  [0.32, ['#E2DED4', '#C6B9A7', '#B9BFBD', '#9C9388']],
  [0.25, ['#D9CBB8', '#B47965', '#BFBCB2', '#A09D91']],
  [0.46, ['#D0CEC5', '#B1B9BC', '#A9A69E', '#A8806C']], // [ARCH-QA] #827D76 → #A9A69E, #8C6556 → #A8806C: 공유 벽 셰이딩에서 숯색,암갈 벽돌 상자로 보임
  [0.34, ['#D7D2C4', '#BCAB97', '#AE9D86', '#A27463']],
  [0.20, ['#E0D4BB', '#B8987D', '#A86D58', '#78756E']],
  [0.16, ['#C5C8C7', '#9BA7AE', '#B8B3A6', '#819199']],
  [0.36, ['#D8D7D1', '#B6BDC0', '#A6A196', '#8D969C']],
];
// [ARCH-QA] 보존 팔레트의 교체 색(위 표와 같이), 오피스 타워(벽돌 제외, 원 건물은 백색,회색 판넬,유리, 추정 스와치)
const paletteQa = { '#827D76': '#A9A69E', '#8C6556': '#A8806C' };
const towerPalette = ['#D0CEC5', '#B1B9BC', '#C9CFD4', '#DCDAD3'];
const features = ['logHeight', 'logArea', 'logAspect', 'rectangularity', 'logVertices'];
const dimensionTolerance = 0.15, shapeTolerance = 0.1;
const minK = 16, maxK = 32;

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

// Seeded reservoir sampling keeps the training set independent of geography/file order.
function sample(rows, limit, seed) {
  const next = random(seed);
  const result = rows.slice(0, limit);
  for (let i = limit; i < rows.length; i++) {
    const slot = Math.floor(next() * (i + 1));
    if (slot < limit) result[slot] = rows[i];
  }
  return result;
}

function squared(a, b) {
  let sum = 0;
  for (let f = 0; f < features.length; f++) sum += (a[f] - b[f]) ** 2;
  return sum;
}

function nearest(vector, centers) {
  let label = 0, distance = squared(vector, centers[0]);
  for (let i = 1; i < centers.length; i++) {
    const d = squared(vector, centers[i]);
    if (d < distance) { label = i; distance = d; }
  }
  return label;
}

function fit(train, previous, seed) {
  const centers = previous ? previous.centers.slice() : [];
  const next = random(seed);
  if (!centers.length) {
    centers.push(train[Math.floor(next() * train.length)].vector);
  } else {
    // Add a k-means++ seed to the previous solution to refine the same use group.
    const weights = train.map(({ vector }) => squared(vector, centers[nearest(vector, centers)]));
    let draw = next() * weights.reduce((sum, weight) => sum + weight, 0);
    let i = 0;
    while (i < weights.length - 1 && (draw -= weights[i]) > 0) i++;
    centers.push(train[i].vector);
  }
  const labels = new Int16Array(train.length).fill(-1);
  for (let iter = 0; iter < 45; iter++) {
    const sums = centers.map(() => new Float64Array(features.length));
    const counts = new Uint32Array(centers.length);
    let changed = false;
    for (let i = 0; i < train.length; i++) {
      const { vector } = train[i];
      const label = nearest(vector, centers);
      changed ||= label !== labels[i];
      labels[i] = label;
      counts[label]++;
      for (let f = 0; f < features.length; f++) sums[label][f] += vector[f];
    }
    if (!changed) break;
    for (let c = 0; c < centers.length; c++) {
      if (counts[c]) centers[c] = sums[c].map(v => v / counts[c]);
    }
  }
  const mse = train.reduce((sum, { vector }) => sum + squared(vector, centers[nearest(vector, centers)]), 0) / train.length;
  return { centers, mse };
}

function evaluateSilhouette(groups, allocation) {
  let score = 0, population = 0;
  for (const [g, group] of groups.entries()) {
    const centers = group.models[allocation[g] - 1].centers;
    population += group.rows.length;
    if (centers.length < 2) continue;
    const labels = group.validation.map(row => nearest(row.vector, centers));
    const counts = new Uint32Array(centers.length);
    labels.forEach(label => counts[label]++);
    const sums = labels.map(() => new Float64Array(centers.length));
    for (let i = 0; i < labels.length; i++) {
      for (let j = i + 1; j < labels.length; j++) {
        const d = Math.sqrt(squared(group.validation[i].vector, group.validation[j].vector));
        sums[i][labels[j]] += d;
        sums[j][labels[i]] += d;
      }
    }
    let local = 0;
    for (const [i, label] of labels.entries()) {
      if (counts[label] < 2) continue;
      const a = sums[i][label] / (counts[label] - 1);
      let b = Infinity;
      for (let c = 0; c < centers.length; c++) {
        if (c !== label && counts[c]) b = Math.min(b, sums[i][c] / counts[c]);
      }
      if (Number.isFinite(b) && Math.max(a, b) > 0) local += (b - a) / Math.max(a, b);
    }
    score += local / labels.length * group.rows.length;
  }
  return score / population;
}

function addCluster(groups, allocation, seedOffset = 0) {
  let best = -1, gain = 0;
  for (const [i, group] of groups.entries()) {
    const count = allocation[i];
    if (count >= group.train.length) continue;
    const old = group.models[count - 1];
    if (!group.models[count]) {
      const trials = [1, 2, 3].map(seed => fit(group.train, old, seedOffset + 251 + 1949 * group.kind + 101 * count + 17 * seed));
      group.models.push(trials.reduce((a, b) => a.mse <= b.mse ? a : b));
    }
    const improvement = (old.mse - group.models[count].mse) * group.rows.length;
    if (improvement > gain) { best = i; gain = improvement; }
  }
  if (best === -1) return false;
  allocation[best]++;
  return true;
}

function distribution(rows, key) {
  const values = rows.map(row => row[key]).sort((a, b) => a - b);
  const quantile = p => {
    const i = p * (values.length - 1), lower = Math.floor(i);
    return round(values[lower] + (values[Math.ceil(i)] - values[lower]) * (i - lower));
  };
  return { p10: quantile(0.1), p50: quantile(0.5), p90: quantile(0.9) };
}

function estimateStyle(kind, stats) {
  const [windowToWallRatio, facadePaletteSrgb] = facadeStyles[kind] ?? facadeStyles[0];
  const floors = stats.floors.p50;
  let roofType = 'flat';
  if ((kind === 2 && floors <= 2) || (kind === 6 && floors <= 2)) roofType = 'gable';
  if ((kind === 1 && floors >= 10) || (kind === 2 && floors >= 4) ||
      (kind === 3 && floors >= 5)) roofType = 'rooftopPenthouse';
  return {
    floorHeightM: floorHeight[kind] ?? floorHeight[0],
    windowToWallRatio,
    roofType,
    facadePaletteSrgb,
    groundFloorRetail: kind === 3 && stats.h.p50 >= 6.5,
  };
}

function write(file, value) {
  if (!check) {
    fs.writeFileSync(file, value);
    return;
  }
  const matches = typeof value === 'string'
    ? fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') === value
    : fs.readFileSync(file).equals(value);
  assert.ok(matches, `Stale output: ${path.relative(root, file)}`);
}

function encodeInstances(chunk, rows, assignments) {
  const bytes = Buffer.alloc(instanceHeaderBytes + rows.length * instanceRecordBytes);
  bytes.write('ARCH', 0, 'ascii');
  bytes.writeUInt16LE(instanceVersion, 4);
  bytes.writeUInt16LE(instanceHeaderBytes, 6);
  bytes.writeInt16LE(chunk.tx, 8);
  bytes.writeInt16LE(chunk.tz, 10);
  bytes.writeUInt16LE(rows.length, 12);
  bytes.writeUInt16LE(chunk.count, 14);
  bytes.set(Buffer.from(chunk.chunkSha256, 'hex'), 16);
  for (const [i, row] of rows.entries()) {
    const start = instanceHeaderBytes + i * instanceRecordBytes;
    bytes.writeFloatLE(row.x, start);
    bytes.writeFloatLE(row.z, start + 4);
    bytes.writeFloatLE(row.yaw, start + 8);
    bytes.writeFloatLE(row.w, start + 12);
    bytes.writeFloatLE(row.d, start + 16);
    bytes.writeFloatLE(row.h, start + 20);
    bytes.writeUInt16LE(row.archId ?? assignments[row.offset], start + 24);
    bytes.writeUInt16LE(row.index, start + 26);
  }
  return bytes;
}

const origin = JSON.parse(fs.readFileSync(path.join(chunkDir, 'manifest.json'), 'utf8')).origin;
const safety = createInstanceSafety(heroConflictExclusions(origin, SEOUL_HERO_LANDMARKS));
const signGrid = loadArchSigns(chunkDir, origin, JSON.parse(fs.readFileSync(path.join(dataDir, 'community.json'), 'utf8')).signs);
const storefrontReasons = new Map();
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(dataDir, 'seoul-district-boundaries.json'), 'utf8')));
const chunks = {};
const instancesByChunk = new Map();
const groupsByKind = new Map();
let total = 0, fills = 0, invalid = 0;
for (const filename of fs.readdirSync(chunkDir).filter(name => /^c_-?\d+_-?\d+\.bin$/.test(name)).sort()) {
  const bytes = fs.readFileSync(path.join(chunkDir, filename));
  const chunk = decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  assert.equal(chunk.version, CHUNK_VERSION);
  assert.equal(filename, `c_${chunk.tx}_${chunk.tz}.bin`);
  storefrontReasons.set(filename, archStorefrontReasons(chunk, signGrid));
  chunks[filename] = { offset: total, count: chunk.buildings.length, chunkSha256: sha256(bytes) };
  instancesByChunk.set(filename, { tx: chunk.tx, tz: chunk.tz, rows: [] });
  for (const road of chunk.roads) safety.addRoad(road);
  for (const [index, building] of chunk.buildings.entries()) {
    if (building.flags & BFLAG_FILL) { fills++; continue; }
    if (building.pts.length >= 6) safety.addBuilding(building.pts, total + index);
    const { w: a, d: b, cx, cz, yaw: angle } = minAreaRect(building.pts);
    const w = Math.max(a, b), d = Math.min(a, b);
    const area = polygonArea(building.pts), h = building.h, kind = building.k;
    if (!(area > 0 && d > 0 && h > 0)) { invalid++; continue; }
    const lat = origin.lat - cz / origin.kz, lon = origin.lon + cx / origin.kx;
    const district = detectSeoulDistrict(lat, lon)?.name ?? '미분류';
    const rectangularity = Math.min(1, area / (w * d)), vertices = building.pts.length / 2;
    const floors = Math.max(1, Math.round(h / (floorHeight[kind] ?? 3.5)));
    const vector = new Float64Array([Math.log(h), Math.log(area), Math.log(w / d), rectangularity, Math.log(vertices)]);
    if (!groupsByKind.has(kind)) groupsByKind.set(kind, []);
    // Long local X axis, with the same +X toward +Z convention as the HLOD yaw.
    const yaw = (angle + (a < b ? Math.PI / 2 : 0) + Math.PI) % Math.PI;
    groupsByKind.get(kind).push({
      vector, w, d, h, area, rectangularity, vertices, floors, district, lat, lon,
      x: cx, z: cz, yaw, filename, index, offset: total + index, points: building.pts, flags: building.flags,
    });
  }
  total += chunk.buildings.length;
}
const eligible = total - fills - invalid;
assert.ok(eligible > maxK, 'No usable full-city building data');
console.log(`Decoded ${total} buildings in ${Object.keys(chunks).length} chunks (${eligible} clustered)`);

// Global z-scores make feature weights and per-kind marginal inertia comparable.
const means = new Float64Array(features.length), deviations = new Float64Array(features.length);
if (pin) {
  means.set(pin.means);
  deviations.set(pin.deviations);
} else {
  for (const rows of groupsByKind.values()) for (const { vector } of rows) {
    for (let f = 0; f < features.length; f++) means[f] += vector[f] / eligible;
  }
  for (const rows of groupsByKind.values()) for (const { vector } of rows) {
    for (let f = 0; f < features.length; f++) deviations[f] += (vector[f] - means[f]) ** 2 / eligible;
  }
  for (let f = 0; f < features.length; f++) deviations[f] = Math.sqrt(deviations[f]) || 1;
}
const groups = [...groupsByKind.entries()].sort(([a], [b]) => a - b).map(([kind, rows]) => {
  for (const { vector } of rows) {
    for (let f = 0; f < features.length; f++) vector[f] = (vector[f] - means[f]) / deviations[f];
  }
  const validation = sample(rows, Math.min(512, Math.max(1, Math.floor(rows.length / 5))), 181 + kind);
  const heldOut = new Set(validation);
  const train = sample(rows.filter(row => !heldOut.has(row)), 8192, 211 + kind);
  if (!train.length) train.push(rows[0]);
  const models = pin ? [] : [fit(train, null, 257 + kind)];
  return { kind, rows, train, validation, models };
});
assert.ok(groups.length <= minK);
const rowAt = new Array(total);
for (const group of groups) for (const row of group.rows) rowAt[row.offset] = row;
const roundCenter = center => Array.from(center, v => round(v, 6));
// 고정 중심: 카탈로그의 center, 없으면(첫 고정) 직전 산출물에 그 ID로 배정된 건물 벡터의 평균.
function pinnedCenters(first, last, offsetsById) {
  const result = [];
  for (const a of pin.archetypes) {
    if (a.id < first || a.id > last) continue;
    let center = a.center;
    if (!center) {
      const sum = new Float64Array(features.length);
      let n = 0;
      for (const offset of offsetsById().get(a.id) ?? []) {
        const row = rowAt[offset];
        if (!row) continue;
        for (let f = 0; f < features.length; f++) sum[f] += row.vector[f];
        n++;
      }
      // 저장된 인스턴스가 없는 유형(예: 34)은 통계 중앙값으로 중심을 잡는다
      const { h, area, w, d, rectangularity, vertices } = a.stats;
      const raw = [Math.log(h.p50), Math.log(area.p50), Math.log(w.p50 / d.p50), rectangularity.p50, Math.log(vertices.p50)];
      center = roundCenter(n ? sum.map(v => v / n) : raw.map((v, f) => (v - means[f]) / deviations[f]));
    }
    result.push({ id: a.id, kind: a.kind, towerForm: a.towerForm, center: Float64Array.from(center) });
  }
  return result;
}
let mapOffsets = null, instOffsets = null;
const previousMapOffsets = () => mapOffsets ??= (() => {
  // arch-map은 건물마다 1~20 배정. 해시가 같은 청크만 쓴다.
  const index = JSON.parse(fs.readFileSync(path.join(mapDir, 'index.json'), 'utf8'));
  const previous = fs.readFileSync(path.join(mapDir, 'assignments.bin'));
  const byId = new Map();
  for (const [name, { offset, count, chunkSha256 }] of Object.entries(index.chunks)) {
    const current = chunks[name];
    if (!current || current.chunkSha256 !== chunkSha256 || current.count !== count) continue;
    for (let i = 0; i < count; i++) {
      const id = previous[offset + i];
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push(current.offset + i);
    }
  }
  return byId;
})();
const previousInstanceOffsets = () => instOffsets ??= (() => {
  const byId = new Map();
  for (const file of fs.readdirSync(instanceDir).filter(name => /^-?\d+_-?\d+\.bin$/.test(name))) {
    const bytes = fs.readFileSync(path.join(instanceDir, file)), current = chunks[`c_${file}`];
    if (!current || bytes.subarray(16, 48).toString('hex') !== current.chunkSha256) continue;
    for (let k = 0, n = bytes.readUInt16LE(12); k < n; k++) {
      const start = instanceHeaderBytes + k * instanceRecordBytes, id = bytes.readUInt16LE(start + 24);
      if (!byId.has(id)) byId.set(id, []);
      byId.get(id).push(current.offset + bytes.readUInt16LE(start + 26));
    }
  }
  return byId;
})();
const allocation = groups.map(() => 1);
const candidates = [];
for (let k = groups.length; !pin && k <= maxK; k++) {
  if (k >= minK) {
    const inertia = groups.reduce((sum, group, i) => sum + group.models[allocation[i] - 1].mse * group.rows.length / eligible, 0);
    candidates.push({ k, allocation: allocation.slice(), inertia, silhouette: evaluateSilhouette(groups, allocation) });
  }
  if (k === maxK) break;
  if (!addCluster(groups, allocation)) break;
}
assert.ok(pin || candidates.length > 0, 'No distinct models in the candidate range');
const first = candidates[0], last = candidates.at(-1);
for (const candidate of candidates) {
  // Height above the diagonal after normalizing the two axes of the elbow plot.
  candidate.elbow = (first.inertia - candidate.inertia) / (first.inertia - last.inertia || 1)
    - (candidate.k - first.k) / (last.k - first.k || 1);
}
const elbow = Math.max(...candidates.map(item => item.elbow));
const selected = pin ? { k: pin.selectedK } : candidates.filter(item => item.elbow >= elbow - 0.02)
  .sort((a, b) => b.silhouette - a.silhouette || a.k - b.k)[0];
console.log(pin ? `Pinned ${selected.k} archetypes` : `Selected ${selected.k} archetypes (silhouette ${round(selected.silhouette)})`);
const primaryPins = pin ? pinnedCenters(1, selected.k, previousMapOffsets) : null;

const clusters = [];
for (const [i, group] of groups.entries()) {
  const pins = primaryPins?.filter(p => p.kind === group.kind);
  assert.ok(!pin || pins.length, `No pinned archetype for kind ${group.kind}`);
  const centers = pin ? pins.map(p => p.center) : group.models[selected.allocation[i] - 1].centers;
  const buckets = centers.map((center, c) => ({ kind: group.kind, center, rows: [], id: pins?.[c].id }));
  for (const row of group.rows) buckets[nearest(row.vector, centers)].rows.push(row);
  assert.ok(buckets.every(bucket => bucket.rows.length), `Empty archetype for kind ${group.kind}`);
  clusters.push(...buckets);
}
if (pin) clusters.sort((a, b) => a.id - b.id);
else clusters.sort((a, b) => b.rows.length - a.rows.length || a.kind - b.kind);
const assignments = new Uint8Array(total);
const archetypes = clusters.map(({ kind, center, rows, id: pinnedId }, index) => {
  const id = pinnedId ?? index + 1;
  const stats = Object.fromEntries(['w', 'd', 'h', 'area', 'rectangularity', 'vertices', 'floors'].map(key => [key, distribution(rows, key)]));
  const shape = stats.rectangularity.p50 < 0.8 ? '복합형'
    : stats.w.p50 / stats.d.p50 >= 1.8 ? (kind === 1 ? '판상형' : '장방형') : '직사각형';
  const floors = Math.round(stats.floors.p50);
  const name = `${shape} ${kindNames[kind] ?? `용도 ${kind}`} ${floors}층형`;
  const districts = {};
  let dimensionMatches = 0, replacementCandidates = 0, parametricCandidates = 0;
  for (const row of rows) {
    assignments[row.offset] = id;
    districts[row.district] = (districts[row.district] ?? 0) + 1;
    if (row.rectangularity >= parametricRule.minRectangularity && row.vertices <= parametricRule.maxVertices) {
      parametricCandidates++;
      instancesByChunk.get(row.filename).rows.push(row);
    }
    if (['w', 'd', 'h'].every(key => Math.abs(row[key] / stats[key].p50 - 1) <= dimensionTolerance)) {
      dimensionMatches++;
      if (Math.abs(row.rectangularity - stats.rectangularity.p50) <= shapeTolerance) replacementCandidates++;
    }
  }
  const samples = [], coordinates = new Set();
  const representatives = rows.map(row => ({ row, distance: squared(row.vector, center) }))
    .sort((a, b) => a.distance - b.distance || a.row.offset - b.row.offset);
  for (const { row } of representatives) {
    const lat = round(row.lat, 7), lon = round(row.lon, 7), key = `${lat},${lon}`;
    if (coordinates.has(key)) continue;
    coordinates.add(key);
    samples.push({ lat, lon, district: row.district, chunk: row.filename, index: row.index });
    if (samples.length === 5) break;
  }
  const style = estimateStyle(kind, stats);
  const previous = previousArchetypes.get(id);
  if (previous?.kind === kind && previous.variants !== undefined) {
    style.facadePaletteSrgb = previous.style.facadePaletteSrgb.map(h => paletteQa[h] ?? h);
  }
  return {
    id, name, kind, center: roundCenter(center), count: rows.length, percentOfAll: ratio(rows.length, total), stats, districts,
    dimensionMatches, replacementCandidates, parametricCandidates,
    parametricPercentOfArchetype: ratio(parametricCandidates, rows.length),
    parametricPercentOfAll: ratio(parametricCandidates, total),
    style, samples,
    ...(previous?.kind === kind && previous.variants !== undefined ? { variants: previous.variants } : {}),
    // [ARCH-2c] v별 출처 목록(gen_arch_models.py)도 보존
    ...(previous?.kind === kind && previous.variantList ? { variantList: previous.variantList } : {}),
  };
});
assert.equal(assignments.reduce((count, id) => count + Number(id !== 0), 0), eligible);
const coverage = [...new Set([5, 10, 16, archetypes.length])].filter(n => n <= archetypes.length).map(n => {
  const top = archetypes.slice(0, n);
  const assigned = top.reduce((sum, row) => sum + row.count, 0);
  const dimensions = top.reduce((sum, row) => sum + row.dimensionMatches, 0);
  const possible = top.reduce((sum, row) => sum + row.replacementCandidates, 0);
  const parametric = top.reduce((sum, row) => sum + row.parametricCandidates, 0);
  return {
    n, assigned, assignedPercent: ratio(assigned, total), dimensions, dimensionPercent: ratio(dimensions, total),
    possible, possiblePercent: ratio(possible, total), parametric, parametricPercent: ratio(parametric, total),
  };
});
const excludedByReason = { road: 0, landmark: 0, building: 0 };
const rejected = new Uint8Array(total);
let instanceCount = 0, checked = 0;
for (const chunk of instancesByChunk.values()) {
  chunk.rows.sort((a, b) => a.index - b.index);
  chunk.rows = chunk.rows.filter(row => {
    checked++;
    const reason = safety.assess(row, undefined, row.points);
    if (reason) {
      excludedByReason[reason]++;
      rejected[row.offset] = 1;
    }
    return !reason;
  });
  instanceCount += chunk.rows.length;
}
const excluded = Object.values(excludedByReason).reduce((sum, count) => sum + count, 0);
assert.equal(checked, coverage.at(-1).parametric);
assert.equal(instanceCount + excluded, checked);
const safetyAudit = { checked, excluded, shrunk: 0, accepted: instanceCount, excludedByReason };
const active = new Uint8Array(total);
for (const { rows } of instancesByChunk.values()) for (const row of rows) active[row.offset] = 1;
const residualGroups = groups.map(group => {
  const rows = group.rows.filter(row => !active[row.offset]);
  const train = sample(rows, 8192, 1741 + group.kind);
  return { kind: group.kind, rows, train, models: train.length && !pin ? [fit(train, null, 2801 + group.kind)] : [] };
}).filter(group => group.rows.length);
const residualAllocation = residualGroups.map(() => 1);
assert.ok(residualGroups.length <= 10, 'Too many primary uses for ARCH-6');
const residualPins = pin ? pinnedCenters(21, 30, previousInstanceOffsets) : null;
for (let k = residualGroups.length; !pin && k < 10 && addCluster(residualGroups, residualAllocation, 7919); k++) {
  // Allocate to the residual use with the largest population-weighted MSE reduction.
}
const residualClusters = [];
const residualRows = [];
for (const [i, group] of residualGroups.entries()) {
  const pins = residualPins?.filter(p => p.kind === group.kind);
  assert.ok(!pin || pins.length, `No pinned ARCH-6 archetype for kind ${group.kind}`);
  const centers = pin ? pins.map(p => p.center) : group.models[residualAllocation[i] - 1].centers;
  const buckets = centers.map((center, c) => ({ kind: group.kind, center, rows: [], accepted: [], id: pins?.[c].id }));
  for (const row of group.rows) {
    const bucket = buckets[nearest(row.vector, centers)];
    bucket.rows.push(row);
    residualRows.push({ row, bucket });
  }
  residualClusters.push(...buckets.filter(bucket => bucket.rows.length));
}

const districtCoverage = Object.fromEntries(SEOUL_DISTRICTS.map(({ name }) =>
  [name, { total: 0, active: 0, estimatedAdditional: 0 }]));
for (const group of groups) for (const row of group.rows) {
  const stat = districtCoverage[row.district] ??= { total: 0, active: 0, estimatedAdditional: 0 };
  stat.total++;
  stat.active += active[row.offset];
}
if (total !== eligible) (districtCoverage['미분류'] ??= { total: 0, active: 0, estimatedAdditional: 0 }).total += total - eligible;
const minIoU = 0.8;
const scales = [1, 0.975, 0.95, 0.925, 0.9];
const transforms = scales.flatMap(w => scales.map(d => [w, d])).sort((a, b) => b[0] * b[1] - a[0] * a[1]);
function fitInstance(row) {
  for (const [sx, sz] of transforms) {
    const w = row.w * sx, d = row.d * sz;
    const area = w * d;
    if (Math.min(area, row.area) / Math.max(area, row.area) < minIoU - 1e-6) continue;
    const transform = { x: row.x, z: row.z, yaw: row.yaw, w, d, offset: row.offset };
    if (instanceFootprintIoU(transform, row.points, row.area) < minIoU) continue;
    if (!safety.assess(transform, undefined, row.points)) return { row, w, d, h: row.h };
    rejected[row.offset] = 1;
  }
  return null;
}
function isDobongsanCanopy(row) {
  if (row.filename !== 'c_12_-28.bin') return false;
  // The worker renders these T20a platform roofs before looking at the skip mask.
  const xs = row.points.filter((_, i) => i % 2 === 0), zs = row.points.filter((_, i) => i % 2 === 1);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const length = z1 - z0;
  return z0 >= -13765 && z1 <= -13542 && z1 >= -13566 &&
    ((x0 >= 5988 && x1 <= 6026 && length > 215) || (x0 >= 6017 && x1 <= 6080 && length > 160 && length < 166));
}
let additional = 0;
residualRows.sort((a, b) => a.row.offset - b.row.offset);
for (const { row, bucket } of residualRows) {
  // Conservative ARCH-3 veto: exclude the whole 20m glass-hash band for uses 3/7.
  const gate = row.filename === 'c_-1_-3.bin' && Math.abs(row.x + 98.6) < 4 && Math.abs(row.z + 1160) < 4;
  if (gate || isDobongsanCanopy(row) || (row.flags & BFLAG_GLASS) || row.h >= 21 ||
      (row.h >= 20 && (bucket.kind === 3 || bucket.kind === 7))) continue;
  const instance = fitInstance(row);
  if (!instance) continue;
  bucket.accepted.push(instance);
  districtCoverage[row.district].estimatedAdditional++;
  additional++;
}
for (const stat of Object.values(districtCoverage)) {
  stat.residual = stat.total - stat.active;
  stat.activePercent = stat.total ? ratio(stat.active, stat.total) : 0;
  stat.additionalPercentagePoints = stat.total ? ratio(stat.estimatedAdditional, stat.total) : 0;
  stat.projectedPercent = stat.total ? ratio(stat.active + stat.estimatedAdditional, stat.total) : 0;
}
if (pin) residualClusters.sort((a, b) => a.id - b.id);
else residualClusters.sort((a, b) => b.accepted.length - a.accepted.length || b.rows.length - a.rows.length || a.kind - b.kind);
let activated = 0, shrunk = 0;
const proposals = residualClusters.map(({ kind, center, rows, accepted, id: pinnedId }, i) => {
  const id = pinnedId ?? 21 + i;
  const ready = fs.existsSync(path.join(root, 'public/models/arch', `${id}.glb`));
  if (ready) for (const { row, w, d, h } of accepted) {
    // Preserve the primary classification in arch-map.
    instancesByChunk.get(row.filename).rows.push({ ...row, w, d, h, archId: id });
    activated++;
    shrunk += Number(w < row.w || d < row.d);
    const district = districtCoverage[row.district];
    district.activatedAdditional = (district.activatedAdditional ?? 0) + 1;
  }
  const stats = Object.fromEntries(['w', 'd', 'h', 'floors', 'area', 'rectangularity', 'vertices'].map(key => [key, distribution(rows, key)]));
  const coverage = accepted.length;
  const fittedDimensions = coverage ? Object.fromEntries(['w', 'd', 'h'].map(key => [key, distribution(accepted, key)])) : null;
  const style = estimateStyle(kind, stats);
  const roofH = { flat: 0.9, gable: 2, rooftopPenthouse: 2.6 }[style.roofType];
  const shape = stats.rectangularity.p50 < 0.8 ? '복합 외곽군'
    : stats.w.p50 / stats.d.p50 >= 1.8 ? '장방형군' : '직사각 외곽군';
  const name = `${shape} ${kindNames[kind] ?? `용도 ${kind}`} ${Math.round(stats.floors.p50)}층형`;
  const sampleRows = coverage ? accepted.map(item => item.row) : rows;
  const samples = sampleRows.map(row => ({ row, distance: squared(row.vector, center) }))
    .sort((a, b) => a.distance - b.distance || a.row.offset - b.row.offset).slice(0, 5)
    .map(({ row }) => ({ lat: round(row.lat, 7), lon: round(row.lon, 7), district: row.district, chunk: row.filename, index: row.index }));
  return {
    id, status: ready ? 'ready' : 'proposed', name, kind, center: roundCenter(center), count: rows.length, stats, fittedDimensions, style, samples,
    modelSpec: {
      body: 'rectangular', bodySize: [1, 1, 1], bodyOrigin: 'bottomCenter', longAxis: 'X', frontAxis: '+Z',
      roof: { type: style.roofType, roofH, scaleY: false },
      facade: { material: 'arch_vc', atlas: 'ARCH-2b', windows: 'atlas', maxFootprintOverhang: 0 },
      maxTriangles: 300,
    },
    activatedAdditional: ready ? coverage : 0,
    estimatedAdditional: coverage, estimatedAdditionalPercentOfAll: ratio(coverage, total),
    estimatedAdditionalPercentOfResidual: ratio(coverage, total - instanceCount),
  };
});
assert.equal(proposals.reduce((sum, item) => sum + item.count, 0), eligible - instanceCount);
assert.equal(proposals.reduce((sum, item) => sum + item.estimatedAdditional, 0), additional);
assert.equal(Object.values(districtCoverage).reduce((sum, item) => sum + item.total, 0), total);
const proposalCoverage = {
  residual: total - instanceCount, clustered: eligible - instanceCount, estimatedAdditional: additional,
  additionalPercentagePoints: ratio(additional, total), residualPercent: ratio(additional, total - instanceCount),
  projectedCount: instanceCount + additional, projectedPercent: ratio(instanceCount + additional, total),
  minIoU, scales, districts: districtCoverage,
};
// v2 only carries tall records from the ARCH-8 fitting pass. Previous tall
// records were vetoed by the worker and remain in the ARCH-4 historical tally.
let legacyTall = 0;
for (const chunk of instancesByChunk.values()) {
  chunk.rows = chunk.rows.filter(row => {
    if (row.h < 21) return true;
    legacyTall++;
    return false;
  });
}
const measured = JSON.parse(fs.readFileSync(path.join(dataDir, 'building-colors.json'), 'utf8')).buildings.map(b => ({
  x: (b.lon - origin.lon) * origin.kx, z: (origin.lat - b.lat) * origin.kz, r: b.r || 18,
}));
const tallGroups = ['판상형 아파트', '탑상형 아파트', '오피스 타워'].map(name => ({ name, rows: [] }));
let tallChecked = 0, tallProtected = 0;
for (const group of groups) for (const row of group.rows) {
  if (row.h < 21 || (group.kind !== 1 && group.kind !== 3)) continue;
  tallChecked++;
  let cx = 0, cz = 0;
  for (let i = 0; i < row.points.length; i += 2) {
    cx += row.points[i]; cz += row.points[i + 1];
  }
  cx /= row.vertices; cz /= row.vertices;
  if ((group.kind === 1 && row.h >= 60) || isDobongsanCanopy(row) ||
      procGlass(row.flags, group.kind, row.h, rnd(Math.round(cz * 5), Math.round(cx * 2))) ||
      measured.some(b => (cx - b.x) ** 2 + (cz - b.z) ** 2 < b.r ** 2)) {
    tallProtected++;
    continue;
  }
  tallGroups[group.kind === 3 ? 2 : Number(row.w / row.d < 1.8)].rows.push(row);
}
let tallActivated = 0, tallAccepted = 0, nextTallId = 31;
const tallArchetypes = [];
const tallPins = pin ? pinnedCenters(31, 38, previousInstanceOffsets) : null;
for (const [index, { name, rows }] of tallGroups.entries()) {
  if (!rows.length) continue;
  let centers, ids;
  if (pin) {
    const pins = tallPins.filter(p => p.towerForm === index);
    centers = pins.map(p => p.center);
    ids = pins.map(p => p.id);
  } else {
    const train = sample(rows, 8192, 9239 + index);
    const k = Math.min(index === 2 ? 2 : 3, train.length);
    let model = null;
    for (let i = 0; i < k; i++) model = fit(train, model, 9413 + index * 3 + i);
    centers = model.centers;
  }
  const buckets = centers.map((center, c) => Object.assign([], { center, id: ids?.[c] }));
  for (const row of rows) buckets[nearest(row.vector, centers)].push(row);
  const ordered = pin ? buckets : buckets.filter(items => items.length).sort((a, b) => b.length - a.length);
  for (const bucket of ordered) {
    const id = bucket.id ?? nextTallId++, kind = index === 2 ? 3 : 1;
    const accepted = bucket.sort((a, b) => a.offset - b.offset).map(fitInstance).filter(Boolean);
    const stats = Object.fromEntries(['w', 'd', 'h', 'floors', 'area', 'rectangularity', 'vertices'].map(key => [key, distribution(bucket, key)]));
    const style = { ...estimateStyle(kind, stats), roofType: 'rooftopPenthouse', ...(index === 2 ? { facadePaletteSrgb: towerPalette } : {}) };
    const ready = fs.existsSync(path.join(root, 'public/models/arch', `${id}.glb`));
    tallAccepted += accepted.length;
    if (ready) for (const { row, w, d, h } of accepted) {
      instancesByChunk.get(row.filename).rows.push({ ...row, w, d, h, archId: id });
      tallActivated++;
    }
    tallArchetypes.push({
      id, kind, status: ready ? 'ready' : 'proposed', towerForm: index, center: roundCenter(bucket.center),
      name: `${name} ${Math.round(stats.floors.p50)}층형 (${round(stats.w.p50, 1)}×${round(stats.d.p50, 1)}m)`,
      count: bucket.length, stats, style, activatedAdditional: ready ? accepted.length : 0, safetyAccepted: accepted.length,
      modelSpec: {
        body: 'rectangular', bodySize: [1, 1, 1], bodyOrigin: 'bottomCenter', longAxis: 'X', frontAxis: '+Z',
        roof: { type: style.roofType, roofH: index === 2 ? 3.2 : 2.8, scaleY: false },
        facade: { material: 'arch_vc', atlas: 'ARCH-2b', windows: 'atlas', maxFootprintOverhang: 0 },
        maxTriangles: 300,
      },
    });
  }
}
const tallCoverage = { checked: tallChecked, protected: tallProtected, accepted: tallAccepted, activated: tallActivated,
  additionalPercentagePoints: ratio(tallActivated, total), legacyTall };
const assigned = new Uint8Array(total);
for (const { rows } of instancesByChunk.values()) for (const row of rows) assigned[row.offset] = 1;
const terrain = JSON.parse(fs.readFileSync(path.join(chunkDir, 'manifest.json'))).terrain;
const readTerrain = file => {
  const raw = fs.readFileSync(path.join(root, 'public', file));
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
};
const overview = decodeTerrainOverview(readTerrain(terrain.overview));
const terrainTiles = new Map();
function ground(x, z) {
  const [tx, tz] = terrainTileCoords(x, z), key = `${tx},${tz}`;
  if (!terrainTiles.has(key)) {
    const file = terrain.template.replace('{tx}', tx).replace('{tz}', tz);
    terrainTiles.set(key, fs.existsSync(path.join(root, 'public', file)) ? decodeTerrainTile(readTerrain(file)) : null);
  }
  const tile = terrainTiles.get(key) ?? overview;
  const nx = tile.n ?? tile.nx, nz = tile.n ?? tile.nz;
  const gx = Math.max(0, Math.min(nx - 1, (x - tile.x0) / tile.cell));
  const gz = Math.max(0, Math.min(nz - 1, (z - tile.z0) / tile.cell));
  const i = Math.min(nx - 2, Math.floor(gx)), j = Math.min(nz - 2, Math.floor(gz));
  const ax = gx - i, az = gz - j, n = j * nx + i, h = tile.heights;
  return ((1 - ax) * h[n] + ax * h[n + 1]) * (1 - az) +
    ((1 - ax) * h[n + nx] + ax * h[n + nx + 1]) * az;
}
const compoundReasons = {
  fillOrInvalid: fills + invalid, protectedOrTall: 0, tiny: 0, steep: 0,
  nonResidential: 0, lShape: 0, uShape: 0, otherConcave: 0, safety: 0, other: 0,
};
const compoundSafety = { road: 0, landmark: 0, building: 0 };
const compoundRetries = [];
const compoundBuckets = new Map(compoundModels.map(model => [model.id, { model, candidates: 0, accepted: [] }]));
for (const group of groups) for (const row of group.rows) {
  if (assigned[row.offset]) continue;
  let cx = 0, cz = 0;
  for (let i = 0; i < row.points.length; i += 2) {
    cx += row.points[i];
    cz += row.points[i + 1];
  }
  cx /= row.vertices;
  cz /= row.vertices;
  const roofIndex = unpackRoofIndex(row.flags);
  if (row.h >= 21 || isDobongsanCanopy(row) ||
      (group.kind === 2 && row.h <= 8 && ((33025 >> roofIndex) & 1)) ||
      procGlass(row.flags, group.kind, row.h, rnd(Math.round(cz * 5), Math.round(cx * 2))) ||
      measured.some(b => (cx - b.x) ** 2 + (cz - b.z) ** 2 < b.r ** 2)) {
    compoundReasons.protectedOrTall++;
    continue;
  }
  if (row.area < 20 || row.d < 3) { compoundReasons.tiny++; continue; }
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < row.points.length; i += 2) {
    const h = ground(row.points[i], row.points[i + 1]);
    min = Math.min(h, min);
    max = Math.max(h, max);
  }
  if (max - min > 2) { compoundReasons.steep++; continue; }
  if (!isConcave(row.points)) {
    compoundReasons[rejected[row.offset] ? 'safety' : 'other']++;
    continue;
  }
  const instance = fitCompound(row);
  if (!instance) { compoundReasons.otherConcave++; continue; }
  // [ARCH-QA2] 복합형 모델,팔레트는 저층 주거(k=2)용, 상가,업무 등 다른 용도(약 3200동, 12m 이상 상가 다수)는 주거 외벽으로 바뀌어 원본 메시 유지
  if (group.kind !== 2) { compoundReasons.nonResidential++; continue; }
  const bucket = compoundBuckets.get(instance.archId);
  compoundReasons[bucket.model.form === 'L' ? 'lShape' : 'uShape']++;
  bucket.candidates++;
  // Audit the enclosing Float32 MBR. This conservatively reserves the notch too.
  const reason = safety.assess(instance, undefined, row.points);
  if (reason) {
    compoundSafety[reason]++;
    compoundRetries.push({ bucket, instance, row, kind: group.kind, reason });
    continue;
  }
  bucket.accepted.push({ instance, row, kind: group.kind });
}
const recoveredByReason = { road: 0, landmark: 0, building: 0 };
for (const { bucket, instance, row, kind, reason } of compoundRetries) {
  // Keep every ARCH-9 approval. Rejected models reserve only their occupied footprint.
  if (safety.assess(instance, bucket.model.rectangles, row.points)) continue;
  bucket.accepted.push({ instance, row, kind });
  recoveredByReason[reason]++;
}
const recovered = Object.values(recoveredByReason).reduce((sum, count) => sum + count, 0);
const compoundArchetypes = [];
let compoundActivated = 0, compoundAccepted = 0;
for (const { model, candidates, accepted } of compoundBuckets.values()) {
  if (!accepted.length) continue;
  const { id, form, outline } = model;
  const ready = fs.existsSync(path.join(root, 'public/models/arch', `${id}.glb`));
  const byKind = new Map();
  for (const { instance, row, kind } of accepted) {
    byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
    if (ready) instancesByChunk.get(row.filename).rows.push(instance);
  }
  const kind = [...byKind].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
  const stats = Object.fromEntries(['w', 'd', 'h', 'floors', 'area', 'rectangularity', 'vertices']
    .map(key => [key, distribution(accepted.map(({ row }) => row), key)]));
  compoundAccepted += accepted.length;
  if (ready) compoundActivated += accepted.length;
  compoundArchetypes.push({
    id, name: `${form === 'L' ? 'ㄱ' : 'ㄷ'}자 복합형 ${id}`, kind, status: ready ? 'ready' : 'proposed',
    count: candidates, safetyAccepted: accepted.length, activatedAdditional: ready ? accepted.length : 0,
    stats, style: { ...estimateStyle(kind, stats), roofType: 'flat' },
    modelSpec: {
      body: 'compound', bodySize: [1, 1, 1], bodyOrigin: 'bottomCenter', footprintXZ: outline,
      roof: { type: 'flat', roofH: 0.9, scaleY: false },
      facade: { atlas: 'ARCH-2b', material: 'arch_vc', maxFootprintOverhang: 0 }, maxTriangles: 300,
    },
  });
}
const previousRecords = instanceCount - legacyTall + activated + tallActivated;
const residual = total - previousRecords;
assert.equal(Object.values(compoundReasons).reduce((sum, n) => sum + n, 0), residual);
const compoundCoverage = { residual, reasons: compoundReasons, boundingBoxRejected: compoundSafety,
  recovered, recoveredByReason, additionalPercentagePointsFromRecovery: ratio(recovered, total),
  accepted: compoundAccepted, activated: compoundActivated, additionalPercentagePoints: ratio(compoundActivated, total) };
console.log('ARCH-9', compoundCoverage);
const activation = {
  additional: activated, shrunk, additionalPercentagePoints: ratio(activated, total),
  combined: previousRecords + compoundActivated,
  combinedPercent: ratio(previousRecords + compoundActivated, total),
};
const instanceData = {
  version: instanceVersion, path: 'data/arch-inst/{tx}_{tz}.bin', files: instancesByChunk.size,
  records: activation.combined, headerBytes: instanceHeaderBytes, recordBytes: instanceRecordBytes,
  bytes: instancesByChunk.size * instanceHeaderBytes + activation.combined * instanceRecordBytes,
};
console.log(`ARCH-6: ${proposals.length} proposals, ${additional} estimated additional / ${total} buildings`);
const catalog = {
  version: 1, total, eligible, fills, invalid, selectedK: selected.k, centers: pin ? 'pinned' : 'fitted',
  features, means: Array.from(means), deviations: Array.from(deviations),
  floorHeightMByKind: floorHeight, dimensionTolerance, rectangularityTolerance: shapeTolerance,
  parametricRule,
  parametricCandidateCount: checked,
  parametricPercentOfAll: coverage.at(-1).parametricPercent,
  instanceData,
  safetyAudit,
  styleBasis: 'designPriorByKindAndMedianFloorsNotMeasured',
  candidates: pin ? pin.candidates : candidates.map(({ inertia, silhouette, elbow: distance, ...item }) => ({ ...item, inertia: round(inertia, 6), silhouette: round(silhouette, 6), elbow: round(distance, 6) })),
  allocationKinds: pin ? pin.allocationKinds : groups.map(group => group.kind), coverage, proposalCoverage, activation, tallCoverage, compoundCoverage,
  archetypes: [...archetypes, ...proposals, ...tallArchetypes, ...compoundArchetypes],
};
// The preservation rule is applied to every final renderer record, without refitting cluster IDs.
const eligibleCounts = new Map(), storefrontRemoved = {};
let eligibleRecords = 0;
for (const [filename, chunk] of instancesByChunk) {
  const reasons = storefrontReasons.get(filename);
  chunk.rows = chunk.rows.filter(row => {
    const reason = reasons[row.index];
    if (reason) {
      storefrontRemoved[reason] = (storefrontRemoved[reason] ?? 0) + 1;
      return false;
    }
    const id = row.archId ?? assignments[row.offset];
    eligibleCounts.set(id, (eligibleCounts.get(id) ?? 0) + 1);
    eligibleRecords++;
    return true;
  });
}
updateArchStorefrontCoverage(catalog, eligibleCounts, storefrontRemoved, eligibleRecords, instancesByChunk.size,
  instancesByChunk.size * instanceHeaderBytes + eligibleRecords * instanceRecordBytes);

const rankRows = archetypes.map(({ id, name, kind, count, percentOfAll, stats, parametricCandidates, parametricPercentOfArchetype, parametricPercentOfAll }) =>
  `| ${id} | ${name} | ${kind} | ${count} | ${percentOfAll.toFixed(2)}% | ${stats.w.p50} × ${stats.d.p50} × ${stats.h.p50} | ${parametricCandidates} | ${parametricPercentOfArchetype.toFixed(2)}% | ${parametricPercentOfAll.toFixed(2)}% |`);
const coverageRows = coverage.map(row =>
  `| ${row.n} | ${row.assigned} (${row.assignedPercent.toFixed(2)}%) | ${row.possible} (${row.possiblePercent.toFixed(2)}%) | ${row.parametric} (${row.parametricPercent.toFixed(2)}%) |`);
const modelRows = catalog.candidates.map(row =>
  `| ${row.k}${row.k === selected.k ? ' ✓' : ''} | ${row.inertia} | ${row.silhouette} | ${row.elbow} |`);
const proposalRows = proposals.map(a => {
  const size = a.fittedDimensions ?? a.stats;
  return `| ${a.id} | ${a.name} | ${a.count} | ${size.w.p50} × ${size.d.p50} × ${size.h.p50} | 직사각형 몸체 | ${a.style.roofType}, ${a.modelSpec.roof.roofH}m | ${a.style.floorHeightM}m / ${round(100 * a.style.windowToWallRatio)}% / ${a.style.groundFloorRetail ? '상가' : '일반'} | ${a.style.facadePaletteSrgb.join(' / ')} | ${a.estimatedAdditional} (${a.estimatedAdditionalPercentOfAll.toFixed(2)}%) |`;
});
const districtRows = Object.entries(districtCoverage).map(([name, row]) =>
  `| ${name} | ${row.total} | ${row.active} (${row.activePercent.toFixed(2)}%) | ${row.residual} | ${row.estimatedAdditional} (+${row.additionalPercentagePoints.toFixed(2)}%p) | ${row.projectedPercent.toFixed(2)}% |`);
// Preserve the model team's hand-authored sections when regenerating derived results.
const reportPath = path.join(root, 'out/archetypes.md'); fs.mkdirSync(path.dirname(reportPath), { recursive: true });
const previousReport = fs.existsSync(reportPath) ? fs.readFileSync(reportPath, 'utf8').replaceAll('\r\n', '\n') : '';
const modelSection = previousReport.match(/^## ARCH-2 .*\n[\s\S]*?(?=^## |$(?![\s\S]))/m)?.[0].trimEnd();
const atlasSection = previousReport.match(/^## ARCH-2b .*\n[\s\S]*?(?=^## |$(?![\s\S]))/m)?.[0].trimEnd();
const engineSection = previousReport.match(/^## ARCH-3 .*\n[\s\S]*?(?=^## |$(?![\s\S]))/m)?.[0].trimEnd();
const doc = `# 서울 일반 건물 아키타입 분석 (ARCH-1, ARCH-1b, ARCH-1c, ARCH-4, ARCH-6, ARCH-7, ARCH-8, ARCH-9, ARCH-10)

\`node scripts/cluster-buildings.mjs\`로 생성하고 \`node scripts/cluster-buildings.mjs --check\`로 바이트 단위 재현성을 검사한다.
500m 청크 ${Object.keys(chunks).length}개의 건물 레코드 ${total}건에서 지면 폴리곤 ${fills}건과 유효 치수가 없는 레코드 ${invalid}건을 제외한 ${eligible}건을 ${selected.k}개 군집으로 분류했다. 군집 내 비율은 해당 군집 건수, 전체 비율과 커버리지는 전체 ${total}개 청크 레코드를 분모로 쓴다.

## 방법과 해석

- 기존 코덱과 최소면적 외접 사각형을 사용했다. w는 긴 변, d는 짧은 변이다. 자치구는 사각형 중심을 경계 폴리곤으로 분류하고, 경계 밖은 기존 조회 함수의 최근접 판정을 따른다.
- 원천 용도 코드 k를 먼저 분리하고, 로그 높이,면적,장단비,꼭짓점 수와 직사각형도를 전체 모집단에서 표준화해 용도별 k-means를 적용했다. 층수는 코드별 층고 가정으로 계산한 추정치다. 높이와 중복되므로 층수는 이름,통계에, 위치와 자치구는 표본,분포에만 사용했다.
- 용도별 학습 표본은 최대 8,192개, 별도 평가 표본은 최대 512개다. 모집단 가중 평균 제곱거리 감소폭이 가장 큰 용도에 군집을 하나씩 배분했다. 16~32개 후보 가운데 정규화한 엘보 점수가 최고값에서 0.02 이내인 후보 중, 용도 내 평가 실루엣을 모집단 가중해 가장 높은 모델을 택했다.
- 코드 3에는 상업과 원천 미분류 건물이 함께 들어간다. 이름은 형태와 추정 층수의 요약이며 건축물대장 용도나 설계 도면을 인증하지 않는다. 샘플 좌표는 군집 중심에 가까운 서로 다른 외접 사각형 중심이며, 원본 청크와 0부터 시작하는 건물 인덱스를 함께 기록했다.

## 군집 결과

| ID | 아키타입 | 용도 코드 | 건수 | 전체 비율 | 중앙 w × d × h (m) | 파라메트릭 후보 | 군집 내 비율 | 전체 기여율 |
| ---: | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
${rankRows.join('\n')}

## 대체 후보 커버리지

| 상위 N개 (군집 규모순) | 군집 배정 | 기존 고정 치수 후보 | 파라메트릭 후보 |
| ---: | ---: | ---: | ---: |
${coverageRows.join('\n')}

- 파라메트릭 모델은 건물마다 w*d,h를 독립 스케일한다. 배정된 군집 안에서 원본 풋프린트 직사각형도(면적/최소면적 외접 사각형 면적) ≥ ${parametricRule.minRectangularity}, 원본 꼭짓점 수 ≤ ${parametricRule.maxVertices}를 모두 만족하면 후보로 센다. 분류와 후보 계산에는 반올림 전 값을 사용한다.
- 기존 고정 치수 후보는 중앙 w/d/h 각각 ±15% 및 중앙 직사각형도 차이 0.10 이하로 집계해 비교용으로 남겼다.
- ARCH-2/3에서는 실제 GLB의 바닥 윤곽과 회전 정합을 확인해 원본 풋프린트 대비 IoU 0.80 이상을 별도로 검증하고, 건물과 도로,캠퍼스,랜드마크 충돌, 지형과 바닥 높이, 진입부 및 실루엣을 검사한다. 모든 조건을 충족하지 못하면 기존 메시를 유지한다.

## 스타일 파라미터 계약

- 각 아키타입의 \`style.floorHeightM\`는 월드 미터 단위의 명목 층고다. 아키타입 제작과 셰이더는 실제 건물 높이에 맞춰 층 반복 수를 정할 때 이 값을 기준으로 사용한다.
- \`windowToWallRatio\`는 창 면적 ÷ 외벽 면적의 설계 기본값(0~1)이다. \`facadePaletteSrgb\`는 안정적으로 선택할 수 있는 순서 있는 sRGB #RRGGBB 색상 4개다. 팔레트 인덱스 0이 기본색이다.
- \`roofType\`은 \`flat\`(평지붕), \`gable\`(박공), \`rooftopPenthouse\`(평지붕+옥탑) 중 하나다. 저층 주거,산업의 2층 이하 중앙값에는 박공을, 10층 이상 공동주택,4층 이상 저층 주거,5층 이상 상업군에는 옥탑을 기본 형태로 제안했다.
- \`groundFloorRetail\`은 스타일이 1층 상가 입면을 권장하는지 나타낸다. 용도 3의 중앙 높이가 6.5m 이상일 때만 켠다. 층고,창 비율,지붕,외벽 색,상가 여부는 관측 속성이 아니라 용도 코드와 중앙 층수,높이를 바탕으로 제안한 제작 기본값이다. 특히 용도 3에 포함된 미분류 건물의 개별 상가 여부는 이 값으로 확정할 수 없다.

## 모델 선택 진단

| 군집 수 | 모집단 가중 평균 제곱거리 | 평가 실루엣 | 엘보 점수 |
| ---: | ---: | ---: | ---: |
${modelRows.join('\n')}

## 데이터 읽기

- \`public/data/building-archetypes.json\`은 군집별 건수,비율, w/d/h 및 기타 형상 지표의 p10/p50/p90, 자치구별 건수와 대표 샘플을 담는다. ID는 이번 입력과 생성 스크립트 버전에 종속된다.
- \`public/data/arch-map/index.json\`은 각 청크 파일명의 SHA-256, 바이트 오프셋과 레코드 수를 제공한다. \`assignments.bin\`에서 해당 구간을 \`Uint8Array\`로 해석하면 \`decodeChunk().buildings\` 순서와 일치한다. ID 0은 미배정이다. 비어 있는 청크는 길이 0으로 기록한다. 같은 길이로 재생성된 청크도 건물 순서나 원본 해시가 다르면 매핑을 다시 생성한다.
- 매핑의 ID는 아키타입 스타일을 가리킨다. 개별 건물의 대체 가능 여부는 원본 풋프린트와 위 기준으로 판정한다. 기존 청크 포맷과 런타임 로드 경로를 유지했다.

${modelSection ? modelSection + '\n\n' : ''}## ARCH-1c 인스턴스 바이너리 v1

\`public/data/arch-inst/{tx}_{tz}.bin\`은 원본 \`public/chunks/c_{tx}_{tz}.bin\`과 1:1 대응한다. 빈 청크나 후보가 없는 청크도 헤더를 갖는다. ${instanceData.files}개 파일, 안전성 감사 통과 ${instanceData.records}개, 전체 ${instanceData.bytes}바이트다. 모든 수치는 리틀 엔디언이다.

| 헤더 오프셋 | 타입 | 필드 |
| ---: | --- | --- |
| 0 | ASCII 4바이트 | 매직 \`ARCH\` |
| 4 | Uint16 | 버전 2 |
| 6 | Uint16 | 헤더 길이 48 |
| 8, 10 | Int16 × 2 | 청크 tx, tz |
| 12 | Uint16 | 인스턴스 레코드 수 |
| 14 | Uint16 | 원본 청크 건물 수 |
| 16 | Uint8 × 32 | 원본 SEOU 청크 전체 SHA-256 원시 바이트 |

레코드는 48바이트 지점에서 시작하며 간격은 28바이트다. 0부터 시작하는 원본 건물 인덱스 순으로 정렬된다.

| 레코드 오프셋 | 타입 | 필드 |
| ---: | --- | --- |
| 0, 4 | Float32 × 2 | x, z. 청크 로컬이 아닌 서울 월드 미터 단위 외접 사각형 중심 |
| 8 | Float32 | yaw. +X에서 +Z 방향으로 잰 라디안. 외접 사각형의 긴 변 방향을 π 주기로 정규화 |
| 12, 16, 20 | Float32 × 3 | w, d, h. 긴 변, 짧은 변, 원본 높이(미터) |
| 24 | Uint16 | 카탈로그 아키타입 ID |
| 26 | Uint16 | \`decodeChunk().buildings\` 원본 인덱스 |

ARCH-3 메인 스레드는 Near/Mid에서 파일을 가져와 매직,버전,좌표,길이(48 + 28 × 레코드 수),원본 건물 수,SHA-256을 청크와 대조한다. SHA-256은 청크 버퍼를 워커로 전송하기 전에 계산한다. 월드 지반은 위치 (x, z)에서 기존 DEM으로 샘플링하며, 지반 로딩,정합 검증이 끝난 후보만 적용한다.

- ARCH-2 GLB의 \`body\`는 바닥 중심 원점, +Y 위, 긴 변 +X 규약으로 (w, h, d) 스케일을 적용한다. \`roof\` 노드는 몸체 위 y = h에 두고 (w, 1, d)로 스케일해 미터 단위 지붕 높이를 유지한다. 두 노드의 Three.js +Y축 회전은 \`-yaw\`다. yaw는 장축 방향이며 180°로 대칭이다. GLB 앞면(+Z)과 실제 출입구나 상가 방향의 일치는 위치별로 따로 검증한다.

메인 스레드는 모델,지반,원본,공간 검증을 통과해 **실제로 인스턴싱할** 인덱스만 비트 마스크에 설정한다. \`Uint8Array(Math.ceil(originalCount / 8))\`에서 원본 인덱스 \`i\`는 바이트 \`i >> 3\`의 비트 \`1 << (i & 7)\`다. 워커에는 마스크만 추가로 전달하며, 설정된 비트는 해당 건물의 렌더 메시만 건너뛴다. 충돌,기타 시뮬레이션 데이터와 특수 건물 경로는 유지한다. 파일을 사용할 수 없거나 판정에 실패하면 해당 비트를 0으로 두고 기존 메시를 렌더링한다. Far HLOD는 기존 경로를 사용한다.

## ARCH-4 대체 안전성 감사

- 검사 ${checked}동, 제외 ${excluded}동, 치수 축소 0동, 통과 ${instanceCount}동. 제외 사유는 도로 ${excludedByReason.road}동, 히어로 랜드마크 ${excludedByReason.landmark}동, 이웃 건물 ${excludedByReason.building}동이며, 한 후보에 처음 해당하는 사유만 센다.
- 기존 충돌 감사의 30m 공간 인덱스와 도로 등급(c ≤ 4),교량 제외 기준, 히어로 랜드마크 투영,제외영역 정의를 공유한다. 도로는 차도 전체 폭과 세그먼트 끝을 덮는 사각 회랑으로 검사하고, 랜드마크는 원 또는 외곽 다각형을 검사한다.
- 파일에 저장되는 Float32 MBR의 평면을 청크 경계와 무관하게 검사한다. 원본 이웃과 앞서 통과한 대체 MBR을 모두 비교해 일부만 교체하는 경우도 고려한다. 이웃,랜드마크와의 유효 면적 교차는 원본의 기존 교차 여부와 관계없이 제외하고, 도로 포장은 ARCH-COV부터 원본 외곽선 밖으로 새로 덮는 면적이 ${ROAD_INTRUSION_TOLERANCE_M2}㎡를 넘을 때만 제외한다. 경계만 접하는 경우는 허용한다. GLB 돌출물과 지형 높이는 런타임 정합 검증 범위다.

${atlasSection ? atlasSection + '\n\n' : ''}${engineSection ? engineSection + '\n\n' : ''}## ARCH-6 잔여 건물 아키타입 제안 (ID 21~30)

ARCH-4 통과 ${instanceCount}동을 제외한 ${proposalCoverage.residual}동 중 유효 풋프린트 ${proposalCoverage.clustered}동을 기존 표준화 특성으로 용도별 재군집화했다. 용도마다 하나를 배분한 뒤 총 10개까지 모집단 가중 제곱거리 감소폭에 따라 추가하고, 예상 추가 동수로 순위를 정했다.

추가 대체 후보는 ${additional}동으로 전체 대비 +${proposalCoverage.additionalPercentagePoints.toFixed(2)}%p, 잔여 대비 ${proposalCoverage.residualPercent.toFixed(2)}%다. 기존 통과분과 합한 예상 커버리지는 ${proposalCoverage.projectedCount}동(${proposalCoverage.projectedPercent.toFixed(2)}%)이다.

- 원본 MBR 중심,yaw*h를 사용하고 w와 d 각각 90~100%를 2.5% 간격으로 시험했다. 원본 폴리곤과 IoU ≥ 0.80이고, 기존 통과 박스와 앞서 뽑힌 제안 박스를 포함한 ARCH-4 안전 검사를 통과한 최대 면적 후보만 센다.
- 추가 후보 집계에는 ARCH-3의 21m 이상,유리 플래그,흥례문 제외를 적용했고, 유리 해시가 적용되는 높이 20~21m 미만 구간의 용도 3,7은 일괄 제외했다. 예상 합계의 기준선은 기존 ARCH-4 통과 건수다. GLB 제작 후 실제 지형과 시각 정합을 검증한다.
- 모든 제안의 \`body\`는 바닥 중심 원점, +Y 위, X 긴 변, 앞면 +Z인 1×1×1 정규화 박스다. 몸체 스케일은 (w,h,d)다. \`roof\`의 지붕 높이는 미터 단위 설계값이며 y=h에 두고 (w,1,d)로 스케일한다. 몸체와 지붕은 평면 경계 안에 두며, 합계 300 삼각형 이하와 단일 \`arch_vc\` 머티리얼, ARCH-2b 공용 아틀라스를 적용한다.
- 치수 표는 추가 후보가 있는 경우 적합 박스의 중앙값을 표시한다. 후보가 없으면 잔여 군집의 원본 중앙값을 표시한다. JSON에는 원본 분포와 적합 박스 분포(p10/p50/p90)를 따로 담았다.

| ID | 아키타입 | 잔여 군집 동수 | 중앙 w×d×h (m) | 몸체 | 지붕형,높이 | 층고 / 창 비율 / 1층 | 외벽 sRGB 팔레트 | 추가 후보 (전체 비율) |
| ---: | --- | ---: | --- | --- | --- | --- | --- | ---: |
${proposalRows.join('\n')}

### 자치구별 커버리지

| 자치구 | 전체 | ARCH-4 통과 | 잔여 | 예상 추가 (구 내 증가폭) | 예상 합계 비율 |
| --- | ---: | ---: | ---: | ---: | ---: |
${districtRows.join('\n')}

## ARCH-7 잔여 유형 GLB와 인스턴스

\`blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_arch_models.py -- --arch7\`로 21~30번 모델을 만든 후 \`node scripts/cluster-buildings.mjs\`를 실행한다. 공용 아틀라스 UV를 쓰는 몸체와 지붕은 안전성 감사에 사용한 박스 경계 안에 들어간다. 모델 파일이 있는 유형을 \`ready\`로 표시하고 검사를 통과한 변환을 인스턴스 파일에 저장한다. 원본 군집 지도는 ARCH-1 분류를 보존한다.

신규 저장 ${activated}동(+${activation.additionalPercentagePoints.toFixed(2)}%p), 이 중 w 또는 d 축소 ${shrunk}동. 실제 렌더링은 \`?arch=1\`의 Near/Mid 범위와 워커 제외 조건을 따른다.

## ARCH-8 고층 아파트,오피스

21m 이상 공동주택(k=1),상업/미분류(k=3) ${tallChecked}동을 확인했다. 공동주택은 MBR 장단비 1.8을 기준으로 판상형,탑상형을 나눴다. 용도와 형상별로 기존 표준화 특성을 사용해 판상형 3개, 탑상형 3개, 오피스 2개까지 군집화했다. 오피스는 원본 용도 분류로 추정했다.

실측 외벽색 지정 동, 유리 커튼월, 전용 플랫폼, 옥상 크라운 대상 60m 이상 공동주택 등 ${tallProtected}동을 군집 대상에서 제외했다. 나머지는 히어로 제외영역,도로,이웃 건물 충돌과 풋프린트 IoU ≥ 0.80을 감사했다. 통과 ${tallAccepted}동 중 모델이 있는 ${tallActivated}동을 저장했다(+${tallCoverage.additionalPercentagePoints.toFixed(2)}%p).

버전 2는 버전 1에서 워커가 일괄 거부하던 고층 ${legacyTall}개 레코드를 걷어내고 새로 검증한 31~38번만 고층 후보로 저장한다. 본체는 정규화 1×1×1, 지붕과 옥탑은 분리된 지붕 노드에 담아 높이를 미터 단위로 유지한다.

생성 순서는 \`node scripts/cluster-buildings.mjs\`, \`blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_arch_models.py -- --arch8\`, \`node scripts/cluster-buildings.mjs\`이다.

| ID | 유형 | 군집 동수 | 중앙 w×d×h (m) | 안전 통과 | 저장 |
| ---: | --- | ---: | --- | ---: | ---: |
${tallArchetypes.map(a => `| ${a.id} | ${a.name} | ${a.count} | ${a.stats.w.p50} × ${a.stats.d.p50} × ${a.stats.h.p50} | ${a.safetyAccepted} | ${a.activatedAdditional} |`).join('\n')}

## ARCH-9 잔여 건물과 복합 풋프린트

이전 인스턴스 아카이브에 없는 ${residual}동을 먼저 해당하는 항목에 하나씩 집계했다. 경사지는 DEM 보간으로 구한 풋프린트 꼭짓점 고저차가 2m 초과인 사례다. ㄱ,ㄷ자는 정규화 평면 템플릿을 90°씩 회전해 원본과 IoU ≥ 0.85로 일치한 사례다. 닫힌 ㅁ자 중정은 단일 링 청크에서 별도 확인할 수 없어, 확인 가능한 다른 오목 외곽과 함께 후속 분석 대상으로 둔다.

| 분류 순서와 기준 | 동수 |
| --- | ---: |
| 채움 또는 무효 | ${compoundReasons.fillOrInvalid} |
| 고층 또는 전용 렌더링(유리,실측 외벽,플랫폼,한옥 후보) | ${compoundReasons.protectedOrTall} |
| 극소형(20m² 미만 또는 단변 3m 미만) | ${compoundReasons.tiny} |
| 경사지 | ${compoundReasons.steep} |
| ㄱ자 일치 | ${compoundReasons.lShape} |
| ㄷ자 일치 | ${compoundReasons.uShape} |
| 기타 오목 외곽 | ${compoundReasons.otherConcave} |
| ㄱ,ㄷ자 일치 중 저층 주거 외 용도(원본 메시 유지, ARCH-QA2) | ${compoundReasons.nonResidential} |
| 이전 안전 검사 탈락(위 분류 제외) | ${compoundReasons.safety} |
| 기타(볼록 외곽 포함) | ${compoundReasons.other} |

정규화 모델 전체를 감싸는 Float32 MBR에 ARCH-4 검사를 적용했을 때 도로 ${compoundSafety.road}동,랜드마크 ${compoundSafety.landmark}동,이웃 ${compoundSafety.building}동이 탈락했다. 이 검사를 통과한 ${compoundAccepted - recovered}동은 보존했다.

| ID | 정규화 모델 | 형상 일치 | 안전 통과 | 저장 |
| ---: | --- | ---: | ---: | ---: |
${compoundArchetypes.map(a => `| ${a.id} | ${a.name} | ${a.count} | ${a.safetyAccepted} | ${a.activatedAdditional} |`).join('\n')}

생성 순서는 \`node scripts/cluster-buildings.mjs\`, \`blender -b --factory-startup --python-exit-code 1 -P scripts/blender/gen_arch_models.py -- --arch9\`, \`node scripts/cluster-buildings.mjs\`이다.

## ARCH-10 복합형 안전 검사 정밀화

MBR 탈락 ${compoundRetries.length}동을 실제 GLB 평면을 구성하는 2~3개 사각형으로 재검사했다. 모든 사각형이 기존 도로 폭,랜드마크 여유,원본 이웃,앞서 승인한 인스턴스와 겹치지 않을 때만 저장한다. 각 사각형에 같은 Float32 변환을 적용하고 전체가 통과한 뒤 한꺼번에 색인한다.

추가 통과 ${recovered}동(+${compoundCoverage.additionalPercentagePointsFromRecovery.toFixed(2)}%p). 최초 탈락 원인별 회복은 도로 ${recoveredByReason.road}동,랜드마크 ${recoveredByReason.landmark}동,이웃 ${recoveredByReason.building}동이다. 복합형 합계 ${compoundActivated}동, 전체 아카이브 ${activation.combined}동(${activation.combinedPercent.toFixed(2)}%).

## ARCH-COV 커버리지 확대 (60.54% → ${activation.combinedPercent.toFixed(2)}%)

\`node scripts/arch-coverage-report.mjs\`로 인스턴스가 없는 건물을 용도,높이(<6,6~12,12~21,21m+),평면(직사각,오목,기타),도로 접촉으로 묶었다. ARCH-COV 착수 시 미커버 259675동 중 174315동(67%)은 원본 외곽 MBR이 도로 포장 폭(추정 폭의 사각 회랑)과 겹쳤고, 상위 군은 저층 주거 6~12m 직사각,도로 접촉 48603동, 같은 높이 오목,도로 접촉 41869동, 오목,도로 비접촉 22451동이었다. 직사각 군은 이미 ID 1~20 모델이 맞는 형상이라 모델이 없어서가 아니라 안전 검사에서 빠진 것이다.

- 도로 규칙: 원본 건물이 이미 서 있는 포장 위는 인스턴스가 덮어도 새 침범이 아니다. 인스턴스 사각형이 덮는 포장 면적에서 원본 외곽선 안쪽 부분을 뺀 값이 ${ROAD_INTRUSION_TOLERANCE_M2}㎡ 이하이면 통과한다(\`scripts/lib/arch-instance-safety.mjs\`). 이웃 건물,랜드마크 규칙은 그대로다.
- ID 고정: 군집 수 선택이 청크 변경에 20↔21개로 흔들려 전체 재생성 때 ID 1~20(손으로 만든 GLB,변형,팔레트)이 재배열됐다. 기존 카탈로그의 표준화와 각 ID 중심(\`center\`, 첫 고정은 직전 arch-map,arch-inst 배정의 평균, 인스턴스가 없던 34는 통계 중앙값)을 고정해 ID 1~38의 의미를 유지한다(\`centers: ${catalog.centers}\`). \`--refit\`은 처음부터 다시 군집화한다.
- ARCH-QA4 상업, 업무, 상가, 간판 보호로 ${catalog.storefrontProtection.removed}동(${catalog.storefrontProtection.percentagePoints.toFixed(2)}%p)을 원본 메시로 돌렸다. 앞 절의 적합성 수치는 보호 적용 전 후보를 포함한다.
- 결과: 1차 대체 통과 ${instanceCount}동, 잔여 유형 ${activated}동, 고층 ${tallActivated}동, 복합형 ${compoundActivated}동 → 합계 ${activation.combined}동(${activation.combinedPercent.toFixed(2)}%). 새 모델 없이 목표(66%)를 넘었다. 남은 상위 군은 저층 주거 6~12m 오목(도로 접촉,비접촉, ㄱ,ㄷ자 외 평면 또는 경사,보호)이다.
`;
if (!check) {
  fs.mkdirSync(mapDir, { recursive: true });
  fs.mkdirSync(instanceDir, { recursive: true });
}
const plannedFiles = new Set();
for (const [source, { tx, tz, rows }] of instancesByChunk) {
  const file = `${tx}_${tz}.bin`;
  plannedFiles.add(file);
  rows.sort((a, b) => a.index - b.index);
  write(path.join(instanceDir, file), encodeInstances({ tx, tz, ...chunks[source] }, rows, assignments));
}
for (const file of fs.readdirSync(instanceDir)) {
  if (/^-?\d+_-?\d+\.bin$/.test(file)) assert.ok(plannedFiles.has(file), `Stale instance file: ${file}`);
}
if (previousCatalog?.variantSelect) catalog.variantSelect = previousCatalog.variantSelect; // [ARCH-2c] 변형 선택 규칙 설명 보존
write(catalogPath, JSON.stringify(catalog, null, 2) + '\n');
write(path.join(mapDir, 'assignments.bin'), assignments);
write(path.join(mapDir, 'index.json'), JSON.stringify({ version: 1, chunkVersion: CHUNK_VERSION, total, unassigned: 0, sha256: sha256(assignments), chunks }) + '\n');
write(reportPath, doc);
console.log(`${check ? 'Reproduced' : 'Wrote'} the catalog, chunk maps, report, and ${instanceData.files} instance files (${instanceData.bytes} bytes)`);

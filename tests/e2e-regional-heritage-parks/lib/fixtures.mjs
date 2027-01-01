// Synthetic fixture builder for opaque-box --self-test verification.
// Uses @gltf-transform/core directly (zero dependency on scripts/lib/heritage-park-kit.mjs).

import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  cpSync,
  rmSync,
  readFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  TARGET_LANDMARKS,
  BASELINE_26_RECENT,
  BASELINE_9_LEGACY_WITH_MANIFEST,
  BASELINE_5_PALACE_KR,
  BASELINE_UNPLACED,
  BASELINE_UPSTREAM_PRESERVED,
} from './catalog.mjs';

const io = new NodeIO();

function toPascalPrefix(id) {
  return id
    .split('-')
    .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join('');
}

function createBucket() {
  return { pos: [], norm: [], col: [], idx: [] };
}

function addAxisBox(bucket, x0, y0, z0, x1, y1, z1, rgb, normalScale = 1) {
  const [r, g, b] = rgb.map(v => Math.max(0, Math.min(1, v)));
  const faces = [
    // +Y top
    { n: [0, 1, 0], v: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]] },
    // -Y bottom
    { n: [0, -1, 0], v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
    // +X right
    { n: [1, 0, 0], v: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]] },
    // -X left
    { n: [-1, 0, 0], v: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] },
    // +Z front
    { n: [0, 0, 1], v: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
    // -Z back
    { n: [0, 0, -1], v: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
  ];

  for (const f of faces) {
    const base = bucket.pos.length / 3;
    const nx = f.n[0] * normalScale;
    const ny = f.n[1] * normalScale;
    const nz = f.n[2] * normalScale;
    for (const [vx, vy, vz] of f.v) {
      bucket.pos.push(vx, vy, vz);
      bucket.norm.push(nx, ny, nz);
      bucket.col.push(r, g, b);
    }
    bucket.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function attachBucket(doc, scene, buffer, name, bucket, material) {
  if (bucket.idx.length === 0) return;
  const posArr = new Float32Array(bucket.pos);
  const normArr = new Float32Array(bucket.norm);
  const colArr = new Float32Array(bucket.col);
  const vertCount = posArr.length / 3;
  const idxArr = vertCount > 65535 ? new Uint32Array(bucket.idx) : new Uint16Array(bucket.idx);

  const posAcc = doc.createAccessor(`${name}_pos`).setType('VEC3').setArray(posArr).setBuffer(buffer);
  const normAcc = doc.createAccessor(`${name}_norm`).setType('VEC3').setArray(normArr).setBuffer(buffer);
  const colAcc = doc.createAccessor(`${name}_col`).setType('VEC3').setArray(colArr).setBuffer(buffer);
  const idxAcc = doc.createAccessor(`${name}_idx`).setType('SCALAR').setArray(idxArr).setBuffer(buffer);

  const prim = doc.createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('COLOR_0', colAcc)
    .setIndices(idxAcc)
    .setMaterial(material);

  const mesh = doc.createMesh(name).addPrimitive(prim);
  const node = doc.createNode(name).setMesh(mesh);
  scene.addChild(node);
}

/**
 * Synthesizes a genuine glTF 2.0 binary GLB passing gltf-validator 0 errors / 0 warnings.
 */
export async function buildSyntheticGlb(opts = {}) {
  const {
    prefix = 'SyntheticHeritage',
    panelPrefix = null,
    minY = -3.2,
    maxY = 10.0,
    spanX = 28.0,
    spanZ = 24.0,
    triBlocks = 104,
    hasWater = false,
    waterRoughness = 0.18,
    includeGlow = true,
    corruptNormal = false,
    extraDrawCalls = 0,
    matteEmissive = false,
    emissiveRoof = false,
  } = opts;

  const doc = new Document();
  const buffer = doc.createBuffer('buf');
  const scene = doc.createScene('Scene');
  doc.getRoot().setDefaultScene(scene);

  const matteBucket = createBucket();
  const hx = spanX / 2;
  const hz = spanZ / 2;

  // Grounding plinth skirt
  addAxisBox(matteBucket, -hx, minY, -hz, hx, 0.05, hz, [0.42, 0.40, 0.36], corruptNormal ? 5.0 : 1.0);
  // Central heritage structure up to maxY
  const hallHx = Math.min(5.0, hx * 0.35);
  const hallHz = Math.min(4.0, hz * 0.35);
  addAxisBox(matteBucket, -hallHx, 0.05, -hallHz, hallHx, maxY, hallHz, [0.58, 0.38, 0.24]);

  // Decorative park stones / tree elements to reach realistic triangle budget (>= 1200 tris)
  const cols = Math.max(1, Math.ceil(Math.sqrt(triBlocks)));
  for (let i = 0; i < triBlocks; i++) {
    const gx = (i % cols) - cols / 2;
    const gz = Math.floor(i / cols) - cols / 2;
    const cx = Math.max(-hx + 1.0, Math.min(hx - 1.0, gx * 1.4));
    const cz = Math.max(-hz + 1.0, Math.min(hz - 1.0, gz * 1.2));
    addAxisBox(matteBucket, cx - 0.3, 0.05, cz - 0.3, cx + 0.3, 0.65, cz + 0.3, [0.28, 0.48, 0.26]);
  }

  const mattePrefix = panelPrefix || prefix;
  const matteMat = doc.createMaterial(`${mattePrefix}_matteMat`)
    .setRoughnessFactor(0.76)
    .setMetallicFactor(0.05)
    .setDoubleSided(true);
  if (matteEmissive) {
    matteMat.setEmissiveFactor([0.5, 0.5, 0.5]);
  }
  attachBucket(doc, scene, buffer, `${mattePrefix}_panel`, matteBucket, matteMat);

  if (hasWater) {
    const waterBucket = createBucket();
    addAxisBox(waterBucket, hallHx + 1.2, 0.02, -4.5, Math.min(hx - 1.0, hallHx + 6.0), 0.14, 4.5, [0.16, 0.38, 0.44]);
    const waterMat = doc.createMaterial(`${prefix}_waterMat`)
      .setRoughnessFactor(waterRoughness)
      .setMetallicFactor(0.06)
      .setDoubleSided(true);
    attachBucket(doc, scene, buffer, `${prefix}_water`, waterBucket, waterMat);
  }

  if (includeGlow) {
    const glowBucket = createBucket();
    addAxisBox(glowBucket, -hallHx - 1.6, 0.4, -hallHz - 1.6, -hallHx - 1.0, 2.2, -hallHz - 1.0, [0.95, 0.80, 0.45]);
    addAxisBox(glowBucket, hallHx + 1.0, 0.4, -hallHz - 1.6, hallHx + 1.6, 2.2, -hallHz - 1.0, [0.95, 0.80, 0.45]);
    addAxisBox(glowBucket, -hallHx - 1.6, 0.4, hallHz + 1.0, -hallHx - 1.0, 2.2, hallHz + 1.6, [0.95, 0.80, 0.45]);
    addAxisBox(glowBucket, hallHx + 1.0, 0.4, hallHz + 1.0, hallHx + 1.6, 2.2, hallHz + 1.6, [0.95, 0.80, 0.45]);
    const glowMat = doc.createMaterial(`${prefix}_glowMat`)
      .setRoughnessFactor(0.30)
      .setMetallicFactor(0.05)
      .setEmissiveFactor([0.82, 0.64, 0.30])
      .setDoubleSided(true);
    attachBucket(doc, scene, buffer, `${prefix}_glow`, glowBucket, glowMat);
  }

  if (emissiveRoof) {
    const roofBucket = createBucket();
    addAxisBox(roofBucket, -hallHx - 0.3, maxY - 0.5, -hallHz - 0.3, hallHx + 0.3, maxY, hallHz + 0.3, [0.30, 0.32, 0.36]);
    const roofMat = doc.createMaterial(`${prefix}_roofMat`)
      .setRoughnessFactor(0.72)
      .setMetallicFactor(0.05)
      .setEmissiveFactor([0.2, 0.2, 0.2])
      .setDoubleSided(true);
    attachBucket(doc, scene, buffer, `${prefix}_roof`, roofBucket, roofMat);
  }

  for (let e = 0; e < extraDrawCalls; e++) {
    const extraBucket = createBucket();
    addAxisBox(extraBucket, -1 + e * 0.2, 0.1, -1, -0.8 + e * 0.2, 0.5, -0.8, [0.5, 0.5, 0.5]);
    attachBucket(doc, scene, buffer, `${prefix}_extra_${e}`, extraBucket, matteMat);
  }

  return await io.writeBinary(doc);
}

/**
 * Builds a complete, valid synthetic repository fixture under os.tmpdir()
 * passing all 4 E2E tiers cleanly.
 */
export async function createValidFixtureRepo() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'e2e-heritage-fixture-'));

  const dirs = [
    'public/data',
    'public/i18n',
    'public/models/heroes',
    'contributions/assets',
    'scripts/regional-landmarks/batches',
    'tests',
    'src',
    'dist/assets',
  ];
  for (const d of dirs) mkdirSync(path.join(root, d), { recursive: true });

  // Tiny valid GLB reused for the 41 baseline assets
  const baselineGlbBytes = await buildSyntheticGlb({
    prefix: 'BaselineHeritage',
    minY: 0,
    maxY: 10.0,
    spanX: 16.0,
    spanZ: 14.0,
    triBlocks: 2,
    hasWater: false,
    includeGlow: true,
  });

  const heroLandmarks = [];
  const landmarkDemY = {};
  const meta = [];
  const circles = [];
  const enJson = {
    '화성': 'Mars',
  };

  // Populate 41 placed baseline landmarks (26 recent + 14 legacy + 1 upstream preserved)
  const placedBaselines = [
    ...BASELINE_26_RECENT,
    ...BASELINE_9_LEGACY_WITH_MANIFEST,
    ...BASELINE_5_PALACE_KR,
    ...BASELINE_UPSTREAM_PRESERVED,
  ];
  const baselineNeedsManifest = new Set([
    ...BASELINE_26_RECENT,
    ...BASELINE_9_LEGACY_WITH_MANIFEST,
    ...BASELINE_UPSTREAM_PRESERVED,
  ]);

  for (let i = 0; i < placedBaselines.length; i++) {
    const id = placedBaselines[i];
    const isOjukheon = id === 'gangneung-ojukheon';
    const isGyeongpodae = id === 'gangneung-gyeongpodae';
    const lat = isOjukheon ? 37.77914 : (isGyeongpodae ? 37.795077 : 37.52 + (i % 6) * 0.02);
    const lon = isOjukheon ? 128.87942 : (isGyeongpodae ? 128.896679 : 127.01 + Math.floor(i / 6) * 0.02);
    const koName = isOjukheon ? '강릉 오죽헌' : (isGyeongpodae ? '강릉 경포대' : `기준 문화재 ${i + 1}`);
    const koGu = (isOjukheon || isGyeongpodae) ? '강원 강릉시' : '서울 종로구';
    enJson[koName] = isOjukheon ? 'Gangneung Ojukheon' : (isGyeongpodae ? 'Gangneung Gyeongpodae Pavilion' : `Baseline Heritage ${i + 1}`);
    enJson[koGu] = (isOjukheon || isGyeongpodae) ? 'Gangneung, Gangwon' : 'Jongno-gu, Seoul';

    heroLandmarks.push({
      id,
      name: koName,
      gu: koGu,
      lat,
      lon,
      h: isGyeongpodae ? 9.6 : 10.0,
      exclusionRadius: isGyeongpodae ? 13 : 14,
      kr: 1,
      est: 1,
    });
    landmarkDemY[id] = isGyeongpodae ? 13.94 : 35.0;
    meta.push({
      id,
      r: isGyeongpodae ? 13 : 14,
      far: false,
      near: isGyeongpodae ? 850 : 1600,
      pre: 300,
      ev: 600,
      approxFacade: true,
      approxDims: true,
      emissiveNight: 1.2,
      glb: `models/heroes/${id}.glb`,
      ry: isGyeongpodae ? 1.6935 : 0,
      coll: [[-6, 6, -5, 5, isGyeongpodae ? 9.6 : 10.0]],
      yOff: isGyeongpodae ? -3 : -0.5,
    });
    circles.push([lat, lon, 18, `지방 랜드마크 ${koName}`]);
    writeFileSync(path.join(root, 'public/models/heroes', `${id}.glb`), baselineGlbBytes);

    if (baselineNeedsManifest.has(id)) {
      writeFileSync(
        path.join(root, 'contributions/assets', `${id}.json`),
        JSON.stringify({
          id,
          kind: 'landmark',
          name: `Baseline ${id}`,
          files: [`models/heroes/${id}.glb`],
          license: 'CC-BY-SA-4.0',
          attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
          author: 'yj-yu',
          ownWork: true,
          noBrands: true,
          aiAssisted: true,
          origin: [lon, lat],
          notes: 'Synthetic baseline landmark fixture.',
        }, null, 2) + '\n'
      );
    }
  }

  // Unplaced baseline: suwon-hwahongmun
  for (const id of BASELINE_UNPLACED) {
    writeFileSync(path.join(root, 'public/models/heroes', `${id}.glb`), baselineGlbBytes);
    writeFileSync(
      path.join(root, 'contributions/assets', `${id}.json`),
      JSON.stringify({
        id,
        kind: 'landmark',
        name: 'Suwon Hwahongmun',
        files: [`models/heroes/${id}.glb`],
        license: 'CC-BY-SA-4.0',
        attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
        author: 'yj-yu',
        ownWork: true,
        noBrands: true,
        aiAssisted: true,
        origin: [127.0185, 37.2877],
        notes: 'The asset is unplaced.',
      }, null, 2) + '\n'
    );
  }

  // Populate all 17 target heritage park landmarks grouped by batch
  const batchesMap = new Map();
  for (const t of TARGET_LANDMARKS) {
    const spanX = 28.0;
    const spanZ = 24.0;
    const halfDiag = Math.hypot(spanX, spanZ) / 2;
    const metaR = Math.max(Math.ceil(halfDiag), 20);
    const treeClearR = Math.max(metaR, 28);
    const glbBytes = await buildSyntheticGlb({
      prefix: toPascalPrefix(t.id),
      minY: -3.2,
      maxY: t.defaultH,
      spanX,
      spanZ,
      triBlocks: 104,
      hasWater: t.hasWater,
      includeGlow: true,
    });
    writeFileSync(path.join(root, 'public/models/heroes', `${t.id}.glb`), glbBytes);

    const hero = {
      id: t.id,
      name: t.defaultName,
      gu: t.defaultGu,
      lat: t.lat,
      lon: t.lon,
      h: t.defaultH,
      exclusionRadius: 24,
      kr: 1,
      est: 1,
    };
    const demY = 48.5;
    const metaEntry = {
      id: t.id,
      r: metaR,
      far: false,
      near: 1600,
      pre: 300,
      ev: 600,
      approxFacade: true,
      approxDims: true,
      emissiveNight: 1.25,
      glb: `models/heroes/${t.id}.glb`,
      ry: 0,
      coll: [
        [-5.0, 5.0, -4.0, 4.0, t.defaultH],
        [7.5, 11.5, -3.5, 3.5, 4.0],
      ],
      yOff: -0.25,
    };
    const treeClearEntry = [t.lat, t.lon, treeClearR, `지방 랜드마크 ${t.defaultName}`];

    heroLandmarks.push(hero);
    landmarkDemY[t.id] = demY;
    meta.push(metaEntry);
    circles.push(treeClearEntry);
    enJson[t.defaultName] = t.defaultEnName;
    enJson[t.defaultGu] = t.defaultEnGu;

    writeFileSync(
      path.join(root, 'contributions/assets', `${t.id}.json`),
      JSON.stringify({
        id: t.id,
        kind: 'landmark',
        name: `${t.defaultEnName} (${t.defaultName})`,
        files: [`models/heroes/${t.id}.glb`],
        license: 'CC-BY-SA-4.0',
        attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
        author: 'yj-yu',
        ownWork: true,
        noBrands: true,
        aiAssisted: true,
        origin: [t.lon, t.lat],
        notes: 'Original procedural GLB heritage park fixture (est, approxFacade, approxDims).',
      }, null, 2) + '\n'
    );

    const batchKey = t.batch.toLowerCase();
    if (!batchesMap.has(batchKey)) {
      batchesMap.set(batchKey, {
        batch: `regional-${batchKey}-heritage`,
        testFile: `tests/regional-${batchKey}-heritage.mjs`,
        landmarks: [],
      });
    }
    batchesMap.get(batchKey).landmarks.push({
      hero,
      demY,
      meta: metaEntry,
      treeClear: treeClearEntry,
      i18n: {
        [t.defaultName]: t.defaultEnName,
        [t.defaultGu]: t.defaultEnGu,
      },
    });
  }

  // Write batch manifests and stub batch test files (for S9 disk existence check)
  const batchTestFiles = [];
  for (const [, batchDoc] of batchesMap) {
    writeFileSync(
      path.join(root, 'scripts/regional-landmarks/batches', `${batchDoc.batch}.json`),
      JSON.stringify(batchDoc, null, 2) + '\n'
    );
    writeFileSync(path.join(root, batchDoc.testFile), '// fixture batch test\n');
    batchTestFiles.push(batchDoc.testFile);
  }
  writeFileSync(path.join(root, 'tests/heritage-park-kit.mjs'), '// fixture kit test\n');

  // Write public/data registries
  const worldStatic = {
    heroLandmarks,
    landmarkDemY,
    koreaJumpSpots: [
      ['강릉 경포', 37.7954, 128.9086],
      ['수원 화성', 37.2825, 127.0137],
      ['제주 성산', 33.4581, 126.9425],
    ],
  };
  writeFileSync(path.join(root, 'public/data/world-static.json'), JSON.stringify(worldStatic, null, 2) + '\n');

  // Strictly 1-line JSON for landmarks-meta.json
  const landmarksMeta = { version: 1, meta };
  writeFileSync(path.join(root, 'public/data/landmarks-meta.json'), JSON.stringify(landmarksMeta));

  writeFileSync(
    path.join(root, 'public/data/landmark-tree-clear.json'),
    JSON.stringify({ _note: 'Synthetic fixture tree clear', circles }, null, 2) + '\n'
  );
  writeFileSync(path.join(root, 'public/i18n/en.json'), JSON.stringify(enJson, null, 2) + '\n');

  // Write package.json with full test:oss wiring
  const testOssCmd = [
    'node tests/community-oss.mjs',
    'node tests/data-contracts.mjs',
    'node tests/i18n-coverage.mjs',
    'node scripts/validate-assets.mjs',
    'node tests/gangneung-gyeongpodae.mjs',
    'node tests/station-heritage-sites.mjs',
    'node tests/project-atlas.mjs',
    'node tests/heritage-park-kit.mjs',
    ...batchTestFiles.map(f => `node ${f}`),
  ].join(' && ');
  writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ name: 'fixture-koreaworld-rpg', type: 'module', scripts: { 'test:oss': testOssCmd } }, null, 2) + '\n'
  );

  // Clean mock git diff and small valid dist/ for S7 & S8
  writeFileSync(path.join(root, '.mock-git-diff.json'), JSON.stringify({ diffFiles: [], stagedFiles: [] }));
  writeFileSync(path.join(root, 'dist/index.html'), '<!doctype html><title>Fixture</title>\n');
  writeFileSync(path.join(root, 'dist/assets/index-fixture01.js'), 'export const ok = true;\n');

  return root;
}

export function cloneFixtureDir(srcRoot, label) {
  const dst = mkdtempSync(path.join(os.tmpdir(), `e2e-heritage-mut-${label}-`));
  cpSync(srcRoot, dst, { recursive: true });
  return dst;
}

export function cleanupTempDir(dir) {
  if (dir && dir.startsWith(os.tmpdir())) {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function writeJson(filePath, obj, oneLine = false) {
  writeFileSync(filePath, oneLine ? JSON.stringify(obj) : JSON.stringify(obj, null, 2) + '\n');
}

// Unit tests for scripts/lib/heritage-park-kit.mjs and scripts/regional-landmarks/register-batches.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { validateBytes } from 'gltf-validator';
import { inspectGlb, checkGlbStats, checkManifestDoc } from '../public/contribute/asset-checks.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';
import {
  BUCKET,
  mulberry32,
  createRng,
  hexToLinear,
  clampRgb,
  triNormal,
  normalizeVec3,
  createHeritageBuilder,
  exportHeritageGlb,
  addQuad,
  addTri,
  addBox,
  addPillar,
  addPilaster,
  addTaperedBox,
  addStrut,
  addPolyFrustum,
  addEntasisPillar,
  addCurvedLogPillar,
  addBlob,
  addPaljakRoof,
  addMatbaeRoof,
  addSkirtRoof,
  addOctagonalRoof,
  addPagodaTier,
  addOctagonPagodaRoof,
  addStonePodium,
  addDancheongBand,
  addHongsalmun,
  addTumulusMound,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addCherryTree,
  addGinkgoTree,
  addWillowTree,
  addBambooGrove,
  addStoneWall,
  addStoneLantern,
  addLotusPond,
  addArchedBridge,
  addFlagstoneWalkway,
  addJeongjaPavilion,
  addMemorialStele,
  addParkBench,
  addParkGate,
  latLonToXZ,
  xzToLatLon,
  sampleDemPoints,
} from '../scripts/lib/heritage-park-kit.mjs';
import { validateBatches, registerBatches } from '../scripts/regional-landmarks/register-batches.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const REGISTER_SCRIPT = path.join(REPO_ROOT, 'scripts/regional-landmarks/register-batches.mjs');
const VALIDATE_ASSETS_SCRIPT = path.join(REPO_ROOT, 'scripts/validate-assets.mjs');

function buildFullShowcase(seed = 42) {
  const b = createHeritageBuilder({ seed });

  // Terrain plinth skirt down to -3.2 m for slope grounding.
  addTerrainPlinthSkirt(b, {
    x0: -26, x1: 26, z0: -26, z1: 26, topY: 0, skirtDepth: 3.2, courses: 2,
  });

  // Core architecture primitives showcase.
  const yPodTop = addStonePodium(b, {
    cx: 0, cz: -4, halfX: 5.5, halfZ: 4.0, y0: 0, height: 1.1,
    stairs: [{ side: 'S', offset: 0, width: 2.2, steps: 5, run: 1.4 }],
    addGlow: true,
  });
  addBox(b, -4.4, 4.4, yPodTop, yPodTop + 2.8, -7.0, -1.0, '#dfd8ca', 0);
  addPillar(b, -4.5, -4.1, yPodTop, yPodTop + 2.8, -1.2, -0.8, '#943025', 0);
  addPilaster(b, 4.3, -1.0, 1, 1, yPodTop, yPodTop + 2.8, 0.2, '#943025', 0);
  addEntasisPillar(b, -2.0, -0.8, yPodTop, yPodTop + 2.8, 0.22, 0.26, 0.19, '#943025', 8);
  addCurvedLogPillar(b, 2.0, -0.8, yPodTop, yPodTop + 2.8, 0.20, 0.16, 0.18, -0.10, '#7a4b32', 6);
  const yDanTop = addDancheongBand(b, {
    cx: 0, cz: -4, halfX: 4.5, halfZ: 3.1, y0: yPodTop + 2.6, height: 0.85,
    plaque: { side: 'S', width: 1.6, height: 0.68, lit: true },
  });
  addSkirtRoof(b, {
    cx: 0, cz: -4, eaveX: 6.4, eaveZ: 4.8, topX: 4.5, topZ: 3.2,
    eaveH: yDanTop - 0.15, topH: yDanTop + 1.0,
  });
  addPaljakRoof(b, {
    cx: 0, cz: -4, eaveX: 6.2, eaveZ: 4.6, ridgeX: 3.8,
    eaveH: yDanTop + 0.9, ridgeH: yDanTop + 2.9, topH: yDanTop + 3.4,
    rot90: false,
  });
  addPaljakRoof(b, {
    cx: 0, cz: -4, eaveX: 3.6, eaveZ: 3.0, ridgeX: 2.2,
    eaveH: yDanTop + 0.9, ridgeH: yDanTop + 2.5, topH: yDanTop + 2.9,
    rot90: true, addGlow: false,
  });

  // Matbae roof side annex (both X and Z axes) + low-level geometry primitives.
  addTaperedBox(b, -11.5, -8.5, -6.5, -3.5, -11.2, -8.8, -6.2, -3.8, 0, 0.6, '#9e988d', true, 0);
  addBox(b, -11.0, -9.0, 0.6, 2.8, -6.0, -4.0, '#dfd8ca', 0);
  addMatbaeRoof(b, {
    cx: -10, cz: -5, ridgeHalf: 1.8, slopeHalf: 1.6,
    eaveH: 2.75, ridgeH: 4.0, topH: 4.35, axis: 'x',
  });
  addMatbaeRoof(b, {
    cx: -10, cz: -2.2, ridgeHalf: 1.4, slopeHalf: 1.2,
    eaveH: 2.75, ridgeH: 3.7, topH: 4.0, axis: 'z', capNeg: false, addGlow: false,
  });
  addQuad(b, [-12, 0.05, 0], [-10, 0.05, 0], [-10, 0.05, -2], [-12, 0.05, -2], '#b5afa4', 0);
  addTri(b, [-12, 0.05, 0], [-11, 0.05, 1.2], [-10, 0.05, 0], '#a8a296', 0);
  addStrut(b, [-12, 0, 0], [-12, 2.2, 0], 0.08, '#5a3a26', 0);

  // Square & octagonal stone pagodas.
  let yPag = 0.4;
  addBox(b, 8.6, 11.4, 0, yPag, -6.4, -3.6, '#9c968b', 0);
  yPag = addPagodaTier(b, { cx: 10, cz: -5, y0: yPag, bodyW: 1.8, bodyH: 1.2, eaveW: 2.7, roofH: 0.45, topW: 1.3, addGlow: true });
  yPag = addPagodaTier(b, { cx: 10, cz: -5, y0: yPag, bodyW: 1.3, bodyH: 0.9, eaveW: 2.1, roofH: 0.38, topW: 0.95 });
  addPolyFrustum(b, { cx: 10, cz: -5, y0: yPag, y1: yPag + 0.8, r0: 0.32, r1: 0, sides: 8, hex: '#b5afa4' });

  addPolyFrustum(b, { cx: 14, cz: -5, y0: 0, y1: 1.4, r0: 1.0, r1: 0.85, sides: 8, hex: '#a8a296' });
  addOctagonPagodaRoof(b, { cx: 14, cz: -5, yBase: 1.4, rInner: 0.85, rEave: 1.5, rTop: 0.6, capTop: true });
  addOctagonalRoof(b, { cx: 18, cz: -5, eaveR: 2.1, eaveY: 2.2, apexY: 3.6, sides: 8, addGlow: true });

  // Hongsalmun & Tumulus mound.
  addHongsalmun(b, { cx: 0, cz: 10, y: 0, ry: 0, scale: 1 });
  addTumulusMound(b, { x: -16, z: -15, y: 0, rx: 5.5, rz: 5.0, h: 3.4, baseCurb: true, seed: seed + 1 });
  addBlob(b, { x: -12, y: 0.8, z: -12, rx: 1.0, ry: 0.7, rz: 1.0, hex: '#4a7236', sub: 1, seed: seed + 2 });

  // All 16 scenic park primitives + every style variant.
  addKoreanPine(b, { x: -16, z: 4, y: 0, scale: 1.0, seed: seed + 10 });
  addZelkovaTree(b, { x: -12, z: 12, y: 0, scale: 0.95, seed: seed + 11 });
  addCherryTree(b, { x: -6, z: 14, y: 0, scale: 0.95, blossomTint: 'pink', seed: seed + 12 });
  addCherryTree(b, { x: -2, z: 16, y: 0, scale: 0.85, blossomTint: 'white', detail: 'low', seed: seed + 13 });
  addGinkgoTree(b, { x: 16, z: 10, y: 0, scale: 0.95, autumn: true, seed: seed + 14 });
  addGinkgoTree(b, { x: 20, z: 14, y: 0, scale: 0.85, autumn: false, detail: 'low', seed: seed + 18 });
  addWillowTree(b, { x: 12, z: 16, y: 0, scale: 0.95, seed: seed + 15 });
  addBambooGrove(b, { x: 18, z: 2, y: 0, count: 7, black: false, seed: seed + 16 });
  addBambooGrove(b, { x: 21, z: -2, y: 0, count: 5, black: true, seed: seed + 17 });

  // All 5 stone wall styles.
  addStoneWall(b, { x0: -22, z0: -22, x1: -12, z1: -22, y: 0, style: 'hanok' });
  addStoneWall(b, { x0: -10, z0: -22, x1: 0, z1: -22, y: 0, style: 'kkotdam' });
  addStoneWall(b, { x0: 2, z0: -22, x1: 12, z1: -22, y: 0, style: 'basalt' });
  addStoneWall(b, { x0: 14, z0: -22, x1: 22, z1: -22, y: 0, height: 2.6, style: 'fortress', merlons: true });
  addStoneWall(b, { x0: -22, z0: -20, x1: -22, z1: -10, y: 0, style: 'terrace' });

  // Lanterns (seokdeung + park).
  addStoneLantern(b, { x: -4, z: 4, y: 0, style: 'seokdeung', glow: true });
  addStoneLantern(b, { x: 4, z: 4, y: 0, style: 'park', glow: true });

  // Lotus ponds (rect with island & timber bridge + oval) and standalone honggyo granite arch bridge.
  addLotusPond(b, {
    cx: 12, cz: 6, rx: 5.5, rz: 4.2, y: 0,
    shape: 'rect', withIsland: true, islandRadius: 1.5, withBridge: true, lotusCount: 10, seed: seed + 20,
  });
  addLotusPond(b, {
    cx: -20, cz: 10, rx: 2.6, rz: 2.0, y: 0,
    shape: 'oval', withIsland: false, withBridge: false, lotusCount: 4, seed: seed + 21,
  });
  addArchedBridge(b, { x: -16, z: 16, y: 0, span: 7.0, width: 2.4, archRise: 1.2, style: 'honggyo' });

  // Flagstone walkway (standard + stepping).
  addFlagstoneWalkway(b, { x0: 0, z0: 2, x1: 0, z1: 9, width: 2.2, y: 0, stepping: false, border: true, seed: seed + 30 });
  addFlagstoneWalkway(b, { x0: 2, z0: 6, x1: 6, z1: 6, width: 1.4, y: 0, stepping: true, seed: seed + 31 });

  // 6-sided and 8-sided Jeongja pavilions.
  addJeongjaPavilion(b, { x: -16, z: -4, y: 0, radius: 2.6, sides: 6, glow: true });
  addJeongjaPavilion(b, { x: 16, z: -15, y: 0, radius: 2.8, sides: 8, glow: true });

  // Memorial steles (with protective bigak pavilion + standalone).
  addMemorialStele(b, { x: -8, z: 6, y: 0, withPavilion: true, glow: true });
  addMemorialStele(b, { x: -8, z: 11, y: 0, withPavilion: false });

  // Both park bench styles.
  addParkBench(b, { x: -4, z: 8, y: 0, style: 'timber' });
  addParkBench(b, { x: 4, z: 8, y: 0, style: 'granite' });

  // All 3 park gate styles.
  addParkGate(b, { x: -10, z: 21, y: 0, style: 'iljumun', glow: true });
  addParkGate(b, { x: 0, z: 21, y: 0, style: 'sammun', glow: true });
  addParkGate(b, { x: 12, z: 21, y: 0, style: 'fortress-gate', glow: true });

  return b;
}

function createSyntheticRoot(tmpDir, showcaseGlbPath) {
  const root = path.join(tmpDir, 'repo');
  fs.mkdirSync(path.join(root, 'public/data'), { recursive: true });
  fs.mkdirSync(path.join(root, 'public/i18n'), { recursive: true });
  fs.mkdirSync(path.join(root, 'public/models/heroes'), { recursive: true });
  fs.mkdirSync(path.join(root, 'contributions/assets'), { recursive: true });
  fs.mkdirSync(path.join(root, 'scripts/regional-landmarks/batches'), { recursive: true });

  const baseWs = {
    districts: [],
    heroLandmarks: [
      {
        id: 'existing-sample-landmark',
        name: '기존 표본 문화재',
        gu: '경북 경주시',
        lat: 35.8347,
        lon: 129.2190,
        h: 10.0,
        exclusionRadius: 20,
        kr: 1,
        est: 1,
      },
    ],
    landmarkDemY: {
      'existing-sample-landmark': 45.2,
    },
  };
  const baseLm = {
    version: 1,
    meta: [
      {
        id: 'existing-sample-landmark',
        r: 22,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: 'models/heroes/existing-sample-landmark.glb',
        ry: 0,
        coll: [[-6, 6, -5, 5, 10]],
        yOff: -0.3,
      },
    ],
    ashlar: {},
    matCfg: {},
    specs: {},
    farShapes: {},
    fpRects: {},
    radMap: {},
  };
  const baseTc = {
    _note: 'Test clearing circles',
    circles: [
      [35.8347, 129.2190, 22, '지방 랜드마크 기존 표본 문화재'],
    ],
  };
  const baseEn = {
    '경북 경주시': 'Gyeongju, Gyeongbuk',
    '기존 표본 문화재': 'Existing Sample Landmark',
  };

  fs.writeFileSync(path.join(root, 'public/data/world-static.json'), JSON.stringify(baseWs, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(root, 'public/data/landmarks-meta.json'), JSON.stringify(baseLm), 'utf8');
  fs.writeFileSync(path.join(root, 'public/data/landmark-tree-clear.json'), JSON.stringify(baseTc, null, 2), 'utf8');
  fs.writeFileSync(path.join(root, 'public/i18n/en.json'), JSON.stringify(baseEn, null, 2) + '\n', 'utf8');

  // Install synthetic hero GLB + CC-BY-SA-4.0 contribution manifest.
  const id = 'test-heritage-park';
  fs.copyFileSync(showcaseGlbPath, path.join(root, 'public/models/heroes', `${id}.glb`));
  const contrib = {
    id,
    kind: 'landmark',
    name: 'Test Heritage Park (시험 문화유산 공원)',
    files: [`models/heroes/${id}.glb`],
    license: 'CC-BY-SA-4.0',
    attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
    author: 'yj-yu',
    ownWork: true,
    noBrands: true,
    aiAssisted: true,
    origin: [129.25333, 36.00111],
    notes: 'Synthetic test landmark for register-batches verification.',
  };
  fs.writeFileSync(path.join(root, 'contributions/assets', `${id}.json`), JSON.stringify(contrib, null, 2) + '\n', 'utf8');

  const validBatch = {
    batch: 'test-batch',
    testFile: 'tests/test-batch.mjs',
    landmarks: [
      {
        hero: {
          id,
          name: '시험 문화유산 공원',
          gu: '경북 시험시',
          lat: 36.00111,
          lon: 129.25333,
          h: 9.8,
          exclusionRadius: 28,
          kr: 1,
          est: 1,
        },
        demY: 42.15,
        meta: {
          id,
          r: 38,
          far: false,
          near: 1600,
          pre: 300,
          ev: 600,
          approxFacade: true,
          approxDims: true,
          emissiveNight: 1.25,
          glb: `models/heroes/${id}.glb`,
          ry: 0,
          coll: [[-6, 6, -8, 0, 9.8], [7, 17, 2, 10, 1.0]],
          yOff: -0.25,
        },
        treeClear: [36.00111, 129.25333, 35, '지방 랜드마크 시험 문화유산 공원'],
        i18n: {
          '시험 문화유산 공원': 'Test Heritage Park',
          '경북 시험시': 'Test City, Gyeongbuk',
        },
      },
    ],
  };

  const batchPath = path.join(root, 'scripts/regional-landmarks/batches/test-batch.json');
  fs.writeFileSync(batchPath, JSON.stringify(validBatch, null, 2) + '\n', 'utf8');

  return { root, batchPath, validBatch, contrib, id };
}

function runRegisterCli(args) {
  return spawnSync(process.execPath, [REGISTER_SCRIPT, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

async function runTests() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heritage-park-kit-test-'));
  try {
    // 1. Seeded PRNG & math hygiene helpers
    const rA = mulberry32(12345);
    const rB = createRng(12345);
    for (let i = 0; i < 10; i++) {
      const a = rA(), b = rB();
      assert.equal(a, b, 'mulberry32 / createRng must be deterministic');
      assert.ok(a >= 0 && a < 1, 'PRNG must stay in [0, 1)');
    }
    assert.deepEqual(clampRgb([-0.5, 2.5, Number.NaN]), [0, 1, 0]);
    const lin = hexToLinear('#808080');
    assert.ok(lin[0] > 0.20 && lin[0] < 0.23, 'hexToLinear should convert sRGB to linear RGB');
    assert.deepEqual(normalizeVec3([0, 0, 0]), [0, 1, 0]);
    assert.deepEqual(normalizeVec3([10, 0, 0]), [1, 0, 0]);
    assert.deepEqual(triNormal([0, 0, 0], [1, 0, 0], [0, 0, 1]), [0, -1, 0]);

    // 2. Full showcase GLB exercising ALL architecture + 16 park primitives
    const showcasePath1 = path.join(tmpDir, 'showcase-1.glb');
    const showcasePath2 = path.join(tmpDir, 'showcase-2.glb');
    const b1 = buildFullShowcase(42);
    const stats1 = await exportHeritageGlb(b1, { prefix: 'ShowcaseHeritage', outPath: showcasePath1 });
    const b2 = buildFullShowcase(42);
    await exportHeritageGlb(b2, { prefix: 'ShowcaseHeritage', outPath: showcasePath2 });

    const buf1 = fs.readFileSync(showcasePath1);
    const buf2 = fs.readFileSync(showcasePath2);
    assert.ok(buf1.equals(buf2), 'seeded GLB export must be byte-for-byte deterministic');

    // gltf-validator check (0 errors, 0 warnings)
    const valReport = await validateBytes(new Uint8Array(buf1));
    assert.equal(valReport.issues.numErrors, 0, `gltf-validator errors: ${JSON.stringify(valReport.issues.messages)}`);
    assert.equal(valReport.issues.numWarnings, 0, `gltf-validator warnings: ${JSON.stringify(valReport.issues.messages)}`);

    // Draw calls, node names, triangle/byte budgets, Y bounds
    assert.equal(stats1.drawCalls, 3, 'showcase must emit exactly 3 buckets (matte, water, glow)');
    assert.ok(stats1.triangles > 1000 && stats1.triangles <= 20000, `triangles out of budget: ${stats1.triangles}`);
    assert.ok(stats1.bytes <= 700000, `bytes out of budget: ${stats1.bytes}`);
    assert.ok(stats1.minY < -1.0 && stats1.minY >= -6.0, `minY expected in [-6, -1), got ${stats1.minY}`);
    assert.ok(stats1.maxY > 4.0, `maxY expected > 4.0, got ${stats1.maxY}`);

    const glbStats = inspectGlb(buf1);
    assert.ok(glbStats.names.includes('ShowcaseHeritage_panel'), 'missing _panel node');
    assert.ok(glbStats.names.includes('ShowcaseHeritage_water'), 'missing _water node');
    assert.ok(glbStats.names.includes('ShowcaseHeritage_glow'), 'missing _glow node');
    const assetChk = checkGlbStats(glbStats, 'landmark', 'showcase.glb');
    assert.deepEqual(assetChk.errors, [], `checkGlbStats errors: ${assetChk.errors.join('; ')}`);
    assert.deepEqual(assetChk.warnings, [], `checkGlbStats warnings: ${assetChk.warnings.join('; ')}`);

    // Also run scripts/validate-assets.mjs CLI on showcase GLB
    execFileSync(process.execPath, [VALIDATE_ASSETS_SCRIPT, '--file', showcasePath1, '--kind', 'landmark'], {
      cwd: REPO_ROOT,
      stdio: 'pipe',
    });

    // 2b. Winding-vs-normal consistency check across EVERY triangle in the exported showcase GLB
    const assertGlbWindingConsistent = async (glbPath, label) => {
      const doc = await new NodeIO().read(glbPath);
      let checkedTris = 0;
      let minDot = Infinity;
      for (const mesh of doc.getRoot().listMeshes()) {
        for (const prim of mesh.listPrimitives()) {
          const pos = prim.getAttribute('POSITION').getArray();
          const norm = prim.getAttribute('NORMAL').getArray();
          const idx = prim.getIndices().getArray();
          for (let t = 0; t + 2 < idx.length; t += 3) {
            const i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2];
            const a = [pos[i0 * 3], pos[i0 * 3 + 1], pos[i0 * 3 + 2]];
            const bPt = [pos[i1 * 3], pos[i1 * 3 + 1], pos[i1 * 3 + 2]];
            const c = [pos[i2 * 3], pos[i2 * 3 + 1], pos[i2 * 3 + 2]];
            const gn = triNormal(a, bPt, c);
            const avgN = normalizeVec3([
              norm[i0 * 3] + norm[i1 * 3] + norm[i2 * 3],
              norm[i0 * 3 + 1] + norm[i1 * 3 + 1] + norm[i2 * 3 + 1],
              norm[i0 * 3 + 2] + norm[i1 * 3 + 2] + norm[i2 * 3 + 2],
            ]);
            const d = gn[0] * avgN[0] + gn[1] * avgN[1] + gn[2] * avgN[2];
            if (d < minDot) minDot = d;
            assert.ok(
              d >= -1e-4,
              `${label} (${mesh.getName()}) tri ${t / 3}: geometric winding disagrees with vertex normal (dot=${d.toFixed(4)})`
            );
            checkedTris++;
          }
        }
      }
      assert.ok(checkedTris > 0, `${label}: expected > 0 triangles`);
      return { checkedTris, minDot };
    };

    const assertBuilderWinding = (builder, label) => {
      let checked = 0;
      for (const bk of builder.buckets) {
        for (let t = 0; t + 2 < bk.idx.length; t += 3) {
          const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
          const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
          const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
          const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
          const gn = triNormal(a, bPt, c);
          const avgN = normalizeVec3([
            bk.norm[i0 * 3] + bk.norm[i1 * 3] + bk.norm[i2 * 3],
            bk.norm[i0 * 3 + 1] + bk.norm[i1 * 3 + 1] + bk.norm[i2 * 3 + 1],
            bk.norm[i0 * 3 + 2] + bk.norm[i1 * 3 + 2] + bk.norm[i2 * 3 + 2],
          ]);
          const d = gn[0] * avgN[0] + gn[1] * avgN[1] + gn[2] * avgN[2];
          assert.ok(d >= -1e-4, `${label} tri ${t / 3}: winding disagrees with normal (dot=${d.toFixed(4)})`);
          checked++;
        }
      }
      assert.ok(checked > 0, `${label}: expected > 0 triangles`);
    };

    const showcaseWinding = await assertGlbWindingConsistent(showcasePath1, 'showcase');
    assert.equal(showcaseWinding.checkedTris, stats1.triangles);

    // 2c. Targeted outward-normal assertions for tumulus (all 4 cardinal ry), tube caps, frustum, roofs, oval pond, pavilion steps
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const bTum = createHeritageBuilder({ seed: 11 });
      addTumulusMound(bTum, { x: 0, z: 0, y: 0, rx: 8, rz: 5, h: 4, ry, baseCurb: true, seed: 11 });
      assertBuilderWinding(bTum, `addTumulusMound(ry=${ry.toFixed(2)})`);
      const bk = bTum.buckets[0];
      let outwardDomeVerts = 0;
      let curbTopFaces = 0;
      let curbSideFaces = 0;
      const domeVertCount = 6 * 20; // rings * segs
      for (let vi = 0; vi < domeVertCount; vi++) {
        const px = bk.pos[vi * 3], pz = bk.pos[vi * 3 + 2];
        const nx = bk.norm[vi * 3], ny = bk.norm[vi * 3 + 1], nz = bk.norm[vi * 3 + 2];
        assert.ok(ny > 0, `tumulus dome vert ${vi} at ry=${ry} must have ny > 0 (got ${ny})`);
        const dotXZ = px * nx + pz * nz;
        assert.ok(dotXZ > 0, `tumulus dome vert ${vi} at ry=${ry} must point radially outward (dotXZ=${dotXZ})`);
        outwardDomeVerts++;
      }
      assert.equal(outwardDomeVerts, domeVertCount);
      // Verify baseCurb quads (located after the dome triangles)
      const domeTriCount = (6 - 1) * 20 * 2 + 20;
      for (let t = domeTriCount * 3; t + 2 < bk.idx.length; t += 3) {
        const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
        const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
        const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
        const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
        const gn = triNormal(a, bPt, c);
        const cxT = (a[0] + bPt[0] + c[0]) / 3;
        const czT = (a[2] + bPt[2] + c[2]) / 3;
        if (Math.abs(gn[1]) > 0.9) {
          assert.ok(gn[1] > 0.99, `tumulus curb top at ry=${ry} must face +Y (got ${gn[1]})`);
          curbTopFaces++;
        } else {
          assert.ok(cxT * gn[0] + czT * gn[2] > 0, `tumulus curb wall at ry=${ry} must face outward`);
          curbSideFaces++;
        }
      }
      assert.ok(curbTopFaces > 0 && curbSideFaces > 0);
    }

    // Tree trunks exercise addSmoothTube with capTop: true
    for (const [name, fn] of [
      ['pine', b => addKoreanPine(b, { x: 0, z: 0, y: 0, seed: 5 })],
      ['zelkova', b => addZelkovaTree(b, { x: 0, z: 0, y: 0, seed: 5 })],
      ['cherry', b => addCherryTree(b, { x: 0, z: 0, y: 0, seed: 5 })],
      ['ginkgo', b => addGinkgoTree(b, { x: 0, z: 0, y: 0, seed: 5 })],
      ['willow', b => addWillowTree(b, { x: 0, z: 0, y: 0, seed: 5 })],
    ]) {
      const bTree = createHeritageBuilder({ seed: 5 });
      fn(bTree);
      assertBuilderWinding(bTree, `tree:${name}`);
    }

    // addPolyFrustum outward sides + caps (+Y top, -Y bottom)
    {
      const bFr = createHeritageBuilder();
      addPolyFrustum(bFr, { cx: 0, cz: 0, y0: 0, y1: 2, r0: 1.5, r1: 1.0, sides: 8, capTop: true, capBot: true });
      assertBuilderWinding(bFr, 'addPolyFrustum(frustum)');
      const bk = bFr.buckets[0];
      let topCaps = 0, botCaps = 0, sideTris = 0;
      for (let t = 0; t + 2 < bk.idx.length; t += 3) {
        const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
        const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
        const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
        const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
        const gn = triNormal(a, bPt, c);
        const cy = (a[1] + bPt[1] + c[1]) / 3;
        const cxT = (a[0] + bPt[0] + c[0]) / 3;
        const czT = (a[2] + bPt[2] + c[2]) / 3;
        if (Math.abs(cy - 2) < 1e-4) {
          assert.ok(gn[1] > 0.99, `frustum capTop must face +Y (got ${gn[1]})`);
          topCaps++;
        } else if (Math.abs(cy) < 1e-4) {
          assert.ok(gn[1] < -0.99, `frustum capBot must face -Y (got ${gn[1]})`);
          botCaps++;
        } else {
          assert.ok(cxT * gn[0] + czT * gn[2] > 0, 'frustum side must face outward');
          sideTris++;
        }
      }
      assert.equal(topCaps, 8);
      assert.equal(botCaps, 8);
      assert.equal(sideTris, 16);

      // Cones (r1 = 0 and r0 = 0)
      const bCone = createHeritageBuilder();
      addPolyFrustum(bCone, { cx: 0, cz: 0, y0: 0, y1: 2, r0: 1.2, r1: 0, sides: 6, capTop: false, capBot: true });
      addPolyFrustum(bCone, { cx: 5, cz: 0, y0: 0, y1: 2, r0: 0, r1: 1.2, sides: 6, capTop: true, capBot: false });
      assertBuilderWinding(bCone, 'addPolyFrustum(cones)');
    }

    // addOctagonalRoof outward/upward slopes, fascia, glow
    {
      const bOct = createHeritageBuilder();
      addOctagonalRoof(bOct, { cx: 0, cz: 0, eaveR: 3.0, eaveY: 2.5, apexY: 4.5, sides: 8, addGlow: true });
      assertBuilderWinding(bOct, 'addOctagonalRoof');
      const bk0 = bOct.buckets[0];
      // First 8 * (2*2 + 2) = 48 triangles are slopes (32) + fascia (16) before struts/finial
      let slopeUp = 0;
      for (let t = 0; t + 2 < bk0.idx.length; t += 3) {
        const i0 = bk0.idx[t], i1 = bk0.idx[t + 1], i2 = bk0.idx[t + 2];
        const a = [bk0.pos[i0 * 3], bk0.pos[i0 * 3 + 1], bk0.pos[i0 * 3 + 2]];
        const bPt = [bk0.pos[i1 * 3], bk0.pos[i1 * 3 + 1], bk0.pos[i1 * 3 + 2]];
        const c = [bk0.pos[i2 * 3], bk0.pos[i2 * 3 + 1], bk0.pos[i2 * 3 + 2]];
        const gn = triNormal(a, bPt, c);
        const cxT = (a[0] + bPt[0] + c[0]) / 3;
        const czT = (a[2] + bPt[2] + c[2]) / 3;
        if (gn[1] > 0.25 && cxT * gn[0] + czT * gn[2] > 0) slopeUp++;
      }
      assert.ok(slopeUp >= 32, `addOctagonalRoof expected >= 32 upward/outward slope tris, got ${slopeUp}`);
      const bkGlow = bOct.buckets[BUCKET.GLOW];
      for (let t = 0; t + 2 < bkGlow.idx.length; t += 3) {
        const i0 = bkGlow.idx[t], i1 = bkGlow.idx[t + 1], i2 = bkGlow.idx[t + 2];
        const a = [bkGlow.pos[i0 * 3], bkGlow.pos[i0 * 3 + 1], bkGlow.pos[i0 * 3 + 2]];
        const bPt = [bkGlow.pos[i1 * 3], bkGlow.pos[i1 * 3 + 1], bkGlow.pos[i1 * 3 + 2]];
        const c = [bkGlow.pos[i2 * 3], bkGlow.pos[i2 * 3 + 1], bkGlow.pos[i2 * 3 + 2]];
        const gn = triNormal(a, bPt, c);
        const cxT = (a[0] + bPt[0] + c[0]) / 3;
        const czT = (a[2] + bPt[2] + c[2]) / 3;
        assert.ok(cxT * gn[0] + czT * gn[2] > 0, 'addOctagonalRoof glow strip must face outward');
      }
    }

    // addOctagonPagodaRoof outward facets
    {
      const bPag = createHeritageBuilder();
      addOctagonPagodaRoof(bPag, { cx: 0, cz: 0, yBase: 1.0, rInner: 0.85, rEave: 1.5, rTop: 0.6, capTop: true });
      assertBuilderWinding(bPag, 'addOctagonPagodaRoof');
      const bk = bPag.buckets[0];
      let roofUp = 0, capUp = 0, fasciaOut = 0;
      for (let t = 0; t + 2 < bk.idx.length; t += 3) {
        const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
        const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
        const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
        const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
        const gn = triNormal(a, bPt, c);
        const cxT = (a[0] + bPt[0] + c[0]) / 3;
        const czT = (a[2] + bPt[2] + c[2]) / 3;
        if (gn[1] > 0.99) capUp++;
        else if (gn[1] > 0.3 && cxT * gn[0] + czT * gn[2] > 0) roofUp++;
        else if (Math.abs(gn[1]) < 0.25 && cxT * gn[0] + czT * gn[2] > 0) fasciaOut++;
      }
      assert.equal(capUp, 8, 'addOctagonPagodaRoof capTop must have 8 +Y tris');
      assert.equal(roofUp, 16, 'addOctagonPagodaRoof roof must have 16 upward/outward tris');
      assert.equal(fasciaOut, 16, 'addOctagonPagodaRoof fascia must have 16 outward tris');
    }

    // addPaljakRoof (rot90: false and rot90: true) main slopes, both side hip slopes upward, and both gables outward
    for (const rot90 of [false, true]) {
      const bPal = createHeritageBuilder();
      addPaljakRoof(bPal, { cx: 0, cz: 0, eaveX: 5, eaveZ: 3.5, ridgeX: 3.2, eaveH: 3, ridgeH: 5, topH: 5.4, rot90, addGlow: false });
      assertBuilderWinding(bPal, `addPaljakRoof(rot90=${rot90})`);
      const bk = bPal.buckets[0];
      const getTri = triIdx => {
        const i0 = bk.idx[triIdx * 3], i1 = bk.idx[triIdx * 3 + 1], i2 = bk.idx[triIdx * 3 + 2];
        const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
        const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
        const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
        return { a, bPt, c, gn: triNormal(a, bPt, c) };
      };
      // Main front/back slopes: tris 0..31; sx=-1 side hip slopes: 32..35; sx=+1 side hip slopes: 69..72
      const slopeIndices = [
        ...Array.from({ length: 32 }, (_, k) => k),
        32, 33, 34, 35,
        69, 70, 71, 72,
      ];
      for (const triIdx of slopeIndices) {
        const { gn } = getTri(triIdx);
        assert.ok(gn[1] > 0.1, `addPaljakRoof(rot90=${rot90}) slope tri ${triIdx} must face upward (ny=${gn[1]})`);
      }
      // Gable triangles at tris 36 (sx=-1) and 73 (sx=+1) must face outward
      for (const gableIdx of [36, 73]) {
        const { a, bPt, c, gn } = getTri(gableIdx);
        const cxT = (a[0] + bPt[0] + c[0]) / 3;
        const czT = (a[2] + bPt[2] + c[2]) / 3;
        assert.ok(cxT * gn[0] + czT * gn[2] > 0, `addPaljakRoof(rot90=${rot90}) gable tri ${gableIdx} must face outward`);
      }
    }

    // addJeongjaPavilion 6-sided step starts flush inside podium apothem with upward treads
    {
      const bPav = createHeritageBuilder();
      const pavR = 3.0;
      addJeongjaPavilion(bPav, { x: 0, z: 0, y: 0, radius: pavR, sides: 6, glow: false });
      assertBuilderWinding(bPav, 'addJeongjaPavilion(sides=6)');
      // Verify step top treads exist at y = podiumH (0.65) and attach inside the podium apothem (pavR * cos(PI/6))
      const apothem = pavR * Math.cos(Math.PI / 6);
      const bk = bPav.buckets[0];
      let foundFlushStep = false;
      for (let t = 0; t + 2 < bk.idx.length; t += 3) {
        const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
        const pts = [i0, i1, i2].map(i => [bk.pos[i * 3], bk.pos[i * 3 + 1], bk.pos[i * 3 + 2]]);
        const gn = triNormal(pts[0], pts[1], pts[2]);
        if (gn[1] > 0.99 && pts.every(p => Math.abs(p[1] - 0.65) < 1e-3)) {
          const minR = Math.min(...pts.map(p => Math.hypot(p[0], p[2])));
          const maxR = Math.max(...pts.map(p => Math.hypot(p[0], p[2])));
          if (maxR > apothem && minR <= apothem + 0.01) foundFlushStep = true;
        }
      }
      assert.ok(foundFlushStep, '6-sided addJeongjaPavilion top step must attach flush at podium apothem with +Y normal');
    }

    // addMatbaeRoof({ axis: 'z' }) all 48 roof slope tris must face upward (+Y)
    {
      const bMatZ = createHeritageBuilder();
      addMatbaeRoof(bMatZ, { cx: 0, cz: 0, ridgeHalf: 2.0, slopeHalf: 1.6, eaveH: 2.5, ridgeH: 4.0, topH: 4.3, axis: 'z', addGlow: false });
      assertBuilderWinding(bMatZ, 'addMatbaeRoof(axis=z)');
      const bk = bMatZ.buckets[0];
      // sSegs(3) * rSegs(4) * 2 sides * 2 tris/quad = 48 slope tris first
      for (let triIdx = 0; triIdx < 48; triIdx++) {
        const i0 = bk.idx[triIdx * 3], i1 = bk.idx[triIdx * 3 + 1], i2 = bk.idx[triIdx * 3 + 2];
        const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
        const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
        const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
        const gn = triNormal(a, bPt, c);
        assert.ok(gn[1] > 0.2, `addMatbaeRoof(axis=z) slope tri ${triIdx} must face upward (ny=${gn[1]})`);
      }
    }

    // addLotusPond({ shape: 'oval' }) coping top (+Y), outer (outward), inner (inward toward water), plus clamped island clearance
    {
      const bPond = createHeritageBuilder();
      addLotusPond(bPond, { cx: 0, cz: 0, rx: 4.0, rz: 3.0, y: 0, shape: 'oval', withIsland: false, withBridge: false, lotusCount: 0 });
      assertBuilderWinding(bPond, 'addLotusPond(oval)');
      const bk = bPond.buckets[0];
      // 16 segs * 3 quads (top, outer, inner) * 2 tris = 96 tris
      assert.equal(bk.idx.length / 3, 96);
      for (let seg = 0; seg < 16; seg++) {
        const baseTri = seg * 6;
        // Top quad (tris 0, 1) -> +Y
        for (let k = 0; k < 2; k++) {
          const t = (baseTri + k) * 3;
          const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
          const gn = triNormal(
            [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]],
            [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]],
            [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]]
          );
          assert.ok(gn[1] > 0.99, `oval pond coping top seg ${seg} must face +Y (got ${gn[1]})`);
        }
        // Outer wall (tris 2, 3) -> outward
        for (let k = 2; k < 4; k++) {
          const t = (baseTri + k) * 3;
          const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
          const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
          const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
          const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
          const gn = triNormal(a, bPt, c);
          assert.ok((a[0] + bPt[0] + c[0]) * gn[0] + (a[2] + bPt[2] + c[2]) * gn[2] > 0, `oval pond outer coping seg ${seg} must face outward`);
        }
        // Inner wall (tris 4, 5) -> inward toward water
        for (let k = 4; k < 6; k++) {
          const t = (baseTri + k) * 3;
          const i0 = bk.idx[t], i1 = bk.idx[t + 1], i2 = bk.idx[t + 2];
          const a = [bk.pos[i0 * 3], bk.pos[i0 * 3 + 1], bk.pos[i0 * 3 + 2]];
          const bPt = [bk.pos[i1 * 3], bk.pos[i1 * 3 + 1], bk.pos[i1 * 3 + 2]];
          const c = [bk.pos[i2 * 3], bk.pos[i2 * 3 + 1], bk.pos[i2 * 3 + 2]];
          const gn = triNormal(a, bPt, c);
          assert.ok((a[0] + bPt[0] + c[0]) * gn[0] + (a[2] + bPt[2] + c[2]) * gn[2] < 0, `oval pond inner coping seg ${seg} must face water`);
        }
      }
    }

    // 2d. Rim-triangle fold guard sweep: 100 seeds of default addKoreanPine + 50 seeds of flattened addBlob
    {
      for (let seed = 1; seed <= 100; seed++) {
        const bPine = createHeritageBuilder({ seed });
        addKoreanPine(bPine, { x: 0, z: 0, y: 0, seed });
        assertBuilderWinding(bPine, `addKoreanPine(seed=${seed})`);
      }
      for (const sub of [0, 1, 2]) {
        for (const jit of [0.25, 0.50]) {
          for (const skyBias of [0, 0.30]) {
            for (let seed = 1; seed <= 50; seed++) {
              const bFlat = createHeritageBuilder({ seed });
              addBlob(bFlat, {
                rx: 2.0, ry: 0.5, rz: 2.0,
                sub, jit, flattenBottom: 0.58, skyBias, seed,
              });
              assertBuilderWinding(bFlat, `addBlob(sub=${sub},jit=${jit},sky=${skyBias},seed=${seed})`);
            }
          }
        }
      }
    }

    // 3. GLB hygiene edge cases: clamping, degenerate skipping, non-unit normals, empty-bucket omission, empty-builder throw
    // 3a. Material PBR factor clamping (matteOpts & waterOpts out-of-range -> 0 gltf-validator errors/warnings)
    {
      const bMat = createHeritageBuilder({
        matteOpts: { rough: 2.5, metal: -0.5 },
        waterOpts: { rough: -0.2, metal: 3.0 },
      });
      assert.equal(bMat.matteOpts.rough, 1);
      assert.equal(bMat.matteOpts.metal, 0);
      assert.equal(bMat.waterOpts.rough, 0);
      assert.equal(bMat.waterOpts.metal, 1);
      // Also mutate after creation to ensure exportHeritageGlb clamps too
      bMat.matteOpts.rough = 9.9;
      bMat.waterOpts.metal = -4.2;
      bMat.pushTri(BUCKET.MATTE, [0, 0, 0], [1, 0, 0], [0, 1, 0], '#ffffff');
      bMat.pushTri(BUCKET.WATER, [2, 0, 0], [3, 0, 0], [2, 1, 0], '#2a5864');
      const matPath = path.join(tmpDir, 'mat-clamp.glb');
      await exportHeritageGlb(bMat, { prefix: 'MatClamp', outPath: matPath });
      const matVal = await validateBytes(new Uint8Array(fs.readFileSync(matPath)));
      assert.equal(matVal.issues.numErrors, 0, `mat-clamp validator errors: ${JSON.stringify(matVal.issues.messages)}`);
      assert.equal(matVal.issues.numWarnings, 0, `mat-clamp validator warnings: ${JSON.stringify(matVal.issues.messages)}`);
    }

    // 3b. Non-finite bound rejection: Infinity / -Infinity / NaN emit 0 orphan faces
    {
      const bInf = createHeritageBuilder();
      addBox(bInf, 0, Infinity, 0, 1, 0, 1, '#fff');
      addBox(bInf, 0, 1, -Infinity, 1, 0, 1, '#fff');
      addPillar(bInf, NaN, 1, 0, 1, 0, 1, '#fff');
      addPilaster(bInf, 0, Infinity, 1, 1, 0, 1, 0.2, '#fff');
      addTaperedBox(bInf, 0, Infinity, 0, 1, 0, 1, 0, 1, 0, 1, '#fff', true);
      addStrut(bInf, [0, 0, 0], [Infinity, 1, 0], 0.1, '#fff');
      addPolyFrustum(bInf, { y0: -Infinity, y1: 1, r0: 1, r1: 1, capTop: true });
      addPolyFrustum(bInf, { y0: 0, y1: 1, r0: 1, r1: NaN, capTop: true });
      assert.equal(bInf.buckets[0].idx.length, 0, 'non-finite bounds must emit 0 triangles');
    }

    // 3c. addStoneWall merlons: false vs merlons: true on style: 'fortress'
    {
      const bFortTrue = createHeritageBuilder();
      const bFortDefault = createHeritageBuilder();
      const bFortFalse = createHeritageBuilder();
      addStoneWall(bFortTrue, { x0: -5, z0: 0, x1: 5, z1: 0, height: 3.0, style: 'fortress', merlons: true });
      addStoneWall(bFortDefault, { x0: -5, z0: 0, x1: 5, z1: 0, height: 3.0, style: 'fortress' });
      addStoneWall(bFortFalse, { x0: -5, z0: 0, x1: 5, z1: 0, height: 3.0, style: 'fortress', merlons: false });
      const trisTrue = bFortTrue.buckets[0].idx.length / 3;
      const trisDef = bFortDefault.buckets[0].idx.length / 3;
      const trisFalse = bFortFalse.buckets[0].idx.length / 3;
      assert.equal(trisTrue, trisDef, 'fortress wall should default to merlons enabled');
      assert.ok(trisFalse > 0 && trisFalse < trisTrue, `merlons: false (${trisFalse} tris) must emit fewer tris than merlons: true (${trisTrue} tris)`);
    }

    const bEdge = createHeritageBuilder({ seed: 7 });
    // Out-of-range RGB, non-unit normals [0,0,0] and [10,0,0], plus degenerate tris
    const okValid = bEdge.pushTri(BUCKET.MATTE, [0, 0, 0], [2, 0, 0], [0, 2, 0], [-0.5, 2.5, 1.5], [10, 0, 0]);
    assert.equal(okValid, true);
    const okZeroNorm = bEdge.pushTri(BUCKET.MATTE, [0, 0, 0], [0, 0, 2], [2, 0, 0], [1.4, -0.2, 0.5], [0, 0, 0]);
    assert.equal(okZeroNorm, true);
    const okDegen1 = bEdge.pushTri(BUCKET.MATTE, [0, 0, 0], [0, 0, 0], [1, 0, 0], '#ffffff');
    assert.equal(okDegen1, false, 'coincident vertices must be skipped');
    const okDegen2 = bEdge.pushTri(BUCKET.MATTE, [0, 0, 0], [1, 0, 0], [2, 0, 0], '#ffffff');
    assert.equal(okDegen2, false, 'collinear zero-area triangle must be skipped');
    const okIndexed = bEdge.pushIndexedMesh(
      BUCKET.MATTE,
      [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
      [0, 0, 0, 5, 0, 0, 0, 8, 0, 0, 0, 0],
      [-1, 3, 0.5, 0.2, 0.3, 0.4, 2, -2, 1, 0, 0, 0],
      [0, 1, 2, 0, 0, 1, 0, 3, 1]
    );
    assert.equal(okIndexed, 1, 'pushIndexedMesh should keep 1 valid tri and reject repeated/degenerate tris');

    const edgePath = path.join(tmpDir, 'edge.glb');
    const edgeStats = await exportHeritageGlb(bEdge, { prefix: 'EdgeTest', outPath: edgePath });
    assert.equal(edgeStats.drawCalls, 1, 'empty water and glow buckets must be omitted');
    assert.equal(edgeStats.triangles, 3, 'exactly 3 valid triangles emitted');
    const edgeVal = await validateBytes(new Uint8Array(fs.readFileSync(edgePath)));
    assert.equal(edgeVal.issues.numErrors, 0, `edge GLB validator errors: ${JSON.stringify(edgeVal.issues.messages)}`);
    assert.equal(edgeVal.issues.numWarnings, 0, `edge GLB validator warnings: ${JSON.stringify(edgeVal.issues.messages)}`);

    // Empty builder must throw on export
    const bEmpty = createHeritageBuilder();
    await assert.rejects(
      () => exportHeritageGlb(bEmpty, { prefix: 'EmptyTest', outPath: path.join(tmpDir, 'empty.glb') }),
      /0 valid triangles/
    );

    // 4. latLonToXZ / xzToLatLon accuracy and origin [0, 0]
    const [ox, oz] = latLonToXZ(37.5665, 126.978);
    assert.ok(Math.abs(ox) < 1e-6 && Math.abs(oz) < 1e-6, `origin expected [0,0], got [${ox}, ${oz}]`);
    const sampleLat = 36.00111, sampleLon = 129.25333;
    const [sx, sz] = latLonToXZ(sampleLat, sampleLon);
    const [rtLat, rtLon] = xzToLatLon(sx, sz);
    assert.ok(Math.abs(rtLat - sampleLat) < 1e-9, `lat round-trip drift: ${rtLat}`);
    assert.ok(Math.abs(rtLon - sampleLon) < 1e-9, `lon round-trip drift: ${rtLon}`);

    // Local Seoul origin DEM check (reads local height_0_0.bin without network)
    const demCacheDir = path.join(tmpDir, 'terrarium_cache');
    const demRes = sampleDemPoints([[0, 0]], demCacheDir);
    assert.equal(demRes.length, 1);
    assert.ok(Number.isFinite(demRes[0]) && demRes[0] > 10 && demRes[0] < 100, `unexpected Seoul origin DEM height: ${demRes[0]}`);

    // sampleDemPoints must reject invalid/non-finite inputs BEFORE calling sample-dem.mjs
    assert.deepEqual(sampleDemPoints([], demCacheDir), []);
    for (const badInput of [
      [[Number.NaN, 0]],
      [[Infinity, 0]],
      [[0, -Infinity]],
      [['bad', 0]],
      [[0]],
      [null],
      'not-array',
      null,
    ]) {
      assert.throws(
        () => sampleDemPoints(badInput, demCacheDir),
        /sampleDemPoints/,
        `sampleDemPoints must reject invalid input: ${JSON.stringify(badInput)}`
      );
    }

    // 5. register-batches.mjs positive & format tests in isolated --root
    const synth = createSyntheticRoot(tmpDir, showcasePath1);
    const wsBefore = fs.readFileSync(path.join(synth.root, 'public/data/world-static.json'), 'utf8');
    const lmBefore = fs.readFileSync(path.join(synth.root, 'public/data/landmarks-meta.json'), 'utf8');

    // --check succeeds without modifying files
    const checkRun = runRegisterCli(['--check', '--root', synth.root]);
    assert.equal(checkRun.status, 0, `--check failed: ${checkRun.stderr}`);
    assert.equal(fs.readFileSync(path.join(synth.root, 'public/data/world-static.json'), 'utf8'), wsBefore);
    assert.equal(fs.readFileSync(path.join(synth.root, 'public/data/landmarks-meta.json'), 'utf8'), lmBefore);

    // Apply mode writes exact byte-level formats
    const applyRun = runRegisterCli(['--root', synth.root]);
    assert.equal(applyRun.status, 0, `apply failed: ${applyRun.stderr}`);

    const wsTxt = fs.readFileSync(path.join(synth.root, 'public/data/world-static.json'), 'utf8');
    const lmTxt = fs.readFileSync(path.join(synth.root, 'public/data/landmarks-meta.json'), 'utf8');
    const tcTxt = fs.readFileSync(path.join(synth.root, 'public/data/landmark-tree-clear.json'), 'utf8');
    const enTxt = fs.readFileSync(path.join(synth.root, 'public/i18n/en.json'), 'utf8');

    assert.ok(wsTxt.endsWith('\n') && wsTxt.includes('\n  "heroLandmarks"'), 'world-static.json must be 2-space pretty JSON with trailing LF');
    assert.ok(!lmTxt.includes('\n'), 'landmarks-meta.json must be 1-line minified JSON with 0 newlines');
    assert.ok(!tcTxt.endsWith('\n') && tcTxt.includes('\n  "circles"'), 'landmark-tree-clear.json must be 2-space pretty JSON without trailing LF');
    assert.ok(enTxt.endsWith('\n') && enTxt.includes('\n  "시험 문화유산 공원"'), 'en.json must be 2-space pretty JSON with trailing LF');

    const wsObj = JSON.parse(wsTxt);
    const lmObj = JSON.parse(lmTxt);
    const tcObj = JSON.parse(tcTxt);
    const enObj = JSON.parse(enTxt);
    assert.equal(wsObj.heroLandmarks.length, 2);
    assert.equal(wsObj.landmarkDemY[synth.id], 42.15);
    assert.equal(lmObj.meta.length, 2);
    assert.equal(tcObj.circles.length, 2);
    assert.equal(enObj['시험 문화유산 공원'], 'Test Heritage Park');
    assert.equal(enObj['경북 시험시'], 'Test City, Gyeongbuk');

    // Without --upsert, re-running against pre-existing ID MUST fail
    const collideRun = runRegisterCli(['--check', '--root', synth.root]);
    assert.notEqual(collideRun.status, 0, 'pre-existing ID collision without --upsert must fail');

    // With --upsert, re-running is 100% byte-for-byte idempotent (no duplicates)
    const upsertRun = runRegisterCli(['--upsert', '--root', synth.root]);
    assert.equal(upsertRun.status, 0, `--upsert failed: ${upsertRun.stderr}`);
    assert.equal(fs.readFileSync(path.join(synth.root, 'public/data/world-static.json'), 'utf8'), wsTxt);
    assert.equal(fs.readFileSync(path.join(synth.root, 'public/data/landmarks-meta.json'), 'utf8'), lmTxt);
    assert.equal(fs.readFileSync(path.join(synth.root, 'public/data/landmark-tree-clear.json'), 'utf8'), tcTxt);
    assert.equal(fs.readFileSync(path.join(synth.root, 'public/i18n/en.json'), 'utf8'), enTxt);

    // 6. Negative validation tests for register-batches.mjs (all must fail non-zero)
    const negRoot = createSyntheticRoot(path.join(tmpDir, 'neg'), showcasePath1);
    const writeNegBatch = (name, mutator) => {
      const clone = JSON.parse(JSON.stringify(negRoot.validBatch));
      mutator(clone);
      const p = path.join(negRoot.root, 'scripts/regional-landmarks/batches', name);
      fs.writeFileSync(p, JSON.stringify(clone, null, 2) + '\n', 'utf8');
      return p;
    };

    // 6a) Missing i18n key
    const pMissingI18n = writeNegBatch('neg-i18n.json', d => { delete d.landmarks[0].i18n['경북 시험시']; });
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pMissingI18n]).status, 0, 'missing i18n must fail');

    // 6b) Forbidden punctuation (U+2014 via charCode)
    const emDash = String.fromCharCode(0x2014);
    const pPunct = writeNegBatch('neg-punct.json', d => {
      d.landmarks[0].i18n['시험 문화유산 공원'] = `Test ${emDash} Park`;
    });
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pPunct]).status, 0, 'forbidden punctuation must fail');

    // 6c) Duplicate ID across batches
    const pDup1 = writeNegBatch('neg-dup-1.json', () => {});
    const pDup2 = writeNegBatch('neg-dup-2.json', () => {});
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pDup1, '--batch', pDup2]).status, 0, 'duplicate ID across batches must fail');

    // 6d) Empty coll
    const pEmptyColl = writeNegBatch('neg-coll.json', d => { d.landmarks[0].meta.coll = []; });
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pEmptyColl]).status, 0, 'empty coll must fail');

    // 6e) < 500 m clearance violation against existing-sample-landmark (35.8347, 129.2190)
    const pClose = writeNegBatch('neg-close.json', d => {
      d.landmarks[0].hero.lat = 35.8355; // ~90 m north of existing landmark
      d.landmarks[0].hero.lon = 129.2190;
      d.landmarks[0].treeClear[0] = 35.8355;
      d.landmarks[0].treeClear[1] = 129.2190;
    });
    const contribPathNeg = path.join(negRoot.root, 'contributions/assets', `${negRoot.id}.json`);
    const origContribTxt = fs.readFileSync(contribPathNeg, 'utf8');
    const closeContrib = JSON.parse(origContribTxt);
    closeContrib.origin = [129.2190, 35.8355];
    fs.writeFileSync(contribPathNeg, JSON.stringify(closeContrib, null, 2) + '\n', 'utf8');
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pClose]).status, 0, '< 500 m clearance violation must fail');

    // 6f) Invalid contributions/assets/<id>.json (noBrands: false)
    const badContrib = JSON.parse(origContribTxt);
    badContrib.noBrands = false;
    fs.writeFileSync(contribPathNeg, JSON.stringify(badContrib, null, 2) + '\n', 'utf8');
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', negRoot.batchPath]).status, 0, 'invalid contribution manifest must fail');
    fs.writeFileSync(contribPathNeg, origContribTxt, 'utf8');

    // 6g) meta.water === true must fail for land heritage parks
    const pWater = writeNegBatch('neg-water.json', d => { d.landmarks[0].meta.water = true; });
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pWater]).status, 0, 'meta.water=true must fail');

    // 6h) Batch inside public/data/ must fail
    const badDataBatch = path.join(negRoot.root, 'public/data/bad-batch.json');
    fs.writeFileSync(badDataBatch, JSON.stringify(negRoot.validBatch, null, 2) + '\n', 'utf8');
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', badDataBatch]).status, 0, 'batch inside public/data/ must fail');
    fs.rmSync(badDataBatch);

    // 6i) Oversized coll (>= 1500 chars) must fail
    const pBigColl = writeNegBatch('neg-big-coll.json', d => {
      d.landmarks[0].meta.coll = Array.from({ length: 120 }, (_, k) => [k, k + 0.5, 0, 1, 5.0]);
    });
    assert.notEqual(runRegisterCli(['--check', '--root', negRoot.root, '--batch', pBigColl]).status, 0, 'oversized coll must fail');

    // 6j) Duplicate treeClear[3] comment across two distinct batch landmarks must fail
    const installSecondAsset = (rootDir, secondId, lat, lon) => {
      fs.copyFileSync(showcasePath1, path.join(rootDir, 'public/models/heroes', `${secondId}.glb`));
      const c2 = {
        id: secondId,
        kind: 'landmark',
        name: `Second Park (${secondId})`,
        files: [`models/heroes/${secondId}.glb`],
        license: 'CC-BY-SA-4.0',
        attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
        author: 'yj-yu',
        ownWork: true,
        noBrands: true,
        aiAssisted: true,
        origin: [lon, lat],
        notes: 'Second synthetic test landmark.',
      };
      fs.writeFileSync(path.join(rootDir, 'contributions/assets', `${secondId}.json`), JSON.stringify(c2, null, 2) + '\n', 'utf8');
    };
    const secondId = 'test-heritage-park-two';
    installSecondAsset(negRoot.root, secondId, 36.20111, 129.25333);
    const makeSecondLandmark = (overrides = {}) => ({
      hero: {
        id: secondId,
        name: '시험 문화유산 공원 둘째',
        gu: '경북 시험시',
        lat: 36.20111,
        lon: 129.25333,
        h: 9.8,
        exclusionRadius: 28,
        kr: 1,
        est: 1,
        ...(overrides.hero || {}),
      },
      demY: 44.0,
      meta: {
        id: secondId,
        r: 38,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: `models/heroes/${secondId}.glb`,
        ry: 0,
        coll: [[-6, 6, -8, 0, 9.8]],
        yOff: -0.25,
        ...(overrides.meta || {}),
      },
      treeClear: overrides.treeClear || [36.20111, 129.25333, 35, '지방 랜드마크 시험 문화유산 공원 둘째'],
      i18n: overrides.i18n || {
        '시험 문화유산 공원 둘째': 'Second Test Heritage Park',
        '경북 시험시': 'Test City, Gyeongbuk',
      },
    });

    const pDupTreeComment = writeNegBatch('neg-dup-tree-comment.json', d => {
      d.landmarks.push(makeSecondLandmark({
        treeClear: [36.20111, 129.25333, 35, d.landmarks[0].treeClear[3]],
      }));
    });
    assert.notEqual(
      runRegisterCli(['--check', '--root', negRoot.root, '--batch', pDupTreeComment]).status,
      0,
      'duplicate treeClear[3] across two batch landmarks must fail'
    );

    // 6k) treeClear[3] colliding with unrelated pre-existing circle must fail (both without and with --upsert)
    //     and MUST NEVER delete the unrelated pre-existing circle
    const tcPathNeg = path.join(negRoot.root, 'public/data/landmark-tree-clear.json');
    const tcBeforeCollision = fs.readFileSync(tcPathNeg, 'utf8');
    const pCollideExistingComment = writeNegBatch('neg-tc-collide.json', d => {
      d.landmarks[0].treeClear[3] = '지방 랜드마크 기존 표본 문화재';
    });
    assert.notEqual(
      runRegisterCli(['--root', negRoot.root, '--batch', pCollideExistingComment]).status,
      0,
      'treeClear[3] collision without --upsert must fail'
    );
    assert.notEqual(
      runRegisterCli(['--upsert', '--root', negRoot.root, '--batch', pCollideExistingComment]).status,
      0,
      'treeClear[3] collision with unrelated circle under --upsert must fail'
    );
    assert.equal(
      fs.readFileSync(tcPathNeg, 'utf8'),
      tcBeforeCollision,
      'unrelated pre-existing circle must remain untouched after rejected treeClear[3] collision'
    );

    // Also test an already-registered hero trying to --upsert using a distant unrelated circle's comment
    const pUpsertStealComment = writeNegBatch('neg-upsert-steal-tc.json', d => {
      d.landmarks[0].treeClear[3] = '지방 랜드마크 기존 표본 문화재';
    });
    assert.notEqual(
      runRegisterCli(['--upsert', '--root', synth.root, '--batch', pUpsertStealComment]).status,
      0,
      'upserted hero reusing distant unrelated treeClear[3] comment must fail'
    );

    // 6l) Cross-batch conflicting i18n values for same key must fail (even with --upsert)
    const pI18nConflict = writeNegBatch('neg-i18n-cross.json', d => {
      d.landmarks.push(makeSecondLandmark({
        i18n: {
          '시험 문화유산 공원 둘째': 'Second Test Heritage Park',
          '경북 시험시': 'Conflicting City Name',
        },
      }));
    });
    assert.notEqual(
      runRegisterCli(['--check', '--root', negRoot.root, '--batch', pI18nConflict]).status,
      0,
      'cross-batch conflicting i18n values must fail'
    );
    assert.notEqual(
      runRegisterCli(['--check', '--upsert', '--root', negRoot.root, '--batch', pI18nConflict]).status,
      0,
      'cross-batch conflicting i18n values must fail even with --upsert'
    );

    // 6m) --upsert MUST reject overwriting a pre-existing shared gu key in en.json
    const pOverwriteGu = writeNegBatch('neg-upsert-gu.json', d => {
      d.landmarks[0].hero.gu = '경북 경주시';
      d.landmarks[0].i18n = {
        '시험 문화유산 공원': 'Test Heritage Park',
        '경북 경주시': 'Corrupted Gyeongju Translation',
      };
    });
    assert.notEqual(
      runRegisterCli(['--check', '--upsert', '--root', synth.root, '--batch', pOverwriteGu]).status,
      0,
      '--upsert must reject overwriting pre-existing shared gu key in en.json'
    );

    // 6n) Existing landmark with array exclusionPoly (and undefined exclusionRadius) blocks placement inside polygon even with --min-clearance 0
    {
      const polyRoot = createSyntheticRoot(path.join(tmpDir, 'poly'), showcasePath1);
      const wsPolyPath = path.join(polyRoot.root, 'public/data/world-static.json');
      const wsPoly = JSON.parse(fs.readFileSync(wsPolyPath, 'utf8'));
      // Place an existing hero centered at (36.0000, 129.25333) with NO exclusionRadius and a ~250 m exclusionPoly
      // covering (36.00111, 129.25333) (which is ~123 m north, strictly inside the polygon)
      wsPoly.heroLandmarks.push({
        id: 'existing-poly-site',
        name: '다각형 배제 유적',
        gu: '경북 경주시',
        lat: 36.0000,
        lon: 129.25333,
        h: 8.0,
        exclusionPoly: [
          [35.9980, 129.2505],
          [35.9980, 129.2560],
          [36.0025, 129.2560],
          [36.0025, 129.2505],
        ],
        kr: 1,
        est: 1,
      });
      // Also include a string-encoded exclusionPoly entry (like @GOCHEOK_DOME_FOOTPRINT) to ensure zero crashes
      wsPoly.heroLandmarks.push({
        id: 'existing-string-poly-site',
        name: '문자열 배제 유적',
        gu: '경북 경주시',
        lat: 35.5000,
        lon: 128.5000,
        h: 8.0,
        exclusionPoly: '@TEST_FOOTPRINT_REF',
        kr: 1,
        est: 1,
      });
      fs.writeFileSync(wsPolyPath, JSON.stringify(wsPoly, null, 2) + '\n', 'utf8');
      const polyRes = runRegisterCli(['--check', '--min-clearance', '0', '--root', polyRoot.root, '--batch', polyRoot.batchPath]);
      assert.notEqual(
        polyRes.status,
        0,
        'landmark inside existing array exclusionPoly must be rejected even with --min-clearance 0 and undefined exclusionRadius'
      );
      assert.match(polyRes.stderr, /exclusionPoly/, `expected exclusionPoly error message, got: ${polyRes.stderr}`);
    }

    // 6o) Performance regression: real 1.325 MB public/chunks/manifest.json in custom --root with 250-vertex exclusionPoly must run < 1000 ms
    {
      const perfRoot = createSyntheticRoot(path.join(tmpDir, 'perf-manifest'), showcasePath1);
      fs.mkdirSync(path.join(perfRoot.root, 'public/chunks'), { recursive: true });
      fs.copyFileSync(
        path.join(REPO_ROOT, 'public/chunks/manifest.json'),
        path.join(perfRoot.root, 'public/chunks/manifest.json')
      );
      const wsPerfPath = path.join(perfRoot.root, 'public/data/world-static.json');
      const wsPerf = JSON.parse(fs.readFileSync(wsPerfPath, 'utf8'));
      const poly250 = [];
      for (let k = 0; k < 250; k++) {
        const ang = (k / 250) * Math.PI * 2;
        poly250.push([35.8347 + Math.sin(ang) * 0.001, 129.2190 + Math.cos(ang) * 0.001]);
      }
      wsPerf.heroLandmarks[0].exclusionPoly = poly250;
      fs.writeFileSync(wsPerfPath, JSON.stringify(wsPerf, null, 2) + '\n', 'utf8');

      const t0 = performance.now();
      const perfRes = validateBatches({ rootDir: perfRoot.root, batchPaths: [perfRoot.batchPath] });
      const elapsedMs = performance.now() - t0;
      assert.equal(perfRes.ok, true, `perf validateBatches failed: ${perfRes.errors.join('; ')}`);
      assert.ok(elapsedMs < 1000, `validateBatches with real manifest.json + 250-vertex poly took ${elapsedMs.toFixed(1)} ms (must be < 1000 ms)`);
    }

    // 6p) treeClear bypass regressions (anchor, 1F upsert hijack, 1G sameCoord without --upsert, 1H batch self-clobber)
    {
      // 1) Unanchored treeClear coords far from hero.lat/lon must be rejected
      const pUnanchoredTc = writeNegBatch('neg-tc-unanchored.json', d => {
        d.landmarks[0].treeClear = [37.5551886, 126.9703842, 35, '지방 랜드마크 원거리 이탈 테스트'];
      });
      const unanchoredRes = runRegisterCli(['--check', '--root', negRoot.root, '--batch', pUnanchoredTc]);
      assert.notEqual(unanchoredRes.status, 0, 'unanchored treeClear far from hero.lat/lon must fail');
      assert.match(unanchoredRes.stderr, /from hero/, `expected anchor distance error, got: ${unanchoredRes.stderr}`);

      // 2) Upsert moving treeClear onto distant existing circle (1F) must be rejected without modifying existing circles
      const tcSynthPath = path.join(synth.root, 'public/data/landmark-tree-clear.json');
      const tcSynthBefore = fs.readFileSync(tcSynthPath, 'utf8');
      const pUpsertMoveTc = writeNegBatch('neg-upsert-move-tc-1f.json', d => {
        d.landmarks[0].treeClear = [35.8347, 129.2190, 35, '지방 랜드마크 기존 표본 문화재'];
      });
      const res1f = runRegisterCli(['--upsert', '--root', synth.root, '--batch', pUpsertMoveTc]);
      assert.notEqual(res1f.status, 0, 'upsert moving treeClear onto distant existing circle must fail');
      assert.equal(
        fs.readFileSync(tcSynthPath, 'utf8'),
        tcSynthBefore,
        'existing circles must remain unchanged after rejected 1F upsert'
      );

      // 3) Brand-new landmark with anchored treeClear matching an existing circle ONLY by sameCoord (1G)
      //    must be rejected without --upsert (and with --upsert) while leaving existing circles untouched
      const g1Root = createSyntheticRoot(path.join(tmpDir, 'tc-1g'), showcasePath1);
      const tc1gPath = path.join(g1Root.root, 'public/data/landmark-tree-clear.json');
      const tc1gObj = JSON.parse(fs.readFileSync(tc1gPath, 'utf8'));
      tc1gObj.circles.push([36.00111, 129.25333, 40, '기존 공원 원형 나무제거']);
      fs.writeFileSync(tc1gPath, JSON.stringify(tc1gObj, null, 2), 'utf8');
      const tc1gBefore = fs.readFileSync(tc1gPath, 'utf8');
      const res1gNoUpsert = runRegisterCli(['--root', g1Root.root, '--batch', g1Root.batchPath]);
      assert.notEqual(res1gNoUpsert.status, 0, '1G: new landmark with sameCoord matching existing circle must fail without --upsert');
      assert.match(res1gNoUpsert.stderr, /treeClear collides/, `expected treeClear collision error, got: ${res1gNoUpsert.stderr}`);
      const res1gUpsert = runRegisterCli(['--upsert', '--root', g1Root.root, '--batch', g1Root.batchPath]);
      assert.notEqual(res1gUpsert.status, 0, '1G: new landmark with sameCoord matching existing circle must also fail with --upsert');
      assert.equal(
        fs.readFileSync(tc1gPath, 'utf8'),
        tc1gBefore,
        'existing circles must remain unchanged after rejected 1G sameCoord collision'
      );

      // 4) Two distinct batch landmarks with identical treeClear coords (1H) must be rejected (with and without --upsert)
      const pDupTreeCoord = writeNegBatch('neg-dup-tree-coord-1h.json', d => {
        d.landmarks.push(makeSecondLandmark({
          treeClear: [d.landmarks[0].treeClear[0], d.landmarks[0].treeClear[1], 35, '지방 랜드마크 중복 좌표 둘째'],
        }));
      });
      const res1h = runRegisterCli(['--check', '--root', negRoot.root, '--batch', pDupTreeCoord]);
      assert.notEqual(res1h.status, 0, '1H: two batch landmarks with identical treeClear coords must fail');
      assert.match(res1h.stderr, /within 1e-4 deg/, `expected seenTreeCoords collision error, got: ${res1h.stderr}`);
      const res1hUpsert = runRegisterCli(['--check', '--upsert', '--root', negRoot.root, '--batch', pDupTreeCoord]);
      assert.notEqual(res1hUpsert.status, 0, '1H: two batch landmarks with identical treeClear coords must fail even with --upsert');
    }

    // 6q) i18n --upsert rename bypass regression (2F) + positive own prevHero.name update
    {
      const i18nRoot = createSyntheticRoot(path.join(tmpDir, 'i18n-upsert'), showcasePath1);
      // Seed an extra existing hero "서울역" in world-static.json and en.json
      const wsI18nPath = path.join(i18nRoot.root, 'public/data/world-static.json');
      const enI18nPath = path.join(i18nRoot.root, 'public/i18n/en.json');
      const wsI18n = JSON.parse(fs.readFileSync(wsI18nPath, 'utf8'));
      const enI18n = JSON.parse(fs.readFileSync(enI18nPath, 'utf8'));
      wsI18n.heroLandmarks.push({
        id: 'seoul-station',
        name: '서울역',
        gu: '용산구',
        lat: 37.5551886,
        lon: 126.9703842,
        h: 18.0,
        exclusionRadius: 50,
        kr: 1,
        est: 1,
      });
      enI18n['서울역'] = 'Seoul Station';
      enI18n['용산구'] = 'Yongsan-gu';
      fs.writeFileSync(wsI18nPath, JSON.stringify(wsI18n, null, 2) + '\n', 'utf8');
      fs.writeFileSync(enI18nPath, JSON.stringify(enI18n, null, 2) + '\n', 'utf8');

      // Initial register succeeds
      const initRun = runRegisterCli(['--root', i18nRoot.root]);
      assert.equal(initRun.status, 0, `initial i18nRoot register failed: ${initRun.stderr}`);

      // Negative (2F): renaming upserted hero.name to "서울역" with conflicting translation MUST fail
      const enBeforeHijack = fs.readFileSync(enI18nPath, 'utf8');
      const hijackBatch = JSON.parse(JSON.stringify(i18nRoot.validBatch));
      hijackBatch.landmarks[0].hero.name = '서울역';
      hijackBatch.landmarks[0].i18n = {
        '서울역': 'HIJACKED SEOUL STATION',
        '경북 시험시': 'Test City, Gyeongbuk',
      };
      const hijackPath = path.join(i18nRoot.root, 'scripts/regional-landmarks/batches/hijack-2f.json');
      fs.writeFileSync(hijackPath, JSON.stringify(hijackBatch, null, 2) + '\n', 'utf8');
      const hijackRun = runRegisterCli(['--upsert', '--root', i18nRoot.root, '--batch', hijackPath]);
      assert.notEqual(hijackRun.status, 0, '2F: upserted hero renaming hero.name to existing key must fail');
      assert.equal(fs.readFileSync(enI18nPath, 'utf8'), enBeforeHijack, '2F: en.json must remain untouched on rejected rename');

      // Positive: upserted hero updating the translation of its OWN prevHero.name MUST succeed
      const ownUpdateBatch = JSON.parse(JSON.stringify(i18nRoot.validBatch));
      ownUpdateBatch.landmarks[0].i18n['시험 문화유산 공원'] = 'Updated Test Heritage Park';
      const ownUpdatePath = path.join(i18nRoot.root, 'scripts/regional-landmarks/batches/own-update.json');
      fs.writeFileSync(ownUpdatePath, JSON.stringify(ownUpdateBatch, null, 2) + '\n', 'utf8');
      const ownUpdateRun = runRegisterCli(['--upsert', '--root', i18nRoot.root, '--batch', ownUpdatePath]);
      assert.equal(ownUpdateRun.status, 0, `positive own prevHero.name i18n update failed: ${ownUpdateRun.stderr}`);
      const enAfterOwn = JSON.parse(fs.readFileSync(enI18nPath, 'utf8'));
      assert.equal(enAfterOwn['시험 문화유산 공원'], 'Updated Test Heritage Park');
      assert.equal(enAfterOwn['서울역'], 'Seoul Station');
    }

    // 6r) Programmatic API check on valid batch
    const progVal = validateBatches({ rootDir: negRoot.root, batchPaths: [negRoot.batchPath] });
    assert.equal(progVal.ok, true, `programmatic validateBatches failed: ${progVal.errors.join('; ')}`);
    const progReg = registerBatches({ rootDir: negRoot.root, batchPaths: [negRoot.batchPath], checkOnly: true });
    assert.equal(progReg.ok, true);
    assert.equal(progReg.written, false);

    // Check manifest doc directly on showcase GLB
    const directManifestCheck = checkManifestDoc(
      synth.contrib,
      synth.id,
      `contributions/assets/${synth.id}.json`,
      f => fs.readFileSync(path.join(synth.root, 'public', f))
    );
    assert.deepEqual(directManifestCheck.errors, []);

    // 7. Zero forbidden punctuation (U+2014, U+2013, U+00B7) across all 3 M1 files
    const m1Files = [
      'scripts/lib/heritage-park-kit.mjs',
      'scripts/regional-landmarks/register-batches.mjs',
      'tests/heritage-park-kit.mjs',
    ];
    for (const rel of m1Files) {
      const txt = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      assert.equal(hasAiPunct(txt), false, `${rel} contains forbidden punctuation (U+2014, U+2013, or U+00B7)`);
    }

    console.log(
      `PASS heritage-park-kit: showcase ${stats1.triangles} tris, ${(stats1.bytes / 1024).toFixed(1)} KB, `
      + `${stats1.drawCalls} draw calls, minY=${stats1.minY.toFixed(2)}m, maxY=${stats1.maxY.toFixed(2)}m, `
      + `0 gltf-validator issues, register-batches positive/negative/idempotency all green`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

await runTests();

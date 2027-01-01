#!/usr/bin/env node
// Opaque-box 4-tier E2E test runner for Regional Korea UNESCO & Cultural Heritage Parks.
// Usage:
//   node tests/e2e-regional-heritage-parks/run.mjs --tier 1|2|3|4|all [--root <dir>] [--json]
//   node tests/e2e-regional-heritage-parks/run.mjs --self-test [--json]

import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectHeroGlb } from './lib/inspect.mjs';
import { runTier1 } from './tier1-features.mjs';
import { runTier2 } from './tier2-boundaries.mjs';
import { runTier3 } from './tier3-cross-feature.mjs';
import { runTier4 } from './tier4-scenarios.mjs';
import {
  buildSyntheticGlb,
  createValidFixtureRepo,
  cloneFixtureDir,
  cleanupTempDir,
  readJson,
  writeJson,
} from './lib/fixtures.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

function createContext(rootDir) {
  const root = path.resolve(rootDir);
  const isRealRepo = root === REPO_ROOT;
  const cache = {
    worldStatic: null,
    landmarksMeta: null,
    treeClear: null,
    enJson: null,
    packageJson: null,
    batches: null,
    manifests: new Map(),
    glbs: new Map(),
  };

  const loadJsonFile = relPath => {
    const abs = path.join(root, relPath);
    if (!existsSync(abs)) return { exists: false, raw: '', data: null, error: `missing ${relPath}` };
    try {
      const raw = readFileSync(abs, 'utf8');
      return { exists: true, raw, data: JSON.parse(raw), error: null };
    } catch (err) {
      return { exists: true, raw: '', data: null, error: `invalid JSON in ${relPath}: ${err.message}` };
    }
  };

  return {
    root,
    isRealRepo,
    getWorldStatic() {
      if (!cache.worldStatic) cache.worldStatic = loadJsonFile('public/data/world-static.json');
      return cache.worldStatic;
    },
    getLandmarksMeta() {
      if (!cache.landmarksMeta) cache.landmarksMeta = loadJsonFile('public/data/landmarks-meta.json');
      return cache.landmarksMeta;
    },
    getTreeClear() {
      if (!cache.treeClear) cache.treeClear = loadJsonFile('public/data/landmark-tree-clear.json');
      return cache.treeClear;
    },
    getEnJson() {
      if (!cache.enJson) cache.enJson = loadJsonFile('public/i18n/en.json');
      return cache.enJson;
    },
    getPackageJson() {
      if (!cache.packageJson) cache.packageJson = loadJsonFile('package.json');
      return cache.packageJson;
    },
    getManifest(id) {
      if (!cache.manifests.has(id)) {
        cache.manifests.set(id, loadJsonFile(`contributions/assets/${id}.json`));
      }
      return cache.manifests.get(id);
    },
    async getGlbInspection(relGlb) {
      if (!cache.glbs.has(relGlb)) {
        const abs = path.join(root, 'public', relGlb);
        if (!existsSync(abs)) {
          cache.glbs.set(relGlb, { error: `missing public/${relGlb}`, info: null });
        } else {
          try {
            const info = await inspectHeroGlb(abs);
            cache.glbs.set(relGlb, { error: null, info });
          } catch (err) {
            cache.glbs.set(relGlb, { error: `GLB parse error (${relGlb}): ${err.message}`, info: null });
          }
        }
      }
      return cache.glbs.get(relGlb);
    },
    getBatchManifests() {
      if (!cache.batches) {
        const dir = path.join(root, 'scripts/regional-landmarks/batches');
        const out = [];
        if (existsSync(dir)) {
          for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
            if (!ent.isFile() || !ent.name.endsWith('.json')) continue;
            const relPath = `scripts/regional-landmarks/batches/${ent.name}`;
            const loaded = loadJsonFile(relPath);
            out.push({ file: ent.name, relPath, ...loaded });
          }
        }
        cache.batches = out;
      }
      return cache.batches;
    },
  };
}

const TIER_RUNNERS = {
  1: runTier1,
  2: runTier2,
  3: runTier3,
  4: runTier4,
};

async function executeTiers(rootDir, tiers) {
  const ctx = createContext(rootDir);
  const results = [];
  for (const t of tiers) {
    results.push(await TIER_RUNNERS[t](ctx));
  }
  const totalPassed = results.reduce((s, r) => s + r.passed, 0);
  const totalFailed = results.reduce((s, r) => s + r.failed, 0);
  return { root: ctx.root, isRealRepo: ctx.isRealRepo, results, totalPassed, totalFailed };
}

async function runSelfTest(jsonOut) {
  const tempDirs = [];
  let baseRoot = null;
  const selfReport = { positive: null, rotatedPositive: null, mutations: [], ok: false };

  try {
    baseRoot = await createValidFixtureRepo();
    tempDirs.push(baseRoot);

    // 1. Positive verification: all 4 tiers must pass 100% on valid fixture
    const pos = await executeTiers(baseRoot, [1, 2, 3, 4]);
    const tCounts = Object.fromEntries(pos.results.map(r => [r.tier, { passed: r.passed, failed: r.failed, total: r.checks.length }]));
    const countErrors = [];
    if (tCounts[1].total < 102) countErrors.push(`Tier 1 count ${tCounts[1].total} < 102`);
    if (tCounts[2].total < 85) countErrors.push(`Tier 2 count ${tCounts[2].total} < 85`);
    if (tCounts[3].total < 19) countErrors.push(`Tier 3 count ${tCounts[3].total} < 19`);
    if (tCounts[4].total < 9) countErrors.push(`Tier 4 count ${tCounts[4].total} < 9`);
    if (pos.totalFailed !== 0) {
      const fails = pos.results.flatMap(r => r.checks.filter(c => !c.passed).map(c => `${c.id}: ${c.detail}`));
      countErrors.push(`Positive fixture had ${pos.totalFailed} failures: ${fails.slice(0, 5).join(' | ')}`);
    }

    selfReport.positive = {
      passed: countErrors.length === 0,
      tiers: tCounts,
      totalPassed: pos.totalPassed,
      totalFailed: pos.totalFailed,
      errors: countErrors,
    };

    // 1b. Positive rotational invariance & legitimate structural-word prefixes
    //     (e.g. JinjuseongWall_glow, HwaseongStone_glow, SeungseongyoWater_glow) must pass 100%
    const rotValidDir = cloneFixtureDir(baseRoot, 'positive-rotated-ry');
    tempDirs.push(rotValidDir);
    {
      const elongatedGlb = await buildSyntheticGlb({
        prefix: 'JinjuseongWall',
        minY: -3.2,
        maxY: 12.6,
        spanX: 36.0,
        spanZ: 18.0,
        triBlocks: 104,
        hasWater: false,
        includeGlow: true,
      });
      writeFileSync(path.join(rotValidDir, 'public/models/heroes/jinju-jinjuseong-chokseoknu.glb'), elongatedGlb);
      const stonePrefixGlb = await buildSyntheticGlb({
        prefix: 'HwaseongStone',
        minY: -3.2,
        maxY: 11.6,
        hasWater: true,
        includeGlow: true,
      });
      writeFileSync(path.join(rotValidDir, 'public/models/heroes/hwaseong-yunggeolleung.glb'), stonePrefixGlb);
      const waterPrefixGlb = await buildSyntheticGlb({
        prefix: 'SeungseongyoWater',
        minY: -3.2,
        maxY: 11.4,
        hasWater: true,
        includeGlow: true,
      });
      writeFileSync(path.join(rotValidDir, 'public/models/heroes/suncheon-seonamsa-seungseongyo.glb'), waterPrefixGlb);
      const lmPath = path.join(rotValidDir, 'public/data/landmarks-meta.json');
      const lm = readJson(lmPath);
      const entry = lm.meta.find(x => x.id === 'jinju-jinjuseong-chokseoknu');
      entry.r = 21;
      entry.ry = Math.PI / 2;
      entry.coll = [[-12, 12, -2, 2, 12.6]];
      writeJson(lmPath, lm, true);

      const rotPos = await executeTiers(rotValidDir, [1, 2, 3, 4]);
      const rotFails = rotPos.results.flatMap(r => r.checks.filter(c => !c.passed).map(c => `${c.id}: ${c.detail}`));
      selfReport.rotatedPositive = {
        passed: rotPos.totalFailed === 0,
        totalPassed: rotPos.totalPassed,
        totalFailed: rotPos.totalFailed,
        errors: rotFails.slice(0, 5),
      };
    }

    // 2. Targeted negative mutation matrix (40 cases across Tiers 1-4)
    const mutations = [
      {
        name: 'T1.1-missing-hero',
        tier: 1,
        expectFailId: 'T1.1:gyeongju-yangdong-village:hero-registration',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/world-static.json');
          const ws = readJson(p);
          ws.heroLandmarks = ws.heroLandmarks.filter(h => h.id !== 'gyeongju-yangdong-village');
          writeJson(p, ws);
        },
      },
      {
        name: 'T1.2-bad-dem-elevation',
        tier: 1,
        expectFailId: 'T1.2:goryeong-jisan-tumuli:dem-elevation',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/world-static.json');
          const ws = readJson(p);
          ws.landmarkDemY['goryeong-jisan-tumuli'] = 9999;
          writeJson(p, ws);
        },
      },
      {
        name: 'T1.3-far-true-meta',
        tier: 1,
        expectFailId: 'T1.3:haman-marisan-tumuli:meta-registration',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'haman-marisan-tumuli');
          m.far = true;
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T1.4-swapped-origin-lat-lon',
        tier: 1,
        expectFailId: 'T1.4:jinju-jinjuseong-chokseoknu:cc0-manifest',
        mutate: async dir => {
          const p = path.join(dir, 'contributions/assets/jinju-jinjuseong-chokseoknu.json');
          const doc = readJson(p);
          doc.origin = [doc.origin[1], doc.origin[0]];
          writeJson(p, doc);
        },
      },
      {
        name: 'T1.5-missing-i18n',
        tier: 1,
        expectFailId: 'T1.5:suncheon-seonamsa-seungseongyo:glb-validator-and-i18n',
        mutate: async dir => {
          const p = path.join(dir, 'public/i18n/en.json');
          const en = readJson(p);
          delete en['순천 선암사 승선교와 강선루 계곡공원'];
          writeJson(p, en);
        },
      },
      {
        name: 'T1.5-glb-validator-non-unit-normal',
        tier: 1,
        expectFailId: 'T1.5:haenam-daeheungsa-daeungbojeon:glb-validator-and-i18n',
        mutate: async dir => {
          const badGlb = await buildSyntheticGlb({
            prefix: 'HaenamBadNorm',
            minY: -3.2,
            maxY: 13.4,
            corruptNormal: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/haenam-daeheungsa-daeungbojeon.glb'), badGlb);
        },
      },
      {
        name: 'T1.6-bare-low-poly-box',
        tier: 1,
        expectFailId: 'T1.6:damyang-soswaewon:heritage-park-richness',
        mutate: async dir => {
          const bare = await buildSyntheticGlb({
            prefix: 'DamyangBare',
            minY: -1.0,
            maxY: 8.8,
            spanX: 8.0,
            spanZ: 8.0,
            triBlocks: 1,
            hasWater: true,
            includeGlow: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/damyang-soswaewon.glb'), bare);
        },
      },
      {
        name: 'T2.1-excessive-draw-calls',
        tier: 2,
        expectFailId: 'T2.1:gochang-dolmen-park:landmark-budgets',
        mutate: async dir => {
          const heavy = await buildSyntheticGlb({
            prefix: 'GochangDraws',
            minY: -3.2,
            maxY: 8.2,
            extraDrawCalls: 7,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/gochang-dolmen-park.glb'), heavy);
        },
      },
      {
        name: 'T2.2-height-mismatch',
        tier: 2,
        expectFailId: 'T2.2:buyeo-gungnamji-poryongjeong:grounding-skirt-height',
        mutate: async dir => {
          const tall = await buildSyntheticGlb({
            prefix: 'BuyeoTall',
            minY: -3.2,
            maxY: 14.0,
            hasWater: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/buyeo-gungnamji-poryongjeong.glb'), tall);
        },
      },
      {
        name: 'T2.3-missing-tree-clear',
        tier: 2,
        expectFailId: 'T2.3:gongju-muryeong-royal-tombs:culling-and-tree-clear',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmark-tree-clear.json');
          const tc = readJson(p);
          tc.circles = tc.circles.filter(c => !String(c[3] || '').includes('무령왕릉'));
          writeJson(p, tc);
        },
      },
      {
        name: 'T2.4-giant-unwalkable-coll',
        tier: 2,
        expectFailId: 'T2.4:nonsan-donamseowon:walkable-collision',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'nonsan-donamseowon');
          m.coll = [[-13.8, 13.8, -11.8, 11.8, 11.0]];
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T2.5-spatial-overlap-under-450m',
        tier: 2,
        expectFailId: 'T2.5:danyang-dodamsambong:dedup-spatial-hygiene',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/world-static.json');
          const ws = readJson(p);
          const h = ws.heroLandmarks.find(x => x.id === 'danyang-dodamsambong');
          const peer = ws.heroLandmarks.find(x => x.id === 'yeongwol-jangneung');
          h.lat = peer.lat + 0.0005;
          h.lon = peer.lon + 0.0005;
          writeJson(p, ws);
        },
      },
      {
        name: 'T2.5-forbidden-em-dash',
        tier: 2,
        expectFailId: 'T2.5:ganghwa-bugeunri-dolmen:dedup-spatial-hygiene',
        mutate: async dir => {
          const p = path.join(dir, 'contributions/assets/ganghwa-bugeunri-dolmen.json');
          const doc = readJson(p);
          doc.notes = 'Bad punctuation \u2014 injected.';
          writeJson(p, doc);
        },
      },
      {
        name: 'T3.01-multiline-landmarks-meta',
        tier: 3,
        expectFailId: 'T3.01:landmarks-meta-one-line',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          writeJson(p, lm, false);
        },
      },
      {
        name: 'T3.04-mars-collision-overwrite',
        tier: 3,
        expectFailId: 'T3.04:i18n-json-clean',
        mutate: async dir => {
          const p = path.join(dir, 'public/i18n/en.json');
          const en = readJson(p);
          en['화성'] = 'Hwaseong';
          writeJson(p, en);
        },
      },
      {
        name: 'T3.05-unauthorized-public-data-json',
        tier: 3,
        expectFailId: 'T3.05:public-data-allowlist',
        mutate: async dir => {
          writeJson(path.join(dir, 'public/data/unauthorized-extra-batch.json'), { bad: true });
        },
      },
      {
        name: 'T3.06-deleted-baseline-landmark',
        tier: 3,
        expectFailId: 'T3.06:baseline-26-recent-preserved',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/world-static.json');
          const ws = readJson(p);
          ws.heroLandmarks = ws.heroLandmarks.filter(h => h.id !== 'gyeongju-donggung-wolji');
          writeJson(p, ws);
        },
      },
      {
        name: 'T4.S3-emissive-matte-leak',
        tier: 4,
        expectFailId: 'T4.S3:day-sunset-night-illumination',
        mutate: async dir => {
          const bad = await buildSyntheticGlb({
            prefix: 'HwaseongGlowAll',
            minY: -3.2,
            maxY: 11.6,
            hasWater: false,
            matteEmissive: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/hwaseong-yunggeolleung.glb'), bad);
        },
      },
      {
        name: 'T4.S4-sloped-site-missing-skirt',
        tier: 4,
        expectFailId: 'T4.S4:sloped-terrain-walkability',
        mutate: async dir => {
          const flat = await buildSyntheticGlb({
            prefix: 'YeongwolFlat',
            minY: 0.0,
            maxY: 11.8,
            hasWater: false,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/yeongwol-jangneung.glb'), flat);
        },
      },
      {
        name: 'T4.S6-water-site-missing-water-bucket',
        tier: 4,
        expectFailId: 'T4.S6:water-and-classical-garden-aesthetics',
        mutate: async dir => {
          const dry = await buildSyntheticGlb({
            prefix: 'BuyeoDry',
            minY: -3.2,
            maxY: 9.4,
            hasWater: false,
            includeGlow: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/buyeo-gungnamji-poryongjeong.glb'), dry);
        },
      },
      {
        name: 'T3.16-private-path-and-brand-leak',
        tier: 3,
        expectFailId: 'T3.16:no-brand-hints-or-secrets',
        mutate: async dir => {
          const p = path.join(dir, 'contributions/assets/daegu-dodongseowon.json');
          const doc = readJson(p);
          doc.notes = 'Generated in /home/devuser/secret with starbucks reference.';
          writeJson(p, doc);
        },
      },
      {
        name: 'T4.S7-forbidden-parallel-road-diff',
        tier: 4,
        expectFailId: 'T4.S7:parallel-work-non-interference',
        mutate: async dir => {
          writeJson(path.join(dir, '.mock-git-diff.json'), {
            diffFiles: ['scripts/build-hd-roads.mjs'],
            stagedFiles: [],
          });
        },
      },
      {
        name: 'T4.S8-heritage-js-added-to-src',
        tier: 4,
        expectFailId: 'T4.S8:bundle-and-boot-performance-contract',
        mutate: async dir => {
          writeFileSync(path.join(dir, 'src/jeju-seongeup.js'), 'export const id = "jeju-seongeup-folk-village";\n');
        },
      },
      {
        name: 'T4.S9-missing-test-oss-wiring',
        tier: 4,
        expectFailId: 'T4.S9:oss-regression-test-wiring',
        mutate: async dir => {
          const p = path.join(dir, 'package.json');
          const pkg = readJson(p);
          pkg.scripts['test:oss'] = 'node tests/community-oss.mjs && node tests/data-contracts.mjs';
          writeJson(p, pkg);
        },
      },
      {
        name: 'T1.5-hangul-jamo-leak',
        tier: 1,
        expectFailId: 'T1.5:jeju-seongeup-folk-village:glb-validator-and-i18n',
        mutate: async dir => {
          const p = path.join(dir, 'public/i18n/en.json');
          const en = readJson(p);
          en['제주 서귀포시'] = 'Seogwipo, Jeju \u3131\u314e';
          writeJson(p, en);
        },
      },
      {
        name: 'T2.3-undercut-meta-r',
        tier: 2,
        expectFailId: 'T2.3:gochang-dolmen-park:culling-and-tree-clear',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'gochang-dolmen-park');
          m.r = 18;
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T2.3-tiny-tree-clear-radius',
        tier: 2,
        expectFailId: 'T2.3:yeongwol-jangneung:culling-and-tree-clear',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmark-tree-clear.json');
          const tc = readJson(p);
          const c = tc.circles.find(x => String(x[3] || '').includes('장릉'));
          if (c) c[2] = 0.1;
          writeJson(p, tc);
        },
      },
      {
        name: 'T3.19-deleted-upstream-gyeongpodae',
        tier: 3,
        expectFailId: 'T3.19:upstream-gyeongpodae-preserved',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/world-static.json');
          const ws = readJson(p);
          ws.heroLandmarks = ws.heroLandmarks.filter(h => h.id !== 'gangneung-gyeongpodae');
          writeJson(p, ws);
        },
      },
      {
        name: 'T2.4-displaced-coll-outside-glb',
        tier: 2,
        expectFailId: 'T2.4:daegu-dodongseowon:walkable-collision',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'daegu-dodongseowon');
          m.coll = [[100, 110, 100, 110, 10]];
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T2.4-decoy-inflated-rotated-coll',
        tier: 2,
        expectFailId: 'T2.4:hwaseong-yunggeolleung:walkable-collision',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'hwaseong-yunggeolleung');
          m.coll = [[-13.5, 13.5, -11.5, 11.5, 10.0, Math.PI / 4], [900, 900.2, 900, 900.2, 2.0, 0]];
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T2.5-json-escaped-middle-dot-in-batch',
        tier: 2,
        expectFailId: 'T2.5:gyeongju-yangdong-village:dedup-spatial-hygiene',
        mutate: async dir => {
          const p = path.join(dir, 'scripts/regional-landmarks/batches/regional-m2-heritage.json');
          const raw = readFileSync(p, 'utf8');
          writeFileSync(p, raw.replace('Gyeongju Yangdong', 'Gyeongju\\u00b7Yangdong'));
        },
      },
      {
        name: 'T3.12-json-escaped-middle-dot-in-batch',
        tier: 3,
        expectFailId: 'T3.12:register-batches-check',
        mutate: async dir => {
          const p = path.join(dir, 'scripts/regional-landmarks/batches/regional-m2-heritage.json');
          const raw = readFileSync(p, 'utf8');
          writeFileSync(p, raw.replace('Gyeongju Yangdong', 'Gyeongju\\u00b7Yangdong'));
        },
      },
      {
        name: 'T4.S3-emissive-structural-roof',
        tier: 4,
        expectFailId: 'T4.S3:day-sunset-night-illumination',
        mutate: async dir => {
          const bad = await buildSyntheticGlb({
            prefix: 'DaeguHall',
            minY: -3.2,
            maxY: 11.4,
            hasWater: false,
            includeGlow: true,
            emissiveRoof: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/daegu-dodongseowon.glb'), bad);
        },
      },
      {
        name: 'T4.S4-rotated-unwalkable-thin-bars',
        tier: 4,
        expectFailId: 'T4.S4:sloped-terrain-walkability',
        mutate: async dir => {
          const elongated = await buildSyntheticGlb({
            prefix: 'JinjuBarsRotated',
            minY: -3.2,
            maxY: 12.6,
            spanX: 40.0,
            spanZ: 18.0,
            triBlocks: 104,
            hasWater: true,
            includeGlow: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/jinju-jinjuseong-chokseoknu.glb'), elongated);
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'jinju-jinjuseong-chokseoknu');
          m.r = 25;
          m.ry = Math.PI / 2;
          const bars = [];
          for (let k = 0; k < 50; k++) {
            const bx0 = Number((-20 + k * 0.8).toFixed(1));
            const bx1 = Number((bx0 + 0.5).toFixed(1));
            bars.push([bx0, bx1, -9, 9, 12.6]);
          }
          m.coll = bars;
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T4.S7-committed-agents-in-diff',
        tier: 4,
        expectFailId: 'T4.S7:parallel-work-non-interference',
        mutate: async dir => {
          writeJson(path.join(dir, '.mock-git-diff.json'), {
            diffFiles: ['.agents/teamwork/PROJECT.md'],
            stagedFiles: [],
          });
        },
      },
      {
        name: 'T4.S9-pre-integration-flag-in-test-oss',
        tier: 4,
        expectFailId: 'T4.S9:oss-regression-test-wiring',
        mutate: async dir => {
          const p = path.join(dir, 'package.json');
          const pkg = readJson(p);
          pkg.scripts['test:oss'] = pkg.scripts['test:oss'].replace(
            'node tests/regional-m4-heritage.mjs',
            'node tests/regional-m4-heritage.mjs --pre-integration'
          );
          writeJson(p, pkg);
        },
      },
      {
        name: 'T2.4-overhanging-coll-box',
        tier: 2,
        expectFailId: 'T2.4:daegu-dodongseowon:walkable-collision',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'daegu-dodongseowon');
          m.coll = [[-5, 5, -4, 4, 11.5], [10.0, 19.0, -4.0, 4.0, 6.0]];
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T2.4-exact-85pct-coll-boundary',
        tier: 2,
        expectFailId: 'T2.4:hwaseong-yunggeolleung:walkable-collision',
        mutate: async dir => {
          const p = path.join(dir, 'public/data/landmarks-meta.json');
          const lm = readJson(p);
          const m = lm.meta.find(x => x.id === 'hwaseong-yunggeolleung');
          m.coll = [[-14, 14, -10.2, 10.2, 10.0, 0]];
          writeJson(p, lm, true);
        },
      },
      {
        name: 'T4.S6-dry-water-site-prefix-spoof',
        tier: 4,
        expectFailId: 'T4.S6:water-and-classical-garden-aesthetics',
        mutate: async dir => {
          const drySpoof = await buildSyntheticGlb({
            prefix: 'BuyeoWater',
            minY: -3.2,
            maxY: 9.4,
            hasWater: false,
            includeGlow: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/buyeo-gungnamji-poryongjeong.glb'), drySpoof);
        },
      },
      {
        name: 'T4.S6-matte-water-bucket-roughness-095',
        tier: 4,
        expectFailId: 'T4.S6:water-and-classical-garden-aesthetics',
        mutate: async dir => {
          const matteWater = await buildSyntheticGlb({
            prefix: 'BuyeoPond',
            minY: -3.2,
            maxY: 9.4,
            hasWater: true,
            waterRoughness: 0.95,
            includeGlow: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/buyeo-gungnamji-poryongjeong.glb'), matteWater);
        },
      },
      {
        name: 'T4.S3-non-emissive-glow-named-panel',
        tier: 4,
        expectFailId: 'T4.S3:day-sunset-night-illumination',
        mutate: async dir => {
          const glowPanel = await buildSyntheticGlb({
            prefix: 'BuyeoPond',
            panelPrefix: 'BuyeoGlow',
            minY: -3.2,
            maxY: 9.4,
            hasWater: true,
            includeGlow: true,
          });
          writeFileSync(path.join(dir, 'public/models/heroes/buyeo-gungnamji-poryongjeong.glb'), glowPanel);
        },
      },
    ];

    for (const m of mutations) {
      const mutDir = cloneFixtureDir(baseRoot, m.name);
      tempDirs.push(mutDir);
      await m.mutate(mutDir);
      const res = await executeTiers(mutDir, [m.tier]);
      const targetCheck = res.results[0].checks.find(c => c.id === m.expectFailId);
      const caught = Boolean(targetCheck && !targetCheck.passed);
      selfReport.mutations.push({
        name: m.name,
        tier: m.tier,
        expectFailId: m.expectFailId,
        caught,
        detail: targetCheck ? targetCheck.detail : `check id "${m.expectFailId}" not found`,
      });
    }

    const allMutCaught = selfReport.mutations.every(m => m.caught);
    selfReport.ok = selfReport.positive.passed && selfReport.rotatedPositive.passed && allMutCaught;
  } finally {
    for (const d of tempDirs) cleanupTempDir(d);
  }

  if (jsonOut) {
    console.log(JSON.stringify(selfReport, null, 2));
  } else {
    const p = selfReport.positive;
    console.log(`[self-test] Positive fixture: ${p.passed ? 'PASS' : 'FAIL'} (${p.totalPassed}/${p.totalPassed + p.totalFailed})`);
    console.log(`  Tier 1: ${p.tiers[1].passed}/${p.tiers[1].total}`);
    console.log(`  Tier 2: ${p.tiers[2].passed}/${p.tiers[2].total}`);
    console.log(`  Tier 3: ${p.tiers[3].passed}/${p.tiers[3].total}`);
    console.log(`  Tier 4: ${p.tiers[4].passed}/${p.tiers[4].total}`);
    if (p.errors.length > 0) {
      for (const e of p.errors) console.error(`  [ERR] ${e}`);
    }
    const rp = selfReport.rotatedPositive;
    console.log(`[self-test] Rotated valid park (meta.ry=pi/2): ${rp.passed ? 'PASS' : 'FAIL'} (${rp.totalPassed}/${rp.totalPassed + rp.totalFailed})`);
    if (rp.errors.length > 0) {
      for (const e of rp.errors) console.error(`  [ERR] ${e}`);
    }
    const caughtCount = selfReport.mutations.filter(m => m.caught).length;
    console.log(`[self-test] Negative mutations caught: ${caughtCount}/${selfReport.mutations.length}`);
    for (const m of selfReport.mutations) {
      const tag = m.caught ? 'PASS' : 'FAIL';
      console.log(`  [${tag}] ${m.name} -> ${m.expectFailId} (${m.detail})`);
    }
  }

  if (!selfReport.ok) process.exit(1);
}

function parseArgs(argv) {
  const args = { tier: 'all', root: REPO_ROOT, json: false, selfTest: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--self-test') {
      args.selfTest = true;
    } else if (a === '--json') {
      args.json = true;
    } else if (a === '--tier') {
      const val = argv[i + 1];
      if (!val || val.startsWith('-')) {
        console.error(`Missing or invalid value for --tier${val ? `: "${val}"` : ''}`);
        process.exit(2);
      }
      args.tier = argv[++i];
    } else if (a === '--root') {
      const val = argv[i + 1];
      if (!val || val.startsWith('-')) {
        console.error(`Missing or invalid value for --root${val ? `: "${val}"` : ''}`);
        process.exit(2);
      }
      args.root = argv[++i];
    } else {
      console.error(`Unknown argument: ${a}`);
      process.exit(2);
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    await runSelfTest(args.json);
    return;
  }

  let tiers;
  if (args.tier === 'all') {
    tiers = [1, 2, 3, 4];
  } else if (['1', '2', '3', '4'].includes(String(args.tier))) {
    tiers = [Number(args.tier)];
  } else {
    console.error(`Invalid --tier "${args.tier}" (expected 1, 2, 3, 4, or all)`);
    process.exit(2);
  }

  const resolvedRoot = path.resolve(args.root);
  if (!existsSync(resolvedRoot)) {
    console.error(`Invalid --root: path does not exist: ${resolvedRoot}`);
    process.exit(2);
  }
  let rootStat;
  try {
    rootStat = statSync(resolvedRoot);
  } catch (err) {
    console.error(`Invalid --root: cannot stat ${resolvedRoot}: ${err.message}`);
    process.exit(2);
  }
  if (!rootStat.isDirectory()) {
    console.error(`Invalid --root: path is not a directory: ${resolvedRoot}`);
    process.exit(2);
  }

  const out = await executeTiers(resolvedRoot, tiers);
  if (args.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    for (const r of out.results) {
      console.log(`[Tier ${r.tier}] ${r.passed}/${r.checks.length} passed, ${r.failed} failed`);
      for (const c of r.checks) {
        if (!c.passed) console.log(`  [FAIL] ${c.id}: ${c.detail}`);
      }
    }
    console.log(`[TOTAL] ${out.totalPassed}/${out.totalPassed + out.totalFailed} passed, ${out.totalFailed} failed (root: ${out.root})`);
  }

  if (out.totalFailed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

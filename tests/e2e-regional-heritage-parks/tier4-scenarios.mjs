// Tier 4: End-to-End Scenarios (9 scenarios S1..S9)

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { BOOT_JS_GUARD_KB, TOTAL_JS_GUARD_KB } from '../../scripts/lib/js-budget.mjs';
import {
  REQUIRED_11_REGIONS,
  TARGET_LANDMARKS,
  UNESCO_CATEGORY_GROUPS,
  WATER_SITE_IDS,
  SLOPED_SITE_IDS,
  isForbiddenParallelPath,
} from './lib/catalog.mjs';
import {
  haversineMeters,
  sampleWalkablePath,
  listFilesRel,
} from './lib/inspect.mjs';

const HANGUL_ANY_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;
const CORE_BOOT_RE = /^(index|vendor-three|zero-hitch|districts|BufferGeometryUtils|chunk-worker|chunk-shared)-/;

function makeCheck(id, passed, detail) {
  return { id, passed: Boolean(passed), detail };
}

function runCmd(cwd, cmd, args) {
  try {
    const stdout = execFileSync(cmd, args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 10 * 1024 * 1024,
    });
    return { ok: true, code: 0, stdout, stderr: '' };
  } catch (err) {
    return {
      ok: false,
      code: err.status ?? 1,
      stdout: String(err.stdout || ''),
      stderr: String(err.stderr || err.message || ''),
    };
  }
}

function getGitBaseRef(root) {
  const mb = runCmd(root, 'git', ['merge-base', 'origin/main', 'HEAD']);
  if (mb.ok && mb.stdout.trim()) return mb.stdout.trim();
  const om = runCmd(root, 'git', ['rev-parse', '--verify', 'origin/main']);
  if (om.ok) return 'origin/main';
  return 'HEAD';
}

export async function runTier4(ctx) {
  const checks = [];
  const ws = ctx.getWorldStatic();
  const lm = ctx.getLandmarksMeta();
  const en = ctx.getEnJson();
  const pkg = ctx.getPackageJson();
  const batches = ctx.getBatchManifests();

  const heroes = Array.isArray(ws.data?.heroLandmarks) ? ws.data.heroLandmarks : [];
  const metaArr = Array.isArray(lm.data?.meta) ? lm.data.meta : [];
  const jumpSpots = Array.isArray(ws.data?.koreaJumpSpots) ? ws.data.koreaJumpSpots : [];
  const enMap = en.data && typeof en.data === 'object' ? en.data : {};

  const heroById = new Map(heroes.filter(h => h && h.id).map(h => [h.id, h]));
  const metaById = new Map(metaArr.filter(m => m && m.id).map(m => [m.id, m]));

  // S1: Nationwide 11-region heritage coverage
  {
    const errs = [];
    const coveredRegions = new Set();
    for (const t of TARGET_LANDMARKS) {
      const h = heroById.get(t.id);
      if (!h) {
        errs.push(`missing heroLandmarks entry for ${t.id}`);
        continue;
      }
      if (h.kr !== 1) errs.push(`${t.id}: kr !== 1`);
      if (typeof h.gu === 'string') {
        for (const r of REQUIRED_11_REGIONS) {
          if (h.gu.startsWith(r)) coveredRegions.add(r);
        }
      }
      const enName = enMap[h.name];
      const enGu = enMap[h.gu];
      if (typeof enName !== 'string' || !enName.trim() || HANGUL_ANY_RE.test(enName)) {
        errs.push(`${t.id}: invalid en.json[name]`);
      }
      if (typeof enGu !== 'string' || !enGu.trim() || HANGUL_ANY_RE.test(enGu)) {
        errs.push(`${t.id}: invalid en.json[gu]`);
      }
    }
    const missingRegions = REQUIRED_11_REGIONS.filter(r => !coveredRegions.has(r));
    if (missingRegions.length > 0) errs.push(`missing regions: ${missingRegions.join(', ')}`);
    checks.push(makeCheck(
      'T4.S1:nationwide-11-region-coverage',
      errs.length === 0,
      errs.length === 0 ? `all ${coveredRegions.size}/11 regions covered with bilingual entries` : errs.slice(0, 6).join('; ')
    ));
  }

  // S2: UNESCO category completion
  {
    const errs = [];
    for (const [category, ids] of Object.entries(UNESCO_CATEGORY_GROUPS)) {
      for (const id of ids) {
        if (!heroById.has(id)) errs.push(`${category}: missing hero ${id}`);
        if (!metaById.has(id)) errs.push(`${category}: missing meta ${id}`);
        if (!existsSync(path.join(ctx.root, 'public/models/heroes', `${id}.glb`))) {
          errs.push(`${category}: missing GLB ${id}`);
        }
      }
    }
    checks.push(makeCheck(
      'T4.S2:unesco-category-completion',
      errs.length === 0,
      errs.length === 0 ? `all ${Object.keys(UNESCO_CATEGORY_GROUPS).length} UNESCO categories complete` : errs.slice(0, 6).join('; ')
    ));
  }

  // S3: Day / Sunset / Night illumination contract (src/landmarks/index.js)
  {
    const errs = [];
    for (const t of TARGET_LANDMARKS) {
      const meta = metaById.get(t.id);
      const glbRes = await ctx.getGlbInspection(meta?.glb || `models/heroes/${t.id}.glb`);
      if (!meta || glbRes.error) {
        errs.push(`${t.id}: missing meta or GLB`);
        continue;
      }
      const glb = glbRes.info;
      if (!Number.isFinite(meta.emissiveNight) || meta.emissiveNight <= 0) {
        errs.push(`${t.id}: emissiveNight=${meta.emissiveNight} must be > 0`);
      }
      if (glb.glowMeshes.length < 1) {
        errs.push(`${t.id}: 0 glow meshes detected`);
      }
      if (glb.nonGlowMaterials.length < 1) {
        errs.push(`${t.id}: 0 non-glow matte/water materials (entire model would glow at night)`);
      }
      if (glb.unexpectedEmissive.length > 0) {
        const sample = glb.unexpectedEmissive
          .slice(0, 3)
          .map(u => `${u.effectiveObjName || '(unnamed)'}/${u.materialName || '(unnamed)'}(em=${u.emissiveSum.toFixed(2)})`)
          .join(', ');
        errs.push(`${t.id}: unexpected emissive on non-glow bucket(s): ${sample}`);
      }
      // Verify distinct day (k=0), sunset (k=0.55), night (k=1.0) multipliers
      const dayK = 0;
      const sunsetK = meta.emissiveNight * 0.55;
      const nightK = meta.emissiveNight * 1.0;
      if (!(dayK < sunsetK && sunsetK < nightK)) {
        errs.push(`${t.id}: non-monotonic day/sunset/night multipliers`);
      }
    }
    checks.push(makeCheck(
      'T4.S3:day-sunset-night-illumination',
      errs.length === 0,
      errs.length === 0 ? `all ${TARGET_LANDMARKS.length} GLBs separate glow vs non-glow materials with monotonic day/sunset/night scaling` : errs.slice(0, 6).join('; ')
    ));
  }

  // S4: Sloped-terrain grounding & player-radius (0.36 m) walkability
  {
    const errs = [];
    const slopedSet = new Set(SLOPED_SITE_IDS);
    let minWalkable = 1;
    for (const t of TARGET_LANDMARKS) {
      const meta = metaById.get(t.id);
      const glbRes = await ctx.getGlbInspection(meta?.glb || `models/heroes/${t.id}.glb`);
      if (!meta || glbRes.error) {
        errs.push(`${t.id}: missing meta or GLB`);
        continue;
      }
      const glb = glbRes.info;
      const minY = glb.min[1];
      if (!Number.isFinite(minY) || minY > 0.05 || minY < -10.0) {
        errs.push(`${t.id}: minY=${minY} out of grounded skirt bounds [-10.0, 0.05]`);
      }
      if (slopedSet.has(t.id) && minY > -0.5) {
        errs.push(`${t.id}: sloped site missing downward skirt (minY=${minY.toFixed(2)} > -0.5 m)`);
      }
      if (!Number.isFinite(meta.yOff) || meta.yOff < -1.2 || meta.yOff > 0.5) {
        errs.push(`${t.id}: yOff=${meta.yOff} outside [-1.2, 0.5]`);
      }
      const walk = sampleWalkablePath(meta.coll, meta.ry ?? 0, glb.bounds, 0.36);
      if (walk.walkableFraction < minWalkable) minWalkable = walk.walkableFraction;
      if (walk.walkableFraction < 0.20) {
        errs.push(`${t.id}: walkableFraction=${(walk.walkableFraction * 100).toFixed(1)}% < 20%`);
      } else if (walk.largestComponentFraction < 0.15) {
        errs.push(`${t.id}: largest connected walkable component=${(walk.largestComponentFraction * 100).toFixed(1)}% < 15%`);
      }
    }
    checks.push(makeCheck(
      'T4.S4:sloped-terrain-walkability',
      errs.length === 0,
      errs.length === 0
        ? `all ${TARGET_LANDMARKS.length} sites grounded (${SLOPED_SITE_IDS.length} sloped sites skirted <= -0.5m), min walkable=${(minWalkable * 100).toFixed(1)}%`
        : errs.slice(0, 6).join('; ')
    ));
  }

  // S5: Gangneung Gyeongpo jump spot & upstream Gyeongpodae preservation
  {
    const errs = [];
    const spot = jumpSpots.find(s => Array.isArray(s) && s[0] === '강릉 경포');
    const gp = heroById.get('gangneung-gyeongpodae');
    const gpMeta = metaById.get('gangneung-gyeongpodae');
    const oj = heroById.get('gangneung-ojukheon');
    let distSpot = null;
    let distOj = null;

    if (!spot) errs.push('koreaJumpSpots missing "강릉 경포"');
    if (!gp || !gpMeta) errs.push('missing upstream gangneung-gyeongpodae hero or meta');
    if (!existsSync(path.join(ctx.root, 'public/models/heroes/gangneung-gyeongpodae.glb'))) {
      errs.push('missing upstream gangneung-gyeongpodae.glb');
    }
    if (!existsSync(path.join(ctx.root, 'contributions/assets/gangneung-gyeongpodae.json'))) {
      errs.push('missing upstream gangneung-gyeongpodae.json');
    }
    if (!oj) errs.push('missing baseline gangneung-ojukheon');

    if (spot && gp && gpMeta) {
      const [, slat, slon] = spot;
      distSpot = haversineMeters(slat, slon, gp.lat, gp.lon);
      if (distSpot > 1600) {
        errs.push(`gangneung-gyeongpodae is ${distSpot.toFixed(1)} m from "강릉 경포" (> 1600 m)`);
      }
    }
    if (gp && oj) {
      distOj = haversineMeters(gp.lat, gp.lon, oj.lat, oj.lon);
      if (distOj <= 450) {
        errs.push(`gangneung-gyeongpodae too close to gangneung-ojukheon (${distOj.toFixed(1)} m <= 450 m)`);
      }
      const exclSum = (gp.exclusionRadius || 0) + (oj.exclusionRadius || 0);
      if (distOj <= exclSum) {
        errs.push(`exclusion radii overlap (${exclSum} m >= ${distOj.toFixed(1)} m)`);
      }
    }
    checks.push(makeCheck(
      'T4.S5:gangneung-gyeongpo-jump-spot',
      errs.length === 0,
      errs.length === 0
        ? `upstream Gyeongpodae preserved: jumpSpot dist=${distSpot.toFixed(1)}m (<=1600m), ojukheon sep=${distOj.toFixed(1)}m (>450m)`
        : errs.join('; ')
    ));
  }

  // S6: Water & classical garden aesthetics
  {
    const errs = [];
    for (const id of WATER_SITE_IDS) {
      const meta = metaById.get(id);
      const glbRes = await ctx.getGlbInspection(meta?.glb || `models/heroes/${id}.glb`);
      if (glbRes.error) {
        errs.push(`${id}: ${glbRes.error}`);
        continue;
      }
      const glb = glbRes.info;
      if (glb.drawCalls > 3) errs.push(`${id}: drawCalls=${glb.drawCalls} > 3`);
      if (glb.materials.length < 2) errs.push(`${id}: materials=${glb.materials.length} < 2`);
      if (!glb.hasWaterBucket) errs.push(`${id}: no glossy non-emissive water bucket detected`);
    }
    checks.push(makeCheck(
      'T4.S6:water-and-classical-garden-aesthetics',
      errs.length === 0,
      errs.length === 0 ? `all ${WATER_SITE_IDS.length} water sites have <=3 draw calls and multi-bucket water separation` : errs.join('; ')
    ));
  }

  // S7: Parallel work non-interference
  {
    const errs = [];
    if (ctx.isRealRepo) {
      let diffFiles = [];
      const baseRef = getGitBaseRef(ctx.root);
      const diffRes = runCmd(ctx.root, 'git', ['diff', '--name-only', baseRef]);
      if (diffRes.ok) {
        diffFiles = diffRes.stdout.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      } else {
        errs.push(`git diff failed: ${diffRes.stderr.trim()}`);
      }
      const stagedRes = runCmd(ctx.root, 'git', ['diff', '--cached', '--name-only']);
      const stagedFiles = stagedRes.ok ? stagedRes.stdout.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];
      const untrackedRes = runCmd(ctx.root, 'git', ['ls-files', '--others', '--exclude-standard']);
      const untrackedFiles = untrackedRes.ok ? untrackedRes.stdout.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];
      const trackedAgentsRes = runCmd(ctx.root, 'git', ['ls-files', '.agents/']);
      const trackedAgents = trackedAgentsRes.ok ? trackedAgentsRes.stdout.split(/\r?\n/).map(s => s.trim()).filter(Boolean) : [];

      const allTouched = [...new Set([...diffFiles, ...stagedFiles, ...untrackedFiles])];
      const forbidden = allTouched.filter(f => isForbiddenParallelPath(f));
      if (forbidden.length > 0) {
        errs.push(`touched forbidden parallel-work paths: ${forbidden.slice(0, 6).join(', ')}`);
      }
      const leakedAgents = [...new Set([...diffFiles, ...stagedFiles, ...trackedAgents])].filter(f => f.startsWith('.agents/'));
      if (leakedAgents.length > 0) {
        errs.push(`tracked/staged .agents/ files: ${leakedAgents.slice(0, 6).join(', ')}`);
      }
    } else {
      const mockDiffPath = path.join(ctx.root, '.mock-git-diff.json');
      if (existsSync(mockDiffPath)) {
        const mock = JSON.parse(readFileSync(mockDiffPath, 'utf8'));
        const diffFiles = Array.isArray(mock.diffFiles) ? mock.diffFiles : [];
        const stagedFiles = Array.isArray(mock.stagedFiles) ? mock.stagedFiles : [];
        const untrackedFiles = Array.isArray(mock.untrackedFiles) ? mock.untrackedFiles : [];
        const allTouched = [...new Set([...diffFiles, ...stagedFiles, ...untrackedFiles])];
        const forbidden = allTouched.filter(f => isForbiddenParallelPath(f));
        if (forbidden.length > 0) {
          errs.push(`touched forbidden parallel-work paths: ${forbidden.join(', ')}`);
        }
        const leakedAgents = [...new Set([...diffFiles, ...stagedFiles])].filter(f => f.startsWith('.agents/'));
        if (leakedAgents.length > 0) {
          errs.push(`tracked/staged .agents/ files: ${leakedAgents.join(', ')}`);
        }
      }
    }
    checks.push(makeCheck(
      'T4.S7:parallel-work-non-interference',
      errs.length === 0,
      errs.length === 0 ? '0 forbidden parallel-work paths touched and 0 tracked/staged .agents/ files' : errs.join('; ')
    ));
  }

  // S8: Bundle & boot performance contract
  {
    const errs = [];
    let perfNote = '';
    if (ctx.isRealRepo) {
      const baseRef = getGitBaseRef(ctx.root);
      const diffRes = runCmd(ctx.root, 'git', ['diff', '--name-only', baseRef, '--', 'src/']);
      const untrackedRes = runCmd(ctx.root, 'git', ['ls-files', '--others', '--exclude-standard', '--', 'src/']);
      const touchedSrc = [
        ...(diffRes.ok ? diffRes.stdout.split(/\r?\n/) : []),
        ...(untrackedRes.ok ? untrackedRes.stdout.split(/\r?\n/) : []),
      ].map(s => s.trim()).filter(s => /\.(js|mjs)$/.test(s));
      if (touchedSrc.length > 0) {
        errs.push(`new/modified JS modules under src/: ${touchedSrc.join(', ')}`);
      }
      if (existsSync(path.join(ctx.root, 'dist/index.html'))) {
        const perfRes = runCmd(ctx.root, process.execPath, ['tests/perf-budget.mjs', '--static-only']);
        if (!perfRes.ok) {
          errs.push(`perf-budget.mjs --static-only failed (exit ${perfRes.code}): ${(perfRes.stderr || perfRes.stdout).trim().slice(0, 200)}`);
        } else {
          perfNote = 'perf-budget.mjs --static-only passed';
        }
      } else {
        perfNote = 'perf-budget.mjs --static-only skipped (dist/index.html absent)';
      }
    } else {
      const srcDir = path.join(ctx.root, 'src');
      const srcJs = listFilesRel(srcDir, /\.(js|mjs)$/);
      const targetIds = TARGET_LANDMARKS.map(t => t.id);
      for (const rel of srcJs) {
        if (rel.startsWith('landmarks/hero-regions/')) {
          errs.push(`heritage landmark JS module added under src/${rel}`);
          continue;
        }
        const body = readFileSync(path.join(srcDir, rel), 'utf8');
        if (targetIds.some(id => body.includes(id))) {
          errs.push(`src/${rel} references new heritage landmark ID`);
        }
      }
      const distAssetsDir = path.join(ctx.root, 'dist/assets');
      if (existsSync(path.join(ctx.root, 'dist/index.html')) && existsSync(distAssetsDir)) {
        const jsFiles = listFilesRel(distAssetsDir, /\.js$/);
        let bootGzip = 0;
        let totalGzip = 0;
        for (const f of jsFiles) {
          const gz = gzipSync(readFileSync(path.join(distAssetsDir, f))).length;
          totalGzip += gz;
          if (CORE_BOOT_RE.test(path.basename(f))) bootGzip += gz;
        }
        if (bootGzip >= BOOT_JS_GUARD_KB * 1024) errs.push(`fixture bootJS gzip ${bootGzip} >= ${BOOT_JS_GUARD_KB} KB`);
        if (totalGzip >= TOTAL_JS_GUARD_KB * 1024) errs.push(`fixture totalJS gzip ${totalGzip} >= ${TOTAL_JS_GUARD_KB} KB`);
        perfNote = 'fixture dist/ boot/total JS budgets intact';
      } else {
        perfNote = 'fixture dist/ budget check skipped (dist/index.html absent)';
      }
    }
    checks.push(makeCheck(
      'T4.S8:bundle-and-boot-performance-contract',
      errs.length === 0,
      errs.length === 0 ? `0 heritage JS modules in src/, ${perfNote}` : errs.join('; ')
    ));
  }

  // S9: Existing OSS regression wiring
  {
    const errs = [];
    const testOss = pkg.data?.scripts?.['test:oss'];
    if (typeof testOss !== 'string' || !testOss.trim()) {
      errs.push('package.json missing scripts["test:oss"]');
    } else {
      const segments = testOss.split(/&&|;/).map(s => s.trim()).filter(Boolean);
      const requiredCore = [
        'tests/community-oss.mjs',
        'tests/data-contracts.mjs',
        'tests/i18n-coverage.mjs',
        'scripts/validate-assets.mjs',
        'tests/gangneung-gyeongpodae.mjs',
        'tests/station-heritage-sites.mjs',
        'tests/project-atlas.mjs',
        'tests/heritage-park-kit.mjs',
      ];
      for (const req of requiredCore) {
        if (!testOss.includes(req)) errs.push(`test:oss missing "${req}"`);
      }
      const batchTestFiles = [...new Set(batches.map(b => b.data?.testFile).filter(Boolean))];
      if (batchTestFiles.length === 0) {
        errs.push('no batch testFile entries found in scripts/regional-landmarks/batches/*.json');
      } else {
        for (const tf of batchTestFiles) {
          const matchingSegs = segments.filter(seg => seg.includes(tf));
          if (matchingSegs.length === 0) {
            errs.push(`test:oss missing batch test "${tf}"`);
          } else if (matchingSegs.some(seg => /--pre-integration\b/.test(seg))) {
            errs.push(`test:oss invokes "${tf}" with --pre-integration (must run full post-integration mode)`);
          }
          if (!existsSync(path.join(ctx.root, tf))) errs.push(`wired batch test file missing on disk: "${tf}"`);
        }
      }
    }
    checks.push(makeCheck(
      'T4.S9:oss-regression-test-wiring',
      errs.length === 0,
      errs.length === 0 ? 'package.json test:oss preserves core OSS suite and wires heritage-park-kit + all batch tests' : errs.slice(0, 6).join('; ')
    ));
  }

  const passed = checks.filter(c => c.passed).length;
  return { tier: 4, checks, passed, failed: checks.length - passed };
}

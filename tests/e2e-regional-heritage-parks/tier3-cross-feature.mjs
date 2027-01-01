// Tier 3: Cross-Feature Integration, Allowlist, Baseline Preservation & Hygiene (19 checks)

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  TARGET_LANDMARKS,
  BASELINE_26_RECENT,
  BASELINE_9_LEGACY_WITH_MANIFEST,
  BASELINE_14_LEGACY_PLACED,
  BASELINE_UNPLACED,
  BASELINE_UPSTREAM_PRESERVED,
  PUBLIC_DATA_JSON_ALLOWSET,
} from './lib/catalog.mjs';
import {
  ALLOWED_EXT,
  BROKEN_EXT,
  BRAND_HINT,
  STORE_HINT,
  checkManifestDoc,
  haversineMeters,
  findForbiddenPunctuationInJson,
  scanDirForForbiddenPunctuation,
  listFilesRel,
  words,
} from './lib/inspect.mjs';

const HANGUL_RE = /[가-힣]/;
const HANGUL_ANY_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;
const PRIVATE_PATH_RE = /(?:\/home\/[A-Za-z0-9_.-]+|\/Users\/[A-Za-z0-9_.-]+|[A-Z]:\\Users\\)/;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /\b01[016789][-\s]?\d{3,4}[-\s]?\d{4}\b/;

function makeCheck(id, passed, detail) {
  return { id, passed: Boolean(passed), detail };
}

function runNodeScript(cwd, scriptRel, args = []) {
  try {
    const stdout = execFileSync(process.execPath, [scriptRel, ...args], {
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

export async function runTier3(ctx) {
  const checks = [];
  const ws = ctx.getWorldStatic();
  const lm = ctx.getLandmarksMeta();
  const tc = ctx.getTreeClear();
  const en = ctx.getEnJson();
  const batches = ctx.getBatchManifests();

  const heroes = Array.isArray(ws.data?.heroLandmarks) ? ws.data.heroLandmarks : [];
  const demYMap = ws.data?.landmarkDemY && typeof ws.data.landmarkDemY === 'object' ? ws.data.landmarkDemY : {};
  const metaArr = Array.isArray(lm.data?.meta) ? lm.data.meta : [];
  const circles = Array.isArray(tc.data?.circles) ? tc.data.circles : [];
  const enMap = en.data && typeof en.data === 'object' ? en.data : {};

  const heroById = new Map();
  for (const h of heroes) {
    if (h && typeof h.id === 'string' && !heroById.has(h.id)) heroById.set(h.id, h);
  }
  const metaById = new Map();
  for (const m of metaArr) {
    if (m && typeof m.id === 'string' && !metaById.has(m.id)) metaById.set(m.id, m);
  }

  // T3.01: landmarks-meta-one-line
  {
    const errs = [];
    if (lm.error || !lm.data) {
      errs.push(lm.error || 'failed to load landmarks-meta.json');
    } else {
      if (lm.data.version !== 1) errs.push(`version=${lm.data.version} !== 1`);
      if (!Array.isArray(lm.data.meta)) errs.push('meta is not an Array');
      const stripped = lm.raw.replace(/\r?\n$/, '');
      if (stripped.includes('\n')) errs.push('landmarks-meta.json is multi-line (must be strictly 1 line)');
    }
    checks.push(makeCheck(
      'T3.01:landmarks-meta-one-line',
      errs.length === 0,
      errs.length === 0 ? `version=1, meta=${metaArr.length}, strictly 1 line` : errs.join('; ')
    ));
  }

  // T3.02: world-static-meta-1to1
  {
    const missing = [];
    for (const t of TARGET_LANDMARKS) {
      if (!heroById.has(t.id)) missing.push(`${t.id}:heroLandmarks`);
      if (typeof demYMap[t.id] !== 'number' || !Number.isFinite(demYMap[t.id])) missing.push(`${t.id}:landmarkDemY`);
      if (!metaById.has(t.id)) missing.push(`${t.id}:landmarks-meta`);
      if (!existsSync(path.join(ctx.root, 'contributions/assets', `${t.id}.json`))) missing.push(`${t.id}:manifest`);
      if (!existsSync(path.join(ctx.root, 'public/models/heroes', `${t.id}.glb`))) missing.push(`${t.id}:glb`);
    }
    checks.push(makeCheck(
      'T3.02:world-static-meta-1to1',
      missing.length === 0,
      missing.length === 0 ? `all ${TARGET_LANDMARKS.length} targets present across all 5 registries/files` : `missing: ${missing.slice(0, 8).join(', ')}`
    ));
  }

  // T3.03: tree-clear-schema-and-coverage
  {
    const errs = [];
    if (tc.error || !tc.data || !Array.isArray(tc.data.circles) || circles.length === 0) {
      errs.push(tc.error || 'landmark-tree-clear.json missing non-empty circles array');
    } else {
      let badTuples = 0;
      for (const c of circles) {
        if (!Array.isArray(c) || c.length < 3 || !Number.isFinite(c[0]) || !Number.isFinite(c[1]) || !Number.isFinite(c[2]) || c[2] <= 0) {
          badTuples++;
        }
      }
      if (badTuples > 0) errs.push(`${badTuples} invalid circle tuples`);
      const uncovered = [];
      for (const t of TARGET_LANDMARKS) {
        const h = heroById.get(t.id);
        const lat = h ? h.lat : t.lat;
        const lon = h ? h.lon : t.lon;
        const found = circles.some(c =>
          Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]) && c[2] > 0 &&
          haversineMeters(lat, lon, c[0], c[1]) <= 50
        );
        if (!found) uncovered.push(t.id);
      }
      if (uncovered.length > 0) errs.push(`missing clearing circles for: ${uncovered.join(', ')}`);
    }
    checks.push(makeCheck(
      'T3.03:tree-clear-schema-and-coverage',
      errs.length === 0,
      errs.length === 0 ? `${circles.length} valid circles covering all ${TARGET_LANDMARKS.length} targets` : errs.join('; ')
    ));
  }

  // T3.04: i18n-json-clean
  {
    const errs = [];
    if (en.error || !en.data) {
      errs.push(en.error || 'failed to parse public/i18n/en.json');
    } else {
      for (const t of TARGET_LANDMARKS) {
        const h = heroById.get(t.id);
        if (!h) {
          errs.push(`missing hero for ${t.id}`);
          continue;
        }
        for (const key of [h.name, h.gu]) {
          const val = enMap[key];
          if (typeof val !== 'string' || val.trim().length === 0) {
            errs.push(`missing en.json key "${key}"`);
          } else if (HANGUL_ANY_RE.test(val)) {
            errs.push(`Hangul in en.json["${key}"]="${val}"`);
          }
        }
      }
      const enPunctHits = findForbiddenPunctuationInJson(en.raw, en.data);
      if (enPunctHits.length > 0) {
        errs.push(`${enPunctHits.length} forbidden punctuation hit(s) in en.json (first: ${enPunctHits[0].codePoint})`);
      }
      if (Object.prototype.hasOwnProperty.call(enMap, '화성') && enMap['화성'] !== 'Mars') {
        errs.push(`en.json["화성"] overwritten to "${enMap['화성']}" (must remain "Mars")`);
      }
    }
    checks.push(makeCheck(
      'T3.04:i18n-json-clean',
      errs.length === 0,
      errs.length === 0 ? `en.json valid, all ${TARGET_LANDMARKS.length} name/gu covered, 0 forbidden punctuation, Mars intact` : errs.join('; ')
    ));
  }

  // T3.05: public-data-allowlist
  {
    const dataDir = path.join(ctx.root, 'public/data');
    const foundJson = listFilesRel(dataDir, /\.json$/);
    const unauthorized = foundJson.filter(f => !PUBLIC_DATA_JSON_ALLOWSET.has(f));
    checks.push(makeCheck(
      'T3.05:public-data-allowlist',
      unauthorized.length === 0 && foundJson.length > 0,
      unauthorized.length === 0
        ? `${foundJson.length} JSON files under public/data/, all in 111-file allowlist`
        : `unauthorized public/data JSON(s): ${unauthorized.join(', ')}`
    ));
  }

  // T3.06: baseline-26-recent-preserved
  {
    const missing = [];
    for (const id of BASELINE_26_RECENT) {
      if (!heroById.has(id)) missing.push(`${id}:hero`);
      if (typeof demYMap[id] !== 'number') missing.push(`${id}:demY`);
      if (!metaById.has(id)) missing.push(`${id}:meta`);
      if (!existsSync(path.join(ctx.root, 'public/models/heroes', `${id}.glb`))) missing.push(`${id}:glb`);
      if (!existsSync(path.join(ctx.root, 'contributions/assets', `${id}.json`))) missing.push(`${id}:manifest`);
    }
    checks.push(makeCheck(
      'T3.06:baseline-26-recent-preserved',
      missing.length === 0,
      missing.length === 0 ? 'all 26 recent regional landmarks intact across all 5 locations' : `missing: ${missing.slice(0, 8).join(', ')}`
    ));
  }

  // T3.07: baseline-14-legacy-placed-preserved
  {
    const missing = [];
    const manifestRequired = new Set(BASELINE_9_LEGACY_WITH_MANIFEST);
    for (const id of BASELINE_14_LEGACY_PLACED) {
      if (!heroById.has(id)) missing.push(`${id}:hero`);
      if (typeof demYMap[id] !== 'number') missing.push(`${id}:demY`);
      if (!metaById.has(id)) missing.push(`${id}:meta`);
      if (!existsSync(path.join(ctx.root, 'public/models/heroes', `${id}.glb`))) missing.push(`${id}:glb`);
      if (manifestRequired.has(id) && !existsSync(path.join(ctx.root, 'contributions/assets', `${id}.json`))) {
        missing.push(`${id}:manifest`);
      }
    }
    checks.push(makeCheck(
      'T3.07:baseline-14-legacy-placed-preserved',
      missing.length === 0,
      missing.length === 0 ? 'all 14 placed legacy regional landmarks intact' : `missing: ${missing.slice(0, 8).join(', ')}`
    ));
  }

  // T3.08: baseline-unplaced-suwon-preserved
  {
    const errs = [];
    for (const id of BASELINE_UNPLACED) {
      const glbPath = path.join(ctx.root, 'public/models/heroes', `${id}.glb`);
      const manPath = path.join(ctx.root, 'contributions/assets', `${id}.json`);
      if (!existsSync(glbPath)) errs.push(`missing ${id}.glb`);
      if (!existsSync(manPath)) errs.push(`missing ${id}.json`);
    }
    checks.push(makeCheck(
      'T3.08:baseline-unplaced-suwon-preserved',
      errs.length === 0,
      errs.length === 0 ? 'suwon-hwahongmun GLB and manifest preserved' : errs.join('; ')
    ));
  }

  // T3.09: validate-assets-all-18
  {
    const errs = [];
    const pubDir = path.join(ctx.root, 'public');
    const getFile = rel => {
      const full = path.join(pubDir, rel);
      return existsSync(full) ? readFileSync(full) : null;
    };
    for (const t of TARGET_LANDMARKS) {
      const man = ctx.getManifest(t.id);
      if (!man.exists || !man.data) {
        errs.push(`${t.id}: missing/invalid manifest`);
        continue;
      }
      const res = checkManifestDoc(man.data, t.id, `contributions/assets/${t.id}.json`, getFile);
      if (res.errors.length > 0) {
        errs.push(`${t.id}: ${res.errors.join(' | ')}`);
      }
      if (ctx.isRealRepo) {
        const relGlb = `public/models/heroes/${t.id}.glb`;
        if (!existsSync(path.join(ctx.root, relGlb))) {
          errs.push(`${t.id}: missing ${relGlb}`);
        } else {
          const cli = runNodeScript(ctx.root, 'scripts/validate-assets.mjs', ['--file', relGlb, '--kind', 'landmark', '--json']);
          if (!cli.ok) {
            errs.push(`${t.id}: validate-assets.mjs exited ${cli.code}`);
          } else {
            try {
              const parsed = JSON.parse(cli.stdout);
              if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
                errs.push(`${t.id}: validate-assets errors: ${parsed.errors.join(' | ')}`);
              }
            } catch {
              errs.push(`${t.id}: invalid JSON from validate-assets.mjs`);
            }
          }
        }
      }
    }
    checks.push(makeCheck(
      'T3.09:validate-assets-all-targets',
      errs.length === 0,
      errs.length === 0 ? `all ${TARGET_LANDMARKS.length} assets passed checkManifestDoc${ctx.isRealRepo ? ' + validate-assets.mjs CLI' : ''}` : errs.slice(0, 6).join('; ')
    ));
  }

  // T3.10: i18n-extract-check
  {
    const errs = [];
    if (ctx.isRealRepo) {
      const cli = runNodeScript(ctx.root, 'scripts/i18n-extract.mjs', ['--check']);
      if (!cli.ok) errs.push(`i18n-extract.mjs --check failed (exit ${cli.code}): ${(cli.stderr || cli.stdout).trim().slice(0, 200)}`);
    } else {
      for (const h of heroes) {
        if (!h) continue;
        for (const field of ['name', 'gu']) {
          const v = h[field];
          if (typeof v === 'string' && HANGUL_RE.test(v)) {
            const tr = enMap[v];
            if (typeof tr !== 'string' || tr.trim().length === 0 || HANGUL_ANY_RE.test(tr)) {
              errs.push(`untranslated ${h.id}.${field}="${v}"`);
            }
          }
        }
      }
    }
    checks.push(makeCheck(
      'T3.10:i18n-extract-check',
      errs.length === 0,
      errs.length === 0 ? (ctx.isRealRepo ? 'i18n-extract.mjs --check exited 0' : 'all fixture Korean hero names/gu translated') : errs.slice(0, 6).join('; ')
    ));
  }

  // T3.11: strip-middle-dot-check
  {
    const errs = [];
    if (ctx.isRealRepo) {
      const cli = runNodeScript(ctx.root, 'scripts/strip-middle-dot.mjs', ['--check']);
      if (!cli.ok) errs.push(`strip-middle-dot.mjs --check failed: ${(cli.stdout || cli.stderr).trim().slice(0, 200)}`);
    } else {
      const offenders = scanDirForForbiddenPunctuation(ctx.root);
      if (offenders.length > 0) {
        errs.push(`forbidden punctuation in: ${offenders.slice(0, 6).map(o => `${o.relPath}(${o.firstCodePoint})`).join(', ')}`);
      }
    }
    checks.push(makeCheck(
      'T3.11:strip-middle-dot-check',
      errs.length === 0,
      errs.length === 0 ? '0 forbidden punctuation hits' : errs.join('; ')
    ));
  }

  // T3.12: register-batches-check
  {
    const errs = [];
    if (batches.length === 0) {
      errs.push('no batch manifests found under scripts/regional-landmarks/batches/*.json');
    } else {
      const seenIds = new Map();
      for (const b of batches) {
        if (b.error || !b.data) {
          errs.push(`${b.relPath}: ${b.error}`);
          continue;
        }
        if (findForbiddenPunctuationInJson(b.raw, b.data).length > 0) {
          errs.push(`${b.relPath}: contains forbidden punctuation`);
        }
        if (typeof b.data.batch !== 'string' || !b.data.batch) errs.push(`${b.relPath}: missing batch string`);
        if (typeof b.data.testFile !== 'string' || !b.data.testFile) errs.push(`${b.relPath}: missing testFile string`);
        if (!Array.isArray(b.data.landmarks) || b.data.landmarks.length === 0) {
          errs.push(`${b.relPath}: missing non-empty landmarks array`);
          continue;
        }
        for (const item of b.data.landmarks) {
          const id = item?.hero?.id;
          if (!id || item?.meta?.id !== id) {
            errs.push(`${b.relPath}: mismatched hero.id/meta.id`);
            continue;
          }
          if (seenIds.has(id)) errs.push(`duplicate landmark id "${id}" across batches`);
          seenIds.set(id, b.relPath);
        }
      }
      const missingTargets = TARGET_LANDMARKS.filter(t => !seenIds.has(t.id)).map(t => t.id);
      if (missingTargets.length > 0) {
        errs.push(`batches missing target IDs: ${missingTargets.join(', ')}`);
      }
    }
    const regScript = path.join(ctx.root, 'scripts/regional-landmarks/register-batches.mjs');
    if (ctx.isRealRepo && existsSync(regScript)) {
      const cli = runNodeScript(ctx.root, 'scripts/regional-landmarks/register-batches.mjs', ['--check', '--upsert']);
      if (!cli.ok) errs.push(`register-batches.mjs --check --upsert failed (exit ${cli.code}): ${(cli.stderr || cli.stdout).trim().slice(0, 200)}`);
    }
    checks.push(makeCheck(
      'T3.12:register-batches-check',
      errs.length === 0,
      errs.length === 0 ? `${batches.length} batch manifests cover all ${TARGET_LANDMARKS.length} landmarks cleanly` : errs.join('; ')
    ));
  }

  // T3.13: global-id-uniqueness-world-static
  {
    const seen = new Set();
    const dups = [];
    for (const h of heroes) {
      if (!h || !h.id) continue;
      if (seen.has(h.id)) dups.push(h.id);
      seen.add(h.id);
    }
    checks.push(makeCheck(
      'T3.13:global-id-uniqueness-world-static',
      dups.length === 0 && seen.size > 0,
      dups.length === 0 ? `${seen.size} unique heroLandmarks IDs` : `duplicate IDs: ${[...new Set(dups)].join(', ')}`
    ));
  }

  // T3.14: global-id-uniqueness-landmarks-meta
  {
    const seen = new Set();
    const dups = [];
    for (const m of metaArr) {
      if (!m || !m.id) continue;
      if (seen.has(m.id)) dups.push(m.id);
      seen.add(m.id);
    }
    checks.push(makeCheck(
      'T3.14:global-id-uniqueness-landmarks-meta',
      dups.length === 0 && seen.size > 0,
      dups.length === 0 ? `${seen.size} unique landmarks-meta IDs` : `duplicate IDs: ${[...new Set(dups)].join(', ')}`
    ));
  }

  // T3.15: manifest-glb-symmetry
  {
    const errs = [];
    for (const t of TARGET_LANDMARKS) {
      const h = heroById.get(t.id);
      const m = metaById.get(t.id);
      const man = ctx.getManifest(t.id);
      const expectedGlb = `models/heroes/${t.id}.glb`;
      if (!h || !m || !man.data) {
        errs.push(`${t.id}: incomplete trio`);
        continue;
      }
      if (m.glb !== expectedGlb) errs.push(`${t.id}: meta.glb="${m.glb}"`);
      if (!Array.isArray(man.data.files) || man.data.files.length !== 1 || man.data.files[0] !== m.glb) {
        errs.push(`${t.id}: manifest.files mismatch`);
      }
      const o = man.data.origin;
      if (!Array.isArray(o) || Math.abs(o[0] - h.lon) > 0.001 || Math.abs(o[1] - h.lat) > 0.001) {
        errs.push(`${t.id}: origin [${o}] vs hero [${h.lon}, ${h.lat}]`);
      }
    }
    checks.push(makeCheck(
      'T3.15:manifest-glb-symmetry',
      errs.length === 0,
      errs.length === 0 ? `all ${TARGET_LANDMARKS.length} manifests, meta.glb paths, and [lon, lat] origins symmetric` : errs.slice(0, 6).join('; ')
    ));
  }

  // T3.16: no-brand-hints-or-secrets
  {
    const errs = [];
    const scanText = (label, text) => {
      const s = String(text || '');
      if (BRAND_HINT.test(words(s))) errs.push(`${label}: BRAND_HINT match`);
      if (STORE_HINT.test(s)) errs.push(`${label}: STORE_HINT match`);
      if (PRIVATE_PATH_RE.test(s)) errs.push(`${label}: private filesystem path`);
      if (EMAIL_RE.test(s)) errs.push(`${label}: email PII`);
      if (PHONE_RE.test(s)) errs.push(`${label}: phone PII`);
    };
    let scannedManifests = 0;
    let scannedGlbs = 0;
    for (const t of TARGET_LANDMARKS) {
      const man = ctx.getManifest(t.id);
      if (man.exists) {
        scannedManifests++;
        scanText(`manifest:${t.id}`, man.raw);
      } else {
        errs.push(`manifest:${t.id}: missing`);
      }
      const glbRes = await ctx.getGlbInspection(`models/heroes/${t.id}.glb`);
      if (!glbRes.error) {
        scannedGlbs++;
        scanText(`glb:${t.id}`, `${glbRes.info.names.join(' ')} ${glbRes.info.meta}`);
      } else {
        errs.push(`glb:${t.id}: missing/unreadable`);
      }
    }
    for (const b of batches) {
      scanText(b.relPath, b.raw);
    }
    checks.push(makeCheck(
      'T3.16:no-brand-hints-or-secrets',
      errs.length === 0,
      errs.length === 0
        ? `0 brand/store/PII/private-path leaks across ${scannedManifests} manifests, ${scannedGlbs} GLBs, and ${batches.length} batches`
        : errs.slice(0, 6).join('; ')
    ));
  }

  // T3.17: no-heritage-park-kit-leaked-into-public
  {
    const errs = [];
    const dataJson = listFilesRel(path.join(ctx.root, 'public/data'), /\.json$/);
    const leaked = dataJson.filter(f => /(?:^|\/)(?:batches|regional-landmarks|heritage-park)/i.test(f));
    if (leaked.length > 0) errs.push(`leaked public/data artifacts: ${leaked.join(', ')}`);

    for (const t of TARGET_LANDMARKS) {
      const glbRes = await ctx.getGlbInspection(`models/heroes/${t.id}.glb`);
      if (glbRes.error) {
        errs.push(`${t.id}: ${glbRes.error}`);
        continue;
      }
      const glb = glbRes.info;
      if (glb.hasExternalUri) errs.push(`${t.id}: GLB references external URI`);
      for (const ext of glb.ext) {
        if (BROKEN_EXT.has(ext) || !ALLOWED_EXT.has(ext)) {
          errs.push(`${t.id}: unsupported GLB extension ${ext}`);
        }
      }
    }
    checks.push(makeCheck(
      'T3.17:no-heritage-park-kit-leaked-into-public',
      errs.length === 0,
      errs.length === 0 ? '0 leaked batch JSONs in public/data/ and 0 external URIs or unsupported extensions' : errs.slice(0, 6).join('; ')
    ));
  }

  // T3.18: peer-and-existing-spatial-matrix
  {
    const errs = [];
    const targetHeroes = TARGET_LANDMARKS.map(t => heroById.get(t.id)).filter(Boolean);
    if (targetHeroes.length !== TARGET_LANDMARKS.length) {
      errs.push(`only ${targetHeroes.length}/${TARGET_LANDMARKS.length} targets found in heroLandmarks`);
    }
    let minPair = Infinity;
    for (let i = 0; i < targetHeroes.length; i++) {
      for (let j = i + 1; j < targetHeroes.length; j++) {
        const d = haversineMeters(targetHeroes[i].lat, targetHeroes[i].lon, targetHeroes[j].lat, targetHeroes[j].lon);
        if (d < minPair) minPair = d;
        if (d <= 450) errs.push(`peer conflict ${targetHeroes[i].id} <-> ${targetHeroes[j].id}: ${d.toFixed(1)} m`);
      }
    }
    const targetSet = new Set(TARGET_LANDMARKS.map(t => t.id));
    let minExisting = Infinity;
    for (const th of targetHeroes) {
      for (const other of heroes) {
        if (!other || targetSet.has(other.id)) continue;
        if (!Number.isFinite(other.lat) || !Number.isFinite(other.lon)) continue;
        const d = haversineMeters(th.lat, th.lon, other.lat, other.lon);
        if (d < minExisting) minExisting = d;
        if (d <= 450) errs.push(`existing conflict ${th.id} <-> ${other.id}: ${d.toFixed(1)} m`);
      }
    }
    checks.push(makeCheck(
      'T3.18:peer-and-existing-spatial-matrix',
      errs.length === 0,
      errs.length === 0
        ? `minPeer=${Number.isFinite(minPair) ? minPair.toFixed(1) + 'm' : 'n/a'}, minExisting=${Number.isFinite(minExisting) ? minExisting.toFixed(1) + 'm' : 'n/a'} (all > 450m)`
        : errs.slice(0, 6).join('; ')
    ));
  }

  // T3.19: upstream-gyeongpodae-preserved
  {
    const errs = [];
    const batchIds = new Set();
    for (const b of batches) {
      if (Array.isArray(b.data?.landmarks)) {
        for (const item of b.data.landmarks) {
          if (item?.hero?.id) batchIds.add(item.hero.id);
        }
      }
    }
    for (const id of BASELINE_UPSTREAM_PRESERVED) {
      if (!heroById.has(id)) errs.push(`${id}: missing heroLandmarks`);
      if (typeof demYMap[id] !== 'number') errs.push(`${id}: missing landmarkDemY`);
      if (!metaById.has(id)) errs.push(`${id}: missing landmarks-meta`);
      if (!existsSync(path.join(ctx.root, 'public/models/heroes', `${id}.glb`))) errs.push(`${id}: missing GLB`);
      if (!existsSync(path.join(ctx.root, 'contributions/assets', `${id}.json`))) errs.push(`${id}: missing manifest`);
      if (batchIds.has(id)) errs.push(`${id}: must not appear in our regional batch manifests`);
      if (ctx.isRealRepo) {
        try {
          const diffOut = execFileSync(
            'git',
            ['diff', '--name-only', 'origin/main', '--', `public/models/heroes/${id}.glb`, `contributions/assets/${id}.json`],
            { cwd: ctx.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
          ).trim();
          if (diffOut) errs.push(`${id}: modified upstream file(s): ${diffOut.replace(/\r?\n/g, ', ')}`);
        } catch (err) {
          errs.push(`${id}: git diff check failed (${err.message})`);
        }
      }
    }
    checks.push(makeCheck(
      'T3.19:upstream-gyeongpodae-preserved',
      errs.length === 0,
      errs.length === 0 ? 'upstream gangneung-gyeongpodae preserved untouched across registries, GLB, and manifest' : errs.join('; ')
    ));
  }

  const passed = checks.filter(c => c.passed).length;
  return { tier: 3, checks, passed, failed: checks.length - passed };
}

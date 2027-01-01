// Idempotent validator and batch integrator for regional heritage park landmarks.
// Validates declarative batch manifests outside public/data/ and merges them cleanly
// into world-static.json, landmarks-meta.json, landmark-tree-clear.json, and en.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hasAiPunct, AI_PUNCT_NAMES } from '../lib/ai-punct.mjs';
import { getManifestOrigin } from '../lib/heritage-park-kit.mjs';
import { checkManifestDoc, NAME_RE } from '../../public/contribute/asset-checks.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '../..');

function scanForbiddenPunct(val, trail, errors) {
  if (typeof val === 'string') {
    if (hasAiPunct(val)) {
      errors.push(`${trail}: contains forbidden punctuation (${AI_PUNCT_NAMES})`);
    }
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      scanForbiddenPunct(val[i], `${trail}[${i}]`, errors);
    }
    return;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      if (hasAiPunct(k)) {
        errors.push(`${trail}.${k}: key contains forbidden punctuation (${AI_PUNCT_NAMES})`);
      }
      scanForbiddenPunct(v, `${trail}.${k}`, errors);
    }
  }
}

function createProjector(rootDir) {
  const manifestPath = path.join(rootDir, 'public/chunks/manifest.json');
  const effectiveRoot = isRegularFile(manifestPath) ? rootDir : DEFAULT_ROOT;
  const O = getManifestOrigin(effectiveRoot);
  return {
    effectiveRoot,
    project(lat, lon) {
      return [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
    },
    dist(lat1, lon1, lat2, lon2) {
      return Math.hypot((lon1 - lon2) * O.kx, (lat2 - lat1) * O.kz);
    },
  };
}

function pipFlat(x, z, P) {
  let inside = false;
  for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function edgeDistFlat(x, z, P) {
  let best = Infinity;
  for (let i = 0, n = P.length >> 1, j = n - 1; i < n; j = i++) {
    const ax = P[j * 2], az = P[j * 2 + 1], dx = P[i * 2] - ax, dz = P[i * 2 + 1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

function isRegularFile(fp) {
  return fs.existsSync(fp) && fs.statSync(fp).isFile();
}

function validateCollEntry(entry, label, errors) {
  if (Array.isArray(entry)) {
    if (entry.length < 4 || entry.length > 6) {
      errors.push(`${label}: box array must have 4 to 6 elements`);
      return;
    }
    const [x0, x1, z0, z1, h, ry] = entry;
    if (!Number.isFinite(x0) || !Number.isFinite(x1) || !Number.isFinite(z0) || !Number.isFinite(z1)) {
      errors.push(`${label}: box coordinates must be finite numbers`);
      return;
    }
    if (!(x0 < x1 && z0 < z1)) {
      errors.push(`${label}: box must satisfy x0 < x1 and z0 < z1`);
    }
    if (h !== undefined && (!Number.isFinite(h) || h <= 0)) {
      errors.push(`${label}: box height must be a positive finite number`);
    }
    if (ry !== undefined && !Number.isFinite(ry)) {
      errors.push(`${label}: box ry override must be a finite number`);
    }
    return;
  }
  if (entry && typeof entry === 'object' && Array.isArray(entry.pts)) {
    if (entry.pts.length < 3) {
      errors.push(`${label}: polygon coll.pts must have at least 3 points`);
      return;
    }
    for (let i = 0; i < entry.pts.length; i++) {
      const pt = entry.pts[i];
      if (!Array.isArray(pt) || pt.length !== 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) {
        errors.push(`${label}.pts[${i}]: must be [x, z] finite numbers`);
      }
    }
    if (entry.h !== undefined && (!Number.isFinite(entry.h) || entry.h <= 0)) {
      errors.push(`${label}: polygon height must be a positive finite number`);
    }
    if (entry.ry !== undefined && !Number.isFinite(entry.ry)) {
      errors.push(`${label}: polygon ry must be a finite number`);
    }
    return;
  }
  errors.push(`${label}: coll entry must be [x0, x1, z0, z1, h?] or { pts }`);
}

function resolveBatchFiles(rootDir, batchPaths) {
  if (batchPaths && batchPaths.length > 0) {
    return batchPaths.map(p => (path.isAbsolute(p) ? p : path.resolve(rootDir, p)));
  }
  const batchesDir = path.join(rootDir, 'scripts/regional-landmarks/batches');
  if (!fs.existsSync(batchesDir)) return [];
  return fs.readdirSync(batchesDir)
    .filter(f => f.endsWith('.json'))
    .sort()
    .map(f => path.join(batchesDir, f));
}

function loadSharedFiles(rootDir) {
  const wsPath = path.join(rootDir, 'public/data/world-static.json');
  const lmPath = path.join(rootDir, 'public/data/landmarks-meta.json');
  const tcPath = path.join(rootDir, 'public/data/landmark-tree-clear.json');
  const enPath = path.join(rootDir, 'public/i18n/en.json');
  return {
    wsPath, lmPath, tcPath, enPath,
    ws: JSON.parse(fs.readFileSync(wsPath, 'utf8')),
    lm: JSON.parse(fs.readFileSync(lmPath, 'utf8')),
    tc: JSON.parse(fs.readFileSync(tcPath, 'utf8')),
    en: JSON.parse(fs.readFileSync(enPath, 'utf8')),
  };
}

/**
 * Validate all specified (or discovered) batch manifests against schema, disk assets,
 * contribution manifests, uniqueness, distance clearances, and forbidden punctuation.
 */
export function validateBatches({
  rootDir = DEFAULT_ROOT,
  batchPaths = [],
  upsert = false,
  minClearance = 500,
} = {}) {
  const errors = [];
  const warnings = [];
  const files = resolveBatchFiles(rootDir, batchPaths);
  const publicDataDir = path.resolve(rootDir, 'public/data');

  if (files.length === 0) {
    return { ok: true, batchCount: 0, landmarkCount: 0, errors, warnings, batches: [] };
  }

  let shared;
  let projector;
  try {
    shared = loadSharedFiles(rootDir);
    projector = createProjector(rootDir);
  } catch (err) {
    errors.push(`failed to load shared registry JSON files under ${rootDir}: ${err.message}`);
    return { ok: false, batchCount: files.length, landmarkCount: 0, errors, warnings, batches: [] };
  }

  const { ws, lm, tc, en } = shared;
  const existingHeroes = Array.isArray(ws.heroLandmarks) ? ws.heroLandmarks : [];
  const existingMeta = Array.isArray(lm.meta) ? lm.meta : [];
  const existingCircles = Array.isArray(tc.circles) ? tc.circles : [];
  const existingHeroById = new Map(existingHeroes.map(h => [h.id, h]));
  const existingHeroIds = new Set(existingHeroes.map(h => h.id));
  const existingMetaIds = new Set(existingMeta.map(m => m.id));

  const seenBatchIds = new Map();
  const seenTreeComments = new Map();
  const seenTreeCoords = [];
  const seenBatchI18n = new Map();
  const parsedBatches = [];
  const allEntries = [];

  for (const filePath of files) {
    const absPath = path.resolve(filePath);
    const relLabel = path.relative(rootDir, absPath) || absPath;
    if (absPath === publicDataDir || absPath.startsWith(publicDataDir + path.sep)) {
      errors.push(`${relLabel}: batch manifest must reside outside public/data/`);
      continue;
    }
    if (!isRegularFile(absPath)) {
      errors.push(`${relLabel}: batch manifest file does not exist`);
      continue;
    }

    let doc;
    try {
      doc = JSON.parse(fs.readFileSync(absPath, 'utf8'));
    } catch (err) {
      errors.push(`${relLabel}: invalid JSON (${err.message})`);
      continue;
    }

    scanForbiddenPunct(doc, relLabel, errors);

    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
      errors.push(`${relLabel}: root must be a JSON object`);
      continue;
    }
    if (typeof doc.batch !== 'string' || !doc.batch.trim()) {
      errors.push(`${relLabel}: missing non-empty string field "batch"`);
    }
    if (typeof doc.testFile !== 'string' || !doc.testFile.trim()) {
      errors.push(`${relLabel}: missing non-empty string field "testFile"`);
    }
    if (!Array.isArray(doc.landmarks) || doc.landmarks.length === 0) {
      errors.push(`${relLabel}: "landmarks" must be a non-empty array`);
      continue;
    }

    parsedBatches.push({ filePath: absPath, relLabel, doc });

    for (let i = 0; i < doc.landmarks.length; i++) {
      const entry = doc.landmarks[i];
      const tag = `${relLabel}:landmarks[${i}]`;
      if (!entry || typeof entry !== 'object') {
        errors.push(`${tag}: entry must be an object`);
        continue;
      }

      const { hero, demY, meta, treeClear, i18n } = entry;
      if (!hero || typeof hero !== 'object') {
        errors.push(`${tag}: missing object "hero"`);
        continue;
      }
      const id = hero.id;
      const idTag = typeof id === 'string' && id ? `${relLabel}(${id})` : tag;

      // 1) hero checks
      if (typeof id !== 'string' || !NAME_RE.test(id)) {
        errors.push(`${idTag}: hero.id must be lowercase kebab-case matching ${NAME_RE}`);
      }
      if (typeof hero.name !== 'string' || !hero.name.trim()) {
        errors.push(`${idTag}: hero.name must be a non-empty string`);
      }
      if (typeof hero.gu !== 'string' || !hero.gu.trim()) {
        errors.push(`${idTag}: hero.gu must be a non-empty string`);
      }
      if (!Number.isFinite(hero.lat) || !(hero.lat > 33 && hero.lat < 39)) {
        errors.push(`${idTag}: hero.lat must be finite in (33, 39)`);
      }
      if (!Number.isFinite(hero.lon) || !(hero.lon > 124 && hero.lon < 132)) {
        errors.push(`${idTag}: hero.lon must be finite in (124, 132)`);
      }
      if (!Number.isFinite(hero.h) || hero.h <= 0) {
        errors.push(`${idTag}: hero.h must be finite and > 0`);
      }
      if (!Number.isFinite(hero.exclusionRadius) || hero.exclusionRadius <= 0) {
        errors.push(`${idTag}: hero.exclusionRadius must be finite and > 0`);
      }
      if (hero.kr !== 1) errors.push(`${idTag}: hero.kr must equal 1`);
      if (hero.est !== 1) errors.push(`${idTag}: hero.est must equal 1`);

      // 2) demY check
      if (!Number.isFinite(demY)) {
        errors.push(`${idTag}: demY must be a finite number`);
      }

      // 3) meta checks
      if (!meta || typeof meta !== 'object') {
        errors.push(`${idTag}: missing object "meta"`);
      } else {
        if (meta.id !== id) errors.push(`${idTag}: meta.id ("${meta.id}") must match hero.id ("${id}")`);
        if (!Number.isFinite(meta.r) || meta.r <= 0) errors.push(`${idTag}: meta.r must be finite and > 0`);
        if (meta.far !== false) errors.push(`${idTag}: meta.far must equal false`);
        if (!Number.isFinite(meta.near) || meta.near <= 0) errors.push(`${idTag}: meta.near must be finite and > 0`);
        if (!Number.isFinite(meta.pre) || meta.pre <= 0) errors.push(`${idTag}: meta.pre must be finite and > 0`);
        if (!Number.isFinite(meta.ev) || meta.ev <= 0) errors.push(`${idTag}: meta.ev must be finite and > 0`);
        if (meta.approxFacade !== true) errors.push(`${idTag}: meta.approxFacade must equal true`);
        if (meta.approxDims !== true) errors.push(`${idTag}: meta.approxDims must equal true`);
        if (meta.water === true) errors.push(`${idTag}: meta.water must not be true for land heritage parks`);
        if (!Number.isFinite(meta.emissiveNight) || meta.emissiveNight < 0) {
          errors.push(`${idTag}: meta.emissiveNight must be finite and >= 0`);
        }
        const expectedGlb = `models/heroes/${id}.glb`;
        if (meta.glb !== expectedGlb) {
          errors.push(`${idTag}: meta.glb must equal "${expectedGlb}" (got "${meta.glb}")`);
        }
        if (!Number.isFinite(meta.ry)) errors.push(`${idTag}: meta.ry must be finite`);
        if (!Number.isFinite(meta.yOff)) errors.push(`${idTag}: meta.yOff must be finite`);

        if (!Array.isArray(meta.coll) || meta.coll.length < 1) {
          errors.push(`${idTag}: meta.coll must be a non-empty array`);
        } else {
          const collStrLen = JSON.stringify(meta.coll).length;
          if (collStrLen >= 1500) {
            errors.push(`${idTag}: JSON.stringify(meta.coll).length (${collStrLen}) must be < 1500`);
          }
          for (let ci = 0; ci < meta.coll.length; ci++) {
            validateCollEntry(meta.coll[ci], `${idTag}:meta.coll[${ci}]`, errors);
          }
        }
      }

      const prevHero = typeof id === 'string' ? existingHeroById.get(id) : null;

      // 4) treeClear check
      if (!Array.isArray(treeClear) || treeClear.length !== 4) {
        errors.push(`${idTag}: treeClear must be a 4-tuple [lat, lon, radius, comment]`);
      } else {
        const [tLat, tLon, tRad, tComment] = treeClear;
        const validTLat = Number.isFinite(tLat) && tLat > 33 && tLat < 39;
        const validTLon = Number.isFinite(tLon) && tLon > 124 && tLon < 132;
        const validTRad = Number.isFinite(tRad) && tRad > 0;
        const validTComment = typeof tComment === 'string' && Boolean(tComment.trim());
        const validTreeCoords = validTLat && validTLon;
        const validHeroCoords = Number.isFinite(hero.lat) && hero.lat > 33 && hero.lat < 39
          && Number.isFinite(hero.lon) && hero.lon > 124 && hero.lon < 132;
        const maxAnchorDist = Math.max(
          250,
          (validTRad ? tRad : 0)
            + (Number.isFinite(hero.exclusionRadius) && hero.exclusionRadius > 0 ? hero.exclusionRadius : 0)
        );

        if (!validTLat) {
          errors.push(`${idTag}: treeClear[0] lat must be finite in (33, 39)`);
        }
        if (!validTLon) {
          errors.push(`${idTag}: treeClear[1] lon must be finite in (124, 132)`);
        }
        if (!validTRad) {
          errors.push(`${idTag}: treeClear[2] radius must be finite and > 0`);
        }
        if (!validTComment) {
          errors.push(`${idTag}: treeClear[3] comment must be a non-empty string`);
        }

        // treeClear[0..1] must stay anchored near (hero.lat, hero.lon).
        if (validTreeCoords && validHeroCoords) {
          const anchorDist = projector.dist(tLat, tLon, hero.lat, hero.lon);
          if (anchorDist > maxAnchorDist) {
            errors.push(`${idTag}: treeClear[0..1] is ${anchorDist.toFixed(1)} m from hero (${maxAnchorDist.toFixed(1)} m max)`);
          }
        }

        // Batch-internal duplicate comment and sameCoord checks (always rejected, even with --upsert).
        if (validTComment) {
          if (seenTreeComments.has(tComment)) {
            errors.push(`${idTag}: duplicate treeClear[3] comment "${tComment}" (also used by ${seenTreeComments.get(tComment)})`);
          } else {
            seenTreeComments.set(tComment, idTag);
          }
        }
        if (validTreeCoords) {
          const dupCoord = seenTreeCoords.find(
            a => Math.abs(a.lat - tLat) <= 1e-4 && Math.abs(a.lon - tLon) <= 1e-4
          );
          if (dupCoord) {
            errors.push(`${idTag}: treeClear[0..1] coordinates [${tLat}, ${tLon}] collide with ${dupCoord.owner} (within 1e-4 deg)`);
          } else {
            seenTreeCoords.push({ lat: tLat, lon: tLon, owner: idTag });
          }
        }

        // Existing tc.circles collision check on BOTH sameComment and sameCoord.
        const matchingCircles = existingCircles.filter(c => {
          if (!Array.isArray(c)) return false;
          const sameComment = validTComment && c[3] === tComment;
          const sameCoord = validTreeCoords
            && Number.isFinite(c[0]) && Number.isFinite(c[1])
            && Math.abs(c[0] - tLat) <= 1e-4 && Math.abs(c[1] - tLon) <= 1e-4;
          return sameComment || sameCoord;
        });
        if (matchingCircles.length > 0) {
          if (!upsert) {
            errors.push(`${idTag}: treeClear collides with existing circle in landmark-tree-clear.json (pass --upsert to update)`);
          } else if (!prevHero) {
            errors.push(`${idTag}: treeClear collides with existing circle in landmark-tree-clear.json for new landmark id "${id}"`);
          } else {
            const hasUnrelated = matchingCircles.some(c => {
              if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) return true;
              const dPrev = (Number.isFinite(prevHero.lat) && Number.isFinite(prevHero.lon))
                ? projector.dist(c[0], c[1], prevHero.lat, prevHero.lon)
                : Infinity;
              const dHero = validHeroCoords
                ? projector.dist(c[0], c[1], hero.lat, hero.lon)
                : Infinity;
              return dPrev > 250 || dHero > maxAnchorDist;
            });
            if (hasUnrelated) {
              errors.push(`${idTag}: treeClear collides with unrelated existing circle (> 250 m from previous hero or outside hero anchor range) in landmark-tree-clear.json`);
            }
          }
        }
      }

      // 5) i18n check
      if (!i18n || typeof i18n !== 'object' || Array.isArray(i18n)) {
        errors.push(`${idTag}: missing plain object "i18n"`);
      } else {
        for (const reqKey of [hero.name, hero.gu]) {
          if (typeof reqKey !== 'string' || !reqKey.trim()) continue;
          const tr = i18n[reqKey];
          if (typeof tr !== 'string' || !tr.trim()) {
            errors.push(`${idTag}: i18n must include non-empty English translation for "${reqKey}"`);
          }
        }
        for (const [k, v] of Object.entries(i18n)) {
          if (typeof v !== 'string' || !v.trim()) {
            errors.push(`${idTag}: i18n["${k}"] must be a non-empty string`);
            continue;
          }
          if (seenBatchI18n.has(k)) {
            const seen = seenBatchI18n.get(k);
            if (seen.value !== v) {
              errors.push(`${idTag}: i18n["${k}"] conflicts with batch entry from ${seen.owner} ("${seen.value}" vs "${v}")`);
            }
          } else {
            seenBatchI18n.set(k, { value: v, owner: idTag });
          }

          if (Object.prototype.hasOwnProperty.call(en, k) && en[k] !== v) {
            if (!upsert) {
              errors.push(`${idTag}: i18n["${k}"] conflicts with existing en.json ("${en[k]}" vs "${v}")`);
            } else {
              const isOwnUpsertedName = Boolean(
                prevHero
                && k === prevHero.name
                && k !== hero.gu
                && k !== prevHero.gu
                && existingHeroes.every((h) => h.id === id || (h.name !== k && h.gu !== k))
              );
              if (!isOwnUpsertedName) {
                errors.push(`${idTag}: i18n["${k}"] cannot overwrite pre-existing shared/unrelated en.json key ("${en[k]}" vs "${v}") even with --upsert`);
              }
            }
          }
        }
      }

      // 6) Uniqueness across/within batches and against existing registry
      if (typeof id === 'string' && id) {
        if (seenBatchIds.has(id)) {
          errors.push(`${idTag}: duplicate landmark id "${id}" (also in ${seenBatchIds.get(id)})`);
        } else {
          seenBatchIds.set(id, relLabel);
        }
        if (!upsert) {
          if (existingHeroIds.has(id)) {
            errors.push(`${idTag}: id "${id}" already exists in world-static.json (pass --upsert to update)`);
          }
          if (existingMetaIds.has(id)) {
            errors.push(`${idTag}: id "${id}" already exists in landmarks-meta.json (pass --upsert to update)`);
          }
        }
      }

      // 7) Disk GLB and contribution manifest checks
      if (meta && typeof meta.glb === 'string' && typeof id === 'string' && id) {
        const glbDiskPath = path.join(rootDir, 'public', meta.glb);
        if (!isRegularFile(glbDiskPath)) {
          errors.push(`${idTag}: missing GLB file public/${meta.glb}`);
        } else if (fs.statSync(glbDiskPath).size === 0) {
          errors.push(`${idTag}: empty GLB file public/${meta.glb}`);
        }

        const contribRel = `contributions/assets/${id}.json`;
        const contribPath = path.join(rootDir, contribRel);
        if (!isRegularFile(contribPath)) {
          errors.push(`${idTag}: missing contribution manifest ${contribRel}`);
        } else {
          let cdoc;
          try {
            cdoc = JSON.parse(fs.readFileSync(contribPath, 'utf8'));
          } catch (err) {
            errors.push(`${idTag}: invalid JSON in ${contribRel} (${err.message})`);
          }
          if (cdoc) {
            scanForbiddenPunct(cdoc, contribRel, errors);
            if (cdoc.id !== id) errors.push(`${idTag}: ${contribRel} id must equal "${id}"`);
            if (cdoc.kind !== 'landmark') errors.push(`${idTag}: ${contribRel} kind must equal "landmark"`);
            if (cdoc.license !== 'CC-BY-SA-4.0') errors.push(`${idTag}: ${contribRel} license must equal "CC-BY-SA-4.0"`);
            if (typeof cdoc.attribution !== 'string' || !cdoc.attribution.trim()) errors.push(`${idTag}: ${contribRel} attribution must be a non-empty string`);
            if (cdoc.noBrands !== true) errors.push(`${idTag}: ${contribRel} noBrands must equal true`);
            if (cdoc.ownWork !== true) errors.push(`${idTag}: ${contribRel} ownWork must equal true`);
            if (!Array.isArray(cdoc.files) || !cdoc.files.includes(meta.glb)) {
              errors.push(`${idTag}: ${contribRel} files must include "${meta.glb}"`);
            }
            if (!Array.isArray(cdoc.origin) || cdoc.origin.length !== 2 || !cdoc.origin.every(Number.isFinite)) {
              errors.push(`${idTag}: ${contribRel} origin must be [lon, lat]`);
            } else if (Number.isFinite(hero.lon) && Number.isFinite(hero.lat)) {
              if (Math.abs(cdoc.origin[0] - hero.lon) > 0.01 || Math.abs(cdoc.origin[1] - hero.lat) > 0.01) {
                errors.push(`${idTag}: ${contribRel} origin [${cdoc.origin[0]}, ${cdoc.origin[1]}] does not match hero [lon, lat] [${hero.lon}, ${hero.lat}] within 0.01 deg`);
              }
            }
            const pubDir = path.join(rootDir, 'public');
            const getFile = f => {
              const fp = path.join(pubDir, f);
              return isRegularFile(fp) ? fs.readFileSync(fp) : null;
            };
            const chk = checkManifestDoc(cdoc, id, contribRel, getFile);
            for (const e of chk.errors) errors.push(`${idTag}: ${e}`);
            for (const w of chk.warnings) warnings.push(`${idTag}: ${w}`);
          }
        }
      }

      if (Number.isFinite(hero.lat) && Number.isFinite(hero.lon)) {
        const [x, z] = projector.project(hero.lat, hero.lon);
        allEntries.push({
          id,
          idTag,
          entry,
          x,
          z,
          exclusionRadius: Number.isFinite(hero.exclusionRadius) ? hero.exclusionRadius : 52,
        });
      }
    }
  }

  // 8) Distance clearance checks against existing non-self landmarks and other batch landmarks.
  const existingCoords = existingHeroes
    .filter(h => Number.isFinite(h.lat) && Number.isFinite(h.lon))
    .map(h => {
      const [x, z] = projector.project(h.lat, h.lon);
      const baseRadius = Number.isFinite(h.exclusionRadius) ? h.exclusionRadius : 52;
      let exclusionRadius = baseRadius;
      let poly = null;
      if (Array.isArray(h.exclusionPoly) && h.exclusionPoly.length > 0) {
        const pts = [];
        let maxPolyDist = 0;
        for (const pt of h.exclusionPoly) {
          if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
          const [px, pz] = projector.project(pt[0], pt[1]);
          pts.push(px, pz);
          const dist = Math.hypot(px - x, pz - z);
          if (dist > maxPolyDist) maxPolyDist = dist;
        }
        exclusionRadius = Math.max(baseRadius, maxPolyDist);
        if (pts.length >= 6) poly = new Float64Array(pts);
      } else if (Array.isArray(h.exclusionOutline) && h.exclusionOutline.length > 0) {
        const k = Number.isFinite(h.exclusionScale) ? h.exclusionScale : 1;
        const pts = [];
        let maxPolyDist = 0;
        for (const pt of h.exclusionOutline) {
          if (!Array.isArray(pt) || pt.length < 2 || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
          const px = x + pt[0] * k;
          const pz = z + pt[1] * k;
          pts.push(px, pz);
          const dist = Math.hypot(px - x, pz - z);
          if (dist > maxPolyDist) maxPolyDist = dist;
        }
        exclusionRadius = Math.max(baseRadius, maxPolyDist);
        if (pts.length >= 6) poly = new Float64Array(pts);
      }
      return {
        id: h.id,
        x,
        z,
        exclusionRadius,
        poly,
        margin: Number.isFinite(h.exclusionMargin) ? h.exclusionMargin : 0,
      };
    });

  for (let i = 0; i < allEntries.length; i++) {
    const a = allEntries[i];
    for (const ex of existingCoords) {
      if (ex.id === a.id) continue;
      if (ex.poly) {
        if (pipFlat(a.x, a.z, ex.poly)) {
          errors.push(`${a.idTag}: lies inside exclusionPoly of existing landmark "${ex.id}"`);
          continue;
        }
        const polyDist = edgeDistFlat(a.x, a.z, ex.poly);
        const minPolyEx = a.exclusionRadius + ex.margin + 10;
        if (polyDist < minPolyEx) {
          errors.push(`${a.idTag}: overlaps exclusionPoly of existing landmark "${ex.id}" (${polyDist.toFixed(1)} m < ${minPolyEx.toFixed(1)} m)`);
          continue;
        }
      }
      const d = Math.hypot(a.x - ex.x, a.z - ex.z);
      const minEx = ex.exclusionRadius + a.exclusionRadius + 10;
      if (d < minEx) {
        errors.push(`${a.idTag}: overlaps exclusion zone of existing landmark "${ex.id}" (${d.toFixed(1)} m < ${minEx.toFixed(1)} m)`);
      } else if (d < minClearance) {
        errors.push(`${a.idTag}: too close to existing landmark "${ex.id}" (${d.toFixed(1)} m < ${minClearance} m clearance)`);
      }
    }
    for (let j = i + 1; j < allEntries.length; j++) {
      const b = allEntries[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      const minEx = a.exclusionRadius + b.exclusionRadius + 10;
      if (d < minEx) {
        errors.push(`${a.idTag}: overlaps exclusion zone of batch landmark "${b.id}" (${d.toFixed(1)} m < ${minEx.toFixed(1)} m)`);
      } else if (d < minClearance) {
        errors.push(`${a.idTag}: too close to batch landmark "${b.id}" (${d.toFixed(1)} m < ${minClearance} m clearance)`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    batchCount: parsedBatches.length,
    landmarkCount: allEntries.length,
    errors,
    warnings,
    batches: parsedBatches,
  };
}

/**
 * Validate and (unless checkOnly) idempotently merge batch manifests into the 4 shared JSON files
 * while preserving each file's exact byte-level JSON serialization format.
 */
export function registerBatches({
  rootDir = DEFAULT_ROOT,
  batchPaths = [],
  checkOnly = false,
  upsert = false,
  minClearance = 500,
} = {}) {
  const validation = validateBatches({ rootDir, batchPaths, upsert, minClearance });
  if (!validation.ok || checkOnly || validation.batchCount === 0) {
    return { ...validation, written: false };
  }

  const { wsPath, lmPath, tcPath, enPath, ws, lm, tc, en } = loadSharedFiles(rootDir);
  const projector = createProjector(rootDir);
  if (!Array.isArray(ws.heroLandmarks)) ws.heroLandmarks = [];
  if (!ws.landmarkDemY || typeof ws.landmarkDemY !== 'object') ws.landmarkDemY = {};
  if (!Array.isArray(lm.meta)) lm.meta = [];
  if (!Array.isArray(tc.circles)) tc.circles = [];

  let upserted = 0;
  for (const { doc } of validation.batches) {
    for (const item of doc.landmarks) {
      const { hero, demY, meta, treeClear, i18n } = item;

      // 1) world-static.json heroLandmarks (exact field order) & landmarkDemY
      const heroOrdered = {
        id: hero.id,
        name: hero.name,
        gu: hero.gu,
        lat: hero.lat,
        lon: hero.lon,
        h: hero.h,
        exclusionRadius: hero.exclusionRadius,
        kr: hero.kr,
        est: hero.est,
      };
      const heroIdx = ws.heroLandmarks.findIndex(h => h.id === hero.id);
      const prevHero = heroIdx >= 0 ? ws.heroLandmarks[heroIdx] : null;
      if (heroIdx >= 0) ws.heroLandmarks[heroIdx] = heroOrdered;
      else ws.heroLandmarks.push(heroOrdered);

      ws.landmarkDemY[hero.id] = demY;

      // 2) landmarks-meta.json meta (exact field order)
      const metaOrdered = {
        id: meta.id,
        r: meta.r,
        far: meta.far,
        near: meta.near,
        pre: meta.pre,
        ev: meta.ev,
        approxFacade: meta.approxFacade,
        approxDims: meta.approxDims,
        emissiveNight: meta.emissiveNight,
        glb: meta.glb,
        ry: meta.ry,
        coll: meta.coll,
        yOff: meta.yOff,
      };
      const metaIdx = lm.meta.findIndex(m => m.id === meta.id);
      if (metaIdx >= 0) lm.meta[metaIdx] = metaOrdered;
      else lm.meta.push(metaOrdered);

      // 3) landmark-tree-clear.json circles (local replace ONLY when upserting an existing hero within local anchor range)
      const [tLat, tLon, tRad, tComment] = treeClear;
      const normalizedCircle = [tLat, tLon, tRad, tComment];
      const maxAnchorDist = Math.max(250, tRad + hero.exclusionRadius);
      const canReplaceExisting = Boolean(
        upsert
        && prevHero
        && Number.isFinite(prevHero.lat)
        && Number.isFinite(prevHero.lon)
      );
      let replacedIdx = -1;
      const nextCircles = [];
      for (let ci = 0; ci < tc.circles.length; ci++) {
        const c = tc.circles[ci];
        const validCoords = Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]);
        const sameCoord = validCoords
          && Math.abs(c[0] - tLat) <= 1e-4 && Math.abs(c[1] - tLon) <= 1e-4;
        const sameComment = Array.isArray(c) && c[3] === tComment && validCoords;
        let isOwnExistingCircle = false;
        if (canReplaceExisting && (sameComment || sameCoord)) {
          const dPrev = projector.dist(c[0], c[1], prevHero.lat, prevHero.lon);
          const dHero = projector.dist(c[0], c[1], hero.lat, hero.lon);
          isOwnExistingCircle = dPrev <= 250 && dHero <= maxAnchorDist;
        }
        if (isOwnExistingCircle) {
          if (replacedIdx === -1) {
            replacedIdx = nextCircles.length;
            nextCircles.push(normalizedCircle);
          }
          // Skip any duplicate matches associated with this landmark.
        } else {
          nextCircles.push(c);
        }
      }
      if (replacedIdx === -1) nextCircles.push(normalizedCircle);
      tc.circles = nextCircles;

      // 4) public/i18n/en.json merge
      for (const [k, v] of Object.entries(i18n)) {
        en[k] = v;
      }

      upserted++;
    }
  }

  const stringifyPreserveNegZero = (obj, space) =>
    JSON.stringify(obj, (_k, v) => (Object.is(v, -0) ? '__NEG_ZERO__' : v), space)
      .replaceAll('"__NEG_ZERO__"', '-0');

  // Write with exact byte-level formats verified against existing repository files:
  // - world-static.json: 2-space pretty JSON WITH trailing LF
  fs.writeFileSync(wsPath, JSON.stringify(ws, null, 2) + '\n', 'utf8');
  // - landmarks-meta.json: 1-line minified JSON WITHOUT trailing LF (preserve -0 for strict deepEqual)
  fs.writeFileSync(lmPath, stringifyPreserveNegZero(lm), 'utf8');
  // - landmark-tree-clear.json: 2-space pretty JSON WITHOUT trailing LF
  fs.writeFileSync(tcPath, JSON.stringify(tc, null, 2), 'utf8');
  // - en.json: 2-space pretty JSON WITH trailing LF
  fs.writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n', 'utf8');

  // Wire batch testFile into package.json test:oss when package.json exists in rootDir
  // (isolated synthetic test roots in tests/heritage-park-kit.mjs omit package.json).
  const pkgPath = path.join(rootDir, 'package.json');
  if (isRegularFile(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkg?.scripts && typeof pkg.scripts['test:oss'] === 'string') {
      const existingCmds = new Set(pkg.scripts['test:oss'].split(/\s*&&\s*/).map(s => s.trim()).filter(Boolean));
      let pkgDirty = false;
      for (const { doc } of validation.batches) {
        if (typeof doc.testFile === 'string' && doc.testFile.trim()) {
          const cmd = `node ${doc.testFile.trim()}`;
          if (!existingCmds.has(cmd)) {
            pkg.scripts['test:oss'] = pkg.scripts['test:oss'].trim()
              ? `${pkg.scripts['test:oss']} && ${cmd}`
              : cmd;
            existingCmds.add(cmd);
            pkgDirty = true;
          }
        }
      }
      if (pkgDirty) {
        fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
      }
    }
  }

  return { ...validation, written: true, upserted };
}

function parseCliArgs(argv) {
  const opts = {
    rootDir: DEFAULT_ROOT,
    batchPaths: [],
    checkOnly: false,
    upsert: false,
    minClearance: 500,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check' || arg === '--dry-run') {
      opts.checkOnly = true;
    } else if (arg === '--upsert') {
      opts.upsert = true;
    } else if (arg === '--batch') {
      const next = argv[++i];
      if (!next) throw new Error('--batch requires a file path');
      opts.batchPaths.push(next);
    } else if (arg === '--min-clearance') {
      const next = Number(argv[++i]);
      if (!Number.isFinite(next) || next < 0) throw new Error('--min-clearance requires a non-negative number');
      opts.minClearance = next;
    } else if (arg === '--root') {
      const next = argv[++i];
      if (!next) throw new Error('--root requires a directory path');
      opts.rootDir = path.resolve(next);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    const res = registerBatches(opts);
    for (const w of res.warnings) console.warn(`[register-batches] WARN: ${w}`);
    if (!res.ok) {
      for (const e of res.errors) console.error(`[register-batches] ERROR: ${e}`);
      console.error(`[register-batches] FAILED with ${res.errors.length} error(s)`);
      process.exit(1);
    }
    const mode = opts.checkOnly ? 'CHECK OK' : (res.written ? 'REGISTERED' : 'NO-OP OK');
    console.log(`[register-batches] ${mode}: ${res.batchCount} batch(es), ${res.landmarkCount} landmark(s)`);
  } catch (err) {
    console.error(`[register-batches] ERROR: ${err.message}`);
    process.exit(1);
  }
}

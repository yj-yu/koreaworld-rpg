// Tier 2: Boundary, Budget, Grounding, Walkability & Spatial Hygiene (5 checks x 17 = 85 checks)

import { TARGET_LANDMARKS } from './lib/catalog.mjs';
import {
  KINDS,
  ALLOWED_EXT,
  BROKEN_EXT,
  haversineMeters,
  validateCollBoxes,
  findForbiddenPunctuation,
  findForbiddenPunctuationInJson,
} from './lib/inspect.mjs';

function makeCheck(id, passed, detail) {
  return { id, passed: Boolean(passed), detail };
}

export async function runTier2(ctx) {
  const checks = [];
  const ws = ctx.getWorldStatic();
  const lm = ctx.getLandmarksMeta();
  const tc = ctx.getTreeClear();
  const en = ctx.getEnJson();
  const batches = ctx.getBatchManifests();

  const heroes = Array.isArray(ws.data?.heroLandmarks) ? ws.data.heroLandmarks : [];
  const metaArr = Array.isArray(lm.data?.meta) ? lm.data.meta : [];
  const circles = Array.isArray(tc.data?.circles) ? tc.data.circles : [];
  const enMap = en.data && typeof en.data === 'object' ? en.data : {};

  // Map landmark id -> batch raw text (if present) for punctuation checks
  const batchByLandmarkId = new Map();
  for (const b of batches) {
    if (Array.isArray(b.data?.landmarks)) {
      for (const entry of b.data.landmarks) {
        const lid = entry?.hero?.id || entry?.meta?.id;
        if (lid) batchByLandmarkId.set(lid, b);
      }
    }
  }

  const K = KINDS.landmark;

  for (const target of TARGET_LANDMARKS) {
    const matchingHeroes = heroes.filter(h => h && h.id === target.id);
    const hero = matchingHeroes.length === 1 ? matchingHeroes[0] : null;
    const matchingMeta = metaArr.filter(m => m && m.id === target.id);
    const meta = matchingMeta.length === 1 ? matchingMeta[0] : null;
    const relGlb = meta?.glb || `models/heroes/${target.id}.glb`;
    const glbRes = await ctx.getGlbInspection(relGlb);
    const glb = glbRes.error ? null : glbRes.info;

    // Check 1: landmark-budgets
    {
      const errs = [];
      if (!glb) {
        errs.push(glbRes.error || 'GLB unavailable');
      } else {
        if (glb.bytes > K.maxBytes) errs.push(`bytes=${glb.bytes} > ${K.maxBytes}`);
        if (glb.triangles > K.maxTris) errs.push(`triangles=${glb.triangles} > ${K.maxTris}`);
        if (glb.drawCalls < 1 || glb.drawCalls > K.maxMeshes) {
          errs.push(`drawCalls=${glb.drawCalls} exceeds hard cap ${K.maxMeshes}`);
        } else if (glb.drawCalls > 4) {
          errs.push(`drawCalls=${glb.drawCalls} exceeds heritage park target cap 4`);
        }
        if (glb.textures.length > K.maxTex) errs.push(`textures=${glb.textures.length} > ${K.maxTex}`);
        if (glb.maxExtent > K.maxExtent) errs.push(`maxExtent=${glb.maxExtent.toFixed(2)} > ${K.maxExtent}`);
        if (glb.maxExtent < 0.02) errs.push(`maxExtent=${glb.maxExtent.toFixed(4)} < 0.02`);
        for (const ext of glb.ext) {
          if (BROKEN_EXT.has(ext)) errs.push(`disallowed extension: ${ext}`);
          else if (!ALLOWED_EXT.has(ext)) errs.push(`unknown extension: ${ext}`);
        }
        if (glb.assetChecks.errors.length > 0) {
          errs.push(`checkGlbStats errors: ${glb.assetChecks.errors.join(' | ')}`);
        }
      }
      checks.push(makeCheck(
        `T2.1:${target.id}:landmark-budgets`,
        errs.length === 0,
        errs.length === 0
          ? `bytes=${glb.bytes}, tris=${glb.triangles}, draws=${glb.drawCalls}, extent=${glb.maxExtent.toFixed(1)}m`
          : errs.join('; ')
      ));
    }

    // Check 2: grounding-skirt-height
    {
      const errs = [];
      if (!glb) {
        errs.push('GLB unavailable');
      } else {
        const minY = glb.min[1];
        const maxY = glb.max[1];
        if (!Number.isFinite(minY) || minY < -10.0 || minY > 0.05) {
          errs.push(`minY=${minY} outside [-10.0, 0.05]`);
        }
        if (!hero) {
          errs.push('missing heroLandmarks entry');
        } else if (!Number.isFinite(maxY) || Math.abs(maxY - hero.h) > 0.8) {
          errs.push(`maxY=${maxY} differs from hero.h=${hero.h} by > 0.8 m`);
        }
      }
      if (!meta) {
        errs.push('missing landmarks-meta entry');
      } else if (!Number.isFinite(meta.yOff) || meta.yOff < -1.2 || meta.yOff > 0.5) {
        errs.push(`meta.yOff=${meta.yOff} outside [-1.2, 0.5]`);
      }
      checks.push(makeCheck(
        `T2.2:${target.id}:grounding-skirt-height`,
        errs.length === 0,
        errs.length === 0
          ? `minY=${glb.min[1].toFixed(2)}m, maxY=${glb.max[1].toFixed(2)}m (h=${hero.h}), yOff=${meta.yOff}`
          : errs.join('; ')
      ));
    }

    // Check 3: culling-and-tree-clear
    {
      const errs = [];
      let halfDiag = 0;
      let requiredR = 0;
      if (!glb || !meta) {
        errs.push('missing GLB or meta');
      } else {
        halfDiag = Math.hypot(glb.spanX, glb.spanZ) / 2;
        requiredR = Math.ceil(halfDiag);
        if (!Number.isFinite(meta.r) || meta.r < requiredR) {
          errs.push(`meta.r=${meta.r} < required half-diag ${requiredR}`);
        } else {
          const maxOriginR = Math.hypot(
            Math.max(Math.abs(glb.min[0]), Math.abs(glb.max[0])),
            Math.max(Math.abs(glb.min[2]), Math.abs(glb.max[2]))
          );
          if (maxOriginR > meta.r + 3.0) {
            errs.push(`GLB max horizontal radius from origin (${maxOriginR.toFixed(1)}m) exceeds meta.r + 3m (${(meta.r + 3.0).toFixed(1)}m)`);
          }
        }
      }
      let matchedCircle = null;
      const minTreeClearR = glb ? Math.max(10, Math.floor(halfDiag)) : 10;
      if (!hero) {
        errs.push('missing heroLandmarks entry');
      } else {
        let bestDist = Infinity;
        let bestQualified = null;
        let bestAnyWithin50 = null;
        for (const c of circles) {
          if (!Array.isArray(c) || c.length < 3) continue;
          const [clat, clon, crad] = c;
          if (!Number.isFinite(clat) || !Number.isFinite(clon) || !Number.isFinite(crad) || crad <= 0) continue;
          const d = haversineMeters(hero.lat, hero.lon, clat, clon);
          if (d < bestDist) bestDist = d;
          if (d <= 50) {
            if (!bestAnyWithin50 || d < bestAnyWithin50.d) {
              bestAnyWithin50 = { d, r: crad };
            }
            if (crad >= minTreeClearR && (!bestQualified || d < bestQualified.d)) {
              bestQualified = { d, r: crad };
            }
          }
        }
        matchedCircle = bestQualified || bestAnyWithin50;
        if (!matchedCircle) {
          errs.push(`no landmark-tree-clear circle within 50 m (nearest=${Number.isFinite(bestDist) ? bestDist.toFixed(1) + ' m' : 'none'})`);
        } else if (matchedCircle.r < minTreeClearR) {
          errs.push(`landmark-tree-clear circle radius ${matchedCircle.r}m < required ${minTreeClearR}m`);
        }
      }
      checks.push(makeCheck(
        `T2.3:${target.id}:culling-and-tree-clear`,
        errs.length === 0,
        errs.length === 0
          ? `meta.r=${meta.r} >= ${requiredR}, treeClear r=${matchedCircle.r}m >= ${minTreeClearR}m (dist=${matchedCircle.d.toFixed(1)}m)`
          : errs.join('; ')
      ));
    }

    // Check 4: walkable-collision
    {
      const errs = [];
      let collRes = null;
      if (!glb || !meta || !hero) {
        errs.push('missing GLB, meta, or hero');
      } else {
        collRes = validateCollBoxes(meta.coll, hero.h, glb.bounds, meta.ry ?? 0);
        if (!collRes.valid) errs.push(...collRes.errors);
        if (!(collRes.collArea > 0)) errs.push(`collArea=${collRes.collArea} must be > 0`);
        if (!(collRes.clippedCollArea > 0)) {
          errs.push('coll boxes do not overlap GLB footprint (clippedCollArea=0)');
        }
        if (collRes.displacedBoxes.length > 0) {
          errs.push(`displaced coll box(es) outside GLB footprint + 2m margin: indices [${collRes.displacedBoxes.join(', ')}]`);
        }
        if (!(collRes.footprintArea > 0)) errs.push('GLB footprintArea must be > 0');
        else if (!(collRes.collRatio < 0.85 - 1e-9)) {
          errs.push(`collArea/footprintArea=${(collRes.collRatio * 100).toFixed(1)}% >= 85% (blocks walkable park grounds)`);
        }
      }
      checks.push(makeCheck(
        `T2.4:${target.id}:walkable-collision`,
        errs.length === 0,
        errs.length === 0
          ? `boxes=${collRes.count}, json=${collRes.serializedBytes}B, ratio=${(collRes.collRatio * 100).toFixed(1)}%`
          : errs.join('; ')
      ));
    }

    // Check 5: dedup-spatial-hygiene
    {
      const errs = [];
      if (matchingHeroes.length !== 1) errs.push(`heroLandmarks duplicate/missing count=${matchingHeroes.length}`);
      if (matchingMeta.length !== 1) errs.push(`landmarks-meta duplicate/missing count=${matchingMeta.length}`);

      if (hero) {
        if (!(hero.lon > 124 && hero.lon < 132 && hero.lat > 33 && hero.lat < 39)) {
          errs.push(`hero coords (${hero.lat}, ${hero.lon}) outside Korea bounds`);
        }
        let minPeerDist = Infinity;
        let nearestId = null;
        for (const other of heroes) {
          if (!other || other.id === target.id) continue;
          if (!Number.isFinite(other.lat) || !Number.isFinite(other.lon)) continue;
          const d = haversineMeters(hero.lat, hero.lon, other.lat, other.lon);
          if (d < minPeerDist) {
            minPeerDist = d;
            nearestId = other.id;
          }
        }
        if (minPeerDist <= 450) {
          errs.push(`within 450 m of "${nearestId}" (${minPeerDist.toFixed(1)} m)`);
        }
        if (findForbiddenPunctuation(hero.name).length > 0) errs.push('forbidden punctuation in hero.name');
        if (findForbiddenPunctuation(hero.gu).length > 0) errs.push('forbidden punctuation in hero.gu');
        if (typeof enMap[hero.name] === 'string' && findForbiddenPunctuation(enMap[hero.name]).length > 0) {
          errs.push('forbidden punctuation in en.json[hero.name]');
        }
        if (typeof enMap[hero.gu] === 'string' && findForbiddenPunctuation(enMap[hero.gu]).length > 0) {
          errs.push('forbidden punctuation in en.json[hero.gu]');
        }
      }

      const man = ctx.getManifest(target.id);
      if (man.exists && man.data) {
        const origin = man.data.origin;
        if (!Array.isArray(origin) || origin.length !== 2 || !(origin[0] > 124 && origin[0] < 132 && origin[1] > 33 && origin[1] < 39)) {
          errs.push(`manifest origin ${JSON.stringify(origin)} outside Korea bounds [124..132, 33..39]`);
        }
        if (findForbiddenPunctuationInJson(man.raw, man.data).length > 0) {
          errs.push(`forbidden punctuation in contributions/assets/${target.id}.json`);
        }
      }

      const batchObj = batchByLandmarkId.get(target.id);
      if (batchObj && findForbiddenPunctuationInJson(batchObj.raw, batchObj.data).length > 0) {
        errs.push(`forbidden punctuation in ${batchObj.relPath}`);
      }

      checks.push(makeCheck(
        `T2.5:${target.id}:dedup-spatial-hygiene`,
        errs.length === 0,
        errs.length === 0 ? 'unique ID, >450 m clearance, Korea bounds, clean punctuation' : errs.join('; ')
      ));
    }
  }

  const passed = checks.filter(c => c.passed).length;
  return { tier: 2, checks, passed, failed: checks.length - passed };
}

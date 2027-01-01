// Tier 1: Functional Feature Verification (6 checks x 17 landmarks = 102 checks)

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { TARGET_LANDMARKS } from './lib/catalog.mjs';
import { checkManifestDoc, findForbiddenPunctuation } from './lib/inspect.mjs';

const HANGUL_RE = /[가-힣]/;
const HANGUL_ANY_RE = /[\uAC00-\uD7A3\u1100-\u11FF\u3130-\u318F]/;

function makeCheck(id, passed, detail) {
  return { id, passed: Boolean(passed), detail };
}

export async function runTier1(ctx) {
  const checks = [];
  const ws = ctx.getWorldStatic();
  const lm = ctx.getLandmarksMeta();
  const en = ctx.getEnJson();

  const heroes = Array.isArray(ws.data?.heroLandmarks) ? ws.data.heroLandmarks : [];
  const demYMap = ws.data?.landmarkDemY && typeof ws.data.landmarkDemY === 'object' ? ws.data.landmarkDemY : {};
  const metaArr = Array.isArray(lm.data?.meta) ? lm.data.meta : [];
  const enMap = en.data && typeof en.data === 'object' ? en.data : {};

  for (const target of TARGET_LANDMARKS) {
    const matchingHeroes = heroes.filter(h => h && h.id === target.id);
    const hero = matchingHeroes.length === 1 ? matchingHeroes[0] : null;
    const matchingMeta = metaArr.filter(m => m && m.id === target.id);
    const meta = matchingMeta.length === 1 ? matchingMeta[0] : null;
    const expectedGlb = `models/heroes/${target.id}.glb`;

    // Check 1: hero-registration
    {
      const errs = [];
      if (matchingHeroes.length !== 1) {
        errs.push(`expected 1 heroLandmarks entry, found ${matchingHeroes.length}`);
      } else {
        if (typeof hero.name !== 'string' || !HANGUL_RE.test(hero.name)) {
          errs.push(`hero.name missing Korean text: ${JSON.stringify(hero.name)}`);
        } else if (!target.keywords.some(kw => hero.name.includes(kw))) {
          errs.push(`hero.name "${hero.name}" missing expected keyword (${target.keywords.join(' | ')})`);
        }
        if (typeof hero.gu !== 'string' || !hero.gu.startsWith(target.provincePrefix)) {
          errs.push(`hero.gu "${hero.gu}" does not start with "${target.provincePrefix}"`);
        }
        if (hero.kr !== 1) errs.push(`hero.kr must be 1, got ${hero.kr}`);
        if (hero.est !== 1) errs.push(`hero.est must be 1, got ${hero.est}`);
        if (!Number.isFinite(hero.lat) || !Number.isFinite(hero.lon)) {
          errs.push(`non-finite lat/lon: (${hero.lat}, ${hero.lon})`);
        } else {
          const dLat = Math.abs(hero.lat - target.lat);
          const dLon = Math.abs(hero.lon - target.lon);
          if (dLat > 0.02 || dLon > 0.02) {
            errs.push(`coords (${hero.lat}, ${hero.lon}) drift > 0.02 deg from target (${target.lat}, ${target.lon})`);
          }
        }
        if (!Number.isFinite(hero.h) || hero.h <= 0) {
          errs.push(`hero.h must be finite > 0, got ${hero.h}`);
        }
        if (!Number.isFinite(hero.exclusionRadius) || hero.exclusionRadius <= 0) {
          errs.push(`hero.exclusionRadius must be finite > 0, got ${hero.exclusionRadius}`);
        }
      }
      checks.push(makeCheck(
        `T1.1:${target.id}:hero-registration`,
        errs.length === 0,
        errs.length === 0 ? `registered "${hero.name}" (${hero.gu})` : errs.join('; ')
      ));
    }

    // Check 2: dem-elevation
    {
      const val = demYMap[target.id];
      const ok = typeof val === 'number' && Number.isFinite(val) && val >= -5 && val <= 2000;
      checks.push(makeCheck(
        `T1.2:${target.id}:dem-elevation`,
        ok,
        ok ? `landmarkDemY=${val} m` : `invalid landmarkDemY[${target.id}]=${JSON.stringify(val)} (expected [-5, 2000])`
      ));
    }

    // Check 3: meta-registration
    {
      const errs = [];
      if (matchingMeta.length !== 1) {
        errs.push(`expected 1 landmarks-meta entry, found ${matchingMeta.length}`);
      } else {
        if (meta.glb !== expectedGlb) errs.push(`meta.glb="${meta.glb}", expected "${expectedGlb}"`);
        if (meta.approxFacade !== true) errs.push(`meta.approxFacade must be true, got ${meta.approxFacade}`);
        if (meta.approxDims !== true) errs.push(`meta.approxDims must be true, got ${meta.approxDims}`);
        if (meta.far !== false) errs.push(`meta.far must be false, got ${meta.far}`);
        if (!Number.isFinite(meta.emissiveNight) || meta.emissiveNight <= 0) {
          errs.push(`meta.emissiveNight must be finite > 0, got ${meta.emissiveNight}`);
        }
        if (!Number.isFinite(meta.r) || meta.r <= 0) errs.push(`meta.r must be finite > 0, got ${meta.r}`);
        if (!Number.isFinite(meta.yOff)) errs.push(`meta.yOff must be finite, got ${meta.yOff}`);
        if (!Array.isArray(meta.coll)) errs.push('meta.coll must be an Array');
      }
      checks.push(makeCheck(
        `T1.3:${target.id}:meta-registration`,
        errs.length === 0,
        errs.length === 0 ? `meta ok (r=${meta.r}, yOff=${meta.yOff}, emissiveNight=${meta.emissiveNight})` : errs.join('; ')
      ));
    }

    // Check 4: cc0-manifest
    {
      const errs = [];
      const man = ctx.getManifest(target.id);
      if (!man.exists) {
        errs.push(`missing contributions/assets/${target.id}.json`);
      } else if (man.error || !man.data) {
        errs.push(`invalid manifest JSON: ${man.error}`);
      } else {
        const doc = man.data;
        const pubDir = path.join(ctx.root, 'public');
        const getFile = rel => {
          const full = path.join(pubDir, rel);
          return existsSync(full) ? readFileSync(full) : null;
        };
        const res = checkManifestDoc(doc, target.id, `contributions/assets/${target.id}.json`, getFile);
        if (res.errors.length > 0) errs.push(`checkManifestDoc errors: ${res.errors.join(' | ')}`);
        if (doc.id !== target.id) errs.push(`doc.id="${doc.id}" !== "${target.id}"`);
        if (doc.kind !== 'landmark') errs.push(`doc.kind="${doc.kind}" !== "landmark"`);
        if (doc.license !== 'CC-BY-SA-4.0') errs.push(`doc.license="${doc.license}" !== "CC-BY-SA-4.0"`);
        if (typeof doc.attribution !== 'string' || !doc.attribution.trim()) errs.push(`doc.attribution must be non-empty`);
        if (doc.ownWork !== true) errs.push(`doc.ownWork must be true`);
        if (doc.noBrands !== true) errs.push(`doc.noBrands must be true`);
        if (doc.aiAssisted !== true) errs.push(`doc.aiAssisted must be true`);

        const refLon = hero ? hero.lon : target.lon;
        const refLat = hero ? hero.lat : target.lat;
        const tol = hero ? 0.001 : 0.02;
        if (!Array.isArray(doc.origin) || doc.origin.length !== 2 || !doc.origin.every(Number.isFinite)) {
          errs.push(`doc.origin must be [lon, lat], got ${JSON.stringify(doc.origin)}`);
        } else {
          const [oLon, oLat] = doc.origin;
          if (Math.abs(oLon - refLon) > tol || Math.abs(oLat - refLat) > tol) {
            errs.push(`doc.origin [${oLon}, ${oLat}] does not match [lon, lat]=[${refLon}, ${refLat}] within ${tol} deg`);
          }
        }
        const expectedFile = meta?.glb || expectedGlb;
        if (!Array.isArray(doc.files) || doc.files.length !== 1 || doc.files[0] !== expectedFile) {
          errs.push(`doc.files=${JSON.stringify(doc.files)} !== [${JSON.stringify(expectedFile)}]`);
        }
      }
      checks.push(makeCheck(
        `T1.4:${target.id}:cc0-manifest`,
        errs.length === 0,
        errs.length === 0 ? `CC-BY-SA-4.0 manifest valid` : errs.join('; ')
      ));
    }

    // Check 5: glb-validator-and-i18n
    let glbInfo = null;
    {
      const errs = [];
      const relGlb = meta?.glb || expectedGlb;
      const glbRes = await ctx.getGlbInspection(relGlb);
      if (glbRes.error) {
        errs.push(glbRes.error);
      } else {
        glbInfo = glbRes.info;
        if (glbInfo.validatorErrors !== 0 || glbInfo.validatorWarnings !== 0) {
          const sample = glbInfo.validatorMessages.slice(0, 3).map(m => `${m.code}:${m.message}`).join(' | ');
          errs.push(`gltf-validator errors=${glbInfo.validatorErrors}, warnings=${glbInfo.validatorWarnings}${sample ? ' (' + sample + ')' : ''}`);
        }
      }
      if (!hero) {
        errs.push('cannot verify i18n without heroLandmarks entry');
      } else {
        for (const field of ['name', 'gu']) {
          const ko = hero[field];
          const tr = enMap[ko];
          if (typeof tr !== 'string' || tr.trim().length === 0) {
            errs.push(`en.json missing translation for hero.${field}="${ko}"`);
          } else {
            if (HANGUL_ANY_RE.test(tr)) errs.push(`en.json["${ko}"] contains Hangul: "${tr}"`);
            const punct = findForbiddenPunctuation(tr);
            if (punct.length > 0) errs.push(`en.json["${ko}"] contains forbidden punctuation ${punct[0].codePoint}`);
          }
        }
      }
      checks.push(makeCheck(
        `T1.5:${target.id}:glb-validator-and-i18n`,
        errs.length === 0,
        errs.length === 0 ? `gltf-validator 0/0, i18n ok` : errs.join('; ')
      ));
    }

    // Check 6: heritage-park-richness
    {
      const errs = [];
      if (!glbInfo) {
        errs.push('GLB unavailable for richness inspection');
      } else {
        if (glbInfo.triangles < 1200) {
          errs.push(`triangles=${glbInfo.triangles} < 1200`);
        }
        if (!(glbInfo.spanX >= 18 || glbInfo.spanZ >= 18)) {
          errs.push(`footprint span (${glbInfo.spanX.toFixed(1)}m x ${glbInfo.spanZ.toFixed(1)}m) < 18m (missing park grounds)`);
        }
        if (glbInfo.glowMeshes.length < 1) {
          errs.push('no night-glow emissive bucket detected per src/landmarks/index.js contract');
        }
      }
      checks.push(makeCheck(
        `T1.6:${target.id}:heritage-park-richness`,
        errs.length === 0,
        errs.length === 0
          ? `tris=${glbInfo.triangles}, span=${glbInfo.spanX.toFixed(1)}x${glbInfo.spanZ.toFixed(1)}m, glowMeshes=${glbInfo.glowMeshes.length}`
          : errs.join('; ')
      ));
    }
  }

  const passed = checks.filter(c => c.passed).length;
  return { tier: 1, checks, passed, failed: checks.length - passed };
}

#!/usr/bin/env node
// Idempotent integrator for reusable Korean archetype landmark catalogs under
// scripts/regional-landmarks/reusable/*.json.
// Merges hero entries, DEM elevations, landmarks-meta (strict 1-line JSON),
// Korean-to-English i18n strings, and test:oss wiring without duplicating shared GLBs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const REUSABLE_DIR = path.join(__dirname, 'reusable');

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function main() {
  const args = process.argv.slice(2);
  const files = args.length
    ? args.map(a => path.resolve(ROOT, a))
    : fs.readdirSync(REUSABLE_DIR).filter(f => f.endsWith('.json')).sort().map(f => path.join(REUSABLE_DIR, f));

  const ws = readJson('public/data/world-static.json');
  const lm = readJson('public/data/landmarks-meta.json');
  const tc = readJson('public/data/landmark-tree-clear.json');
  const en = readJson('public/i18n/en.json');
  const pkg = readJson('package.json');

  const heroIdx = new Map(ws.heroLandmarks.map((h, i) => [h.id, i]));
  const metaIdx = new Map(lm.meta.map((m, i) => [m.id, i]));
  const tcIdx = new Map(tc.circles.map((c, i) => [c[3], i]));

  let added = 0;
  let updated = 0;
  let tcAdded = 0;
  let i18nAdded = 0;
  const testsAdded = [];

  for (const fp of files) {
    const doc = JSON.parse(fs.readFileSync(fp, 'utf8'));
    const entries = Array.isArray(doc.landmarks) ? doc.landmarks : [];

    if (doc.i18n && typeof doc.i18n === 'object') {
      for (const [k, v] of Object.entries(doc.i18n)) {
        if (!(k in en)) {
          en[k] = v;
          i18nAdded++;
        }
      }
    }

    for (const entry of entries) {
      const { hero, demY, meta, treeClear, i18n } = entry;
      // A place whose model belongs to a larger one (a building of a campus) has no meta.
      if (!hero?.id || meta && !meta.id) {
        throw new Error(`${path.basename(fp)}: invalid landmark entry missing hero.id or meta.id`);
      }

      // A site that has gained its own model keeps it: rerunning a shared catalog must not put the archetype back.
      if (meta && lm.meta[metaIdx.get(meta.id)]?.glb === `models/heroes/${meta.id}.glb` && meta.glb.includes('/shared-kr-')) continue;

      if (heroIdx.has(hero.id)) {
        ws.heroLandmarks[heroIdx.get(hero.id)] = hero;
        updated++;
      } else {
        heroIdx.set(hero.id, ws.heroLandmarks.length);
        ws.heroLandmarks.push(hero);
        added++;
      }

      if (Number.isFinite(demY)) {
        ws.landmarkDemY[hero.id] = demY;
      }

      if (!meta) {
        const at = metaIdx.get(hero.id);
        if (at !== undefined) lm.meta[at] = null; // it had a model of its own before
      } else if (metaIdx.has(meta.id)) {
        lm.meta[metaIdx.get(meta.id)] = meta;
      } else {
        metaIdx.set(meta.id, lm.meta.length);
        lm.meta.push(meta);
      }

      if (Array.isArray(treeClear) && treeClear.length >= 4) {
        const key = treeClear[3];
        if (tcIdx.has(key)) {
          tc.circles[tcIdx.get(key)] = treeClear;
        } else {
          tcIdx.set(key, tc.circles.length);
          tc.circles.push(treeClear);
          tcAdded++;
        }
      }

      if (i18n && typeof i18n === 'object') {
        for (const [k, v] of Object.entries(i18n)) {
          if (!(k in en)) {
            en[k] = v;
            i18nAdded++;
          }
        }
      }
    }

    if (doc.testFile && typeof doc.testFile === 'string') {
      const cmd = `node ${doc.testFile}`;
      if (!pkg.scripts['test:oss'].includes(cmd)) {
        pkg.scripts['test:oss'] += ` && ${cmd}`;
        testsAdded.push(doc.testFile);
      }
    }
  }

  lm.meta = lm.meta.filter(Boolean);

  const stringifyPreserveNegZero = (obj, space) =>
    JSON.stringify(obj, (_k, v) => (Object.is(v, -0) ? '__NEG_ZERO__' : v), space).replaceAll('"__NEG_ZERO__"', '-0');

  fs.writeFileSync(path.join(ROOT, 'public/data/world-static.json'), JSON.stringify(ws, null, 2) + '\n');
  // Strictly 1-line JSON for landmarks-meta.json (required by T3.01:landmarks-meta-one-line)
  fs.writeFileSync(path.join(ROOT, 'public/data/landmarks-meta.json'), stringifyPreserveNegZero(lm));
  fs.writeFileSync(path.join(ROOT, 'public/data/landmark-tree-clear.json'), JSON.stringify(tc, null, 2) + '\n');
  fs.writeFileSync(path.join(ROOT, 'public/i18n/en.json'), JSON.stringify(en, null, 2) + '\n');
  fs.writeFileSync(path.join(ROOT, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');

  console.log(`[register-reusable] processed ${files.length} catalog(s): added=${added}, updated=${updated}, tcAdded=${tcAdded}, i18nAdded=${i18nAdded}, testsAdded=${testsAdded.length}`);
}

main();

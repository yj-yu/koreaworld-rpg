// Deterministic compact v2 builder for research/seoulsim/data/kr-deep-personas.json.
// Delegates KOSIS slot planning, Nemotron-Korea PGM synthesis, 3-facet Korean prose
// composition, realism verification, and compact v2 encoding to
// research/seoulsim/society/persona-modules/.
// Zero external dependencies; reads only local repository reference tables.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  AGE_BANDS_6,
  KOSIS_AGE_BAND_WEIGHTS_6,
  INCOME_TIERS,
  HOUSEHOLD_TYPES,
  HOUSING_TENURES,
  HOUSING_TYPES,
  MARITAL_STATUSES,
  EDUCATION_LEVELS,
  KOSIS_SEOUL_25GU_WEIGHTS,
  SEOUL_25_GU,
  BLOCKED_POLITICIAN_NAMES,
  loadReferenceTables,
  planKosisStratifiedSlots,
  checkPgmRealismInvariants,
  composePersona,
  SCHEMA_V1,
  SCHEMA_V2,
  COMPACT_MAX_BYTES,
  cleanZero,
  encodeCompactCorpus,
  serializeCompactCorpus,
  computeCorpusSha256,
} from '../research/seoulsim/society/persona-modules/index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');

export const PERSONA_CORPUS_SCHEMA = SCHEMA_V2;
export const PERSONA_CORPUS_SCHEMA_V1 = SCHEMA_V1;
export const DEFAULT_CORPUS_PATH = path.join(REPO_ROOT, 'research/seoulsim/data/kr-deep-personas.json');
export const DEFAULT_SEED = 2026;
export const DEFAULT_COUNT = 360;

export {
  AGE_BANDS_6,
  KOSIS_AGE_BAND_WEIGHTS_6,
  INCOME_TIERS,
  HOUSEHOLD_TYPES,
  HOUSING_TENURES,
  HOUSING_TYPES,
  MARITAL_STATUSES,
  EDUCATION_LEVELS,
  KOSIS_SEOUL_25GU_WEIGHTS,
  SEOUL_25_GU,
  BLOCKED_POLITICIAN_NAMES,
};

function roundN(v, digits = 5) {
  if (!Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

export function buildDeepPersonaCorpus(opts = {}) {
  const seed = Number.isInteger(opts.seed) ? opts.seed : DEFAULT_SEED;
  const count = Number.isInteger(opts.count) && opts.count >= 17 ? opts.count : DEFAULT_COUNT;
  const format = opts.format === 'hydrated' ? 'hydrated' : 'compact';

  const ref = loadReferenceTables();
  const { tables, koreaTargets, psycheParams, kosis } = ref;
  const provinces = tables.provinces;
  const { slots } = planKosisStratifiedSlots({ seed, count, tables, koreaTargets, kosis });

  const personas = [];
  const usedNames = new Set();
  const seenProse = new Set();

  const sidoCounts = Object.fromEntries(provinces.map(s => [s, 0]));
  const seoulGuCounts = Object.fromEntries(SEOUL_25_GU.map(g => [g, 0]));
  const ageBandCounts = Object.fromEntries(AGE_BANDS_6.map(b => [b, 0]));
  const sexCounts = { '남성': 0, '여성': 0 };
  const incomeTierCounts = Object.fromEntries(INCOME_TIERS.map(t => [t, 0]));
  const housingTenureCounts = Object.fromEntries(HOUSING_TENURES.map(t => [t, 0]));
  const housingTypeCounts = Object.fromEntries(HOUSING_TYPES.map(t => [t, 0]));
  const maritalStatusCounts = Object.fromEntries(MARITAL_STATUSES.map(t => [t, 0]));
  const educationLevelCounts = Object.fromEntries(EDUCATION_LEVELS.map(t => [t, 0]));
  const householdTypeCounts = Object.fromEntries(HOUSEHOLD_TYPES.map(t => [t, 0]));

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const p = composePersona(slot, {
      seed,
      modules: ['pgm', 'psyche', 'bounded', 'history', 'narrative'],
      tables,
      koreaTargets,
      psycheParams,
      kosis,
      usedNames,
    });

    const violations = checkPgmRealismInvariants(p);
    if (violations.length > 0) {
      throw new Error(`PGM realism invariant failed for ${p.id}: ${violations.join('; ')}`);
    }

    const proseKey = p.narratives?.persona || '';
    if (!proseKey || seenProse.has(proseKey)) {
      throw new Error(`Duplicate or empty persona prose generated for ${p.id}`);
    }
    seenProse.add(proseKey);

    personas.push(p);

    sidoCounts[p.sido] += 1;
    if (p.gu) seoulGuCounts[p.gu] += 1;
    ageBandCounts[p.ageBand] += 1;
    sexCounts[p.sex] += 1;
    incomeTierCounts[p.incomeTier] += 1;
    housingTenureCounts[p.housingTenure] += 1;
    housingTypeCounts[p.housingType] += 1;
    maritalStatusCounts[p.maritalStatus] += 1;
    educationLevelCounts[p.educationLevel] += 1;
    householdTypeCounts[p.householdType] += 1;
  }

  let ageBandTvd = 0;
  for (const b of AGE_BANDS_6) {
    ageBandTvd += Math.abs(ageBandCounts[b] / personas.length - KOSIS_AGE_BAND_WEIGHTS_6[b]);
  }
  ageBandTvd = roundN(0.5 * ageBandTvd, 5);

  let sidoTvd = 0;
  for (let i = 0; i < provinces.length; i++) {
    sidoTvd += Math.abs(sidoCounts[provinces[i]] / personas.length - kosis.sidoShares[i]);
  }
  sidoTvd = roundN(0.5 * sidoTvd, 5);

  const hydrated = {
    schema: PERSONA_CORPUS_SCHEMA,
    version: 2,
    generatedBy: 'scripts/build-kr-deep-personas.mjs',
    seed,
    count: personas.length,
    synthetic: true,
    estimated: true,
    piiFree: true,
    license: 'CC-BY-4.0',
    provenance: {
      tables: 'public/data/npc/ko-personas-tables.json (CC-BY-4.0)',
      demography: 'research/seoulsim/data/korea-targets.json (KOSIS DT_1B04005N Dec 2024, measured: true)',
      psyche: 'public/data/npc/psyche.json (Statistics Korea 2024 and KDCA 2024 calibrated model)',
      tenure: 'public/lib/tenure.js (2025 Population and Housing Census Tables 43 and 44)',
      anchors: 'research/seoulsim/data/kr-calibration-anchors.json',
      modules: 'research/seoulsim/society/persona-modules (pgm-korea, narrative-ko, codec-compact)',
    },
    stratificationSummary: {
      sidoCounts,
      seoulGuCounts,
      ageBandCounts,
      sexCounts,
      incomeTierCounts,
      housingTenureCounts,
      housingTypeCounts,
      maritalStatusCounts,
      educationLevelCounts,
      householdTypeCounts,
      kosisAgeBandTvd: ageBandTvd,
      kosisSidoTvd: sidoTvd,
    },
    disclaimer: 'Synthetic Korean citizen persona corpus (estimated: true, piiFree: true). Derived from published aggregate Korean statistical tables, not real personal records.',
    personas,
  };

  return format === 'hydrated' ? hydrated : encodeCompactCorpus(hydrated);
}

export function serializeDeepPersonaCorpus(corpus, opts = {}) {
  const maxBytes = opts.maxBytes !== undefined
    ? opts.maxBytes
    : (corpus?.count > DEFAULT_COUNT ? null : COMPACT_MAX_BYTES);
  return serializeCompactCorpus(corpus, { maxBytes });
}

export function writeDeepPersonaCorpus(outPath = DEFAULT_CORPUS_PATH, opts = {}) {
  const corpus = buildDeepPersonaCorpus(opts);
  const text = serializeDeepPersonaCorpus(corpus, opts);
  const abs = path.resolve(outPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const tmp = `${abs}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, abs);
  const bytes = Buffer.byteLength(text, 'utf8');
  const sha256 = computeCorpusSha256(text);
  return {
    ok: true,
    path: abs,
    schema: corpus.schema,
    version: corpus.version,
    count: corpus.count,
    bytes,
    bytesPerPersona: cleanZero(Math.round((bytes / corpus.count) * 10) / 10),
    sha256,
    kosisAgeBandTvd: corpus.stratificationSummary.kosisAgeBandTvd,
    kosisSidoTvd: corpus.stratificationSummary.kosisSidoTvd,
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2);
  const arg = (flag, d) => {
    const i = argv.indexOf(flag);
    return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d;
  };
  const outPath = arg('--out', DEFAULT_CORPUS_PATH);
  const seed = Number.parseInt(arg('--seed', String(DEFAULT_SEED)), 10);
  const count = Number.parseInt(arg('--count', String(DEFAULT_COUNT)), 10);
  const checkOnly = argv.includes('--check');
  const dryRun = argv.includes('--dry-run');

  const corpus = buildDeepPersonaCorpus({ seed, count });
  const text = serializeDeepPersonaCorpus(corpus);
  const bytes = Buffer.byteLength(text, 'utf8');
  const sha256 = computeCorpusSha256(text);
  const bytesPerPersona = cleanZero(Math.round((bytes / corpus.count) * 10) / 10);

  if (checkOnly) {
    if (!fs.existsSync(outPath)) {
      console.error(`FAIL: missing persona corpus at ${outPath}`);
      process.exit(1);
    }
    const existing = fs.readFileSync(outPath, 'utf8');
    const existingSha = computeCorpusSha256(existing);
    if (existing !== text) {
      console.error(`FAIL: deterministic rebuild mismatch (disk=${existingSha.slice(0, 12)}, built=${sha256.slice(0, 12)})`);
      process.exit(1);
    }
    console.log(JSON.stringify({
      ok: true,
      mode: 'check',
      schema: corpus.schema,
      count: corpus.count,
      bytes,
      bytesPerPersona,
      sha256: sha256.slice(0, 16),
    }));
    process.exit(0);
  }

  if (dryRun) {
    console.log(JSON.stringify({
      ok: true,
      mode: 'dry-run',
      schema: corpus.schema,
      count: corpus.count,
      bytes,
      bytesPerPersona,
      sha256: sha256.slice(0, 16),
      kosisAgeBandTvd: corpus.stratificationSummary.kosisAgeBandTvd,
      kosisSidoTvd: corpus.stratificationSummary.kosisSidoTvd,
    }));
    process.exit(0);
  }

  const res = writeDeepPersonaCorpus(outPath, { seed, count });
  console.log(JSON.stringify(res));
}

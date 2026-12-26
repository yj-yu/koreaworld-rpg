// Offline validator (--check), external dataset importer (--import <jsonl>),
// and Nemotron-Personas-Korea exporter (--export-nemotron <jsonl>) for KO-OP deep
// Korean synthetic persona corpora (compact v2: koop-kr-deep-personas/2 and legacy v1).
// Supports real nvidia/Nemotron-Personas-Korea 26-column JSONL and consented Simile-style
// interview JSONL. Enforces strict PII rejection, prototype-pollution guards,
// banned-punctuation scrubbing, UTF-16 surrogate safety, public-figure blocklist
// (NFC + Unicode format-char hardened), PGM realism invariants, 100% prose uniqueness,
// <= 450 KB disk-size budget, open license/provenance tracking, and KOSIS stratification.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hashStr, profile as psycheProfile } from '../public/npc/psyche.js';
import { BEHAVIORAL_DOMAINS, DOMAIN_ACTIONS } from '../research/seoulsim/society/behavioral-history.mjs';
import {
  REFERENCE_YEAR,
  AGE_BANDS_6,
  KOSIS_AGE_BAND_WEIGHTS_6,
  SEOUL_25_GU as SEOUL_25_GU_LIST,
  INCOME_TIERS,
  HOUSEHOLD_TYPES,
  HOUSING_TENURES,
  HOUSING_TYPES,
  MARITAL_STATUSES,
  EDUCATION_LEVELS,
  BLOCKED_POLITICIAN_NAMES,
  isBlockedPublicFigureName,
  isBlockedPoliticianName,
  checkPgmRealismInvariants,
  ageBandForAge,
} from '../research/seoulsim/society/persona-modules/pgm-korea.mjs';
import {
  INTERVIEW_QUESTIONS,
  composeKoreanNarratives,
} from '../research/seoulsim/society/persona-modules/narrative-ko.mjs';
import {
  SCHEMA_V1,
  SCHEMA_V2,
  COMPACT_MAX_BYTES,
  FORBIDDEN_OBJECT_KEYS,
  cleanZero,
  hasForbiddenKeysInJsonText,
  encodeCompactCorpus,
  decodeCompactCorpus,
  serializeCompactCorpus,
} from '../research/seoulsim/society/persona-modules/codec-compact.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');

export const PERSONA_CORPUS_SCHEMA = SCHEMA_V2;
export const PERSONA_CORPUS_SCHEMA_V1 = SCHEMA_V1;
export const DEFAULT_CORPUS_PATH = path.join(REPO_ROOT, 'research/seoulsim/data/kr-deep-personas.json');

export {
  FORBIDDEN_OBJECT_KEYS,
  AGE_BANDS_6,
  KOSIS_AGE_BAND_WEIGHTS_6,
  BLOCKED_POLITICIAN_NAMES,
  isBlockedPublicFigureName,
  isBlockedPoliticianName,
};

export const ALLOWED_LICENSES = new Set([
  'CC-BY-4.0',
  'CC0-1.0',
  'CC-BY-SA-4.0',
  'MIT',
  'Apache-2.0',
  'CONSENTED-RESEARCH',
]);

const SEOUL_25_GU = new Set(SEOUL_25_GU_LIST);

const VALID_SIDOS = new Set([
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
]);

const SIDO_ALIAS = Object.freeze({
  '서울특별시': '서울', '서울시': '서울', 'seoul': '서울',
  '부산광역시': '부산', '부산시': '부산', 'busan': '부산',
  '대구광역시': '대구', '대구시': '대구', 'daegu': '대구',
  '인천광역시': '인천', '인천시': '인천', 'incheon': '인천',
  '광주광역시': '광주', '광주시': '광주', 'gwangju': '광주',
  '대전광역시': '대전', '대전시': '대전', 'daejeon': '대전',
  '울산광역시': '울산', '울산시': '울산', 'ulsan': '울산',
  '세종특별자치시': '세종', '세종시': '세종', 'sejong': '세종',
  '경기도': '경기', 'gyeonggi': '경기',
  '강원특별자치도': '강원', '강원도': '강원', 'gangwon': '강원',
  '충청북도': '충북', 'chungbuk': '충북',
  '충청남도': '충남', 'chungnam': '충남',
  '전북특별자치도': '전북', '전라북도': '전북', 'jeonbuk': '전북',
  '전라남도': '전남', 'jeonnam': '전남',
  '경상북도': '경북', 'gyeongbuk': '경북',
  '경상남도': '경남', 'gyeongnam': '경남',
  '제주특별자치도': '제주', '제주도': '제주', 'jeju': '제주',
});

const VALID_INCOME_TIERS = new Set(INCOME_TIERS);
const VALID_HOUSEHOLD_TYPES = new Set(HOUSEHOLD_TYPES);
const VALID_HOUSING_TENURES = new Set(HOUSING_TENURES);
const VALID_HOUSING_TYPES = new Set(HOUSING_TYPES);
const VALID_MARITAL_STATUSES = new Set(MARITAL_STATUSES);
const VALID_EDUCATION_LEVELS = new Set(EDUCATION_LEVELS);
const VALID_REGISTERS = new Set(['해체', '해요체', '하십시오체', '서비스경어']);
const VALID_EMPLOYMENT_STATUSES = new Set(['employed', 'student', 'retired', 'homemaker', 'jobseeker']);
const WHITE_COLLAR_KSCO = new Set(['관리자', '전문가', '사무']);
const KSIC_ALLOWED_MACHINE = new Set(['UTIL', 'MFG', 'CON', 'TRANS', 'BIZ']);
const KSIC_ALLOWED_CRAFT = new Set(['UTIL', 'MFG', 'CON', 'TRADE', 'FOOD', 'PERS']);
const KSIC_FORBIDDEN_SALES = new Set(['CON', 'PRO', 'PUB', 'EDU', 'HEALTH']);
const UNEMPLOYED_OCC_RE = /(?:^|[\s,/(-])무직(?:자)?(?:$|[\s,/)(-])|학생|대학원생|은퇴|주부|가사|구직|취업\s*준비|미취업|\b(?:unemployed|retired|student|homemaker|job\s*seeker|jobseeker)\b/i;

const BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const HAS_BANNED_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']');
const CONTROL_CHAR_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\ufeff]/;
const INVISIBLE_FORMAT_RE = /[\p{Cf}\u034F\uFE00-\uFE0F]/gu;
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;

// Strict PII detection patterns (bounded quantifiers, linear-time, never echo matched values)
const PII_RULES = Object.freeze([
  ['email', /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,128}\.[A-Za-z]{2,24}/],
  ['korean_rrn', /(?:(?<!\d)\d{6}\s{0,3}-\s{0,3}[1-8]\d{6}(?!\d)|(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[1-8]\d{6}(?!\d))/],
  ['korean_mobile', /(?:(?<!\d)01[016789](?:\s{0,3}[-.]\s{0,3}|\s{0,4})\d{3,4}(?:\s{0,3}[-.]\s{0,3}|\s{0,4})\d{4}(?!\d)|(?<!\d)0\s{0,2}1\s{0,2}[016789](?:\s{0,3}[-.]\s{0,3}|\s{1,4})(?:\d\s{0,2}){2,3}\d(?:\s{0,3}[-.]\s{0,3}|\s{1,4})(?:\d\s{0,2}){3}\d(?!\d)|\+82(?:\s{0,3}[-.]\s{0,3}|\s{0,4})(?:0|\(0\))?1[016789](?:\s{0,3}[-.]\s{0,3}|\s{0,4})\d{3,4}(?:\s{0,3}[-.]\s{0,3}|\s{0,4})\d{4}(?!\d))/],
  ['korean_landline', /(?:(?<!\d)0(?:2|[3-6]\d)(?:\s{0,3}[-.]\s{0,3}|\s{1,4})\d{3,4}(?:\s{0,3}[-.]\s{0,3}|\s{1,4})\d{4}(?!\d)|(?<!\d)\(0(?:2|[3-6]\d)\)(?:\s{0,3}[-.]\s{0,3}|\s{0,4})\d{3,4}(?:\s{0,3}[-.]\s{0,3}|\s{0,4})\d{4}(?!\d)|(?<!\d)0(?:2\d{7,8}|[3-6]\d{8,9})(?!\d))/],
  ['url', /(?:https?:\/\/|www\.)\S+/i],
  ['street_address', /(?:\d{1,5}\s{0,3}번지|(?<![가-힣])[가-힣]{2,16}(?:대로|로|길)\s{0,3}\d{1,4}(?:-\d{1,4})?(?![\d년개월주일시간분초회명인원만억천%점배])|\d{2,4}동\s{0,3}\d{2,4}호)/],
]);

function roundN(v, digits = 4) {
  if (!Number.isFinite(v)) return 0;
  const f = 10 ** digits;
  return cleanZero(Math.round(v * f) / f);
}

function cl(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function sliceUtf16Safe(str, maxLen) {
  if (str.length <= maxLen) return str;
  let end = maxLen;
  if (end > 0) {
    const code = str.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  }
  return str.slice(0, Math.max(0, end));
}

export function scrubPersonaText(raw, maxLen = 220) {
  let out = String(raw ?? '');
  if (typeof out.toWellFormed === 'function') out = out.toWellFormed();
  out = out
    .replace(BANNED_PUNCT_RE, ',')
    .replace(INVISIBLE_FORMAT_RE, '')
    .replace(/[\x00-\x1f\x7f-\x9f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return sliceUtf16Safe(out, maxLen).trim();
}

const PII_CONTROL_STRIP_RE = /[\x00-\x1f\x7f-\x9f\p{Cf}\u034F\uFE00-\uFE0F]/gu;
const HAS_PII_CONTROL_STRIP_RE = /[\x00-\x1f\x7f-\x9f\p{Cf}\u034F\uFE00-\uFE0F]/u;

export function detectPii(text) {
  if (typeof text !== 'string' || !text) return null;
  for (const [kind, re] of PII_RULES) {
    if (re.test(text)) return kind;
  }
  if (HAS_PII_CONTROL_STRIP_RE.test(text)) {
    const spaced = text.replace(PII_CONTROL_STRIP_RE, ' ').replace(/\s+/g, ' ').trim();
    const joined = text.replace(PII_CONTROL_STRIP_RE, '').replace(/\s+/g, ' ').trim();
    for (const [kind, re] of PII_RULES) {
      if (re.test(spaced) || re.test(joined)) return kind;
    }
  }
  return null;
}

function scanObjectForIssues(val, pathStr, out, depth = 0) {
  if (depth > 12) {
    out.structuralErrors.push(`excessive nesting at ${pathStr}`);
    return;
  }
  if (typeof val === 'number') {
    if (Object.is(val, -0)) out.structuralErrors.push(`negative zero at ${pathStr}`);
    else if (!Number.isFinite(val)) out.structuralErrors.push(`non-finite number at ${pathStr}`);
    return;
  }
  if (typeof val === 'string') {
    if (HAS_BANNED_PUNCT_RE.test(val)) out.bannedPunctPaths.push(pathStr);
    if (LONE_SURROGATE_RE.test(val)) out.surrogatePaths.push(pathStr);
    if (CONTROL_CHAR_RE.test(val)) out.controlCharPaths.push(pathStr);
    const pii = detectPii(val);
    if (pii) out.piiHits.push({ path: pathStr, kind: pii });
    return;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      if (!Object.hasOwn(val, i)) {
        out.structuralErrors.push(`sparse array hole at ${pathStr}[${i}]`);
        continue;
      }
      scanObjectForIssues(val[i], `${pathStr}[${i}]`, out, depth + 1);
    }
    return;
  }
  if (val && typeof val === 'object') {
    for (const k of Object.keys(val)) {
      if (FORBIDDEN_OBJECT_KEYS.has(k)) {
        out.forbiddenKeyPaths.push(`${pathStr}.${k}`);
        continue;
      }
      if (HAS_BANNED_PUNCT_RE.test(k)) out.bannedPunctPaths.push(`${pathStr}.${k}`);
      if (LONE_SURROGATE_RE.test(k)) out.surrogatePaths.push(`${pathStr}.${k}`);
      scanObjectForIssues(val[k], `${pathStr}.${k}`, out, depth + 1);
    }
  }
}

function loadKosisReferenceShares() {
  const ktPath = path.join(REPO_ROOT, 'research/seoulsim/data/korea-targets.json');
  if (!fs.existsSync(ktPath)) return null;
  const kt = JSON.parse(fs.readFileSync(ktPath, 'utf8'));
  const reg = kt.ageStructure?.registration2024;
  if (!reg || !Array.isArray(reg.male) || !Array.isArray(reg.female)) return null;
  const bandIdx = Object.fromEntries(reg.bands.map((b, i) => [b, i]));
  const totals = kt.provinces.map((_, p) => {
    let s = ((reg.male[p][bandIdx['15-19']] || 0) + (reg.female[p][bandIdx['15-19']] || 0)) * 0.4;
    for (let b = bandIdx['20-24']; b < reg.bands.length; b++) {
      s += (reg.male[p][b] || 0) + (reg.female[p][b] || 0);
    }
    return s;
  });
  const sum = totals.reduce((a, b) => a + b, 0);
  const sidoShares = {};
  for (let i = 0; i < kt.provinces.length; i++) sidoShares[kt.provinces[i]] = totals[i] / sum;
  return { provinces: kt.provinces, sidoShares };
}

function incSafeCount(map, key) {
  if (typeof key !== 'string' || !key || FORBIDDEN_OBJECT_KEYS.has(key)) return;
  map[key] = (Object.hasOwn(map, key) ? map[key] : 0) + 1;
}

function toPlainCountObj(nullProtoMap) {
  const out = {};
  for (const k of Object.keys(nullProtoMap)) {
    if (FORBIDDEN_OBJECT_KEYS.has(k)) continue;
    out[k] = nullProtoMap[k];
  }
  return out;
}

export function computeKosisStratificationReport(personas) {
  const n = Array.isArray(personas) ? personas.length : 0;
  const sidoCountsMap = Object.create(null);
  const seoulGuCountsMap = Object.create(null);
  const ageBandCounts = Object.fromEntries(AGE_BANDS_6.map(b => [b, 0]));
  const sexCounts = { '남성': 0, '여성': 0 };
  const incomeTierCountsMap = Object.create(null);
  const housingTenureCountsMap = Object.create(null);
  const housingTypeCountsMap = Object.create(null);
  const maritalStatusCountsMap = Object.create(null);
  const educationLevelCountsMap = Object.create(null);
  const householdTypeCountsMap = Object.create(null);

  for (const p of (personas || [])) {
    if (!p || typeof p !== 'object') continue;
    incSafeCount(sidoCountsMap, p.sido);
    incSafeCount(seoulGuCountsMap, p.gu);
    if (typeof p.ageBand === 'string' && Object.hasOwn(ageBandCounts, p.ageBand)) ageBandCounts[p.ageBand] += 1;
    if (typeof p.sex === 'string' && Object.hasOwn(sexCounts, p.sex)) sexCounts[p.sex] += 1;
    incSafeCount(incomeTierCountsMap, p.incomeTier);
    incSafeCount(housingTenureCountsMap, p.housingTenure);
    incSafeCount(housingTypeCountsMap, p.housingType);
    incSafeCount(maritalStatusCountsMap, p.maritalStatus);
    incSafeCount(educationLevelCountsMap, p.educationLevel);
    incSafeCount(householdTypeCountsMap, p.householdType);
  }

  const sidoCounts = toPlainCountObj(sidoCountsMap);
  const seoulGuCounts = toPlainCountObj(seoulGuCountsMap);
  const incomeTierCounts = toPlainCountObj(incomeTierCountsMap);
  const housingTenureCounts = toPlainCountObj(housingTenureCountsMap);
  const housingTypeCounts = toPlainCountObj(housingTypeCountsMap);
  const maritalStatusCounts = toPlainCountObj(maritalStatusCountsMap);
  const educationLevelCounts = toPlainCountObj(educationLevelCountsMap);
  const householdTypeCounts = toPlainCountObj(householdTypeCountsMap);

  let kosisAgeBandTvd = 0;
  if (n > 0) {
    for (const b of AGE_BANDS_6) {
      kosisAgeBandTvd += Math.abs((ageBandCounts[b] || 0) / n - KOSIS_AGE_BAND_WEIGHTS_6[b]);
    }
    kosisAgeBandTvd = roundN(0.5 * kosisAgeBandTvd, 5);
  }

  const ref = loadKosisReferenceShares();
  let kosisSidoTvd = 0;
  const missingSidos = [];
  if (ref && n > 0) {
    for (const sido of ref.provinces) {
      const c = sidoCounts[sido] || 0;
      if (c === 0) missingSidos.push(sido);
      kosisSidoTvd += Math.abs(c / n - ref.sidoShares[sido]);
    }
    kosisSidoTvd = roundN(0.5 * kosisSidoTvd, 5);
  }

  const missingSeoulGus = [];
  for (const g of SEOUL_25_GU) {
    if (!seoulGuCounts[g]) missingSeoulGus.push(g);
  }
  const missingAgeBands = AGE_BANDS_6.filter(b => !ageBandCounts[b]);

  return {
    count: n,
    sidoCovered: Object.keys(sidoCounts).filter(k => sidoCounts[k] > 0).length,
    seoulGuCovered: Object.keys(seoulGuCounts).filter(k => seoulGuCounts[k] > 0).length,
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
    kosisAgeBandTvd,
    kosisSidoTvd,
    missingSidos,
    missingSeoulGus,
    missingAgeBands,
  };
}

export function validatePersonaCorpus(corpus, opts = {}) {
  const strictStratification = opts.strictStratification !== false;
  const expectedCount = opts.expectedCount ?? (strictStratification ? 360 : null);
  const errors = [];

  if (!corpus || typeof corpus !== 'object' || Array.isArray(corpus)) {
    return { ok: false, errors: ['corpus must be a JSON object'] };
  }

  const isV2 = corpus.schema === SCHEMA_V2;
  const isV1 = corpus.schema === SCHEMA_V1;
  if (!isV2 && !isV1) errors.push(`invalid schema: ${String(corpus.schema)}`);
  const schemaVersion = isV2 ? 2 : (isV1 ? 1 : 0);

  if (corpus.synthetic !== true) errors.push('top-level synthetic must be true');
  if (corpus.estimated !== true) errors.push('top-level estimated must be true');
  if (corpus.piiFree !== true) errors.push('top-level piiFree must be true');
  if (typeof corpus.license !== 'string' || !ALLOWED_LICENSES.has(corpus.license)) {
    errors.push(`unsupported or missing license: ${String(corpus.license)}`);
  }
  if (!Array.isArray(corpus.personas) || corpus.personas.length === 0) {
    errors.push('personas must be a non-empty array');
    return { ok: false, errors };
  }
  if (corpus.count !== corpus.personas.length) {
    errors.push(`count mismatch: count=${corpus.count} vs personas.length=${corpus.personas.length}`);
  }
  if (expectedCount !== null && corpus.personas.length !== expectedCount) {
    errors.push(`expected ${expectedCount} personas, got ${corpus.personas.length}`);
  }

  const scan = {
    bannedPunctPaths: [],
    surrogatePaths: [],
    controlCharPaths: [],
    piiHits: [],
    forbiddenKeyPaths: [],
    structuralErrors: [],
  };
  scanObjectForIssues(corpus, 'root', scan, 0);
  if (scan.bannedPunctPaths.length > 0) errors.push(`banned punctuation found (${scan.bannedPunctPaths.length} paths, e.g. ${scan.bannedPunctPaths[0]})`);
  if (scan.surrogatePaths.length > 0) errors.push(`lone UTF-16 surrogates found (${scan.surrogatePaths.length} paths)`);
  if (scan.controlCharPaths.length > 0) errors.push(`control characters found (${scan.controlCharPaths.length} paths)`);
  if (scan.piiHits.length > 0) errors.push(`PII detected (${scan.piiHits.length} hits, kind=${scan.piiHits[0].kind} at ${scan.piiHits[0].path})`);
  if (scan.forbiddenKeyPaths.length > 0) errors.push(`forbidden keys found (${scan.forbiddenKeyPaths[0]})`);
  if (scan.structuralErrors.length > 0) errors.push(...scan.structuralErrors.slice(0, 5));

  let diskBytes = Number.isFinite(opts.diskBytes) ? Math.floor(opts.diskBytes) : null;
  if (diskBytes === null) {
    try {
      diskBytes = Buffer.byteLength(`${JSON.stringify(corpus)}\n`, 'utf8');
    } catch {
      diskBytes = 0;
    }
  }

  let hydratedPersonas = corpus.personas;
  if (isV2) {
    if (!corpus.dict || typeof corpus.dict !== 'object' || Array.isArray(corpus.dict)) {
      errors.push('compact v2 corpus missing top-level dict object');
    }
    const maxBytes = opts.maxBytes !== undefined
      ? opts.maxBytes
      : (strictStratification ? COMPACT_MAX_BYTES : null);
    if (maxBytes !== null && diskBytes > maxBytes) {
      errors.push(`compact v2 corpus size ${diskBytes} B exceeds budget ${maxBytes} B`);
    }
    for (let i = 0; i < corpus.personas.length; i++) {
      const r = corpus.personas[i];
      if (!r || typeof r !== 'object' || Array.isArray(r)) {
        errors.push(`compact personas[${i}] is not an object`);
        continue;
      }
      if (Object.hasOwn(r, 'synthetic') || Object.hasOwn(r, 'estimated') || Object.hasOwn(r, 'piiFree')) {
        errors.push(`compact personas[${i}] must not repeat hoisted synthetic/estimated/piiFree flags`);
      }
      if (Object.hasOwn(r, 'interview')) {
        errors.push(`compact personas[${i}] must not embed interview on disk`);
      }
      if (!Array.isArray(r.d) || r.d.length !== 24) errors.push(`compact personas[${i}].d must be length 24`);
      if (!Array.isArray(r.ps) || r.ps.length !== 10) errors.push(`compact personas[${i}].ps must be length 10`);
      if (!Array.isArray(r.br) || r.br.length !== 7) errors.push(`compact personas[${i}].br must be length 7`);
      if (!Array.isArray(r.pr) || r.pr.length !== 3) errors.push(`compact personas[${i}].pr must be length 3`);
      if (!Array.isArray(r.bh) || r.bh.length !== 6) {
        errors.push(`compact personas[${i}].bh must have 6 tuples`);
      } else {
        for (let eIdx = 0; eIdx < r.bh.length; eIdx++) {
          const tup = r.bh[eIdx];
          if (!Array.isArray(tup) || (tup.length !== 5 && tup.length !== 6)) {
            errors.push(`compact personas[${i}].bh[${eIdx}] must be a 5-tuple or 6-tuple`);
          }
        }
      }
    }
    if (errors.length === 0) {
      try {
        const decoded = decodeCompactCorpus(corpus, { includeInterview: true });
        hydratedPersonas = decoded.personas;
        const decodedScan = {
          bannedPunctPaths: [],
          surrogatePaths: [],
          controlCharPaths: [],
          piiHits: [],
          forbiddenKeyPaths: [],
          structuralErrors: [],
        };
        scanObjectForIssues(hydratedPersonas, 'decoded', decodedScan, 0);
        if (decodedScan.bannedPunctPaths.length > 0) errors.push(`banned punctuation in decoded personas (${decodedScan.bannedPunctPaths[0]})`);
        if (decodedScan.surrogatePaths.length > 0) errors.push(`lone UTF-16 surrogates in decoded personas`);
        if (decodedScan.piiHits.length > 0) errors.push(`PII detected in decoded personas (${decodedScan.piiHits[0].kind})`);
        if (decodedScan.structuralErrors.length > 0) errors.push(...decodedScan.structuralErrors.slice(0, 5));
      } catch (err) {
        errors.push(`compact v2 decode failed: ${err?.message || String(err)}`);
        hydratedPersonas = [];
      }
    } else {
      hydratedPersonas = [];
    }
  }

  const seenIds = new Set();
  const seenProse = new Set();
  const lifeSats = [];
  const lambdas = [];
  let lonelyCount = 0;
  let stressCount = 0;
  let pgmViolations = 0;

  for (let i = 0; i < hydratedPersonas.length; i++) {
    const p = hydratedPersonas[i];
    const tag = `personas[${i}]`;
    if (!p || typeof p !== 'object') {
      errors.push(`${tag} is not an object`);
      continue;
    }
    if (typeof p.id !== 'string' || !p.id || p.id.length > 64 || FORBIDDEN_OBJECT_KEYS.has(p.id)) errors.push(`${tag}.id invalid`);
    else if (seenIds.has(p.id)) errors.push(`duplicate persona id: ${p.id}`);
    else seenIds.add(p.id);

    if (typeof p.name !== 'string' || !p.name.trim()) errors.push(`${tag}.name missing`);
    else if (isBlockedPublicFigureName(p.name)) errors.push(`${tag}.name matches blocked real politician name`);

    if (!Number.isInteger(p.age) || p.age < 18 || p.age > 95) errors.push(`${tag}.age out of [18,95]`);
    if (!AGE_BANDS_6.includes(p.ageBand)) errors.push(`${tag}.ageBand invalid`);
    if (p.sex !== '남성' && p.sex !== '여성') errors.push(`${tag}.sex invalid`);
    if (!VALID_SIDOS.has(p.sido)) errors.push(`${tag}.sido invalid`);
    if (p.sido === '서울' && !SEOUL_25_GU.has(p.gu)) errors.push(`${tag}.gu invalid for Seoul`);
    if (!VALID_INCOME_TIERS.has(p.incomeTier)) errors.push(`${tag}.incomeTier invalid`);
    if (!VALID_HOUSEHOLD_TYPES.has(p.householdType)) errors.push(`${tag}.householdType invalid`);
    if (!VALID_HOUSING_TENURES.has(p.housingTenure)) errors.push(`${tag}.housingTenure invalid`);
    if (!Number.isFinite(p.dsrRatio) || p.dsrRatio < 0 || p.dsrRatio > 1) errors.push(`${tag}.dsrRatio out of [0,1]`);
    if (!VALID_REGISTERS.has(p.speechRegister)) errors.push(`${tag}.speechRegister invalid`);
    if (!Array.isArray(p.hobbies) || p.hobbies.length === 0) errors.push(`${tag}.hobbies empty`);
    if (p.estimated !== true || p.synthetic !== true || p.piiFree !== true) errors.push(`${tag} missing synthetic/estimated/piiFree flags`);

    // Prose narratives check (required on v2; counted whenever present)
    if (p.narratives && typeof p.narratives === 'object') {
      const pProse = typeof p.narratives.persona === 'string' ? p.narratives.persona.trim() : '';
      const prProse = typeof p.narratives.professional === 'string' ? p.narratives.professional.trim() : '';
      const dcProse = typeof p.narratives.dailyCivic === 'string' ? p.narratives.dailyCivic.trim() : '';
      if (pProse) seenProse.add(pProse);
      if (isV2 && (!pProse || !prProse || !dcProse)) {
        errors.push(`${tag}.narratives missing persona/professional/dailyCivic`);
      }
    } else if (isV2) {
      errors.push(`${tag}.narratives missing`);
    }

    // PGM realism invariants (mandatory on v2; also checked if v2 PGM fields present)
    const hasPgmFields = isV2 || (
      Number.isFinite(p.birthYear)
      && typeof p.housingType === 'string'
      && typeof p.maritalStatus === 'string'
      && typeof p.educationLevel === 'string'
    );
    if (hasPgmFields) {
      const vios = checkPgmRealismInvariants(p);
      if (vios.length > 0) {
        pgmViolations += vios.length;
        if (isV2 || strictStratification) {
          errors.push(`PGM invariant violation: ${vios[0]}`);
        }
      }
    }

    // Psyche
    const psy = p.psyche;
    if (!psy || typeof psy !== 'object') {
      errors.push(`${tag}.psyche missing`);
    } else {
      if (!Number.isFinite(psy.lifeSat) || psy.lifeSat < 0 || psy.lifeSat > 10) errors.push(`${tag}.psyche.lifeSat invalid`);
      else lifeSats.push(psy.lifeSat);
      if (!Number.isFinite(psy.jeong) || psy.jeong < 0 || psy.jeong > 100) errors.push(`${tag}.psyche.jeong invalid`);
      if (!Number.isFinite(psy.nunchi) || psy.nunchi < 0 || psy.nunchi > 100) errors.push(`${tag}.psyche.nunchi invalid`);
      const b5 = psy.b5;
      if (!b5 || !['O', 'C', 'E', 'A', 'N'].every(k => Number.isFinite(b5[k]))) errors.push(`${tag}.psyche.b5 invalid`);
      if (psy.lonely) lonelyCount += 1;
      if (psy.stress) stressCount += 1;
    }

    // Bounded rationality
    const br = p.boundedRationality;
    if (!br || typeof br !== 'object') {
      errors.push(`${tag}.boundedRationality missing`);
    } else {
      if (!Number.isFinite(br.lossAversionLambda) || br.lossAversionLambda < 1.4 || br.lossAversionLambda > 3.2) {
        errors.push(`${tag}.boundedRationality.lossAversionLambda out of [1.4,3.2]`);
      } else {
        lambdas.push(br.lossAversionLambda);
      }
      if (!Number.isFinite(br.statusQuoBias) || br.statusQuoBias < 0.15 || br.statusQuoBias > 0.95) errors.push(`${tag}.statusQuoBias invalid`);
      if (!Number.isFinite(br.decoySensitivity) || br.decoySensitivity < 0.10 || br.decoySensitivity > 0.85) errors.push(`${tag}.decoySensitivity invalid`);
      if (!Number.isFinite(br.presentBiasBeta) || br.presentBiasBeta < 0.55 || br.presentBiasBeta > 0.98) errors.push(`${tag}.presentBiasBeta invalid`);
      if (!Number.isFinite(br.priceElasticity) || br.priceElasticity < -3 || br.priceElasticity > 0) errors.push(`${tag}.priceElasticity invalid`);
      if (!Number.isFinite(br.socialDesirabilityBias) || br.socialDesirabilityBias < 0 || br.socialDesirabilityBias > 1) errors.push(`${tag}.socialDesirabilityBias invalid`);
    }

    // Interview (10 Q&A + 3 expert reflections)
    const iv = p.interview;
    if (!iv || !Array.isArray(iv.questions) || iv.questions.length !== 10) {
      errors.push(`${tag}.interview.questions must have 10 items`);
    }
    const rf = iv?.reflections;
    if (!rf || !rf.psychologist || !rf.economist || !rf.sociologist) {
      errors.push(`${tag}.interview.reflections missing psychologist/economist/sociologist`);
    }

    // Behavioral history (6 longitudinal events covering all 6 domains)
    if (!Array.isArray(p.behavioralHistory) || p.behavioralHistory.length !== 6) {
      errors.push(`${tag}.behavioralHistory must have 6 events`);
    } else {
      const doms = new Set();
      for (const ev of p.behavioralHistory) {
        if (!ev || !BEHAVIORAL_DOMAINS.includes(ev.domain)) {
          errors.push(`${tag}.behavioralHistory invalid domain`);
          continue;
        }
        doms.add(ev.domain);
        const allowed = DOMAIN_ACTIONS[ev.domain] || [];
        if (!allowed.includes(ev.action)) errors.push(`${tag}.behavioralHistory invalid action ${ev.action}`);
        if (!Number.isFinite(ev.outcome) || ev.outcome < -1 || ev.outcome > 1) errors.push(`${tag}.behavioralHistory invalid outcome`);
        if (!Number.isFinite(ev.magnitude) || ev.magnitude < 0 || ev.magnitude > 1) errors.push(`${tag}.behavioralHistory invalid magnitude`);
      }
      if (doms.size !== 6) errors.push(`${tag}.behavioralHistory does not cover all 6 domains`);
    }
  }

  const uniqueProseCount = seenProse.size;
  if (isV2 && hydratedPersonas.length > 0 && uniqueProseCount !== hydratedPersonas.length) {
    errors.push(`narratives.persona uniqueness failed: ${uniqueProseCount}/${hydratedPersonas.length}`);
  }

  const strat = computeKosisStratificationReport(hydratedPersonas);
  const mean = arr => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const sd = arr => {
    if (arr.length < 2) return 0;
    const m = mean(arr);
    return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1));
  };
  const lifeSatMean = roundN(mean(lifeSats), 3);
  const lonelyRate = roundN(hydratedPersonas.length ? lonelyCount / hydratedPersonas.length : 0, 3);
  const stressRate = roundN(hydratedPersonas.length ? stressCount / hydratedPersonas.length : 0, 3);
  const lambdaSd = roundN(sd(lambdas), 3);
  const bytesPerPersona = hydratedPersonas.length > 0
    ? cleanZero(Math.round((diskBytes / hydratedPersonas.length) * 10) / 10)
    : 0;

  if (strictStratification) {
    const maxTvd = Number.isFinite(opts.maxTvd) ? opts.maxTvd : (expectedCount === 360 ? 0.01 : 0.03);
    if (strat.sidoCovered !== 17) errors.push(`expected all 17 sidos, got ${strat.sidoCovered}`);
    if (strat.seoulGuCovered !== 25) errors.push(`expected all 25 Seoul gus, got ${strat.seoulGuCovered}`);
    if (strat.kosisAgeBandTvd > maxTvd) errors.push(`kosisAgeBandTvd ${strat.kosisAgeBandTvd} > ${maxTvd}`);
    if (strat.kosisSidoTvd > maxTvd) errors.push(`kosisSidoTvd ${strat.kosisSidoTvd} > ${maxTvd}`);
    if (lifeSatMean < 5.6 || lifeSatMean > 7.2) errors.push(`lifeSatMean ${lifeSatMean} outside [5.6, 7.2]`);
    if (lonelyRate < 0.12 || lonelyRate > 0.32) errors.push(`lonelyRate ${lonelyRate} outside [0.12, 0.32]`);
    if (stressRate < 0.16 || stressRate > 0.38) errors.push(`stressRate ${stressRate} outside [0.16, 0.38]`);
    if (lambdaSd < 0.20) errors.push(`lossAversionLambda SD ${lambdaSd} < 0.20`);
  }

  return {
    ok: errors.length === 0,
    errors: errors.slice(0, 30),
    errorCount: errors.length,
    metrics: {
      schemaVersion,
      diskBytes,
      bytesPerPersona,
      count: hydratedPersonas.length,
      sidoCovered: strat.sidoCovered,
      seoulGuCovered: strat.seoulGuCovered,
      kosisAgeBandTvd: strat.kosisAgeBandTvd,
      kosisSidoTvd: strat.kosisSidoTvd,
      lifeSatMean,
      lonelyRate,
      stressRate,
      lambdaSd,
      uniqueProseCount,
      pgmViolations,
    },
    stratification: strat,
  };
}

function normalizeSido(raw) {
  const s = scrubPersonaText(raw, 40);
  if (!s) return '서울';
  if (VALID_SIDOS.has(s)) return s;
  const low = s.toLowerCase();
  if (Object.hasOwn(SIDO_ALIAS, s)) return SIDO_ALIAS[s];
  if (Object.hasOwn(SIDO_ALIAS, low)) return SIDO_ALIAS[low];
  for (const sido of VALID_SIDOS) {
    if (s.startsWith(sido)) return sido;
  }
  return '서울';
}

function normalizeSeoulGu(rawDistrict, sido) {
  if (sido !== '서울') return null;
  const s = scrubPersonaText(rawDistrict, 40);
  for (const gu of SEOUL_25_GU) {
    if (s.includes(gu)) return gu;
  }
  const arr = [...SEOUL_25_GU];
  return arr[hashStr(s || 'seoul') % arr.length];
}

function normalizeMaritalStatus(raw, age) {
  const s = scrubPersonaText(raw, 20);
  if (age <= 22) return '미혼';
  if (VALID_MARITAL_STATUSES.has(s)) {
    if (age < 40 && s === '사별') return '이혼';
    return s;
  }
  const low = s.toLowerCase();
  if (s.includes('기혼') || s.includes('배우자') || low === 'married') return '기혼';
  if (s.includes('이혼') || low === 'divorced') return '이혼';
  if ((s.includes('사별') || low === 'widowed') && age >= 40) return '사별';
  if (s.includes('미혼') || low === 'single' || low === 'unmarried') return '미혼';
  return age >= 34 ? '기혼' : '미혼';
}

function normalizeEducationLevel(raw, age) {
  const s = scrubPersonaText(raw, 24);
  let level = '대졸';
  if (VALID_EDUCATION_LEVELS.has(s)) {
    level = s;
  } else {
    const low = s.toLowerCase();
    if (s.includes('대학원') || s.includes('석사') || s.includes('박사') || low.includes('master') || low.includes('phd') || low.includes('grad')) {
      level = '대학원';
    } else if (s.includes('전문대') || low.includes('associate') || low.includes('college_2')) {
      level = '전문대졸';
    } else if (s.includes('대졸') || s.includes('학사') || s.includes('대학교') || low.includes('bachelor') || low.includes('univ')) {
      level = '대졸';
    } else if (s.includes('고졸') || s.includes('고등') || low.includes('high')) {
      level = '고졸';
    } else if (s.includes('중졸') || s.includes('초졸') || s.includes('무학') || low.includes('middle') || low.includes('elem')) {
      level = '중졸이하';
    } else {
      level = age >= 67 ? '고졸' : '대졸';
    }
  }
  if (age < 22 && (level === '대졸' || level === '대학원')) return '고졸';
  if (age < 24 && level === '대학원') return '대졸';
  return level;
}

function normalizeHousingType(raw, fz, age) {
  const s = scrubPersonaText(raw, 24);
  if (VALID_HOUSING_TYPES.has(s)) {
    if (s === '원룸고시원' && fz > 1) return '연립다세대';
    return s;
  }
  const low = s.toLowerCase();
  if (s.includes('아파트') || low.includes('apart')) return '아파트';
  if (s.includes('오피스텔') || low.includes('officetel')) return '오피스텔';
  if ((s.includes('원룸') || s.includes('고시원') || low.includes('studio')) && fz === 1) return '원룸고시원';
  if (s.includes('단독') || low.includes('detached') || low.includes('house')) return '단독주택';
  if (s.includes('연립') || s.includes('다세대') || s.includes('빌라') || low.includes('villa')) return '연립다세대';
  return fz === 1 && age < 35 ? '오피스텔' : '아파트';
}

function normalizeHousingTenure(rawTenure, rawType, housingType, age) {
  const t = scrubPersonaText(rawTenure, 24);
  const low = t.toLowerCase();
  let tenure = null;
  if (VALID_HOUSING_TENURES.has(low)) {
    tenure = low;
  } else {
    const combined = `${t} ${scrubPersonaText(rawType, 24)}`;
    if (combined.includes('자가') || low === 'owner' || low === 'owned') tenure = 'owner';
    else if (combined.includes('전세') || low === 'jeonse') tenure = 'jeonse';
    else if (combined.includes('가족') || combined.includes('무상') || combined.includes('부모') || low === 'family') tenure = 'family';
    else if (combined.includes('월세') || low === 'wolse' || low === 'rent') tenure = 'wolse';
    else tenure = age >= 55 ? 'owner' : 'wolse';
  }
  if (housingType === '원룸고시원' && (tenure === 'owner' || tenure === 'family')) {
    tenure = 'wolse';
  }
  return tenure;
}

function normalizeSkills(row, employed) {
  let list = [];
  if (Array.isArray(row.skills)) {
    list = row.skills.map(s => scrubPersonaText(s, 24)).filter(Boolean);
  } else if (typeof row.skills_and_expertise === 'string' && row.skills_and_expertise.trim()) {
    list = row.skills_and_expertise.split(/[,/]/).map(s => scrubPersonaText(s, 24)).filter(Boolean);
  } else if (typeof row.skills === 'string' && row.skills.trim()) {
    list = row.skills.split(/[,/]/).map(s => scrubPersonaText(s, 24)).filter(Boolean);
  }
  const unique = [];
  for (const s of list) {
    if (!unique.includes(s)) unique.push(s);
    if (unique.length === 2) break;
  }
  const fallbacks = employed
    ? ['실무 일정 관리', '협업 소통']
    : ['생활 계획 관리', '지역 정보 소통'];
  for (const fb of fallbacks) {
    if (unique.length >= 2) break;
    if (!unique.includes(fb)) unique.push(fb);
  }
  return unique.slice(0, 2);
}

function normalizeExternalRow(row, idx, psycheParams, tables, sourceName) {
  const rawId = scrubPersonaText(row.id || row.uuid || `ext-${idx + 1}`, 48).replace(/[^A-Za-z0-9_:-]/g, '_');
  const id = rawId || `ext-${idx + 1}`;
  const key = `imp:${sourceName}:${id}:${idx}`;

  const rawAge = Number(row.age);
  const age = Number.isFinite(rawAge) ? Math.round(cl(rawAge, 18, 95)) : 35;
  const rawBirthYear = Number(row.birthYear ?? row.birth_year);
  const birthYear = Number.isFinite(rawBirthYear) && Math.abs((REFERENCE_YEAR - age) - rawBirthYear) <= 1
    ? Math.round(rawBirthYear)
    : (REFERENCE_YEAR - age);
  const ageBand = ageBandForAge(age);
  const sexRaw = String(row.sex || row.gender || '').toLowerCase();
  const isFemale = sexRaw.includes('여') || sexRaw === 'f' || sexRaw === 'female';
  const sex = isFemale ? '여성' : '남성';

  const sido = normalizeSido(row.sido || row.province || row.region || '서울');
  const gu = normalizeSeoulGu(row.gu || row.district || row.city || row.region || '', sido);
  const sigunguType = sido === '서울' ? 'seoul_gu' : (sido === '세종' ? 'special_city' : 'city_si');

  const maritalStatus = normalizeMaritalStatus(row.maritalStatus || row.marital_status || '', age);
  const educationLevel = normalizeEducationLevel(row.educationLevel || row.education_level || '', age);

  const occ = scrubPersonaText(row.occupation || row.job || '', 48);
  const rawEmpStatus = scrubPersonaText(row.employmentStatus || row.employment_status || '', 24).toLowerCase();
  const hasExplicitEmpStatus = VALID_EMPLOYMENT_STATUSES.has(rawEmpStatus);
  let employed;
  if (typeof row.employed === 'boolean') {
    employed = row.employed;
  } else if (hasExplicitEmpStatus) {
    employed = rawEmpStatus === 'employed';
  } else {
    employed = !UNEMPLOYED_OCC_RE.test(occ);
  }
  let employmentStatus = 'employed';
  if (!employed) {
    if (hasExplicitEmpStatus && rawEmpStatus !== 'employed') {
      employmentStatus = rawEmpStatus;
    } else if (/(?:학생|대학원생|\bstudent\b)/i.test(occ) && (age <= 26 || occ.includes('대학원생'))) {
      employmentStatus = 'student';
    } else if (/(?:은퇴|\bretired\b)/i.test(occ) || age >= 65) {
      employmentStatus = 'retired';
    } else if (/(?:주부|가사|\bhomemaker\b)/i.test(occ)) {
      employmentStatus = maritalStatus === '기혼' ? 'homemaker' : 'jobseeker';
    } else {
      employmentStatus = 'jobseeker';
    }
  }
  let job = occ || (employed ? '직장인' : (employmentStatus === 'retired' ? '은퇴자' : (employmentStatus === 'student' ? '대학생' : (employmentStatus === 'homemaker' ? '주부' : '구직자'))));

  if (employmentStatus === 'student') {
    if (educationLevel === '중졸이하' || educationLevel === '대학원') {
      employmentStatus = 'jobseeker';
      if (job === '대학생' || job === '대학원생') job = '구직자';
    } else if (educationLevel === '대졸' && job === '대학생') {
      if (age <= 26) {
        job = '대학원생';
      } else {
        employmentStatus = 'jobseeker';
        job = '구직자';
      }
    } else if (age > 26 && job === '대학생') {
      employmentStatus = 'jobseeker';
      job = '구직자';
    }
  }

  let ksco = employed ? (tables.ksco.includes(row.ksco) ? row.ksco : tables.ksco[hashStr(key + ':ksco') % tables.ksco.length]) : null;
  if (employed && ksco === '관리자' && age < 32) ksco = '사무';
  if (employed && sido === '서울' && ksco === '농림어업') ksco = '서비스';
  const ksicIdx = hashStr(key + ':ksic') % tables.ksic.length;
  let ksic = null;
  let ksicCode = null;
  if (employed) {
    if (typeof row.ksic === 'string' && tables.ksic.includes(row.ksic)) {
      const idxHit = tables.ksic.indexOf(row.ksic);
      ksic = tables.ksic[idxHit];
      ksicCode = tables.ksicCode[idxHit];
    } else if (typeof row.ksicCode === 'string' && tables.ksicCode.includes(row.ksicCode)) {
      const idxHit = tables.ksicCode.indexOf(row.ksicCode);
      ksic = tables.ksic[idxHit];
      ksicCode = tables.ksicCode[idxHit];
    } else {
      ksic = tables.ksic[ksicIdx];
      ksicCode = tables.ksicCode[ksicIdx];
    }
    const pickCompatibleKsic = predicate => {
      const allowedIndices = [];
      for (let ki = 0; ki < tables.ksicCode.length; ki++) {
        if (predicate(tables.ksicCode[ki])) allowedIndices.push(ki);
      }
      if (allowedIndices.length > 0) {
        const chosen = allowedIndices[hashStr(key + ':ksic_compat') % allowedIndices.length];
        ksic = tables.ksic[chosen];
        ksicCode = tables.ksicCode[chosen];
      }
    };
    if (ksco === '농림어업' && ksicCode !== 'UTIL') {
      pickCompatibleKsic(c => c === 'UTIL');
    } else if (ksco === '장치조작' && !KSIC_ALLOWED_MACHINE.has(ksicCode)) {
      pickCompatibleKsic(c => KSIC_ALLOWED_MACHINE.has(c));
    } else if (ksco === '기능원' && !KSIC_ALLOWED_CRAFT.has(ksicCode)) {
      pickCompatibleKsic(c => KSIC_ALLOWED_CRAFT.has(c));
    } else if (ksco === '판매' && KSIC_FORBIDDEN_SALES.has(ksicCode)) {
      pickCompatibleKsic(c => !KSIC_FORBIDDEN_SALES.has(c));
    }
  }

  const famStr = String(row.family_type || row.household_type || row.householdType || '');
  let householdType = VALID_HOUSEHOLD_TYPES.has(row.householdType || row.household_type)
    ? (row.householdType || row.household_type)
    : 'dual_income';
  if (!VALID_HOUSEHOLD_TYPES.has(row.householdType || row.household_type)) {
    if (famStr.includes('1인') || famStr.includes('혼자')) householdType = age >= 60 ? 'single_senior' : 'single_youth';
    else if (!employed && age < 30) householdType = 'student_jobseeker';
    else if (famStr.includes('다세대') || famStr.includes('부모')) householdType = 'multi_gen';
    else householdType = 'single_earner_family';
  }
  const isSingleHh = householdType === 'single_youth' || householdType === 'single_senior';
  const rawFz = Number(row.fz ?? row.household_size);
  const fz = isSingleHh
    ? 1
    : (Number.isInteger(rawFz) && rawFz >= 2 && rawFz <= 8 ? rawFz : 2);
  if (employmentStatus === 'homemaker' && (maritalStatus !== '기혼' || fz === 1)) {
    employmentStatus = 'jobseeker';
  }

  const housingType = normalizeHousingType(row.housingType || row.housing_type || '', fz, age);
  const housingTenure = normalizeHousingTenure(row.housingTenure || row.housing_tenure || '', row.housing_type || '', housingType, age);

  const incManKrw = Number.isFinite(Number(row.incManKrw)) && Number(row.incManKrw) > 0
    ? Math.round(cl(Number(row.incManKrw), 60, 2000))
    : (psycheParams.incMed[Math.min(4, AGE_BANDS_6.indexOf(ageBand))] || 400);
  const incomeTier = VALID_INCOME_TIERS.has(row.incomeTier)
    ? row.incomeTier
    : (incManKrw < 210 ? 'low' : incManKrw < 360 ? 'mid_low' : incManKrw < 560 ? 'mid' : incManKrw < 800 ? 'mid_high' : 'high');

  const lowDebt = householdType === 'student_jobseeker' || employmentStatus === 'student' || age <= 22 || (!employed && age <= 26) || (!employed && incomeTier === 'low');
  let dsrRatio = Number.isFinite(Number(row.dsrRatio))
    ? roundN(cl(Number(row.dsrRatio), 0, 0.7), 3)
    : (lowDebt ? 0.04 : 0.24);
  if (housingTenure === 'family' && !employed) dsrRatio = 0;
  else if (lowDebt && dsrRatio > 0.12) dsrRatio = 0.08;

  const speechRegister = VALID_REGISTERS.has(row.speechRegister) ? row.speechRegister : (age >= 60 ? '하십시오체' : '해요체');

  let rawHobbies = [];
  if (Array.isArray(row.hobbies)) {
    rawHobbies = row.hobbies.map(h => scrubPersonaText(h, 24)).filter(Boolean);
  } else if (typeof row.hobbies_and_interests === 'string' && row.hobbies_and_interests.trim()) {
    rawHobbies = row.hobbies_and_interests.split(/[,/]/).map(h => scrubPersonaText(h, 24)).filter(Boolean);
  }
  const isAllowedHobby = h => {
    if (h === '골프' && (age < 28 || incomeTier === 'low' || householdType === 'student_jobseeker' || (!employed && age < 50))) {
      return false;
    }
    if (h === '육아커뮤니티' && (age < 25 || age > 52 || maritalStatus === '미혼' || fz < 3)) {
      return false;
    }
    if (h === '부동산관심' && (age < 25 || (incomeTier === 'low' && age < 30))) {
      return false;
    }
    if (h === '주식투자' && (age < 21 || (employmentStatus === 'student' && incomeTier === 'low') || (age >= 75 && incomeTier === 'low'))) {
      return false;
    }
    return true;
  };
  const uniqHobbies = [];
  for (const h of rawHobbies) {
    if (!isAllowedHobby(h)) continue;
    if (!uniqHobbies.includes(h)) uniqHobbies.push(h);
    if (uniqHobbies.length === 3) break;
  }
  for (const fb of ['독서', '산책', '음악감상']) {
    if (uniqHobbies.length >= 2) break;
    if (!uniqHobbies.includes(fb)) uniqHobbies.push(fb);
  }
  const hobbies = uniqHobbies;

  const skills = normalizeSkills(row, employed);
  const rawGoal = scrubPersonaText(row.careerGoal || row.career_goals_and_ambitions || '', 48);
  let careerGoal = rawGoal || (employed ? '경력 성장과 생활 안정' : '안정된 일상과 새 기회 준비');
  if (housingTenure === 'owner' && /전세 자금|내 집/.test(careerGoal)) {
    careerGoal = employed ? '경력 성장과 주거 안정 유지' : '안정된 일상과 자산 관리';
  }
  if ((fz === 1 || maritalStatus === '미혼') && /자녀/.test(careerGoal)) {
    careerGoal = employed ? '직무 전문성 강화와 생활 안정' : '안정된 일상과 자기 계발';
  }
  careerGoal = scrubPersonaText(careerGoal, 48) || '안정된 일상과 새 기회 준비';

  const workH = employed ? 40 : 0;
  const commH = employed ? (sido === '서울' || sido === '경기' ? 0.9 : 0.5) : 0;

  const psyRaw = psycheProfile(psycheParams, {
    id: hashStr(key + ':psy'),
    age,
    sx: isFemale ? 1 : 0,
    fz,
    inc: incManKrw,
    workH,
    commH,
    emp: employed,
    ties: 2,
  });
  const psycheObj = {
    b5: {
      O: roundN(psyRaw.b5[0], 3),
      C: roundN(psyRaw.b5[1], 3),
      E: roundN(psyRaw.b5[2], 3),
      A: roundN(psyRaw.b5[3], 3),
      N: roundN(psyRaw.b5[4], 3),
    },
    jeong: Math.round(psyRaw.jeong),
    nunchi: Math.round(psyRaw.nunchi),
    lifeSat: roundN(psyRaw.ls, 2),
    lonely: Boolean(psyRaw.lonely),
    stress: Boolean(psyRaw.stress),
    iso: Boolean(psyRaw.iso),
    trust: Boolean(psyRaw.trust),
    stressSource: psyRaw.src || 'none',
  };

  const u = s => (hashStr(`${key}:${s}`) >>> 0) / 4294967296;
  const boundedRationality = {
    lossAversionLambda: roundN(cl(1.8 + 1.1 * u('la'), 1.4, 3.2), 3),
    statusQuoBias: roundN(cl(0.32 + 0.45 * u('sq'), 0.15, 0.95), 3),
    decoySensitivity: roundN(cl(0.28 + 0.42 * u('dc'), 0.10, 0.85), 3),
    presentBiasBeta: roundN(cl(0.68 + 0.24 * u('pb'), 0.55, 0.98), 3),
    longRunDiscountDelta: roundN(cl(0.92 + 0.05 * u('ld'), 0.88, 0.995), 4),
    priceElasticity: roundN(cl(-1.4 + 0.9 * u('pe'), -2.2, -0.25), 3),
    socialDesirabilityBias: roundN(cl(0.20 + 0.40 * u('sd'), 0.05, 0.75), 3),
  };
  const digitalAdoption = {
    genAi2024: age < 40 && u('g24') < 0.25,
    genAi2025: age < 40 && u('g25') < 0.50,
    shortForm2024: u('s24') < 0.70,
    shortForm2025: u('s25') < 0.86,
  };

  // Interview Q&A: adapt either Simile transcript/interview array OR Nemotron persona columns
  const rawTr = Array.isArray(row.transcript)
    ? row.transcript
    : (Array.isArray(row.interview?.questions) ? row.interview.questions : []);
  const byQ = new Map();
  for (const item of rawTr) {
    if (item && typeof item === 'object' && typeof item.q === 'string' && typeof item.a === 'string') {
      byQ.set(item.q, scrubPersonaText(item.a, 140));
    }
  }
  const npkLife = scrubPersonaText(row.persona || row.cultural_background || '', 160);
  const npkWork = scrubPersonaText(row.professional_persona || row.career_goals_and_ambitions || '', 130);
  const npkDaily = scrubPersonaText(row.daily_civic_persona || row.family_persona || '', 130);
  const fallbackMap = {
    life: npkLife || `${sido} 거주 ${age}세 ${job}.`,
    housing: `${gu ? `서울 ${gu}` : sido} ${housingTenure} ${housingType} 거주, DSR ${Math.round(dsrRatio * 100)}%.`,
    household: npkDaily || `${maritalStatus} ${householdType} (${fz}인 가구).`,
    commute: employed ? `하루 ${commH}시간 이동하며 일과를 보냅니다.` : '동네 중심으로 일과를 보냅니다.',
    work: npkWork || `${job}, 월 가구소득 ${incManKrw}만원 수준입니다.`,
    social: psycheObj.lonely ? '외로움을 가끔 느끼며 교류를 늘리려 합니다.' : '주변 지인과 꾸준히 교류합니다.',
    values: '가족과 일상의 안정을 중시합니다.',
    trust: psycheObj.trust ? '이웃과 공동체를 대체로 신뢰합니다.' : '신중하게 신뢰를 쌓는 편입니다.',
    outlook: '물가와 생활비 변화를 주의 깊게 살핍니다.',
    wish: `${gu ? `서울 ${gu}` : sido}의 생활 인프라와 교통 여건 개선을 바랍니다.`,
  };
  const questions = INTERVIEW_QUESTIONS.map(([q, text]) => ({
    q,
    text,
    a: scrubPersonaText(byQ.get(q) || fallbackMap[q], 140),
  }));

  const reflections = {
    psychologist: scrubPersonaText(row.interview?.reflections?.psychologist || `만족도 ${psycheObj.lifeSat}/10, 정 ${psycheObj.jeong}, 눈치 ${psycheObj.nunchi}.`, 140),
    economist: scrubPersonaText(row.interview?.reflections?.economist || `${incomeTier}(월 ${incManKrw}만원), ${housingTenure} ${housingType}, 손실회피 ${boundedRationality.lossAversionLambda}.`, 140),
    sociologist: scrubPersonaText(row.interview?.reflections?.sociologist || `${sido} ${maritalStatus} ${householdType}(${fz}인), ${educationLevel}, ${speechRegister}.`, 140),
  };

  // Pre-simulation 6-domain behavioral history
  const rawBh = Array.isArray(row.behavioralHistory) ? row.behavioralHistory : [];
  const bhByDomain = new Map();
  for (const ev of rawBh) {
    if (ev && typeof ev === 'object' && BEHAVIORAL_DOMAINS.includes(ev.domain)) {
      const allowed = DOMAIN_ACTIONS[ev.domain] || [];
      let action = ev.action;
      if (ev.domain === 'commute' && action === 'remote_wfh' && (!employed || !WHITE_COLLAR_KSCO.has(ksco))) {
        action = 'subway_bus';
      }
      if (allowed.includes(action)) {
        bhByDomain.set(ev.domain, {
          t: Number.isFinite(Number(ev.t)) ? Number(ev.t) : -60,
          domain: ev.domain,
          action,
          outcome: roundN(cl(Number(ev.outcome) || 0, -1, 1), 3),
          magnitude: roundN(cl(Number(ev.magnitude) || 0.5, 0, 1), 3),
          context: scrubPersonaText(ev.context || 'imported_history', 40),
        });
      }
    }
  }
  const defaultBh = [
    { t: -180, domain: 'spending', action: 'maintain_budget', outcome: 0.05, magnitude: 0.5, context: 'imported_spending' },
    { t: -150, domain: 'housing', action: housingTenure === 'owner' ? 'stay_owner_wait' : 'renew_current', outcome: 0.08, magnitude: 0.5, context: 'imported_housing' },
    { t: -120, domain: 'commute', action: 'subway_bus', outcome: 0.05, magnitude: 0.45, context: 'imported_commute' },
    { t: -90, domain: 'civic', action: psycheObj.trust ? 'follow_advisory' : 'observe_quietly', outcome: 0.12, magnitude: 0.45, context: 'imported_civic' },
    { t: -60, domain: 'media', action: 'verify_news', outcome: 0.15, magnitude: 0.5, context: 'imported_media' },
    { t: -30, domain: 'micro_econ', action: 'stick_default', outcome: 0.06, magnitude: 0.45, context: 'imported_micro_econ' },
  ];
  const behavioralHistory = defaultBh.map(def => bhByDomain.get(def.domain) || def);

  const cleanedName = scrubPersonaText(typeof row.name === 'string' ? row.name : '', 24);
  const safeName = /[\p{L}\p{N}]/u.test(cleanedName) ? cleanedName : `시민${idx + 1}`;
  const baseRecord = {
    id,
    name: safeName,
    age,
    birthYear,
    ageBand,
    sex,
    sido,
    gu,
    sigunguType,
    maritalStatus,
    educationLevel,
    employed,
    employmentStatus,
    job,
    ksco,
    ksic,
    ksicCode,
    incomeTier,
    incManKrw,
    householdType,
    fz,
    housingType,
    housingTenure,
    dsrRatio,
    workH,
    commH,
    speechRegister,
    hobbies,
    skills,
    careerGoal,
    digitalAdoption,
    psyche: psycheObj,
    boundedRationality,
    interview: { questions, reflections },
    behavioralHistory,
    importedFrom: scrubPersonaText(sourceName, 48),
    synthetic: true,
    estimated: true,
    piiFree: true,
  };

  const composed = composeKoreanNarratives(baseRecord);
  baseRecord.narratives = {
    persona: npkLife || composed.persona,
    professional: npkWork || composed.professional,
    dailyCivic: npkDaily || composed.dailyCivic,
  };
  return baseRecord;
}

export function importPersonasFromJsonl(jsonlText, opts = {}) {
  const license = String(opts.license || 'CC-BY-4.0').trim();
  const sourceName = scrubPersonaText(opts.source || 'external-jsonl', 48) || 'external-jsonl';
  const limit = Number.isInteger(opts.limit) && opts.limit > 0 ? Math.min(opts.limit, 5000) : 2000;

  if (!ALLOWED_LICENSES.has(license)) {
    return {
      ok: false,
      error: 'unsupported_license',
      detail: `License '${scrubPersonaText(license, 40)}' is not in the open/consented allowlist`,
      importedCount: 0,
      rejectedPii: 0,
      rejectedMalformed: 0,
      rejectedForbiddenKeys: 0,
      rejectedLicense: 1,
      rejectedPolitician: 0,
      rejectedDuplicate: 0,
    };
  }

  const psycheParams = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/npc/psyche.json'), 'utf8'));
  const tables = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'public/data/npc/ko-personas-tables.json'), 'utf8'));

  const lines = String(jsonlText || '').split(/\r?\n/);
  const personas = [];
  const seenIds = new Set();
  const seenProse = new Set();
  let rejectedPii = 0;
  let rejectedMalformed = 0;
  let rejectedForbiddenKeys = 0;
  let rejectedLicense = 0;
  let rejectedPolitician = 0;
  let rejectedDuplicate = 0;
  const rejectionReasons = [];

  for (let lineNo = 0; lineNo < lines.length; lineNo++) {
    const raw = lines[lineNo].trim();
    if (!raw) continue;
    if (personas.length >= limit) break;

    const badKey = hasForbiddenKeysInJsonText(raw);
    if (badKey) {
      rejectedForbiddenKeys += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'forbidden_key' });
      continue;
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      rejectedMalformed += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'malformed_json' });
      continue;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      rejectedMalformed += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'non_object_row' });
      continue;
    }

    if (parsed.license !== undefined && !ALLOWED_LICENSES.has(String(parsed.license))) {
      rejectedLicense += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'unsupported_row_license' });
      continue;
    }

    const rowScan = {
      bannedPunctPaths: [],
      surrogatePaths: [],
      controlCharPaths: [],
      piiHits: [],
      forbiddenKeyPaths: [],
      structuralErrors: [],
    };
    scanObjectForIssues(parsed, `row[${lineNo + 1}]`, rowScan, 0);
    if (rowScan.forbiddenKeyPaths.length > 0) {
      rejectedForbiddenKeys += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'forbidden_key' });
      continue;
    }
    if (rowScan.structuralErrors.length > 0) {
      rejectedMalformed += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'structural_error' });
      continue;
    }
    if (rowScan.piiHits.length > 0) {
      rejectedPii += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: `pii_${rowScan.piiHits[0].kind}` });
      continue;
    }

    const rawRowId = typeof parsed.id === 'string' ? parsed.id.trim() : (typeof parsed.uuid === 'string' ? parsed.uuid.trim() : '');
    if (rawRowId && FORBIDDEN_OBJECT_KEYS.has(rawRowId)) {
      rejectedForbiddenKeys += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'forbidden_id' });
      continue;
    }

    if (parsed.name !== undefined && parsed.name !== null && typeof parsed.name !== 'string') {
      const coercedName = Array.isArray(parsed.name)
        ? parsed.name.map(x => String(x ?? '')).join('')
        : String(parsed.name);
      if (isBlockedPublicFigureName(coercedName) || isBlockedPublicFigureName(scrubPersonaText(coercedName, 40))) {
        rejectedPolitician += 1;
        rejectionReasons.push({ line: lineNo + 1, reason: 'blocked_politician_name' });
      } else {
        rejectedMalformed += 1;
        rejectionReasons.push({ line: lineNo + 1, reason: 'non_string_name' });
      }
      continue;
    }

    const rawName = typeof parsed.name === 'string' ? parsed.name : '';
    const candName = scrubPersonaText(rawName, 24);
    if ((rawName && isBlockedPublicFigureName(rawName)) || (candName && isBlockedPublicFigureName(candName))) {
      rejectedPolitician += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'blocked_politician_name' });
      continue;
    }

    const normalized = normalizeExternalRow(parsed, personas.length, psycheParams, tables, sourceName);
    if (isBlockedPublicFigureName(normalized.name)) {
      rejectedPolitician += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'blocked_politician_name' });
      continue;
    }
    if (FORBIDDEN_OBJECT_KEYS.has(normalized.id)) {
      rejectedForbiddenKeys += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'forbidden_id' });
      continue;
    }
    if (seenIds.has(normalized.id)) {
      rejectedDuplicate += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: 'duplicate_id' });
      continue;
    }

    const baseProse = scrubPersonaText(normalized.narratives?.persona || '', 180)
      || `${normalized.sido}에 거주하는 ${normalized.age}세 시민입니다.`;
    let finalProse = baseProse;
    if (seenProse.has(finalProse)) {
      const locTag = normalized.gu ? `서울 ${normalized.gu}` : normalized.sido;
      let suffixIdx = 1;
      while (seenProse.has(finalProse)) {
        const suffix = suffixIdx === 1
          ? ` (${locTag}, ${normalized.age}세 ${normalized.name}, 식별 ${normalized.id})`
          : ` (${locTag}, ${normalized.name}, 식별 ${normalized.id}, 순번 ${suffixIdx})`;
        const maxBase = Math.max(16, 180 - suffix.length);
        finalProse = scrubPersonaText(`${sliceUtf16Safe(baseProse, maxBase).trim()}${suffix}`, 180);
        suffixIdx += 1;
      }
    }
    normalized.narratives.persona = finalProse;

    const postScan = {
      bannedPunctPaths: [],
      surrogatePaths: [],
      controlCharPaths: [],
      piiHits: [],
      forbiddenKeyPaths: [],
      structuralErrors: [],
    };
    scanObjectForIssues(normalized, `normalized[${lineNo + 1}]`, postScan, 0);
    if (postScan.piiHits.length > 0) {
      rejectedPii += 1;
      rejectionReasons.push({ line: lineNo + 1, reason: `pii_${postScan.piiHits[0].kind}` });
      continue;
    }

    seenIds.add(normalized.id);
    seenProse.add(finalProse);
    personas.push(normalized);
  }

  const strat = computeKosisStratificationReport(personas);
  const corpus = {
    schema: SCHEMA_V1,
    version: 1,
    generatedBy: 'scripts/import-kr-personas.mjs',
    source: sourceName,
    count: personas.length,
    synthetic: true,
    estimated: true,
    piiFree: true,
    license,
    provenance: {
      source: sourceName,
      license,
      importedAt: 'deterministic-import',
    },
    stratificationSummary: {
      sidoCounts: strat.sidoCounts,
      seoulGuCounts: strat.seoulGuCounts,
      ageBandCounts: strat.ageBandCounts,
      sexCounts: strat.sexCounts,
      incomeTierCounts: strat.incomeTierCounts,
      housingTenureCounts: strat.housingTenureCounts,
      housingTypeCounts: strat.housingTypeCounts,
      maritalStatusCounts: strat.maritalStatusCounts,
      educationLevelCounts: strat.educationLevelCounts,
      householdTypeCounts: strat.householdTypeCounts,
      kosisAgeBandTvd: strat.kosisAgeBandTvd,
      kosisSidoTvd: strat.kosisSidoTvd,
    },
    disclaimer: 'Imported synthetic or consented Korean citizen persona corpus (estimated: true, piiFree: true).',
    personas,
  };

  const validation = personas.length > 0
    ? validatePersonaCorpus(corpus, { strictStratification: false })
    : { ok: false, errors: ['no valid personas imported'] };

  let compactCorpus = null;
  let compactEncodeError = null;
  if (personas.length > 0 && validation.ok) {
    try {
      compactCorpus = encodeCompactCorpus({ ...corpus, schema: SCHEMA_V2, version: 2 });
    } catch (err) {
      compactEncodeError = `compact encode failed: ${scrubPersonaText(err?.message || String(err), 160)}`;
    }
  }

  const compactValidation = compactCorpus
    ? validatePersonaCorpus(compactCorpus, { strictStratification: false, maxBytes: null })
    : {
      ok: false,
      errors: compactEncodeError
        ? [compactEncodeError]
        : (personas.length === 0 ? ['no valid personas imported'] : (validation.errors || ['corpus validation failed'])),
      metrics: { pgmViolations: 0 },
    };

  const allErrors = [
    ...(validation.errors || []),
    ...((compactValidation.errors || []).filter(e => !(validation.errors || []).includes(e))),
  ];
  const combinedOk = personas.length > 0
    && validation.ok
    && compactValidation.ok
    && (compactValidation.metrics?.pgmViolations ?? 0) === 0;
  const mergedValidation = {
    ...compactValidation,
    ok: combinedOk,
    errors: allErrors.slice(0, 30),
    errorCount: allErrors.length,
  };

  return {
    ok: combinedOk,
    importedCount: personas.length,
    rejectedPii,
    rejectedMalformed,
    rejectedForbiddenKeys,
    rejectedLicense,
    rejectedPolitician,
    rejectedDuplicate,
    rejectionReasons: rejectionReasons.slice(0, 50),
    license,
    source: sourceName,
    stratification: strat,
    validation: mergedValidation,
    compactValidation,
    corpus,
    compactCorpus,
  };
}

export function exportPersonasToNemotronJsonl(corpus) {
  if (!corpus || typeof corpus !== 'object' || Array.isArray(corpus)) {
    throw new TypeError('corpus must be a plain object');
  }
  const isCompactEncoded = (
    corpus.schema === SCHEMA_V2
    && Object.hasOwn(corpus, 'dict')
    && corpus.dict
    && typeof corpus.dict === 'object'
    && !Array.isArray(corpus.dict)
  );
  const hydrated = isCompactEncoded
    ? decodeCompactCorpus(corpus, { includeInterview: false })
    : corpus;
  const list = Array.isArray(hydrated.personas) ? hydrated.personas : [];
  const lines = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p || typeof p !== 'object') continue;
    const narr = (p.narratives && p.narratives.persona && p.narratives.professional && p.narratives.dailyCivic)
      ? p.narratives
      : composeKoreanNarratives(p);
    const isSingleHh = p.householdType === 'single_youth' || p.householdType === 'single_senior';
    const householdSize = Number.isInteger(p.fz) && p.fz >= 1 ? p.fz : (isSingleHh ? 1 : 2);
    const row = {
      uuid: scrubPersonaText(p.id, 64),
      name: scrubPersonaText(p.name, 40),
      age: p.age,
      birth_year: Number.isFinite(p.birthYear) ? p.birthYear : (REFERENCE_YEAR - p.age),
      sex: p.sex,
      province: p.sido,
      city: p.gu || p.sido,
      marital_status: p.maritalStatus || '미혼',
      education_level: p.educationLevel || '대졸',
      household_type: p.householdType,
      household_size: householdSize,
      housing_type: p.housingType || '아파트',
      housing_tenure: p.housingTenure,
      employed: Boolean(p.employed),
      employment_status: p.employmentStatus || (p.employed ? 'employed' : 'jobseeker'),
      occupation: p.job,
      ksco: p.ksco ?? null,
      ksic: p.ksic ?? null,
      hobbies_and_interests: Array.isArray(p.hobbies) ? p.hobbies.join(', ') : '',
      skills_and_expertise: Array.isArray(p.skills) ? p.skills.join(', ') : '',
      career_goals_and_ambitions: scrubPersonaText(p.careerGoal || '', 64),
      persona: scrubPersonaText(narr.persona, 200),
      professional_persona: scrubPersonaText(narr.professional, 160),
      daily_civic_persona: scrubPersonaText(narr.dailyCivic, 160),
      synthetic: true,
      estimated: true,
      pii_free: true,
    };
    const line = JSON.stringify(row);
    if (HAS_BANNED_PUNCT_RE.test(line)) {
      throw new Error(`banned punctuation in exported Nemotron row ${row.uuid}`);
    }
    const piiKind = detectPii(line);
    if (piiKind) {
      throw new Error(`PII (${piiKind}) detected in exported Nemotron row ${row.uuid}`);
    }
    lines.push(line);
  }
  return lines.length > 0 ? `${lines.join('\n')}\n` : '';
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2);
  const arg = (flag, d = null) => {
    const i = argv.indexOf(flag);
    return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d;
  };
  const doCheck = argv.includes('--check');
  const importPath = arg('--import', null);
  const exportNemotronPath = arg('--export-nemotron', null);
  const outPath = arg('--out', null);
  const dryRun = argv.includes('--dry-run');

  if (exportNemotronPath) {
    const filePath = path.resolve(arg('--file', DEFAULT_CORPUS_PATH));
    if (!fs.existsSync(filePath)) {
      console.error(JSON.stringify({ ok: false, error: 'missing_corpus', path: filePath }));
      process.exit(1);
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const jsonl = exportPersonasToNemotronJsonl(parsed);
    const bytes = Buffer.byteLength(jsonl, 'utf8');
    const count = jsonl ? jsonl.trim().split('\n').length : 0;
    let writtenPath = null;
    if (!dryRun) {
      const absOut = path.resolve(exportNemotronPath);
      fs.mkdirSync(path.dirname(absOut), { recursive: true });
      const tmp = `${absOut}.tmp.${process.pid}.${Date.now()}`;
      fs.writeFileSync(tmp, jsonl, 'utf8');
      fs.renameSync(tmp, absOut);
      writtenPath = absOut;
    }
    console.log(JSON.stringify({
      ok: true,
      mode: 'export-nemotron',
      dryRun: Boolean(dryRun),
      count,
      bytes,
      writtenPath,
    }));
    process.exit(0);
  }

  if (doCheck || (!importPath && argv.length === 0)) {
    const filePath = path.resolve(arg('--file', DEFAULT_CORPUS_PATH));
    if (!fs.existsSync(filePath)) {
      console.error(JSON.stringify({ ok: false, error: 'missing_corpus', path: filePath }));
      process.exit(1);
    }
    const rawText = fs.readFileSync(filePath, 'utf8');
    const diskBytes = Buffer.byteLength(rawText, 'utf8');
    if (HAS_BANNED_PUNCT_RE.test(rawText)) {
      console.error(JSON.stringify({ ok: false, error: 'banned_punctuation_in_raw_file' }));
      process.exit(1);
    }
    if (LONE_SURROGATE_RE.test(rawText)) {
      console.error(JSON.stringify({ ok: false, error: 'lone_surrogate_in_raw_file' }));
      process.exit(1);
    }
    const badKey = hasForbiddenKeysInJsonText(rawText);
    if (badKey) {
      console.error(JSON.stringify({ ok: false, error: 'forbidden_key_in_raw_file', key: badKey }));
      process.exit(1);
    }
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      console.error(JSON.stringify({ ok: false, error: 'invalid_json' }));
      process.exit(1);
    }
    const res = validatePersonaCorpus(parsed, {
      strictStratification: true,
      expectedCount: 360,
      diskBytes,
      maxBytes: COMPACT_MAX_BYTES,
    });
    const summary = {
      ok: res.ok,
      path: filePath,
      bytes: diskBytes,
      metrics: res.metrics,
      errors: res.errors,
    };
    if (!res.ok) {
      console.error(JSON.stringify(summary, null, 2));
      process.exit(1);
    }
    console.log(JSON.stringify(summary));
    process.exit(0);
  }

  if (importPath) {
    const absIn = path.resolve(importPath);
    if (!fs.existsSync(absIn)) {
      console.error(JSON.stringify({ ok: false, error: 'missing_input', path: absIn }));
      process.exit(1);
    }
    const raw = fs.readFileSync(absIn, 'utf8');
    const license = arg('--license', 'CC-BY-4.0');
    const source = arg('--source', path.basename(absIn));
    const limitRaw = arg('--limit', null);
    const limit = limitRaw ? Number.parseInt(limitRaw, 10) : 2000;
    const res = importPersonasFromJsonl(raw, { license, source, limit });
    if (!res.ok) {
      console.error(JSON.stringify({
        ok: false,
        error: res.error || 'import_failed',
        detail: res.detail || res.validation?.errors?.[0] || 'no valid rows',
        importedCount: res.importedCount,
        rejectedPii: res.rejectedPii,
        rejectedMalformed: res.rejectedMalformed,
        rejectedForbiddenKeys: res.rejectedForbiddenKeys,
        rejectedLicense: res.rejectedLicense,
      }));
      process.exit(1);
    }
    let writtenPath = null;
    let writtenBytes = 0;
    if (!dryRun && outPath) {
      const absOut = path.resolve(outPath);
      fs.mkdirSync(path.dirname(absOut), { recursive: true });
      const tmp = `${absOut}.tmp.${process.pid}.${Date.now()}`;
      const serialized = serializeCompactCorpus(res.compactCorpus, { maxBytes: null });
      writtenBytes = Buffer.byteLength(serialized, 'utf8');
      fs.writeFileSync(tmp, serialized, 'utf8');
      fs.renameSync(tmp, absOut);
      writtenPath = absOut;
    }
    console.log(JSON.stringify({
      ok: true,
      dryRun: Boolean(dryRun || !outPath),
      schema: SCHEMA_V2,
      writtenPath,
      writtenBytes,
      importedCount: res.importedCount,
      rejectedPii: res.rejectedPii,
      rejectedMalformed: res.rejectedMalformed,
      rejectedForbiddenKeys: res.rejectedForbiddenKeys,
      rejectedLicense: res.rejectedLicense,
      rejectedPolitician: res.rejectedPolitician,
      license: res.license,
      source: res.source,
      kosisAgeBandTvd: res.stratification.kosisAgeBandTvd,
      kosisSidoTvd: res.stratification.kosisSidoTvd,
    }));
    process.exit(0);
  }
}

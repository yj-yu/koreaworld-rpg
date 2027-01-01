// Factorized compact v2 codec (koop-kr-deep-personas/2) with seamless v1 backward compatibility.
// Pure Node.js 22 ESM, zero external dependencies.
// Compresses 360 stratified Korean personas (including 3 natural Korean prose facets) from
// 1,208,196 B (v1) down to <= 450,000 B (target 355-405 KB) using shared corpus-level
// dictionary tables, compact numeric tuples, 5-tuple behavioralHistory events, hoisted
// corpus flags, and canonical minified JSON.
//
// Proactively hardened against prototype pollution, hostile Proxies, sparse arrays,
// negative zero (-0), non-finite numbers, out-of-range dict indices, and lone UTF-16 surrogates.

import crypto from 'node:crypto';
import { ageBandForAge, REFERENCE_YEAR } from './pgm-korea.mjs';
import { composeKoreanNarratives, synthesizeInterview, buildPersonaPrompt } from './narrative-ko.mjs';

export const SCHEMA_V1 = 'koop-kr-deep-personas/1';
export const SCHEMA_V2 = 'koop-kr-deep-personas/2';
export const COMPACT_MAX_BYTES = 450000;

export const FORBIDDEN_OBJECT_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  '__defineGetter__',
  '__defineSetter__',
  '__lookupGetter__',
  '__lookupSetter__',
]);

export const DEFAULT_EVENT_CONTEXT_BY_DOMAIN = Object.freeze(Object.assign(Object.create(null), {
  spending: 'inflation_basket_2025',
  housing: 'housing_renewal_choice',
  commute: 'commute_transit_reaction',
  civic: 'civic_neighbor_action',
  media: 'digital_ai_2024_2025',
  micro_econ: 'behavioral_econ_game',
}));

const BANNED_PUNCT_CHARS = String.fromCharCode(0x2013, 0x2014, 0x00b7);
const BANNED_PUNCT_RE = new RegExp('[' + BANNED_PUNCT_CHARS + ']', 'g');
const BANNED_PUNCT_TEST_RE = new RegExp('[' + BANNED_PUNCT_CHARS + ']');
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f\ufeff]/g;

export function cleanZero(v) {
  return Object.is(v, -0) || v === 0 ? 0 : v;
}

function scrubString(raw, maxLen = 512) {
  let out = String(raw ?? '');
  if (typeof out.toWellFormed === 'function') out = out.toWellFormed();
  out = out.replace(BANNED_PUNCT_RE, ',').replace(CONTROL_CHAR_RE, ' ').replace(/\s+/g, ' ').trim();
  if (out.length <= maxLen) return out;
  let end = maxLen;
  if (end > 0) {
    const code = out.charCodeAt(end - 1);
    if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  }
  return out.slice(0, Math.max(0, end)).trim();
}

function assertFiniteNumber(val, label) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new TypeError(`${label} must be a finite number`);
  }
  return cleanZero(val);
}

function assertBoundedAge(val, label) {
  const age = assertFiniteNumber(val, label);
  if (age < 0 || age > 120) {
    throw new RangeError(`${label} (${age}) must be within [0, 120]`);
  }
  return age;
}

function assertSafeId(val, label = 'id') {
  if (typeof val !== 'string') {
    throw new TypeError(`${label} must be a string`);
  }
  const clean = scrubString(val, 128);
  if (!clean) {
    throw new TypeError(`${label} must be non-empty`);
  }
  if (FORBIDDEN_OBJECT_KEYS.has(clean)) {
    throw new TypeError(`${label} cannot be a forbidden object key`);
  }
  return clean;
}

function hasBannedPunctDeep(val, depth = 0) {
  if (depth > 12 || val === null || val === undefined) return false;
  if (typeof val === 'string') return BANNED_PUNCT_TEST_RE.test(val);
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      if (hasBannedPunctDeep(val[i], depth + 1)) return true;
    }
    return false;
  }
  if (typeof val === 'object') {
    for (const k of Object.keys(val)) {
      if (BANNED_PUNCT_TEST_RE.test(k)) return true;
      if (hasBannedPunctDeep(val[k], depth + 1)) return true;
    }
  }
  return false;
}

function scrubMetadataDeep(val, depth = 0) {
  if (depth > 12 || val === null || val === undefined) return val;
  if (typeof val === 'string') return scrubString(val, 512);
  if (typeof val === 'number') return assertFiniteNumber(val, 'metadata');
  if (typeof val === 'boolean') return val;
  if (Array.isArray(val)) return val.map(v => scrubMetadataDeep(v, depth + 1));
  if (typeof val === 'object') {
    const out = {};
    for (const k of Object.keys(val)) {
      if (FORBIDDEN_OBJECT_KEYS.has(k)) {
        throw new TypeError(`forbidden metadata key: ${k}`);
      }
      const cleanKey = scrubString(k, 128);
      if (!cleanKey || FORBIDDEN_OBJECT_KEYS.has(cleanKey)) {
        throw new TypeError(`invalid metadata key: ${k}`);
      }
      out[cleanKey] = scrubMetadataDeep(val[k], depth + 1);
    }
    return out;
  }
  return val;
}

export function hasForbiddenKeysInJsonText(rawJson) {
  if (typeof rawJson !== 'string') return null;
  const len = rawJson.length;
  let i = 0;
  while (i < len) {
    if (rawJson.charCodeAt(i) !== 34) { // '"'
      i += 1;
      continue;
    }
    // Parse JSON string token in linear time, decoding \uXXXX and backslash escapes
    i += 1;
    let decoded = '';
    let hasEscape = false;
    const start = i;
    while (i < len) {
      const ch = rawJson.charCodeAt(i);
      if (ch === 34) break; // closing '"'
      if (ch === 92) { // '\\'
        if (!hasEscape) {
          decoded = rawJson.slice(start, i);
          hasEscape = true;
        }
        i += 1;
        if (i >= len) break;
        const esc = rawJson[i];
        if (esc === 'u' && i + 4 < len) {
          const hex = rawJson.slice(i + 1, i + 5);
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            decoded += String.fromCharCode(parseInt(hex, 16));
            i += 5;
            continue;
          }
        }
        if (esc === '"' || esc === '\\' || esc === '/') decoded += esc;
        else if (esc === 'b') decoded += '\b';
        else if (esc === 'f') decoded += '\f';
        else if (esc === 'n') decoded += '\n';
        else if (esc === 'r') decoded += '\r';
        else if (esc === 't') decoded += '\t';
        else decoded += esc;
        i += 1;
        continue;
      }
      if (hasEscape) decoded += rawJson[i];
      i += 1;
    }
    const token = hasEscape ? decoded : rawJson.slice(start, i);
    i += 1; // skip closing '"'
    // Check whether the next non-whitespace character is ':' (meaning this string is an object key)
    let j = i;
    while (j < len) {
      const ws = rawJson.charCodeAt(j);
      if (ws === 32 || ws === 9 || ws === 10 || ws === 13) j += 1;
      else break;
    }
    if (j < len && rawJson.charCodeAt(j) === 58) { // ':'
      if (FORBIDDEN_OBJECT_KEYS.has(token)) return token;
    }
  }
  return null;
}

// Single-read untrusted value cloning with Proxy traps, prototype-pollution,
// sparse-array, depth, and node-count protection.
export function safeCloneUntrusted(val, { maxDepth = 12, maxNodes = 250000 } = {}) {
  let nodes = 0;

  function walk(v, depth) {
    if (depth > maxDepth) {
      throw new RangeError('untrusted input exceeds maximum nesting depth');
    }
    if (v === null || v === undefined) return v;
    const t = typeof v;
    if (t === 'boolean') return v;
    if (t === 'number') {
      if (!Number.isFinite(v)) {
        throw new TypeError('non-finite number in input');
      }
      return cleanZero(v);
    }
    if (t === 'string') {
      let s = typeof v.toWellFormed === 'function' ? v.toWellFormed() : v;
      return s;
    }
    if (t !== 'object') {
      throw new TypeError(`unsupported value type: ${t}`);
    }

    nodes += 1;
    if (nodes > maxNodes) {
      throw new RangeError('untrusted input exceeds maximum node count');
    }

    let isArr;
    let proto;
    try {
      isArr = Array.isArray(v);
      proto = Object.getPrototypeOf(v);
    } catch {
      throw new TypeError('hostile proxy or object rejected');
    }

    if (isArr) {
      let len;
      try {
        len = v.length;
      } catch {
        throw new TypeError('hostile array length rejected');
      }
      if (!Number.isInteger(len) || len < 0 || len > 100000) {
        throw new RangeError('invalid array length');
      }
      const out = [];
      for (let i = 0; i < len; i++) {
        let hasIdx;
        let elem;
        try {
          hasIdx = Object.hasOwn(v, i);
          if (hasIdx) elem = v[i];
        } catch {
          throw new TypeError('hostile array element rejected');
        }
        if (!hasIdx) {
          throw new TypeError(`sparse array hole detected at index ${i}`);
        }
        out.push(walk(elem, depth + 1));
      }
      return out;
    }

    if (proto !== Object.prototype && proto !== null) {
      throw new TypeError('non-plain object prototype rejected');
    }

    let keys;
    try {
      keys = Object.keys(v);
    } catch {
      throw new TypeError('hostile ownKeys rejected');
    }
    const out = {};
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_OBJECT_KEYS.has(k)) {
        throw new TypeError(`forbidden object key: ${k}`);
      }
      let propVal;
      try {
        if (!Object.hasOwn(v, k)) continue;
        propVal = v[k];
      } catch {
        throw new TypeError(`hostile property getter rejected at ${k}`);
      }
      out[k] = walk(propVal, depth + 1);
    }
    return out;
  }

  return walk(val, 0);
}

function createDictBuilder() {
  const tables = Object.create(null);
  const maps = Object.create(null);
  const names = [
    'sido', 'gu', 'sigunguType', 'employmentStatus', 'ksco', 'ksic', 'ksicCode',
    'job', 'incomeTier', 'householdType', 'housingType', 'housingTenure',
    'maritalStatus', 'educationLevel', 'speechRegister', 'hobbies', 'skills',
    'careerGoals', 'stressSources', 'eventDomains', 'eventActions', 'eventOutcomes',
    'eventContexts',
  ];
  for (const name of names) {
    tables[name] = [];
    maps[name] = new Map();
  }
  const ksicPairMap = new Map();

  function internStr(tableName, val, { nullable = false, maxLen = 80 } = {}) {
    if (val === null || val === undefined) {
      if (nullable) return -1;
      throw new TypeError(`missing required dictionary value for ${tableName}`);
    }
    const clean = scrubString(val, maxLen);
    if (!clean) {
      if (nullable) return -1;
      throw new TypeError(`empty dictionary value for ${tableName}`);
    }
    const m = maps[tableName];
    if (m.has(clean)) return m.get(clean);
    const idx = tables[tableName].length;
    tables[tableName].push(clean);
    m.set(clean, idx);
    return idx;
  }

  function internKsicPair(ksic, ksicCode) {
    if (ksic === null || ksic === undefined) return -1;
    const cleanKsic = scrubString(ksic, 40);
    const cleanCode = scrubString(ksicCode ?? '', 24);
    if (!cleanKsic) return -1;
    const pairKey = `${cleanKsic}\0${cleanCode}`;
    if (ksicPairMap.has(pairKey)) return ksicPairMap.get(pairKey);
    const idx = tables.ksic.length;
    tables.ksic.push(cleanKsic);
    tables.ksicCode.push(cleanCode);
    ksicPairMap.set(pairKey, idx);
    return idx;
  }

  function internNum(tableName, num) {
    const clean = assertFiniteNumber(num, tableName);
    const m = maps[tableName];
    if (m.has(clean)) return m.get(clean);
    const idx = tables[tableName].length;
    tables[tableName].push(clean);
    m.set(clean, idx);
    return idx;
  }

  function build() {
    const dict = {};
    for (const name of names) {
      if (name === 'eventContexts' && tables.eventContexts.length === 0) continue;
      dict[name] = tables[name];
    }
    return dict;
  }

  return { internStr, internKsicPair, internNum, build };
}

function validateDictShallow(rawDict) {
  if (!rawDict || typeof rawDict !== 'object') {
    throw new TypeError('compact v2 persona requires a valid dict object');
  }
  try {
    if (Array.isArray(rawDict)) {
      throw new TypeError('compact v2 dict must be a plain object');
    }
    const proto = Object.getPrototypeOf(rawDict);
    if (proto !== Object.prototype && proto !== null) {
      throw new TypeError('compact v2 dict must be a plain object');
    }
    const keys = Object.keys(rawDict);
    for (let i = 0; i < keys.length; i++) {
      if (FORBIDDEN_OBJECT_KEYS.has(keys[i])) {
        throw new TypeError(`forbidden key in dict: ${keys[i]}`);
      }
    }
  } catch (err) {
    throw err instanceof TypeError ? err : new TypeError('hostile dict object rejected');
  }
  return rawDict;
}

function lookupDictEntry(dict, tableName, idx, { nullable = false, expectType = 'string' } = {}) {
  if (!Number.isInteger(idx)) {
    throw new RangeError(`dict.${tableName} index must be an integer`);
  }
  if (nullable && idx === -1) return null;
  let hasTable;
  let arr;
  try {
    hasTable = Boolean(dict && typeof dict === 'object' && Object.hasOwn(dict, tableName));
    if (hasTable) arr = dict[tableName];
  } catch {
    throw new TypeError(`hostile dict access at ${tableName}`);
  }
  if (!hasTable) {
    throw new RangeError(`missing dict.${tableName}`);
  }
  let isArr;
  let len;
  let hasIdx;
  let val;
  try {
    isArr = Array.isArray(arr);
    if (isArr) {
      len = arr.length;
      if (idx >= 0 && idx < len) {
        hasIdx = Object.hasOwn(arr, idx);
        if (hasIdx) val = arr[idx];
      }
    }
  } catch {
    throw new TypeError(`hostile dict.${tableName} array access`);
  }
  if (!isArr || idx < 0 || idx >= len || !hasIdx) {
    throw new RangeError(`dict.${tableName}[${idx}] out of range`);
  }
  if (expectType === 'number') {
    return assertFiniteNumber(val, `dict.${tableName}[${idx}]`);
  }
  if (typeof val !== 'string') {
    throw new TypeError(`dict.${tableName}[${idx}] must be a string`);
  }
  return scrubString(val, 160);
}

export function encodeCompactCorpus(rawHydratedCorpus, opts = {}) {
  const hydrated = safeCloneUntrusted(rawHydratedCorpus);
  if (!hydrated || typeof hydrated !== 'object' || Array.isArray(hydrated)) {
    throw new TypeError('hydratedCorpus must be a plain object');
  }
  if (!Array.isArray(hydrated.personas)) {
    throw new TypeError('hydratedCorpus.personas must be an array');
  }

  // If already compact v2, decode first so encoding is canonical and validated
  const sourceCorpus = (hydrated.schema === SCHEMA_V2 && hydrated.dict)
    ? decodeCompactCorpus(hydrated, { includeInterview: false })
    : hydrated;

  const db = createDictBuilder();
  const compactRows = [];

  for (let i = 0; i < sourceCorpus.personas.length; i++) {
    const p = sourceCorpus.personas[i];
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      throw new TypeError(`personas[${i}] must be a plain object`);
    }
    const id = assertSafeId(p.id, `personas[${i}].id`);
    const name = scrubString(p.name, 40);
    if (!name) throw new TypeError(`personas[${i}].name must be non-empty`);

    const age = assertBoundedAge(p.age, `personas[${i}].age`);
    const birthYear = Number.isFinite(p.birthYear)
      ? cleanZero(p.birthYear)
      : cleanZero(REFERENCE_YEAR - Math.round(age));
    const sexIdx = (p.sex === '여성' || p.sex === '여' || p.sex === 'F' || p.sex === 'female') ? 1 : 0;

    const sidoIdx = db.internStr('sido', p.sido);
    const guIdx = db.internStr('gu', p.gu, { nullable: true });
    const sgTypeIdx = db.internStr('sigunguType', p.sigunguType || 'city_si');
    const emp = p.employed ? 1 : 0;
    const empStatIdx = db.internStr('employmentStatus', p.employmentStatus || (emp ? 'employed' : 'jobseeker'));
    const kscoIdx = db.internStr('ksco', p.ksco, { nullable: true });
    const ksicIdx = db.internKsicPair(p.ksic, p.ksicCode);
    const jobIdx = db.internStr('job', p.job || '직장인');
    const eduIdx = db.internStr('educationLevel', p.educationLevel || '대졸');
    const marIdx = db.internStr('maritalStatus', p.maritalStatus || '미혼');
    const hhIdx = db.internStr('householdType', p.householdType || 'single_youth');
    const fz = assertFiniteNumber(p.fz ?? 1, `personas[${i}].fz`);
    const hTypeIdx = db.internStr('housingType', p.housingType || '아파트');
    const hTenIdx = db.internStr('housingTenure', p.housingTenure || 'wolse');
    const incTierIdx = db.internStr('incomeTier', p.incomeTier || 'mid');
    const incManKrw = assertFiniteNumber(p.incManKrw ?? 300, `personas[${i}].incManKrw`);
    const dsrRatio = assertFiniteNumber(p.dsrRatio ?? 0, `personas[${i}].dsrRatio`);
    const workH = assertFiniteNumber(p.workH ?? 0, `personas[${i}].workH`);
    const commH = assertFiniteNumber(p.commH ?? 0, `personas[${i}].commH`);
    const regIdx = db.internStr('speechRegister', p.speechRegister || '해요체');

    const dig = p.digitalAdoption || {};
    const digitalMask = (dig.genAi2024 ? 1 : 0)
      | (dig.genAi2025 ? 2 : 0)
      | (dig.shortForm2024 ? 4 : 0)
      | (dig.shortForm2025 ? 8 : 0);

    const d = [
      age, birthYear, sexIdx, sidoIdx, guIdx,
      sgTypeIdx, emp, empStatIdx, kscoIdx, ksicIdx, jobIdx,
      eduIdx, marIdx, hhIdx, fz, hTypeIdx, hTenIdx, incTierIdx,
      incManKrw, dsrRatio, workH, commH, regIdx, digitalMask,
    ];

    const h = Array.isArray(p.hobbies)
      ? p.hobbies.map(hb => db.internStr('hobbies', hb, { maxLen: 32 }))
      : [];
    const sk = Array.isArray(p.skills)
      ? p.skills.map(s => db.internStr('skills', s, { maxLen: 32 }))
      : [];
    const cg = db.internStr('careerGoals', p.careerGoal ?? null, { nullable: true, maxLen: 64 });

    const psy = p.psyche || {};
    const b5 = psy.b5 || {};
    const psyFlags = (psy.lonely ? 1 : 0)
      | (psy.stress ? 2 : 0)
      | (psy.iso ? 4 : 0)
      | (psy.trust ? 8 : 0);
    const stressSrcIdx = db.internStr('stressSources', psy.stressSource || 'none');
    const ps = [
      assertFiniteNumber(b5.O ?? 0, `personas[${i}].psyche.b5.O`),
      assertFiniteNumber(b5.C ?? 0, `personas[${i}].psyche.b5.C`),
      assertFiniteNumber(b5.E ?? 0, `personas[${i}].psyche.b5.E`),
      assertFiniteNumber(b5.A ?? 0, `personas[${i}].psyche.b5.A`),
      assertFiniteNumber(b5.N ?? 0, `personas[${i}].psyche.b5.N`),
      assertFiniteNumber(psy.jeong ?? 50, `personas[${i}].psyche.jeong`),
      assertFiniteNumber(psy.nunchi ?? 50, `personas[${i}].psyche.nunchi`),
      assertFiniteNumber(psy.lifeSat ?? 6.4, `personas[${i}].psyche.lifeSat`),
      psyFlags,
      stressSrcIdx,
    ];

    const brObj = p.boundedRationality || {};
    const br = [
      assertFiniteNumber(brObj.lossAversionLambda ?? 2.1, `personas[${i}].br.lossAversionLambda`),
      assertFiniteNumber(brObj.statusQuoBias ?? 0.48, `personas[${i}].br.statusQuoBias`),
      assertFiniteNumber(brObj.decoySensitivity ?? 0.44, `personas[${i}].br.decoySensitivity`),
      assertFiniteNumber(brObj.presentBiasBeta ?? 0.80, `personas[${i}].br.presentBiasBeta`),
      assertFiniteNumber(brObj.longRunDiscountDelta ?? 0.94, `personas[${i}].br.longRunDiscountDelta`),
      assertFiniteNumber(brObj.priceElasticity ?? -1.05, `personas[${i}].br.priceElasticity`),
      assertFiniteNumber(brObj.socialDesirabilityBias ?? 0.34, `personas[${i}].br.socialDesirabilityBias`),
    ];

    const bhSrc = Array.isArray(p.behavioralHistory) ? p.behavioralHistory : [];
    const bh = bhSrc.map((ev, eIdx) => {
      if (!ev || typeof ev !== 'object' || Array.isArray(ev)) {
        throw new TypeError(`personas[${i}].behavioralHistory[${eIdx}] must be an object`);
      }
      const domainStr = scrubString(ev.domain, 24);
      const t = assertFiniteNumber(ev.t, `personas[${i}].bh[${eIdx}].t`);
      const dIdx = db.internStr('eventDomains', domainStr, { maxLen: 24 });
      const aIdx = db.internStr('eventActions', ev.action, { maxLen: 40 });
      const oIdx = db.internNum('eventOutcomes', ev.outcome);
      const mag = assertFiniteNumber(ev.magnitude, `personas[${i}].bh[${eIdx}].magnitude`);
      const defaultCtx = Object.hasOwn(DEFAULT_EVENT_CONTEXT_BY_DOMAIN, domainStr)
        ? DEFAULT_EVENT_CONTEXT_BY_DOMAIN[domainStr]
        : undefined;
      const ctxStr = scrubString(ev.context ?? defaultCtx ?? '', 64);
      if (ctxStr && ctxStr !== defaultCtx) {
        const cIdx = db.internStr('eventContexts', ctxStr, { maxLen: 64 });
        return [t, dIdx, aIdx, oIdx, mag, cIdx];
      }
      return [t, dIdx, aIdx, oIdx, mag];
    });

    const narr = p.narratives || {};
    const pr = [
      scrubString(narr.persona ?? '', 180),
      scrubString(narr.professional ?? '', 140),
      scrubString(narr.dailyCivic ?? '', 140),
    ];

    compactRows.push({ id, n: name, d, h, sk, cg, ps, br, bh, pr });
  }

  const out = {
    schema: SCHEMA_V2,
    version: 2,
    generatedBy: scrubString(sourceCorpus.generatedBy || 'research/seoulsim/society/persona-modules', 120),
    seed: Number.isInteger(sourceCorpus.seed) ? sourceCorpus.seed : 2026,
    count: compactRows.length,
    synthetic: sourceCorpus.synthetic !== false,
    estimated: sourceCorpus.estimated !== false,
    piiFree: sourceCorpus.piiFree !== false,
    license: scrubString(sourceCorpus.license || 'CC-BY-4.0', 40),
  };
  if (sourceCorpus.provenance && typeof sourceCorpus.provenance === 'object') {
    out.provenance = scrubMetadataDeep(sourceCorpus.provenance);
  }
  if (sourceCorpus.stratificationSummary && typeof sourceCorpus.stratificationSummary === 'object') {
    out.stratificationSummary = scrubMetadataDeep(sourceCorpus.stratificationSummary);
  }
  if (typeof sourceCorpus.disclaimer === 'string' && sourceCorpus.disclaimer) {
    out.disclaimer = scrubString(sourceCorpus.disclaimer, 320);
  }
  out.dict = db.build();
  out.personas = compactRows;
  return out;
}

function decodeCompactPersonaInternal(rawRec, rawDict, rawCorpusMeta = {}, rawOpts = {}, trusted = false) {
  const rec = trusted ? rawRec : safeCloneUntrusted(rawRec, { maxDepth: 10, maxNodes: 4000 });
  const opts = trusted
    ? (rawOpts || {})
    : (rawOpts && typeof rawOpts === 'object' ? safeCloneUntrusted(rawOpts, { maxDepth: 4, maxNodes: 64 }) : {});
  const corpusMeta = { synthetic: true, estimated: true, piiFree: true };
  if (trusted) {
    if (rawCorpusMeta && typeof rawCorpusMeta === 'object') {
      corpusMeta.synthetic = rawCorpusMeta.synthetic !== false;
      corpusMeta.estimated = rawCorpusMeta.estimated !== false;
      corpusMeta.piiFree = rawCorpusMeta.piiFree !== false;
    }
  } else if (rawCorpusMeta !== undefined && rawCorpusMeta !== null) {
    try {
      if (typeof rawCorpusMeta !== 'object' || Array.isArray(rawCorpusMeta)) {
        throw new TypeError('corpusMeta must be a plain object');
      }
      const proto = Object.getPrototypeOf(rawCorpusMeta);
      if (proto !== Object.prototype && proto !== null) {
        throw new TypeError('corpusMeta must be a plain object');
      }
      const keys = Object.keys(rawCorpusMeta);
      for (let i = 0; i < keys.length; i++) {
        if (FORBIDDEN_OBJECT_KEYS.has(keys[i])) {
          throw new TypeError(`forbidden key in corpusMeta: ${keys[i]}`);
        }
      }
      if (Object.hasOwn(rawCorpusMeta, 'synthetic')) corpusMeta.synthetic = rawCorpusMeta.synthetic !== false;
      if (Object.hasOwn(rawCorpusMeta, 'estimated')) corpusMeta.estimated = rawCorpusMeta.estimated !== false;
      if (Object.hasOwn(rawCorpusMeta, 'piiFree')) corpusMeta.piiFree = rawCorpusMeta.piiFree !== false;
    } catch (err) {
      throw err instanceof TypeError ? err : new TypeError('hostile corpusMeta rejected');
    }
  }

  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
    throw new TypeError('persona record must be a plain object');
  }
  const id = assertSafeId(rec.id, 'persona.id');

  // Seamless v1 / already-hydrated passthrough (strictly disabled when v2 dict is present)
  if (!rawDict && typeof rec.age === 'number' && !Array.isArray(rec.d)) {
    const age = assertBoundedAge(rec.age, 'persona.age');
    const hydrated = {
      ...rec,
      id,
      age,
      ageBand: typeof rec.ageBand === 'string' && rec.ageBand ? rec.ageBand : ageBandForAge(age),
      synthetic: rec.synthetic ?? (corpusMeta.synthetic !== false),
      estimated: rec.estimated ?? (corpusMeta.estimated !== false),
      piiFree: rec.piiFree ?? (corpusMeta.piiFree !== false),
    };
    if (opts.includeInterview && !hydrated.interview) {
      hydrated.interview = synthesizeInterview(hydrated);
    }
    if (opts.includePrompt) {
      const existingNarr = hydrated.narratives;
      const hasPlainNarr = existingNarr !== null && typeof existingNarr === 'object' && !Array.isArray(existingNarr);
      const hasThreeFacets = hasPlainNarr
        && typeof existingNarr.persona === 'string' && existingNarr.persona.trim().length > 0
        && typeof existingNarr.professional === 'string' && existingNarr.professional.trim().length > 0
        && typeof existingNarr.dailyCivic === 'string' && existingNarr.dailyCivic.trim().length > 0;
      if (hasThreeFacets) {
        if (!existingNarr.systemPrompt) {
          hydrated.narratives = {
            ...existingNarr,
            systemPrompt: buildPersonaPrompt(hydrated, { style: opts.promptStyle || 'compact' }),
          };
        }
      } else {
        const composed = composeKoreanNarratives(hydrated);
        const merged = hasPlainNarr
          ? {
              ...existingNarr,
              persona: (typeof existingNarr.persona === 'string' && existingNarr.persona.trim()) ? existingNarr.persona : composed.persona,
              professional: (typeof existingNarr.professional === 'string' && existingNarr.professional.trim()) ? existingNarr.professional : composed.professional,
              dailyCivic: (typeof existingNarr.dailyCivic === 'string' && existingNarr.dailyCivic.trim()) ? existingNarr.dailyCivic : composed.dailyCivic,
            }
          : composed;
        hydrated.narratives = {
          ...merged,
          systemPrompt: (hasPlainNarr && typeof existingNarr.systemPrompt === 'string' && existingNarr.systemPrompt.trim())
            ? existingNarr.systemPrompt
            : buildPersonaPrompt({ ...hydrated, narratives: merged }, { style: opts.promptStyle || 'compact' }),
        };
      }
    }
    return hydrated;
  }

  // Compact v2 decoding
  const dict = trusted ? rawDict : validateDictShallow(rawDict);
  if (!dict || typeof dict !== 'object' || Array.isArray(dict)) {
    throw new TypeError('compact v2 persona requires a valid dict object');
  }
  if (typeof rec.n !== 'string') {
    throw new TypeError(`${id}: compact rec.n must be a string`);
  }
  const name = scrubString(rec.n, 40);
  if (!name) {
    throw new TypeError(`${id}: compact rec.n must be non-empty`);
  }
  if (!Array.isArray(rec.d) || rec.d.length !== 24) {
    throw new RangeError(`${id}: compact d tuple must have length 24`);
  }
  if (!Array.isArray(rec.ps) || rec.ps.length !== 10) {
    throw new RangeError(`${id}: compact ps tuple must have length 10`);
  }
  if (!Array.isArray(rec.br) || rec.br.length !== 7) {
    throw new RangeError(`${id}: compact br tuple must have length 7`);
  }
  if (!Array.isArray(rec.h) || !Array.isArray(rec.sk) || !Array.isArray(rec.bh)) {
    throw new TypeError(`${id}: compact h, sk, bh must be arrays`);
  }
  if (!Array.isArray(rec.pr) || rec.pr.length !== 3) {
    throw new RangeError(`${id}: compact pr tuple must have length 3`);
  }
  for (let k = 0; k < 3; k++) {
    if (typeof rec.pr[k] !== 'string') {
      throw new TypeError(`${id}: compact pr[${k}] must be a string`);
    }
  }

  const d = rec.d;
  const age = assertBoundedAge(d[0], `${id}.age`);
  const birthYear = assertFiniteNumber(d[1], `${id}.birthYear`);
  const sexIdx = d[2];
  if (sexIdx !== 0 && sexIdx !== 1) {
    throw new RangeError(`${id}: invalid sexIdx ${sexIdx}`);
  }
  const sex = sexIdx === 1 ? '여성' : '남성';
  const sido = lookupDictEntry(dict, 'sido', d[3]);
  const gu = lookupDictEntry(dict, 'gu', d[4], { nullable: true });
  const sigunguType = lookupDictEntry(dict, 'sigunguType', d[5]);
  const empFlag = d[6];
  if (empFlag !== 0 && empFlag !== 1) {
    throw new RangeError(`${id}: invalid employed flag ${empFlag}`);
  }
  const employed = empFlag === 1;
  const employmentStatus = lookupDictEntry(dict, 'employmentStatus', d[7]);
  const ksco = lookupDictEntry(dict, 'ksco', d[8], { nullable: true });
  const ksic = lookupDictEntry(dict, 'ksic', d[9], { nullable: true });
  let ksicCode = null;
  if (d[9] !== -1) {
    const rawCode = lookupDictEntry(dict, 'ksicCode', d[9]);
    ksicCode = rawCode === '' ? null : rawCode;
  }
  const job = lookupDictEntry(dict, 'job', d[10]);
  const educationLevel = lookupDictEntry(dict, 'educationLevel', d[11]);
  const maritalStatus = lookupDictEntry(dict, 'maritalStatus', d[12]);
  const householdType = lookupDictEntry(dict, 'householdType', d[13]);
  const fz = assertFiniteNumber(d[14], `${id}.fz`);
  const housingType = lookupDictEntry(dict, 'housingType', d[15]);
  const housingTenure = lookupDictEntry(dict, 'housingTenure', d[16]);
  const incomeTier = lookupDictEntry(dict, 'incomeTier', d[17]);
  const incManKrw = assertFiniteNumber(d[18], `${id}.incManKrw`);
  const dsrRatio = assertFiniteNumber(d[19], `${id}.dsrRatio`);
  const workH = assertFiniteNumber(d[20], `${id}.workH`);
  const commH = assertFiniteNumber(d[21], `${id}.commH`);
  const speechRegister = lookupDictEntry(dict, 'speechRegister', d[22]);
  const digitalMask = d[23];
  if (!Number.isInteger(digitalMask) || digitalMask < 0 || digitalMask > 15) {
    throw new RangeError(`${id}: invalid digitalMask ${digitalMask}`);
  }

  const digitalAdoption = {
    genAi2024: Boolean(digitalMask & 1),
    genAi2025: Boolean(digitalMask & 2),
    shortForm2024: Boolean(digitalMask & 4),
    shortForm2025: Boolean(digitalMask & 8),
  };

  const hobbies = rec.h.map(idx => lookupDictEntry(dict, 'hobbies', idx));
  const skills = rec.sk.map(idx => lookupDictEntry(dict, 'skills', idx));
  const careerGoal = lookupDictEntry(dict, 'careerGoals', rec.cg, { nullable: true });

  const ps = rec.ps;
  const psyMask = ps[8];
  if (!Number.isInteger(psyMask) || psyMask < 0 || psyMask > 15) {
    throw new RangeError(`${id}: invalid psycheFlagsMask ${psyMask}`);
  }
  const psyche = {
    b5: {
      O: assertFiniteNumber(ps[0], `${id}.psyche.b5.O`),
      C: assertFiniteNumber(ps[1], `${id}.psyche.b5.C`),
      E: assertFiniteNumber(ps[2], `${id}.psyche.b5.E`),
      A: assertFiniteNumber(ps[3], `${id}.psyche.b5.A`),
      N: assertFiniteNumber(ps[4], `${id}.psyche.b5.N`),
    },
    jeong: assertFiniteNumber(ps[5], `${id}.psyche.jeong`),
    nunchi: assertFiniteNumber(ps[6], `${id}.psyche.nunchi`),
    lifeSat: assertFiniteNumber(ps[7], `${id}.psyche.lifeSat`),
    lonely: Boolean(psyMask & 1),
    stress: Boolean(psyMask & 2),
    iso: Boolean(psyMask & 4),
    trust: Boolean(psyMask & 8),
    stressSource: lookupDictEntry(dict, 'stressSources', ps[9]),
  };

  const brArr = rec.br;
  const boundedRationality = {
    lossAversionLambda: assertFiniteNumber(brArr[0], `${id}.br.lossAversionLambda`),
    statusQuoBias: assertFiniteNumber(brArr[1], `${id}.br.statusQuoBias`),
    decoySensitivity: assertFiniteNumber(brArr[2], `${id}.br.decoySensitivity`),
    presentBiasBeta: assertFiniteNumber(brArr[3], `${id}.br.presentBiasBeta`),
    longRunDiscountDelta: assertFiniteNumber(brArr[4], `${id}.br.longRunDiscountDelta`),
    priceElasticity: assertFiniteNumber(brArr[5], `${id}.br.priceElasticity`),
    socialDesirabilityBias: assertFiniteNumber(brArr[6], `${id}.br.socialDesirabilityBias`),
  };

  const behavioralHistory = rec.bh.map((tuple, eIdx) => {
    if (!Array.isArray(tuple) || (tuple.length !== 5 && tuple.length !== 6)) {
      throw new RangeError(`${id}.bh[${eIdx}] must be a 5-tuple or 6-tuple`);
    }
    const t = assertFiniteNumber(tuple[0], `${id}.bh[${eIdx}].t`);
    const domain = lookupDictEntry(dict, 'eventDomains', tuple[1]);
    const action = lookupDictEntry(dict, 'eventActions', tuple[2]);
    const outcome = lookupDictEntry(dict, 'eventOutcomes', tuple[3], { expectType: 'number' });
    const magnitude = assertFiniteNumber(tuple[4], `${id}.bh[${eIdx}].magnitude`);
    const context = tuple.length === 6
      ? lookupDictEntry(dict, 'eventContexts', tuple[5])
      : (Object.hasOwn(DEFAULT_EVENT_CONTEXT_BY_DOMAIN, domain)
        ? DEFAULT_EVENT_CONTEXT_BY_DOMAIN[domain]
        : 'general_event');
    return { t, domain, action, outcome, magnitude, context };
  });

  const narratives = {
    persona: scrubString(rec.pr[0], 180),
    professional: scrubString(rec.pr[1], 140),
    dailyCivic: scrubString(rec.pr[2], 140),
  };

  const persona = {
    id,
    name,
    age,
    birthYear,
    ageBand: ageBandForAge(age),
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
    psyche,
    boundedRationality,
    behavioralHistory,
    narratives,
    synthetic: corpusMeta.synthetic !== false,
    estimated: corpusMeta.estimated !== false,
    piiFree: corpusMeta.piiFree !== false,
  };

  if (opts.includeInterview) {
    persona.interview = synthesizeInterview(persona);
  }
  if (opts.includePrompt) {
    persona.narratives.systemPrompt = buildPersonaPrompt(persona, { style: opts.promptStyle || 'compact' });
  }
  return persona;
}

export function decodeCompactPersona(rawRec, rawDict, rawCorpusMeta = {}, rawOpts = {}) {
  return decodeCompactPersonaInternal(rawRec, rawDict, rawCorpusMeta, rawOpts, false);
}

export function decodeCompactCorpus(rawCorpus, rawOpts = {}) {
  const corpus = safeCloneUntrusted(rawCorpus);
  const opts = rawOpts && typeof rawOpts === 'object' ? safeCloneUntrusted(rawOpts, { maxDepth: 4, maxNodes: 64 }) : {};

  if (!corpus || typeof corpus !== 'object' || Array.isArray(corpus)) {
    throw new TypeError('corpus must be a plain object');
  }
  if (corpus.schema !== SCHEMA_V1 && corpus.schema !== SCHEMA_V2) {
    throw new RangeError(`unsupported persona corpus schema: ${String(corpus.schema)}`);
  }
  if (!Array.isArray(corpus.personas)) {
    throw new TypeError('corpus.personas must be an array');
  }

  const isV2 = corpus.schema === SCHEMA_V2;
  if (isV2 && (!corpus.dict || typeof corpus.dict !== 'object' || Array.isArray(corpus.dict))) {
    throw new TypeError('compact v2 corpus requires top-level dict object');
  }

  const corpusMeta = {
    synthetic: corpus.synthetic !== false,
    estimated: corpus.estimated !== false,
    piiFree: corpus.piiFree !== false,
  };

  const decodedPersonas = corpus.personas.map(rawRec => (
    decodeCompactPersonaInternal(rawRec, isV2 ? corpus.dict : null, corpusMeta, opts, true)
  ));

  const out = {};
  for (const k of Object.keys(corpus)) {
    if (k === 'dict' || k === 'personas') continue;
    out[k] = corpus[k];
  }
  out.schema = corpus.schema;
  out.version = isV2 ? 2 : 1;
  out.formatVersion = isV2 ? 2 : 1;
  out.count = decodedPersonas.length;
  out.synthetic = corpusMeta.synthetic;
  out.estimated = corpusMeta.estimated;
  out.piiFree = corpusMeta.piiFree;
  out.personas = decodedPersonas;
  return out;
}

export function serializeCompactCorpus(compactOrHydrated, rawOpts = {}) {
  let maxBytes = COMPACT_MAX_BYTES;
  if (rawOpts !== undefined && rawOpts !== null) {
    const opts = safeCloneUntrusted(rawOpts, { maxDepth: 3, maxNodes: 32 });
    if (!opts || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('serializeCompactCorpus opts must be a plain object');
    }
    if (opts.maxBytes !== undefined) {
      if (opts.maxBytes === null) {
        maxBytes = null;
      } else if (typeof opts.maxBytes === 'number' && Number.isFinite(opts.maxBytes) && opts.maxBytes > 0) {
        maxBytes = Math.floor(opts.maxBytes);
      } else {
        throw new TypeError('opts.maxBytes must be a positive finite number or null');
      }
    }
  }

  const cloned = safeCloneUntrusted(compactOrHydrated);
  if (!cloned || typeof cloned !== 'object' || Array.isArray(cloned)) {
    throw new TypeError('corpus must be a plain object');
  }

  const isPreEncodedV2 = cloned.schema === SCHEMA_V2 && Object.hasOwn(cloned, 'dict');
  if (isPreEncodedV2) {
    if (!cloned.dict || typeof cloned.dict !== 'object' || Array.isArray(cloned.dict)) {
      throw new TypeError('compact v2 corpus requires a plain dict object');
    }
    if (!Array.isArray(cloned.personas)) {
      throw new TypeError('compact v2 corpus requires a personas array');
    }
    for (let i = 0; i < cloned.personas.length; i++) {
      const r = cloned.personas[i];
      if (!r || typeof r !== 'object' || Array.isArray(r)) {
        throw new TypeError(`compact persona[${i}] must be a plain object`);
      }
      if (Object.hasOwn(r, 'synthetic') || Object.hasOwn(r, 'estimated') || Object.hasOwn(r, 'piiFree') || Object.hasOwn(r, 'interview')) {
        throw new TypeError(`compact persona[${i}] must not repeat hoisted flags or interview`);
      }
    }
    if (hasBannedPunctDeep(cloned)) {
      throw new TypeError('compact v2 corpus contains banned punctuation');
    }
  }

  // Always canonicalize and validate via encodeCompactCorpus (never trust pre-tagged v2 unvalidated)
  const compact = encodeCompactCorpus(cloned);

  // Verify no per-persona repeated hoisted flags or embedded interview on compact rows
  for (let i = 0; i < compact.personas.length; i++) {
    const r = compact.personas[i];
    if (!r || typeof r !== 'object' || Array.isArray(r)) {
      throw new TypeError(`compact persona[${i}] must be a plain object`);
    }
    if (Object.hasOwn(r, 'synthetic') || Object.hasOwn(r, 'estimated') || Object.hasOwn(r, 'piiFree') || Object.hasOwn(r, 'interview')) {
      throw new TypeError(`compact persona[${i}] must not repeat hoisted flags or interview`);
    }
  }
  const text = `${JSON.stringify(compact)}\n`;
  if (BANNED_PUNCT_TEST_RE.test(text)) {
    throw new TypeError('serialized compact corpus contains banned punctuation');
  }
  if (hasForbiddenKeysInJsonText(text)) {
    throw new TypeError('serialized compact corpus contains forbidden key');
  }
  if (maxBytes !== null) {
    const byteLen = Buffer.byteLength(text, 'utf8');
    if (byteLen > maxBytes) {
      throw new RangeError(`serialized compact corpus (${byteLen} B) exceeds maxBytes (${maxBytes} B)`);
    }
  }
  return text;
}

export function computeCorpusSha256(text) {
  return crypto.createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex');
}

// Lazy, read-only, deep-frozen loader for KO-OP deep Korean synthetic persona corpus
// (research/seoulsim/data/kr-deep-personas.json, compact v2 or legacy v1) and verified
// measured: true panel benchmark cells (research/seoulsim/data/kr-panel-benchmark-cells.json).
// Never reads disk on module import; zero memory bloat for unpromoted citizen IDs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCHEMA_V1,
  SCHEMA_V2,
  FORBIDDEN_OBJECT_KEYS,
  cleanZero,
  decodeCompactCorpus,
} from './persona-modules/codec-compact.mjs';
import {
  synthesizeInterview,
  buildPersonaPrompt,
} from './persona-modules/narrative-ko.mjs';
import { PERSONA_MODULE_NAMES } from './persona-modules/index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(HERE, '../data');

export const DEFAULT_PERSONA_CORPUS_PATH = path.join(DATA_DIR, 'kr-deep-personas.json');
export const DEFAULT_BENCHMARK_CELLS_PATH = path.join(DATA_DIR, 'kr-panel-benchmark-cells.json');

export const KOSIS_AGE_BAND_WEIGHTS_6 = Object.freeze({
  '18-29': 0.1549,
  '30-39': 0.1493,
  '40-49': 0.1740,
  '50-59': 0.1962,
  '60-69': 0.1762,
  '70+': 0.1494,
});

const SIDO_NORMALIZE = Object.freeze({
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

const TENURE_NORMALIZE = Object.freeze(Object.assign(Object.create(null), {
  owner: 'owner',
  jeonse: 'jeonse',
  wolse: 'wolse',
  family: 'family',
  '자가': 'owner',
  '전세': 'jeonse',
  '월세': 'wolse',
  '가족동거': 'family',
  '가족 거주': 'family',
  '가족거주': 'family',
  '가족': 'family',
}));

const corpusCache = new Map();
const benchmarkCache = new Map();
const lazyInterviewCache = new WeakMap();
const lazyPromptCache = new WeakMap();

function deepFreeze(obj, seen = new Set()) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return obj;
  seen.add(obj);
  Object.freeze(obj);
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      if (Object.hasOwn(obj, i)) deepFreeze(obj[i], seen);
    }
  } else {
    for (const k of Object.keys(obj)) deepFreeze(obj[k], seen);
  }
  return obj;
}

function createReadOnlyMapView(internalMap) {
  const deny = () => {
    throw new TypeError('Cannot mutate read-only Map view');
  };
  const view = {
    get size() {
      return internalMap.size;
    },
    get(k) {
      return internalMap.get(k);
    },
    has(k) {
      return internalMap.has(k);
    },
    keys() {
      return internalMap.keys();
    },
    values() {
      return internalMap.values();
    },
    entries() {
      return internalMap.entries();
    },
    forEach(cb, thisArg) {
      internalMap.forEach((v, k) => cb.call(thisArg, v, k, view));
    },
    [Symbol.iterator]() {
      return internalMap[Symbol.iterator]();
    },
  };
  Object.defineProperties(view, {
    set: { value: deny, writable: false, enumerable: false, configurable: false },
    delete: { value: deny, writable: false, enumerable: false, configurable: false },
    clear: { value: deny, writable: false, enumerable: false, configurable: false },
  });
  return Object.freeze(view);
}

const EMPTY_READONLY_MAP = createReadOnlyMapView(new Map());

function normalizePathKey(filePath, fallback) {
  if (filePath === null) return null;
  if (typeof filePath === 'string' && filePath.trim()) return path.resolve(filePath.trim());
  return fallback;
}

export function isPersonaCorpusLoaded(filePath = DEFAULT_PERSONA_CORPUS_PATH) {
  const key = normalizePathKey(filePath, DEFAULT_PERSONA_CORPUS_PATH);
  if (!key) return false;
  return corpusCache.has(key) && Boolean(corpusCache.get(key)?.loaded);
}

function createUnloadedEntry() {
  return Object.freeze({
    loaded: false,
    schema: null,
    schemaVersion: 0,
    diskBytes: 0,
    hasProseNarratives: false,
    count: 0,
    synthetic: true,
    estimated: true,
    piiFree: true,
    license: null,
    stratificationSummary: Object.freeze({}),
    personas: Object.freeze([]),
    byId: EMPTY_READONLY_MAP,
  });
}

function attachLazyGetters(p) {
  if (!Object.hasOwn(p, 'interview')) {
    Object.defineProperty(p, 'interview', {
      get() {
        if (lazyInterviewCache.has(p)) return lazyInterviewCache.get(p);
        const built = deepFreeze(synthesizeInterview(p));
        lazyInterviewCache.set(p, built);
        return built;
      },
      enumerable: false,
      configurable: false,
    });
  }
  if (p.narratives && typeof p.narratives === 'object' && !Array.isArray(p.narratives)) {
    if (!Object.hasOwn(p.narratives, 'systemPrompt')) {
      Object.defineProperty(p.narratives, 'systemPrompt', {
        get() {
          if (lazyPromptCache.has(p)) return lazyPromptCache.get(p);
          const prompt = buildPersonaPrompt(p, { style: 'compact' });
          lazyPromptCache.set(p, prompt);
          return prompt;
        },
        enumerable: false,
        configurable: false,
      });
    }
  }
}

export function loadPersonaCorpus(filePath = DEFAULT_PERSONA_CORPUS_PATH) {
  const key = normalizePathKey(filePath, DEFAULT_PERSONA_CORPUS_PATH);
  if (!key) return createUnloadedEntry();
  if (corpusCache.has(key)) return corpusCache.get(key);

  let entry;
  try {
    if (!fs.existsSync(key)) {
      entry = createUnloadedEntry();
    } else {
      const rawText = fs.readFileSync(key, 'utf8');
      const diskBytes = Buffer.byteLength(rawText, 'utf8');
      const parsed = JSON.parse(rawText);
      const isKnownSchema = parsed?.schema === SCHEMA_V2 || parsed?.schema === SCHEMA_V1;
      const decoded = isKnownSchema ? decodeCompactCorpus(parsed, { includeInterview: false }) : parsed;
      const rawList = Array.isArray(decoded?.personas) ? decoded.personas : [];
      const internalById = new Map();
      const frozenPersonas = [];
      let proseCount = 0;

      for (let i = 0; i < rawList.length; i++) {
        if (!Object.hasOwn(rawList, i)) continue;
        const p = rawList[i];
        if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id) continue;
        attachLazyGetters(p);
        deepFreeze(p);
        if (
          typeof p.narratives?.persona === 'string' && p.narratives.persona.length > 0
          && typeof p.narratives?.professional === 'string' && p.narratives.professional.length > 0
          && typeof p.narratives?.dailyCivic === 'string' && p.narratives.dailyCivic.length > 0
        ) {
          proseCount += 1;
        }
        frozenPersonas.push(p);
        internalById.set(p.id, p);
      }
      Object.freeze(frozenPersonas);
      const strat = decoded?.stratificationSummary && typeof decoded.stratificationSummary === 'object'
        ? deepFreeze(decoded.stratificationSummary)
        : Object.freeze({});
      const schemaStr = typeof parsed?.schema === 'string' ? parsed.schema : null;
      const schemaVersion = schemaStr === SCHEMA_V2
        ? 2
        : (schemaStr === SCHEMA_V1 ? 1 : (Number.isInteger(parsed?.version) ? parsed.version : 0));
      entry = Object.freeze({
        loaded: frozenPersonas.length > 0,
        schema: schemaStr,
        schemaVersion,
        diskBytes,
        hasProseNarratives: frozenPersonas.length > 0 && proseCount === frozenPersonas.length,
        count: frozenPersonas.length,
        synthetic: Boolean(parsed?.synthetic ?? true),
        estimated: Boolean(parsed?.estimated ?? true),
        piiFree: Boolean(parsed?.piiFree ?? true),
        license: typeof parsed?.license === 'string' ? parsed.license : 'CC-BY-4.0',
        provenance: decoded?.provenance ? deepFreeze(decoded.provenance) : Object.freeze({}),
        stratificationSummary: strat,
        personas: frozenPersonas,
        byId: createReadOnlyMapView(internalById),
      });
    }
  } catch {
    entry = createUnloadedEntry();
  }
  corpusCache.set(key, entry);
  return entry;
}

export function lookupDeepPersona(id, filePath = DEFAULT_PERSONA_CORPUS_PATH) {
  if (typeof id !== 'string' || !id) return null;
  if (filePath === null) return null;
  const corpus = loadPersonaCorpus(filePath);
  return corpus.byId.get(id) || null;
}

export function cloneDeepPersonaForMind(persona) {
  if (!persona || typeof persona !== 'object') return null;
  const region = persona.gu ? `서울 ${persona.gu}` : (persona.sido || '서울');
  const profile = {
    name: persona.name,
    age: persona.age,
    birthYear: Number.isFinite(persona.birthYear) ? persona.birthYear : (Number.isFinite(persona.age) ? 2026 - persona.age : null),
    ageBand: persona.ageBand,
    sex: persona.sex === '여성' ? '여' : '남',
    sido: persona.sido,
    gu: persona.gu ?? null,
    region,
    sigunguType: persona.sigunguType || null,
    maritalStatus: persona.maritalStatus ?? null,
    educationLevel: persona.educationLevel ?? null,
    job: persona.job,
    ksco: persona.ksco ?? null,
    ksic: persona.ksic ?? null,
    ksicCode: persona.ksicCode ?? null,
    incomeTier: persona.incomeTier,
    inc: persona.incManKrw,
    householdType: persona.householdType,
    fz: persona.fz,
    housingType: persona.housingType ?? null,
    housingTenure: persona.housingTenure,
    dsrRatio: persona.dsrRatio,
    workH: persona.workH,
    commH: persona.commH,
    emp: Boolean(persona.employed),
    speechRegister: persona.speechRegister,
    hobbies: Array.isArray(persona.hobbies) ? persona.hobbies.slice() : [],
    skills: Array.isArray(persona.skills) ? persona.skills.slice() : [],
    careerGoal: persona.careerGoal ?? null,
    deepPersonaId: persona.id,
    estimated: true,
  };

  const iv = persona.interview;
  const transcript = Array.isArray(iv?.questions)
    ? iv.questions.map(q => ({ q: q.q, text: q.text, a: q.a }))
    : [];
  const reflections = iv?.reflections
    ? {
        psychologist: iv.reflections.psychologist,
        economist: iv.reflections.economist,
        sociologist: iv.reflections.sociologist,
      }
    : null;
  const behavioralHistory = Array.isArray(persona.behavioralHistory)
    ? persona.behavioralHistory.map(ev => ({
        t: ev.t,
        domain: ev.domain,
        action: ev.action,
        outcome: ev.outcome,
        magnitude: ev.magnitude,
        context: ev.context,
      }))
    : [];
  const boundedRationality = persona.boundedRationality ? { ...persona.boundedRationality } : null;
  const psyche = persona.psyche
    ? {
        ...persona.psyche,
        b5: persona.psyche.b5 ? { ...persona.psyche.b5 } : null,
      }
    : null;
  const digitalAdoption = persona.digitalAdoption ? { ...persona.digitalAdoption } : null;
  const narratives = persona.narratives && typeof persona.narratives === 'object'
    ? {
        persona: persona.narratives.persona ?? '',
        professional: persona.narratives.professional ?? '',
        dailyCivic: persona.narratives.dailyCivic ?? '',
        systemPrompt: typeof persona.narratives.systemPrompt === 'string' && persona.narratives.systemPrompt
          ? persona.narratives.systemPrompt
          : buildPersonaPrompt(persona, { style: 'compact' }),
      }
    : null;

  return {
    id: persona.id,
    profile,
    transcript,
    reflections,
    behavioralHistory,
    boundedRationality,
    psyche,
    digitalAdoption,
    narratives,
  };
}

const ARRAY_INDEX_KEY_RE = /^(?:0|[1-9]\d{0,9})$/;

function toFilterList(raw) {
  if (raw === undefined || raw === null) return null;
  let isArr;
  try {
    isArr = Array.isArray(raw);
  } catch {
    throw new TypeError('invalid persona filter');
  }
  if (!isArr) {
    if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
    return null;
  }
  let keys;
  try {
    keys = Object.keys(raw);
  } catch {
    throw new TypeError('invalid persona filter');
  }
  const out = [];
  const maxInspect = Math.min(keys.length, 256);
  for (let i = 0; i < maxInspect && out.length < 32; i++) {
    const k = keys[i];
    if (!ARRAY_INDEX_KEY_RE.test(k)) continue;
    let v;
    try {
      if (!Object.hasOwn(raw, k)) continue;
      v = raw[k];
    } catch {
      throw new TypeError('invalid persona filter');
    }
    if (typeof v === 'string' && v.trim()) out.push(v.trim());
  }
  return out.length > 0 ? out : null;
}

function readOwnFilterProp(f, key) {
  try {
    if (!Object.hasOwn(f, key)) return undefined;
    return f[key];
  } catch {
    throw new TypeError('invalid persona filter');
  }
}

function normalizeSidoFilter(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const low = s.toLowerCase();
  if (Object.hasOwn(SIDO_NORMALIZE, s)) return SIDO_NORMALIZE[s];
  if (Object.hasOwn(SIDO_NORMALIZE, low)) return SIDO_NORMALIZE[low];
  return s;
}

function normalizeGuFilter(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  return s.endsWith('구') ? s : `${s}구`;
}

function normalizeSexFilter(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'm' || s === 'male' || s === '남' || s === '남성') return '남성';
  if (s === 'f' || s === 'female' || s === '여' || s === '여성') return '여성';
  return s;
}

function normalizeTenureFilter(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const low = s.toLowerCase();
  if (Object.hasOwn(TENURE_NORMALIZE, s)) return TENURE_NORMALIZE[s];
  if (Object.hasOwn(TENURE_NORMALIZE, low)) return TENURE_NORMALIZE[low];
  return s;
}

export function filterDeepPersonas(filter = {}, filePath = DEFAULT_PERSONA_CORPUS_PATH) {
  const corpus = loadPersonaCorpus(filePath);
  const f = filter && typeof filter === 'object' ? filter : {};

  let sidos;
  let gus;
  let ageBands = null;
  let sexes;
  let incomeTiers;
  let housingTenures;
  let housingTypes;
  let maritalStatuses;
  let educationLevels;
  let householdTypes;
  let ksics;
  let kscos;
  let registers;
  let roles;
  let employedFilter;
  try {
    sidos = toFilterList(readOwnFilterProp(f, 'sido'))?.map(normalizeSidoFilter);
    gus = toFilterList(readOwnFilterProp(f, 'gu'))?.map(normalizeGuFilter);
    const rawAgeBands = toFilterList(readOwnFilterProp(f, 'ageBand'));
    if (rawAgeBands) {
      ageBands = [];
      for (const ab of rawAgeBands) {
        if (ab === '60+') {
          ageBands.push('60-69', '70+');
        } else {
          ageBands.push(ab);
        }
      }
    }
    sexes = toFilterList(readOwnFilterProp(f, 'sex'))?.map(normalizeSexFilter);
    incomeTiers = toFilterList(readOwnFilterProp(f, 'incomeTier'));
    housingTenures = toFilterList(readOwnFilterProp(f, 'housingTenure'))?.map(normalizeTenureFilter);
    housingTypes = toFilterList(readOwnFilterProp(f, 'housingType'));
    maritalStatuses = toFilterList(readOwnFilterProp(f, 'maritalStatus'));
    educationLevels = toFilterList(readOwnFilterProp(f, 'educationLevel'));
    householdTypes = toFilterList(readOwnFilterProp(f, 'householdType'));
    const rawKsics = toFilterList(readOwnFilterProp(f, 'ksic')) || toFilterList(readOwnFilterProp(f, 'ksicCode'));
    ksics = rawKsics?.map(x => String(x).toUpperCase());
    kscos = toFilterList(readOwnFilterProp(f, 'ksco'));
    registers = toFilterList(readOwnFilterProp(f, 'speechRegister'));
    roles = toFilterList(readOwnFilterProp(f, 'role'))?.map(x => String(x).toLowerCase());
    const rawEmployed = readOwnFilterProp(f, 'employed');
    employedFilter = typeof rawEmployed === 'boolean' ? rawEmployed : null;
  } catch (err) {
    if (err instanceof TypeError && err.message === 'invalid persona filter') throw err;
    throw new TypeError('invalid persona filter');
  }

  const matched = [];
  for (let i = 0; i < corpus.personas.length; i++) {
    const p = corpus.personas[i];
    if (sidos && !sidos.includes(p.sido)) continue;
    if (gus && (!p.gu || !gus.includes(p.gu))) continue;
    if (ageBands && !ageBands.includes(p.ageBand)) continue;
    if (sexes && !sexes.includes(p.sex)) continue;
    if (incomeTiers && !incomeTiers.includes(p.incomeTier)) continue;
    if (housingTenures && !housingTenures.includes(p.housingTenure)) continue;
    if (housingTypes && (!p.housingType || !housingTypes.includes(p.housingType))) continue;
    if (maritalStatuses && (!p.maritalStatus || !maritalStatuses.includes(p.maritalStatus))) continue;
    if (educationLevels && (!p.educationLevel || !educationLevels.includes(p.educationLevel))) continue;
    if (householdTypes && !householdTypes.includes(p.householdType)) continue;
    if (ksics) {
      const pCode = (p.ksicCode || '').toUpperCase();
      const pLabel = (p.ksic || '').toUpperCase();
      if (!ksics.includes(pCode) && !ksics.includes(pLabel)) continue;
    }
    if (kscos && (!p.ksco || !kscos.includes(p.ksco))) continue;
    if (registers && !registers.includes(p.speechRegister)) continue;
    if (employedFilter !== null && Boolean(p.employed) !== employedFilter) continue;
    if (roles) {
      const hay = `${p.job || ''} ${p.employmentStatus || ''} ${p.ksco || ''}`.toLowerCase();
      if (!roles.some(r => hay.includes(r))) continue;
    }
    matched.push(p);
  }
  return matched;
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

export function getPersonaCorpusStats(filePath = DEFAULT_PERSONA_CORPUS_PATH) {
  const corpus = loadPersonaCorpus(filePath);
  const sidoCountsMap = Object.create(null);
  const seoulGuCountsMap = Object.create(null);
  const ageBandCountsMap = Object.create(null);
  const incomeTierCountsMap = Object.create(null);
  const housingTenureCountsMap = Object.create(null);
  const housingTypeCountsMap = Object.create(null);
  const maritalStatusCountsMap = Object.create(null);
  const educationLevelCountsMap = Object.create(null);
  const householdTypeCountsMap = Object.create(null);
  const sexCountsMap = Object.create(null);
  const speechRegisterCountsMap = Object.create(null);

  for (let i = 0; i < corpus.personas.length; i++) {
    const p = corpus.personas[i];
    incSafeCount(sidoCountsMap, p.sido);
    incSafeCount(seoulGuCountsMap, p.gu);
    incSafeCount(ageBandCountsMap, p.ageBand);
    incSafeCount(incomeTierCountsMap, p.incomeTier);
    incSafeCount(housingTenureCountsMap, p.housingTenure);
    incSafeCount(housingTypeCountsMap, p.housingType);
    incSafeCount(maritalStatusCountsMap, p.maritalStatus);
    incSafeCount(educationLevelCountsMap, p.educationLevel);
    incSafeCount(householdTypeCountsMap, p.householdType);
    incSafeCount(sexCountsMap, p.sex);
    incSafeCount(speechRegisterCountsMap, p.speechRegister);
  }

  const sidoCounts = toPlainCountObj(sidoCountsMap);
  const seoulGuCounts = toPlainCountObj(seoulGuCountsMap);
  const ageBandCounts = toPlainCountObj(ageBandCountsMap);
  const incomeTierCounts = toPlainCountObj(incomeTierCountsMap);
  const housingTenureCounts = toPlainCountObj(housingTenureCountsMap);
  const housingTypeCounts = toPlainCountObj(housingTypeCountsMap);
  const maritalStatusCounts = toPlainCountObj(maritalStatusCountsMap);
  const educationLevelCounts = toPlainCountObj(educationLevelCountsMap);
  const householdTypeCounts = toPlainCountObj(householdTypeCountsMap);
  const sexCounts = toPlainCountObj(sexCountsMap);
  const speechRegisterCounts = toPlainCountObj(speechRegisterCountsMap);

  const diskBytes = Number.isFinite(corpus.diskBytes) ? corpus.diskBytes : 0;
  const bytesPerPersona = corpus.count > 0
    ? cleanZero(Math.round((diskBytes / corpus.count) * 10) / 10)
    : 0;

  return {
    ok: corpus.loaded,
    loaded: corpus.loaded,
    schema: corpus.schema,
    schemaVersion: corpus.schemaVersion ?? 0,
    diskBytes,
    bytesPerPersona,
    hasProseNarratives: Boolean(corpus.hasProseNarratives),
    modules: corpus.loaded ? PERSONA_MODULE_NAMES.slice() : [],
    count: corpus.count,
    sidoCount: Object.keys(sidoCounts).length,
    seoulGuCount: Object.keys(seoulGuCounts).length,
    sidoCounts,
    seoulGuCounts,
    ageBandCounts,
    incomeTierCounts,
    housingTenureCounts,
    housingTypeCounts,
    maritalStatusCounts,
    educationLevelCounts,
    householdTypeCounts,
    sexCounts,
    speechRegisterCounts,
    kosisAgeBandTvd: corpus.stratificationSummary?.kosisAgeBandTvd ?? null,
    kosisSidoTvd: corpus.stratificationSummary?.kosisSidoTvd ?? null,
    synthetic: corpus.synthetic,
    estimated: corpus.estimated,
    piiFree: corpus.piiFree,
    license: corpus.license,
  };
}

export function loadPanelBenchmarkCells(filePath = DEFAULT_BENCHMARK_CELLS_PATH) {
  const key = normalizePathKey(filePath, DEFAULT_BENCHMARK_CELLS_PATH);
  if (!key) return Object.freeze({ loaded: false, schema: null, measured: true, cells: Object.freeze({}), aliasMap: EMPTY_READONLY_MAP, temporalDriftPairs: Object.freeze([]), evaluationThresholds: Object.freeze({ measured: false }) });
  if (benchmarkCache.has(key)) return benchmarkCache.get(key);

  let entry;
  try {
    if (!fs.existsSync(key)) {
      entry = Object.freeze({
        loaded: false,
        schema: null,
        measured: true,
        cells: Object.freeze({}),
        aliasMap: EMPTY_READONLY_MAP,
        temporalDriftPairs: Object.freeze([]),
        evaluationThresholds: Object.freeze({ measured: false }),
      });
    } else {
      const parsed = JSON.parse(fs.readFileSync(key, 'utf8'));
      const cells = parsed?.cells && typeof parsed.cells === 'object' ? deepFreeze(parsed.cells) : Object.freeze({});
      const internalAliasMap = new Map();
      for (const [cid, cell] of Object.entries(cells)) {
        internalAliasMap.set(cid, cid);
        if (Array.isArray(cell?.aliases)) {
          for (const al of cell.aliases) {
            if (typeof al === 'string' && al.trim()) internalAliasMap.set(al.trim(), cid);
          }
        }
      }
      entry = Object.freeze({
        loaded: Object.keys(cells).length > 0,
        schema: typeof parsed?.schema === 'string' ? parsed.schema : null,
        measured: Boolean(parsed?.measured ?? true),
        updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null,
        cells,
        aliasMap: createReadOnlyMapView(internalAliasMap),
        temporalDriftPairs: Array.isArray(parsed?.temporalDriftPairs) ? deepFreeze(parsed.temporalDriftPairs) : Object.freeze([]),
        evaluationThresholds: parsed?.evaluationThresholds && typeof parsed.evaluationThresholds === 'object'
          ? deepFreeze(parsed.evaluationThresholds)
          : Object.freeze({ measured: false }),
      });
    }
  } catch {
    entry = Object.freeze({
      loaded: false,
      schema: null,
      measured: true,
      cells: Object.freeze({}),
      aliasMap: EMPTY_READONLY_MAP,
      temporalDriftPairs: Object.freeze([]),
      evaluationThresholds: Object.freeze({ measured: false }),
    });
  }
  benchmarkCache.set(key, entry);
  return entry;
}

export function resolveBenchmarkCell(cellId, filePath = DEFAULT_BENCHMARK_CELLS_PATH) {
  if (typeof cellId !== 'string' || !cellId.trim()) return null;
  const loaded = loadPanelBenchmarkCells(filePath);
  const canonicalId = loaded.aliasMap.get(cellId.trim());
  if (!canonicalId) return null;
  return loaded.cells[canonicalId] || null;
}

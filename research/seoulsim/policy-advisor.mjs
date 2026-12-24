// Multi-Objective Counterfactual Policy Optimizer and Pareto Frontier Advisor ("AI Governor").
// Built strictly on runCounterfactualExperiment from ./experiment-runner.mjs:
//   - Never mutates liveEngine (liveMutated: false)
//   - Matched Common Random Numbers (CRN) across control and every treatment twin (matchedRng: true)
//   - Strict schema validation, recursion/finite-number/dangerous-key guards, and hard runtime caps
//   - 7-objective non-dominated Pareto frontier with explicit trade-offs and bilingual summaries
//
// Pure Node 22 ESM, zero external dependencies.
// All outputs are model estimates (estimated: true), not forecasts or official recommendations.

import * as govModel from '../../public/gov/gov-model.js';
import * as govNation from '../../public/gov/gov-nation.js';
import { runCounterfactualExperiment } from './experiment-runner.mjs';

export const POLICY_ADVISOR_SCHEMA = 'koop-policy-advisor-v1';
export const DEFAULT_ADVISE_WEEKS = 12;
export const MAX_ADVISE_WEEKS = 26;
export const DEFAULT_MAX_CANDIDATES = 6;
export const MAX_ADVISE_CANDIDATES = 8;
export const MAX_ADVISE_SHOCKS = 4;

export const SUPPORTED_OBJECTIVES = Object.freeze([
  'balanced',
  'fertility',
  'inflation',
  'isolation',
  'extinction_risk',
  'social_resilience',
  'climate_energy',
]);

export const POLICY_ADVISOR_DISCLAIMER =
  'Pareto counterfactual policy comparison computed by forking deterministic simulation twins with matched CRN seeds. Outputs are model estimates for exploring policy trade-offs, not forecasts or official recommendations.';

const SUPPORTED_OBJECTIVE_SET = new Set(SUPPORTED_OBJECTIVES);
const SUPPORTED_SHOCK_KINDS = new Set([
  'weather',
  'festival',
  'heatwave',
  'transit_strike',
  'inflation_shock',
  'fiscal_stimulus',
  'influenza_surge',
  'fine_dust',
  'cold_wave',
  'port_disruption',
]);

const SEOUL_POLICY_KEYS = new Set(['wfh', 'fare', 'transitFare', 'tax', 'localTax', 'housing', 'equity', 'share']);
const NATION_POLICY_KEYS = new Set(['tax', 'local', 'balance', 'share']);
const ECON_POLICY_KEYS = new Set([
  'baseRate',
  'interestRate',
  'minWage',
  'vat',
  'incomeTaxScale',
  'basicPension',
  'rentCapPct',
  'commRentCapPct',
  'smallBizSubsidy',
  'autoRate',
  'wfh',
]);

const SEOUL_SHARE_KEYS = new Set(govModel.SECTORS.map(([id]) => id));
const NATION_SHARE_KEYS = new Set(govNation.NSECTORS.map(([id]) => id));

const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');

const PARETO_OBJECTIVE_KEYS = Object.freeze([
  'cpiStability',
  'employmentHealth',
  'fiscalDiscipline',
  'fertilityLift',
  'extinctionDefense',
  'socialResilience',
  'governanceSat',
  'climateEnergy',
]);

const OBJECTIVE_WEIGHTS = Object.freeze({
  balanced: Object.freeze({
    cpiStability: 0.12,
    employmentHealth: 0.12,
    fiscalDiscipline: 0.11,
    fertilityLift: 0.13,
    extinctionDefense: 0.13,
    socialResilience: 0.14,
    governanceSat: 0.12,
    climateEnergy: 0.13,
  }),
  fertility: Object.freeze({
    cpiStability: 0.07,
    employmentHealth: 0.09,
    fiscalDiscipline: 0.07,
    fertilityLift: 0.38,
    extinctionDefense: 0.13,
    socialResilience: 0.11,
    governanceSat: 0.08,
    climateEnergy: 0.07,
  }),
  inflation: Object.freeze({
    cpiStability: 0.40,
    employmentHealth: 0.13,
    fiscalDiscipline: 0.19,
    fertilityLift: 0.05,
    extinctionDefense: 0.05,
    socialResilience: 0.06,
    governanceSat: 0.07,
    climateEnergy: 0.05,
  }),
  isolation: Object.freeze({
    cpiStability: 0.06,
    employmentHealth: 0.08,
    fiscalDiscipline: 0.07,
    fertilityLift: 0.07,
    extinctionDefense: 0.09,
    socialResilience: 0.44,
    governanceSat: 0.13,
    climateEnergy: 0.06,
  }),
  extinction_risk: Object.freeze({
    cpiStability: 0.06,
    employmentHealth: 0.11,
    fiscalDiscipline: 0.07,
    fertilityLift: 0.17,
    extinctionDefense: 0.40,
    socialResilience: 0.06,
    governanceSat: 0.07,
    climateEnergy: 0.06,
  }),
  social_resilience: Object.freeze({
    cpiStability: 0.07,
    employmentHealth: 0.08,
    fiscalDiscipline: 0.07,
    fertilityLift: 0.09,
    extinctionDefense: 0.07,
    socialResilience: 0.42,
    governanceSat: 0.13,
    climateEnergy: 0.07,
  }),
  climate_energy: Object.freeze({
    cpiStability: 0.08,
    employmentHealth: 0.08,
    fiscalDiscipline: 0.08,
    fertilityLift: 0.06,
    extinctionDefense: 0.06,
    socialResilience: 0.12,
    governanceSat: 0.08,
    climateEnergy: 0.44,
  }),
});

// 5 curated Korean policy packages (strictly schema-valid keys only; NO seoul.share.welfare).
export const CURATED_POLICY_PACKAGES = Object.freeze([
  Object.freeze({
    id: 'balanced_region',
    category: 'curated',
    nameKo: '지역균형과 청년정착',
    nameEn: 'Balanced Regions and Youth Retention',
    policy: Object.freeze({
      nation: Object.freeze({
        balance: 0.85,
        local: 0.08,
        share: Object.freeze({ soc: 0.10, health: 0.08, industry: 0.14 }),
      }),
      seoul: Object.freeze({ equity: 0.5 }),
    }),
  }),
  Object.freeze({
    id: 'cost_of_living_relief',
    category: 'curated',
    nameKo: '생활물가와 주거부담 완화',
    nameEn: 'Cost of Living and Rent Relief',
    policy: Object.freeze({
      economy: Object.freeze({
        baseRate: 3.5,
        vat: 0.08,
        rentCapPct: 3.0,
        smallBizSubsidy: 300000,
      }),
      seoul: Object.freeze({ fare: -0.15, housing: 1 }),
    }),
  }),
  Object.freeze({
    id: 'care_and_resilience',
    category: 'curated',
    nameKo: '돌봄, 안전과 고립 해소',
    nameEn: 'Care, Safety and Isolation Resilience',
    policy: Object.freeze({
      seoul: Object.freeze({
        equity: 0.8,
        housing: 1,
        share: Object.freeze({ safety: 0.25, health: 0.26, edu: 0.20, transit: 0.18, admin: 0.11 }),
      }),
      nation: Object.freeze({
        tax: 0.03,
        share: Object.freeze({ welfare: 0.39, health: 0.07, safety: 0.06 }),
      }),
      economy: Object.freeze({ basicPension: 420000 }),
    }),
  }),
  Object.freeze({
    id: 'commute_and_housing',
    category: 'curated',
    nameKo: '출퇴근 혁신과 도심 주거',
    nameEn: 'Commute Reform and Urban Housing',
    policy: Object.freeze({
      seoul: Object.freeze({
        wfh: 0.35,
        housing: 1,
        fare: -0.10,
        share: Object.freeze({ transit: 0.32, health: 0.20, safety: 0.21, edu: 0.16, admin: 0.11 }),
      }),
      nation: Object.freeze({
        share: Object.freeze({ soc: 0.08 }),
      }),
    }),
  }),
  Object.freeze({
    id: 'fiscal_stability',
    category: 'curated',
    nameKo: '재정 건전성과 물가 안정',
    nameEn: 'Fiscal Stability and Inflation Anchor',
    policy: Object.freeze({
      economy: Object.freeze({
        baseRate: 3.75,
        autoRate: true,
        incomeTaxScale: 1.05,
      }),
      nation: Object.freeze({
        tax: 0.02,
        local: -0.02,
        balance: 0.40,
      }),
      seoul: Object.freeze({
        tax: 0.02,
        fare: 0.05,
        equity: 0.3,
      }),
    }),
  }),
]);

// 5 objective-targeted packages (added automatically when matching objective is requested).
export const OBJECTIVE_TARGETED_PACKAGES = Object.freeze({
  fertility: Object.freeze({
    id: 'fertility_and_childcare',
    category: 'targeted',
    targetObjective: 'fertility',
    nameKo: '출산과 공공돌봄 집중 지원',
    nameEn: 'Fertility and Public Childcare Focus',
    policy: Object.freeze({
      seoul: Object.freeze({
        housing: 1,
        wfh: 0.30,
        equity: 0.7,
        share: Object.freeze({ edu: 0.24, health: 0.24, safety: 0.20, transit: 0.20, admin: 0.12 }),
      }),
      nation: Object.freeze({
        balance: 0.70,
        local: 0.05,
        share: Object.freeze({ welfare: 0.40, health: 0.07, edu: 0.16 }),
      }),
      economy: Object.freeze({ rentCapPct: 3.0 }),
    }),
  }),
  inflation: Object.freeze({
    id: 'inflation_stabilizer',
    category: 'targeted',
    targetObjective: 'inflation',
    nameKo: '물가 안정화 집중 조합',
    nameEn: 'Inflation Stabilizer Package',
    policy: Object.freeze({
      economy: Object.freeze({
        baseRate: 4.0,
        vat: 0.09,
        rentCapPct: 3.5,
        autoRate: true,
      }),
      nation: Object.freeze({ tax: 0.01 }),
      seoul: Object.freeze({ fare: -0.05, wfh: 0.15 }),
    }),
  }),
  isolation: Object.freeze({
    id: 'senior_isolation_shield',
    category: 'targeted',
    targetObjective: 'isolation',
    nameKo: '독거노인 고립과 돌봄 안전망',
    nameEn: 'Senior Isolation and Care Shield',
    policy: Object.freeze({
      seoul: Object.freeze({
        equity: 0.9,
        share: Object.freeze({ health: 0.26, admin: 0.20, safety: 0.22, edu: 0.16, transit: 0.16 }),
      }),
      nation: Object.freeze({
        tax: 0.02,
        share: Object.freeze({ welfare: 0.42, health: 0.08 }),
      }),
      economy: Object.freeze({ basicPension: 450000 }),
    }),
  }),
  extinction_risk: Object.freeze({
    id: 'regional_extinction_defense',
    category: 'targeted',
    targetObjective: 'extinction_risk',
    nameKo: '지방소멸 대응 총력 지원',
    nameEn: 'Regional Extinction Defense Package',
    policy: Object.freeze({
      nation: Object.freeze({
        balance: 1.0,
        local: 0.10,
        tax: 0.02,
        share: Object.freeze({ soc: 0.12, health: 0.10, industry: 0.15, welfare: 0.36 }),
      }),
      seoul: Object.freeze({ wfh: 0.25 }),
    }),
  }),
  social_resilience: Object.freeze({
    id: 'urban_safety_resilience',
    category: 'targeted',
    targetObjective: 'social_resilience',
    nameKo: '도시 안전과 사회문제 회복력',
    nameEn: 'Urban Safety and Social Resilience',
    policy: Object.freeze({
      seoul: Object.freeze({
        housing: 1,
        equity: 0.85,
        wfh: 0.25,
        share: Object.freeze({ safety: 0.28, health: 0.26, edu: 0.18, transit: 0.18, admin: 0.10 }),
      }),
      nation: Object.freeze({
        tax: 0.02,
        share: Object.freeze({ welfare: 0.38, health: 0.07, safety: 0.07 }),
      }),
    }),
  }),
  climate_energy: Object.freeze({
    id: 'clean_grid_and_cool_city',
    category: 'targeted',
    targetObjective: 'climate_energy',
    nameKo: '전력망 안정과 친환경 저열섬 도시',
    nameEn: 'Clean Power Grid and Urban Cooling Transition',
    policy: Object.freeze({
      seoul: Object.freeze({
        wfh: 0.30,
        fare: -0.15,
        equity: 0.65,
        share: Object.freeze({ transit: 0.34, safety: 0.24, health: 0.20, edu: 0.12, admin: 0.10 }),
      }),
      nation: Object.freeze({
        tax: 0.01,
        balance: 0.55,
        share: Object.freeze({ soc: 0.12, industry: 0.16, safety: 0.06, health: 0.06 }),
      }),
    }),
  }),
});

const PACKAGE_BY_ID = new Map();
for (const pkg of CURATED_POLICY_PACKAGES) PACKAGE_BY_ID.set(pkg.id, pkg);
for (const pkg of Object.values(OBJECTIVE_TARGETED_PACKAGES)) PACKAGE_BY_ID.set(pkg.id, pkg);

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function r2(v) {
  return cleanZero(Math.round(v * 100) / 100);
}

function r3(v) {
  return cleanZero(Math.round(v * 1000) / 1000);
}

function r4(v) {
  return cleanZero(Math.round(v * 10000) / 10000);
}

function scrubText(v, maxLen = 240) {
  if (typeof v !== 'string') return '';
  return v.replace(AI_P, ',').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function badRequest(detail) {
  return {
    ok: false,
    error: 'bad_request',
    detail: scrubText(detail, 240),
    liveMutated: false,
    estimated: true,
    disclaimer: POLICY_ADVISOR_DISCLAIMER,
  };
}

function inspectTree(val, pathStr = 'spec', depth = 0) {
  if (depth > 10) return `${pathStr} (nesting too deep)`;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return `${pathStr} must be a finite number`;
    return null;
  }
  if (val === null || typeof val !== 'object') return null;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      if (!Object.hasOwn(val, i)) return `${pathStr}[${i}] must not be a sparse array hole`;
      const hit = inspectTree(val[i], `${pathStr}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const k of Object.getOwnPropertyNames(val)) {
    if (DANGEROUS_KEYS.has(k)) return `forbidden key: ${pathStr}.${k}`;
    const hit = inspectTree(val[k], `${pathStr}.${k}`, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function validateShare(rawShare, allowed, label) {
  if (!isPlainObject(rawShare)) {
    return { ok: false, detail: `${label} must be a plain object` };
  }
  const out = {};
  for (const k of Object.getOwnPropertyNames(rawShare)) {
    if (DANGEROUS_KEYS.has(k) || !allowed.has(k)) {
      return { ok: false, detail: `${label} has unsupported sector key: ${k}` };
    }
    const v = rawShare[k];
    if (!isFiniteNumber(v)) {
      return { ok: false, detail: `${label}.${k} must be a finite number` };
    }
    out[k] = cleanZero(v);
  }
  return { ok: true, value: out };
}

function validateCandidatePolicy(raw, label) {
  if (!isPlainObject(raw)) {
    return { ok: false, detail: `${label}.policy must be a plain object` };
  }
  const clean = {};
  for (const k of Object.getOwnPropertyNames(raw)) {
    if (k !== 'seoul' && k !== 'nation' && k !== 'economy') {
      return { ok: false, detail: `${label}.policy has unsupported section: ${k}` };
    }
    const subObj = raw[k];
    if (subObj === undefined) continue;
    if (!isPlainObject(subObj)) {
      return { ok: false, detail: `${label}.policy.${k} must be a plain object` };
    }
    const allowedTop = k === 'seoul' ? SEOUL_POLICY_KEYS : k === 'nation' ? NATION_POLICY_KEYS : ECON_POLICY_KEYS;
    const cleanSub = {};
    for (const pk of Object.getOwnPropertyNames(subObj)) {
      if (DANGEROUS_KEYS.has(pk) || !allowedTop.has(pk)) {
        return { ok: false, detail: `${label}.policy.${k} has unsupported key: ${pk}` };
      }
      const v = subObj[pk];
      if (v === undefined) continue;
      if ((k === 'seoul' || k === 'nation') && pk === 'share') {
        const sr = validateShare(v, k === 'seoul' ? SEOUL_SHARE_KEYS : NATION_SHARE_KEYS, `${label}.policy.${k}.share`);
        if (!sr.ok) return sr;
        cleanSub.share = sr.value;
      } else if (k === 'seoul' && pk === 'housing') {
        if (typeof v !== 'boolean' && !isFiniteNumber(v)) {
          return { ok: false, detail: `${label}.policy.seoul.housing must be a boolean or finite number` };
        }
        cleanSub.housing = typeof v === 'number' ? cleanZero(v) : v;
      } else if (k === 'economy' && pk === 'autoRate') {
        if (typeof v !== 'boolean') {
          return { ok: false, detail: `${label}.policy.economy.autoRate must be a boolean` };
        }
        cleanSub.autoRate = v;
      } else if (k === 'economy') {
        if (v !== null && !isFiniteNumber(v)) {
          return { ok: false, detail: `${label}.policy.economy.${pk} must be a finite number or null` };
        }
        cleanSub[pk] = v === null ? null : cleanZero(v);
      } else {
        if (!isFiniteNumber(v)) {
          return { ok: false, detail: `${label}.policy.${k}.${pk} must be a finite number` };
        }
        cleanSub[pk] = cleanZero(v);
      }
    }
    clean[k] = cleanSub;
  }
  return { ok: true, value: clean };
}

function validateShocks(raw) {
  if (raw === undefined || raw === null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, detail: 'shocks must be an array' };
  }
  if (raw.length > MAX_ADVISE_SHOCKS) {
    return { ok: false, detail: `shocks cannot exceed ${MAX_ADVISE_SHOCKS} entries` };
  }
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (!Object.hasOwn(raw, i)) {
      return { ok: false, detail: `shocks[${i}] must be a plain object` };
    }
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, detail: `shocks[${i}] must be a plain object` };
    }
    const kind = typeof item.kind === 'string' ? item.kind.trim() : '';
    if (!SUPPORTED_SHOCK_KINDS.has(kind)) {
      return { ok: false, detail: `shocks[${i}].kind is invalid: ${kind || '(empty)'}` };
    }
    const shock = { kind };
    for (const sk of ['region', 'label', 'id']) {
      if (Object.hasOwn(item, sk) && item[sk] !== undefined) {
        if (typeof item[sk] !== 'string') {
          return { ok: false, detail: `shocks[${i}].${sk} must be a string` };
        }
        shock[sk] = scrubText(item[sk], sk === 'region' ? 32 : 80);
      }
    }
    for (const nk of ['severity', 'durationDays', 'startDay']) {
      if (Object.hasOwn(item, nk) && item[nk] !== undefined) {
        if (!isFiniteNumber(item[nk])) {
          return { ok: false, detail: `shocks[${i}].${nk} must be a finite number` };
        }
        shock[nk] = cleanZero(item[nk]);
      }
    }
    out.push(shock);
  }
  return { ok: true, value: out };
}

export function validatePolicyAdviseSpec(raw = {}) {
  if (raw === undefined || raw === null) raw = {};
  if (!isPlainObject(raw)) {
    return badRequest('policy advise payload must be a plain object');
  }
  const treeErr = inspectTree(raw, 'spec');
  if (treeErr) {
    return badRequest(treeErr);
  }

  let weeks = DEFAULT_ADVISE_WEEKS;
  if (Object.hasOwn(raw, 'weeks') && raw.weeks !== undefined) {
    if (!Number.isInteger(raw.weeks) || raw.weeks < 1 || raw.weeks > MAX_ADVISE_WEEKS) {
      return badRequest(`weeks must be an integer between 1 and ${MAX_ADVISE_WEEKS}`);
    }
    weeks = raw.weeks;
  }

  let maxCandidates = DEFAULT_MAX_CANDIDATES;
  if (Object.hasOwn(raw, 'maxCandidates') && raw.maxCandidates !== undefined) {
    if (!Number.isInteger(raw.maxCandidates) || raw.maxCandidates < 1 || raw.maxCandidates > MAX_ADVISE_CANDIDATES) {
      return badRequest(`maxCandidates must be an integer between 1 and ${MAX_ADVISE_CANDIDATES}`);
    }
    maxCandidates = raw.maxCandidates;
  }

  let objective = 'balanced';
  if (Object.hasOwn(raw, 'objective') && raw.objective !== undefined) {
    if (typeof raw.objective !== 'string' || !SUPPORTED_OBJECTIVE_SET.has(raw.objective.trim())) {
      return badRequest(`objective must be one of: ${SUPPORTED_OBJECTIVES.join(', ')}`);
    }
    objective = raw.objective.trim();
  }

  let calibrationMode = 'off';
  if (Object.hasOwn(raw, 'calibrationMode') && raw.calibrationMode !== undefined) {
    if (raw.calibrationMode !== 'off' && raw.calibrationMode !== 'inherit') {
      return badRequest('calibrationMode must be "off" or "inherit"');
    }
    calibrationMode = raw.calibrationMode;
  }

  let seed = null;
  if (Object.hasOwn(raw, 'seed') && raw.seed !== undefined && raw.seed !== null) {
    if (!Number.isSafeInteger(raw.seed)) {
      return badRequest('seed must be a finite safe integer');
    }
    seed = cleanZero(raw.seed);
  }

  const shocksRes = validateShocks(raw.shocks);
  if (!shocksRes.ok) return badRequest(shocksRes.detail);

  let packageIds = null;
  if (Object.hasOwn(raw, 'packageIds') && raw.packageIds !== undefined && raw.packageIds !== null) {
    if (!Array.isArray(raw.packageIds)) {
      return badRequest('packageIds must be an array of package IDs');
    }
    if (raw.packageIds.length > MAX_ADVISE_CANDIDATES) {
      return badRequest(`packageIds cannot exceed ${MAX_ADVISE_CANDIDATES} entries`);
    }
    packageIds = [];
    const seen = new Set();
    for (let i = 0; i < raw.packageIds.length; i++) {
      const id = typeof raw.packageIds[i] === 'string' ? raw.packageIds[i].trim() : '';
      if (!id || !PACKAGE_BY_ID.has(id)) {
        return badRequest(`packageIds[${i}] is unknown: ${id || '(empty)'}`);
      }
      if (!seen.has(id)) {
        seen.add(id);
        packageIds.push(id);
      }
    }
  }

  const customCandidates = [];
  if (Object.hasOwn(raw, 'customCandidates') && raw.customCandidates !== undefined && raw.customCandidates !== null) {
    if (!Array.isArray(raw.customCandidates)) {
      return badRequest('customCandidates must be an array');
    }
    if (raw.customCandidates.length > MAX_ADVISE_CANDIDATES) {
      return badRequest(`customCandidates cannot exceed ${MAX_ADVISE_CANDIDATES} entries`);
    }
    const seenCustom = new Set();
    for (let i = 0; i < raw.customCandidates.length; i++) {
      const item = raw.customCandidates[i];
      if (!isPlainObject(item)) {
        return badRequest(`customCandidates[${i}] must be a plain object`);
      }
      const id = scrubText(typeof item.id === 'string' ? item.id : '', 48);
      if (!id) {
        return badRequest(`customCandidates[${i}].id must be a non-empty string`);
      }
      if (seenCustom.has(id)) {
        return badRequest(`customCandidates contains duplicate id: ${id}`);
      }
      seenCustom.add(id);
      if (Object.hasOwn(item, 'nameKo') && item.nameKo !== undefined && typeof item.nameKo !== 'string') {
        return badRequest(`customCandidates[${i}].nameKo must be a string`);
      }
      if (Object.hasOwn(item, 'nameEn') && item.nameEn !== undefined && typeof item.nameEn !== 'string') {
        return badRequest(`customCandidates[${i}].nameEn must be a string`);
      }
      const polRes = validateCandidatePolicy(item.policy, `customCandidates[${i}]`);
      if (!polRes.ok) return badRequest(polRes.detail);
      customCandidates.push({
        id,
        category: 'custom',
        nameKo: scrubText(item.nameKo || id, 80) || id,
        nameEn: scrubText(item.nameEn || id, 80) || id,
        policy: polRes.value,
      });
    }
  }

  if (packageIds !== null && packageIds.length === 0 && customCandidates.length === 0) {
    return badRequest('at least one candidate policy is required');
  }

  return {
    ok: true,
    spec: {
      weeks,
      maxCandidates,
      objective,
      calibrationMode,
      seed,
      shocks: shocksRes.value,
      packageIds,
      customCandidates,
    },
  };
}

function selectCandidates(spec) {
  const out = [];
  const seen = new Set();
  const pushUnique = cand => {
    if (!cand || seen.has(cand.id) || out.length >= spec.maxCandidates) return;
    seen.add(cand.id);
    out.push(cand);
  };

  for (const c of spec.customCandidates) pushUnique(c);

  if (spec.packageIds !== null) {
    for (const id of spec.packageIds) {
      pushUnique(PACKAGE_BY_ID.get(id));
    }
    return out;
  }

  const targeted = OBJECTIVE_TARGETED_PACKAGES[spec.objective] || null;
  if (targeted && spec.maxCandidates < 6) {
    pushUnique(targeted);
  }
  for (const pkg of CURATED_POLICY_PACKAGES) {
    pushUnique(pkg);
  }
  if (targeted) {
    pushUnique(targeted);
  }
  return out;
}

function estimateNetFiscalCostTril(liveEngine, ctrlPol, treatPol) {
  const seoulBudget0Tril = Number.isFinite(liveEngine?.seoulGov?.city?.budget0)
    ? liveEngine.seoulGov.city.budget0 / 1e12
    : 48.0407;
  const fareRev0Tril = Number.isFinite(liveEngine?.seoulGov?.city?.fareRevenue0)
    ? liveEngine.seoulGov.city.fareRevenue0 / 1e12
    : 2.5;
  const natBudget0Tril = Number.isFinite(liveEngine?.koreaGov?.nation?.budget0)
    ? liveEngine.koreaGov.nation.budget0 / 1e12
    : 727.9;
  const natSeniors = Number.isFinite(liveEngine?.natEcon?.seniors)
    ? liveEngine.natEcon.seniors
    : 10200000;
  let natShops0 = 0;
  if (liveEngine?.natEcon?.O0 && typeof liveEngine.natEcon.O0.length === 'number') {
    for (let i = 0; i < liveEngine.natEcon.O0.length; i++) natShops0 += Number(liveEngine.natEcon.O0[i]) || 0;
  }
  if (natShops0 <= 0) natShops0 = 2800000;

  const natTaxDelta = (treatPol.nation?.tax ?? 0) - (ctrlPol.nation?.tax ?? 0);
  const seoulTaxDelta = (treatPol.seoul?.tax ?? 0) - (ctrlPol.seoul?.tax ?? 0);
  const seoulFareDelta = (treatPol.seoul?.fare ?? 0) - (ctrlPol.seoul?.fare ?? 0);
  const vatDelta = (treatPol.economy?.vat ?? 0.10) - (ctrlPol.economy?.vat ?? 0.10);
  const incomeTaxScaleDelta = (treatPol.economy?.incomeTaxScale ?? 1.0) - (ctrlPol.economy?.incomeTaxScale ?? 1.0);

  const basicPensionDelta = (treatPol.economy?.basicPension ?? 349700) - (ctrlPol.economy?.basicPension ?? 349700);
  const smallBizSubsidyDelta = (treatPol.economy?.smallBizSubsidy ?? 0) - (ctrlPol.economy?.smallBizSubsidy ?? 0);
  const housingLiftDelta = (treatPol.seoul?.housing ? 1 : 0) - (ctrlPol.seoul?.housing ? 1 : 0);

  const revDeltaTril =
    natTaxDelta * natBudget0Tril +
    seoulTaxDelta * seoulBudget0Tril +
    seoulFareDelta * fareRev0Tril +
    vatDelta * 85.0 +
    incomeTaxScaleDelta * 120.0;

  const spendDeltaTril =
    (basicPensionDelta * 12 * natSeniors) / 1e12 +
    (smallBizSubsidyDelta * 12 * natShops0) / 1e12 +
    housingLiftDelta * 3.5;

  return {
    revDeltaTril: r2(revDeltaTril),
    spendDeltaTril: r2(spendDeltaTril),
    netFiscalCostTril: r2(spendDeltaTril - revDeltaTril),
  };
}

function dominates(vecA, vecB) {
  let strictlyBetter = false;
  for (let i = 0; i < PARETO_OBJECTIVE_KEYS.length; i++) {
    const k = PARETO_OBJECTIVE_KEYS[i];
    const a = vecA[k];
    const b = vecB[k];
    if (a < b - 1e-9) return false;
    if (a > b + 1e-9) strictlyBetter = true;
  }
  return strictlyBetter;
}

function buildTradeOffSummaries(objective, recommended, frontierCount, totalCount, weeks) {
  const m = recommended.tradeOffs;
  const nameKo = recommended.nameKo;
  const nameEn = recommended.nameEn;
  const cpiSign = m.cpiYoYDelta >= 0 ? '+' : '';
  const unempSign = m.unemploymentDelta >= 0 ? '+' : '';
  const fiscalSign = m.netFiscalCostTril >= 0 ? '+' : '';
  const tfrSign = m.nationalTfrDelta >= 0 ? '+' : '';
  const vulnSign = m.socialVulnerabilityDelta >= 0 ? '+' : '';
  const satSign = m.governanceSatDelta >= 0 ? '+' : '';

  const summaryKo = scrubText(
    `[모형 추정] ${weeks}주 반사실 비교 결과 ${totalCount}개 후보 중 파레토 프론티어 ${frontierCount}개를 도출했습니다. ` +
    `${objective} 목표 기준 최상위 후보는 ${nameKo}이며, 전국 물가 ${m.cpiYoY}% (${cpiSign}${m.cpiYoYDelta}%p), ` +
    `실업률 변화 ${unempSign}${m.unemploymentDelta}%p, 연간 순재정비용 추정 ${fiscalSign}${m.netFiscalCostTril}조원, ` +
    `출산율 변화 ${tfrSign}${m.nationalTfrDelta}, 사회취약지수 변화 ${vulnSign}${m.socialVulnerabilityDelta}, ` +
    `행정만족도 변화 ${satSign}${m.governanceSatDelta}점입니다.`,
    500,
  );

  const summaryEn = scrubText(
    `[Model estimate] Across ${totalCount} counterfactual policy packages over ${weeks} weeks, ${frontierCount} sit on the non-dominated Pareto frontier. ` +
    `Top ranked for ${objective} is ${nameEn}: national CPI YoY ${m.cpiYoY}% (${cpiSign}${m.cpiYoYDelta} pp), ` +
    `unemployment delta ${unempSign}${m.unemploymentDelta} pp, estimated net fiscal cost ${fiscalSign}${m.netFiscalCostTril}T KRW/yr, ` +
    `TFR delta ${tfrSign}${m.nationalTfrDelta}, social vulnerability delta ${vulnSign}${m.socialVulnerabilityDelta}, ` +
    `governance satisfaction delta ${satSign}${m.governanceSatDelta}.`,
    500,
  );

  return { summaryKo, summaryEn };
}

export function advisePolicies(liveEngine, rawSpec = {}) {
  if (!liveEngine || typeof liveEngine.exportCheckpoint !== 'function') {
    return badRequest('liveEngine with exportCheckpoint() is required');
  }
  const validated = validatePolicyAdviseSpec(rawSpec);
  if (!validated.ok) return validated;

  const spec = validated.spec;
  const t0 = performance.now();
  const selected = selectCandidates(spec);
  if (selected.length === 0) {
    return badRequest('no candidate policies selected');
  }

  const effectiveSeed = spec.seed ?? liveEngine.seed;
  const evaluated = [];
  let controlBaseline = null;

  for (const cand of selected) {
    const exp = runCounterfactualExperiment(liveEngine, {
      name: `policy-advise:${cand.id}`,
      weeks: spec.weeks,
      seed: effectiveSeed,
      calibrationMode: spec.calibrationMode,
      includeTrajectory: false,
      includeSectors: false,
      control: { policy: {}, shocks: spec.shocks },
      treatment: { policy: cand.policy, shocks: spec.shocks },
    });
    if (!exp.ok) {
      return badRequest(`candidate ${cand.id} failed: ${exp.detail || exp.error || 'invalid policy'}`);
    }

    if (!controlBaseline) {
      controlBaseline = {
        startWeek: exp.startWeek,
        endWeek: exp.endWeek,
        nationCpiYoY: exp.control.finalNation.cpiYoY,
        nationUnemployment: exp.control.finalNation.unemployment,
        seoulSat: exp.control.finalCity.sat,
        nationSat: exp.control.finalNation.sat,
        nationalTfr: exp.control.finalDemography?.nationalTfr ?? null,
        seoulTfr: exp.control.finalDemography?.seoulTfr ?? null,
        extinctionRiskUnits: exp.control.finalDemography?.extinctionRiskUnits ?? null,
        socialVulnerabilityIndex: exp.control.finalSocialProblems?.vulnerabilityIndex ?? null,
        emsSurvivalPct: exp.control.finalSocialProblems?.emsSurvivalPct ?? null,
        isoSurveyEqRate: exp.control.finalSocialProblems?.isoSurveyEqRate ?? null,
        commuteMeanMin: exp.control.finalSocialProblems?.commuteMeanMin ?? null,
        seoulIliPer1000: exp.control.finalEpidemiology?.seoulIliPer1000 ?? null,
        seoulReff: exp.control.finalEpidemiology?.seoulReff ?? null,
        seoulErSurgeUtilizationPct: exp.control.finalEpidemiology?.seoulErSurgeUtilizationPct ?? null,
        nationIliPer1000: exp.control.finalEpidemiology?.nationIliPer1000 ?? null,
        seoulUhiAnomalyC: exp.control.finalClimateEnergy?.seoulUhiMeanAnomalyC ?? null,
        seoulPm25UgM3: exp.control.finalClimateEnergy?.seoulPm25UgM3 ?? null,
        gridPeakLoadGw: exp.control.finalClimateEnergy?.gridPeakLoadGw ?? null,
        gridReserveMarginPct: exp.control.finalClimateEnergy?.gridReserveMarginPct ?? null,
        renewableSharePct: exp.control.finalClimateEnergy?.renewableSharePct ?? null,
        carbonIntensityGPerKwh: exp.control.finalClimateEnergy?.carbonIntensityGPerKwh ?? null,
        seoulJeonseIdx: exp.control.finalHousingCredit?.seoulJeonseIdx ?? null,
        seoulWolseIdx: exp.control.finalHousingCredit?.seoulWolseIdx ?? null,
        seoulConversionRatePct: exp.control.finalHousingCredit?.seoulConversionRatePct ?? null,
        seoulWolseSharePct: exp.control.finalHousingCredit?.seoulWolseSharePct ?? null,
        seoulDsrStressPct: exp.control.finalHousingCredit?.seoulDsrStressPct ?? null,
        seoulYouthRirPct: exp.control.finalHousingCredit?.seoulYouthRirPct ?? null,
        nationDsrStressPct: exp.control.finalHousingCredit?.nationDsrStressPct ?? null,
        seoulPeakSubwayCrowdingPct: exp.control.finalTransitLogistics?.seoulPeakSubwayCrowdingPct ?? null,
        seoulBusCrowdingPct: exp.control.finalTransitLogistics?.seoulBusCrowdingPct ?? null,
        portThroughputIndex: exp.control.finalTransitLogistics?.portThroughputIndex ?? null,
        ktxReliabilityPct: exp.control.finalTransitLogistics?.ktxReliabilityPct ?? null,
        supplyChainResilienceIndex: exp.control.finalTransitLogistics?.supplyChainResilienceIndex ?? null,
      };
    }

    const fiscal = estimateNetFiscalCostTril(liveEngine, exp.control.policy, exp.treatment.policy);
    const ateDemo = exp.ate.demography || {
      nationalTfr: 0,
      seoulTfr: 0,
      extinctionRiskUnits: 0,
      nonCapitalMeanRiskIndex: 0,
    };
    const ateSocial = exp.ate.socialProblems || {
      vulnerabilityIndex: 0,
      emsSurvivalPct: 0,
      isoSurveyEqRate: 0,
      commuteMeanMin: 0,
    };
    const ateEpi = exp.ate.epidemiology || {
      seoulReff: 0,
      seoulIliPer1000: 0,
      seoulErSurgeUtilizationPct: 0,
      seoulAbsenteeismSharePct: 0,
      seoulTempIllnessIndex: 0,
      nationIliPer1000: 0,
    };
    const ateClimate = exp.ate.climateEnergy || {
      seoulUhiMeanAnomalyC: 0,
      seoulPm25UgM3: 0,
      gridPeakLoadGw: 0,
      gridReserveMarginPct: 0,
      renewableSharePct: 0,
      carbonIntensityGPerKwh: 0,
    };
    const ateHousing = exp.ate.housingCredit || {
      seoulJeonseIdx: 0,
      seoulWolseIdx: 0,
      seoulDivergencePp: 0,
      seoulConversionRatePct: 0,
      seoulWolseSharePct: 0,
      seoulDsrStressPct: 0,
      seoulYouthRirPct: 0,
      nationDsrStressPct: 0,
      seoulNonCapitalRirGapPp: 0,
    };
    const ateTransit = exp.ate.transitLogistics || {
      seoulPeakSubwayCrowdingPct: 0,
      seoulBusCrowdingPct: 0,
      seoulTransitDelayMin: 0,
      portThroughputIndex: 0,
      portDwellDays: 0,
      ktxReliabilityPct: 0,
      supplyChainResilienceIndex: 0,
      freightCostIndex: 0,
    };

    const paretoVector = {
      cpiStability: r4(-Math.abs(exp.treatment.finalNation.cpiYoY - 2.0)),
      employmentHealth: r4(-exp.ate.nation.unemployment),
      fiscalDiscipline: r4(-fiscal.netFiscalCostTril),
      fertilityLift: r4(0.6 * ateDemo.nationalTfr + 0.4 * ateDemo.seoulTfr),
      extinctionDefense: r4(-ateDemo.extinctionRiskUnits + 0.1 * ateDemo.nonCapitalMeanRiskIndex),
      socialResilience: r4(-ateSocial.vulnerabilityIndex),
      governanceSat: r4(0.5 * exp.ate.seoul.sat + 0.5 * exp.ate.nation.sat),
      climateEnergy: r4(
        0.40 * ateClimate.gridReserveMarginPct -
        0.35 * ateClimate.seoulPm25UgM3 -
        0.02 * ateClimate.carbonIntensityGPerKwh -
        1.20 * ateClimate.seoulUhiMeanAnomalyC,
      ),
    };

    evaluated.push({
      id: cand.id,
      category: cand.category,
      nameKo: cand.nameKo,
      nameEn: cand.nameEn,
      experimentId: exp.experimentId,
      policy: cand.policy,
      paretoVector,
      tradeOffs: {
        cpiYoY: exp.treatment.finalNation.cpiYoY,
        cpiYoYDelta: exp.ate.nation.cpiYoY,
        unemployment: exp.treatment.finalNation.unemployment,
        unemploymentDelta: exp.ate.nation.unemployment,
        netFiscalCostTril: fiscal.netFiscalCostTril,
        revDeltaTril: fiscal.revDeltaTril,
        spendDeltaTril: fiscal.spendDeltaTril,
        nationalTfr: exp.treatment.finalDemography?.nationalTfr ?? null,
        nationalTfrDelta: ateDemo.nationalTfr,
        seoulTfr: exp.treatment.finalDemography?.seoulTfr ?? null,
        seoulTfrDelta: ateDemo.seoulTfr,
        extinctionRiskUnits: exp.treatment.finalDemography?.extinctionRiskUnits ?? null,
        extinctionRiskUnitsDelta: ateDemo.extinctionRiskUnits,
        nonCapitalMeanRiskIndexDelta: ateDemo.nonCapitalMeanRiskIndex,
        socialVulnerabilityIndex: exp.treatment.finalSocialProblems?.vulnerabilityIndex ?? null,
        socialVulnerabilityDelta: ateSocial.vulnerabilityIndex,
        emsSurvivalPctDelta: ateSocial.emsSurvivalPct,
        isoSurveyEqRateDelta: ateSocial.isoSurveyEqRate,
        commuteMeanMinDelta: ateSocial.commuteMeanMin,
        seoulIliPer1000: exp.treatment.finalEpidemiology?.seoulIliPer1000 ?? null,
        seoulIliPer1000Delta: ateEpi.seoulIliPer1000,
        seoulReffDelta: ateEpi.seoulReff,
        seoulErSurgeUtilizationPctDelta: ateEpi.seoulErSurgeUtilizationPct,
        seoulAbsenteeismSharePctDelta: ateEpi.seoulAbsenteeismSharePct,
        seoulTempIllnessIndexDelta: ateEpi.seoulTempIllnessIndex,
        nationIliPer1000Delta: ateEpi.nationIliPer1000,
        seoulUhiAnomalyC: exp.treatment.finalClimateEnergy?.seoulUhiMeanAnomalyC ?? null,
        seoulUhiAnomalyCDelta: ateClimate.seoulUhiMeanAnomalyC,
        seoulPm25UgM3: exp.treatment.finalClimateEnergy?.seoulPm25UgM3 ?? null,
        seoulPm25UgM3Delta: ateClimate.seoulPm25UgM3,
        gridPeakLoadGw: exp.treatment.finalClimateEnergy?.gridPeakLoadGw ?? null,
        gridPeakLoadGwDelta: ateClimate.gridPeakLoadGw,
        gridReserveMarginPct: exp.treatment.finalClimateEnergy?.gridReserveMarginPct ?? null,
        gridReserveMarginPctDelta: ateClimate.gridReserveMarginPct,
        renewableSharePctDelta: ateClimate.renewableSharePct,
        carbonIntensityGPerKwhDelta: ateClimate.carbonIntensityGPerKwh,
        seoulJeonseIdx: exp.treatment.finalHousingCredit?.seoulJeonseIdx ?? null,
        seoulJeonseIdxDelta: ateHousing.seoulJeonseIdx,
        seoulWolseIdx: exp.treatment.finalHousingCredit?.seoulWolseIdx ?? null,
        seoulWolseIdxDelta: ateHousing.seoulWolseIdx,
        seoulDivergencePpDelta: ateHousing.seoulDivergencePp,
        seoulConversionRatePct: exp.treatment.finalHousingCredit?.seoulConversionRatePct ?? null,
        seoulConversionRatePctDelta: ateHousing.seoulConversionRatePct,
        seoulWolseSharePct: exp.treatment.finalHousingCredit?.seoulWolseSharePct ?? null,
        seoulWolseSharePctDelta: ateHousing.seoulWolseSharePct,
        seoulDsrStressPct: exp.treatment.finalHousingCredit?.seoulDsrStressPct ?? null,
        seoulDsrStressPctDelta: ateHousing.seoulDsrStressPct,
        seoulYouthRirPct: exp.treatment.finalHousingCredit?.seoulYouthRirPct ?? null,
        seoulYouthRirPctDelta: ateHousing.seoulYouthRirPct,
        nationDsrStressPctDelta: ateHousing.nationDsrStressPct,
        seoulNonCapitalRirGapPpDelta: ateHousing.seoulNonCapitalRirGapPp,
        seoulPeakSubwayCrowdingPct: exp.treatment.finalTransitLogistics?.seoulPeakSubwayCrowdingPct ?? null,
        seoulPeakSubwayCrowdingPctDelta: ateTransit.seoulPeakSubwayCrowdingPct,
        seoulBusCrowdingPctDelta: ateTransit.seoulBusCrowdingPct,
        seoulTransitDelayMinDelta: ateTransit.seoulTransitDelayMin,
        portThroughputIndex: exp.treatment.finalTransitLogistics?.portThroughputIndex ?? null,
        portThroughputIndexDelta: ateTransit.portThroughputIndex,
        portDwellDaysDelta: ateTransit.portDwellDays,
        ktxReliabilityPctDelta: ateTransit.ktxReliabilityPct,
        supplyChainResilienceIndex: exp.treatment.finalTransitLogistics?.supplyChainResilienceIndex ?? null,
        supplyChainResilienceIndexDelta: ateTransit.supplyChainResilienceIndex,
        freightCostIndexDelta: ateTransit.freightCostIndex,
        seoulSatDelta: exp.ate.seoul.sat,
        nationSatDelta: exp.ate.nation.sat,
        governanceSatDelta: r2(0.5 * exp.ate.seoul.sat + 0.5 * exp.ate.nation.sat),
      },
      dominatedBy: [],
      isParetoOptimal: true,
      objectiveScore: 0,
    });
  }

  // Compute strict 8-objective Pareto dominance relations
  for (let i = 0; i < evaluated.length; i++) {
    for (let j = 0; j < evaluated.length; j++) {
      if (i === j) continue;
      if (dominates(evaluated[j].paretoVector, evaluated[i].paretoVector)) {
        evaluated[i].dominatedBy.push(evaluated[j].id);
      }
    }
    evaluated[i].dominatedBy.sort();
    evaluated[i].isParetoOptimal = evaluated[i].dominatedBy.length === 0;
  }

  // Min-max normalize each of the 8 Pareto metrics across evaluated candidates for objective ranking
  const mins = {};
  const spans = {};
  for (const k of PARETO_OBJECTIVE_KEYS) {
    const vals = evaluated.map(c => c.paretoVector[k]);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    mins[k] = lo;
    spans[k] = hi - lo;
  }
  const weights = OBJECTIVE_WEIGHTS[spec.objective] || OBJECTIVE_WEIGHTS.balanced;
  for (const c of evaluated) {
    let score = 0;
    for (const k of PARETO_OBJECTIVE_KEYS) {
      const norm = spans[k] > 1e-12 ? (c.paretoVector[k] - mins[k]) / spans[k] : 0.5;
      score += weights[k] * norm;
    }
    c.objectiveScore = r4(score);
  }

  evaluated.sort((a, b) => b.objectiveScore - a.objectiveScore || a.id.localeCompare(b.id));
  const paretoFrontier = evaluated
    .filter(c => c.isParetoOptimal)
    .sort((a, b) => b.objectiveScore - a.objectiveScore || a.id.localeCompare(b.id));

  const recommended = paretoFrontier[0] || evaluated[0];
  const { summaryKo, summaryEn } = buildTradeOffSummaries(
    spec.objective,
    recommended,
    paretoFrontier.length,
    evaluated.length,
    spec.weeks,
  );

  return {
    ok: true,
    schema: POLICY_ADVISOR_SCHEMA,
    objective: spec.objective,
    weeks: spec.weeks,
    seed: effectiveSeed,
    calibrationMode: spec.calibrationMode,
    shocksApplied: spec.shocks,
    matchedRng: true,
    liveMutated: false,
    durationMs: r2(performance.now() - t0),
    candidateCount: evaluated.length,
    paretoCount: paretoFrontier.length,
    paretoObjectives: PARETO_OBJECTIVE_KEYS,
    controlBaseline,
    recommended,
    paretoFrontier,
    candidates: evaluated,
    summaryKo,
    summaryEn,
    estimated: true,
    disclaimer: POLICY_ADVISOR_DISCLAIMER,
  };
}

export function advisePolicy(liveEngine, rawSpec = {}) {
  return advisePolicies(liveEngine, rawSpec);
}

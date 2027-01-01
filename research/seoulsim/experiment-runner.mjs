// Deterministic twin-forking counterfactual A/B policy lab for MacroEngine.
//
// Forks two independent MacroEngine twins from liveEngine.exportCheckpoint() sharing
// read-only static datasets, never mutating liveEngine. Both twins run in lockstep with
// identical (seed, startWeek, startGameDay) and stateless hash-based Common Random Numbers
// (CRN) from public/economy/econ-core.js, yielding clean causal Average Treatment Effects
// (ATE = treatment - control) across macro indicators, Seoul 25 gu, Korea 17 sido,
// 7 Seoul demographic groups, Capital vs Non-Capital, 228-sigungu Urban vs Rural,
// opinion roles, 16 industry sectors, and weekly trajectories.
//
// Pure Node 22 ESM, zero external dependencies.
// All outputs are model estimates (estimated: true), not real-world predictions or official statistics.
import crypto from 'node:crypto';
import * as govModel from '../../public/gov/gov-model.js';
import * as govNation from '../../public/gov/gov-nation.js';

export const MAX_EXPERIMENT_WEEKS = 104;
export const DEFAULT_EXPERIMENT_WEEKS = 12;
export const MAX_ARM_SHOCKS = 16;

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

const OPINION_TOPICS = Object.freeze(['tax', 'local', 'jobs', 'wfh']);
const OPINION_ROLES = Object.freeze(['worker', 'self_employed', 'retiree', 'other']);
const CAPITAL_SIDOS = new Set(['서울', '인천', '경기']);

// Scrub en dash (U+2013), em dash (U+2014), and middle dot (U+00B7) using char codes.
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');

export const EXPERIMENT_DISCLAIMER =
  'Counterfactual model estimate computed by forking deterministic simulation twins with matched random streams. Results compare modeled policy scenarios and are not real-world predictions or official statistics.';

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function findDangerousKey(val, pathStr = 'spec', depth = 0) {
  if (depth > 12) return `${pathStr} (nesting too deep)`;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return `${pathStr} must be a finite number`;
    return null;
  }
  if (val === null || typeof val !== 'object') return null;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      if (!Object.hasOwn(val, i)) return `${pathStr}[${i}] must not be a sparse array hole`;
      const hit = findDangerousKey(val[i], `${pathStr}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const k of Object.getOwnPropertyNames(val)) {
    if (DANGEROUS_KEYS.has(k)) return `forbidden key in experiment spec: ${pathStr}.${k}`;
    const hit = findDangerousKey(val[k], `${pathStr}.${k}`, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function scrubText(v, maxLen = 120) {
  if (typeof v !== 'string') return '';
  return v
    .replace(AI_P, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function r1(v) {
  return cleanZero(Math.round(v * 10) / 10);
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

function badRequest(detail) {
  return {
    ok: false,
    error: 'bad_request',
    detail: scrubText(detail, 240),
    estimated: true,
    disclaimer: EXPERIMENT_DISCLAIMER,
  };
}

function validateShareObject(rawShare, allowedKeys, pathLabel) {
  if (!isPlainObject(rawShare)) {
    return { ok: false, detail: `${pathLabel} must be a plain object` };
  }
  const cleanShare = {};
  for (const k of Object.getOwnPropertyNames(rawShare)) {
    if (DANGEROUS_KEYS.has(k) || !allowedKeys.has(k)) {
      return { ok: false, detail: `${pathLabel} has unsupported sector key: ${k}` };
    }
    const v = rawShare[k];
    if (!isFiniteNumber(v)) {
      return { ok: false, detail: `${pathLabel}.${k} must be a finite number` };
    }
    cleanShare[k] = v;
  }
  return { ok: true, value: cleanShare };
}

function validatePolicyPatch(raw, armLabel) {
  if (raw === undefined || raw === null) return { ok: true, value: {} };
  if (!isPlainObject(raw)) {
    return { ok: false, detail: `${armLabel}.policy must be a plain object` };
  }
  const clean = {};
  for (const sub of ['seoul', 'nation', 'economy']) {
    if (Object.hasOwn(raw, sub) && raw[sub] !== undefined) {
      const subObj = raw[sub];
      if (!isPlainObject(subObj)) {
        return { ok: false, detail: `${armLabel}.policy.${sub} must be a plain object` };
      }
      const cleanSub = {};
      for (const k of Object.getOwnPropertyNames(subObj)) {
        if (DANGEROUS_KEYS.has(k)) {
          return { ok: false, detail: `${armLabel}.policy.${sub} contains forbidden key: ${k}` };
        }
        const v = subObj[k];
        if (v === undefined) continue;
        if ((sub === 'seoul' || sub === 'nation') && k === 'share') {
          const allowed = sub === 'seoul' ? SEOUL_SHARE_KEYS : NATION_SHARE_KEYS;
          const shareRes = validateShareObject(v, allowed, `${armLabel}.policy.${sub}.share`);
          if (!shareRes.ok) return shareRes;
          cleanSub.share = shareRes.value;
        } else if (sub === 'seoul' && k === 'housing') {
          if (typeof v !== 'boolean' && !isFiniteNumber(v)) {
            return { ok: false, detail: `${armLabel}.policy.seoul.housing must be a boolean or finite number` };
          }
          cleanSub.housing = v;
        } else if (sub === 'economy' && k === 'autoRate') {
          if (typeof v !== 'boolean') {
            return { ok: false, detail: `${armLabel}.policy.economy.autoRate must be a boolean` };
          }
          cleanSub.autoRate = v;
        } else if (sub === 'economy') {
          if (v !== null && !isFiniteNumber(v)) {
            return { ok: false, detail: `${armLabel}.policy.economy.${k} must be a finite number or null` };
          }
          cleanSub[k] = v;
        } else {
          if (!isFiniteNumber(v)) {
            return { ok: false, detail: `${armLabel}.policy.${sub}.${k} must be a finite number` };
          }
          cleanSub[k] = v;
        }
      }
      clean[sub] = cleanSub;
    }
  }
  // Explicitly strip autoStep / steps so Control and Treatment stay strictly week-locked.
  return { ok: true, value: clean };
}

function validateShocksList(raw, armLabel) {
  if (raw === undefined || raw === null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, detail: `${armLabel}.shocks must be an array` };
  }
  if (raw.length > MAX_ARM_SHOCKS) {
    return { ok: false, detail: `${armLabel}.shocks cannot exceed ${MAX_ARM_SHOCKS} entries` };
  }
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (!Object.hasOwn(raw, i)) {
      return { ok: false, detail: `${armLabel}.shocks[${i}] must be a plain object` };
    }
    const item = raw[i];
    if (!isPlainObject(item)) {
      return { ok: false, detail: `${armLabel}.shocks[${i}] must be a plain object` };
    }
    const kind = typeof item.kind === 'string' ? item.kind.trim() : '';
    if (!SUPPORTED_SHOCK_KINDS.has(kind)) {
      return { ok: false, detail: `${armLabel}.shocks[${i}].kind is invalid: ${kind || '(empty)'}` };
    }
    const shock = { kind };
    if (Object.hasOwn(item, 'region') && item.region !== undefined) {
      if (typeof item.region !== 'string') {
        return { ok: false, detail: `${armLabel}.shocks[${i}].region must be a string` };
      }
      shock.region = scrubText(item.region, 32) || 'all';
    }
    if (Object.hasOwn(item, 'severity') && item.severity !== undefined) {
      if (!isFiniteNumber(item.severity)) {
        return { ok: false, detail: `${armLabel}.shocks[${i}].severity must be a finite number` };
      }
      shock.severity = item.severity;
    }
    if (Object.hasOwn(item, 'durationDays') && item.durationDays !== undefined) {
      if (!isFiniteNumber(item.durationDays)) {
        return { ok: false, detail: `${armLabel}.shocks[${i}].durationDays must be a finite number` };
      }
      shock.durationDays = item.durationDays;
    }
    if (Object.hasOwn(item, 'startDay') && item.startDay !== undefined) {
      if (!isFiniteNumber(item.startDay)) {
        return { ok: false, detail: `${armLabel}.shocks[${i}].startDay must be a finite number` };
      }
      shock.startDay = item.startDay;
    }
    if (Object.hasOwn(item, 'label') && item.label !== undefined) {
      if (typeof item.label !== 'string') {
        return { ok: false, detail: `${armLabel}.shocks[${i}].label must be a string` };
      }
      shock.label = scrubText(item.label, 80);
    }
    if (Object.hasOwn(item, 'id') && item.id !== undefined) {
      if (typeof item.id !== 'string') {
        return { ok: false, detail: `${armLabel}.shocks[${i}].id must be a string` };
      }
      shock.id = scrubText(item.id, 64);
    }
    out.push(shock);
  }
  return { ok: true, value: out };
}

function validateArm(raw, armLabel) {
  if (raw === undefined || raw === null) {
    return { ok: true, value: { policy: {}, shocks: [] } };
  }
  if (!isPlainObject(raw)) {
    return { ok: false, detail: `${armLabel} must be a plain object` };
  }
  const polRes = validatePolicyPatch(raw.policy, armLabel);
  if (!polRes.ok) return polRes;
  const shkRes = validateShocksList(raw.shocks, armLabel);
  if (!shkRes.ok) return shkRes;
  return {
    ok: true,
    value: {
      policy: polRes.value,
      shocks: shkRes.value,
    },
  };
}

export function validateExperimentSpec(spec) {
  if (!isPlainObject(spec)) {
    return badRequest('experiment spec must be a plain JSON object');
  }

  const dangerousHit = findDangerousKey(spec, 'spec');
  if (dangerousHit) {
    return badRequest(dangerousHit);
  }

  let weeks = DEFAULT_EXPERIMENT_WEEKS;
  if (Object.hasOwn(spec, 'weeks') && spec.weeks !== undefined) {
    if (typeof spec.weeks !== 'number' || !Number.isInteger(spec.weeks) || spec.weeks < 1 || spec.weeks > MAX_EXPERIMENT_WEEKS) {
      return badRequest(`weeks must be an integer between 1 and ${MAX_EXPERIMENT_WEEKS}`);
    }
    weeks = spec.weeks;
  }

  let calibrationMode = 'off';
  if (Object.hasOwn(spec, 'calibrationMode') && spec.calibrationMode !== undefined) {
    if (spec.calibrationMode !== 'off' && spec.calibrationMode !== 'inherit') {
      return badRequest('calibrationMode must be "off" or "inherit"');
    }
    calibrationMode = spec.calibrationMode;
  }

  let seed = null;
  if (Object.hasOwn(spec, 'seed') && spec.seed !== undefined && spec.seed !== null) {
    if (typeof spec.seed !== 'number' || !Number.isSafeInteger(spec.seed)) {
      return badRequest('seed must be a finite safe integer');
    }
    seed = cleanZero(spec.seed);
  }

  let includeTrajectory = true;
  if (Object.hasOwn(spec, 'includeTrajectory') && spec.includeTrajectory !== undefined) {
    if (typeof spec.includeTrajectory !== 'boolean') {
      return badRequest('includeTrajectory must be a boolean');
    }
    includeTrajectory = spec.includeTrajectory;
  }

  let includeSectors = true;
  if (Object.hasOwn(spec, 'includeSectors') && spec.includeSectors !== undefined) {
    if (typeof spec.includeSectors !== 'boolean') {
      return badRequest('includeSectors must be a boolean');
    }
    includeSectors = spec.includeSectors;
  }

  let name = 'Counterfactual Policy Experiment';
  if (Object.hasOwn(spec, 'name') && spec.name !== undefined) {
    if (typeof spec.name !== 'string') {
      return badRequest('name must be a string');
    }
    name = scrubText(spec.name, 120) || 'Counterfactual Policy Experiment';
  }

  // Always validate top-level policy and shocks whenever present, matching backbone.py parity.
  const topPolRes = Object.hasOwn(spec, 'policy') ? validatePolicyPatch(spec.policy, 'policy') : null;
  if (topPolRes && !topPolRes.ok) return badRequest(topPolRes.detail);
  const topShkRes = Object.hasOwn(spec, 'shocks') ? validateShocksList(spec.shocks, 'shocks') : null;
  if (topShkRes && !topShkRes.ok) return badRequest(topShkRes.detail);

  const controlRes = validateArm(spec.control, 'control');
  if (!controlRes.ok) return badRequest(controlRes.detail);

  let treatmentVal = null;
  if (spec.treatment === undefined && (Object.hasOwn(spec, 'policy') || Object.hasOwn(spec, 'shocks'))) {
    treatmentVal = {
      policy: topPolRes ? topPolRes.value : {},
      shocks: topShkRes ? topShkRes.value : [],
    };
  } else {
    const treatmentRes = validateArm(spec.treatment, 'treatment');
    if (!treatmentRes.ok) return badRequest(treatmentRes.detail);
    treatmentVal = treatmentRes.value;
  }

  return {
    ok: true,
    spec: {
      name,
      weeks,
      calibrationMode,
      seed,
      includeTrajectory,
      includeSectors,
      control: controlRes.value,
      treatment: treatmentVal,
    },
  };
}

function summarizeCity(citySnap) {
  return {
    cpiYoY: citySnap.economy.cpiYoY,
    unemployment: citySnap.economy.unemployment,
    employment: citySnap.economy.employment,
    meanWageMonth: citySnap.economy.meanWageMonth,
    rentIdx: citySnap.economy.rentIdx,
    commRentIdx: citySnap.economy.commRentIdx,
    vacancy: citySnap.economy.vacancy,
    shops: citySnap.economy.shops,
    rate: citySnap.economy.rate,
    sat: citySnap.governance.sat,
    approval: citySnap.governance.approval,
    commuteMin: citySnap.governance.commuteMin,
  };
}

function summarizeNation(natSnap) {
  return {
    cpiYoY: natSnap.economy.cpiYoY,
    unemployment: natSnap.economy.unemployment,
    employment: natSnap.economy.employment,
    meanWageMonth: natSnap.economy.meanWageMonth,
    rentIdx: natSnap.economy.rentIdx,
    commRentIdx: natSnap.economy.commRentIdx,
    rate: natSnap.economy.rate,
    sat: natSnap.governance.sat,
    approval: natSnap.governance.approval,
  };
}

function summarizeOpinion(engine) {
  const mean = {};
  const support = {};
  for (const t of OPINION_TOPICS) {
    mean[t] = r4(Number(engine.opinion?.mean?.[t] ?? 0));
    support[t] = r4(Number(engine.opinion?.support?.[t] ?? 0));
  }
  return { mean, support };
}

function computeOpinionByRole(ctrlEngine, treatEngine) {
  const people = ctrlEngine.opinionCohort?.people || [];
  const out = {};
  for (const role of OPINION_ROLES) {
    const idxs = [];
    for (let i = 0; i < people.length; i++) {
      if (people[i].role === role) idxs.push(i);
    }
    const meanDelta = {};
    for (const t of OPINION_TOPICS) {
      if (!idxs.length) {
        meanDelta[t] = 0;
        continue;
      }
      let sum = 0;
      const cx = ctrlEngine.opinionCohort.x[t];
      const tx = treatEngine.opinionCohort.x[t];
      for (const idx of idxs) sum += tx[idx] - cx[idx];
      meanDelta[t] = r4(sum / idxs.length);
    }
    out[role] = { count: idxs.length, meanDelta };
  }
  return out;
}

function computeUrbanRural(ctrlEngine, treatEngine) {
  const units = ctrlEngine.koreaGov?.units || [];
  const ctrlUnits = ctrlEngine.nationGovEval?.units || [];
  const treatUnits = treatEngine.nationGovEval?.units || [];

  const acc = {
    urban: { count: 0, pop: 0, satDiffPop: 0, appDiffPop: 0 },
    rural: { count: 0, pop: 0, satDiffPop: 0, appDiffPop: 0 },
  };

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const cu = ctrlUnits[i];
    const tu = treatUnits[i];
    if (!u || !cu || !tu) continue;
    const pop = Math.max(0, Number(u.pop) || 0);
    const area = Math.max(0.01, Number(u.area) || 0.01);
    const density = pop / area;
    const bucket = density >= 500 ? acc.urban : acc.rural;
    bucket.count += 1;
    bucket.pop += pop;
    bucket.satDiffPop += pop * (tu.sat - cu.sat);
    bucket.appDiffPop += pop * (tu.approval - cu.approval);
  }

  const finalize = b => ({
    count: b.count,
    pop: Math.round(b.pop),
    satDelta: b.pop > 0 ? r3(b.satDiffPop / b.pop) : 0,
    approvalDelta: b.pop > 0 ? r4(b.appDiffPop / b.pop) : 0,
  });

  const urban = finalize(acc.urban);
  const rural = finalize(acc.rural);
  return {
    urban,
    rural,
    gapRuralMinusUrban: {
      satDelta: r3(rural.satDelta - urban.satDelta),
      approvalDelta: r4(rural.approvalDelta - urban.approvalDelta),
    },
  };
}

function computeSectors(ctrlEngine, treatEngine) {
  const seoulB = ctrlEngine.seoulEcon;
  const natB = ctrlEngine.natEcon;
  const sectors = natB.sectors || seoulB.sectors || [];
  const seoulG = seoulB.gus.length;
  const seoulS = seoulB.sectors.length;
  const natG = natB.gus.length;
  const natS = natB.sectors.length;

  const sumSectorEmp = (st, G, S, s) => {
    let total = 0;
    for (let g = 0; g < G; g++) total += st.E[g * S + s];
    return total;
  };

  const pctDiff = (treatVal, ctrlVal) => {
    if (!Number.isFinite(ctrlVal) || Math.abs(ctrlVal) < 1e-9) return 0;
    return r3(((treatVal - ctrlVal) / ctrlVal) * 100);
  };

  const out = [];
  for (let s = 0; s < sectors.length; s++) {
    const id = sectors[s];
    const si = seoulB.sectors.indexOf(id);
    const ni = natB.sectors.indexOf(id);

    const seoulCtrlEmp = si >= 0 ? sumSectorEmp(ctrlEngine.seoulEconState, seoulG, seoulS, si) : 0;
    const seoulTreatEmp = si >= 0 ? sumSectorEmp(treatEngine.seoulEconState, seoulG, seoulS, si) : 0;
    const natCtrlEmp = ni >= 0 ? sumSectorEmp(ctrlEngine.natEconState, natG, natS, ni) : 0;
    const natTreatEmp = ni >= 0 ? sumSectorEmp(treatEngine.natEconState, natG, natS, ni) : 0;

    const seoulCtrlWage = si >= 0 ? seoulB.w0[si] * ctrlEngine.seoulEconState.w[si] : 0;
    const seoulTreatWage = si >= 0 ? seoulB.w0[si] * treatEngine.seoulEconState.w[si] : 0;
    const natCtrlWage = ni >= 0 ? natB.w0[ni] * ctrlEngine.natEconState.w[ni] : 0;
    const natTreatWage = ni >= 0 ? natB.w0[ni] * treatEngine.natEconState.w[ni] : 0;

    out.push({
      id,
      seoulJobsDeltaPct: pctDiff(seoulTreatEmp, seoulCtrlEmp),
      nationJobsDeltaPct: pctDiff(natTreatEmp, natCtrlEmp),
      seoulWageDeltaPct: pctDiff(seoulTreatWage, seoulCtrlWage),
      nationWageDeltaPct: pctDiff(natTreatWage, natCtrlWage),
    });
  }
  return out;
}

function forkTwin(liveEngine, ckpt, sharedData, anchorsCopy, calibrationMode, seedOverride) {
  const EngineCtor = liveEngine.constructor;
  const twin = new EngineCtor({
    seed: liveEngine.seed,
    data: sharedData,
    anchors: JSON.parse(JSON.stringify(anchorsCopy)),
    anchorsPath: liveEngine.anchorsPath,
  });
  const ok = twin.importCheckpoint(ckpt);
  if (!ok) {
    throw new Error('failed to restore twin from live checkpoint');
  }
  if (calibrationMode === 'off') {
    twin.calibration.enabled = false;
  }
  if (seedOverride !== null) {
    twin.seed = seedOverride;
  }
  return twin;
}

function applyArmSpec(twin, armSpec, armLabel) {
  const hasPolicy =
    Object.hasOwn(armSpec.policy, 'seoul') ||
    Object.hasOwn(armSpec.policy, 'nation') ||
    Object.hasOwn(armSpec.policy, 'economy');
  if (hasPolicy) {
    const res = twin.applyPolicy(armSpec.policy);
    if (!res?.ok) {
      return { ok: false, detail: `${armLabel}.policy rejected: ${res?.error || 'unknown error'}` };
    }
  }
  const shocksApplied = [];
  for (const shk of armSpec.shocks) {
    const res = twin.applyShock(shk);
    if (!res?.ok) {
      return { ok: false, detail: `${armLabel}.shock rejected: ${res?.error || 'unknown error'}` };
    }
    if (res.shock) shocksApplied.push(res.shock);
  }
  return { ok: true, shocksApplied };
}

export function runCounterfactualExperiment(liveEngine, rawSpec = {}) {
  if (!liveEngine || typeof liveEngine.exportCheckpoint !== 'function') {
    return badRequest('liveEngine with exportCheckpoint() is required');
  }
  const validated = validateExperimentSpec(rawSpec);
  if (!validated.ok) return validated;

  const spec = validated.spec;
  const t0 = performance.now();

  // Read-only snapshot of live state; liveEngine is never mutated.
  const ckpt = liveEngine.exportCheckpoint();
  const sharedData = {
    seoulEcon: liveEngine.seoulEcon,
    natEcon: liveEngine.natEcon,
    seoulGov: liveEngine.seoulGov,
    koreaGov: liveEngine.koreaGov,
    ...(liveEngine.demographyData ? { demographyData: liveEngine.demographyData } : {}),
    ...(liveEngine.socialProblemsData ? { socialProblemsData: liveEngine.socialProblemsData } : {}),
    ...(liveEngine.epidemiologyData ? { epidemiologyData: liveEngine.epidemiologyData } : {}),
    ...(liveEngine.climateEnergyData ? { climateEnergyData: liveEngine.climateEnergyData } : {}),
    ...(liveEngine.housingCreditData ? { housingCreditData: liveEngine.housingCreditData } : {}),
    ...(liveEngine.transitLogisticsData ? { transitLogisticsData: liveEngine.transitLogisticsData } : {}),
  };
  const anchorsCopy = JSON.parse(JSON.stringify(liveEngine.anchors));

  const control = forkTwin(liveEngine, ckpt, sharedData, anchorsCopy, spec.calibrationMode, spec.seed);
  const treatment = forkTwin(liveEngine, ckpt, sharedData, anchorsCopy, spec.calibrationMode, spec.seed);

  const startWeek = control.week;
  const startGameDay = control.gameDay;
  const effectiveSeed = control.seed;

  const ctrlApplied = applyArmSpec(control, spec.control, 'control');
  if (!ctrlApplied.ok) return badRequest(ctrlApplied.detail);
  const treatApplied = applyArmSpec(treatment, spec.treatment, 'treatment');
  if (!treatApplied.ok) return badRequest(treatApplied.detail);

  // Reset both twins' pre-horizon opinion cohorts back to the exact checkpoint baseline so
  // asymmetric applyPolicy()/applyShock() setup calls never bias opinion ATE before week 1.
  const resetTwinOpinion = twin => {
    if (ckpt?.opinionX && twin.opinionCohort?.x) {
      for (const topic of OPINION_TOPICS) {
        if (Array.isArray(ckpt.opinionX[topic])) {
          twin.opinionCohort.x[topic] = ckpt.opinionX[topic].slice();
        }
      }
      if (typeof twin._summarizeOpinion === 'function') {
        twin.opinion = twin._summarizeOpinion();
      }
    }
  };
  resetTwinOpinion(control);
  resetTwinOpinion(treatment);

  const trajectory = [];
  for (let offsetWeek = 1; offsetWeek <= spec.weeks; offsetWeek++) {
    control.stepWeek(1);
    treatment.stepWeek(1);

    if (spec.includeTrajectory) {
      const cCity = control.getCitySnapshot();
      const tCity = treatment.getCitySnapshot();
      const cNat = control.getNationSnapshot();
      const tNat = treatment.getNationSnapshot();
      trajectory.push({
        offsetWeek,
        week: control.week,
        gameDay: control.gameDay,
        seoulCpiYoYDelta: r2(tCity.economy.cpiYoY - cCity.economy.cpiYoY),
        nationCpiYoYDelta: r2(tNat.economy.cpiYoY - cNat.economy.cpiYoY),
        seoulUnempDelta: r2(tCity.economy.unemployment - cCity.economy.unemployment),
        nationUnempDelta: r2(tNat.economy.unemployment - cNat.economy.unemployment),
        seoulSatDelta: r2(tCity.governance.sat - cCity.governance.sat),
        nationSatDelta: r2(tNat.governance.sat - cNat.governance.sat),
        seoulApprovalDelta: r4(tCity.governance.approval - cCity.governance.approval),
        nationApprovalDelta: r4(tNat.governance.approval - cNat.governance.approval),
      });
    }
  }

  const ctrlCitySnap = control.getCitySnapshot();
  const treatCitySnap = treatment.getCitySnapshot();
  const ctrlNatSnap = control.getNationSnapshot();
  const treatNatSnap = treatment.getNationSnapshot();

  const ctrlCity = summarizeCity(ctrlCitySnap);
  const treatCity = summarizeCity(treatCitySnap);
  const ctrlNat = summarizeNation(ctrlNatSnap);
  const treatNat = summarizeNation(treatNatSnap);
  const ctrlOp = summarizeOpinion(control);
  const treatOp = summarizeOpinion(treatment);

  const seoulEmpPct = ctrlCity.employment > 0
    ? r3(((treatCity.employment - ctrlCity.employment) / ctrlCity.employment) * 100)
    : 0;
  const natEmpPct = ctrlNat.employment > 0
    ? r3(((treatNat.employment - ctrlNat.employment) / ctrlNat.employment) * 100)
    : 0;

  const ctrlDemoSnap = typeof control.getDemographySnapshot === 'function' ? control.getDemographySnapshot() : null;
  const treatDemoSnap = typeof treatment.getDemographySnapshot === 'function' ? treatment.getDemographySnapshot() : null;
  const summarizeDemo = d => (d ? {
    nationalTfr: d.nationalTfr,
    seoulTfr: d.seoulTfr,
    age65SharePct: d.age65SharePct,
    sigunguAge65SharePct: d.sigunguAge65SharePct,
    extinctionRiskUnits: d.extinctionRisk?.riskUnits ?? 0,
    highRiskUnits: d.extinctionRisk?.highRiskUnits ?? 0,
    meanRiskIndex: d.extinctionRisk?.meanRiskIndex ?? 0,
    nonCapitalMeanRiskIndex: d.extinctionRisk?.nonCapitalMeanRiskIndex ?? 0,
    youthRetentionIndex: d.youthRetentionIndex,
  } : null);
  const ctrlDemo = summarizeDemo(ctrlDemoSnap);
  const treatDemo = summarizeDemo(treatDemoSnap);

  const ctrlSocialSnap = typeof control.getSocialProblemsSnapshot === 'function' ? control.getSocialProblemsSnapshot() : null;
  const treatSocialSnap = typeof treatment.getSocialProblemsSnapshot === 'function' ? treatment.getSocialProblemsSnapshot() : null;
  const summarizeSocial = s => (s && s.domains ? {
    vulnerabilityIndex: s.vulnerabilityIndex,
    emsArrivalMin: s.domains.ems?.arrivalMeanMin ?? 0,
    emsSurvivalPct: s.domains.ems?.survivalPct ?? 0,
    heatUncovered: s.domains.heat?.uncovered ?? 0,
    heatNightUncovered: s.domains.heat?.uncoveredNight ?? 0,
    isoSimNoTieRate: s.domains.lonely?.simNoTieRate1Week ?? 0,
    isoSurveyEqRate: s.domains.lonely?.surveyEquivalentIsolationRate ?? 0,
    isoSurveyEqSeniors: s.domains.lonely?.surveyEquivalentIsolatedSeniors ?? 0,
    kidsUncovered: s.domains.kids?.uncovered ?? 0,
    careShortChildren: s.domains.care?.shortChildren ?? 0,
    commuteMeanMin: s.domains.commute?.meanMin ?? 0,
    commuteOver60Share: s.domains.commute?.over60Share ?? 0,
    floodWeakFar: s.domains.flood?.weakFar ?? 0,
  } : null);
  const ctrlSocial = summarizeSocial(ctrlSocialSnap);
  const treatSocial = summarizeSocial(treatSocialSnap);

  const ctrlEpiSnap = typeof control.getEpidemiologySnapshot === 'function' ? control.getEpidemiologySnapshot() : null;
  const treatEpiSnap = typeof treatment.getEpidemiologySnapshot === 'function' ? treatment.getEpidemiologySnapshot() : null;
  const summarizeEpi = e => {
    if (!e || !e.seoul || !e.nation) return null;
    let maxPeakIli = e.seoul.iliPer1000 ?? 0;
    if (Array.isArray(e.districts)) {
      for (let i = 0; i < e.districts.length; i++) {
        const pk = e.districts[i]?.peakIli;
        if (typeof pk === 'number' && Number.isFinite(pk) && pk > maxPeakIli) {
          maxPeakIli = pk;
        }
      }
    }
    return {
      seoulReff: e.seoul.rEff ?? 0,
      seoulIliPer1000: e.seoul.iliPer1000 ?? 0,
      seoulPeakIliPer1000: maxPeakIli,
      seoulActiveContactsPerDay: e.seoul.activeContactsPerDay ?? 0,
      seoulVaccinatedSharePct: e.seoul.vaccinatedSharePct ?? 0,
      seoulErSurgeUtilizationPct: e.seoul.erSurgeUtilizationPct ?? 0,
      seoulAbsenteeismSharePct: e.seoul.absenteeismSharePct ?? 0,
      seoulHeatIllnessIndex: e.seoul.heatIllnessIndex ?? 0,
      seoulColdIllnessIndex: e.seoul.coldIllnessIndex ?? 0,
      seoulTempIllnessIndex: e.seoul.temperatureIllnessIndex ?? 0,
      nationReff: e.nation.rEff ?? 0,
      nationIliPer1000: e.nation.iliPer1000 ?? 0,
      nationErSurgeUtilizationPct: e.nation.erSurgeUtilizationPct ?? 0,
      nationAbsenteeismSharePct: e.nation.absenteeismSharePct ?? 0,
    };
  };
  const ctrlEpi = summarizeEpi(ctrlEpiSnap);
  const treatEpi = summarizeEpi(treatEpiSnap);

  const ctrlClimateSnap = typeof control.getClimateEnergySnapshot === 'function' ? control.getClimateEnergySnapshot() : null;
  const treatClimateSnap = typeof treatment.getClimateEnergySnapshot === 'function' ? treatment.getClimateEnergySnapshot() : null;
  const summarizeClimate = c => (c && c.seoul && c.grid && c.nation ? {
    seoulUhiMeanAnomalyC: c.seoul.uhiMeanAnomalyC ?? 0,
    seoulUhiMaxAnomalyC: c.seoul.uhiMaxAnomalyC ?? 0,
    seoulPm25UgM3: c.seoul.pm25UgM3 ?? 0,
    seoulOutdoorActivityModifier: c.seoul.outdoorActivityModifier ?? 1,
    seoulHeatStressIndex: c.seoul.heatStressIndex ?? 0,
    seoulColdStressIndex: c.seoul.coldStressIndex ?? 0,
    nationPm25UgM3: c.nation.pm25UgM3 ?? 0,
    gridPeakLoadGw: c.grid.peakLoadGw ?? 0,
    gridSupplyCapacityGw: c.grid.supplyCapacityGw ?? 0,
    gridReserveGw: c.grid.reserveGw ?? 0,
    gridReserveMarginPct: c.grid.reserveMarginPct ?? 0,
    renewableSharePct: c.grid.renewableSharePct ?? 0,
    storageSharePct: c.grid.storageSharePct ?? 0,
    carbonIntensityGPerKwh: c.grid.carbonIntensityGPerKwh ?? 0,
    carbonIntensityIndex: c.grid.carbonIntensityIndex ?? 0,
  } : null);
  const ctrlClimate = summarizeClimate(ctrlClimateSnap);
  const treatClimate = summarizeClimate(treatClimateSnap);

  const ctrlHousingSnap = typeof control.getHousingCreditSnapshot === 'function' ? control.getHousingCreditSnapshot() : null;
  const treatHousingSnap = typeof treatment.getHousingCreditSnapshot === 'function' ? treatment.getHousingCreditSnapshot() : null;
  const summarizeHousing = h => (h && h.seoul && h.nation ? {
    seoulJeonseIdx: h.seoul.jeonseIdx ?? 1,
    seoulWolseIdx: h.seoul.wolseIdx ?? 1,
    seoulDivergencePp: h.seoul.divergencePp ?? 0,
    seoulConversionRatePct: h.seoul.conversionRatePct ?? 0,
    seoulWolseSharePct: h.seoul.wolseSharePct ?? 0,
    seoulDsrStressPct: h.seoul.dsrStressPct ?? 0,
    seoulHighDsrSharePct: h.seoul.highDsrSharePct ?? 0,
    seoulYouthRirPct: h.seoul.youthRirPct ?? 0,
    seoulOneRoomWolseKrw: h.seoul.oneRoomWolseKrw ?? 0,
    nationJeonseIdx: h.nation.jeonseIdx ?? 1,
    nationWolseIdx: h.nation.wolseIdx ?? 1,
    nationDivergencePp: h.nation.divergencePp ?? 0,
    nationConversionRatePct: h.nation.conversionRatePct ?? 0,
    nationWolseSharePct: h.nation.wolseSharePct ?? 0,
    nationDsrStressPct: h.nation.dsrStressPct ?? 0,
    nationHighDsrSharePct: h.nation.highDsrSharePct ?? 0,
    nationYouthRirPct: h.nation.youthRirPct ?? 0,
    seoulNonCapitalRirGapPp: h.nation.seoulNonCapitalRirGapPp ?? 0,
  } : null);
  const ctrlHousing = summarizeHousing(ctrlHousingSnap);
  const treatHousing = summarizeHousing(treatHousingSnap);

  const ctrlTransitSnap = typeof control.getTransitLogisticsSnapshot === 'function' ? control.getTransitLogisticsSnapshot() : null;
  const treatTransitSnap = typeof treatment.getTransitLogisticsSnapshot === 'function' ? treatment.getTransitLogisticsSnapshot() : null;
  const summarizeTransit = t => (t && t.seoul && t.ports && t.rail && t.supplyChain ? {
    seoulPeakSubwayCrowdingPct: t.seoul.peakSubwayCrowdingPct ?? 0,
    seoulBusCrowdingPct: t.seoul.busCrowdingPct ?? 0,
    seoulTransitDelayMin: t.seoul.transitDelayMin ?? 0,
    portThroughputIndex: t.ports.throughputIndex ?? 100,
    portDwellDays: t.ports.dwellDays ?? 0,
    ktxReliabilityPct: t.rail.ktxReliabilityPct ?? 0,
    ktxDelayMin: t.rail.ktxDelayMin ?? 0,
    supplyChainResilienceIndex: t.supplyChain.resilienceIndex ?? 0,
    freightCostIndex: t.supplyChain.freightCostIndex ?? 100,
    backlogIndex: t.supplyChain.backlogIndex ?? 0,
  } : null);
  const ctrlTransit = summarizeTransit(ctrlTransitSnap);
  const treatTransit = summarizeTransit(treatTransitSnap);

  const ate = {
    seoul: {
      cpiYoY: r2(treatCity.cpiYoY - ctrlCity.cpiYoY),
      unemployment: r2(treatCity.unemployment - ctrlCity.unemployment),
      employment: cleanZero(Math.round(treatCity.employment - ctrlCity.employment)),
      employmentPct: seoulEmpPct,
      meanWageMonth: cleanZero(Math.round(treatCity.meanWageMonth - ctrlCity.meanWageMonth)),
      rentIdx: r4(treatCity.rentIdx - ctrlCity.rentIdx),
      commRentIdx: r4(treatCity.commRentIdx - ctrlCity.commRentIdx),
      vacancy: r2(treatCity.vacancy - ctrlCity.vacancy),
      shops: cleanZero(Math.round(treatCity.shops - ctrlCity.shops)),
      rate: r2(treatCity.rate - ctrlCity.rate),
      sat: r2(treatCity.sat - ctrlCity.sat),
      approval: r4(treatCity.approval - ctrlCity.approval),
      commuteMin: r2(treatCity.commuteMin - ctrlCity.commuteMin),
    },
    nation: {
      cpiYoY: r2(treatNat.cpiYoY - ctrlNat.cpiYoY),
      unemployment: r2(treatNat.unemployment - ctrlNat.unemployment),
      employment: cleanZero(Math.round(treatNat.employment - ctrlNat.employment)),
      employmentPct: natEmpPct,
      meanWageMonth: cleanZero(Math.round(treatNat.meanWageMonth - ctrlNat.meanWageMonth)),
      rentIdx: r4(treatNat.rentIdx - ctrlNat.rentIdx),
      commRentIdx: r4(treatNat.commRentIdx - ctrlNat.commRentIdx),
      rate: r2(treatNat.rate - ctrlNat.rate),
      sat: r2(treatNat.sat - ctrlNat.sat),
      approval: r4(treatNat.approval - ctrlNat.approval),
    },
    opinion: {
      mean: Object.fromEntries(OPINION_TOPICS.map(t => [t, r4(treatOp.mean[t] - ctrlOp.mean[t])])),
      support: Object.fromEntries(OPINION_TOPICS.map(t => [t, r4(treatOp.support[t] - ctrlOp.support[t])])),
    },
    ...(ctrlDemo && treatDemo ? {
      demography: {
        nationalTfr: r4(treatDemo.nationalTfr - ctrlDemo.nationalTfr),
        seoulTfr: r4(treatDemo.seoulTfr - ctrlDemo.seoulTfr),
        age65SharePct: r3(treatDemo.age65SharePct - ctrlDemo.age65SharePct),
        sigunguAge65SharePct: r3(treatDemo.sigunguAge65SharePct - ctrlDemo.sigunguAge65SharePct),
        extinctionRiskUnits: cleanZero(Math.round(treatDemo.extinctionRiskUnits - ctrlDemo.extinctionRiskUnits)),
        highRiskUnits: cleanZero(Math.round(treatDemo.highRiskUnits - ctrlDemo.highRiskUnits)),
        meanRiskIndex: r4(treatDemo.meanRiskIndex - ctrlDemo.meanRiskIndex),
        nonCapitalMeanRiskIndex: r4(treatDemo.nonCapitalMeanRiskIndex - ctrlDemo.nonCapitalMeanRiskIndex),
        youthRetentionIndex: r4(treatDemo.youthRetentionIndex - ctrlDemo.youthRetentionIndex),
      },
    } : {}),
    ...(ctrlSocial && treatSocial ? {
      socialProblems: {
        vulnerabilityIndex: r2(treatSocial.vulnerabilityIndex - ctrlSocial.vulnerabilityIndex),
        emsArrivalMin: r2(treatSocial.emsArrivalMin - ctrlSocial.emsArrivalMin),
        emsSurvivalPct: r2(treatSocial.emsSurvivalPct - ctrlSocial.emsSurvivalPct),
        heatUncovered: cleanZero(Math.round(treatSocial.heatUncovered - ctrlSocial.heatUncovered)),
        heatNightUncovered: cleanZero(Math.round(treatSocial.heatNightUncovered - ctrlSocial.heatNightUncovered)),
        isoSimNoTieRate: r4(treatSocial.isoSimNoTieRate - ctrlSocial.isoSimNoTieRate),
        isoSurveyEqRate: r4(treatSocial.isoSurveyEqRate - ctrlSocial.isoSurveyEqRate),
        isoSurveyEqSeniors: cleanZero(Math.round(treatSocial.isoSurveyEqSeniors - ctrlSocial.isoSurveyEqSeniors)),
        kidsUncovered: cleanZero(Math.round(treatSocial.kidsUncovered - ctrlSocial.kidsUncovered)),
        careShortChildren: cleanZero(Math.round(treatSocial.careShortChildren - ctrlSocial.careShortChildren)),
        commuteMeanMin: r2(treatSocial.commuteMeanMin - ctrlSocial.commuteMeanMin),
        commuteOver60Share: r4(treatSocial.commuteOver60Share - ctrlSocial.commuteOver60Share),
        floodWeakFar: cleanZero(Math.round(treatSocial.floodWeakFar - ctrlSocial.floodWeakFar)),
      },
    } : {}),
    ...(ctrlEpi && treatEpi ? {
      epidemiology: {
        seoulReff: r3(treatEpi.seoulReff - ctrlEpi.seoulReff),
        seoulIliPer1000: r2(treatEpi.seoulIliPer1000 - ctrlEpi.seoulIliPer1000),
        seoulPeakIliPer1000: r2(treatEpi.seoulPeakIliPer1000 - ctrlEpi.seoulPeakIliPer1000),
        seoulActiveContactsPerDay: r3(treatEpi.seoulActiveContactsPerDay - ctrlEpi.seoulActiveContactsPerDay),
        seoulVaccinatedSharePct: r2(treatEpi.seoulVaccinatedSharePct - ctrlEpi.seoulVaccinatedSharePct),
        seoulErSurgeUtilizationPct: r2(treatEpi.seoulErSurgeUtilizationPct - ctrlEpi.seoulErSurgeUtilizationPct),
        seoulAbsenteeismSharePct: r2(treatEpi.seoulAbsenteeismSharePct - ctrlEpi.seoulAbsenteeismSharePct),
        seoulHeatIllnessIndex: r2(treatEpi.seoulHeatIllnessIndex - ctrlEpi.seoulHeatIllnessIndex),
        seoulColdIllnessIndex: r2(treatEpi.seoulColdIllnessIndex - ctrlEpi.seoulColdIllnessIndex),
        seoulTempIllnessIndex: r2(treatEpi.seoulTempIllnessIndex - ctrlEpi.seoulTempIllnessIndex),
        nationReff: r3(treatEpi.nationReff - ctrlEpi.nationReff),
        nationIliPer1000: r2(treatEpi.nationIliPer1000 - ctrlEpi.nationIliPer1000),
        nationErSurgeUtilizationPct: r2(treatEpi.nationErSurgeUtilizationPct - ctrlEpi.nationErSurgeUtilizationPct),
        nationAbsenteeismSharePct: r2(treatEpi.nationAbsenteeismSharePct - ctrlEpi.nationAbsenteeismSharePct),
      },
    } : {}),
    ...(ctrlClimate && treatClimate ? {
      climateEnergy: {
        seoulUhiMeanAnomalyC: r3(treatClimate.seoulUhiMeanAnomalyC - ctrlClimate.seoulUhiMeanAnomalyC),
        seoulUhiMaxAnomalyC: r3(treatClimate.seoulUhiMaxAnomalyC - ctrlClimate.seoulUhiMaxAnomalyC),
        seoulPm25UgM3: r2(treatClimate.seoulPm25UgM3 - ctrlClimate.seoulPm25UgM3),
        seoulOutdoorActivityModifier: r4(treatClimate.seoulOutdoorActivityModifier - ctrlClimate.seoulOutdoorActivityModifier),
        seoulHeatStressIndex: r2(treatClimate.seoulHeatStressIndex - ctrlClimate.seoulHeatStressIndex),
        seoulColdStressIndex: r2(treatClimate.seoulColdStressIndex - ctrlClimate.seoulColdStressIndex),
        nationPm25UgM3: r2(treatClimate.nationPm25UgM3 - ctrlClimate.nationPm25UgM3),
        gridPeakLoadGw: r2(treatClimate.gridPeakLoadGw - ctrlClimate.gridPeakLoadGw),
        gridSupplyCapacityGw: r2(treatClimate.gridSupplyCapacityGw - ctrlClimate.gridSupplyCapacityGw),
        gridReserveGw: r2(treatClimate.gridReserveGw - ctrlClimate.gridReserveGw),
        gridReserveMarginPct: r2(treatClimate.gridReserveMarginPct - ctrlClimate.gridReserveMarginPct),
        renewableSharePct: r2(treatClimate.renewableSharePct - ctrlClimate.renewableSharePct),
        storageSharePct: r2(treatClimate.storageSharePct - ctrlClimate.storageSharePct),
        carbonIntensityGPerKwh: r1(treatClimate.carbonIntensityGPerKwh - ctrlClimate.carbonIntensityGPerKwh),
        carbonIntensityIndex: r2(treatClimate.carbonIntensityIndex - ctrlClimate.carbonIntensityIndex),
      },
    } : {}),
    ...(ctrlHousing && treatHousing ? {
      housingCredit: {
        seoulJeonseIdx: r4(treatHousing.seoulJeonseIdx - ctrlHousing.seoulJeonseIdx),
        seoulWolseIdx: r4(treatHousing.seoulWolseIdx - ctrlHousing.seoulWolseIdx),
        seoulDivergencePp: r2(treatHousing.seoulDivergencePp - ctrlHousing.seoulDivergencePp),
        seoulConversionRatePct: r2(treatHousing.seoulConversionRatePct - ctrlHousing.seoulConversionRatePct),
        seoulWolseSharePct: r2(treatHousing.seoulWolseSharePct - ctrlHousing.seoulWolseSharePct),
        seoulDsrStressPct: r2(treatHousing.seoulDsrStressPct - ctrlHousing.seoulDsrStressPct),
        seoulHighDsrSharePct: r2(treatHousing.seoulHighDsrSharePct - ctrlHousing.seoulHighDsrSharePct),
        seoulYouthRirPct: r2(treatHousing.seoulYouthRirPct - ctrlHousing.seoulYouthRirPct),
        seoulOneRoomWolseKrw: cleanZero(Math.round(treatHousing.seoulOneRoomWolseKrw - ctrlHousing.seoulOneRoomWolseKrw)),
        nationJeonseIdx: r4(treatHousing.nationJeonseIdx - ctrlHousing.nationJeonseIdx),
        nationWolseIdx: r4(treatHousing.nationWolseIdx - ctrlHousing.nationWolseIdx),
        nationDivergencePp: r2(treatHousing.nationDivergencePp - ctrlHousing.nationDivergencePp),
        nationConversionRatePct: r2(treatHousing.nationConversionRatePct - ctrlHousing.nationConversionRatePct),
        nationWolseSharePct: r2(treatHousing.nationWolseSharePct - ctrlHousing.nationWolseSharePct),
        nationDsrStressPct: r2(treatHousing.nationDsrStressPct - ctrlHousing.nationDsrStressPct),
        nationHighDsrSharePct: r2(treatHousing.nationHighDsrSharePct - ctrlHousing.nationHighDsrSharePct),
        nationYouthRirPct: r2(treatHousing.nationYouthRirPct - ctrlHousing.nationYouthRirPct),
        seoulNonCapitalRirGapPp: r2(treatHousing.seoulNonCapitalRirGapPp - ctrlHousing.seoulNonCapitalRirGapPp),
      },
    } : {}),
    ...(ctrlTransit && treatTransit ? {
      transitLogistics: {
        seoulPeakSubwayCrowdingPct: r2(treatTransit.seoulPeakSubwayCrowdingPct - ctrlTransit.seoulPeakSubwayCrowdingPct),
        seoulBusCrowdingPct: r2(treatTransit.seoulBusCrowdingPct - ctrlTransit.seoulBusCrowdingPct),
        seoulTransitDelayMin: r2(treatTransit.seoulTransitDelayMin - ctrlTransit.seoulTransitDelayMin),
        portThroughputIndex: r2(treatTransit.portThroughputIndex - ctrlTransit.portThroughputIndex),
        portDwellDays: r2(treatTransit.portDwellDays - ctrlTransit.portDwellDays),
        ktxReliabilityPct: r2(treatTransit.ktxReliabilityPct - ctrlTransit.ktxReliabilityPct),
        ktxDelayMin: r2(treatTransit.ktxDelayMin - ctrlTransit.ktxDelayMin),
        supplyChainResilienceIndex: r2(treatTransit.supplyChainResilienceIndex - ctrlTransit.supplyChainResilienceIndex),
        freightCostIndex: r2(treatTransit.freightCostIndex - ctrlTransit.freightCostIndex),
        backlogIndex: r2(treatTransit.backlogIndex - ctrlTransit.backlogIndex),
      },
    } : {}),
  };

  // Seoul 25-gu ATE
  const seoulGuAte = ctrlCitySnap.districts.map((cg, i) => {
    const tg = treatCitySnap.districts[i];
    return {
      code: cg.code,
      name: cg.name,
      controlSat: cg.sat,
      treatmentSat: tg.sat,
      satDelta: r2(tg.sat - cg.sat),
      approvalDelta: r4(tg.approval - cg.approval),
      oneRoomMonthDelta: cleanZero(Math.round(tg.oneRoomMonth - cg.oneRoomMonth)),
      shopRentMonthDelta: cleanZero(Math.round(tg.shopRentMonth - cg.shopRentMonth)),
      shopsDelta: cleanZero(Math.round(tg.shops - cg.shops)),
      maxLoadDelta: r3(tg.maxLoad - cg.maxLoad),
    };
  });

  const guByGain = seoulGuAte.slice().sort((a, b) => b.satDelta - a.satDelta || a.code.localeCompare(b.code));
  const guByLoss = seoulGuAte.slice().sort((a, b) => a.satDelta - b.satDelta || a.code.localeCompare(b.code));
  const guSatSum = seoulGuAte.reduce((a, g) => a + g.satDelta, 0);
  const guMaxSat = guByGain[0]?.satDelta ?? 0;
  const guMinSat = guByLoss[0]?.satDelta ?? 0;

  const seoulGuSummary = {
    count: seoulGuAte.length,
    meanSatDelta: seoulGuAte.length ? r3(guSatSum / seoulGuAte.length) : 0,
    minSatDelta: guMinSat,
    maxSatDelta: guMaxSat,
    spreadSatDelta: r3(guMaxSat - guMinSat),
    topGainers: guByGain.slice(0, 3).map(g => ({ code: g.code, name: g.name, satDelta: g.satDelta })),
    topLosers: guByLoss.slice(0, 3).map(g => ({ code: g.code, name: g.name, satDelta: g.satDelta })),
  };

  // Korea 17-sido ATE
  const sidoAte = ctrlNatSnap.sido.map((cs, i) => {
    const ts = treatNatSnap.sido[i];
    return {
      short: cs.short,
      name: cs.name,
      nameEn: cs.nameEn,
      pop: cs.pop,
      controlSat: cs.sat,
      treatmentSat: ts.sat,
      satDelta: r2(ts.sat - cs.sat),
      approvalDelta: r4(ts.approval - cs.approval),
      jobsChangePctDelta: r3(ts.jobsChangePct - cs.jobsChangePct),
      employmentDelta: cleanZero(Math.round(ts.employment - cs.employment)),
    };
  });

  const sidoByGain = sidoAte.slice().sort((a, b) => b.satDelta - a.satDelta || a.short.localeCompare(b.short));
  const sidoByLoss = sidoAte.slice().sort((a, b) => a.satDelta - b.satDelta || a.short.localeCompare(b.short));
  const totalPop = sidoAte.reduce((a, s) => a + Math.max(0, s.pop), 0);
  const popWeightedSatDelta = totalPop > 0
    ? r3(sidoAte.reduce((a, s) => a + Math.max(0, s.pop) * s.satDelta, 0) / totalPop)
    : 0;
  const sidoMaxSat = sidoByGain[0]?.satDelta ?? 0;
  const sidoMinSat = sidoByLoss[0]?.satDelta ?? 0;

  const sidoSummary = {
    count: sidoAte.length,
    popWeightedSatDelta,
    minSatDelta: sidoMinSat,
    maxSatDelta: sidoMaxSat,
    spreadSatDelta: r3(sidoMaxSat - sidoMinSat),
    topGainers: sidoByGain.slice(0, 3).map(s => ({ short: s.short, name: s.name, satDelta: s.satDelta })),
    topLosers: sidoByLoss.slice(0, 3).map(s => ({ short: s.short, name: s.name, satDelta: s.satDelta })),
  };

  // Subgroups: 7 Seoul demographics
  const ctrlGroups = control.seoulGovEval?.city?.groups || [];
  const treatGroups = treatment.seoulGovEval?.city?.groups || [];
  const seoulDemographics = govModel.GROUPS.map(([id, labelKo], idx) => {
    const cSat = Number.isFinite(ctrlGroups[idx]) ? ctrlGroups[idx] : ctrlCity.sat;
    const tSat = Number.isFinite(treatGroups[idx]) ? treatGroups[idx] : treatCity.sat;
    return {
      id,
      labelKo,
      controlSat: r1(cSat),
      treatmentSat: r1(tSat),
      satDelta: r2(tSat - cSat),
    };
  });
  const demoByGain = seoulDemographics.slice().sort((a, b) => b.satDelta - a.satDelta || a.id.localeCompare(b.id));
  const demoByLoss = seoulDemographics.slice().sort((a, b) => a.satDelta - b.satDelta || a.id.localeCompare(b.id));
  const maxDemo = demoByGain[0]?.satDelta ?? 0;
  const minDemo = demoByLoss[0]?.satDelta ?? 0;
  const seoulDemographicsSpread = {
    maxDelta: maxDemo,
    minDelta: minDemo,
    range: r2(maxDemo - minDemo),
    topWinner: demoByGain[0]?.id || null,
    topLoser: demoByLoss[0]?.id || null,
  };

  // Subgroups: Capital vs Non-Capital
  const aggRegionTier = pred => {
    const matched = sidoAte.filter(pred);
    const pop = matched.reduce((a, s) => a + Math.max(0, s.pop), 0);
    const satDelta = pop > 0 ? r3(matched.reduce((a, s) => a + Math.max(0, s.pop) * s.satDelta, 0) / pop) : 0;
    const approvalDelta = pop > 0 ? r4(matched.reduce((a, s) => a + Math.max(0, s.pop) * s.approvalDelta, 0) / pop) : 0;
    const employmentDelta = cleanZero(matched.reduce((a, s) => a + s.employmentDelta, 0));
    const jobsChangePctDelta = pop > 0 ? r3(matched.reduce((a, s) => a + Math.max(0, s.pop) * s.jobsChangePctDelta, 0) / pop) : 0;
    return {
      sidos: matched.map(s => s.short),
      pop: Math.round(pop),
      satDelta,
      approvalDelta,
      employmentDelta,
      jobsChangePctDelta,
    };
  };
  const capital = aggRegionTier(s => CAPITAL_SIDOS.has(s.short));
  const nonCapital = aggRegionTier(s => !CAPITAL_SIDOS.has(s.short));
  const regionTier = {
    capital,
    nonCapital,
    gapNonCapitalMinusCapital: {
      satDelta: r3(nonCapital.satDelta - capital.satDelta),
      approvalDelta: r4(nonCapital.approvalDelta - capital.approvalDelta),
      jobsChangePctDelta: r3(nonCapital.jobsChangePctDelta - capital.jobsChangePctDelta),
    },
  };

  // Subgroups: Urban vs Rural (228 sigungu)
  const urbanRural = computeUrbanRural(control, treatment);

  // Subgroups: Opinion by role
  const opinionByRole = computeOpinionByRole(control, treatment);

  // Subgroups: 16 economy sectors
  const subgroups = {
    seoulDemographics,
    seoulDemographicsSpread,
    regionTier,
    urbanRural,
    opinionByRole,
  };
  if (spec.includeSectors) {
    subgroups.sectors = computeSectors(control, treatment);
  }

  const hashInput = JSON.stringify({
    seed: effectiveSeed,
    startWeek,
    startGameDay,
    weeks: spec.weeks,
    calibrationMode: spec.calibrationMode,
    control: spec.control,
    treatment: spec.treatment,
  });
  const shortHash = crypto.createHash('sha256').update(hashInput).digest('hex').slice(0, 12);
  const experimentId = `exp-w${startWeek}-${spec.weeks}w-${shortHash}`;

  const durationMs = r2(performance.now() - t0);

  const result = {
    ok: true,
    experimentId,
    name: spec.name,
    seed: effectiveSeed,
    startWeek,
    startGameDay,
    endWeek: control.week,
    endGameDay: control.gameDay,
    weeks: spec.weeks,
    calibrationMode: spec.calibrationMode,
    matchedRng: true,
    liveMutated: false,
    durationMs,
    control: {
      policy: {
        seoul: ctrlCitySnap.policy,
        nation: ctrlNatSnap.policy,
        economy: { ...control.econPolicy },
      },
      shocksApplied: ctrlApplied.shocksApplied,
      finalCity: ctrlCity,
      finalNation: ctrlNat,
      finalOpinion: ctrlOp,
      ...(ctrlDemo ? { finalDemography: ctrlDemo } : {}),
      ...(ctrlSocial ? { finalSocialProblems: ctrlSocial } : {}),
      ...(ctrlEpi ? { finalEpidemiology: ctrlEpi } : {}),
      ...(ctrlClimate ? { finalClimateEnergy: ctrlClimate } : {}),
      ...(ctrlHousing ? { finalHousingCredit: ctrlHousing } : {}),
      ...(ctrlTransit ? { finalTransitLogistics: ctrlTransit } : {}),
    },
    treatment: {
      policy: {
        seoul: treatCitySnap.policy,
        nation: treatNatSnap.policy,
        economy: { ...treatment.econPolicy },
      },
      shocksApplied: treatApplied.shocksApplied,
      finalCity: treatCity,
      finalNation: treatNat,
      finalOpinion: treatOp,
      ...(treatDemo ? { finalDemography: treatDemo } : {}),
      ...(treatSocial ? { finalSocialProblems: treatSocial } : {}),
      ...(treatEpi ? { finalEpidemiology: treatEpi } : {}),
      ...(treatClimate ? { finalClimateEnergy: treatClimate } : {}),
      ...(treatHousing ? { finalHousingCredit: treatHousing } : {}),
      ...(treatTransit ? { finalTransitLogistics: treatTransit } : {}),
    },
    ate,
    seoulGuAte,
    seoulGuSummary,
    sidoAte,
    sidoSummary,
    subgroups,
    estimated: true,
    disclaimer: EXPERIMENT_DISCLAIMER,
  };

  if (spec.includeTrajectory) {
    result.trajectory = trajectory;
  }

  return result;
}

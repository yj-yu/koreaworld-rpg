#!/usr/bin/env node
// EASE (Sarangi et al. 2026) and Li & Tao (2026) Multi-Seed Mechanism Ablation Matrix
// + Zero-Leakage Rolling Walk-Forward Out-of-Sample Calibration Skill Benchmark.
//
// Pure Node 22 ESM, zero external npm dependencies, zero browser client impact.
// Strictly separates published Korean public statistics (measured: true) from
// synthetic simulation model outputs (estimated: true).
//
// Usage:
//   node scripts/bench-ablation-ease.mjs --seeds 2026,2027,2028 --weeks 24 --minds 120 --horizon 4 --json

import crypto from 'node:crypto';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as econ from '../public/economy/econ-core.js';
import { MacroEngine, loadDefaultMacroData } from '../research/seoulsim/macro-service.mjs';
import { loadKoreanAnchors } from '../research/seoulsim/korean-calibrator.mjs';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import { TOPIC_IDS, SON_2025_CONTACT_TARGETS } from '../research/seoulsim/society/social-loop.mjs';

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(MODULE_DIR, '..');

export const EASE_BENCH_VERSION = '1.0.0';
export const DEFAULT_SEEDS = Object.freeze([2026, 2027, 2028]);
export const ABLATION_ARMS = Object.freeze([
  'full_stack',
  'no_kalman',
  'no_variance_floor',
  'no_contact_calib',
  'no_dialogue_or_norms',
  'no_reflection_tree',
]);

export const EASE_DISCLAIMER =
  'All ablation and walk-forward metrics are synthetic simulation model estimates (estimated: true) on a reproducible drifted benchmark scenario. Walk-forward skill measures out-of-sample anchor tracking under synthetic drift, not real-world macroeconomic forecasting or live census measurement.';

const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

const ARM_SPECS = Object.freeze({
  full_stack: Object.freeze({
    arm: 'full_stack',
    ablatedMechanism: 'none',
    kalman: true,
    varianceFloor: true,
    contactCalib: true,
    dialogueOrNorms: true,
    reflectionTree: true,
  }),
  no_kalman: Object.freeze({
    arm: 'no_kalman',
    ablatedMechanism: 'macro_kalman_assimilation',
    kalman: false,
    varianceFloor: true,
    contactCalib: true,
    dialogueOrNorms: true,
    reflectionTree: true,
  }),
  no_variance_floor: Object.freeze({
    arm: 'no_variance_floor',
    ablatedMechanism: 'mind_per_topic_variance_floor',
    kalman: true,
    varianceFloor: false,
    contactCalib: true,
    dialogueOrNorms: true,
    reflectionTree: true,
  }),
  no_contact_calib: Object.freeze({
    arm: 'no_contact_calib',
    ablatedMechanism: 'son2025_5layer_contact_calibration',
    kalman: true,
    varianceFloor: true,
    contactCalib: false,
    dialogueOrNorms: true,
    reflectionTree: true,
  }),
  no_dialogue_or_norms: Object.freeze({
    arm: 'no_dialogue_or_norms',
    ablatedMechanism: 'social_dialogue_news_and_piano_norms',
    kalman: true,
    varianceFloor: true,
    contactCalib: true,
    dialogueOrNorms: false,
    reflectionTree: true,
  }),
  no_reflection_tree: Object.freeze({
    arm: 'no_reflection_tree',
    ablatedMechanism: 'hierarchical_reflection_tree_l1_l2',
    kalman: true,
    varianceFloor: true,
    contactCalib: true,
    dialogueOrNorms: true,
    reflectionTree: false,
  }),
});

const SEED_NEWS_ITEMS = Object.freeze([
  Object.freeze({
    id: 'ease_news_transit',
    text: '서울 시내 대중교통 환승 체계와 출근길 혼잡 완화 대책이 논의되고 있다',
    topic: 'wfh',
    bias: 0.25,
    t: 0,
  }),
  Object.freeze({
    id: 'ease_news_housing',
    text: '도심 청년 주거 공급과 전월세 안정 지원 방안이 관심을 모으고 있다',
    topic: 'housing',
    bias: 0.2,
    t: 0,
  }),
  Object.freeze({
    id: 'ease_news_local',
    text: '지역 골목상권 활성화와 이웃 돌봄 프로그램 확대가 지역 사회에서 주목받고 있다',
    topic: 'local',
    bias: 0.18,
    t: 0,
  }),
]);

const WEEKLY_OBS_TEMPLATES = Object.freeze([
  { text: '출근길 지하철이 붐벼서 동네 교통 여건과 생활비를 다시 생각했다', kind: 'obs', imp: 5 },
  { text: '이웃과 동네 상권, 주거 물가 이야기를 나누며 하루를 돌아보았다', kind: 'meet', imp: 5 },
  { text: '뉴스에서 지역 돌봄과 복지 정책 소식을 보고 동네 미래를 고민했다', kind: 'obs', imp: 6 },
  { text: '퇴근 후 동네 공원을 걸으며 이웃 어르신 안부와 건강을 살폈다', kind: 'obs', imp: 5 },
]);

const ABLATION_METRICS = Object.freeze([
  'macroCpiMae',
  'macroUnempMae',
  'minOpinionSd',
  'sdRatioVsRef',
  'modeCollapseHighRate',
  'contactsAbsErr',
  'contactsTvd',
  'newsSpreads',
  'opinionUpdates',
  'normSpreadCount',
  'replanCount',
  'reflectionL1Total',
  'reflectionL2Total',
  'socialVulnerabilityIdx',
]);

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function finiteNum(val, fallback) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const s = val.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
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

function sanitizeSeeds(rawSeeds) {
  const items = [];
  if (Array.isArray(rawSeeds)) {
    for (let i = 0; i < rawSeeds.length; i++) {
      if (!Object.hasOwn(rawSeeds, i)) continue;
      items.push(rawSeeds[i]);
    }
  } else if (typeof rawSeeds === 'string') {
    for (const part of rawSeeds.split(',')) {
      if (part.trim()) items.push(part.trim());
    }
  } else if (typeof rawSeeds === 'number') {
    items.push(rawSeeds);
  }

  const out = [];
  const seen = new Set();
  for (const item of items) {
    const n = finiteNum(item, NaN);
    if (!Number.isSafeInteger(n)) continue;
    const clean = cleanZero(n);
    if (seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 10) break;
  }
  return out.length ? out : [...DEFAULT_SEEDS];
}

function resolveOptions(opts = {}) {
  const o = opts && typeof opts === 'object' && !Array.isArray(opts) ? opts : {};
  const seeds = sanitizeSeeds(Object.hasOwn(o, 'seeds') ? o.seeds : DEFAULT_SEEDS);
  const weeks = Math.max(8, Math.min(52, Math.floor(finiteNum(Object.hasOwn(o, 'weeks') ? o.weeks : undefined, 24))));
  const minds = Math.max(24, Math.min(500, Math.floor(finiteNum(Object.hasOwn(o, 'minds') ? o.minds : undefined, 120))));
  const rawHorizon = Math.floor(finiteNum(Object.hasOwn(o, 'horizon') ? o.horizon : undefined, 4));
  const maxFeasibleHorizon = Math.max(1, Math.min(12, weeks - 4));
  const horizon = Math.max(1, Math.min(maxFeasibleHorizon, rawHorizon));
  return { seeds, weeks, minds, horizon };
}

const MAX_HASH_DEPTH = 64;

function canonicalizeForHash(value, ancestors = new WeakSet(), depth = 0) {
  if (value === null) return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return cleanZero(value);
  }
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (value instanceof Date) {
    let ts = NaN;
    try {
      ts = value.getTime();
    } catch {
      return null;
    }
    return Number.isFinite(ts) ? value.toISOString() : null;
  }
  if (typeof value === 'object') {
    if (ancestors.has(value)) return '[Circular]';
    if (depth > MAX_HASH_DEPTH) return '[MaxDepth]';
    ancestors.add(value);
    try {
      if (Array.isArray(value)) {
        const arrOut = [];
        for (let i = 0; i < value.length; i++) {
          let item;
          try {
            item = value[i];
          } catch {
            item = null;
          }
          arrOut.push(canonicalizeForHash(item, ancestors, depth + 1));
        }
        return arrOut;
      }
      const out = {};
      let keys;
      try {
        keys = Object.keys(value).sort();
      } catch {
        return null;
      }
      for (const k of keys) {
        if (DANGEROUS_KEYS.has(k)) continue;
        let propVal;
        try {
          propVal = value[k];
        } catch {
          out[k] = null;
          continue;
        }
        if (propVal === undefined) continue;
        out[k] = canonicalizeForHash(propVal, ancestors, depth + 1);
      }
      return out;
    } finally {
      ancestors.delete(value);
    }
  }
  return null;
}

export function computeEaseConfigHash(cfg) {
  const canonical = canonicalizeForHash(cfg && typeof cfg === 'object' ? cfg : {}, new WeakSet(), 0);
  const json = JSON.stringify(canonical);
  return crypto.createHash('sha256').update(json).digest('hex').slice(0, 16);
}

function detectGitCommit() {
  try {
    const out = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: REPO_ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 2000,
    });
    const hash = String(out || '').trim();
    return /^[0-9a-f]{6,40}$/i.test(hash) ? hash : 'unknown';
  } catch {
    return 'unknown';
  }
}

function summarizeNumbers(values, digits = 4) {
  if (!Array.isArray(values) || !values.length) {
    return { mean: 0, sd: 0, min: 0, max: 0 };
  }
  const nums = values.map(v => (Number.isFinite(v) ? cleanZero(v) : 0));
  const n = nums.length;
  const mean = nums.reduce((a, b) => a + b, 0) / n;
  const variance = nums.reduce((acc, x) => acc + (x - mean) * (x - mean), 0) / n;
  const sd = Math.sqrt(Math.max(0, variance));
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const scale = 10 ** digits;
  const rnd = x => cleanZero(Math.round(x * scale) / scale);
  return {
    mean: rnd(mean),
    sd: rnd(sd),
    min: rnd(min),
    max: rnd(max),
  };
}

function injectIdenticalMacroDrift(engine) {
  for (const st of [engine.seoulEconState, engine.natEconState]) {
    st.pie = st.pie + 3.2;
    st.agg = Math.max(-0.14, st.agg - 0.055);
    for (let i = 0; i < st.p.length; i++) {
      st.p[i] = st.p[i] * 1.032;
    }
  }
}

function buildShockSchedule(weeks) {
  const heatWeek = Math.max(3, Math.min(weeks - 2, Math.floor(weeks * 0.25)));
  const strikeWeek = Math.max(heatWeek + 3, Math.min(weeks - 1, Math.floor(weeks * 0.6)));
  return [
    { week: heatWeek, kind: 'heatwave', severity: 0.75, durationDays: 10 },
    { week: strikeWeek, kind: 'transit_strike', severity: 0.7, durationDays: 10 },
  ];
}

function buildDriftedMindService(mindCount, seed, armSpec) {
  const ms = new MindService({
    hot: Math.max(mindCount + 16, 256),
    reflectThreshold: 18,
    l2Threshold: 2,
    maxMemories: 96,
    ablation: {
      varianceFloor: armSpec.varianceFloor,
      contactCalib: armSpec.contactCalib,
      dialogueOrNorms: armSpec.dialogueOrNorms,
      reflectionTree: armSpec.reflectionTree,
    },
  });
  const ids = [];
  for (let i = 0; i < mindCount; i++) {
    const id = `ease_${seed}_${i}`;
    ids.push(id);
    ms.mind(id);
  }
  const minds = [...ms.hot.values()];
  for (const topic of TOPIC_IDS) {
    const vals = minds.map(m => Number(m.opinions?.[topic] ?? 0));
    const mean = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
    for (const m of minds) {
      const cur = Number(m.opinions?.[topic] ?? 0);
      m.opinions[topic] = r4(mean + 0.55 * (cur - mean));
    }
  }
  // Seed initial news items on 20% of citizens so social dialogue genuinely drives word-of-mouth spread.
  for (let i = 0; i < minds.length; i++) {
    if (i % 5 === 0) {
      const item = SEED_NEWS_ITEMS[(i / 5) % SEED_NEWS_ITEMS.length];
      minds[i].knownNews = [{ ...item }];
    }
  }

  ms.calibration.lifeSatBias = -0.85;
  ms.calibration.lonelyBias = 0.14;
  ms.calibration.stressBias = 0.14;
  ms.calibration.contactScale = 1.38;
  ms.calibration.contactLayerScales = {
    household: 1.25,
    work: 0.72,
    school: 1.35,
    community: 0.78,
    transit: 1.40,
  };
  for (const m of minds) {
    if (m.psyche) ms._applyPsycheCalibration(m.psyche);
  }
  return { ms, ids };
}

function buildMeasuredReferences(anchors, sampleEngine) {
  const refs = {
    cpiYoYPct: {
      value: anchors.economy.cpiYoYPct,
      agency: 'Statistics Korea',
      period: '2026-11',
      source: 'research/seoulsim/data/kr-calibration-anchors.json',
      measured: true,
    },
    bokInflationTargetPct: {
      value: anchors.economy.bokInflationTargetPct,
      agency: 'Bank of Korea',
      period: 'medium-term',
      source: 'research/seoulsim/data/kr-calibration-anchors.json',
      measured: true,
    },
    unemploymentAnchorPct: {
      value: anchors.economy.unemploymentRatePct,
      agency: 'KO-OP economy baseline',
      period: '2026-baseline',
      source: 'research/seoulsim/data/economy-kr.json',
      measured: false,
    },
    meanLifeSatisfaction10: {
      value: anchors.psycheAndSocial.meanLifeSatisfaction10,
      agency: 'Statistics Korea',
      period: '2024',
      source: 'Quality of Life in Korea 2024 Report',
      measured: true,
    },
    lonelinessRate: {
      value: anchors.psycheAndSocial.lonelinessRate,
      agency: 'Statistics Korea',
      period: '2024',
      source: '2024 Korean Social Indicators',
      measured: true,
    },
    stressPerceptionRate: {
      value: anchors.psycheAndSocial.stressPerceptionRate,
      agency: 'Korea Disease Control and Prevention Agency',
      period: '2024',
      source: '2024 Korea National Health Statistics',
      measured: true,
    },
    dailyContactsMean: {
      value: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
      agency: 'Son et al. (2025) BMC Infectious Diseases 25',
      period: SON_2025_CONTACT_TARGETS.period,
      source: SON_2025_CONTACT_TARGETS.source,
      measured: true,
    },
    contactLayerBaseline: {
      byLayer: { ...SON_2025_CONTACT_TARGETS.layerTargets },
      agency: 'KO-OP SeoulSim calibrated baseline',
      period: '2026-baseline',
      source: SON_2025_CONTACT_TARGETS.layerTargetsSource,
      measured: false,
    },
    nationalTfr2024: sampleEngine.demographyData.measuredBaseline.nationalTfr2024,
    seoulTfr2024: sampleEngine.demographyData.measuredBaseline.seoulTfr2024,
    age65SharePct2024: sampleEngine.demographyData.measuredBaseline.age65SharePct2024,
    sigunguExtinctionNov2026: sampleEngine.demographyData.measuredBaseline.sigunguExtinctionNov2026,
  };
  return refs;
}

async function runSingleAblationArmSeed({ armSpec, seed, weeks, minds, shockSchedule, sharedData, anchors }) {
  const cpiTarget = 0.5 * anchors.economy.bokInflationTargetPct + 0.5 * anchors.economy.cpiYoYPct;
  const unempTarget = anchors.economy.unemploymentRatePct;

  const engine = new MacroEngine({
    seed,
    data: sharedData,
    anchors,
    calibration: {
      enabled: armSpec.kalman,
      autoEveryWeeks: armSpec.kalman ? 4 : 0,
    },
  });
  injectIdenticalMacroDrift(engine);

  const { ms, ids } = buildDriftedMindService(minds, seed, armSpec);
  const activeCount = Math.min(minds, 20);
  const activeIds = ids.slice(0, activeCount);
  const shockByWeek = new Map(shockSchedule.map(s => [s.week, s]));

  let cpiAbsSum = 0;
  let unempAbsSum = 0;
  let newsSpreadsTotal = 0;
  let opinionUpdatesTotal = 0;

  for (let w = 1; w <= weeks; w++) {
    const sh = shockByWeek.get(w);
    if (sh) {
      engine.applyShock({
        kind: sh.kind,
        severity: sh.severity,
        durationDays: sh.durationDays,
        region: 'all',
      });
    }

    engine.stepWeek(1);

    const natInd = econ.indicators(engine.natEcon, engine.natEconState);
    cpiAbsSum += Math.abs(natInd.cpiYoY - cpiTarget);
    unempAbsSum += Math.abs(natInd.unemployment - unempTarget);

    const directives = engine.getDirectives();
    const brief = {
      ...directives.worldBrief,
      activeShocks: engine.shocks
        .filter(s => engine.gameDay >= s.startDay && engine.gameDay < s.startDay + s.durationDays)
        .map(s => ({ kind: s.kind, severity: s.severity, region: s.region })),
    };
    ms.applyWorldBrief(brief);

    const socialRes = ms.socialTick(w * 24, {
      maxPairs: Math.min(64, Math.floor(minds / 2)),
      seed: Math.abs(seed) <= 1e12 ? (seed * 100 + w) : ((((seed >>> 0) * 100) + w) >>> 0),
      dialogueEnabled: armSpec.dialogueOrNorms,
      normsEnabled: armSpec.dialogueOrNorms,
    });
    newsSpreadsTotal += socialRes.newsSpreads || 0;
    opinionUpdatesTotal += socialRes.opinionUpdates || 0;

    // Feed genuine observations and step active citizens so L1/L2 reflections and PIANO focus execute.
    for (let i = 0; i < activeIds.length; i++) {
      const id = activeIds[i];
      const tplA = WEEKLY_OBS_TEMPLATES[(w + i) % WEEKLY_OBS_TEMPLATES.length];
      const tplB = WEEKLY_OBS_TEMPLATES[(w + i + 2) % WEEKLY_OBS_TEMPLATES.length];
      ms.observe(id, w * 24 - 4, tplA.text, tplA.kind, [], tplA.imp);
      ms.observe(id, w * 24 - 1, tplB.text, tplB.kind, [], tplB.imp);
    }
    await ms.tick(w * 24, activeIds);

    if (w % 2 === 0) {
      ms.applyCalibration({
        gainK: 0.4,
        varianceFloor: 0.45,
        opinionTopicFloor: 0.18,
        applyVarianceFloor: armSpec.varianceFloor,
        calibrateContacts: armSpec.contactCalib,
        targets: {
          meanLifeSat: anchors.psycheAndSocial.meanLifeSatisfaction10,
          lonelyRate: anchors.psycheAndSocial.lonelinessRate,
          stressRate: anchors.psycheAndSocial.stressPerceptionRate,
          dailyContactsMean: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
          contactsByLayer: SON_2025_CONTACT_TARGETS.layerTargets,
        },
      });
    }

    // Feed mind sentiment & PIANO cognition back into MacroEngine without advancing gameDay.
    const sent = ms.sentiment();
    engine.ingestMicro({
      sentiment: {
        meanMood: sent.meanMood,
        lonelyRate: sent.lonelyRate,
        stressRate: sent.stressRate,
        sampleCount: sent.sampleCount,
      },
      cognition: sent.cognition,
    });
  }

  const panel = ms.runPanelSurvey({ maxSample: minds, seed });
  const sent = ms.sentiment();
  const cog = ms.cognitionSummary();
  const st = ms.stats();
  const socialProb = engine.getSocialProblemsSnapshot();

  return {
    seed,
    macroCpiMae: r3(cpiAbsSum / weeks),
    macroUnempMae: r3(unempAbsSum / weeks),
    macroCalibrationCycles: engine.calibration.cycles,
    minOpinionSd: r4(panel.diversity.minOpinionSd),
    sdRatioVsRef: r4(panel.diversity.sdRatioVsRef),
    modeCollapseRisk: panel.diversity.modeCollapseRisk,
    modeCollapseHighRate: panel.diversity.modeCollapseRisk === 'high' ? 1 : 0,
    dailyContactsPerDay: r3(sent.contacts.totalPerDay),
    contactsAbsErr: r3(Math.abs(sent.contacts.totalPerDay - SON_2025_CONTACT_TARGETS.measuredTotalPerDay)),
    contactsTvd: r4(sent.contacts.tvdVsTargetShares),
    newsSpreads: cleanZero(newsSpreadsTotal),
    opinionUpdates: cleanZero(opinionUpdatesTotal),
    normSpreadCount: cleanZero(cog.normSpreadCount),
    replanCount: cleanZero(cog.replanCountTotal),
    reflectionL1Total: cleanZero(st.reflectionL1Total),
    reflectionL2Total: cleanZero(st.reflectionL2Total),
    socialVulnerabilityIdx: r2(socialProb.vulnerabilityIndex),
    estimated: true,
  };
}

function buildForecastTwin(sourceEngine, sharedData, anchors) {
  const ckpt = sourceEngine.exportCheckpoint();
  const twin = new MacroEngine({
    seed: sourceEngine.seed,
    data: sharedData,
    anchors,
    calibration: { enabled: false, autoEveryWeeks: 0 },
  });
  twin.importCheckpoint(ckpt);
  // CRITICAL ZERO-LEAKAGE GUARD: importCheckpoint restores calibration.enabled from snapshot,
  // so explicitly disable calibration on every forecast twin before stepping the forecast horizon.
  twin.calibration.enabled = false;
  twin.calibration.autoEveryWeeks = 0;
  return twin;
}

function calcErrMetrics(errors) {
  if (!errors.length) return { mae: 0, rmse: 0 };
  let absSum = 0;
  let sqSum = 0;
  for (const e of errors) {
    absSum += Math.abs(e);
    sqSum += e * e;
  }
  return {
    mae: r4(absSum / errors.length),
    rmse: r4(Math.sqrt(sqSum / errors.length)),
  };
}

function skillScore(uncalErr, calErr) {
  if (!Number.isFinite(uncalErr) || uncalErr <= 1e-9) return 0;
  return r4(1 - calErr / uncalErr);
}

export function runWalkForwardSkill(opts = {}) {
  const { seeds, weeks, horizon } = resolveOptions(opts);
  const stepWeeks = 4;
  const sharedData = loadDefaultMacroData();
  const anchors = loadKoreanAnchors();

  const cpiTarget = 0.5 * anchors.economy.bokInflationTargetPct + 0.5 * anchors.economy.cpiYoYPct;
  const unempTarget = anchors.economy.unemploymentRatePct;

  const origins = [];
  for (let t0 = stepWeeks; t0 + horizon <= weeks; t0 += stepWeeks) {
    origins.push(t0);
  }

  let forecastTwinCalibrationCycles = 0;
  const perSeed = [];

  for (const seed of seeds) {
    const uncalEngine = new MacroEngine({
      seed,
      data: sharedData,
      anchors,
      calibration: { enabled: false, autoEveryWeeks: 0 },
    });
    const calEngine = new MacroEngine({
      seed,
      data: sharedData,
      anchors,
      calibration: { enabled: true, autoEveryWeeks: stepWeeks },
    });
    injectIdenticalMacroDrift(uncalEngine);
    injectIdenticalMacroDrift(calEngine);

    const byHorizonCpiUncal = Array.from({ length: horizon }, () => []);
    const byHorizonCpiCal = Array.from({ length: horizon }, () => []);
    const byHorizonUnempUncal = Array.from({ length: horizon }, () => []);
    const byHorizonUnempCal = Array.from({ length: horizon }, () => []);

    const pooledCpiUncal = [];
    const pooledCpiCal = [];
    const pooledUnempUncal = [];
    const pooledUnempCal = [];

    const originSet = new Set(origins);

    for (let w = 1; w <= weeks; w++) {
      uncalEngine.stepWeek(1);
      calEngine.stepWeek(1);

      if (originSet.has(w)) {
        const fUncal = buildForecastTwin(uncalEngine, sharedData, anchors);
        const fCal = buildForecastTwin(calEngine, sharedData, anchors);
        const uCyclesBefore = fUncal.calibration.cycles;
        const cCyclesBefore = fCal.calibration.cycles;

        for (let h = 1; h <= horizon; h++) {
          fUncal.stepWeek(1);
          fCal.stepWeek(1);

          const uNat = econ.indicators(fUncal.natEcon, fUncal.natEconState);
          const cNat = econ.indicators(fCal.natEcon, fCal.natEconState);

          const eCpiU = uNat.cpiYoY - cpiTarget;
          const eCpiC = cNat.cpiYoY - cpiTarget;
          const eUnempU = uNat.unemployment - unempTarget;
          const eUnempC = cNat.unemployment - unempTarget;

          byHorizonCpiUncal[h - 1].push(eCpiU);
          byHorizonCpiCal[h - 1].push(eCpiC);
          byHorizonUnempUncal[h - 1].push(eUnempU);
          byHorizonUnempCal[h - 1].push(eUnempC);

          pooledCpiUncal.push(eCpiU);
          pooledCpiCal.push(eCpiC);
          pooledUnempUncal.push(eUnempU);
          pooledUnempCal.push(eUnempC);
        }

        forecastTwinCalibrationCycles +=
          (fUncal.calibration.cycles - uCyclesBefore) +
          (fCal.calibration.cycles - cCyclesBefore);
      }
    }

    const byHorizon = [];
    for (let h = 1; h <= horizon; h++) {
      const cpiU = calcErrMetrics(byHorizonCpiUncal[h - 1]);
      const cpiC = calcErrMetrics(byHorizonCpiCal[h - 1]);
      const unempU = calcErrMetrics(byHorizonUnempUncal[h - 1]);
      const unempC = calcErrMetrics(byHorizonUnempCal[h - 1]);
      byHorizon.push({
        horizonWeek: h,
        cpi: {
          uncalMae: cpiU.mae,
          calMae: cpiC.mae,
          uncalRmse: cpiU.rmse,
          calRmse: cpiC.rmse,
          maeSkillScore: skillScore(cpiU.mae, cpiC.mae),
          rmseSkillScore: skillScore(cpiU.rmse, cpiC.rmse),
        },
        unemployment: {
          uncalMae: unempU.mae,
          calMae: unempC.mae,
          uncalRmse: unempU.rmse,
          calRmse: unempC.rmse,
          maeSkillScore: skillScore(unempU.mae, unempC.mae),
          rmseSkillScore: skillScore(unempU.rmse, unempC.rmse),
        },
      });
    }

    const pCpiU = calcErrMetrics(pooledCpiUncal);
    const pCpiC = calcErrMetrics(pooledCpiCal);
    const pUnempU = calcErrMetrics(pooledUnempUncal);
    const pUnempC = calcErrMetrics(pooledUnempCal);

    perSeed.push({
      seed,
      originsCount: origins.length,
      forecastPoints: pooledCpiCal.length,
      cpi: {
        uncalMae: pCpiU.mae,
        calMae: pCpiC.mae,
        uncalRmse: pCpiU.rmse,
        calRmse: pCpiC.rmse,
        maeSkillScore: skillScore(pCpiU.mae, pCpiC.mae),
        rmseSkillScore: skillScore(pCpiU.rmse, pCpiC.rmse),
      },
      unemployment: {
        uncalMae: pUnempU.mae,
        calMae: pUnempC.mae,
        uncalRmse: pUnempU.rmse,
        calRmse: pUnempC.rmse,
        maeSkillScore: skillScore(pUnempU.mae, pUnempC.mae),
        rmseSkillScore: skillScore(pUnempU.rmse, pUnempC.rmse),
      },
      byHorizon,
    });
  }

  const aggMetricBlock = getter => ({
    uncalMae: summarizeNumbers(perSeed.map(s => getter(s).uncalMae), 4),
    calMae: summarizeNumbers(perSeed.map(s => getter(s).calMae), 4),
    uncalRmse: summarizeNumbers(perSeed.map(s => getter(s).uncalRmse), 4),
    calRmse: summarizeNumbers(perSeed.map(s => getter(s).calRmse), 4),
    maeSkillScore: summarizeNumbers(perSeed.map(s => getter(s).maeSkillScore), 4),
    rmseSkillScore: summarizeNumbers(perSeed.map(s => getter(s).rmseSkillScore), 4),
  });

  const byHorizonSummary = [];
  for (let idx = 0; idx < horizon; idx++) {
    byHorizonSummary.push({
      horizonWeek: idx + 1,
      cpi: aggMetricBlock(s => s.byHorizon[idx].cpi),
      unemployment: aggMetricBlock(s => s.byHorizon[idx].unemployment),
    });
  }

  const pooledSummary = {
    cpi: aggMetricBlock(s => s.cpi),
    unemployment: aggMetricBlock(s => s.unemployment),
  };

  return {
    ok: true,
    config: {
      seeds,
      weeks,
      horizon,
      stepWeeks,
      origins,
      originsPerSeed: origins.length,
      totalForecastPoints: origins.length * horizon * seeds.length,
    },
    targets: {
      cpiTargetPct: r2(cpiTarget),
      unemploymentTargetPct: r2(unempTarget),
    },
    forecastTwinCalibrationCycles: cleanZero(forecastTwinCalibrationCycles),
    zeroLeakageVerified: forecastTwinCalibrationCycles === 0,
    pooled: pooledSummary,
    byHorizon: byHorizonSummary,
    perSeed,
    estimated: true,
    disclaimer:
      'Walk-forward skill evaluates synthetic drifted out-of-sample anchor tracking across rolling horizons with calibration strictly disabled inside forecast twins (0 leakage cycles). It is a model diagnostic (estimated: true), not a real-world macroeconomic forecast.',
  };
}

export async function runAblationBenchmark(opts = {}) {
  const { seeds, weeks, minds, horizon } = resolveOptions(opts);
  const tStart = performance.now();

  const sharedData = loadDefaultMacroData();
  const anchors = loadKoreanAnchors();
  const shockSchedule = buildShockSchedule(weeks);
  const sampleEngine = new MacroEngine({
    seed: seeds[0],
    data: sharedData,
    anchors,
    calibration: { enabled: false, autoEveryWeeks: 0 },
  });
  const measuredReferences = buildMeasuredReferences(anchors, sampleEngine);
  const refEntries = Object.values(measuredReferences);
  const measuredReferenceCount = refEntries.filter(r => r && r.measured === true).length;
  const estimatedReferenceCount = refEntries.length - measuredReferenceCount;

  const ease = {
    environment: {
      scope: 'seoul_25gu_and_korea_17sido_228sigungu',
      weeks,
      macroDriftInjection: {
        pieDeltaPp: 3.2,
        aggDelta: -0.055,
        priceMultiplier: 1.032,
      },
      shockSchedule,
      contactLayers: ['household', 'work', 'school', 'community', 'transit'],
    },
    agents: {
      minds,
      grounding: 'simile_10q_interview_3expert',
      cognitiveController: 'piano_concurrent_rule_v1',
      reflectionTree: {
        l1Threshold: 18,
        l2Threshold: 2,
        maxMemories: 96,
      },
      initialDrift: {
        opinionCompression: 0.55,
        lifeSatBias: -0.85,
        lonelyBias: 0.14,
        stressBias: 0.14,
        contactScale: 1.38,
      },
    },
    simulationEngine: {
      brain: 'rule_deterministic',
      macroAutoCalibEveryWeeks: 4,
      mindCalibEveryWeeks: 2,
      mindGainK: 0.4,
      varianceFloor: 0.45,
      opinionTopicFloor: 0.18,
      walkForwardHorizonWeeks: horizon,
      walkForwardStepWeeks: 4,
    },
    evaluation: {
      arms: [...ABLATION_ARMS],
      metrics: [...ABLATION_METRICS],
      walkForwardMetrics: [
        'cpiMae',
        'cpiRmse',
        'cpiMaeSkill',
        'cpiRmseSkill',
        'unempMae',
        'unempRmse',
        'unempMaeSkill',
        'unempRmseSkill',
      ],
    },
  };

  // Canonical hash covers ONLY EASE config + seeds (excludes runtime/timestamps).
  const configHash = computeEaseConfigHash({ ease, seeds });

  const manifest = {
    schema: 'koop-ease-ablation-manifest/1',
    version: EASE_BENCH_VERSION,
    configHash,
    seeds: [...seeds],
    ease,
    runtime: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      gitCommit: detectGitCommit(),
      anchorsSchema: anchors.schema,
      anchorsUpdatedAt: anchors.updatedAt,
    },
    measuredVsEstimated: {
      measuredReferenceCount,
      estimatedReferenceCount,
      allSimulationOutputsEstimated: true,
      note: 'Only measuredReferences entries with measured: true are published Korean public statistics; all ablation and walk-forward outputs carry estimated: true.',
    },
  };

  // Part B: 3-Seed Mechanism Ablation Matrix
  const arms = [];
  const armsById = {};
  for (const armId of ABLATION_ARMS) {
    const armSpec = ARM_SPECS[armId];
    const perSeed = [];
    for (const seed of seeds) {
      const row = await runSingleAblationArmSeed({
        armSpec,
        seed,
        weeks,
        minds,
        shockSchedule,
        sharedData,
        anchors,
      });
      perSeed.push(row);
    }
    const summary = {};
    for (const m of ABLATION_METRICS) {
      summary[m] = summarizeNumbers(perSeed.map(r => r[m]), 4);
    }
    const armOut = {
      arm: armSpec.arm,
      ablatedMechanism: armSpec.ablatedMechanism,
      perSeed,
      summary,
      estimated: true,
    };
    arms.push(armOut);
    armsById[armSpec.arm] = armOut;
  }

  const full = armsById.full_stack.summary;
  const noKalman = armsById.no_kalman.summary;
  const noVarFloor = armsById.no_variance_floor.summary;
  const noContact = armsById.no_contact_calib.summary;
  const noDialogue = armsById.no_dialogue_or_norms.summary;
  const noRefl = armsById.no_reflection_tree.summary;

  const negativeControls = [
    {
      id: 'kalman_reduces_macro_mae',
      arm: 'no_kalman',
      metric: 'macroCpiMae_and_macroUnempMae',
      fullMean: full.macroCpiMae.mean,
      ablatedMean: noKalman.macroCpiMae.mean,
      delta: r4(noKalman.macroCpiMae.mean - full.macroCpiMae.mean),
      secondary: {
        metric: 'macroUnempMae',
        fullMean: full.macroUnempMae.mean,
        ablatedMean: noKalman.macroUnempMae.mean,
        delta: r4(noKalman.macroUnempMae.mean - full.macroUnempMae.mean),
      },
      passed:
        full.macroCpiMae.mean < noKalman.macroCpiMae.mean &&
        full.macroUnempMae.mean < noKalman.macroUnempMae.mean,
    },
    {
      id: 'variance_floor_prevents_mode_collapse',
      arm: 'no_variance_floor',
      metric: 'minOpinionSd',
      fullMean: full.minOpinionSd.mean,
      ablatedMean: noVarFloor.minOpinionSd.mean,
      delta: r4(full.minOpinionSd.mean - noVarFloor.minOpinionSd.mean),
      secondary: {
        metric: 'modeCollapseHighRate',
        fullMean: full.modeCollapseHighRate.mean,
        ablatedMean: noVarFloor.modeCollapseHighRate.mean,
        delta: r4(noVarFloor.modeCollapseHighRate.mean - full.modeCollapseHighRate.mean),
      },
      passed:
        full.minOpinionSd.mean >= 0.18 &&
        full.minOpinionSd.mean > noVarFloor.minOpinionSd.mean &&
        noVarFloor.minOpinionSd.mean < 0.18 &&
        full.modeCollapseHighRate.mean < noVarFloor.modeCollapseHighRate.mean,
    },
    {
      id: 'contact_calib_converges_son2025',
      arm: 'no_contact_calib',
      metric: 'contactsAbsErr',
      fullMean: full.contactsAbsErr.mean,
      ablatedMean: noContact.contactsAbsErr.mean,
      delta: r4(noContact.contactsAbsErr.mean - full.contactsAbsErr.mean),
      secondary: {
        metric: 'contactsTvd',
        fullMean: full.contactsTvd.mean,
        ablatedMean: noContact.contactsTvd.mean,
        delta: r4(noContact.contactsTvd.mean - full.contactsTvd.mean),
      },
      passed:
        full.contactsAbsErr.mean < noContact.contactsAbsErr.mean &&
        full.contactsTvd.mean < noContact.contactsTvd.mean,
    },
    {
      id: 'dialogue_and_norms_drive_spread',
      arm: 'no_dialogue_or_norms',
      metric: 'newsSpreads_opinionUpdates_normSpreadCount',
      fullMean: full.newsSpreads.mean,
      ablatedMean: noDialogue.newsSpreads.mean,
      delta: r4(full.newsSpreads.mean - noDialogue.newsSpreads.mean),
      secondary: {
        opinionUpdatesFull: full.opinionUpdates.mean,
        opinionUpdatesAblated: noDialogue.opinionUpdates.mean,
        normSpreadFull: full.normSpreadCount.mean,
        normSpreadAblated: noDialogue.normSpreadCount.mean,
      },
      passed:
        full.newsSpreads.mean > 0 &&
        full.opinionUpdates.mean > 0 &&
        full.normSpreadCount.mean > 0 &&
        noDialogue.newsSpreads.mean === 0 &&
        noDialogue.opinionUpdates.mean === 0 &&
        noDialogue.normSpreadCount.mean === 0,
    },
    {
      id: 'reflection_tree_produces_l1_l2',
      arm: 'no_reflection_tree',
      metric: 'reflectionL1Total_and_reflectionL2Total',
      fullMean: full.reflectionL1Total.mean,
      ablatedMean: noRefl.reflectionL1Total.mean,
      delta: r4(full.reflectionL1Total.mean - noRefl.reflectionL1Total.mean),
      secondary: {
        l2FullMean: full.reflectionL2Total.mean,
        l2AblatedMean: noRefl.reflectionL2Total.mean,
      },
      passed:
        full.reflectionL1Total.mean > 0 &&
        full.reflectionL2Total.mean > 0 &&
        noRefl.reflectionL1Total.mean === 0 &&
        noRefl.reflectionL2Total.mean === 0,
    },
  ];

  const allNegativeControlsPassed = negativeControls.every(c => c.passed);

  // Part C: Rolling Walk-Forward Out-of-Sample Calibration Skill
  const walkForward = runWalkForwardSkill({ seeds, weeks, horizon });

  const mem = process.memoryUsage();
  const totalDurationMs = r2(performance.now() - tStart);

  return {
    ok: true,
    manifest,
    measuredReferences,
    ablationMatrix: {
      arms,
      negativeControls,
      allNegativeControlsPassed,
      estimated: true,
    },
    walkForward,
    performance: {
      totalDurationMs,
      memory: {
        heapUsedMB: r2(mem.heapUsed / 1048576),
        heapTotalMB: r2(mem.heapTotal / 1048576),
        rssMB: r2(mem.rss / 1048576),
      },
    },
    estimated: true,
    disclaimer: EASE_DISCLAIMER,
  };
}

function parseCliArgs(argv) {
  const out = {
    seeds: [...DEFAULT_SEEDS],
    weeks: 24,
    minds: 120,
    horizon: 4,
    json: false,
  };
  const hasVal = i => argv[i + 1] !== undefined && !String(argv[i + 1]).startsWith('--');
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--seeds' && hasVal(i)) out.seeds = argv[++i];
    else if (a === '--weeks' && hasVal(i)) out.weeks = argv[++i];
    else if (a === '--minds' && hasVal(i)) out.minds = argv[++i];
    else if (a === '--horizon' && hasVal(i)) out.horizon = argv[++i];
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const args = parseCliArgs(process.argv.slice(2));
  const res = await runAblationBenchmark(args);
  if (args.json) {
    process.stdout.write(JSON.stringify(res, null, 2) + '\n');
  } else {
    const m = res.manifest;
    const ab = res.ablationMatrix;
    const wf = res.walkForward;
    console.log(
      `KO-OP EASE Multi-Seed Ablation and Walk-Forward Skill [Model Estimate] ` +
      `(configHash=${m.configHash}, seeds=[${m.seeds.join(',')}], weeks=${m.ease.environment.weeks}, minds=${m.ease.agents.minds}, horizon=${wf.config.horizon})`,
    );
    for (const arm of ab.arms) {
      const s = arm.summary;
      console.log(
        `  ${arm.arm.padEnd(21)} CPI_MAE=${s.macroCpiMae.mean.toFixed(3)}+-${s.macroCpiMae.sd.toFixed(3)} ` +
        `Unemp_MAE=${s.macroUnempMae.mean.toFixed(3)} minSD=${s.minOpinionSd.mean.toFixed(4)} ` +
        `cErr=${s.contactsAbsErr.mean.toFixed(3)} TVD=${s.contactsTvd.mean.toFixed(4)} ` +
        `news=${s.newsSpreads.mean.toFixed(1)} norms=${s.normSpreadCount.mean.toFixed(1)} ` +
        `replans=${s.replanCount.mean.toFixed(1)} L1=${s.reflectionL1Total.mean.toFixed(1)} L2=${s.reflectionL2Total.mean.toFixed(1)}`,
      );
    }
    const passedCount = ab.negativeControls.filter(c => c.passed).length;
    console.log(`Negative Controls (Li & Tao 2026): ${passedCount}/${ab.negativeControls.length} passed (allPassed=${ab.allNegativeControlsPassed})`);
    console.log(
      `Walk-Forward Out-of-Sample (${wf.config.originsPerSeed} origins x ${wf.config.horizon}w x ${wf.config.seeds.length} seeds, leakageCycles=${wf.forecastTwinCalibrationCycles}): ` +
      `CPI MAE ${wf.pooled.cpi.uncalMae.mean.toFixed(3)} -> ${wf.pooled.cpi.calMae.mean.toFixed(3)} (skill=${wf.pooled.cpi.maeSkillScore.mean.toFixed(4)}), ` +
      `Unemp MAE ${wf.pooled.unemployment.uncalMae.mean.toFixed(3)} -> ${wf.pooled.unemployment.calMae.mean.toFixed(3)} (skill=${wf.pooled.unemployment.maeSkillScore.mean.toFixed(4)})`,
    );
    console.log(`Runtime: ${res.performance.totalDurationMs} ms, heap=${res.performance.memory.heapUsedMB} MB, rss=${res.performance.memory.rssMB} MB`);
  }
}

#!/usr/bin/env node
// Continuous headless City (Seoul 25 gu) and Nation (17 sido, 228 sigungu) Macro Simulation Service.
// Reuses public/economy/econ-core.js, public/gov/gov-model.js, public/gov/gov-nation.js, and
// research/seoulsim/society/diffusion.mjs with zero external npm dependencies.
//
// All simulation results are model estimates for interactive world simulation, not real-time
// census counts, official statistics, or forecasts.
//
// Usage:
//   node research/seoulsim/macro-service.mjs --port 8788 [--host 127.0.0.1] [--seed 2026]
//     [--token SECRET] [--state-dir ./out/macro] [--checkpoint-every 60]
//     [--anchors ./research/seoulsim/data/kr-calibration-anchors.json]
//     [--auto-tick 0] [--stop-on-stdin-close]

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import * as econ from '../../public/economy/econ-core.js';
import * as govModel from '../../public/gov/gov-model.js';
import * as govNation from '../../public/gov/gov-nation.js';
import { deffuant, mediaPull, opinionStats } from './society/diffusion.mjs';
import {
  CALIBRATION_DISCLAIMER,
  DEFAULT_ANCHORS_PATH,
  buildCalibrationSummary,
  calibrateMacroState,
  loadKoreanAnchors,
  loadKoreanAnchorsStrict,
} from './korean-calibrator.mjs';
import { runCounterfactualExperiment } from './experiment-runner.mjs';
import { runPaperProtocol, getPaperProtocolMetadata } from './paper-protocol.mjs';
import {
  loadDemographyData,
  initDemographyState,
  stepDemographyWeek,
  summarizeDemography,
  serializeDemographyState,
  restoreDemographyState,
} from './demography-live.mjs';
import {
  SEOUL_GU_NAMES,
  loadSocialProblemsData,
  initSocialProblemsState,
  stepSocialProblemsWeek,
  summarizeSocialProblems,
  serializeSocialProblemsState,
  restoreSocialProblemsState,
} from './social-problems-live.mjs';
import {
  loadEpidemiologyData,
  initEpidemiologyState,
  stepEpidemiologyWeek,
  summarizeEpidemiology,
  serializeEpidemiologyState,
  restoreEpidemiologyState,
} from './epidemiology-live.mjs';
import {
  loadClimateEnergyData,
  initClimateEnergyState,
  stepClimateEnergyWeek,
  summarizeClimateEnergy,
  serializeClimateEnergyState,
  restoreClimateEnergyState,
} from './climate-energy-live.mjs';
import {
  loadHousingCreditData,
  initHousingCreditState,
  stepHousingCreditWeek,
  summarizeHousingCredit,
  serializeHousingCreditState,
  restoreHousingCreditState,
} from './housing-credit-live.mjs';
import {
  loadTransitLogisticsData,
  initTransitLogisticsState,
  stepTransitLogisticsWeek,
  summarizeTransitLogistics,
  serializeTransitLogisticsState,
  restoreTransitLogisticsState,
} from './transit-logistics-live.mjs';
import { advisePolicies as runPolicyAdvisor } from './policy-advisor.mjs';

const DEFAULT_NATION_POLICY = govNation.normNation({});

export const MACRO_VERSION = '1.0.0';
export const DEFAULT_PORT = 8788;
export const DEFAULT_HOST = '127.0.0.1';
export const DEFAULT_SEED = 2026;
export const MAX_NEWS = 60;
export const MAX_SHOCKS = 32;
export const MAX_BODY_BYTES = 1024 * 1024;
export const MACRO_DISCLAIMER =
  'Model estimate based on calibrated economic and governance parameters, not a real-time census or prediction.';

export const SUPPORTED_SHOCK_KINDS = Object.freeze([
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

export const OPINION_TOPICS = Object.freeze(['tax', 'local', 'jobs', 'wfh']);

const CAPITAL_SIDOS = new Set(['서울', '인천', '경기']);

const SEOUL_COMPLAINT_EN = Object.freeze({
  commute: 'commute time',
  cost: 'fares and taxes',
  police: 'policing capacity',
  fire: 'fire and emergency response',
  health: 'hospital access',
  school: 'school crowding',
  transit: 'public transit crowding',
  admin: 'local administration queues',
  library: 'library access',
});

const NATION_COMPLAINT_EN = Object.freeze({
  police: 'policing capacity',
  fire: 'emergency response distance',
  health: 'hospital access',
  school: 'school access',
  admin: 'local administration queues',
  library: 'library access',
  soc: 'regional transit access',
  welfare: 'welfare cuts',
  tax: 'tax burden',
});

const SHOCK_LABELS = Object.freeze({
  weather: { ko: '강수 기상 특보', en: 'heavy rain weather advisory', weather: 'rain', event: null },
  festival: { ko: '지역 문화 축제', en: 'local cultural festival', weather: null, event: 'festival' },
  heatwave: { ko: '폭염 경보', en: 'heatwave advisory', weather: 'heatwave', event: null },
  transit_strike: { ko: '대중교통 운행 차질', en: 'public transit disruption', weather: null, event: 'transit_strike' },
  inflation_shock: { ko: '물가 상승 충격', en: 'inflation supply shock', weather: null, event: null },
  fiscal_stimulus: { ko: '재정 경기 부양', en: 'fiscal stimulus package', weather: null, event: null },
  influenza_surge: { ko: '계절 독감 유행 급증', en: 'seasonal influenza surge advisory', weather: null, event: 'influenza_surge' },
  fine_dust: { ko: '고농도 미세먼지 비상저감조치', en: 'fine dust air-quality advisory', weather: 'dust', event: 'fine_dust' },
  cold_wave: { ko: '한파 경보', en: 'cold wave advisory', weather: 'cold_wave', event: 'cold_wave' },
  port_disruption: { ko: '항만 물류 차질', en: 'port freight disruption', weather: null, event: 'port_disruption' },
});

const SIDO_EN = Object.freeze({
  서울: 'Seoul',
  부산: 'Busan',
  대구: 'Daegu',
  인천: 'Incheon',
  광주: 'Gwangju',
  대전: 'Daejeon',
  울산: 'Ulsan',
  세종: 'Sejong',
  경기: 'Gyeonggi',
  강원: 'Gangwon',
  충북: 'Chungbuk',
  충남: 'Chungnam',
  전북: 'Jeonbuk',
  전남: 'Jeonnam',
  경북: 'Gyeongbuk',
  경남: 'Gyeongnam',
  제주: 'Jeju',
});

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(MODULE_DIR, '../..');

let cachedDefaultData = null;

function clamp(v, a, b) {
  if (!Number.isFinite(v)) return cleanZero(a);
  return cleanZero(v < a ? a : v > b ? b : v);
}

function cleanZero(v) {
  return Object.is(v, -0) ? 0 : v;
}

function safeNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? cleanZero(v) : Number.NaN;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return Number.NaN;
    const n = Number(s);
    return Number.isFinite(n) ? cleanZero(n) : Number.NaN;
  }
  return Number.NaN;
}

function safeStr(v, maxLen = 32) {
  if (typeof v === 'string') return v.slice(0, maxLen);
  if (typeof v === 'number' && Number.isFinite(v)) return String(cleanZero(v)).slice(0, maxLen);
  if (typeof v === 'boolean') return String(v).slice(0, maxLen);
  return '';
}

function finiteOr(v, fallback) {
  const n = safeNum(v);
  return Number.isFinite(n) ? n : cleanZero(fallback);
}

function sanitizeSeed(rawSeed, fallback) {
  if (typeof rawSeed === 'number' && Number.isFinite(rawSeed)) return cleanZero(rawSeed);
  if (typeof rawSeed === 'string') {
    const trimmed = rawSeed.trim().slice(0, 64);
    if (trimmed) return trimmed;
  }
  return fallback;
}

function roundScale(v, scale) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  const scaled = v * scale;
  if (!Number.isFinite(scaled)) return cleanZero(v);
  return cleanZero(Math.round(scaled) / scale);
}

function r1(v) {
  return roundScale(v, 10);
}

function r2(v) {
  return roundScale(v, 100);
}

function r3(v) {
  return roundScale(v, 1000);
}

function r4(v) {
  return roundScale(v, 10000);
}

const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const SHOCK_DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

function isPlainShockObject(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function scrubShockText(v, maxLen = 80) {
  if (typeof v !== 'string') return '';
  return v.replace(AI_P, ',').trim().slice(0, maxLen);
}

function inspectShockTree(val, pathStr = 'shock', depth = 0) {
  if (depth > 8) return `${pathStr} (nesting too deep)`;
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return `${pathStr} must be a finite number`;
    return null;
  }
  if (val === null || typeof val !== 'object') return null;
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      if (!Object.hasOwn(val, i)) return `${pathStr}[${i}] must not be a sparse array hole`;
      const hit = inspectShockTree(val[i], `${pathStr}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const k of Object.getOwnPropertyNames(val)) {
    if (SHOCK_DANGEROUS_KEYS.has(k)) return `forbidden key in shock payload: ${pathStr}.${k}`;
    const hit = inspectShockTree(val[k], `${pathStr}.${k}`, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function loadDefaultMacroData(root = REPO_ROOT) {
  if (root === REPO_ROOT && cachedDefaultData) return cachedDefaultData;
  const seoulPreferred = path.join(root, 'public/data/economy/seoul.json');
  const seoulFallback = path.join(root, 'public/data/economy/base.json');
  const seoulEconPath = fs.existsSync(seoulPreferred) ? seoulPreferred : seoulFallback;
  const data = {
    seoulEcon: readJson(seoulEconPath),
    natEcon: readJson(path.join(root, 'public/data/economy/national.json')),
    seoulGov: readJson(path.join(root, 'public/data/gov/seoul-gov.json')),
    koreaGov: readJson(path.join(root, 'public/data/gov/korea-gov.json')),
    demographyData: loadDemographyData(root),
    socialProblemsData: loadSocialProblemsData(root),
    epidemiologyData: loadEpidemiologyData(root),
    climateEnergyData: loadClimateEnergyData(root),
    housingCreditData: loadHousingCreditData(root),
    transitLogisticsData: loadTransitLogisticsData(root),
  };
  if (root === REPO_ROOT) cachedDefaultData = data;
  return data;
}

function unitSidoShort(u) {
  if (u.short === '전남광주') return u.type === '구' ? '광주' : '전남';
  return u.short;
}

function regionLabelEn(region) {
  const r = safeStr(region, 32).trim();
  const norm = r.toLowerCase();
  if (!norm || norm === 'all' || norm === '전국') return 'nationwide';
  if (norm === '서울' || norm === 'seoul') return 'Seoul';
  return SIDO_EN[r] || r;
}

function regionLabelKo(region) {
  const r = safeStr(region, 32).trim();
  const norm = r.toLowerCase();
  if (!norm || norm === 'all') return '전국';
  if (norm === 'seoul') return '서울';
  return r;
}

const SEOUL_SHARE_KEYS = govModel.SECTORS.map(([id]) => id);
const NATION_SHARE_KEYS = govNation.NSECTORS.map(([id]) => id);

function pickShare(baseShare, patchShare, keys, defaults) {
  const out = {};
  const hasPatchObj = Boolean(patchShare) && typeof patchShare === 'object' && !Array.isArray(patchShare);
  for (const k of keys) {
    const baseVal = clamp(finiteOr(baseShare?.[k], defaults[k]), 0, 1e6);
    const raw = hasPatchObj && Object.hasOwn(patchShare, k) ? patchShare[k] : baseVal;
    out[k] = clamp(finiteOr(raw, baseVal), 0, 1e6);
  }
  return out;
}

function normalizeSeoulPolicyPatch(current, patch) {
  const base = current && typeof current === 'object' ? current : govModel.DEFAULT_POLICY;
  const cleanBase = {
    wfh: finiteOr(base.wfh, govModel.DEFAULT_POLICY.wfh),
    fare: finiteOr(base.fare, govModel.DEFAULT_POLICY.fare),
    tax: finiteOr(base.tax, govModel.DEFAULT_POLICY.tax),
    housing: base.housing ? 1 : 0,
    equity: finiteOr(base.equity, govModel.DEFAULT_POLICY.equity),
    share: pickShare(base.share, null, SEOUL_SHARE_KEYS, govModel.DEFAULT_SHARE),
  };
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return govModel.normPolicy(cleanBase);
  const merged = {
    ...cleanBase,
    share: pickShare(cleanBase.share, patch.share, SEOUL_SHARE_KEYS, govModel.DEFAULT_SHARE),
  };
  const rawWfh = patch.wfh;
  if (rawWfh !== undefined) merged.wfh = finiteOr(rawWfh, merged.wfh);
  const rawFare = patch.fare;
  if (rawFare !== undefined) merged.fare = finiteOr(rawFare, merged.fare);
  const rawTransitFare = patch.transitFare;
  if (rawTransitFare !== undefined) merged.fare = finiteOr(rawTransitFare, merged.fare);
  const rawTax = patch.tax;
  if (rawTax !== undefined) merged.tax = finiteOr(rawTax, merged.tax);
  const rawLocalTax = patch.localTax;
  if (rawLocalTax !== undefined) merged.tax = finiteOr(rawLocalTax, merged.tax);
  const rawHousing = patch.housing;
  if (rawHousing !== undefined) {
    merged.housing = typeof rawHousing === 'boolean' ? (rawHousing ? 1 : 0) : finiteOr(rawHousing, merged.housing);
  }
  const rawEquity = patch.equity;
  if (rawEquity !== undefined) merged.equity = finiteOr(rawEquity, merged.equity);
  return govModel.normPolicy(merged);
}

function normalizeNationPolicyPatch(current, patch) {
  const base = current && typeof current === 'object' ? current : DEFAULT_NATION_POLICY;
  const cleanBase = {
    tax: finiteOr(base.tax, DEFAULT_NATION_POLICY.tax),
    local: finiteOr(base.local, DEFAULT_NATION_POLICY.local),
    balance: finiteOr(base.balance, DEFAULT_NATION_POLICY.balance),
    share: pickShare(base.share, null, NATION_SHARE_KEYS, govNation.NDEFAULT_SHARE),
  };
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return govNation.normNation(cleanBase);
  const rawTax = patch.tax;
  const rawLocal = patch.local;
  const rawBalance = patch.balance;
  const merged = {
    tax: rawTax !== undefined ? finiteOr(rawTax, cleanBase.tax) : cleanBase.tax,
    local: rawLocal !== undefined ? finiteOr(rawLocal, cleanBase.local) : cleanBase.local,
    balance: rawBalance !== undefined ? finiteOr(rawBalance, cleanBase.balance) : cleanBase.balance,
    share: pickShare(cleanBase.share, patch.share, NATION_SHARE_KEYS, govNation.NDEFAULT_SHARE),
  };
  return govNation.normNation(merged);
}

function exposeSeoulPolicy(p) {
  return {
    wfh: r3(finiteOr(p.wfh, govModel.DEFAULT_POLICY.wfh)),
    fare: r3(finiteOr(p.fare, govModel.DEFAULT_POLICY.fare)),
    transitFare: r3(finiteOr(p.fare, govModel.DEFAULT_POLICY.fare)),
    tax: r3(finiteOr(p.tax, govModel.DEFAULT_POLICY.tax)),
    localTax: r3(finiteOr(p.tax, govModel.DEFAULT_POLICY.tax)),
    housing: p.housing ? 1 : 0,
    equity: r3(finiteOr(p.equity, govModel.DEFAULT_POLICY.equity)),
    share: Object.fromEntries(SEOUL_SHARE_KEYS.map(k => [k, r3(finiteOr(p.share?.[k], govModel.DEFAULT_SHARE[k]))])),
  };
}

function exposeNationPolicy(p) {
  return {
    tax: r3(finiteOr(p.tax, DEFAULT_NATION_POLICY.tax)),
    local: r3(finiteOr(p.local, DEFAULT_NATION_POLICY.local)),
    balance: r3(finiteOr(p.balance, DEFAULT_NATION_POLICY.balance)),
    share: Object.fromEntries(NATION_SHARE_KEYS.map(k => [k, r3(finiteOr(p.share?.[k], govNation.NDEFAULT_SHARE[k]))])),
  };
}

function normalizeEconPolicyPatch(current, patch) {
  const out = { ...current };
  if (!patch || typeof patch !== 'object') return out;
  const rawBaseRate = patch.baseRate;
  const rawInterestRate = rawBaseRate === undefined ? patch.interestRate : undefined;
  if (rawBaseRate !== undefined || rawInterestRate !== undefined) {
    const raw = rawBaseRate !== undefined ? rawBaseRate : rawInterestRate;
    if (raw === null) delete out.baseRate;
    else out.baseRate = r3(clamp(finiteOr(raw, econ.DEFAULT_POLICY.baseRate), 0.25, 12));
  }
  const rawMinWage = patch.minWage;
  if (rawMinWage !== undefined) {
    if (rawMinWage === null) delete out.minWage;
    else out.minWage = Math.round(clamp(finiteOr(rawMinWage, econ.DEFAULT_POLICY.minWage), 5000, 30000));
  }
  const rawVat = patch.vat;
  if (rawVat !== undefined) {
    if (rawVat === null) delete out.vat;
    else out.vat = r3(clamp(finiteOr(rawVat, econ.DEFAULT_POLICY.vat), 0, 0.25));
  }
  const rawIncomeTaxScale = patch.incomeTaxScale;
  if (rawIncomeTaxScale !== undefined) {
    if (rawIncomeTaxScale === null) delete out.incomeTaxScale;
    else out.incomeTaxScale = r3(clamp(finiteOr(rawIncomeTaxScale, 1), 0.5, 1.8));
  }
  const rawBasicPension = patch.basicPension;
  if (rawBasicPension !== undefined) {
    if (rawBasicPension === null) delete out.basicPension;
    else out.basicPension = Math.round(clamp(finiteOr(rawBasicPension, econ.DEFAULT_POLICY.basicPension), 0, 2000000));
  }
  const rawRentCapPct = patch.rentCapPct;
  if (rawRentCapPct !== undefined) {
    out.rentCapPct = rawRentCapPct === null ? null : r2(clamp(finiteOr(rawRentCapPct, 5), 0, 20));
  }
  const rawCommRentCapPct = patch.commRentCapPct;
  if (rawCommRentCapPct !== undefined) {
    out.commRentCapPct = rawCommRentCapPct === null ? null : r2(clamp(finiteOr(rawCommRentCapPct, 5), 0, 20));
  }
  const rawSmallBizSubsidy = patch.smallBizSubsidy;
  if (rawSmallBizSubsidy !== undefined) {
    if (rawSmallBizSubsidy === null) delete out.smallBizSubsidy;
    else out.smallBizSubsidy = Math.round(clamp(finiteOr(rawSmallBizSubsidy, 0), 0, 3000000));
  }
  const rawAutoRate = patch.autoRate;
  if (rawAutoRate !== undefined) {
    out.autoRate = Boolean(rawAutoRate);
  }
  const rawWfh = patch.wfh;
  if (rawWfh !== undefined) {
    if (rawWfh === null) delete out.wfh;
    else out.wfh = r3(clamp(finiteOr(rawWfh, 0), 0, 0.45));
  }
  return out;
}

const COGNITION_FORBIDDEN_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

function defaultCognition() {
  return {
    sampleCount: 0,
    roleShares: {},
    norms: {},
    civicNorms: {},
    replanRate: 0,
    replanCountTotal: 0,
    normSpreadCount: 0,
  };
}

function sanitizeUnitMap(rawObj, maxKeys = 16) {
  const out = {};
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return out;
  let count = 0;
  for (const k of Object.getOwnPropertyNames(rawObj)) {
    if (count >= maxKeys) break;
    const cleanKey = (typeof k === 'string' ? k : '').trim().slice(0, 32).trim();
    if (!cleanKey || COGNITION_FORBIDDEN_KEYS.has(cleanKey)) continue;
    const n = safeNum(rawObj[k]);
    if (Number.isFinite(n)) {
      out[cleanKey] = r4(clamp(n, 0, 1));
      count++;
    }
  }
  return out;
}

function sanitizeCognition(prev, rawCog) {
  const base = prev && typeof prev === 'object'
    ? {
        sampleCount: cleanZero(Math.max(0, Math.floor(finiteOr(prev.sampleCount, 0)))),
        roleShares: sanitizeUnitMap(prev.roleShares, 16),
        norms: sanitizeUnitMap(prev.norms, 16),
        civicNorms: sanitizeUnitMap(prev.civicNorms, 16),
        replanRate: r4(clamp(finiteOr(prev.replanRate, 0), 0, 1)),
        replanCountTotal: cleanZero(Math.max(0, Math.floor(finiteOr(prev.replanCountTotal, 0)))),
        normSpreadCount: cleanZero(Math.max(0, Math.floor(finiteOr(prev.normSpreadCount, 0)))),
      }
    : defaultCognition();
  if (!rawCog || typeof rawCog !== 'object' || Array.isArray(rawCog)) return base;
  const sampleCountNum = safeNum(rawCog.sampleCount);
  if (Number.isFinite(sampleCountNum)) {
    base.sampleCount = cleanZero(Math.max(0, Math.floor(sampleCountNum)));
  }
  const rawRoleShares = rawCog.roleShares;
  if (rawRoleShares && typeof rawRoleShares === 'object' && !Array.isArray(rawRoleShares)) {
    base.roleShares = sanitizeUnitMap(rawRoleShares, 16);
  }
  const rawNorms = rawCog.norms;
  if (rawNorms && typeof rawNorms === 'object' && !Array.isArray(rawNorms)) {
    base.norms = sanitizeUnitMap(rawNorms, 16);
  }
  const rawCivicNorms = rawCog.civicNorms;
  if (rawCivicNorms && typeof rawCivicNorms === 'object' && !Array.isArray(rawCivicNorms)) {
    base.civicNorms = sanitizeUnitMap(rawCivicNorms, 16);
  }
  const replanRateNum = safeNum(rawCog.replanRate);
  if (Number.isFinite(replanRateNum)) {
    base.replanRate = r4(clamp(replanRateNum, 0, 1));
  }
  const replanCountNum = safeNum(rawCog.replanCountTotal);
  if (Number.isFinite(replanCountNum)) {
    base.replanCountTotal = cleanZero(Math.max(0, Math.floor(replanCountNum)));
  }
  const normSpreadNum = safeNum(rawCog.normSpreadCount);
  if (Number.isFinite(normSpreadNum)) {
    base.normSpreadCount = cleanZero(Math.max(0, Math.floor(normSpreadNum)));
  }
  return base;
}

function defaultMicro() {
  return {
    gameDay: 0,
    hour: 0,
    agents: 0,
    activities: {},
    hotTiles: [],
    avgCongestion: 0,
    sentiment: {
      meanMood: 0,
      lonelyRate: 0,
      stressRate: 0,
      sampleCount: 0,
    },
    cognition: defaultCognition(),
  };
}

// A service restart in the middle of a quarter hour is not an extra opinion round.
function validServed(s) {
  return s?.v === 1 && typeof s.instance === 'string' && /^[0-9a-f]{32}$/.test(s.instance)
    && Number.isSafeInteger(s.rev) && s.rev >= 0 && Math.floor(s.rev / 96) <= 1000000;
}

function sanitizeMicro(prev, raw) {
  const base = prev
    ? {
        ...prev,
        activities: { ...prev.activities },
        sentiment: { ...prev.sentiment },
        cognition: sanitizeCognition(prev.cognition, null),
        hotTiles: prev.hotTiles.slice(),
      }
    : defaultMicro();
  if (!raw || typeof raw !== 'object') return base;
  const rawClockVal = raw.clock;
  const rawClock = rawClockVal && typeof rawClockVal === 'object' && !Array.isArray(rawClockVal) ? rawClockVal : null;
  const rawGameDay = raw.gameDay;
  const rawDay = rawGameDay !== undefined ? rawGameDay : rawClock?.day;
  const dayNum = safeNum(rawDay);
  if (Number.isFinite(dayNum)) {
    base.gameDay = cleanZero(Math.max(0, Math.floor(dayNum)));
  }
  const rawHourVal = raw.hour;
  const rawHour = rawHourVal !== undefined ? rawHourVal : rawClock?.hour;
  const hourNum = safeNum(rawHour);
  if (Number.isFinite(hourNum)) {
    base.hour = r2(clamp(hourNum, 0, 24));
  }
  const agentsNum = safeNum(raw.agents);
  if (Number.isFinite(agentsNum)) {
    base.agents = cleanZero(Math.max(0, Math.floor(agentsNum)));
  }
  const congNum = safeNum(raw.avgCongestion);
  if (Number.isFinite(congNum)) {
    base.avgCongestion = r3(clamp(congNum, 0, 1));
  }
  const rawActivities = raw.activities;
  if (rawActivities && typeof rawActivities === 'object' && !Array.isArray(rawActivities)) {
    const acts = {};
    let count = 0;
    for (const k of Object.getOwnPropertyNames(rawActivities)) {
      if (count >= 24) break;
      const cleanKey = (typeof k === 'string' ? k : '').trim().slice(0, 32).trim();
      if (!cleanKey || COGNITION_FORBIDDEN_KEYS.has(cleanKey)) continue;
      const num = safeNum(rawActivities[k]);
      if (Number.isFinite(num) && num >= 0) {
        acts[cleanKey] = r4(clamp(num, 0, 1e9));
        count++;
      }
    }
    base.activities = acts;
  }
  const rawHotTiles = raw.hotTiles;
  let rawHot = null;
  if (Array.isArray(rawHotTiles)) {
    rawHot = rawHotTiles;
  } else {
    const rawHotTilesSnake = raw.hot_tiles;
    if (Array.isArray(rawHotTilesSnake)) {
      rawHot = rawHotTilesSnake;
    }
  }
  if (rawHot) {
    base.hotTiles = rawHot.slice(0, 20).map(t => {
      if (Array.isArray(t) && t.length >= 2) {
        return {
          tile: safeStr(t[0], 32),
          region: null,
          count: cleanZero(Math.max(0, Math.floor(finiteOr(t[1], 0)))),
        };
      }
      if (t && typeof t === 'object') {
        const regStr = safeStr(t.region, 32);
        return {
          tile: safeStr(t.tile ?? t.id, 64),
          region: regStr || null,
          count: cleanZero(Math.max(0, Math.floor(finiteOr(t.count ?? t.agents ?? 0, 0)))),
        };
      }
      return { tile: safeStr(t, 32), region: null, count: 0 };
    });
  }
  const rawSentiment = raw.sentiment;
  const sentimentObj = (rawSentiment && typeof rawSentiment === 'object' && !Array.isArray(rawSentiment))
    ? rawSentiment
    : null;
  if (sentimentObj) {
    const meanMoodNum = safeNum(sentimentObj.meanMood);
    if (Number.isFinite(meanMoodNum)) {
      base.sentiment.meanMood = r3(clamp(meanMoodNum, -1, 1));
    }
    const lonelyRateNum = safeNum(sentimentObj.lonelyRate);
    if (Number.isFinite(lonelyRateNum)) {
      base.sentiment.lonelyRate = r3(clamp(lonelyRateNum, 0, 1));
    }
    const stressRateNum = safeNum(sentimentObj.stressRate);
    if (Number.isFinite(stressRateNum)) {
      base.sentiment.stressRate = r3(clamp(stressRateNum, 0, 1));
    }
    const sentSampleNum = safeNum(sentimentObj.sampleCount);
    if (Number.isFinite(sentSampleNum)) {
      base.sentiment.sampleCount = cleanZero(Math.max(0, Math.floor(sentSampleNum)));
    }
  }
  const rawTopCog = raw.cognition;
  const rawSentCog = sentimentObj ? sentimentObj.cognition : null;
  const rawCog = (rawTopCog && typeof rawTopCog === 'object' && !Array.isArray(rawTopCog))
    ? rawTopCog
    : (rawSentCog && typeof rawSentCog === 'object' && !Array.isArray(rawSentCog))
      ? rawSentCog
      : null;
  if (rawCog) {
    base.cognition = sanitizeCognition(base.cognition, rawCog);
  }
  return base;
}

function buildOpinionCohort(seed, sidos) {
  const perSido = 5;
  const people = [];
  for (let p = 0; p < sidos.length; p++) {
    const sido = sidos[p];
    for (let j = 0; j < perSido; j++) {
      const id = people.length;
      const uAge = econ.u01(seed, 'op-age', p, j);
      const age = Math.floor(20 + uAge * 58);
      const uRole = econ.u01(seed, 'op-role', p, j);
      const role = age >= 65 ? 'retiree' : uRole < 0.65 ? 'worker' : uRole < 0.85 ? 'self_employed' : 'other';
      people.push({
        id,
        prov: p,
        sido,
        age,
        role,
        traits: {
          openness: r3(econ.u01(seed, 'op-o', p, j)),
          agreeableness: r3(econ.u01(seed, 'op-a', p, j)),
          conscientiousness: r3(econ.u01(seed, 'op-c', p, j)),
        },
      });
    }
  }
  const edges = [];
  for (let i = 0; i < people.length; i++) {
    const p = people[i].prov;
    const base = p * perSido;
    const nextInProv = base + ((i - base + 1) % perSido);
    if (nextInProv !== i) edges.push([i, nextInProv]);
    const crossProv = (p + 1 + Math.floor(econ.u01(seed, 'op-edge', i) * Math.max(1, sidos.length - 1))) % sidos.length;
    const crossId = crossProv * perSido + (i % perSido);
    if (crossId !== i) edges.push([i, crossId]);
  }
  const x = {};
  for (const t of OPINION_TOPICS) {
    x[t] = people.map(a => r4(clamp((econ.u01(seed, 'op-init', t, a.id) - 0.5) * 0.6, -1, 1)));
  }
  return { people, edges, x };
}

function serializeEconState(st) {
  return {
    week: st.week,
    E: Array.from(st.E),
    D: Array.from(st.D),
    O: Array.from(st.O),
    V: Array.from(st.V),
    shock: Array.from(st.shock),
    agg: st.agg,
    U: st.U,
    w: Array.from(st.w),
    p: Array.from(st.p),
    Rres: Array.from(st.Rres),
    Rcom: Array.from(st.Rcom),
    cpi: st.cpi,
    hist: Array.from(st.hist),
    pie: st.pie,
    rate: st.rate,
    mw: st.mw,
    closed: Array.from(st.closed),
    opened: Array.from(st.opened),
    hires: st.hires,
    seps: st.seps,
    rg: st.rg ? Array.from(st.rg) : null,
  };
}

function sanitizeNumericDict(rawObj) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return undefined;
  const out = Object.create(null);
  let hasAny = false;
  for (const k of Object.getOwnPropertyNames(rawObj)) {
    const cleanKey = (typeof k === 'string' ? k : '').trim().slice(0, 64).trim();
    if (!cleanKey || COGNITION_FORBIDDEN_KEYS.has(cleanKey)) continue;
    const n = safeNum(rawObj[k]);
    if (Number.isFinite(n)) {
      out[cleanKey] = cleanZero(n);
      hasAny = true;
    }
  }
  return hasAny ? Object.assign({}, out) : undefined;
}

function sanitizeCalibrationLedgerEntry(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
  const rawScopeVal = e.scope;
  const rawScope = typeof rawScopeVal === 'string' ? rawScopeVal.trim().slice(0, 32).trim() : '';
  if (!rawScope || COGNITION_FORBIDDEN_KEYS.has(rawScope)) return null;

  const cleanAdj = [];
  const rawAdjustments = e.adjustments;
  if (Array.isArray(rawAdjustments)) {
    const adjLim = Math.min(rawAdjustments.length, 64);
    for (let i = 0; i < adjLim; i++) {
      if (!Object.hasOwn(rawAdjustments, i)) continue;
      const a = rawAdjustments[i];
      if (!a || typeof a !== 'object' || Array.isArray(a)) continue;
      const rawMetric = a.metric;
      const metric = typeof rawMetric === 'string' ? rawMetric.trim().slice(0, 64).trim() : '';
      if (!metric || COGNITION_FORBIDDEN_KEYS.has(metric)) continue;
      const measured = safeNum(a.measured);
      const priorEstimated = safeNum(a.priorEstimated);
      const posteriorEstimated = safeNum(a.posteriorEstimated);
      const innovation = safeNum(a.innovation);
      const appliedNudge = safeNum(a.appliedNudge);
      const item = {
        metric,
        measured: Number.isFinite(measured) ? cleanZero(measured) : null,
        priorEstimated: Number.isFinite(priorEstimated) ? cleanZero(priorEstimated) : null,
        posteriorEstimated: Number.isFinite(posteriorEstimated) ? cleanZero(posteriorEstimated) : null,
        innovation: Number.isFinite(innovation) ? cleanZero(innovation) : null,
        appliedNudge: Number.isFinite(appliedNudge) ? cleanZero(appliedNudge) : null,
      };
      const rawTargetField = a.targetField;
      if (typeof rawTargetField === 'string' && rawTargetField.trim()) {
        item.targetField = rawTargetField.trim().slice(0, 32);
      }
      const rawUnit = a.unit;
      if (typeof rawUnit === 'string') item.unit = rawUnit.slice(0, 32);
      const rawSource = a.source;
      if (typeof rawSource === 'string') item.source = rawSource.slice(0, 240);
      cleanAdj.push(item);
    }
  }

  const utcMs = safeNum(e.utcMs);
  const gainK = safeNum(e.gainK);
  const baseGainK = safeNum(e.baseGainK);

  return {
    cycle: cleanZero(Math.max(0, Math.floor(finiteOr(e.cycle, 0)))),
    utcMs: Number.isFinite(utcMs) ? cleanZero(utcMs) : null,
    scope: rawScope,
    week: cleanZero(Math.max(0, Math.floor(finiteOr(e.week, 0)))),
    gameDay: cleanZero(Math.max(0, Math.floor(finiteOr(e.gameDay, 0)))),
    gainK: Number.isFinite(gainK) ? clamp(gainK, 0, 1) : 0,
    baseGainK: Number.isFinite(baseGainK) ? clamp(baseGainK, 0, 1) : undefined,
    shockDampened: Boolean(e.shockDampened),
    policyDampened: Boolean(e.policyDampened),
    forced: Boolean(e.forced),
    priorEstimated: sanitizeNumericDict(e.priorEstimated),
    posteriorEstimated: sanitizeNumericDict(e.posteriorEstimated),
    adjustments: cleanAdj,
    estimated: true,
  };
}

function parseFloat64Array(arr, len) {
  if (!Array.isArray(arr) || arr.length !== len) return null;
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    if (!Object.hasOwn(arr, i)) return null;
    const num = safeNum(arr[i]);
    if (!Number.isFinite(num)) return null;
    out[i] = num;
  }
  return out;
}

function restoreEconState(B, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const G = B.gus.length;
  const S = B.sectors.length;
  const GS = G * S;

  const rawWeek = raw.week;
  if (!Number.isInteger(rawWeek) || rawWeek < 0) return null;

  const E = parseFloat64Array(raw.E, GS);
  const D = E ? parseFloat64Array(raw.D, GS) : null;
  const O = D ? parseFloat64Array(raw.O, GS) : null;
  const V = O ? parseFloat64Array(raw.V, GS) : null;
  const shock = V ? parseFloat64Array(raw.shock, GS) : null;
  const w = shock ? parseFloat64Array(raw.w, S) : null;
  const p = w ? parseFloat64Array(raw.p, S) : null;
  const Rres = p ? parseFloat64Array(raw.Rres, G) : null;
  const Rcom = Rres ? parseFloat64Array(raw.Rcom, G) : null;
  const hist = Rcom ? parseFloat64Array(raw.hist, 52) : null;
  const closed = hist ? parseFloat64Array(raw.closed, GS) : null;
  const opened = closed ? parseFloat64Array(raw.opened, GS) : null;
  if (!opened) return null;

  const rawRg = raw.rg;
  let rg = null;
  if (rawRg !== null && rawRg !== undefined) {
    rg = parseFloat64Array(rawRg, G);
    if (!rg) return null;
  }

  const agg = safeNum(raw.agg);
  const U = safeNum(raw.U);
  const cpi = safeNum(raw.cpi);
  const pie = safeNum(raw.pie);
  const rate = safeNum(raw.rate);
  const mw = safeNum(raw.mw);
  if (
    !Number.isFinite(agg) ||
    !Number.isFinite(U) ||
    !Number.isFinite(cpi) ||
    !Number.isFinite(pie) ||
    !Number.isFinite(rate) ||
    !Number.isFinite(mw)
  ) {
    return null;
  }

  const hires = cleanZero(finiteOr(raw.hires, 0));
  const seps = cleanZero(finiteOr(raw.seps, 0));

  const st = {
    week: cleanZero(rawWeek),
    E,
    D,
    O,
    V,
    shock,
    agg,
    U,
    w,
    p,
    Rres,
    Rcom,
    cpi,
    hist,
    pie,
    rate,
    mw,
    closed,
    opened,
    hires,
    seps,
    last: null,
  };
  if (rg) st.rg = rg;
  return st;
}

const SEOUL_GU_SET = new Set(SEOUL_GU_NAMES);
const SEOUL_GU_CODE_SET = new Set([
  '11110', '11140', '11170', '11200', '11215', '11230', '11260', '11290', '11305', '11320',
  '11350', '11380', '11410', '11440', '11470', '11500', '11530', '11545', '11560', '11590',
  '11620', '11650', '11680', '11710', '11740',
]);

function normalizeShockRegion(region) {
  const trimmed = safeStr(region, 32).trim();
  return (trimmed || 'all').toLowerCase();
}

function extractSeoulGuName(normalizedRegion) {
  if (!normalizedRegion) return '';
  if (
    normalizedRegion.startsWith('서울/') ||
    normalizedRegion.startsWith('서울 ') ||
    normalizedRegion.startsWith('서울특별시/') ||
    normalizedRegion.startsWith('서울특별시 ') ||
    normalizedRegion.startsWith('seoul/') ||
    normalizedRegion.startsWith('seoul ')
  ) {
    return normalizedRegion.replace(/^(?:서울(?:특별시)?|seoul)[/\s]+/, '').trim();
  }
  return normalizedRegion;
}

function isSeoulGuRegion(normalizedRegion) {
  const gu = extractSeoulGuName(normalizedRegion);
  return Boolean(gu) && (SEOUL_GU_SET.has(gu) || SEOUL_GU_CODE_SET.has(gu));
}

function isNationalOrSeoulWideRegion(normalizedRegion) {
  return (
    normalizedRegion === 'all' ||
    normalizedRegion === '전국' ||
    normalizedRegion === 'korea' ||
    normalizedRegion === '대한민국' ||
    normalizedRegion === '서울' ||
    normalizedRegion === '서울특별시' ||
    normalizedRegion === 'seoul'
  );
}

function canonicalShockRegionKey(region) {
  const r = normalizeShockRegion(region);
  if (r === 'all' || r === '전국' || r === 'korea' || r === '대한민국') return 'all';
  if (r === 'seoul' || r === '서울' || r === '서울특별시') return '서울';
  if (isSeoulGuRegion(r)) return extractSeoulGuName(r);
  return r;
}

function shockMatchesSeoul(shock) {
  const r = normalizeShockRegion(shock?.region);
  return isNationalOrSeoulWideRegion(r) || isSeoulGuRegion(r);
}

function shockMatchesSido(shock, sido) {
  const r = normalizeShockRegion(shock?.region);
  if (r === 'all' || r === '전국' || r === 'korea' || r === '대한민국') return true;
  const s = safeStr(sido, 32).trim().toLowerCase();
  if (!s) return false;
  if (s === '서울' && (r === 'seoul' || r === '서울특별시' || isSeoulGuRegion(r))) return true;
  return r === s;
}

export class MacroEngine {
  constructor(options = {}) {
    const data = options.data || loadDefaultMacroData(options.root || REPO_ROOT);
    this.seoulEcon = data.seoulEcon;
    this.natEcon = data.natEcon;
    this.seoulGov = data.seoulGov;
    this.koreaGov = data.koreaGov;
    this.demographyData = data.demographyData || loadDemographyData(options.root || REPO_ROOT);
    this.socialProblemsData = data.socialProblemsData || loadSocialProblemsData(options.root || REPO_ROOT);
    this.epidemiologyData = data.epidemiologyData || loadEpidemiologyData(options.root || REPO_ROOT);
    this.climateEnergyData = data.climateEnergyData || loadClimateEnergyData(options.root || REPO_ROOT);
    this.housingCreditData = data.housingCreditData || loadHousingCreditData(options.root || REPO_ROOT);
    this.transitLogisticsData = data.transitLogisticsData || loadTransitLogisticsData(options.root || REPO_ROOT);

    this.seed = sanitizeSeed(options.seed, DEFAULT_SEED);
    this.week = 0;
    this.gameDay = 0;

    this.seoulEconState = econ.initState(this.seoulEcon);
    this.natEconState = econ.initState(this.natEcon);
    this.demographyState = initDemographyState(this.demographyData);
    this.socialProblemsState = initSocialProblemsState(this.socialProblemsData);
    this.epidemiologyState = initEpidemiologyState(this.epidemiologyData);
    this.climateEnergyState = initClimateEnergyState(this.climateEnergyData);
    this.housingCreditState = initHousingCreditState(this.housingCreditData);
    this.transitLogisticsState = initTransitLogisticsState(this.transitLogisticsData);

    this.seoulPolicy = normalizeSeoulPolicyPatch(govModel.DEFAULT_POLICY, options.seoulPolicy || {});
    this.nationPolicy = govNation.normNation(options.nationPolicy || {});
    this.econPolicy = normalizeEconPolicyPatch({}, options.econPolicy || {});

    this.shocks = [];
    this.shockSeq = 0;
    this.news = [];
    this.newsSeq = 0;
    this.micro = defaultMicro();

    this.anchorsPath = options.anchorsPath
      ? path.resolve(String(options.anchorsPath))
      : DEFAULT_ANCHORS_PATH;
    this.anchors = options.anchors && typeof options.anchors === 'object'
      ? options.anchors
      : loadKoreanAnchors(this.anchorsPath);
    const calibOpt = options.calibration && typeof options.calibration === 'object' ? options.calibration : {};
    this.calibration = {
      enabled: calibOpt.enabled !== undefined ? Boolean(calibOpt.enabled) : true,
      cycles: 0,
      autoEveryWeeks: calibOpt.autoEveryWeeks !== undefined
        ? Math.max(0, Math.min(52, Math.floor(finiteOr(calibOpt.autoEveryWeeks, 4))))
        : 4,
      lastUtcMs: null,
      anchorsReloadCount: 0,
      anchorsReloadedUtcMs: null,
      ledger: [],
    };

    this.opinionCohort = buildOpinionCohort(this.seed, this.natEcon.gus);
    this.opinion = this._summarizeOpinion();

    this.seoulGovEval = null;
    this.nationGovEval = null;
    this._reevaluateGovernance();
    this._updateOpinion(0);
  }

  _effectiveSeoulGovData() {
    const active = this._activeShocks();
    let commuteMult = 1 + clamp(this.micro.avgCongestion, 0, 1) * 0.12;
    for (const s of active) {
      if (!shockMatchesSeoul(s)) continue;
      if (s.kind === 'transit_strike') commuteMult += 0.28 * s.severity;
      if (s.kind === 'weather') commuteMult += 0.1 * s.severity;
      if (s.kind === 'heatwave') commuteMult += 0.05 * s.severity;
    }
    commuteMult = clamp(commuteMult, 0.85, 1.6);
    if (commuteMult === 1) return this.seoulGov;
    const scaleGrp = rows => rows.map(([cnt, cm, ts, kids]) => [cnt, cm * commuteMult, ts, kids]);
    return {
      ...this.seoulGov,
      gus: this.seoulGov.gus.map(g => ({
        ...g,
        grp: {
          base: scaleGrp(g.grp.base),
          housing: scaleGrp(g.grp.housing),
        },
      })),
    };
  }

  _reevaluateGovernance() {
    const seoulEval = govModel.evaluate(this._effectiveSeoulGovData(), this.seoulPolicy);
    const nationEval = govNation.evaluateNation(this.koreaGov, this.nationPolicy);

    const active = this._activeShocks();
    const cong = clamp(this.micro.avgCongestion || 0, 0, 1);

    // Apply bounded shock and congestion service-load multipliers to Seoul 25 gu
    const seoulActive = active.filter(shockMatchesSeoul);
    if (seoulActive.length > 0 || cong > 0) {
      const ti = govModel.SERVICES.findIndex(s => s[0] === 'transit');
      const hi = govModel.SERVICES.findIndex(s => s[0] === 'health');
      const fi = govModel.SERVICES.findIndex(s => s[0] === 'fire');
      let cityN = 0;
      let citySat = 0;
      let cityApp = 0;
      let anySeoulChanged = false;
      for (const g of seoulEval.gus) {
        let tMult = 1 + cong * 0.12;
        let hMult = 1;
        let fMult = 1;
        let festLift = 0;
        for (const s of seoulActive) {
          const r = normalizeShockRegion(s.region);
          const guTarget = extractSeoulGuName(r);
          const matches = isNationalOrSeoulWideRegion(r) || guTarget === g.name || guTarget === g.code;
          if (!matches) continue;
          if (s.kind === 'transit_strike') tMult += 0.35 * s.severity;
          if (s.kind === 'weather') tMult += 0.12 * s.severity;
          if (s.kind === 'heatwave') {
            hMult += 0.18 * s.severity;
            fMult += 0.12 * s.severity;
          }
          if (s.kind === 'influenza_surge') {
            hMult += 0.20 * s.severity;
          }
          if (s.kind === 'fine_dust') {
            hMult += 0.10 * s.severity;
          }
          if (s.kind === 'cold_wave') {
            hMult += 0.14 * s.severity;
            fMult += 0.10 * s.severity;
          }
          if (s.kind === 'festival') {
            tMult += 0.08 * s.severity;
            festLift += 0.8 * s.severity;
          }
        }
        tMult = clamp(tMult, 0.85, 1.85);
        hMult = clamp(hMult, 0.85, 1.5);
        fMult = clamp(fMult, 0.85, 1.5);

        const guChanged = tMult !== 1 || hMult !== 1 || fMult !== 1 || festLift !== 0;
        let sat = g.sat;
        let app = g.approval;
        if (guChanged) {
          if (ti >= 0 && tMult !== 1) g.load[ti] = r3(g.load[ti] * tMult);
          if (hi >= 0 && hMult !== 1) g.load[hi] = r3(g.load[hi] * hMult);
          if (fi >= 0 && fMult !== 1) g.load[fi] = r3(g.load[fi] * fMult);

          const penalty =
            govModel.K.scale * (0.25 * Math.log2(tMult) + 0.16 * Math.log2(hMult) + 0.1 * Math.log2(fMult)) - festLift;
          sat = clamp(g.sat - penalty, 0, 100);
          app = govModel.phi((sat - 50) / govModel.K.spread);
          g.sat = r1(sat);
          g.approval = r3(app);
          anySeoulChanged = true;
        }
        cityN += g.residents;
        citySat += g.residents * sat;
        cityApp += g.residents * app;
      }
      if (anySeoulChanged && cityN > 0) {
        seoulEval.city.sat = r1(citySat / cityN);
        seoulEval.city.approval = r3(cityApp / cityN);
      }
    }

    // Apply bounded shock service-load multipliers to National 228 sigungu
    if (active.length > 0) {
      const hi = govNation.NSERVICES.findIndex(s => s[0] === 'health');
      const fi = govNation.NSERVICES.findIndex(s => s[0] === 'fire');
      const unitsMeta = this.koreaGov.units;
      let totalPop = 0;
      let totalSat = 0;
      let totalApp = 0;
      let anyNationChanged = false;
      const origSidoByName = new Map(nationEval.sido.map(s => [s.name, s]));
      const sidoAcc = new Map();

      for (let i = 0; i < nationEval.units.length; i++) {
        const u = nationEval.units[i];
        const meta = unitsMeta[i];
        const sidoShort = unitSidoShort(meta);
        let hMult = 1;
        let fMult = 1;
        let extraSat = 0;
        for (const s of active) {
          if (!shockMatchesSido(s, sidoShort)) continue;
          if (s.kind === 'heatwave') {
            hMult += 0.16 * s.severity;
            fMult += 0.12 * s.severity;
          } else if (s.kind === 'influenza_surge') {
            hMult += 0.18 * s.severity;
          } else if (s.kind === 'fine_dust') {
            hMult += 0.10 * s.severity;
          } else if (s.kind === 'cold_wave') {
            hMult += 0.14 * s.severity;
            fMult += 0.10 * s.severity;
          } else if (s.kind === 'weather') {
            fMult += 0.08 * s.severity;
          } else if (s.kind === 'transit_strike') {
            extraSat -= 1.2 * s.severity;
          } else if (s.kind === 'festival') {
            extraSat += 0.6 * s.severity;
          }
        }
        hMult = clamp(hMult, 0.85, 1.5);
        fMult = clamp(fMult, 0.85, 1.5);
        const unitChanged = hMult !== 1 || fMult !== 1 || extraSat !== 0;
        let sat = u.sat;
        let app = u.approval;
        if (unitChanged) {
          if (hi >= 0 && hMult !== 1) u.load[hi] = r3(u.load[hi] * hMult);
          if (fi >= 0 && fMult !== 1) u.load[fi] = r3(u.load[fi] * fMult);

          const penalty = govNation.NK.scale * (govNation.NK.w[hi] * Math.log2(hMult) + govNation.NK.w[fi] * Math.log2(fMult));
          sat = clamp(u.sat - penalty + extraSat, 0, 100);
          app = govNation.phiN((sat - 50) / govNation.NK.spread);
          u.sat = r1(sat);
          u.approval = r3(app);
          anyNationChanged = true;
        }

        totalPop += meta.pop;
        totalSat += meta.pop * sat;
        totalApp += meta.pop * app;
        const sa = sidoAcc.get(meta.sido) || { name: meta.sido, pop: 0, sat: 0, app: 0, n: 0, changed: false };
        sa.pop += meta.pop;
        sa.sat += meta.pop * sat;
        sa.app += meta.pop * app;
        sa.n += 1;
        if (unitChanged) sa.changed = true;
        sidoAcc.set(meta.sido, sa);
      }

      if (anyNationChanged && totalPop > 0) {
        nationEval.nation.sat = r1(totalSat / totalPop);
        nationEval.nation.approval = r3(totalApp / totalPop);
        nationEval.sido = [...sidoAcc.values()].map(s => {
          if (!s.changed) {
            const orig = origSidoByName.get(s.name);
            if (orig) return orig;
          }
          return {
            name: s.name,
            pop: s.pop,
            n: s.n,
            sat: r1(s.sat / s.pop),
            approval: r3(s.app / s.pop),
          };
        });
      }
    }

    this.seoulGovEval = seoulEval;
    this.nationGovEval = nationEval;
  }

  _activeShocks() {
    return this.shocks.filter(s => this.gameDay >= s.startDay && this.gameDay < s.startDay + s.durationDays);
  }

  _effectiveEconPolicy(scope) {
    const base = scope === 'city' ? this.seoulEcon : this.natEcon;
    const p = { ...econ.policyAt(base, [], this.week), ...this.econPolicy };
    if (scope === 'city' && this.econPolicy.wfh === undefined) {
      p.wfh = this.seoulPolicy.wfh;
    }
    if (scope === 'nation' && this.econPolicy.incomeTaxScale === undefined) {
      p.incomeTaxScale = r3(clamp(1 + 3 * this.nationPolicy.tax, 0.5, 1.8));
    }
    for (const s of this._activeShocks()) {
      const relevant = scope === 'city' ? shockMatchesSeoul(s) : true;
      if (!relevant) continue;
      if (s.kind === 'fiscal_stimulus') {
        p.smallBizSubsidy = Math.round(clamp((p.smallBizSubsidy || 0) + 250000 * s.severity, 0, 3000000));
        p.basicPension = Math.round(clamp((p.basicPension || 349700) + 40000 * s.severity, 0, 2000000));
      }
    }
    return p;
  }

  _applyPreStepModulation(scope) {
    const B = scope === 'city' ? this.seoulEcon : this.natEcon;
    const st = scope === 'city' ? this.seoulEconState : this.natEconState;
    const G = B.gus.length;
    const S = B.sectors.length;
    const idxOf = code => B.sectors.indexOf(code);
    const foodS = idxOf('FOOD');
    const tradeS = idxOf('TRADE');
    const transS = idxOf('TRANS');
    const artsS = idxOf('ARTS');
    const utilS = idxOf('UTIL');

    // Gentle micro sentiment & congestion feedback (strictly bounded)
    const mood = this.micro.sentiment.meanMood || 0;
    const stress = this.micro.sentiment.stressRate || 0;
    const cong = this.micro.avgCongestion || 0;
    const leisureShare = finiteOr(this.micro.activities.leisure ?? this.micro.activities.out ?? 0, 0);
    let aggDelta = clamp(mood * 0.008 - stress * 0.006 - cong * 0.004 + clamp(leisureShare - 0.15, -0.15, 0.2) * 0.006, -0.015, 0.015);

    const active = this._activeShocks();
    for (const s of active) {
      const sev = clamp(s.severity, 0.05, 1);
      if (scope === 'city' && !shockMatchesSeoul(s)) continue;
      const targetGs = [];
      const normRegion = scope === 'city' ? normalizeShockRegion(s.region) : '';
      const guTarget = scope === 'city' ? extractSeoulGuName(normRegion) : '';
      for (let g = 0; g < G; g++) {
        if (scope === 'city') {
          if (
            isNationalOrSeoulWideRegion(normRegion) ||
            B.guNames[g] === guTarget ||
            B.gus[g] === guTarget
          ) {
            targetGs.push(g);
          }
        } else if (shockMatchesSido(s, B.gus[g])) {
          targetGs.push(g);
        }
      }
      if (!targetGs.length) continue;

      if (s.kind === 'weather') {
        for (const g of targetGs) {
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] - 0.018 * sev, -0.25, 0.25);
          if (artsS >= 0) st.shock[g * S + artsS] = clamp(st.shock[g * S + artsS] - 0.024 * sev, -0.25, 0.25);
          if (tradeS >= 0) st.shock[g * S + tradeS] = clamp(st.shock[g * S + tradeS] - 0.01 * sev, -0.25, 0.25);
        }
      } else if (s.kind === 'heatwave') {
        for (const g of targetGs) {
          if (utilS >= 0) st.shock[g * S + utilS] = clamp(st.shock[g * S + utilS] + 0.025 * sev, -0.25, 0.25);
          if (artsS >= 0) st.shock[g * S + artsS] = clamp(st.shock[g * S + artsS] - 0.022 * sev, -0.25, 0.25);
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] - 0.012 * sev, -0.25, 0.25);
        }
      } else if (s.kind === 'festival') {
        for (const g of targetGs) {
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] + 0.026 * sev, -0.25, 0.25);
          if (artsS >= 0) st.shock[g * S + artsS] = clamp(st.shock[g * S + artsS] + 0.032 * sev, -0.25, 0.25);
          if (tradeS >= 0) st.shock[g * S + tradeS] = clamp(st.shock[g * S + tradeS] + 0.016 * sev, -0.25, 0.25);
        }
      } else if (s.kind === 'transit_strike') {
        for (const g of targetGs) {
          if (transS >= 0) st.shock[g * S + transS] = clamp(st.shock[g * S + transS] - 0.04 * sev, -0.25, 0.25);
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] - 0.02 * sev, -0.25, 0.25);
          if (tradeS >= 0) st.shock[g * S + tradeS] = clamp(st.shock[g * S + tradeS] - 0.018 * sev, -0.25, 0.25);
        }
      } else if (s.kind === 'inflation_shock') {
        const bump = 1 + 0.008 * sev;
        if (utilS >= 0) st.p[utilS] = clamp(st.p[utilS] * bump, 0.5, 3.0);
        if (foodS >= 0) st.p[foodS] = clamp(st.p[foodS] * bump, 0.5, 3.0);
        if (transS >= 0) st.p[transS] = clamp(st.p[transS] * bump, 0.5, 3.0);
        st.pie = clamp(st.pie + 0.35 * sev, -5, 15);
      } else if (s.kind === 'fiscal_stimulus') {
        aggDelta += 0.018 * sev;
      } else if (s.kind === 'influenza_surge') {
        for (const g of targetGs) {
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] - 0.015 * sev, -0.25, 0.25);
          if (artsS >= 0) st.shock[g * S + artsS] = clamp(st.shock[g * S + artsS] - 0.02 * sev, -0.25, 0.25);
        }
      } else if (s.kind === 'fine_dust') {
        for (const g of targetGs) {
          if (artsS >= 0) st.shock[g * S + artsS] = clamp(st.shock[g * S + artsS] - 0.022 * sev, -0.25, 0.25);
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] - 0.012 * sev, -0.25, 0.25);
        }
      } else if (s.kind === 'cold_wave') {
        for (const g of targetGs) {
          if (utilS >= 0) st.shock[g * S + utilS] = clamp(st.shock[g * S + utilS] + 0.024 * sev, -0.25, 0.25);
          if (artsS >= 0) st.shock[g * S + artsS] = clamp(st.shock[g * S + artsS] - 0.018 * sev, -0.25, 0.25);
          if (foodS >= 0) st.shock[g * S + foodS] = clamp(st.shock[g * S + foodS] - 0.010 * sev, -0.25, 0.25);
        }
      }
    }

    st.agg = clamp(st.agg + aggDelta, -0.15, 0.15);
  }

  _sidoJobsChangePct() {
    const B = this.natEcon;
    const st = this.natEconState;
    const S = B.sectors.length;
    return B.gus.map((_, g) => {
      let e = 0;
      let e0 = 0;
      for (let s = 0; s < S; s++) {
        e += st.E[g * S + s];
        e0 += B.E0[g * S + s];
      }
      return e0 > 0 ? r2(((e / e0) - 1) * 100) : 0;
    });
  }

  _sidoGovMap() {
    const map = new Map();
    const units = this.koreaGov.units;
    const evalUnits = this.nationGovEval.units;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const eu = evalUnits[i];
      const short = unitSidoShort(u);
      let entry = map.get(short);
      if (!entry) {
        entry = { short, name: u.sido, pop: 0, satSum: 0, appSum: 0, sigunguCount: 0, complaints: {} };
        map.set(short, entry);
      }
      entry.pop += u.pop;
      entry.satSum += u.pop * eu.sat;
      entry.appSum += u.pop * eu.approval;
      entry.sigunguCount += 1;
      if (eu.top) entry.complaints[eu.top] = (entry.complaints[eu.top] || 0) + u.pop;
    }
    return map;
  }

  _topSeoulComplaints() {
    const counts = {};
    for (const g of this.seoulGovEval.gus) {
      if (g.top) counts[g.top] = (counts[g.top] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id, districts]) => ({
        id,
        labelKo: govModel.COMPLAINT[id] || id,
        labelEn: SEOUL_COMPLAINT_EN[id] || id,
        districts,
      }));
  }

  _topNationComplaints() {
    const popBy = {};
    const units = this.koreaGov.units;
    const evalUnits = this.nationGovEval.units;
    for (let i = 0; i < units.length; i++) {
      const top = evalUnits[i].top;
      if (top) popBy[top] = (popBy[top] || 0) + units[i].pop;
    }
    return Object.entries(popBy)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([id, affectedPop]) => ({
        id,
        labelKo: govNation.NCOMPLAINT[id] || id,
        labelEn: NATION_COMPLAINT_EN[id] || id,
        affectedPop,
      }));
  }

  _updateOpinion(rounds = 3) {
    const cohort = this.opinionCohort;
    const { people, edges, x } = cohort;
    const natInd = econ.indicators(this.natEcon, this.natEconState);
    const jobsChg = this._sidoJobsChangePct();
    const sidoMap = this._sidoGovMap();
    const satByProv = this.natEcon.gus.map(s => {
      const e = sidoMap.get(s);
      return e && e.pop > 0 ? e.satSum / e.pop : this.nationGovEval.nation.sat;
    });

    const mood = this.micro.sentiment.meanMood || 0;
    const stress = this.micro.sentiment.stressRate || 0;
    const lonely = this.micro.sentiment.lonelyRate || 0;

    const topNatComp = this._topNationComplaints()[0]?.id || null;
    const topSeoulComp = this._topSeoulComplaints()[0]?.id || null;

    // Gentle drift toward current macro + micro priors
    for (let i = 0; i < people.length; i++) {
      const a = people[i];
      const satP = satByProv[a.prov];
      const jobP = jobsChg[a.prov] || 0;
      const targetTax = clamp(
        0.04 - this.nationPolicy.tax * 3.0 + (a.role === 'retiree' ? 0.2 : 0) + (60 - satP) / 60 + mood * 0.15 - stress * 0.15,
        -1,
        1,
      );
      const targetLocal = clamp(
        (CAPITAL_SIDOS.has(a.sido) ? -0.3 : 0.28) + (60 - satP) / 45 + (a.traits.agreeableness - 0.5) * 0.35 - this.nationPolicy.local * 1.2,
        -1,
        1,
      );
      const targetJobs = clamp(
        (natInd.unemployment - 2.8) * 0.25 - jobP * 0.12 + (a.role === 'worker' || a.role === 'self_employed' ? 0.18 : -0.04) + stress * 0.2,
        -1,
        1,
      );
      const targetWfh = clamp(
        (a.role === 'worker' ? 0.35 : -0.05) + (a.traits.openness - 0.5) * 0.5 - (a.age - 42) * 0.008 + (this.seoulGovEval.city.commuteMin - 38) * 0.015 - lonely * 0.18 + this.seoulPolicy.wfh * 0.25,
        -1,
        1,
      );

      const alpha = rounds === 0 ? 0.5 : 0.22;
      x.tax[i] = clamp(x.tax[i] * (1 - alpha) + targetTax * alpha, -1, 1);
      x.local[i] = clamp(x.local[i] * (1 - alpha) + targetLocal * alpha, -1, 1);
      x.jobs[i] = clamp(x.jobs[i] * (1 - alpha) + targetJobs * alpha, -1, 1);
      x.wfh[i] = clamp(x.wfh[i] * (1 - alpha) + targetWfh * alpha, -1, 1);
    }

    const media = {
      tax: topNatComp === 'tax' ? -0.55 : topNatComp === 'welfare' ? 0.35 : 0,
      local: topNatComp && topNatComp !== 'tax' ? 0.25 : 0,
      jobs: natInd.unemployment > 3.2 || Math.min(...jobsChg) < -0.5 ? 0.5 : 0,
      wfh: topSeoulComp === 'commute' || topSeoulComp === 'transit' ? 0.45 : 0,
    };

    for (let k = 0; k < rounds; k++) {
      for (let e = 0; e < edges.length; e++) {
        if (econ.u01(this.seed, 'op-talk', this.week, k, e) > 0.35) continue;
        const [i, j] = edges[e];
        for (const t of OPINION_TOPICS) {
          const [xa, xb] = deffuant(x[t][i], x[t][j], people[i].traits, people[j].traits, { eps: 0.45, mu: 0.25 });
          x[t][i] = xa;
          x[t][j] = xb;
        }
      }
      for (const t of OPINION_TOPICS) {
        if (!media[t]) continue;
        for (let i = 0; i < people.length; i++) {
          if (econ.u01(this.seed, 'op-media', this.week, k, t, i) < 0.25) {
            x[t][i] = mediaPull(x[t][i], media[t], people[i].traits, { eps: 0.5, muMedia: 0.12 });
          }
        }
      }
    }

    this.opinion = this._summarizeOpinion();
  }

  _summarizeOpinion() {
    const { people, edges, x } = this.opinionCohort;
    const support = {};
    const mean = {};
    const sd = {};
    for (const t of OPINION_TOPICS) {
      const vals = x[t];
      const st = opinionStats(vals, edges);
      support[t] = r3(vals.filter(v => v >= 0.15).length / Math.max(1, vals.length));
      mean[t] = r3(st.mean);
      sd[t] = r3(st.sd);
    }
    return {
      support,
      mean,
      sd,
      sampleSize: people.length,
      estimated: true,
    };
  }

  _pushNews({ scope, region, topic, severity = 'info', headlineKo, headlineEn }) {
    this.newsSeq += 1;
    const item = {
      id: `n-${this.week}-${this.newsSeq}`,
      seq: this.newsSeq,
      gameDay: this.gameDay,
      week: this.week,
      scope,
      region: region || (scope === 'city' ? '서울' : '전국'),
      topic: topic || 'macro',
      severity,
      headlineKo,
      headlineEn,
      estimated: true,
    };
    this.news.push(item);
    if (this.news.length > MAX_NEWS) {
      this.news.splice(0, this.news.length - MAX_NEWS);
    }
    return item;
  }

  _emitWeeklyNews(prevCityInd, prevNatInd, prevCitySat, prevNatSat, seoulEvents, natEvents) {
    const cityInd = econ.indicators(this.seoulEcon, this.seoulEconState);
    const natInd = econ.indicators(this.natEcon, this.natEconState);
    let emitted = 0;

    // 1. Notable Seoul economy event
    const bigSeoul = seoulEvents
      .filter(e => e.type !== 'price' || Math.abs(e.value) >= 1.5)
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value) || a.id.localeCompare(b.id))[0];
    if (bigSeoul) {
      this._pushNews({
        scope: 'city',
        region: bigSeoul.guName || '서울',
        topic: bigSeoul.type,
        severity: Math.abs(bigSeoul.value) > 4 ? 'high' : 'medium',
        headlineKo: bigSeoul.text,
        headlineEn: `Seoul (${bigSeoul.guName || 'citywide'}) ${bigSeoul.type} shift recorded at ${r1(bigSeoul.value)}.`,
      });
      emitted += 1;
    }

    // 2. Notable National economy event
    const bigNat = natEvents
      .filter(e => e.type !== 'price' || Math.abs(e.value) >= 1.5)
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value) || a.id.localeCompare(b.id))[0];
    if (bigNat) {
      const regEn = regionLabelEn(bigNat.guName);
      this._pushNews({
        scope: 'nation',
        region: bigNat.guName || '전국',
        topic: bigNat.type,
        severity: Math.abs(bigNat.value) > 4 ? 'high' : 'medium',
        headlineKo: bigNat.text,
        headlineEn: `Korea (${regEn}) ${bigNat.type} update recorded at ${r1(bigNat.value)}.`,
      });
      emitted += 1;
    }

    // 3. Notable satisfaction or CPI/unemployment deltas
    const dCitySat = this.seoulGovEval.city.sat - prevCitySat;
    const dNatSat = this.nationGovEval.nation.sat - prevNatSat;
    const dCpi = natInd.cpiYoY - prevNatInd.cpiYoY;
    const dUnemp = natInd.unemployment - prevNatInd.unemployment;

    if (Math.abs(dCitySat) >= 0.4) {
      const dirKo = dCitySat > 0 ? '상승' : '하락';
      const dirEn = dCitySat > 0 ? 'rose' : 'fell';
      this._pushNews({
        scope: 'city',
        region: '서울',
        topic: 'satisfaction',
        severity: Math.abs(dCitySat) >= 1.5 ? 'high' : 'medium',
        headlineKo: `서울 시민 만족도 지수가 ${this.seoulGovEval.city.sat.toFixed(1)}점으로 ${dirKo}했습니다.`,
        headlineEn: `Seoul citizen satisfaction index ${dirEn} to ${this.seoulGovEval.city.sat.toFixed(1)}.`,
      });
      emitted += 1;
    }

    if (Math.abs(dNatSat) >= 0.4) {
      const dirKo = dNatSat > 0 ? '상승' : '하락';
      const dirEn = dNatSat > 0 ? 'rose' : 'fell';
      this._pushNews({
        scope: 'nation',
        region: '전국',
        topic: 'satisfaction',
        severity: Math.abs(dNatSat) >= 1.5 ? 'high' : 'medium',
        headlineKo: `전국 시군구 만족도 지수가 ${this.nationGovEval.nation.sat.toFixed(1)}점으로 ${dirKo}했습니다.`,
        headlineEn: `National satisfaction index ${dirEn} to ${this.nationGovEval.nation.sat.toFixed(1)}.`,
      });
      emitted += 1;
    }

    if (Math.abs(dCpi) >= 0.25 || Math.abs(dUnemp) >= 0.15) {
      this._pushNews({
        scope: 'nation',
        region: '전국',
        topic: 'macro',
        severity: 'medium',
        headlineKo: `전국 소비자물가 상승률 ${natInd.cpiYoY.toFixed(1)}%, 실업률 ${natInd.unemployment.toFixed(1)}%로 추정됩니다.`,
        headlineEn: `National CPI y/y is estimated at ${natInd.cpiYoY.toFixed(1)}% with unemployment at ${natInd.unemployment.toFixed(1)}%.`,
      });
      emitted += 1;
    }

    // 4. Periodic or fallback weekly digest so feed stays fresh
    if (emitted === 0 || this.week % 4 === 0) {
      const topSeoul = this._topSeoulComplaints()[0];
      const topKo = topSeoul ? `주요 민원은 ${topSeoul.labelKo}입니다.` : '전반적 서비스 부하가 안정적입니다.';
      const topEn = topSeoul ? `Top concern is ${topSeoul.labelEn}.` : 'Service load remains balanced.';
      this._pushNews({
        scope: 'city',
        region: '서울',
        topic: 'weekly_digest',
        severity: 'info',
        headlineKo: `${this.week}주차 서울 물가 ${cityInd.cpiYoY.toFixed(1)}%, 실업률 ${cityInd.unemployment.toFixed(1)}%, ${topKo}`,
        headlineEn: `Week ${this.week}: Seoul CPI y/y ${cityInd.cpiYoY.toFixed(1)}%, unemployment ${cityInd.unemployment.toFixed(1)}%. ${topEn}`,
      });
    }
  }

  _expireShocks() {
    const expired = [];
    const kept = [];
    for (const s of this.shocks) {
      if (this.gameDay >= s.startDay + s.durationDays) expired.push(s);
      else kept.push(s);
    }
    this.shocks = kept;
    for (const s of expired) {
      const meta = SHOCK_LABELS[s.kind] || { ko: s.kind, en: s.kind };
      const rKo = regionLabelKo(s.region);
      const rEn = regionLabelEn(s.region);
      this._pushNews({
        scope: 'shock',
        region: rKo,
        topic: s.kind,
        severity: 'info',
        headlineKo: `${rKo} ${s.label || meta.ko} 상황이 종료되었습니다.`,
        headlineEn: `${meta.en} in ${rEn} has ended.`,
      });
    }
    return expired;
  }

  _simUtcMs() {
    const baseStr = String(this.natEcon?.bakedAt || this.seoulEcon?.bakedAt || '2026-11-30');
    const baseMs = Date.parse(`${baseStr}T00:00:00Z`);
    const epoch = Number.isFinite(baseMs) ? baseMs : Date.parse('2026-11-30T00:00:00Z');
    return epoch + this.gameDay * 86400000;
  }

  _countNonDefaultPolicies(scope) {
    let count = 0;
    const baseData = scope === 'city' ? this.seoulEcon : this.natEcon;
    const baseEcon = { ...econ.DEFAULT_POLICY, ...(baseData?.policy0 || {}) };
    for (const [k, v] of Object.entries(this.econPolicy || {})) {
      if (v === undefined) continue;
      const def = baseEcon[k];
      if (typeof v === 'number' && typeof def === 'number') {
        if (Math.abs(v - def) > 1e-6) count += 1;
      } else if (v !== def) {
        count += 1;
      }
    }

    if (scope === 'city') {
      const def = govModel.DEFAULT_POLICY;
      for (const k of ['wfh', 'fare', 'tax', 'housing', 'equity']) {
        if (Math.abs(finiteOr(this.seoulPolicy?.[k], 0) - finiteOr(def[k], 0)) > 1e-4) count += 1;
      }
      for (const [k, dv] of Object.entries(def.share || {})) {
        if (Math.abs(finiteOr(this.seoulPolicy?.share?.[k], dv) - dv) > 1e-4) count += 1;
      }
    } else {
      const def = DEFAULT_NATION_POLICY;
      for (const k of ['tax', 'local', 'balance']) {
        if (Math.abs(finiteOr(this.nationPolicy?.[k], 0) - finiteOr(def[k], 0)) > 1e-4) count += 1;
      }
      for (const [k, dv] of Object.entries(def.share || {})) {
        if (Math.abs(finiteOr(this.nationPolicy?.share?.[k], dv) - dv) > 1e-4) count += 1;
      }
    }
    return count;
  }

  calibrateNow(opts = {}) {
    const cleanOpts = opts && typeof opts === 'object' ? opts : {};
    if (cleanOpts.enabled !== undefined) {
      this.calibration.enabled = Boolean(cleanOpts.enabled);
    }
    if (cleanOpts.autoEveryWeeks !== undefined) {
      this.calibration.autoEveryWeeks = Math.max(0, Math.min(52, Math.floor(finiteOr(cleanOpts.autoEveryWeeks, 4))));
    }

    if (cleanOpts.enabled === false && !cleanOpts.force) {
      return {
        ok: true,
        skipped: true,
        reason: 'calibration disabled',
        enabled: this.calibration.enabled,
        autoEveryWeeks: this.calibration.autoEveryWeeks,
        cycle: this.calibration.cycles,
        week: this.week,
        gameDay: this.gameDay,
        estimated: true,
        disclaimer: CALIBRATION_DISCLAIMER,
      };
    }

    const cycle = this.calibration.cycles + 1;
    const rawUtcMs = safeNum(cleanOpts.utcMs);
    const utcMs = Number.isFinite(rawUtcMs)
      ? cleanZero(rawUtcMs)
      : cleanOpts._deterministic
        ? this._simUtcMs()
        : Date.now();
    const rawGainK = safeNum(cleanOpts.gainK);
    const gainK = Number.isFinite(rawGainK) ? clamp(rawGainK, 0, 1) : undefined;
    const rawTargetCpiYoY = safeNum(cleanOpts.targetCpiYoY);
    const targetCpiYoY = Number.isFinite(rawTargetCpiYoY) ? clamp(rawTargetCpiYoY, -50, 100) : undefined;
    const rawTargetUnemploymentPct = safeNum(cleanOpts.targetUnemploymentPct);
    const targetUnemploymentPct = Number.isFinite(rawTargetUnemploymentPct) ? clamp(rawTargetUnemploymentPct, 0, 50) : undefined;

    const activeShocks = this._activeShocks();
    const cityShockCount = activeShocks.filter(shockMatchesSeoul).length;
    const nationShockCount = activeShocks.length;
    const cityPolicyCount = this._countNonDefaultPolicies('city');
    const nationPolicyCount = this._countNonDefaultPolicies('nation');
    const cityEffPol = this._effectiveEconPolicy('city');
    const natEffPol = this._effectiveEconPolicy('nation');

    const cityEntry = calibrateMacroState('city', this.seoulEcon, this.seoulEconState, null, this.anchors, {
      cycle,
      utcMs,
      week: this.week,
      gameDay: this.gameDay,
      gainK,
      force: cleanOpts.force,
      activeShockCount: cityShockCount,
      nonDefaultPolicyCount: cityPolicyCount,
      targetCpiYoY,
      targetUnemploymentPct,
      vat: cityEffPol.vat,
    });

    const nationEntry = calibrateMacroState('nation', this.natEcon, this.natEconState, null, this.anchors, {
      cycle,
      utcMs,
      week: this.week,
      gameDay: this.gameDay,
      gainK,
      force: cleanOpts.force,
      activeShockCount: nationShockCount,
      nonDefaultPolicyCount: nationPolicyCount,
      targetCpiYoY,
      targetUnemploymentPct,
      vat: natEffPol.vat,
    });

    const maxEntries = Math.max(
      2,
      Math.min(200, Math.floor(finiteOr(this.anchors?.assimilationDefaults?.maxLedgerEntries, 50))),
    );
    this.calibration.cycles = cycle;
    this.calibration.lastUtcMs = utcMs;
    this.calibration.ledger.push(cityEntry, nationEntry);
    if (this.calibration.ledger.length > maxEntries) {
      this.calibration.ledger.splice(0, this.calibration.ledger.length - maxEntries);
    }

    const cityPost = econ.indicators(this.seoulEcon, this.seoulEconState);
    const natPost = econ.indicators(this.natEcon, this.natEconState);

    return {
      ok: true,
      cycle,
      week: this.week,
      gameDay: this.gameDay,
      enabled: this.calibration.enabled,
      autoEveryWeeks: this.calibration.autoEveryWeeks,
      utcMs,
      anchorsUsed: {
        schema: this.anchors.schema,
        measured: Boolean(this.anchors?.measured),
        updatedAt: this.anchors.updatedAt,
        cpiYoYPct: this.anchors.economy.cpiYoYPct,
        bokInflationTargetPct: this.anchors.economy.bokInflationTargetPct,
        unemploymentRatePct: this.anchors.economy.unemploymentRatePct,
        baseRatePct: this.anchors.economy.baseRatePct,
      },
      city: cityEntry,
      nation: nationEntry,
      stateSummary: {
        city: {
          cpiYoY: r2(cityPost.cpiYoY),
          unemployment: r2(cityPost.unemployment),
          cpi: r4(cityPost.cpi),
          pie: r3(this.seoulEconState.pie),
          agg: r4(this.seoulEconState.agg),
        },
        nation: {
          cpiYoY: r2(natPost.cpiYoY),
          unemployment: r2(natPost.unemployment),
          cpi: r4(natPost.cpi),
          pie: r3(this.natEconState.pie),
          agg: r4(this.natEconState.agg),
        },
      },
      estimated: true,
      disclaimer: CALIBRATION_DISCLAIMER,
    };
  }

  reloadAnchors(opts = {}) {
    const cleanOpts = opts && typeof opts === 'object' ? opts : {};
    const prev = this.anchors;
    const res = loadKoreanAnchorsStrict(this.anchorsPath, {
      prevAnchors: prev,
      allowLargeJump: Boolean(cleanOpts.force || cleanOpts.allowLargeJump),
    });
    if (!res.ok) {
      return {
        ok: false,
        reloaded: false,
        error: res.error || 'anchors validation failed',
        errors: Array.isArray(res.errors) ? res.errors.slice() : [res.error || 'anchors validation failed'],
        updatedAt: prev?.updatedAt ?? null,
        reloadCount: this.calibration.anchorsReloadCount,
      };
    }

    const next = res.anchors;
    const changedFields = [];
    const compareFields = [
      ['updatedAt', prev?.updatedAt, next.updatedAt],
      ['economy.cpiYoYPct', prev?.economy?.cpiYoYPct, next.economy?.cpiYoYPct],
      ['economy.bokInflationTargetPct', prev?.economy?.bokInflationTargetPct, next.economy?.bokInflationTargetPct],
      ['economy.baseRatePct', prev?.economy?.baseRatePct, next.economy?.baseRatePct],
      ['economy.unemploymentRatePct', prev?.economy?.unemploymentRatePct, next.economy?.unemploymentRatePct],
      ['economy.minWageKrw', prev?.economy?.minWageKrw, next.economy?.minWageKrw],
      ['economy.basicPensionKrw', prev?.economy?.basicPensionKrw, next.economy?.basicPensionKrw],
      ['demography.nationalTfr', prev?.demography?.nationalTfr, next.demography?.nationalTfr],
      ['demography.seoulTfr', prev?.demography?.seoulTfr, next.demography?.seoulTfr],
      ['demography.nationalAge65SharePct', prev?.demography?.nationalAge65SharePct, next.demography?.nationalAge65SharePct],
      ['psycheAndSocial.lonelinessRate', prev?.psycheAndSocial?.lonelinessRate, next.psycheAndSocial?.lonelinessRate],
      ['psycheAndSocial.stressPerceptionRate', prev?.psycheAndSocial?.stressPerceptionRate, next.psycheAndSocial?.stressPerceptionRate],
      ['psycheAndSocial.meanLifeSatisfaction10', prev?.psycheAndSocial?.meanLifeSatisfaction10, next.psycheAndSocial?.meanLifeSatisfaction10],
      ['psycheAndSocial.dailyContactsMean', prev?.psycheAndSocial?.dailyContactsMean, next.psycheAndSocial?.dailyContactsMean],
      ['mobility.avgDailyTripsModelRef', prev?.mobility?.avgDailyTripsModelRef, next.mobility?.avgDailyTripsModelRef],
    ];
    for (const [field, a, b] of compareFields) {
      if (a !== b) changedFields.push(field);
    }

    const previousUpdatedAt = prev?.updatedAt ?? null;
    const utcMs = Date.now();
    this.anchors = next;
    this.calibration.anchorsReloadCount += 1;
    this.calibration.anchorsReloadedUtcMs = utcMs;

    return {
      ok: true,
      reloaded: true,
      previousUpdatedAt,
      updatedAt: next.updatedAt,
      schema: next.schema,
      reloadCount: this.calibration.anchorsReloadCount,
      reloadedUtcMs: utcMs,
      changedFields,
      anchorsSummary: {
        cpiYoYPct: next.economy.cpiYoYPct,
        bokInflationTargetPct: next.economy.bokInflationTargetPct,
        baseRatePct: next.economy.baseRatePct,
        unemploymentRatePct: next.economy.unemploymentRatePct,
        nationalTfr: next.demography.nationalTfr,
        seoulTfr: next.demography.seoulTfr,
        nationalAge65SharePct: next.demography.nationalAge65SharePct,
        lonelinessRate: next.psycheAndSocial.lonelinessRate,
        stressPerceptionRate: next.psycheAndSocial.stressPerceptionRate,
        meanLifeSatisfaction10: next.psycheAndSocial.meanLifeSatisfaction10,
      },
      measured: Boolean(next.measured),
    };
  }

  getCalibrationState() {
    const anchorsClone = JSON.parse(JSON.stringify(this.anchors));
    anchorsClone.measured = Boolean(this.anchors?.measured);
    return {
      ok: true,
      enabled: this.calibration.enabled,
      cycles: this.calibration.cycles,
      autoEveryWeeks: this.calibration.autoEveryWeeks,
      lastUtcMs: this.calibration.lastUtcMs,
      anchorsReloadCount: this.calibration.anchorsReloadCount,
      anchorsReloadedUtcMs: this.calibration.anchorsReloadedUtcMs,
      week: this.week,
      gameDay: this.gameDay,
      anchors: anchorsClone,
      summary: buildCalibrationSummary(this.calibration.ledger),
      ledger: this.calibration.ledger.map(e => ({
        ...e,
        priorEstimated: e.priorEstimated ? { ...e.priorEstimated } : undefined,
        posteriorEstimated: e.posteriorEstimated ? { ...e.posteriorEstimated } : undefined,
        adjustments: Array.isArray(e.adjustments) ? e.adjustments.map(a => ({ ...a })) : [],
      })),
      estimated: true,
      disclaimer: CALIBRATION_DISCLAIMER,
    };
  }

  _stepSingleWeek(advanceGameDay) {
    const prevCityInd = econ.indicators(this.seoulEcon, this.seoulEconState);
    const prevNatInd = econ.indicators(this.natEcon, this.natEconState);
    const prevCitySat = this.seoulGovEval.city.sat;
    const prevNatSat = this.nationGovEval.nation.sat;

    this.week += 1;
    if (advanceGameDay) {
      this.gameDay = Math.max(this.gameDay + 7, this.week * 7);
    }

    this._expireShocks();

    this._applyPreStepModulation('city');
    this._applyPreStepModulation('nation');

    const seoulPol = this._effectiveEconPolicy('city');
    const natPol = this._effectiveEconPolicy('nation');

    econ.step(this.seoulEcon, this.seoulEconState, seoulPol, `macro-seoul-${this.seed}`);
    econ.step(this.natEcon, this.natEconState, natPol, `macro-nation-${this.seed}`);

    if (
      this.calibration.enabled &&
      this.calibration.autoEveryWeeks > 0 &&
      this.week > 0 &&
      this.week % this.calibration.autoEveryWeeks === 0
    ) {
      this.calibrateNow({ _deterministic: true });
    }

    const seoulEvents = econ.weekEvents(this.seoulEcon, this.seoulEconState, this.gameDay);
    const natEvents = econ.weekEvents(this.natEcon, this.natEconState, this.gameDay);

    this._reevaluateGovernance();
    const curSeoulInd = econ.indicators(this.seoulEcon, this.seoulEconState);
    const curNatInd = econ.indicators(this.natEcon, this.natEconState);
    stepDemographyWeek(this.demographyState, {
      nationPolicy: this.nationPolicy,
      seoulPolicy: this.seoulPolicy,
      macro: {
        cpiYoY: curNatInd.cpiYoY,
        unemployment: curNatInd.unemployment,
        rentIdx: curNatInd.rentIdx,
        seoulRentIdx: curSeoulInd.rentIdx,
        sidoJobsChangePct: this._sidoJobsChangePct(),
      },
      activeShocks: this._activeShocks(),
    });
    const activeShocksNow = this._activeShocks();
    stepClimateEnergyWeek(this.climateEnergyState, {
      seoulPolicy: this.seoulPolicy,
      nationPolicy: this.nationPolicy,
      econPolicy: seoulPol,
      activeShocks: activeShocksNow,
    });
    const climateSnap = this.getClimateEnergySnapshot();
    const demoSnap = this.getDemographySnapshot();
    stepSocialProblemsWeek(this.socialProblemsState, {
      seoulPolicy: this.seoulPolicy,
      nationPolicy: this.nationPolicy,
      econPolicy: seoulPol,
      seoulGovEval: this.seoulGovEval,
      activeShocks: activeShocksNow,
      micro: this.micro,
      demography: demoSnap,
      climateEnergy: climateSnap,
    });
    stepEpidemiologyWeek(this.epidemiologyState, {
      seoulPolicy: this.seoulPolicy,
      nationPolicy: this.nationPolicy,
      econPolicy: seoulPol,
      activeShocks: activeShocksNow,
      micro: this.micro,
      demography: demoSnap,
      socialProblems: this.getSocialProblemsSnapshot(),
      climateEnergy: climateSnap,
    });
    stepHousingCreditWeek(this.housingCreditState, {
      seoulPolicy: this.seoulPolicy,
      nationPolicy: this.nationPolicy,
      econPolicy: seoulPol,
      natEconPolicy: natPol,
      seoulInd: curSeoulInd,
      natInd: curNatInd,
      seoulRres: this.seoulEconState.Rres,
      natRres: this.natEconState.Rres,
      activeShocks: activeShocksNow,
      demography: demoSnap,
    });
    stepTransitLogisticsWeek(this.transitLogisticsState, {
      seoulPolicy: this.seoulPolicy,
      nationPolicy: this.nationPolicy,
      econPolicy: seoulPol,
      activeShocks: activeShocksNow,
    });
    this._updateOpinion(3);
    this._emitWeeklyNews(prevCityInd, prevNatInd, prevCitySat, prevNatSat, seoulEvents, natEvents);
  }

  stepWeek(n = 1, { micro } = {}) {
    if (micro && typeof micro === 'object') {
      this.micro = sanitizeMicro(this.micro, micro);
    }
    const count = Math.floor(clamp(finiteOr(n, 1), 0, 260));
    for (let i = 0; i < count; i++) {
      this._stepSingleWeek(true);
    }
    if (count === 0) {
      this._expireShocks();
      this._reevaluateGovernance();
    }
    return this.getState();
  }

  syncGameDay(day) {
    const cleanDay = Math.max(this.gameDay, Math.floor(clamp(finiteOr(day, this.gameDay), 0, 1000000)));
    this.gameDay = cleanDay;
    const targetWeek = Math.floor(cleanDay / 7);
    const delta = Math.min(52, Math.max(0, targetWeek - this.week));
    for (let i = 0; i < delta; i++) {
      this._stepSingleWeek(false);
    }
    if (delta === 0) {
      const expired = this._expireShocks();
      if (expired.length) this._reevaluateGovernance();
    }
    return { gameDay: this.gameDay, week: this.week, weeksAdvanced: delta };
  }

  ingestMicro(micro) {
    const served = micro?.served;
    if (served !== undefined || this.served) {
      if (!validServed(served) || micro.gameDay !== Math.floor(served.rev / 96)
          || micro.gameDay < this.gameDay || (this.served && (served.instance !== this.served.instance || served.rev < this.served.rev))) {
        return { ok: false, error: 'world clock mismatch', estimated: true };
      }
      // Never model a missed week using a later week's population.
      const target = Math.floor(micro.gameDay / 7);
      if (target > this.week && (target !== this.week + 1 || served.rev % (7 * 96) !== 0)) {
        return { ok: false, error: 'closed week required', estimated: true };
      }
      if (served.rev === this.served?.rev) {
        return { ok: true, served: { ...this.served }, gameDay: this.gameDay, week: this.week,
          weeksAdvanced: 0, duplicate: true, estimated: true };
      }
    }
    // A sealed week may have no mind observation. Replaying it must not
    // inherit a different mood from whichever checkpoint happened to load.
    const prior = served && served.rev === (this.week + 1) * 7 * 96
      ? { ...this.micro, sentiment: defaultMicro().sentiment }
      : this.micro;
    this.micro = sanitizeMicro(prior, micro);
    let weeksAdvanced = 0;
    const gameDayNum = micro && typeof micro === 'object' ? safeNum(micro.gameDay) : Number.NaN;
    if (Number.isFinite(gameDayNum)) {
      const sync = this.syncGameDay(gameDayNum);
      weeksAdvanced = sync.weeksAdvanced;
    }
    if (weeksAdvanced === 0) {
      this._reevaluateGovernance();
      this._updateOpinion(1);
    }
    if (served) this.served = { v: 1, instance: served.instance, rev: served.rev };
    return {
      ok: true,
      ...(this.served && { served: { ...this.served } }),
      gameDay: this.gameDay,
      week: this.week,
      weeksAdvanced,
      micro: this.getMicroSummary(),
      directives: this.getDirectives(),
      estimated: true,
    };
  }

  applyPolicy(patch = {}) {
    if (!patch || typeof patch !== 'object') {
      return { ok: false, error: 'policy patch must be an object' };
    }
    // Reject the whole command before applying a policy, publishing news or
    // changing the calendar, even before the first backbone observation.
    if (patch.autoStep && (this.backboneClock || this.served)) {
      return { ok: false, error: 'use the backbone clock' };
    }
    const applied = {};
    const partsKo = [];
    const partsEn = [];

    if (patch.seoul && typeof patch.seoul === 'object') {
      this.seoulPolicy = normalizeSeoulPolicyPatch(this.seoulPolicy, patch.seoul);
      applied.seoul = exposeSeoulPolicy(this.seoulPolicy);
      partsKo.push(`서울시 정책(재택 ${Math.round(this.seoulPolicy.wfh * 100)}%, 요금 ${Math.round(this.seoulPolicy.fare * 100)}%, 지방세 ${Math.round(this.seoulPolicy.tax * 100)}%)`);
      partsEn.push(`Seoul policy (wfh ${Math.round(this.seoulPolicy.wfh * 100)}%, fare ${Math.round(this.seoulPolicy.fare * 100)}%, local tax ${Math.round(this.seoulPolicy.tax * 100)}%)`);
    }

    if (patch.nation && typeof patch.nation === 'object') {
      this.nationPolicy = normalizeNationPolicyPatch(this.nationPolicy, patch.nation);
      applied.nation = exposeNationPolicy(this.nationPolicy);
      partsKo.push(`국가 정책(세수 ${Math.round(this.nationPolicy.tax * 100)}%, 지방이전 ${Math.round(this.nationPolicy.local * 100)}%, 균형 ${Math.round(this.nationPolicy.balance * 100)}%)`);
      partsEn.push(`national policy (tax ${Math.round(this.nationPolicy.tax * 100)}%, local transfer ${Math.round(this.nationPolicy.local * 100)}%, balance ${Math.round(this.nationPolicy.balance * 100)}%)`);
    }

    if (patch.economy && typeof patch.economy === 'object') {
      this.econPolicy = normalizeEconPolicyPatch(this.econPolicy, patch.economy);
      applied.economy = { ...this.econPolicy };
      partsKo.push('거시경제 정책 레버');
      partsEn.push('macroeconomic levers');
    }

    this._reevaluateGovernance();
    this._updateOpinion(2);

    if (partsKo.length > 0) {
      this._pushNews({
        scope: 'policy',
        region: patch.nation && !patch.seoul ? '전국' : '서울',
        topic: 'policy_update',
        severity: 'medium',
        headlineKo: `${partsKo.join(', ')} 조정이 적용되었습니다.`,
        headlineEn: `Updated ${partsEn.join(', ')}.`,
      });
    }

    if (patch.autoStep) {
      const steps = typeof patch.autoStep === 'number' ? Math.max(1, Math.min(12, Math.floor(patch.autoStep))) : 1;
      this.stepWeek(steps);
    }

    return {
      ok: true,
      applied,
      state: this.getState(),
    };
  }

  applyShock(spec = {}) {
    const fail = (msg, extra = {}) => ({
      ok: false,
      error: scrubShockText(msg, 240),
      ...extra,
    });
    if (!isPlainShockObject(spec) || Object.getOwnPropertyNames(spec).length === 0) {
      return fail('shock payload must be a non-empty JSON object');
    }
    const treeErr = inspectShockTree(spec, 'shock', 0);
    if (treeErr) {
      return fail(treeErr);
    }

    let action = 'add';
    if (Object.hasOwn(spec, 'action') && spec.action !== undefined) {
      if (typeof spec.action !== 'string') {
        return fail('shock action must be a string');
      }
      action = spec.action.trim().toLowerCase();
    }
    if (action !== 'add' && action !== 'clear' && action !== 'clear_all') {
      return fail('shock action must be add, clear, or clear_all');
    }

    if (action === 'clear' || action === 'clear_all') {
      for (const skey of ['id', 'kind', 'region']) {
        if (Object.hasOwn(spec, skey) && spec[skey] !== undefined && spec[skey] !== null) {
          if (typeof spec[skey] !== 'string' || (skey === 'kind' && !spec[skey].trim())) {
            return fail(`shock.${skey} must be a non-empty string`);
          }
        }
      }
    }

    if (action === 'clear_all') {
      const count = this.shocks.length;
      this.shocks = [];
      this._reevaluateGovernance();
      if (count > 0) {
        this._pushNews({
          scope: 'shock',
          region: '전국',
          topic: 'clear_all',
          severity: 'info',
          headlineKo: `진행 중이던 ${count}건의 외부 충격과 특보가 모두 해제되었습니다.`,
          headlineEn: `Cleared all ${count} active shocks and advisories.`,
        });
      }
      return { ok: true, cleared: count, shocks: this.shocks.map(s => ({ ...s })), directives: this.getDirectives() };
    }

    if (action === 'clear') {
      const clearId = typeof spec.id === 'string' ? scrubShockText(spec.id, 64) : '';
      const clearKind = typeof spec.kind === 'string' ? scrubShockText(spec.kind, 32) : '';
      const clearRegion = typeof spec.region === 'string' ? scrubShockText(spec.region, 32) : '';
      const clearRegionKey = clearRegion ? canonicalShockRegionKey(clearRegion) : '';
      const before = this.shocks.length;
      this.shocks = this.shocks.filter(s => {
        if (clearId && s.id === clearId) return false;
        if (!clearId && clearKind && s.kind === clearKind && (!clearRegionKey || canonicalShockRegionKey(s.region) === clearRegionKey)) return false;
        return true;
      });
      const cleared = before - this.shocks.length;
      this._reevaluateGovernance();
      if (cleared > 0) {
        this._pushNews({
          scope: 'shock',
          region: regionLabelKo(clearRegion),
          topic: clearKind || 'clear',
          severity: 'info',
          headlineKo: `외부 충격 ${cleared}건이 해제되었습니다.`,
          headlineEn: `Cleared ${cleared} active shock(s).`,
        });
      }
      return { ok: true, cleared, shocks: this.shocks.map(s => ({ ...s })), directives: this.getDirectives() };
    }

    const rawKind = Object.hasOwn(spec, 'kind') ? spec.kind : undefined;
    if (typeof rawKind !== 'string') {
      return fail('unsupported shock kind: (missing)', { supportedKinds: [...SUPPORTED_SHOCK_KINDS] });
    }
    const kind = rawKind.trim();
    if (!SUPPORTED_SHOCK_KINDS.includes(kind)) {
      return fail(`unsupported shock kind: ${scrubShockText(kind, 32)}`, { supportedKinds: [...SUPPORTED_SHOCK_KINDS] });
    }
    for (const skey of ['region', 'label', 'id']) {
      if (Object.hasOwn(spec, skey) && spec[skey] !== undefined && spec[skey] !== null) {
        if (typeof spec[skey] !== 'string') {
          return fail(`shock.${skey} must be a string`);
        }
      }
    }
    for (const skey of ['weather', 'event']) {
      if (Object.hasOwn(spec, skey) && spec[skey] !== undefined && spec[skey] !== null) {
        if (typeof spec[skey] !== 'string') {
          return fail(`shock.${skey} must be a string or null`);
        }
      }
    }
    for (const nkey of ['severity', 'durationDays', 'startDay', 'day']) {
      if (Object.hasOwn(spec, nkey) && spec[nkey] !== undefined && spec[nkey] !== null) {
        if (typeof spec[nkey] !== 'number' || !Number.isFinite(spec[nkey])) {
          return fail(`shock.${nkey} must be a finite number`);
        }
      }
    }

    const meta = SHOCK_LABELS[kind];
    const severity = r2(clamp(typeof spec.severity === 'number' && Number.isFinite(spec.severity) ? spec.severity : 0.5, 0.05, 1.0));
    const startDayRaw = typeof spec.startDay === 'number' && Number.isFinite(spec.startDay) ? spec.startDay : this.gameDay;
    const startDay = cleanZero(clamp(Math.floor(startDayRaw), 0, 7_000_000));
    const durRaw = typeof spec.durationDays === 'number' && Number.isFinite(spec.durationDays) ? spec.durationDays : 7;
    const durationDays = cleanZero(Math.floor(clamp(durRaw, 1, 365)));
    const region = (typeof spec.region === 'string' ? scrubShockText(spec.region, 32) : '') || 'all';
    const id = (typeof spec.id === 'string' ? scrubShockText(spec.id, 64) : '') || `shock-${++this.shockSeq}`;
    const label = (typeof spec.label === 'string' ? scrubShockText(spec.label, 80) : '') || meta.ko;

    const shock = {
      id,
      kind,
      region,
      severity,
      startDay,
      durationDays,
      label,
      weather: Object.hasOwn(spec, 'weather') && spec.weather !== undefined
        ? (spec.weather === null ? null : (scrubShockText(spec.weather, 32) || null))
        : meta.weather,
      event: Object.hasOwn(spec, 'event') && spec.event !== undefined
        ? (spec.event === null ? null : (scrubShockText(spec.event, 32) || null))
        : meta.event,
    };

    const existingIdx = this.shocks.findIndex(s => s.id === id);
    if (existingIdx >= 0) this.shocks[existingIdx] = shock;
    else {
      this.shocks.push(shock);
      if (this.shocks.length > MAX_SHOCKS) this.shocks.shift();
    }

    this._reevaluateGovernance();
    this._updateOpinion(1);

    const rKo = regionLabelKo(region);
    const rEn = regionLabelEn(region);
    this._pushNews({
      scope: 'shock',
      region: rKo,
      topic: kind,
      severity: severity >= 0.7 ? 'high' : 'medium',
      headlineKo: `${rKo}에 ${label} (강도 ${Math.round(severity * 100)}%, ${durationDays}일간) 발령되었습니다.`,
      headlineEn: `${meta.en} triggered in ${rEn} (severity ${Math.round(severity * 100)}%, ${durationDays} days).`,
    });

    return {
      ok: true,
      shock: { ...shock },
      shocks: this.shocks.map(s => ({ ...s })),
      directives: this.getDirectives(),
    };
  }

  getCitySnapshot() {
    const ind = econ.indicators(this.seoulEcon, this.seoulEconState);
    const ev = this.seoulGovEval;
    const complaints = this._topSeoulComplaints();
    const topComplaint = complaints[0] || null;

    const districts = ev.gus.map((g, gi) => {
      const gv = econ.guView(this.seoulEcon, this.seoulEconState, gi);
      const maxLoad = r3(Math.max(...g.load));
      return {
        code: g.code,
        name: g.name,
        sat: g.sat,
        approval: g.approval,
        topComplaint: g.top,
        topComplaintKo: g.top ? (govModel.COMPLAINT[g.top] || g.top) : null,
        maxLoad,
        oneRoomMonth: Math.round(gv.oneRoomMonth),
        shopRentMonth: Math.round(gv.shopRentMonth),
        shops: Math.round(gv.shops),
      };
    });

    const topStressedGu = districts
      .slice()
      .sort((a, b) => a.sat - b.sat || b.maxLoad - a.maxLoad || a.code.localeCompare(b.code))
      .slice(0, 5);

    const demo = this.getDemographySnapshot();
    const socialSnap = this.getSocialProblemsSnapshot();
    const epiSnap = this.getEpidemiologySnapshot();
    const climateSnap = this.getClimateEnergySnapshot();
    const housingSnap = this.getHousingCreditSnapshot();
    const transitSnap = this.getTransitLogisticsSnapshot();
    return {
      name: this.seoulGov.city?.name || '서울특별시',
      week: this.week,
      gameDay: this.gameDay,
      guCount: ev.gus.length,
      economy: {
        week: ind.week,
        cpiYoY: r2(ind.cpiYoY),
        cpi: r4(ind.cpi),
        rate: r2(ind.rate),
        minWage: Math.round(ind.minWage),
        unemployment: r2(ind.unemployment),
        employment: Math.round(ind.employment),
        meanWageMonth: Math.round(ind.meanWageMonth),
        rentIdx: r3(ind.rentIdx),
        commRentIdx: r3(ind.commRentIdx),
        vacancy: r2(ind.vacancy),
        shops: Math.round(ind.shops),
      },
      governance: {
        sat: ev.city.sat,
        approval: ev.city.approval,
        commuteMin: ev.city.commuteMin,
        residents: ev.city.residents,
        transitDemand: Math.round(ev.city.transitDemand),
        budget: {
          revenue: Math.round(ev.budget.revenue),
          fareRevenue: Math.round(ev.budget.fareRevenue),
          sector: Object.fromEntries(Object.entries(ev.budget.sector).map(([k, v]) => [k, Math.round(v)])),
        },
        topComplaint,
        complaints: complaints.slice(0, 5),
      },
      demography: {
        seoulTfr: demo.seoulTfr,
        nationalTfr: demo.nationalTfr,
        age65SharePct: demo.age65SharePct,
        youthRetentionIndex: demo.youthRetentionIndex,
        estimated: true,
      },
      socialProblems: {
        vulnerabilityIndex: socialSnap.vulnerabilityIndex,
        emsSurvivalPct: socialSnap.domains.ems.survivalPct,
        isoSurveyEqRate: socialSnap.domains.lonely.surveyEquivalentIsolationRate,
        commuteMeanMin: socialSnap.domains.commute.meanMin,
        estimated: true,
      },
      epidemiology: {
        rEff: epiSnap.seoul.rEff,
        iliPer1000: epiSnap.seoul.iliPer1000,
        aboveEpidemicThreshold: epiSnap.seoul.aboveEpidemicThreshold,
        erSurgeUtilizationPct: epiSnap.seoul.erSurgeUtilizationPct,
        absenteeismSharePct: epiSnap.seoul.absenteeismSharePct,
        temperatureIllnessIndex: epiSnap.seoul.temperatureIllnessIndex,
        estimated: true,
      },
      climateEnergy: {
        uhiMeanAnomalyC: climateSnap.seoul.uhiMeanAnomalyC,
        hottestGu: climateSnap.seoul.hottestGu,
        pm25UgM3: climateSnap.seoul.pm25UgM3,
        pm25BandKo: climateSnap.seoul.pm25BandKo,
        outdoorActivityModifier: climateSnap.seoul.outdoorActivityModifier,
        airQualityAlertActive: climateSnap.seoul.airQualityAlertActive,
        estimated: true,
      },
      housingCredit: {
        jeonseIdx: housingSnap.seoul.jeonseIdx,
        wolseIdx: housingSnap.seoul.wolseIdx,
        divergencePp: housingSnap.seoul.divergencePp,
        conversionRatePct: housingSnap.seoul.conversionRatePct,
        wolseSharePct: housingSnap.seoul.wolseSharePct,
        dsrStressPct: housingSnap.seoul.dsrStressPct,
        highDsrSharePct: housingSnap.seoul.highDsrSharePct,
        youthRirPct: housingSnap.seoul.youthRirPct,
        highestStressGu: housingSnap.seoul.highestStressGu,
        estimated: true,
      },
      transitLogistics: {
        peakSubwayCrowdingPct: transitSnap.seoul.peakSubwayCrowdingPct,
        busCrowdingPct: transitSnap.seoul.busCrowdingPct,
        transitDelayMin: transitSnap.seoul.transitDelayMin,
        crowdingLevel: transitSnap.seoul.crowdingLevel,
        mostCrowdedHub: transitSnap.seoul.mostCrowdedHub,
        estimated: true,
      },
      topStressedGu,
      districts,
      policy: exposeSeoulPolicy(this.seoulPolicy),
      activeShocks: this._activeShocks().filter(shockMatchesSeoul).map(s => ({ ...s })),
      estimated: true,
      disclaimer: MACRO_DISCLAIMER,
    };
  }

  getNationSnapshot() {
    const ind = econ.indicators(this.natEcon, this.natEconState);
    const ev = this.nationGovEval;
    const jobsChg = this._sidoJobsChangePct();
    const sidoMap = this._sidoGovMap();
    const topComplaints = this._topNationComplaints();
    const S = this.natEcon.sectors.length;

    const sido = this.natEcon.gus.map((short, gi) => {
      const govEntry = sidoMap.get(short);
      let emp = 0;
      for (let s = 0; s < S; s++) emp += this.natEconState.E[gi * S + s];
      const topCompId = govEntry
        ? Object.entries(govEntry.complaints).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null
        : null;
      return {
        short,
        name: this.natEcon.fullNames?.[gi] || govEntry?.name || short,
        nameEn: SIDO_EN[short] || short,
        pop: govEntry ? govEntry.pop : Math.round(this.natEcon.gu?.[gi]?.residents || 0),
        sigunguCount: govEntry ? govEntry.sigunguCount : 0,
        sat: govEntry && govEntry.pop > 0 ? r1(govEntry.satSum / govEntry.pop) : ev.nation.sat,
        approval: govEntry && govEntry.pop > 0 ? r3(govEntry.appSum / govEntry.pop) : ev.nation.approval,
        jobsChangePct: jobsChg[gi],
        employment: Math.round(emp),
        topComplaint: topCompId,
        topComplaintKo: topCompId ? (govNation.NCOMPLAINT[topCompId] || topCompId) : null,
      };
    });

    const demo = this.getDemographySnapshot();
    const epiSnap = this.getEpidemiologySnapshot();
    const climateSnap = this.getClimateEnergySnapshot();
    const housingSnap = this.getHousingCreditSnapshot();
    const transitSnap = this.getTransitLogisticsSnapshot();
    return {
      name: this.koreaGov.nation?.name || '대한민국',
      week: this.week,
      gameDay: this.gameDay,
      sidoCount: this.natEcon.gus.length,
      sigunguCount: this.koreaGov.units.length,
      economy: {
        week: ind.week,
        cpiYoY: r2(ind.cpiYoY),
        cpi: r4(ind.cpi),
        rate: r2(ind.rate),
        minWage: Math.round(ind.minWage),
        unemployment: r2(ind.unemployment),
        employment: Math.round(ind.employment),
        meanWageMonth: Math.round(ind.meanWageMonth),
        rentIdx: r3(ind.rentIdx),
        commRentIdx: r3(ind.commRentIdx),
      },
      governance: {
        pop: ev.nation.pop,
        sat: ev.nation.sat,
        approval: ev.nation.approval,
        budget: {
          revenue: Math.round(ev.budget.revenue),
          localShare: r3(ev.budget.localShare),
          sector: Object.fromEntries(Object.entries(ev.budget.sector).map(([k, v]) => [k, Math.round(v)])),
        },
        topComplaint: topComplaints[0] || null,
        topComplaints: topComplaints.slice(0, 5),
      },
      demography: {
        nationalTfr: demo.nationalTfr,
        seoulTfr: demo.seoulTfr,
        age65SharePct: demo.age65SharePct,
        sigunguAge65SharePct: demo.sigunguAge65SharePct,
        youthRetentionIndex: demo.youthRetentionIndex,
        extinctionRiskUnits: demo.extinctionRisk.riskUnits,
        highRiskUnits: demo.extinctionRisk.highRiskUnits,
        meanRiskIndex: demo.extinctionRisk.meanRiskIndex,
        estimated: true,
      },
      epidemiology: {
        rEff: epiSnap.nation.rEff,
        iliPer1000: epiSnap.nation.iliPer1000,
        aboveEpidemicThreshold: epiSnap.nation.aboveEpidemicThreshold,
        erSurgeUtilizationPct: epiSnap.nation.erSurgeUtilizationPct,
        absenteeismSharePct: epiSnap.nation.absenteeismSharePct,
        temperatureIllnessIndex: epiSnap.nation.temperatureIllnessIndex,
        estimated: true,
      },
      climateEnergy: {
        pm25UgM3: climateSnap.nation.pm25UgM3,
        pm25BandKo: climateSnap.nation.pm25BandKo,
        peakLoadGw: climateSnap.grid.peakLoadGw,
        supplyCapacityGw: climateSnap.grid.supplyCapacityGw,
        reserveMarginPct: climateSnap.grid.reserveMarginPct,
        reserveStatus: climateSnap.grid.reserveStatus,
        renewableSharePct: climateSnap.grid.renewableSharePct,
        carbonIntensityGPerKwh: climateSnap.grid.carbonIntensityGPerKwh,
        estimated: true,
      },
      housingCredit: {
        jeonseIdx: housingSnap.nation.jeonseIdx,
        wolseIdx: housingSnap.nation.wolseIdx,
        divergencePp: housingSnap.nation.divergencePp,
        conversionRatePct: housingSnap.nation.conversionRatePct,
        wolseSharePct: housingSnap.nation.wolseSharePct,
        dsrStressPct: housingSnap.nation.dsrStressPct,
        highDsrSharePct: housingSnap.nation.highDsrSharePct,
        youthRirPct: housingSnap.nation.youthRirPct,
        seoulNonCapitalRirGapPp: housingSnap.nation.seoulNonCapitalRirGapPp,
        estimated: true,
      },
      transitLogistics: {
        portThroughputIndex: transitSnap.ports.throughputIndex,
        portDwellDays: transitSnap.ports.dwellDays,
        ktxReliabilityPct: transitSnap.rail.ktxReliabilityPct,
        ktxDelayMin: transitSnap.rail.ktxDelayMin,
        resilienceIndex: transitSnap.supplyChain.resilienceIndex,
        freightCostIndex: transitSnap.supplyChain.freightCostIndex,
        logisticsAlertLevel: transitSnap.supplyChain.logisticsAlertLevel,
        estimated: true,
      },
      sido,
      policy: exposeNationPolicy(this.nationPolicy),
      activeShocks: this._activeShocks().map(s => ({ ...s })),
      estimated: true,
      disclaimer: MACRO_DISCLAIMER,
    };
  }

  getDirectives() {
    const active = this._activeShocks();
    const scheduleOverrides = [];
    let weather = 'clear';
    let weatherSev = 0;

    for (const s of active) {
      if (s.weather || s.event) {
        const entry = {
          day: this.gameDay,
          startDay: s.startDay,
          endDay: s.startDay + s.durationDays,
          region: s.region,
          kind: s.kind,
          severity: s.severity,
        };
        if (s.weather) {
          entry.weather = s.weather;
          if (shockMatchesSeoul(s) && s.severity >= weatherSev) {
            weather = s.weather;
            weatherSev = s.severity;
          }
        }
        if (s.event) {
          entry.event = s.event;
          entry.eventName = s.label;
        }
        scheduleOverrides.push(entry);
      }
    }

    const natInd = econ.indicators(this.natEcon, this.natEconState);
    let latest = null;
    for (let i = this.news.length - 1; i >= 0; i--) {
      const n = this.news[i];
      if (n && n.scope === 'shock' && n.region && !shockMatchesSeoul({ region: n.region })) continue;
      latest = n;
      break;
    }
    const topNewsKo = latest
      ? latest.headlineKo
      : `전국 소비자물가 ${natInd.cpiYoY.toFixed(1)}%, 실업률 ${natInd.unemployment.toFixed(1)}%, 서울 만족도 ${this.seoulGovEval.city.sat.toFixed(1)}점입니다.`;
    const topNewsEn = latest
      ? latest.headlineEn
      : `National CPI y/y ${natInd.cpiYoY.toFixed(1)}%, unemployment ${natInd.unemployment.toFixed(1)}%, Seoul satisfaction ${this.seoulGovEval.city.sat.toFixed(1)}.`;

    const effEcon = this._effectiveEconPolicy('nation');
    const demo = this.getDemographySnapshot();
    const socialSnap = this.getSocialProblemsSnapshot();
    const epiSnap = this.getEpidemiologySnapshot();
    const climateSnap = this.getClimateEnergySnapshot();
    const housingSnap = this.getHousingCreditSnapshot();
    const transitSnap = this.getTransitLogisticsSnapshot();
    if (weather === 'clear' && climateSnap.seoul.airQualityAlertActive) {
      weather = 'dust';
    }

    return {
      gameDay: this.gameDay,
      week: this.week,
      scheduleOverrides,
      worldBrief: {
        gameDay: this.gameDay,
        week: this.week,
        weather,
        topNewsKo,
        topNewsEn,
        cpiYoY: r2(natInd.cpiYoY),
        unemployment: r2(natInd.unemployment),
        seoulSat: this.seoulGovEval.city.sat,
        nationSat: this.nationGovEval.nation.sat,
        demography: {
          nationalTfr: demo.nationalTfr,
          seoulTfr: demo.seoulTfr,
          age65SharePct: demo.age65SharePct,
          extinctionRiskUnits: demo.extinctionRisk.riskUnits,
          highRiskUnits: demo.extinctionRisk.highRiskUnits,
        },
        socialProblems: {
          vulnerabilityIndex: socialSnap.vulnerabilityIndex,
          emsSurvivalPct: socialSnap.domains.ems.survivalPct,
          isoSurveyEqRate: socialSnap.domains.lonely.surveyEquivalentIsolationRate,
          heatUncovered: socialSnap.domains.heat.uncovered,
          floodWeakFar: socialSnap.domains.flood.weakFar,
        },
        epidemiology: {
          seoulReff: epiSnap.seoul.rEff,
          seoulIliPer1000: epiSnap.seoul.iliPer1000,
          nationIliPer1000: epiSnap.nation.iliPer1000,
          erSurgeUtilizationPct: epiSnap.seoul.erSurgeUtilizationPct,
          aboveEpidemicThreshold: epiSnap.seoul.aboveEpidemicThreshold,
          influenzaAlertActive: epiSnap.seoul.influenzaAlertActive,
          heatIllnessAlertActive: epiSnap.seoul.heatIllnessAlertActive,
        },
        climateEnergy: {
          uhiMeanAnomalyC: climateSnap.seoul.uhiMeanAnomalyC,
          pm25UgM3: climateSnap.seoul.pm25UgM3,
          pm25BandKo: climateSnap.seoul.pm25BandKo,
          pm25BandEn: climateSnap.seoul.pm25BandEn,
          outdoorActivityModifier: climateSnap.seoul.outdoorActivityModifier,
          outdoorModerationPct: climateSnap.seoul.outdoorModerationPct,
          airQualityAlertActive: climateSnap.seoul.airQualityAlertActive,
          peakLoadGw: climateSnap.grid.peakLoadGw,
          reserveMarginPct: climateSnap.grid.reserveMarginPct,
          reserveStatus: climateSnap.grid.reserveStatus,
          warningActive: climateSnap.grid.warningActive,
          alertActive: climateSnap.grid.alertActive,
        },
        housingCredit: {
          seoulJeonseIdx: housingSnap.seoul.jeonseIdx,
          seoulWolseIdx: housingSnap.seoul.wolseIdx,
          seoulDivergencePp: housingSnap.seoul.divergencePp,
          seoulConversionRatePct: housingSnap.seoul.conversionRatePct,
          seoulWolseSharePct: housingSnap.seoul.wolseSharePct,
          seoulDsrStressPct: housingSnap.seoul.dsrStressPct,
          seoulYouthRirPct: housingSnap.seoul.youthRirPct,
          nationDsrStressPct: housingSnap.nation.dsrStressPct,
          rateHikeStressActive: housingSnap.seoul.rateHikeStressActive,
        },
        transitLogistics: {
          peakSubwayCrowdingPct: transitSnap.seoul.peakSubwayCrowdingPct,
          busCrowdingPct: transitSnap.seoul.busCrowdingPct,
          transitDelayMin: transitSnap.seoul.transitDelayMin,
          crowdingLevel: transitSnap.seoul.crowdingLevel,
          portThroughputIndex: transitSnap.ports.throughputIndex,
          ktxReliabilityPct: transitSnap.rail.ktxReliabilityPct,
          resilienceIndex: transitSnap.supplyChain.resilienceIndex,
          logisticsAlertLevel: transitSnap.supplyChain.logisticsAlertLevel,
          portDisruptionActive: transitSnap.supplyChain.portDisruptionActive,
        },
        activePolicies: {
          seoul: {
            wfh: r3(this.seoulPolicy.wfh),
            fare: r3(this.seoulPolicy.fare),
            tax: r3(this.seoulPolicy.tax),
            housing: this.seoulPolicy.housing ? 1 : 0,
            equity: r3(this.seoulPolicy.equity),
          },
          nation: {
            tax: r3(this.nationPolicy.tax),
            local: r3(this.nationPolicy.local),
            balance: r3(this.nationPolicy.balance),
          },
          economy: {
            baseRate: r2(effEcon.baseRate),
            minWage: Math.round(effEcon.minWage),
            smallBizSubsidy: Math.round(effEcon.smallBizSubsidy || 0),
          },
        },
        estimated: true,
      },
      estimated: true,
    };
  }

  getDemographySnapshot() {
    return summarizeDemography(this.demographyState);
  }

  getSocialProblemsSnapshot() {
    return summarizeSocialProblems(this.socialProblemsState);
  }

  getEpidemiologySnapshot() {
    return summarizeEpidemiology(this.epidemiologyState);
  }

  getClimateEnergySnapshot() {
    return summarizeClimateEnergy(this.climateEnergyState);
  }

  getHousingCreditSnapshot() {
    return summarizeHousingCredit(this.housingCreditState);
  }

  getTransitLogisticsSnapshot() {
    return summarizeTransitLogistics(this.transitLogisticsState);
  }

  getNews(limit = 20) {
    const n = Math.floor(clamp(finiteOr(limit, 20), 1, MAX_NEWS));
    return this.news.slice(-n).reverse().map(item => ({ ...item }));
  }

  getMicroSummary() {
    return {
      ...this.micro,
      activities: { ...this.micro.activities },
      hotTiles: this.micro.hotTiles.map(t => ({ ...t })),
      sentiment: { ...this.micro.sentiment },
      cognition: sanitizeCognition(this.micro.cognition, null),
    };
  }

  getState() {
    return {
      version: MACRO_VERSION,
      ...(this.served && { served: { ...this.served } }),
      seed: this.seed,
      week: this.week,
      gameDay: this.gameDay,
      clock: { gameDay: this.gameDay, week: this.week },
      city: this.getCitySnapshot(),
      nation: this.getNationSnapshot(),
      demography: this.getDemographySnapshot(),
      socialProblems: this.getSocialProblemsSnapshot(),
      epidemiology: this.getEpidemiologySnapshot(),
      climateEnergy: this.getClimateEnergySnapshot(),
      housingCredit: this.getHousingCreditSnapshot(),
      transitLogistics: this.getTransitLogisticsSnapshot(),
      opinion: {
        support: { ...this.opinion.support },
        mean: { ...this.opinion.mean },
        sd: { ...this.opinion.sd },
        sampleSize: this.opinion.sampleSize,
        estimated: true,
      },
      policies: {
        seoul: exposeSeoulPolicy(this.seoulPolicy),
        nation: exposeNationPolicy(this.nationPolicy),
        economy: { ...this.econPolicy },
      },
      shocks: this.shocks.map(s => ({ ...s })),
      directives: this.getDirectives(),
      news: this.getNews(20),
      micro: this.getMicroSummary(),
      calibration: {
        enabled: this.calibration.enabled,
        cycles: this.calibration.cycles,
        lastUtcMs: this.calibration.lastUtcMs,
      },
      estimated: true,
      disclaimer: MACRO_DISCLAIMER,
    };
  }

  exportCheckpoint() {
    return {
      schema: 'koop-macro-checkpoint-v1',
      ...(this.served && { served: { ...this.served } }),
      ...(!this.served && this.backboneClock && { awaitingBackbone: true }),
      version: MACRO_VERSION,
      savedUtcMs: Date.now(),
      seed: this.seed,
      week: this.week,
      gameDay: this.gameDay,
      seoulEconState: serializeEconState(this.seoulEconState),
      natEconState: serializeEconState(this.natEconState),
      demographyState: serializeDemographyState(this.demographyState),
      socialProblemsState: serializeSocialProblemsState(this.socialProblemsState),
      epidemiologyState: serializeEpidemiologyState(this.epidemiologyState),
      climateEnergyState: serializeClimateEnergyState(this.climateEnergyState),
      housingCreditState: serializeHousingCreditState(this.housingCreditState),
      transitLogisticsState: serializeTransitLogisticsState(this.transitLogisticsState),
      seoulPolicy: { ...this.seoulPolicy, share: { ...this.seoulPolicy.share } },
      nationPolicy: { ...this.nationPolicy, share: { ...this.nationPolicy.share } },
      econPolicy: { ...this.econPolicy },
      shocks: this.shocks.map(s => ({ ...s })),
      shockSeq: this.shockSeq,
      news: this.news.map(n => ({ ...n })),
      newsSeq: this.newsSeq,
      micro: this.getMicroSummary(),
      opinionX: Object.fromEntries(OPINION_TOPICS.map(t => [t, this.opinionCohort.x[t].slice()])),
      calibration: {
        enabled: Boolean(this.calibration.enabled),
        cycles: this.calibration.cycles,
        autoEveryWeeks: this.calibration.autoEveryWeeks,
        lastUtcMs: this.calibration.lastUtcMs,
        ledger: this.calibration.ledger.map(e => ({
          ...e,
          priorEstimated: e.priorEstimated ? { ...e.priorEstimated } : undefined,
          posteriorEstimated: e.posteriorEstimated ? { ...e.posteriorEstimated } : undefined,
          adjustments: Array.isArray(e.adjustments) ? e.adjustments.map(a => ({ ...a })) : [],
        })),
      },
    };
  }

  importCheckpoint(data) {
    if (!data || typeof data !== 'object') return false;
    const rawSchema = data.schema;
    if (rawSchema !== 'koop-macro-checkpoint-v1') return false;
    if (data.served !== undefined && !validServed(data.served)) return false;
    const rawWeek = data.week;
    const rawGameDay = data.gameDay;
    if (data.awaitingBackbone !== undefined &&
        (data.awaitingBackbone !== true || data.served || rawWeek !== 0 || rawGameDay !== 0)) return false;
    if (
      !Number.isSafeInteger(rawWeek) || rawWeek < 0 || rawWeek > 1_000_000 ||
      !Number.isSafeInteger(rawGameDay) || rawGameDay < 0 || rawGameDay > 7_000_000
    ) return false;
    // A cursor that claims a week the economy has not consumed would make
    // the missing closing frame look like a duplicate on every retry.
    if (data.served && (Math.floor(data.served.rev / 96) !== rawGameDay || rawWeek !== Math.floor(rawGameDay / 7))) return false;
    const rawSeoulEcon = data.seoulEconState;
    const rawNatEcon = data.natEconState;
    const seoulSt = restoreEconState(this.seoulEcon, rawSeoulEcon);
    const natSt = restoreEconState(this.natEcon, rawNatEcon);
    if (!seoulSt || !natSt) return false;
    if (data.served && (seoulSt.week !== rawWeek || natSt.week !== rawWeek)) return false;

    const nextSeed = sanitizeSeed(data.seed, this.seed);
    const cohort = buildOpinionCohort(nextSeed, this.natEcon.gus);
    const rawOpinionX = data.opinionX;
    if (rawOpinionX && typeof rawOpinionX === 'object') {
      for (const t of OPINION_TOPICS) {
        const arr = rawOpinionX[t];
        if (Array.isArray(arr) && arr.length === cohort.people.length) {
          let allFinite = true;
          const cleaned = new Array(arr.length);
          for (let i = 0; i < arr.length; i++) {
            if (!Object.hasOwn(arr, i)) {
              allFinite = false;
              break;
            }
            const num = safeNum(arr[i]);
            if (!Number.isFinite(num)) {
              allFinite = false;
              break;
            }
            cleaned[i] = clamp(num, -1, 1);
          }
          if (allFinite) {
            cohort.x[t] = cleaned;
          }
        }
      }
    }

    const rawSeoulPolicy = data.seoulPolicy;
    const rawNationPolicy = data.nationPolicy;
    const rawEconPolicy = data.econPolicy;
    const rawShocks = data.shocks;
    const rawShockSeq = data.shockSeq;
    const rawNews = data.news;
    const rawNewsSeq = data.newsSeq;
    const rawMicro = data.micro;
    const rawCalibration = data.calibration;
    const rawDemographyState = data.demographyState;
    const rawSocialProblemsState = data.socialProblemsState;
    const rawEpidemiologyState = data.epidemiologyState;
    const rawClimateEnergyState = data.climateEnergyState;
    const rawHousingCreditState = data.housingCreditState;
    const rawTransitLogisticsState = data.transitLogisticsState;

    this.seed = nextSeed;
    this.backboneClock = Boolean(data.served || data.awaitingBackbone);
    this.served = data.served && { v: 1, instance: data.served.instance, rev: data.served.rev };
    this.week = cleanZero(rawWeek);
    this.gameDay = cleanZero(rawGameDay);
    this.seoulEconState = seoulSt;
    this.natEconState = natSt;
    this.seoulPolicy = normalizeSeoulPolicyPatch(govModel.DEFAULT_POLICY, rawSeoulPolicy || {});
    this.nationPolicy = normalizeNationPolicyPatch(DEFAULT_NATION_POLICY, rawNationPolicy || {});
    this.econPolicy = normalizeEconPolicyPatch({}, rawEconPolicy || {});

    const parsedShocks = [];
    if (Array.isArray(rawShocks)) {
      for (let i = 0; i < rawShocks.length; i++) {
        if (!Object.hasOwn(rawShocks, i)) continue;
        const s = rawShocks[i];
        if (!s || typeof s !== 'object') continue;
        const kind = s.kind;
        if (!SUPPORTED_SHOCK_KINDS.includes(kind)) continue;
        const rawWeather = s.weather;
        const rawEvent = s.event;
        parsedShocks.push({
          id: scrubShockText(safeStr(s.id, 64), 64),
          kind,
          region: scrubShockText(safeStr(s.region, 32), 32) || 'all',
          severity: r2(clamp(finiteOr(s.severity, 0.5), 0.05, 1)),
          startDay: cleanZero(clamp(Math.floor(finiteOr(s.startDay, 0)), 0, 7_000_000)),
          durationDays: cleanZero(Math.floor(clamp(finiteOr(s.durationDays, 7), 1, 365))),
          label: scrubShockText(safeStr(s.label, 80), 80) || SHOCK_LABELS[kind].ko,
          weather: rawWeather === null || rawWeather === undefined ? null : (scrubShockText(safeStr(rawWeather, 32), 32) || null),
          event: rawEvent === null || rawEvent === undefined ? null : (scrubShockText(safeStr(rawEvent, 32), 32) || null),
        });
      }
    }
    this.shocks = parsedShocks.slice(-MAX_SHOCKS).map(s => ({
      ...s,
      id: s.id || `shock-${++this.shockSeq}`,
    }));
    this.shockSeq = cleanZero(Math.max(this.shocks.length, Math.floor(finiteOr(rawShockSeq, this.shocks.length))));

    const parsedNews = [];
    if (Array.isArray(rawNews)) {
      const newsLim = Math.min(rawNews.length, 256);
      for (let i = 0; i < newsLim; i++) {
        if (!Object.hasOwn(rawNews, i)) continue;
        const n = rawNews[i];
        if (!n || typeof n !== 'object') continue;
        const copy = { ...n, estimated: true };
        if (typeof copy.headlineKo === 'string') {
          parsedNews.push(copy);
        }
      }
    }
    this.news = parsedNews.slice(-MAX_NEWS);
    this.newsSeq = cleanZero(Math.max(this.news.length, Math.floor(finiteOr(rawNewsSeq, this.news.length))));
    this.micro = sanitizeMicro(defaultMicro(), rawMicro || {});
    this.opinionCohort = cohort;

    const maxEntries = Math.max(
      2,
      Math.min(200, Math.floor(finiteOr(this.anchors?.assimilationDefaults?.maxLedgerEntries, 50))),
    );
    const prevReloadCount = this.calibration?.anchorsReloadCount || 0;
    const prevReloadedUtcMs = this.calibration?.anchorsReloadedUtcMs ?? null;
    if (rawCalibration && typeof rawCalibration === 'object') {
      const c = rawCalibration;
      const rawEnabled = c.enabled;
      const rawCycles = c.cycles;
      const rawAutoEvery = c.autoEveryWeeks;
      const lastUtcMs = safeNum(c.lastUtcMs);
      const rawLedger = c.ledger;
      const parsedLedger = [];
      if (Array.isArray(rawLedger)) {
        const ledLim = Math.min(rawLedger.length, 256);
        for (let i = 0; i < ledLim; i++) {
          if (!Object.hasOwn(rawLedger, i)) continue;
          const entry = sanitizeCalibrationLedgerEntry(rawLedger[i]);
          if (entry) parsedLedger.push(entry);
        }
      }
      this.calibration = {
        enabled: rawEnabled !== undefined ? Boolean(rawEnabled) : true,
        cycles: cleanZero(Math.max(0, Math.floor(finiteOr(rawCycles, 0)))),
        autoEveryWeeks: rawAutoEvery !== undefined
          ? cleanZero(Math.max(0, Math.min(52, Math.floor(finiteOr(rawAutoEvery, 4)))))
          : 4,
        lastUtcMs: Number.isFinite(lastUtcMs) ? cleanZero(lastUtcMs) : null,
        anchorsReloadCount: prevReloadCount,
        anchorsReloadedUtcMs: prevReloadedUtcMs,
        ledger: parsedLedger.slice(-maxEntries),
      };
    } else {
      this.calibration = {
        enabled: true,
        cycles: 0,
        autoEveryWeeks: 4,
        lastUtcMs: null,
        anchorsReloadCount: prevReloadCount,
        anchorsReloadedUtcMs: prevReloadedUtcMs,
        ledger: [],
      };
    }

    this.demographyState = rawDemographyState
      ? restoreDemographyState(rawDemographyState, this.demographyData)
      : initDemographyState(this.demographyData);

    this.socialProblemsState = rawSocialProblemsState
      ? restoreSocialProblemsState(rawSocialProblemsState, this.socialProblemsData)
      : initSocialProblemsState(this.socialProblemsData);

    this.epidemiologyState = rawEpidemiologyState
      ? restoreEpidemiologyState(rawEpidemiologyState, this.epidemiologyData)
      : initEpidemiologyState(this.epidemiologyData);

    this.climateEnergyState = rawClimateEnergyState
      ? restoreClimateEnergyState(rawClimateEnergyState, this.climateEnergyData)
      : initClimateEnergyState(this.climateEnergyData);

    this.housingCreditState = rawHousingCreditState
      ? restoreHousingCreditState(rawHousingCreditState, this.housingCreditData)
      : initHousingCreditState(this.housingCreditData);

    this.transitLogisticsState = rawTransitLogisticsState
      ? restoreTransitLogisticsState(rawTransitLogisticsState, this.transitLogisticsData)
      : initTransitLogisticsState(this.transitLogisticsData);

    this._reevaluateGovernance();
    this.opinion = this._summarizeOpinion();
    return true;
  }

  saveCheckpoint(filePath) {
    if (!filePath) return false;
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    const payload = JSON.stringify(this.exportCheckpoint());
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, filePath);
    return true;
  }

  loadCheckpoint(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return false;
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      return this.importCheckpoint(parsed);
    } catch {
      return false;
    }
  }

  runExperiment(spec = {}) {
    return runCounterfactualExperiment(this, spec);
  }

  advisePolicy(spec = {}) {
    return runPolicyAdvisor(this, spec);
  }

  advisePolicies(spec = {}) {
    return runPolicyAdvisor(this, spec);
  }

  runPaperProtocol(spec = {}) {
    return runPaperProtocol(this, spec);
  }
}

function timingSafeTokenMatch(expected, candidate) {
  if (!expected || !candidate) return false;
  const a = Buffer.from(String(expected), 'utf8');
  const b = Buffer.from(String(candidate), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isAuthorized(req, urlObj, token) {
  if (!token) return true;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    if (timingSafeTokenMatch(token, auth.slice(7).trim())) return true;
  }
  const qtok = urlObj.searchParams.get('token');
  if (qtok && timingSafeTokenMatch(token, qtok)) return true;
  return false;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    let chunks = [];
    let tooLarge = false;
    let settled = false;
    const doneResolve = val => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const doneReject = err => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    req.on('data', chunk => {
      if (tooLarge) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks = [];
        doneReject(Object.assign(new Error('payload too large'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) {
        doneReject(Object.assign(new Error('payload too large'), { statusCode: 413 }));
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        doneResolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          doneReject(Object.assign(new Error('json body must be an object'), { statusCode: 400 }));
          return;
        }
        doneResolve(parsed);
      } catch {
        doneReject(Object.assign(new Error('invalid json'), { statusCode: 400 }));
      }
    });
    req.on('error', err => {
      if (!tooLarge) doneReject(Object.assign(err, { statusCode: 400 }));
    });
  });
}

export async function serveMacro(engine, options = {}) {
  const host = options.host ?? DEFAULT_HOST;
  const port = options.port ?? DEFAULT_PORT;
  const token = String(options.token || '');
  const stateDir = options.stateDir ? String(options.stateDir) : '';
  const checkpointPath = stateDir ? path.join(stateDir, 'macro-state.json') : '';
  const checkpointEveryS = Math.max(0, finiteOr(options.checkpointEveryS, 60));
  const autoTickS = Math.max(0, finiteOr(options.autoTickS, 0));
  const startedAt = Date.now();
  let lastPaperProtocolSummary = null;

  const servedOnly = Boolean(options.servedOnly);
  if (servedOnly && autoTickS) throw new Error('A served world uses the backbone clock');
  if (servedOnly && !token && !['127.0.0.1', '::1', 'localhost'].includes(host)) {
    throw new Error('Bind a shared macro service to loopback or set NSIM_TOKEN');
  }
  if (checkpointPath && fs.existsSync(checkpointPath)) {
    const loaded = engine.loadCheckpoint(checkpointPath);
    if (servedOnly && (!loaded || !engine.backboneClock)) throw new Error('Cannot resume this shared macro checkpoint');
  }
  if (!servedOnly && (engine.served || engine.backboneClock)) throw new Error('Use --served-only for this shared checkpoint');
  if (servedOnly && !engine.served && (engine.gameDay || engine.week)) throw new Error('Use a fresh shared clock');
  engine.backboneClock = servedOnly;

  const send = (res, status, payload) => {
    const headers = {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': servedOnly ? 'GET, OPTIONS' : 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, authorization',
    };
    if (status === 413) {
      headers.connection = 'close';
    }
    if (status === 204) {
      res.writeHead(204, headers);
      res.end();
      return;
    }
    res.writeHead(status, headers);
    res.end(JSON.stringify(payload));
  };

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;

      if (req.method === 'OPTIONS') {
        return send(res, 204, null);
      }

      if (req.method === 'GET' && pathname === '/healthz') {
        return send(res, 200, {
          ok: true,
          service: 'macro-service',
          version: MACRO_VERSION,
          uptimeS: r1((Date.now() - startedAt) / 1000),
          week: engine.week,
          gameDay: engine.gameDay,
          seed: engine.seed,
          auth: Boolean(token),
          autoTickS,
          checkpointPath: checkpointPath || null,
          estimated: true,
          disclaimer: MACRO_DISCLAIMER,
        });
      }

      if (!isAuthorized(req, urlObj, token)) {
        return send(res, 401, { ok: false, error: 'unauthorized' });
      }

      if (req.method === 'GET') {
        if (pathname === '/state') return send(res, 200, engine.getState());
        if (pathname === '/city') return send(res, 200, engine.getCitySnapshot());
        if (pathname === '/nation') return send(res, 200, engine.getNationSnapshot());
        if (pathname === '/demography') return send(res, 200, engine.getDemographySnapshot());
        if (pathname === '/social-problems') return send(res, 200, engine.getSocialProblemsSnapshot());
        if (pathname === '/epidemiology') return send(res, 200, engine.getEpidemiologySnapshot());
        if (pathname === '/climate-energy') return send(res, 200, engine.getClimateEnergySnapshot());
        if (pathname === '/housing-credit') return send(res, 200, engine.getHousingCreditSnapshot());
        if (pathname === '/transit-logistics') return send(res, 200, engine.getTransitLogisticsSnapshot());
        if (pathname === '/directives') return send(res, 200, engine.getDirectives());
        if (pathname === '/calibration') return send(res, 200, engine.getCalibrationState());
        if (pathname === '/paper-protocol') {
          return send(res, 200, getPaperProtocolMetadata({ lastSummary: lastPaperProtocolSummary }));
        }
        if (pathname === '/news') {
          const limit = urlObj.searchParams.get('limit');
          const items = engine.getNews(limit === null ? 20 : Number(limit));
          return send(res, 200, {
            ok: true,
            week: engine.week,
            gameDay: engine.gameDay,
            count: items.length,
            items,
            estimated: true,
          });
        }
        return send(res, 404, { ok: false, error: 'not found' });
      }

      if (req.method === 'POST') {
        // The backbone posts from the server. Browser actions go through its
        // authenticated, origin-checked interface, never this internal API.
        if (servedOnly && (req.headers.origin != null || req.headers['sec-fetch-site'] != null)) {
          return send(res, 403, { ok: false, error: 'use the backbone API' });
        }
        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return send(res, err.statusCode || 400, { ok: false, error: err.message || 'invalid json' });
        }

        if (pathname === '/tick') {
          if (servedOnly) return send(res, 409, { ok: false, error: 'use the backbone clock' });
          if (body.micro && typeof body.micro === 'object') {
            engine.micro = sanitizeMicro(engine.micro, body.micro);
          }
          if (body.gameDay !== undefined && body.weeks === undefined) {
            const sync = engine.syncGameDay(safeNum(body.gameDay));
            return send(res, 200, { ok: true, ...sync, state: engine.getState() });
          }
          const weeks = body.weeks === undefined ? 1 : safeNum(body.weeks);
          const state = engine.stepWeek(weeks);
          return send(res, 200, { ok: true, state });
        }

        if (pathname === '/micro') {
          if (servedOnly !== Boolean(body.served)) return send(res, 409, { ok: false, error: 'world mode mismatch' });
          const result = engine.ingestMicro(body);
          return send(res, result.ok ? 200 : 409, result);
        }

        if (pathname === '/policy') {
          const out = engine.applyPolicy(body);
          return send(res, out.ok ? 200 : servedOnly && body.autoStep ? 409 : 400, out);
        }

        if (pathname === '/shock') {
          const out = engine.applyShock(body);
          return send(res, out.ok ? 200 : 400, out);
        }

        if (pathname === '/calibrate') {
          return send(res, 200, engine.calibrateNow(body));
        }

        if (pathname === '/anchors/reload') {
          const out = engine.reloadAnchors({
            force: Boolean(body.force),
            allowLargeJump: Boolean(body.allowLargeJump),
          });
          return send(res, out.ok ? 200 : 400, out);
        }

        if (pathname === '/experiment') {
          const out = engine.runExperiment(body);
          return send(res, out.ok ? 200 : 400, out);
        }

        if (pathname === '/policy-advise') {
          const out = engine.advisePolicy(body);
          return send(res, out.ok ? 200 : 400, out);
        }

        if (pathname === '/paper-experiments') {
          const out = engine.runPaperProtocol(body);
          if (out && out.ok === true) {
            lastPaperProtocolSummary = {
              configHash: out.configHash,
              seeds: out.seeds,
              weeks: out.weeks,
              experimentIds: out.experimentIds,
              allDirectionalChecksPassed: out.allDirectionalChecksPassed,
              directionalSummary: out.directionalSummary,
              emergenceSummary: out.emergenceMetrics?.summary || null,
              durationMs: out.durationMs,
              liveMutated: false,
              estimated: true,
            };
          }
          return send(res, out.ok ? 200 : 400, out);
        }

        if (pathname === '/checkpoint') {
          if (checkpointPath) {
            const saved = engine.saveCheckpoint(checkpointPath);
            return send(res, 200, {
              ok: saved,
              saved,
              path: checkpointPath,
              week: engine.week,
              gameDay: engine.gameDay,
            });
          }
          return send(res, 200, {
            ok: true,
            saved: false,
            reason: 'no stateDir configured',
            week: engine.week,
            gameDay: engine.gameDay,
            checkpoint: body.includeData ? engine.exportCheckpoint() : undefined,
          });
        }

        return send(res, 404, { ok: false, error: 'not found' });
      }

      return send(res, 404, { ok: false, error: 'not found' });
    } catch (err) {
      return send(res, 500, { ok: false, error: 'internal error' });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;

  let ckptTimer = null;
  if (checkpointPath && checkpointEveryS > 0) {
    ckptTimer = setInterval(() => {
      try {
        engine.saveCheckpoint(checkpointPath);
      } catch {
        // ignore transient disk errors on background flush
      }
    }, checkpointEveryS * 1000);
    if (ckptTimer.unref) ckptTimer.unref();
  }

  let tickTimer = null;
  if (autoTickS > 0) {
    tickTimer = setInterval(() => {
      try {
        engine.stepWeek(1);
      } catch {
        // keep server alive
      }
    }, autoTickS * 1000);
    if (tickTimer.unref) tickTimer.unref();
  }

  let closed = false;
  const saveCheckpoint = () => (checkpointPath ? engine.saveCheckpoint(checkpointPath) : false);
  const close = async () => {
    if (closed) return;
    closed = true;
    if (ckptTimer) clearInterval(ckptTimer);
    if (tickTimer) clearInterval(tickTimer);
    if (checkpointPath) {
      try {
        engine.saveCheckpoint(checkpointPath);
      } catch {
        // best-effort final flush
      }
    }
    await new Promise(resolve => server.close(() => resolve()));
  };

  return { server, host, port: actualPort, checkpointPath: checkpointPath || null, saveCheckpoint, close };
}

function parseCliArgs(argv) {
  const get = (flag, def) => {
    const i = argv.indexOf(flag);
    return i >= 0 && i + 1 < argv.length ? argv[i + 1] : def;
  };
  return {
    host: get('--host', DEFAULT_HOST),
    port: Number(get('--port', DEFAULT_PORT)),
    seed: Number(get('--seed', DEFAULT_SEED)),
    token: get('--token', process.env.NSIM_TOKEN || ''),
    stateDir: get('--state-dir', ''),
    anchors: get('--anchors', ''),
    checkpointEveryS: Number(get('--checkpoint-every', 60)),
    autoTickS: Number(get('--auto-tick', 0)),
    servedOnly: argv.includes('--served-only'),
    stopOnStdinClose: argv.includes('--stop-on-stdin-close'),
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const cfg = parseCliArgs(process.argv.slice(2));
  const engine = new MacroEngine({
    seed: Number.isFinite(cfg.seed) ? cfg.seed : DEFAULT_SEED,
    anchorsPath: cfg.anchors || undefined,
  });
  const handle = await serveMacro(engine, {
    host: cfg.host,
    port: Number.isFinite(cfg.port) ? cfg.port : DEFAULT_PORT,
    token: cfg.token,
    stateDir: cfg.stateDir,
    checkpointEveryS: cfg.checkpointEveryS,
    autoTickS: cfg.autoTickS,
    servedOnly: cfg.servedOnly,
  });

  console.log(
    `[macro-service] listening on http://${handle.host}:${handle.port} (seed=${engine.seed}, week=${engine.week}, gameDay=${engine.gameDay}, auth=${Boolean(cfg.token)})`,
  );

  let shuttingDown = false;
  const shutdown = async sig => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[macro-service] shutting down (${sig}), flushing checkpoint...`);
    await handle.close();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  if (cfg.stopOnStdinClose) {
    process.stdin.resume();
    process.stdin.on('end', () => shutdown('stdin-end'));
    process.stdin.on('close', () => shutdown('stdin-close'));
  }
}

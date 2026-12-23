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
import {
  loadDemographyData,
  initDemographyState,
  stepDemographyWeek,
  summarizeDemography,
  serializeDemographyState,
  restoreDemographyState,
} from './demography-live.mjs';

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
  return v < a ? a : v > b ? b : v;
}

function finiteOr(v, fallback) {
  if (v === null || v === undefined || typeof v === 'object' || typeof v === 'boolean' || v === '') {
    return fallback;
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function r1(v) {
  return Math.round(v * 10) / 10;
}

function r2(v) {
  return Math.round(v * 100) / 100;
}

function r3(v) {
  return Math.round(v * 1000) / 1000;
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
  };
  if (root === REPO_ROOT) cachedDefaultData = data;
  return data;
}

function unitSidoShort(u) {
  if (u.short === '전남광주') return u.type === '구' ? '광주' : '전남';
  return u.short;
}

function regionLabelEn(region) {
  if (!region || region === 'all' || region === '전국') return 'nationwide';
  if (region === '서울' || region === 'seoul') return 'Seoul';
  return SIDO_EN[region] || String(region);
}

function regionLabelKo(region) {
  if (!region || region === 'all') return '전국';
  if (region === 'seoul') return '서울';
  return String(region);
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
  if (patch.wfh !== undefined) merged.wfh = finiteOr(patch.wfh, merged.wfh);
  if (patch.fare !== undefined) merged.fare = finiteOr(patch.fare, merged.fare);
  if (patch.transitFare !== undefined) merged.fare = finiteOr(patch.transitFare, merged.fare);
  if (patch.tax !== undefined) merged.tax = finiteOr(patch.tax, merged.tax);
  if (patch.localTax !== undefined) merged.tax = finiteOr(patch.localTax, merged.tax);
  if (patch.housing !== undefined) {
    merged.housing = typeof patch.housing === 'boolean' ? (patch.housing ? 1 : 0) : finiteOr(patch.housing, merged.housing);
  }
  if (patch.equity !== undefined) merged.equity = finiteOr(patch.equity, merged.equity);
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
  const merged = {
    tax: patch.tax !== undefined ? finiteOr(patch.tax, cleanBase.tax) : cleanBase.tax,
    local: patch.local !== undefined ? finiteOr(patch.local, cleanBase.local) : cleanBase.local,
    balance: patch.balance !== undefined ? finiteOr(patch.balance, cleanBase.balance) : cleanBase.balance,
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
  if (patch.baseRate !== undefined || patch.interestRate !== undefined) {
    const raw = patch.baseRate !== undefined ? patch.baseRate : patch.interestRate;
    if (raw === null) delete out.baseRate;
    else out.baseRate = r3(clamp(finiteOr(raw, econ.DEFAULT_POLICY.baseRate), 0.25, 12));
  }
  if (patch.minWage !== undefined) {
    if (patch.minWage === null) delete out.minWage;
    else out.minWage = Math.round(clamp(finiteOr(patch.minWage, econ.DEFAULT_POLICY.minWage), 5000, 30000));
  }
  if (patch.vat !== undefined) {
    if (patch.vat === null) delete out.vat;
    else out.vat = r3(clamp(finiteOr(patch.vat, econ.DEFAULT_POLICY.vat), 0, 0.25));
  }
  if (patch.incomeTaxScale !== undefined) {
    if (patch.incomeTaxScale === null) delete out.incomeTaxScale;
    else out.incomeTaxScale = r3(clamp(finiteOr(patch.incomeTaxScale, 1), 0.5, 1.8));
  }
  if (patch.basicPension !== undefined) {
    if (patch.basicPension === null) delete out.basicPension;
    else out.basicPension = Math.round(clamp(finiteOr(patch.basicPension, econ.DEFAULT_POLICY.basicPension), 0, 2000000));
  }
  if (patch.rentCapPct !== undefined) {
    out.rentCapPct = patch.rentCapPct === null ? null : r2(clamp(finiteOr(patch.rentCapPct, 5), 0, 20));
  }
  if (patch.commRentCapPct !== undefined) {
    out.commRentCapPct = patch.commRentCapPct === null ? null : r2(clamp(finiteOr(patch.commRentCapPct, 5), 0, 20));
  }
  if (patch.smallBizSubsidy !== undefined) {
    if (patch.smallBizSubsidy === null) delete out.smallBizSubsidy;
    else out.smallBizSubsidy = Math.round(clamp(finiteOr(patch.smallBizSubsidy, 0), 0, 3000000));
  }
  if (patch.autoRate !== undefined) {
    out.autoRate = Boolean(patch.autoRate);
  }
  if (patch.wfh !== undefined) {
    if (patch.wfh === null) delete out.wfh;
    else out.wfh = r3(clamp(finiteOr(patch.wfh, 0), 0, 0.45));
  }
  return out;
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
  };
}

function sanitizeMicro(prev, raw) {
  const base = prev ? { ...prev, activities: { ...prev.activities }, sentiment: { ...prev.sentiment }, hotTiles: prev.hotTiles.slice() } : defaultMicro();
  if (!raw || typeof raw !== 'object') return base;
  const rawDay = raw.gameDay !== undefined ? raw.gameDay : raw.clock?.day;
  if (rawDay !== undefined && Number.isFinite(Number(rawDay))) {
    base.gameDay = Math.max(0, Math.floor(Number(rawDay)));
  }
  const rawHour = raw.hour !== undefined ? raw.hour : raw.clock?.hour;
  if (rawHour !== undefined && Number.isFinite(Number(rawHour))) {
    base.hour = r2(clamp(Number(rawHour), 0, 24));
  }
  if (raw.agents !== undefined && Number.isFinite(Number(raw.agents))) {
    base.agents = Math.max(0, Math.floor(Number(raw.agents)));
  }
  if (raw.avgCongestion !== undefined && Number.isFinite(Number(raw.avgCongestion))) {
    base.avgCongestion = r3(clamp(Number(raw.avgCongestion), 0, 1));
  }
  if (raw.activities && typeof raw.activities === 'object' && !Array.isArray(raw.activities)) {
    const acts = {};
    for (const [k, v] of Object.entries(raw.activities).slice(0, 24)) {
      const num = Number(v);
      if (Number.isFinite(num) && num >= 0) acts[String(k).slice(0, 32)] = r4(num);
    }
    base.activities = acts;
  }
  const rawHot = Array.isArray(raw.hotTiles) ? raw.hotTiles : (Array.isArray(raw.hot_tiles) ? raw.hot_tiles : null);
  if (rawHot) {
    base.hotTiles = rawHot.slice(0, 20).map(t => {
      if (Array.isArray(t) && t.length >= 2) {
        return {
          tile: String(t[0] ?? '').slice(0, 32),
          region: null,
          count: Math.max(0, Math.floor(finiteOr(t[1], 0))),
        };
      }
      if (t && typeof t === 'object') {
        return {
          tile: String(t.tile ?? t.id ?? ''),
          region: t.region ? String(t.region).slice(0, 32) : null,
          count: Math.max(0, Math.floor(finiteOr(t.count ?? t.agents ?? 0, 0))),
        };
      }
      return { tile: String(t).slice(0, 32), region: null, count: 0 };
    });
  }
  if (raw.sentiment && typeof raw.sentiment === 'object') {
    const s = raw.sentiment;
    if (s.meanMood !== undefined && Number.isFinite(Number(s.meanMood))) {
      base.sentiment.meanMood = r3(clamp(Number(s.meanMood), -1, 1));
    }
    if (s.lonelyRate !== undefined && Number.isFinite(Number(s.lonelyRate))) {
      base.sentiment.lonelyRate = r3(clamp(Number(s.lonelyRate), 0, 1));
    }
    if (s.stressRate !== undefined && Number.isFinite(Number(s.stressRate))) {
      base.sentiment.stressRate = r3(clamp(Number(s.stressRate), 0, 1));
    }
    if (s.sampleCount !== undefined && Number.isFinite(Number(s.sampleCount))) {
      base.sentiment.sampleCount = Math.max(0, Math.floor(Number(s.sampleCount)));
    }
  }
  return base;
}

function r4(v) {
  return Math.round(v * 10000) / 10000;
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

function restoreEconState(B, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const G = B.gus.length;
  const S = B.sectors.length;
  const GS = G * S;
  const checkArr = (arr, len) => Array.isArray(arr) && arr.length === len && arr.every(v => Number.isFinite(Number(v)));
  if (
    !Number.isInteger(raw.week) ||
    raw.week < 0 ||
    !checkArr(raw.E, GS) ||
    !checkArr(raw.D, GS) ||
    !checkArr(raw.O, GS) ||
    !checkArr(raw.V, GS) ||
    !checkArr(raw.shock, GS) ||
    !checkArr(raw.w, S) ||
    !checkArr(raw.p, S) ||
    !checkArr(raw.Rres, G) ||
    !checkArr(raw.Rcom, G) ||
    !checkArr(raw.hist, 52) ||
    !checkArr(raw.closed, GS) ||
    !checkArr(raw.opened, GS)
  ) {
    return null;
  }
  if (raw.rg !== null && raw.rg !== undefined && !checkArr(raw.rg, G)) return null;
  if (
    !Number.isFinite(Number(raw.agg)) ||
    !Number.isFinite(Number(raw.U)) ||
    !Number.isFinite(Number(raw.cpi)) ||
    !Number.isFinite(Number(raw.pie)) ||
    !Number.isFinite(Number(raw.rate)) ||
    !Number.isFinite(Number(raw.mw))
  ) {
    return null;
  }
  const st = {
    week: raw.week,
    E: Float64Array.from(raw.E, Number),
    D: Float64Array.from(raw.D, Number),
    O: Float64Array.from(raw.O, Number),
    V: Float64Array.from(raw.V, Number),
    shock: Float64Array.from(raw.shock, Number),
    agg: Number(raw.agg),
    U: Number(raw.U),
    w: Float64Array.from(raw.w, Number),
    p: Float64Array.from(raw.p, Number),
    Rres: Float64Array.from(raw.Rres, Number),
    Rcom: Float64Array.from(raw.Rcom, Number),
    cpi: Number(raw.cpi),
    hist: Float64Array.from(raw.hist, Number),
    pie: Number(raw.pie),
    rate: Number(raw.rate),
    mw: Number(raw.mw),
    closed: Float64Array.from(raw.closed, Number),
    opened: Float64Array.from(raw.opened, Number),
    hires: finiteOr(raw.hires, 0),
    seps: finiteOr(raw.seps, 0),
    last: null,
  };
  if (raw.rg) st.rg = Float64Array.from(raw.rg, Number);
  return st;
}

function shockMatchesSeoul(shock) {
  const r = String(shock.region || 'all').toLowerCase();
  return r === 'all' || r === '전국' || r === '서울' || r === 'seoul' || r.endsWith('구');
}

function shockMatchesSido(shock, sido) {
  const r = String(shock.region || 'all').toLowerCase();
  if (r === 'all' || r === '전국') return true;
  if (r === 'seoul' && sido === '서울') return true;
  if (sido === '서울' && r.endsWith('구')) return true;
  return r === String(sido).toLowerCase();
}

export class MacroEngine {
  constructor(options = {}) {
    const data = options.data || loadDefaultMacroData(options.root || REPO_ROOT);
    this.seoulEcon = data.seoulEcon;
    this.natEcon = data.natEcon;
    this.seoulGov = data.seoulGov;
    this.koreaGov = data.koreaGov;
    this.demographyData = data.demographyData || loadDemographyData(options.root || REPO_ROOT);

    this.seed = options.seed ?? DEFAULT_SEED;
    this.week = 0;
    this.gameDay = 0;

    this.seoulEconState = econ.initState(this.seoulEcon);
    this.natEconState = econ.initState(this.natEcon);
    this.demographyState = initDemographyState(this.demographyData);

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
    if (active.length > 0 || cong > 0) {
      const ti = govModel.SERVICES.findIndex(s => s[0] === 'transit');
      const hi = govModel.SERVICES.findIndex(s => s[0] === 'health');
      const fi = govModel.SERVICES.findIndex(s => s[0] === 'fire');
      let cityN = 0;
      let citySat = 0;
      let cityApp = 0;
      for (const g of seoulEval.gus) {
        let tMult = 1 + cong * 0.12;
        let hMult = 1;
        let fMult = 1;
        let festLift = 0;
        for (const s of active) {
          const r = String(s.region || 'all');
          const matches = r === 'all' || r === '전국' || r === '서울' || r === 'seoul' || r === g.name || r === g.code;
          if (!matches) continue;
          if (s.kind === 'transit_strike') tMult += 0.35 * s.severity;
          if (s.kind === 'weather') tMult += 0.12 * s.severity;
          if (s.kind === 'heatwave') {
            hMult += 0.18 * s.severity;
            fMult += 0.12 * s.severity;
          }
          if (s.kind === 'festival') {
            tMult += 0.08 * s.severity;
            festLift += 0.8 * s.severity;
          }
        }
        tMult = clamp(tMult, 0.85, 1.85);
        hMult = clamp(hMult, 0.85, 1.5);
        fMult = clamp(fMult, 0.85, 1.5);

        if (ti >= 0) g.load[ti] = r3(g.load[ti] * tMult);
        if (hi >= 0) g.load[hi] = r3(g.load[hi] * hMult);
        if (fi >= 0) g.load[fi] = r3(g.load[fi] * fMult);

        const penalty =
          govModel.K.scale * (0.25 * Math.log2(tMult) + 0.16 * Math.log2(hMult) + 0.1 * Math.log2(fMult)) - festLift;
        const sat = clamp(g.sat - penalty, 0, 100);
        const app = govModel.phi((sat - 50) / govModel.K.spread);
        g.sat = r1(sat);
        g.approval = r3(app);
        cityN += g.residents;
        citySat += g.residents * sat;
        cityApp += g.residents * app;
      }
      if (cityN > 0) {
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
        if (hi >= 0) u.load[hi] = r3(u.load[hi] * hMult);
        if (fi >= 0) u.load[fi] = r3(u.load[fi] * fMult);

        const penalty = govNation.NK.scale * (govNation.NK.w[hi] * Math.log2(hMult) + govNation.NK.w[fi] * Math.log2(fMult));
        const sat = clamp(u.sat - penalty + extraSat, 0, 100);
        const app = govNation.phiN((sat - 50) / govNation.NK.spread);
        u.sat = r1(sat);
        u.approval = r3(app);

        totalPop += meta.pop;
        totalSat += meta.pop * sat;
        totalApp += meta.pop * app;
        const sa = sidoAcc.get(meta.sido) || { name: meta.sido, pop: 0, sat: 0, app: 0, n: 0 };
        sa.pop += meta.pop;
        sa.sat += meta.pop * sat;
        sa.app += meta.pop * app;
        sa.n += 1;
        sidoAcc.set(meta.sido, sa);
      }

      if (totalPop > 0) {
        nationEval.nation.sat = r1(totalSat / totalPop);
        nationEval.nation.approval = r3(totalApp / totalPop);
        nationEval.sido = [...sidoAcc.values()].map(s => ({
          name: s.name,
          pop: s.pop,
          n: s.n,
          sat: r1(s.sat / s.pop),
          approval: r3(s.app / s.pop),
        }));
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
      for (let g = 0; g < G; g++) {
        if (scope === 'city') {
          const r = String(s.region || 'all');
          if (r === 'all' || r === '전국' || r === '서울' || r === 'seoul' || B.guNames[g] === r || B.gus[g] === r) {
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
    const utcMs = Number.isFinite(Number(cleanOpts.utcMs))
      ? Number(cleanOpts.utcMs)
      : cleanOpts._deterministic
        ? this._simUtcMs()
        : Date.now();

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
      gainK: cleanOpts.gainK,
      force: cleanOpts.force,
      activeShockCount: cityShockCount,
      nonDefaultPolicyCount: cityPolicyCount,
      targetCpiYoY: cleanOpts.targetCpiYoY,
      targetUnemploymentPct: cleanOpts.targetUnemploymentPct,
      vat: cityEffPol.vat,
    });

    const nationEntry = calibrateMacroState('nation', this.natEcon, this.natEconState, null, this.anchors, {
      cycle,
      utcMs,
      week: this.week,
      gameDay: this.gameDay,
      gainK: cleanOpts.gainK,
      force: cleanOpts.force,
      activeShockCount: nationShockCount,
      nonDefaultPolicyCount: nationPolicyCount,
      targetCpiYoY: cleanOpts.targetCpiYoY,
      targetUnemploymentPct: cleanOpts.targetUnemploymentPct,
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
    this.micro = sanitizeMicro(this.micro, micro);
    let weeksAdvanced = 0;
    if (micro && typeof micro === 'object' && micro.gameDay !== undefined && Number.isFinite(Number(micro.gameDay))) {
      const sync = this.syncGameDay(Number(micro.gameDay));
      weeksAdvanced = sync.weeksAdvanced;
    }
    if (weeksAdvanced === 0) {
      this._reevaluateGovernance();
      this._updateOpinion(1);
    }
    return {
      ok: true,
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
    if (!spec || typeof spec !== 'object') {
      return { ok: false, error: 'shock spec must be an object' };
    }
    const action = String(spec.action || 'add').toLowerCase();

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
      const before = this.shocks.length;
      this.shocks = this.shocks.filter(s => {
        if (spec.id && s.id === spec.id) return false;
        if (!spec.id && spec.kind && s.kind === spec.kind && (!spec.region || s.region === spec.region)) return false;
        return true;
      });
      const cleared = before - this.shocks.length;
      this._reevaluateGovernance();
      if (cleared > 0) {
        this._pushNews({
          scope: 'shock',
          region: regionLabelKo(spec.region),
          topic: spec.kind || 'clear',
          severity: 'info',
          headlineKo: `외부 충격 ${cleared}건이 해제되었습니다.`,
          headlineEn: `Cleared ${cleared} active shock(s).`,
        });
      }
      return { ok: true, cleared, shocks: this.shocks.map(s => ({ ...s })), directives: this.getDirectives() };
    }

    const kind = String(spec.kind || '').trim();
    if (!SUPPORTED_SHOCK_KINDS.includes(kind)) {
      return { ok: false, error: `unsupported shock kind: ${kind}`, supportedKinds: [...SUPPORTED_SHOCK_KINDS] };
    }
    const meta = SHOCK_LABELS[kind];
    const severity = r2(clamp(finiteOr(spec.severity, 0.5), 0.05, 1.0));
    const startDay = Math.max(0, Math.floor(finiteOr(spec.startDay, this.gameDay)));
    const durationDays = Math.floor(clamp(finiteOr(spec.durationDays, 7), 1, 365));
    const region = spec.region ? String(spec.region).slice(0, 32) : 'all';
    const id = spec.id ? String(spec.id).slice(0, 64) : `shock-${++this.shockSeq}`;
    const label = spec.label ? String(spec.label).slice(0, 80) : meta.ko;

    const shock = {
      id,
      kind,
      region,
      severity,
      startDay,
      durationDays,
      label,
      weather: spec.weather !== undefined ? spec.weather : meta.weather,
      event: spec.event !== undefined ? spec.event : meta.event,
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
          if (s.severity >= weatherSev) {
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
    const latest = this.news.length ? this.news[this.news.length - 1] : null;
    const topNewsKo = latest
      ? latest.headlineKo
      : `전국 소비자물가 ${natInd.cpiYoY.toFixed(1)}%, 실업률 ${natInd.unemployment.toFixed(1)}%, 서울 만족도 ${this.seoulGovEval.city.sat.toFixed(1)}점입니다.`;
    const topNewsEn = latest
      ? latest.headlineEn
      : `National CPI y/y ${natInd.cpiYoY.toFixed(1)}%, unemployment ${natInd.unemployment.toFixed(1)}%, Seoul satisfaction ${this.seoulGovEval.city.sat.toFixed(1)}.`;

    const effEcon = this._effectiveEconPolicy('nation');
    const demo = this.getDemographySnapshot();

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
    };
  }

  getState() {
    return {
      version: MACRO_VERSION,
      seed: this.seed,
      week: this.week,
      gameDay: this.gameDay,
      clock: { gameDay: this.gameDay, week: this.week },
      city: this.getCitySnapshot(),
      nation: this.getNationSnapshot(),
      demography: this.getDemographySnapshot(),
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
      version: MACRO_VERSION,
      savedUtcMs: Date.now(),
      seed: this.seed,
      week: this.week,
      gameDay: this.gameDay,
      seoulEconState: serializeEconState(this.seoulEconState),
      natEconState: serializeEconState(this.natEconState),
      demographyState: serializeDemographyState(this.demographyState),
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
    if (!data || typeof data !== 'object' || data.schema !== 'koop-macro-checkpoint-v1') return false;
    if (!Number.isInteger(data.week) || data.week < 0 || !Number.isInteger(data.gameDay) || data.gameDay < 0) return false;
    const seoulSt = restoreEconState(this.seoulEcon, data.seoulEconState);
    const natSt = restoreEconState(this.natEcon, data.natEconState);
    if (!seoulSt || !natSt) return false;

    const cohort = buildOpinionCohort(data.seed ?? this.seed, this.natEcon.gus);
    if (data.opinionX && typeof data.opinionX === 'object') {
      for (const t of OPINION_TOPICS) {
        const arr = data.opinionX[t];
        if (Array.isArray(arr) && arr.length === cohort.people.length && arr.every(v => Number.isFinite(Number(v)))) {
          cohort.x[t] = arr.map(v => clamp(Number(v), -1, 1));
        }
      }
    }

    this.seed = data.seed ?? this.seed;
    this.week = data.week;
    this.gameDay = data.gameDay;
    this.seoulEconState = seoulSt;
    this.natEconState = natSt;
    this.seoulPolicy = normalizeSeoulPolicyPatch(govModel.DEFAULT_POLICY, data.seoulPolicy || {});
    this.nationPolicy = normalizeNationPolicyPatch(DEFAULT_NATION_POLICY, data.nationPolicy || {});
    this.econPolicy = normalizeEconPolicyPatch({}, data.econPolicy || {});

    this.shocks = Array.isArray(data.shocks)
      ? data.shocks
          .filter(s => s && typeof s === 'object' && SUPPORTED_SHOCK_KINDS.includes(s.kind))
          .slice(-MAX_SHOCKS)
          .map(s => ({
            id: String(s.id || `shock-${++this.shockSeq}`),
            kind: s.kind,
            region: String(s.region || 'all'),
            severity: r2(clamp(finiteOr(s.severity, 0.5), 0.05, 1)),
            startDay: Math.max(0, Math.floor(finiteOr(s.startDay, 0))),
            durationDays: Math.floor(clamp(finiteOr(s.durationDays, 7), 1, 365)),
            label: String(s.label || SHOCK_LABELS[s.kind].ko),
            weather: s.weather ?? null,
            event: s.event ?? null,
          }))
      : [];
    this.shockSeq = Math.max(this.shocks.length, Math.floor(finiteOr(data.shockSeq, this.shocks.length)));

    this.news = Array.isArray(data.news)
      ? data.news
          .filter(n => n && typeof n === 'object' && typeof n.headlineKo === 'string')
          .slice(-MAX_NEWS)
          .map(n => ({ ...n, estimated: true }))
      : [];
    this.newsSeq = Math.max(this.news.length, Math.floor(finiteOr(data.newsSeq, this.news.length)));
    this.micro = sanitizeMicro(defaultMicro(), data.micro || {});
    this.opinionCohort = cohort;

    const maxEntries = Math.max(
      2,
      Math.min(200, Math.floor(finiteOr(this.anchors?.assimilationDefaults?.maxLedgerEntries, 50))),
    );
    const prevReloadCount = this.calibration?.anchorsReloadCount || 0;
    const prevReloadedUtcMs = this.calibration?.anchorsReloadedUtcMs ?? null;
    if (data.calibration && typeof data.calibration === 'object') {
      const c = data.calibration;
      this.calibration = {
        enabled: c.enabled !== undefined ? Boolean(c.enabled) : true,
        cycles: Math.max(0, Math.floor(finiteOr(c.cycles, 0))),
        autoEveryWeeks: c.autoEveryWeeks !== undefined
          ? Math.max(0, Math.min(52, Math.floor(finiteOr(c.autoEveryWeeks, 4))))
          : 4,
        lastUtcMs: Number.isFinite(Number(c.lastUtcMs)) ? Number(c.lastUtcMs) : null,
        anchorsReloadCount: prevReloadCount,
        anchorsReloadedUtcMs: prevReloadedUtcMs,
        ledger: Array.isArray(c.ledger)
          ? c.ledger
              .filter(e => e && typeof e === 'object' && typeof e.scope === 'string')
              .slice(-maxEntries)
              .map(e => ({
                ...e,
                priorEstimated: e.priorEstimated ? { ...e.priorEstimated } : undefined,
                posteriorEstimated: e.posteriorEstimated ? { ...e.posteriorEstimated } : undefined,
                adjustments: Array.isArray(e.adjustments) ? e.adjustments.map(a => ({ ...a })) : [],
                estimated: true,
              }))
          : [],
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

    this.demographyState = data.demographyState
      ? restoreDemographyState(data.demographyState, this.demographyData)
      : initDemographyState(this.demographyData);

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
    const chunks = [];
    let aborted = false;
    req.on('data', chunk => {
      if (aborted) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        aborted = true;
        reject(Object.assign(new Error('payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(Object.assign(new Error('json body must be an object'), { statusCode: 400 }));
          return;
        }
        resolve(parsed);
      } catch {
        reject(Object.assign(new Error('invalid json'), { statusCode: 400 }));
      }
    });
    req.on('error', err => {
      if (!aborted) reject(Object.assign(err, { statusCode: 400 }));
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

  if (checkpointPath) {
    engine.loadCheckpoint(checkpointPath);
  }

  const send = (res, status, payload) => {
    const headers = {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, authorization',
    };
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
        if (pathname === '/directives') return send(res, 200, engine.getDirectives());
        if (pathname === '/calibration') return send(res, 200, engine.getCalibrationState());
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
        let body;
        try {
          body = await readJsonBody(req);
        } catch (err) {
          return send(res, err.statusCode || 400, { ok: false, error: err.message || 'invalid json' });
        }

        if (pathname === '/tick') {
          if (body.micro && typeof body.micro === 'object') {
            engine.micro = sanitizeMicro(engine.micro, body.micro);
          }
          if (body.gameDay !== undefined && body.weeks === undefined) {
            const sync = engine.syncGameDay(Number(body.gameDay));
            return send(res, 200, { ok: true, ...sync, state: engine.getState() });
          }
          const weeks = body.weeks === undefined ? 1 : Number(body.weeks);
          const state = engine.stepWeek(weeks);
          return send(res, 200, { ok: true, state });
        }

        if (pathname === '/micro') {
          return send(res, 200, engine.ingestMicro(body));
        }

        if (pathname === '/policy') {
          const out = engine.applyPolicy(body);
          return send(res, out.ok ? 200 : 400, out);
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

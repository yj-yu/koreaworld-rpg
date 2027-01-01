// Longitudinal behavioral history ring buffer, heterogeneous bounded-rationality choice kernels,
// and calibrated O(1) distribution-first citizen allocation for KO-OP's background mind service.
//
// Research foundations:
// - Peng, Toubia et al. (Sep 2026, Science Advances, doi:10.1126/sciadv.aeh8260),
//   Distortion #5: hyper-rationality vs heterogeneous human bounded rationality
// - Pourtaheri & Zareei (Oct 2026, arXiv:2610.03998),
//   behavioral history outperforming static demographic descriptions for synthetic personas
// - Ozkan (Jul 2026, arXiv:2607.18310),
//   O(1) distribution-first population simulation with over-dispersion damping and collapse guard
// - Kahneman & Tversky (1979, 1992) prospect theory loss aversion & diminishing sensitivity;
//   Laibson (1997) quasi-hyperbolic beta-delta present bias; Huber et al. (1982) attraction effect
//
// Strict acyclic leaf module: imports ONLY hashStr from public/npc/psyche.js.
// All behavioral history events, bounded-rationality parameters, and distribution-first allocations
// are synthetic model estimates (estimated: true), never real individual transaction records or predictions.

import { hashStr } from '../../../public/npc/psyche.js';

export const BEHAVIORAL_HISTORY_SCHEMA = 'koop-bh/1';
export const MAX_BEHAVIORAL_EVENTS = 24;
export const MAX_DEDUP_KEYS = 24;

export const BEHAVIORAL_DOMAINS = Object.freeze([
  'spending',
  'commute',
  'housing',
  'civic',
  'media',
  'micro_econ',
]);

const DOMAIN_INDEX = Object.freeze(
  Object.fromEntries(BEHAVIORAL_DOMAINS.map((d, i) => [d, i])),
);

export const DOMAIN_ACTIONS = Object.freeze({
  spending: Object.freeze([
    'cut_discretionary',
    'precautionary_save',
    'maintain_budget',
    'maintain_spending',
    'impulse_spend',
  ]),
  commute: Object.freeze([
    'subway_bus',
    'remote_wfh',
    'walk_bike',
    'car_taxi',
    'staggered_transit',
  ]),
  housing: Object.freeze([
    'renew_current',
    'shift_to_wolse',
    'seek_jeonse',
    'downsize_move',
    'stay_owner_wait',
  ]),
  civic: Object.freeze([
    'help_neighbor',
    'join_local_care',
    'follow_advisory',
    'observe_quietly',
    'voice_complaint',
  ]),
  media: Object.freeze([
    'verify_news',
    'share_local_news',
    'follow_economic_brief',
    'discuss_online',
    'tune_out',
  ]),
  micro_econ: Object.freeze([
    'stick_default',
    'cautious_hold',
    'cooperate_local',
    'switch_provider',
    'accept_fair_offer',
    'reject_unfair_offer',
  ]),
});

export const BEHAVIORAL_DISCLAIMER =
  'Model estimate of longitudinal citizen behavioral history, bounded-rationality choice kernels, and calibrated distribution-first allocation, not measured individual transaction records or predictions.';

// Banned punctuation (U+2013, U+2014, U+00B7) built from char codes so source stays clean.
const AI_PUNCT_RE = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/g;
const FORBIDDEN_OBJECT_KEYS = new Set([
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

const MAX_SCAN_EVENTS = 128;
const MAX_CHOICE_OPTIONS = 16;
const MAX_PAYOFF_HORIZON = 60;
const MAX_ALLOC_MINDS = 5000;
const MAX_ATTR_DIMS = 8;

// Measured reference: Statistics Korea / MOIS 2025 adult resident age shares (used for O(1) default priors).
const KOSIS_AGE_PRIOR = Object.freeze({
  '18-29': 0.165,
  '30-39': 0.155,
  '40-49': 0.185,
  '50-59': 0.195,
  '60+': 0.300,
});

function isPlainObj(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isForbiddenKey(k) {
  if (typeof k !== 'string') return true;
  if (FORBIDDEN_OBJECT_KEYS.has(k)) return true;
  const t = k.trim();
  if (!t || FORBIDDEN_OBJECT_KEYS.has(t)) return true;
  const firstToken = t.split(/\s+/, 1)[0];
  if (FORBIDDEN_OBJECT_KEYS.has(firstToken)) return true;
  return false;
}

function sliceUtf16Safe(s, maxLen) {
  if (typeof s !== 'string' || maxLen <= 0) return '';
  if (s.length <= maxLen) return s;
  let end = maxLen;
  const prev = s.charCodeAt(end - 1);
  const next = s.charCodeAt(end);
  if (prev >= 0xd800 && prev <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) {
    end -= 1;
  }
  return s.slice(0, end);
}

function allocateUniqueOptionId(rawId, fallbackBase, usedIds) {
  const cleaned = scrubText(rawId, 48);
  let base = cleaned && !isForbiddenKey(cleaned) ? cleaned : fallbackBase;
  if (isForbiddenKey(base)) base = 'opt';
  let candidate = base;
  if (usedIds.has(candidate) || isForbiddenKey(candidate)) {
    let suffix = 2;
    while (suffix < 1000) {
      const stem = sliceUtf16Safe(base, Math.max(1, 48 - String(suffix).length - 1));
      candidate = `${stem}_${suffix}`;
      if (!usedIds.has(candidate) && !isForbiddenKey(candidate)) break;
      suffix += 1;
    }
  }
  usedIds.add(candidate);
  return candidate;
}

function cleanZero(v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function cl(v, lo, hi) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return cleanZero(lo);
  return cleanZero(Math.max(lo, Math.min(hi, v)));
}

function round4(v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  const r = Math.round(v * 10000) / 10000;
  return cleanZero(r);
}

function safeNum(v, fallback = 0) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return cleanZero(fallback);
    return cleanZero(v);
  }
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s || s.length > 48) return cleanZero(fallback);
    const n = Number(s);
    if (!Number.isFinite(n)) return cleanZero(fallback);
    return cleanZero(n);
  }
  return cleanZero(fallback);
}

function strictFiniteNum(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return NaN;
    return cleanZero(v);
  }
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s || s.length > 48) return NaN;
    const n = Number(s);
    if (!Number.isFinite(n)) return NaN;
    return cleanZero(n);
  }
  return NaN;
}

function safeStr(v, fallback = '') {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(cleanZero(v));
  return fallback;
}

function scrubText(v, maxLen = 40) {
  const s = safeStr(v, '');
  if (!s) return '';
  const cleaned = s.replace(AI_PUNCT_RE, ',').replace(CONTROL_CHAR_RE, ' ').trim();
  const sliced = sliceUtf16Safe(cleaned, maxLen);
  return typeof sliced.toWellFormed === 'function'
    ? sliced.toWellFormed()
    : sliced.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\uFFFD');
}

function sig(x) {
  const cx = cl(safeNum(x, 0), -40, 40);
  return cleanZero(1 / (1 + Math.exp(-cx)));
}

function u01(key) {
  return cleanZero((hashStr(String(key)) + 0.5) / 4294967296);
}

function safeExp(x) {
  const cx = cl(safeNum(x, 0), -60, 60);
  return cleanZero(Math.exp(cx));
}

function emptyDomainCounts() {
  const m = Object.create(null);
  for (let i = 0; i < BEHAVIORAL_DOMAINS.length; i++) {
    m[BEHAVIORAL_DOMAINS[i]] = 0;
  }
  return copyDomainMap(m);
}

function copyDomainMap(src) {
  const out = {};
  for (let i = 0; i < BEHAVIORAL_DOMAINS.length; i++) {
    const d = BEHAVIORAL_DOMAINS[i];
    out[d] = cleanZero(safeNum(src ? src[d] : 0, 0));
  }
  return out;
}

function resolveDomain(raw) {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw < BEHAVIORAL_DOMAINS.length) {
    return BEHAVIORAL_DOMAINS[raw];
  }
  if (typeof raw === 'string') {
    const s = raw.trim().toLowerCase();
    if (Object.hasOwn(DOMAIN_INDEX, s)) return s;
  }
  return '';
}

function resolveAction(domain, raw) {
  const s = scrubText(raw, 32).toLowerCase().replace(/[^a-z0-9_:-]/g, '_');
  if (!s || isForbiddenKey(s)) {
    const list = DOMAIN_ACTIONS[domain];
    return list ? list[0] : 'observe_quietly';
  }
  return s;
}

function recomputeDomainSummaries(events) {
  const counts = Object.create(null);
  const sums = Object.create(null);
  for (let i = 0; i < BEHAVIORAL_DOMAINS.length; i++) {
    const d = BEHAVIORAL_DOMAINS[i];
    counts[d] = 0;
    sums[d] = 0;
  }
  let lastT = null;
  for (let i = 0; i < events.length; i++) {
    if (!Object.hasOwn(events, i)) continue;
    const ev = events[i];
    if (!ev || !Object.hasOwn(DOMAIN_INDEX, ev.domain)) continue;
    counts[ev.domain] += 1;
    sums[ev.domain] += ev.outcome;
    lastT = ev.t;
  }
  const domainCounts = {};
  const domainMeanOutcome = {};
  for (let i = 0; i < BEHAVIORAL_DOMAINS.length; i++) {
    const d = BEHAVIORAL_DOMAINS[i];
    const c = counts[d];
    domainCounts[d] = c;
    domainMeanOutcome[d] = c > 0 ? round4(sums[d] / c) : 0;
  }
  return { domainCounts, domainMeanOutcome, lastRecordedT: lastT };
}

function normalizeEventRecord(raw, seqFallback) {
  if (!isPlainObj(raw)) return null;
  // Single-read capture of every property on untrusted object.
  const rawDomain = raw.domain;
  const rawAction = raw.action;
  const rawT = raw.t;
  const rawOutcome = raw.outcome;
  const rawMag = raw.magnitude;
  const rawCtx = raw.context;
  const rawSeq = raw.seq;

  const domain = resolveDomain(rawDomain);
  if (!domain) return null;
  const tVal = strictFiniteNum(rawT);
  const t = Number.isFinite(tVal) ? round4(cl(tVal, -1e6, 1e9)) : 0;
  const action = resolveAction(domain, rawAction);
  const outcomeVal = strictFiniteNum(rawOutcome);
  const outcome = Number.isFinite(outcomeVal) ? round4(cl(outcomeVal, -1, 1)) : 0;
  const magVal = strictFiniteNum(rawMag);
  const magnitude = Number.isFinite(magVal) ? round4(cl(magVal, 0, 1)) : 0.5;
  const context = scrubText(rawCtx, 40);
  const seqVal = strictFiniteNum(rawSeq);
  const seq = Number.isInteger(seqVal) && seqVal >= 0 && seqVal <= 1e9 ? seqVal : seqFallback;

  return { seq, t, domain, action, outcome, magnitude, context };
}

function normalizeColdTuple(tuple, seqFallback) {
  if (!Array.isArray(tuple) || tuple.length < 3) return null;
  // Sparse-array safe single-read capture for tuple positions 0..5.
  if (!Object.hasOwn(tuple, 0) || !Object.hasOwn(tuple, 1) || !Object.hasOwn(tuple, 2)) return null;
  const rawT = tuple[0];
  const rawDomain = tuple[1];
  const rawAction = tuple[2];
  const rawOutcome = Object.hasOwn(tuple, 3) ? tuple[3] : 0;
  const rawMag = Object.hasOwn(tuple, 4) ? tuple[4] : 0.5;
  const rawCtx = Object.hasOwn(tuple, 5) ? tuple[5] : '';

  const domain = resolveDomain(rawDomain);
  if (!domain) return null;
  const tVal = strictFiniteNum(rawT);
  if (!Number.isFinite(tVal)) return null;
  const t = round4(cl(tVal, -1e6, 1e9));
  const action = resolveAction(domain, rawAction);
  const outcomeVal = strictFiniteNum(rawOutcome);
  const outcome = Number.isFinite(outcomeVal) ? round4(cl(outcomeVal, -1, 1)) : 0;
  const magVal = strictFiniteNum(rawMag);
  const magnitude = Number.isFinite(magVal) ? round4(cl(magVal, 0, 1)) : 0.5;
  const context = scrubText(rawCtx, 40);

  return { seq: seqFallback, t, domain, action, outcome, magnitude, context };
}

export function createBehavioralHistory(mind, saved = null, _worldBrief = null, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const rawMax = o.maxEvents;
  const maxEvents = Math.max(4, Math.min(64, Math.floor(safeNum(rawMax, MAX_BEHAVIORAL_EVENTS))));

  const events = [];
  let totalRecorded = 0;
  let nextSeq = 0;

  if (isPlainObj(saved)) {
    // Single-read getter TOCTOU capture on persisted checkpoint payload.
    const rawVersion = saved.v;
    const rawTotal = saved.n;
    const rawNextSeq = saved.q;
    const rawEvents = saved.e;

    const versionOk = rawVersion === undefined || rawVersion === 1;
    if (versionOk && Array.isArray(rawEvents)) {
      const totalLen = Math.min(rawEvents.length, MAX_SCAN_EVENTS);
      const start = Math.max(0, rawEvents.length - MAX_SCAN_EVENTS);
      // Scan bounded tail so even oversized hostile arrays stay O(1) and keep most recent valid tuples.
      const scanEnd = Math.min(rawEvents.length, start + totalLen);
      for (let i = start; i < scanEnd; i++) {
        if (!Object.hasOwn(rawEvents, i)) continue;
        const entry = rawEvents[i];
        const parsed = Array.isArray(entry)
          ? normalizeColdTuple(entry, events.length)
          : normalizeEventRecord(entry, events.length);
        if (parsed) {
          events.push(parsed);
        }
      }
      if (events.length > maxEvents) {
        events.splice(0, events.length - maxEvents);
      }
      for (let i = 0; i < events.length; i++) {
        events[i].seq = i;
      }
    }

    const nVal = strictFiniteNum(rawTotal);
    const qVal = strictFiniteNum(rawNextSeq);
    const safeN = Number.isFinite(nVal) && nVal >= 0 ? Math.min(1e9, Math.floor(nVal)) : 0;
    const safeQ = Number.isFinite(qVal) && qVal >= 0 ? Math.min(1e9, Math.floor(qVal)) : 0;
    totalRecorded = Math.max(events.length, safeN);
    nextSeq = Math.max(events.length, safeQ);
    if (events.length > 0 && nextSeq > events.length) {
      const baseSeq = nextSeq - events.length;
      for (let i = 0; i < events.length; i++) {
        events[i].seq = baseSeq + i;
      }
    }
  }

  const { domainCounts, domainMeanOutcome, lastRecordedT } = recomputeDomainSummaries(events);

  return {
    schema: BEHAVIORAL_HISTORY_SCHEMA,
    maxEvents,
    nextSeq,
    totalRecorded,
    events,
    domainCounts,
    domainMeanOutcome,
    lastRecordedT,
    recentDedupKeys: [],
  };
}

export function ensureBehavioralHistory(mind, saved = null, worldBrief = null) {
  if (!isPlainObj(mind)) return createBehavioralHistory(null, saved, worldBrief);
  const existing = mind.behavioralHistory;
  const existingEvents = isPlainObj(existing) ? existing.events : null;
  const existingCounts = isPlainObj(existing) ? existing.domainCounts : null;
  const existingMeans = isPlainObj(existing) ? existing.domainMeanOutcome : null;
  if (
    isPlainObj(existing) &&
    existing.schema === BEHAVIORAL_HISTORY_SCHEMA &&
    Array.isArray(existingEvents) &&
    isPlainObj(existingCounts) &&
    isPlainObj(existingMeans)
  ) {
    const maxRaw = strictFiniteNum(existing.maxEvents);
    const maxEvents = Number.isFinite(maxRaw)
      ? Math.max(4, Math.min(64, Math.floor(maxRaw)))
      : MAX_BEHAVIORAL_EVENTS;
    existing.maxEvents = maxEvents;

    let eventsArr = existingEvents;
    if (eventsArr.length > MAX_SCAN_EVENTS) {
      const compacted = [];
      const scanStart = Math.max(0, eventsArr.length - MAX_SCAN_EVENTS);
      for (let i = scanStart; i < eventsArr.length; i++) {
        if (!Object.hasOwn(eventsArr, i)) continue;
        const ev = normalizeEventRecord(eventsArr[i], i);
        if (ev) compacted.push(ev);
      }
      if (compacted.length > maxEvents) {
        compacted.splice(0, compacted.length - maxEvents);
      }
      existing.events = compacted;
      eventsArr = compacted;
    }

    const evLen = eventsArr.length;
    const seqRaw = strictFiniteNum(existing.nextSeq);
    const safeSeq = Number.isFinite(seqRaw) && seqRaw >= 0 ? Math.min(1e9, Math.floor(seqRaw)) : 0;
    existing.nextSeq = Math.max(evLen, safeSeq);
    const totRaw = strictFiniteNum(existing.totalRecorded);
    const safeTot = Number.isFinite(totRaw) && totRaw >= 0 ? Math.min(1e9, Math.floor(totRaw)) : 0;
    existing.totalRecorded = Math.max(evLen, safeTot);

    const existingDedup = existing.recentDedupKeys;
    if (!Array.isArray(existingDedup)) {
      existing.recentDedupKeys = [];
    } else if (existingDedup.length > MAX_DEDUP_KEYS * 2) {
      const compactedDedup = [];
      const dStart = Math.max(0, existingDedup.length - MAX_DEDUP_KEYS);
      for (let i = dStart; i < existingDedup.length; i++) {
        if (!Object.hasOwn(existingDedup, i)) continue;
        const dk = typeof existingDedup[i] === 'string' ? scrubText(existingDedup[i], 64) : '';
        if (dk) compactedDedup.push(dk);
      }
      existing.recentDedupKeys = compactedDedup;
    }
    return existing;
  }
  const created = createBehavioralHistory(mind, saved, worldBrief);
  mind.behavioralHistory = created;
  return created;
}

export function serializeBehavioralHistory(bh) {
  if (!isPlainObj(bh)) return null;
  const rawEvents = bh.events;
  const rawTotal = safeNum(bh.totalRecorded, 0);
  const rawNextSeq = safeNum(bh.nextSeq, 0);
  const maxEvents = Math.max(4, Math.min(64, Math.floor(safeNum(bh.maxEvents, MAX_BEHAVIORAL_EVENTS))));
  if (!Array.isArray(rawEvents)) return null;

  const tuples = [];
  const start = Math.max(0, rawEvents.length - maxEvents);
  const end = rawEvents.length;
  for (let i = start; i < end; i++) {
    if (!Object.hasOwn(rawEvents, i)) continue;
    const ev = normalizeEventRecord(rawEvents[i], i);
    if (!ev) continue;
    tuples.push([
      ev.t,
      DOMAIN_INDEX[ev.domain],
      ev.action,
      ev.outcome,
      ev.magnitude,
      ev.context,
    ]);
  }
  const n = Math.max(tuples.length, Math.min(1e9, Math.max(0, Math.floor(rawTotal))));
  const q = Math.max(tuples.length, Math.min(1e9, Math.max(0, Math.floor(rawNextSeq))));
  if (tuples.length === 0 && n === 0) return null;
  return { v: 1, n, q, e: tuples };
}

export function recordBehavioralEvent(mind, event, opts = {}) {
  if (!isPlainObj(mind)) {
    return { recorded: false, reason: 'invalid_mind', count: 0, totalRecorded: 0 };
  }
  const bh = ensureBehavioralHistory(mind);
  const o = isPlainObj(opts) ? opts : {};
  const rawDedup = o.dedupKey;
  const dedupKey = typeof rawDedup === 'string' && rawDedup.trim() ? scrubText(rawDedup, 64) : '';
  if (dedupKey) {
    let dupFound = false;
    for (let i = 0; i < bh.recentDedupKeys.length; i++) {
      if (Object.hasOwn(bh.recentDedupKeys, i) && bh.recentDedupKeys[i] === dedupKey) {
        dupFound = true;
        break;
      }
    }
    if (dupFound) {
      return { recorded: false, reason: 'dedup', count: bh.events.length, totalRecorded: bh.totalRecorded };
    }
  }

  const normalized = normalizeEventRecord(event, bh.nextSeq);
  if (!normalized) {
    return { recorded: false, reason: 'invalid_event', count: bh.events.length, totalRecorded: bh.totalRecorded };
  }
  normalized.seq = bh.nextSeq;
  bh.nextSeq += 1;
  bh.totalRecorded += 1;
  bh.events.push(normalized);
  if (bh.events.length > bh.maxEvents) {
    const dense = [];
    for (let i = 0; i < bh.events.length; i++) {
      if (Object.hasOwn(bh.events, i)) dense.push(bh.events[i]);
    }
    bh.events = dense.length > bh.maxEvents ? dense.slice(dense.length - bh.maxEvents) : dense;
  }

  if (dedupKey) {
    bh.recentDedupKeys.push(dedupKey);
    if (bh.recentDedupKeys.length > MAX_DEDUP_KEYS) {
      const denseKeys = [];
      for (let i = 0; i < bh.recentDedupKeys.length; i++) {
        if (Object.hasOwn(bh.recentDedupKeys, i)) denseKeys.push(bh.recentDedupKeys[i]);
      }
      bh.recentDedupKeys = denseKeys.length > MAX_DEDUP_KEYS ? denseKeys.slice(denseKeys.length - MAX_DEDUP_KEYS) : denseKeys;
    }
  }

  const summary = recomputeDomainSummaries(bh.events);
  bh.domainCounts = summary.domainCounts;
  bh.domainMeanOutcome = summary.domainMeanOutcome;
  bh.lastRecordedT = summary.lastRecordedT;

  return {
    recorded: true,
    event: { ...normalized },
    count: bh.events.length,
    totalRecorded: bh.totalRecorded,
  };
}

function captureBriefForBehavior(worldBrief) {
  if (!isPlainObj(worldBrief)) {
    return {
      gameDay: 0,
      weekend: false,
      cpiYoY: null,
      unemployment: null,
      transitStrike: false,
      heatwave: false,
      fineDust: false,
      inflationShock: false,
      wfhPolicy: 0,
      pm25UgM3: null,
      housingRateStress: false,
      seoulWolseSharePct: null,
      seoulYouthRirPct: null,
      seoulDsrStressPct: null,
      peakSubwayCrowdingPct: null,
      transitDelayMin: null,
    };
  }
  const rawDay = worldBrief.gameDay;
  const rawWeekend = worldBrief.weekend;
  const rawCpi = worldBrief.cpiYoY;
  const rawUnemp = worldBrief.unemployment;
  const rawStrike = worldBrief.transitStrike;
  const rawHeat = worldBrief.heatwave;
  const rawWeather = worldBrief.weather;
  const rawShocks = worldBrief.activeShocks;
  const rawPolicies = worldBrief.activePolicies;
  const rawCe = worldBrief.climateEnergy;
  const rawHc = worldBrief.housingCredit;
  const rawTl = worldBrief.transitLogistics;

  const weatherDust = isPlainObj(rawWeather) ? Boolean(rawWeather.dust) : false;
  const weatherHeat = isPlainObj(rawWeather) ? Boolean(rawWeather.heat) : false;

  let hasInflationShock = false;
  let hasFineDustShock = false;
  let hasStrikeShock = false;
  let hasHeatShock = false;
  if (Array.isArray(rawShocks)) {
    const cap = Math.min(rawShocks.length, 24);
    for (let i = 0; i < cap; i++) {
      if (!Object.hasOwn(rawShocks, i)) continue;
      const item = rawShocks[i];
      if (item === 'inflation_shock') hasInflationShock = true;
      else if (item === 'fine_dust') hasFineDustShock = true;
      else if (item === 'transit_strike') hasStrikeShock = true;
      else if (item === 'heatwave') hasHeatShock = true;
    }
  }

  let wfhPolicy = 0;
  if (isPlainObj(rawPolicies)) {
    const seoulPol = rawPolicies.seoul;
    if (isPlainObj(seoulPol)) {
      wfhPolicy = cl(safeNum(seoulPol.wfh, 0), 0, 1);
    }
  }

  let pm25UgM3 = null;
  let airAlert = false;
  if (isPlainObj(rawCe)) {
    const pm = strictFiniteNum(rawCe.pm25UgM3);
    if (Number.isFinite(pm)) pm25UgM3 = cl(pm, 0, 300);
    airAlert = Boolean(rawCe.airQualityAlertActive);
  }

  let housingRateStress = false;
  let seoulWolseSharePct = null;
  let seoulYouthRirPct = null;
  let seoulDsrStressPct = null;
  if (isPlainObj(rawHc)) {
    housingRateStress = Boolean(rawHc.rateHikeStressActive);
    const ws = strictFiniteNum(rawHc.seoulWolseSharePct);
    const yr = strictFiniteNum(rawHc.seoulYouthRirPct);
    const dsr = strictFiniteNum(rawHc.seoulDsrStressPct);
    if (Number.isFinite(ws)) seoulWolseSharePct = cl(ws, 0, 100);
    if (Number.isFinite(yr)) seoulYouthRirPct = cl(yr, 0, 100);
    if (Number.isFinite(dsr)) seoulDsrStressPct = cl(dsr, 0, 100);
  }

  let peakSubwayCrowdingPct = null;
  let transitDelayMin = null;
  if (isPlainObj(rawTl)) {
    const crowd = strictFiniteNum(rawTl.peakSubwayCrowdingPct);
    const delay = strictFiniteNum(rawTl.transitDelayMin);
    if (Number.isFinite(crowd)) peakSubwayCrowdingPct = cl(crowd, 0, 300);
    if (Number.isFinite(delay)) transitDelayMin = cl(delay, 0, 180);
  }

  const cpiVal = strictFiniteNum(rawCpi);
  const unempVal = strictFiniteNum(rawUnemp);

  return {
    gameDay: Math.floor(cl(safeNum(rawDay, 0), -1e5, 1e7)),
    weekend: Boolean(rawWeekend),
    cpiYoY: Number.isFinite(cpiVal) ? cl(cpiVal, -10, 50) : null,
    unemployment: Number.isFinite(unempVal) ? cl(unempVal, 0, 50) : null,
    transitStrike: Boolean(rawStrike || hasStrikeShock),
    heatwave: Boolean(rawHeat || weatherHeat || hasHeatShock),
    fineDust: Boolean(weatherDust || airAlert || hasFineDustShock || (pm25UgM3 !== null && pm25UgM3 > 35)),
    inflationShock: hasInflationShock,
    wfhPolicy,
    pm25UgM3,
    housingRateStress,
    seoulWolseSharePct,
    seoulYouthRirPct,
    seoulDsrStressPct,
    peakSubwayCrowdingPct,
    transitDelayMin,
  };
}

function readMindTraits(mind) {
  const id = scrubText(mind?.id, 128) || 'unknown';
  const rawP = mind?.p;
  const p = isPlainObj(rawP) ? rawP : {};
  const rawPs = mind?.psyche;
  const ps = isPlainObj(rawPs) ? rawPs : {};
  const b5Raw = ps.b5;
  const b5 = [0, 0, 0, 0, 0];
  if (Array.isArray(b5Raw)) {
    for (let i = 0; i < 5; i++) {
      if (Object.hasOwn(b5Raw, i)) b5[i] = safeNum(b5Raw[i], 0);
    }
  }
  const O = sig(b5[0]);
  const C = sig(b5[1]);
  const E = sig(b5[2]);
  const A = sig(b5[3]);
  const N = sig(b5[4]);
  const age = cl(Math.round(safeNum(p.age, 35)), 18, 90);
  const inc = cl(safeNum(p.inc, 420), 0, 5000);
  const commH = cl(safeNum(p.commH, 0.7), 0, 6);
  const workH = cl(safeNum(p.workH, 8), 0, 24);
  const jeong = cl(safeNum(ps.jeong, 50) / 100, 0, 1);
  const nunchi = cl(safeNum(ps.nunchi, 50) / 100, 0, 1);
  const stress = Boolean(ps.stress);
  const moneyStress = Boolean(stress && ps.src === 'money');
  const lonely = Boolean(ps.lonely);
  const rawGrounding = mind?.grounding;
  const rawBp = isPlainObj(rawGrounding) ? rawGrounding.biasProfile : null;
  const gp = isPlainObj(rawBp) ? rawBp : null;
  const baseLoss = gp ? cl(safeNum(gp.lossAversion, 0.55), 0.2, 0.95) : cl(0.52 + 0.18 * (N - 0.5) + (stress ? 0.08 : 0), 0.2, 0.95);
  const baseSq = gp ? cl(safeNum(gp.statusQuoBias, 0.5), 0.15, 0.95) : cl(0.45 + 0.22 * (C - 0.5) + 0.004 * (age - 35), 0.15, 0.95);
  const baseTrust = gp ? cl(safeNum(gp.trustPrior, 0.5), 0.1, 0.95) : cl(0.5 + 0.25 * (A - 0.5) - 0.15 * (N - 0.5), 0.1, 0.95);
  return { id, age, inc, commH, workH, O, C, E, A, N, jeong, nunchi, stress, moneyStress, lonely, baseLoss, baseSq, baseTrust };
}

function normalizeEventsSnapshot(rawEventsInput) {
  const rawEvents = Array.isArray(rawEventsInput) ? rawEventsInput : [];
  const validEvents = [];
  const scanLimit = Math.min(rawEvents.length, MAX_SCAN_EVENTS);
  const start = Math.max(0, rawEvents.length - scanLimit);
  for (let i = start; i < rawEvents.length; i++) {
    if (!Object.hasOwn(rawEvents, i)) continue;
    const ev = normalizeEventRecord(rawEvents[i], i);
    if (ev) validEvents.push(ev);
  }
  return validEvents;
}

function extractFeaturesFromNormalizedEvents(validEvents) {
  const len = validEvents.length;

  const domainCounts = Object.create(null);
  const domainWeightedSum = Object.create(null);
  const domainWeightTot = Object.create(null);
  const domainActionWeights = Object.create(null);
  for (let i = 0; i < BEHAVIORAL_DOMAINS.length; i++) {
    const d = BEHAVIORAL_DOMAINS[i];
    domainCounts[d] = 0;
    domainWeightedSum[d] = 0;
    domainWeightTot[d] = 0;
    domainActionWeights[d] = Object.create(null);
  }

  let austerityNum = 0;
  let austerityDen = 0;
  let remoteNum = 0;
  let remoteDen = 0;
  let civicNum = 0;
  let civicDen = 0;
  let mediaNum = 0;
  let mediaDen = 0;
  let housingMobNum = 0;
  let housingMobDen = 0;
  let microCoopNum = 0;
  let microCoopDen = 0;
  let switchEvents = 0;
  let switchDen = 0;

  let repeatHits = 0;
  let repeatPairs = 0;
  const lastActionByDomain = Object.create(null);

  for (let i = 0; i < len; i++) {
    const ev = validEvents[i];
    const w = Math.pow(0.88, len - 1 - i);
    const d = ev.domain;
    domainCounts[d] += 1;
    domainWeightedSum[d] += w * ev.outcome;
    domainWeightTot[d] += w;
    domainActionWeights[d][ev.action] = (domainActionWeights[d][ev.action] || 0) + w;

    if (lastActionByDomain[d] !== undefined) {
      repeatPairs += 1;
      if (lastActionByDomain[d] === ev.action) repeatHits += 1;
    }
    lastActionByDomain[d] = ev.action;

    if (d === 'spending') {
      austerityDen += w;
      if (ev.action === 'cut_discretionary') austerityNum += w * 1.0;
      else if (ev.action === 'precautionary_save') austerityNum += w * 0.75;
      else if (ev.action === 'maintain_budget') austerityNum += w * 0.1;
      else if (ev.action === 'maintain_spending') austerityNum += w * -0.45;
      else if (ev.action === 'impulse_spend') austerityNum += w * -1.0;
    } else if (d === 'commute') {
      remoteDen += w;
      switchDen += w;
      if (ev.action === 'remote_wfh') {
        remoteNum += w * 1.0;
        switchEvents += w * 0.6;
      } else if (ev.action === 'staggered_transit') {
        remoteNum += w * 0.55;
        switchEvents += w * 0.4;
      } else if (ev.action === 'walk_bike') {
        remoteNum += w * 0.35;
      } else if (ev.action === 'subway_bus') {
        remoteNum += w * 0.15;
      } else if (ev.action === 'car_taxi') {
        remoteNum += w * 0.0;
      }
    } else if (d === 'civic') {
      civicDen += w;
      if (ev.action === 'help_neighbor') civicNum += w * 1.0;
      else if (ev.action === 'join_local_care') civicNum += w * 0.9;
      else if (ev.action === 'follow_advisory') civicNum += w * 0.4;
      else if (ev.action === 'observe_quietly') civicNum += w * -0.15;
      else if (ev.action === 'voice_complaint') civicNum += w * -0.6;
    } else if (d === 'media') {
      mediaDen += w;
      if (ev.action === 'verify_news') mediaNum += w * 0.85;
      else if (ev.action === 'follow_economic_brief') mediaNum += w * 0.6;
      else if (ev.action === 'share_local_news') mediaNum += w * 0.5;
      else if (ev.action === 'discuss_online') mediaNum += w * 0.3;
      else if (ev.action === 'tune_out') mediaNum += w * -0.9;
    } else if (d === 'housing') {
      housingMobDen += w;
      switchDen += w;
      if (ev.action === 'downsize_move') {
        housingMobNum += w * 0.9;
        switchEvents += w * 1.0;
      } else if (ev.action === 'shift_to_wolse') {
        housingMobNum += w * 0.65;
        switchEvents += w * 0.7;
      } else if (ev.action === 'seek_jeonse') {
        housingMobNum += w * 0.3;
        switchEvents += w * 0.4;
      } else if (ev.action === 'renew_current') {
        housingMobNum += w * -0.7;
      } else if (ev.action === 'stay_owner_wait') {
        housingMobNum += w * -0.85;
      }
    } else if (d === 'micro_econ') {
      microCoopDen += w;
      switchDen += w;
      if (ev.action === 'cooperate_local') microCoopNum += w * 1.0;
      else if (ev.action === 'accept_fair_offer') microCoopNum += w * 0.65;
      else if (ev.action === 'cautious_hold') microCoopNum += w * 0.1;
      else if (ev.action === 'stick_default') microCoopNum += w * 0.0;
      else if (ev.action === 'switch_provider') {
        microCoopNum += w * -0.25;
        switchEvents += w * 1.0;
      } else if (ev.action === 'reject_unfair_offer') {
        microCoopNum += w * -0.7;
      }
    }
  }

  const domains = {};
  for (let i = 0; i < BEHAVIORAL_DOMAINS.length; i++) {
    const d = BEHAVIORAL_DOMAINS[i];
    const c = domainCounts[d];
    let domAction = null;
    let bestW = -1;
    const actMap = domainActionWeights[d];
    for (const act of Object.keys(actMap)) {
      if (actMap[act] > bestW) {
        bestW = actMap[act];
        domAction = act;
      }
    }
    domains[d] = {
      count: c,
      share: len > 0 ? round4(c / len) : 0,
      recencyWeightedOutcome: domainWeightTot[d] > 0 ? round4(cl(domainWeightedSum[d] / domainWeightTot[d], -1, 1)) : 0,
      dominantAction: domAction,
    };
  }

  const repeatInertia = repeatPairs > 0 ? round4(cl(repeatHits / repeatPairs, 0, 1)) : 0;
  const switchPropensity = switchDen > 0 ? round4(cl(switchEvents / switchDen, 0, 1)) : 0;
  const historyMaturity = round4(cl(len / 8, 0, 1));

  return {
    totalEvents: len,
    historyMaturity,
    repeatInertia,
    switchPropensity,
    austerityIndex: austerityDen > 0 ? round4(cl(austerityNum / austerityDen, -1, 1)) : 0,
    remoteCommutePropensity: remoteDen > 0 ? round4(cl(remoteNum / remoteDen, 0, 1)) : 0,
    civicProsocialIndex: civicDen > 0 ? round4(cl(civicNum / civicDen, -1, 1)) : 0,
    mediaEngagementIndex: mediaDen > 0 ? round4(cl(mediaNum / mediaDen, -1, 1)) : 0,
    housingMobilityIndex: housingMobDen > 0 ? round4(cl(housingMobNum / housingMobDen, -1, 1)) : 0,
    microCoopIndex: microCoopDen > 0 ? round4(cl(microCoopNum / microCoopDen, -1, 1)) : 0,
    domains,
  };
}

export function extractBehavioralHistoryFeatures(mind) {
  const rawBh = mind?.behavioralHistory;
  const bh = isPlainObj(rawBh) ? rawBh : null;
  const rawEventsVal = bh ? bh.events : null;
  return extractFeaturesFromRawEvents(Array.isArray(rawEventsVal) ? rawEventsVal : []);
}

function computeBoundedRationalityProfileFromFeatures(tr, bhFeat) {
  // Individual deterministic heterogeneity jitter so lambda_i has genuine between-person spread (SD > 0.25).
  const jLambda = (u01(tr.id + ':br:lambda') - 0.5) * 0.72;
  const jAlpha = (u01(tr.id + ':br:alpha') - 0.5) * 0.16;
  const jBetaVal = (u01(tr.id + ':br:betaval') - 0.5) * 0.14;
  const jSq = (u01(tr.id + ':br:sq') - 0.5) * 0.18;
  const jDecoy = (u01(tr.id + ':br:decoy') - 0.5) * 0.30;
  const jPresent = (u01(tr.id + ':br:pbeta') - 0.5) * 0.16;
  const jDelta = (u01(tr.id + ':br:delta') - 0.5) * 0.04;

  // Map normalized grounding lossAversion [0.2, 0.95] onto Kahneman-Tversky empirical range [1.55, 2.95].
  const baseLambda = 1.55 + ((tr.baseLoss - 0.2) / 0.75) * 1.40;
  const incAdj = tr.inc > 0 && tr.inc < 300 ? 0.16 : tr.inc > 700 ? -0.14 : 0;
  const stressAdj = tr.moneyStress ? 0.14 : tr.stress ? 0.07 : 0;

  // History conditioning: negative economic outcomes heighten loss sensitivity; savings/austerity reflects caution.
  const spendOut = bhFeat.domains.spending?.recencyWeightedOutcome || 0;
  const houseOut = bhFeat.domains.housing?.recencyWeightedOutcome || 0;
  const microOut = bhFeat.domains.micro_econ?.recencyWeightedOutcome || 0;
  const econOut = (spendOut + houseOut + microOut) / 3;
  const histLambdaShift = bhFeat.totalEvents > 0
    ? cl(-0.32 * econOut + 0.14 * bhFeat.austerityIndex, -0.25, 0.40)
    : 0;

  const lossAversionLambda = round4(cl(baseLambda + jLambda + incAdj + stressAdj + histLambdaShift, 1.4, 3.2));
  const valueCurvatureGain = round4(cl(0.86 - 0.06 * (tr.N - 0.5) + 0.05 * (tr.O - 0.5) + jAlpha, 0.65, 0.95));
  const valueCurvatureLoss = round4(cl(0.88 - 0.05 * (tr.N - 0.5) + 0.04 * (tr.C - 0.5) + jBetaVal, 0.65, 0.95));

  const histSqShift = bhFeat.totalEvents > 0
    ? cl(0.18 * bhFeat.repeatInertia - 0.12 * bhFeat.switchPropensity, -0.15, 0.20)
    : 0;
  const statusQuoBias = round4(cl(tr.baseSq + jSq + histSqShift, 0.15, 0.95));

  const cogLoad = (tr.stress ? 0.10 : 0) + cl((tr.workH - 8) * 0.025, 0, 0.10) + cl((tr.commH - 0.8) * 0.05, 0, 0.08);
  const histDecoyShift = bhFeat.totalEvents > 0
    ? cl(-0.08 * bhFeat.mediaEngagementIndex + 0.06 * Math.max(0, -bhFeat.austerityIndex), -0.10, 0.12)
    : 0;
  const decoySensitivity = round4(cl(0.42 + cogLoad - 0.14 * (tr.C - 0.5) + jDecoy + histDecoyShift, 0.10, 0.85));

  const agePatience = cl((tr.age - 30) * 0.0025, -0.05, 0.08);
  const histBetaShift = bhFeat.totalEvents > 0
    ? cl(0.08 * bhFeat.austerityIndex + 0.05 * spendOut, -0.12, 0.12)
    : 0;
  const presentBiasBeta = round4(cl(
    0.78 + 0.14 * (tr.C - 0.5) - 0.10 * (tr.N - 0.5) - (tr.moneyStress ? 0.07 : 0) + agePatience + jPresent + histBetaShift,
    0.55,
    0.98,
  ));
  const longRunDiscountDelta = round4(cl(
    0.955 + 0.03 * (tr.C - 0.5) + 0.015 * (tr.O - 0.5) + jDelta,
    0.88,
    0.995,
  ));

  const historyWeight = bhFeat.totalEvents > 0
    ? round4(cl(0.52 + 0.24 * bhFeat.historyMaturity, 0.52, 0.76))
    : 0;
  const demographicWeight = round4(cl(1 - historyWeight, 0.24, 1));

  // Normalized distance from hyper-rationality (lambda=1, alpha=1, sq=0, decoy=0, beta=1).
  const gapRaw = (
    cl((lossAversionLambda - 1) / 2.2, 0, 1) * 0.30 +
    cl(statusQuoBias / 0.95, 0, 1) * 0.22 +
    cl(decoySensitivity / 0.85, 0, 1) * 0.18 +
    cl((1 - presentBiasBeta) / 0.45, 0, 1) * 0.20 +
    cl((1 - valueCurvatureGain) / 0.35, 0, 1) * 0.10
  );
  const rationalityGap = round4(cl(gapRaw, 0, 1));

  return {
    id: tr.id,
    lossAversionLambda,
    lambda: lossAversionLambda,
    valueCurvatureGain,
    valueCurvatureLoss,
    statusQuoBias,
    decoySensitivity,
    presentBiasBeta,
    beta: presentBiasBeta,
    longRunDiscountDelta,
    delta: longRunDiscountDelta,
    historyWeight,
    demographicWeight,
    historyEventsCount: bhFeat.totalEvents,
    rationalityGap,
    estimated: true,
  };
}

export function computeBoundedRationalityProfile(mind, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const historyEnabled = o.historyEnabled !== false;
  const tr = readMindTraits(mind);
  const bhFeat = historyEnabled ? extractBehavioralHistoryFeatures(mind) : {
    totalEvents: 0,
    historyMaturity: 0,
    repeatInertia: 0,
    switchPropensity: 0,
    austerityIndex: 0,
    remoteCommutePropensity: 0,
    civicProsocialIndex: 0,
    mediaEngagementIndex: 0,
    housingMobilityIndex: 0,
    microCoopIndex: 0,
    domains: {},
  };
  return computeBoundedRationalityProfileFromFeatures(tr, bhFeat);
}

export function prospectValue(delta, profile = null, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const d = strictFiniteNum(delta);
  if (!Number.isFinite(d) || d === 0) return 0;
  const scaleRaw = strictFiniteNum(o.valueScale);
  const scale = Number.isFinite(scaleRaw) && scaleRaw > 0 ? cl(scaleRaw, 1e-6, 1e12) : 1;

  const p = isPlainObj(profile) ? profile : {};
  const lambda = cl(safeNum(p.lossAversionLambda ?? p.lambda, 2.25), 1.0, 5.0);
  const alpha = cl(safeNum(p.valueCurvatureGain, 0.88), 0.2, 1.0);
  const betaVal = cl(safeNum(p.valueCurvatureLoss, 0.88), 0.2, 1.0);

  const x = cl(d / scale, -1e9, 1e9);
  if (x >= 0) {
    return round4(scale * Math.pow(x, alpha));
  }
  return round4(-scale * lambda * Math.pow(-x, betaVal));
}

export function hyperbolicDiscountedValue(payoffs, profile = null, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const p = isPlainObj(profile) ? profile : {};
  const beta = cl(safeNum(p.presentBiasBeta ?? p.beta, 0.78), 0.2, 1.0);
  const delta = cl(safeNum(p.longRunDiscountDelta ?? p.delta, 0.96), 0.5, 1.0);
  const applyProspect = Boolean(o.applyProspect);
  const valueScale = strictFiniteNum(o.valueScale);

  const vals = [];
  if (Array.isArray(payoffs)) {
    const cap = Math.min(payoffs.length, MAX_PAYOFF_HORIZON);
    for (let i = 0; i < cap; i++) {
      if (!Object.hasOwn(payoffs, i)) continue;
      const v = strictFiniteNum(payoffs[i]);
      if (Number.isFinite(v)) vals.push(cl(v, -1e9, 1e9));
    }
  }

  let hyperbolic = 0;
  let exponential = 0;
  let undiscounted = 0;
  for (let k = 0; k < vals.length; k++) {
    const rawU = vals[k];
    const u = applyProspect ? prospectValue(rawU, p, Number.isFinite(valueScale) ? { valueScale } : {}) : rawU;
    const disc = Math.pow(delta, k);
    undiscounted += rawU;
    exponential += disc * rawU;
    hyperbolic += (k === 0 ? 1 : beta * disc) * u;
  }

  return {
    hyperbolic: round4(hyperbolic),
    exponential: round4(exponential),
    undiscounted: round4(undiscounted),
    presentBiasShift: round4(hyperbolic - exponential),
    horizon: vals.length,
    beta: round4(beta),
    delta: round4(delta),
    estimated: true,
  };
}

function extractOptionAttributes(rawOpt) {
  if (!isPlainObj(rawOpt)) return null;
  const rawAttrs = rawOpt.attrs;
  if (Array.isArray(rawAttrs) && rawAttrs.length >= 2) {
    const vec = [];
    const cap = Math.min(rawAttrs.length, MAX_ATTR_DIMS);
    for (let i = 0; i < cap; i++) {
      if (!Object.hasOwn(rawAttrs, i)) return null;
      const v = strictFiniteNum(rawAttrs[i]);
      if (!Number.isFinite(v)) return null;
      vec.push(cl(v, -1e6, 1e6));
    }
    return vec.length >= 2 ? vec : null;
  }
  const q = strictFiniteNum(rawOpt.quality);
  const c = strictFiniteNum(rawOpt.cost);
  if (Number.isFinite(q) && Number.isFinite(c)) {
    // Higher quality is better; lower cost is better (negate cost so all dims are higher-is-better).
    return [cl(q, -1e6, 1e6), cl(-c, -1e6, 1e6)];
  }
  return null;
}

function dominates(a, b) {
  if (!a || !b || a.length !== b.length) return { dom: false, margin: 0 };
  let strictlyBetter = false;
  let sumDiff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] < b[i] - 1e-9) return { dom: false, margin: 0 };
    if (a[i] > b[i] + 1e-9) strictlyBetter = true;
    sumDiff += Math.max(0, a[i] - b[i]);
  }
  return { dom: strictlyBetter, margin: strictlyBetter ? sumDiff / a.length : 0 };
}

export function detectAsymmetricDominance(options) {
  const results = [];
  if (!Array.isArray(options)) return results;
  const cap = Math.min(options.length, MAX_CHOICE_OPTIONS);
  const parsed = [];
  const usedIds = new Set();
  for (let i = 0; i < cap; i++) {
    if (!Object.hasOwn(options, i)) continue;
    const rawOpt = options[i];
    const id = allocateUniqueOptionId(isPlainObj(rawOpt) ? rawOpt.id : '', `opt_${i}`, usedIds);
    const vec = extractOptionAttributes(rawOpt);
    parsed.push({ idx: i, id, vec });
    results.push({
      id,
      attractionBonus: 0,
      compromiseBonus: 0,
      isDominated: false,
      dominatesIds: [],
    });
  }

  const m = parsed.length;
  if (m < 3) return results;

  // Compute attribute ranges for scale-invariant dominance margin normalization.
  const firstVec = parsed.find(x => x.vec)?.vec;
  if (!firstVec) return results;
  const dims = firstVec.length;
  const mins = new Array(dims).fill(Infinity);
  const maxs = new Array(dims).fill(-Infinity);
  for (let i = 0; i < m; i++) {
    const v = parsed[i].vec;
    if (!v || v.length !== dims) continue;
    for (let d = 0; d < dims; d++) {
      if (v[d] < mins[d]) mins[d] = v[d];
      if (v[d] > maxs[d]) maxs[d] = v[d];
    }
  }
  const spans = mins.map((mn, d) => Math.max(1e-6, maxs[d] - mn));
  const normVecs = parsed.map(x => {
    if (!x.vec || x.vec.length !== dims) return null;
    return x.vec.map((val, d) => (val - mins[d]) / spans[d]);
  });

  // Pairwise dominance matrix.
  const domMatrix = Array.from({ length: m }, () => new Array(m).fill(false));
  const domMargin = Array.from({ length: m }, () => new Array(m).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < m; j++) {
      if (i === j || !normVecs[i] || !normVecs[j]) continue;
      const r = dominates(normVecs[i], normVecs[j]);
      if (r.dom) {
        domMatrix[i][j] = true;
        domMargin[i][j] = r.margin;
        results[i].dominatesIds.push(parsed[j].id);
        results[j].isDominated = true;
      }
    }
  }

  // Asymmetric Dominance (Attraction Effect): T dominates D, some non-dominated competitor C does NOT dominate D,
  // and T does NOT dominate C.
  for (let t = 0; t < m; t++) {
    if (results[t].isDominated) continue;
    let bonus = 0;
    for (let d = 0; d < m; d++) {
      if (!domMatrix[t][d]) continue;
      let hasNonDominatingCompetitor = false;
      for (let c = 0; c < m; c++) {
        if (c === t || c === d || results[c].isDominated) continue;
        if (!domMatrix[c][d] && !domMatrix[t][c] && !domMatrix[c][t]) {
          hasNonDominatingCompetitor = true;
          break;
        }
      }
      if (hasNonDominatingCompetitor) {
        // Closer decoys (moderate margin) produce classic attraction boost bounded in (0.35, 1.0].
        const proximity = cl(1 - 0.5 * domMargin[t][d], 0.45, 1.0);
        bonus = Math.max(bonus, round4(cl(0.75 * proximity + 0.25, 0, 1)));
      }
    }
    results[t].attractionBonus = bonus;
  }

  // Compromise Effect: among >= 3 non-dominated options on a 2D tradeoff frontier, interior options get bonus.
  const pareto = [];
  for (let i = 0; i < m; i++) {
    if (!results[i].isDominated && normVecs[i] && normVecs[i].length >= 2) {
      pareto.push({ i, x: normVecs[i][0], y: normVecs[i][1] });
    }
  }
  if (pareto.length >= 3) {
    pareto.sort((a, b) => (a.x - b.x) || (b.y - a.y));
    let isTradeoffFrontier = true;
    for (let k = 1; k < pareto.length; k++) {
      if (pareto[k].y >= pareto[k - 1].y - 1e-6) {
        isTradeoffFrontier = false;
        break;
      }
    }
    if (isTradeoffFrontier) {
      for (let k = 1; k < pareto.length - 1; k++) {
        const distFromMid = Math.abs(k / (pareto.length - 1) - 0.5);
        const comp = round4(cl(0.65 - 0.4 * distFromMid, 0.2, 0.65));
        results[pareto[k].i].compromiseBonus = comp;
      }
    }
  }

  return results;
}

function extractFeaturesFromRawEvents(rawEventsInput) {
  return extractFeaturesFromNormalizedEvents(normalizeEventsSnapshot(rawEventsInput));
}

function computeHistoryAffinityFromNormalizedEvents(validEvents, feat, option, domain = '') {
  if (!Array.isArray(validEvents) || validEvents.length === 0 || !isPlainObj(option)) return 0;

  const optAction = typeof option.action === 'string' ? scrubText(option.action, 32).toLowerCase() : '';
  const optDomain = resolveDomain(domain || option.domain);
  const f = feat || extractFeaturesFromNormalizedEvents(validEvents);

  let actionScore = 0;
  let actionWeightSum = 0;
  let domainMatches = 0;
  const totalLen = validEvents.length;
  for (let i = 0; i < totalLen; i++) {
    const ev = validEvents[i];
    if (!ev) continue;
    if (optDomain && ev.domain !== optDomain) continue;
    domainMatches += 1;
    const w = Math.pow(0.88, totalLen - 1 - i);
    if (optAction && ev.action === optAction) {
      // Positive/neutral past outcomes reinforce repetition; very negative outcomes dampen blind inertia.
      const rein = 0.25 + 0.75 * ((ev.outcome + 1) / 2);
      actionScore += w * rein;
    } else if (optAction) {
      actionScore -= w * 0.25;
    }
    actionWeightSum += w;
  }

  let score = actionWeightSum > 0 ? (actionScore / actionWeightSum) * 0.75 : 0;

  // Domain-attitude alignment from structured longitudinal features.
  const optAusterity = strictFiniteNum(option.austerity);
  if (Number.isFinite(optAusterity) && f.domains.spending?.count > 0) {
    score += 0.55 * cl(optAusterity, -1, 1) * f.austerityIndex;
  }
  const optRemote = strictFiniteNum(option.remote);
  if (Number.isFinite(optRemote) && f.domains.commute?.count > 0) {
    score += 0.55 * cl(optRemote, -1, 1) * (f.remoteCommutePropensity * 2 - 1);
  }
  const optProsocial = strictFiniteNum(option.prosocial);
  if (Number.isFinite(optProsocial) && f.domains.civic?.count > 0) {
    score += 0.55 * cl(optProsocial, -1, 1) * f.civicProsocialIndex;
  }
  const optRisk = strictFiniteNum(option.riskLevel);
  if (Number.isFinite(optRisk) && domainMatches > 0) {
    const domOut = optDomain && f.domains[optDomain] ? f.domains[optDomain].recencyWeightedOutcome : 0;
    // Recent losses push against high-risk options; austerity also favors low-risk options.
    score += 0.35 * cl(optRisk, -1, 1) * (domOut - 0.5 * f.austerityIndex);
  }

  return round4(cl(score, -1, 1));
}

function computeHistoryAffinityFromEvents(rawEvents, feat, option, domain = '') {
  const validEvents = normalizeEventsSnapshot(rawEvents);
  return computeHistoryAffinityFromNormalizedEvents(validEvents, feat, option, domain);
}

export function computeHistoryAffinity(mind, option, domain = '') {
  if (!isPlainObj(mind) || !isPlainObj(option)) return 0;
  const rawBh = mind.behavioralHistory;
  const bh = isPlainObj(rawBh) ? rawBh : null;
  const rawEventsVal = bh ? bh.events : null;
  const rawEvents = Array.isArray(rawEventsVal) ? rawEventsVal : [];
  if (rawEvents.length === 0) return 0;
  return computeHistoryAffinityFromEvents(rawEvents, null, option, domain);
}

function computeDemographicAffinityFromTraits(tr, option) {
  let score = 0;
  const optAusterity = strictFiniteNum(option.austerity);
  if (Number.isFinite(optAusterity)) {
    const incTilt = tr.inc < 320 ? 0.35 : tr.inc > 650 ? -0.30 : 0;
    score += 0.45 * cl(optAusterity, -1, 1) * (incTilt + 0.35 * (tr.C - 0.5));
  }
  const optRemote = strictFiniteNum(option.remote);
  if (Number.isFinite(optRemote)) {
    const ageTilt = tr.age < 40 ? 0.30 : tr.age > 58 ? -0.30 : 0;
    score += 0.45 * cl(optRemote, -1, 1) * (ageTilt + 0.30 * cl((tr.commH - 0.8) / 1.5, -0.5, 0.5));
  }
  const optProsocial = strictFiniteNum(option.prosocial);
  if (Number.isFinite(optProsocial)) {
    score += 0.45 * cl(optProsocial, -1, 1) * (0.5 * (tr.A - 0.5) + 0.5 * (tr.jeong - 0.5));
  }
  const optRisk = strictFiniteNum(option.riskLevel);
  if (Number.isFinite(optRisk)) {
    score += 0.40 * cl(optRisk, -1, 1) * (0.4 * (tr.O - 0.5) - 0.4 * (tr.N - 0.5));
  }
  return round4(cl(score, -1, 1));
}

export function evaluateBoundedRationalChoice(mind, choiceSet, opts = {}) {
  const cs = isPlainObj(choiceSet) ? choiceSet : {};
  const o = isPlainObj(opts) ? opts : {};

  // Single-read capture of top-level choiceSet & opts properties.
  const historyEnabled = o.historyEnabled !== false;
  const rawDomain = cs.domain;
  const rawRefPt = cs.referencePoint;
  const rawValScale = cs.valueScale;
  const rawTemp = cs.temperature;
  const rawOptions = cs.options;
  const rawSqScale = cs.statusQuoScale;
  const rawDecoyScale = cs.decoyScale;
  const rawHistScale = cs.historyScale;
  const rawDemoScale = cs.demographicScale;

  const domain = resolveDomain(rawDomain) || 'micro_econ';
  const refPoint = safeNum(rawRefPt, 0);
  const valScaleRaw = strictFiniteNum(rawValScale);
  const valueScale = Number.isFinite(valScaleRaw) && valScaleRaw > 0 ? cl(valScaleRaw, 1e-6, 1e12) : 1;
  const temperature = cl(safeNum(rawTemp, 1.0), 0.05, 20);
  const sqScale = cl(safeNum(rawSqScale, 0.85), 0, 10) * valueScale;
  const decoyScale = cl(safeNum(rawDecoyScale, 0.90), 0, 10) * valueScale;
  const histScale = cl(safeNum(rawHistScale, 1.45), 0, 10) * valueScale;
  const demoScale = cl(safeNum(rawDemoScale, 0.65), 0, 10) * valueScale;

  // Capture mind traits and behavioralHistory snapshot once so profile and per-option affinities share one view.
  const tr = readMindTraits(mind);
  let capturedEvents = [];
  let bhFeat = {
    totalEvents: 0,
    historyMaturity: 0,
    repeatInertia: 0,
    switchPropensity: 0,
    austerityIndex: 0,
    remoteCommutePropensity: 0,
    civicProsocialIndex: 0,
    mediaEngagementIndex: 0,
    housingMobilityIndex: 0,
    microCoopIndex: 0,
    domains: {},
  };
  if (historyEnabled && isPlainObj(mind)) {
    const rawBh = mind.behavioralHistory;
    const bh = isPlainObj(rawBh) ? rawBh : null;
    const rawEventsVal = bh ? bh.events : null;
    if (Array.isArray(rawEventsVal) && rawEventsVal.length > 0) {
      capturedEvents = normalizeEventsSnapshot(rawEventsVal);
      bhFeat = extractFeaturesFromNormalizedEvents(capturedEvents);
    }
  }
  const profile = computeBoundedRationalityProfileFromFeatures(tr, bhFeat);

  // Capture options safely with sparse-array guards, single-read property access, and unique sanitized IDs.
  const cleanOpts = [];
  const usedIds = new Set();
  if (Array.isArray(rawOptions)) {
    const cap = Math.min(rawOptions.length, MAX_CHOICE_OPTIONS);
    for (let i = 0; i < cap; i++) {
      if (!Object.hasOwn(rawOptions, i)) continue;
      const ro = rawOptions[i];
      if (!isPlainObj(ro)) continue;
      const optIdRaw = ro.id;
      const optLabel = ro.label;
      const optAction = ro.action;
      const optDomain = ro.domain;
      const optGain = ro.gain;
      const optLoss = ro.loss;
      const optNet = ro.netValue;
      const optProb = ro.riskProb;
      const optPayoffs = ro.payoffs;
      const optQuality = ro.quality;
      const optCost = ro.cost;
      const optAttrs = ro.attrs;
      const optIsDefault = ro.isDefault;
      const optAusterity = ro.austerity;
      const optRemote = ro.remote;
      const optProsocial = ro.prosocial;
      const optRiskLevel = ro.riskLevel;

      const id = allocateUniqueOptionId(optIdRaw, `opt_${i}`, usedIds);

      let payoffsClean = null;
      if (Array.isArray(optPayoffs)) {
        payoffsClean = [];
        const pCap = Math.min(optPayoffs.length, MAX_PAYOFF_HORIZON);
        for (let k = 0; k < pCap; k++) {
          if (!Object.hasOwn(optPayoffs, k)) continue;
          const pv = strictFiniteNum(optPayoffs[k]);
          if (Number.isFinite(pv)) payoffsClean.push(cl(pv, -1e9, 1e9));
        }
        if (payoffsClean.length === 0) payoffsClean = null;
      }

      let attrsClean = null;
      if (Array.isArray(optAttrs) && optAttrs.length >= 2) {
        attrsClean = [];
        const aCap = Math.min(optAttrs.length, MAX_ATTR_DIMS);
        let okAttrs = true;
        for (let k = 0; k < aCap; k++) {
          if (!Object.hasOwn(optAttrs, k)) { okAttrs = false; break; }
          const av = strictFiniteNum(optAttrs[k]);
          if (!Number.isFinite(av)) { okAttrs = false; break; }
          attrsClean.push(cl(av, -1e6, 1e6));
        }
        if (!okAttrs || attrsClean.length < 2) attrsClean = null;
      }

      cleanOpts.push({
        id,
        label: scrubText(optLabel, 64) || id,
        action: typeof optAction === 'string' ? scrubText(optAction, 32).toLowerCase() : '',
        domain: resolveDomain(optDomain) || domain,
        gain: strictFiniteNum(optGain),
        loss: strictFiniteNum(optLoss),
        netValue: strictFiniteNum(optNet),
        riskProb: strictFiniteNum(optProb),
        payoffs: payoffsClean,
        quality: strictFiniteNum(optQuality),
        cost: strictFiniteNum(optCost),
        attrs: attrsClean,
        isDefault: Boolean(optIsDefault),
        austerity: strictFiniteNum(optAusterity),
        remote: strictFiniteNum(optRemote),
        prosocial: strictFiniteNum(optProsocial),
        riskLevel: strictFiniteNum(optRiskLevel),
      });
    }
  }

  if (cleanOpts.length === 0) {
    return {
      ok: false,
      error: 'no_valid_options',
      id: profile.id,
      domain,
      chosenOptionId: null,
      hyperRationalOptionId: null,
      divergedFromHyperRational: false,
      probabilities: {},
      utilities: {},
      hyperRationalUtilities: {},
      decomposition: [],
      profile,
      historyUsed: profile.historyWeight > 0,
      estimated: true,
    };
  }

  const domInfo = detectAsymmetricDominance(cleanOpts);

  const brUtils = [];
  const ratUtils = [];
  const decomposition = [];

  for (let i = 0; i < cleanOpts.length; i++) {
    const opt = cleanOpts[i];
    const dInfo = domInfo[i] || { attractionBonus: 0, compromiseBonus: 0, isDominated: false, dominatesIds: [] };

    let ratBase = 0;
    let prospectComp = 0;
    let hyperbolicComp = 0;

    if (opt.payoffs && opt.payoffs.length > 0) {
      const hRes = hyperbolicDiscountedValue(opt.payoffs, profile, { applyProspect: false, valueScale });
      ratBase = hRes.exponential;
      prospectComp = hRes.exponential;
      hyperbolicComp = hRes.presentBiasShift;
    } else if (Number.isFinite(opt.riskProb) && (Number.isFinite(opt.gain) || Number.isFinite(opt.loss))) {
      const prob = cl(opt.riskProb, 0, 1);
      const g = Number.isFinite(opt.gain) ? cl(opt.gain, -1e9, 1e9) : 0;
      const l = Number.isFinite(opt.loss) ? Math.abs(cl(opt.loss, -1e9, 1e9)) : 0;
      ratBase = prob * g - (1 - prob) * l;
      prospectComp = prob * prospectValue(g - refPoint, profile, { valueScale }) +
        (1 - prob) * prospectValue(-l - refPoint, profile, { valueScale });
    } else if (Number.isFinite(opt.gain) || Number.isFinite(opt.loss)) {
      const g = Number.isFinite(opt.gain) ? cl(opt.gain, -1e9, 1e9) : 0;
      const l = Number.isFinite(opt.loss) ? Math.abs(cl(opt.loss, -1e9, 1e9)) : 0;
      ratBase = g - l;
      prospectComp = prospectValue(g - refPoint, profile, { valueScale }) +
        (l > 0 ? prospectValue(-l, profile, { valueScale }) : 0);
    } else if (Number.isFinite(opt.netValue)) {
      const net = cl(opt.netValue, -1e9, 1e9);
      ratBase = net;
      prospectComp = prospectValue(net - refPoint, profile, { valueScale });
    } else if (Number.isFinite(opt.quality) && Number.isFinite(opt.cost)) {
      const net = cl(opt.quality - opt.cost, -1e9, 1e9);
      ratBase = net;
      prospectComp = prospectValue(net - refPoint, profile, { valueScale });
    } else if (opt.attrs && opt.attrs.length >= 2) {
      let sum = 0;
      for (let k = 0; k < opt.attrs.length; k++) sum += opt.attrs[k];
      const net = cl(sum / opt.attrs.length, -1e9, 1e9);
      ratBase = net;
      prospectComp = prospectValue(net - refPoint, profile, { valueScale });
    }

    const statusQuoComp = opt.isDefault ? round4(profile.statusQuoBias * sqScale) : 0;
    const decoyComp = round4(profile.decoySensitivity * (dInfo.attractionBonus + 0.65 * dInfo.compromiseBonus) * decoyScale);
    const histAff = !historyEnabled ? 0 : computeHistoryAffinityFromNormalizedEvents(capturedEvents, bhFeat, opt, opt.domain);
    const demoAff = computeDemographicAffinityFromTraits(tr, opt);
    const historyComp = round4(profile.historyWeight * histAff * histScale);
    const demographicComp = round4(profile.demographicWeight * demoAff * demoScale);

    const brTotal = round4(prospectComp + hyperbolicComp + statusQuoComp + decoyComp + historyComp + demographicComp);
    const ratTotal = round4(ratBase);
    brUtils.push(brTotal);
    ratUtils.push(ratTotal);

    decomposition.push({
      id: opt.id,
      hyperRationalUtility: ratTotal,
      boundedRationalUtility: brTotal,
      prospectComponent: round4(prospectComp),
      hyperbolicComponent: round4(hyperbolicComp),
      statusQuoComponent: statusQuoComp,
      decoyComponent: decoyComp,
      historyComponent: historyComp,
      demographicComponent: demographicComp,
      attractionBonus: dInfo.attractionBonus,
      compromiseBonus: dInfo.compromiseBonus,
      isDominated: dInfo.isDominated,
    });
  }

  // Numerically stable softmax probabilities over bounded-rational utilities.
  let maxU = -Infinity;
  for (let i = 0; i < brUtils.length; i++) {
    if (brUtils[i] > maxU) maxU = brUtils[i];
  }
  const exps = [];
  let sumExp = 0;
  for (let i = 0; i < brUtils.length; i++) {
    const e = safeExp((brUtils[i] - maxU) / (temperature * valueScale));
    exps.push(e);
    sumExp += e;
  }
  const probsArr = exps.map(e => (sumExp > 0 ? round4(e / sumExp) : round4(1 / exps.length)));

  const probabilities = {};
  const utilities = {};
  const hyperRationalUtilities = {};
  let bestBrIdx = 0;
  let bestRatIdx = 0;
  for (let i = 0; i < cleanOpts.length; i++) {
    const id = cleanOpts[i].id;
    probabilities[id] = probsArr[i];
    utilities[id] = brUtils[i];
    hyperRationalUtilities[id] = ratUtils[i];
    if (brUtils[i] > brUtils[bestBrIdx]) bestBrIdx = i;
    if (ratUtils[i] > ratUtils[bestRatIdx]) bestRatIdx = i;
  }

  let chosenIdx = bestBrIdx;
  if (o.stochastic === true) {
    const draw = u01(`${safeStr(o.seed, '1')}:choice:${profile.id}:${domain}`);
    let acc = 0;
    for (let i = 0; i < probsArr.length; i++) {
      acc += probsArr[i];
      if (draw <= acc || i === probsArr.length - 1) {
        chosenIdx = i;
        break;
      }
    }
  }

  const chosenOptionId = cleanOpts[chosenIdx].id;
  const hyperRationalOptionId = cleanOpts[bestRatIdx].id;

  return {
    ok: true,
    id: profile.id,
    domain,
    chosenOptionId,
    hyperRationalOptionId,
    divergedFromHyperRational: chosenOptionId !== hyperRationalOptionId,
    probabilities,
    utilities,
    hyperRationalUtilities,
    decomposition,
    profile,
    historyUsed: profile.historyWeight > 0,
    estimated: true,
  };
}

function toMindArraySafe(mindsMap) {
  const out = [];
  if (!mindsMap) return out;
  if (mindsMap instanceof Map) {
    for (const v of mindsMap.values()) {
      if (isPlainObj(v)) out.push(v);
      if (out.length >= MAX_ALLOC_MINDS) break;
    }
    return out;
  }
  if (Array.isArray(mindsMap)) {
    const cap = Math.min(mindsMap.length, MAX_ALLOC_MINDS);
    for (let i = 0; i < cap; i++) {
      if (!Object.hasOwn(mindsMap, i)) continue;
      const item = mindsMap[i];
      if (isPlainObj(item)) out.push(item);
    }
    return out;
  }
  if (typeof mindsMap === 'object') {
    const keys = Object.keys(mindsMap);
    const cap = Math.min(keys.length, MAX_ALLOC_MINDS);
    for (let i = 0; i < cap; i++) {
      const k = keys[i];
      if (isForbiddenKey(k)) continue;
      const v = mindsMap[k];
      if (isPlainObj(v)) out.push(v);
    }
  }
  return out;
}

function distMeanSd(probs, vals) {
  let mean = 0;
  for (let i = 0; i < probs.length; i++) mean += probs[i] * vals[i];
  let v = 0;
  for (let i = 0; i < probs.length; i++) {
    const d = vals[i] - mean;
    v += probs[i] * d * d;
  }
  return { mean: cleanZero(mean), sd: cleanZero(Math.sqrt(Math.max(0, v))) };
}

function normalizeProbVector(arr, kLen) {
  const out = new Array(kLen).fill(0);
  let sum = 0;
  for (let i = 0; i < kLen; i++) {
    const v = Math.max(0, safeNum(arr[i], 0));
    out[i] = v;
    sum += v;
  }
  if (sum <= 0) {
    const u = 1 / kLen;
    return out.map(() => u);
  }
  return out.map(v => v / sum);
}

function computeTvd(p, q) {
  let s = 0;
  const n = Math.min(p.length, q.length);
  for (let i = 0; i < n; i++) s += Math.abs(p[i] - q[i]);
  return round4(0.5 * s);
}

function gaussianKernel(vals, center, sigma) {
  const s = Math.max(1e-9, sigma);
  const raw = vals.map(v => {
    const z = (v - center) / s;
    return safeExp(-0.5 * z * z);
  });
  return normalizeProbVector(raw, vals.length);
}

function largestRemainderQuotas(probs, n) {
  const k = probs.length;
  if (k <= 0) return [];
  const targetN = Math.max(0, Math.floor(safeNum(n, 0)));
  if (targetN === 0) return new Array(k).fill(0);
  let sum = 0;
  for (let i = 0; i < k; i++) {
    const p = safeNum(probs[i], 0);
    if (p > 0) sum += p;
  }
  const normProbs = Math.abs(sum - 1) > 1e-9 ? normalizeProbVector(probs, k) : probs;
  const exact = normProbs.map(p => Math.max(0, safeNum(p, 0)) * targetN);
  const quotas = exact.map(x => Math.floor(x));
  let assigned = quotas.reduce((a, b) => a + b, 0);
  const remainders = exact.map((x, idx) => ({ idx, rem: x - quotas[idx] }));
  remainders.sort((a, b) => (b.rem - a.rem) || (a.idx - b.idx));
  let cursor = 0;
  while (assigned < targetN) {
    quotas[remainders[cursor % k].idx] += 1;
    assigned += 1;
    cursor += 1;
  }
  while (assigned > targetN) {
    let bestIdx = -1;
    for (let i = k - 1; i >= 0; i--) {
      const idx = remainders[i].idx;
      if (quotas[idx] > 0) {
        bestIdx = idx;
        break;
      }
    }
    if (bestIdx < 0) break;
    quotas[bestIdx] -= 1;
    assigned -= 1;
  }
  return quotas;
}

function defaultO1Prior(vals, briefInfo, domain) {
  // O(1) macro-grounded prior combining KOSIS adult age strata tendencies with worldBrief stress shifts.
  const k = vals.length;
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const midV = 0.5 * (minV + maxV);
  const rawSpan = maxV - minV;
  const span = rawSpan > 1e-9 ? rawSpan : 1e-4;

  const ageTilt = { '18-29': -0.10, '30-39': -0.04, '40-49': 0.02, '50-59': 0.06, '60+': 0.12 };
  let macroShift = 0;
  if (briefInfo.cpiYoY !== null && briefInfo.cpiYoY > 2.5) macroShift -= cl((briefInfo.cpiYoY - 2.5) * 0.06, 0, 0.25);
  if (briefInfo.transitStrike && domain === 'commute') macroShift += 0.18;
  if (briefInfo.heatwave || briefInfo.fineDust) macroShift -= 0.08;

  const accum = new Array(k).fill(0);
  const sigma = 0.27 * span;
  for (const [band, w] of Object.entries(KOSIS_AGE_PRIOR)) {
    const center = cl(midV + (ageTilt[band] + macroShift) * span, minV, maxV);
    const gk = gaussianKernel(vals, center, sigma);
    for (let i = 0; i < k; i++) accum[i] += w * gk[i];
  }
  return normalizeProbVector(accum, k);
}

function defaultCitizenScore(mind, domain, seed) {
  const tr = readMindTraits(mind);
  const feat = extractBehavioralHistoryFeatures(mind);
  const br = computeBoundedRationalityProfileFromFeatures(tr, feat);
  let latent = 0;
  if (domain === 'spending') {
    latent = -0.55 * feat.austerityIndex - 0.25 * ((br.lossAversionLambda - 2.2) / 1.0) + 0.18 * (tr.inc / 500 - 0.8);
  } else if (domain === 'commute') {
    latent = 0.65 * (feat.remoteCommutePropensity * 2 - 1) + 0.20 * ((tr.commH - 0.7) / 1.2) - 0.15 * (br.statusQuoBias - 0.5);
  } else if (domain === 'civic') {
    latent = 0.60 * feat.civicProsocialIndex + 0.25 * (tr.baseTrust - 0.5) + 0.15 * (tr.jeong - 0.5);
  } else if (domain === 'housing') {
    latent = 0.60 * feat.housingMobilityIndex - 0.25 * (br.statusQuoBias - 0.5) - 0.15 * ((tr.age - 40) / 30);
  } else if (domain === 'media') {
    latent = 0.60 * feat.mediaEngagementIndex + 0.20 * (tr.O - 0.5) + 0.20 * (tr.C - 0.5);
  } else {
    const rawOps = mind?.opinions;
    const ops = isPlainObj(rawOps) ? rawOps : null;
    const opTax = ops ? safeNum(ops.tax, 0) : 0;
    const opLocal = ops ? safeNum(ops.local, 0) : 0;
    latent = 0.40 * feat.microCoopIndex + 0.25 * feat.civicProsocialIndex + 0.20 * (opTax + opLocal) * 0.5 + 0.15 * (tr.baseTrust - 0.5);
  }
  // Tiny deterministic tie-breaker.
  const jitter = (u01(`${seed}:alloc:${tr.id}:${domain}`) - 0.5) * 1e-3;
  return cleanZero(latent + jitter);
}

// Calibrated Distribution-First Allocation (Ozkan 2026, arXiv:2607.18310).
export function allocateDistributionFirst(mindsMap, spec = {}, opts = {}) {
  const sp = isPlainObj(spec) ? spec : {};
  const o = isPlainObj(opts) ? opts : {};

  // Single-read capture of all spec and opts fields.
  const rawOptions = sp.options;
  const rawTarget = sp.targetDistribution ?? sp.optionShares;
  const rawRefDist = sp.referenceDistribution;
  const rawRefSd = sp.refSd;
  const rawDomain = sp.domain;
  const rawMode = sp.mode;
  const rawBrief = sp.worldBrief ?? o.worldBrief;
  const rawBounds = o.sdRatioBounds ?? sp.sdRatioBounds;
  const rawSeed = o.seed ?? sp.seed;
  const oScoreFn = o.scoreFn;
  const spScoreFn = sp.scoreFn;
  const rawScoreFn = typeof oScoreFn === 'function' ? oScoreFn : (typeof spScoreFn === 'function' ? spScoreFn : null);
  const historyEnabled = o.historyEnabled !== false;

  const domain = resolveDomain(rawDomain) || 'micro_econ';
  const seed = scrubText(rawSeed, 64) || '1';
  const briefInfo = captureBriefForBehavior(rawBrief);

  // Parse options (default: 5-point Likert [1..5]) using single-read property capture and unique sanitized IDs.
  const options = [];
  const usedIds = new Set();
  let hasChoiceAttributes = false;
  if (Array.isArray(rawOptions) && rawOptions.length >= 2) {
    const cap = Math.min(rawOptions.length, MAX_CHOICE_OPTIONS);
    for (let i = 0; i < cap; i++) {
      if (!Object.hasOwn(rawOptions, i)) continue;
      const ro = rawOptions[i];
      if (isPlainObj(ro)) {
        const roId = ro.id;
        const roValue = ro.value;
        const roLabel = ro.label;
        const roAction = ro.action;
        const roGain = ro.gain;
        const roLoss = ro.loss;
        const roNetValue = ro.netValue;
        const roRiskProb = ro.riskProb;
        const roPayoffs = ro.payoffs;
        const roQuality = ro.quality;
        const roCost = ro.cost;
        const roAttrs = ro.attrs;
        const roIsDefault = ro.isDefault;
        const roAusterity = ro.austerity;
        const roRemote = ro.remote;
        const roProsocial = ro.prosocial;
        const roRiskLevel = ro.riskLevel;

        const id = allocateUniqueOptionId(roId, `opt_${i + 1}`, usedIds);
        const vRaw = strictFiniteNum(roValue);
        const value = Number.isFinite(vRaw) ? cl(vRaw, -1e6, 1e6) : (i + 1);
        const label = scrubText(roLabel, 64) || id;

        let payoffsClean = null;
        if (Array.isArray(roPayoffs)) {
          payoffsClean = [];
          const pCap = Math.min(roPayoffs.length, MAX_PAYOFF_HORIZON);
          for (let k = 0; k < pCap; k++) {
            if (!Object.hasOwn(roPayoffs, k)) continue;
            const pv = strictFiniteNum(roPayoffs[k]);
            if (Number.isFinite(pv)) payoffsClean.push(cl(pv, -1e9, 1e9));
          }
          if (payoffsClean.length === 0) payoffsClean = null;
        }

        let attrsClean = null;
        if (Array.isArray(roAttrs) && roAttrs.length >= 2) {
          attrsClean = [];
          const aCap = Math.min(roAttrs.length, MAX_ATTR_DIMS);
          let okAttrs = true;
          for (let k = 0; k < aCap; k++) {
            if (!Object.hasOwn(roAttrs, k)) { okAttrs = false; break; }
            const av = strictFiniteNum(roAttrs[k]);
            if (!Number.isFinite(av)) { okAttrs = false; break; }
            attrsClean.push(cl(av, -1e6, 1e6));
          }
          if (!okAttrs || attrsClean.length < 2) attrsClean = null;
        }

        const optCopy = {
          id,
          value,
          label,
          ...(typeof roAction === 'string' ? { action: scrubText(roAction, 32).toLowerCase() } : {}),
          ...(roGain !== undefined ? { gain: roGain } : {}),
          ...(roLoss !== undefined ? { loss: roLoss } : {}),
          ...(roNetValue !== undefined ? { netValue: roNetValue } : {}),
          ...(roRiskProb !== undefined ? { riskProb: roRiskProb } : {}),
          ...(payoffsClean !== null ? { payoffs: payoffsClean } : {}),
          ...(roQuality !== undefined ? { quality: roQuality } : {}),
          ...(roCost !== undefined ? { cost: roCost } : {}),
          ...(attrsClean !== null ? { attrs: attrsClean } : {}),
          ...(roIsDefault !== undefined ? { isDefault: Boolean(roIsDefault) } : {}),
          ...(roAusterity !== undefined ? { austerity: roAusterity } : {}),
          ...(roRemote !== undefined ? { remote: roRemote } : {}),
          ...(roProsocial !== undefined ? { prosocial: roProsocial } : {}),
          ...(roRiskLevel !== undefined ? { riskLevel: roRiskLevel } : {}),
        };
        if (
          roGain !== undefined ||
          roLoss !== undefined ||
          roRiskProb !== undefined ||
          payoffsClean !== null ||
          roQuality !== undefined ||
          roCost !== undefined ||
          attrsClean !== null ||
          roIsDefault !== undefined
        ) {
          hasChoiceAttributes = true;
        }
        options.push(optCopy);
      } else if (typeof ro === 'string' || (typeof ro === 'number' && Number.isFinite(ro))) {
        const rawLabel = scrubText(ro, 48) || `opt_${i + 1}`;
        const id = allocateUniqueOptionId(ro, `opt_${i + 1}`, usedIds);
        const numVal = typeof ro === 'number' ? cl(ro, -1e6, 1e6) : (i + 1);
        options.push({ id, value: numVal, label: rawLabel });
      }
    }
  }
  if (options.length < 2) {
    options.length = 0;
    for (let k = 1; k <= 5; k++) {
      options.push({ id: String(k), value: k, label: String(k) });
    }
  }
  const K = options.length;
  const vals = options.map(x => x.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const rawSpan = maxVal - minVal;
  const valSpan = rawSpan > 1e-9 ? rawSpan : 1e-4;

  // Determine K-aware reference SD (matches simile-grounding REF_LIKERT_SD = 1.05 on 5-point 1..5 Likert).
  let refSd = strictFiniteNum(rawRefSd);
  if (!Number.isFinite(refSd) || refSd <= 0) {
    if (Array.isArray(rawRefDist) && rawRefDist.length === K) {
      const refClean = [];
      let refOk = true;
      for (let i = 0; i < K; i++) {
        if (!Object.hasOwn(rawRefDist, i)) { refOk = false; break; }
        const v = strictFiniteNum(rawRefDist[i]);
        if (!Number.isFinite(v) || v < 0) { refOk = false; break; }
        refClean.push(v);
      }
      if (refOk) {
        const refNorm = normalizeProbVector(refClean, K);
        refSd = distMeanSd(refNorm, vals).sd;
      }
    }
  }
  if (!Number.isFinite(refSd) || refSd <= 0) {
    if (K === 2) {
      refSd = 0.48 * valSpan;
    } else if (K === 3) {
      refSd = 0.38 * valSpan;
    } else {
      const sortedVals = vals.slice().sort((a, b) => a - b);
      const isStandardLikert =
        K === 5 &&
        sortedVals[0] === 1 &&
        sortedVals[1] === 2 &&
        sortedVals[2] === 3 &&
        sortedVals[3] === 4 &&
        sortedVals[4] === 5;
      refSd = isStandardLikert ? 1.05 : 0.28 * valSpan;
    }
  }
  refSd = cl(refSd, Math.max(1e-9, 0.05 * Math.min(1, valSpan)), 1e6);

  // Parse sdRatio bounds (default [0.85, 1.10] per Ozkan 2026 calibration window).
  let sdRatioLo = 0.85;
  let sdRatioHi = 1.10;
  if (Array.isArray(rawBounds) && rawBounds.length >= 2 && Object.hasOwn(rawBounds, 0) && Object.hasOwn(rawBounds, 1)) {
    const lo = strictFiniteNum(rawBounds[0]);
    const hi = strictFiniteNum(rawBounds[1]);
    if (Number.isFinite(lo) && Number.isFinite(hi) && lo > 0 && hi > lo) {
      sdRatioLo = cl(lo, 0.5, 1.4);
      sdRatioHi = cl(hi, sdRatioLo + 0.05, 1.5);
    }
  }
  const sdRatioMid = 0.5 * (sdRatioLo + sdRatioHi);

  // Extract raw target probability distribution in O(K) = O(1).
  let rawTargetShares = null;
  if (Array.isArray(rawTarget) && rawTarget.length === K) {
    const captured = [];
    let okArr = true;
    let sumPos = 0;
    for (let i = 0; i < K; i++) {
      if (!Object.hasOwn(rawTarget, i)) { okArr = false; break; }
      const v = strictFiniteNum(rawTarget[i]);
      if (!Number.isFinite(v) || v < 0) { okArr = false; break; }
      captured.push(v);
      sumPos += v;
    }
    if (okArr && sumPos > 0) {
      rawTargetShares = captured.map(v => v / sumPos);
    }
  } else if (isPlainObj(rawTarget)) {
    const captured = [];
    let sumPos = 0;
    for (let i = 0; i < K; i++) {
      const id = options[i].id;
      const v = Object.hasOwn(rawTarget, id) ? strictFiniteNum(rawTarget[id]) : 0;
      const safeV = Number.isFinite(v) && v > 0 ? v : 0;
      captured.push(safeV);
      sumPos += safeV;
    }
    if (sumPos > 0) {
      rawTargetShares = captured.map(v => v / sumPos);
    }
  }
  if (!rawTargetShares) {
    rawTargetShares = defaultO1Prior(vals, briefInfo, domain);
  }

  // O(1) variance calibration: over-dispersion damping (VS overshoot) & mode-collapse expansion.
  const rawStats = distMeanSd(rawTargetShares, vals);
  const rawSdRatio = refSd > 0 ? rawStats.sd / refSd : 1;
  let calibratedShares = rawTargetShares.slice();
  let dampingApplied = 'none';

  const blend = (p, q, g) => p.map((v, i) => (1 - g) * v + g * q[i]);

  if (maxVal - minVal <= 1e-9) {
    // Degenerate equal-value options carry no ordinal variance; preserve target distribution untouched.
    calibratedShares = rawTargetShares.slice();
    dampingApplied = 'none';
  } else if (rawSdRatio > sdRatioHi) {
    // Over-dispersed (e.g. raw Verbalized Sampling overshoot): damp toward unimodal target kernel at rawStats.mean.
    let targetKernel = gaussianKernel(vals, rawStats.mean, 0.92 * refSd);
    if (distMeanSd(targetKernel, vals).sd / refSd > sdRatioMid) {
      // Tighten sigma until targetKernel sits strictly below sdRatioMid.
      targetKernel = gaussianKernel(vals, rawStats.mean, 0.55 * refSd);
    }
    if (distMeanSd(targetKernel, vals).sd / refSd > sdRatioHi) {
      // Nearest-option delta fallback ensures monotonic convergence.
      let nearIdx = 0;
      let nearDist = Infinity;
      for (let i = 0; i < K; i++) {
        const dd = Math.abs(vals[i] - rawStats.mean);
        if (dd < nearDist) { nearDist = dd; nearIdx = i; }
      }
      targetKernel = new Array(K).fill(0);
      targetKernel[nearIdx] = 1;
    }
    let lo = 0;
    let hi = 1;
    for (let iter = 0; iter < 28; iter++) {
      const mid = 0.5 * (lo + hi);
      const cand = blend(rawTargetShares, targetKernel, mid);
      const r = distMeanSd(cand, vals).sd / refSd;
      if (r > sdRatioMid) lo = mid;
      else hi = mid;
    }
    calibratedShares = normalizeProbVector(blend(rawTargetShares, targetKernel, hi), K);
    dampingApplied = 'over_dispersion_damped';
  } else if (rawSdRatio < sdRatioLo) {
    // Mode-collapsed: expand toward calibrated spread kernel (or uniform / two-endpoint spread if needed).
    let spreadKernel = gaussianKernel(vals, rawStats.mean, 1.05 * refSd);
    if (distMeanSd(spreadKernel, vals).sd / refSd < sdRatioMid) {
      spreadKernel = new Array(K).fill(1 / K);
    }
    if (distMeanSd(spreadKernel, vals).sd / refSd < sdRatioLo) {
      // Two-endpoint spread has maximum feasible discrete SD.
      let minIdx = 0;
      let maxIdx = 0;
      for (let i = 1; i < K; i++) {
        if (vals[i] < vals[minIdx]) minIdx = i;
        if (vals[i] > vals[maxIdx]) maxIdx = i;
      }
      spreadKernel = new Array(K).fill(0);
      spreadKernel[minIdx] += 0.5;
      spreadKernel[maxIdx] += 0.5;
      spreadKernel = normalizeProbVector(spreadKernel, K);
    }
    const maxReachable = distMeanSd(spreadKernel, vals).sd / refSd;
    if (maxReachable >= sdRatioLo) {
      let lo = 0;
      let hi = 1;
      for (let iter = 0; iter < 28; iter++) {
        const mid = 0.5 * (lo + hi);
        const cand = blend(rawTargetShares, spreadKernel, mid);
        const r = distMeanSd(cand, vals).sd / refSd;
        if (r < sdRatioMid) lo = mid;
        else hi = mid;
      }
      calibratedShares = normalizeProbVector(blend(rawTargetShares, spreadKernel, hi), K);
      dampingApplied = 'mode_collapse_expanded';
    } else {
      calibratedShares = normalizeProbVector(spreadKernel, K);
      dampingApplied = 'mode_collapse_expanded';
    }
  }

  const calStats = distMeanSd(calibratedShares, vals);
  const calibratedSdRatio = refSd > 0 ? calStats.sd / refSd : 1;

  // Grounded citizen assignment.
  const minds = toMindArraySafe(mindsMap);
  const N = minds.length;
  const quotas = N > 0 ? largestRemainderQuotas(calibratedShares, N) : new Array(K).fill(0);
  const assignments = [];
  const empCounts = new Array(K).fill(0);

  const categoricalMode = rawMode === 'categorical' || (rawMode !== 'ordered' && hasChoiceAttributes);

  if (N > 0) {
    if (categoricalMode) {
      const evals = minds.map((m, idx) => {
        const res = evaluateBoundedRationalChoice(m, { domain, options }, { historyEnabled });
        const ranked = options
          .map((opt, k) => ({ k, prob: safeNum(res.probabilities[opt.id], 0) }))
          .sort((a, b) => (b.prob - a.prob) || (a.k - b.k));
        const margin = ranked.length >= 2 ? ranked[0].prob - ranked[1].prob : 1;
        const cid = scrubText(m.id, 128) || `mind_${idx}`;
        return { idx, id: cid, ranked, margin, tie: u01(`${seed}:cat:${cid}`) };
      });
      evals.sort((a, b) => (b.margin - a.margin) || (b.tie - a.tie) || a.id.localeCompare(b.id));
      const remaining = quotas.slice();
      const byIdx = new Array(N);
      for (let i = 0; i < evals.length; i++) {
        const item = evals[i];
        let pickedK = -1;
        for (let r = 0; r < item.ranked.length; r++) {
          const candK = item.ranked[r].k;
          if (remaining[candK] > 0) {
            pickedK = candK;
            break;
          }
        }
        if (pickedK < 0) {
          pickedK = remaining.findIndex(x => x > 0);
          if (pickedK < 0) pickedK = 0;
        }
        remaining[pickedK] -= 1;
        empCounts[pickedK] += 1;
        byIdx[item.idx] = {
          id: item.id,
          optionId: options[pickedK].id,
          optionIndex: pickedK,
          value: options[pickedK].value,
          score: round4(item.ranked.find(x => x.k === pickedK)?.prob || 0),
        };
      }
      for (let i = 0; i < N; i++) assignments.push(byIdx[i]);
    } else {
      const scored = minds.map((m, idx) => {
        const cid = scrubText(m.id, 128) || `mind_${idx}`;
        let sc = NaN;
        if (rawScoreFn) {
          try {
            sc = strictFiniteNum(rawScoreFn(m, idx));
          } catch {
            sc = NaN;
          }
        }
        if (!Number.isFinite(sc)) sc = defaultCitizenScore(m, domain, seed);
        return { idx, id: cid, score: cleanZero(sc) };
      });
      scored.sort((a, b) => (a.score - b.score) || a.id.localeCompare(b.id));
      const orderByVal = Array.from({ length: K }, (_, i) => i).sort(
        (a, b) => (options[a].value - options[b].value) || (a - b),
      );
      const byIdx = new Array(N);
      let cursor = 0;
      for (let oi = 0; oi < K; oi++) {
        const k = orderByVal[oi];
        const q = quotas[k];
        for (let j = 0; j < q && cursor < N; j++) {
          const s = scored[cursor++];
          empCounts[k] += 1;
          byIdx[s.idx] = {
            id: s.id,
            optionId: options[k].id,
            optionIndex: k,
            value: options[k].value,
            score: round4(s.score),
          };
        }
      }
      for (let i = 0; i < N; i++) assignments.push(byIdx[i]);
    }
  }

  const empiricalShares = N > 0 ? empCounts.map(c => c / N) : calibratedShares.slice();
  const empStats = distMeanSd(empiricalShares, vals);
  const empiricalSdRatio = refSd > 0 ? empStats.sd / refSd : 1;

  return {
    ok: true,
    mode: 'distribution_first',
    assignmentMode: categoricalMode ? 'categorical' : 'ordered',
    o1CostModel: true,
    sampleCount: N,
    options: options.map(x => ({ id: x.id, value: round4(x.value), label: x.label })),
    rawTargetShares: rawTargetShares.map(round4),
    calibratedShares: calibratedShares.map(round4),
    empiricalShares: empiricalShares.map(round4),
    quotas,
    tvdVsRawTarget: computeTvd(empiricalShares, rawTargetShares),
    tvdVsCalibrated: computeTvd(empiricalShares, calibratedShares),
    rawSdRatio: round4(rawSdRatio),
    calibratedSdRatio: round4(calibratedSdRatio),
    empiricalSdRatio: round4(empiricalSdRatio),
    refSd: round4(refSd),
    sdRatioBounds: [round4(sdRatioLo), round4(sdRatioHi)],
    dampingApplied,
    assignments,
    estimated: true,
    disclaimer: BEHAVIORAL_DISCLAIMER,
  };
}

// Automatic behavioral-history hooks for social-loop.mjs and mind-service.mjs.

export function recordBriefBehavioralEvents(mind, worldBrief, t = 0, freshNews = []) {
  if (!isPlainObj(mind)) return { added: 0 };
  ensureBehavioralHistory(mind, null, worldBrief);
  const b = captureBriefForBehavior(worldBrief);
  const tr = readMindTraits(mind);
  const br = computeBoundedRationalityProfile(mind);
  const cleanT = round4(cl(safeNum(t, b.gameDay * 24), -1e6, 1e9));
  let added = 0;

  // 1. Media event when fresh news arrives.
  if (Array.isArray(freshNews) && freshNews.length > 0) {
    let action = 'follow_economic_brief';
    let outcome = 0.1;
    if (tr.stress && tr.N > 0.62) {
      action = 'tune_out';
      outcome = -0.25;
    } else if (tr.C > 0.58 || tr.O > 0.62) {
      action = 'verify_news';
      outcome = 0.25;
    } else if (tr.E > 0.56 || tr.jeong > 0.58) {
      action = 'share_local_news';
      outcome = 0.2;
    }
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'media',
      action,
      outcome,
      magnitude: 0.45,
      context: `brief_day_${b.gameDay}`,
    }, { dedupKey: `brief:${b.gameDay}:media` });
    if (r.recorded) added += 1;
  }

  // 2. Spending event under elevated inflation or inflation_shock.
  if (b.inflationShock || (b.cpiYoY !== null && b.cpiYoY >= 2.8)) {
    const highLoss = br.lossAversionLambda >= 2.25 || tr.inc < 360 || tr.moneyStress;
    let action = 'maintain_budget';
    let outcome = -0.1;
    if (highLoss && (b.inflationShock || (b.cpiYoY !== null && b.cpiYoY >= 3.2))) {
      action = 'cut_discretionary';
      outcome = -0.35;
    } else if (highLoss) {
      action = 'precautionary_save';
      outcome = -0.15;
    } else if (br.presentBiasBeta < 0.70 && tr.inc >= 500) {
      action = 'maintain_spending';
      outcome = 0.05;
    }
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'spending',
      action,
      outcome,
      magnitude: cl(b.cpiYoY !== null ? (b.cpiYoY - 1.5) / 5 : 0.6, 0.2, 1),
      context: b.inflationShock ? 'inflation_shock' : 'cpi_pressure',
    }, { dedupKey: `brief:${b.gameDay}:spending` });
    if (r.recorded) added += 1;
  }

  // 3. Housing event under housingCredit rate stress, high wolse share, or youth RIR pressure.
  if (
    b.housingRateStress ||
    (b.seoulWolseSharePct !== null && b.seoulWolseSharePct >= 56) ||
    (b.seoulYouthRirPct !== null && b.seoulYouthRirPct >= 26)
  ) {
    let action = 'renew_current';
    let outcome = -0.15;
    if (br.statusQuoBias >= 0.62) {
      action = 'renew_current';
      outcome = -0.1;
    } else if (tr.age < 38 && (tr.inc < 420 || (b.seoulYouthRirPct !== null && b.seoulYouthRirPct >= 26))) {
      action = tr.moneyStress ? 'downsize_move' : 'shift_to_wolse';
      outcome = -0.35;
    } else if (tr.inc >= 620 && tr.age >= 42) {
      action = 'stay_owner_wait';
      outcome = 0.05;
    } else {
      action = 'seek_jeonse';
      outcome = -0.2;
    }
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'housing',
      action,
      outcome,
      magnitude: 0.7,
      context: b.housingRateStress ? 'rate_hike_stress' : 'rent_pressure',
    }, { dedupKey: `brief:${b.gameDay}:housing` });
    if (r.recorded) added += 1;
  }

  return { added };
}

export function recordSocialRoundBehavioralEvents(a, b, layer, t, seed, worldBrief = null, info = {}) {
  let added = 0;
  const inf = isPlainObj(info) ? info : {};
  const wb = captureBriefForBehavior(worldBrief);
  const day = wb.gameDay || Math.floor(safeNum(t, 0) / 24);
  const cleanT = round4(cl(safeNum(t, 0), -1e6, 1e9));
  const cleanLayer = scrubText(layer, 24) || 'community';
  const cleanSeed = scrubText(seed, 32) || '1';
  const pair = [a, b];

  for (let i = 0; i < 2; i++) {
    const m = pair[i];
    if (!isPlainObj(m)) continue;
    ensureBehavioralHistory(m, null, worldBrief);
    const tr = readMindTraits(m);
    const br = computeBoundedRationalityProfile(m);

    if (cleanLayer === 'transit' || wb.transitStrike) {
      let action = 'subway_bus';
      let outcome = 0.05;
      if (wb.transitStrike) {
        action = (wb.wfhPolicy >= 0.15 || tr.workH >= 8) ? 'remote_wfh' : (tr.commH < 0.6 ? 'walk_bike' : 'staggered_transit');
        outcome = -0.3;
      } else if (wb.peakSubwayCrowdingPct !== null && wb.peakSubwayCrowdingPct >= 145) {
        action = br.statusQuoBias > 0.65 ? 'subway_bus' : 'staggered_transit';
        outcome = -0.2;
      }
      const r = recordBehavioralEvent(m, {
        t: cleanT,
        domain: 'commute',
        action,
        outcome,
        magnitude: wb.transitStrike ? 0.85 : 0.45,
        context: wb.transitStrike ? 'transit_strike' : `social_${cleanLayer}`,
      }, { dedupKey: `round:${day}:${cleanSeed}:commute` });
      if (r.recorded) added += 1;
    } else if (cleanLayer === 'community' || cleanLayer === 'household') {
      const action = (tr.A > 0.55 || tr.jeong > 0.58)
        ? (wb.heatwave ? 'join_local_care' : 'help_neighbor')
        : (wb.heatwave || wb.fineDust ? 'follow_advisory' : 'observe_quietly');
      const outcome = action === 'observe_quietly' ? 0.05 : 0.35;
      const r = recordBehavioralEvent(m, {
        t: cleanT,
        domain: 'civic',
        action,
        outcome,
        magnitude: 0.5,
        context: `layer_${cleanLayer}`,
      }, { dedupKey: `round:${day}:${cleanSeed}:civic` });
      if (r.recorded) added += 1;
    } else {
      const action = tr.baseTrust > 0.52 ? 'cooperate_local' : (br.statusQuoBias > 0.60 ? 'stick_default' : 'cautious_hold');
      const r = recordBehavioralEvent(m, {
        t: cleanT,
        domain: 'micro_econ',
        action,
        outcome: action === 'cooperate_local' ? 0.25 : 0.05,
        magnitude: 0.4,
        context: `layer_${cleanLayer}`,
      }, { dedupKey: `round:${day}:${cleanSeed}:micro_econ` });
      if (r.recorded) added += 1;
    }

    const spreadMine = i === 0 ? Boolean(inf.newsSpreadAB) : Boolean(inf.newsSpreadBA);
    if (spreadMine) {
      const r = recordBehavioralEvent(m, {
        t: cleanT,
        domain: 'media',
        action: 'share_local_news',
        outcome: 0.2,
        magnitude: 0.4,
        context: 'peer_news_spread',
      }, { dedupKey: `round:${day}:${cleanSeed}:media` });
      if (r.recorded) added += 1;
    }
  }

  return { added };
}

export function recordTickBehavioralEvents(mind, worldBrief, t = 0, cogStep = null) {
  if (!isPlainObj(mind)) return { added: 0 };
  ensureBehavioralHistory(mind, null, worldBrief);
  const b = captureBriefForBehavior(worldBrief);
  const tr = readMindTraits(mind);
  const br = computeBoundedRationalityProfile(mind);
  const cleanT = round4(cl(safeNum(t, 0), -1e6, 1e9));
  const day = b.gameDay || Math.floor(cleanT / 24);
  let added = 0;

  // 1. Weekday commute adaptation event.
  if (!b.weekend) {
    let action = 'subway_bus';
    let outcome = 0.1;
    let ctx = 'weekday_commute';
    if (b.transitStrike) {
      action = b.wfhPolicy >= 0.12 || tr.commH >= 1.0 ? 'remote_wfh' : (tr.commH <= 0.5 ? 'walk_bike' : 'staggered_transit');
      outcome = -0.35;
      ctx = 'transit_strike';
    } else if (b.fineDust) {
      action = b.wfhPolicy >= 0.15 ? 'remote_wfh' : (tr.inc >= 580 ? 'car_taxi' : 'subway_bus');
      outcome = -0.2;
      ctx = 'fine_dust_alert';
    } else if (b.wfhPolicy >= 0.25 && br.statusQuoBias < 0.72) {
      action = 'remote_wfh';
      outcome = 0.25;
      ctx = 'wfh_policy';
    } else if (b.peakSubwayCrowdingPct !== null && b.peakSubwayCrowdingPct >= 140) {
      action = br.statusQuoBias > 0.65 ? 'subway_bus' : 'staggered_transit';
      outcome = -0.15;
      ctx = 'crowded_transit';
    } else if (tr.commH <= 0.4) {
      action = 'walk_bike';
      outcome = 0.2;
    }
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'commute',
      action,
      outcome,
      magnitude: b.transitStrike || b.fineDust ? 0.75 : 0.4,
      context: ctx,
    }, { dedupKey: `tick:${day}:commute` });
    if (r.recorded) added += 1;
  }

  // 2. Spending / micro-economic daily event.
  const highInflation = b.inflationShock || (b.cpiYoY !== null && b.cpiYoY >= 2.8);
  if (highInflation || tr.moneyStress) {
    const action = br.lossAversionLambda >= 2.2 ? 'cut_discretionary' : 'precautionary_save';
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'spending',
      action,
      outcome: -0.2,
      magnitude: 0.6,
      context: highInflation ? 'inflation_day' : 'budget_tight',
    }, { dedupKey: `tick:${day}:spending` });
    if (r.recorded) added += 1;
  } else {
    const action = br.statusQuoBias >= 0.58 ? 'stick_default' : (tr.baseTrust >= 0.55 ? 'cooperate_local' : 'cautious_hold');
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'micro_econ',
      action,
      outcome: action === 'cooperate_local' ? 0.2 : 0.05,
      magnitude: 0.35,
      context: 'routine_choice',
    }, { dedupKey: `tick:${day}:micro_econ` });
    if (r.recorded) added += 1;
  }

  // 3. Civic response if cogStep replanned or heat/dust advisory is active (cap to 2 new events per tick).
  if (added < 2 && ((isPlainObj(cogStep) && cogStep.replanned) || b.heatwave || b.fineDust)) {
    const action = b.heatwave ? 'follow_advisory' : (tr.A > 0.55 ? 'help_neighbor' : 'follow_advisory');
    const r = recordBehavioralEvent(mind, {
      t: cleanT,
      domain: 'civic',
      action,
      outcome: 0.2,
      magnitude: 0.5,
      context: b.heatwave ? 'heatwave_advisory' : 'replan_adapt',
    }, { dedupKey: `tick:${day}:civic` });
    if (r.recorded) added += 1;
  }

  return { added };
}

export function recordObservationBehavioralEvent(mind, t, text, kind = 'obs') {
  if (!isPlainObj(mind)) return { recorded: false };
  const cleanKind = scrubText(kind, 24).toLowerCase();
  const cleanTxt = scrubText(text, 120);
  const cleanT = round4(cl(safeNum(t, 0), -1e6, 1e9));
  let domain = '';
  let action = '';
  let outcome = 0;

  if (cleanKind === 'media' || cleanKind === 'news') {
    domain = 'media';
    action = /물가|경제|금리|환율/.test(cleanTxt) ? 'follow_economic_brief' : 'verify_news';
    outcome = 0.1;
  } else if (cleanKind === 'econ' || cleanKind === 'spend' || /물가|절약|지출|장보기/.test(cleanTxt)) {
    domain = 'spending';
    action = /아끼|절약|줄|비싸/.test(cleanTxt) ? 'cut_discretionary' : 'maintain_budget';
    outcome = /비싸|부담/.test(cleanTxt) ? -0.25 : 0.1;
  } else if (/지하철|버스|출근|재택|파업|미세먼지/.test(cleanTxt)) {
    domain = 'commute';
    action = /재택/.test(cleanTxt) ? 'remote_wfh' : (/파업|막혀/.test(cleanTxt) ? 'staggered_transit' : 'subway_bus');
    outcome = /파업|막혀|미세먼지/.test(cleanTxt) ? -0.2 : 0.1;
  } else if (/월세|전세|이사|집값|주거/.test(cleanTxt)) {
    domain = 'housing';
    action = /월세/.test(cleanTxt) ? 'shift_to_wolse' : (/이사/.test(cleanTxt) ? 'downsize_move' : 'renew_current');
    outcome = -0.15;
  } else if (cleanKind === 'chat' || /이웃|도움|봉사|돌봄|안부/.test(cleanTxt)) {
    domain = 'civic';
    action = /도움|봉사|돌봄|안부/.test(cleanTxt) ? 'help_neighbor' : 'observe_quietly';
    outcome = action === 'help_neighbor' ? 0.3 : 0.05;
  } else {
    return { recorded: false };
  }

  return recordBehavioralEvent(mind, {
    t: cleanT,
    domain,
    action,
    outcome,
    magnitude: 0.45,
    context: `obs_${cleanKind || 'general'}`,
  });
}

// Inspection & Population Aggregation (read-only, non-mutating).

export function inspectBehavioralHistory(mind, _worldBrief = null) {
  const tr = readMindTraits(mind);
  const rawBh = mind?.behavioralHistory;
  const bh = isPlainObj(rawBh) ? rawBh : createBehavioralHistory(mind, null);
  const rawEventsVal = bh.events;
  const rawEvents = Array.isArray(rawEventsVal) ? rawEventsVal : [];
  const rawTotalRecorded = bh.totalRecorded;
  const rawMaxEvents = bh.maxEvents;
  const rawLastRecordedT = bh.lastRecordedT;
  const rawDomainCounts = bh.domainCounts;
  const rawDomainMeanOutcome = bh.domainMeanOutcome;

  const features = extractFeaturesFromRawEvents(rawEvents);
  const boundedRationality = computeBoundedRationalityProfileFromFeatures(tr, features);
  const eventsCopy = [];
  const rawLen = rawEvents.length;
  const start = Math.max(0, rawLen - MAX_BEHAVIORAL_EVENTS);
  const end = Math.min(rawLen, start + MAX_BEHAVIORAL_EVENTS);
  for (let i = start; i < end; i++) {
    if (!Object.hasOwn(rawEvents, i)) continue;
    const ev = normalizeEventRecord(rawEvents[i], i);
    if (ev) eventsCopy.push(ev);
  }

  return {
    ok: true,
    id: tr.id,
    schema: BEHAVIORAL_HISTORY_SCHEMA,
    eventCount: eventsCopy.length,
    totalRecorded: Math.max(eventsCopy.length, Math.floor(safeNum(rawTotalRecorded, 0))),
    maxEvents: Math.max(4, Math.min(64, Math.floor(safeNum(rawMaxEvents, MAX_BEHAVIORAL_EVENTS)))),
    lastRecordedT: rawLastRecordedT !== null && typeof rawLastRecordedT === 'number' && Number.isFinite(rawLastRecordedT)
      ? round4(rawLastRecordedT)
      : null,
    domainCounts: copyDomainMap(rawDomainCounts),
    domainMeanOutcome: copyDomainMap(rawDomainMeanOutcome),
    history: eventsCopy,
    features,
    boundedRationality,
    estimated: true,
    disclaimer: BEHAVIORAL_DISCLAIMER,
  };
}

export function aggregateBehavioralHistory(mindsMap, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const compact = Boolean(o.compact);
  const minds = toMindArraySafe(mindsMap);
  const n = minds.length;
  const domainCounts = emptyDomainCounts();

  let populatedCount = 0;
  let totalStoredEvents = 0;
  const lambdas = [];
  let sumLambda = 0;
  let sumBeta = 0;
  let sumDelta = 0;
  let sumSq = 0;
  let sumDecoy = 0;
  let sumHistW = 0;
  let sumGap = 0;
  let minLambda = Infinity;
  let maxLambda = -Infinity;

  for (let i = 0; i < n; i++) {
    const m = minds[i];
    const rawBh = m.behavioralHistory;
    const bh = isPlainObj(rawBh) ? rawBh : null;
    const rawEventsVal = bh ? bh.events : null;
    const rawEvents = Array.isArray(rawEventsVal) ? rawEventsVal : [];
    const evLen = rawEvents.length;
    if (evLen > 0) populatedCount += 1;
    totalStoredEvents += evLen;
    const rawDomCounts = bh ? bh.domainCounts : null;
    if (isPlainObj(rawDomCounts)) {
      for (let d = 0; d < BEHAVIORAL_DOMAINS.length; d++) {
        const key = BEHAVIORAL_DOMAINS[d];
        domainCounts[key] += Math.max(0, Math.floor(safeNum(rawDomCounts[key], 0)));
      }
    }
    const tr = readMindTraits(m);
    const feat = extractFeaturesFromRawEvents(rawEvents);
    const br = computeBoundedRationalityProfileFromFeatures(tr, feat);
    lambdas.push(br.lossAversionLambda);
    sumLambda += br.lossAversionLambda;
    sumBeta += br.presentBiasBeta;
    sumDelta += br.longRunDiscountDelta;
    sumSq += br.statusQuoBias;
    sumDecoy += br.decoySensitivity;
    sumHistW += br.historyWeight;
    sumGap += br.rationalityGap;
    if (br.lossAversionLambda < minLambda) minLambda = br.lossAversionLambda;
    if (br.lossAversionLambda > maxLambda) maxLambda = br.lossAversionLambda;
  }

  const lambdaMean = n > 0 ? sumLambda / n : 0;
  let lambdaVar = 0;
  for (let i = 0; i < lambdas.length; i++) {
    const diff = lambdas[i] - lambdaMean;
    lambdaVar += diff * diff;
  }
  const lambdaSd = n > 0 ? Math.sqrt(lambdaVar / n) : 0;

  const boundedRationality = {
    lambdaMean: round4(lambdaMean),
    lambdaSd: round4(lambdaSd),
    lambdaMin: n > 0 ? round4(minLambda) : 0,
    lambdaMax: n > 0 ? round4(maxLambda) : 0,
    betaMean: n > 0 ? round4(sumBeta / n) : 0,
    deltaMean: n > 0 ? round4(sumDelta / n) : 0,
    statusQuoMean: n > 0 ? round4(sumSq / n) : 0,
    decoySensitivityMean: n > 0 ? round4(sumDecoy / n) : 0,
    historyWeightMean: n > 0 ? round4(sumHistW / n) : 0,
    rationalityGapMean: n > 0 ? round4(sumGap / n) : 0,
  };

  if (compact) {
    return {
      schema: BEHAVIORAL_HISTORY_SCHEMA,
      sampleCount: n,
      populatedCount,
      avgEventsPerMind: n > 0 ? round4(totalStoredEvents / n) : 0,
      boundedRationality,
      estimated: true,
    };
  }

  return {
    ok: true,
    schema: BEHAVIORAL_HISTORY_SCHEMA,
    sampleCount: n,
    populatedCount,
    populatedShare: n > 0 ? round4(populatedCount / n) : 0,
    totalStoredEvents,
    avgEventsPerMind: n > 0 ? round4(totalStoredEvents / n) : 0,
    behavioralEventsTotal: Math.max(totalStoredEvents, Math.floor(safeNum(o.behavioralEventsTotal, totalStoredEvents))),
    domainCounts,
    boundedRationality,
    estimated: true,
    disclaimer: BEHAVIORAL_DISCLAIMER,
  };
}

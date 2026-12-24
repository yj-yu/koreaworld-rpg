// PIANO-inspired concurrent cognitive controller for promoted background citizens
// (Altera 2024, Project Sid / PIANO arXiv:2411.00114; Park et al. 2023/2024 daily planning).
//
// Self-contained pure Node 22 ESM (zero external deps, does NOT import scripts/lib/citizen-sim.mjs
// so docker/Dockerfile.rtx5080 stays 100% self-contained).
//
// Four concurrent modules per promoted citizen:
//   1. Goal / Need Arbitration (income_security, rest_recovery, social_belonging,
//      civic_engagement, routine_stability)
//   2. Social Awareness & Civic Norm / Role Emergence (6 civic roles + 5 civic norms with
//      bounded diffusion across 5-layer encounters)
//   3. Dynamic Daily Planning & Re-planning (reuses plan.mjs hourly decomposition, merge, and
//      non-mutating free-slot replanning without mutating fixed demographic time blocks)
//   4. Cognitive Bottleneck Action / Speech Selector (single-focus coherent thought & intent)
//
// Rule-based default runs deterministically at zero extra LLM cost; optional PooledBrain hook
// supports LLM-backed re-planning and focus phrasing when an LLM brain is configured.
// All outputs are synthetic model estimates (estimated: true), never measured individual psychology.

import { hashStr } from '../../../public/npc/psyche.js';
import { parseWeather } from './social-loop.mjs';

export const CIVIC_ROLES = Object.freeze([
  'neighbor_helper',
  'merchant_advocate',
  'commuter_voice',
  'youth_planner',
  'senior_care_ally',
  'quiet_observer',
]);

export const CIVIC_NORMS = Object.freeze([
  'mutual_aid',
  'senior_check_in',
  'heat_safety',
  'transit_etiquette',
  'shop_solidarity',
]);

export const COGNITIVE_GOALS = Object.freeze([
  'income_security',
  'rest_recovery',
  'social_belonging',
  'civic_engagement',
  'routine_stability',
]);

export const COGNITIVE_DISCLAIMER =
  'Model estimate of citizen goals, emergent civic roles, norms, and daily re-planning (PIANO-inspired architecture), not measured individual psychology.';

const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

const ROLE_SET = new Set(CIVIC_ROLES);
const GOAL_SET = new Set(COGNITIVE_GOALS);

const ROLE_LABELS_KO = Object.freeze({
  neighbor_helper: '이웃 돌봄 활동가',
  merchant_advocate: '골목상권 옹호자',
  commuter_voice: '통근 환경 제안자',
  youth_planner: '청년 미래 기획자',
  senior_care_ally: '어르신 안부 지킴이',
  quiet_observer: '조용한 생활 관찰자',
});

const GOAL_LABELS_KO = Object.freeze({
  income_security: '소득과 생활비 안정',
  rest_recovery: '휴식과 컨디션 회복',
  social_belonging: '이웃과 관계 맺기',
  civic_engagement: '동네 문제 참여',
  routine_stability: '안정된 일상 유지',
});

const LAYER_NORM_WEIGHTS = Object.freeze({
  household: Object.freeze({
    mutual_aid: 0.14,
    senior_check_in: 0.16,
    heat_safety: 0.12,
    transit_etiquette: 0.04,
    shop_solidarity: 0.05,
  }),
  community: Object.freeze({
    mutual_aid: 0.16,
    senior_check_in: 0.14,
    heat_safety: 0.12,
    transit_etiquette: 0.06,
    shop_solidarity: 0.14,
  }),
  work: Object.freeze({
    mutual_aid: 0.08,
    senior_check_in: 0.05,
    heat_safety: 0.06,
    transit_etiquette: 0.10,
    shop_solidarity: 0.14,
  }),
  school: Object.freeze({
    mutual_aid: 0.10,
    senior_check_in: 0.04,
    heat_safety: 0.08,
    transit_etiquette: 0.10,
    shop_solidarity: 0.06,
  }),
  transit: Object.freeze({
    mutual_aid: 0.05,
    senior_check_in: 0.05,
    heat_safety: 0.08,
    transit_etiquette: 0.18,
    shop_solidarity: 0.04,
  }),
});

// Mirrors research/seoulsim/society/plan.mjs WHAT intention table directly without importing citizen-sim.mjs.
const PLAN_WHAT = Object.freeze({
  home: h => (h < 6 || h >= 23 ? '잠' : h < 9 ? '아침 준비' : h < 18 ? '집안일과 휴식' : '저녁 먹고 쉬기'),
  work: (h, p) => (p?.role === 'night_shift' ? '야간 근무' : h < 12 ? '오전 업무' : h < 13.5 ? '점심' : '오후 업무'),
  school: h => (h < 12 ? '수업' : h < 13 ? '급식' : '수업과 방과 후'),
  transit: () => '이동',
  out: (h, p) => ((p?.age ?? 35) >= 65 ? '산책과 장보기' : h > 18 ? '약속' : '볼일'),
});

const FREE_SLOT_RE = /휴식|쉬기|볼일|산책|약속/;
const MAX_APPLIED_TRIGGERS = 12;
const MAX_REPLAN_COUNT = 1e9;
const MEANINGFUL_TEXT_RE = /[\p{L}\p{N}]/u;

function cleanZero(v) {
  if (!Number.isFinite(v) || v === 0) return 0;
  return Object.is(v, -0) ? 0 : v;
}

function cl(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function sig(z) {
  return 1 / (1 + Math.exp(-z));
}

function round4(v) {
  if (!Number.isFinite(v)) return 0;
  return cleanZero(Math.round(v * 10000) / 10000);
}

function safeNum(v, fallback = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function isPlainObj(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function scrub(s, maxLen = 120) {
  if (typeof s !== 'string') return '';
  return s.replace(AI_P, ',').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function hasMeaningfulText(s) {
  return typeof s === 'string' && MEANINGFUL_TEXT_RE.test(s);
}

function isLlmBrain(brain) {
  if (!brain || typeof brain.ask !== 'function') return false;
  const name = typeof brain.name === 'string' ? brain.name : '';
  return name !== 'rule' && name !== 'pooled:rule';
}

function getTraits(mind) {
  const b5 = mind?.psyche?.b5;
  const tr = mind?.psyche?.traits;
  const fbO = cl(safeNum(tr?.openness, safeNum(tr?.O, 0.5)), 0, 1);
  const fbC = cl(safeNum(tr?.conscientiousness, safeNum(tr?.C, 0.5)), 0, 1);
  const fbE = cl(safeNum(tr?.extraversion, safeNum(tr?.E, 0.5)), 0, 1);
  const fbA = cl(safeNum(tr?.agreeableness, safeNum(tr?.A, 0.5)), 0, 1);
  const fbN = cl(safeNum(tr?.neuroticism, safeNum(tr?.N, 0.5)), 0, 1);
  if (Array.isArray(b5) && b5.length >= 5) {
    const fromZ = (v, fb) => {
      const n = safeNum(v, NaN);
      return Number.isFinite(n) ? cl(sig(n), 0, 1) : fb;
    };
    return {
      O: fromZ(b5[0], fbO),
      C: fromZ(b5[1], fbC),
      E: fromZ(b5[2], fbE),
      A: fromZ(b5[3], fbA),
      N: fromZ(b5[4], fbN),
    };
  }
  return {
    O: cl(safeNum(b5?.O, fbO), 0, 1),
    C: cl(safeNum(b5?.C, fbC), 0, 1),
    E: cl(safeNum(b5?.E, fbE), 0, 1),
    A: cl(safeNum(b5?.A, fbA), 0, 1),
    N: cl(safeNum(b5?.N, fbN), 0, 1),
  };
}

// Mirrors social-loop.mjs toPsycheInput deterministic fallbacks when defaultProfile omits fields.
function resolveDemographics(mind) {
  const p = mind?.p || {};
  const key = String(mind?.id ?? 'unknown');
  const age = cl(Math.round(safeNum(p.age, 38)), 18, 90);
  const job = typeof p.job === 'string' ? p.job : '';
  const emp = p.emp !== undefined
    ? Boolean(p.emp)
    : !(age < 20 || age >= 65 || /학생|어린이|은퇴|무직|구직|가사|주부/.test(job));
  const fzNum = safeNum(p.fz, NaN);
  const fz = Number.isFinite(fzNum) && fzNum > 0 ? cl(Math.round(fzNum), 1, 50) : (1 + (hashStr(key + ':fz') % 4));
  const whNum = safeNum(p.workH, NaN);
  const workH = Number.isFinite(whNum) ? cl(whNum, 0, 168) : (emp ? 38 + (hashStr(key + ':wh') % 18) : 0);
  const chNum = safeNum(p.commH, NaN);
  const commH = Number.isFinite(chNum) ? cl(chNum, 0, 24) : (emp ? 0.4 + ((hashStr(key + ':ch') % 16) / 10) : 0);
  const incNum = safeNum(p.inc, NaN);
  const inc = Number.isFinite(incNum) && incNum > 0 ? incNum : safeNum(mind?.psyche?.inc, 380);
  return { age, job, emp, fz, workH, commH, inc };
}

function getTiesCount(mind) {
  if (isPlainObj(mind?.ties)) return Object.keys(mind.ties).length;
  return Math.max(0, Math.floor(safeNum(mind?.p?.ties, 0)));
}

const BRIEF_SIGNAL_SNAP = Symbol('briefSignalSnap');

function normalizeBriefWeather(wb) {
  if (!wb || typeof wb !== 'object') return parseWeather('clear');
  if (wb[BRIEF_SIGNAL_SNAP] === true) return wb.weather;
  const rawW = wb.weather;
  if (isPlainObj(rawW)) {
    const rawHeat = rawW.heat;
    if (typeof rawHeat === 'boolean') {
      const rain = Boolean(rawW.rain);
      const dust = Boolean(rawW.dust);
      const rawSevere = rawW.severe;
      const severe = typeof rawSevere === 'boolean' ? rawSevere : (rain || rawHeat || dust);
      const rawLabel = rawW.label;
      const label = typeof rawLabel === 'string' && rawLabel
        ? rawLabel
        : (rawHeat ? '폭염' : rain ? '비' : dust ? '미세먼지' : '맑음');
      return { rain, heat: rawHeat, dust, severe, label };
    }
  }
  return parseWeather(rawW);
}

const CC_SEOUL_GU_NAMES = new Set([
  '종로구', '중구', '용산구', '성동구', '광진구', '동대문구', '중랑구', '성북구', '강북구', '도봉구',
  '노원구', '은평구', '서대문구', '마포구', '양천구', '강서구', '구로구', '금천구', '영등포구', '동작구',
  '관악구', '서초구', '강남구', '송파구', '강동구',
]);
const CC_SEOUL_GU_CODES = new Set([
  '11110', '11140', '11170', '11200', '11215', '11230', '11260', '11290', '11305', '11320',
  '11350', '11380', '11410', '11440', '11470', '11500', '11530', '11545', '11560', '11590',
  '11620', '11650', '11680', '11710', '11740',
]);

function isSeoulTargetRegion(rawRegion) {
  if (rawRegion === undefined || rawRegion === null) return true;
  if (typeof rawRegion !== 'string') return false;
  const trimmed = rawRegion.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (
    lower === 'all' ||
    lower === '전국' ||
    lower === 'korea' ||
    lower === '대한민국' ||
    lower === '서울' ||
    lower === '서울특별시' ||
    lower === 'seoul'
  ) {
    return true;
  }
  if (CC_SEOUL_GU_NAMES.has(trimmed) || CC_SEOUL_GU_CODES.has(trimmed)) return true;
  if (
    trimmed.startsWith('서울/') ||
    trimmed.startsWith('서울 ') ||
    trimmed.startsWith('서울특별시/') ||
    trimmed.startsWith('서울특별시 ')
  ) {
    const suffix = trimmed.replace(/^서울(?:특별시)?[/\s]+/, '').trim();
    return Boolean(suffix) && (CC_SEOUL_GU_NAMES.has(suffix) || CC_SEOUL_GU_CODES.has(suffix));
  }
  return false;
}

function captureShockEntries(rawList, allowString = true) {
  const out = [];
  if (!Array.isArray(rawList)) return out;
  const maxLen = Math.min(rawList.length, 256);
  for (let i = 0; i < maxLen; i++) {
    if (!Object.hasOwn(rawList, i)) continue;
    const item = rawList[i];
    if (allowString && typeof item === 'string') {
      out.push({ kind: item, event: '' });
      continue;
    }
    if (!isPlainObj(item)) continue;
    const rawKind = item.kind;
    const rawEvent = item.event;
    const rawRegion = item.region;
    if (!isSeoulTargetRegion(rawRegion)) continue;
    const kind = typeof rawKind === 'string' ? rawKind : '';
    const event = typeof rawEvent === 'string' ? rawEvent : '';
    if (kind || event) out.push({ kind, event });
  }
  return out;
}

function captureBriefSignals(wb) {
  if (isPlainObj(wb) && wb[BRIEF_SIGNAL_SNAP] === true) return wb;
  if (!isPlainObj(wb)) {
    return {
      [BRIEF_SIGNAL_SNAP]: true,
      weather: parseWeather('clear'),
      gameDay: undefined,
      weekend: undefined,
      heatwave: false,
      transitStrike: false,
      ceAirQualityAlert: false,
      activeShocks: [],
      shocks: [],
      scheduleOverrides: [],
      newsText: '',
    };
  }
  const weather = normalizeBriefWeather(wb);
  const rawGameDay = wb.gameDay;
  const gameDay = Number.isFinite(rawGameDay) ? (rawGameDay | 0) : undefined;
  const rawWeekend = wb.weekend;
  const weekend = rawWeekend !== undefined ? Boolean(rawWeekend) : undefined;
  const heatwave = Boolean(wb.heatwave);
  const rawTransitStrike = wb.transitStrike;
  const transitStrike = Boolean(rawTransitStrike || wb.transit_strike);

  const rawCe = wb.climateEnergy;
  let ceAirQualityAlert = false;
  if (isPlainObj(rawCe)) {
    const rawAirAlert = rawCe.airQualityAlertActive;
    const rawPm25 = rawCe.pm25UgM3;
    const pm25Num = safeNum(rawPm25, NaN);
    const pm25Val = Number.isFinite(pm25Num) ? pm25Num : safeNum(rawCe.seoulPm25UgM3, 0);
    ceAirQualityAlert = Boolean(rawAirAlert || pm25Val > 35);
  }

  const activeShocks = captureShockEntries(wb.activeShocks, true);
  const shocks = captureShockEntries(wb.shocks, true);
  const scheduleOverrides = captureShockEntries(wb.scheduleOverrides, false);
  const rawTopNewsKo = wb.topNewsKo;
  const rawTopNewsEn = wb.topNewsEn;
  const topNewsKo = typeof rawTopNewsKo === 'string' ? rawTopNewsKo : '';
  const topNewsEn = typeof rawTopNewsEn === 'string' ? rawTopNewsEn : '';
  const newsText = `${topNewsKo} ${topNewsEn}`;

  return {
    [BRIEF_SIGNAL_SNAP]: true,
    weather,
    gameDay,
    weekend,
    heatwave,
    transitStrike,
    ceAirQualityAlert,
    activeShocks,
    shocks,
    scheduleOverrides,
    newsText,
  };
}

function hasShockKind(wb, kind) {
  if (!wb || typeof wb !== 'object') return false;
  const snap = wb[BRIEF_SIGNAL_SNAP] === true ? wb : captureBriefSignals(wb);
  if (kind === 'heatwave' && (snap.heatwave || snap.weather.heat)) return true;
  if (kind === 'transit_strike' && snap.transitStrike) return true;
  if (kind === 'fine_dust' && (snap.weather.dust || snap.ceAirQualityAlert)) return true;
  const matchCaptured = list => {
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.kind === kind || e.event === kind) return true;
    }
    return false;
  };
  if (matchCaptured(snap.activeShocks)) return true;
  if (matchCaptured(snap.shocks)) return true;
  if (matchCaptured(snap.scheduleOverrides)) return true;
  if (kind === 'heatwave' && /폭염|무더위|heatwave/i.test(snap.newsText)) return true;
  if (kind === 'transit_strike' && /대중교통.*파업|대중교통.*차질|transit_strike|transit disruption/i.test(snap.newsText)) return true;
  if (kind === 'fine_dust' && /미세먼지.*나쁨|초미세먼지|비상저감조치|fine_dust|fine dust/i.test(snap.newsText)) return true;
  return false;
}

function computeInitialNorms(mind, worldBrief = null) {
  const { age, fz, commH, job } = resolveDemographics(mind);
  const ps = mind?.psyche || {};
  const { C, A } = getTraits(mind);
  const bp = mind?.grounding?.biasProfile || {};
  const ops = mind?.opinions || {};
  const snap = captureBriefSignals(isPlainObj(worldBrief) ? worldBrief : null);
  const weather = snap.weather;

  const jeong = cl(safeNum(ps.jeong, 50), 0, 100) / 100;
  const nunchi = cl(safeNum(ps.nunchi, 50), 0, 100) / 100;
  const trustPrior = cl(safeNum(bp.trustPrior, 0.5), 0, 1);
  const lossAversion = cl(safeNum(bp.lossAversion, 0.5), 0, 1);
  const opLocal = cl(safeNum(ops.local, 0), -1, 1);

  const h = hashStr(String(mind?.id ?? '0') + ':cog-norms');
  const jitter = idx => (((h >>> (idx * 5)) & 31) / 31 - 0.5) * 0.08;

  const mutualAid = cl(0.26 + 0.28 * jeong + 0.22 * A + 0.16 * trustPrior + jitter(0), 0.15, 0.85);
  const seniorCheckIn = cl(
    0.20 +
      (age >= 55 ? 0.18 : 0) +
      (fz >= 3 ? 0.12 : 0) +
      (/간호사|교사|은퇴/.test(job) ? 0.16 : 0) +
      0.24 * jeong +
      jitter(1),
    0.15,
    0.85,
  );
  const heatSafety = cl(
    0.24 +
      (age >= 60 ? 0.18 : 0) +
      0.20 * C +
      0.16 * lossAversion +
      (weather.heat || hasShockKind(snap, 'heatwave') ? 0.10 : 0) +
      jitter(2),
    0.15,
    0.85,
  );
  const transitEtiquette = cl(
    0.22 +
      (commH >= 0.8 ? 0.18 : 0.04) +
      0.22 * nunchi +
      0.18 * C +
      (hasShockKind(snap, 'transit_strike') ? 0.10 : 0) +
      jitter(3),
    0.15,
    0.85,
  );
  const shopSolidarity = cl(
    0.22 +
      (/자영업|상인|가게|배달/.test(job) ? 0.24 : 0) +
      0.20 * jeong +
      0.14 * Math.max(0, opLocal) +
      jitter(4),
    0.15,
    0.85,
  );

  return {
    mutual_aid: round4(mutualAid),
    senior_check_in: round4(seniorCheckIn),
    heat_safety: round4(heatSafety),
    transit_etiquette: round4(transitEtiquette),
    shop_solidarity: round4(shopSolidarity),
  };
}

function buildFixedBlocks(profile = {}, weekend = false) {
  const age = safeNum(profile.age, 38);
  const job = typeof profile.job === 'string' ? profile.job : '';
  const isRetired = age >= 65 || /은퇴/.test(job);
  const isStudent = !isRetired && /학생/.test(job);

  if (weekend || isRetired) {
    return [
      { s: 0, e: 9, act: 'home' },
      { s: 9, e: 12, act: 'out' },
      { s: 12, e: 14, act: 'home' },
      { s: 14, e: 17, act: 'out' },
      { s: 17, e: 24, act: 'home' },
    ];
  }
  if (isStudent) {
    return [
      { s: 0, e: 7, act: 'home' },
      { s: 7, e: 8, act: 'transit' },
      { s: 8, e: 16, act: 'school' },
      { s: 16, e: 17, act: 'transit' },
      { s: 17, e: 20, act: 'out' },
      { s: 20, e: 24, act: 'home' },
    ];
  }
  return [
    { s: 0, e: 7, act: 'home' },
    { s: 7, e: 8, act: 'transit' },
    { s: 8, e: 18, act: 'work' },
    { s: 18, e: 19, act: 'transit' },
    { s: 19, e: 21, act: 'out' },
    { s: 21, e: 24, act: 'home' },
  ];
}

function mergeConsecutivePlanItems(items) {
  const merged = [];
  for (const x of items) {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.act === x.act &&
      last.what === x.what &&
      Boolean(last.replanned) === Boolean(x.replanned) &&
      Math.abs(last.e - x.s) < 1e-6
    ) {
      last.e = x.e;
    } else {
      merged.push({ ...x });
    }
  }
  return merged;
}

export function buildDailyPlan(mind, worldBrief = null) {
  const p = mind?.p || {};
  const wb = isPlainObj(worldBrief) ? worldBrief : {};
  const rawGameDay = wb.gameDay;
  const gameDay = Number.isFinite(rawGameDay) ? (rawGameDay | 0) : 0;
  const rawWeekend = wb.weekend;
  const weekend = rawWeekend !== undefined ? Boolean(rawWeekend) : ((Math.abs(gameDay) % 7) === 5 || (Math.abs(gameDay) % 7) === 6);
  const blocks = buildFixedBlocks(p, weekend);
  const hourly = [];
  for (const b of blocks) {
    const whatFn = PLAN_WHAT[b.act] || PLAN_WHAT.home;
    for (let h = Math.floor(b.s); h < b.e; h++) {
      const s = Math.max(b.s, h);
      const e = Math.min(b.e, h + 1);
      if (e > s) {
        hourly.push({
          s: cleanZero(+s.toFixed(2)),
          e: cleanZero(+e.toFixed(2)),
          act: b.act,
          what: scrub(whatFn(s, p), 60),
          fixedBlock: true,
        });
      }
    }
  }
  return mergeConsecutivePlanItems(hourly);
}

// Reuses plan.mjs replan() pattern: splits a matching free or activity slot without ever mutating
// the fixed demographic time-block activity (`act`) or its total hours.
function replanSlot(items, at, len, what, matchRe = FREE_SLOT_RE, actFilter = null) {
  if (!Array.isArray(items) || !items.length) return false;
  const cleanWhat = scrub(what, 60);
  if (!cleanWhat) return false;

  const matches = x => {
    if (actFilter && x.act !== actFilter) return false;
    if (matchRe && !matchRe.test(x.what)) return false;
    return true;
  };

  let idx = items.findIndex(x => x.s <= at && at < x.e && matches(x));
  let startAt = at;
  if (idx < 0) {
    idx = items.findIndex(x => matches(x));
    if (idx < 0) return false;
    startAt = items[idx].s;
  }

  const x = items[idx];
  const endAt = Math.min(x.e, startAt + Math.max(0.5, len));
  if (endAt <= startAt) return false;

  const parts = [];
  if (startAt > x.s) {
    parts.push({ ...x, e: cleanZero(+startAt.toFixed(2)) });
  }
  parts.push({
    s: cleanZero(+startAt.toFixed(2)),
    e: cleanZero(+endAt.toFixed(2)),
    act: x.act,
    what: cleanWhat,
    fixedBlock: true,
    replanned: true,
  });
  if (endAt < x.e) {
    parts.push({ ...x, s: cleanZero(+endAt.toFixed(2)) });
  }
  items.splice(idx, 1, ...parts);
  return true;
}

function summarizePlan(items) {
  if (!Array.isArray(items) || !items.length) return '';
  const replanned = items.filter(x => x.replanned);
  const chosen = replanned.length ? replanned.slice(0, 3) : items.slice(0, 3);
  const fmtH = h => String(Math.floor(h)).padStart(2, '0');
  const txt = chosen.map(x => `${fmtH(x.s)}-${fmtH(x.e)} ${x.what}`).join(', ');
  return scrub(txt, 110);
}

function currentPlanSlot(items, t) {
  if (!Array.isArray(items) || !items.length) return null;
  const h = ((safeNum(t, 10) % 24) + 24) % 24;
  return items.find(x => x.s <= h && h < x.e) || items[0];
}

// Module 1: Goal / Need Arbitration
export function arbitrateGoals(mind, worldBrief = null, preSnap = null) {
  const cog = mind?.cognitive;
  const { inc, workH, commH, fz } = resolveDemographics(mind);
  const ps = mind?.psyche || {};
  const { C, E, A } = getTraits(mind);
  const bp = mind?.grounding?.biasProfile || {};
  const wb = isPlainObj(worldBrief) ? worldBrief : {};
  const snap = preSnap && preSnap[BRIEF_SIGNAL_SNAP] === true ? preSnap : captureBriefSignals(wb);
  const weather = snap.weather;

  const ties = getTiesCount(mind);
  const lossAversion = cl(safeNum(bp.lossAversion, 0.5), 0, 1);
  const statusQuoBias = cl(safeNum(bp.statusQuoBias, 0.5), 0, 1);
  const cpiYoY = safeNum(wb.cpiYoY, 2.3);
  const unemployment = safeNum(wb.unemployment, 3.5);
  const seoulSat = safeNum(wb.seoulSat, 62);
  const hasShock =
    Boolean(weather.heat || weather.rain || weather.dust) ||
    hasShockKind(snap, 'heatwave') ||
    hasShockKind(snap, 'transit_strike') ||
    hasShockKind(snap, 'weather');

  const rtNodes = Array.isArray(mind?.reflectionTree?.nodes) ? mind.reflectionTree.nodes : [];
  const l1OrL2CivicCount = rtNodes.filter(n => n && (n.level === 1 || n.level === 2) && n.theme === 'civic_trust').length;

  const normsObj = cog?.norms || computeInitialNorms(mind, snap);
  const meanCivicNorms = CIVIC_NORMS.reduce((acc, k) => acc + safeNum(normsObj[k], 0.4), 0) / CIVIC_NORMS.length;

  const goalScores = {
    income_security: round4(cl(
      0.25 +
        (inc > 0 && inc < 360 ? 0.25 : 0) +
        (ps.stress && ps.src === 'money' ? 0.25 : 0) +
        cl((cpiYoY - 2.3) * 0.08, 0, 0.2) +
        cl((unemployment - 3.5) * 0.08, 0, 0.2) +
        0.15 * (lossAversion - 0.5),
      0,
      1,
    )),
    rest_recovery: round4(cl(
      0.22 +
        (ps.stress ? 0.24 : 0) +
        (workH >= 48 ? 0.14 : 0) +
        (commH >= 1.4 ? 0.12 : 0) +
        (weather.heat ? 0.18 : (weather.rain || weather.dust ? 0.12 : 0)) +
        (safeNum(ps.na, 3) > 5 ? 0.10 : 0),
      0,
      1,
    )),
    social_belonging: round4(cl(
      0.20 +
        (ps.lonely && ps.sit !== 'relief' ? 0.34 : 0) +
        (fz === 1 ? 0.12 : 0) +
        (ties < 2 ? 0.10 : 0) +
        0.14 * (cl(safeNum(ps.jeong, 50), 0, 100) / 100 - 0.4) +
        0.10 * (E - 0.5) -
        (ps.sit === 'relief' ? 0.15 : 0),
      0,
      1,
    )),
    civic_engagement: round4(cl(
      0.18 +
        0.18 * (cl(safeNum(ps.jeong, 50), 0, 100) / 100) +
        0.14 * (cl(safeNum(ps.nunchi, 50), 0, 100) / 100) +
        0.12 * (A - 0.5) +
        (hasShock ? 0.16 : 0) +
        (l1OrL2CivicCount > 0 ? 0.12 : 0) +
        cl((62 - seoulSat) * 0.012, 0, 0.14) +
        0.15 * meanCivicNorms,
      0,
      1,
    )),
    routine_stability: round4(cl(
      0.38 +
        0.18 * (C - 0.5) +
        0.14 * (statusQuoBias - 0.5) -
        (ps.stress ? 0.12 : 0) -
        (hasShock ? 0.12 : 0),
      0,
      1,
    )),
  };

  let activeGoal = COGNITIVE_GOALS[0];
  let bestScore = -1;
  for (const g of COGNITIVE_GOALS) {
    if (goalScores[g] > bestScore) {
      bestScore = goalScores[g];
      activeGoal = g;
    }
  }

  if (cog) {
    cog.goalScores = goalScores;
    cog.activeGoal = activeGoal;
  }

  return { activeGoal, goalScores, estimated: true };
}

// Module 2a: Social Awareness & Civic Role / Norm Evaluation
export function evaluateRoleAndNorms(mind, worldBrief = null, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const cog = mind?.cognitive;
  const { age, fz, commH, inc, job } = resolveDemographics(mind);
  const ps = mind?.psyche || {};
  const ops = mind?.opinions || {};
  const wb = isPlainObj(worldBrief) ? worldBrief : {};
  const snap = captureBriefSignals(wb);
  const weather = snap.weather;
  const { O, E, A } = getTraits(mind);

  const norms = cog?.norms ? { ...cog.norms } : computeInitialNorms(mind, snap);
  const ties = getTiesCount(mind);
  const jeong = cl(safeNum(ps.jeong, 50), 0, 100) / 100;

  const hasHeat = Boolean(weather.heat || hasShockKind(snap, 'heatwave'));
  const hasRain = Boolean(weather.rain);
  const hasTransitStrike = Boolean(hasShockKind(snap, 'transit_strike'));
  const hasShock = hasHeat || hasRain || Boolean(weather.dust) || hasTransitStrike;

  const rawScores = {
    neighbor_helper:
      0.45 * norms.mutual_aid +
      0.20 * jeong +
      0.15 * Math.min(1, ties / 5) +
      0.12 * A +
      (hasHeat || hasRain ? 0.08 : 0),
    merchant_advocate:
      (/자영업|상인|가게|배달/.test(job) ? 0.38 : 0.05) +
      0.35 * norms.shop_solidarity +
      0.12 * Math.max(0, safeNum(ops.local, 0)) +
      0.10 * (inc > 0 && inc < 420 ? 1 : 0.3),
    commuter_voice:
      (commH >= 1.0 ? 0.32 : commH >= 0.4 ? 0.14 : 0.02) +
      0.35 * norms.transit_etiquette +
      (hasTransitStrike ? 0.18 : 0) +
      0.12 * Math.max(0, safeNum(ops.wfh, 0)),
    youth_planner:
      (age < 35 ? 0.36 : age < 40 ? 0.12 : 0) +
      (/학생/.test(job) ? 0.16 : 0) +
      0.22 * O +
      0.15 * Math.max(0, safeNum(ops.jobs, 0)),
    senior_care_ally:
      (age >= 60 ? 0.30 : (/간호사|교사/.test(job) || fz >= 3 ? 0.20 : 0.04)) +
      0.38 * norms.senior_check_in +
      0.16 * norms.heat_safety +
      (hasHeat ? 0.10 : 0),
    quiet_observer:
      0.44 +
      0.22 * (1 - E) -
      0.12 * Math.min(1, ties / 6) -
      (hasShock ? 0.06 : 0),
  };

  const roleScores = {};
  for (const r of CIVIC_ROLES) {
    const hysteresis = !o.ignoreHysteresis && cog?.role === r ? 0.04 : 0;
    roleScores[r] = round4(cl(rawScores[r] + hysteresis, 0, 1));
  }

  let role = CIVIC_ROLES[0];
  let best = -1;
  for (const r of CIVIC_ROLES) {
    if (roleScores[r] > best) {
      best = roleScores[r];
      role = r;
    }
  }

  if (cog) {
    cog.norms = norms;
    cog.roleScores = roleScores;
    cog.role = role;
  }

  return { role, roleScores, norms, estimated: true };
}

// Module 2b: Bounded Civic Norm Diffusion across 5-Layer Encounters
export function diffuseCivicNorms(mindA, mindB, layer = 'community', t = 0, seed = 1, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  if (
    o.normsEnabled === false ||
    o.enableNormDiffusion === false ||
    o.enableDialogueOrNorms === false
  ) {
    return { updated: false, updates: 0, layer, disabled: true };
  }
  if (!mindA || !mindB || mindA === mindB) {
    return { updated: false, updates: 0, layer };
  }

  const wb = isPlainObj(o.worldBrief) ? o.worldBrief : null;
  const snap = wb ? captureBriefSignals(wb) : null;
  if (!mindA.cognitive) mindA.cognitive = createCognitiveStateWithSnap(mindA, null, wb, snap);
  if (!mindB.cognitive) mindB.cognitive = createCognitiveStateWithSnap(mindB, null, wb, snap);

  const weights = LAYER_NORM_WEIGHTS[layer] || LAYER_NORM_WEIGHTS.community;
  const traitsA = getTraits(mindA);
  const traitsB = getTraits(mindB);
  const nunchiA = cl(safeNum(mindA.psyche?.nunchi, 50), 0, 100) / 100;
  const nunchiB = cl(safeNum(mindB.psyche?.nunchi, 50), 0, 100) / 100;

  const scaleA = (0.5 + 0.5 * traitsA.A) * (0.5 + 0.5 * nunchiA);
  const scaleB = (0.5 + 0.5 * traitsB.A) * (0.5 + 0.5 * nunchiB);
  const hasHeat = Boolean(snap && (snap.heatwave || snap.weather.heat || hasShockKind(snap, 'heatwave')));
  const hasStrike = Boolean(snap && hasShockKind(snap, 'transit_strike'));

  let updates = 0;
  for (const norm of CIVIC_NORMS) {
    const w = weights[norm] || 0.06;
    const va = cl(safeNum(mindA.cognitive.norms[norm], 0.4), 0.05, 0.95);
    const vb = cl(safeNum(mindB.cognitive.norms[norm], 0.4), 0.05, 0.95);
    const mu = w * 0.5;
    const sharedBoost = va > 0.55 && vb > 0.55 ? 0.015 : 0;
    let shockBoost = 0;
    if (hasHeat && (norm === 'heat_safety' || norm === 'senior_check_in')) shockBoost = 0.025;
    if (hasStrike && norm === 'transit_etiquette') shockBoost = 0.025;

    const nextA = round4(cl(va + (mu * (vb - va) + sharedBoost + shockBoost) * scaleA, 0.05, 0.95));
    const nextB = round4(cl(vb + (mu * (va - vb) + sharedBoost + shockBoost) * scaleB, 0.05, 0.95));

    let changed = false;
    if (Math.abs(nextA - va) >= 1e-4) {
      mindA.cognitive.norms[norm] = nextA;
      mindA.cognitive.normSpreadCount = (mindA.cognitive.normSpreadCount || 0) + 1;
      changed = true;
    }
    if (Math.abs(nextB - vb) >= 1e-4) {
      mindB.cognitive.norms[norm] = nextB;
      mindB.cognitive.normSpreadCount = (mindB.cognitive.normSpreadCount || 0) + 1;
      changed = true;
    }
    if (changed) updates++;
  }

  return {
    updated: updates > 0,
    updates,
    layer,
    t: safeNum(t, 0),
    seed,
  };
}

function recordTrigger(cog, key) {
  if (!Array.isArray(cog.appliedTriggers)) cog.appliedTriggers = [];
  if (!cog.appliedTriggers.includes(key)) {
    cog.appliedTriggers.push(key);
    if (cog.appliedTriggers.length > MAX_APPLIED_TRIGGERS) {
      cog.appliedTriggers = cog.appliedTriggers.slice(-MAX_APPLIED_TRIGGERS);
    }
  }
  cog.lastTriggerKey = scrub(key, 64);
}

function hasAppliedTrigger(cog, key) {
  if (!cog || !key) return false;
  if (cog.lastTriggerKey === key) return true;
  return Array.isArray(cog.appliedTriggers) && cog.appliedTriggers.includes(key);
}

function pickReflectionTrigger(mind, cog, reflectionEnabled) {
  if (!reflectionEnabled) return null;
  const nodes = Array.isArray(mind?.reflectionTree?.nodes) ? mind.reflectionTree.nodes : [];
  if (!nodes.length) return null;
  const candidates = nodes
    .filter(n => n && (n.level === 1 || n.level === 2) && safeNum(n.importance, 0) >= 7 && typeof n.id === 'string' && n.id)
    .sort((a, b) => (safeNum(b.t, 0) - safeNum(a.t, 0)) || (b.level - a.level) || String(b.id).localeCompare(String(a.id)));
  const top = candidates[0];
  if (!top) return null;
  if (top.id === cog.lastReflectionTriggerId) return null;
  const key = `refl:${top.id}`;
  if (hasAppliedTrigger(cog, key)) return null;
  return { node: top, key };
}

function reflectionIntentionForTheme(theme) {
  switch (theme) {
    case 'social':
      return '이웃과 짧은 안부 대화 나누기';
    case 'work_economy':
      return '생활비와 주간 지출 계획 점검';
    case 'housing_place':
      return '동네 생활 환경과 주거 대안 살펴보기';
    case 'civic_trust':
      return '동네 정책 소식 확인과 의견 정리';
    case 'wellbeing':
      return '무리 줄이고 일찍 휴식 챙기기';
    default:
      return '하루 일정 돌아보며 마음 정리';
  }
}

// Module 3: Dynamic Daily Planning & Re-planning (Sync core)
export function evaluateDynamicReplanSync(mind, worldBrief = null, t = 0, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const wb = isPlainObj(worldBrief) ? worldBrief : {};
  const snap = captureBriefSignals(wb);
  const weather = snap.weather;
  const reflectionEnabled = o.reflectionEnabled !== false && o.reflectionTree !== false;

  if (!mind.cognitive) {
    mind.cognitive = createCognitiveStateWithSnap(mind, null, wb, snap);
  }
  const cog = mind.cognitive;
  const gameDay = Number.isFinite(snap.gameDay) ? snap.gameDay : Math.floor(safeNum(t, 0) / 24);

  if (!Array.isArray(cog.dailyPlan) || !cog.dailyPlan.length || cog.planDay !== gameDay) {
    cog.dailyPlan = buildDailyPlan(mind, { gameDay, weekend: snap.weekend });
    cog.planDay = gameDay;
  }

  let replansAdded = 0;
  let lastReason = null;
  let lastAddedWhat = '';

  const applyTrigger = (triggerKey, reason, slotSpec) => {
    if (hasAppliedTrigger(cog, triggerKey)) return false;
    const ok = replanSlot(
      cog.dailyPlan,
      slotSpec.at,
      slotSpec.len,
      slotSpec.what,
      slotSpec.matchRe,
      slotSpec.actFilter,
    );
    if (!ok) return false;
    cog.dailyPlan = mergeConsecutivePlanItems(cog.dailyPlan);
    cog.replanCount = (cog.replanCount || 0) + 1;
    cog.recentReplanReason = reason;
    if (reason === 'heatwave' || reason === 'transit_strike' || reason === 'weather_rain' || reason === 'weather_dust') {
      cog.lastShockTrigger = reason;
    }
    recordTrigger(cog, triggerKey);
    replansAdded++;
    lastReason = reason;
    lastAddedWhat = slotSpec.what;
    return true;
  };

  // 1. Heatwave trigger
  if (snap.heatwave || weather.heat || hasShockKind(snap, 'heatwave')) {
    const helperRole = cog.role === 'senior_care_ally' || cog.role === 'neighbor_helper';
    const what = helperRole
      ? '무더위쉼터 확인과 어르신 안부 챙기기'
      : '폭염 피해 실내 무더위쉼터 휴식';
    const key = `d${gameDay}:heatwave`;
    if (!applyTrigger(key, 'heatwave', { at: 14, len: 2, what, matchRe: FREE_SLOT_RE, actFilter: null })) {
      applyTrigger(key, 'heatwave', { at: 19, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null });
    }
  }

  // 2. Transit strike trigger (updates transit intention without altering time blocks)
  if (hasShockKind(snap, 'transit_strike')) {
    const opWfh = safeNum(mind?.opinions?.wfh, 0);
    const what = opWfh >= 0.25
      ? '대중교통 차질로 재택 일정 조율'
      : '파업 대비 대체 노선과 이른 이동 준비';
    const key = `d${gameDay}:transit_strike`;
    if (!applyTrigger(key, 'transit_strike', { at: 7, len: 1, what, matchRe: /이동/, actFilter: 'transit' })) {
      applyTrigger(key, 'transit_strike', { at: 19, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null });
    }
  }

  // 3. Rain / dust weather triggers
  const dustActive = weather.dust || hasShockKind(snap, 'fine_dust');
  if (weather.rain || (!dustActive && hasShockKind(snap, 'weather'))) {
    const key = `d${gameDay}:weather_rain`;
    const what = '우산 챙겨 실내로 일정 변경';
    if (!applyTrigger(key, 'weather_rain', { at: 19, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null })) {
      applyTrigger(key, 'weather_rain', { at: 14, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null });
    }
  } else if (dustActive) {
    const key = `d${gameDay}:weather_dust`;
    const what = '미세먼지 피해 실내 휴식';
    if (!applyTrigger(key, 'weather_dust', { at: 19, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null })) {
      applyTrigger(key, 'weather_dust', { at: 14, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null });
    }
  }

  // 4. High-importance L1/L2 reflection trigger
  const refl = pickReflectionTrigger(mind, cog, reflectionEnabled);
  if (refl) {
    const what = reflectionIntentionForTheme(refl.node.theme);
    const applied =
      applyTrigger(refl.key, `reflection:${refl.node.theme}`, { at: 19, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null }) ||
      applyTrigger(refl.key, `reflection:${refl.node.theme}`, { at: 20, len: 1, what, matchRe: FREE_SLOT_RE, actFilter: null });
    if (applied) {
      cog.lastReflectionTriggerId = refl.node.id;
    }
  }

  cog.lastPlanSummary = summarizePlan(cog.dailyPlan);
  return {
    replanned: replansAdded > 0,
    replansAdded,
    replanCount: cog.replanCount,
    reason: lastReason || cog.recentReplanReason || null,
    lastAddedWhat,
    plan: cog.dailyPlan,
    lastPlanSummary: cog.lastPlanSummary,
    estimated: true,
  };
}

// Module 3: Dynamic Daily Planning & Re-planning (Async with optional PooledBrain hook)
export async function evaluateDynamicReplan(mind, worldBrief = null, t = 0, brain = null, opts = {}) {
  const res = evaluateDynamicReplanSync(mind, worldBrief, t, opts);
  const o = isPlainObj(opts) ? opts : {};
  const cog = mind.cognitive;

  if (brain && isLlmBrain(brain) && (res.replanned || o.useBrainForPlan === true)) {
    let targetIdx = res.lastAddedWhat
      ? cog.dailyPlan.findIndex(x => x.replanned && x.what === res.lastAddedWhat)
      : -1;
    if (targetIdx < 0) targetIdx = cog.dailyPlan.findIndex(x => x.replanned);
    if (targetIdx >= 0) {
      const target = cog.dailyPlan[targetIdx];
      const key = `${mind.id}:d${cog.planDay}:${cog.lastTriggerKey || 'plan'}`;
      let out = null;
      try {
        out = await brain.ask(
          'cognition_plan',
          key,
          [
            {
              role: 'system',
              content:
                'Rewrite one replanned hourly intention for a Korean city resident in concise Korean (max 40 chars). Use commas, never dashes. JSON {"what":""}',
            },
            {
              role: 'user',
              content: `역할: ${ROLE_LABELS_KO[cog.role] || cog.role}, 목표: ${GOAL_LABELS_KO[cog.activeGoal] || cog.activeGoal}, 사유: ${res.reason || '일정 조정'}, 기존 계획: ${target.what}`,
            },
          ],
          () => ({ what: target.what }),
          j => isPlainObj(j) && typeof j.what === 'string' && j.what.trim().length > 0 && j.what.trim().length <= 60 && hasMeaningfulText(scrub(j.what, 60)),
        );
      } catch {
        out = null;
      }
      const rewritten = scrub(out?.what, 60);
      if (rewritten && hasMeaningfulText(rewritten)) {
        cog.dailyPlan[targetIdx] = { ...target, what: rewritten };
        cog.lastPlanSummary = summarizePlan(cog.dailyPlan);
        res.lastPlanSummary = cog.lastPlanSummary;
      }
    }
  }
  return res;
}

// Module 4: Cognitive Bottleneck Action / Speech Selector (Sync core)
export function selectCognitiveFocusSync(mind, worldBrief = null, t = 0, retrievedMemories = [], beliefSummary = '') {
  const wb = isPlainObj(worldBrief) ? worldBrief : {};
  const snap = captureBriefSignals(wb);
  const weather = snap.weather;
  const cog = mind?.cognitive || createCognitiveStateWithSnap(mind, null, wb, snap);
  const slot = currentPlanSlot(cog.dailyPlan, t);
  const activeGoal = cog.activeGoal || 'routine_stability';
  const goalScore = safeNum(cog.goalScores?.[activeGoal], 0.4);
  const role = cog.role || 'quiet_observer';
  const recentReason = cog.recentReplanReason || '';

  let focusModule = 'daily_plan';
  let actionIntent = slot?.what || '일상 일정 챙기기';
  let thought = `${actionIntent}에 집중해야겠다`;
  let speechCue = `오늘은 ${actionIntent} 쪽으로 일정을 잡았어요.`;

  const heatFocus = snap.heatwave || weather.heat || hasShockKind(snap, 'heatwave');
  const transitFocus = hasShockKind(snap, 'transit_strike');
  const dustFocus = weather.dust || hasShockKind(snap, 'fine_dust');
  const activeShock = heatFocus || transitFocus || weather.rain || dustFocus;

  if (activeShock && (recentReason === 'heatwave' || heatFocus)) {
    focusModule = 'shock_replan';
    actionIntent = role === 'senior_care_ally' || role === 'neighbor_helper'
      ? '무더위쉼터와 이웃 어르신 안부 살피기'
      : '폭염 피해 시원한 실내에서 휴식';
    thought = role === 'senior_care_ally' || role === 'neighbor_helper'
      ? '날이 너무 덥네, 이웃 어르신 안부부터 챙겨야겠다'
      : '폭염이라 바깥 일정은 줄이고 쉼터에서 쉬어야지';
    speechCue = '폭염 때문에 오후 일정은 실내 쪽으로 바꿨어요.';
  } else if (activeShock && (recentReason === 'transit_strike' || transitFocus)) {
    focusModule = 'shock_replan';
    actionIntent = '대중교통 차질 대비 대체 이동 경로 확인';
    thought = '교통 차질이 있으니 대체 노선을 미리 확인해 두자';
    speechCue = '교통편이 평소와 달라서 일찍 움직이려 해요.';
  } else if (activeShock && (weather.rain || dustFocus)) {
    focusModule = 'shock_replan';
    actionIntent = weather.rain ? '우산 챙겨 실내 중심으로 이동' : '마스크 챙기고 실내 일정 유지';
    thought = weather.rain
      ? '비가 와서 바깥 약속은 실내로 옮겨야겠다'
      : '공기가 탁하니 실내에서 조용히 쉬어야지';
    speechCue = weather.rain
      ? '비 소식 때문에 일정을 실내로 조정했어요.'
      : '미세먼지 때문에 바깥 활동은 줄였어요.';
  } else if (goalScore >= 0.62) {
    focusModule = 'goal_arbitration';
    if (activeGoal === 'income_security') {
      actionIntent = '생활비와 소득 계획 차분히 점검';
      thought = '물가와 지출을 꼼꼼히 챙겨 두어야 마음이 놓이겠다';
      speechCue = '요즘은 생활비 계획을 더 세심하게 보고 있어요.';
    } else if (activeGoal === 'rest_recovery') {
      actionIntent = '피로 풀고 충분한 휴식 확보';
      thought = '몸이 좀 피곤하니 오늘은 무리하지 말고 쉬어야지';
      speechCue = '요즘 좀 바빠서 오늘은 쉬어 가려 해요.';
    } else if (activeGoal === 'social_belonging') {
      actionIntent = '가까운 이웃이나 지인에게 안부 전하기';
      thought = '혼자 있기보다 반가운 이웃과 짧게라도 이야기 나누고 싶다';
      speechCue = '동네 분들과 자주 안부 나누면 마음이 한결 편하더라고요.';
    } else if (activeGoal === 'civic_engagement') {
      actionIntent = '동네 소식 살피고 생활 의견 나누기';
      thought = '우리 동네에 필요한 변화가 뭔지 이웃들과 이야기해 보자';
      speechCue = '동네 생활 여건이 더 나아지길 바라며 소식을 챙겨 보고 있어요.';
    } else {
      actionIntent = '평소 생활 리듬 안정적으로 지키기';
      thought = '크게 흔들리지 않고 오늘 할 일을 차근차근 마쳐야지';
      speechCue = '평소 일정대로 차분히 지내는 게 제일 편해요.';
    }
  } else if (role !== 'quiet_observer') {
    focusModule = 'social_role';
    if (role === 'neighbor_helper') {
      actionIntent = '동네 이웃과 서로 돕고 안부 나누기';
      thought = '이웃끼리 작은 안부만 챙겨도 동네 분위기가 따뜻해지지';
      speechCue = '이웃들과 서로 챙기며 지내는 편이에요.';
    } else if (role === 'senior_care_ally') {
      actionIntent = '어르신 건강과 생활 안전 살피기';
      thought = '주변 어르신들 지내시는 데 불편은 없으신지 살펴봐야겠다';
      speechCue = '동네 어르신들 안부가 늘 마음에 쓰여요.';
    } else if (role === 'merchant_advocate') {
      actionIntent = '동네 상권과 자영업 활력 응원하기';
      thought = '가까운 동네 가게들이 잘 버텨야 골목이 살아나지';
      speechCue = '가급적 동네 가게들을 자주 이용하려 해요.';
    } else if (role === 'commuter_voice') {
      actionIntent = '출퇴근 동선과 대중교통 개선 고민하기';
      thought = '출퇴근길 혼잡이 조금만 줄어도 하루가 훨씬 가벼울 텐데';
      speechCue = '출퇴근 교통 여건에 관심이 많은 편이에요.';
    } else if (role === 'youth_planner') {
      actionIntent = '일자리와 미래 생활 계획 탐색하기';
      thought = '앞으로 커리어와 주거 계획을 차근차근 세워 봐야겠다';
      speechCue = '앞으로 일과 생활 계획을 틈틈이 정리하고 있어요.';
    }
  } else if (Array.isArray(retrievedMemories) && retrievedMemories.length && safeNum(retrievedMemories[0]?.importance, 0) >= 6) {
    focusModule = 'memory_context';
    const memText = scrub(retrievedMemories[0].text, 34);
    actionIntent = slot?.what || '기억 정리와 일상 유지';
    thought = `${memText}, 그 일이 자꾸 떠오르네`;
    speechCue = '최근 겪은 일을 떠올리며 하루를 정리하고 있어요.';
  } else if (typeof beliefSummary === 'string' && beliefSummary.trim()) {
    focusModule = 'belief_context';
    actionIntent = slot?.what || '생활 신념에 맞춘 일상';
    thought = `${actionIntent} 하면서 평소 생각을 지켜 가야지`;
    speechCue = '평소 중요하게 여기는 기준대로 지내려 해요.';
  }

  const focus = {
    focusModule,
    actionIntent: scrub(actionIntent, 55),
    thought: scrub(thought, 55),
    speechCue: scrub(speechCue, 80),
  };

  if (mind?.cognitive) {
    mind.cognitive.focus = focus;
  }
  return focus;
}

// Module 4: Cognitive Bottleneck Action / Speech Selector (Async with optional PooledBrain hook)
export async function selectCognitiveFocus(
  mind,
  worldBrief = null,
  t = 0,
  retrievedMemories = [],
  beliefSummary = '',
  brain = null,
  opts = {},
) {
  const base = selectCognitiveFocusSync(mind, worldBrief, t, retrievedMemories, beliefSummary);
  const o = isPlainObj(opts) ? opts : {};
  const cog = mind?.cognitive;

  if (brain && isLlmBrain(brain) && o.useBrainForFocus !== false) {
    const key = `${mind.id}:${Math.floor(safeNum(t, 0))}:${cog?.role || 'obs'}:${cog?.activeGoal || 'rt'}`;
    let out = null;
    try {
      out = await brain.ask(
        'cognition_focus',
        key,
        [
          {
            role: 'system',
            content:
              'Synthesize one single-focus actionIntent and inner thought in Korean (each max 45 chars) for this Korean resident. Use commas, never dashes. JSON {"actionIntent":"","thought":""}',
          },
          {
            role: 'user',
            content: `역할: ${ROLE_LABELS_KO[cog?.role] || cog?.role}, 목표: ${GOAL_LABELS_KO[cog?.activeGoal] || cog?.activeGoal}, 계획: ${cog?.lastPlanSummary || base.actionIntent}, 신념: ${scrub(beliefSummary, 80)}`,
          },
        ],
        () => ({ actionIntent: base.actionIntent, thought: base.thought }),
        j =>
          isPlainObj(j) &&
          typeof j.thought === 'string' &&
          j.thought.trim().length > 0 &&
          hasMeaningfulText(scrub(j.thought, 55)) &&
          typeof j.actionIntent === 'string' &&
          j.actionIntent.trim().length > 0 &&
          hasMeaningfulText(scrub(j.actionIntent, 55)),
      );
    } catch {
      out = null;
    }
    const candAction = scrub(out?.actionIntent, 55);
    const candThought = scrub(out?.thought, 55);
    const nextFocus = {
      focusModule: base.focusModule,
      actionIntent: hasMeaningfulText(candAction) ? candAction : base.actionIntent,
      thought: hasMeaningfulText(candThought) ? candThought : base.thought,
      speechCue: base.speechCue,
    };
    if (cog) cog.focus = nextFocus;
    return nextFocus;
  }

  return base;
}

function createCognitiveStateWithSnap(mind, saved = null, worldBrief = null, preSnap = null) {
  const wb = isPlainObj(worldBrief) ? worldBrief : null;
  const snap = preSnap && preSnap[BRIEF_SIGNAL_SNAP] === true
    ? preSnap
    : (wb ? captureBriefSignals(wb) : null);
  const initNorms = computeInitialNorms(mind, snap);
  const cleanSaved = isPlainObj(saved) ? saved : null;

  const norms = { ...initNorms };
  if (cleanSaved && isPlainObj(cleanSaved.norms)) {
    for (const k of CIVIC_NORMS) {
      if (DANGEROUS_KEYS.has(k) || !Object.hasOwn(cleanSaved.norms, k)) continue;
      const v = safeNum(cleanSaved.norms[k], NaN);
      if (Number.isFinite(v)) norms[k] = round4(cl(v, 0.05, 0.95));
    }
  }

  const savedRole = cleanSaved && typeof cleanSaved.role === 'string' && ROLE_SET.has(cleanSaved.role)
    ? cleanSaved.role
    : null;
  const savedGoal = cleanSaved && typeof cleanSaved.activeGoal === 'string' && GOAL_SET.has(cleanSaved.activeGoal)
    ? cleanSaved.activeGoal
    : null;
  const savedReplanCount = cleanSaved
    ? cleanZero(cl(Math.floor(safeNum(cleanSaved.replanCount, 0)), 0, MAX_REPLAN_COUNT))
    : 0;
  const savedSummary = cleanSaved && typeof cleanSaved.lastPlanSummary === 'string'
    ? scrub(cleanSaved.lastPlanSummary, 110)
    : '';
  const savedTriggerKey = cleanSaved && typeof cleanSaved.lastTriggerKey === 'string'
    ? scrub(cleanSaved.lastTriggerKey, 64)
    : '';
  const appliedTriggers = [];
  if (cleanSaved && Array.isArray(cleanSaved.appliedTriggers)) {
    for (const item of cleanSaved.appliedTriggers) {
      const k = scrub(item, 64);
      if (k && !appliedTriggers.includes(k)) appliedTriggers.push(k);
    }
  }
  if (savedTriggerKey && !appliedTriggers.includes(savedTriggerKey)) {
    appliedTriggers.push(savedTriggerKey);
  }
  const boundedAppliedTriggers = appliedTriggers.slice(-MAX_APPLIED_TRIGGERS);
  const savedReflTriggerId = cleanSaved && typeof cleanSaved.lastReflectionTriggerId === 'string'
    ? (scrub(cleanSaved.lastReflectionTriggerId, 64) || null)
    : null;

  const gameDay = snap && Number.isFinite(snap.gameDay) ? snap.gameDay : 0;
  const dailyPlan = buildDailyPlan(mind, snap);

  const cog = {
    role: savedRole || 'quiet_observer',
    roleScores: Object.fromEntries(CIVIC_ROLES.map(r => [r, 0])),
    norms,
    activeGoal: savedGoal || 'routine_stability',
    goalScores: Object.fromEntries(COGNITIVE_GOALS.map(g => [g, 0])),
    dailyPlan,
    planDay: gameDay,
    replanCount: savedReplanCount,
    lastPlanSummary: savedSummary || summarizePlan(dailyPlan),
    recentReplanReason: null,
    lastShockTrigger: null,
    lastTriggerKey: savedTriggerKey,
    appliedTriggers: boundedAppliedTriggers,
    lastReflectionTriggerId: savedReflTriggerId,
    normSpreadCount: 0,
    focus: {
      focusModule: 'daily_plan',
      actionIntent: dailyPlan[0]?.what || '일상 유지',
      thought: '오늘 일정을 차분히 챙겨야겠다',
      speechCue: '평소 일정대로 지내고 있어요.',
    },
  };

  // Attach temporarily on a shallow view if mind doesn't have it yet so Module 1/2/4 compute cleanly.
  const target = mind || {};
  const prevCog = target.cognitive;
  target.cognitive = cog;

  const gRes = arbitrateGoals(target, wb, snap);
  const rRes = evaluateRoleAndNorms(target, snap, { ignoreHysteresis: !savedRole });
  if (savedRole) cog.role = savedRole;
  else cog.role = rRes.role;
  if (savedGoal) cog.activeGoal = savedGoal;
  else cog.activeGoal = gRes.activeGoal;
  if (savedSummary) cog.lastPlanSummary = savedSummary;

  selectCognitiveFocusSync(target, snap, gameDay * 24 + 10, [], '');
  if (prevCog !== undefined) target.cognitive = prevCog;

  return cog;
}

export function createCognitiveState(mind, saved = null, worldBrief = null) {
  return createCognitiveStateWithSnap(mind, saved, worldBrief, null);
}

export function serializeCognitiveState(cog) {
  if (!isPlainObj(cog)) return null;
  const role = typeof cog.role === 'string' && ROLE_SET.has(cog.role) ? cog.role : 'quiet_observer';
  const activeGoal = typeof cog.activeGoal === 'string' && GOAL_SET.has(cog.activeGoal)
    ? cog.activeGoal
    : 'routine_stability';
  const norms = {};
  for (const k of CIVIC_NORMS) {
    const v = isPlainObj(cog.norms) && Object.hasOwn(cog.norms, k) ? safeNum(cog.norms[k], 0.4) : 0.4;
    norms[k] = round4(cl(v, 0.05, 0.95));
  }
  const replanCount = cleanZero(cl(Math.floor(safeNum(cog.replanCount, 0)), 0, MAX_REPLAN_COUNT));
  const lastPlanSummary = scrub(typeof cog.lastPlanSummary === 'string' ? cog.lastPlanSummary : '', 110);
  const lastTriggerKey = scrub(typeof cog.lastTriggerKey === 'string' ? cog.lastTriggerKey : '', 64);
  const appliedTriggers = [];
  if (Array.isArray(cog.appliedTriggers)) {
    for (const item of cog.appliedTriggers) {
      const k = scrub(item, 64);
      if (k && !appliedTriggers.includes(k)) appliedTriggers.push(k);
    }
  }
  if (lastTriggerKey && !appliedTriggers.includes(lastTriggerKey)) {
    appliedTriggers.push(lastTriggerKey);
  }
  const boundedTriggers = appliedTriggers.slice(-MAX_APPLIED_TRIGGERS);
  const lastReflectionTriggerId = typeof cog.lastReflectionTriggerId === 'string'
    ? (scrub(cog.lastReflectionTriggerId, 64) || null)
    : null;

  const out = {
    role,
    norms,
    activeGoal,
    replanCount,
    lastPlanSummary,
    lastTriggerKey,
    appliedTriggers: boundedTriggers,
  };
  if (lastReflectionTriggerId) out.lastReflectionTriggerId = lastReflectionTriggerId;
  return out;
}

// Synchronous full 4-module PIANO step (used by synchronous bench-background-sim.mjs & tests)
export function stepCitizenCognitionSync(mind, worldBrief = null, t = 0, ctx = {}, opts = {}) {
  const c = isPlainObj(ctx) ? ctx : {};
  const o = isPlainObj(opts) ? opts : {};
  const wb = isPlainObj(worldBrief) ? worldBrief : null;
  const snap = wb ? captureBriefSignals(wb) : null;

  if (!mind.cognitive) {
    mind.cognitive = createCognitiveStateWithSnap(mind, null, wb, snap);
  }

  const goalRes = arbitrateGoals(mind, wb, snap);
  const roleRes = o.normsEnabled === false && o.freezeRoles === true
    ? { role: mind.cognitive.role, roleScores: mind.cognitive.roleScores, norms: mind.cognitive.norms }
    : evaluateRoleAndNorms(mind, snap, o);
  const planRes = evaluateDynamicReplanSync(mind, snap, t, o);
  const focus = selectCognitiveFocusSync(
    mind,
    snap,
    t,
    Array.isArray(c.top) ? c.top : [],
    typeof c.beliefSummary === 'string' ? c.beliefSummary : '',
  );

  return {
    activeGoal: goalRes.activeGoal,
    goalScores: goalRes.goalScores,
    role: roleRes.role,
    roleScores: roleRes.roleScores,
    norms: { ...mind.cognitive.norms },
    replanned: planRes.replanned,
    replansAdded: planRes.replansAdded,
    replanCount: planRes.replanCount,
    recentReplanReason: planRes.reason,
    lastPlanSummary: planRes.lastPlanSummary,
    focusModule: focus.focusModule,
    actionIntent: focus.actionIntent,
    thought: focus.thought,
    speechCue: focus.speechCue,
    estimated: true,
  };
}

// Asynchronous full 4-module PIANO step (supports optional non-rule PooledBrain hook)
export async function stepCitizenCognition(mind, worldBrief = null, t = 0, ctx = {}, brain = null, opts = {}) {
  const c = isPlainObj(ctx) ? ctx : {};
  const o = isPlainObj(opts) ? opts : {};
  const wb = isPlainObj(worldBrief) ? worldBrief : null;
  const snap = wb ? captureBriefSignals(wb) : null;

  if (!mind.cognitive) {
    mind.cognitive = createCognitiveStateWithSnap(mind, null, wb, snap);
  }

  const goalRes = arbitrateGoals(mind, wb, snap);
  const roleRes = o.normsEnabled === false && o.freezeRoles === true
    ? { role: mind.cognitive.role, roleScores: mind.cognitive.roleScores, norms: mind.cognitive.norms }
    : evaluateRoleAndNorms(mind, snap, o);
  const planRes = await evaluateDynamicReplan(mind, snap, t, brain, o);
  const focus = await selectCognitiveFocus(
    mind,
    snap,
    t,
    Array.isArray(c.top) ? c.top : [],
    typeof c.beliefSummary === 'string' ? c.beliefSummary : '',
    brain,
    o,
  );

  return {
    activeGoal: goalRes.activeGoal,
    goalScores: goalRes.goalScores,
    role: roleRes.role,
    roleScores: roleRes.roleScores,
    norms: { ...mind.cognitive.norms },
    replanned: planRes.replanned,
    replansAdded: planRes.replansAdded,
    replanCount: planRes.replanCount,
    recentReplanReason: planRes.reason,
    lastPlanSummary: planRes.lastPlanSummary,
    focusModule: focus.focusModule,
    actionIntent: focus.actionIntent,
    thought: focus.thought,
    speechCue: focus.speechCue,
    estimated: true,
  };
}

export function inspectCitizenCognition(mind, worldBrief = null) {
  if (!mind) {
    return {
      ok: false,
      error: 'mind_not_found',
      estimated: true,
      disclaimer: COGNITIVE_DISCLAIMER,
    };
  }
  const wb = isPlainObj(worldBrief) ? worldBrief : null;
  if (!mind.cognitive) {
    mind.cognitive = createCognitiveState(mind, null, wb);
  }
  const cog = mind.cognitive;
  const focus = cog.focus || selectCognitiveFocusSync(mind, wb, 10, [], '');

  return {
    ok: true,
    id: String(mind.id),
    role: cog.role,
    roleLabelKo: ROLE_LABELS_KO[cog.role] || cog.role,
    roleScores: { ...cog.roleScores },
    norms: { ...cog.norms },
    activeGoal: cog.activeGoal,
    goalLabelKo: GOAL_LABELS_KO[cog.activeGoal] || cog.activeGoal,
    goalScores: { ...cog.goalScores },
    focusModule: focus.focusModule,
    actionIntent: focus.actionIntent,
    thought: focus.thought,
    speechCue: focus.speechCue,
    plan: Array.isArray(cog.dailyPlan) ? cog.dailyPlan.map(x => ({ ...x })) : [],
    replanCount: cog.replanCount || 0,
    lastPlanSummary: cog.lastPlanSummary || '',
    recentReplanReason: cog.recentReplanReason || null,
    lastTriggerKey: cog.lastTriggerKey || '',
    normSpreadCount: cog.normSpreadCount || 0,
    modules: {
      goalArbitration: { activeGoal: cog.activeGoal, scores: { ...cog.goalScores } },
      socialAwareness: { role: cog.role, norms: { ...cog.norms } },
      dynamicPlanning: {
        slots: Array.isArray(cog.dailyPlan) ? cog.dailyPlan.length : 0,
        replanCount: cog.replanCount || 0,
        lastPlanSummary: cog.lastPlanSummary || '',
      },
      cognitiveBottleneck: { ...focus },
    },
    estimated: true,
    disclaimer: COGNITIVE_DISCLAIMER,
  };
}

function listFromMinds(mindsMap) {
  if (mindsMap instanceof Map) return [...mindsMap.values()];
  if (Array.isArray(mindsMap)) return mindsMap;
  if (isPlainObj(mindsMap)) return Object.values(mindsMap);
  return [];
}

export function aggregateCognition(mindsMap, opts = {}) {
  const o = isPlainObj(opts) ? opts : {};
  const minds = listFromMinds(mindsMap);
  const n = minds.length;

  const roles = Object.fromEntries(CIVIC_ROLES.map(r => [r, 0]));
  const roleShares = Object.fromEntries(CIVIC_ROLES.map(r => [r, 0]));
  const normSums = Object.fromEntries(CIVIC_NORMS.map(k => [k, 0]));
  const activeGoals = Object.fromEntries(COGNITIVE_GOALS.map(g => [g, 0]));

  let replanCountTotal = 0;
  let replannedMinds = 0;
  let normSpreadCount = 0;
  let lastShockTrigger = null;

  for (const m of minds) {
    if (!m) continue;
    const cog = m.cognitive || createCognitiveState(m, null, null);
    const r = ROLE_SET.has(cog.role) ? cog.role : 'quiet_observer';
    roles[r] = (roles[r] || 0) + 1;
    const g = GOAL_SET.has(cog.activeGoal) ? cog.activeGoal : 'routine_stability';
    activeGoals[g] = (activeGoals[g] || 0) + 1;

    for (const k of CIVIC_NORMS) {
      normSums[k] += cl(safeNum(cog.norms?.[k], 0.4), 0, 1);
    }

    const rc = Math.max(0, Math.floor(safeNum(cog.replanCount, 0)));
    replanCountTotal += rc;
    if (rc > 0) replannedMinds++;
    normSpreadCount += Math.max(0, Math.floor(safeNum(cog.normSpreadCount, 0)));
    if (cog.lastShockTrigger) lastShockTrigger = cog.lastShockTrigger;
  }

  const norms = {};
  for (const k of CIVIC_NORMS) {
    norms[k] = n > 0 ? round4(normSums[k] / n) : 0;
  }
  if (n > 0) {
    for (const r of CIVIC_ROLES) {
      roleShares[r] = round4(roles[r] / n);
    }
  }

  const civicNorms = {
    mutualAid: norms.mutual_aid,
    seniorCare: n > 0 ? round4(0.6 * norms.senior_check_in + 0.4 * norms.heat_safety) : 0,
    civicEngagement: n > 0
      ? round4(CIVIC_NORMS.reduce((acc, k) => acc + norms[k], 0) / CIVIC_NORMS.length)
      : 0,
  };

  const replanRate = n > 0 ? round4(replannedMinds / n) : 0;
  const avgReplansPerMind = n > 0 ? round4(replanCountTotal / n) : 0;

  if (o.compact) {
    return {
      sampleCount: n,
      roleShares,
      norms,
      civicNorms,
      replanCountTotal,
      replanRate,
      normSpreadCount,
      estimated: true,
    };
  }

  return {
    ok: true,
    sampleCount: n,
    roles,
    roleShares,
    norms,
    civicNorms,
    activeGoals,
    replanCountTotal,
    replannedMinds,
    replanRate,
    avgReplansPerMind,
    normSpreadCount,
    lastShockTrigger,
    cognitiveTicks: Math.max(0, Math.floor(safeNum(o.cognitiveTicks, 0))),
    ablation: isPlainObj(o.ablation) ? { ...o.ablation } : undefined,
    estimated: true,
    disclaimer: COGNITIVE_DISCLAIMER,
  };
}

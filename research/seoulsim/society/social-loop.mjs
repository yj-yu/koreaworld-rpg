// Background citizen psyche, social encounter, opinion diffusion, and macro-brief grounding.
// Reuses public/npc/psyche.js (calibrated against public/data/npc/psyche.json) and
// research/seoulsim/society/diffusion.mjs (Deffuant bounded confidence and media pull).
// All individual psyche, opinion, and sentiment values are synthetic model estimates (estimated: true).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, today, hashStr } from '../../../public/npc/psyche.js';
import { TOPICS, initialOpinion, deffuant, mediaPull, opinionStats } from './diffusion.mjs';
import { diffuseCivicNorms } from './cognitive-controller.mjs';
import { sharedPairs } from './shared-plans.mjs';
import { citizen, rememberExchange } from './shared-ties.mjs';
import {
  ensureBehavioralHistory,
  recordBriefBehavioralEvents,
  recordSocialRoundBehavioralEvents,
} from './behavioral-history.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PSYCHE_PATH = path.resolve(HERE, '../../../public/data/npc/psyche.json');
const MAX_TIES = 16;
const MAX_KNOWN_NEWS = 8;
const MAX_SEEN_NEWS = 200;

// Graceful fallback parameters if public/data/npc/psyche.json is unavailable.
const FALLBACK_PSYCHE_PARAMS = {
  schema: 'koop-psyche/1-fallback',
  estimated: true,
  b5: {
    O: { age: -0.03, old: -0.08, sex: 0 },
    C: { age: 0.08, sex: 0.05 },
    E: { age: -0.03, sex: 0.04 },
    A: { age: 0.09, sex: 0.2 },
    N: { age: -0.07, sex: 0.25 },
  },
  beta: {
    ls: { N: -0.6, E: 0.45, C: 0.3, A: 0.15, O: 0, inc: 0.24, iso: -0.5, alone: -0.2, e: 1.45 },
    iso: { N: 0.25, E: -0.35, A: -0.2, alone: 0.6, ties: -0.12, inc: -0.3 },
    lonely: { N: 0.6, E: -0.6, alone: 0.9, iso: 1.1, ties: -0.1 },
    stress: { N: 0.6, long: 0.5, comm: 0.25, inc: -0.25, care: 0.35 },
    trust: { A: 0.35, E: 0.15, N: -0.2, iso: -0.5 },
    aff: {
      paE: 0.5, paN: -0.35, paLs: 0.25, rain: -0.25, heat: -0.3, naHeat: 0.2,
      dust: -0.15, weekend: 0.2, relief: 0.8, dayPa: 1, paInc: 0.1565,
      naInc: -0.1005, naN: 0.9, naStress: 1, naLonely: 0.8, dayNa: 1,
    },
  },
  incMed: [300, 520, 620, 600, 330],
  timePoorH: 1,
  emoji: ['😞', '😐', '🙂', '😄'],
  fit: {
    iso: [-1.2422, -0.7074, -0.4551, -0.2389, -0.3112],
    lonely: -1.931,
    stress: [-1.3968, -1.0706, -0.5619, -1.7703],
    stressF: [0.2516, 0.2301, -0.4751, 0.2516],
    ls: [6.9412, 6.673, 6.6667, 6.4485, 6.3996],
    trust: 0.3434,
    pa: 6.8246,
    na: 3.3231,
  },
};

export const MACRO_TOPICS = [
  { id: 'tax', label: '세금과 복지 확대', age: -0.008, open: 0.55 },
  { id: 'local', label: '지역 균형 투자', age: 0.006, open: 0.35 },
  { id: 'jobs', label: '일자리 지원 확대', age: -0.01, open: 0.4 },
  { id: 'wfh', label: '유연근무와 재택 확대', age: -0.018, open: 0.55 },
];

export const SOCIAL_TOPICS = (() => {
  const seen = new Set();
  const list = [];
  for (const t of [...MACRO_TOPICS, ...TOPICS]) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      list.push(t);
    }
  }
  return list;
})();

export const TOPIC_IDS = SOCIAL_TOPICS.map(t => t.id);

export const CONTACT_LAYERS = Object.freeze(['household', 'work', 'school', 'community', 'transit']);

const TARGET_LAYER_MAP = Object.freeze({
  household: 1.72,
  work: 1.50,
  school: 0.71,
  community: 1.08,
  transit: 0.15,
});
const TARGET_LAYER_SUM = 1.72 + 1.50 + 0.71 + 1.08 + 0.15;
const TARGET_OVERLAP_RATIO = 4.81 / TARGET_LAYER_SUM;

export const SON_2025_CONTACT_TARGETS = Object.freeze({
  measuredTotalPerDay: 4.81,
  measured: true,
  period: '2023-12..2024-02',
  source: 'Son et al. (2025) BMC Infectious Diseases 25',
  layerTargets: TARGET_LAYER_MAP,
  layerTargetsMeasured: false,
  layerTargetsSource: 'SeoulSim calibrated 5-layer baseline (docs/research/AUDIT-2026-12.md)',
});

const TARGET_LAYER_SHARES = Object.freeze(
  Object.fromEntries(CONTACT_LAYERS.map(l => [l, Math.round((TARGET_LAYER_MAP[l] / TARGET_LAYER_SUM) * 10000) / 10000])),
);

const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sig = x => 1 / (1 + Math.exp(-x));
const round = (v, digits = 4) => {
  if (!Number.isFinite(v)) return 0;
  const m = 10 ** digits;
  const r = Math.round(v * m) / m;
  return r === 0 || !Number.isFinite(r) ? 0 : r;
};
// en dash, em dash, middle dot (built from char codes so this file stays clean for the repo punctuation check)
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0x00b7) + ']', 'g');
const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);

function safeNum(v, fallback = NaN) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function safeStr(v, fallback = '') {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return fallback;
}

function scrubText(v, maxLen = 160) {
  return safeStr(v, '').replace(AI_P, ',').trim().slice(0, maxLen);
}

const SEOUL_GU_NAME_SET = new Set([
  '종로구', '중구', '용산구', '성동구', '광진구', '동대문구', '중랑구', '성북구', '강북구', '도봉구',
  '노원구', '은평구', '서대문구', '마포구', '양천구', '강서구', '구로구', '금천구', '영등포구', '동작구',
  '관악구', '서초구', '강남구', '송파구', '강동구',
]);
const SEOUL_GU_CODE_SET = new Set([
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
  if (SEOUL_GU_NAME_SET.has(trimmed) || SEOUL_GU_CODE_SET.has(trimmed)) return true;
  if (
    trimmed.startsWith('서울/') ||
    trimmed.startsWith('서울 ') ||
    trimmed.startsWith('서울특별시/') ||
    trimmed.startsWith('서울특별시 ')
  ) {
    const suffix = trimmed.replace(/^서울(?:특별시)?[/\s]+/, '').trim();
    return Boolean(suffix) && (SEOUL_GU_NAME_SET.has(suffix) || SEOUL_GU_CODE_SET.has(suffix));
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
      out.push({ kind: item, event: '', seoulTarget: true });
      continue;
    }
    if (!item || typeof item !== 'object') continue;
    const kind = safeStr(item.kind);
    const event = safeStr(item.event);
    const seoulTarget = isSeoulTargetRegion(item.region);
    out.push({ kind, event, seoulTarget });
  }
  return out;
}

let cachedParams = null;

export function loadPsycheParams(filePath = DEFAULT_PSYCHE_PATH) {
  if (filePath === DEFAULT_PSYCHE_PATH && cachedParams) return cachedParams;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (parsed && parsed.b5 && parsed.beta && parsed.fit) {
      if (filePath === DEFAULT_PSYCHE_PATH) cachedParams = parsed;
      return parsed;
    }
  } catch {
    // Graceful fallback when psyche.json is missing or unreadable.
  }
  if (filePath === DEFAULT_PSYCHE_PATH) cachedParams = FALLBACK_PSYCHE_PARAMS;
  return FALLBACK_PSYCHE_PARAMS;
}

export function tieCount(ties) {
  if (!ties) return 0;
  if (typeof ties === 'number') return Math.max(0, ties | 0);
  if (ties instanceof Map) return ties.size;
  if (Array.isArray(ties)) return ties.length;
  if (typeof ties === 'object') return Object.keys(ties).length;
  return 0;
}

export function normalizeTies(ties, maxTies = MAX_TIES) {
  const out = {};
  if (!ties) return out;
  const limit = Math.max(0, Math.floor(safeNum(maxTies, MAX_TIES)));
  const entries = ties instanceof Map
    ? [...ties.entries()]
    : (typeof ties === 'object' && !Array.isArray(ties) ? Object.entries(ties) : []);
  const clean = [];
  for (const [k, v] of entries) {
    if (typeof k !== 'string' || k.length === 0 || DANGEROUS_KEYS.has(k)) continue;
    const n = safeNum(v, NaN);
    if (!Number.isFinite(n) || n <= 0) continue;
    clean.push([k, n]);
  }
  clean
    .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .forEach(([k, n]) => { out[k] = round(cl(n, 0, 1), 3); });
  return out;
}

export function parseWeather(weather) {
  if (!weather) return { rain: false, heat: false, dust: false, severe: false, label: '맑음' };
  if (typeof weather === 'string') {
    const clean = scrubText(weather, 64);
    const s = clean.toLowerCase();
    const rain = /rain|storm|typhoon|snow|비|폭우|태풍|눈/.test(s);
    const heat = /heat|hot|폭염|무더위/.test(s);
    const dust = /dust|smog|pm|미세먼지|황사/.test(s);
    const label = clean || (heat ? '폭염' : rain ? '비' : dust ? '미세먼지' : '맑음');
    return { rain, heat, dust, severe: rain || heat || dust, label };
  }
  if (typeof weather !== 'object') {
    return { rain: false, heat: false, dust: false, severe: false, label: '맑음' };
  }
  const rawKind = safeStr(weather.kind) || safeStr(weather.condition) || safeStr(weather.label) || safeStr(weather.state);
  const s = rawKind.toLowerCase();
  const feelsOrTemp = safeNum(weather.feelsC, safeNum(weather.tempC, NaN));
  const pm25 = safeNum(weather.pm25, NaN);
  const pm10 = safeNum(weather.pm10, NaN);
  const rain = Boolean(weather.rain || weather.snow || /rain|storm|typhoon|snow|비|폭우|태풍|눈/.test(s));
  const heat = Boolean(weather.heat || (Number.isFinite(feelsOrTemp) && feelsOrTemp >= 33) || /heat|hot|폭염|무더위/.test(s));
  const dust = Boolean(weather.dust || (Number.isFinite(pm25) && pm25 >= 36) || (Number.isFinite(pm10) && pm10 >= 81) || /dust|smog|pm|미세먼지|황사/.test(s));
  const label = scrubText(weather.label, 64) || (heat ? '폭염' : rain ? '비' : dust ? '미세먼지' : '맑음');
  return { rain, heat, dust, severe: rain || heat || dust, label };
}

function toPsycheInput(id, prof = {}) {
  const key = safeStr(id, 'unknown');
  const numId = typeof id === 'number' && Number.isFinite(id) ? (id >>> 0) : hashStr(key);
  const p = prof && typeof prof === 'object' ? prof : {};
  const age = cl(Math.round(safeNum(p.age, 35)), 18, 90);
  let sx = 0;
  if (p.sx !== undefined) sx = p.sx ? 1 : 0;
  else if (p.sex != null) sx = /여|female|^f$/i.test(safeStr(p.sex).trim()) ? 1 : 0;
  else sx = hashStr(key + ':sx') & 1;

  const job = safeStr(p.job, '');
  const emp = p.emp !== undefined
    ? Boolean(p.emp)
    : !(age < 20 || age >= 65 || /학생|어린이|은퇴|무직|구직|가사|주부/.test(job));

  const fzNum = safeNum(p.fz, NaN);
  const fz = Number.isFinite(fzNum) && fzNum > 0 ? cl(Math.round(fzNum), 1, 50) : (1 + (hashStr(key + ':fz') % 4));
  const ties = p.ties !== undefined ? tieCount(p.ties) : 2;
  const whNum = safeNum(p.workH, NaN);
  const workH = Number.isFinite(whNum) ? cl(whNum, 0, 168) : (emp ? 38 + (hashStr(key + ':wh') % 18) : 0);
  const chNum = safeNum(p.commH, NaN);
  const commH = Number.isFinite(chNum) ? cl(chNum, 0, 24) : (emp ? 0.4 + ((hashStr(key + ':ch') % 16) / 10) : 0);
  const incNum = safeNum(p.inc, NaN);
  const inc = Number.isFinite(incNum) && incNum > 0 ? cl(incNum, 0, 1e8) : 0;
  return { id: numId, age, sx, emp, fz, inc, workH, commH, ties };
}

export function computeMindPsyche(id, prof = {}, worldBrief = {}, opts = {}) {
  const P = opts.params || loadPsycheParams();
  const d = toPsycheInput(id, prof);
  const base = profile(P, d);
  const wb = worldBrief && typeof worldBrief === 'object' ? worldBrief : {};
  const gameDay = safeNum(wb.gameDay, safeNum(wb.day, 0)) | 0;
  const w = parseWeather(wb.weather);
  const weekend = wb.weekend !== undefined ? Boolean(wb.weekend) : ((Math.abs(gameDay) % 7) === 5 || (Math.abs(gameDay) % 7) === 6);
  const relief = Boolean(opts.relief || prof.relief);
  const friend = Boolean(opts.friend || prof.friend);
  const aff = today(P, base, d.id, {
    day: gameDay,
    rain: w.rain,
    heat: w.heat,
    dust: w.dust,
    weekend,
    relief,
    friend,
  });
  const [O, C, , A] = base.b5;
  return {
    b5: base.b5.map(v => round(v, 3)),
    ls: base.ls,
    lonely: base.lonely,
    iso: base.iso,
    stress: base.stress,
    src: base.src,
    jeong: base.jeong,
    nunchi: base.nunchi,
    pa: aff.pa,
    na: aff.na,
    mood: aff.mood,
    sit: aff.sit,
    traits: {
      openness: round(sig(O), 3),
      agreeableness: round(sig(A), 3),
      conscientiousness: round(sig(C), 3),
    },
    estimated: true,
  };
}

export function initMindOpinions(id, age = 35, traits = {}) {
  const key = safeStr(id, 'unknown');
  const tr = traits && typeof traits === 'object' ? traits : {};
  const agent = {
    age: cl(safeNum(age, 35), 18, 90),
    traits: {
      openness: cl(safeNum(tr.openness, 0.5), 0, 1),
      agreeableness: cl(safeNum(tr.agreeableness, 0.5), 0, 1),
      conscientiousness: cl(safeNum(tr.conscientiousness, 0.5), 0, 1),
    },
  };
  const out = {};
  for (const topic of SOCIAL_TOPICS) {
    const r = () => (hashStr(`${key}:op:${topic.id}`) + 0.5) / 4294967296;
    out[topic.id] = initialOpinion(agent, topic, r);
  }
  Object.defineProperty(out, 'estimated', { value: true, enumerable: false, configurable: true });
  return out;
}

export function plainOpinions(opinions) {
  const out = {};
  if (!opinions || typeof opinions !== 'object') return out;
  for (const k of TOPIC_IDS) {
    const n = safeNum(opinions[k], NaN);
    if (Number.isFinite(n)) out[k] = round(cl(n, -1, 1), 4);
  }
  return out;
}

function inferNewsTopic(text, explicit) {
  if (typeof explicit === 'string' && TOPIC_IDS.includes(explicit)) return explicit;
  const s = safeStr(text, '').toLowerCase();
  if (/세금|증세|감세|복지|세율|예산|물가|금리|tax|cpi|inflation/.test(s)) return 'tax';
  if (/일자리|고용|실업|채용|임금|취업|job|unemploy|wage/.test(s)) return 'jobs';
  if (/재택|유연근무|출근|근무|wfh|remote/.test(s)) return 'wfh';
  if (/재개발|재건축|아파트|주택|전세|부동산|redevelop|housing/.test(s)) return 'redevelop';
  if (/자전거|도로|교통|버스|지하철|bike|transit|traffic/.test(s)) return 'bike';
  return 'local';
}

function inferNewsBias(text, explicit) {
  const ex = safeNum(explicit, NaN);
  if (Number.isFinite(ex)) return cl(ex, -1, 1);
  const s = safeStr(text, '').toLowerCase();
  if (/확대|지원|개선|호조|상승|증가|개통|인하|활성|boost|expand|support|relief/.test(s)) return 0.35;
  if (/급등|우려|감소|침체|부담|축소|파업|위기|폭염|폭우|surge|drop|crisis|cut|burden/.test(s)) return -0.35;
  return 0.15;
}

function normalizeNewsItem(raw, fallbackDay = 0) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const text = scrubText(raw, 160);
    if (!text) return null;
    const id = 'txt:' + hashStr(text).toString(36);
    return {
      id,
      text,
      en: '',
      topic: inferNewsTopic(text),
      bias: inferNewsBias(text),
      salience: 5,
      region: '',
      gameDay: fallbackDay,
    };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rawText = safeStr(raw.text) || safeStr(raw.ko) || safeStr(raw.title) || safeStr(raw.headline);
  const text = scrubText(rawText, 160);
  if (!text) return null;
  const idRaw = scrubText(raw.id, 64);
  const id = idRaw || ('txt:' + hashStr(text).toString(36));
  const en = scrubText(raw.en, 160);
  const salienceNum = safeNum(raw.salience, safeNum(raw.importance, 5));
  const gameDayNum = safeNum(raw.gameDay, fallbackDay);
  return {
    id,
    text,
    en,
    topic: inferNewsTopic(text + ' ' + en, raw.topic),
    bias: inferNewsBias(text + ' ' + en, raw.bias),
    salience: cl(salienceNum, 1, 10),
    region: scrubText(raw.region, 64),
    gameDay: gameDayNum | 0,
  };
}

export function normalizeWorldBrief(brief = {}) {
  const b = brief && typeof brief === 'object' && !Array.isArray(brief) ? brief : {};
  const gameDay = safeNum(b.gameDay, safeNum(b.day, 0)) | 0;
  const weekNum = safeNum(b.week, NaN);
  const week = Number.isFinite(weekNum) ? (weekNum | 0) : Math.floor(gameDay / 7);
  const weather = parseWeather(b.weather);
  const topNewsKo = scrubText(b.topNewsKo, 160);
  const topNewsEn = scrubText(b.topNewsEn, 160);
  const cpiNum = safeNum(b.cpiYoY, NaN);
  const cpiYoY = Number.isFinite(cpiNum) ? cpiNum : null;
  const unempNum = safeNum(b.unemployment, NaN);
  const unemployment = Number.isFinite(unempNum) ? unempNum : null;
  const seoulSatNum = safeNum(b.seoulSat, NaN);
  const seoulSat = Number.isFinite(seoulSatNum) ? seoulSatNum : null;
  const nationSatNum = safeNum(b.nationSat, NaN);
  const nationSat = Number.isFinite(nationSatNum) ? nationSatNum : null;

  const rawNews = Array.isArray(b.news) ? b.news : [];
  const news = [];
  const localSeen = new Set();
  for (const item of rawNews) {
    const n = normalizeNewsItem(item, gameDay);
    if (!n) continue;
    const dedupKey = n.id + '|' + hashStr(n.text);
    if (localSeen.has(dedupKey)) continue;
    localSeen.add(dedupKey);
    news.push(n);
  }
  if (topNewsKo && !news.some(n => n.text === topNewsKo)) {
    const topId = scrubText(b.topNewsId, 64) || ('top:' + hashStr(topNewsKo).toString(36));
    news.unshift({
      id: topId,
      text: topNewsKo,
      en: topNewsEn,
      topic: inferNewsTopic(topNewsKo + ' ' + topNewsEn, b.topNewsTopic),
      bias: inferNewsBias(topNewsKo + ' ' + topNewsEn, b.topNewsBias),
      salience: 6,
      region: '',
      gameDay,
    });
  }

  const rawActivePolicies = b.activePolicies && typeof b.activePolicies === 'object' && !Array.isArray(b.activePolicies)
    ? b.activePolicies
    : null;
  const rawSeoulPol = rawActivePolicies?.seoul && typeof rawActivePolicies.seoul === 'object' ? rawActivePolicies.seoul : null;
  const rawNationPol = rawActivePolicies?.nation && typeof rawActivePolicies.nation === 'object' ? rawActivePolicies.nation : null;
  const wfhVal = safeNum(rawSeoulPol?.wfh, safeNum(b.wfh, NaN));
  const activePolicies = rawActivePolicies || Number.isFinite(wfhVal)
    ? {
        seoul: {
          wfh: Number.isFinite(wfhVal) ? cl(wfhVal, 0, 1) : 0.1,
          fare: cl(safeNum(rawSeoulPol?.fare, 1.0), 0.5, 2.0),
          housing: rawSeoulPol?.housing ? 1 : 0,
        },
        nation: {
          local: cl(safeNum(rawNationPol?.local, 0), -0.2, 0.2),
          balance: cl(safeNum(rawNationPol?.balance, 0.3), 0, 1),
        },
      }
    : null;

  const capturedShocks = captureShockEntries(b.shocks, true);
  const capturedActiveShocks = captureShockEntries(b.activeShocks, true);
  const capturedOverrides = captureShockEntries(b.scheduleOverrides, false);
  const hasShockKind = (entries, kind) => {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.seoulTarget) continue;
      if (e.kind === kind || e.event === kind) return true;
    }
    return false;
  };
  const briefEvent = safeStr(b.event);
  const combinedNewsText = topNewsKo + ' ' + topNewsEn;
  const transitStrike = Boolean(
    b.transitStrike ||
    b.transit_strike ||
    briefEvent === 'transit_strike' ||
    hasShockKind(capturedShocks, 'transit_strike') ||
    hasShockKind(capturedActiveShocks, 'transit_strike') ||
    hasShockKind(capturedOverrides, 'transit_strike') ||
    /대중교통.*파업|대중교통.*차질|transit_strike|transit disruption/i.test(combinedNewsText),
  );
  const heatwave = Boolean(
    weather.heat ||
    b.heatwave ||
    briefEvent === 'heatwave' ||
    hasShockKind(capturedShocks, 'heatwave') ||
    hasShockKind(capturedActiveShocks, 'heatwave') ||
    hasShockKind(capturedOverrides, 'heatwave') ||
    /폭염|무더위|heatwave/i.test(combinedNewsText),
  );
  const rawCeCandidate = b.climateEnergy;
  const rawCe = rawCeCandidate && typeof rawCeCandidate === 'object' && !Array.isArray(rawCeCandidate)
    ? rawCeCandidate
    : null;
  let climateEnergy = null;
  if (rawCe) {
    const pm25Raw = safeNum(rawCe.pm25UgM3, safeNum(rawCe.seoulPm25UgM3, NaN));
    const uhiRaw = safeNum(rawCe.uhiMeanAnomalyC, NaN);
    const outModRaw = safeNum(rawCe.outdoorActivityModifier, NaN);
    const outModPctRaw = safeNum(rawCe.outdoorModerationPct, NaN);
    const peakGwRaw = safeNum(rawCe.peakLoadGw, NaN);
    const resPctRaw = safeNum(rawCe.reserveMarginPct, NaN);
    const rawBandKo = rawCe.pm25BandKo;
    const rawBandEn = rawCe.pm25BandEn;
    const rawResStatus = rawCe.reserveStatus;
    const rawAirAlert = rawCe.airQualityAlertActive;
    const rawWarnActive = rawCe.warningActive;
    const rawAlertActive = rawCe.alertActive;
    climateEnergy = {
      ...(Number.isFinite(uhiRaw) ? { uhiMeanAnomalyC: round(cl(uhiRaw, -2, 9), 3) } : {}),
      ...(Number.isFinite(pm25Raw) ? { pm25UgM3: round(cl(pm25Raw, 0, 300), 2) } : {}),
      ...(typeof rawBandKo === 'string' ? { pm25BandKo: scrubText(rawBandKo, 16) } : {}),
      ...(typeof rawBandEn === 'string' ? { pm25BandEn: scrubText(rawBandEn, 16) } : {}),
      ...(Number.isFinite(outModRaw) ? { outdoorActivityModifier: round(cl(outModRaw, 0.5, 1.0), 4) } : {}),
      ...(Number.isFinite(outModPctRaw) ? { outdoorModerationPct: round(cl(outModPctRaw, 0, 50), 2) } : {}),
      airQualityAlertActive: Boolean(rawAirAlert || (Number.isFinite(pm25Raw) && pm25Raw > 35)),
      ...(Number.isFinite(peakGwRaw) ? { peakLoadGw: round(cl(peakGwRaw, 10, 200), 2) } : {}),
      ...(Number.isFinite(resPctRaw) ? { reserveMarginPct: round(cl(resPctRaw, -20, 100), 2) } : {}),
      ...(typeof rawResStatus === 'string' ? { reserveStatus: scrubText(rawResStatus, 16) } : {}),
      warningActive: Boolean(rawWarnActive),
      alertActive: Boolean(rawAlertActive),
    };
  }

  const rawHcCandidate = b.housingCredit;
  const rawHc = rawHcCandidate && typeof rawHcCandidate === 'object' && !Array.isArray(rawHcCandidate)
    ? rawHcCandidate
    : null;
  let housingCredit = null;
  if (rawHc) {
    const jIdx = safeNum(rawHc.seoulJeonseIdx, NaN);
    const wIdx = safeNum(rawHc.seoulWolseIdx, NaN);
    const divPp = safeNum(rawHc.seoulDivergencePp, NaN);
    const convPct = safeNum(rawHc.seoulConversionRatePct, NaN);
    const wShare = safeNum(rawHc.seoulWolseSharePct, NaN);
    const dsrPct = safeNum(rawHc.seoulDsrStressPct, NaN);
    const yRir = safeNum(rawHc.seoulYouthRirPct, NaN);
    const natDsr = safeNum(rawHc.nationDsrStressPct, NaN);
    const rawRateStress = rawHc.rateHikeStressActive;
    housingCredit = {
      ...(Number.isFinite(jIdx) ? { seoulJeonseIdx: round(cl(jIdx, 40, 220), 2) } : {}),
      ...(Number.isFinite(wIdx) ? { seoulWolseIdx: round(cl(wIdx, 40, 220), 2) } : {}),
      ...(Number.isFinite(divPp) ? { seoulDivergencePp: round(cl(divPp, -60, 60), 2) } : {}),
      ...(Number.isFinite(convPct) ? { seoulConversionRatePct: round(cl(convPct, 0, 20), 2) } : {}),
      ...(Number.isFinite(wShare) ? { seoulWolseSharePct: round(cl(wShare, 0, 100), 2) } : {}),
      ...(Number.isFinite(dsrPct) ? { seoulDsrStressPct: round(cl(dsrPct, 0, 100), 2) } : {}),
      ...(Number.isFinite(yRir) ? { seoulYouthRirPct: round(cl(yRir, 0, 100), 2) } : {}),
      ...(Number.isFinite(natDsr) ? { nationDsrStressPct: round(cl(natDsr, 0, 100), 2) } : {}),
      rateHikeStressActive: Boolean(rawRateStress),
    };
  }

  const rawTlCandidate = b.transitLogistics;
  const rawTl = rawTlCandidate && typeof rawTlCandidate === 'object' && !Array.isArray(rawTlCandidate)
    ? rawTlCandidate
    : null;
  let transitLogistics = null;
  if (rawTl) {
    const subCrowd = safeNum(rawTl.peakSubwayCrowdingPct, NaN);
    const busCrowd = safeNum(rawTl.busCrowdingPct, NaN);
    const delayMin = safeNum(rawTl.transitDelayMin, NaN);
    const rawCrowdLvl = rawTl.crowdingLevel;
    const portIdx = safeNum(rawTl.portThroughputIndex, NaN);
    const ktxRel = safeNum(rawTl.ktxReliabilityPct, NaN);
    const resilIdx = safeNum(rawTl.resilienceIndex, NaN);
    const rawLogAlert = rawTl.logisticsAlertLevel;
    const rawPortDisrupt = rawTl.portDisruptionActive;
    transitLogistics = {
      ...(Number.isFinite(subCrowd) ? { peakSubwayCrowdingPct: round(cl(subCrowd, 0, 300), 2) } : {}),
      ...(Number.isFinite(busCrowd) ? { busCrowdingPct: round(cl(busCrowd, 0, 300), 2) } : {}),
      ...(Number.isFinite(delayMin) ? { transitDelayMin: round(cl(delayMin, 0, 180), 2) } : {}),
      ...(typeof rawCrowdLvl === 'string' ? { crowdingLevel: scrubText(rawCrowdLvl, 24) } : {}),
      ...(Number.isFinite(portIdx) ? { portThroughputIndex: round(cl(portIdx, 0, 200), 2) } : {}),
      ...(Number.isFinite(ktxRel) ? { ktxReliabilityPct: round(cl(ktxRel, 0, 100), 2) } : {}),
      ...(Number.isFinite(resilIdx) ? { resilienceIndex: round(cl(resilIdx, 0, 100), 2) } : {}),
      ...(typeof rawLogAlert === 'string' ? { logisticsAlertLevel: scrubText(rawLogAlert, 24) } : {}),
      portDisruptionActive: Boolean(rawPortDisrupt),
    };
  }

  const fineDust = Boolean(
    weather.dust ||
    climateEnergy?.airQualityAlertActive ||
    (climateEnergy && Number.isFinite(climateEnergy.pm25UgM3) && climateEnergy.pm25UgM3 > 35) ||
    briefEvent === 'fine_dust' ||
    hasShockKind(capturedShocks, 'fine_dust') ||
    hasShockKind(capturedActiveShocks, 'fine_dust') ||
    hasShockKind(capturedOverrides, 'fine_dust') ||
    /미세먼지.*나쁨|초미세먼지|비상저감조치|fine_dust|fine dust/i.test(combinedNewsText),
  );
  if (fineDust) {
    weather.dust = true;
    weather.severe = true;
    if (weather.label === '맑음') weather.label = '미세먼지';
  }

  const activeShocks = [];
  if (heatwave) activeShocks.push('heatwave');
  if (transitStrike) activeShocks.push('transit_strike');
  if (fineDust) activeShocks.push('fine_dust');
  if (
    weather.rain ||
    weather.dust ||
    briefEvent === 'weather' ||
    hasShockKind(capturedShocks, 'weather') ||
    hasShockKind(capturedActiveShocks, 'weather') ||
    hasShockKind(capturedOverrides, 'weather')
  ) {
    activeShocks.push('weather');
  }
  for (const kind of ['inflation_shock', 'festival', 'cold_wave']) {
    if (
      briefEvent === kind ||
      hasShockKind(capturedShocks, kind) ||
      hasShockKind(capturedActiveShocks, kind) ||
      hasShockKind(capturedOverrides, kind)
    ) {
      activeShocks.push(kind);
    }
  }

  return {
    gameDay,
    week,
    weekend: b.weekend !== undefined ? Boolean(b.weekend) : ((Math.abs(gameDay) % 7) === 5 || (Math.abs(gameDay) % 7) === 6),
    weather,
    topNewsKo: topNewsKo || (news[0]?.text || ''),
    topNewsEn: topNewsEn || (news[0]?.en || ''),
    cpiYoY,
    unemployment,
    seoulSat,
    nationSat,
    ...(activePolicies ? { activePolicies } : {}),
    ...(climateEnergy ? { climateEnergy } : {}),
    ...(housingCredit ? { housingCredit } : {}),
    ...(transitLogistics ? { transitLogistics } : {}),
    transitStrike,
    heatwave,
    activeShocks,
    news,
  };
}

function computeMacroStress(brief) {
  let stress = 0;
  if (brief.cpiYoY != null && brief.cpiYoY > 2.5) stress += cl((brief.cpiYoY - 2.5) * 0.12, 0, 0.45);
  if (brief.unemployment != null && brief.unemployment > 3.5) stress += cl((brief.unemployment - 3.5) * 0.14, 0, 0.45);
  if (brief.weather?.heat) stress += 0.15;
  if (brief.weather?.rain) stress += 0.1;
  if (brief.weather?.dust) stress += 0.1;
  const sat = brief.nationSat ?? brief.seoulSat;
  if (sat != null) stress += cl((6.2 - sat) * 0.08, -0.2, 0.3);
  return round(cl(stress, -0.3, 1.0), 4);
}

function mindList(mindsMap) {
  if (!mindsMap) return [];
  if (mindsMap instanceof Map) return [...mindsMap.values()];
  if (Array.isArray(mindsMap)) return mindsMap;
  if (typeof mindsMap === 'object') return Object.values(mindsMap);
  return [];
}

function ensureMindSocialState(m, worldBrief = null) {
  if (!m.p) m.p = { age: 35, job: '' };
  if (!m.ties || typeof m.ties !== 'object' || Array.isArray(m.ties) || m.ties instanceof Map) {
    m.ties = normalizeTies(m.ties);
  }
  if (!Array.isArray(m.knownNews)) m.knownNews = [];
  if (!m.psyche) {
    const relief = m.socialReliefDay != null && worldBrief && m.socialReliefDay === worldBrief.gameDay;
    m.psyche = computeMindPsyche(m.id, { ...m.p, ties: m.ties }, worldBrief || {}, { relief });
  }
  if (!m.opinions || typeof m.opinions !== 'object') {
    m.opinions = initMindOpinions(m.id, m.p.age, m.psyche.traits);
  } else {
    for (const k of TOPIC_IDS) {
      if (!Number.isFinite(safeNum(m.opinions[k], NaN))) {
        const init = initMindOpinions(m.id, m.p.age, m.psyche.traits);
        m.opinions[k] = init[k];
      }
    }
  }
  ensureBehavioralHistory(m, null, worldBrief);
  return m;
}

function rememberNews(m, item) {
  if (!Array.isArray(m.knownNews)) m.knownNews = [];
  if (m.knownNews.some(x => x.id === item.id || x.text === item.text)) return false;
  m.knownNews.push({
    id: item.id,
    text: item.text,
    topic: item.topic,
    bias: item.bias,
    t: item.t ?? 0,
  });
  if (m.knownNews.length > MAX_KNOWN_NEWS) {
    m.knownNews.splice(0, m.knownNews.length - MAX_KNOWN_NEWS);
  }
  return true;
}

function selectBoundedRecipients(minds, maxRecipients, salt) {
  if (minds.length <= maxRecipients) return minds;
  return minds
    .slice()
    .sort((a, b) => (hashStr(`${salt}:${a.id}`) - hashStr(`${salt}:${b.id}`)) || String(a.id).localeCompare(String(b.id)))
    .slice(0, maxRecipients);
}

export function ingestWorldBrief(mindsMap, brief, state = {}) {
  const norm = normalizeWorldBrief(brief);
  if (!(state.seenNews instanceof Set)) {
    state.seenNews = new Set(Array.isArray(state.seenNews) ? state.seenNews : []);
  }
  const maxRecipients = Math.max(1, Math.floor(safeNum(state.maxRecipients, 256)));
  const seen = state.seenNews;
  const freshNews = [];

  const sortedCandidates = norm.news
    .slice()
    .sort((a, b) => (b.salience - a.salience) || a.id.localeCompare(b.id));

  for (const item of sortedCandidates) {
    const idKey = 'id:' + item.id;
    const textKey = 'txt:' + hashStr(item.text).toString(36);
    if (seen.has(idKey) || seen.has(textKey)) continue;
    seen.add(idKey);
    seen.add(textKey);
    while (seen.size > MAX_SEEN_NEWS) {
      seen.delete(seen.values().next().value);
    }
    freshNews.push(item);
    if (freshNews.length >= 5) break;
  }

  const minds = mindList(mindsMap);
  const affected = new Set();
  const macroStress = computeMacroStress(norm);
  const prevStress = Number.isFinite(state.lastMacroStress) ? state.lastMacroStress : 0;
  const hasPrev = state.lastBrief != null;
  const stressDelta = hasPrev ? (macroStress - prevStress) : macroStress;
  const moodShift = Math.abs(stressDelta) >= 0.02 ? cl(-0.14 * stressDelta, -0.18, 0.14) : 0;
  const briefT = norm.gameDay * 24;
  let behavioralEventsAdded = 0;

  const hasBehavioralSignal = Boolean(
    freshNews.length ||
    moodShift !== 0 ||
    norm.cpiYoY >= 2.8 ||
    norm.activeShocks.includes('inflation_shock') ||
    norm.housingCredit?.rateHikeStressActive ||
    (norm.housingCredit && Number.isFinite(norm.housingCredit.seoulWolseSharePct) && norm.housingCredit.seoulWolseSharePct >= 56) ||
    (norm.housingCredit && Number.isFinite(norm.housingCredit.seoulYouthRirPct) && norm.housingCredit.seoulYouthRirPct >= 26),
  );

  if (minds.length && hasBehavioralSignal) {
    const recipients = selectBoundedRecipients(minds, maxRecipients, `brief:${norm.gameDay}:${norm.week}`);
    for (const m of recipients) {
      ensureMindSocialState(m, norm);
      if (moodShift !== 0) {
        m.mood = round(cl((m.mood || 0) + moodShift, -1, 1), 4);
        affected.add(m.id);
      }
      for (const item of freshNews) {
        const mindRegion = safeStr(m.p?.region);
        if (item.region && mindRegion && !mindRegion.includes(item.region) && item.salience < 6) continue;
        if (!rememberNews(m, { ...item, t: briefT })) continue;
        if (m.mem && typeof m.mem.add === 'function') {
          const imp = cl(Math.round(item.salience), 3, 7);
          m.mem.add(briefT, `뉴스에서 "${item.text.slice(0, 110)}" 소식을 보았다`, 'media', ['media'], imp);
        }
        const topic = item.topic;
        if (topic && Number.isFinite(m.opinions[topic])) {
          const pulled = mediaPull(m.opinions[topic], item.bias, m.psyche.traits, { eps: 0.65, muMedia: 0.12 });
          m.opinions[topic] = round(pulled, 4);
        }
        affected.add(m.id);
      }
      const bhRes = recordBriefBehavioralEvents(m, norm, briefT, freshNews);
      behavioralEventsAdded += bhRes.added || 0;
    }
  }

  state.lastBrief = norm;
  state.lastMacroStress = macroStress;

  return {
    injectedNews: freshNews.length,
    affectedMinds: affected.size,
    behavioralEventsAdded,
    brief: norm,
    estimated: true,
  };
}

function addMutualTie(a, b, ab, ba) {
  a.ties = normalizeTies(a.ties);
  b.ties = normalizeTies(b.ties);
  const aid = safeStr(a.id);
  const bid = safeStr(b.id);
  if (bid && !DANGEROUS_KEYS.has(bid)) {
    const cur = Object.hasOwn(a.ties, bid) ? a.ties[bid] : 0;
    a.ties[bid] = ab?.trust ?? round(cl(cur + 0.15, 0, 1), 3);
    if (ab?.avoiding || !a.ties[bid]) delete a.ties[bid];
  }
  if (aid && !DANGEROUS_KEYS.has(aid)) {
    const cur = Object.hasOwn(b.ties, aid) ? b.ties[aid] : 0;
    b.ties[aid] = ba?.trust ?? round(cl(cur + 0.15, 0, 1), 3);
    if (ba?.avoiding || !b.ties[aid]) delete b.ties[aid];
  }
  if (Object.keys(a.ties).length > MAX_TIES) a.ties = normalizeTies(a.ties, MAX_TIES);
  if (Object.keys(b.ties).length > MAX_TIES) b.ties = normalizeTies(b.ties, MAX_TIES);
}

function localityKey(m) {
  const p = m.p || {};
  const loc = safeStr(p.tile) || safeStr(p.place) || safeStr(p.region) || safeStr(p.home) || 'global';
  const act = safeStr(p.activity) || 'out';
  return `${loc}|${act}`;
}

function regionKey(m) {
  const p = m?.p && typeof m.p === 'object' ? m.p : {};
  const raw = scrubText(safeStr(p.region) || safeStr(p.home) || safeStr(p.place), 80);
  if (!raw || DANGEROUS_KEYS.has(raw)) return 'unknown';
  return raw;
}

function trySpreadNews(src, dst, t, seed) {
  if (!Array.isArray(src.knownNews) || !src.knownNews.length) return false;
  const knownIds = new Set((dst.knownNews || []).map(x => x.id));
  const knownTexts = new Set((dst.knownNews || []).map(x => x.text));
  const candidate = src.knownNews.slice().reverse().find(item => !knownIds.has(item.id) && !knownTexts.has(item.text));
  if (!candidate) return false;

  const tieStr = (src.ties && Object.hasOwn(src.ties, dst.id) ? src.ties[dst.id] : 0) || 0.15;
  const prob = cl(0.55 + 0.3 * tieStr, 0.4, 0.95);
  const u = (hashStr(`spread:${seed}:${Math.floor(t * 10)}:${src.id}:${dst.id}:${candidate.id}`) + 0.5) / 4294967296;
  if (u > prob) return false;

  rememberNews(dst, { ...candidate, t });
  if (dst.mem && typeof dst.mem.add === 'function') {
    dst.mem.add(t, `근처 이웃에게 "${candidate.text.slice(0, 100)}" 소식을 들었다`, 'news', [src.id], 4);
  }
  if (candidate.topic && Number.isFinite(dst.opinions?.[candidate.topic])) {
    const pulled = mediaPull(dst.opinions[candidate.topic], candidate.bias, dst.psyche.traits, { eps: 0.65, muMedia: 0.06 });
    dst.opinions[candidate.topic] = round(pulled, 4);
  }
  return true;
}

function emptyLayerCounts() {
  return { household: 0, work: 0, school: 0, community: 0, transit: 0 };
}

function isStudentMind(m, d) {
  const job = safeStr(m?.p?.job, '');
  return d.age < 25 || /학생|대학생|교사|교수|student|teacher/i.test(job);
}

export function classifyContactLayer(a, b, seed = 1, t = 0) {
  const pa = a?.p && typeof a.p === 'object' ? a.p : {};
  const pb = b?.p && typeof b.p === 'object' ? b.p : {};
  const da = toPsycheInput(a?.id ?? 'a', pa);
  const db = toPsycheInput(b?.id ?? 'b', pb);
  const actA = safeStr(pa.activity, '').toLowerCase();
  const actB = safeStr(pb.activity, '').toLowerCase();
  const aid = safeStr(a?.id, 'a');
  const bid = safeStr(b?.id, 'b');
  const pairKey = aid <= bid ? `${aid}:${bid}` : `${bid}:${aid}`;
  const u = (hashStr(`layer:${safeStr(seed, '1')}:${Math.floor(safeNum(t, 0) * 10)}:${pairKey}`) + 0.5) / 4294967296;

  if (actA === 'transit' || actB === 'transit') return 'transit';
  if (actA === 'school' || actB === 'school') return 'school';
  if (actA === 'home' && actB === 'home') return 'household';
  if (actA === 'work' && actB === 'work') return 'work';

  const sameHome = Boolean(safeStr(pa.home) && safeStr(pa.home) === safeStr(pb.home));
  const tieStrength = Math.max(
    safeNum(a?.ties && Object.hasOwn(a.ties, bid) ? a.ties[bid] : 0, 0),
    safeNum(b?.ties && Object.hasOwn(b.ties, aid) ? b.ties[aid] : 0, 0),
  );
  const studentPair = isStudentMind(a, da) || isStudentMind(b, db);
  const workerPair = da.emp && db.emp;
  const commuterPair = da.commH >= 0.8 || db.commH >= 0.8;

  const w = {
    household: TARGET_LAYER_MAP.household * (sameHome ? 1.5 : 1.0) * (tieStrength >= 0.4 ? 1.35 : 0.9) * ((da.fz + db.fz) >= 5 ? 1.2 : 0.85),
    work: TARGET_LAYER_MAP.work * (workerPair ? 1.35 : (da.emp || db.emp ? 0.75 : 0.18)),
    school: TARGET_LAYER_MAP.school * (studentPair ? 2.1 : 0.2),
    community: TARGET_LAYER_MAP.community * (actA === 'out' || actB === 'out' ? 1.4 : 1.0),
    transit: TARGET_LAYER_MAP.transit * (commuterPair ? 1.45 : 0.5),
  };

  let total = 0;
  for (const l of CONTACT_LAYERS) total += w[l];
  if (total <= 0) return 'community';

  let acc = 0;
  for (const l of CONTACT_LAYERS) {
    acc += w[l] / total;
    if (u <= acc) return l;
  }
  return 'community';
}

export function estimateDailyContacts(mindsMap, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const wbRaw = o.worldBrief && typeof o.worldBrief === 'object' ? o.worldBrief : null;
  const cal = o.calibration && typeof o.calibration === 'object' ? o.calibration : null;
  const rawLayerCounts = o.layerCounts && typeof o.layerCounts === 'object' ? o.layerCounts : null;

  const roundEncountersByLayer = emptyLayerCounts();
  let roundPairsTotal = 0;
  if (rawLayerCounts) {
    for (const l of CONTACT_LAYERS) {
      const c = Math.floor(cl(safeNum(Object.hasOwn(rawLayerCounts, l) ? rawLayerCounts[l] : 0, 0), 0, 1e9));
      roundEncountersByLayer[l] = c;
      roundPairsTotal += c;
    }
  }

  const contactScale = cl(safeNum(cal?.contactScale, 1.0), 0.5, 1.5);
  const rawLayerScales = cal?.contactLayerScales && typeof cal.contactLayerScales === 'object' ? cal.contactLayerScales : {};
  const layerScales = {};
  for (const l of CONTACT_LAYERS) {
    layerScales[l] = cl(safeNum(Object.hasOwn(rawLayerScales, l) ? rawLayerScales[l] : 1.0, 1.0), 0.6, 1.5);
  }

  const minds = mindList(mindsMap);
  const n = minds.length;
  if (!n) {
    return {
      sampleCount: 0,
      totalPerDay: 0,
      rawLayerSum: 0,
      overlapRatio: round(TARGET_OVERLAP_RATIO, 4),
      byLayer: emptyLayerCounts(),
      layerShares: emptyLayerCounts(),
      targetLayerShares: { ...TARGET_LAYER_SHARES },
      tvdVsTargetShares: 0,
      roundEncountersByLayer,
      appliedScale: {
        contactScale: round(contactScale, 4),
        contactLayerScales: Object.fromEntries(CONTACT_LAYERS.map(l => [l, round(layerScales[l], 4)])),
      },
      measuredTotalRef: {
        value: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
        measured: true,
        period: SON_2025_CONTACT_TARGETS.period,
        source: SON_2025_CONTACT_TARGETS.source,
      },
      layerTargetsRef: {
        byLayer: { ...TARGET_LAYER_MAP },
        measured: false,
        source: SON_2025_CONTACT_TARGETS.layerTargetsSource,
      },
      estimated: true,
    };
  }

  // Extract policy and shock modifiers cleanly from raw or normalized worldBrief.
  const wfh = cl(
    safeNum(wbRaw?.activePolicies?.seoul?.wfh, safeNum(wbRaw?.wfh, 0.1)),
    0,
    0.9,
  );
  const wfhDelta = wfh - 0.1;
  const wfhWorkMult = cl(1 - 0.65 * wfhDelta, 0.35, 1.15);
  const wfhTransitMult = cl(1 - 0.80 * wfhDelta, 0.25, 1.15);
  const wfhHomeMult = cl(1 + 0.12 * wfhDelta, 0.95, 1.15);

  const weather = parseWeather(wbRaw?.weather);
  const rawCeContact = wbRaw && typeof wbRaw === 'object' ? wbRaw.climateEnergy : null;
  const outdoorMod = cl(
    safeNum(rawCeContact && typeof rawCeContact === 'object' && !Array.isArray(rawCeContact) ? rawCeContact.outdoorActivityModifier : 1.0, 1.0),
    0.5,
    1.0,
  );
  const weatherCommMult = (weather.severe ? 0.84 : 1.0) * outdoorMod;
  const weatherTransitMult = weather.severe ? 0.88 : 1.0;

  const hasStrikeInList = list => {
    if (!Array.isArray(list)) return false;
    const maxLen = Math.min(list.length, 256);
    for (let i = 0; i < maxLen; i++) {
      if (!Object.hasOwn(list, i)) continue;
      const s = list[i];
      if (!s || typeof s !== 'object') continue;
      const k = safeStr(s.kind);
      const e = safeStr(s.event);
      if ((k === 'transit_strike' || e === 'transit_strike') && isSeoulTargetRegion(s.region)) {
        return true;
      }
    }
    return false;
  };
  const transitStrike = Boolean(
    wbRaw?.transitStrike ||
    wbRaw?.transit_strike ||
    safeStr(wbRaw?.event) === 'transit_strike' ||
    hasStrikeInList(wbRaw?.shocks) ||
    hasStrikeInList(wbRaw?.activeShocks) ||
    hasStrikeInList(wbRaw?.scheduleOverrides),
  );
  const strikeTransitMult = transitStrike ? 0.52 : 1.0;
  const strikeCommMult = transitStrike ? 0.86 : 1.0;
  const strikeWorkMult = transitStrike ? 0.90 : 1.0;
  const weekend = Boolean(wbRaw?.weekend);
  const weekendWorkMult = weekend ? 0.72 : 1.0;
  const weekendCommMult = weekend ? 1.16 : 1.0;
  const weekendHomeMult = weekend ? 1.08 : 1.0;

  const sums = emptyLayerCounts();
  const observedMindTotals = emptyLayerCounts();
  let observedMindSum = 0;

  for (const m of minds) {
    const p = m?.p && typeof m.p === 'object' ? m.p : {};
    const d = toPsycheInput(m?.id ?? 'unknown', p);
    const student = isStudentMind(m, d);
    const openness = safeNum(m?.psyche?.traits?.openness, 0.5);
    const ties = Math.min(8, tieCount(m?.ties ?? d.ties));

    const hh = ((d.fz - 1) * 0.92 + 0.34) * wfhHomeMult * weekendHomeMult;
    const wk = (d.emp ? (0.45 + 2.15 * cl(d.workH / 46.5, 0.2, 1.6)) : 0.18) * wfhWorkMult * strikeWorkMult * weekendWorkMult;
    const sc = student ? (d.age < 25 ? 2.05 : 1.75) : 0.12;
    const cm = (0.78 + 0.14 * ties + 0.12 * openness) * weatherCommMult * strikeCommMult * weekendCommMult;
    const tr = (d.commH > 0 ? (0.05 + 0.18 * cl(d.commH, 0, 2.5)) : 0.035) * wfhTransitMult * strikeTransitMult * weatherTransitMult;

    sums.household += hh;
    sums.work += wk;
    sums.school += sc;
    sums.community += cm;
    sums.transit += tr;

    if (m?.contactsByLayer && typeof m.contactsByLayer === 'object') {
      for (const l of CONTACT_LAYERS) {
        const v = cl(safeNum(Object.hasOwn(m.contactsByLayer, l) ? m.contactsByLayer[l] : 0, 0), 0, 1e9);
        observedMindTotals[l] += v;
        observedMindSum += v;
      }
    }
  }

  const baseByLayer = {};
  let baseSum = 0;
  for (const l of CONTACT_LAYERS) {
    baseByLayer[l] = sums[l] / n;
    baseSum += baseByLayer[l];
  }

  // Gently blend observed encounter layer shares (weight <= 0.12) so real social rounds shift layer composition.
  const obsMix = roundPairsTotal >= 4 ? roundEncountersByLayer : (observedMindSum >= 8 ? observedMindTotals : null);
  const obsTotal = roundPairsTotal >= 4 ? roundPairsTotal : (observedMindSum >= 8 ? observedMindSum : 0);
  if (obsMix && Number.isFinite(obsTotal) && obsTotal > 0 && Number.isFinite(baseSum) && baseSum > 0) {
    const blend = 0.12;
    for (const l of CONTACT_LAYERS) {
      const obsLayerVal = baseSum * (obsMix[l] / obsTotal);
      baseByLayer[l] = (1 - blend) * baseByLayer[l] + blend * obsLayerVal;
    }
  }

  const byLayer = {};
  let rawLayerSum = 0;
  for (const l of CONTACT_LAYERS) {
    const scaled = Math.max(0, baseByLayer[l] * contactScale * layerScales[l]);
    byLayer[l] = round(scaled, 3);
    rawLayerSum += byLayer[l];
  }

  const totalPerDay = round(rawLayerSum * TARGET_OVERLAP_RATIO, 3);
  const layerShares = {};
  let tvdAcc = 0;
  for (const l of CONTACT_LAYERS) {
    layerShares[l] = (Number.isFinite(rawLayerSum) && rawLayerSum > 0) ? round(byLayer[l] / rawLayerSum, 4) : 0;
    tvdAcc += Math.abs(layerShares[l] - TARGET_LAYER_SHARES[l]);
  }
  const tvdVsTargetShares = round(0.5 * tvdAcc, 4);

  return {
    sampleCount: n,
    totalPerDay,
    rawLayerSum: round(rawLayerSum, 3),
    overlapRatio: round(TARGET_OVERLAP_RATIO, 4),
    byLayer,
    layerShares,
    targetLayerShares: { ...TARGET_LAYER_SHARES },
    tvdVsTargetShares,
    roundEncountersByLayer,
    appliedScale: {
      contactScale: round(contactScale, 4),
      contactLayerScales: Object.fromEntries(CONTACT_LAYERS.map(l => [l, round(layerScales[l], 4)])),
    },
    measuredTotalRef: {
      value: SON_2025_CONTACT_TARGETS.measuredTotalPerDay,
      measured: true,
      period: SON_2025_CONTACT_TARGETS.period,
      source: SON_2025_CONTACT_TARGETS.source,
    },
    layerTargetsRef: {
      byLayer: { ...TARGET_LAYER_MAP },
      measured: false,
      source: SON_2025_CONTACT_TARGETS.layerTargetsSource,
    },
    estimated: true,
  };
}

export function runSocialRound(mindsMap, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const t = safeNum(o.t, 0);
  const maxPairs = Math.max(0, Math.floor(safeNum(o.maxPairs, 128)));
  const eps = cl(safeNum(o.eps, 0.45), 0, 2);
  const seed = typeof o.seed === 'string' && o.seed.trim()
    ? scrubText(o.seed, 64)
    : Math.floor(safeNum(o.seed, 1));
  const worldBrief = o.worldBrief && typeof o.worldBrief === 'object' ? o.worldBrief : null;
  const calibration = o.calibration && typeof o.calibration === 'object' ? o.calibration : null;
  const dialogueEnabled = o.enableDialogueOrNorms !== false && o.dialogueEnabled !== false;
  const normsEnabled = o.enableDialogueOrNorms !== false && o.normsEnabled !== false && o.enableNormDiffusion !== false;
  const normDiffuser = typeof o.normDiffuser === 'function' ? o.normDiffuser : diffuseCivicNorms;
  const layerCounts = emptyLayerCounts();

  const minds = mindList(mindsMap);
  if (minds.length < 2 || maxPairs <= 0) {
    const contacts = estimateDailyContacts(mindsMap, { worldBrief, calibration, layerCounts });
    return {
      pairs: 0,
      opinionUpdates: 0,
      newsSpreads: 0,
      normUpdates: 0,
      tieUpdates: 0,
      behavioralEventsAdded: 0,
      layerCounts,
      contacts,
      sentiment: aggregateSentiment(mindsMap, { worldBrief, calibration, layerCounts, sharedDay: o.sharedDay }),
      estimated: true,
    };
  }

  const byId = new Map();
  const citizens = [];
  for (const m of minds) {
    ensureMindSocialState(m, worldBrief);
    // NationSim agents require a current stop. Only the unlocated research
    // population may use the abstract tie, region and activity model below.
    if (String(m.id).startsWith('nsim:') || m.p.nsim != null) citizens.push(m);
    else byId.set(m.id, m);
  }

  const roundSalt = `round:${seed}:${Math.floor(t * 10)}`;
  const orderKey = id => hashStr(`${roundSalt}:${id}`);
  const pairCandidates = o.allowShared === false ? [] : sharedPairs(citizens, t, maxPairs,
    typeof o.circleScore === 'function' ? o.circleScore : null, dialogueEnabled);
  const used = new Set();

  // 1. Existing hot social ties first (bounded, deterministic).
  const sortedIds = [...byId.keys()].sort((a, b) => (orderKey(a) - orderKey(b)) || String(a).localeCompare(String(b)));
  for (const id of sortedIds) {
    if (pairCandidates.length >= maxPairs) break;
    if (used.has(id)) continue;
    const a = byId.get(id);
    const tieEntries = Object.entries(a.ties || {})
      .filter(([oid]) => oid !== id && !used.has(oid) && byId.has(oid))
      .sort((x, y) => (y[1] - x[1]) || x[0].localeCompare(y[0]));
    if (tieEntries.length) {
      const [otherId] = tieEntries[0];
      const u = (hashStr(`${roundSalt}:tie:${id}:${otherId}`) + 0.5) / 4294967296;
      if (u < 0.65) {
        used.add(id);
        used.add(otherId);
        pairCandidates.push([a, byId.get(otherId)]);
      }
    }
  }

  // 2. Shared locality + activity buckets.
  const buckets = new Map();
  for (const id of sortedIds) {
    if (used.has(id)) continue;
    const m = byId.get(id);
    const k = localityKey(m);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(m);
  }
  for (const group of buckets.values()) {
    for (let i = 0; i + 1 < group.length && pairCandidates.length < maxPairs; i += 2) {
      const a = group[i], b = group[i + 1];
      used.add(a.id);
      used.add(b.id);
      pairCandidates.push([a, b]);
    }
  }

  // 3. Fallback: shared region or shared activity for remaining unpaired citizens.
  if (pairCandidates.length < maxPairs) {
    const regionBuckets = new Map();
    for (const id of sortedIds) {
      if (used.has(id)) continue;
      const m = byId.get(id);
      const rk = regionKey(m);
      if (!regionBuckets.has(rk)) regionBuckets.set(rk, []);
      regionBuckets.get(rk).push(m);
    }
    for (const group of regionBuckets.values()) {
      for (let i = 0; i + 1 < group.length && pairCandidates.length < maxPairs; i += 2) {
        const a = group[i], b = group[i + 1];
        used.add(a.id);
        used.add(b.id);
        pairCandidates.push([a, b]);
      }
    }
  }

  let opinionUpdates = 0;
  let newsSpreads = 0;
  let normUpdates = 0;
  let tieUpdates = 0;
  let behavioralEventsAdded = 0;
  const hostDay = Math.floor(t / 24);

  let pairs = 0;
  for (const [a, b, observedLayer, talk, continuing] of pairCandidates) {
    const layer = observedLayer || classifyContactLayer(a, b, seed, t);
    // A conversation after a brief greeting uses the same contact. The
    // first greeting already accounted for both people in this layer.
    if (!continuing) {
      pairs++;
      layerCounts[layer] = (layerCounts[layer] || 0) + 1;
      for (const m of [a, b]) {
        if (!m.contactsByLayer || typeof m.contactsByLayer !== 'object') {
          m.contactsByLayer = emptyLayerCounts();
        }
        m.contactsByLayer[layer] = (m.contactsByLayer[layer] || 0) + 1;
      }
    }

    if (observedLayer && (!talk || !dialogueEnabled)) continue;
    // The two stop observations may still be fresh across midnight.
    if (observedLayer) o.beforeExchange?.(a, b);
    const brief = observedLayer && worldBrief?.gameDay !== hostDay ? null : worldBrief;

    let spreadAB = false;
    let spreadBA = false;
    const opposed = observedLayer && dialogueEnabled ? new Set() : null;
    if (dialogueEnabled) {
      for (const topic of TOPIC_IDS) {
        const xa = a.opinions[topic];
        const xb = b.opinions[topic];
        if (!Number.isFinite(xa) || !Number.isFinite(xb)) continue;
        const [na, nb, moved] = deffuant(xa, xb, a.psyche.traits, b.psyche.traits, { eps, mu: 0.25 });
        if (moved) {
          a.opinions[topic] = round(na, 4);
          b.opinions[topic] = round(nb, 4);
          opinionUpdates++;
        } else if (opposed && xa * xb < 0 && Math.min(Math.abs(xa), Math.abs(xb)) >= 0.15 &&
            Math.abs(xa - xb) >= 0.8) {
          // The two topic lists both contain remote work. It is one difference.
          opposed.add(topic === 'wfh' ? 'remote' : topic);
        }
      }
    }

    const ab = observedLayer && rememberExchange(a, b.id, t, opposed?.size);
    const ba = observedLayer && rememberExchange(b, a.id, t, opposed?.size);
    addMutualTie(a, b, ab, ba);
    tieUpdates++;
    const strained = ab?.avoiding || ba?.avoiding;
    if (dialogueEnabled) {
      spreadAB = trySpreadNews(a, b, t, seed);
      if (spreadAB) newsSpreads++;
      spreadBA = trySpreadNews(b, a, t, seed);
      if (spreadBA) newsSpreads++;
    }

    if (normsEnabled && !strained) {
      const nRes = normDiffuser(a, b, layer, t, seed, { worldBrief: brief, normsEnabled: true });
      if (nRes && Number.isFinite(nRes.updates)) normUpdates += nRes.updates;
    }

    for (const m of [a, b]) {
      if (strained) {
        // Respect either person's need for space. Only that person's mood
        // takes a hit. Do not infer loneliness relief or help between them.
        if ((m === a ? ab : ba).avoiding) m.mood = round(cl((m.mood || 0) - 0.03, -1, 1), 4);
        continue;
      }
      const isLonely = Boolean(m.psyche?.lonely);
      const delta = isLonely ? 0.08 : 0.03;
      m.mood = round(cl((m.mood || 0) + delta, -1, 1), 4);
      if (isLonely) {
        m.socialReliefDay = brief?.gameDay ?? hostDay;
        m.psyche = computeMindPsyche(m.id, { ...m.p, ties: m.ties }, brief || { gameDay: hostDay }, { relief: true });
      }
    }

    if (observedLayer && typeof o.onEncounter === 'function') o.onEncounter(a, b, t);
    if (strained) continue;
    const bhPair = recordSocialRoundBehavioralEvents(a, b, layer, t, seed, brief, {
      newsSpreadAB: spreadAB,
      newsSpreadBA: spreadBA,
    });
    behavioralEventsAdded += bhPair.added || 0;
  }

  const contacts = estimateDailyContacts(mindsMap, { worldBrief, calibration, layerCounts });
  return {
    pairs,
    opinionUpdates,
    newsSpreads,
    normUpdates,
    tieUpdates,
    behavioralEventsAdded,
    layerCounts,
    contacts,
    sentiment: aggregateSentiment(mindsMap, { worldBrief, calibration, layerCounts, sharedDay: o.sharedDay }),
    estimated: true,
  };
}

export function aggregateSentiment(mindsMap, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const contacts = estimateDailyContacts(mindsMap, o);
  const minds = mindList(mindsMap);
  const n = minds.length;
  if (!n) {
    const topicSupport = {};
    for (const k of TOPIC_IDS) {
      topicSupport[k] = { ...opinionStats([]), supportShare: 0 };
    }
    return {
      sampleCount: 0,
      meanMood: 0,
      meanLifeSat: 0,
      lonelyRate: 0,
      stressRate: 0,
      avgTies: 0,
      contacts,
      topicSupport,
      byRegion: {},
      estimated: true,
    };
  }

  let moodSum = 0;
  let lsSum = 0;
  let lonelyCount = 0;
  let stressCount = 0;
  let tiesSum = 0;
  const topicVals = Object.fromEntries(TOPIC_IDS.map(k => [k, []]));
  const regions = new Map();

  for (const m of minds) {
    ensureMindSocialState(m);
    const mood = safeNum(m.mood, 0);
    const ls = safeNum(m.psyche?.ls, 6.4);
    // Unpaired people may still hold yesterday's cached state. The host
    // clock, not a research timer or a read of one resident, ends relief.
    const relieved = m.psyche?.sit === 'relief' &&
      (o.sharedDay == null || m.socialReliefDay === o.sharedDay || !citizen.test(m.id));
    const lonely = Boolean(m.psyche?.lonely) && !relieved;
    const stress = Boolean(m.psyche?.stress);
    const tc = tieCount(m.ties);

    moodSum += mood;
    lsSum += ls;
    if (lonely) lonelyCount++;
    if (stress) stressCount++;
    tiesSum += tc;

    for (const k of TOPIC_IDS) {
      const ov = safeNum(m.opinions?.[k], NaN);
      if (Number.isFinite(ov)) topicVals[k].push(ov);
    }

    const rk = regionKey(m);
    let r = regions.get(rk);
    if (!r) {
      r = { count: 0, moodSum: 0, lsSum: 0, lonely: 0, stress: 0, ties: 0 };
      regions.set(rk, r);
    }
    r.count++;
    r.moodSum += mood;
    r.lsSum += ls;
    if (lonely) r.lonely++;
    if (stress) r.stress++;
    r.ties += tc;
  }

  const topicSupport = {};
  for (const k of TOPIC_IDS) {
    const xs = topicVals[k];
    const stats = opinionStats(xs);
    const supportShare = xs.length ? round(xs.filter(v => v > 0).length / xs.length, 4) : 0;
    topicSupport[k] = { ...stats, supportShare };
  }

  const byRegion = {};
  for (const [rk, r] of regions.entries()) {
    if (!rk || DANGEROUS_KEYS.has(rk)) continue;
    byRegion[rk] = {
      count: r.count,
      meanMood: round(r.moodSum / r.count, 4),
      meanLifeSat: round(r.lsSum / r.count, 3),
      lonelyRate: round(r.lonely / r.count, 4),
      stressRate: round(r.stress / r.count, 4),
      avgTies: round(r.ties / r.count, 3),
    };
  }

  return {
    sampleCount: n,
    meanMood: round(moodSum / n, 4),
    meanLifeSat: round(lsSum / n, 3),
    lonelyRate: round(lonelyCount / n, 4),
    stressRate: round(stressCount / n, 4),
    avgTies: round(tiesSum / n, 3),
    contacts,
    topicSupport,
    byRegion,
    estimated: true,
  };
}

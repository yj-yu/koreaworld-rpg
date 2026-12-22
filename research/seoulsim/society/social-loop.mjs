// Background citizen psyche, social encounter, opinion diffusion, and macro-brief grounding.
// Reuses public/npc/psyche.js (calibrated against public/data/npc/psyche.json) and
// research/seoulsim/society/diffusion.mjs (Deffuant bounded confidence and media pull).
// All individual psyche, opinion, and sentiment values are synthetic model estimates (estimated: true).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile, today, hashStr } from '../../../public/npc/psyche.js';
import { TOPICS, initialOpinion, deffuant, mediaPull, opinionStats } from './diffusion.mjs';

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

const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sig = x => 1 / (1 + Math.exp(-x));
const round = (v, digits = 4) => {
  const m = 10 ** digits;
  return Math.round(v * m) / m;
};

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
  const entries = ties instanceof Map
    ? [...ties.entries()]
    : (typeof ties === 'object' && !Array.isArray(ties) ? Object.entries(ties) : []);
  entries
    .filter(([k, v]) => typeof k === 'string' && k.length > 0 && Number.isFinite(+v) && +v > 0)
    .sort((a, b) => (+b[1] - +a[1]) || a[0].localeCompare(b[0]))
    .slice(0, maxTies)
    .forEach(([k, v]) => { out[k] = round(cl(+v, 0, 1), 3); });
  return out;
}

export function parseWeather(weather) {
  if (!weather) return { rain: false, heat: false, dust: false, severe: false, label: '맑음' };
  if (typeof weather === 'string') {
    const s = weather.toLowerCase();
    const rain = /rain|storm|typhoon|snow|비|폭우|태풍|눈/.test(s);
    const heat = /heat|hot|폭염|무더위/.test(s);
    const dust = /dust|smog|pm|미세먼지|황사/.test(s);
    const label = weather.trim() || (heat ? '폭염' : rain ? '비' : dust ? '미세먼지' : '맑음');
    return { rain, heat, dust, severe: rain || heat || dust, label };
  }
  const s = String(weather.kind || weather.condition || weather.label || weather.state || '').toLowerCase();
  const rain = Boolean(weather.rain || weather.snow || /rain|storm|typhoon|snow|비|폭우|태풍|눈/.test(s));
  const heat = Boolean(weather.heat || Number(weather.feelsC ?? weather.tempC) >= 33 || /heat|hot|폭염|무더위/.test(s));
  const dust = Boolean(weather.dust || Number(weather.pm25) >= 36 || Number(weather.pm10) >= 81 || /dust|smog|pm|미세먼지|황사/.test(s));
  const label = String(weather.label || (heat ? '폭염' : rain ? '비' : dust ? '미세먼지' : '맑음'));
  return { rain, heat, dust, severe: rain || heat || dust, label };
}

function toPsycheInput(id, prof = {}) {
  const key = String(id);
  const numId = typeof id === 'number' && Number.isFinite(id) ? (id >>> 0) : hashStr(key);
  const age = cl(Math.round(+prof.age || 35), 18, 90);
  let sx = 0;
  if (prof.sx !== undefined) sx = prof.sx ? 1 : 0;
  else if (prof.sex != null) sx = /여|female|^f$/i.test(String(prof.sex).trim()) ? 1 : 0;
  else sx = hashStr(key + ':sx') & 1;

  const job = String(prof.job || '');
  const emp = prof.emp !== undefined
    ? Boolean(prof.emp)
    : !(age < 20 || age >= 65 || /학생|어린이|은퇴|무직|구직|가사|주부/.test(job));

  const fz = prof.fz > 0 ? Math.round(+prof.fz) : (1 + (hashStr(key + ':fz') % 4));
  const ties = prof.ties !== undefined ? tieCount(prof.ties) : 2;
  const workH = prof.workH != null ? Math.max(0, +prof.workH) : (emp ? 38 + (hashStr(key + ':wh') % 18) : 0);
  const commH = prof.commH != null ? Math.max(0, +prof.commH) : (emp ? 0.4 + ((hashStr(key + ':ch') % 16) / 10) : 0);
  const inc = prof.inc > 0 ? +prof.inc : 0;
  return { id: numId, age, sx, emp, fz, inc, workH, commH, ties };
}

export function computeMindPsyche(id, prof = {}, worldBrief = {}, opts = {}) {
  const P = opts.params || loadPsycheParams();
  const d = toPsycheInput(id, prof);
  const base = profile(P, d);
  const wb = worldBrief || {};
  const gameDay = Number.isFinite(+wb.gameDay) ? (+wb.gameDay | 0) : (Number.isFinite(+wb.day) ? (+wb.day | 0) : 0);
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
  const key = String(id);
  const agent = {
    age: cl(+age || 35, 18, 90),
    traits: {
      openness: Number.isFinite(+traits.openness) ? cl(+traits.openness, 0, 1) : 0.5,
      agreeableness: Number.isFinite(+traits.agreeableness) ? cl(+traits.agreeableness, 0, 1) : 0.5,
      conscientiousness: Number.isFinite(+traits.conscientiousness) ? cl(+traits.conscientiousness, 0, 1) : 0.5,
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
    if (Number.isFinite(+opinions[k])) out[k] = round(cl(+opinions[k], -1, 1), 4);
  }
  return out;
}

function inferNewsTopic(text, explicit) {
  if (explicit && TOPIC_IDS.includes(explicit)) return explicit;
  const s = String(text || '').toLowerCase();
  if (/세금|증세|감세|복지|세율|예산|물가|금리|tax|cpi|inflation/.test(s)) return 'tax';
  if (/일자리|고용|실업|채용|임금|취업|job|unemploy|wage/.test(s)) return 'jobs';
  if (/재택|유연근무|출근|근무|wfh|remote/.test(s)) return 'wfh';
  if (/재개발|재건축|아파트|주택|전세|부동산|redevelop|housing/.test(s)) return 'redevelop';
  if (/자전거|도로|교통|버스|지하철|bike|transit|traffic/.test(s)) return 'bike';
  return 'local';
}

function inferNewsBias(text, explicit) {
  if (explicit !== undefined && explicit !== null && Number.isFinite(+explicit)) return cl(+explicit, -1, 1);
  const s = String(text || '').toLowerCase();
  if (/확대|지원|개선|호조|상승|증가|개통|인하|활성|boost|expand|support|relief/.test(s)) return 0.35;
  if (/급등|우려|감소|침체|부담|축소|파업|위기|폭염|폭우|surge|drop|crisis|cut|burden/.test(s)) return -0.35;
  return 0.15;
}

function normalizeNewsItem(raw, fallbackDay = 0) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const text = raw.trim().slice(0, 160);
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
  if (typeof raw !== 'object') return null;
  const text = String(raw.text || raw.ko || raw.title || raw.headline || '').trim().slice(0, 160);
  if (!text) return null;
  const id = raw.id != null && String(raw.id).trim()
    ? String(raw.id).trim()
    : 'txt:' + hashStr(text).toString(36);
  return {
    id,
    text,
    en: String(raw.en || '').trim().slice(0, 160),
    topic: inferNewsTopic(text + ' ' + (raw.en || ''), raw.topic),
    bias: inferNewsBias(text + ' ' + (raw.en || ''), raw.bias),
    salience: cl(Number.isFinite(+(raw.salience ?? raw.importance)) ? +(raw.salience ?? raw.importance) : 5, 1, 10),
    region: String(raw.region || '').trim(),
    gameDay: Number.isFinite(+raw.gameDay) ? (+raw.gameDay | 0) : fallbackDay,
  };
}

export function normalizeWorldBrief(brief = {}) {
  const b = brief && typeof brief === 'object' ? brief : {};
  const gameDay = Number.isFinite(+b.gameDay) ? (+b.gameDay | 0) : (Number.isFinite(+b.day) ? (+b.day | 0) : 0);
  const week = Number.isFinite(+b.week) ? (+b.week | 0) : Math.floor(gameDay / 7);
  const weather = parseWeather(b.weather);
  const topNewsKo = String(b.topNewsKo || '').trim().slice(0, 160);
  const topNewsEn = String(b.topNewsEn || '').trim().slice(0, 160);
  const cpiYoY = b.cpiYoY != null && Number.isFinite(+b.cpiYoY) ? +b.cpiYoY : null;
  const unemployment = b.unemployment != null && Number.isFinite(+b.unemployment) ? +b.unemployment : null;
  const seoulSat = b.seoulSat != null && Number.isFinite(+b.seoulSat) ? +b.seoulSat : null;
  const nationSat = b.nationSat != null && Number.isFinite(+b.nationSat) ? +b.nationSat : null;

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
    news.unshift({
      id: b.topNewsId ? String(b.topNewsId) : ('top:' + hashStr(topNewsKo).toString(36)),
      text: topNewsKo,
      en: topNewsEn,
      topic: inferNewsTopic(topNewsKo + ' ' + topNewsEn, b.topNewsTopic),
      bias: inferNewsBias(topNewsKo + ' ' + topNewsEn, b.topNewsBias),
      salience: 6,
      region: '',
      gameDay,
    });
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
      if (!Number.isFinite(+m.opinions[k])) {
        const init = initMindOpinions(m.id, m.p.age, m.psyche.traits);
        m.opinions[k] = init[k];
      }
    }
  }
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
  const maxRecipients = Math.max(1, +(state.maxRecipients ?? 256));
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

  if (minds.length && (freshNews.length || moodShift !== 0)) {
    const recipients = selectBoundedRecipients(minds, maxRecipients, `brief:${norm.gameDay}:${norm.week}`);
    for (const m of recipients) {
      ensureMindSocialState(m, norm);
      if (moodShift !== 0) {
        m.mood = round(cl((m.mood || 0) + moodShift, -1, 1), 4);
        affected.add(m.id);
      }
      for (const item of freshNews) {
        if (item.region && m.p?.region && !String(m.p.region).includes(item.region) && item.salience < 6) continue;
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
    }
  }

  state.lastBrief = norm;
  state.lastMacroStress = macroStress;

  return {
    injectedNews: freshNews.length,
    affectedMinds: affected.size,
    brief: norm,
    estimated: true,
  };
}

function addMutualTie(a, b, delta = 0.15) {
  a.ties = normalizeTies(a.ties);
  b.ties = normalizeTies(b.ties);
  a.ties[b.id] = round(cl((a.ties[b.id] || 0) + delta, 0, 1), 3);
  b.ties[a.id] = round(cl((b.ties[a.id] || 0) + delta, 0, 1), 3);
  if (Object.keys(a.ties).length > MAX_TIES) a.ties = normalizeTies(a.ties, MAX_TIES);
  if (Object.keys(b.ties).length > MAX_TIES) b.ties = normalizeTies(b.ties, MAX_TIES);
}

function localityKey(m) {
  const p = m.p || {};
  const loc = p.tile || p.place || p.region || p.home || 'global';
  const act = p.activity || 'out';
  return `${loc}|${act}`;
}

function regionKey(m) {
  const p = m.p || {};
  return String(p.region || p.home || p.place || 'unknown').trim() || 'unknown';
}

function trySpreadNews(src, dst, t, seed) {
  if (!Array.isArray(src.knownNews) || !src.knownNews.length) return false;
  const knownIds = new Set((dst.knownNews || []).map(x => x.id));
  const knownTexts = new Set((dst.knownNews || []).map(x => x.text));
  const candidate = src.knownNews.slice().reverse().find(item => !knownIds.has(item.id) && !knownTexts.has(item.text));
  if (!candidate) return false;

  const tieStr = (src.ties && src.ties[dst.id]) || 0.15;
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

export function runSocialRound(mindsMap, { t = 0, maxPairs = 128, eps = 0.45, seed = 1, worldBrief = null } = {}) {
  const minds = mindList(mindsMap);
  if (minds.length < 2 || maxPairs <= 0) {
    return {
      pairs: 0,
      opinionUpdates: 0,
      newsSpreads: 0,
      tieUpdates: 0,
      sentiment: aggregateSentiment(mindsMap),
      estimated: true,
    };
  }

  const byId = new Map();
  for (const m of minds) {
    ensureMindSocialState(m, worldBrief);
    byId.set(m.id, m);
  }

  const roundSalt = `round:${seed}:${Math.floor(t * 10)}`;
  const orderKey = id => hashStr(`${roundSalt}:${id}`);
  const pairCandidates = [];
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
  let tieUpdates = 0;
  const gameDay = worldBrief?.gameDay ?? Math.floor(t / 24);

  for (const [a, b] of pairCandidates) {
    addMutualTie(a, b, 0.15);
    tieUpdates++;

    for (const topic of TOPIC_IDS) {
      const xa = a.opinions[topic];
      const xb = b.opinions[topic];
      if (!Number.isFinite(xa) || !Number.isFinite(xb)) continue;
      const [na, nb, moved] = deffuant(xa, xb, a.psyche.traits, b.psyche.traits, { eps, mu: 0.25 });
      if (moved) {
        a.opinions[topic] = round(na, 4);
        b.opinions[topic] = round(nb, 4);
        opinionUpdates++;
      }
    }

    if (trySpreadNews(a, b, t, seed)) newsSpreads++;
    if (trySpreadNews(b, a, t, seed)) newsSpreads++;

    for (const m of [a, b]) {
      const isLonely = Boolean(m.psyche?.lonely);
      const delta = isLonely ? 0.08 : 0.03;
      m.mood = round(cl((m.mood || 0) + delta, -1, 1), 4);
      if (isLonely) {
        m.socialReliefDay = gameDay;
        m.psyche = computeMindPsyche(m.id, { ...m.p, ties: m.ties }, worldBrief || { gameDay }, { relief: true });
      }
    }
  }

  return {
    pairs: pairCandidates.length,
    opinionUpdates,
    newsSpreads,
    tieUpdates,
    sentiment: aggregateSentiment(mindsMap),
    estimated: true,
  };
}

export function aggregateSentiment(mindsMap) {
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
    const mood = Number.isFinite(+m.mood) ? +m.mood : 0;
    const ls = Number.isFinite(+m.psyche?.ls) ? +m.psyche.ls : 6.4;
    const relieved = m.psyche?.sit === 'relief';
    const lonely = Boolean(m.psyche?.lonely) && !relieved;
    const stress = Boolean(m.psyche?.stress);
    const tc = tieCount(m.ties);

    moodSum += mood;
    lsSum += ls;
    if (lonely) lonelyCount++;
    if (stress) stressCount++;
    tiesSum += tc;

    for (const k of TOPIC_IDS) {
      if (Number.isFinite(+m.opinions?.[k])) topicVals[k].push(+m.opinions[k]);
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
    topicSupport,
    byRegion,
    estimated: true,
  };
}

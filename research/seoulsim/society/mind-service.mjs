// Mind layer service: memory, reflection, thoughts and dialogue for the people players are near, on top of a
// population of millions whose movement runs elsewhere (research/nationsim on the GPU, or SeoulSim / npc-sim).
// This is level L1 promotion and L3 dialogue memory of docs/research/NATION-SIM-GPU.md.
//
// Cost model (OASIS, AgentSociety): LLM cost scales with the active set, not the population. So:
//   - every person has a stable id; a profile is derived on demand from the id (or passed in), nothing is stored
//     for the millions who are never promoted
//   - a person is promoted when a client reports them on screen (or a player talks to them); a promoted mind holds a
//     MemoryStream (society/memory.mjs: recency, importance, relevance, reflection)
//   - at most `hot` minds stay in memory (LRU); demoted minds are folded to a short summary (top memories and
//     reflections) in a bounded cold store, and come back with that summary when promoted again
//   - every tick, each active mind may reflect (when enough has happened) and forms one short thought about what it
//     is doing; all model calls go through PooledBrain: bounded concurrency so an OpenAI compatible GPU server
//     (vLLM, SGLang) batches them, a response cache, and the rule fallback on any failure
// With the rule brain everything is deterministic and needs no network.
//
//   node research/seoulsim/society/mind-service.mjs --port 8787 [--brain llm --endpoint http://gpu:8000/v1 --model ...]
//   API (JSON, CORS open, no secrets): POST /observe {id, t, text, kind?, who?, importance?, profile?}
//        POST /tick {t, ids, profiles?}   POST /chat {id, t, text, profile?}   GET /snapshot?ids=a,b   GET /stats
import { pathToFileURL } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { MemoryStream } from './memory.mjs';
import { observationKeys, observeVisit, readEncounter } from './shared-plans.mjs';
import { citizen, readBonds, refreshBonds, saveBonds, validHour } from './shared-ties.mjs';
import { considerWork, observeWork, packWorkChoice, readWorkChoice } from './shared-work.mjs';
import { circleScore, joinLater, meetNeighbors, readCircle } from './shared-circle.mjs';
import { describe, interest } from '../../../public/npc/neighbor-voice.js';
import { presentMoment, socialFacts } from './shared-voice.mjs';
import { RuleBrain, brainFrom } from './llm.mjs';
import {
  TOPIC_IDS,
  CONTACT_LAYERS,
  computeMindPsyche,
  initMindOpinions,
  plainOpinions,
  normalizeTies,
  tieCount,
  ingestWorldBrief,
  runSocialRound,
  aggregateSentiment,
} from './social-loop.mjs';
import {
  buildCitizenGrounding,
  runCitizenPanel,
  applyCalibrationNudge,
  defaultCalibrationState,
  restoreTopicDispersion,
} from './simile-grounding.mjs';
import {
  DEFAULT_TREE_OPTIONS,
  createReflectionTree,
  compactMemoryStream,
  stepReflectionTree,
  serializeReflectionTree,
  reconcileArchivedEvidence,
  beliefContextSummary,
  inspectReflectionTree,
} from './reflection-tree.mjs';
import {
  createCognitiveState,
  serializeCognitiveState,
  arbitrateGoals,
  evaluateRoleAndNorms,
  evaluateDynamicReplanSync,
  selectCognitiveFocusSync,
  stepCitizenCognition,
  inspectCitizenCognition,
  aggregateCognition,
} from './cognitive-controller.mjs';
import {
  createBehavioralHistory,
  serializeBehavioralHistory,
  recordTickBehavioralEvents,
  recordObservationBehavioralEvent,
  inspectBehavioralHistory,
  aggregateBehavioralHistory,
} from './behavioral-history.mjs';
import {
  DEFAULT_PERSONA_CORPUS_PATH,
  isPersonaCorpusLoaded,
  loadPersonaCorpus,
  lookupDeepPersona,
  cloneDeepPersonaForMind,
  getPersonaCorpusStats,
} from './persona-corpus.mjs';
import {
  composeKoreanNarratives,
  buildPersonaPrompt,
} from './persona-modules/narrative-ko.mjs';
import {
  runDecisionStudio,
  listDecisionStudioTemplates,
} from './decision-studio.mjs';
import {
  runPPICalibration,
  listBenchmarkCells,
} from './ppi-calibration.mjs';
import {
  runTwinDistortionAudit,
  AUDIT_SOURCES,
  MIN_AUDIT_SAMPLE,
  MAX_AUDIT_SAMPLE,
} from './twin-distortion-audit.mjs';

const PERSONA_SAMPLE_FORMATS = Object.freeze(['prose', 'nemotron', 'full']);
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;

const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const pick = (arr, h) => arr[h % arr.length];
const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round4 = v => {
  if (!Number.isFinite(v)) return 0;
  const r = Math.round(v * 10000) / 10000;
  return r === 0 || !Number.isFinite(r) ? 0 : r;
};
// en dash, em dash, middle dot (built from char codes so this file stays clean for the repo punctuation check)
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0xb7) + ']', 'g');
const HAS_AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0xb7) + ']');
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f-\x9f\ufeff]/;
const MAX_RAW_ID_LEN = 512;

function hasAblateTag(o, tag, boolKey, directFalseKeys = []) {
  if (!o || typeof o !== 'object') return false;
  for (const dk of directFalseKeys) {
    if (o[dk] === false) return true;
  }
  const ab = o.ablation ?? o.ablate;
  if (typeof ab === 'string') return ab.split(',').map(s => s.trim()).includes(tag);
  if (Array.isArray(ab)) return ab.includes(tag);
  if (ab instanceof Set) return ab.has(tag);
  if (ab && typeof ab === 'object') {
    if (ab[tag] === true || ab[boolKey] === false) return true;
  }
  return false;
}

function parseAblationConfig(o = {}) {
  return {
    dialogueOrNorms: !hasAblateTag(o, 'no_dialogue_or_norms', 'dialogueOrNorms', [
      'dialogueEnabled',
      'enableDialogueOrNorms',
      'normsEnabled',
    ]),
    varianceFloor: !hasAblateTag(o, 'no_variance_floor', 'varianceFloor', ['applyVarianceFloor']),
    contactCalib: !hasAblateTag(o, 'no_contact_calib', 'contactCalib', ['calibrateContacts']),
    reflectionTree: !hasAblateTag(o, 'no_reflection_tree', 'reflectionTree', ['reflectionEnabled']),
  };
}

const isPlainObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const safeFiniteNum = (v, fallback) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return fallback;
    const n = Number(s);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
};
const isValidFiniteInput = v => {
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') {
    const s = v.trim();
    return s.length > 0 && Number.isFinite(Number(s));
  }
  return false;
};
const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
]);
const parseValidId = v => {
  if (typeof v === 'string') {
    if (v.length > MAX_RAW_ID_LEN || CONTROL_CHAR_RE.test(v)) return '';
    const s = v.trim();
    if (
      !s ||
      s.length > 128 ||
      DANGEROUS_KEYS.has(s) ||
      HAS_AI_P.test(s) ||
      s.includes('..') ||
      s.includes('/') ||
      s.includes('\\')
    ) {
      return '';
    }
    return s;
  }
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
};
const sanitizeProfile = raw => {
  if (!isPlainObj(raw)) return null;
  const out = {};
  for (const k of Object.keys(raw)) {
    if (DANGEROUS_KEYS.has(k) || observationKeys.has(k)) continue;
    const v = raw[k];
    if (typeof v === 'string') out[k] = v.replace(AI_P, ',').slice(0, 120);
    else if (typeof v === 'number' && Number.isFinite(v)) {
      if (k === 'age') out[k] = Math.max(18, Math.min(90, Math.round(v)));
      else if (k === 'fz') out[k] = v > 0 ? Math.max(1, Math.min(50, Math.round(v))) : 0;
      else if (k === 'workH') out[k] = Math.max(0, Math.min(168, v));
      else if (k === 'commH') out[k] = Math.max(0, Math.min(24, v));
      else if (k === 'inc') out[k] = Math.max(0, Math.min(1e8, v));
      else if (k === 'ties') out[k] = Math.max(0, Math.min(1000, Math.round(v)));
      else out[k] = Math.max(-1e15, Math.min(1e15, v));
    }
    else if (typeof v === 'boolean') out[k] = v;
  }
  return out;
};
const sanitizeTranscript = raw => {
  if (!Array.isArray(raw)) return null;
  const out = [];
  for (const item of raw) {
    if (!isPlainObj(item)) continue;
    if (typeof item.q !== 'string' || typeof item.a !== 'string') continue;
    out.push({ q: item.q.slice(0, 64), a: item.a.replace(AI_P, ',').slice(0, 400) });
  }
  return out.length ? out : null;
};

// Bounded concurrency + cache around any brain. Concurrency is what lets a GPU server batch: many requests in
// flight at once, never an unbounded burst.
export class PooledBrain {
  constructor(inner = new RuleBrain(), o = {}) {
    this.inner = inner; this.name = 'pooled:' + inner.name; this.limit = o.concurrency ?? 64; this.cacheMax = o.cache ?? 50000;
    this.q = []; this.inflight = 0; this.maxInflight = 0; this.cache = new Map(); this.calls = 0; this.hits = 0;
  }
  ask(kind, key, messages, fallback, check) {
    const ck = kind + '|' + key;
    if (this.cache.has(ck)) { this.hits++; return Promise.resolve(this.cache.get(ck)); }
    return new Promise(res => { this.q.push([kind, key, messages, fallback, check, ck, res]); this.pump(); });
  }
  pump() {
    while (this.inflight < this.limit && this.q.length) {
      const [kind, key, messages, fallback, check, ck, res] = this.q.shift();
      this.inflight++; this.maxInflight = Math.max(this.maxInflight, this.inflight); this.calls++;
      Promise.resolve()
        .then(() => this.inner.ask(kind, key, messages, fallback, check))
        .catch(() => fallback())
        .then(out => {
          this.inflight--; this.cache.set(ck, out); if (this.cache.size > this.cacheMax) this.cache.delete(this.cache.keys().next().value);
          res(out); this.pump();
        });
    }
  }
  get failures() { return this.inner.failures || 0; }
}

// Thought templates for the rule fallback, by activity
const TH = {
  home: ['오늘은 일찍 쉬어야지', '저녁 뭐 먹지', '내일 일정을 다시 봐야겠다'],
  work: ['이 일만 끝내면 한숨 돌리겠다', '점심 메뉴가 벌써 궁금하다', '회의 전에 자료를 한 번 더 보자'],
  school: ['오늘 숙제가 많네', '쉬는 시간이 기다려진다'],
  transit: ['차가 오늘따라 막히네', '내릴 역을 지나치면 안 되지'],
  out: ['날씨가 괜찮아서 걷기 좋다', '이 근처에 새 가게가 생겼네'],
};
const ACTS = Object.keys(TH);

function psycheSummary(ps) {
  if (!ps) return '';
  const tags = [];
  if (ps.sit) tags.push(`상황 ${ps.sit}`);
  if (ps.lonely) tags.push('외로움');
  if (ps.stress) tags.push(`스트레스(${ps.src || '일상'})`);
  return tags.join(', ');
}

function briefSummary(wb) {
  if (!wb) return '';
  const parts = [];
  if (wb.weather?.label) parts.push(`날씨 ${wb.weather.label}`);
  if (wb.topNewsKo) parts.push(`주요 뉴스 ${wb.topNewsKo.slice(0, 60)}`);
  return parts.join(', ');
}

function groundingBrief(g) {
  const ex = g?.expertReflections;
  if (!ex) return '';
  const parts = [];
  if (ex.psychologist) parts.push(String(ex.psychologist).slice(0, 55));
  if (ex.economist) parts.push(String(ex.economist).slice(0, 55));
  if (ex.sociologist) parts.push(String(ex.sociologist).slice(0, 55));
  return parts.join(' ').replace(AI_P, ',');
}

function groundingChatExcerpt(g, text) {
  const tr = g?.transcript;
  if (!Array.isArray(tr) || !tr.length) return '';
  const s = String(text || '');
  let targetQ = null;
  if (/동네|집|주거|월세|전세|살기|바뀌/.test(s)) targetQ = /바뀌|원하|바라/.test(s) ? 'wish' : 'housing';
  else if (/출근|퇴근|통근|하루|일과/.test(s)) targetQ = 'commute';
  else if (/일|직장|회사|공부|직업/.test(s)) targetQ = 'work';
  else if (/돈|물가|경제|소득|생활비|형편|전망/.test(s)) targetQ = 'outlook';
  else if (/가족|식구|돌봄|집안일/.test(s)) targetQ = 'household';
  else if (/외로|친구|사람|이웃|믿|신뢰/.test(s)) targetQ = /믿|신뢰/.test(s) ? 'trust' : 'social';
  else if (/삶|살아|가치|중요/.test(s)) targetQ = /가치|중요/.test(s) ? 'values' : 'life';
  if (!targetQ) return '';
  const hit = tr.find(x => x.q === targetQ) || tr[0];
  if (!hit?.a) return '';
  const firstSentence = String(hit.a).split(/(?<=[.!?])\s+/)[0] || String(hit.a);
  return firstSentence.slice(0, 95).replace(AI_P, ',');
}

export class MindService {
  constructor(o = {}) {
    this.brain = o.brain instanceof PooledBrain ? o.brain : new PooledBrain(o.brain || new RuleBrain(), o.pool || {});
    this.hotMax = o.hot ?? 20000; this.coldMax = o.cold ?? 500000; this.profileOf = o.profileOf || (id => defaultProfile(id));
    this.maxMemories = Math.max(8, Math.floor(safeFiniteNum(o.maxMemories, DEFAULT_TREE_OPTIONS.maxMemories)));
    this.reflectThreshold = Math.max(1, Math.floor(safeFiniteNum(o.reflectThreshold, DEFAULT_TREE_OPTIONS.l1Threshold)));
    this.l2Threshold = Math.max(1, Math.floor(safeFiniteNum(o.l2Threshold, DEFAULT_TREE_OPTIONS.l2Threshold)));
    this.ablation = parseAblationConfig(o);
    this.hot = new Map(); this.cold = new Map(); this.promotions = 0; this.demotions = 0; this.ticks = 0; this.thoughts = 0;
    this.reflectionL1Total = 0;
    this.reflectionL2Total = 0;
    this.compactionsTotal = 0;
    this.cognitiveTicks = 0;
    this.replanCountTotal = 0;
    this.normSpreadTotal = 0;
    this.behavioralEventsTotal = 0;
    this.lastAntiCollapse = null;
    this.worldBrief = null;
    this.briefState = { seenNews: new Set(), lastMacroStress: 0, lastBrief: null };
    this.socialRounds = 0;
    this.sharedAt = 0; // absolute game hours from simulation ticks, never chat or wall time
    this.encounters = 0;
    this.encountersByLayer = Object.fromEntries(CONTACT_LAYERS.map(l => [l, 0]));
    this.lastRoundLayerCounts = Object.fromEntries(CONTACT_LAYERS.map(l => [l, 0]));
    this.checkpointCount = 0;
    this.stateFile = o.stateFile || null;
    this.personaCorpusPath = o.personaCorpusPath === undefined ? DEFAULT_PERSONA_CORPUS_PATH : o.personaCorpusPath;
    this.transcripts = o.transcripts || null;
    this.calibration = defaultCalibrationState();
    this.latestPanel = null;
    this.latestTwinAudit = null;
  }
  _applyPsycheCalibration(ps) {
    if (!ps) return ps;
    const base = safeFiniteNum(ps.lsBase, safeFiniteNum(ps.ls, 6.4));
    ps.lsBase = base;
    ps.ls = Math.round(cl(base + (this.calibration?.lifeSatBias || 0), 0, 10) * 10) / 10;
    return ps;
  }
  _buildGrounding(id, profile, psyche, providedTranscript = null) {
    const opts = {};
    if (providedTranscript) {
      opts.transcripts = { [String(id)]: providedTranscript };
    } else if (this.transcripts && Object.hasOwn(this.transcripts, String(id))) {
      opts.transcripts = this.transcripts;
    }
    return buildCitizenGrounding(id, profile, psyche, opts);
  }
  // The shared host may keep running without a new /brief. Keep a
  // current bulletin, but don't repeat yesterday's rain or day off.
  // No new forecast, wall clock or midnight scan of the hot population.
  _currentBrief(id) {
    return this.worldBrief && this.worldBrief.gameDay !== Math.floor(this.sharedAt / 24) && citizen.test(id)
      ? null : this.worldBrief;
  }
  _psycheBrief(id) {
    if (!citizen.test(id)) return this.worldBrief || {};
    const gameDay = Math.floor(this.sharedAt / 24);
    return this.worldBrief?.gameDay === gameDay ? this.worldBrief : { gameDay };
  }
  _refreshPsyche(m) {
    const brief = this._psycheBrief(m.id);
    const relief = m.socialReliefDay != null && m.socialReliefDay === (brief.gameDay ?? 0);
    m.psyche = this._applyPsycheCalibration(
      computeMindPsyche(m.id, { ...m.p, ties: m.ties }, brief, { relief }),
    );
    m.psycheDay = brief.gameDay;
  }
  _today(m) {
    if (m.psycheDay != null && m.psycheDay !== Math.floor(this.sharedAt / 24) && citizen.test(m.id)) {
      this._refreshPsyche(m);
    }
  }
  _compactMind(m, t) {
    if (!m?.mem || m.mem.items.length <= this.maxMemories) return null;
    const res = compactMemoryStream(m, t, { maxMemories: this.maxMemories });
    if (res.compacted) this.compactionsTotal += 1;
    return res;
  }
  async _stepMindReflection(m, t, opts = {}) {
    const reflectionEnabled = opts.reflectionEnabled !== false && this.ablation.reflectionTree !== false;
    if (!reflectionEnabled) {
      const comp = opts.compact !== false ? this._compactMind(m, t) : null;
      return {
        reflectedL1: 0,
        reflectedL2: 0,
        compacted: Boolean(comp?.compacted),
        evicted: comp?.evicted || 0,
        l1Count: m.reflectionTree?.l1Count || 0,
        l2Count: m.reflectionTree?.l2Count || 0,
        memoriesCount: m.mem?.items?.length || 0,
        ablated: true,
      };
    }
    const res = await stepReflectionTree(m, t, this.brain, {
      l1Threshold: this.reflectThreshold,
      l2Threshold: this.l2Threshold,
      maxMemories: this.maxMemories,
      ...opts,
    });
    this.reflectionL1Total += res.reflectedL1;
    this.reflectionL2Total += res.reflectedL2;
    if (res.compacted) this.compactionsTotal += 1;
    return res;
  }
  _serializeMind(m) {
    const priorityOf = x => (x.kind === 'bio' ? 3 : x.kind === 'reflection_l2' ? 2 : x.kind === 'reflection' ? 1 : 0);
    const keptItems = m.mem.items
      .slice()
      .sort((a, b) => priorityOf(b) - priorityOf(a) || b.importance - a.importance || b.t - a.t || b.id - a.id)
      .slice(0, 16)
      .sort((a, b) => a.id - b.id);
    const keep = keptItems.map(x => [x.t, x.text, x.kind, x.who, x.importance, x.evidence ?? null, x.id]);
    const keptIdSet = new Set(keptItems.map(x => x.id));
    const out = {
      mood: m.mood,
      nextId: Number.isInteger(m.mem?.nextId) && m.mem.nextId >= 0 ? m.mem.nextId : 0,
      mem: keep,
      opinions: plainOpinions(m.opinions),
      ties: normalizeTies(m.ties),
      knownNews: Array.isArray(m.knownNews) ? m.knownNews.slice(-8) : [],
      socialReliefDay: m.socialReliefDay ?? null,
      bioSeeded: Boolean(m.bioSeeded),
    };
    const rt = serializeReflectionTree(m.reflectionTree);
    if (rt) {
      reconcileArchivedEvidence(rt, keptIdSet);
      out.rt = rt;
    }
    if (m.grounding?.source === 'provided' && Array.isArray(m.grounding.transcript)) {
      out.gTr = m.grounding.transcript;
    }
    const cog = serializeCognitiveState(m.cognitive);
    if (cog) out.cog = cog;
    const bh = serializeBehavioralHistory(m.behavioralHistory);
    if (bh) out.bh = bh;
    // Keep only a timestamp across eviction, never the stop, job sample or coordinates.
    if (validHour(m.observedAt)) out.observedAt = m.observedAt;
    if (m.encounter) out.encounter = [m.encounter.peer, m.encounter.at, m.encounter.until];
    if (m.bonds?.length) out.bonds = saveBonds(m);
    if (m.workChoice) out.workChoice = packWorkChoice(m);
    if (m.circle) out.circle = [m.circle.one, m.circle.two, m.circle.at];
    return out;
  }
  // promote (or touch) a mind; profile from the caller, the cold summary, or derived from the id
  mind(id, profile) {
    const cleanProf = sanitizeProfile(profile);
    let m = this.hot.get(id);
    if (m) {
      this.hot.delete(id); this.hot.set(id, m);
      if (cleanProf) {
        const prevAge = m.p.age, prevJob = m.p.job, prevRegion = m.p.region, prevSex = m.p.sex;
        const prevFz = m.p.fz, prevComm = m.p.commH, prevWork = m.p.workH, prevInc = m.p.inc;
        m.p = { ...m.p, ...cleanProf };
        if (
          m.p.age !== prevAge || m.p.job !== prevJob || m.p.region !== prevRegion || m.p.sex !== prevSex ||
          m.p.fz !== prevFz || m.p.commH !== prevComm || m.p.workH !== prevWork || m.p.inc !== prevInc
        ) {
          this._refreshPsyche(m);
          const prevProvided = m.grounding?.source === 'provided' ? m.grounding.transcript : null;
          m.grounding = this._buildGrounding(id, m.p, m.psyche, prevProvided);
          if (m.cognitive) {
            const brief = this._currentBrief(id);
            arbitrateGoals(m, brief);
            evaluateRoleAndNorms(m, brief);
          }
        }
      }
      this._today(m);
      if (!m.grounding) m.grounding = this._buildGrounding(id, m.p, m.psyche);
      if (!m.reflectionTree) m.reflectionTree = createReflectionTree(id, null);
      if (!m.cognitive) m.cognitive = createCognitiveState(m, null, this._currentBrief(id));
      if (!m.behavioralHistory) m.behavioralHistory = createBehavioralHistory(m, null, this._currentBrief(id));
      return m;
    }
    m = this._instantiateMind(id, cleanProf, { consumeCold: true });
    this.hot.set(id, m); this.promotions++;
    while (this.hot.size > this.hotMax) this.demote(this.hot.keys().next().value);
    return m;
  }
  _instantiateMind(id, cleanProf = null, { consumeCold = false } = {}) {
    const rawDeep = this.personaCorpusPath !== null ? lookupDeepPersona(id, this.personaCorpusPath) : null;
    const deepClone = rawDeep ? cloneDeepPersonaForMind(rawDeep) : null;
    const p = deepClone
      ? { ...deepClone.profile, ...(cleanProf || {}) }
      : { ...this.profileOf(id), ...(cleanProf || {}) };
    const c = this.cold.get(id);
    const ties = c && isPlainObj(c.ties) ? normalizeTies(c.ties) : {};
    // Cold minds miss day briefs. Age their copies before deriving the
    // psyche, without treating a promotion as a new stop observation.
    const bonds = c?.bonds && readBonds(id, c.bonds);
    if (bonds) refreshBonds({ bonds, ties }, this.sharedAt);
    const knownNews = c && Array.isArray(c.knownNews)
      ? c.knownNews
          .map(x => {
            if (typeof x === 'string') {
              const txt = x.replace(AI_P, ',').trim().slice(0, 160);
              return txt ? { id: 'txt:' + h32(txt).toString(36), text: txt, topic: 'local', bias: 0, t: 0 } : null;
            }
            if (isPlainObj(x) && typeof x.text === 'string') {
              const txt = x.text.replace(AI_P, ',').trim().slice(0, 160);
              if (!txt) return null;
              const nid = typeof x.id === 'string' && x.id.trim()
                ? x.id.replace(AI_P, ',').trim().slice(0, 64)
                : ('txt:' + h32(txt).toString(36));
              return {
                id: nid,
                text: txt,
                topic: typeof x.topic === 'string' && TOPIC_IDS.includes(x.topic) ? x.topic : 'local',
                bias: cl(safeFiniteNum(x.bias, 0), -1, 1),
                t: safeFiniteNum(x.t, 0),
              };
            }
            return null;
          })
          .filter(Boolean)
          .slice(-8)
      : [];
    const socialReliefDay = c && Number.isInteger(c.socialReliefDay) ? c.socialReliefDay : null;
    const brief = this._psycheBrief(id);
    const relief = socialReliefDay != null && socialReliefDay === brief.gameDay;
    const psyche = this._applyPsycheCalibration(
      computeMindPsyche(id, { ...p, ties }, brief, { relief }),
    );
    const opinions = initMindOpinions(id, p.age, psyche.traits);
    if (c && isPlainObj(c.opinions)) {
      for (const [k, v] of Object.entries(c.opinions)) {
        const num = safeFiniteNum(v, NaN);
        if (Number.isFinite(num) && Object.hasOwn(opinions, k)) opinions[k] = Math.max(-1, Math.min(1, num));
      }
    }
    const savedTr = sanitizeTranscript(c?.gTr);
    const grounding = savedTr
      ? this._buildGrounding(id, p, psyche, savedTr)
      : deepClone
        ? (() => {
            const g = this._buildGrounding(id, p, psyche, deepClone.transcript);
            return {
              ...g,
              source: 'deep_corpus',
              expertReflections: deepClone.reflections ? { ...deepClone.reflections } : g.expertReflections,
            };
          })()
        : this._buildGrounding(id, p, psyche, null);
    const reflectionTree = createReflectionTree(id, isPlainObj(c?.rt) ? c.rt : null);
    const m = {
      id, p, mem: new MemoryStream(id, { reflectThreshold: this.reflectThreshold }), thought: '', mood: 0, last: -1,
      psyche, psycheDay: brief.gameDay, opinions, ties, knownNews, socialReliefDay, grounding, reflectionTree, bioSeeded: Boolean(c?.bioSeeded),
    };
    if (deepClone) {
      m.deepPersona = {
        id: deepClone.id,
        sido: deepClone.profile.sido,
        gu: deepClone.profile.gu,
        ageBand: deepClone.profile.ageBand,
        incomeTier: deepClone.profile.incomeTier,
        householdType: deepClone.profile.householdType,
        housingTenure: deepClone.profile.housingTenure,
        dsrRatio: deepClone.profile.dsrRatio,
        speechRegister: deepClone.profile.speechRegister,
        boundedRationality: deepClone.boundedRationality ? { ...deepClone.boundedRationality } : null,
        digitalAdoption: deepClone.digitalAdoption ? { ...deepClone.digitalAdoption } : null,
      };
    }
    if (c) {
      if (consumeCold) this.cold.delete(id);
      if (citizen.test(id) && validHour(c.observedAt)) m.observedAt = c.observedAt;
      if (c.encounter) m.encounter = readEncounter(id, c.encounter);
      if (bonds?.length) m.bonds = bonds;
      if (c.workChoice) m.workChoice = readWorkChoice(id, c.workChoice);
      if (c.circle) m.circle = readCircle(id, c.circle);
      m.mood = cl(safeFiniteNum(c.mood, 0), -1, 1);
      let maxRestoredId = -1;
      if (Array.isArray(c.mem)) {
        const entries = [];
        for (const x of c.mem) {
          if (!Array.isArray(x) || x.length < 5) continue;
          if (typeof x[1] !== 'string') continue;
          const text = x[1].replace(AI_P, ',').slice(0, 200);
          const tVal = safeFiniteNum(x[0], NaN);
          const impVal = safeFiniteNum(x[4], NaN);
          if (!Number.isFinite(tVal) || !Number.isFinite(impVal)) continue;
          const kind = typeof x[2] === 'string' && x[2].trim() ? x[2].trim().slice(0, 32) : 'obs';
          const who = Array.isArray(x[3])
            ? x[3].filter(w => typeof w === 'string' && w.trim()).map(w => w.trim().slice(0, 64))
            : [];
          const imp = cl(Math.round(impVal), 1, 10);
          const ev = x.length >= 6 && Array.isArray(x[5])
            ? [...new Set(x[5].filter(v => Number.isInteger(v) && v >= 0))]
            : null;
          const requestedId = x.length >= 7 && Number.isInteger(x[6]) && x[6] >= 0 ? x[6] : null;
          entries.push({ tVal, text, kind, who, imp, ev, requestedId, finalId: null });
        }

        const usedIds = new Set();
        let maxExplicit = -1;
        for (const e of entries) {
          if (e.requestedId !== null && !usedIds.has(e.requestedId)) {
            e.finalId = e.requestedId;
            usedIds.add(e.requestedId);
            if (e.requestedId > maxExplicit) maxExplicit = e.requestedId;
          }
        }
        let legacyCursor = 0;
        let dupCursor = maxExplicit + 1;
        for (const e of entries) {
          if (e.finalId !== null) continue;
          if (e.requestedId === null) {
            while (usedIds.has(legacyCursor)) legacyCursor++;
            e.finalId = legacyCursor;
            usedIds.add(legacyCursor);
            legacyCursor++;
          } else {
            while (usedIds.has(dupCursor)) dupCursor++;
            e.finalId = dupCursor;
            usedIds.add(dupCursor);
            dupCursor++;
          }
        }
        for (const e of entries) {
          const added = m.mem.add(e.tVal, e.text, e.kind, e.who, e.imp, e.ev);
          added.id = e.finalId;
          if (e.finalId > maxRestoredId) maxRestoredId = e.finalId;
        }
        m.mem.items.sort((a, b) => a.id - b.id);
        m.mem.acc = 0;
      }

      let maxTreeRefId = -1;
      for (const n of reflectionTree.nodes) {
        if (Number.isInteger(n.memId) && n.memId > maxTreeRefId) maxTreeRefId = n.memId;
        if (Array.isArray(n.evidenceIds)) {
          for (const eid of n.evidenceIds) {
            if (Number.isInteger(eid) && eid > maxTreeRefId) maxTreeRefId = eid;
          }
        }
      }
      const savedNextId = Math.max(0, Math.floor(safeFiniteNum(c.nextId, 0)));
      m.mem.nextId = Math.max(m.mem.nextId, savedNextId, maxRestoredId + 1, maxTreeRefId + 1);
      reconcileArchivedEvidence(reflectionTree, new Set(m.mem.items.map(x => x.id)));

      if (reflectionTree.l1Count > 0) {
        m.mem.reflections = Math.max(m.mem.reflections, reflectionTree.l1Count);
      }
    } else if (this.calibration?.moodBias) {
      m.mood = round4(cl(this.calibration.moodBias, -1, 1));
    }
    if (m.mem.items.length === 0 && !m.bioSeeded && Array.isArray(grounding?.anchorMemories)) {
      for (const am of grounding.anchorMemories) {
        m.mem.add(0, am.text, am.kind || 'bio', am.who || [], am.importance ?? 6);
      }
      m.mem.acc = 0;
      m.bioSeeded = true;
    } else if (m.mem.items.length > 0) {
      m.bioSeeded = true;
    }
    m.cognitive = createCognitiveState(m, isPlainObj(c?.cog) ? c.cog : null, this._currentBrief(id));
    const bhInitial = isPlainObj(c?.bh)
      ? c.bh
      : (deepClone && deepClone.behavioralHistory.length > 0
        ? { v: 1, n: deepClone.behavioralHistory.length, q: deepClone.behavioralHistory.length, e: deepClone.behavioralHistory }
        : null);
    m.behavioralHistory = createBehavioralHistory(m, bhInitial, this._currentBrief(id));
    return m;
  }
  demote(id) {
    const m = this.hot.get(id); if (!m) return; this.hot.delete(id); this.demotions++;
    this.cold.set(id, this._serializeMind(m));
    while (this.cold.size > this.coldMax) this.cold.delete(this.cold.keys().next().value);
  }
  // Social and visible-tile packets travel independently. Allow a recent
  // observation of a *different* person, but never replace a later one for
  // this person. Rejected packets must not rehydrate a cold mind.
  _outdated(id, t) {
    if (!citizen.test(id)) return false;
    const prior = this.hot.get(id) ?? this.cold.get(id);
    return !validHour(t) || t < prior?.observedAt || t + 10 / 60 < this.sharedAt;
  }
  observe(id, t, text, kind = 'obs', who = [], importance = 3, profile) {
    if (this._outdated(id, t)) return;
    const m = this.mind(id, profile);
    const cleanText = typeof text === 'string' ? text.replace(AI_P, ',').slice(0, 200) : '';
    const cleanT = safeFiniteNum(t, 0);
    const cleanImp = cl(Math.round(safeFiniteNum(importance, 3)), 1, 10);
    const cleanKind = typeof kind === 'string' && kind ? kind : 'obs';
    m.mem.add(cleanT, cleanText, cleanKind, Array.isArray(who) ? who.filter(w => typeof w === 'string') : [], cleanImp);
    m.mood = Math.max(-1, Math.min(1, m.mood * 0.9 + (/좋|반갑|고마|즐거/.test(cleanText) ? 0.2 : /힘들|싸|화나|막혀/.test(cleanText) ? -0.2 : 0)));
    this._compactMind(m, cleanT);
    const bhObs = recordObservationBehavioralEvent(m, cleanT, cleanText, cleanKind);
    if (bhObs?.recorded) this.behavioralEventsTotal += 1;
    return m;
  }
  applyWorldBrief(brief) {
    const res = ingestWorldBrief(this.hot, brief, this.briefState);
    this.worldBrief = res.brief;
    this.behavioralEventsTotal += Math.max(0, Math.floor(safeFiniteNum(res.behavioralEventsAdded, 0)));
    const briefT = Number.isFinite(res.brief?.gameDay) ? res.brief.gameDay * 24 : 0;
    this.sharedAt = Math.max(this.sharedAt, briefT);
    for (const m of this.hot.values()) {
      refreshBonds(m, briefT);
      this._refreshPsyche(m);
      this._compactMind(m, briefT);
      const current = this._currentBrief(m.id);
      arbitrateGoals(m, current);
      evaluateRoleAndNorms(m, current);
      const rp = evaluateDynamicReplanSync(m, current, briefT, {
        reflectionEnabled: this.ablation.reflectionTree,
      });
      this.replanCountTotal += rp.replansAdded || 0;
      m.cognitive.focus = selectCognitiveFocusSync(
        m,
        current,
        briefT,
        [],
        beliefContextSummary(m.reflectionTree),
      );
    }
    return res;
  }
  // The optional research timer has no authority over game hours. Even
  // running it before the first visit must not age shared memories.
  socialTick(t = 0, opts = {}, researchTimer = false) {
    const o = isPlainObj(opts) ? opts : {};
    const cleanT = safeFiniteNum(t, 0);
    const current = !researchTimer && validHour(cleanT) && cleanT >= this.sharedAt;
    if (current) this.sharedAt = cleanT;
    const maxPairs = Math.max(0, Math.floor(safeFiniteNum(o.maxPairs, 128)));
    const eps = cl(safeFiniteNum(o.eps, 0.45), 0, 2);
    const seed = typeof o.seed === 'string' && o.seed.trim()
      ? o.seed.replace(AI_P, ',').trim().slice(0, 64)
      : Math.floor(safeFiniteNum(o.seed, this.socialRounds + 1));
    const dialogueEnabled =
      o.enableDialogueOrNorms !== false &&
      o.dialogueEnabled !== false &&
      this.ablation.dialogueOrNorms !== false;
    const normsEnabled =
      o.enableDialogueOrNorms !== false &&
      o.normsEnabled !== false &&
      o.enableNormDiffusion !== false &&
      this.ablation.dialogueOrNorms !== false;
    let gatherings = 0, reunions = 0;
    const countGroup = group => {
      if (group) gatherings++;
      if (group === 'reunion') reunions++;
    };
    const res = runSocialRound(this.hot, {
      t: cleanT,
      allowShared: current,
      sharedDay: Math.floor(this.sharedAt / 24),
      beforeExchange: (a, b) => { this._today(a); this._today(b); },
      circleScore: (a, b, t) => circleScore(this.hot, a, b, t, true),
      onEncounter: (a, b, t) => {
        considerWork(a, b, t);
        countGroup(meetNeighbors(this.hot, a, b, t));
      },
      maxPairs,
      eps,
      seed,
      worldBrief: this.worldBrief,
      calibration: this.calibration,
      dialogueEnabled,
      normsEnabled,
    });
    for (const m of this.hot.values()) {
      if (researchTimer && citizen.test(m.id)) continue;
      // A longer lunch can turn into a group without replaying the talk.
      if (current && dialogueEnabled && gatherings < maxPairs && m.visit?.invitation)
        countGroup(joinLater(this.hot, m, cleanT));
      if (m.psyche) this._applyPsycheCalibration(m.psyche);
      this._compactMind(m, cleanT);
      if (normsEnabled) {
        // Goals depend on today's strain and companionship even if this
        // citizen was not paired and no client asked for their snapshot.
        this._today(m);
        const brief = this._currentBrief(m.id);
        evaluateRoleAndNorms(m, brief);
        arbitrateGoals(m, brief);
      }
    }
    this.socialRounds++;
    this.encounters += res.pairs;
    this.normSpreadTotal += Math.max(0, Math.floor(safeFiniteNum(res.normUpdates, 0)));
    this.behavioralEventsTotal += Math.max(0, Math.floor(safeFiniteNum(res.behavioralEventsAdded, 0)));
    if (res.layerCounts && typeof res.layerCounts === 'object') {
      const nextLast = {};
      for (const l of CONTACT_LAYERS) {
        const cnt = Math.max(0, Math.floor(safeFiniteNum(res.layerCounts[l], 0)));
        this.encountersByLayer[l] = (this.encountersByLayer[l] || 0) + cnt;
        nextLast[l] = cnt;
      }
      this.lastRoundLayerCounts = nextLast;
    }
    return { round: this.socialRounds, ...res, ...(gatherings && { gatherings, reunions }) };
  }
  getGrounding(id, profile) {
    const m = this.mind(String(id), profile);
    return m.grounding;
  }
  runPanelSurvey(opts = {}) {
    const res = runCitizenPanel(this.hot, { ...opts, calibration: this.calibration });
    this.latestPanel = res;
    return res;
  }
  applyCalibration(payload = {}) {
    const p = payload && typeof payload === 'object' ? { ...payload } : {};
    const applyVarianceFloor = p.applyVarianceFloor !== false && this.ablation.varianceFloor !== false;
    const calibrateContacts = p.calibrateContacts !== false && this.ablation.contactCalib !== false;
    const hasTargets = Boolean(
      p.targets ||
      p.targetLifeSat != null ||
      p.targetStressRate != null ||
      p.targetLonelyRate != null ||
      p.targetMood != null ||
      p.targetDailyContacts != null,
    );
    if (hasTargets && !p.observed) {
      const cur = this.sentiment();
      p.observed = {
        meanMood: cur.meanMood,
        meanLifeSat: cur.meanLifeSat,
        lonelyRate: cur.lonelyRate,
        stressRate: cur.stressRate,
        dailyContactsMean: cur.contacts?.totalPerDay,
        contactsByLayer: cur.contacts?.byLayer,
      };
    }
    const nudge = applyCalibrationNudge(this.calibration, {
      ...p,
      applyVarianceFloor,
      calibrateContacts,
    });
    this.calibration = nudge.calibration;

    const minds = [...this.hot.values()];
    for (const m of minds) {
      if (m.psyche) this._applyPsycheCalibration(m.psyche);
      if (nudge.applied.moodBias !== 0) {
        m.mood = round4(cl((m.mood || 0) + nudge.applied.moodBias, -1, 1));
      }
    }

    const antiCollapseApplied = restoreTopicDispersion(this.hot, {
      varianceFloor: this.calibration.varianceFloor,
      opinionTopicFloor: this.calibration.opinionTopicFloor,
      enabled: applyVarianceFloor,
      initOpinionFn: initMindOpinions,
    });
    const compactAntiCollapse = {
      triggered: antiCollapseApplied.triggered,
      disabled: antiCollapseApplied.disabled,
      varianceFloor: antiCollapseApplied.varianceFloor,
      opinionTopicFloor: antiCollapseApplied.opinionTopicFloor,
      floorTopicsCount: antiCollapseApplied.floorTopicsCount,
      topics: antiCollapseApplied.topics,
    };
    this.lastAntiCollapse = compactAntiCollapse;
    this.calibration.lastAntiCollapse = compactAntiCollapse;

    return {
      ok: true,
      calibration: { ...this.calibration },
      applied: nudge.applied,
      effectiveGain: nudge.effectiveGain,
      shockDampened: nudge.shockDampened,
      antiCollapseApplied,
      sentiment: this.sentiment(),
      estimated: true,
    };
  }
  sentiment() {
    const cal = this.calibration || defaultCalibrationState();
    const agg = aggregateSentiment(this.hot, {
      sharedDay: Math.floor(this.sharedAt / 24),
      worldBrief: this.worldBrief,
      calibration: cal,
      layerCounts: this.lastRoundLayerCounts,
    });
    const adjusted = agg.sampleCount > 0 ? {
      ...agg,
      lonelyRate: round4(cl(agg.lonelyRate + cal.lonelyBias, 0, 1)),
      stressRate: round4(cl(agg.stressRate + cal.stressBias, 0, 1)),
    } : agg;
    return {
      ...adjusted,
      socialRounds: this.socialRounds,
      encounters: this.encounters,
      encountersByLayer: { ...this.encountersByLayer },
      cognition: aggregateCognition(this.hot, { compact: true, ablation: this.ablation }),
      behavioralHistory: aggregateBehavioralHistory(this.hot, { compact: true }),
      calibration: {
        moodBias: cal.moodBias,
        stressBias: cal.stressBias,
        lonelyBias: cal.lonelyBias,
        lifeSatBias: cal.lifeSatBias,
        varianceFloor: cal.varianceFloor,
        opinionTopicFloor: cal.opinionTopicFloor ?? 0.18,
        contactScale: cal.contactScale ?? 1.0,
        contactLayerScales: cal.contactLayerScales ? { ...cal.contactLayerScales } : Object.fromEntries(CONTACT_LAYERS.map(l => [l, 1])),
        lastAntiCollapse: cal.lastAntiCollapse || this.lastAntiCollapse || null,
        cycles: cal.cycles,
      },
      worldBrief: this.worldBrief ? {
        gameDay: this.worldBrief.gameDay,
        week: this.worldBrief.week,
        weather: this.worldBrief.weather?.label || '맑음',
        topNewsKo: this.worldBrief.topNewsKo,
        topNewsEn: this.worldBrief.topNewsEn,
        cpiYoY: this.worldBrief.cpiYoY,
        unemployment: this.worldBrief.unemployment,
        seoulSat: this.worldBrief.seoulSat,
        nationSat: this.worldBrief.nationSat,
        ...(this.worldBrief.climateEnergy ? { climateEnergy: this.worldBrief.climateEnergy } : {}),
        ...(this.worldBrief.housingCredit ? { housingCredit: this.worldBrief.housingCredit } : {}),
        ...(this.worldBrief.transitLogistics ? { transitLogistics: this.worldBrief.transitLogistics } : {}),
      } : null,
    };
  }
  // one tick for the active set: reflection when due, PIANO cognition step, then one thought each
  async tick(t, ids, profiles = {}) {
    if (validHour(t) && ids.some(id => citizen.test(id))) this.sharedAt = Math.max(this.sharedAt, t);
    this.ticks++;
    const profMap = isPlainObj(profiles) ? profiles : {};
    const accepted = ids.filter(id => !this._outdated(id, t));
    const ms = accepted.map(id => {
      const p = Object.hasOwn(profMap, id) ? profMap[id] : undefined;
      const m = this.mind(id, p);
      observeVisit(m, p, t);
      if (refreshBonds(m, t)) this._refreshPsyche(m);
      observeWork(m, p, t);
      return m;
    });
    const bulletin = this.worldBrief;
    const wbCtx = briefSummary(bulletin);
    const briefKey = bulletin ? `|wb:${bulletin.gameDay}:${h32((bulletin.weather?.label || '') + ':' + (bulletin.topNewsKo || ''))}` : '';
    await Promise.all(ms.map(async m => {
      const wb = this._currentBrief(m.id);
      await this._stepMindReflection(m, t);
      if (this._outdated(m.id, t)) return;
      const act = typeof m.p.activity === 'string' && Object.hasOwn(TH, m.p.activity) ? m.p.activity : pick(ACTS, h32(m.id + ':' + Math.floor(t)));
      const top = m.mem.retrieve(act + ' ' + (m.p.place || ''), t, 3), hb = h32(m.id + ':' + Math.floor(t));
      const ps = m.psyche;
      const bCtx = beliefContextSummary(m.reflectionTree);
      const cogStep = await stepCitizenCognition(
        m,
        wb,
        t,
        { act, top, beliefSummary: bCtx },
        this.brain,
        {
          reflectionEnabled: this.ablation.reflectionTree,
          normsEnabled: this.ablation.dialogueOrNorms,
        },
      );
      if (this._outdated(m.id, t)) return;
      this.cognitiveTicks++;
      this.replanCountTotal += cogStep.replansAdded || 0;
      const bhStep = recordTickBehavioralEvents(m, wb, t, cogStep);
      this.behavioralEventsTotal += bhStep.added || 0;

      const fb = () => {
        if (wb && hb % 4 === 1) {
          if (wb.weather?.heat) return { thought: '날씨가 너무 덥네, 시원한 카페라도 가야겠다' };
          if (wb.weather?.rain) return { thought: '비가 오네, 우산 챙기고 일찍 들어가야지' };
          if (wb.weather?.dust) return { thought: '미세먼지가 심하네, 마스크 쓰고 집에 들어가야지' };
          if (wb.topNewsKo) return { thought: `${wb.topNewsKo.slice(0, 22)}, 다들 이 얘기네` };
        }
        if (ps?.sit === 'lonely' && hb % 5 === 2) return { thought: '오늘은 누구랑 이야기라도 나누고 싶네' };
        if (ps?.stress && ps?.sit?.startsWith('st_') && hb % 5 === 3) return { thought: '요즘 좀 피곤하네, 오늘은 일찍 쉬어야지' };
        if (cogStep?.thought && (cogStep.replanned || hb % 3 === 1)) {
          return { thought: cogStep.thought };
        }
        return {
          thought: top[0] && top[0].importance >= 5 && hb % 3 === 0
            ? `${top[0].text.slice(0, 40)}${top[0].kind === 'reflection' || top[0].kind === 'reflection_l2' ? '' : '... 생각나네'}`
            : pick(TH[act], hb),
        };
      };
      const psCtx = psycheSummary(ps);
      const gCtx = groundingBrief(m.grounding);
      const cogCtx = cogStep
        ? `역할: ${cogStep.role}, 목표: ${cogStep.activeGoal}${cogStep.lastPlanSummary ? `, 계획: ${cogStep.lastPlanSummary.slice(0, 50)}` : ''}`
        : '';
      const extraCtx = [
        psCtx ? `마음: ${psCtx}` : '',
        cogCtx,
        gCtx ? `성찰: ${gCtx}` : '',
        bCtx ? `신념: ${bCtx}` : '',
        wb && wbCtx ? `세상: ${wbCtx}` : '',
      ].filter(Boolean).join('. ');
      const out = await this.brain.ask('thought', `${m.id}:${Math.floor(t)}${wb ? briefKey : ''}`, [
        { role: 'system', content: 'You are a Korean city resident. Given your profile, what you are doing, psyche, role, goal, plan, expert grounding, world news and memories, write one short inner thought in casual Korean (max 30 characters). Use commas, never dashes. JSON {"thought":""}' },
        { role: 'user', content: `${m.p.name || ''}, ${m.p.age || ''}세 ${m.p.job || ''}. 지금 ${act} ${m.p.place || ''}.${extraCtx ? ' ' + extraCtx + '.' : ''} 기억: ${top.map(x => x.text).join(' / ')}` },
      ], fb, j => typeof j.thought === 'string' && j.thought.length > 0 && j.thought.length <= 60);
      // A later observation may have finished while a model was answering.
      if (this._outdated(m.id, t)) return;
      m.thought = (typeof out?.thought === 'string' ? out.thought : pick(TH[act], hb)).replace(AI_P, ','); m.last = t; this.thoughts++;
    }));
    // Each returned ID acknowledges this observation to the bridge. A
    // newer observation can supersede it while another mind is thinking.
    return this.snapshot(accepted.filter(id => !this._outdated(id, t)));
  }
  // L3: a player talks to this person; the reply draws on retrieved memories, and both lines become memories
  async chat(id, t, text, profile) {
    const cleanInput = typeof text === 'string' ? text.replace(AI_P, ',') : '';
    const shared = citizen.test(id);
    const late = this._outdated(id, t) || (shared && Math.floor(t / 24) < Math.floor(this.sharedAt / 24));
    // Conversation hints persist in a hot profile. Keep research overrides
    // out of shared chats, including aliases for family size, sex and work.
    if (late) profile = undefined;
    else if (shared && isPlainObj(profile)) {
      profile = { ...profile };
      for (const key of ['relief', 'friend', 'sx', 'emp', 'fz']) delete profile[key];
    }
    const m = this.mind(id, profile);
    const day = m.psycheDay;
    const top = m.mem.retrieve(cleanInput, t, 4), hb = h32(id + ':' + cleanInput);
    const topic = interest(cleanInput);
    const perspective = topic && describe(socialFacts(m, this.sharedAt, this.hot), topic, !/[가-힣]/.test(cleanInput));
    m.mem.add(t, `플레이어가 "${cleanInput.slice(0, 80)}"라고 말했다`, 'chat', ['player'], 5);
    const knows = m.mem.items.some(x => x.who.includes('player') && x.t < t);
    const wb = this._currentBrief(id);
    const ps = m.psyche;
    const wbCtx = briefSummary(wb);
    const psCtx = psycheSummary(ps);
    const gCtx = groundingBrief(m.grounding);
    const bCtx = beliefContextSummary(m.reflectionTree);
    const cog = m.cognitive;
    const cogCtx = cog
      ? `역할: ${cog.role}, 목표: ${cog.activeGoal}${cog.lastPlanSummary ? `, 계획: ${cog.lastPlanSummary.slice(0, 60)}` : ''}`
      : '';
    const briefKey = wb ? `|wb:${wb.gameDay}:${h32((wb.weather?.label || '') + ':' + (wb.topNewsKo || ''))}` : '';
    const fb = () => {
      const base = knows
        ? pick(['또 만났네요. 지난번 얘기 기억해요.', '어, 반가워요. 요즘 어떻게 지내요?'], hb)
        : pick(['안녕하세요. 이 동네 처음이세요?', '네, 무슨 일이세요?'], hb);
      let extra = '';
      if (wb?.weather?.rain) extra = ' 오늘 비가 와서 길이 좀 미끄럽네요.';
      else if (wb?.weather?.heat) extra = ' 날씨가 꽤 더워서 다들 힘들어하네요.';
      else if (wb?.weather?.dust) extra = ' 미세먼지가 심해서 목이 좀 칼칼하네요.';
      else if (wb?.topNewsKo) extra = ` 요즘 ${wb.topNewsKo.slice(0, 26)} 이야기가 많더라고요.`;
      else if (ps?.lonely && !knows) extra = ' 혼자 지내다 보니 이렇게 말 걸어 주셔서 반갑네요.';
      else if (ps?.stress) extra = ' 요즘 신경 쓸 일이 좀 많네요.';
      else if (cog?.focus?.speechCue) extra = ` ${cog.focus.speechCue}`;
      const gLine = groundingChatExcerpt(m.grounding, cleanInput);
      if (gLine) {
        extra = (wb?.weather?.rain || wb?.weather?.heat || wb?.weather?.dust)
          ? `${extra} ${gLine}`
          : ` ${gLine}`;
      }
      return { reply: base + extra };
    };
    // A question about an observed relationship can be answered locally,
    // without disclosing a friend's identity to a model or guessing a job offer.
    const out = perspective ? { reply: perspective } : await this.brain.ask('chat', `${id}:${t}:${h32(cleanInput)}${briefKey}`, [
      { role: 'system', content: `You are ${m.p.name || 'a resident'}, ${m.p.age || ''} year old ${m.p.job || ''} in Korea. Reply in natural polite Korean in one or two sentences, consistent with your memories, life story grounding, civic role, daily plan, psyche and current city context. Use commas, never dashes. JSON {"reply":""}` },
      { role: 'user', content: `${psCtx ? `마음: ${psCtx}\n` : ''}${cogCtx ? `인지: ${cogCtx}\n` : ''}${gCtx ? `성찰: ${gCtx}\n` : ''}${bCtx ? `신념: ${bCtx}\n` : ''}${wbCtx ? `세상: ${wbCtx}\n` : ''}기억: ${top.map(x => x.text).join(' / ') || '없음'}\n플레이어: ${cleanInput}` },
    ], fb, j => typeof j.reply === 'string' && j.reply.length > 0);
    const rawReply = typeof out?.reply === 'string' ? out.reply : fb().reply;
    const reply = String(rawReply).replace(AI_P, ',');
    m.mem.add(t, `플레이어에게 "${reply.slice(0, 80)}"라고 답했다`, 'chat', ['player'], 4);
    this._compactMind(m, t);
    // Deliver a slow answer, but credit a conversation only on the day
    // it began. A reply cannot move the shared clock or replace newer help.
    if (ps?.lonely && !late && (!shared || day === this._psycheBrief(id).gameDay)) {
      m.socialReliefDay = day ?? Math.floor(t / 24);
      this._refreshPsyche(m);
    }
    return { reply, knows, memories: top.map(x => x.text) };
  }
  getReflectionTree(id, profile) {
    const m = this.mind(String(id), profile);
    return inspectReflectionTree(m, { maxMemories: this.maxMemories });
  }
  async reflectMind(id, opts = {}) {
    const o = isPlainObj(opts) ? opts : {};
    const m = this.mind(String(id), o.profile);
    const t = safeFiniteNum(o.t, m.last >= 0 ? m.last : 0);
    const stepRes = await this._stepMindReflection(m, t, {
      force: o.force !== false,
      forceL2: Boolean(o.forceL2),
      compact: o.compact !== false,
    });
    if (stepRes.reflectedL1 > 0 || stepRes.reflectedL2 > 0) {
      const rp = evaluateDynamicReplanSync(m, this._currentBrief(m.id), t, {
        reflectionEnabled: this.ablation.reflectionTree,
      });
      this.replanCountTotal += rp.replansAdded || 0;
    }
    return {
      ok: true,
      ...stepRes,
      tree: inspectReflectionTree(m, { maxMemories: this.maxMemories }),
      estimated: true,
    };
  }
  getCognition(id, profile, opts = {}) {
    const sid = String(id);
    const o = isPlainObj(opts) ? opts : {};
    if (o.promote === false) {
      if (this.hot.has(sid)) {
        return { ...inspectCitizenCognition(this.hot.get(sid), this._currentBrief(sid)), promoted: true };
      }
      const ephemeral = this._instantiateMind(sid, sanitizeProfile(profile), { consumeCold: false });
      return { ...inspectCitizenCognition(ephemeral, this._currentBrief(sid)), promoted: false };
    }
    const m = this.mind(sid, profile);
    return inspectCitizenCognition(m, this._currentBrief(sid));
  }
  cognitionSummary() {
    return aggregateCognition(this.hot, {
      cognitiveTicks: this.cognitiveTicks,
      ablation: this.ablation,
    });
  }
  getBehavioralHistory(id, profile, opts = {}) {
    const sid = String(id);
    const o = isPlainObj(opts) ? opts : {};
    if (o.promote === false) {
      if (this.hot.has(sid)) {
        return { ...inspectBehavioralHistory(this.hot.get(sid), this.worldBrief), promoted: true };
      }
      const ephemeral = this._instantiateMind(sid, sanitizeProfile(profile), { consumeCold: false });
      return { ...inspectBehavioralHistory(ephemeral, this.worldBrief), promoted: false };
    }
    const m = this.mind(sid, profile);
    return inspectBehavioralHistory(m, this.worldBrief);
  }
  behavioralHistorySummary() {
    return aggregateBehavioralHistory(this.hot, {
      behavioralEventsTotal: this.behavioralEventsTotal,
      worldBrief: this.worldBrief,
    });
  }
  personaCorpusStats() {
    let promotedHotCount = 0;
    for (const m of this.hot.values()) {
      if (m.deepPersona) promotedHotCount += 1;
    }
    return {
      ...getPersonaCorpusStats(this.personaCorpusPath),
      promotedHotCount,
    };
  }
  personaSample(id = null, format = 'prose') {
    if (typeof format !== 'string' || !PERSONA_SAMPLE_FORMATS.includes(format)) {
      return {
        status: 400,
        body: {
          ok: false,
          error: 'bad_request',
          detail: 'format must be one of: prose, nemotron, full',
          estimated: true,
        },
      };
    }
    const corpus = this.personaCorpusPath !== null ? loadPersonaCorpus(this.personaCorpusPath) : null;
    if (!corpus || !corpus.loaded || corpus.personas.length === 0) {
      return {
        status: 404,
        body: {
          ok: false,
          error: 'not_found',
          detail: 'persona corpus unavailable',
          estimated: true,
        },
      };
    }
    const p = (id === null || id === undefined)
      ? corpus.personas[0]
      : (corpus.byId.get(id) || null);
    if (!p) {
      return {
        status: 404,
        body: {
          ok: false,
          error: 'not_found',
          detail: 'persona not found',
          estimated: true,
        },
      };
    }

    const narr = (p.narratives && p.narratives.persona && p.narratives.professional && p.narratives.dailyCivic)
      ? {
          persona: p.narratives.persona,
          professional: p.narratives.professional,
          dailyCivic: p.narratives.dailyCivic,
        }
      : composeKoreanNarratives(p);
    const systemPrompt = (typeof p.narratives?.systemPrompt === 'string' && p.narratives.systemPrompt)
      ? p.narratives.systemPrompt
      : buildPersonaPrompt(p, { style: 'compact' });

    const birthYear = Number.isFinite(p.birthYear) ? p.birthYear : (2026 - p.age);
    const hobbies = Array.isArray(p.hobbies) ? p.hobbies.slice() : [];
    const skills = Array.isArray(p.skills) ? p.skills.slice() : [];

    const envelope = {
      ok: true,
      id: p.id,
      format,
      schema: corpus.schema,
      schemaVersion: corpus.schemaVersion ?? 0,
      synthetic: true,
      estimated: true,
      piiFree: true,
      liveMutated: false,
    };

    if (format === 'nemotron') {
      return {
        status: 200,
        body: {
          ...envelope,
          persona: {
            uuid: p.id,
            name: p.name,
            age: p.age,
            birth_year: birthYear,
            sex: p.sex,
            province: p.sido,
            district: p.gu || p.sido,
            marital_status: p.maritalStatus ?? null,
            education_level: p.educationLevel ?? null,
            household_type: p.householdType,
            housing_type: p.housingType ?? null,
            housing_tenure: p.housingTenure,
            occupation: p.job,
            hobbies_and_interests: hobbies.join(', '),
            skills: skills.join(', '),
            career_goals_and_ambitions: p.careerGoal ?? null,
            persona: narr.persona,
            professional_persona: narr.professional,
            daily_civic_persona: narr.dailyCivic,
          },
        },
      };
    }

    if (format === 'full') {
      const iv = p.interview;
      const clonedInterview = iv
        ? {
            questions: Array.isArray(iv.questions)
              ? iv.questions.map(q => ({ q: q.q, text: q.text, a: q.a }))
              : [],
            reflections: iv.reflections
              ? {
                  psychologist: iv.reflections.psychologist,
                  economist: iv.reflections.economist,
                  sociologist: iv.reflections.sociologist,
                }
              : null,
          }
        : null;
      return {
        status: 200,
        body: {
          ...envelope,
          persona: {
            id: p.id,
            name: p.name,
            age: p.age,
            birthYear,
            ageBand: p.ageBand,
            sex: p.sex,
            sido: p.sido,
            gu: p.gu ?? null,
            sigunguType: p.sigunguType ?? null,
            maritalStatus: p.maritalStatus ?? null,
            educationLevel: p.educationLevel ?? null,
            employed: Boolean(p.employed),
            employmentStatus: p.employmentStatus ?? null,
            job: p.job,
            ksco: p.ksco ?? null,
            ksic: p.ksic ?? null,
            ksicCode: p.ksicCode ?? null,
            incomeTier: p.incomeTier,
            incManKrw: p.incManKrw,
            householdType: p.householdType,
            fz: p.fz,
            housingType: p.housingType ?? null,
            housingTenure: p.housingTenure,
            dsrRatio: p.dsrRatio,
            workH: p.workH,
            commH: p.commH,
            speechRegister: p.speechRegister,
            hobbies,
            skills,
            careerGoal: p.careerGoal ?? null,
            digitalAdoption: p.digitalAdoption ? { ...p.digitalAdoption } : null,
            psyche: p.psyche
              ? { ...p.psyche, b5: p.psyche.b5 ? { ...p.psyche.b5 } : null }
              : null,
            boundedRationality: p.boundedRationality ? { ...p.boundedRationality } : null,
            behavioralHistory: Array.isArray(p.behavioralHistory)
              ? p.behavioralHistory.map(ev => ({
                  t: ev.t,
                  domain: ev.domain,
                  action: ev.action,
                  outcome: ev.outcome,
                  magnitude: ev.magnitude,
                  context: ev.context,
                }))
              : [],
            narratives: { ...narr, systemPrompt },
            interview: clonedInterview,
            systemPrompt,
            synthetic: true,
            estimated: true,
            piiFree: true,
          },
        },
      };
    }

    // Default format === 'prose'
    return {
      status: 200,
      body: {
        ...envelope,
        persona: {
          id: p.id,
          name: p.name,
          age: p.age,
          ageBand: p.ageBand,
          birthYear,
          sex: p.sex,
          sido: p.sido,
          gu: p.gu ?? null,
          maritalStatus: p.maritalStatus ?? null,
          educationLevel: p.educationLevel ?? null,
          householdType: p.householdType,
          housingType: p.housingType ?? null,
          housingTenure: p.housingTenure,
          job: p.job,
          incomeTier: p.incomeTier,
          speechRegister: p.speechRegister,
          hobbies,
          skills,
          careerGoal: p.careerGoal ?? null,
          narratives: { ...narr },
          systemPrompt,
        },
      },
    };
  }
  runDecisionStudio(payload = {}) {
    return runDecisionStudio(payload, {
      liveMinds: this.hot,
      worldBrief: this.worldBrief,
      calibration: this.calibration,
      personaCorpusPath: this.personaCorpusPath,
    });
  }
  runPPICalibration(payload = {}) {
    return runPPICalibration(payload);
  }
  runTwinAudit(opts = {}) {
    const res = runTwinDistortionAudit(this.hot, opts, {
      defaultPersonaCorpusPath: this.personaCorpusPath,
    });
    const isDefaultQuery = Boolean(
      res &&
      res.ok === true &&
      res.source === 'deep_personas' &&
      res.seed === 2026 &&
      res.sampleCount === MAX_AUDIT_SAMPLE &&
      Array.isArray(res.tierProgression) &&
      res.tierProgression.length > 0,
    );
    if (isDefaultQuery) {
      this.latestTwinAudit = res;
    }
    return res;
  }
  snapshot(ids) {
    const o = {};
    if (!Array.isArray(ids)) return o;
    for (const id of ids) {
      if (typeof id !== 'string' || !id || DANGEROUS_KEYS.has(id)) continue;
      const m = this.hot.get(id);
      if (m) {
        this._today(m);
        const moodVal = +m.mood.toFixed(2);
        const facts = socialFacts(m, this.sharedAt, this.hot);
        o[id] = {
          ...facts,
          thought: presentMoment(facts) ?? m.thought,
          mood: moodVal === 0 ? 0 : moodVal,
          memories: m.mem.items.length,
          reflections: m.mem.reflections,
          l2Beliefs: m.reflectionTree ? m.reflectionTree.nodes.filter(n => n.level === 2).length : 0,
          sit: m.psyche?.sit || 'ok',
          ties: tieCount(m.ties),
          role: m.cognitive?.role || 'quiet_observer',
          activeGoal: m.cognitive?.activeGoal || 'routine_stability',
          replanCount: m.cognitive?.replanCount || 0,
          behavioralEvents: m.behavioralHistory?.events?.length || 0,
        };
      }
    }
    return o;
  }
  stats() {
    let groundedCount = 0;
    let totalMem = 0;
    let totalBhEvents = 0;
    let deepPersonasPromoted = 0;
    for (const m of this.hot.values()) {
      if (m.grounding) groundedCount++;
      if (m.deepPersona) deepPersonasPromoted++;
      totalMem += m.mem?.items?.length || 0;
      totalBhEvents += m.behavioralHistory?.events?.length || 0;
    }
    const avgMemoriesPerHotMind = this.hot.size > 0 ? Math.round((totalMem / this.hot.size) * 100) / 100 : 0;
    const avgBehavioralEventsPerHotMind = this.hot.size > 0 ? Math.round((totalBhEvents / this.hot.size) * 100) / 100 : 0;
    return {
      hot: this.hot.size,
      cold: this.cold.size,
      promotions: this.promotions,
      demotions: this.demotions,
      ticks: this.ticks,
      thoughts: this.thoughts,
      brain: this.brain.name,
      calls: this.brain.calls,
      cacheHits: this.brain.hits,
      maxInflight: this.brain.maxInflight,
      failures: this.brain.failures,
      heapMB: Math.round(process.memoryUsage().heapUsed / 1048576),
      socialRounds: this.socialRounds,
      encounters: this.encounters,
      encountersByLayer: { ...this.encountersByLayer },
      hasWorldBrief: Boolean(this.worldBrief),
      checkpointCount: this.checkpointCount,
      calibrationCycles: this.calibration.cycles,
      hasLatestPanel: Boolean(this.latestPanel),
      hasLatestTwinAudit: Boolean(this.latestTwinAudit),
      groundedCount,
      deepPersonasPromoted,
      personaCorpusLoaded: isPersonaCorpusLoaded(this.personaCorpusPath),
      maxMemories: this.maxMemories,
      reflectionL1Total: this.reflectionL1Total,
      reflectionL2Total: this.reflectionL2Total,
      compactionsTotal: this.compactionsTotal,
      avgMemoriesPerHotMind,
      cognitiveTicks: this.cognitiveTicks,
      replanCountTotal: this.replanCountTotal,
      normSpreadTotal: this.normSpreadTotal,
      behavioralEventsTotal: this.behavioralEventsTotal,
      avgBehavioralEventsPerHotMind,
      ablation: { ...this.ablation },
    };
  }
  save(file) {
    if (!file) return { ok: false, count: 0, checkpointCount: this.checkpointCount };
    const combined = new Map(this.cold);
    for (const [id, m] of this.hot.entries()) combined.set(id, this._serializeMind(m));
    const abs = path.resolve(file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const tmp = `${abs}.tmp.${process.pid}.${Date.now()}`;
    // A round without observations can advance time too. Include the
    // shared clock once, keeping the existing [id, summary] line format.
    let clockSaved = false;
    const lines = [...combined.entries()].map(([id, c]) => {
      if (!clockSaved && citizen.test(id)) {
        clockSaved = true;
        return JSON.stringify([id, { ...c, sharedAt: this.sharedAt }]);
      }
      return JSON.stringify([id, c]);
    }).join('\n');
    fs.writeFileSync(tmp, lines ? lines + '\n' : '', 'utf8');
    fs.renameSync(tmp, abs);
    this.checkpointCount++;
    return { ok: true, file: abs, count: combined.size, checkpointCount: this.checkpointCount };
  }
  load(file) {
    if (!file || !fs.existsSync(file)) return { loaded: 0, skipped: true };
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw || !raw.trim()) return { loaded: 0, skipped: false };
    let loaded = 0;
    for (const l of raw.split('\n')) {
      const s = l.trim();
      if (!s) continue;
      try {
        const parsed = JSON.parse(s);
        if (!Array.isArray(parsed) || parsed.length < 2) continue;
        const [id, c] = parsed;
        if (typeof id !== 'string' || !id || !c || typeof c !== 'object') continue;
        if (citizen.test(id)) {
          if (validHour(c.observedAt)) this.sharedAt = Math.max(this.sharedAt, c.observedAt);
          if (validHour(c.sharedAt)) this.sharedAt = Math.max(this.sharedAt, c.sharedAt);
          delete c.sharedAt;
        }
        this.cold.set(id, c);
        loaded++;
        while (this.cold.size > this.coldMax) this.cold.delete(this.cold.keys().next().value);
      } catch {
        // Ignore malformed lines cleanly.
      }
    }
    return { loaded, skipped: false };
  }
}

// Profile derived only from the id (deterministic), for ids the caller never described
const SUR = '김이박최정강조윤장임', GIV = ['민준', '서연', '도윤', '지우', '하준', '서윤', '은우', '지민', '현우', '수아'], JOBS = ['회사원', '자영업', '학생', '은퇴', '간호사', '배달 기사', '교사'];
export function defaultProfile(id) { const h = h32(String(id)); return { name: SUR[h % 10] + GIV[(h >>> 4) % 10], age: 18 + (h >>> 8) % 62, job: pick(JOBS, h >>> 12), estimated: true }; }

// Minimal HTTP API around a MindService (no dependencies)
export function serve(ms, port = 8787, opts = {}) {
  const stateFile = opts.stateFile || ms.stateFile || null;
  if (opts.servedOnly && !['127.0.0.1','::1','localhost'].includes(opts.host)) {
    throw new Error('Shared mind service requires loopback');
  }
  const MAX_BODY_BYTES = 1024 * 1024;
  const PAYLOAD_TOO_LARGE = Symbol('payload_too_large');
  const body = req => new Promise(r => {
    let chunks = [];
    let bytes = 0;
    let tooLarge = false;
    let done = false;
    const finish = val => {
      if (done) return;
      done = true;
      r(val);
    };
    req.on('data', d => {
      if (tooLarge) return;
      const buf = Buffer.isBuffer(d) ? d : Buffer.from(String(d));
      bytes += buf.length;
      if (bytes > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks = [];
        finish(PAYLOAD_TOO_LARGE);
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (tooLarge) return finish(PAYLOAD_TOO_LARGE);
      const s = Buffer.concat(chunks).toString('utf8');
      if (!s.trim()) return finish({});
      try { finish(JSON.parse(s)); } catch { finish(null); }
    });
    req.on('error', () => finish(null));
  });
  const srv = http.createServer(async (req, res) => {
    const send = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }); res.end(JSON.stringify(o)); };
    try {
      const u = new URL(req.url, 'http://x');
      if (opts.servedOnly && ('origin' in req.headers || 'sec-fetch-site' in req.headers)) {
        return send(403, { ok: false, error: 'use the world gateway' });
      }
      if (req.method === 'OPTIONS') return send(204, {});
      if (req.method === 'GET' && u.pathname === '/healthz') return send(200, { ok: true, ...ms.stats() });
      if (req.method === 'GET' && u.pathname === '/stats') return send(200, ms.stats());
      if (req.method === 'GET' && u.pathname === '/sentiment') return send(200, ms.sentiment());
      if (req.method === 'GET' && u.pathname === '/personas/stats') return send(200, ms.personaCorpusStats());
      if (req.method === 'GET' && u.pathname === '/personas/sample') {
        const rawUrl = typeof req.url === 'string' ? req.url : '';
        const hashIdx = rawUrl.indexOf('#');
        const beforeHash = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl;
        const qPos = beforeHash.indexOf('?');
        if (qPos >= 0) {
          const rawQ = beforeHash.slice(qPos + 1);
          let badEncoding = false;
          for (let i = 0; i < rawQ.length; i++) {
            if (rawQ.charCodeAt(i) > 0x7f) {
              badEncoding = true;
              break;
            }
          }
          if (!badEncoding && /%(?:$|[^0-9a-fA-F]|[0-9a-fA-F](?:$|[^0-9a-fA-F]))/.test(rawQ)) {
            badEncoding = true;
          }
          if (!badEncoding && rawQ.length > 0) {
            const segs = rawQ.split('&');
            for (let i = 0; i < segs.length && !badEncoding; i++) {
              const seg = segs[i];
              if (!seg) continue;
              const eq = seg.indexOf('=');
              const parts = eq >= 0 ? [seg.slice(0, eq), seg.slice(eq + 1)] : [seg];
              for (let j = 0; j < parts.length; j++) {
                try {
                  decodeURIComponent(parts[j].replace(/\+/g, '%20'));
                } catch {
                  badEncoding = true;
                  break;
                }
              }
            }
          }
          if (badEncoding) {
            return send(400, { ok: false, error: 'bad_request', detail: 'malformed query encoding', estimated: true });
          }
        }
        const allowedQ = new Set(['id', 'format']);
        const seenQ = new Set();
        let reqId = null;
        let reqFmt = 'prose';
        for (const [k, rawV] of u.searchParams.entries()) {
          if (!allowedQ.has(k)) {
            return send(400, { ok: false, error: 'bad_request', detail: 'unknown query parameter', estimated: true });
          }
          if (seenQ.has(k)) {
            return send(400, { ok: false, error: 'bad_request', detail: `duplicate ${k} parameter`, estimated: true });
          }
          seenQ.add(k);
          if (typeof rawV !== 'string' || rawV.length > MAX_RAW_ID_LEN) {
            return send(400, { ok: false, error: 'bad_request', detail: `${k} exceeds maximum length`, estimated: true });
          }
          if (CONTROL_CHAR_RE.test(rawV) || HAS_AI_P.test(rawV) || LONE_SURROGATE_RE.test(rawV)) {
            return send(400, { ok: false, error: 'bad_request', detail: `${k} contains invalid characters`, estimated: true });
          }
          if (k === 'id') {
            const validId = parseValidId(rawV);
            if (!validId) {
              return send(400, { ok: false, error: 'bad_request', detail: 'valid id required', estimated: true });
            }
            reqId = validId;
          } else if (k === 'format') {
            const fmt = rawV.trim();
            if (!PERSONA_SAMPLE_FORMATS.includes(fmt)) {
              return send(400, { ok: false, error: 'bad_request', detail: 'format must be one of: prose, nemotron, full', estimated: true });
            }
            reqFmt = fmt;
          }
        }
        const out = ms.personaSample(reqId, reqFmt);
        return send(out.status, out.body);
      }
      if (req.method === 'GET' && u.pathname === '/decision-studio/templates') {
        return send(200, { ok: true, templates: listDecisionStudioTemplates(), estimated: true });
      }
      if (req.method === 'GET' && u.pathname === '/ppi-calibrate/benchmarks') {
        return send(200, { ok: true, cells: listBenchmarkCells(), estimated: true });
      }
      if (req.method === 'GET' && u.pathname === '/snapshot') {
        const rawIds = (u.searchParams.get('ids') || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 500);
        if (rawIds.some(id => HAS_AI_P.test(id))) return send(400, { error: 'valid ids required' });
        return send(200, ms.snapshot(rawIds));
      }
      if (req.method === 'GET' && u.pathname === '/grounding') {
        const id = parseValidId(u.searchParams.get('id'));
        if (!id) return send(400, { error: 'valid id required' });
        return send(200, ms.getGrounding(id));
      }
      if (req.method === 'GET' && u.pathname === '/reflections') {
        const id = parseValidId(u.searchParams.get('id'));
        if (!id) return send(400, { error: 'valid id required' });
        return send(200, ms.getReflectionTree(id));
      }
      if (req.method === 'GET' && u.pathname === '/cognition') {
        if (u.searchParams.has('id')) {
          const id = parseValidId(u.searchParams.get('id'));
          if (!id) return send(400, { error: 'valid id required' });
          return send(200, ms.getCognition(id, undefined, { promote: false }));
        }
        return send(200, ms.cognitionSummary());
      }
      if (req.method === 'GET' && u.pathname === '/behavioral-history') {
        if (u.searchParams.has('id')) {
          const allIds = u.searchParams.getAll('id');
          if (allIds.length !== 1) {
            return send(400, { ok: false, error: 'bad_request', detail: 'duplicate id parameter', estimated: true });
          }
          const rawId = allIds[0];
          if (typeof rawId !== 'string') {
            return send(400, { ok: false, error: 'bad_request', detail: 'valid id required', estimated: true });
          }
          if (rawId.length > MAX_RAW_ID_LEN) {
            return send(400, { ok: false, error: 'bad_request', detail: 'id exceeds maximum raw length', estimated: true });
          }
          if (CONTROL_CHAR_RE.test(rawId)) {
            return send(400, { ok: false, error: 'bad_request', detail: 'id contains control characters', estimated: true });
          }
          const id = parseValidId(rawId);
          if (!id) {
            return send(400, { ok: false, error: 'bad_request', detail: 'valid id required', estimated: true });
          }
          return send(200, ms.getBehavioralHistory(id, undefined, { promote: false }));
        }
        return send(200, ms.behavioralHistorySummary());
      }
      if (req.method === 'GET' && u.pathname === '/panel-survey/latest') {
        if (ms.latestPanel) return send(200, ms.latestPanel);
        return send(200, ms.runPanelSurvey({}));
      }
      if (req.method === 'GET' && u.pathname === '/twin-audit') {
        const LONE_SURR = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/;
        const allowedQ = new Set(['source', 'seed', 'maxSample', 'refresh']);
        const seenQ = new Set();
        const opts = {};
        let refresh = false;
        for (const [k, rawV] of u.searchParams.entries()) {
          if (!allowedQ.has(k)) {
            return send(400, { ok: false, error: 'bad_request', detail: 'unknown query parameter', estimated: true });
          }
          if (seenQ.has(k)) {
            return send(400, { ok: false, error: 'bad_request', detail: `duplicate ${k} parameter`, estimated: true });
          }
          seenQ.add(k);
          if (typeof rawV !== 'string' || rawV.length > MAX_RAW_ID_LEN) {
            return send(400, { ok: false, error: 'bad_request', detail: `${k} exceeds maximum length`, estimated: true });
          }
          if (CONTROL_CHAR_RE.test(rawV) || HAS_AI_P.test(rawV) || LONE_SURR.test(rawV)) {
            return send(400, { ok: false, error: 'bad_request', detail: `${k} contains invalid characters`, estimated: true });
          }
          const v = rawV.trim();
          if (k === 'source') {
            if (!AUDIT_SOURCES.includes(v)) {
              return send(400, { ok: false, error: 'bad_request', detail: `source must be one of: ${AUDIT_SOURCES.join(', ')}`, estimated: true });
            }
            opts.source = v;
          } else if (k === 'seed') {
            if (!/^-?\d+$/.test(v)) {
              return send(400, { ok: false, error: 'bad_request', detail: 'seed must be an integer', estimated: true });
            }
            const sv = Number(v);
            if (!Number.isSafeInteger(sv)) {
              return send(400, { ok: false, error: 'bad_request', detail: 'seed must be a safe integer', estimated: true });
            }
            opts.seed = sv === 0 ? 0 : sv;
          } else if (k === 'maxSample') {
            if (!/^\d+$/.test(v)) {
              return send(400, { ok: false, error: 'bad_request', detail: `maxSample must be an integer in [${MIN_AUDIT_SAMPLE}, ${MAX_AUDIT_SAMPLE}]`, estimated: true });
            }
            const mv = Number(v);
            if (!Number.isSafeInteger(mv) || mv < MIN_AUDIT_SAMPLE || mv > MAX_AUDIT_SAMPLE) {
              return send(400, { ok: false, error: 'bad_request', detail: `maxSample must be an integer in [${MIN_AUDIT_SAMPLE}, ${MAX_AUDIT_SAMPLE}]`, estimated: true });
            }
            opts.maxSample = mv;
          } else if (k === 'refresh') {
            const low = v.toLowerCase();
            if (low === '1' || low === 'true' || low === 'yes') refresh = true;
            else if (low === '0' || low === 'false' || low === 'no') refresh = false;
            else {
              return send(400, { ok: false, error: 'bad_request', detail: 'refresh must be boolean', estimated: true });
            }
          }
        }
        const isDefault = opts.source === undefined && opts.seed === undefined && opts.maxSample === undefined;
        if (isDefault && !refresh && ms.latestTwinAudit) {
          return send(200, ms.latestTwinAudit);
        }
        const out = ms.runTwinAudit(opts);
        return send(out.ok ? 200 : 400, out);
      }
      if (req.method === 'GET' && u.pathname === '/calibration') {
        return send(200, { ok: true, ...ms.calibration, estimated: true });
      }
      if (req.method === 'POST') {
        const b = await body(req);
        if (b === PAYLOAD_TOO_LARGE) {
          return send(413, { ok: false, error: 'payload_too_large', detail: 'request body exceeds 1 MiB limit', estimated: true });
        }
        if (!isPlainObj(b)) return send(400, { error: 'json object required' });
        if (u.pathname === '/decision-studio') {
          const out = ms.runDecisionStudio(b);
          return send(out.ok ? 200 : 400, out);
        }
        if (u.pathname === '/ppi-calibrate') {
          const out = ms.runPPICalibration(b);
          return send(out.ok ? 200 : 400, out);
        }
        if (u.pathname === '/observe') {
          const id = parseValidId(b.id);
          if (!id) return send(400, { error: 'valid id required' });
          const text = typeof b.text === 'string' ? b.text : '';
          const kind = typeof b.kind === 'string' && b.kind.trim() ? b.kind.trim().replace(AI_P, ',') : 'obs';
          const who = Array.isArray(b.who) ? b.who.filter(w => typeof w === 'string').map(w => w.replace(AI_P, ',').slice(0, 64)) : [];
          ms.observe(id, safeFiniteNum(b.t, 0), text, kind, who, safeFiniteNum(b.importance, 3), b.profile);
          return send(200, { ok: true });
        }
        if (u.pathname === '/tick') {
          if (!Array.isArray(b.ids)) return send(400, { error: 'ids array required' });
          if (b.ids.some(x => typeof x === 'string' && HAS_AI_P.test(x))) return send(400, { error: 'valid ids required' });
          const ids = b.ids.map(parseValidId).filter(Boolean).slice(0, 2000);
          return send(200, await ms.tick(safeFiniteNum(b.t, 0), ids, isPlainObj(b.profiles) ? b.profiles : {}));
        }
        if (u.pathname === '/chat') {
          const id = parseValidId(b.id);
          if (!id) return send(400, { error: 'valid id required' });
          const text = typeof b.text === 'string' ? b.text.slice(0, 300) : '';
          return send(200, await ms.chat(id, safeFiniteNum(b.t, 0), text, b.profile));
        }
        if (u.pathname === '/reflect') {
          const id = parseValidId(b.id);
          if (!id) return send(400, { error: 'valid id required' });
          if (Object.hasOwn(b, 't') && b.t !== undefined && !isValidFiniteInput(b.t)) {
            return send(400, { error: 't must be a finite number' });
          }
          if (Object.hasOwn(b, 'profile') && b.profile !== undefined && b.profile !== null && !isPlainObj(b.profile)) {
            return send(400, { error: 'profile must be a plain object' });
          }
          return send(200, await ms.reflectMind(id, b));
        }
        if (u.pathname === '/world-brief') return send(200, ms.applyWorldBrief(b));
        if (u.pathname === '/social-tick') return send(200, ms.socialTick(safeFiniteNum(b.t, 0), b));
        if (u.pathname === '/panel-survey') return send(200, ms.runPanelSurvey(b));
        if (u.pathname === '/calibrate') return send(200, ms.applyCalibration(b));
        if (u.pathname === '/checkpoint') {
          if (!stateFile) return send(200, { ok: true, saved: false, reason: 'no stateFile configured', checkpointCount: ms.checkpointCount });
          const r = ms.save(stateFile);
          return send(200, { ok: true, saved: true, count: r.count, checkpointCount: r.checkpointCount });
        }
      }
      send(404, { error: 'not found' });
    } catch (e) { send(500, { error: 'failed' }); }
  });
  return new Promise(r => srv.listen(port, opts.host, () => r(srv)));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const hasFlag = k => argv.includes(k);
  const brain = brainFrom({ brain: arg('--brain', 'rule'), endpoint: arg('--endpoint'), model: arg('--model'), kinds: arg('--kinds')?.split(','), record: arg('--record'), replay: arg('--replay') });
  const stateFile = arg('--state-file', '') || null;
  const loadFile = arg('--load', '') || stateFile;
  const checkpointEvery = Math.max(0, +arg('--checkpoint-every', 60) || 0);
  const socialEvery = Math.max(0, +arg('--social-every', 0) || 0);
  const servedOnly = hasFlag('--served-only');
  if (servedOnly && socialEvery) throw new Error('Shared encounters use the backbone clock');
  const ms = new MindService({ brain: new PooledBrain(brain, { concurrency: +arg('--concurrency', 64) }), hot: +arg('--hot', 20000), stateFile });
  if (loadFile) ms.load(loadFile);
  const srv = await serve(ms, +arg('--port', 8787), { stateFile, servedOnly, host: arg('--host', servedOnly ? '127.0.0.1' : undefined) });
  const timers = [];
  if (stateFile && checkpointEvery > 0) {
    const t = setInterval(() => { try { ms.save(stateFile); } catch {} }, checkpointEvery * 1000);
    t.unref();
    timers.push(t);
  }
  if (socialEvery > 0) {
    const t = setInterval(() => {
      try {
        if (ms.hot.size >= 2) ms.socialTick(Date.now() / 3600000, {}, true);
      } catch {}
    }, socialEvery * 1000);
    t.unref();
    timers.push(t);
  }
  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    for (const t of timers) clearInterval(t);
    if (stateFile) {
      try { ms.save(stateFile); } catch {}
    }
    srv.close(() => process.exit(0));
    srv.closeAllConnections?.();
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  if (hasFlag('--stop-on-stdin-close')) {
    process.stdin.resume();
    process.stdin.on('end', shutdown);
    process.stdin.on('close', shutdown);
  }
  console.log(`mind service on :${srv.address().port} (${ms.brain.name})`);
}

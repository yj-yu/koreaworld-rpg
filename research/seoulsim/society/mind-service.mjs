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
import { RuleBrain, brainFrom } from './llm.mjs';
import {
  TOPIC_IDS,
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
} from './simile-grounding.mjs';

const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const pick = (arr, h) => arr[h % arr.length];
const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round4 = v => Math.round(v * 10000) / 10000;
// en dash, em dash, middle dot (built from char codes so this file stays clean for the repo punctuation check)
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0xb7) + ']', 'g');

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
      Promise.resolve(this.inner.ask(kind, key, messages, fallback, check)).catch(() => fallback()).then(out => {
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
    this.hot = new Map(); this.cold = new Map(); this.promotions = 0; this.demotions = 0; this.ticks = 0; this.thoughts = 0;
    this.worldBrief = null;
    this.briefState = { seenNews: new Set(), lastMacroStress: 0, lastBrief: null };
    this.socialRounds = 0;
    this.encounters = 0;
    this.checkpointCount = 0;
    this.stateFile = o.stateFile || null;
    this.transcripts = o.transcripts || null;
    this.calibration = defaultCalibrationState();
    this.latestPanel = null;
  }
  _applyPsycheCalibration(ps) {
    if (!ps) return ps;
    const base = Number.isFinite(+ps.lsBase) ? +ps.lsBase : (Number.isFinite(+ps.ls) ? +ps.ls : 6.4);
    ps.lsBase = base;
    ps.ls = Math.round(cl(base + (this.calibration?.lifeSatBias || 0), 0, 10) * 10) / 10;
    return ps;
  }
  _buildGrounding(id, profile, psyche, providedTranscript = null) {
    const opts = {};
    if (providedTranscript) {
      opts.transcripts = { [String(id)]: providedTranscript };
    } else if (this.transcripts && this.transcripts[String(id)]) {
      opts.transcripts = this.transcripts;
    }
    return buildCitizenGrounding(id, profile, psyche, opts);
  }
  _refreshPsyche(m) {
    const day = this.worldBrief?.gameDay ?? 0;
    const relief = m.socialReliefDay != null && m.socialReliefDay === day;
    m.psyche = this._applyPsycheCalibration(
      computeMindPsyche(m.id, { ...m.p, ties: m.ties }, this.worldBrief || {}, { relief }),
    );
  }
  _serializeMind(m) {
    const keep = m.mem.items
      .slice()
      .sort((a, b) => b.importance - a.importance || b.t - a.t)
      .slice(0, 12)
      .map(x => [x.t, x.text, x.kind, x.who, x.importance]);
    const out = {
      mood: m.mood,
      mem: keep,
      opinions: plainOpinions(m.opinions),
      ties: normalizeTies(m.ties),
      knownNews: Array.isArray(m.knownNews) ? m.knownNews.slice(-8) : [],
      socialReliefDay: m.socialReliefDay ?? null,
      bioSeeded: Boolean(m.bioSeeded),
    };
    if (m.grounding?.source === 'provided' && Array.isArray(m.grounding.transcript)) {
      out.gTr = m.grounding.transcript;
    }
    return out;
  }
  // promote (or touch) a mind; profile from the caller, the cold summary, or derived from the id
  mind(id, profile) {
    let m = this.hot.get(id);
    if (m) {
      this.hot.delete(id); this.hot.set(id, m);
      if (profile) {
        const prevAge = m.p.age, prevJob = m.p.job, prevRegion = m.p.region, prevSex = m.p.sex;
        const prevFz = m.p.fz, prevComm = m.p.commH, prevWork = m.p.workH, prevInc = m.p.inc;
        m.p = { ...m.p, ...profile };
        if (
          m.p.age !== prevAge || m.p.job !== prevJob || m.p.region !== prevRegion || m.p.sex !== prevSex ||
          m.p.fz !== prevFz || m.p.commH !== prevComm || m.p.workH !== prevWork || m.p.inc !== prevInc
        ) {
          this._refreshPsyche(m);
          const prevProvided = m.grounding?.source === 'provided' ? m.grounding.transcript : null;
          m.grounding = this._buildGrounding(id, m.p, m.psyche, prevProvided);
        }
      }
      if (!m.grounding) m.grounding = this._buildGrounding(id, m.p, m.psyche);
      return m;
    }
    const p = { ...this.profileOf(id), ...(profile || {}) };
    const c = this.cold.get(id);
    const ties = c && c.ties ? normalizeTies(c.ties) : {};
    const knownNews = c && Array.isArray(c.knownNews) ? c.knownNews.slice(-8) : [];
    const socialReliefDay = c && c.socialReliefDay != null ? c.socialReliefDay : null;
    const relief = socialReliefDay != null && this.worldBrief != null && socialReliefDay === this.worldBrief.gameDay;
    const psyche = this._applyPsycheCalibration(
      computeMindPsyche(id, { ...p, ties }, this.worldBrief || {}, { relief }),
    );
    const opinions = initMindOpinions(id, p.age, psyche.traits);
    if (c && c.opinions && typeof c.opinions === 'object') {
      for (const [k, v] of Object.entries(c.opinions)) {
        if (Number.isFinite(+v) && k in opinions) opinions[k] = Math.max(-1, Math.min(1, +v));
      }
    }
    const grounding = this._buildGrounding(id, p, psyche, c?.gTr || null);
    m = {
      id, p, mem: new MemoryStream(id, { reflectThreshold: 40 }), thought: '', mood: 0, last: -1,
      psyche, opinions, ties, knownNews, socialReliefDay, grounding, bioSeeded: Boolean(c?.bioSeeded),
    };
    if (c) {
      this.cold.delete(id);
      m.mood = Number.isFinite(+c.mood) ? +c.mood : 0;
      if (Array.isArray(c.mem)) {
        for (const x of c.mem) m.mem.add(x[0], x[1], x[2], x[3] || [], x[4]);
        m.mem.acc = 0;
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
    this.hot.set(id, m); this.promotions++;
    while (this.hot.size > this.hotMax) this.demote(this.hot.keys().next().value);
    return m;
  }
  demote(id) {
    const m = this.hot.get(id); if (!m) return; this.hot.delete(id); this.demotions++;
    this.cold.set(id, this._serializeMind(m));
    while (this.cold.size > this.coldMax) this.cold.delete(this.cold.keys().next().value);
  }
  observe(id, t, text, kind = 'obs', who = [], importance = 3, profile) {
    const m = this.mind(id, profile); m.mem.add(t, String(text).slice(0, 200), kind, who, importance);
    m.mood = Math.max(-1, Math.min(1, m.mood * 0.9 + (/좋|반갑|고마|즐거/.test(text) ? 0.2 : /힘들|싸|화나|막혀/.test(text) ? -0.2 : 0)));
    return m;
  }
  applyWorldBrief(brief) {
    const res = ingestWorldBrief(this.hot, brief, this.briefState);
    this.worldBrief = res.brief;
    for (const m of this.hot.values()) this._refreshPsyche(m);
    return res;
  }
  socialTick(t = 0, opts = {}) {
    const res = runSocialRound(this.hot, {
      t,
      maxPairs: opts.maxPairs ?? 128,
      eps: opts.eps ?? 0.45,
      seed: opts.seed ?? (this.socialRounds + 1),
      worldBrief: this.worldBrief,
    });
    for (const m of this.hot.values()) {
      if (m.psyche) this._applyPsycheCalibration(m.psyche);
    }
    this.socialRounds++;
    this.encounters += res.pairs;
    return { round: this.socialRounds, ...res };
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
    const hasTargets = Boolean(
      p.targets || p.targetLifeSat != null || p.targetStressRate != null || p.targetLonelyRate != null || p.targetMood != null,
    );
    if (hasTargets && !p.observed) {
      const cur = this.sentiment();
      p.observed = {
        meanMood: cur.meanMood,
        meanLifeSat: cur.meanLifeSat,
        lonelyRate: cur.lonelyRate,
        stressRate: cur.stressRate,
      };
    }
    const nudge = applyCalibrationNudge(this.calibration, p);
    this.calibration = nudge.calibration;

    const minds = [...this.hot.values()];
    for (const m of minds) {
      if (m.psyche) this._applyPsycheCalibration(m.psyche);
      if (nudge.applied.moodBias !== 0) {
        m.mood = round4(cl((m.mood || 0) + nudge.applied.moodBias, -1, 1));
      }
    }

    const floor = this.calibration.varianceFloor;
    const antiCollapseApplied = { triggered: false, varianceFloor: floor, topics: [] };
    if (minds.length >= 2) {
      for (const k of TOPIC_IDS) {
        const xs = minds.map(m => (Number.isFinite(+m.opinions?.[k]) ? +m.opinions[k] : 0));
        const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
        const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
        if (sd < floor) {
          antiCollapseApplied.triggered = true;
          let scale = 1;
          if (sd > 1e-6) {
            scale = Math.min(1.15, floor / sd);
            for (const m of minds) {
              const cur = Number.isFinite(+m.opinions?.[k]) ? +m.opinions[k] : 0;
              m.opinions[k] = round4(cl(mean + scale * (cur - mean), -1, 1));
            }
          } else {
            // Re-inject a gentle zero-mean dispersion along deterministic initial priors if totally collapsed.
            const seeds = minds.map(m => initMindOpinions(m.id, m.p.age, m.psyche.traits)[k]);
            const sMean = seeds.reduce((a, b) => a + b, 0) / seeds.length;
            const sSd = Math.sqrt(seeds.reduce((a, b) => a + (b - sMean) ** 2, 0) / seeds.length);
            const step = Math.min(0.08, floor * 0.25);
            scale = 1.15;
            for (let i = 0; i < minds.length; i++) {
              const dir = sSd > 1e-6 ? (seeds[i] - sMean) / sSd : (i % 2 === 0 ? 1 : -1);
              minds[i].opinions[k] = round4(cl(mean + step * dir, -1, 1));
            }
          }
          const xsAfter = minds.map(m => (Number.isFinite(+m.opinions?.[k]) ? +m.opinions[k] : 0));
          const mAfter = xsAfter.reduce((a, b) => a + b, 0) / xsAfter.length;
          const sdAfter = Math.sqrt(xsAfter.reduce((a, b) => a + (b - mAfter) ** 2, 0) / xsAfter.length);
          antiCollapseApplied.topics.push({
            topic: k,
            sdBefore: round4(sd),
            sdAfter: round4(sdAfter),
            scale: round4(scale),
          });
        }
      }
    }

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
    const agg = aggregateSentiment(this.hot);
    const cal = this.calibration || defaultCalibrationState();
    const adjusted = agg.sampleCount > 0 ? {
      ...agg,
      lonelyRate: round4(cl(agg.lonelyRate + cal.lonelyBias, 0, 1)),
      stressRate: round4(cl(agg.stressRate + cal.stressBias, 0, 1)),
    } : agg;
    return {
      ...adjusted,
      socialRounds: this.socialRounds,
      encounters: this.encounters,
      calibration: {
        moodBias: cal.moodBias,
        stressBias: cal.stressBias,
        lonelyBias: cal.lonelyBias,
        lifeSatBias: cal.lifeSatBias,
        varianceFloor: cal.varianceFloor,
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
      } : null,
    };
  }
  // one tick for the active set: reflection when due, then one thought each (all model calls pooled)
  async tick(t, ids, profiles = {}) {
    this.ticks++;
    const ms = ids.map(id => this.mind(id, profiles[id]));
    const wb = this.worldBrief;
    const wbCtx = briefSummary(wb);
    const briefKey = wb ? `|wb:${wb.gameDay}:${h32((wb.weather?.label || '') + ':' + (wb.topNewsKo || ''))}` : '';
    await Promise.all(ms.map(async m => {
      if (m.mem.due()) await m.mem.reflect(t, this.brain, m.p.name);
      const act = m.p.activity && TH[m.p.activity] ? m.p.activity : pick(ACTS, h32(m.id + ':' + Math.floor(t)));
      const top = m.mem.retrieve(act + ' ' + (m.p.place || ''), t, 3), hb = h32(m.id + ':' + Math.floor(t));
      const ps = m.psyche;
      const fb = () => {
        if (wb && hb % 4 === 1) {
          if (wb.weather?.heat) return { thought: '날씨가 너무 덥네, 시원한 카페라도 가야겠다' };
          if (wb.weather?.rain) return { thought: '비가 오네, 우산 챙기고 일찍 들어가야지' };
          if (wb.weather?.dust) return { thought: '미세먼지가 심하네, 마스크 쓰고 집에 들어가야지' };
          if (wb.topNewsKo) return { thought: `${wb.topNewsKo.slice(0, 22)}, 다들 이 얘기네` };
        }
        if (ps?.sit === 'lonely' && hb % 5 === 2) return { thought: '오늘은 누구랑 이야기라도 나누고 싶네' };
        if (ps?.stress && ps?.sit?.startsWith('st_') && hb % 5 === 3) return { thought: '요즘 좀 피곤하네, 오늘은 일찍 쉬어야지' };
        return {
          thought: top[0] && top[0].importance >= 5 && hb % 3 === 0
            ? `${top[0].text.slice(0, 40)}${top[0].kind === 'reflection' ? '' : '... 생각나네'}`
            : pick(TH[act], hb),
        };
      };
      const psCtx = psycheSummary(ps);
      const gCtx = groundingBrief(m.grounding);
      const extraCtx = [psCtx ? `마음: ${psCtx}` : '', gCtx ? `성찰: ${gCtx}` : '', wbCtx ? `세상: ${wbCtx}` : ''].filter(Boolean).join('. ');
      const out = await this.brain.ask('thought', `${m.id}:${Math.floor(t)}${briefKey}`, [
        { role: 'system', content: 'You are a Korean city resident. Given your profile, what you are doing, psyche, expert grounding, world news and memories, write one short inner thought in casual Korean (max 30 characters). Use commas, never dashes. JSON {"thought":""}' },
        { role: 'user', content: `${m.p.name || ''}, ${m.p.age || ''}세 ${m.p.job || ''}. 지금 ${act} ${m.p.place || ''}.${extraCtx ? ' ' + extraCtx + '.' : ''} 기억: ${top.map(x => x.text).join(' / ')}` },
      ], fb, j => typeof j.thought === 'string' && j.thought.length > 0 && j.thought.length <= 60);
      m.thought = String(out.thought).replace(AI_P, ','); m.last = t; this.thoughts++;
    }));
    return this.snapshot(ids);
  }
  // L3: a player talks to this person; the reply draws on retrieved memories, and both lines become memories
  async chat(id, t, text, profile) {
    const m = this.mind(id, profile), top = m.mem.retrieve(text, t, 4), hb = h32(id + ':' + text);
    m.mem.add(t, `플레이어가 "${String(text).slice(0, 80)}"라고 말했다`, 'chat', ['player'], 5);
    const knows = m.mem.items.some(x => x.who.includes('player') && x.t < t);
    const wb = this.worldBrief;
    const ps = m.psyche;
    const wbCtx = briefSummary(wb);
    const psCtx = psycheSummary(ps);
    const gCtx = groundingBrief(m.grounding);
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
      const gLine = groundingChatExcerpt(m.grounding, text);
      if (gLine) {
        extra = (wb?.weather?.rain || wb?.weather?.heat || wb?.weather?.dust)
          ? `${extra} ${gLine}`
          : ` ${gLine}`;
      }
      return { reply: base + extra };
    };
    const out = await this.brain.ask('chat', `${id}:${t}:${h32(text)}${briefKey}`, [
      { role: 'system', content: `You are ${m.p.name || 'a resident'}, ${m.p.age || ''} year old ${m.p.job || ''} in Korea. Reply in natural polite Korean in one or two sentences, consistent with your memories, life story grounding, psyche and current city context. Use commas, never dashes. JSON {"reply":""}` },
      { role: 'user', content: `${psCtx ? `마음: ${psCtx}\n` : ''}${gCtx ? `성찰: ${gCtx}\n` : ''}${wbCtx ? `세상: ${wbCtx}\n` : ''}기억: ${top.map(x => x.text).join(' / ') || '없음'}\n플레이어: ${text}` },
    ], fb, j => typeof j.reply === 'string' && j.reply.length > 0);
    const reply = String(out.reply).replace(AI_P, ',');
    m.mem.add(t, `플레이어에게 "${reply.slice(0, 80)}"라고 답했다`, 'chat', ['player'], 4);
    if (ps?.lonely) {
      m.socialReliefDay = wb?.gameDay ?? Math.floor(t / 24);
      this._refreshPsyche(m);
    }
    return { reply, knows, memories: top.map(x => x.text) };
  }
  snapshot(ids) {
    const o = {};
    for (const id of ids) {
      const m = this.hot.get(id);
      if (m) {
        o[id] = {
          thought: m.thought,
          mood: +m.mood.toFixed(2),
          memories: m.mem.items.length,
          reflections: m.mem.reflections,
          sit: m.psyche?.sit || 'ok',
          ties: tieCount(m.ties),
        };
      }
    }
    return o;
  }
  stats() {
    let groundedCount = 0;
    for (const m of this.hot.values()) {
      if (m.grounding) groundedCount++;
    }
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
      hasWorldBrief: Boolean(this.worldBrief),
      checkpointCount: this.checkpointCount,
      calibrationCycles: this.calibration.cycles,
      hasLatestPanel: Boolean(this.latestPanel),
      groundedCount,
    };
  }
  save(file) {
    if (!file) return { ok: false, count: 0, checkpointCount: this.checkpointCount };
    const combined = new Map(this.cold);
    for (const [id, m] of this.hot.entries()) combined.set(id, this._serializeMind(m));
    const abs = path.resolve(file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const tmp = `${abs}.tmp.${process.pid}.${Date.now()}`;
    const lines = [...combined.entries()].map(([id, c]) => JSON.stringify([id, c])).join('\n');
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
  const body = req => new Promise(r => { let s = ''; req.on('data', d => { s += d; if (s.length > 1e6) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(s || '{}')); } catch { r({}); } }); });
  const srv = http.createServer(async (req, res) => {
    const send = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }); res.end(JSON.stringify(o)); };
    try {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'OPTIONS') return send(204, {});
      if (req.method === 'GET' && u.pathname === '/healthz') return send(200, { ok: true, ...ms.stats() });
      if (req.method === 'GET' && u.pathname === '/stats') return send(200, ms.stats());
      if (req.method === 'GET' && u.pathname === '/sentiment') return send(200, ms.sentiment());
      if (req.method === 'GET' && u.pathname === '/snapshot') return send(200, ms.snapshot((u.searchParams.get('ids') || '').split(',').filter(Boolean).slice(0, 500)));
      if (req.method === 'GET' && u.pathname === '/grounding') {
        const id = (u.searchParams.get('id') || '').trim();
        if (!id) return send(400, { error: 'id required' });
        return send(200, ms.getGrounding(id));
      }
      if (req.method === 'GET' && u.pathname === '/panel-survey/latest') {
        if (ms.latestPanel) return send(200, ms.latestPanel);
        return send(200, ms.runPanelSurvey({}));
      }
      if (req.method === 'GET' && u.pathname === '/calibration') {
        return send(200, { ok: true, ...ms.calibration, estimated: true });
      }
      if (req.method === 'POST') {
        const b = await body(req);
        if (u.pathname === '/observe' && b.id) { ms.observe(String(b.id), +b.t || 0, b.text || '', b.kind, b.who || [], b.importance ?? 3, b.profile); return send(200, { ok: true }); }
        if (u.pathname === '/tick' && Array.isArray(b.ids)) return send(200, await ms.tick(+b.t || 0, b.ids.map(String).slice(0, 2000), b.profiles || {}));
        if (u.pathname === '/chat' && b.id) return send(200, await ms.chat(String(b.id), +b.t || 0, String(b.text || '').slice(0, 300), b.profile));
        if (u.pathname === '/world-brief') return send(200, ms.applyWorldBrief(b));
        if (u.pathname === '/social-tick') return send(200, ms.socialTick(+b.t || 0, b));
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
  return new Promise(r => srv.listen(port, () => r(srv)));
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
  const ms = new MindService({ brain: new PooledBrain(brain, { concurrency: +arg('--concurrency', 64) }), hot: +arg('--hot', 20000), stateFile });
  if (loadFile) ms.load(loadFile);
  const srv = await serve(ms, +arg('--port', 8787), { stateFile });
  const timers = [];
  if (stateFile && checkpointEvery > 0) {
    const t = setInterval(() => { try { ms.save(stateFile); } catch {} }, checkpointEvery * 1000);
    t.unref();
    timers.push(t);
  }
  if (socialEvery > 0) {
    const t = setInterval(() => {
      try {
        if (ms.hot.size >= 2) ms.socialTick(Date.now() / 3600000);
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

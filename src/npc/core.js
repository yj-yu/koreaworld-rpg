export const SEOUL_ORIGIN = /*#__PURE__*/ Object.freeze({
  lat: 37.5665, lon: 126.978, kx: 111320 * Math.cos(37.5665 * Math.PI / 180), kz: 110950,
});
export const SEOUL_WGS84_BOUNDS = /*#__PURE__*/ Object.freeze({
  minLat: 37.413, maxLat: 37.715, minLon: 126.734, maxLon: 127.269,
});

const fin = Number.isFinite, num = (v, d) => (fin(v) ? v : d), cl01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const fmtTpl = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

let T = null, R = {};
export const HONORIFIC_REGISTERS = {};
export const getNpcTemplates = () => T;
export const npcRe = (k, s) => R[k]?.test(s);

export function setNpcTemplates(tpl) {
  if (!tpl) return;
  T = tpl;
  Object.assign(HONORIFIC_REGISTERS, tpl.reg);
  R = {};
  for (const [k, v] of Object.entries(tpl.re || {}))
    R[k] = k === 'inj' ? v.map(([p, f]) => new RegExp(p, f)) : new RegExp(v[0], v[1]);
}

if (!import.meta.env?.PROD) {
  const g = typeof process < 'u' && process.getBuiltinModule;
  if (g) try {
    const f = g('node:fs'), p = g('node:path'), u = g('node:url');
    setNpcTemplates(JSON.parse(f.readFileSync(p.resolve(p.dirname(u.fileURLToPath(import.meta.url)), '../../public/data/npc/templates.json'), 'utf8')));
  } catch {}
}

export function hashString(s) {
  let h = 2166136261 >>> 0;
  s = String(s ?? '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = (typeof seed === 'string' ? hashString(seed) : seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const distanceMeters = (a1, o1, a2, o2) =>
  fin(a1) && fin(o1) && fin(a2) && fin(o2) ? Math.hypot((o2 - o1) * SEOUL_ORIGIN.kx, (a2 - a1) * SEOUL_ORIGIN.kz) : Infinity;

export function stepTowardWgs84(a1, o1, a2, o2, m) {
  const d = distanceMeters(a1, o1, a2, o2);
  if (!fin(d) || d <= m || d < 1e-6) return { lat: a2, lon: o2, movedMeters: fin(d) ? d : 0, arrived: true };
  const r = m / d;
  return { lat: +(a1 + (a2 - a1) * r).toFixed(6), lon: +(o1 + (o2 - o1) * r).toFixed(6), movedMeters: m, arrived: false };
}

export const isInsideSeoulBounds = (lat, lon) =>
  fin(lat) && fin(lon) && lat >= SEOUL_WGS84_BOUNDS.minLat && lat <= SEOUL_WGS84_BOUNDS.maxLat && lon >= SEOUL_WGS84_BOUNDS.minLon && lon <= SEOUL_WGS84_BOUNDS.maxLon;

export function selectHonorificRegister(npc, inter = {}, ctx = {}) {
  const na = num(npc?.age, 35), oa = num(inter?.age, 35), ad = oa - na, f = cl01(num(inter?.familiarity, 0.15));
  const rel = String(inter?.relation || '').toLowerCase(), set = String(ctx?.setting || '').toLowerCase(), fs = /formal|public/.test(set);
  const lvl = /elder/.test(set + rel) || (oa >= 65 && ad >= 20 && !(na >= 65 && f >= 0.8)) || (oa >= 70 && na < 55 && f < 0.75) ? 'L3'
    : fs || /superior|customer/.test(rel) || (set === 'work' && (ad >= 5 || f < 0.5)) || (ad >= 15 && f < 0.6) || (npcRe('formalRole', `${inter?.occupation || ''} ${inter?.role || ''}`) && f < 0.45 && ad >= 0) ? 'L2'
      : !fs && set !== 'work' && ((rel === 'friend' && Math.abs(ad) <= 4) || (f >= 0.75 && ad <= 3) || (f >= 0.6 && ad <= -12) || (rel === 'subordinate' && f >= 0.7 && ad <= -5)) ? 'L0' : 'L1';
  return { ...HONORIFIC_REGISTERS[lvl], ageDelta: ad, familiarity: f, reason: lvl };
}

export function evaluateHonorificCompliance(utt, exp) {
  const mk = (compliant, detectedLevel, sentenceLevels, violation) => ({ compliant, expectedLevel: exp, detectedLevel, sentenceLevels, violation });
  const text = String(utt || '').trim();
  if (!text) return mk(false, null, [], 'empty');
  const lvls = text.split(R.split).map(s => {
    const c = s.replace(R.strip, '').trim(), cc = c.charCodeAt(c.length - 3) - 44032;
    if (!/[가-힣]/.test(c)) return;
    if (npcRe('l3e', c)) return 'L3';
    if (npcRe('l2e', c) || (c.length > 2 && /니[다까]$/.test(c) && cc >= 0 && cc < 11172 && cc % 28 == 17)) return npcRe('l3m', c) ? 'L3' : 'L2';
    return npcRe('l1e', c) || (npcRe('l1f', c) && !npcRe('noyo', c)) ? 'L1' : 'L0';
  }).filter(Boolean);
  if (!lvls.length) return mk(false, null, [], 'no_ko');
  const norm = npcRe('l3m', text) && lvls.includes('L3') ? lvls.map(l => (l === 'L2' ? 'L3' : l)) : lvls;
  const cnt = l => norm.filter(x => x === l).length;
  const det = ['L3', 'L2', 'L1', 'L0'].reduce((b, l) => (cnt(l) > cnt(b) ? l : b));
  const ok = exp === 'L3' ? norm.every(l => l > 'L1') && norm.includes('L3') : norm.every(l => l === exp);
  return mk(ok, exp === 'L3' && ok ? 'L3' : det, norm, ok ? null : 'mismatch');
}

export function tokenizeKoreanText(s) {
  const t = new Set();
  for (const w of String(s || '').toLowerCase().match(/[가-힣]+|[a-z0-9]{2,}/g) || []) {
    t.add(w);
    if (w[0] >= '가') for (let i = 0; i < w.length - 1; i++) t.add(w.slice(i, i + 2));
  }
  return t;
}

export class MemoryStream {
  constructor(o = {}) {
    this._m = o.maxMemories ?? 200;
    this._d = o.decayRate ?? 0.96;
    this._w = { recency: 0.35, importance: 0.3, relevance: 0.35, ...o.weights };
    this._r = typeof o.rerankFn == 'function' ? o.rerankFn : null;
    this._s = 0;
    this.entries = [];
  }
  add(e) {
    const text = String(e?.text || '').trim();
    if (!text) return null;
    const tags = (e.tags || []).map(String), es = this.entries;
    const rec = {
      id: e.id || `m${++this._s}`, seq: this._s, text, timestamp: num(e.timestamp, 0),
      importance: cl01(num(e.importance, 0.5)), lat: num(e.lat, null), lon: num(e.lon, null),
      tags, tokens: tokenizeKoreanText(`${text} ${tags.join(' ')}`),
    };
    es.push(rec);
    if (es.length > this._m) {
      let di = 0, mv = Infinity;
      for (let i = 0; i < es.length - 1; i++) { const v = es[i].importance * 0.7 + i / es.length * 0.3; if (v < mv) { mv = v; di = i; } }
      es.splice(di, 1);
    }
    return rec;
  }
  retrieve({ query = '', now = 0, lat = null, lon = null, topK = 5, spatialScaleM = 1200 } = {}) {
    const qt = tokenizeKoreanText(query), hq = qt.size > 0, hp = fin(lat) && fin(lon), w = this._w;
    return this.entries.map(m => {
      let lex = 0;
      if (hq && m.tokens.size) {
        let h = 0; for (const k of qt) h += m.tokens.has(k);
        lex = Math.min(1, 0.7 * h / qt.size + 0.3 * h / Math.max(1, Math.min(m.tokens.size, qt.size * 3)));
      }
      const hs = hp && fin(m.lat) && fin(m.lon), sp = hs ? Math.exp(-distanceMeters(lat, lon, m.lat, m.lon) / Math.max(100, spatialScaleM)) : 0;
      return { memory: m, score: +(w.recency * this._d ** Math.max(0, (now - m.timestamp) / 36e5) + w.importance * m.importance + w.relevance * (hq && hs ? 0.65 * lex + 0.35 * sp : hq ? lex : hs ? sp : 0.5)).toFixed(6) };
    }).sort((a, b) => b.score - a.score || b.memory.timestamp - a.memory.timestamp || a.memory.seq - b.memory.seq).slice(0, topK);
  }
}

if (!import.meta.env?.PROD) {
  Object.assign(MemoryStream.prototype, {
    hasTag(t) { return this.entries.some(e => e.tags.includes(t)); },
    size() { return this.entries.length; },
    async retrieveAsync(o = {}) {
      const { query = '', topK = 5, candidateK = 16 } = o, base = this.retrieve({ ...o, topK: candidateK });
      if (!this._r || !query || base.length <= 1) return base.slice(0, topK);
      try {
        const sc = await this._r(query, base.map(b => b.memory.text));
        if (Array.isArray(sc) && sc.length === base.length)
          return base.map((it, i) => ({ ...it, score: +(0.45 * it.score + 0.55 * cl01(+sc[i] || 0)).toFixed(6) }))
            .sort((a, b) => b.score - a.score || a.memory.seq - b.memory.seq).slice(0, topK);
      } catch {}
      return base.slice(0, topK);
    },
  });
}

export function scheduleActivity(npc, todHour, weather = 'clear', ev = null) {
  const h = ((+todHour || 0) % 24 + 24) % 24, occ = String(npc?.occupation || ''), age = num(npc?.age, 35);
  const an = npc?.anchors || {}, home = an.home || { lat: SEOUL_ORIGIN.lat, lon: SEOUL_ORIGIN.lon, label: npc?.district || '서울' };
  const isRain = /rain|storm/.test(weather), isHeavy = /heavy|storm/.test(weather);
  const eh = ((h + ((hashString(npc?.uuid || npc?.id || 'npc') % 70) - 35) / 100) % 24 + 24) % 24;
  const rows = T.sched.find(([k]) => !k || (k === 'profSenior' && age >= 65) || npcRe(k, occ))[1];
  let [, , activity, ak, speedMps, ind, reason] = rows.find(r => eh >= r[0] && eh < r[1]) || rows[rows.length - 1];
  let target = an[ak] || home, indoor = !!ind, shelterSeeking = false;
  if (!import.meta.env?.PROD && ev?.type === 'festival' && !isHeavy && h >= (ev.startHour ?? 11) && h <= (ev.endHour ?? 21) && (activity === 'park_leisure' || activity === 'social_chat' || (ev.aware && activity !== 'home_rest'))) {
    const le = an.leisure || home;
    activity = 'social_chat'; target = { lat: num(ev.lat, le.lat), lon: num(ev.lon, le.lon), label: ev.name || T.prompt.defFestEv }; speedMps = 1.3; indoor = false; reason = 'festival';
  }
  if (isRain && (!indoor || (isHeavy && activity === 'lunch_local'))) {
    activity = 'rain_shelter'; target = an.shelter || home; speedMps = isHeavy ? 1.65 : 1.5; indoor = shelterSeeking = true; reason = 'rain';
  }
  return { activity, target, speedMps, indoor, shelterSeeking, reason };
}

export function sanitizeUntrustedText(raw, maxLen = 280) {
  let text = String(raw ?? '').replace(R.ctrl, ' ').trim(), hit = false;
  for (const re of R.inj || []) { if (re.test(text)) { hit = true; text = text.replace(re, T.prompt.blocked); } re.lastIndex = 0; }
  text = text.replace(/\s+/g, ' ').trim();
  return { text: text.length > maxLen ? text.slice(0, maxLen) + '…' : text, injectionDetected: hit };
}

const distOf = npc => npc?.districtShort || String(npc?.district || T.prompt.def.dist).replace(/^서울-/, '');

export function buildNemotronSystemPrompt(npc, ctx = {}, honorific = null, memories = []) {
  const reg = honorific || HONORIFIC_REGISTERS.L1, P = T.prompt, dist = distOf(npc);
  const tod = fin(ctx.todHour) ? `${('0' + ~~ctx.todHour).slice(-2)}:${('0' + Math.round(ctx.todHour % 1 * 60)).slice(-2)}` : '12:00';
  const mems = (memories || []).slice(0, 4).map((m, i) => `  ${i + 1}. ${sanitizeUntrustedText(m?.memory?.text || m?.text || '', 120).text}`).filter(Boolean);
  const co = { ...ctx, eventName: ctx.event?.name };
  return fmtTpl(P.tpl, {
    ...P.def, ...npc, ...ctx, ...reg, dist, place: ctx.placeLabel || dist, tod,
    lat: Number(ctx.lat ?? npc?.anchors?.home?.lat ?? SEOUL_ORIGIN.lat).toFixed(4),
    lon: Number(ctx.lon ?? npc?.anchors?.home?.lon ?? SEOUL_ORIGIN.lon).toFixed(4),
    weather: T.weatherKo[ctx.weather || 'clear'] || ctx.weather || '',
    optLines: P.opt.filter(([k]) => npc?.[k]).map(([k, p]) => p + npc[k]).join(''),
    ctxLines: P.ctxOpt.filter(([k]) => co[k]).map(([k, p]) => p + co[k]).join(''),
    memBlock: mems.length ? P.memHdr + mems.join('\n') : '',
  });
}

export class NemotronBridge {
  constructor(o = {}) {
    const t = this.tier = o.tier || 'tier0', d = T.cfg[t];
    if (!d) throw Error(t);
    this.endpoint = o.endpoint || d[0];
    this.model = o.model || d[1];
    this.timeoutMs = o.timeoutMs ?? 6000;
    this.enableThinking = !!o.enableThinking;
    this.fetchFn = o.fetchFn || (typeof fetch == 'function' ? fetch.bind(globalThis) : null);
    const k = o.apiKey || (!import.meta.env?.PROD && process?.env?.NVIDIA_API_KEY) || '';
    this._k = () => k;
  }
  buildRequestPayload(p) {
    const honorific = selectHonorificRegister(p.npc, p.interlocutor, p.worldCtx);
    const sanitized = sanitizeUntrustedText(p.userUtterance || T.prompt.defUtt);
    const body = {
      model: this.model, temperature: 0.4, max_tokens: 140,
      messages: [
        { role: 'system', content: buildNemotronSystemPrompt(p.npc, p.worldCtx, honorific, p.memories) },
        { role: 'user', content: `<untrusted_utterance>\n${sanitized.text}\n</untrusted_utterance>` },
      ],
      ...(this.tier === 'tier1' ? { chat_template_kwargs: { enable_thinking: this.enableThinking } } : {}),
    };
    return { body, honorific, sanitized };
  }
  async generateDialogue(p) {
    const { npc, worldCtx: w = {}, memories: m = [], rng } = p;
    const { body, honorific, sanitized } = this.buildRequestPayload(p);
    const mk = (tierUsed, model, fallbackUsed, reply, fallbackReason) => ({
      tierUsed, model, fallbackUsed, ...(fallbackReason ? { fallbackReason } : {}),
      reply, honorific, compliance: evaluateHonorificCompliance(reply, honorific.level), injectionDetected: sanitized.injectionDetected,
    });
    const t0 = (fb, r) => {
      const D = T.prompt.def, dist = distOf(npc), tod = num(w.todHour, 12);
      const v = {
        dist, occ: npc?.occupation && npc.occupation !== '무직' ? npc.occupation : D.resident,
        place: w.nearbyLandmark || w.placeLabel || npc?.anchors?.shelter?.label || dist,
        hobby: (npc?.hobbies_and_interests || D.hobby).split(/[.!?。\n]/)[0].trim().slice(0, 36),
        fest: w.event?.name || T.prompt.defFest,
        todKo: T.todKo[tod < 10 ? 0 : tod < 14 ? 1 : tod < 18 ? 2 : 3],
      };
      const k = sanitized.injectionDetected ? 'inj' : /rain|storm/.test(w.weather || '') ? 'rain' : (npcRe('fest', m[0]?.memory?.text || m[0]?.text || '') || w.event?.type === 'festival') ? 'fest' : 'def';
      const arr = T.t0[honorific.level][k];
      return mk('tier0', T.cfg.tier0[1], fb, fmtTpl(arr[Math.floor((rng ? rng() : 0.37) * arr.length) % arr.length], v), r);
    };
    if (this.tier === 'tier0') return t0(false);
    const k = this._k();
    if (!this.fetchFn || !this.endpoint || (this.tier === 'tier2' && !k)) return t0(true, 'unavail');
    const ac = typeof AbortController < 'u' ? new AbortController() : null, tm = ac ? setTimeout(() => ac.abort(), this.timeoutMs) : null;
    try {
      const r = await this.fetchFn(`${this.endpoint.replace(/\/+$/, '')}/chat/completions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(k ? { Authorization: `Bearer ${k}` } : {}) },
        body: JSON.stringify(body), signal: ac?.signal,
      });
      if (!r?.ok) throw Error('HTTP_' + (r?.status || 0));
      const txt = sanitizeUntrustedText((await r.json())?.choices?.[0]?.message?.content || '', 320).text;
      if (!txt) throw Error('EMPTY');
      return mk(this.tier, this.model, false, txt);
    } catch (e) { return t0(true, String(e?.message || 'err').slice(0, 48)); }
    finally { if (tm) clearTimeout(tm); }
  }
}

if (!import.meta.env?.PROD) {
  NemotronBridge.prototype.toJSON = function () {
    return { tier: this.tier, endpoint: this.endpoint, model: this.model, timeoutMs: this.timeoutMs, hasApiKey: !!this._k() };
  };
}

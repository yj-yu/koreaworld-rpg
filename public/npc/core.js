import { canStop, sameLevel, introductionTie } from './citizen-ties.js';

export const SEOUL_ORIGIN = /*#__PURE__*/ Object.freeze({
  lat: 37.5665, lon: 126.978, kx: 111320 * Math.cos(37.5665 * Math.PI / 180), kz: 110950,
});
export const SEOUL_WGS84_BOUNDS = /*#__PURE__*/ Object.freeze({
  minLat: 37.413, maxLat: 37.715, minLon: 126.734, maxLon: 127.269,
});

const { hypot: hy, min: mn, max: mx, abs: ab, round: rn, exp: ex } = Math;
const fin = Number.isFinite, num = (v, d) => (fin(v) ? v : d), cl = (v, a, b) => (v < a ? a : v > b ? b : v), cl01 = v => cl(v, 0, 1);
const rd = (v, n = 3) => +v.toFixed(n);
export { cl, rd };
export const isKid = n => !!n?.[T?.k[19][10]];
export const fmtTpl = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
export const fmtClk = h => `${('0' + ~~h).slice(-2)}:${('0' + ~~(h % 1 * 60)).slice(-2)}`;
export const fmtA = v => (v >= 0 ? '+' : '') + v.toFixed(2);
export const mkO = (i, v) => Object.fromEntries(T.k[i].map((n, j) => [n, v[j]]));
export const mkE = (ki, ei, v) => mkO(ki, [T.soc.ev[ei], T.soc.sv, ...v]);
export const addMem = (m, text, ts, imp, la, lo, tags) => m?.add(mkO(24, [text, ts, imp, la, lo, tags]));

let T = null, R = {};
export const HONORIFIC_REGISTERS = {};
export const ARCHETYPE_CADENCE = {};
const CG = [[1.08, 1.44], [1.02, 1.42], [0.94, 1.38], [1.18, 0.98], [0.78, 1.26]];
const CW = 'mlkhkqvjdfiohoswlmgiopjag';
const arGrp = i => +'001123344'[i];
export const getNpcTemplates = () => T;
export const npcRe = (k, s) => R[k]?.test(s);
export const spkTp = t => T?.soc?.tm?.[t] || t || '';
const todKoOf = h => T.tk[h < 10 ? 0 : h < 14 ? 1 : h < 18 ? 2 : 3];
const isRainW = w => npcRe('rw', w || '');
const normH = (h, d = 12.5) => ((+num(h, d)) % 24 + 24) % 24;
const isDay = (h, w) => h >= 7.5 && h <= 19.5 && !isRainW(w);
// 수업 시간: 학교 가는 날(평일, 방학 아님) 9:00~13:30에는 초등학생 또래 아이들이 교실에 있어 거리에 드물다. 미취학 아이와 아픈 아이 몫으로
// KIDS_AT_SCHOOL(0.3, 추정)만 남김. 학교 가는 날인지는 부르는 쪽이 setSchoolDay(fn)로 알려 줌(npc.js: 생활 요일과 방학)
export const SCHOOL_HOURS = [9, 13.5], KIDS_AT_SCHOOL = 0.3;
let schoolDay = () => false;
export const setSchoolDay = fn => { schoolDay = typeof fn === 'function' ? fn : () => false; };
export const inClass = h => h >= SCHOOL_HOURS[0] && h < SCHOOL_HOURS[1] && !!schoolDay();
// 쉬는 날(토, 일, 공휴일)에는 정장 차림 직장인(arGrp 0)이 거리에 드묾: OFFICE_REST(0.3, 추정; 쉬는 날 출근하는 직장인 몫과 나들이 정장 어림).
// 그 몫만큼 평상복 시민(청년, 노년 등)의 비중이 커짐. 부르는 쪽이 setRestDay(fn)로 알려 줌
// 16차 비평: 영어 화면에서 길 대화 말풍선이 한국어였다 (시간대, 장소를 채운 뒤 잘라 사전이 맞추지 못함).
//   틀(en.json 키)과 값(화제, 장소, 동네, 시간대)을 따로 옮긴 뒤 채운다. I: window.__i18n (꺼져 있으면 한국어 그대로)
export function socSay(e, I) {
  if (!I?.on) return e.reply;
  const H = /[가-힣]/, en = s => { let r = I.tr(String(s ?? '')); if (H.test(r)) r = I.place(r); return r; };
  const t = e.tpl && I.tr(e.tpl);
  if (t && t !== e.tpl && !H.test(t)) return fmtTpl(t, [en(e.args[0]).replace(/^(The|A|Word)\b/, w => w.toLowerCase()), en(e.args[1]), en(e.args[2]), en(e.args[3]).toLowerCase()]);
  const r = I.tr(e.reply); return H.test(r) ? en(r) : r;
}
export const OFFICE_REST = 0.3;
let restDayFn = () => false;
export const setRestDay = fn => { restDayFn = typeof fn === 'function' ? fn : () => false; };
// 어린이날(5월 5일): 낮 거리의 아이(arGrp 3) 비중 KIDS_DAY배(가족 나들이, 추정). 부르는 쪽이 setKidsDay(fn)로 알려 줌
export const KIDS_DAY = 1.6;
let kidsDayFn = () => false;
export const setKidsDay = fn => { kidsDayFn = typeof fn === 'function' ? fn : () => false; };
export const kidsDay = () => !!kidsDayFn();
const distOf = n => n?.districtShort || String(n?.district || T.pr.d.dist).replace(/^서울-/, '');
const plOf = (a, n) => a.placeLabel || a.target?.label || distOf(n);
const distAg = (a, b) => (fin(a.x) && fin(b.x) ? hy(a.x - b.x, a.z - b.z) : distanceMeters(a.lat, a.lon, b.lat, b.lon));

let swMemo = new WeakMap();
export function setNpcTemplates(tpl) {
  if (!tpl) return;
  T = tpl; swMemo = new WeakMap(); Object.assign(HONORIFIC_REGISTERS, tpl.reg); R = { npk: (tpl.npk || []).map(([p, l]) => [new RegExp(p), l]) };
  (tpl.ar || []).forEach((k, i) => {
    const [cadence, l0] = CG[arGrp(i)], strideLen = rd(l0 - ((i & 1) ^ (i > 4)) * 0.06, 2);
    ARCHETYPE_CADENCE[k] = { cadence, speed: rd(cadence * strideLen * 0.82, 2), strideLen };
  });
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
  let h = 2166136261 >>> 0; s = String(s ?? '');
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = (typeof seed == 'string' ? hashString(seed) : seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const distanceMeters = (a1, o1, a2, o2) =>
  fin(a1) && fin(o1) && fin(a2) && fin(o2) ? hy((o2 - o1) * SEOUL_ORIGIN.kx, (a2 - a1) * SEOUL_ORIGIN.kz) : Infinity;

export function stepTowardWgs84(a1, o1, a2, o2, m) {
  const d = distanceMeters(a1, o1, a2, o2);
  if (!fin(d) || d <= m || d < 1e-6) return { lat: a2, lon: o2, movedMeters: fin(d) ? d : 0, arrived: true };
  const r = m / d;
  return { lat: rd(a1 + (a2 - a1) * r, 6), lon: rd(o1 + (o2 - o1) * r, 6), movedMeters: m, arrived: false };
}

export const isInsideSeoulBounds = (lat, lon) =>
  fin(lat) && fin(lon) && lat >= SEOUL_WGS84_BOUNDS.minLat && lat <= SEOUL_WGS84_BOUNDS.maxLat && lon >= SEOUL_WGS84_BOUNDS.minLon && lon <= SEOUL_WGS84_BOUNDS.maxLon;

const lc = s => String(s || '').toLowerCase();
export function selectHonorificRegister(npc, inter = {}, ctx = {}) {
  const na = num(npc?.age, 35), oa = num(inter?.age, 35), ad = oa - na, f = cl01(num(inter?.familiarity, 0.15));
  const rel = lc(inter?.relation), set = lc(ctx?.setting), fs = npcRe('fp', set), wk = set === 'work';
  const lvl = npcRe('el', set + rel) || (oa >= 65 && ad >= 20 && !(na >= 65 && f >= 0.8)) || (oa >= 70 && na < 55 && f < 0.75) ? 'L3'
    : fs || npcRe('sc', rel) || (wk && (ad >= 5 || f < 0.5)) || (ad >= 15 && f < 0.6) || (npcRe('fr', `${inter?.occupation || ''} ${inter?.role || ''}`) && f < 0.45 && ad >= 0) ? 'L2'
      : !fs && !wk && ((rel[0] === 'f' && ab(ad) <= 4) || (f >= 0.75 && ad <= 3) || (f >= 0.6 && ad <= -12) || (rel.startsWith('sub') && f >= 0.7 && ad <= -5)) ? 'L0' : 'L1';
  return import.meta.env?.PROD ? HONORIFIC_REGISTERS[lvl] : { ...HONORIFIC_REGISTERS[lvl], ...mkO(20, [ad, f, lvl]) };
}

export function evaluateHonorificCompliance(utt, exp) {
  const mk = (ok, d, l, v) => mkO(0, [ok, exp, d, l, v]), text = String(utt || '').trim();
  if (!text) return mk(false, null, [], 'empty');
  const lvls = text.split(R.sp).map(s => {
    const c = s.replace(R.st, '').trim(), cc = c.charCodeAt(c.length - 3) - 44032;
    if (npcRe('ko', c)) return npcRe('l3e', c) ? 'L3'
      : npcRe('l2e', c) || (c.length > 2 && npcRe('nd', c) && cc >= 0 && cc < 11172 && cc % 28 == 17) ? (npcRe('l3m', c) ? 'L3' : 'L2')
        : npcRe('l1e', c) || (npcRe('l1f', c) && !npcRe('ny', c)) ? 'L1' : 'L0';
  }).filter(Boolean);
  if (!lvls.length) return mk(false, null, [], 'no_ko');
  const norm = npcRe('l3m', text) && lvls.includes('L3') ? lvls.map(l => (l === 'L2' ? 'L3' : l)) : lvls;
  let det = 'L0', best = -1;
  for (const l of ['L3', 'L2', 'L1', 'L0']) { const c = norm.filter(x => x === l).length; if (c > best) { best = c; det = l; } }
  const ok = exp === 'L3' ? norm.every(l => l > 'L1') && norm.includes('L3') : norm.every(l => l === exp);
  return mk(ok, exp === 'L3' && ok ? 'L3' : det, norm, ok ? null : 'mismatch');
}

export function tokenizeKoreanText(s) {
  const t = new Set();
  for (const w of lc(s).match(R.tk) || []) {
    t.add(w);
    if (w[0] >= '가') for (let i = 0; i < w.length - 1; i++) t.add(w.slice(i, i + 2));
  }
  return t;
}

export class MemoryStream {
  constructor(o = {}) {
    this._m = o.maxMemories ?? 200; if (!import.meta.env?.PROD) this._r = o.rerankFn; this._s = 0; this.entries = [];
  }
  add(e) {
    const text = String(e?.text || '').trim(); if (!text) return null;
    const tags = (e.tags || []).map(String), rec = mkO(1, [e.id || `m${++this._s}`, this._s, text, num(e.timestamp, 0), cl01(num(e.importance, 0.5)), num(e.lat, null), num(e.lon, null), tags, tokenizeKoreanText(`${text} ${tags.join(' ')}`)]);
    if (this.entries.push(rec) > this._m) this.entries.shift();
    return rec;
  }
  retrieve(o = {}) {
    const qt = tokenizeKoreanText(o.query || ''), hq = qt.size, la = o.lat, lo = o.lon, hp = fin(la) && fin(lo), now = o.now || 0;
    return this.entries.map(m => {
      let h = 0; if (hq && m.tokens.size) for (const k of qt) h += m.tokens.has(k);
      const lex = h ? mn(1, h * (0.7 / hq + 0.3 / mn(m.tokens.size, hq * 3))) : 0;
      const hs = hp && fin(m.lat) && fin(m.lon), sp = hs ? ex(-distanceMeters(la, lo, m.lat, m.lon) / 1200) : 0;
      return mkO(26, [m, rd(0.35 * 0.96 ** mx(0, (now - m.timestamp) / 36e5) + 0.3 * m.importance + 0.35 * (hq && hs ? 0.65 * lex + 0.35 * sp : hq ? lex : hs ? sp : 0.5), 6)]);
    }).sort((a, b) => b.score - a.score || b.memory.timestamp - a.memory.timestamp || a.memory.seq - b.memory.seq).slice(0, o.topK ?? 5);
  }
}

if (!import.meta.env?.PROD) {
  Object.assign(MemoryStream.prototype, {
    hasTag(t) { return this.entries.some(e => e.tags.includes(t)); },
    size() { return this.entries.length; },
    async retrieveAsync(o = {}) {
      const { query = '', topK = 5, candidateK = 16 } = o, base = this.retrieve({ ...o, topK: candidateK });
      if (typeof this._r != 'function' || !query || base.length <= 1) return base.slice(0, topK);
      try {
        const sc = await this._r(query, base.map(b => b.memory.text));
        if (Array.isArray(sc) && sc.length === base.length)
          return base.map((it, i) => ({ ...it, score: rd(0.45 * it.score + 0.55 * cl01(+sc[i] || 0), 6) }))
            .sort((a, b) => b.score - a.score || a.memory.seq - b.memory.seq).slice(0, topK);
      } catch {}
      return base.slice(0, topK);
    },
  });
}

export function scheduleActivity(npc, todHour, weather = 'clear', ev = null) {
  const h = ((+todHour || 0) % 24 + 24) % 24, occ = String(npc?.occupation || ''), age = num(npc?.age, 35);
  const an = npc?.anchors || {}, home = an.home || { lat: SEOUL_ORIGIN.lat, lon: SEOUL_ORIGIN.lon, label: npc?.district || T.pr.d.dist };
  const isR = isRainW(weather), isH = npcRe('hw', weather || '');
  const eh = ((h + ((hashString(npc?.uuid || npc?.id || 'npc') % 70) - 35) / 100) % 24 + 24) % 24;
  const rows = T.sc.find(([k]) => !k || (k === 'p0' && age >= 65) || npcRe(k, occ))[1];
  let [, , act, ak, spd, ind, rsn] = rows.find(r => eh >= r[0] && eh < r[1]) || rows[rows.length - 1];
  let tg = an[ak] || home, inD = !!ind, sh = false;
  if (!import.meta.env?.PROD && ev?.type === 'festival' && !isH && h >= (ev.startHour ?? 11) && h <= (ev.endHour ?? 21) && (act === 'park_leisure' || act === 'social_chat' || (ev.aware && act !== 'home_rest'))) {
    const le = an.leisure || home;
    act = 'social_chat'; tg = { lat: num(ev.lat, le.lat), lon: num(ev.lon, le.lon), label: ev.name || T.pr.fe }; spd = 1.3; inD = false; rsn = 'festival';
  }
  if (isR && (!inD || (isH && act === 'lunch_local'))) { act = 'rain_shelter'; tg = an.shelter || home; spd = isH ? 1.65 : 1.5; inD = sh = true; rsn = 'rain'; }
  return mkO(2, [act, tg, spd, inD, sh, rsn]);
}

export function sanitizeUntrustedText(raw, maxLen = 280) {
  let text = String(raw ?? '').replace(R.ct, ' ').trim(), hit = false;
  for (const re of R.inj || []) { if (re.test(text)) { hit = true; text = text.replace(re, T.pr.b); } re.lastIndex = 0; }
  text = text.replace(/\s+/g, ' ').trim();
  return mkO(21, [text.length > maxLen ? text.slice(0, maxLen) + '…' : text, hit]);
}

const joinOpt = (a, o) => a.filter(([k]) => o?.[k]).map(([k, p]) => p + o[k]).join('');

export function buildNemotronSystemPrompt(npc, ctx = {}, honorific = null, memories = []) {
  const P = T.pr, dist = distOf(npc), mems = (memories || []).slice(0, 4).map((m, i) => `  ${i + 1}. ${sanitizeUntrustedText(m?.memory?.text || m?.text || '', 120).text}`);
  const [lat, lon] = ['lat', 'lon'].map(k => rd(+(ctx[k] ?? npc?.anchors?.home?.[k] ?? SEOUL_ORIGIN[k]), 4));
  return fmtTpl(P.t, {
    ...P.d, ...npc, ...ctx, ...(honorific || HONORIFIC_REGISTERS.L1), dist, place: ctx.placeLabel || dist,
    tod: fin(ctx.todHour) ? fmtClk(ctx.todHour) : '12:00', lat, lon,
    weather: T.wk[ctx.weather || 'clear'] || ctx.weather || '',
    ol: joinOpt(P.o, npc), cl: joinOpt(P.c, { ...ctx, en: ctx.event?.name }),
    mb: mems.length ? P.m + mems.join('\n') : '',
  });
}

export class NemotronBridge {
  constructor(o = {}) {
    const t = this.tier = o.tier || 'tier0', d = T.cfg[t]; if (!d) throw Error(t);
    this._c = [o.endpoint || d[0], o.model || d[1], o.fetchFn || globalThis.fetch?.bind(globalThis)];
    const k = o.apiKey || (!import.meta.env?.PROD && typeof process < 'u' && process.env?.NVIDIA_API_KEY) || ''; this._k = () => k;
  }
  async generateDialogue(p) {
    const { npc, interlocutor: ir, worldCtx: w = {}, memories: m = [], rng } = p, [ep, md, ff] = this._c;
    const h = selectHonorificRegister(npc, ir, w), sa = sanitizeUntrustedText(p.userUtterance || T.pr.u);
    const mk = (ti, mo, fb, rep) => mkO(3, [ti, mo, fb, rep, h, evaluateHonorificCompliance(rep, h.level), sa.injectionDetected]);
    const t0 = fb => {
      const D = T.pr.d, dist = distOf(npc), mt = m[0]?.memory?.text || m[0]?.text || '', evT = w.event?.type, [, , RS, NF] = T.soc.we;
      let ai; const bi = sa.injectionDetected ? 0 : isRainW(w.weather) ? 1 : w.activity === RS || evT === RS || npcRe('rs', mt) ? 4 : w.activity === NF || evT === NF || (num(w.todHour, 12) >= 20 && npcRe('nf', mt)) ? 5 : w.met && T.t0[h.level][18] ? 18 : npcRe('qr', sa.text) ? 6 : npcRe('ql', sa.text) ? 7 : npcRe('fs', mt) || evT === 'festival' ? 2 : (ai = T.ab?.[w.activity]) != null && (ai !== 17 || num(w.todHour, 22) >= 19) ? ai : 3;
      const arr = T.t0[h.level][bi] || T.t0[h.level][3];
      return mk('tier0', T.cfg.tier0[1], fb, fmtTpl(arr[~~((rng ? rng() : import.meta.env?.PROD ? Math.random() : 0.37) * arr.length)], [
        dist, npc?.occupation && npc.occupation !== '무직' ? npc.occupation : D.resident,
        w.nearbyLandmark || w.placeLabel || npc?.anchors?.shelter?.label || dist,
        npkTrait(npc)[0], spkTp(w.event?.name || T.pr.f), todKoOf(num(w.todHour, 12)),
        npc?.anchors?.leisure?.label || w.placeLabel || dist, npc?.anchors?.home?.label || dist, w.lt || T.pr.d.talk,
      ]));
    };
    const k = this._k(), [M, CT, AJ, AU, BR] = T.cfg.h;
    if (this.tier === 'tier0') return t0(false);
    if (!ff || !ep || (this.tier === 'tier2' && !k)) return t0(true);
    const body = { model: md, ...T.cfg.p, messages: [mkO(25, ['system', buildNemotronSystemPrompt(npc, w, h, m)]), mkO(25, ['user', fmtTpl(T.cfg.ut, [sa.text])])] };
    try {
      const r = await ff(ep.replace(/\/+$/, '') + T.cfg.ep, { method: M, headers: { [CT]: AJ, ...(k && { [AU]: BR + k }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(6e3) });
      const txt = r?.ok ? sanitizeUntrustedText((await r.json())?.choices?.[0]?.message?.content || '', 320).text : '';
      if (!txt) throw Error();
      return mk(this.tier, md, false, txt);
    } catch { return t0(true); }
  }
}

if (!import.meta.env?.PROD) {
  NemotronBridge.prototype.toJSON = function () {
    const [endpoint, model] = this._c;
    return { tier: this.tier, endpoint, model, timeoutMs: 6e3, hasApiKey: !!this._k() };
  };
}

const pK = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`), hasT = (m, u, t) => !!m.get(u)?.has(t), addT = (m, u, t) => (m.get(u) || m.set(u, new Set()).get(u)).add(t);
const topT = (m, u) => [...(m.get(u) || [])].pop() || null;
const occCat = n => { const o = n?.occupation || '', a = num(n?.age, 35); return npcRe('oo', o) ? 0 : npcRe('p1', o) || a <= 24 ? 1 : npcRe('p2', o) ? 2 : a >= 60 || npcRe('fo', o) ? 3 : 0; };
const pText = n => T.pf.map(k => n?.[k] || '').join(' ');
export const npkTrait = n => {
  if (isKid(n)) return [T.ch.hobby];
  const s = pText(n), o = [];
  for (const [r, l] of R.npk || []) if (r.test(s) && o.push(l) > 1) break;
  return o.length ? o : [T.pr.d.hobby];
};
const todReg = h => T.sp.win.find(([a, b]) => h >= a && h <= b)?.[2] || 'default';
const addM = (m, k, v, ts, imp, la, lo, tg) => addMem(m, fmtTpl(T.soc.mm[k], v), ts, imp, la, lo, tg);

// 오프라인에서 구운 시민별 하루 계획(scripts/bake-npc-routines.mjs): [시작, 끝, 활동, 앵커, 속도, 실내, 이유]
export const planAt = (n, h) => n?.plan?.find(r => h >= r[0] && h < r[1]);
// 말을 건, 태운 지명 NPC 1명만 계획 행을 따른다. t = { n } (t.a 목적지 앵커, t.in 실내, t.ex 나올 앵커)
// 0 그대로, 1 새 목적지, 2 실내 행 앵커 45m 안 도착(사라짐), 3 실내에서 나옴(t.ex 근처 재등장)
export function stepTrack(t, h, w, lat, lon) {
  const an = t.n.anchors, rn = isRainW(w), r = !rn && planAt(t.n, normH(h)), a = an[rn ? 'shelter' : r ? r[3] : 'home'] || an.home, ex = t.in && t.a;
  if (r !== t.r || a !== t.a) {
    t.r = r; t.ind = rn || !r || !!r[5];
    if (ex && t.ind && a === ex) return 0;
    t.a = a; if (!ex) return 1;
    t.in = 0; t.ex = ex; return 3;
  }
  return !t.in && t.ind && distanceMeters(lat, lon, a.lat, a.lon) <= 45 ? (t.in = 1, 2) : 0;
}
// The street roster asks this for thousands of citizens each time the player walks or drives 55 m, and the answer only changes when
// one of its inputs does. Keep the last answer per citizen with those inputs (hour window and plan row, weather, zone, district,
// event, the anchors it can point at, profile fields) and return it while they all match. Same object fields as computing anew.
// The district only decides whether the citizen counts as local, so both answers are kept: a citizen near a border is asked for
// two or more districts in one refresh, and one answer per citizen was thrown away each time.
const samePf = (a, n) => { if (!a) return !T.pf; for (let i = 0; i < a.length; i++) if (a[i] !== n[T.pf[i]]) return false; return true; };
const isLocal = (g, d, lb) => !!g && (d === g || lb.includes(g));
let swLabel = ''; // the place label the last spawnWeight0 compared with the district
export function computeSpawnWeight(n, c = {}) {
  if (!n || typeof n !== 'object') return spawnWeight0(n, c);
  const h = normH(c.todHour), br = todReg(h), pb = !isRainW(c.weather) && planAt(n, h), an = n.anchors, ak = T.sp.ak, M = swMemo.get(n);
  if (M && M.T === T && M.br === br && M.pb === pb && M.w === c.weather && M.z === c.zoneType && M.e === c.activeEvent &&
      M.an === an && (!an || M.a0 === an[ak[0]] && M.a1 === an[ak[1]] && M.a2 === an[ak[2]] && M.a3 === an[ak[3]] && M.a4 === (pb ? an[pb[3]] : undefined) && M.hm === an.home && M.wk === an.work) &&
      M.age === n.age && M.oc === n.occupation && M.ht === n.housing_type && M.ds === n.districtShort && M.di === n.district && samePf(M.pf, n)) return isLocal(c.district, M.d, M.lb) ? M.r1 ||= spawnWeight0(n, c) : M.r0 ||= spawnWeight0(n, c);
  const r = spawnWeight0(n, c), d = distOf(n), lb = swLabel, near = isLocal(c.district, d, lb);
  swMemo.set(n, { T, br, pb, w: c.weather, z: c.zoneType, d, lb, e: c.activeEvent, an, a0: an?.[ak[0]], a1: an?.[ak[1]], a2: an?.[ak[2]], a3: an?.[ak[3]],
    a4: pb && an ? an[pb[3]] : undefined, hm: an?.home, wk: an?.work, age: n.age, oc: n.occupation, ht: n.housing_type, ds: n.districtShort, di: n.district, pf: T.pf ? T.pf.map(k => n[k]) : null, r0: near ? null : r, r1: near ? r : null });
  return r;
}
function spawnWeight0(n, c = {}) {
  const h = normH(c.todHour), isR = isRainW(c.weather), br = todReg(h), S = T.sp, W = S.w, [HM, WK, LE, SH] = S.ak, Z = S.z;
  const cat = occCat(n), age = num(n?.age, 35), an = n?.anchors || {}, d = distOf(n), ez = !import.meta.env?.PROD && !/auto|mix/.test(c.zoneType || 'auto') ? c.zoneType : '';
  let w = 1, ak = HM, ti = 0, cg = null;
  if (br[0] === 'r') [w, ak, ti] = !cat && (!ez || /sub|com/.test(ez)) ? [W[0], ez && ez === Z[3] ? WK : SH, 1] : cat === 1 && (!ez || /cam|sub/.test(ez)) ? [W[1], WK, 2] : [W[2], age >= 60 ? LE : HM, 0];
  else if (br[0] === 'l') { if (!cat || cat === 2) [w, ak, ti, cg] = [W[3], WK, 3, `lunch:${an.work?.label || d}:${cat}`]; else ak = LE; if (ez && ez === Z[3]) w *= W[4]; }
  else if (br[0] === 'a') [w, ak, ti] = age >= 60 || cat === 3 || npcRe('vh', n?.housing_type || '') ? [W[5], ez && ez === Z[4] ? HM : LE, 4] : [W[6], WK, 0];
  else if (br[0] === 'e') { [w, ak, ti] = npcRe('lp', pText(n)) || npcRe('ts', d) ? [W[7], LE, 5] : [1, SH, 0]; if (ez && !/res|cam/.test(ez)) w *= W[8]; }
  if (c.activeEvent) { w *= String((!import.meta.env?.PROD && (c.activeEvent.name || c.activeEvent.topic)) || c.activeEvent).includes(d) ? W[11] : W[12]; ti ||= 7; }
  const pb = !isR && planAt(n, h); if (pb) { ak = pb[3]; w *= pb[5] ? .5 : 1.3; }
  const lb = swLabel = an[ak]?.label || ''; if (isLocal(c.district, d, lb)) w *= W[13];
  let zone = ez || Z.slice(0, 4).find((_, i) => npcRe('z' + i, lb)) || Z[4];
  if (isR) ez && /park|res/.test(ez) ? (w *= W[9]) : (w *= W[10], ak = SH, zone = Z[0], ti = 6);
  return mkO(4, [rd(w), isR ? 'rain' : br, br, ak, zone, /sub|com/.test(zone), S.tg[ti], isR ? null : cg, an[ak] || an.home || { ...SEOUL_ORIGIN, label: d }, pb ? pb[2] : null]);
}

// 외형은 프로필(성별, 나이, 직업)에서 정한다. 현장 작업복(kr-worker)은 남자 모델이라 여자는 사무복이나 청년복으로
export const pickCitizenArchetype = n => {
  const f = +(n?.sex === T.ch.sx[1]), a = num(n?.age, 35), o = n?.occupation || '';
  return T.ar[isKid(n) || a < 12 ? 5 + f : a >= 65 ? 7 + f : !f && npcRe('wk', o) ? 4 : a <= 29 || npcRe('p1', o) ? 2 + f : f];
};
// 외형 a가 시민 n의 성별, 나이와 맞는지 (T.ar 순서: 사무 남녀, 청년 남녀, 작업복 남, 아이 남녀, 어르신 남녀)
export const arFits = (a, n) => {
  const i = T.ar.indexOf(a), g = +(n?.sex === T.ch.sx[1]), y = num(n?.age, 35), k = isKid(n) || y < 12;
  return !n || i < 0 || g === +'010100101'[i] && (i === 5 || i === 6 ? k : !k && (i > 6 ? y >= 60 : i > 1 && i < 4 ? y <= 39 : y >= (i > 3 ? 18 : 22) && y <= 69));
};
// 보호자 n과 함께 다니는 초등학생 프로필 (f: 여자아이)
const mkKid = (gn, f, hs) => ({ ...gn, ...mkO(19, [`child:${gn.uuid}`, (gn.displayName || '김')[0] + (f ? T.ch.namesF : T.ch.namesM)[hs % 6], T.ch.sx[f], 7 + (hs % 5), T.ch.roleKo, T.ch.roleKo, T.ch.ed, T.ui.f[22], fmtTpl(T.ch.persona, [gn.displayName, distOf(gn)]), T.ch.hobby, true, gn.uuid]) });
// 정해진 외형 a에 맞는 시민을 고른다: n이 맞으면 n, 아이 외형이면 n을 보호자로 둔 아이, 아니면 풀에서 같은 성별, 나이대,
// 그래도 없으면 외형을 n의 프로필에 맞춘다(ok: 그 외형 모델이 있는지). 반환 [외형, 시민]
export const fitLook = (a, n, pool, hs, ok) => {
  if (arFits(a, n)) return [a, n];
  const i = T.ar.indexOf(a), m = i === 5 || i === 6 ? null : (pool || []).filter(p => arFits(a, p)), b = n && pickCitizenArchetype(n);
  return !m && n && !isKid(n) ? [a, mkKid(n, i - 5, hs >>> 0)] : m?.length ? [a, m[(hs >>> 0) % m.length]] : n && ok(b) ? [b, n] : [a, n];
};

// Before a population tile arrives, several sidewalk slots can draw
// the same local profile. Keep its first appearance and look for another
// matching person in the small template pool. Never relabel a census ID.
export function freeProfile(arch, person, pool, seed, used) {
  if (!person?.uuid || !used.has(person.uuid)) return person;
  if (person.npc_id) return null;
  for (let i = 0; i < pool.length; i++) {
    const p = pool[((seed >>> 0) + i) % pool.length];
    if (!p.uuid || used.has(p.uuid) || p.npc_id) continue;
    if (arFits(arch, p)) return p;
    if (person.guardianUuid && !isKid(p) && !used.has('child:' + p.uuid)) {
      return mkKid(p, T.ar.indexOf(arch) - 5, seed >>> 0);
    }
  }
  return null;
}

// 실제 키: 성인은 사이즈코리아 8차(2020~21) 성별, 나이대 평균 키, 아이와 청소년은 2017 소아청소년 성장도표 50백분위(질병관리청), 사람마다 표준편차 약 5.4cm.
// 값은 공개 표를 반올림한 추정이며, 모델 키(manifest heightM)로 나눠 인스턴스 배율로 쓴다
export const HB = [96, 103, 110, 116, 122, 128, 133, 139, 145, 151, 159, 165, 169, 171, 173, 174], HG = [95, 102, 109, 115, 121, 127, 133, 139, 146, 152, 156, 158, 160, 160, 160, 161];
export const HM = [174, 174, 172, 170, 167, 164], HF = [161, 161, 159, 157, 155, 151];
export const realHs = (n, h0, mh) => {
  if (n?.streetId) h0 = hashString(n.streetId);
  const z = cl((((h0 >>> 4) & 255) + ((h0 >>> 12) & 255) + ((h0 >>> 20) & 255)) / 255 - 1.5, -1.5, 1.5) * 2, f = n?.sex === T.ch.sx[1];
  if (!n) return .96 + (h0 % 8) * .01;
  const age = cl(+n.age || 35, 3, 99), cm = age < 19 ? (f ? HG : HB)[cl(Math.round(age) - 3, 0, 15)] * (1 + z * .025) : (f ? HF : HM)[cl(Math.floor(age / 10) - 2, 0, 5)] + z * 5.4;
  return cl(cm / 100 / mh, .7, 1.45);
};
// 걷는 속도(m/s): Bohannon and Andrews 2011 메타분석의 편한 걸음 속도(성별, 나이대)에 도시 보도 보정 0.93(혼잡, 구경, 추정).
// 아이는 6세 미만 약 0.9, 6~12세 약 1.04 m/s (추정). 개인차와 성격, 날씨는 npc.js에서 곱한다
const SPM = [1.36, 1.43, 1.43, 1.43, 1.34, 1.26, 0.97], SPF = [1.34, 1.34, 1.39, 1.31, 1.24, 1.13, 0.94];
export const realSpd = n => {
  if (!n || !(+n.age >= 0)) return 0;
  const age = +n.age; if (age < 13) return rd(0.93 * (age < 6 ? 0.95 : 1.12), 2);
  return rd(0.93 * (n.sex === T.ch.sx[1] ? SPF : SPM)[cl(Math.floor(age / 10) - 2, 0, 6)], 2);
};
export const getArchetypeCadence = a => ARCHETYPE_CADENCE[!import.meta.env?.PROD && a === 'kr-kid-m' ? T.ar[5] : !import.meta.env?.PROD && a === 'kr-kid-f' ? T.ar[6] : a] || ARCHETYPE_CADENCE[T.ar[2]];
export const stepWalkPhase = (p, d, a, s = 1) => ((p || 0) + (d > 0 ? d / (getArchetypeCadence(a).strideLen * mx(0.4, s)) : 0)) % 1;

// Few of a street's walkers are in work clothes (ambient-crowd.js workClothes has the numbers), estimated
const WORK_WEAR = .15;
const cwRow = (d = '', h0 = 12.5, w = 'clear', z = '') => {
  const h = normH(h0), dy = isDay(h, w);
  const o = (h >= 17.5 && npcRe('ts', d) ? 1 : h >= 7.5 && h <= 19 && (z === 'park' || npcRe('z2', d) || /송파|여의도|반포/.test(d)) ? 2 : h >= 7.5 && h < 18 && (npcRe('z3', d) || npcRe('nf', d) || /종로|중구/.test(d)) ? 3 : h >= 18 ? 4 : 0) * 5;
  const cls = inClass(h), rest = !!restDayFn(), kd = dy && kidsDay();
  return i => { const g = arGrp(i), v = CW.charCodeAt(o + g) - 97; return g === 0 && rest ? rn(v * OFFICE_REST) : g === 2 ? rn(v * WORK_WEAR) : g === 3 && cls ? rn(v * KIDS_AT_SCHOOL) : g === 3 && kd ? rn(v * KIDS_DAY) : dy || g < 3 ? v : g === 3 ? 0 : mn(v, 7); };
};
export const getDistrictCrowdWeights = (d, h, w, z) => { const g = cwRow(d, h, w, z); return Object.fromEntries(T.ar.map((k, i) => [k, g(i) / 10])); };

export function pickCrowdArchetype(d, h, w, seed, av = T.ar, z = '') {
  const g = cwRow(d, h, w, z), wg = k => g(T.ar.indexOf(k)) || 0;
  let t = 0; for (const k of av) t += wg(k);
  if (t) for (let r = hashString(seed) % t, i = 0; i < av.length; i++) if ((r -= wg(av[i])) < 0) return av[i];
  return av[0];
}

const greetingCandidates = [], greetingGroups = [], greetingX = [], greetingZ = [];
// Only existing pairs need checking. Mark each member in the first pass
// over the current crowd, then advance the pair once in the second pass.
const canGreet = a => canStop(a) && !(a.hl || a.talkT || a.specT || a.wt || a.afterMeet || a.chatGap > 0 ||
  a.st || a._cp || a._rd || a._rb || a.cmp || a._escort || a.wsPh || a.gesture === 'phone');
function advanceGreeting(g, dt, range, now) {
  const { a, b } = g;
  const live = g.seen === 3 && a.grW === b && b.grW === a && a.grT > 0 && b.grT > 0 &&
    a.npc?.uuid === g.aId && b.npc?.uuid === g.bId &&
    canGreet(a) && canGreet(b) && sameLevel(a, b) && distAg(a, b) <= range + .35;
  g.seen = 0;
  const left = live ? mx(0, a.grT - dt) : 0;
  // A reply belongs to this exact, still visible exchange. Notify the
  // simulation before clearing the last bow, including interrupted pairs.
  g.exchange?.(g, live, left, now);
  if (!left) {
    for (const p of [a, b]) if (p._gr === g) {
      p.grT = p.grBow = 0; p.grW = p._gr = null;
      if (!live && g.line && p === g.first && p.gm === g.until && p.gl === g.line) p.gm = 0;
    }
    return;
  }
  a.grT = b.grT = left;
  // Estimates in seconds. Finish both bows before the first walking step.
  const elapsed = g.duration - left, span = Math.min(1.1, g.duration - .34);
  const reply = g.first === a ? b : a;
  g.first.grBow = Math.min(1, mx(0, (elapsed - .06) / span));
  reply.grBow = Math.min(1, mx(0, (elapsed - .26) / span));
}

export function stepNeighborGreeting(ag = [], now = 0, dt = 0, o = {}) {
  const md = !import.meta.env?.PROD ? (o.maxDistM ?? 2.3) : 2.3, cd = !import.meta.env?.PROD ? (o.cooldownSec ?? 18) : 18, mp = !import.meta.env?.PROD ? (o.maxPairs ?? 2) : 2;
  let n = 0;
  const ok = a => a && now - (a.grCd ?? -1e9) >= cd && canGreet(a) && ((!import.meta.env?.PROD && !a.pts) || a.pts.length > 2) && (a.gu || (!import.meta.env?.PROD && a.npc?.districtShort));
  for (const a of ag) if (a?._gr) a._gr.seen |= a._gr.a === a ? 1 : 2;
  // Snapshot only positions. A greeting can claim a later candidate in this same pass.
  let count = 0;
  for (let i = 0; i < ag.length; i++) {
    const a = ag[i];
    if (a?._gr?.seen) advanceGreeting(a._gr, dt, md, now);
    const group = !a?.grT && ok(a);
    if (!group) continue;
    greetingCandidates[count] = i; greetingGroups[count] = group;
    greetingX[count] = a.x; greetingZ[count++] = a.z;
  }
  // Keep the original pair order and indexes, including the indexes used by the seed.
  for (let k = 0; k < count && n < mp; k++) {
    const i = greetingCandidates[k], a = ag[i], ga = greetingGroups[k], x = greetingX[k], z = greetingZ[k], planar = fin(x);
    if (a.grT) continue;
    for (let l = k + 1; l < count; l++) {
      if (planar && fin(greetingX[l]) && (Math.abs(x - greetingX[l]) > md || Math.abs(z - greetingZ[l]) > md)) continue;
      if (greetingGroups[l] !== ga) continue;
      const j = greetingCandidates[l], b = ag[j];
      if (b.grT || !(distAg(a, b) <= md) || !sameLevel(a,b)) continue;
      a.grT = b.grT = (120 + (((a.hs0 ^ b.hs0 ^ i ^ j ^ ~~(now / cd)) >>> 0) % 61)) / 100;
      a._gr = b._gr = { a, b, first: a, aId: a.npc?.uuid, bId: b.npc?.uuid, duration: a.grT, seen: 0 };
      a.grBow = b.grBow = 0;
      a.grW = b; b.grW = a; a.grCd = b.grCd = now; n++; break;
    }
  }
  return n;
}

export function expandMultiGenRoster(scored, c = {}) {
  const lim = c.limit ?? 24, ch = T?.ch;
  const kidsN = ch && isDay(normH(c.todHour), c.weather) && !inClass(normH(c.todHour)) ? mn(4, mx(2, rn(lim * 0.14))) : 0;
  const aLim = mx(1, lim - kidsN), out = [], used = new Set(), seenA = new Set(), seenG = new Set();
  for (const p of [1, 0]) for (const r of scored) {
    if (out.length >= aLim) break;
    const ar = pickCitizenArchetype(r.npc);
    if (!used.has(r.npc.uuid) && (!p || !seenA.has(ar))) { seenA.add(ar); used.add(r.npc.uuid); out.push(r); }
  }
  let k = 0;
  for (const g of out.filter(r => r.npc.age >= 26 && r.npc.age <= 78).sort((a, b) => +npcRe('ch', b.npc.family_type || '') - +npcRe('ch', a.npc.family_type || ''))) {
    if (k >= kidsN) break;
    const gn = g.npc; if (seenG.has(gn.uuid)) continue;
    seenG.add(gn.uuid);
    const kid = mkKid(gn, k & 1, hashString(gn.uuid));
    out.push({ ...g, npc: kid, spawnTag: ch.tag, clusterId: g.clusterId || `fam:${gn.uuid}`, clusterLead: gn.uuid });
    k++;
  }
  return out.slice(0, lim);
}

export function selectSpawnRoster(citizens, c = {}) {
  const rng = mulberry32(c.seed ?? 2026), hc = fin(c.centerLat) && fin(c.centerLon), mr = !import.meta.env?.PROD ? num(c.radiusM, Infinity) : Infinity;
  let scored = (citizens || []).map(npc => {
    const sw = computeSpawnWeight(npc, c), d = hc ? distanceMeters(c.centerLat, c.centerLon, sw.target.lat, sw.target.lon) : 0;
    return !import.meta.env?.PROD && d > mr ? 0 : { npc, ...sw, distM: rn(d), score: sw.weight / (hc ? 1 + d / 180 : 1) + rng() * 0.04 };
  });
  if (!import.meta.env?.PROD) scored = scored.filter(Boolean);
  scored.sort((a, b) => b.score - a.score || a.distM - b.distM);
  const roster = (!import.meta.env?.PROD && !c.multiGen) ? scored.slice(0, c.limit ?? 32) : expandMultiGenRoster(scored, c), gm = new Map();
  let cc = 0, stats = null;
  for (const r of roster) {
    const k = r.clusterGroup || (/eve|aft/.test(r.baseRegime) && `${r.baseRegime}:${r.target.label}`);
    if (k) (gm.get(k) || gm.set(k, []).get(k)).push(r);
  }
  for (const [k, a] of gm) for (let i = 0; i + 1 < a.length; i += 3) a.slice(i, i + 3).forEach((m, idx, ch) => Object.assign(m, mkO(16, [`${k}#${idx ? cc : ++cc}`, ch[0].npc.uuid, idx, ch.length])));
  if (!import.meta.env?.PROD) {
    const byZone = { ...T.sp.z0 }, n = roster.length || 1; let cov = 0, sen = 0, off = 0;
    for (const r of roster) { byZone[r.zone] = (byZone[r.zone] || 0) + 1; cov += r.isCovered; sen += num(r.npc.age, 35) >= 60; off += !occCat(r.npc); }
    stats = mkO(5, [roster.length, byZone, rd(cov / n), rd(sen / n), rd(off / n), cc]);
  }
  const reg = roster[0]?.regime || (isRainW(c.weather) ? 'rain' : todReg(num(c.todHour, 12.5)));
  return mkO(17, [reg, T.sp.mk[reg] || T.sp.mk.default, c.weather || 'clear', roster, stats]);
}

export function evalHab(cov, y, slp, rc, fb, nb, cv, rsc, cc, ds, dh) {
  if (cov === 3 || rc < 1 || rc > 4 || slp > .16 || (cov === 1 && (y > 135 || slp > .12 || fb < 4 || nb < 12)) || (y > 125 && (fb < 4 || nb < 12)) || (cov !== 2 && fb < 1 && nb < 4 && dh > 130) || (cov === 2 && (slp > .08 || (dh > 160 && nb < 3)))) return null;
  const zone = ds <= 145 ? 'subway' : cc >= 2 ? 'campus' : cov === 2 && cv < 8e3 ? 'park' : cv >= 9e3 ? 'commercial' : 'residential';
  let v = (cov === 2 ? .12 : .07) + mn(.56, Math.sqrt(mx(0, cv)) / 340) + mn(.18, rsc * .006) + mn(.22, cc * .07) + (rc <= 2 && cv > 8e3 ? .16 : 0) + (ds <= 145 ? .24 : dh <= 150 ? .1 : 0);
  if (zone === 'residential') v = mn(v, rc >= 4 ? .26 : .34);
  return [rd(cl(v, 0, 1)), zone];
}
export function evaluateSidewalkHabitat(o = {}) {
  const r = evalHab(o.cover ?? 0, o.y ?? 30, o.slope ?? 0, o.roadClass ?? 3, o.frontBldgs ?? 0, o.nearBldgs ?? 0, o.comVolume ?? 0, o.resCount ?? 0, o.campusCount ?? 0, o.distSubwayM ?? 1e9, o.distHubM ?? 1e9);
  return r ? { walkable: true, vitality: r[0], zone: r[1] } : { walkable: false, vitality: 0, zone: 'none' };
}

const SW_M = [30, 10, 0, 30, 10, 130, 115, 48, 130, 62, 120, 115, 80, 135, 55, 95, 95, 100, 95, 65, 115, 25, 0, 48, 25];
export function sidewalkFlowMultiplier(zone, todHour = 12.5, weather = 'clear') {
  const zi = T.sp.z.indexOf(zone);
  if (zi < 0) return 0;
  const h = ((+todHour || 0) % 24 + 24) % 24;
  const ri = h < 6.2 || h >= 22.5 ? 0 : (h >= 7.5 && h <= 9.5) || (h >= 18 && h <= 20) ? 1 : h >= 11.75 && h <= 13.5 ? 2 : 3;
  return rd(SW_M[ri * 5 + zi] * (isRainW(weather) ? SW_M[20 + zi] / 1e4 : .01));
}

export function computeAffinity(a, b) {
  if (!a || !b) return 0;
  const bf = T.k[19][7];
  let s = -0.06 + (distOf(a) === distOf(b) ? 0.24 : 0) + (occCat(a) === occCat(b) ? 0.2 : 0) + (a[bf] && a[bf] !== T.ui.f[22] && a[bf] === b[bf] ? 0.16 : 0) + (a.housing_type && a.housing_type === b.housing_type ? 0.06 : 0);
  const ag = ab(num(a.age, 35) - num(b.age, 35)), ta = tokenizeKoreanText(pText(a)), tb = tokenizeKoreanText(pText(b));
  s += ag <= 5 ? 0.18 : ag <= 12 ? 0.07 : ag >= 30 ? -0.08 : 0;
  if (ta.size && tb.size) { let c = 0; for (const x of ta) c += tb.has(x); s += mn(0.32, c / (ta.size + tb.size - c) * 0.75); }
  return rd(cl(s + ((hashString(pK(a.uuid, b.uuid)) % 19) - 9) / 100, -1, 1));
}

const visiting = id => typeof id === 'string' && id.startsWith('nsim:');
export class SocialEngine {
  constructor(o = {}) {
    this.edges = new Map(); this.topics = new Map(); this._cd = new Map(); this.feed = []; this._topic = null; this.journal = o.journal;
    this._r = mulberry32(o.seed ?? 2026); this._s = [0, 0, 0, 0, 0];
  }
  // A shared world can reuse all the same numbers after reconnecting.
  // Keep its news and encounters out of this body's local history.
  leaveCommunity() {
    this.journal?.leaveCommunity();
    for (const map of [this.edges, this._cd])
      for (const key of map.keys()) if (visiting(key) || key.includes('|nsim:')) map.delete(key);
    for (let i = this.feed.length - 1; i >= 0; i--) {
      const e = this.feed[i];
      if (visiting(e.speakerUuid) || visiting(e.listenerUuid)) this.feed.splice(i, 1);
    }
  }
  news(id) { return visiting(id) ? this.journal?.visiting : this.journal; }
  topicAt(now) { return this.journal ? this.journal.visiting?.active(now) || this.journal.active(now) : this._topic; }
  get activeTopic() { return this.topicAt(Date.now()); }
  hasTopic(u, t, now = Date.now()) { return this.journal ? !!this.news(u)?.heard(u, now, t) : hasT(this.topics, u, t); }
  knownTopic(u, now = Date.now()) { return this.journal ? this.news(u)?.heard(u, now)?.text : topT(this.topics, u); }
  getEdge(a, b) { const k = pK(a.uuid, b.uuid); return this.edges.get(k) || this.edges.set(k, mkO(6, [a.uuid, b.uuid, a.displayName, b.displayName, computeAffinity(a, b), 0, 'L1', [], 0])).get(k); }
  injectTopic(n, raw, o = {}) {
    const tp = sanitizeUntrustedText(raw, 64).text.slice(0,64); if (!n || !tp) return null;
    if (this.journal) {
      const journal = n.sim?.nsim ? this.journal.forCitizen(n) : this.journal;
      if (!journal.apply({ type:'seed', id:n.uuid, text:tp, at:o.now ?? Date.now() })) return null;
    } else { addT(this.topics, n.uuid, tp); this._topic = tp; }
    this._s[4]++;
    addM(o.memory, 0, [tp], num(o.now, Date.now()), 0.94, o.lat ?? n.anchors?.home?.lat, o.lon ?? n.anchors?.home?.lon, ['topic', 'seed', tp]);
    return mkO(7, [T.soc.ev[0], n.uuid, n.displayName, distOf(n), tp, o.place || distOf(n)]);
  }
  diffusionReach(t = this.activeTopic, u = []) {
    const r = t ? u.filter(x => this.hasTopic(x, t)).length : 0;
    return mkO(8, [t || null, r, u.length, u.length ? rd(r / u.length, 4) : 0]);
  }
  stepSocialTick(o = {}) {
    const ag = o.agents || [], now = o.now || 0, wallNow = num(o.wallNow, now), rng = (!import.meta.env?.PROD && o.rng) || this._r, maxP = o.maxPairs ?? 3, enc = [], evs = !import.meta.env?.PROD ? [] : null, busy = new Set();
    const { _cd: cd, _s: s, feed } = this, at = this.topicAt(wallNow), todKo = todKoOf(o.todHour ?? 12.5);
    const knows = id => this.hasTopic(id, at, wallNow), recent = id => this.knownTopic(id, wallNow);
    const ok = x => x && !busy.has(x.npc.uuid) && x.activity !== 'home_rest' && !(x.talkT > 0) &&
      (!o.natural3d || canStop(x) && !x.afterMeet && !(x.chatGap > 0 || x.wt > 0 && x.meetUntil > o.todHour));
    for (let i = 0; i < ag.length && enc.length < maxP; i++) if (ok(ag[i])) {
      for (let j = i + 1; j < ag.length && enc.length < maxP; j++) if (ok(ag[j])) {
        const a = ag[i], b = ag[j], au = a.npc.uuid, bu = b.npc.uuid, k = pK(au, bu), d = distAg(a, b);
        if (d > (o.maxDistM ?? 4.5) || (o.natural3d && !sameLevel(a,b)) || now - (cd.get(k) ?? -1e9) < (o.cooldownSec ?? 18)) continue;
        const [sp, li] = (at ? knows(bu) && !knows(au) : !recent(au) && recent(bu)) ? [b, a] : [a, b];
        const sn = sp.npc, ln = li.npc, pair = [sn.uuid, ln.uuid, sn.displayName, ln.displayName], ed = this.getEdge(sn, ln), fam = cl01((ed.affinity + 1) * 0.5), same = occCat(sn) === occCat(ln);
        const reg = selectHonorificRegister(sn, { ...ln, familiarity: fam, relation: fam >= 0.72 ? 'friend' : '' }, { setting: sp.activity === 'work_focus' ? 'work' : '' }), lvl = reg.level;
        let tp = at && knows(pair[0]) && !knows(pair[1]) ? at : recent(pair[0]);
        const journal = this.news(pair[0]);
        const source = tp && journal?.heard(pair[0],wallNow,tp);
        if (source?.hold) tp = null;
        if (o.natural3d && tp && ed.affinity < 0.06 && sp.clusterId !== li.clusterId && rng() < 0.62) tp = null;
        const pl = plOf(sp, sn);
        let diff = false;
        if (tp && journal === this.news(pair[1]) && !this.hasTopic(pair[1], tp, wallNow)) {
          // Estimated willingness to retell, never a measure of truth. A trusted
          // direct source helps, while each extra intermediary adds hesitation.
          const trust = source ? (source.tie ? .1 : 0) - .1 * Math.max(0,source.hops - 1) : 0;
          const p = cl(0.45 + 0.4 * ed.affinity + trust, 0.2, 0.95);
          if (rng() < p && (!journal || journal.apply({type:'share', id:sn.uuid, name:sn.displayName, to:ln.uuid, text:tp, at:wallNow, tie:introductionTie(sn,ln)}))) {
            if (!this.journal) addT(this.topics, pair[1], tp);
            diff = true; s[3]++; ed.sharedTopics.push(tp);
            if (ed.sharedTopics.length > 8) ed.sharedTopics.shift();
            addM(o.getMemory?.(ln), 1, [pair[2], tp, pl], wallNow, 0.9, li.lat, li.lon, ['topic', 'diffused', tp]);
            if (!import.meta.env?.PROD) evs.push(mkE(9, 1, [...pair, tp, rd(p), ed.affinity, pl]));
          }
        }
        if (this.journal && tp && !this.hasTopic(pair[1], tp, wallNow)) tp = null;
        const pool = T.soc.ln[lvl][tp ? 't' : 'c'], tpl = pool[~~(rng() * pool.length)], args = [spkTp(tp), pl, distOf(sn), todKo], reply = (!import.meta.env?.PROD && o.replyFn?.(sn, ln, reg, tp, pl)) || fmtTpl(tpl, args), cp = evaluateHonorificCompliance(reply, lvl);
        cd.set(k, now); busy.add(pair[0]); busy.add(pair[1]); s[0]++; s[1]++; s[2] += !cp.compliant;
        if (this.journal) {
          if (cd.size > 512) cd.delete(cd.keys().next().value);
          if (this.edges.size > 512) this.edges.delete(this.edges.keys().next().value);
        }
        ed.turns++; ed.lastHonorific = lvl; ed.lastTs = now; ed.affinity = rd(cl(ed.affinity + (diff || same ? 0.08 : 0.05), -1, 1));
        for (const [x, y] of [[sp, pair[3]], [li, pair[2]]]) addM(o.getMemory?.(x.npc), 2, [y, pl, lvl, fmtA(ed.affinity), reply.slice(0, 48)], wallNow, 0.72, x.lat, x.lon, ['social', lvl, pl]);
        const ev = mkE(10, 2, [...pair, lvl, cp.detectedLevel, cp.compliant, ed.affinity, ed.turns, tp, diff, rd(d, 2), pl, o.weather || 'clear', reply]);
        feed.unshift(ev) > 24 && feed.pop(); enc.push({ ...ev, sp, li, tpl: reply === fmtTpl(tpl, args) ? tpl : null, args }); if (!import.meta.env?.PROD) evs.push(ev); // 16차: 영어 화면은 보일 때 틀과 값을 따로 옮긴다 (socSay)
        break; // the speaker and listener are both busy until the next tick
      }
    }
    return !import.meta.env?.PROD ? mkO(23, [enc, evs]) : { encounters: enc };
  }
}

if (!import.meta.env?.PROD) {
  Object.defineProperty(SocialEngine.prototype, 'stats', { get() { return mkO(15, this._s); } });
  Object.assign(SocialEngine.prototype, {
    getMetrics(u = []) {
      const es = [...this.edges.values()], s = this._s, r = this.diffusionReach(this.activeTopic, u), adj = new Map();
      let tri = 0, trip = 0;
      for (const e of es) { addT(adj, e.a, e.b); addT(adj, e.b, e.a); }
      for (const ns of adj.values()) { const a = [...ns]; trip += a.length * (a.length - 1) / 2; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) tri += hasT(adj, a[i], a[j]); }
      return mkO(11, [es.length, es.length ? rd(es.reduce((a, e) => a + e.affinity, 0) / es.length) : 0, trip ? rd(tri / trip) : 0, s[0], s[3], this.activeTopic, r.reached, r.total, r.rate, s[1] ? rd(s[2] / s[1], 4) : 0]);
    },
    snapshotGraph(u = []) { return { type: T.soc.ev[3], schemaVersion: T.soc.sv, ...this.getMetrics(u), edges: [...this.edges.values()] }; },
  });
}

export function applyWorldEvents(ag = [], st = {}, soc = null, o = {}) {
  const evs = [], now = num(st.now, 0), wNow = num(o.wallNow, now), [rt, nt, RS, NF] = T.soc.we, weTag = T.soc.ev[7];
  const cp = st.carPos, kmh = rn(ab(num(st.carSpeedKmh, 0))), fast = !!cp && (!!st.raceMode || kmh > 90);
  const h = num(st.todHour, 12.5), night = h >= 20 && h <= 22 && !isRainW(st.weather);
  for (const a of ag) if (a?.npc) {
    const n = a.npc, pl = plOf(a, n), ms = o.getMemory?.(n);
    if (fast && distAg(a, cp) <= 35) {
      a.activity = RS; a.specT = 8; a.specX = cp.x; a.specZ = cp.z;
      if (now - (a._rCd ?? -1e9) >= 45) {
        a._rCd = now; addM(ms, 3, [pl, kmh], wNow, 0.92, a.lat, a.lon, [weTag, RS, pl]);
        if (soc && now - (soc._rSeed ?? -1e9) >= 45) { soc._rSeed = now; const inj = soc.injectTopic(n, rt, { now: wNow, memory: ms, lat: a.lat, lon: a.lon, place: pl }); inj && evs.push(inj); }
        evs.push(mkE(18, 7, [RS, n.uuid, n.displayName, pl, `${kmh}km/h`]));
      }
    } else if (night && a.activity !== RS && a.activity !== 'rain_shelter' && (a.zone === 'park' || npcRe('nf', `${distOf(n)} ${pl}`)) && now - (a._nCd ?? -1e9) >= 180) {
      a._nCd = now; if (a.activity !== 'social_chat') a.activity = NF;
      addM(ms, 4, [pl], wNow, 0.84, a.lat, a.lon, [weTag, NF, pl]);
      evs.push(mkE(18, 7, [NF, n.uuid, n.displayName, pl, nt]));
    }
  }
  return evs;
}

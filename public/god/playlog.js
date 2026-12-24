// 플레이 기록 (성격 추정의 행동 증거, public/god/b5.js FEATS + 생태적 플레이 행동 요약).
// 이 브라우저 localStorage에만 남고 어디에도 자동으로 보내지 않는다 (시민과학 내보내기는 사용자가 직접 선택할 때만).
// 10초에 한 번 위치 칸(500m), 날씨 실내외 반응, 놀이 시간만 보고, 나머지는 이벤트로 센다:
//   koop:act talk, jeong -> social / gift -> help / buy, shop, eat, cafe -> shop
//   koop:log aggro(수배), jack(차 빼앗기) -> aggro / help(구급, 소방 임무) / done(퀘스트, 보상) / buy, shop -> shop
// 번들 밖 모듈. index.html 권능 스크립트가 게임 시작 8초 뒤 한 번 불러온다. 프레임 코드 없음.
import { tick10s, recordEvent, sampleFpsOnce, save as savePsychV2, resetPsychV2 } from './psych-v2.js';
const KEY = 'seoulworld-rpg.playlog.v1';
const D = typeof document !== 'undefined' ? document : null;
let L = null, tm = 0, dirty = 0, cells = new Set(), tickCount = 0;

const emptyLog = () => ({ h: 0, c: [], n: {}, tg: 0, eco: { rIn: 0, rOut: 0, hIn: 0, hOut: 0, shop: 0 } });
const load = () => {
  try { L = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem(KEY) || 'null') : L; } catch {}
  L ||= emptyLog();
  L.h ||= 0; L.c ||= []; L.n ||= {}; L.tg ||= 0;
  L.eco ||= { rIn: 0, rOut: 0, hIn: 0, hOut: 0, shop: 0 };
  return L;
};
const sv = () => {
  if (!dirty) return;
  dirty = 0;
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(L)); } catch {}
};
const inc = k => { (L || load()).n[k] = (L.n[k] || 0) + 1; dirty = 1; sv(); recordEvent(k); };
const incEco = k => { const e = (L || load()).eco; e[k] = (e[k] || 0) + 1; dirty = 1; };

function sampleCrowdMetrics(g, p) {
  const npc = typeof g.npc === 'function' ? g.npc() : g.npc;
  if (!npc) return { crowdDistM: null, nearNpc25m: null };
  const list = [...(npc.active || []), ...(npc.crowd || [])];
  if (!list.length) return { crowdDistM: null, nearNpc25m: 0 };
  const near = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
    const d = Math.hypot(a.x - p.x, a.z - p.z);
    if (d <= 25) near.push(d);
  }
  near.sort((a, b) => a - b);
  return {
    crowdDistM: near.length ? near[Math.floor(near.length / 2)] : null,
    nearNpc25m: near.length,
  };
}

export function start() {
  if (tm || !D) return;
  load(); cells = new Set(L.c);
  tm = setInterval(() => {
    const g = window.__game, p = g?.st?.pos; if (!p || D.hidden) return;
    tickCount += 1;
    L.h += 10 / 3600; dirty = 1;
    if ((g.online?.peers?.() || []).length) L.tg += 10 / 3600;
    const c = Math.floor(p.x / 500) + ',' + Math.floor(p.z / 500);
    let isNewCell = false;
    if (!cells.has(c) && cells.size < 4000) { cells.add(c); L.c.push(c); isNewCell = true; }
    // 날씨 반응: 비/눈 또는 폭염 시 실내, 지하철 대피 여부 (10초 단위, 프레임 부하 없음)
    const wxObj = typeof g.weather === 'function' ? g.weather() : g.weather;
    const wx = wxObj?.mode || g.env?.weather || '';
    const sheltered = !!(g.st?.indoor || g.st?.underground || g.st?.mode === 'subway' || g.coverAt?.(p.x, p.z));
    if (wx === 'rain' || wx === 'snow') incEco(sheltered ? 'rIn' : 'rOut');
    else if (wx === 'heat') incEco(sheltered ? 'hIn' : 'hOut');
    // koop.psych.v2: 1분 단위 DSEM 시계열 집계 (상대 거리와 근접 통계만 기록, 원좌표 미저장)
    const { crowdDistM, nearNpc25m } = sampleCrowdMetrics(g, p);
    const onRoad = g.coll?.kindAt ? g.coll.kindAt(p.x, p.z) === 1 : undefined;
    const trf = typeof g.traffic === 'function' ? g.traffic() : g.traffic;
    const pedGreen = onRoad && typeof trf?.pedLight === 'function' ? !!trf.pedLight(p.x, p.z) : undefined;
    tick10s({ dtSec: 10, x: p.x, z: p.z, newCell: isNewCell, weather: wx, sheltered, crowdDistM, nearNpc25m, onRoad, pedGreen });
    if (tickCount % 6 === 1) void sampleFpsOnce();
    if ((L.h * 360 | 0) % 6 === 0) { sv(); savePsychV2(); } // 1분에 한 번 저장
    // 성격 문항: 4분(폰은 8분)에 하나까지, 다른 카드가 없고 3분 이상 논 뒤에만 (public/god/me.js askItem이 나머지 조건을 본다)
    // 8차 비평 (처음 하는 사람으로 다시 해 보기): 첫 소원보다 성격 질문이 먼저 떠서 할 일이 둘로 갈렸다. 누군가를 한 번 돕거나 20분 논 뒤부터 묻는다
    const gs = window.__god?.s || {}, helped = (gs.wn || 0) + Object.keys(gs.vs || {}).length > 0;
    if ((helped ? L.h > 0.05 : L.h > 0.33) && Date.now() - (window.__god?.s?.b?.qt || 0) > (D.body.classList.contains('mb-touch') ? 48e4 : 24e4) && !D.getElementById('god-vg') && !D.getElementById('god-q') && !window.__game?.street?.now) import(new URL('god/me.js', D.baseURI).href).then(m => m.askItem()).catch(() => {});
  }, 10000);
  addEventListener('koop:act', e => {
    const f = e.detail?.fx;
    if (f === 'talk' || f === 'jeong') inc('social');
    else if (f === 'gift') { inc('help'); incEco('shop'); recordEvent('shop'); }
    else if (f === 'buy' || f === 'shop' || f === 'eat' || f === 'cafe') { incEco('shop'); recordEvent('shop'); sv(); }
  });
  addEventListener('koop:log', e => {
    const k = e.detail?.k;
    if (k === 'aggro' || k === 'jack') inc('aggro');
    else if (k === 'help' || k === 'done') inc(k);
    else if (k === 'buy' || k === 'shop' || k === 'cafe') { incEco('shop'); recordEvent('shop'); sv(); }
  });
  addEventListener('pagehide', () => { sv(); savePsychV2(); });
}

/** b5.js featZ가 읽는 요약 (기존 키 호환 유지) */
export function summary() {
  load();
  const pw = typeof window !== 'undefined' ? Object.keys(window.__god?.s?.a || {}).length : 0;
  return { hours: L.h, explore: L.c.length, powers: pw, social: L.n.social || 0, together: L.h > 0 ? L.tg / L.h : 0, help: L.n.help || 0, aggro: L.n.aggro || 0, done: L.n.done || 0 };
}

/** 생태적 행동 요약 (개인식별정보 없음, 500m 칸 개수와 비율만) */
export function ecoSummary(base = null) {
  const s = base || summary(), e = (L || load()).eco || {};
  const h = Math.max(s.hours || 0, 1e-6);
  const rTot = (e.rIn || 0) + (e.rOut || 0), hTot = (e.hIn || 0) + (e.hOut || 0);
  return {
    hours: +((s.hours || 0).toFixed(3)),
    exploreCells500m: s.explore || 0,
    exploreRate: s.hours > 0.05 ? +((s.explore || 0) / h).toFixed(3) : null,
    socialRate: s.hours > 0.05 ? +((s.social || 0) / h).toFixed(3) : null,
    helpRate: s.hours > 0.05 ? +((s.help || 0) / h).toFixed(3) : null,
    shopRate: s.hours > 0.05 ? +((e.shop || 0) / h).toFixed(3) : null,
    rainShelterRate: rTot >= 3 ? +(e.rIn / rTot).toFixed(3) : null,
    heatShelterRate: hTot >= 3 ? +(e.hIn / hTot).toFixed(3) : null,
    rainObs: rTot,
    heatObs: hTot,
  };
}

/**
 * 시민과학 연구 참여용 익명 행동 요약 JSON 생성 (schema: "koop.playdata.v1").
 * NationSim play_calibration.py 의 KOSIS-MRP 보정기가 그대로 읽을 수 있는 무식별 형식.
 */
export function buildPlayDataPayload({ est = null, demo = {}, corr = {}, optIn = false, log = null } = {}) {
  const eco = ecoSummary(log);
  const band = Number.isInteger(demo.band) && demo.band >= 0 && demo.band <= 4 ? demo.band : 1;
  const sx = demo.sx === 0 || demo.sx === 1 ? demo.sx : null;
  const cleanCorr = {};
  if (corr.rain && corr.rain !== 'auto') cleanCorr.rain = corr.rain;
  if (corr.social && corr.social !== 'auto') cleanCorr.social = corr.social;
  if (corr.spend && corr.spend !== 'auto') cleanCorr.spend = corr.spend;
  return {
    schema: 'koop.playdata.v1',
    optIn: !!optIn,
    privacy: { pii: false, spatialBinMeters: 500, localOnlyDefault: true },
    stratum: { band, sx, alone: !!demo.alone },
    big5: est?.mu ? { mu: est.mu.map(v => +v.toFixed(3)), rel: est.rel.map(v => +v.toFixed(3)) } : null,
    behavior: {
      hours: eco.hours,
      exploreCells500m: eco.exploreCells500m,
      exploreRate: eco.exploreRate,
      socialRate: eco.socialRate,
      helpRate: eco.helpRate,
      shopRate: eco.shopRate,
      rainShelterRate: eco.rainShelterRate,
      heatShelterRate: eco.heatShelterRate,
    },
    alterEgoCorrections: cleanCorr,
    correctionCount: Array.isArray(corr.history) ? corr.history.length : Object.keys(cleanCorr).length,
  };
}

export function reset() { L = emptyLog(); cells = new Set(); dirty = 1; sv(); resetPsychV2(); }

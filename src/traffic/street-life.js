// 길거리 교통 생활 (2026-12-10): 수배 단계(★), 경적 소리.
// 차량 형상은 scripts/bake-fleet-models.mjs가 gwanak-rpg 절차 모델(MIT)에서 traffic-pack.fmb로 굽는다. 외부 에셋 없음.

import { showWanted } from './wanted-hud.js';
import { getTrafficMeta } from '../props/streetlights.js';

// 차종 구성은 public/data/traffic-meta.json agentSpec: [종류, 굽힌 모델, 마감색(traffic-pack 키), 데스크톱 대수, 버스, 버스 노선 분류,
// 인스턴스 색 팔레트('body'면 carPalette, null이면 원래 색), 순항 속도 m/s]. 대수는 플레이어 주변 약 420m(버스 700m) 안에서만 유지한다.

// ---- 수배 단계 (★) ---- 문구는 traffic-meta.json toast
export const lifeText = (k, o = {}) => { const t = getTrafficMeta()?.toast?.[k]; return typeof t === 'string' ? t.replace(/\{(\w)\}/g, (_, x) => o[x] ?? '') : t || ''; };
const MAXW = 5;
let level = 0, cool = 0, heat = 0, hud = null, toastFn = null, lastReason = '';
// A reward belongs to one incident, independent of carjack UI frame timing.
let peak = 0, reward = 0, patrol = null, hold = 0, bust = 0, pinT = 0;
const stars = n => '★'.repeat(n) + '☆'.repeat(MAXW - n);
function paint() {
  if (typeof document === 'undefined' || !document.body?.appendChild) return;
  const label = hold ? 'settled' : patrol ? (heat < 1 ? 'stopOrder' : 'processing') : null;
  hud = showWanted(hud, level ? stars(level) : '', label ? lifeText(label) : '', patrol && !hold ? Math.ceil(3 - heat) : 0);
  if (level) hud.setAttribute?.('aria-label', lifeText('hud', { n: level }) + ' ' + lastReason + (label ? ' ' + lifeText(label) : ''));
  else hud.removeAttribute?.('aria-label');
}
export const wanted = {
  get level() { return level; },
  /** 마지막 수배 사유. 체포된 뒤에도 남아 권리 고지(public/traffic-ext/custody.js)가 말한다 */
  get reason() { return lastReason; },
  get patrol() { return patrol; },
  get held() { return hold > 0 || pinT > 0; },
  // 붙잡히거나 테이저에 맞아 t초 움직이지 못한다(traffic-ext/police-foot.js)
  pin(t) { pinT = Math.max(pinT, t); },
  takeEscape() { const value = reward; reward = 0; return value; },
  // 체포된 사건의 최고 ★(벌금, 견인은 public/carjack/carjack.js), 한 번만 돌려준다
  takeBust() { const value = bust; bust = 0; return value; },
  setToast(fn) { toastFn = fn; },
  add(n = 1, reason = '') {
    if (hold) return 0;
    const prev = level;
    level = Math.min(MAXW, level + n); cool = 0; peak = Math.max(peak, level);
    if (reason) lastReason = reason;
    if (level > prev) { toastFn?.(lifeText('wanted', { s: stars(level), r: reason })); dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'aggro' } })); }
    paint(); return level;
  },
  clear(msg) {
    const visible = level || hold;
    level = cool = heat = peak = hold = reward = bust = pinT = 0; patrol = null; lastReason = '';
    if (visible) { if (msg) toastFn?.(msg); paint(); }
  },
  interrupt() {
    if (patrol || hold) { patrol = null; hold = heat = 0; paint(); }
  },
  tick(dt, policeNear, stopped = null) {
    pinT = Math.max(0, pinT - dt);
    if (hold) {
      hold = Math.max(0, hold - dt);
      if (!hold) { patrol = null; paint(); }
      return;
    }
    if (!level) return;
    if (patrol !== stopped) { patrol = stopped; heat = 0; paint(); }
    if (patrol) {
      cool = 0;
      const prev = Math.floor(heat);
      heat += dt;
      if (heat >= 3 - 1e-6) {
        bust = Math.max(level, peak); level = peak = heat = 0; hold = 1.6; paint();
        return true;
      }
      if (Math.floor(heat) !== prev) paint();
      return;
    }
    if (policeNear) { cool = 0; return; }
    if ((cool += dt) > 14 + level * 6) {
      level--; cool = 0;
      if (!level) { reward = peak; peak = 0; lastReason = ''; toastFn?.(lifeText('lost')); }
      paint();
    }
  },
};

// ---- 경적 (WebAudio 합성, 파일 없음) ----
let ctx = null;
// 경적이 울린 자리와 시각(ms): 거리 시민이 그쪽으로 고개를 돌린다 (public/npc/npc.js). 소리가 꺼져 있어도 남긴다
export function honk(dist = 20, x, z, style) {
  if (Number.isFinite(x)) { globalThis.__koopHonk = { x, z, t: performance.now() }; if (globalThis.__koopHorn?.(x, z, style && { style })) return; } // 차종별 경적(public/sfx/street-reacts.js)
  const vol = 0.12 * (1 - dist / 110), AC = typeof window !== 'undefined' && window.AudioContext;
  if (vol < 0.01 || !AC) return;
  if (globalThis.__koopSfx?.cue?.('horn', vol / 0.12 * .6, undefined, undefined, { own: true })) return; // 녹음 경적(public/sfx), 없으면 아래 합성음
  try {
    const c = ctx ||= globalThis.__koopAC ||= new AC(), t = c.currentTime, g = c.createGain(), o = c.createOscillator();
    if (c.state !== 'running') return void c.resume?.();
    o.type = 'square'; o.frequency.value = 420; g.gain.value = vol; g.gain.setTargetAtTime(0, t + 0.3, 0.03);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.45);
  } catch { /* 오디오 불가 */ }
}
// 사이렌 소리는 public/sfx 가 출동 중인 차(sr)와 쫓는 순찰차(pursuit) 가운데 가장 가까운 것으로 낸다(sfx.js 의 sirenOf). 이 호출은 아무것도 하지 않는다.
export function siren() {}

// 길거리 교통 생활 (2026-12-10): 수배 단계(★), 경적 소리.
// 차량 형상은 scripts/bake-fleet-models.mjs가 gwanak-rpg 절차 모델(MIT)에서 traffic-pack.fmb로 굽는다. 외부 에셋 없음.

import { getTrafficMeta } from '../props/streetlights.js';

// 차종 구성은 public/data/traffic-meta.json agentSpec: [종류, 굽힌 모델, 마감색(traffic-pack 키), 데스크톱 대수, 버스, 버스 노선 분류,
// 인스턴스 색 팔레트('body'면 carPalette, null이면 원래 색), 순항 속도 m/s]. 대수는 플레이어 주변 약 420m(버스 700m) 안에서만 유지한다.

// ---- 수배 단계 (GTA식 ★) ---- 문구는 traffic-meta.json toast
export const lifeText = (k, o = {}) => { const t = getTrafficMeta()?.toast?.[k]; return typeof t === 'string' ? t.replace(/\{(\w)\}/g, (_, x) => o[x] ?? '') : t || ''; };
const MAXW = 5;
let level = 0, cool = 0, heat = 0, hud = null, toastFn = null, lastReason = '';
const stars = n => '★'.repeat(n) + '☆'.repeat(MAXW - n);
function paint() {
  if (typeof document === 'undefined' || !document.body?.appendChild) return;
  if (!hud) {
    hud = document.createElement('div');
    if (!hud?.style) { hud = null; return; }
    hud.style.cssText = 'position:fixed;top:12px;right:14px;z-index:40;pointer-events:none;font:700 22px/1.1 system-ui,sans-serif;color:#ffd23f;text-shadow:0 0 6px #000;text-align:right';
    document.body.appendChild(hud);
  }
  hud.innerHTML = level ? `${stars(level)}<div style="font-size:12px;color:#fff">${lifeText('hud', { n: level })} ${lastReason}</div>` : '';
}
export const wanted = {
  get level() { return level; },
  setToast(fn) { toastFn = fn; },
  add(n = 1, reason = '') {
    const prev = level;
    level = Math.min(MAXW, level + n); cool = 0; heat = 0; if (reason) lastReason = reason;
    if (level > prev) toastFn?.(lifeText('wanted', { s: stars(level), r: reason }));
    paint(); return level;
  },
  clear(msg) { if (!level) return; level = 0; cool = heat = 0; lastReason = ''; if (msg) toastFn?.(msg); paint(); },
  // policeNear: 추격 중인 순찰차가 플레이어 120m 안에 있으면 냉각 시간이 멈춘다.
  tick(dt, policeNear) {
    if (!level) return;
    if (policeNear) { cool = 0; return; }
    if ((cool += dt) > 14 + level * 6) { level--; cool = 0; if (!level) { lastReason = ''; toastFn?.(lifeText('lost')); } paint(); }
  },
  // 체포 판정용 누적 시간
  busting(dt, near) { heat = near ? heat + dt : Math.max(0, heat - dt * 2); return heat; },
};

// ---- 경적 (WebAudio 합성, 파일 없음) ----
let ctx = null;
export function honk(dist = 20) {
  const vol = 0.12 * (1 - dist / 110), AC = typeof window !== 'undefined' && window.AudioContext;
  if (vol < 0.01 || !AC) return;
  try {
    const c = ctx ||= new AC(), t = c.currentTime, g = c.createGain(), o = c.createOscillator();
    if (c.state !== 'running') return void c.resume?.();
    o.type = 'square'; o.frequency.value = 420; g.gain.value = vol; g.gain.setTargetAtTime(0, t + 0.3, 0.03);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.45);
  } catch { /* 오디오 불가 */ }
}
// 사이렌: 추격 순찰차 중 가장 가까운 거리로 음량을 정하고, 220m 밖이거나 d가 없으면 끈다.
let sir = null;
export function siren(d) {
  const vol = d == null ? 0 : 0.06 * (1 - d / 220);
  if (!sir && vol < 0.005) return;
  try {
    const c = ctx ||= new window.AudioContext();
    if (c.state !== 'running') return void c.resume?.();
    if (!sir) {
      const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = 900; l.frequency.value = 0.55; lg.gain.value = 320; g.gain.value = 0;
      l.connect(lg).connect(o.frequency); o.connect(g).connect(c.destination); o.start(); l.start(); sir = { o, l, g };
    }
    sir.g.gain.setTargetAtTime(Math.max(0, vol), c.currentTime, 0.25);
    if (vol <= 0) { sir.o.stop(c.currentTime + 1); sir.l.stop(c.currentTime + 1); sir = null; }
  } catch { /* 오디오 불가 */ }
}

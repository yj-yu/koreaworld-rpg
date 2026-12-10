// 길거리 교통 생활 (2026-12-10): AI 차종 구성, 수배 단계(★), 경적,사이렌 소리.
// 차량 형상은 scripts/bake-fleet-models.mjs가 gwanak-rpg 절차 모델(MIT)에서 traffic-pack.fmb로 굽는다. 외부 에셋 없음.

// [종류, 굽힌 모델, 마감색(traffic-pack 키), 데스크톱 대수, 버스, 버스 노선 분류, 인스턴스 색 팔레트 (null이면 원래 색)]
// 대수는 플레이어 주변 반경 약 420m 안에만 유지되므로(버스는 700m), 예전 1km 반경 20대보다 체감 밀도가 훨씬 높다.
const BODY = 'body', WORK = [0xf4f6f8, 0xe9edf1, 0x2c5ea8, 0x9aa3ad], RIDER = [0xd92b2b, 0x1e242c, 0xf4f6f8, 0x2c7be5, 0xf0b200];
export const TRAFFIC_MIX = [
  ['blueBus', 'shuttle', null, 6, true, 'blue'],
  ['greenBus', 'shuttle', null, 6, true, 'green'],
  ['taxi', 'sonata', 0xf97316, 12, false, null, null],
  ['sedan', 'avante', 0xf2f4f7, 12, false, null, BODY],
  ['grandeur', 'grandeur', 0xf2f4f7, 8, false, null, BODY],
  ['suv', 'tucson', 0xf2f4f7, 8, false, null, BODY],
  ['sorento', 'sorento', 0xf2f4f7, 6, false, null, BODY],
  ['ray', 'ray', 0xf2f4f7, 6, false, null, BODY],
  ['ev', 'modely', 0xf2f4f7, 4, false, null, BODY],
  ['truck', 'bongo', 0xf2f4f7, 6, false, null, WORK],
  ['police', 'ioniq5police', null, 4, false, null, null],
  ['delivery', 'pcx', 0xf2f4f7, 6, false, null, RIDER],
];
export const BODY_PALETTE = BODY;

// 종류별 순항 속도(m/s)와 차체 길이,폭(m). 길이,폭은 fleet 제원과 같다.
export const KIND_DRIVE = {
  blueBus: [11.5, 10, 2.5], greenBus: [11.5, 10, 2.5], taxi: [14.5, 4.9, 1.86], sedan: [13.5, 4.71, 1.83], grandeur: [13.5, 5.04, 1.88],
  suv: [13.5, 4.64, 1.87], sorento: [13.5, 4.82, 1.9], ray: [12, 3.6, 1.6], ev: [14.5, 4.79, 1.92], truck: [12, 5.13, 1.75],
  police: [14, 4.64, 1.89], delivery: [13, 1.94, 0.74],
};

// ---- 수배 단계 (GTA식 ★) ----
const MAXW = 5;
let level = 0, cool = 0, heat = 0, hud = null, toastFn = null, lastReason = '';
const stars = n => '★'.repeat(n) + '☆'.repeat(MAXW - n);
function paint() {
  if (typeof document === 'undefined' || !document.body?.appendChild) return;
  if (!hud && document.createElement) {
    hud = document.createElement('div');
    if (!hud?.style) { hud = null; return; }
    hud.id = 'wanted-hud';
    Object.assign(hud.style, {
      position: 'fixed', top: '12px', right: '14px', zIndex: 40, pointerEvents: 'none', font: '700 22px/1.1 system-ui,sans-serif',
      color: '#ffd23f', textShadow: '0 0 4px #000,0 0 8px #000', letterSpacing: '2px', textAlign: 'right', display: 'none',
    });
    document.body.appendChild(hud);
  }
  if (!hud) return;
  hud.style.display = level ? 'block' : 'none';
  hud.innerHTML = level ? `${stars(level)}<div style="font:600 12px system-ui,sans-serif;letter-spacing:0;color:#fff">수배 ${level}단계${lastReason ? ', ' + lastReason : ''}</div>` : '';
}
export const wanted = {
  get level() { return level; },
  setToast(fn) { toastFn = fn; },
  add(n = 1, reason = '') {
    const prev = level;
    level = Math.min(MAXW, level + n); cool = 0; heat = 0; if (reason) lastReason = reason;
    if (level > prev) toastFn?.(`🚨 수배 ${stars(level)} ${reason}`.trim());
    paint(); return level;
  },
  clear(msg) { if (!level) return; level = 0; cool = heat = 0; lastReason = ''; if (msg) toastFn?.(msg); paint(); },
  // policeNear: 추격 중인 순찰차가 플레이어 120m 안에 있으면 냉각 시간이 멈춘다.
  tick(dt, policeNear) {
    if (!level) return;
    if (policeNear) { cool = 0; return; }
    if ((cool += dt) > 14 + level * 6) { level--; cool = 0; if (!level) { lastReason = ''; toastFn?.('😮‍💨 경찰을 따돌렸습니다'); } paint(); }
  },
  // 체포 판정용 누적 시간
  busting(dt, near) { heat = near ? heat + dt : Math.max(0, heat - dt * 2); return heat; },
};

// ---- 폭발 (차량 폭발 지점을 교통,보행자가 읽는다) ----
export const lastBlast = { id: 0, x: 0, z: 0 };
export function blast(x, z) { lastBlast.id++; lastBlast.x = x; lastBlast.z = z; }

// ---- 경적, 사이렌 (WebAudio 합성, 파일 없음) ----
let ctx = null, sirenNode = null;
const audio = () => {
  if (ctx) return ctx.state === 'suspended' ? (ctx.resume?.().catch(() => {}), ctx) : ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try { ctx = new AC(); } catch { ctx = null; }
  return ctx;
};
export function honk(dist = 20, long = false) {
  const vol = 0.16 * Math.max(0, 1 - dist / 110);
  if (vol < 0.01) return;
  const c = audio(); if (!c || c.state !== 'running') return;
  const t = c.currentTime, len = long ? 0.75 : 0.32, g = c.createGain(), f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1500;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + len - 0.05); g.gain.linearRampToValueAtTime(0, t + len);
  for (const hz of [392, 494]) { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + len + 0.02); }
  f.connect(g); g.connect(c.destination);
}
// vol 0이면 사이렌을 끈다. 추격 순찰차 중 가장 가까운 거리로 음량을 정한다.
export function siren(dist) {
  const vol = dist == null ? 0 : 0.07 * Math.max(0, 1 - dist / 220);
  if (!sirenNode && vol < 0.005) return;
  const c = audio(); if (!c || c.state !== 'running') return;
  if (!sirenNode) {
    const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 900; lfo.frequency.value = 0.55; lg.gain.value = 320;
    lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(c.destination); g.gain.value = 0;
    o.start(); lfo.start(); sirenNode = { o, lfo, g };
  }
  sirenNode.g.gain.setTargetAtTime(vol, c.currentTime, 0.25);
}
export function stopSiren() { if (!sirenNode) return; try { sirenNode.o.stop(); sirenNode.lfo.stop(); } catch { /* 이미 멈춤 */ } sirenNode = null; }

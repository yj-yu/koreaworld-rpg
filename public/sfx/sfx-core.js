// 효과음 계산(소리 없이 숫자만): 발걸음 박자, 차 기어와 엔진 회전, 빗소리 세기, 충돌 세기. 재생은 sfx.js
// node 시험(tests/sfx.mjs)이 그대로 불러 확인한다.

import { electric } from '../traffic-ext/exhaust.js';

// 걸음: walking.js 가 walkPhase 를 dt * 속도 * 1.7 씩 올리고 다리를 sin(walkPhase) 로 흔든다.
// sin 이 0 을 지날 때(반 바퀴, π)마다 한 발이 땅에 닿는다. 걷기 1.4 m/s 면 1.4 * 1.7 / π = 0.76 걸음/초로
// 실제 성인(약 1.8 걸음/초)보다 느린데, 소리는 다리 그림에 맞춘다(그림과 소리가 어긋나면 더 이상하다). 걸음 박자 자체는 따로 고칠 차이.
export const stepCount = phase => Math.floor((Number(phase) || 0) / Math.PI);
export function stepsBetween(prev, next) {
  const a = stepCount(prev), b = stepCount(next);
  return b > a ? Math.min(2, b - a) : 0; // 프레임이 길어도 한 번에 두 발까지만
}

// 차: 속도(m/s)로 기어를 고르고 그 기어 안에서 회전수(0..1)를 낸다. 5단 자동변속을 어림(추정, 차종별 기어비 없음)
// 변속점은 최고 속도의 비율. 1단 0~18%, 2단 ~36%, 3단 ~56%, 4단 ~76%, 5단 이후
export const GEAR_UP = [0.18, 0.36, 0.56, 0.76];
export function gearRpm(speed, maxSpeed = 36) {
  const v = Math.abs(Number(speed) || 0), top = Math.max(5, Number(maxSpeed) || 36), f = Math.min(1.15, v / top);
  let lo = 0, gear = 1;
  for (const up of GEAR_UP) { if (f < up) break; lo = up; gear++; }
  const hi = GEAR_UP[gear - 1] ?? 1.15, span = Math.max(.05, hi - lo);
  // 기어 안에서 공회전 위(0.25)부터 변속 직전(0.95)까지 올라간다. 1단 출발은 공회전(0.12)부터
  const inGear = (f - lo) / span, rpm = gear === 1 ? .12 + inGear * .83 : .25 + inGear * .7;
  return { gear, rpm: Math.max(.12, Math.min(1, rpm)) };
}

// 차종 소리. 전기차(제원 이름의 '전기'는 화면 문구가 아니어서 정규식으로 찾음)는 엔진 소리가 없고, 저속에서 보행자 경고음을 낸다
// (저소음자동차 경고음발생장치, 자동차규칙 제53조의3 별표 6의33. 시속 20 km 기준은 UN R138 과 같다고 본 추정).
// 그 위로는 타이어와 바람 소리만 남는다. 오토바이는 작은 단기통, 버스,소방차는 큰 디젤
export function engineKind(spec) {
  if (!spec) return 'car';
  const k = spec.kind, id = String(spec.id || ''), name = String(spec.name || '');
  if (k === 'plane' || k === 'heli' || k === 'boat') return 'air'; // 배의 엔진과 물소리는 world-sounds.js
  if (/_ev\b|_ev$/.test(id) || /\uc804\uae30/.test(name) || id === 'cab_2s') return 'ev';
  if (k === 'moto') return 'moto';
  if (k === 'bus' || id.startsWith('truck')) return 'diesel';
  return 'car';
}
export const AVAS_MS = 20 / 3.6;

// 엔진 소리 재생 속도(표본 원래 높이 = 1)와 크기. throttle 0..1
// eng: 손으로 모는 차의 실제 회전수 0..1(app-ext/fleet-drive.js). 없으면 속도로 어림한다
export function engineMix(kind, speed, maxSpeed, throttle = 0, eng) {
  const v = Math.abs(Number(speed) || 0), t = Math.max(0, Math.min(1, throttle));
  if (kind === 'air') return { rate: 1, gain: 0, avas: 0, road: 0 };
  const road = Math.min(1, v / 30) ** 1.4 * .5; // 타이어, 바람
  if (kind === 'ev') {
    const avas = v > .3 && v < AVAS_MS ? 1 - v / AVAS_MS * .5 : 0;
    return { rate: .9 + Math.min(1, v / AVAS_MS) * .35, gain: 0, avas, road };
  }
  const rpm = eng ?? gearRpm(v, maxSpeed).rpm, base = kind === 'diesel' ? .62 : kind === 'moto' ? .9 : .75, span = kind === 'diesel' ? .7 : kind === 'moto' ? 1.4 : 1.1;
  return { rate: base + rpm * span, gain: .35 + .4 * t + .25 * rpm, avas: 0, road, rpm, throttle: t };
}

// 비: 날씨 모드와 강수량(mm/h)으로 세기 0..1. weather.js 의 rainK 와 같은 곡선. 강수량을 모르면 보통 비(0.6)
export function rainLevel(mode, precipMm) {
  if (mode !== 'rain') return 0;
  const mm = Number(precipMm);
  return Number.isFinite(mm) && mm >= 0 ? Math.min(1, .3 + .7 * Math.log1p(mm) / Math.log(16)) : .6;
}

// 지붕 아래 감쇠율 .45는 효과음 혼합을 위한 추정값이다. 실내와 차량은 별도 차폐 수준을 쓴다.
export function rainShelter({ indoor = false, roofed = false, driving = false, flying = false } = {}) {
  if (indoor) return .25;
  if (driving) return .7;
  if (flying) return .4;
  return roofed ? .45 : 1;
}

// 충돌: fleet-damage 의 세기(m/s)를 소리 크기 0..1 로. 1.5 m/s 아래는 소리 없음(살짝 스침). 7 m/s 이상은 큰 충돌 표본
export const CRASH_MIN = 1.5, CRASH_BIG = 7;
export function crashLevel(imp) {
  const v = Number(imp) || 0;
  if (v < CRASH_MIN) return null;
  return { big: v >= CRASH_BIG, gain: Math.min(1, .25 + (v - CRASH_MIN) / 14) };
}

// 발밑: 실내(가게 안, 우리 집) > 눈 덮임 > 젖은 길 > 흙,풀(지표 피복) > 콘크리트(''). 피복 번호는 chunk-format COVER_COL.
// 숲, 공원,잔디, 캠퍼스 잔디, 습지, 농경지, 나무 밑 잔디는 풀, 운동장 마사토, 모래, 갯벌, 맨땅도 무른 땅이라 같은 소리로 둔다(단순화).
// 지붕, 다리, 데크 위(ground 가 아님)는 피복과 상관없이 단단한 바닥
export const SOFT_COVER = new Set([1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 15, 34]);
export function groundSurface({ indoor = false, cover = 0, ground = true, snow = 0, wet = 0 } = {}) {
  if (indoor) return 'indoor';
  if (snow > .35) return 'snow';
  if (ground && SOFT_COVER.has(cover)) return 'grass';
  if (wet > .35) return 'wet';
  return '';
}

// 바람: 10 m 풍속(m/s). 초속 4 m 아래(나뭇잎이 흔들리는 정도)는 들리지 않고 14 m 에서 가장 크게. 날씨가 바람이면 적어도 중간
export function windLevel(ms, mode) {
  const w = Math.max(0, Math.min(1, ((Number(ms) || 0) - 4) / 10));
  return mode === 'wind' ? Math.max(.5, w) : w;
}

// 슈트 비행: 귀를 스치는 바람, 등 뒤 분사, 물 스침의 크기와 빠르기. 바람은 속도의 제곱에 가깝게 커지고, 옆 건물이 가까우면 되울려 더 커진다(크기는 추정)
export function suitMix({ speed = 0, thrust = 0, near = 0, skim = 0 } = {}) {
  const c = v => (v > 0 ? Math.min(1, v) : 0), k = c(speed / 230);
  return { air: c(.62 * k ** 1.4 * (1 + .7 * c(near)) + .02), airRate: .75 + .75 * k + .12 * c(near), jet: .05 + .3 * c(thrust) * (1 - .35 * k), jetRate: .85 + .5 * c(thrust), skim: c(skim) * c(speed / 60) * .5 };
}

// 천둥: 번개가 친 뒤 소리가 오는 시간(초). 소리는 초속 343 m, 번개는 0.7 ~ 4 km 밖이라고 어림(추정). 멀수록 작게
export function thunderAt(r = Math.random()) {
  const km = .7 + r * 3.3;
  return { delay: km * 1000 / 343, gain: Math.min(1, 1.4 / km) * .9, far: km > 2 };
}

// 거리 감쇠: ref m 안은 그대로, 그 밖은 거리에 반비례, max m 밖은 0
export function distGain(d, ref = 8, max = 160) {
  const v = Number(d) || 0;
  return v >= max ? 0 : v <= ref ? 1 : ref / v * (1 - v / max);
}

// 부딪힌 것에 따라 다른 소리. speed 는 닿는 순간 서로 다가가던 속도(m/s). breaks: 가로등, 신호등 기둥, 나무, 소화전이 넘어감.
// 사람, 자전거, 화분, 입간판은 차보다 훨씬 가벼워 차의 속도 변화가 작다. 그래서 차 쪽 충격(crashLevel)이 아니라 닿는 속도로 크기를 정한다
export function impactSound(kind, speed, breaks = false) {
  const v = Math.max(0, Number(speed) || 0);
  if (v < 1) return null;
  const gain = Math.min(1, .25 + v / 14);
  switch (kind) {
    case 'person': return { name: 'hit_person', gain: gain * .8 };
    case 'bike': return { name: 'hit_bike', gain };
    case 'prop': return { name: 'hit_prop', gain };
    case 'tree': return { name: breaks ? 'tree_fall' : 'hit_tree', gain };
    case 'lamp': case 'signal': return { name: breaks ? 'pole_fall' : 'hit_pole', gain };
    case 'hydrant': return breaks ? { name: 'hydrant', gain, jet: 6 } : { name: 'hit_pole', gain: gain * .7 };
    default: { const c = crashLevel(v); return c && { name: c.big ? 'crash_big' : 'crash_small', gain: c.gain }; }
  }
}


// 지나가는 차의 엔진 종류(재생은 street.js). 차종은 traffic-meta agentSpec 의 kind. 전기차는 바퀴 소리만(시내버스의 전기 비중은 배기 김과 같은 값). air: 공기 브레이크를 쓰는 큰 차
const MOTO = new Set(['delivery', 'moto', 'meal', 'post']), HEAVY = new Set(['coach', 'policecoach', 'dump', 'container', 'mixer', 'garbage', 'firetruck', 'swat', 'sweeper', 'crane', 'excav']), LIGHT_DIESEL = new Set(['truck', 'tow', 'ambulance', 'schoolvan']);
export function passBy(a) {
  const big = !!a.isBus || HEAVY.has(a.kind);
  if (electric(a)) return { kind: 'ev', air: big };
  if (MOTO.has(a.kind)) return { kind: 'moto', air: false };
  if (big || LIGHT_DIESEL.has(a.kind)) return { kind: 'diesel', air: big };
  return { kind: 'car', air: false };
}

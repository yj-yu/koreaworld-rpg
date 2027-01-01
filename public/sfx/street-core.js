// 거리 소리 계산(소리 없이 숫자만): 지나가는 차의 세기와 도플러, 바탕 소리의 크기, 음향신호기 박자와 음, 새와 곤충의 철. 재생은 street.js
// node 시험(tests/street-sound.mjs)이 그대로 불러 확인한다. 실제 소리 크기 차이는 사람 귀에 맞게 좁혔다(추정).
import { engineMix, distGain } from './sfx-core.js';

const { min, max, abs, floor, hypot, sin, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const SOUND_MS = 343;

// ---- 차 ----
// 타이어 소리: 속도의 1.5 제곱쯤으로 커진다(시속 50 km = 1). 젖은 길은 더 크다. 큰 차는 바퀴가 많고 넓다
export const tyreLevel = (v, { wet = 0, big = false } = {}) => clamp((abs(v) / 13.9) ** 1.5 * (1 + .5 * clamp(wet)) * (big ? 1.35 : 1), 0, 2.4);
const ENGINE = { car: .2, diesel: .5, moto: .45, ev: 0 };
// 차 하나의 소리: 타이어, 엔진(전기차는 시속 20 km 아래 경고음), 재생 속도. throttle 0..1
export function vehicleMix(kind, v, throttle = 0, wet = 0, big = kind === 'diesel', rpm) {
  const s = abs(v), m = engineMix(kind, s, kind === 'diesel' ? 25 : kind === 'moto' ? 28 : 36, throttle, rpm);
  return { tyre: tyreLevel(s, { wet, big }), tyreRate: .78 + .3 * clamp(s / 20), engine: m.gain * (ENGINE[kind] ?? .2), avas: m.avas * .18, rate: m.rate };
}
// 거리의 차가 도는 회전수. 급하게 몰지 않는 자동변속은 일찍 올려 시속 50 km 에서 1500 rpm 안팎이다. 직접 모는 차의 기어(engineMix)를 그대로 쓰면 경주차처럼 들린다.
// PER: 기어마다 1000 rpm 에서의 시속(km), 4기통 1분 30, 6기통 버스 1분 20 이 점화음. 스쿠터는 무단변속이라 밟으면 회전수가 먼저 오른다. 모두 추정
const PER = { car: [8, 14, 21, 30, 39, 49], light: [7, 13, 20, 30, 40, 50], bus: [6, 10, 16, 24, 35, 52] };
/** G: 차마다 지니는 { gear }. 점화음 높이 hz 와 회전수 0..1 */
export function streetRev(kind, v, thr = 0, big = false, G = {}) {
  const k = abs(v) * 3.6;
  if (kind === 'moto') { const r = k < 1 ? 1600 + 1500 * thr : min(8000, 3000 + k * 52 + 2000 * thr); return { hz: r / 120, rpm: clamp(.12 + (r - 1600) / 7000 * .88) }; }
  const per = PER[kind === 'car' ? 'car' : big ? 'bus' : 'light'], idle = kind === 'car' ? 750 : big ? 600 : 800, low = kind === 'car' ? 1250 + 750 * thr : 950 + 350 * thr;
  let i = min(G.gear || 0, per.length - 1);
  while (i < per.length - 1 && k / per[i + 1] * 1000 >= low) i++;
  while (i > 0 && k / per[i] * 1000 < low * .78) i--;
  G.gear = i;
  const r = max(idle + (k > .5 || thr > .1 ? 450 * thr : 0), k / per[i] * 1000), top = kind === 'car' ? 6200 : 3000;
  return { hz: r / (big && kind === 'diesel' ? 20 : 30), rpm: clamp(.12 + (r - idle) / (top - idle) * .88) };
}
// 도플러: 듣는 쪽으로 다가오는 속도(m/s, 멀어지면 음수)
export const doppler = closing => clamp(SOUND_MS / (SOUND_MS - clamp(closing, -80, 80)), .8, 1.3);
// 공기와 건물이 높은 소리부터 깎는다: 거리(m) → 낮은 통과 주파수(Hz)
export const airCut = d => clamp(16000 / (1 + (max(0, d) / 28) ** 1.3), 500, 16000);
// 화면 기준 좌우. right = 카메라 오른쪽(x, z). 가까운 소리는 가운데로 모은다
export function panOf(dx, dz, rx, rz) { const d = hypot(dx, dz), r = hypot(rx, rz) || 1; return d < .01 ? 0 : clamp((dx * rx + dz * rz) / (d * r) * d / (d + 2.5) * .85, -1, 1); }

// 들을 차 고르기: 큰 소리 순서로 n 대. 이미 울리는 차는 1.35 배 쳐서 자리가 자꾸 바뀌지 않게 한다
export function pickVehicles(agents, L, n, { playing = null, skip = null, reach = 90 } = {}) {
  const out = [];
  for (const a of agents || []) {
    const m = a?.motion; if (!m || !a.active || a === skip) continue;
    const dx = m[4] - L.x, dz = m[6] - L.z, dy = (m[5] || 0) - (L.y || 0), d = hypot(dx, dy, dz); if (!(d < reach)) continue;
    const s = abs(m[1]), k = distGain(d, 5, reach) * (.12 + tyreLevel(s)) * (a.isBus ? 1.4 : 1) * (playing?.has(a) ? 1.35 : 1);
    out.push([k, a, d]);
  }
  out.sort((p, q) => q[0] - p[0]);
  return out.length > n ? out.slice(0, n) : out;
}

// ---- 바탕 소리 ----
// 시각별 도로 소음 크기 0..1: 새벽 3~4시가 가장 조용하고 낮은 고르다(서울 도로 소음 낮밤 차이를 본 추정)
export function roarHour(h) { const x = ((Number(h) || 0) % 24 + 24) % 24; return x < 4 ? 1 - .55 * x / 4 : x < 7 ? .45 + .55 * (x - 4) / 3 : 1; }
// cars: 불러온 움직이는 차 수, near: 60 m 안 움직이는 차 수, people: 거리로 줄인 사람 수(가까운 한 사람 = 1)
export function beds({ cars = 0, near = 0, people = 0, hour = 12, height = 0 } = {}) {
  const up = clamp(1 - max(0, height - 250) / 900);
  return { roar: Math.sqrt(clamp(cars / 90)) * roarHour(hour) * up, avenue: clamp((near - 2) / 14) * clamp(1 - height / 90), crowd: Math.sqrt(clamp((people - 2) / 26)) * clamp(1 - height / 40) };
}

// ---- 음향신호기 ----
// 시각장애인용 음향신호기: 바탕음 800~900 Hz 의 귀뚜라미 같은 소리, 1초 울리고 0.5초 쉼, 녹색과 녹색 점멸 동안. 시작음은 딩동댕.
// (한국산학기술학회, 국내 음향신호기 표준음 연구 JAKO201121641925129). 떨림 빠르기와 음색은 추정. 음성 안내는 넣지 않았다
export const SIGNAL = { hz: 850, on: 1, off: .5, trill: 22, chime: 1.05 };
// 한 주기(1.5초) 파형
export function signalWave(rate) {
  const n = Math.round((SIGNAL.on + SIGNAL.off) * rate), d = new Float32Array(n), on = SIGNAL.on * rate;
  for (let i = 0; i < on; i++) {
    const t = i / rate, a = .5 - .5 * Math.cos(2 * PI * SIGNAL.trill * t), edge = min(1, i / (.01 * rate), (on - i) / (.02 * rate));
    d[i] = (sin(2 * PI * SIGNAL.hz * t) + .28 * sin(4 * PI * SIGNAL.hz * t) + .12 * sin(6 * PI * SIGNAL.hz * t)) * (.12 + .88 * a) * edge * .6;
  }
  return d;
}
// 시작음 딩동댕: 미, 도, 솔 세 번(음 높이는 추정)
export function chimeWave(rate) {
  const d = new Float32Array(Math.round(SIGNAL.chime * rate)), notes = [[0, 1318.5], [.28, 1046.5], [.56, 1568]];
  for (const [at, hz] of notes) for (let i = Math.round(at * rate); i < d.length; i++) {
    const t = i / rate - at, e = min(1, t / .004) * Math.exp(-t * 6);
    d[i] += (sin(2 * PI * hz * t) + .3 * sin(4 * PI * hz * t)) * e * .4;
  }
  return d;
}
// 서울 신호기는 모두 버튼식이라 누른 사람이 있을 때만 울린다. 누르는 비율은 자료가 없어 낮 35 %, 아침저녁 끝 15 %, 22시~7시 0 으로 둔 추정
export const pressShare = h => (h >= 9 && h < 19 ? .35 : h >= 7 && h < 22 ? .15 : 0);
// signals.bin 읽기: 가까운(r m 안) 신호기 자리 [x, z] 목록
export function parseSignals(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf);
  if (buf.byteLength < 6 || v.getUint32(0, true) !== 0x31474953) return null; // 'SIG1'
  const n = v.getUint16(4, true), cells = new Map(); let o = 6 + n * 4;
  for (let i = 0; i < n; i++) { const p = 6 + i * 4, k = v.getUint16(p + 2, true); cells.set(v.getInt8(p) * 1000 + v.getInt8(p + 1), [o, k]); o += k * 2; }
  return {
    count: (buf.byteLength - 6 - n * 4) / 2,
    near(x, z, r) {
      const out = [];
      for (let cx = floor((x - r) / 1024); cx <= floor((x + r) / 1024); cx++) for (let cz = floor((z - r) / 1024); cz <= floor((z + r) / 1024); cz++) {
        const c = cells.get(cx * 1000 + cz); if (!c) continue;
        for (let i = 0, p = c[0]; i < c[1]; i++, p += 2) { const px = cx * 1024 + u[p] * 4 + 2, pz = cz * 1024 + u[p + 1] * 4 + 2; if (hypot(px - x, pz - z) < r) out.push([px, pz]); }
      }
      return out;
    },
  };
}

// ---- 새와 곤충 ----
// 서울(북위 37.5도) 해 뜨고 지는 시각을 어림한 낮 정도 0..1. doy: 1월 1일 = 0
export function daylight(hour, doy = 172) {
  const half = 6.05 + 1.35 * Math.cos(2 * PI * (doy - 172) / 365), off = abs((Number(hour) || 0) - 12.6);
  return clamp((half - off) / .7 + .5);
}
// 철: 매미는 7월 초 ~ 8월 말 낮, 귀뚜라미는 8월 중순 ~ 10월 하순 밤, 지저귐은 3월 ~ 7월에 많다(날짜는 추정). green: 둘레의 풀과 나무 비율 0..1
const season = (doy, a, b, edge = 8) => clamp((doy - a) / edge) * clamp((b - doy) / edge);
export function wildlife({ hour = 12, doy = 0, green = 0, rain = 0, tempC = null } = {}) {
  const day = daylight(hour, doy), dry = 1 - clamp(rain * 1.4), warm = t => (Number.isFinite(tempC) ? clamp((tempC - t) / 4) : 1);
  return {
    sparrow: day * dry * (.12 + .88 * clamp(green * 1.6)),
    song: day * dry * clamp(green * 1.8) * season(doy, 60, 215, 15),
    magpie: day * dry * (.3 + .7 * green),
    cicada: day * dry * (.25 + .75 * clamp(green * 1.8)) * season(doy, 184, 246) * warm(21),
    cricket: (1 - day) * dry * (.15 + .85 * clamp(green * 1.8)) * season(doy, 225, 300) * warm(9),
  };
}
export const GREEN = new Set([1, 2, 5, 7, 15, 32]); // 숲, 공원과 잔디, 캠퍼스 잔디, 습지, 나무 밑 잔디 (chunk-format COVER_COL)

// 물: 가장 가까운 물가의 거리와 방향, 개울인지 넓은 물인지. at(x, z) = 물이면 참. 좁고 긴 물만 개울로 본다(양쪽 마주 보는 두 방향으로 이어짐)
export function findWater(at, x, z) {
  let best = null;
  for (const r of [0, 6, 14, 26, 42, 62]) {
    for (let i = 0; i < (r ? 16 : 1); i++) { const a = i / 16 * 2 * PI, wx = x + r * Math.cos(a), wz = z + r * sin(a); if (at(wx, wz)) { best = { x: wx, z: wz, d: r }; break; } }
    if (best) break;
  }
  if (!best) return null;
  let wet = 0; const hit = [];
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, h = at(best.x + 32 * Math.cos(a), best.z + 32 * sin(a)); hit.push(h); if (h) wet++; }
  best.wide = wet > 9;
  best.stream = !best.wide && hit.some((h, i) => h && (hit[(i + 11) % 24] || hit[(i + 12) % 24] || hit[(i + 13) % 24] || hit[(i + 10) % 24] || hit[(i + 14) % 24]));
  return best;
}

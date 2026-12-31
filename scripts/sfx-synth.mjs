// 자체 합성 효과음: 비행기 바퀴와 착륙 장치, 기적, 건널목, 트랙터, 공기 브레이크, 구급과 경찰과 견인 장비, 역과 버스의 단말기와 문. 녹음이나 외부 표본 없이 수식으로만 만든다.
// 새 소리는 실제 녹음을 먼저 찾는다(scripts/sfx/build_recorded_sounds.py). 여기 남은 것은 쓸 만한 공개 녹음을 찾지 못한 소리다.
// Own sound effects computed from formulas only (no recordings, no outside samples). Output: public/sfx/own/*.mp3, CC-BY-SA-4.0.
//   node scripts/sfx-synth.mjs [이름 ...]   (ffmpeg 필요. 이름을 주면 그것만)
// 고리는 N 표본을 한 주기로 만든다: 소음은 주파수 칸에서 만들어 역변환하고, 음은 고리 안에서 정수 번 떨린다. 그래서 이음매가 없다.
// 회전수, 날개 수, 음높이는 같은 급 기계의 공개된 일반값에서 어림한 추정이고 특정 기종의 녹음을 흉내 낸 것이 아니다.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SR = 44100, N = 1 << 18, T = N / SR; // 고리 5.94초
const { sin, cos, PI, exp, abs, min, max, sqrt, tanh, round, log2 } = Math, TAU = 2 * PI;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 2 ** 32; };
}
// 제자리 FFT (radix 2)
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let L = 2; L <= n; L <<= 1) {
    const h = L >> 1, c = new Float64Array(h), s = new Float64Array(h);
    for (let k = 0; k < h; k++) { c[k] = cos(TAU * k / L); s[k] = sin(TAU * k / L); }
    for (let i = 0; i < n; i += L) for (let k = 0; k < h; k++) {
      const a = i + k, b = a + h, x = re[b] * c[k] - im[b] * s[k], y = re[b] * s[k] + im[b] * c[k];
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
}
const rms = a => sqrt(a.reduce((t, v) => t + v * v, 0) / a.length);
const scale = (a, k) => { for (let i = 0; i < a.length; i++) a[i] *= k; return a; };
// 주기 소음: 주파수 f의 크기 g(f), 실효값 1
function noise(seed, g, n = N) {
  const r = rng(seed), re = new Float64Array(n), im = new Float64Array(n);
  for (let k = 1; k < n / 2; k++) { const a = g(k * SR / n); if (a > 0) { const p = r() * TAU, m = a * sqrt(-Math.log(1 - r() * .9999)); re[k] = m * cos(p); im[k] = m * sin(p); } }
  fft(re, im); return scale(re, 1 / rms(re));
}
const bump = (f, c, w) => exp(-((log2(f / c) / w) ** 2) / 2); // 옥타브 폭 w인 언덕
const mix = (n, ...p) => { const o = new Float64Array(n); for (const [a, g] of p) for (let i = 0; i < n; i++) o[i] += a[i] * (typeof g === 'function' ? g(i / SR) : g); return o; };
// 폭발 행정: 초당 hz번, 한 번 한 번 세기가 조금씩 다른 짧은 울림(실린더와 배기관)
function firing(seed, hz, cyl, ring, decay, uneven = .25) {
  const r = rng(seed), o = new Float64Array(N), n = round(hz * T), each = Array.from({ length: cyl }, () => 1 - uneven + 2 * uneven * r());
  for (let j = 0; j < n; j++) {
    const at = j / n * N + (r() - .5) * SR / hz * .03, g = each[j % cyl] * (.92 + .16 * r()), len = min(N, decay * 7 * SR | 0), i0 = Math.ceil(at);
    for (let i = 0; i < len; i++) { const t = (i0 + i - at) / SR; let s = 0; for (const [f, a] of ring) s += a * sin(TAU * f * t); o[(i0 + i + N) % N] += g * s * exp(-t / decay) * min(1, t * 900); }
  }
  return scale(o, 1 / rms(o));
}
const drive = (a, k) => { const m = rms(a); for (let i = 0; i < a.length; i++) a[i] = tanh(a[i] / m * k); return a; };
const sec = s => round(s * SR);

// 쇠와 나무를 치는 소리: 부분음 [주파수, 크기, 사라지는 시간]. 고리에서는 끝을 넘어 처음으로 이어진다
function hit(o, t0, g, parts, wrap = false) {
  const i0 = round(t0 * SR), len = round(max(...parts.map(p => p[2])) * 7 * SR);
  for (let i = 0; i < len; i++) { const at = i0 + i; if (at >= o.length && !wrap) break; const t = i / SR; let s = 0; for (const [f, a, d] of parts) s += a * sin(TAU * f * t) * exp(-t / d); o[at % o.length] += g * s * min(1, t * 2500); }
}
// 짧은 소음 한 번
function puff(o, a, t0, g, d) { const i0 = round(t0 * SR); for (let i = 0; i < d * 8 * SR && i0 + i < o.length; i++) o[i0 + i] += g * a[(i0 + i) % a.length] * exp(-i / SR / d) * min(1, i / 20); }
// 전자음 한 번: 끝을 부드럽게 여닫는다
function beep(o, t0, len, parts) { const i0 = round(t0 * SR), n = round(len * SR); for (let i = 0; i < n && i0 + i < o.length; i++) { const t = i / SR, e = min(1, t / .004, (len - t) / .012); for (const [f, a] of parts) o[i0 + i] += e * a * sin(TAU * f * t); } }

// 소리 사이가 빈 고리에 까는 아주 작은 소음(-54 dB): 재생기가 MP3 앞뒤의 무음을 잘라 낼 때 박자까지 잘리지 않게 한다
const floor = o => mix(N, [o, 1], [noise(299, f => bump(f, 400, 2)), .022 * rms(o)]);

export const SOUNDS = {
  // 바퀴가 활주로에 닿는 순간: 멈춰 있던 고무가 끌리는 소리 두 번(좌우 다리)과 다리가 눌리는 낮은 쿵
  touchdown: { make: () => { const n = sec(1.5), o = new Float64Array(n), r = noise(31, f => bump(f, 1250, .3), 1 << 17), low = noise(32, f => bump(f, 70, .7), 1 << 17), air = noise(33, f => bump(f, 500, 1.2), 1 << 17);
    for (const [t0, g, p] of [[0, 1, 1], [.13, .75, .93]]) for (let i = sec(t0); i < n; i++) { const t = i / SR - t0, e = min(1, t * 160) * exp(-t / .13), j = (t * SR * p * (1.25 - .5 * min(1, t / .4))) | 0; o[i] += g * (e * (1.2 * r[j] + .35 * sin(TAU * (1180 * t - 700 * t * t))) + 1.3 * min(1, t * 80) * exp(-t / .11) * low[i] + .3 * min(1, t * 20) * exp(-t / .5) * air[i]); }
    return o; } },
  // 착륙 장치: 유압 펌프의 웅 소리와 문이 열린 바람, 끝에 잠기는 철컥
  gear: { make: () => { const n = sec(3.6), a = noise(41, f => bump(f, 420, .9), 1 << 18), c = noise(42, f => bump(f, 900, .8), 1 << 18), o = new Float64Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR, e = min(1, t * 5) * min(1, max(0, (3 - t) * 4)), f = 285 + 40 * min(1, t / .5), k = t - 2.95, z = t - .05;
      let s = e * (.32 * sin(TAU * f * t) + .2 * sin(TAU * 2 * f * t + 1) + .12 * sin(TAU * 3 * f * t) + .55 * a[i]);
      for (const x of [z, k]) if (x > 0) s += (x === k ? 2.2 : 1.1) * exp(-x / .05) * (.6 * c[i] + sin(TAU * 95 * x) + .4 * sin(TAU * 610 * x) * exp(-x / .03));
      o[i] = s; } return o; } },
  // 기관차 기적: 세 나팔 화음(공기 나팔), 짧게
  train_horn: { make: () => { const n = sec(1.9), o = new Float64Array(n), a = noise(71, f => bump(f, 1800, 1), 1 << 17);
    for (let i = 0; i < n; i++) { const t = i / SR, e = min(1, t * 14) * min(1, max(0, (1.45 - t) * 6)) + .12 * exp(-max(0, t - 1.4) / .2) * +(t > 1.4), up = 1 - .035 * exp(-t * 14); let s = 0;
      for (const [f, g] of [[311, 1], [370, .9], [466, .8]]) for (let k = 1; k < 13; k++) s += g * bump(k * f, 900, 1.3) * sin(TAU * f * k * t * up + k * g) ; o[i] = e * (s * .3 + .1 * a[i]); }
    return drive(o, .9); } },
  // 자전거 벨: 같은 금속 종을 가까운 간격으로 두 번 친다.
  bike_bell: { make: () => {
    const o = new Float64Array(sec(.68));
    const bell = [[1740, 1, .095], [3525, .43, .055], [5030, .18, .027]];
    hit(o, .005, 1, bell);
    hit(o, .115, .78, bell);
    return o;
  } },
  // 건널목 경보: 1초에 두 번쯤 치는 종. 종의 부분음 비율은 작은 종의 일반값
  crossing_bell: { loop: 1, make: () => { const o = new Float64Array(N), hits = 12;
    for (let h = 0; h < hits; h++) for (let i = 0; i < sec(1.4); i++) { const t = i / SR; let s = 0; for (const [p, g, d] of [[1, 1, .42], [2.01, .6, .26], [2.76, .5, .18], [4.1, .3, .1], [5.4, .22, .06]]) s += g * sin(TAU * 712 * p * t) * exp(-t / d); o[(round(h / hits * N) + i) % N] += s * min(1, t * 1500); }
    return o; } },
  // 트랙터: 3기통 디젤의 통통거림과 덜컹이는 쇠
  tractor: { loop: 1, make: () => drive(mix(N, [firing(111, 39, 3, [[78, 1], [156, .6], [310, .35], [720, .12]], .014, .35), 1], [firing(112, 39, 3, [[1900, 1], [2750, .7]], .004, .5), .16], [noise(113, f => bump(f, 300, 1.1)), .3]), .85) },
  // 버스와 트럭이 멈출 때 빠지는 공기
  air_brake: { make: () => { const n = sec(1.1), o = new Float64Array(n), a = noise(121, f => bump(f, 4800, .85), 1 << 17), c = noise(122, f => bump(f, 1500, .6), 1 << 17);
    for (let i = 0; i < n; i++) { const t = i / SR, k = t - .62; o[i] = min(1, t * 90) * exp(-t / .2) * (a[i] + .4 * c[i]) + (k > 0 ? .5 * min(1, k * 200) * exp(-k / .07) * a[i] : 0); } return o; } },
  // ---- 구급, 경찰, 견인 ----
  // 들것 바퀴: 작은 고무 바퀴가 포장의 잔 요철을 구르는 소리와 받침대가 덜그럭거리는 소리
  bed_roll: { loop: 1, make: () => { const o = mix(N, [noise(201, f => bump(f, 260, .8)), .8], [noise(202, f => bump(f, 1500, .9)), .3]), r = rng(203);
    for (let k = 0; k < 62; k++) hit(o, r() * T, .25 + .6 * r(), [[1650 + 500 * r(), 1, .012], [2900 + 700 * r(), .6, .008], [420, .5, .02]], true); return o; } },
  // 들것 다리와 차 안 걸쇠가 잠기는 철컥
  latch: { make: () => { const o = new Float64Array(sec(.55)), a = noise(211, f => bump(f, 2600, .9), 1 << 15); for (const [t0, g] of [[.01, .6], [.12, 1]]) { hit(o, t0, g, [[780, 1, .03], [1930, .8, .02], [3350, .6, .012], [150, 1.1, .03]]); puff(o, a, t0, g * .8, .012); } return o; } },
  // 심전도 감시기: 분당 71번의 높은 삑(가운데 높이 소리, 고리 하나에 7번)
  monitor: { loop: 1, make: () => { const o = new Float64Array(N); for (let k = 0; k < 7; k++) beep(o, k * T / 7, .09, [[960, 1], [1920, .18]]); return floor(o); } },
  // 수갑: 톱니가 드르륵 물리는 소리 두 번(양 손목)
  cuffs: { make: () => { const o = new Float64Array(sec(1.35)), r = rng(221), a = noise(222, f => bump(f, 5200, .7), 1 << 15);
    for (const t0 of [.02, .78]) for (let k = 0; k < 11; k++) { const t = t0 + k * .031 - k * k * .0009, g = .45 + .3 * r() + (k === 10 ? .6 : 0); hit(o, t, g, [[3350 + 180 * r(), 1, .007], [5480, .7, .005], [7900, .35, .003], [1450, k === 10 ? .9 : .2, .012]]); puff(o, a, t, g * .35, .003); } return o; } },
  // 유치장 철창문: 바퀴와 경첩의 마찰, 끝에 묵직한 철컹
  cell_open: { make: () => { const n = sec(1.7), o = new Float64Array(n), a = noise(231, f => bump(f, 850, .8), 1 << 17);
    hit(o, .02, .55, [[1250, 1, .03], [2350, .7, .02], [310, .8, .05]]); hit(o, .16, .8, [[640, 1, .05], [1720, .7, .03], [170, 1, .06]]);
    for (let i = sec(.3); i < n; i++) { const t = i / SR - .3, e = min(1, t * 6) * min(1, max(0, (1.1 - t) * 5)); o[i] += e * (.16 * a[i] + .05 * sin(TAU * (410 * t + 24 * t * t + .6 * sin(TAU * 7 * t))) * (1 + sin(TAU * 31 * t))); } return o; } },
  cell_shut: { make: () => { const o = new Float64Array(sec(2.1)), a = noise(241, f => bump(f, 1100, 1.2), 1 << 16); hit(o, .02, 1, [[92, 1.3, .13], [211, 1, .3], [347, .8, .42], [563, .7, .35], [911, .5, .26], [1480, .4, .16], [2390, .3, .08]]); puff(o, a, .02, .8, .02);
    hit(o, .1, .3, [[347, 1, .2], [1480, .6, .1]]); hit(o, .72, .4, [[1250, 1, .03], [2350, .7, .02], [420, .7, .04]]); return o; } },
  // 테이저건: 초당 19번 튀는 불꽃
  taser: { make: () => { const n = sec(1.6), o = new Float64Array(n), a = noise(251, f => (f > 900 ? bump(f, 4200, 1.1) : 0), 1 << 16), r = rng(252); puff(o, noise(253, f => bump(f, 900, 1.2), 1 << 15), .005, 1.4, .02);
    for (let t = .06; t < 1.5; t += (1 + .06 * (r() - .5)) / 19) puff(o, a, t, .7 + .3 * r(), .006); return o; } },
  // 견인차 윈치와 유압 펌프: 전동기의 웅 소리에 톱니 울림
  winch: { loop: 1, make: () => { const a = noise(261, f => bump(f, 700, .9)), o = new Float64Array(N), F = f => round(f * T) / T; for (let i = 0; i < N; i++) { const t = i / SR; let s = .45 * a[i]; for (const [f, g] of [[96, .8], [192, .5], [384, .45], [768, .4], [1152, .22], [1536, .12]]) s += g * sin(TAU * F(f) * t + .5 * sin(TAU * F(6) * t)); o[i] = s * (1 + .18 * sin(TAU * F(12) * t)); } return o; } },
  // 쇠사슬과 고리를 거는 소리
  chain: { make: () => { const o = new Float64Array(sec(1.2)), r = rng(271); for (let k = 0, t = .01; k < 15 && t < .85; k++, t += .02 + .07 * r()) hit(o, t, .25 + .5 * r(), [[2100 + 900 * r(), 1, .025], [3900 + 900 * r(), .7, .015], [6100, .3, .008]]); hit(o, .92, 1, [[540, 1, .05], [1370, .9, .05], [2950, .6, .03]]); return o; } },
  // 대형차 후진 경고음: 1초에 한 번
  reverse_beep: { loop: 1, make: () => { const o = new Float64Array(N); for (let k = 0; k < 6; k++) beep(o, k * T / 6, .48, [[1250, 1], [2500, .3], [3750, .22]]); return floor(o); } },
  // 소방서와 경찰서 차고의 말아 올리는 셔터: 쇠 살이 틀에 차례로 부딪힌다
  shutter_roll: { loop: 1, make: () => { const o = mix(N, [noise(321, f => bump(f, 900, .9)), .5], [noise(322, f => bump(f, 130, .7)), .7]), r = rng(323); for (let k = 0; k < 96; k++) hit(o, (k + .3 * r()) * T / 97, .5 + .5 * r(), [[540 + 90 * r(), 1, .02], [1320 + 200 * r(), .8, .014], [2700, .4, .008]], true); return o; } },
  // ---- 마일즈 모의전 (visit/reserve/miles.js) ----
  // 연습용 공포탄 한 발: 짧은 펑과 노리쇠가 오가는 쇳소리
  miles_shot: { make: () => { const o = new Float64Array(sec(.5)), a = noise(401, f => bump(f, 1300, 1.5), 1 << 16), b = noise(402, f => bump(f, 260, 1), 1 << 16); puff(o, a, .004, 1.5, .028); puff(o, b, .004, 1.2, .06); puff(o, a, .03, .16, .12); hit(o, .055, .3, [[1720, 1, .012], [3100, .7, .008]]); return o; } },
  // 레이저가 곁을 스치면 조끼가 내는 짧은 삑
  miles_near: { make: () => { const o = new Float64Array(sec(.22)); beep(o, .01, .07, [[2350, 1], [4700, .2]]); return o; } },
  // 판정이 나면 이어지는 경보음
  miles_out: { make: () => { const o = new Float64Array(sec(1.9)); for (let k = 0; k < 6; k++) { beep(o, .02 + k * .3, .13, [[2350, 1], [4700, .25]]); beep(o, .17 + k * .3, .11, [[1880, 1], [3760, .25]]); } return o; } },
  // ---- 역과 버스 ----
  // 에스컬레이터: 전동기와 디딤판 사슬이 도는 낮은 울림
  escalator: { loop: 1, make: () => { const o = mix(N, [noise(281, f => bump(f, 180, .9)), .9], [noise(282, f => bump(f, 900, .8)), .22]), F = f => round(f * T) / T, r = rng(283); for (let i = 0; i < N; i++) { const t = i / SR; o[i] += .55 * sin(TAU * F(100) * t) + .3 * sin(TAU * F(200) * t + 1) + .12 * sin(TAU * F(300) * t); }
    for (let k = 0; k < 40; k++) hit(o, k * T / 40, .5 + .25 * r(), [[330, 1, .025], [870, .5, .014]], true); return o; } },
  // 승강기가 움직이는 동안: 천천히 도는 권상기와 통로 바람
  lift_run: { loop: 1, make: () => { const a = noise(291, f => bump(f, 240, 1)), o = new Float64Array(N), F = f => round(f * T) / T; for (let i = 0; i < N; i++) { const t = i / SR; o[i] = .8 * a[i] + .4 * sin(TAU * F(74) * t) + .25 * sin(TAU * F(222) * t) + .1 * sin(TAU * F(518) * t); } return o; } },
  // 카드 단말기: 버스 승차(두 음)와 개찰구(짧은 한 음), 개찰구 날개문
  bus_tap: { make: () => { const o = new Float64Array(sec(.42)); beep(o, .01, .11, [[1319, 1], [2638, .2]]); beep(o, .14, .2, [[1760, 1], [3520, .2]]); return o; } },
  gate_tap: { make: () => { const o = new Float64Array(sec(.28)); beep(o, .01, .19, [[1975, 1], [3950, .18]]); return o; } },
  gate_flap: { make: () => { const n = sec(.6), o = new Float64Array(n), a = noise(301, f => bump(f, 620, .9), 1 << 15); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = min(1, t * 40) * min(1, max(0, (.36 - t) * 14)) * (.5 * a[i] + .3 * sin(TAU * (190 + 160 * t) * t)); } hit(o, .37, 1.1, [[165, 1, .035], [520, .6, .025], [1400, .35, .012]]); return o; } },
  // 하차벨: 딩동
  bus_bell: { make: () => { const o = new Float64Array(sec(1.5)); for (const [t0, f] of [[.01, 1047], [.34, 831]]) hit(o, t0, 1, [[f, 1, .3], [f * 2.01, .35, .16], [f * 3.02, .16, .08]]); return o; } },
  // 전동차 문: 공기가 빠지고 문짝이 미끄러져 닿는다
  metro_door: { make: () => { const n = sec(1.9), o = new Float64Array(n), a = noise(311, f => bump(f, 3800, .9), 1 << 17), b = noise(312, f => bump(f, 480, .9), 1 << 17); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = .8 * min(1, t * 60) * exp(-t / .16) * a[i] + .4 * min(1, max(0, t - .1) * 8) * min(1, max(0, (1.45 - t) * 9)) * b[i]; }
    for (const t0 of [1.42, 1.46]) hit(o, t0, .9, [[118, 1.2, .05], [310, .8, .04], [890, .4, .02]]); return o; } },
  // ---- 몸 ----
  // 크게 다쳤을 때 귀에 울리는 심장: 고리 하나에 9번(분당 91번)
  heart: { loop: 1, make: () => { const o = new Float64Array(N); for (let k = 0; k < 9; k++) for (const [d, g] of [[0, 1], [.27, .7]]) hit(o, k * T / 9 + d, g, [[52, 1, .07], [84, .7, .05], [130, .25, .025]], true); return floor(o); } },
};

// 실효 음량 -20.4 dB(이 폴더의 다른 표본과 같은 크기), 봉우리 -2 dB 아래. 한 번 나는 소리는 봉우리에 맞춘다
export function level(a, loop) {
  const m = a.reduce((t, v) => t + v, 0) / a.length; for (let i = 0; i < a.length; i++) a[i] -= m;
  const peak = a.reduce((t, v) => max(t, abs(v)), 0), k = loop ? min(10 ** (-20.4 / 20) / rms(a), .79 / peak) : .7 / peak;
  scale(a, k);
  if (!loop) for (let i = 0, f = sec(.02); i < f; i++) a[a.length - 1 - i] *= i / f;
  return a;
}
export const render = name => level(SOUNDS[name].make(), SOUNDS[name].loop);

export function wav(a) {
  const b = Buffer.alloc(44 + a.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + a.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) b.writeInt16LE(round(max(-1, min(1, a[i])) * 32767), 44 + i * 2);
  return b;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../public/sfx/own/', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'sfx-')), pick = process.argv.slice(2);
  mkdirSync(out, { recursive: true });
  try {
    for (const name of pick.length ? pick : Object.keys(SOUNDS)) {
      if (!SOUNDS[name]) throw new Error('없는 이름: ' + name);
      const w = join(tmp, name + '.wav'); writeFileSync(w, wav(render(name)));
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', '-fflags', '+bitexact', join(out, name + '.mp3')], { stdio: 'inherit' });
      if (r.status) throw new Error('ffmpeg ' + name);
      console.log(name);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

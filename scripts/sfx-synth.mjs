// 자체 합성 효과음: 여객기, 기차, 건널목, 배, 트랙터, 공기 브레이크, 새 날갯짓. 녹음이나 외부 표본 없이 수식으로만 만든다.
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
const { sin, cos, PI, exp, abs, min, max, sqrt, pow, tanh, round, log2 } = Math, TAU = 2 * PI;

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
const q = f => round(f * T) / T; // 고리 안에 정수 번
const mix = (n, ...p) => { const o = new Float64Array(n); for (const [a, g] of p) for (let i = 0; i < n; i++) o[i] += a[i] * (typeof g === 'function' ? g(i / SR) : g); return o; };
// 정수 배음 묶음. amp(k) 크기, wob 흔들림 깊이(라디안), wobF 흔들림 빠르기
function tones(seed, f0, count, amp, { wob = 0, wobF = .5, n = N } = {}) {
  const r = rng(seed), o = new Float64Array(n), base = q(f0), w = q(wobF);
  for (let k = 1; k <= count; k++) {
    const a = amp(k), ph = r() * TAU; if (!a || base * k > SR * .45) continue;
    for (let i = 0; i < n; i++) { const t = i / SR; o[i] += a * sin(TAU * base * k * t + ph + k * wob * sin(TAU * w * t)); }
  }
  return o;
}
// 폭발 행정: 초당 hz번, 한 번 한 번 세기가 조금씩 다른 짧은 울림(실린더와 배기관)
function firing(seed, hz, cyl, ring, decay, uneven = .25) {
  const r = rng(seed), o = new Float64Array(N), n = round(hz * T), each = Array.from({ length: cyl }, () => 1 - uneven + 2 * uneven * r());
  for (let j = 0; j < n; j++) {
    const at = j / n * N + (r() - .5) * SR / hz * .03, g = each[j % cyl] * (.92 + .16 * r()), len = min(N, decay * 7 * SR | 0), i0 = Math.ceil(at);
    for (let i = 0; i < len; i++) { const t = (i0 + i - at) / SR; let s = 0; for (const [f, a] of ring) s += a * sin(TAU * f * t); o[(i0 + i + N) % N] += g * s * exp(-t / decay) * min(1, t * 900); }
  }
  return scale(o, 1 / rms(o));
}
// 느린 무작위 물결(0 근처 평균), 주기 고리
const slow = (seed, f) => noise(seed, x => (x < f ? 1 : 0));
const swell = (a, d, g = 1) => t => g * max(0, 1 + d * a[round(t * SR) % a.length]);
const drive = (a, k) => { const m = rms(a); for (let i = 0; i < a.length; i++) a[i] = tanh(a[i] / m * k); return a; };
const sec = s => round(s * SR);

export const SOUNDS = {
  // 제트 엔진 공회전: 팬 날개 소리(약 2.3 kHz)와 터빈의 높은 울림, 낮은 배기
  jet_idle: { loop: 1, make: () => mix(N, [noise(11, f => bump(f, 260, 1.1)), .55], [noise(12, f => bump(f, 2300, .055)), .32], [noise(13, f => bump(f, 4600, .05)), .12],
    [tones(14, 2290, 2, k => .18 / k, { wob: .5, wobF: 1.3 }), 1], [tones(15, 3410, 1, () => .07, { wob: .8, wobF: .8 }), 1], [noise(16, f => bump(f, 5200, 1)), .2]) },
  // 이륙 추력: 150 Hz 언저리에서 가장 큰 배기 난류, 팬 끝이 음속을 넘을 때의 톱날 음(축 회전 배음), 타닥거림
  jet_roar: { loop: 1, make: () => { const a = slow(21, 7), saw = rng(22), h = Array.from({ length: 34 }, () => .3 + saw());
    return drive(mix(N, [noise(23, f => bump(f, 150, 1.35)), swell(a, .16)], [noise(24, f => bump(f, 900, 1.5)), swell(slow(25, 16), .22)], [tones(26, 74, 34, k => .055 * h[k - 1] * bump(k * 74, 950, 1), { wob: .02, wobF: .7 }), 1], [noise(27, f => bump(f, 3000, .07)), .1]), .7); } },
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
  // 전기 열차: 바퀴가 레일을 구르는 소리와 바람, 주 전동기의 낮은 음, 대차가 지나는 고른 물결
  train_electric: { loop: 1, make: () => { const b = q(2.2);
    return mix(N, [noise(51, f => bump(f, 620, .95)), t => .85 + .3 * pow(.5 + .5 * cos(TAU * b * t), 3)], [noise(52, f => bump(f, 110, .9)), .5], [noise(53, f => bump(f, 2600, .9)), swell(slow(54, 4), .15, .24)], [tones(55, 372, 4, k => [.1, .05, .02, .03][k - 1], { wob: .15, wobF: .5 }), 1]); } },
  // 디젤 기관차: 큰 2행정 16기통이 도는 낮은 울림, 과급기의 휘파람
  train_diesel: { loop: 1, make: () => drive(mix(N, [firing(61, 118, 16, [[59, 1], [118, .9], [236, .35], [410, .15]], .022, .3), 1], [noise(62, f => bump(f, 190, 1)), .5], [noise(63, f => bump(f, 1500, 1)), .16], [tones(64, 1130, 2, k => .07 / k, { wob: 1, wobF: .4 }), 1]), .8) },
  // 기관차 기적: 세 나팔 화음(공기 나팔), 짧게
  train_horn: { make: () => { const n = sec(1.9), o = new Float64Array(n), a = noise(71, f => bump(f, 1800, 1), 1 << 17);
    for (let i = 0; i < n; i++) { const t = i / SR, e = min(1, t * 14) * min(1, max(0, (1.45 - t) * 6)) + .12 * exp(-max(0, t - 1.4) / .2) * +(t > 1.4), up = 1 - .035 * exp(-t * 14); let s = 0;
      for (const [f, g] of [[311, 1], [370, .9], [466, .8]]) for (let k = 1; k < 13; k++) s += g * bump(k * f, 900, 1.3) * sin(TAU * f * k * t * up + k * g) ; o[i] = e * (s * .3 + .1 * a[i]); }
    return drive(o, .9); } },
  // 건널목 경보: 1초에 두 번쯤 치는 종. 종의 부분음 비율은 작은 종의 일반값
  crossing_bell: { loop: 1, make: () => { const o = new Float64Array(N), hits = 12;
    for (let h = 0; h < hits; h++) for (let i = 0; i < sec(1.4); i++) { const t = i / SR; let s = 0; for (const [p, g, d] of [[1, 1, .42], [2.01, .6, .26], [2.76, .5, .18], [4.1, .3, .1], [5.4, .22, .06]]) s += g * sin(TAU * 712 * p * t) * exp(-t / d); o[(round(h / hits * N) + i) % N] += s * min(1, t * 1500); }
    return o; } },
  // 배: 느린 선박 디젤과 물속 배기의 부글거림
  boat_engine: { loop: 1, make: () => { const g = slow(81, 9); return drive(mix(N, [firing(82, 52, 6, [[52, 1], [104, .7], [175, .4], [330, .15]], .03, .3), 1], [noise(83, f => bump(f, 210, .8)), swell(g, .4)], [noise(84, f => bump(f, 900, 1)), .16]), .75); } },
  // 뱃머리가 가르는 물: 고르지 않은 물소리
  boat_wash: { loop: 1, make: () => mix(N, [noise(91, f => bump(f, 750, 1.1)), swell(slow(92, 1.6), .32)], [noise(93, f => bump(f, 3200, .9)), swell(slow(94, 2.4), .5, .45)], [noise(95, f => bump(f, 170, .8)), swell(slow(96, .9), .4)]) },
  // 배 기적: 낮은 외나팔
  boat_horn: { make: () => { const n = sec(3.4), o = new Float64Array(n), a = noise(101, f => bump(f, 700, 1), 1 << 18);
    for (let i = 0; i < n; i++) { const t = i / SR, e = min(1, t * 5) * min(1, max(0, (2.6 - t) * 3.5)) + .1 * exp(-max(0, t - 2.5) / .35) * +(t > 2.5); let s = 0; for (let k = 1; k < 15; k++) s += bump(k * 147, 420, 1.2) * sin(TAU * 147 * k * t * (1 - .02 * exp(-t * 7)) + k * .7); o[i] = e * (s * .4 + .08 * a[i]); }
    return o; } },
  // 트랙터: 3기통 디젤의 통통거림과 덜컹이는 쇠
  tractor: { loop: 1, make: () => drive(mix(N, [firing(111, 39, 3, [[78, 1], [156, .6], [310, .35], [720, .12]], .014, .35), 1], [firing(112, 39, 3, [[1900, 1], [2750, .7]], .004, .5), .16], [noise(113, f => bump(f, 300, 1.1)), .3]), .85) },
  // 버스와 트럭이 멈출 때 빠지는 공기
  air_brake: { make: () => { const n = sec(1.1), o = new Float64Array(n), a = noise(121, f => bump(f, 4800, .85), 1 << 17), c = noise(122, f => bump(f, 1500, .6), 1 << 17);
    for (let i = 0; i < n; i++) { const t = i / SR, k = t - .62; o[i] = min(1, t * 90) * exp(-t / .2) * (a[i] + .4 * c[i]) + (k > 0 ? .5 * min(1, k * 200) * exp(-k / .07) * a[i] : 0); } return o; } },
  // 비둘기 떼가 날아오름: 저마다 다른 박자의 날갯짓
  wings: { make: () => { const n = sec(2), o = new Float64Array(n), r = rng(131), a = noise(132, f => bump(f, 1100, .9), 1 << 17), len = sec(.05);
    for (let b = 0; b < 9; b++) { let t = r() * .28; const hz = 7.5 + r() * 2.5, g = .5 + r() * .5; for (let k = 0; t < 1.85; k++, t += (1 + .1 * (r() - .5)) / hz) { const i0 = sec(t), e = g * exp(-t / .7), at = r() * 60000 | 0; for (let i = 0; i < len && i0 + i < n; i++) o[i0 + i] += e * sin(PI * i / len) ** 2 * a[at + i]; } }
    return o; } },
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

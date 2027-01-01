// 번들 밖 모듈(public/app-ext/fleet.js 가 부름): 손으로 모는 차의 움직임. 화면, 소리, 입력을 모르고 숫자만 다룬다(tests/drive-feel.mjs 가 그대로 부른다).
// 앞뒤 두 축의 타이어가 노면을 붙잡는 힘으로 차가 돌고 선다(평면 자전거 모형): 무게 이동, 구동 바퀴의 헛돎, 앞바퀴나 뒷바퀴가 먼저 밀리는 차이,
// 자동 변속, 미끄럼 방지(ABS, ESC), 옆 브레이크로 뒷바퀴 잠그기, 스프링 위에서 앞뒤 좌우로 기우는 차체.
// 힘은 모두 차 1톤당 값(m/s²)으로 셈한다. 자동 주행(c.ai)과 이륜차도 같은 셈을 지난다(follow, T.two).
const { sin, cos, tan, atan, atan2, abs, min, max, hypot, sign, sqrt, exp, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const G = 9.81;

// 마른 아스팔트 급제동 감속: 오토뷰 계측에서 2.0 준중형 세단이 시속 100 km에서 세 번 평균 40.28 m에 선다(27.78² / 2 / 40.28, autoview.co.kr 102302).
// 같은 곳 다른 차: 520i급 36.4 m, 하이브리드 준대형 41.0 m. 예전 값 44.65 m는 2006~09년 차들의 평균이었다.
export const DRY = 9.58;

// 차마다 [최대 출력 kW, 굴리는 바퀴(F 앞, R 뒤, A 네 바퀴), 앞바퀴에 실리는 무게 몫, 무게 중심 높이 m, 공기 저항 CdA m², 붙잡는 힘 배율, 스프링 Hz, 옆으로 기우는 정도 rad/g, 변속 단(0 전기차)]
// 비슷한 차급의 공개 제원을 어림한 값(추정). 특정 상표의 차가 아니다.
export const TUNE = {
  sedan_c: [90, 'F', .60, .53, .62, 1, 1.35, .075, 6],
  sedan_l: [220, 'R', .53, .54, .66, 1.02, 1.12, .072, 8],
  sedan_mid: [112, 'F', .60, .54, .64, .98, 1.18, .085, 6],
  police_ev: [225, 'A', .51, .52, .72, 1.03, 1.4, .06, 0],
  roadster: [600, 'A', .49, .42, .50, 1.18, 1.9, .032, 0],
  roadster_open: [250, 'R', .50, .45, .56, 1.12, 1.65, .042, 0],
  suv_c: [130, 'F', .59, .62, .78, .97, 1.3, .085, 7],
  suv_mid: [143, 'A', .56, .66, .85, .96, 1.18, .092, 8],
  suv_ev: [225, 'A', .50, .55, .74, 1.02, 1.32, .062, 0],
  pickup_ev: [440, 'A', .49, .66, 1.0, .96, 1.25, .072, 0],
  cab_2s: [110, 'F', .52, .47, .52, .98, 1.4, .062, 0],
  kcar_box: [56, 'F', .61, .62, .76, .92, 1.5, .1, 4],
  swat: [225, 'A', .47, 1.15, 4.8, .76, 1.45, .085, 6], // 8.6톤 네 바퀴 굴림 장갑차
  truck_1t: [99, 'R', .53, .8, 2.3, .8, 1.65, .095, 6],
  ambulance: [130, 'F', .54, .76, 1.35, .88, 1.3, .095, 8], // 승합차에 환자실 장비를 실은 무게
  // 버스 급제동은 시속 50 km 마른 길 평균 7.96 m/s², 출발은 시속 50 km까지 평균 2.03 m/s²(시내버스 계측, Sensors 2023, 23(6), 3125)
  shuttle: [240, 'R', .36, 1.2, 4.9, .82, 1.05, .085, 0],
  firetruck: [206, 'R', .37, 1.25, 5.4, .74, 1.25, .08, 8],
  // 125 cc 스쿠터 여섯 대 계측: 시속 60 km까지 7.5~11.9초, 60 km에서 18.7~26.1 m에 섬(zigwheels.com 40457). 빠른 쪽에 맞췄다
  scooter_125: [7.6, 'R', .42, .55, .42, .76, 2, 0, -1],
};
const BASE = {}; // 셈해 둔 차체 값
export function tune(spec) {
  const id = spec.id, had = BASE[id]; if (had && had.spec === spec) return had;
  const heavy = spec.kind === 'bus', two = spec.kind === 'moto', [kw, drive, front, h, cda, mu, hz, lean, gears] = TUNE[id] || (heavy ? TUNE.shuttle : spec.kind === 'moto' ? TUNE.scooter_125 : TUNE.sedan_c);
  const L = spec.kind === 'moto' ? spec.length * .67 : max(2, spec.length * (heavy ? .62 : .61)), kg = spec.mass + (spec.kind === 'moto' ? .07 : heavy ? .3 : .1);
  const top = max(spec.boostSpeed * 1.1, 20), tops = [];
  // 1단은 시속 45 km 언저리, 마지막 단은 최고 속도. 그 사이는 같은 비율로 벌어진다
  if (gears > 0) { const g1 = heavy ? 6 : min(12.5, top * .3), q = (top / g1) ** (1 / (gears - 1)); for (let i = 0; i < gears; i++) tops.push(g1 * q ** i); }
  return (BASE[id] = { spec, L, a: L * (1 - front), b: L * front, k2: L * L * front * (1 - front) * (heavy ? 1.25 : 1.05), h, mu, drive, gears, tops, hz, lean,
    power: kw * .88 / kg, drag: .5 * 1.2 * cda / kg / 1000, pull: gears ? 0 : (heavy ? 2.4 : 4.6 + kw / spec.mass / 32), lock: heavy ? max(spec.steer, .64) : spec.steer, heavy, two, // 대형차 앞바퀴는 약 37도(안쪽 바퀴는 더)까지 꺾여 11 m 버스가 바깥 반지름 12 m 안에서 돈다
    lat: two ? .8 : heavy ? .62 : .86, // 꺾을 수 있는 만큼: 무게 중심이 높은 대형차는 타이어보다 먼저 기울어 넘어가므로 덜 꺾는다
    dive: heavy ? .03 : .024 + (h - .5) * .04 });
}

// 타이어: 옆으로 미끄러진 각도(rad)에 따라 버티는 몫 0..1. 약 8도에서 가장 세고 그 뒤로 조금씩 놓친다
export const PEAK = .145;
export const hold = s => sin(1.45 * atan(13 * s));
// 엔진: 회전수 몫 x(0..1)에서 내는 힘의 몫
const torque = x => (x < .12 ? .74 : x < .5 ? .74 + (x - .12) * .684 : x < .8 ? 1 : 1 - (x - .8) * .9);
const SLIDE = .78; // 잠긴 바퀴가 붙잡는 몫

/** 가속 페달 thr 로 바퀴에 거는 힘(m/s²)과 단, 회전수. S.gear, S.shift 를 고친다 */
export function drive(S, T, u, thr, dt, boost = 1) {
  const v = max(0, u), P = T.power * boost;
  if (!T.gears) { S.gear = 1; S.rpm = min(1, v / 45); return min(T.pull * boost, P / max(1, v)) * thr; } // 전기차: 낮은 속도에서 힘이 고르고 변속이 없다
  if (T.gears < 0) { S.gear = 1; S.rpm = min(1, .1 + thr * .55 + v / T.spec.maxSpeed * .35); return min(3.4 * boost, P / max(1, v)) * thr; } // 스쿠터 무단 변속
  const n = T.tops.length, x = g => v / T.tops[g - 1];
  S.gear = clamp(S.gear || 1, 1, n);
  if (S.shift > 0) S.shift -= dt;
  else {
    const up = .4 + .53 * max(thr, S.kick || 0), down = .2 + .34 * thr;
    if (S.gear < n && x(S.gear) > up) { S.gear++; S.shift = T.heavy ? .45 : .22; S.shiftUp = true; }
    else if (S.gear > 1 && x(S.gear - 1) < min(down + .08, up - .16)) { S.gear--; S.shift = T.heavy ? .4 : .16; S.shiftUp = false; }
  }
  S.kick = max(thr, (S.kick || 0) - dt * .5); // 발을 잠깐 떼도 곧바로 높은 단으로 올리지 않는다
  const r = x(S.gear), slip = S.gear === 1 ? max(0, 1 - r / .5) : 0; // 1단 출발: 토크 컨버터가 미끄러지며 힘을 키운다
  const want = max(.13 + slip * thr * .3, min(1.02, r));
  S.rpm += (want - S.rpm) * min(1, dt * (S.shift > 0 ? 13 : 20));
  const cut = S.shift > 0 && S.shiftUp ? .35 : 1;
  return P * torque(min(1, r)) / (.82 * T.tops[S.gear - 1]) * (1 + .45 * slip) * thr * cut * (r > 1 ? max(0, 1 - (r - 1) * 8) : 1);
}

/**
 * 자동 주행기(traffic-ext/autopilot.js)의 명령 { st 조향, a 가속, b 제동 }을 바퀴 각도와 바라는 가속도로 바꾼다.
 * 조향기는 회전 반경 = .85 x 차 길이 x (1 + 속도/30) / st 로, 페달은 제원의 accel, brake 로 셈하므로 그 약속을 그대로 읽는다.
 */
export function follow(I, c, spec) {
  const { st, a, b } = c.ai, v = c.speed, s = abs(v), T = tune(spec);
  I.auto = true; I.angle = atan(T.L * st / max(3, spec.length * .85) / (1 + s / 30));
  const roll = -.248 * v - sign(v) * .35; // 발을 뗀 것으로 치는 감속
  I.want = (a ? spec.accel * a * (1 - .55 * min(1, max(0, v) / spec.maxSpeed) ** 2) : s < .3 ? 0 : roll) - (b && v > .3 ? spec.brake * 1.4 * b : 0);
  I.hold = !a || b > 0;
  return I;
}

export function createDrive() {
  const S = { gear: 1, rpm: .13, shift: 0, shiftUp: false, kick: 0, thr: 0, brk: 0, r: 0, ax: 0, ay: 0, slide: 0, spin: 0, lockT: 0,
    z: 0, vz: 0, p: 0, vp: 0, q: 0, vq: 0, gy: NaN, gv: 0, hz: 0, hp: 0, hv: 0, hw: 0, abs: 0, want: NaN };
  const out = { vx: 0, vz: 0 }; let rear = 1.3;
  function reset() { Object.assign(S, { gear: 1, rpm: .13, shift: 0, kick: 0, thr: 0, brk: 0, r: 0, ax: 0, ay: 0, slide: 0, spin: 0, lockT: 0, z: 0, vz: 0, p: 0, vp: 0, q: 0, vq: 0, gy: NaN, gv: 0, hz: 0, hp: 0, hv: 0, hw: 0, abs: 0, want: NaN }); }

  /** 페달: 자판은 눌림과 뗌뿐이라 발이 움직이는 시간을 준다. 화면 페달의 중간 값은 그대로 따른다 */
  function pedals(acc, brk, dt) {
    S.thr = acc > S.thr ? min(acc, S.thr + dt * 5) : max(acc, S.thr - dt * 9);
    S.brk = brk > S.brk ? min(brk, S.brk + dt * 7.5) : max(brk, S.brk - dt * 12);
  }

  /** 앞바퀴 각도: 빠를수록 붙잡을 수 있는 만큼만 꺾이고, 뒤가 미끄러지면 바퀴가 저절로 가는 쪽을 향한다(캐스터) */
  function wheel(c, T, I, u, w, mu, dt) {
    if (I.auto) { c.steer += (clamp(I.angle, -T.lock, T.lock) - c.steer) * -Math.expm1(-dt * 14); return; }
    const inp = I.steer, hand = I.hand;
    const v = abs(u), back = u < -.5 ? -1 : 1;
    const most = min(T.lock, atan(T.L * mu * G * T.lat / max(1, v * v)) + (T.two ? .015 : T.heavy ? .015 : .03) + (hand ? .1 : 0));
    const rear = v > 3 ? atan2(w - T.b * S.r, v) : 0, loose = back > 0 ? ease(abs(rear), .09, .24) : 0;
    const go = v > 3 ? atan2(w + T.a * S.r, v) : 0;
    const want = clamp(inp * most * (1 + .35 * loose) + go * .8 * loose + (I.pull || 0) * min(1, v / 6), -T.lock, T.lock);
    // 이륜차는 핸들보다 몸을 눕혀 돌므로 기우는 데 걸리는 시간만큼 늦다
    const step = (want - c.steer) * -Math.expm1(-dt * (T.heavy ? 6 : T.two && v > 4 ? 6.5 : inp ? 9 : 11)), rate = (T.heavy ? .75 : 1.25 + loose * 1.6) * dt;
    c.steer += clamp(step, -rate, rate);
  }

  /**
   * 한 화면만큼 움직인다. c.speed, drift, kickX, kickZ, spin 에서 지금 속도를 읽고, 새 속도와 방향(c.yaw)을 써넣는다.
   * I: { acc 0..1, brk 0..1, rev 뒤로 0..1, steer -1..1(왼쪽 +), hand 옆 브레이크, boost, slope 오르막 기울기, mu 노면 몫, roll 구름 저항 더하기, wrecked, air 떠 있음, vmax, race,
   *   pull 휜 앞바퀴가 끄는 각도, auto 자동 주행: angle 앞바퀴 각도, want 바라는 가속도(m/s²) (follow 가 채운다) }
   */
  function step(c, spec, I, dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return out;
    const T = tune(spec), race = I.race ? 1 : 0; rear = T.b;
    const mu = (DRY / G) * 1.02 * T.mu * I.mu * (race ? 1.35 : 1), n = max(1, Math.ceil(dt * 240 - 1e-6)), h = dt / n;
    c.steer = Number.isFinite(c.steer) ? c.steer : 0;
    if (!Number.isFinite(c.speed)) c.speed = 0;
    const my = c.yaw - (c.drift || 0) * .58; let vx = -sin(my) * c.speed + (c.kickX || 0), vz = -cos(my) * c.speed + (c.kickZ || 0);
    if (c.spin) { S.r += c.spin; c.spin = 0; }
    S.r = clamp(S.r, -7, 7);
    if (!I.auto) { pedals(I.acc, I.brk, dt); S.want = NaN; }
    // 주행기는 페달을 짧게 끊어 밟으므로 발의 움직임으로 고르게 잇는다
    else S.want = Number.isFinite(S.want) ? S.want + (I.want - S.want) * -Math.expm1(-dt * 25) : I.want;
    const boost = (I.boost ? 1.75 : 1) * (race ? 2.3 : 1) * (I.weak ?? 1), im = 1 / (1 + T.a * T.a / T.k2), ib = 1 / (1 + T.b * T.b / T.k2);
    if (I.hand) S.lockT = .7; else S.lockT = max(0, S.lockT - dt);
    S.tcs=false;
    let sumX = 0, sumY = 0, slide = 0, wspin = 0, abson = 0;
    const vx0 = vx, vz0 = vz;
    for (let i = 0; i < n; i++) {
      const fx = -sin(c.yaw), fz = -cos(c.yaw), lx = fz, lz = -fx; // 앞, 왼쪽
      let u = vx * fx + vz * fz, w = vx * lx + vz * lz;
      wheel(c, T, I, u, w, mu, h);
      if (I.air) { yawOn(c, h); continue; }
      const cd = cos(c.steer), sd = sin(c.steer), vf = w + T.a * S.r, vr = w - T.b * S.r, ux = cd * u + sd * vf, uy = cd * vf - sd * u;
      // 무게 이동: 브레이크를 밟으면 앞으로, 밟아 나가면 뒤로 실린다
      const lift = clamp(S.ax * T.h / T.L, -T.b / T.L * G * .8, T.a / T.L * G * .8), Nf = max(.4, G * T.b / T.L - lift), Nr = max(.4, G * T.a / T.L + lift);
      // 가속: 후진은 약하게
      let Fd = 0;
      if (I.auto) {
        // 바라는 가속도가 나오도록 저항까지 더해 페달을 밟는다. 엔진과 타이어가 낼 수 있는 만큼만 나온다
        const need = S.want + T.drag * u * abs(u) + G * sin(atan(I.slope || 0)) + .12 * min(1, abs(u) * 4) * sign(u);
        const hard = S.want < -7 ? 1 : clamp(-need / (mu * G * 1.02), 0, 1), stop = u > 0 ? hard : 0; // 급하면 끝까지
        S.brk = stop;
        const p = max(.05, S.thr), all = u < .5 && S.want < 0 ? 0 : drive(S, T, u, p, h) / p, thr = all ? clamp(need / all, 0, 1) : 0;
        S.thr = thr;
        Fd = all * S.thr;
        if (I.hold && abs(u) < .3) { Fd = S.thr = 0; S.brk = 1; } // 다 왔으면 밟고 서 있는다
        else if (u < .5 && S.want < 0) { S.gear = -1; S.brk = 0; Fd = max(need, -2.6); }
      }
      else if (I.rev) { S.gear = -1; S.rpm = .16 + min(.6, abs(u) / 12); Fd = -min(T.heavy ? 1.4 : 2.6, T.power / max(1, abs(u))) * I.rev * (u < -8 ? 0 : 1); }
      else { if (S.gear < 1) S.gear = 1; Fd = drive(S, T, u, S.thr, h, boost) * clamp((I.vmax - u) / 1.5, 0, 1); }
      const share = T.drive === 'F' ? 1 : T.drive === 'R' ? 0 : Nf / (Nf + Nr);
      // 구름 저항, 엔진 브레이크(전기차는 회생 제동이라 더 세다), 공기 저항, 오르막
      const coast = !I.auto && !I.rev && S.thr < .05 ? (T.gears ? .35 + S.rpm * .55 : .95) * min(1, abs(u) / 2) : 0;
      const over = !I.rev && u > I.vmax + 1 ? 1.4 : 0, brake = I.wrecked ? 0 : S.brk * mu * G * 1.02;
      const still = !Fd && abs(u) < .5 && !I.wrecked ? .6 * mu * G : 0; // 서면 저절로 멈춰 있다(오토 홀드)
      const slopeA = -G * sin(atan(I.slope || 0)), drag = T.drag * u * abs(u);
      const stop = min(max(brake, still) + coast + over + (.12 + (I.roll || 0)) * min(1, abs(u) * 4), abs(u + slopeA * h) / h);
      const Fb = -sign(u + slopeA * h) * stop;
      const Cf = mu * Nf, Cr = mu * Nr, bf = Nf / (Nf + Nr), free = I.hand || I.wrecked;
      const sf = atan2(uy, max(abs(ux), .4)), sr = atan2(vr, max(abs(u), .4));
      let Fyf = -sign(uy) * min(hold(abs(sf)) * Cf, abs(uy) * im / h * .8), Fyr = -sign(vr) * min(hold(abs(sr)) * Cr * 1.03, abs(vr) * ib / h * .8), Fxr, kr;
      // 구동력 조절(TCS): 도는 데 쓰고 남은 힘까지만 바퀴에 건다. 부스트를 쓰거나 옆 브레이크로 막 흘리는 동안은 꺼져 바퀴가 헛돈다
      let Df = Fd * share, Dr = Fd * (1 - share);
      if (!I.boost && !S.lockT) { Df = clamp(Df, -Cf, min(Cf * .97, sqrt(max(.03, 1 - (Fyf / Cf) ** 2)) * Cf)); Dr = clamp(Dr, -Cr, min(Cr * .97, sqrt(max(.03, 1 - (Fyr / Cr) ** 2)) * Cr * .9)); }
      if(I.frozen && !I.hand && !I.boost && Fd>0 && Df+Dr<Fd*.92)S.tcs=true;
      // 앞 축
      let Fxf = Df + Fb * bf; const kf = hypot(Fxf, Fyf) / Cf;
      if (kf > 1) { if (brake > 0) { if (abs(Fxf) > Cf * .8) abson = 1; } else if (Df > Cf * .98) wspin = max(wspin, kf - 1); Fxf /= kf; Fyf /= kf; }
      // 뒤 축: 옆 브레이크나 부서진 차는 바퀴가 잠겨 가던 쪽으로 끌린다
      if (free) { const s = hypot(u, vr), f = min(SLIDE * Cr, s * ib / h * .8) / (s || 1); Fxr = -u * f; Fyr = -vr * f; }
      else { Fxr = Dr + Fb * (1 - bf); kr = hypot(Fxr, Fyr) / Cr; if (kr > 1) { if (!brake && Dr > Cr * .98) wspin = max(wspin, kr - 1); Fxr /= kr; Fyr /= kr; } }
      if (I.wrecked) { const s = hypot(u, vf), f = min(SLIDE * Cf, s * im / h * .8) / (s || 1); Fxf = -u * f; Fyf = -vf * f; }
      const Fu = cd * Fxf - sd * Fyf + Fxr - drag + slopeA, Ff = sd * Fxf + cd * Fyf, Fw = Ff + Fyr;
      let turn = (T.a * Ff - T.b * Fyr) / T.k2;
      // 자세 제어(ESC): 옆 브레이크를 쓰지 않으면 바라는 만큼만 돌게 바퀴 하나씩 잡아 준다
      if (!S.lockT && !I.wrecked && abs(u) > 1.5) {
        const ref = clamp(u * tan(c.steer) / T.L, -.92 * mu * G / abs(u), .92 * mu * G / abs(u)), off = ref - S.r;
        if (abs(off) > .06) turn += clamp((off - sign(off) * .06) * 7, -1, 1) * mu * 1.6 / T.L;
      }
      vx += (fx * Fu + lx * Fw) * h; vz += (fz * Fu + lz * Fw) * h;
      S.r += turn * h; yawOn(c, h);
      const v = hypot(u, w); // 거의 섰으면 남은 떨림을 지운다
      if (v < .06 && !Fd && abs(slopeA) < still) { vx = vz = 0; S.r *= .5; if (abs(S.r) < .01) S.r = 0; }
      sumX += Fu - slopeA; sumY += Fw;
      if (v > 2.5) slide = max(slide, ease(abs(sf), PEAK * .62, PEAK * 1.9), I.hand || I.wrecked ? min(1, v / 8) : ease(abs(sr), PEAK * .62, PEAK * 1.9));
    }
    const k = min(1, dt * 14);
    S.ax += (sumX / n - S.ax) * k; S.ay += (sumY / n - S.ay) * k;
    // ABS releases pressure briefly when the contact patch saturates.
    if(I.frozen && abson && !I.hand)S.brk*=Math.exp(-dt*4);
    S.slide += (slide - S.slide) * min(1, dt * 16); S.spin += (min(1, wspin * 1.6) - S.spin) * min(1, dt * 12); S.abs = abson;
    put(c, vx, vz);
    S.dv = hypot(vx - vx0, vz - vz0);
    out.vx = vx; out.vz = vz;
    return out;
  }
  const yawOn = (c, h) => { c.yaw += S.r * h; };

  /** 월드 속도를 c 의 값으로: 앞으로 가는 속도, 가는 쪽과 바라보는 쪽의 차이(drift), 그것으로 못 담는 나머지(kick) */
  function put(c, vx, vz) {
    const fx = -sin(c.yaw), fz = -cos(c.yaw), u = vx * fx + vz * fz, w = vx * fz - vz * fx, v = hypot(u, w);
    // 가는 쪽 = yaw - drift * .58. 왼쪽으로 밀리면(w > 0) drift 는 음수
    const side = v > 1 ? clamp(atan2(w, abs(u)) * sign(u || 1), -.8, .8) : 0;
    c.drift = -side / .58;
    const m = c.yaw + side, mx = -sin(m), mz = -cos(m);
    c.speed = vx * mx + vz * mz;
    c.kickX = vx - mx * c.speed; c.kickZ = vz - mz * c.speed;
    if (hypot(c.kickX, c.kickZ) < .02) c.kickX = c.kickZ = 0;
    // 뒷바퀴가 옆으로 끌리는 각도. drift 와 같은 눈금이지만 천천히 크게 도는 것은 빼서, 자국과 연기와 소리는 이 값을 본다
    c.slip = v > 3 ? abs(atan2(w - rear * S.r, abs(u))) / .58 : 0;
  }

  /** 벽에 부딪힌 자리 (px, pz: 차 가운데에서) 에서 튕긴다. 돌려주는 값은 부딪힌 빠르기(m/s, 0 이면 멀어지는 중) */
  function bounce(c, spec, nx, nz, px, pz) {
    const T = tune(spec), my = c.yaw - (c.drift || 0) * .58; let vx = -sin(my) * c.speed + (c.kickX || 0), vz = -cos(my) * c.speed + (c.kickZ || 0);
    // 자리의 속도 = v + r x p (위에서 볼 때 r 은 왼쪽 돌기: 앞(-z)을 왼쪽(-x)으로 보낸다)
    const at = (x, z) => [vx + S.r * z, vz - S.r * x], [ax, az] = at(px, pz), closing = -(ax * nx + az * nz);
    if (!(closing > 0)) return 0;
    const arm = nx * pz - nz * px, soft = closing < 1.5 ? 0 : .12, j = (1 + soft) * closing / (1 + arm * arm / T.k2);
    vx += nx * j; vz += nz * j; S.r += arm * j / T.k2;
    // 벽을 긁으며 느려진다
    const tx = -nz, tz = nx, [bx, bz] = at(px, pz), along = bx * tx + bz * tz, arm2 = tx * pz - tz * px, f = -sign(along) * min(.35 * j, abs(along) / (1 + arm2 * arm2 / T.k2));
    vx += tx * f; vz += tz * f; S.r = clamp(S.r + arm2 * f / T.k2, -5, 5);
    put(c, vx, vz);
    return closing;
  }

  /** 스프링: 노면 높이 gy 를 따라가는 차체의 높이차 z, 끄덕임 p(앞이 들리면 +), 기울기 q(오른쪽이 들리면 +). rough 는 거친 땅의 잔 흔들림 0..1 */
  function ride(spec, gy, dt, v, rough = 0, landed = 0, wrecked = false) {
    const T = tune(spec), n = max(1, Math.ceil(dt * 120 - 1e-6)), h = dt / n, w = 2 * PI * T.hz, d = 2 * (T.heavy ? .32 : .3) * w, lim = T.heavy ? .09 : .075;
    const jump = gy - S.gy, gv = Number.isFinite(jump) && abs(jump) < .4 ? jump / dt : S.gv;
    if (landed) { S.vz -= min(1.6, landed * .22); S.vp -= min(.5, landed * .05); }
    // 땅이 갑자기 솟거나 꺼지면 차체는 제자리에 남으려 한다
    S.vz -= clamp(gv - S.gv, -1.1, 1.1) * .55; S.gv = gv; S.gy = gy;
    if (rough && v > 1) { const k = rough * min(1, v / 9) * sqrt(dt * 60); S.vz += (Math.random() - .5) * .5 * k; S.vq += (Math.random() - .5) * .42 * k; S.vp += (Math.random() - .5) * .26 * k; }
    // 차는 도는 바깥쪽으로 기울고, 이륜차는 도는 힘과 균형이 맞을 때까지 안쪽으로 눕는다
    const two = T.two, lim2 = two ? .8 : .15, tp = clamp(S.ax * T.dive / G * (two ? .8 : 2.6), -.075, .075), tq = two ? (wrecked ? 1.45 * (S.q < 0 ? -1 : 1) : clamp(atan(S.ay / G), -lim2, lim2)) : clamp(-S.ay * T.lean / G, -.13, .13);
    for (let i = 0; i < n; i++) {
      S.vz += (-w * w * S.z - d * S.vz) * h; S.z += S.vz * h;
      if (abs(S.z) > lim) { S.z = sign(S.z) * lim; S.vz *= -.25; }
      const wp = w * 1.08, wq = w * 1.02;
      S.vp += (wp * wp * (tp - S.p) - d * 1.05 * S.vp) * h; S.p += S.vp * h;
      S.vq += (wq * wq * (tq - S.q) - (two ? 1.7 * wq : d * 1.15) * S.vq) * h; S.q += S.vq * h;
    }
    S.p = clamp(S.p, -.09, .09); S.q = clamp(S.q, two && wrecked ? -1.5 : -lim2, two && wrecked ? 1.5 : lim2);
  }
  /**
   * 과속방지턱을 밟는 바퀴: 차가 오른 높이 lift(m)와 앞뒤 기울기 tip(라디안). ride 바로 앞에 부른다.
   * 스프링 위 차체의 자리는 땅에서 잰 값이므로 땅이 움직인 빠르기만큼 거꾸로 밀어 둔다. 바퀴가 받은 충격(m/s)을 돌려준다.
   */
  function hump(lift, tip, dt, two = false) {
    if (!lift && !S.hz && !S.hv && !S.hw && !tip) return 0;
    const v = clamp((lift - S.hz) / dt, -3, 3), w = clamp((tip - S.hp) / dt, -2, 2), dv = v - S.hv, dw = w - S.hw;
    S.hz = lift; S.hp = tip; S.hv = v; S.hw = w;
    if (!two) { S.vz -= dv; S.vp -= dw; }
    return abs(dv) + abs(dw) * 1.35;
  }
  return { S, step, bounce, ride, hump, reset, put };
}

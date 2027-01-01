// 번들 밖 모듈(public/app-ext/fleet.js 가 부름): 연석과 턱을 바퀴가 하나씩 오르내리게 한다.
// 노면 높이가 갑자기 바뀐 몫을 바퀴마다 step 으로 떼어 둔다. fleet.js 는 이 몫을 과속방지턱처럼 스프링에 건네고, 나머지 매끈한 높이만 차의 자리로 쓴다.
const { abs, min, max, sqrt, exp, atan2 } = Math;
const REACH = .24, ROUND = .09; // 바퀴(반지름 약 .33 m)는 턱 모서리에 24 cm 앞에서 닿기 시작한다. 그때 바퀴 둘레는 바닥에서 9 cm
export const KERB = .2;       // 이보다 높은 단은 오르는 턱이 아니라 땅의 모양으로 본다
const FADE = 3.5;             // 떼어 둔 몫이 차의 자리로 옮겨 가는 빠르기(1/s)
// 바닥과 땅 사이(m): 승용차 14 cm 안팎, 큰 차는 더 높다(공개 제원의 흔한 값, 추정)
export const clearance = spec => (spec.kind === 'moto' ? .14 : spec.height > 2.2 ? .2 : spec.height > 1.6 ? .19 : spec.height < 1.3 ? .11 : .14);

/** 둥근 바퀴가 얹히는 높이: 바로 아래와 앞뒤 모서리 가운데 높은 쪽. ground(x, z) */
export function wheelOn(ground, x, z, fx, fz) {
  const h = ground(x, z), a = ground(x + fx * REACH, z + fz * REACH), b = ground(x - fx * REACH, z - fz * REACH), t = max(a, b) - ROUND;
  return t > h && t - h < KERB ? t : h;
}

export function createKerbRide() {
  const was = [NaN, NaN, NaN, NaN], K = [0, 0, 0, 0], out = { lift: 0, tip: 0, lean: 0, up: 0, down: 0, at: [0, 0, 0, 0] };
  return {
    out,
    reset() { was.fill(NaN); K.fill(0); out.at.fill(0); out.lift = out.tip = out.lean = out.up = out.down = 0; },
    /**
     * h: 네 바퀴의 노면 높이 [앞왼, 앞오, 뒤왼, 뒤오], go: 이번 화면에 간 거리(m, 뒤로 가면 음수), slope: 길의 기울기, f, b: 앞뒤 축의 자리, w: 바퀴 사이의 반(이륜차 0).
     * at: 이번 화면에 오른 바퀴가 지금까지 오른 단의 높이(화면이 잦으면 한 단을 몇 번에 나눠 오른다).
     * lift, tip, lean: 아직 스프링이 나르는 높이와 기울기. up, down: 이번 화면에 오르고 내린 단의 높이(네 바퀴 평균)
     */
    step(h, go, slope, f, b, w, dt) {
      const fade = exp(-dt * FADE), edge = .03 + .06 * abs(go); let up = 0, down = 0;
      for (let i = 0; i < 4; i++) {
        const d = h[i] - was[i] - slope * go; was[i] = h[i]; K[i] *= fade; out.at[i] = 0;
        if (!(abs(d) > edge)) continue;       // 처음이거나 매끈한 길
        if (abs(d) > KERB + .02 || abs(go) > 2) { K[i] = 0; continue; } // 옮겨졌거나 큰 단
        K[i] = max(-KERB, min(KERB, K[i] + d)); if (d > 0) { up += d / 4; out.at[i] = K[i]; } else down -= d / 4;
      }
      for (let i = 0; i < 4; i++) if (abs(K[i]) < 1e-4) K[i] = 0;
      const front = (K[0] + K[1]) / 2, back = (K[2] + K[3]) / 2;
      out.lift = back + (front - back) * -b / (f - b); out.tip = atan2(front - back, f - b); out.lean = w ? atan2((K[1] + K[3] - K[0] - K[2]) / 2, w * 2) : 0;
      out.up = up; out.down = down;
      return out;
    },
  };
}

/** 단을 오르며 잃는 빠르기. up: 네 바퀴 평균으로 오른 높이. 차를 들어 올린 만큼(g h)과 바퀴가 모서리에 부딪혀 잃는 몫(추정) */
export function kerbLoss(speed, up) {
  const v = abs(speed), w = sqrt(max(0, v * v - 2 * 9.81 * up)) * (1 - min(.12, up * 1.1));
  return speed < 0 ? -w : w;
}
/** 부딪힌 세기(m/s): 빠를수록, 단이 높을수록. 내려설 때는 떨어지는 만큼만 */
export const kerbHit = (v, up, down) => abs(v) * min(.5, up * 5) + sqrt(2 * 9.81 * down) * .6;

// ---- 터진 타이어 ----
// 13 cm 연석을 시속 45 km 안팎으로 들이받으면 타이어가 림과 모서리 사이에 찍혀 터진다. 큰 차는 바퀴가 크고 두꺼워 더 버틴다(빠르기는 추정)
export const burstSpeed = spec => (spec.kind === 'moto' ? 11 : spec.height > 2.2 ? 18 : 12.5);
const EDGE = .07, DROP = .055; // 낮춘 연석(7 cm 아래)에서는 터지지 않는다. 바람이 빠진 바퀴가 내려앉는 높이
/** 이번 화면에 오른 단 at 에서 터진 바퀴를 flat[앞왼, 앞오, 뒤왼, 뒤오]에 적는다. 새로 터졌으면 true */
export function burst(flat, at, v, spec) {
  let n = 0; const two = spec.kind === 'moto';
  for (let i = 0; i < 4; i++) if (!flat[i] && at[i] > EDGE && abs(v) > burstSpeed(spec) * sqrt(.13 / max(.09, at[i]))) { flat[i] = 1; n++; if (two) flat[i ^ 1] = 1; }
  return n > 0;
}
const NONE = { n: 0, drop: 0, tip: 0, lean: 0, pull: 0, roll: 0, mu: 1, rough: 0 }, sag = { ...NONE };
/** 터진 바퀴가 차에 주는 몫: 내려앉은 높이와 기울기, 끌리는 쪽(왼쪽 +), 더 드는 저항(m/s²), 붙잡는 힘의 비율, 잔 흔들림 */
export function flatRide(flat, f, b, w) {
  if (!flat) return NONE;
  const [a, c, d, e] = flat, n = a + c + d + e; if (!n) return NONE;
  const front = (a + c) / 2, back = (d + e) / 2;
  sag.n = n; sag.drop = -DROP * (back + (front - back) * -b / (f - b)); sag.tip = -atan2(DROP * (front - back), f - b); sag.lean = w ? -atan2(DROP * (c + e - a - d) / 2, w * 2) : 0;
  sag.pull = w ? .016 * (a - c) + .006 * (d - e) : 0; sag.roll = .16 * n; sag.mu = 1 - .1 * n; sag.rough = min(.35, .16 * n);
  return sag;
}

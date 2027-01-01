// 열차가 따르는 시계. 게임 시계(__game.clockH)는 혼자 할 때 실제보다 40배쯤 빠르고, 시간대 끝에서는 멈춘다. 함께하기에서는 실제 속도다.
//   열차는 늘 실제 속도로 달리므로 시계가 얼마나 빠른지(rate)를 재어, 역에 닿을 때의 시각이 맞도록 미리 내보내는 데 쓴다.
//   시계가 멈춰 있으면 실제 속도로 이어 가서(최대 AHEAD분) 역에 열차가 끊기지 않는다.
export const AHEAD = 60, JUMP = 20, FAST = 1.5;
const DAY = 1440, wrap = d => ((d % DAY) + DAY + DAY / 2) % DAY - DAY / 2;

export function createClock() {
  let min = NaN, seen = NaN, rate = 1, jumped = true, still = 0;
  return {
    /** 지금 분(0~1440), 시계 배속, 방금 크게 바뀌었는지 */
    get min() { return min; }, get rate() { return rate; }, get jumped() { return jumped; }, get fast() { return rate > FAST; },
    /** dt 실제 초, h 게임 시각. 시각을 모르면 false */
    step(dt, h) {
      if (!Number.isFinite(h)) { min = seen = NaN; return false; }
      const now = h * 60 % DAY; jumped = false;
      if (!Number.isFinite(min)) { min = seen = now; rate = 1; jumped = true; return true; }
      const d = wrap(now - seen); seen = now;
      if (d < 0 || d > JUMP) { min = now; still = 0; jumped = true; return true; }
      if (dt > 0) {
        // 시계는 1초에 한 번 움직이므로 배속은 몇 초에 걸쳐 고르게 잰다
        const k = Math.min(1, dt / 5); rate += (d * 60 / dt - rate) * k; still = d > 0 ? 0 : still + dt;
        if (still > 5) rate = 1;
      }
      const own = min + dt / 60, ahead = wrap(own - now);
      min = ((ahead > 0 && ahead < AHEAD ? own : now) + DAY) % DAY; if (ahead >= AHEAD) jumped = true;
      return true;
    },
  };
}

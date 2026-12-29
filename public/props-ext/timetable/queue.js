// 언제 어느 열차를 내보낼지. 시계가 실제 속도면 시각표 그대로, 빠르게 흐르면(혼자 할 때) 지금 시각에 맞는 다음 열차를 골라 내보낸다.
//   빠른 시계에서 간격은 실제 간격을 배속의 제곱근으로 나눈다: 시계대로면 열차가 쏟아지고, 실제 간격이면 게임의 하루에 몇 대뿐이라 그 사이로 둔다(게임을 위한 추정).
//   lead(pass): 선로 끝에서 이 자리까지 달리는 실제 초. 시계가 rate배로 흐르면 그만큼 일찍 떠나야 제시간에 닿는다.
export const HOLD = 6, LONGEST = 900, SHORTEST = 25;

export function createQueue() {
  let last = NaN, wait = 0, held = []; const sent = new Map();
  /** 한 시간 동안(지금 앞뒤 30분) 지나는 열차 수 */
  const perHour = (list, min) => list.reduce((n, p) => n + (Math.abs(p.t - min) <= 30 ? 1 : 0), 0);
  return {
    get waiting() { return held.length; },
    reset() { last = NaN; wait = 0; held = []; sent.clear(); },
    // A pass points to one specific run, not a persistent piece of track.
    // Keep its timetable identity and original deadline through a rebuild,
    // without pinning the old geometry while the next district loads.
    detach() {
      for (const slot of held) {
        const { train, t } = slot[0];
        slot[0] = { train, t };
      }
    },
    // Match a waiting train to the closest occurrence on the new tracks.
    // listPasses treats times less than 12 minutes apart as one passage.
    rebind(list) {
      if (!held.length) return;
      const used = new Set();
      held = held.filter(slot => {
        const old = slot[0];
        let best = null, delta = 12;
        for (const p of list) {
          if (p.train !== old.train || used.has(p)) continue;
          const d = Math.abs(old.t - p.t);
          if (d < delta) { best = p; delta = d; }
        }
        if (!best) return false;
        used.add(best);
        slot[0] = best;
        slot[2] = true;
        return true;
      });
    },
    /** 다음에 내보낼 열차 또는 null. list는 오늘 다니는 열차(시각 순), min 지금 분, free 선로가 비었는지(p) */
    next(dt, list, { min, rate, fast, jumped, lead, rnd = 0.5, free = () => true }) {
      wait = Math.max(0, wait - dt);
      const from = last, go = p => p.t + (p.late || 0) - lead(p) * rate / 60; last = min;
      if (jumped || !(min >= from) || min - from > 30) { held = []; wait = 0; sent.clear(); return null; }
      for (const p of list) {
        if (p.t + (p.late || 0) <= from) continue; // lead and rate are nonnegative
        const g = go(p);
        if (g > from && g <= min && Math.abs((sent.get(p.train) ?? -1e9) - p.t) >= 30 &&
            !held.some(slot => slot[0] === p)) held.push([p, g]);
      }
      // 빠른 시계에서는 오래 붙들지 않는다: 그 사이 시각표가 먼저 지나간다
      const keep = fast ? HOLD * rate / 10 : HOLD; if (held.length) held = held.filter(([, g]) => min - g < keep);
      if (fast && wait > 0) return null;
      // A replacement track can have a shorter approach. Never depart early.
      const i = held.findIndex(([p, , rebound]) => (!rebound || go(p) <= min) && free(p)); if (i < 0) return null;
      const [p] = held.splice(i, 1)[0]; sent.set(p.train, p.t); if (sent.size > 60) sent.delete(sent.keys().next().value);
      if (fast) { held = []; wait = Math.max(SHORTEST, Math.min(LONGEST, 3600 / Math.max(1, perHour(list, min)) / Math.sqrt(rate) * (.5 + rnd))); }
      return p;
    },
  };
}

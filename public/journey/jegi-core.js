import { addPark } from './play-parks.js';
// 제기차기 (DOM 없음, three 없음, node 테스트 가능): 지방 도시 명소,공원,번화가 광장(city-data l, p, a; 공항,산 정상,시장은 뺌) JEGI_R 안을
// 걸을 때 한 판: 제기가 떨어지는 동안(주기 P0 초에서 차일수록 P_MIN 까지 빨라짐) 아래 칸(끝 WIN 몫, LATE 만큼 늦어도 됨)에 닿을 때 차면
// 한 번, 너무 일찍 차거나 놓치면 끝. 도시마다 최고 기록, 새 기록이면 작은 XP, 처음 GOAL 번 넘기면 한 번 더. 시간,칸 크기는 게임 추정
// saved.jegi = { best: { 도시: 최고 }, goal: 처음 GOAL 번 넘긴 시각, rounds: 판 수 }
export const JEGI_R = 120, P0 = 1.1, P_MIN = .7, P_STEP = .03, WIN = .22, LATE = .12, REC_XP = 10, GOAL = 10, GOAL_XP = 30;
export const JEGI_SKIP_RE = /공항|터미널|산$|시장/;
export const period = n => Math.max(P_MIN, P0 - n * P_STEP);

// 한 판 할 자리: city-data 의 l, p, a 가운데 공항,터미널,산 정상,시장이 아닌 곳
const eligible = (kind, name) => 'lpa'.includes(kind) && !JEGI_SKIP_RE.test(name);

// Reuse projected points for all activities in the current city.
export function localPlaySites(toXZ) {
  let current = null, sites = [];
  return city => {
    if (current !== city) {
      current = city;
      sites = city ? city.spots.filter(s => eligible(s.kind, s.name)) : [];
      if (city) addPark(sites,city.id,toXZ);
    }
    return sites;
  };
}

export function jegiSites(cityData, toXZ) {
  const out = [];
  for (const c of cityData?.cities || []) for (const [name, kind, la, lo] of c.spots || []) {
    if (!eligible(kind, name)) continue;
    const [x, z] = toXZ(la, lo);
    out.push({ x, z, name, city: c.id });
  }
  for (const c of cityData?.cities || []) addPark(out,c.id,toXZ);
  return out;
}

export function createJegi(saved) {
  if (!saved.jegi || typeof saved.jegi !== 'object' || Array.isArray(saved.jegi)) saved.jegi = {};
  const S = saved.jegi;
  if (!S.best || typeof S.best !== 'object' || Array.isArray(S.best)) S.best = {};
  if (!Number.isInteger(S.rounds) || S.rounds < 0) S.rounds = 0;
  let round = null;
  const best = city => (Number.isInteger(S.best[city]) ? S.best[city] : 0);
  // 제기 높이(0 위, 1 아래 칸 끝): 지금 판이 없으면 null
  const pos = now => (round ? (now - round.t) / (round.P * 1000) : null);
  function start(city, now) {
    if (round || !city) return null;
    round = { city, t: now, P: period(0), n: 0 };
    return round;
  }
  function end(now, why) {
    const r = round; round = null;
    S.rounds++;
    const prev = best(r.city), rec = r.n > prev;
    if (rec) S.best[r.city] = r.n;
    const goal = r.n >= GOAL && !S.goal;
    if (goal) S.goal = now;
    return { end: true, why, n: r.n, city: r.city, prev, rec, goal };
  }
  // 차기: 아래 칸이면 한 번 더(다음 제기는 조금 빨리), 아니면 끝(early 너무 일찍, drop 놓침)
  function kick(now) {
    if (!round) return null;
    const p = pos(now);
    if (p > 1 + LATE) return end(now, 'drop');
    if (p < 1 - WIN) return end(now, 'early');
    round.n++; round.t = now; round.P = period(round.n);
    return { ok: true, n: round.n, P: round.P };
  }
  // 폴마다: 놓친 제기면 끝
  const tick = now => (round && pos(now) > 1 + LATE ? end(now, 'drop') : null);
  const cancel = () => { round = null; };
  const places = () => Object.keys(S.best).filter(k => Number.isInteger(S.best[k]) && S.best[k] > 0).map(k => [k, S.best[k]]).sort((a, b) => b[1] - a[1]);
  return { start, kick, tick, cancel, pos, best, places, get round() { return round; }, saved: S };
}

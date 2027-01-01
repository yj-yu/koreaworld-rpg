// 팽이치기 (DOM 없음, three 없음, node 테스트 가능): 지방 도시(서울 빼고)에서 걸을 때 비,눈이 안 오면 발 앞 포장된 땅(광장, 인도)에서, 또 기온이 ICE_C 도 아래면
// 보는 쪽 ICE_R m 안 얼어붙은 호수,개천(바다는 안 얼음) 위에서 나무 팽이를 돌림. 채찍으로 쳐서 오래 돌리기
// 돌기: 도는 빠르기 w(초당 바퀴)는 바닥 마찰(A_PAVE, 얼음은 A_ICE 로 훨씬 작음)과 공기(B_AIR x w)로 줄어듦. 빠르면(W_C 넘게) 곧게 서서(잠든 팽이) 기울기가 줄고,
//   느려지면 기울기가 (1 - w / W_C) 제곱만큼 빨리 커지다 FALL 도에서 쓰러짐
// 채찍: 한 번에 WHIP x (1 - w / W_MAX) 바퀴 더(빠를수록 덜 붙음, 솜씨 0.85~1.1 배), 맞을 때 기울기 WHIP_WOB x (1 + FAST_WOB x w / W_MAX) 도(빨리 도는 팽이는 채찍이 미끄러져 튐:
//   쉬지 않고 치면 쓰러짐), 이미 WOB_BAD 도 넘게 흔들리는 팽이를 치면 그 반만큼
//   더 흔들림. 맞은 쪽(치는 사람에서 팽이 쪽)으로 PUSH m/s 밀려 미끄러지고(얼음은 덜 멈춤) 기울수록 제자리를 돌며 떠돎. 손이 닿는 REACH m 안에서만 침, COOL_MS 마다
// 끝: 쓰러짐, 바닥 밖으로 미끄러짐(얼음 끝, 포장 끝, 턱), 비,눈, MAX_S 초. 돌린 시간으로 도시마다 가장 오래 돈 기록을 남기고 처음 GOAL_S 초 넘게 돌린 도시면 XP(도시 도장)
// 값은 모두 놀이용 추정(실측 아님)
// saved.top = { cities: { 도시: { s: 가장 오래 돈 초(소수 1자리), t: 처음 GOAL_S 넘긴 시각 또는 0 } }, spins: 돌린 수 }
export const SPIN0 = [12, 16], W_MAX = 22, W_C = 6, A_PAVE = .5, A_ICE = .12, B_AIR = .012, WOB_K = 24, WOB_D = .6, FALL = 25, WHIP = 5, WHIP_WOB = 1.2, FAST_WOB = 2.5, WOB_BAD = 8,
  PUSH = .35, FRIC_PAVE = 1.2, FRIC_ICE = .15, REACH = 3, COOL_MS = 450, ICE_C = -2, ICE_R = 8, GOAL_S = 60, TOP_XP = 10, MAX_S = 300, STEP_S = .05, REST_S = 3, PUT_M = 1.2;
// 팽이 색(돌릴 때마다 하나): 나무, 붉은 띠, 푸른 띠, 노란 띠
export const TOP_COL = [0xc89a64, 0xd2553c, 0x3f7fc0, 0xe2b53a];

export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const unit = (s, k) => (hash(s + '|' + k) % 100000) / 100000;

export function createTops(saved) {
  if (!saved.top || typeof saved.top !== 'object' || Array.isArray(saved.top)) saved.top = {};
  const S = saved.top;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || !Number.isFinite(c.s) || c.s < 0) { delete S.cities[k]; continue; }
    if (!Number.isFinite(c.t)) c.t = 0;
  }
  if (!Number.isInteger(S.spins) || S.spins < 0) S.spins = 0;
  let p = null, n = 0;
  // 돌리기: 놓을 자리 (x, y, z), 바닥 'pave' | 'ice'. 돌려줌 팽이 또는 null(돌고 있음, 도시 아님)
  function spin(city, x, y, z, surf, now) {
    if (!city || p || (surf !== 'pave' && surf !== 'ice')) return null;
    const seed = `${city}|${Math.round(x)}|${Math.round(z)}|${now}`;
    p = { id: n++, city, surf, x, y, z, w: SPIN0[0] + (SPIN0[1] - SPIN0[0]) * unit(seed, 'w'), wob: 1, age: 0, vx: 0, vz: 0, ph: 0, prec: 0, whips: 0, last: -Infinity, seed,
      col: S.spins % TOP_COL.length };
    S.spins++;
    return p;
  }
  function end(why) {
    const b = p, s = Math.round(b.age * 10) / 10, c = S.cities[b.city] ||= { s: 0, t: 0 };
    const rec = s > c.s; if (rec) c.s = s;
    const ev = { type: 'end', p: b, why, s, rec };
    if (s >= GOAL_S && !c.t) { c.t = Date.now(); ev.goal = { first: true, city: b.city, s, n: Object.values(S.cities).filter(v => v.t).length }; }
    p = null;
    return ev;
  }
  // 채찍: 치는 사람 자리 (hx, hz). 돌려줌 { ok, why?, dw }: why 'far' | 'cool' | 'none'
  function whip(hx, hz, now) {
    if (!p) return { ok: false, why: 'none', dw: 0 };
    const dx = p.x - hx, dz = p.z - hz, d = Math.hypot(dx, dz);
    if (d > REACH) return { ok: false, why: 'far', dw: 0 };
    if (now - p.last < COOL_MS) return { ok: false, why: 'cool', dw: 0 };
    p.last = now;
    const q = .85 + .25 * unit(p.seed, 'h' + p.whips), dw = WHIP * Math.max(0, 1 - p.w / W_MAX) * q;
    p.w = Math.min(W_MAX, p.w + dw);
    p.wob += WHIP_WOB * (1 + FAST_WOB * p.w / W_MAX) + (p.wob > WOB_BAD ? p.wob * .5 : 0);
    const ux = d > 1e-6 ? dx / d : 1, uz = d > 1e-6 ? dz / d : 0;
    p.vx += ux * PUSH; p.vz += uz * PUSH; p.whips++;
    return { ok: true, dw };
  }
  // 시간 dt(s) 진행. env = { ok(x, z) -> bool (아직 같은 바닥 위), wet: bool }. 돌려줌 사건 목록: 끝나면 end 하나
  function step(dt, env) {
    if (!p) return [];
    const out = [];
    let left = Math.min(Math.max(dt, 0), 1);
    while (left > 1e-9 && p) {
      const h = Math.min(STEP_S, left); left -= h;
      if (env.wet) { out.push(end('wet')); break; }
      const ice = p.surf === 'ice';
      p.w = Math.max(0, p.w - ((ice ? A_ICE : A_PAVE) + B_AIR * p.w) * h);
      if (p.w > W_C) p.wob = Math.max(0, p.wob - WOB_D * p.wob * h);
      else { const r = 1 - p.w / W_C; p.wob += WOB_K * r * r * h + p.wob * .4 * r * h; }
      // 미끄러짐: 바닥 마찰로 멈춤. 떠돎: 기울수록 큰 원을 그림
      const fr = (ice ? FRIC_ICE : FRIC_PAVE) * h, sp = Math.hypot(p.vx, p.vz);
      if (sp > 0) { const k = Math.max(0, sp - fr) / sp; p.vx *= k; p.vz *= k; }
      p.prec += (2 + p.w * .3) * h;
      const wr = .02 * p.wob, nx = p.x + (p.vx + Math.cos(p.prec) * wr) * h, nz = p.z + (p.vz + Math.sin(p.prec) * wr) * h;
      p.ph += p.w * 2 * Math.PI * h; p.age += h;
      if (!env.ok(nx, nz)) { out.push(end('edge')); break; }
      p.x = nx; p.z = nz;
      if (p.wob >= FALL) out.push(end('fall'));
      else if (p.age >= MAX_S) out.push(end('time'));
    }
    return out;
  }
  // 두고 감(걷지 않음, 도시를 떠남, 멀어짐): 기록 안 함
  function clear() { const had = !!p; p = null; return had; }
  return { spin, whip, step, clear, get top() { return p; }, saved: S };
}

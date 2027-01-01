// 종이배 띄우기 (DOM 없음, three 없음, node 테스트 가능): 지방 도시(서울 빼고) 물가에서 걸을 때 보는 쪽 LAUNCH_R m 안에 물(coverAt 3)이 있으면
// 종이배를 접어 물에 띄움. 배는 물낯(물 칸의 지형 높이: 강,개천은 둑 아래로 깎인 물길, src/korea-stream.js carveStreams)을 따라 흘러감:
//   흐름: 둘레 8 쪽 FLOW_R m 앞 물낯 높이를 재어 가장 많이 내려가는 쪽(지금 가는 쪽으로 조금 더 기욺), 빠르기 = V0 + SLOPE_K x 기울기(V_MAX 까지),
//   한 번 기울기를 탄 배(강,개천)는 평평한 곳(깎인 물길의 고른 물낯)이나 살짝 오목한 곳도 CARRY_K x V0 로 앞으로 지나가 물길 끝 뭍에 닿음(고인 물은 해당 없음),
//   바람(땅 가까이 날씨 바람 x WIND_K: 종이배는 바람을 잘 탐)이 더해지고 TAU 초에 걸쳐 따라감. 물가에 닿으면 물이 열린 가장 가까운 쪽으로 미끄러짐(그 쪽 성분, 적어도 빠르기 BANK_K 배,
//   흐르는 배는 비스듬히 닿을 때만: 가던 쪽과 BANK_COS 넘게 같은 쪽)
// 끝: 앞에 물이 없음(뭍에 닿음), STILL_S 초 동안 거의 멈춤(고인 물에 바람 없음), MAX_S 초, 두고 감. 흘러간 길이(경로 길이)로 도시마다 가장 멀리 간 거리를 남기고,
//   처음 GOAL_M 넘게 간 도시면 XP(도시 도장). 값은 모두 놀이용 추정(실측 아님)
// saved.boat = { cities: { 도시: { d: 가장 먼 길이 m(소수 1자리), t: 처음 GOAL_M 넘긴 시각 또는 0 } }, boats: 띄운 수 }
export const LAUNCH_R = 12, FLOW_R = 5, V0 = 0.35, SLOPE_K = 40, V_MAX = 2, WIND_K = 0.035, TAU = 1.5, BANK_K = 0.6, STILL_V = 0.05, STILL_S = 6, MAX_S = 120,
  GOAL_M = 40, BOAT_XP = 10, COOL_MS = 1500, STEP_S = 0.05, REST_S = 4, CARRY_K = 1.2, BANK_COS = 0.3;
// 종이 색(띄울 때마다 하나)
export const BOAT_COL = [0xfafaf5, 0xffe7a8, 0xbfe3ff, 0xffc9d6, 0xd2f2c4];
const DIRS = [...Array(8)].map((_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);

// 띄울 자리: (x, z)에서 dir 쪽으로 1 m 씩 LAUNCH_R m 까지 처음 물 칸을 찾아, 물 안으로 1.5 m 들어간 자리(그 자리도 물이어야 함). 없으면 null
export function findLaunch(x, z, dir, water) {
  if (water(x, z)) return null;
  for (let s = 1; s <= LAUNCH_R; s++) {
    const px = x + dir[0] * s, pz = z + dir[1] * s;
    if (!water(px, pz)) continue;
    const qx = px + dir[0] * 1.5, qz = pz + dir[1] * 1.5;
    return water(qx, qz) ? { x: qx, z: qz, d: s } : { x: px, z: pz, d: s };
  }
  return null;
}
// 흐름: 가장 많이 내려가는 물 쪽과 그 기울기. env = { water(x, z), surf(x, z) }. hd: 지금 가는 쪽 [dx, dz] 또는 null, fwd: 앞쪽 반(가는 쪽과 90도 안)만 봄
//   (흐르던 배는 물낯의 작은 오목한 곳에 되돌아 빠지지 않음)
export function flowAt(x, z, env, hd = null, fwd = false) {
  const h0 = env.surf(x, z); let best = null, bs = -Infinity;
  for (const d of DIRS) {
    if (fwd && hd && d[0] * hd[0] + d[1] * hd[1] < -1e-6) continue;
    const px = x + d[0] * FLOW_R, pz = z + d[1] * FLOW_R; if (!env.water(px, pz)) continue;
    const sl = (h0 - env.surf(px, pz)) / FLOW_R, sc = sl + (hd ? .004 * (d[0] * hd[0] + d[1] * hd[1]) : 0);
    if (sc > bs) { bs = sc; best = { d, sl }; }
  }
  return best;
}

export function createBoats(saved) {
  if (!saved.boat || typeof saved.boat !== 'object' || Array.isArray(saved.boat)) saved.boat = {};
  const S = saved.boat;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  for (const k of Object.keys(S.cities)) {
    const c = S.cities[k];
    if (!c || !Number.isFinite(c.d) || c.d < 0) { delete S.cities[k]; continue; }
    if (!Number.isFinite(c.t)) c.t = 0;
  }
  if (!Number.isInteger(S.boats) || S.boats < 0) S.boats = 0;
  let b = null, last = -Infinity, n = 0;
  // 띄우기: 띄울 자리 at(findLaunch), 물낯 높이 y, 보는 쪽 dir. 돌려줌 배 또는 null(떠 있음, 쉬는 중, 도시 아님)
  function launch(city, at, y, dir, now) {
    if (!city || !at || b || now - last < COOL_MS) return null;
    last = now;
    b = { id: n++, city, x: at.x, z: at.z, y, x0: at.x, z0: at.z, ux: dir[0] * .3, uz: dir[1] * .3, d: 0, age: 0, still: 0, river: false, yaw: Math.atan2(dir[1], dir[0]), roll: 0, col: S.boats % BOAT_COL.length, bank: 0 };
    S.boats++;
    return b;
  }
  function end(why) {
    const p = b, d = Math.round(p.d * 10) / 10, c = S.cities[p.city] ||= { d: 0, t: 0 };
    const rec = d > c.d; if (rec) c.d = d;
    const ev = { type: 'end', b: p, why, d, rec };
    if (d >= GOAL_M && !c.t) { c.t = Date.now(); ev.goal = { first: true, city: p.city, d, n: Object.values(S.cities).filter(v => v.t).length }; }
    b = null;
    return ev;
  }
  // 시간 dt(s) 진행. env = { water(x, z) -> bool, surf(x, z) -> 물낯 y, wind(x, y, z) -> [wx, wy, wz] }. 돌려줌 사건 목록: 끝나면 end 하나
  function step(dt, env) {
    if (!b) return [];
    const out = [];
    let left = Math.min(Math.max(dt, 0), 1);
    while (left > 1e-9 && b) {
      const h = Math.min(STEP_S, left); left -= h;
      const sp = Math.hypot(b.ux, b.uz), hd = sp > .01 ? [b.ux / sp, b.uz / sp] : null;
      const f = flowAt(b.x, b.z, env, hd, b.river), w = env.wind?.(b.x, b.y, b.z) || [0, 0, 0];
      let fx = 0, fz = 0;
      if (f && f.sl > .0005) { const v = Math.min(V_MAX, V0 + SLOPE_K * f.sl); fx = f.d[0] * v; fz = f.d[1] * v; b.river = true; }
      else { if (hd && b.river) { fx = hd[0] * V0 * CARRY_K; fz = hd[1] * V0 * CARRY_K; } }
      const tx = fx + w[0] * WIND_K, tz = fz + w[2] * WIND_K, k = Math.min(1, h / TAU);
      b.ux += (tx - b.ux) * k; b.uz += (tz - b.uz) * k;
      let nx = b.x + b.ux * h, nz = b.z + b.uz * h;
      if (!env.water(nx, nz)) {
        // 물가: 물이 열린 쪽 중 가던 쪽에 가장 가까운 쪽으로 미끄러짐, 없으면 뭍에 닿음
        const s = Math.hypot(b.ux, b.uz); let bd = null, bc = -2;
        for (const d of DIRS) { if (!env.water(b.x + d[0] * 1.5, b.z + d[1] * 1.5)) continue; const c = s > 1e-6 ? (d[0] * b.ux + d[1] * b.uz) / s : 0; if (c > bc) { bc = c; bd = d; } }
        if (!bd || bc < (b.river ? BANK_COS : -.2)) { out.push(end('aground')); break; }
        const sv = Math.max(bc * s, s * BANK_K); b.ux = bd[0] * sv; b.uz = bd[1] * sv; b.bank++;
        nx = b.x + b.ux * h; nz = b.z + b.uz * h;
        if (!env.water(nx, nz)) { out.push(end('aground')); break; }
      }
      b.d += Math.hypot(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y = env.surf(nx, nz);
      b.age += h;
      const s2 = Math.hypot(b.ux, b.uz);
      if (s2 > .02) b.yaw = Math.atan2(b.uz, b.ux);
      b.roll = Math.sin(b.age * 2.3 + b.id) * .08;
      b.still = s2 < STILL_V ? b.still + h : 0;
      if (b.still >= STILL_S) out.push(end('still'));
      else if (b.age >= MAX_S) out.push(end('time'));
    }
    return out;
  }
  // 두고 감(걷지 않음, 도시를 떠남, 멀어짐): 거리 안 잼
  function clear() { const had = !!b; b = null; return had; }
  return { launch, step, clear, get boat() { return b; }, saved: S };
}

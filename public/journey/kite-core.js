// 연날리기 (DOM 없음, three 없음, node 테스트 가능): 지방 바닷가,호숫가,강변 공원(city-data 이름: 해수욕장,해변,광안리,공원,정원,둔치,호수;
// 국립공원,산 정상 빼고)과 언덕 위 공원(view-data hill) KITE_R 안을 낮(KST DAY_H)에 걸을 때, 비,눈이 아니면 연을 띄울 수 있음.
// 띄우면 연이 RISE_S 초 동안 TOP_H 까지 오르고, 가끔(DIP_EVERY 초 안팎) 바람이 약해짐: DIP_S 초 안에 줄을 당기면(같은 키) 다시 오르고,
// 못 당기면 DROP_H 만큼 내려옴. 높이가 FALL_H 아래면 떨어져 끝. HOLD_S 초를 버티면 도시마다 처음 한 번 도장. 바람,시간은 게임 추정
// saved.kite = { cities: { 도시: 처음 버틴 시각 }, flights: 띄운 수 }
export const KITE_R = 150, DAY_H = [7, 18], TOP_H = 22, RISE_S = 6, DIP_EVERY = [6, 11], DIP_S = 2.5, DROP_H = 7, FALL_H = 4, HOLD_S = 60, LINE_M = 18, KITE_XP = 25;
export const KITE_RE = /해수욕장|해변|광안리|공원|정원|둔치|호수/, KITE_SKIP_RE = /국립공원|산$/;

export function kiteSites(cityData, viewData, toXZ) {
  const out = [];
  for (const c of cityData?.cities || []) for (const [name, , la, lo] of c.spots || []) {
    if (!KITE_RE.test(name) || KITE_SKIP_RE.test(name)) continue;
    const [x, z] = toXZ(la, lo); out.push({ x, z, name, city: c.id });
  }
  for (const [name, kind, la, lo, area] of viewData?.views || []) {
    if (kind !== 'hill' || out.some(s => s.name === name)) continue;
    const [x, z] = toXZ(la, lo); out.push({ x, z, name, city: area });
  }
  return out;
}

// The two wind games share one local list. Reuse the park projected by
// localPlaySites, leaving the museum and woodland meeting points alone.
export function windSitesNear(sites, playSites) {
  let current, local;
  return (city, x, z, radius) => {
    if (city !== current) {
      current = city;
      local = sites.filter(s => s.city === city.id);
      for (const s of playSites(city)) {
        if (s.park && s.name.includes('공원') && !KITE_SKIP_RE.test(s.name)) local.push(s);
      }
    }
    let best = null, limit = radius * radius;
    for (const s of local) {
      const dx = s.x - x, dz = s.z - z, d = dx * dx + dz * dz;
      if (d < limit) { best = s; limit = d; }
    }
    return best;
  };
}

export function createKite(saved, rnd = () => Math.random()) {
  if (!saved.kite || typeof saved.kite !== 'object' || Array.isArray(saved.kite)) saved.kite = {};
  const S = saved.kite;
  if (!S.cities || typeof S.cities !== 'object' || Array.isArray(S.cities)) S.cities = {};
  if (!Number.isInteger(S.flights) || S.flights < 0) S.flights = 0;
  let k = null;
  const nextDip = now => now + (DIP_EVERY[0] + rnd() * (DIP_EVERY[1] - DIP_EVERY[0])) * 1000;
  // 연 높이(m): 오르는 중이면 목표 쪽으로, 바람이 약한 동안은 조금씩 내려감
  function height(now) {
    if (!k) return 0;
    const u = Math.max(0, Math.min(1, (now - k.t0) / (RISE_S * 1000)));
    let h = k.base + (k.goal - k.base) * u;
    if (k.dip && now > k.dip.t) h -= Math.min(1, (now - k.dip.t) / (DIP_S * 1000)) * DROP_H * .4;
    return h;
  }
  function launch(city, now) {
    if (k || !city) return null;
    S.flights++;
    k = { city, start: now, t0: now, base: 1.5, goal: TOP_H, dip: null, nextDip: now + RISE_S * 1000 + 2000, held: false, yaw: rnd() * Math.PI * 2 };
    return k;
  }
  // 줄 당기기: 바람이 약한 동안이면 다시 오름(ok), 아니면 아무 일 없음
  // The lull starts on the wind clock. A delayed rendering frame does
  // not grant a fresh response window, nor can it erase a timely tug.
  function pull(now) {
    if (!k) return null;
    const start = k.nextDip;
    if (now < start || now > start + DIP_S * 1000) return { ok: false };
    k.dip ??= { t: start };
    k.base = height(now);
    k.goal = TOP_H;
    k.t0 = now;
    k.dip = null;
    k.nextDip = nextDip(now);
    return { ok: true };
  }

  function held(at) {
    k.held = true;
    const first = !S.cities[k.city];
    if (first) S.cities[k.city] = at;
    return { type: 'held', kite: k, first, n: Object.keys(S.cities).length };
  }

  // Emit one transition per step for callers that display individual
  // events. Resolve a missed tug at its deadline, never at render time.
  function step(now) {
    if (!k || !Number.isFinite(now)) return null;
    const target = k.start + HOLD_S * 1000;
    const deadline = k.nextDip + DIP_S * 1000;
    if (!k.held && now >= target && target <= deadline) return held(target);
    if (now < k.nextDip) return null;
    const fresh = !k.dip;
    k.dip ??= { t: k.nextDip };
    if (now <= deadline) return fresh ? { type: 'dip', kite: k } : null;
    k.base = height(deadline);
    k.goal = k.base - DROP_H;
    k.t0 = deadline;
    k.dip = null;
    if (k.goal < FALL_H) {
      const fallen = k;
      k = null;
      return { type: 'fall', kite: fallen };
    }
    k.nextDip = nextDip(deadline);
    return { type: 'drop', kite: k };
  }

  // Flush elapsed events before drawing or accepting input. Consecutive
  // misses strictly lower the goal and end the flight in at most two
  // misses with the current constants. A held event must still be paid
  // if the same frame also contains the subsequent fall.
  function advance(now, emit) {
    const flight = k;
    while (flight && flight === k) {
      const event = step(now);
      if (!event) break;
      emit(event, now);
      if (event.type === 'dip') break;
    }
  }
  const land = () => { const f = k; k = null; return f; };
  const cities = () => Object.keys(S.cities);
  return { launch, pull, step, advance, land, height, cities, get kite() { return k; }, saved: S };
}

// 방패연 상자들(연 좌표계: 연 가운데, +z 가 바람 아래쪽): [가로, 높이, 두께, x, y, z, 색 키]
export const KITE_PARTS = [
  [1.0, 1.3, .03, 0, 0, 0, 'body'],
  [.36, .36, .04, 0, .05, 0, 'mark'],
  [.06, .5, .03, -.3, -.9, 0, 'tail'],
  [.06, .5, .03, .3, -.9, 0, 'tail'],
  [.06, .5, .03, -.3, -1.45, 0, 'tail2'],
  [.06, .5, .03, .3, -1.45, 0, 'tail2'],
];
export const KITE_COL = { body: 0xf5f0e6, mark: 0xd94c3d, tail: 0x3f7fd1, tail2: 0xf2b630, line: 0xe5e7eb };

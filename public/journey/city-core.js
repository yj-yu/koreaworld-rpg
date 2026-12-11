// 지방 도시 도착,발견,도장 판정 (DOM 없음, node 테스트 가능)
// data: city-data.js 의 CITY_DATA, toXZ(lat, lon) → [x, z] 미터, saved: 저장된 도장 { cities: {id: 시각}, spots: {id: 시각} }
// step(x, z, now) → { arrive, found, complete }: 도시에 새로 들어왔을 때 arrive(도시), 새로 찾은 발견 found[], 도시 발견을 다 모았을 때 complete
// food(선택): food-data.js 의 FOOD_DATA, 광역시 시장,먹거리 골목. 따로 저장(saved.food)하고 foodFound[], foodComplete 로 알림
export const SPOT_R = { r: 200, s: 300, a: 350, l: 350, p: 350, m: 300, f: 300 };
export const LEAVE_K = 1.3;

export function createCityCore(data, toXZ, saved, food) {
  const S = { cities: {}, spots: {}, ...(saved && typeof saved === 'object' ? saved : {}) };
  if (!S.cities || typeof S.cities !== 'object') S.cities = {};
  if (!S.spots || typeof S.spots !== 'object') S.spots = {};
  if (!S.food || typeof S.food !== 'object') S.food = {};
  const foodOf = new Map((food?.cities || []).map(f => [f.id, f]));
  const cities = data.cities.map(c => {
    const city = { id: c.id, name: c.name, full: c.full };
    city.regions = c.regions.map(([la, lo, rKm]) => { const [x, z] = toXZ(la, lo); return { x, z, rM: rKm * 1e3 }; });
    city.spots = c.spots.map(([name, kind, la, lo]) => { const [x, z] = toXZ(la, lo); return { id: `${c.id}/${name}`, name, kind, x, z, r: SPOT_R[kind] || 300 }; });
    const fd = foodOf.get(c.id);
    city.food = (fd?.spots || []).map(([name, kind, la, lo]) => { const [x, z] = toXZ(la, lo); return { id: `${c.id}/${name}`, name, kind, x, z, r: SPOT_R[kind] || 300, food: 1 }; });
    city.blurb = fd?.blurb || null;
    return city;
  });
  const regions = cities.flatMap(c => c.regions.map(g => ({ ...g, city: c })));
  let cur = null;

  const cityAt = (x, z) => {
    let best = null, bd = Infinity;
    for (const g of regions) { const d = Math.hypot(x - g.x, z - g.z); if (d < bd) { bd = d; best = g; } }
    return best && bd < best.rM ? best.city : null;
  };
  const inside = (c, x, z, k) => c.regions.some(g => Math.hypot(x - g.x, z - g.z) < g.rM * k);
  const progress = c => ({ got: c.spots.filter(s => S.spots[s.id]).length, n: c.spots.length });
  const foodProgress = c => ({ got: c.food.filter(s => S.food[s.id]).length, n: c.food.length });

  function step(x, z, now = Date.now()) {
    const ev = { arrive: null, found: [], complete: null, first: false, foodFound: [], foodComplete: null };
    // 지금 도시 밖(반경 1.3배)으로 나가야 다음 도착을 다시 알림: 경계에서 깜빡이지 않게
    if (cur && !inside(cur, x, z, LEAVE_K)) cur = null;
    const c = cityAt(x, z);
    if (c && c !== cur) {
      cur = c; ev.arrive = c;
      if (!S.cities[c.id]) { S.cities[c.id] = now; ev.first = true; }
    }
    const here = cur;
    if (here) {
      for (const s of here.spots) if (!S.spots[s.id] && Math.hypot(x - s.x, z - s.z) < s.r) { S.spots[s.id] = now; ev.found.push(s); }
      if (ev.found.length && progress(here).got === here.spots.length) ev.complete = here;
      for (const s of here.food) if (!S.food[s.id] && Math.hypot(x - s.x, z - s.z) < s.r) { S.food[s.id] = now; ev.foodFound.push(s); }
      if (ev.foodFound.length && foodProgress(here).got === here.food.length) ev.foodComplete = here;
    }
    return ev;
  }

  // 지금 도시에서 아직 못 찾은 가장 가까운 발견: 도시 발견을 먼저, 다 찾았으면 시장,먹거리
  const nextSpot = (x, z) => {
    if (!cur) return null;
    for (const [list, got] of [[cur.spots, S.spots], [cur.food, S.food]]) {
      let best = null, bd = Infinity;
      for (const s of list) if (!got[s.id]) { const d = Math.hypot(x - s.x, z - s.z); if (d < bd) { bd = d; best = s; } }
      if (best) return { spot: best, d: bd };
    }
    return null;
  };

  return {
    cities, step, nextSpot, progress, foodProgress, cityAt,
    foodCompleteCount: () => cities.filter(c => c.food.length && c.food.every(s => S.food[s.id])).length,
    get current() { return cur; }, get saved() { return S; },
    stampCount: () => cities.filter(c => S.cities[c.id]).length,
    completeCount: () => cities.filter(c => c.spots.every(s => S.spots[s.id])).length,
  };
}

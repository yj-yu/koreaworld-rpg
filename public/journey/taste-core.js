// 맛보기 (DOM 없음, node 테스트 가능): 맛 지도 장소(food-data.js spots) 가까이에서 Shift+T 로 그 고장 요리 한 그릇.
// 요리: 장소 이름에 요리 이름이 들어 있으면 그것(동인동 찜갈비 골목 → 찜갈비), 아니면 그 도시 dishes 를 장소 차례대로 돌려 씀(고정, 무작위 없음).
// 기록: 저장 객체 .taste = { '도시/장소': 처음 맛본 시각 }. XP 는 장소마다 처음 한 번, 그 뒤 다시 맛보기는 기록만(XP 없음).
export const TASTE_R = 150, TASTE_REWARD = { dish: [20, 200], city: [60, 600] };

export const dishOf = (fc, i) => {
  const ds = fc?.dishes || [], name = fc?.spots?.[i]?.[0] || '';
  if (!ds.length) return null;
  return ds.find(d => name.includes(d[0])) || ds[i % ds.length];
};

export function createTasting(saved, food, toXZ, regional = []) {
  if (!saved.taste || typeof saved.taste !== 'object' || Array.isArray(saved.taste)) saved.taste = {};
  const S = saved.taste;
  const spots = (food?.cities || []).flatMap(fc => fc.spots.map(([name, , la, lo], i) => {
    const [x, z] = toXZ(la, lo), [dish, en, icon] = dishOf(fc, i) || [];
    return { id: `${fc.id}/${name}`, city: fc.id, name, x, z, dish, en, icon };
  })).filter(s => s.dish);
  // Only a deliberate tasting counts. The provincial trail never awards
  // pass-through food discovery, nor changes the original six city bonuses.
  for (const [city, name, lat, lon, dish, icon] of regional) {
    const [x, z] = toXZ(lat, lon);
    spots.push({ id: city + '/' + name, city, name, x, z, dish, icon, regional: true });
  }
  // A fixed spot outside the 2R square cannot enter the strict R circle
  // while both coordinates stay within R of this scan, even diagonally.
  // Recheck a lone candidate on every call. For overlaps retain list order.
  let scanX = NaN, scanZ = NaN, candidate = null;
  const near = (x, z) => {
    if (Math.abs(x - scanX) <= TASTE_R && Math.abs(z - scanZ) <= TASTE_R) {
      return candidate && Math.hypot(candidate.x - x, candidate.z - z) < TASTE_R ? candidate : null;
    }
    let b = null, bd = TASTE_R, count = 0;
    candidate = null;
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      const dx = s.x - x;
      if (Math.abs(dx) > 2 * TASTE_R) continue;
      const dz = s.z - z;
      if (Math.abs(dz) > 2 * TASTE_R) continue;
      candidate = s;
      count++;
      if (Math.abs(dx) >= bd || Math.abs(dz) >= bd) continue;
      const d = Math.hypot(dx, dz);
      if (d < bd) { b = s; bd = d; }
    }
    scanX = count < 2 ? x : NaN;
    scanZ = z;
    return b;
  };
  const ofCity = c => spots.filter(s => s.city === c);
  // Count stamps in place. A repeat tasting and an album refresh do not
  // need temporary lists of every known dish.
  function progress() {
    let got = 0;
    for (const s of spots) if (S[s.id]) got++;
    return { got, n: spots.length };
  }
  function taste(s, now = Date.now()) {
    if (!s) return null;
    const first = !S[s.id];
    if (first) S[s.id] = now;
    let cityDone = first, got = 0;
    for (const spot of spots) {
      if (S[spot.id]) got++;
      else if (spot.city === s.city) cityDone = false;
    }
    return { spot: s, first, got, n: spots.length, cityDone };
  }
  // A card needs both the dated log and the nearest untried stop.
  // Keep the source order for equal times and equal distances.
  function journal(x, z, entries = []) {
    let best = null, limit = Infinity, last = -Infinity, ordered = true;
    for (const spot of spots) {
      const time = S[spot.id];
      if (time) {
        if (entries) {
          if (time < last) ordered = false;
          last = time;
          entries.push(spot);
        }
      } else if (x != null && Math.abs(spot.x - x) < limit) {
        const d = Math.hypot(spot.x - x, spot.z - z);
        if (d < limit) { best = spot; limit = d; }
      }
    }
    if (!ordered) entries.sort((a,b) => S[a.id] - S[b.id]);
    return { entries, next: best };
  }
  const log = () => journal().entries;
  // Called only when a card opens. A stamp from passing the market at
  // 300 m is not a tasting. Prefer a different local dish when possible.
  function local(city, x, z) {
    const list = ofCity(city);
    const here = list.find(s => Math.hypot(s.x - x, s.z - z) < TASTE_R);
    let last, next, best = Infinity;
    for (const s of list) {
      if (S[s.id] && (!last || S[s.id] > S[last.id])) last = s;
    }
    const dish = (here || last)?.dish;
    for (const s of list) {
      if (s === here || S[s.id]) continue;
      if (next && next.dish !== dish && s.dish === dish) continue;
      const distance = Math.hypot(s.x - x, s.z - z);
      if (!next || (next.dish === dish && s.dish !== dish) || distance < best) {
        best = distance;
        next = s;
      }
    }
    return { here, last, next };
  }
  const next = (x,z) => journal(x,z,null).next;
  return { spots, near, ofCity, progress, taste, log, next, journal, local, get saved() { return S; } };
}

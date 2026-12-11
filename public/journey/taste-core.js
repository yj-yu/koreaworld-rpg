// 맛보기 (DOM 없음, node 테스트 가능): 맛 지도 장소(food-data.js spots) 가까이에서 Shift+T 로 그 고장 요리 한 그릇.
// 요리: 장소 이름에 요리 이름이 들어 있으면 그것(동인동 찜갈비 골목 → 찜갈비), 아니면 그 도시 dishes 를 장소 차례대로 돌려 씀(고정, 무작위 없음).
// 기록: 저장 객체 .taste = { '도시/장소': 처음 맛본 시각 }. XP 는 장소마다 처음 한 번, 그 뒤 다시 맛보기는 기록만(XP 없음).
export const TASTE_R = 150, TASTE_REWARD = { dish: [20, 200], city: [60, 600] };

export const dishOf = (fc, i) => {
  const ds = fc?.dishes || [], name = fc?.spots?.[i]?.[0] || '';
  if (!ds.length) return null;
  return ds.find(d => name.includes(d[0])) || ds[i % ds.length];
};

export function createTasting(saved, food, toXZ) {
  if (!saved.taste || typeof saved.taste !== 'object' || Array.isArray(saved.taste)) saved.taste = {};
  const S = saved.taste;
  const spots = (food?.cities || []).flatMap(fc => fc.spots.map(([name, , la, lo], i) => {
    const [x, z] = toXZ(la, lo), [dish, en, icon] = dishOf(fc, i) || [];
    return { id: `${fc.id}/${name}`, city: fc.id, name, x, z, dish, en, icon };
  })).filter(s => s.dish);
  const near = (x, z) => {
    let b = null, bd = TASTE_R;
    for (const s of spots) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { b = s; bd = d; } }
    return b;
  };
  const ofCity = c => spots.filter(s => s.city === c);
  const progress = () => ({ got: spots.filter(s => S[s.id]).length, n: spots.length });
  // 한 그릇: { spot, first, got, n, cityDone }
  function taste(s, now = Date.now()) {
    if (!s) return null;
    const first = !S[s.id];
    if (first) S[s.id] = now;
    const cs = ofCity(s.city), cityDone = first && cs.every(t => S[t.id]);
    return { spot: s, first, ...progress(), cityDone };
  }
  // 기록: 맛본 차례(오래된 것부터)
  const log = () => spots.filter(s => S[s.id]).sort((a, b) => S[a.id] - S[b.id]);
  const next = (x, z) => spots.filter(s => !S[s.id]).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] || null;
  return { spots, near, ofCity, progress, taste, log, next, get saved() { return S; } };
}

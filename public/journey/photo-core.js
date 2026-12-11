// 광역시 사진 명소 판정 (DOM 없음, node 테스트 가능)
// data: photo-data.js 의 PHOTO_DATA, toXZ(lat, lon) → [x, z], saved: 도장 저장 객체(.photo 를 씀)
// near(x, z): 명소 NEAR_R 안이면 그 명소(가장 가까운 곳), 아니면 null
// shoot(x, z, photoMode): 사진 모드로 명소 안에 있으면 처음 한 번 도장 { stamped, complete }
// 위치는 근거 정류장 중앙값(추정)이라 반경을 넉넉히 둠
export const NEAR_R = 400;

export function createPhotoCore(data, toXZ, saved) {
  if (!saved.photo || typeof saved.photo !== 'object') saved.photo = {};
  const S = saved.photo;
  const spots = [];
  for (const c of data.cities) for (const [name, kind, la, lo] of c.spots) { const [x, z] = toXZ(la, lo); spots.push({ id: c.id + ':' + name, city: c.id, name, kind, x, z }); }
  const d2 = (s, x, z) => Math.hypot(s.x - x, s.z - z);
  function near(x, z) {
    let b = null, bd = NEAR_R;
    for (const s of spots) { const d = d2(s, x, z); if (d < bd) { bd = d; b = s; } }
    return b;
  }
  const progress = () => ({ got: spots.filter(s => S[s.id]).length, n: spots.length });
  function shoot(x, z, photoMode, now = Date.now()) {
    const s = photoMode && near(x, z);
    if (!s || S[s.id]) return { stamped: null, complete: false };
    S[s.id] = now;
    return { stamped: s, complete: progress().got === spots.length };
  }
  // 아직 도장 없는 명소 중 (x, z)에 가장 가까운 곳
  function next(x, z) {
    let b = null, bd = Infinity;
    for (const s of spots) if (!S[s.id]) { const d = d2(s, x, z); if (d < bd) { bd = d; b = s; } }
    return b;
  }
  return { spots, near, shoot, progress, next, get saved() { return S; } };
}

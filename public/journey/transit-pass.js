// 지역 교통 패스 (DOM 없음, node 테스트 가능)
// 서울 밖 광역시에서 실제로 버스를 타고(traffic.riding: 버스 16 m 안에서 B 키, 서울 정류장은 E 키 기다리기도) 버스와 함께 RIDE_M 이상 움직이면 그 도시 칸에 도장.
// 6개 광역시 가운데 GOAL 곳을 채우면 패스 완성. 저장은 도장과 같은 객체 .pass { 도시 id: [시각, 노선 번호] }
export const PASS_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];
export const GOAL = 5, RIDE_M = 300;

export function createTransitPass(saved, cities = PASS_CITIES) {
  if (!saved.pass || typeof saved.pass !== 'object' || Array.isArray(saved.pass)) saved.pass = {};
  const S = saved.pass;
  let ride = null; // 지금 타고 있는 버스: { city, no, x, z, m }
  const progress = () => { const got = cities.filter(c => S[c]).length; return { got, n: cities.length, goal: GOAL, done: got >= GOAL }; };
  // riding: traffic.riding({lineNo, lineName}) 또는 null, cityId: 지금 있는 도시 id(서울, 도시 밖은 null)
  // 돌려줌: 이번에 찍힌 도장 { city, no, got, n, complete } 또는 null
  function step(x, z, riding, cityId, now = Date.now()) {
    if (!riding || !cities.includes(cityId)) { ride = null; return null; }
    if (!ride || ride.city !== cityId || ride.no !== riding.lineNo) { ride = { city: cityId, no: riding.lineNo || '', x, z, m: 0 }; return null; }
    const d = Math.hypot(x - ride.x, z - ride.z);
    // 순간이동만큼 튀면 거리로 치지 않음
    if (d < 200) ride.m += d;
    ride.x = x; ride.z = z;
    if (S[cityId] || ride.m < RIDE_M) return null;
    const before = progress().done;
    S[cityId] = [now, ride.no];
    const p = progress();
    return { city: cityId, no: ride.no, got: p.got, n: p.n, complete: p.done && !before };
  }
  const items = () => cities.map(c => ({ city: c, got: !!S[c], no: S[c]?.[1] || '' }));
  return { step, progress, items, get riding() { return ride; }, get saved() { return S; } };
}

// 도시 사이 이동 거리 기록 (DOM 없음, node 테스트 가능)
// 자리(ctx) = 지금 있는 도시 id, 서울이면 'seoul', 도시 밖 시골,바다면 null. 다른 자리에 들어설 때마다 앞 자리의 마지막 지점에서 직선 거리를 더함.
// 철도 카드, 운전, 비행은 같은 규칙: 실제 길 거리가 아닌 직선 추정. 5 km 미만은 안 셈(경계 오가기). 검색 순간이동은 출발점을 버려 세지 않는다 (city-discovery.js checkTrip)
// saved.trips = { km, n, at: [x, z, ctx] } (도장과 같은 저장 객체)
export const MIN_LEG_M = 5e3;

export function createTripLog(saved) {
  if (!saved.trips || typeof saved.trips !== 'object' || Array.isArray(saved.trips)) saved.trips = {};
  const T = saved.trips;
  // Recover each field independently. Keep valid totals and unknown fields
  // even when an older log did not contain an anchor or a leg count.
  const point = (x, z, ctx) => Number.isFinite(x) && Number.isFinite(z) && (ctx === null || typeof ctx === 'string');
  if (!Number.isFinite(T.km) || T.km < 0) T.km = 0;
  if (!Number.isSafeInteger(T.n) || T.n < 0) T.n = 0;
  if (!Array.isArray(T.at) || T.at.length !== 3 || !point(...T.at)) T.at = null;
  // 처음 자리: 모듈을 받기 전의 출발점(순간이동 출발점 등)을 줄 수 있음
  function seed(x, z, ctx) { if (!T.at && point(x, z, ctx)) T.at = [x, z, ctx]; }
  // 매 확인: 새 자리에 들어섰으면 다리 하나 { km } 를 돌려줌
  function step(x, z, ctx) {
    if (!ctx || !point(x, z, ctx)) return null;
    if (!T.at) { T.at = [x, z, ctx]; return null; }
    if (T.at[2] === ctx) { T.at[0] = x; T.at[1] = z; return null; }
    const d = Math.hypot(x - T.at[0], z - T.at[1]);
    T.at = [x, z, ctx];
    if (!Number.isFinite(d) || d < MIN_LEG_M) return null;
    T.km = Math.round((T.km + d / 1e3) * 10) / 10; T.n++;
    return { km: d / 1e3 };
  }
  return { seed, step, get km() { return T.km; }, get n() { return T.n; }, get saved() { return T; } };
}

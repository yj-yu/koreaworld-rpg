// 물수제비 (DOM 없음, three 없음, node 테스트 가능): 물가(발밑은 땅, 둘레 NEAR_M 안 8방향 가운데 물 coverAt 3)를 걸을 때
// Shift+K(또는 칸의 단추)를 한 번 누르면 힘 막대가 오르내리고(PERIOD 초에 한 번 왕복), 다시 누르면 돌을 놓음.
// 튄 횟수는 막대 꼭대기에 가까울수록 많고(0~MAX_SKIPS) 작은 운이 더해짐. 비,눈이 오면 물결이 거칠어 하나 덜 튐.
// 자리(도시 id, 서울은 seoul, 그 밖은 elsewhere)마다 최고 기록을 저장, 기록을 새로 세우면 작은 XP. 화면에 놓는 물건 없음(그리기 0)
// saved.skips = { best: { 자리: 최고 횟수 }, throws: 던진 수 }
export const SKIP_KEY = { label: 'Shift+K', code: 'KeyK', shift: true };
export const PERIOD = 1.2, MAX_SKIPS = 12, NEAR_M = [3, 6, 10], WIND_MAX_S = 6, REC_XP = 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 막대 높이(0~1): 오르내리는 삼각 물결, 0 에서 시작해 PERIOD/2 에 꼭대기
export function power(t) {
  const p = (((Number(t) || 0) / PERIOD) % 1 + 1) % 1;
  return p < 0.5 ? p * 2 : 2 - p * 2;
}
// 튄 횟수: 꼭대기 가까이(q 가 1에 가까이) 놓을수록 많음. 낮게 놓으면 '퐁당'(0)
export function skipsFor(pw, rnd = () => Math.random(), rough = 0) {
  const q = clamp(Number(pw) || 0, 0, 1);
  return clamp(Math.floor(q * q * 10 + rnd() * 3) - (rough ? 1 : 0), 0, MAX_SKIPS);
}
// 물가인가: 발밑은 물이 아니고, 둘레(3, 6, 10 m) 8방향 가운데 물이 있음. isWater(x, z) 가 없으면 false
// Search in the original radius and direction order. The cast can
// extend the first wet ray without probing the whole bank again.
const rays = [];
for (const r of NEAR_M) for (let k = 0; k < 8; k++) {
  const angle = k * Math.PI / 4, c = Math.cos(angle), s = Math.sin(angle);
  rays.push(Object.freeze({ dx:c*r, dz:s*r, farX:c*(r+3), farZ:s*(r+3) }));
}
export function waterRay(isWater, x, z) {
  if (typeof isWater !== 'function' || isWater(x, z)) return null;
  for (const ray of rays) if (isWater(x + ray.dx, z + ray.dz)) return ray;
  return null;
}
export function nearWater(isWater, x, z) {
  return !!waterRay(isWater, x, z);
}

export function createSkips(saved, rnd = () => Math.random()) {
  const ok = saved.skips && typeof saved.skips === 'object' && !Array.isArray(saved.skips) && saved.skips.best && typeof saved.skips.best === 'object' && !Array.isArray(saved.skips.best);
  if (!ok) saved.skips = { best: {}, throws: 0 };
  const S = saved.skips;
  if (!Number.isInteger(S.throws) || S.throws < 0) S.throws = 0;
  let wind = null;
  const best = place => (Number.isInteger(S.best[place]) ? S.best[place] : 0);
  // 한 번 누름: 감기 시작 (이미 감고 있으면 놓기). 돌려줌: { wind: true } 또는 throw 결과
  function press(place, now, rough = 0, trace = null) {
    if (wind == null || now - wind > WIND_MAX_S * 1000) { wind = now; return { wind: true }; }
    const t = (now - wind) / 1000; wind = null;
    const pw = power(t), possible = skipsFor(pw, rnd, rough);
    const contacts = trace?.(pw, possible);
    const n = contacts ? contacts.length - 1 : possible;
    const prev = best(place), rec = n > prev;
    S.throws++;
    if (rec) S.best[place] = n;
    const result = { n, pw, prev, rec, best: Math.max(n, prev), place };
    if (contacts) result.contacts = contacts;
    return result;
  }
  const cancel = () => { wind = null; };
  // 지금 감는 중이면 막대 높이(0~1), 아니면 null
  const winding = now => (wind == null || now - wind > WIND_MAX_S * 1000 ? null : power((now - wind) / 1000));
  const places = () => Object.keys(S.best).filter(k => Number.isInteger(S.best[k]) && S.best[k] > 0).map(k => [k, S.best[k]]).sort((a, b) => b[1] - a[1]);
  return { press, cancel, winding, best, places, get throws() { return S.throws; }, saved: S, get windStart() { return wind; } };
}

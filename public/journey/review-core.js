// 여행 돌아보기 (DOM 없음, node 테스트 가능): 도장을 모두 합쳐 REVIEW_GOAL 개 모으면 J 창에 한 장짜리 돌아보기 카드.
// 모두 이 기기 저장 객체(도장 기록)에서만 셈: 다녀온 도시, 기차로 간 거리(역과 역 사이 직선 추정, 이 기능부터 기록), 맛본 음식, 사진 명소, 본 축제,
// 가장 많이 돈 도시, 첫 도장 날짜와 올해(한국 시간) 찍은 도장 수. 네트워크 없음
// 도장 = 도시 도착, 명소 발견, 맛 지도, 사진 명소, 정상 전망, 동네 이야기, 해돋이,해넘이, 철도 역 도장(기념품 선반과 같은 묶음) + 끝낸 동네 영웅
// saved.railKm = { km, n }: 기차 여행(rail-core trip) 한 번마다 출발역과 도착역 사이 직선 거리. saved.review = 카드가 열린 시각
export const REVIEW_GOAL = 50;
export const STAMP_GROUPS = ['cities', 'spots', 'food', 'photo', 'view', 'legend', 'sun', 'rail'];
const HERO_DONE = 3;
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const keys = v => Object.keys(obj(v)).filter(k => obj(v)[k]);
const isTs = v => Number.isFinite(v) && v > 1e12;
const kstYear = t => new Date(t + 9 * 36e5).getUTCFullYear();
const kstDay = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10);

export function stampTotal(saved) {
  let n = 0;
  for (const g of STAMP_GROUPS) n += keys(saved?.[g]).length;
  return n + Object.values(obj(saved?.hero)).filter(v => v >= HERO_DONE).length;
}

export function createRailLog(saved) {
  const r = saved.railKm;
  if (!r || typeof r !== 'object' || !Number.isFinite(r.km) || !Number.isFinite(r.n)) saved.railKm = { km: 0, n: 0 };
  const R = saved.railKm;
  function add(km) {
    if (!(km > 0) || !Number.isFinite(km)) return R;
    R.km = Math.round((R.km + km) * 10) / 10; R.n++;
    return R;
  }
  return { add, get km() { return R.km; }, get n() { return R.n; }, get saved() { return R; } };
}

// 열림(처음 한 번): 도장이 REVIEW_GOAL 개가 되면 saved.review 에 시각을 적고 true
export function unlock(saved, now = Date.now()) {
  if (saved.review || stampTotal(saved) < REVIEW_GOAL) return false;
  saved.review = now; return true;
}

// t = { cityTotal, tasteTotal, photoTotal, fests: [{ id }], perCity: [{ name, n }] }
export function buildReview(saved, t, now = Date.now()) {
  const stamps = stampTotal(saved), ts = [];
  for (const g of STAMP_GROUPS) for (const v of Object.values(obj(saved?.[g]))) if (isTs(v)) ts.push(v);
  const y = kstYear(now), fv = obj(saved?.festv), rk = obj(saved?.railKm);
  let best = null;
  for (const c of t.perCity || []) if (c.n > 0 && (!best || c.n > best.n)) best = c;
  return {
    open: !!saved?.review || stamps >= REVIEW_GOAL, stamps, goal: REVIEW_GOAL, year: y,
    since: ts.length ? kstDay(Math.min(...ts)) : null, thisYear: ts.filter(v => kstYear(v) === y).length,
    cities: { got: keys(saved?.cities).length, n: t.cityTotal },
    rail: { km: Number.isFinite(rk.km) ? rk.km : 0, n: Number.isFinite(rk.n) ? rk.n : 0 },
    taste: { got: keys(saved?.taste).length, n: t.tasteTotal },
    photo: { got: keys(saved?.photo).length, n: t.photoTotal },
    fest: { got: (t.fests || []).filter(f => fv[f.id]).length, n: (t.fests || []).length },
    best,
  };
}

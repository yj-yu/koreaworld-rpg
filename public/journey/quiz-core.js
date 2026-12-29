// 도시 퀴즈 문제 만들기 (DOM 없음, node 테스트 가능). 저장소 데이터에 있는 사실만, 지어낸 사실 없음:
//   prov: 이 도시는 어느 도에 있나 (city-data.js full, 원본 korea-atlas regions 의 시도)
//   pop: 광역시 6곳 가운데 인구 몇 번째 (quiz-data.js, 통계청 장래인구추계 시도편 2022년 값)
//   food: 다음 중 이 도시에 있는 시장, 먹자골목 (food-data.js, 정류장 이름 근거)
//   rail: 이 도시 역에 서는 열차 노선 (rail-data.js lines 의 정차역 목록). 이 도시 역은 이름에 도시 이름이 들어 있고 위치도 이 도시 안인 역만:
//         위치만으로 고르면 광명역이 안양, 진영역이 창원으로 잡히는 것처럼 틀릴 수 있어 이름 근거를 같이 요구. 틀린 보기는 이 도시 역에 서지 않는 노선만
//   tour: 게임 안 도시 투어에 포함된 방문지 (tour-data.js)
import { ROUTES } from './tour-data.js';

export const N_OPT = 3;

// 0..1 난수(기본 Math.random)로 섞기
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickN = (a, n, rnd) => shuffle(a, rnd).slice(0, n);

// Shared by the tour picker and photo album. Read the packed rows directly:
// each fourth field is a stop name. The bilingual catalogue test checks the
// short exclusion list so the client need not index or translate every stop.
const sharedNames = new Set(['자유시장', '남산공원', '중앙공원', '서부공원', '동부시장']);
function tourOptions(row, rnd) {
  const stops = [];
  for (let i = 4; i < row.length; i += 4) if (!sharedNames.has(row[i])) stops.push(i);
  const index = stops[Math.floor(rnd() * stops.length)];
  const wrong = [], start = Math.floor(rnd() * ROUTES.length);
  // Try the same type first. Rare stops can use another type, but still
  // take at most one option from each of two other routes.
  const used = new Set([row[0]]);
  for (let pass = 0; pass < 2; pass++) {
    for (let n = 0; n < ROUTES.length; n++) {
      const other = ROUTES[(start + n) % ROUTES.length];
      if (used.has(other[0])) continue;
      for (let i = 4; i < other.length; i += 4) {
        if ((!pass && other[i - 1] !== row[index - 1]) || sharedNames.has(other[i])) continue;
        wrong.push(other[i]);
        if (wrong.length === N_OPT - 1) return [row[index], wrong];
        used.add(other[0]);
        break;
      }
    }
  }
}

export function createQuizCore({ cities, rail, food, quiz, toXZ }) {
  const inCity = (c, la, lo) => { const [x, z] = toXZ(la, lo); return c.regions.some(([a, b, km]) => { const [cx, cz] = toXZ(a, b); return Math.hypot(cx - x, cz - z) < km * 1e3; }); };
  // 도시는 city-data.js 원본 행(regions 가 [위도, 경도, km]); city-core 의 도시나 id 를 받아도 id 로 원본을 찾음
  const byId = new Map(cities.map(c => [c.id, c])), raw = c => byId.get(typeof c === 'string' ? c : c?.id) || null;
  const provOf = c => (c.id.includes(' ') ? c.full.split(' ')[0] : null);
  const provs = [...new Set(cities.map(provOf).filter(Boolean))];
  const rank = new Map(quiz.metroPop.map(([n], i) => [n, i + 1]));
  const foodBy = new Map(food.cities.map(f => [f.id, f.spots.map(s => s[0])]));
  // SGIS places Cheonan-Asan in Asan. Both city names and arrival circles
  // match the station, so keep it out of Cheonan questions and distractors.
  function namedStations(c) {
    const stations = [];
    if (!c) return stations;
    rail.stations.forEach(([name, lat, lon], i) => {
      if (!name.includes(c.name) || !inCity(c, lat, lon)) return;
      stations.push(i);
    });
    return stations;
  }
  const belongs = (c, i) => rail.stations[i][0] !== '천안아산' || c.id === '충남 아산시';
  function railOf(city) {
    const c = raw(city);
    return namedStations(c).filter(i => belongs(c, i));
  }
  const linesAt = si => rail.lines.filter(L => L[2].includes(si)).map(L => L[1]);

  // 이 도시에서 낼 수 있는 문제 종류
  function kinds(c) {
    c = raw(c); const k = [];
    if (!c) return k;
    if (ROUTES.some(row => row[0] === c.id)) k.push('tour');
    if (provOf(c)) k.push('prov');
    if (rank.has(c.id)) k.push('pop');
    if (foodBy.get(c.id)?.length) k.push('food');
    { const st = railOf(c); if (st.length && st.some(i => linesAt(i).length) && rail.lines.some(L => !st.some(i => L[2].includes(i)))) k.push('rail'); }
    return k;
  }
  // 문제 하나: { city, kind, q(질문 뒷부분), opts, ans(opts 안의 번호), src(근거 한 줄) } 또는 null
  function make(c, rnd = Math.random) {
    c = raw(c); const ks = kinds(c);
    if (!ks.length) return null;
    const kind = ks[Math.floor(rnd() * ks.length)];
    let a, wrong, q, src;
    if (kind === 'tour') {
      [a, wrong] = tourOptions(ROUTES.find(row => row[0] === c.id), rnd);
      q = '이 도시의 게임 속 투어에 포함된 방문지는?'; src = '게임 속 도시 투어 방문지 목록';
    } else if (kind === 'prov') { a = provOf(c); wrong = provs.filter(p => p !== a); q = '어느 도에 있을까요?'; src = '행정구역 (지도 데이터)'; }
    else if (kind === 'pop') {
      const r = rank.get(c.id), all = quiz.metroPop.map((_, i) => i + 1);
      a = `${r}위`; wrong = all.filter(x => x !== r).map(x => `${x}위`);
      q = `광역시 ${quiz.metroPop.length}곳 가운데 인구 순위는?`; src = `통계청 장래인구추계 ${quiz.year}년`;
    } else if (kind === 'food') {
      const mine = foodBy.get(c.id); a = mine[Math.floor(rnd() * mine.length)];
      wrong = [...foodBy].filter(([id]) => id !== c.id).flatMap(([, v]) => v).filter(n => !mine.includes(n));
      q = '다음 중 이 도시에 있는 시장이나 먹자골목은?'; src = '정류장 이름 (공공 버스 정류장 데이터)';
    } else {
      const st = namedStations(c), on = st.filter(i => belongs(c, i) && linesAt(i).length), si = on[Math.floor(rnd() * on.length)], ls = linesAt(si);
      a = ls[Math.floor(rnd() * ls.length)];
      wrong = rail.lines.filter(L => !st.some(i => L[2].includes(i))).map(L => L[1]);
      const sn = rail.stations[si][0]; q = `이 도시 ${sn}${sn.endsWith('역') ? '' : '역'}에 서는 열차 노선은?`; src = '철도 노선 지도 (정차역, 추정)';
    }
    // 21차 비평: 순위 보기가 '1 #1, 2 #3, 3 #2'로 섞여 2를 누르면 3위였다. 순위는 작은 것부터
    const opts = shuffle([a, ...pickN(wrong, N_OPT - 1, rnd)], rnd); if (kind === 'pop') opts.sort((x, y) => parseInt(x) - parseInt(y));
    return { city: c.id, name: c.name, kind, q, opts, ans: opts.indexOf(a), src };
  }
  return { kinds, make, provOf, railOf };
}

// 저장: 도장과 같은 객체 .quiz { 도시 id: 1 맞힘, 0 틀림, -1 넘김 }, .quizOff 1 이면 다시 묻지 않음
export function createQuizLog(saved) {
  if (!saved.quiz || typeof saved.quiz !== 'object' || Array.isArray(saved.quiz)) saved.quiz = {};
  const S = saved.quiz;
  return {
    due: id => !saved.quizOff && !(id in S),
    mark(id, v) { S[id] = v; },
    off() { saved.quizOff = 1; },
    stats: () => { const v = Object.values(S); return { asked: v.filter(x => x >= 0).length, right: v.filter(x => x === 1).length }; },
    get saved() { return S; },
  };
}

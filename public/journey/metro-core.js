// 역 수집가 (DOM 없음, node 테스트 가능): 지방 도시철도(metro-data.js: 부산 1~3호선, 대구 1, 2호선, 광주 1호선, 대전 1호선) 역 출입구
// REACH_M 안에 걸어서 들면 그 역을 모음. 갈아타는 역은 그 역의 모든 노선에 셈. 노선마다 출입구가 있는 역 수가 전체(모을 수 있는 것)
export const REACH_M = 30, CELL = 100;
export const CITY_KO = { busan: '부산', daegu: '대구', gwangju: '광주', daejeon: '대전' };

export function createMetroCollector(data, saved) {
  if (!saved.metro || typeof saved.metro !== 'object' || Array.isArray(saved.metro)) saved.metro = {};
  const S = saved.metro;
  const lines = data.lines.map(([id, city, name], i) => ({ i, id, city, name, st: [] }));
  const stations = data.stations.map(([name, ck, li, ent], i) => {
    const s = { i, id: `${ck}/${name}`, name, ck, city: CITY_KO[ck] || ck, lines: li.map(k => lines[k]), ent: [] };
    for (let k = 0; k + 1 < ent.length; k += 2) s.ent.push([ent[k], ent[k + 1]]);
    for (const l of s.lines) l.st.push(s);
    return s;
  });
  // 출입구 격자(CELL m): 걸을 때마다 둘레 9칸만 봄
  const grid = new Map(), gk = (gx, gz) => gx * 100003 + gz;
  for (const s of stations) for (const [x, z] of s.ent) { const k = gk(Math.floor(x / CELL), Math.floor(z / CELL)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, s]); }
  function at(x, z, r = REACH_M) {
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    let b = null, bd = r;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const [ex, ez, s] of grid.get(gk(gx + dx, gz + dz)) || []) { const d = Math.hypot(ex - x, ez - z); if (d < bd) { bd = d; b = s; } }
    return b;
  }
  const lineProgress = l => { const got = l.st.filter(s => S[s.id]).length; return { got, n: l.st.length, done: got === l.st.length }; };
  const cityLines = city => lines.filter(l => l.city === city);
  const cityDone = city => cityLines(city).every(l => lineProgress(l).done);
  // 돌려줌: null 또는 { station, lines: [{ line, got, n, done(이번에 다 모음) }], cityDone(이번에 그 도시 노선을 모두 다 모음) }
  function step(x, z, now = Date.now()) {
    const s = at(x, z); if (!s || S[s.id]) return null;
    const before = cityDone(s.city);
    S[s.id] = now;
    return { station: s, lines: s.lines.map(l => ({ line: l, ...lineProgress(l) })), cityDone: !before && cityDone(s.city) };
  }
  const progress = () => ({ got: stations.filter(s => S[s.id]).length, n: stations.length, lines: lines.filter(l => lineProgress(l).done).length, nLines: lines.length });
  // 가장 가까운 안 간 역(가장 가까운 출입구 자리)
  function next(x, z) {
    let b = null, bd = Infinity;
    for (const s of stations) { if (S[s.id]) continue; for (const [ex, ez] of s.ent) { const d = Math.hypot(ex - x, ez - z); if (d < bd) { bd = d; b = { station: s, x: ex, z: ez, d }; } } }
    return b;
  }
  return { lines, stations, at, step, lineProgress, cityLines, cityDone, progress, next, get saved() { return S; } };
}

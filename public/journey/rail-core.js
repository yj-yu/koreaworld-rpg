// 지방 철도 여행 카드,철도 여행자 도장 판정 (DOM 없음, node 테스트 가능)
// data: rail-data.js 의 RAIL_DATA(KTX,SRT 역, 노선, 분 단위 추정 시간표), toXZ(lat, lon) → [x, z], saved: 도장 저장 객체(.rail 을 씀)
// trip(출발 x, z, 도착 x, z): 순간이동이 15 km 넘고 도착이 역 800 m 안이면 { line, from, to, min } (같은 노선에서 출발점에 가장 가까운 역)
// stamp(x, z): 역 250 m 안에 처음 오면 그 역 도장, 노선 완성, 전체 완성
export const ARRIVE_R = 800, STAMP_R = 250, JUMP_M = 15e3, FROM_MAX = 40e3;

export function createRailCore(data, toXZ, saved) {
  if (!saved.rail || typeof saved.rail !== 'object') saved.rail = {};
  const S = saved.rail;
  const stations = data.stations.map(([name, la, lo], i) => { const [x, z] = toXZ(la, lo); return { i, name, x, z, lines: [] }; });
  const lines = data.lines.map(([id, name, st]) => ({ id, name, st: st.map(i => stations[i]) }));
  for (const l of lines) for (const s of l.st) s.lines.push(l);
  const d2 = (s, x, z) => Math.hypot(s.x - x, s.z - z);
  const nearest = (x, z, list = stations) => { let b = null, bd = Infinity; for (const s of list) { const d = d2(s, x, z); if (d < bd) { bd = d; b = s; } } return [b, bd]; };

  function trip(fx, fz, tx, tz) {
    if (Math.hypot(tx - fx, tz - fz) < JUMP_M) return null;
    const [b, db] = nearest(tx, tz); if (!b || db > ARRIVE_R) return null;
    let best = null, bd = Infinity;
    for (const l of b.lines) for (const a of l.st) if (a !== b) { const d = d2(a, fx, fz); if (d < bd) { bd = d; best = { l, a }; } }
    if (!best || bd > FROM_MAX) return null;
    return { line: best.l.name, from: best.a.name, to: b.name, min: data.min[best.a.i][b.i] || null };
  }

  const lineProgress = l => ({ got: l.st.filter(s => S[s.name]).length, n: l.st.length });
  const progress = () => ({ got: stations.filter(s => S[s.name]).length, n: stations.length });
  function stamp(x, z, now = Date.now()) {
    const ev = { stamped: [], lines: [], complete: false };
    for (const s of stations) if (!S[s.name] && d2(s, x, z) < STAMP_R) { S[s.name] = now; ev.stamped.push(s); }
    if (!ev.stamped.length) return ev;
    for (const l of lines) if (ev.stamped.some(s => s.lines.includes(l)) && lineProgress(l).got === l.st.length) ev.lines.push(l);
    ev.complete = progress().got === stations.length;
    return ev;
  }
  // 이 노선에서 아직 도장 없는 역 중 (x, z)에 가장 가까운 곳
  const nextOnLine = (l, x, z) => nearest(x, z, l.st.filter(s => !S[s.name]))[0];

  return { stations, lines, trip, stamp, progress, lineProgress, nextOnLine, get saved() { return S; } };
}

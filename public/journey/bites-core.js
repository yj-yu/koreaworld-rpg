// 야시장 밤참 길 (DOM, three 없음, node 테스트 가능): 주말 밤(KST 금,토,일, 그 야시장이 여는 시각) 광역시 야시장에서
// 노점 BITE_N 곳을 차례로 들르는 짧은 길. 다 들르면 그 시장 '밤참 도장'. 미니맵에 점선 길(city-discovery.js)
// 노점 자리: 시장 가운데(night-market.js, 추정)에서 동서남북 약 70 m 를 가장 가까운 골목에 붙임(실제 노점 자리가 아닌 추정, 길은 streamer 도로)
// 먹거리는 흔한 길거리 음식 이름(상호 없음). 걷거나 달려서만 셈(나는 중, 운전 중은 안 셈), 차례대로만
// saved.bites = { 시장 id: 도장 시각 }, saved.biteRun = { id, day(KST 날짜), k(들른 노점 수) }: 날이 바뀌면 처음부터
export const BITE_DOWS = [5, 6, 0], BITE_R = 8, BITE_N = 4, BITE_MIN_GAP = 25, BITE_SNAP = 60;
export const BITES_REWARD = { stall: [15, 0], done: [100, 1000] };
// [아이콘, 먹거리, 동쪽 m, 남쪽 m]: 북 > 동 > 남 > 서 한 바퀴(약 300 m)
export const BITES = {
  'busan-bupyeong': [['🍢', '어묵 꼬치', 0, -70], ['🍜', '비빔당면', 70, 0], ['🥟', '유부 주머니', 0, 70], ['🥞', '씨앗 호떡', -70, 0]],
};
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
export const weekendNight = (open, m, now, dow) => BITE_DOWS.includes(dow) && open(m, now);
export const biteDays = () => BITE_DOWS.map(d => DOW[d]).join(',') + '요일';

// snap(x, z) → { x, z } | null. 노점 하나라도 못 붙이거나 두 노점이 BITE_MIN_GAP 안이면 null(그날은 길 없음)
export function resolveTrail(m, snap) {
  const list = BITES[m.id]; if (!list) return null;
  const pts = [];
  for (const [icon, food, ex, sz] of list) {
    const p = snap(m.x + ex, m.z + sz); if (!p) return null;
    if (pts.some(q => Math.hypot(q.x - p.x, q.z - p.z) < BITE_MIN_GAP)) return null;
    pts.push({ icon, food, x: p.x, z: p.z });
  }
  return pts.length === BITE_N ? { id: m.id, name: m.name, city: m.city, stalls: pts } : null;
}

export function createBites(saved) {
  if (!saved.bites || typeof saved.bites !== 'object' || Array.isArray(saved.bites)) saved.bites = {};
  const S = saved.bites;
  const run = (id, day) => {
    const r = saved.biteRun;
    if (!r || typeof r !== 'object' || r.id !== id || r.day !== day || !Number.isInteger(r.k) || r.k < 0 || r.k > BITE_N) saved.biteRun = { id, day, k: 0 };
    return saved.biteRun;
  };
  // 지금 들를 차례(0..BITE_N-1), 도장이 있으면 null
  const at = (id, day) => (S[id] ? null : run(id, day).k);
  // 걸어서 다음 노점 BITE_R 안: { k(들른 수), stall, next, done }
  function step(trail, day, x, z, now = Date.now()) {
    if (!trail || S[trail.id]) return null;
    const r = run(trail.id, day), s = trail.stalls[r.k];
    if (!s || Math.hypot(s.x - x, s.z - z) > BITE_R) return null;
    r.k++;
    const done = r.k === BITE_N;
    if (done) S[trail.id] = now;
    return { k: r.k, stall: s, next: done ? null : trail.stalls[r.k], done };
  }
  return { at, step, stamped: id => !!S[id], get saved() { return S; } };
}

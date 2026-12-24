// 27차 비평: 서울 밖 장소판(#where)의 지금 동, 읍, 면. public/data/kr-dong-points.json(scripts/build-kr-dong-points.mjs)의
// 동마다 몇 개 대표점 가운데 가장 가까운 점의 동을 쓴다 (경계 근처는 틀릴 수 있는 근사, 건물 대조 약 94%). 서울 밖에 처음 들어설 때만 받는다.
const CELL = 300, MAX = 380; // 단위 약 11 m: 칸 약 3.3 km, 가장 가까운 대표점이 약 4.2 km보다 멀면 동을 모른다고 둔다

export function createDongs(d) {
  const u = Uint8Array.from(atob(d.p), c => c.charCodeAt(0)), p = new Uint16Array(u.buffer), grid = new Map();
  for (let i = 0; i < p.length; i += 3) { const k = (p[i] / CELL | 0) * 4096 + (p[i + 1] / CELL | 0); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  const names = d.names.map(s => { const [si, gu, dong] = s.split('|'); return { sido: d.sido[+si], gu, dong }; });
  return {
    // 위도, 경도의 동. { sido, gu: '전주시 덕진구', dong: '덕진동', place: '덕진동, 덕진구, 전주시, 전북' } 또는 null
    at(lat, lon) {
      const y = (lat - 33) * 1e4, x = (lon - 124) * 8000, gy = y / CELL | 0, gx = x / CELL | 0;
      let bd = MAX * MAX, bi = -1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const j of grid.get((gy + dy) * 4096 + gx + dx) || []) {
        const py = p[j] - y, px = p[j + 1] - x, dd = py * py + px * px; if (dd < bd) { bd = dd; bi = j; }
      }
      if (bi < 0) return null;
      const n = names[p[bi + 2]];
      return n.place ? n : Object.assign(n, { place: [n.dong, ...n.gu.split(' ').reverse(), n.sido].join(', ') });
    },
  };
}

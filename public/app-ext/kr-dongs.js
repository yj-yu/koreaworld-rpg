// 27차 비평: 서울 밖 장소판(#where)의 지금 동, 읍, 면. public/data/kr-dong-points.json(scripts/build-kr-dong-points.mjs)의
// 동마다 몇 개 대표점 가운데 가장 가까운 점의 동을 쓴다 (경계 근처는 틀릴 수 있는 근사, 건물 대조 약 94%). 서울 밖에 처음 들어설 때만 받는다.
const CELL = 300, MAX = 380; // 단위 약 11 m: 칸 약 3.3 km, 가장 가까운 대표점이 약 4.2 km보다 멀면 동을 모른다고 둔다

// Both axes use unsigned 16-bit coordinates. Zero ends each chain, so a
// reference is the point number plus one, not its byte offset.
const SIDE = Math.ceil(65536 / CELL);

export function createDongs(d) {
  const bytes = atob(d.p);
  const p = new Uint16Array(bytes.length / 2);
  for (let i = 0; i < p.length; i++) {
    p[i] = bytes.charCodeAt(2 * i) | bytes.charCodeAt(2 * i + 1) << 8;
  }
  const count = p.length / 3;
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const heads = new Index(SIDE * SIDE), next = new Index(count);
  // Insert backwards to keep source order on equal distances.
  for (let i = count - 1; i >= 0; i--) {
    const key = Math.floor(p[3 * i] / CELL) * SIDE + Math.floor(p[3 * i + 1] / CELL);
    next[i] = heads[key];
    heads[key] = i + 1;
  }
  const names = d.names.slice(), provinces = d.sido;
  return {
    at(lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      const y = (lat - 33) * 1e4, x = (lon - 124) * 8000;
      // MAX exceeds one cell. Near an edge even the second cell away
      // can contain the closest sample. Visit intersecting rows in order.
      const left = Math.max(0, Math.floor((x - MAX) / CELL));
      const right = Math.min(SIDE - 1, Math.floor((x + MAX) / CELL));
      const top = Math.max(0, Math.floor((y - MAX) / CELL));
      const bottom = Math.min(SIDE - 1, Math.floor((y + MAX) / CELL));
      let best = MAX * MAX, id = -1;
      for (let row = top; row <= bottom; row++) {
        for (let key = row * SIDE + left; key <= row * SIDE + right; key++) {
          for (let ref = heads[key]; ref; ref = next[ref - 1]) {
            const i = (ref - 1) * 3;
            const dy = p[i] - y, dx = p[i + 1] - x;
            const distance = dx * dx + dy * dy;
            if (distance < best) { best = distance; id = p[i + 2]; }
          }
        }
      }
      if (id < 0) return null;
      // Only expand administrative labels the player actually visits.
      if (typeof names[id] === 'string') {
        const [si, gu, dong] = names[id].split('|'), sido = provinces[+si];
        const place = [dong, ...gu.split(' ').reverse(), sido].join(', ');
        names[id] = { sido, gu, dong, place };
      }
      return names[id];
    },
  };
}

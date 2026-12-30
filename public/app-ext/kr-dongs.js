// 27차 비평: 서울 밖 장소판(#where)의 지금 동, 읍, 면. public/data/kr-dong-points.json(scripts/build-kr-dong-points.mjs)의
// 동마다 몇 개 대표점 가운데 가장 가까운 점의 동을 쓴다 (경계 근처는 틀릴 수 있는 근사, 건물 대조 약 94%). 서울 밖에 처음 들어설 때만 받는다.
const CELL = 300, MAX = 380; // 단위 약 11 m: 칸 약 3.3 km, 가장 가까운 대표점이 약 4.2 km보다 멀면 동을 모른다고 둔다

// Both axes use unsigned 16-bit coordinates. Zero ends each chain, so a
// reference is the point number plus one, not its byte offset.
const SIDE = Math.ceil(65536 / CELL);

// Store only the occupied span of each latitude row. Long stretches of
// sea and rows outside the country need no cell heads. A row with no
// points has first = SIDE and end = 0, making every search interval empty.
function buildRows(p) {
  const count = p.length / 3;
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const first = new Uint8Array(SIDE).fill(SIDE), end = new Uint8Array(SIDE);
  // Both cell numbers fit one byte. Reuse the link array for their pair
  // until the compact row offsets are known.
  const next = new Index(count);
  for (let i = 0, j = 0; i < p.length; i += 3, j++) {
    const y = Math.floor(p[i] / CELL), x = Math.floor(p[i + 1] / CELL);
    next[j] = (y << 8) | x;
    if (x < first[y]) first[y] = x;
    if (x >= end[y]) end[y] = x + 1;
  }
  // Bias each row by its missing western cells. This can be negative
  // even though all actual array indices are nonnegative.
  const offset = new Int32Array(SIDE);
  let size = 0;
  for (let row = 0; row < SIDE; row++) {
    offset[row] = size - first[row];
    if (end[row]) size += end[row] - first[row];
  }
  const heads = new Index(size);
  // Insert backwards to keep source order on equal distances.
  for (let i = count - 1; i >= 0; i--) {
    const key = offset[next[i] >> 8] + (next[i] & 255);
    next[i] = heads[key];
    heads[key] = i + 1;
  }
  return { first, end, offset, heads, next };
}

function points(encoded) {
  // Use a direct byte decode where available. The file is little endian.
  if (Uint8Array.fromBase64 && new Uint8Array(new Uint16Array([1]).buffer)[0]) {
    return new Uint16Array(Uint8Array.fromBase64(encoded).buffer);
  }
  const bytes = atob(encoded);
  const p = new Uint16Array(bytes.length / 2);
  for (let i = 0; i < p.length; i++) {
    p[i] = bytes.charCodeAt(2 * i) | bytes.charCodeAt(2 * i + 1) << 8;
  }
  return p;
}

export function createDongs(d) {
  const p = points(d.p);
  const { first, end, offset, heads, next } = buildRows(p);

  const names = d.names.slice(), provinces = d.sido;
  return {
    at(lat, lon) {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      const y = (lat - 33) * 1e4, x = (lon - 124) * 8000;
      // MAX exceeds one cell. Near an edge even the second cell away
      // can contain the closest sample. Visit intersecting rows in order.
      const left = Math.floor((x - MAX) / CELL);
      const right = Math.floor((x + MAX) / CELL) + 1;
      const top = Math.max(0, Math.floor((y - MAX) / CELL));
      const bottom = Math.min(SIDE - 1, Math.floor((y + MAX) / CELL));
      let best = MAX * MAX, id = -1;
      for (let row = top; row <= bottom; row++) {
        // Later rows are farther north. A tie preserves the earlier point.
        const north = row * CELL - y;
        if (north >= 0 && north * north >= best) break;
        if (right <= first[row] || left >= end[row]) continue;
        const start = Math.max(first[row], left), stop = Math.min(end[row], right);
        for (let key = offset[row] + start; key < offset[row] + stop; key++) {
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

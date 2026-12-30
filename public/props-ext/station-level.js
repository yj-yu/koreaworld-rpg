// 서울 밖 고가역의 선로를 승강장 길이만큼 평평하게 한다. 고가는 땅의 높낮이를 따라 오르내리는데 승강장은 한 높이라, 비탈에서 승강장 끝이 선로와 어긋났다.
//   실제 역 구내도 거의 수평이다. 높이는 승강장 둘레에서 가장 높은 땅 + CLEAR(추정)이고, 승강장 밖으로는 FALL 기울기로 원래 높이에 이어진다.
//   낮추지는 않는다(땅에 묻히지 않게). 고가의 양 끝에서는 RISE 기울기 안에서만 올려 지상 선로와 이어진 채로 둔다.
export const CLEAR = 7, FALL = .012, RISE = .035, WIDE = 28;
const { abs, atan2, cos, hypot, max, min, sin } = Math;

/** 승강장 줄(rw_ 타일의 p)에서 고가역의 평평한 구간들 [{ x, z, ux, uz, half, y }]. gnd(x, z, 기본값) */
export function stationLevels(rows, gnd) {
  const out = [];
  for (const [pp, , , , up] of rows) {
    if (!up) continue; const n = pp.length / 2, X = i => pp[2 * i] / 10, Z = i => pp[2 * i + 1] / 10; let x = 0, z = 0, a = 0, b = 0, c = 0, y = -Infinity; for (let i = 0; i < n; i++) { x += X(i) / n; z += Z(i) / n; }
    for (let i = 0; i < n; i++) { const dx = X(i) - x, dz = Z(i) - z; a += dx * dx; b += dx * dz; c += dz * dz; y = max(y, gnd(X(i), Z(i), -Infinity)); }
    const t = .5 * atan2(2 * b, a - c), ux = cos(t), uz = sin(t); let half = 0; for (let i = 0; i < n; i++) half = max(half, abs((X(i) - x) * ux + (Z(i) - z) * uz)); if (y > -Infinity) out.push({ x, z, ux, uz, half: half + 6, y: y + CLEAR });
  }
  // 한 역의 승강장들은 같은 높이
  for (const p of out) for (const q of out) if (hypot(p.x - q.x, p.z - q.z) < 120) p.y = q.y = max(p.y, q.y); return out;
}
/** (x, z)에서 선로가 있어야 할 가장 낮은 높이. 어느 역에서도 멀면 -Infinity */
export function levelAt(levels, x, z) {
  let y = -Infinity; for (const l of levels) { const dx = x - l.x, dz = z - l.z; if (abs(dz * l.ux - dx * l.uz) < WIDE) y = max(y, l.y - max(0, abs(dx * l.ux + dz * l.uz) - l.half) * FALL); } return y;
}
/** 고가 구간 S[i..j]([x, z, y, 상태, 거리, ...])의 높이를 고친다 */
export function levelRun(S, i, j, levels) {
  if (!levels.length) return; const d0 = S[i][4], d1 = S[j][4];
  for (let k = i; k <= j; k++) { const s = S[k], y = levelAt(levels, s[0], s[1]); if (y > s[2]) s[2] = min(y, s[2] + RISE * min(s[4] - d0, d1 - s[4])); }
}

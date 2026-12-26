// 월미전망대 GLB의 terrace()와 같은 32각 옹벽과 낮은 난간.
// 북서쪽 진입로는 열어 두고 비탈 아래에서는 옹벽 안으로 들어가지 않게 한다.
export function support(entry) {
  if (!entry?.nearLoaded || !entry.nearGroup?.visible) return [];
  const { x, y, z } = entry.nearGroup.position;
  const parts = [], step = Math.PI / 16, edge = [];
  const point = (r, a) => [x + r * Math.cos(a), z + r * Math.sin(a)];
  function add(pts, bottom, top, walkableRoof = false) {
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    parts.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
      pts, bottom: y + bottom, top: y + top, walkableRoof });
  }
  for (let i = 0; i < 32; ++i) {
    const a = step * i, b = a + step, mid = a + step / 2;
    edge.push(point(9.55, a));
    // Blender의 북쪽이 게임의 -Z다. 실제 난간이 있는 구간만 막는다.
    if (Math.sin(mid) > -.45 && Math.cos(mid) > -.8)
      add([point(9.3, a), point(9.39, a), point(9.39, b), point(9.3, b)], 2, 3.15);
  }
  add(edge, -6, 2, true);
  return parts;
}

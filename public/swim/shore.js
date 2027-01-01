// Nearby bank estimate, in world metres. Keep probes separate from the swimmer's
// cached depth query. Stop each ray at its first bank, even when it is too high.
export function* findBank(x, z, level, climb, waterAt, surfaceAt, yaw) {
  const rays = Array.from({ length: 16 }, (_, i) => ({
    dx: Math.sin(i * Math.PI / 8), dz: -Math.cos(i * Math.PI / 8), active: true,
  }));
  // Nearly flush with a wall, an outward ray hits it immediately. Also
  // follow the two tangents and test the shore one step to the side.
  const sides = Number.isFinite(yaw) ? [-1, 1] : [];
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (let distance = 1; distance <= 12; distance++) {
    for (const ray of rays) {
      if (!ray.active) continue;
      const a = x + distance * ray.dx, b = z + distance * ray.dz;
      const water = waterAt(a, b);
      if (water?.deep) {
        if (!(Math.abs(water.S - level) <= climb)) ray.active = false;
      } else {
        ray.active = false;
        const h = surfaceAt(a, b, level + climb, climb);
        if (Number.isFinite(h) && h >= level - .6 && h <= level + climb) return { x: a, z: b };
      }
      yield;
    }
    for (let i = 0; i < sides.length; i++) {
      if (!sides[i]) continue;
      const a = x + distance * sides[i] * fz, b = z - distance * sides[i] * fx;
      const w = waterAt(a, b);
      if (!w?.deep || !(Math.abs(w.S - level) <= climb)) sides[i] = 0;
      yield;
      if (!sides[i]) continue;
      const u = a + fx * .6, v = b + fz * .6;
      if (!waterAt(u, v)?.deep) {
        const h = surfaceAt(u, v, level + climb, climb);
        if (Number.isFinite(h) && h >= level - .6 && h <= level + climb) return { x: u, z: v };
      }
      yield;
    }
    if (!sides.some(Boolean) && !rays.some(ray => ray.active)) break;
  }
  return null;
}

const hints = [
  '낮은 물가가 북쪽에 있어 보여요',
  '낮은 물가가 북동쪽에 있어 보여요',
  '낮은 물가가 동쪽에 있어 보여요',
  '낮은 물가가 남동쪽에 있어 보여요',
  '낮은 물가가 남쪽에 있어 보여요',
  '낮은 물가가 남서쪽에 있어 보여요',
  '낮은 물가가 서쪽에 있어 보여요',
  '낮은 물가가 북서쪽에 있어 보여요',
];

export function bankGuide(waterAt, surfaceAt, climb, toast) {
  let scan, x, z, level, next = 0;
  function cancel() { scan = null; }
  function update(pos, surface, blocked, now, yaw) {
    if (scan && (Math.hypot(pos.x - x, pos.z - z) > 1 || Math.abs(surface - level) > .5)) cancel();
    if (!scan && blocked && now >= next) {
      x = pos.x; z = pos.z; level = surface;
      scan = findBank(x, z, level, climb, waterAt, surfaceAt, yaw);
    }
    // At most four water samples per frame, even with a long list of meshes.
    for (let i = 0; scan && i < 4; i++) {
      const { done, value } = scan.next();
      if (!done) continue;
      cancel();
      next = now + 8;
      if (!value) toast?.('여기는 높아요. 물가를 따라 다른 곳을 찾아보세요', true);
      else {
        const bearing = Math.atan2(value.x - pos.x, pos.z - value.z);
        toast?.(hints[(Math.round(bearing * 4 / Math.PI) + 8) % 8], true);
      }
    }
  }
  return { update, cancel };
}

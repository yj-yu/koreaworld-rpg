// The ship swings in place between two straight runs. Its four corners
// trace a circle. A distance transform measured between cell centres can
// overstate clearance both at the pivot and at a diagonal edge of the land.
// The rendered cover samples the nearest 10 m pixel, centred on multiples
// of 10 in world coordinates, including on either side of a tile boundary.
export function turnClear(x, z, halfLength, halfWidth, water, step = 10) {
  const half = step / 2;
  const radius = Math.hypot(halfLength, halfWidth);
  const reach = radius + half;
  const i0 = Math.ceil((x - reach) / step), i1 = Math.floor((x + reach) / step);
  const j0 = Math.ceil((z - reach) / step), j1 = Math.floor((z + reach) / step);
  for (let j = j0; j <= j1; j++) {
    const dz = Math.max(0, Math.abs(z - j * step) - half);
    for (let i = i0; i <= i1; i++) {
      const dx = Math.max(0, Math.abs(x - i * step) - half);
      if (dx * dx + dz * dz <= radius * radius && !water(i * step, j * step)) return false;
    }
  }
  return true;
}

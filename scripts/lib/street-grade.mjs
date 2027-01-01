// Ceiling of the terrain around surveyed streets. Main rows: half width, then x, z, height and flat sides along a road
// (1: flat city blocks to the left, 2: to the right, else a hill). Side rows: half width, then x, z, height. Deck rows are
// main rows for the ground below a deck, wide is how far flat blocks follow.
// Beside a road the ground rises gently first, then as steeply as the hills do. An estimate. With hill 0 and a steep slope a
// road through a hill gets walls instead.
const SHOULDER = 5, GENTLE = .12, STEEP = .6, HILL = 10, FLAT = 50;
const { min, max, hypot } = Math;

export function streetCeiling(streets, sides = [], steep = STEEP, hill = HILL, decks = [], wide = FLAT) {
  const segs = [];
  for (const [hw, ...v] of streets) for (let i = 4; i < v.length; i += 4) segs.push([v[i-4], v[i-3], v[i-2], v[i], v[i+1], v[i+2], hw, true, v[i-1]&v[i+3]]);
  for (const [hw, ...v] of decks) for (let i = 4; i < v.length; i += 4) segs.push([v[i-4], v[i-3], v[i-2], v[i], v[i+1], v[i+2], hw, false, v[i-1]&v[i+3]]);
  for (const [hw, ...v] of sides) for (let i = 3; i < v.length; i += 3) segs.push([v[i-3], v[i-2], v[i-1], v[i], v[i+1], v[i+2], hw, false, 0]);
  return (x, z) => {
    let cap = Infinity, own = -Infinity, middle = Infinity;
    for (const [ax, az, ah, bx, bz, bh, hw, main, flat] of segs) {
      const dx = bx-ax, dz = bz-az, t = max(0, min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      const e = hypot(x-ax-t*dx, z-az-t*dz)-hw, d = max(0, e-SHOULDER), h = ah+(bh-ah)*t;
      const near = flat&((z-az)*dx-(x-ax)*dz > 0 ? 2 : 1) ? wide : hill;
      cap = min(cap, h+min(d, near)*GENTLE+max(0, d-near)*steep);
      if (main && e < 0 && e+hw < middle) { middle = e+hw; own = h; }
    }
    return max(cap, own); // a street beside a lower one keeps its own height, the nearest one where they overlap
  };
}

// Embankment: rows as above without the flat sides. The ground stands at least this high.
export function streetFloor(rows, SLOPE = .8) {
  return (x, z) => {
    let floor = -Infinity;
    for (const [hw, ...v] of rows) for (let i = 3; i < v.length; i += 3) {
      const [ax, az, ah, bx, bz, bh] = v.slice(i-3, i+3), dx = bx-ax, dz = bz-az, t = max(0, min(1, ((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      floor = max(floor, ah+(bh-ah)*t-max(0, hypot(x-ax-t*dx, z-az-t*dz)-hw-2)*SLOPE);
    }
    return floor;
  };
}

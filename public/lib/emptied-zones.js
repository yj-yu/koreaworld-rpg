// Redevelopment zones whose people and shops have moved out while the houses still stand: no shop there ever opens, its shutters stay down.
// Jegi 6 (제기6구역, 11000UQ120PS202411014417): official outline (Seoul open data OA-22712, September 2026) in game metres, rounded to 1 m.
// Seen empty and marked for demolition on the road view of Kakao Map, June and July 2026. Plans went through review on 2026-10-15 and no start of
// the demolition is known (looked at on 2027-01-01). Once the houses are gone the zone belongs in data/seoul-sites/sites.json instead.
const ZONES = [
  [[5510, -2248], [5349, -2242], [5334, -2251], [5326, -2265], [5328, -2265], [5313, -2292], [5370, -2358], [5392, -2385], [5428, -2440], [5458, -2422], [5458, -2414], [5460, -2412], [5472, -2392], [5477, -2378], [5481, -2369], [5503, -2332], [5505, -2332], [5510, -2316], [5509, -2315], [5509, -2309], [5511, -2297], [5509, -2270]],
];
const BOXES = ZONES.map(ring => [0, 1].flatMap(k => [Math.min(...ring.map(p => p[k])), Math.max(...ring.map(p => p[k]))]));

export function emptied(x, z) {
  return ZONES.some((ring, n) => {
    const [x0, x1, z0, z1] = BOXES[n];
    if (!(x >= x0 && x <= x1 && z >= z0 && z <= z1)) return false;
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
      if (az > z !== bz > z && x < ax + (bx - ax) * (z - az) / (bz - az)) hit = !hit;
    }
    return hit;
  });
}

/** Whether such a zone reaches into a tile of 500 m */
export const emptiedTile = (tx, tz) => BOXES.some(([x0, x1, z0, z1]) => x1 > tx * 500 && x0 < tx * 500 + 500 && z1 > tz * 500 && z0 < tz * 500 + 500);

/** The same for the key of a shop, "name@x,z" */
export function emptiedKey(id) {
  const at = id ? id.lastIndexOf('@') : -1;
  if (at < 0) return false;
  const [x, z] = id.slice(at + 1).split(',');
  return emptied(+x, +z);
}

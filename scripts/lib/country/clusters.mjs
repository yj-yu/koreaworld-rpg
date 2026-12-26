// Gathers houses into villages: two houses belong together when their middles are less than LINK metres apart.
export const LINK = 48;
const LEAST = 8;    // houses of a village
const MOST = 220;   // more is a town
const WIDE = 420;   // metres from the middle to the last house

export function clusters(houses) {
  const grid = new Map();
  const key = (x, z) => Math.floor(x / LINK) * 100003 + Math.floor(z / LINK);
  houses.forEach((h, i) => {
    const k = key(h.x, h.z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  });
  const parent = houses.map((_, i) => i);
  const root = i => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  houses.forEach((h, i) => {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (const j of grid.get(key(h.x + a * LINK, h.z + b * LINK)) || []) {
          if (j <= i || Math.hypot(houses[j].x - h.x, houses[j].z - h.z) >= LINK) continue;
          const p = root(i);
          const q = root(j);
          // the smaller index leads, so the result does not depend on the order of the links
          if (p !== q) parent[Math.max(p, q)] = Math.min(p, q);
        }
      }
    }
  });
  const groups = new Map();
  houses.forEach((h, i) => {
    const r = root(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(h);
  });
  const out = [];
  for (const list of groups.values()) {
    if (list.length < LEAST || list.length > MOST) continue;
    const x = list.reduce((s, h) => s + h.x, 0) / list.length;
    const z = list.reduce((s, h) => s + h.z, 0) / list.length;
    const r = Math.max(...list.map(h => Math.hypot(h.x - x, h.z - z))) + 10;
    if (r <= WIDE) out.push({ x, z, r, houses: list });
  }
  return out;
}

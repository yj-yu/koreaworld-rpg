// September Roadview: tall crowns by the main gate, smaller ones towards
// Jang-dae. Do not place them on the elevated approach or in shop alleys.
import { sampler, wayIndex } from './park-planting.js';

export function avenue(g, cx, cz) {
  const st = g.streamer, coll = st.collider;
  if (!st.addTrees || !st.roadWaysAround || !coll?.kindAt) return;
  const ways = [...st.roadWaysAround(cx, cz, 155)];
  if (!ways.length) return;
  const margin = wayIndex(ways), trees = [], matrices = [];
  for (const r of ways) {
    if (r.bridge || r.tunnel || r.c > 3 || r.w < 8 || r.pts.length < 2) continue;
    const path = sampler(r.pts);
    for (let d = 9; d < path.len - 7; d += 12) {
      const [u, v, dx, dz] = path.at(d);
      for (const side of [-1, 1]) {
        const offset = side * (r.w / 2 + 4.4), x = u - dz * offset, z = v + dx * offset;
        if (x < 31300 || x >= 33120 || z < 131100 || z > 133950 || Math.hypot(x - cx, z - cz) > 140) continue;
        if (![1, 2, 5].includes(g.coverAt(x, z)) || margin(x, z) < 3 || coll.kindAt(x, z) || coll.hits({ x, z }, 1)) continue;
        if (trees.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 49)) continue;
        const y = g.heightAt(x, z);
        if (!Number.isFinite(y) || g.wadeAt?.(x, z, true) != null) continue;
        const h = (x < 32000 ? 5 : 8) + Math.sin(x + z), a = Math.cos(x) * h, b = Math.sin(x) * h;
        matrices.push(a, 0, -b, 0, 0, h, 0, 0, b, 0, a, 0, x, y, z, 1);
        trees.push([x, z]);
      }
    }
  }
  if (trees.length) return st.addTrees('gink', new Float32Array(matrices), [cx, g.heightAt(cx, cz), cz, 175], 120);
}

// Street trees of 4.19-ro, the cafe street before the April 19 cemetery -> public/data/sailgu-street-trees.json
//   node scripts/streets/sailgu-trees.mjs [--check]
// Kakao Map road view of June 2026, looked at by eye: red pines on both pavements up to the cemetery, then ginkgos, then broadleaves.
// The kinds and where they change are read from it. Each single place is an estimate: one every 9 to 12 m, 1.1 m behind the kerb of the map.
import fs from 'node:fs';
import { buildingsOf } from '../snu-station/build.mjs';
const OUT = new URL('../../public/data/sailgu-street-trees.json', import.meta.url);
// The middle of the carriageway as the map has it, and its width
const LINE = [[2361.8, -8655.9], [2409.9, -8694.5], [2432.9, -8715.2], [2449.6, -8728], [2471.4, -8744.4], [2498.2, -8763.7], [2531.3, -8784.5], [2552, -8798.9], [2606.5, -8832.7], [2646.2, -8857.9], [2714.3, -8902.8], [2745.4, -8923.1], [2767.8, -8939.1], [2781.5, -8944.5], [2807.3, -8952.4], [2840, -8962.5], [2864.2, -8967], [2942.7, -8991.4], [2995, -9007.4], [3071.4, -9030.7]], HALF = 5.9;
const PINE = 2, GINKGO = 0, BROAD = 1, kindAt = x => x < 2722 ? PINE : x < 2872 ? GINKGO : BROAD;
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const sd = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const houses = ['4_-18', '5_-18', '5_-19', '6_-19'].flatMap(k => buildingsOf(k)).map(b => b.pts);
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const wall = (x, z) => { let d = 6; for (const p of houses) { if (Math.abs(p[0] - x) > 90 || Math.abs(p[1] - z) > 90) continue; if (inside(p, x, z)) return 0; for (let i = 0; i < p.length; i += 2) d = Math.min(d, sd(x, z, [p[i], p[i + 1]], [p[(i + 2) % p.length], p[(i + 3) % p.length]])); } return d; };
const rows = [];
for (const side of [-1, 1]) {
  let next = side < 0 ? 3 : 8, run = 0;
  for (let i = 0; i + 1 < LINE.length; i++) {
    const [a, b] = [LINE[i], LINE[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (; next < run + L; next += 9 + 3 * hash(next, side)) {
      const t = next - run, x = a[0] + ux * t - uz * side * (HALF + 1.1), z = a[1] + uz * t + ux * side * (HALF + 1.1), d = wall(x, z);
      if (d > 1.6) rows.push([Math.round(x * 10), Math.round(z * 10), kindAt(x), 3, Math.round(d * 10)]);
    }
    run += L;
  }
}
rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const text = JSON.stringify({ note: 'Street trees of 4.19-ro in Suyu-dong, made by scripts/streets/sailgu-trees.mjs. Kinds read from the road view of June 2026, places are estimates. Five numbers a tree: x and z in decimetres, kind (0 ginkgo, 1 broadleaf, 2 pine), road class, decimetres to the nearest wall.', trees: rows.flat() }) + '\n';
if (process.argv.includes('--check')) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== text) { console.error('public/data/sailgu-street-trees.json is behind: node scripts/streets/sailgu-trees.mjs'); process.exit(1); } } else fs.writeFileSync(OUT, text);
console.log(rows.length, 'trees', [0, 1, 2].map(k => rows.filter(r => r[2] === k).length).join('/'));

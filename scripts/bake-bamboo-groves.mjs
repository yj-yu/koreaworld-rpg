// Bamboo grove of Juknokwon, Damyang. Reads raw/osm/bamboo-groves.json { groves: [{ way, ring: [[lon, lat], ...] }], lines: [{ class, pts }] }
// (OpenStreetMap, ODbL, by way of the Overture land use and transportation themes, release 2026-11) and writes
// public/props/bamboo-groves-data.js, then replaces the circles named NOTE in public/data/landmark-tree-clear.json.
//   grove: the park outline south of NORTH (the satellite view shows gardens and a tiled-house village north of it), EDGE: estimated cut
//   paths: the mapped walks in the grove; widths estimated
// Run: node scripts/bake-bamboo-groves.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { clearCircles, inside, segD } from './lib/clear-circles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/bamboo-groves.json');
const OUT = path.join(ROOT, 'public/props/bamboo-groves-data.js'), CLEAR = path.join(ROOT, 'public/data/landmark-tree-clear.json');
const CHECK = process.argv.includes('--check'), NOTE = '대숲(담양 죽녹원)', NORTH = 35.32935, SKIP = ['damyang-juknokwon-bonghwangnu', 19];
const HALF = { footway: 1.4, path: 1.2, steps: 1.2, track: 1.8, service: 2.4, pedestrian: 1.8, residential: 3 };

if (!fs.existsSync(RAW)) { console.log('[bamboo-groves] raw/osm/bamboo-groves.json missing (skipped)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const hero = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks.find(h => h.id === SKIP[0]);
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], r1 = v => Math.round(v * 10) / 10;
const ring = J.groves[0].ring.slice(0, -1), P = ring.flatMap(([lo, la], i) => {
  const [lo2, la2] = ring[(i + 1) % ring.length], out = la <= NORTH ? [toXZ(la, lo)] : [];
  if (la <= NORTH !== la2 <= NORTH) out.push(toXZ(NORTH, lo + (lo2 - lo) * (NORTH - la) / (la2 - la)));
  return out;
});
const c = [0, 1].map(k => Math.round((Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2)), h = toXZ(hero.lat, hero.lon);
const loc = L => L.flatMap(([x, z]) => [r1(x - c[0]), r1(z - c[1])]);
const paths = [];
for (const l of J.lines) {
  const Q = l.pts.map(([lo, la]) => toXZ(la, lo)), hw = HALF[l.class] || 2; let run = null;
  for (let i = 1; i < Q.length; i++) {
    const [a, b] = [Q[i - 1], Q[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    const hit = Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]).some(([x, z]) => inside(P, x, z));
    if (!hit) { run = null; continue; }
    if (!run) paths.push([hw, run = [a]]);
    run.push(b);
  }
}
const row = ['juknokwon', c, [r1(h[0] - c[0]), r1(h[1] - c[1]), SKIP[1]], loc(P), paths.map(([hw, Q]) => [hw, loc(Q)])];
const circles = clearCircles(P).map(([x, z, r]) => [+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6), Math.round(r), NOTE]);
const text = `// scripts/bake-bamboo-groves.mjs output (do not edit by hand). Outline and walks OSM (ODbL), widths estimated.
// GROVES [id, centre [x, z], bare circle [x, z, r], ring, walks [half width, line]]; rings and lines are [x, z, ...] from the centre (0.1 m)
export const GROVES = ${JSON.stringify([row])};
`;
const T = JSON.parse(fs.readFileSync(CLEAR, 'utf8')), before = JSON.stringify(T);
T.circles = [...T.circles.filter(q => q[3] !== NOTE), ...circles];
const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text && JSON.stringify(T) === before;
const area = Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
console.log(`[bamboo-groves] ${(area / 1e4).toFixed(1)} ha, centre ${c}, ${paths.length} walks, ${circles.length} tree-clear circles`);
if (CHECK) { if (!same) { console.error('[bamboo-groves] out of date'); process.exit(1); } } else { fs.writeFileSync(OUT, text); fs.writeFileSync(CLEAR, JSON.stringify(T, null, 2) + '\n'); }

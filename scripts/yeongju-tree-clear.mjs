// Keeps the woods off the houses of Yeongju: circles along every hall of the places below, in public/data/landmark-tree-clear.json.
// The game keeps trees out of its own building outlines, which these models replace, so pines stood through their roofs.
// Halls and pavilions: the collision outlines and small floors in landmarks-meta.json. Trees between the houses stay. Run after a model of the places changes.
//   node scripts/yeongju-tree-clear.mjs [--check]
import fs from 'node:fs';

const file = name => new URL('../public/data/' + name, import.meta.url), read = name => fs.readFileSync(file(name), 'utf8');
const KX = 88237.38, KZ = 110950, CROWN = 2, NOTE = '영주 관광지 집: ';
const PLACES = ['yeongju-sosuseowon-yard', 'yeongju-seonbichon-outer', 'yeongju-sosu-museum', 'folk-yeongju-museom-houses', 'yeongju-buseoksa-halls'];
const meta = JSON.parse(read('landmarks-meta.json')).meta, marks = JSON.parse(read('world-static.json')).heroLandmarks;

const rows = PLACES.flatMap(id => {
  const m = meta.find(q => q.id === id), l = marks.find(q => q.id === id);
  if (m.ry) throw new Error(id + ' is turned, turn the outlines too');
  return [...m.coll, ...(m.plat ?? []).filter(p => !p.slope)].flatMap(({ pts }, k) => {
    if (pts.length !== 4) return [];
    const [a, b, c] = pts, long = Math.hypot(b[0] - a[0], b[1] - a[1]), wide = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (Math.min(long, wide) < 2.4) return []; // yard walls and posts
    if (k >= m.coll.length && long * wide > 60) return []; // floors of open pavilions, not terraces
    const [u, v] = long > wide ? [a, b] : [b, c], half = Math.min(long, wide) / 2, r = Math.ceil(half + CROWN), len = Math.max(long, wide);
    const x0 = (a[0] + c[0]) / 2, z0 = (a[1] + c[1]) / 2, ux = (v[0] - u[0]) / len, uz = (v[1] - u[1]) / len, reach = Math.max(0, len / 2 - half), n = Math.ceil(2 * reach / (1.5 * r));
    return Array.from({ length: n + 1 }, (_, i) => { const s = n ? reach * (2 * i / n - 1) : 0; return [+(l.lat - (z0 + uz * s) / KZ).toFixed(6), +(l.lon + (x0 + ux * s) / KX).toFixed(6), r, NOTE + id]; });
  });
});
// The walled yards of the academy hold few trees, the pine wood stands outside them: circles over the whole ground inside its edge.
{ const l = marks.find(q => q.id === 'yeongju-sosuseowon-yard'), P = l.exclusionPoly.map(([lat, lon]) => [(lon - l.lon) * KX, (l.lat - lat) * KZ]), R = 11;
  const inside = (x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  for (let z = -90; z <= 90; z += 15) for (let x = -90; x <= 90; x += 15) if (inside(x, z)) rows.push([+(l.lat - z / KZ).toFixed(6), +(l.lon + x / KX).toFixed(6), R, NOTE + l.id]); }
// a circle inside a larger one adds nothing
const at = ([lat, lon]) => [lon * KX, lat * KZ], order = rows.sort((p, q) => q[2] - p[2]), kept = [];
for (const c of order) { const [x, z] = at(c); if (!kept.some(k => { const [p, q] = at(k); return Math.hypot(x - p, z - q) + c[2] <= k[2] + 1; })) kept.push(c); }
const before = read('landmark-tree-clear.json'), data = JSON.parse(before);
data.circles = [...data.circles.filter(c => !String(c[3]).startsWith(NOTE)), ...kept];
const after = JSON.stringify(data, null, 2) + (before.endsWith('\n') ? '\n' : '');
// Other places add their circles behind these, so the check does not mind the order.
const list = text => JSON.parse(text).circles.map(String).sort().join('\n');
if (process.argv.includes('--check')) { if (list(after) !== list(before)) { console.error('run node scripts/yeongju-tree-clear.mjs'); process.exit(1); } }
else fs.writeFileSync(file('landmark-tree-clear.json'), after);
console.log(`[yeongju-tree-clear] ${kept.length} circles`);

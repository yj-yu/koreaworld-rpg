// Tea fields of Boseong (around the Daehan garden, Botjae) and Seogwang, Jeju (around the tea museum).
// Reads raw/osm/tea-fields.json { fields: [{ site, way, ring: [[lon, lat], ...] }], lines: [{ site, class, pts }] } and writes
// public/props/tea-fields-data.js, then replaces the circles named NOTE in public/data/landmark-tree-clear.json.
// Shapes and paths: OpenStreetMap (ODbL, by way of the Overture land use and transportation themes, release 2026-11).
// Direction of the rows: Jeju measured per field against the satellite view (degrees from east towards south; a field not in the table is
//   not tea, null is too small to measure and takes the direction of the nearest field). Boseong: the rows follow the contour lines (worked
//   out at runtime from the terrain).
// Estimated: the woodland strip in BELT, the south end of the Daehan field (CLIP), widths and heights of the hedges, path widths.
// Run: node scripts/bake-tea-fields.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { clearCircles, inside, segD } from './lib/clear-circles.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/tea-fields.json');
const OUT = path.join(ROOT, 'public/props/tea-fields-data.js'), CLEAR = path.join(ROOT, 'public/data/landmark-tree-clear.json');
const CHECK = process.argv.includes('--check'), NOTE = '차밭(보성, 제주 서광)';
const BOSEONG = ['w257727324', 'w612608711', 'w612608709', 'w612608713', 'w491550793', 'w612608712', 'w612608705', 'w491541323', 'w612608704', 'w1066603362'];
const JEJU = {w775984479:null,w775984478:62,w775984480:50,w775984477:58,w775984481:50,w775984482:50,w775984476:60,w775984475:60,w775984474:60,w612617491:162,w612617490:160,w612617485:158,w612617489:160,w612617435:null,w612617484:158,w612617488:160,w612617436:null,w612617483:158,w612617486:68,w612617479:174,w612617437:-1,w612617487:158,w612617439:-1,w612617440:-1,w612617482:158,w612617441:146,w612617458:160,w612617438:44,w612617478:176,w612617442:-1,w612617481:158,w612617444:null,w612617443:null,w612617472:116,w612617461:68,w612617471:116,w612617465:10,w612617460:70,w612617473:112,w612617470:114,w612617474:14,w612617459:70,w612617475:12,w612617463:70,w612617469:96,w612617468:6,w612617457:160,w612617466:10,w612617477:54,w612617462:12,w612617476:56,w612617467:0,w612617464:160,w612617456:84,w612617455:84,w612617452:68,w612617453:84,w612617454:58,w612617445:120,w612617450:28,w612617446:120,w612617447:26,w612617410:166,w612617434:166,w612617428:54,w612617411:168,w612617433:168,w612617367:54,w612617371:144,w612617412:166,w612617431:166,w612617414:168,w612617370:144,w612617369:54,w612617432:66,w612617430:166,w612617409:52,w612617413:166,w612617421:50,w612617423:52,w612617368:54,w612617420:52,w612617429:166,w612617422:52,w612617426:166,w612617366:54,w612617424:164,w612617418:150,w612617427:166,w612617419:54,w612617373:4,w612617372:4,w612617365:54,w612617416:150,w612617402:164,w612617417:150,w612617425:158,w612617415:152,w612617406:140,w612617401:160,w612617400:158,w612617375:4,w612617374:8,w612617403:138,w612617407:138,w612617393:154,w612617399:158,w612617404:140,w612617394:158,w612617398:138,w612617391:154,w612617397:50,w612617396:140,w612617392:158,w612617377:4,w612617376:4,w612617395:56,w612617384:144,w612617389:154,w612617387:160};
const DAEHAN = 'w257727324', CLIP = 34.7158;
// [site, half width m, [lat, lon] ...]
const BELT = [['bo', 9, [34.71760, 127.07915], [34.71735, 127.07910], [34.71700, 127.07907], [34.71660, 127.07898], [34.71610, 127.07880], [34.71578, 127.07845]]];
const HALF = { footway: 1.2, path: 1, steps: 1, track: 1.6, service: 2.2, pedestrian: 1.6, bridleway: 1.2, residential: 3, unclassified: 3, tertiary: 4, secondary: 8, primary: 10 };
const SITES = { bo: { id: 'boseong', row: 2.1, skip: ['tea-boseong-green-tea', 37] }, jj: { id: 'seogwang', row: 1.7, skip: ['tea-jeju-seogwang', 30] } };

if (!fs.existsSync(RAW)) { console.log('[tea-fields] raw/osm/tea-fields.json missing (skipped)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8')), O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const heroes = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], r1 = v => Math.round(v * 10) / 10;
const north = (ring, la) => ring.flatMap(([lo, a], i) => {
  const [lo2, a2] = ring[(i + 1) % ring.length], out = a >= la ? [[lo, a]] : [];
  if (a >= la !== a2 >= la) out.push([lo + (lo2 - lo) * (la - a) / (a2 - a), la]);
  return out;
});
const mean = P => P.reduce(([a, b], [x, z]) => [a + x / P.length, b + z / P.length], [0, 0]);

const rows = [], circles = [];
for (const [key, S] of Object.entries(SITES)) {
  const table = key === 'jj' ? JEJU : Object.fromEntries(BOSEONG.map(w => [w, 'contour']));
  let F = J.fields.filter(f => f.site === key && table[f.way] !== undefined && table[f.way] !== -1).map(f => {
    let ring = f.ring.slice(0, -1);
    if (f.way === DAEHAN) ring = north(ring, CLIP);
    return { ang: table[f.way], P: ring.map(([lo, la]) => toXZ(la, lo)) };
  });
  const known = F.filter(f => f.ang !== null).map(f => [mean(f.P), f.ang]);
  for (const f of F) if (f.ang === null) { const [x, z] = mean(f.P); f.ang = known.reduce((b, k) => { const d = Math.hypot(k[0][0] - x, k[0][1] - z); return d < b[0] ? [d, k[1]] : b; }, [Infinity])[1]; }
  const all = F.flatMap(f => f.P), c = [0, 1].map(k => Math.round((Math.min(...all.map(p => p[k])) + Math.max(...all.map(p => p[k]))) / 2));
  const hero = heroes.find(h => h.id === S.skip[0]), hp = toXZ(hero.lat, hero.lon), loc = P => P.flatMap(([x, z]) => [r1(x - c[0]), r1(z - c[1])]);
  // Path pieces that touch a field, cut to the part near it
  const lines = [...J.lines.filter(l => l.site === key).map(l => ({ hw: HALF[l.class] || 1.2, P: l.pts.map(([lo, la]) => toXZ(la, lo)) })), ...BELT.filter(b => b[0] === key).map(([, hw, ...P]) => ({ hw, P: P.map(p => toXZ(...p)) }))];
  const paths = [];
  for (const l of lines) {
    let run = null;
    for (let i = 1; i < l.P.length; i++) {
      const [a, b] = [l.P[i - 1], l.P[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      const hit = Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]).some(([x, z]) => F.some(f => inside(f.P, x, z) || f.P.some((p, q) => segD(x, z, p, f.P[(q + 1) % f.P.length]) < l.hw)));
      if (!hit) { run = null; continue; }
      if (!run) paths.push([l.hw, run = [a]]);
      run.push(b);
    }
  }
  const belt = lines.filter(l => l.hw === 9);
  for (const f of F) for (const [x, z, r] of clearCircles(f.P, (px, pz) => Math.min(Infinity, ...belt.flatMap(l => l.P.slice(1).map((q, i) => segD(px, pz, l.P[i], q) - 6))))) {
    circles.push([+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6), Math.round(r), NOTE]);
  }
  rows.push([S.id, S.row, c, [r1(hp[0] - c[0]), r1(hp[1] - c[1]), S.skip[1]], F.map(f => [f.ang === 'contour' ? null : f.ang, loc(f.P)]), paths.map(([hw, P]) => [hw, loc(P)])]);
  console.log(`[tea-fields] ${S.id}: ${F.length} fields, ${paths.length} path pieces`);
}
const text = `// scripts/bake-tea-fields.mjs output (do not edit by hand). Shapes and paths OSM (ODbL); direction of the rows measured, the rest estimated.
// TEA [id, row spacing m, centre [x, z], bare circle [x, z, r], fields [direction deg from east to south or null = along the contour lines,
//   ring], paths [half width, line]]; rings and lines are [x, z, ...] from the centre (0.1 m)
export const TEA = ${JSON.stringify(rows)};
`;
const T = JSON.parse(fs.readFileSync(CLEAR, 'utf8')), before = JSON.stringify(T);
T.circles = [...T.circles.filter(c => c[3] !== NOTE), ...circles];
const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text && JSON.stringify(T) === before;
console.log(`[tea-fields] ${circles.length} tree-clear circles, data ${text.length} bytes`);
if (CHECK) { if (!same) { console.error('[tea-fields] out of date'); process.exit(1); } } else {
  fs.writeFileSync(OUT, text);
  fs.writeFileSync(CLEAR, JSON.stringify(T, null, 2) + '\n');
}

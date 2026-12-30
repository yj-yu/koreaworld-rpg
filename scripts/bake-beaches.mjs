// Beaches of Jeju. Reads raw/osm/jeju-beaches.json { sites: [{ name, lat, lon, sand, dry, land, rocks, box }] } in game metres
// (OpenStreetMap, ODbL, by way of the Overture land and water themes, release 2026-12) and writes public/props/beaches-data.js and
// public/props/beach-keep.js (points the concrete sea walls stay away from, the dry sand), then replaces the circles named NOTE in
// public/data/landmark-tree-clear.json.
//   sand: the mapped beach and 24 m of sea bed in front of it, dry: the beach itself, land: the mapped coast round it
//   Lines and colours of Hyeopjae, Hamdeok, Woljeong and Jungmun are corrected from satellite pictures: scripts/lib/beach-outlines.mjs
//   TONE: colour of the sand, sorted by eye from aerial pictures (estimated)
// Run: node scripts/bake-beaches.mjs [--check]. Without the raw file (it is not in the repository) only the corrections are written into the outputs
import fs from 'node:fs';
import path from 'node:path';
import { clearCircles, inside, segD } from './lib/clear-circles.mjs';
import { FIXES, corrected } from './lib/beach-outlines.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/jeju-beaches.json');
const OUT = path.join(ROOT, 'public/props/beaches-data.js'), KEEP = path.join(ROOT, 'public/props/beach-keep.js'), CHECK = process.argv.includes('--check');
const CLEAR = path.join(ROOT, 'public/data/landmark-tree-clear.json'), NOTE = '모래 해변(OSM natural=beach): 숲 나무가 모래 위에 서지 않음. 반경 추정';
// [id, latitude, longitude, sand 0 white 1 tan 2 black, basalt along the shore]
const TONE = [
  ['hyeongje', 33.2104, 126.3136, 1, 0], // an islet of boulders: trees are kept off all of it
  ['hamo', 33.2112, 126.2603, 1, 0], ['sagye', 33.2243, 126.2987, 1, 0], ['hwangwuchi', 33.2382, 126.3193, 2, 0], ['hwasun', 33.2403, 126.3329, 2, 0],
  ['jungmun', 33.245, 126.4104, 1, 0], ['pyoseon', 33.3278, 126.8375, 0, 0], ['hyeopjae', 33.3938, 126.2386, 0, 1], ['sinyang', 33.4353, 126.9239, 1, 0],
  ['gwakji', 33.4509, 126.3054, 0, 1], ['gwangchigi', 33.4548, 126.9266, 2, 0], ['umutgae', 33.4619, 126.9388, 2, 1], ['iho', 33.4975, 126.4521, 2, 0],
  ['udo-coral', 33.5025, 126.9428, 0, 1], ['hagosudong', 33.5137, 126.9583, 0, 1], ['hado', 33.5153, 126.9003, 0, 1], ['sehwa', 33.525, 126.8605, 0, 1],
  ['samyang', 33.5264, 126.5862, 2, 1], ['hamdeok', 33.5433, 126.6701, 0, 1], ['woljeong', 33.5559, 126.7966, 0, 1], ['gimnyeong', 33.5576, 126.7593, 0, 1], ['haengwon', 33.5581, 126.8103, 0, 1],
];
const STEP = 10, SPACE = 28, KEEP_R = 26;

const HAVE = fs.existsSync(RAW), J = HAVE ? JSON.parse(fs.readFileSync(RAW, 'utf8')) : { sites: [] }, O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const r1 = v => Math.round(v * 10) / 10, rows = [], keep = [], dry = [], circles = [];
// Water side and trees of one ring of dry sand
const keepOff = (R, L0) => {
  for (let i = 0; i < R.length; i++) {
    const a = R[i], b = R[(i + 1) % R.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    for (let k = 0; k < n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
      // Only the side that meets the water needs keeping
      if (!L0.some(L => L.some((p, j) => segD(x, z, p, L[(j + 1) % L.length]) < 12) || !inside(L, x, z))) continue;
      if (!keep.some(q => Math.hypot(q[0] - x, q[1] - z) < SPACE)) keep.push([Math.round(x), Math.round(z), KEEP_R]);
    }
  }
};
const clearOf = R => { for (const [x, z, r] of clearCircles(R)) circles.push([+(O.lat - z / O.kz).toFixed(6), +(O.lon + x / O.kx).toFixed(6), Math.round(r), NOTE]); };
for (const s of J.sites) {
  const t = TONE.find(q => Math.hypot(q[1] - s.lat, q[2] - s.lon) < 0.004);
  if (!t) throw Error('no tone for ' + s.name + ' ' + s.lat + ',' + s.lon);
  const c = [Math.round((s.lon - O.lon) * O.kx), Math.round(-(s.lat - O.lat) * O.kz)], loc = L => L.map(R => R.flatMap(([x, z]) => [r1(x - c[0]), r1(z - c[1])]));
  rows.push([t[0], c, t[3], t[4], loc(s.sand), loc(s.land), loc(s.rocks), [s.box[0] - c[0], s.box[1] - c[1], s.box[2] - c[0], s.box[3] - c[1]].map(r1)]);
  dry.push(...s.dry.map(R => R.flat().map(Math.round)));
  for (const R of t[0] === 'hyeongje' ? s.land : s.dry) clearOf(R);
  for (const R of s.dry) keepOff(R, s.land);
}
if (!HAVE) {
  const { BEACHES } = await import('../public/props/beaches-data.js'), K = await import('../public/props/beach-keep.js');
  rows.push(...BEACHES); keep.push(...K.BEACH_KEEP); dry.push(...K.BEACH_SAND); circles.push(...JSON.parse(fs.readFileSync(CLEAR, 'utf8')).circles.filter(q => q[3] === NOTE));
}
rows.forEach((r, i) => { rows[i] = corrected(r); });
// More dry sand than the map has
for (const [id, F] of Object.entries(FIXES)) for (const R of F.dry || []) {
  const r = rows.find(q => q[0] === id), pairs = L => L.reduce((o, v, i) => i % 2 ? o : [...o, [v + r[1][0], L[i + 1] + r[1][1]]], []), P = pairs(R), flat = P.flat().map(Math.round);
  if (dry.some(q => q.join() === flat.join())) continue;
  dry.push(flat); clearOf(P); keepOff(P, r[5].map(pairs));
}
const src = 'scripts/bake-beaches.mjs output (do not edit by hand). Shapes OSM (ODbL); tones estimated, four beaches corrected from Sentinel-2.';
const files = [[OUT, `// ${src}
// BEACHES [id, centre [x, z], sand tone, basalt shore, sand rings, land rings, rock rings, box [x0, z0, x1, z1], { tone: colour of the sand, low: height of each rock ring }]; rings are [x, z, ...] from the centre (0.1 m)
export const BEACHES = [
${rows.map(r => JSON.stringify(r)).join(',\n')},
];
`], [KEEP, `// ${src}
// Water side of the beaches [x, z, radius]: no concrete sea wall there
export const BEACH_KEEP = ${JSON.stringify(keep)};
// The dry sand, rings [x, z, ...]: no car park there (block-yards.js)
export const BEACH_SAND = ${JSON.stringify(dry)};
`]];
const T = JSON.parse(fs.readFileSync(CLEAR, 'utf8')); { const first = T.circles.findIndex(q => q[3] === NOTE), rest = T.circles.filter(q => q[3] !== NOTE); rest.splice(first < 0 ? rest.length : first, 0, ...circles); T.circles = rest; } // in their old place, so other rows do not move
files.push([CLEAR, JSON.stringify(T, null, 2) + '\n']);
console.log(`[beaches] ${rows.length} beaches, ${keep.length} keep points, ${circles.length} tree-clear circles, ${(files[0][1].length / 1024).toFixed(0)} KB`);
for (const [f, text] of files) {
  if (!CHECK) fs.writeFileSync(f, text);
  else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.error('[beaches] out of date: ' + path.basename(f)); process.exit(1); }
}

// Points of the walks on Seoul's hills for public/nature/hill-walks.js -> public/data/nature/hill-walks.json
//   Input: the raw rows of scripts/nature/hill-walks.py (Overture Maps, OpenStreetMap contributors, ODbL), the game's height, cover and building tiles.
//   Decks: the parts of foot ways flagged as bridge or boardwalk, on hills, where the road tiles draw the same way (it keeps the trees off them). The flag of
//   the road tiles is no use here: it covers the whole way when a few metres of it are a bridge. The stairs of World Cup Park belong to big-parks.js.
//   Boardwalks that public/data/road-structures.bin already holds (type 12, floor and rails drawn by the chunk worker) are left out here:
//   hill-walks.js adds planks, steps and middle rails to those. What is left are stretches of 30 m and more.
//   Kept: only what lies above 35 m with wood within 12 m. Pavilions keep their mapped place and direction; most are mapped with one and the same
//   hexagon of 22 m2, so shape and size of those are the mapper's symbol, not a survey. Pavilions the building tiles
//   hold as a closed house go to public/structs/pavilion-lots.js: the chunk worker leaves those houses out, so the open pavilion can stand there.
// Run: python3 scripts/nature/hill-walks.py > raw.json; node scripts/nature/hill-walks.mjs raw.json
import fs from 'node:fs';
import { decodeChunk, decodeTerrainTile } from '../../src/chunk-decode.js';
import { decodeRoadStructures } from '../../public/lib/road-structures.js';
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), DIR = 'public/chunks/', T = new Map();
const { floor, round, min, max, hypot, abs, atan2, sqrt } = Math;
const get = (f, dec) => { if (!T.has(f)) { const u = fs.existsSync(DIR + f) && fs.readFileSync(DIR + f); T.set(f, u ? dec(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)) : null); } return T.get(f); };
const cellOf = (x, z) => { const t = get(`height_${floor(x / 1000)}_${floor(z / 1000)}.bin`, decodeTerrainTile); if (!t) return [0, 3]; const i = min(t.n - 1, max(0, round((x - t.x0) / t.cell))), j = min(t.n - 1, max(0, round((z - t.z0) / t.cell))); return [t.heights[j * t.n + i], t.cover[j * t.n + i]]; };
const hill = ([x, z]) => cellOf(x, z)[0] > 35 && [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].some(([a, b]) => cellOf(x + a, z + b)[1] % 6 === 1);
const house = ([x, z]) => (get(`c_${floor(x / 500)}_${floor(z / 500)}.bin`, decodeChunk)?.buildings || []).find(b => { const n = b.pts.length / 2; let a = 0, c = 0; for (let i = 0; i < n; i++) { a += b.pts[i * 2] / n; c += b.pts[i * 2 + 1] / n; } return hypot(a - x, c - z) < 2.5; });
const clean = s => s.replace(/\s*-?\s*\(?(부적합|적합)\)?/, '').split(' / ')[0].trim();
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
const drawn = (x, z) => { const c = get(`c_${floor(x / 500)}_${floor(z / 500)}.bin`, decodeChunk); return !!c?.roads.some(r => { if (r.c !== 7) return false; for (let i = 2; i < r.pts.length; i += 2) if (segD(x, z, [r.pts[i - 2], r.pts[i - 1]], [r.pts[i], r.pts[i + 1]]) < 1.2) return true; return false; }); };
const boards = new Map(), cellK = (x, z) => floor(x / 20) * 65536 + floor(z / 20); // boardwalks of the road structures, a point each metre
{
  const u = fs.readFileSync('public/data/road-structures.bin'), v = new DataView(decodeRoadStructures(u.buffer.slice(u.byteOffset, u.byteOffset + u.length))); let o = 8;
  for (let i = 0, n = v.getUint32(4, true); i < n; i++) {
    const type = v.getUint8(o), m = v.getUint16(o + 2, true), P = []; o += 4; for (let j = 0; j < m; j++, o += 10) P.push([v.getInt32(o, true) / 10, v.getInt32(o + 4, true) / 10]); if (type !== 12) continue;
    P.forEach((b, j) => { const a = P[max(0, j - 1)], l = hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= l; d++) { const q = [a[0] + (b[0] - a[0]) * d / (l || 1), a[1] + (b[1] - a[1]) * d / (l || 1)], k = cellK(...q); boards.get(k)?.push(q) || boards.set(k, [q]); } });
  }
}
const built = ([x, z]) => { let r = 9, best = null; for (let a = -20; a < 21; a += 20) for (let b = -20; b < 21; b += 20) for (const q of boards.get(cellK(x + a, z + b)) || []) { const d = hypot(q[0] - x, q[1] - z); if (d < r) { r = d; best = q; } } return [r, best]; };
const decks = [], kept = []; let metres = 0;
for (const [cls, name, L, cuts] of raw.decks) {
  if (/출렁|육교|횡단/.test(name)) continue; const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const len = S.at(-1);
  for (const [f, t] of cuts) {
    const a = f * len, b = t * len, at = s => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const u = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * u, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * u]; }, P = [at(a)]; if (b - a < 4) continue;
    S.forEach((s, i) => { if (s > a + .3 && s < b - .3) P.push(L[i]); }); P.push(at(b)); const Q = []; for (let s = a + 1; s < b; s += 4) Q.push(at(s));
    const share = f => Q.filter(f).length / Q.length, ok = p => { const [h, c] = cellOf(...p); return h > 25 && (c === 2 || [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].some(([u, v]) => cellOf(p[0] + u, p[1] + v)[1] % 6 === 1)); };
    if (P[0][0] > -8760 && P[0][0] < -7560 && P[0][1] > -1250 && P[0][1] < 130 || share(ok) < .6 || share(p => drawn(...p)) < .8 || share(p => kept.some(k => k[4] !== L && min(k[0][0], k[1][0]) < p[0] + 2 && max(k[0][0], k[1][0]) > p[0] - 2 && segD(...p, k[0], k[1]) < 1.6)) > .4) continue;
    for (let i = 1; i < P.length; i++) kept.push([P[i - 1], P[i], 0, 0, L]); 
    const free = []; for (let s = a; s <= b; s += 1) if (built(at(s))[0] > 2.5) { if (free.at(-1)?.[1] > s - 1.5) free.at(-1)[1] = s; else free.push([s, s]); }
    for (const [u, w] of free) { if (w - u < 30) continue; const M = []; S.forEach((s, i) => { if (s > u + .3 && s < w - .3) M.push(L[i]); }); const [c, q] = built(at(u)), [d, e] = built(at(w)); M.unshift(c < 5 ? q : at(u)); M.push(d < 5 ? e : at(w)); put(M); metres += w - u; }
  }
  function put(P) {
    const I = P.map(p => p.map(v => round(v * 10))); decks.push([cls === 'steps' ? 1 : 0, ...I.flatMap((p, i) => i ? [p[0] - I[i - 1][0], p[1] - I[i - 1][1]] : p)]);
  }
}
const pav = [], lots = [], spring = [], view = [], board = [], guide = [], bench = [];
for (const [cls, name, p, L] of raw.pavilions) {
  if (!hill(p) || /대피소|화장실|세족|초소|망북루|관어정/.test(name)) continue;
  let a = 0, far = 0; L.forEach((q, i) => { const o = L[(i + 1) % L.length]; a += q[0] * o[1] - o[0] * q[1]; const d = hypot(q[0] - p[0], q[1] - p[1]); if (d > far) far = d; }); a = abs(a / 2);
  const top = name === '남산팔각정', n = L.length === 4 ? 4 : top || L.length > 7 || a > 60 && cls !== 'roof' ? 8 : 6, named = /정$|정자|팔각|약수|마루|쉼터/.test(name);
  if (a < 5 || a > 170 || cls === 'roof' && !named && (n !== 4 || a > 45)) continue;
  // a rectangle keeps both half sides, the others the radius of an even polygon of the same area
  const e = i => [L[(i + 1) % 4][0] - L[i][0], L[(i + 1) % 4][1] - L[i][1]], hx = n === 4 ? hypot(...e(0)) / 2 : top ? 6.6 : sqrt(2 * a / n / Math.sin(2 * Math.PI / n)), hz = n === 4 ? hypot(...e(1)) / 2 : 0;
  const yaw = n === 4 ? atan2(-e(0)[1], e(0)[0]) : atan2(L[0][0] - p[0], L[0][1] - p[1]), label = /^(.{1,4}정|성곽마루)$/.test(name) && !/^(정자|.*팔각정)$/.test(name) ? name : top ? '팔각정' : '';
  pav.push([...p, n, round(hx * 10), round(hz * 10), round(yaw * 100), cls === 'roof' ? 1 : 0, label]); if (house(p)) lots.push(...p.map(round));
}
// Houses of the building tiles that stand across or upon a mapped boardwalk, where the satellite picture of 2026-12 shows wood, bare ground or a deck and no roof.
//   Decks and lookouts mapped as buildings: Eungbongsan slope, the photo island on the Namsan stairs. Torn down: the flats on Inwangsan, 17.5 m high in the tiles,
//   with the rest of their row (a park since). The rest are small shelters or closed boxes on the Namsan and Ansan walks.
//   Left alone, the picture is too dark or the crowns are closed: -457,-3011; -3325,-1360.
const ACROSS = [3539, 1544, 881, 1462, 1039, 1911, 1258, 1807, -2530, -1390, -1982, -299, -1383, -1812, -1376, -1781, -1348, -1763, -1310, -1747, -1330, -1729, -1398, -1758, -1323, -1784, -1268, -1788, -1254, -1768, -1283, -1733, -1296, -1727, -1245, -1752];
// Not on a hill: the low boat house in the river at Ichon, a house in the skate yard and two huts on the event square of Ttukseom, none of them in the satellite picture as drawn
const RIVER = [-7080, 2447, -7067, 2450, -6746, 2531, -802, 5503, 8271, 4075, 8118, 4098, 8075, 4203];
const seen = (L, p, r) => L.some(q => hypot(q[0] - p[0], q[1] - p[1]) < r);
for (const [cls, name, p, tag] of raw.points) {
  if (!hill(p) || house(p)) continue;
  if (cls === 'drinking_water') { if (/세족/.test(name) || seen(spring, p, 6)) continue; const s = /약수|샘/.test(name); spring.push([...p, s ? 1 : 0, s ? clean(name).replace('백얌', '백암').replace(/약수$/, '약수터') : '']); }
  else if (cls === 'viewpoint') { if (/바위|신선대|다리|동작대/.test(name) || seen(view, p, 25)) continue; view.push([...p, Number.isFinite(parseFloat(tag)) && !/^0-360/.test(tag) ? round(tag.includes('-') ? (parseFloat(tag) + parseFloat(tag.split('-')[1])) / 2 : parseFloat(tag)) : -1]); }
  else if (cls === 'information') { if (/map|board/.test(tag) && !seen(board, p, 12)) board.push(p); else if (tag === 'guidepost') guide.push(p); }
  else if (cls === 'bench') bench.push([...p, tag === 'no' ? 0 : 1]);
}
const by = (a, b) => a[0] - b[0] || a[1] - b[1]; for (const L of [pav, spring, view, board, guide, bench]) L.sort(by);
const LOTS_JS = () => `// Written by scripts/nature/hill-walks.mjs. Rest pavilions of Seoul's hills that the building tiles hold as closed houses 3.5 to 9.5 m high
//   (OpenStreetMap contributors, ODbL). The chunk worker leaves these houses out, public/nature/hill-walks.js builds the open pavilion there. The first ${RIVER.length / 2} pairs stand in the river parks, the last ${ACROSS.length / 2} pairs are houses across boardwalks that
//   the satellite picture does not show (list and reasons in that script).
const LOTS = [${[...RIVER, ...lots, ...ACROSS].join()}], C = new Map(), key = (x, z) => Math.floor(x / 500) * 4096 + Math.floor(z / 500);
for (let i = 0; i < LOTS.length; i += 2) { const k = key(LOTS[i], LOTS[i + 1]); C.get(k)?.push(LOTS[i], LOTS[i + 1]) || C.set(k, [LOTS[i], LOTS[i + 1]]); }
// buildings of one chunk: the slot stays (building tables go by position), the footprint shrinks to nothing
export function clearPavilions(buildings, veto) {
  for (let i = 0; i < buildings.length; i++) {
    const p = buildings[i].pts, n = p.length / 2; if (n < 4 || n > 20) continue; let x = 0, z = 0; for (let j = 0; j < n; j++) { x += p[j * 2] / n; z += p[j * 2 + 1] / n; }
    const L = C.get(key(x, z)); if (L) for (let j = 0; j < L.length; j += 2) if (Math.abs(L[j] - x) < 3 && Math.abs(L[j + 1] - z) < 3) { veto.push(i); buildings[i] = { ...buildings[i], pts: p.slice(0, 2) }; break; }
  }
}
`;
const out = JSON.stringify({ source: `Overture Maps buildings and base infrastructure ${raw.release} (OpenStreetMap contributors, ODbL 1.0)`, note: 'metres x, z. pav: sides, half size or radius dm, half depth dm, direction 1/100 rad, open roof, name; spring: 1 named spring 0 tap; view: heading or -1; bench: backrest; decks: 1 stairs, first point and steps to the next in dm', decks, pav, spring, view, board, guide: guide.flat().map(round), bench: bench.flatMap(b => b.map(round)) });
fs.writeFileSync('public/data/nature/hill-walks.json', out);
fs.writeFileSync('public/structs/pavilion-lots.js', LOTS_JS());
console.log('hill-walks.json', out.length, 'B;', decks.length, 'decks,', round(metres), 'm;', pav.length, 'pavilions,', lots.length / 2, 'of them houses in the tiles,', spring.length, 'springs and taps,', view.length, 'viewpoints,', board.length, 'boards,', guide.length, 'guide posts,', bench.length, 'benches');

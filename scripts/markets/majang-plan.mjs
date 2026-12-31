// Where the shop fronts of Majang meat market stand: writes public/markets/majang-plan.js.   node scripts/markets/majang-plan.mjs [--check]
//   KINDS is what stands along the three covered lanes, one letter for four metres, read by eye from Kakao Map road view of July 2026, taken every ten metres
//   under the roof (nothing of the pictures is stored). Between two pictures the letter is a guess (추정). The walls come from the city tiles.
//   S tall slanted case, C low curved case, E the same case empty and dark, W table for cutting, G glazed workshop, P dark passage, H shutter, D door of a cold
//   room, R stairs up to a grill restaurant, B restaurant with a dark front, M parked scooters and hand trucks, '.' nothing (a street or a yard)
import fs from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';
import { LANES, CROSSINGS } from '../../public/props-ext/market-lanes.js';
const KINDS = {                         // left and right of somebody who walks along the line of market-lanes.js; m: signs with cattle and pigs over the shops
  'majang-w': { L: 'CCSSSPSSSE....HSCDPSCSPSGSSSSHESWDCPGGGC....', R: 'GEPSSSSSES....WSSESSSWDHSWWSSGCSSSWPHCES....' },
  'majang-e': { L: '..PPHHWGGWWGPPWCCCGPPGGSSSC', R: '...CWWPWGCWCSWCGWWPPPCPCSS.' },
  'majang-ns': { L: 'CCCPWPSCCCWGSSGGCSS..CWDWWCWHWCDCWWMMMMM..SPGCCSPGGPSBBGGWS...HHDSCG', R: '...SSGRSBBBP SSSCPSSSRWWCC..HWWWCGGWSSGSSSWSSS....PWPBBSHCESSHPGGGGGG'.replace(' ', ''), mural: [84, 146] },
};
const HALF = 2, OUT = 4.9, FAR = 5.9, SHED = 1.1;      // metres: half a front, where a front stands on its own when the map has no wall there, how far off a wall still is its wall
const root = new URL('../../', import.meta.url), man = JSON.parse(fs.readFileSync(new URL('public/chunks/manifest.json', root))), houses = [], roads = [];
for (const k of ['10_-1', '11_-1']) { const b = fs.readFileSync(new URL('public/chunks/' + man.chunks[k.replace('_', ',')].file, root)), c = decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); houses.push(...c.buildings); roads.push(...c.roads); }
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const off = (x, z, P) => { let m = Infinity; for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z)); } return m; };
const around = houses.filter(b => b.pts[0] > 5200 && b.pts[0] < 5720 && b.pts[1] > -520), box = around.map(b => { let q = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < b.pts.length; i += 2) q = [Math.min(q[0], b.pts[i]), Math.max(q[1], b.pts[i]), Math.min(q[2], b.pts[i + 1]), Math.max(q[3], b.pts[i + 1])]; return q; }), lanes = LANES.filter(l => KINDS[l.id]), rows = [];
const at = (line, s) => { for (let i = 1; ; i++) { const [a, b] = [line[i - 1], line[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L || i === line.length - 1) return { x: a[0] + (b[0] - a[0]) * s / L, z: a[1] + (b[1] - a[1]) * s / L, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], left: L - s, last: i === line.length - 1 }; s -= L; } };
// streets that cross: road pieces that do not run along a covered lane
const cross = roads.filter(r => { let n = 0, on = 0; for (let i = 0; i < r.pts.length; i += 2, n++) if (LANES.some(l => l.id.startsWith('majang') && off(r.pts[i], r.pts[i + 1], l.line.flat()) < 2.5)) on++; return r.c < 8 && on < n * .6; });
for (const l of lanes) for (const [side, sd] of [['L', -1], ['R', 1]]) [...KINDS[l.id][side]].forEach((kind, i) => {
  if (kind === '.') return; const s = i * 4 + 2, q = at(l.line, s); if (q.left < 1 && q.last) return; const near = around.filter((_, k) => box[k][0] < q.x + 16 && box[k][1] > q.x - 16 && box[k][2] < q.z + 16 && box[k][3] > q.z - 16);
  const n = [-q.u[1] * sd, q.u[0] * sd], spot = (a, d) => [q.x + q.u[0] * a + n[0] * d, q.z + q.u[1] * a + n[1] * d], D = [];
  for (let a = -HALF + .2; a < HALF; a += .4) { let d = 1; while (d < 12 && !near.some(b => inside(...spot(a, d), b.pts))) d += .05; D.push(d); }
  const open = D.filter(d => d > FAR).length, wall = Math.min(...D); let d = wall, free = 0;
  if (open > D.length / 2) { if (wall < OUT + .3 && open < D.length * .8) return; d = OUT; free = 1; }
  // a front of its own must stand clear of houses, streets that cross and the other lanes
  const foot = [-1.95, 0, 1.95].flatMap(a => [d - 1.85, d, d + (free ? SHED : 0)].map(e => spot(a, e)));
  if (foot.some(p => cross.some(r => off(...p, r.pts) < r.w / 2 + .1)) || foot.some(p => lanes.some(o => o !== l && off(...p, o.line.flat()) < 3.6)) || free && foot.some(p => near.some(b => inside(...p, b.pts)))) return;
  if (CROSSINGS.some(c => c[3] && Math.hypot(c[0] - q.x, c[1] - q.z) < 3)) return;
  if (rows.some(r => Math.hypot(r[0] - spot(0, d)[0], r[1] - spot(0, d)[1]) < 3)) return;
  const m = KINDS[l.id].mural; rows.push([+spot(0, d)[0].toFixed(2), +spot(0, d)[1].toFixed(2), +Math.atan2(-n[0], -n[1]).toFixed(3), +d.toFixed(2), kind, free, side === 'L' && m && s > m[0] && s < m[1] ? 1 : 0]);
});
const text = `// Written by scripts/markets/majang-plan.mjs, do not edit. [x, z of the wall, yaw towards the lane, metres from the wall to the middle of the lane, kind, 1: stands on its own, 1: picture wall above]\nexport const FRONTS = [\n${rows.map(r => '  ' + JSON.stringify(r)).join(',\n')},\n];\n`;
const file = new URL('public/markets/majang-plan.js', root);
if (process.argv.includes('--check')) { if (fs.readFileSync(file, 'utf8') !== text) { console.error('majang-plan.js is out of date: node scripts/markets/majang-plan.mjs'); process.exit(1); } } else fs.writeFileSync(file, text);
const c = {}; for (const r of rows) c[r[4]] = (c[r[4]] || 0) + 1; console.log(rows.length, 'fronts,', rows.filter(r => r[5]).length, 'on their own', JSON.stringify(c));

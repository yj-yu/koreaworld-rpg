#!/usr/bin/env node
/**
 * paint-palace-grounds.mjs, the ground inside the walls of the royal palaces, Jongmyo and Namsangol Hanok Village (data only, no draw call, no download of its own).
 *   The city rules gave them asphalt footways with tar cracks, service roads with parked cars, and concrete lots. Really the courts are pale
 *   sandy earth, the throne hall courts rough granite, and the king's way is laid with granite slabs. Nobody drives or parks there.
 *   Input: data/palaces/regions.json (outlines, OSM via Overture, ODbL). Paths, widths and cover limits are estimates.
 *   Gyeongbokgung: data/palaces/gyeongbokgung-green.json, classes read from Copernicus Sentinel-2 and ESA WorldCover (estimates).
 *   terrain cover: urban, bare, car park and paved points -> 34 earth, stray fields -> 2 lawn. Courts of the throne halls and forecourts of
 *                  the museums, and the pavement before a wall -> 6 paving. Wood, lawn, water and playing fields stay.
 *   chunk roads:   footways and service roads -> class 7 with flag 4, which the chunk worker leaves to the ground. People still walk along them.
 *                  One that crosses the wall is cut there, the part outside goes to the end of the list, so other roads keep their number.
 *                  The king's ways are added as class 7 with flag 8 (stone).
 *   terrain height: the surface model left heaps 2.5 m high, one or two points wide, in the level courts where a filter stopped at 2.5 m above
 *                  the ground (one stood in front of Injeongjeon). On open earth and paving they get the height of the points around them.
 *   parked cars:   taken out inside the walls.
 *   station-paint: measured crossings and lane lines there hold only while the roads of their tile are the ones they were measured with
 *                  (a checksum). The streets outside the walls did not move, so a checksum that held before is brought up to date.
 *   Kept: the car park at the south-east corner of Gyeongbokgung, which is really there.
 *   Idempotent. Usage: node scripts/paint-palace-grounds.mjs [--check]
 *   Afterwards: node scripts/build-playgrounds.mjs, node scripts/sync-chunk-index.mjs --write
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { decodeChunk, encodeChunk } from '../src/chunk-format.js';
import { QUANT as UNIT } from '../src/chunk-decode.js';
import { PONDS as LAID, soil, cover as bankCover } from '../public/palaces/pond-plan.js';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public'), CHECK = process.argv.includes('--check');
const read = f => fs.readFileSync(path.join(ROOT, f)), json = f => JSON.parse(read(f));
const MAN = path.join(PUB, 'chunks/manifest.json'), manText = fs.readFileSync(MAN, 'utf8'), man = JSON.parse(manText), O = man.origin;
const inside = (p, x, z) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};
const regions = json('data/palaces/regions.json');
const walls = ['gyeongbokgung', 'changdeokgung', 'huwon', 'changgyeonggung', 'deoksugung', 'jongmyo']
  .map(id => regions[id]).concat([json('data/palaces/bukchon/namsangol.json').ground]).map(P => P.map(([lat, lon]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]));
// The outline of Deoksugung cuts off 10 to 25 m before its wall along the stone wall street (walls in public/palaces/entrances.js).
// The points lie 10 m apart, so the row under the pavement outside is painted as well, else grey ground shows inside.
walls.push([[-141, 166], [-142, 181], [-290, 181], [-304, 182], [-345, 186], [-352, 185], [-361, 172], [-377, 148], [-388, 137], [-389.5, 128], [-392, 38], [-392.6, -7], [-335, 6], [-300, 100], [-200, 150]]);
// East of that outline lie the pond and the garden behind the wall along Sejong-daero
const GARDEN_EAST = [[-123, 22], [-119, 27], [-110, 67], [-104, 110], [-114, 152], [-124, 155], [-127, 172], [-129, 180], [-142, 181], [-141, 166]];
walls.push(GARDEN_EAST);
const box = (x, z, [x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1;
const CARPARK = [60, 200, -1168, -1040]; // coaches and cars of visitors, entered from Samcheong-ro
export const within = (x, z) => walls.some(p => inside(p, x, z)) && !box(x, z, CARPARK);

// Sajikdan: the court of the altars is a level rectangle of sandy earth with stone paving inside the inner wall (corners from a satellite picture). The coarse
// terrain fell 8 m across it. Level there and SAJIK_RIM metres beyond the wall, then at most SAJIK_BANK steep down or up to the land around. Height: estimate.
const SAJIK = [[-919.8, -1072.7], [-859.8, -1037], [-899.8, -968.4], [-960.2, -1001]], SAJIK_Y = 50.6, SAJIK_RIM = 5, SAJIK_BANK = .45;
const SAJIK_STONE = [[-918.6, -1030.7], [-893.2, -1018], [-905.6, -994.7], [-930.8, -1007.6]];
export const sajikAway = (x, z) => x < -990 || x > -830 || z < -1105 || z > -938 ? Infinity : inside(SAJIK, x, z) ? 0 : away(SAJIK, x, z);

// Ponds lie level and their banks a little higher. The survey has slopes under the water of Namsangol Hanok Village.
// Box, height of the water, height of the banks. Heights are estimates.
const PONDS = [
  { box: [1375, 1425, 745, 805], water: 43.9, shore: [44.2, 99], south: 795 },
];

// These ponds have an exact outline of stone (public/palaces/ponds.js): the points in it are water, those next to it lie level at the
// height of the bank and carry earth.
const RINGED = new Map();
for (const p of LAID) {
  const { wet, dry } = soil(p);
  for (const q of dry) if (RINGED.get(q.join())?.[0] !== 3) RINGED.set(q.join(), [bankCover(p, q[0]), p.bank, p.bent]);
  for (const [x, z, h] of wet) RINGED.set(x + ',' + z, [3, Math.round(h * 10) / 10]);
}

// Courts between the galleries (centre of the outline in OSM), then the paved fronts of the palace museum and the folk museum
const PAVED = [
  [[-136, -1372], [-40, -1372], [-38, -1250], [-138, -1250]],
  [[1134, -1446], [1186, -1440], [1191, -1371], [1140, -1376]],
  [[1507, -1396], [1562, -1396], [1562, -1334], [1507, -1334]],
  [[-324, 86], [-274, 86], [-274, 140], [-324, 140]],
  [[-345, -1172], [-240, -1172], [-240, -1100], [-345, -1100]],
  [[60, -1735], [176, -1735], [176, -1650], [60, -1650]],
];
// Pavement between a palace wall and the street, outside the outlines above: subway exits and walkers stood on garden soil there
const FRONTS = [
  [[-109, 112], [-115, 67], [-124, 27], [-130, -1], [-90, -1], [-90, 135], [-102, 135]], // Deoksugung along Sejong-daero (public/palaces/wall.js). The points lie 10 m apart, so it reaches behind the wall, else soil shows before it
];
// The ground at Donhwamun lay 1.1 m lower than Yulgok-ro before it, so its terrace and stairs were under the soil. Raised to the street, and behind the
// gate down to the old ground over 33 m. Frame of the gate (public/palaces/terrace.js), estimate.
// East of it the coarse terrain has a heap of 4 m on both sides of the palace wall, down to the terrace: capped.
const DON = { x: 1053.29, z: -1260.17, cs: Math.cos(.1819), sn: Math.sin(.1819) };
const donLift = (x, z) => {
  const a = x - DON.x, b = z - DON.z, u = a * DON.cs - b * DON.sn, v = a * DON.sn + b * DON.cs;
  if (v > 2 && v < 46 && u > -48 && u < 18) return 37.95;
  if (v > -45 && v <= 2 && u > -13 && u < 15) return v > -12 ? 38.2 : 38.2 - 1.6 * (-12 - v) / 33;
  return 0;
};
const donCap = (x, z) => {
  const a = x - DON.x, b = z - DON.z, u = a * DON.cs - b * DON.sn, v = a * DON.sn + b * DON.cs;
  if (v > 38 || v < -24 || u < (v > 8 ? 8 : 15) || u > 75) return Infinity;
  // Nearly level from the street to the wall, then a bank up to the courts behind it (the wall: scripts/palaces/lower-donhwamun-wall.mjs)
  const base = 38.2 + .025 * Math.min(20, Math.max(0, u - 16)) * Math.min(1, Math.max(0, 1 - v / 36));
  const behind = Math.max(Math.min(-v, 60), .855 * (u - 33) - .52 * v);
  return base + .35 * Math.max(0, v < 0 && u < 33 ? -v : behind);
};
// Deoksugung: south of the pond and the halls the coarse terrain falls into a basin 2 to 4 m under the street on all sides of it. Filled to the level of
// the gate, a little lower in the west like the stone wall street there (estimate).
const yardLift = (x, z) => {
  if (z < 104 || z > 182) return 0;
  // Carry the plaza level across the entire gate. At the 10 m grid
  // spacing the corners under its two outer rows of columns are shared
  // with the court. Starting the ramp here buried the east threshold.
  if (box(x, z, [-125, -104, 135, 182]) || box(x, z, [-145, -120, 145, 185])) return 40.6;
  return [walls[4], walls.at(-2), GARDEN_EAST].some(p => inside(p, x, z)) ? 39 + Math.max(0, Math.min(1, (x + 220) / 80)) : 0;
};
// North of the court of Myeongjeongjeon (Changgyeonggung) the coarse terrain has a pit up to 10 m deep that also reaches into the court. Raised to the
// court under its gallery, from there a gentle slope north to the lawn and east to the street. The gallery: scripts/palaces/lower-changgyeong-gallery.mjs
const galleryLift = (x, z) => {
  if (x < 1445 || x > 1605 || z > (x < 1545 ? -1369 : -1372) || z < -1500) return 0;
  return 37.2 - 4 * Math.max(0, x - 1562) / 46 - .13 * Math.max(0, -1412 - z) - .1 * Math.max(0, 1480 - x);
};
// Jongmyo lies in an old wood of oak, alder and pine. The land cover map of 10 m took most of it for lawn, so nothing grew there.
// The square before its front gate was a pit 8 m deep (the surface model caught the site of the underground car park): filled to a gentle slope from
// Jongno up to the gate, granite paving along the middle, no farmland and no pools beside it. Slope and widths are estimates.
const SHRINE = walls[5];
const OPEN = [[1400, 1462, -712, -636]]; // round the ponds near the gate only single trees stand
const LESSER = [[1274, -1070], [1338, -1033], [1307, -978], [1241, -1021]]; // court of the smaller shrine, bare earth
const square = (x, z) => x > 1396 && x < 1602 && z > -632 && z < -455 && !inside(SHRINE, x, z);
const squareLift = (x, z) => square(x, z) ? 27.2 + 1.3 * Math.max(0, -500 - z) / 125 : 0;
const squareCover = (x, z, was) => Math.abs(x - 1469 - (z + 620) * .15) < 22 ? 6 : was === 11 || was === 3 ? 2 : was;
// The hills of the Secret Garden and Changgyeonggung north of its halls are the same: old wood that the map took for lawn. Between the halls of
// Changdeokgung and Changgyeonggung single trees stand on the grass (cover 15). Where one gives way to the other is an estimate.
const GARDEN = walls[2], GROVE = walls[3], LAWNS = [walls[1], GROVE];
const gardenWood = (x, z) => inside(GARDEN, x, z) || z < -1540 && inside(GROVE, x, z);
// No tree grows out of the steps of a hall: the trees stand up to 7 m beside their point. The boxes that stop a person (landmarks-meta.json) tell
// where the halls are, long narrow ones are walls.
const HALLS = [], places = {};
JSON.parse(fs.readFileSync(path.join(PUB, 'data/world-static.json'), 'utf8'), (k, v) => { if (v && typeof v.id === 'string' && v.lat && v.lon) places[v.id] = [(v.lon - O.lon) * O.kx, (O.lat - v.lat) * O.kz]; return v; });
for (const e of json('public/data/landmarks-meta.json').meta) if (/^palace-(huwon|changgyeonggung|changdeokgung|jongmyo|gyeongbokgung)$/.test(e.id)) for (const { pts } of e.coll) {
  if (!pts) continue;
  let area = 0, side = 0;
  pts.forEach(([x, z], i) => { const [a, b] = pts.at(i - 1); area += (a * z - x * b) / 2; side = Math.max(side, Math.hypot(x - a, z - b)); });
  if (Math.abs(area) > 12 && Math.abs(area) / side > 2.2) HALLS.push(pts.map(([x, z]) => [x + places[e.id][0], z + places[e.id][1]]));
}
const away = (p, x, z) => inside(p, x, z) ? 0 : Math.min(...p.map(([a, b], i) => { const [c, d] = p.at(i - 1), u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * t - x, b + v * t - z); }));
const byHall = (x, z) => HALLS.some(p => Math.abs(p[0][0] - x) < 80 && Math.abs(p[0][1] - z) < 80 && away(p, x, z) < 9);
// Gyeongbokgung: a satellite tells its lawns, groves and bare yards apart (scripts/palaces/read-palace-green.py). A full wood grows only in the heart
// of a grove, and on every other point there: the palace groves are mown and airy, about half as dense as a hill wood. At the edge of a grove
// and in the open single trees stand on the grass. Beside a hall the grass stays, without a tree.
const GREEN = json('data/palaces/gyeongbokgung-green.json');
const green = (x, z) => GREEN.rows[(z - GREEN.z0) / GREEN.step]?.[(x - GREEN.x0) / GREEN.step] ?? '.';
const crown = (x, z) => 'tw'.includes(green(x, z));
const yard = (x, z) => {
  const c = green(x, z);
  if (c === '.' || c === 'g') return c === 'g' ? 2 : 34;
  if (byHall(x, z)) return 2;
  return c === 'w' && (x + z) / 10 % 2 && [-10, 0, 10].every(a => [-10, 0, 10].every(b => crown(x + a, z + b) && !byHall(x + a, z + b))) ? 1 : 15;
};
// The coarse terrain drops up to 9 m beside a hall. The floors of the models (read-hall-floors.mjs) are the better measure: the ground reaches up to
// STEP below the floor for APRON metres round a hall and falls off gently from there. It stays below the floor of every neighbour and does not
// bury a palace wall. A paved court stays level, and a point beside the
// anchor of another model keeps its height, for that model stands on it.
const FLOORS = json('data/palaces/hall-floors.json'), STEP = 1, APRON = 9;
const plan = ([h, ...c]) => { const p = []; for (let i = 0; i < c.length; i += 2) p.push([c[i], c[i + 1]]); return { h, p, x: c[0], z: c[1], r: Math.max(...p.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))) }; };
const BUILT = FLOORS.halls.map(plan), FENCED = FLOORS.walls.map(plan);
const round = (list, x, z, far) => list.filter(b => Math.hypot(b.x - x, b.z - z) < b.r + far).map(b => [b.h, away(b.p, x, z)]).filter(q => q[1] < far);
const byFloors = (x, z, h) => {
  const halls = round(BUILT, x, z, 40);
  if (!halls.length) return h;
  const up = Math.max(...halls.map(([f, d]) => f - STEP - .16 * Math.max(0, d - APRON)));
  const least = Math.min(...halls.map(([f, d]) => f - .3 + .45 * Math.max(0, d - 6)), ...round(FENCED, x, z, 24).map(([t, d]) => t - 2.2 + .3 * Math.max(0, d - 10)));
  return Math.min(Math.max(h, Math.min(up, least)), ...halls.filter(q => q[1] < 3).map(([f]) => f - .3)); // no soil above the floor inside a hall
};
// Gwallamji (Secret Garden) lies in a valley. The coarse terrain has a slope of 9 m in its place, from which its water ran down. The hillside comes down
// to the bank, the low side comes up to it as far as the garden wall allows. Slopes are estimates.
const VALLEY = LAID.find(p => p.id === 'gwallamji'), VALE = VALLEY.line.map(([a, b]) => [a + VALLEY.x, b + VALLEY.z]);
const valeAway = (x, z) => Math.hypot(x - VALLEY.x, z - VALLEY.z) < 80 ? away(VALE, x, z) : Infinity;
const byValley = (x, z, h) => {
  const d = valeAway(x, z);
  if (d > 45) return h;
  const low = Math.min(VALLEY.bank - .35 * d, ...round(FENCED, x, z, 24).map(([t, q]) => t - 2.2 + .3 * Math.max(0, q - 10)));
  return Math.min(Math.max(h, low), VALLEY.bank + .45 * d, ...round(BUILT, x, z, 25).map(([f, q]) => f - STEP + .45 * Math.max(0, q - 5)));
};
const shrineWood = (x, z) => inside(SHRINE, x, z) && !OPEN.some(b => box(x, z, b));
// Gate to gate, [width, x, z, ...]. Gaps where a measured bridge or terrace carries its own stone.
const WAYS = [
  [6, -102.4, -1064, -97.4, -1149],
  [6, -96.6, -1168, -93.5, -1238],
  [5, -92.9, -1254, -90.4, -1306],
  [4, 1053, -1260, 1055.5, -1322, 1057, -1327],
  [4, 1076, -1330, 1166, -1338, 1163.5, -1359],
  [4.4, 1628, -1371.4, 1605, -1369.7],
  [4.4, 1583, -1368.3, 1571, -1367.4],
  [4.4, 1554, -1364.8, 1524, -1362.8],
  // Jongmyo: the way of the spirits from the front gate to the two shrines
  [4.2, 1469, -632, 1473, -660, 1477, -692, 1473, -728, 1477, -756, 1486, -800, 1484, -845, 1452, -866],
];
let heaps = 0, points = 0, retired = 0, added = 0, cars = 0, dirty = false;
const put = (file, bytes) => { dirty = true; if (!CHECK) fs.writeFileSync(file, bytes); };

// Heights are stored in steps of 1 / UNIT m. The tiles overlap, so the heaps are found on one shared grid and written to every tile that has the point.
const tiles = [], high = new Map(), at = (x, z) => x * 65536 + z;
for (const key of man.terrain.tiles) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -2 || tx > 2 || tz < -4 || tz > 1) continue;
  const file = path.join(PUB, man.terrain.template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), own = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = tx * 1000 + (i - halo) * step, z = tz * 1000 + (j - halo) * step;
    high.set(at(x, z), b.readInt16LE(16 + (j * n + i) * 2));
    if (within(x, z) || RINGED.has(x + ',' + z) || yardLift(x, z) || PONDS.some(p => box(x, z, p.box)) || donLift(x, z) || donCap(x, z) < Infinity || square(x, z) || sajikAway(x, z) < 20 || FRONTS.some(p => inside(p, x, z))) own.push([j * n + i, x, z]); // the outline of Deoksugung cuts its pond
  }
  tiles.push({ file, b, own, n, step, changed: 0 });
}
for (const t of tiles) for (const [q, x, z] of t.own) {
  const o = 16 + t.n * t.n * 2 + q, was = t.b[o], ring = RINGED.get(x + ',' + z);
  if (ring) { if (was !== ring[0]) { t.b[o] = ring[0]; t.changed++; } continue; }
  if (FRONTS.some(p => inside(p, x, z))) { if (was !== 6) { t.b[o] = 6; t.changed++; } continue; }
  if (donLift(x, z) === 37.95) { if (was !== 6) { t.b[o] = 6; t.changed++; } continue; }
  if (square(x, z)) { const now = squareCover(x, z, was); if (was !== now) { t.b[o] = now; t.changed++; } continue; }
  if (inside(LESSER, x, z)) { if (was !== 34) { t.b[o] = 34; t.changed++; } continue; }
  if (sajikAway(x, z) < 20) {
    const now = inside(SAJIK_STONE, x, z) ? 6 : sajikAway(x, z) < 8 ? 34 : was; // the points lie 10 m apart, so earth reaches a little beyond the wall
    if (was !== now) { t.b[o] = now; t.changed++; } continue;
  }
  if (yardLift(x, z) && !within(x, z)) continue; // the square before Daehanmun keeps its paving
  if (valeAway(x, z) < 45 && (was === 3 || was === 15 || was === 34 && x < VALLEY.x || byHall(x, z))) { // where its water ran down the slope, and grass between the pavilions with trodden earth round each
    const now = HALLS.some(p => Math.hypot(p[0][0] - x, p[0][1] - z) < 40 && away(p, x, z) < 4) ? 34 : byHall(x, z) ? 2 : was === 3 ? 1 : 15;
    if (was !== now) { t.b[o] = now; t.changed++; } continue;
  }
  const paved = PAVED.some(p => inside(p, x, z));
  if (inside(walls[0], x, z) && was !== 3 && (!paved || green(x, z) === '.')) { const now = paved ? 6 : yard(x, z); if (was !== now) { t.b[o] = now; t.changed++; } continue; }
  if ([1, 2, 15].includes(was) && byHall(x, z)) { t.b[o] = 34; t.changed++; continue; }
  const bare = !was || was === 6 || was === 12 || was === 34 || was >= 14 && was < 32 && was !== 15;
  const now = [2, 4, 11, 15].includes(was) && (shrineWood(x, z) || gardenWood(x, z)) ? 1 : (was === 2 || was === 11) && LAWNS.some(p => inside(p, x, z)) ? 15 : was === 11 ? 2 : !bare ? was : paved ? 6 : 34;
  if (now !== was) { t.b[o] = now; t.changed++; }
}
// A model stands as high as the ground at its anchor, and all its walls were made for that height, so a heap under an anchor has to stay.
const anchors = [];
JSON.parse(fs.readFileSync(path.join(PUB, 'data/world-static.json'), 'utf8'), (k, v) => {
  if (v && typeof v.id === 'string' && v.lat && v.lon) anchors.push([(v.lon - O.lon) * O.kx, (O.lat - v.lat) * O.kz, v.id]);
  return v;
});
for (const t of tiles) for (const [, x, z] of t.own) {
  if (!within(x, z) || square(x, z) || PAVED.some(p => inside(p, x, z)) || anchors.some(([ax, az, id]) => !/^palace-/.test(id) && Math.abs(ax - x) < t.step && Math.abs(az - z) < t.step)) continue;
  const k = at(x, z); high.set(k, Math.round(byValley(x, z, byFloors(x, z, high.get(k) / UNIT)) * UNIT));
}
for (let more = true; more;) {
  more = false;
  for (const t of tiles) for (const [q, x, z] of t.own) {
    const cover = t.b[16 + t.n * t.n * 2 + q], h = high.get(at(x, z)), near = (dx, dz) => high.get(at(x + dx * t.step, z + dz * t.step)) ?? h;
    if (cover !== 6 && cover !== 34 || round(BUILT, x, z, 12).length) continue;
    // Level on both sides, west and east or north and south: a heap may stand on the edge of a terrace.
    const sides = [[near(-1, 0), near(1, 0)], [near(0, -1), near(0, 1)]].find(([a, b]) => Math.abs(a - b) <= .4 * UNIT && h - Math.max(a, b) > 1.8 * UNIT && h - Math.min(a, b) < 2.7 * UNIT);
    if (!sides || anchors.some(([ax, az]) => Math.abs(ax - x) < 1.5 * t.step && Math.abs(az - z) < 1.5 * t.step)) continue;
    const level = Math.round((sides[0] + sides[1]) / 2);
    high.set(at(x, z), level); heaps++; more = true;
  }
}
for (const t of tiles) for (const [q, x, z] of t.own) for (const p of PONDS) if (box(x, z, p.box)) {
  const wet = t.b[16 + t.n * t.n * 2 + q] === 3 && z < p.south, k = at(x, z), h = high.get(k) / UNIT;
  high.set(k, Math.round((wet ? p.water : Math.min(p.shore[1], Math.max(p.shore[0], h))) * UNIT));
}
for (const t of tiles) for (const [, x, z] of t.own) { const k = at(x, z), h = Math.round(Math.max(donLift(x, z), squareLift(x, z), galleryLift(x, z), yardLift(x, z)) * UNIT); high.set(k, Math.min(Math.max(h, high.get(k)), Math.round(Math.min(donCap(x, z), OPEN.some(b => box(x, z, b)) ? 31.5 : Infinity) * UNIT))); }
for (const t of tiles) for (const [, x, z] of t.own) {
  const d = sajikAway(x, z), k = at(x, z), room = SAJIK_BANK * Math.max(0, d - SAJIK_RIM);
  if (d < 20) high.set(k, Math.min(Math.max(high.get(k), Math.round((SAJIK_Y - room) * UNIT)), Math.round((SAJIK_Y + room) * UNIT)));
}
// The points one step further out must not lie lower than the bank: the old water had pulled some of them down.
// The square before Jongmyo lies outside its wall, 1.5 m lower than the pond behind it.
for (const [k, [cover, h, bent]] of RINGED) {
  const [x, z] = k.split(',').map(Number);
  if (cover !== 3 && !bent) for (let i = -10; i <= 10; i += 10) for (let j = -10; j <= 10; j += 10) if (!RINGED.has((x + i) + ',' + (z + j)) && !square(x + i, z + j)) high.set(at(x + i, z + j), Math.max(high.get(at(x + i, z + j)), Math.round((h - .2) * UNIT)));
  high.set(at(x, z), Math.round(h * UNIT));
}
for (const t of tiles) {
  for (const [q, x, z] of t.own) {
    const o = 16 + q * 2, h = high.get(at(x, z));
    if (t.b.readInt16LE(o) !== h) { t.b.writeInt16LE(h, o); t.changed++; }
  }
  if (t.changed) { points += t.changed; put(t.file, t.b); }
}

// Checksums of public/structs/station-paint.js that fit the tile before and are different after.
globalThis.fetch = async f => new Response(fs.readFileSync(f));
const { stationSignature, streetSignature, medianSignature, stripeSignature } = await import('../public/structs/road-paint.js');
const { hdChunk } = await import('../public/traffic-ext/hd-roads.js');
const PAINT = path.join(PUB, 'structs/station-paint.js'), paintText = fs.readFileSync(PAINT, 'utf8');
const { STATIONS, SIDE_STREETS } = await import('../public/structs/station-paint.js');
const known = [stationSignature, medianSignature, streetSignature, (c, hd) => streetSignature(c, hd, true)];
let paint = paintText, sums = 0;
async function renew(tx, tz, was, now) {
  const key = tx + ',' + tz, rows = [STATIONS[key], SIDE_STREETS[key]];
  if (!rows.some(Boolean)) return;
  const hd = await hdChunk({ tx, tz }), swap = (v, f) => {
    if (typeof v !== 'number' || v < 1e4 || v !== f(was, hd)) return;
    const next = f(now, hd);
    if (next !== v && next) { paint = paint.replaceAll(String(v), String(next)); sums++; }
  };
  const walk = v => {
    if (!v || typeof v !== 'object') return known.forEach(f => swap(v, f));
    if (Array.isArray(v.paths)) swap(v.sig, (c, h) => stripeSignature(c, h, v.paths));
    if (Array.isArray(v)) for (const n of [1, 2]) if (Array.isArray(v[n])) swap(v[0], (c, h) => stripeSignature(c, h, v.slice(n)));
    Object.values(v).forEach(walk);
  };
  rows.forEach(walk);
}

const ARCH = path.join(PUB, 'data/arch-map/index.json'), archText = fs.readFileSync(ARCH, 'utf8'), arch = JSON.parse(archText);
const EARTH = 4, STONE = 8;
const long = p => { let l = 0; for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return l; };
for (const [key, meta] of Object.entries(man.chunks)) {
  const [tx, tz] = key.split(',').map(Number);
  if (tx < -2 || tx > 4 || tz < -5 || tz > 1) continue;
  const file = path.join(PUB, 'chunks', meta.file), raw = fs.readFileSync(file), ch = decodeChunk(Uint8Array.from(raw).buffer), extra = [];
  const roads = ch.roads.map(r => {
    // Yulgok-ro runs through a tunnel under the wooded bridge between two of the sites, so real streets stay.
    if (r.c < 5 || r.c > 7 || r.c === 7 && r.flags & (EARTH | STONE)) return r;
    const parts = [];
    let cur = null;
    for (let i = 2; i < r.pts.length; i += 2) {
      const [ax, az, bx, bz] = r.pts.slice(i - 2, i + 2), k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      for (let s = 0; s < k; s++) {
        const p = t => [ax + (bx - ax) * t / k, az + (bz - az) * t / k], own = within(...p(s + .5)) || !sajikAway(...p(s + .5)) || !!donLift(...p(s + .5));
        if (cur?.own !== own) { cur?.pts.push(...p(s)); parts.push(cur = { own, pts: [...p(s)] }); }
        else if (!s) cur.pts.push(ax, az);
      }
    }
    cur?.pts.push(...r.pts.slice(-2));
    const mine = parts.filter(p => p.own), rest = parts.filter(p => !p.own && long(p.pts) > 4);
    if (!mine.length || Math.max(...mine.map(p => long(p.pts))) < 4) return r;
    const earth = p => ({ ...r, c: 7, flags: r.flags & 1 | EARTH, pts: Float32Array.from(p.pts) });
    retired++;
    extra.push(...mine.slice(1).filter(p => long(p.pts) > 1).map(earth), ...rest.map(p => ({ ...r, pts: Float32Array.from(p.pts) })));
    return earth(mine[0]);
  });
  roads.push(...extra);
  for (const [w, ...pts] of WAYS) {
    if (Math.floor(pts[0] / 500) !== tx || Math.floor(pts[1] / 500) !== tz) continue;
    const same = roads.find(r => r.c === 7 && r.flags === STONE && Math.hypot(r.pts[0] - pts[0], r.pts[1] - pts[1]) < 1);
    if (!same) { roads.push({ c: 7, flags: STONE, w, pts: Float32Array.from(pts) }); added++; }
  }
  const out = Buffer.from(encodeChunk(tx, tz, ch.buildings, roads));
  if (out.equals(raw)) continue;
  await renew(tx, tz, { tx, tz, roads: ch.roads }, { tx, tz, roads: decodeChunk(Uint8Array.from(out).buffer).roads });
  put(file, out);
  const digest = createHash('sha256').update(out).digest(), inst = path.join(PUB, `data/arch-inst/${tx}_${tz}.bin`);
  if (fs.existsSync(inst)) { const a = fs.readFileSync(inst); digest.copy(a, 16); put(inst, a); }
  if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = digest.toString('hex');
  meta.r = roads.length;
  meta.bytes = out.length;
}
if (man.stats) for (const [k, f] of [['roads', 'r'], ['totalChunkBytes', 'bytes']]) man.stats[k] = Object.values(man.chunks).reduce((n, c) => n + c[f], 0);

const LOT = path.join(PUB, 'data/parking');
for (const f of fs.readdirSync(LOT)) {
  const [, X, Z] = f.match(/^p_(-?\d+)_(-?\d+)\.bin$/)?.map(Number) || [];
  if (X === undefined || Math.abs(X) > 1 || Z < -2 || Z > 0) continue;
  const file = path.join(LOT, f), b = fs.readFileSync(file), n = b.readUInt32LE(4), keep = [];
  for (let i = 0; i < n; i++) {
    const o = 8 + i * 6;
    if (!within(X * 2000 + b.readUInt16LE(o) * .05, Z * 2000 + b.readUInt16LE(o + 2) * .05)) keep.push(b.subarray(o, o + 6));
  }
  if (keep.length === n) continue;
  cars += n - keep.length;
  const head = Buffer.from(b.subarray(0, 8));
  head.writeUInt32LE(keep.length, 4);
  put(file, Buffer.concat([head, ...keep]));
}
const save = (file, was, value) => {
  const now = was.startsWith('{\n') ? JSON.stringify(value, null, 2) + '\n' : JSON.stringify(value);
  if (now !== was) put(file, now);
};
save(ARCH, archText, arch);
save(MAN, manText, man);
if (paint !== paintText) put(PAINT, paint);
console.log(`[paint-palace-grounds] ${points} terrain points, ${heaps} heaps, ${retired} paths, ${added} stone ways, ${cars} parked cars, ${sums} checksums${CHECK && dirty ? ' DIFFER' : ''}`);
if (CHECK && dirty) process.exit(1);

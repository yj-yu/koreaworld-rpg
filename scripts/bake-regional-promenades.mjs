#!/usr/bin/env node
// [BLDG-D] Regional promenade lines for public/props/promenades.js (benches, railings, lamp posts). ESTIMATED lines, not surveyed.
// Beaches (Haeundae, Gwangalli, Busan; [BLDG-B] Gyeongpo, Gangneung; Yeongildae, Pohang; Ilsan, Ulsan): from ESA WorldCover 2021 cells (public/korea/lc_*.bin, 40 m, CC BY 4.0, read only; game class 12 bare =
//   beach sand where it touches class 13 water). From a seed the connected sand cells (8-neighbour, within 1.5 km) are collected; every 15 m along the
//   beach (up to 4 misses in a row) (local principal axis of the sand cells within 160 m) a ray is cast inland from 160 m out at sea: over water, then across the sand, and the
//   promenade point is 3 m past the last sand cell (where the beach meets the paved front). Points with less than 20 m of sand are dropped, the line is
//   smoothed and split at gaps over 60 m. water = side of the line the sea is on (+1 = left of travel, -1 = right).
// Rivers (Taehwa, Geumho, Gapcheon): the bank paths are bldg-b's public/traffic-ext/bike-paths.json (read only, not copied); this bake only records,
//   per path, which side the river is on (majority of 40 m water tests at 40 to 120 m each side).
//   node scripts/bake-regional-promenades.mjs          -> public/props/promenades.json
//   node scripts/bake-regional-promenades.mjs --check  -> bake again and compare (deterministic)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/props/promenades.json');
const BIKE = path.join(ROOT, 'public/traffic-ext/bike-paths.json');
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const BEACHES = [
  { id: 'haeundae', name: '해운대해수욕장', city: '부산', seed: [35.1587, 129.1604] },
  { id: 'gwangalli', name: '광안리해수욕장', city: '부산', seed: [35.1532, 129.1186] },
  // [BLDG-B] east and south coast beaches with a city promenade (gpu-a shots-1214-g: Gyeongpo empty at 20:00). Seeds: the WorldCover sand
  //   cell nearest the beach middle (read from public/korea/lc_*.bin), the beach names are the public names of the places.
  { id: 'gyeongpo', name: '경포해수욕장', city: '강릉', seed: [37.80575, 128.90865] },
  { id: 'yeongildae', name: '영일대해수욕장', city: '포항', seed: [36.05594, 129.37879] },
  { id: 'ilsan', name: '일산해수욕장', city: '울산', seed: [35.4975, 129.4310] },
];
const WATER = 13, SAND = 12, STEP = 15, MIN_SAND = 20, INLAND = 3, GAP = 60;

const tiles = new Map();
function tile(gx, gz) {
  const k = gx + '_' + gz;
  if (!tiles.has(k)) {
    const f = path.join(ROOT, `public/korea/lc_${k}.bin`); let t = null;
    if (fs.existsSync(f)) { const u8 = zlib.inflateRawSync(fs.readFileSync(f)); if (u8.readUInt32LE(0) === 0x434c4b53) t = { n: u8[4] | u8[5] << 8, cell: u8[6] | u8[7] << 8, u8 }; }
    tiles.set(k, t);
  }
  return tiles.get(k);
}
const T0 = (() => { for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).sort()) if (f.startsWith('lc_')) { const [gx, gz] = f.slice(3, -4).split('_').map(Number); const t = tile(gx, gz); if (t) return t; } })();
const CELL = T0.cell, SPAN = T0.n * CELL;
const cls = (x, z) => { const gx = Math.floor(x / SPAN), gz = Math.floor(z / SPAN), t = tile(gx, gz); if (!t) return 255; return t.u8[8 + Math.floor((z - gz * SPAN) / t.cell) * t.n + Math.floor((x - gx * SPAN) / t.cell)]; };
const r1 = v => Math.round(v * 10) / 10;
// OSM beach outlines (data/osm-beaches.json, natural=beach via Overture base/land, ODbL): WorldCover's 40 m cells average a beach under
//   about 40 m wide into built-up or water, so Yeongildae came out 480 m long (OSM 990 m) and Gwangalli 815 m. A point inside the
//   outline of the beach being traced counts as sand.
const OSMB = (() => { const f = path.join(ROOT, 'data/osm-beaches.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).beaches : {}; })();
const inRing = (R, x, z) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, zi] = R[i], [xj, zj] = R[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
let RING = null;
const clsB = (x, z) => (RING && inRing(RING, x, z) ? SAND : cls(x, z));

function beach(b) {
  RING = OSMB[b.id] ? OSMB[b.id].ring.map(([lo, la]) => toXZ(la, lo)) : null;
  const cls = clsB;
  const [sx, sz] = toXZ(...b.seed), ci = x => Math.floor(x / CELL), key = (i, j) => i + ',' + j;
  // nearest sand cell touching water, then the connected sand cells
  let start = null;
  for (let r = 0; r <= 600 && !start; r += CELL) for (let a = -r; a <= r && !start; a += CELL) for (const [dx, dz] of [[a, -r], [a, r], [-r, a], [r, a]]) {
    const x = sx + dx, z = sz + dz;
    if (cls(x, z) === SAND && [[CELL, 0], [-CELL, 0], [0, CELL], [0, -CELL], [CELL, CELL], [-CELL, -CELL], [CELL, -CELL], [-CELL, CELL]].some(([p, q]) => cls(x + p, z + q) === WATER)) { start = [ci(x), ci(z)]; break; }
  }
  if (!start) throw new Error('no sand at ' + b.id);
  const seen = new Set([key(...start)]), Q = [start], S = [];
  while (Q.length) {
    const [i, j] = Q.shift(); S.push([(i + 0.5) * CELL, (j + 0.5) * CELL]);
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      const k = key(i + a, j + c), x = (i + a + 0.5) * CELL, z = (j + c + 0.5) * CELL;
      if (seen.has(k) || Math.hypot(x - sx, z - sz) > 1500 || cls(x, z) !== SAND) continue;
      seen.add(k); Q.push([i + a, j + c]);
    }
  }
  // local frame at a point: principal axis of sand cells within 160 m; normal points inland (away from the water side)
  const frame = (x, z) => {
    const P = S.filter(([a, c]) => Math.hypot(a - x, c - z) <= 160); if (P.length < 3) return null;
    const mx = P.reduce((s, p) => s + p[0], 0) / P.length, mz = P.reduce((s, p) => s + p[1], 0) / P.length;
    let xx = 0, xz = 0, zz = 0; for (const [a, c] of P) { xx += (a - mx) ** 2; xz += (a - mx) * (c - mz); zz += (c - mz) ** 2; }
    const th = 0.5 * Math.atan2(2 * xz, xx - zz), tx = Math.cos(th), tz = Math.sin(th);
    let nx = -tz, nz = tx, w = 0; for (let d = 40; d <= 200; d += 20) w += (cls(mx + nx * d, mz + nz * d) === WATER) - (cls(mx - nx * d, mz - nz * d) === WATER);
    if (w > 0) { nx = -nx; nz = -nz; }
    return { mx, mz, tx, tz, nx, nz };
  };
  // walk along the beach both ways from the sand centroid
  const cx = S.reduce((s, p) => s + p[0], 0) / S.length, cz = S.reduce((s, p) => s + p[1], 0) / S.length, f0 = frame(cx, cz), pts = [];
  for (const dir of [1, -1]) {
    let x = cx, z = cz, tx = f0.tx * dir, tz = f0.tz * dir, miss = 0;
    for (let k = 0; k < 200; k++) {
      const f = frame(x, z); if (!f) break;
      if (f.tx * tx + f.tz * tz < 0) { f.tx = -f.tx; f.tz = -f.tz; }
      tx = f.tx; tz = f.tz;
      // ray inland from 160 m out at sea through the point
      const ox = x - f.nx * 160, oz = z - f.nz * 160;
      let d = 0, sea = false, s0 = -1, s1 = -1;
      for (; d <= 420; d += 4) {
        const c = cls(ox + f.nx * d, oz + f.nz * d);
        if (c === WATER) { sea = true; if (s0 >= 0) { s0 = -1; s1 = -1; } continue; }
        if (!sea) continue;
        if (c === SAND) { if (s0 < 0) s0 = d; s1 = d; continue; }
        break;
      }
      if (sea && s0 >= 0 && s1 - s0 + 4 >= MIN_SAND) { const e = s1 + 4 + INLAND; pts.push({ s: k * dir, x: ox + f.nx * e, z: oz + f.nz * e }); miss = 0; }
      // up to 4 misses in a row (a jetty, one odd cell) before the beach ends
      else if (++miss > 4) break;
      x += tx * STEP; z += tz * STEP;
    }
  }
  pts.sort((a, b) => a.s - b.s);
  const uniq = pts.filter((p, i) => !i || p.s !== pts[i - 1].s);
  const sm = uniq.map((p, i) => { let ax = 0, az = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(uniq.length - 1, i + 2); j++) { ax += uniq[j].x; az += uniq[j].z; n++; } return [ax / n, az / n]; });
  const paths = [[]];
  sm.forEach((p, i) => { if (i && Math.hypot(p[0] - sm[i - 1][0], p[1] - sm[i - 1][1]) > GAP) paths.push([]); paths[paths.length - 1].push(p); });
  const out = paths.filter(p => p.length >= 4);
  return { id: b.id, name: b.name, city: b.city, paths: out.map(p => p.flatMap(([x, z]) => [r1(x), r1(z)])), water: out.map(p => waterSide(p)) };
}
// side of a polyline the water is on: +1 left of travel (normal (-dz, dx)), -1 right
function waterSide(P) {
  let w = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    for (let d = 40; d <= 120; d += 40) w += (cls(mx + nx * d, mz + nz * d) === WATER) - (cls(mx - nx * d, mz - nz * d) === WATER);
  }
  return w >= 0 ? 1 : -1;
}
// The 40 m sand cells double back at Sokcho and cut across Songjeonghaebyeon-ro.
// Follow the mapped shore instead. Coordinates are selected OSM vertices (lat, lon)
// in walking order with the sea to the right. The seaward offset and deck width
// are estimates in game metres to clear the existing paths, buildings and traffic.
function shoreWalk(id, name, city, offset, vertices) {
  const P = vertices.map(([lat, lon]) => toXZ(lat, lon));
  const normals = P.slice(1).map(([x, z], i) => {
    const dx = x - P[i][0], dz = z - P[i][1], d = Math.hypot(dx, dz);
    return [-dz / d, dx / d];
  });
  const line = P.map(([x, z], i) => {
    const a = normals[i - 1] || normals[0], b = normals[i] || a;
    const k = (vertices[i][2] ?? offset) / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + k * (a[0] + b[0]), z + k * (a[1] + b[1])];
  });
  const pts = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], dx = line[i][0] - x, dz = line[i][1] - z;
    const n = Math.ceil(Math.hypot(dx, dz) / STEP);
    for (let j = 1; j <= n; j++) pts.push([x + dx * j / n, z + dz * j / n]);
  }
  return { id, name, city, deckWidth: 4, paths: [pts.flat().map(r1)], water: [waterSide(pts)] };
}
// OpenStreetMap contributors, ODbL. Keep only the beachfront sections.
const shoreWalks = [
  // Footways 179774625 v1 (reversed) and 178808337 v4, before the turn inland at the wheel.
  // The optional third value widens the offset around the offline atlas road end at (143647, -68880).
  shoreWalk('sokcho', '속초해수욕장', '속초', 6.5, [
    [38.1864109, 128.6065945], [38.1866512, 128.6064363, 10], [38.1868085, 128.6062815, 15], [38.1871330, 128.6059463, 26],
    [38.1877929, 128.6055466, 8], [38.1880311, 128.6054581], [38.1886467, 128.6050155], [38.1895806, 128.6043557],
    [38.1897756, 128.6041970], [38.1899530, 128.6040525], [38.1905079, 128.6035945],
  ]),
  // Songjeonghaebyeon-ro 1304768771 v2 (sidewalk:right=yes), 154253034 v16 (sidewalk=both).
  shoreWalk('songjeong', '송정해수욕장', '부산', 18, [
    [35.1761242, 129.1971783], [35.1768520, 129.1975632], [35.1771430, 129.1977208], [35.1776357, 129.1979902],
    [35.1778652, 129.1981377], [35.1783798, 129.1985471], [35.1787134, 129.1987891], [35.1788988, 129.1990085],
    [35.1795320, 129.2000780], [35.1803912, 129.2016963], [35.1805355, 129.2021288], [35.1807379, 129.2029075],
    [35.1808251, 129.2034687], [35.1808308, 129.2039103], [35.1808218, 129.2043360], [35.1808211, 129.2046381],
  ]),
];
const bike = JSON.parse(fs.readFileSync(BIKE, 'utf8'));
const pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
const data = {
  version: 1, estimated: true,
  source: 'scripts/bake-regional-promenades.mjs: Sokcho and Songjeong offset from mapped ways (OpenStreetMap contributors, ODbL); other beaches 3 m inland of the sand from ESA WorldCover 2021 (public/korea/lc_*.bin, CC BY 4.0); river banks = public/traffic-ext/bike-paths.json with the water side; estimated, not surveyed',
  beaches: [...BEACHES.map(beach), ...shoreWalks],
  rivers: bike.rivers.map(r => ({ id: r.id, water: r.paths.map(p => waterSide(pairs(p))) })),
};
const txt = JSON.stringify(data) + '\n';
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (cur !== txt) { console.log('promenades.json differs from the bake'); process.exit(1); }
  console.log('promenades.json up to date');
} else {
  fs.writeFileSync(OUT, txt);
  for (const b of data.beaches) console.log(b.id, b.paths.map(p => p.length / 2 + ' pts ' + Math.round(pairs(p).reduce((s, q, i, a) => s + (i ? Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) : 0), 0)) + ' m').join(', '), 'water', b.water.join(','));
  for (const r of data.rivers) console.log(r.id, 'water', r.water.join(','));
}

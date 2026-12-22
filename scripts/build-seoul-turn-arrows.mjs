#!/usr/bin/env node
// Build compact binary spatial index of real Seoul pavement directional turn arrows
// from Seoul T-GIS A055_P shapefile (EPSG:5186) into data/roads/seoul-turn-arrows.bin.
//
// Verified DRN angle convention (checked on Teheran-ro and Gangnam-daero):
//   DRN is degrees counter-clockwise from East (+X in KO-OP local coords, -Z is North):
//     0   = East  (+X),   90  = North (-Z),
//     180 = West  (-X),   270 = South (+Z).
//   Example: Teheran-ro eastbound ~21 deg, westbound ~201 deg;
//            Gangnam-daero northbound ~109 deg, southbound ~290 deg.
//
// Binary layout (little-endian):
//   Header (16B): magic 'SARW' (4B), u16 version=1, u16 flags=0, u32 count, u32 cellCount
//   Cell directory (cellCount * 12B): i16 gx, i16 gz, u32 startIdx, u16 cnt, u16 pad
//   Records (count * 12B): i32 x10, i32 z10, u16 deg10, u8 kind, u8 len10
//     where x = x10 / 10, z = z10 / 10, deg = deg10 / 10 (0..359.9), len = len10 / 10 (m)
//
// --pack writes the arrows the game draws into public/data/lane-arrows/ (public/traffic-ext/hd-roads.js reads them).
// Each pack covers 4 km: magic 'LAR1' (big-endian), u16 start of each 500 m cell and the total, then records of
// i16 x10, i16 z10 from the middle of the pack, u16 heading in 1/4096 turns << 4 | kind.
//
// Run it again after the HD tiles (public/data/hd) change.
//
// Usage: node scripts/build-seoul-turn-arrows.mjs --pack [--check]
//        node scripts/build-seoul-turn-arrows.mjs [--dir <a055-dir> | --reindex <sarw-file>] [--out <bin-path>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseArrowsBinary } from './lib/road-arrows.mjs';
import { parseShp, parseDbf, tmToWgs84, wgs84ToLocal } from './lib/ngii-hdmap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_DIR = path.join(ROOT, '.cache', 'drive-road', 'a055');
const DEFAULT_OUT = path.join(ROOT, 'data', 'roads', 'seoul-turn-arrows.bin');

const PACKS = path.join(ROOT, 'public', 'data', 'lane-arrows');

export const CELL_SIZE = 250;
export const SEOUL_MAX_X = 22000;
export const SEOUL_MAX_Z = 18000;
export const DEDUP_RADIUS_M = 1.5;

// A055_KND_C -> compact kind id (0..11), positive directional markings only
export const KIND_MAP = {
  '007': 0, // 직진
  '005': 1, // 좌회전
  '006': 2, // 우회전
  '008': 3, // 직진과 좌회전
  '009': 4, // 직진과 우회전
  '010': 5, // 유턴
  '011': 6, // 좌회전과 유턴
  '013': 7, // 좌우회전
  '014': 8, // 직좌우회전
  '015': 9, // 직진 및 유턴
  '021': 10, // 양보
  '022': 11, // 자전거도로
  '023': 11, // 자전거도로
};

function parseArgs(argv) {
  let dir, reindex;
  let out = DEFAULT_OUT;
  for (let i = 2; i < argv.length; i++) {
    const name = argv[i];
    if (!['--dir', '--out', '--reindex'].includes(name) || !argv[i + 1] || argv[i + 1].startsWith('--')) {
      throw new Error('Expected --dir, --out or --reindex followed by a path, got ' + name);
    }
    const filename = path.resolve(argv[++i]);
    if (name === '--dir') dir = filename;
    else if (name === '--reindex') reindex = filename;
    else out = filename;
  }
  if (dir && reindex) throw new Error('Choose either a shapefile directory or an existing SARW file');
  return { dir: dir || DEFAULT_DIR, reindex, out };
}

function resolveDbfPath(dir) {
  for (const name of ['A055_P.dbf.dbf', 'A055_P.dbf']) {
    const p = path.join(dir, name);
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`A055_P DBF not found in ${dir}`);
}

export function buildBinary(records) {
  // Index the stored decimetres. Rounding can move a point into the next cell on either axis.
  const cellMap = new Map();
  for (const rec of records) {
    const gx = Math.floor(Math.round(rec.x * 10) / (CELL_SIZE * 10));
    const gz = Math.floor(Math.round(rec.z * 10) / (CELL_SIZE * 10));
    if (![gx, gz].every(i => Number.isInteger(i) && i >= -32768 && i <= 32767) ||
        !Number.isFinite(rec.deg) || !Number.isFinite(rec.len) ||
        !Number.isInteger(rec.kind) || rec.kind < 0 || rec.kind > 11) {
      throw new Error('Invalid SARW record at ' + rec.x + ',' + rec.z);
    }
    const key = `${gx},${gz}`;
    let arr = cellMap.get(key);
    if (!arr) { arr = []; cellMap.set(key, arr); }
    arr.push(rec);
  }

  const cells = [...cellMap.entries()]
    .map(([key, list]) => {
      const [gx, gz] = key.split(',').map(Number);
      return { gx, gz, list };
    })
    .sort((a, b) => (a.gx - b.gx) || (a.gz - b.gz));

  const count = records.length;
  const cellCount = cells.length;
  const headerBytes = 16;
  const dirBytes = cellCount * 12;
  const recBytes = count * 12;
  const buf = Buffer.allocUnsafe(headerBytes + dirBytes + recBytes);
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

  // Header
  buf[0] = 0x53; buf[1] = 0x41; buf[2] = 0x52; buf[3] = 0x57; // 'SARW'
  dv.setUint16(4, 1, true); // version
  dv.setUint16(6, 0, true); // flags
  dv.setUint32(8, count, true);
  dv.setUint32(12, cellCount, true);

  let dirOff = headerBytes;
  let recOff = headerBytes + dirBytes;
  let startIdx = 0;

  for (const cell of cells) {
    const cnt = cell.list.length;
    if (cnt > 65535) throw new Error(`Cell (${cell.gx},${cell.gz}) exceeds u16 count: ${cnt}`);
    dv.setInt16(dirOff, cell.gx, true);
    dv.setInt16(dirOff + 2, cell.gz, true);
    dv.setUint32(dirOff + 4, startIdx, true);
    dv.setUint16(dirOff + 8, cnt, true);
    dv.setUint16(dirOff + 10, 0, true);
    dirOff += 12;

    for (const r of cell.list) {
      const x10 = Math.round(r.x * 10);
      const z10 = Math.round(r.z * 10);
      const degNorm = ((r.deg % 360) + 360) % 360;
      const deg10 = Math.round(degNorm * 10) % 3600;
      const len10 = Math.max(25, Math.min(80, Math.round(r.len * 10)));
      dv.setInt32(recOff, x10, true);
      dv.setInt32(recOff + 4, z10, true);
      dv.setUint16(recOff + 8, deg10, true);
      dv.setUint8(recOff + 10, r.kind);
      dv.setUint8(recOff + 11, len10);
      recOff += 12;
    }
    startIdx += cnt;
  }

  return { buf, count, cellCount };
}

// Rebuild the index without reprojecting coordinates from the rounded GeoJSON export.
export function reindexBinary(input) {
  const { dv, count, flags, recBase } = parseArrowsBinary(input);
  if (!count || flags || dv.byteLength !== recBase + 12 * count) throw new Error('Expected a complete SARW v1 file');
  for (let o = 16; o < recBase; o += 12) {
    if (dv.getUint16(o + 10, true)) throw new Error('Unsupported SARW directory extension');
  }
  const records = [];
  for (let o = recBase; o < dv.byteLength; o += 12) {
    const deg = dv.getUint16(o + 8, true) / 10, len = dv.getUint8(o + 11) / 10;
    if (deg >= 360 || len < 2.5 || len > 8) throw new Error('Invalid SARW angle or length');
    records.push({
      x: dv.getInt32(o, true) / 10, z: dv.getInt32(o + 4, true) / 10,
      deg, kind: dv.getUint8(o + 10), len,
    });
  }
  return buildBinary(records);
}

// Lane centres of the NGII map (A2) from the HD tiles, on a 12 m grid.
function laneGrid() {
  const dir = path.join(ROOT, 'public', 'data', 'hd'), widths = [4, 3, 5, 5], grid = new Map();
  for (const id of Object.keys(JSON.parse(fs.readFileSync(path.join(dir, 'index.json'))))) {
    const [i, j] = id.split('_').map(n => 2000 * n);
    if (Math.abs(i) > SEOUL_MAX_X + 2000 || Math.abs(j) > SEOUL_MAX_Z + 2000) continue;
    const b = fs.readFileSync(path.join(dir, id + '.bin'));
    let o = 28 + widths.reduce((sum, w, k) => sum + 2 * w * b.readUInt32LE(4 + 4 * k), 0);
    for (let n = b.readUInt32LE(20); n--; o += 12) {
      const [x, z, X, Z] = [0, 2, 4, 6].map((d, k) => (k % 2 ? j : i) + b.readInt16LE(o + d) / 10);
      const steps = Math.ceil(Math.hypot(X - x, Z - z) / 6) || 1, seen = new Set();
      for (let t = 0; t <= steps; t++) seen.add(Math.floor((x + (X - x) * t / steps) / 12) + '_' + Math.floor((z + (Z - z) * t / steps) / 12));
      for (const key of seen) grid.has(key) ? grid.get(key).push([x, z, X, Z]) : grid.set(key, [[x, z, X, Z]]);
    }
  }
  return grid;
}

// The two surveys disagree by up to 1.7 m across the road, and the drawn lanes follow the NGII map. Move each arrow sideways
// to the middle of its lane there. Arrows side by side share the error, so a lane missing from that map follows its neighbour.
// Without a lane in reach the city's own position stays.
export function centreArrows(rows, grid) {
  const cells = new Map(), key = (x, z, n) => Math.floor(x / n) + '_' + Math.floor(z / n);
  for (const a of rows) {
    const [x, z, u, v] = a, k = key(x, z, 30);
    cells.has(k) ? cells.get(k).push(a) : cells.set(k, [a]);
    a.lanes = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [p, q, P, Q] of grid.get(key(x + 12 * i, z + 12 * j, 12)) || []) {
      const dx = P - p, dz = Q - q, len = Math.hypot(dx, dz), s0 = (p - x) * u + (q - z) * v, s1 = s0 + dx * u + dz * v;
      if (len < .5 || (dx * u + dz * v) / len < .95 || s0 > 1 || s1 < -1) continue;
      const t = Math.max(0, Math.min(1, -s0 / (s1 - s0)));
      a.lanes.push((q + dz * t - z) * u - (p + dx * t - x) * v);
    }
    a.near = a.lanes.reduce((m, d) => Math.abs(d) < Math.abs(m) ? d : m, 9);
  }
  for (const a of rows) {
    const [x, z, u, v] = a;
    let side = 9, mate;
    if (Math.abs(a.near) > 1) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++)
      for (const b of cells.get(key(x + 30 * i, z + 30 * j, 30)) || []) {
        const dx = b[0] - x, dz = b[1] - z, across = Math.abs(dz * u - dx * v);
        if (b === a || Math.abs(b.near) > 1.2 || b[2] * u + b[3] * v < .97 || Math.abs(dx * u + dz * v) > 8 || across >= side || across < 2) continue;
        side = across; mate = b.near;
      }
    a.shift = Math.abs(a.near) <= 1.7 ? a.near : 0;
    if (mate !== undefined) {
      const lane = a.lanes.reduce((m, d) => Math.abs(d - mate) < Math.abs(m - mate) ? d : m, 99);
      a.shift = Math.abs(lane - mate) < 1 ? lane : mate;
    }
  }
  return rows.map(a => [a[0] - a[3] * a.shift, a[1] + a[2] * a.shift]);
}

// Yield signs and bicycle marks (10, 11) stay in the survey file only.
export function packArrows(input, grid = laneGrid()) {
  const { dv, count, recBase } = parseArrowsBinary(input), packs = new Map(), rows = [], codes = [];
  for (let o = recBase; o < recBase + 12 * count; o += 12) {
    const kind = dv.getUint8(o + 10), angle = dv.getUint16(o + 8, true) * Math.PI / 1800;
    if (kind > 9) continue;
    rows.push([dv.getInt32(o, true) / 10, dv.getInt32(o + 4, true) / 10, Math.cos(angle), -Math.sin(angle)]);
    codes.push(Math.round(dv.getUint16(o + 8, true) * 4096 / 3600) % 4096 << 4 | kind);
  }
  centreArrows(rows, grid).forEach((at, n) => {
    const [x, z] = at.map(d => Math.round(10 * d)), i = Math.floor(x / 40000), j = Math.floor(z / 40000);
    const id = i + '_' + j, cell = Math.floor(x / 5000) - 8 * i + 8 * (Math.floor(z / 5000) - 8 * j);
    if (!packs.has(id)) packs.set(id, Array.from({ length: 64 }, () => []));
    packs.get(id)[cell].push([x - 40000 * i - 20000, z - 40000 * j - 20000, codes[n]]);
  });
  const files = {}, index = {};
  for (const [id, cells] of [...packs].sort(([a], [b]) => a < b ? -1 : 1)) {
    const buf = Buffer.alloc(134 + 6 * cells.flat().length);
    buf.write('LAR1');
    let n = 0;
    cells.forEach((rows, k) => {
      buf.writeUInt16LE(n, 4 + 2 * k);
      for (const [x, z, code] of rows) {
        const o = 134 + 6 * n++;
        buf.writeInt16LE(x, o); buf.writeInt16LE(z, o + 2); buf.writeUInt16LE(code, o + 4);
      }
    });
    buf.writeUInt16LE(n, 132);
    files[id + '.bin'] = buf;
    index[id] = createHash('sha256').update(buf).digest('hex').slice(0, 10);
  }
  files['index.json'] = Buffer.from(JSON.stringify({ source: 'Seoul T-GIS A055_P', index }) + '\n');
  return files;
}

function pack(check) {
  const files = packArrows(fs.readFileSync(DEFAULT_OUT)), have = fs.existsSync(PACKS) ? fs.readdirSync(PACKS) : [];
  const stale = [...new Set([...have, ...Object.keys(files)])].filter(name =>
    !files[name] || !have.includes(name) || !files[name].equals(fs.readFileSync(path.join(PACKS, name))));
  if (check) {
    if (stale.length) throw new Error('lane-arrows differs from the survey file: ' + stale.slice(0, 5));
  } else {
    fs.rmSync(PACKS, { recursive: true, force: true });
    fs.mkdirSync(PACKS, { recursive: true });
    for (const name in files) fs.writeFileSync(path.join(PACKS, name), files[name]);
  }
  console.log(`[build-seoul-turn-arrows] ${Object.keys(files).length - 1} packs, ${stale.length} changed`);
}

function publish(out, buf) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.sarw-'));
  const file = path.join(tmp, 'arrows.bin');
  try {
    fs.writeFileSync(file, buf);
    fs.renameSync(file, out);
  } finally {
    fs.rmSync(file, { force: true });
    fs.rmdirSync(tmp);
  }
}

function main() {
  if (process.argv.includes('--pack')) return pack(process.argv.includes('--check'));
  const { dir, out, reindex } = parseArgs(process.argv);
  if (reindex) {
    const { buf, count, cellCount } = reindexBinary(fs.readFileSync(reindex));
    publish(out, buf);
    console.log(`[build-seoul-turn-arrows] reindexed ${count} markings in ${cellCount} cells`);
    return;
  }
  const shpPath = path.join(dir, 'A055_P.shp');
  const dbfPath = resolveDbfPath(dir);
  if (!fs.existsSync(shpPath)) throw new Error(`A055_P.shp not found in ${dir}`);

  const t0 = Date.now();
  const shp = parseShp(fs.readFileSync(shpPath));
  const n = shp.records.length;
  const dbf = parseDbf(fs.readFileSync(dbfPath), { shapeCount: n });

  // Spatial hash for 1.5m deduplication per kind
  const dedupCell = 2.0;
  const dedupR2 = DEDUP_RADIUS_M * DEDUP_RADIUS_M;
  const buckets = new Map();
  const kept = [];
  const kindCounts = new Array(12).fill(0);
  let skippedView = 0, skippedEve = 0, skippedKind = 0, skippedBounds = 0, skippedDup = 0;

  for (let i = 0; i < n; i++) {
    const geom = shp.records[i]?.geometry;
    const row = dbf.rows[i];
    if (!geom || geom.type !== 'Point' || !row) continue;

    if (String(row.VIEW_CDE || '').trim() !== '002') { skippedView++; continue; }
    if (String(row.EVE_CDE || '').trim() !== '001') { skippedEve++; continue; }

    const kind = KIND_MAP[String(row.A055_KND_C || '').trim()];
    if (kind === undefined) { skippedKind++; continue; }

    const [tx, ty] = geom.coordinates;
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
    const [lon, lat] = tmToWgs84(tx, ty, 'EPSG:5186');
    const [x, , z] = wgs84ToLocal(lat, lon, 0);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    if (Math.abs(x) >= SEOUL_MAX_X || Math.abs(z) >= SEOUL_MAX_Z) { skippedBounds++; continue; }

    // The two bicycle symbols without DRN retain their unverified zero rotation.
    if ((row.DRN == null || row.DRN === '') && kind !== 11) continue;
    const drn = Number(row.DRN ?? 0);
    if (!Number.isFinite(drn)) continue;
    const rawLen = Number(row.LENX);
    const len = Number.isFinite(rawLen) && rawLen > 0 ? Math.max(2.5, Math.min(8.0, rawLen)) : 5.0;

    // Deduplicate within 1.5m for same kind
    const bx = Math.floor(x / dedupCell);
    const bz = Math.floor(z / dedupCell);
    let dup = false;
    for (let dx = -1; dx <= 1 && !dup; dx++) {
      for (let dz = -1; dz <= 1 && !dup; dz++) {
        const list = buckets.get(`${bx + dx},${bz + dz}`);
        if (!list) continue;
        for (const p of list) {
          if (p.kind !== kind) continue;
          const ddx = p.x - x, ddz = p.z - z;
          if (ddx * ddx + ddz * ddz <= dedupR2) { dup = true; break; }
        }
      }
    }
    if (dup) { skippedDup++; continue; }

    const rec = { x, z, deg: drn, kind, len };
    kept.push(rec);
    kindCounts[kind]++;
    const bkey = `${bx},${bz}`;
    let blist = buckets.get(bkey);
    if (!blist) { blist = []; buckets.set(bkey, blist); }
    blist.push(rec);
  }

  if (!kept.length) throw new Error('No usable A055_P markings');
  const { buf, count, cellCount } = buildBinary(kept);
  publish(out, buf);

  const dtMs = Date.now() - t0;
  console.log(`[build-seoul-turn-arrows] wrote ${out}`);
  console.log(`  raw=${n}, kept=${count}, cells=${cellCount}, size=${(buf.length / 1024).toFixed(1)} KB (${buf.length} B), time=${dtMs} ms`);
  console.log(`  skipped: view=${skippedView}, eve=${skippedEve}, kind=${skippedKind}, bounds=${skippedBounds}, dup=${skippedDup}`);
  console.log(`  kinds[0..11]: ${kindCounts.join(', ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

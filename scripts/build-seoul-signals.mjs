// Seoul Real Traffic Signal Table Builder (EPSG:5186 -> WGS84 -> Seoul World -> compact binary SSIG v1)
// Source: Seoul Open Data Plaza dataset "서울시 교차로 및 횡단보도 시설 위치정보_20260824.xlsx"
// License / Provenance: Public data from Seoul Metropolitan Government (서울특별시 교통정보과 / 공공누리)
// For a combined update run build-osm-signal-gaps.mjs --xlsx <workbook>.
// For a city-only copy use build-seoul-signals.mjs <workbook> --out <path>.

import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parseArgs } from 'node:util';
import { laneSurvey } from './lib/approach-links.mjs';
import { DEFAULT_BIN, citySignals, encodeSignals, publishSignals, signalByte } from './lib/seoul-signals.mjs';

const DEFAULT_XLSX = '.cache/seoul-gis-cache/seoul_intersections.xlsx';
const MANIFEST_PATH = path.resolve('public/chunks/manifest.json');

// Minimal pure-Node ZIP reader (supports stored=0 and deflate=8 entries)
function readZipEntries(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Invalid ZIP: EOCD not found');
  const cdCount = buf.readUInt16LE(eocd + 10);
  let pos = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < cdCount; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) throw new Error('Invalid ZIP central directory header');
    const method = buf.readUInt16LE(pos + 10);
    if (method !== 0 && method !== 8) throw Error('Unsupported ZIP compression');
    const compSize = buf.readUInt32LE(pos + 20), size = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commLen = buf.readUInt16LE(pos + 32);
    const lfhOff = buf.readUInt32LE(pos + 42);
    const name = buf.toString('utf8', pos + 46, pos + 46 + nameLen);
    pos += 46 + nameLen + extraLen + commLen;
    const lNameLen = buf.readUInt16LE(lfhOff + 26);
    const lExtraLen = buf.readUInt16LE(lfhOff + 28);
    const dataOff = lfhOff + 30 + lNameLen + lExtraLen;
    const slice = buf.subarray(dataOff, dataOff + compSize);
    entries.set(name, () => {
      const data = method === 0 ? slice : zlib.inflateRawSync(slice);
      if (data.length !== size) throw Error('Truncated ZIP entry ' + name);
      return data;
    });
  }
  return entries;
}

function decodeXmlEntities(s) {
  return s.replace(/&(?:amp|lt|gt|quot|apos|#(\d+)|#x([\da-fA-F]+));/g, (m, d, x) => {
    if (d) return String.fromCodePoint(Number(d));
    if (x) return String.fromCodePoint(parseInt(x, 16));
    return m === '&amp;' ? '&' : m === '&lt;' ? '<' : m === '&gt;' ? '>' : m === '&quot;' ? '"' : "'";
  });
}

function parseSharedStrings(xml) {
  const out = [];
  const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
  let m;
  while ((m = siRe.exec(xml))) {
    let s = '';
    let tm;
    tRe.lastIndex = 0;
    while ((tm = tRe.exec(m[1]))) s += decodeXmlEntities(tm[1]);
    out.push(s);
  }
  return out;
}

function colIndex(ref) {
  let n = 0;
  for (let i = 0; i < ref.length; i++) {
    const c = ref.charCodeAt(i);
    if (c >= 65 && c <= 90) n = n * 26 + (c - 64);
    else break;
  }
  return n - 1;
}

function parseSheetRows(xml, sharedStrings) {
  const rows = [];
  const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let rm;
  while ((rm = rowRe.exec(xml))) {
    const vals = new Array(9).fill(null);
    let cm;
    cellRe.lastIndex = 0;
    while ((cm = cellRe.exec(rm[1]))) {
      const attrs = cm[1];
      const rMatch = /\br="([A-Z]+\d+)"/.exec(attrs);
      if (!rMatch) continue;
      const idx = colIndex(rMatch[1]);
      if (idx < 0 || idx >= 9) continue;
      const vMatch = /<v>([\s\S]*?)<\/v>/.exec(cm[2]);
      if (!vMatch) continue;
      const isStr = /\bt="s"/.test(attrs);
      vals[idx] = isStr ? sharedStrings[Number(vMatch[1])] : vMatch[1];
    }
    rows.push(vals);
  }
  return rows;
}

// Inverse Transverse Mercator: EPSG:5186 (Korea 2000 / Central Belt 2010, GRS80) -> WGS84 (lat, lon)
// Parameters: a=6378137, 1/f=298.257222101, lat0=38 deg, lon0=127 deg, k0=1.0, x0=200000, y0=600000
const GRS80_A = 6378137.0;
const GRS80_F = 1.0 / 298.257222101;
const GRS80_E2 = 2 * GRS80_F - GRS80_F * GRS80_F;
const GRS80_EP2 = GRS80_E2 / (1.0 - GRS80_E2);
const GRS80_E1 = (1.0 - Math.sqrt(1.0 - GRS80_E2)) / (1.0 + Math.sqrt(1.0 - GRS80_E2));
const C_M0 = 1.0 - GRS80_E2 / 4 - 3 * GRS80_E2 ** 2 / 64 - 5 * GRS80_E2 ** 3 / 256;
const C_M2 = 3 * GRS80_E2 / 8 + 3 * GRS80_E2 ** 2 / 32 + 45 * GRS80_E2 ** 3 / 1024;
const C_M4 = 15 * GRS80_E2 ** 2 / 256 + 45 * GRS80_E2 ** 3 / 1024;
const C_M6 = 35 * GRS80_E2 ** 3 / 3072;
const meridionalArc = phi => GRS80_A * (C_M0 * phi - C_M2 * Math.sin(2 * phi) + C_M4 * Math.sin(4 * phi) - C_M6 * Math.sin(6 * phi));
const LAT0_RAD = 38.0 * Math.PI / 180;
const LON0_RAD = 127.0 * Math.PI / 180;
const M0_5186 = meridionalArc(LAT0_RAD);

export function epsg5186ToWgs84(x, y) {
  const M = M0_5186 + (y - 600000.0);
  const mu = M / (GRS80_A * C_M0);
  const phi1 = mu
    + (3 * GRS80_E1 / 2 - 27 * GRS80_E1 ** 3 / 32) * Math.sin(2 * mu)
    + (21 * GRS80_E1 ** 2 / 16 - 55 * GRS80_E1 ** 4 / 32) * Math.sin(4 * mu)
    + (151 * GRS80_E1 ** 3 / 96) * Math.sin(6 * mu)
    + (1097 * GRS80_E1 ** 4 / 512) * Math.sin(8 * mu);
  const sp = Math.sin(phi1), cp = Math.cos(phi1), tp = Math.tan(phi1);
  const C1 = GRS80_EP2 * cp * cp;
  const T1 = tp * tp;
  const denom = Math.sqrt(1.0 - GRS80_E2 * sp * sp);
  const N1 = GRS80_A / denom;
  const R1 = GRS80_A * (1.0 - GRS80_E2) / (denom * denom * denom);
  const D = (x - 200000.0) / N1;
  const D2 = D * D, D3 = D2 * D, D4 = D2 * D2, D5 = D4 * D, D6 = D4 * D2;
  const lat = phi1 - (N1 * tp / R1) * (
    D2 / 2
    - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * GRS80_EP2) * D4 / 24
    + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * GRS80_EP2 - 3 * C1 * C1) * D6 / 720
  );
  const lon = LON0_RAD + (
    D
    - (1 + 2 * T1 + C1) * D3 / 6
    + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * GRS80_EP2 + 24 * T1 * T1) * D5 / 120
  ) / cp;
  return [lat * 180 / Math.PI, lon * 180 / Math.PI];
}

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// One index for the 48 m road match and the 18 m junction estimate.
// Expanding only 45 m skipped valid matches across 100 m cell boundaries.
export function buildRoadGrid(mapRoads) {
  const grid = new Map(), cell = x => Math.floor(x / 100), key = (i,j) => i * 65536 + j;
  const radius = 48;
  for (const [cls, w, ...pts] of mapRoads) {
    for (let i = 0; i+3 < pts.length; i+=2) {
      const x = pts[i], z = pts[i+1], X = pts[i+2], Z = pts[i+3];
      const dx = X-x, dz = Z-z, len2 = dx*dx + dz*dz;
      if (!len2) continue;
      const seg = { x, z, dx, dz, len2, cls, w, ang: Math.atan2(dx, dz) };
      for (let a = cell(Math.min(x,X)-radius); a <= cell(Math.max(x,X)+radius); a++) {
        for (let b = cell(Math.min(z,Z)-radius); b <= cell(Math.max(z,Z)+radius); b++) {
          const k = key(a,b);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(seg);
        }
      }
    }
  }
  const distance = (x,z,r) => {
    const t = Math.max(0, Math.min(1, ((x-r.x)*r.dx + (z-r.z)*r.dz) / r.len2));
    return Math.hypot(x - (r.x + r.dx*t), z - (r.z + r.dz*t));
  };
  function nearest(x,z) {
    let best = Infinity, match = null;
    for (const r of grid.get(key(cell(x),cell(z))) || []) {
      if (r.cls > 4 || r.len2 < 4) continue;
      const d = distance(x,z,r);
      if (d > radius) continue;
      const score = d + r.cls * 4.5 - Math.min(r.w, 28) * 0.35;
      if (score < best) { best = score; match = { ang: r.ang, w: r.w }; }
    }
    return match;
  }
  // Two distinct road bearings more than 40 degrees apart, modulo reversal.
  nearest.crossing = (x,z) => {
    const angles = [];
    for (const r of grid.get(key(cell(x),cell(z))) || []) {
      if (distance(x,z,r) >= 18) continue;
      if (angles.some(a => Math.abs(Math.cos(a - r.ang)) < Math.cos(.7))) return true;
      angles.push(r.ang);
    }
    return false;
  };
  return nearest;
}

export function normPi(a) {
  const PI = Math.PI;
  return ((a % PI) + PI) % PI;
}

export function buildCity(XLSX_PATH = DEFAULT_XLSX, survey) {
  if (!fs.existsSync(XLSX_PATH)) throw new Error(`Missing source xlsx: ${XLSX_PATH}`);
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const { lat: lat0, lon: lon0, kx, kz } = manifest.origin;
  const toX = lon => (lon - lon0) * kx;
  const toZ = lat => -(lat - lat0) * kz;

  const entries = readZipEntries(fs.readFileSync(XLSX_PATH));
  const sharedStrings = parseSharedStrings(entries.get('xl/sharedStrings.xml')().toString('utf8'));
  const rows = parseSheetRows(entries.get('xl/worksheets/sheet1.xml')().toString('utf8'), sharedStrings);
  const fields = ['교차로관리번호', '횡단보도종류', '보행등유무', '교차로명', 'X좌표', 'Y좌표'];
  if (!rows.length || fields.some((key, i) => rows[0][i+3] !== key)) throw Error('Unexpected Seoul crosswalk columns');
  const dataRows = rows.slice(1);
  survey ??= laneSurvey({ withStops: true });
  console.log(`[build-seoul-signals] Parsed ${dataRows.length} crosswalk rows from ${path.basename(XLSX_PATH)}`);

  // Group by intersection ID (교차로관리번호, col 3)
  const groups = new Map();
  let skippedXY = 0;
  for (const r of dataRows) {
    const id = r[3];
    if (!id || (r[5] !== '유' && r[5] !== '무')) throw Error('Missing intersection ID or invalid pedestrian signal');
    const x5186 = Number(r[7]), y5186 = Number(r[8]);
    if (!r[7] && !r[8]) {
      skippedXY++;
      continue;
    }
    if (!Number.isFinite(x5186) || !Number.isFinite(y5186) || x5186 < 150000 || y5186 < 500000)
      throw Error('Invalid EPSG:5186 coordinates for ' + id);
    const [lat, lon] = epsg5186ToWgs84(x5186, y5186);
    const wx = toX(lon), wz = toZ(lat);
    let g = groups.get(id);
    if (!g) groups.set(id, g = { id, gu: r[1] || '', name: r[6] || '', pts: [], hasPed: false, hasArrow: false, isDiag: false });
    g.pts.push([wx, wz, lat, lon, r[4] || '', r[5] || '']);
    if (r[5] === '유') g.hasPed = true;
    if ((r[4] || '').includes('화살표있음')) g.hasArrow = true;
    if ((r[4] || '').includes('대각선')) g.isDiag = true;
  }

  // Projection accuracy verification against known real-world Seoul intersections (WGS84 references)
  const LANDMARK_REFS = [
    ['강남세브란스', 37.49411, 127.04675],
    ['선릉공원앞', 37.50704, 127.04719],
    ['광화문', 37.57510, 126.97687],
    ['시청입구', 37.56607, 126.97949],
    ['삼성역', 37.50888, 127.06316],
  ];
  console.log('[build-seoul-signals] EPSG:5186 -> WGS84 Landmark Verification:');
  for (const [label, refLat, refLon] of LANDMARK_REFS) {
    let found = null;
    for (const g of groups.values()) if (g.name === label && g.hasPed) { found = g; break; }
    if (!found) continue;
    const avgLat = found.pts.reduce((s, p) => s + p[2], 0) / found.pts.length;
    const avgLon = found.pts.reduce((s, p) => s + p[3], 0) / found.pts.length;
    const errM = haversineM(avgLat, avgLon, refLat, refLon);
    console.log(`  - ${label}: n=${found.pts.length} (${avgLat.toFixed(6)}, ${avgLon.toFixed(6)}) refDist=${errM.toFixed(1)}m arrow=${found.hasArrow} diag=${found.isDiag}`);
  }

  const nearestRoad = buildRoadGrid(manifest.mapRoads);
  const records = [];
  let roadMatched = 0, arrowCount = 0, diagCount = 0, majorCount = 0;

  for (const g of groups.values()) {
    if (!g.hasPed) continue;
    const n = g.pts.length;
    let sx = 0, sz = 0;
    for (const p of g.pts) { sx += p[0]; sz += p[1]; }
    const cx = sx / n, cz = sz / n;

    // Measure real crosswalk radial span around intersection center
    let maxD = 0, sumD = 0;
    for (const p of g.pts) {
      const d = Math.hypot(p[0] - cx, p[1] - cz);
      if (d > maxD) maxD = d;
      sumD += d;
    }
    const meanD = n > 1 ? sumD / n : 0;

    // Dominant axis angle: snap cleanly to nearby major road bearing, else derive from crosswalk offset vectors
    const rm = nearestRoad(cx, cz);
    let ang = 0;
    if (rm) {
      ang = normPi(rm.ang);
      roadMatched++;
    } else if (n >= 2) {
      // Principal orientation from doubled-angle vector sum (mod 90 deg -> 4x angle sum)
      let c4 = 0, s4 = 0;
      for (const p of g.pts) {
        const dx = p[0] - cx, dz = p[1] - cz, d = Math.hypot(dx, dz);
        if (d < 2) continue;
        const a = Math.atan2(dx, dz);
        c4 += Math.cos(4 * a) * d;
        s4 += Math.sin(4 * a) * d;
      }
      ang = normPi(Math.atan2(s4, c4) * 0.25);
    }

    // Estimate realistic half-span (6m..36m) from crosswalk radial spread + matched road width
    const estSpan = Math.max(8, Math.min(36, Math.max(meanD * 0.85, rm ? rm.w * 0.55 + 4 : 10)));
    const spanCode = Math.max(0, Math.min(15, Math.round((estSpan - 6) / 2)));

    const major4Way = n >= 3;
    let flags = 8; // bit 3 = hasPedSignal
    if (g.hasArrow) { flags |= 1; arrowCount++; }
    if (g.isDiag) { flags |= 2; diagCount++; }
    if (major4Way) { flags |= 4; majorCount++; }
    flags |= (spanCode << 4);

    const yawByte = signalByte(survey, cx, cz, ang, manifest.oneWayLinks);
    records.push({ x: cx, z: cz, flags, yawByte });
  }

  // Sort spatially by 500m grid cell for strong gzip locality
  records.sort((a, b) => {
    const ax = Math.floor(a.x / 500), bx = Math.floor(b.x / 500);
    if (ax !== bx) return ax - bx;
    const az = Math.floor(a.z / 500), bz = Math.floor(b.z / 500);
    if (az !== bz) return az - bz;
    return a.x - b.x || a.z - b.z;
  });

  const buf = encodeSignals(records);
  console.log(
    `[build-seoul-signals] ${records.length} signalized intersections ` +
    `(from ${groups.size} unique, skippedXY=${skippedXY}, roadMatched=${roadMatched}, ` +
    `hasArrow=${arrowCount}, isDiag=${diagCount}, major4Way=${majorCount})`
  );
  return buf;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { out: { type: 'string', default: DEFAULT_BIN }, check: { type: 'boolean' } },
  });
  if (positionals.length > 1) throw Error('Expected one source workbook');
  const buf = buildCity(positionals[0]);
  if (!values.check && fs.existsSync(values.out)) {
    const { total, records } = citySignals(fs.readFileSync(values.out));
    if (records.length < total) throw Error('Output contains OSM signals. Use --out for a city-only file or build-osm-signal-gaps.mjs --xlsx to refresh both.');
  }
  publishSignals(values.out, buf, values.check);
  console.log(values.check ? 'Checked' : 'Wrote', values.out);
}

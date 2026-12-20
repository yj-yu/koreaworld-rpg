// Pure-JS 3D Shapefile (.shp/.dbf) reader and NGII Precision Road Map (정밀도로지도) converter.
// Supports Point/PolyLine/Polygon and 3D Z/M variants (types 0,1,3,5,11,13,15,21,23,25),
// dBASE III/IV (.dbf) with EUC-KR/CP949 and UTF-8 decoding, GRS80 Transverse Mercator
// (EPSG:5185, 5186, 5187, 5188, 5179) to WGS84, and KO-OP local (x, y, z) coordinates.
import { SEOUL_ORIGIN } from '../../src/districts.js';

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

// GRS80 ellipsoid parameters (used by Korea 2000 / EPSG:5185..5188 and EPSG:5179)
const GRS80_A = 6378137.0;
const GRS80_F = 1 / 298.257222101;
const GRS80_E2 = 2 * GRS80_F - GRS80_F * GRS80_F;
const GRS80_EP2 = GRS80_E2 / (1 - GRS80_E2);
const GRS80_E1 = (1 - Math.sqrt(1 - GRS80_E2)) / (1 + Math.sqrt(1 - GRS80_E2));

const M_C0 = 1 - GRS80_E2 / 4 - 3 * GRS80_E2 ** 2 / 64 - 5 * GRS80_E2 ** 3 / 256;
const M_C2 = 3 * GRS80_E2 / 8 + 3 * GRS80_E2 ** 2 / 32 + 45 * GRS80_E2 ** 3 / 1024;
const M_C4 = 15 * GRS80_E2 ** 2 / 256 + 45 * GRS80_E2 ** 3 / 1024;
const M_C6 = 35 * GRS80_E2 ** 3 / 3072;

export const KOREA_CRS = {
  'EPSG:5185': { lat0: 38, lon0: 125, k0: 1.0, x0: 200000, y0: 600000 },
  'EPSG:5186': { lat0: 38, lon0: 127, k0: 1.0, x0: 200000, y0: 600000 },
  'EPSG:5187': { lat0: 38, lon0: 129, k0: 1.0, x0: 200000, y0: 600000 },
  'EPSG:5188': { lat0: 38, lon0: 131, k0: 1.0, x0: 200000, y0: 600000 },
  'EPSG:5179': { lat0: 38, lon0: 127.5, k0: 0.9996, x0: 1000000, y0: 2000000 },
};

function meridionalArc(phi) {
  return GRS80_A * (
    M_C0 * phi -
    M_C2 * Math.sin(2 * phi) +
    M_C4 * Math.sin(4 * phi) -
    M_C6 * Math.sin(6 * phi)
  );
}

/**
 * Normalize CRS string (e.g. "5186" -> "EPSG:5186").
 */
export function normalizeCrs(crs = 'EPSG:5186') {
  const s = String(crs || 'EPSG:5186').trim().toUpperCase();
  if (/^\d{4,5}$/.test(s)) return `EPSG:${s}`;
  return s;
}

/**
 * Detect CRS from a .prj WKT string when available.
 */
export function detectCrsFromPrj(prjText) {
  if (!prjText || typeof prjText !== 'string') return null;
  const s = prjText.toUpperCase();
  for (const code of ['5186', '5179', '5185', '5187', '5188', '4326']) {
    if (s.includes(`"EPSG","${code}"`) || s.includes(`EPSG:${code}`)) return `EPSG:${code}`;
  }
  if (s.includes('GEOGCS') && !s.includes('PROJCS') && s.includes('WGS_1984')) return 'EPSG:4326';
  const lonM = s.match(/PARAMETER\["CENTRAL_MERIDIAN"\s*,\s*([0-9.+-]+)\]/);
  const feM = s.match(/PARAMETER\["FALSE_EASTING"\s*,\s*([0-9.+-]+)\]/);
  const fnM = s.match(/PARAMETER\["FALSE_NORTHING"\s*,\s*([0-9.+-]+)\]/);
  if (lonM && feM && fnM) {
    const lon0 = Number(lonM[1]), fe = Number(feM[1]), fn = Number(fnM[1]);
    if (Math.abs(lon0 - 127.5) < 0.01 && Math.abs(fe - 1000000) < 1 && Math.abs(fn - 2000000) < 1) return 'EPSG:5179';
    if (Math.abs(fe - 200000) < 1 && Math.abs(fn - 600000) < 1) {
      if (Math.abs(lon0 - 127) < 0.01) return 'EPSG:5186';
      if (Math.abs(lon0 - 125) < 0.01) return 'EPSG:5185';
      if (Math.abs(lon0 - 129) < 0.01) return 'EPSG:5187';
      if (Math.abs(lon0 - 131) < 0.01) return 'EPSG:5188';
    }
  }
  return null;
}

/**
 * Heuristic CRS detection from coordinate magnitudes when no .prj is present.
 */
export function detectCrsFromCoords(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'EPSG:5186';
  if (x >= 123 && x <= 133 && y >= 32 && y <= 40) return 'EPSG:4326';
  if (x >= 700000 && x <= 1500000 && y >= 1300000 && y <= 2300000) return 'EPSG:5179';
  return 'EPSG:5186';
}

/**
 * Inverse Transverse Mercator (Korea 2000 EPSG:5185..5188, EPSG:5179) -> WGS84 [lon, lat].
 */
export function tmToWgs84(x, y, crs = 'EPSG:5186') {
  const code = normalizeCrs(crs);
  if (code === 'EPSG:4326') return [x, y];
  const p = KOREA_CRS[code];
  if (!p) throw new Error(`Unsupported CRS: ${crs}`);
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Non-finite projected coordinates');

  const phi0 = p.lat0 * DEG;
  const lam0 = p.lon0 * DEG;
  const M0 = meridionalArc(phi0);
  const M = M0 + (y - p.y0) / p.k0;
  const mu = M / (GRS80_A * M_C0);

  const e1 = GRS80_E1;
  const phi1 = mu +
    (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) +
    (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) +
    (151 * e1 ** 3 / 96) * Math.sin(6 * mu) +
    (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);

  const sin1 = Math.sin(phi1);
  const cos1 = Math.cos(phi1);
  const tan1 = Math.tan(phi1);
  const denom = 1 - GRS80_E2 * sin1 * sin1;
  const N1 = GRS80_A / Math.sqrt(denom);
  const R1 = GRS80_A * (1 - GRS80_E2) / Math.pow(denom, 1.5);
  const T1 = tan1 * tan1;
  const C1 = GRS80_EP2 * cos1 * cos1;
  const D = (x - p.x0) / (N1 * p.k0);

  const D2 = D * D, D3 = D2 * D, D4 = D2 * D2, D5 = D4 * D, D6 = D4 * D2;

  const latRad = phi1 - (N1 * tan1 / R1) * (
    D2 / 2 -
    (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * GRS80_EP2) * D4 / 24 +
    (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * GRS80_EP2 - 3 * C1 * C1) * D6 / 720
  );

  const lonRad = lam0 + (
    D -
    (1 + 2 * T1 + C1) * D3 / 6 +
    (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * GRS80_EP2 + 24 * T1 * T1) * D5 / 120
  ) / cos1;

  return [lonRad * RAD, latRad * RAD];
}

/**
 * Forward Transverse Mercator WGS84 (lat, lon) -> projected [x, y].
 */
export function wgs84ToTm(lat, lon, crs = 'EPSG:5186') {
  const code = normalizeCrs(crs);
  if (code === 'EPSG:4326') return [lon, lat];
  const p = KOREA_CRS[code];
  if (!p) throw new Error(`Unsupported CRS: ${crs}`);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('Non-finite WGS84 coordinates');

  const phi = lat * DEG;
  const lam = lon * DEG;
  const phi0 = p.lat0 * DEG;
  const lam0 = p.lon0 * DEG;
  const sinP = Math.sin(phi);
  const cosP = Math.cos(phi);
  const tanP = Math.tan(phi);

  const N = GRS80_A / Math.sqrt(1 - GRS80_E2 * sinP * sinP);
  const T = tanP * tanP;
  const C = GRS80_EP2 * cosP * cosP;
  const A = cosP * (lam - lam0);
  const M = meridionalArc(phi);
  const M0 = meridionalArc(phi0);

  const A2 = A * A, A3 = A2 * A, A4 = A2 * A2, A5 = A4 * A, A6 = A4 * A2;
  const x = p.x0 + p.k0 * N * (
    A +
    (1 - T + C) * A3 / 6 +
    (5 - 18 * T + T * T + 72 * C - 58 * GRS80_EP2) * A5 / 120
  );
  const y = p.y0 + p.k0 * (
    M - M0 + N * tanP * (
      A2 / 2 +
      (5 - T + 9 * C + 4 * C * C) * A4 / 24 +
      (61 - 58 * T + T * T + 600 * C - 330 * GRS80_EP2) * A6 / 720
    )
  );
  return [x, y];
}

/**
 * Convert WGS84 (lat, lon, elev) into KO-OP local meters [x, y, z].
 */
export function wgs84ToLocal(lat, lon, elev = 0, origin = SEOUL_ORIGIN) {
  return [
    (lon - origin.lon) * origin.kx,
    Number.isFinite(elev) ? elev : 0,
    (origin.lat - lat) * origin.kz,
  ];
}

function toDataView(buf, label) {
  if (!buf) throw new Error(`Invalid ${label} buffer`);
  if (ArrayBuffer.isView(buf)) return new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf instanceof ArrayBuffer) return new DataView(buf);
  throw new Error(`Invalid ${label} buffer`);
}

function ensureBytes(dv, offset, need, label) {
  if (offset < 0 || need < 0 || offset + need > dv.byteLength) {
    throw new Error(`Truncated ${label} at offset ${offset} (need ${need}, length ${dv.byteLength})`);
  }
}

/**
 * Parse an ESRI Shapefile (.shp) binary buffer.
 * Supports Null(0), Point(1), PolyLine(3), Polygon(5), PointZ(11), PolyLineZ(13), PolygonZ(15),
 * PointM(21), PolyLineM(23), PolygonM(25).
 */
export function parseShp(buf) {
  const dv = toDataView(buf, 'SHP');
  ensureBytes(dv, 0, 100, 'SHP header');

  const fileCode = dv.getInt32(0, false);
  if (fileCode !== 9994) throw new Error(`Invalid SHP file code: ${fileCode}`);
  const fileLengthBytes = dv.getInt32(24, false) * 2;
  if (fileLengthBytes < 100 || fileLengthBytes > dv.byteLength) {
    throw new Error(`Truncated SHP body (declared ${fileLengthBytes} bytes, got ${dv.byteLength})`);
  }
  const version = dv.getInt32(28, true);
  if (version !== 1000) throw new Error(`Unsupported SHP version: ${version}`);
  const shapeType = dv.getInt32(32, true);
  const bbox = {
    xmin: dv.getFloat64(36, true),
    ymin: dv.getFloat64(44, true),
    xmax: dv.getFloat64(52, true),
    ymax: dv.getFloat64(60, true),
    zmin: dv.getFloat64(68, true),
    zmax: dv.getFloat64(76, true),
    mmin: dv.getFloat64(84, true),
    mmax: dv.getFloat64(92, true),
  };

  const records = [];
  let offset = 100;
  while (offset < fileLengthBytes) {
    ensureBytes(dv, offset, 8, 'SHP record header');
    const recordNumber = dv.getInt32(offset, false);
    const contentWords = dv.getInt32(offset + 4, false);
    offset += 8;
    const contentBytes = contentWords * 2;
    if (contentBytes < 4) throw new Error(`Invalid SHP record ${recordNumber} length: ${contentBytes}`);
    ensureBytes(dv, offset, contentBytes, `SHP record ${recordNumber}`);

    const recEnd = offset + contentBytes;
    const recType = dv.getInt32(offset, true);
    let geom = null;

    if (recType === 0) {
      geom = null;
    } else if (recType === 1 || recType === 11 || recType === 21) {
      const hasZ = recType === 11;
      const need = hasZ ? 28 : 20;
      if (contentBytes < need) throw new Error(`Truncated Point record ${recordNumber}`);
      const x = dv.getFloat64(offset + 4, true);
      const y = dv.getFloat64(offset + 12, true);
      const z = hasZ ? dv.getFloat64(offset + 20, true) : 0;
      geom = { type: 'Point', hasZ, coordinates: [x, y, Number.isFinite(z) ? z : 0] };
    } else if (recType === 3 || recType === 5 || recType === 13 || recType === 15 || recType === 23 || recType === 25) {
      const isPolygon = recType === 5 || recType === 15 || recType === 25;
      const hasZ = recType === 13 || recType === 15;
      if (contentBytes < 44) throw new Error(`Truncated Poly record ${recordNumber}`);
      const numParts = dv.getInt32(offset + 36, true);
      const numPoints = dv.getInt32(offset + 40, true);
      if (numParts < 0 || numPoints < 0) throw new Error(`Negative counts in SHP record ${recordNumber}`);

      const partsOff = offset + 44;
      const pointsOff = partsOff + numParts * 4;
      const zRangeOff = pointsOff + numPoints * 16;
      const zArrOff = zRangeOff + 16;
      const minEnd = hasZ ? zArrOff + numPoints * 8 : zRangeOff;
      if (minEnd > recEnd) throw new Error(`Truncated Poly vertices in SHP record ${recordNumber}`);

      const parts = new Int32Array(numParts);
      for (let i = 0; i < numParts; i++) parts[i] = dv.getInt32(partsOff + i * 4, true);

      const rings = [];
      for (let p = 0; p < numParts; p++) {
        const start = parts[p];
        const end = p + 1 < numParts ? parts[p + 1] : numPoints;
        if (start < 0 || end < start || end > numPoints) {
          throw new Error(`Invalid part index range [${start}, ${end}) in SHP record ${recordNumber}`);
        }
        const pts = [];
        for (let i = start; i < end; i++) {
          const px = dv.getFloat64(pointsOff + i * 16, true);
          const py = dv.getFloat64(pointsOff + i * 16 + 8, true);
          const pz = hasZ ? dv.getFloat64(zArrOff + i * 8, true) : 0;
          pts.push([px, py, Number.isFinite(pz) ? pz : 0]);
        }
        rings.push(pts);
      }
      geom = { type: isPolygon ? 'Polygon' : 'PolyLine', hasZ, parts: rings };
    } else {
      throw new Error(`Unsupported SHP shape type: ${recType}`);
    }

    records.push({ recordNumber, shapeType: recType, geometry: geom });
    offset = recEnd;
  }

  return { version, shapeType, bbox, records };
}

/**
 * Parse a dBASE III/IV (.dbf) binary buffer with EUC-KR/CP949 or UTF-8 decoding.
 * Supply shapeCount when joining by record number. A deleted row then keeps a null slot
 * so the next feature still gets its own attributes. Standalone reads return live rows.
 */
export function parseDbf(buf, { encoding, shapeCount } = {}) {
  const dv = toDataView(buf, 'DBF');
  ensureBytes(dv, 0, 32, 'DBF header');

  const numRecords = dv.getUint32(4, true);
  if (shapeCount !== undefined && numRecords !== shapeCount) {
    throw new Error(`SHP/DBF record count mismatch: ${shapeCount} shapes, ${numRecords} DBF rows`);
  }
  const headerBytes = dv.getUint16(8, true);
  const recordBytes = dv.getUint16(10, true);
  const ldid = dv.getUint8(29);
  if (headerBytes < 33 || headerBytes > dv.byteLength) {
    throw new Error(`Invalid DBF header size: ${headerBytes}`);
  }
  if (recordBytes < 1) throw new Error(`Invalid DBF record size: ${recordBytes}`);

  const enc = (encoding || (ldid === 0x00 || ldid === 0x4d || ldid === 0x78 ? 'euc-kr' : 'utf-8')).toLowerCase();
  const normalizedEnc = enc === 'cp949' || enc === 'ms949' || enc === 'ks_c_5601-1987' ? 'euc-kr' : enc;
  const decoder = new TextDecoder(normalizedEnc);
  const ascii = new TextDecoder('ascii');
  const bytes = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);

  const fields = [];
  let pos = 32;
  while (pos < headerBytes) {
    if (bytes[pos] === 0x0d) break;
    ensureBytes(dv, pos, 32, 'DBF field descriptor');
    let nameEnd = pos;
    while (nameEnd < pos + 11 && bytes[nameEnd] !== 0) nameEnd++;
    const name = ascii.decode(bytes.subarray(pos, nameEnd)).trim();
    const type = String.fromCharCode(bytes[pos + 11]);
    const length = bytes[pos + 16];
    const decimals = bytes[pos + 17];
    fields.push({ name, type, length, decimals });
    pos += 32;
  }

  if (pos >= headerBytes || bytes[pos] !== 0x0d || fields.reduce((n, f) => n + f.length, 1) > recordBytes) {
    throw new Error('Invalid DBF field layout');
  }
  const expectedBody = headerBytes + numRecords * recordBytes;
  if (expectedBody > dv.byteLength) {
    throw new Error(`Truncated DBF body (expected ${expectedBody} bytes, got ${dv.byteLength})`);
  }

  const rows = [];
  for (let r = 0; r < numRecords; r++) {
    const base = headerBytes + r * recordBytes;
    if (bytes[base] === 0x2a) {
      if (shapeCount !== undefined) rows.push(null);
      continue;
    }
    const row = {};
    let fOff = base + 1;
    for (const f of fields) {
      const raw = decoder.decode(bytes.subarray(fOff, fOff + f.length)).replace(/\0+$/, '').trim();
      fOff += f.length;
      if (f.type === 'N' || f.type === 'F') {
        const n = raw === '' ? null : Number(raw);
        row[f.name] = Number.isFinite(n) ? n : null;
      } else if (f.type === 'L') {
        row[f.name] = raw === 'T' || raw === 't' || raw === 'Y' || raw === 'y';
      } else {
        row[f.name] = raw;
      }
    }
    rows.push(row);
  }

  return { fields, rows, encoding: normalizedEnc };
}

/**
 * Case-insensitive attribute getter for NGII DBF rows.
 */
function pickAttr(row, ...names) {
  if (!row) return undefined;
  for (const n of names) {
    if (row[n] !== undefined) return row[n];
    const lo = n.toLowerCase();
    for (const k of Object.keys(row)) {
      if (k.toLowerCase() === lo) return row[k];
    }
  }
  return undefined;
}

/**
 * Detect standard NGII Precision Road Map layer name from filename.
 */
export function detectNgiiLayer(filename) {
  const base = String(filename || '').replace(/^.*[/\\]/, '').replace(/\.[^.]+$/, '').toUpperCase();
  if (/A1_NODE/.test(base)) return 'A1_NODE';
  if (/A2_LINK/.test(base)) return 'A2_LINK';
  if (/B2_SURFACELINEMARK/.test(base)) return 'B2_SURFACELINEMARK';
  if (/B3_SURFACEMARK/.test(base)) return 'B3_SURFACEMARK';
  if (/C1_TRAFFICLIGHT/.test(base)) return 'C1_TRAFFICLIGHT';
  return null;
}

function round3(v) {
  return Math.round(v * 1000) / 1000;
}

function projectPoint(pt, crs, origin) {
  const [lon, lat] = tmToWgs84(pt[0], pt[1], crs);
  const elev = Number.isFinite(pt[2]) ? pt[2] : 0;
  const [x, y, z] = wgs84ToLocal(lat, lon, elev, origin);
  return { lon, lat, elev, local: [round3(x), round3(y), round3(z)] };
}

function pointInBbox(lat, lon, bbox) {
  if (!bbox) return true;
  return lat >= bbox[0] && lat <= bbox[2] && lon >= bbox[1] && lon <= bbox[3];
}

/**
 * Convert parsed SHP + DBF features for a single NGII Precision Road Map layer
 * into normalized KO-OP local 3D structures.
 */
export function convertNgiiLayer(layerName, shp, dbf, { crs = 'EPSG:5186', origin = SEOUL_ORIGIN, bbox = null } = {}) {
  const rows = dbf?.rows || [];
  const out = [];
  let minZ = Infinity;
  let maxZ = -Infinity;

  const trackZ = elev => {
    if (Number.isFinite(elev)) {
      if (elev < minZ) minZ = elev;
      if (elev > maxZ) maxZ = elev;
    }
  };

  for (let i = 0; i < shp.records.length; i++) {
    const geom = shp.records[i].geometry;
    if (!geom || rows[i] === null) continue;
    const row = rows[i] || {};

    if (layerName === 'A1_NODE' && geom.type === 'Point') {
      const p = projectPoint(geom.coordinates, crs, origin);
      if (!pointInBbox(p.lat, p.lon, bbox)) continue;
      trackZ(p.elev);
      out.push({
        id: String(pickAttr(row, 'ID', 'NodeID') ?? ''),
        nodeType: Number(pickAttr(row, 'NodeType') ?? 0) || 0,
        itsNodeId: String(pickAttr(row, 'ITSNodeID') ?? ''),
        lat: Number(p.lat.toFixed(7)),
        lon: Number(p.lon.toFixed(7)),
        pos: p.local,
      });
    } else if (layerName === 'A2_LINK' && geom.type === 'PolyLine') {
      const pts = [];
      let inBox = !bbox;
      let linkMinZ = Infinity, linkMaxZ = -Infinity;
      for (const part of geom.parts) {
        for (const rawPt of part) {
          const p = projectPoint(rawPt, crs, origin);
          if (bbox && pointInBbox(p.lat, p.lon, bbox)) inBox = true;
          pts.push(p.local);
          trackZ(p.elev);
          if (p.elev < linkMinZ) linkMinZ = p.elev;
          if (p.elev > linkMaxZ) linkMaxZ = p.elev;
        }
      }
      if (!pts.length || !inBox) continue;
      const roadType = Number(pickAttr(row, 'RoadType') ?? 1) || 1;
      const linkType = Number(pickAttr(row, 'LinkType') ?? 1) || 1;
      const maxSpeed = Number(pickAttr(row, 'MaxSpeed') ?? 0) || 0;
      const laneNo = Number(pickAttr(row, 'LaneNo') ?? 1) || 1;
      out.push({
        id: String(pickAttr(row, 'ID', 'LinkID') ?? ''),
        fromNodeId: String(pickAttr(row, 'FromNodeID') ?? ''),
        toNodeId: String(pickAttr(row, 'ToNodeID') ?? ''),
        roadType,
        linkType,
        laneNo,
        maxSpeed,
        length: Number(pickAttr(row, 'Length') ?? 0) || 0,
        isOverpass: roadType === 5 || roadType === 3 || linkType === 4,
        isUnderpass: roadType === 4 || roadType === 2 || linkType === 5,
        elevRange: [round3(linkMinZ), round3(linkMaxZ)],
        pts,
      });
    } else if (layerName === 'B2_SURFACELINEMARK' && geom.type === 'PolyLine') {
      const pts = [];
      let inBox = !bbox;
      for (const part of geom.parts) {
        for (const rawPt of part) {
          const p = projectPoint(rawPt, crs, origin);
          if (bbox && pointInBbox(p.lat, p.lon, bbox)) inBox = true;
          pts.push(p.local);
          trackZ(p.elev);
        }
      }
      if (!pts.length || !inBox) continue;
      const kind = String(pickAttr(row, 'Kind', 'KIND') ?? '').trim();
      const type = String(pickAttr(row, 'Type', 'TYPE') ?? '').trim();
      const isStopLine = kind === '530' || type === '530';
      out.push({
        id: String(pickAttr(row, 'ID') ?? ''),
        type,
        kind,
        isStopLine,
        rLinkId: String(pickAttr(row, 'R_LinkID') ?? ''),
        lLinkId: String(pickAttr(row, 'L_LinkID') ?? ''),
        pts,
      });
    } else if (layerName === 'B3_SURFACEMARK' && (geom.type === 'Polygon' || geom.type === 'PolyLine')) {
      const rings = [];
      let sumX = 0, sumY = 0, sumZ = 0, cnt = 0;
      let inBox = !bbox;
      for (const part of geom.parts) {
        const ring = [];
        for (const rawPt of part) {
          const p = projectPoint(rawPt, crs, origin);
          if (bbox && pointInBbox(p.lat, p.lon, bbox)) inBox = true;
          ring.push(p.local);
          sumX += p.local[0];
          sumY += p.local[1];
          sumZ += p.local[2];
          cnt++;
          trackZ(p.elev);
        }
        if (ring.length) rings.push(ring);
      }
      if (!cnt || !inBox) continue;
      const kind = String(pickAttr(row, 'Kind', 'KIND') ?? '').trim();
      const type = String(pickAttr(row, 'Type', 'TYPE') ?? '').trim();
      const isCrosswalk = kind === '5321' || kind === '532' || kind === '5322' || type === '4';
      const isTurnArrow = /^537\d?$/.test(kind) || type === '1';
      out.push({
        id: String(pickAttr(row, 'ID') ?? ''),
        type,
        kind,
        isCrosswalk,
        isTurnArrow,
        linkId: String(pickAttr(row, 'LinkID') ?? ''),
        center: [round3(sumX / cnt), round3(sumY / cnt), round3(sumZ / cnt)],
        rings,
      });
    } else if (layerName === 'C1_TRAFFICLIGHT' && geom.type === 'Point') {
      const p = projectPoint(geom.coordinates, crs, origin);
      if (!pointInBbox(p.lat, p.lon, bbox)) continue;
      trackZ(p.elev);
      out.push({
        id: String(pickAttr(row, 'ID') ?? ''),
        type: String(pickAttr(row, 'Type', 'TYPE') ?? '').trim(),
        subType: String(pickAttr(row, 'SubType') ?? '').trim(),
        linkId: String(pickAttr(row, 'LinkID') ?? ''),
        postId: String(pickAttr(row, 'PostID') ?? ''),
        lat: Number(p.lat.toFixed(7)),
        lon: Number(p.lon.toFixed(7)),
        pos: p.local,
      });
    }
  }

  return {
    layer: layerName,
    items: out,
    elevRange: Number.isFinite(minZ) ? { min: round3(minZ), max: round3(maxZ) } : null,
  };
}

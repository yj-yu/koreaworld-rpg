// Unit tests for NGII Precision Road Map (정밀도로지도) pure-JS 3D SHP/DBF parser and importer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { zipSync } from 'three/addons/libs/fflate.module.js';
import path from 'node:path';
import {
  tmToWgs84,
  wgs84ToTm,
  wgs84ToLocal,
  parseShp,
  parseDbf,
  detectCrsFromPrj,
  detectNgiiLayer,
} from '../scripts/lib/ngii-hdmap.js';
import { importNgiiHdmapDir } from '../scripts/import-ngii-hdmap.mjs';
import { SEOUL_ORIGIN } from '../src/districts.js';

function haversineM(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Synthetic ESRI 3D Shapefile (.shp) writer for tests (PointZ=11, PolyLineZ=13, PolygonZ=15)
function buildShp(shapeType, geometries) {
  const recChunks = [];
  let xmin = Infinity, ymin = Infinity, xmax = -Infinity, ymax = -Infinity;
  let zmin = Infinity, zmax = -Infinity;
  const track = ([x, y, z = 0]) => {
    if (x < xmin) xmin = x;
    if (x > xmax) xmax = x;
    if (y < ymin) ymin = y;
    if (y > ymax) ymax = y;
    if (z < zmin) zmin = z;
    if (z > zmax) zmax = z;
  };

  for (let idx = 0; idx < geometries.length; idx++) {
    const g = geometries[idx];
    let body;
    if (shapeType === 11) {
      track(g);
      body = new ArrayBuffer(36);
      const dv = new DataView(body);
      dv.setInt32(0, 11, true);
      dv.setFloat64(4, g[0], true);
      dv.setFloat64(12, g[1], true);
      dv.setFloat64(20, g[2] ?? 0, true);
      dv.setFloat64(28, 0, true);
    } else if (shapeType === 13 || shapeType === 15) {
      const parts = g;
      const numParts = parts.length;
      const flat = parts.flat();
      const numPoints = flat.length;
      let rxmin = Infinity, rymin = Infinity, rxmax = -Infinity, rymax = -Infinity;
      let rzmin = Infinity, rzmax = -Infinity;
      for (const pt of flat) {
        track(pt);
        if (pt[0] < rxmin) rxmin = pt[0];
        if (pt[0] > rxmax) rxmax = pt[0];
        if (pt[1] < rymin) rymin = pt[1];
        if (pt[1] > rymax) rymax = pt[1];
        const z = pt[2] ?? 0;
        if (z < rzmin) rzmin = z;
        if (z > rzmax) rzmax = z;
      }
      const len = 44 + numParts * 4 + numPoints * 16 + 16 + numPoints * 8;
      body = new ArrayBuffer(len);
      const dv = new DataView(body);
      dv.setInt32(0, shapeType, true);
      dv.setFloat64(4, rxmin, true);
      dv.setFloat64(12, rymin, true);
      dv.setFloat64(20, rxmax, true);
      dv.setFloat64(28, rymax, true);
      dv.setInt32(36, numParts, true);
      dv.setInt32(40, numPoints, true);
      let off = 44;
      let pIdx = 0;
      for (const part of parts) {
        dv.setInt32(off, pIdx, true);
        off += 4;
        pIdx += part.length;
      }
      for (const pt of flat) {
        dv.setFloat64(off, pt[0], true);
        dv.setFloat64(off + 8, pt[1], true);
        off += 16;
      }
      dv.setFloat64(off, rzmin, true);
      dv.setFloat64(off + 8, rzmax, true);
      off += 16;
      for (const pt of flat) {
        dv.setFloat64(off, pt[2] ?? 0, true);
        off += 8;
      }
    } else {
      throw new Error(`Unsupported synthetic shapeType ${shapeType}`);
    }

    const rec = new Uint8Array(8 + body.byteLength);
    const rdv = new DataView(rec.buffer);
    rdv.setInt32(0, idx + 1, false);
    rdv.setInt32(4, body.byteLength / 2, false);
    rec.set(new Uint8Array(body), 8);
    recChunks.push(rec);
  }

  const totalBytes = 100 + recChunks.reduce((s, c) => s + c.byteLength, 0);
  const out = new Uint8Array(totalBytes);
  const hdv = new DataView(out.buffer);
  hdv.setInt32(0, 9994, false);
  hdv.setInt32(24, totalBytes / 2, false);
  hdv.setInt32(28, 1000, true);
  hdv.setInt32(32, shapeType, true);
  hdv.setFloat64(36, xmin, true);
  hdv.setFloat64(44, ymin, true);
  hdv.setFloat64(52, xmax, true);
  hdv.setFloat64(60, ymax, true);
  hdv.setFloat64(68, zmin, true);
  hdv.setFloat64(76, zmax, true);

  let off = 100;
  for (const c of recChunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

// Synthetic dBASE III (.dbf) writer for tests (supports raw Uint8Array values for CP949 tests)
function buildDbf(fields, rows, { ldid = 0x57 } = {}) {
  const headerBytes = 32 + fields.length * 32 + 1;
  const recordBytes = 1 + fields.reduce((s, f) => s + f.length, 0);
  const totalBytes = headerBytes + rows.length * recordBytes + 1;
  const out = new Uint8Array(totalBytes);
  const dv = new DataView(out.buffer);
  const enc = new TextEncoder();

  out[0] = 0x03;
  dv.setUint32(4, rows.length, true);
  dv.setUint16(8, headerBytes, true);
  dv.setUint16(10, recordBytes, true);
  out[29] = ldid;

  let pos = 32;
  for (const f of fields) {
    const nb = enc.encode(f.name).subarray(0, 10);
    out.set(nb, pos);
    out[pos + 11] = f.type.charCodeAt(0);
    out[pos + 16] = f.length;
    out[pos + 17] = f.decimals || 0;
    pos += 32;
  }
  out[pos] = 0x0d;

  for (let r = 0; r < rows.length; r++) {
    let base = headerBytes + r * recordBytes;
    out[base] = 0x20;
    let fOff = base + 1;
    for (const f of fields) {
      out.fill(0x20, fOff, fOff + f.length);
      const val = rows[r][f.name];
      if (val instanceof Uint8Array) {
        out.set(val.subarray(0, f.length), fOff);
      } else if (val !== undefined && val !== null) {
        const b = enc.encode(String(val)).subarray(0, f.length);
        out.set(b, fOff);
      }
      fOff += f.length;
    }
  }
  out[totalBytes - 1] = 0x1a;
  return out;
}

// 1. EPSG:5186 and EPSG:5179 -> WGS84 coordinate accuracy (< 1 m vs real Seoul reference points)
{
  // Seoul City Hall (37.5665, 126.9780) known EPSG:5186 reference: (198056.37, 551885.03)
  const [lonCH, latCH] = tmToWgs84(198056.37, 551885.03, 'EPSG:5186');
  const errCH = haversineM(37.5665, 126.9780, latCH, lonCH);
  assert.ok(errCH < 1.0, `Seoul City Hall EPSG:5186 error ${errCH}m >= 1m`);

  // Gangnam Station (37.49795, 127.02762) known EPSG:5186 reference: (202442.38, 544276.96)
  const [lonGN, latGN] = tmToWgs84(202442.38, 544276.96, 'EPSG:5186');
  const errGN = haversineM(37.49795, 127.02762, latGN, lonGN);
  assert.ok(errGN < 1.0, `Gangnam Station EPSG:5186 error ${errGN}m >= 1m`);

  // Roundtrip across Korea (Seoul, Busan, Jeju, Gangneung) for EPSG:5186 and EPSG:5179
  const pts = [
    [37.5665, 126.9780],
    [35.1796, 129.0756],
    [33.4996, 126.5312],
    [37.7519, 128.8761],
  ];
  for (const crs of ['EPSG:5186', 'EPSG:5179']) {
    for (const [lat, lon] of pts) {
      const [x, y] = wgs84ToTm(lat, lon, crs);
      const [lon2, lat2] = tmToWgs84(x, y, crs);
      const err = haversineM(lat, lon, lat2, lon2);
      assert.ok(err < 0.01, `${crs} roundtrip error ${err}m >= 0.01m`);
    }
  }

  // KO-OP local coordinates at Seoul origin should be (0, elev, 0)
  const [lx, ly, lz] = wgs84ToLocal(SEOUL_ORIGIN.lat, SEOUL_ORIGIN.lon, 31.2, SEOUL_ORIGIN);
  assert.ok(Math.abs(lx) < 1e-6 && Math.abs(ly - 31.2) < 1e-6 && Math.abs(lz) < 1e-6);
}

// 2. .prj CRS detection and NGII layer detection
{
  assert.equal(detectCrsFromPrj('PROJCS["Korea_2000_Central_Belt_2010",AUTHORITY["EPSG","5186"]]'), 'EPSG:5186');
  assert.equal(detectCrsFromPrj('PROJCS["Korea_2000_Unified_CS",PARAMETER["central_meridian",127.5],PARAMETER["false_easting",1000000],PARAMETER["false_northing",2000000]]'), 'EPSG:5179');
  assert.equal(detectNgiiLayer('11680_A2_LINK.shp'), 'A2_LINK');
  assert.equal(detectNgiiLayer('B2_SURFACELINEMARK.SHP'), 'B2_SURFACELINEMARK');
  assert.equal(detectNgiiLayer('C1_TRAFFICLIGHT_SEOUL.shp'), 'C1_TRAFFICLIGHT');
  assert.equal(detectNgiiLayer('UNKNOWN_LAYER.shp'), null);
}

// 3. CP949/EUC-KR Korean text decoding in .dbf
{
  // "강남대로" in EUC-KR/CP949
  const gangnamEucKr = new Uint8Array([0xb0, 0xad, 0xb3, 0xb2, 0xb4, 0xeb, 0xb7, 0xce]);
  const dbfBuf = buildDbf(
    [{ name: 'ID', type: 'C', length: 12 }, { name: 'RoadName', type: 'C', length: 20 }],
    [{ ID: 'L001', RoadName: gangnamEucKr }],
    { ldid: 0x00 }
  );
  const parsed = parseDbf(dbfBuf);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].RoadName, '강남대로');
}

// 4. End-to-end synthetic 3D SHP/DBF import across all 5 NGII layers
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ngii-hdmap-test-'));
try {
  const [gx, gy] = wgs84ToTm(37.49795, 127.02762, 'EPSG:5186');
  const prj5186 = 'PROJCS["Korea_2000_Central_Belt_2010",AUTHORITY["EPSG","5186"]]';

  // A1_NODE (PointZ)
  fs.writeFileSync(path.join(tmpDir, 'A1_NODE.shp'), buildShp(11, [
    [gx, gy, 21.5],
    [gx + 10, gy + 20, 99], // deleted in the DBF, which keeps the physical row
    [gx + 80, gy + 120, 29.8],
  ]));
  const nodeTable = buildDbf(
    [{ name: 'ID', type: 'C', length: 16 }, { name: 'NodeType', type: 'N', length: 4 }],
    [{ ID: 'N001', NodeType: 1 }, { ID: 'deleted', NodeType: 7 }, { ID: 'N002', NodeType: 4 }]
  );
  const nodeView = new DataView(nodeTable.buffer);
  nodeTable[nodeView.getUint16(8, true) + nodeView.getUint16(10, true)] = 0x2a;
  assert.deepEqual(parseDbf(nodeTable).rows.map(r => r.ID), ['N001', 'N002']);
  assert.equal(parseDbf(nodeTable, { shapeCount: 3 }).rows[1], null);
  assert.throws(() => parseDbf(nodeTable, { shapeCount: 2 }), /record count mismatch/);
  fs.writeFileSync(path.join(tmpDir, 'A1_NODE.dbf'), nodeTable);
  fs.writeFileSync(path.join(tmpDir, 'A1_NODE.prj'), prj5186);

  // A2_LINK (PolyLineZ: 3D overpass ramp climbing from 21.5m to 29.8m)
  fs.writeFileSync(path.join(tmpDir, 'A2_LINK.shp'), buildShp(13, [
    [[[gx, gy, 21.5], [gx + 40, gy + 60, 26.2], [gx + 80, gy + 120, 29.8]]],
  ]));
  fs.writeFileSync(path.join(tmpDir, 'A2_LINK.dbf'), buildDbf(
    [
      { name: 'ID', type: 'C', length: 16 },
      { name: 'FromNodeID', type: 'C', length: 16 },
      { name: 'ToNodeID', type: 'C', length: 16 },
      { name: 'RoadType', type: 'N', length: 4 },
      { name: 'LinkType', type: 'N', length: 4 },
      { name: 'LaneNo', type: 'N', length: 4 },
      { name: 'MaxSpeed', type: 'N', length: 4 },
      { name: 'Length', type: 'N', length: 8, decimals: 2 },
    ],
    [{ ID: 'L001', FromNodeID: 'N001', ToNodeID: 'N002', RoadType: 5, LinkType: 4, LaneNo: 2, MaxSpeed: 60, Length: 144.2 }]
  ));

  // B2_SURFACELINEMARK (PolyLineZ: 1 stop line Kind=530 + 1 lane line Kind=501)
  fs.writeFileSync(path.join(tmpDir, 'B2_SURFACELINEMARK.shp'), buildShp(13, [
    [[[gx - 5, gy - 2, 21.5], [gx + 5, gy - 2, 21.5]]],
    [[[gx, gy, 21.5], [gx, gy + 40, 22.0]]],
  ]));
  fs.writeFileSync(path.join(tmpDir, 'B2_SURFACELINEMARK.dbf'), buildDbf(
    [{ name: 'ID', type: 'C', length: 16 }, { name: 'Type', type: 'C', length: 6 }, { name: 'Kind', type: 'C', length: 6 }, { name: 'R_LinkID', type: 'C', length: 16 }],
    [
      { ID: 'SL01', Type: '530', Kind: '530', R_LinkID: 'L001' },
      { ID: 'LL01', Type: '211', Kind: '501', R_LinkID: 'L001' },
    ]
  ));

  // B3_SURFACEMARK (PolygonZ: 1 crosswalk Kind=5321 + 1 turn arrow Kind=5371)
  fs.writeFileSync(path.join(tmpDir, 'B3_SURFACEMARK.shp'), buildShp(15, [
    [[[gx - 6, gy - 4, 21.5], [gx + 6, gy - 4, 21.5], [gx + 6, gy - 8, 21.5], [gx - 6, gy - 8, 21.5], [gx - 6, gy - 4, 21.5]]],
    [[[gx - 1, gy + 5, 21.6], [gx + 1, gy + 5, 21.6], [gx + 1, gy + 9, 21.6], [gx - 1, gy + 9, 21.6], [gx - 1, gy + 5, 21.6]]],
  ]));
  fs.writeFileSync(path.join(tmpDir, 'B3_SURFACEMARK.dbf'), buildDbf(
    [{ name: 'ID', type: 'C', length: 16 }, { name: 'Type', type: 'C', length: 4 }, { name: 'Kind', type: 'C', length: 6 }, { name: 'LinkID', type: 'C', length: 16 }],
    [
      { ID: 'CW01', Type: '4', Kind: '5321', LinkID: 'L001' },
      { ID: 'TA01', Type: '1', Kind: '5371', LinkID: 'L001' },
    ]
  ));

  // C1_TRAFFICLIGHT (PointZ: mounted signal head at 27.4m elevation)
  fs.writeFileSync(path.join(tmpDir, 'C1_TRAFFICLIGHT.shp'), buildShp(11, [
    [gx + 4, gy - 1, 27.4],
  ]));
  fs.writeFileSync(path.join(tmpDir, 'C1_TRAFFICLIGHT.dbf'), buildDbf(
    [{ name: 'ID', type: 'C', length: 16 }, { name: 'Type', type: 'C', length: 4 }, { name: 'LinkID', type: 'C', length: 16 }],
    [{ ID: 'TL01', Type: '1', LinkID: 'L001' }]
  ));

  const result = importNgiiHdmapDir(tmpDir);
  assert.equal(result.source, 'ngii-hdmap');
  assert.equal(result.license, 'KOGL Type 1');
  assert.equal(result.measured, true);
  assert.equal(result.crs, 'EPSG:5186');

  assert.equal(result.stats.nodes, 2);
  assert.deepEqual(result.layers.nodes.map(r => [r.id, r.nodeType, r.pos[1]]), [['N001', 1, 21.5], ['N002', 4, 29.8]]);
  assert.equal(result.stats.links, 1);
  assert.equal(result.stats.lineMarks, 2);
  assert.equal(result.stats.stopLines, 1);
  assert.equal(result.stats.surfaceMarks, 2);
  assert.equal(result.stats.crosswalks, 1);
  assert.equal(result.stats.turnArrows, 1);
  assert.equal(result.stats.signals, 1);
  assert.equal(result.stats.elevRange.min, 21.5);
  assert.equal(result.stats.elevRange.max, 29.8);

  const link = result.layers.links[0];
  assert.equal(link.isOverpass, true);
  assert.equal(link.isUnderpass, false);
  assert.equal(link.maxSpeed, 60);
  assert.equal(link.laneNo, 2);
  assert.deepEqual(link.elevRange, [21.5, 29.8]);
  assert.equal(link.pts[0][1], 21.5);
  assert.equal(link.pts[2][1], 29.8);

  assert.equal(result.layers.stopLines[0].id, 'SL01');
  assert.equal(result.layers.crosswalks[0].id, 'CW01');
  assert.equal(result.layers.turnArrows[0].id, 'TA01');
  assert.equal(result.layers.signals[0].id, 'TL01');
  assert.equal(result.layers.signals[0].pos[1], 27.4);
  assert.equal(result.layers.signals[0].linkId, 'L001');

  // Reuse the survey fixture for the public GeoJSON exporter. It runs
  // without the original survey archive or a network connection.
  const share = fileURLToPath(new URL('../scripts/share-ngii-layer.mjs', import.meta.url));
  const run = (...args) => execFileSync(process.execPath, [share, ...args], { cwd: tmpDir, stdio: 'pipe' });
  const readLayer = name => JSON.parse(gunzipSync(fs.readFileSync(path.join(tmpDir, name))));
  const files = ['A1_NODE.shp', 'A1_NODE.dbf', 'A1_NODE.prj'];
  const archive = Object.fromEntries(files.map(name => [name, fs.readFileSync(path.join(tmpDir, name))]));
  fs.writeFileSync(path.join(tmpDir, 'nodes.zip'), zipSync(archive));
  const args = ['nodes.zip', '--out=nodes.geojson.gz', '--drop=NodeType'];
  run(...args);
  const nodes = readLayer('nodes.geojson.gz');
  assert.equal(nodes.type, 'FeatureCollection');
  assert.equal(nodes.features.length, 2);
  assert.deepEqual(nodes.features[0], {
    type: 'Feature', properties: { ID: 'N001' },
    geometry: { type: 'Point', coordinates: [127.02762, 37.49795] },
  });
  assert.equal(nodes.features[1].properties.ID, 'N002');
  const second = tmToWgs84(gx + 80, gy + 120, 'EPSG:5186');
  assert.deepEqual(nodes.features[1].geometry.coordinates, second.map(x => +x.toFixed(6)));
  run(...args, '--check');
  const doubled = { 'A055_P.shp': archive['A1_NODE.shp'], 'A055_P.dbf.dbf': nodeTable, 'A055_P.prj': archive['A1_NODE.prj'] };
  fs.writeFileSync(path.join(tmpDir, 'double.zip'), zipSync(doubled));
  run('double.zip', '--out=double.geojson.gz', '--drop=NodeType');
  assert.deepEqual(readLayer('double.geojson.gz').features, nodes.features);
  assert.throws(() => run(...args.slice(0, 2), '--check'), /differs from rebuild/);

  // The arrow builder receives the same physical row numbers as the public exporter.
  const arrowScript = fileURLToPath(new URL('../scripts/build-seoul-turn-arrows.mjs', import.meta.url));
  const arrow = (...a) => execFileSync(process.execPath, [arrowScript, ...a], { cwd: tmpDir, stdio: 'pipe' });
  const table = buildDbf([
    { name: 'VIEW_CDE', type: 'C', length: 3 }, { name: 'EVE_CDE', type: 'C', length: 3 },
    { name: 'A055_KND_C', type: 'C', length: 3 }, { name: 'DRN', type: 'N', length: 4 },
  ], [null, 45, 0].map(DRN => ({ VIEW_CDE: '002', EVE_CDE: '001', A055_KND_C: '007', DRN })));
  const header = new DataView(table.buffer);
  table[header.getUint16(8, true) + header.getUint16(10, true)] = 0x2a;
  fs.writeFileSync(path.join(tmpDir, 'A055_P.shp'), archive['A1_NODE.shp']);
  fs.writeFileSync(path.join(tmpDir, 'A055_P.dbf.dbf'), table);
  arrow('--dir', '.', '--out', '표시.bin');
  const built = fs.readFileSync(path.join(tmpDir, '표시.bin'));
  assert.equal(built.readUInt32LE(8), 1, 'a missing angle differs from a measured zero');
  const [x, , z] = wgs84ToLocal(second[1], second[0]);
  assert.equal(built.readInt32LE(28), Math.round(x * 10));
  assert.equal(built.readInt32LE(32), Math.round(z * 10));
  assert.equal(built.readUInt16LE(36), 0);
  arrow('--reindex', '표시.bin', '--out', '표시.bin');
  assert.deepEqual(fs.readFileSync(path.join(tmpDir, '표시.bin')), built);
  fs.writeFileSync(path.join(tmpDir, 'short.bin'), built.subarray(0, -1));
  assert.throws(() => arrow('--reindex', 'short.bin', '--out', '표시.bin'), /Truncated/);
  assert.deepEqual(fs.readFileSync(path.join(tmpDir, '표시.bin')), built);

  // A058_L uses the same deletion marker. Keep only the two surviving lane styles.
  const laneScript = fileURLToPath(new URL('../scripts/build-seoul-lines.mjs', import.meta.url));
  const laneRows = buildDbf(['STAT_CDE', 'VIEW_CDE', 'EVE_CDE', 'A058_KND_C', 'A058_KND2_'].map(name => ({ name, type: 'C', length: 3 })),
    ['012', '017', '014'].map(A058_KND_C => ({ STAT_CDE: '001', VIEW_CDE: '002', EVE_CDE: '001', A058_KND_C, A058_KND2_: '001' })));
  const laneHeader = new DataView(laneRows.buffer);
  laneRows[laneHeader.getUint16(8, true) + laneHeader.getUint16(10, true)] = 0x2a;
  fs.writeFileSync(path.join(tmpDir, 'A058_L.shp'), buildShp(13,
    [0, 50, 100].map(dx => [[[gx + dx, gy, 0], [gx + dx, gy + 30, 0]]])));
  fs.writeFileSync(path.join(tmpDir, 'A058_L.dbf'), laneRows);
  fs.writeFileSync(path.join(tmpDir, 'A058_L.prj'), 'PARAMETER["False_Northing",600000]');
  execFileSync(process.execPath, [laneScript, '.', '--write'], { cwd: tmpDir, stdio: 'pipe' });
  const lanes = JSON.parse(fs.readFileSync(path.join(tmpDir, 'public/data/seoul-lines/index.json'), 'utf8'));
  assert.deepEqual(lanes.source.counts, { 12: 1, 14: 1 });
  execFileSync(process.execPath, [laneScript, '.'], { cwd: tmpDir, stdio: 'pipe' });

  // Seoul point tables use Korean headers and may contain rows without XY.
  const sheet = '<worksheet><sheetData>' +
    '<row><c r="A1" t="inlineStr"><is><t>X좌표</t></is></c><c r="B1" t="inlineStr"><is><t>Y좌표</t></is></c></row>' +
    '<row><c r="A2"><v>200000</v></c><c r="B2"><v>600000</v></c></row>' +
    '<row><c r="A3"><v>200000</v></c></row></sheetData></worksheet>';
  fs.writeFileSync(path.join(tmpDir, '서울.xlsx'), zipSync({ 'xl/worksheets/sheet1.xml': Buffer.from(sheet) }));
  run('서울.xlsx', '--out=points.geojson.gz');
  const points = readLayer('points.geojson.gz');
  assert.equal(points.layers[0].rows_without_xy, 1);
  assert.deepEqual(points.features.map(f => f.geometry.coordinates), [[127, 38]]);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

// 5. Truncated/corrupted buffer error handling
{
  assert.throws(() => parseShp(new Uint8Array(10)), /Truncated SHP header/);
  assert.throws(() => parseShp(new Uint8Array(100)), /Invalid SHP file code/);
  const validShp = buildShp(11, [[200000, 550000, 25]]);
  assert.throws(() => parseShp(validShp.subarray(0, validShp.byteLength - 8)), /Truncated SHP/);

  assert.throws(() => parseDbf(new Uint8Array(10)), /Truncated DBF header/);
  const validDbf = buildDbf([{ name: 'ID', type: 'C', length: 8 }], [{ ID: 'A1' }]);
  const invalidWidth = validDbf.slice();
  invalidWidth[32 + 16] = 9;
  assert.throws(() => parseDbf(invalidWidth), /field layout/);
  assert.throws(() => parseDbf(validDbf.subarray(0, validDbf.byteLength - 4)), /Truncated DBF body/);
}

// 6. Zero banned punctuation (U+2014, U+2013, U+00B7) in new files
{
  for (const rel of ['scripts/lib/ngii-hdmap.js', 'scripts/import-ngii-hdmap.mjs', 'docs/NGII-HDMAP-GUIDE.md']) {
    const txt = fs.readFileSync(rel, 'utf8');
    assert.equal(txt.match(/[\u00b7\u2013\u2014]/g), null, `Banned punctuation found in ${rel}`);
  }
}

console.log('[PASS] ngii-hdmap-importer: 3D SHP/DBF, EPSG:5186/5179 accuracy, 5 NGII layers, GeoJSON from SHP and XLSX, CP949, bounds & hygiene');

#!/usr/bin/env node
// 국토지리정보원(NGII) 정밀도로지도 SHP 임포터 -> provenance-tagged JSON
// 사용법: node scripts/import-ngii-hdmap.mjs [--dir=raw/ngii-hdmap] [--out=raw/ngii-hdmap/hdmap.json] [--srs=EPSG:5186] [--encoding=euc-kr] [--bbox=S,W,N,E]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEOUL_ORIGIN } from '../src/districts.js';
import {
  parseShp,
  parseDbf,
  detectNgiiLayer,
  detectCrsFromPrj,
  detectCrsFromCoords,
  normalizeCrs,
  convertNgiiLayer,
} from './lib/ngii-hdmap.js';

function walkShpFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkShpFiles(full, out);
    else if (entry.isFile() && /\.shp$/i.test(entry.name)) out.push(full);
  }
  return out;
}

function readSibling(shpPath, ext) {
  const base = shpPath.slice(0, -4);
  for (const cand of [base + ext, base + ext.toUpperCase()]) {
    if (fs.existsSync(cand)) return cand;
  }
  return null;
}

/**
 * Import all standard NGII Precision Road Map SHP layers from a directory.
 */
export function importNgiiHdmapDir(dir, { srs = '', encoding = '', bbox = null, origin = SEOUL_ORIGIN } = {}) {
  const shpFiles = walkShpFiles(dir);
  const layers = {
    nodes: [],
    links: [],
    lineMarks: [],
    stopLines: [],
    surfaceMarks: [],
    crosswalks: [],
    turnArrows: [],
    signals: [],
  };
  const filesRead = [];
  const crsSeen = new Set();
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const shpPath of shpFiles) {
    const layerName = detectNgiiLayer(shpPath);
    if (!layerName) continue;

    const shpBuf = fs.readFileSync(shpPath);
    const shp = parseShp(shpBuf);

    const dbfPath = readSibling(shpPath, '.dbf');
    const cpgPath = readSibling(shpPath, '.cpg');
    const prjPath = readSibling(shpPath, '.prj');

    let enc = encoding;
    if (!enc && cpgPath) {
      const cpg = fs.readFileSync(cpgPath, 'utf8').trim();
      if (cpg) enc = cpg;
    }
    const dbf = dbfPath ? parseDbf(fs.readFileSync(dbfPath), { encoding: enc, shapeCount: shp.records.length }) : { rows: [] };

    let fileCrs = srs ? normalizeCrs(srs) : null;
    if (!fileCrs && prjPath) fileCrs = detectCrsFromPrj(fs.readFileSync(prjPath, 'utf8'));
    if (!fileCrs) fileCrs = detectCrsFromCoords(shp.bbox.xmin, shp.bbox.ymin);
    crsSeen.add(fileCrs);

    const res = convertNgiiLayer(layerName, shp, dbf, { crs: fileCrs, origin, bbox });
    filesRead.push({ file: path.relative(dir, shpPath), layer: layerName, crs: fileCrs, count: res.items.length });

    if (res.elevRange) {
      if (res.elevRange.min < minZ) minZ = res.elevRange.min;
      if (res.elevRange.max > maxZ) maxZ = res.elevRange.max;
    }

    if (layerName === 'A1_NODE') {
      layers.nodes.push(...res.items);
    } else if (layerName === 'A2_LINK') {
      layers.links.push(...res.items);
    } else if (layerName === 'B2_SURFACELINEMARK') {
      for (const item of res.items) {
        layers.lineMarks.push(item);
        if (item.isStopLine) layers.stopLines.push(item);
      }
    } else if (layerName === 'B3_SURFACEMARK') {
      for (const item of res.items) {
        layers.surfaceMarks.push(item);
        if (item.isCrosswalk) layers.crosswalks.push(item);
        if (item.isTurnArrow) layers.turnArrows.push(item);
      }
    } else if (layerName === 'C1_TRAFFICLIGHT') {
      layers.signals.push(...res.items);
    }
  }

  return {
    source: 'ngii-hdmap',
    publisher: '국토지리정보원 (NGII)',
    license: 'KOGL Type 1',
    measured: true,
    crs: crsSeen.size === 1 ? [...crsSeen][0] : [...crsSeen],
    origin: { lat: origin.lat, lon: origin.lon, kx: origin.kx, kz: origin.kz },
    imported: new Date().toISOString(),
    files: filesRead,
    stats: {
      nodes: layers.nodes.length,
      links: layers.links.length,
      lineMarks: layers.lineMarks.length,
      stopLines: layers.stopLines.length,
      surfaceMarks: layers.surfaceMarks.length,
      crosswalks: layers.crosswalks.length,
      turnArrows: layers.turnArrows.length,
      signals: layers.signals.length,
      elevRange: Number.isFinite(minZ) ? { min: minZ, max: maxZ } : null,
    },
    layers,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const opt = (name, def) => {
    const f = args.find(a => a.startsWith(`--${name}=`));
    return f ? f.slice(name.length + 3) : def;
  };
  const dir = opt('dir', 'raw/ngii-hdmap');
  const out = opt('out', path.join(dir, 'hdmap.json'));
  const srs = opt('srs', '');
  const encoding = opt('encoding', '');
  const bboxStr = opt('bbox', '');
  const bbox = bboxStr ? bboxStr.split(',').map(Number) : null;
  if (bbox && (bbox.length !== 4 || bbox.some(v => !Number.isFinite(v)))) {
    console.error('Invalid --bbox format. Expected --bbox=S,W,N,E');
    process.exit(1);
  }

  if (!fs.existsSync(dir)) {
    console.error(`NGII 정밀도로지도 폴더가 없습니다: ${dir}`);
    console.error('국토정보플랫폼(https://map.ngii.go.kr/)에서 정밀도로지도 SHP(A1_NODE, A2_LINK, B2_SURFACELINEMARK, B3_SURFACEMARK, C1_TRAFFICLIGHT)를 받아 넣어 주세요.');
    process.exit(1);
  }

  const data = importNgiiHdmapDir(dir, { srs, encoding, bbox });
  if (!data.files.length) {
    console.error(`표준 NGII 정밀도로지도 SHP 레이어를 찾지 못했습니다: ${dir}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(data, null, 2));
  const st = data.stats;
  console.log(
    `[ngii-hdmap] Imported ${data.files.length} files -> ${out} ` +
    `(nodes=${st.nodes}, links=${st.links}, stopLines=${st.stopLines}, crosswalks=${st.crosswalks}, signals=${st.signals}, ` +
    `elev=${st.elevRange ? `${st.elevRange.min}..${st.elevRange.max}m` : 'n/a'})`
  );
}

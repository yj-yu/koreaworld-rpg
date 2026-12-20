#!/usr/bin/env node
// Convert one public road layer (SHP in a ZIP, Korea TM or UTM-K) into a
// compact WGS84 GeoJSON (.geojson.gz) that any agent can read without GIS
// tools. Keeps every attribute, rounds lon/lat to 1e-6 deg (about 0.1 m).
// Usage: node scripts/share-ngii-layer.mjs <zip> --out=data/ngii/<name>.geojson.gz
//        [--layer=<shp basename regex>] [--encoding=euc-kr] [--srs=EPSG:5179]
//        [--drop=COL1,COL2] [--source="..."] [--check]
// --check rebuilds in memory and fails if the committed file differs.
// An .xlsx input is read as a point table: the first row holding both
// --x and --y column names (default X좌표, Y좌표) is the header; --srs
// defaults to EPSG:5186 for Seoul tables.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { unzipSync } from 'three/addons/libs/fflate.module.js';
import { parseShp, parseDbf, detectCrsFromPrj, detectCrsFromCoords, tmToWgs84 } from './lib/ngii-hdmap.js';

const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => {
  const [k, ...v] = a.slice(2).split('=');
  return [k, v.length ? v.join('=') : true];
}));
const zipPath = args.find(a => !a.startsWith('--'));
if (!zipPath || !opt.out) {
  console.error('usage: node scripts/share-ngii-layer.mjs <zip> --out=data/ngii/<name>.geojson.gz');
  process.exit(2);
}

const zipBuf = fs.readFileSync(zipPath);
const sha256 = crypto.createHash('sha256').update(zipBuf).digest('hex');
const r6 = v => Math.round(v * 1e6) / 1e6;
const r2 = v => Math.round(v * 100) / 100;
const drop = new Set(String(opt.drop || '').split(',').filter(Boolean));
const features = [];
const layers = [];
if (/\.xlsx$/i.test(zipPath)) readXlsxPoints();
else readShpZip();

function xmlText(s) {
  return s.replace(/&(?:amp|lt|gt|quot|apos|#(\d+)|#x([\da-fA-F]+));/g, (m, d, x) =>
    d ? String.fromCodePoint(+d) : x ? String.fromCodePoint(parseInt(x, 16))
      : ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" })[m]);
}
function readXlsxPoints() {
  const z = unzipSync(new Uint8Array(zipBuf), { filter: f => /^xl\/(sharedStrings\.xml|worksheets\/sheet1\.xml)$/.test(f.name) });
  const td = new TextDecoder();
  const ss = [];
  const ssx = z['xl/sharedStrings.xml'] ? td.decode(z['xl/sharedStrings.xml']) : '';
  for (const m of ssx.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
    ss.push([...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t => xmlText(t[1])).join(''));
  }
  const col = ref => { let n = 0; for (const c of ref) { const k = c.charCodeAt(0); if (k < 65 || k > 90) break; n = n * 26 + k - 64; } return n - 1; };
  const rows = [];
  for (const rm of td.decode(z['xl/worksheets/sheet1.xml']).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /\br="([A-Z]+)\d+"/.exec(cm[1]);
      if (!ref || !cm[2]) continue;
      const v = /<v>([\s\S]*?)<\/v>/.exec(cm[2]);
      const is = /<is>([\s\S]*?)<\/is>/.exec(cm[2]);
      let val = v ? v[1] : is ? [...is[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t => xmlText(t[1])).join('') : null;
      if (val === null) continue;
      if (/\bt="s"/.test(cm[1])) val = ss[+val];
      else if (v && !/\bt="(str|inlineStr)"/.test(cm[1])) val = Number(val);
      else val = xmlText(String(val));
      row[col(ref[1])] = typeof val === 'string' ? val.trim() : val;
    }
    rows.push(row);
  }
  const xName = opt.x || 'X좌표', yName = opt.y || 'Y좌표';
  const hi = rows.findIndex(r => r.includes(xName) && r.includes(yName));
  if (hi < 0) throw Error(`no header row with ${xName} and ${yName}`);
  const head = rows[hi];
  const xi = head.indexOf(xName), yi = head.indexOf(yName);
  const crs = opt.srs || 'EPSG:5186';
  let bad = 0;
  for (const r of rows.slice(hi + 1)) {
    const x = +r[xi], y = +r[yi];
    if (!Number.isFinite(x) || !Number.isFinite(y) || !x || !y) { if (r.some(v => v !== undefined && v !== '')) bad++; continue; }
    const props = {};
    head.forEach((h, i) => {
      if (!h || i === xi || i === yi || drop.has(h) || r[i] === undefined || r[i] === '') return;
      props[h] = typeof r[i] === 'number' && !Number.isInteger(r[i]) ? r2(r[i]) : r[i];
    });
    const [lon, lat] = tmToWgs84(x, y, crs);
    features.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: [r6(lon), r6(lat)] } });
  }
  layers.push({ file: 'sheet1', crs, shapes: features.length, rows_without_xy: bad, fields: head.filter((h, i) => h && i !== xi && i !== yi && !drop.has(h)) });
}

function readShpZip() {
  const layerRe = opt.layer ? new RegExp(opt.layer, 'i') : null;
  const files = unzipSync(new Uint8Array(zipBuf), {
    filter: f => /\.(shp|dbf|prj)$/i.test(f.name) && (!layerRe || layerRe.test(path.basename(f.name))),
  });
  const names = Object.keys(files);
  const shps = names.filter(n => /\.shp$/i.test(n));
  if (!shps.length) throw Error(`no .shp in ${zipPath}`);
  for (const shpName of shps.sort()) {
    const base = shpName.slice(0, -4).toLowerCase();
    const sib = ext => names.find(n => n.toLowerCase() === base + ext);
    const shp = parseShp(files[shpName]);
    const dbfName = sib('.dbf');
    const dbf = dbfName ? parseDbf(files[dbfName], { encoding: opt.encoding || 'euc-kr' }) : { rows: [], fields: [] };
    const prjName = sib('.prj');
    let crs = opt.srs || (prjName ? detectCrsFromPrj(new TextDecoder().decode(files[prjName])) : '');
    if (!crs) {
      const g = shp.records.find(r => r.geometry)?.geometry;
      const p = g?.coordinates || g?.parts?.[0]?.[0];
      crs = p ? detectCrsFromCoords(p[0], p[1]) : 'EPSG:5179';
    }
    if (dbf.rows.length !== shp.records.length) {
      throw Error(`${shpName}: ${shp.records.length} shapes but ${dbf.rows.length} live rows (deleted rows present?)`);
    }
    const conv = p => {
      const [lon, lat] = tmToWgs84(p[0], p[1], crs);
      return [r6(lon), r6(lat)];
    };
    let n = 0;
    shp.records.forEach((rec, i) => {
      const g = rec.geometry;
      if (!g) return;
      const props = {};
      for (const [k, v] of Object.entries(dbf.rows[i] || {})) {
        if (drop.has(k) || v === '' || v === null) continue;
        props[k] = typeof v === 'number' && !Number.isInteger(v) ? r2(v) : v;
      }
      if (shps.length > 1) props._layer = path.basename(shpName, path.extname(shpName));
      let geometry;
      if (g.type === 'Point') geometry = { type: 'Point', coordinates: conv(g.coordinates) };
      else if (g.type === 'PolyLine') {
        const parts = g.parts.map(pp => pp.map(conv));
        geometry = parts.length === 1 ? { type: 'LineString', coordinates: parts[0] } : { type: 'MultiLineString', coordinates: parts };
      } else {
        // Rings are kept in file order (outer then holes). Agents needing exact
        // multipolygon grouping should test ring orientation themselves.
        geometry = { type: 'Polygon', coordinates: g.parts.map(pp => pp.map(conv)) };
      }
      features.push({ type: 'Feature', properties: props, geometry });
      n++;
    });
    layers.push({ file: path.basename(shpName), crs, shapes: n, fields: dbf.fields.map(f => f.name).filter(f => !drop.has(f)) });
  }
}

const fc = {
  type: 'FeatureCollection',
  name: path.basename(opt.out).replace(/\.geojson(\.gz)?$/, ''),
  source: { file: path.basename(zipPath), sha256, note: opt.source || '', license: 'KOGL Type 1 (공공누리 제1유형) unless the source says otherwise' },
  crs_note: 'WGS84 lon/lat, converted from ' + [...new Set(layers.map(l => l.crs))].join(', '),
  layers,
  features,
};
const json = JSON.stringify(fc);
const gz = zlib.gzipSync(json, { level: 9, mtime: 0 });
if (opt.check) {
  const old = zlib.gunzipSync(fs.readFileSync(opt.out)).toString();
  if (old !== json) { console.error(`${opt.out}: differs from rebuild`); process.exit(1); }
  console.log(`${opt.out}: ok (${features.length} features)`);
} else {
  fs.mkdirSync(path.dirname(opt.out), { recursive: true });
  fs.writeFileSync(opt.out, gz);
  console.log(`${opt.out}: ${features.length} features, ${(gz.length / 1e6).toFixed(2)} MB gz, sha256 ${sha256.slice(0, 12)}`);
}

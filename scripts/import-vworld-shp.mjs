// 브이월드 공간정보 다운로드(dsId=5) 서울특별시 GIS건물일반/집합공간정보 SHP → raw/vworld/buildings.json
// API 호출 한도 없이 서울 25개 구 전체(약 69만 동)를 수 초 만에 변환한다.
// 사용: node scripts/import-vworld-shp.mjs <shp1> [shp2 ...] [--bbox=S,W,N,E] [--srs=EPSG:5174]
import fs from 'node:fs';
import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const f = args.find(a => a.startsWith(`--${name}=`));
  return f ? f.slice(name.length + 3) : def;
};
const files = args.filter(a => !a.startsWith('--'));
if (!files.length) {
  console.log('사용법: node scripts/import-vworld-shp.mjs raw/vworld/AL_D010_11_*.shp [--bbox=37.432,126.894,37.498,126.993] [--srs=EPSG:5174]');
  process.exit(1);
}

const bboxStr = opt('bbox', '');
const BBOX = bboxStr ? bboxStr.split(',').map(Number) : null;
const SRC_SRS = opt('srs', 'EPSG:5174'); // 브이월드 GIS건물통합정보 기본 Bessel TM (EPSG:5174 또는 EPSG:5179)
const OUT = opt('out', 'raw/vworld/buildings.json');

const db = await DuckDBInstance.create(':memory:');
const c = await db.connect();
await c.run(`INSTALL spatial; LOAD spatial;`);

const all = [];
const seen = new Set();

for (const file of files) {
  console.log('Reading SHP:', file);
  const colsRes = await c.runAndReadAll(`DESCRIBE SELECT * FROM ST_Read('${file.replace(/'/g, "''")}')`);
  const cols = new Set(colsRes.getRowObjectsJson().map(r => String(r.column_name).toLowerCase()));
  const pick = (...cands) => cands.find(k => cols.has(k)) || null;

  const colId = pick('a0', 'bd_mgt_sn', 'pnu', 'ufid');
  const colName = pick('a9', 'buld_nm', 'bd_nm');
  const colUse = pick('a11', 'bdtyp_cd', 'usability');
  const colH = pick('a15', 'height', 'buld_hgt');
  const colF = pick('a16', 'gro_flo_co', 'grnd_flr');
  const colU = pick('a17', 'und_flo_co', 'ugrnd_flr');
  const geomCol = pick('geom', 'geometry', 'wkb_geometry') || 'geom';

  const sql = `
    SELECT
      ${colId ? `"${colId}"` : 'NULL'} AS id,
      ${colName ? `"${colName}"` : 'NULL'} AS name,
      ${colUse ? `"${colUse}"` : 'NULL'} AS useCode,
      ${colH ? `TRY_CAST("${colH}" AS DOUBLE)` : '0'} AS height,
      ${colF ? `TRY_CAST("${colF}" AS DOUBLE)` : '0'} AS floors,
      ${colU ? `TRY_CAST("${colU}" AS DOUBLE)` : '0'} AS underFloors,
      ST_AsGeoJSON(ST_Transform("${geomCol}", '${SRC_SRS}', 'EPSG:4326', always_xy := true)) AS geojson
    FROM ST_Read('${file.replace(/'/g, "''")}')
  `;
  const res = await c.runAndReadAll(sql);
  for (const row of res.getRowObjectsJson()) {
    if (!row.geojson) continue;
    const g = JSON.parse(row.geojson);
    const rings = g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : [];
    if (!rings.length) continue;
    if (BBOX) {
      const [lon, lat] = rings[0][0];
      if (lat < BBOX[0] || lat > BBOX[2] || lon < BBOX[1] || lon > BBOX[3]) continue;
    }
    const id = String(row.id || '');
    const key = id || `${rings[0][0][0].toFixed(6)},${rings[0][0][1].toFixed(6)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push({
      id,
      name: String(row.name || '').trim(),
      useCode: String(row.useCode || '').trim(),
      height: Number(row.height) || 0,
      floors: Number(row.floors) || 0,
      underFloors: Number(row.underFloors) || 0,
      rings,
    });
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({
  source: 'V-World SHP',
  files,
  imported: new Date().toISOString(),
  count: all.length,
  rows: all,
}));
console.log(`Imported ${all.length.toLocaleString()} buildings → ${OUT}`);

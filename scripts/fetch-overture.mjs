// Overture Maps 건물 (관악구를 감싼 네모) → raw/overture/buildings.json
// 실제 바닥 모양(OSM + Microsoft ML + Esri 등)과 있으면 높이,층수. 출처: Overture Maps Foundation (ODbL 등, 소스별)
import { DuckDBInstance } from '@duckdb/node-api';
import fs from 'node:fs';
const REL = process.argv[2] || '2026-11-18.0';
const [S, W, N, E] = [37.432, 126.894, 37.498, 126.993];
const db = await DuckDBInstance.create(':memory:'); const c = await db.connect();
await c.run(`INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2';`);
const sql = `SELECT id, height, num_floors, class, subtype, is_underground,
  list_transform(sources, lambda s: s.dataset) AS src, ST_AsText(geometry) AS wkt
FROM read_parquet('s3://overturemaps-us-west-2/release/${REL}/theme=buildings/type=building/*', hive_partitioning=1)
WHERE bbox.xmin < ${E} AND bbox.xmax > ${W} AND bbox.ymin < ${N} AND bbox.ymax > ${S}`;
const t0 = Date.now();
const r = await c.runAndReadAll(sql);
const rows = r.getRowObjectsJson();
fs.writeFileSync('raw/overture/buildings.json', JSON.stringify({ release: REL, fetched: new Date().toISOString(), rows }));
const by = {}; let h = 0, f = 0;
for (const x of rows) { for (const s of x.src || []) by[s] = (by[s] || 0) + 1; if (x.height != null) h++; if (x.num_floors != null) f++; }
console.log(rows.length, 'buildings in', ((Date.now() - t0) / 1000).toFixed(0) + 's', { height: h, floors: f }, by);

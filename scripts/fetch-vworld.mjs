// V-World 2D Data API 2.0 건물 수집기 (1km×1km 타일 분할 — V-World 2km² geomFilter 제한 준수)
// 사용: node scripts/fetch-vworld.mjs [--bbox=S,W,N,E] [--dataset=LT_C_SPBD] [--out=raw/vworld/buildings.json]
// 필요 환경변수: VWORLD_API_KEY (선택: VWORLD_DOMAIN)
import fs from 'node:fs';
import path from 'node:path';

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const KEY = process.env.VWORLD_API_KEY;
if (!KEY) {
  console.error('Missing VWORLD_API_KEY. 시크릿 카드 또는 .env에 키를 설정하세요 (docs/PUBLIC-API-GUIDE.md).');
  process.exit(1);
}
const DOMAIN = process.env.VWORLD_DOMAIN || 'http://localhost:5199';

const arg = (name, def) => {
  const f = process.argv.find(a => a.startsWith(`--${name}=`));
  return f ? f.slice(name.length + 3) : def;
};

// 기본 영역: 관악구 (추후 --bbox=37.42,126.76,37.70,127.19 로 서울 25개 구 전체 지원)
const [S, W, N, E] = arg('bbox', '37.432,126.894,37.498,126.993').split(',').map(Number);
const DATASET = arg('dataset', 'LT_C_SPBD'); // 도로명주소 건물 (바닥 폴리곤 + 지상층수/지하층수/건물명)
const OUT = arg('out', 'raw/vworld/buildings.json');
const CACHE_DIR = arg('cache', 'raw/vworld/tiles');

// 1km × 1km 타일 (위도 0.009° ≈ 1.0km, 경도 0.011° ≈ 0.97km → 면적 ~0.97km² < V-World 2km² 한도)
const DLAT = 0.009;
const DLON = 0.011;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

function extractRings(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates[0]];
  if (geom.type === 'MultiPolygon') return geom.coordinates.map(p => p[0]);
  return [];
}

function normalizeFeature(f) {
  const p = f.properties || {};
  const rings = extractRings(f.geometry);
  if (!rings.length) return null;

  // V-World LT_C_SPBD / GIS건물통합정보 필드 호환 매핑
  const floors = Number(p.gro_flo_co ?? p.grnd_flr ?? p.a16 ?? 0) || 0;
  const underFloors = Number(p.und_flo_co ?? p.ugrnd_flr ?? p.a17 ?? 0) || 0;
  const height = Number(p.height ?? p.a15 ?? p.buld_hgt ?? 0) || 0;
  const name = String(p.buld_nm || p.bd_nm || p.a9 || p.buld_nm_dc || '').trim();
  const useCode = String(p.bdtyp_cd || p.usability || p.a11 || '').trim();
  const id = String(p.bd_mgt_sn || p.pnu || f.id || '').trim();

  return { id, name, floors, underFloors, height, useCode, rings };
}

async function fetchTilePage(s, w, n, e, page) {
  const url = new URL('https://api.vworld.kr/req/data');
  url.searchParams.set('service', 'data');
  url.searchParams.set('request', 'GetFeature');
  url.searchParams.set('data', DATASET);
  url.searchParams.set('key', KEY);
  url.searchParams.set('domain', DOMAIN);
  url.searchParams.set('format', 'json');
  url.searchParams.set('crs', 'EPSG:4326');
  url.searchParams.set('geometry', 'true');
  url.searchParams.set('attribute', 'true');
  url.searchParams.set('size', '1000');
  url.searchParams.set('page', String(page));
  url.searchParams.set('geomFilter', `BOX(${w.toFixed(6)},${s.toFixed(6)},${e.toFixed(6)},${n.toFixed(6)})`);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const status = json?.response?.status;
      if (status === 'NOT_FOUND') return { features: [], totalPages: 1 };
      if (status !== 'OK') {
        const errMsg = json?.response?.error?.text || status || 'UNKNOWN';
        throw new Error(`V-World error: ${errMsg}`);
      }
      const totalPages = Number(json.response.page?.total || 1);
      const features = json.response.result?.featureCollection?.features || [];
      return { features, totalPages };
    } catch (err) {
      if (attempt === 2) throw err;
      await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    }
  }
}

const tiles = [];
for (let lat = S, row = 0; lat < N; lat += DLAT, row++) {
  for (let lon = W, col = 0; lon < E; lon += DLON, col++) {
    tiles.push({ row, col, s: lat, w: lon, n: Math.min(N, lat + DLAT), e: Math.min(E, lon + DLON) });
  }
}

console.log(`V-World ${DATASET}: ${tiles.length} tiles (${S},${W} ~ ${N},${E})`);
const seen = new Set();
const all = [];
let fetched = 0, cached = 0;

for (const t of tiles) {
  const cf = path.join(CACHE_DIR, `${DATASET}_${t.row}_${t.col}.json`);
  let rows;
  if (fs.existsSync(cf)) {
    rows = JSON.parse(fs.readFileSync(cf, 'utf8'));
    cached++;
  } else {
    rows = [];
    const p1 = await fetchTilePage(t.s, t.w, t.n, t.e, 1);
    for (const f of p1.features) { const norm = normalizeFeature(f); if (norm) rows.push(norm); }
    for (let pg = 2; pg <= p1.totalPages; pg++) {
      await new Promise(r => setTimeout(r, 120));
      const pn = await fetchTilePage(t.s, t.w, t.n, t.e, pg);
      for (const f of pn.features) { const norm = normalizeFeature(f); if (norm) rows.push(norm); }
    }
    fs.writeFileSync(cf, JSON.stringify(rows));
    fetched++;
    await new Promise(r => setTimeout(r, 120));
  }

  for (const r of rows) {
    const key = r.id || `${r.rings[0][0][0].toFixed(6)},${r.rings[0][0][1].toFixed(6)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push(r);
  }
  if ((fetched + cached) % 10 === 0 || fetched + cached === tiles.length) {
    console.log(`  progress ${fetched + cached}/${tiles.length} (fetched=${fetched}, cached=${cached}, unique=${all.length})`);
  }
}

fs.writeFileSync(OUT, JSON.stringify({
  source: `V-World ${DATASET}`,
  bbox: [S, W, N, E],
  fetched: new Date().toISOString(),
  count: all.length,
  rows: all,
}));
console.log(`Saved ${all.length.toLocaleString()} V-World buildings → ${OUT}`);

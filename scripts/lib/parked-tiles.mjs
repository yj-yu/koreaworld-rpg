// public/data/parked-tiles.json: 주차, 공사장 차량 타일 목록. 런타임은 여기 있는 타일만 받는다(없는 타일 404 콘솔 에러 방지).
// 형식: { "parking": "X_Z,X_Z,...", "parking-kr": "...", "site-veh": "...", "rest-veh": "...", "tour-veh": "..." }
import fs from 'node:fs';
import path from 'node:path';

// tour-veh: V32 관광버스(scripts/bake-tour-coaches.mjs)
const DIRS = ['parking', 'parking-kr', 'site-veh', 'rest-veh', 'tour-veh'];

export function parkedTilesIndex(root = 'public/data') {
  const out = {};
  for (const d of DIRS) {
    const dir = path.join(root, d);
    out[d] = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).map(f => f.match(/^p_(-?\d+)_(-?\d+)\.bin$/)).filter(Boolean).map(m => m[1] + '_' + m[2]).sort().join(',');
  }
  return JSON.stringify(out) + '\n';
}

export function writeParkedTiles(root = 'public/data') {
  fs.writeFileSync(path.join(root, 'parked-tiles.json'), parkedTilesIndex(root));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const want = parkedTilesIndex(), p = 'public/data/parked-tiles.json';
  if (process.argv.includes('--check')) { const ok = fs.existsSync(p) && fs.readFileSync(p, 'utf8') === want; console.log(`[parked-tiles] --check: ${ok ? 'same' : 'MISMATCH'}`); process.exit(ok ? 0 : 1); }
  writeParkedTiles(); console.log('[parked-tiles] written');
}

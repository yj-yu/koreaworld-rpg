// public/data/parked-tiles.json: 주차, 공사장 차량 타일 목록. 런타임은 여기 있는 타일만 받는다(없는 타일 404 콘솔 에러 방지).
// 형식: { "parking": "X_Z,X_Z,...", "parking-kr": "...", "site-veh": "...", "rest-veh": "...", "tour-veh": "...", "share-veh": "...", "site-big": "...", "depot-veh": "..." }
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

// tour-veh: V32 관광버스(scripts/bake-tour-coaches.mjs)
// share-veh: V34 역 주차장 나눔차(scripts/bake-share-cars.mjs)
// site-big: V44 큰 공사장 레미콘,이동식 크레인(scripts/bake-site-vehicles.mjs)
// depot-veh: V46 지방 시내버스 차고지 밤 주차 버스(scripts/bake-bus-depots.mjs)
// term-veh: V70 taxi ranks at intercity terminals with no named stop (scripts/bake-rest-vehicles.mjs)
// depot-veh-2: V78 more regional bus depots found from depot-named stops (scripts/bake-bus-depots-2.mjs)
// works-veh: mixers in the yards of concrete plants (scripts/bake-rural-works.mjs)
// turn-veh, depot-veh-3: buses at the ends of village lines and at depots without an OSM lot (scripts/bake-bus-termini.mjs)
// parking-std: real parking lots outside Seoul, national parking standard data (scripts/bake-parking-standard.mjs)
const DIRS = ['parking', 'parking-kr', 'site-veh', 'rest-veh', 'tour-veh', 'share-veh', 'site-big', 'depot-veh', 'term-veh', 'depot-veh-2', 'works-veh', 'turn-veh', 'depot-veh-3', 'parking-std'];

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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const want = parkedTilesIndex(), p = 'public/data/parked-tiles.json';
  if (process.argv.includes('--check')) { const ok = fs.existsSync(p) && fs.readFileSync(p, 'utf8') === want; console.log(`[parked-tiles] --check: ${ok ? 'same' : 'MISMATCH'}`); process.exit(ok ? 0 : 1); }
  writeParkedTiles(); console.log('[parked-tiles] written');
}

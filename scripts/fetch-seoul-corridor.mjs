// 서울 멀티-자치구 확장 수집기 (T09: 5개 구 한강 코리더 또는 25개 구 전체 OSM/지형/상가 일괄 확장)
// 사용: node scripts/fetch-seoul-corridor.mjs [--districts=관악구,동작구,서초구,용산구,영등포구] [--all]
import fs from 'node:fs';
import { SEOUL_DISTRICTS } from '../src/districts.js';
import './lib/world-static.mjs'; // [JS-DIET-3] SEOUL_DISTRICTS ← public/data/world-static.json

const arg = (name, def) => {
  const f = process.argv.find(a => a.startsWith(`--${name}=`));
  return f ? f.slice(name.length + 3) : def;
};

const ALL = process.argv.includes('--all');
const names = ALL ? SEOUL_DISTRICTS.map(d => d.name) : arg('districts', '관악구,동작구,서초구,용산구,영등포구').split(',');
const picked = SEOUL_DISTRICTS.filter(d => names.includes(d.name));

let S = Infinity, W = Infinity, N = -Infinity, E = -Infinity;
for (const d of picked) {
  S = Math.min(S, d.bbox[0]); W = Math.min(W, d.bbox[1]);
  N = Math.max(N, d.bbox[2]); E = Math.max(E, d.bbox[3]);
}

console.log(`Target corridor (${picked.length} districts: ${picked.map(d => d.name).join(', ')})`);
console.log(`Combined bbox: S=${S.toFixed(4)}, W=${W.toFixed(4)}, N=${N.toFixed(4)}, E=${E.toFixed(4)}`);

fs.mkdirSync('raw/corridor', { recursive: true });
fs.writeFileSync('raw/corridor/plan.json', JSON.stringify({
  generated: new Date().toISOString(),
  districts: picked,
  bbox: [S, W, N, E],
  commands: {
    shops: `node scripts/fetch-shops.mjs --sigungu=${picked.map(d => d.code).join(',')}`,
    vworld: `node scripts/fetch-vworld.mjs --bbox=${S},${W},${N},${E}`,
    seoulOpen: `node scripts/fetch-seoul-open.mjs --bbox=${S},${W},${N},${E}`,
  },
}, null, 2));
console.log('Saved multi-district corridor plan → raw/corridor/plan.json');

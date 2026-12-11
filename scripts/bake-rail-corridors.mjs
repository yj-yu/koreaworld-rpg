#!/usr/bin/env node
// KTX 경부,호남 회랑 꺾은선(월드 좌표 m): research/nationsim/data/regional_rail.json의 ktx-gyeongbu, srt-gyeongbu, ktx-honam, srt-honam 역 순서와
// 위치(OSM 근사, ODbL)를 잇는다. 런타임 public/props-ext/trains.js가 지방 선로 조각이 이 회랑 6 km 안에 나란하면 KTX가 다니는 선로로 본다(추정).
// 출력: public/props-ext/rail-corridors.js (자동 생성, 손으로 고치지 말 것). 사용: node scripts/bake-rail-corridors.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/props-ext/rail-corridors.js');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8'));
const lines = [];
for (const id of ['ktx-gyeongbu', 'srt-gyeongbu', 'ktx-honam', 'srt-honam']) {
  const l = R.lines.find(l => l.id === id); if (!l) throw new Error('line ' + id + ' missing');
  lines.push([id, l.stations.flatMap(i => { const s = R.stations[i]; return [Math.round((s.lon - O.lon) * O.kx), Math.round((O.lat - s.lat) * O.kz)]; })]);
}
const src = `// 자동 생성: node scripts/bake-rail-corridors.mjs (손으로 고치지 말 것)
// 출처: research/nationsim/data/regional_rail.json (KTX,SRT 역 순서는 운영사 노선도, 위치는 OSM 근사, ODbL-1.0). 월드 좌표 m [x, z, ...]
export const KTX_CORRIDORS = ${JSON.stringify(lines)};
`;
if (process.argv.includes('--check')) {
  const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === src;
  console.log(`[rail-corridors] --check: ${lines.length} lines, ${same ? 'same' : 'DIFFERENT'}`); process.exit(same ? 0 : 1);
}
fs.writeFileSync(OUT, src);
console.log(`[rail-corridors] ${lines.map(([id, p]) => id + ' ' + p.length / 2).join(', ')} -> public/props-ext/rail-corridors.js ${src.length} B`);

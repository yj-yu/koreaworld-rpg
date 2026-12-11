// public/data/traffic-meta.json(한 줄 JSON) agentSpec에 지방 화물 차종을 넣는 적용 스크립트. 사용: node scripts/patches/freight-agents.mjs
//   container(새 종류, +1 DC): truck_1t "container" 모양, 6대, 13 m/s, 구역 'port'(public/traffic-ext/freight.js), 길이 16.6 m
//   mixer(새 종류, +1 DC): truck_1t "mixer" 모양, 3대, 11 m/s, 구역 'site', 길이 9.6 m
//   dump(공사장 주차 전용 종류)는 그대로 둔다(tests/site-vehicles.mjs가 count 0을 지킴): 움직이는 공사장 차는 레미콘
//   구역,크기는 agentSpec 행(8칸 계약, tests/data-contracts.mjs) 밖 freightSpec { 종류: { z: 구역, len, wid } }에 두고 src/traffic/index.js가 읽는다. 차 색은 인스턴스 색(정점색은 흰,회색).
// 이미 적용됐거나 dump 행이 예상과 다르면 아무것도 쓰지 않고 실패(exit 1).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
const s = readFileSync(P, 'utf8'), M = JSON.parse(s);
if (JSON.stringify(M) !== s.trimEnd()) { console.error('freight-agents: traffic-meta.json is not in JSON.stringify form'); process.exit(1); }
const A = M.agentSpec;
if (M.freightSpec || A.some(r => r[0] === 'container' || r[0] === 'mixer')) { console.error('freight-agents: already applied'); process.exit(1); }
// 컨테이너 색: 파랑, 녹슨 빨강, 회색, 초록, 주황, 흰색 / 레미콘 드럼: 흰색, 옅은 회색
A.push(['container', 'truck_1t', 'container', 6, 0, null, [0x2f5d9e, 0x8a3324, 0x6e7378, 0x2e6b3f, 0xc8582a, 0xe9e9e9], 13]);
A.push(['mixer', 'truck_1t', 'mixer', 3, 0, null, [0xf2f2f2, 0xe6e8ea, 0xf0f0f0, 0xd8dde3], 11]);
M.freightSpec = { container: { z: 'port', len: 16.6, wid: 2.5 }, mixer: { z: 'site', len: 9.6, wid: 2.5 } };
writeFileSync(P, JSON.stringify(M));
console.log('freight-agents: traffic-meta.json agentSpec +container +mixer, freightSpec');

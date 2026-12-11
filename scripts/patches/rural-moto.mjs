// public/data/traffic-meta.json(한 줄 JSON)에 지방 군 지역 낮 시간 오토바이 종류를 넣는 적용 스크립트. 사용: node scripts/patches/rural-moto.mjs
//   moto(새 종류, +1 DC, 보일 때만): scooter_125 "cub" 모양(오래된 125cc 출퇴근,농사용, 뒤 짐받이 상자, 앞 바구니, 앉은 사람, 색은 구워 넣음),
//   6대, 11 m/s, 구역 'rural'(public/traffic-ext/freight.js: 군 지역 7~19시, c4 이상 도로), 팔레트 없음(흰색 = 무색).
// 이미 적용됐으면 아무것도 쓰지 않고 끝(여러 번 돌려도 같음).
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/traffic-meta.json', import.meta.url);
const s = readFileSync(P, 'utf8'), M = JSON.parse(s);
if (JSON.stringify(M) !== s.trimEnd()) { console.error('rural-moto: traffic-meta.json is not in JSON.stringify form'); process.exit(1); }
if (!M.freightSpec || !M.agentSpec.some(r => r[0] === 'delivery')) { console.error('rural-moto: freightSpec or delivery row missing'); process.exit(1); }
if (M.agentSpec.some(r => r[0] === 'moto')) { console.log('rural-moto: already applied'); process.exit(0); }
M.agentSpec.push(['moto', 'scooter_125', 'cub', 6, 0, null, null, 11]);
M.freightSpec.moto = { z: 'rural' };
writeFileSync(P, JSON.stringify(M));
console.log('rural-moto: traffic-meta.json agentSpec +moto, freightSpec.moto rural');

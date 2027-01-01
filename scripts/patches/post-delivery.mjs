// 지방 우편 집배 오토바이: 교통 종류 'post'(scooter_125 "dlv" 모양, 배달 상자, 빨간 차체, 상표 없음), 화물 구역 'post'
//   (public/traffic-ext/freight.js: 일하는 날 9~18시, 주택가 간선 c2~4, 근처 가구 수에 따라 대수). 4대, 11 m/s. 대수, 속도는 추정.
// 사용: node scripts/patches/post-delivery.mjs (두 번 돌려도 같음)
import fs from 'node:fs';
const P = 'public/data/traffic-meta.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('traffic-meta.json is not in JSON.stringify form');
if (!J.freightSpec) throw new Error('no freightSpec');
const dl = J.agentSpec.find(r => r[0] === 'meal');
if (!dl || dl[1] !== 'scooter_125' || dl[2] !== 'dlv') throw new Error('meal row changed');
if (J.agentSpec.some(r => r[0] === 'post')) { console.log('post-delivery: already applied'); process.exit(0); }
// 빨간 차체 네 가지(조금씩 다른 빨강, 우편 집배 오토바이의 흔한 색; 로고 없음)
J.agentSpec.push(['post', 'scooter_125', 'dlv', 4, 0, null, [0xd52b1e, 0xc8261c, 0xd73027, 0xcf2a20], 11]);
J.freightSpec.post = { z: 'post' };
fs.writeFileSync(P, JSON.stringify(J));
console.log('post-delivery: agentSpec +post (scooter_125:dlv x 4), freightSpec.post');

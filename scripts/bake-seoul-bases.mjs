#!/usr/bin/env node
// 서울의 출동 거점: 119안전센터와 소방서, 경찰서, 지구대와 파출소, 응급실이 있는 병원 → public/data/seoul-bases.json
// 쓰는 곳: public/traffic-ext/dispatch.js (소방차, 구급차, 순찰차가 여기서 나오고 여기로 돌아간다), src/traffic/index.js (이따금 지나가는 출동)
//   fire      서울 열린데이터광장 OA-21072 소방서 안전센터 구조대 위치정보(공공누리 제1유형, data/social/seoul-119-centers.json). 소방서 청사는 대개 같은 건물의 안전센터로 들어 있고,
//             150 m 안에 안전센터가 없는 소방서만 Overture(public/data/seoul-emergency.json)에서 더한다.
//   police    경찰서 31곳. box 지구대와 파출소: Overture places(CDLA-Permissive-2.0)에 있는 것만이라 실제(약 240곳)의 일부다.
//   hospital  응급의료기관. 이름은 서울시 응급의료기관 현황(내 손안에 서울, 2017-01)에서 문 닫은 곳(서울백병원, 성바오로병원, 제일병원)을 빼고 그 뒤 연 곳(은평성모병원, 이대서울병원)을 더했다.
//             좌표는 Overture places와 base(OSM, ODbL). grade 1 권역응급의료센터(보도로 확인한 곳만), 2 지역응급의료센터, 3 지역응급의료기관. 등급은 2017년 분류를 이어 쓴 추정이다.
// 경찰서와 병원 좌표는 아래 표에 손으로 골라 두었다(같은 이름의 가게, 정류장, 옛 청사가 섞여 있어서). 종로, 혜화경찰서는 재건축 때문에 임시 청사를 쓸 수 있어 원래 자리로 두었다(추정). 구로경찰서는 2026년 7월에 옮겨 간 새 청사(가마산로 436) 자리다.
// 사용: node scripts/bake-seoul-bases.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { strengthen } from './lib/base-strength.mjs';
import { setSeoulDistricts, setSeoulDistrictBoundaries, detectSeoulDistrictStrict } from '../src/districts.js';

const ROOT = path.resolve(import.meta.dirname, '..'), read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8')), OUT = 'public/data/seoul-bases.json';
const O = read('public/chunks/manifest.json').origin, xz = (la, lo) => [Math.round((lo - O.lon) * O.kx), Math.round(-(la - O.lat) * O.kz)];
const POLICE = `중부 37.563608 126.989685|종로 37.575678 126.984886|남대문 37.55482 126.97358|서대문 37.564737 126.967003|혜화 37.571939 126.998917|용산 37.541323 126.967804|성북 37.589455 127.016861|동대문 37.58511 127.04578
마포 37.55083 126.954|영등포 37.525988 126.901031|성동 37.561937 127.036301|동작 37.513521 126.94352|광진 37.54282 127.083862|서부 37.602148 126.921265|강북 37.637302 127.027328|금천 37.456989 126.897057
중랑 37.618713 127.10482|강남 37.509432 127.066917|관악 37.474297 126.951218|강서 37.551792 126.850487|강동 37.529741 127.124428|종암 37.601969 127.032173|구로 37.49492 126.88663|서초 37.495634 127.005348
양천 37.516598 126.865593|송파 37.502029 127.127342|노원 37.642282 127.071404|방배 37.481607 126.983032|은평 37.627893 126.928658|도봉 37.653408 127.052719|수서 37.493368 127.076965`;
const HOSPITAL = `서울대학교병원 37.578871 126.999374 1|고려대학교 안암병원 37.587057 127.026405 1|고려대학교 구로병원 37.492231 126.884895 1|서울의료원 37.613157 127.098103 1|강동경희대학교병원 37.553564 127.157616 1
세브란스병원 37.561934 126.940483 1|이대서울병원 37.557264 126.836197 1|서울아산병원 37.526474 127.109612 1
강북삼성병원 37.56823 126.9678 2|순천향대학교 서울병원 37.534056 127.004555 2|한양대학교병원 37.559341 127.04406 2|건국대학교병원 37.540691 127.072231 2|경희대학교병원 37.593996 127.05204 2|삼육서울병원 37.587526 127.064671 2
한일병원 37.645395 127.029152 2|상계백병원 37.648659 127.062984 2|노원을지대학교병원 37.635986 127.070007 2|이대목동병원 37.536699 126.886086 2|여의도성모병원 37.518173 126.936523 2|강남성심병원 37.49297 126.90877 2
성애병원 37.511938 126.922485 2|한강성심병원 37.523457 126.91037 2|보라매병원 37.493483 126.923874 2|중앙대학교병원 37.50663 126.960617 2|양지병원 37.484114 126.932594 2|서울성모병원 37.500275 127.005451 2
삼성서울병원 37.488947 127.087639 2|강남세브란스병원 37.492611 127.046497 2|강동성심병원 37.536085 127.135685 2|중앙보훈병원 37.529699 127.147736 2|은평성모병원 37.633871 126.916618 2|국립중앙의료원 37.567337 127.005981 2
서울적십자병원 37.567392 126.966896 3|세란병원 37.575201 126.957703 3|혜민병원 37.535366 127.083603 3|서울성심병원 37.584101 127.049934 3|서울특별시 동부병원 37.575361 127.031567 3|동부제일병원 37.600756 127.109287 3
녹색병원 37.583536 127.086136 3|원자력병원 37.629297 127.083076 3|청구성심병원 37.620724 126.919579 3|은평연세병원 37.614744 126.917503 3|동신병원 37.581423 126.936531 3|홍익병원 37.531961 126.864067 3
부민병원 37.556755 126.850861 3|구로성심병원 37.499681 126.86631 3|희명병원 37.45569 126.900528 3|명지성모병원 37.493921 126.899292 3|대림성모병원 37.490593 126.907017 3|강남고려병원 37.485678 126.956642 3
국립경찰병원 37.496355 127.12278 3|서울특별시 서남병원 37.511995 126.832619 3`;
const table = t => t.split(/[|\n]/).map(r => { const m = r.trim().match(/^(.+) (\d+\.\d+) (\d+\.\d+)(?: (\d))?$/); return [m[1], ...xz(+m[2], +m[3]), +(m[4] || 0)]; });

// 서울 경계 안인가
setSeoulDistricts(read('public/data/world-static.json').districts); setSeoulDistrictBoundaries(read('public/data/seoul-district-boundaries.json'));
const inside = (x, z) => !!detectSeoulDistrictStrict(O.lat - z / O.kz, O.lon + x / O.kx);
// Overture 점이 옛 자리이거나 틀린 곳. 경찰청 지구대 파출소 목록의 주소를 승강기 건물 주소 좌표(공공데이터포털 15156424)와 맞춰 고쳤다
const MOVED = { 상도지구대: [37.50649, 126.93596], 용신지구대: [37.57285, 127.037] };
const WRONG = ['광진소방서']; // 1.4 km 떨어진 주택가 점. 실제 청사(광나루로 480)는 구의119안전센터와 같은 건물이라 이미 들어 있다
const far = (L, x, z, r) => !L.some(b => Math.hypot(b[1] - x, b[2] - z) < r);

const fire = read('data/social/seoul-119-centers.json').rows.map(([n, la, lo]) => [n, ...xz(la, lo), 0]);
for (const [n, la, lo] of read('public/data/seoul-emergency.json').fire) {
  const [x, z] = xz(la, lo); if (/^\S*\s?소방서$/.test(n.trim()) && n.trim() !== '소방서' && !WRONG.includes(n.trim()) && inside(x, z) && far(fire, x, z, 150)) fire.push([n.replace(/\s/g, ''), x, z, 0]);
}
const police = table(POLICE).map(b => [b[0] + '경찰서', b[1], b[2], 0]), box = [];
for (const [k, n, la, lo] of read('data/gov/overture-public-services.json').rows) {
  const nm = n.replace(/^서울\s*(?=.*경찰서)/, '').replace(/^.*경찰서\s*/, '').replace(/\s+(?=\d|지구대|파출소)/g, ''), [x, z] = xz(...(MOVED[nm] || [la, lo]));
  if (k === 'police' && /(지구대|파출소)$/.test(nm) && inside(x, z) && far(box, x, z, 150)) box.push([nm, x, z, 0]);
}
const bases = { fire, police, box, hospital: table(HOSPITAL) };
for (const [k, L] of Object.entries(bases)) for (const b of L) if (!inside(b[1], b[2])) throw Error(`${k} ${b[0]} is outside Seoul`);
const out = { license: '서울 열린데이터광장 OA-21072 (KOGL 1), Overture Maps 2026-11-18 (CDLA-Permissive-2.0, OSM ODbL parts)', note: 'scripts/bake-seoul-bases.mjs', cols: ['name', 'x', 'z', 'grade'], ...bases }; strengthen('seoul', out); // 거점마다 차와 근무 인원 (data/bases/strength)
const text = JSON.stringify(out);
if (process.argv.includes('--check')) { if (fs.readFileSync(path.join(ROOT, OUT), 'utf8') !== text) { console.error(OUT + ' is stale'); process.exit(1); } } else fs.writeFileSync(path.join(ROOT, OUT), text);
console.log(Object.entries(bases).map(([k, L]) => `${k} ${L.length}`).join(', '), `${text.length} B`);

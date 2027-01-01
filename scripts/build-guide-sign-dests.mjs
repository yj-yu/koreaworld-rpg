// 문형 도로 안내표지판(highway-gantry) 행선지 목록 빌더
// - 입력(저장소 안 실제 좌표): world-static.json 자치구 중심, subway-stations.json 역, src/han-bridges-src.js 한강 교량 양단 중점
//   + 서울과 맞닿은 수도권 시청 좌표(공개 행정 정보, 시청 위치)
// - 출력: public/data/guide-sign-dests.json  [[국문, 영문, lat, lon, 종류]]  종류 3=시,구  2=교량,환승역  1=역
// - 런타임(src/props/guide-signs.js)이 표지판 위치와 진행 방향에서 실제 행선지를 고릅니다(도로표지 규칙: 가까운 지점 + 먼 중요지).
import fs from 'node:fs';
import path from 'node:path';
import { romanizeKo } from '../src/road-name-roman.js';
import { HAN_BRIDGES } from '../src/han-bridges-src.js';

const ROOT = process.cwd();
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const cap = s => s.replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const en = s => cap(romanizeKo(s));
const out = [], seen = new Set();
const add = (ko, e, lat, lon, k) => {
  if (seen.has(ko)) return;
  seen.add(ko);
  out.push([ko, e, +lat.toFixed(5), +lon.toFixed(5), k]);
};

// 1) 자치구: 실제 표지판처럼 '구'를 떼어 씀(마포, 영등포). 한 글자가 남으면(중구) 그대로
for (const d of J('public/data/world-static.json').districts) {
  const short = d.name.length > 2 ? d.name.replace(/구$/, '') : d.name;
  const e = d.name.length > 2 ? String(d.en || en(short)).replace(/-gu$/, '') : String(d.en || en(d.name));
  add(short, e, d.lat, d.lon, 3);
}
// 2) 수도권 경계 도시(시청 좌표)
for (const [ko, e, lat, lon] of [
  ['고양', 'Goyang', 37.6584, 126.832], ['의정부', 'Uijeongbu', 37.7381, 127.0338], ['구리', 'Guri', 37.5943, 127.1296],
  ['하남', 'Hanam', 37.5393, 127.2149], ['성남', 'Seongnam', 37.4200, 127.1265], ['과천', 'Gwacheon', 37.4292, 126.9876],
  ['안양', 'Anyang', 37.3943, 126.9568], ['광명', 'Gwangmyeong', 37.4786, 126.8646], ['부천', 'Bucheon', 37.5035, 126.7660],
  ['김포', 'Gimpo', 37.6152, 126.7156], ['인천', 'Incheon', 37.4563, 126.7052], ['남양주', 'Namyangju', 37.6360, 127.2165],
]) add(ko, e, lat, lon, 3);
// 3) 한강 교량(철교 제외)
for (const [ko, a, b, c, d] of HAN_BRIDGES) if (!ko.endsWith('철교')) add(ko, en(ko.replace(/대교$|교$/, '')) + ' Br.', (a + c) / 2, (b + d) / 2, 2);
// 4) 지하철역: 6자 넘는 이름 제외, 환승역은 중요도 2
const EN_FIX = { 서울역: 'Seoul Sta.', 시청: 'City Hall', 고속터미널: 'Express Bus Terminal', 김포공항: 'Gimpo Airport', 서울대입구: 'Seoul Natl. Univ.', 종합운동장: 'Sports Complex' };
for (const s of J('public/data/subway-stations.json').stations) {
  if ([...s.name].length > 6) continue;
  add(s.name, EN_FIX[s.name] || en(s.name), s.lat, s.lon, s.lines.length >= 2 ? 2 : 1);
}

// 서울시 교차로 원자료의 예술의전당 앞 교차로를 목적지로 사용한다.
for (const [name, district, lat, lon] of J('public/data/seoul-intersections-raw.json').rows) {
  if (name === '예술의전당' && district === '서초구') add(name, 'Seoul Arts Center', lat, lon, 1);
}

const file = path.join(ROOT, 'public/data/guide-sign-dests.json');
fs.writeFileSync(file, JSON.stringify(out) + '\n');
console.log(`[guide-sign-dests] ${out.length} destinations -> ${path.relative(ROOT, file)}`);

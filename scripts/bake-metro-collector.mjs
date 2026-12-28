#!/usr/bin/env node
// 역 수집가 데이터 굽기: public/props-ext/regional-metro.json(지방 도시철도 지하역과 출입구, OpenStreetMap ODbL, scripts/bake-regional-subway.mjs)의
// 역마다 노선을 research/nationsim/data/regional_rail.json(운영 기관 노선도를 옮긴 역 순서, 읽기만)에서 같은 이름이면서 1.5 km 안이고
// 같은 도시인 도시철도 역으로 찾아 붙임. 출입구 좌표(게임 m)는 그대로 옮김. 노선을 못 찾은 역은 빠짐(목록에 개수 남김).
// 출력 public/journey/metro-data.js: lines [id, 도시, 이름], stations [이름, 도시 키, [노선 번호], [x, z, x, z, ...출입구]]
// 사용: node scripts/bake-metro-collector.mjs [--check]
import { addDaeguStops } from './lib/daegu-metro.mjs';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/journey/metro-data.js');
const RM = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/props-ext/regional-metro.json'), 'utf8'));
const RR = JSON.parse(fs.readFileSync(path.join(ROOT, 'research/nationsim/data/regional_rail.json'), 'utf8'));
const CITY = { busan: '부산', daegu: '대구', gwangju: '광주', daejeon: '대전' };
const KINDS = new Set(['metro', 'metro_s', 'lrt']);
// 이름 맞추기: 괄호 속, 끝의 '역', 글자와 숫자 아닌 것(쉼표, 가운뎃점, 빈칸)을 뺌
const norm = s => String(s).replace(/\(.*?\)/g, '').replace(/역$/, '').replace(/[^0-9A-Za-z\uac00-\ud7a3]/g, '');
const km = (a, b, c, d) => Math.hypot((a - c) * 111, (b - d) * 111 * Math.cos(a * Math.PI / 180));
const lineName = l => `${l.city} ${l.id.split('-')[1]}호선`;
const lines = RR.lines.filter(l => KINDS.has(l.kind) && Object.values(CITY).includes(l.city));
const usedLines = new Map(), stations = [], miss = [], positions = new Map();
RM.s.forEach(([name, la, lo, , ck], si) => {
  const city = CITY[ck]; if (!city) return;
  const order = new Map();
  for (const line of lines) if (line.city === city) {
    const j = line.stations.findIndex(i => {
      const s = RR.stations[i];
      return norm(s.name) === norm(name) && km(la, lo, s.lat, s.lon) < 1.5;
    });
    if (j >= 0) order.set(line.id, j);
  }
  const ls = lines.filter(l => order.has(l.id));
  const ent = RM.e.filter(e => e[0] === si).flatMap(e => [e[1], e[2]]);
  if (!ls.length || !ent.length) { miss.push(`${city} ${name}${ent.length ? '' : ' (no entrance)'}`); return; }
  const li = ls.map(l => { if (!usedLines.has(l.id)) usedLines.set(l.id, usedLines.size); return usedLines.get(l.id); });
  const station = [name, ck, li, ent];
  stations.push(station);
  positions.set(station, order);
});
// 고가 노선(부산김해, 대구 3호선 같은 경전철)은 regional-metro.json 에 출입구가 없어 갈아타는 역 몇 곳만 붙음: 노선 역의 절반 이상에
// 출입구가 있는 노선만 남기고, 나머지는 역의 노선 목록에서 뺌(역은 다른 노선으로 남음)
const cover = new Map([...usedLines.keys()].map(id => [id, stations.filter(s => s[2].includes(usedLines.get(id))).length / lines.find(l => l.id === id).stations.length]));
const keep = [...usedLines.keys()].filter(id => cover.get(id) >= 0.5), dropped = [...usedLines.keys()].filter(id => !keep.includes(id));
const remap = new Map(keep.map((id, i) => [usedLines.get(id), i]));
for (const s of stations) s[2] = s[2].filter(i => remap.has(i)).map(i => remap.get(i));
for (let i = stations.length - 1; i >= 0; i--) if (!stations[i][2].length) { miss.push(`${CITY[stations[i][1]]} ${stations[i][0]} (only on a dropped line)`); stations.splice(i, 1); }
usedLines.clear(); keep.forEach((id, i) => usedLines.set(id, i));
const restored = addDaeguStops({
  timetable: JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/metro-times/daegu.json'), 'utf8')),
  railway: RR, geo: RM, stations, positions, lineIndex: usedLines.get('daegu-2'),
});
for (const name of restored) {
  const i = miss.findIndex(label => label === '대구 ' + name || label.startsWith('대구 ' + name + ' ('));
  if (i >= 0) miss.splice(i, 1);
}
cover.set('daegu-2', stations.filter(s => s[2].includes(usedLines.get('daegu-2'))).length /
  lines.find(l => l.id === 'daegu-2').stations.length);
const lineOut = [...usedLines.keys()].map(id => { const l = lines.find(x => x.id === id); return [id, l.city, lineName(l)]; });
// Keep the existing station IDs. Only the departures use rail order.
const services = keep.map((id, line) => stations.map((s, i) => i)
  .filter(i => stations[i][2].includes(line))
  .sort((a, b) => positions.get(stations[a]).get(id) - positions.get(stations[b]).get(id)));
const body = `// 자동 생성: node scripts/bake-metro-collector.mjs (손으로 고치지 말 것)
// 역과 출입구: public/props-ext/regional-metro.json (${RM.source}). 노선: research/nationsim/data/regional_rail.json 역 순서
// (운영 기관 노선도를 옮김), 같은 이름이면서 1.5 km 안 같은 도시 역.
// 대구 2호선 3역 보완: 국가철도공단 도시철도 표준데이터(공공누리 제1유형, iseohyun/transit 경유), public/data/metro-times/daegu.json
// 노선을 못 찾았거나 출입구가 없어 뺀 역 ${miss.length}곳: ${miss.join(', ') || '없음'}
// lines: [id, 도시, 이름], stations: [이름, 도시 키, [노선 번호], [x, z, ...출입구, 게임 m]]
export const METRO_DATA = ${JSON.stringify({ version: 1, lines: lineOut, stations, services })};
`;
console.log(`[metro-collector] coverage ${[...cover].map(([id, c]) => id + ' ' + Math.round(c * 100) + '%').join(', ')}; dropped lines ${dropped.join(', ') || 'none'}`);
console.log(`[metro-collector] ${stations.length} stations on ${lineOut.length} lines (${lineOut.map(l => l[2]).join(', ')}), ${stations.reduce((n, s) => n + s[3].length / 2, 0)} entrances, left out ${miss.length}: ${miss.join(', ')}`);
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replaceAll('\r\n', '\n') : '';
  if (cur !== body) { console.error('metro-data.js is stale: node scripts/bake-metro-collector.mjs'); process.exit(1); }
  console.log('metro-data.js OK');
} else fs.writeFileSync(OUT, body);

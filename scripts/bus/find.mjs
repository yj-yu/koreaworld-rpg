#!/usr/bin/env node
// 전국 정류장에서 이름이나 번호로 찾기: node scripts/bus/find.mjs 해남군 해남터미널 [이름 ...]
//   --via: 이름들을 경유지로 보고 그 사이 정류장까지 길을 따라 채워 보여 준다: node scripts/bus/find.mjs --via 해남군 해남터미널 삼산면 대흥사
//   --routes: 공식 파일에 있는 그 시군의 노선과 하루 횟수: node scripts/bus/find.mjs --routes 해남군
import { officialRoutes } from './lib.mjs';

const a = process.argv.slice(2), via = a.includes('--via'), rt = a.includes('--routes'), [city, ...names] = a.filter(v => !v.startsWith('--'));
const show = s => `${s.id}\t${s.name}\t${s.lat}, ${s.lon}\t${s.city}`;
if (!city) { console.error('시군 이름을 적으세요'); process.exit(1); }
if (rt) for (const r of officialRoutes().filter(r => r.city.includes(city))) console.log([r.no, r.from + ' ~ ' + r.to, '평일 ' + ((r.wd ?? r.daily)?.join(' ') ?? '없음'), '토 ' + ((r.sat ?? r.daily)?.join(' ') ?? '없음'), '일 ' + ((r.sun ?? r.daily)?.join(' ') ?? '없음')].join('\t'));
else if (via) {
  const { fill,graphOf,viaStops } = await import('./path.mjs');
  const v = viaStops(names, city); if (v.miss.length) console.log('못 찾은 이름:', v.miss.join(', '));
  if (v.stops.length < 2) process.exit(1);
  const f = fill(graphOf(v.stops), v.stops); console.log(f.stops.map(show).join('\n')); console.log(`${f.stops.length}곳, ${f.km} km`, f.miss.length ? '못 이은 구간 ' + JSON.stringify(f.miss) : '');
} else {
  const { findStops } = await import('./path.mjs');
  for (const n of names) console.log(findStops(n, { city }).slice(0, 12).map(show).join('\n') || n + ': 없음');
}

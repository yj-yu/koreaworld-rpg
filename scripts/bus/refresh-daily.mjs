// Run after importing the city feeds, before baking bus tiles and the
// phone directory. This step never rewrites unrelated places or routes.
import { readFileSync,readdirSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIR } from './lib.mjs';
import { dailyLookup,useDaily } from './apply-daily.mjs';

const timetable = {
  name:'한국교통안전공단 버스 노선 및 시간표 정보',license:'이용허락범위 제한 없음',
  url:'https://www.data.go.kr/data/15150451/fileData.do',date:'2026-07-22',for:'매일 운행 노선의 기점 첫차와 막차, 하루 횟수'
};
const check = process.argv.includes('--check');
const lookup = dailyLookup();
const root = join(DIR,'routes');
let total = 0,places = 0;
for (const region of readdirSync(root).sort()) {
  if (region==='seoul') continue;
  for (const f of readdirSync(join(root,region)).filter(s=>s.endsWith('.json')).sort()) {
    const path = join(root,region,f);
    const text = readFileSync(path,'utf8'), input = JSON.parse(text);
    const weekend = new Map(), matches = lookup(input,weekend);
    if (!matches.size && !weekend.size) continue;
    let fresh = text;
    for (const line of input.routes) {
      const source = matches.get(line.id);
      if (!source && !weekend.has(line.id)) continue;
      const before = JSON.stringify(line), next = JSON.stringify(source ? useDaily(line,source) : weekend.get(line.id));
      if (!fresh.includes(before)) throw Error('Unexpected route encoding '+path);
      fresh = fresh.replace(before,()=>next);
    }
    const prior = input.sources.find(s=>s.url===timetable.url);
    if (prior && prior.date!==timetable.date) throw Error('Review timetable snapshot date '+path);
    if (!prior) {
      const last = JSON.stringify(input.sources.at(-1));
      if (!fresh.includes(last)) throw Error('Unexpected source encoding '+path);
      fresh = fresh.replace(last,()=>last+',\n    '+JSON.stringify(timetable));
    }
    if (fresh!==text) {
      if (check) throw Error('Refresh daily service in '+path);
      writeFileSync(path,fresh);
    }
    total+=matches.size;
    places++;
    console.log(input.city,matches.size);
  }
}
console.log('Daily schedules',total,'cities and counties',places);

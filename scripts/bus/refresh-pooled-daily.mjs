import { readFileSync, writeFileSync } from 'node:fs';
import { deepStrictEqual } from 'node:assert';
import { counties, pooledLookup } from './pooled-daily.mjs';

// Run after refresh-daily and before the regional tile bake. This clock
// correction keeps the original route order, stop IDs, hubs and shelters.
const check = process.argv.includes('--check');
const lookup = pooledLookup();
const updates = [];
let total = 0;
for (const slug of counties) {
  const path = 'data/bus/routes/jeolla/'+slug+'.json';
  const raw = readFileSync(path,'utf8'), input = JSON.parse(raw);
  const selected = lookup(slug,input);
  if (!selected.size) continue;
  for (const [code,date] of [['15105964','2026-07-21'],['15150451','2026-07-22']]) {
    if (!input.sources.some(s=>s.url==='https://www.data.go.kr/data/'+code+'/fileData.do' &&
      s.date===date && s.license==='이용허락범위 제한 없음')) throw Error('Review source '+path);
  }
  const phone = 'public/data/regional-transit/kr-jeolla-'+slug+'.json';
  const before = readFileSync(phone,'utf8'), pack = JSON.parse(before);
  deepStrictEqual(pack.sources,input.sources);
  const routes = new Map(pack.routes.map(r=>[r.id,r]));
  let fresh = raw;
  for (const line of input.routes) {
    const next = selected.get(line.id);
    if (!next) continue;
    const token = JSON.stringify(line);
    if (!fresh.includes(token)) throw Error('Review encoding '+line.id);
    fresh = fresh.replace(token,()=>JSON.stringify(next));
    const route = routes.get(slug+'-'+line.id);
    if (!route?.orderEstimated || route.name!==line.no || route.turn!=null)
      throw Error('Review phone route '+line.id);
    for (const i of [0,-1]) {
      const stop = pack.stops[route.stops.at(i)];
      deepStrictEqual(stop.id,slug+'-'+input.stops[line.stops.at(i)][0]);
    }
    const target = {wd:next.wd,est:next.est};
    if (JSON.stringify(route.service)!==JSON.stringify(target))
      deepStrictEqual(route.service,{wd:line.wd,est:line.est});
    route.service = target;
    total++;
  }
  const save = JSON.stringify(pack)+(before.match(/\r?\n$/)?.[0] ?? '');
  if (Buffer.byteLength(save)>650000) throw Error('Oversize phone pack '+phone);
  if (raw!==fresh) updates.push([path,fresh]);
  if (before!==save) updates.push([phone,save]);
}
if (check && updates.length) throw Error('Stale pooled schedule '+updates[0][0]);
for (const [file,text] of updates) writeFileSync(file,text);
console.log('Pooled schedules',total,'updated files',updates.length);

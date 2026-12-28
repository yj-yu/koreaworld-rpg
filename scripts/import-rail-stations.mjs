// Optional source refresh. Save these two queries as JSON from
// https://query.wikidata.org/ (Wikidata CC0), then run
// node scripts/import-rail-stations.mjs stations.json aliases.json
// No network is required to bake the game from the checked-in snapshot.
//
// SELECT ?station ?name ?coord WHERE {
//   ?station wdt:P17 wd:Q884; wdt:P31 wd:Q55488;
//     wdt:P625 ?coord; rdfs:label ?name. FILTER(LANG(?name)="ko")
// }
// SELECT ?station ?name ?coord WHERE {
//   VALUES ?name { "판교역"@ko "판교역 (성남)"@ko "판교역 (서천)"@ko "천안역"@ko "아산역"@ko }
//   ?station rdfs:label ?name; wdt:P625 ?coord.
// }
import { readFileSync, writeFileSync } from 'node:fs';
import { regionalServices } from './lib/rail-services-regional.mjs';
import { services } from './lib/rail-services.mjs';

// Resolve metro homonyms and former station buildings by entity, never
// by the order in which a query happens to return them.
const selected = {
  판교: 'Q486846', '판교(서천)': 'Q1239959', 문경: 'Q126389907', 신기: 'Q43941',
  양원: 'Q999962', 사상: 'Q477528', 구포: 'Q4865427', 화명: 'Q477420',
  대구: 'Q54291', 연산: 'Q1586912',
};
const raw = process.argv.slice(2).flatMap(file => JSON.parse(readFileSync(file)).results.bindings);
const known = new Set(services.flatMap(l => l[2]));
const names = new Set(regionalServices.flatMap(l => l[2]));
const records = [];
const round = n => Math.round(+n * 1e5) / 1e5;
for (const name of names) {
  if (known.has(name)) continue;
  const candidates = new Set();
  for (const row of raw) {
    if (row.name.value.split(' ')[0] !== name.split('(')[0].replace(/역$/, '') + '역') continue;
    const id = row.station.value.split('/').at(-1);
    if (!/^Q\d+$/.test(id) || (selected[name] && selected[name] !== id)) continue;
    const point = /^Point\(([\d.]+) ([\d.]+)\)$/.exec(row.coord.value);
    if (!point) throw Error('Bad coordinate for ' + name);
    const la = round(point[2]), lo = round(point[1]);
    if (!(la > 34 && la < 38.5 && lo > 126 && lo < 130)) throw Error('Out of region: ' + name);
    candidates.add(JSON.stringify([name, la, lo, id]));
  }
  if (candidates.size !== 1) throw Error(name + ': expected one P625 match, got ' + candidates.size);
  records.push(...candidates);
}
const output = new URL('./lib/rail-stations-regional.mjs', import.meta.url);
const header = '// Wikidata P625 (CC0), generated with scripts/import-rail-stations.mjs\n';
writeFileSync(output, header + 'export const regionalStops = [\n  ' + records.join(',\n  ') + '\n];\n');
console.log(records.length, 'regional stations');

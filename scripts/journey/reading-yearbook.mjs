import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url)));
const compact = s => s.replace(/\s/g, '');
const pin = (x,z) => x + ',' + z;

// Check the archived map pins offline. Historical holdings are not map targets.
// Do not change the public-register cutoff or attach newer dates to old pins.
export function yearbook(groups, data = read('data/places/library-yearbook.json')) {
  const index = read('public/app-ext/regional-index.json');
  const sites = new Map();
  for (const page of index.nearby.library) {
    const records = read('public/korea/regional-pages/' + page[page.length-1] + '.json');
    for (const [name,x,z,kind,area] of records) {
      if (kind !== 'library') continue;
      const id = pin(x,z);
      sites.set(id, sites.has(id) ? null : [compact(name),index.areas[area]]);
    }
  }
  if (data.edition !== '2026-01-01') throw Error('Review yearbook edition');
  const lines = new Set(), pins = new Set(), pages = new Map();
  const current = new Set([...groups.values()].flatMap(rows=>rows.map(r=>pin(r[2],r[3]))));
  for (const [key,records] of [['aliases',data.aliases],['holdings',data.holdings]]) {
    const alias = key === 'aliases';
    for (const record of records) {
      const [line,region,district,name,source,seats,books] = record;
      const id = pin(...record.slice(-2));
      const site = sites.get(id), rows = groups.get(region);
      if (record.length !== (alias ? 7 : 9) || !Number.isInteger(line) || lines.has(line) ||
          !rows || pins.has(id) || !site || site[0] !== compact(alias ? source : name) ||
          site[1] !== region+' '+district || !district.endsWith('군') ||
          rows.some(row=>compact(row[0])===compact(name) && row[1]===district)) {
        throw Error('Review library identity on MCST row '+line);
      }
      lines.add(line);
      pins.add(id);
      let page = pages.get(region);
      if (!page) pages.set(region,page={date:data.edition,aliases:[],holdings:[]});
      if (alias) {
        const matches = rows.filter(r=>r[0]===source && r[1]===district);
        if (matches.length!==1 || pin(matches[0][2],matches[0][3])!==id) throw Error('Stale library alias');
        page.aliases.push([district,source,name]);
      } else {
        if (current.has(id) || !/^202[0-4]-\d\d-\d\d$/.test(source)) throw Error('Review newly listed library');
        page.holdings.push([district,name,seats,books]);
      }
    }
  }
  return pages;
}

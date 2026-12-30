import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadAreas } from '../regional-services/areas.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { libraryRecord, publicSites } from './library-links.mjs';

const root = new URL('../../public/',import.meta.url);
const read = path=>readFileSync(new URL(path,root),'utf8').replaceAll('\r\n','\n');

// A municipal merger can leave two operator names on one site.
// Prefer the newer snapshot of the same branch. Do not combine figures,
// pick between conflicting coordinates, or merge neighbouring libraries.
export function distinctRooms(hits) {
  const district = new Map(), discard = new Set();
  for (const entry of hits) {
    const [name,area,x,z,date] = entry.values;
    const key = entry.region+' '+area;
    const branch = name.replace(/\s/g,'').replace(/^.*(?:교육청|광역시립|특별시립|분관(?=[가-힣]{3,}))/,'')
      .replace(/공공도서관$/,'도서관');
    if (!district.has(key)) district.set(key,[]);
    const nearby = district.get(key);
    for (const previous of nearby) {
      const distance = Math.hypot(x-previous.x,z-previous.z);
      if (branch===previous.branch || distance<=30 && branch.length>=5 && previous.branch.length>=5 &&
          (branch.endsWith(previous.branch) || previous.branch.endsWith(branch))) {
        if (distance<=250 && date!==previous.date) {
          discard.add(date<previous.date ? entry : previous.entry);
          continue;
        }
      } else if (distance>20) continue;
      discard.add(previous.entry);
      discard.add(entry);
    }
    nearby.push({entry,branch,x,z,date});
  }
  return hits.filter(entry=>!discard.has(entry));
}

// Match the public register to pins already present on the map. Keep
// the register date with the holdings, never infer live seats or loans.
export function readingRooms() {
  const catalog = JSON.parse(read('app-ext/regional-index.json'));
  const geo = loadAreas(), names = publicSites();
  const hits = [], pins = new Map();
  for (const box of catalog.nearby.library) {
    const hash = box.at(-1);
    if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Review library map file');
    const text = read('korea/regional-pages/'+hash+'.json');
    if (createHash('sha256').update(text).digest('hex').slice(0,20)!==hash) throw Error('Stale library map');
    for (const [name,x,z,kind,id] of JSON.parse(text)) {
      const area = geo.names[geo.at(x,z)];
      if (kind!=='library' || !area || area.startsWith('서울') || area!==catalog.areas[id]) continue;
      if (groundAt(x,z).some(c=>c===13 || c===255)) continue;
      const registration = libraryRecord(names,{name,x,z,area});
      if (!registration) continue;
      const {date,seats,books} = registration;
      if (!seats && !books) continue;
      const [region,...parts] = area.split(' ');
      const district = parts.join(' ') || region;
      const pin = x+','+z;
      pins.set(pin,(pins.get(pin)||0)+1);
      hits.push({region,pin,values:[name,district,x,z,date,seats,books]});
    }
  }
  return distinctRooms(hits.filter(r=>pins.get(r.pin)===1));
}

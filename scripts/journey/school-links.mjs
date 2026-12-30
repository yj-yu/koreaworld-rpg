// A school is a landmark for finding a public bus stop. There is no
// entrance, access permission or dedicated school transport in this data.
import { readFileSync } from 'node:fs';
import { areas } from '../../public/journey/connection-index.js';
import { loadAreas } from '../regional-services/areas.mjs';
import { schools } from '../regional-services/schools.mjs';
import { links, pointLookup, addChoice, radii } from './connection-matches.mjs';
import { occupiedGrid, dry, types } from './township-sites.mjs';
import { townshipRoutes } from './township-links.mjs';

const read = path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const invalid = /폐교|휴교|폐지|개교예정|미개교|폐쇄|공사중|가칭|유치원|어린이집/;

export async function schoolInputs(geo) {
  const hubs = [], sites = [], busy = occupiedGrid();
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.v!==2 || pack.area!==area) throw Error('Check transfer region '+area);
    for (const [name,x,z,county,kind] of pack.terms) {
      if (kind!==0 && kind!==1) continue;
      hubs.push({name,x,z,county,type:kind?'station':'terminal',id:hubs.length});
    }
    for (const [name,x,z] of pack.sites) busy.add({name,x,z});
  }
  const index = read('../../public/app-ext/regional-index.json');
  function* pages(kind) {
    for (const box of index.nearby[kind]) {
      const hash = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Unexpected page ID');
      yield* read('../../public/korea/regional-pages/'+hash+'.json');
    }
  }
  // Use the complete source layers rather than a particular installation
  // of the optional tourism, library, park and village bus directories.
  const other = new Set(['library','park','village','forest','touristinfo','attraction','museum','rail',
    ...types,'garage','machinery','civic','homestay','hamlet','sport','fishery']);
  for (const kind of other) {
    for (const [name,x,z] of pages(kind)) busy.add({name,x,z});
  }
  const registry = new Set();
  for await (const p of schools()) {
    registry.add(JSON.stringify([p.name,Math.round(p.x),Math.round(p.z)]));
  }
  // A shared campus may have several names. Match both the name and
  // position and leave all labels intact for the school search.
  for (const [name,x,z,type,district] of pages('school')) {
    if (type!=='school' || !registry.has(JSON.stringify([name,x,z]))) throw Error('Stale school map pin');
    const area = geo.names[geo.at(x,z)];
    if (!area || area.startsWith('서울') || area!==index.areas[district] ||
        invalid.test(name.replace(/\s/g,'')) || busy.close({name,x,z}) || !dry({x,z})) continue;
    sites.push({name,x,z,type,area,district,id:hubs.length+sites.length});
  }
  return {hubs,sites};
}

export async function schoolLinks() {
  const geo = loadAreas();
  const {hubs,sites} = await schoolInputs(geo);
  const near = pointLookup([...hubs,...sites],{...radii,school:200});
  const choices = new Map();
  for (const route of townshipRoutes()) {
    if (route.est!==0) continue;
    for (const link of links(route,near)) {
      const {site,start,end,back} = link;
      const stop = (back?start:end).stop;
      if (geo.names[geo.at(stop.x,stop.z)]!==site.area || !dry(start.stop) || !dry(end.stop)) continue;
      addChoice(choices,link);
    }
  }
  return [...new Set([...choices.values()].flat())];
}

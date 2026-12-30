// Join the map's own labelled signs to the same ground and SGIS boundaries
// used for district search. An office or shop centroid is never substituted.
import { readFileSync } from 'node:fs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { areas } from '../../public/journey/connection-index.js';

const root = new URL('../../public/',import.meta.url);
const read = path=>JSON.parse(readFileSync(new URL(path,root)));
export const dry = ({x,z})=>groundAt(x,z).every(c=>c!==13 && c!==255);
const normalized = label=>label.normalize('NFC').replace(/\s/g,'');
const gridKey = (i,j)=>i*65536+j;
export const types = ['board','market','mill','grocer'];

// Treat any other destination within 65 m as a single cluster and collapse
// spelling-equivalent signs within 250 m, including across tile boundaries.
export function occupiedGrid() {
  const cells = new Map();
  function add({name,x,z}) {
    const id = gridKey(Math.floor(x/250),Math.floor(z/250));
    if (!cells.has(id)) cells.set(id,[]);
    cells.get(id).push({key:normalized(name),x,z});
  }
  function close({name,x,z}) {
    const a = Math.floor(x/250), b = Math.floor(z/250), key = normalized(name);
    for (let i=a-1;i<=a+1;i++) for (let j=b-1;j<=b+1;j++) {
      for (const p of cells.get(gridKey(i,j)) ?? []) {
        if (Math.hypot(p.x-x,p.z-z)<(key===p.key?250:65)) return true;
      }
    }
    return false;
  }
  return {add,close};
}

export const villageTypes = ['hamlet','homestay','garage','machinery','civic','fishery','sport'];

export function townshipInputs(villages = false) {
  const locate = boundaryTowns(), geo = loadAreas();
  const index = read('app-ext/regional-index.json');
  const occupied = occupiedGrid(), hubs = [], sites = [];
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.area!==area || pack.v!==2) throw Error('Review connection version '+area);
    for (const [name,x,z,county,kind] of pack.terms) {
      if (kind===0 || kind===1) hubs.push({name,x,z,county,area,type:kind?'station':'terminal',id:hubs.length});
    }
    for (const [name,x,z] of pack.sites) occupied.add({name,x,z});
  }
  function* pages(kind) {
    for (const box of index.nearby[kind]) {
      const hash = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Unexpected page ID');
      yield* read('korea/regional-pages/'+hash+'.json');
    }
  }
  for (const k of ['library','park','village','forest','touristinfo','attraction','museum','rail']) {
    for (const [name,x,z] of pages(k)) occupied.add({name,x,z});
  }
  // Give existing destinations priority, independent of the order in which
  // routes happen to visit the new signs. A garage can share a shop front.
  if (villages) {
    for (const kind of types) for (const [name,x,z] of pages(kind)) occupied.add({name,x,z});
  }
  for (const type of villages ? villageTypes : types) for (const [name,x,z,kind,id] of pages(type)) {
    const district = geo.names[geo.at(x,z)];
    const town = locate(x,z);
    if (kind!==type || !town || !/[읍면]$/.test(town) || !district ||
        district.startsWith('서울') || district!==index.areas[id]) continue;
    const p = {name,x,z,type,town,district,id:hubs.length+sites.length};
    if (!occupied.close(p) && dry(p)) sites.push(p);
  }
  return {hubs,sites,geo,locate,occupied};
}

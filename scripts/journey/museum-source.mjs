// Validate public museum names and positions against the map and SGIS
// separately. Keep all computation and municipal polygons off the player.
import { mapKey, registeredPoints } from '../regional-access/portal-map.mjs';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { toWorld } from '../heritage-kr/ground.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { districts, regions } from '../regional-relay/districts.mjs';
import { loadBoundaries } from '../regional-relay/geography.mjs';
import { usableName } from '../regional-access/points.mjs';
import { reviewedMuseums } from './museum-pin-review.mjs';
import { landSampler } from './tree-register.mjs';

const provinces = new Map(regions.map(r=>[r.id,r.name]));

export function museumName(name) {
  return usableName(name) && !/폐관|휴관|휴업|개관예정|준비중|공사중|이전예정/.test(name.replace(/\s/g,''));
}

export function matchMuseum(row,index,lookup,land) {
  return portalPoint(row,lookup,land,(key,city)=>index.get(key)===city);
}

function portalPoint(row,lookup,land,matches) {
  const [name,lat,lon] = row;
  if (!museumName(name)) return;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat<=33 || lat>=39 || lon<=124 || lon>=132) return;
  const center = lookup({lat,lon});
  if (!center || !provinces.has(center.region)) return;
  const [x,z] = toWorld(lat,lon);
  const city = provinces.get(center.region)+' '+center.name;
  if (!matches(mapKey(name,x,z),city) || !land(x,z)) return;
  return { region:center.region, district:center.name, name, lat, lon, x:Math.round(x), z:Math.round(z) };
}

// Do not choose a winning label where unrelated names share one pin.
// Keep homonyms in separate municipalities, including the two Goseongs.
export function distinctMuseums(records) {
  const names = new Set(), pins = new Map(), keep = [];
  for (const record of records) {
    if (!record) continue;
    const {region,district,name,x,z} = record;
    const pin = x+','+z;
    const id = JSON.stringify([region,district,name.normalize('NFKC').replace(/\s/g,''),pin]);
    if (names.has(id)) continue;
    names.add(id);
    keep.push(record);
    pins.set(pin,(pins.get(pin) || 0)+1);
  }
  return keep.filter(r=>pins.get(r.x+','+r.z)===1);
}

export function collectMuseums(root,{lookup,terrain,catalog,includeReviewed=false}={}) {
  const read = p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
  const source = read('data/places/portal-leisure.json').groups.museum;
  if (source.url!=='https://www.data.go.kr/data/15017323/standard.do' ||
      source.license!=='이용허락범위 제한 없음' || source.dates.join('/')!=='2019-09-17/2026-11-25') {
    throw Error('Review museum register provenance and dates');
  }
  const index = registeredPoints(root,catalog ?? read('public/app-ext/regional-index.json'),'museum');
  lookup ??= loadBoundaries(root,districts(read('data/gov/korea-sigungu-2025.json').rows));
  terrain ??= landSampler();
  const dry = (x,z)=>terrain(x,z) && groundAt(x,z).every(v=>v!==13 && v!==255);
  const exact = distinctMuseums(source.rows.map(row=>matchMuseum(row,index,lookup,dry)));
  // Relay stops require identical pins. A short offset can change their
  // walking distance or water crossing, so opt in only for the directory.
  if (!includeReviewed) return exact;
  const extra = reviewedMuseums({
    source:source.rows, wikidata:read('data/places/wikidata-culture.json'),
    index, lookup, project:toWorld, dry,
    cityOf:area=>provinces.get(area.region)+' '+area.name,
  });
  // Append the reviewed portal records. Keep all earlier row positions,
  // and resolve facilities from the register name and coordinates as usual.
  for (const {city,record} of extra) {
    const point = portalPoint(record,lookup,dry,(_,district)=>district===city);
    if (point) exact.push(point);
  }
  return exact;
}

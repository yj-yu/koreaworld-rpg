// The relay uses a province and a city or county. Metropolitan museums
// retain the SGIS borough instead, including county enclaves and Sejong.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadAreas } from '../regional-services/areas.mjs';
import { registeredPoints, mapKey } from '../regional-access/portal-map.mjs';
import { toWorld } from '../heritage-kr/ground.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { landSampler } from './tree-register.mjs';
import { distinctMuseums, museumName } from './museum-source.mjs';

export const cities = [
  {id:'bs', name:'부산'}, {id:'dg', name:'대구'}, {id:'gj', name:'광주'},
  {id:'dj', name:'대전'}, {id:'us', name:'울산'}, {id:'sj', name:'세종'},
  {id:'ic', name:'인천'},
];

export function metroDistrict(label) {
  if (label==='세종시') return {region:'sj',district:label};
  const split = /^([^ ]+) ([가-힣]+[구군])$/.exec(label);
  if (!split) return;
  const [,province,district] = split;
  if (province==='전남광주' && !district.endsWith('구')) return;
  const city = cities.find(row=>row.name===(province==='전남광주'?'광주':province));
  if (city) return {region:city.id,district};
}

export function metroMuseums(root, existing) {
  const read = p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
  const source = read('data/places/portal-leisure.json').groups.museum;
  const catalog = read('public/app-ext/regional-index.json');
  const map = registeredPoints(root,catalog,'museum',label=>label);
  const taken = new Set(existing.map(p=>p.x+','+p.z));
  const seen = new Set();
  for (const key of map.keys()) {
    const [,x,z] = JSON.parse(key), pin=x+','+z;
    if (seen.has(pin)) taken.add(pin);
    seen.add(pin);
  }
  const geo = loadAreas(), land = landSampler();
  const rows = [];
  for (const [name,lat,lon] of source.rows) {
    if (!museumName(name)) continue;
    const [wx,wz] = toWorld(lat,lon);
    const area = geo.names[geo.at(wx,wz)], district = metroDistrict(area);
    if (!district || map.get(mapKey(name,wx,wz))!==area) continue;
    const x = Math.round(wx), z = Math.round(wz);
    if (taken.has(x+','+z) || !land(wx,wz) || groundAt(wx,wz).some(c=>c===13 || c===255)) continue;
    rows.push({...district,name,lat,lon,x,z});
  }
  return distinctMuseums(rows);
}

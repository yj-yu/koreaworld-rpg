// Cross-check the quiz reference, source record, regional map and SGIS city.
// Keep catalogue names and matching tables in the offline build.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { readCsv } from '../heritage-kr/csv.mjs';
import { toWorld } from '../heritage-kr/ground.mjs';
import { districts, regions } from '../regional-relay/districts.mjs';
import { districtKey, loadBoundaries } from '../regional-relay/geography.mjs';

const kinds = {
  library:['library','15013109'], museum:['museum','15017323'],
  forest:['forest','15013111'], market:['traditional','15012894'],
  attraction:['attraction','15021141'], park:['park','15012890'],
  heritage:['monument','khs'],
};
const clean = s=>s.normalize('NFC').replace(/\s+/g,'');
const province = new Map(regions.map(r=>[r.id,r.name]));
const nameKey = (category,name)=>category+'/'+clean(name);
const pin = (x,z)=>Math.round(x)+','+Math.round(z);

function add(map,key,value) {
  const all = map.get(key) || [];
  all.push(value);
  map.set(key,all);
}

export function sourceIndex(root) {
  const read = path=>readFileSync(resolve(root,path),'utf8');
  const json = path=>JSON.parse(read(path));
  const boundaries = loadBoundaries(root,districts(json('data/gov/korea-sigungu-2025.json').rows));
  const index = json('public/app-ext/regional-index.json');
  const labels = new Map(), source = new Map(), pins = new Map();
  const portals = {
    ...json('data/places/portal-leisure.json').groups,
    ...json('data/places/portal-regions.json').groups,
    attraction:json('data/places/portal-attractions.json'),
  };
  function register(category,name,lat,lon,metadata) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    const [x,z] = toWorld(lat,lon);
    add(source,nameKey(category,name),{x,z,lat,lon,metadata});
  }
  for (const [category,id] of Object.values(kinds)) {
    if (id==='khs') {
      for (const row of readCsv(resolve(root,'data/heritage/khs-sites.csv'))) {
        register(category,row.name,+row.lat,+row.lon,row);
      }
    } else {
      const portal = portals[category];
      if (portal.url!=='https://www.data.go.kr/data/'+id+'/standard.do' ||
          portal.license!=='이용허락범위 제한 없음') throw Error('Review quiz source '+category);
      for (const [name,lat,lon] of portal.rows) register(category,name,lat,lon);
    }
    for (const box of index.nearby[category]) {
      const key = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(key)) throw Error('Invalid map page key');
      const raw = read('public/korea/regional-pages/'+key+'.json').replaceAll('\r\n','\n');
      if (createHash('sha256').update(raw).digest('hex').slice(0,20)!==key) {
        throw Error('Stale regional quiz input '+key);
      }
      for (const [name,x,z,kind,area] of JSON.parse(raw)) {
        if (kind!==category) throw Error('Unexpected map type');
        const city = districtKey(index.areas[area] || '');
        if (!city) continue;
        const key = nameKey(category,name);
        add(labels,city+'/'+key,{x,z,name});
        add(pins,category+'/'+pin(x,z),key);
      }
    }
  }
  return {boundaries,source,labels,pins};
}

export function resolvePlace(row,audit,db,land) {
  const [city,type,title,,,,source,ref] = row;
  if (audit?.[0]!==source || audit[1]!==ref) throw Error('Unmatched quiz evidence');
  const entry = kinds[type];
  if (!entry || entry[1]!==source) return;
  const [kind] = entry;
  // Education office names can be shortened in the question. Only use the
  // full provider name from its recorded identifier, never a fuzzy match.
  const official = /^\d+:\d{4}-\d{2}-\d{2}:(.+)$/.exec(ref)?.[1] || title;
  if (/폐쇄|폐업|폐관|미개방|운영중단|미개장|휴관|공사중|통제구역|영업중단/.test(clean(official))) return;
  const full = clean(official), short = clean(title);
  const names = [full,full.replace(/\([^)]*\)/g,''),full.replace(/[()]/g,'')];
  if (!names.some(name=>name===short ||
      (kind==='library' && name.replace(/^[가-힣]+(?:교육청|교육지원청)/,'')===short))) return;
  const key = nameKey(kind,official);
  const places = db.labels.get(city+'/'+key);
  if (places?.length!==1) return;
  const [{x,z}] = places;
  if (db.pins.get(kind+'/'+pin(x,z))?.length!==1) return;
  const matches = (db.source.get(key) || []).filter(point=>{
    if (Math.round(point.x)!==x || Math.round(point.z)!==z) return false;
    const area = db.boundaries(point);
    if (!area || province.get(area.region)+' '+area.name!==city) return false;
    const h = point.metadata;
    return !h || (districtKey(h.province+' '+h.county)===city && h.county===area.name && h.kind_code===audit[2] &&
      h.province_code===audit[3] && h.number===audit[4]);
  });
  if (matches.length!==1 || !land(x,z)) return;
  return [x,z];
}

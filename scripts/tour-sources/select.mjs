// Rank once during refresh, never during a frame. Review the resulting shortlist before baking.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { checkAccess } from '../tour-access/index.mjs';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { PHOTO_DATA } from '../../public/journey/photo-data.js';
import { FOOD_DATA } from '../../public/journey/food-data.js';
import { VIEW_DATA } from '../../public/journey/view-data.js';
import { VIEW_TOP } from '../../public/journey/view-top.js';
import { buildTours, REACH_M } from '../../public/journey/tour-core.js';
import { xz } from '../lib/korea-cells.mjs';
import { reviewStops } from './reviewed-stops.mjs';
import { distance, inside, center } from './geometry.mjs';

const cities = CITY_DATA.cities;
const old = buildTours({cities,photo:PHOTO_DATA.cities,food:FOOD_DATA.cities,views:VIEW_DATA.views,tops:VIEW_TOP}, (a,b)=>xz(b,a));
const read = p => JSON.parse(readFileSync('raw/' + p + '.json'));
const sources = [...read('tour-sources/heritage'),...read('tour-sources/markets'),...read('civic/candidates'),...read('civic/extra'),...read('tour-sources/heritage-local')];

const weights = {tree:5,market:9,museum:10,heritage:9,library:5,park:6,landmark:10,photo:10,food:9};
const selected = {}, debug = {};
function local(c,p) {
  const [province, district] = p.address.trim().split(/\s+/);
  const sd = province.replace(/^경상/,'경').replace(/^전라/,'전').replace(/^충청/,'충').slice(0,2);
  return sd === c.id.slice(0,2) && (!c.id.includes(' ') || district === c.id.split(' ')[1]);
}
for (const c of cities) {
  if (old.some(t=>t.id===c.id)) continue;
  const pool = sources.filter(p=>local(c,p));
  for (const [data,source,kind] of [[cities,'city','landmark'],[PHOTO_DATA.cities,'photo','photo'],[FOOD_DATA.cities,'food','food']]) {
    for (const [name,type,lat,lon] of data.find(a=>a.id===c.id)?.spots || []) {
      if (source==='city' && !['l','p'].includes(type)) continue;
      pool.push({name,lat,lon,source,kind,ref:c.id+'/'+name});
    }
  }
  const valid = [];
  debug[c.id] = [];
  for (const p of pool) {
    const name = p.name.replace(/\([^)]*\)/g,'').replace(/^(경상북도|경상남도|충청남도|충청북도|강원특별자치도|전남광주통합특별시|전라남도|전북특별자치도)교육청\s*/,'').trim();
    const lat = +p.lat.toFixed(6), lon = +p.lon.toFixed(6);
    if (p.kind==='tree' && c.id!=='전남 신안군') continue;
    if (!inside(c,lat,lon) || !/^[가-힣0-9a-zA-Z ]{2,32}$/.test(name) ||
        /제?\d+호|^\d+공원|작은도서관|어린이공원|묘역|사택|생가|고택|종택|가옥|군부대|폐관|공사중|영정|권[0-9]|초조본|^정보센터$|^소공원$|^공원$|^문화공원$|^역사공원$|^호수$|^광 덕$|sk소공원|리조트|골프|호텔|유원시설|군사시설|설해원|^마동$|패러글라이딩|^수변공원$|^문화소공원$|현판|오토캠핑장/.test(name)) continue;
    const access = checkAccess(lat,lon);
    debug[c.id].push([name,lat,lon,access.ok ? Math.round(access.distanceM):access.reason]);
    if (!access.ok) continue;
    const d = distance(...center(c),lat,lon);
    const score = weights[p.kind] + (p.source==='15021141'?2:0) - (p.source==='15013112'?6:0) - (p.kind==="park" && /\d/.test(name)?4:0) - d * .48 - access.distanceM/150 + (/역사|문화|수변|호수|생태/.test(name)?1:0);
    valid.push({name,lat,lon,kind:p.kind,source:p.source,ref:p.ref,score});
  }
  let picks = [];
  const key = p => p.name.replaceAll(' ','').replace(c.name,'');
  const compatible = (p,q) => key(p)!==key(q) &&
    Math.hypot((q.lat-p.lat)*110950,(q.lon-p.lon)*88237)>2*REACH_M;
  while (picks.length<5) {
    const rank = p => p.score - (picks.some(q=>q.kind===p.kind)?5:0);
    const best = valid.filter(p=>picks.every(q=>compatible(p,q)))
      .sort((a,b)=>rank(b)-rank(a) || (a.name<b.name?-1:1))[0];
    if (!best || (picks.length>=3 && rank(best)<3)) break;
    picks.push(best);
  }
  picks = reviewStops(c.id, picks, valid, compatible);
  if (picks.length<3 || new Set(picks.map(p=>p.kind)).size<2) console.log(c.id, picks.map(p=>p.name),debug[c.id].length);
  selected[c.id] = picks.map(({score,...row})=>{
    // Some municipalities put the feature type only in the category column.
    if (row.kind==='park' && !/공원|숲|정원$|장미원$/.test(row.name)) row.name += '공원';
    row.name = row.name.replace(/^충청남도.+교육(?:지원)?청/,'');
    return row;
  });
}
writeFileSync('raw/tour-sources/debug.json',JSON.stringify(debug));
writeFileSync('raw/tour-sources/selected.json',JSON.stringify(selected));

if (process.argv.includes('--write')) {
  for (const [id, places] of Object.entries(selected)) {
    if (places.length < 3 || new Set(places.map(p=>p.kind)).size < 2)
      throw Error('Incomplete route: ' + id);
  }
  const dir = 'data/journey/tours';
  mkdirSync(dir,{recursive:true});
  const groups = new Map();
  for (const [id, places] of Object.entries(selected)) {
    const region = id.split(' ')[0];
    if (!groups.has(region)) groups.set(region, []);
    for (const {name,lat,lon,kind,source,ref} of places)
      groups.get(region).push([id,name,lat,lon,kind,source,ref]);
  }
  for (const [region, rows] of groups)
    writeFileSync(dir+'/'+region+'.json', '[\n' + rows.map(r=>'  '+JSON.stringify(r)).join(',\n') + '\n]\n');
}

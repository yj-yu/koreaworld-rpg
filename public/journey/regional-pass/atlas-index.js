import {fromPlayer,matcher} from './planner.js';

const prefixes = [
  ['heritage-tourism-','tourism'],
  ['heritage-trails-','trails'],
  ['cargo-','delivery'],
  ['transit-extra-','bus'],
  ['port-extra-','ferry'],
  ['tourism-','tourism'],
  ['trails-','trails'],
  ['bus-','bus'],
  ['ferry-','ferry']
];
export function categoryFor(id) {
  if (typeof id!=='string' || !/^[a-z0-9-]{3,96}$/.test(id)) return null;
  for (const pair of prefixes) {
    if (id.length>pair[0].length && id.startsWith(pair[0])) return pair[1];
  }
  return null;
}

function requireField(ok) {
  if (!ok) throw Error('Invalid regional journey index');
}

// Route details load only on selection.
export function decodeAtlas(doc) {
  const packed = doc?.v===2;
  const groups = packed ? doc.groups : doc?.v===1 ? [['','',doc.areas]] : null;
  requireField(Array.isArray(groups) && groups.length && groups.length<=30);
  const size = packed ? 2 : 3;
  const areas = new Set(), ids = new Set(), result = [];
  const label = s=>typeof s==='string' && s.length>0 && s.length<=84;
  for (const group of groups) {
    requireField(Array.isArray(group) && group.length===3);
    const [province,region,rows] = group;
    if (packed) requireField(label(province) && label(region));
    requireField(Array.isArray(rows) && rows.length && result.length+rows.length<=260);
    for (const row of rows) result.push(decode(row,province,region));
  }
  return result;

  function decode(row,province,region) {
    requireField(Array.isArray(row) && row.length===3 && label(row[0]) && label(row[1]));
    const area = packed ? province+' '+row[0] : row[0];
    const en = packed ? row[1]+', '+region : row[1];
    const refs = row[2];
    requireField(area.length<=48 && /^[가-힣]+ [가-힣 ]+$/.test(area));
    requireField(en.length<=84 && /^[A-Za-z][A-Za-z, '-]+$/.test(en));
    requireField(!areas.has(area) && Array.isArray(refs) && refs.length>0 && refs.length<=60);
    areas.add(area);
    const routes = refs.map(ref=>{
      requireField(Array.isArray(ref) && (ref.length===size || ref.length===size+2));
      const [id,value] = ref, ko = ref[size], en = ref[size+1];
      if (packed) requireField(Number.isSafeInteger(value));
      const lat = packed ? (33e6+Math.floor(value/1e7))/1e6 : value;
      const lon = packed ? (124e6+value%1e7)/1e6 : ref[2];
      if (ref.length>size) {
        for (const label of [ko,en]) {
          requireField(typeof label==='string' && label.length>0 && label.length<=120 && !/[<>]/.test(label));
        }
      }
      const category = categoryFor(id);
      requireField(category && !ids.has(id) && ids.size<500);
      requireField(Number.isFinite(lat) && lat>=33 && lat<=39);
      requireField(Number.isFinite(lon) && lon>=124 && lon<=132);
      ids.add(id);
      return {id,category,lat,lon,ko,en};
    });
    return {area,en,province:province || area.split(' ')[0],routes};
  }
}

export async function loadAtlas(signal) {
  const url = new URL('../../data/regional-pass/atlas.json',import.meta.url);
  const response = await fetch(url,{signal});
  if (!response.ok) throw Error('Journey directory HTTP '+response.status);
  const doc = await response.json();
  signal.throwIfAborted();
  if (doc?.v!==1 && doc?.v!==2) globalThis.dispatchEvent?.(new Event('koop:skew'));
  return decodeAtlas(doc);
}

export function nearestStarts(area,position,toXZ) {
  return area.routes.map(ref=>({
    ...ref,km:fromPlayer([null,null,ref.lat,ref.lon],position,toXZ)
  })).sort((a,b)=>(a.km??Infinity)-(b.km??Infinity));
}

// Sort only the selected area.
function nearestKm(area,position,toXZ) {
  let best = null;
  for (const ref of area.routes) {
    const km = fromPlayer([null,null,ref.lat,ref.lon],position,toXZ);
    if (km!==null && (best===null || km<best)) best = km;
    if (best===0) break;
  }
  return best;
}

export function areaProgress(area,done,favorites) {
  const themes = new Set();
  let visited;
  let completed = 0;
  let saved = 0;
  for (const ref of area.routes) {
    themes.add(ref.category);
    if (done.has(ref.id)) {
      completed++;
      (visited ??= new Set()).add(ref.category);
    }
    if (favorites.has(ref.id)) saved++;
  }
  return {
    total:area.routes.length,completed,saved,
    types:themes.size,visited:visited?.size??0,
    finished:completed===area.routes.length
  };
}

export function normalize(text) {
  return text.normalize('NFC').toLowerCase().replace(/[ ,'’-]/gu,'');
}

// Keep the province to distinguish both 고성군.
export function addressToken(word) {
  return word.replace(/^(강원|전북|제주)특별자치도/,'$1')
    .replace(/^(강원|경기|제주)도/,'$1')
    .replace(/^(경상|충청|전라)(남|북)도/,(_,region,side)=>region[0]+side)
    .replace(/^(대구|울산)광역시/,'$1');
}

export function searchWords(query) {
  return query.slice(0,64).split(/\s+/u).map(normalize).filter(Boolean)
    .map(word=>matcher(addressToken(word)));
}

export function makeDirectory(areas,{done,favorites,position,toXZ}) {
  const provinces = new Map();
  let started=0, finished=0, near=false;
  const entries = areas.map(area=>{
    const progress = areaProgress(area,done,favorites);
    const km = nearestKm(area,position,toXZ);
    const key = area.province;
    const group = provinces.get(key)??{count:0,started:0,finished:0};
    group.count++;
    if (progress.completed) { group.started++; started++; }
    if (progress.finished) { group.finished++; finished++; }
    if (km!==null) near=true;
    provinces.set(key,group);
    return {area,progress,km,name:null};
  });
  const filters = {
    started:p=>p.completed>0 && !p.finished,
    empty:p=>p.completed===0,
    multi:p=>p.types>1,
    saved:p=>p.saved>0,
    finished:p=>p.finished
  };
  function find({query='',filter='',province='',page=0,near=false}={}) {
    const words = searchWords(query);
    const test = Object.hasOwn(filters,filter) && filters[filter];
    const matches = entries.filter(e=>{
      if (province && e.area.province!==province || test && !test(e.progress)) return false;
      if (!words.length) return true;
      e.name ??= normalize(e.area.area+'|'+e.area.en);
      for (const match of words) if (!match(e.name)) return false;
      return true;
    });
    if (near) matches.sort((a,b)=>(a.km??Infinity)-(b.km??Infinity));
    const pages = Math.ceil(matches.length/6);
    const index = Math.max(0,Math.min(Math.trunc(page)||0,pages-1));
    return {total:matches.length,pages,index,items:matches.slice(index*6,index*6+6)};
  }
  return {provinces,find,count:entries.length,started,finished,near};
}

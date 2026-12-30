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
  return prefixes.find(([prefix])=>id.startsWith(prefix) && id.length>prefix.length)?.[1]??null;
}

function requireField(ok) {
  if (!ok) throw Error('Invalid regional journey index');
}

// A separate, opt-in directory contains only area labels, references and
// rounded start positions. Visiting a county never downloads every itinerary.
export function decodeAtlas(doc) {
  requireField(doc?.v===1 && Array.isArray(doc.areas) && doc.areas.length>0 && doc.areas.length<=260);
  const areas = new Set();
  const ids = new Set();
  return doc.areas.map(row=>{
    requireField(Array.isArray(row) && row.length===3);
    const [area,en,refs] = row;
    requireField(typeof area==='string' && area.length<=48 && /^[가-힣]+ [가-힣 ]+$/.test(area));
    requireField(typeof en==='string' && en.length<=84 && /^[A-Za-z][A-Za-z, '-]+$/.test(en));
    requireField(!areas.has(area) && Array.isArray(refs) && refs.length>0 && refs.length<=60);
    areas.add(area);
    const routes = refs.map(ref=>{
      requireField(Array.isArray(ref) && (ref.length===3 || ref.length===5));
      const [id,lat,lon,ko,en] = ref;
      if (ref.length===5) {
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
    return {area,en,province:area.split(' ')[0],routes};
  });
}

export async function loadAtlas(signal) {
  const url = new URL('../../data/regional-pass/atlas.json',import.meta.url);
  const response = await fetch(url,{signal});
  if (!response.ok) throw Error('Journey directory HTTP '+response.status);
  const doc = await response.json();
  signal.throwIfAborted();
  if (doc?.v!==1) globalThis.dispatchEvent?.(new Event('koop:skew'));
  return decodeAtlas(doc);
}

export function nearestStarts(area,position,toXZ) {
  return area.routes.map(ref=>({
    ...ref,km:fromPlayer([null,null,ref.lat,ref.lon],position,toXZ)
  })).sort((a,b)=>(a.km??Infinity)-(b.km??Infinity));
}

// The directory displays one distance per area. Only the selected
// county needs a sorted copy of the individual route references.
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
  const visited = new Set();
  let completed = 0;
  let saved = 0;
  for (const ref of area.routes) {
    themes.add(ref.category);
    if (done.has(ref.id)) {
      completed++;
      visited.add(ref.category);
    }
    if (favorites.has(ref.id)) saved++;
  }
  return {
    total:area.routes.length,completed,saved,
    types:themes.size,visited:visited.size,
    finished:completed===area.routes.length
  };
}

export function normalize(text) {
  return text.normalize('NFC').toLowerCase().replace(/[ ,'’-]/gu,'');
}

// Collapse pasted addresses once per query. Keep district names such as
// 고성군 distinct by retaining the province in the search term.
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
  const entries = areas.map(area=>{
    const progress = areaProgress(area,done,favorites);
    const km = nearestKm(area,position,toXZ);
    const name = normalize(area.area+'|'+area.en);
    const key = area.province;
    const group = provinces.get(key)??{count:0,started:0,finished:0};
    group.count++;
    if (progress.completed) group.started++;
    if (progress.finished) group.finished++;
    provinces.set(key,group);
    return {area,progress,km,name};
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
    const matches = entries.filter(entry=>
      (!province || entry.area.province===province) &&
      (!Object.hasOwn(filters,filter) || filters[filter](entry.progress)) &&
      words.every(matches=>matches(entry.name)));
    if (near) matches.sort((a,b)=>(a.km??Infinity)-(b.km??Infinity));
    const pages = Math.ceil(matches.length/6);
    const index = Math.max(0,Math.min(Math.trunc(page)||0,pages-1));
    return {total:matches.length,pages,index,items:matches.slice(index*6,index*6+6)};
  }
  return {
    provinces,find,
    count:entries.length,
    started:entries.filter(e=>e.progress.completed>0).length,
    finished:entries.filter(e=>e.progress.finished).length,
    near:entries.some(e=>e.km!==null)
  };
}

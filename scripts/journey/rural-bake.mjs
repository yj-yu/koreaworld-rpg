import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { stationTargets,stationChoices } from './rural-stations.mjs';
import { stationReview } from './rural-branch-review.mjs';
import { appendBranches } from './rural-branch-pack.mjs';
import { ruralLinks } from './rural-links.mjs';

const root = resolve(import.meta.dirname,'../../public');
const dir = 'data/rural-rides';
const byName = ([a],[b])=>a<b?-1:a>b?1:0;
const position = p=>[p.name,Math.round(p.x),Math.round(p.z)];

// A district usually fits in one file. For larger districts, split only
// at township boundaries to keep both directions together on the phone.
export function pack(area,towns) {
  const data = {v:1,area,towns:[],names:[],targets:[],lines:[],stops:[],legs:[]};
  const ids = new Map();
  const put = (table,row)=>{
    const key = table+JSON.stringify(row);
    if (!ids.has(key)) ids.set(key,data[table].push(row)-1);
    return ids.get(key);
  };
  const stop = p=>put('stops',position(p));
  for (const [local,visits] of towns) {
    const labels = Map.groupBy(visits,v=>v.site.name);
    data.towns.push([local.split('|')[2],data.names.length,labels.size]);
    for (const [name,group] of [...labels].sort(byName)) {
      data.names.push([name,data.legs.length,group.length]);
      group.sort((a,b)=>Number(!!a.route.est)-Number(!!b.route.est) || a.cost-b.cost);
      for (const {terminal:h,site,route,back,start,end,next,count,days} of group) {
        if (site.area!==area || site.local!==local) throw Error('Mismatched district');
        data.legs.push([
          put('targets',[...position(h),h.kind,h.area]),Number(back),
          put('lines',[route.no,days,route.est]),stop(start.stop),stop(end.stop),
          stop(next),(back?end:start).gap,count
        ]);
      }
    }
  }
  return data;
}

function* split(area,towns) {
  const data = pack(area,towns);
  const text = JSON.stringify(data);
  // Leave room for additional legs without making a phone decode a
  // larger district on each visit. A single township stays indivisible.
  const budget = towns.length===1 ? 32000 : 24000;
  if (Buffer.byteLength(text)<=budget && gzipSync(text).length<=11000) {
    yield {data,towns};
    return;
  }
  if (towns.length<2) throw Error('Oversize town '+towns[0][0]);
  const at = towns.length>>1;
  yield* split(area,towns.slice(0,at));
  yield* split(area,towns.slice(at));
}

// Preserve the district file for older clients and towns without new
// choices. Select one self-contained file per visit, never a second fetch.
function stationPacks(area,towns,data,stations) {
  const count = data.legs.length;
  const expanded = stationChoices(data,stations);
  if (expanded.legs.length===count) return {base:data,extra:[]};
  const base = pack(area,towns);
  const affected = towns.filter((_,i)=>{
    const [,start,n] = base.towns[i];
    for (let j=start;j<start+n;j++) {
      if (base.names[j][2]!==expanded.names[j][2]) return true;
    }
    return false;
  });
  if (affected.length===towns.length) return {base:expanded,extra:[]};
  const extra = [stationChoices(pack(area,affected),stations)];
  return {base,extra};
}

export function generate(rides,branches=[]) {
  const rail = JSON.parse(readFileSync(resolve(root,'korea/rail-links/direct.json')));
  const stations = stationTargets(rail.places);
  const files = new Map(), regions = [], urls = [], pending = [], additional = [];
  let added = 0;
  const names = JSON.parse(readFileSync(resolve(root,'app-ext/regional-index.json'))).areas;
  for (const [area,rows] of [...Map.groupBy(rides,v=>v.site.area)].sort(byName)) {
    const id = names.indexOf(area);
    if (id<1) throw Error('Bad area '+area);
    const towns = [...Map.groupBy(rows,v=>v.site.local)].sort(byName);
    const index = [];
    let part = 0;
    const extras = [], more = [];
    const branch = branches.filter(r=>r.site.area===area);
    for (const group of split(area,towns)) {
      const {base,extra} = stationPacks(area,group.towns,group.data,stations);
      const file = id+'-'+(part++)+'.json';
      for (const [town] of base.towns) index.push([town,urls.length]);
      extras.push(...extra);
      if (branch.length) {
        for (const page of extra) added += appendBranches(page,branch);
        const remaining = group.towns.filter(([local])=>branch.some(r=>r.site.local===local) &&
          !extra.some(p=>p.towns.some(([town])=>town===local.split('|')[2])));
        // If all towns moved out, keep the original page in active use.
        // Its old town records must remain readable for previous clients.
        const covered = extra.reduce((n,p)=>n+p.towns.length,0);
        if (remaining.length && remaining.length+covered===group.towns.length) {
          added += appendBranches(base,branch.filter(r=>remaining.some(([key])=>key===r.site.local)));
        } else if (remaining.length) {
          const page = stationChoices(pack(area,remaining),stations);
          added += appendBranches(page,branch);
          more.push(page);
        }
      }
      emit(file,base);
    }
    for (const data of extras) pending.push({file:id+'-'+(part++)+'.json',index,data});
    for (const data of more) additional.push({file:id+'-'+(part++)+'.json',index,data});
    regions.push([area,index]);
  }
  if (added!==branches.length) throw Error('Unmatched station rides');
  pending.push(...additional);
  // Keep all existing URL slots stable, including unrelated districts.
  for (const {file,index,data} of pending) {
    for (const [town] of data.towns) index.find(([name])=>name===town)[1] = urls.length;
    emit(file,data);
  }
  function emit(file,data) {
    const text = JSON.stringify(data);
    if (Buffer.byteLength(text)>32000 || gzipSync(text).length>11000) throw Error('Oversize '+file);
    urls.push("  new URL('../../../"+dir+'/'+file+"',import.meta.url),");
    files.set(file,text);
  }
  const source = [
    '// Generated by scripts/journey/rural-bake.mjs. Loaded from district search on request.',
    'export const regions = [',...regions.map(region=>'  '+JSON.stringify(region)+','),'];','export const urls = [',...urls,'];',''
  ].join('\n');
  return {files,source};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const check = process.argv.includes('--check');
  const review = stationReview(JSON.parse(readFileSync(resolve(root,'korea/rail-links/direct.json'))).places);
  const rides = ruralLinks(review.collect), {files,source} = generate(rides,review.finish());
  if (!rides.length) throw Error('No rural rides');
  const folder = resolve(root,dir);
  if (!check) mkdirSync(folder,{recursive:true});
  function emit(file,text) {
    if (!check) writeFileSync(file,text);
    else if (readFileSync(file,'utf8')!==text) throw Error('Stale file '+file);
  }
  for (const key of readdirSync(folder)) if (!files.has(key)) throw Error('Obsolete rural file '+key);
  for (const [key,text] of files) emit(resolve(folder,key),text);
  emit(resolve(root,'app-ext/regional/district/rural-index.js'),source);
  console.log('Rural rides',rides.length,'shards',files.size);
}

// Match names to real stops, never to a guessed village centre.
import { readFileSync } from 'node:fs';
import { nationalStops, clean } from '../bus/lib.mjs';
import { PASS } from '../lib/bus-place.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { consistentArea, hamletName } from '../regional-services/hamlet-names.mjs';
import { ruralLabel } from './registered-ri.mjs';

const folder = new URL('../../data/bus/routes/',import.meta.url);
const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function stopRegister(town,dry,rows=nationalStops()) {
  const ids = new Set(), names = new Map(), groups = new Map(), eligible = new Map();
  for (const s of rows) {
    if (!s.id || ids.has(s.id)) throw Error('Ambiguous national stop ID');
    ids.add(s.id);
    const [x,z] = xz(s.lon,s.lat), local = town(x,z);
    const name = ruralLabel(s.name,local);
    if (!name) continue;
    const raw = clean(s.name);
    const key = local+'|'+name;
    const p = {id:s.id,name,raw,x,z,key,local};
    if (!names.has(raw)) names.set(raw,[]);
    names.get(raw).push(p);
    if (!consistentArea(s.city,local) || !dry(p)) continue;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(p);
  }
  // Opposite platforms may share a label. Never merge remote clusters.
  for (const candidates of groups.values()) {
    // A bare ri and a village hall can be far apart. Keep established
    // labels and their exact platforms intact when both share a key.
    const established = candidates.filter(p=>hamletName(p.raw));
    const group = established.length ? established : candidates;
    if (group.some(a=>group.some(b=>dist(a,b)>200))) continue;
    for (const p of group) eligible.set(p.id,p);
  }
  return ([id,label,lat,lon])=>{
    const raw = clean(label);
    if (!names.has(raw) || !id) return;
    const [x,z] = xz(lon,lat), position = {x,z};
    const found = eligible.get(id);
    if (ids.has(id)) {
      if (found?.raw===raw && dist(found,position)<1 && town(x,z)===found.local) return found;
      return;
    }
    // Some municipalities publish a separate ID namespace. Reject ties
    // even when only one candidate would have passed the locality filter.
    const hits = names.get(raw).filter(p=>dist(p,position)<=5);
    if (hits.length===1 && hits[0].local===town(x,z)) return eligible.get(hits[0].id);
  };
}

export function identifyRoutes({stops,routes},match) {
  const counts = new Map();
  for (const [id] of stops) counts.set(id,(counts.get(id)??0)+1);
  const rows = stops.map(row=>{
    const name = clean(row[1]);
    if (!PASS.test(name)) return {name,ref:counts.get(row[0])===1 ? match(row) : undefined};
  });
  const index = new Map();
  for (const r of routes) {
    const id = String(r.id);
    if (index.has(id)) throw Error('Duplicate local route');
    index.set(id,r.stops.map(i=>{
      if (!Object.hasOwn(rows,i)) throw Error('Invalid route stop');
      return rows[i];
    }).filter(Boolean));
  }
  return index;
}

// Keep one municipal input at a time. An edited line or skipped stop
// invalidates its positional join with the currently playable route.
export function routeReader(match) {
  let file, index;
  return (region,route)=>{
    const colon = route.id.indexOf(':');
    const key = region+'/'+route.id.slice(0,colon)+'.json';
    if (colon<=0 || !/^[\w-]+\/[\w-]+\.json$/.test(key)) throw Error('Bad route key '+key);
    if (file!==key) {
      file = key;
      index = identifyRoutes(JSON.parse(readFileSync(new URL(key,folder))),match);
    }
    const rows = index.get(route.id.slice(colon+1));
    if (rows?.length===route.stops.length && rows.every((s,i)=>s.name===route.stops[i].name)) return rows;
  };
}

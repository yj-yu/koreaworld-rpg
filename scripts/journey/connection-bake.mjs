// Run node scripts/journey/connection-bake.mjs [--check] from any directory.
// Sources: data/bus/README.md and routes/<region>/<city>.json (per-city sources,
// licences and estimate flags), as snapped to the playable bus tiles by bake-bus.
// Terminals: OSM contributors via iseohyun/transit (ODbL), MOLIT TAGO (KOGL 1).
// Markets: SEMAS national register. Heritage: Korea Heritage Service, see
// scripts/journey/heritage-directory.py. Ferry berths: OSM via Overture (ODbL).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { xz } from '../lib/korea-cells.mjs';
import { terminals as airports } from '../airport-bus/game.mjs';
import { PORTS } from '../../public/harbours/ports.js';
import { piers } from '../../public/journey/islands/piers.js';
import { atRailStation, createRailCore } from '../../public/journey/rail-core.js';
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { decode } from '../../public/traffic-ext/bus-terminals-core.js';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';
import { links, pointLookup, addChoice } from './connection-matches.mjs';
import { provinces } from './rail-provinces.mjs';

const root = resolve(import.meta.dirname, '../../public');
const read = name => JSON.parse(readFileSync(resolve(root,name+'.json'),'utf8'));
const folder = 'data/connection-local';
const check = process.argv.includes('--check');
function write(name, text) {
  const file = resolve(root,name);
  if (check) {
    if (readFileSync(file,'utf8').replaceAll('\r\n','\n') !== text) throw Error('Stale '+name);
  } else {
    mkdirSync(dirname(file),{ recursive:true });
    writeFileSync(file,text);
  }
}

const points = [];
function add(type,name,[x,z],area='',county='') {
  if (!name || !Number.isFinite(x+z)) throw Error('Invalid '+type+' point');
  points.push({id:points.length, type, name, x:Math.round(x), z:Math.round(z), area, county});
}
const areas = read('data/bus-terminals/index').p.filter(([id])=>id!=='seoul');
for (const [area] of areas) {
  for (const t of decode(read('data/bus-terminals/'+area))) add('terminal',t.name,[t.x,t.z],area,t.county);
}
// The source station centre and the playable exit can be kilometres
// apart. Preserve working stop matches at signed platforms and nearby
// station centres. Otherwise search again at the actual journey exit.
const rail = createRailCore(RAIL_DATA,(lat,lon)=>xz(lon,lat),{});
for (const exit of rail.stations) {
  const [n,lat,lon] = RAIL_DATA.stations[exit.i];
  const station = n.replace(/역?$/,'역'), [x,z] = xz(lon,lat).map(Math.round);
  const place = atRailStation(exit,{x,z}) ? [x,z] : [exit.x,exit.z];
  add('rail',station,place);
  const province = provinces.get(n);
  if (province==='서울') continue;
  const area = areas.find(([,name])=>name===province);
  if (!area) throw Error('Missing station province '+station);
  add('station',station,place,area[0],province);
}
for (const [n,,,lat,lon] of read('data/market-directory').rows) add('market',n,xz(lon,lat));
for (const file of readdirSync(resolve(root,'data/heritage-local')).sort()) {
  if (!file.endsWith('.json')) continue;
  for (const [,,n,,lat,lon] of read('data/heritage-local/'+file.slice(0,-5)).rows) add('heritage',n,xz(lon,lat));
}
// There can be several berths serving the same named port. These are water
// positions, so the UI offers travel only to the adjacent bus stop.
for (const p of Object.values(PORTS)) {
  if (p.ship || points.some(q=>q.type==='ferry' && q.name===p.name)) continue;
  add('ferry',p.name,p.at);
}

// Island journeys also depart from meeting points on dry game roads
// (public/journey/islands/piers.js, OSM via Overture). Preserve the
// physical berth for shared ports. These additional pins imply neither
// new ferry service nor an actual walking route from the last bus stop.
const firstMeeting = points.length;
for (const {name,lon,lat} of Object.values(piers)) {
  if (!points.some(p=>p.type==='ferry' && p.name===name)) add('ferry',name,xz(lon,lat));
}

// Reuse KAC's regional airport scope and the game's terminal frontage
// (public/airports/sites.js). A city bus needs a named airport call,
// not merely a nearby stop on the far side of the airport fence.
// Airport provinces refer to the passenger terminal, not the city served.
const airportAreas = {
  CJU:'jeju', PUS:'busan', CJJ:'chungbuk', TAE:'daegu', MWX:'jeonnam',
  YNY:'gangwon', KWJ:'gwangju', USN:'ulsan', RSU:'jeonnam', KPO:'gyeongbuk',
  HIN:'gyeongnam', KUV:'jeonbuk', WJU:'gangwon',
};
for (const {code,ko,lat,lon,reach} of airports()) {
  const [x,z] = xz(lon,lat);
  if (points.some(t=>t.type==='terminal' && Math.hypot(t.x-x,t.z-z)<=500)) continue;
  const area = airportAreas[code];
  const province = areas.find(([id])=>id===area)?.[1];
  if (!province) throw Error('Missing terminal province '+code);
  add('airport',ko,[x,z],area,province);
  points.at(-1).reach = reach;
}

const nearby = pointLookup(points), choices = new Map();
for (const region of readdirSync(resolve(root,'bus')).sort()) {
  if (region==='coach' || region==='seoul') continue;
  const dir = 'bus/'+region+'/';
  const routes = joinTiles(read(dir+'index').map(k=>read(dir+'t_'+k)));
  for (const route of routes.values()) {
    route.key = region+'/'+route.id;
    for (const candidate of links(route,nearby)) addChoice(choices,candidate);
  }
}

function table() {
  const rows = [], index = new Map();
  function put(values) {
    const key = JSON.stringify(values);
    if (!index.has(key)) { index.set(key,rows.length); rows.push(values); }
    return index.get(key);
  }
  return {rows,put};
}
// Append new sites after the original rows to keep existing hub, stop,
// route and destination indices stable in the compact provincial tables.
const selected = [...new Set([...choices.values()].flat())];
const order = v=>v.terminal.type==='airport' ? 2 : Number(v.site.id>=firstMeeting);
selected.sort((a,b)=>order(a)-order(b));
const index = ['// Generated by scripts/journey/connection-bake.mjs. Station and terminal points select the nearest area.',
  'export const areas = ['];
for (const [area,name] of areas) {
  const terms = table(), sites = table(), stops = table(), lines = table(), rows = [];
  const stop = s=>stops.put([s.name,Math.round(s.x),Math.round(s.z)]);
  for (const v of selected) {
    const {terminal:t, site:p, route:r, start:a, end:b} = v;
    if (t.area !== area) continue;
    rows.push([terms.put([t.name,t.x,t.z,t.county,t.type==='airport'?2:Number(t.type==='station')]), sites.put([p.name,p.x,p.z,p.type]),
      Number(v.back), lines.put([r.no, v.days, r.est, r.key]), stop(a.stop), stop(b.stop),
      a.gap, b.gap, a.stop.i, v.count, stop(v.next), v.cost]);
  }
  if (!rows.length) throw Error('No links in '+area);
  rows.sort((a,b)=>a[0]-b[0] || a[1]-b[1] || a[2]-b[2] || a[11]-b[11]);
  for (const row of rows) row.pop(); // ranking is baked, not computed by the phone
  // A cached v2 reader rejects hub type 2. Keep its terms and links
  // intact and put only the new tail in an optional section. Stops,
  // destinations and lines are still shared by both sets of links.
  const pack = {v:2,area,terms:terms.rows,sites:sites.rows,stops:stops.rows,lines:lines.rows,rows};
  const split = terms.rows.findIndex(t=>t[4]===2);
  if (split!==-1) {
    const start = rows.findIndex(r=>r[0]>=split);
    pack.terms = terms.rows.slice(0,split);
    pack.rows = rows.slice(0,start);
    pack.airports = {terms:terms.rows.slice(split),rows:rows.slice(start)};
  }
  const payload = JSON.stringify(pack);
  write(folder+'/'+area+'.json',payload);
  const centers = terms.rows.flatMap(([,x,z])=>[x,z]);
  index.push("  ['"+area+"','"+name+"',new URL('../"+folder+"/"+area+".json',import.meta.url),"+JSON.stringify(centers)+"],");
  console.log(area, terms.rows.length, 'hubs,',sites.rows.length,'sites,',rows.length,'links,',Buffer.byteLength(payload),'bytes');
}
write('journey/connection-index.js',index.concat('];','').join('\n'));

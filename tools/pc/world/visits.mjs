// Reproducible native inspection cameras, one example per province. They are
// separate from live travel and never modify a save or choose a spawn point.
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Matrix4, Quaternion, Scene, Vector3 } from 'three';
import { createWeatherSystem } from '../../../src/weather.js';
import { sunPosition, moonPosition, moonFraction } from '../../../src/sun-pos.js';
import { landmarks } from './landmarks.mjs';
import { buildRegion } from './region.mjs';
import { regionCache } from './region-cache.mjs';
import { prepareSignBook } from './sign-book.mjs';
import { extendInspection,horizonRadius } from './horizon-worker.mjs';
import { manifest } from './terrain.mjs';
import { selectedMap } from './map-tiles.mjs';
import { encodeFrame, publish } from './protocol.mjs';

export const places = [
  ['seoul','서울','seoul-plaza'], ['busan','부산','seomyeon-street'],
  ['daegu','대구','daegu-83-tower'], ['incheon','인천','songdo-tri-bowl'],
  ['gwangju','광주','gwangju-yangdong-market'], ['daejeon','대전','daejeon-hanbit-tower'],
  ['ulsan','울산','ulsan-ganjeolgot-lighthouse'], ['sejong','세종','sejong-presidential-archives'],
  ['gyeonggi','경기','suwon-station'], ['gangwon','강원','gangneung-ojukheon'],
  ['chungbuk','충북','cheongju-national-museum'], ['chungnam','충남','cheonan-independence-hall'],
  ['jeonbuk','전북','jeonju-hanok-street'], ['jeonnam','전남','yeosu-jinnamgwan'],
  ['gyeongbuk','경북','gyeongju-cheomseongdae'], ['gyeongnam','경남','tongyeong-sebyeonggwan'],
  ['jeju','제주','jeju-gwandeokjeong'],
].map(([key,province,id]) => {
  const site = landmarks.find(l => l.id === id);
  if (!site) throw Error('Unknown camera target ' + id);
  return { key,province,site };
});

export function reference(site,layout,utcMs,angle = 0) {
  const item = layout.instances.find(row => row.id === site.id && row.asset === site.asset);
  if (!item || !Number.isSafeInteger(utcMs)) throw Error('Missing target or time');
  const [north,east,up] = item.location.map(n => n/100);
  const h = Math.max(3,site.height || 10), r = Math.max(9,site.radius || 25);
  const target = new Vector3(east,up+Math.min(h*.40,54),-north);
  // Choose an oblique overview within the same 1 km tile. Free inspection
  // in the editor can move to any distance. Heights are game estimates.
  const centre = Math.atan2(500-target.x,500-target.z);
  const radius = Math.min(300,Math.max(48,h*1.4+r*.88));
  const eye = target.clone().add(new Vector3(Math.sin(centre+angle)*radius,
    Math.max(21,h*.65+radius*.34),Math.cos(centre+angle)*radius));
  eye.x = Math.max(2,Math.min(998,eye.x));
  eye.z = Math.max(2,Math.min(998,eye.z));
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(eye,target,new Vector3(0,1,0)));
  const { origin } = manifest, lat = origin.lat-site.z/origin.kz, lon = origin.lon+site.x/origin.kx;
  const date = new Date(utcMs), sun = sunPosition(date,lat,lon), moon = moonPosition(date,lat,lon);
  const air=createWeatherSystem({scene:new Scene(),origin,autoFetch:false});
  const wind=air.getWindVector(site.x,up,site.z,{});
  air.dispose();
  return {
    schema:1,world:'seoulworld-rpg',units:'m',axes:['east','up','south'],frame:1,tile:site.tile,
    lat,lon,player:{mode:'fly',position:eye.toArray(),model:null,yaw:0},
    camera:{position:eye.toArray(),quaternion:q.toArray(),verticalFov:53,aspect:1.6},
    sky:{hour:((utcMs+9*3600000)%86400000)/3600000,altitude:sun.alt,azimuth:sun.az,weather:'clear',
      utcMs,wind:[wind.x,wind.y,wind.z],
      moonAltitude:moon.alt,moonAzimuth:moon.az,moonFraction:moonFraction(date),wet:0,snow:0,cloud:.18},
    actors:[],
  };
}
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const inspectionDay=Date.UTC(2026,8,12);
export async function visits(out,{force=false}={}) {
  const pack = join(out,'Unreal'), folder = join(pack,'Visits'), regions = join(folder,'Regions');
  const json = readFileSync(join(pack,'World.json')), scene = JSON.parse(json);
  if (scene.profile !== 'atlas') throw Error('Stage the complete --atlas first');
  const catalog = new Set(scene.groups.map(g => g.id));
  const index = { schema:1,world:scene.world,source:digest(json),estimated:true,places:[] };
  index.mapSource=selectedMap();
  if (scene.mapSource!==index.mapSource) throw Error('Rebuild the PC atlas with the selected KOOP_MAP_PACK');
  mkdirSync(regions,{ recursive:true });
  const signBook=await prepareSignBook(out,{force});
  const cache=regionCache(out,undefined,horizonRadius+1,signBook?.digest);
  let built=0;
  for (const [i,{key,province,site}] of places.entries()) {
    const stem = site.tile.join('_');
    let inputs;
    if (force || !cache.current(stem,join(regions,stem))) {
      ({inputs}=await buildRegion(...site.tile,regions,true,signBook,inspectionDay,site));
      const file=join(regions,stem+'.kwr');
      const ring=await extendInspection(file,file,...site.tile);
      inputs=inputs && ring.inputs ? [...new Set([...inputs,...ring.inputs,...(signBook?.inputs??[]),
        'tools/pc/world/visits.mjs','tools/pc/world/sign-book.mjs'])].sort() : undefined;
      ++built;
    }
    const local = readFileSync(join(regions,stem+'.json'));
    const { layout,mapSource } = JSON.parse(local);
    if (mapSource!==index.mapSource) throw Error('Map changed during inspection bake: '+stem);
    for (const { asset } of layout.instances) if (!catalog.has(asset)) throw Error('Missing artwork ' + asset);
    const sheet=join(regions,stem+'.ksg');
    const row = { key,province,site:site.id,tile:site.tile,instances:layout.instances.length,layout:digest(local),
      signs:existsSync(sheet)?digest(readFileSync(sheet)):null,
      geometry:digest(readFileSync(join(regions,stem+'.kwr'))),frames:{} };
    if (inputs) cache.store(stem,inputs,row);
    for (const [label,hour] of [['day',14],['evening',18],['night',21]]) {
      const utc = inspectionDay+(hour-9)*3600000;
      const frame = reference(site,layout,utc);
      const bytes = encodeFrame(frame,i+1,1);
      publish(join(folder,key+'-'+label+'.kwf'),bytes);
      row.frames[label] = { hash:digest(bytes),utc };
    }
    index.places.push(row);
    console.log(key,site.id,stem,row.instances);
  }
  cache.finish();
  publish(join(folder,'Index.json'),JSON.stringify(index,null,2)+'\n');
  console.log('지역 변환 / Regional builds',built,'of',places.length);
  return index;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await visits(fileURLToPath(new URL('../../../out/pc-ue',import.meta.url)),{force:process.env.KOOP_REBUILD==='1'});

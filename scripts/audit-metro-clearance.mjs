// Run at repo root. Reuse the actual service, entrance and terrain functions.
import fs from 'node:fs';
import {railReserve} from '../public/metro/rail-reserve.js';
import {stationZones} from '../public/metro/metro-exterior.js';
import {openMap,manifest} from '../tools/pc/world/terrain.mjs';
import {sampleTri} from '../src/streamer.js';
import {decodeTerrainTile} from '../src/chunk-decode.js';
import {decodeChunk} from '../src/chunk-format.js';
import {createKoreaTiles} from './lib/korea-tiles.mjs';
import {origin,ground as overview,obstacleIndex,intersects} from './lib/rail-obstacles.mjs';
import {capitalNetwork} from '../public/metro/capital-network.js';
import {openPlatforms,openTracks} from '../public/metro/metro-surface-data.js';
import {railGround} from '../public/metro/metro-surface.js';
import {YONGSAN_RAIL} from '../public/props-ext/railways.js';
import {tileApproach} from '../public/props-ext/han-tracks.js';
import {crossingFloors,deckFloors,underpasses} from '../public/metro/metro-grades.js';
import {streetFloors,platformFloors} from '../public/props-ext/metro-grades.js';
import {createTimetable} from '../public/metro/metro-service.js';
import {shift} from '../public/metro/metro-rail.js';
import {entryLine,entrySlope,levelGate,stationAccess,concourse,entranceRoute} from '../public/metro/metro-concourse.js';

const has=flag=>process.argv.includes('--'+flag);
const gradeBake=has('grades'), baseline=has('baseline');
if(gradeBake || baseline){
  for(const item of [crossingFloors,streetFloors,deckFloors,underpasses,platformFloors])for(const key of Object.keys(item))delete item[key];
}
const json=name=>JSON.parse(fs.readFileSync('public/'+name));
const {stations,services}=capitalNetwork(json('data/subway-stations.json'));
const {chunks}=json('chunks/manifest.json');
const elevated=new Set(Object.keys(openPlatforms).map(k=>k.split('/')[0]));
const terrain=railGround(overview), heights=new Map();
function ground(x,z){
  const i=Math.floor(x/1000),j=Math.floor(z/1000),k=i+','+j;
  if(!heights.has(k)) {
    const file='public/chunks/height_'+i+'_'+j+'.bin';
    const b=fs.existsSync(file) && fs.readFileSync(file);
    heights.set(k,b && decodeTerrainTile(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),true));
  }
  const t=heights.get(k);
  return t ? sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover) : overview(x,z);
}
const {min,max,abs,hypot,floor,PI}=Math;
for(const s of stations) Object.assign(s,{x:(s.lon-origin.lon)*origin.kx,z:(origin.lat-s.lat)*origin.kz});
let table=createTimetable(stations,services,terrain);
function serviceRun({line,stops}) {
  const s=stations.find(s=>s.id===stops[0]);
  return table.plan(table.platforms(s,line).flatMap(p=>p.trains).find(t=>t.service===stops));
}
// Use the streamed 10 m terrain under roads. The train timetable itself
// remains tied to the fixed overview DEM, independent of player position.
const map=await openMap();
const needed=new Set();
function need(x,z) {
  needed.add(floor(x/1000)+','+floor(z/1000));
}
for(const s of stations)if(elevated.has(s.id)){
  for(const x of [-800,0,800])for(const z of [-800,0,800])need(s.x+x,s.z+z);
}
for(const service of services)for(const track of serviceRun(service).tracks)
  for(const p of track.points)if(p.kind) {need(p.x,p.z);need(p.farX,p.farZ);}
if(has('list-tiles')){
  for(const key of needed)if(!manifest.terrain.tiles.includes(key))console.log(key);
  map.restore();
  process.exit(0);
}
const cache=process.env.METRO_TILE_CACHE;
if(has('scan-decks') && !cache)throw Error('Set METRO_TILE_CACHE to store the bridge survey');
if(cache)fs.mkdirSync(cache,{recursive:true});
for(const key of needed){
  const [i,j]=key.split(',').map(Number);
  const file=cache && cache+'/'+key;
  let data;
  if(file && fs.existsSync(file)){
    const b=fs.readFileSync(file);
    data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
  }else{
    data=await map.ground(i,j);
    if(file)fs.writeFileSync(file,new Uint8Array(data));
  }
  heights.set(key,decodeTerrainTile(data,true));
}
const buildings=obstacleIndex(),tiles=createKoreaTiles('.'),roads=new Map();
function streets(p,r) {
  const segs=[];
  for(let i=floor((p.x-r)/500)-1;i<=floor((p.x+r)/500)+1;i++)
    for(let j=floor((p.z-r)/500)-1;j<=floor((p.z+r)/500)+1;j++){
      const key=i+','+j;
      if(!roads.has(key)){
        const list=[];
        if(chunks[key]){
          const b=fs.readFileSync('public/chunks/'+chunks[key].file);
          for(const {pts:q,flags,c,w} of decodeChunk(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)).roads){
            if(c>5 || flags&1 || flags>>6===1) continue;
            for(let a=2;a<q.length;a+=2)list.push([q[a-2],q[a-1],q[a],q[a+1],w/2,c]);
          }
        }else {
          tiles.roadsAround(i*500+250,j*500+250);
          for(const e of tiles.segsNear(i*500+250,j*500+250,255))list.push(e);
        }
        roads.set(key,list);
      }
      for(const e of roads.get(key))if(min(e[0],e[2])<p.x+r && max(e[0],e[2])>p.x-r &&
        min(e[1],e[3])<p.z+r && max(e[1],e[3])>p.z-r)segs.push(e);
    }
  return [...new Set(segs)];
}
function clear(x,z,segs,r) {
  for(const [a,b,c,d,w] of segs) {
    if(x<min(a,c)-w-r || x>max(a,c)+w+r || z<min(b,d)-w-r || z>max(b,d)+w+r)continue;
    const dx=c-a,dz=d-b,t=max(0,min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    if((x-a-t*dx)**2+(z-b-t*dz)**2<(w+r)**2)return false;
  }
  return true;
}
// The main exit has the round pole sign 3.8 m in front of it (public/app-ext/subway.js setEx). It must not stand in a road.
const signClear=(e,roads)=>{ const p=shift(e,0,-3.8); return !!e.index || clear(p.x,p.z,roads,1.55); };
function fit(e,all,route,roads) {
  const low=route.points.filter(p=>p.y-ground(p.x,p.z)<5.2);
  const safe=low.every(p=>clear(p.x,p.z,roads,2.15));
  const straight=!safe && entrySlope(e)>0;
  const len=straight?4.2*e.scale+1.65+min(9,(route.points.at(-1).y-e.y-2.25)*1.83):5.2*e.scale;
  const near=roads.filter(([a,b,c,d,w])=>min(a,c)-w<e.x+46 && max(a,c)+w>e.x-46 && min(b,d)-w<e.z+46 && max(b,d)+w>e.z-46);
  const walls=buildings(e,e,50);
  let cost=Infinity,best;
  for(let r=0;r<=max(1,min(24,cost));r+=r<4?.5:1){
    const n=r===0?1:Math.ceil(r*5);
    for(let i=0;i<n;i++){
      const dx=Math.round(r*Math.cos(i*2*PI/n)*100)/100,dz=Math.round(r*Math.sin(i*2*PI/n)*100)/100;
      for(const angle of [0,15,-15,30,-30,45,-45,60,-60,90,-90,135,-135,180]){
        const turn=angle*PI/180,base=r+abs(angle)/20;
        if(base>=cost)break;
        const a=shift({...e,x:e.x+dx,z:e.z+dz,yaw:e.yaw+turn},0,-2.6*e.scale);
        const start=shift(a,0,-2.4),end=shift(a,0,len);
        if(!clear(start.x,start.z,near,1.15) || !clear(end.x,end.z,near,2.1))continue;
        if(!signClear({...e,x:e.x+dx,z:e.z+dz,yaw:e.yaw+turn},near))continue;
        let ok=true;
        for(let d=-.6;d<len;d+=.7){
          const p=shift(a,0,d);
          if(!clear(p.x,p.z,near,2.1)){ok=false;break;}
        }
        if(!ok || all.some(f=>f!==e && hypot(f.x-e.x-dx,f.z-e.z-dz)<3.5))continue;
        const score=base+(walls.some(w=>intersects(start,shift(a,0,5),w,1.96))?6:0);
        if(score<cost){best=[dx,dz,turn];cost=score;}
      }
    }
  }
  return {best,straight};
}

const roadGrid=new Map(), problems=new Map();
function nearRoad(p){
  const tx=floor(p.x/500),tz=floor(p.z/500);
  const tile=tx*65536+tz;
  if(!roadGrid.has(tile)) {
    const rows=streets({x:tx*500+250,z:tz*500+250},290);
    const grid=new Map();
    for(const row of rows){
      const [a,b,c,d,w]=row;
      for(let i=floor((min(a,c)-w-6)/40);i<=floor((max(a,c)+w+6)/40);i++)
        for(let j=floor((min(b,d)-w-6)/40);j<=floor((max(b,d)+w+6)/40);j++){
          const k=i*65536+j;
          if(!grid.has(k))grid.set(k,[]);
          grid.get(k).push(row);
        }
    }
    roadGrid.set(tile,grid);
  }
  return roadGrid.get(tile).get(floor(p.x/40)*65536+floor(p.z/40))||[];
}
// Road bridges have their own optical and collision elevations. Do
// not mistake a clear underpass for a surface lane or a second deck.
const deckFile=cache && cache+'/bridges.json', bridges=new Map();
if(deckFile && fs.existsSync(deckFile))for(const edge of JSON.parse(fs.readFileSync(deckFile))){
  const [x,z,u,v,w]=edge;
  for(let i=floor((min(x,u)-w-5)/50);i<=floor((max(x,u)+w+5)/50);i++)
    for(let j=floor((min(z,v)-w-5)/50);j<=floor((max(z,v)+w+5)/50);j++){
      const k=i*65536+j;
      if(!bridges.has(k))bridges.set(k,[]);
      bridges.get(k).push(edge);
    }
}
function bridgeAt(p,r,height){
  const list=bridges.get(floor(p.x/50)*65536+floor(p.z/50));
  let level=-Infinity;
  if(list)for(const [x,z,u,v,w,l,h] of list){
    const dx=u-x,dz=v-z,t=max(0,min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1)));
    if((p.x-x-t*dx)**2+(p.z-z-t*dz)**2>(r+w)**2)continue;
    const y=l+(h-l)*t;
    if(p.y+height>=y-1.4) level=max(level,y);
  }
  return level;
}
function traffic(p,r,sub,type,id){
  const rows=nearRoad(p);
  const g=max(clear(p.x,p.z,rows,r)?-Infinity:ground(p.x,p.z),bridgeAt(p,r,gradeBake && type==='street'?17:5.5));
  const gap=p.y-g-sub;
  // At a hillside portal the entire train can be BELOW the roadway.
  if(gap>=4.5 || (type==="rail" && g-p.y>=6.9))return;
  if(!problems.has(type))problems.set(type,[]);
  problems.get(type).push([p.x,p.z,gap,id]);
  return Math.ceil((g+sub+4.85)*10);
}

const bake=has('bake'), fits={};
// The roof of an entrance can cross a second elevated railway even
// when the street underneath both structures is perfectly clear.
const roofs=new Map();
function register(zones){
  for(const zone of zones){
    const [x,z,,u,v,,r]=zone;
    for(let i=floor((min(x,u)-r-6)/32);i<=floor((max(x,u)+r+6)/32);i++)
      for(let j=floor((min(z,v)-r-6)/32);j<=floor((max(z,v)+r+6)/32);j++){
        const key=i*65536+j;
        if(!roofs.has(key))roofs.set(key,[]);
        roofs.get(key).push(zone);
      }
  }
}
function roofAt(x,z,pad){
  let height=-Infinity;
  for(const [u,v,y,a,b,h,r,top] of roofs.get(floor(x/32)*65536+floor(z/32))||[]){
    const dx=a-u,dz=b-v,t=max(0,min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)));
    if((x-u-t*dx)**2+(z-v-t*dz)**2<(r+pad)**2) height=max(height,y+(h-y)*t+top);
  }
  return height;
}
const reserve=(has('trees') || has('scan-decks')) && railReserve(), treeCells=new Set(), viaducts=[];
function include(zones) {
  for(const [x,z,,a,b,,r] of zones){
    const pad=r+14;
    for(let i=floor((min(x,a)-pad)/500);i<=floor((max(x,a)+pad)/500);i++)
      for(let j=floor((min(z,b)-pad)/500);j<=floor((max(z,b)+pad)/500);j++)
        treeCells.add(i+','+j);
  }
}
const spans=[],walls=new Map(),sites=[],surveyCells=new Map();
function span(id,a,b,w,type){
  const outline={type,id,a,b,w,indices:[]};
  // Include the adjacent chunks. A long footprint can be filed on
  // the other side of a tile boundary from its intersecting facade.
  for(let x=floor((min(a.x,b.x)-w)/500)-1;x<=floor((max(a.x,b.x)+w)/500)+1;x++)
    for(let z=floor((min(a.z,b.z)-w)/500)-1;z<=floor((max(a.z,b.z)+w)/500)+1;z++){
      const key=x+','+z;
      if(!surveyCells.has(key))surveyCells.set(key,[]);
      surveyCells.get(key).push(outline);
    }
}
async function inspectBuildings(){
  const touched=new Set();
  for(const [key,lines] of surveyCells){
    const [x,z]=key.split(',').map(Number);
    // Use precisely the quantised, seam-patched rings delivered to
    // the mesh worker. The source rectangle centres have more digits.
    const raw=chunks[key]?await map.korea.patchChunk(x,z,Uint8Array.from(
      fs.readFileSync('public/chunks/'+chunks[key].file)).buffer)
      :(await map.korea.buildChunk(x,z)).raw;
    const objects=decodeChunk(raw).buildings.map(({pts:p,h:height})=>{
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
      for(let i=0;i<p.length;i+=2){
        x0=min(x0,p[i]);x1=max(x1,p[i]);z0=min(z0,p[i+1]);z1=max(z1,p[i+1]);
      }
      return {p,height,x0,x1,z0,z1};
    });
    for(const row of lines){
      const {a,b,w,type,indices}=row;
      for(const wall of objects){
        if(!intersects(a,b,wall,w+1.1))continue;
        const offset=type==='hall'?5.6:type==='rail'?3.1:type==='street'?1.8:.4;
        if(wall.height+1.1<min(a.y,b.y)-offset-max(ground(a.x,a.z),ground(b.x,b.z)))continue;
        if(!walls.has(wall))walls.set(wall,walls.size);
        indices.push(walls.get(wall));
        touched.add(row);
      }
    }
  }
  for(const {type,id,a,b,w,indices} of touched)
    spans.push([type,id,a.x,a.z,b.x,b.z,w,indices,min(a.y,b.y),max(a.y,b.y)]);
}
function line(id,points,w,type){
  let a=points[0];
  for(let i=1;i<points.length;i++){
    const b=points[i];
    if(i<points.length-1 && hypot(a.x-b.x,a.z-b.z)<9 && abs(a.yaw-b.yaw)<.11)continue;
    span(id,a,b,w,type);
    a=b;
  }
}
let tracks;
function assess(solve){
  tracks=0;
  problems.delete('rail');
  const levelsAtStations={...deckFloors}, corrections={};
  const seen=new Set();
  for(const {line:service,stops} of services){
    const run=serviceRun({line:service,stops});
    for(const [i,track] of run.tracks.entries()){
      const name=(a,b)=>service+'/'+a.id+'/'+b.id+(run.local && b.id==='ov-090'?'/local':'');
      const id=name(run.order[i],run.order[i+1]);
      if(seen.has(id))continue;
      seen.add(id);
      if(!track.points.some(p=>p.kind===2))continue;
      tracks++;
      const rev=name(run.order[i+1],run.order[i]);
      for(const [j,p] of track.points.entries())if(p.kind===2){
        const depth=track.shallow?1.7:3.03;
        const y=max(traffic(p,3.1,depth,'rail',id)||0,
          traffic({x:p.farX,z:p.farZ,y:p.y},3.1,depth,'rail',id)||0);
        // A fixed platform has a 30 m level lead. If the grade envelope
        // cannot reach the crossing, lift both directions of the deck.
        if(!solve || !y)continue;
        if(solve==='bore') {
          let portal,dist=160;
          for(const [k,q] of track.points.entries()){
            if(k<2 || k>=track.points.length-2 || q.kind)continue;
            if(abs(q.d-p.d)<dist){portal=k;dist=abs(q.d-p.d);}
          }
          if(portal!=null) {
            const index=j=>openTracks[id]?j:track.points.length-1-j;
            const key=openTracks[id]?id:rev;
            const cap=floor((min(ground(p.x,p.z),ground(p.farX,p.farZ))-6.9)*10);
            (underpasses[key]??=[]).push([index(j),index(portal),cap]);
          }
          continue;
        }
        {
          const side=+(j>track.points.length/2), end=track.points.at(side?-1:0);
          const d=side?track.length-p.d:p.d, key=run.order[i+side].id;
          const floor=Math.ceil(y-.74*max(0,d-30))/10;
          if(end.kind && d<650 && floor>end.y && floor<ground(end.x,end.z)+36)
            levelsAtStations[key]=max(levelsAtStations[key]??-Infinity,floor);
        }
        if(j>1 && j<track.points.length-2){
          const forward=!!openTracks[id];
          const key=forward?id:rev;
          (corrections[key]??=[]).push(forward?j:track.points.length-1-j,y);
        }
      }
      if(solve)continue;
      if(reserve){
        reserve.addMetro(track,'ride/'+id);
        // Include the full interstation approaches, especially road
        // bridges beyond the street renderer's station radius.
        for(const p of track.points)if(p.kind)include([[p.x,p.z,p.y,p.farX,p.farZ,p.y,4]]);
      }
      for(const far of [false,true]){
        let points=[];
        for(const p of track.points){
          if(p.kind===2)points.push(far?{x:p.farX,z:p.farZ,y:p.y,yaw:p.yaw}:p);
          else if(points.length){line(id,points,3.15,'rail');points=[];}
        }
        if(points.length)line(id,points,3.15,'rail');
      }
    }
  }
  if(!solve)return;
  let changed=false;
  for(const [key,y] of Object.entries(levelsAtStations)){
    if(deckFloors[key]===y)continue;
    deckFloors[key]=y;
    changed=true;
  }
  for(const [name,rows] of Object.entries(corrections)){
    const samples=new Map();
    const prior=crossingFloors[name]||[];
    for(const data of [prior,rows])
      for(let i=0;i<data.length;i+=2)samples.set(data[i],max(samples.get(data[i])||0,data[i+1]));
    const next=[...samples].sort((a,b)=>a[0]-b[0]).flat();
    if(prior.length===next.length && prior.every((v,i)=>v===next[i]))continue;
    crossingFloors[name]=next;
    changed=true;
  }
  return changed;
}
// A raised span may turn a neighbouring embankment into a viaduct.
// Resolve the new crossings before fitting stairs or clipping buildings.
if(gradeBake){
  for(let round=0;assess(true);round++){
    if(round>=100)throw Error('road heights did not converge');
    table=createTimetable(stations,services,terrain);
  }
  // Recheck the exposed ramp after extending a tunnel, including
  // any neighbouring lanes on the opposite carriageway.
  for(let pass=0;pass<25;pass++){
    const prior=JSON.stringify(underpasses);
    assess('bore');
    if(JSON.stringify(underpasses)===prior)break;
    table=createTimetable(stations,services,terrain);
  }
}
// A bridge can pass over a sidewalk, but the upper flight still
// needs to climb clear of its underside before turning across it.
function avoidDecks(s,deck,exits,roads){
  // The street renderer fills gaps in the railway under the Yongsan
  // concourse. Run the low flights along a platform, clear of the rails.
  const yard=[];
  if(s.id==='yongsan')for(const [,line] of YONGSAN_RAIL.gaps)
    for(let i=2;i<line.length;i+=2)yard.push([...line.slice(i-2,i+2).map(x=>x/10),1.85]);
  function blocked(p){
    if(yard.length && p.y-ground(p.x,p.z)<6 && !clear(p.x,p.z,yard,1.95))return true;
    return p.y-bridgeAt(p,2.15,3.35)<5.08 ||
      (p.y-ground(p.x,p.z)<5 && !clear(p.x,p.z,roads,1.95));
  }
  const site=s.site;
  for(let retry=0;retry<3;retry++){
    const path=stationAccess(s,deck,exits,null,ground);
    const room=concourse(exits,ground,path,deck);
    let changed=false;
    for(const m of room.mouths){
      const e=m.exit;
      if(!entranceRoute(path,room,m).points.some(blocked) && signClear(e,roads))continue;
      const prev=site.pins?.[e.index]||[0,0,0];
      const [x,z,yaw]=[e.x-prev[0],e.z-prev[1],e.yaw-prev[2]];
      const straight=site.straight??=[];
      if(!straight.includes(e.index))straight.push(e.index);
      let cost=Infinity,best;
      for(let r=0;r<=min(28,cost);r+=r<6?.75:1.5){
        const n=max(1,Math.ceil(r*3));
        for(let j=0;j<n;j++){
          const dx=Math.round(r*Math.cos(2*PI*j/n)*100)/100,dz=Math.round(r*Math.sin(2*PI*j/n)*100)/100;
          if(exits.some(f=>f!==e && hypot(f.x-x-dx,f.z-z-dz)<4))continue;
          const y=ground(x+dx,z+dz);
          for(const angle of [0,15,-15,30,-30,45,-45,60,-60,90,-90,135,-135,180]){
            const score=r+abs(angle)/18;
            if(score>=cost)break;
            const turn=angle*PI/180;
            const lip=shift({x:x+dx,z:z+dz,y,yaw:yaw+turn},0,-2.6*e.scale);
            if(blocked(lip) || blocked(shift(lip,0,-1.8)))continue;
            if(!signClear({...e,x:x+dx,z:z+dz,yaw:yaw+turn},roads))continue;
            const route=entranceRoute(path,room,{...m,lip});
            if(route.points.some(blocked))continue;
            best=[dx,dz,turn];cost=score;
          }
        }
      }
      if(!best)continue;
      (site.pins??={})[e.index]=best;
      e.x=x+best[0];e.z=z+best[1];e.yaw=yaw+best[2];e.y=ground(e.x,e.z);
      changed=true;
    }
    if(!changed)break;
  }
}
for(const s of stations)if(elevated.has(s.id)){
  if(bake || baseline) s.site={};
  const groups=new Map();
  for(const [i,pin] of s.exits.entries()){
    if(i && pin[4]===0)continue;
    const number=pin[3]||i+1;
    const x=(pin[1]-origin.lon)*origin.kx,z=(origin.lat-pin[0])*origin.kz;
    const yaw=pin[2]*PI/180-(s.id==='konkuk'&&pin[3]==='6'?PI:0);
    const [dx,dz,turn]=s.site?.pins?.[i]||[0,0,0];
    const e={x:x+dx,z:z+dz,yaw:yaw+turn,number,pin,s,scale:pin[4]||1,index:i,y:ground(x+dx,z+dz)};
    if(entrySlope(e)<0)continue;
    const line=entryLine(s,number,pin),key=line+(levelGate(e)?'/direct':'');
    if(!groups.has(key))groups.set(key,{line,exits:[]});
    groups.get(key).exits.push(e);
  }
  for(const {line:service,exits} of groups.values()){
    const deck=table.deck(table.platforms(s,service)[0]);
    const streetsHere=streets(s,max(...exits.map(e=>hypot(e.x-s.x,e.z-s.z)))+140);
    if(bake && !levelGate(exits[0])) {
      const site=s.site;
      const top=max(...exits.map(e=>e.y));
      for(let pass=0;pass<4;pass++){
        const path=stationAccess(s,deck,exits,null,ground);
        const room=concourse(exits,ground,path,deck);
        let height=-Infinity;
        function road(p,r) {
          const bridge=bridgeAt(p,r,4.1);
          if(p.y-bridge<5.35)height=max(height,bridge-top+5.95);
          if(p.y-ground(p.x,p.z)<5.35 && !clear(p.x,p.z,streetsHere,r))
            height=max(height,ground(p.x,p.z)-top+5.95);
        }
        for(const m of room.mouths) for(const p of entranceRoute(path,room,m).points)road(p,2);
        for(let i=-room.half;i<=room.half;i+=2)for(let j=0;j<=room.depth+1;j+=2)
          road(shift({...room.origin,y:room.origin.y-5.1},i,path.hall+j),1.7);
        if(height===-Infinity || site.rise && height<=site.rise)break;
        site.rise=max(5.7,Math.ceil(height*10)/10);
      }
      const p=stationAccess(s,deck,exits,null,ground),r=concourse(exits,ground,p,deck);
      for(const m of r.mouths){
        const e=m.exit;
        const {best,straight}=fit(e,exits,entranceRoute(p,r,m),streetsHere);
        if(!best)console.warn('no fit',s.name,e.number);
        if(best && (!e.index || best.some(Boolean))) (site.pins??={})[e.index]=best;
        if(straight)(site.straight??=[]).push(e.index);
        if(best) {e.x+=best[0];e.z+=best[1];e.yaw+=best[2];e.y=ground(e.x,e.z);}
      }
    }
    if(bake) {
      avoidDecks(s,deck,exits,streetsHere);
      if(Object.keys(s.site).length)fits[s.id]=s.site;
    }
    const path=stationAccess(s,deck,exits,null,ground);
    const room=concourse(exits,ground,path,deck);
    const middle=shift(room.origin,0,path.hall+room.depth/2);
    const l=shift(middle,-room.half,0),r=shift(middle,room.half,0);
    const id=s.id;
    span(id,l,r,room.depth/2+.6,'hall');
    const routes=[];
    for(const m of room.mouths){
      const route=entranceRoute(path,room,m),e=m.exit;
      line(id,[shift(m.lip,0,-2),...route.points],2,'entry');
      routes.push([e.index,e.number,m.slope,route.points.map(p=>[p.x,p.z,p.y-ground(p.x,p.z)])]);
    }
    const zones=stationZones(room,path,room.mouths.map(m=>entranceRoute(path,room,m)));
    register(zones);
    for(const [x,z,y,u,v,h,r,top] of zones){
      const n=Math.ceil(hypot(u-x,v-z))||1;
      for(let i=0;i<=n;i++){
        const q={x:x+(u-x)*i/n,z:z+(v-z)*i/n,y:y+(h-y)*i/n};
        const gap=q.y-bridgeAt(q,r,top);
        if(gap<4.5){
          if(!problems.has('entrance'))problems.set('entrance',[]);
          problems.get('entrance').push([q.x,q.z,gap,s.name]);
          break;
        }
      }
    }
    if(reserve){
      reserve.metro.replace('station/'+sites.length,zones);
      include(zones);
    }
    sites.push([id,s.name,routes,streetsHere,[middle.x,middle.z,middle.y-5.1-ground(middle.x,middle.z),middle.yaw,room.half,room.depth]]);
  }
}
assess(false);
const streetNodes=new Map(), ramps=[];
// Tiled street rails are a second geometry source, including separate
// OSM viaducts that diverge from the service centreline on curves.
const around=new Map();
for(const s of stations)if(elevated.has(s.id))for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const k=(floor(s.x/500)+i)+','+(floor(s.z/500)+j);
  if(!around.has(k))around.set(k,[]);
  around.get(k).push(s);
}
// Group the platform edges with the rail nodes beside them. Apply a
// common lift across the boarding edge and ease back into the line.
const decks=[];
function streetNode(p){
  if(!streetNodes.has(p.k))streetNodes.set(p.k,{k:p.k,x:p.x,z:p.z,y:p.y,level:0,links:[]});
  return streetNodes.get(p.k);
}
let streetCount=0,roofHits=0;
for(const folder of ['rail','korea']){
  const seoul=folder==='rail';
  for(const file of fs.readdirSync('public/'+folder).sort()){
    if(!(seoul?/^s_/:/^rw_/).test(file)||!file.endsWith('.json'))continue;
    const [i,j]=file.slice(0,-5).split('_').slice(1).map(Number);
    if(!seoul && (abs(i)>6 || abs(j)>9))continue;
    const {t,p}=json(folder+'/'+file);
    if(seoul)for(const [ring,,y,,,raised] of Object.values(p||{}).flat())
      if(raised)decks.push({ring,k:ring[0]+','+ring[1],y:y/10-1.6,links:[],level:0});
    for(const [cls,data] of seoul?Object.values(t).flat():t){
      let x=0,z=0,u=0,a;
      const raw=[];
      for(let i=0;i<data.length;i+=3){
        x+=data[i];z+=data[i+1];u+=data[i+2];
        raw.push([x/10,z/10,(u>>2)/10,u&3]);
      }
      for(const [x,z,y,kind] of tileApproach(cls,raw)){
        const k=Math.round(x*10)*4000000+Math.round(z*10);
        const b={x,z,y:y+(seoul?0:ground(x,z)),kind,k};
        if(kind!==3 && streetFloors[k]){
          b.y=max(b.y,streetFloors[k]/10);
          b.kind=1;
        }
        if(gradeBake && a && a.kind!==1 && b.kind!==1 && a.kind!==3 && b.kind!==3 && around.has(floor(x/500)+','+floor(z/500)))
          ramps.push([a,b]);
        if(a && (a.kind===1||b.kind===1) && a.kind!==3 && b.kind!==3){
          const s=around.get(floor(b.x/500)+','+floor(b.z/500))?.find(s=>hypot(s.x-b.x,s.z-b.z)<760);
          if(s){
            span(s.id,a,b,2.67,'street');streetCount++;
            if(reserve)viaducts.push([a.x,a.z,a.y-1.8,b.x,b.z,b.y-1.8,2.7]);
            const length=hypot(x-a.x,z-a.z), n=max(1,Math.ceil(length/2));
            let demand=-Infinity;
            for(let j=0;j<=n;j++){
              const t=j/n;
              const q={x:a.x+(x-a.x)*t,z:a.z+(z-a.z)*t,y:a.y+(b.y-a.y)*t};
              const roof=roofAt(q.x,q.z,2.7);
              if(roof+1.8>q.y)roofHits++;
              demand=max(demand,roof+2.12);
              const road=traffic(q,2.67,1.8,'street',s.id);
              if(road)demand=max(demand,road/10);
            }
            if(gradeBake){
              for(const q of [a,b]){
                q.node=streetNode(q);
                q.node.level=max(demand,q.node.level);
              }
              if(a.node && b.node){
                a.node.links.push([b.node,length*.065]);
                b.node.links.push([a.node,length*.065]);
              }
            }
          }
        }
        a=b;
      }
    }
  }
}
if(gradeBake) {
  for(const deck of decks){
    const {ring,y}=deck;
    const edges=[];
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
      edges.push([ring[j]/10,ring[j+1]/10,ring[i]/10,ring[i+1]/10,0]);
    for(const [x,z,u,v] of edges){
      const n=Math.ceil(hypot(x-u,z-v)/2)||1;
      for(let i=0;i<=n;i++) deck.level=max(deck.level,roofAt(x+(u-x)*i/n,z+(v-z)*i/n,2)+2.15);
    }
    for(const q of streetNodes.values()){
      if(abs(q.y-y)>2 || clear(q.x,q.z,edges,6.5))continue;
      q.links.push([deck,0]);
      deck.links.push([q,0]);
    }
  }
  // Do not create a vertical step where the source switches between
  // bridge and ordinary track. Run the same slope out to ground level.
  for(const [a,b] of ramps) {
    const u=streetNode(a),v=streetNode(b),step=hypot(a.x-b.x,a.z-b.z)*.065;
    // Apply clearance constraints to a ground approach only if a
    // neighbouring bridge has actually extended into this segment.
    const n=max(1,Math.ceil(step/.13));
    let floorY=-Infinity;
    for(let i=0;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
      floorY=max(floorY,roofAt(x,z,2.7)+2.12);
      floorY=max(floorY,bridgeAt({x,z,y:a.y+(b.y-a.y)*i/n},2.67,17)+6.65);
      if(!clear(x,z,nearRoad({x,z}),2.67))floorY=max(floorY,ground(x,z)+6.65);
    }
    if(Number.isFinite(floorY)){
      for(const q of [u,v])q.floor=max(q.floor??-Infinity,floorY);
    }
    u.links.push([v,step,floorY]);
    v.links.push([u,step,floorY]);
  }
  const queue=[...streetNodes.values(),...decks].filter(q=>q.level>0);
  for(const node of queue){
    if(node.floor)node.level=max(node.level,node.floor);
    for(const [other,step,demand] of node.links){
      const next=max(node.level-step,demand??-Infinity);
      if(next<=max(other.level+.001,other.y))continue;
      other.level=next;
      queue.push(other);
    }
  }
  for(const deck of decks)if(deck.level>deck.y)platformFloors[deck.k]=Math.ceil((deck.level+1.6)*10);
  const levels={};
  for(const node of streetNodes.values())if(node.level>node.y)levels[node.k]=Math.ceil(node.level*10);
  function writeGrades(folder,key,values,extras){
    const banner='// Generated by scripts/audit-metro-clearance.mjs --grades. Crossings in decimetres, station decks in metres.\n';
    let data=banner+'export const '+key+'='+JSON.stringify(values).replaceAll(',"',',\n"')+';\n';
    for(const [name,rows] of Object.entries(extras))
      data+='export const '+name+'='+JSON.stringify(rows)+';\n';
    fs.writeFileSync('public/'+folder+'/metro-grades.js',data);
  }
  writeGrades('metro','crossingFloors',crossingFloors,{deckFloors,underpasses});
  writeGrades('props-ext','streetFloors',levels,{platformFloors});
}
// A bake measures the uncorrected street data. The second run loads
// the emitted modules and is the authoritative regression check.
if(!has('scan-decks') && !baseline && !gradeBake && !bake && (problems.size || roofHits))process.exitCode=1;
for(const [type,rows] of problems){
  console.log(type,{samples:rows.length,sections:new Set(rows.map(r=>r[3])).size,minGap:min(...rows.map(r=>r[2]))});
  if(has('detail'))console.log([...new Set(rows.map(r=>r[3]))]);
}
if(!has('scan-decks') && !has('grades'))await inspectBuildings();
map.restore();
const counts={};
for(const [type,id,,,,,,ids] of spans){
  counts[type]??=new Set();
  for(const i of ids)counts[type].add(i);
}
console.log({stations:elevated.size,halls:sites.length,exits:sites.reduce((n,s)=>n+s[2].length,0),tracks,streetCount,roofHits,walls:walls.size,byType:Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v.size]))});
if(process.argv[2] && !process.argv[2].startsWith("--"))fs.writeFileSync(process.argv[2],JSON.stringify({sites,spans,problems:Object.fromEntries(problems),walls:[...walls.keys()].map(w=>[Array.from(w.p),w.height])}));
if(bake)fs.writeFileSync('public/metro/metro-sites.js','// Generated with scripts/audit-metro-clearance.mjs --bake. Offsets in metres, turns in radians.\nexport const sites='+JSON.stringify(fits).replaceAll('},"','},\n"')+';\n');

if(reserve){
  const {localWorker}=await import('../tools/pc/world/local-worker.mjs');
  reserve.metro.replace('viaducts',viaducts);
  include(viaducts);
  const workerMap=await openMap();
  const build=await localWorker(manifest);
  const edges=[];
  function streamed(buffer) {
    const tile=decodeTerrainTile(buffer,true);
    const file=cache && cache+'/'+tile.tx+','+tile.tz;
    return file && fs.existsSync(file)?Uint8Array.from(fs.readFileSync(file)).buffer:buffer;
  }
  let id=0,trees=0,removed=0;
  try {
    for(const cell of treeCells) {
      const [x,z]=cell.split(',').map(Number);
      const input=await workerMap.cell(x,z,'near');
      if(cache){
        input.demBuf=streamed(input.demBuf);
        input.extraDemBufs=input.extraDemBufs.map(streamed);
      }
      const chunk=await build({type:'build',id:++id,...input,lod:'near'},'built');
      if(has('scan-decks'))for(const {c,w,pts,ys} of chunk.roadSegs||[])if(ys && c<=5)
        for(let i=1;i<pts.length;i++)edges.push([pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],w/2,ys[i-1],ys[i]]);
      workerMap.clearTrees(chunk);
      for(const a of [chunk.trees0Mats,chunk.trees1Mats])if(a) {
        const kept=reserve.trim(a);
        trees+=a.length/16;
        removed+=(a.length-kept.length)/16;
        if(reserve.trim(kept)!==kept)throw Error('uncleared trees at '+cell);
      }
    }
  }finally{workerMap.restore();}
  console.log({cells:id,trees,removed,bridgeSegments:edges.length});
  if(has('scan-decks'))fs.writeFileSync(deckFile,JSON.stringify(edges));
}

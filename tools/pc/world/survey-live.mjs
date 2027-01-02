// Disposable street views of the atlas. Keep the original inspection pack,
// player slots, live controller and running editor out of the write path.
// node tools/pc/world/survey-live.mjs --place all --period day --atlas out/pc-ue/Unreal
// For an offline KXA1 exchange, build tests/pc-survey-live.cpp with C++17
// and pass its executable explicitly with --reader. Only the layers/ copy
// can include bus stops, original lettering, lighting and dressed people.
// No controls, saved outfits, private slots or subsequent movement.
import { createHash,randomInt } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync,mkdirSync,readFileSync,realpathSync } from 'node:fs';
import { join,resolve,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { Worker,parentPort,workerData } from 'node:worker_threads';
import { Box3,Ray,Scene,Triangle,Vector3 } from 'three';
import { createWalkCamera } from '../../../public/structs/walk-camera.js';
import { createKoreaStops } from '../../../public/props-ext/korea-stops.js';
import { createBusStops } from '../../../src/props/bus-stops.js';
import { places } from './visits.mjs';
import { origin } from './player.mjs';
import { openPhysics } from './physics.mjs';
import { worldFrame } from './frame.mjs';
import { meadowSample } from './meadow.mjs';
import { vehicleTintBlock } from './vehicle-tint.mjs';
import { installStreet } from './street-source.mjs';
import { streetBlock } from './street.mjs';
import { windBlock } from './wind-block.mjs';
import { nightSky } from './night-sky.mjs';
import { windowBlock } from './windows.mjs';
import { capabilities,capabilitiesExt,gaitBlock,nearBlock,skyBlock,withLayers } from './layers.mjs';
import { walkBlock } from './walk-clips.mjs';
import { faceBlock } from './faces.mjs';
import { encodeFrame,publish,frameSize,actorSize } from './protocol.mjs';
import { selectedMap } from './map-tiles.mjs';

const periods=['day','evening','night'];
const hash=data=>createHash('sha256').update(data).digest('hex');
const json=file=>JSON.parse(readFileSync(file));
const surveyKind='pc-street-survey';
const treeAsset=id=>/^models\/tree-(?:pine|ginkgo|zelkova)$/.test(id);

function source(atlas,place,period) {
  const preset=places.find(p=>p.key===place);
  if (!preset || !periods.includes(period)) throw Error('Unknown inspection place or period');
  const registry=json(join(atlas,'Visits','Index.json'));
  if (registry.mapSource!==selectedMap())
    throw Error('Mismatched KOOP_MAP_PACK for this inspection. Rebuild the visits or use the same offline map.');
  const bytes=readFileSync(join(atlas,'World.json'));
  const world=JSON.parse(bytes),site=registry.places.find(p=>p.key===place);
  if (world.profile!=='atlas' || hash(bytes)!==registry.source || site?.site!==preset.site.id ||
      !Array.isArray(site.tile) || site.tile.length!==2 || !site.tile.every((n,i)=>n===preset.site.tile[i]))
    throw Error('Mismatched national pack');
  const reference=readFileSync(join(atlas,'Visits',place+'-'+period+'.kwf'));
  const {utc,hash:digest}=site.frames[period];
  if (hash(reference)!==digest || reference.length!==frameSize || reference.toString('ascii',0,4)!=='KWF4' ||
      reference.readInt32LE(12)!==site.tile[0] || reference.readInt32LE(16)!==site.tile[1] ||
      !Number.isSafeInteger(utc) || reference.readFloatLE(100)!==(utc+9*3600000)%86400000/3600000)
    throw Error('Invalid reference camera or date');
  const weather=['clear',null,'rain','snow'][reference.readUInt32LE(120)];
  if (!weather) throw Error('Unsupported inspection weather');
  const models=new Map(world.groups.flatMap(g=>g.variants.filter(v=>v.tier==='base').map(v=>[g.id,v])));
  // Near tree instances use the full model, with the regional season if
  // present. Keep ordinary landmark and actor validation on the base pack.
  for (const g of world.groups) if (treeAsset(g.id)) {
    const detail=g.variants.find(v=>v.tier==='detail');
    if (detail) models.set(g.id,detail);
  }
  return {site,utc,weather,digest,models,source:registry.source};
}

// Reuse the production placement and its fitted matrices. The headless city
// owns the road graph and colliders. Its rendering scene is otherwise private.
function attachStops(play,game) {
  const {ground,st}=play;
  const scene=game.scene=new Scene();
  const regional=createKoreaStops(scene);
  let stops;
  function close() {
    regional.dispose();
    stops?.dispose();
    delete globalThis.__koopStreet;
    delete game.scene;
  }
  try {
    regional.update(st.pos.x,st.pos.z);
    stops=createBusStops({scene,manifest:game.manifest,graph:game.traffic.graph,
      heightAt:ground.observerHeight,coverAt:ground.coverAt,streamer:ground.streamer,
      coll:ground.collider,isLowSpec:()=>false});
    if (!installStreet()) throw Error('Cannot attach street reader');
    return {stops,close};
  } catch (error) {close(); throw error;}
}

// A transparent corner of a leaf card does not block the camera. Estimate
// coverage from the original BGRA alpha at the ray hit. The survey does
// not simulate wind, mip selection or temporal antialiasing.
function leafMask(atlas,part,points,width,indices) {
  const map=part.maps?.albedo;
  if (!map || !/^Mask\d+$/.test(part.alpha) || !/^\w+$/.test(map.name)) return;
  const file=join(atlas,'Textures',map.name+'.kwt');
  if (!existsSync(file)) return;
  const data=readFileSync(file);
  if (hash(data)!==map.hash || data.toString('ascii',0,4)!=='KWT1' || data.length<24)
    throw Error('Changed inspection foliage');
  const w=data.readUInt32LE(4),h=data.readUInt32LE(8);
  if (!w || !h || data.length!==24+4*w*h) throw Error('Invalid inspection foliage');
  const threshold=255*Number(part.alpha.slice(4))/1e6,uv=6+2*(map.uv??0);
  const bary=new Vector3();
  const coord=(x,n,wrap)=>{
    if (wrap===0) x-=Math.floor(x);
    if (wrap===2) x=1-Math.abs(x-2*Math.floor(x/2)-1);
    return Math.min(n-1,Math.max(0,Math.floor(x*n)));
  };
  return (hit,a,b,c,i)=>{
    Triangle.getBarycoord(hit,a,b,c,bary);
    const channel=j=>bary.x*points[width*indices[i]+j]+bary.y*points[width*indices[i+1]+j]+
      bary.z*points[width*indices[i+2]+j];
    const x=coord(channel(uv),w,data.readUInt32LE(16));
    const y=coord(channel(uv+1),h,data.readUInt32LE(20));
    return data[27+4*(x+w*y)]*channel(13)>=threshold;
  };
}

// A platform beam, overhead shelter or terrain cut may cover the camera
// even though it isn't part of the walking collider. Decode each section
// once and retain only the triangles within reach of the inspection boom.
function surveyRegion(atlas,site,pivot,reach,groups) {
  if (site.geometry===undefined) return;
  const raw=readFileSync(join(atlas,'Visits','Regions',site.tile.join('_')+'.kwr'));
  if (hash(raw)!==site.geometry || raw.length<16 || raw.toString('ascii',0,4)!=='KWR1' ||
      raw.readInt32LE(4)!==site.tile[0] || raw.readInt32LE(8)!==site.tile[1])
    throw Error('Changed inspection region');
  const left=pivot.x-reach,right=pivot.x+reach,front=pivot.y-reach,back=pivot.y+reach;
  const low=pivot.z-reach,high=pivot.z+reach;
  let at=16;
  for(let part=0;part<raw.readUInt32LE(12);part++) {
    const size=raw.readUInt32LE(at+4),start=at+8;
    const n=raw.readUInt32LE(start+4),count=raw.readUInt32LE(start+8),stride=raw.readUInt32LE(start+12);
    at=start+size;
    if (at>raw.length || raw.toString('ascii',start,start+4)!=='KWM1' || stride!==14 ||
        count%3 || size!==16+4*(stride*n+count)) throw Error('Invalid survey geometry');
    const points=new Float32Array(raw.buffer,raw.byteOffset+start+16,stride*n);
    const indices=new Uint32Array(raw.buffer,points.byteOffset+points.byteLength,count);
    const bounds=new Box3(),triangles=[];
    for(let i=0;i<count;i+=3) {
      const a=stride*indices[i],b=stride*indices[i+1],c=stride*indices[i+2];
      if (Math.max(a,b,c)>=points.length) throw Error('Invalid survey index');
      if (Math.min(points[a],points[b],points[c])>right || Math.max(points[a],points[b],points[c])<left ||
          Math.min(points[a+1],points[b+1],points[c+1])>back || Math.max(points[a+1],points[b+1],points[c+1])<front ||
          Math.min(points[a+2],points[b+2],points[c+2])>high || Math.max(points[a+2],points[b+2],points[c+2])<low) continue;
      const abc=[a,b,c].map(k=>new Vector3().fromArray(points,k));
      for (const p of abc) bounds.expandByPoint(p);
      triangles.push(abc);
    }
    // A lens can sit in the narrow gap under a platform canopy, with a
    // clear centre ray and an almost completely obscured view. Test the
    // near field of solid sections across the lens. Keep ground and water
    // on the centre ray so the visible pavement isn't scored as a wall.
    if (triangles.length) groups.push({bounds,triangles,region:true,solid:raw.readUInt32LE(start-8)>=3});
  }
  if (at!==raw.length) throw Error('Unexpected inspection region trailer');
}

// The walking collider omits some landmark panels. Keep the existing hard
// sightline check for these. Trees can lower a score without making every
// angle in a grove unusable.
export function surveyObstruction(atlas,site,models,target) {
  const bytes=readFileSync(join(atlas,'Visits','Regions',site.tile.join('_')+'.json'));
  if (hash(bytes)!==site.layout) throw Error('Changed inspection layout');
  const native=p=>new Vector3(site.tile[1]*1000-p.z,p.x-site.tile[0]*1000,p.y).multiplyScalar(100);
  const pivot=native(target),axis=new Vector3(0,0,1),groups=[],cache=new Map();
  const {instances,canopy}=JSON.parse(bytes).layout;
  const reach=2000; // centimetres from the walker, including the boom
  surveyRegion(atlas,site,pivot,reach,groups);
  const season=/^(spring|summer|bare|autumn[123])$/.test(canopy) && canopy;
  function read(part,tree) {
    if (tree && cache.has(part.name)) return cache.get(part.name);
    if (!/^\w+$/.test(part.name)) throw Error('Invalid mesh name');
    const file=join(atlas,'Meshes',part.name+'.kwm');
    if (tree && !existsSync(file)) {cache.set(part.name,null);return null;}
    const mesh=readFileSync(file);
    if (hash(mesh)!==part.hash || mesh.toString('ascii',0,4)!=='KWM1' || mesh.length<16) throw Error('Changed landmark');
    const n=mesh.readUInt32LE(4),count=mesh.readUInt32LE(8),width=mesh.readUInt32LE(12);
    if (width!==14 || count%3 || mesh.length!==16+4*(width*n+count)) throw Error('Invalid inspection mesh');
    const points=new Float32Array(mesh.buffer,mesh.byteOffset+16,width*n);
    const indices=new Uint32Array(mesh.buffer,mesh.byteOffset+16+4*width*n,count);
    let radial=0;
    for (let k=0;k<points.length;k+=width)
      radial=Math.max(radial,points[k]**2+points[k+1]**2);
    const result={n,points,width,indices,radius:Math.sqrt(radial),
      mask:tree && leafMask(atlas,part,points,width,indices)};
    if (tree) cache.set(part.name,result);
    return result;
  }
  for (const item of instances) {
    const tree=treeAsset(item.asset);
    if (!tree && !item.id) continue;
    const seasonal=tree && season && item.asset!=='models/tree-pine' && models.get(item.asset+'-'+season);
    const model=seasonal || models.get(item.asset);
    if (!model) continue;
    const [x,y,z]=item.location,[sx,sy,sz]=item.scale;
    const distance=Math.hypot(x-pivot.x,y-pivot.y);
    for (const part of model.parts) {
      const mesh=read(part,tree);
      if (!mesh || distance>reach+mesh.radius*Math.max(Math.abs(sx),Math.abs(sy))) continue;
      const {n,points,width,indices,mask}=mesh;
      const yaw=item.yaw*Math.PI/180,co=Math.cos(yaw),si=Math.sin(yaw);
      const vertices=Array.from({length:n},(_,i)=>{
        const dx=points[i*width]*sx,dy=points[i*width+1]*sy;
        return new Vector3(x+co*dx-si*dy,y+si*dx+co*dy,z+points[i*width+2]*sz);
      });
      const bounds=new Box3(),triangles=[];
      for (let i=0;i<indices.length;i+=3) {
        const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]];
        if (Math.min(a.x,b.x,c.x)>pivot.x+reach || Math.max(a.x,b.x,c.x)<pivot.x-reach ||
            Math.min(a.y,b.y,c.y)>pivot.y+reach || Math.max(a.y,b.y,c.y)<pivot.y-reach) continue;
        bounds.expandByPoint(a).expandByPoint(b).expandByPoint(c);
        triangles.push([a,b,c,i]);
      }
      if (triangles.length) groups.push({tree,bounds,triangles,mask});
    }
  }
  const score=(position,camera)=>{
    if (!groups.length) return 0;
    const eye=native(position),hit=new Vector3(),distance=eye.distanceTo(pivot);
    const ahead=pivot.clone().sub(eye).normalize();
    const right=axis.clone().cross(ahead).normalize(),up=ahead.clone().cross(right);
    const ray=new Ray(eye,new Vector3()),slope=Math.tan((camera.fov??camera.verticalFov)*Math.PI/360);
    let weight=0,blocked=0,centre=0;
    for (const y of [0,-.22,.22,-.52,.52]) for (const x of [0,-.09,.09,-.32,.32,-.64,.64,-.86,.86]) {
      ray.direction.copy(ahead).addScaledVector(right,x*slope*camera.aspect).addScaledVector(up,y*slope).normalize();
      const focus=!x && !y;
      let nearest=distance+1200;
      for (const {tree,bounds,triangles,mask,region,solid} of groups) {
        if (region && !focus && !solid) continue;
        if (!ray.intersectsBox(bounds)) continue;
        for (const [a,b,c,i] of triangles) {
          if (!ray.intersectTriangle(a,b,c,false,hit)) continue;
          const d=hit.distanceTo(eye);
          if (focus && !tree && d<distance) return Infinity;
          if (region && (focus || d>=distance*.95)) continue;
          if (d>=nearest || (mask && !mask(hit,a,b,c,i))) continue;
          nearest=d;
        }
      }
      // A tree between the lens and the walker is worse than one in the
      // background. Preserve a valid choice even in a dense grove.
      const w=1+(Math.abs(x)<.1 && Math.abs(y)<.3 ? 2 : 0);
      weight+=w;
      // Full weight to either side of the immediate pavement, then fade
      // across the next ten metres. A distant leaf costs only a fraction.
      blocked+=w*Math.min(1,(distance+1200-nearest)/1000);
      if (focus && nearest<distance) centre=18;
    }
    return centre+24*blocked/weight;
  };
  // Keep the original look direction and character. A low platform
  // canopy may cover every yaw but still leave a clear shorter boom.
  score.pullIn=position=>{
    const dir=native(position).sub(pivot),distance=dir.length();
    if (distance<1) return;
    const ray=new Ray(pivot,dir.normalize()),hit=new Vector3();
    let length=distance;
    for (const {bounds,triangles,region} of groups) {
      if (!region || !ray.intersectsBox(bounds)) continue;
      for (const [a,b,c] of triangles)
        if (ray.intersectTriangle(a,b,c,false,hit))
          length=Math.min(length,Math.max(0,hit.distanceTo(pivot)-24));
    }
    if (length<distance) position.lerp(target,1-length/distance);
  };
  return score;
}

// The central ray alone can miss a wall running right past the lens.
// Sample a fan within the existing horizontal FOV, rewarding clear space
// on both sides of the walker as well as a usable central sightline.
export function streetSight(collider,eye,target) {
  const dx=target.x-eye.x,dz=target.z-eye.z,range=Math.hypot(dx,dz);
  if(range<1e-5) return -Infinity;
  const vx=dx/range,vz=dz/range;
  function sight(offset) {
    const norm=1/Math.hypot(1,offset);
    const x=(vx-offset*vz)*norm,z=(vz+offset*vx)*norm;
    for(const d of [.45,1,1.9,3.2,4.8,6.5,9,12,16,22,30,42])
      if(collider.hits({x:eye.x+x*d,z:eye.z+z*d},.18)) return d;
    return 48;
  }
  const left=sight(-.82),right=sight(.82);
  // Saturate before open ground can dominate every street with shops.
  const space=d=>Math.min(1,d/15);
  return 5*space(Math.min(left,right))+space(Math.max(left,right))+
    2*(space(sight(-.35))+space(sight(.35)))+4*space(sight(0)-range);
}

// Use the original street spawn, walking lens and boom. A fresh camera
// for each alternative avoids carrying the previous angle's spring state.
function streetFrame(play,stops,atlas,site,models) {
  const game=globalThis.__game,{camera,st}=game;
  const target=st.pos.clone();
  target.y+=1.46;
  const obstruction=surveyObstruction(atlas,site,models,target);
  const start=st.camYaw;
  let best;
  for (const turn of [0,2,-2,4,-4,6,-6,8,1,-1,3,-3,5,-5,7,-7]) {
    play.look((st.camYaw-start-turn*Math.PI/8)/.004,0);
    const raw=play.frame({probe:true});
    createWalkCamera(play.ground.collider)(camera.position,target,1/60,stops.stops);
    obstruction.pullIn(camera.position);
    const distance=camera.position.distanceTo(target);
    if (distance<2.5) continue;
    const penalty=obstruction(camera.position,camera);
    if (!Number.isFinite(penalty)) continue;
    camera.lookAt(target);
    const score=streetSight(play.ground.collider,camera.position,target)+Math.min(distance,6.4)-penalty;
    if (!best || score>best.score+1e-7)
      best={eye:camera.position.clone(),rotation:camera.quaternion.clone(),yaw:st.camYaw,
        sky:raw.sky,distance,turn:turn*22.5,score};
    if (score>=20.39) break;
  }
  if (!best) throw Error('No clear walk camera at the original street spawn');
  // A camera probe is not a new simulation tick. Project the last street
  // draw once, for the actual lens used by the portrait and outfit pass.
  camera.position.copy(best.eye);
  camera.quaternion.copy(best.rotation);
  const streetCrowd=play.residents?.streetView(camera)??game.streetCrowd;
  const frame=worldFrame({...game,st:{...st,camYaw:best.yaw},streetCrowd});
  frame.sky=best.sky; // openPhysics supplies the calendar instant and province.
  return {frame,distance:best.distance,turn:best.turn,read:game.streetFittings?.capture()};
}

// The closest pavement can lie across a kilometre boundary. The atlas
// already contains those neighbours. Rebase just the wire coordinates
// to its single KWR origin without moving anyone in the simulation.
export function anchorFrame(frame,tile) {
  const dx=(frame.tile[0]-tile[0])*1000,dz=(frame.tile[1]-tile[1])*1000;
  if (!dx && !dz) return frame;
  if (Math.abs(dx)>1000 || Math.abs(dz)>1000) throw Error('Outside inspection neighbourhood');
  const point=([x,y,z])=>[x+dx,y,z+dz];
  return {...frame,tile,
    camera:{...frame.camera,position:point(frame.camera.position)},
    player:{...frame.player,position:point(frame.player.position)},
    actors:frame.actors.map(([id,type,model,x,y,z,...rest])=>[id,type,model,x+dx,y,z+dz,...rest]),
    fixtures:frame.fixtures?.map(([kind,north,east,...rest])=>[kind,north-dz*100,east+dx*100,...rest])};
}

// An offline reader can acknowledge its own KWF4. Do not infer features
// from the pack, a previous process or another session's Features.kxl.
function features(base,ack) {
  if (!ack || ack.length!==12 || ack.toString('ascii',0,4)!=='KXA1' ||
      ack.readUInt32LE(4)!==base.readUInt32LE(4)) return 0;
  return ack.readUInt32LE(8);
}
export function surveyLayers(base,frame,ack) {
  const flags=features(base,ack);
  if (!flags) return base;
  const has=key=>!!(flags&(capabilitiesExt[key]??capabilities[key]));
  const street=has('street') ? streetBlock(frame.fixtures) : undefined;
  const motion=has('gait') ? gaitBlock(frame) : undefined;
  return withLayers(base,{
    GAI1:motion,
    WLK1:motion && has('walks') && has('faces') ? walkBlock(frame) : undefined,
    FAC1:motion && has('faces') ? faceBlock(frame) : undefined,
    NAR1:motion && has('faces') && has('near') ? nearBlock(frame) : undefined,
    WIN1:has('windows') ? windowBlock(frame,has('districts'),has('landmarks')) : undefined,
    ATM1:has('atmosphere') ? skyBlock(frame) : undefined,
    SKY1:has('sky') ? nightSky()(frame) : undefined,
    WND1:has('turbines') ? windBlock(frame) : undefined,
    MEA1:has('meadow') ? frame.meadow : undefined,
    VTC1:has('vehicleTint') ? vehicleTintBlock(frame) : undefined,
    STR1:street,
    SGN1:street && has('scene') ? frame.labels : undefined,
  },flags);
}

function readPacket(reader,input) {
  const result=spawnSync(reader,[],{input,maxBuffer:4096,shell:false});
  if (result.error) throw result.error;
  if (result.status!==0) throw Error('Native survey reader rejected the packet');
  return result.stdout;
}

// The manager's readyPromise covers the roster, not the lazy street
// modules. A cold worker may finish all five simulated seconds while
// npc-places is still loading. Join the same module loads, without making
// another manager. Missing optional inputs retain their source fallbacks.
// An empty street is a valid result.
export async function prepareSurveyCitizens(play) {
  await Promise.allSettled([
    import('../../../public/npc/npc-places.js'),
    import('../../../public/npc/ambient-crowd.js'),
    import('../../../public/npc/npc-sim.js'),
    import('../../../public/npc/regional-crowd.js'),
    import('../../../public/journey/market-data.js'),
    import('../../../public/npc/hanok-wardrobe.js')
  ]);
  // Regional capacity is requested during the first ticks, then inflated
  // off-thread. Yield between those ticks so that the manager receives its
  // tiles before the first full pavement census. Count those ticks against
  // the original 300, without a second update or a wall-clock time step.
  for (let i=0;i<30;i++) {
    await nextTurn();
    await play.step(1);
  }
}

async function capture({place,period,atlas,reader,closeups}) {
  const {site,utc,weather,models,source:pack,digest}=source(atlas,place,period);
  // Settle jobs in simulated time, finishing exactly at the inspection hour.
  const play=await openPhysics({...origin({place}),utcMs:utc-5000,weather,city:true,quality:'ultra'});
  let street;
  try {
    const game=globalThis.__game;
    street=attachStops(play,game);
    for (let i=0;i<10;i++) {
      if (!i) await prepareSurveyCitizens(play);
      else {
        await nextTurn();
        await play.step(30);
      }
      street.stops.update(.5,play.st.pos,game.env.tod);
    }
    if (closeups && reader) {
      const {streetFittings}=await import('./native-nearby.mjs');
      game.streetFittings=streetFittings(game);
    }
    const {frame:raw,distance,turn,read}=streetFrame(play,street.stops,atlas,site,models);
    const frame=anchorFrame(raw,site.tile);
    if (Math.abs(frame.sky.utcMs-utc)>1 || frame.sky.weather!==weather ||
        frame.player.mode!=='walk') throw Error('Mismatched inspection time, weather or actor');
    const missing=new Set();
    let cars=0,people=0;
    const requireModel=id=>{if (!models.has(id)) missing.add(id);};
    requireModel('crowd/'+frame.player.model);
    for (const [,type,model] of frame.actors) {
      if (type==='traffic') {cars++;requireModel('traffic/'+model);}
      else {people++;requireModel('crowd/'+model);}
    }
    const shelters=frame.fixtures?.length??0;
    if (missing.size) throw Error('Missing base models '+[...missing].join(','));
    const session=randomInt(1,0xffffffff);
    let base=encodeFrame(frame,session,1);
    if (base.length!==frameSize+actorSize*(cars+people)) throw Error('Invalid actor count');
    const supportsStops=models.has('fixtures/bus-canopy') && models.has('fixtures/campus-led');
    const view=supportsStops ? frame : {...frame,fixtures:[]};
    const ack=reader && readPacket(reader,base),flags=features(base,ack);
    const dressed=!!((flags&capabilities.gait) && (flags&capabilities.faces));
    if (dressed) {
      frame.player.outfit=1;
      base=encodeFrame(frame,session,1);
    }
    let boards;
    if (supportsStops && shelters && (flags&capabilities.street) && (flags&capabilities.scene)) {
      const {surveyBoards}=await import('./survey-boards.mjs');
      const scope=1+places.findIndex(p=>p.key===place)*periods.length+periods.indexOf(period);
      boards=await surveyBoards(game,street.stops,frame.tile,scope,atlas);
    }
    const meadow=flags&capabilitiesExt.meadow ? meadowSample(view,play.ground) : undefined;
    const styles=!!(dressed && (flags&capabilitiesExt.walks) && view.walks?.length);
    const clothes=dressed && read && (flags&capabilities.near)
      ? await (await import('./survey-people.mjs')).fitSurveyWalkers(view,read,styles,!!(flags&capabilitiesExt.compact)) : undefined;
    const packet=surveyLayers(base,{...view,labels:boards?.labels,meadow:meadow?.subarray(0,16)},ack);
    if (reader && packet!==base) {
      const summary=readPacket(reader,packet).toString().trim();
      if (summary!==[cars,people,supportsStops?shelters:0,periods.indexOf(period)].join(' '))
        throw Error('Native count or landmark lighting mismatch: '+summary);
    }
    return {base,layered:packet===base ? undefined : packet,assets:boards?.assets,meadow,clothes,
      meta:{place,period,pack,reference:digest,site:site.site,tile:frame.tile,streetTile:raw.tile,utc,hour:frame.sky.hour,
        weather,sun:frame.sky.altitude,player:frame.player.position,camera:frame.camera,
        ...(dressed && {motions:frame.gait.length}),
        ...(styles && {walks:view.walks.length}),
        distance,turn,cars,people,shelters:supportsStops?shelters:0}};
  } finally {
    try {street?.close();} finally {play.close();}
  }
}

// Physics uses module-local streamer caches. Always retire one isolated
// process state before starting the next place or time.
function isolate(options) {
  return new Promise((ok,fail)=>{
    const worker=new Worker(new URL(import.meta.url),{execArgv:[],workerData:{surveyKind,options}});
    let result;
    worker.once('message',value=>{result=value;});
    worker.once('error',fail);
    worker.once('exit',code=>code || !result ? fail(Error('No street view for '+options.place)) : ok(result));
  });
}

export async function surveyLive({place='busan',period='day',atlas='out/pc-ue/Unreal',
  output='out/pc-survey-live',reader,closeups=false}={}) {
  const selected=places.filter(p=>place==='all' || place.split(',').includes(p.key));
  if (!selected.length || (place!=='all' && selected.length!==place.split(',').length) ||
      ![...periods,'all'].includes(period)) throw Error('Invalid inspection selection');
  atlas=realpathSync(atlas);
  output=resolve(output);
  function checkDestination(folder) {
    if ((folder+sep).startsWith(atlas+sep) || folder.split(sep).some(name=>/^(public|visits)$/i.test(name)))
      throw Error('Use a dedicated local inspection folder');
  }
  checkDestination(output);
  mkdirSync(output,{recursive:true});
  output=realpathSync(output);
  checkDestination(output);
  if (existsSync(join(output,'layers')) && realpathSync(join(output,'layers'))!==join(output,'layers'))
    throw Error('Linked inspection layer directory');
  const file=join(output,'Index.json');
  const index=existsSync(file)?json(file):{schema:1,kind:surveyKind,units:'m',axes:['east','up','south'],views:[]};
  if (index.kind!==surveyKind || index.schema!==1 || !Array.isArray(index.views))
    throw Error('Unrelated output index');
  let people;
  for (const {key} of selected) for (const time of period==='all'?periods:[period]) {
    const {base,layered,meta,assets,meadow,clothes}=await isolate({atlas,place:key,period:time,reader:reader&&resolve(reader),closeups});
    const name=key+'-'+time+'.kwf';
    const row={...meta,file:name,hash:hash(base)};
    publish(join(output,name),base);
    if (layered) {
      mkdirSync(join(output,'layers'),{recursive:true});
      if(meadow) {
        row.meadow=hash(meadow);
        publish(join(output,'layers',row.meadow+'.kme'),meadow);
      }
      if (meta.motions!==undefined) {
        people??=(await import('./survey-people.mjs')).surveyPeople(join(output,'layers'));
        row.cast=await people(meta.utc,!!meta.walks);
        if (clothes?.length) {
          const {publishSurveyWalkers}=await import('./survey-people.mjs');
          row.closeups=publishSurveyWalkers(join(output,'layers'),clothes);
        }
      }
      if (assets?.length) row.boards=assets.map(({id,bytes})=>{
        publish(join(output,'layers','Scene_'+id+'.ksb'),bytes);
        return {id,hash:hash(bytes)};
      });
      row.layers='layers/'+name;
      row.layerHash=hash(layered);
      publish(join(output,row.layers),layered);
    }
    index.views=index.views.filter(v=>v.file!==name);
    index.views.push(row);
    publish(file,JSON.stringify(index,null,2)+'\n');
    console.log(name,'vehicles',meta.cars,'people',meta.people,'shelters',meta.shelters,'turn',meta.turn);
  }
  return index;
}

if (workerData?.surveyKind===surveyKind) {
  const result=await capture(workerData.options);
  const buffers=result.clothes?.flatMap(item=>Object.values(item.files).map(v=>v.buffer))??[];
  parentPort.postMessage(result,buffers);
}
else if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const options=Object.fromEntries(['atlas','output','reader','place','period'].map(key=>[key,{type:'string'}]));
  options.closeups={type:'boolean'};
  await surveyLive(parseArgs({options}).values);
}

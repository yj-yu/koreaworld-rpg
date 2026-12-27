// Single-use, local PC simulation process. Reuse production managers for
// pedestrians, vehicles, signals, crossings, buses and contacts. No renderer,
// browser, account, persistent storage, or second copy of the vehicle rules.
import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { memory } from './energy.mjs';
import * as THREE from 'three';
import { assetUrl, segProj, mkEl, ldJ, svJ, n3, getSh } from '../../../src/streamer.js';
import { createTrafficManager, loadTrafficPack } from '../../../src/traffic/index.js';
import { loadGlbGeometries } from '../../../src/glb-lite.js';
import { wanted, lifeText } from '../../../src/traffic/street-life.js';
import { FleetSpecs } from '../../../src/fleet/specs.js';
import { SEOUL_DONGS, detectSeoulDistrictStrict } from '../../../src/districts.js';
import { stepWalkPhase } from '../../../public/npc/core.js';
import { crowdPerson, strideOf } from '../../../public/npc/walk-style.js';
import { WORLD_STATIC } from '../../../scripts/lib/world-static.mjs';

const root=pathToFileURL(realpathSync(new URL('../../../public/',import.meta.url))).href+'/';
const data=file=>JSON.parse(readFileSync(new URL('data/'+file+'.json',root)));

// Same packed tunnel, side and turn connections as src/lazy-entry.js. Fail
// with missing inputs rather than silently accepting a different road graph.
export function roadInputs(manifest) {
  const tunnels=data('tunnel-roads'), links=['road-links','side-roads','turn-links'].map(data);
  if (!Array.isArray(tunnels) || links.some(a=>!Array.isArray(a.roads) || a.ow.length!==a.roads.length))
    throw Error('Incomplete road links');
  const mapRoads=manifest.mapRoads.concat(tunnels,...links.map(a=>a.roads));
  const mapOW=manifest.mapOW+'0'.repeat(tunnels.length)+links.map(a=>a.ow).join('');
  if (mapOW.length!==mapRoads.length) throw Error('Invalid one-way flags');
  return {...manifest,mapRoads,mapOW};
}

// Legacy NPC modules read menu hooks at startup. This adapter never accepts
// events. Storage is memory-only and lasts exactly one temporary city.
function menuHooks() {
  // The shared vehicle wear module can also open a two-part status
  // label on impact. Keep just its endpoints, never a document tree.
  const element=()=>({style:{},classList:{toggle(){},contains:()=>false,add(){},remove(){}},
    append(...nodes){this.firstChild=nodes[0];this.lastChild=nodes.at(-1);},
    setAttribute(){},appendChild(){},querySelector:element,remove(){},addEventListener(){},removeEventListener(){},blur(){}});
  const { DataTexture,RGBAFormat,FloatType,NearestFilter,MeshDepthMaterial }=THREE;
  const hooks={
    document:{ body:element(),createElement:element,getElementById:()=>element(),baseURI:root,activeElement:null },
    addEventListener(){},removeEventListener(){},innerWidth:1280,innerHeight:720,
    sessionStorage:memory(),
    __koopLib:{THREE,SEOUL_DONGS,assetUrl,segProj,mkEl,ldJ,svJ,n3,getSh,loadGlbGeometries,
      wanted,lifeText,FleetSpecs,T3:{DataTexture,RGBAFormat,FloatType,NearestFilter,MeshDepthMaterial}}
  };
  const before=Object.getOwnPropertyDescriptors(globalThis);
  for(const [name,value] of Object.entries(hooks))
    Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});
  return ()=>{
    for(const name of Object.keys(hooks)) {
      if (before[name]) Object.defineProperty(globalThis,name,before[name]);
      else delete globalThis[name];
    }
  };
}

// Bind the street manager's renderer socket to the existing citizen pack.
// Pavement paths, density, clock, distance travelled, handoffs and visibility
// come from ambient-crowd.js. Never start its WebGL stage in the Node host.
export function streetCrowd(visible) {
  const clear=()=>{visible.length=0;};
  return async()=>({createWalkers:()=>({
    person(_index,seed,arch) {
      const {age,male}=crowdPerson(arch,seed);
      return {arch,seed,m:{age,female:!male}};
    },
    phase(a,p,d,style,running) {
      return stepWalkPhase(p,running?d*.6:d,a.arch,running?1:strideOf(style));
    },
    begin:clear,hide:clear,dispose:clear,
    add(a,x,y,z,yaw,phase,gait,_style,opacity,view) {
      if (!view.seen || !(opacity>0)) return;
      // The baked pack has walk, run, idle and wave rows. Leave special
      // gestures and held props to a renderer that has the relevant rig.
      a.gaitMode=gait===1 || gait===2 || gait===-3 ? gait : 0;
      a.x=x; a.y=y; a.z=z; a.yaw=yaw; a.p=phase; a.idlePhase=phase;
      visible.push(a);
    },
    end(){},thing:()=>false,stats:()=>({seen:visible.length})
  })});
}

export async function openCity(game,ground,scene,toast) {
  const {camera,st,env,manifest}=game;
  const {observerHeight:heightAt,coverAt,collider:coll,streamer}=ground;
  const sampleTerrainPair=p=>{
    p[0]=heightAt(p[0],p[1]);
    p[1]=heightAt(p[2],p[3]);
  };
  const surfaceAt=(x,z,y,step)=>ground.ready(x,z) ? ground.surfaceAt(x,z,y,step) : heightAt(x,z);
  let undo,traffic,npc,closed=false;
  function close() {
    if (closed) return;
    closed=true;
    try { npc?.dispose(); } finally {
      try { traffic?.dispose(); } finally {
        delete game.traffic;
        delete game.npc;
        delete game.streetCrowd;
        undo?.();
      }
    }
  }
  try {
    await loadTrafficPack('models/traffic-pack.fmb');
    traffic=game.traffic=createTrafficManager({scene,manifest:roadInputs(manifest),heightAt,
      sampleTerrainPair,surfaceAt,coverAt,streamer,coll,st,onToast:toast,busLines:WORLD_STATIC.busLines});
    await traffic.readySignals;
    traffic.onTeleport(st.pos);
    undo=menuHooks();
    const {createNpcManager}=await import('../../../public/npc/npc.js');
    camera.updateMatrixWorld();
    game.streetCrowd=[];
    npc=game.npc=createNpcManager(scene,camera,detectSeoulDistrictStrict,manifest,
      heightAt,coverAt,streamer,coll,st,env,game.weather,()=>false,toast,streetCrowd(game.streetCrowd));
    await npc.readyPromise;
    function advance(dt) {
      traffic.update(dt,st.pos,st.car.pos,npc);
      camera.updateMatrixWorld();
      npc.update(dt,st.pos,env.tod,game.weather.mode);
    }
    return {advance,close,traffic,npc};
  } catch(e) { close(); throw e; }
}

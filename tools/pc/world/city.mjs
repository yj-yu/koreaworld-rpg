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
  const element=()=>({style:{},classList:{toggle(){},contains:()=>false,add(){},remove(){}},
    appendChild(){},querySelector:element,remove(){},addEventListener(){},removeEventListener(){},blur(){}});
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
    npc=game.npc=createNpcManager(scene,camera,detectSeoulDistrictStrict,manifest,
      heightAt,coverAt,streamer,coll,st,env,game.weather,()=>false,toast);
    await npc.readyPromise;
    function advance(dt) {
      traffic.update(dt,st.pos,st.car.pos,npc);
      camera.updateMatrixWorld();
      npc.update(dt,st.pos,env.tod,game.weather.mode);
    }
    return {advance,close,traffic,npc};
  } catch(e) { close(); throw e; }
}

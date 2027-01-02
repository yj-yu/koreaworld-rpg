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
import { openMotion } from '../../../public/avatar/motion-clips.js';
import { ambientPose,streetWalk } from './walk-clips.mjs';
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
// Keep the original wardrobe references private to this renderer. A retired
// walker takes its reference with it and the frame carries only a slot.
const wardrobe=new WeakMap();
export const streetAppearance=walker=>wardrobe.get(walker);

// Use the source decoder only when the street manager requests its
// renderer. Retain the clip durations, never a second copy of the poses.
function stillTimes() {
  const times=new Map();
  try {
    const bank=openMotion(readFileSync(new URL('../../../public/avatar-assets/motion.bin',import.meta.url)));
    for (const [key,clip] of bank.clips) if (!clip.stride && clip.T>0) times.set(key,clip.T);
  } catch { /* An old pack can use its original four idle rows. */ }
  return times;
}

function presentWalker(a,x,y,z,yaw,phase,gait,style,view,clock,times) {
  ambientPose(a,phase,gait,style,view,clock,times);
  a.x=x; a.y=y; a.z=z; a.yaw=yaw;
  a.hdY=Number.isFinite(view.turn)?view.turn:0;
  return a;
}

export function streetCrowd(visible) {
  // The controller finishes its camera move after the manager's last
  // draw. Keep only that draw's render inputs. Reuse the storage, release
  // retired references, and leave the manager's own visibility untouched.
  const rows=[],selected=[],original=new THREE.Matrix4(),matrix=new THREE.Matrix4();
  const cone=new THREE.Frustum(),sphere=new THREE.Sphere(new THREE.Vector3(),1.4);
  let clock=0,count=0,lens=false,times;
  const clear=()=>{
    visible.length=selected.length=0;
    for (let i=0;i<count;i++) rows[i].a=null;
    count=0;
  };
  const createWalkers=({look,dress,archs}={})=>({
    person(index,seed,arch) {
      const {age,male}=crowdPerson(arch,seed);
      // Use the same wardrobe callback as people/walkers.js. Keep only
      // its rendering attributes. It knows the region, season and seed.
      const paint=look?.(arch,seed);
      const a={arch,seed,m:{age,female:!male}};
      if (paint?.lk) {
        a.lk=paint.lk;
        a.c=paint.c;
        if (Number.isFinite(paint.hs) && paint.hs>=.4 && paint.hs<=2) a.hs=paint.hs;
        a.wf=paint.wf;
        wardrobe.set(a,{base:paint.avatar,outer:paint.look?.outer,dress,height:archs?.[index]?.heightM});
      }
      return a;
    },
    phase(a,p,d,style,running) {
      return stepWalkPhase(p,running?d*.6:d,a.arch,running?1:strideOf(style));
    },
    begin(dt=0,camera) {
      clock+=dt;clear();
      lens=!!camera;
      if (lens) original.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    },hide:clear,dispose:clear,
    add(a,x,y,z,yaw,phase,gait,style,opacity,view) {
      if (!(opacity>0)) return;
      if (lens) {
        const s=rows[count]??={};
        count++;
        s.a=a;s.x=x;s.y=y;s.z=z;s.drawn=view.seen;
        // The source reuses one view object for the whole batch.
        if (!view.seen) {
          s.yaw=yaw;s.phase=phase;s.gait=gait;s.style=style;
          s.turn=view.turn;s.tipsy=view.tipsy;
          s.waiting=view.waiting;s.held=view.held;
        }
      }
      if (!view.seen) return;
      visible.push(presentWalker(a,x,y,z,yaw,phase,gait,style,view,clock,times));
    },
    end(){},thing:()=>false,stats:()=>({seen:visible.length})
  });
  const load=async()=>{
    times??=stillTimes();
    return {createWalkers};
  };
  load.project=camera=>{
    if (!count) return visible;
    camera.updateMatrixWorld();
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if (matrix.equals(original)) return visible;
    // Match public/npc/ambient-crowd.js drawPeople and its walking margin.
    cone.setFromProjectionMatrix(matrix);
    selected.length=0;
    for (let i=0;i<count;i++) {
      const s=rows[i];
      sphere.center.set(s.x,s.y+.9,s.z);
      if (!cone.intersectsSphere(sphere)) continue;
      if (!s.drawn) {
        presentWalker(s.a,s.x,s.y,s.z,s.yaw,s.phase,s.gait,s.style,s,clock,times);
        s.drawn=true;
      }
      selected.push(s.a);
    }
    return selected;
  };
  return load;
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
        delete game.streetWalk;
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
    game.streetWalk=streetWalk;
    const crowd=streetCrowd(game.streetCrowd);
    npc=game.npc=createNpcManager(scene,camera,detectSeoulDistrictStrict,manifest,
      heightAt,coverAt,streamer,coll,st,env,game.weather,()=>false,toast,crowd);
    await npc.readyPromise;
    function advance(dt) {
      traffic.update(dt,st.pos,st.car.pos,npc);
      camera.updateMatrixWorld();
      npc.update(dt,st.pos,env.tod,game.weather.mode);
    }
    return {advance,close,traffic,npc,streetView:crowd.project};
  } catch(e) { close(); throw e; }
}

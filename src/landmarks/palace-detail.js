import {ready,swap,prepareGrounds,connect,surround,pavingHeight} from './palace-grounds.js';
import {lightPalace} from './night.js';
import {prepareHall,installHall,releaseHall} from '../hall.js';
import {warmObj} from '../zero-hitch.js';
// Placement estimates in each existing landmark frame (metres, Y up).
// [asset, x, z, elevation, yaw, footprint half extents, model pivot, scale]
const sites={
  changdeokgung:[['injeongjeon',0,0,.06,0,23,31]],
  gwanghwamun:[['gwanghwamun',0,0,-.48,0,27,10]],
  'changdeokgung-donhwamun':[['donhwamun',0,0,.06,Math.PI/2,19,11,[-4.86,-7.08,-3.33]]],
  daehanmun:[['daehanmun',0,0,.06,1.3766,14,11,[0,.25,0]]],
  seokjojeon:[['seokjojeon',0,0,0,.017,33,24,[0,0,-3.1],[1,1,.97]]],
  changgyeonggung:[
    ['honghwamun',.45,65.3,-4.48,0,10.6,7],
    ['okcheongyo',0,39,-1.78,0,5.1,6.55,[0,.28,0],[1.22,1,1.35]],
    ['myeongjeongjeon',-.4,-65.3,.24,0,17,21]],
  'palace-gyeongbokgung':[
    ['geunjeongmun',15.68,249.14,-1.54,-.05,11,8],
    ['geunjeongjeon',19.59,158.51,-1.82,-.04008,28.6,37],
    ['gyeonghoeru',-70.74,24.74,-.95,-.034,22,20],
    ['heungnyemun',12,335.05,-1.25,Math.PI-.0417,11,8,[0,1.2,.3]]],
  'palace-changdeokgung':[
    ['changdeok-bridge',-124,129.99,-7,1.914,8,8,[6.8,-.76,-2.2]],
    ['injeongmun',-28.5,90.33,-4.55,Math.PI/2+.112,11,7,[3.1,-4.52,6.43]]],
  'palace-deoksugung':[
    ['junghwamun',-50.14,58.74,-3.5,-.2486,11,8],
    ['junghwajeon',-36.54,-5.16,.04,-.21354,19,21],
    ['deoksu-bridge',67.4,70.68,-3.94,-.191,4,4,[0,1.19,0]]]
};
// All renderers use the same survey frame as the walking route.
export {sites as heritageSites};
export function placeHeritage(T,model,spec){
  const [name,x,z,y,yaw,,,pivot=[0,0,0],scale=[1,1,1]]=spec;
  const obj=new T.Group();obj.position.set(x,y,z);obj.rotation.y=yaw;obj.scale.set(...scale);
  // Match the existing sloping walkway in its survey frame.
  if(name==='changdeok-bridge'){
    obj.rotation.y=1.674;obj.rotateX(-Math.atan(.268));obj.rotateY(.24);
  }
  if(name==='okcheongyo')obj.rotateX(.15);
  model.position.set(...pivot).multiplyScalar(-1);
  obj.add(model);
  return obj;
}
// The browser and direct play query the same footprint and headroom.
// Reuse one local vector per session for the inner walking loop.
export function bridgeFloor(bridge,local,x,z,ceiling){
  if(!bridge)return -Infinity;
  const m=bridge.matrixWorld.elements;
  if(Math.abs(x-m[12])>16||Math.abs(z-m[14])>16)return -Infinity;
  bridge.worldToLocal(local.set(x,m[13],z));
  const u=local.x,v=local.z;
  if(Math.abs(u)>12.46||Math.abs(v)>3.025)return -Infinity;
  const y=m[13]+bridge.userData.walkHeight(u,v);
  return y<=ceiling?y:-Infinity;
}
// Light copies of surveyed gates inside a palace (scripts/bake-palace-gate.mjs), with their turn. They stand instead of the plain gate of the
// palace model from COPY_NEAR metres on, until the survey itself has arrived.
export const copies={injeongmun:.112,junghwamun:-.2486};
const COPY_NEAR=420,LAMP_FAR=90;
// Relative, linear-light corrections for the game daylight rig. Night
// reference images guide silhouettes only. Preserve the time-of-day lights.
const finishes={
  geunjeongjeon:[1.38,1.32,1.19,1.02],
  geunjeongmun:[1.34,1.26,1.16,1.02],
  injeongjeon:[1.36,1.28,1.18,1.03],
  // granite warmth/brightness, painted wood, brackets, ceramic tile
  gwanghwamun:[.65,.82,.34,.48],
  heungnyemun:[1.14,1.44,1.12,.88],
  gyeonghoeru:[1.37,1.51,1.24,1.04],
  donhwamun:[1.53,1.39,1.21,1.06],
  injeongmun:[1.49,1.24,1.13,1.11],
  honghwamun:[1.45,1.87,1.66,1.21],
  myeongjeongjeon:[1.68,1.46,1.39,1.05],
  daehanmun:[1.40,1.67,1.44,1.02],
  junghwamun:[1.53,1.62,1.17,1.19],
  junghwajeon:[1.46,1.41,1.25,1.05],
  'changdeok-bridge':[1.34], 'deoksu-bridge':[1.96], okcheongyo:[1.92],
  fence:[1.19,1,1,.84], seokjojeon:[1.41]
};
export function finish(name,m){
  const [stone,red,paint,tile]=finishes[name],id=m.name;
  const tint=(v,r,g,b)=>m.color.setRGB(v*r,v*g,v*b);
  if(name==='gwanghwamun'){
    // In the survey, Gate02 is the painted door. The other Gate maps are
    // stone. Fw and Pole are red timber. Keep the normal maps at full strength
    // and give the recessed brackets a cooler shade than the exposed tiles.
    if(/^M_GHM_(Gate02|Fw|Pole)/.test(id))tint(red,1.07,.97,.91);
    else if(/^M_GHM_(Gate0[134]|Wb|Ws|W0|3D|Gst|Gw|Stone)/.test(id))tint(stone,1.04,1,.95);
    else if(/^M_GHM_(Top|T03)/.test(id))tint(tile,.94,1,1.03);
    else if(/^M_GHM_(Gp|1F_|Symbol|Win)/.test(id))tint(paint,.88,1,.94);
    else if(id==='M_GHM_HangingBorad1')tint(1.55,1.08,1,.92);
  }else if(name==='seokjojeon'){
    if(!/Lamp|Roof|Window|Glass/.test(id))tint(stone,1,1.015,1.03);
  }else if(name==='fence'){
    if(id==='Material #27')tint(stone,1,.96,.84);
    else tint(tile,1,.96,.92);
  }else if(!red||/stone|gidan|stair|step|dapdo|somae|KHL_Pillar/i.test(id)){
    tint(stone,1.12,1,.84);
    if(m.normalMap)m.normalScale.multiplyScalar(.83);
  }else if(/roof|giwa/i.test(id)){
    tint(tile,1.05,1,.91);
    if(m.normalMap)m.normalScale.multiplyScalar(.72);
  }else if(/signboard|hangingborad|stela|throne|ilwol|baldachin/i.test(id)){
    tint(1.55,1.08,1,.92);
  }else if(/hanji|paper|whitewall/i.test(id)){
    tint(1.26,1.08,1,.91);
  }else if(/red|door|pillar|gate|HNM_Wood|KHL_Stair/i.test(id)){
    tint(red,1.16,.99,.83);
  }else if(/green|gongpo|gp0|changbang|boaji|purlin|buyeon|rafter|ceiling|soro|dori|jangyeo|beam|seokkalae|capital/i.test(id)){
    tint(paint,1.06,1.06,.94);
  }
  if(m.aoMap)m.aoMapIntensity=.46;
}

export function loadHeritage(loader,name,signal,owner){
  return prepareGrounds().then(lib=>lib.fetchModel(loader,'models/khs/'+name+'.glb',signal)).then(({scene})=>{
    // Map the FBX floor centre and front axis to the walking frame.
    if(name==='injeongjeon'||name==='geunjeongjeon'){
      const raw=scene;
      scene=new raw.constructor();
      if(name==='injeongjeon'){
        raw.rotation.y=Math.PI/2;
        raw.position.set(12.2,9.07,6.9);
      }else raw.position.set(-.08,0,6.7);
      scene.add(raw);
    }
    scene.name='khs-'+name;
    const done=new Set();
    scene.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      const m=o.material;
      if(!m.map)throw Error('Missing heritage texture '+name+'/'+m.name);
      // Keep the plaque in front of the lower eave from courtyard eye level.
      if(name==='heungnyemun'&&m.name==='M_HNM_Signboard'){
        o.position.z-=1.15/o.parent.scale.z;
        o.position.y-=2.3/o.parent.scale.y;
      }
      if(!done.has(m)){finish(name,m);done.add(m);}
      m.map.anisotropy=8;
      if(m.normalMap)m.normalMap.anisotropy=4;
      if(m.roughnessMap)m.roughnessMap.anisotropy=4;
      o.material.shadowSide=0;
    });
    lightPalace(name,scene,owner);
    return scene;
  });
}
export function heritageStream(T,loader,free,ground,source,surface,garden,root,renderer){
  let extra,closed=false,hosts;
  const hostPattern=/^(palace-(gyeongbokgung|changdeokgung|huwon|changgyeonggung|deoksugung|jongmyo|munmyo|sajikdan)|changdeokgung|changgyeonggung|jongmyo)$/;
  import(/* @vite-ignore */ new URL('palaces/stream.js',document.baseURI).href).then(lib=>{
    if(!closed)extra=lib.surveyStream(T,root,loader,free,ground,()=>Promise.all([prepareHall(),prepareGrounds()]),installHall,releaseHall,renderer);
  }).catch(err=>console.warn('Survey stream',err));
  function survey(x,z,entries){
    if(!extra)return;
    extra.update(x,z);
    hosts??=entries.filter(e=>hostPattern.test(e.id));
    for(const e of hosts){
      if(!e.nearLoaded)continue;
      if(extra.masks(e))swap(T,e);
    }
  }
  let bridge=null;
  const local=new T.Vector3();
  function platformAt(x,z,ceiling){
    return Math.max(pavingHeight(x,z,ceiling),bridgeFloor(bridge,local,x,z,ceiling));
  }
  function release(obj){
    obj.userData.releaseGrounds?.();
    if(bridge===obj)bridge=null;
    obj.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    releaseHall(obj);obj.removeFromParent();free(obj);
  }
  function clear(e){
    e.stoneWall=false;e.lamps=null;
    if(!e.khs)return;
    for(const s of e.khs){s.job?.abort();if(s.obj)release(s.obj);if(s.copy){s.copy.removeFromParent();free(s.copy)}}
    e.khs=null;
  }
  // The survey hides its copy, whose picture then leaves the graphics card and comes back by itself when drawn again.
  function showCopy(s){
    if(!s.copy)return;
    s.copy.visible=!s.obj;
    if(s.obj)s.copy.traverse(o=>o.material?.map?.dispose());
  }
  function loadCopy(e,s,slots){
    const [name,x,z,y]=s.spec;
    s.copying=true;
    prepareGrounds().then(async lib=>{
      const {scene}=await lib.fetchModel(loader,'models/heroes/palace-gate-'+name+'.glb');
      if(!closed)await lib.warm(renderer,scene); // never black before its picture has come
      if(closed||e.khs!==slots){free(scene);return}
      const obj=new T.Group();obj.position.set(x,y,z);obj.rotation.y=copies[name];obj.name='copy-'+name;
      scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
      lightPalace(name,scene,()=>e);
      obj.add(scene);e.nearGroup.add(obj);s.copy=obj;
      showCopy(s);swap(T,e);
    }).catch(err=>{s.copyRetry=performance.now()+30000;console.warn('Gate copy',name,err)}).finally(()=>{s.copying=false});
  }
  // The light in the stone lanterns is a mesh of its own, a few triangles for the whole palace. Unlit and
  // LAMP_FAR metres away nobody sees it, so it is not drawn by day (one draw less for each palace in view).
  function lamps(e,dx,dz){
    let l=e.lamps;
    if(!l){
      const o=e.nearGroup.children.find(o=>o.material?.name?.startsWith('Night_Emissive'));
      l=e.lamps={o,n:0,at:new Set()};
      if(o){
        e.nearGroup.updateMatrixWorld(true);
        const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++){local.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);l.at.add(Math.round((local.x-e.x)/4)*4+','+Math.round((local.z-e.z)/4)*4)}
        l.at=[...l.at].map(k=>k.split(',').map(Number));
      }
    }
    if(!l.o||l.n++%15)return;
    l.o.visible=l.o.material.emissiveIntensity>.01||l.at.some(([x,z])=>Math.hypot(dx+x,dz+z)<LAMP_FAR);
  }
  function update(e,dx,dz){
    if(e.nearLoaded&&e.id.startsWith('palace-'))lamps(e,dx,dz);
    if(!sites[e.id]||!e.nearLoaded)return;
    const group=e.nearGroup,cs=Math.cos(group.rotation.y),sn=Math.sin(group.rotation.y);
    const slots=e.khs??=sites[e.id].map(spec=>({spec}));
    // The stone wall (public/palaces/wall.js) is built within 245 m and hides beyond 280 m
    const lay=e.id==='palace-deoksugung'&&Math.hypot(dx,dz)<(e.stoneWall?265:235);
    if(lay!==!!e.stoneWall&&ready()){e.stoneWall=lay;swap(T,e)}
    for(const s of slots){
      const [name,x,z]=s.spec;
      const r=Math.hypot(dx+x*cs+z*sn,dz-x*sn+z*cs);
      // Load the new meshes before reaching the previous gate on each tour.
      const radius=name==='geunjeongjeon'?202:name==='geunjeongmun'?211:name==='injeongjeon'?151:138;
      s.distance=r;
      if(r<COPY_NEAR&&copies[name]!==undefined&&!s.copy&&!s.copying&&!(performance.now()<s.copyRetry))loadCopy(e,s,slots);
      if(r>radius+47)s.job?.abort();
      if(r>radius+47&&s.obj){
        // Keep the survey on screen until the light gate can be drawn again.
        if(s.copyPics&&r<e.nearRadius&&!s.copyPics(r*r))continue;
        release(s.obj);s.obj=null;showCopy(s);swap(T,e);
      }
      if(r>radius||s.obj||s.busy||performance.now()<s.retry)continue;
      s.busy=true;
      const {signal}=s.job=new AbortController();
      prepareGrounds().then(lib=>lib.enqueue(s,signal,async()=>{
        const [model]=await Promise.all([loadHeritage(loader,name,signal,()=>e),prepareHall()]);
        if(!signal.aborted)await lib.warm(renderer,model,signal);
        if(closed||signal.aborted||e.khs!==slots){free(model);return;}
        const obj=placeHeritage(T,model,s.spec);
        try{
          await installHall(name,model,null,signal);
          // The hall changes the doors and emissive maps. Link the final
          // materials off scene, with the old roof still in the palace.
          // Otherwise the async shader gate can hide the new group just
          // as swap cuts the cheaper building out of its shared mesh.
          if(!signal.aborted)await warmObj(obj);
        }catch(error){release(obj);throw error}
        if(closed||signal.aborted||e.khs!==slots){release(obj);return}
        group.add(obj);s.obj=obj;showCopy(s);
        connect(T,obj,name,ground);
        if(name==='deoksu-bridge')bridge=obj;
        swap(T,e);
        obj.userData.releaseGrounds=surround(T,obj,name,source,surface,garden);
      })).catch(err=>{if(signal.aborted)return;s.retry=performance.now()+30000;console.warn('KHS',name,err);}).finally(()=>{s.job=null;s.busy=false;});
    }
  }
  return {update,clear,platformAt,survey,dispose(){closed=true;extra?.dispose()}};
}

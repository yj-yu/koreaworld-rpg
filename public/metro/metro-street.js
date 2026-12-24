import { conductorRail } from './metro-surface.js';
import { openTracks } from './metro-surface-data.js';
import { DWELL } from './metro-rail.js';
import { carData, carMaterial } from '../props-ext/train-models.js';
import { toGeometry } from '../props-ext/rail-kit.js';

const {hypot,floor}=Math;

// Trains seen from the street use the city car of train-models.js: the two
// cars nearest to the player within NEAR in full, the others to FAR in its
// light version. Beyond that, and until a shape has been built, the plain
// shell below stands in. Each car is one draw at every distance.
const NEAR=120, NEAR_LOW=60, FAR=280;

// Model space runs +z ahead from the rail head. A street car runs along x
// with its origin at the floor, 0.97 m over the rails.
function carShapes(T) {
  const shapes=new Map();
  let maker;
  const place=data=>toGeometry(T,data).rotateY(Math.PI/2).translate(0,-.97,0);
  function start() {
    try {
      maker=new Worker(new URL('../props-ext/train-worker.js',import.meta.url),{type:'module'});
      maker.onmessage=e=>{if(maker) shapes.set(e.data.name,place(e.data.d));};
      maker.onerror=()=>{maker?.terminate(); maker={postMessage(){},terminate(){}};};
    } catch { maker={postMessage(){},terminate(){}}; }
  }
  return {
    get(name) {
      if(shapes.has(name)) return shapes.get(name);
      shapes.set(name,null);
      if(typeof Worker!=='function') {
        shapes.set(name,place(carData(...name.split(':'))));
        return shapes.get(name);
      }
      if(!maker) start();
      maker.postMessage(name);
      return null;
    },
    dispose() {
      maker?.terminate(); maker=null;
      for(const shape of shapes.values()) shape?.dispose();
      shapes.clear();
    }
  };
}

function shell(boxes,line) {
  const color=parseInt(line.color.slice(1),16);
  const parts=[[16,2.87,2.87,0,1.19,0,0xd4d8d9],[15.6,.22,2.68,0,2.7,0,0x9ca5a9],
    [15,.47,2.26,0,-.49,0,0x374047]];
  for(const s of [-1,1]) {
    parts.push([15.96,.11,.055,0,2.46,s*1.46,color],[16,.11,.055,0,-.12,s*1.46,0x555e66],
      [15.72,.09,.055,0,.61,s*1.46,0xadb5bd]);
    for(const x of [-5.42,5.42]) {
      for(const q of [-1,1]) parts.push([.58,.57,.18,x+q*.87,-.68,s*1.15,0x242931]);
      for(let k=-4;k<=4;k++) parts.push([.09,.2,.035,x+.23*k,2.92,s*1.15,0x4c5761]);
    }
    parts.push([.065,.46,2.84,s*8.03,.36,0,color],[.065,.84,.044,s*8.05,1.87,0,0x60696e],
      [.055,.22,1.28,s*8.05,2.28,0,0x111920],[.045,.08,.67,s*8.09,2.28,0,0xf1b744],
      [.16,.21,2.55,s*7.97,-.16,0,0x48555e]);
    parts.push([2.65,.56,2.22,s*5.42,-.69,0,0x282f35],[2.57,.26,2.26,s*4.73,2.92,0,0x818c93],
      [16,.31,.045,0,.37,s*1.45,color],[.06,1.48,2.65,s*8,1.68,0,0x20323f],
      [.06,.18,2.87,s*8,.75,0,0xc4d1dd]);
    for (const x of [-6.6,-3.15,0,3.15,6.6]) parts.push([2.1,1.13,.05,x,1.51,s*1.45,0x293f4e]);
    for (const x of [-4.92,-1.59,1.59,4.92]) {
      parts.push([1.12,2.29,.06,x,1.14,s*1.46,0x929fa8]);
      for(const h of [-1,1]) parts.push([.42,1,.045,x+h*.26,1.54,s*1.5,0x1e3544]);
    }
    parts.push([.08,.16,.38,8.05,.69,s*.95,0xfff5bf],[.08,.14,.33,-8.05,.69,s*.95,0xbc3521]);
  }
  return boxes(parts);
}

// Index short chord pieces once. Compile just one nearby direction per
// update, sharing the timetable cache with boarding and transfers.
export function streetTraffic(T,scene,boxes,stations,table,lineInfo,clock,closed) {
  const byId=new Map(stations.map(s=>[s.id,s])), grid=new Map();
  // The ordinary rail tiles include generic catenary even on light metro
  // viaducts. Limit the exclusion to the surveyed conductor-rail corridor.
  const unwired=new Set(), bin=(x,z)=>floor(x/8)*100000+floor(z/8);
  const key=(x,z)=>floor(x/500)+','+floor(z/500);
  for(const [id,[,bends]] of Object.entries(openTracks)) {
    const [line,u,v]=id.split('/'),a=byId.get(u),b=byId.get(v);
    if(!a || !b) continue;
    const edge={a,b,line};
    let last=a;
    for(const [end,dx,dz] of [...bends,[10000,0,0]]) {
      const x=a.x+(b.x-a.x)*end/10000+dx,z=a.z+(b.z-a.z)*end/10000+dz;
      const length=hypot(x-last.x,z-last.z);
      if (conductorRail(line)) for(let d=0;d<length;d+=4) {
        const k=bin(last.x+(x-last.x)*d/length,last.z+(z-last.z)*d/length);
        for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) unwired.add(k+i*100000+j);
      }
      const steps=Math.ceil(length/180);
      for(let i=0;i<steps;i++) {
        const k=key(last.x+(x-last.x)*i/steps,last.z+(z-last.z)*i/steps);
        if(!grid.has(k)) grid.set(k,new Set());
        grid.get(k).add(edge);
      }
      last={x,z};
    }
  }
  scene.userData.conductorRail=(x,z)=>unwired.has(bin(x,z));
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.23});
  const shapes=new Map(),pool=[],active=new Map();
  const night={value:0,gain:1.8}, paint=carMaterial(T,night), models=carShapes(T), tags=new Map(), shown=[];
  const tagOf=line=>{
    if(!tags.has(line)) {
      const {id=line,color}=lineInfo(line);
      tags.set(line,'@'+[/^[1-9]$/.test(id)?id:'',color.slice(1),conductorRail(line)?0:1]);
    }
    return tags.get(line);
  };
  function dress() {
    const g=globalThis.__game;
    night.value=Math.max({night:1,sunset:.5}[g?.env?.tod] || 0,g?.env?.dark || 0);
    const near=g?.mobile?.lowSpecActive?NEAR_LOW:NEAR;
    shown.sort((a,b)=>a.away-b.away);
    shown.forEach(({car,name,away},i)=>{
      const lite=away<FAR && models.get(name+':lite');
      const shape=(i<2 && away<near && models.get(name)) || lite;
      if(!shape) return;
      car.geometry=shape;
      car.material=paint;
      // The rear car faces backwards, so its cab closes the train.
      if(name.startsWith('cityTail')) car.rotateY(Math.PI);
    });
  }
  let planning=null,cell,queue=[],checked=-Infinity,off=false;
  function update(pos) {
    const near=scene.userData.railNear;
    if(!near?.trainPose) return;
    // Over 90 m/s in the air a service is left behind before it is laid out, and each try made up to 3 MB of garbage.
    const rush=globalThis.__koopRush, here=key(pos.x,pos.z);
    if(here!==cell && !rush) {
      cell=here;
      planning=null; // the world origin may have moved
      const nearby=new Set();
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
        for(const e of grid.get(key(pos.x+i*500,pos.z+j*500)) || []) nearby.add(e);
      }
      const wanted=new Set();
      for(const {a,b,line} of nearby) for(const [from,to] of [[a,b],[b,a]]) {
        for(const p of table.platforms(from,line)) for(const l of p.trains) if(l.to===to) wanted.add(l);
      }
      for(const l of active.keys()) if(!wanted.has(l)) active.delete(l);
      queue=[...wanted].filter(l=>!active.has(l));
      if(queue.length) clock.sync();
    }
    if(queue.length && !rush) {
      // A service takes up to 45 ms to lay out. Give it 2 ms a frame.
      const leg=queue.at(-1), t0=performance.now();
      if(planning?.leg!==leg) planning={leg,steps:table.planSteps(leg)};
      let r;
      do r=planning.steps.next(); while(!r.done && performance.now()-t0<2);
      if(r.done) {
        const run=r.value,i=run.start;
        active.set(leg,{track:run.tracks[i],phase:run.times[i],headway:run.headway});
        queue.pop();
        planning=null;
      }
    }
    let used=0;
    shown.length=0;
    const now=clock.now()/1000;
    if(active.size && Math.abs(now-checked)>.5) {
      off=closed(active.keys().next().value.from);
      checked=now;
    }
    if(!off) for(const [leg,{track,phase,headway}] of active) {
      if(!track.exposed) continue;
      for(let age=((now-phase)%headway+headway)%headway;age<DWELL+track.duration;age+=headway) {
        const d=track.sample(age-DWELL).distance;
        const p=track.at(d);
        if(!p.kind || hypot(pos.x-p.x,pos.z-p.z)>475) continue;
        const at=near.trainPose(p);
        if(!at) continue;
        if(!shapes.has(leg.line)) shapes.set(leg.line,shell(boxes,lineInfo(leg.line)));
        const geometry=shapes.get(leg.line);
        // The walkable cabin spans about 35 m. Articulate the street
        // model at its centre and keep the joint on the projected deck.
        const single=leg.line==='용인';
        for(const dir of single?[0]:[1,-1]) {
          if(!pool[used]) {
            const m=new T.Mesh(geometry,material);
            m.name='metro-street-car';
            scene.add(m);
            pool.push(m);
          }
          const car=pool[used++];
          car.geometry=geometry;
          car.material=material;
          car.visible=true;
          const target=track.at(d+dir*8);
          const yaw=at.yaw+Math.sin(target.yaw-p.yaw);
          car.position.set(at.x,at.y,at.z);
          car.rotation.set(0,yaw,at.pitch,'YXZ');
          car.translateX(dir*8.14);
          shown.push({car,away:hypot(car.position.x-pos.x,car.position.z-pos.z),
            name:(single?'cityBoth':dir>0?'cityHead':'cityTail')+tagOf(leg.line)});
        }
      }
    }
    for(let i=used;i<pool.length;i++) pool[i].visible=false;
    if(used) dress();
  }
  return {update,hide(){for(const car of pool) car.visible=false;},dispose(){
    for(const car of pool) car.removeFromParent();
    for(const shape of shapes.values()) shape.dispose();
    delete scene.userData.conductorRail;
    models.dispose();
    paint.dispose();
    material.dispose();
  }};
}

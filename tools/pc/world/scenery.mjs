// Presentation is a sibling of the close-range geometry worker. Never let
// terrain jobs, disk scans or a failed preview hold up a command or a save.
import { Worker } from 'node:worker_threads';
import { availableParallelism,freemem,totalmem } from 'node:os';
import { Quaternion,Vector3 } from 'three';

// Workers retain map data between requests. Reserve headroom for the game,
// the renderer and the separate horizon pass, even for a forced ultra run.
export function regionPlan(budget,threads=availableParallelism(),
    memory=Math.min(totalmem(),process.constrainedMemory?.()||Infinity),
    free=Math.min(freemem(),process.availableMemory?.()??Infinity)) {
  const level=budget?.level??0,GiB=2**30;
  const workers=Math.max(1,Math.floor(Math.min([1,1,2,4][level],
    threads/4,memory/(6*GiB),(free/GiB-2)/1.5)));
  return {workers,lead:[0,200,400,600][level]};
}

// Use the actual travel vector, including reversing, across tile boundaries.
// Ignore small position jitter and reset on a jump or a change of vehicle.
export function travelDirection() {
  let last,bearing;
  return ({tile:[tx,tz],player:{mode,position:[x,,z]}})=>{
    const east=1000*tx+x,south=1000*tz+z;
    if (mode!=='drive' && mode!=='fly') {last=bearing=undefined;return;}
    const dx=east-last?.east,dz=south-last?.south,d=Math.hypot(dx,dz);
    if (mode!==last?.mode || d>250) bearing=undefined;
    else if (d<5) return bearing;
    else bearing=Math.round(Math.atan2(dz,dx)*8/Math.PI)*Math.PI/8;
    last={east,south,mode};
    return bearing;
  };
}

export function distances(budget) {
  const level=budget?.level??0;
  if (!Number.isInteger(level) || level<0 || level>3) throw Error('Invalid scenery level');
  return {vista:[0,4,8,12][level],district:[0,2,3,5][level]};
}

export function aim({tile:[x,z],camera,player}) {
  if (![x,z].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<1000))
    throw Error('Invalid landscape centre');
  const q=camera?.quaternion;
  const dir=new Vector3(0,0,-1);
  if (q?.length===4 && q.every(Number.isFinite)) dir.applyQuaternion(new Quaternion(...q));
  // Eight bearings and 250 m cells are enough for scheduling. Don't send
  // a frame, character, save data or an input packet across this channel.
  const cell=v=>Math.min(3,Math.max(0,Math.floor(v/250)));
  return [x,z,cell(player.position[0]),cell(player.position[2]),
    (Math.round(Math.atan2(dir.x,-dir.z)*4/Math.PI)+8)%8];
}

export function landscapePlan([x,z,i,j,bearing],range,valid) {
  const items=[];
  const angle=bearing*Math.PI/4;
  const dx=Math.sin(angle),dz=-Math.cos(angle);
  for(let a=-range.vista;a<=range.vista;a++) for(let b=-range.vista;b<=range.vista;b++) {
    const edge=Math.max(Math.abs(a),Math.abs(b));
    if (!valid(x+a,z+b)) continue;
    const u=a+.5-(i+.5)*.25,v=b+.5-(j+.5)*.25;
    const r=Math.hypot(u,v),facing=(u*dx+v*dz)/r;
    const rank=edge===0?-2:r*(1-.32*facing);
    items.push({x:x+a,z:z+b,level:1,rank});
    // A fast relief pass even behind the camera. Upgrade the district
    // only once the surrounding view has a useful horizon.
    if (edge<=range.district)
      items.push({x:x+a,z:z+b,level:2,rank});
  }
  return items.sort((a,b)=>a.level-b.level || a.rank-b.rank);
}

export function withScenery(queue,folder,budget,report=console.warn) {
  if (!budget?.level) return queue;
  const range=distances(budget);
  let worker,last,closed=false,fault;
  function fail(error) {
    if (fault || closed) return;
    fault=error;
    report('배경 레이어 중지 / Distant scenery stopped',error.message);
  }
  return {
    ready:queue.ready,
    update(frame) {
      if (closed) return;
      const running=queue.update(frame);
      if (fault) return running;
      try {
        const target=aim(frame);
        if (!last || target.some((v,i)=>v!==last[i])) {
          if (!worker) {
            worker=new Worker(new URL('./landscape-worker.mjs',import.meta.url),
              {workerData:{folder,range},execArgv:[]});
            worker.on('error',fail);
            worker.on('message',packet=>{
              if (packet.warning) report('배경 일부 생략 / Scenery tile skipped',packet.warning);
            });
            worker.on('exit',()=>fail(Error('Landscape worker stopped')));
          }
          worker.postMessage([...target,frame.sky?.utcMs]);
          last=target;
        }
      } catch(e) {fail(e);}
      return running;
    },
    async stop() {
      closed=true;
      await Promise.all([worker?.terminate(),queue.stop()]);
    }
  };
}

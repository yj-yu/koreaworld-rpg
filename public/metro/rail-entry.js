import { buildTerminal } from './rail-building.js';
import { openSeoulFacade, buildSeoul } from './seoul-terminal.js';
import { shift } from './metro-rail.js';

// The map pin is on the facade. The walk trigger sits at the outer
// automatic doors of the wind lobby, 2.6 m before the building collider.
export function railEntrances(T,scene,boxes,stations,streamer,surfaceAt,metro) {
  const collider=streamer?.collider;
  let active,root,moveDoors,facade;
  function dispose() {
    if(!root) return;
    facade?.restore();
    facade=null;
    root.removeFromParent();
    root.traverse(o=>{
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    active=root=moveDoors=null;
  }
  function clear(p,half) {
    const y=surfaceAt(p.x,p.z);
    for(const d of [-2.6,-4,-6,-8]) {
      const q=shift(p,0,d);
      if(collider?.hits?.(q,1.18) || Math.abs(surfaceAt(q.x,q.z)-y)>.72) return false;
      const width=d===-2.6 ? half : 1.3;
      for(const u of [-width,0,width]) {
        const {x,z}=shift(q,u,0);
        const track=scene.userData.railNear?.track?.(x,z,2.7);
        if(track && Math.abs(track[2]-y)<3) return false;
        if(collider?.kindAt?.(x,z,true,y)===1) return false;
      }
    }
    return !metro.some(m=>Math.hypot(m.exitX-p.x,m.exitZ-p.z)<6 ||
      m._xe?.some(e=>Math.hypot(e.x-p.x,e.z-p.z)<6));
  }
  function locate(s) {
    if(!collider) return;
    const a=s.hub.front,half=Math.min(6.7,s.hub.plan.front/3);
    let best,score=Infinity;
    // Slide along the wall before backing away. Prefer a door with a
    // solid building behind it. Never rotate it onto an unrelated street.
    for(const lateral of [0,3,-3,6,-6,10,-10,15,-15,21,-21,29,-29,40,-40]) {
      if(Math.abs(lateral)>score) break;
      for(const depth of [0,1.5,-1.5,3,-3,5,-5,8,-8,12,-12,17,-17,23,-23]) {
        const cost=Math.abs(lateral)+Math.abs(depth)*1.3;
        if(cost>=score) continue;
        const p=shift(a,lateral,depth);
        if(!clear(p,half)) continue;
        const backed=collider?.hits?.(shift(p,0,1.5),.6);
        let rank=cost+(backed?0:5);
        for(const x of s.hub.plan.doors) {
          if(x && !clear(shift(p,x,0),1.3)) rank+=9;
        }
        if(rank<score) {best=p;score=rank;}
      }
    }
    if(best) {s.exitX=best.x;s.exitZ=best.z;}
  }
  function show(s) {
    dispose();
    active=s;
    root=new T.Group();
    root.name='rail-entrance';
    scene.add(root);
    if(s.hub.plan) moveDoors=buildTerminal(T,boxes,root,s,false);
    else {
      moveDoors=buildSeoul(T,boxes,root,s,false).slide;
      facade=openSeoulFacade(scene);
    }
  }
  // Keep a fitted bank of doors still while someone is at any threshold.
  // A return visit clears trackVersion before this test. The first door
  // is not necessarily at the centre of the lobby.
  function occupied(s,pos) {
    const dx=pos.x-s.exitX,dz=pos.z-s.exitZ;
    if(s.trackVersion!=null && dx*dx+dz*dz<144) return true;
    const plan=s.hub.plan;
    if(!plan?.vestibule) return false;
    const sin=Math.sin(s.exitYaw),cos=Math.cos(s.exitYaw);
    const u=dx*cos-dz*sin,v=dx*sin+dz*cos+2.6;
    for(const x of plan.doors) if((u-x)**2+v*v<144) return true;
    return false;
  }
  function prepare(s,pos) {
    const version=scene.userData.railNear?.version || 0;
    const {x,z}=s.hub.front;
    if(s.hub.plan && s.trackVersion!==version && !(pos && occupied(s,pos)) && (!streamer?.isChunkLoaded ||
        streamer.isChunkLoaded(Math.floor(x/500),Math.floor(z/500))) &&
        (!collider?.roadReady || collider.roadReady(x,z,30))) {
      locate(s);
      s.trackVersion=version;
    }
    s.y=surfaceAt(s.exitX-2.6*Math.sin(s.exitYaw),s.exitZ-2.6*Math.cos(s.exitYaw))+.035;
  }
  function update(pos,riding=false) {
    const range=riding?900:480;
    const s=stations.find(s=>Math.abs(s.exitX-pos.x)<range && Math.abs(s.exitZ-pos.z)<range);
    if(!s) {dispose();return;}
    if(s!==active) {show(s);s.trackVersion=null;}
    prepare(s,pos);
    root.position.set(s.exitX,s.y,s.exitZ);
    root.rotation.y=s.exitYaw;
    const dx=pos.x-s.exitX,dz=pos.z-s.exitZ,sin=Math.sin(s.exitYaw),cos=Math.cos(s.exitYaw);
    if(riding) moveDoors(Infinity,Infinity);
    else moveDoors(dx*cos-dz*sin,dx*sin+dz*cos+2.6);
    facade?.update();
    return s;
  }
  return {update,prepare,dispose,get active(){return active;}};
}

import {animal} from './north-gaepung-cattle.js';
import {team} from './north-gaepung-gait.js';
import {lead} from './north-gaepung-lead.js';
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {wagon} from './north-kumya-cart.js';
import {hitch} from './north-kumya-axle.js';
import {locate} from './north-kumya-loop.js';
import {driver} from './north-kumya-driver.js';
import {plant} from './north-kumya-plant.js';

const {PI,cos,sin,min,max,hypot}=Math;
export const speed=.852,arrival=20.537;
export function* train(T,site,floor){
  const k=workshop(T),parts=[],skull=new T.Object3D();
  const part=(id,p,at=[0,0,0])=>parts.push([id,at,k.count,p]);
  const nose=yield* animal(k,part,skull);
  yield* wagon(k,part);
  yield* driver(k,part);
  const {root,mesh,joints:j}=skinned(T,k,parts,null,'KP Kumya oxcart',
    new T.Vector3(-10,1,6.6),32);
  const release=()=>{
    mesh.skeleton.dispose();mesh.material.dispose();mesh.geometry.dispose();
  };
  let done=false;
  try{
    yield* bindActors(T,mesh,0);
    const draw=yield* hitch(T,j);
    const step=team(T,j,skull,nose),guide=lead(T,j),feet=plant(T,j);
    const a=site.angle*PI/180,c=cos(a),s=sin(a),path={};
    mesh.position.set(site.x,site.y,site.z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.visible=false;
    const road=(x,z)=>floor(path.x+path.c*x+path.s*z,path.z-path.s*x+path.c*z);
    const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    let start,last=-Infinity,held=false;
    function frame(ms,pos){
      if(!pos){mesh.visible=false;return;}
      const x=pos.x-site.x,z=pos.z-site.z,u=x*c+z*s,v=z*c-x*s;
      const distance=hypot(u+10.1,v-6.6);
      if(distance>=96){mesh.visible=false;return;}
      if(start==null||ms<start)start=ms;
      const fixed=!!still?.matches;
      if(!mesh.visible||fixed!==held||!fixed&&(ms<last||
        ms-last>=(distance<36?14:distance<69?34:74))){
        const d=arrival+(fixed?0:(ms-start)*speed*.001);
        locate(path,d);
        root.position.set(path.x,0,path.z);
        root.rotation.y=path.angle;
        const {ring,beam}=step(road,d);
        draw(road,d,path.angle,beam);
        guide(road,d,ring);
        feet(path,road,d);
        root.updateMatrixWorld(true);
        last=ms;held=fixed;
      }
      const dx=u-path.x,dz=v-path.z;
      const l=path.c*dx-path.s*dz,b=path.s*dx+path.c*dz;
      const gap=hypot(l-min(3.29,max(-1.396,l)),b);
      const walk=hypot(l+1.209,b-1.121);
      mesh.material.opacity=max(0,min(1,(96-distance)/21,
        (gap-.943)*1.285,(walk-.52)*1.5));
      mesh.visible=true;
    }
    done=true;
    return {mesh,frame,release};
  }finally{if(!done)release();}
}

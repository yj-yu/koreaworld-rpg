import { soften } from './north-well-earth.js';
import { projectFloor } from './north-well-wash.js';
import { workshop, footprint } from './north-display-kit.js';
import { blank, wellPaint } from './north-well-paint.js';
import { landing, topAt } from './north-well-landings.js';
import { pump } from './north-well-pump.js';
import { fieldRing, pathRing } from './north-well-rings.js';

const types={field:fieldRing,path:pathRing,lane:pump};

export function createScenery({T,scene,collider,sites:[site]}){
  const {kind,x,y,z,angle}=site;
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const g=workshop(T,512,blank),bounds=[];
  const put=(u,h,v,turn=0)=>g.place(u,h,v,turn);
  function stop(u,v,w,d,high){
    const p={x:x+c*u-s*v,y,z:z+s*u+c*v,angle};
    let b;
    if(w===d){
      const pts=[],r=w/2;
      for(let i=0;i<16;i++){
        const t=i*Math.PI/8;
        pts.push(p.x+r*Math.cos(t),p.z+r*Math.sin(t));
      }
      b={pts,x0:p.x-r,x1:p.x+r,z0:p.z-r,z1:p.z+r};
    }else b=footprint(p,w/2,-d/2,d/2,high);
    b.low=y+(topAt(kind,u,v)??0)-(kind==='path' ? .76 : .32);
    // Walking probes half a metre above the tread. Allow for a foot
    // still on the next step up as the body reaches a pail or the ring.
    const pad=kind==='path' ? .283 : .184;
    b.top=y+high+pad;
    bounds.push(b);
  }
  landing(g,kind);
  const limit=g.count;
  soften(g,kind);
  types[kind](g,put,stop);
  const map=wellPaint(T,kind),geo=g.finish();
  projectFloor(geo,limit);
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,vertexColors:true}));
  mesh.name='KP well '+kind;
  mesh.position.set(x,y,z);mesh.rotation.y=-a;
  mesh.receiveShadow=true;
  scene.add(mesh);collider?.addExtra(bounds);
  let closed=false;
  const surface=footprint(site,1.97,-1.84,2.54,1.28);
  surface.floor=(wx,wz)=>{
    if(closed)return;
    const dx=wx-x,dz=wz-z;
    const y0=topAt(kind,dx*c+dz*s,dz*c-dx*s);
    if(y0!=null)return y+y0;
  };
  return {surface,dispose(){
    if(closed)return;
    closed=true;
    collider?.removeExtra(bounds);
    mesh.removeFromParent();
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();map.dispose();mesh.material.dispose();
  }};
}

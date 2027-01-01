import {footprint,workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {bindActors} from './north-rigid-skin.js';
import {base,turn} from './north-jongphyong-moped.js';
import {mechanic} from './north-jongphyong-cloth.js';
import {spanner,workbag} from './north-jongphyong-kit.js';
import {adjust} from './north-jongphyong-service.js';

const {PI,sin,cos,abs,max,min,hypot}=Math;

export function* repair(T,scene,site,land,collider){
  const k=workshop(T),parts=[['satchel',[0,0,0],0]];
  yield* workbag(k);
  const first=k.count;
  parts.push(['key',[0,0,0],first]);spanner(k);
  const bodies=[new T.Object3D(),new T.Object3D()];
  for(const i of [0,1]){
    const add=id=>parts.push([i+id,[0,0,0],k.count,bodies[i]]);
    yield* mechanic(k,add,i);
  }
  const {root,mesh,joints}=skinned(T,k,parts,null,'KP Jongphyong repair',
    new T.Vector3(-.809,.462,0),1.6);
  function release(){
    mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose();
  }
  let fade;
  try{fade=yield* bindActors(T,mesh,first);}
  finally{if(!fade)release();}
  const work=bodies.map((b,i)=>adjust(T,joints,b,i));
  const p=base(land.ground),r=site.angle*PI/180;
  const x=site.x+p.x*cos(r)-p.z*sin(r),z=site.z+p.x*sin(r)+p.z*cos(r);
  const a=r+turn*PI/180,c=cos(a),s=sin(a);
  mesh.position.set(x,site.y+p.y,z);
  mesh.rotation.set(-p.pitch,-a,p.roll,'YXZ');
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;mesh.visible=false;
  scene.add(mesh);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const block=[footprint({x:x-.832*c,z:z-.832*s,y:mesh.position.y-.19,
    angle:site.angle+turn},.672,-.948,.956,1.297)];
  let last=-Infinity,frozen,present=false;
  function hide(){
    if(present)collider?.removeExtra(block);
    mesh.visible=present=false;
  }
  function frame(ms,pos){
    if(!pos)return hide();
    const dx=abs((pos.x-x)*c+(pos.z-z)*s+.832);
    const dz=abs((pos.z-z)*c-(pos.x-x)*s);
    const d=hypot(max(0,dx-.674),max(0,dz-.957));
    if(d>74||!d||!present&&d<.536)return hide();
    if(!present){collider?.addExtra(block);present=true;}
    const reduced=!!still?.matches;
    const update=!mesh.visible||frozen!==reduced||!reduced&&(
      ms<last||ms-last>=(d<20?16:d<41?34:71));
    fade(true,max(0,min(1,(74-d)/13)));
    if(!update)return;
    last=ms;frozen=reduced;
    for(const step of work)step(reduced?1.347:ms*.001);
    root.updateMatrixWorld(true);
  }
  return {frame,hide,dispose(){
    hide();scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);release();
  }};
}

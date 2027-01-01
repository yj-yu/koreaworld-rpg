import {circuit} from './north-chongjin-circuit.js';
import {rig} from './north-chongjin-rig.js';
import {haul} from './north-chongjin-haul.js';

const {sin,cos,hypot,max,min,PI}=Math;
export const speed=1.053;
export function* delivery(T,scene,site,land,join){
  const {mesh,joints,root,draw,release}=yield* rig(T);
  const {x,y,z,angle,lat}=site,t=angle*PI/180,c=cos(t),r=sin(t);
  const ground=(u,v)=>join(u,v)??land(u,v)+.23;
  const apply=haul(T,joints,ground);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  mesh.position.set(x,y,z);mesh.rotation.y=-t;
  mesh.visible=false;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
  scene.add(mesh);
  let last=-Infinity,hold,cold=false,alpha,coat;
  function watch(read){
    const season=typeof read==='function'?read(Date.now(),lat,y)?.k:read?.k;
    cold=season==='bare'||season==='autumn';
  }
  function frame(ms,pos,preset){
    const game=globalThis.__game,h=preset??game?.clockH?.()??12;
    const weather=game?.weather?.mode;
    if(!pos||h<7.5||h>=18||weather==='storm'){mesh.visible=false;return;}
    const u=(pos.x-x)*c+(pos.z-z)*r,v=(pos.z-z)*c-(pos.x-x)*r;
    if((u+2)**2+(v-51)**2>115**2){mesh.visible=false;return;}
    const still=!!motion?.matches;
    const s=still?16.25:ms*.001*speed;
    const [a,b,theta]=circuit(s);
    const dx=u-a,dz=v-b,d=hypot(dx,dz);
    if(d>78){mesh.visible=false;return;}
    // Fade as the player approaches the moving load or the handles.
    // There is no moving solid wall on either of the two pavements.
    const f=dx*cos(theta)+dz*sin(theta);
    const side=dz*cos(theta)-dx*sin(theta);
    const sep=hypot(side,f-max(-.39,min(1.98,f)));
    const opacity=min(1,(sep-.677)/.46,(78-d)/14);
    if(opacity<=0){mesh.visible=false;return;}
    const update=!mesh.visible||hold!==still||(!still&&
      (ms<last||ms-last>=(d>37?102:d>14?48:30)));
    const jacket=cold||weather==='snow';
    if(!mesh.visible||alpha!==opacity||coat!==jacket){
      alpha=opacity;coat=jacket;
      draw(alpha,coat);
    }
    if(!update)return;
    last=ms;hold=still;
    apply(s,still);root.updateMatrixWorld(true);
  }
  return {frame,watch,dispose(){
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    release();
  }};
}

// The sales team exists only by the shop wing. Its coordinates are
// relative to the paved deck in the built road gallery, not bare ground.
import {workshop,footprint} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {produce,gift,tin} from './north-unjong-goods.js';
import {staff} from './north-unjong-uniforms.js';
import {arrange} from './north-unjong-shift.js';

const spots=[-.648,.614];
export function tasting({T,scene,site,collider,x,z}){
  const angle=site.angle-90,a=angle*Math.PI/180,y=site.y;
  const table={x,z,y,angle},co=Math.cos(a),si=Math.sin(a);
  const bounds=[footprint(table,1.642,.239,1.399,1.14)];
  for(const u of spots){
    bounds.push(footprint({x:x+co*u,z:z+si*u,y,angle},.323,-.234,.263,1.682));
  }
  let shown=false,closed=false,last=-Infinity,display,team,pose,still;
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function attach(mesh){
    mesh.position.set(x,y,z);mesh.rotation.y=-a;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.visible=false;mesh.receiveShadow=mesh.castShadow=true;
    scene.add(mesh);
  }
  function* build(){
    const goods=workshop(T);
    yield* produce(goods);
    const g=goods.finish();
    display=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaHash:true}));
    display.name='KP Unjong folding table';
    attach(display);
    yield;
    const k=workshop(T),parts=[],part=(name,p)=>parts.push([name,p,k.count]);
    for(let i=0;i<spots.length;i++){
      yield* staff(k,part,i,spots[i]);
      yield;
    }
    part('case',[0,0,0]);
    gift(k,0,-.055,0,.288,.118,.11,0xe9cea2,0x9f322e);
    part('drink',[0,0,0]);
    tin(k,0,-.075,0,0x3f896a);
    team=skinned(T,k,parts,null,'KP Unjong shop attendants',new T.Vector3(0,.823,.091),1.57);
    pose=arrange(T,team,spots);
    attach(team.mesh);
  }
  const task=build();
  function prepare(){
    if(globalThis.__koopWork)return globalThis.__koopWork.run(task);
    while(!task.next().done){ /* previews and checks */ }
  }
  const ready=prepare();
  function change(on){
    if(on)collider?.addExtra(bounds);
    else collider?.removeExtra(bounds);
    display.visible=team.mesh.visible=shown=on;
    last=-Infinity;
  }
  function frame(now,pos,hour){
    if(!team||closed)return;
    const g=globalThis.__game,wx=g?.weather,mode=wx?.mode;
    const t=hour??g?.clockH?.()??12,dx=pos.x-x,dz=pos.z-z,d=dx*dx+dz*dz;
    const radius=(g?.mobile?.lowSpecActive?34:54)+(shown?8:0);
    if(d>radius*radius||t<8.25||t>=18||wx?.feelsC<12||mode==='snow'||mode==='rain'||mode==='storm'){
      if(shown)change(false);
      return;
    }
    if(!shown){
      // Travel and weather changes can put the player on the pitch.
      const u=dx*co+dz*si,v=dz*co-dx*si;
      if(Math.abs(u)<2.66&&v> -1.3&&v<2.47)return;
      change(true);
    }
    const freeze=!!quiet?.matches;
    if(last!==-Infinity&&still===freeze&&(freeze||now-last<(d>361?148:39)))return;
    still=freeze;last=now;
    pose(freeze?2.61:(now*.001)%11);
  }
  return {ready,frame,dispose(){
    if(closed)return;
    closed=true;task.return();
    if(shown)change(false);
    for(const mesh of [display,team?.mesh]){
      if(!mesh)continue;
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.skeleton?.dispose();mesh.geometry.dispose();mesh.material.dispose();
    }
    team=display=pose=null;
  }};
}

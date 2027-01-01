// The article locates the keeper in Hwangju, without a field address.
// This reconstruction sits back from the road by a mapped farmyard.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {skinned,contacts} from './north-pedestrian.js';
import {sheets,white} from './north-hwangju-wax.js';
import {shelter,growth} from './north-hwangju-canopy.js';
import {boxes,shutters,bay,smoker} from './north-hwangju-boxes.js';
import {keeper,careful} from './north-hwangju-keeper.js';
import {colony,flight} from './north-hwangju-flight.js';

export function createScenery({T,scene,terrain,sites:[site],collider}){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const fixed=[],person=[];
  const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  let shade,shadeCut;
  let task,mesh,map,cut,leaf,pose,joints,park=-Infinity,lift;
  let closing=false,show=false,still,open=false,today,read;
  function block(list,u,v,w,d,height,turn=0){
    const [a,b]=at(u,v);
    list.push(footprint({x:a,z:b,y:y+land(u,v),angle:angle+turn},w,-d,d,height));
  }
  let land;
  function* make(){
    const k=workshop(T,128,white);
    map=yield* sheets(T);
    const parts=[['row',[0,0,0],0]];
    const spots=[];
    function solid(u,v,w,d,height,turn=0){
      block(fixed,u,v,w,d,height,turn);
      if(height<1)spots.push([u,v,.542,.6,228]);
      else spots.push([u,v,.591,.685,223],[u,v,1.34,1.37,105]);
    }
    const knots=yield* shelter(k,land,solid);
    const {first,ports,stack}=yield* boxes(k,land,solid);
    lift=on=>joints.lid.position.fromArray(on?stack:first);
    shutters(k,parts,first);
    const bare=k.count;
    k.place(0,0,0,0);
    parts.push(['leaves',[0,0,0],k.count]);
    yield* growth(k,land,knots);
    const end=k.count,h=land(0,bay),feet={};
    for(const side of [-1,1])feet[side]=land(side*.147,bay+side*.046)-h;
    smoker(k,parts,ports[9]);
    yield* keeper(k,parts,0,h,bay,feet);
    const group=yield* colony(k,parts,ports);
    block(person,0,bay+.168,.298,.38,1.79);
    yield;
    const rig=skinned(T,k,parts,map,'KP Hwangju apiary',new T.Vector3(0,4,-1),13.3);
    mesh=rig.mesh;joints=rig.joints;
    const hold=careful(T,joints,0,h,bay),fly=flight(joints,group);
    pose=now=>{hold(now);fly(now);rig.root.updateMatrixWorld(true);};
    cut=mesh.geometry.index.array.indexOf(bare);leaf=mesh.geometry.index.array.indexOf(end);
    mesh.geometry.setDrawRange(0,cut);
    mesh.position.set(x,y,z);
    mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    // A soft patch under each object, even without a shadow map.
    shadeCut=spots.length*36;
    for(const side of [-1,1])spots.push([side*.146,bay+.047*side+.061,.17,.273,199]);
    const contact=contacts(T,mesh,spots.length,'KP Hwangju ground shade');
    contact.begin(.856);
    for(const patch of spots)contact.patch(land,0,...patch);
    contact.finish();
    shade=mesh.children[0];
    shade.frustumCulled=true;
    shade.geometry.setDrawRange(0,shadeCut);
    scene.add(mesh);
    collider?.addExtra(fixed);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(closing)return;
    const height=plotHeight(tx,tz,tile);
    land=(u,v)=>height(x+u*c-v*s,z+u*s+v*c)-y;
    task=make();
    if(globalThis.__koopWork)return globalThis.__koopWork.run(task);
    while(!task.next().done){ /* previews */ }
  });
  function watch(season){
    if(closing||!season)return;
    const now=Date.now(),day=Math.floor((now+32400000)/86400000);
    if(day===today&&season===read)return;
    today=day;read=season;
    const key=season(now,38.702,y).k;
    open=key==='summer'||key==='spring'||key==='autumn';
  }
  function change(on){
    if(on)collider?.addExtra(person);
    else collider?.removeExtra(person);
    show=on;park=-Infinity;
    lift(on);
    shade.geometry.setDrawRange(0,on?shade.geometry.index.count:shadeCut);
    mesh.geometry.setDrawRange(0,on?mesh.geometry.index.count:open?leaf:cut);
    pose(0);
  }
  function frame(now,pos,hour){
    if(!mesh||closing)return;
    const g=globalThis.__game,wx=g?.weather,mode=wx?.mode;
    const t=hour??g?.clockH?.()??12,a=pos.x-x,b=pos.z-z,d=a*a+b*b;
    const radius=(g?.mobile?.lowSpecActive?20:37)+(show?6:0);
    if(!open||t<8.5||t>=17||wx?.feelsC<13||mode==='rain'||mode==='storm'||
      mode==='snow'||d>radius*radius){
      if(show)change(false);
      else{
        const limit=open?leaf:cut;
        if(mesh.geometry.drawRange.count!==limit)mesh.geometry.setDrawRange(0,limit);
      }
      return;
    }
    if(!show){
      // Do not place a solid figure around a player in the working bay.
      if(Math.abs(a*c+b*s)<.9&&Math.abs(b*c-a*s-bay-.168)<1.02)return;
      change(true);
    }
    const freeze=!!quiet?.matches;
    if(park!==-Infinity&&still===freeze&&(freeze||now-park<(d>144?145:36)))return;
    pose(freeze?0:now);still=freeze;park=now;
  }
  return {ready,watch,frame,dispose(){
    if(closing)return;
    closing=true;task?.return();
    if(show)collider?.removeExtra(person);
    if(mesh){
      collider?.removeExtra(fixed);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      globalThis.__koopRest?.discard?.(shade.geometry);
      shade.geometry.dispose();shade.material.dispose();
      mesh.geometry.dispose();mesh.material.dispose();
      mesh.skeleton.dispose();mesh.dispose?.();
    }
    map?.dispose();
    shade=mesh=task=map=joints=pose=land=lift=null;
  }};
}

import {footprint,plotHeight} from './north-display-kit.js';
import {fieldKit,print,paint,heap,cloth,randomSource} from './north-taehongdan-paint.js';
import {turning,potatoRows} from './north-taehongdan-rows.js';
import {potato,gather,picker} from './north-taehongdan-hand.js';
import {tractor,digger,lorry} from './north-taehongdan-machines.js';

import { delivery } from './north-taehongdan-delivery.js';

const {PI,cos,sin,floor}=Math;
const cane=0x9b8662;
const bags=[
  [2.014,1.206],[2.384,1.656],[2.093,2.21],
  [2.364,5.6],[1.792,5.769],[-1.946,8.257],[-2.319,8.593],
  [.414,9.96],[-.093,10.12],[1.895,12.25],
];
function sack(kit,x,y,z,rand,open){
  const n=7,phase=rand()*2;
  const ring=(level,r,tilt,a=.029)=>Array.from({length:n},(_,j)=>{
    const t=phase-j*2*PI/n,w=r*(.92+.134*rand());
    return [x+w*cos(t)+tilt,y+level+rand()*a,z+w*sin(t)];
  });
  const lean=rand()*.084-.042;
  const rows=[ring(.007,.181,0),ring(.139,.238,0),ring(.413,.244,lean),
    ring(.528,.197,lean*1.57),ring(open ? .605 : .619,open ? .208 : .078,lean*2,.044)];
  if(!open)rows.push(ring(.668,.065,lean*2,.015),ring(.725,.107,lean*2,.057));
  const top=rows.at(-1);
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const tint=[0xf6fbf5,0xfaf7ed,0xe8e7dc,0xeae6db][(j+1)%4];
    for(let r=1;r<rows.length;r++){
      const a=rows[r-1],b=rows[r];
      const rope=r===5;
      kit.face(a[j],a[k],b[k],b[j],rope?cane:tint,rope?null:cloth,r===1 ? .67 : .858);
    }
    if(!open)kit.face([x+2*lean,y+.693,z],top[j],top[k],null,tint);
  }
  if(open){
    const p=(u,v)=>[x+lean*2+u,y+.613,z+v];
    kit.face(p(-.148,-.147),p(-.148,.148),p(.148,.147),p(.148,-.148),0xe6d2ac,heap);
    for(let j=0;j<5;j++){
      const t=j*PI*.4;
      potato(kit,x+lean*2+.092*cos(t),y+.62,z+.085*sin(t),.065,t,0xc99760);
    }
  }
}

function* harvest(kit,ground){
  const rand=randomSource(5326);
  for(const [i,[u,v]] of bags.entries()){
    print(kit,ground,u,v,.342,.333);
    sack(kit,u,ground(u,v),v,rand,i===0||i===6);
    yield;
  }
  for(let j=0;j<23;j++){
    const x=1.621+rand()*.973,z=2.926+rand()*1.77,y=ground(x,z);
    if((x-picker[0])**2+(z-picker[1])**2<.327)continue;
    const r=.036+.041*rand();
    potato(kit,x,y+.022+.708*r,z,r,rand()*2,j%3===0?0xc49861:0xd7a570);
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const tractorBoxes=[],harvestBoxes=[],worker=[];
  let field,hand,pose,loader,map,gone=false,job,crest,engine,tracks;
  let parked=false,busy=false,last,stamp,bloom,harvesting;
  function* make(ground){
    // A single range draws the field alone in the cold, the tractor
    // and flowers in summer, or the lorry, digger and cleared beds.
    const kit=fieldKit(T),frames=[];
    const mount=digger(kit,ground,frames);
    yield;
    const load=lorry(kit,ground,frames,heap);
    yield;
    yield* harvest(kit,ground);
    for(const sign of [-1,1]){
      print(kit,ground,sign*.993,4.181,.31,.45,.069);
      for(const v of [.837,4.364])print(kit,ground,-4.32+sign*.917,v,.312,.489,.056);
    }
    const bonnet=kit.count;
    tractor(kit,ground,frames);
    yield;
    for(const sign of [-1,1]){
      print(kit,ground,sign*.836,1.01,.361,.655,.056);
      print(kit,ground,sign*.804,-1.425,.298,.456,.056);
    }
    const dirt=kit.count;
    turning(kit,ground);
    const leaves=yield* potatoRows(kit,ground);
    yield;
    const g=kit.finish();
    const ids=g.index.array;
    crest=ids.indexOf(leaves);
    engine=ids.indexOf(bonnet);
    tracks=ids.indexOf(dirt);
    yield;
    for(const apply of frames){apply(g);yield;}
    g.computeBoundingBox();g.computeBoundingSphere();
    const bounds=(list,u,v,w,d,h)=>{
      const [x,z]=at(u,v);
      list.push(footprint({x,z,y:y+ground(u,v),angle},w,-d,d,h));
    };
    bounds(tractorBoxes,0,-1.289,.971,.996,1.635);
    bounds(tractorBoxes,0,.856,1.091,1.036,3.029);
    bounds(harvestBoxes,0,2.389,.412,.583,.812);
    bounds(harvestBoxes,0,3.801,1.152,1.151,1.29);
    bounds(harvestBoxes,-4.32,.655,1.084,.87,2.637);
    bounds(harvestBoxes,-4.32,3.655,1.14,2.139,2.106);
    for(const [u,v] of bags)bounds(harvestBoxes,u,v,.205,.203,.718);
    bounds(worker,picker[0]-.044,picker[1]-.374,.339,.585,1.168);
    yield;
    map=yield* paint(T);
    const crop=yield* gather(T,map,ground);
    hand=crop.mesh;pose=crop.pose;
    const mat=hand.material;
    mat.alphaHash=false;mat.alphaTest=.343;mat.side=T.FrontSide;
    g.setDrawRange(tracks,crest-tracks);
    field=new T.Mesh(g,mat);
    field.name='KP Taehongdan rows';
    hand.visible=false;
    for(const obj of [field,hand]){
      obj.position.set(x,y,z);obj.rotation.y=-r;
      obj.receiveShadow=obj.castShadow=true;
      obj.updateMatrix();obj.matrixAutoUpdate=false;
      scene.add(obj);
    }
    loader=delivery(T,field,mount,load);
  }
  const ready=terrain(165,-494).then(data=>{
    if(gone)return;
    const h=plotHeight(165,-494,data);
    job=make((u,v)=>h(...at(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });

  // A season change can occur with the player on a wheel track.
  // Leave that piece out until there is room for it and its collider.
  function watch(read,hour,pos,now=performance.now()){
    if(!field)return;
    const ms=Date.now(),day=floor((ms+32400000)/86400000);
    if(read!==last||day!==stamp){
      stamp=day;last=read;
      const k=read?.(ms,42.013,y)?.k;
      bloom=k==='summer';harvesting=k==='autumn';
      if(!harvesting&&busy){
        collider?.removeExtra(harvestBoxes);busy=false;
      }
      if(!bloom&&!harvesting&&parked){
        collider?.removeExtra(tractorBoxes);parked=false;
      }
    }
    if((bloom||harvesting)&&!parked&&clear(tractorBoxes,pos)){
      collider?.addExtra(tractorBoxes);parked=true;
    }
    if(harvesting&&parked&&!busy&&clear(harvestBoxes,pos)){
      collider?.addExtra(harvestBoxes);busy=true;
    }
    const g=field.geometry,start=busy?0:parked?engine:tracks;
    const end=bloom?g.index.count:crest;
    if(g.drawRange.start!==start||g.drawRange.count!==end-start)g.setDrawRange(start,end-start);
    const game=globalThis.__game;
    const time=hour??game?.clockH?.()??12,weather=game?.weather?.mode;
    const working=busy&&time>=7&&time<18&&weather!=='rain'&&weather!=='storm'&&weather!=='snow';
    if(working&&!hand.visible&&clear(worker,pos)){
      collider?.addExtra(worker);hand.visible=true;
    }else if(!working&&hand.visible){
      collider?.removeExtra(worker);hand.visible=false;
    }
    const d2=pos?(pos.x-x)**2+(pos.z-z)**2:0;
    if(hand.visible)pose(now,d2>48**2);
    loader.watch(busy,working,d2,now);
  }
  function clear(boxes,pos){
    return !pos||!boxes.some(b=>pos.x>b.x0-.45&&pos.x<b.x1+.45&&
      pos.z>b.z0-.45&&pos.z<b.z1+.45);
  }
  // Scenery checks are spaced 160 ms apart. Use the vehicle clock
  // between them for the hand and the moving belt, only up close.
  function frame(now,pos){
    if(!busy||!field)return;
    const d2=pos?(pos.x-x)**2+(pos.z-z)**2:0;
    if(d2>54**2)return;
    if(hand.visible)pose(now,d2>48**2);
    loader.frame(now);
  }
  return {ready,watch,frame,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(parked)collider?.removeExtra(tractorBoxes);
    if(busy)collider?.removeExtra(harvestBoxes);
    if(hand?.visible)collider?.removeExtra(worker);
    loader?.dispose();loader=null;
    if(field){
      for(const obj of [field,hand]){
        scene.remove(obj);
        globalThis.__koopRest?.discard?.(obj.geometry);
        obj.geometry.dispose();
      }
      hand.skeleton.dispose();
      field.material.dispose();
    }
    map?.dispose();
    job=field=hand=map=pose=null;
  }};
}

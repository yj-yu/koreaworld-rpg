// The pin is on the work tank. The approach stays open and follows
// the relief under the player. The plots are in one draw in all seasons.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {paint,white} from './north-samjigang-paint.js';
import {rice} from './north-samjigang-beds.js';
import {trailer} from './north-samjigang-trailer.js';
import {sorting} from './north-samjigang-scoop.js';
import {basin,pool} from './north-samjigang-tank.js';

const {cos,sin,PI,floor,min}=Math;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const boxes=[],worker=[];
  let field,hand,pose,gone=false,job,map,bounds,straw,first;
  let last,stamp,season,working=false;
  function* make(ground){
    const kit=workshop(T,256,white);
    function block(u,v,w,d,h,turn=0,n=0,list=boxes){
      const [x,z]=at(u,v);
      const b=footprint({x,z,y:y+ground(u,v),angle:angle+turn},w,-d,d,h);
      if(n){
        b.pts=[];
        for(let i=0;i<n;i++){
          const t=i*2*PI/n;
          b.pts.push(x+w*cos(t),z+d*sin(t));
        }
      }
      list.push(b);
    }
    function* outlet(wet){
      if(wet)yield* pool(kit,ground);
      else{
        yield* basin(kit,ground,block);
        yield* trailer(kit,ground,block);
      }
    }
    const cuts=yield* rice(kit,ground,outlet);
    const g=kit.finish();
    bounds=cuts.map(i=>g.index.array.indexOf(i));
    yield;
    const packed=yield* parkMesh(T,g,cuts[3]);
    const {mesh}=packed;
    first=packed.first*3;
    straw=g.attributes.color.array.slice(first,first+3*(cuts[4]-cuts[3]));
    yield;
    map=yield* paint(T);
    const mat=mesh.material;
    mat.map=map;mat.alphaTest=.334;
    const stock=yield* sorting(T,map,ground,block,worker);
    hand=stock.mesh;pose=stock.pose;
    hand.material.dispose();hand.material=mat;
    hand.geometry.deleteAttribute('normal');
    hand.visible=false;
    field=mesh;field.name='KP Samjigang paddies';
    g.setDrawRange(0,bounds[1]);
    for(const obj of [field,hand]){
      obj.position.set(x,y,z);obj.rotation.y=-r;
      obj.receiveShadow=obj.castShadow=true;
      obj.updateMatrix();obj.matrixAutoUpdate=false;
      scene.add(obj);
    }
    collider?.addExtra(boxes);
  }
  const ready=terrain(-115,-95).then(data=>{
    if(gone)return;
    const h=plotHeight(-115,-95,data);
    job=make((u,v)=>h(...at(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });

  function turn(k){
    const g=field.geometry,[bank,flood,leaf,,grain]=bounds;
    const start=k==='bare'?0:bank;
    const end=k==='bare'?flood:k==='spring'?leaf:k==='autumn'?g.index.count:grain;
    g.setDrawRange(start,end-start);
    if((k==='autumn')!==(season==='autumn')){
      const buf=g.attributes.color;
      buf.array.set(straw,first);
      if(k==='autumn')for(let i=first;i<first+straw.length;i+=3){
        buf.array[i]=min(255,buf.array[i]*1.36);
        buf.array[i+1]*=.663;
        buf.array[i+2]*=.493;
      }
      buf.needsUpdate=true;
    }
    season=k;
  }
  function watch(read,hour,pos,now=performance.now()){
    if(!field)return;
    const ms=Date.now(),day=floor((ms+32400000)/86400000);
    if(read!==last||day!==stamp){
      last=read;stamp=day;
      const k=read?.(ms,site.lat,y)?.k??'bare';
      if(k!==season)turn(k);
    }
    hand.visible=season==='summer'||season==='autumn';
    const game=globalThis.__game;
    const time=hour??game?.clockH?.()??12,weather=game?.weather?.mode;
    const open=hand.visible&&time>=7&&time<18&&weather!=='rain'&&weather!=='storm'&&weather!=='snow';
    if(open&&!working&&!worker.some(b=>pos&&pos.x>b.x0-.45&&pos.x<b.x1+.45&&
        pos.z>b.z0-.45&&pos.z<b.z1+.45)){
      collider?.addExtra(worker);
      working=true;
    }else if(!open&&working){
      collider?.removeExtra(worker);
      working=false;
    }
    if(hand.visible)pose(now,pos&&(pos.x-x)**2+(pos.z-z)**2>65**2,working);
  }
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(field){
      collider?.removeExtra(boxes);
      if(working)collider?.removeExtra(worker);
      scene.remove(field,hand);
      globalThis.__koopRest?.discard?.(hand.geometry);
      hand.geometry.dispose();hand.skeleton.dispose();
      globalThis.__koopRest?.discard?.(field.geometry);
      field.geometry.dispose();field.material.dispose();
    }
    map?.dispose();
    field=hand=pose=map=job=straw=null;
  }};
}

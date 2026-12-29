import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {print,blank} from './north-sindo-paint.js';
import {yard} from './north-sindo-yard.js';
import {stacks,earth} from './north-sindo-stacks.js';
import {stands,towpath} from './north-sindo-stands.js';
import {layAprons} from './north-sindo-aprons.js';
import {canal} from './north-sindo-canal.js';

const {sin,cos,PI}=Math;
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,r=angle*PI/180,c=cos(r),s=sin(r);
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const fixed=[],winter=[];
  const occupied=(p,b)=>p.x>b.x0-.45&&p.x<b.x1+.45&&p.z>b.z0-.45&&p.z<b.z1+.45;
  let slope;
  const surface={x0:x-16,x1:x+16,z0:z-13,z1:z+13,floor(X,Z){
    if(!field)return;
    const u=X-x,v=Z-z;
    const h=slope(c*u+s*v,c*v-s*u);
    if(h!=null)return y+h;
  }};
  let field,map,job,gone=false;
  let tips,bed;
  let color,first,start,end,flower,season,last,stamp;
  function* make(ground){
    const kit=workshop(T,256,blank);
    function block(u,v,w,d,h,turn=0,list=fixed){
      const [x,z]=at(u,v);
      list.push(footprint({x,z,angle:angle+turn,y:y+ground(u,v)},w,-d,d,h));
    }
    yield* stacks(kit,ground,block,winter);
    const storedCut=kit.count;
    yield* canal(kit,ground,block);
    slope=layAprons(kit,ground);
    yield* yard(kit,ground,block);
    yield* earth(kit,ground);
    const leaves=kit.count;
    yield* towpath(kit,ground);
    const [standing,tassels]=yield* stands(kit,ground);
    const g=kit.finish();
    const indices=g.index.array;
    start=indices.indexOf(storedCut);
    end=indices.indexOf(standing);
    flower=indices.indexOf(tassels);
    yield;
    const packed=yield* parkMesh(T,g,leaves);
    const {mesh}=packed;
    first=packed.first*3;
    color=g.attributes.color.array.slice(first,first+(tassels-leaves)*3);
    // Only the cultivated strip springs back after the harvest. In
    // this part of the packed mesh each clump is one unshared quad.
    bed=indices[end]*3;
    tips=g.attributes.position.array.slice(bed,indices[flower]*3);
    g.setDrawRange(start,flower-start);
    map=yield* print(T);
    field=mesh;field.name='KP Sindo reeds';
    field.material.map=map;field.material.alphaTest=.336;
    field.position.set(x,y,z);field.rotation.y=-r;
    field.receiveShadow=field.castShadow=true;
    field.updateMatrix();field.matrixAutoUpdate=false;
    scene.add(field);collider?.addExtra(fixed);
  }
  const ready=terrain(-243,-251).then(data=>{
    if(gone)return;
    const h=plotHeight(-243,-251,data);
    job=make((u,v)=>h(...at(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  let stored=false,cut=false;
  function watch(read,hour,pos){
    if(!field)return;
    const ms=Date.now(),day=Math.floor((ms+32400000)/86400000);
    if(read!==last||day!==stamp){
      last=read;stamp=day;
      const next=read?.(ms,site.lat,y)??{k:'bare'};
      const k=next.k;
      cut=k==='bare'||(k==='autumn'&&next.a===1);
      if(season!==k){
        const buf=field.geometry.attributes.color;
        buf.array.set(color,first);
        if(k!=='summer'){
          const bare=k==='bare',warm=k==='autumn';
          for(let i=first;i<first+color.length;i+=3){
            const g=buf.array[i+1];
            buf.array[i]=Math.min(255,g*(bare?1.154:warm?1.307:.773));
            buf.array[i+1]=Math.min(255,g*(bare ? .88:warm ? .961:1.329));
            buf.array[i+2]=g*(bare ? .463:warm ? .257:.319);
          }
        }
        buf.needsUpdate=true;
        if(k==='spring'||season==='spring'){
          const p=field.geometry.attributes.position;
          p.array.set(tips,bed);
          if(k==='spring')for(let i=0;i<tips.length;i+=12){
            for(let j=0;j<6;j++){
              // Pair each tip with its own root across the quad.
              const a=tips[i+(j+3)%6],b=tips[i+j+6];
              p.array[bed+i+j+6]=Math.round(a+.227*(b-a));
            }
          }
          p.needsUpdate=true;
        }
        season=k;
      }
    }
    if(cut&&!stored&&(!pos||!winter.some(b=>occupied(pos,b)))){
      collider?.addExtra(winter);stored=true;
    }else if(!cut&&stored){
      collider?.removeExtra(winter);stored=false;
    }
    const g=field.geometry,a=stored?0:start;
    const b=stored?end:season==='autumn'?g.index.count:flower;
    if(g.drawRange.start!==a||g.drawRange.count!==b-a)g.setDrawRange(a,b-a);
  }
  return {ready,watch,surface,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(field){
      if(stored)collider?.removeExtra(winter);
      scene.remove(field);collider?.removeExtra(fixed);
      globalThis.__koopRest?.discard?.(field.geometry);
      field.geometry.dispose();field.material.dispose();
    }
    map?.dispose();slope=tips=color=map=field=job=null;
  }};
}

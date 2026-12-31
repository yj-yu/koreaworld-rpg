import {uphill} from './north-pegae-grove.js';
import {courses} from './north-pegae-stone.js';
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {lodges} from './north-pegae-parcels.js';
import {chalet} from './north-pegae-chalet.js';
import {lodge} from './north-pegae-lodge.js';
import {porch} from './north-pegae-porch.js';

// Only the upper slope streets need this fine joinery. From the lower
// wheel the sloping roofs and the window lights are already in the tile.
export function createScenery({T,scene,collider,terrain,sites:[{base}]}){
  const {x,y,z,angle}=base,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const place=(u,h,v,b=0)=>({x:x+c*u-s*v,y:y+h,z:z+s*u+c*v,angle:angle+b});
  const bounds=[],treads=[];
  const block=(u,h,v,w,d,H,b)=>bounds.push(footprint(place(u,h,v,b),w*.5,-d*.5,d*.5,H));
  const tread=(...row)=>treads.push(row);
  let object,job,dead=false;
  const surface={...footprint(place(-798,197,9),61,-62,59,21),
    floor(X,Z){
      if(!object)return;
      const U=c*(X-x)+s*(Z-z),V=c*(Z-z)-s*(X-x);
      for(const [l,b,C,S,back,front,h,width=1.461]of treads){
        const p=(V-b)*C-(U-l)*S;
        if(p>=back&&p<=front&&Math.abs((U-l)*C+(V-b)*S)<width)return y+h;
      }
    }
  };
  function* build(tile){
    const sample=plotHeight(116,-471,tile);
    const ground=(u,v)=>sample(x+c*u-s*v,z+s*u+c*v)-y;
    const k=workshop(T);
    const trim={
      block(x,h,z,w,H,d,col){k.box(x,h+H*.5,z,w,H,d,col);},
      face([a,b,c,d],col){k.face(a,b,c,d,col);}
    };
    for(const [i,row]of lodges.entries()){
      const [u,v,b,w,d,h,door,tone]=row;
      k.place(u,h,v,b);
      if(i===0)chalet(null,trim,w,d,tone);
      else lodge(null,trim,w,d,tone,i,door);
      porch(k,i,row,ground,block,tread);
      courses(k,row,i,ground);
      yield;
    }
    yield* uphill(k,ground,block);
    const g=k.finish();
    g.translate(798,-203,-9);
    const {mesh}=yield* parkMesh(T,g);
    g.deleteAttribute('uv');
    object=mesh;
    const origin=place(-798,203,9);
    mesh.position.set(origin.x,origin.y,origin.z);
    mesh.rotation.y=-r;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Pegaebong upper porches';
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);collider?.addExtra(bounds);
  }
  const ready=terrain(116,-471).then(tile=>{
    if(dead)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  return {ready,surface,dispose(){
    if(dead)return;
    dead=true;job?.return();
    if(object){
      scene.remove(object);collider?.removeExtra(bounds);
      globalThis.__koopRest?.discard?.(object.geometry);
      object.geometry.dispose();object.material.dispose();
    }
    object=job=null;bounds.length=treads.length=0;
  }};
}

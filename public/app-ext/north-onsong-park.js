import {workshop,plotHeight,footprint} from './north-display-kit.js';
import {roadKit,roads} from './north-onsong-circuit.js';
import {paint,paper} from './north-onsong-letters.js';
import {arch} from './north-onsong-wheel.js';
import {lessons} from './north-onsong-lessons.js';
import {bays,lesson} from './north-onsong-drive.js';
import {grounds} from './north-onsong-grounds.js';
import {island} from './north-onsong-island.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),bounds=[];
  let removed=false,mesh,kart;
  const ready=terrain(tx,tz).then(tile=>{
    if(removed)return;
    const at=plotHeight(tx,tz,tile);
    const ground=(u,v)=>at(x+c*u-s*v,z+s*u+c*v)-y;
    function block(u,v,w,d,h,n=0){
      const ref={x:x+c*u-s*v,z:z+s*u+c*v,angle,y:y+ground(u,v)};
      const b=footprint(ref,w,-d,d,h);
      if(n){
        b.pts=[];
        for(let i=0;i<n;i++){
          const a=r+i*2*Math.PI/n;
          b.pts.push(ref.x+w*Math.cos(a),ref.z+d*Math.sin(a));
        }
      }
      bounds.push(b);
    }
    const k=roadKit(workshop(T,128,paper),ground);
    roads(k);arch(k,block);lessons(k,block);island(k,block);
    grounds(k,block);bays(k,block);
    kart=lesson(T,site,ground,collider);
    const material=new T.MeshStandardMaterial({map:paint(T),vertexColors:true,roughness:.84});
    mesh=new T.Mesh(k.finish(),material);
    mesh.name='KP practice streets';
    mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    collider?.addExtra(bounds);scene.add(mesh);scene.add(kart.mesh);
  });
  return {ready,frame(ms,pos,light){
    kart?.frame(ms,pos,globalThis.__game?.clockH?.()??light??12);
  },dispose(){
    if(removed)return;
    removed=true;
    if(!mesh)return;
    collider?.removeExtra(bounds);
    mesh.removeFromParent();mesh.geometry.dispose();
    mesh.material.map?.dispose();mesh.material.dispose();
    mesh=null;kart.dispose();kart=null;
  }};
}

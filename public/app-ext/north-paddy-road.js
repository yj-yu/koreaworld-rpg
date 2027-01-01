import { footprint,plotHeight } from './north-display-kit.js';
import { tractor } from './north-paddy-tractor.js';

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,y,angle}=site,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  let removed=false,mesh;
  const bounds=[
    footprint(site,1.116,-1.774,.118,2.49),
    footprint(site,.838,.113,1.837,1.869),
    footprint(site,1.249,-2.86,-1.765,1.014)
  ];
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const ready=terrain(tx,tz).then(tile=>{
    if(removed)return;
    const at=plotHeight(tx,tz,tile);
    const ground=(u,v)=>at(x+c*u-s*v,z+s*u+c*v)-y;
    mesh=tractor(T,ground);
    mesh.position.set(x,y,z);mesh.rotation.y=-r;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    collider?.addExtra(bounds);scene.add(mesh);
  });
  return {ready,dispose(){
    if(removed)return;
    removed=true;
    if(!mesh)return;
    collider?.removeExtra(bounds);
    mesh.removeFromParent();mesh.geometry.dispose();
    mesh.material.map?.dispose();mesh.material.dispose();
    mesh=null;
  }};
}

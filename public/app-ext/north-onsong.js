import { cable } from './north-onsong-cable.js';
import { footprint } from './north-display-kit.js';
import { lamps } from './north-onsong-row.js';
import { lantern } from './north-onsong-post.js';
import { paint } from './north-onsong-paint.js';

// At most 60 heads inside any 462 m disc. The 32 m overlap keeps
// the same points under foot while the player changes direction.
export function createScenery({T,scene,collider}){
  const m=new T.InstancedMesh(lantern(T),paint(T),60);
  m.name='KP Onsong lamps';
  m.castShadow=true;m.receiveShadow=true;
  m.count=0;m.visible=false;
  const feed=cable(T);
  // Local metres keep the wire on its insulator even at z near -598000.
  const X=268000,Z=-598000;
  m.position.set(X,0,Z);feed.position.copy(m.position);
  scene.add(m,feed);
  const local=lamps.map(([east,south,level,bearing,end])=>{
    const u=266000+east*.1,v=-598000+south*.1,a=bearing*Math.PI/1800,cs=Math.cos(a),sn=Math.sin(a);
    return {u,v,cs,sn,a,y:level*.01,end,x:u-.194*cs,z:v-.194*sn};
  });
  const matrix=new T.Matrix4(),bounds=[];
  let px=Infinity,pz=Infinity,closed=false;
  function place(x,z){
    if(bounds.length)collider?.removeExtra(bounds);
    bounds.length=0;
    px=x;pz=z;
    let n=0,w=0;
    for(const {u,v,a,y,cs,sn,x:ax,z:az,end} of local){
      const d=(u-x)**2+(v-z)**2;
      if(d>462**2)continue;
      // The lamp map reads the centres of the bulbs straight from this mesh.
      matrix.makeRotationY(-a);
      matrix.setPosition(u-X+2.29*cs,y+8.32,v-Z+2.29*sn);
      m.setMatrixAt(n++,matrix);
      if(d<104**2)bounds.push(footprint({x:u,y,z:v,angle:0},.168,-.168,.168,7.2));
      if(end===undefined)continue;
      const b=local[end];
      if((b.u-x)**2+(b.v-z)**2>462**2)continue;
      const dx=b.x-ax,dz=b.z-az,len=Math.hypot(dx,dz);
      matrix.set(dx,0,-dz/len,ax-X, b.y-y,.15+len*.0064,0,y+6.696, dz,0,dx/len,az-Z, 0,0,0,1);
      feed.setMatrixAt(w++,matrix);
    }
    feed.visible=w>0;feed.count=w;
    feed.instanceMatrix.needsUpdate=true;
    if(w)feed.computeBoundingSphere();
    if(bounds.length)collider?.addExtra(bounds);
    m.visible=n>0;
    m.count=n;
    m.instanceMatrix.needsUpdate=true;
    if(n)m.computeBoundingSphere();
  }
  return {watch(hour,pos){
    if(closed||!pos)return;
    if((pos.x-px)**2+(pos.z-pz)**2>32**2)place(pos.x,pos.z);
    const glow=globalThis.__game?.streetlights?.glow;
    m.material.emissiveIntensity=1.45*(glow??Math.max(0,Math.min(1,Math.abs(hour-12)-5.8)));
  },dispose(){
    if(closed)return;
    closed=true;
    if(bounds.length)collider?.removeExtra(bounds);
    feed.removeFromParent();feed.dispose();feed.material.dispose();feed.geometry.dispose();
    m.removeFromParent();
    m.dispose();m.geometry.dispose();
    m.material.map.dispose();m.material.emissiveMap.dispose();m.material.dispose();
  }};
}

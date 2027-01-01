import {stairs} from './north-foreshore-landing.js';
import {workshop} from './north-display-kit.js';
import {boat} from './north-foreshore-dory.js';
import {net} from './north-foreshore-floats.js';
import {shore,sand} from './north-foreshore-stones.js';
import {paint,ropeMap} from './north-foreshore-twine.js';
import {path} from './north-pegae-tube.js';

export function bank(T,panels){
  const k=workshop(T,64,paint);
  boat(k);net(k);
  // The belly sits down in compressed sand. Bilge chocks keep both
  // rails off the ground even at the swept ends.
  for(const f of [-1,1]){
    k.face([-2.289,.004,0],[2.066,.004,0],[.887,.004,f*.49],
      [-1.438,.004,.43*f],0xa88a63,null,.78);
    for(const [u,t] of [[-1.93,.21],[1.003,.25]]){
      k.box(u,.028,t*f,.204,.119,.155,0x5e4938);
    }
  }
  const end=k.count;
  shore(k,panels);stairs(k);
  for(const points of [
    [[-3.568,.793,-2.204],[-3.499,.774,-1.916],[-3.416,.813,-1.639],[-3.334,.965,-1.309]],
    [[1.201,1.143,-1.278],[1.394,.899,-1.612],[1.557,.793,-1.936],[1.721,.819,-2.221]]
  ])path(k,points,.013,0xe0ba83);
  const g=k.finish();
  const slope=Math.atan(.14180145),c=Math.cos(slope),s=Math.sin(slope);
  const p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<end;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const v=n.getY(i),w=n.getZ(i);
    p.setXYZ(i,x-1.148,sand(-1.388)+y*c-z*s,-1.388+z*c+y*s);
    n.setXYZ(i,n.getX(i),v*c-w*s,w*c+v*s);
  }
  g.computeBoundingBox();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({
    map:ropeMap(T),vertexColors:true,alphaTest:.39,side:T.DoubleSide,roughness:.85
  }));
  m.name='KP Jangdok shoal';m.castShadow=m.receiveShadow=true;
  return m;
}

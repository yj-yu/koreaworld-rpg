import { workshop } from './north-display-kit.js';
import { roadside } from './north-court-panels.js';

function align(geometry,ranges){
  const {position,normal}=geometry.attributes;
  let i=0;
  for(const [end,x,z,a,b] of ranges){
    for(;i<end;i++){
      const dh=(position.getX(i)-x)*a+(position.getZ(i)-z)*b;
      position.setY(i,position.getY(i)+dh);
      // Inverse transpose of the shear. The posts still point straight up.
      const y=normal.getY(i),u=normal.getX(i)-a*y,v=normal.getZ(i)-b*y;
      const n=Math.hypot(u,y,v);
      normal.setXYZ(i,u/n,y/n,v/n);
    }
  }
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
}

export function layer(T,scene,material,rows,near){
  const {x,y,z}=rows[0],g=workshop(T,224,[471,201,0,0]),ranges=[];
  for(const p of rows){
    const dx=p.x-x,dz=p.z-z;
    g.place(dx,p.y-y,dz,p.angle);
    roadside(g,p.w,p.style,near,(Math.imul(p.at,22695477)>>>5));
    ranges.push([g.count,dx,dz,p.c*p.rise/p.w,p.s*p.rise/p.w]);
  }
  const geometry=g.finish();
  align(geometry,ranges);
  const mesh=new T.Mesh(geometry,material);
  mesh.name=near?'KP courtyard walls':'KP courtyard walls distant';
  mesh.receiveShadow=true;
  mesh.position.set(x,y,z);
  scene.add(mesh);
  function dispose(){
    mesh.removeFromParent();
    geometry.dispose();
  }
  return {rows,dispose};
}

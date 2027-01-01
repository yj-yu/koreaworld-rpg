// The moving ranges reuse the same packed attributes, near the site only.
export function orbitParts(T,base,motion,name,lift) {
  const g=base.geometry,vertices=g.attributes.position;
  g.setDrawRange(0,motion[0].start);
  const arms=motion.map(({start,pivot,axis,period},i)=>{
    const end=motion[i+1]?.start??vertices.count;
    const geom=new T.BufferGeometry();
    for(const [k,attr] of Object.entries(g.attributes))geom.setAttribute(k,attr);
    geom.setDrawRange(start,end-start);
    const center=new T.Vector3(...pivot),unit=new T.Vector3(...axis).normalize();
    let r2=0;
    const v=new T.Vector3();
    for(let j=start;j<end;j++)r2=Math.max(r2,v.fromBufferAttribute(vertices,j).distanceToSquared(center));
    geom.boundingSphere=new T.Sphere(center,Math.sqrt(r2)+.01);
    const part=new T.Mesh(geom,base.material);
    part.castShadow=part.receiveShadow=true;
    part.name=period?name:'Kaeson tower lift';
    base.add(part);
    return {part,center,unit,period};
  });
  return (seconds=performance.now()*.001)=>{
    for(const {part,center,unit,period} of arms) {
      if(!period){part.position.y=lift(seconds)-center.y;continue;}
      part.quaternion.setFromAxisAngle(unit,(seconds%period)*Math.PI*2/period);
      part.position.copy(center).applyQuaternion(part.quaternion).negate().add(center);
    }
  };
}

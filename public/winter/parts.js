export function parts({T,scene},limit,opacity=1){
  let m;
  const f=new T.Object3D(),color=new T.Color();
  return {
    reset(){if(m)m.count=0;},
    put(x,y,z,w,h,d,yaw,tint,pitch=0){
      if(!m){
        m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
          transparent:opacity<1,opacity,depthWrite:opacity===1,roughness:opacity<1?.21:.73
        }),limit);
        m.frustumCulled=false;m.count=0;scene.add(m);
      }
      if(m.count>=limit)return;
      f.position.set(x,y,z);f.rotation.set(pitch,yaw,0,'YXZ');f.scale.set(w,h,d);
      f.updateMatrix();m.setMatrixAt(m.count,f.matrix);
      m.setColorAt(m.count++,color.set(tint));
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
    },
    dispose(){if(m){m.removeFromParent();m.material.dispose();m.geometry.dispose();m.dispose();m=null;}}
  };
}

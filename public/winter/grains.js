// One dynamic batch shared by nearby clumps, drops and windblown particles.
// World coordinates. Radii in metres. Optional yaw and tilt around local Z.
export function grains({T,scene,g}){
  const cap=g.env?.quality==='low'?192:512;
  const geo=new T.IcosahedronGeometry(1,0),mat=new T.MeshBasicMaterial();
  const mesh=new T.InstancedMesh(geo,mat,cap),o=new T.Object3D(),color=new T.Color();
  mesh.count=0;mesh.frustumCulled=false;mesh.visible=false;mesh.name='winter particles';
  scene.add(mesh);
  return {
    start(){mesh.count=0;},
    add(x,y,z,w,h,d,tint=0xe4edf2,yaw=0,tilt=0){
      if(mesh.count>=cap || !(w*h*d>0))return;
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,yaw,tilt,'YXZ');o.updateMatrix();
      mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,color.setHex(tint));
    },
    finish(){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    },
    dispose(){scene.remove(mesh);geo.dispose();mat.dispose();mesh.dispose();}
  };
}

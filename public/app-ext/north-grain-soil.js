// Soft foot, wheel and bundle contacts. All the patches follow the same
// slope as their object. Keep them inside the surveyed part of the yard.
const patches=[
  [[-.61,.931,1.024,.261,-6],[-1.146,.987,.222,.134],[-.074,.874,.222,.134],
    [1.503,.543,.468,.329],[1.327,-.571,.312,.274]],
  [[.86,.036,1.09,.706],[-1.15,.126,.845,.729],[-1.316,-.944,.197,.387,14],
    [-.581,-.84,.91,.102,8]],
  [[1.44,-.61,.399,.345],[.94,.629,.41,.392],[1.43,.629,.413,.372]]
];
export function contacts(T,scene){
  const xy=[0,0,0],ink=[10,7,4,119],idx=[];
  for(let i=0;i<10;i++){
    const a=-Math.PI*i/5,c=Math.cos(a),s=Math.sin(a);
    xy.push(.52*c,0,.52*s,c,0,s);
    ink.push(15,12,9,79,19,15,14,0);
    const l=i*2+1,r=((i+1)%10)*2+1;
    idx.push(0,l,r,l,l+1,r,r,l+1,r+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xy,3));
  geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(ink),4,true));
  geometry.setIndex(idx);
  const material=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false});
  // At most three yards within the 136 m view and five contacts each.
  const mesh=new T.InstancedMesh(geometry,material,15);
  mesh.name='KP farmyard contacts';
  const m=new T.Matrix4(),local=new T.Matrix4();
  mesh.count=0;
  scene.add(mesh);
  function fill(active){
    mesh.count=0;
    for(const {p,frame,flip} of active.values()){
      for(const [x,z,w,d,angle=0] of patches[p.kind]){
        const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
        local.set(c*w*flip,0,-s*d,x,0,1,0,.026,s*w*flip,0,c*d,z,0,0,0,1);
        m.multiplyMatrices(frame,local);
        if(!mesh.count)mesh.position.set(p.x,0,p.z);
        m.elements[12]-=mesh.position.x;
        m.elements[14]-=mesh.position.z;
        mesh.setMatrixAt(mesh.count++,m);
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
  }
  function dispose(){
    mesh.removeFromParent();
    mesh.dispose();geometry.dispose();material.dispose();
  }
  return {fill,dispose};
}

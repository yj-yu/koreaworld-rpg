export function doorsteps(c){
  const {T}=c;
  let mesh,old,t=0,steps=0,distance=0;
  const m=new T.Matrix4();
  function release(){
    if(!mesh)return;
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();mesh=null;
  }
  c.enter=(scene,layer,p)=>{
    release();steps=t=distance=0;
    if(!p||c.cover<.2)return;
    old=p.clone();
    const mat=new T.MeshBasicMaterial({color:0x394248,transparent:true,opacity:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    mesh=new T.InstancedMesh(new T.CircleGeometry(1,10),mat,20);
    mesh.layers.set(layer);mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
  };
  return {update(dt){
    if(!mesh)return;
    t+=dt;if(t>22)return release();
    mesh.material.opacity=.43*Math.min(1,(22-t)/9);
    const p=c.g.st.pos,u=p.x-old.x,v=p.z-old.z,d=Math.hypot(u,v);
    old.copy(p);
    if(steps>=10||d<.001||d>1.1)return;
    distance+=d;if(distance<.48)return;
    distance-=.48;
    const dx=u/d,dz=v/d,side=steps%2?-.094:.094,k=1-.06*steps++;
    for(const a of [-.078,.06]){
      const w=(a<0?.042:.057)*k,h=(a<0?.042:.087)*k;
      m.set(dz*w,dx*h,0,p.x+side*dz+dx*a,0,0,1,p.y+.014,-dx*w,dz*h,0,p.z-side*dx+dz*a,0,0,0,1);
      mesh.setMatrixAt(mesh.count++,m);
    }
    mesh.instanceMatrix.needsUpdate=true;
  },dispose:release};
}

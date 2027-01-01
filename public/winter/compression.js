// Approximate local wheel ruts and trodden paths, independent of stamp eviction.
export function compression(c){
  const {T,scene}=c, cells=new Map(), limit=c.g.env?.quality==='low'?384:1536;
  const history=new Map(),retained=limit*3;
  const plane=new T.CircleGeometry(.23,8);
  const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.MultiplyBlending,premultipliedAlpha:true,polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.InstancedMesh(plane,mat,limit), m=new T.Matrix4(), color=new T.Color();
  mesh.name='compressed snow';mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
  const key=(x,y,z)=>Math.floor(x/.32)+','+Math.round(y/1.5)+','+Math.floor(z/.32);
  const load=a=>Math.max(0,a.press-(c.burial-a.b)/80-(c.time-a.t)/480);
  let wait=0,pass=0;
  return {
    contact(x,y,z,dx,dz,foot,len){
      const n=foot?1:Math.ceil(len/.31);
      for(let i=0;i<n;i++){
        const t=((i+.5)/n-.5)*len,X=x+dx*t,Z=z+dz*t,k=key(X,y,Z),a=cells.get(k);
        if(!a && cells.size>=limit)cells.delete(cells.keys().next().value);
        const past=a||history.get(k);
        history.delete(k);
        const press=Math.min(1,(past?load(past):0)+(foot?.16:.22));
        cells.delete(k);cells.set(k,{x:X,y,z:Z,b:c.burial,t:c.time,press,sx:a?.sx,sz:a?.sz});
      }
    },
    sample(s,x,y,z){
      if(s.clean)return;
      const k=key(x,y,z),a=cells.get(k)||history.get(k);
      if(a){s.packed=load(a);s.snow*=1-s.packed;s.wet=Math.max(s.wet,s.packed);}
    },
    update(dt){
      if((wait-=dt)>0)return;
      wait=.2;let i=0,slot=pass++%6;
      if(history.size){
        for(const [k,a] of history){
          if(!load(a)){history.delete(k);continue;}
          if(cells.size<limit && (a.x-c.p.x)**2+(a.z-c.p.z)**2<28**2){
            history.delete(k);cells.set(k,a);
          }
        }
      }
      for(const [k,a] of cells){
        const {x,y,z}=a,v=load(a);
        if(v && (x-c.p.x)**2+(z-c.p.z)**2>32**2){
          if(history.size>=retained)history.delete(history.keys().next().value);
          history.set(k,a);cells.delete(k);continue;
        }
        if(!v || (++slot%6===0 && c.at(x,y,z).clean)){cells.delete(k);continue;}
        if(v<.24)continue;
        const H=c.g.surfaceAt;
        const sx=a.sx??=(H(x+.16,z,y)-H(x-.16,z,y))/.32;
        const sz=a.sz??=(H(x,z+.16,y)-H(x,z-.16,y))/.32;
        if(!(Math.abs(sx)+Math.abs(sz)<.5))continue;
        m.set(1,0,0,x,sx,-sz,1,y+.004,0,-1,0,z,0,0,0,1);
        mesh.setMatrixAt(i,m);mesh.setColorAt(i++,color.setScalar(1-.72*v*c.cover));
      }
      mesh.count=i;mesh.visible=i>0;
      if(i)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    },
    dispose(){scene.remove(mesh);mesh.dispose();mat.dispose();plane.dispose();cells.clear();history.clear();}
  };
}

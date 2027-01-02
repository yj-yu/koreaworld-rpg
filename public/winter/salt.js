export function salt(c){
  const {g,T}=c,patches=[];
  let stock=0,hint=false,wait=0;
  const mat=new T.MeshBasicMaterial({transparent:true,opacity:.36,color:0x505d67,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const mesh=new T.InstancedMesh(new T.CircleGeometry(1.45,16),mat,6);
  mesh.name='deicer';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;c.scene.add(mesh);
  const near=p=>g.streamer.collider.extra?.some(b=>b.agrit&&Math.abs(p.y+.8-b.top)<1.2&&Math.hypot(p.x-(b.x0+b.x1)/2,p.z-(b.z0+b.z1)/2)<2.5);
  function apply(){
    const {pos:p,yaw}=g.st;
    if(near(p)){
      stock=3;g.toast?.(c.touch?.() ? '제설제를 받았습니다. 길에서 제설제 버튼을 눌러 뿌리세요.' : '제설제를 받았습니다. 길 위에서 ] 키로 뿌리세요.');return;
    }
    if(!stock){g.toast?.(c.touch?.() ? '경사로의 제설함 근처에서 제설제 버튼을 누르세요.' : '경사로의 제설함 근처에서 ] 키를 누르세요.');return;}
    const x=p.x-Math.sin(g.st.camYaw??yaw)*1.25,z=p.z-Math.cos(g.st.camYaw??yaw)*1.25;
    const y=g.surfaceAt(x,z,p.y,.4);
    if(!(Math.abs(y-p.y)<.45)||c.at(x,y,z).clean)return;
    const sx=(g.surfaceAt(x+.6,z,y)-g.surfaceAt(x-.6,z,y))/1.2;
    const sz=(g.surfaceAt(x,z+.6,y)-g.surfaceAt(x,z-.6,y))/1.2;
    if(!(Math.abs(sx)+Math.abs(sz)<.6))return;
    if(patches.length===6)patches.shift();
    patches.push({x,y,z,sx,sz,t:c.time});
    g.hands?.react?.('wave_small',{seconds:.7});
    g.toast?.('제설제를 뿌렸습니다. 남은 횟수 '+(--stock));
  }
  c.salt=apply;
  return {
    sample(s,x,y,z){
      for(const a of patches)if(Math.abs(a.y-y)<.65&&(x-a.x)**2+(z-a.z)**2<2.1){
        s.clean=true;s.ice=false;s.wet=1;s.snow=0;break;
      }
    },
    update(dt){
      if((wait-=dt)<=0){
        wait=.7;const show=g.st.mode==='walk'&&near(g.st.pos);
        if(show&&!hint)g.toast?.(c.touch?.() ? '제설함에서 제설제 버튼을 눌러 보급받으세요.' : '제설함에서 ] 키로 제설제를 받으세요.');hint=show;
      }
      while(patches.length&&c.time-patches[0].t>110)patches.shift();
      const m=new T.Matrix4();let i=0;
      for(const a of patches){
        const t=c.time-a.t;
        mesh.setMatrixAt(i++,m.set(1,0,0,a.x,a.sx,-a.sz,1,a.y+.01,0,-1,0,a.z,0,0,0,1));
        if(t<.65)for(let j=0;j<18;j++)c.fx.add(a.x+t*2*Math.sin(j*9),a.y+1.1-2.4*t*t,a.z+t*1.7*Math.cos(j*7),.017,.012,.016);
      }
      mesh.count=i;mesh.visible=i>0;if(i)mesh.instanceMatrix.needsUpdate=true;
    },dispose(){mesh.removeFromParent();mesh.dispose();mat.dispose();mesh.geometry.dispose();}
  };
}

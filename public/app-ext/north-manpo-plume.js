import { mouth } from './north-manpo-vessel.js';

// One small cloud above the dark lid. Fade the particles before
// they wrap to the base and let the last wisp drift down the bank.
export function plume(T,scene,truck){
  const n=14,size=32;
  const pixels=new Uint8Array(4*size*size).fill(255);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=((x+.5)/16-1)**2+((y+.5)/16-1)**2;
    pixels[(x+size*y)*4+3]=Math.round(255*Math.max(0,1-r)**3);
  }
  const mist=new T.DataTexture(pixels,size,size);
  mist.minFilter=mist.magFilter=T.LinearFilter;
  mist.needsUpdate=true;
  const g=new T.BufferGeometry();
  const p=new T.BufferAttribute(new Float32Array(3*n),3);
  const tint=new T.BufferAttribute(new Uint8Array(4*n).fill(255),4,true);
  g.setAttribute('position',p);g.setAttribute('color',tint);
  const mat=new T.PointsMaterial({map:mist,vertexColors:true,color:0xe6e5de,
    transparent:true,depthWrite:false,size:.78});
  g.boundingSphere=new T.Sphere(new T.Vector3(-.57,1,.22),1.96);
  const cloud=new T.Points(g,mat);
  cloud.name='KP Manpo wisps';
  cloud.position.set(...mouth).applyQuaternion(truck.quaternion).add(truck.position);
  cloud.visible=false;
  cloud.updateMatrix();cloud.matrixAutoUpdate=false;
  const {x,z}=truck.position;
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let running=false;
  function frame(now,pos){
    const d2=pos?(pos.x-x)**2+(pos.z-z)**2:0;
    cloud.visible=running&&!still?.matches&&d2<51**2;
    if(!cloud.visible)return;
    const fade=Math.min(1,(51-Math.sqrt(d2))/12);
    const t=now*.001;
    for(let i=0;i<n;i++){
      const age=(t*.391+i/n)%1;
      const wave=.095*Math.sin(5.7*(t-age*2.56));
      const drift=age*(.437+wave+age*.69);
      p.setXYZ(i,-drift+age*.226*Math.cos(2.73*i),age*1.767+.073,
        .33*drift+age*.231*Math.sin(7.16*i));
      tint.setW(i,fade*Math.min(age*11,1)*(.362+wave)*(1-age)**1.5);
    }
    p.needsUpdate=tint.needsUpdate=true;
  }
  function watch(read,hour,pos){
    const game=globalThis.__game,h=hour??game?.clockH?.()??12,w=game?.weather?.mode;
    running=h>=7&&h<18&&w!=='rain'&&w!=='storm'&&w!=='snow';
    frame(performance.now(),pos);
  }
  scene.add(cloud);
  return {frame,watch,dispose(){
    scene.remove(cloud);
    globalThis.__koopRest?.discard?.(g);
    g.dispose();mat.dispose();mist.dispose();
  }};
}

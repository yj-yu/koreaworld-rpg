// Small clumps are instanced in two batches across tile boundaries.
// The colours and height are visual estimates. No new colliders.
const {sin,cos,imul,floor,hypot}=Math;
function bits(i,j){
  let q=imul(i,0x4c523b35)^imul(j,0x5ab18e5b);
  q=imul(q^(q>>>15),0x45d9f3b);
  return ((q^(q>>>16))>>>0)/4294967296;
}

function cluster(T,stones){
  const p=[],c=[],n=[],index=[];
  function vertex(x,y,z,r,g,b,a=0,d=0){
    p.push(x,y,z);c.push(r,g,b);
    n.push(a,.85,d);
    return p.length/3-1;
  }
  if(stones){
    for(let i=0;i<5;i++){
      const x=(bits(i,6)-.5)*.56,z=(bits(i,4)-.5)*.22;
      const a=.113/(1+i*.46),b=a*(.37+.51*bits(i,7));
      const v=.15+.26*bits(i,9);
      const j=vertex(x-.19*a,a*.49,z+.13*b,v*1.39,v*1.22,v);
      for(let k=0;k<5;k++){
        const angle=k*1.25664,u=cos(angle),w=sin(angle);
        const s=v*(.49+bits(i,k)*.54);
        vertex(x+u*a,-.045,z+w*b,s,s*.87,s*.71,u,w);
        index.push(j,j+1+(k+1)%5,j+1+k);
      }
    }
  }else{
    // Seven small crowns share a tuft. The outside leaves fold below the taller
    // centre, with a few thin awns left above them.
    for(let i=0;i<21;i++){
      const j=i%7,fan=i/7|0;
      const a=j*2.39996,angle=a+fan*2.12+bits(i,73)*.6;
      const x=cos(angle),z=sin(angle),r=.16*Math.sqrt(bits(j,89));
      const u=cos(a)*r,v=sin(a)*r;
      const l=(.17+.19*bits(i,19))*(1.08-fan*.16),w=.011+bits(i,36)*.016;
      const d=.075+.15*bits(i,64)+.016*fan;
      const hue=.41+bits(i,18)*.56;
      const leaf=(along,y,t,s)=>vertex(u+x*along-z*t,y,v+z*along+x*t,
        hue*(.18+fan*.032)*s,hue*(.366-fan*.029)*s,hue*.058*s,-x*.39,-z*.39);
      const a0=leaf(0,-.059,-w,.32),b=leaf(0,-.059,w,.55);
      if(i>=11){
        index.push(a0,b,leaf(d,l*.84,w,1.37));
        continue;
      }
      const f=leaf(d*.36,l*.78,-w*.64,1.12),g=leaf(d*.36,l*.78,w*.55,1.22);
      const t=leaf(d,l*(.59+bits(i,16)*.6),-w,1.67);
      index.push(a0,b,f,b,g,f,f,g,t);
      if(i%5===0){
        const spike=(q,y,t,s)=>vertex(u+x*q-z*t,y,v+z*q+x*t,.59*s,.45*s,.139*s);
        const h=l*1.45;
        const base=spike(0,-.04,-.007,.53),side=spike(0,-.04,.007,.62);
        const stalk=spike(.35*d,h,0,.91);
        index.push(base,side,stalk);
        const left=spike(.49*d,h+.044,-.012,1.12),right=spike(.49*d,h+.044,.012,.79);
        const tip=spike(.73*d,h+.095,0,1.43);
        index.push(stalk,left,right,left,tip,right);
      }
    }
    // Both sides face the sky. A double sided material flips each normal
    // on the reverse, making the undersides black at eye level.
    const count=index.length;
    for(let i=0;i<count;i+=3)index.push(index[i],index[i+2],index[i+1]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setIndex(index);
  return g;
}

export function createVerge(T,scene){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const matrix=new T.Matrix4(),tone=new T.Color();
  function batch(stones,max){
    const mesh=new T.InstancedMesh(cluster(T,stones),mat,max);
    mesh.name=stones?'north-cart-gravel':'north-cart-grasses';
    mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.receiveShadow=true;
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  }
  const leaves=batch(false,336),gravel=batch(true,96);
  function place(mesh,x,y,z,angle,w,h,d,gx,gz){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    const i=mesh.count++,c=cos(angle),s=sin(angle);
    matrix.set(c*w,0,-s*d,x,(gx*c+gz*s)*w,h,(gz*c-gx*s)*d,y,s*w,0,c*d,z,0,0,0,1);
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,tone);
  }
  function fill(p,k,t,year,far){
    const i=(k&1048575)*3,s=k&(1<<20)?-1:1;
    const j=s===1?i:i+3;
    const dx=p[i]-p[i+3],dz=p[i+2]-p[i+5],l=hypot(dx,dz);
    const m=dx/l*s,n=dz/l*s;
    const gx=(t<<8>>24)*.005,gz=(t>>24)*.005;
    const a=p[j]+(t<<24>>24)*.01,b=p[j+2]+(t<<16>>24)*.01,y=p[j+1]+(k>>22)*.001;
    const key=Math.round(a*10),salt=Math.round(b*10);
    const f=bits(key,salt),g=bits(salt+5,key),h=bits(key-7,salt-1);
    const angle=Math.atan2(-m,n);
    if(k&(1<<21)){
      const patch=bits(floor(a*.22),floor(b*.22));
      const size=(.55+.79*f)*(.62+.79*patch)*far;
      const shade=(.64+.6*h)*(1.04-.13*patch);
      const length=year==='bare'?.43:year==='spring'?.73:1;
      if(year==='spring')tone.setRGB(1.33,1.17,.96);
      else if(year==='bare')tone.setRGB(1.74,.89,2.38);
      else if(year==='autumn')tone.setRGB(1.26+.88*g,.99,1.07+g);
      else tone.setRGB(.57+.74*g+.18*(1-patch),.78+.2*g,.85);
      tone.multiplyScalar(shade);
      place(leaves,a,y,b,angle+g*3.14,size*(.98+.49*g),size*length,size*(.72+.53*h),gx,gz);
    }else if(f<.77){
      tone.setRGB(.69+.45*f,.62+.63*g,.68+.66*h);
      place(gravel,a,y,b,angle+f-.5,far*(.93+g),far*(.9+.39*f),far,gx,gz);
    }
  }
  function paint(x,z,list,season){
    gravel.count=leaves.count=0;
    const yr=season?.(Date.now(),37.5665-z/110950,list[0].pos[1])?.k||'summer';
    for(const edge of [36,76]){
      for(const {pos:p,verge} of list)for(let i=0;i<verge.length;i+=2){
        const k=verge[i],j=(k&1048575)*3,d=(p[j]-x)**2+(p[j+2]-z)**2;
        if(d>edge**2||edge>36&&d<=36**2)continue;
        fill(p,k,verge[i+1],yr,Math.min(1,(80-Math.sqrt(d))/22));
      }
    }
    for(const m of [gravel,leaves]){
      m.visible=!!m.count;
      if(!m.count)continue;
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      m.boundingSphere=null;
    }
  }
  function dispose(){
    for(const m of [gravel,leaves]){
      scene.remove(m);
      m.geometry.dispose();
      m.dispose();
    }
    mat.dispose();
  }
  return {paint,dispose};
}

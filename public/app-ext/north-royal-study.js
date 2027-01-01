// Outdoor stonework of the paired tombs at Kaesong. The upper terrace
// and the detached studies are in metres. South is +Z, west is -X.
// Nothing from a photograph is embedded. Each relief starts as a set of
// hand-shaped rises and cuts, shared by the overview and the detail mesh.
export function build(T) {
  const root=new T.Group();
  const {PI,sin,cos,tan,hypot,abs,sqrt,pow,atan2,min,max,floor,ceil,round}=Math;
  const TAU=PI*2, bay=PI/6, both=[-1,1];
  const span=7.1, topRadius=6.85, ledge=topRadius*cos(bay/2);
  const screen=ledge-.233, rail=ledge+1.157+.186, corners=rail/cos(bay/2);
  const deck=.815, neck=deck+.383, shoulder=neck+.987, coping=shoulder+.453;
  const clamp=(x,l=0,h=1)=>max(l,min(h,x));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const ease=x=>x*x*(3-2*x);
  const row=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const rgb=hex=>[(hex>>16)&255,(hex>>8)&255,hex&255];
  const grade=([r,g,b],t)=>[r*t,g*t,b*t];
  const mix=([a,b,c],[d,e,f],t)=>[lerp(a,d,t),lerp(b,e,t),lerp(c,f,t)];
  const grey=rgb(0xb1aeaa),stone=rgb(0xc6c0b6);
  const dark=rgb(0x817967), moss=rgb(0x9a9e64), ochre=rgb(0xd1b676);
  const toLinear=row(256,i=>round(255*(i<11?i/3294.6:pow((i/255+.055)/1.055,2.4))));
  const channel=n=>clamp(round(n),0,255);
  function hash(i,j,s=3){
    let n=Math.imul(162312233,i)^Math.imul(3812015801,j)^Math.imul(1103515245,s);
    n=Math.imul(n^(n>>>16),2246822519);
    n=Math.imul(n^(n>>>13),3266489917);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function noise(x,y,s=1,n=256){
    const u=floor(x),v=floor(y),i=ease(x-u),j=ease(y-v);
    const a=u&(n-1),b=v&(n-1),c=(u+1)&(n-1),d=(v+1)&(n-1);
    return lerp(lerp(hash(a,b,s),hash(c,b,s),i),lerp(hash(a,d,s),hash(c,d,s),i),j);
  }
  function texture(w,h,data,wrap=false,linear=false){
    const map=new T.DataTexture(data,w,h,T.RGBAFormat);
    if(wrap)map.wrapS=map.wrapT=T.RepeatWrapping;
    if(!linear)map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=true;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.needsUpdate=true;
    return map;
  }
  // A continuous mineral grain. The pale inclusions sit on longer streaks
  // of weathering that cross the dressed planes of the granite.
  function granite(worn=false){
    const bytes=new Uint8Array(256*256*4);
    for(let i=0;i<65536;i++){
      const x=i&255,y=i>>8;
      const a=hash(x,y),b=noise(x*.5,y*.5,13,128);
      const lichen=clamp((.67*noise(x/32,y/32,1,8)+.33*noise(x/8,y/8,7,32)-.61)*3.6);
      const t=241+(a-.5)*(worn?74:48)+34*(b-.5)+24*(noise(x/8,y/16,37,16)-.5);
      const mottling=clamp((noise(x/64,y/64,8,4)*.53+noise(x/16,y/16,24,16)*.33+a*.14-.629)*9);
      const v=t-lichen*(worn?44:31)-mottling*(worn?44:26)-(a<.047&&b<.58?44:0);
      bytes.set([channel(v-lichen*6),channel(v),channel(v-lichen*15),255],i*4);
    }
    return texture(256,256,bytes,true);
  }
  const grain=granite(),weather=granite(true);
  const materials=new Map(),normals=new Map();
  function material(map){
    if(materials.has(map))return materials.get(map);
    const mat=new T.MeshStandardMaterial({
      map,vertexColors:true,roughness:.96,metalness:0,side:T.DoubleSide
    });
    if(map===grain||map===weather){mat.bumpMap=map;mat.bumpScale=map===weather?.0031:.0018;}
    if(normals.has(map))mat.normalMap=normals.get(map);
    materials.set(map,mat);
    return mat;
  }

  // Assemble each display group in batches. Only the selected exhibit is
  // drawn. Coordinates are baked once, including rotations about each bay.
  let model,batches,ox=0,oy=0,oz=0,ca=1,sa=0,b;
  function batch(map){
    if(!batches.has(map))batches.set(map,{p:[],uv:[],color:[],indices:[]});
    b=batches.get(map);
  }
  function object(name,make){
    model=new T.Group();model.name=name;
    batches=new Map();batch(grain);make();
    let i=0;
    for(const [map,v] of batches){
      if(!v.p.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v.p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(v.uv,2));
      g.setAttribute('color',new T.BufferAttribute(new Uint8Array(v.color),3,true));
      if(v.shadow)g.setAttribute('uv1',new T.Float32BufferAttribute(v.shadow,2));
      g.setIndex(v.indices);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const m=new T.Mesh(g,v.surface||material(map));
      m.name=name+'.'+i++;
      model.add(m);
    }
    root.add(model);
    batches=null;
  }
  function frame(x,y,z,angle,draw){
    const X=ox,Y=oy,Z=oz,C=ca,S=sa,u=cos(angle),v=sin(angle);
    ox+=x*C+z*S;oy+=y;oz+=z*C-x*S;
    ca=C*u-S*v;sa=S*u+C*v;
    draw();
    ox=X;oy=Y;oz=Z;ca=C;sa=S;
  }
  function vertex([x,y,z],tone,u,v){
    const i=b.p.length/3;
    b.p.push(ox+x*ca+z*sa,oy+y,oz+z*ca-x*sa);
    b.uv.push(u,v);
    b.color.push(toLinear[channel(tone[0])],toLinear[channel(tone[1])],toLinear[channel(tone[2])]);
    return i;
  }
  function tri(a,d,e,back=false){
    if(back)b.indices.push(a,e,d);
    else b.indices.push(a,d,e);
  }
  function patch(nx,ny,point,c,us=1,vs=1,flip=false){
    const first=b.p.length/3;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,p=point(u,v,i,j);
      const tint=typeof c==='function'?c(u,v,i,j,p):c;
      vertex(p,tint,u*us,v*vs);
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const a=first+j*(nx+1)+i,d=a+nx+1;
      tri(a,a+1,d,flip);tri(a+1,d+1,d,flip);
    }
  }
  function distance(a,d){return hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2]);}
  function quad(a,d,e,f,c,k=1){
    const u=distance(a,d)/.82,v=distance(f,a)/.82;
    const n=vertex(a,c,0,0),h=k===1?c:grade(c,k);
    vertex(d,c,u,0);vertex(e,h,u,v);vertex(f,h,0,v);
    tri(n,n+1,n+3);tri(n+1,n+2,n+3);
  }
  function close(ring,c,down=false){
    const n=ring.length,first=b.p.length/3;
    for(const p of ring)vertex(p,c,p[0],p[2]);
    for(let i=1;i<n-1;i++)tri(first,first+i,first+i+1,down);
  }
  function skin(a,d,c,f=1){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(a[i],a[j],d[j],d[i],c,f);
    }
  }
  function rectangle(x,z,w,d,y,bevel=0){
    const l=x-w/2,r=x+w/2,u=z+d/2,v=z-d/2,s=bevel;
    if(!s)return [[l,y,u],[r,y,u],[r,y,v],[l,y,v]];
    return [[l+s,y,u],[r-s,y,u],[r,y,u-s],[r,y,v+s],
      [r-s,y,v],[l+s,y,v],[l,y,v+s],[l,y,u-s]];
  }
  function block(x,z,w,d,y,h,c,bevel=0,cap=0){
    const a=rectangle(x,z,w,d,y,bevel),d1=rectangle(x,z,w,d,y+h-cap,bevel);
    skin(a,d1,grade(c,.89),1.1);
    close(a,grade(c,.73),true);
    if(cap){
      const e=rectangle(x,z,w-cap*1.38,d-cap*1.38,y+h,bevel);
      skin(d1,e,grade(c,1.04));close(e,c);
    }else close(d1,c);
  }
  function course(x,z,n,steps,c,phase=PI/n){
    let old;
    for(const [y,r,t=1]of steps){
      const edge=row(n,j=>[x+r*sin(TAU*j/n+phase),y,z+r*cos(TAU*j/n+phase)]);
      if(old)skin(old,edge,grade(c,t));
      else close(edge,grade(c,.695),true);
      old=edge;
    }
    close(old,c);
  }
  function ovoid(x,y,z,r,h,d,c,n=12,m=8,tilt=0){
    const start=b.p.length/3;
    const f=(u,a)=>[x+r*cos(a)*sin(u),y+h*sin(a)+d*cos(a)*cos(u)*tilt,z+d*cos(a)*cos(u)];
    const i0=vertex(f(0,-PI/2),grade(c,.72),.5,0);
    for(let j=1;j<m;j++)for(let i=0;i<n;i++)
      vertex(f(i*TAU/n,PI*(j/m-.5)),grade(c,.79+j/m*.24),i/n,j/m);
    const i1=vertex(f(0,PI/2),c,.5,1);
    for(let i=0;i<n;i++){
      let a=start+1+i,d0=start+1+(i+1)%n;
      tri(i0,d0,a);
      for(let j=1;j<m-1;j++){
        tri(a,d0,a+n);tri(d0,d0+n,a+n);a+=n;d0+=n;
      }
      tri(a,d0,i1);
    }
  }
  function pipe(path,radius,c,n=7){
    const dir=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
    let ring;
    const smooth=n>10,rings=[];
    if(smooth){
      const pts=path;
      path=row(2*pts.length-1,i=>{
        const j=i>>1,a=pts[max(0,j-1)],p=pts[j],q=pts[min(j+1,pts.length-1)],d=pts[min(j+2,pts.length-1)];
        return i%2?p.map((v,k)=>(9*(v+q[k])-a[k]-d[k])/16):p;
      });
    }
    for(let j=0;j<path.length;j++){
      const p=path[j],a=path[max(0,j-1)],d=path[min(path.length-1,j+1)];
      dir.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]).normalize();
      if(!j)u.set(abs(dir.x)>.89?0:1,0,abs(dir.x)>.89?1:0);
      v.crossVectors(dir,u).normalize();u.crossVectors(v,dir).normalize();
      const r=p[3]||radius;
      const edge=row(n,i=>{
        const t=TAU*i/n,s=cos(t)*r,h=sin(t)*r;
        return [p[0]+u.x*s+v.x*h,p[1]+u.y*s+v.y*h,p[2]+u.z*s+v.z*h];
      });
      if(!ring)close(edge,grade(c,.75),true);
      if(smooth)rings.push(edge);
      else if(ring)skin(ring,edge,c);
      ring=edge;
    }
    if(smooth)patch(n,rings.length-1,(u,v,i,j)=>rings[j][i%n],c,.61,1.3);
    close(ring,c);
  }

  // The sculptor works in a small local drawing plane, +Y downward. A
  // stroke contributes just once even where its individual stamps overlap.
  // The surface values are interpreted in mm, not measured carving depths.
  function relief(w,h,res,design){
    const W=round(w*res),H=round(h*res),N=W*H;
    const z=new Float32Array(N),mark=new Float32Array(N),changed=new Uint32Array(N);
    let count=0,X=0,Y=0,A=res,B=0,C=0,D=res;
    function put(i,a){
      if(a<=mark[i])return;
      if(!mark[i])changed[count++]=i;
      mark[i]=a;
    }
    function chisel(height,add){
      for(let j=0;j<count;j++){
        const i=changed[j],v=mark[i]*height;
        z[i]=add||height<0?z[i]+v:max(z[i],v);
        mark[i]=0;
      }
      count=0;
    }
    function local(x,y,s,t,a,fn){
      const x0=X,y0=Y,a0=A,b0=B,c0=C,d0=D,u=cos(a),v=sin(a);
      X+=A*x+B*y;Y+=C*x+D*y;
      A=s*(a0*u+b0*v);B=t*(b0*u-a0*v);
      C=s*(c0*u+d0*v);D=t*(d0*u-c0*v);
      fn();
      X=x0;Y=y0;A=a0;B=b0;C=c0;D=d0;
    }
    function spot(x,y,u,v,height,add=false){
      const a=A*u,b=B*v,c=C*u,d=D*v,inv=1/(a*d-b*c);
      const cx=X+x*A+y*B,cy=Y+x*C+y*D;
      const rx=hypot(a,b),ry=hypot(c,d);
      for(let j=max(0,ceil(cy-ry));j<=min(H-1,cy+ry);j++)
        for(let i=max(0,ceil(cx-rx));i<=min(W-1,cx+rx);i++){
          const p=(d*(i-cx)-b*(j-cy))*inv,q=(a*(j-cy)-c*(i-cx))*inv;
          const s=1-p*p-q*q;
          if(s>0)put(i+j*W,pow(s,.674));
        }
      chisel(height,add);
    }
    function smooth(points,loop){
      const n=points.length>>1,out=[];
      const p=(i,k)=>points[2*(loop?(i+n)%n:clamp(i,0,n-1))+k];
      for(let j=0;j<n-(loop?0:1);j++){
        const len=hypot(p(j+1,0)-p(j,0),p(j+1,1)-p(j,1));
        const steps=clamp(ceil(len*.29),2,11);
        for(let i=0;i<steps;i++){
          const t=i/steps;
          for(let k=0;k<2;k++){
            const a=p(j-1,k),b=p(j,k),c=p(j+1,k),d=p(j+2,k);
            out.push(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-3*c+d-a))));
          }
        }
      }
      if(!loop)out.push(...points.slice(-2));
      return out;
    }
    function stroke(pts,r,height,add=false,loop=false,rounded=true){
      const path=rounded?smooth(pts,loop):pts;
      const n=path.length>>1;
      const radius=max(.68,r*sqrt(abs(A*D-B*C))),rr=radius*radius;
      const u=[],v=[];
      let y0=H,y1=-1;
      for(let i=0;i<n;i++){
        const x=path[i*2],y=path[i*2+1];
        u.push(X+x*A+y*B);v.push(Y+x*C+y*D);
        y0=min(y0,v[i]);y1=max(y1,v[i]);
      }
      if(loop)for(let j=max(0,ceil(y0));j<=min(H-1,y1);j++){
        const cuts=[];
        for(let a=0,d=n-1;a<n;d=a++){
          if((v[a]>j)!==(v[d]>j))cuts.push(u[a]+(u[d]-u[a])*(j-v[a])/(v[d]-v[a]));
        }
        cuts.sort((a,b)=>a-b);
        for(let k=0;k<cuts.length-1;k+=2)for(let i=max(0,ceil(cuts[k]));i<=min(W-1,cuts[k+1]);i++)
          put(i+j*W,1);
      }
      for(let k=0;k<n-(loop?0:1);k++){
        const l=(k+1)%n,x=u[k],y=v[k],du=u[l]-x,dv=v[l]-y;
        const squared=du*du+dv*dv;
        if(squared<1e-11)continue;
        const left=max(0,ceil(min(x,u[l])-radius)),right=min(W-1,max(x,u[l])+radius);
        const top=max(0,ceil(min(y,v[l])-radius)),bottom=min(H-1,max(y,v[l])+radius);
        for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
          const h=clamp(((i-x)*du+(j-y)*dv)/squared);
          const q=i-x-du*h,t=j-y-dv*h,a=1-(q*q+t*t)/rr;
          if(a>0)put(i+j*W,sqrt(a));
        }
      }
      chisel(height,add);
    }
    const shape=(p,r,h,add=false)=>stroke(p,r,h,add,true);
    const bar=(p,r,h,add=false)=>stroke(p,r,h,add,false,false);
    function coil(x,y,r,a,extent,width,h,add=false){
      const pts=[],n=ceil(abs(extent)*3)+5;
      for(let i=0;i<=n;i++){
        const t=i/n,angle=a+t*extent,len=r*(1-.852*pow(t,.86));
        pts.push(x+len*cos(angle),y+len*sin(angle));
      }
      stroke(pts,width,h,add,false,false);
    }
    design({spot,stroke,shape,bar,coil,local});
    // Softening takes the cutting edge off the ridges without painting on
    // any contour. Granular colour and small relief shadows remain distinct.
    const tmp=new Float32Array(N);
    function soften(){
      for(let i=0;i<N;i++)tmp[i]=i%W===0||i%W===W-1?z[i]:(2*z[i]+z[i-1]+z[i+1])*.25;
      for(let i=0;i<N;i++)z[i]=i<W||i>=N-W?tmp[i]:(2*tmp[i]+tmp[i-W]+tmp[i+W])*.25;
    }
    soften();soften();
    const colour=new Uint8Array(N*4),normal=new Uint8Array(N*4);
    const radius=round(4.4*res),sy=radius*W;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=x+y*W,id=4*(x+(H-1-y)*W);
      const p=clamp(x,1,W-2)+clamp(y,1,H-2)*W;
      const dx=(z[p-1]-z[p+1])*.147*res,dy=(z[p+W]-z[p-W])*.147*res;
      const u=1/hypot(dx,dy,1);
      const a=clamp(x,radius,W-radius-1)+clamp(y,radius,H-radius-1)*W;
      const gx=z[a-radius]-z[a+radius],gy=z[a+sy]-z[a-sy];
      const concave=max(0,(z[a-radius]+z[a+radius]+z[a+sy]+z[a-sy])*.25-z[i]);
      const groove=max(0,(z[p-1]+z[p+1]+z[p-W]+z[p+W])*.25-z[i]);
      const k=((x&255)+((y&255)<<8))*4,dust=weather.image.data;
      const flake=(dust[k]-218)*.00381,lichen=clamp((dust[k+1]-dust[k+2])*.0041);
      const patina=flake*.645+(grain.image.data[k]-230)*.00096;
      const f=.962+patina-clamp(concave*.0214+groove*.056,0,.42)-.113*(1-u)+clamp(z[i]*.002,-.08,.052);
      const value=f*246;
      colour[id]=channel(value-lichen*340);
      colour[id+1]=channel(value-lichen*156);
      colour[id+2]=channel(value-lichen*527);colour[id+3]=255;
      // Fine chisel cuts remain visible between the vertices of the softer
      // stone. Remove broad gradients already accounted for by the relief.
      const nx=dx-gx*.031+(dust[(k-4)&262143]-dust[(k+4)&262143])*.0017;
      const ny=dy-gy*.031+(dust[(k-1024)&262143]-dust[(k+1024)&262143])*.0017;
      const q=127/hypot(nx,ny,1);
      normal[id]=channel(128+nx*q);normal[id+1]=channel(128+ny*q);
      normal[id+2]=channel(128+q);normal[id+3]=255;
    }
    soften();soften();soften();
    const detail=texture(W,H,colour);
    normals.set(detail,texture(W,H,normal,false,true));
    return {detail,lift(u,v){
      const x=u*(W-1),y=(1-v)*(H-1),a=min(floor(x),W-2),b=min(floor(y),H-2),p=a+b*W;
      return lerp(lerp(z[p],z[p+1],x-a),lerp(z[p+W],z[p+W+1],x-a),y-b)*.001;
    }};
  }

  // The same normals dress a coarser relief on the terrace. At close range
  // more of the height field is retained in the contour of each stone.
  function carving(field,nx,ny,at,c){
    batch(field.detail);
    const scale=nx<48?.535:1;
    patch(nx,ny,(u,v)=>at(u,v,field.lift(u,v)*scale),c);
    batch(grain);
  }

  // Bands of intertwined stems below the figure. End leaves turn back
  // over their stems. The centre terminates in a low flower vessel.
  function vine(f){
    const {stroke,spot,shape,local}=f;
    shape([-25,2,-15,12,13,12,25,2],2,20);
    stroke([-28,1,0,2,28,1],3,29);
    stroke([-13,13,13,13],2,24);
    for(const s of both)local(0,0,s,1,0,()=>{
      stroke([1,0,5,-10,12,-13,18,-9,15,-3],2.9,24);
      stroke([21,4,28,-4,39,-10,54,-7,59,0,57,8,50,11,42,10],3,24);
      stroke([42,7,45,1,49,-1],4,21);
      shape([26,4,37,3,31,13,20,15],2.4,19);
      stroke([19,-7,21,-17,28,-18,33,-16,35,-12],2.5,20);
      spot(39,-16,3.6,3.6,18);
    });
    spot(0,-15,5,5,28);
  }
  function cloud(f,x,y,s,flip=1,a=0){
    const {spot,stroke,shape,coil,local}=f;
    local(x,y,s*flip,s,a,()=>{
      shape([-43,2,-42,-6,-36,-13,-27,-14,-19,-11,-12,-18,2,-23,13,-21,
        19,-16,23,-10,34,-11,41,-6,44,3,39,12,33,13,28,11,20,15,10,13,
        2,19,-9,21,-18,18,-23,13,-34,14],2.2,16);
      spot(-30,1,11,11,22);spot(1,-3,21,17,24);
      coil(1,-4,15,-1.47,6.57,2.8,-7.5);
      coil(1,-4,15,2.59,6.03,3.2,8,true);
      coil(-28,-1,10,-1.04,-5.56,2.67,-6.76);
      coil(-28,-1,8,.68,-5.35,2.44,6,true);
      coil(30,0,8,1.24,-4.79,2.49,5,true);
      stroke([-32,8,-20,7,-18,1,-16,-4],2.66,6,true);
      stroke([-16,10,-10,15,-3,15,4,10],2.84,5,true);
      stroke([20,-6,19,1,15,7,8,9],2.45,6,true);
      spot(-4,-2,3.8,3.4,4,true);
    });
  }
  function plume(f,x,y,s,a=0,flip=1){
    const {shape,stroke,local}=f;
    local(x,y,s*flip,s,a,()=>{
      shape([-42,27,-38,9,-31,-14,-19,-22,-7,-23,8,-13,22,-5,38,-16,
        43,-25,41,2,34,17,21,23,1,19,-12,12,-26,12],2.2,16);
      for(let j=0;j<4;j++){
        const y=j*7;
        stroke([-39+3.7*j,22,-34+4*j,-3+y*.52,-21+5*j,-17+y,
          -7+4*j,-14+y,10+3*j,-5+y,25+3*j,-4+y,39,-18+y*1.43],3,25-j*.5);
      }
    });
  }
  function figure(f){
    const {local,shape,stroke,spot,bar}=f;
    local(300,16,1,1,0,()=>{
      // An official in a low ribbed crown. The two readings of its worn
      // ornament disagree. No animal is assigned to a direction here.
      shape([-13,19,-12,8,-10,3,-2,4,4,2,12,3,13,17],1.75,33);
      for(let i=-2;i<=2;i++){
        const x=i*4.6;
        stroke([x,14,x*1.06,10,x*1.14,5],1.86,4,true);
      }
      shape([-11,16,-10,28,-6,35,0,37,6,35,11,28,10,16],1.95,38);
      spot(0,23,11,14,44);
      stroke([-11,15,0,14,11,15],1.9,5.5,true);
      for(const d of both)local(0,0,d,1,0,()=>{
        spot(11,25,2.3,4.4,35);
        stroke([1,20,5,19,9,19],1.5,3,true);
        stroke([2,22,5,23,8,22],1.4,-5.35);
      });
      stroke([0,22,0,27],2.18,5.35,true);
      stroke([-3,31,0,31.5,3,31],1.25,-4.02);
      spot(0,33.8,3.8,1.3,2,true);
      // The sleeves hang nearly to the hem. The edges of the tablet show
      // above and below the two overlapping hands.
      shape([-10,34,-24,39,-26,62,-24,80,-30,138,-19,142,
        1,145,24,141,27,134,21,62,20,39,10,34,0,41],2.3,34);
      for(const d of both)local(0,0,d,1,0,()=>{
        shape([12,35,26,42,32,53,34,72,30,85,23,91,18,74,9,55],1.8,37);
        stroke([19,42,25,48,30,65,29,74],3.1,4.7,true);
        stroke([22,46,22,57,24,70],1.4,-5.2);
        stroke([11,34,4,40,-1,43],2.65,6,true);
        stroke([15,38,8,44,2,48],1.85,-6.2);
        stroke([16,40,10,46,4,50],2,4,true);
        shape([10,55,19,62,23,76,26,99,31,134,26,138,8,140,5,127,6,87,7,70],
          1.63,37);
        stroke([24,139,12,140,5,137],1.63,-5.4);
        for(let j=0;j<3;j++){
          const t=5.28*j;
          stroke([7+t*.91,64+j*4,7+t*.95,88,7+t*1.21,118,7+t*1.44,137],
            2.67+j*.16,6.2,true);
          stroke([10+t*.91,69+j*4,10+t*.95,91,10+t*1.21,119,10+t*1.44,136],1.6,-7.7);
        }
        stroke([19,66,17,61,10,58],2.8,6.1,true);
        spot(9,144,5.6,2.65,34);
      });
      bar([-3.3,47,3.3,47,3.3,78,-3.3,78,-3.3,47],1.4,48);
      bar([0,47,0,78],3.9,48);
      for(const d of both)bar([5*d,47,5*d,80],1.51,-9);
      bar([-3,79,3,79],1.4,-9);
      shape([-9,60,-2,56,8,58,7,65,-3,70,-10,68],1.34,52);
      for(let i=0;i<3;i++)stroke([-5,62+3*i,1,58+3*i,6,58+3*i],1.21,-7.1);
      stroke([-1,84,-1.5,106,-2,139],1.67,-7.6);
    });
  }
  function panelArt(f){
    const {local,stroke,shape,bar,coil}=f;
    bar([4,210,4,5,596,5,596,210,4,210],2.04,10);
    bar([4,216,596,216,596,273,4,273,4,216],1.95,12);
    local(300,246,1.02,1.1,0,()=>vine(f));
    // The vine climbs away from a single central vessel and curls back.
    for(const d of both)local(300,245,d,1,0,()=>{
      stroke([51,5,58,-11,72,-16,91,-8,99,4,118,13,133,8],3.6,21);
      for(let k=0;k<2;k++)local(77+101*k,0,1,1,0,()=>{
        shape([-12,9,-3,-7,2,-2,7,11,16,16,12,18,2,17],2.4,18);
        stroke([10,-17,17,-10,28,-11,37,-17],3.3,19);
        stroke([24,15,19,4,33,-3,42,-6,54,-4,63,0,75,-4,80,-17],4,21);
        stroke([58,-16,68,-17,74,-12],3.6,19);
        shape([39,8,49,8,61,5,56,15,42,15],2.43,20);
        coil(84,1,15,-3.66,-6.17,3.6,21);
        stroke([90,14,96,10,99,1,97,-8,95,-13],3.13,22);
      });
    });
    // Two ribbons of small cloud scrolls turn inwards at the sides.
    plume(f,62,44,.91,.26,-1);
    plume(f,74,91,.63,1.42,1);
    plume(f,532,47,.93,-.2,1);
    plume(f,524,95,.68,1.47,1);
    plume(f,156,82,.734,1.16,-1);
    plume(f,446,83,.724,1.97,1);
    plume(f,224,132,.563,.52,-1);
    plume(f,394,132,.637,1.92,1);
    for(const p of [
      [82,45,.534,1,.48],[139,42,1.073,-1,-.04],[225,51,.69,-1,.61],
      [245,26,.607,-1,-.25],[252,73,.628,-1,.05],[242,103,.68,1,-.56],
      [100,101,.882,-1,-.37],[56,132,.76,1,-.29],[83,157,.976,1,.21],
      [166,157,.865,1,.1],[185,104,.753,-1,.41],[138,122,.722,-1,-.21],
      [255,139,.674,-1,.77],[352,24,.676,1,.19],[354,65,.638,1,.61],
      [349,102,.678,-1,-.15],[397,43,.74,1,.04],[432,38,.62,1,.23],
      [491,107,.86,-1,.042],[410,106,.77,-1,.12],[466,161,.97,-1,-.16],
      [531,155,.876,1,.27],[548,126,.73,1,.16],[437,133,.667,1,-.53],
      [346,139,.648,1,-.65],[381,169,.82,1,-.173],[366,186,.577,-1,.12],
      [228,175,.808,-1,-.18],[306,186,1.096,1,-.07],[258,178,.689,-1,-.29]
    ])cloud(f,...p);
    figure(f);
  }

  // Each corner has two different faces. The bell and the vajra share
  // their upper finial, but the three spiralled flaps belong to the bell.
  function fitting(f,bell){
    const {bar,spot,stroke,local,coil,shape}=f;
    bar([8,198,8,6,168,6,168,198,8,198],2.8,12);
    bar([8,203,168,203,168,253,8,253,8,203],2.4,12);
    local(88,229,1.17,1.1,0,()=>vine(f));
    function finial(){
      for(const d of both)local(0,0,d,1,0,()=>{
        stroke([7,-23,11,-32,23,-37,26,-48,34,-52,35,-60,25,-76,6,-82,1,-83],4.3,23);
        stroke([28,-34,41,-41,42,-52,38,-62],3.6,18);
        stroke([10,-77,6,-69,7,-57,14,-55,20,-59,17,-63],3.7,24);
        stroke([25,-76,25,-65,29,-60,25,-53,15,-50],4,22);
        stroke([5,-31,9,-42,18,-47,25,-45,22,-41,16,-40],3.7,23);
        for(const p of [[50,-38],[36,-70],[43,-56],[36,-18]])spot(...p,5.3,5.4,22);
      });
      spot(0,-85,6,6,24);spot(0,-43,6.7,7.8,26);
      stroke([0,-76,0,-66,0,-52],4,22);
      for(let j=0;j<3;j++){
        const x=20+j*2.1,y=-16-j*4.8;
        stroke([-x,y,0,y-6,x,y],2.65,29-j);
      }
    }
    local(88,102,1,1,0,()=>{
      finial();
      if(!bell)local(0,0,1,-1,0,finial);
      spot(0,0,22,22,26);coil(0,0,18,-.98,7.62,4.2,7.4,true);
      coil(0,0,15,.23,6.38,2.7,-6);
      for(const d of both){
        spot(37*d,0,9,10,23);
        coil(37*d,0,8,1.3,6,1.9,7,true);
        spot(37*d,14,5,5,23);
        stroke([d*23,-14,d*20,-3,d*24,15],3.5,21);
      }
      if(!bell)return;
      shape([-35,22,-43,36,-51,64,-49,68,-29,75,-18,75,0,81,19,75,31,75,
        48,67,51,63,42,35,35,22,19,18,0,22,-19,18],2.1,18);
      spot(0,81,5,7,21);
      for(const d of both)local(0,0,d,1,0,()=>{
        stroke([2,76,16,75,22,73,32,72,44,68,52,62],3,26);
        stroke([18,68,15,56,13,39],2,29);
        stroke([22,68,18,55,16,38],1.7,26);
        stroke([45,61,42,45,36,34],2.2,24);
      });
      for(let j=0;j<3;j++){
        const x=25+j*5,y=17+j*5;
        stroke([-x,y,0,y+9,x,y],2.88,28-j);
      }
      stroke([-47,61,-30,67,-16,69,0,71,16,69,30,67,47,61],2.6,26);
      for(let j=-1;j<=1;j++)local(30*j,54-4*abs(j),1-.17*abs(j),1,-.28*j,()=>{
        coil(0,0,11,1.1,7.83,2.2,26);
        spot(-8,10,2.5,2,25);spot(10,-9,2,2.5,25);
      });
    });
  }
  function lotusArt(f){
    const {spot,stroke,shape,coil,local}=f;
    shape([4,66,7,36,12,21,25,12,36,4,47,12,60,21,65,36,68,66],2.35,11);
    for(const d of both)local(36,0,d,1,0,()=>{
      stroke([.1,6,7,10,20,14,28,22,32,41,32,66],3,18);
      stroke([0,17,8,19,20,24,24,36,28,56],2.6,18.5);
      coil(11,43,10,1.39,-6.84,3.3,21);
      stroke([7,58,19,53,23,46],2.6,19);
    });
    spot(36,28,5.6,6,21);
    spot(36,52,6,6.1,20);
    stroke([36,42,36,48],2.4,18);
  }
  const plate=relief(600,278,1.46,panelArt);
  const vajra=relief(176,260,1.42,f=>fitting(f,false));
  const bell=relief(176,260,1.42,f=>fitting(f,true));
  const lotus=relief(72,70,2.05,lotusArt);

  // The wall is a true dodecagon. The removable section retains the short
  // return on each side, so one may look across both facets of a corner.
  const pitch=tan(bay/2),cut=10/16;
  const left=(u,y,r)=>[r*pitch*u,y,r];
  function wedge(a,d,back,profile,c){
    let old;
    for(const [y,r,t] of profile){
      const ring=[left(a,y,r),left(d,y,r),left(d,y,back),left(a,y,back)];
      if(old){
        if(t)quad(old[0],old[1],ring[1],ring[0],grade(c,t),1.026);
        if(y>old[0][1]){
          quad(old[2],old[3],ring[3],ring[2],grade(c,.77));
          quad(old[1],old[2],ring[2],ring[1],grade(c,.79));
          quad(old[3],old[0],ring[0],ring[3],grade(c,.76));
        }
      }else close(ring,grade(c,.58),true);
      old=ring;
    }
    close(old,grade(c,.96));
  }
  function register(a,d,field,detail,c){
    const middle=field===plate,r=screen+(middle?0:.078),margin=middle?.005:.016;
    const back=screen-.372,base=neck+.004,end=shoulder-.004;
    const A=a+margin/(r*pitch),D=d-margin/(r*pitch);
    wedge(a+.0005,d-.0005,back,[[base,r-.023],[end,r-.023,.68]],c);
    // The arris and its narrow reveal give a deep shadow along a joint.
    const rim=(u,v,y,h,z)=>[left(u,y,z),left(v,y,z),left(v,h,z),left(u,h,z)];
    const off=rim(a+.0006,d-.0006,base,end,r-.024);
    const edge=rim(A,D,base+.012,end-.014,r+.001);
    skin(off,edge,grade(c,.79));
    function at(u,v,h){
      const y=lerp(base+.012,end-.014,v);
      const bevel=clamp(min(u,1-u,v,1-v)*53);
      const z=r+.001+h*bevel;
      return [lerp(edge[0][0],edge[1][0],u),y,z];
    }
    carving(field,detail?(middle?272:70):(middle?22:8),detail?(middle?126:106):(middle?10:11),at,c);
  }
  function moulding(a,d,bottom,detail,c){
    const dir=bottom?-1:1,start=bottom?neck:shoulder,end=bottom?deck:coping;
    const y=t=>start+dir*t,inner=screen-.29;
    const run=abs(end-start),steps=detail?14:5;
    // Zero tint marks the curved opening. The cut ends meet the exact
    // boundary of the petal mesh, with no second surface underneath.
    const profile=[
      [y(.002),ledge-.18,.68],[y(.021),ledge-.149,.89],[y(.028),ledge-.149,.97],
      [y(.031),ledge-.143,.69],
      ...row(steps,i=>{
        const t=(i+1)/steps*PI*.5;
        return [y(.194-.163*cos(t)),ledge-.143+.134*sin(t),0];
      }),
      [y(.199),ledge-.009,.69],[y(.207),ledge,.94],[y(run-.018),ledge,1],
      [end,ledge-.012,1.04]
    ];
    if(bottom){
      profile.reverse();
      for(let j=profile.length-1;j>0;j--)profile[j][2]=profile[j-1][2];
    }
    wedge(a,d,inner,profile,c);
    // The roll under the cap is a quarter oval. Individual petals are
    // displaced along the curved surface rather than on a vertical plane.
    for(let j=round((1+a)*8);j<round((1+d)*8);j++){
      const at=(u,v,h)=>{
        const t=PI*.5*v,f=h*min(1,v*18,(1-v)*18,u*22,(1-u)*22);
        const z=ledge-.143+(.134+f)*sin(t);
        return left(-1+(j+u)/8,y(.194-(.163+f)*cos(t)),z);
      };
      batch(lotus.detail);
      if(detail)patch(15,steps,(u,v)=>at(u,v,lotus.lift(u,v)),c,1,1,bottom);
      else patch(1,steps,(u,v)=>at(u,v,0),grade(c,.98),1,1,bottom);
      batch(grain);
    }
  }
  function wall(a,d,detail,seed){
    const tone=k=>mix(grey,stone,.22+hash(k,seed)*.72);
    if(a===-1)register(-1,-cut,vajra,detail,tone(1));
    if(d===1)register(cut,1,bell,detail,tone(2));
    if(d>0&&a<0)register(-cut,cut,plate,detail,tone(3));
    moulding(a,d,true,detail,tone(4));
    moulding(a,d,false,detail,tone(5));
  }
  function peg(){
    block(0,topRadius-.015,.369,.74,coping-.216,.336,grey,.016,.012);
  }
  function fragment(){
    frame(0,0,-screen,0,()=>{
      wall(-1,1,true,1);
      for(const dir of both){
        frame(0,0,0,dir*bay,()=>wall(dir<0?cut:-1,dir<0?1:-cut,true,dir+2));
        frame(0,0,0,dir*bay/2,peg);
      }
    });
  }
  function drum(side){
    frame(side*span,0,0,0,()=>{
      for(let j=0;j<12;j++){
        frame(0,0,0,(j+.5)*bay,()=>wall(-1,1,false,j+side*19));
        if(j!==(side<0?3:9))frame(0,0,0,j*bay,peg);
      }
    });
  }

  // A rounded square, not a turned baluster. On each face half petals
  // turn the corner to meet the next full petal. Dimensions follow fig. 67.
  function capital(upper,c,fine){
    const base=upper?1.954:1.895,end=upper?2.115:1.653;
    const r0=upper?.195:.186,r1=.26;
    function petal(u,v){
      const t=upper?v:1-v,a=abs(4*u-2),d=min(a,2-a),tip=1-d*d*.62-d*.31;
      const w=t-tip,p=clamp(1-abs(w)*8),vein=clamp(1-abs(w+.164)*11);
      const roll=sin(PI*t);
      const r=lerp(r0,r1,1-(1-t)**3)+roll*(.008*(1-d)-.011*p+.004*vein);
      const y=lerp(base,end,t);
      return [(2*u-1)*r,y,r,1-.18*p-.062*d+.051*vein];
    }
    for(let j=0;j<4;j++)frame(0,0,0,j*PI/2,()=>{
      patch(fine?48:16,fine?16:7,petal,(u,v,i,k,p)=>grade(c,p[3]),.53,.31);
    });
    close(rectangle(0,0,.52,.52,end),grade(c,upper?.86:.68),!upper);
    close(rectangle(0,0,r0*2,r0*2,base),grade(c,.73),upper);
  }
  function pillar(c,fine=false){
    if(!fine)block(0,.137,.848,.612,.197,.316,grade(c,.726),.026,.009);
    block(0,0,.372,.372,.509,1.144,grade(c,.91),.018);
    capital(false,c,fine);
    const cuts=[
      [1.895,.189],[1.913,.177,.82],[1.935,.177,.79],[1.954,.186,.92]
    ];
    let prev;
    for(const [y,r,t] of cuts){
      const q=rectangle(0,0,r*2,r*2,y,.045);
      if(prev)skin(prev,q,grade(c,t));
      prev=q;
    }
    for(let i=0;i<4;i++)frame(0,0,0,i*PI/2,()=>{
      for(let k=-1;k<=1;k++)ovoid(k*.093,1.925,.172,.052,.034,.023,
        grade(c,.835),fine?12:6,fine?7:4);
    });
    capital(true,c,fine);
    block(0,0,.372,.372,2.115,.6,c,.021,.017);
  }
  // End joint and petalled knob facing both in and out of the enclosure.
  function boss(c,fine){
    const y=1.332;
    const shape=(u,v)=>{
      const r=.014+.108*v,a=u*TAU,petal=cos(a*8);
      const z=.158+.036*sqrt(1-v*v)+.013*petal*sin(PI*v)**2
        +.013*clamp(1-abs(v-.84)*10);
      return [r*sin(a),y+r*cos(a),z];
    };
    patch(fine?72:16,fine?14:4,shape,(u,v)=>grade(c,.88+.115*cos(u*TAU*8)*sin(PI*v)),.51,.29);
    ovoid(0,y,.201,.028,.028,.014,c,fine?20:7,fine?8:4);
    if(fine)for(let i=0;i<8;i++){
      const a=i*PI/4;
      pipe([[.033*sin(a),y+.033*cos(a),.201,.004],
        [.064*sin(a),y+.064*cos(a),.203,.005],[.093*sin(a),y+.093*cos(a),.185,.003]],
        .005,grade(c,1.05),6);
    }
  }
  function intermediate(c,fine){
    const profile=[
      [deck,.167],[.866,.168,.79],[.968,.139,.91],[1.009,.102,.92],
      [1.037,.099,.775],[1.17,.099,.973],[1.191,.132,.78],
      [1.237,.136,.91],[1.292,.169,.99],[1.33,.169,.97]
    ];
    let old;
    for(const [y,r,t]of profile){
      const edge=rectangle(0,0,r*2,r*1.94,y,.019);
      if(old)skin(old,edge,grade(c,t),1.043);
      else close(edge,grade(c,.74),true);
      old=edge;
    }
    close(old,c);
    for(let j=0;j<4;j++)frame(0,0,0,j*PI/2,()=>{
      block(0,.101,.104,.012,1.059,.089,grade(c,.72),.004);
      block(0,.108,.072,.011,1.07,.068,grade(c,.9),.004);
      if(j%2===0){
        ovoid(0,1.328,.125,.138,.139,.054,c,fine?24:9,fine?11:5);
        boss(c,fine);
      }
    });
  }
  function barStone(length,c){
    const section=(x,r)=>rectangle(0,0,r*2,r*2,x,r*.58)
      .map(([a,x,b])=>[x,1.46+b,a]);
    let prev;
    for(const [x,r]of[[.0015,.136],[.008,.142],[length-.012,.142],[length,.136]]){
      const next=section(x,r);
      if(prev)skin(prev,next,c);
      else close(next,grade(c,.81),true);
      prev=next;
    }
    close(prev,c);
  }
  function crosspiece(distance,c,fine=false){
    intermediate(c,fine);
    barStone(distance/2-.124,c);
    frame(0,0,0,PI,()=>barStone(distance/2-.124,grade(c,.976)));
  }
  function intersection(side,k){
    return side<0?(k===2||k===4):(k===8||k===10);
  }
  const foot=.189,mid=foot+.08,toe=mid+.85;
  function corner(side,k,s,meet=true){
    if(meet&&intersection(side,k)){
      return [0,Math.sign(cos(k*bay))*((rail+s)*sqrt(2)-span)];
    }
    const angle=k*bay,r=(rail+s)/cos(bay/2);
    return [side*span+r*sin(angle),r*cos(angle)];
  }
  function deckStrip(side,j){
    const face=hash(side,j,18),c=mix(dark,grey,.35+face*.29);
    function end(k,d,join){
      const p=corner(side,k,d,join);
      return y=>[p[0],y,p[1]];
    }
    function run(d,y,e,h,colour,join=true){
      const p=end(j,d,join)(y),q=end(j+1,d,join)(y);
      const u=end(j,e,true)(h),v=end(j+1,e,true)(h);
      const rising=h>y;
      // Each dressed slab is slightly darker against the next.
      const n=rising?2:4;
      for(let i=0;i<n;i++){
        const a=i/n+(.00055),b=(i+1)/n-(.00055);
        const tint=grade(colour,.96+hash(i,j)*.083);
        const p1=mix(p,q,a),q1=mix(p,q,b),u1=mix(u,v,a),v1=mix(u,v,b);
        if(rising)quad(p1,q1,v1,u1,grade(tint,.705),1.19);
        else quad(u1,v1,q1,p1,grade(tint,.972),.89);
        for(const r of [i/n,(i+1)/n]){
          const a=r===i/n?p1:q1,b=r===i/n?u1:v1;
          quad(mix(p,q,r),a,b,mix(u,v,r),grade(tint,.63));
        }
      }
    }
    batch(paving);
    run(ledge-.004-rail,deck,foot,deck,grade(c,1.17),false);
    batch(grain);
    run(foot,.509,foot,deck,c);
    run(foot,.509,mid,.509,grade(c,1.065));
    run(mid,.197,mid,.509,grade(c,.93));
    run(mid,.197,toe,.197,grade(c,1.085));
    run(toe,-.01,toe,.197,grade(c,.874));
  }
  function rails(side){
    const gap=side<0?3:9;
    for(let k=0;k<12;k++){
      if(k===gap)continue;
      const [x,z]=corner(side,k,0),shared=intersection(side,k);
      if(!shared||side<0)frame(x,0,z,shared?0:k*bay,()=>
        pillar(mix(grey,stone,.25+hash(k,side)*.61)));
      if(k===gap-1)continue;
      const [u,v]=corner(side,k+1,0);
      frame((x+u)/2,0,(z+v)/2,atan2(z-v,u-x),
        ()=>crosspiece(hypot(x-u,z-v),mix(grey,stone,hash(k,side,8))));
      deckStrip(side,k);
    }
    // The inward sides terminate at a common post on each end of a single
    // paved saddle rather than running through the other enclosure.
    const p=(k,s,join)=>{const [x,z]=corner(side,k,s,join);return [x,deck,z];};
    const inner=k=>p(k,ledge-.004-rail,false);
    for(const k of [gap-1,gap+1]){
      const loop=[p(k,foot,true),inner(k),inner(gap),[0,deck,0]];
      if(k===gap-1&&side<0||k===gap+1&&side>0)loop.reverse();
      batch(paving);
      close(loop,grade(grey,.86));
      batch(grain);
    }
  }
  function detachedRail(){
    const w=corners*sin(bay/2);
    for(const d of both){
      const x=d*(w+.196)/2;
      block(x,0,w+.195,2.17,0,.197,grade(grey,.81),.005,.007);
      block(x,-.405,w+.195,1.341,.197,.312,grade(grey,.889),.006,.008);
      block(x,-.437,w+.195,1.252,.509,.306,grade(grey,.93),.005,.005);
      frame(w*d,0,0,0,()=>pillar(d<0?stone:grey,true));
    }
    crosspiece(w*2,mix(grey,stone,.64),true);
  }

  // Sections through an animal vary in width, depth and centre. The
  // bellies, thighs and heads are hand-shaped in separate runs of stone.
  function sculpture(path,c,fine,standing=true,x=0,small=false){
    const n=small?(fine?13:7):(fine?27:12),m=(path.length-1)*(fine?3:1);
    function profile(t){
      const p=t*(path.length-1),i=min(floor(p),path.length-2),u=p-i;
      const a=path[max(i-1,0)],b=path[i],d=path[i+1],e=path[min(i+2,path.length-1)];
      return b.map((s,j)=>j===0?lerp(s,d[j],u):
        s+.5*u*(d[j]-a[j]+u*(2*a[j]-5*s+4*d[j]-e[j]+u*(3*(s-d[j])+e[j]-a[j]))));
    }
    const cuts=row(m+1,j=>profile(j/m));
    function point(t,v,i,j){
      const [l,w,z,r]=cuts[j],u=TAU*(t+.5);
      const wear=1+(noise(cos(u)*7+l*9,sin(u)*8+l*11,38)-.5)*(small?.036:.048);
      const f=x+w*wear*sin(u),y=z+r*wear*cos(u);
      return standing?[f,l,y]:[f,y,l];
    }
    const stain=(u,v,i,j,p)=>{
      const dry=clamp((p[1]-.07)*2.1),age=noise(p[0]*12+p[1]*2,p[1]*5-p[2]*4,27);
      return grade(c,.73+dry*.215+.095*age+(standing?0:-cos(u*TAU)*.09));
    };
    patch(n,m,point,stain,small?.59:1.47,small?.925:1.62,!standing);
    close(row(n,k=>point(k/n,0,k,0)),grade(c,.71),standing);
    close(row(n,k=>point(k/n,1,k,m)),c,!standing);
  }
  function ram(c,fine){
    const edge=grade(c,.64),shadow=grade(c,.73);
    block(0,-.056,.642,1.358,-.043,.119,grade(c,.736),.031,.011);
    // The solid web cut below the belly survives between the four legs.
    block(0,-.087,.187,.824,.073,.441,shadow,.04,.027);
    if(fine)for(const d of both){
      for(let i=-2;i<=2;i++){
        const h=abs(i),z=-.117+.091*i;
        pipe([[.095*d,.101,-.123,.004],[.096*d,.171,-.106+.036*i,.008],
          [.097*d,.225-.008*h,z,.006],[.095*d,.301-.038*h,z+.029*i,.002]],
          .004,grade(c,.823),5);
      }
    }
    sculpture([
      [-.708,.06,.615,.078],[-.677,.171,.613,.176],[-.579,.264,.603,.259],
      [-.382,.278,.606,.288],[-.107,.264,.602,.28],[.185,.252,.601,.261],
      [.328,.238,.621,.254],[.431,.207,.683,.26],[.535,.181,.798,.229],
      [.62,.154,.907,.179],[.718,.141,.946,.154],[.79,.128,.94,.147],
      [.888,.084,.904,.112],[.933,.059,.875,.069],[.945,.032,.873,.047],[.949,.005,.873,.006]
    ],c,fine,false);
    for(const d of both){
      const rear=[
        [.074,.096,-.539,.096],[.125,.09,-.54,.082],[.245,.08,-.557,.078],
        [.407,.086,-.573,.112],[.546,.107,-.533,.141],[.666,.086,-.505,.119],[.724,.035,-.471,.041]
      ];
      const leg=[
        [.074,.09,.265,.106],[.117,.081,.254,.098],[.245,.078,.254,.088],
        [.366,.091,.263,.114],[.479,.096,.261,.142],[.597,.091,.261,.092],[.676,.027,.239,.033]
      ];
      for(const p of [rear,leg])sculpture(p,c,fine,true,d*.154,true);
      ovoid(d*.151,.916,.579,.061,.159,.103,shadow,fine?16:8,fine?11:5,.5);
      const arch=[
        [.122,1.041,.694,.062],[.161,1.027,.606,.062],[.189,.975,.537,.059],
        [.204,.91,.49,.053],[.215,.838,.474,.048],[.218,.796,.484,.045],
        [.218,.777,.533,.039],[.218,.792,.572,.043],[.216,.848,.601,.048],
        [.21,.913,.62,.044],[.184,.972,.633,.028]
      ];
      pipe(arch.map(([x,y,z,r])=>[x*d,y,z,r]),.05,c,fine?13:6);
      if(fine){
        pipe([[.126*d,.969,.722],[.134*d,.99,.758],[.125*d,.983,.793]],
          .0065,edge,6);
        ovoid(.132*d,.973,.76,.008,.011,.014,grade(c,.944),10,6);
        pipe([[.1*d,.877,.85],[.084*d,.863,.881],[.069*d,.857,.91],
          [.055*d,.852,.933],[.03*d,.849,.944],[0,.848,.948]],.004,edge,6);
        ovoid(.035*d,.899,.94,.011,.005,.004,shadow,9,5);
      }
    }
  }
  function tiger(c,fine){
    const shadow=grade(c,.7),edge=grade(c,.55);
    block(0,-.034,.829,1.042,-.019,.111,grade(c,.74),.045,.013);
    sculpture([
      [.086,.246,-.124,.318],[.174,.266,-.115,.351],
      [.356,.276,-.093,.35],[.574,.247,-.027,.303],
      [.751,.235,.014,.278],[.888,.24,.022,.264],
      [1.006,.221,.028,.217],[1.063,.15,.054,.155],[1.093,.082,.065,.088]
    ],c,fine);
    pipe([[.014,.32,-.425,.035],[.127,.239,-.427,.037],[.231,.164,-.39,.039],
      [.337,.123,-.32,.035],[.36,.126,-.161,.034],[.335,.148,-.035,.031],
      [.31,.179,.041,.026],[.278,.201,.051,.017]],.032,c,fine?12:5);
    for(const d of both){
      const thigh=[
        [.09,.101,-.279,.128],[.179,.122,-.286,.151],[.277,.145,-.257,.175],
        [.391,.139,-.205,.171],[.487,.102,-.161,.127],[.517,.05,-.142,.083]
      ];
      const shin=[
        [.1,.077,.331,.105],[.156,.089,.317,.114],[.305,.091,.261,.127],
        [.527,.098,.158,.155],[.671,.087,.095,.128],[.748,.056,.079,.088],[.802,.021,.067,.044]
      ];
      sculpture(thigh,c,fine,true,d*.235,true);
      sculpture(shin,c,fine,true,d*.162,true);
      ovoid(d*.242,.137,-.095,.111,.061,.168,c,fine?13:8,fine?7:5);
      ovoid(d*.159,.136,.377,.105,.067,.103,c,fine?15:9,fine?8:5);
      if(fine)for(let j=-1.5;j<=1.5;j++)ovoid(
        d*.159+j*.046,.122,.442-abs(j)*.004,.03,.032,.049,c,10,5);
    }
    sculpture([
      [.068,.163,.945,.147],[.145,.208,.941,.152],[.235,.222,.929,.169],
      [.319,.211,.924,.158],[.386,.192,.919,.146],[.439,.17,.927,.134],
      [.476,.134,.939,.108],[.493,.077,.946,.069],[.498,.021,.948,.021]
    ],c,fine,false);
    for(const d of both){
      ovoid(d*.169,1.044,.105,.064,.067,.059,c,fine?17:8,fine?10:5,.34);
      if(fine){
        ovoid(d*.179,1.047,.15,.036,.043,.021,grade(c,.838),12,7);
        ovoid(d*.138,1.039,.344,.045,.019,.016,shadow,13,7);
        ovoid(d*.137,1.038,.351,.032,.01,.019,c,14,8);
        pipe([[d*.095,1.054,.379,.009],[d*.126,1.058,.343,.014],
          [d*.165,1.023,.326,.009]],.012,c,7);
        pipe([[0,.915,.498],[d*.069,.912,.493],[d*.128,.908,.476],
          [d*.169,.91,.438],[d*.192,.917,.386],[d*.211,.914,.319],
          [d*.214,.91,.299]],.0056,grade(c,.618),6);
        for(let j=0;j<4;j++){
          const x=.03*j+.014;
          pipe([[x*d,.918,.496-x*x],[x*d,.927,.498-x*x]],.0031,shadow,5);
        }
      }
    }
    ovoid(0,1.014,.475,.073,.028,.029,grade(c,.825),fine?18:8,fine?10:5);
    if(fine)for(const d of both)
      ovoid(.037*d,1.015,.501,.011,.009,.009,edge,9,5);
  }
  function flock(side){
    batch(weather);
    const plan=[
      [.984,8.264,-43],[14.686,7.506,45],[17.531,2.724,75],
      [17.531,-2.724,105],[14.617,-7.432,135],[9.831,-10.342,165],
      [4.402,-10.342,195],[1.034,-8.271,223]
    ];
    for(let j=0;j<plan.length;j++){
      const [x,z,a]=plan[j];
      const c=mix(grey,stone,.32+hash(j,side)*.63);
      frame(side*x,0,z,side*a*PI/180,()=>(j%2?tiger:ram)(c,!j||j===7));
    }
    batch(grain);
  }

  // A na-eodu, the worn mask on an offering-table drum. Plate 5 on page
  // 60 of the comparative study shows a low rounded ring beneath the
  // spreading mouth. The fine curls and the eyes are interpretive.
  function maskArt(f){
    const {spot,stroke,shape,coil,local,bar}=f;
    shape([13,56,17,34,37,19,78,13,124,18,142,42,143,62,126,82,124,89,
      113,106,78,118,47,108,36,91,27,74],3.1,10);
    for(const d of both)local(80,0,d,1,0,()=>{
      stroke([0,160,23,155,42,140,50,126,53,111,51,96,39,82],5.9,18);
      stroke([0,164,25,159,46,142,55,121],1.7,-3);
      for(let k=0;k<5;k++){
        const x=k*10.2;
        stroke([9+x,48,10+x*.87,39,6+x*.87,29,9+x*.74,17+k*1.5,11+x*.75,12+k*1.6],
          2.84,18);
      }
      shape([7,58,12,42,24,36,32,20,37,12,38,25,32,39,20,49,17,59],
        2.2,23);
      stroke([12,53,25,40,31,31],1.9,6,true);
      stroke([18,49,16,39,12,35],2.5,25);
      stroke([32,30,44,21],2.9,23);
      spot(30,61,12,10,20);
      stroke([17,61,32,56,44,50,57,54,59,63,52,74],3.7,22);
      spot(29,65,6.6,6.6,24);
      stroke([21,72,31,74,39,68],2.5,-7);
      coil(47,74,10,.3,6,2.4,19);
      spot(11,78,9,6,23);
      stroke([6,80,14,78],1.8,-6);
      stroke([0,89,15,88,26,87,36,82,40,78],3.9,22);
      stroke([0,95,16,95,29,91,38,86],4.68,-8);
      stroke([0,103,15,104,28,99,34,96],3.85,18);
      for(let j=0;j<3;j++)bar([4+j*7,91,4+j*7,96],2.5,19-j);
      coil(22,112,12,3.36,-6.89,3.4,21);
      stroke([1,118,9,125,21,128,32,123],3.1,21);
    });
    spot(80,69,7.3,14,26);
    spot(80,88,12,6,23);
  }
  const mask=relief(244,174,1.65,f=>f.local(42,0,1,1,0,()=>maskArt(f)));
  function bearing(fine,c){
    const bottom=.142,top=.69,belt=.244,h=.344,n=fine?60:16;
    const y=v=>belt+h*v;
    function turn(d){
      const a=d<0?bottom:top;
      const profile=[
        [0,.266],[.013,.28],[.023,.285],[.028,.276],
        [.077,.306],[.088,.32],[.099,.32],[.104,.311]
      ].map(([v,r],j)=>[a-v*d,r,j===3||j===6?.775:.938]);
      if(d>0)profile.reverse();
      course(0,0,n,profile,c,0);
      if(fine){
        for(let k=0;k<42;k++)frame(0,0,0,k*TAU/42,()=>{
          ovoid(0,a-d*.056,.29,.016,.026,.016,grade(c,.879),8,5,.22*d);
        });
      }
    }
    turn(-1);turn(1);
    for(let k=0;k<4;k++)frame(0,0,0,k*PI/2,()=>{
      const radius=v=>.303+.037*sin(PI*v);
      // Match the curve of the drum on every side of the mask.
      const at=(u,v,z)=>{
        const a=(u-.5)*PI/2,r=radius(v)+z*min(1,u*18,(1-u)*18,v*14,(1-v)*14);
        return [r*sin(a),y(v),r*cos(a)];
      };
      carving(mask,fine?105:7,fine?75:4,at,c);
    });
  }
  function table(){
    for(let j=-1;j<=1;j++)block(1.21*j,0,1.205,2.015,-.037,.179,
      mix(dark,grey,.72+.09*j),.009,.009);
    bearing(false,grade(grey,.74));
    for(const d of both)for(const s of both)
      frame(1.29*d,0,.582*s,0,()=>bearing(false,grade(grey,s>0?.951:.827)));
    block(0,0,3.294,1.889,.69,.471,mix(grey,stone,.465),.022,.019);
  }
  function marker(){
    // An octagonal shaft with pierced lugs and a bead below the finial.
    course(0,0,8,[
      [-.034,.51],[.161,.513,.805],[.204,.478],[.263,.477],
      [.319,.358],[.376,.342,.842],[.439,.419],[.48,.412],
      [.544,.309,.923],[.564,.281,.79],[.628,.275,.974],
      [.685,.197],[2.184,.16],[2.222,.225,.818],[2.282,.264],
      [2.319,.26],[2.34,.224,.83],[2.376,.259],[2.405,.29],
      [2.438,.288],[2.456,.213,.816]
    ],grey);
    for(const d of both)pipe([[d*.138,1.612,0],[d*.247,1.65,0],[d*.257,1.736,0],
      [d*.222,1.805,0],[d*.139,1.822,0]],.043,stone,8);
    for(let i=0;i<12;i++)frame(0,0,0,i*TAU/12,()=>{
      ovoid(0,2.334,.229,.053,.035,.024,grey,7,4);
      ovoid(0,.287,.406,.083,.05,.038,grey,7,4,-.58);
    });
    course(0,0,12,[
      [2.447,.137],[2.51,.159,.955],[2.571,.159],[2.646,.119],
      [2.713,.051],[2.757,.018]
    ],stone,0);
  }

  // The exhibit has no live shadow pass. Project the actual upper terrace
  // stones into a small height field along the display light. Only the grass
  // and level paving need a second UV set. Fine sculpture uses vertex shade.
  const paving={},meadow={};
  function sunlight(){
    const W=768,H=512,s=16,dx=384,dy=270;
    const D=new Float32Array(W*H);
    const X=(x,y)=>s*(x-.625*y)+dx,Z=(z,y)=>s*(z-.5*y)+dy;
    for(const [map,q]of batches){
      if(map===meadow)continue;
      const p=q.p,idx=q.indices;
      for(let j=0;j<idx.length;j+=3){
        const a=3*idx[j],d=3*idx[j+1],e=3*idx[j+2];
        const h=p[a+1],k=p[d+1],l=p[e+1];
        if(max(h,k,l)<.03)continue;
        const x=X(p[a],h),z=Z(p[a+2],h);
        const u=X(p[d],k)-x,v=Z(p[d+2],k)-z;
        const r=X(p[e],l)-x,t=Z(p[e+2],l)-z;
        const area=u*t-v*r;
        if(abs(area)<.00001)continue;
        const x0=ceil(x+min(0,u,r)),x1=floor(x+max(0,u,r));
        const y0=ceil(z+min(0,v,t)),y1=floor(z+max(0,v,t));
        for(let m=y0;m<=y1;m++)for(let n=x0;n<=x1;n++){
          const b=((n-x)*t-(m-z)*r)/area,c=((m-z)*u-(n-x)*v)/area;
          if(b>=0&&c>=0&&b+c<=1){
            const i=m*W+n;
            D[i]=max(D[i],h+(k-h)*b+(l-h)*c);
          }
        }
      }
    }
    for(const [map,q]of batches){
      const p=q.p,walk=map===paving;
      if(walk||map===meadow){
        const data=new Uint8Array(W*H);
        const high=(walk?deck:0)+.064;
        for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
          const k=j*W+i;
          let bright=0;
          for(let t=-1;t<=1;t++){
            const l=k+t*W,w=t?1:2;
            bright+=w*((D[l-1]<high)+2*(D[l]<high)+(D[l+1]<high));
          }
          data[k]=26+round(229*bright/16);
        }
        const ao=new T.DataTexture(data,W,H,T.RedFormat);
        ao.channel=1;ao.minFilter=ao.magFilter=T.LinearFilter;ao.needsUpdate=true;
        q.surface=material(walk?grain:grass).clone();
        q.surface.aoMap=ao;
        q.shadow=[];
        for(let j=0;j<p.length;j+=3){
          const y=p[j+1];
          q.shadow.push((X(p[j],y)+.5)/W,(Z(p[j+2],y)+.5)/H);
        }
      }else{
        const dose=map===weather?.123:map===grain?.057:.068;
        for(let j=0;j<p.length;j+=3){
          const y=p[j+1],i=floor(X(p[j],y))+floor(Z(p[j+2],y))*W,h=y+.102;
          const shade=1-dose*((D[i]>h)+(D[i+1]>h)+(D[i+W]>h)+(D[i+W+1]>h));
          for(let k=0;k<3;k++)q.color[j+k]*=shade;
        }
      }
    }
  }

  // A small repeat of individually scored blades over a changing colour
  // field. The covering crops the base of the turf just behind the cap.
  function turf(){
    const bytes=new Uint8Array(65536*4);
    for(let i=0;i<65536;i++){
      const x=i&255,y=i>>8;
      const t=178+55*(hash(x,y,13)-.5)+67*(noise(x/9,y/9,7)-.5);
      bytes.set([t-1,t,t-8,255],i*4);
    }
    for(let j=0;j<18200;j++){
      const x=hash(j,19)*256,y=hash(j,41)*256;
      const lean=hash(j,5)-.53,h=3+hash(j,27)*9,v=123+hash(j,82)*125;
      for(let i=0;i<h;i++){
        const ux=round(x+lean*i+.041*i*i),uy=round(y+i);
        const k=((ux&255)+((uy&255)<<8))*4;
        const value=(v+bytes[k])*.5;
        bytes[k]=value+4;bytes[k+1]=value;bytes[k+2]=value-7;
      }
    }
    return texture(256,256,bytes,true);
  }
  const grass=turf();
  function hue(x,z,side){
    const t=.68*noise(x*.56,z*.56,5+side)+.32*noise(x*1.47,z*1.47,13+side);
    const season=clamp(t*2.35-.84+side*.019);
    return grade(mix(moss,ochre,season),.86+noise(x*.43,z*.53,2)*.25);
  }
  function tuft(x,y,z,size,tone,seed){
    const s=hash(seed,17)-.5,d=hash(seed,21)-.5;
    const p=vertex([x-size*.155,y,z-size*.094],grade(tone,.734),0,0);
    vertex([x+size*.147,y,z+size*.101],grade(tone,.866),1,0);
    vertex([x+s*size,y+size*1.11,z+size*d],grade(tone,1.31),.48,1);
    tri(p,p+1,p+2);
  }
  function mound(side){
    batch(grass);
    const n=92,m=24,start=b.p.length/3;
    const height=6.5-coping+.067,base=ledge-.087;
    const R=(base*base+height*height)/(2*height);
    const angle=Math.acos(1-height/R);
    function point(a,v){
      const u=angle*(1-v),r=R*sin(u),x=r*sin(a),z=r*cos(a);
      const crest=sin(PI*v);
      const swell=(noise(x*.72,z*.72,3+side)-.51)*.117*crest;
      const ripples=(sin(6*a+side)*.094+cos(3*a+side)*.055)*crest;
      const X=x+swell+ripples*sin(a),Z=z+ripples*cos(a);
      const y=6.5+R*(cos(u)-1)+swell;
      return [X,y,Z];
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const v=j/m,p=point(i*TAU/n,v);
      const tone=grade(hue(p[0],p[2],side),.776+.253*clamp(v*7));
      vertex(p,tone,p[0]*.482,p[2]*.482);
    }
    const high=vertex([0,6.5,0],hue(0,0,side),0,0);
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=start+j*n+i,d=start+j*n+(i+1)%n;
      if(j===m-1)tri(a,d,high);
      else{tri(a,d,a+n);tri(a+n,d,d+n);}
    }
    batch(grain);
    for(let i=0;i<1460;i++){
      const a=hash(i,8+side)*TAU,v=hash(i,34+side)**1.68;
      const [x,y,z]=point(a,v),s=.022+hash(i,90)*.072;
      tuft(x,y-.037,z,s,hue(x,z,side),i);
    }
  }
  function lawn(){
    batch(meadow);
    patch(112,72,(u,v)=>[(u-.5)*40.86,0,12.27-v*24.376],(u,v,i,j,p)=>{
      const [x,,z]=p,X=abs(x),near=hypot(X-span,z);
      const margin=min(20.46-X,z+12,near-9.07,abs(z-10.923)+max(0,abs(X-span)-1.6)-.856);
      const bank=clamp(margin*1.34);
      const shade=.645+.341*bank;
      const c=mix(hue(x,z,0),ochre,.295);
      return grade(c,shade);
    },21,13);
    batch(grain);
    for(let i=0;i<3200;i++){
      const x=(hash(i,9)-.5)*39.43,z=11.98-hash(i,51)*23.46;
      if(hypot(abs(x)-span,z)<9.49)continue;
      const h=.021+hash(i,14)*.062;
      tuft(x,-.003,z,h,hue(x,z,0),i);
    }
  }
  function wallLine(length){
    block(0,0,length,.423,-.021,2.862,grade(dark,.695));
    for(let i=0;i<6;i++){
      const n=round(length/(1.85+.41*hash(i,91)));
      const d=length/n;
      for(let j=0;j<n;j++){
        const c=grade(grey,.657+hash(j,i,8)*.191);
        block((j+.5)*d-length*.5,0,d-.015,.508+hash(i,j,1)*.04,
          .47*i,.463,c,.011,.01);
      }
    }
    const n=ceil(length/1.94);
    for(let j=0;j<n;j++){
      const d=length/n;
      block((j+.5)*d-length*.5,0,d-.005,.639,2.822,.178,
        grade(grey,.848+.078*hash(j,8)),.007,.022);
    }
  }
  function stair(){
    for(let j=0;j<5;j++)block(0,12.697+j*.296,2.226,.308,-.923,.77-j*.162,
      grade(grey,.943-.027*j),.007,.008);
    for(const d of both){
      // A continuous stone cheek curves into the top step.
      const x=1.231*d;
      block(x,13.26,.253,1.566,-.923,.205,dark,.017,.008);
      const loop=[
        [12.455,-.726],[12.455,-.016],[12.507,.106],[12.584,.161],
        [12.72,.176],[12.832,.159],[12.946,.081],[13.883,-.607],
        [13.924,-.694],[13.924,-.726]
      ];
      const edge=t=>loop.map(([z,y])=>[x+t,y,z]);
      const a=edge(-.115),e=edge(.115);
      skin(a,e,grade(grey,.83),1.117);
      close(a,grade(grey,.835),true);close(e,grade(grey,.94));
    }
  }
  function upperCourt(){
    // The turf is the upper face of this open plinth. A second horizontal
    // cap just under it would shimmer at the distance of the plan view.
    const plinth=rectangle(0,.082,40.86,24.376,-.939);
    skin(plinth,rectangle(0,.082,40.86,24.376,0),grade(dark,.52),1.11);
    close(plinth,grade(dark,.44),true);
    lawn();
    frame(0,0,-11.833,0,()=>wallLine(40.852));
    for(const d of both)frame(20.119*d,0,-.617,PI/2,()=>wallLine(21.807));
    for(let j=-10;j<=10;j++){
      const x=j*1.946,c=grade(grey,.876+hash(j,13)*.139);
      block(x,12.505,1.934,.362,-.94,.666,c,.009,.009);
      block(x,12.515,1.937,.491,-.278,.279,grade(c,.944),.006,.012);
    }
    for(const d of both){
      frame(d*span,0,0,0,()=>{mound(d);stair();});
      drum(d);
      rails(d);
      flock(d);
      frame(d*span,0,10.986,0,table);
      frame(d*17.918,0,10.026,0,marker);
    }
    sunlight();
  }

  object('terrace',upperCourt);
  object('panel',fragment);
  object('petals',()=>{
    frame(0,-neck-.017,-ledge,0,()=>moulding(-.25,.25,true,true,grey));
    frame(0,-shoulder+.017,-ledge,0,()=>moulding(-.25,.25,false,true,stone));
  });
  object('enclosure',detachedRail);
  object('support',()=>bearing(true,mix(grey,stone,.47)));

  const views=[];
  function view(group,ko,en,text,translation,position,target,fov,mode='orbit'){
    views.push({label:[ko,en],note:[text,translation],position,target,fov,mode,
      hide:root.children.filter(o=>o.name!==group).map(o=>o.name)});
  }
  view('terrace','쌍릉의 윗단','Upper terrace',
    '서쪽 현릉과 동쪽 정릉의 봉분은 높이가 약 6.5m입니다. 앞에는 상석이 하나씩 놓였습니다.',
    'Hyeolleung in the west and Jeongneung in the east rise about 6.5 m. An offering table stands before each mound.',
    [-12.1,27.8,35.21],[-.66,-.32,3.68],45.7);
  view('terrace','두 난간의 이음','Joined railings',
    '마주 보는 두 모서리의 간격은 약 50cm입니다. 난간은 안쪽을 비우고 앞뒤에서 한 기둥을 함께 씁니다.',
    'Only about 50 cm separates the nearest corners. The railings omit the inner spans and share a post at each end.',
    [0,42,2.9],[0,.9,.84],41.5);
  view('terrace','남쪽의 석양','Stone rams',
    '앞쪽 이음부에 선 두 마리의 뿔이 귀 뒤로 굽어 내립니다. 배 아래에는 돌을 남겨 네 다리를 이었습니다.',
    'Two rams stand at the southern junction. Their horns curve down behind the ears. A web of stone connects the legs.',
    [-.36,1.45,11.96],[0,1.07,7.76],43,'look');
  view('terrace','북쪽의 석호','Seated tigers',
    '뒤쪽 석호는 앞발을 내밀고 고개를 듭니다. 각 봉분 둘레에 호랑이와 양이 네 마리씩 번갈아 섭니다.',
    'At the back, seated tigers lift their heads and extend their forepaws. Four tigers alternate with four rams around each mound.',
    [.16,1.15,-11.28],[-.04,.946,-8.29],52,'look');
  view('terrace','병풍석 곁의 돌길','Inside the railing',
    '난간과 병풍석 사이의 폭은 도면에서 약 1.16m입니다. 돌길을 따라 구름무늬와 연꽃 띠가 이어집니다.',
    'The plan gives about 1.16 m between screen and railing. A procession of clouds and lotus borders follows the paving.',
    [7.26,2.279,7.539],[4.81,1.774,6.478],59,'look');
  view('panel','병풍석 한 면','A screen bay',
    '열두 면 가운데 한 면을 떼어 보입니다. 구름 아래에는 지초무늬가 흐르고 양쪽 모서리에는 인석이 돌출합니다.',
    'One of twelve sides. Auspicious plant scrolls run below the clouds. A stone projects over each corner.',
    [.55,1.97,5.06],[.029,1.767,-.10],38.75);
  view('panel','구름 위 십이지신','Zodiac guardian',
    '관을 쓴 인물이 두 손으로 홀을 쥐었습니다. 관에 동물을 새겼는지에 관해서는 연구마다 해석이 다릅니다.',
    'A robed figure holds a tablet in both hands. Scholars differ on whether the crown once showed a zodiac animal.',
    [.38,1.913,3.14],[0,1.8,.021],15.6);
  view('panel','영탁과 영저','Bell and vajra',
    '모서리 왼쪽 영탁의 종 모양 자락에는 소용돌이 세 개가 보입니다. 오른쪽 영저는 위아래가 대칭입니다.',
    'Three spirals decorate the flared skirt of the bell on the left. The vajra on the right has matching upper and lower prongs.',
    [3.09,2.178,4.355],[1.696,1.71,.017],14.6);
  view('petals','마주 보는 연꽃잎','Opposing lotuses',
    '윗돌 아랫면과 받침돌 윗면을 가까이 모았습니다. 둥글게 꺾인 돌에 꽃잎을 새긴 깊이는 추정했습니다.',
    'The underside of the cap and the top of the base are brought together for comparison. Relief depth on the curved stone is estimated.',
    [.32,.067,1.645],[0,.061,-.097],36.7);
  view('enclosure','난간 한 칸','A railing span',
    '도면 속 큰 기둥은 폭 37.2cm, 연꽃 장식은 폭 52cm입니다. 난간돌 두 개가 작은 받침 위에서 만납니다.',
    'The drawing gives a 37.2 cm shaft and a 52 cm lotus collar. Two stone rails meet on a short central support.',
    [1.66,2.39,5.77],[.12,1.105,.14],41.5);
  view('support','고석의 나어두','Ring-bearing mask',
    '상석 받침 수는 네 개와 다섯 개로 기록이 갈립니다. 다섯 개로 재구성하고 마모된 두 뿔과 고리를 추정했습니다.',
    'Accounts differ between four and five drums per table. The model uses five. The worn horns and ring are interpreted from a photograph.',
    [.256,.549,1.426],[0,.397,.084],30.3);
  return {root,views,caption:[
    '개성 현릉과 정릉의 윗단과 석조 장식을 조사 도면과 사진에 따라 재구성했습니다.',
    'Stonework on the upper terrace at Hyeolleung and Jeongneung in Kaesong, interpreted from survey drawings and photographs.'
  ]};
}

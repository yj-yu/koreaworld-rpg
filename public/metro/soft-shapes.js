// Rounded, turned and bent shapes for walk-in halls, as an addition to the plain boxes of the station builders.
// Everything goes into one mesh with the attributes of those boxes (position, normal, colour, and in uv the finish of metro-finish.js
// and the height of the floor), so one material and one draw call are enough.
// Shapes are collected in objects. Each object has a near and a far version, and aim() lists only the version that is wanted from where
// the camera is. A chair can so have 200 triangles up close while a hall with 200 chairs stays cheap.
const {PI,cos,sin,hypot,min,max,abs,ceil}=Math;

export function softShapes(T,{base=0,near=9,name='soft-shapes'}={}) {
  const P=[],N=[],C=[],U=[], items=[], m=new T.Matrix4(),own=new T.Matrix4(),group=new T.Matrix4(),e=new T.Euler(),v=new T.Vector3(),n=new T.Vector3(),tone=new T.Color(),tones=new Map();
  let item=null, dim=null;
  const colour=hex=>{ let c=tones.get(hex); if(!c) { tone.set(hex); tones.set(hex,c=[tone.r,tone.g,tone.b]); } return c; };
  // Shapes until the next object belong together. reach: from how far away the near version is used.
  function object(x,z,reach=near) { items.push(item={x,z,reach,hi:[],lo:[]}); group.identity(); }
  // The same, with the shapes that follow in metres from this point and turned with it. Their front looks along z.
  function place(x,y,z,yaw=0,reach=near) { object(x,z,reach); group.makeRotationY(yaw); group.setPosition(x,y,z); }
  // o: k finish, rx ry rz own turn, far:false not seen from afar, only:'far' instead of finer shapes, dim:[low,high] light at the foot and at the top.
  // Light is given as the eye sees it: .5 looks half as bright.
  let kind=0, list=null, at=0, spec=null;
  function begin(o,x,y,z) {
    if(!item) object(0,0,Infinity);
    kind=o.k||0; at=P.length/3; spec=o; dim=o.dim||null; list=[];
    own.makeRotationFromEuler(e.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')); own.setPosition(x,y,z); m.multiplyMatrices(group,own);
  }
  function vertex(x,y,z,nx,ny,nz,c,shade=1) {
    v.set(x,y,z).applyMatrix4(m); n.set(nx,ny,nz).transformDirection(m);
    shade=shade===1?1:shade**2.2; P.push(v.x,v.y,v.z); N.push(n.x,n.y,n.z); C.push(c[0]*shade,c[1]*shade,c[2]*shade); U.push(kind,base);
    return P.length/3-1-at;
  }
  const tri=(a,b,c)=>list.push(at+a,at+b,at+c);
  const quad=(a,b,c,d)=>{ tri(a,b,c); tri(a,c,d); };
  function end() {
    if(dim) {
      let low=Infinity,high=-Infinity;
      for(let i=at*3+1;i<P.length;i+=3) { low=min(low,P[i]); high=max(high,P[i]); }
      for(let i=at*3;i<P.length;i+=3) { const f=(P[i+1]-low)/(high-low||1),k=(dim[0]+(dim[1]-dim[0])*f)**2.2; C[i]*=k; C[i+1]*=k; C[i+2]*=k; }
    }
    if(spec.only!=='far') for(const i of list) item.hi.push(i);
    if(spec.far!==false) for(const i of list) item.lo.push(i);
  }
  // A box with rounded edges: as many corner points as a sharp one, the light rolls over the edge.
  // o.r is the radius: 1 cm when not given, none for parts thinner than 2 cm or with o.sharp (12 triangles instead of 44).
  function box(w,h,d,x,y,z,hex,o={}) {
    begin(o,x,y,z);
    const c=colour(hex), q=o.sharp?0:min(o.r??(min(w,h,d)<.02?0:.01),w/2,h/2,d/2), s=[w/2,h/2,d/2], id={};
    for(let a=0;a<3;a++) for(const k of [-1,1]) for(const p of [-1,1]) for(const t of [-1,1]) {
      const g=[0,0,0],b=(a+1)%3,f=(a+2)%3,nn=[0,0,0];
      g[a]=k*s[a]; g[b]=p*(s[b]-q); g[f]=t*(s[f]-q); nn[a]=k;
      const sign=[0,0,0]; sign[a]=k; sign[b]=p; sign[f]=t;
      id[a+''+(sign[0]>0?1:0)+(sign[1]>0?1:0)+(sign[2]>0?1:0)]=vertex(...g,...nn,c);
    }
    const key=(a,sx,sy,sz)=>id[a+''+(sx>0?1:0)+(sy>0?1:0)+(sz>0?1:0)];
    const out=(a,b,c0,d0,nx,ny,nz)=>{ // wind it so that it faces nx, ny, nz
      const i=(at+a)*3,j=(at+b)*3,k=(at+c0)*3;
      const ux=P[j]-P[i],uy=P[j+1]-P[i+1],uz=P[j+2]-P[i+2],wx=P[k]-P[i],wy=P[k+1]-P[i+1],wz=P[k+2]-P[i+2];
      n.set(nx,ny,nz).transformDirection(m);
      const f=(uy*wz-uz*wy)*n.x+(uz*wx-ux*wz)*n.y+(ux*wy-uy*wx)*n.z;
      if(d0==null) { if(f>0) tri(a,b,c0); else tri(a,c0,b); } else if(f>0) quad(a,b,c0,d0); else quad(a,d0,c0,b);
    };
    for(let a=0;a<3;a++) for(const k of [-1,1]) {
      const g=(p,t)=>{ const z0=[0,0,0]; z0[a]=k; z0[(a+1)%3]=p; z0[(a+2)%3]=t; return key(a,...z0); }, nn=[0,0,0]; nn[a]=k;
      out(g(-1,-1),g(1,-1),g(1,1),g(-1,1),...nn);
    }
    if(q>.0005) {
      for(let a=0;a<3;a++) { // the edges along axis a
        const b=(a+1)%3,f=(a+2)%3;
        for(const p of [-1,1]) for(const t of [-1,1]) {
          const g=(face,k)=>{ const z0=[0,0,0]; z0[a]=k; z0[b]=p; z0[f]=t; return key(face,...z0); }, nn=[0,0,0]; nn[b]=p; nn[f]=t;
          out(g(b,-1),g(b,1),g(f,1),g(f,-1),...nn);
        }
      }
      for(const sx of [-1,1]) for(const sy of [-1,1]) for(const sz of [-1,1]) out(key(0,sx,sy,sz),key(1,sx,sy,sz),key(2,sx,sy,sz),null,sx,sy,sz);
    }
    end();
  }
  // Turned on a lathe: pairs of radius and height from the foot up. A radius of 0 closes it. sx, sz squash it.
  function turn(profile,x,y,z,hex,o={}) {
    begin(o,x,y,z);
    const c=colour(hex), k=o.n||12, sx=o.sx||1,sz=o.sz||1, full=o.arc??PI*2, from=o.from||0;
    for(let i=0;i<profile.length-1;i++) {
      const [r0,y0,sharp]=profile[i],[r1,y1]=profile[i+1], L=hypot(r1-r0,y1-y0)||1;
      // Smooth across a bend below about 50 degrees, else a sharp edge.
      const flat=[(y1-y0)/L,(r0-r1)/L];
      const bend=(a,b)=>{ if(!b) return flat; const l=hypot(b[1]-a[1],b[0]-a[0])||1,q=[(b[1]-a[1])/l,(a[0]-b[0])/l]; return q[0]*flat[0]+q[1]*flat[1]>.55?[q[0]+flat[0],q[1]+flat[1]]:flat; };
      const n0=i&&!sharp?bend(profile[i-1],profile[i]):flat, n1=i<profile.length-2&&!profile[i+1][2]?bend(profile[i+1],profile[i+2]):flat;
      const row=P.length/3-at;
      for(let j=0;j<=k;j++) {
        const a=from+full*j/k,s=sin(a),q=cos(a);
        vertex(r0*s*sx,y0,r0*q*sz,n0[0]*s/sx,n0[1],n0[0]*q/sz,c); vertex(r1*s*sx,y1,r1*q*sz,n1[0]*s/sx,n1[1],n1[0]*q/sz,c);
      }
      for(let j=0;j<k;j++) {
        const g=row+j*2;
        if(r0>1e-4) tri(g,g+2,r1>1e-4?g+3:g+1);
        if(r1>1e-4) tri(g,g+3,g+1);
      }
    }
    end();
  }
  // A round bar through the given points.
  function tube(points,radius,hex,o={}) {
    begin(o,0,0,0);
    const c=colour(hex), k=o.n||6, L=points.length;
    let side=null;
    const d=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
    for(let i=0;i<L;i++) {
      const p=points[i],from=points[max(0,i-1)],to=points[min(L-1,i+1)];
      d.set(to[0]-from[0],to[1]-from[1],to[2]-from[2]).normalize();
      if(!side) side=abs(d.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0);
      a.crossVectors(d,side).normalize(); b.crossVectors(a,d).normalize(); side.copy(b);
      const q=typeof radius==='function'?radius(i/(L-1)):radius;
      for(let j=0;j<=k;j++) { const u=PI*2*j/k,x=a.x*cos(u)+b.x*sin(u),y=a.y*cos(u)+b.y*sin(u),z=a.z*cos(u)+b.z*sin(u); vertex(p[0]+x*q,p[1]+y*q,p[2]+z*q,x,y,z,c); }
    }
    for(let i=0;i<L-1;i++) for(let j=0;j<k;j++) { const g=i*(k+1)+j; quad(g,g+k+1,g+k+2,g+1); }
    if(o.cap) for(const i of [0,L-1]) { const g=i*(k+1); for(let j=1;j<k-1;j++) i?tri(g,g+j+1,g+j):tri(g,g+j,g+j+1); }
    end();
  }
  // A sheet bent along a line in the z y plane and w wide: chairs, tops, awnings. dish lifts its long edges.
  function sheet(line,w,thick,x,y,z,hex,o={}) {
    begin(o,x,y,z);
    const c=colour(hex), wide=o.across||1, L=line.length, dish=o.dish||0, round=o.round||0;
    const normal=line.map((_,i)=>{ const a=line[max(0,i-1)],b=line[min(L-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1; return [(b[1]-a[1])/l,-(b[0]-a[0])/l]; });
    const face=s=>{ // s 1: the side the normals point to
      const row=P.length/3-at, across=s>0?wide:1;
      for(let i=0;i<L;i++) {
        const [pz,py]=line[i],[nz,ny]=normal[i], off=s>0?0:-thick, width=w/2-(round && (i===0||i===L-1)?round:round&&(i===1||i===L-2)?round*.3:0);
        for(let j=0;j<=across;j++) {
          const t=j/across*2-1, up=dish*t*t*(i&&i<L-1?1:.4), lean=across>1?-t*dish*7:0;
          vertex(t*width,py+ny*(off+up),pz+nz*(off+up),s*lean,s*ny,s*nz,c,1-(across>1?.06*(1-t*t):0));
        }
      }
      for(let i=0;i<L-1;i++) for(let j=0;j<across;j++) { const g=row+i*(across+1)+j; s>0?quad(g,g+1,g+across+2,g+across+1):quad(g,g+across+1,g+across+2,g+1); }
      return row;
    };
    const top=face(1), low=face(-1), at0=q=>[P[(at+q)*3],P[(at+q)*3+1],P[(at+q)*3+2]];
    // The two long edges.
    for(const s of [-1,1]) {
      const row=P.length/3-at, inv=m.clone().invert();
      for(let i=0;i<L;i++) for(const [f,across] of [[top,wide],[low,1]]) { v.fromArray(at0(f+i*(across+1)+(s>0?across:0))).applyMatrix4(inv); vertex(v.x,v.y,v.z,s,0,0,c); }
      for(let i=0;i<L-1;i++) { const g=row+i*2; s>0?quad(g,g+1,g+3,g+2):quad(g,g+2,g+3,g+1); }
    }
    end();
  }
  // A pointed leaf along an arching line, seen from both sides.
  function leaf(points,width,hex,o={}) {
    begin(o,0,0,0);
    const c=colour(hex), L=points.length, d=new T.Vector3(), s=new T.Vector3(), up=new T.Vector3(0,1,0);
    for(const f of [1,-1]) {
      const row=P.length/3-at;
      for(let i=0;i<L;i++) {
        const p=points[i],a=points[max(0,i-1)],b=points[min(L-1,i+1)],t=i/(L-1), q=width*sin(PI*min(1,.12+.88*t))*(1-t*.25);
        d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(); s.crossVectors(d,up); if(s.lengthSq()<1e-4) s.set(1,0,0); s.normalize();
        const nn=new T.Vector3().crossVectors(s,d).multiplyScalar(f);
        for(const k of [-1,1]) vertex(p[0]+s.x*q*k,p[1]+s.y*q*k,p[2]+s.z*q*k,nn.x+s.x*k*.35,nn.y+s.y*k*.35,nn.z+s.z*k*.35,c,.72+.4*t);
      }
      for(let i=0;i<L-1;i++) { const g=row+i*2; f>0?quad(g,g+1,g+3,g+2):quad(g,g+2,g+3,g+1); }
    }
    end();
  }
  // The soft shade an object throws on the floor under and round it. Same colour and finish as the floor, so its edge cannot be seen.
  function shade(w,d,x,y,z,hex,{k=1,spread=.3,dark=.5,ry=0,fill=true}={}) {
    begin({k,ry},x,y,z);
    const c=colour(hex), q=min(.08,w/4,d/4), ring=[];
    for(const [sx,sz,a] of [[1,1,0],[1,-1,1],[-1,-1,2],[-1,1,3]]) for(const t of [0,.5,1]) { const u=(a+t)*PI/2; ring.push([sx*(w/2-q),sz*(d/2-q),sin(u),cos(u)]); }
    // sin and cos run from +z to +x to -z: the corners in the same order
    for(const [reach,f] of [[q,dark],[q+spread*.45,dark+(1-dark)*.62],[q+spread,1]]) for(const [cx,cz,s,co] of ring) vertex(cx+s*reach,0,cz+co*reach,0,1,0,c,f);
    const L=ring.length;
    for(let r0=0;r0<2;r0++) for(let i=0;i<L;i++) { const j=(i+1)%L; quad(r0*L+i,(r0+1)*L+i,(r0+1)*L+j,r0*L+j); }
    if(fill) for(let i=1;i<L-1;i++) tri(0,i,i+1);
    end();
  }
  // A plain rectangle with a light of its own at each of the four corners: walls, floors and windows with a run of light over them.
  // Corners: left low, right low, left high, right high, seen from the side it faces.
  function plane(w,h,x,y,z,hex,o={}) {
    begin(o,x,y,z);
    const [a,b,c0,d]=o.light||[1,1,1,1], c=colour(hex), t=o.top==null?c:colour(o.top);
    vertex(-w/2,-h/2,0,0,0,1,c,a); vertex(w/2,-h/2,0,0,0,1,c,b); vertex(-w/2,h/2,0,0,0,1,t,c0); vertex(w/2,h/2,0,0,0,1,t,d);
    quad(0,1,3,2); end();
  }

  // One shape in many places, such as a chair. It is stored once and drawn by one more draw call, only where the near version is wanted.
  // The far version is drawn as usual in the same object. x, y, z and yaw are within the present place.
  const stamps=new Map();
  function stamp(key,draw,x,y,z,yaw=0) {
    let t=stamps.get(key);
    if(!t) { const shapes=softShapes(T,{near:Infinity,name:key}); draw(shapes); stamps.set(key,t={shapes,at:[]}); }
    own.makeRotationY(yaw); own.setPosition(x,y,z);
    t.at.push({item,matrix:new T.Matrix4().multiplyMatrices(group,own)});
  }
  function stock(material,parent) {
    for(const t of stamps.values()) {
      const one=t.shapes.build(material,new T.Group());
      t.mesh=new T.InstancedMesh(one.geometry,material,t.at.length);
      t.mesh.name=one.name; t.mesh.count=0; t.mesh.visible=false; t.mesh.frustumCulled=false;
      parent.add(t.mesh);
    }
  }
  function deal() {
    for(const t of stamps.values()) {
      let k=0;
      for(const {item,matrix} of t.at) if(item.close) t.mesh.setMatrixAt(k++,matrix);
      t.mesh.count=k; t.mesh.visible=k>0; t.mesh.instanceMatrix.needsUpdate=true;
    }
  }

  let mesh=null, last=null;
  // Four bytes for a direction instead of twelve.
  const short=list=>{ const a=new Int8Array(list.length/3*4); for(let i=0,k=0;i<list.length;i+=3,k+=4) for(let j=0;j<3;j++) a[k+j]=Math.round(list[i+j]*127); return new T.BufferAttribute(a,4,true); };
  function build(material,parent) {
    const total=items.reduce((s,i)=>s+max(i.hi.length,i.lo.length),0);
    if(!total) return null;
    const g=new T.BufferGeometry(), big=P.length/3>65535;
    g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',short(N));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
    const index=new T.BufferAttribute(big?new Uint32Array(total):new Uint16Array(total),1);
    index.setUsage(T.DynamicDrawUsage); g.setIndex(index); g.computeBoundingSphere();
    for(const i of items) { i.hi=(big?Uint32Array:Uint16Array).from(i.hi); i.lo=(big?Uint32Array:Uint16Array).from(i.lo); i.close=false; }
    P.length=N.length=C.length=U.length=0;
    mesh=new T.Mesh(g,material); mesh.name=name; parent.add(mesh);
    stock(material,parent);
    aim(0,0,0,0,true);
    return mesh;
  }
  // Camera position and, when given, the direction it looks in (dx, dz), in the space of the mesh. What is well behind it is left out.
  // Cheap to call every frame: it does something after a step of 40 cm or a turn of about 8 degrees.
  function aim(x,z,dx=0,dz=0,force=false) {
    if(!mesh || !force && last && hypot(x-last[0],z-last[1])<.4 && hypot(dx-last[2],dz-last[3])<.14) return;
    last=[x,z,dx,dz];
    let changed=force;
    for(const i of items) {
      const u=i.x-x,w=i.z-z, d=hypot(u,w);
      // A cone of 75 degrees to either side, and everything near enough to reach into the picture.
      const seen=!dx&&!dz || !Number.isFinite(i.reach) || d<5 || u*dx+w*dz>d*.26-4.5;
      const close=!seen?null:i.close?d<i.reach+.8:d<i.reach;
      if(close!==i.close) { i.close=close; changed=true; }
    }
    if(!changed) return;
    const {index}=mesh.geometry;
    let k=0;
    for(const i of items) { if(i.close===null) continue; const l=i.close?i.hi:i.lo; index.array.set(l,k); k+=l.length; }
    index.needsUpdate=true;
    mesh.geometry.setDrawRange(0,k);
    deal();
  }
  return {object,place,box,turn,tube,sheet,leaf,shade,plane,stamp,build,aim,get triangles() { let n=mesh?mesh.geometry.drawRange.count/3:0; for(const t of stamps.values()) n+=t.mesh.count*t.mesh.geometry.drawRange.count/3; return n; }};
}

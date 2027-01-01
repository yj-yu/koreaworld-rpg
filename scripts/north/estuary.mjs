// Three West Sea lighthouse exteriors. The terrace and bridge profiles
// interpolate public photographs and 10 m footprints. The lamps are static.
import {PI, TAU, TEX, cos, sin, hypot, max, min, abs, mix, tint} from './model-kit.mjs';

const lime=0xfffdf9, milk=0xf3f0e9, shade=0xc7c8c4, lip=0xe7e7e3;
const zinc=0xbfc7ca, rail=0xb3bec1, seam=0x788082, dark=0x374343;
const jade=0x286461, green=0x3d847b, basalt=0x8a8379;
const white=0xffffff;
const patch=(tex,x,y,u,v)=>[tex,[[x,v],[u,v],[u,y],[x,y]].map(([a,b])=>[(a-2.304)/251.392,1-(b-2.304)/251.392])];
const coat=patch(TEX.ivy,4,4,164,146), sash=patch(TEX.ivy,173,4,251,147);
const pane=patch(TEX.ivy,177,8,208,70),sun=patch(TEX.ivy,5,156,121,251),smoke=patch(TEX.ivy,137,156,251,251);
const stone=patch(TEX.arch,4,4,251,136),fault=patch(TEX.arch,5,151,131,250),grit=patch(TEX.arch,144,149,251,251);
const tin=patch(TEX.dorm,4,6,124,130),panel=patch(TEX.dorm,134,4,251,132);
const slab=patch(TEX.dorm,4,145,128,251),flag=patch(TEX.dorm,139,146,252,202);
function grain(n) {
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
const unit=(a,r)=>[r*cos(a),r*sin(a)];
const around=(a,r,y)=>[r*cos(a),y,r*sin(a)];
const circle=(r,n=16)=>Array.from({length:n},(_,i)=>unit(i*TAU/n,r));
const rect=(m,x,z,w,d,y,t,c,hit=false)=>{
  m.box(x,z,w,d,y,t,c);
  if(hit)m.rect(x,z,w,d,t);
};
function skin(m,a,b,c,d,col,tex) {
  if(tex)m.face(a,b,c,d,col,...tex);
  else m.face(a,b,c,d,col);
}
function tile(m,a,b,c,d,col,tex,nx=1,ny=1) {
  if(!m.near){skin(m,a,b,c,d,col,tex);return;}
  function point(i,j) {
    return mix(mix(a,b,i/nx),mix(d,c,i/nx),j/ny);
  }
  for(let x=0;x<nx;x++)for(let y=0;y<ny;y++){
    skin(m,point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1),col,tex);
  }
}
function front(m,x,z,w,y,t,col,tex) {
  const l=x-w/2,r=x+w/2;
  skin(m,[l,y,z],[r,y,z],[r,t,z],[l,t,z],col,tex);
}
function top(m,x,z,w,d,y,col,tex,nx=1,nz=1) {
  const l=x-w/2,r=x+w/2,a=z+d/2,b=z-d/2;
  tile(m,[l,y,a],[r,y,a],[r,y,b],[l,y,b],col,tex,nx,nz);
}
// Stacked section with no hidden discs between swept bands. Each section
// describes the lower radius, its height, and the face above it.
function profile(m,rings,n,cap=null,phase=0) {
  for(let j=0;j<n;j++){
    const a=phase+TAU*j/n,b=a+TAU/n;
    for(let i=1;i<rings.length;i++) {
      const [r,y,col,tex]=rings[i-1],[s,t]=rings[i];
      const u=typeof col==='function'?col(j):col;
      const v=typeof tex==='function'?tex(j):tex;
      skin(m,around(b,r,y),around(a,r,y),around(a,s,t),around(b,s,t),u,v);
    }
    if(cap!=null) {
      const [r,y]=rings.at(-1);
      m.tri([0,y,0],around(b,r,y),around(a,r,y),cap);
    }
  }
}
function wire(m,a,b,d,c,far=d) {
  if(m.near)m.beam(a,b,d,c);
  else {
    const shift=abs(b[1]-a[1])>hypot(b[0]-a[0],b[2]-a[2])?[far*.5,0,far*.5]:[0,far*.5,0];
    const q=(v,f)=>v.map((x,i)=>x+shift[i]*f);
    m.face(q(a,-1),q(b,-1),q(b,1),q(a,1),c);
  }
}
function gallery(m,r,y,h,n,color) {
  const k=m.near?n:n/2;
  for(let i=0;i<k;i++){
    const a=TAU*i/k,b=TAU*(i+1)/k;
    wire(m,around(a,r,y),around(a,r,y+h+.02),.056,color,.081);
    if(m.near){
      const [x,z]=unit(a,r);
      m.box(x,z,.108,.108,y-.032,y+.083,shade);
    }
    for(const f of m.near?[.36,.69,1]:[1]){
      const t=y+h*f;
      wire(m,around(a,r,t),around(b,r,t),f===1?.061:.041,color,.084);
    }
  }
}
function casing(m,x,z,w,lo,hi,color,tex=sash,frame=green) {
  rect(m,x,z-.075,w+.119,.142,lo-.061,hi+.065,color);
  front(m,x,z+.04,w,lo,hi,white,tex);
  if(!m.near)return;
  rect(m,x,z+.04,w+.21,.232,lo-.126,lo-.024,tint(color,.85));
  rect(m,x,z+.021,w+.155,.163,hi+.024,hi+.095,tint(color,1.09));
  for(const side of [-1,1]) {
    rect(m,x+side*w*.5,z+.037,.071,.093,lo-.029,hi+.046,frame);
  }
  rect(m,x,z+.056,.044,.065,lo+.02,hi-.027,frame);
  rect(m,x,z+.052,w,.072,(lo+hi)*.5-.024,(lo+hi)*.5+.024,tint(frame,.88));
}
function door(m,x,z,w,lo,hi,c=jade,sill=false) {
  rect(m,x,z-.067,w+.18,.218,lo-.01,hi+.09,milk);
  front(m,x,z+.061,w,lo,hi,c);
  front(m,x,z+.083,w*.79,lo+(hi-lo)*.49,hi-.108,shade,sash);
  if(sill){
    rect(m,x,z+.121,w+.294,.42,lo-.093,lo+.054,0xbdb6a9);
    m.tread(x,z+.121,w+.294,.42,lo+.054);
  }
  if(!m.near)return;
  for(const side of [-1,1]){
    rect(m,x+side*(w/2-.022),z+.066,.081,.085,lo,hi,c);
    const u=x+side*w*.21;
    rect(m,u,z+.07,w*.37,.032,lo+.117,lo+(hi-lo)*.433,tint(c,.66));
    front(m,u,z+.109,w*.292,lo+.165,lo+(hi-lo)*.41,tint(c,.84));
  }
  rect(m,x,z+.082,w-.06,.06,lo+(hi-lo)*.465,lo+(hi-lo)*.497,c);
  rect(m,x+w*.36,z+.12,.056,.066,lo+.8,lo+1.017,zinc);
  if(!sill)rect(m,x,z+.095,w+.24,.37,lo-.09,lo+.05,0xbdb6a9);
}
// Courses stop at the corners so each wall has a visible return.
function base(m,x,z,w,d,y,t,color,tex=stone,paver=grit) {
  const a=x-w/2,b=x+w/2,l=z-d/2,h=z+d/2;
  const p=[[a,y,h],[b,y,h],[b,y,l],[a,y,l]],q=p.map(([u,,v])=>[u,t,v]);
  for(let i=0;i<4;i++) {
    const j=(i+1)&3;
    tile(m,p[i],p[j],q[j],q[i],color,tex,Math.ceil((i%2?d:w)/4.96),tex===coat?1:Math.ceil((t-y)/2.03));
  }
  if(paver)top(m,x,z,w,d,t,white,paver,Math.ceil(w/4),Math.ceil(d/4));
}
function yard(m,x,z,w,d,y,t,color) {
  base(m,x,z,w,d,y,t,color,stone,null);
  top(m,x,z,w,d,t,0xd0c2a4,grit,Math.ceil(w/3.34),Math.ceil(d/3.34));
  m.tread(x,z,w,d,t);
}
function railRun(m,x,z,u,v,low,high,h=.83,c=rail,hit=true,end=true) {
  const dx=u-x,dz=v-z,L=hypot(dx,dz),a=Math.atan2(dz,dx);
  const count=Math.ceil(L/(m.near?1.84:4.7));
  const cap=hit?1.398:h+.038;
  m.frame((x+u)/2,(z+v)/2,a,()=>{
    for(const f of m.near?[.57,1]:[1]){
      wire(m,[-L/2,low+h*f,0],[L/2,high+h*f,0],f===1?.069:.047,c,.1);
    }
    for(let i=0;i<count+(end?1:0);i++) {
      const X=L*(i/count-.5),y=low+(high-low)*(i/count);
      const tip=i===0||i===count?cap:h+.038;
      wire(m,[X,y-.096,0],[X,y+tip,0],.066,c,.084);
      if(m.near) {
        rect(m,X,0,.123,.121,y-.043,y+.09,shade);
        if(hit&&tip===cap)rect(m,X,0,.103,.105,y+cap-.019,y+cap+.044,0xe6e4dd);
      }
    }
    if(hit && m.near) {
      const n=max(1,Math.ceil(abs(high-low)/.42)),w=L/n;
      for(let i=0;i<n;i++){
        const f=(high>low?i+1:i)/n;
        const y=low+(high-low)*f;
        m.rect(-L/2+w*(i+.5),0,w,.086,y+cap);
      }
    }
  });
}
// Layered coastal rock. Rings slip sideways with the bedding, with a
// second broken edge and narrow seams in the close model.
function shelf(m,x,z,y,w,d,h,seed,color=basalt,hit=false) {
  const rand=grain(seed),f=rand()*.61;
  const n=m.near?8:5;
  const shape=Array.from({length:n},(_,i)=>{
    const [u,v]=unit(TAU*i/n+f,.428+.119*rand());
    return [u*w,v*d,(.166*rand()-.093)*h];
  });
  const steps=m.near?[[0,1.12,0],[.38,1,.17],[.46,1.074,.093],[.53,.86,.47],[.83,.875,.64],[1,.62,1]]:[[0,1.11,0],[1,.77,1]];
  const sign=rand()<.5?1:-1;
  const ledges=steps.map(([u,v,j])=>shape.map(([a,b,c])=>[
    x+a*v+sign*w*.085*j,y+h*(u-1)+c*j,z+b*v-d*.065*j]));
  const colors=[.73,.94,.7,1,1.14];
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    for(let e=1;e<ledges.length;e++) {
      const low=ledges[e-1],high=ledges[e];
      const t=m.near?colors[e-1]:e===1?.84:1.12;
      skin(m,low[j],low[i],high[i],high[j],tint(color,t*(.89+.21*rand())),fault);
    }
    const ring=ledges.at(-1);
    m.tri([x,y+.041*h,z],ring[j],ring[i],tint(color,.947+.22*rand()));
  }
  if(hit)m.block(shape.map(([a,b])=>[x+a*.95,z+b*.95]),y+.043*h);
}
function grassy(m,x,z,y,w,d,h,seed,rim=0) {
  const rand=grain(seed),n=m.near?11:7;
  const p=Array.from({length:n},(_,i)=>{
    const [u,v]=unit(TAU*i/n,.438+.115*rand());
    return [x+w*u,y,z+d*v];
  });
  if(rim>0)for(let i=0;i<n;i++){
    const a=p[i],b=p[(i+1)%n];
    const root=([u,v,q])=>[u*.9+x*.1,v-rim,q*.9+z*.1];
    skin(m,a,b,root(b),root(a),0x736b4c,fault);
  }
  const center=[x,y+h,z];
  m.turf(()=>{
    for(let i=0;i<n;i++) {
      const col=tint(0x97a055,.86+.198*rand());
      m.tri(center,p[(i+1)%n],p[i],col,...grit);
    }
  });
}
// Thin grass and scuffed soil on the paths between the two islet courts
// and the surrounding scrub. No models or textures are loaded separately.
function verge(m,seed,y,beds) {
  if(!m.near)return;
  const r=grain(seed);
  for(const [x,z,w,d]of beds){
    const blades=[];
    const n=Math.ceil(7+w*d*.528);
    for(let j=0;j<n;j++){
      const [u,v]=unit(r()*TAU,.437*r());
      const a=x+u*w,b=z+v*d;
      const mark=y+.014+.027*r();
      blades.push([a,b,mark]);
      if(j%4===1)grassy(m,a,b,mark,.967+1.84*r(),.481+1.068*r(),.036,j+seed,.138);
    }
    m.foliage(()=>{
      for(const [u,v,t]of blades){
        const col=tint(0x92994c,.712+.443*r());
        for(let k=0;k<3;k++) {
          const x0=u+.172*(r()-.5),z0=v+.117*(r()-.5),h=t+.092+.117*r();
          const [a,b]=unit(k*2.09+1.01,.046+.083*r());
          m.tri([x0-a,t-.077,z0-b],[x0+.071,h,z0+b],[x0+a,t-.077,z0+b],col);
        }
      }
    });
  }
}
function thicket(m,x,z,y,w,h,seed,col=0x607b4e) {
  const r=grain(seed),k=m.near?7:4;
  // The brush on Pibaldo spills down over the lip. Sink its roots into
  // the rock as well as the seasonal canopy, even in the leafless mesh.
  const root=m.site.key==='pibaldo'?[.804*x+.242,y-.71,.773*z+.553]:[x,y-.09,z];
  if(m.near)for(let i=0;i<3;i++) {
    const [u,v]=unit(i*2.1+.28,w*.24);
    m.beam(root,[x+u,y+h*.61,z+v],.05,0x604b3e);
  }
  const s=grain(seed+37);
  m.foliage(()=>{
    const ring=Array.from({length:k},(_,i)=>{
      const [u,v]=unit(i*TAU/k+.76,w*(.36+.192*r()));
      return [x+u,y+h*(.23+.39*r()),z+v];
    });
    for(let i=0;i<k;i++) {
      const a=ring[i],b=ring[(i+1)%k];
      m.tri([x,y+h,z],b,a,tint(col,.93+.37*s()));
      m.tri([x,y-h*.09,z],a,b,tint(col,.69+.15*s()));
    }
  });
}

// A continuous fascia and soffit beneath separate walking surfaces.
function span(m,x,z,a,w,y,t,depth,count=0) {
  const l=x-w/2,r=x+w/2,b=y-depth,d=t-depth;
  const side=0xaba9a0;
  m.face([r,b,z],[l,b,z],[l,d,a],[r,d,a],0x77766e);
  for(const u of [l,r])m.face([u,b,z],[u,d,a],[u,t,a],[u,y,z],side);
  if(!count) {
    top(m,x,(z+a)/2,w,a-z,y,0xbdb8aa,slab,1,Math.ceil((a-z)/4.2));
    m.tread(x,(z+a)/2,w,a-z,y);
    return;
  }
  if(!m.near) {
    skin(m,[l,t,a],[r,t,a],[r,y,z],[l,y,z],0xc9c3b3,slab);
    return;
  }
  const run=(a-z)/count,rise=(t-y)/count;
  for(let i=0;i<count;i++){
    const s=z+i*run,v=y+i*rise;
    const h=v+rise,q=s+run;
    m.tread(x,s+run/2,w,run,h);
    m.face([r,v,s],[l,v,s],[l,h,s],[r,h,s],0x958f86);
    top(m,x,s+run/2,w,run,h,tint(0xd5cdbf,i%3===0?1.035:1),grit);
    for(const u of [l,r])m.tri([u,v,s],[u,h,s],[u,h,q],side);
    front(m,x,s-.021,w,h-.043,h,0xe1dbcf);
  }
}
function pier(m) {
  const x=.4,w=4.52;
  const spans=[[-58,-6.48],[-32.4,-6.48],[-24.66,-3.24,18],[-15.44,-3.24],[-7.16,0,18],[-4.8,0]];
  for(let j=1;j<spans.length;j++) {
    const [z,y]=spans[j-1],[a,t,n]=spans[j];
    span(m,x,z,a,w,y,t,.31,n);
    for(const u of [-1,1]){
      const p=x+u*2.18;
      railRun(m,p,z,p,a,y,t,.946,0xe0dfd9,true,j===spans.length-1);
      if(m.near) {
        for(const f of [.016,-.185]){
          m.beam([p,y+f,z],[p,t+f,a],.177,0xabaea8);
        }
        const q=x+u*1.296;
        m.beam([q,y-.36,z],[q,t-.36,a],.29,0x89877f);
      }
    }
  }
  // OSM w586737723. The deck meets a short landward apron where the
  // game shoreline recedes north of the mapped end of the bridge.
  base(m,.4,-53.38,5.08,9.04,-8.48,-6.536,0xbbbbb2,stone,null);
  for(const [z,y] of [[-47.46,-6.48],[-39.9,-6.48],[-32.4,-6.48],[-24.66,-3.24],[-15.44,-3.24],[-8.27,-.442]]) {
    rect(m,x,z,4.11,.67,y-.89,y-.289,0x85847b);
    for(const s of [-1,1]) {
      const q=x+s*1.36;
      rect(m,q,z,.581,.61,-8.46,y-.873,0x88847e);
      if(!m.near)continue;
      rect(m,q,z,.715,.719,-7.994,-7.181,0x6d736b);
      rect(m,q,z,.773,.827,y-1.143,y-.876,0xa09f95);
    }
  }
  for(const s of [-1,1]) {
    const u=x+s*2.48;
    rect(m,u,-57.684,.54,.54,-6.78,-5.472,0xb6b6ad,true);
    rect(m,u,-57.684,.66,.66,-5.472,-5.36,lip);
    if(m.near) {
      rect(m,u,-57.684,.579,.578,-6.485,-6.32,0x8b897d);
      rect(m,u,-57.684,.59,.596,-5.61,-5.516,0xd8d4c8);
    }
  }
}
function pine(m,x,z,y,h,dir) {
  m.frame(x,z,dir,()=>{
    const b=(a,u,v)=>[a*h,y+u*h,v*h];
    const p=[b(0,-.09,0),b(.046,.32,-.07),b(.24,.62,.01),b(.31,.76,.13),b(.55,.98,.108)];
    for(let i=1;i<p.length;i++)m.beam(p[i-1],p[i],h*(.062-.008*i),0x5a4839,m.near?6:4);
    const limbs=[[1,-.342,.394,.18],[2,-.216,.605,-.2],[2,.76,.686,-.196],[3,.05,.81,.25],[3,.79,.936,.146],[4,.48,1,.129]];
    for(const [j,a,u,v]of limbs){
      const end=b(a,u,v);
      if(m.near){
        const knee=b(a*.84,u-.107,v*.81);
        m.beam(p[j],knee,.077,0x5f4532);
        m.beam(knee,end,.051,0x594c3c);
      }
      const [cx,cy,cz]=end;
      const col=tint(0x385539,.89+.24*u);
      m.ring(cx,cz,h*.253,h*.199,cy-.091,h*.102,h*.106,cy+.285,col,m.near?6:4,tint(col,1.12));
      if(m.near)for(const s of [-1,1]) {
        m.ring(cx+s*.58,cz+s*.24,.53,.38,cy-.141,.228,.297,cy+.121,tint(col,.96),5,tint(col,1.14));
      }
    }
  });
}
function skerry(m) {
  // The white bracketed pier is asymmetric around its neck. The older
  // postcard shows a tree-covered bank and a foot of exposed bedrock.
  const foot=[[-1.98,-8.36],[-6.32,-2.13],[-7.82,4.04],[-6.37,8.64],[-1.86,11.1],
    [4.27,10.72],[12.13,8.39],[12.89,5.5],[10.98,1.36],[2.61,-7.82]];
  const rand=grain(70461);
  const courses=m.near?[[-8.83,1.02],[-7.19,1.025],[-6.69,.966],[-6.31,1],[-5.94,.911],
    [-4.32,.902],[-3.76,.839],[-3.36,.874],[-2.23,.802],[-.831,.798],[-.43,.612]]:
    [[-8.83,1.02],[-5.71,.952],[-2.22,.833],[-.47,.672]];
  const faces=courses.map(([y,f])=>foot.map(([x,z])=>[x*(f+.071*(rand()-.5)),y+.43*(rand()-.5),z*f]));
  for(let j=1;j<faces.length;j++) {
    const a=faces[j-1],b=faces[j];
    for(let i=0;i<a.length;i++) {
      const u=(i+1)%a.length;
      const c=tint(j===1?0x514e46:0x958e7f,.73+.442*rand());
      skin(m,a[i],a[u],b[u],b[i],c,fault);
    }
  }
  const crown=faces.at(-1);
  for(let i=0;i<crown.length;i++)m.tri([1.23,-.34,2.21],crown[i],crown[(i+1)%crown.length],0x766a5b);
  // Keep the break in the silhouette where the stepped walk reaches the rock.
  const ledges=[[-5.24,-2.27,-2.41,3.25,3.64],[-6.45,.38,-3.61,3.41,4.81],[-6.91,4.38,-4.58,4.17,4.95],
    [-5.78,6.49,-3.12,3.84,4.46],[-4.11,8.34,-4.37,5.7,3.85],[-1.46,8.42,-2.71,4.65,5.2],
    [2.92,9.53,-5.12,6.1,5.25],[6.17,8.42,-4.8,6.02,4.13],[9.2,7.36,-4.47,5.79,4.44],
    [10.58,5.01,-3.46,4.64,5.11],[9.3,2.38,-4.36,5.65,5.54],[5.22,-3.4,-4.39,4.35,3.69]];
  for(const [i,[x,z,y,w,d]] of ledges.entries()){
    shelf(m,x,z,y,w,d,y+8.86,6211+i,0xaaa393);
    if(m.near){
      const c=.6+rand()*.53;
      shelf(m,x*.92,z*.89,y+1.17,w*.751,d*.691,3.27,731+i,0x7c7464);
      shelf(m,x*1.18,z*1.14,-6.92-c*.19,w*c,d*c,1.52,1413+i,0x8e8575);
    }
  }
  base(m,.25,.4,10.46,10.4,-4.26,0,0xc3bdad,stone,slab);
  base(m,6.64,3.18,3.68,6.14,-4.64,0,0xb5b3a9,stone,null);
  top(m,6.98,3.18,3,6.14,0,white,slab,1,2);
  m.tread(.25,.4,10.46,10.4,0);
  m.tread(6.98,3.18,3,6.14,0);
  const path=[[-1.86,-4.8],[-4.935,-4.8],[-4.935,5.53],[5.43,5.53],[5.43,6.18],
    [8.412,6.18],[8.412,.154],[5.43,.154],[5.43,-4.8],[2.66,-4.8]];
  for(let i=1;i<path.length;i++)railRun(m,...path[i-1],...path[i],0,0,1.011,0xc7c9c3,true,i===path.length-1);
  for(const s of [-1,1]) {
    const u=.4+s*2.18;
    m.rect(u,-4.81,.21,.22,1);
  }
  const plants=[[-5.21,-1.43,-.6,2.57],[-5.92,2.64,-1.054,3.21],[-4.04,5.92,-.784,3.11],
    [-1.62,6.241,-.97,2.59],[1.61,6.124,-1.17,2.84],[5.13,-2.82,-1.21,3.46],[8.04,6.64,-1.25,3.46]];
  for(const [i,[x,z,y,w]]of plants.entries()){
    shelf(m,x,z,y-.093,w*1.18,w*.9,3.91,421+i,0x807664);
    grassy(m,x,z,y,w,w*.78,.148,223+i,1.57);
    thicket(m,x,z,y,w*.76,.85+w*.109,623+i);
    if(m.near)for(const f of [-1,1])thicket(m,x+w*.239*f,z+.36,y,w*.436,.814,823+f+i,0x6d7848);
  }
  // Wind-bent tree above the darker scrub and the old rock lip.
  pine(m,-6.621,3.062,-1.17,3.06,2.81);
  if(m.near)for(const [i,[x,z,y,w]] of [
    [-4.99,6.03,-1.79,3.618],[-3.26,7.25,-3.11,3.54],[-1.439,7.373,-2.423,4.41],
    [.728,7.77,-2.564,3.71],[3.57,7.59,-3.417,3.114],[4.763,7.18,-2.17,2.611],
    [7.641,6.97,-2.588,3.211],[9.071,5.927,-3.216,3.422]
  ].entries()) {
    thicket(m,x,z,y,w,1.818,3728+i,0x364b37);
    thicket(m,x+w*.258,z+.165,y+.683,w*.735,1.637,5133+i,0x44583a);
  }
  m.rect(-7.47,3.03,4.38,2.633,2.402,-.07);
  // Layered slabs at the foot of the rock break up the public pier contour.
  for(const [i,[x,z,y,w,d]]of [[-2.43,-6.01,-4.63,3.77,4.67],[1.64,-7.41,-6.18,4.1,2.62],
    [3.21,-6.29,-4.66,2.77,3.79],[-.51,10.01,-4.54,3.85,4.19],[4.227,8.97,-2.687,4.87,4.236],
    [-3.74,-4.12,-1.37,4.287,3.13],[7.5,2.14,-2.513,4.471,4.63]].entries()){
    shelf(m,x,z,y,w,d,8.836+y,i+67100,0x8d897f);
    if(!m.near)continue;
    shelf(m,x*1.16,z*1.16,y-1.31,.72*w,.937*d,8.77+y,i+3241,0x776a5f);
    for(let j=0;j<2;j++) {
      const px=x*1.18+2*rand()-1,pz=z*1.12+rand()-.5;
      shelf(m,px,pz,-7.394+.85*rand(),1+2.73*rand(),1.25+1.118*rand(),1.67,i*3+j+171,0x887e6f);
    }
  }
  for(const [i,[x,z,y,r]] of [[-5.86,.95,-.951,2.18],[-5.91,3.132,-.91,2.17],[-5.3,5.31,-1.08,2.32],
    [-3.26,6.19,-.814,2.29],[-.219,6.2,-1.076,2.619],[2.72,6.433,-1.411,2.679],
    [4.981,6.612,-1.26,2.618],[7.421,6.979,-1.458,2.165],[7.184,-.613,-1.437,2.07]].entries()){
    thicket(m,x,z,y,r,1.51,i+571,0x3e5e3a);
    if(!m.near)continue;
    // A darker fringe below the tree line on the period postcard.
    const turn=Math.atan2(z,x);
    for(let j=0;j<3;j++){
      const reach=1.092+.074*rand(),q=j*.415-.42;
      const u=x*reach-q*sin(turn),v=z*reach+q*cos(turn);
      thicket(m,u,v,y-.57-rand()*.49,r*.86,1.35+rand()*.67,i*11+j+356,0x435539);
    }
  }
}
function ironTower(m) {
  const n=m.near?28:10;
  // Hexagonal concrete shoe, with one tapered facet for each side.
  if(m.near)profile(m,[
    [2.61,-.04,0xbdbeb5],[2.61,.16,shade],[2.52,.237,lip],[2.51,.35,shade],
    [2.402,.423,lime,coat],[2.038,3.222,shade],[2.155,3.331,milk],[2.175,3.443,shade],
    [2.32,3.53,lip],[2.32,3.742]
  ],6,lip);
  else profile(m,[[2.48,0,lime,coat],[2.031,3.34,shade],[2.28,3.48,lip],[2.28,3.742]],6,lip);
  m.block(circle(2.578,6),11);
  m.frame(0,0,PI,()=>{
    door(m,0,2.092,.936,.084,2.143,0x717e7b);
    if(m.near) {
      rect(m,0,2.051,1.42,.389,2.217,2.326,shade);
      rect(m,0,2.04,1.32,.348,2.326,2.361,milk);
      rect(m,0,2.144,1.51,.58,.006,.134,0xb4ad9e);
    }
  });
  for(let i=0;i<6;i++) {
    const a=i*PI/3;
    if(m.near){
      m.beam(around(a,2.417,.44),around(a,2.049,3.245),.077,lip);
      const p=a+PI/6;
      m.frame(0,0,p-PI/2,()=>{
        rect(m,0,1.827,.35,.084,3.01,3.144,0x687377);
        for(let s=0;s<3;s++)rect(m,0,1.884,.336,.037,3.02+.045*s,3.043+.045*s,0xc4c4bc);
      });
    }
    const [x,z]=unit(a,1.188);
    m.box(x,z,.192,.19,3.738,4.42,0x777e81);
    if(m.near){
      m.box(x,z,.351,.309,3.741,3.801,shade);
      m.box(x,z,.297,.281,4.301,4.422,seam);
    }
  }
  profile(m,[[.751,3.71,0x555d5c],[.751,4.51]],n);
  gallery(m,1.933,3.752,.743,12,0xd9dfdf);
  // Drum raised on legs, with a narrow shadow gap beneath it.
  profile(m,[
    [1.498,4.357,0x828b92],[1.501,4.519,zinc],[1.456,4.591,lip,panel],
    [1.456,6.303,shade],[1.526,6.37,milk],[1.524,6.508]
  ],n,lip);
  if(m.near) {
    for(let i=0;i<14;i++) {
      const a=i*TAU/14;
      m.frame(0,0,a,()=>{
        rect(m,0,1.458,.042,.04,4.59,6.327,0x999f9d);
        for(const y of [4.618,6.233])rect(m,0,1.485,.113,.052,y,y+.072,0xc0c2be);
      });
    }
    for(const a of [PI,.5*PI]){
      m.frame(0,0,a,()=>{
        casing(m,0,1.49,.462,5.052,5.824,zinc,smoke,0x7d8588);
      });
    }
  }
  const foot=6.484,end=10.059;
  const corner=(k,t)=>around(PI*.25+k*.5*PI,1.274-.718*t,foot+(end-foot)*t);
  const bays=m.near?3:2;
  for(let k=0;k<4;k++) {
    wire(m,corner(k,0),corner(k,1),.126,0xc4cace,.144);
    if(m.near){
      const [x,,z]=corner(k,0);
      rect(m,x,z,.331,.319,6.495,6.612,seam);
      rect(m,x,z,.257,.232,6.62,6.77,zinc);
    }
    for(let i=0;i<bays;i++){
      const a=i/bays,b=(i+1)/bays;
      wire(m,corner(k,a),corner(k+1,b),.062,0x999fa6,.099);
      wire(m,corner(k+1,a),corner(k,b),.062,0xcbcfd0,.09);
      if(m.near||i===bays-1)wire(m,corner(k,b),corner(k+1,b),.084,0x899195);
      if(m.near) {
        const [x,y,z]=corner(k,b);
        rect(m,x,z,.168,.153,y-.094,y+.094,0x969fa2);
        const c=mix(corner(k+1,b),corner(k,a),.5);
        rect(m,c[0],c[2],.127,.118,c[1]-.068,c[1]+.068,0xb0b4bc);
      }
    }
  }

  profile(m,[[.685,9.949,0x959da1],[.677,10.111,lip],[.39,10.143,dark],[.364,10.357,0xfff5d3,sun],
    [.35,10.791,dark],[.401,10.823,0x606369],[.236,10.952,0x495155],[.091,11]],m.near?16:8,dark);
  if(m.near)for(let i=0;i<6;i++) {
    const a=i*TAU/6;
    m.beam(around(a,.37,10.34),around(a,.36,10.823),.048,0x586366);
  }
}
function boatSide(m) {
  base(m,5.36,2.924,3.227,3.88,-.012,2.167,0xe5e0d6,coat,null);
  m.rect(5.36,2.924,3.31,3.99,2.317);
  m.rect(5.36,2.924,3.75,4.317,3.441,2.103);
  rect(m,5.36,2.924,3.324,3.953,0,.279,0x998e80);
  rect(m,5.36,2.924,3.596,4.207,2.14,2.359,0xb6b6b1);
  rect(m,5.36,2.924,3.659,4.236,2.308,2.413,milk);
  casing(m,5.36,4.891,1.788,.683,1.826,0x677370);
  m.frame(5.36,2.924,PI,()=>door(m,0,1.979,.959,.023,1.941,0x546463));
  m.frame(5.36,2.924,-PI/2,()=>casing(m,0,1.644,1.398,.726,1.836,seam));
  if(!m.near)return;
  for(const v of [-1,1]){
    const a=5.36+v*1.651,z=2.924+v*1.93;
    railRun(m,a,z,a,2.924-v*1.93,2.415,2.415,.71,lip,false,false);
    railRun(m,5.36-v*1.651,z,a,z,2.415,2.415,.71,lip,false,false);
    for(const x of [3.709,7.011])rect(m,x,z,.14,.138,2.43,3.412,milk);
  }
}
export function pibaldo(m) {
  skerry(m);
  pier(m);
  ironTower(m);
  boatSide(m);
}

// Curved gallery and vertical glazing. The 2009 Jamaedo image has a
// bright, broad central panel and much darker side panes. Suundo has a
// deeper roof overhang with a finial and a continuous band of glass.
function lantern(m,jamae) {
  const n=m.near?28:12;
  const y=jamae?5.846:4.584,r=jamae?1.132:1.36;
  const low=jamae?6.969:5.483,high=jamae?8.441:6.932;
  if(m.near) {
    const d=low-y;
    profile(m,[
      [r*.983,y-.051,0xb0b6b5],[r*.983,y+.091,milk],[r*.908,y+.134,milk,coat],
      [r*.892,y+d*.632,lip],[r*.984,low-.239,0xd6d9d7],[r*1.096,low-.173,shade],
      [r*1.096,low-.127,seam],[r*1.106,low-.085,lip],[r*1.116,low]
    ],n,lip);
    profile(m,[
      [r*1.104,high-.043,dark],[r*1.16,high+.035,lip],[r*1.168,high+.095,shade],
      [r*1.107,high+.154]
    ],n,shade);
  } else profile(m,[[r*.943,y-.056,milk],[r*.936,low-.104,shade],[r*1.112,low]],n);
  const k=m.near?16:8;
  const style=i=>jamae&&(i<k/4||i>=k-k/4);
  const glass=jamae?.728:r;
  profile(m,[
    [glass,low,i=>style(i)?milk:0xeff7fa,i=>style(i)?coat:i%4===2?smoke:sun],[glass,high]
  ],k,null,PI/2);
  for(let i=0;i<k;i++) {
    if(!m.near&&i%2)continue;
    const a=PI/2+i*TAU/k;
    const [x,z]=unit(a,glass+.012);
    if(m.near) {
      rect(m,x,z,.071,.068,low-.024,high+.041,style(i)?milk:0xb6b8b2);
      if(!(i%2))rect(m,x,z,.126,.125,low-.029,low+.11,shade);
    }else wire(m,[x,low,z],[x,high,z],.07,zinc,.102);
  }
  if(jamae){
    for(const a of [0,PI]){
      wire(m,around(a,1.17,low-.046),around(a,1.17,high+.057),.049,0xa8afa8,.075);
    }
    profile(m,m.near?[
      [1.253,8.541,shade],[1.215,8.696,lip],[1.031,8.898,lime],[.742,9.027,lime],
      [.366,9.108,shade],[.337,9.202,lip],[.176,9.25,shade],[.175,9.301]
    ]:[[1.311,8.43,lip],[1.226,8.659,milk],[.691,9.018,shade],[.175,9.301]],n,lip);
    profile(m,[[.168,9.296,milk],[.098,9.445,shade],[.065,9.501]],m.near?12:7,lip);
    const N=m.near?8:3;
    // The pocket flag is drawn directly in the shared roof cell.
    const pt=(u,w)=>[u*.903,10.04-.44*w-.236*u,.21*u+.059*sin(7.2*u)];
    wire(m,[0,9.371,0],[0,10.095,0],.043,shade,.066);
    for(let k=0;k<N;k++){
      const a=k/N,b=(k+1)/N,[l,h,t,r]=flag[1];
      m.face(pt(a,1),pt(b,1),pt(b,0),pt(a,0),white,flag[0],
        [mix(l,h,a),mix(l,h,b),mix(r,t,b),mix(r,t,a)]);
    }
  }else {
    const ring=m.near?[
      [1.514,7.051,0xc8bdad],[1.401,7.194,0xe3ddd1],[1.059,7.447,0xeee7da],
      [.442,7.603,shade],[.38,7.676,0xe4d7c7],[.157,7.713,lip],[.154,7.778,0xa09d96],
      [.217,7.826,lip],[.169,7.957]
    ]:[[1.584,6.902,shade],[1.36,7.287,milk],[.357,7.61,shade],[.169,7.957]];
    profile(m,ring,n,lip);
    profile(m,[[.167,7.952,milk],[.078,8]],m.near?12:6,milk);
    wire(m,[0,7.962,0],[0,8.427,0],.041,0xbeb5a2,.066);
    m.face([-.055,8.145,0],[-.337,8.036,.078],[-.334,8.264,.08],[-.055,8.397,0],0xd35238);
    m.face([-.337,8.036,.078],[-.587,7.98,.012],[-.607,8.165,.013],[-.334,8.264,.08],0xed634e);
    if(m.near)for(let i=0;i<12;i++){
      const a=i*TAU/12;
      const q=[[1.527,7.074],[1.413,7.224],[1.067,7.471],[.462,7.632]];
      for(let h=1;h<q.length;h++)m.beam(around(a,...q[h-1]),around(a,...q[h]),.046,0xbeb7a8);
    }
  }
}
function jamaeShaft(m) {
  profile(m,m.near?[
    [2.026,-.086,0xb8b8af],[2.038,.128,shade],[1.941,.214,0xe6e5da],[1.943,.4,lip],
    [1.899,.498,lime,coat],[1.703,5.217,0xe3e3df],[1.757,5.331,shade],
    [1.819,5.417,0xc3c5c5],[1.935,5.477,milk],[1.958,5.553,0xd1d3d1],
    [2.026,5.589,0xdddeda],[2.026,5.751,lip],[2.053,5.757,milk],[2.053,5.846]
  ]:[[2.039,-.08,shade],[1.91,.457,lime,coat],[1.71,5.296,shade],[2.048,5.583,lip],[2.048,5.846]],
    m.near?36:14,shade);
  m.block(circle(1.967,20),9.5);
  gallery(m,1.953,5.846,.868,14,0xb2b3ae);
  lantern(m,true);
  casing(m,0,1.833,.743,3.52,5.038,0xc2c7bd,sash,0x315b50);
  m.frame(0,0,-PI/2,()=>casing(m,0,1.902,.678,1.239,2.404,shade,sash,0x416861));
  if(!m.near)return;
  // Shallow plaster returns frame the high sash against the curved wall.
  for(const s of [-1,1])rect(m,s*.417,1.749,.076,.237,3.48,5.09,lip);
  for(const i of [0,1,2]) {
    const u=i*TAU/3+PI*.704;
    m.frame(0,0,u,()=>{
      rect(m,0,1.901,.251,.123,.477,.647,0x86877f);
      for(let k=0;k<3;k++)rect(m,0,1.973,.239,.046,.495+.057*k,.516+.057*k,0xc7ccc2);
    });
  }
}
function jamaePorch(m) {
  const c=0xf8f6ee;
  base(m,0,1.925,2.672,1.21,0,2.589,c,coat,null);
  m.rect(0,1.988,2.768,1.599,2.633);
  m.rect(0,1.983,3.087,1.718,3.412,2.48);
  for(const s of [-1,1]) {
    rect(m,s*1.094,2.542,.504,.224,.061,2.634,milk);
    if(m.near){
      rect(m,s*1.094,2.573,.535,.235,.012,.273,0xd8d7ce);
      rect(m,s*1.094,2.567,.563,.267,2.331,2.483,lip);
      rect(m,s*.84,2.574,.134,.1,.214,2.486,0xd9d9d2);
    }
  }
  door(m,0,2.549,1.466,.106,1.939,0x17473c,true);
  rect(m,0,2.346,2.943,.886,2.548,2.691,shade);
  const gable=2.718;
  for(const z of [gable,1.306])m.tri([-1.493,2.646,z],[1.493,2.646,z],[0,3.412,z],lime);
  for(const s of [-1,1]) {
    const edge=s*1.557;
    m.face([edge,2.678,2.772],[0,3.461,2.772],[0,3.461,1.207],[edge,2.678,1.207],0xdbddd8);
    if(m.near){
      m.beam([edge,2.661,2.762],[0,3.438,2.762],.096,milk);
      m.beam([s*1.12,2.691,2.743],[0,3.252,2.743],.056,shade);
      m.beam([s*1.098,2.742,2.763],[0,3.311,2.763],.056,lime);
    }
  }
  rect(m,0,2.504,3.146,.582,2.482,2.658,lip);
  rect(m,0,2.594,1.594,.12,2.028,2.472,0x701b21);
  if(!m.near)return;
  front(m,0,2.676,1.526,2.069,2.451,0x97242e);
  rect(m,0,2.629,1.649,.169,1.963,2.041,0xe9e2d4);
  rect(m,0,2.464,3.153,.735,2.48,2.527,0xe1e1de);
  for(const s of [-1,1])rect(m,.712*s,2.69,.041,.036,2.222,2.271,0xa1927e);
}
function jamaeGable(m) {
  // A short side roof appears in the 1995 stamp. Its reverse is not shown.
  base(m,.06,-2.68,3.36,3.14,-.084,2.616,milk,coat,null);
  m.rect(.06,-2.68,3.453,3.269,3.349);
  m.rect(.06,-2.68,3.86,3.694,3.4,2.433);
  rect(m,.06,-2.68,3.407,3.169,-.1,.296,shade);
  for(const s of [-1,1]){
    const edge=.06+1.952*s;
    m.face([edge,2.516,-.9],[.06,3.296,-.9],[.06,3.296,-4.529],[edge,2.516,-4.529],0xb7b6a8,...panel);
    if(m.near) {
      rect(m,edge,-2.713,.118,3.735,2.396,2.547,shade);
      m.beam([edge,2.512,-4.531],[.06,3.306,-4.531],.13,0xd3d3cb);
      m.frame(.06,-2.68,s*PI/2,()=>casing(m,0,1.707,.757,.975,2.058,milk));
    }
  }
  m.tri([1.74,2.589,-4.25],[-1.62,2.589,-4.25],[.06,3.296,-4.25],lip);
  m.frame(.06,-2.68,PI,()=>casing(m,0,1.607,1.017,.812,2.04,lip));
  if(m.near)rect(m,.06,-2.71,.16,3.79,3.239,3.347,0xb8b6ad);
}
function coping(m,x,z,u,v,y,h,w,c=0xd6cbb7) {
  const len=hypot(x-u,z-v);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>{
    base(m,0,0,len,w,y,h-.096,c,stone,null);
    if(m.near) {
      const n=Math.ceil(len/1.341);
      for(let i=0;i<n;i++){
        const k=(i+.5)*len/n-len/2;
        rect(m,k,0,len/n-.027,w+.081,h-.098,h,i%3===1?0xc4bdaf:0xcecabc);
      }
    }else rect(m,0,0,len,w+.081,h-.097,h,0xcdcac4);
    m.rect(0,0,len,w+.048,h);
  });
}
function rimPlants(m,x,z,y,w,d,seed) {
  grassy(m,x,z,y,w,d,.103,seed,.24);
  const n=m.near?11:3,r=grain(seed+4);
  for(let i=0;i<n;i++){
    const u=x+(r()-.5)*.62*w,v=z+(r()-.5)*.62*d;
    thicket(m,u,v,y,.59+.945*r(),.23+.429*r(),seed+i,i%2?0x697a46:0x78814c);
  }
}
// Sampled from the corrected 10 m island shoulders. First row gives
// drops from the summit datum. Each spoke stores a local angle in degrees
// and radial distances to those contour levels in metres.
const jamaeBanks=[
  [1.4,4.1,6.4,11.2,14.3,18.4,24,27.7,29.8],
  [60.61,20.3,27.6,29.9,36.1,39,42.3,48.1,56.1,61.9],
  [66.76,19.9,26.6,28.7,33.5,36.8,40.7,45,54.6,60.4],
  [73.34,18.9,25.7,27.8,32.1,35,38.7,43.6,53.1,59.5],
  [81.28,17.3,25.1,26.9,30.7,33.4,37.4,43,52.4,58.9],
  [87.96,17.7,23.8,26.8,30.5,32.8,36.1,42.4,49.6,59.6],
  [94.63,18.3,23.7,27,30.6,33,36,43.4,48.3,60.8],
  [101.88,19.3,23.6,27.2,31.2,33.5,36.7,43,49.8,55.5],
  [108.42,19.5,23.4,27.1,32.2,34.6,37.9,43.4,51.9,58.9],
  [114.56,20.9,25,28.4,33.4,36,39.5,44.3,55.2,63],
  [122.38,23.6,27.1,29.6,34.7,37.8,41.8,47.4,51.1,57.6],
  [129.08,25.3,28.3,30.9,36,38.4,41.6,46.7,52.3,56],
  [136.3,23.8,29.8,33,36.6,38.9,41.8,46.6,50.3,52.5],
  [142.41,22.8,28.2,31.8,36,38.7,41.7,46.9,50.3,52.2],
  [150.24,21.7,26.4,30,34,36.7,40.2,45.7,49.5,54],
  [156.81,20.9,25.4,28.9,33.1,35.7,39.1,44.6,48.3,52.6],
  [163.16,20.4,24.8,27.5,31.9,34.4,37.7,42.9,47.2,51.9],
  [170.37,20.3,23.8,26.4,31,33.4,36.5,41.7,47.2,51.7],
  [176.62,20.4,23.3,25.9,30.6,32.9,36,40.7,45.9,52.3],
  [183.86,20.4,23.5,26.2,30.6,33,36.1,40.3,47,53.5],
  [191.32,20.8,24.2,26.6,31,33.6,36.6,40.9,45.3,55.2],
  [197.67,20.6,25,27.2,31.7,34.3,37.5,42.3,45.6,58.8],
  [204.57,20.7,26.1,28.4,32.9,35.6,39.1,43.4,47.5,56.3],
  [212.24,21.1,27.9,30.4,34.7,36.8,39.9,44.7,49.6,51.8],
  [219.1,21,27.9,32.2,35.5,37.6,41,45.5,48.9,51],
  [225.7,21.3,28.3,30.9,35.7,39,42,46,49.1,51.2],
  [232.29,20.8,28,30.1,34.6,37.7,41.3,46.4,51.3,56],
  [239.67,18.6,26.9,29.1,34.1,36.9,40.3,44.9,52.2,59.4],
  [246.71,18.2,25.6,27.6,32,35,39.1,43.8,52.8,58.9],
  [252.53,18,23.7,26.9,30.9,33.6,37.6,43,53.5,58.9],
  [259.47,17.9,23.2,26.3,30.3,32.8,36.5,42.2,49.2,59.5],
  [266.29,17.4,22.3,26.2,29.8,32.2,35.5,42.5,48,59.8],
  [273.33,17.9,21.8,25.8,30.1,32.4,35.6,42.7,49.4,61],
  [280.55,18.7,22.8,26.2,30.7,33.1,36.2,42.8,52.5,63.3],
  [287.34,19.8,23.5,26.5,31.8,34.2,37.5,42.1,57.2,66.2],
  [294.03,20.9,24.3,27.3,33.3,36.1,39.7,44.7,60.7,69.9],
  [301.77,23.1,27,29.9,34.9,38.1,42,48.7,58.8,68.9],
  [307.86,25.4,28.8,31.4,36.6,39.7,43.4,49.8,57.1,65.3],
  [315.47,25.1,31.2,34.1,38.6,41.2,44.6,49.9,55.5,60.7],
  [321.6,24.7,30.6,34.7,40,42.6,46.6,52.5,56.8,61.1],
];
const suunBanks=[
  [2.6,4.4,7.5,11,16.4,19.2,23.7,29.6,35],
  [117.28,33.1,42,49.6,57.4,67.4,72.2,78.3,86.3,95.9],
  [120.29,33.4,43.2,50.3,57.8,67.9,72.4,79.4,87.7,95],
  [123.32,34.1,43.1,51,58.2,68.4,73,80.1,88.6,95.5],
  [127.05,35.8,43.2,51.8,58.5,68.8,74.2,80.8,91.3,102.4],
  [129.98,37.3,43.3,51.5,58.8,68.9,73.9,81.5,92.5,110.4],
  [133.46,37.4,43.5,51.3,58.4,68.8,73.6,80.9,93.7,114.6],
  [136.27,35.8,43,51.1,58.1,68.5,73.1,80.6,93.8,114.7],
  [139.61,34.1,41.8,50.4,57.9,67.9,72.5,79.9,93,113],
  [143.35,32.6,40.6,49.2,56.8,67.3,71.9,79.3,92.3,111.2],
  [146.51,31.5,39.8,48.4,55.9,66.3,70.9,78.5,91.3,110],
  [149.29,30.9,39,47.9,55.3,65.6,70.3,77.9,90.3,109.2],
  [152.82,30.3,37.9,46.5,53.9,64.5,69.3,77.1,89.7,108.7],
  [156.05,29.7,37.2,45.5,52.7,63.2,68.2,76.2,88.6,108.5],
  [159.19,28.9,36.5,44.6,51.7,62.2,67.5,75.6,88.3,108.7],
  [162.37,28.2,36,43.8,50.9,61.4,66.5,74.6,87.1,109.2],
  [165.76,27.7,35.6,43.3,50.4,60.7,65.7,73.7,86.3,110.1],
  [168.91,27.6,35.1,42.9,50.1,60.1,65.1,73.2,86.9,111.3],
  [172.2,27.6,34.8,42.7,49.9,59.9,64.9,73,87.9,113],
  [175.86,27.6,34.6,42.6,50,60,64.9,73.1,89.5,115.4],
  [178.82,27.8,34.5,42.8,50.3,60.3,65.1,73.4,91.2,117.7],
  [182.04,28,34.6,43.1,50.8,60.6,65.5,74,93.6,120.8],
  [185.36,27.9,35,43.6,51.3,61.2,66.2,74.9,96.5,122.6],
  [188.44,28.2,35.5,44.2,51.9,61.9,67.1,76,99.6,123.5],
  [192.18,28.5,36.1,45.1,52.8,63,68.4,77.6,99.5,121.9],
  [195.2,28.8,36.7,45.9,53.7,64.1,69.7,79.2,99.3,118.8],
  [198.55,29.2,37.5,47,54.5,65.6,70.8,81.1,97.7,112.8],
  [202,29.7,38.5,48.1,55.6,66.9,72.4,81.1,95.5,107.8],
  [204.74,30.2,39.5,48.5,56.7,68,73.4,81.2,93.7,103.8],
  [208.27,30.9,41,49.3,58.1,69.1,73.7,81.4,91.7,99.3],
  [211.47,31.3,41.6,50.2,58.7,69.2,73.7,80.7,90.3,96.2],
  [214.9,31.9,41.3,51.4,59.5,69.5,73.9,79.7,87.9,92.9],
  [218.06,32.5,41.1,51.8,60.4,69.6,73.9,79.4,88.4,92.2],
];
function splitFace(m,p,q,seed,col) {
  const r=grain(seed),lo=2+Math.floor(9*r()),n=2+Math.floor(4*r());
  const depth=.72+1.34*r(),width=.46+.74*r(),lean=.66*r()-.33;
  const rows=[];
  for(let j=0;j<=n;j++){
    const t=j/n,mid=.46+lean*(2*t-1);
    const offsets=[-.53,-.18,.19,.47];
    rows.push(offsets.map((u,i)=>{
      const a=lo+j,f=mid+width*(u+.12*r()-.06);
      const [x,y,z]=mix(p[a],q[a],f);
      const end=j===0||j===n||i===0||i===3;
      const v=end?-.46:.62*depth+.62*r();
      const d=1+v/hypot(x,z);
      return [x*d,y+v*.57+(r()-.44)*.639,z*d];
    }));
  }
  for(let i=0;i<3;i++){
    for(let j=0;j<n;j++){
      const a=rows[j],b=rows[j+1],dark=i===2?.793:1.004;
      skin(m,a[i],a[i+1],b[i+1],b[i],tint(col,dark*(.837+.324*r())),fault);
    }
  }
}
function isletRock(m,bank,color) {
  const slope=bank===suunBanks,drop=bank[0];
  // Offsets expose the broken lips of lower, harder rock bands. Both
  // ends of the shelf return into the unaltered slope. Preserve gaps of
  // exposed soil in the less abrupt northern profile.
  const points=bank.slice(1).map(([deg,...r],i)=>{
    const a=deg*PI/180,g=grain(64371+i*43251);
    const buried=i===0||i===bank.length-2;
    function bed(k,shift,lift,rough=.1){
      const j=min(drop.length-2,Math.floor(k)),t=k-j;
      const radius=r[j]*(1-t)+r[j+1]*t+shift;
      const cut=.61*sin(2.31*k+a*6.871)+.628*cos(1.02*k-a*10.03);
      const phase=a+.008*cos(1.36*k)-.0132*sin(a*3.33+k);
      const y=-drop[j]*(1-t)-drop[j+1]*t+lift+(2*g()-1)*rough+.65*cut;
      return around(phase,radius+.43*cut,buried?y-6:y);
    }
    const wear=.433*sin(a*7.1)+.541*cos(a*10.3)+.945*(g()-.5);
    const w=slope?.684+.95*cos(a*5.7):1.123+.947*sin(a*5.83)-.55*cos(a*9.77);
    return [
      bed(0,-1.4,-1.98),
      bed(1,.21+wear,w-.29,.32),
      bed(1.9,.55,.39+wear,.22),
      bed(2,.73+wear,w,.25),
      bed(2.3,.13,w-.36,.13),
      bed(2.49,.38,.416,.26),
      bed(3,1.12+wear,w+.42,.35),
      bed(3.3,1.65+wear,w*.9,.19),
      bed(3.78,.27,w*.58,.23),
      bed(4,.61+wear,1.22+w*.64,.26),
      bed(4.61,1.03+wear,w,.28),
      bed(5,-.12+wear,w*.34,.31),
      bed(5.42,.856,w,.18),
      bed(6,1.619,w+.48,.25),
      bed(6.25,.73+wear,w-.54,.335),
      bed(6.652,.1,w*.6-.421,.27),
      bed(7,.66+wear,w+.18,.38),
      bed(8,.433,-3.03,.21)
    ];
  });
  const palette=[0x97a077,0x8d875d,0x959787,0xa29678,0x848174,0xa79c8c,0x988f80,color,
    0xb7ac96,0x988f82,0x8d887c,0xaca491,0x939186,0x89887a,0x79766c,0x85817a,0x696762];
  const rows=m.near?palette.map((_,i)=>i+1):[1,3,6,8,10,13,16,17];
  const step=m.near?1:2;
  for(let i=0;i<points.length-1;i+=step){
    const p=points[i],q=points[min(i+step,points.length-1)],g=grain(i*15347+4101);
    const multiplier=1.004+.078*sin(.92*i);
    let a=0;
    for(const b of rows) {
      const c=tint(palette[b-1],multiplier*(.854+.287*g()));
      skin(m,p[a],q[a],q[b],p[b],c,fault);
      a=b;
    }
    if(!m.near||i===0||i===points.length-2)continue;
    for(const [a,b]of [[1,6],[6,10],[10,14],[14,16]]) {
      const corners=[p[a],p[b],q[b],q[a]];
      m.block(corners.map(([x,,z])=>[x,z]),max(...corners.map(k=>k[1])));
    }
    // Flakes and joint fractures vary in length across the headland.
    splitFace(m,p,q,i*7857+3,0xb3a991);
    const shock=cos(i*1.316+.511)-.533*sin(i*.53);
    if(shock>-.36) {
      const [x,y,z]=mix(p[15],p[16],.524+.477*g()),h=.52+g();
      const col=tint(0x898674,.911+.17*g());
      shelf(m,x,z,y+.682+h,4+h*3.628,4.615+h*3.438,6.984,766+i,col);
    }
    if(shock>.49) {
      const [x,y,z]=p[11];
      shelf(m,x,z,y+2.51,4.968+4.616*g(),5.461+3.118*g(),7.818,2464+i,0xa2967c);
    }
    if(shock<-.154) {
      const n=1+Math.floor(3*g());
      for(let j=0;j<n;j++){
        const [x,y,z]=mix(p[1],q[1],(j+.5)/n);
        const h=.987+.683*g();
        thicket(m,x,z,y-.327,2.741+.632*g(),h,3797+i*51+j,j?0x63724c:0x57663a);
      }
    }
  }
}

function jamaeGround(m) {
  yard(m,0,-.73,13.54,13.52,-1.26,0,0xc9bda4);
  verge(m,2483,-.108,[
    [-5.184,10.351,5.133,4.938],[-1.677,11.651,3.713,2.085],[4.123,10.16,6.416,4.255],
    [9.231,7.182,6.322,3.944],[9.187,-.319,4.411,5.234],[-9.011,3.333,4.212,9.27]
  ]);
  // Keep the lower court open to the south of the entrance sill.
  coping(m,-6.59,5.75,-6.59,-7.19,-.61,.541,.388,0x979a95);
  coping(m,-6.574,-7.3,6.594,-7.3,-.58,.531,.404,0x969892);
  coping(m,6.58,-7.111,6.58,-2.94,-.74,.683,.374,0x9f9b90);
  if(m.near) {
    for(const s of [-1,1]) {
      rect(m,s*1.361,4.277,.123,3.408,.021,.063,0xd7ccb7);
      rect(m,s*1.361,4.277,.172,3.417,.008,.021,0xb0a797);
    }
    top(m,0,4.254,2.611,3.542,.031,0xcfcbc3,slab);
    for(const x of [-6.387,6.394])for(let i=0;i<7;i++){
      const z=-5.93+1.627*i;
      rect(m,x,z,.25,1.589,-.059,.037,0x8d8878);
      if(x<0||z<-3)continue;
      for(let j=0;j<11;j++)rect(m,x,z-.719+.146*j,.239,.063,.033,.069,0xaba9a3);
    }
  }
  const fringe=[[-11.69,-1.31,4.941,4.771],[-10.71,-6.2,4.351,6.992],[-7.45,-9.5,6.11,3.91],
    [3.611,-10.671,5.124,3.488],[9.672,1.874,5.623,7.757],[-4.12,6.684,6.24,1.36],[-2.791,7.69,3.85,1.848],[5.593,6.437,6.171,1.579],
    [8.088,5.128,3.35,6.981],[-7.774,3.941,4.69,5.62],[7.134,-.027,1.812,3.796]];
  for(const [i,[x,z,w,d]]of fringe.entries()) {
    grassy(m,x,z,-.076,w,d,.051,i+8623,.98);
  }
  for(const [i,p] of [[-7.78,-1.151,-.267,4.54,9.437],[-7.417,5.413,-.135,3.794,4.572],
    [1.07,-8.652,-.238,8.846,3.98],[8.9,-3.964,-.275,4.57,5.389],[8.179,2.077,-.114,3.369,3.488]].entries())rimPlants(m,...p,303+i*13);
}
export function jamaedo(m) {
  isletRock(m,jamaeBanks,0x847466);
  jamaeGround(m);
  jamaeGable(m);
  jamaeShaft(m);
  jamaePorch(m);
}

// Suundo. The stair and the two courts set its cylinder well above the
// line of the neighbouring blue roof as in the surviving ground view.
const sky=0x60afd2, fascia=0x3e90b5, brick=0xbf6846, court=-1.68;
function suunShaft(m) {
  const n=m.near?32:14;
  profile(m,m.near?[
    [2.267,-.052,0xd1d0ca],[2.259,.215,shade],[2.175,.302,lime,coat],[2.164,1.328,0xdfded7],
    [2.185,1.395,0xe4e3dd],[2.186,1.545,shade],[2.152,1.651,lime,coat],[2.114,3.858,shade],
    [2.233,3.985,0xd7d6d0],[2.277,4.137,shade],[2.481,4.212,0xe3e1da],
    [2.485,4.392,shade],[2.532,4.453,milk],[2.528,4.584]
  ]:[[2.197,-.05,lime,coat],[2.109,3.927,shade],[2.508,4.223,lip],[2.528,4.584]],n,lip);
  m.block(circle(2.209,18),8);
  gallery(m,2.42,4.584,.804,16,0xacb4b3);
  lantern(m,false);
  m.frame(0,0,-.217,()=>casing(m,0,2.18,.583,2.647,3.639,shade,sash,green));
  m.frame(0,0,PI*.863,()=>casing(m,0,2.18,.605,2.049,3.067,shade,sash,green));
  // An older stamp shows a low, square-fronted attachment.
  base(m,-2.07,-1.27,4.026,3.83,-.038,2.375,0xf4f0e5,coat,null);
  m.rect(-2.07,-1.27,4.084,3.947,2.63);
  rect(m,-2.07,-1.27,4.238,4.037,2.34,2.591,milk);
  rect(m,-2.07,-1.27,4.113,3.921,.027,.24,shade);
  casing(m,-3.121,.682,.992,.71,1.902,lip);
  m.frame(-2.07,-1.27,PI/2,()=>casing(m,0,2.056,1.173,.746,1.937,lip));
  m.frame(-2.07,-1.27,PI,()=>door(m,0,1.933,.87,.069,2.08));
  if(m.near) {
    rect(m,-2.064,-1.262,4.242,4.043,2.458,2.519,0xd0d1cb);
    const a=PI*.91;
    m.frame(0,0,a,()=>{
      rect(m,.025,2.179,.523,.091,.567,.9,shade);
      for(let i=0;i<4;i++)rect(m,.02,2.241,.461,.036,.619+i*.06,.649+i*.06,seam);
    });
    m.frame(0,0,-1.272,()=>{
      rect(m,0,2.136,.688,.371,.01,.879,0x28858d);
      rect(m,0,2.176,.738,.403,.849,.969,0x4ea7a8);
    });
  }
}
function courtStairs(m) {
  const x=5.15,z=4.573;
  m.frame(x,z,PI,()=>span(m,0,-4.08,0,2.406,court,0,.433,10));
  // Cheek walls fan out slightly at the foot of the ten risers.
  for(const s of [-1,1]) {
    const a=x+s*1.197,b=x+s*1.424;
    const c=x+s*1.212,d=x+s*1.578;
    const L=z+4.08;
    for(const [p,q]of [[a,c],[b,d]]){
      skin(m,[p,court-.028,z],[q,court-.028,L],[q,court+.136,L],[p,.166,z],0xcac2b4,stone);
    }
    for(const [p,q]of [[a,c],[b,d]])m.beam([p,.162,z],[q,court+.146,L],.094,0xd0bd9f);
    m.face([a,.162,z],[b,.162,z],[d,court+.146,L],[c,court+.146,L],0xe0cdb2);
    m.face([c,court-.031,L],[d,court-.031,L],[d,court+.146,L],[c,court+.146,L],0xb8a78e);
    for(let i=0;i<5;i++) {
      const u=i/5,v=(i+1)/5;
      m.block([[a+(c-a)*u,z+u*4.08],[a+(c-a)*v,z+v*4.08],[b+(d-b)*v,z+v*4.08],[b+(d-b)*u,z+u*4.08]],.183+court*u);
    }
    const px=x+s*1.516;
    rect(m,px,4.403,.357,.422,-.21,1.107,0xf0eee5,true);
    if(m.near){
      rect(m,px,4.403,.434,.472,1.033,1.168,milk);
      rect(m,px,4.403,.442,.47,-.077,.091,shade);
      // Red marks on both posts in the photo cannot be read reliably.
      front(m,px,4.632,.109,.189,.869,0xba5b50);
      front(m,px,4.659,.052,.419,.674,0xc36458);
    }
  }
}
function cabinRoof(m,x,z,w,d,y,peak,solar=false) {
  const x0=x-w/2,x1=x+w/2,a=z+d/2,b=z-d/2;
  for(const u of [x0,x1])m.tri([u,y-.19,a],[u,y-.19,b],[u,peak,z],milk);
  for(const s of [-1,1]) {
    const e=z+s*(d/2+.374),l=x0-.375,r=x1+.375;
    const v=(X,t)=>[X,y+(peak-y)*t,e+(z-e)*t];
    tile(m,v(l,0),v(r,0),v(r,1),v(l,1),white,tin,Math.ceil(w/3));
    m.face([l,y-.09,e],[r,y-.09,e],[r,peak-.086,z],[l,peak-.086,z],0x486e77);
    rect(m,x,e,w+.861,.154,y-.199,y+.031,fascia);
    for(const u of [l,r])m.beam(v(u,0),v(u,1),.14,sky);
    if(s<0)continue;
    if(solar)for(const shift of [-1.763,1.763]){
      const p=(u,t)=>{
        const [X,Y,Z]=v(x+shift+u,t);
        return [X,Y+.056,Z+.039];
      };
      const corners=[p(-.811,.208),p(.811,.208),p(.811,.66),p(-.811,.66)];
      m.face(...corners,0x244757);
      if(m.near) {
        for(let i=0;i<4;i++)m.beam(corners[i],corners[(i+1)%4],.055,0x94aab2);
        for(let j=1;j<=3;j++) {
          const u=j*.405-.81;
          m.beam(p(u,.211),p(u,.659),.029,0x45657b);
        }
        m.beam(p(-.805,.437),p(.804,.437),.043,0x405d6d);
      }
    }
  }
  if(m.near) {
    rect(m,x,z,w+.95,.157,peak-.053,peak+.108,0x84c7dc);
    for(let i=0,n=Math.ceil(w/.437);i<n;i++) {
      const u=x0+.067+i*w/n;
      rect(m,u,a+.013,.113,.664,y-.252,y-.121,0x567e93);
    }
  }
}
function cabinBlock(m,x,z,w,d,y,rise) {
  base(m,x,z,w,d,court-.043,y-.09,0xfff6ed,coat,null);
  rect(m,x,z,w+.079,d+.082,court-.053,court+.32,brick);
  m.rect(x,z,w+.097,d+.132,y+rise);
  m.rect(x,z,w+.923,d+.957,y+rise+.104,y-.236);
  if(m.near){
    rect(m,x,z,w+.134,d+.133,court+.288,court+.327,0xd08f70);
    rect(m,x,z,w+.112,d+.094,y-.317,y-.192,0xe1dfd4);
  }
  cabinRoof(m,x,z,w,d,y,y+rise,d>6);
}
function flowerBorder(m,x,z,n) {
  const w=n*.566;
  rect(m,x,z,w+.129,.477,court-.079,court+.141,0x51a6a0);
  rect(m,x,z,w,.373,court+.12,court+.166,0x805c42);
  if(m.near) {
    const rand=grain(n*307);
    for(let k=0;k<n;k++){
      const u=x+(k+.5-n/2)*.566;
      const y=court+.142;
      rect(m,u,z+.018,.519,.49,court+.042,court+.178,k%2?0x7ab3a4:0x64a6a5);
      m.foliage(()=>{
        for(let i=0;i<3;i++){
          const q=u+(i-1)*.156;
          const f=y+.15+rand()*.156,v=z+.106*(rand()-.5);
          m.beam([q,y,v],[q,f,v],.038,0x748444);
          m.tri([q,f-.061,v],[q-.079,f-.03,v],[q,f-.164,v+.07],0x698745);
          m.tri([q,f-.121,v],[q+.145,f+.019,v+.024],[q+.025,f-.045,v],0x678043);
          const col=[0xb24e46,0xfbf2c2,0xe39a89,0xeee2ce][(i+k)%4];
          m.ring(q,v,.064,.076,f-.028,.052,.047,f+.032,col,5,tint(col,1.08));
        }
      });
    }
  }
  m.rect(x,z,w+.12,.53,court+.335);
}
function cottage(m) {
  const eave=1.087;
  // Green window casings, a red ochre plinth and a shallow recess at the
  // door distinguish this court from a generic detached house.
  cabinBlock(m,16.236,.76,7.494,6.4,eave,1.106);
  for(const s of [-1,1]){
    const x=16.236+s*5.411;
    m.frame(x,.911,PI/2,()=>cabinBlock(m,0,0,8.17,3.328,eave+.012,.981));
    casing(m,x,5.039,.949,-.663,.581,milk,sash,0x33776d);
    m.frame(x,.911,s===1?-PI/2:PI/2,()=>{
      for(const u of [-2.011,1.772])casing(m,u,1.688,1.019,-.67,.544,lip,sash,green);
    });
    m.frame(x,.911,PI,()=>casing(m,0,4.103,1.026,-.623,.53,milk));
    rect(m,x,5.02,.477,.135,1.245,1.537,0x9e5e44);
    if(m.near) {
      rect(m,x,5.086,.248,.059,1.254,1.422,0xa4513c);
      rect(m,x,5.081,.412,.051,1.477,1.523,0xcf9c73);
    }
    casing(m,16.236+s*2.411,3.999,1.228,-.7,.513,milk,sash,green);
    m.frame(16.236,.76,PI,()=>{
      casing(m,s*2.132,3.243,1.191,-.731,.559,milk,sash,green);
    });
    flowerBorder(m,16.236+s*2.327,4.451,4);
  }
  door(m,16.236,4.018,1.185,court+.208,.623,0x205850);
  rect(m,16.236,4.337,1.741,.571,court-.065,court+.161,0xc6c4ba);
  m.tread(16.236,4.337,1.741,.571,court+.161);
  rect(m,16.236,4.097,4.584,.121,.61,.852,0x7b4135);
  if(m.near){
    for(const side of [-1,1]) {
      rect(m,16.236+side*.678,4.147,.092,.223,court+.16,.664,0x358a78);
      rect(m,16.236+side*.736,4.069,.057,.173,court+.2,.641,0x86bab1);
    }
    rect(m,16.236,4.164,4.667,.079,.59,.656,0x81352d);
    rect(m,16.236,4.161,4.61,.073,.811,.856,0xac6d55);
    rect(m,17.273,4.066,.537,.1,-.052,.254,0x797565);
    for(const s of [-1,1]) {
      const u=16.236+s*3.482;
      m.disc(u,4.134,.064,court+.194,.86,0x879ba0,7);
      rect(m,u,4.177,.216,.231,court+.103,court+.36,0xc27c5b);
    }
  }
  flowerBorder(m,21.658,5.4,5);
  flowerBorder(m,10.806,5.4,4);
}
function suunGround(m) {
  verge(m,113,-1.812,[
    [-7.71,16.922,5.817,3.361],[3.647,16.86,7.628,3.621],
    [16.143,16.46,6.169,2.684],[-12.439,6.82,4.113,9.423]
  ]);
  // The upper court overlaps the lower one at the stone face. Only the
  // stair treads join them. Both landings use their visible elevation.
  yard(m,6.371,4.041,32.58,22.338,-2.858,court,0xbeaf96);
  base(m,1.17,-1.133,15.2,11.412,-2.83,0,0xc8b498,stone,null);
  top(m,1.17,-1.133,15.2,11.412,0,0xbab7a1,grit,5,4);
  m.tread(1.17,-1.133,15.2,11.412,0);
  for(const [i,[x,u]]of [[-6.387,3.669],[6.631,8.741]].entries()) {
    const w=u-x,v=(x+u)/2;
    base(m,v,4.593,w,.53,-1.94,.047,0xb39c80,stone,null);
    top(m,v,4.593,w,.53,.047,0x9f9274,grit);
    m.rect(v,4.593,w,.585,.663);
    grassy(m,v,4.33,.059,w*.942,.821,.082,117+i,.14);
    const n=m.near?Math.ceil(w/.524):Math.ceil(w/1.32);
    for(let j=0;j<n;j++)thicket(m,x+(j+.5)*w/n,4.369,.045,w/n+.4,.53+.077*cos(2*j),63+i*7+j,0x798641);
    if(m.near){
      const rand=grain(i+85311);
      for(let j=0;j<Math.floor(w/.257);j++) {
        const x0=x+.16+j*.257,t=rand()*1.17-1.51;
        const shade=tint(0xa39074,.782+rand()*.485);
        const a=x0-.106,b=x0+.121,h=.123+rand()*.159;
        skin(m,[a,t,4.871],[b,t+.014,4.904],[b-.043,t+h,4.882],[a-.019,t+h+.04,4.887],shade,fault);
        if(j%3===1){
          const y0=-.35+.154*rand();
          skin(m,[a-.059,y0,4.871],[b+.02,y0-.03,4.883],[b+.045,y0+.147,4.88],[a,y0+.168,4.914],0xccba94,fault);
        }
      }
    }
  }
  coping(m,-6.238,-6.491,8.536,-6.491,-.971,.521,.454,0xc2ae8c);
  coping(m,-6.228,-6.17,-6.228,4.31,-1.88,.526,.393,0xb19f84);
  coping(m,8.516,-6.175,8.516,4.43,-1.88,.527,.4,0xc4b697);
  courtStairs(m);
  for(const [j,[x,z,w]]of [[7.159,1.565,1.974],[6.706,-.576,2.13],[7.357,.431,2.283]].entries()){
    thicket(m,x,z,-.093,w,.492+.112*j,133+j,0x617543);
  }
  if(m.near)m.foliage(()=>{
    // Low pink blossoms on the broken grass edge in front of the lower court.
    const g=grain(36621);
    for(let i=0;i<18;i++){
      const u=-3.67+4.91*g(),v=13.73+.641*g(),h=court+.267+.17*g();
      const base=[u,court+.026,v];
      const tip=[u+.124*g(),h,v-.034];
      m.beam(base,tip,.031,0x6a7846);
      m.tri([u+.031,h-.122,v],[u-.16,h-.068,v+.108],[u+.044,h-.263,v-.062],0x647c41);
      m.ring(tip[0],tip[2],.081,.054,h-.031,.067,.077,h+.026,i%2?0xbf6e95:0xe8a6bc,5,0xf5c3cd);
    }
  });
  for(const [i,p]of [[-4.451,2.503,.023,2.571,2.226],[7.724,-4.261,.024,1.383,3.476],
    [-8.129,3.311,court+.026,2.476,5.058],[18.427,13.46,court+.027,6.063,2.879],
    [-5.514,12.673,court+.027,6.957,3.023]].entries())rimPlants(m,...p,811+17*i);
  for(const [i,[x,z,w,d]]of [[-1.679,14.16,7.732,1.513],[12.92,13.94,4.262,2.165],
    [20.482,8.958,3.337,2.66],[.021,3.079,5.96,1.47]].entries()){
    grassy(m,x,z,i===3?.037:court+.031,w,d,.043,983+i,.236);
  }
}
export function suundo(m) {
  isletRock(m,suunBanks,0x8c877b);
  suunGround(m);
  suunShaft(m);
  cottage(m);
}

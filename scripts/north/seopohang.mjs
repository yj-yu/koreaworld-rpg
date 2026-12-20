// Seopohang. Four distinct excavated floors, not a synchronous village.
// The plan of each cut follows published measurements or drawings. Their
// relative positions on the hillside are an estimate. No roofs are inferred.
import {TEX,TAU,PI,DEG,sin,cos,hypot,tint,min,max,abs,turn} from './model-kit.mjs';

const section=TEX.tower, earth=TEX.station, finds=TEX.clock;
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const noise=(x,z=0)=>{
  const v=sin(517.21*x+53.72*z+1.71)*47921.387;
  return v-Math.floor(v);
};
const lerp=(a,b,k)=>a.map((v,j)=>v+(b[j]-v)*k);
const xy=(p,x,z)=>{const [a,b]=turn(x,z,p.yaw);return [p.x+a,p.z+b];};
const uv=(x,y)=>[(x-2.304)/251.392,(253.696-y)/251.392];
const tile=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const turf=tile(6,134,116,116),grit=tile(6,6,116,116);

const mineral=c=>(Math.round((c>>16)*.883)<<16)|(Math.round((c>>8&255)*.79)<<8)|Math.round((c&255)*.676);
const fade=(a,b,t)=>{
  const ch=k=>Math.round((a>>k&255)*(1-t)+(b>>k&255)*t);
  return ch(16)<<16|ch(8)<<8|ch(0);
};
function lawn([x,y,z]) {
  const d=min(W-abs(x),D-abs(z));
  const f=min(1,max(0,(d-.68+.938*(noise(x,z)-.5))/5));
  return tint(fade(0xa9c394,0x91a365,f),.952+.091*noise(x,z));
}
function shaded(m,points,colors,map,tex=earth){
  for(const j of [0,1,3,1,2,3])m.vertex(points[j],colors[j],m.near?tex:0,map[j]);
}
function cover(m,points,map=turf){
  const c=points.map(lawn);
  const open=points.some(([x,y,z])=>min(W-abs(x),D-abs(z))<.074);
  shaded(m,points,c,map,open?0:earth);
}

const surface=(m,a,b,c,d,t,tex=earth,map=grit)=>{
  if(map===grit)t=mineral(t);
  if(m.near)m.face(a,b,c,d,t,tex,map);
  else m.face(a,b,c,d,t);
};
const cap=(m,a,b,c,t,tex=earth,map=grit)=>{
  if(map===grit)t=mineral(t);
  if(m.near)m.tri(a,b,c,t,tex,map);
  else m.tri(a,b,c,t);
};
const grade=z=>.072*z;
const ground=(x,z,h=0)=>[x,grade(z)+h,z];
const perimeter=(p,i)=>p[(i+p.length)%p.length];
const entry=153.2*DEG,half=26.6*DEG;
const W=28.43,D=14.26,L=8.54;

// Dimensions are metres along the excavation drawings. Local +X runs
// northeast, +Z uphill. The north arrows differ slightly between reports.
const beds=[
  {id:3,x:-12.75,z:.14,y:-.63,rx:2.24,rz:2.24,p:2,yaw:22.6*DEG,l:-18.3,r:-8.82},
  {id:9,x:-3.15,z:0,y:-1,rx:3,rz:6,p:3.82,yaw:26.7*DEG,l:-8.82,r:2.66},
  {id:24,x:6.72,z:-.71,y:-.956,rx:2.13,rz:2.036,p:8,yaw:21*DEG,l:2.66,r:10.45},
  {id:1,x:14.49,z:.37,y:-.474,rx:1.7,rz:1.85,p:5.63,yaw:23*DEG,l:10.45,r:18.84}
];

// The southeast end of the long floor narrows towards its last line of
// scattered river stones. Keep a common ray at the corners of the field.
function longFloor(p,x,z) {
  const taper=max(0,z/p.rz)**1.74;
  return abs((x+.337*taper)/(p.rx-.203*taper))**p.p+abs(z/p.rz)**p.p;
}

function outline(p,near) {
  const mouth=p.id===3;
  const n=near?p.id===9?65:49:22;
  const angles=[];
  const add=a=>angles.push((a+TAU)%TAU);
  for(const x of [p.l,p.r])for(const z of [-L,L])add(Math.atan2(z-p.z,x-p.x));
  if(mouth){add(entry-half);add(entry+half);}
  for(let i=0;i<n;i++){
    const a=TAU*i/n;
    if(angles.some(b=>abs(a-b)<.038||abs(a-b)>TAU-.038))continue;
    if(mouth&&abs(a-entry)<half)continue;
    add(a);
  }
  angles.sort((a,b)=>a-b);
  if(mouth) {
    const start=angles.findIndex(a=>abs(a-entry-half)<1e-4);
    angles.push(...angles.splice(0,start));
  }
  return angles.map((a,i)=>{
    const X=cos(a),Z=sin(a),u=cos(a-p.yaw),v=sin(a-p.yaw);
    let R=1/(abs(u/p.rx)**p.p+abs(v/p.rz)**p.p)**(1/p.p);
    if(p.id===9&&v>0) {
      let l=0,h=R*1.12;
      for(let j=0;j<16;j++){
        const r=(l+h)/2;
        if(longFloor(p,r*u,r*v)<=1)l=r;else h=r;
      }
      R=l;
    }
    const base=[p.x+X*R,p.y,p.z+Z*R];
    const rim=p.id===24?.288+.139*u+.068*v:.103+.107*noise(i,p.id);
    const x=base[0]+X*rim,z=base[2]+Z*rim;
    const y=grade(z)+.032*noise(i,p.x)+(p.id===24?.248*u:0);
    return {a,base,lip:[x,y,z]};
  });
}

// The plan shows an entrance beyond the rounded cut. Both splayed
// sides of the stair land at the floor, leaving the middle open to a visitor.
function gate(p,s,t,y) {
  const [x,z]=turn(s,t,entry);
  return [p.x+x,y??grade(p.z+z),p.z+z];
}
const portal=2.24*cos(half),gap=2.24*sin(half);
function landing(m,p,ring){
  const start=ring[0],end=ring.at(-1);
  const stairs=[portal,2.417,2.826,3.24];
  const levels=[-.436,-.239,-.04];
  const lips=[];
  for(const s of [-1,1]){
    const top=s<0?end:start;
    top.lip=gate(p,portal,s*(gap+.126));
    const side=gate(p,3.24,s*(gap+.126));
    lips.push(side);
    m.block([top.base,gate(p,3.24,s*gap),side,top.lip].map(([x,y,z])=>[x,z]),.76);
  }
  for(let j=0;j<levels.length;j++){
    const a=stairs[j],b=stairs[j+1],h=levels[j];
    const corner=(s,t,y)=>gate(p,s,t*gap,y);
    const M=corner(a,-1,h),N=corner(a,1,h),P=corner(b,1,h),Q=corner(b,-1,h);
    const c=tint(0xceac7d,.927+.061*noise(j));
    m.turf(()=>stair(m,p,[M,N,P,Q],j,h,c));
    const prev=j?levels[j-1]:p.y;
    surface(m,corner(a,1,prev),corner(a,-1,prev),M,N,0xad8566);
    for(const s of [-1,1]){
      surface(m,corner(a,s,h),corner(b,s,h),gate(p,b,s*(gap+.126)),gate(p,a,s*(gap+.126)),0x986745);
    }
    m.frame(p.x,p.z,entry,()=>m.tread((a+b)/2,0,b-a,gap*2+.074,h));
  }
  const a=gate(p,3.24,-gap,levels.at(-1)),b=gate(p,3.24,gap,levels.at(-1));
  surface(m,a,b,lips[1],lips[0],0xb68556);
  return lips;
}


// A little overhang at a shelly band and dark loose gravel at the foot
// break up the long faces. These are textures, not a measured section.
function exposed(m,p,a,b,i) {
  const dx=246/7,slot=i%7;
  const band=q=>{
    const foot=lerp(q.base,q.lip,min(.218,.054/(q.lip[1]-p.y)));
    const mid=lerp(foot,q.lip,.439+.126*noise(q.a,p.x));
    const k=.02+.037*noise(q.a,p.z);
    mid[0]-=cos(q.a)*k;mid[2]-=sin(q.a)*k;
    return [foot,mid];
  };
  const [A,M]=band(a),[B,N]=band(b),u=5+slot*dx;
  const k=tint(0xf1d5b6,.938+.09*noise(p.x,i));
  m.face(a.base,b.base,B,A,0x674732);
  m.face(A,B,N,M,tint(k,.95),section,tile(u,122,dx,128));
  m.face(M,N,b.lip,a.lip,k,section,tile(u,6,dx,116));
  if(noise(i,p.id)>.641){
    const w=hypot(M[0]-N[0],M[2]-N[2]);
    const count=max(1,Math.floor(w/.118));
    for(let j=0;j<count;j++){
      const h=(j+.5)/count;
      const C=lerp(M,N,h),r=.032+noise(j,i)*.026;
      const point=(s,y,d)=>{
        const P=lerp(M,N,h+s/w);
        return [P[0]-d*cos(a.a),C[1]+y,P[2]-d*sin(a.a)];
      };
      const E=point(-r,-.015,-.012),F=point(r,.004,-.019);
      const G=point(-.014,.028,-.012),H=point(0,-.014,.036);
      m.tri(E,G,H,0xa99277);m.tri(G,F,H,j%3?0xf5e2c8:0xd3bf99);m.tri(E,H,F,0x736554);
    }
  }
}

function trench(m,p,ring) {
  const n=ring.length,num=p.id===3?n-1:n;
  for(let i=0;i<num;i++){
    const a=ring[i],b=perimeter(ring,i+1);
    if(m.near)exposed(m,p,a,b,i);
    else m.face(a.base,b.base,b.lip,a.lip,0x8e684c);
    if(p.id===3){
      // Both sides of the cut are solid. Share corners to avoid gaps on
      // a turn, even when the camera looks uphill through the stepped slot.
      const q=[a.base,b.base,b.lip,a.lip];
      m.block(convex(q.map(([x,y,z])=>[x,z])),.876);
    }
  }
  if(p.id!==3){
    const corners=ring.map(({lip:[x,y,z]})=>[x,z]);
    m.block(convex(corners),p.id===9?1.136:1.032);
  }
}

// Andrew's monotone chain on the centimetre grid of collision polygons.
function convex(points) {
  const sorted=points.map(p=>p.map(x=>Math.round(100*x)/100)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const half=line=>{
    const out=[];
    for(const q of line){
      while(out.length>1){
        const a=out.at(-2),b=out.at(-1);
        if((b[0]-a[0])*(q[1]-b[1])-(b[1]-a[1])*(q[0]-b[0])>.0015)break;
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0,-1);
  };
  return half(sorted).concat(half(sorted.reverse()));
}

function margins(m,p,rim) {
  const field=rim.map(([x,y,z],j)=>{
    const u=x-p.x,v=z-p.z;
    const r=min(((u<0?p.l:p.r)-p.x)/u,((v<0?-L:L)-p.z)/v);
    const far=ground(p.x+r*u,p.z+r*v);
    const t=min(.64,(.233+.268*noise(p.id,j))/max(.15,hypot(x-far[0],z-far[2])));
    const edge=lerp([x,y,z],far,t);
    edge[1]=grade(edge[2])+.012*noise(j,p.z);
    return [edge,far];
  });
  for(let j=0;j<field.length;j++){
    const a=rim[j],b=perimeter(rim,j+1);
    const [u,v]=field[j],[s,t]=perimeter(field,j+1);
    surface(m,a,b,s,u,tint(0xc19968,.972+.069*noise(j,p.x)));
    const n=m.near?Math.ceil(max(hypot(u[0]-v[0],u[2]-v[2]),hypot(s[0]-t[0],s[2]-t[2]))/3.61):1;
    for(let k=0;k<n;k++) {
      const patch=[lerp(u,v,k/n),lerp(s,t,k/n),lerp(s,t,(k+1)/n),lerp(u,v,(k+1)/n)];
      const axes=[0,2].map(i=>patch.map(p=>p[i]));
      const low=axes.map(a=>min(...a)),width=max(...axes.map(a=>max(...a)-min(...a)),3.6);
      const map=patch.map(([x,y,z])=>uv(6+116*(x-low[0])/width,134+116*(z-low[1])/width));
      cover(m,patch,map);
    }
  }
}

function groundCover(m){
  const fill=(x0,x1,z0,z1)=>{
    const n=Math.ceil((x1-x0)/(m.near?3.56:12.2)),k=Math.ceil((z1-z0)/(m.near?2.86:10.3));
    const at=(i,j)=>ground(x0+(x1-x0)*i/n,z0+(z1-z0)*j/k);
    for(let i=0;i<n;i++)for(let j=0;j<k;j++)
      cover(m,[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)]);
  };
  fill(-W,beds[0].l,-L,L);fill(beds.at(-1).r,W,-L,L);
  fill(-W,W,-D,-L);fill(-W,W,L,D);
  const vertices=[[-W,D],[W,D],[W,-D],[-W,-D]];
  for(let i=0;i<4;i++){
    const lower=([x,z])=>ground(1.054*x,1.077*z,x>0&&z<0?-.258:-.164);
    const a=vertices[i],b=perimeter(vertices,i+1);
    cover(m,[ground(...a),ground(...b),lower(b),lower(a)]);
  }
}
// Only the entrance of the circular cut leads down to a floor. Clip the
// shallow contour bands to each side of it, including both stair cheeks.
function walking(m) {
  if(!m.near)return;
  const p=beds[0],steps=[[1.78,1.08],[3.4,1.08],[3.4,-1.08],[1.78,-1.08]].map(([a,b])=>gate(p,a,b));
  m.tread(p.x,p.z,7.2,5.18,p.y);
  const band=(a,b,n,clip)=>{
    const d=(b-a)/n;
    for(let i=0;i<n;i++) {
      const z=a+(i+.5)*d;
      const tread=(l,r)=>m.tread((l+r)/2,z,r-l,d,grade(z));
      if(!clip){tread(-W,W);continue;}
      const r=Math.sqrt(max(0,2.242**2-(z-p.z)**2));
      const x=[p.x-r,p.x+r];
      for(let j=0;j<steps.length;j++){
        const A=steps[j],B=perimeter(steps,j+1);
        if((z-A[2])*(z-B[2])<=0)x.push(A[0]+(B[0]-A[0])*(z-A[2])/(B[2]-A[2]));
      }
      tread(-W,min(...x));tread(max(...x),W);
    }
  };
  band(-D,-2.12,11,false);
  band(-2.12,2.64,28,true);
  band(2.64,D,11,false);
  m.frame(p.x,p.z,entry,()=>m.tread(3.53,0,.58,2.22,.132));
}

// Centres relative to the published plans. The wall sockets of Bronze Age
// house 1 are a spacing estimate. There is no inferred grid in house 9.
function sockets(p) {
  if(p.id===3)return [
    [-1.04,-2.1,.06],[-.51,-2.22,.08],[.7,-1.69,.07],[-1.22,-1.11,.122],
    [.29,-1.22,.065],[1.14,-.96,.096],[1.7,-.27,.081],[1.75,.67,.088],
    [1.57,1.48,.067],[-.23,2.19,.065],[-1.5,.96,.086],[-1.57,.61,.06],
    [-1.2,.01,.073],[-.56,.42,.133],[-1.415,1.247,.076]
  ];
  if(p.id===24)return [
    [-1.38,-1.61,.105],[-.26,-1.56,.098],[.84,-1.48,.094],[1.27,-1.5,.087],[1.67,-1.46,.076],
    [.36,-.99,.076],[1.25,-1.16,.059],[1.74,-.97,.091],[.53,-.73,.054],[1.77,-.39,.088],
    [1.79,-.11,.066],[-1.8,-.68,.076],[-1.62,-.69,.059],[-1.03,-.68,.08],[-.57,-.37,.105],
    [-.49,-.01,.077],[-1.77,.08,.092],[-1.76,.87,.089],[-.71,.45,.06],[-.86,.74,.063],
    [-.31,.49,.129],[.91,.06,.062],[1.04,.36,.077],[.94,1.13,.097],[1.81,.57,.083],
    [1.68,.74,.066],[1.89,1.21,.08],[-.89,1.42,.075],[-1.47,1.65,.054],[-1.26,1.65,.062],
    [-1.11,1.75,.052],[-.78,1.76,.073],[-.47,1.77,.062],[-.18,1.85,.063],[.04,1.82,.062],
    [.25,1.82,.063],[.58,1.94,.064],[.78,1.91,.073],[1.16,1.86,.062],[1.38,1.96,.061],
    [1.59,1.83,.068],[1.96,1.91,.063],[1.95,1.58,.071]
  ];
  if(p.id===1){
    const pts=[];
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)pts.push([s*1.495,(j-2)*.727,.079+noise(j,s)*.031]);
      for(let j=0;j<3;j++)pts.push([.74*(j-1),s*1.66,.075+noise(s,j+1)*.018]);
    }
    return pts;
  }
  return [];
}

// A small incremental triangulation connects real holes to the exposed
// floor. Quantize in advance so that neighbouring cuts share each edge.
function floorMesh(points) {
  const first=points.length;
  points.push([-64,-52],[65,-52],[0,64]);
  const face=(a,b,c)=>{
    const [x,z]=points[a],[i,j]=points[b],[u,v]=points[c];
    const X=i-x,Z=j-z,U=u-x,V=v-z,det=2*(X*V-Z*U);
    if(abs(det)<1e-7)return;
    const l=X*X+Z*Z,h=U*U+V*V;
    const dx=(l*V-Z*h)/det,dz=(X*h-l*U)/det;
    return {sides:det<0?[a,b,c]:[a,c,b],x:x+dx,z:z+dz,d:dx**2+dz**2};
  };
  let faces=[face(first,first+1,first+2)];
  for(let i=0;i<first;i++) {
    const [x,z]=points[i],rim=new Map();
    faces=faces.filter(q=>{
      if((x-q.x)**2+(z-q.z)**2>q.d+1e-8)return true;
      for(let j=0;j<3;j++){
        const a=q.sides[j],b=q.sides[(j+1)%3],key=min(a,b)*first*2+max(a,b);
        if(!rim.delete(key))rim.set(key,[a,b]);
      }
      return false;
    });
    for(const [a,b] of rim.values()){
      const q=face(a,b,i);
      if(q)faces.push(q);
    }
  }
  return faces.filter(q=>q.sides.every(i=>i<first)).map(q=>q.sides);
}

const cm=x=>Math.round(50*x)/50;
function socket(m,pts,x,z,h,r,delta,depth,id){
  const count=r>.103?9:r>.07?8:6;
  const rim=many(count,i=>{
    const b=delta+i*TAU/count;
    const X=cm(x+r*cos(b)),Z=cm(z+r*sin(b));
    pts.push([X,Z,id]);
    return [X,h,Z];
  });
  const heel=rim.map(([u,y,v])=>[cm(x+(u-x)*.705),y-depth,cm(z+(v-z)*.705)]);
  for(let i=0;i<count;i++){
    const j=(i+1)%count;
    m.face(rim[i],heel[i],heel[j],rim[j],tint(0x64422b,.91+.21*cos(TAU*i/count)));
    m.tri([x,h-depth,z],heel[j],heel[i],0x36291f);
  }
}

// Small impressions at the sides of the stair are visible on the plan.
// Their function and depth are not known.
function stair(m,p,corners,j,h,color) {
  if(!m.near)return surface(m,...corners,color);
  const marks=[[[2.306,.792,.054]],[[2.707,.286,.073],[2.631,-.446,.058],[2.501,-.763,.061]],
    [[3.017,-.448,.073],[3.091,-.625,.048],[3.135,-.779,.051],[2.975,.905,.053],[3.119,.796,.057]]];
  const pts=corners.map(([x,y,z])=>[cm(x),cm(z),0]);
  for(const [i,[s,t,r]] of marks[j].entries()){
    const [x,y,z]=gate(p,s,t,h);
    socket(m,pts,x,z,y,r,i*.39,.064,i+1);
  }
  for(const face of floorMesh(pts)){
    const q=face.map(i=>pts[i]);
    if(q[0][2]&&q.every(p=>p[2]===q[0][2]))continue;
    cap(m,...q.map(([x,z])=>[x,h,z]),mineral(color),earth,q.map(([x,z])=>{
      const [a,b]=turn(x-p.x,z-p.z,-entry);
      return uv(64+54*b,8+72*(a-portal));
    }));
  }
}

function pavement(m,p,ring){
  if(!m.near) {
    for(let j=0;j<ring.length;j++)m.tri([p.x,p.y,p.z],perimeter(ring,j+1).base,ring[j].base,0xa58057);
    return;
  }
  const pts=ring.map(({base:[x,y,z]})=>[cm(x),cm(z),0]);
  const mouths=[];
  for(const [u,v,r] of sockets(p)){
    const a=min(1,1/(abs(u/(p.rx-.077-r))**p.p+abs(v/(p.rz-.077-r))**p.p)**(1/p.p));
    const [x,z]=xy(p,a*u,a*v);
    mouths.push([x,z,r]);
    socket(m,pts,x,z,p.y,r,TAU*noise(u,v),.09+noise(u,z)*.094,mouths.length);
  }
  const d=p.id===9?.86:.6;
  for(let i=-p.rx+d*.47;i<p.rx;i+=d)for(let j=-p.rz+d*.46;j<p.rz;j+=d){
    const u=i+(noise(i,j)-.5)*d*.68,v=j+(noise(j,i)-.5)*d*.72;
    if(abs(u/(p.rx-.116))**p.p+abs(v/(p.rz-.116))**p.p>.92)continue;
    if(p.id===3&&u*cos(entry-p.yaw)+v*sin(entry-p.yaw)>portal-.056)continue;
    if(p.id===9&&longFloor(p,u,v)>.889)continue;
    const [x,z]=xy(p,u,v);
    if(!mouths.some(([a,b,r])=>hypot(a-x,b-z)<r+.095))pts.push([cm(x),cm(z),0]);
  }
  for(const triangle of floorMesh(pts)){
    const [a,b,c]=triangle.map(i=>pts[i]);
    if(a[2]&&a[2]===b[2]&&a[2]===c[2])continue;
    const [x,z]=[0,1].map(i=>(a[i]+b[i]+c[i])/3);
    const k=1-.112*max((abs(x-p.x)/p.rx)**2,(abs(z-p.z)/p.rz)**2)+.042*noise(x,z);
    const shade=mineral(p.id===24?0xd9ac80:p.id===1?0xe1b788:0xdab385);
    m.tri(...[a,b,c].map(([x,z])=>[x,p.y,z]),tint(shade,max(.806,k)),earth,
      [a,b,c].map(([i,j])=>uv(64+max(-58,min(58,62*(i-x))),64+max(-58,min(58,62*(j-z))))));
  }
}

// Irregular fire-reddened stones meet each other without a regular tile
// grid. In house 9 only the three middle hearths had a paved centre.
const hearths={
  3:[[-.11,-.24,.394,.435,-7]],
  9:[[-.12,-3.16,.245,.404,-9],[.096,-1.87,.428,.456,37],[-.318,-.416,.503,.49,35],
     [-.174,1.577,.473,.454,32],[.54,2.746,.254,.298,-7]],
  24:[[.304,-.148,.484,.361,28]],
  1:[[0,0,.518,.442,26]]
};
const flint=[0xc0ad92,0xa79d8e,0xba9783,0xb3a791,0xd6bc9d,0x8e877f,0x8b7762];
const rockMap=(x,z)=>uv(192+x*54,64+z*54);

function worn(m,x,z,y,border,h,seed,c){
  const shade=c||flint[Math.floor(noise(seed,3)*flint.length)];
  const at=(q,u,d)=>[x+(q[0]-x)*u,y+d,z+(q[1]-z)*u];
  const side=border.map(a=>at(a,.988,-.008));
  const top=border.map((a,i)=>at(a,.72+.108*noise(seed,i),h*(.74+.23*noise(i,x))));
  const size=max(...border.map(a=>hypot(a[0]-x,a[1]-z)));
  const map=border.map(a=>rockMap((a[0]-x)/size,(a[1]-z)/size));
  for(let i=0;i<side.length;i++) {
    const j=(i+1)%side.length;
    m.face(side[j],side[i],top[i],top[j],tint(shade,.492+.245*noise(z,i)));
    m.tri([x,y+h,z],top[j],top[i],tint(shade,1+.106*noise(i,seed)),earth,[rockMap(0,0),map[j],map[i]]);
  }
}

function pebble(m,x,z,y,a,b,h,r,c) {
  const n=a>.097?7:5;
  const curve=many(n,i=>{
    const t=i*TAU/n,w=.877+.168*noise(i,x);
    const [u,v]=turn(cos(t)*a*w,sin(t)*b*w,r);
    return [x+u,z+v];
  });
  worn(m,x,z,y,curve,h,x*z,c);
}

function pavementStones(m,x,z,y,a,b,n){
  const seeds=many(n,i=>{
    const s=Math.sqrt((i+.56)/n),t=i*2.39996+x;
    return [x+a*s*cos(t),z+b*s*sin(t)];
  });
  for(const [u,v] of seeds){
    let q=many(18,i=>[x+a*cos(i*TAU/18),z+b*sin(i*TAU/18)]);
    for(const [r,s] of seeds) {
      if(hypot(r-u,s-v)>.46||(r===u&&s===v))continue;
      const side=([i,j])=>(i-(u+r)*.5)*(u-r)+(j-(v+s)*.5)*(v-s);
      const out=[];
      for(let i=0;i<q.length;i++) {
        const A=q[i],B=perimeter(q,i+1),M=side(A),N=side(B);
        if(M>=0)out.push(A);
        if(M*N<0)out.push(lerp(A,B,M/(M-N)));
      }
      q=out;
    }
    let border=[];
    for(const a of q) {
      if(border.length&&hypot(...a.map((v,j)=>v-border.at(-1)[j]))<.046)continue;
      border.push(a);
    }
    if(border.length>3&&hypot(...border[0].map((v,j)=>v-border.at(-1)[j]))<.046)border.pop();
    if(border.length>=3)worn(m,u,v,y,border.map(a=>lerp(a,[u,v],.074)),.068+.049*noise(u,z),v);
  }
}

function fireplace(m,p,[x,z,a,b,n]){
  const y=p.y;
  const steps=m.near?18:8;
  const ring=many(steps,i=>{
    const t=i*TAU/steps,k=.94+.137*noise(i,z);
    const s=cos(t)*k,r=sin(t)*k;
    const rim=p.id===24?.064:.108;
    return [[x+(a+rim)*s,y+.018,z+(b+rim*.82)*r],[x+(a+.031)*s,y+.025,z+(b+.018)*r],uv(192+s*53,192+r*53)];
  });
  for(let i=0;i<steps;i++) {
    const [A,B,v]=ring[i],[U,V,u]=perimeter(ring,i+1);
    if(m.near)surface(m,A,U,V,B,tint(0x9c5737,.917+.156*noise(i,z)));
    cap(m,[x,y+.026,z],V,B,n<0?0xb69373:m.near?0x996d56:0x968879,earth,[uv(192,192),u,v]);
  }
  if(!m.near)return;
  if(n<0){
    for(let i=0;i< -n;i++){
      if(p.id===3&&[1,2].includes(i))continue;
      const t=(i+.134)*TAU/-n;
      pebble(m,x+(a-.029)*cos(t),z+(b-.031)*sin(t),y,min(.117,a*.38),.065+.042*noise(z,i),.119+.037*noise(i,z),t+PI/2);
    }
    for(let i=0;i<14;i++){
      const t=i*2.399,r=.07+.56*noise(x,i);
      const u=x+r*a*cos(t),v=z+r*b*sin(t);
      m.tri([u-.015,y+.048,v+.014],[u+.018,y+.05,v+.01],[u+.002,y+.047,v-.036],i%3?0x352a27:0xb48f78);
    }
  }else pavementStones(m,x,z,y,a,b,n);
}

function scatter(m,p) {
  if(p.id===9){
    const clusters=[
      [-1.52,-3.13,1],[-.95,-2.58,2],[.153,-2.66,5],[.93,-2.62,1],[-.557,-2.069,8],
      [-.365,-1.184,1],[.607,-.853,2],[.681,-.317,3],[.689,.078,4],[1.19,.13,2],
      [2,.074,2],[2,.601,3],[-1.31,.105,11],[-.64,.7,2],[.908,1.152,3],[1.018,1.881,3],
      [-1.075,1.797,4],[1.091,3.342,3],[1.403,3.936,5],[1.57,4.548,2],[1.44,5.109,2],[1.587,5.414,2]
    ];
    for(const [x,z,k] of clusters)for(let i=0;i<k;i++){
      const t=2.39996*i,r=.112*Math.sqrt(i);
      pebble(m,x+r*cos(t),z+r*sin(t),p.y,.061+.046*noise(x,i),.05+.023*noise(i,z),.049+.035*noise(z,i),t+x);
    }
  }
}


// Portable finds locate the periods. Apart from the two shell groups, the
// locations of these representative broken objects are illustrative.
function pot(m,p,x,z,style,rotation) {
  const y=p.y;
  const red=style===2,stamp=style===0;
  const sections=red?[[.113,0],[.179,.121],[.166,.199],[.119,.287],[.126,.355]]:
    stamp?[[.108,0],[.142,.117],[.164,.22],[.159,.294]]:
    [[.111,0],[.139,.111],[.168,.222],[.176,.343]];
  const n=18,hi=sections.length-1;
  const band=red?[129,160]:stamp?[7,54]:[66,119];
  const strip=red?121:stamp?245:122;
  const indices=stamp?[14,11,8]:red?[15,13,10,8]:[18,18,16];
  const rim=sections.map(([r,h],j)=>many(n,i=>{
    const t=i*TAU/n+rotation,delta=j===hi?.013*(noise(i,x)-.5):0;
    const q=(j>0&&j<hi&&[indices[j],indices[j-1]].includes(i))?.021:0;
    const at=d=>[x+(r-d)*cos(t),y+h+delta+q,z+(r-d)*sin(t)];
    return [at(0),at(.032)];
  }));
  const fracture=red?0xbc6c4e:0xc0784f;
  for(let j=0;j<hi;j++) {
    const top=j+1===hi;
    for(let i=0;i<indices[j];i++){
      const k=(i+1)%n;
      const [a,b]=rim[j][i],[c,d]=rim[j][k],[u,v]=rim[j+1][i],[w,t]=rim[j+1][k];
      const map=tile(6+(i%9)*strip/9,band[0],strip/9,band[1]-band[0]);
      const t0=tint(top?0xfff6ed:0xe1c3b1,.901+.112*noise(i,j));
      if(!top&&(red||stamp||j===0))m.face(c,a,u,w,tint(red?0x9c4a30:stamp?0x996049:0x906b53,.8+.169*noise(i,j)));
      else m.face(c,a,u,w,t0,finds,map);
      m.face(b,d,t,v,tint(red?0x663326:0x724033,.75+.22*j));
      if(top||i>=indices[j+1])m.face(u,v,t,w,top?0xda9262:fracture);
      if(i===0&&indices[j]<n)m.face(a,b,v,u,fracture);
      if(i===indices[j]-1&&indices[j]<n)m.face(c,w,t,d,fracture);
      if(!j)m.tri([x,y+.033,z],d,b,0x68362a);
    }
  }
}

function sherd(m,p,x,z,r,s,style) {
  const y=p.y,at=(u,h,v)=>{
    const [a,b]=turn(u*s,v*s,r);
    return [x+a,y+h*s,z+b];
  };
  const A=at(-.089,.053,-.042),B=at(-.049,.025,.069),C=at(.09,.027,.04),D=at(.065,.058,-.059);
  const E=at(-.093,0,-.05),F=at(.061,0,-.064);
  const [u,h]=[[6,53],[66,50],[128,34]][style];
  m.face(A,B,C,D,0xf1dbca,finds,tile(6,u,59,h));
  m.face(D,F,E,A,0x975641);
  m.tri(A,E,B,0x804733);m.tri(C,F,D,0x854731);
}

function blade(m,p,x,z,r,axe) {
  // The end of the split antler has two surviving divergent barbs.
  const poly=axe?[[-.074,-.134],[.052,-.134],[.066,-.096],[.044,.127],[.023,.151],[-.036,.139],[-.063,.076]]:
    [[0,-.184],[.051,.022],[.023,-.014],[.023,.097],[.039,.116],[.022,.18],[-.022,.18],[-.04,.116],[-.023,.095],[-.023,-.015],[-.053,.034]];
  const at=(u,h,v)=>{
    const [a,b]=turn(u,v,r); return [x+a,p.y+h,z+b];
  };
  if(axe) {
    const q=poly.map(([u,v])=>[at(u,0,v),at(u*.87,v<-.1?.03:.069,v*.92),uv(64+u*650,210+245*v)]);
    for(let i=0;i<q.length;i++){
      const [A,B,u]=q[i],[C,D,v]=perimeter(q,i+1);
      m.face(C,A,B,D,0x3d3838);
      m.tri(at(0,.081,0),D,B,i===0?0xd4c7b1:0x877b82,finds,[uv(64,210),v,u]);
    }
  }else{
    const q=poly.map(([u,v])=>at(u,.034,v));
    const point=at(0,.053,-.048),handle=at(0,.061,.1);
    for(let i=0;i<q.length;i++){
      const a=q[i],b=perimeter(q,i+1),heel=([x,y,z])=>[x,p.y,z];
      if(i!==2&&i!==8)m.tri(i<2||i>8?point:handle,b,a,i%2?0xdbbc91:0xb68c5c);
      m.face(b,a,heel(a),heel(b),0x845f4b);
    }
    m.tri(q[2],q[9],point,0xeac592);
    m.face(q[9],q[2],q[3],q[8],0xcba17d);
    m.tri(q[8],q[3],handle,0xe0b58e);
  }
}

function shells(m,p){
  // About twenty valves northeast of the hearth and a separate cache of
  // 25 shell net weights in the northeast corner. No net is attached.
  for(const [x,z,n] of [[.934,-.312,21],[1.066,-1.119,25]]){
    for(let i=0;i<n;i++){
      const u=i*2.39996+(noise(i,z)-.5)*.213,r=Math.sqrt(i)*(.066+.006*noise(x,i));
      const X=x+r*cos(u),Z=z+r*sin(u);
      const t=TAU*noise(x,i);
      const [dx,dz]=turn(.004,.012,t);
      const c=[X+dx,p.y+.039,Z+dz];
      const a=.05+.013*noise(i,n),b=.037+.015*noise(i,x);
      const border=many(6,j=>{
        const s=-.21+j*TAU/6;
        const q=cos(s)*(.953-.16*sin(s)),v=sin(s);
        const [u,w]=turn(q*a,v*b,t);
        return [[X+u,p.y,Z+w],uv(191+q*52,210+v*38)];
      });
      const tint0=tint(n===21?0xf3ede8:0xede1cf,.845+.133*noise(z,i));
      const core=uv(191,233);
      const slope=border.map(([A,u])=>[[A[0]*.822+c[0]*.178,p.y+.017,A[2]*.822+c[2]*.178],lerp(u,core,.31)]);
      for(let j=0;j<6;j++){
        const [A,b]=border[j],[B,a]=perimeter(border,j+1);
        const [C,d]=slope[j],[D,v]=perimeter(slope,j+1);
        m.face(A,C,D,B,j===2?0xafa495:tint(tint0,.84),finds,[b,d,v,a]);
        m.tri(c,D,C,tint0,finds,[core,v,d]);
      }
    }
  }
}

function assemblage(m,p) {
  if(p.id===1){
    shells(m,p);
    sherd(m,p,-1.1,.42,-.39,1.25,2);
    sherd(m,p,-1.01,.675,.92,.81,2);
  }else if(p.id===24){
    pot(m,p,-1.277,.878,2,.8);
    sherd(m,p,-1.014,1.14,.84,1.11,2);
    sherd(m,p,-1.335,1.163,-.27,.793,2);
    blade(m,p,.632,-1.157,-.656,true);
  }else if(p.id===3){
    pot(m,p,1.273,.38,1,.21);
    sherd(m,p,.972,.219,.71,.953,1);
    sherd(m,p,1.164,.713,-.94,.827,1);
    sherd(m,p,1.059,.84,-.26,1.021,1);
    blade(m,p,.34,1.588,1.197,true);
    const [x,z]=[1.273,.38];
    m.rect(x,z,.35,.35,p.y+.62);
    m.block(many(10,i=>[-.11+.416*cos(i*TAU/10),-.24+.447*sin(i*TAU/10)]),p.y+.61);
  }else if(p.id===9) {
    pot(m,p,2.18,2.21,0,-1.09);
    sherd(m,p,2.091,2.501,-.513,1,0);
    sherd(m,p,2.336,2.57,.08,.946,0);
    sherd(m,p,2.422,2.439,-.74,.875,0);
    blade(m,p,2.187,1.695,.665,false);
    blade(m,p,-.75,-3.65,-.391,true);
  }
}


// The modern location photograph shows open ground between wind-shaped
// pines. Keep the low, spreading crowns away from the visitor routes.
const pines=[
  [-23.81,-7.79,5.58],[-20.91,-10.61,4.67],[-17.34,-11.84,5.7],
  [-6.06,12.403,4.86],[13.98,12.08,5.336],[22.47,8.68,4.707],
  [24.244,-5.711,5.785],[11.62,-11.945,4.273]
];
const thickets=[
  [-23.07,-5.3,.711],[-11.27,-11.04,.844],[3.85,-10.24,.729],[16.71,-10.33,1.007],
  [21.85,-8.21,.581],[24.711,4.929,.735],[18.536,10.797,.976],[10.795,11.829,.691],
  [-1.55,12.126,.705],[-17.812,9.21,.748],[-22.01,10.152,.833]
];
function leaves(m,x,y,z,r,h,k,seed) {
  const n=m.near?9:5;
  const q=many(n,i=>{
    const t=i*TAU/n+seed;
    const a=r*cos(t)*(.868+.209*noise(i,x));
    const b=r*sin(t)*(.739+.187*noise(z,i));
    const u=.429+.25*noise(z,i);
    return [[x+a,y+h*(.26+.17*noise(i,x)),z+b],[x+a*u,y+h*(.657+.245*noise(i,z)),z+b*u]];
  });
  const A=[x+r*.104,y+h,z-r*.075],B=[x,y,z];
  for(let i=0;i<n;i++){
    const [u,v]=q[i],[w,t]=q[(i+1)%n];
    const c=tint(k,.93+.102*noise(z,i));
    m.tri(B,u,w,tint(c,.54));
    if(m.near){
      m.face(w,u,v,t,tint(c,.86));
      m.tri(A,t,v,c);
    }else m.tri(A,w,u,c);
  }
}

function needleTree(m,x,z,h) {
  const y=grade(z),theta=TAU*noise(x,z);
  const at=(r,t,a)=>[x+r*h*cos(a),y+t*h,z+r*h*sin(a)];
  let b=at(0,-.016,theta);
  const trunk=[b];
  for(const [r,t,a,w] of [[.039,.315,0,.048],[.072,.592,.883,.036],[.087,.823,.249,.022]]){
    const u=at(r,t,theta+a);
    m.beam(b,u,h*w,tint(0x704833,.83+.452*t),m.near?6:4);
    b=u;trunk.push(b);
  }
  m.rect(x,z,.056*h,.055*h,y+.42*h);
  const shade=tint(0x456338,.88+.192*noise(x,z));
  const count=m.near?7:4;
  for(let i=0;i<count;i++){
    const t=i/count,a=theta+2.427*i;
    const d=at((1-t*.66)*.273,.534+t*.386,a);
    const e=lerp(trunk[1+(t>.33)],d,.647);
    e[1]-=.033*h;
    if(m.near){
      m.beam(trunk[1+(t>.33)],e,.017*h,0x704d3a);
      m.beam(e,d,.01*h,0x664b39);
    }
    const r=h*(.212-.061*t);
    leaves(m,d[0],d[1]-.052*h,d[2],r*(m.near?1:1.34),h*(.183-.033*t),tint(shade,.82+.217*t),a);
    if(m.near&&i%2===0) {
      const u=lerp(e,d,.46);
      leaves(m,u[0]-.577*r*sin(a),u[1]+.03*h,u[2]+.577*r*cos(a),.692*r,.114*h,tint(shade,1.062),a+1);
    }
  }
  leaves(m,b[0],b[1]-.043*h,b[2],h*.19,h*.22,tint(shade,1.103),theta);
}

function scrub(m,x,z,h) {
  const y=grade(z);
  const k=tint(0x657742,.895+.182*noise(x,z));
  const O=[x,y-.032,z];
  const n=m.near?3:1;
  for(let i=0;i<n;i++){
    const t=i*2.473+x;
    const a=x+cos(t)*(.206+.077*i)*h,b=z+sin(t)*(.199+.108*i)*h;
    if(m.near)m.beam(O,[a,y+h*(.911-.165*i),b],.049,0x775d42,3);
    m.foliage(()=>leaves(m,a,y-.039,b,h*(m.near?.59:.878),h*(1-.094*i),tint(k,1-.035*i),t));
  }
  if(h>.883)m.rect(x,z,.653,.661,y+h);
}

function grassTufts(m) {
  if(!m.near)return;
  for(let i=0;i<371;i++){
    const x=55*noise(i,1)-27.5,z=27.5*noise(i,2)-13.75;
    const edge=abs(x)>20.182||abs(z)>9.04;
    if(!edge||(x< -18&&abs(z-3.568)<2.314))continue;
    const h=.117+.226*noise(i,3),t=TAU*noise(i,4);
    const tone=tint(i%3===0?0xc2b377:0x9f9f59,.837+.267*noise(i,5));
    for(let j=0;j<6;j++){
      const a=t+j*2.39,u=x+.083*cos(a),b=z+.092*sin(a);
      const tip=ground(u+.092*cos(a),b+.094*sin(a),h*(.608+.39*noise(i,j)));
      const s=.022+.038*noise(x,j);
      m.tri(ground(u+s,b-.024),ground(u-s,b+.024),tip,tint(tone,.91+.17*noise(j,z)));
    }
  }
}

function landscape(m) {
  for(const p of pines)needleTree(m,...p);
  for(const p of thickets)scrub(m,...p);
  m.turf(()=>grassTufts(m));
}


// Patches of worn soil on the routes between cuts are interpretive. Leave
// grass breaks between them rather than inventing paved visitor facilities.
function wear(m,line,s0) {
  if(m.near)line=[line[0],...line.slice(1,-1).flatMap((p,i)=>[lerp(p,line[i],.19),lerp(p,line[i+2],.19)]),line.at(-1)];
  const path=[line[0]];
  for(let i=1;i<line.length;i++) {
    const a=line[i-1],b=line[i],n=m.near?Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.684):1;
    for(let j=1;j<=n;j++)path.push(lerp(a,b,j/n));
  }
  let prev;
  for(let i=0;i<path.length;i++) {
    const [x,z]=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
    const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const w=s0*min(1,.33+.227*i,.33+.227*(path.length-i-1));
    const point=(d,f=0)=>ground(x-d*w*sin(yaw)+f*cos(yaw),z+d*w*cos(yaw)+f*sin(yaw),.029);
    const side=s=>point(s*(.826+.368*noise(s*i,z)),(noise(x,s)-.5)*.123);
    const core=s=>point(s*(.213+.289*noise(s*x,z)));
    const row=m.near?[side(-1),core(-1),core(1),side(1)]:[side(-1),side(1)];
    if(prev)for(let j=1;j<row.length;j++){
      const middle=j===2;
      const patch=[prev[j-1],prev[j],row[j],row[j-1]];
      const shade=patch.map((q,i)=>{
        if(m.near&&((j===1&&(i===0||i===3))||(j===3&&(i===1||i===2))))return lawn(q);
        const k=.67+.287*noise(q[0],q[2]);
        return fade(lawn(q),0xbc945f,m.near?k:.57);
      });
      shaded(m,patch,shade,middle?grit:turf);
    }
    prev=row;
  }
}

// Broken, uneven faces of spoil, with pale shells in dark gravel. Only
// broad cuts and exposed soil are attested in the field photographs.
function spoil(m,x,z,a,b,h,r) {
  const n=m.near?19:8;
  const at=(u,v,t)=>{
    const [i,j]=turn(a*u,b*v,r);
    return ground(x+i,z+j,t*h);
  };
  const profile=many(n,i=>{
    const t=i*TAU/n,S=cos(t),T=sin(t);
    const u=.824+.221*noise(x,i),v=.493+.314*noise(z,i);
    return [at(u*S,u*T,-.094),at(v*S,v*T,.27+.344*noise(i,z)),at(.578*S,.203*T,.561+.372*noise(i,x))];
  });
  const summit=at(.08,-.067,.94);
  for(let i=0;i<n;i++){
    const [A,C,G]=profile[i],[B,D,H]=perimeter(profile,i+1);
    const tint0=tint(0xc3a076,.883+.209*noise(i,x));
    if(m.near) {
      surface(m,A,B,D,C,tint(tint0,.83));
      surface(m,C,D,H,G,tint0);
      cap(m,G,H,summit,tint(tint0,1.08));
      if(i%2) {
        const [u,y,w]=C;
        pebble(m,u,w,y-.036,.066+.039*noise(x,i),.067,.092,i,i%3?0xb5a792:0xe7d2b2);
      }
    }else m.tri(A,B,summit,mineral(tint0));
  }
  m.frame(x,z,r,()=>m.rect(0,0,a*1.54,b*1.37,grade(z)+.673));
}

function disturbed(m) {
  wear(m,[[-27.72,3.19],[-22.35,3.57],[-19.2,3.07],[-16.3,1.962]],.846);
  wear(m,[[-17.8,3.93],[-14.03,4.12],[-10.169,4.08],[-8.01,6.68],[-5.421,8.22],
    [-2.99,8.173],[-1.318,7.45],[1.32,6.192],[4.53,4.88],[6.48,4.27],[9.71,4.11],
    [14.42,4.24],[16.51,3.88],[17.894,2.26],[18.39,.74]],.796);
  wear(m,[[1.948,4.512],[2.71,.79],[2.34,-3.914]],.641);
  wear(m,[[-9.82,2.985],[-9.051,.63],[-9.27,-2.85]],.491);
  wear(m,[[-18.611,-.64],[-16.292,-3.071],[-13.04,-4.35],[-9.76,-4.39],
    [-7.212,-5.87],[-4.662,-7.62],[-2.27,-8.23],[.67,-7.67],[2.912,-5.653],
    [5.884,-5.52],[10.29,-4.95],[12.05,-4.49],[16.535,-3.717],[17.93,-2.39]],.632);
  for(const group of [
    [-14.92,-6.925,2.331,.981,.497,-.226],[5.639,-8.356,1.883,.748,.374,.128],
    [10.054,6.946,2.624,.765,.505,-.147],[20.867,1.827,2.14,.925,.467,1.285],
    [-1.68,10.541,1.55,.755,.394,-.218],[-12.897,7.394,1.867,.794,.475,.104]
  ])spoil(m,...group);
}

export function seopohang(m) {
  walking(m);
  landscape(m);
  m.turf(()=>{groundCover(m);disturbed(m);});
  for(const p of beds){
    const ring=outline(p,m.near);
    const mouth=p.id===3?landing(m,p,ring):[];
    trench(m,p,ring);
    m.turf(()=>{
      margins(m,p,ring.map(a=>a.lip).concat(mouth));
      pavement(m,p,ring);
      m.frame(p.x,p.z,p.yaw,()=>{
        for(const h of hearths[p.id])fireplace(m,p,h);
        if(m.near){scatter(m,p);assemblage(m,p);}
      });
    });
  }
}

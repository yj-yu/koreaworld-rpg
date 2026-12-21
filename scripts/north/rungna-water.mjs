// Rungna Water Park. Local +Z faces the courts and the river. The paving
// terraces follow the hill down to the bridge. Heights and untagged building
// uses are estimates. The two public diving heights are relative to the water.
import { sin, cos, PI, TAU, hypot, tint } from './model-kit.mjs';
import { pair, white, panel, patch, edge, strip } from './sport-kit.mjs';

const ceramic=0xfaf7ed, cement=0xc3c7c5, zinc=0xa4b5bc, slate=0x798f95;
const deep=0x21648c, sky=0x3893c4, water=0x40bec7, teal=0x247a8d;
const warm=0xd59570, sun=0xf2b83d, tomato=0xd24c45, turf=0x84a960;
const court=-1.9;

function floor(m,x,z,w,d,y,c,cell,cols,rows){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2;
  m.wall([a,y,r],[b,y,r],[a,y,l],[b,y,l],c,cell,cols,rows);
}
function stand(m,x,z,w,d,y,t,c){
  m.box(x,z,w,d,y,t,c);
  m.rect(x,z,w,d,t,y);
}
function rod(m,a,b,r,c=ceramic){
  m.beam(a,b,r,c,m.near?6:4);
}
function pad(m,x,z,w,d,y){
  m.box(x,z,w,d,-3.76,y,cement,0,1,1,warm);
  m.tread(x,z,w,d,y);
  if(m.near)floor(m,x,z,w,d,y+.022,white,1,w/.61,d/.61);
}
// A complete flight always meets one of the two level pavements at its
// high end. The feet use the same tread dimensions as the visible nosings.
function run(m,x,z,angle,width,n,depth,y,low){
  m.frame(x,z,angle,()=>{
    if(!m.near){
      m.box(0,depth/2,width,depth,-3.68,(y+low)/2,cement);
      return;
    }
    for(let j=0;j<n;j++){
      const b=(j+.5)*depth/n,h=y+(low-y)*(j+1)/n;
      m.box(0,b,width,depth/n,-3.85,h,j&1?cement:0xdee1db);
      m.tread(0,b,width,depth/n,h);
    }
    for(const s of pair){
      const u=s*(width/2-.16);
      rod(m,[u,y+.88,-.02],[u,low+.88,depth],.074,zinc);
      for(let j=0;j<=4;j++){
        const b=depth*(.014+.243*j),h=y+(low-y)*b/depth;
        rod(m,[u,h-.22,b],[u,h+.88,b],.079,zinc);
      }
      m.rect(u,depth/2,.1,depth,y+.89);
    }
  });
}
function terraces(m){
  pad(m,0,-19.5,120,83,0);
  pad(m,1,39.9,116,26.2,court);
  pad(m,0,-64.06,16,6.12,0);
  for(const x of [-48,-16,14,52])run(m,x,22,0,8,11,4.8,0,court);
  run(m,60,-3,-PI/2,8,9,4.32,0,-1.37);
  run(m,-60,-4,PI/2,8,14,6.16,0,-2.47);
  run(m,23,53,0,5,4,1.84,court,-2.46);
  run(m,-16,53,0,5,3,1.38,court,-2.36);
  if(!m.near)return;
  // Guard the 1.9 m wall but leave four openings aligned to the steps.
  for(const [a,b] of [[-60,-52],[-44,-20],[-12,10],[18,48],[56,60]]){
    const w=b-a,x=(a+b)/2;
    stand(m,x,21.82,w,.28,0,.31,ceramic);
    for(const y of [.64,1.06])m.box(x,21.82,w,.08,y-.04,y+.04,teal);
    const n=Math.ceil(w/2.8);
    for(let j=0;j<=n;j++)m.box(a+w*j/n,21.82,.08,.08,.28,1.06,slate);
    m.rect(x,21.82,w,.11,1.06);
  }
}

// Clip a convex water outline to a small grid so the ripples retain the same
// physical size on the main pool and in its radiused ends. New edge points
// share the UV phase of the adjacent rectangle.
function sheet(m,shape,x,z,w,d,cell){
  const nx=Math.ceil(w/11.6),nz=Math.ceil(d/11.6),u=w/nx,v=d/nz;
  const clip=(poly,k,t,sign)=>{
    const result=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      const p=sign*(a[k]-t),q=sign*(b[k]-t);
      if(p>=0)result.push(a);
      if((p<0)!==(q<0))result.push(a.map((s,j)=>s+(b[j]-s)*p/(p-q)));
    }
    return result;
  };
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const left=x-w/2+i*u,back=z-d/2+j*v;
    const band=clip(clip(shape,0,left,1),0,left+u,-1);
    const part=clip(clip(band,1,back,1),1,back+v,-1);
    const uv=([a,b])=>[(a-left)/u,1-(b-back)/v];
    const p=([a,b])=>[a,.1,b];
    for(let k=2;k<part.length;k++){
      const a=part[0],b=part[k],c=part[k-1];
      m.tri(p(a),p(b),p(c),white,cell,[uv(a),uv(b),uv(c)]);
    }
  }
}
// The deep well sits beyond a second, rounded basin. Tile each half of the
// turquoise sheet with continuous UVs. The raised circular pool has its own
// sloping powder-blue wall, overflow grates and a narrow bleached kerb.
function basin(m,x,z,w,d,r,cell){
  const a=w/2-r,b=d/2-r,n=m.near?6:2;
  function ring(u){
    const row=[];
    for(let j=0;j<4;j++)for(let k=0;k<=n;k++){
      const t=(j+k/n)*PI/2;
      row.push([x+(j===0||j===3?a:-a)+(r+u)*cos(t),z+(j<2?b:-b)+(r+u)*sin(t)]);
    }
    return row;
  }
  const base=ring(0),lip=ring(.56),grate=ring(.96),len=base.length;
  const shade=cell===3?0x2586ac:water;
  m.block(lip,1.08);
  const v=([a,b],h)=>[a,h,b];
  if(m.near)sheet(m,base,x,z,w,d,cell);
  for(let j=0;j<len;j++){
    const k=(j+1)%len;
    const r=base[j],s=base[k],p=lip[j],q=lip[k];
    if(!m.near){
      m.tri([x,.1,z],v(s,.1),v(r,.1),shade);
      continue;
    }
    m.face(v(r,.072),v(s,.072),v(s,.26),v(r,.26),sky);
    m.face(v(s,.26),v(r,.26),v(p,.26),v(q,.26),ceramic);
    m.face(v(q,.01),v(p,.01),v(p,.26),v(q,.26),cement);
    m.wall(v(grate[k],.054),v(grate[j],.054),v(q,.054),v(p,.054),
      white,4,Math.max(1,hypot(q[0]-p[0],q[1]-p[1])/2.5),8);
  }
}
function spray(m,x,z,h,surface=.1){
  m.ring(x,z,.49,.49,surface,.18,.18,h-.58,teal,m.near?14:7,null);
  m.ring(x,z,.2,.2,h-.68,1.28,1.28,h-.12,0x159cb4,m.near?18:8,null);
  m.ring(x,z,1.28,1.28,h-.12,1.28,1.28,h,0x30aec0,m.near?18:8,0x6ed8df);
  if(!m.near)return;
  m.disc(x,z,.17,h-.05,h+.14,sky,10);
  // Use the shared near-water shader. Each complete ribbon (including
  // the little contact fan) has a private UV cell. The static material
  // shows the identical geometry when the player requests reduced motion.
  // Stay inside the two-pixel UV gutter at the atlas edge.
  m.jet=[11,2,2,252,252];
  for(let j=0;j<18;j++){
    const a=TAU*j/18,u=cos(a),v=sin(a),k=1.6+.12*sin(8*a);
    const l=[x+1.24*u,h-.06,z+1.24*v],b=[x+k*u,h-.41,z+k*v];
    const e=[x+(k+.26)*u,surface+.04,z+(k+.26)*v];
    const f=[x+(k+.43)*u,surface+.092,z+(k+.43)*v];
    const off=([a,h,b],d)=>[a-v*d,h,b+u*d];
    for(const [p,q,r,s] of [[l,b,.11,.08],[b,e,.08,.037],[e,f,.037,.19]])
      m.face(off(p,r),off(p,-r),off(q,-s),off(q,s),white,11);
    m.face([e[0]-.06*u,e[1],e[2]-.06*v],[e[0]+.06*u,e[1],e[2]+.06*v],
      [b[0]+.04*u,b[1],b[2]+.04*v],[b[0]-.04*u,b[1],b[2]-.04*v],white,11);
  }
}
function ladder(m,x,z){
  for(const d of pair){
    const u=x+d*.32;
    const row=[[u,.04,z+.46],[u,.83,z+.46],[u,1.01,z+.33],
      [u,1.01,z-.21],[u,.79,z-.44],[u,.08,z-.44]];
    for(let i=1;i<row.length;i++)rod(m,row[i-1],row[i],.069,zinc);
  }
  for(const y of [.25,.49])m.box(x,z-.44,.65,.14,y,y+.064,slate);
}
function pools(m){
  basin(m,-13.4,.7,56,22.4,6.8,2);
  basin(m,34,.62,23.6,21.8,1.65,3);
  const x=-5.2,z=3.42,n=m.near?44:13;
  m.ring(x,z,6.61,6.61,.08,6.06,6.06,.51,m.near?white:sky,n,ceramic,0,m.near?5:0,5);
  m.disc(x,z,5.68,.5,.565,0x5ac7cc,n);
  if(m.near){
    for(let i=0;i<n;i++){
      const p=j=>[x+5.58*cos(TAU*j/n),.586,z+5.58*sin(TAU*j/n)];
      const uv=j=>[.5+.5*cos(TAU*j/n),.5-.5*sin(TAU*j/n)];
      m.tri([x,.586,z],p(i+1),p(i),white,2,[[.5,.5],uv(i+1),uv(i)]);
    }
    for(const u of [-30,9])ladder(m,u,12.16);
    for(const u of [26,41])ladder(m,u,11.81);
  }
  spray(m,x,z,2.66,.58);
  spray(m,-26.8,1.1,2.81);
  spray(m,-35,-3.4,2.68);
}

// Sweep each section perpendicular to its tangent so the floor, returns and
// rolled lip bend with the drop. Keep an open channel on the two pale runs.
const lip=[[-.92,.79],[-.79,.77],[-.7,.37],[-.49,.1],[-.24,0],
  [.24,0],[.49,.1],[.7,.37],[.79,.77],[.92,.79],
  [.86,.36],[.63,.04],[.35,-.13],[-.35,-.13],[-.63,.04],[-.86,.36]];
function channel(m,path,blue,c){
  const n=blue?(m.near?9:5):0;
  const form=blue?Array.from({length:n},(_,i)=>[.79*sin(TAU*i/n),.79*cos(TAU*i/n)]):
    m.near?lip:[[-.89,.79],[-.55,.08],[.55,.08],[.89,.79]];
  let last;
  for(let i=0;i<path.length;i++){
    const [x,y,z]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
    const u=b[0]-a[0],v=b[2]-a[2],d=hypot(u,v),r=Math.atan2(b[1]-a[1],d);
    const row=form.map(([l,h])=>[x-(v*l+u*h*sin(r))/d,y+h*cos(r),z+(u*l-v*h*sin(r))/d]);
    if(i>0){
      for(let j=0;j<form.length-(blue||m.near?0:1);j++){
        const k=(j+1)%form.length;
        const paint=blue?(i%8===0?tint(c,1.27):c):
          !m.near?c:j===4?0x95d2db:j<9?c:tint(c,.87);
        m.face(last[j],last[k],row[k],row[j],paint);
      }
    }
    last=row;
  }
}
function bend(x,a,b,left,right){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return left+(right-left)*(.5-.5*cos(PI*t));
}
function chute(m,i){
  const z=-21.41-i*2.32,low=-5.8+i*1.95,x1=14.12+i*1.6,x2=34.9+i*1.44;
  const h=x=>x<low?bend(x,-27,low,16.02,1.01+i*.58):
    x<x1?bend(x,low,x1,1.01+i*.58,7.09-i*1.29):
    bend(x,x1,x2,7.09-i*1.29,.48);
  const path=[],n=m.near?54:23;
  for(let j=0;j<=n;j++){
    const x=-27+j*(x2+27)/n;
    path.push([x,h(x),z]);
  }
  path.push([49.24-i*3,.48,z]);
  channel(m,path,false,i?0xe6edf0:ceramic);
  for(const x of [-26,-22.2,-17.8,-13.4,2.6,8.4,14.1,19.92,25.6,31]){
    const y=h(x)-.12;
    m.box(x,z,.46,.53,.06,y,ceramic);
    if(!m.near)continue;
    m.box(x,z,.67,.82,.03,.35,cement);
    m.box(x,z,.58,1.56,y-.28,y,cement);
    for(const s of pair)rod(m,[x,Math.max(.32,y-1.29),z],[x,y,z+s*.74],.134);
  }
  stand(m,41.5-i*1.3,z,16-i*2.6,1.93,.06,.33,cement);
  m.box(49.15-i*3,z,.16,1.8,.33,1.13,sky);
  if(!m.near)return;
  for(let j=1;j<path.length-1;j+=3){
    const [x,y]=path[j];
    if(y<2.35)continue;
    for(const s of pair)m.beam([x,y-.14,z],[x,y+.44,z+s*.881],.085,zinc);
  }
}
function coil(m,i){
  const r=7.16-2.31*i,z=-33.21,x=-13.6;
  const path=[],n=m.near?68:32;
  for(let j=0;j<=6;j++){
    const t=j/6;
    path.push([-27+(x+27)*t,16.77-(2.97-i*.63)*t*t,z+r]);
  }
  for(let j=1;j<=n;j++){
    const a=2*TAU*j/n;
    path.push([x+r*sin(a),13.8+i*.63-(10.64+i*.18)*j/n,z+r*cos(a)]);
  }
  for(let j=1;j<=9;j++){
    const t=j/9;
    path.push([x+(16.32+i*1.94)*t,1.07+(2.09+i*.45)*(1-t)**2,z+r]);
  }
  const c=i?0x26719f:0x388fc9;
  channel(m,path,true,c);
  // Align each bent support with both circuits. The columns stop clear of
  // the tubes. The first pair of struts also carry the straight approach.
  for(let j=0;j<6;j++){
    const a=TAU*j/6,u=sin(a),v=cos(a),q=r+(i?-1.17:1.17);
    const h=13.8+i*.63-(10.64+i*.18)*j/12;
    const px=x+u*q,pz=z+v*q;
    m.box(px,pz,.29,.29,.08,h-.85,ceramic);
    if(m.near){
      m.box(px,pz,.65,.65,.04,.38,cement);
      for(const t of [h,h-5.32-i*.09]){
        rod(m,[px,t-1.72,pz],[x+u*r,t-.82,z+v*r],.17);
        rod(m,[px,t-.84,pz],[x+u*r,t-.84,z+v*r],.17);
      }
    }
  }
  const tail=path.at(-1);
  channel(m,[[tail[0],.32,tail[2]],[tail[0]+10,.32,tail[2]]],false,sky);
  m.box(tail[0]+5,tail[2],10,1.88,.04,.22,cement);
  m.box(tail[0]+10,tail[2],.12,1.82,.24,1.06,white);
}
function slides(m){
  strip(m,12.34,-25.43,78.85,13.72,.09,turf);
  strip(m,-13.9,-36.82,19.45,9.1,.09,turf);
  for(let i=0;i<2;i++){
    chute(m,i);
    coil(m,i);
  }
  // The gardens are fenced off. The public walk and the separate stair
  // entrance stay continuous below the launch deck.
  if(!m.near)return;
  for(const [a,b] of [[[-27,-18.54],[51.8,-18.54]],[[51.8,-18.54],[51.8,-32.31]],
    [[51.8,-32.31],[-4.17,-32.31]],[[-4.17,-32.31],[-4.17,-41.43]],
    [[-4.17,-41.43],[-23.72,-41.43]],[[-23.72,-41.43],[-23.72,-32.31]],
    [[-23.72,-32.31],[-27,-32.31]],[[-27,-32.31],[-27,-18.54]]]){
    edge(m,a,b,w=>{
      stand(m,0,0,w,.25,.02,.26,ceramic);
      m.box(0,0,w,.066,.66,.74,ceramic);
      for(let i=0,n=Math.ceil(w/3);i<=n;i++)m.box(i*w/n-w/2,0,.086,.086,.26,.74,zinc);
      m.rect(0,0,w,.13,.74);
    });
  }
}

// Guard rails stay low enough to look over, and collide only on the
// relevant floor. A turn on one landing never blocks the flight below it.
function guard(m,a,b,y,c=ceramic){
  edge(m,a,b,w=>{
    for(const t of [.54,1.04])m.box(0,0,w,.064,t+y-.03,t+y+.03,c);
    const n=Math.ceil(w/1.52);
    for(let j=0;j<=n;j++)m.box(w*j/n-w/2,0,.066,.066,y,y+1.06,c);
    m.rect(0,0,w,.1,y+1.09,y-.035);
  });
}
function landing(m,x,z,w,d,y){
  m.box(x,z,w,d,y-.23,y,ceramic,0,1,1,0xd3dddd);
  m.loft(x,z,w,d,y,y-.23);
}
function flight(m,j,x,b,s,y,t,w,depth,n){
  for(let k=0;k<n;k++){
    const h=y+(t-y)*(k+1)/n,v=b+s*(k+.5)*depth/n;
    m.box(x,v,w,depth/n,h-.235,h,cement,0,1,1,k%2?0xd5e0e0:0xc8d6d7);
    if(j===0)m.tread(x,v,w,depth/n,h);
    else m.loft(x,v,w,depth/n,h,h-.235);
  }
  for(const side of pair){
    const u=x+side*(w/2-.034);
    for(const h of [.57,1.04])
      m.beam([u,y+h,b],[u,t+h,b+s*depth],.074,ceramic);
    m.beam([u,y-.12,b],[u,t-.12,b+s*depth],.119,slate);
    for(let i=0;i<=4;i++){
      const v=b+s*i*depth/4,h=y+i*(t-y)/4;
      m.box(u,v,.071,.071,h-.11,h+1.04,ceramic);
      if(i<4)m.rect(u,v+s*depth/8,.095,depth/4,h+1.56,h-.18);
    }
  }
}
function launch(m){
  // Eight alternating flights. Only the lowest one has a single ground
  // height. All higher steps are short independent elevated decks.
  for(const x of [-36.86,-32.14,-27.19])for(const z of [-29.39,-20.28]){
    stand(m,x,z,.29,.29,0,16.02,ceramic);
    if(m.near)m.box(x,z,.67,.67,0,.31,cement);
  }
  for(const x of [-36.86,-32.14]){
    for(const z of [-26.31,-22.34])stand(m,x,z,.18,.18,0,16,ceramic);
  }
  landing(m,-29.635,-24.835,5.27,9.63,16);
  for(let j=0;j<8;j++){
    const right=j%2,x=right?-33.33:-35.67,s=right?1:-1,b=right?-26.3:-22.34;
    const y=2*j,t=y+2,z=right?-21.19:-27.55;
    landing(m,-34.5,z,4.72,right?2.3:2.5,t);
    if(!m.near)continue;
    flight(m,j,x,b,s,y,t,2.22,3.96,11);
    const outer=right?-20.04:-28.8,neck=right?-22.34:-26.3;
    guard(m,[-36.86,outer],[-32.14,outer],t);
    guard(m,[-36.86,outer],[-36.86,neck],t);
    if(j<7)guard(m,[-32.14,outer],[-32.14,neck],t);
  }
  if(!m.near)return;
  for(const z of [-29.39,-20.28])for(let j=0;j<4;j++){
    const y=4*j;
    // Leave a head-height opening under the lowest pair of braces.
    const foot=j===0?2.2:y;
    for(const s of pair)m.beam([-29.66+s*2.44,foot,z],[-29.66-s*2.44,y+4,z],.093,ceramic);
    m.box(-29.66,z,5.11,.12,y+3.79,y+4,ceramic);
  }
  for(let i=0;i<4;i++){
    const y=i*4;
    m.beam([-27.19,y,-29.39],[-27.19,y+4,-20.28],.115,ceramic);
    m.beam([-27.19,y,-20.28],[-27.19,y+4,-29.39],.115,ceramic);
  }
  for(const z of [-29.63,-20.025])guard(m,[-32.14,z],[-27.08,z],16);
  guard(m,[-32.14,-29.64],[-32.14,-22.34],16);
  guard(m,[-27.08,-29.64],[-27.08,-20.025],16,sky);
  for(const z of [-28.36,-26.05,-23.73,-21.41]){
    for(const s of pair)m.box(-27.18,z+s*.92,.11,.12,16.02,17.32,sky);
    m.box(-27.18,z,.125,1.95,17.17,17.32,deep);
    m.box(-28.61,z,2.64,1.75,16.015,16.047,water);
  }
}

// Two published platform levels above the blue well. The short lower board,
// columns and return stair are approximations from the bridge silhouette.
function dive(m){
  const levels=[0,1.775,3.55,5.325,7.1,8.6,10.1];
  for(const x of [50.62,54.74])for(const z of [-.53,7.37]){
    stand(m,x,z,.21,.24,0,10.1,ceramic);
    if(m.near)m.box(x,z,.46,.49,0,.38,cement);
  }
  // Offset the two piers to the edges of the cantilever. The upper
  // brackets follow its soffit so the lower walk keeps its full headroom.
  for(const z of [4.99,7.25]){
    stand(m,48.84,z,.69,.32,0,10,ceramic);
    for(const y of [3.55,7.1,10.1]){
      m.beam([48.84,y-.53,z],[44.33,y-.155,z],.246,ceramic);
      m.beam([48.84,y-.51,z],[51.55,y-.15,z],.21,ceramic);
    }
  }
  for(let j=0;j<6;j++){
    const right=j%2,x=right?51.65:53.71,b=right?1.18:4.98,s=right?1:-1;
    const y=levels[j],t=levels[j+1],end=right?7.26:-1.1;
    landing(m,52.68,right?6.12:.04,4.12,2.28,t);
    if(right){
      const tip=[43.28,42.34,41.62][(j-1)/2],w=50.62-tip;
      landing(m,(50.62+tip)/2,6.12,w,2.28,t);
      m.box((50.62+tip)/2,6.12,w,2.23,t-.199,t+.022,sky);
      if(m.near){
        for(const z of [5.01,7.23])guard(m,[tip+.08,z],[50.62,z],t);
        guard(m,[tip+.08,5],[tip+.08,7.24],t,teal);
        m.box(tip+.51,6.12,.073,2.17,t+.035,t+.059,white);
      }
    }
    if(!m.near)continue;
    flight(m,j,x,b,s,y,t,1.93,3.8,10);
    guard(m,[54.74,b+s*3.8],[54.74,end],t);
    if(!right)guard(m,[50.62,-1.1],[50.62,1.18],t);
    guard(m,[50.62,end],[54.74,end],t);
  }
  if(!m.near)return;
  m.box(52.64,7.4,4.38,.12,8.62,9.64,deep);
  panel(m,52.64,7.476,4.34,8.64,9.62,white,9);
  for(const z of [-2.72,-5.81]){
    stand(m,47.63,z,1.7,.83,0,.81,ceramic);
    landing(m,45.34,z,6.27,.81,1.1);
    m.box(45.34,z,6.27,.78,1.102,1.14,0x52a5c9);
    for(const s of pair)m.box(48.73,z+s*.38,.06,.06,.06,1.52,zinc);
  }
}

// These are the three unlabelled footprints on the north side of the
// pools. The glazing, changing rooms and roof equipment are interpretations.
function lobby(m,w,cell=0){
  m.box(0,0,w,.19,0,2.79,deep);
  patch(m,0,.111,w-.2,.13,2.66,white,6,9,8);
  for(const x of [-w/2,0,w/2])m.box(x,.12,.11,.26,.05,2.86,ceramic);
  for(const x of pair)m.box(x*.18,.25,.043,.07,.91,1.46,white);
  m.box(0,.83,w+.79,2,2.85,3.03,ceramic);
  for(const s of pair)stand(m,s*(w/2+.14),1.52,.17,.17,0,2.85,zinc);
  if(cell)panel(m,0,.05,w+.11,3.18,4.12,white,cell);
}
function flank(m){
  const outline=[[-70.88,-42.8],[-68.1,-39.4],[-67.38,-29.9],[-62.2,-29.1],
    [-62.2,-26.7],[-58.8,-24.02],[-51.49,-24.02],[-51.49,-61.67],
    [-58.8,-61.67],[-62.2,-58.9],[-62.2,-56.8],[-67.38,-55.6],[-68.1,-46.3]];
  // A fan to a point in the kernel keeps both recessed ends.
  const v=(p,h)=>[p[0],h,p[1]];
  m.block(outline,4.86);
  for(let j=0;j<outline.length;j++){
    const a=outline[j],b=outline[(j+1)%outline.length];
    m.face(v(a,-3.33),v(b,-3.33),v(b,4.86),v(a,4.86),ceramic);
    m.tri([-55.4,4.86,-42.8],v(a,4.86),v(b,4.86),cement);
    if(!m.near)continue;
    edge(m,a,b,w=>{
      m.box(0,0,w+.09,.29,4.43,4.65,sky);
      m.box(0,0,w+.09,.15,4.69,4.96,ceramic);
      m.box(0,0,w+.1,.11,-2.88,.38,zinc);
      if(j!==6&&j!==5&&w>3.4)patch(m,0,.096,w-.89,2.32,3.73,white,6,w*1.8,5);
    });
  }
  if(!m.near)return;
  m.frame(-51.49,-42.83,-PI/2,()=>{
    for(const x of [-12.66,12.66])m.frame(x,0,0,()=>lobby(m,3.56,8));
    for(let j=-4;j<=4;j++){
      const x=j*2.21;
      patch(m,x,.09,1.86,1.54,3.81,white,6,4,6);
      m.box(x-1.068,.085,.12,.19,.46,4.47,cement);
      m.box(x,.23,2.1,.53,1.4,1.54,ceramic);
    }
  });
  panel(m,-55.22,-23.93,6.34,1.76,3.89,white,7);
  for(const z of [-56,-49,-36,-29]){
    m.box(-56.61,z,4.87,2.6,4.84,5.22,slate);
    m.box(-56.61,z,4.94,2.64,5.22,5.33,zinc);
    for(let j=-2;j<=2;j++)m.box(-56.61+j*.87,z,.78,2.21,5.32,5.39,teal);
  }
}
function buildings(m){
  flank(m);
  for(const [x,z,w,d,t] of [[25.67,-49.31,15.43,17.12,5.37],[42.82,-55.4,12.17,4.33,4.51]]){
    stand(m,x,z,w,d,-.92,t,0xf2eee3);
    m.box(x,z,w+.49,d+.49,t-.25,t,teal);
    if(!m.near)continue;
    m.box(x,z,w+.15,d+.15,t,t+.16,ceramic);
    m.box(x,z,w-.83,d-.83,t+.158,t+.25,0xa9b6b7);
    for(const s of pair){
      m.frame(x,z+s*d/2,s>0?0:PI,()=>{
        if(s>0)m.frame(0,0,0,()=>lobby(m,3.44));
        else patch(m,0,.06,4,2.13,3.11,white,6,7,4);
        for(const l of pair){
          const u=w*.306*l;
          patch(m,u,.06,w*.245,1.22,3.46,white,6,7,7);
          for(let j=0;j<5;j++)m.box(u,.19,w*.25,.32,2.84+j*.15,2.89+j*.15,zinc);
        }
        m.box(0,.055,w+.07,.18,.11,.54,sky);
      });
      m.frame(x+s*w/2,z,-s*PI/2,()=>{
        patch(m,0,.06,d-.84,1.44,3.41,white,6,d*1.68,7);
        for(let j=0;j<=5;j++)m.box((d-.44)*(j/5-.5),.08,.115,.23,.2,t-.26,cement);
      });
    }
    if(d>10){
      panel(m,x,z+d/2+.027,1.35,3.36,4.71,white,10);
      for(let j=0;j<3;j++){
        const u=x-5.28+j*2.68;
        m.box(u,z-4,1.94,3.16,t+.24,t+1.09,cement);
        for(const k of pair)m.disc(u,z-4+.74*k,.63,t+1.07,t+1.19,slate,10);
      }
    }
  }
}

// Shade tables stay against the pool side of the wide walk. Their backs
// leave a continuous dry route between the tables and the grassy strip.
function parasol(m,x,z,phase){
  const shades=[tomato,0xe99730,sun,0x85b948,0x42a376,sky];
  const p=(k,r,y)=>[x+r*cos(PI*k/6),y,z+r*sin(PI*k/6)];
  for(let i=0;i<12;i++){
    const c=shades[(i+phase)%6];
    m.tri([x,3.13,z],p(i+1,1.46,2.62),p(i,1.46,2.62),c);
    if(!m.near)continue;
    m.face(p(i,1.46,2.62),p(i+1,1.46,2.62),p(i+1,1.45,2.47),p(i,1.45,2.47),tint(c,.92));
    m.tri(p(i,1.45,2.47),p(i+1,1.45,2.47),p(i+.5,1.41,2.37),c);
    if(i%2===0)m.beam([x,2.71,z],p(i,1.41,2.59),.039,zinc);
  }
  m.box(x,z,.083,.083,0,3.18,ceramic);
  m.rect(x,z,2.84,2.84,3.13,2.37);
  if(!m.near)return;
  m.disc(x,z,.56,.76,.845,white,12);
  m.rect(x,z,.94,.94,.84);
  for(const s of pair){
    const u=x+s*.94;
    m.disc(u,z,.118,.02,.441,zinc,6);
    m.disc(u,z,.28,.44,.524,sky,9);
    m.rect(u,z,.5,.5,.58);
  }
}
function buoy(m,x,z){
  const point=(i,r,w)=>[x+r*sin(i*PI/8),1.07+r*cos(i*PI/8),z+w];
  stand(m,x,z,.084,.12,0,1.53,slate);
  m.box(x,z,.36,.38,.021,.21,ceramic);
  m.box(x,z,.19,.45,1.35,1.43,zinc);
  m.rect(x,z,.74,.39,1.46,.62);
  for(let i=0;i<16;i++){
    const c=i%4?0xf47133:ceramic;
    for(let j=0;j<6;j++){
      const at=(k,r)=>point(k,.337+.087*cos(r*PI/3),.19+.087*sin(r*PI/3));
      m.face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c);
    }
  }
}
function bench(m,x,z,y,angle){
  m.frame(x,z,angle,()=>{
    for(const s of pair)stand(m,.87*s,0,.17,.43,y,y+.44,zinc);
    for(let i=0;i<4;i++)m.box(0,.22-i*.14,2.4,.119,y+.42,y+.49,0xcb8656);
    for(const s of pair)m.box(.87*s,-.23,.08,.079,y+.42,y+1,zinc);
    for(let i=0;i<3;i++)m.box(0,-.23,2.4,.101,y+.61+i*.14,y+.724+i*.14,0xbd7146);
    m.rect(0,0,2.41,.61,y+.98);
  });
}
function edgeProps(m){
  let j=0;
  for(const x of [-40,-22,-6,9,30,40])parasol(m,x,-13.29,j++);
  if(!m.near)return;
  for(const x of [-35,-19,5,29,38])buoy(m,x,x>20?12.18:13.1);
  for(const x of [-39,-28,-3,6,31,42])bench(m,x,20.73,0,PI);
  for(const x of [-40,-24,-3,8,33,46])bench(m,x,51.39,court,PI);
  for(const s of pair)bench(m,-54.34,7+s*3.67,0,-PI/2);
  for(const x of [-47.12,-10.82,18.44,54.17]){
    const z=-12.17;
    stand(m,x,z,.2,.2,.02,5.28,zinc);
    m.box(x,z,.48,.48,0,.67,slate);
    m.box(x,z,2.13,.11,5.16,5.28,zinc);
    for(const s of pair){
      const u=x+.83*s;
      m.box(u,z,.67,.52,5.25,5.59,cement);
      panel(m,u,z+.27,.56,5.29,5.53,white,13);
    }
  }
}

// The three court centres come from the marked pitches. Regulation court
// lines fit inside those polygons. They are distinct from the apron edges.
const play=court+.065,line=0xfff9e3;
function arc(m,x,z,y,r,a,b,width,c,n){
  const pt=(r,t)=>[x+r*cos(t),y,z+r*sin(t)];
  for(let j=0;j<n;j++){
    const u=a+(b-a)*j/n,v=a+(b-a)*(j+1)/n;
    m.face(pt(r,u),pt(r,v),pt(r+width,v),pt(r+width,u),c);
  }
}
function mark(m,x,z,w,d,c=line){
  floor(m,x,z,w,d,play+.051,c);
}
function net(m,sand){
  const w=sand?16:18,d=sand?8:9,z=d/2+.74;
  const c=sand?0xf0cd93:0x45938c,ink=sand?0x225784:line;
  floor(m,0,0,sand?27.36:25,sand?18.65:15.8,play,
    m.near&&sand?white:sand?c:0xaf583f,m.near&&sand?12:0,8,8);
  if(!sand)floor(m,0,0,w,d,play+.025,c);
  if(!m.near)return;
  for(const s of pair){
    mark(m,s*w/2,0,.092,d,ink);
    mark(m,0,s*d/2,w,.092,ink);
    if(!sand)mark(m,s*3,0,.09,d);
    m.disc(0,s*z,.071,play,play+2.57,white,8);
    m.disc(0,s*z,.104,play,play+1.4,sky,8);
    m.rect(0,s*z,.21,.21,play+2.57);
    for(let k=0;k<7;k++)m.box(0,s*d/2,.053,.052,play+2.37+k*.12,
      play+2.49+k*.12,k%2?white:tomato);
  }
  // The tape stays taut. The net drops below it at the centre.
  for(const [a,b] of [[1.41,1.45],[2.35,2.43]])
    m.box(0,0,.047,z*2,play+a,play+b,line);
  const shadow=0x39444b;
  for(let i=1;i<9;i++){
    const h=play+1.415+i*.103;
    m.face([0,h,-z],[0,h,z],[0,h+.019,z],[0,h+.019,-z],shadow);
  }
  for(let i=-29;i<=29;i++){
    const u=z*i/30;
    m.face([0,play+1.41,u],[0,play+1.41,u+.021],[0,play+2.42,u+.021],[0,play+2.42,u],shadow);
  }
  // The walking probe is 50 cm above the feet, below the bottom tape.
  m.rect(0,0,.053,2*z,play+2.43,play);
}
function hoop(m){
  // The keyed lane and arc point out of the left baseline towards +X.
  floor(m,2.9,0,5.8,4.9,play+.027,0x537f81);
  for(const s of pair){
    mark(m,2.9,s*2.45,5.8,.086);
    mark(m,1.495,s*6.6,2.99,.086);
  }
  mark(m,5.8,0,.08,4.9);
  arc(m,5.8,0,play+.059,1.76,0,TAU,.077,line,34);
  arc(m,1.575,0,play+.059,6.7,-1.36,1.36,.08,line,39);
  arc(m,1.575,0,play+.059,1.21,-PI/2,PI/2,.08,line,18);
  stand(m,-.96,0,1.02,1.2,play,play+.6,deep);
  rod(m,[-.97,play+.52,0],[-.32,play+3.45,0],.21,teal);
  rod(m,[-.32,play+3.45,0],[1.19,play+3.45,0],.186,teal);
  m.rect(-.68,0,.79,.21,play+3.55);
  m.box(1.2,0,.086,1.8,play+2.9,play+3.95,ceramic);
  for(const s of pair)m.box(1.261,s*.295,.043,.052,play+3,play+3.46,tomato);
  for(const h of [3,3.41])m.box(1.261,0,.043,.628,play+h,play+h+.051,tomato);
  m.box(1.32,0,.18,.12,play+2.99,play+3.04,tomato);
  for(let j=0;j<16;j++){
    const pt=(r,a,h)=>[1.61+r*cos(a),play+h,r*sin(a)],a=j*PI/8;
    m.beam(pt(.228,a,3.05),pt(.228,a+PI/8,3.05),.041,tomato);
    m.beam(pt(.228,a,3.05),pt(.131,a+.32,2.65),.024,white,3);
  }
}
function games(m){
  m.frame(-32.3,39.75,.006,()=>net(m,false));
  m.frame(40.3,39.76,.006,()=>net(m,true));
  m.frame(4,39.62,.006,()=>{
    floor(m,0,0,31.18,18.66,play,0xc77755);
    if(!m.near)return;
    for(const s of pair){
      mark(m,14*s,0,.085,15);
      mark(m,0,s*7.5,28,.085);
      m.frame(s*14,0,s===1?PI:0,()=>hoop(m));
    }
    mark(m,0,0,.093,15);
    arc(m,0,0,play+.065,1.76,0,TAU,.077,line,34);
  });
}

export function rungnaWater(m){
  terraces(m);
  pools(m);
  slides(m);
  launch(m);
  dive(m);
  buildings(m);
  edgeProps(m);
  games(m);
}

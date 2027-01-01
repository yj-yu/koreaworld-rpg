// Outer Kumgang valley and Anbyon. +X east, +Z south. The river bends
// follow OSM w35339888. Eave plans and the footbridge follow separate ways.
// Each set of absolute terrain pads is defined beside its origin in heritage.json.
import { TAU, sin, cos, max, min, abs, hypot, mix, tint, TEX } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, roof, hall, stair, post, brackets, gardenPine }=templeCraft;
const sides=[-1,1], granite=0xc1b8a5, stone=0x948c7b, ash=0xd3caba, cedar=0x5f4433;
const brick=0x99482f, teal=0x3f716a, grey=0x5b5e5c, foam=0xf4ffff;
const up=([x,y,z],h)=>[x,y+h,z];
const nudge=([x,y,z],dx,dz)=>[x+dx,y,z+dz];
const between=(x,y,t)=>x+(y-x)*t;
const noise=k=>sin(k*7.53+2.6*sin(k*3.34));
const table=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));

// Lower half of the regional waterfall cell. Insets keep the upper half
// and its separate scene out of the filtering footprint.
function uv(x,y,w,h) {
  const pt=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [pt(x,y+h),pt(x+w,y+h),pt(x+w,y),pt(x,y)];
}
const jet=[TEX.dorm,102,132,31,120];
const vein=uv(4,132,92,120), current=uv(...jet.slice(1)), ripples=uv(186,132,66,42);
const pogwang=uv(185.5,203,67,23), kwanphokBoard=uv(185.5,230,67,23);
const rock=(m,p,c)=>m.face(...p,c,TEX.dorm,vein);
const lake=(m,p,c)=>m.face(...p,c,TEX.dorm,ripples);

function floor(m,x,z,w,d,b,y,c,cap=ash) {
  m.box(x,z,w,d,b,y,c,0,1,1,cap);
  m.tread(x,z,w,d,y);
}

function plaque(m,z,y,w,patch) {
  if(!m.near)return;
  const h=.36*w;
  m.box(0,z,w+.17,.14,y-.06,y+h+.06,cedar);
  m.face([-w/2,y,z+.09],[w/2,y,z+.09],[w/2,y+h,z+.09],[-w/2,y+h,z+.09],
    0xffffff,TEX.dorm,patch);
}

// A light upper shelf, a dark wet seam and an inclined joint face give
// each granite mass a different outline from the viewing path above.
const move=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const washed=uv(5,134,87,73);
const grain=(m,a,b,c,d,t)=>m.face(a,b,c,d,t,TEX.dorm,washed);

function boulder(m,x,z,y,rx,rz,h,k,block=false) {
  const n=m.near?11:4,c=m.near?tint(k%3?0xccc1af:0xc2b49e,.952+.127*noise(k)):0xc4b59e;
  const a=k*.813,lean=.137*noise(k+118),d=.083+.127*sin(.034+k);
  const ring=(r,v,u,t,q)=>table(n,i=>{
    const w=a+TAU*i/n,f=r*(1+.093*noise(k*2+i)+.061*noise(i+k+q));
    return [x+rx*(u+f*cos(w)),
      y+h*(v+.038*noise(i+q*21))+min(rx,rz)*f*(lean*sin(w)+d*cos(w)),z+rz*(t+f*sin(w))];
  });
  const foot=ring(.983,-1.127,-.06,.01,8);
  const edge=ring(.907,-.361,.041,-.02,11);
  const ledge=ring(.829,-.255,.058,-.069,5);
  const cap=ring(.673,-.063,-.059,-.082,4);
  const centre=[x-.12*rx,y,z-.046*rz];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    if(m.near){
      rock(m,[foot[i],foot[j],edge[j],edge[i]],tint(c,.613+.059*cos(k+i)));
      rock(m,[edge[i],edge[j],ledge[j],ledge[i]],tint(c,.678+.112*sin(k+2*i)));
    }
    const b=m.near?ledge:foot;
    rock(m,[b[i],b[j],cap[j],cap[i]],m.near?tint(c,.874+.098*sin(i+a)):0xafa390);
    m.tri(cap[i],cap[j],centre,m.near?tint(c,1+.057*sin(3*i)):c,TEX.dorm,vein);
    if(!m.near||rx+rz<3)continue;
    const normal=[.048*cos(a+TAU*i/n),.019,.048*sin(a+TAU*i/n)];
    const facePoint=(row,t)=>move(mix(row[i],row[j],t),...normal);
    if((k+i)%4){
      const u=facePoint(ledge,.126),v=facePoint(cap,.321);
      const split=mix(u,v,.578);
      m.face(u,split,mix(split,ledge[j],.029),facePoint(ledge,.171),tint(c,.41));
      m.tri(v,split,mix(split,cap[j],.047),tint(c,.583));
      m.tri(up(mix(cap[i],centre,.39),.024),v,facePoint(cap,.394),tint(c,.646));
    }
    const s=facePoint(ledge,.748),p=facePoint(edge,.41);
    m.tri(s,p,facePoint(edge,.663),tint(c,.566),TEX.dorm,washed);
  }
  if(block)m.block(table(9,i=>[x+rx*.85*cos(a+TAU*i/9),z+rz*.843*sin(a+TAU*i/9)]),y+.08);
}

// Roots enter the sloping rock. Bare deciduous branches remain visible
// in winter. Korean pines retain the long, flattened clusters of needles.
function grove(m,x,z,y,h,k,pine=false){
  const v=[x,y-min(2.62,h*.51),z];
  const lean=.118*h*noise(k+1);
  const t=[x+lean,y+h*.392,z+.063*h*sin(k*.48)];
  const peak=[x+1.477*lean,y+h*.89,z+.148*h*sin(k*.61)];
  const radius=h*(pine?.041:.036);
  const base=pine?0x365440:[0x40613f,0x5b6e38,0x47683a,0x5c7741,0x516b3c][Math.abs(k)%5];
  if(!m.near){
    const shape=()=>{
      const edge=table(5,i=>{
        const a=TAU*i/5+k,f=h*(pine?.313:.368)*(1+.175*noise(k+3*i));
        return move(t,f*cos(a)+.039*h,h*(.178+.068*noise(k+i)),f*sin(a));
      });
      for(let i=0;i<5;i++){
        const a=edge[i],b=edge[(i+1)%5];
        m.tri(a,b,up(t,pine?.081*h:-.053*h),tint(base,.73));
        m.tri(a,b,up(peak,.151*h),base);
      }
    };
    m.tri(nudge(v,-radius,0),nudge(v,radius,0),peak,cedar);
    m.tri(nudge(v,0,-radius),nudge(v,0,radius),peak,cedar);
    if(pine)shape();else m.foliage(shape);
    return;
  }
  m.beam(v,t,radius,0x564534,5);
  m.beam(up(t,-.09),peak,radius*.735,0x473833);
  for(let j=0;j<3;j++){
    const a=k+j*2.11;
    m.beam([x,y+.041*h,z],[x+1.16*radius*cos(a),y-.345,z+1.16*radius*sin(a)],radius*.576,0x5a4434,3);
  }
  const count=h>=6.5?6:5;
  for(let j=0;j<count;j++){
    const f=j/(count-1),a=f*11.987+k;
    const q=mix(t,peak,.918*f),r=h*(.174+.047*sin(k+j))*(1-.66*f);
    const branch=move(q,r*cos(a),h*(.081+.045*noise(k+17*j)),r*sin(a));
    const elbow=up(mix(q,branch,.551),-.043*h);
    m.beam(q,elbow,radius*.579,0x57422e,3);
    m.beam(elbow,branch,radius*.39,0x614631,3);
    m.beam(elbow,move(branch,-.063*h*sin(a),h*.082,.065*h*cos(a)),radius*.314,0x624d32,3);
    const crown=()=>{
      const n=7;
      const w=h*(pine?.248:.274)*(1-.465*f),d=pine?.351:.694;
      const point=(i,t,y)=>{
        const u=a+TAU*(i%n)/n,mul=w*t*(1+.194*noise(i%n+9*j+y));
        return move(branch,mul*cos(u),d*w*(y+.172*t*noise(i%n+j)),mul*sin(u));
      };
      const c=tint(base,1+.108*noise(k+j)+.089*f);
      for(let i=0;i<n;i++){
        const p=point(i,1,0),v=point(i+1,1,0);
        const r=point(i,.703,.679),q=point(i+1,.703,.679);
        m.tri(p,v,point(0,0,-.614),tint(c,.667));
        m.tri(p,v,r,tint(c,.748+.137*noise(k+i)));
        m.tri(v,r,q,tint(c,.938+.15*sin(i*2)));
        m.tri(r,q,point(0,0,1.262),tint(c,1.137+.126*noise(i+j)));
      }
    };
    if(pine)crown();else m.foliage(crown);
  }
}

function clump(m,x,z,y,r,k){
  if(!m.near)return;
  for(let i=0;i<5;i++){
    const a=k+2.401*i,t=r*(.394+.109*noise(k+i)),h=.838+.184*sin(i+4*k);
    const p=[x+.527*r*cos(a),y+.181*t,z+.545*r*sin(a)];
    m.foliage(()=>{
      const c=tint(0x566333,1+.184*noise(k+6*i));
      const f=j=>move(p,t*cos(j*TAU/5),t*(.219+.146*sin(j%5)),t*sin(j*TAU/5));
      for(let j=0;j<5;j++){
        m.tri(f(j),f(j+1),up(p,h*t),tint(c,.961+.251*sin(k+j)));
        m.tri(f(j+1),f(j),up(p,-t),tint(c,.71));
      }
    });
  }
}

// Smaller trees behind the trail use only the fork and the outline
// of the flattened tiers. Deciduous crowns share the winter cut.
function stand(m,x,z,y,h,k,pine=false){
  const tip=(u,t,v)=>[x+h*u,y+h*t,z+h*v];
  const a=.083*noise(k+17),b=.082*sin(k);
  const root=tip(0,-.265,0),peak=tip(a,.914,b);
  m.tri(nudge(root,-.026*h,0),nudge(root,.026*h,0),peak,cedar);
  m.tri(nudge(root,0,-.028*h),nudge(root,0,.028*h),peak,cedar);
  const top=pine?0x31513e:[0x4d713d,0x5b7437,0x667b40,0x3f5c37][k%4];
  const count=m.near?4:1;
  for(let j=0;j<count;j++){
    const u=count===1?.158:j/(count-1),theta=k+1.929*j;
    const q=tip(a*u,.476+.422*u,b*u);
    const spread=count===1?.056:.173*(1-u);
    const t=nudge(q,h*spread*cos(theta),h*spread*sin(theta));
    if(!pine&&count>1&&j<3){
      const v=up(q,-h*.133);
      m.tri(v,up(v,h*.035),t,0x4d3828);
    }
    const shape=()=>{
      const n=m.near?6:4,r=h*(m.near?.286-.136*u:.423);
      const depth=!m.near?.995:pine?.437:.976;
      const p=i=>nudge(t,r*cos(theta+TAU*i/n),r*sin(theta+TAU*i/n));
      const hi=up(t,depth*r+.041*h),lo=up(t,-.554*depth*r);
      for(let i=0;i<n;i++){
        const color=m.near?tint(top,.868+.162*noise(i+7*k)+.203*u):top;
        m.tri(p(i),p(i+1),hi,color);
        if(m.near)m.tri(p(i+1),p(i),lo,tint(color,.706));
      }
      if(!m.near)m.face(p(0),p(1),p(2),p(3),tint(top,.746));
    };
    if(pine)shape();else m.foliage(shape);
  }
}

function thicket(m,x,z,y,h,k) {
  const leaf=[0x315336,0x415d33,0x5d733b,0x836539,0x486b3c,0x688344,0x584728][k%7];
  const root=[x,y-1.37,z],fork=[x+.13*h*noise(k),y+h*.47,z-.03*h];
  m.beam(root,fork,h*.054,cedar);
  const crown=([u,b,v],r,t,c,j)=>{
    const n=m.near?7:6;
    const ring=(radius,d,skew)=>table(n,i=>{
      const a=TAU*i/n+j,f=radius*r*(1+.23*noise(i+12*j));
      return [u+f*cos(a)+r*skew,b+t*(d+.12*noise(i+j*7)),v+f*sin(a)];
    });
    const edge=ring(1,0,0),cap=ring(.62,.61,.06);
    for(let i=0;i<n;i++){
      const l=(i+1)%n;
      if(m.near){
        m.tri(edge[i],edge[l],[u,b-.46*t,v],tint(c,.67));
        m.face(edge[i],edge[l],cap[l],cap[i],tint(c,.96+.12*noise(i+5*j)));
      }
      const row=m.near?cap:edge;
      m.tri(row[i],row[l],[u-.15*r,b+t,v+.13*r],tint(c,1.03+.13*sin(i)));
    }
  };
  crown(up(fork,.18*h),h*.46,h*.4,leaf,k);
  if(m.near)for(let j=0;j<3;j++){
    const a=k+TAU*j/3;
    const end=nudge(up(fork,.13*h*noise(k+j)),h*.36*cos(a),h*.38*sin(a));
    m.beam(up(fork,-h*.15),end,.038*h,cedar);
    crown(end,h*.35,h*(.28+.048*j),tint(leaf,.78+.14*j),k+j+1);
  }
}

function scrub(m,x,z,y,r,k) {
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const a=i*2.51+k,h=(.44+.2*noise(k+i))*r;
    const u=x+.56*r*cos(a),v=z+.43*r*sin(a),c=tint(0x536438,.95+.32*sin(k+4*i));
    m.ring(u,v,.64*r,.54*r,y-.27*r,.34*r,.32*r,y+h,c,5,tint(c,1.17),a);
  }
}

// Impact foam, a low crown of splashes and the heavier drops outside it.
function spray(m,x,y,z,r,h,k) {
  if(!m.near)return;
  const n=31;
  const spot=(j,f,q)=>{
    const a=TAU*(j%n)/n+k,t=f*r*(1+.189*noise(j%n+k));
    return [x+t*cos(a),y+q,z+.795*t*sin(a)];
  };
  for(let i=0;i<n;i++){
    const v=.067+.13*abs(noise(k+i));
    const u=i+1;
    const a=spot(i,.293,.134),b=spot(u,.293,.128);
    const c=spot(u,1,.056),d=spot(i,1,.058);
    m.face(d,c,b,a,i%3?0xb2d8d3:0xe5eee1,TEX.dorm,current);
    m.tri(spot(i,.576,.097),spot(u,.803,.06),spot(i,1.24+v,.031),0xd6eeea);
    const p=spot(i,.517,.063),w=spot(i+.655,.688,.083);
    m.tri(p,w,spot(i,.714+v,h*(v+.069)),foam);
  }
  for(let j=0;j<62;j++){
    const a=j*2.37+k,dx=r*cos(a),dz=r*sin(a),t=.137+.61*abs(noise(k+j));
    const p=[x+t*dx,y+.071,z+t*dz];
    const q=[x+(t+.12)*dx,y+h*(.19+.811*abs(sin(j*7.8)))*(1-.535*t),z+(t+.15)*dz];
    m.tri(nudge(p,-.064*r,.041*r),nudge(p,.068*r,-.055*r),q,j%4?foam:0xbcdce1);
    const u=nudge(up(q,h*.112),.136*dx,.145*dz);
    m.tri(nudge(u,-.056,.037),nudge(u,.054,-.043),up(u,.085*h),0xe2f5ef);
  }
}

// Cross-sections follow the channel on the ledges and the horizontal
// z axis at the vertical drop. Positive v stays at the upstream edge.
function sections(path,vertical=false) {
  return path.map(([x,y,z,w],i)=>{
    const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
    const dx=vertical?1:b[0]-a[0],dz=vertical?0:b[2]-a[2],l=hypot(dx,dz);
    return (s,h=0)=>[x-dz/l*s*w+(vertical?h:0),y+(vertical?0:h),z+dx/l*s*w];
  });
}

function stream(m,path,vertical=false) {
  m.jet=jet;
  const thin=path[0][3]<1;
  const section=sections(path,vertical),n=!m.near||thin?2:vertical?11:8;
  const rows=section.map((pt,j)=>table(n+1,i=>{
    const u=2*i/n-1;
    const shell=(thin?.047:.068)*(1-u*u)*(1+.62*noise(i*5+j));
    // Keep every cross-section level at shallow saddles. Even after
    // 2 cm quantization the animated ribbon must never turn upstream.
    const above=j>0?path[j-1][1]-path[j][1]:1;
    const below=j+1<path.length?path[j][1]-path[j+1][1]:1;
    const h=!vertical&&min(above,below)<.14?(thin?.033:.065):shell;
    return pt(u+(thin?.08:.044)*noise(j*6+i),h);
  }));
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const a=rows[j-1],b=rows[j],w=abs((i+.5)*2/n-1),y=path[j-1][1];
    const drop=y-path[j][1];
    const run=hypot(path[j][0]-path[j-1][0],path[j][2]-path[j-1][2]);
    const gentle=!vertical&&drop<run*.111,swift=drop>run*.266;
    const c=thin?0xa9ccce:gentle?(w>.66?0x70a6a1:0x93bab5):
      !vertical&&!swift?(w>.67?0x8bbab9:0xc1dbd9):w>.76?0xb1d3d6:w>.539?0xcfe8e8:0xffffff;
    const ink=m.near&&!thin?uv(102.73+29*i/n,134+8*abs(sin(i+j)),29/n,107):current;
    m.face(b[i],b[i+1],a[i+1],a[i],m.near?tint(c,.949+.066*sin(i*5.2+j)):c,TEX.dorm,ink);
    if(!m.near||thin)continue;
    const point=(t,q,d)=>{
      const v=mix(mix(a[i],a[i+1],q),mix(b[i],b[i+1],q),t);
      return vertical?nudge(v,d,0):up(v,d);
    };
    const f=.228+.153*noise(i*5-j),s=.074+.34*abs(noise(i+j));
    const p=point(s,f,.053),q=point(s,f+.147,.047);
    const t=point(s+.284+.176*noise(i+5*j),.442,.054);
    if(!gentle&&noise(5*i+j)>.078&&hypot(q[0]-p[0],q[2]-p[2])>.034)m.tri(p,q,t,foam);
    if(gentle&&noise(7*i+j)>.067){
      const a=point(s+.026,.849,.061),b=point(s+.077,.493,.036);
      if(hypot(a[0]-b[0],a[2]-b[2])>.084)m.tri(p,a,b,0xadccc4);
    }
    if(vertical&&w>.72&&y<=71)for(let h=0;h<4;h++){
      const p=nudge(point(.228*h+.053,.52,.241),.17+abs(noise(h+2*j))*.47,(i?1:-1)*.164*h);
      m.tri(p,nudge(p,.089,.112),up(nudge(p,.042,.095),-.32-.716*abs(sin(i-h+j))),0xd9ebe9);
    }
  }
}

// Rows of transparent-looking mineral colours grade from a submerged
// shelf into the darker centre. All water is opaque and uses one atlas.
function pool(m,x,z,y,rx,rz,k) {
  const n=m.near?58:11;
  const point=(i,r,h=0)=>{
    const q=i*TAU/n;
    const a=r*(1+.069*sin(5*q+k)+.047*cos(3*q+k)+.021*sin(q*11+1));
    return [x+a*rx*cos(q),y+h,z+a*rz*sin(q)];
  };
  const ring=i=>{
    const q=TAU*i/n,swell=max(0,min(1,3.7*(abs(k===5?cos(q-.38):k===2?sin(q-.423):sin(q))-.34)));
    const y1=(1.14+.38*noise(i%n+8*k))*swell-.165-(k===1&&cos(q)>.86?.366:0);
    return [point(i,.921,-.24),point(i,1.032,y1*.196),point(i,1.177,y1*.66),
      point(i,1.289+.165*swell,y1),point(i,1.388+.266*swell,-7.486)];
  };
  const colors=k===1?[0x7cb195,0x569c82,0x37876b,0x277961,0x1a6856,0x145d55,0x135a52,0x135a50]:
    [0x739782,0x567c73,0x3b7268,0x285859,0x215454,0x1a504d,0x204e49,0x204d4b];
  const fractions=[1,.926,.851,.747,.686,.552,.386,.162];
  const film=(i,j)=>point(i,fractions[j]*(j?.985+.039*sin(3*i*TAU/n+j*.436):1));
  for(let i=0;i<n;i++){
    const a=ring(i),b=ring((i+1)%n);
    if(!m.near){
      rock(m,[a[0],b[0],b[3],a[3]],0xb4a58e);
      rock(m,[a[3],b[3],b[4],a[4]],0x8f8273);
      m.tri(film(i,0),film(i+1,0),[x,y,z],colors[5],TEX.dorm,ripples);
      continue;
    }
    for(let j=0;j<4;j++)rock(m,[a[j],b[j],b[j+1],a[j+1]],tint([0x695847,0x8c795c,0xb4a58e,0xbdb29d][j],.977+.114*noise(i)));
    for(let j=0;j<fractions.length-1;j++){
      const c=colors[j];
      lake(m,[film(i,j),film(i+1,j),film(i+1,j+1),film(i,j+1)],tint(c,1+.041*sin(7*i*TAU/n+j*.431)));
    }
    const last=fractions.length-1;
    m.tri(film(i,last),film(i+1,last),[x,y,z],colors[7],TEX.dorm,ripples);
    lake(m,[point(i,1,-5.88),point(i+1,1,-5.88),film(i+1,0),film(i,0)],0x2c5049);
    for(let j=0;j<3;j++){
      const d1=.338+.54*abs(noise(i+13*j+k)),v=.151+.683*abs(sin(i+j));
      const f=(t,s)=>up(point(i+t,d1+s),.032+.02*j);
      m.tri(f(0,0),f(v,0),f(.37,.005+.009*v),tint(j===2?0x98bc9f:0x56937c,.914+.167*noise(i)));
    }
  }
  m.block(table(16,j=>[x+.91*rx*cos(j*TAU/16),z+.914*rz*sin(j*TAU/16)]),y+.68);
}

// The deep channel goes below the sampled terrain on both banks. An
// exposed wet shelf occupies the gap between the ribbon and dry granite.
function gully(m,path,wide=false) {
  const s=sections(path);
  const levels=[-1.689,-1.139,-.837,-.577,-.38,-.222,0,.222,.38,.577,.837,1.139,1.689];
  const rows=s.map((pt,i)=>levels.map((q,j)=>{
    const edge=abs(q),d=wide?.671:1;
    const h=edge>1.4?-16:edge>1?1.641+.837*noise(i+j):edge>.76?1.282+.929*noise(i+j):
      edge>.51?.516+.322*noise(i+j):edge>.31?.048+.168*noise(i+j):edge>.2?-.177:-.52;
    return pt(q,d*h);
  }));
  for(let i=1;i<rows.length;i++)for(let j=0;j<levels.length-1;j++){
    const a=rows[i-1],b=rows[i],depth=abs(5.5-j);
    if(!m.near){
      if(j%3===0)rock(m,[a[j],b[j],b[j+3],a[j+3]],depth<3?0xa39783:0xb3a796);
      continue;
    }
    const c=depth<1?0x7f7560:depth<2?0x8f8671:depth<3?0xa29477:depth<5?0xc7bbaa:0xb2a490;
    rock(m,[a[j],b[j],b[j+1],a[j+1]],tint(c,.957+.101*noise(i+j)));
    if(depth<1.4||depth>4.8)continue;
    for(let k=0;k<4;k++){
      const t=.161+.197*k,f=.028+.059*abs(noise(i+k));
      const p=(l,r)=>up(mix(mix(a[j],a[j+1],l),mix(b[j],b[j+1],l),r),.031);
      m.tri(p(t,.004),p(t+f,.027),p(t+.039,.686+.26*sin(k+i)),tint(c,.657+.314*sin(k+2*j)));
    }
  }
  stream(m,path.map(([x,y,z,w],i)=>[x,y,z,w*(wide?.319:.263)*(1+.111*noise(i))]));
}

// Fissures branch from the offsets in each granite slab. Interpolate on
// the same two triangles as Model.face, keeping the streaks on the stone.
function fracture(m,a,b,c,d,k,col) {
  const spot=(u,v,h)=>{
    const p=u+v<=1?a.map((x,i)=>x+(b[i]-x)*u+(d[i]-x)*v):
      c.map((x,i)=>x+(b[i]-x)*(1-v)+(d[i]-x)*(1-u));
    return nudge(p,h,0);
  };
  const q=.37+.18*noise(k),r=.42+.21*noise(k+1);
  if(noise(3*k)>.42){
    const p=spot(q,r,.65+.44*noise(k+12)),lip=spot(q,.11,.21);
    const l=spot(.05,.21,.035),t=spot(q-.13,.98,.035),u=spot(.96,.71,.04),v=spot(.83,.09,.04);
    m.tri(l,t,p,tint(col,.86),TEX.dorm,vein);
    m.tri(t,u,p,tint(col,1.02),TEX.dorm,vein);
    m.tri(u,v,p,tint(col,.92),TEX.dorm,vein);
    m.tri(v,lip,p,tint(col,.81),TEX.dorm,vein);
    m.tri(lip,l,p,tint(col,.72),TEX.dorm,vein);
  }
  let x=q+.19;
  for(let i=0;i<6;i++){
    const v=i/6,end=(i+1)/6,u=x-.046+.074*noise(i+13*k);
    if(u<.05)break;
    const p=spot(x,v,.07),t=spot(u,end,.07);
    m.face(p,t,spot(u+.012,end,.08),spot(x+.019,v,.08),0x756454);
    if(i===3)m.tri(p,spot(x+.21,v+.13,.11),spot(x+.013,v+.023,.09),0x6d6351);
    x=u;
  }
}

// Deep seams and lighter rims follow the two actual triangles of the
// cliff grid. In particular the streaks below the lip remain attached
// where the face changes inclination.
function onWall([a,b,c,d],u,v,h){
  const p=u+v<=1?a.map((x,i)=>x+(b[i]-x)*u+(d[i]-x)*v):
    c.map((x,i)=>x+(b[i]-x)*(1-v)+(d[i]-x)*(1-u));
  return nudge(p,h,0);
}

function ledge(m,p,k,w,h,deep){
  const [x,y,z]=p;
  const a=move(p,-.09,-.307*h,-.482*w),b=move(p,-.073,-.182*h,.493*w);
  const c=move(p,h*.699,.053*h,.29*w),d=move(p,h*.896,.069*h,-.371*w);
  const e=[x-h*.346,y+.334*h,z-.087*w],root=move(p,-h*.565,-1.51*h,-.173*w);
  const col=tint(deep?0x86786a:0xcebea6,.939+.168*noise(k));
  m.tri(a,d,e,tint(col,.87),TEX.dorm,vein);
  m.tri(d,c,e,tint(col,1.17),TEX.dorm,vein);
  m.tri(c,b,e,col,TEX.dorm,vein);
  m.tri(root,a,d,tint(col,.73),TEX.dorm,vein);
  m.tri(root,d,c,tint(col,.63),TEX.dorm,vein);
  m.tri(root,c,b,tint(col,.77),TEX.dorm,vein);
}

function weather(m,p,i,j,q,base){
  const k=i*19+j;
  const spot=(a,b,c=.083)=>onWall(p,a,b,c);
  if((i*7+j*3)%8===2&&abs(q)>13) {
    const v=spot(.539,.414,.233);
    ledge(m,v,k,3.123+2.36*abs(noise(k)),.411+.734*abs(noise(i)),q>0);
  }
  // Most fissures continue across several courses. The narrow ochre
  // planes at their lips break up the regular horizontal bands.
  const joint=v=>.464+.266*sin(i*1.347+(j+v)*.561)+.077*noise(i*27+j+v);
  const cut=(v,delta)=>spot(joint(v)+delta,v);
  const w=.027+.011*noise(i);
  for(let t=0;t<3;t++){
    const a=t/3,b=(t+1)/3;
    const shade=tint(base,.468+.174*noise(k+3*t));
    m.face(cut(a,-w),cut(a,.047*w),cut(b,.143*w),cut(b,-w),shade);
    m.tri(cut(a,.079*w),cut(a,w*1.61),cut(b,.012*w),tint(base,1.15));
    if(t===1&&noise(k)>.173){
      m.tri(cut(a,-w),cut(a+.077,w*.127),spot(.78,.396),tint(base,.591));
    }
  }
  if(abs(q)>15&&q<0&&noise(k+143)<.01){
    const a=spot(.12,.27,.133),b=spot(.931,.436,.116),c=spot(.681,.677,.166);
    m.tri(a,b,c,tint(base,.909),TEX.dorm,vein);
    m.tri(a,b,spot(.26,.238,.169),tint(base,.645));
  }
  if(abs(q)<7&&q>=1) {
    for(let t=0;t<2;t++){
      const w=.168+.149*abs(noise(k*3+t)),u=.044+t*.34+.085*noise(k+t);
      const h=.162+.057*t;
      grain(m,spot(u,.081,h),spot(u+w,0,h),spot(u+w+.04,.774,h),spot(u,.978,h),tint(base,.86+.246*noise(k+t)));
    }
  }
}

// Kuryong. The dark south wall folds over the hollow under the falls.
// The north face rises past the lip to a pale, almost triangular summit.
function kuryongWall(m) {
  const water=[
    [-46,76,-23,3.8],[-27,75,-12,2.2],[-15,74,-4,1.88],
    [-11.9,71,-2.5,1.81],[-9.42,65,-.5,1.68],[-7.15,57,1,1.566],
    [-4.42,47,2.4,1.586],[-2.01,36,4.3,1.715],[1.28,25,5.9,2.11],
    [4.52,13,7.6,2.122],[9.2,.02,9.5,2.93]
  ];
  // z offset from channel, offset at foot and at lip, local summit height.
  const profile=[
    [-113,20,-8,52],[-92,23,2,73],[-77,19,6,88],[-64,23,6,104],[-53,19,18,116],
    [-47,25,8,109],[-44,23,7,104],[-38,18,11,103],[-32,15,4,99],[-26,11,4,94],
    [-19,7,1,89],[-8,-.2,-2,81],[-4,-2,-2,77],[-2,-1.8,-1.3,74],
    [0,-1.6,-.9,74],[3,-2,-1,74],[5,-2,.5,78],[8,1.47,3,82],[14,7.318,1,86],
    [19,6,-2,94],[23,12,2,93],[31,14,-1,96],[42,18,-5,100],
    [56,8,-13,109],[74,5,-21,103],[93,6,-23,88]
  ];
  const rows=[[10,-25,12],...water.slice(2).reverse()];
  const grid=rows.map(([x,y,z],j)=>profile.map(([q,l,r,h],i)=>{
    const t=max(0,y/74),f=abs(q)<6?0:1;
    const w=(t===1||!j)?0:f;
    const recess=q>=3&&q<=14&&j<3?2.23*(3-j)/2:0;
    return [x+between(l,r,t)+w*1.33*noise(i+j*7)-recess,
      y+(h-74)*t*t+w*1.39*noise(i+11*j),z+q+w*.91*noise(i+j*4)];
  }));
  for(let j=0;j<grid.length-1;j++)for(let i=0;i<profile.length-1;i++){
    const [q]=profile[i],a=grid[j][i+1],b=grid[j][i],c=grid[j+1][i],d=grid[j+1][i+1];
    const dry=q>8?0x917f6b:q>1?0x5c5046:q>-8?0x8f7b66:q<-45?0xc0af99:0xe1cdb2;
    const stoneTone=q>2&&q<=8&&j<3?0x312d28:q>1&&q<19&&j<5?0x5a5148:dry;
    if(i===10&&j>=2&&j<5) {
      // The three characters are incised into the wall, one per course.
      m.face(a,b,c,d,0xf6eddb,TEX.dorm,uv(138.5,132+(4-j)*40,42,40));
      continue;
    }
    rock(m,[a,b,c,d],m.near?tint(stoneTone,1+.055*noise(i*6+j)):stoneTone);
    if(!m.near||!j)continue;
    if(i===10&&j===1){
      // The terminal brush stroke on the stone reaches down the
      // lower course. Its exact path is a photographic approximation.
      for(let l=0;l<8;l++){
        const pt=(f,w)=>onWall([a,b,c,d],.653-.038*(1-f)+w*(.007+.014*f),f,.067);
        const p=.063+l*.117,q=.063+(l+1)*.117;
        m.face(pt(p,-1),pt(p,1),pt(q,1),pt(q,-1),0x8b785e);
        m.tri(pt(p,-1),pt(p,-1.569),pt(q,-1),0xe3d5bc);
      }
      continue;
    }
    weather(m,[a,b,c,d],i,j,q,stoneTone);
    if(abs(q)<6)continue;
    fracture(m,a,b,c,d,i*9+j,stoneTone);
    const v=nudge(a,.075,0),u=nudge(d,.075,0);
    if(noise(i+j*13)>.13) {
      m.tri(v,mix(v,u,.74),nudge(mix(a,b,.035),.11,0),0x584f47);
      m.tri(v,mix(v,u,.29),nudge(mix(a,b,.061),.125,0),0xc6b59b);
    }
    if(noise(i+j*9)>.6) {
      const f=mix(v,c,.34);
      m.tri(u,nudge(mix(d,c,.057),.22,0),nudge(f,.42,0),0x645a4e);
    }
  }
  const crest=grid.at(-1);
  for(let i=1;i<crest.length;i++){
    const a=crest[i-1],b=crest[i];
    const ridge=([x,y,z])=>[x-28,abs(z+4)<8.5?70.108:between(y,71,.47)-2,z-17.26];
    const back=([x,,z])=>[x-64,20,z-34];
    rock(m,[a,b,ridge(b),ridge(a)],0xb6a38b);
    rock(m,[ridge(a),ridge(b),back(b),back(a)],0x887967);
  }
  // Seal the rear and the two ends even on the far side of a terrain seam.
  for(const i of [0,profile.length-1])for(let j=1;j<grid.length;j++){
    const a=grid[j-1][i],b=grid[j][i],foot=([x,,z])=>[x-58,-24,z-15];
    rock(m,[a,b,foot(b),foot(a)],0x918275);
  }
  m.block([[-57,-103],[28,-96],[34,-44],[26,-23],[11,2],[-56,2]],116);
  m.block([[-56,2],[6,2],[6,14],[-56,14]],84);
  m.block([[-56,14],[6,14],[27,37],[22,83],[-56,83]],109);
  // Windswept clusters occupy cracks below the crest, rooted in ledges
  // rather than on the vertical face. The darker wall carries more trees.
  for(const [k,[i,j,h]] of [
    [2,5,6.8],[4,7,4.4],[5,3,4],[7,6,3.5],[8,2,5],[9,4,1.9],
    [17,3,2.9],[18,5,3.2],[19,8,4.2],[21,9,6.9],[22,5,8.3],[23,7,6.1],
    [24,7,7.5],[18,2,4.735],[20,2,6.847],[22,3,7.734],[23,4,7.399],
    [21,5,4.86],[20,7,5.331],[22,7,6.494],[19,9,6.093],[9,8,3.936],
    [6,6,4.391],[3,2,6.114],[1,3,6.565],[24,8,7.663]
  ].entries()){
    const p=grid[j][i],pin=nudge(p,.183,0);
    ledge(m,pin,i+j,h*.903,h*.389,i>15);
    stand(m,pin[0]+h*.127,pin[2],pin[1]-.367,h,i+j*7,k%4!==0);
    if(k%3)clump(m,pin[0]+.349,pin[2]+.541,pin[1]+.233,1.151,i+9);
  }
  // Low granite sill carrying the last few metres of the stream to the lip.
  const rim=[[-53,76.2,-27,6.5],[-46,75.84,-23,6],[-27,74.75,-12,4.9],[-15.6,73.73,-4,3.4]];
  const upper=sections(rim);
  for(let i=1;i<upper.length;i++){
    const a=upper[i-1],b=upper[i];
    rock(m,[a(-1),a(1),b(1),b(-1)],0xbca88c);
    for(const side of sides)rock(m,[a(side),b(side),b(side,-9),a(side,-9)],0xbda991);
  }
  stream(m,water,true);
  if(m.near) {
    const trickle=s=>water.slice(3).map(([x,y,z,w],i)=>[x-.157,y,z+s*w*(1.146+.187*sin(i)),.184+.066*cos(i)]);
    for(const side of sides)stream(m,trickle(side),true);
    for(const s of sides){
      const fine=water.slice(5).map(([x,y,z,w],i)=>[x+.196+.155*noise(i+s),y,z+s*w*(.686+.29*sin(i)),.21+.081*noise(i)]);
      stream(m,fine,true);
    }
    spray(m,9.8,.02,9.6,4.1,3.3,3);
    spray(m,10.6,.1,9.4,2.8,1.5,6);
  }
}

// Broken granite courses in front of a solid retaining wall. Each course
// fits the available span, including the shorter corner blocks.
function revet(m,x,z,w,y,t,rows,count,k,light=1) {
  if(!m.near)return;
  const height=(t-y)/rows;
  for(let j=0;j<rows;j++){
    const n=count+(j%2);
    const cut=i=>x+w*(i/n-.5)+(i>0&&i<n?.207*w/n*noise(k+j*13+i):0);
    for(let i=0;i<n;i++){
      const a=cut(i)+.012,b=cut(i+1)-.014,h=y+j*height+.019;
      const q=k+101*i+7*j,c=tint(0x9b978a,light*(.912+.184*noise(q)));
      const p=(r,u,d)=>[between(a,b,r),h+(height-.033)*u,z+d];
      const l=p(0,.234,.018),u=p(.113,0,.059),v=p(.876,.008,.063),r=p(1,.223,.019);
      const f=p(.913,.907,.057),g=p(.236+.113*noise(q+7),1,.086),s=p(.038,.796,.057);
      const o=p(.51+.146*sin(q),.457,.136+.049*noise(q));
      const rim=[l,u,v,r,f,g,s];
      for(let b=0;b<7;b++)m.tri(rim[b],rim[(b+1)%7],o,tint(c,[.68,.76,.71,.86,1.09,1.157,.912][b]),TEX.dorm,washed);
    }
  }
}

function flags(m,x,z,w,d,y,n,r,k) {
  if(!m.near)return;
  for(let j=0;j<r;j++)for(let i=0;i<n;i++){
    const a=[x+w*(i/n-.5)+.016,y+.035,z+d*(.5-j/r)-.016];
    const b=nudge(a,w/n-.032,0),v=.032-d/r;
    const c=tint(0xb5b0a4,1+.046*noise(19*i+7*j+k));
    m.face(a,b,nudge(b,0,v),nudge(a,0,v),c);
    if(noise(7*j-i)>.15){
      const p=mix(a,b,.41+.32*noise(5*j+i));
      m.tri(up(nudge(p,0,-.062),.027),up(nudge(p,.183,-.078),.027),
        up(nudge(p,.121,-.134),.027),tint(c,.822));
    }
  }
}

function footstones(m,w,bottom,top,n,run) {
  const rise=(top-bottom)/n;
  if(!m.near){
    for(let i=0;i<4;i++)m.box(0,n*run*(i+.5)/4,w,n*run/4,bottom-.34,top-(top-bottom)*(i+.38)/4,stone);
    return;
  }
  for(let i=0;i<n;i++){
    const h=top-i*rise,z=(i+.5)*run;
    m.box(0,z,w,run,bottom-.313,h,0x8b8577,0,1,1,0x82796b);
    m.tread(0,z,w,run,h);
    const nash=i%3===0?4:3;
    const cut=j=>w*(j/nash-.5)+(j===0||j===nash?0:.239*noise(7*i+j));
    for(let j=0;j<nash;j++){
      const a=[cut(j)+.014,h+.019,z+run*.5+.021],b=[cut(j+1)-.014,h+.019,a[2]];
      const c=tint(0xb8b2a8,1+.103*noise(9*i+j));
      m.face(a,b,nudge(b,0,.011-run),nudge(a,0,.011-run),c);
      grain(m,up(a,-rise),up(b,-rise),b,a,tint(c,.822));
    }
  }
}

// The short ceiling panels carry dark cloud clusters against pale wood.
// The taper of the strokes comes from wedge ends, not a separate texture.
function fret(m,x,z,y,w,d,k) {
  const p=[x-w*.5,y,z-d*.5],q=nudge(p,w,0);
  m.face(p,q,nudge(q,0,d),nudge(p,0,d),0xeae4db);
  const ink=0x423d3a,mirror=k%2?1:-1;
  const plume=(cx,cz,sign)=>{
    const r=(u,v)=>[x+mirror*(cx+u*sign),y-.031,z+cz+v*sign];
    const tip=r(0,-.216);
    const a=r(.059,-.157),b=r(.114,-.122),c=r(.107,-.035),e=r(.041,.021);
    m.face(tip,a,r(.026,-.113),r(-.038,-.162),ink);
    m.tri(a,b,r(.012,-.097),ink);
    m.face(b,c,r(.065,-.05),r(.076,-.088),ink);
    m.tri(c,e,r(.06,-.072),ink);
    m.tri(r(-.037,-.176),r(-.098,-.125),r(-.038,-.082),ink);
    for(let j=0;j<3;j++){
      const a=.011+.071*j,b=a-.071,c=.137-.023*j;
      const l=r(-c,a),f=r(-c*.38,b),g=r(c*.47,b+.005),h=r(c*.88,a+.017);
      m.tri(l,f,r(-.066,a+.011),ink);
      m.face(f,g,r(.038,b+.041),r(-.062,b+.049),ink);
      m.tri(g,h,r(.034,b+.043),ink);
    }
    m.tri(r(-.044,.129),r(-.139,.252),r(-.062,.201),ink);
    m.tri(r(.026,.147),r(-.019,.263),r(.042,.212),ink);
  };
  plume(.129,-.133,1);
  plume(-.129,.133,-1);
  for(const side of sides){
    const r=(u,v)=>[x+mirror*side*u,y-.032,z+side*v];
    m.tri(r(.014,.093),r(.241,.244),r(.167,.229),ink);
    m.tri(r(.174,.199),r(.299,.108),r(.239,.183),ink);
    m.tri(r(.176,.247),r(.101,.37),r(.094,.31),ink);
    m.tri(r(.178,.233),r(.268,.321),r(.191,.308),ink);
  }
}

// A painted dragon winds through a line of low clouds on each crossbeam.
// Nested chevrons mark the change to the shorter coloured end sections.
function dragonPanel(m,h) {
  const w=1.563;
  const p=(x,y,d=0)=>[x,h+y,.225+d];
  m.face(p(-w,0),p(w,0),p(w,.552),p(-w,.552),0xded2bd);
  const skin=0x457177,ink=0x473c33;
  const spine=[
    [-1.432,.367,.037],[-1.35,.451,.044],[-1.293,.356,.049],[-1.111,.223,.066],
    [-.913,.211,.072],[-.716,.253,.089],[-.448,.407,.103],[-.24,.426,.113],
    [-.012,.378,.124],[.273,.194,.131],[.482,.168,.127],[.723,.217,.137],
    [.961,.4,.122],[1.202,.406,.113],[1.29,.308,.121],[1.214,.188,.131],
    [1.051,.177,.127],[.863,.241,.117],[.642,.358,.113],[.469,.349,.118]
  ];
  for(let i=1;i<spine.length;i++){
    const [a,b,c]=spine[i-1],[r,s,t]=spine[i];
    const z=i<17?.027:.058;
    m.face(p(a,b-c*.57,z),p(r,s-t*.57,z),p(r,s+t*.57,z),p(a,b+c*.57,z),i%4?skin:0x528384);
    if(i>=4)m.face(p(a,b-c*.5,z+.021),p(r,s-t*.5,z+.021),p(r,s-t*.162,z+.021),p(a,b-c*.162,z+.021),0xc59863);
    m.tri(p(a,b+c*.511,z),p(r,s+t*.42,z),p(a+(r-a)*.273,b+c*.511+.052,z+.018),0x9e5544);
    if(i%2)m.tri(p(a,b,z+.022),p(a+.056,b+c*.51,z+.022),p(a+.02,b+c*.566,z+.022),ink);
  }
  const head=(a,b)=>p(a,b,.091);
  m.face(head(.466,.418),head(.553,.295),head(.219,.199),head(.188,.312),0x315d5c);
  m.tri(head(.457,.363),head(.251,.436),head(.174,.301),skin);
  m.tri(head(.494,.403),head(.866,.513),head(.629,.389),0x43706e);
  m.tri(head(.376,.369),head(.468,.532),head(.424,.376),0x76593a);
  m.tri(head(.286,.392),head(.299,.495),head(.349,.348),0x87734a);
  m.tri(head(.224,.321),head(-.044,.241),head(.267,.249),0x6b4835);
  m.tri(head(.171,.24),head(.023,.173),head(.267,.225),0xd9856d);
  m.tri(head(.111,.168),head(-.229,.129),head(.171,.201),0x8c6c48);
  m.tri(p(.274,.332,.118),p(.386,.366,.118),p(.301,.262,.118),0xf5dfb2);
  m.tri(p(.284,.314,.141),p(.35,.323,.141),p(.306,.275,.141),ink);
  for(let i=0;i<11;i++){
    const u=-1.248+.248*i;
    const c=[0x8f7c68,0xb29c83,0x937d64][i%3];
    const q=(x,y)=>p(u+x,y,.094);
    m.tri(q(-.144,.035),q(.127,.027),q(-.036,.131+.032*sin(i)),c);
    m.tri(q(-.049,.112),q(.154,.047),q(.067,.123),c);
    m.tri(p(u-.049,.046,.126),p(u+.078,.042,.126),p(u-.028,.094,.126),0xe1d4bd);
  }
}

function polychrome(m,y) {
  const h=y+.162,t=y+.713;
  m.box(0,0,6.847,.388,h,t,0x79918a);
  for(const s of sides)at(m,0,0,s>0?0:180,()=>{
    dragonPanel(m,h);
    for(const v of sides){
      const a=[v*1.563,h,.223],b=[v*3.41,h,.223];
      m.face(a,b,up(b,t-h),up(a,t-h),0xa24132);
      for(let i=0;i<9;i++){
        const u=v*(1.581+.193*i);
        const p=[u,h,.255],q=[u+v*.144,h+.18,.255],r=[u+v*.042,h+.357,.255],l=[u+v*.108,t,.255];
        const c=[0x204e4d,0xdda458,0x365b72,0xe1b975,0x40675f,0xdaa646,0x333d57,0x62977c,0xa43927][i];
        for(const [a,b]of [[p,q],[q,r],[r,l]])m.face(a,nudge(a,v*.127,0),nudge(b,v*.127,0),b,c);
      }
      const x=3.341*v;
      m.box(x,.128,.133,.237,h-.063,t+.052,0x356458);
      m.face([x-.092,h,.277],[x+.092,h,.277],[x+.092,t,.277],[x-.092,t,.277],0xf7efdb,TEX.arch,uv(120,67,46,63));
    }
  });
  m.box(0,0,6.773,.423,h-.059,h,0xa45e4a);
  m.box(0,0,6.662,.244,h-.087,h-.047,0xc8ac89);
}

function soffit(m,head) {
  const y=head+.691;
  for(let i=-3;i<=3;i++){
    m.box(0,i*.931,11.227,.128,y-.131,y+.033,0xb86a5a);
    m.box(0,i*.931,11.197,.069,y-.162,y-.119,0xc8a593);
  }
  for(let i=-1;i<=1;i++){
    const x=i*3.72;
    for(let j=-2;j<=2;j++)m.box(x+j*.671,0,.041,5.544,y-.034,y+.041,0x8e7870);
    for(let j=-2;j<=2;j++)for(let q=-3;q<3;q++)fret(m,x+j*.671,(q+.5)*.931,y-.018,.647,.857,j+q);
  }
  for(const x of [-5.58,-1.86,1.86,5.58])at(m,x,0,90,()=>polychrome(m,head));
  for(const s of sides)at(m,0,0,s>0?0:180,()=>{
    for(let i=-14;i<=14;i++){
      const x=i*.42,y0=head+.762+.348*(x/6)**4;
      m.beam([x*.885,head+.6,2.724],[x,y0,4.5],.129,0x999689);
    }
  });
}

// The viewing deck projects over the slope, on ashlar columns outside
// the pavilion. The shorter retaining walls flank the last thirty steps.
function kwanphok(m) {
  const deck=5;
  floor(m,2,2.6,20.8,16,deck-.58,deck,stone,stone);
  flags(m,2,2.6,20.53,15.82,deck,15,14,42);
  m.box(-1.9,-.16,13,10,-7.9,deck-.57,0x60584f,TEX.stone,1.2,.6);
  m.rect(-1.9,-.16,13,10,deck);
  revet(m,-1.9,4.84,13,-2,4.39,11,17,2);
  at(m,-8.4,0,90,()=>revet(m,2.9,0,3.88,-.48,4.417,8,5,4));
  for(const x of [-7.85,-3.05,1.75,6.55,11.85]){
    if(m.near)m.box(x,2.6,.72,15.96,deck-1.18,deck-.54,granite);
    for(const z of [9.92,...(x>5?[3.4,-4.71]:[])]){
      if(!m.near){
        m.beam([x,-14,z],[x,deck-.55,z],.933,stone);
        continue;
      }
      m.box(x,z,.87,.87,-14,deck-1.16,stone,TEX.stone,.95,.45);
      m.box(x,z,1.13,1.12,deck-1.56,deck-1.13,granite);
      m.rect(x,z,.87,.87,deck-1.15);
      for(let j=0;j<12;j++){
        const h=deck-1.534-.687*j;
        m.box(x,z,.937,.93,h-.658,h,tint(0x9f9d90,.946+.138*noise(x+3*j+z)),TEX.stone,1,.51);
      }
    }
  }
  const fence=(x,z,a,w,n)=>at(m,x,z,a,()=>{
    if(!m.near)return m.box(0,0,w,.255,deck,deck+1.06,stone);
    m.box(0,0,w,.25,deck+.076,deck+.25,stone);
    m.box(0,0,w,.271,deck+.813,deck+1.024,0xa09e90);
    m.rect(0,0,w,.32,deck+1.08);
    m.box(0,0,w,.367,deck+1,deck+1.079,0xb3ab9b);
    for(let i=0;i<=n;i++){
      const u=w*(i/n-.5);
      m.box(u,0,.308,.3,deck,deck+1.099,0xaaa396);
      m.box(u,0,.371,.372,deck+1.079,deck+1.16,stone);
      m.box(u,0,.394,.359,deck+.756,deck+.822,stone);
      if(i<n)m.box(u+w/n*.5,0,.179,.204,deck+.24,deck+.822,0x998d7b);
    }
  });
  fence(2,10.4,0,20.48,11);
  fence(2,-5.2,0,20.48,11);
  fence(12.22,2.6,90,15.6,9);
  fence(-8.22,5.74,90,9.32,5);
  fence(-8.22,-4.34,90,1.72,1);
  const head=8.14,eave=9.45;
  for(const side of sides) {
    for(const x of [-5.58,-1.86,1.86,5.58])post(m,x,2.86*side,.22,deck,head,brick,true);
    at(m,0,0,side>0?0:180,()=>brackets(m,11.16,2.86,3,head,eave,false));
    at(m,0,0,90*side,()=>brackets(m,5.72,5.58,2,head,eave,false));
  }
  roof(m,14.82,9.37,eave,2.54,{fine:true,color:grey});
  plaque(m,3.56,head+.23,2.28,kwanphokBoard);
  m.box(0,0,11.8,6.4,eave-.62,eave-.4,0xabb9ae);
  m.rect(0,0,14.82,9.37,12.48,head);
  if(m.near)soffit(m,head);

  // The approach ends just west of the last vertex of the mountain path.
  floor(m,-20.48,-5.19,8.36,2.92,-3.6,-.4,stone,stone);
  flags(m,-20.48,-5.19,8.32,2.892,-.4,7,3,22);
  at(m,-8.4,-1.2,90,()=>{
    footstones(m,4.55,-.4,deck,30,.43);
    floor(m,0,14.58,5.1,3.36,-2,-.4,stone,stone);
    flags(m,0,14.58,5.04,3.325,-.4,5,3,8);
    for(const side of sides){
      const u=side*2.32;
      if(!m.near){
        m.beam([u,deck,0],[u,-.4,12.9],.454,stone);
        continue;
      }
      for(let i=0;i<6;i++){
        const z=2.15*i,y=deck-.9*i;
        m.box(u,z+1.075,.43,2.15,-5.2,y-.12,0x67645b,TEX.stone,1,.42);
        m.rect(u+side*.076,z+1.075,.654,2.15,y+1.023);
      }
      for(let i=0;i<=10;i++){
        const z=1.29*i,y=deck-.54*i;
        m.box(u,z,.089,.1,y-.68,y+1,0x546266);
        m.box(u,z,.168,.17,y-.206,y+.09,stone);
      }
      m.beam([u,deck+1,0],[u,.6,12.9],.093,0x516b7b,6);
      m.beam([u,deck+.549,0],[u,.149,12.9],.048,0x6b7d80,4);
      for(let i=0;i<10;i++){
        const a=[u,-.6,i*1.29],b=nudge(a,0,1.29);
        const v=deck-.54*i+.009;
        const p=[u,v,a[2]],q=[u,v-.54,b[2]];
        m.face(nudge(p,-.23,0),nudge(p,.23,0),nudge(q,.23,0),nudge(q,-.23,0),tint(0xb3ab9c,1+.1*noise(i)));
        for(const s of sides)m.face(nudge(p,s*.224,0),nudge(q,s*.224,0),nudge(b,s*.224,0),nudge(a,s*.224,0),stone,TEX.stone);
      }
      at(m,u+.235*side,0,-90*side,()=>{
        for(let j=0;j<5;j++)revet(m,-side*(j+.5)*2.15,0,2.147,-.612,deck-.158-.9*j,9-j,3,3+j);
      });
    }
  });
}

export function kuryongFalls(m) {
  kuryongWall(m);
  pool(m,11.6,10.3,0,8.44,6.8,2);
  gully(m,[[18.143,.046,12.827,4.173],[21.836,.008,13.633,4.345],[24.879,-2.458,11.69,6.041],[28,-4.84,9,8.93],
    [34,-6.7,1,7.1],[41,-8.8,-3,8.3],[44.3,-10.261,-7.036,6.644],[45,-10.932,-10,5.49],
    [47.457,-10.973,-20.713,4.735],[49,-12.4,-23,8.3],
    [56,-15.2,-34,8.3],[67,-18.9,-48,6.82],[77,-24.2,-64,7.85]]);
  pool(m,45,-11.448,-10.98,5.238,6.714,5);
  spray(m,42,-10.84,-9.8,1.8,1.23,8);
  for(const [k,p] of [
    [12,24,8,14,12,27],[26,26,5.4,15,12,22],[30,17,1.3,8,6,13],
    [36.541,7.547,-2.536,4.961,5.013,13],[45,4,-4.75,7,5,10],[56,-4,-4.8,9,8,13],
    [18,-3,2.3,9,6,14],[29,-9,1.51,9,9,17],[29,-18,4.2,9,9,22],
    [31,-27,9.7,13,9,24],[35,-34,6.3,12,12,26],[39,-51,2.1,10,14,29],
    [64,-19,-6.6,11,18,19],[70.96,-35.71,-10.1,8.781,11.233,21],[63,4,-1,9,6,18],
    [43,25,10,12,12,22],[48,15,3.2,11,8,12],[62.146,21.114,5.311,7.865,7.453,17]
  ].entries())boulder(m,...p,k+1,true);
  for(const [k,p]of [[27,-17,2,8],[36,-32,5,7],[29,-24,8.58,6],[58,-22,-8,9],
    [60,-13,-7,6],[61,-7,-5,5],[42,17,8.691,7],[33,24,5.1,9],[55,13,.3,5],
    [50,27,7,11],[60.24,21.869,4.242,8.667],[47,-58,-3,9],[37,-44,1,10]].entries())grove(m,...p,k,k%3===1);
  if(m.near){
    for(const [j,p] of [[80.761,22.816,2.176,10],[88,12,-1,8],[98,5,2.4,9],[97,-4,-.7,9.4],
      [78,-19,-9,10],[80,-17,-6,9],[61,-35,-17,11],[40.483,23.611,6.113,6.277]].entries())grove(m,...p,j+2,j%5===1);
    for(const [i,p] of [[13,19,7.585,2.7],[29,18,4.081,2.6],[24,-12,.8,2.6],[33,-16,3.637,3],
      [37,-31,7.27,4],[57,-18,-9.775,4.116],[86,13,-2.497,2.9],[96,-4,-.9,2.8]].entries())clump(m,...p,i);
  }
  for(const [i,p] of [
    [19.439,26.422,6.991,11.947],[25.239,20.069,4.883,9.886],[23.666,27.42,5.036,9.624],
    [16.712,28.445,7.441,8.766],[11.071,22.376,13.915,11.424],[9.39,30.361,24.116,10.117],
    [31.138,26.419,4.046,11.936],[39.662,27.743,8.339,9.919],[54.878,31.643,1.136,10.483],
    [53.316,23.439,-2.817,8.518],[42.817,18.821,6.917,7.737],[35.213,18.791,-1.127,7.762],
    [27.553,-16.585,3.891,5.837],[35.926,-26.838,7.45,9.624],[30.819,-21.273,5.648,9.41],
    [36.71,-32.983,4.437,8.19],[39.265,-40.869,2.877,9.66],[33.154,-14.584,2.452,7.88],
    [56.544,-21.928,-12.883,8.314],[60.313,-30.31,-7.422,9.442]
  ].entries())stand(m,...p,37+i,i%4===1);
  for(const [i,p] of [
    [80.96,22.461,.491,8.57],[79.89,25.138,4.153,9.83],[77.814,28.241,8.401,8.148],
    [72.877,24.134,.137,8.19],[71.074,25.842,2.89,10.46],[69.425,30.224,7.32,8.457],
    [67.59,24.016,1.843,9.14],[63.341,31.919,5.181,11.134],[59.927,30.447,1.741,9.053]
  ].entries())grove(m,...p,i+71,i%3===1);
  // The tree line continues above the landing and around the open side.
  for(const [i,p] of [
    [90.117,1.13,-1.07,10.175],[91.582,-2.719,-0.72,9.41],[97.516,-0.142,-0.7,9.788],
    [93.317,6.726,-0.11,9.518],[100.727,7.777,4.94,10.437],[95.959,13.069,6.11,10.432],
    [91.379,19.445,5.8,10.916],[91.909,25.178,13.91,11.56],[83.571,23.52,3.67,11.164],
    [85.919,27.782,10.46,11.091],[78.183,23.006,0.82,11.29],[78.854,28.938,8.74,9.948],
    [70.722,29.386,6.8,11.547],[77.874,-11.665,-4.19,9.327],[82.073,-19.072,-5.094,10.248],
    [101.965,-7.753,-0.72,8.334],[106.685,-3.296,-0.72,10.998],[101.904,12.765,11.67,10.698]
  ].entries())stand(m,...p,i+94,i%4===2);
  at(m,79.55,6.08,114.45,()=>kwanphok(m));
}

// Okryu. The deck follows w245656549. The distance between the ends
// is mapped. Cross braces and both abutments are an interpretation of
// crossings seen along the upper trail, not a survey of this span.
function okryuBridge(m) {
  const h=3.6,iron=0x545952;
  floor(m,0,0,3.8,30,h-.55,h,0x8b8373,stone);
  flags(m,0,0,3.43,29.96,h,3,31,14);
  for(const side of sides) {
    const z=side*17.2;
    m.box(0,side*14.49,5.2,1.2,-5,h-.53,stone,TEX.stone,1.2,.56);
    floor(m,0,z,5.24,4.4,-4,h,stone,stone);
    if(m.near){
      flags(m,0,z,5.21,4.37,h,5,4,19);
      at(m,0,side*13.88,side>0?180:0,()=>revet(m,0,0,5.16,-1,h-.633,7,6,16+side));
      for(const sign of sides){
        const v=sign*2.336;
        m.box(v,side*14.69,.529,2.54,-3.15,h-.063,stone,TEX.stone,.77,.41);
        m.box(v,side*14.69,.577,2.587,h-.114,h+.074,granite);
      }
    }
    const x=side*1.82;
    m.box(side*1.34,0,.48,29.43,h-1.1,h-.53,0x968f7e);
    if(!m.near){
      m.box(x,0,.184,30,h,h+1.033,0x948d80);
      continue;
    }
    m.box(x,0,.25,30,h,h+.21,stone);
    m.box(x,0,.159,30,h+.879,h+.997,iron);
    m.box(x,0,.226,30,h+.979,h+1.054,0x8f8975);
    m.rect(x,0,.32,30,h+1.114);
    const bay=29.4/13;
    for(let i=0;i<=13;i++){
      const d=i*bay-14.7;
      const cap=i===0||i===13;
      const w=cap?.337:.194;
      m.box(x,d,w,w,h+.156,h+1.091,cap?granite:0x7a7568);
      m.box(x,d,w+.098,w+.081,h+1.077,h+1.15,0xbdb6a4);
      m.box(x,d,w+.097,w+.088,h+.199,h+.356,stone);
      if(i===13)break;
      const a=[x,h+.268,d+.122],b=[x,h+.268,d+bay-.127];
      m.beam(a,up(b,.609),.087,iron);
      m.beam(nudge(b,.069*side,0),nudge(up(a,.609),.069*side,0),.087,iron);
      m.box(x+.081*side,d+bay*.5,.177,.164,h+.502,h+.641,0x706551);
      m.box(side*1.689,d,.259,.181,h-.745,h-.476,0x645f55);
      if(side===1&&i%2)m.box(0,d,3.545,.293,h-1.129,h-.544,stone);
    }
  }
}

// Stage Rock is a low projecting slab, broad on top and darker beneath.
// Rectangular walking strips join the approach and stay inside the
// inferred outline, clear of the undercut lip.
function stageRock(m) {
  const y=1.44;
  const cap=[
    [13.462,-2.124],[13.902,-5.627],[15.298,-7.156],[16.946,-7.801],
    [20.169,-8.127],[23.211,-7.902],[24.139,-7.603],[25.869,-6.253],
    [26.43,-4.901],[26.288,-2.781],[25.01,-.614],[23.577,.207],
    [21.451,.412],[20.889,1.189],[16.976,1.239],[16.222,.479],[14.61,-.068]
  ].map(([x,z])=>[x,y,z]);
  const n=cap.length,center=[19.412,y,-3.53];
  const rim=(i,d,v,k)=>up(mix(cap[i],center,d),-v*(1+k*noise(i*11)));
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const color=tint(0xd3c8ae,.971+.066*noise(i*6));
    m.tri(cap[i],cap[j],center,color,TEX.dorm,vein);
    if(!m.near){
      rock(m,[cap[i],cap[j],rim(j,.046,9,0),rim(i,.046,9,0)],stone);
      continue;
    }
    const l=rim(i,-.052,.519,.239),r=rim(j,-.052,.519,.239);
    const a=rim(i,.182,1.3,.197),b=rim(j,.182,1.3,.197);
    rock(m,[cap[i],cap[j],r,l],tint(color,.934));
    rock(m,[l,r,b,a],0x76685a);
    rock(m,[a,b,rim(j,.043,9,0),rim(i,.043,9,0)],0x6f5e48);
    const p=(q,d)=>up(mix(mix(cap[i],cap[j],q),center,d),.028);
    m.tri(p(.108,.037),p(.713,.046),p(.691,.082),tint(color,.849));
    if(i%3!==1){
      const f=mix(cap[i],l,.048),g=mix(cap[j],r,.267);
      grain(m,f,g,r,l,tint(color,.779));
      m.tri(p(.345,.211),p(.366,.04),p(.412,.028),0x8e8373);
      m.tri(p(.341,.203),p(.345,.237),p(.213,.496),0x746954);
      m.tri(mix(l,r,.163),mix(l,r,.322),up(mix(l,r,.224),.253),0x655a4b);
    }
  }
  for(const [x0,x1,z0,z1] of [
    [17.224,23.426,-7.57,-6.856],[15.32,25.013,-6.857,-5.265],
    [14.041,25.836,-5.267,-2.248],[14.085,25.342,-2.25,-1.427],
    [14.745,24.433,-1.429,-.274],[16.899,21.108,-.276,.507],[17.217,20.672,.505,1.035]
  ])m.tread((x0+x1)*.5,(z0+z1)*.5,x1-x0,z1-z0,y);
}

// Steel uprights with narrow cable rails. Divide the collision at the
// same posts as the sloping handrail so both ends remain accessible.
function cable(m,a,b,n,step) {
  const dx=b[0]-a[0],dz=b[2]-a[2];
  const point=(i,t)=>up(mix(a,b,i/n),t);
  m.beam(up(a,.969),up(b,.969),.083,0x596263,4);
  if(!m.near)return;
  for(const v of [.367,.637])m.beam(up(a,v),up(b,v),.042,0x767e79,3);
  for(let i=0;i<=n;i++){
    const [u,v,w]=point(i,0);
    const foot=step?step(w):v;
    m.box(u,w,.116,.107,foot-.09,v+.951,0x636863);
    m.box(u,w,.188,.196,foot-.059,foot+.114,0x978f79);
    if(i===n)break;
    const [p,q,r]=point(i+.5,0);
    m.rect(p,r,.128+abs(dx/n),.128+abs(dz/n),q+1.09);
  }
}

function bankTrail(m) {
  floor(m,7.57,17.27,18.2,3.6,-3,3.6,stone,stone);
  flags(m,7.529,17.27,18.051,3.567,3.6,16,3,63);
  floor(m,19,16.52,4.95,5.1,-5,3.6,stone,stone);
  flags(m,19,16.52,4.884,5.012,3.6,4,5,3);
  m.box(19,7.471,3.16,12.955,-4.5,1.311,0x837b69,TEX.stone,1.16,.6);
  at(m,19,13.96,180,()=>footstones(m,3.3,1.44,3.6,12,1.08));
  at(m,7.55,15.47,180,()=>revet(m,0,0,18.118,-.968,3.552,8,24,9));
  at(m,19,13.97,180,()=>revet(m,0,0,4.847,-.397,3.532,7,6,17));
  for(const s of sides){
    const z=17.27+s*1.65,x=19+s*1.647;
    cable(m,[-.92,3.6,z],[16.5,3.6,z],10);
    cable(m,[x,3.6,13.94],[x,1.44,1.184],8,w=>3.6-.18*min(11,Math.floor((13.96-w)/1.08)));
    if(!m.near)continue;
    at(m,19+s*1.619,7.47,-90*s,()=>{
      revet(m,0,0,12.885,-1.45,1.274,5,15,41+s,.89);
      for(let j=0;j<4;j++){
        const t=3.532-.54*j;
        revet(m,s*(j-1.5)*3.239,0,3.214,1.254,t,4-j,4,13*j+s);
      }
    });
  }
  cable(m,[16.599,3.6,15.62],[17.353,3.6,14.086],1);
  cable(m,[16.601,3.6,18.92],[21.284,3.6,18.92],3);
  cable(m,[21.284,3.6,18.808],[21.284,3.6,14.056],3);
}

// The bare south bank is mostly one polished, sloping sheet with pale
// quartz veins. Its lower, wet margin follows the widening pool.
function slide(m) {
  const profile=[
    [-99,10.763,3.172,8.16,6.71],[-91.77,10.043,2.551,9.36,6.12],
    [-85.10,9.624,1.421,9.919,7.64],[-78.04,8.539,1.505,8.175,8.57],
    [-69.49,6.964,.557,8.344,9.78],[-61.14,5.879,-.254,9.548,9.01],
    [-55.28,4.736,-.532,9.71,8.32],[-48.21,3.844,-1.111,10.049,7.732],
    [-42.25,2.949,-1.822,10.98,6.66],[-36.391,.333,-2.071,11.484,5.947],
    [-33.662,-.245,1.575,9.671,5.758],[-29.051,-.204,4.026,8.163,5.873],
    [-23.098,-.203,5.644,6.995,4.688],[-17.985,-.167,6.497,6.189,4.139],
    [-13.185,-.187,5.287,7.542,3.316],[-8.162,-.199,3.967,5.253,2.224]
  ];
  const grid=profile.map(([x,y,z,d,h],i)=>{
    const shoulder=(q,e)=>[x-q*3.08+e*.174*noise(i),y+q*h+e*.155*noise(i*2+1),z+d*q];
    return [[x,-8,z+.746],shoulder(0,0),shoulder(.137,.073),shoulder(.648,.457),
      shoulder(.679,.762),shoulder(1,1),[x-3.14,-6,z+d+1.297]];
  });
  for(let i=1;i<grid.length;i++){
    if(!m.near){
      for(const [a,b]of [[0,1],[1,5],[5,6]])rock(m,[grid[i-1][a],grid[i][a],grid[i][b],grid[i-1][b]],a===1?0x978e83:stone);
      continue;
    }
    for(let j=0;j<6;j++){
      const [a,b,c,d]=[grid[i-1][j],grid[i][j],grid[i][j+1],grid[i-1][j+1]];
      const col=tint([0x625a4f,0x736955,0x8f8879,0x57544d,0xa39c91,0x9b8878][j],1+.114*noise(i+j));
      rock(m,[a,b,c,d],col);
      if(j===0||j>=5)continue;
      const p=(u,v,h)=>up(mix(mix(a,b,u),mix(d,c,u),v),h);
      for(let k=0;k<9;k++){
        const q=(k+.239)/9,w=.014+.036*abs(noise(i-j+k));
        const c1=tint(col,.906+.237*noise(k*5+i));
        const u=p(q,.018,.044),v=p(q+w,.029,.051),w0=p(q+.091,.915,.049);
        m.tri(u,v,w0,c1,TEX.dorm,washed);
      }
      if(j===3||j===1)continue;
      const f=.122+.636*abs(noise(i+j));
      const t=p(f,.193,.077),u=p(f+.074,.611,.068),v=p(f+.02,.991,.058);
      m.tri(t,u,p(f+.016,.226,.077),0x554d46);
      m.tri(u,p(f+.095,.576,.066),v,0x594f43);
      m.tri(v,p(f-.023,.993,.061),p(f-.039,.727,.054),0xcec4af);
      if(i%3===1){
        m.tri(p(.123,0,.057),p(.118,.036,.052),p(.226,.786,.054),0xdad0be);
        m.tri(p(.226,.786,.057),p(.259,.739,.066),p(.079,.971,.051),0xc6b495);
      }
    }
  }
}

// Dipping, broken shelves on the opposite side are rooted below both
// the 10 m terrain and the waterline. Short pines occupy the joints.
function bluff(m) {
  const ridge=[
    [-101,-12,23.72],[-94,-13.82,24.26],[-88,-12.343,27.36],[-81,-13.41,29.425],
    [-76,-9.44,33.42],[-70,-11.18,36.75],[-65,-12.43,34.63],[-59,-12.1,30.74],
    [-53,-12.23,28.44],[-46,-13.04,24.238],[-42,-10.112,23.615],
    [-36,-14.17,19.122],[-30,-14.82,18.69],[-22.45,-15.877,14.89],[-18,-15.48,13.19]
  ];
  const rows=ridge.map(([x,z,t],i)=>{
    const p=(q,s,d)=>[x+q*3.61+d*.52*noise(i),q*(t+3)-3,z-s+.601*noise(i+3)];
    return [p(-.205,0,.725),p(.517,3.405,.721),p(.642,5.324,1),
      p(.782,6.224,.512),p(1,11.843,.626),p(.412,19.112,.88)];
  });
  for(let j=1;j<rows.length;j++){
    if(!m.near){
      for(const [i,t]of [[0,4],[4,5]])rock(m,[rows[j-1][i],rows[j][i],rows[j][t],rows[j-1][t]],0xbfb29e);
      continue;
    }
    for(let i=0;i<5;i++){
      const a=rows[j-1][i],b=rows[j][i],c=rows[j][i+1],d=rows[j-1][i+1];
      const col=tint(i>1?0xcbbeaa:0xab9c89,1+.106*noise(11*j-i));
      rock(m,[a,b,c,d],col);
      if(i===4)continue;
      const p=(u,t,z)=>nudge(mix(mix(a,b,u),mix(d,c,u),t),0,z);
      m.tri(p(.018,.113,.078),p(.043,.162,.096),p(.033,.957,.137),0x716659);
      m.tri(p(.691,.511,.136),p(.214,.28,.089),p(.687,.57,.17),0x716259);
      m.tri(p(.425,.113,.086),p(.218,.318,.18),p(.191,.311,.121),0xe7d6bb);
      const u=p(.031,.81,.226),v=p(.81,.91,.163),w=p(.317,.866,.914);
      m.tri(u,v,w,tint(col,1.04),TEX.dorm,washed);
      m.tri(u,p(.266,.539,.193),w,tint(col,.692),TEX.dorm,washed);
      m.tri(p(.266,.539,.193),v,w,tint(col,.773),TEX.dorm,washed);
    }
  }
  for(let i=1;i<rows.length-1;i++){
    const [x,y,z]=rows[i][i%4===2?4:i%3===0?3:1];
    grove(m,x,z,y-.53,4.92+1.714*noise(8+i),i+167,true);
  }
  m.block([[-100,-28],[-29,-28],[-20,-17],[-100,-15]],36.75);
}

function riverside(m) {
  for(const [i,p]of [
    [-71.847,16.861,10.611,11.37],[-65.465,17.218,10.647,10.747],[-58.563,12.892,9.3,11.247],
    [-50.297,14.221,8.087,12.114],[-44.33,10.52,5.413,7.393],[-39.798,15.185,4.591,10.176],
    [-35.757,13.573,5.07,8.457],[-32.821,15.114,4.497,11.74],[-26.69,12.255,4.102,7.198],
    [-21.971,-19.824,7.47,8.912],[-19.448,-15.281,5.694,8.851],[-25.934,-15.477,6.913,9.234],
    [-35.256,-15.54,5.963,11.255],[-40.168,-13.812,9.828,7.182],[-44.966,-13.465,8.847,8.93],
    [-57.22,-13.684,8.933,7.57],[-67.677,-12.981,12.174,11.36],[-74.592,-13.748,12.115,8.827],
    [-81.112,-12.593,12.568,10.357],[-90.471,-13.17,13.285,11.847],[-90.256,11.412,12.212,10.449]
  ].entries())stand(m,...p,i+102,i%3===0);
  for(const [i,p]of [
    [-21.0,23.0,9.686,10.1],[-27.77,19.72,11.286,12.25],[-31.61,23.36,14.946,8.19],
    [-26.54,26.46,14.946,9.66],[-43.58,23.38,16.016,12.41],[-51.74,25.23,17.876,8.49],
    [-69.95,24.74,18.556,9.24],[-78.18,17.14,10.886,12.49],[-88.37,17.33,11.196,8.84],
    [-94.46,23.53,17.866,8.85],[-103.43,7.44,8.886,12.49],[-110.3,-3.31,11.066,9.23],
    [-101.09,-16.1,15.046,8.49],[-33.86,-24.73,19.11,12.41],[-30.66,-27.27,14.606,9.66],
    [-46.55,-26.4,22.247,8.2],[-56.55,-23.43,30.952,12.25],[-66.66,-27.32,18.596,10.1],
    [-79.86,-27.73,20.386,7.96],[-92.09,-24.04,18.606,12.02],[-11.3,-23.29,3.676,10.53],
    [-8.44,-17.61,2.726,7.8],[-3.46,-24.51,3.286,11.73],[-5.37,-29.64,5.476,10.96],
    [-0.18,-28.81,3.706,7.72],[13.05,-23.26,3.596,11.38],[19.27,-17.83,-1.204,11.35],
    [16.42,-27.65,3.896,7.72],[20.46,-30.5,4.386,10.98],[26.39,-26.59,1.546,11.71],
    [35.22,-27.3,0.066,7.79],[36.0,-22.06,-2.424,10.56],[45.77,-20.73,-3.824,12.01],
    [56.61,-21.3,-4.034,7.95],[62.54,-22.42,-3.834,10.12],[70.58,-20.41,-3.724,12.24],
    [76.74,-22.29,-2.024,8.18],[71.95,9.27,3.386,9.68],[61.18,14.92,6.266,12.4],
    [50.37,15.69,4.976,8.48],[42.46,17.42,5.776,9.26],[35.43,16.52,1.636,12.49],
    [31.3,17.34,2.996,8.82],[28.09,16.16,3.326,8.86],[26.86,24.74,3.386,12.49],
    [24.66,18.21,3.326,9.22],[22.05,22.87,3.356,8.51],[14.25,22.57,3.346,12.42],
    [9.67,21.67,3.326,9.64],[2.86,22.61,3.356,8.21],[7.1,26.08,3.416,12.26],
    [15.1,26.48,3.416,10.08],[21.14,29.96,3.486,7.97],[-0.54,27.35,3.446,12.03],
    [-3.63,34.61,9.926,10.52],[-9.52,23.85,3.576,7.81],[-13.05,19.26,4.946,11.74],
    [-16.13,16.12,5.046,10.94],[-9.62,20.98,3.476,7.72],[-21.46,20.15,8.176,11.39],
    [-24.39,25.35,13.056,11.34],[25.88,12.17,3.026,7.71],[32.3,7.3,-0.024,11.0],
    [41.33,4.94,-3.574,11.7],[51.6,8.03,-1.944,7.79],[58.66,9.0,-0.364,10.58],
    [65.02,5.79,-1.874,12.0],[67.36,-13.29,-4.424,7.94],[60.24,-14.81,-4.794,10.14],
    [48.91,-17.6,-4.504,12.23],[39.77,-14.17,.846,8.17],[28.84,-14.8,2.019,9.7],
    [22.41,-15.13,-3.204,12.4],[18.02,-13.99,-1.434,8.46]
  ].entries())stand(m,...p,183+i,i%4===1);
  if(!m.near)return;
  // Round water-worn stones sit on the ledges between larger fractures.
  for(const [j,[x,z,y,d,n]]of [
    [-10.235,-8.312,.603,3.755,9],[-6.634,-5.42,.669,2.264,6],[4.437,-6.212,.792,2.889,7],
    [11.837,-10.471,.816,2.492,6],[14.348,4.041,1.076,2.081,7],[18.802,-7.816,.244,2.423,5],
    [-30.91,-11.485,.593,5.591,7],[-20.317,-13.554,.81,6.115,11],[-12.621,-12.533,.687,4.344,9],
    [-7.713,-8.449,.519,3.412,8],[-11.33,4.711,.425,2.944,7],[-22.813,6.678,.547,5.712,7],
    [4.37,1.253,.49,3.293,8],[8.212,2.846,.689,3.713,6],[22.41,2.293,.656,1.218,6],
    [40.574,-11.815,-.584,7.252,12],[34.723,-2.611,-.571,5.026,10]
  ].entries()){
    for(let i=0;i<n;i++){
      const k=i+27*j,u=x+d*(2*i/n-1),v=z+1.319*noise(k);
      const radius=.354+.651*abs(noise(k+5)),c=tint(0xcfbfae,.847+.174*noise(k*7));
      const p=[u,y+.438*noise(k+8),v];
      const pt=t=>move(p,radius*cos(t*TAU/7),-.482*radius,radius*.826*sin(t*TAU/7));
      for(let l=0;l<7;l++){
        const a=pt(l),b=pt(l+1);
        m.tri(a,b,p,tint(c,1+.137*sin(l)),TEX.dorm,washed);
        m.face(a,b,up(b,-5.81),up(a,-5.81),tint(c,.757),TEX.dorm,washed);
      }
    }
  }
}

export function okryuValley(m) {
  pool(m,-20,-3.2,0,17.55,11.13,1);
  const track=[[-121.54,10.906,2.027,6.84],[-114,10.72,1.787,8.29],[-106.3,10.561,1.563,10.415],
    [-102,10.438,1.211,11.445],[-97.4,10.337,.368,12.345],[-94,10.24,-1,12.8],[-87,9.64,-2,13],[-79,8.25,-1.9,12],
    [-72,6.93,-3,11.5],[-63,5.91,-4,11.9],[-52,4.03,-3.2,11.5],
    [-45,3.114,-4.6,11.51],[-40,2.674,-4.334,10.831],[-37.282,2.341,-4.243,6.348],
    [-35.918,2.092,-4.184,3.898],[-35.408,1.428,-4.199,3.132],[-34.74,.121,-4.23,4.236],
    [-32.128,.047,-4.204,6.56]];
  gully(m,track,true);
  if(m.near)for(const side of sides) {
    const trickle=track.slice(5).map(([x,y,z,w],i)=>[x,y+.141,z+side*w*(.302+.051*sin(3*i)),.212+.09*noise(i)]);
    stream(m,trickle);
  }
  spray(m,-34.13,.103,-4.234,2.51,1.157,11);
  gully(m,[[-5,.028,-3.07,4.32],[-2.07,.006,-2.748,4.51],[4,-.19,-2.04,5.76],
    [8.97,-.315,-1.883,4.88],[10.64,-.388,-2.416,4.17],[11.86,-.434,-4.11,4.37],
    [13.08,-.469,-6.04,4.157],[14.462,-.492,-7.832,3.573],[15.581,-.523,-9.177,3.374],
    [17.022,-.635,-10.39,3.744],[20.851,-.927,-10.952,4.21],[25.86,-1.218,-10.471,4.851],
    [34.5,-1.742,-7.561,8.71],[47,-2.872,-5.54,8.638],[60,-3.227,-6.112,9.347],
    [67,-3.466,-6.873,8.317],[71,-3.698,-8.373,6.168]]);
  slide(m);
  bluff(m);
  for(const [k,p]of [
    [-86,10.847,13.258,11.62,6.441,18],[-78,-15.764,13.882,16,9.435,22],[-69,14,12.886,11,9.718,15],
    [-61,-15,9.734,10,7.4,14],[-54,13.87,11.037,12,9.624,18],[-49,-13.7,7.377,11,6.869,16],
    [-41,11.42,6.84,9.72,6.614,16],[-35,-14.87,6.313,8.46,7.842,15],[-28,14.321,5.832,10,6.597,14],
    [-23,-17,5.428,8.9,7.449,12],[-17,13.856,4.541,9.7,7.2,13],
    [-13,-16.6,4.12,7.82,5.3,16],[-11,10.67,2.63,6.834,5.719,12],
    [-5,-13.7,2.1,6,4.5,10],[-6,4.7,1.5,4.1,3.3,8],
    [6,-13.7,2.64,5.1,5.2,9],[8,5.1,1.97,5.2,5.8,11],[16,-21,3.36,8,9,11],
    [25,-19.5,2.35,7.4,9.433,14],[34,-17.7,1.64,8,6.5,10],
    [34,6.3,2.46,10,9,12],[51,3.6,1.2,11,6.3,11],[52,-16,.85,10,8,13],
    [61,5,.14,9,7,12],[65,-14,-.23,10,7,13],
    [-2.346,-8.263,1.763,4.36,4.159,9.456],[9.633,-9.924,2.343,4.771,4.673,9.953],
    [3.829,6.311,1.473,4.241,5.345,7.349],[13.937,1.784,1.332,3.74,2.557,8.681],
    [26.34,.933,1.646,4.235,2.947,8.763],
    [12.178,8.327,2.126,4.83,6.052,9.23],[6.100,11.938,3.035,5.978,3.647,9.425],
    [23.844,7.014,1.862,3.409,5.744,8.707],[30.194,10.274,4.433,6.987,6.976,8.348],
    [31.123,-14.619,2.643,4.753,5.137,8.641],[38.574,-14.265,1.478,6.352,5.928,9.047],
    [-106.24,-6.347,15.313,7.632,5.877,9.133],[-98.514,8.251,14.847,7.243,5.132,9.835],
    [-117.143,7.254,13.297,7.577,4.731,8.649],[-8.09,-8.65,1.739,4.722,3.819,8.18],
    [-6.052,-6.514,.917,3.714,2.456,6.691],[4.414,-7.829,2.344,5.359,3.791,8.428],
    [7.694,-6.658,1.343,4.226,2.841,7.489],[10.978,-11.961,2.093,5.271,3.044,8.214],
    [14.797,6.751,1.979,2.677,3.609,7.498],[22.515,11.837,2.779,2.266,3.114,7.541]
  ].entries())boulder(m,...p,k+21,true);
  for(const [k,p] of [[-71,13,10,8],[-57,15,9,10],[-49,-16,9.623,8],[-34,-18,5,7],[-33,11,3,10],
    [-22,14,3,8],[-16,-18,3,6],[-12,-19,4,9],[-9,15,3.3,6],[15,-24,3,10],
    [22,-19,2,6],[33,11,3,11],[42,-14,1,8],[48,7,-.94,7]].entries())grove(m,...p,k,k%4===1);
  for(const [j,p]of [[-59,19,11.7,8],[-55,-21,26.42,11],[-44,21,14,9],[-43,-20,18.213,7],
      [-36,21,13.5,9],[-20,-25,9.1,13],[-14,23,6,12],[11,25,3.34,8],
      [19,28,3.4,9],[28,21,3,8],[33,-22,-1,11]].entries())grove(m,...p,2*j,j%4===0);
  for(const [i,p]of [[-16,10,3,2.8],[-21,11,3.1,3.3],[-41,10,6,3],[-32,-14,4.7,3.1],
      [-18,-15,3.8,2.65],[-9,-17,3.9,2],[9,10,2.561,3],[16,23,3.4,2]].entries())clump(m,...p,i);
  riverside(m);
  at(m,0,0,12.15,()=>okryuBridge(m));
  stageRock(m);
  bankTrail(m);
}

// Hwangnyong, Anbyon. Separate court levels preserve the slope from the
// track beside the lower gate up to the detached building in the northeast.
function terrace(m,x,z,w,d,base,y) {
  m.box(x,z,w,d,base,y-.18,stone,TEX.stone,1.1,.5);
  floor(m,x,z,w+.06,d+.06,y-.18,y,granite,0xc9b890);
  if(!m.near)return;
  for(const side of sides)m.box(x,z+side*(d-.48)/2,w,.42,y,y+.037,granite);
}

function stoneFlight(m,x,z,angle,w,n,run,from,to) {
  at(m,x,z,angle,()=>{
    if(from>0)m.box(0,n*run/2,w+.54,n*run,from-7.1,from-.1,stone,TEX.stone,1.4,.6);
    stair(m,0,0,w,from,to,n,run);
    if(!m.near)return;
    const dy=(to-from)/n;
    for(const side of sides) {
      const u=(w*.5+.145)*side;
      for(let i=0;i<n;i+=2) {
        const step=min(n-i,2),d=run*step,c=(i+step*.5)*run,y=to-dy*i;
        m.box(u,c,.29,d,from-.75,y+.16,stone);
        m.box(u,c,.34,d,y+.16,y+.27,granite);
      }
    }
  });
}

function gate(m,level) {
  const top=level+2.75;
  for(const s of sides){
    const x=s*1.78;
    m.ring(x,0,.56,.56,level,.49,.49,level+.38,granite,8);
    m.disc(x,0,.4,level+.37,level+.55,stone,8);
    post(m,x,0,.32,level+.55,top+.17,brick,true);
    m.box(x,0,.55,2.95,top+.13,top+.43,teal);
    if(m.near)for(const side of sides){
      m.beam([x,top-.77,0],[x,top+.07,side*1.24],.17,cedar);
      m.box(x,side*1.32,.48,.45,top+.01,top+.19,brick);
      m.box(x,side*1.4,.38,.4,top+.17,top+.28,teal);
    }
    at(m,0,0,s*90,()=>brackets(m,2.62,1.84,2,top+.24,top+1.19,false));
  }
  for(const a of [0,180])at(m,0,0,a,()=>brackets(m,3.6,.42,1,top,top+1.2,true));
  m.box(0,0,4.74,3.19,top+.64,top+.88,teal);
  roof(m,6.96,5.5,top+1.24,1.61,{gable:true,fine:true,color:0x625e52});
}

// Garden beds and the prominent dark conifers visible in the archival view.
function garden(m,x,z,w,d,y) {
  m.box(x,z,w,d,y,y+.23,0x756448);
  m.rect(x,z,w,d,y+.71);
  if(!m.near)return;
  for(const s of sides)m.box(x,z+s*d/2,w+.22,.16,y,y+.31,stone);
  for(let j=0;j<3;j++) {
    const v=z+(j-1)*d*.3;
    m.box(x,v,w-.1,d*.24,y+.19,y+.34,0x695033);
    for(let i=0;i<8;i++){
      const u=x+((i+.5)/8-.5)*w;
      const col=[0x64834a,0x637039,0x526a38][(i+j)%3];
      m.ring(u,v,.22,.25,y+.33,.36,.38,y+.61+.13*sin(i+j),col,5,tint(col,1.14));
    }
  }
}

function shrinePath(m) {
  // Three short flights joined by level landings, in one frame. A shared
  // endpoint on each flight avoids a crack or a jump at the switch in grade.
  at(m,30,-6.8,30,()=>{
    const run=.51,w=2.64,count=20,len=run*count;
    let z=-1.2;
    floor(m,0,z/2,w+.36,-z,-1.3,0,stone);
    for(let j=0;j<3;j++){
      const level=(j+1)*3.6;
      stoneFlight(m,0,z-len,0,w,count,run,level-3.6,level);
      for(const side of sides){
        const x=side*1.47;
        m.beam([x,level-2.74,z],[x,level+.86,z-len],.084,cedar,5);
        for(let k=0;k<5;k++){
          const v=z-(k+.5)*len/5,y=level-3.6+(k+.5)*.72;
          m.box(x,v,.125,.125,y-.31,y+.92,cedar);
          m.rect(x,v,.15,len/5,y+.86);
        }
      }
      z-=len;
      const landing=j===2?6.2:4.5;
      floor(m,0,z-landing/2,3.22,landing,level-5.8,level,stone);
      z-=landing;
    }
  });
}

// The encyclopaedia mentions a two-metre stone lion in front of Pogwang
// Hall. Its pose, height and exact position in this court are conjectural.
function stoneLion(m,y) {
  const c=0xb8aa90,shade=0x827964;
  m.box(0,0,1.17,2.2,y,y+.16,stone);
  m.box(0,0,1.08,2.11,y+.16,y+.23,granite);
  m.rect(0,0,1.17,2.2,y+1.28);
  if(!m.near){
    m.ring(0,0,.44,.93,y+.22,.35,.62,y+.84,c,7);
    m.box(0,.57,.58,.58,y+.71,y+1.22,c);
    return;
  }
  const round=(x,z,h,rx,rz,r,col,n=7)=>{
    const pt=(a,b)=>[x+rx*cos(a)*cos(b),y+h+r*sin(b),z+rz*sin(a)*cos(b)];
    for(let i=0;i<n;i++) {
      const a=i*TAU/n,b=(i+1)*TAU/n;
      const p=pt(a,-.47),q=pt(b,-.47),u=pt(b,.64),v=pt(a,.64);
      m.tri(q,p,[x,y+h-r,z],tint(col,.77));
      m.face(p,q,u,v,col);
      m.tri(v,u,[x,y+h+r,z],tint(col,1.08));
    }
  };
  round(0,-.21,.56,.38,.74,.32,c,10);
  round(0,.38,.75,.36,.39,.43,0xa49986,9);
  round(0,.59,.94,.334,.31,.31,c,9);
  round(0,.81,.87,.23,.17,.13,granite);
  round(0,.94,.917,.106,.064,.058,shade,6);
  m.beam([.22,y+.53,-.86],[.38,y+.69,-.67],.093,c,5);
  m.beam([.38,y+.69,-.67],[.18,y+.8,-.39],.098,c,5);
  round(.15,-.37,.806,.108,.14,.108,c);
  for(const s of sides){
    round(s*.29,.43,.51,.13,.16,.29,c);
    round(s*.29,.66,.34,.14,.35,.1,c);
    round(s*.237,-.53,.49,.19,.32,.247,c);
    round(s*.21,.49,1.154,.101,.089,.134,granite);
    round(s*.12,.841,1,.039,.04,.036,shade,5);
    m.beam([.04*s,y+1.04,.886],[.21*s,y+1.09,.767],.055,granite,5);
    for(let i=0;i<4;i++)round(s*(.258+.079*sin(i)),.378,.73+i*.13,.096,.111,.095,c,5);
    for(let i=-1;i<=1;i++)round(s*.288+.065*i,.9,.339,.043,.09,.067,ash,5);
  }
}

function templeGarden(m,y,upper) {
  // Short paths, upper retaining wall and the tree line behind the main roof.
  m.box(-20.5,-35.5,42.7,.81,y-.12,y+1.03,stone,TEX.stone,1.24,.43);
  m.box(-20.5,-35.5,42.92,.94,y+1.03,y+1.16,granite);
  m.rect(-20.5,-35.5,42.92,.94,y+1.16);
  at(m,-15.09,-10.78,9,()=>stoneLion(m,y));
  if(!m.near)return;
  for(const [k,p]of [[-39,-29,y,8.8],[-32,-34,y,9],[-26,-32.9,y,13],[-17,-33,y,10.6],
    [-9,-33,y,12],[-2,-33.8,y,7],[-39,-8,y,11],[8,-15,.45,7.5],[17,-12,-.4,9],
    [25,-13,-.42,7.3],[38,-2,0,9.1],[41.5,29,-7.93,7.1],[23,31,-8,10],[62,-39,3.6,8.7],
    [62,-64,upper,8.2]].entries())thicket(m,...p,k);
  for(const [k,p]of [[-38,-15,y,2.4],[-37,-10,y,1.7],[-35,-25,y,3.1],[-16,-32,y,2],
    [-10,-24,y,2.18],[-8,-22,y,2.3],[-4.3,2,y,1.7],[-28,3,y,1.91],[-25,4,y,1.64],
    [-11,4,y,1.5],[4,6,0,1.6],[9,5,0,1.6],[34,4,0,2],[37,5,0,1.87],
    [13,-8,0,2.36],[25,-12,-.37,2.37],[39,25,-8,2.3],[26,24,-8,2.5]].entries())scrub(m,...p,k);
  for(let j=0;j<9;j++) {
    const x=-19.68-.06*j,z=-.67-1.08*j;
    const p=[x-.92+.21*noise(j),y+.045,z+.44],q=[x+.91+.19*noise(j+6),y+.045,z+.53];
    rock(m,[p,q,nudge(q,-.07,-.96),nudge(p,.11,-.94)],tint(0xddcdae,.95+.048*sin(j)));
  }
}

export function anbyonPohyon(m) {
  const lower=-7.92,high=4.14,upper=10.8;
  terrace(m,6,5,66,26,-7.4,0);
  terrace(m,-20.5,-15,43,42,-2.3,high);
  terrace(m,54,-56,25,28,3.1,upper);
  at(m,36.86,47.69,-9.54,()=>{
    terrace(m,0,-.72,9.93,19.68,-12.2,lower);
    stoneFlight(m,0,-30.8,0,3.72,44,.46,lower,0);
    gate(m,lower);
    for(const s of sides)gardenPine(m,s*3.8,-5.62,lower,7.4+s*1.07,s*41);
  });
  stoneFlight(m,-19.1,6,0,4.18,23,.45,0,high);
  stoneFlight(m,1,-2,-90,3.4,23,.45,0,high);
  shrinePath(m);
  // Pogwang hall and the two lower wings frame the upper west court.
  at(m,-21,-23.27,-4.85,()=>{
    hall(m,15.08,12.72,3,{base:high,steps:5,rise:2.81,shaft:3.03,cap:1.61,
      principal:true,shrine:true,color:0x6a6252,bays:3});
    plaque(m,5.11,high+4.14,2.8,pogwang);
  });
  at(m,-31.5,-12.87,-95.16,()=>hall(m,15.8,7.38,4,{base:high,steps:3,rise:1.88,
    shaft:2.56,cap:1.19,gable:true,color:0x736a5c}));
  at(m,-5.54,-12.74,78.03,()=>hall(m,9.7,5.63,3,{base:high,steps:2,rise:1.64,
    shaft:2.48,cap:1.17,gable:true,color:0x796857}));
  at(m,25.47,4.05,15.67,()=>hall(m,14.13,9.03,3,{steps:4,shaft:2.68,cap:1.25,
    shrine:true,gable:true,rise:2.22,color:0x665f50}));
  at(m,57.08,-62.05,-26.85,()=>hall(m,11,4.98,3,{base:upper,steps:3,rise:1.51,
    shaft:2.4,cap:1.14,gable:true,color:0x666154}));
  for(const p of [[-37,-2.3,high,10,35],[-11.2,2.85,high,12.1,50],[-2,-29,high,7.7,81],
    [13.2,3.2,0,7.14,37],[36.1,9.3,0,8.41,61],[44.5,-60,upper,8.5,31],
    [61.5,-48,upper,6.6,26]])gardenPine(m,...p);
  templeGarden(m,high,upper);
  garden(m,-9,12,8.45,3.97,0);
  garden(m,3.2,11.32,8.3,4.6,0);
  garden(m,-34.8,.77,6.8,2.84,high);
  if(!m.near)return;
  for(const [x,z,w,y]of [[-19.1,1.8,2.52,high],[-21,-11.4,3.2,high],[32.5,14.82,3.48,0]]) {
    for(let j=0;j<4;j++)m.box(x,z+.77*j,w,.72,y,y+.042,granite);
  }
}

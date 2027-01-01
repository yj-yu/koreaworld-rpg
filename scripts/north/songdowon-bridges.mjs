// Songdowon, OSM w506559786 and w506559793. The approach w506559783
// and the short bank w506559780 stay on the ordinary street surface.
// The paired white panels, blue bands and coloured accents are visible
// in the 2019 panorama (Commons 141028424). The wider river crossing
// has less evidence. Two transverse enlargements come from the aerial
// image, with their sections and all construction details estimated.
import { PI, cos, sin, hypot, min, max, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], porcelain=0xe7e9e6, enamel=0x91c7d5, blue=0x438cab;
const metal=0x86999d, grey=0xbdbdb3, shadow=0x65747a, stone=0xaba799;

// Centimetres above the hostel origin sampled at equal distances on the
// worker's finished road profile. Preserve the native 3.7 m surface and
// its grade for pedestrians and vehicles. Refresh if the landings change.
const inlet=[107,124,139,152,159,162,158,150,136,120,102];
const river=[102,134,168,201,235,268,301,332,360,384,403,415,419,417,
  406,389,365,336,302,264,224,182,139,95,51,6];

// Battered masonry below the span and its projecting seat.
function pier(m,x,h,w,d,cap,footprint=d*.88) {
  const corners=(a,b,y)=>[[x-a,y,b],[x+a,y,b],[x+a,y,-b],[x-a,y,-b]];
  const rim=(a,b,color)=>{
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      m.wall(a[i],a[j],b[i],b[j],color,m.near?TEX.stone:0,i%2?4:2,3);
    }
  };
  const foot=corners(w*.46,d*.43,-2.25);
  const stem=corners(w*.49,d*.45,h-1.93);
  const seat=corners(w*.55,d*.53,h-1.34);
  const top=corners(w*.55,d*.53,h-1.09);
  rim(foot,stem,stone);
  rim(stem,seat,0x999890);
  rim(seat,top,cap);
  m.face(...top,grey);
  if(m.near) {
    m.rect(x,0,w,footprint,h-1.05);
    m.box(x,0,w*1.03,d*.903,-1.97,-1.17,0x817e71);
    for(const s of sides)m.box(x,s*d*.32,w*.72,d*.205,h-1.13,h-.76,shadow);
  }
}

// The flared lower pedestal, stepped shoulder, two sky-blue courses
// and narrow peak form a continuous solid panel on each side.
function sail(m,x,h,side) {
  const face=(u,y,r)=>[x+u,h+y,side*r];
  const rise=y=>[-10.36+1.56*y,10.17-1.55*y];
  const profile=[
    [-3.92,-1.55,1.49,blue],
    [-2.67,-1.82,1.79,0x76b6cb],
    [-1.61,-3.61,3.46,porcelain],
    [-1.02,-4.44,4.39,enamel],
    [-.89,-10.45,10.29,enamel],
    [.015,...rise(0),porcelain],
    [.91,...rise(.91),enamel],
    [1.37,...rise(1.37),porcelain],
    [1.86,...rise(1.86),enamel],
    [2.13,...rise(2.13),porcelain],
    [5.34,...rise(5.34),porcelain],
    [6.13,-1.78,.67,porcelain],
    [7.16,-1.51,.55,porcelain],
    [7.22,-.55,.54,porcelain],
    [8.73,-.4,.38]
  ];
  const corners=([y,a,b])=>[face(a,y,2.67),face(b,y,2.67),face(b,y,2.18),face(a,y,2.18)];
  for(let i=1;i<profile.length;i++){
    const a=corners(profile[i-1]),b=corners(profile[i]);
    const color=profile[i-1][3];
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      m.face(a[k],a[j],b[j],b[k],k===2?tint(color,.94):color);
    }
  }
  m.face(...corners(profile.at(-1)),grey);
  if(!m.near)return;
  m.rect(x,side*2.41,20.75,.59,h+2.1,h-.9);
  m.rect(x,side*2.42,11.1,.77,h+5.2,h+2.1);
  m.rect(x-.42,side*2.42,2.66,.74,h+8.74,h+5.2);
  // Enamel spine and a shallow bevel at the crown.
  for(const [base,top,color] of [[-3.8,.034,blue],[.034,7.12,porcelain],[7.12,8.76,0xdedfd9]]){
    const section=y=>{
      const w=y>7?.35:.52;
      return [face(-w,y,2.61),face(w,y,2.61),face(w*.68,y,2.88),face(-w*.68,y,2.88)];
    };
    const a=section(base),b=section(top);
    for(let i=1;i<4;i++){
      const j=(i+1)%4;
      m.face(a[i],a[j],b[j],b[i],i===2?color:tint(color,.91));
    }
    if(top>8)m.face(...b,grey);
  }
  // Fine diagonal seams and fixings lie on the panels. No free cables.
  for(const s of sides){
    for(const end of [3.14,5.76,8.42]) {
      const start=.57*s,dx=end*s-start;
      for(const r of [2.14,2.71]) {
        const p=(t,u)=>face(start+t*dx+u,5.32-5.17*t,r);
        m.face(p(0,-.049),p(0,.049),p(1,.049),p(1,-.049),0xc8d3d3);
        for(const t of [.44,.85]){
          const u=start+t*dx,y=5.32-5.17*t,d=r>2.6?.034:-.034;
          m.face(face(u-.067,y-.093,r+d),face(u+.067,y-.093,r+d),
            face(u+.067,y+.093,r+d),face(u-.067,y+.093,r+d),metal);
        }
      }
    }
  }
  for(const [y,c] of [[4.75,0xc65c32],[3.37,0xe1b23a],[1.97,0x307967]]) {
    for(const r of [2.92,2.135]){
      const d0=r>2.28?.17:-.128;
      const a=face(-.25,y+.43,r),b=face(.29,y+.17,r);
      const d=face(-.24,y-.44,r),e=face(.23,y-.21,r);
      const raised=face(-.025,y,r+d0);
      m.tri(a,b,raised,tint(c,1.19));
      m.tri(b,e,raised,c);
      m.tri(e,d,raised,tint(c,.75));
      m.tri(d,a,raised,tint(c,.87));
      m.beam(face(-.25,y-.44,r-d0*.26),face(-.25,y+.43,r-d0*.26),.092,shadow);
    }
  }
}

// Blue-tipped uprights at the ends of the shorter crossing, visible
// behind the fine balusters in the lakeside photograph.
function fin(m,x,y,s,e) {
  const p=(u,h,v)=>[x+e*u,y+h,s*(2.14+v)];
  const r=[[-.245,.08],[.24,.08],[.235,1.51],[.084,2.04],[-.24,2.27]];
  for(const d of [-.21,.21]){
    for(let i=2;i<r.length;i++)m.tri(p(...r[0],d),p(...r[i-1],d),p(...r[i],d),d>0?enamel:porcelain);
  }
  for(let i=1;i<r.length;i++){
    const a=r[i-1],b=r[i];
    m.face(p(...a,-.21),p(...a,.21),p(...b,.21),p(...b,-.21),i>1?porcelain:blue);
  }
  const a=r.at(-1),b=r[0];
  m.face(p(...a,-.21),p(...a,.21),p(...b,.21),p(...b,-.21),blue);
  if(m.near)m.box(x,s*2.14,.62,.51,y-.14,y+.29,grey);
}
// Lipped cantilever at the edge. The recessed strip just under the
// engine surface also closes the view when alley roads are culled.
function edge(m,a,h,b,t,s,west) {
  const section=(r,y,at)=>[a+(b-a)*at,h+(t-h)*at+y,s*r];
  const course=(r1,h1,r2,h2,c)=>m.face(section(r1,h1,0),section(r1,h1,1),
    section(r2,h2,1),section(r2,h2,0),c);
  const trim=west?enamel:0xbed1d1;
  if(!m.near) {
    course(1.82,-.09,2.26,.144,grey);
    course(2.26,.144,2.26,-.85,trim);
    course(2.26,-.85,1.2,-1.29,shadow);
    course(2.08,1.019,2.08,1.146,porcelain);
    for(const y of [.34,.819])course(2.074,y,2.074,y+.064,metal);
    for(const t of [0,.25,.5,.75]){
      const u=t+.14/(b-a);
      m.face(section(2.025,.1,t),section(2.025,.1,u),section(2.025,1.04,u),section(2.025,1.04,t),grey);
    }
    return;
  }
  course(1.82,-.09,1.88,-.09,metal);
  course(1.88,-.09,1.88,.144,grey);
  course(1.88,.144,2.26,.144,porcelain);
  course(2.26,.144,2.26,-.34,grey);
  course(2.26,-.34,2.26,-.67,trim);
  course(2.26,-.67,2.26,-.85,west?blue:metal);
  course(2.26,-.85,1.2,-1.29,shadow);
  // The emergency road profile is up to .92 m higher if the separate
  // road structures file did not load. Keep the same lateral limit.
  m.rect((a+b)/2,s*2.09,b-a,.368,max(h,t)+(west?1.46:1.32),min(h,t)-.61);
  for(const dy of [.34,.819])course(2.074,dy,2.074,dy+.064,metal);
  m.beam(section(2.08,1.083,0),section(2.08,1.083,1),.126,0xabb7b8);
  // Four-sided main posts and thin angled steel strips between them.
  const bars=18;
  for(let j=0;j<bars;j++){
    const u=j/bars;
    if(j%(bars/2)===0){
      m.beam(section(2.08,.116,u),section(2.08,1.055,u),.137,porcelain);
    }else{
      const q=.021/(b-a);
      m.face(section(2.063,.135,u-q),section(2.096,.135,u+q),
        section(2.096,1.04,u+q),section(2.063,1.04,u-q),j%3?grey:metal);
    }
  }
}

// Low outer shoulders on the long span. The two broad transverse
// features read in plan only. Their elevation is an estimate.
function shoulder(m,x,h,s) {
  const v=(u,y,d)=>[x+u,h+y,s*d];
  const layers=[
    [-1.52,.72,1.05],[-.74,1.48,3.35],[-.31,1.46,3.41],
    [-.04,1.26,3.41],[.21,1.26,3.37],[.88,.76,2.81],[1.18,.72,2.74]
  ];
  const palette=[0x969b94,grey,metal,0xc5c5b8,0xe1e3da,enamel];
  const ring=([y,w,r])=>[v(-w,y,2),v(-w,y,r),v(w,y,r),v(w,y,2)];
  for(let i=1;i<layers.length;i++){
    const a=ring(layers[i-1]),b=ring(layers[i]);
    for(let k=0;k<3;k++)m.face(a[k],a[k+1],b[k+1],b[k],palette[i-1]);
    if(i>3)m.face(a[0],a[3],b[3],b[0],porcelain);
  }
  m.face(...ring(layers.at(-1)),porcelain);
  if(m.near){
    m.rect(x,s*2.61,2.66,1.22,h+1.24,h-.89);
    m.box(x,s*2.51,1.57,.94,h+1.174,h+1.272,grey);
    m.box(x,s*2.51,1.52,.88,h+1.26,h+1.322,porcelain);
  }
}

function crossing(m,x,z,u,v,profile) {
  const len=hypot(u-x,v-z),n=profile.length-1,west=profile===inlet;
  const height=p=>{
    const f=p*n/len,i=min(n-1,Math.floor(f));
    return (profile[i]+(profile[i+1]-profile[i])*(f-i))*.01;
  };
  m.frame(x,z,Math.atan2(v-z,u-x),()=>{
    const step=m.near?1:2;
    for(let i=0;i<n;i+=step){
      const j=min(i+step,n);
      const a=len*i/n,b=len*j/n,h=profile[i]*.01,t=profile[j]*.01;
      m.face([a,h-.09,-1.82],[b,t-.09,-1.82],[b,t-.09,1.82],[a,h-.09,1.82],0x8f8d84);
      for(const s of sides)edge(m,a,h,b,t,s,west);
      m.face([a,h-1.29,-1.2],[b,t-1.29,-1.2],[b,t-1.29,1.2],[a,h-1.29,1.2],shadow);
    }
    for(const e of sides){
      const p=e<0?len:0,h=height(p);
      if(m.near)for(const s of sides){
        m.box(p,s*2.08,.21,.22,h+.065,h+1.19,grey);
        m.box(p,s*2.08,.28,.28,h+1.15,h+1.24,porcelain);
      }
      // Seal off the exposed cantilever at the road joint.
      m.face([p,h-.89,-2.26],[p,h-.89,2.26],[p,h-.096,2.26],[p,h-.096,-2.26],stone);
    }
    if(west){
      const p=len/2,h=height(p);
      pier(m,p,h,4.12,4.05,enamel,5.52);
      for(const s of sides){
        sail(m,p,h,s);
        const q=p+s*11.98;
        pier(m,q,height(q),1.88,3.65,grey);
        for(const e of sides){
          const r=p-e*(p-.51);
          fin(m,r,height(r),s,e);
        }
      }
    }else{
      // Three near piers are already generated by the road worker.
      // Carry their silhouette in the distance, their footprint up close.
      for(const p of [20.3,55.1,89.86]){
        if(m.near)m.block(Array.from({length:8},(_,i)=>{
          const a=(i+.5)*PI/4;
          return [p+1.06*cos(a),1.06*sin(a)];
        }),height(p)-2.48);
        else pier(m,p,height(p),2.13,2.72,grey);
      }
      for(const p of [47.22,89.86])for(const s of sides)shoulder(m,p,height(p),s);
    }
  });
}

// Small paved landing between the bridges. The north coping follows
// r8333612. On the opposite bank leave the grove open to the footpath.
// Keep both strips clear of the existing w506559780 carriageway.
function bank(m) {
  m.frame(186.414,-11.815,Math.atan2(-7.044,19.047),()=>{
    const y=1.004;
    const apron=(a,b,l,r,infill=false)=>{
      // Stop the footing at the inside of the coping.
      const left=l<-3?-.31:l>0?.104:a;
      const right=l<-3?22.2:l>0?20.055:b;
      const back=l<-3?-12.397:l;
      m.tread((left+right)/2,(back+r)/2,right-left,r-back,y);
      m.wall([a,y,r],[b,y,r],[a,y,l],[b,y,l],0xccc8b9,m.near?TEX.paving:0,(b-a)/1.8,(r-l)/1.62);
      for(const z of infill?[r]:[l,r])m.face([a,-1.88,z],[b,-1.88,z],[b,y,z],[a,y,z],stone);
      for(const x of [a,b])m.face([x,-1.88,r],[x,-1.88,l],[x,y,l],[x,y,r],stone);
    };
    apron(-.47,22.35,-12.58,-2.35);
    apron(.06,20.22,1.93,4.46);
    apron(.06,20.22,-2.35,-1.93,true);
    // Thin kerb between the paler paving and the asphalt.
    for(const s of sides)m.box(10.14,s*1.952,20.14,.183,.58,1.042,grey);
    // Recessed connection for views beyond the local road draw distance.
    m.face([0,.946,-1.852],[20.29,.946,-1.852],[20.29,.946,1.852],[0,.946,1.852],0x8f8d84);
    const lip=(x,z,w,d)=>{
      m.rect(x,z,w,d,y+.59);
      m.box(x,z,w,d,-1.94,y+.43,stone,m.near?TEX.stone:0,1.95,.82,grey);
      if(m.near){
        m.box(x,z,w+.066,d+.066,y-.123,y+.033,metal);
        m.box(x,z,w+.105,d+.105,y+.395,y+.565,0xd1cfc1);
      }
    };
    lip(10.94,-12.61,23.21,.38);
    for(const x of [-.52,22.41])lip(x,-7.45,.37,9.72);
    for(const s of sides) {
      const x=s<0?-.12:20.29;
      m.rect(x,3.64,.4,1.67,y+.61);
      m.box(x,3.64,.41,1.67,-1.82,y+.54,grey);
    }
    // The 2019 photograph shows trees obscuring the far landing.
    for(const q of [[3.6,7.95,.89,10.25,3.5],[9.32,8.75,.86,8.46,3.02],
      [14.16,7.23,.88,10.88,3.86],[18.12,9.28,.69,8.41,3.02]])tree(m,...q);
  });
  m.frame(135.293,8.504,Math.atan2(-33.829,75.976),()=>{
    // A low rail is visible behind the two narrow trees on the west.
    const levels=[.19,.35,.64,.81,.86,.94,1.04];
    for(let i=0;i<levels.length-1;i++){
      const x=-24+4*i,y=levels[i],t=levels[i+1];
      const p=(v,k)=>[x+4*v,y+(t-y)*v+k,2.43-.18*(i+v)/6];
      m.rect(x+2,2.43-.18*(i+.5)/6,4,.21,t+1.07);
      if(m.near){
        for(const d of [.24,.93])m.beam(p(0,d),p(1,d),.082,grey);
        for(const v of [0,.5])m.beam(p(v,-.51),p(v,.97),.099,metal);
        for(let j=1;j<14;j++){
          if(j===7)continue;
          const a=j/14-.006,b=j/14+.006;
          m.face(p(a,.21),p(b,.21),p(b,.93),p(a,.93),grey);
        }
      }else m.face(p(0,.79),p(1,.79),p(1,1),p(0,1),grey);
    }
    tree(m,-15.26,4.73,.16,9.41,1.60);
    tree(m,-11.37,5.38,-.063,6.23,1.39);
    tree(m,-3.58,6.97,-.16,5.49,3.57);
  });
}

// Irregular tree crowns. The tall slim trees on the forebank and the
// spreading trees opposite are positioned by their sightlines only.
function tree(m,x,z,y,h,r) {
  const seed=x+z,slender=r<2,wood=0x5b5040;
  const top=[x+.32*cos(seed),y+h*.67,z+.31*sin(seed)];
  m.rect(x,z,.45,.45,y+h*.6);
  m.beam([x,-1.85,z],top,.33,wood,m.near?5:3);
  const n=m.near?7:5;
  const ring=(a,t,k)=>{
    const b=a*2*PI/n+seed,w=r*k*(.941+.121*cos(3*b));
    return [top[0]+w*cos(b),y+h*(t+.063*sin(2*b)),top[2]+w*sin(b)];
  };
  if(m.near)for(let j=0;j<4;j++) {
    const k=j*1.67;
    m.beam([x,y+h*(.36+j*.05),z],ring(k,.64,.78),.127,wood,3);
  }
  m.foliage(()=>{
    const tip=[top[0]+.16,y+h,top[2]-.26],base=[x,y+h*.32,z];
    const green=slender?0x335438:0x456833;
    for(let i=0;i<n;i++) {
      const b=ring(i,.596,1),c=ring(i+1,.596,1);
      const color=tint(green,.88+.047*((i+Math.floor(r))%5));
      if(m.near) {
        const e=ring(i+.5,.445,.74),f=ring(i+1.5,.445,.74);
        m.tri(c,b,e,tint(color,.91));
        m.tri(c,e,f,tint(color,.84));
        m.tri(f,e,base,tint(color,.73));
      }else{
        m.tri(c,b,base,tint(color,.79));
        m.tri(b,c,tip,color);
        continue;
      }
      const p=ring(i+.5,.82,.79),q=ring(i+1.5,.82,.79);
      m.tri(b,c,p,color);
      m.tri(p,c,q,tint(color,1.05));
      m.tri(p,q,tip,tint(color,1.2));
      if(!slender&&i%2===0) {
        const l=ring(i+.52,.63,1.21),u=ring(i+.36,.801,1.034);
        m.tri(c,l,b,color);
        m.tri(c,u,l,tint(color,.93));
        m.tri(l,u,b,color);
        m.tri(b,u,p,tint(color,1.08));
        m.tri(p,u,c,tint(color,1.16));
      }
    }
  });
}

export function waterCrossings(m) {
  bank(m);
  crossing(m,135.293,8.504,186.414,-11.815,inlet);
  crossing(m,205.461,-18.859,341.307,-69.134,river);
}

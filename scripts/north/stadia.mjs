// Two very different bowls. The mapped outlines include the roof and the
// western pavilion. The retaining walls below them follow the athletics oval.
// Axes, outlines and circulation use OSM r2456022, r8777937, w184410025,
// r2108737, w940583792, w940583793 and w231089889. Heights are estimates.
// See Commons 99356539, 141043241, 9014753, 90568201, 47776285, 64353195,
// 31723071, 21252477 and 99541497. The 2018 photograph and Sentinel-2
// views from 2025 and 2026 take precedence over earlier views of the island.
import { PI, TAU, TEX, sin, cos, abs, min, max, round, hypot, mix, tint } from './model-kit.mjs';
import { pictures } from './stations.mjs';

const signs=[-1,1],white=0xebe8de,stone=0xccc9bf,pale=0xe2ded0,ash=0xaaa598;
const dark=0x3c4141,slate=0x555759,sill=0x898679,chromium=0xc2bfaf,light=0xfff2d4;
const mulberry=0x8a4543,putty=0xc09c83,window=0x47545c,soot=0x222932,bronze=0x816749;
const lerp=(a,b,t)=>a+(b-a)*t, height=([x,z],h)=>[x,h,z];
const floor=([x,,z])=>[x,z],yaw=([x,z],[u,v])=>Math.atan2(v-z,u-x);
const dist=([x,z],[u,v])=>hypot(u-x,v-z);
const texel=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[texel(x,y+h),texel(x+w,y+h),texel(x+w,y),texel(x,y)];
const amber=patch(103.3,184.64,42.41,61),wash=patch(151,184.45,25.37,32.4),sun=patch(132,4,52,51),flower=patch(190,4,37,36.6);
const luminous=[[.403,.26],[.456,.26],[.456,.74],[.403,.74]];

function front(m,x,z,w,y,t,c,tex=0,uv) {
  const l=x-w*.5,h=x+w*.5;
  m.face([l,y,z],[h,y,z],[h,t,z],[l,t,z],c,tex,uv);
}
function lit(m,x,z,w,y,t,c=light) {
  front(m,x,z,w,y,t,c,TEX.flame,luminous);
}
function level(m,x,z,w,d,y,c,tex=0,size=1) {
  const a=x-w*.5,b=x+w*.5,u=z+d*.5,v=z-d*.5;
  m.wall([a,y,u],[b,y,u],[a,y,v],[b,y,v],c,tex,w/size,d/size);
}
function wall(m,a,b,y,t,c,tex=0,n=1,r=1) {
  m.wall(height(a,y),height(b,y),height(a,t),height(b,t),c,tex,n,r);
}
function axial(m,a,b,fn) {
  const [x,z]=mix(a,b,.5);
  m.frame(x,z,yaw(a,b),()=>fn(dist(a,b)));
}
function dot(m,x,z,y,r,c,n=12) {
  const p=i=>[x+r*cos(TAU*i/n),y+r*sin(TAU*i/n),z];
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i),p(i+1),c);
}
// Uncapped square stock, embedded in the slabs above and below.
function pier(m,x,z,w,d,y,t,c) {
  const a=x-w*.5,b=x+w*.5,u=z+d*.5,v=z-d*.5;
  const ring=[[a,u],[b,u],[b,v],[a,v]];
  for(let i=0;i<4;i++)wall(m,ring[i],ring[(i+1)%4],y,t,i? tint(c,i===2?.78:.91):c);
}

// A west pavilion, a bowed east rim and two unequal ends. Coordinates
// at the arc stations run from west to east. Endpoints are shared by the
// straights. Each section has three control lines, from field to eave.
const ends=[
  [
    [[-99,-44],[-95.3,-65.3],[-88.4,-81.9],[-76.9,-99],[-63.5,-112.1],[-47.6,-122.6],[-28.9,-130.3],[-10.2,-134],[10.3,-134],[28.4,-130.4],[45.5,-123.5],[61.9,-112.8],[76.3,-99.8],[87,-88.4],[97,-75.6],[103,-60.8],[107.5,-44.7]],
    [[-99,44],[-95.5,62.7],[-87.2,81.7],[-73.7,97.2],[-59,110.1],[-44.2,120.5],[-30.2,128.8],[-8.1,133],[12.9,132],[33.7,129.2],[51.9,121],[65.2,112.2],[82.8,96.8],[91.9,87.3],[99.1,79],[104.6,65.4],[107.5,49.5]],
  ],[
    [[-78.4,-38.8],[-77.2,-54],[-70.1,-72.6],[-63.3,-84],[-56.4,-92.5],[-48,-99.4],[-36.7,-107],[-24.7,-112.4],[-11.3,-114.9],[6,-115.6],[22.6,-116.3],[35.1,-114],[49.3,-108.3],[62.6,-100.1],[74,-90.4],[82.8,-79.8],[91.8,-58.6]],
    [[-78.4,39.3],[-76,59.1],[-73.2,69.8],[-66.8,80.2],[-57.5,92.5],[-45.8,102.4],[-34.2,108.3],[-20.3,113.4],[-4.5,114.8],[12.7,115.9],[30.6,113.7],[49.9,107.7],[59.8,101.9],[70.2,92.4],[79.7,80],[86.9,66.4],[91.8,43]],
  ],
];
function stations(island,side,t) {
  const set=ends[+island], j=side===1?0:16;
  const x0=island?7:3.5,px=x0+(side===1?-1:1)*(island?51.8:53.7);
  if(side<2){
    const out=mix(set[0][j],set[1][j],t);
    const swell=4*t*(1-t);
    if(!island&&!side)out[0]+=3.6*swell;
    const lip=side===1?[island?-52:-57,island?lerp(-42,38,t):lerp(-39,42,t)]:
      [island?65.4:68.4+6.5*swell,island?lerp(-46.2,45.8,t):lerp(-42,49,t)];
    return {out,lip,seat:[px,(island?39:44)*(2*t-1)]};
  }
  const i=min(15,Math.floor(16*t)),rows=set[side-2],zSign=side===3?1:-1;
  const out=mix(rows[i],rows[i+1],16*t-i);
  const {lip:l}=stations(island,1,side-2),{lip:r}=stations(island,0,side-2);
  const h=sin(PI*t),a=(1-cos(PI*t))*.5;
  const lip=[lerp(l[0],r[0],a),lerp(l[1],r[1],a)+zSign*h*(island?49.9:57.6)];
  const seat=[x0-(island?51.8:53.7)*cos(PI*t),zSign*((island?39:44)+h*(island?46.7:46.5))];
  return {out,lip,seat};
}
const radial=(a,u)=>mix(a.seat,a.out,u);
function band(m,a,b,r,u,y,t,c) {
  m.face(height(radial(a,r),y),height(radial(b,r),y),height(radial(b,u),t),height(radial(a,u),t),c);
}

function cover(m,a,b,i,side,island) {
  const ty=p=>island?17.2+4.5*max(0,1-abs(p.out[1])/91):21.84;
  const edge=(p,r,h)=>height(mix(p.out,p.lip,r),ty(p)+h);
  const strip=(r,u,h,t,c)=>m.face(edge(a,r,h),edge(b,r,h),edge(b,u,t),edge(a,u,t),c);
  // The island canopy was green in 2012. Both recent colour scenes show
  // a much stronger red ring. The arcs also dip relative to the straights.
  const top=island?0xc6413a:0xd5d2c2;
  strip(0,1,.04,.9,tint(top,m.near?[1,.965,.983,.944][i%4]:1));
  strip(0,0,-.72,.04,island?stone:0xd4bba1);
  strip(1,1,-.06,.9,island?ash:pale);
  strip(0,1,-.72,-.06,island?0x565656:0x625856);
  if(!m.near) {
    if(side!==1){
      strip(.015,.015,-2.36,-.72,slate);
      strip(.01,.01,-2.98,-2.29,island?stone:putty);
    }
    return;
  }
  strip(0,.04,.11,.145,island?0x863934:0xa29a83);
  strip(.964,1,.936,.973,island?0x964338:0xded8c9);
  const gap=.086/dist(a.out,b.out);
  const q=mix(edge(a,0,.148),edge(b,0,.148),gap),r=mix(edge(a,1,1),edge(b,1,1),gap);
  m.face(edge(a,0,.148),q,r,edge(a,1,1),island?0xe37a60:0xf4f1df);
  if(side!==2||i!==0)m.beam(edge(a,.06,-.92),edge(a,.991,-.25),.38,island?0x9c9489:0x8c8275);
  if(side===1)return;
  strip(.015,.015,-2.33,-.75,soot);
  strip(.011,.011,-2.94,-2.32,island?stone:putty);
  strip(.013,.128,-2.94,-3.15,sill);
  const n=island?2:1;
  for(let k=0;k<n;k++){
    const l=k/n,u=l+(island?.152:.214);
    const p=(v,h)=>mix(edge(a,0,h),edge(b,0,h),v);
    m.face(p(l,-2.42),p(u,-2.42),p(u,-.61),p(l,-.61),island?white:0xaf8b72);
  }
}

// Blue lower banks, red upper banks and the narrow horizontal white
// stripe can be distinguished even under the overhang in Commons 64353195.
function terraces(m,a,b,i,side,island,tunnel) {
  const near=m.near,n=island?15:28,low=island?1.98:3.08,rise=island?10.9:13.2;
  const apron=island?.7:.792,edge=island?.94:.844;
  const d=t=>apron*t, h=t=>low+rise*t;
  const back=side===1&&!island, top=back?20:island?14.3:18.4;
  if(!tunnel) {
    band(m,a,b,0,0,-1,low,stone);
    // Include the projecting lintels over the island doorways.
    const face=edge+(island?.014:.002);
    m.block([a.seat,b.seat,radial(b,face),radial(a,face)],top);
    if(near){
      wall(m,radial(a,-.0017),radial(b,-.0017),.12,low-.54,island?0x9c8f82:0xc4c9c7,TEX.paving,5,2);
      if(!island){
        band(m,a,b,-.008,-.008,low-.34,low,white);
        if(side!==2||i!==0)m.beam(height(a.seat,.26),height(a.seat,low-.22),.28,sill);
      }
    }
  }
  const step=tunnel?8:0;
  const shade=t=>{
    if(island)return t>.91?0x978476:t>.43?0xb08e7d:0xc3ac97;
    if(back&&i>4&&i<9&&t>.2)return t>.87?0xeee2cc:0xb8223c;
    if(t>.957||t>.271&&t<.334)return 0xe5dad0;
    return t<.3?0x444878:0xb52f43;
  };
  if(!near){
    const steps=island?[0,1]:tunnel?[8/28,.33,1]:[0,.28,.33,1];
    for(let j=1;j<steps.length;j++){
      const l=steps[j-1],r=steps[j];
      band(m,a,b,d(l),d(r),h(l),h(r),shade((l+r)*.5));
    }
  }else{
    for(let j=step;j<n;j++){
      const l=j/n,r=(j+1)/n,col=shade((l+r)*.5);
      band(m,a,b,d(l),d(r),h(l),h(l),tint(col,j%2?.98:1.07));
      band(m,a,b,d(r),d(r),h(l),h(r),tint(col,.74));
    }
    if(!tunnel&&i%2===0){
      const p=(t,f)=>height(mix(radial(a,d(t)),radial(b,d(t)),f),h(t)+.04);
      const gap=min(.31,1.54/dist(a.seat,b.seat));
      m.face(p(0,0),p(0,gap),p(1,gap),p(1,0),island?0xb2a69b:0xcbbbaa);
      if(!island) {
        const c=mix(p(.33,0),p(.33,gap),.5),ang=yaw(a.seat,b.seat);
        m.frame(c[0],c[2],ang,()=>{
          m.box(0,0,2.28,1.52,c[1]-.2,c[1]+2.18,sill);
          for(const s of signs)front(m,0,s*.79,1.87,c[1]-.04,c[1]+1.94,soot);
          m.box(0,0,2.58,1.93,c[1]+1.96,c[1]+2.27,white);
        });
      }
    }
  }
  band(m,a,b,apron,edge,h(1),h(1),sill);
  band(m,a,b,edge,edge,h(1),top,slate);
  if(tunnel) {
    // Adjacent first rows stop at the opening. The upper bank continues
    // over the passage without a solid invisible wall at pitch level.
    const r=d(8/n),y=h(8/n);
    band(m,a,b,r,r,5.24,y,stone);
    for(const s of [a,b])m.face(height(s.seat,low),height(s.seat,5.24),
      height(radial(s,r),5.24),height(radial(s,r),y),ash);
  }
}

// Upper ventilation bands, dark recessed windows and the ring of piers.
// Each bay also has a back at eye level, with a passable outer arcade.
function exterior(m,a,b,i,island,side) {
  const y=island?5.24:4.72,corner=island&&side===0;
  const h=island?11.47:13.87,cap=island?14.2:18.5,r=island?.94:.844;
  const s=island?.977:.958,iron=island?stone:mulberry;
  const u=radial(a,r),v=radial(b,r);
  wall(m,u,v,-1,h,corner?0x88837a:stone,m.near?TEX.paving:0,4,7);
  wall(m,radial(a,r+.0018),radial(b,r+.0018),h,cap,dark);
  band(m,a,b,s-.018,s-.018,h-.7,h+.09,island?pale:putty);
  band(m,a,b,r,s-.018,h-.7,h-.7,island?sill:ash);
  if(!m.near){
    const e=side>=2?.162:.154;
    wall(m,radial(a,s),mix(radial(a,s),radial(b,s),e),-1,cap,iron);
    wall(m,mix(u,v,.196),mix(u,v,.786),island?6.19:3.68,h-1.85,window);
    return;
  }
  const t=radial(a,s),w=dist(u,v),f=yaw(u,v);
  axial(m,u,v,d=>{
    // axial +Z may point inward on the north and west boundaries.
    const sideSign=side===0||side===2?-1:1;
    const draw=()=>{
      const gate=(i+(corner?1:0))%5===0;
      const color=island?ash:putty;
      front(m,0,.054,d*.926,.59,y-.54,corner?window:dark,island?TEX.panel:TEX.glass,
        [[0,0],[.375,0],[.375,.125],[0,.125]]);
      front(m,0,.08,d,.11,.62,color);
      front(m,0,.08,d,y-.53,y+.25,color);
      if(island){
        // Boxed upper openings within the repeated square frame. The
        // occasional taller entrance has four short chamfers at its head.
        const half=d*.335;
        front(m,0,.114,d*.877,y+.24,h-.64,stone);
        front(m,0,.147,d*.85,h-.892,h-.641,pale);
        for(const s of signs)pier(m,s*d*.413,.145,.267,.178,y+.121,h-.603,pale);
        if(gate) {
          front(m,0,.201,d*.692,y+.06,h-1.26,sill);
          front(m,0,.231,d*.607,y+.082,h-1.479,slate);
          front(m,0,.26,.128,y+.079,h-1.479,ash);
          const t=h-1.206;
          for(const s of signs) {
            const n=4,p=(i,r)=>[s*(half-.52+r*cos(PI*i/(2*n))),t-.52+r*sin(PI*i/(2*n)),.313];
            for(let j=0;j<n;j++)m.face(p(j,.396),p(j,.579),p(j+1,.579),p(j+1,.396),white);
            front(m,s*(half-.023),.318,.167,y+.169,t-.49,white);
          }
          front(m,0,.322,2*half-.97,t-.121,t+.071,white);
        }else{
          const w=d*.481;
          front(m,0,.186,w,y+.69,h-2.646,window);
          front(m,0,.209,w,h-2.243,h-1.379,dark);
          front(m,0,.23,.149,y+.69,h-2.672,chromium);
          m.box(0,.18,w+.307,.317,y+.48,y+.717,pale);
        }
      }else{
        front(m,0,.062,d*.932,y+.28,h-.78,0xbab9b1,TEX.panel,[[0,0],[.375,0],[.375,.25],[0,.25]]);
        front(m,0,.105,d*.974,h-3.47,h-.78,0xb8a592);
        front(m,0,.14,d*.938,h-2.98,h-2.613,0x71685b);
        if(gate){
          front(m,0,.153,d*.72,.43,4.37,window);
          front(m,0,.191,d*.681,.48,4.08,0x718284,TEX.glass,[[0,0],[.25,0],[.25,.22],[0,.22]]);
          for(const sign of signs)pier(m,sign*d*.362,.16,.23,.31,.43,4.22,white);
          m.box(0,.45,d*.81,1.06,4.16,4.47,pale);
        }
      }
      for(const k of signs)front(m,k*d*.246,.104,.11,.6,y-.46,chromium);
    };
    if(sideSign===1)draw();else m.frame(0,0,PI,draw);
  });
  if(!island) {
    band(m,a,b,r+.01,s+.004,13.96,13.96,ash);
    band(m,a,b,r+.011,r+.011,14.3,17.69,dark);
    if(side!==0)band(m,a,b,s+.001,s+.001,4.51,5.05,mulberry);
  }else {
    const peak=p=>13.9+4.1*max(0,1-abs(p.out[1])/91);
    const shell=(q,y)=>height(radial(q,s+.001),peak(q)+y);
    const n=corner?5:2;
    for(let j=0;j<n;j++){
      const l=corner?-4.3+j*.96:-2.19+j*2.13;
      m.face(shell(a,l),shell(b,l),shell(b,l+.36),shell(a,l+.36),pale);
    }
    m.beam(height(t,peak(a)-.32),height(a.out,peak(a)+2.4),.36,pale);
  }
  const pw=min(1.14,w*.21),depth=island?.74:1.1;
  m.frame(...t,f,()=>{
    pier(m,0,0,pw,depth,-1,island?13.88:18.99,iron);
    m.rect(0,0,pw,depth,island?14:19);
    if(!island) {
      m.box(0,0,pw+.25,depth+.24,-.48,1.06,sill);
      m.box(0,0,pw+.39,depth+.37,17.54,18.23,putty);
    }
  });
}
function stadium(m,island) {
  for(const side of [0,1,2,3]){
    const n=side>=2?(m.near?32:16):side===1?14:island?18:14;
    const section=i=>stations(island,side,i/n);
    for(let i=0;i<n;i++){
      const a=section(i),b=section(i+1),gate=!island&&side===1&&(i===2||i===11);
      cover(m,a,b,i,side,island);
      terraces(m,a,b,i,side,island,gate);
      if(side!==1)exterior(m,a,b,i,island,side);
    }
  }
}

// The running surface within r8777937 stops clear of both western gates.
// The island retains its graded earth. A synthetic pitch and the former
// floodlight gantries would describe the earlier photographs instead.
function ground(m,island) {
  const near=m.near;
  m.frame(island?7:3.5,island?0:.22,0,()=>{
    const radius=island?45.21:49.01,base=island?38.8:44,arc=island?37.4:42.6;
    const n=near?28:12,lanes=near&&!island?8:1;
    level(m,0,0,112,island?173:186,.023,island?0xc1ac8f:0x598151);
    for(const sign of signs){
      const segment=(l,r,y,c)=>{
        const pos=(i,u)=>[cos(i*PI/n)*(radius+u),y,sign*(base+sin(i*PI/n)*(arc+u))];
        for(let i=0;i<n;i++)m.face(pos(i,l),pos(i+1,l),pos(i+1,r),pos(i,r),c);
        level(m,sign*(radius+(l+r)/2),0,r-l,2*base,y,c);
      };
      if(island)segment(-7.6,0,.048,0xa59073);
      else{
        for(let j=0;j<lanes;j++)segment(-9.76+9.76*j/lanes,-9.76+9.76*(j+1)/lanes,.052,j%2?0xbf5b50:0xc96250);
        if(near)for(let j=0;j<=8;j++)segment(-9.821+1.22*j,-9.709+1.22*j,.081,0xe9b3a0);
      }
    }
    if(island){
      if(!near)level(m,-2.39,1,58.41,85.3,.06,0xb9a386);
      if(near){
        // Faint cuts in the graded centre, without fresh sports markings.
        for(let i=0;i<11;i++){
          const d=42+21*(1+sin(1.83*i));
          level(m,-29+5.31*i,7*cos(i),5.31,d,.053,[0xbda384,0xb6a183,0xb9a386,0xbaa487][i%4]);
        }
        for(const s of signs){
          level(m,s*33.15,4,1.9,96.46,.058,0xcaba9c);
          level(m,0,s*55.3,40,.94,.055,0x99886d);
        }
      }
      return;
    }
    const line=0xede9da,w=34,d=52.5;
    const curve=(x,z,r,a,b,n)=>{
      const p=(i,h)=>[x+(r+h)*cos(lerp(a,b,i/n)),.111,z+(r+h)*sin(lerp(a,b,i/n))];
      for(let i=0;i<n;i++)m.face(p(i,-.074),p(i+1,-.074),p(i+1,.074),p(i,.074),line);
    };
    const point=(x,z)=>{
      for(let i=0;i<8;i++){
        const p=k=>[x+.156*cos(TAU*k/8),.133,z+.156*sin(TAU*k/8)];
        m.tri([x,.133,z],p(i),p(i+1),line);
      }
    };
    for(let i=0;i<16;i++)level(m,0,105*(i-7.5)/16,69.5,105/16,.079,i%2?0x568346:0x598747);
    for(const z of [0,d,-d])level(m,0,z,w*2,.16,.111,line);
    curve(0,0,9.15,0,TAU,near?46:18);
    if(near)point(0,0);
    for(const s of signs){
      level(m,s*w,0,.153,2*d,.114,line);
      for(const [a,b] of [[20.16,16.5],[9.16,5.5]]){
        level(m,0,s*(d-b),2*a,.141,.108,line);
        for(const k of signs)level(m,k*a,s*(d-b*.5),.142,b,.108,line);
      }
      curve(0,s*(d-11),9.15,-s*PI/2-.922,-s*PI/2+.922,near?16:6);
      if(!near)continue;
      point(0,s*(d-11));
      for(const k of signs){
        const x=k*3.66,z=s*d;
        m.box(x,z,.142,.142,.062,2.593,white);
        m.rect(x,z,.2,.2,2.647);
        m.beam([x,2.527,z],[x,.107,z+2.13*s],.084,chromium);
        m.beam([x,2.531,z],[x,2.01,z+.901*s],.093,chromium);
        curve(k*w,z,1,PI*(k+1)/2,PI*(k+1)/2+s*k*PI/2,5);
        m.box(k*w,z,.072,.072,.032,1.61,white);
        m.tri([k*w,1.57,z],[k*(w+.39),1.44,z+.21*s],[k*w,1.25,z],0xb53432);
      }
      m.box(0,s*d,7.46,.15,2.534,2.671,white);
      // Open netting is made from strips. The angled envelope is treated
      // as a single obstruction so a camera never cuts through the back.
      m.rect(0,s*(d+1.255),7.34,1.9,2.53);
      for(let i=0;i<24;i++){
        const x=(i/23-.5)*7.31;
        m.face([x-.018,.12,s*(d+2.125)],[x+.018,.12,s*(d+2.125)],
          [x+.018,2.52,s*d],[x-.018,2.52,s*d],stone);
      }
      for(let i=0;i<10;i++){
        const z=s*(d+.01+.215*i),y=2.497-.243*i;
        front(m,0,z,7.32,y-.021,y+.021,stone);
      }
    }
  });
}

// Hand-built coloured stone pictures. The proportions and colours are
// based on the two vertical panels. All figures are anonymous studies.
function mosaic(m,k) {
  const z=107.79,rose=0xbd4235,plum=0x6b3341,skin=0xe6af85,shade=0xbf7656;
  const paint=(d,c,...p)=>{
    const map=([x,y])=>[x,y,z+d*.022];
    if(p.length===4)m.face(...p.map(map),c);
    else m.tri(...p.map(map),c);
  };
  const stroke=(d,c,a,b,w,t=w)=>{
    const u=(a[1]-b[1])/dist(a,b)*.5,v=(b[0]-a[0])/dist(a,b)*.5;
    const edge=(p,s)=>[p[0]+u*s,p[1]+v*s];
    paint(d,c,edge(a,w),edge(a,-w),edge(b,-t),edge(b,t));
  };
  front(m,0,z,4.83,6.29,17.73,k>0?0x94bcc8:0x81a5ba);
  front(m,0,z+.021,4.83,6.29,7.4,0x78945b);
  front(m,0,z+.033,4.82,6.3,6.54,0x495c45);
  paint(2,0x5f847f,[-2.4,7.31],[-1.65,8.28],[1,7.98],[2.4,7.32]);
  const face=(x,y,r)=>{
    dot(m,x,z+.246,y,r,skin,8);
    paint(12,0x303235,[x-r,y-.09],[x-r*1.1,y+r*.6],[x,y+1.23*r],[x+r*.97,y+.62*r]);
    paint(12,shade,[x+r*.56,y+.39*r],[x+r*.94,y+.46*r],[x+r*.5,y-.79*r]);
    stroke(10,shade,[x,y-.04],[x,y-r*1.25],r*.76,r*.96);
  };
  if(k===1){
    // Runner and torch, with a small crowd at the foot of the panel.
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.596,y=8.05+.36*sin(i*2.6);
      dot(m,x,z+.07,y,.146,bronze,6);
      stroke(3,i%2?stone:0x425973,[x+.072,y-.23],[x,7.25],.28,.14);
      stroke(3,i%2?pale:0x583747,[x,y-.31],[x+.247,y+.22],.079);
    }
    paint(2,0xdee0d3,[-2.38,9.92],[-1.5,11.3],[1.72,9.07],[2.39,8.37]);
    stroke(4,shade,[.11,10.47],[1.08,9.58],.66,.4);
    stroke(5,skin,[1.1,9.76],[1.48,10.55],.4,.25);
    stroke(6,white,[1.39,10.53],[1.84,10.3],.3,.18);
    stroke(5,skin,[-.15,10.59],[-.57,8.82],.64,.39);
    stroke(6,skin,[-.57,8.95],[-.78,7.03],.43,.27);
    stroke(7,pale,[-.74,7.88],[-.78,6.99],.36,.26);
    stroke(8,white,[-.69,6.82],[-1.34,6.77],.37,.19);
    paint(6,rose,[-.49,11.15],[.5,11.19],[.73,13.35],[-.57,13.48]);
    paint(7,plum,[.48,11.21],[.21,11.24],[.64,13.27]);
    paint(8,pale,[-.52,11.42],[.51,11.45],[.93,10.33],[-.73,10.11]);
    stroke(6,skin,[-.43,13.21],[-1.05,14.47],.4,.25);
    stroke(7,skin,[-1.05,14.39],[-1.31,15.22],.23,.22);
    stroke(6,skin,[.5,13.14],[1.1,12.22],.37,.26);
    stroke(7,shade,[1.03,12.17],[1.38,13.06],.26,.23);
    stroke(8,dark,[-1.45,14.87],[-1.33,16.41],.14,.34);
    paint(9,rose,[-1.61,16.21],[-1.8,17.36],[-1.27,16.86],[-1.08,16.23]);
    paint(10,0xf5bc58,[-1.63,16.16],[-1.49,16.89],[-1.21,16.21]);
    paint(3,0x607c88,[-1.18,16.25],[-.99,17.07],[1.74,16.98],[.24,16.73]);
    face(.12,13.89,.415);
  }else{
    paint(3,rose,[-2.36,14.11],[-2.36,17.48],[.11,17.15],[.11,14.4]);
    paint(3,0x9c3d3c,[.11,14.4],[.11,17.15],[2.36,17.58],[2.36,14.87]);
    stroke(3,white,[-2.36,14.08],[2.36,14.71],.27);
    stroke(3,0x334975,[-2.36,13.78],[2.36,14.41],.28);
    dot(m,-.88,z+.108,16.03,.76,pale,12);
    for(const side of signs){
      const c=side<0?0x357866:0x304b79,x=side*.66,h=side<0?12.27:12.76;
      for(const s of signs){
        stroke(5,c,[x+.26*s,10.52],[x+.35*s,7.13],.52,.31);
        stroke(6,dark,[x+.3*s,7.04],[x+.55*s,6.92],.38,.28);
      }
      paint(7,c,[x-.53,10.19],[x+.57,10.14],[x+.63,h],[x-.53,h]);
      paint(8,white,[x-.27,h],[x+.24,h],[x,h-.74]);
      stroke(9,c,[x+.51*side,h-.15],[x+.76*side,h-1.71],.32);
      stroke(8,c,[x-.34*side,h-.17],[x-.73*side,h+.74],.4,.28);
      dot(m,x-.73*side,z+.203,h+.77,.171,skin,6);
      face(x,h+.5,.36);
    }
    for(let i=0;i<8;i++)dot(m,-1.13+.45*sin(1.71*i),z+.27+.021*i,11.63+.35*cos(1.49*i),.18,i%2?0xe38763:rose,6);
  }
  for(const s of signs)front(m,2.38*s,z+.44,.065,6.29,17.73,bronze);
}

const gateX=44*4.5/7,gateWidth=44/7;
function entranceTower(m,k) {
  const x=k*gateX,g=gateWidth/2;
  // A tall opening on each side of the front, beneath a recessed mosaic.
  m.frame(x,0,0,()=>{
    const cap=5.24;
    m.box(0,102.94,8.46,9.49,cap,21.97,stone);
    m.box(0,101.25,7.67,9.72,20.01,25.02,ash);
    m.box(0,101,9.62,11.61,23.22,24.98,pale);
    m.box(0,101,9.09,11.12,24.94,25.76,dark);
    m.box(0,101,9.48,11.55,25.52,27.18,white);
    for(const s of signs){
      const u=s*3.46;
      m.box(u,103,1.48,9.78,-.74,22.73,white);
      m.rect(u,103,1.47,9.78,22.73);
      if(m.near) {
        pier(m,s*2.973,108,.34,.41,-.51,22.56,pale);
        m.box(s*3.88,103.08,.29,9.92,1.11,22.49,ash);
      }
    }
    // The passage is wider behind the jambs. The edge of the roof lies
    // about forty metres in front of the entrances on the field side.
    const depth=99.0-(50.2+48.8*.792*8/28);
    const q=99-depth;
    m.face([-g,cap,q],[g,cap,q],[g,cap,99],[-g,cap,99],slate);
    m.rect(0,(q+107.77)/2,2*g,107.77-q,22.04,cap);
    for(const s of signs)wall(m,[g*s,50.2],[g*s,99],-.82,cap,0xbab6ac,m.near?TEX.paving:0,20,4);
    front(m,0,107.78,4.94,6.08,17.94,k>0?0x89a2ad:0x637788);
    if(m.near){
      mosaic(m,k);
      for(const u of signs){
        front(m,u*3.462,107.924,1.411,.19,22.499,white,TEX.clock,amber);
        front(m,u*2.899,108.224,.247,.16,22.503,white,TEX.clock,wash);
      }
      front(m,0,106.844,9.548,23.29,24.91,pale,TEX.clock,wash);
      front(m,0,106.802,9.401,25.631,27.122,pale,TEX.clock,wash);
      front(m,0,107.81,5.04,18.34,20.09,0xb0a693);
      for(const i of [-1,0,1])front(m,i*1.61,107.84,1.48,18.43,20.0,white,TEX.arch,sun);
      for(const y of [6.06,17.97,18.28,20.14])m.box(0,107.68,5.28,.36,y,y+.116,pale);
      m.box(0,107.98,5.5,1.21,5.37,5.65,white);
      for(let j=0;j<7;j++){
        const z=q+2.71+5.49*j;
        m.box(0,z,gateWidth,.37,5.018,5.301,sill);
        for(const s of signs) {
          front(m,s*2.76,z+.215,.51,4.75,5.105,slate);
          lit(m,s*2.76,z+.248,.39,4.83,5.04);
          m.box(s*(g-.074),z,.25,.48,-.32,5.206,ash);
        }
        level(m,0,z,1.27,.28,4.973,0xffe8bf);
      }
      m.box(0,101,8.22,8.55,27.11,28.31,stone);
      for(const s of signs)m.box(s*3.5,101,.63,9.28,27.36,28.68,pale);
    }
  });
}

function screen(m,x) {
  const stoneBand=0xd5d4c9;
  m.rect(x,105.246,2.3,.437,18.62);
  front(m,x,105.311,2.35,.072,18.53,ash);
  if(!m.near)return;
  for(const s of signs){
    m.box(x+s*1.14,105.22,.14,.44,.07,18.6,stoneBand);
    m.box(x+s*.86,105.22,.103,.41,.12,18.6,pale);
  }
  for(let j=0;j<16;j++){
    const y=.83+j*1.095;
    front(m,x,105.343,1.65,y-.497,y+.486,slate);
    for(const s of signs)for(const u of signs){
      const a=[x+s*.772,y,105.43],b=[x,y+.492*u,105.43];
      m.face(a,b,[x,y+.343*u,105.43],[x+s*.533,y,105.43],white);
    }
    dot(m,x,105.47,y,.219,pale,8);
    dot(m,x,105.497,y,.123,ash,6);
  }
}

function entrance(m) {
  // Door recess on a low stone platform, with five bays under one canopy.
  m.box(0,99.55,48.24,6.16,-1.34,21.412,stone);
  m.box(0,92.11,50.27,10.53,-.87,20.86,sill);
  m.rect(0,92.116,50.27,10.53,20.86);
  m.rect(0,98.27,48.33,8.76,21.41);
  const width=17.0;
  if(m.near){
    for(let i=0;i<5;i++){
      const z=109.792-.42*i,t=.068+.16*i;
      m.box(0,z,width,.42,-.58,t,i%2?ash:stone);
      m.tread(0,z,width,.42,t);
      front(m,0,z+.217,width,t-.07,t,white);
    }
    m.box(0,105.13,width,5.555,-.57,.708,ash);
    m.tread(0,105.13,width,5.555,.708);
    level(m,0,105.31,16.97,5.139,.728,0xdbd6c9,TEX.paving,1.1);
  }
  m.box(0,105.89,17.66,8.02,5.376,5.59,stone);
  m.rect(0,105.89,17.66,8.02,5.59,5.376);
  for(let i=-7;i<=7;i++){
    const x=i*3.21;
    if(abs(i)===3)screen(m,x);
    else {
      const middle=abs(i)<3;
      const z=middle?102.678:104.34;
      if(!middle) {
        m.box(x,103.1,3.21,2.35,-.69,5.36,0xc0bbad);
        m.rect(x,103.1,3.21,2.35,5.36);
      }
      if(m.near){
        // A recessed pair of bronze-framed doors and the transom above it.
        front(m,x,z,2.74,middle?.721:.11,4.82,soot);
        front(m,x,z+.036,2.493,middle?.8:.18,4.66,window,TEX.glass,[[0,0],[.25,0],[.25,.25],[0,.25]]);
        for(const s of signs){
          m.box(x+s*1.318,z+.048,.118,.131,.54,4.78,chromium);
          if(middle)m.box(x+s*.123,z+.171,.072,.116,1.76,2.44,bronze);
        }
        for(const y of [1.06,3.604,4.56])front(m,x,z+.113,2.61,y,y+.094,ash);
        front(m,x,z+.123,.13,.84,3.69,ash);
        m.box(x,z+.153,2.96,.53,4.618,4.94,white);
        if(middle)lit(m,x,z+.438,2.02,4.683,4.871);
      }
      const f=middle?104.41:103.13;
      for(const y of [5.82,13.67]){
        const top=y<6?10.91:18.18;
        front(m,x,f,3.23,y,top,window);
        if(m.near) {
          front(m,x,f+.048,3.11,y+.16,top-.18,0x97a29f,TEX.glass,[[.136,.13],[.242,.13],[.242,.24],[.136,.24]]);
          m.box(x,f+.09,3.233,.39,y-.156,y+.157,pale);
          m.box(x,f+.154,3.142,.27,top-.129,top+.129,sill);
        }
      }
      front(m,x,f+.045,3.172,10.92,13.71,0xb7ac97);
      if(m.near){
        front(m,x,f+.089,2.911,11.272,13.348,0x927c67);
        front(m,x,f+.13,2.67,11.24,13.435,white,TEX.arch,sun);
        for(const sign of signs)front(m,x+sign*1.159,f+.169,.516,12.02,12.548,pale,TEX.arch,flower);
      }
    }
  }
  for(let i=-8;i<=7;i++){
    const x=(i+.5)*3.21,main=abs(x)<8;
    pier(m,x,105.18,.68,1.16,main?5.3:-.56,19.32,pale);
    if(!main)m.rect(x,105.18,.68,1.16,19.32);
    if(!m.near)continue;
    front(m,x,105.793,.634,main?5.473:.105,18.93,white,TEX.clock,wash);
    m.box(x,105.23,1.02,1.45,18.21,18.81,white);
    m.box(x,105.2,.817,1.392,5.31,5.75,stone);
    if(main) {
      pier(m,x,102.84,.636,.59,.66,5.24,pale);
      m.rect(x,102.84,.636,.59,5.24);
      lit(m,x,103.161,.17,3.46,4.44);
    }else{
      m.box(x,105.2,.84,1.402,-.44,.52,ash);
    }
    for(let j=0;j<6;j++)front(m,x,105.822,.64,6.44+j*1.94,6.48+j*1.94,0xbcb7ac);
  }
  m.box(0,104.25,48.94,3.72,5.39,5.75,stone);
  m.box(0,102.536,49.59,7.61,18.74,21.998,pale);
  m.box(0,103.35,49.12,6.31,18.43,19.12,white);
  if(m.near){
    for(let i=-6;i<6;i++)front(m,(i+.5)*4.091,106.382,4.091,19.134,21.97,0xf1ede4,TEX.clock,wash);
    front(m,0,109.942,17.658,5.382,5.579,white,TEX.clock,amber);
    for(const k of signs)front(m,16.45*k,106.193,15.021,5.393,5.69,white,TEX.clock,wash);
    for(let i=0;i<40;i++){
      const x=(i-19.5)*1.19;
      front(m,x,106.54,.948,18.509,19.05,stone,TEX.arch,flower);
    }
    dot(m,0,106.55,20.562,1.206,0xa79067,24);
    dot(m,0,106.601,20.562,1.076,dark,22);
    for(const side of signs)for(let j=0;j<3;j++){
      const x=.23*side,y=20.023+j*.23;
      m.tri([x,y,106.645],[.83*side-.07*j*side,y+.28,106.645],[x,y+.16,106.645],chromium);
    }
    front(m,0,106.66,.167,19.89,21.15,pale);
    dot(m,0,106.69,21.26,.196,0xdab777,9);
  }
  // The pair is visible in both the 2018 and 2019 west elevations.
  m.box(0,100.29,11.39,4.04,21.94,28.01,stone);
  m.box(0,100.306,12.83,5.61,27.97,28.88,pale);
  pictures(m,102.871,22.648,5.032);
  if(m.near)for(const s of signs){
    m.box(s*5.287,101.31,.66,3.19,22.12,28.27,white);
    m.box(s*16.72,86.707,4.61,3.95,22.01,23.956,stone);
    m.box(s*16.72,86.707,4.9,4.09,23.92,24.26,slate);
  }
}

function flank(m,s) {
  const z=99.4;
  m.box(s*38.12,96.61,11.87,7.41,-1.29,19.59,ash);
  m.rect(s*38.12,96.61,11.87,7.41,19.59);
  m.box(s*37.72,91.49,12.583,6.47,-.9,19.85,sill);
  m.rect(s*37.72,91.49,12.583,6.47,19.85);
  for(const y of [1.7,6.89,12.19]){
    front(m,s*38.12,100.36,10.31,y,y+3.24,window,m.near?TEX.glass:0,[[0,0],[.49,0],[.49,.125],[0,.125]]);
    if(m.near)for(let i=0;i<4;i++)pier(m,s*(34.3+i*2.416),100.38,.392,.3,y-.11,y+3.4,stone);
  }
  m.box(s*38.12,99.8,11.54,1.49,16.35,17.77,putty);
  // Stepped service towers framing the stadium, each with slit windows.
  for(let j=0;j<3;j++){
    const x=s*(42.36+j*1.124),h=21.33+j*1.91;
    m.box(x,z+j*.32,1.49,6.8,-.78,h,stone);
    m.rect(x,z+j*.32,1.49,6.8,h);
  }
  m.box(s*44.01,102.606,4.79,2.72,-.96,20.35,pale);
  m.rect(s*44.01,102.606,4.79,2.72,20.35);
  if(m.near){
    front(m,s*44.01,103.997,3.4,.39,20.14,0x736e61);
    for(let j=0;j<9;j++){
      const y=.921+j*2.106;
      front(m,s*44.01,104.041,3.14,y,y+1.56,window,TEX.glass,[[0,0],[.25,0],[.25,.125],[0,.125]]);
      m.box(s*44.01,103.953,3.628,.385,y-.367,y,pale);
    }
    for(const k of signs)m.box(s*44.01+k*2.036,103.901,.577,.513,-.66,21.04,white);
    front(m,s*44.28,103.774,.454,20.42,24.09,dark);
  }
}

function lightTower(m,x,z) {
  m.frame(x,z,Math.atan2(x,-z),()=>{
    m.box(0,0,4.72,4.26,21.49,23.24,sill);
    for(const s of signs){
      pier(m,s*1.641,0,.348,.34,22.93,34.13,slate);
      if(m.near)for(let j=0;j<3;j++){
        const y=23.019+2.11*j;
        m.beam([s*1.65,y,0],[-s*1.65,y+2.08,0],.13,slate);
        m.beam([s*1.65,y,0],[s*1.65,y+2.08,1.64],.133,slate);
        m.beam([s*1.65,y,1.64],[s*1.65,y+2.08,0],.139,ash);
      }
    }
    if(!m.near){
      m.box(0,.19,12.64,.47,28.7,34.66,slate);
      return;
    }
    for(const s of signs) {
      pier(m,s*1.64,1.64,.22,.22,22.98,29.74,slate);
      m.beam([s*1.62,23.39,0],[s*1.62,29.3,-2.5],.2,sill);
      m.beam([s*6.29,28.54,-.1],[s*6.29,34.68,1.14],.23,slate);
      m.beam([s*1.68,28.63,-1.53],[s*6.29,34.67,.98],.128,sill);
    }
    const cols=13,rows=6;
    for(let j=0;j<=rows;j++){
      const h=28.733+j*.96,z=.21*j-.074;
      m.box(0,z,12.73,.24,h-.084,h+.08,dark);
      if(j===rows)break;
      for(let i=0;i<cols;i++){
        const x=(i-6)*.968;
        front(m,x,z+.08,.845,h+.092,h+.896,slate);
        lit(m,x,z+.188,.642,h+.161,h+.803,0xd2ceba);
        front(m,x,z-.054,.611,h+.206,h+.818,dark);
      }
    }
    for(let i=-2;i<=2;i++)m.beam([i*2.871,28.55,-.175],[i*2.871,34.54,1.093],.098,sill);
    m.box(0,-.57,11.17,1.82,28.264,28.588,slate);
  });
}

function westIsland(m) {
  m.frame(0,0,PI/2,()=>{
    const center=.24;
    m.box(center,83.23,78.1,17.69,-2.71,18.16,stone);
    m.rect(center,83.23,78.1,17.69,18.16);
    m.box(center,83.05,78.69,18.79,17.59,18.89,pale);
    m.box(center,83.22,78.19,17.87,18.87,19.16,0xaa4d44);
    for(const y of [4.88,15.19])m.box(center,91.92,78.28,.968,y,y+.451,pale);
    m.box(center,91.92,78.018,.613,-1.67,1.17,ash);
    for(let i=-8;i<=8;i++){
      const x=center+i*4.46;
      if(!m.near) {
        front(m,x,92.128,2.2,6.75,13.42,window);
        continue;
      }
      const door=i%4===0;
      front(m,x,92.143,2.83,door?.33:1.28,4.719,door?slate:window);
      if(door){
        m.box(x,92.665,3.71,1.91,4.234,4.568,stone);
        front(m,x,92.22,.11,.33,4.27,ash);
        for(const s of signs)pier(m,x+s*1.51,92.164,.31,.538,-.54,4.51,pale);
        m.rect(x,92.28,3.39,.254,4.4);
      }else front(m,x,92.213,2.81,2.411,2.54,ash);
      for(const y of [5.82,10.79]){
        front(m,x,92.243,2.62,y,y+3.686,ash);
        front(m,x,92.307,2.19,y+.119,y+3.283,window);
        front(m,x,92.348,.103,y+.117,y+3.294,ash);
        front(m,x,92.381,2.23,y+2.59,y+2.684,chromium);
        m.box(x,92.22,2.77,.521,y-.05,y+.164,pale);
      }
      pier(m,x+2.22,92.21,.595,.521,1.04,15.22,pale);
    }
    if(m.near)for(const s of signs) {
      m.frame(center+s*39.15,84.59,-s*PI/2,()=>{
        front(m,0,.08,14.27,2.23,15.54,0xcac5b7,TEX.paving,[[0,0],[.875,0],[.875,.75],[0,.75]]);
        for(const y of [3.11,6.66,10.89])for(const x of [-4,0,4])front(m,x,.13,2.44,y,y+2.39,window);
      });
    }
  });
}

function stairs(m) {
  // Broad east steps in Commons 21252477. The two flanking shelves have
  // separate undersides and upper footings, so the lower route stays open.
  const y=5.24,z=-10,w=33,d=14.04,step=d/27;
  const edge=95.41,x0=edge+d;
  m.box(91.652,z,7.52,w,-.792,y,stone);
  if(!m.near){
    m.box(92.314,-7.8,6.366,99.02,4.63,y,pale);
    for(const s of signs){
      const v=z+s*w/2;
      m.tri([x0,.93,v],[edge,.93,v],[edge,y,v],ash);
    }
    m.face([x0,.93,z-w/2],[edge,y,z-w/2],[edge,y,z+w/2],[x0,.93,z+w/2],stone);
    return;
  }
  for(let j=0;j<27;j++){
    const h=1.08+.16*j,x=x0-step*(j+.5);
    m.box(x,z,step,w,.38,h,j%3===2?0xbdb5a6:0xc9c1b3);
    m.tread(x,z,step,w,h);
    wall(m,[x+step*.5+.026,z-w*.5],[x+step*.5+.026,z+w*.5],h-.068,h,ash);
  }
  for(let k=0;k<10;k++)m.tread(edge-.375-.751*k,z,.751,w,y);
  for(const s of signs){
    const v=z+s*(w*.5-.241);
    const t=z+s*w*.5,end=s===1?42.17:-57.61;
    const depth=abs(t-end),mid=(t+end)/2;
    m.box(91.613,mid,7.592,depth,4.57,y,stone);
    // At intervals the camera intersects a vertical side of the loft even
    // if its line of sight would otherwise cross only the projecting soffit.
    const n=Math.ceil(depth/.91);
    for(let j=0;j<n;j++)m.loft(91.61,t+s*(j+.5)*depth/n,7.6,depth/n,y,4.57);
    // Cross members also catch an upward camera boom approaching from the
    // east, before its tip can emerge inside the floor of the gallery.
    for(let j=0;j<7;j++){
      const x=90.241+j*.773;
      m.box(x,mid,.21,depth,4.411,4.681,sill);
      m.rect(x,mid,.213,depth,5.24,4.202);
    }
    for(let j=0;j<9;j++) {
      const h=1.71+.48*j,x=x0-1.56*(j+.5);
      m.box(x,v,1.562,.51,.38,h,ash);
      m.box(x,v,1.589,.558,h-.13,h+.067,pale);
      m.rect(x,v,1.564,.537,h+.08);
    }
    m.beam([x0,1.635,v],[edge,5.94,v],.104,chromium);
    if(s===1)for(let j=0;j<7;j++){
      const x=edge+step*4*j+.58,h=6.129-.64*j;
      m.box(x,z,.136,.149,h-1.182,h,slate);
      m.rect(x,z,.16,.16,h);
    }
    m.box(95.271,mid,.299,depth,y,5.997,ash);
    m.rect(95.271,mid,.3,depth,6.04,5.24);
    const nr=Math.ceil(depth/4);
    for(let j=0;j<nr;j++){
      const q=t+s*(j+.5)*depth/nr;
      pier(m,95.256,q,.239,.211,5.86,6.37,pale);
      if(j%2===1){
        m.box(94.44,q,.929,1.073,-.28,4.716,stone);
        m.rect(94.44,q,.95,1.08,4.716);
      }
    }
    m.box(95.298,mid,.151,depth,6.269,6.398,chromium);
    const margin=s===1?3.63:0;
    m.box(91.67-.5*margin,end,7.55-margin,.37,5.19,6.26,pale);
    m.rect(91.67-.5*margin,end,7.55-margin,.37,6.26,5.19);
  }
  m.beam([x0,1.91,z],[edge,6.286,z],.108,slate);
  // Return stair at the south end of the terrace.
  for(let i=0;i<31;i++){
    const z=42.17+(i+.5)*.4,h=5.08-.16*i;
    m.box(93.61,z,3.59,.4,-.28,h,stone);
    m.tread(93.61,z,3.59,.4,h);
    for(const sign of signs){
      const x=93.61+sign*1.691;
      m.box(x,z,.244,.401,-.25,h+.43,pale);
      m.rect(x,z,.26,.399,h+.611);
      if(i%5===0)m.box(x,z,.113,.117,h+.275,h+.894,ash);
    }
  }
  for(const s of signs){
    const x=93.61+s*1.691;
    m.beam([x,6.04,42.17],[x,1.08,54.57],.118,chromium);
  }
}

function tree(m,x,z,y,h,seed) {
  const r=h*(.205+.031*sin(seed)),t=y+h*.51;
  const bark=0x564d41;
  m.rect(x,z,.48,.48,t+.42);
  if(m.near) {
    m.ring(x,z,.226,.236,y-.98,.128,.131,t,bark,6);
    for(let i=0;i<4;i++){
      const a=i*1.54+seed;
      m.beam([x,y+.316*h,z],[x+r*.753*cos(a),t+.044*h,z+r*.721*sin(a)],.123,bark);
    }
  }
  else pier(m,x,z,.27,.27,y-.32,t,bark);
  m.foliage(()=>{
    const c=[0x596e43,0x637f45,0x46653e,0x557344][seed%4];
    if(m.near){
      for(let i=0;i<4;i++){
        const a=seed+i*2.27,q=t+.062*h*sin(a),u=x+r*.46*cos(a),v=z+r*.443*sin(a);
        const p=tint(c,.94+.14*sin(2.53*i));
        m.ring(u,v,.215*r,.211*r,q-.094*h,.691*r,.694*r,q+.117*h,p,6,null,.11);
        m.ring(u,v,.691*r,.694*r,q+.117*h,.31*r,.312*r,q+.279*h,p,6,tint(p,1.11),.11);
      }
    }else m.ring(x,z,.49*r,.51*r,t-.141*h,r,.93*r,t+.163*h,c,5,tint(c,1.08));
    const u=x+.09*r,v=z-.108*r;
    m.ring(u,v,r*.747,r*.841,t+.11*h,.579*r,.59*r,y+.914*h,c,7,null,.134);
    m.ring(u,v,.579*r,.59*r,y+.914*h,.273*r,.247*r,y+h,tint(c,1.083),7,tint(c,1.18),.134);
  });
}

export function park(m) {
  stadium(m,false);
  ground(m,false);
  m.frame(0,0,PI/2,()=>{
    entrance(m);
    for(const s of signs) {
      entranceTower(m,s);
      flank(m,s);
    }
  });
  for(const s of signs) {
    lightTower(m,-88.8,s*58.16);
    lightTower(m,83.84,s*75.63);
  }
  westGardens(m);
}

export function island(m) {
  stadium(m,true);
  ground(m,true);
  westIsland(m);
  stairs(m);
  eastGardens(m);
}

// The approaches descend toward the river. Heights here are decimetre
// offsets sampled at the game terrain vertices, not surveyed altitudes.
// Reusing the same triangle diagonal keeps paving and planters on the hill.
const parkGrid=[-285.3715,-122.3279,12.97,[
  [-80,-77,-75,-72,-70,-66,-62,-58,-54,-47,-40,-33,-26,-19,-11,-4,4,6,8,9,11,8,6,3,0,0],
  [-80,-77,-75,-72,-70,-67,-64,-61,-57,-51,-45,-39,-32,-25,-17,-10,-2,0,3,5,8,6,4,2,0,0],
  [-80,-77,-75,-72,-70,-68,-66,-63,-61,-56,-50,-44,-39,-31,-24,-16,-9,-6,-2,1,4,3,2,1,0,0],
  [-80,-77,-75,-72,-70,-69,-67,-66,-65,-60,-55,-50,-45,-37,-30,-22,-15,-11,-7,-4,0,0,0,0,0,0],
  [-79,-77,-74,-72,-70,-69,-67,-66,-65,-60,-55,-50,-45,-37,-29,-22,-14,-10,-7,-3,0,0,0,0,0,0],
  [-77,-76,-74,-72,-70,-69,-67,-66,-65,-60,-55,-50,-45,-37,-29,-21,-12,-9,-6,-3,0,0,0,0,0,0],
  [-76,-75,-73,-72,-70,-69,-67,-66,-65,-60,-55,-50,-45,-37,-28,-20,-11,-8,-6,-3,0,0,0,0,0,0],
  [-75,-74,-72,-71,-70,-69,-67,-66,-65,-60,-55,-50,-45,-36,-27,-19,-10,-7,-5,-2,0,0,0,0,0,0],
  [-70,-69,-68,-67,-66,-65,-64,-63,-62,-57,-52,-47,-42,-34,-25,-16,-7,-6,-4,-2,0,0,0,0,0,0],
  [-65,-64,-64,-63,-62,-62,-61,-61,-60,-55,-50,-45,-40,-31,-22,-14,-5,-4,-2,-1,0,0,0,0,0,0],
  [-60,-60,-59,-59,-59,-58,-58,-58,-57,-52,-47,-42,-37,-29,-20,-11,-2,-2,-1,-1,0,0,0,0,0,0],
  [-55,-55,-55,-55,-55,-55,-55,-55,-55,-50,-45,-40,-35,-26,-17,-9,0,0,0,0,0,0,0,0,0,0],
  [-46,-45,-44,-43,-42,-43,-43,-43,-44,-40,-36,-32,-29,-22,-14,-7,0,0,0,0,0,0,0,0,0,0],
  [-37,-36,-34,-32,-30,-31,-31,-32,-32,-30,-27,-25,-22,-17,-11,-6,0,0,0,0,0,0,0,0,0,0],
  [-29,-26,-23,-20,-17,-18,-19,-20,-21,-20,-19,-17,-16,-12,-8,-4,0,0,0,0,0,0,0,0,0,0],
  [-20,-16,-12,-9,-5,-6,-7,-9,-10,-10,-10,-10,-10,-7,-5,-2,0,0,0,0,0,0,0,0,0,0],
  [-9,-4,1,6,11,11,10,9,9,8,6,5,4,4,4,4,4,3,2,1,0,0,0,0,0,0],
  [-3,9,15,21,28,28,28,28,28,25,23,20,18,15,13,10,8,6,4,2,0,0,0,0,0,0],
]];
const islandGrid=[74.9610,-58.4092,0.62,[
  [0,0,4,8,11,15],
  [0,0,4,8,11,15],
  [0,0,4,8,11,15],
  [0,0,4,8,11,15],
  [0,0,4,8,11,15],
  [0,0,4,8,11,15],
  [0,0,4,8,11,15],
  [0,0,3,7,10,14],
  [0,0,3,6,9,13],
  [0,0,3,6,8,11],
  [0,0,3,5,8,10],
  [0,0,2,4,7,9],
  [0,0,2,4,6,8],
]];

function grade([u,v,az,h],x,z) {
  const a=az*PI/180,p=(x*cos(a)-z*sin(a)-u)*.1,q=(x*sin(a)+z*cos(a)-v)*.1;
  const i=Math.floor(p),j=Math.floor(q),sx=p-i,sz=q-j;
  const l=h[j][i],r=h[j][i+1],b=h[j+1][i],d=h[j+1][i+1];
  return (sx+sz<=1?l+(r-l)*sx+(b-l)*sz:d+(b-d)*(1-sx)+(r-d)*(1-sz))*.1;
}
function paving(m,grid,x0,x1,z0,z1,c,step=3) {
  if(!m.near)step=19;
  const n=Math.ceil((x1-x0)/step),p=Math.ceil((z1-z0)/step);
  const x=i=>lerp(x0,x1,i/n),z=j=>lerp(z0,z1,j/p);
  const pt=(i,j)=>[x(i),grade(grid,x(i),z(j))+.049,z(j)];
  const uv=[[0,0],[.25,0],[.25,.25],[0,.25]];
  for(let i=0;i<n;i++)for(let j=0;j<p;j++)m.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),
    tint(c,[1,.99,.972,.982][(i+j*3)%4]),TEX.paving,uv);
}

function shrub(m,grid,x,z,r,seed) {
  const t=grade(grid,x,z),h=.87*r;
  const c=[0x597338,0x607741,0x4b6b40,0x6c8144][seed%4];
  m.ring(x,z,.775*r,.71*r,t-.33,r,.92*r,t+h*.56,c,7,tint(c,1.035),.44);
  m.ring(x,z,.961*r,.88*r,t+h*.491,.71*r,.676*r,t+h,c,7,tint(c,1.16));
  if(r>1.1)m.rect(x,z,1.52*r,1.41*r,t+h*.97);
}
function planter(m,x,z,y,r) {
  m.ring(x,z,r*.81,r*.81,y-.222,r,r,y+.611,stone,11,ash);
  m.ring(x,z,r*1.029,r*1.029,y+.531,r,r,y+.741,pale,11,0x4e5638);
  m.rect(x,z,1.704*r,1.704*r,y+1.21);
  m.foliage(()=>{
    m.ring(x,z,r,r,y+.69,.591*r,.613*r,y+1.297,0x536331,9,0x6a813a);
    for(let j=0;j<13;j++){
      const a=TAU*j/13,q=j%2?.59:.82;
      const u=x+q*r*cos(a),v=z+q*r*sin(a),h=y+1.17+.127*cos(5*a);
      m.ring(u,v,.176,.163,h-.217,.122,.114,h+.062,j%2?0xbb383e:0xc54d60,5,j%2?0xef6585:0xde474b);
    }
  });
}

// Four pale sports figures on the west approach. These are stationary,
// individually posed carvings on the four mapped plinths. No likenesses.
function statue(m,x,z,type) {
  const g=grade(parkGrid,x,z),y=g+1.29;
  m.frame(x,z,PI/2+(type===0?.84:type===2?-.87:type===1?-.29:.24),()=>{
    m.box(0,0,3.26,2.495,g-.41,g+.28,stone);
    m.box(0,0,2.96,2.209,g+.2,g+1.21,pale);
    m.box(0,0,2.61,1.98,g+1.185,y,white);
    m.rect(0,0,3.26,2.495,y+3.94);
    // Shoulder, elbow and hand positions vary independently of each leg.
    const poses=[
      [[-.27,2.22,.05],[.06,3.59,.21],[.32,4.026,.52],
        [[-.91,1.24,.38],[-1,.107,.26],[.59,1.19,-.353],[1.047,.138,-.408]],
        [[-.94,3.048,.57],[-1.239,3.32,1.08],[1.059,3.24,.114],[1.63,3.596,-.196]]],
      [[.23,2.36,.1],[-.013,3.66,.104],[-.27,4.205,.293],
        [[-.599,1.457,.415],[-1.04,.124,.38],[.47,1.188,-.091],[.428,.11,-.193]],
        [[-.919,4.267,.387],[-1.52,4.641,.665],[1.039,4.22,-.194],[1.342,4.841,-.18]]],
      [[.226,2.043,.09],[.637,3.374,.262],[.456,3.947,.236],
        [[-.757,1.211,.18],[-1.101,.109,.081],[.576,1.25,-.109],[.39,.095,-.29]],
        [[-.27,3.267,.18],[-.95,3.73,.55],[1.394,3.26,.22],[.912,3.904,.465]]],
      [[.019,2.045,.078],[-.32,3.287,.21],[-.437,3.769,.41],
        [[-.901,1.214,.287],[-1.113,.107,.092],[.412,1.218,-.4],[1.015,.095,-.5]],
        [[-1.16,2.979,.46],[-1.345,3.541,1.047],[.45,2.977,.318],[.25,3.638,.827]]],
    ];
    const [hip,chest,head,legs,arms]=poses[type];
    const scale=.902,pt=([a,b,c])=>[scale*a,y+scale*b,scale*c];
    const limb=(a,b,r,c=pale,t=r)=>{
      if(!m.near||r===t)return m.beam(pt(a),pt(b),scale*r,c,m.near?6:4);
      const [u,v,w]=b.map((f,i)=>f-a[i]),len=hypot(u,v,w),d=hypot(u,w);
      const ring=(p,width,i)=>{
        const angle=TAU*i/8,s=sin(angle)*width*.5,l=cos(angle)*width*.5;
        return pt([p[0]+l*w/d+s*v*u/(d*len),p[1]-s*d/len,p[2]-l*u/d+s*v*w/(d*len)]);
      };
      for(let j=0;j<8;j++)m.face(ring(a,r,j),ring(a,r,j+1),ring(b,t,j+1),ring(b,t,j),c);
    };
    const ball=(a,w,h,d,c=white)=>{
      const [x,t,z]=pt(a),n=m.near?7:5;
      m.ring(x,z,w*.47,d*.47,t-h,w,d,t-.16*h,c,n,null,.037);
      m.ring(x,z,w,d,t-.16*h,w*.93,d*.93,t+.47*h,c,n,null,.037);
      m.ring(x,z,w*.93,d*.93,t+.47*h,w*.48,d*.48,t+h,c,n,null,.037);
      for(const s of signs){
        const p=i=>[x+w*(s<0?.47:.48)*cos(.037+TAU*i/n),t+s*h,z+d*(s<0?.47:.48)*sin(.037+TAU*i/n)];
        for(let j=0;j<n;j++)m.tri([x,t+s*h,z],p(j),p(j+1),c);
      }
    };
    limb(hip,chest,.708,pale,.901);
    limb(chest,head,.38);
    ball(head,.287,.363,.334,white);
    if(m.near){
      ball(hip,.51,.389,.371,pale);
      ball(mix(chest,hip,.18),.551,.442,.367,white);
      const [u,v,q]=head;
      ball([u,v+.172,q-.054],.306,.219,.343,pale);
      m.tri(pt([u-.066,v-.127,q+.319]),pt([u+.071,v-.127,q+.319]),pt([u,v+.04,q+.391]),pale);
    }
    for(let i=0;i<2;i++){
      const s=signs[i],knee=legs[2*i],foot=legs[2*i+1],elbow=arms[2*i],hand=arms[2*i+1];
      const shoulder=[chest[0]+s*.476,chest[1]-.081,chest[2]];
      const upper=[hip[0]+s*.22,hip[1]-.04,hip[2]];
      limb(hip,upper,.437);
      limb(upper,knee,.572,white,.336);limb(knee,foot,.372,pale,.195);
      limb(chest,shoulder,.413);
      limb(shoulder,elbow,.343,white,.247);limb(elbow,hand,.253,pale,.169);
      if(m.near){
        ball(knee,.184,.203,.188);
        ball(mix(knee,foot,.41),.161,.29,.179);
        ball([foot[0],.12,foot[2]+.117],.193,.127,.323);
        limb(mix(knee,foot,.674),mix(knee,foot,.74),.274,white,.246);
        limb(upper,mix(upper,knee,.38),.589,stone,.526);
        limb(shoulder,mix(shoulder,elbow,.271),.371,white,.337);
        ball(shoulder,.187,.204,.194,white);
        ball(elbow,.143,.138,.144,pale);
        const size=type===3?.216:.145;
        ball(hand,size,size*1.193,size);
      }
    }
    if(!m.near)return;
    if(type===0){
      const [x,t,z]=arms[1];
      limb([x-.84,t+.104,z],[x+.69,t+.127,z],.128);
      limb([x-.21,t+.167,z-.701],[x-.21,t+.179,z+.713],.13);
      limb([x+.493,t+.19,z-.237],[x+.493,t+.19,z+.264],.12);
    }else if(type===1){
      const p=i=>[-.12+1.464*cos(i*TAU/24),4.374+.587*sin(i*TAU/24),.37+1.174*sin(i*TAU/24)];
      for(let j=0;j<24;j++)limb(p(j),p(j+1),.086);
    }else if(type===2)ball([.736,4.024,.379],.188,.197,.189,pale);
  });
}

function standard(m,x,z) {
  const y=grade(parkGrid,x,z);
  m.box(x,z,.672,.68,y-.32,y+.37,ash);
  m.box(x,z,.451,.469,y+.32,y+.76,pale);
  m.beam([x,y+.64,z],[x,y+10.52,z],.11,chromium);
  m.rect(x,z,.661,.681,y+10.52);
  const pt=(t,h)=>[x-3.9*t,y+10.32-h*1.934-.61*t-.16*sin(7*t),z+.24*sin(8*t)+.19*t];
  if(!m.near){
    m.face(pt(0,0),pt(1,0),pt(1,1),pt(0,1),0xb53437);
    return;
  }
  const edges=[0,.152,.197,.803,.848,1];
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const u=i/8,v=u+.125,a=edges[j],b=edges[j+1];
    m.face(pt(u,a),pt(v,a),pt(v,b),pt(u,b),[0x285384,white,0xb8333b,white,0x285384][j]);
  }
  for(const sign of signs){
    const q=(t,h)=>{
      const p=pt(t,h);
      return [p[0],p[1],p[2]+sign*.046];
    };
    const ring=(i,r)=>q(.307+r*cos(TAU*i/10),.5+r*1.943*sin(TAU*i/10));
    for(let i=0;i<10;i++){
      m.tri(q(.307,.5),ring(i,.127),ring(i+1,.127),white);
      const a=ring(i,.109),b=ring(i+1,.109),c=q(.307,.5);
      for(const p of [a,b,c])p[2]+=sign*.022;
      m.tri(c,...(i%2?[mix(a,c,.57),b]:[a,mix(b,c,.57)]),0xbf3e46);
    }
  }
}

function westGardens(m) {
  paving(m,parkGrid,-148,-103.7,-52,52,0xc2bcb0);
  paving(m,parkGrid,-189,-148,-18,17,0xb4afa7);
  paving(m,parkGrid,-268,-189,-36.4,-28.65,0xd6cdba);
  paving(m,parkGrid,-268,-189,17.6,25.1,0xd6cdba);
  for(const [i,[x,z]] of [[-222,15],[-258.3,13.9],[-219,-24.1],[-254.9,-26.3]].entries())statue(m,x,z,i);
  for(let i=0;i<5;i++)standard(m,-260+13*i,-6.46+.745*i);
  for(const s of signs){
    for(const [j,[x,z,h]] of [[-128,36.8,9.6],[-137,46,8.2],[-175,24.1,7.7],[-211,27.81,7.64]].entries()){
      const v=s>0?z:-z-(j===3?12:0);
      tree(m,x,v,grade(parkGrid,x,v),h,j+(s>0?2:0));
    }
    if(!m.near)continue;
    for(const u of [0,1,2,3,4,5]) {
      const x=-243+3.21*u,v=s>0?14.5+.07*u:-25.8+.17*u;
      shrub(m,parkGrid,x,v,.93,u);
    }
    for(const x of [-266,-228.35,-212.55]){
      const v=s>0?14.72:-24.9;
      planter(m,x,v,grade(parkGrid,x,v),1.179);
    }
    for(const z of [11.74,22.84,39.414]){
      const v=s*z;
      planter(m,-109.469,v,grade(parkGrid,-109.469,v),z<13?1.17:.923);
    }
    for(let j=0;j<5;j++)shrub(m,parkGrid,-117.46-j*1.974,s*(19.67+.31*j),1.12+.077*sin(j),j);
    for(const x of [-174.6,-166.8,-161.3]){
      const v=s*21.3;
      shrub(m,parkGrid,x,v,1.57,round(-x));
    }
    const z=s*13.11,x=-121.11,y=grade(parkGrid,x,z);
    m.disc(x,z,.422,y-.15,y+.52,stone,8);
    m.rect(x,z,.629,.641,y+8.38);
    m.beam([x,y+.399,z],[x,y+8.41,z],.173,sill,6);
    for(const u of [-1,0,1]){
      m.beam([x,y+6.58,z],[x,y+7.89-.76*abs(u),z+u*.766],.113,slate);
      for(const sign of signs){
        const t=y+7.6+u*.17,q=z+.749*u;
        m.box(x+sign*.19,q,.363,.511,t-.521,t+.217,slate);
        if(sign>0)m.frame(x+.397,q,-PI/2,()=>lit(m,0,0,.419,t-.423,t+.14));
      }
    }
  }
}
function eastGardens(m) {
  paving(m,islandGrid,86.8,103,-55.7,51.8,0xb3a992);
  paving(m,islandGrid,103,120.2,-25.84,46.98,0xbaaf99);
  for(const [i,[x,z,h]] of [[109.2,16,9.1],[118.1,36,9.8],[105,-40.96,7.53],[108.3,43.1,8.2],[119.19,24.3,7.14]].entries()){
    tree(m,x,z,grade(islandGrid,x,z),h,i+3);
    if(m.near)for(let j=0;j<3;j++)shrub(m,islandGrid,x+1.25,z-1.58*j,1.02+.25*sin(i*2+j),i+j);
  }
}

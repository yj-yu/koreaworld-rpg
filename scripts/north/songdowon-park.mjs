// Songdowon. The inlet and the southern garden pond are separated by an
// existing service road. Paths follow the mapped banks, with the 2019
// photographs constraining the landings, pool silhouettes and planting.
// All offsets, grades and ride dimensions are estimates in the hostel frame.
import { PI, TAU, DEG, sin, cos, min, max, abs, round, hypot, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1], chalk=0xe9ece4, ash=0xbab9ac, grey=0x898f8c;
const bark=0x554234, fir=0x345741, wood=0x86523c;
const uv=(x,y,w,h)=>{
  const pt=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [pt(x,y+h),pt(x+w,y+h),pt(x+w,y),pt(x,y)];
};
const brick=uv(187,191,65,61),window=uv(3,115,76,71),door=uv(114,38,68,72);
const at=(m,x,z,degrees,draw)=>m.frame(x,z,degrees*DEG,draw);
const polar=(x,z,y,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const level=([x,z],y)=>[x,y,z];
const dist=(a,b)=>hypot(b[0]-a[0],b[1]-a[1]);

// Intersect consecutive offsets so the coping and brickwork share corners.
// The ground contacts stay rectangular, extended only at the short bends.
function path(m,points,width,side,y=.098) {
  const r=width*.5;
  const axes=points.slice(1).map(([x,z],i)=>{
    const [u,v]=points[i],l=hypot(x-u,z-v);
    return [(x-u)/l,(z-v)/l];
  });
  const edges=points.map(([x,z],i)=>{
    const [a,b]=axes[max(i-1,0)],[c,d]=axes[min(i,axes.length-1)];
    const f=side/(1+a*c+b*d);
    return t=>[x-t*(b+d)*f,z+t*(a+c)*f];
  });
  for(let i=0;i<axes.length;i++){
    const a=edges[i],b=edges[i+1],p=points[i],q=points[i+1];
    const [u,v]=axes[i],len=dist(p,q);
    const extra=pt=>abs((pt(r)[0]-pt(0)[0])*u+(pt(r)[1]-pt(0)[1])*v);
    const s=extra(a),e=extra(b);
    if(m.near)m.frame(...p,Math.atan2(v,u),()=>m.tread((len+e-s)/2,0,len+s+e,width,y));
    const panel=(f,g,h,c)=>m.face(level(a(f),h),level(b(f),h),level(b(g),h),level(a(g),h),c);
    for(const k of both){
      if(!m.near&&k<0)continue;
      const l=level(a(k*r),-2.41),j=level(b(k*r),-2.41);
      m.wall(l,j,level(a(k*r),y),level(b(k*r),y),k>0?0x838276:0x787770,
        m.near?TEX.stone:0,len/1.83,5);
    }
    if(!m.near){
      panel(-r,r,y,0xa36753);
      continue;
    }
    // Keep pairs of staggered clay bricks short through the curves.
    const rows=width>3?2:1,n=max(1,round(len/2.05));
    for(let j=0;j<rows;j++){
      const left=j*width/rows-r,right=(j+1)*width/rows-r;
      const patch=(f,t)=>level(mix(a(f),b(f),t/n),y);
      for(let k=0;k<n;k++)m.face(patch(left,k),patch(left,k+1),patch(right,k+1),patch(right,k),
        (k+j)%2?0xfff9ef:0xfaf1e6,TEX.screen,brick);
    }
    for(const k of both){
      const f=r*k,g=f-k*(k===1?.17:.24),h=y+(k===1?.034:.055);
      panel(f,g,h,k===1?0xbdbbad:0xd1cfc0);
      for(const t of [f,g])m.face(level(a(t),y),level(b(t),y),level(b(t),h),level(a(t),h),grey);
    }
    // Pale cap on the darker, submerged lower courses.
    const l=a(r+.047),j=b(r+.047);
    m.face(level(l,-.37),level(j,-.37),level(j,-.17),level(l,-.17),0xaca89f);
  }
  for(const edge of [edges[0],edges.at(-1)]){
    m.face(level(edge(-r),-2.35),level(edge(r),-2.35),level(edge(r),y),level(edge(-r),y),grey);
  }
}

// Short level runs of dressed stone. Neither promenade replaces the
// reflective water or carries a deck across the inlet.
function landing(m,x,z,w,d,h) {
  m.tread(x,z,w,d,h);
  m.box(x,z,w,d,-2.33,h-.028,grey,m.near?TEX.stone:0,1.34,.52,ash);
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  m.wall([a,h,e],[b,h,e],[a,h,c],[b,h,c],0xc5c2b8,m.near?TEX.paving:0,w/1.84,d/1.2);
}
function rail(m,x,z,len,count,h) {
  if(!m.near)return;
  m.rect(x,z,len+.37,.36,h+1.12);
  m.box(x,z,len,.23,h+.028,h+.16,grey);
  m.box(x,z,len,.223,h+.804,h+.966,0xaeaead);
  m.box(x,z,len,.253,h+.958,h+1.021,0xcacac3);
  const gap=len/count;
  for(let i=0;i<=count;i++){
    const u=x-len*.5+gap*i;
    m.box(u,z,.395,.37,h+.004,h+1.066,0xaaa9a4);
    m.box(u,z,.516,.456,h+1.046,h+1.153,0xc9c9bf);
    m.box(u,z,.39,.36,h+1.152,h+1.208,0xd5d3cc);
    for(const k of both){
      m.box(u,z+k*.19,.3,.042,h+.207,h+.923,0x7e807f);
      m.box(u,z+k*.213,.252,.038,h+.254,h+.876,0xaaa9a5);
    }
    if(i===count)continue;
    for(let n=1;n<=4;n++){
      const v=u+gap*n/5;
      m.box(v,z,.139,.172,h+.14,h+.838,0xbcbcb7);
      for(const k of both)m.box(v,z+k*.089,.05,.021,h+.162,h+.797,0x969793);
    }
  }
}
function upperWalk(m) {
  // r8333612, from the older lookout to the west bank, around the
  // shallow tail of the inlet and back up the water park peninsula.
  path(m,[[73.011,49.09],[74.42,52.26],[74.3,57.87],[74.3,106],[74.84,111.2],
    [77,119.45],[81.26,131.53],[84.12,136.66],[89,142.15],[92.51,144.18],
    [97.8,146.35],[100.4,151.88],[101.89,155.61],[104.5,158.63],[109.45,158.33],
    [112.99,155.18],[114.27,149.76],[114.84,132.43],[116.75,128.88],[119.86,125.52],
    [121.22,111.4],[121.71,105.73],[124.42,96.83],[128.29,93.1],[133.52,90.85],
    [149.7,84.31],[157.75,84.08],[159.56,82.01],[165.38,71.58],[171.61,63.59],
    [187.59,62.09],[197.87,63.19]],4.46,-1);
  // The paved opening seen from the square, and two small projecting
  // squares in the brick quay. The stone top stops short of the road.
  path(m,[[61.89,93.29],[72.193,93.29]],8.81,-1,.078);
  landing(m,78.23,75.34,3.42,5.04,.106);
  at(m,78.15,116,-14.67,()=>landing(m,1.74,0,3.46,5,.112));
  if(!m.near)return;
  for(const z of [67.46,71.53])at(m,70.29,z,-90,()=>{
    m.rect(0,0,2.26,.62,1.02);
    for(const k of both){
      m.beam([k*.87,-.71,.14],[k*.87,.52,.14],.083,0x504b40);
      m.beam([k*.87,-.62,-.16],[k*.87,.96,-.26],.079,0x504b40);
    }
    for(let i=0;i<3;i++)m.box(0,.171*(i-1),2.17,.15,.451,.52,i%2?0xbc7034:0xd18a3f);
    m.box(0,-.24,2.15,.095,.647,.928,0xbc6d2e);
  });
}

function southWalk(m) {
  // w506559814. The stone parapet belongs on the west half of the
  // pond landing. The eastern half remains open for the long view.
  landing(m,130.23,168.65,29.8,5.87,.126);
  landing(m,138.51,172.41,10.42,1.69,.139);
  rail(m,123.07,171.34,13.91,5,.126);
  if(m.near)for(const x of [131.63,144.87])m.box(x,171.48,3.06,.21,.099,.19,0xd1cec4);
  path(m,[[144.94,168.79],[150.16,168.79],[153.84,171.4],[170.74,198.41],
    [193.69,220.4],[198.91,228.87]],2.81,1);
  path(m,[[115.5,168.96],[109.1,168.96],[106.42,172.5],[106.43,176.12],
    [109.61,187.16],[112.05,189.1],[124.19,194.93],[124.2,200.3],[125.29,207.49],
    [131.35,218.6],[131.64,231.8],[129.33,236.95],[129.45,238.25],[138.29,248.83],
    [146.17,258.02],[147.39,261.07],[146.99,263.17],[144.25,266.09],[137.96,266.16]],2.81,-1);
}
// The small shelter is set into the bank, with the opening facing the
// existing w718369124 walk. The roof is built from overlapping, ribbed
// leaves, with scalloped tips instead of a regular conical eave.
function leafPavilion(m) {
  at(m,190.82,226.13,-32,()=>{
    const h=.18,r=4.54,step=TAU/12;
    m.disc(0,0,r,-2.51,h,0xb0a99b,m.near?24:12);
    m.ring(0,0,.54,.54,h-.049,.32,.32,3.05,0x674331,8);
    m.rect(0,0,.94,.94,3.62);
    for(let i=0;i<3;i++)m.frame(0,0,i*PI/3,()=>m.tread(0,0,r*1.722,r,h));
    // Broad gap in the handrail at the path. The black shadow line under
    // the capping stone is visible even from the opposite shore.
    for(let i=0;i<12;i++){
      const a=step*(i-.5);
      if(!m.near)continue;
      const p=t=>polar(0,0,t,4.204,a);
      m.beam(p(h-.02),p(1.18),.138,wood);
      m.beam(p(1.162),p(1.24),.213,0xac7150);
      if(i===0)continue;
      m.frame(4.067*cos(i*step),4.067*sin(i*step),i*step+PI/2,()=>{
        m.rect(0,0,2.23,.171,1.24);
        m.box(0,0,2.2,.115,1.016,1.106,0x924b33);
        m.box(0,0,2.18,.096,.39,.47,0x643e31);
        for(const k of [-.665,0,.665])m.beam([k,.45,0],[k,1.02,0],.065,0x986145);
      });
      if(i%2===0)m.beam([0,1.77,0],polar(0,0,3.33,3.1,a),.17,0x705541);
    }
    for(let i=0;i<12;i++){
      const a=step*i,hue=i%2?0x429f6f:0x4aaf73;
      const tip=polar(0,0,2.944,5.26,a),l=polar(0,0,3.07,4.73,a-.5*step);
      const q=polar(0,0,3.07,4.73,a+.5*step);
      if(!m.near){
        m.tri([0,4.27,0],l,tip,hue);
        m.tri([0,4.27,0],tip,q,0x308861);
        continue;
      }
      const b=polar(0,0,3.69,2.63,a),c=polar(0,0,3.68,2.45,a-.5*step);
      const d=polar(0,0,3.68,2.45,a+.5*step);
      m.face(c,b,tip,l,hue);
      m.face(b,d,q,tip,tint(hue,.84));
      m.tri(c,b,[0,4.14,0],0x55b878);
      m.tri(d,b,[0,4.14,0],0x43a46a);
      for(const p of [l,q]){
        m.face(p,tip,[tip[0],2.81,tip[2]],[p[0],2.939,p[2]],0x275f49);
      }
      m.beam(b,tip,.063,0x70ce89);
      const e=polar(0,0,3.755,2.69,a+.5*step);
      m.tri(e,[0,4.29,0],polar(0,0,3.876,2.11,a),0x5fce90);
      m.tri(e,[0,4.29,0],polar(0,0,3.876,2.11,a+step),0x4eb77b);
    }
  });
}

function groveTree(m,x,z,h,kind,seed) {
  const spread=h*(kind===0?.272:kind===1?.434:.502),c=kind===0?fir:kind===1?0x527240:0x6b893e;
  const bend=kind===2?.114*h:.033*h;
  const foot=[x,-1.78,z],crown=[x+bend*cos(seed),h*.64,z+bend*sin(seed)];
  m.rect(x,z,.53,.53,h);
  if(m.near){
    m.beam(foot,mix(foot,crown,.6),.376,bark,5);
    m.beam(mix(foot,crown,.585),crown,.264,0x63513e);
  }else{
    for(const [a,b] of [[.22,0],[0,.22]]){
      const [u,v,w]=crown;
      m.face([x-a,foot[1],z-b],[x+a,foot[1],z+b],[u+a,v,w+b],[u-a,v,w-b],bark);
    }
  }
  if(kind===0){
    // Irregular whorls on the evergreen trees remain through winter.
    const layers=m.near?4:2,n=m.near?7:4;
    for(let i=0;i<layers;i++){
      const t=i/(layers-1),a=seed+i*2.43,rad=spread*(1-.57*t),y=h*(.216+.477*t);
      const p=j=>polar(crown[0],crown[2],y+h*.051*sin(3.16*j+seed),
        rad*(.93+.092*sin(2.8*j+seed)),a+j*TAU/n);
      for(let j=0;j<n;j++){
        const b=p(j),q=p((j+1)%n);
        m.tri(q,b,[crown[0],y+h*(.414-.107*t),crown[2]],tint(c,.84+.06*((i+j)%5)));
        if(m.near&&(i===0||i===2))m.tri(b,q,[crown[0],y+.087*h,crown[2]],0x294734);
      }
    }
    return;
  }
  if(m.near)for(let i=0;i<4;i++){
    const a=seed+i*2.401,t=.6+i*.077,u=polar(x,z,h*(.522+.046*i),spread*.691,a);
    m.beam(mix(foot,crown,t),u,.146,0x5e4736,3);
    if(kind===2&&i%2===0)m.beam(u,polar(x,z,h*(.667+.04*i),spread*.775,a),.086,bark,3);
  }
  m.foliage(()=>{
    const n=m.near?(kind===2?9:7):5,X=crown[0],Z=crown[2];
    const p=i=>{
      const r=spread*(.924+.115*sin(i*2.34+seed)),a=seed+i*TAU/n;
      return polar(X,Z,h*(.62+.073*sin(i*3.4+seed)),r,a);
    };
    const tip=[X-.34,h,Z+.51],base=[X,h*.373,Z];
    for(let j=0;j<n;j++){
      const a=p(j),b=p((j+1)%n),u=seed+(j+.5)*TAU/n;
      const shade=tint(c,.882+.065*(j%4)),light=tint(c,1.065+.044*(j%3));
      if(!m.near){
        m.tri(a,b,base,shade);
        m.tri(b,a,tip,light);
        continue;
      }
      const mid=polar(X,Z,h*(.845+.049*cos(j*4.7+seed)),spread*.654,u);
      const peak=polar(X,Z,h*(.812+.07*sin(j*2.91+seed)),spread*.646,u-PI/n);
      const next=polar(X,Z,h*(.812+.07*sin(((j+1)%n)*2.91+seed)),spread*.646,u+PI/n);
      m.tri(b,a,mid,shade);
      m.tri(a,peak,mid,c);
      m.tri(mid,next,b,shade);
      m.tri(mid,peak,tip,light);
      m.tri(next,mid,tip,c);
      m.tri(a,b,base,tint(c,.67));
      if(kind!==2)continue;
      // Short and long curtains of leaves on alternate branches.
      const drop=polar(X,Z,max(2.33,h*(.196+.093*sin(seed+4*j))),spread*(.92+.11*cos(j+seed)),u);
      const point=polar(X,Z,h*(.38+.044*sin(j*3.35)),spread*1.05,u-.19);
      m.tri(a,point,drop,shade);
      m.tri(a,drop,b,tint(c,.8+.07*(j%3)));
      m.tri(b,drop,base,tint(c,.69));
      m.tri(drop,point,base,tint(c,.73));
    }
  });
}
function shrub(m,x,z,r,h,seed) {
  if(!m.near)return;
  const edge=i=>polar(x,z,.25*h,r,seed+i*TAU/7);
  const top=[x,h,z];
  for(let i=0;i<7;i++){
    const a=edge(i),b=edge(i+1);
    m.tri(a,b,[x,-.47,z],fir);
    m.tri(b,a,top,tint(0x536f37,.88+.064*(i%4)));
  }
}
// At the outer bends a single terrain triangle spans both the wet channel
// and the lawn. Narrow shoulders close the landward side of the low curb.
function shoulders(m) {
  if(!m.near)return;
  for(const [x,z,w,d,t] of [[70.75,69.25,12,2.92,90],[83.79,141.92,11.36,3.91,49],
    [90.89,147.41,11.54,4.61,26],[123.98,109.7,7.87,1.13,94],[151,87.88,8.43,2.63,-2],
    [163.21,80.29,12.27,3.83,-61],[176.96,198.95,15.42,4.54,44],[143.89,258.91,7.23,2.05,49]]){
    at(m,x,z,t,()=>{
      m.box(0,0,w,d,-1.71,.037,0x666849,0,1,1,0x74894f);
      m.tread(0,0,w,d,.037);
    });
  }
}
function groves(m) {
  // Irregular spacing leaves the two photographed views open. Willows
  // follow the inner pond, with a second tier of dark pines behind them.
  for(const [kind,points] of [
    [0,[[72.3,18.7,10],[83.4,13.71,12.9],[94.31,8.4,10.72],[67.4,59.6,10.6],
      [66.8,128.1,11],[75,143.2,13.3],[90.6,156.3,8.1],[127.41,150.74,10.5],
      [177.82,145.62,11],[206.42,115.62,12.3],[208.5,94.23,9.4],[202.06,72.22,13.3],
      [100.8,177.22,9.41],[109.6,204.29,13.1],[118.42,225.71,11.5],[134.9,254.4,9.91],
      [164.51,173.42,9.6],[184.78,191.44,12.6],[189.44,203.37,10.1],[205.88,223.64,12.19],
      [147.02,279.52,11.5],[155.38,325.71,11.04],[153.7,341.31,13.83],
      [210.31,105.95,11.57],[189.52,148.04,11.11],[198.45,102.11,13.28]]],
    [1,[[80.34,19.61,8.97],[99,10.1,10.3],[65.31,75.63,10.47],[69.41,133.43,7.1],
      [82.63,149.16,9.3],[118.96,148.53,8.89],[169.72,145.67,8.53],[177.39,115.8,10.36],
      [203.05,85.22,10.55],[202.64,113.03,9.21],[213.1,121.47,9.38],[87.6,179.2,8.15],
      [98.32,192.51,11.01],[112.31,211.8,10.18],[119.77,235.54,8.6],[154.67,167.84,8.54],
      [175.3,185.06,11.71],[201.61,216.27,10.44],[216.63,225.39,9.63],
      [152.28,285.42,8.81],[198.47,90.21,12.92],[195.31,147.02,10.22],[197.44,122.1,9.4]]],
    [2,[[66.08,113.31,7.98],[199.64,65.6,7.05],[207.71,81.5,8.08],[183.6,148.06,9.27],
      [102.72,184.74,9.11],[108.84,194.61,11.42],[119.27,202.02,12.88],[122.53,212.81,9.11],
      [124.48,225.32,8.3],[124.29,238.67,9.15],[136.02,253.6,10.71],[156.06,271.05,11.8],
      [157.39,169.42,9.07],[165.37,181.06,8.2],[174.86,195.57,12.74],[181.61,203.37,8.87],
      [190.4,212.32,9.38],[198.2,219.83,8.67],[205.36,234.13,11.36],[208.81,245.23,9.87],
      [153.51,291.45,10.53],[158.42,332.02,11.83],[160.61,326.21,9.21],
      [204.51,108.11,10.31],[199.52,149.11,8.65],[196.25,71.08,8.31]]]
  ])for(const [x,z,h] of points)groveTree(m,x,z,h,kind,x*.415+z*.603);
  if(!m.near)return;
  for(const [x,z] of [[67.41,77.48],[66.38,80.19],[67.81,127.88],[74.51,131.44],[88.37,151.35],
    [97.46,156.35],[116.72,151.83],[123.48,151.65],[203.56,77.13],[204.97,91.3],
    [103.25,181.74],[118.75,197.79],[119.37,209.69],[125.5,217.33],[123.57,229.14],
    [156.12,165.31],[161.65,177.16],[172.17,191.31],[179.9,198.4],[194.2,216.31],[202.86,227.14]]){
    shrub(m,x,z,.82,.93,x);
    shrub(m,x+.82,z+.73,.59,.69,z);
  }
}
// The peninsula has its own pool aprons. Stagger the rows along the
// curving public path, keeping the centre of the lower walk unobstructed.
function court(m) {
  const runs=[[65,77,171,195],[77,84,164,195],[84,89,155,195],
    [89,95,140,195],[95,102,130,198],[102,120,124,198],
    [120,130,123,201],[130,141,118,201],[141,145,170,202],[141,147,121,164]];
  for(const [a,b,x,e] of runs){
    m.tread((x+e)/2,(a+b)/2,e-x,b-a,.062);
    const l=[x,.063,a],r=[e,.063,a],u=[x,.063,b],v=[e,.063,b];
    m.wall(l,r,u,v,0xe4b07b,m.near?TEX.paving:0,(e-x)/1.43,(b-a)/1.43);
    for(const [p,q] of [[l,u],[r,v],[l,r]]){
      m.face([p[0],-2.06,p[2]],[q[0],-2.06,q[2]],q,p,0xa18f77);
    }
  }
  if(!m.near)return;
  // The strip by the pool has low topiary and two blue posts with
  // forked tops. The fixtures and planter sizes are approximate.
  for(const [x,z] of [[123.83,120.6],[125.2,106.1]]){
    m.rect(x,z,.29,.28,2.67);
    m.beam([x,-.13,z],[x,2.21,z],.119,0x467b91,5);
    for(const k of both){
      m.beam([x,2.11,z],[x,2.51,z+k*.331],.054,0x5897af);
      m.disc(x,z+k*.326,.118,2.45,2.59,0xc2d1ce,5);
    }
  }
  for(const [x,z] of [[121.64,130.85],[126.03,115.8],[130.26,100.15]]){
    m.rect(x,z,1.71,1.63,1.05);
    m.box(x,z,1.77,1.68,-.26,.211,0xd3d3c5);
    shrub(m,x,z,.92,1.17,x+z);
  }
  for(const [x,z,w,d] of [[166.8,122.5,5,31],[126.8,114.2,1.79,26.06],
    [152.31,144.3,27.8,1.4],[190.52,102.3,13.2,1.32]]){
    const c=x===166.8?0xd79c65:0xe6c895;
    m.wall([x-w/2,.092,z-d/2],[x+w/2,.092,z-d/2],[x-w/2,.092,z+d/2],
      [x+w/2,.092,z+d/2],c,TEX.paving,w/1.1,d/1.1);
  }
}

// U-shaped handrails and open stringers are visible through the unglazed
// stairs. The water attractions are scenery, not extra player floors.
function guard(m,a,b,height=1,steps=3) {
  if(!m.near)return;
  const lift=([x,y,z])=>[x,y+height,z];
  m.beam(lift(a),lift(b),.064,chalk,3);
  for(let i=0;i<=steps;i++){
    const p=mix(a,b,i/steps);
    m.beam(p,mix(p,lift(p),.986),.049,0xdddeda,3);
  }
}
function steelStair(m,x,z,y,h,w,d,n) {
  for(let i=0;i<n;i++){
    const a=y+h*i/n,b=y+h*(i+1)/n,k=i%2?-1:1;
    const u=x+k*w*.25,p=[u,a,z-k*d/2],q=[u,b,z+k*d/2];
    if(m.near){
      const edge=([x,y,z],s)=>[x+s*w*.223,y,z];
      for(const s of both){
        m.beam(edge(p,s),edge(q,s),.113,0x9eaeae);
        if(s===k)guard(m,edge(p,s),edge(q,s),.912,4);
      }
      const t=max(6,round((b-a)/.2));
      for(let j=0;j<t;j++){
        const v=mix(p,q,(j+1)/t),r=mix(p,q,j/t);
        m.face(edge([r[0],v[1],r[2]],-1),edge([r[0],v[1],r[2]],1),edge(v,1),edge(v,-1),ash);
      }
      m.box(x,z+k*(d/2+.52),w,1.08,b-.145,b,chalk);
      guard(m,[x-.5*w,b,z+k*(d/2+1)],[x+.5*w,b,z+k*(d/2+1)],.91,2);
    }else{
      const e=w*.216;
      m.face([u-e,a,p[2]],[u+e,a,p[2]],[u+e,b,q[2]],[u-e,b,q[2]],0xa9b7b8);
    }
  }
}
function divePool(m) {
  // w1109229344 is mapped as an intermittent basin. Model the summer
  // water inside its own rim instead of raising the neighbouring inlet.
  const x=176.75,z=90.55,w=16.55,d=16.14;
  m.rect(x,z,w+.55,d+.55,1.62);
  m.box(x,z,w+.51,d+.51,.041,.257,0xf3efdf);
  m.box(x,z,w,d,.221,.296,0x268894,0,1,1,0x4aabc3);
  if(m.near)for(const s of both){
    m.box(x+s*(w*.5+.048),z,.21,d+.36,.218,.36,0xdbe6d9);
    m.box(x,z+s*(d*.5+.048),w-.207,.21,.19,.36,0xe5ece3);
    m.box(x+s*4.4,z,.156,d-.36,.258,.337,0x297f9b);
  }
  at(m,186.84,90.13,-2.4,()=>{
    m.rect(1.18,0,6.22,11.13,11.65);
    m.box(-.41,0,1.21,3.02,.036,10.04,0x77b2c5);
    m.box(-1.09,0,.36,3.18,.042,10.16,0x357e9e);
    steelStair(m,2.12,0,.084,10.12,3.26,6.04,5);
    for(const s of both){
      m.beam([.43,.024,s*4.08],[.43,10.21,s*4.08],.19,chalk);
      m.beam([3.88,.024,s*4.08],[3.88,10.21,s*4.08],.19,chalk);
    }
    for(let i=0;i<3;i++){
      const h=[3.36,6.16,10.19][i],v=[-2.33,2.22,.16][i],x=-6.93+i*.59;
      m.box((x+1.47)/2,v,1.47-x,2.02,h-.18,h,0x93b3c4,0,1,1,chalk);
      m.box(.24,0,2.49,6.72,h-.251,h+.037,0xe1e9e2);
      if(m.near)for(const s of both){
        m.beam([-.68,h-1.84,v*.51],[x+1.83,h-.139,v+.72*s],.196,chalk);
        guard(m,[x+1.21,h,v+s*.944],[.46,h,v+s*.944],1.04,6);
      }
    }
    if(m.near){
      guard(m,[3.96,10.21,-4.14],[3.96,10.21,4.14],.96,7);
      for(const k of both)m.beam([-.21,10.17,k*1.93],[-.21,11.17,k*1.93],.078,chalk);
    }
  });
}
function playPool(m) {
  // Three lobes and a projecting artificial rock face. Its dark recess
  // and pale edges are visible from both banks. No waterfall is assumed.
  const x=140.66,z=112.2,n=m.near?48:18;
  const edge=(i,y,dr=0)=>{
    const a=i*TAU/n,t=1+.169*cos(a*3+.25)+.064*cos(a*6-.45)+.167*max(0,cos(a-.59))**12;
    return [x+(11.18*t+dr)*cos(a),y,z+(12.18*t+dr)*sin(a)];
  };
  m.block(Array.from({length:18},(_,i)=>{const [a,,b]=edge(n*i/18,0,.38);return [a,b];}),1.61);
  for(let i=0;i<n;i++){
    const a=edge(i,.265),b=edge(i+1,.265),c=edge(i,.35,.488),d=edge(i+1,.35,.488);
    m.tri([x,.263,z],b,a,i%4?0x5ac6d1:0x61c7ce);
    m.face(a,b,d,c,i%3?chalk:0xf8f6e8);
    m.face(c,d,edge(i+1,.055,.536),edge(i,.055,.536),0xb3bfb5);
  }
  if(m.near)for(const [cx,cz,r] of [[134,105.71,3.7],[134,120.12,4.46],[143,112.14,3.54]]){
    for(let i=0;i<16;i++){
      const arc=(k,s)=>polar(cx,cz,.301,r+s,k*PI/8);
      m.face(arc(i,0),arc(i+1,0),arc(i+1,.228),arc(i,.228),0x8fe0d8);
    }
  }
  at(m,133.87,126.27,-17,()=>{
    m.rect(0,.54,10.1,4.12,4.4);
    m.box(0,.53,6.33,1.8,.078,2.71,0x504943);
    for(const [x,z,w,h] of [[-4,.88,1.62,2.67],[-2.66,.52,1.13,3.98],[-1.46,1.21,1.16,3.78],
      [.1,.89,1.65,4.31],[1.82,.6,1.56,3.88],[3.24,.49,1.45,2.88],[4.22,.74,1.05,2.35]]){
      const c=abs(x)<2?0xb9b3a4:0x9b9587;
      const base=abs(x)<2?2.21:.11;
      const a=i=>polar(x,z,base,w,i*TAU/5+x),b=i=>polar(x+.23,z,h-.374,w*.713,i*TAU/5+x+.35);
      for(let j=0;j<5;j++){
        m.face(a(j),a(j+1),b(j+1),b(j),tint(c,.82+.063*j));
        m.tri(b(j),b(j+1),[x-.32,h,z-.14],tint(c,1.04));
      }
    }
  });
}
// Five separate flumes. Both the run-out and the brow flatten, and the
// intermediate knuckle moves the outer guard a little further inland.
function rainbow(m) {
  const colors=[0x208ace,0xf6932d,0xf4cf36,0x3ea676,0xda3f46];
  const pitch=1.87;
  const profile=[[0,.68,0],[2.2,.71,.08],[4.6,.96,.28],[7.6,1.84,.61],
    [11.8,3.44,1.37],[16.6,4.51,1.89],[22.3,4.83,1.92],[26.8,5.25,1.66],
    [30.6,6.16,1.26],[35.4,8.31,.61],[40.5,10.59,.24],[43.6,11.54,.08],[46.4,11.91,0]];
  at(m,150.41,117.62,21.9,()=>{
    const count=profile.length;
    const p=([u,y,z],v,h=0)=>[u,y+h,z+v];
    for(let i=1;i<count;i++){
      const a=profile[i-1],b=profile[i];
      m.rect((a[0]+b[0])/2,(a[2]+b[2])/2,b[0]-a[0],9.62+abs(a[2]-b[2]),b[1]+.39,
        a[1]>2.05?a[1]-.41:undefined);
      for(let j=0;j<5;j++){
        const u=pitch*(j-2.5),v=u+pitch,c=colors[j];
        if(!m.near){
          m.face(p(a,u),p(a,v),p(b,v),p(b,u),c);
          continue;
        }
        const l=u+.069,r=v-.069;
        m.face(p(a,l),p(a,r),p(b,r),p(b,l),c);
        for(const k of both){
          const t=k<0?l:r,q=t+.065*k;
          m.face(p(a,t),p(a,q,.296),p(b,q,.296),p(b,t),tint(c,1.12));
        }
      }
      for(const k of both){
        const r=pitch*2.5*k,s=r+.14*k;
        m.face(p(a,r,.302),p(a,s,.34),p(b,s,.34),p(b,r,.302),chalk);
        m.face(p(a,s,.34),p(a,s,-.199),p(b,s,-.199),p(b,s,.34),chalk);
      }
      if(!m.near)continue;
      m.face(p(a,-4.78,-.189),p(a,4.78,-.189),p(b,4.78,-.189),p(b,-4.78,-.189),0x9aadaa);
      for(let j=1;j<5;j++){
        const t=pitch*(j-2.5);
        m.beam(p(a,t,.296),p(b,t,.296),.088,chalk);
      }
    }
    // Leave real clearance between the high X braces. Only the low
    // triangles below head height interrupt a pass under the flumes.
    const brace=(a,b,width,color)=>{
      m.beam(a,b,width,color);
      if(a[1]>2.04)return;
      const q=mix(a,b,min(1,(2.04-a[1])/(b[1]-a[1])));
      const u=q[0]-a[0],v=q[2]-a[2],length=hypot(u,v);
      m.frame(a[0],a[2],Math.atan2(v,u),()=>m.rect(length/2,0,length,width+.054,q[1]));
    };
    for(const i of [3,5,7,9,11]){
      const [x,h,z]=profile[i];
      for(const k of both){
        m.rect(x,z+3.89*k,.33,.32,h);
        m.beam([x,.039,z+3.89*k],[x,h-.25,z+3.89*k],.233,ash);
        if(m.near&&i>3){
          brace([x,h*.32,z+3.89*k],[x,h-.36,z+1.56*k],.114,chalk);
          const [u,y,v]=profile[i-2];
          brace([u,.19,v+3.89*k],[x,h-.33,z+3.89*k],.105,ash);
          brace([x,.27,z+3.89*k],[u,y-.31,v+3.89*k],.106,grey);
        }
      }
      m.box(x,z,.33,9.54,h-.421,h-.161,0xe0e4df);
    }
    m.rect(49.36,0,5.98,10.13,13.31);
    m.box(49.24,0,5.72,10.17,11.57,11.95,0xc4c7bf);
    for(const k of both){
      guard(m,[46.63,11.89,4.99*k],[51.98,11.89,4.99*k],1.03,5);
      for(const x of [46.68,51.86])
        m.beam([x,.043,k*4.86],[x,11.67,k*4.86],.201,grey);
      if(m.near)m.beam([46.68,k===1?.16:11.54,k*4.86],[51.86,k===1?11.54:.16,k*4.86],.153,ash);
    }
    guard(m,[51.96,11.9,-5.01],[51.96,11.9,5.01],1.03,8);
    steelStair(m,49.31,0,.081,11.821,4.52,7.84,6);
    if(!m.near)return;
    for(let j=-2;j<=2;j++){
      const z=j*pitch;
      m.beam([46.6,12.78,z-.59],[46.6,12.78,z+.59],.08,ash);
      for(const s of both)m.beam([46.6,11.84,z+.59*s],[46.6,12.78,z+.59*s],.067,chalk);
    }
  });
}
function chute(m,line,hue) {
  const n=m.near?5:2;
  const rows=line.map(([x,y,z],i)=>{
    const [u,,v]=line[max(i-1,0)],[a,,b]=line[min(i+1,line.length-1)],l=hypot(a-u,b-v);
    return Array.from({length:n+1},(_,k)=>{
      const t=PI*k/n,r=.681*cos(t);
      return [x+r*(b-v)/l,y+.604*(1-sin(t)),z-r*(a-u)/l];
    });
  });
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    for(let j=1;j<=n;j++)m.face(a[j-1],a[j],b[j],b[j-1],tint(hue,.884+.072*(j%4)));
    if(m.near)for(const k of [0,n])m.beam(a[k],b[k],.052,tint(hue,1.27),3);
  }
}
function spirals(m) {
  const n=m.near?33:14;
  for(const k of [0,1]){
    const r=7.63+k*.931,top=9.02+k*1.805,low=1.36+k*1.35;
    const points=Array.from({length:n+1},(_,i)=>{
      const t=i/n;
      return polar(164.21,105.61,top+(low-top)*t,r,t*PI*2.5);
    });
    points.unshift([171.84+k*.931,top+.058,102.82]);
    points.push([160.68,low-.21,112.97+1.16*k],[157.9,.83+1.17*k,111.86+2.04*k],
      [155.25,.632+.655*k,109.9+2.63*k],[152.64,.59+.239*k,108.46+2.97*k],
      [150.69,.539,108.42+3.06*k]);
    chute(m,points,k?0x7eb944:0x268acf);
  }
  m.block(Array.from({length:16},(_,i)=>{
    const [x,,z]=polar(164.21,105.61,0,9.22,i*TAU/16);
    return [x,z];
  }),11.42);
  m.rect(155.11,110.81,5.88,5.38,3.14);
  for(let i=0;i<7;i++){
    const a=i*TAU/7+.11,h=11-.923*i;
    const p=y=>polar(164.21,105.61,y,8.13,a);
    const [x,,z]=p(0);
    m.beam(p(.043),p(h+.087),.273,0xe4e7e3,m.near?5:3);
    if(m.near){
      m.disc(x,z,.286,.05,.433,0xb7bbbb,7);
      for(const y of [h-2.65,h-.31])if(y>0){
        m.beam(polar(164.21,105.61,y,7.01,a),polar(164.21,105.61,y,9.27,a),.127,chalk);
      }
    }
  }
  m.rect(174.38,104.06,6.61,8.84,11.99);
  m.box(174.53,101.79,6.3,3.26,10.59,10.871,ash);
  steelStair(m,176.14,104.96,.094,10.74,2.72,4.71,6);
  for(const x of [171.54,177.57])for(const z of [100.29,103.26])m.beam([x,.03,z],[x,10.74,z],.187,ash);
  guard(m,[171.53,10.85,100.3],[177.61,10.85,100.3],.936,6);
  if(!m.near)return;
  m.box(172.6,101.77,2.47,3.66,8.803,9.116,chalk);
  for(const z of [100.04,103.54]){
    guard(m,[171.47,9.114,z],[173.64,9.114,z],.891,2);
  }
}
// The pale figure-of-eight marker in front of the slides is open through
// both loops. Separate the blue inset from the broader concrete surround.
function loops(m,x,z,y,scale,color,linked) {
  const n=m.near?20:9;
  const pt=(i,r,h)=>[x+r*scale*sin(i*TAU/n),y+r*scale*cos(i*TAU/n),z+h*scale];
  const r=linked?.584:.804;
  for(let i=0;i<n;i++){
    if(!m.near){
      m.face(pt(i,1,0),pt(i+1,1,0),pt(i+1,r,0),pt(i,r,0),color);
      continue;
    }
    for(const k of both){
      const h=k*.121;
      m.face(pt(i,1,h),pt(i+1,1,h),pt(i+1,r,h),pt(i,r,h),color);
    }
    for(const t of [r,1]){
      m.face(pt(i,t,-.121),pt(i+1,t,-.121),pt(i+1,t,.121),pt(i,t,.121),
        linked&&i<6?0x77b4ca:t===1?tint(color,.89):tint(color,.682));
    }
  }
}
function marker(m) {
  at(m,151.74,89.72,86,()=>{
    m.rect(0,0,3.99,1.37,8.79);
    m.box(0,0,3.91,1.34,-1.53,.422,grey);
    m.box(0,0,3.65,1.19,.396,.654,ash);
    for(const k of both){
      m.beam([k*1.56,.617,0],[k*1.05,2.22,0],.392,chalk);
      m.beam([k*1.11,3.32,0],[k*.52,4.9,0],.337,0xd6dedb);
    }
    loops(m,0,0,2.914,1.39,0xdde4de,true);
    loops(m,0,0,6.419,2.014,chalk,true);
    if(m.near)for(const k of both){
      m.beam([k*.59,4.43,0],[k*1.31,6.06,0],.212,0x9abcc4);
      m.box(0,k*.244,.58,.084,4.23,4.97,0x8fbfc6);
    }
  });
}
function changingRooms(m) {
  // Two low parallel barrel roofs on the side nearest the road.
  at(m,147,142.16,-4.3,()=>{
    m.rect(0,0,23.21,6.2,4.99);
    m.box(0,0,23.11,6.06,.038,3.24,0x5b99b6);
    for(const s of both){
      const x=s*6.08,n=m.near?12:4;
      const curve=(i,z,h=0)=>{
        const t=(i/n-.5)*PI;
        return [x+6.04*sin(t),2.55+1.96*cos(t)+h,z];
      };
      for(let i=0;i<n;i++){
        m.face(curve(i,-4.58),curve(i+1,-4.58),curve(i+1,4.42),curve(i,4.42),
          i%3?0x6995aa:0x86adbb);
        for(const k of both){
          const z=k<0?-4.58:4.42;
          m.face(curve(i,z),curve(i+1,z),curve(i+1,z,-.241),curve(i,z,-.241),chalk);
          m.tri(curve(i,3.031*k),curve(i+1,3.031*k),[x,2.11,3.031*k],0x6e9eb8);
        }
      }
      if(!m.near)continue;
      for(const k of both){
        m.box(x+5.72*k,-4.33,.173,.174,.044,3.21,chalk);
        m.rect(x+5.72*k,-4.33,.23,.23,3.27);
        for(let i=-2;i<=2;i++){
          const u=x+i*2.08,z=3.093*k,b=i===0?.16:1.34;
          m.face([u-.744,b,z],[u+.744,b,z],[u+.744,2.51,z],[u-.744,2.51,z],
            0xfffef6,TEX.screen,i===0?door:window);
          m.box(u,z,1.63,.13,b-.073,b+.023,0xc2d0c9);
        }
      }
      m.box(11.66*s,0,.22,6.34,.083,.474,0x376581);
      m.box(11.64*s,0,.187,6.31,2.52,2.69,chalk);
      for(const t of [-1.61,0,1.61]){
        m.face([11.62*s,1.15,t-.55],[11.62*s,1.15,t+.55],
          [11.62*s,2.39,t+.55],[11.62*s,2.39,t-.55],chalk,TEX.screen,window);
      }
    }
  });
}
// Distant flecks visible beyond the leaf roof. The sampled pond surface
// is level here at 0.50 m absolute. Suppress the leaves in winter.
function pondLeaves(m) {
  if(!m.near)return;
  m.foliage(()=>{
    for(const [x,z] of [[162.51,242.38],[171.19,251.04],[176.38,247.52],[180.46,254.41]]){
      for(let i=0;i<13;i++){
        const a=i*2.4+x,r=.793*Math.sqrt(i);
        const u=x+1.26*r*cos(a),v=z+.873*r*sin(a),size=.209+.059*sin(i+x);
        const p=j=>polar(u,v,-.968,size,a+1.129*j);
        for(let j=0;j<5;j++)m.tri([u,-.924,v],p(j),p(j+1),i%3?0x879956:0xb0b56f);
      }
    }
  });
}
function forecourt(m) {
  if(!m.near){
    // Match the existing near paving in the coast module at flight range.
    m.face([-51.42,.023,60.24],[52.02,.023,60.24],[52.02,.023,17.14],[-51.42,.023,17.14],0xb4b6b4);
  }
  // Eight mapped quadrants w1080204013 through 4017 and w1080204765
  // through 4767. Leave the paths around the existing circles clear.
  for(const [x,z] of [[33.05,34.28],[34.43,68.03]])at(m,x,z,-3,()=>{
    for(const s of both)for(const k of both){
      const h=z<35&&k<0?10.45:11.62;
      if(!m.near){
        m.face([s*1.22,.114,k*1.22],[s*11.49,.114,k*1.22],[s*11.49,.114,k*h],
          [s*1.22,.114,k*h],0x5c783d);
        continue;
      }
      const outline=[[1.32,h],[11.41,h],[11.41,1.33],[6.93,1.33]];
      for(let i=1;i<5;i++){
        const a=.177+i*.305;
        outline.push([7.04*cos(a),7.04*sin(a)]);
      }
      const p=outline.map(([a,b])=>[s*a,k*b]);
      m.block(p,.758);
      const center=[s*7.74,.088,k*7.74];
      for(let i=0;i<p.length;i++){
        const a=p[i],b=p[(i+1)%p.length];
        m.tri(level(a,.088),level(b,.088),center,0x679142);
        m.face(level(a,-.101),level(b,-.101),level(b,.17),level(a,.17),0x9d9982);
        m.beam(level(a,.22),level(b,.22),.251,0x375930);
      }
      shrub(m,8.16*s,7.91*k,1.39,1.99,x);
      shrub(m,10.1*s,6.79*k,.99,.91,z);
      for(let j=-2;j<=2;j++){
        const t=6.45+.694*j;
        const center=[t*s,.48+.064*sin(j),(h-1.44)*k],color=j%2?0xd8ac38:0xf1d272;
        for(let i=0;i<5;i++){
          const p=q=>polar(center[0],center[2],.036,.491,(i+q)*TAU/5);
          m.tri(p(0),p(1),center,color);
        }
      }
    }
  });
  if(!m.near)return;
  for(const z of [33.56,67.42]){
    for(let i=0;i<10;i++){
      const a=z+(i-4.5)*1.73,x=52.22;
      m.rect(x,a,.29,.29,9.64);
      m.beam([x,-.64,a],[x,9.31,a],.069,0xe0e1d6);
      m.disc(x,a,.104,9.311,9.49,0xbfa469,5);
      m.disc(x,a,.208,-.16,.288,grey,6);
    }
  }
  at(m,48.74,73.09,90,()=>{
    m.rect(0,0,7.37,1.1,2.6);
    m.box(0,0,7.37,1.12,-.24,.239,ash);
    for(let i=-1;i<=1;i++)loops(m,i*2.21,.09*i,1.443,i?1.03:1.22,
      [0xb33b2e,0xe8b339,0x328455][i+1],false);
  });
}
export function shoreGarden(m) {
  shoulders(m);
  upperWalk(m);
  southWalk(m);
  leafPavilion(m);
  court(m);
  playPool(m);
  divePool(m);
  marker(m);
  rainbow(m);
  spirals(m);
  changingRooms(m);
  forecourt(m);
  groves(m);
  pondLeaves(m);
}

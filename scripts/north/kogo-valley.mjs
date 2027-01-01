// Exterior remains only. The 10 m samples below follow the delivered terrain.
// Positions in metres. Local +Z faces the approach on the mountain.
// No stonework from a separate historical period fills the ruined openings.
import {sin,cos,PI,TAU,DEG,TEX,tint,mix,min,max,hypot} from './model-kit.mjs';

const granite=TEX.tower, river=TEX.station, mountain=TEX.clock;
const pairs=[-1,1];
const noise=n=>.5+.5*sin(n*3.7711+cos(n*7.151+2.13)*8.483);
const tone=(c,n,t=.14)=>tint(c,1+t*(noise(n)-.5));
const lerp=(a,b,t)=>a+(b-a)*t;
const uv=(x,y)=>[(x-2.304)/251.392,(253.696-y)/251.392];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const cut=patch(7,7,144,144), drain=patch(164,6,86,145);
const dust=patch(6,165,145,85), course=patch(162,162,88,88);
const sample=(s,w=89,h=38)=>patch(7+noise(s)*(144-w),7+noise(s+9)*(144-h),w,h);
function panel(m,a,b,c,d,color,tex,art=cut) {
  if(tex)m.face(a,b,c,d,color,tex,art);
  else m.face(a,b,c,d,color);
}
function lid(m,x,z,w,d,y,color,tex=0,art=dust) {
  panel(m,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],color,tex,art);
}

// Strata, worn corners and a top chipped out of the original block.
// Kept polygonal even at close range. The same outer points survive winter.
function outcrop(m,x,z,y,rx,rz,h,color,seed,tex=0,n=6,lean=.13) {
  const loop=(row,height,r,drift)=>Array.from({length:n},(_,i)=>{
    const s=seed*2.23+i*3.21,a=seed+i*TAU/n;
    const f=(.83+.226*noise(s))*r*(.916+.115*noise(row*5+s));
    return [x+rx*(f*cos(a)+drift*lean),y+h*(height+.129*(noise(row+s*3)-.5)),z+rz*(f*sin(a)-drift*.092)];
  });
  const rings=[loop(0,.007,.76,-.35),loop(1,.44,1,0),loop(2,.864,.7,.77)];
  const top=[x+rx*lean,y+h,z-.11*rz];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let k=0;k<2;k++){
      const a=rings[k],b=rings[k+1];
      const c=tint(tone(color,seed+3*i+11*k,.24),k?.99:.83);
      panel(m,a[j],a[i],b[i],b[j],c,tex,tex?sample(seed+i+k):cut);
    }
    m.tri(rings[2][j],rings[2][i],top,tone(color,seed-i),tex,cut);
  }
}

// A compact canopy with solid branches behind the deciduous draw range.
function tuft(m,x,z,y,rx,rz,h,color,seed,n=6,full=m.near) {
  const q=[];
  for(let i=0;i<n;i++){
    const a=seed+i*TAU/n,k=.87+.23*noise(i+seed);
    q.push([x+rx*cos(a)*k,y+h*(.39+.19*noise(i-seed)),z+rz*sin(a)*k]);
  }
  const tip=[x+rx*.137,y+h,z-rz*.099],foot=[x-rx*.12,y,z+rz*.052];
  const upper=full?q.map(([a,b,c],j)=>{
    const w=.79+.24*noise(seed+7*j);
    return [x+(a-x)*w+.12*rx,y+(.74+.097*noise(seed+j))*h,z+(c-z)*w-.053*rz];
  }):null;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=q[i],b=q[j];
    m.tri(b,foot,a,tone(tint(color,.74),i*3+seed,.204));
    if(upper) {
      m.tri(b,a,upper[i],tone(tint(color,.94),i*1.7+seed,.26));
      m.tri(b,upper[i],upper[j],tone(color,i*2.59+seed,.3));
    }
    m.tri(upper?upper[j]:b,upper?upper[i]:a,tip,tone(color,i*2.91+seed,.22));
  }
}

function tree(m,x,z,y,h,seed,evergreen=false,lean=0,fine=false) {
  const dark=evergreen?0x55453c:0x635442;
  const bark=tone(dark,seed,.25),leaf=tone(evergreen?0x48613e:0x668341,seed*5,.35);
  const a=[x,y-.25,z],b=[x+.091+lean*.4,y+h*.36,z+.036];
  const c=[x+lean,y+h*.73,z+.06],w=max(.133,h*.048);
  if(m.near){
    m.beam(a,b,w,bark,6);m.beam(b,c,w*.67,bark,5);
    for(let i=0;i<4;i++){
      const d=seed+i*1.561;
      m.beam([x,y+.14,z],[x+cos(d)*w*1.61,y-.036,z+sin(d)*w*1.6],w*.45,tint(bark,.85),4);
    }
  }else m.beam(a,c,w*.84,bark);
  m.rect(x+lean*.21,z+.023,w+.088,w+.07,y+.72*h);
  // Keep the trailing camera out of low branches over the path. The
  // underside clears a visitor on foot, leaving the trunk as the obstacle.
  if(h>4.2)m.block(Array.from({length:8},(_,j)=>{
    const a=(j+.5)*PI/4;
    return [x+lean*.57+h*.393*cos(a),z+.04+h*.39*sin(a)];
  }),y+h*.899,y+max(2.1,h*.347));
  const count=evergreen?6:5;
  for(let i=0;i<count;i++){
    const a=seed+2.42*i,f=i/(count-1),r=(.178-.081*f)*h;
    const u=[x+lean*(.32+.55*f),y+h*(.275+.368*f),z+.041];
    const v=[u[0]+cos(a)*r,u[1]+.12*h,u[2]+sin(a)*r];
    const t=[v[0]+cos(a+.75)*r*.25,v[1]+h*(.092+.047*f),v[2]+sin(a+.75)*r*.25];
    if(m.near){
      m.beam(u,v,max(.067,w*(.46-.14*f)),bark);
      m.beam(v,t,max(.05,.294*w),bark,3);
      m.beam(mix(u,v,.59),[v[0]-.43*r*sin(a),v[1]+h*.101,v[2]+.43*r*cos(a)],max(.052,w*.264),bark,3);
    }else if(fine||i%2===0)m.beam(u,t,w*(fine?.613:.4),bark,3);
    if(!m.near&&!fine)continue;
    const block=()=>{
      const height=h*(evergreen?.26:.326),Y=v[1]-h*.071;
      const w=h*(.203-.026*f)*(m.near?1:1.072);
      tuft(m,v[0],v[2],Y,w,w*.93,height,tone(leaf,i),seed+i*2.28,m.near?7:4,true);
      if(m.near)tuft(m,v[0]-.36*r*sin(a),v[2]+.36*r*cos(a),Y+h*.07,w*.713,w*.76,height*.882,tone(leaf,i+6),seed+i*1.49,5);
    };
    if(evergreen)m.turf(block);else m.foliage(block);
  }
  const crown=()=>{
    if(m.near||fine)tuft(m,c[0],c[2],y+h*.602,h*.198,h*.192,h*.4,tint(leaf,1.1),seed+5,m.near?7:5,true);
    else {
      tuft(m,x+lean*.52,z,y+h*.34,h*.35,h*.33,h*.57,leaf,seed);
      tuft(m,x+lean,z+.05,y+h*.55,h*.24,h*.24,h*.454,tint(leaf,1.04),seed+1.96);
    }
  };
  if(evergreen)m.turf(crown);else m.foliage(crown);
}

function bush(m,x,z,y,w,h,seed,fine=false) {
  const color=tone(0x6a813f,seed,.29);
  m.turf(()=>{
    const profile=fine&&!m.near;
    tuft(m,x,z,y-.152,profile?w*1.1:w,w*(profile?.781:.76),h+.168,color,seed,7,fine||m.near);
    if(m.near)for(const s of pairs)tuft(m,x+s*w*.44,z+s*.152*w,y-.061,w*.67,w*.58,h*.849,
      tone(color,s+seed),seed+s,6);
  });
  if(h>.35)m.rect(x,z,w*1.62,w*1.16,y+h*.92);
}
function sedge(m,x,z,y,size,seed) {
  if(!m.near)return;
  m.turf(()=>{
    const blades=size<.115?5:6;
    for(let i=0;i<blades;i++){
      const a=seed+(blades===5?TAU/5:2.4)*i,f=.59+.54*noise(a);
      const dx=size*cos(a),dz=size*sin(a);
      m.tri([x+.21*dx+.174*dz,y-.03,z+.21*dz-.174*dx],
        [x+.21*dx-.174*dz,y-.03,z+.21*dz+.174*dx],
        [x+.77*dx,y+size*f,z+.77*dz],tone(0x8a904b,seed+i*3,.47));
    }
  });
}
// Heights in decimetres, relative to the three origins. These small
// dry patches use the same diagonal as the 10 m terrain. They only
// anchor the trails and stones during model generation.
function slope(yaw,x0,z0,grid) {
  const c=cos(yaw*DEG),s=sin(yaw*DEG);
  return (x,z)=>{
    const u=(x*c-z*s+x0)/10,v=(x*s+z*c+z0)/10;
    const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
    const p=grid[j][i],q=grid[j][i+1],r=grid[j+1][i],t=grid[j+1][i+1];
    return .1*(a+b<1?p+(q-p)*a+(r-p)*b:t+(r-t)*(1-a)+(q-t)*(1-b));
  };
}
const gardenHeight=slope(22.34,22.36061,24.3915,[
  [22,20,18,15,13,9],
  [17,14,11,8,5,0],
  [12,8,0,0,-4,-8],
  [7,0,0,-8,-13,-17],
  [2,-4,-9,-15,-20,-24],
  [-3,-9,-15,-22,-28,-32]
]);
const bankHeight=slope(-14.75,35.39765,44.92347,[
  [-75,-69,-64,-59,-54,-49,-45,-40,-33,-27,-20,-14,-2,9],
  [-55,-50,-45,-40,-37,-35,-34,-34,-35,-38,-23,-10,0,10],
  [-45,-40,-36,-34,-36,-38,-41,-42,-42,-42,-26,-4,-1,8],
  [-35,-31,-40,-42,-42,-42,-42,-42,-42,-42,0,-1,-2,5],
  [-25,-31,-42,-42,-42,-42,-42,-20,0,0,0,-1,-2,2],
  [-15,-22,-42,-42,-36,0,0,0,0,0,0,0,-2,0],
  [-19,-18,-41,-42,-42,0,0,0,0,0,0,0,-1,1],
  [-22,-16,-34,-42,-42,0,0,0,0,0,0,0,0,1],
  [-26,-17,-28,-42,-42,-14,0,0,0,0,0,0,0,1],
  [-30,-20,-21,-42,-42,-18,0,0,0,0,0,0,0,1],
  [-27,-17,-12,-37,-34,0,0,0,0,0,0,0,0,0],
  [-23,-14,-4,-1,2,1,0,0,1,0,0,-2,-3,-4],
  [-20,-11,-2,8,6,3,1,0,-1,-2,-3,-4,-5,-7]
]);
const passHeight=slope(-17.5,34.00812,47.8355,[
  [173,131,134,136,139,142,164,186,209,231],
  [153,107,103,100,96,92,116,140,163,187],
  [131,83,79,74,69,65,89,113,137,161],
  [110,60,54,48,43,37,61,86,110,135],
  [88,36,29,23,16,10,34,59,84,108],
  [66,12,5,-3,-10,-18,7,32,57,82],
  [55,3,-6,-15,-25,-34,-11,12,35,58],
  [45,-5,-17,-28,-39,-50,-29,-8,13,35],
  [35,-14,-27,-40,-54,-67,-47,-28,-9,11],
  [25,-23,-38,-53,-68,-83,-65,-48,-30,-13]
]);
// Faint ground traces follow the local grade. The edges taper into
// loose gravel instead of adding a raised footway to a sloping site.
function trail(m,tile,terrain,tracks,color,seed=0,lift=.049) {
  const density=m.near?.634:1.24;
  const center=[];
  for(let i=1;i<tracks.length;i++){
    const a=tracks[i-1],b=tracks[i],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/density);
    for(let j=0;j<n;j++)center.push(mix(a,b,j/n));
  }
  center.push(tracks.at(-1));
  const n=center.length;
  const row=center.map(([x,z,w],i)=>{
    const a=center[max(i-1,0)],b=center[min(i+1,n-1)];
    const len=hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(b[1]-a[1])/len,dz=(a[0]-b[0])/len;
    return [-1,-.66,0,.66,1].map((f,j)=>{
      const q=noise(i*2.19+j*4.34+seed),d=w*f*(1+q*.24-.12);
      const u=x+dx*d,v=z+dz*d;
      const y=terrain(u,v)+lift-(j===0||j===4?.024:0);
      return [u,y,v];
    });
  });
  for(let i=1;i<n;i++){
    const a=row[i-1],b=row[i];
    for(let j=0;j<4;j++){
      const margin=j===0||j===3;
      const draw=()=>panel(m,b[j],b[j+1],a[j+1],a[j],tone(tint(color,margin?.923:1),i+j*1.12,.06),tile,dust);
      if(tile===mountain&&margin)m.turf(draw);else draw();
    }
    if(m.near)for(const j of [0,4]){
      const k=seed+41*i+j;
      const p=mix(a[j],b[j],.24+noise(k)*.51);
      const x=p[0]+.15*(j===0?-1:1),z=p[2]+noise(k+8)*.13;
      const y=terrain(x,z);
      if(noise(k-13)<.55)sedge(m,x,z,y,tile===mountain?.101:.139,k);
      if(noise(k+4)<.68){
        const r=.084+.063*noise(k+17);
        outcrop(m,x,z,y-.047,r,r*.73,r*.92,tone(0xb9a891,k),k,0,5);
      }
    }
  }
}

function groundcover(m,terrain,x,z,w,d,seed) {
  m.turf(()=>{
    const mid=[x,terrain(x,z)+.091,z],n=m.near?19:8;
    const q=Array.from({length:n},(_,i)=>{
      const r=seed+TAU*i/n,v=.878+noise(i*7+seed)*.202;
      const u=x+cos(r)*w*v,b=z+sin(r)*d*v;
      return [u,terrain(u,b)+.032,b];
    });
    for(let i=0;i<n;i++)m.tri(mid,q[(i+1)%n],q[i],tone(0x838746,i+seed,.26));
  });
  if(m.near)for(let i=0;i<9;i++){
    const a=seed+2.4*i,r=.69+.29*noise(i-seed);
    const u=x+w*cos(a)*r,v=z+d*sin(a)*r;
    sedge(m,u,v,terrain(u,v)+.033,.204,seed+i);
  }
}
// Haeju. The exposed square cap is visible in the colour photograph.
// The historical finial and the missing bells are intentionally absent.
const rockGrey=0xc9c5b9, rockWarm=0xd2cbbd;
function squarePoint(i,x,h,z) {
  return [[x,h,z],[z,h,-x],[-x,h,-z],[-z,h,x]][i];
}

// Each loop defines a stone shoulder. Roof corners lift in two stages
// while the underside of the stepped bearing stays level.
function moulding(m,rings,curved=false,cap=false) {
  const u=curved?(m.near?[-1,-.71,-.38,0,.38,.71,1]:[-1,0,1]):[-1,1];
  const contour=(i,[y,w,c,lift=0],t)=>squarePoint(i,t*w/2,y+lift*t*t*t*t,w/2);
  for(let i=0;i<4;i++){
    for(let k=1;k<rings.length;k++){
      const a=rings[k-1],b=rings[k],col=tone(b[2],a[0]*6+i,.068);
      for(let j=1;j<u.length;j++){
        const l=u[j-1],r=u[j],x=83+l*68;
        const art=curved?patch(x,24+noise(k+i*4)*54,(r-l)*68,17+(b[0]-a[0])*135):sample(i*3.7+k+8*b[0],138,33);
        panel(m,contour(i,a,l),contour(i,a,r),contour(i,b,r),contour(i,b,l),col,granite,art);
      }
    }
  }
  const [y,w,c]=rings.at(-1);
  if(cap)lid(m,0,0,w,w,y,c,granite,cut);
}

function carvedPier(m,y,h,w,middle=false) {
  if(!m.near){
    moulding(m,[[y,w],[y+h,w,rockWarm]]);return;
  }
  const d=w/2,t=min(.106,w*.156),a=middle?.046:.033;
  const points=[[-d,d],[-d+t,d],[-d+t,d-a]];
  if(middle)points.push([-.063,d-a],[-.063,d],[.063,d],[.063,d-a]);
  points.push([d-t,d-a],[d-t,d],[d,d]);
  for(let i=0;i<4;i++){
    const p=(j,H)=>squarePoint(i,points[j][0],H,points[j][1]);
    for(let j=1;j<points.length;j++){
      const deep=points[j][1]<d&&points[j-1][1]<d;
      const end=points[j][0]===points[j-1][0];
      const c=end?0x968878:deep?0xcfc5b2:0xd6ccb7;
      panel(m,p(j-1,y),p(j,y),p(j,y+h),p(j-1,y+h),tone(c,i*5+j),granite,deep?drain:sample(i*5+j,28,102));
    }
  }
}

function capstone(m,y,neck,w,rise,level) {
  const next=level===4?.349:[.686,.596,.47,.354][level];
  const bevel=[.103,.095,.088,.079,.05][level],r=level<3?5:4;
  const tip=y+rise,bearing=y+rise*.49;
  const rings=[[y,neck]];
  if(m.near){
    const outer=w*.805;
    for(let j=0;j<r;j++){
      const lo=y+j*(bearing-y)/r,up=y+(j+1)*(bearing-y)/r;
      const span=lerp(neck,outer,(j+1)/r);
      rings.push([lo,span,0x7d7364],[up,span,tone(0xc7b9a5,j+level)]);
    }
    rings.push([bearing+.024,w-.084,0x9e9280,bevel*.26]);
  }
  rings.push([bearing+.025,w,0x9e917f,bevel*.71],[bearing+.079,w-.015,0xd4c7b4,bevel]);
  if(m.near)rings.push([lerp(bearing,tip,.767),lerp(w,next,.68),0xaaa08d,bevel*.324]);
  rings.push([tip,next,0xbfb6a3]);
  moulding(m,rings,true);
  // Small iron traces in the four lifted ends of the drip edge.
  if(m.near)for(const i of [0,1,2,3]){
    const X=w/2-.062,H=bearing+.019+bevel*.827;
    m.frame(0,0,-i*PI/2,()=>{
      m.beam([X-.016,H+.028,X-.026],[X-.011,H-.039,X-.016],.048,0x574637,5);
      m.beam([X-.011,H-.038,X-.015],[X+.031,H-.03,X-.019],.033,0x79543b);
    });
  }
}

function fiveStories(m) {
  if(m.near){
    moulding(m,[[0,2.344],[.251,2.318,0x968c7e],[.279,2.258,0xb5ae9f],[.279,2.058,rockGrey],[.321,2.058,0x938675]]);
    carvedPier(m,.321,.245,2.058,true);
    moulding(m,[[.566,2.058],[.593,2.16,0xbcaf9c],[.67,2.16,rockGrey],[.74,1.35,0xd0c5b1],[.74,1.272,rockGrey],[.786,1.272,0xb7aa98],[.786,1.21,rockWarm]]);
    carvedPier(m,.786,.444,1.21,true);
    moulding(m,[[1.23,1.21],[1.283,1.481,0xaa9b85],[1.283,1.78,0x9c8c76],[1.312,1.802,0xbbb19f],
      [1.409,1.802,rockWarm],[1.419,1.156,0xc6bfaf],[1.468,1.156,0xb9ae9d],[1.468,1.04,0x978a74],
      [1.514,1.04,0xc7bda9],[1.514,.931,0xbab09c]]);
  }else moulding(m,[[0,2.344],[.285,2.316,0x978e81],[.307,2.061,0xb0a694],[.66,2.16,rockGrey],
    [.74,1.21,rockWarm],[1.23,1.21,0xc6bda9],[1.29,1.802,0x988c7a],[1.401,1.802,rockWarm],[1.514,.931,rockGrey]]);
  for(const [j,top,height,w,span,rise] of [
    [0,1.514,.537,.931,1.918,.479],[1,2.53,.271,.686,1.662,.403],
    [2,3.204,.196,.596,1.427,.339],[3,3.739,.188,.47,1.134,.282],
    [4,4.209,.096,.354,.813,.222]
  ]){
    const bead=j&&m.near?.043:0;
    if(bead)moulding(m,[[top,w],[top,w+.069,0x918776],[top+bead,w+.069,0xb8ac9d],[top+bead,w,rockGrey]]);
    carvedPier(m,top+bead,height-bead,w);
    capstone(m,top+height,w,span,rise,j);
  }
  if(m.near)moulding(m,[[4.527,.349],[4.63,.349,0xaaa294],[4.63,.257,0xbeb3a2],
    [4.591,.208,0x827768],[4.566,.135,0x605a51]],false,true);
  else moulding(m,[[4.527,.349],[4.63,.349,0xafa698]],false,true);
}

function graniteApron(m) {
  const h=.041;
  m.tread(0,0,6.14,5.77,h);
  m.box(0,0,6.14,5.77,-.268,.018,0x918777);
  if(!m.near)lid(m,0,0,6.14,5.77,h,0xb3aa9d,granite,dust);
  else for(let i=0;i<7;i++){
    const z=-2.885+i*5.77/7,f=i%2===0;
    const columns=f?6:7;
    let x=-3.07;
    for(let j=0;j<columns;j++){
      const x1=j+1===columns?3.07:-3.07+(j+(f?1:.5))*(6.14/6);
      if(!(x> -1.13&&x1<1.13&&z> -1.11&&z+.84<1.11)){
        const seed=11*i+j;
        const fade=.8+.2*min(1,hypot((x+x1)*.5,z+.41)*.47);
        lid(m,(x+x1)/2,z+5.77/14,x1-x-.021,5.77/7-.02,h,tint(tone(0xbdb4a3,seed,.1),fade),granite,dust);
      }
      x=x1;
    }
  }
}

// The adjoining icehouse has its own model and elevations. Keep the low
// square forecourt open towards the street, with the trees behind the tower.
export function haejuFive(m) {
  graniteApron(m);
  // Local height starts at the top of the paving.
  const start=m.data.length;
  fiveStories(m);
  for(let i=start+1;i<m.data.length;i+=6)m.data[i]+=.041;
  m.rect(0,0,2.4,2.4,4.671);
  // In this small garden the crowns occupy much of the silhouette.
  // Retain each branch's primary lobe even at the distant setting.
  for(const [x,z,h,s,pine]of [
    [-6.66,-4.13,5.65,27,true],[-2.82,-7.26,5.3,17,false],
    [4.87,-6.27,5.42,12,false],[-7.61,2.62,4.67,9,false],
    [-8.16,-1.97,6.11,4,true],[7.94,-6.48,5.76,26,true]
  ])tree(m,x,z,gardenHeight(x,z),h,s,pine,0,true);
  for(const [x,z,h,w]of [[-4.59,-1.83,1.08,.845],[-4.7,-.53,1.38,1.066],
    [-4.71,.759,1.18,.941],[1.53,-5.25,1.44,1.35],[3.22,-4.97,1.33,1.43],
    [5.68,-4.41,1.29,1.31],[-6.34,3.65,.727,.846],[-5.09,2.48,1.07,1.15],
    [-.44,-5,1.52,1.27],[-2.11,-5.27,1.32,1.33],[7.61,-4.32,1.29,1.11]]){
    const h0=gardenHeight(x,z);
    bush(m,x,z,h0,w,h,29*x+z,true);
    groundcover(m,gardenHeight,x,z,w*1.34,w,9*x+z);
  }
  trail(m,granite,gardenHeight,[[3.15,1.215,.729],[6,1.39,.96],[9.34,1.15,1.044],
    [14.5,-.31,.89],[16.764,-.16,.46]],0xc0b39b,27);
  if(m.near)for(let i=0;i<31;i++){
    const x=i<14?-3.36-noise(i)*.44:-2.2+noise(i)*5.77;
    const z=i<14?2.57-i*.376:-3.41+noise(i+3)*.62;
    sedge(m,x,z,-.004,.183,4.74*i);
  }
}
// Anju's riverside return. The pavilion is an existing, separate model.
// The cap alternates two high openings and a low central one in each bay.
const masonry=[0xb8ada1,0xb5b0a5,0xbcab97,0xc2b39f,0xb5a494,0xacaa9e,0xc3b5a4];
const blockColor=(i,f=1)=>tint(masonry[Math.floor(6.99*noise(i))],f);
const offset=y=>y< -3.48?-.38:y< -2.62?-.245:y< -1.33?-.141:y<-.42?-.066:0;
function faceCourse(m,a,b,y,t,z,c,art) {
  if(z>0)panel(m,[a,y,z],[b,y,z],[b,t,z],[a,t,z],c,river,art);
  else panel(m,[b,y,z],[a,y,z],[a,t,z],[b,t,z],c,river,art);
}
function dressed(m,a,b,y,t,z,seed,color) {
  const n=max(1,Math.round((b-a)/.673));
  let x=a;
  for(let i=1;i<=n;i++){
    const f=seed+i*5.16,r=i===n?b:lerp(a,b,(i+noise(f)*.28-.14)/n);
    faceCourse(m,x,r,y,t,z,color?tone(color,f,.16):blockColor(f),sample(f,107,39));
    x=r;
  }
}

// Cap stones narrow at the dressed upper arris. A single surface
// across the bevel avoids coplanar undersides between adjacent courses.
function coping(m,x,z,w,d,bottom,top,stone) {
  const loop=(y,r)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[x+u*(w/2-r),y,z+v*(d/2-r)]);
  const base=loop(bottom,0),rim=loop(top,m.near?.021:0);
  const outer=m.near?loop(top-.037,0):rim;
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(base[i],base[j],outer[j],outer[i],stone);
    if(m.near)m.face(outer[i],outer[j],rim[j],rim[i],tint(stone,1.055));
  }
  m.face(...rim,tint(stone,1.036));
  if(m.near&&bottom>.07&&w>1)m.face(...base.reverse(),tint(stone,.714));
}

function pierced(m,x,width,seed) {
  const l=x+.114,r=x+width-.114,mid=x+width/2;
  const row=(a,b,y,t,z,f)=>dressed(m,a,b,y,t,z,seed+f);
  for(const z of [0,.788]){
    row(x,x+width,.062,.266,z,3);row(x,x+width,.266,.482,z,5);
    for(const j of [0,1]){
      const y=j?.703:.482,t=j?.915:.703;
      const centers=j?[mid-.313*width,mid+.313*width]:[mid];
      const spread=z?.215:.176;
      const p=(u,H,v=z)=>[u,H,v];
      let a=l;
      for(const [i,c]of centers.entries()){
        const h=spread-.045,k=spread;
        const q=c-k-.115,b=c+k+.119;
        if(q>a+.037)row(a,q,y,t,z,9+i+2*j);
        panel(m,p(q,y),p(c-h,y),p(c-k,t),p(q,t),blockColor(seed+i+31),river,sample(i+seed,29,42));
        panel(m,p(c+h,y),p(b,y),p(b,t),p(c+k,t),blockColor(seed+i+8),river,sample(i+seed,32,44));
        a=b;
      }
      if(a<r-.031)row(a,r,y,t,z,15+j);
    }
    row(l,r,.915,1.047,z,23);
  }
  // Through holes taper towards the outer face. Dark undersides leave a
  // light triangular bevel visible on the sill when looking in from below.
  for(const j of [-1,0,1]){
    const u=mid+j*width*.313,y=j?.703:.482,t=j?.915:.703;
    for(const s of pairs)panel(m,[u+s*.131,y,0],[u+s*.17,y,.788],
      [u+s*.215,t,.788],[u+s*.176,t,0],s<0?0x695d50:0x897763,river,cut);
    panel(m,[u-.131,y,0],[u+.131,y,0],[u+.17,y,.788],[u-.17,y,.788],0xab9981,river,cut);
    panel(m,[u-.176,t,0],[u+.176,t,0],[u+.215,t,.788],[u-.215,t,.788],0x5f5344,river,cut);
  }
  for(const u of [l,r])panel(m,[u,.482,0],[u,.482,.788],[u,1.047,.788],[u,1.047,0],0x9c917e,river,drain);
  lid(m,x+.057,.394,.114,.788,.482,0xb6a690,river,cut);
  lid(m,r+.057,.394,.114,.788,.482,0xb3a68f,river,cut);
  const top=tone(0xc6b99f,seed);
  coping(m,mid,.39,width-.153,.907,1.046,1.185,top);
}

// Ashlar courses sit above a stepped toe. Each return shares the same
// square corner, avoiding two intersecting complete walls.
function lining(m,length,west) {
  const seed=west?128:9;
  const levels=[-4.66,-3.48,-2.62,-1.33,-.42,.062];
  for(let j=1;j<levels.length;j++){
    const y=levels[j-1],t=levels[j],z=offset(y),d=offset(t),start=west?0:z,end=west?length-z:length;
    const n=m.near?Math.round((end-start)/3.26):Math.round((end-start)/4.21);
    for(let i=0;i<n;i++){
      const a=lerp(start,end,i/n),b=lerp(start,end,(i+1)/n);
      const art=m.near?patch(161,162,91,Math.max(20,Math.round((t-y)*46))):course;
      faceCourse(m,a,b,y,t,z,tone(0xc6b9a5,i+3*j+seed,m.near?.145:.065),art);
      if(z<d){
        const left=!west&&!i?d:a,right=west&&i===n-1?length-d:b;
        panel(m,[a,t,z],[b,t,z],[right,t,d],[left,t,d],0xc3b49d,river,sample(i,115,19));
      }
    }
    if(!m.near)continue;
    const rows=j===1?[-4.044,-3.765]:j===2?[-3.229]:j===3?[-2.305,-1.764]:j===4?[-.971]:[-.284];
    for(const h of rows){
      let a=start+.24+noise(seed+h)*.48;
      for(let i=0;a<end-.53;i++){
        const f=seed+12*h+i*3.1,b=min(end-.08,a+.45+.5*noise(f*3));
        if(noise(f+.4)>.43){
          const y0=h+.037*noise(f-1),y1=y0+.146+.08*noise(f+9);
          const p=z-.049-.06*noise(f+3),x0=a+.047,x1=b-.051;
          const f0=[x0,y0+.027,p],f1=[x1,y0,p+.023],f2=[x1+.021,y1-.015,p],f3=[x0+.03,y1,p+.015];
          const g0=[a,y0-.021,z],g1=[b,y0-.027,z],g2=[b,y1+.019,z],g3=[a,y1+.024,z];
          const c=blockColor(f+4);
          panel(m,f1,f0,f3,f2,c,river,sample(f+1,95,33));
          m.face(g0,f0,f3,g3,tint(c,.82));
          m.face(f1,g1,g2,f2,tint(c,.89));
          m.face(f3,f2,g2,g3,tint(c,1.063));
          m.face(g0,g1,f1,f0,tint(c,.71));
        }
        a=b+.034;
      }
    }
  }
}

function breastwork(m,length,n,west) {
  lining(m,length,west);
  const span=(length-.91)/n,a=west?0:.91;
  m.rect(length/2,.203,length,.989,1.185);
  m.rect(length/2,-.231,length,.496,-2.62);
  if(!m.near){
    // At distance the base remains continuous across the narrow notches.
    coping(m,a+span*n*.5,.395,span*n,.79,.062,.482,0xb5a895);
    for(let j=0;j<n;j++){
      const x=a+span*j;
      coping(m,x+span*.5,.395,span-.228,.79,.482,1.176,0xb9af9e);
    }
    return;
  }
  for(let j=0;j<n;j++)pierced(m,a+j*span,span,j*3+(west?7:31));
  const u=west?0:length;
  for(const [y,t]of [[.062,.266],[.266,.482]])
    panel(m,[u,y,0],[u,y,.788],[u,t,.788],[u,t,0],0xb6a693,river,cut);
}

// Two short wings sit flush with the existing gallery court. A worn strip
// turns around the parapet and returns to the old entrance at either end.
function parapetWalk(m) {
  const h=.062;
  m.tread(35,6.1,70,12.2,h);
  m.tread(6.2,34.6,12.4,44.8,h);
  function pavement(l,r,a,b,c,turf=false) {
    const draw=()=>{
      const u=m.near?Math.ceil((r-l)/4.8):2,v=m.near?Math.ceil((b-a)/5.5):2;
      const w=(r-l)/u,d=(b-a)/v;
      for(let i=0;i<u;i++)for(let j=0;j<v;j++)
        lid(m,l+(i+.5)*w,a+(j+.5)*d,w,d,h,tone(c,i*3+j,.052),river,dust);
    };
    if(turf)m.turf(draw);else draw();
  }
  pavement(0,70,0,1.491,0x9f937e);
  pavement(0,1.491,1.491,57,0x9c907c);
  pavement(1.491,70,1.491,4.914,0xc5b69d);
  pavement(1.491,4.914,4.914,57,0xc4bda6);
  pavement(4.914,70,4.914,12.2,0x8b9959,true);
  pavement(4.914,12.4,12.2,57,0x8e975a,true);
  for(const [x,z,w,d]of [[67.423,8.557,4.56,7.286],[8.657,54.9,7.486,3.837]]){
    lid(m,x,z,w,d,h+.022,0xb9ae92,river,dust);
  }
  panel(m,[70,-.53,0],[70,-.53,12.2],[70,h,12.2],[70,h,0],0x9e927e,river,course);
  panel(m,[0,-.78,57],[12.4,-.78,57],[12.4,h,57],[0,h,57],0x9d8d75,river,course);
  if(!m.near)return;
  for(const west of [false,true]){
    const at=(x,z)=>west?[z,x]:[x,z];
    const n=west?53:66;
    for(let j=0;j<n;j++){
      const s=j*1.91+(west?5:1);
      const [x,z]=at(j+.51+(west?4:2.86),1.095+.037*noise(s));
      lid(m,x,z,west?.566:.966,west?.966:.566,h+.027,tone(0xbbae99,s),river,sample(s,108,69));
      const [u,v]=at(j+.491+(west?4:2),5.052+.38*noise(s-2));
      if(j%3!==0)sedge(m,u,v,h,.141,s);
      if(j%3===2){
        const color=tone(0xb9a98f,s,.14);
        const w=.213+noise(s)*.71;
        const [bx,bz]=at(j+.27+(west?4:2),4.791);
        lid(m,bx,bz,west?.327:w,west?w:.327,h+.033,color,river,dust);
      }
    }
  }
}

export function anjuWall(m) {
  parapetWalk(m);
  breastwork(m,70,19,false);
  m.frame(0,57,-PI/2,()=>breastwork(m,57,15,true));
  coping(m,.418,.418,.857,.857,.062,1.049,0xb2a896);
  coping(m,.418,.418,.934,.934,1.049,1.193,0xbab09a);

  // Low hill trees frame the oblique view from the fields. Their exact
  // positions and the breaks in the footpath are approximate.
  for(const [x,z,h,n]of [[-6.84,35.5,5.61,24],[-10.2,47.4,6.6,9],[44.4,-5.21,5.02,35],[61.2,-9.73,5.77,12]])
    tree(m,x,z,bankHeight(x,z),h,n,false,.31);
  for(const [x,z,w,h,n]of [[-2.13,4.31,1.11,.931,17],[-1.75,13.61,1.51,1.88,3],
    [-2.14,15.87,1.26,.84,13],[-2.57,37.44,1.15,.97,21],[-3.35,26,1.12,1.24,9],[-2.17,27.64,.94,.96,32],[-4.21,41,1.43,1.37,21],
    [5.21,-2.02,1.64,1.62,19],[7.78,-1.51,1.34,.81,37],
    [13.24,-1.91,1.32,1.21,12],[29.51,-1.62,1.18,.82,62],[37.55,-1.69,1.54,1.94,27],
    [54.18,-1.84,1.32,1.21,22],[24.67,-2.48,1.64,1.21,26],[27.38,-2.95,1.31,1.48,46],[41.43,-4.21,1.33,1.31,16],
    [46.83,-3.01,1.42,1.02,56],[59.14,-3.87,1.3,1.24,13]]){
    const y=bankHeight(x,z);
    bush(m,x,z,y,w,h,n);
    groundcover(m,bankHeight,x,z,w*1.28,w,n);
  }
  // Alternate bare stretches with scrub reaching the lower courses.
  m.turf(()=>{
    for(const [x,z,h]of [[1.06,-.47,.89],[6.11,-.55,1.87],[11.98,-.46,1.15],[24.43,-.61,1.42],
      [39.48,-.52,2.14],[45.62,-.63,1.33],[57.35,-.49,1.45],[-.56,5.67,.97],
      [-.47,12.41,1.96],[-.45,26.78,1.34],[-.58,34.51,1.61]]){
      const v=x<0,y=bankHeight(x,z)-.12;
      const leaf=tone(0x607337,x+z,.38);
      tuft(m,x,z,y,v?.48:1.03,v?1.06:.47,h,leaf,x-z);
      if(m.near)for(let j=0;j<4;j++){
        const a=j/2-.774,f=noise(x+z+3.74*j);
        tuft(m,x+(v?0:a),z+(v?a:0),y+h*(.22+.32*f),.52,.5,h*(.51+.26*f),tone(leaf,f*4,.25),x+z-j,5);
      }
    }
  });
  if(m.near)for(const west of [false,true]){
    for(let i=0;i<(west?37:53);i++){
      const f=i*4.116+(west?12:0),q=-.624-noise(f+3)*.481,t=i+.32+noise(f);
      const x=west?q:t,z=west?t:q;
      const y=bankHeight(x,z);
      sedge(m,x,z,y,.17+.071*noise(f-8),f);
      if(noise(f+1.5)>.63)
        outcrop(m,x,z,y-.148,.311,.269,.352,tone(0xa38b73,f),f,river);
    }
  }
}
// The gate survives as a break between opposed cliffs. The plate with
// the valley below looks out through the opening. No gatehouse survives.
const strata=[0x998572,0xb39e8a,0xa29586,0xb6a189,0x9f9283,0x947d67,0xb5a497];
// Fractured outcrops have angular spalls rather than a flat repeating
// course. The facet is inset between the same four joints in both views.
function fracture(m,face,rock,q,color,art) {
  const [a,b,c,d]=face,[x,z]=rock;
  const joint=(u,v,s)=>{
    const [X,Y,Z]=mix(mix(a,b,u),mix(d,c,u),v);
    const w=hypot(X-x,Z-z);
    return [X+s*(X-x)/w,Y,Z+s*(Z-z)/w];
  };
  const u=.245+.154*noise(q),v=.24+.38*noise(q+11),h=.093+.237*noise(q+5);
  const w=.596+.131*noise(q+6),t=.434+.336*noise(q+4);
  const p=joint(u,v,h),r=joint(w,t,h*.719);
  const s=mix(mix(art[0],art[1],u),mix(art[3],art[2],u),v);
  const l=mix(mix(art[0],art[1],w),mix(art[3],art[2],w),t);
  const [A,B,C,D]=art;
  m.tri(a,b,p,tint(color,.784),mountain,[A,B,s]);
  m.tri(p,b,r,tint(color,.886),mountain,[s,B,l]);
  m.tri(b,c,r,tint(color,1.041),mountain,[B,C,l]);
  m.tri(r,c,d,tint(color,1.121),mountain,[l,C,D]);
  m.tri(p,r,d,tint(color,1.054),mountain,[s,l,D]);
  m.tri(a,p,d,tint(color,.951),mountain,[A,s,D]);
}

function cliff(m,x,z,rx,rz,h,seed,lean) {
  const y=passHeight(x,z);
  const count=h>5?11:8,n=m.near?(h>5?7:4):2;
  const rock=strata[Math.floor(6.99*noise(seed*12))];
  // The beds tilt and the exposed surfaces break along short vertical
  // fractures. A recessed lip casts a different shadow on every shelf.
  function bed(f,cut) {
    return Array.from({length:count},(_,j)=>{
      const s=seed+j*3.91;
      const a=seed+TAU*(j+.231*noise(s*3+f*7))/count;
      const breaks=.107*sin(f*9+s*.17)+.077*noise(s*6+f*27);
      const r=(.91+.14*noise(s*2)+breaks-cut)*(1-.089*f-.11*f**5);
      const u=x+rx*(r*cos(a)+lean*f),v=z+rz*(r*sin(a)-.086*f);
      const slope=passHeight(u,v);
      const shoulder=h>5?-.82+3.86*lean*cos(a)-.42*sin(a):-.26;
      const t=y+h+shoulder-.31-.68*noise(s*3)-.21*sin(a);
      const b=lerp(slope-.46,t,f)+sin(f*PI)*(.463*cos(a+seed*2)+.264*noise(s+3*f)-.16);
      return [u,b,v];
    });
  }
  const lip=(f,j)=>.065+.046*noise(seed+f*9+j);
  let base=bed(0,.057);
  for(let i=1;i<=n;i++){
    const t=i/n;
    const ledge=bed(t,m.near?lip(t,i):.021);
    const faces=ledge.map(([u,b,v],j)=>{
      const f=1+(.039+.095*noise(t*64+j+seed));
      return [x+(u-x)*f,b-.066-.044*noise(seed+i*5-j),z+(v-z)*f];
    });
    for(let j=0;j<count;j++){
      const k=(j+1)%count,q=i*13.2+j*5.81+seed;
      const c=tone(rock,q,.36);
      const art=noise(q+3)>.76?drain:sample(q,116,75);
      if(m.near){
        if(noise(q+2.71)>.208)
          fracture(m,[base[k],base[j],faces[j],faces[k]],[x,z],q,c,art);
        else panel(m,base[k],base[j],faces[j],faces[k],c,mountain,art);
        panel(m,faces[k],faces[j],ledge[j],ledge[k],tint(c,.681+noise(q)*.42),mountain,cut);
        if(i<n&&noise(q+3.61)>.87){
          const [u,b,v]=mix(faces[j],faces[k],.34+.32*noise(q+4));
          if(noise(q+7)>.42)m.turf(()=>tuft(m,lerp(x,u,.97),lerp(z,v,.97),b-.291,.39,.354,.542+.33*noise(q+6),tone(0x617036,q),q,5));
          else sedge(m,u,v,b,.235,q);
        }
      }else panel(m,base[k],base[j],ledge[j],ledge[k],tint(c,.97),mountain,art);
    }
    base=ledge;
  }
  const tip=[x+lean*rx,y+h,z-.097*rz];
  for(let j=0;j<count;j++)
    m.tri(base[(j+1)%count],base[j],tip,tone(rock,seed+j),mountain,cut);
  if(h>2.1)m.turf(()=>{
    tuft(m,tip[0],tip[2],tip[1]-.728,rx*.325,rz*.31,1.02,tone(0x687338,seed),seed,6);
    if(m.near)for(let j=0;j<4;j++){
      const [u,b,v]=mix(base[j*2],tip,.52+.25*noise(seed-j));
      tuft(m,u,v,b-.55,.631,.55,.92+.29*noise(j+seed),tone(0x74783c,seed-j),j+seed,5);
    }
  });
  m.block(Array.from({length:10},(_,j)=>{
    const a=TAU*(j+.5)/10;
    return [x+rx*1.102*cos(a),z+rz*1.107*sin(a)];
  }),y+h+.27);
}

// Individual fallen slabs in the gravel. Bulky rocks obstruct a visitor.
// Smaller chips stay below step height, including along the central path.
function scree(m,x,z,rx,rz,h,seed,blocking=true) {
  const y=passHeight(x,z);
  const c=tone(0xc6b7a6,seed,.264);
  const sink=h*.32+.24*rz;
  if(m.near||h>.46)
    outcrop(m,x,z,y-sink,rx,rz,h+sink,c,seed,mountain,m.near?7:5,.096);
  if(blocking&&h>.235)m.block(Array.from({length:6},(_,j)=>{
    const a=j*TAU/6;
    return [x+rx*1.06*cos(a),z+rz*1.06*sin(a)];
  }),y+h);
}
// A short exposed stretch east of the gap. The crest varies with the
// bedrock and breaks down to scree. The recorded surviving section is
// about 3.2 to 3.5 m at the foot and 2.3 to 2.5 m at the top.
function breach(m) {
  const stations=[
    [8.66,-3.97,.83],[12.43,-4.29,1.85],[16.7,-4.11,2.61],
    [19.83,-4.95,2.53],[23.06,-7.3,2.63],[25.21,-10.47,1.55],[27.42,-14.96,.37]
  ];
  const sections=stations.map(([x,z,h],i)=>{
    const a=stations[max(i-1,0)],b=stations[min(i+1,stations.length-1)];
    const length=hypot(b[0]-a[0],b[1]-a[1]);
    const dx=(a[1]-b[1])/length,dz=(b[0]-a[0])/length;
    const y=passHeight(x+1.65*dx,z+1.65*dz);
    return (side,f,reach=0)=>{
      const w=side*(1.566-.467*f+reach);
      return [x+w*dx,y+f*h-.147*(1-f),z+w*dz];
    };
  });
  for(let i=0;i<sections.length-1;i++){
    const left=sections[i],right=sections[i+1];
    const [u,v]=stations[i],[x,z]=stations[i+1];
    const length=hypot(x-u,z-v);
    const along=(d,s,f,b)=>mix(left(d,f,b),right(d,f,b),s);
    const cap=[left(1,1),right(1,1),right(-1,1),left(-1,1)];
    const footprint=[left(1,0,.115),right(1,0,.115),right(-1,0,.115),left(-1,0,.115)];
    m.block(footprint.map(([x,,z])=>[x,z]),max(...cap.map(a=>a[1]))+.11);
    panel(m,...cap,0xb4a895,mountain,course);
    for(const side of pairs){
      const color=m.near?0x807263:0xbba78d;
      panel(m,left(side,0),right(side,0),right(side,1),left(side,1),color,mountain,course);
      if(!m.near)continue;
      const rows=[4,7,8,8,7,4][i];
      for(let j=0;j<rows;j++){
        const seed=i*47+side*24+j*5.14;
        const count=Math.ceil(length/(.558+.17*noise(seed-1.24)));
        let a=0;
        for(let k=1;k<=count;k++){
          const q=seed+k*3.47;
          const b=k===count?1:(k+.318*noise(q)-.159)/count;
          const depth=.083+.114*noise(q+1);
          const f=j/rows,t=(j+1)/rows;
          const pt=(s,h,p)=>along(side,lerp(a,b,s),lerp(f,t,h),p);
          const skin=[
            pt(.07,.12,depth-.022),pt(.93,.067,depth),
            pt(.95,.851,depth-.021),pt(.71,.962,depth+.019),
            pt(.062,.935,depth+.043)
          ];
          const bed=[
            pt(.012,.01,-.043),pt(.987,.018,-.049),
            pt(.991,.953,-.041),pt(.76,.997,-.039),pt(.024,.986,-.037)
          ];
          const tintSeed=18*q+side*31,c=tone(0xc7b49e,tintSeed,.408);
          const art=sample(q,111,71);
          panel(m,skin[0],skin[1],skin[3],skin[4],c,mountain,art);
          m.tri(skin[1],skin[2],skin[3],tint(c,.936),mountain,art);
          for(let n=0;n<5;n++){
            const next=(n+1)%5;
            m.face(bed[n],bed[next],skin[next],skin[n],tint(c,[.63,.84,.93,1.053,.81][n]));
          }
          a=b;
        }
      }
    }
    if(i===0||i===sections.length-2){
      const end=i?right:left;
      panel(m,end(-1,0),end(1,0),end(1,1),end(-1,1),0xb8a589,mountain,course);
    }
    if(!m.near)continue;
    const count=Math.ceil(length*1.48);
    for(let j=0;j<count;j++){
      const f=i*5.18+j*1.49,w=.28+.267*noise(f);
      const [u,h,v]=along(j%2?-1:1,(j+.5)/count,1,-.13-.21*noise(f+2));
      outcrop(m,u,v,h-.169,w,w*.822,.29+.17*noise(f+1),tone(0xb9a996,f),f,mountain,5);
      if((i+j)%3===0)sedge(m,u+.142,v,h+.08,.24,f);
      if((i+j)%2===1){
        const [x,,z]=along(1,(j+.49)/count,0,.46+.518*noise(f+2.1));
        scree(m,x,z,.45,.291,.26+.192*noise(f+1),f+12);
      }
    }
  }
}
// Only a stony trace survives on this grade. Embed the flattest
// fragments in the path so the floor itself remains the original DEM.
function grit(m) {
  for(let i=0;i<113;i++) {
    const f=i*5.397+11,z=16.71-32.3*noise(f);
    const x=1.5*sin(f+z*.09)+.3*sin(z*.194)+.08;
    const stone=tone(i%8?0xab9681:0x8f7560,f,.29);
    const r=.118+.204*noise(f+3),k=i%7===0?1.61:1;
    const p=[x,passHeight(x,z)+.096+.036*noise(f+4),z];
    const q=Array.from({length:6},(_,j)=>{
      const a=f+j*TAU/6,u=x+k*r*cos(a)*(.73+.49*noise(j+f));
      const v=z+.733*r*sin(a);
      return [u,passHeight(u,v)+.052+.031*noise(f-j),v];
    });
    for(let j=0;j<6;j++)m.tri(p,q[(j+1)%6],q[j],tone(stone,j+f,.17));
  }
}

export function jangsuPass(m) {
  for(const q of [
    [-6.91,-.82,3.49,4.82,8.15,21,-.168],
    [-7.73,3.36,3.19,3.86,5.69,13,-.095],
    [-6.48,-4.69,2.71,2.55,4.39,47,-.193],
    [-8.12,-5.13,1.33,2.28,3.37,62,-.021],
    [7.51,-.61,4.21,5.12,8.29,11,.15],
    [8.17,3.38,3.17,3.38,6.16,29,.153],
    [6.13,-3.48,2.63,2.86,4.59,31,.19],
    [10.19,-1.23,2.51,2.49,4.52,22,.11],
    [27.43,-7.83,2.21,2.363,3.57,42,.13],
    [29.52,-11.12,2.67,2.29,4.22,44,.09],
    [-5.06,2.95,1.61,2.02,3.41,81,-.12],
    [4.81,1.38,1.46,1.71,3.53,93,.09],
    [4.52,-4.03,1.23,1.81,2.71,4,.14],
    [-4.57,-3.14,1.28,1.536,3.88,78,-.16],
    [-9.84,5.12,1.71,2.62,2.48,43,-.016]
  ])cliff(m,...q);
  breach(m);
  trail(m,mountain,passHeight,[
    [-1.51,24.82,.23],[-.86,21.31,1.09],[.14,15.26,1.53],
    [.73,10.14,1.51],[.21,5.23,1.66],[-.09,.12,1.46],
    [.27,-4.32,1.566],[.11,-8.77,1.77],[-.49,-14.16,1.63],
    [-1.09,-19.19,1.3],[-1.68,-23.11,.72],[-1.46,-24.78,.28]
  ],0xad9881,37);
  if(m.near)grit(m);
  // Pale broken rock on the uphill approach. The broadest slabs are off
  // the path, so the pass follows the original grade without invented steps.
  for(const q of [
    [-3.77,-8.15,1.57,.764,.51,21],[-4.23,-9.44,.71,.535,.34,62],
    [-3.42,-12.11,.51,.421,.394,8],[3.93,-7.89,.78,.53,.43,4],
    [3.87,-10.57,1.15,.67,.54,92],[5.2,-11.32,.57,.42,.33,17],
    [3.07,-2.37,.88,.635,.47,84],[-3.47,.376,.84,.723,.58,69],
    [3.72,2.65,1.02,.832,.63,15],[-4.6,4.73,.93,1.11,.645,92],
    [-4.31,6.18,.74,.57,.35,43],[5.16,6.94,1.17,.67,.63,28],
    [4.12,8.41,.68,.43,.45,5],[9.95,7.12,.78,.58,.532,68],
    [13.26,-.51,1.05,.69,.76,49],[15.55,-.26,.69,.51,.42,88],
    [24.7,-5.02,.87,.72,.73,45],[26.31,-4.64,1.09,.73,.71,33]
  ])scree(m,...q);
  for(const [x,z,h,f]of [[-10.26,8.36,4.88,29],[11.96,2.76,5.06,27],[19.18,-10.11,4.86,4],[24.41,.46,5.25,55]])
    tree(m,x,z,passHeight(x,z),h,f,f%2===0,-.21);
  for(const [x,z,w,h,f]of [
    [-6.61,7.81,1.156,1.24,55],[-6.28,9.28,.99,.72,69],[-9.04,6.77,1.53,1.37,17],
    [-7.12,-8.53,1.51,1.57,27],[6.27,-7.47,1.07,1.21,8],[8.61,-9.21,1.16,1.15,21],
    [6.86,6.12,1.18,1.33,59],[10.25,4.56,.92,.83,31],[13.93,-8.58,.83,1.31,6],
    [17.21,-1.69,1.02,.82,38],[20.54,-2.39,1.36,1.43,29],[25.24,-.96,1.17,1.53,45]
  ]){
    bush(m,x,z,passHeight(x,z),w,h,f);
    groundcover(m,passHeight,x,z,1.19*w,w,f);
  }
  if(m.near)for(let i=0;i<76;i++){
    const f=21+i*2.12,z=lerp(-13.4,11.7,i/76);
    const edge=i%4!==0;
    const x=edge?(i%2?-1:1)*(2.12+noise(f)*1.94):noise(f)*2.27-1.14;
    const r=edge?.157+noise(f+3)*.249:.113+noise(f+2)*.143;
    scree(m,x,z,r,r*.72,edge?.173:.084,f,false);
    if(edge)sedge(m,x+.21,z+.24,passHeight(x+.21,z+.24),.106,f+1);
  }
}

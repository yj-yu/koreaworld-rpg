// Pyongyang's Okryu Restaurant, People's Palace of Culture and
// Mangyongdae Schoolchildren's Palace. Local +Z points to the forecourt.
// OSM w425997885, w26381638, w42075507 and w718189823 give the outlines.
// Storey heights, roof sections and the concealed returns are estimates.
import { PI, TAU, TEX, abs, cos, sin, min, max, hypot, mix, tint } from './model-kit.mjs';
import { burnish } from './bronze.mjs';

const both=[-1,1], white=0xffffff, ivory=0xf6f1e3, cream=0xe7e0cf, pale=0xe5e6e3;
const granite=0xd4cfbf, ash=0xb7b1a4, rim=0xc5c5bd, shadow=0x44423e;
const grey=0x929595, metal=0x444846, gold=0xc7a565, cypress=0x596d3a;
const celadon=0x589084, pine=0x2a584f, bronze=0x874f36;
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const bays=(w,n)=>seq(n,i=>w*((i+.5)/n-.5));
const up=([x,y,z],h)=>[x,y+h,z];
function patch(x,y,w,h) {
  const u=q=>(q-2.304)/251.392,v=q=>1-u(q);
  return [[u(x),v(y+h)],[u(x+w),v(y+h)],[u(x+w),v(y)],[u(x),v(y)]];
}
const restaurant=patch(2.6,2.6,99,35), palace=patch(106.5,2.6,147,35);
const drapes=patch(1.5,41,73,54), panes=patch(77,41,62,54), frames=patch(144,41,108,54);
const mosaics=[patch(2,97,78,61),patch(84,97,78,61),patch(166,97,88,61)];
const soffit=patch(1,161,148,19), rosettes=patch(1,182,148,19);
const emerald=patch(151,161,104,19), openings=patch(151,182,104,19);
const bulb=patch(199,235,13,15), time=patch(219,231,36,21);
function face(m,x,z,w,y,h,uv,c=white){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,uv?TEX.tower:0,uv??undefined);
}
function trim(m,x,z,w,y,h,uv,pitch=3.6,c=white) {
  const n=Math.max(1,Math.round(w/pitch));
  for(const u of bays(w,n))face(m,x+u,z,w/n,y,h,uv,c);
}
function stone(m,x,z,w,d,y,h,c=granite,bay=1.7,row=.78) {
  m.box(x,z,w,d,y,h,c,m.near?TEX.stone:0,bay,row);
}
function deck(m,x,z,w,d,h,c=granite,y=-.64,pitch=1.5) {
  const rim=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]];
  const pts=rim.map(([u,v])=>[x+u,h,z+v]);
  for(let i=0;i<4;i++){
    const a=pts[i],b=pts[(i+1)%4];
    m.wall(up(a,y-h),up(b,y-h),a,b,c,m.near?TEX.stone:0,(i%2?d:w)/1.7,(h-y)/.78);
  }
  m.wall(pts[0],pts[1],pts[3],pts[2],c,m.near?TEX.paving:0,w/pitch,d/(pitch*.76));
  m.tread(x,z,w,d,h);
}
function stairs(m,x,z,w,d,low,h,n,edge=.28) {
  const a=x-w/2,b=x+w/2,t=d/n,r=(h-low)/n;
  if(m.near){
    for(let i=0;i<n;i++){
      const y=h-i*r,v=z+i*t;
      m.face([a,y,v],[b,y,v],[b,y,v+t],[a,y,v+t],i%2?granite:cream);
      m.face([a,y,v+t],[b,y,v+t],[b,y-r,v+t],[a,y-r,v+t],ash);
      m.tread(x,v+t/2,w,t,y);
    }
  }else m.face([a,h,z],[b,h,z],[b,low,z+d],[a,low,z+d],granite);
  for(const u of [a,b]){
    m.tri([u,h,z],[u,low,z],[u,low,z+d],ash);
    if(edge&&m.near){
      const k=u+Math.sign(u-x)*edge/2;
      m.beam([k,h+r/2,z],[k,low+r/2,z+d],edge,cream);
    }
  }
}
function balcony(m,x,z,w,y,post=2.1) {
  m.box(x,z,w,.34,y+.82,y+1.02,ivory);
  if(!m.near)return;
  m.box(x,z,w,.23,y+.16,y+.39,cream);
  const n=Math.ceil(w/post);
  for(let i=0;i<=n;i++){
    const u=x+(i/n-.5)*(w-.22);
    m.box(u,z,.19,.24,y,y+.84,i%3?cream:ivory);
  }
}
function col(m,x,z,r,y,t,c=cream,cap=true) {
  m.ring(x,z,r,r,y,r*.92,r*.92,t,c,m.near?10:6,null);
  if(!m.near)return;
  m.box(x,z,r*2.48,r*2.48,y,y+.29,ash);
  m.disc(x,z,r*1.18,y+.26,y+.43,ivory,10);
  if(cap) {
    m.ring(x,z,r*.96,r*.96,t-.46,r*1.23,r*1.23,t-.18,c,8,null);
    m.box(x,z,r*2.8,r*2.8,t-.21,t+.04,ivory);
  }
  m.rect(x,z,r*1.87,r*1.87,t,y-.08);
}
function hedge(m,x,z,w,d,h,y=0) {
  if(!m.near)return;
  const r=min(w,d)*.14;
  m.box(x,z,w,d,y-.08,y+h*.76,0x3d552e);
  m.box(x,z,w-r,d-r,y+h*.72,y+h,cypress);
  m.rect(x,z,w-.16,d-.16,y+h);
}
function crown(m,x,z,r,h,y,c) {
  m.ring(x,z,r*.68,r*.57,y,r,r*.89,y+h*.46,tint(c,.88),8,null);
  m.ring(x,z,r,r*.89,y+h*.46,r*.46,r*.41,y+h,c,8);
}
function shrub(m,x,z,r,y=0){
  if(!m.near)return;
  m.disc(x,z,.12,y-.14,y+r*.58,0x5e503b,5);
  crown(m,x,z,r,r*.88,y+r*.31,cypress);
  m.rect(x,z,r*1.29,r*1.17,y+r);
}
function lamp(m,x,z,y,h,n=3) {
  if(!m.near)return;
  m.disc(x,z,.21,y-.11,y+.37,metal,6);
  m.ring(x,z,.12,.12,y+.37,.07,.07,y+h,metal,6,null);
  m.rect(x,z,.33,.33,h+y);
  for(let i=0;i<n;i++){
    const k=i?TAU*(i-1)/(n-1):0;
    const u=x+(i?.57*cos(k):0),v=z+(i?.57*sin(k):0),t=y+h-(i?.36:0);
    if(i)m.beam([x,y+h-.87,z],[u,t,v],.09,metal);
    m.ring(u,v,.12,.12,t,.25,.25,t+.23,ivory,6,null);
    m.ring(u,v,.25,.25,t+.23,.09,.09,t+.44,white,6);
    face(m,u,v+.238,.22,t+.16,.15,bulb);
  }
}

// The eaves are heavy concrete beams with a separate row of exposed
// rafters. The sloped return closes at the raised gable, not at the ridge.
function swept(m,x,z,w,d,e,h,turn=0,detail=0,c=celadon,returnRatio=.49) {
  const X=w/2,Z=d/2,G=X-min(.55*X,returnRatio*Z);
  const k=.46,curl=min(1.72,Z*.095),thick=detail===2?.53:.37;
  const height=(t,u)=>e+h*(.32*t+.68*t*t)+curl*(1-.63*t)*abs(u)**3;
  const levels=m.near?[0,.23,k,.76,1]:[0,k,1];
  const ridge=(a,b,r)=>{
    m.beam(up(a,r*.43),up(b,r*.43),r,ivory);
    if(m.near&&detail)m.beam(up(a,r),up(b,r),r*.4,pine);
  };
  m.frame(x,z,turn,()=>{
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
      const side=j%2,span=side?d:w;
      const n=m.near?2*Math.ceil(span/(detail?10:16)):4;
      const at=(u,t)=>{
        const a=X+(G-X)*min(1,t/k),b=Z*(1-t),y=height(t,u);
        return side?[b*u,y,a]:[a*u,y,b];
      };
      for(let i=0;i<n;i++){
        const u=2*i/n-1,v=2*(i+1)/n-1;
        for(let p=1;p<levels.length&&(!side||levels[p]<=k);p++){
          const t=levels[p-1],s=levels[p],a=at(u,t),b=at(v,t),f=at(u,s),g=at(v,s);
          m.face(a,b,g,f,tint(c,(p===1?.96:1)+.013*(i%3)),TEX.tile);
          if(!m.near)continue;
          const A=up(a,-thick),B=up(b,-thick),F=up(f,-thick),H=up(g,-thick);
          m.face(A,B,H,F,ivory,TEX.tower,soffit);
          if(p!==1)continue;
          m.face(A,B,b,a,ivory);
          const C=up(a,-.09),D=up(b,-.09);
          m.face([C[0],C[1],C[2]+.05],[D[0],D[1],D[2]+.05],
            [b[0],b[1]+.07,b[2]+.05],[a[0],a[1]+.07,a[2]+.05],pine,TEX.tile);
          if(detail)for(let k=0;k<4;k++){
            const q=(k+.5)/4;
            m.beam(up(mix(A,B,q),-.085),up(mix(F,H,q),-.056),.176,ivory);
          }
        }
      }
      if(side){
        // A warm screened tympanum framed by the two lifted bargeboards.
        const rim=[];
        for(let i=0;i<=n;i++)rim.push(at(2*i/n-1,k));
        for(const t of levels)if(t>k)rim.push([Z*(1-t),height(t,1),G]);
        if(m.near)rim.push([-Z*.24,height(.76,1),G]);
        const centre=[0,height(k,0)+h*.33,G];
        for(let i=0;i<rim.length;i++)m.tri(centre,rim[i],rim[(i+1)%rim.length],detail===2?cream:0xeac5a0);
        if(m.near){
          for(const s of both)for(let i=1;i<levels.length;i++)if(levels[i]>k){
            const edge=t=>[s*Z*(1-t),height(t,1),G+.12];
            const p=edge(levels[i-1]),q=edge(levels[i]);
            m.beam(up(p,-.13),up(q,-.13),.37,ivory);
            m.beam(up(p,-.43),up(q,-.43),.17,pine);
          }
          for(const u of bays(Z*.88,9)){
            const y=height(k,u/(Z*(1-k)))+.12,t=height(1-abs(u)/Z,1)-.51;
            if(t>y)m.beam([u,y,G+.067],[u,t,G+.067],.079,cream);
          }
        }
      }else for(const s of both){
        if(m.near){
          ridge(at(s,0),at(s,.23),.29);
          ridge(at(s,.23),at(s,k),.29);
          const p=at(s,0);
          m.beam(p,[p[0]+s*.13,p[1]+.67,p[2]+.17],.21,pine);
        }
      }
    });
    const count=m.near?6:2;
    const point=u=>[G*u,height(1,u),0];
    for(let i=0;i<count;i++)ridge(point(2*i/count-1),point(2*(i+1)/count-1),detail===2?.55:.41);
    for(const s of both){
      const [u,y]=point(s);
      m.beam([u,y,0],[u+s*.29,y+1.03,0],.48,pine);
      if(m.near)m.beam([u+s*.29,y+.99,0],[u-s*.6,y+1.22,0],.31,pine);
    }
  });
}

// Okryu, local -Z is the Taedong. Two independent wing roofs sit on
// each side of the central hall. The tall quay belongs to the model.
function riverside(m) {
  deck(m,-33.5,-16.2,219,37.6,.22,granite,-14.2,2.36);
  deck(m,110,-11.7,68,28.6,.22,granite,-14.1,2.36);
  deck(m,-51.5,-38,121,6,-8.8,ash,-14.12,2.03);
  for(const [x,z,w] of [[-118.8,-34.85,48.4],[-45.7,-34.85,87.4],[39.5,-34.85,73],[110,-25.85,68],
    [-51.5,-40.84,121]]){
    const y=z<-40?-8.8:.22;
    balcony(m,x,z,w,y,3.95);
    m.box(x,z,w,.65,y-.4,y,cream);
    m.rect(x,z,w,.29,y+.98);
  }
  for(const [x,z,d,y] of [[-142.86,-19,32,.22],[75.84,-30.58,8.84,.22],[143.86,-12.4,26.9,.22],
    [-111.84,-38,6,-8.8],[8.84,-38,6,-8.8]]){
    m.frame(x,z,PI/2,()=>{
      balcony(m,0,0,d,y,4);
      m.rect(0,0,d,.28,y+1);
    });
  }
  for(const [x,a] of [[-89.4,-PI/2],[-2,PI/2]])m.frame(x,-37.12,a,()=>{
    deck(m,0,-2.55,4.24,5.1,.22,cream,-9.04);
    stairs(m,0,0,4.24,25.2,-8.8,.22,50,.27);
    if(!m.near)return;
    const u=a<0?1:-1;
    for(let k=0;k<10;k++)m.rect(2.08*u,1.26+k*2.52,.21,2.52,1.27-k*.902);
    m.rect(2.08*u,-2.55,.21,5.1,1.15);
    m.box(2.08*u,-2.55,.26,5.1,1,1.19,cream);
    for(let i=0;i<=10;i++){
      const z=2.52*i,y=.22-.902*i;
      m.box(2.08*u,z,.26,.26,y-.18,y+1.08,ivory);
      if(i)m.beam([2.08*u,y+1.86,z-2.52],[2.08*u,y+.96,z],.17,cream);
    }
    balcony(m,0,-4.99,4.14,.22,2);
    m.rect(0,-4.99,4.15,.24,1.24);
  });
  if(!m.near)return;
  m.frame(-45.6,-35,PI,()=>{
    for(const u of bays(70,10)) {
      m.box(u,.12,6.35,.34,-6.1,-1.67,0xb4ad9d,TEX.stone,1.67,.52);
      m.box(u,.21,6.6,.44,-1.68,-1.33,cream);
      face(m,u,.35,1.28,-1.22,.53,null,shadow);
    }
    for(const u of [-18,18]){
      const knot=[[u-12,-7.14,.45],[u-7,-4.21,.45],[u+7,-4.21,.45],[u+12,-7.14,.45]];
      for(let i=1;i<4;i++)m.beam(knot[i-1],knot[i],.38,granite);
    }
  });
  for(const x of [-137,69,139])for(let i=0;i<3;i++){
    const u=x-2.6*i,z=(x>80?-23:-32)+1.1*i;
    shrub(m,u,z,1.65,.22);
  }
}

function okryuBay(m,x,z,w,y,h,uv=drapes) {
  face(m,x,z,w+.28,y-.13,h+.25,null,0xb0a997);
  face(m,x,z+.04,w+.13,y-.07,h+.14,null,ivory);
  face(m,x,z+.09,w,y,h,uv);
  m.box(x,z+.04,w+.35,.31,y-.15,y-.035,ivory);
}
function hall(m,x,z,w,d,t,n,framed=false) {
  const y=.22;
  m.box(x,z,w,d,y-.67,t,cream,framed&&m.near?0:TEX.office,w/n,(t-y)/2);
  if(framed&&m.near)for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>{
    const W=j%2?d:w,Z=(j%2?w:d)/2+.06;
    const count=j%2?Math.max(3,Math.round(W/4.87)):n,bay=W/count;
    for(let k=0;k<2;k++){
      const v=y+k*(t-y)/2;
      for(const u of bays(W,count)){
        face(m,u,Z,bay*.69,v+1.02,3.43,null,ash);
        face(m,u,Z+.04,bay*.64,v+1.08,3.31,null,ivory);
        face(m,u,Z+.08,bay*.58,v+1.14,3.19,k?drapes:panes);
      }
    }
  });
  m.rect(x,z,w,d,t);
  if(!m.near)return;
  m.box(x,z,w+.27,d+.28,t-.61,t-.25,ivory);
  m.box(x,z,w+.24,d+.24,(t+y)/2-.2,(t+y)/2+.12,granite);
  m.box(x,z,w+.42,d+.42,y-.14,y+.47,granite);
}
function waterfront(m) {
  hall(m,-34.8,-15.5,54.7,19.4,11.42,9);
  hall(m,-34.35,-3.4,44.8,4.8,10.77,7);
  swept(m,-34.8,-15.6,61.85,35,12.65,4.9,0,1);
  m.frame(-34.35,-30,PI,()=>{
    // Walk behind the nine arches. The upper storey has seven larger bays.
    m.box(0,-2.48,44.9,5.13,4.94,12.52,cream);
    m.rect(0,-2.48,44.9,5.13,12.52,4.94);
    m.box(0,0,45.3,.77,5.12,5.65,ivory);
    for(const x of bays(44.1,7)){
      if(m.near){
        okryuBay(m,x,.12,4.35,6.72,4.33,panes);
        m.box(x,.1,4.82,.61,9.9,10.19,ivory);
      }else face(m,x,.18,4.34,6.72,4.38,panes);
    }
    for(let i=0;i<=7;i++)col(m,6.3*(i-3.5),.27,.47,5.62,12.28,ivory);
    balcony(m,0,.43,44.94,5.56);
    const step=44.1/9;
    for(let i=0;i<=9;i++){
      const x=step*(i-4.5);
      m.box(x,-.05,.82,.87,.22,5.06,cream);
      m.rect(x,-.05,.82,.87,5.06);
      if(!m.near||i===9)continue;
      const k=x+step/2;
      const point=(j,z)=>[k+(step-.8)*.5*cos(j*PI/6),3.82+.68*sin(j*PI/6),z];
      for(let j=0;j<6;j++){
        const p=point(j,.38),q=point(j+1,.38);
        m.face(p,q,[q[0],5.05,.38],[p[0],5.05,.38],ivory);
        m.face(p,q,point(j+1,-.48),point(j,-.48),ash);
        m.beam(p,q,.15,granite);
      }
    }
    for(const s of both)m.box(22.12*s,-1.81,.5,3.61,4.76,5.28,ivory);
  });
}
function okryuPorch(m) {
  deck(m,0,11.93,25.11,12.34,1.29,granite,-.55,1.15);
  stairs(m,0,18.1,21.8,5.46,.04,1.29,8);
  m.box(0,6.6,21.96,16.16,.38,12.25,cream);
  m.rect(0,6.6,21.96,16.16,12.25);
  swept(m,0,6.31,29.4,23.6,12.82,3.94,0,2);
  m.box(0,15,23,2.34,5.62,6.13,ivory);
  m.box(0,16.48,11.7,3.9,5.38,6.33,cream);
  m.box(0,16.48,11.93,4.05,6.31,6.47,ivory);
  for(const s of both){
    if(m.near){
      m.frame(s*10.98,11.02,-s*PI/2,()=>{
        okryuBay(m,0,.04,3.82,2.03,3.28,panes);
        okryuBay(m,0,.04,3.82,6.58,3.63);
        m.box(0,.14,7.24,.41,5.64,6.12,ivory);
      });
      okryuBay(m,s*7.25,14.72,4.4,2.03,3.26);
      okryuBay(m,s*7.25,14.72,4.4,6.58,3.63);
      balcony(m,s*8.62,16.04,5.33,6.13);
      m.box(s*3.48,15.26,1.07,1.28,1.29,5.62,cream);
      m.rect(s*3.48,15.26,1.07,1.28,5.62);
      m.box(s*3.48,16,.28,.26,3.22,4.24,ivory);
      face(m,s*3.48,16.15,.22,3.27,.89,bulb);
      face(m,s*8.7,16.22,5.32,5.75,.3,rosettes);
      face(m,s*.48,14.89,.87,4.9,.53,null,0x895733);
      for(let k=0;k<4;k++)face(m,s*.48,14.94,.72,5.01+k*.095,.026,null,gold);
    } else for(let i=0;i<2;i++)face(m,s*7.25,14.9,4.4,2.03+i*4.55,3.37,drapes);
    for(const x of [3.65,10.61])col(m,x*s,14.91,.345,6.1,11.93,ivory);
    m.box(s*10.57,15,.76,.71,1.26,5.93,ivory);
    m.rect(s*10.57,15,.76,.71,5.93);
  }
  if(m.near){
    okryuBay(m,0,14.72,4.94,6.58,3.59,panes);
    m.box(0,14.74,22.45,.76,11.19,11.59,ivory);
    m.box(0,14.63,22.39,.88,11.87,12.27,granite);
    for(const u of [-10.61,-3.65,3.65,10.61]){
      m.box(u,15.02,.81,.77,11.24,11.62,ivory);
      face(m,u,15.445,.66,11.3,.27,patch(1,182,36,19));
    }
    trim(m,0,18.48,11.69,6.44,.39,emerald,2.4);
    m.box(0,18.43,11.94,.17,6.82,6.92,pine);
    for(const s of both)for(const x of [1.46,4.26])m.box(s*x,17.1,.2,2.82,6.46,6.87,pine);
    face(m,0,14.78,5.64,1.29,3.42,null,shadow);
    for(const u of bays(5.54,4)){
      face(m,u,14.83,1.28,1.34,2.34,null,0x793738);
      face(m,u,14.88,1.24,1.46,2.1,panes,0xee8c83);
      m.box(u-.65,14.86,.08,.17,1.29,4.7,pale);
      m.box(u+Math.sign(-u)*.55,15,.071,.11,2.13,2.77,white);
    }
    face(m,0,14.86,5.47,3.77,.83,panes);
    m.box(0,14.86,5.67,.16,3.64,3.75,pale);
  }else face(m,0,15,5.64,1.29,3.42,panes);
  m.box(0,15.26,5.12,.59,10.4,12.27,0x573321);
  face(m,0,15.59,5,10.46,1.76,restaurant);
}
function okryuLinks(m) {
  for(const [x,w] of [[-55.76,20.9],[-12.41,22.01]]){
    m.box(x,4.16,w,7.04,-.58,10.69,cream);
    m.rect(x,4.16,w,7.04,10.69);
    if(m.near)for(const u of bays(w,6)){
      okryuBay(m,x+u,7.71,1.93,1.25,3.31,panes);
      okryuBay(m,x+u,7.71,2.04,6.19,3.56);
      face(m,x+u,7.84,2.63,5.21,.65,rosettes);
    }else trim(m,x,7.73,w,.72,9.38,panes,3.6);
    m.box(x,7.65,w,.56,4.81,5.14,ivory);
    m.box(x,4.17,w,7.43,10.48,10.89,ivory);
    swept(m,x,4.17,w+4.45,10.77,11.05,1.83);
  }
  for(const [x,z,w,d] of [[-94.3,-1.16,19.6,7.56],[24.32,1,17.94,7],[76,17.59,8.58,6.88]]){
    m.box(x,z,w,d,5.42,10.28,cream,TEX.office,3.41,5);
    m.rect(x,z,w,d,10.28,5.42);
    swept(m,x,z,w+2.57,d+2.55,10.68,1.62);
    for(const s of both){
      if(m.near)m.box(x,z+s*d*.49,w,.49,5.18,5.71,ivory);
      for(const a of both)col(m,x+a*w*.34,z+s*d*.41,.31,.1,5.51);
    }
  }
}
function smallPavilion(m,x,z,w,d,t,angle=0){
  hall(m,x,z,w,d,t,Math.round(w/4.94),true);
  swept(m,x,z,(angle?d:w)+5.31,(angle?w:d)+5,t+.52,3.82,angle);
  if(!m.near)return;
  for(const s of both)m.frame(x,z+s*d/2,s<0?PI:0,()=>{
    const width=w+1.12,h=t*.51;
    m.box(0,.42,width,1.32,h-.41,h+.01,cream);
    balcony(m,0,1.04,width,h,3.45);
    for(const q of both)col(m,(w/2-.45)*q,.1,.29,.14,t-.04);
  });
}

export function okryugwan(m){
  riverside(m);
  waterfront(m);
  okryuLinks(m);
  for(const v of [[-120.66,12.92,39.7,20.69,11.65],[-110.83,-15,42.9,18.17,11.62],
    [-75.4,-2.78,18.22,25.40,11.89,PI/2],[6.97,-2,16.86,25.56,11.82,PI/2],
    [43.98,-13.46,43.21,18.05,11.56],[52.47,14.56,38.7,20.28,11.72],
    [108.24,20.42,55.83,18.39,11.6],[113.44,-9.73,55.24,19.7,11.59]])smallPavilion(m,...v);
  for(const v of [[-116.1,-25.7,17.03,10.63], [49.98,-23.33,16.73,10.54]]){
    const [x,z,w,d]=v;
    hall(m,x,z,w,d,11.75,3);
    swept(m,x,z,17.84,w+5,12.29,3.63,PI/2);
  }
  for(const [x,z,w,d] of [[-114.94,-1.61,21.8,8.6],[48.35,.06,23.85,9.1],[108.68,5.69,43.36,11.25]]){
    hall(m,x,z,w,d,10.29,6);
    m.box(x,z,w+.52,d+.56,10.13,10.52,ivory);
  }
  m.frame(-34.3,0,0,()=>okryuPorch(m));
  deck(m,-34.3,24.96,30.5,3.32,.075,granite,-.35,1.05);
  if(!m.near)return;
  for(const s of both){
    lamp(m,-34.3+s*12.54,22.02,.04,3.44);
    lamp(m,-34.3+s*41.22,19.08,.03,3.36);
    const x=-34.3+s*23.86;
    m.box(x,17.31,17.3,6.25,-.21,.26,granite);
    m.box(x,17.31,16.84,5.85,.22,.38,0x829955);
    for(const u of bays(15,5))shrub(m,x+u,18.28,1.25,.35);
    for(let j=0;j<11;j++)crown(m,x-7.23+j*1.45,15.61,.56,.4,.34,j%2?0xc04440:0xce8b50);
  }
  for(const [x,z,w] of [[-120.8,30,37],[52,30.3,34],[108,36.2,52]]){
    deck(m,x,z,w,4.9,.31,granite);
    for(const u of bays(w-5,6))shrub(m,x+u,z,1.92,.27);
  }
}

// People's Palace of Culture. A deep, walkable colonnade lies between the
// two projecting mosaic wings. A second nine-bay loggia crowns the first.
function auditorium(m,x,z,w,d,y,h,turn=0){
  m.box(x,z,w,d,-1.2,y,cream,TEX.office,4.26,y/Math.round(y/4.65));
  m.rect(x,z,w,d,y);
  if(m.near){
    stone(m,x,z,w+.38,d+.38,-.92,1.24);
    m.box(x,z,w+.61,d+.61,y-.78,y-.36,ivory);
    for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>{
      const span=j%2?d:w,Z=(j%2?w:d)/2;
      const n=Math.round(span/8.55);
      for(let i=0;i<=n;i++){
        const u=(span-.56)*(i/n-.5);
        m.box(u,Z,.52,.79,1.21,y-.58,granite);
      }
    });
  }
  swept(m,x,z,(turn?d:w)+5.8,(turn?w:d)+5.6,y+.27,h,turn,0,0x386c64);
}
function inminRear(m) {
  // West and east assembly halls are set behind the main entrance.
  auditorium(m,-68.2,-22.61,41.68,71.42,15.81,6.3,PI/2);
  auditorium(m,-11.4,-26.9,72,63,18.7,7.4);
  auditorium(m,61.4,13.86,73.3,71.6,15.12,6.52);
  for(const [x,z,w,d,y] of [[-90.85,-22.63,4.26,52.4,12.48],[-11.9,-60.98,54.8,6.55,12.25],
    [28.36,-49.27,7.51,12.93,10.95],[103,14.01,11.4,44.1,12.23],
    [111.96,12.34,8.5,18.33,10.48],[82.55,49.25,20.12,11.63,10.95]]){
    m.box(x,z,w,d,-.87,y,cream,TEX.office,4.2,y/3);
    m.rect(x,z,w,d,y);
    m.box(x,z,w+1.13,d+1.13,y-.26,y+.18,ivory);
    if(m.near)stone(m,x,z,w+.46,d+.46,-1,1.11);
  }
  swept(m,-11.9,-60.5,60.2,13.13,12.65,2.81,0,0,0x396e68);
  swept(m,103,14.01,49.15,14.9,12.62,2.64,PI/2,0,pine);
  swept(m,82.55,49.25,24,15.68,11.27,3.49,0,0,0x396e68);
  m.frame(-92.79,-23.33,PI/2,()=>{
    deck(m,0,.55,14.79,1.42,1.32);
    stairs(m,0,1.26,13.2,2.97,.02,1.32,8);
    m.box(0,.63,14.93,2.57,6.11,6.73,cream);
    for(const s of both)col(m,6.48*s,1.15,.39,1.32,6.24);
    if(m.near){
      m.box(0,.19,11.52,.27,1.32,6.11,ash);
      for(const x of bays(10.2,5))face(m,x,.37,1.7,1.32,3.91,panes);
      face(m,0,.37,10.32,5.42,.38,rosettes);
    }
  });
}
function mosaicTower(m,s) {
  const w=s<0?24.2:21.91, d=s<0?22.73:22.45;
  m.frame(s<0?-47.61:31.72,s<0?70.72:72.12,0,()=>{
    m.box(0,-d/2,w,d,-.96,17.04,cream);
    m.rect(0,-d/2,w,d,17.04);
    m.box(0,-d/2,w+1.85,d+1.69,10.68,11.48,ivory);
    swept(m,0,-d/2,w+7,d+6.55,17.42,6.36,0,1,0x377267);
    stone(m,0,-d/2,w+.52,d+.44,-.72,1.42,granite);
    const x=s*1.42,side=w*.53;
    m.box(x,.27,side+.77,.71,2.14,10.16,ash);
    face(m,x,.69,side,2.39,7.48,mosaics[s<0?0:1]);
    if(!m.near)return;
    m.box(0,-d/2,w+.55,d+.58,16.51,16.91,ivory);
    for(const u of both){
      const X=u*(w/2-2.56);
      okryuBay(m,X,.06,2.62,2.57,4.19,panes);
      okryuBay(m,X,.06,2.62,7.37,2.33,panes);
      m.box(u*w*.488,.19,.79,.82,1.4,10.75,granite);
      m.box(u*side/2+x,.54,.27,.37,2.16,10.16,ivory);
      m.box(u*w*.488,.2,1.03,1.14,10.13,10.59,ivory);
      m.frame(u*w/2,-d/2,-u*PI/2,()=>{
        for(const v of bays(d,5))for(let k=0;k<2;k++)
          okryuBay(m,v,.06,2.78,2.18+4.33*k,3.46,panes);
      });
    }
    for(let j=0;j<4;j++)m.frame(0,-d/2,j*PI/2,()=>{
      const W=j%2?d:w,D=(j%2?w:d)/2;
      balcony(m,0,D+.75,W+1.53,11.47);
      for(const u of bays(W,5))okryuBay(m,u,D+.09,W/5-1.26,11.98,3.87,panes);
      for(let i=0;i<=5;i++)col(m,(i/5-.5)*(W-.65),D+.32,.38,11.4,16.98);
    });
  });
}
function inminDoors(m) {
  const step=54.3/11;
  // The three high doors are set behind the very slender stone shafts.
  for(let i=0;i<11;i++){
    const x=(i-5)*step;
    if(abs(i-5)>1){
      okryuBay(m,x,.09,3.53,1.91,4.03,panes);
      okryuBay(m,x,.09,3.53,6.64,3.12,panes);
      continue;
    }
    m.box(x,.08,4.46,.37,1.26,5.72,0x513426);
    for(const u of [-1.49,0,1.49]){
      const v=x+u;
      face(m,v,.31,1.34,1.42,4.11,null,0x79412c);
      for(let k=0;k<2;k++){
        face(m,v,.34,1.08,1.65+k*1.94,1.62,null,0x673423);
        face(m,v,.38,.96,1.71+k*1.94,1.48,null,0x7e4835);
      }
      m.box(v+.47,.43,.07,.15,2.34,3.23,gold);
    }
    m.box(x,.18,4.61,.8,5.67,6.05,ivory);
    okryuBay(m,x,.12,4.26,6.18,3.54,panes);
  }
}
function inminEntry(m) {
  const step=54.3/11;
  deck(m,0,60.5,56.16,14.48,1.27,granite,-.54,1.14);
  stairs(m,0,67.74,45.42,6.9,.03,1.27,8,.42);
  m.box(0,60.02,57.57,14.11,10.28,13.5,cream);
  m.box(0,60.46,58.02,14,10.25,10.71,ivory);
  m.rect(0,60.46,57.6,14,13.5,10.24);
  for(const s of both){
    balcony(m,25.39*s,67.42,5.48,1.27);
    m.rect(25.39*s,67.42,5.48,.31,2.24);
  }
  swept(m,0,59.26,65.3,20.48,13.61,3.34,0,1,0x3c746b);
  swept(m,0,63.71,29.22,14.52,14.68,3.04,0,1,0x3c756a);
  for(let i=0;i<=11;i++){
    const x=(i-5.5)*step;
    col(m,x,63.89,.59,1.27,10.5);
    if(m.near){
      m.box(x,67.32,.88,.83,10.63,13.13,ivory);
      m.box(x,67.48,1.29,1.07,12.58,13.19,granite);
      face(m,x,68.05,1.06,12.73,.36,patch(2,182,54,19));
      if(i<11)face(m,x+step/2,67.13,4.23,10.81,1.08,patch(151,182,35,19));
    }
  }
  if(m.near){
    m.frame(0,54.47,0,()=>inminDoors(m));
    for(const s of both){
      m.box(25.77*s,55.17,5.76,1.02,1.25,1.86,granite);
      m.box(25.77*s,55.15,5.23,.82,1.86,2.16,cream);
    }
    trim(m,0,67.13,54.3,12.07,.42,rosettes,5);
    for(const x of bays(54,7)){
      m.box(x,60.2,.38,10.8,9.83,10.33,granite);
      m.box(x,59.46,.64,.64,9.74,9.95,ivory);
      face(m,x,59.81,.49,9.78,.14,bulb);
    }
  }else for(const x of bays(54.3,11))face(m,x,54.57,3.7,1.32,7.78,panes);
  m.box(0,67.69,9.22,.93,10.49,12.98,0x513223);
  face(m,0,68.22,9.05,10.56,2.33,palace);
}
function loggia(m) {
  m.box(0,42.41,38.7,36.75,13.13,17.81,granite);
  m.box(0,39.47,34.8,30,17,23.18,cream,TEX.office,3.79,6.2);
  m.box(0,43.6,40.42,37.13,17.15,17.61,ivory);
  m.box(0,43,36.89,35.31,22.26,23.24,cream);
  for(let i=0;i<=9;i++){
    const x=(i-4.5)*3.87;
    col(m,x,59.12,.38,17.62,22.68,cream);
    if(!m.near)continue;
    for(const s of both)m.box(x+.36*s,59.14,.52,.54,21.74,22.33,granite);
    m.box(x,59.15,1.93,1.53,22.03,22.41,ivory);
    if(i<9){
      okryuBay(m,x+1.935,54.54,3.22,18.21,3.66,panes);
      m.box(x+1.935,60.24,3.61,.47,22.29,22.68,ivory);
    }
  }
  if(m.near){
    balcony(m,0,61.87,39.94,17.58);
    trim(m,0,60.73,36.83,22.76,.43,rosettes,4.16);
    for(const s of both)for(const z of [55.19,51,46.73,42.38,38.11,33.8,29.49])
      col(m,s*17.42,z,.42,17.67,22.66);
  }
  swept(m,0,32.17,42.13,21.84,23.54,4.93,0,0,0x38695e,.67);
  swept(m,0,52.11,48.84,24.34,23.69,7.53,0,2,0x38695e,.81);
}
function inminGarden(m) {
  if(!m.near)return;
  for(const s of both){
    const x=-7.49+s*44.1;
    m.box(x,92.4,38.51,15.12,-.44,.18,granite);
    m.box(x,92.4,37.98,14.52,.17,.24,0x819257);
    for(const u of bays(20,4))shrub(m,x+u,89.33,1.46,.22);
    const u=x+s*3.92;
    m.ring(u,94.15,.47,.5,.17,.31,.34,2.27,0x675840,7,null);
    crown(m,u,94.15,3.21,2.41,1.58,0x3d522b);
    for(const k of both)crown(m,u+1.95*k,94.58,1.82,1.56,1.22,cypress);
    m.rect(u,94.15,.75,.77,2.59);
    lamp(m,x-s*17.81,86.7,.19,4.02,5);
    lamp(m,x+s*11.3,92.4,.23,5.51,5);
    // A pair of low white fences interrupted by the open central aisle.
    const a=-7.49+s*22.68;
    for(const y of [.22,.78])m.box(a,105.9,13.33,.09,y,y+.06,pale);
    for(const t of [-6.62,0,6.62]){
      m.box(a+t,105.9,.09,.1,-.08,.85,pale);
      m.box(a+t,105.9,.39,.56,-.06,.11,grey);
    }
    m.rect(a,105.9,13.33,.09,.86);
  }
  m.box(18.96,86.06,.18,.18,-.09,5.98,grey);
  m.rect(18.96,86.06,.21,.21,6.31);
  m.box(18.96,86.2,3.98,.51,5.1,6.45,shadow);
  face(m,18.96,86.51,3.81,5.19,1.18,time);
}
export function inmin(m){
  inminRear(m);
  m.box(-10.91,26.89,71.12,44.32,-.81,13.36,cream,TEX.office,4.36,4.31);
  m.rect(-10.91,26.89,71.12,44.32,13.36);
  m.box(-7.49,49.42,56.12,10.17,-.64,13.46,0xbeb8aa);
  m.rect(-7.49,49.42,56.12,10.17,13.46);
  swept(m,-10.91,26.18,77.2,51.21,13.87,4.16,0,0,0x366961);
  for(const s of both)mosaicTower(m,s);
  m.frame(-7.49,0,0,()=>{
    inminEntry(m);
    loggia(m);
  });
  inminGarden(m);
}

// Mangyongdae. The great curved walls sweep outwards from a straight
// thirteen-bay centre. The forecourt follows the stair lines, a little
// east of the centre of the entrance doors in the local coordinates.
const chalk=0xe9e9e6, window=0x64656a, silver=0xd5d7d6, court=-22.6;
const at=([x,z],y)=>[x,y,z];
function segment(m,p,q,fn) {
  const dx=q[0]-p[0],dz=q[1]-p[1];
  m.frame((p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(dz,dx),()=>fn(hypot(dx,dz)));
}
function curtain(m,x,z,w,y,t,columns=2,rows=7,c=window) {
  m.wall([x-w/2,y,z],[x+w/2,y,z],[x-w/2,t,z],[x+w/2,t,z],c,TEX.glass,columns,rows);
}
function ribbon(m,p,q,y,t,c,bay=1.62,row=1.32,tex=TEX.panel){
  m.wall(at(p,y),at(q,y),at(p,t),at(q,t),c,m.near?tex:0,hypot(q[0]-p[0],q[1]-p[1])/bay,(t-y)/row);
}
function cladding(m,x,z,w,d,y,t,c=chalk) {
  m.box(x,z,w,d,y,t,c,m.near?TEX.panel:0,1.74,1.44);
}
function folded(m,pts,centre,y,t,c,top=c) {
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length];
    ribbon(m,p,q,y,t,c);
    m.tri(at(centre,t),at(p,t),at(q,t),top);
  }
}
function chamfer(w,d,k){
  const a=w/2,b=d/2;
  return [[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],[a-k,-b],[-a+k,-b],[-a,-b+k],[-a,b-k]];
}
function stripWindow(m,w,b,t,emblem=false) {
  const rib=emblem?1.54:1.11,pane=w-rib;
  curtain(m,0,.06,pane,b,t-7,3,7);
  curtain(m,0,.08,pane,t-5.51,t-4.14,3,1);
  if(!m.near)return;
  m.box(-w/2,.02,rib,1.1,b-.11,t,ivory,TEX.panel,1.36,1.82);
  m.box(-w/2,.63,rib*.65,.28,b+.06,t-.07,chalk,TEX.panel,1.33,1.78);
  m.box(0,.04,pane,.63,t-7.01,t-5.58,silver,TEX.panel,1.11,1.45);
  if(emblem){
    m.box(0,.45,1.46,.5,t-7.47,t-5.16,rim);
    face(m,0,.74,1.22,t-7.22,1.79,patch(2,182,17,19),white);
  }
}
function palaceCentre(m) {
  const x=-25.21,w=69.88,b=7.24;
  m.box(x,7.66,w,35.35,-1,47.36,chalk,TEX.office,4.06,4.62);
  m.rect(x,7.66,w,35.35,47.36);
  cladding(m,x,26.42,w,2.33,13.11,47.51);
  m.frame(x,27.59,0,()=>{
    const bay=60.25/13;
    for(const u of bays(60.25,13))m.frame(u,0,0,()=>stripWindow(m,bay,15.55,47.47,true));
    for(const s of both){
      cladding(m,s*32.49,.01,4.68,1.56,15.46,47.45);
      if(m.near)cladding(m,s*34.33,-4.02,1.31,7.19,15.48,47.37,silver);
    }
    m.box(0,1.06,14.04,1.11,34.95,42.34,pale);
    face(m,0,1.66,13.61,35.34,6.66,frames);
    if(m.near)for(const u of [-3.2,3.2]){
      for(const s of both)m.box(u+s*2.98,1.68,.16,.14,35.72,41.72,0x8a6a40);
      m.box(u,1.68,6.14,.14,35.63,35.83,0x89653c);
    }
  });
  const n=m.near?40:18;
  m.ring(x,10.3,14.6,14.6,47.38,15.11,15.11,51.49,window,n,null,0,TEX.glass,2);
  m.ring(x,10.3,14.89,14.89,51.39,17.12,17.12,52.1,ash,n,null);
  m.ring(x,10.3,17.12,17.12,52.1,17.43,17.43,52.92,pale,n,null);
  m.ring(x,10.3,17.43,17.43,52.92,15.87,15.87,53.41,ivory,n,granite);
  if(m.near)for(let j=0;j<n;j++){
    const a=TAU*j/n;
    m.beam([x+14.62*cos(a),47.34,10.3+14.62*sin(a)],
      [x+15.14*cos(a),51.51,10.3+15.14*sin(a)],.16,rim);
  }
  // A broad stone lintel above the entrance and a lower offset parapet.
  cladding(m,x,35.63,70.1,21.84,-.97,18.12);
  m.rect(x,35.63,70.1,21.84,18.12);
  cladding(m,x,32.1,33.6,9.34,17.95,21.71);
  cladding(m,x,46.14,70.64,2.39,14.44,18.51);
  for(const u of bays(57.91,11)) {
    const a=x+u;
    curtain(m,a,46.64,4.48,b,12.84,4,2);
    if(!m.near)continue;
    m.box(a,46.71,4.52,.23,10.13,10.27,grey);
    if(abs(u)<6){
      m.box(a,46.7,2.43,.26,13.09,14.21,0x9c3228);
      for(let j=0;j<3;j++)face(m,a,46.89,1.77-j*.27,13.29+.27*j,.06,null,gold);
      for(const v of bays(4.44,4)){
        m.box(a+v+.52,46.74,.087,.21,b,10.18,grey);
        m.box(a+v+Math.sign(-v)*.34,46.92,.07,.14,8.16,8.81,ivory);
      }
    }
  }
  if(m.near)for(const s of both){
    const a=x+s*32.31;
    m.box(a,46.72,2.08,.22,11.95,14.03,ash);
    face(m,a,46.89,1.92,12.02,1.93,patch(2,182,17,19),0xffe391);
  }
}

// The roof lettering follows the tangent of the curved wings. Each
// letter is framed separately, so the spacing survives an oblique view.
function roofLetters(m,s,cx,top) {
  const n=s<0?9:8,w=s<0?28:24,step=1.46/(n-1);
  for(let i=0;i<n;i++){
    const a=-1.13+(s<0?n-1-i:i)*step,theta=-Math.atan2(-s*cos(a),-sin(a));
    const x=cx+s*39.3*cos(a),z=54+39.3*sin(a);
    m.frame(x,z,theta,()=>{
      if(m.near){
        for(const u of both)m.beam([u*.91,top-.09,0],[u*.91,top+2.66,0],.087,metal);
        m.beam([0,top,-1.36],[0,top+2.22,.08],.094,metal);
        m.box(0,.04,2.98,.2,top+.45,top+3.42,rim);
      }
      face(m,0,.19,2.97,top+.52,2.93,patch(w*i+.89,s<0?203:230,w-1.78,25));
    });
  }
}
function galleryWing(m,s) {
  const cx=s<0?-60.08:9.73,inner=s<0?35.5:37.64,outer=s<0?54.33:57.13;
  const n=19,top=43.23,base=15.41;
  const loc=(i,r)=>{
    const a=-PI/2+(PI/2+.629)*i/n;
    return [cx+s*r*cos(a),54+r*sin(a)];
  };
  const bow=seq(n+1,i=>loc(i,outer)),front=seq(n+1,i=>loc(i,inner));
  const along=[[cx,46.46],[cx+s*5.17,49.18],[cx+s*6.6,53.08],
    [cx+s*5.33,58.48],[cx+s*(s<0?32.61:37.17),66.89],front[n]];
  const outline=[...along,...bow.slice().reverse()];
  folded(m,outline,[cx+s*26.77,35.5],-.74,base,chalk,rim);
  m.block(outline,base);
  for(let i=0;i<n;i++){
    const a=front[i],b=front[i+1],p=bow[i],q=bow[i+1];
    ribbon(m,a,b,base,top,chalk,1.59,1.51);
    m.wall(at(p,base),at(q,base),at(p,top),at(q,top),silver,TEX.office,1,6);
    m.face(at(a,top),at(p,top),at(q,top),at(b,top),rim);
    // The road-facing opening is on the inside of each arc.
    segment(m,s<0?b:a,s<0?a:b,w=>stripWindow(m,w,base,top));
    if(m.near)m.beam(at(p,top+.03),at(q,top+.03),.27,pale);
  }
  ribbon(m,front[n],bow[n],base,top,chalk);
  if(m.near){
    segment(m,s<0?along[4]:along[3],s<0?along[3]:along[4],w=>{
      curtain(m,0,.08,w-.08,.88,10.03,10,2);
      m.box(0,.21,w+.46,.79,9.98,10.71,grey);
      for(const u of bays(w,7))m.box(u,.19,.42,.52,.16,10.16,cream);
    });
  }
  roofLetters(m,s,cx,top);
}
function glassTower(m,s) {
  // Chamfered ends turn towards the approach, not towards the main wall.
  const x=s<0?-94.31:49.51,z=s<0?79.16:80.1;
  m.frame(x,z,s*.754,()=>{
    const shell=chamfer(17.98,15.61,2.93);
    folded(m,shell,[0,0],-.82,54.29,white,rim);
    m.block(shell,54.29);
    const crest=chamfer(11.51,14.72,1.19);
    folded(m,crest,[0,0],54.28,57.21,chalk,ivory);
    const collar=chamfer(20.11,17.61,3.32);
    folded(m,collar,[0,0],13.02,15.97,ivory);
    for(const y of [1,15.97]){
      const h=y>3?45.82:13.05;
      curtain(m,0,7.91,10.95,y,h,4,y>3?7:3,0x5e6364);
      if(m.near)for(const a of both) {
        const p=[a*5.86,7.82],q=[a*8.98,4.89];
        m.wall(at(p,y),at(q,y),at(p,h),at(q,h),grey,TEX.glass,1,y>3?7:3);
        m.box(a*5.71,7.87,.39,.51,y,h,pale);
      }
    }
    if(!m.near)return;
    m.box(0,7.86,11.39,.39,46.37,47.15,0x9c7264);
    m.box(0,7.94,4.42,.52,47.34,51.83,rim);
    face(m,0,8.24,4.08,47.52,4.08,patch(2,182,17,19),white);
    for(const a of both)cladding(m,8.91*a,0,.77,10.32,.03,54.36);
  });
}
function outerHall(m,s){
  const x=s<0?-142.8:94.96,z=s<0?71.49:73.24;
  m.frame(x,z,0,()=>{
    m.box(0,-34.26,42.28,61.37,-1,27.72,silver,TEX.office,4.2,4);
    m.rect(0,-34.26,42.28,61.37,27.72);
    for(const v of [-2.89,-65.49]){
      cladding(m,0,v,45.72,5.8,-1,28.03);
      m.rect(0,v,45.72,5.8,28.03);
    }
    for(let i=0;i<2;i++){
      const y=i?5.21:.29;
      for(const u of bays(42.38,9))curtain(m,u,.08,3.7,y,y+(i?8:3.72),3,i?2:1);
    }
    cladding(m,0,.14,46.57,2.06,4.04,5.61);
    cladding(m,0,.31,47.57,2.83,12.15,14.92);
    m.box(0,.1,39.18,.59,15.44,26.94,grey);
    face(m,0,.48,38.56,15.76,10.89,mosaics[2],s<0?0xf1f6ff:0xfff6f1);
    if(m.near){
      for(const u of both)cladding(m,21.78*u,-1.11,2.49,3.13,.32,28.26,pale);
      for(const u of bays(42.38,9))m.box(u+2.36,.16,.64,.56,.09,12.17,cream);
      m.box(0,-34.16,43.08,62.91,27.62,28.19,rim);
    }
  });
  m.box(s<0?-113.69:66.41,45.73,16.88,40.71,-.74,18.37,chalk,TEX.office,4.2,4.71);
  m.rect(s<0?-113.69:66.41,45.73,16.88,40.71,18.37);
}
function rearSchool(m){
  for(const [x,z,w,d,h] of [[-25.17,-15.15,39.6,10.42,21.45],[-23.16,-46.49,84.1,53.33,31.4],[-24.61,-89.73,69.56,33.67,23.4]]){
    m.box(x,z,w,d,-1.16,h,pale,TEX.office,4.54,h/5.11);
    m.rect(x,z,w,d,h);
    m.box(x,z,w+.69,d+.79,h-.85,h+.41,silver);
    if(m.near){
      for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>{
        const W=j%2?d:w,D=j%2?w:d;
        for(const u of bays(W,Math.max(1,Math.round(W/8.69))))m.box(u,D/2,.74,.71,.37,h-.75,chalk);
      });
    }
  }
  cladding(m,-23.4,-46.5,49.55,43.08,31.63,35.42);
  m.box(-23.4,-46.5,46.21,39.52,35.34,36.71,grey,TEX.glass,2.18,1.49);
  m.box(-23.4,-46.5,48.39,40.81,36.67,37.11,ivory);
  // An elevated connector crosses the service road between the rear halls.
  m.box(-26.04,-117.85,5.37,22.86,5.11,10.09,chalk,TEX.office,3.42,4.98);
  m.rect(-26.04,-117.85,5.37,22.86,10.09,5.11);
  m.frame(-24.89,-151.75,-.014,()=>{
    const p=chamfer(60.37,45.71,4.57);
    folded(m,p,[0,0],-1.27,17.22,chalk,rim);
    m.block(p,17.22);
    for(let i=0;i<p.length;i++)segment(m,p[i],p[(i+1)%8],w=>{
      curtain(m,0,.09,w-.14,3.03,13.71,Math.round(w/2.31),3);
      if(m.near)for(const u of bays(w,Math.max(1,Math.round(w/4.8))))
        m.box(u,.26,.54,.67,1.02,16.39,ivory);
    });
    cladding(m,0,0,48,34.59,17.14,18.36);
  });
}

// Triangle strips with parallel-transported section axes give the cast
// bronze flowing profiles and keep thin silhouettes solid from both sides.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const normal=a=>a.map(v=>v/hypot(...a));
function cast(m,line,c=bronze,n=6){
  let v=[1,0,0],last;
  for(let i=0;i<line.length;i++){
    const p=line[i],a=line[max(0,i-1)],b=line[min(line.length-1,i+1)];
    const u=normal([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    if(abs(dot(v,u))>.96)v=abs(u[1])>.91?[0,0,1]:[0,1,0];
    const h=dot(v,u);
    v=normal(v.map((x,j)=>x-h*u[j]));
    const w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const ring=seq(n,j=>v.map((x,k)=>p[k]+x*p[3]*cos(j*TAU/n)+w[k]*(p[4]??p[3])*sin(j*TAU/n)));
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      if(last)m.face(last[j],last[k],ring[k],ring[j],c);
      if(!i)m.tri(p,ring[k],ring[j],c);
      else if(i===line.length-1)m.tri(p,ring[j],ring[k],c);
    }
    last=ring;
  }
}
function bronzeForm(m,x,y,z,w,h,d,c=bronze,n=7) {
  cast(m,[[x,y-h*.97,z,max(.036,.29*w),max(.036,.31*d)],[x,y-h*.42,z,w*.92,d*.9],
    [x,y+h*.36,z,w,d],[x,y+h*.94,z,max(.036,.38*w),max(.036,.4*d)]],c,n);
}
function steed(m,h) {
  // A bounding horse. The body sweeps up from the haunches through the
  // chest and bends sharply at the poll. Knees and hocks fold separately.
  const bright=0xa06746,deep=0x71422f;
  const sculpture=m;
  m={
    face:(a,b,c,d,t)=>sculpture.face(up(a,h),up(b,h),up(c,h),up(d,h),t),
    tri:(a,b,c,t)=>sculpture.tri(up(a,h),up(b,h),up(c,h),t)
  };
  cast(m,[[0,3.27,-1.87,.33,.43],[0,3.43,-1.53,.61,.7],[0,3.51,-.82,.58,.64],
    [0,3.74,-.17,.7,.82],[0,4.01,.45,.63,.73],[0,4.39,.74,.53,.66],
    [0,5.01,.82,.38,.54],[0,5.55,1.07,.3,.43],[0,5.69,1.38,.32,.41],
    [0,5.4,1.79,.245,.3],[0,5.25,2.12,.23,.23]],bronze,9);
  bronzeForm(m,0,5.31,1.4,.31,.36,.41,0x8e5439);
  for(const s of both) {
    cast(m,[[s*.17,5.86,1.19,.138],[s*.21,6.11,1.19,.12,.06],[s*.25,6.31,1.31,.041]],bright,5);
    bronzeForm(m,s*.284,5.64,1.53,.073,.068,.086,0x4e3327,5);
    bronzeForm(m,s*.194,5.35,2.06,.06,.061,.074,deep,5);
    const foot=s>0?[.42,3.28,1.8,.17]:[-.4,2.91,1.35,.18];
    cast(m,[[.31*s,4.19,.32,.37],[.39*s,3.86,.82,.24],
      [.44*s,4.12+s*.19,1.59,.14],[.48*s,4.04+s*.22,1.78,.168],
      [.44*s,foot[1]+.18,foot[2]-.071,.094],foot]);
    cast(m,[[s*.32,3.39,-1.11,.4],[s*.37,3.01,-1.53,.28],
      [s*.39,2.94,-2.08,.17],[s*.34,2.64,-2.56,.13],
      [s*.32,2.45+s*.26,-2.98,.083],[s*.36,2.29+s*.28,-3.08,.15]],bronze);
    // Individual tapered vanes on both sides of each lifted wing.
    for(let i=0;i<6;i++) {
      const f=i/5;
      cast(m,[[s*.33,4.28,.59-.21*i,.14,.24],
        [s*(1.01-.37*f),4.67-.48*f,-.28-1.11*f,.22,.24],
        [s*(1.87-.99*f),5.04-.81*f,-1.39-1.16*f,.141,.22],
        [s*(2.17-1.27*f),5.2-1.23*f,-2.04-1.24*f,.049,.063]],i%2?bright:bronze,5);
    }
  }
  for(let i=0;i<6;i++){
    cast(m,[[0,5.81-.25*i,.94-.09*i,.15],[.11,5.84-.25*i,.63-.13*i,.15],
      [.05,5.64-.26*i,.28-.15*i,.057]],i%2?deep:bronze,5);
  }
  for(const s of [-1,0,1])cast(m,[[0,3.6,-1.52,.18],[s*.18,3.52,-2.21,.148],
    [s*.29,3.16+s*.1,-2.84,.138],[s*.35,3.32+s*.18,-3.61,.045]],s?bronze:bright,5);
}
function rider(m,y,pose,c) {
  for(const s of both){
    cast(m,[[s*.14,y+.7,0,.11],[s*.2,y+.36,.077,.088],[s*.22,y+.04,0,.074]],c,5);
    const k=pose*s+.6;
    cast(m,[[s*.23,y+1.27,0,.1],[s*.49,y+1.15+.17*k,.06,.082],
      [s*.6,y+.96+.51*k,.23,.062],[s*.6,y+.92+.59*k,.22,.09]],c,5);
  }
  cast(m,[[0,y+.56,0,.27,.18],[0,y+.98,0,.21,.14],[0,y+1.27,0,.27,.19],[0,y+1.4,0,.094,.08]],c);
  bronzeForm(m,0,y+1.56,.041,.196,.219,.21,c);
  bronzeForm(m,0,y+1.66,-.023,.218,.134,.22,tint(c,.77));
  m.beam([0,y+1.48,.17],[0,y+1.53,.282],.078,c);
}
function plinth(m) {
  const y=7.24;
  deck(m,0,0,13.47,16.27,y+.17,rim,y-.25,1.03);
  cladding(m,0,0,5.32,14.38,y+.17,y+3.35,ivory);
  m.rect(0,0,5.32,14.38,y+3.35);
  for(const s of both){
    m.box(s*2.41,0,.47,14.78,y+.16,y+3.43,chalk);
    m.box(s*4.64,0,3.91,13.86,y+.17,y+.79,cream);
    m.box(s*4.64,0,3.54,13.53,y+.75,y+.89,cypress);
    m.rect(s*4.64,0,3.91,13.86,y+.89);
  }
}
function chariot(m) {
  const h=10.65,c=0x975a3d;
  // Cloud scrolls form the support for a pair of leaping horses.
  cast(m,[[0,h+.43,-6.83,.66,.4],[0,h+.62,-5.84,1.7,.61],[0,h+.62,1.76,1.87,.65],
    [0,h+1.31,4.16,1.72,1.6],[0,h+.47,6.83,1.18,.47]],bronze,m.near?8:5);
  for(const s of both){
    if(m.near)for(let i=0;i<6;i++){
      const v=5.6-i*2.12,r=i===1?1.93:1.07;
      cast(m,[[s*1.23,h+.25,v+1.28,.19,.21],[s*1.62,h+.5,v+.36,.29,.44],
        [s*1.76,h+.72*r+.46,v-.35,.39,.39],[s*1.62,h+.77*r+.65,v-.09,.225,.38],
        [s*1.53,h+.65*r+.51,v+.27,.097]],i%2?bronze:c);
    }
    if(m.near){
      cast(m,[[s*.88,h+.19,5.24,.72],[s*.94,h+1.21,4.22,.91],
        [s*.89,h+2.19,3.49,.79],[s*.87,h+3.59,3.21,.45]],bronze,8);
      cast(m,[[s*.84,h+.24,6.09,.22,.34],[s*1.38,h+.95,4.89,.32,.39],
        [s*1.57,h+1.81,4.13,.28,.42],[s*1.46,h+2.11,3.72,.2,.23],
        [s*1.66,h+2.54,3.31,.24,.28],[s*1.51,h+2.92,3.66,.22,.27],
        [s*1.38,h+2.56,3.8,.1,.13]],c);
    }
    m.frame(s*1.04,4.03+s*.52,-s*.186,()=>{
      if(!m.near){
        m.beam([0,h+1.55,-1.41],[0,h+4.1,.54],1.15,bronze);
        m.beam([0,h+4,.54],[0,h+5.64,1.26],.74,c);
        m.beam([0,h+5.64,1.26],[0,h+5.43,2.04],.48,bronze);
      }else steed(m,h+.1-s*.16);
    });
  }
  m.box(0,-3.43,3.48,5.21,h+1.26,h+2.41,bronze);
  if(!m.near)return;
  for(const s of both){
    for(let i=0;i<3;i++){
      const x=s*(1.62+i*.079),t=h+1.53+i*.43;
      cast(m,[[x,t+.46,-6.56,.14],[x,t+.54,-5.7,.24],[x,t,-3.92,.225],
        [x,t-.2,-2.18,.21],[x,t+.32,-.73,.25],[x,t+.68,-.47,.15]],i===2?c:bronze);
    }
    m.frame(1.76*s,-3.47,-s*PI/2,()=>{
      const n=16,point=(i,r)=>[r*cos(i*TAU/n),h+1.33+r*sin(i*TAU/n),0];
      for(let i=0;i<n;i++){
        m.beam(point(i,1.15),point(i+1,1.15),.17,c);
        if(!(i%2))m.beam(point(i,0),point(i,1.16),.095,0x73432e);
      }
      bronzeForm(m,0,h+1.33,0,.26,.26,.29,c,6);
    });
    m.beam([s*1.84,h+2.12,-.67],[s*1.51,h+3.46,3.36],.151,c);
    for(const x of [1.02,1.45])m.beam([s*x,h+2.49,-1.82],[s*x,h+3.18,2.98],.05,0x704433);
  }
  cast(m,[[0,h+2.42,-5.97,1.36,.41],[0,h+2.81,-5.12,1.44,.62],
    [0,h+2.65,-3.43,1.45,.65],[0,h+2.28,-1.62,1.48,.44]],bronze,9);
  for(const [x,z,t,a] of [[-1.2,-1.68,.14,-1],[.22,-1.85,.34,1],[1.18,-2.78,.51,1],
    [-.84,-3.43,.86,-1],[.41,-4.91,1.19,-1],[-1.17,-5.15,1.04,1],[1.23,-4.11,.82,-1]]){
    m.frame(x,z,x*.24,()=>{
      bronzeForm(m,0,h+2.41+t/2,0,.46,t*.57+.12,.48,bronze);
      rider(m,h+2.41+t,a,c);
    });
  }
  // A curling banner with an actual return surface and a tapered tail.
  m.beam([-.29,h+4.34,-4.98],[-.61,h+6.7,-4.9],.097,c);
  cast(m,[[-.61,h+6.52,-4.9,.066,.3],[-.51,h+6.43,-5.29,.066,.32],
    [-.28,h+6.39,-5.61,.066,.32],[.12,h+6.54,-6.05,.065,.31],
    [.25,h+6.55,-6.38,.061,.28],[.39,h+6.34,-6.55,.065,.29],
    [.42,h+5.99,-6.41,.068,.28],[.37,h+5.76,-6.58,.065,.29],
    [.22,h+5.69,-7.22,.065,.26],[-.13,h+5.72,-7.91,.051,.22],[-.2,h+5.82,-8.25,.05,.18]],c);
}

function storyFigures(m,s) {
  const c=0xa47f62;
  bronzeForm(m,0,7.54,0,1.01,.39,.93,c);
  if(s<0){
    // A bear and basket on the edge of a terraced hedge.
    bronzeForm(m,0,8.67,0,.62,.91,.57,c);
    bronzeForm(m,0,9.56,.07,.55,.58,.51,c);
    bronzeForm(m,0,9.51,.53,.32,.23,.21,0xc29b79);
    bronzeForm(m,0,9.62,.73,.14,.104,.07,0x65422e,5);
    for(const a of both){
      bronzeForm(m,a*.39,9.97,-.15,.186,.18,.21,c,5);
      bronzeForm(m,a*.21,9.72,.51,.068,.073,.071,0x614533,5);
      cast(m,[[a*.33,8.58,0,.26],[a*.39,8.15,.14,.21],[a*.34,7.65,.06,.19]],c);
      cast(m,[[a*.42,9.11,.09,.26],[a*.72,9.03,.17,.19],[a*.9,9.17+a*.1,.43,.176]],c);
    }
    m.ring(.97,.47,.26,.26,9.3,.53,.53,9.63,0x98664b,9);
  }else{
    // A seated child cradled by a crescent.
    cast(m,[[-.73,7.7,.26,.31],[.05,7.99,.16,.36],[.8,8.44,.06,.41],
      [1.11,9.12,0,.41],[.99,9.93,-.13,.31],[.5,10.58,.06,.23],[-.45,10.92,.14,.052]],c,8);
    bronzeForm(m,-.16,8.49,.41,.37,.54,.36,c);
    bronzeForm(m,-.41,8.99,.48,.26,.3,.27,c);
    for(const a of both){
      cast(m,[[-.34+.1*a,9.15,.49,.063],[-.26+.17*a,9.37,.47,.074],[-.19+.22*a,9.54,.46,.04]],c,5);
      cast(m,[[-.22+.16*a,8.29,.47,.156],[-.68+.12*a,8.21,.69,.138],
        [-.78+.12*a,7.85,.72,.103]],c);
      cast(m,[[-.19+.21*a,8.72,.57,.12],[-.54+.13*a,8.51,.82,.1],
        [-.76+.17*a,8.31,.8,.09]],c);
    }
  }
}
function wideSteps(m) {
  // Two flights flanking a grassy incline join into one lower flight.
  const h=7.24,low=.04,n=40,d=65.84/n,z=75.8,lawn=9.96,outer=29.1;
  const slab=(x,w,y,v,t,c)=>{
    m.face([x-w/2,y,v],[x+w/2,y,v],[x+w/2,y,v+d],[x-w/2,y,v+d],c);
    m.face([x-w/2,y,v+d],[x+w/2,y,v+d],[x+w/2,t,v+d],[x-w/2,t,v+d],ash);
    m.tread(x,v+d/2,w,d,y);
  };
  for(let i=0;i<n;i++){
    const y=h-(h-low)*i/n,t=h-(h-low)*(i+1)/n,v=z+d*i;
    if(i<32){
      if(m.near){
        for(const s of both)slab(s*(outer+lawn)/2,outer-lawn,y,v,t,i%2?granite:rim);
        m.face([-lawn,y+.19,v],[lawn,y+.19,v],[lawn,t+.19,v+d],[-lawn,t+.19,v+d],i%2?0x788e4e:0x7a8f4e);
        m.tread(0,v+d/2,lawn*2,d,y+.1);
        if(i===31)m.face([-lawn,t+.19,v+d],[lawn,t+.19,v+d],[lawn,t,v+d],[-lawn,t,v+d],cream);
      }
    }else if(m.near)slab(0,outer*2,y,v,t,i%2?granite:rim);
  }
  if(!m.near){
    const a=outer,b=z+d*n;
    m.face([-a,h,z],[a,h,z],[a,low,b],[-a,low,b],granite);
    m.face([-lawn,h+.24,z],[lawn,h+.24,z],[lawn,1.76,z+32*d],[-lawn,1.76,z+32*d],0x768752);
  }
  for(const s of both){
    m.beam([s*lawn,h+.12,z],[s*lawn,1.64,z+32*d],.36,pale);
    m.beam([s*outer,h+.16,z],[s*outer,low+.16,z+n*d],.45,pale);
    m.tri([s*outer,h,z],[s*outer,0,z],[s*outer,low,z+n*d],rim);
    for(let i=0;i<7;i++){
      const y=h-i*.971,v=80.5+i*9.19;
      cladding(m,s*31.23,v,4.13,9.17,-.46,y);
      m.rect(s*31.23,v,4.13,9.17,y);
      if(i===0&&m.near)m.frame(s*31.26,83.07,-s*.264,()=>{
        cladding(m,0,0,2.32,2.47,6.14,7.36);
        m.rect(0,0,2.32,2.47,9.71);
      });
      if(i>0){
        hedge(m,s*31.24,v,3.77,7.41,.87,y);
        if(m.near&&i%2===0)for(const u of [-2,0,2])
          crown(m,s*31.21,v+u,1,.62,y+.75,s<0?0xa44c46:0xc88f49);
      }
    }
  }
}
function schoolGarden(m) {
  const b=7.24;
  deck(m,0,61.14,76.17,29.32,b,granite,-1.07,2.1);
  wideSteps(m);
  m.frame(0,66.57,0,()=>plinth(m));
  if(!m.near)return;
  for(const s of both){
    for(let i=0;i<4;i++){
      const v=76+i*5.92;
      hedge(m,s*(44.1+i*1.31),v,6.54,4.49,1.28);
    }
    for(let i=0;i<3;i++)hedge(m,s*(98+i*12.43),84.66,11.72,3.41,1.39);
    const x=s*54.9;
    m.box(x,91,12.92,7.74,-.45,.19,0x849855);
    for(const u of bays(11.45,4))shrub(m,x+u,90.96,1.36,.13);
  }
  // Open path in front of the lower flight. The far planting is bounded
  // by the two drives around the island, behind the arrival camera.
  m.box(0,191.49,36.41,28.14,-.41,.19,cream);
  m.box(0,191.49,35.89,27.61,.16,.26,0x788f4c);
  for(const s of both){
    hedge(m,s*11.42,191.22,6.21,2.44,.45,.24);
    hedge(m,0,191.22+s*6.61,17.41,1.97,.42,.24);
    for(let j=0;j<7;j++)crown(m,s*(j*.74+1.5),191.16,1.03,.46,.24,j%2?0xb04135:0xc77446);
  }
}
export function mangyong(m){
  rearSchool(m);
  palaceCentre(m);
  for(const s of both){
    galleryWing(m,s);
    outerHall(m,s);
    glassTower(m,s);
  }
  m.frame(court,0,0,()=>{
    schoolGarden(m);
    // The last vertices have no texture. They use the existing bronze
    // finish and store smoothed surface normals in the two UV words.
    const start=m.data.length;
    m.frame(0,66.57,0,()=>chariot(m));
    if(m.near)for(const s of both)m.frame(s*31.26,83.07,-s*.264,()=>storyFigures(m,s));
    burnish(m,start);
  });
}

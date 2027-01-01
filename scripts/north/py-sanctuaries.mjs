// Three modern religious buildings in Pyongyang. Each local +Z faces the
// main entrance. Plans and stair counts follow the OSM building parts and
// ways. The photos, including DPRK 360's views, determine which features
// survive and constrain the elevations. Unmeasured details are estimates.
import { PI, TAU, sin, cos, min, max, abs, mix, tint, TEX } from './model-kit.mjs';

const both=[-1,1],list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const white=0xf3efe5,light=0xe3dfd4,grey=0xbbb8ae,dark=0x313438,ink=0x222628;
const ash=0xb3aea4,bronze=0x705434,gold=0xe4bd66,teal=0x23564c;
const cream=0xead6ae,ochre=0xc9b289,blue=0x42779a,red=0x854738,wood=0x603324;
const lawn=0x73854b,pine=0x34583e,leaf=0x57743e,bark=0x59483a;
const brick=[4,4,120,72],stone=[132,4,120,72],catholic=[4,82,108,18],protestant=[116,82,136,18];
const glass=[4,108,58,144],gilt=[68,108,78,144],metal=[152,108,100,56],oak=[152,170,44,82],granite=[202,170,50,82];

function rand(x,z) {
  const a=sin(42.071*x+31.923*z)*37276.651;
  return a-Math.floor(a);
}
const ringPt=(x,z,y,r,a)=>[x+r*sin(a),y,z+r*cos(a)];
const face=(x,z,w,b,t)=>[[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z]];
const floor=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
function around(m,n,f) {
  for(let i=0;i<n;i++)m.frame(0,0,i*TAU/n,()=>f(i));
}
function uv([x,y,w,h],u,v) {
  // The atlas packs the middle 98.2 percent of each 256 px cell.
  return [(x+w*u-2.304)/251.392,1-(y+h*(1-v)-2.304)/251.392];
}
function skin(m,p,c,patch,u=0,v=0,a=1,b=1) {
  if(!patch||!m.near)return m.face(...p,c);
  m.face(...p,c,TEX.screen,[uv(patch,u,v),uv(patch,a,v),uv(patch,a,b),uv(patch,u,b)]);
}
function panel(m,x,z,w,b,t,c,patch) {
  const material=patch===brick?red:patch===glass?0x47525b:patch===oak?wood:patch===metal?blue:c;
  if(!patch||!m.near)return m.face(...face(x,z,w,b,t),material);
  const course=patch===brick?1.06:patch===stone?1.781:3.2;
  const n=Math.ceil(w/(course*1.824)),k=Math.ceil((t-b)/course);
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const y=b+(t-b)*j/k;
    skin(m,face(x+w*((i+.5)/n-.5),z,w/n,y,y+(t-b)/k),c,patch);
  }
}
// The four faces are independent, so horizontal masonry courses can
// continue around a corner without stretching the end walls.
function block(m,x,z,w,d,b,t,c,patch,cap=c) {
  if(!patch)return m.box(x,z,w,d,b,t,c,0,1,1,cap);
  m.frame(x,z,0,()=>around(m,4,i=>{
    panel(m,0,(i%2?w:d)/2,i%2?d:w,b,t,c,patch);
  }));
  m.face(...floor(x,z,w,d,t),cap);
  if(b>0)m.face(...floor(x,z,w,d,b),tint(cap,.78));
}
function deck(m,x,z,w,d,b,t,c,paving=false) {
  const p=floor(x,z,w,d,b),q=floor(x,z,w,d,t);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(p[i],p[j],q[j],q[i],tint(c,.74));
  }
  if(!m.near)m.face(...q,c);
  else{
    const n=Math.ceil(w/(paving?6.78:4.31)),k=Math.ceil(d/(paving?6.78:5.16));
    const at=(i,j)=>[x+w*(i/n-.5),t,z+d*(j/k-.5)];
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const u=x+w*((i+.5)/n-.5),v=z+d*((j+.5)/k-.5);
      const p=[at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j)];
      if(paving)m.face(...p,c,TEX.paving,[[0,0],[w/n/6.78,0],[w/n/6.78,d/k/6.78],[0,d/k/6.78]]);
      else skin(m,p,tint(c,1.146+.032*rand(u,v)),granite);
    }
  }
  m.tread(x,z,w,d,t);
}
// Start at the upper landing. Each visible riser has a matching foot plane.
function steps(m,x,z,w,d,top,bottom,n,cheek=.297,drift=0) {
  const rise=(top-bottom)/n,run=d/n;
  if(!m.near)m.face([x-w/2,top,z],[x+w/2,top,z],[x+w/2+drift,bottom,z+d],[x-w/2+drift,bottom,z+d],grey);
  else for(let i=0;i<n;i++){
    const h=top-i*rise,u=z+run*(i+.5),c=tint(light,.877+.071*rand(h,z));
    const offset=drift*(i+1)/n;
    const count=Math.ceil(w/1.217);
    for(let j=0;j<count;j++){
      const a=x+w*((j+.5)/count-.5);
      const p=floor(a+offset,u,w/count,run,h);
      p[2][0]-=drift/n;p[3][0]-=drift/n;
      skin(m,p,tint(c,1.13+.05*rand(i,j)),granite);
      skin(m,face(a+offset,u+run/2,w/count,h-rise,h),tint(c,.991+.079*rand(j,i)),granite);
    }
    if(w>3)m.face(...face(x+offset,u+run/2+.023,w,h-.041,h-.013),tint(ash,.858));
    m.tread(x+offset-drift/(2*n),u,w,run,h);
  }
  for(const s of both){
    const a=x+s*w/2,b=a+s*cheek;
    if(cheek){
      for(const u of [a,b])
        m.face([u,bottom-.092,z],[u+drift,bottom-.092,z+d],[u+drift,bottom+.193,z+d],[u,top+.176,z],grey);
      m.face([a,top+.176,z],[b,top+.176,z],[b+drift,bottom+.193,z+d],[a+drift,bottom+.193,z+d],light);
      m.face(...face((a+b)/2+drift,z+d,cheek,bottom-.092,bottom+.193),ash);
      if(m.near)for(let i=0;i<n;i++)
        m.rect((a+b)/2+drift*(i+.5)/n,z+(i+.5)*run,cheek,run,top-rise*i+.153);
    }else{
      const v=[a,bottom,z+d];
      m.tri([a,bottom,z],[a,top,z],v,grey);
      if(m.near)for(let i=0;i<n;i++)
        m.tri([a,top-i*rise,z+i*run],[a,top-i*rise,z+(i+1)*run],[a,top-(i+1)*rise,z+(i+1)*run],grey);
    }
  }
}
function dentils(m,x,z,w,y,c,size=.126) {
  if(!m.near)return;
  const n=Math.round(w/(2.1*size));
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    const p=face(u,z+.056,size,y-size*.52,y+size*.52);
    m.face(...p,c);
    for(const k of [0,1,3]){
      const a=p[k],b=p[(k+1)%4],back=v=>[v[0],v[1],z-.045];
      m.face(a,b,back(b),back(a),tint(c,k===0 ? .68:.917));
    }
  }
}
// A circular arch becomes a pair of arcs when its rise exceeds its radius.
function arc(x,y,z,r,h,t) {
  const shift=(h*h-r*r)/(2*r),angle=2*Math.atan(r/h);
  const a=angle*(t<=.5?t*2:2-2*t);
  return [x+(t<=.5?-1:1)*((r+shift)*cos(a)-shift),y+(r+shift)*sin(a),z];
}
const parts=(m,r)=>m.near?(r>1.75?24:r>.65?18:r>.25?12:8):6;
function aperture(m,x,z,b,y,r,h,c,patch) {
  if(y>b)skin(m,face(x,z,2*r,b,y),!m.near&&patch===glass?0x46505a:c,patch);
  const n=parts(m,r);
  for(let i=0;i<n;i++)
    m.tri([x,y,z],arc(x,y,z,r,h,i/n),arc(x,y,z,r,h,(i+1)/n),patch===glass?0x43515a:c);
}
function band(m,x,z,b,y,r,h,w,d,c,legs=true) {
  const n=parts(m,r),p=(i,k,a)=>arc(x,y,z+a,r+k,h+k,i/n);
  for(let i=0;i<n;i++){
    m.face(p(i,0,d),p(i+1,0,d),p(i+1,w,d),p(i,w,d),c);
    if(m.near&&d>.024){
      m.face(p(i,0,0),p(i+1,0,0),p(i+1,0,d),p(i,0,d),tint(c,.86));
      m.face(p(i,w,0),p(i+1,w,0),p(i+1,w,d),p(i,w,d),tint(c,.981));
    }
  }
  if(legs&&y>b)for(const s of both)m.box(x+s*(r+w*.5),z+d*.5,w,d,b,y,c);
}
// A genuine passage with visible soffit and spandrels on both sides.
function archway(m,x,z,w,d,b,y,r,h,top,c) {
  const n=m.near?12:6,jamb=w/2-r;
  if(jamb>0)for(const s of both){
    const a=x+s*(r+jamb/2);
    m.box(a,z,jamb,d,b,top,c);
    m.rect(a,z,jamb,d,top);
  }
  const p=(i,s)=>arc(x,y,z+s*d/2,r,h,i/n),q=([u,,v])=>[u,top,v];
  for(let i=0;i<n;i++){
    m.face(p(i,1),p(i+1,1),p(i+1,-1),p(i,-1),tint(c,.88));
    for(const s of both)m.face(p(i,s),p(i+1,s),q(p(i+1,s)),q(p(i,s)),c);
  }
  m.face(...floor(x,z,2*r,d,top),c);
  m.rect(x,z,2*r,d,top,y);
}
function circle(m,x,y,z,r,c,w=0) {
  const n=m.near?(r>.61?32:r>.234?20:10):8;
  const p=(i,k)=>[x+k*cos(i*TAU/n),y+k*sin(i*TAU/n),z];
  for(let i=0;i<n;i++){
    if(w)m.face(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),c);
    else m.tri([x,y,z],p(i,r),p(i+1,r),c);
  }
}
// A pair of standing-seam slopes. The front and back gables meet the
// ridge exactly, so no paper-thin triangular strip remains along the top.
function gable(m,x,z,w,d,y,h,wallColor,roofColor,lip=.176) {
  for(const s of both){
    const a=x+s*w/2;
    const back=z-d/2,front=z+d/2;
    const roof=(u,v)=>[x+s*u*(w*.5+.111),y+h*(1-u)+.103,back-lip+v*(d+2*lip)];
    const n=m.near?Math.ceil(d/3.629):1;
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n;
      skin(m,[roof(1,a),roof(1,b),roof(0,b),roof(0,a)],m.near?roofColor:tint(roofColor,.74),m.near?metal:null);
    }
    m.tri([x-w/2,y,z+s*d/2],[x+w/2,y,z+s*d/2],[x,y+h,z+s*d/2],wallColor);
    if(m.near){
      m.beam(roof(1,0),roof(1,1),.137,tint(roofColor,.59));
      for(const u of [0,1])m.beam(roof(1,u),roof(0,u),.154,tint(roofColor,.822));
      m.face([a,y,back],[a,y,front],roof(1,1),roof(1,0),tint(roofColor,.57));
    }
  }
  m.beam([x,y+h+.121,z-d*.5-.19],[x,y+h+.121,z+d*.5+.19],.194,tint(roofColor,.851));
}
function ordinaryCross(m,x,z,y,h,c,medallion) {
  const t=y+.704*h,w=h*(medallion ? .056:.074);
  m.box(x,z,w,w,y,y+h,c);
  m.box(x,z,.636*h,w,t-w/2,t+w/2,c);
  if(!m.near||!medallion)return;
  for(const s of both){
    circle(m,x,t,z+s*(.5*w+.017),.157*h,c,.045*h);
    m.box(x+s*.281*h,z,.088*h,.094*h,t-.055*h,t+.055*h,tint(c,1.18));
  }
  m.box(x,z,.108*h,.094*h,y+h*.924,y+h*1.004,tint(c,1.12));
}
function roofDrain(m,x,z,b,t) {
  if(!m.near)return;
  m.ring(x,z,.056,.056,b,.056,.056,t,grey,7);
  for(let h=t-.346;h>b;h-=1.651)m.disc(x,z,.083,h,h+.063,0x575858,8);
  m.box(x,z,.29,.226,t-.12,t+.265,0x6b6c69);
}
function lantern(m,x,z,y,w) {
  if(!m.near)return;
  m.ring(x,z,.34*w,.34*w,y,.5*w,.5*w,y+.771*w,0xe9c881,6,null);
  m.ring(x,z,.638*w,.638*w,y+.749*w,.156*w,.156*w,y+1.105*w,ink,6);
  m.disc(x,z,w*.352,y-.119*w,y+.076*w,ink,6);
  m.beam([x,y+1.102*w,z],[x,y+1.36*w,z],.068,ink);
  for(let i=0;i<6;i++){
    const a=i*PI/3;
    m.beam(ringPt(x,z,.009*w+y,.342*w,a),ringPt(x,z,y+.772*w,.51*w,a),.027,ink);
  }
}
function lamp(m,x,z,b) {
  if(!m.near)return;
  m.ring(x,z,.127,.127,b,.073,.073,b+.85,ink,8);
  m.disc(x,z,.053,b+.83,b+2.537,ink,8);
  lantern(m,x,z,b+2.492,.466);
  m.rect(x,z,.184,.184,b+2.812);
}
function crown(m,x,y,z,w,h,c,size=7) {
  const n=m.near?size:5;
  const loop=(j,k)=>list(n,i=>{
    const v=rand(x+i,j+z),u=rand(i+z,x+j);
    return ringPt(x,z,y+h*(j+.217*v),w*k*(.84+.264*u),TAU*i/n+.317*j);
  });
  const lo=loop(-.394,1),hi=m.near?loop(.267,.876):lo;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,col=tint(c,.936+.14*rand(i+x,y));
    m.tri([x,y-h,z],lo[j],lo[i],tint(col,.64));
    if(m.near)m.face(lo[i],lo[j],hi[j],hi[i],col);
    m.tri(hi[i],hi[j],[x+w*.08,y+h,z-w*.089],tint(col,1.147));
  }
}
function spruce(m,x,z,b,h,w) {
  m.beam([x,b-.21,z],[x,b+h*.81,z],.109+h*.021,bark,5);
  m.rect(x,z,.681*w,.681*w,b+h*.78);
  const n=m.near?4:2;
  for(let j=0;j<n;j++){
    const k=j/n;
    crown(m,x,b+h*(.294+.54*k),z,w*(1-.61*k),h*(.293+.011*k),tint(pine,.772+.372*k));
  }
}
function tree(m,x,z,b,h,w) {
  const p=(k,r,a)=>ringPt(x,z,b+k*h,r*w,a);
  const fork=p(.514,.143,x);
  m.beam([x,b-.241,z],fork,.041*h,bark,m.near?6:4);
  if(!m.near){
    crown(m,x,b+.621*h,z,w*1.174,.282*h,leaf);
    return crown(m,...p(.774,.363,z),w*.825,.217*h,tint(leaf,1.084));
  }
  m.rect(x,z,.067*h,.067*h,b+.491*h);
  const n=7;
  for(let i=0;i<n;i++){
    const a=2.399*i+z;
    const tip=p(.577+.26*i/n,.648-.032*i,a);
    m.beam(fork,tip,h*.023,bark);
    crown(m,...tip,w*.699,h*.219,tint(leaf,.9+.254*i/n));
    const top=p(.586+.314*i/n,.81,a+.38);
    m.beam(mix(fork,tip,.719),top,h*.016,bark);
    crown(m,...top,.379*w,h*.143,tint(leaf,.94+.165*rand(i,x)),5);
  }
}
function verge(m,x,z,w,d,b,c=lawn) {
  m.box(x,z,w,d,b-.035,b+.126,ash,0,1,1,light);
  m.face(...floor(x,z,w-.282,d-.282,b+.151),c);
  m.tread(x,z,w,d,b+.147);
  if(!m.near)return;
  for(let i=0;i<min(187,w*d*3.59);i++){
    const a=x+(w-.437)*(rand(i,z)-.5),v=z+(d-.43)*(rand(i,x)-.5);
    const y=b+.147,h=.068+.143*rand(i,x-z);
    for(let j=0;j<3;j++)
      m.tri([a-.042,y,v],[a+.043,y,v+.023],ringPt(a,v,y+h,h*.653,i+2.4*j),tint(c,.867+.431*rand(i,j)));
  }
}
function boundary(m,x,z,w,b,h,a=0) {
  m.frame(x,z,a,()=>{
    m.box(0,0,w,.201,b-.329,b+h,0xdfd5ba);
    m.rect(0,0,w,.276,b+h+.116);
    m.box(0,0,w,.326,b-.216,b+.363,ash);
    m.box(0,0,w,.271,b+h-.06,b+h+.057,grey);
    if(!m.near)return;
    const n=Math.ceil(w/3.362);
    for(let i=0;i<=n;i++){
      const u=w*(i/n-.5);
      m.box(u,0,.277,.381,b-.113,b+h+.132,0xc2b9a4);
      m.box(u,0,.343,.452,b+h+.099,b+h+.201,light);
    }
  });
}
// Jongbaek. Fit to the west and south elevations and the oblique view
// across the wall. In particular the onion profiles extend above the
// roof heights in the plan. Each cross has the slanting lower crossbar.
function lathe(m,profile,n,c,patch) {
  const p=(i,k)=>ringPt(0,0,profile[k][0],profile[k][1],TAU*i/n-PI);
  for(let i=0;i<n;i++)for(let k=1;k<profile.length;k++){
    const a=i/n,b=(i+1)/n;
    const v=j=>(profile[j][0]-profile[0][0])/(profile.at(-1)[0]-profile[0][0]);
    const u=patch===metal?i%8/8:a,t=patch===metal?(i%8+1)/8:b;
    skin(m,[p(i,k-1),p(i+1,k-1),p(i+1,k),p(i,k)],c,patch,u,v(k-1),t,v(k));
  }
}
function easternCross(m,y,h) {
  const c=0xffd977,w=h*.046;
  const lo=y+h*.029,hi=y+h*.928;
  m.box(0,0,w,w,lo-.115,hi,c);
  m.box(0,0,h*.642,w,y+h*.654,y+h*.698,c);
  m.box(0,0,h*.193,w,y+h*.842,y+h*.887,c);
  m.beam([-h*.092,y+h*.389,0],[h*.106,y+h*.239,0],w,c);
  if(!m.near)return;
  // Trefoils are small solid branches at the tips. The diagonal
  // footrest, the short top bar and the long crossbar remain separate.
  for(const [x,v,r] of [[0,.927,1],[-.302,.677,0],[.302,.677,0],[-.084,.864,0],[.084,.864,0]]){
    const side=x<0?-1:1;
    const dx=r?0:side,dy=r?1:0;
    for(const s of [-1,0,1]){
      const u=x*h+(dx*(s?-.011:.039)+dy*s*.035)*h;
      const t=y+h*v+(dy*(s?-.011:.039)+dx*s*.035)*h;
      m.box(u,0,.048*h,w*1.242,t-.024*h,t+.024*h,tint(c,s?1:.923));
    }
  }
}
function cupola(m,y,drum,tip,top,r,major) {
  const n=m.near?(major?36:18):12;
  const h=drum-y;
  m.disc(0,0,r,y-.156,drum,0xe4d3b6,n);
  if(m.near){
    m.disc(0,0,r*1.061,y-.116,y+.087,ochre,n);
    for(const [dy,w,c] of [[-.36,1.025,ochre],[-.264,1.061,light],[-.147,1.092,0x967144],[-.05,1.075,gold]])
      m.disc(0,0,r*w,drum+dy,drum+dy+.081,c,n);
  }else m.disc(0,0,r*1.088,drum-.202,drum+.023,gold,n);
  around(m,8,()=>{
    const b=y+h*.254,a=drum-.62-r*.204;
    const rad=r*.196;
    aperture(m,0,r+.024,b,a,rad,rad,ink);
    if(!m.near)return;
    band(m,0,r+.032,b,a,rad,rad,.062,.049,0xb19876);
    m.box(0,r+.054,rad*2+.105,.142,b-.08,b+.013,ash);
    if(major){
      circle(m,0,b-.416,r+.041,.173,dark);
      circle(m,0,b-.416,r+.063,.143,0x8d836c,.042);
    }
  });
  const profile=[[0,.94],[.054,1.084],[.147,1.218],[.256,1.297],
    [.369,1.312],[.495,1.232],[.592,1.058],[.676,.79],[.747,.476],
    [.812,.281],[.888,.139],[.957,.097],[1,.098]];
  const rings=profile.filter((_,i)=>m.near||i%2===0).map(([t,k])=>[drum+t*(tip-drum),r*k]);
  lathe(m,rings,n,m.near?0xfffcdf:0xd9a131,gilt);
  const ball=r*.151;
  lathe(m,[[-1,.34],[-.708,.765],[-.137,1],[.473,.918],[.887,.473],[1,.269]]
    .map(([t,k])=>[tip+ball*t,ball*k]),m.near&&major?14:8,gold);
  easternCross(m,tip,top-tip);
}
function bell(m,x,z,y,s) {
  m.frame(x,z,0,()=>{
    // A flared lip, shoulder and visible clapper, suspended under the beam.
    const c=0x765332;
    const body=[[0,.48],[.066,.497],[.129,.411],[.243,.358],[.57,.286],[.662,.227],[.739,.11]];
    lathe(m,body.map(([t,r])=>[y+s*t,r*s]),s>.6?16:9,c);
    m.disc(0,0,s*.091,y-s*.126,y+s*.216,0x382f26,7);
    for(const [h,r] of [[.096,.476],[.543,.304]])
      m.disc(0,0,r*s,y+h*s,y+h*s+.047,0xa37b44,s>.6?16:9);
    m.disc(0,0,s*.054,y+s*.714,9.163,0x513d29,6);
  });
}
function belfry(m) {
  const b=6.401,t=11.152;
  around(m,4,()=>{
    m.box(1.605,1.62,1.021,1.02,b,t+.206,cream);
    archway(m,0,1.62,2.196,1.022,b,8.907,1.098,1.066,t,cream);
    m.box(0,1.672,2.419,1.012,t-.149,t+.078,ochre);
    m.box(0,1.646,2.505,1.172,t+.052,t+.134,blue);
    m.box(1.612,1.624,1.101,1.115,t+.174,t+.261,blue);
    if(!m.near)return;
    dentils(m,0,2.161,2.14,t-.111,light,.093);
    m.box(0,1.682,2.337,.063,b+.363,b+.399,dark);
    for(let i=-5;i<=5;i++)m.box(i*.196,1.686,.031,.037,b+.023,b+.36,ink);
  });
  m.box(0,0,4.094,4.061,t-.145,t+.03,blue);
  m.rect(0,0,4.218,4.261,t,b);
  if(m.near){
    m.box(0,0,2.409,.18,8.995,9.223,wood);
    m.box(0,0,.169,2.454,9.021,9.261,wood);
    bell(m,0,0,7.859,1.144);
    for(const s of both){
      bell(m,.762*s,0,8.379,.475);
      bell(m,0,.762*s,8.421,.412);
    }
    for(let i=0;i<5;i++)
      m.beam([.36*(i-2),9.037,0],[.162*(i-2),9.872,0],.035,bronze);
  }
  lathe(m,[[11.223,1.947],[11.374,1.693],[11.479,.91]],m.near?24:10,0x6a90af,metal);
  cupola(m,11.422,13.944,16.523,19.31,.962,false);
}
function chapelDoor(m,z,b,w,h) {
  const y=b+h;
  aperture(m,0,z+.018,b,y,w*.576,w*.567,0x352820);
  band(m,0,z+.025,b,y,w*.581,w*.574,.129,.11,0xe4cfaa);
  m.rect(0,z+.058,w*1.16,.244,y+w*.562);
  if(!m.near)return;
  aperture(m,0,z+.061,y,y,w*.488,w*.488,red);
  for(const s of both){
    const x=w*s*.249;
    m.box(x,z+.081,w*.467,.064,b+.037,y,wood);
    skin(m,face(x,z+.131,w*.454,b+.063,y-.051),0xffffff,oak);
    for(const [lo,hi] of [[.083,.254],[.326,.693],[.752,.926]]){
      const a=b+lo*h,t=b+hi*h;
      m.box(x,z+.144,w*.358,.061,a,t,0x552b19);
      skin(m,face(x,z+.194,w*.269,a+.043,t-.05),0xffecd0,oak);
    }
    m.box(s*w*.084,z+.211,.04,.055,b+h*.41,b+h*.56,0xc5a15f);
    lantern(m,s*(w*.688+.083),z+.264,y-.111,.228);
  }
  for(let i=1;i<=3;i++)
    m.beam([0,y,z+.103],arc(0,y,z+.103,w*.47,w*.47,i/4),.054,wood);
}
function orthodoxPorch(m,west) {
  const r=west?1.487:2.256,spring=west?3.622:5.946;
  const width=west ? .431:.803,d=west?1.104:1.542;
  const span=west?3.541:4.753,b=.87;
  deck(m,0,d*.5+.139,max(span+.98,2*(r+width)+.271),d+.32,-.036,b,light,true);
  steps(m,0,d+.299,span,2.114,b,0,6,0);
  chapelDoor(m,.022,b,west?1.534:2.185,west?2.235:2.673);
  band(m,0,.009,b,spring,r,r,width,d,cream);
  for(const s of both){
    const x=s*(r+width/2);
    const cheek=west ? .769:.599,edge=s*(span/2+cheek/2-.028);
    m.box(edge,d+1.337,cheek,2.168,-.084,b-.073,0x90908b);
    m.box(edge,d+1.329,cheek+.028,2.227,b-.126,b+.024,grey);
    m.rect(edge,d+1.337,cheek,2.171,b+.023);
    m.rect(x,d*.5,width,d,spring);
    m.box(x,d*.5,width+.165,d+.118,b-.036,b+.127,grey);
    m.box(x,d*.5,width+.217,d+.23,spring-.182,spring+.054,ochre);
    m.box(x,d*.5,width+.322,d+.304,spring-.065,spring+.112,light);
    if(!m.near)continue;
    for(const k of [1,2,3])
      m.box(x,d*.5,width+.196-k*.041,d+.196-k*.038,spring-k*.117-.099,spring-k*.117-.033,tint(cream,1.034-k*.041));
  }
  const spanR=r+width;
  band(m,0,.016,spring,spring,spanR,spanR,.062,d+.072,blue,false);
  if(m.near){
    band(m,0,d-.004,spring,spring,r-.041,r-.041,.128,.071,light,false);
    if(!west){
      circle(m,0,5.981,.041,.754,0x1d1e21);
      circle(m,0,5.981,.066,.752,0x7a5731,.094);
      circle(m,0,5.981,.076,.814,ochre,.06);
      m.box(0,.097,4.41,.211,4.827,4.961,light);
      // Two small condenser cabinets flanking the photographed stairs.
      for(const s of both){
        const x=s*3.618;
        m.box(x,.439,1.049,.604,.116,1.448,0xa39f94);
        m.box(x,.439,1.135,.698,.059,.194,ash);
        for(const y of [.496,1.113]){
          circle(m,x,y,.769,.278,0x555652);
          circle(m,x,y,.797,.262,grey,.048);
          for(let j=-2;j<=2;j++)
            m.face(...face(x,.794,.447-.034*abs(j),y+.076*j,y+.076*j+.028),grey);
        }
        m.rect(x,.439,1.092,.632,1.445);
      }
    }
    for(const s of both){
      const x=s*(span*.5+1.149),a=d+2.623;
      m.disc(x,a,.067,-.043,.921,ink,7);
      m.disc(x,a,.084,.848,.907,gold,7);
      m.rect(x,a,.131,.131,.92);
    }
  }
}
function orthodoxCore(m) {
  const x=.337,z=-5.431;
  m.box(x,z,13.384,14.489,-.117,13.099,cream);
  m.rect(x,z,13.384,14.489,13.238);
  m.box(x,z,13.468,14.533,12.978,13.112,0x6d8693);
  for(const s of both)for(const k of both){
    const a=x+s*5.928,v=z+k*6.462;
    m.box(a,v,1.572,1.644,.028,13.477,cream);
    m.box(a,v,1.671,1.731,13.434,13.53,0x668299);
    if(m.near){
      m.box(a,v,1.635,1.702,13.285,13.382,ochre);
      dentils(m,a,v+.847*k,1.494,13.254,light);
    }
  }
  // Side portals differ from the shallower west entry. Tall narrow
  // daylight openings sit just inside the stepped flanks of the nave.
  for(const s of both){
    const base=s>0?8.487:-7.982;
    m.frame(base,z,-s*PI/2,()=>{
      m.box(0,-.786,11.442,1.583,-.069,10.424,cream);
      m.rect(0,-.797,11.439,1.616,10.526);
      m.box(0,-.754,11.546,1.661,10.388,10.49,0x698294);
      m.box(0,-.734,11.603,1.623,9.993,10.081,ochre);
      m.box(0,-.749,11.637,1.701,-.152,.819,grey);
      if(m.near){
        dentils(m,0,.047,11.148,9.864,0xf0e2c7);
        for(const k of both){
          const u=4.982*k;
          m.box(u,.042,1.316,.237,.79,9.961,cream);
          const back=(x-base)*s+6.761;
          m.face(...face(k*6.17,back,.569,1.409,8.13),ink);
          for(let i=0;i<3;i++)
            m.face(...face(k*6.17,back+.027,.564,2.218+i*2.167,2.295+i*2.167),dark);
        }
      }
      orthodoxPorch(m,false);
    });
  }
  m.frame(.437,3.389,0,()=>{
    m.box(0,-.821,10.128,1.659,-.051,10.376,cream);
    m.rect(0,-.821,10.128,1.659,10.49);
    m.box(0,-.791,10.221,1.692,10.327,10.47,0x687e8b);
    if(m.near){
      m.box(0,.016,10.047,.158,9.36,9.48,ochre);
      dentils(m,0,.134,9.919,9.278,light,.135);
    }
  });
  m.frame(.391,-12.65,PI,()=>{
    for(const [w,d,t] of [[10.012,1.754,10.235],[7.21,3.583,8.179]]){
      m.box(0,d/2,w,d,-.102,t,cream);
      m.box(0,d/2,w+.161,d+.166,t-.072,t+.059,0x617e91);
      m.box(0,d/2,w+.103,d+.09,-.083,.781,grey);
      m.rect(0,d/2,w,d,t+.09);
      dentils(m,0,d+.058,w-.251,t-.222,light);
    }
    for(const k of [-1,0,1]){
      aperture(m,k*1.844,3.603,2.118,5.877,.338,.338,ink);
      if(m.near)band(m,k*1.844,3.616,2.063,5.877,.353,.353,.117,.076,0xffebc7);
    }
  });
  m.frame(.317,-5.483,0,()=>{
    const cap=[[13.044,6.483],[13.442,6.022],[14.133,5.073],[14.701,4.033],[15.112,3.146],[15.346,2.219]];
    lathe(m,cap,m.near?48:16,m.near?0x789ec3:blue,metal);
    if(m.near)for(let i=0;i<24;i++){
      const p=([y,r])=>ringPt(0,0,y+.048,r,TAU*i/24);
      for(let j=1;j<cap.length;j++)m.beam(p(cap[j-1]),p(cap[j]),.063,0x4f7296);
    }
    cupola(m,15.228,19.327,24.763,28.6,2.324,true);
  });
}
function vestibule(m) {
  m.frame(.452,15.225,0,()=>{
    m.box(0,-5.935,8.049,11.887,-.12,6.445,cream);
    m.rect(0,-5.935,8.049,11.887,6.527);
    m.box(0,-5.925,8.131,11.943,-.197,.829,0x9d9e9a);
    m.box(0,-5.928,8.13,11.972,6.409,6.531,0x678399);
    m.box(0,-5.93,8.16,12.036,6.047,6.105,ochre);
    for(const s of both){
      m.box(s*3.504,-.717,1.083,1.451,.803,6.857,cream);
      m.box(s*3.504,-.701,1.14,1.532,6.805,6.947,0x637c89);
      m.frame(4.024*s,-5.978,-s*PI/2,()=>{
        for(const i of [-1,0,1]){
          const x=2.108*i;
          aperture(m,x,.031,1.553,4.157,.377,.377,ink);
          if(!m.near)continue;
          band(m,x,.043,1.574,4.157,.376,.376,.107,.121,0xffedc6);
          m.box(x,.143,1.037,.154,1.393,1.546,light);
          for(const k of both)m.box(x+.421*k,.126,.218,.184,4.016,4.147,ochre);
        }
        dentils(m,0,.064,9.814,6.331,light);
      });
    }
    if(m.near){
      for(const h of [5.521,5.878,6.243])
        m.box(0,.016,6.014,.099,h,h+.059,ochre);
      dentils(m,0,.062,5.881,5.463,light,.079);
      dentils(m,0,.068,5.877,5.807,light,.114);
      dentils(m,0,.063,5.876,6.312,light,.082);
    }
    orthodoxPorch(m,true);
  });
  m.frame(.487,10.149,0,()=>belfry(m));
}
export function jongbaek(m) {
  deck(m,3.917,5.818,48.612,72.213,-.321,0,0x9c9b91);
  deck(m,23.315,46.489,8.771,9.129,-.307,0,0x9c9b91);
  orthodoxCore(m);
  vestibule(m);
  // Keep the access from the service road and the gatehouse clear.
  boundary(m,-20.602,5.75,72.446,0,2.185,PI/2);
  boundary(m,5.591,-30.373,52.498,0,2.21);
  boundary(m,-1.137,41.983,38.925,0,2.223);
  m.box(18.496,42.032,.861,.826,-.303,2.476,grey);
  m.rect(18.496,42.032,.861,.826,2.488);
  for(const s of both){
    const x=.439+5.693*s;
    verge(m,x,17.614,5.088,3.931,0);
    spruce(m,.416+3.875*s,17.218,.149,2.678,.693);
    for(let i=0;i<6;i++)
      crown(m,x+s*(i%3-.864)*1.418,.393,16.532+2.138*Math.floor(i/3),.397,.267,tint(leaf,.844+.054*i));
    verge(m,.46+s*6.13,9.367,3.366,8.039,0);
    for(let i=0;i<3;i++)
      spruce(m,.429+s*(5.386+rand(i,s)),6.903+i*2.313,.144,2.446+.462*rand(s,i),.489);
    for(const a of both){
      const z=-5.447+6.375*a;
      verge(m,.301+s*12.181,z,5.018,6.913,0);
      spruce(m,.299+s*10.474,z,.141,2.773,.643);
      tree(m,.305+s*13.495,z,.13,5.403,.978);
      if(m.near)for(let j=0;j<9;j++){
        const x=.328+s*(10.067+rand(j,z)*1.457),v=z-2.58+.65*j;
        crown(m,x,.487,v,.408,.229+.193*rand(v,x),tint(leaf,.867+.25*rand(j,s)),5);
      }
    }
    lamp(m,.385+s*10.162,20.469,0);
    lamp(m,.336+s*14.21,3.986,0);
    lamp(m,.393+s*14.142,-14.876,0);
    tree(m,.31+s*14.866,33.162,0,6.473,2.128);
    tree(m,.311+s*12.583,25.92,0,5.031,1.796);
  }
  for(let i=0;i<8;i++){
    const x=-15.327+4.901*i;
    spruce(m,x,-25.813,0,5.275+.88*rand(i,4),1.454);
  }
  verge(m,21.392,-5.689,1.854,14.545,0);
  for(const z of [-10.185,-1.887])tree(m,21.396,z,.151,5.152,1.772);
  for(let j=0;j<4;j++)tree(m,-17.994,5.982+7.368*j,0,6.635,2.102);
}
// Changchung. The alternating pilasters and side windows occupy the
// nine intervals between the ten individual roof caps on the plan.
function flower(m,x,y,z,r,c) {
  if(!m.near)return;
  circle(m,x,y,z,r,0xb7b1a4);
  circle(m,x,y,z+.027,r*.922,c,.159*r);
  const p=(a,k,d)=>[x+k*r*cos(a),y+k*r*sin(a),z+d];
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    m.face(p(a,.183,.084),p(a+.306,.582,.068),p(a,.786,.039),p(a-.306,.582,.066),c);
  }
  circle(m,x,y,z+.096,.191*r,light);
}
function bayWindow(m) {
  const y=5.576;
  if(!m.near){
    aperture(m,0,.072,2.753,y,.665,.652,dark);
    return m.face(...face(0,.076,1.326,1.073,2.233),dark);
  }
  // Brick ring with two white returns, rounded sash and square
  // ventilating lower light. Relief on the pier between the two panes.
  aperture(m,0,.056,.971,y,.957,.956,white);
  band(m,0,.057,y,y,.821,.821,.133,.074,0x784135,false);
  band(m,0,.059,.966,y,.687,.687,.124,.101,white);
  band(m,0,.065,2.671,y,.588,.588,.094,.045,ash);
  aperture(m,0,.112,2.695,y,.585,.585,0x92969a,glass);
  m.face(...face(0,.117,1.168,1.092,2.199),ink);
  skin(m,face(0,.139,1.092,1.138,2.151),0x98999c,glass);
  for(const s of both){
    m.face(...face(.623*s,.167,.079,1.066,2.215),grey);
    m.face(...face(.619*s,.164,.067,2.674,y+.003),dark);
  }
  for(const u of [-.273,0,.273])
    m.face(...face(u,.163,.039,1.093,2.199),dark);
  for(const h of [1.562,3.134,3.727,4.142,4.983,y])
    m.face(...face(0,.196,1.153,h,h+.044),ink);
  for(const [x,t] of [[0,y+.563],[-.342,y+.429],[.342,y+.429]])
    m.face(...face(x,.163,.042,2.688,t),dark);
  for(const h of [1.055,2.199,2.602])
    m.box(0,.121,1.396,.187,h-.053,h+.031,light);
  for(let i=-2;i<=2;i++){
    const off=.226*i;
    m.face([off-.08,2.43,.124],[off,2.366,.151],[off+.08,2.43,.124],[off,2.493,.137],0xd6cdbc);
  }
  flower(m,0,7.116,.071,.243,white);
}
function cathedralNave(m) {
  const start=-16.423,pitch=3.454,w=12.478,d=31.582,z=-.942;
  block(m,0,z,w,d,-.089,5.651,white,brick,red);
  m.box(0,z,w+.043,d+.043,5.622,8.005,0xe5e0d8);
  m.box(0,z,w+.068,d+.083,-.141,.446,0x968b7a);
  m.rect(0,z,w+.066,d+.078,8.063);
  gable(m,0,-.842,w+.151,d+.208,8.002,2.948,white,0x447864);
  for(const s of both){
    m.frame(s*w/2,0,-s*PI/2,()=>{
      const u=-s;
      m.box(u*z,.047,d+.033,.087,7.414,7.481,0xcac3b1);
      m.box(u*z,.079,d+.149,.127,7.926,8.081,0x325447);
      for(let i=0;i<=9;i++){
        const x=u*(start+i*pitch);
        m.box(x,.034,.725,.698,-.097,8.357,0xcecabd);
        m.box(x,.042,.798,.794,-.111,.443,0x8d8373);
        m.rect(x,.047,.756,.771,8.376);
        const q=floor(x,.037,.818,.812,8.381);
        for(let k=0;k<4;k++)
          m.tri(q[k],q[(k+1)%4],[x,8.654,.037],0x376455);
        if(m.near){
          m.box(x,.037,.811,.806,8.302,8.403,0x446a5d);
          m.box(x,.393,.564,.067,.453,8.258,0xd7d1c2);
        }
        if(i<9)m.frame(x+u*pitch/2,0,0,()=>bayWindow(m));
      }
    });
    m.frame(5.187*s,14.893,0,()=>lancetEntry(m));
  }
  // The back wall is inferred. Keep the same course height, corner
  // strips and a small high lunette, leaving room behind the church.
  m.frame(0,-16.783,PI,()=>{
    m.box(0,.004,12.456,.157,7.96,8.098,0x34524b);
    aperture(m,0,.049,7.247,8.293,.757,.764,dark);
    if(m.near){
      band(m,0,.052,7.225,8.293,.766,.764,.139,.097,white);
      for(const s of both)roofDrain(m,s*5.541,.139,.467,7.988);
    }
  });
}
function lancetEntry(m) {
  const r=.721,y=4.877,h=1.238;
  m.box(0,.019,2.263,.238,-.117,8.007,0xd2cbbb);
  m.box(0,.089,2.308,.246,7.984,8.072,0x425b51);
  m.rect(0,.081,2.268,.358,8.013);
  aperture(m,0,.166,.608,y,r,h,red);
  if(m.near)panel(m,0,.195,r*2,.635,y,white,brick);
  band(m,0,.176,.659,y,r,h,.093,.123,white);
  m.face(...face(0,.219,.692,.608,2.701),wood);
  aperture(m,0,.227,3.217,y+.546,.261,.519,0x838b8d,glass);
  if(!m.near)return;
  band(m,0,.23,3.213,y+.546,.262,.518,.06,.065,white);
  for(let j=0;j<5;j++)
    m.face(...face(0,.26,.519,3.214+j*.426,3.257+j*.426),dark);
  m.box(0,.263,.641,.117,3.182,3.253,white);
  for(const s of both){
    m.box(s*.748,.271,.161,.178,.591,.747,grey);
    m.box(s*.757,.27,.137,.149,4.734,4.886,light);
    m.box(s*.758,.263,.211,.224,4.828,4.925,white);
    m.box(s*.394,.243,.084,.108,.603,2.723,white);
  }
  m.box(0,.243,.875,.11,2.677,2.746,white);
  skin(m,face(0,.256,.579,.638,2.617),0xbda58b,oak);
  m.box(.19,.284,.046,.069,1.456,1.592,bronze);
  for(const h of [.668,1.114,2.165])
    m.face(...face(0,.276,.559,h,h+.058),wood);
}
// A painted metal radial tracery, with eight lobes separated by
// straight spokes. The muted glazing is seen from the street.
function rose(m,y,z,r) {
  circle(m,0,y,z,r,0x173e37);
  circle(m,0,y,z+.029,r*.952,teal);
  if(!m.near)return;
  circle(m,0,y,z+.073,r*.976,0x286052,r*.058);
  const p=(a,k,w,d)=>[r*(cos(a)*k-sin(a)*w),y+r*(sin(a)*k+cos(a)*w),z+d];
  for(let i=0;i<8;i++){
    const a=TAU*(i+.5)/8;
    const lobe=[[.117,0],[.572,-.201],[.699,-.184],[.816,-.149],[.912,-.058],
      [.93,0],[.912,.058],[.816,.149],[.699,.184],[.572,.201]];
    for(let j=0;j<lobe.length;j++){
      const k=(j+1)%lobe.length;
      const q=(n,d)=>p(a,...lobe[n],d);
      const mid=p(a,.61,0,.056);
      m.tri(mid,q(j,.053),q(k,.053),tint(0xb79677,.827+.17*rand(i,j)));
      m.face(q(j,.056),q(k,.056),q(k,.112),q(j,.112),0x14382d);
      const rim=n=>p(a,lobe[n][0]*1.102-.046,lobe[n][1]*1.187,.148);
      m.face(q(j,.112),q(k,.112),rim(k),rim(j),teal);
    }
    const b=a-PI/8;
    m.beam(p(b,.055,0,.128),p(b,.68,0,.128),.073,0x286555);
    m.tri(p(b,.881,-.107,.064),p(b,.881,.107,.064),p(b,.639,0,.064),0x174139);
    circle(m,...p(b,.798,0,.091),.04,0x6a6662);
  }
  circle(m,0,y,z+.198,.172,teal);
  circle(m,0,y,z+.232,.106,0x133832);
}
function cathedralDoor(m) {
  const w=1.776;
  m.box(0,.041,3.917,.153,.561,3.421,0xe7e2d7);
  m.face(...face(0,.147,w,.602,2.994),0x211b19);
  m.box(0,.132,1.994,.149,2.957,3.039,white);
  for(const s of both){
    m.box(.932*s,.137,.099,.151,.633,3.021,white);
    m.box(.93*s,.175,.141,.138,.589,.716,grey);
  }
  m.rect(0,.093,3.893,.171,3.432);
  if(!m.near)return;
  for(let j=0;j<9;j++){
    const y=.79+j*.281;
    for(const s of both)m.face(...face(1.469*s,.141,.953,y,y+.027),grey);
  }
  m.box(0,.163,1.809,.113,3.067,3.405,0x423832);
  skin(m,face(0,.239,1.757,3.094,3.386),0xe7e3df,catholic);
  for(const s of both){
    // The pictured right leaf opens outward. Keep a real recess, a
    // dark second plane beyond it and a narrow walkable threshold.
    m.frame(.868*s,.195,s===1?-1.115:0,()=>{
      const x=-.429*s;
      m.box(x,0,.865,.092,.624,2.943,0x382a20);
      skin(m,face(x,.063,.82,.685,2.904),0x8b7364,oak);
      for(const h of [.712,1.221,2.87])m.box(x,.073,.813,.037,h,h+.052,0x483024);
      for(const k of both)m.box(x+.307*k,.077,.053,.041,.747,2.907,0x4c3226);
      m.box(x-s*.329,.103,.039,.064,1.42,1.767,0xc8ac7a);
      m.rect(x,.034,.861,.146,2.937);
    });
  }
}
function cathedralWindow(m) {
  aperture(m,0,.071,3.468,5.305,.87,.875,0xacb3b5,glass);
  band(m,0,.077,3.437,5.305,.863,.878,.079,.18,white);
  m.box(0,.141,1.819,.248,3.402,3.479,white);
  if(m.near){
    band(m,0,.081,3.461,5.305,.32,.321,.045,.039,dark);
    for(let i=0;i<=4;i++)
      m.beam(arc(0,5.305,.133,.32,.32,i/4),arc(0,5.305,.133,.863,.863,i/4),.043,ink);
    for(let i=1;i<=3;i++)for(const s of both){
      const y=3.474+.449*i;
      m.face(...face(s*.597,.141,.506,y,y+.041),dark);
    }
    m.face(...face(0,.141,.691,4.372,4.416),dark);
  }
  rose(m,7.769,.129,1.304);
}
// Clip the brick grid against the curved portal and the rake of the
// gable. A brick course has the same height at the crown as at the jamb.
function coursedField(m,points,z,patch=brick) {
  const spacing=patch===brick?[1.894,1.064]:[3.333,1.774];
  function clip(p,k,b,s) {
    const out=[];
    for(let j=0;j<p.length;j++){
      const a=p[j],c=p[(j+1)%p.length];
      const first=s*(a[k]-b),last=s*(c[k]-b);
      if(first>=0)out.push(a);
      if(first*last<0)out.push(mix(a,c,first/(first-last)));
    }
    return out;
  }
  function fill(p,k,origin) {
    if(p.length<3)return;
    if(k<2){
      const q=p.map(v=>v[k]),d=spacing[k];
      for(let i=Math.floor(min(...q)/d);i*d<max(...q);i++)
        fill(clip(clip(p,k,i*d,1),k,(i+1)*d,-1),k+1,[...origin,i]);
      return;
    }
    for(let i=2;i<p.length;i++){
      const a=p[0],b=p[i-1],c=p[i];
      const area=abs((b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]));
      // Let the solid backing show on slivers below the 2 cm mesh grid.
      const length=(u,v)=>Math.hypot(v[0]-u[0],v[1]-u[1]);
      if(area<.026*max(length(a,b),length(a,c),length(b,c)))continue;
      const tex=([x,y])=>uv(patch,x/spacing[0]-origin[0],y/spacing[1]-origin[1]);
      m.tri([...a,z],[...b,z],[...c,z],white,TEX.screen,[tex(a),tex(b),tex(c)]);
    }
  }
  fill(points,0,[]);
}
function brickPortal(m) {
  const r=2.724,h=3.248,y=6.668;
  const t=12.504,w=8.01,z=17.404,d=.862;
  const side=(w-r*2)/2;
  block(m,0,(12.081+z-d)/2,w,z-d-12.081,-.139,t,white,brick,red);
  m.rect(0,(12.081+z-d)/2,w,z-d-12.081,t);
  for(const s of both){
    const x=s*(r+side/2);
    block(m,x,z-d/2,side,d,.517,t,white,brick,red);
    m.rect(x,z-d/2,side,d,t);
    m.box(x,z-d/2,side+.042,d+.061,.583,.756,ash);
    if(m.near){
      m.box(s*3.989,z+.008,.091,.108,.742,12.505,0x766e68);
      m.frame(s*4.005,14.743,-s*PI/2,()=>{
        roofDrain(m,-.213*s,.146,7.97,12.364);
        for(let j=0;j<33;j++){
          const h=.819+.36*j;
          m.face(...face(0,.022,5.284,h,h+.024),0x5b3833);
        }
      });
    }
  }
  const n=m.near?24:8;
  const p=(i,k)=>arc(0,y,z-k*d,r,h,i/n);
  for(let i=0;i<n;i++){
    const a=p(i,0),b=p(i+1,0),hi=10.182;
    const q=v=>[v[0],hi,z];
    m.face(a,b,p(i+1,1),p(i,1),0xbaa78e);
    m.face(a,b,q(b),q(a),red);
    if(m.near)coursedField(m,[a,b,q(b),q(a)].map(v=>v.slice(0,2)),z+.023);
  }
  panel(m,0,z,2*r,10.182,t,white,brick);
  m.rect(0,z-d/2,r*2,d,t,y);
  m.face(...floor(0,z-d/2,2*r,d,t),red);
  gable(m,0,14.742,w,5.324,t,1.989,red,0x465e6c);
  if(m.near)coursedField(m,[[-4,t],[4,t],[0,t+1.989]],z+.023);
  ordinaryCross(m,0,17.239,14.538,1.307,0x47484b,true);
  m.frame(0,z-d,0,()=>{
    cathedralDoor(m);
    cathedralWindow(m);
    for(let i=0;i<(m.near?4:1);i++){
      const ring=m.near ? .19:.72,radius=r-ring*(i+1);
      const depth=d+.154-i*.204;
      const rise=h-ring*(i+1);
      band(m,0,.028,y,y,radius,rise,ring+.014,depth,tint(white,1.03-i*.022),false);
      if(m.near){
        // Each recessed rib springs from its own turned column.
        for(const s of both){
          const x=s*(radius+ring/2),a=depth-.048;
          m.disc(x,a,.121,.647,y-.116,white,9);
          m.disc(x,a,.149,.584,.737,grey,9);
          m.disc(x,a,.132,y-.241,y-.166,light,9);
          m.ring(x,a,.124,.124,y-.164,.173,.173,y-.082,light,9,null);
          m.disc(x,a,.172,y-.115,y+.011,white,9);
          m.rect(x,a,.225,.241,y);
        }
      }
      for(const s of both){
        const x=s*(radius+ring/2);
        m.box(x,(depth-.069)/2,ring-.025,depth-.142,.591,y,tint(light,.987-.021*i));
        m.rect(x,depth/2,ring,depth,y);
      }
    }
  });
  const niche=17.436;
  aperture(m,0,niche,11.407,11.979,.354,.511,0xa89984);
  if(!m.near)return;
  band(m,0,niche+.006,11.361,11.978,.371,.513,.096,.087,white);
  m.box(0,niche+.053,.937,.111,11.324,11.422,white);
  // Fine horizontal string joints stop at the inner arch.
  for(let i=0;i<38;i++){
    const a=.817+.36*i;
    const inner=a<=y?r:r*Math.sqrt(max(0,1-((a-y)/h)**2));
    const outer=a<t?3.931:3.931*(1-(a-t)/1.998);
    if(inner===0)m.face(...face(0,z+.047,outer*2,a,a+.026),0x562f2a);
    else for(const s of both)
      m.face(...face(s*(inner+outer)/2,z+.047,outer-inner,a,a+.026),0x562f2a);
  }
}
function cathedralSteps(m) {
  deck(m,0,17.015,13.498,4.784,-.167,.605,light,true);
  steps(m,0,19.407,9.377,1.616,.605,0,4,0);
  for(const s of both){
    const x=4.914*s;
    m.box(x,20.197,.452,1.655,-.018,.519,grey);
    m.box(x,20.203,.517,1.716,.466,.616,light);
    m.rect(x,20.197,.486,1.655,.616);
    if(m.near){
      m.frame(s*6.749,17.013,-s*PI/2,()=>{
        m.box(0,.058,4.915,.287,-.072,.534,ash);
        m.box(0,.081,4.986,.339,.461,.642,light);
        m.rect(0,.065,4.931,.319,.642);
      });
      for(const u of [5.361,6.294])
        m.face(...face(s*u,19.448,.808,.103,.463),0xbdb9ac);
    }
  }
}
export function changchung(m) {
  deck(m,1.606,1.432,24.011,50.09,-.349,0,0x8c8a82);
  m.frame(-.205,0,0,()=>{
    cathedralNave(m);
    brickPortal(m);
    cathedralSteps(m);
  });
  // The front and the long southern side remain open to the paved
  // courtyard. Keep the short perimeter returns off the public road.
  boundary(m,-8.986,23.902,3.29,0,1.628);
  verge(m,12.814,-6.395,1.209,18.721,0);
  for(let i=0;i<4;i++){
    const z=.471-4.791*i;
    tree(m,12.866,z,.146,4.826+rand(i,z),1.365);
  }
  verge(m,-1.682,-21.495,15.826,2.235,0);
  for(let j=0;j<6;j++)
    spruce(m,-8.108+j*2.495,-21.536,.142,2.779+rand(0,j),.633);
}
// Pongsu. The permanent roof line shown by the street panoramas has
// castellated square towers and a single cross on the middle gable.
const graniteWall=0xe7e5df,limestone=0xd6d2c8,basalt=0x837f77;
function boss(m,x,y,z,r) {
  if(!m.near)return;
  const p=face(x,z+.049,2*r,y-r,y+r);
  m.box(x,z,2*r+.062,.085,y-r-.041,y+r+.037,grey);
  for(let i=0;i<4;i++)
    m.tri(p[i],p[(i+1)%4],[x,y,z+.238],tint(light,.943+.04*i));
}
function roundLight(m,x,y,z,r) {
  circle(m,x,y,z,r,0x1c2027);
  if(!m.near)return;
  circle(m,x,y,z+.021,r*.861,0x414951);
  circle(m,x,y,z+.048,r*.946,0x6f6c68,r*.093);
  circle(m,x,y,z+.079,r*1.073,white,r*.131);
  circle(m,x,y,z+.113,r*1.168,limestone,r*.095);
}
function gothicLight(m,x,z,b,y,r,h,rows,vent=false) {
  aperture(m,x,z,b,y,r,h,0x70787e,glass);
  if(!m.near)return;
  band(m,x,z+.019,b,y,r-.023,h-.012,.057,.061,0x777771);
  band(m,x,z+.031,b,y,r+.018,h+.035,.083,.089,light);
  for(let i=1;i<=rows;i++){
    const t=b+(y-b)*i/rows;
    m.face(...face(x,z+.033,2*r-.081,t-.034,t+.014),0xd7d7d1);
    if(vent&&(i===rows-1||i===3)){
      const a=t-(y-b)/rows;
      m.face(...face(x,z+.066,2*r-.075,t-.07,t+.011),white);
      m.face(...face(x,z+.066,2*r-.075,a-.028,a+.045),white);
      for(const s of both)m.face(...face(x+s*(r-.084),z+.059,.055,a+.052,t-.078),light);
    }
  }
}
// The side towers have paired lights. The wider central opening has
// three, with two small roundels beneath a larger circular window.
function tracery(m,z,stage) {
  const tall=stage===0,centre=stage===2;
  const b=tall?1.487:centre?5.014:14.603;
  const y=tall?9.426:centre?11.967:17.627;
  const r=centre?1.849:1.236,h=centre?3.274:1.986;
  const n=centre?3:2,pitch=centre?1.105:1.107;
  aperture(m,0,z+.037,b,y,r+.076,h+.078,0xeae6db);
  band(m,0,z+.048,b,y,r,h,.122,.162,limestone);
  if(m.near){
    band(m,0,z+.033,b,y,r+.137,h+.139,.051,.092,basalt);
    band(m,0,z+.017,b,y,r+.196,h+.188,.083,.082,light);
    // Individual joints of the voussoirs follow the two arch centres.
    for(let i=1;i<=9;i++){
      const t=i/10;
      const p=(u,k)=>arc(0,y,z+.224,r+k,h+k,u);
      m.face(p(t,0),p(t+.006,0),p(t+.006,.117),p(t,.117),grey);
    }
    for(const s of both)for(let i=1;i<5;i++){
      const t=b+i*(y-b)/5;
      m.face(...face(s*(r+.063),z+.231,.113,t,t+.029),grey);
    }
    for(let i=0;i<9;i++){
      const a=y+.143+i*.222;
      const w=2*r*(1-(a-y)/h);
      if(w>.06)m.face(...face(0,z+.064,w,a,a+.024),0xd3cfc4);
    }
  }
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*pitch;
    gothicLight(m,x,z+.089,b,y,.438,.714,tall?14:centre?11:6,tall||centre&&(i!==1));
  }
  if(centre){
    for(const s of both)roundLight(m,s*.569,13.099,z+.094,.312);
    roundLight(m,0,14.346,z+.094,.473);
  }else roundLight(m,0,y+1.233,z+.094,.327);
  if(!centre)m.box(0,z+.142,3.044,.412,b-.287,b+.039,limestone);
  if(m.near&&!centre){
    m.box(0,z+.087,2.982,.369,b-.347,b-.256,grey);
    for(let i=-10;i<=10;i++)
      m.face(...face(i*.139,z+.363,.025,b-.231,b+.027),0xc5bfb3);
  }
}
function stoneBase(m,x,z,w,b,t,rows,cols) {
  if(!m.near)return;
  const h=(t-b)/rows,d=w/cols;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const u=x+d*(i-(cols-1)/2),v=b+j*h;
    const p=face(u,z,d-.029,v+.011,v+h-.012);
    const q=face(u,z+.069,d-.119,v+.077,v+h-.083);
    const c=tint(graniteWall,.882+.139*rand(i,j));
    for(let k=0;k<4;k++){
      const a=(k+1)%4;
      m.face(p[k],p[a],q[a],q[k],tint(c,k===0 ? .694:k===2?1.061:.919));
    }
    skin(m,q,tint(c,1.07),granite);
  }
}
function cornerPier(m,x,z) {
  const color=0xdedacf;
  m.box(x,z,.928,.954,-.966,21.076,color);
  m.rect(x,z,.932,.959,21.104);
  if(!m.near)return;
  m.box(x,z,1.043,1.101,-.991,1.137,limestone);
  const courses=[1.174,3.074,5.643,8.267,10.981,13.666,16.249,18.845,20.977];
  for(let i=0;i<courses.length;i++){
    const y=courses[i];
    m.box(x,z,1.131,1.144,y-.048,y+.109,grey);
    m.box(x,z,1.061,1.072,y+.028,y+.142,light);
    if(!i)continue;
    const a=(courses[i-1]+y)/2;
    for(const s of both){
      m.face(...face(x,z+s*.497,.918,a,a+.029),0xbdb7aa);
      m.face(...face(x+s*.292,z+s*.508,.027,courses[i-1]+.114,y-.066),0xd0c9bb);
      const q=x+s*.491;
      m.face([q,a,z-.464],[q,a,z+.464],[q,a+.033,z+.464],[q,a+.033,z-.464],0xbdb7aa);
    }
  }
}
function belfryParapet(m) {
  m.box(0,0,7.176,7.017,20.992,21.637,light);
  m.box(0,0,6.977,6.886,21.582,22.736,0xe7e2d5,0,1,1,0x8a8c8b);
  m.box(0,0,7.139,7.061,22.662,22.821,grey,0,1,1,0xada99f);
  if(m.near){
    m.box(0,0,7.284,7.189,21.564,21.666,basalt);
    m.box(0,0,7.17,7.079,21.628,21.739,white);
    m.box(0,0,5.894,5.778,22.805,22.852,0x717677);
  }
  // The corner stones count toward both of the adjoining sides.
  around(m,4,i=>{
    const r=i%2?3.282:3.224,s=i%2?3.224:3.282;
    for(let j=0;j<4;j++){
      const x=s*(j-2)/2,y=j===0?23.2:23.105;
      m.box(x,r,.646,.683,21.76,y-.053,light);
      if(!m.near)continue;
      m.box(x,r,.724,.803,y-.107,y,limestone);
      m.box(x,r,.636,.727,y-.049,y+.019,0x847f71);
    }
    if(m.near)for(let k=-6;k<=6;k++)
      m.face(...face(s*k/7,r+.237,.033,21.753,22.689),0xaea894);
  });
}
function pongsuTower(m,s) {
  const w=5.809,d=5.673;
  block(m,0,0,w,d,-1.082,21.036,0xffffff,stone,grey);
  m.rect(0,0,w,d,21.043);
  for(const a of both)for(const b of both)cornerPier(m,a*2.844,b*2.799);
  for(const k of [0,s])m.frame(0,0,-k*PI/2,()=>{
    const z=(k?w:d)/2;
    tracery(m,z,0);
    tracery(m,z,1);
    boss(m,0,12.743,z+.062,.358);
    boss(m,0,20.294,z+.062,.325);
    m.box(0,z+.046,4.837,.267,-1.044,1.219,limestone);
    stoneBase(m,0,z+.201,4.72,-.831,1.081,2,6);
    if(m.near)m.box(0,z+.137,4.93,.316,1.051,1.196,grey);
  });
  belfryParapet(m);
  m.rect(0,0,7.208,7.082,23.201,20.909);
}
function sideLight(m) {
  const y=9.338;
  roundLight(m,0,13.269,.073,.411);
  if(!m.near)return aperture(m,0,.067,1.394,y,.643,1.076,dark);
  gothicLight(m,0,.065,1.404,y,.758,1.228,10,true);
  band(m,0,.051,1.431,y,.931,1.405,.148,.136,limestone);
  m.face(...face(0,.184,.069,1.408,y),light);
  for(const s of both){
    m.beam([0,y,.152],[s*.592,y+.629,.152],.066,light);
    m.face(...face(s*.918,.231,.036,1.394,y),grey);
  }
  m.box(0,.162,2.243,.346,1.211,1.427,limestone);
}
function pongsuNave(m) {
  const w=20.719,b=-21.528,v=19.689,t=16.004,e=20.681;
  block(m,0,(v+b)/2,w,v-b,-1.049,t,0xffffff,stone,grey);
  m.rect(0,(v+b)/2,w,v-b,16.053);
  m.box(0,(b+14.693)/2,w+.163,14.849-b,-1.031,1.206,limestone);
  for(const s of both){
    const rear=-18.516;
    m.box(s*10.449,rear,.831,6.036,-1.014,16.046,limestone);
    m.rect(s*10.458,rear,.858,6.026,16.146);
    m.frame(s*w/2,0,-s*PI/2,()=>{
      const u=-s;
      panel(m,u*rear,.539,5.986,1.187,15.987,white,stone);
      m.box(u*rear,.229,6.101,.794,15.944,16.084,light);
      m.box(u*-.528,.122,29.914,.273,15.372,15.516,light);
      m.box(u*-.531,.104,29.817,.318,15.896,16.073,grey);
      m.box(u*-.512,.11,29.898,.344,1.087,1.238,grey);
      if(m.near){
        for(const x of [u*-15.281,u*12.742]){
          roofDrain(m,x,.307,-.618,15.917);
          m.beam([x,-.576,.307],[x,-.806,.461],.116,basalt,6);
        }
        stoneBase(m,u*rear,.527,5.967,-.818,1.079,2,7);
        stoneBase(m,u*-13.865,.109,3.115,-.818,1.079,2,4);
      }
      for(let i=0;i<6;i++){
        const x=u*(-11.785+i*4.197);
        m.box(x,.067,.917,.947,-1.036,16.372,light);
        m.box(x,.092,1.066,1.079,16.262,16.415,graniteWall);
        m.rect(x,.075,.937,.959,16.385);
        if(m.near){
          m.box(x,.089,1.012,1.039,-1.066,1.116,limestone);
          for(let j=0;j<8;j++){
            const h=1.081+1.937*j;
            m.face(...face(x,.571,.851,h,h+.039),grey);
          }
        }
        m.frame(x+u*2.094,0,0,()=>{
          sideLight(m);
          stoneBase(m,0,.108,3.181,-.818,1.079,2,4);
        });
      }
    });
  }
  // A recessed entrance beneath the main facade, with a full soffit.
  block(m,0,(v+e)/2,10.782,e-v+.065,3.778,t,0xffffff,stone,limestone);
  m.rect(0,(v+e)/2,10.782,e-v+.068,t,3.778);
  m.box(0,20.183,10.787,1.191,3.713,3.874,grey);
  const h=2.897;
  // The two tower fronts project only 15 cm beyond this gable.
  // A deeper eave would run across the upper lancets on both sides.
  gable(m,0,(b+e)/2,w+.287,e-b,t,h,limestone,0x4a5259,.036);
  for(const s of both){
    const z=s===1?e:b;
    if(m.near)coursedField(m,[[-10.481,t],[10.481,t],[0,t+h]],z+.083*s,stone);
    m.frame(0,z,s===1?0:PI,()=>{
      for(const k of both){
        const length=s===1?4.775:10.611;
        const rake=(x,d,y)=>[x*k,t+h-.274*x+y,d];
        m.beam(rake(0,.147,.058),rake(length,.147,.058),.224,graniteWall);
        if(!m.near)continue;
        m.beam(rake(0,.167,-.32),rake(length,.167,-.32),.109,light);
        if(s===1)for(let i=0;i<18;i++){
          const a=.369+.238*i;
          m.beam(rake(a,.194,-.139),rake(a+.126,.194,-.139),.138,light);
        }
      }
    });
  }
  if(m.near){
    m.face([-.14,18.266,e+.312],[.14,18.266,e+.312],[.217,18.931,e+.312],[-.217,18.931,e+.312],light);
    circle(m,0,18.671,e+.336,.102,ash,.036);
  }
  ordinaryCross(m,0,20.565,18.963,2.093,0xdacaa5,false);
  tracery(m,e+.073,2);
}
function porticoColumn(m,x) {
  const z=21.115;
  m.ring(x,z,.379,.379,.272,.354,.354,3.711,graniteWall,m.near?20:8);
  // The round shafts leave just over five metres between the columns.
  m.block(list(12,i=>[x+.391*cos(i*PI/6),z+.391*sin(i*PI/6)]),3.981);
  m.disc(x,z,.478,-.043,.276,limestone,m.near?18:8);
  if(!m.near)return;
  m.box(x,z,.998,.956,-.083,.108,ash);
  m.rect(x,z,.998,.956,.416);
  m.ring(x,z,.463,.463,.242,.389,.389,.388,light,16);
  m.disc(x,z,.406,.326,.411,grey,16);
  m.disc(x,z,.383,1.827,1.864,grey,16);
  m.disc(x,z,.391,3.427,3.511,ash,16);
  m.ring(x,z,.391,.391,3.493,.492,.492,3.589,light,16);
  m.disc(x,z,.513,3.567,3.712,limestone,16);
  m.disc(x,z,.463,3.663,3.832,graniteWall,16);
  m.box(x,z,.958,.986,3.759,3.947,light);
}
function pongsuPortico(m) {
  const z=21.523,b=4.689,t=6.497;
  m.box(0,20.754,7.168,1.538,3.838,b,light);
  m.box(0,20.753,7.304,1.603,3.811,3.911,limestone);
  m.box(0,20.754,7.276,1.659,b-.122,b+.094,limestone);
  m.rect(0,20.755,7.228,1.637,t,3.76);
  for(const s of both){
    porticoColumn(m,s*3.127);
    const x=3.596*s;
    m.face([x,b,z],[x,b,19.795],[0,t,19.795],[0,t,z],limestone);
    m.beam([x,b,z+.017],[0,t,z+.017],.175,grey);
  }
  m.tri([-3.595,b,z],[3.595,b,z],[0,t,z],graniteWall);
  if(!m.near)return;
  for(const s of both){
    m.beam([3.632*s,b+.079,z+.098],[0,t+.079,z+.098],.101,light);
    m.beam([2.564*s,b+.181,z+.094],[0,t-.337,z+.094],.064,ash);
    m.beam([2.564*s,b+.243,z+.123],[0,t-.288,z+.123],.041,white);
    for(const i of [1,2,3,4]){
      const x=s*i*.769;
      m.face(...face(x,z+.026,.028,3.907,t-.513*abs(x)),grey);
    }
  }
  m.box(0,z+.076,5.198,.088,b+.124,b+.201,ash);
  m.box(0,z+.082,5.148,.09,b+.188,b+.237,white);
  dentils(m,0,z+.067,6.912,4.423,white,.116);
  skin(m,face(0,z+.159,2.894,4.989,5.417),0xffffff,protestant);
  // Dark vestibule behind the projecting glass entrance. The two
  // centre panes slide back beside the fixed panels in the photos.
  m.box(0,19.752,9.857,.114,-.019,3.653,0x292829);
  m.rect(0,19.754,9.842,.125,3.631);
  skin(m,face(0,19.851,4.771,.024,2.621),0x4d4c42,glass);
  m.face(...floor(0,20.189,4.843,.782,.021),basalt);
  for(const s of both)m.box(s*.673,19.887,.038,.058,.016,2.608,0x474541);
  m.box(0,20.116,5.117,.742,2.469,2.821,0x8a8d8b);
  m.box(0,20.192,5.206,.728,2.803,2.876,0xb5b7b4);
  m.rect(0,20.126,5.128,.788,2.861,2.443);
  for(const s of both){
    m.box(s*2.469,20.108,.119,.772,.021,2.64,0xb6b9b7);
    m.rect(s*2.471,20.12,.121,.758,2.666);
    skin(m,face(s*3.689,19.836,2.38,.022,2.641),0x626767,glass);
    m.frame(s*2.459,20.087,-s*PI/2,()=>{
      skin(m,face(0,.119,.688,.033,2.437),0xa1a49d,glass);
    });
    for(const j of [0,1]){
      const x=s*(1.84-.907*j),d=20.451+.103*j;
      skin(m,face(x,d,1.034,.016,2.469),j?0x92989e:0xb3b3a4,glass);
      m.rect(x,d,1.039,.087,2.447);
      for(const a of both)
        m.box(x+a*.519,d+.026,.052,.073,.004,2.52,0xa6a9a6);
      for(const h of [.051,2.437])m.box(x,d+.049,1.031,.083,h,h+.053,grey);
      m.box(x-s*.381,d+.088,.036,.039,.851,1.931,0xa47842);
    }
  }
}
// A continuous driveway is distinct from the two runs of stairs. Short
// foot planes support the slope within a few centimetres along its length.
function driveway(m,x,z,w,d,a,b,n,color) {
  const p=(s,v)=>[x+s*w/2,a+(b-a)*v,z+d*v];
  for(const s of both){
    const u=p(s,0),v=p(s,1);
    m.face(u,v,[v[0],b-.649,v[2]],[u[0],b-.649,u[2]],basalt);
  }
  m.face(...face(x,z+d,w,b-.609,b),basalt);
  if(!m.near)return m.face(p(-1,0),p(1,0),p(1,1),p(-1,1),color);
  const k=Math.ceil(w/4.3),j=Math.ceil(d/4.1);
  for(let i=0;i<k;i++)for(let l=0;l<j;l++){
    const u=2*i/k-1,v=u+2/k;
    skin(m,[p(u,l/j),p(v,l/j),p(v,(l+1)/j),p(u,(l+1)/j)],tint(color,1.149),granite);
  }
  for(let h=0;h<n;h++){
    const t=(h+.5)/n;
    m.tread(x,z+d*t,w,d/n,a+(b-a)*t);
  }
}
function gardenFence(m,x,z,d,b,h) {
  m.frame(x,z,PI/2,()=>{
    m.box(0,0,d,.297,b-.685,b+h,0xb2b0a7);
    m.box(0,0,d+.083,.364,b+h-.091,b+h+.043,light);
    m.rect(0,0,d,.321,b+h+1.368);
    if(!m.near)return;
    const n=Math.ceil(d/2.61);
    for(let i=0;i<=n;i++){
      const u=d*(i/n-.5);
      m.box(u,0,.095,.098,b+h-.06,b+h+1.395,0x426142);
      if(i===n)continue;
      for(let j=1;j<=7;j++)
        m.face(...face(u+d*j/(n*8),0,.026,b+h+.163,b+h+1.284),0x526747);
      for(let j=0;j<4;j++)
        m.face(...face(u+d/(n*2),.169,d/n-.044,b+.314*j,b+.314*j+.029),0x858680);
    }
    for(const u of [.137,.489,.856,1.277])
      m.box(0,0,d,.046,b+h+u,b+h+u+.046,0x325536);
  });
}
function parking(m,y) {
  const asphalt=0x888783;
  deck(m,-3.245,39.255,36.834,19.69,-2.963,y,asphalt);
  deck(m,1.246,27.575,27.866,3.67,-2.976,y,asphalt);
  driveway(m,2.071,49.099,5.119,6.012,y,-2.713,11,asphalt);
  driveway(m,-17.147,9.674,9.025,19.736,-.93,y,24,asphalt);
  if(!m.near)return;
  // White lines follow the long axis and spacing of the eight mapped
  // parking spaces. The sightline up the middle stays unobstructed.
  const paint=0xe1ded6;
  m.frame(-3.752,37.96,-.0649,()=>{
    for(let i=0;i<=8;i++)
      m.face(...floor((i-4)*3.038,0,.082,10.704,y+.035),paint);
    for(const s of both)
      m.face(...floor(0,s*5.396,24.37,.083,y+.035),paint);
  });
  // A few broken surface seams, without filling the lot with vehicles.
  for(let i=0;i<11;i++){
    let x=-19.06+30.362*rand(39,i),z=31.173+11.875*rand(i,28);
    for(let j=0;j<4;j++){
      const u=x+.063+rand(i,j)*.918,v=z+.087+rand(j,i)*1.047;
      m.face([x,y+.017,z],[u,y+.017,v],[u+.03,y+.017,v-.04],[x+.032,y+.017,z-.039],0x676663);
      x=u;z=v;
    }
  }
}
function pongsuGrounds(m) {
  const mid=-.93,ground=-2.343;
  parking(m,ground);
  deck(m,1.013,.706,27.397,50.068,-2.933,mid,0xb7b4ad);
  deck(m,-17.173,-7.327,8.973,34.002,-2.894,mid,0x878782);
  deck(m,-.294,20.714,9.259,2.751,-.994,0,0xc8c4bc,true);
  steps(m,-.3,22.09,8.638,2.61,0,mid,6,.352,.13);
  steps(m,-.12,25.74,12.121,3.67,mid,ground,9,.367,.2);
  for(const s of both){
    const x=-.295+s*4.495;
    m.box(x,20.884,.328,2.452,mid-.16,.124,limestone);
    m.box(x,20.89,.373,2.475,.088,.19,light);
    m.rect(x,20.891,.345,2.472,.19);
    const a=-.12+s*6.444,v=s===1?14.524:-12.531;
    const w=abs(v-a),u=(v+a)/2;
    block(m,u,25.693,w,.231,ground-.126,mid-.119,white,stone,ash);
    m.box(u,25.763,w+.045,.299,mid-.186,mid+.048,limestone);
    stoneBase(m,u,25.848,w,ground+.077,mid-.327,1,Math.ceil(w/.884));
  }
  gardenFence(m,14.631,.821,49.819,mid,1.087);
  gardenFence(m,15.176,37.33,23.154,ground,2.47);
  for(let i=0;i<12;i++){
    const x=16.239+rand(13,i)*1.613,z=-20.55+5.249*i;
    const b=z>19?-2.756:z>8?-2.379:-1.558;
    spruce(m,x,z,b,5.912+rand(i,43)*2.443,1.359+rand(i,71)*.532);
  }
  if(m.near)for(let i=0;i<6;i++){
    const x=17.611+rand(i,63),z=-15.393+i*10.371;
    tree(m,x,z,z>9?-2.68:-1.64,5.366+rand(i,x),1.853);
  }
}
export function pongsu(m) {
  pongsuGrounds(m);
  m.frame(-.295,0,0,()=>{
    pongsuNave(m);
    for(const s of both)m.frame(7.877*s,17.996,0,()=>pongsuTower(m,s));
    pongsuPortico(m);
  });
}

// Nampho, Hanggu District. +X follows the station towards the south, +Z
// follows the divided boulevard west. Dimensions below use the station
// frame. Each exported site keeps its own origin and pavement datum.
import { TEX, PI, TAU, sin, cos, abs, min, max, round, tint } from './model-kit.mjs';

const W=0xffffff, chalk=0xe6dfca, sill=0xf3ead7, stucco=0xdcd3bc;
const granite=0xafa796, stone=0xb5ab9a, slate=0x617075, iron=0x465154;
const joinery=0x416260, brown=0x73574a, shade=0x484a42, warm=0xb77047;
function patch(cell,x,y,w,h) {
  const u=v=>(v-2.304)/251.392;
  return [cell,[[u(x),1-u(y+h)],[u(x+w),1-u(y+h)],[u(x+w),1-u(y)],[u(x),1-u(y)]]];
}
const label=patch(TEX.arch,4,4,168,57), clock=patch(TEX.arch,183,5,66,66);
const doubleDoor=patch(TEX.arch,6,78,78,110), hallPane=patch(TEX.arch,90,78,54,110);
const windowBay=[patch(TEX.arch,149,78,49,78),patch(TEX.arch,203,78,47,78)];
const highPane=patch(TEX.arch,148,159,102,29), ashlar=patch(TEX.arch,4,193,115,60);
const shutter=patch(TEX.arch,123,193,87,59), bulb=patch(TEX.arch,216,195,34,25);
const grille=patch(TEX.arch,215,226,36,26);
const pavement=patch(TEX.screen,4,4,124,124), sheet=patch(TEX.screen,132,4,120,124);
const blocks=patch(TEX.screen,4,132,124,58), slats=patch(TEX.screen,132,132,120,58);
const ribs=patch(TEX.screen,4,195,248,57);
const apartments=(i,j,n=1,h=1)=>patch(TEX.dorm,4+i*62,4+j*62,n*62,h*62);

function front(m,x,z,w,y,t,c,map=[]) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,...map);
}
function flat(m,x,z,w,d,y,c,map=[]) {
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  m.face([a,y,q],[b,y,q],[b,y,p],[a,y,p],c,...map);
}
function paved(m,x,z,w,d,h=.12,c=0xd5cbb8) {
  front(m,x,z+d/2,w,-.25,h,granite);
  front(m,x,z-d/2,w,-.25,h,granite);
  for(const q of [-1,1]){
    const u=x+q*w/2;
    m.face([u,-.25,z-d/2],[u,-.25,z+d/2],[u,h,z+d/2],[u,h,z-d/2],granite);
  }
  const n=m.near?max(1,round(w/3.8)):1,t=m.near?max(1,round(d/3.8)):1;
  for(let i=0;i<n;i++)for(let j=0;j<t;j++){
    flat(m,x+w*((i+.5)/n-.5),z+d*((j+.5)/t-.5),w/n,d/t,h,c,m.near?pavement:[]);
  }
  m.tread(x,z,w,d,h);
}
function slab(m,x,z,w,d,low,high,c,top=c) {
  m.box(x,z,w,d,low,high,c,0,1,1,top);
  m.tread(x,z,w,d,high);
}
// The step faces stop at the riser above them. This avoids overlapping
// coplanar treads when viewed through a low camera from the sidewalk.
function steps(m,x,z,w,y,n,rise,run) {
  for(let i=0;i<n;i++){
    const t=y+(n-i)*rise,u=z+(i+.5)*run;
    slab(m,x,u,w,run,y-.08,t,i%2?granite:stone,sill);
    if(m.near)front(m,x,u+run/2+.025,w,t-.09,t-.04,0x90887b);
  }
}
function stoneStrip(m,x,z,w,y,t,colour) {
  const n=max(1,round(w/4.2));
  for(let j=0;j<n;j++)front(m,x+w*((j+.5)/n-.5),z,w/n,y,t,colour,ashlar);
}
// Sloping hip roof with a horizontal ridge. The slope is painted sheet
// metal. Seen edge-on, caps and the eave's shadow show its thickness.
function hipped(m,x,z,w,d,y,h,c,inset) {
  const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
  const l=a+inset,r=b-inset,t=y+h;
  const A=[a,y,q],B=[b,y,q],C=[b,y,p],D=[a,y,p],L=[l,t,z],R=[r,t,z];
  const long=(u,v,s,e)=>{
    if(!m.near){m.face(u,v,e,s,c);return;}
    const n=max(1,round((w-2*inset)/5.6));
    const mix=(a,b,k)=>a.map((v,j)=>v+(b[j]-v)*k);
    for(let i=0;i<n;i++){
      m.face(mix(u,v,i/n),mix(u,v,(i+1)/n),mix(s,e,(i+1)/n),mix(s,e,i/n),c,...sheet);
    }
  };
  long(A,B,L,R);long(C,D,R,L);
  m.tri(D,A,L,tint(c,.89));
  m.tri(B,C,R,tint(c,.96));
  if(!m.near)return;
  m.beam(L,R,.13,tint(c,1.1));
  for(const [u,v]of [[A,L],[B,R],[C,R],[D,L]])m.beam(u,v,.10,tint(c,1.08));
}
// A small number of knots gives each crown an asymmetric silhouette.
// Bare branches stay with the masonry in winter.
function crown(m,x,z,r,y,h,seed,c,n=7) {
  const node=(k,level)=>{
    const a=k*TAU/n+seed*.51;
    const l=r*(level?.69:1)*(.93+.12*sin(1.17*k+seed*7));
    return [x+l*cos(a)+level*r*.12,y+h*((level?.73:.25)+.08*cos(k*3.1+seed)),z+l*sin(a)];
  };
  const top=[x+.12*r,y+h,z-.21*r],root=[x,y,z];
  for(let i=0;i<n;i++) {
    const a=node(i,0),b=node(i+1===n?0:i+1,0);
    const f=tint(c,.89+.11*cos(2*i+seed));
    if(!m.near){m.tri(a,b,root,tint(c,.79));m.tri(b,a,top,c);continue;}
    const d=node(i,1),e=node(i+1===n?0:i+1,1);
    m.tri(a,b,root,tint(c,.72));m.face(b,a,d,e,f);m.tri(e,d,top,tint(c,1.06));
  }
}
function tree(m,x,z,seed,h,willow=false) {
  h+=1.87;
  const bark=seed%2?0x574a40:0x514e44,r=h*(willow?.29:.226);
  const y=max(5.36,h*.5),stem=[x,y,z],root=[x,-.16,z];
  m.beam(m.near?[x,1.07,z]:root,stem,m.near?.23:.29,bark);
  m.rect(x,z,.39,.39,y+.35);
  if(m.near){
    m.beam(root,[x,1.07,z],.256,0xe2dfd2);
    const branches=willow?5:4;
    for(let i=0;i<branches;i++){
      const a=seed*1.704+i*TAU/branches;
      const k=[x+r*.55*cos(a),max(5.22,h*(.54+.09*cos(i*2))),z+r*.55*sin(a)];
      const u=[x+r*.8*cos(a+.2),max(5.56,h*(.69+.11*sin(i))),z+r*.8*sin(a+.2)];
      const v=[x+r*.47*cos(a-.61),max(5.43,h*(.74+.1*cos(i))),z+r*.47*sin(a-.61)];
      m.beam([x,y-.15-.066*i,z],k,.135,bark);
      m.beam(k,u,.075,bark);m.beam(k,v,.061,bark);
    }
  }
  const c=willow?0x82904d:[0x687844,0x637c43,0x869652,0x778949][seed%4];
  m.foliage(()=>{
    // A single distant canopy spans the three or six outer branches.
    crown(m,x,z,m.near?r:r*1.2,y-.32,h-y+.32,seed,c,m.near?8:5);
    if(!m.near)return;
    for(let i=0;i<(willow?6:3);i++){
      const a=seed*1.704+i*(willow?TAU/6:TAU/3);
      crown(m,x+.76*r*cos(a),z+.76*r*sin(a),r*(willow?.43:.52),y+(willow?-.24:.04)+.18*cos(i+seed),h*(willow?.411:.34),seed+i,tint(c,.88+.1*sin(seed+i)),5);
    }
  });
}
function shrub(m,x,z,r,y,h,k) {
  crown(m,x,z,r,y,h,k,[0x506937,0x567543,0x435d3b,0x727c47][k%4],m.near?6:4);
  if(m.near)m.rect(x,z,r*1.37,r*1.37,y+h*.88);
}
function pot(m,x,z,y,seed) {
  if(m.near){
    m.ring(x,z,.39,.39,y,.59,.59,y+.61,0xf0e8d6,10,null);
    m.ring(x,z,.63,.63,y+.61,.63,.63,y+.72,0x9a4832,10,0x644837);
    m.disc(x,z,.48,y,y+.11,0xb5a799,10);
  }else m.box(x,z,.94,.94,y,y+.66,sill);
  shrub(m,x,z,.47,y+.66,.54,seed);
  m.rect(x,z,.97,.97,y+.78);
}
function bench(m,x,z,rotation=0) {
  if(!m.near)return;
  m.frame(x,z,rotation,()=>{
    for(const i of [-1,1]){
      m.box(i*.87,0,.2,.53,.1,.5,0x85847d);
      m.box(i*.87,-.218,.071,.076,.44,.97,iron);
      m.box(i*.87,.12,.064,.072,.48,.71,iron);
      m.box(i*.87,-.044,.067,.46,.68,.74,iron);
    }
    for(let i=0;i<4;i++)m.box(0,-.15+i*.134,2.23,.114,.48,.55,i%2?0x916246:0xa16c4e);
    for(let i=0;i<2;i++)m.box(0,-.204,2.23,.087,.665+i*.155,.789+i*.155,0x81583d);
    m.rect(0,0,2.16,.55,.93);
  });
}
// The district's street photographs show white two-height poles with
// blue bases, a long road light and a smaller lamp facing the pavement.
function lamp(m,x,z,rotation,h=7.7) {
  if(!m.near)return;
  m.frame(x,z,rotation,()=>{
    const white=0xd9d8c9;
    m.disc(0,0,.19,-.13,.72,0x527287,7);
    m.beam([0,.62,0],[0,h,0],.121,white);
    m.rect(0,0,.33,.33,h);
    m.beam([0,h-.77,0],[0,h+.26,.56],.111,white);
    m.beam([0,h+.26,.56],[0,h+.39,1.57],.1,white);
    m.box(0,1.67,.36,.85,h+.23,h+.44,slate);
    m.box(0,-.48,.089,.96,h*.67,h*.67+.1,white);
    m.beam([0,h*.62,0],[0,h*.67,-.66],.048,white);
    m.box(0,-.92,.27,.51,h*.67-.25,h*.67,iron);
    for(const [p,y,w]of [[1.67,h+.22,.29],[-.92,h*.67-.27,.22]]){
      flat(m,0,p,w,w*1.93,y,0xffe1aa,bulb);
      front(m,0,p+w*.96,w,y-.071,y+.021,0xffebb5,bulb);
    }
  });
}

function hallDoor(m,x,z,y,w) {
  front(m,x,z,w,y,y+2.91,W,doubleDoor);
  if(!m.near)return;
  for(const r of [-1,1]){
    m.box(x+r*(w/2+.085),z,.16,.23,y,y+3.02,0xb6b8ae);
    m.box(x+r*.085,z+.058,.041,.067,y+.93,y+1.41,0xc5b58f);
  }
  m.box(x,z,w+.31,.27,y+2.91,y+3.025,chalk);
  m.box(x,z+.13,w+.2,.26,y-.02,y+.04,slate);
}
function hallPaneBay(m,x,z,w,y,h,lit) {
  front(m,x,z,w,y,y+h,W,windowBay[+lit]);
  if(!m.near)return;
  m.box(x,z+.025,w+.22,.29,y-.128,y-.023,0xe2dcc9);
  m.box(x,z,w+.05,.14,y+h,y+h+.084,0xe6dfca);
}
function eave(m,x,z,w,y) {
  m.box(x,z,w,.71,y-.16,y+.1,sill);
  if(!m.near)return;
  m.box(x,z-.12,w-.24,.38,y-.41,y-.12,0xa49c8e);
  m.box(x,z+.22,w,.21,y+.07,y+.18,slate);
}
function wing(m,x0,x1,back,face,n,h,door,two=true) {
  const w=x1-x0,d=face-back,x=(x0+x1)/2,z=(face+back)/2;
  m.box(x,z,w,d,-.46,h,stucco);
  m.rect(x,z,w,d+.42,h+.1);
  m.box(x,z,w+.12,d+.16,-.2,.74,granite);
  if(m.near)m.box(x,z,w+.15,d+.2,.73,.85,chalk);
  if(two)m.box(x,z,w+.09,d+.26,4.19,4.43,0xece5d4);
  m.box(x,z,w+.18,d+.32,h-.42,h+.03,0xb1a898);
  m.box(x,z,w+.35,d+.54,h,h+.19,chalk);
  flat(m,x,z,w+.26,d+.41,h+.214,0x8c9491,m.near?sheet:[]);
  const bay=w/n;
  for(const side of [1,-1])m.frame(x,side>0?face:back,side>0?0:PI,()=>{
    if(m.near)stoneStrip(m,0,.113,w,.13,.74,0xb1a896);
    for(let i=0;i<n;i++){
      const k=side>0?i:n-1-i,u=bay*(i-(n-1)/2);
      if(k===door){
        hallDoor(m,u,.119,.32,min(2.15,bay-.65));
        m.box(u,.46,bay-.06,1.19,3.44,3.64,0xa5997e);
        m.rect(u,.46,bay+.04,1.34,3.67,2.89);
        if(side>0){
          slab(m,u,.59,bay-.24,1.17,.12,.32,0x9e968b,sill);
          if(m.near)flat(m,u,.56,1.5,.22,3.415,W,bulb);
        }else if(m.near)slab(m,u,.38,bay-.39,.76,.05,.22,granite);
      }else hallPaneBay(m,u,.049,min(1.86,bay*.62),1.15,2.41,(k+side+4)%4===0);
      if(two)hallPaneBay(m,u,.049,min(1.82,bay*.6),4.98,2.4,(k+side+5)%3===0);
      if(!m.near)continue;
      if(i===0||i===n-1||i%2===1){
        const j=i===0?-.5:.5;
        m.box(u+j*(bay/2-.17),.01,.28,.27,.84,h-.46,0xe6decd);
      }
      if(i===1||i===n-2){
        m.box(u+bay*.4,.21,.09,.09,.46,h-.31,slate);
        for(const y of [1.02,3.87,h-.74])m.box(u+bay*.4,.16,.16,.27,y,y+.071,iron);
      }
      if(two&&i%3===0)front(m,u,.04,1.08,3.78,4.07,0xbdc2be,grille);
    }
    eave(m,0,-.05,w,h);
    if(m.near&&two)front(m,0,.169,w,4.25,4.33,0x986d52);
  });
  if(!m.near)return;
  if(two)for(const side of [-1,1]){
    m.box(x+side*w*.34,z-.9,.83,1.27,h+.16,h+.98,0xc5bcaa);
    m.box(x+side*w*.34,z-.9,.97,1.42,h+.97,h+1.1,slate);
    front(m,x+side*w*.34,z-.24,.65,h+.34,h+.84,W,grille);
  }
}
// The upper hall follows the full width of the rear projection. The
// column line stays inside the notch in the surveyed western frontage.
function stationHouse(m) {
  const cx=4.295;
  wing(m,-46.32,-30.7,-6.66,6.35,5,5.06,1,false);
  wing(m,-30.7,-3.64,-6.66,9.39,8,8.26,3);
  wing(m,12.23,39.28,-6.66,8.99,8,8.26,4);
  wing(m,39.28,46.31,-1.11,10.45,2,5.26,-1,false);
  m.box(39.445,-3.89,.33,5.55,-.39,8.21,stucco);
  m.rect(39.445,-3.89,.33,5.55,8.21);
  for(const [x,z,sgn,count]of [[-46.32,-.155,1,4],[46.31,4.67,-1,3]]){
    m.frame(x,z,sgn*PI/2,()=>{
      for(let j=0;j<count;j++)hallPaneBay(m,3.03*(j-(count-1)/2),.06,1.72,1.14,2.38,j===1);
      if(m.near)front(m,0,.046,count*2.7,4.02,4.41,0xa29c87,slats);
    });
  }
  const cut=15.87;
  m.box(cx,-.355,cut,12.61,-.32,11.65,0xe6dfcc);
  m.rect(cx,-.225,cut,12.95,11.65);
  m.box(4.335,-8.48,22.45,3.64,-.32,11.65,0xe1d8c7);
  m.rect(4.335,-8.60,22.45,3.9,11.65);
  m.box(4.335,-.355,22.45,12.61,8.5,11.65,0xe1d8c7);
  m.rect(4.335,-.355,22.45,12.61,11.65,8.44);
  m.frame(cx,5.95,0,()=>{
    slab(m,0,2.23,15.8,4.46,.12,.6,granite,sill);
    steps(m,0,4.46,15.8,.12,3,.16,.39);
    if(m.near)for(const side of [-1,1]){
      m.box(side*7.47,2.64,.46,5.31,.57,.84,0xb2a693);
      m.rect(side*7.47,2.64,.46,5.31,.84);
    }
    for(let j=-2;j<=2;j++){
      if(abs(j)<2)hallDoor(m,2.79*j,.07,.60,2.34);
      else front(m,2.79*j,.077,2.09,.61,3.52,W,hallPane);
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*2.8;
      m.box(x,3.02,.46,.54,.59,3.93,0xe9e4d8);
      m.rect(x,3.02,.66,.76,3.97);
      if(!m.near)continue;
      m.box(x,3.02,.66,.77,.59,1.04,0xb3a998);
      m.box(x,3.02,.72,.83,.59,.72,0x8a857d);
      m.box(x,3.02,.64,.77,3.63,3.89,chalk);
      m.box(x,3.02,.78,.91,3.87,3.99,granite);
      front(m,x,3.32,.13,1.05,3.59,0xb6b7ab);
      m.box(x,.012,.39,.43,.63,3.97,0xe2d6bf);
      m.box(x,2.03,.34,3.83,3.72,3.98,0xb2aa9b);
    }
    m.box(0,2.06,15.81,4.28,3.93,4.31,0xd6cfbb,0,1,1,slate);
    overhead(m,0,2.06,15.82,4.48,4.38,3.72);
    front(m,0,4.236,15.78,3.97,4.24,0x718687,slats);
    if(m.near){
      m.box(0,4.18,15.81,.22,4.21,4.37,sill);
      m.box(0,4.17,15.81,.14,3.84,3.97,iron);
      for(let k=-2;k<=2;k++){
        m.box(k*2.8,1.89,1.49,.41,3.8,3.93,slate);
        flat(m,k*2.8,1.89,1.28,.29,3.77,W,bulb);
      }
    }
    for(let k=-3;k<=3;k++){
      front(m,k*1.97,.056,1.73,4.66,8.11,k%3===1?0xb2c3cd:W,hallPane);
      if(m.near)m.box(k*1.97-.96,.068,.155,.28,4.38,8.32,chalk);
    }
    if(m.near)m.box(6.94,.068,.155,.28,4.38,8.32,chalk);
    for(let k=0;k<2;k++)m.box(0,.06,15.82,.41,k?8.09:4.36,k?8.38:4.66,sill);
    for(const i of [-1,1]){
      m.box(i*7.42,.08,.69,.45,4.41,11.51,0xf0ead8);
      m.box(i*8.77,.05,1.54,.24,8.53,11.45,0xd6ccb8);
      if(m.near)front(m,i*8.77,.2,.99,8.87,11.15,0x8d9893,slats);
      m.box(i*5.24,.04,2.94,.21,8.46,11.44,0xbbb3a1);
      front(m,i*5.23,.18,2.68,8.83,10.84,W,highPane);
    }
    m.box(0,.15,7.3,.41,8.56,11.2,0xbbaa8b);
    front(m,0,.39,7.04,8.68,11.06,W,label);
    if(m.near){
      m.box(0,.37,7.52,.64,11.2,11.36,0x8d897c);
      m.box(0,.3,7.45,.45,8.4,8.56,sill);
      for(const sign of [-1,1]){
        m.box(sign*3.7,.17,.17,.61,8.46,11.27,chalk);
        m.box(sign*7.5,1.22,.075,.075,.66,1.67,iron);
        m.beam([sign*7.5,1.67,1.19],[sign*7.5,1.67,4.5],.074,iron);
        m.beam([sign*7.5,1.67,4.5],[sign*7.5,1.21,5.64],.074,iron);
        m.beam([sign*7.5,.26,5.61],[sign*7.5,1.21,5.61],.074,iron);
      }
    }
  });
  m.frame(4.335,-10.3,PI,()=>{
    for(let k=-4;k<=4;k++){
      if(abs(k)<=1)hallDoor(m,k*2.29,.07,.3,1.99);
      else front(m,k*2.29,.052,1.65,.92,3.4,W,windowBay[+(k%3===0)]);
      front(m,k*2.29,.052,1.72,4.46,7.97,W,hallPane);
      if(m.near)m.box(k*2.29-1.03,.03,.17,.31,.28,8.26,sill);
    }
    for(const side of [-1,1])front(m,side*5.3,.043,6.7,8.85,10.53,W,highPane);
    m.box(0,.096,2.8,.25,8.34,11.22,0xc4b08a);
    front(m,0,.26,2.49,8.53,11.02,W,clock);
    eave(m,0,-.065,22.53,8.24);
    m.box(0,.86,22.52,1.84,3.57,3.76,0xb6b2a9);
    overhead(m,0,.86,22.61,1.92,3.83,3.24);
    if(m.near)for(const k of [-4,-2,0,2,4])m.beam([k*2.21,2.78,.03],[k*2.21,3.67,1.65],.129,iron);
  });
  for(const side of [-1,1]){
    m.frame(side<0?-6.89:15.56,-2.175,-PI*side/2,()=>{
      for(let i=-1;i<=1;i++)front(m,i*4.91,.073,4.41,9.14,10.76,W,highPane);
    });
  }
  m.box(4.335,-2.175,22.9,16.65,11.48,11.71,0xb2a89b);
  m.box(4.335,-2.175,23.3,17.03,11.68,11.99,sill);
  hipped(m,4.335,-2.175,23.5,17.17,11.99,1.44,0xdedcce,3.82);
}

// The camera traces the vertical edges of collision boxes. Short strips
// under a broad overhang let the camera detect the soffit from inside too.
function overhead(m,x,z,w,d,top,underside) {
  const low=underside-.6,n=Math.ceil(w/.99),q=Math.ceil(d/.99);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,top,low);
  for(let i=0;i<q;i++)m.rect(x,z+d*((i+.5)/q-.5),w,d/q,top,low);
}
// A few parked utility bicycles, with triangular frames, a parcel carrier
// and a kickstand. They are independent of the street traffic.
function bicycle(m,x,z,angle,c) {
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    const bar=(u,y,v,t,w,colour)=>m.beam([u,y,0],[v,t,0],w,colour);
    for(const hub of [-.53,.53]){
      const p=(k,r)=>[hub+r*cos(k*TAU/14),.47+r*sin(k*TAU/14),0];
      for(let k=0;k<14;k++){
        const a=p(k,.36),b=p(k+1,.36),d=p(k,.313),e=p(k+1,.313);
        m.face(a,b,e,d,0x2c3233);
        m.face([a[0],a[1],-.022],[b[0],b[1],-.022],[b[0],b[1],.022],[a[0],a[1],.022],0x303636);
        if(k%3===0)m.beam([hub,.47,0],d,.025,0x999e9b,3);
      }
      m.beam([hub,.47,-.074],[hub,.47,.074],.061,iron);
    }
    bar(-.53,.47,-.08,.44,.06,iron);
    bar(-.53,.47,-.22,.9,.04,c);
    bar(-.08,.44,-.22,.98,.051,c);
    bar(-.08,.44,.42,.85,.06,c);
    bar(-.19,.83,.42,.86,.045,c);
    bar(.53,.47,.37,1.06,.051,c);
    m.beam([.37,1.06,-.28],[.37,1.06,.28],.042,iron);
    m.box(-.214,0,.24,.16,.936,1.01,0x342f2b);
    for(const sign of [-1,1]){
      m.beam([-.53,.47,0],[-.65,.85,sign*.1],.031,iron,3);
      m.beam([-.76,.85,sign*.1],[-.28,.85,sign*.1],.032,iron,3);
    }
    m.beam([-.19,.46,0],[-.31,.12,.23],.04,iron,3);
    m.rect(0,0,1.59,.48,1.09);
  });
}
function waitingRoom(m,x,z,w,d,h,colour) {
  const a=w-2.2,b=d-2.45;
  m.box(x,z,a,b,-.32,h-.86,colour);
  m.rect(x,z,a,b,h-.85);
  m.box(x,z,a+.09,b+.09,-.21,.55,slate);
  m.box(x,z,w,d,h-1.04,h-.83,sill);
  m.rect(x,z,w+.29,d+.29,h-.73,h-1.86);
  if(w>d)m.frame(x,z,0,()=>hipped(m,0,0,w,d,h-.83,.75,0xd3d8cd,d*.27));
  else m.frame(x,z,PI/2,()=>hipped(m,0,0,d,w,h-.83,.75,0xd3d8cd,w*.22));
  for(let i=0;i<4;i++){
    const side=i%2?a:b,length=i%2?b:a,n=max(3,round(length/3.13));
    const angle=i*PI/2;
    m.frame(x-sin(angle)*side/2,z+cos(angle)*side/2,angle,()=>{
      if(!m.near){
        front(m,0,.064,length-.3,1.01,h-1.48,0x6a8487,slats);
        return;
      }
      for(let j=0;j<n;j++){
        const bay=length/n,u=bay*(j-(n-1)/2);
        if(j%5===2){
          front(m,u,.038,bay*.71,.2,min(3.01,h-1.5),W,doubleDoor);
          slab(m,u,.25,bay*.78,.52,.08,.22,stone);
        }else front(m,u,.046,bay*.83,.88,h-1.47,W,j%3===1?shutter:windowBay[+(j%4===0)]);
        if(j%2===0){
          m.box(u,.83,.18,.18,.08,h-1.01,chalk);
          m.rect(u,.83,.2,.2,h-1.01);
          m.box(u,.83,.28,.28,.08,.51,iron);
        }
      }
      front(m,0,1.252,length+1.83,h-1.06,h-.84,joinery);
      front(m,0,.068,length,h-1.43,h-1.18,0xa39b88,slats);
    });
  }
}
function kiosk(m,x,z,w,d,i) {
  m.frame(x,z,-PI/2,()=>{
    const h=2.93+(i%3)*.11;
    m.box(0,0,w,d,-.3,h,i%2?0xd5d9c7:0xebdac5);
    m.rect(0,0,w,d,h+.17);
    m.box(0,0,w+.22,d+.24,h,h+.17,i%2?warm:joinery);
    const n=max(1,round(w/2.43)),bay=(w-.6)/n;
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*bay;
      front(m,u,d/2+.046,bay-.23,.92,2.29,W,(i+j)%3?highPane:shutter);
    }
    if(!m.near)return;
    m.box(0,d/2+.1,w-.3,.38,.84,.94,slate);
    m.box(0,d/2+.2,w,.67,2.42,2.61,0x8b9b93);
    front(m,0,d/2+.56,w-.06,2.39,2.59,i%2?0xc7844c:0x506e78);
    m.frame(w*.2,-d/2,PI,()=>front(m,0,.06,1.24,.13,2.36,W,doubleDoor));
  });
}
// The nearby Hanggu district shelters use an open, shallow butterfly
// canopy edged in ochre, with a line of seats down its centre.
function shelter(m) {
  m.frame(37.82,45.73,-.069,()=>{
    const h=2.89;
    for(const side of [-1,1]){
      const v=side*1.62;
      m.face([-6.47,h,0],[6.47,h,0],[6.47,h+.24,v],[-6.47,h+.24,v],0xe1dccf);
      m.face([-6.47,h-.14,0],[6.47,h-.14,0],[6.47,h+.1,v],[-6.47,h+.1,v],0xada399);
      front(m,0,v,12.94,h+.09,h+.25,0xce8631);
      if(m.near)for(const i of [-1,1])m.beam([i*6.46,h-.07,0],[i*6.46,h+.16,v],.17,0xb88852);
    }
    overhead(m,0,0,13.11,3.34,3.19,2.71);
    for(const x of [-5.89,-2.08,2.08,5.89]){
      m.box(x,0,.14,.16,.09,h,0xc88939);
      m.rect(x,0,.18,.2,h);
      if(m.near){
        for(const s of [-1,1])m.beam([x,h-.71,0],[x,h-.001,1.12*s],.08,0xb0742b);
        m.box(x,0,.23,.26,.1,.46,slate);
      }
    }
    for(const x of [-3.97,0,3.97]){
      m.box(x,0,2.92,.71,.49,.63,0xd6cfb8);
      m.rect(x,0,2.93,.72,.64);
      if(m.near)for(const s of [-1,1])m.box(x+s*.96,0,.22,.59,.12,.51,stone);
    }
  });
}
function court(m) {
  // Paving follows the inside of the measured road loop. The through
  // street across its western end and the U-turn both remain open.
  paved(m,1.95,13.54,88.1,14.12,.12,0xe4ded3);
  paved(m,-2.17,-11.27,87.94,9.12,.12,0xb9b4a7);
  paved(m,7,32.57,86,10.08,.12,0xd8d2c6);
  paved(m,7.25,46.84,11.7,4.16,.12,0xdfd8c9);
  paved(m,7.25,67.67,21.5,37.5,.12,0xd9d3c9);
  paved(m,-23.09,62.75,26.31,49.89,.12,0xcac3b8);
  paved(m,38.57,61.91,25.84,48.3,.12,0xd1cbbb);
  if(m.near){
    for(const i of [-1,1]) {
      flat(m,1.95,16.11+i*2.13,88.01,.21,.15,0xa7927a);
      flat(m,7,32.57+i*4.14,85.94,.22,.15,0xb1a38a);
      flat(m,7.24+i*3.06,67.66,.19,37.31,.15,0xa99780);
      flat(m,7.24+i*3.47,67.66,.13,37.31,.15,0xb5a185);
    }
    for(let x=-40;x<46;x+=6.38)flat(m,x,16.09,.098,4.04,.146,0xb7aa94);
    for(const x of [-35.5,-13.9,22.42,44.2])pot(m,x,13.08,.12,abs(round(x)));
    for(const x of [-6.2,14.8])pot(m,x,12.37,.12,4);
    for(const x of [-9.43,31.23])bench(m,x,10.64);
    bench(m,-26.2,12.19);bench(m,35.7,11.48);
    for(let i=0;i<4;i++)bicycle(m,-41.63+i*1.03,11.8,.82,i%2?joinery:iron);
  }
  for(const x of [-32.53,-11.64,20.08,41.36])lamp(m,x,19.34,0);
  for(const [j,x] of [-30.6,-12.35,22.5,43.3].entries()){
    const z=29.78;
    m.box(x,z,2.4,2.4,.09,.28,0xd9d5cd);
    m.turf(()=>flat(m,x,z,2.07,2.07,.302,0x83814c));
    tree(m,x,z,j+7,7.78+j*.39,j%2===1);
    m.rect(x,z,2.36,2.36,.32);
  }
  for(const side of [-1,1]){
    const x=7.25+side*7.49;
    m.box(x,69.31,4.09,25.68,.08,.34,0xe5dccc);
    m.rect(x,69.31,4.09,25.68,.35);
    m.turf(()=>flat(m,x,69.31,3.62,25.24,.364,0x858554));
    for(let i=0;i<3;i++)tree(m,x,61.03+i*8.06,side+i+4,8.42+.65*cos(i*4),true);
    for(let i=0;i<6;i++)shrub(m,x-side*.79,58.4+i*4.22,.63,.33,.89,i+2);
    lamp(m,x,84.23,0);
    for(const v of [60.93,68.99,77.05])bench(m,x-side*2.68,v,side*PI/2);
  }
  waitingRoom(m,40.2,68.54,22.4,35.81,5.68,0xc7ccb9);
  waitingRoom(m,-22.14,61.17,22.76,20.76,5.12,0xdbcebc);
  waitingRoom(m,-17.42,79.91,13.48,16.64,4.54,0xcccbb7);
  shelter(m);
  // The row of five detached roadside footprints stands clear of the
  // junction at its eastern end.
  const stalls=[[-47.75,28.77,5.48,3.06],[-47.65,39.02,3.72,2.88],[-47.6,49.05,8.76,2.57],[-47.49,66.89,5.67,3],[-47.76,89.52,9.93,3.44]];
  for(const [i,data] of stalls.entries())kiosk(m,...data,i);
  paved(m,-52.02,58.71,4.4,72.33,.12,0xd3cdbf);
  for(const [k,z] of [31.73,42.15,59.8,75.57,83.07].entries())tree(m,-54.92,z,k+4,7.4+sin(k));
}
export function namphoStation(m) {
  court(m);
  stationHouse(m);
}

// Bays, shop thresholds and flues follow each four-storey frontage
// independently. Face +Z in a block's own frame is the road.
const walls=[0xf1efe9,0xf4f1f1,0xe7e8e1,0xe3e8de,0xe2d7c5,0xd8d7c8,0xd0c9ba,0xe1dece];
const plinths=[0xc59a89,0xc59a89,0xcab9a5,0xd4c8b7,0xbfb39d,0xc7b9a7,0xaaa794,0xb0b3a6];
const roofs=[0x7c7974,0x7c7974,0x6b777c,0x7e7769,0x877f70,0x7e7266,0x868276,0x838a82];
function balcony(m,x,w,y,h,c,i) {
  const z=m.near?-.79:-.018;
  front(m,x,z,w,y,y+h,0xd3b7a8,apartments(i%3,2,2));
  if(m.near){
    for(const j of [-1,1]){
      const a=x+j*w/2;
      m.face([a,y,z],[a,y,0],[a,y+h,0],[a,y+h,z],j>0?0x915e53:0xb17a66);
    }
    m.face([x-w/2,y+h,0],[x+w/2,y+h,0],[x+w/2,y+h,z],[x-w/2,y+h,z],0x806a5b);
    m.box(x,-.392,w,.812,y,y+.112,0xb0a28d);
    m.box(x,-.042,w,.155,y+.11,y+.96,c);
    m.box(x,-.038,w+.06,.22,y+.96,y+1.033,tint(c,.9));
    if(i%9===2){
      m.box(x+w*.22,-.27,.54,.23,y+.97,y+1.19,0x91644a);
      m.foliage(()=>crown(m,x+w*.22,-.28,.23,y+1.18,.25,i,0x50724b,5));
    }
  }else front(m,x,.019,w,y,y+1,c);
}
function shutteredShop(m,x,w,y,c) {
  front(m,x,.055,w-.15,.41,y-.42,W,shutter);
  m.box(x,.13,w,.33,y-.58,y-.23,c);
  m.box(x,.09,w,.28,.11,.42,granite);
  m.rect(x,.11,w,.3,.43);
}
function shop(m,x,bay,seed,isDoor,style) {
  const z=m.near&&isDoor?-.35:0;
  const y=isDoor?.17:.25,background=style===1?0x9aafae:style===2?0xdfc1b9:0xe2dccc;
  const frame=style===1?0x50767d:style===2?0x9c5242:0x7f857f;
  front(m,x,z,bay,y,3.64,background,apartments(isDoor?1:seed%3===1?2:0,3));
  if(!m.near)return;
  if(isDoor){
    for(const side of [-1,1]){
      const u=x+side*(bay/2-.045);
      m.box(u,-.17,.17,.57,.11,3.61,sill);
    }
    slab(m,x,.082,bay-.25,.97,.12,.25,granite,chalk);
    m.box(x,.24,bay+.14,.96,3.15,3.34,frame);
    m.rect(x,.24,bay+.24,1.14,3.41,2.67);
    front(m,x,.73,bay+.1,3.09,3.36,frame);
    // Narrow paired glazing bars and handles below the transom.
    m.box(x,z+.044,.087,.122,.27,2.89,slate);
    m.box(x,0,1.22,.23,3,3.12,0xa69577);
    flat(m,x,.24,1.14,.17,3.081,0xe3d7bd,bulb);
  }else{
    m.box(x,.023,bay+.02,.15,.12,.56,frame);
    m.box(x,.011,bay+.03,.11,3.4,3.64,frame);
    m.box(x-bay*.464,.01,.1,.129,.52,3.56,0xefe7d6);
  }
}
function blockFront(m,w,n,h,seed,c) {
  const bay=w/n,R=(h-3.64)/3;
  const retail=seed<=2,open=seed<=3||seed===5;
  if(!m.near){
    for(let k=0;k<n;k+=4){
      const t=min(4,n-k),u=bay*(k+t*.5-n/2);
      front(m,u,0,t*bay,.15,3.64,plinths[seed],apartments(0,retail?3:1,t,1));
    }
  }else{
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*bay;
      if(retail&&(seed===0||j%13<9)){
        if(j%14===7)shutteredShop(m,x,bay,3.64,0x7a786e);
        else shop(m,x,bay,j+seed,j%5===2,seed===2?1:2);
      }else{
        const doorway=(j+seed)%7===3;
        if(doorway){
          front(m,x,-.058,bay,.1,3.65,plinths[seed]);
          front(m,x,.008,1.66,.27,2.98,W,doubleDoor);
          m.box(x,.33,2.33,.96,2.99,3.23,c);
          m.rect(x,.33,2.49,1.09,3.26,2.44);
          slab(m,x,.25,2.01,.51,.12,.28,granite);
        }else front(m,x,0,bay,.1,3.64,plinths[seed],apartments(3,3));
      }
    }
  }
  let j=0;
  while(j<n){
    const cut=open&&j%6===2&&j+2<n;
    const count=cut?2:min(open?j%6===0?2:4:4,n-j);
    const x=(j+count/2-n/2)*bay;
    if(cut){
      for(let k=0;k<3;k++)balcony(m,x,count*bay,3.64+k*R,R,c,j+k+seed);
    }else{
      // One surface spans a row of windows. The varied panes and streaks
      // come from the hand-drawn atlas, including in the distant shape.
      const origin=count<4?(j+seed)%(5-count):0;
      front(m,x,0,count*bay,3.64,3.64+R*2,c,apartments(origin,0,count,2));
      front(m,x,0,count*bay,3.64+R*2,h,c,apartments(origin,(seed+j)%2,count));
      if(m.near){
        for(let l=0;l<count;l++){
          const u=x+(l-(count-1)*.5)*bay;
          for(let k=0;k<3;k++){
            const y=3.64+R*(k+.208);
            const a=bay*.345;
            m.face([u-a,y,.134],[u+a,y,.134],[u+a,y+.042,0],[u-a,y+.042,0],sill);
            front(m,u,.134,a*2,y-.08,y,tint(c,.86));
          }
        }
      }
    }
    j+=count;
  }
  if(!m.near)return;
  m.box(0,-.474,w,1.04,-.24,.173,0x948d80);
  m.box(0,-.39,w,.98,3.55,3.71,tint(c,.95));
  for(const d of [1,-1]){
    const u=(w/2-.245)*d;
    m.box(u,.038,.126,.13,.39,h-.07,0x958f83);
    m.box(u,.034,.23,.18,3.56,3.67,0x777e79);
    m.box(u,.034,.23,.18,h*.68,h*.68+.13,0x777e79);
    m.box(u,.076,.13,.24,.39,.52,0x8c887d);
  }
}
function shutteredEntrance(m,x,z,side,w,k) {
  m.frame(x,z,side,()=>{
    front(m,0,.08,w,.18,3.27,0xdbd9d1);
    front(m,0,.14,1.73,.23,2.87,W,doubleDoor);
    if(!m.near)return;
    m.box(0,.27,w,.68,2.91,3.16,k%2?slate:0x8e7360);
    slab(m,0,.3,w-.44,.65,.08,.24,stone);
  });
}
function rearWindows(m,w,h,n,c,skipBase=false) {
  for(let i=0;i<n;i+=4){
    const d=min(n-i,4),u=(i+d/2-n/2)*w/n;
    if(!skipBase)front(m,u,.048,d*w/n,.42,3.64,c,apartments(0,1,d));
    const second=3.64+(h-3.64)/3;
    front(m,u,.048,d*w/n,3.64,second,c,apartments(0,1,d));
    front(m,u,.048,d*w/n,second,h,c,apartments(0,0,d,2));
  }
}
function tenement(m,x0,z0,x1,z1,d,side,seed,n,blankLeft=false,blankRight=false) {
  const w=Math.hypot(x1-x0,z1-z0);
  const rotation=-side*PI/2-Math.atan2(x1-x0,z1-z0);
  const h=13.05+[.11,.11,.03,.29,.26,.19,.16,.17][seed];
  m.frame((x1+x0)/2,(z1+z0)/2,rotation,()=>{
    const c=walls[seed];
    m.box(0,-(d+.84)/2,w,d-.84,-.8,h,c);
    m.rect(0,-d/2+.111,w,d+.344,h+.53);
    blockFront(m,w,n,h,seed,c);
    m.frame(0,-d,PI,()=>{
      rearWindows(m,w,h,n,c);
      if(m.near&&side>0&&seed>0)for(let j=1;j<n-5;j+=9){
        shutteredEntrance(m,(j+1-n/2)*w/n,0,0,2.75,seed+j);
      }
    });
    for(const j of [-1,1]){
      m.frame(j*w/2,-d/2,-j*PI/2,()=>{
        front(m,-j*(d-.84)/2,0,.84,-.4,h,c);
        if(j<0?blankLeft:blankRight)return;
        rearWindows(m,d-1.63,h,3,tint(c,.95));
        if(m.near){
          const post=-j*(d*.5-.56);
          m.box(post,.095,.065,.087,.88,h-.19,iron);
          m.rect(post,.10,.15,.21,h-.18,.83);
          m.box(post,.092,.67,.17,1.53,2.29,0xabaca4);
          m.rect(post,.106,.76,.27,2.3,1.32);
          front(m,post,.192,.5,1.72,2.07,W,grille);
        }
      });
    }
    const extra=(blankLeft||blankRight)?.11:.37;
    m.box(0,-d/2,w+extra,d+.45,h-.1,h+.15,sill);
    m.box(0,-d/2,w+extra,d+.61,h+.13,h+.27,0x777365);
    hipped(m,0,-d/2,w+extra,d+.73,h+.27,1.28,roofs[seed],min(w*.22,d*.35));
    if(!m.near)return;
    for(let i=0;i<max(1,round(w/6));i++){
      const p=w*((i+.5)/round(w/6)-.5),u=-d*.403+.43*cos(i*7);
      const height=15.12+.24*sin(seed+i);
      m.box(p,u,.81,.64,h+.72,height,0xe5d6bd);
      m.box(p,u,.9,.79,height,height+.12,brown);
      m.box(p,u,.58,.43,height+.12,height+.265,iron);
    }
    for(let i=0;i<round(w/27);i++){
      const p=w*((i+.49)/round(w/27)-.47);
      m.box(p,-d*.61,.07,.08,h+1.18,16.16,iron);
      m.box(p,-d*.61,.84,.058,16.09,16.2,iron);
    }
  });
}
function yardWing(m,x0,x1,z0,z1,seed) {
  const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
  const h=13.16,c=walls[seed];
  m.box(x,z,w,d,-.83,h,c);
  m.rect(x,z,w,d,h+.24);
  for(const side of [-1,1])m.frame(x,z+side*d/2,side>0?0:PI,()=>{
    rearWindows(m,w-.28,h,round(w/2.9),c);
  });
  m.frame(x+w/2,z,-PI/2,()=>rearWindows(m,d-.62,h,3,c));
  m.box(x,z,w+.22,d+.38,h-.12,h+.14,sill);
  hipped(m,x,z,w+.18,d+.43,h+.14,1.3,roofs[seed],d*.26);
  if(m.near)for(let j=2.27;j<w;j+=6.5){
    m.box(x0+j,z,.78,.65,h+1,15.42,0xcbbcaa);
    m.box(x0+j,z,.89,.71,15.41,15.53,slate);
  }
}
function terraces(m) {
  // North side. The first two footprints meet at the setback and the
  // two openings beyond them are both left as through alleys.
  tenement(m,-19.51,111.31,-19.57,126.99,12.27,1,0,6,true,false);
  tenement(m,-21.05,127.05,-21.38,172.02,10.81,1,1,18,false,true);
  tenement(m,-24.86,184.77,-25.21,222.23,9.65,1,2,15);
  tenement(m,-21.57,233.93,-21.94,294.38,10.72,1,3,24);
  // South row. The return is inset at the bend to keep the service lane
  // free. Neither side of the divided road is moved to fit the façade.
  tenement(m,31.81,108.96,31.45,172.61,10.31,-1,4,24,false,true);
  tenement(m,35.33,172.74,34.98,232.44,9.68,-1,5,22,true,true);
  tenement(m,31.8,232.56,31.77,293.95,9.41,-1,6,23,true,true);
  yardWing(m,42.15,57.82,109.09,117.68,4);
  yardWing(m,41.28,103.24,284.59,293.98,6);
}

function garden(m,x,w,z0,z1,side,seed) {
  const z=(z0+z1)/2,d=z1-z0;
  m.box(x,z,w,d,-.55,.38,sill);
  m.rect(x,z,w,d,.39);
  m.turf(()=>flat(m,x,z,w-.41,d-.4,.402,0x8b8a50));
  if(m.near){
    for(const q of [-1,1]){
      m.frame(x+q*w*.5,z,-q*PI/2,()=>{
        const n=round(d/2.9);
        for(let i=0;i<n;i++)front(m,(i-(n-1)/2)*d/n,.032,d/n,.015,.36,W,blocks);
      });
      m.frame(x,z+q*d/2,q>0?0:PI,()=>{
        front(m,-w/4,.029,w/2,.023,.35,W,blocks);
        front(m,w/4,.029,w/2,.023,.35,W,blocks);
      });
    }
  }
  const n=max(3,round((d-5.8)/4.8));
  for(let i=0;i<n;i++){
    const v=z0+3.48+i*(d-6.16)/(n-1),k=i+seed;
    if(i%2===1||i===0)shrub(m,x-.81*side,v,1.24,.38,1.05+.17*cos(i),k);
    if(!m.near)continue;
    shrub(m,x+side*(1.21+.43*sin(k)),v+.72,.65,.38,.61+.1*cos(k),k+3);
    if(i%2===1&&i>1) {
      const a=side*1.24;
      m.foliage(()=>crown(m,x+a,v,.63,.41,.52,k,0x93964b,5));
    }
  }
  if(!m.near)return;
  if(seed===0) {
    pot(m,x+side*2.3,z0+.99,.405,4+side);
    for(const i of [-1,1])shrub(m,x+i*1.13,z0+1.16,.41,.39,.47,2+i);
    // Uprights in the district's view of the station boulevard. No
    // banner is attached so that the central walk stays open.
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*1.53;
      m.disc(u,z0+5.76,.12,.38,.68,iron,5);
      m.beam([u,.66,z0+5.76],[u,5.43,z0+5.76],.063,0x867e70);
    }
  }
}
function avenueGardens(m) {
  // Broad centre steps complete the pale kerb in the front view and
  // connect it to the path. The side openings are level with the walk.
  for(const [z,d,h]of [[99.95,.8,.19],[100.81,.92,.37],[101.79,1.04,.22]]){
    slab(m,7.23,z,4.07,d,-.49,h,0xd5cbb9,sill);
    if(m.near)front(m,7.23,z-d/2-.026,4.06,0,h,W,blocks);
  }
  // Leave open crossings at about 195 m and 264 m on the OSM centreline.
  for(const side of [-1,1]) {
    for(const [i,[a,b]]of [[99.55,128.7],[132.54,162.48],[166.57,192.63],[198.04,229.52],[233.2,260.7]].entries()){
      garden(m,7.23+side*5.442,6.8,a,b,side,i);
    }
  }
  for(const [a,b]of [[102.3,192.8],[197.99,260.88]]){
    const d=b-a,z=(a+b)/2;
    paved(m,7.23,z,4.04,d,.1,0xe5d7bf);
    if(m.near)for(const side of [-1,1])flat(m,7.23+side*1.76,z,.155,d,.121,0xb5a184);
  }
  for(const [a,b] of [[128.74,132.5],[162.51,166.54],[229.55,233.17]]){
    for(const side of [-1,1])paved(m,7.23+side*5.44,(a+b)/2,6.79,b-a,.1,0xe3d9c5);
  }
  for(const z of [145,213]){
    const side=z===145?-1:1;
    lamp(m,7.23+side*7.85,z,-side*PI/2);
  }
}
function sidewalkTrees(m,x,start,side,seed) {
  for(let i=0;i<12;i++){
    const z=start+14.69*i;
    if(i===1||i===5||i===10){
      lamp(m,x,z-.25,side*PI/2);
      continue;
    }
    const d=side>0?1.26:1.4;
    if(m.near){
      m.box(x,z,d,d,.119,.195,0xf3eed9);
      m.turf(()=>flat(m,x,z,d-.28,d-.28,.221,0x736846));
    }
    tree(m,x,z,i+seed,8.11+.81*sin(2*i+.14*seed),i%4===2);
  }
}
function curbs(m) {
  paved(m,-15.53,119.06,7.47,25.79,.12,0xe2d5be);
  paved(m,-16.87,212.6,9.71,161.29,.12,0xd5cdbb);
  paved(m,-23.13,203.41,2.81,38.14,.12,0xe3d8c8);
  paved(m,29.02,200.73,4.93,185.09,.12,0xe3dac9);
  paved(m,33.32,202.51,3.68,59.22,.12,0xd9d1bf);
  // Setbacks from the carriageways leave continuous walks along the
  // shops. Paths through the two gaps continue to the older side street.
  for(const z of [178.33,227.92])paved(m,-27.36,z,11.2,4.7,.12,0xd0c6ac);
  if(m.near){
    for(const x of [-12.31,26.89]){
      flat(m,x,200.8,.22,184.16,.142,0xf7ead2);
      for(let k=0;k<19;k++)flat(m,x,111.06+9.74*k,.24,.081,.163,0xaaa69e);
    }
    for(const z of [127.3,169.22,214.51,246.13]){
      bicycle(m,-18.82,z,1.79,z<200?slate:0x525d54);
    }
    for(const [x,z] of [[-23.44,190.42],[-23.44,209.63],[32.72,181.99],[32.72,226.63]]){
      bench(m,x,z,x<0?-PI/2:PI/2);
    }
    for(const z of [181.53,230.88]){
      pot(m,-17.99,z,.12,2);
      pot(m,-14.08,z,.12,1);
    }
  }
  sidewalkTrees(m,-13.74,115.22,-1,5);
  sidewalkTrees(m,27.55,112.61,1,9);
}
export function namphoStreet(m) {
  m.frame(-7,-195,0,()=>{
    terraces(m);
    curbs(m);
    avenueGardens(m);
  });
}

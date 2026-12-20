// The mapped art gallery anchors the east end. The photographed shopfronts
// continue past the gallery and turn towards Pohang Plaza on a shallow bend.
import {TEX, PI, DEG, cos, sin, tint} from './model-kit.mjs';

const mint=0x8ed2b0, jade=0x68b597, sea=0x6ec4b9, ice=0xb0e5c7, dark=0x356862,
  ivory=0xe0e6d6, trim=0xe4eee6, putty=0xb6c9ba, iron=0x485a5f, bronze=0xa87e4e,
  foot=0x789893, grout=0x666f68, cap=0x9da9a6, slate=0x798989;
const art=TEX.ivy, sash=TEX.arch, cast=TEX.dorm;
const corner=132.245*DEG, frontage=83.74*DEG;
const X=-83.58, Z=-4.54, span=13.2;
const bx=X+span*cos(corner), bz=Z+span*sin(corner);
const mitreA=8.64*Math.tan((PI-corner)/2), mitreB=6.04*Math.tan((corner-frontage)/2);
const side=58.18;
const rise=x=>.16+1.84*Math.max(0,Math.min(1,(x+78)/72));
const patch=(x,y,w,h)=>{
  const l=x/256, r=(x+w)/256, t=1-y/256, b=1-(y+h)/256;
  return [[l,b],[r,b],[r,t],[l,t]];
};
const poster=k=>k<6?patch(3+84*(k%3),3+53*Math.floor(k/3),80,49):
  patch(3+63*((k-6)%4),109+72*Math.floor((k-6)/4),59,68);
const pane=k=>patch(3+84*(k%3),3+126*Math.floor(k/3),80,122);
const flags=patch(3,3,123,120), facets=patch(130,3,25,119);
const wreath=patch(159,3,92,47), spray=patch(159,55,92,57);
const fret=patch(3,130,122,43), vent=patch(3,179,122,72);
const petal=patch(130,130,59,119), ring=patch(192,130,58,60), grain=patch(192,194,58,56);

// All facade frames look along their positive Z axis. The backs of reliefs
// meet a solid wall. Omit the concealed return to keep distant data small.
function tools(m) {
  function face(x,z,w,y,t,col,slot=0,uv) {
    const a=x-w/2,b=x+w/2;
    m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],col,slot,uv);
  }
  function capstone(x,z,w,d,y,col,slot=0,uv) {
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    m.face([a,y,e],[b,y,e],[b,y,c],[a,y,c],col,slot,uv);
  }
  function castBlock(x,z,d,w,y,t,col,mode=3) {
    const a=x-w/2,b=x+w/2,e=z+d;
    face(x,e,w,y,t,col);
    m.face([a,y,z],[a,y,e],[a,t,e],[a,t,z],tint(col,.86));
    m.face([b,y,e],[b,y,z],[b,t,z],[b,t,e],tint(col,.93));
    if(mode&1)capstone(x,z+d/2,w,d,t,tint(col,1.03));
    if(mode&2)capstone(x,z+d/2,w,-d,y,tint(col,.67));
  }
  function volume(a,b,c,d,t,col,left,right) {
    const side=(p,q,y,r,col)=>m.face([p[0],y,p[1]],[q[0],y,q[1]],
      [q[0],r,q[1]],[p[0],r,p[1]],col);
    side(a,b,-.86,t,col);
    side(c,d,-.86,t,tint(col,.91));
    if(left<t)side(d,a,left,t,tint(col,.95));
    if(right<t)side(b,c,right,t,tint(col,.87));
    m.face(...[a,b,c,d].map(([x,z])=>[x,t,z]),cap);
    m.block([a,d,c,b],t);
    // A shallow collision strip follows the projecting reveals. Otherwise
    // the chase camera can settle between a sash and its masonry backing.
    if(m.near)m.rect((a[0]+b[0])/2,.154,b[0]-a[0],.572,t+.12);
  }
  function tree(x,z,y,size,seed) {
    const P=(u,v,w)=>[x+u*size,y+v*size,z+w*size];
    const b=P(0,.04,0),tip=P(.03,1.58,-.04);
    m.beam(b,tip,.105*size,0x79644e,m.near?5:4);
    const offset=seed*1.45;
    if(m.near)for(let i=0;i<5;i++){
      const a=i*2.40+offset,c=cos(a),s=sin(a);
      const mid=P(.29*c,1.72+.036*i,.27*s),end=P(.63*c,2.12+.074*i,.59*s);
      m.beam(P(.02,1.18+.076*i,-.02),mid,.061*size,0x72624d);
      m.beam(mid,end,.043,0x695e4b);
      const v=P(.44*cos(a+.66),2.05+i*.117,.48*sin(a+.66));
      m.beam(mid,v,.038,0x655542);
      m.tri(end,P(.82*c,2.34+.085*i,.78*s),[end[0]+.035,end[1],end[2]+.031],0x776757);
      m.tri(v,P(.33*cos(a+.96),2.39+.094*i,.54*sin(a+.96)),[v[0]+.03,v[1],v[2]+.032],0x746354);
    }
    const count=m.near?9:5;
    m.foliage(()=>{
      const line=(r,v,phase)=>Array.from({length:count},(_,i)=>{
        const a=i*2*PI/count+offset+phase,k=r*(1+.087*sin(i*8.8+seed));
        return P(k*cos(a),v+.058*sin(4.43*i+seed),.93*k*sin(a));
      });
      const bands=m.near?[line(.86,1.68,.24),line(1.01,2.00,0),line(.81,2.66,.21),line(.48,2.96,0)]:
        [line(.96,1.74,.24),line(.8,2.64,0)];
      for(let i=0;i<count;i++){
        const j=(i+1)%count, r=bands.at(-1);
        m.tri(P(0,1.49,0),bands[0][i],bands[0][j],0x355333);
        for(let k=1;k<bands.length;k++){
          const v=bands[k-1],w=bands[k];
          const hue=tint(k>1?0x608440:0x4b713b,.85+.16*sin(offset+2.1*i+1.6*k));
          m.tri(v[j],v[i],w[i],hue);
          m.tri(w[i],w[j],v[j],tint(hue,1.11));
        }
        m.tri(r[j],r[i],P(0,3.11,.02),tint(0x759347,.93+.08*cos(i*8+offset)));
        if(m.near) {
          // Short drooping sprays soften the sheared crowns. Keep their
          // woody scaffold separate so no suspended greenery survives snow.
          const t=i*2*PI/count+offset+.21;
          const a=t+.255,b=t-.211;
          const tuft=(u,r,h)=>P(r*cos(u),h,r*.93*sin(u));
          const v=tuft(t,1.167,1.916+.093*cos(t*4.73));
          const e=tuft(a,.918,1.328+.196*sin(i*1.88+seed));
          const q=tuft(b,.958,1.419+.117*cos(i*2.69));
          m.tri(bands[2][i],v,bands[2][j],tint(0x668640,.89+.16*cos(seed+t*1.7)));
          m.tri(bands[1][i],q,v,0x3f602e);
          m.tri(bands[1][j],v,e,0x517437);
          m.tri(bands[0][i],e,q,0x365530);
          m.tri(v,q,e,tint(0x476637,.88+.14*sin(i*8.33)));
        }
      }
    });
  }
  return {face,capstone,castBlock,volume,tree};
}

// A level corner and a gentle rise along the main road. Short horizontal
// collision strips follow the continuous slope within four centimetres.
function paving(m,{capstone}) {
  function slab(x1,x2,z1,z2,y,t=y) {
    const a=[x1,y,z2],b=[x2,t,z2],c=[x2,t,z1],d=[x1,y,z1];
    const down=p=>[p[0],-.64,p[2]];
    const cols=m.near?Math.ceil((x2-x1)/4):1,rows=m.near?Math.ceil((z2-z1)/4):1;
    const p=(i,j)=>[x1+(x2-x1)*i/cols,y+(t-y)*i/cols,z2-(z2-z1)*j/rows];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),0xffffff,cast,flags);
    }
    if(x2!==-6) {
      const end=x2===-78?[x2,t,-4.12]:c;
      m.face(down(b),down(end),end,b,grout);
    }
    if(x1!==-78&&x1!==-6)m.face(down(d),down(a),a,d,grout);
    if(z1===-11.8)m.face(down(c),down(d),d,c,grout);
    if(z2===65.6)m.face(down(a),down(b),b,a,grout);
    const count=Math.max(1,Math.round(Math.abs(t-y)/.07667));
    for(let n=0;n<count;n++)m.tread(x1+(n+.5)*(x2-x1)/count,(z1+z2)/2,
      (x2-x1)/count,z2-z1,y+(t-y)*(n+.5)/count);
  }
  slab(-103.48,-78,-11.8,8.2,.16);
  slab(-78,-6,-11.8,-4.12,.16,2);
  slab(-6,25.7,-11.8,-4.12,2);
  slab(-103.48,-85.6,8.2,24.52,.16);
  slab(-102.28,-84.02,24.52,44,.16);
  slab(-99.53,-81.96,44,65.6,.16);
  if(!m.near)return;
  for(const [x,z,w,d,t]of [[-100.08,15.4,.78,.51,.188],[-93.2,47.4,.63,.7,.19],
    [-72.02,-10.08,.56,.65,rise(-72.02)+.038],[14.04,-9.76,.7,.46,2.036]]) {
    capstone(x,z,w,d,t,0xd8cec0,cast,vent);
  }
}

export function chongjinGallery(m) {
  const h=tools(m);
  paving(m,h);
  m.frame(0,Z,PI,()=>{
    gallery(m,h);
    northRow(m,h);
  });
  m.frame(X,Z,corner,()=>cornerFront(m,h));
  m.frame(bx,bz,frontage,()=>westWing(m,h));
  streetShow(m,h);
  saplings(m,h);
  roofAndYard(m,h);
  if(m.near){
    cycle(m,-81.472,-5.442,.16,.071,0x384647,false);
    cycle(m,-78.855,-5.289,.16,-.174,0x406863,true);
    kerbs(m,h);
  }
}

// The broad openings have transoms and a raised sill. The backing is
// opaque even in front of a painted work behind the glazing.
function windowBay(m,h,x,w,y,t,kind,detail=false) {
  const {face,castBlock:rim}=h;
  const door=kind===2||kind===4;
  if(!m.near) {
    face(x,.08,w,y,t,0xffffff,sash,pane(kind));
    return;
  }
  face(x,.065,w,y,t,0xffffff,sash,pane(kind));
  const v=w*.5;
  const l=x-v,r=x+v;
  for(const a of [l-.075,r+.075])rim(a,-.04,.24,.15,y-.065,t+.046,trim,0);
  rim(x,-.04,.245,w+.30,t+.046,t+.15,putty,1);
  if(!door)rim(x,-.04,.35,w+.44,y-.22,y-.066,ivory);
  const cross=t-(t-y)*.25;
  rim(x,.052,.155,w-.04,cross-.07,cross+.07,trim,0);
  if(!detail&&!door)return;
  rim(x,.056,.104,.064,y+.06,cross-.08,0xd1d9c9,0);
  if(!door)return;
  for(const a of [-1,1]){
    const X=x+a*.108;
    for(const dy of [.88,1.32])m.beam([X,y+dy,.105],[X,y+dy,.284],.038,bronze);
    m.beam([X,y+.84,.286],[X,y+1.36,.286],.046,0xd3b279,5);
  }
}
function pilaster(m,h,x,w,y,t,z,colour,pattern=0) {
  const {face,castBlock:rim}=h;
  if(m.near||z>.43) {
    rim(x,-.047,z+.047,w,y,t,colour,1);
    if(m.near&&z>=.245)m.rect(x,z/2,w+.02,z+.04,t);
  } else face(x,.12,w,y,t,colour);
  if(!pattern||!m.near)return;
  const w0=w-.076;
  if(pattern===1) {
    rim(x,z-.025,.11,w+.08,t-1.24,t-.67,ice);
    face(x,z+.128,w-.04,t-1.195,t-.698,0xe8ffdf,cast,ring);
  }
  if(pattern===2) {
    face(x,z+.036,w0,y+.12,t-.08,0xefeee3,cast,facets);
    for(const k of [-1,1])rim(x+k*(w/2-.067),z-.032,.105,.061,y+.14,t-.08,ice);
  }
  if(pattern===3) {
    rim(x,-.08,z+.36,w+.23,y-.08,y+.25,foot,1);
    face(x,z+.033,w0,y+.28,t-.17,0xfffbe5,cast,facets);
  }
}

// Half-circle in a plaster reveal. Both the soffit and the outer return
// derive from the same section so the narrow edge still reads up close.
function arch(m,x,y,z,r,width,d,colour,steps=14) {
  const v=(i,w,b)=>[x+(r+w)*cos(i*PI/steps),y+(r+w)*sin(i*PI/steps),z+b];
  for(let i=0;i<steps;i++){
    const a=v(i,width,d),b=v(i+1,width,d),c=v(i+1,0,d),e=v(i,0,d);
    m.face(a,b,c,e,tint(colour,1-.024*(i%2)));
    if(m.near){
      m.face(v(i,width,0),v(i+1,width,0),b,a,tint(colour,1.02));
      m.face(e,c,v(i+1,0,0),v(i,0,0),tint(colour,.73));
    }
  }
}
function shoulder(m,h,start,w,t,level) {
  const {castBlock:rim,face}=h;
  const mid=start+w/2;
  const y=level+.98;
  const bay=(w-.78)/2;
  if(m.near){
    rim(mid,-.06,.34,w-.42,t-1.73,t-.02,mint);
    rim(mid,.245,.095,w-.53,t-1.82,t-1.67,jade);
    const n=Math.round(w/.91);
    for(let i=0;i<n;i++)face(start+.29+(i+.5)*(w-.58)/n,.326,(w-.58)/n-.035,
      t-.91,t-.095,0xffffff,cast,fret);
    rim(mid,.272,.141,w-.47,t-.998,t-.931,ice);
  } else face(mid,.14,w-.4,t-1.08,t-.056,0xffffff,cast,fret);
  for(let k=0;k<2;k++)windowBay(m,h,mid+(k-.5)*bay,bay-.564,y,t-2.13,k?0:3,true);
  for(const x of [start+.245,start+w-.24])pilaster(m,h,x,.47,-.03,t+.22,.39,mint);
}

// Three high arches and a ribbed leaf crown face the turn of the square.
function cornerFront(m,h) {
  const {volume,face,castBlock:rim}=h;
  volume([0,0],[span,0],[span-mitreB,-6.04],[mitreA,-8.64],6.12,mint,5.94,5.86);
  const mid=span/2;
  if(m.near){
    rim(mid,-.05,.32,span-.53,-.4,.56,foot,1);
    rim(mid,.25,.10,span-.675,.56,.618,putty,1);
  }
  for(let k=-1;k<=1;k++){
    const x=mid+k*3.05;
    if(m.near) {
      // Upper half of the bay is sunken, with a small carved blossom.
      for(let i=0;i<12;i++){
        const at=j=>[x+1.315*cos(j*PI/12),4.20+1.315*sin(j*PI/12),.082];
        m.tri([x,4.20,.082],at(i),at(i+1),0x63ac91);
      }
      face(x,.128,1.85,4.225,5.255,0xf7fff6,cast,spray);
      arch(m,x,4.2,.053,1.318,.217,.286,ice);
      for(const a of [-1,1])rim(x+a*1.427,-.02,.356,.213,.68,4.20,ice,0);
      rim(x,-.046,.281,2.63,3.895,4.197,mint);
    } else arch(m,x,4.20,.048,1.283,.238,.13,ice,7);
    windowBay(m,h,x,2.357,k===0?.34:.87,3.78,k===0?2:1,true);
  }
  for(const dir of [-1,1]){
    const x=mid+dir*5.694;
    for(const sign of [-1,1])pilaster(m,h,x+.442*sign,.385,-.3,6.62,.559,mint);
    pilaster(m,h,x,.515,.27,6.23,.365,jade,2);
  }
  rim(mid,-.04,.492,10.94,5.962,6.165,ice);
  rim(mid,-.03,.17,10.685,6.21,6.737,jade,1);
  if(m.near){
    for(let i=0;i<19;i++){
      const x=mid+(i-9)*.536,step=i<3||i>15?.40:0;
      const t=7.03-step;
      const a=[x-.24,6.213,.22],b=[x+.24,6.213,.22];
      const c=[x+.24,t-.04,.22],d=[x-.24,t-.04,.22],e=[x,6.333,.439];
      const p=[x,t,.416];
      m.face(a,e,p,d,ice,cast,petal);
      m.face(e,b,c,p,0x96cca6,cast,petal);
      m.tri(a,b,e,0x618976);
      m.tri(d,p,c,0xc5e3cf);
      m.face([x-.24,t-.04,.118],[x+.24,t-.04,.118],c,d,putty);
    }
  } else {
    rim(mid,.126,.19,6.92,6.174,7.03,ice,1);
    for(let i=-6;i<=6;i++)face(mid+i*.515,.35,.48,6.21,7.03,mint,cast,petal);
  }
  if(m.near) {
    // Low stone threshold spans the double doors only.
    m.box(mid,.508,2.843,1.048,.108,.34,0xaab0a8);
    m.tread(mid,.508,2.843,1.048,.34);
    face(mid,1.053,2.72,.19,.301,0xa0957d);
  }
}
function lowShops(m,h,begin,w,ground,t,bays,door) {
  const {face,castBlock:rim}=h;
  const mid=begin+w/2;
  if(m.near){
    rim(mid,-.03,.234,w-.12,t-.53,t-.25,jade);
    rim(mid,-.025,.33,w-.16,t-.815,t-.6,ice);
    rim(mid,-.029,.23,w-.08,ground-.42,ground+.186,foot,1);
    for(let i=0;i<2*bays;i++)face(begin+(i+.5)*w/(2*bays),.248,w/(2*bays)-.07,
      t-1.162,t-.814,0xf1efe2,cast,spray);
  }
  for(let i=0;i<bays;i++){
    const x=begin+(i+.5)*w/bays,entry=i===door;
    windowBay(m,h,x,w/bays-.536,ground+(entry?.20:1.13),t-1.387,entry?4:i%2?0:3);
  }
}
function westWing(m,h) {
  const {volume,face,castBlock:rim}=h;
  // Seven regular openings followed by a closed return and lower windows.
  const start=7.08,pitch=3.775,end=start+8*pitch;
  const s=38.54;
  volume([0,0],[s,0],[s,-6.04],[mitreB,-6.04],5.86,mint,6.12,4.82);
  volume([s,0],[side,0],[side,-6.04],[s,-6.04],4.82,sea,5.86,-.86);
  shoulder(m,h,0,5.74,6.14,.16);
  pilaster(m,h,6.519,.61,-.33,6.383,.566,ice);
  if(m.near) {
    rim((start+end)/2,-.04,.2,end-start,5.23,5.55,0x70bb9d);
    rim((start+end)/2,-.025,.31,end-start,5.715,5.832,ice);
    rim((start+end)/2,-.03,.25,end-start,-.42,.44,foot,1);
  }
  for(let i=0;i<=8;i++) {
    const x=start+i*pitch;
    if(i>0)pilaster(m,h,x,.39,-.27,5.998,.405,ice,1);
    if(i===8)continue;
    const u=x+pitch*.5;
    const entry=i===0;
    if(i<7)windowBay(m,h,u,2.56,entry?.22:.922,3.817,entry?2:[0,3,1][i%3]);
    if(m.near){
      rim(u,-.035,.259,3.35,4.221,4.37,mint);
      rim(u,-.025,.39,3.263,4.013,4.20,ice);
      if(i===7)face(u,.067,.825,2.026,2.848,0xffffff,cast,ring);
    }
  }
  if(m.near) {
    rim(37.976,-.065,.417,.78,.61,5.18,mint);
    rim(37.932,-.06,.54,.645,5.26,5.821,ice);
  }
  lowShops(m,h,s+.092,side-s-.261,.16,4.82,6,5);
  for(const x of [s+.19,side-.265])pilaster(m,h,x,.402,-.34,5.12,.328,sea);
  // The end wall has the small diagonal medallion visible from the square.
  m.frame(side,-6.04,-PI/2,()=>{
    face(-3.02,.061,1.26,1.73,2.97,0xffffff,cast,ring);
    if(m.near){
      rim(-3.02,-.034,.297,5.983,3.788,3.98,ice);
      rim(-3.02,-.088,.305,5.811,.04,.47,foot);
      for(const u of [-5.62,-.50])pilaster(m,h,u,.415,-.3,4.978,.27,mint);
    }
  });
}

function portal(m,h) {
  const {castBlock:rim,face}=h;
  const x=39.30,y=1.29;
  // The photograph shows a white arch with nearly vertical lower sides,
  // a floral spandrel and a tall, dark panel to one side.
  rim(41.26,-.14,.586,11.55,1.034,7.614,0x619d96,1);
  rim(41.24,.36,.199,11.832,7.621,7.898,putty,1);
  for(const u of [35.98,42.84,46.55]){
    pilaster(m,h,u,.737,.72,7.82,.752,sea);
  }
  const v=44.72;
  face(v,.537,2.902,1.437,7.25,0x426566);
  if(m.near) {
    for(let j=0;j<10;j++){
      const z=1.64+.545*j;
      rim(v,.499,.095,2.535,z,z+.072,0x76a399);
    }
    for(const i of [-1,1])rim(v+1.389*i,.505,.136,.065,1.465,7.22,ivory,0);
    rim(x,.34,.57,5.58,6.586,7.536,mint);
    for(let i=-3;i<=3;i++)face(x+i*.739,.967,.692,6.662,7.457,0xffffff,cast,petal);
    rim(x,.534,.312,5.827,6.264,6.54,ice);
    for(const dir of [-1,1]) {
      const a=x+dir*2.192;
      face(a,.565,1.275,5.243,6.19,0xffffff,cast,spray);
      rim(a,.487,.22,.552,1.174,5.33,mint,1);
      face(a,.748,.40,1.48,5.21,0xffffff,cast,facets);
    }
  }
  const centre=4.491;
  const n=m.near?18:8;
  for(let i=0;i<n;i++) {
    const q=j=>[x+1.762*cos(j*PI/n),centre+1.762*sin(j*PI/n),.536];
    m.tri([x,centre,.536],q(i),q(i+1),0x32605b);
  }
  face(x,.532,3.52,y,centre+.01,0x335955);
  arch(m,x,centre,.52,1.748,.191,.338,trim,n);
  if(m.near)arch(m,x,centre,.535,1.636,.093,.184,putty,n);
  for(const s of [-1,1]) {
    rim(x+s*1.843,.473,.385,.191,y,centre,trim,0);
    if(m.near)rim(x+s*1.682,.495,.224,.092,y,centre,putty,0);
  }
  m.frame(x,.546,0,()=>windowBay(m,h,0,2.305,y,4.45,4,true));
  if(m.near) {
    m.rect(41.26,.482,11.59,.956,7.87);
    m.box(x,1.225,4.37,1.446,.768,1.283,0xb6baaa);
    m.tread(x,1.225,4.37,1.446,1.283);
  }
}
function northRow(m,h) {
  const {volume,castBlock:rim,face}=h;
  // North-fronting bays in the oblique view of June 2013. The modern
  // pale turquoise palette is an inference along this side of the block.
  volume([24.025,0],[35.42,0],[35.42,-8.64],[23.667,-8.64],7.41,sea,8.27,7.66);
  volume([35.42,0],[47.16,0],[47.16,-8.64],[35.42,-8.64],7.66,sea,7.41,6.50);
  volume([47.16,0],[70.89,0],[70.89,-8.64],[47.16,-8.64],6.50,mint,7.66,5.35);
  volume([70.89,0],[76.12,0],[76.12,-8.64],[70.89,-8.64],5.35,0x6ead9b,6.5,5.94);
  volume([76.12,0],[-X,0],[-X-mitreA,-8.64],[76.12,-8.64],5.94,mint,5.35,6.12);
  for(let i=0;i<6;i++){
    const x=25.112+i*1.864;
    windowBay(m,h,x,1.274,rise(-x)+.625,5.35,i%2?0:1);
  }
  if(m.near){
    rim(29.713,-.034,.273,11.322,5.713,6.28,jade);
    rim(29.729,-.062,.382,11.076,6.252,6.46,ice);
    for(const u of [24.39,27.88,31.6,35.16])pilaster(m,h,u,.323,1.19,7.575,.366,mint);
  }
  portal(m,h);
  const pitch=(70.89-47.16)/8;
  for(let i=0;i<=8;i++){
    const a=47.16+i*pitch,x=a+pitch/2;
    if(i)pilaster(m,h,a,.405,rise(-a)-.27,6.704,.346,ice,1);
    if(i===8)continue;
    const entry=i===3;
    if(entry&&m.near){
      rim(x,-.07,.464,pitch-.61,4.556,6.228,mint);
      face(x,.45,.856,4.91,5.791,0xffffff,cast,ring);
    }
    windowBay(m,h,x,entry?1.828:1.972,rise(-x)+(entry?.065:.562),4.385,entry?2:i%2?0:1,entry);
  }
  if(m.near){
    rim(59,-.032,.265,23.56,4.725,4.892,ice);
    rim(59,-.043,.273,23.471,6.18,6.337,sea);
    for(const a of [72.088,74.085])face(a,.061,.93,2.313,3.282,0xf4f5de,cast,ring);
    rim(73.53,-.057,.224,4.831,4.04,4.882,mint);
    rim(73.53,.144,.207,4.733,4.021,4.193,sea);
  }
  shoulder(m,h,76.12,7.46,6.16,.24);
}

// The named OSM footprint retains the small shear of its long walls.
// Its openings are estimated from the continuation of the same frontage.
function gallery(m,h) {
  const {volume,face,castBlock:rim}=h;
  volume([-23.667,-.016],[24.025,0],[23.667,-9.064],[-24.025,-9.08],8.27,
    0x8dc7bd,-.86,7.41);
  const entry=-2.76;
  for(const [l,r,n]of [[-22.837,-6.493,5],[.986,23.257,7]]) {
    const main=(l+r)/2;
    rim(main,-.026,.345,r-l,7.782,8.098,0xbbe0d7);
    if(m.near){
      rim(main,-.025,.341,r-l-.04,6.362,6.538,0xaed7ce);
      rim(main,-.012,.177,r-l-.07,7.544,7.669,sea);
      for(let j=0;j<n;j++) {
        const x=l+(j+.5)*(r-l)/n;
        face(x,.083,2.126,6.72,7.393,0xd2ebdc,cast,spray);
      }
    }
    for(let i=0;i<=n;i++){
      const x=l+(r-l)*i/n;
      if(!i||i===n)pilaster(m,h,x,.554,rise(-x)-.25,8.48,.396,0xb3ded0,1);
      else if(m.near)pilaster(m,h,x,.344,rise(-x)+.061,6.321,.254,0xb3ded1);
      if(i===n)continue;
      const u=x+(r-l)/n/2;
      windowBay(m,h,u,2.217,rise(-u)+.893,6.079,i%2?3:0,i===n-1);
      if(m.near&&i%2===0) {
        const y=rise(-u)+1.146;
        const p=i+Math.round(l+23);
        face(u,.088,1.67,y,y+1.038,0xb39f72);
        face(u,.113,1.542,y+.058,y+.963,0x9caa99,art,poster(p%6));
      }
    }
  }
  const y=2.303;
  rim(entry,-.04,.29,6.781,2.036,7.838,0x76b3a7,1);
  rim(entry,-.031,.744,6.897,7.807,8.634,0x78b7a8);
  rim(entry,.563,.27,7.033,8.468,8.753,putty);
  if(m.near)for(let j=-3;j<=3;j++)face(entry+j*.866,.752,.722,7.887,8.386,
    0xb2d5bd,cast,spray);
  for(const i of [-1,1]) {
    pilaster(m,h,entry+i*2.898,.472,1.96,8.135,.619,0xaccfc4,2);
    m.frame(entry+i*1.036,.249,0,()=>windowBay(m,h,0,1.697,y,5.764,2,true));
  }
  rim(entry,.15,1.276,5.973,5.909,6.215,ivory);
  if(m.near) {
    rim(entry,1.361,.151,5.863,5.978,6.181,0x83aa9f);
    for(const k of [-1,1]){
      m.beam([entry+k*2.66,5.193,.46],[entry+k*2.66,5.923,1.351],.107,0x7d9889);
      m.rect(entry+k*2.66,.912,.214,1.022,6.00,5.114);
      m.rect(entry+k*2.898,.359,.586,.838,8.135);
    }
    for(const x of [-1.45,0,1.45])face(entry+x,.292,1.33,6.469,7.552,0xc8eee3,cast,ring);
    m.rect(entry,.315,6.846,.64,8.75);
    m.rect(entry,.941,6.084,1.174,6.241,5.808);
    m.box(entry,1.179,5.891,1.952,1.74,2.15,0xb3aea0);
    m.tread(entry,1.179,5.891,1.952,2.15);
    m.box(entry,.921,4.879,1.522,1.89,2.30,0xafb5a8);
    m.tread(entry,.921,4.879,1.522,2.30);
  }
  // East end. Carry the oblique wall under the parapet.
  m.frame(-23.667,-.016,Math.atan2(-9.064,-.358),()=>{
    for(const i of [-1,0,1])windowBay(m,h,4.55+i*2.53,1.798,3.081,6.06,i?1:0);
    if(m.near) {
      rim(4.54,-.05,.28,8.256,6.393,6.577,ice);
      rim(4.54,-.04,.225,8.242,7.808,8.102,putty);
      for(const x of [.325,8.732])pilaster(m,h,x,.37,1.543,8.427,.308,0xa3d4ca);
    }
  });
}

// Two rows of separate, unequal frames with a thin gap between them.
// The motifs belong to this atlas, with no source photograph or lettering.
function streetShow(m,h) {
  const {face,castBlock:rim,tree,capstone}=h;
  m.frame(-99.90,10.10,PI/2,()=>{
    const width=13.78;
    m.rect(0,-1.716,14.06,4.127,3.347);
    if(m.near) {
      for(let i=0;i<=8;i++)m.box((i-4)*1.665,-.049,.084,.107,.12,2.203,iron);
      for(const y of [.661,1.283,1.803,2.042])m.box(0,-.103,width-.093,.076,y-.033,y+.033,iron);
    }
    const row=(items,weights,y,t,first)=>{
      const scale=width/weights.reduce((a,b)=>a+b,0);
      let u=-width/2;
      for(const [i,k]of items.entries()) {
        const x=u+weights[i]*scale/2,w=weights[i]*scale-.034;
        const b=first?y+(i%3===1?.036:0):y+.045*sin(i*8.5);
        const a=first?t+.044*cos(i*4):t-.02*sin(i*3);
        const z=.14+.013*(i%3);
        if(m.near){
          m.box(x,z-.056,w,.112,b,a,i%2?0xb7984d:0xb78a3e);
          face(x,z+.032,w-.066,b+.037,a-.04,0xfdfaf1);
          face(x,z+.073,w-.153,b+.105,a-.079,0xffffff,art,poster(k));
          face(x,z+.094,.236,b+.045,b+.079,0x938e7e);
        } else face(x,z,w,b,a,0xffffff,art,poster(k));
        u+=weights[i]*scale;
      }
    };
    row([3,2,5,1,0,4,2,3],[1.76,2,1.93,1.82,1.64,1.5,1.64,1.36],1.576,2.446,true);
    row([8,13,6,10,7,11,9,12,13,8,6],
      [1.02,1.29,1.17,1.28,1.17,1.11,1.22,1.44,1.21,1.12,1.3],.383,1.491,false);
    m.box(0,-1.68,width+.22,3.72,.01,.286,grout);
    m.turf(()=>capstone(0,-1.722,width-.086,3.238,.33,0x829251));
    if(m.near)for(let n=-7;n<=7;n++) {
      const x=n*.936;
      rim(x,.127,.234,.912,.164,.35,0xb6aa97,1);
      capstone(x,.255,.92,.21,.385,0xfdedda,cast,grain);
    }
    for(const [i,u]of [-5.2,-1.38,2.223,5.52].entries())tree(u,-1.68,.323,1.042+i%2*.061,44+i);
  });
}

function saplings(m,h) {
  const {capstone,tree}=h;
  const bed=(x,z,y,w,d,k,r)=>{
    m.rect(x,z,w+.12,d+.08,y+3.17*r);
    if(m.near) {
      m.box(x,z,w,d,y-.132,y+.128,0x839084);
      capstone(x,z,w-.073,d-.088,y+.153,0xb6af96);
    }
    m.turf(()=>capstone(x,z,w-.168,d-.177,y+.192,0x758f4b));
    tree(x,z,y+.18,r,k);
  };
  let k=5;
  for(const x of [-75.8,-64.83,-58.27,-44.15,-34.43,-26.36,-17.8,-12.45,8.52,18.76]){
    const d=1.52,r=(k%3)*.045+.765;
    bed(x,-10.919,rise(x),1.96,d,k++,r);
  }
  m.frame(bx,bz,frontage,()=>{
    for(const [u,z] of [[19.4,5.54],[24.22,5.38],[32.61,4.58],[38.15,4.60],[46.38,4.54],[53.98,4.58]]){
      bed(u,z,.16,2.04,2.064,k,.893+.118*sin(5*k++));
    }
  });
}

// A pair of pushbikes leans beside the shoulder, as in the 2013 view.
// Tyres, hub, spokes, stays, rack and kickstand remain static.
function cycle(m,x,z,y,angle,colour,basket) {
  m.frame(x,z,angle,()=>{
    const v=(u,t,w=0)=>[u,t+y,w+t*.11-.054];
    const tube=(a,b,c=iron,d=.043)=>m.beam(v(...a),v(...b),d,c);
    const tire=0x303c40, bright=0xb0b2a5;
    const steel=0x666c68,seat=0x533c2e;
    const wheel=c=>{
      const at=(i,r,d)=>v(c+r*cos(i*PI/9),.362+r*sin(i*PI/9),d);
      const hub=v(c,.362);
      for(let i=0;i<18;i++) {
        const a=at(i,.36,-.024),b=at(i+1,.36,-.024),u=at(i,.36,.024),w=at(i+1,.36,.024);
        m.face(a,u,w,b,tire);
        for(const s of [-1,1])m.face(at(i,.318,s*.024),at(i,.36,s*.024),
          at(i+1,.36,s*.024),at(i+1,.318,s*.024),tire);
        m.tri(hub,at(i,.322,-.022),at(i+.247,.322,-.022),bright);
      }
      tube([c,.362,-.055],[c,.362,.055],steel,.056);
    };
    wheel(-.562);wheel(.54);
    const rear=[-.562,.362],front=[.54,.362],crank=[-.094,.315],head=[.386,.826],saddle=[-.239,.874];
    for(const [a,b]of [[rear,saddle],[rear,crank],[crank,saddle],[crank,head],[head,front],
      [saddle,basket?[.29,.515]:head]])tube(a,b,colour,.047);
    tube([.37,.79],[.332,1.026],steel,.039);
    tube([.328,1.026,-.235],[.328,1.026,.235],bright);
    for(const s of [-1,1])tube([.311,1.012,s*.23],[.204,.995,s*.24],tire);
    tube([-.372,.902,-.034],[-.125,.902,-.029],seat,.067);
    tube([-.84,.765],[-.351,.765],steel);
    tube([-.817,.75],[...rear,.067],steel,.033);
    tube([-.49,.753],[...rear,-.067],steel,.035);
    tube([-.545,.413,-.085],[-.148,.424,-.07],0x485657,.062);
    tube([-.173,.34,-.039],[-.406,.025,-.205],steel,.033);
    tube(crank,[.054,.435,-.105],bright,.038);
    tube([.054,.435,-.097],[.054,.435,-.204],tire);
    if(basket){
      m.box(.573,.031,.326,.256,y+.75,y+.926,0x927958);
      m.box(.573,.033,.351,.286,y+.896,y+.96,0xb4a585,0,1,1,0x68553c);
      for(let j=0;j<4;j++)m.beam(v(.461+j*.071,.774,-.134),v(.461+j*.071,.895,-.149),.031,0xbf9c73);
    }
    m.rect(0,.015,1.921,.593,y+1.131);
  });
}

function roofAndYard(m,h) {
  const {face,castBlock:rim,capstone}=h;
  // Rear coping and square scuppers, never exterior entrances to rooms.
  const section=(a,b,d,t,n,y,door,pipe)=>{
    const middle=(a+b)*.5,w=b-a;
    m.frame(a,-d,PI,()=>{
      const mid=-w/2;
      if(m.near) {
        rim(mid,-.053,.229,w-.19,t-.381,t-.208,putty);
        rim(mid,-.061,.209,w-.16,y-.61,y+.396,foot,1);
        m.rect(mid,.087,w-.09,.426,t);
      }
      const step=(w-1.24)/n;
      for(let i=0;i<n;i++){
        const x=-.62-step*(i+.5);
        const floor=y;
        const enable=door&&i===Math.floor(n/2);
        const l=enable?floor+.19:t-2.71,k=enable?floor+2.982:t-1.24;
        const span=enable?1.725:Math.min(2.59,step*.63);
        if(m.near){
          face(x,.072,span,l,k,enable?0xb9c8c8:0x9caeaa,sash,pane(enable?4:5));
          rim(x,-.058,.283,span+.25,l-.156,l-.027,putty,1);
          rim(x,-.062,.254,span+.18,k+.03,k+.131,trim);
          if(enable) {
            rim(x,-.04,.437,span+.467,k+.173,k+.288,0xabcbc0);
            m.rect(x,.196,span+.495,.479,k+.306,k+.151);
          }
        } else face(x,.082,span,l,k,0xa8aba0,sash,pane(enable?4:5));
      }
      if(!m.near)return;
      const x=pipe?-.352:-w+.354;
      const p=[x,t-.642,.183];
      m.beam([x,t-.12,.05],p,.107,slate,6);
      m.beam(p,[x,y+.615,.191],.11,slate,6);
      m.beam([x,y+.615,.191],[x,y+.457,.284],.11,slate,6);
      for(const u of [t-1.108,y+.985])rim(x,-.01,.269,.156,u,u+.092,iron);
      if(w>9) {
        const j=pipe?-w+.612:-.64;
        face(j,.059,.72,t-1.427,t-.815,0xccdbd4,cast,vent);
      }
    });
    if(!m.near)return;
    // Raised rim with a recessed cap, standing seams on the shed roof.
    m.box(middle,-d+.176,w-.145,.26,t-.055,t+.167,0x839791);
    capstone(middle,-d+.177,w-.21,.28,t+.196,0xbeccbc);
    for(let j=0;j<n-1;j++){
      const x=a+(j+1)*w/n;
      capstone(x,-d*.53,.055,d-.99,t+.034,slate);
    }
    if(w>10){
      const l=middle+(pipe?.351:-.423)*w,z=-d*.654;
      m.box(l,z,.962,.742,t-.055,t+.412,putty);
      m.box(l,z,1.051,.828,t+.363,t+.506,slate);
      face(l,z+.419,.792,t+.075,t+.347,0xb4c5c3,cast,vent);
    }
  };
  m.frame(0,Z,PI,()=>{
    section(-23.5,23.5,9.076,8.27,10,1.811,true,false);
    section(24.03,35.42,8.64,7.41,3,1.209,false,true);
    section(35.42,47.16,8.64,7.66,3,1.05,false,false);
    section(47.16,70.89,8.64,6.50,6,.734,true,true);
    section(70.89,79.33,8.64,5.35,2,.35,false,false);
  });
  m.frame(bx,bz,frontage,()=>{
    section(3.11,38.33,6.04,5.86,7,.088,true,false);
    section(38.67,side-.085,6.04,4.82,4,.119,false,true);
  });
}

function kerbs(m,h) {
  const {capstone}=h;
  for(const [x,z,end]of [[-103.48,-11.8,24.52],[-102.28,24.52,44],[-99.53,44,65.6]]) {
    const n=Math.round((end-z)*.93),step=(end-z)/n;
    for(let i=0;i<n;i++){
      const c=i%3?0xe1dbd0:0xf4edde;
      capstone(x+.125,z+(i+.5)*step,.211,step-.024,.19,c,cast,grain);
    }
  }
  for(let j=0;j<100;j++) {
    const l=-103.16+1.288*j,r=l+1.265;
    const a=rise(l)+.032,b=rise(r)+.032;
    m.face([l,a,-11.545],[r,b,-11.545],[r,b,-11.783],[l,a,-11.783],
      j%3?0xe1dbd0:0xf4edde,cast,grain);
  }
}

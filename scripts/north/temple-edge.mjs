// Mountain courts, in the local frames of temples.mjs.
// Woodland limits and path clearances follow OSM. Individual plants, stones
// and the edges behind the halls are estimated from oblique views.
import { DEG, TAU, cos, max, min, mix, sin, tint } from './model-kit.mjs';

const polar=([x,y,z],r,a,h=0)=>[x+r*cos(a),y+h,z+r*sin(a)];
const plan=(m,x,z,w,d,y,c)=>{
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.face([l,y,b],[r,y,b],[r,y,a],[l,y,a],c);
};

// Uneven radial fans. Larger sprays bend outward at the shoulder and
// taper to a dark underside. Nearby shrubs use the same rounded profile.
function spray(m,p,r,h,a,c,n) {
  const u=polar(p,-r*.16,a+.83,h),v=polar(p,r*.13,a,-h*.59);
  const rim=Array.from({length:n},(_,i)=>polar(p,r*(.96+.146*sin(i*3.9+a)),
    a+i*TAU/n,h*.243*cos(a+3.55*i)));
  const shoulder=m.near&&(h>.34||r>.65)&&n>=6?rim.map((q,i)=>
    polar(mix(u,q,.642),r*.142,a+(i+.705)*TAU/n,h*(.337+.122*sin(i*5.23+a)))):null;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,l=rim[i],q=rim[j],shade=tint(c,1.01+.088*sin(4*i+a));
    if(shoulder){
      const b=shoulder[i],e=shoulder[j];
      m.tri(l,b,q,tint(shade,.86));
      m.tri(b,e,q,tint(shade,.92));
      m.tri(e,b,u,tint(shade,1.08));
    }else m.tri(q,l,u,shade);
    m.tri(l,q,v,tint(c,.709+.058*sin(3*i+a)));
  }
}

// Branches form ragged overlapping shelves around the central leader.
function fir(m,p,h,a,c) {
  for(let i=0;i<7;i++){
    const t=i/6,rad=h*(.204-.064*t),b=a+2.437*i;
    const stem=polar(p,h*.021,a,h*(.251+.509*t)),d=rad*(.742-.341*t);
    const end=polar(stem,d,b,h*(.063+.017*cos(a*2.53+i)));
    if(i<2)m.beam(stem,end,.008*h,0x5d4836,3);
    const hue=tint(c,.842+.218*t+.054*sin(b));
    spray(m,end,rad,h*(.208-.034*t),b,hue,i%3?5:6);
    if(i%2===1)continue;
    const tip=polar(end,rad*.586,b-.672,h*.017);
    spray(m,tip,rad*.72,h*.11,b+1.554,tint(hue,1.063),4);
  }
  spray(m,polar(p,.033*h,a,h*.896),.12*h,.104*h,a,tint(c,1.09),5);
}

// Keep the two widest bands of each crown at the distant switch.
// Broadleaf trees retain a simple branch skeleton when the leaves drop.
function distantCrown(m,p,h,a,type,c) {
  const [bottom,y,r,t,w]=[
    [.217,.33,.341,.703,.234],
    [.355,.478,.372,.776,.269],
    [.396,.532,.428,.797,.334]
  ][type];
  const band=(u,z,R)=>Array.from({length:5},(_,i)=>polar(p,
    h*R*(1+.061*sin(3.07*i+u)),a+i*TAU/5+u,h*(z+.035*sin(2.37*i+a))));
  const low=band(0,y,r),high=band(.36,t,w);
  const apex=polar(p,h*.048,a,h),base=polar(p,h*.04,a,h*bottom);
  for(let i=0;i<5;i++){
    const j=(i+1)%5;
    m.tri(low[i],low[j],base,tint(c,.71));
    m.face(low[i],high[i],high[j],low[j],tint(c,.858+i*.031));
    m.tri(high[j],high[i],apex,tint(c,1.052));
  }
}

// First split above head height. The pine keeps its horizontal sprays.
// At Pyohun only the broadleaf crowns disappear with the winter draw cut.
function tree(m,x,z,y,h,angle,type) {
  const broad=type===2,a=angle*DEG,w=min(.53,.036*h);
  const p=[x,y,z],foot=[x,y-.63,z],fork=polar(p,.129,a,h*.342);
  const top=polar(p,h*(type?.066:.023),a,h*(type?.886:.842));
  const bark=type===1?0x694434:0x574336;
  const tone=tint([0x3f603e,0x48683e,0x6f853f][type],1+.093*cos(a*3.4));
  m.rect(x,z,w+.12,w+.12,y+h*.43);
  if(m.near){
    m.beam(foot,fork,w,bark,5);
    m.beam(mix(foot,fork,.963),top,w*.64,tint(bark,.89),4);
  }else{
    for(const d of [a,a+TAU*.25]){
      m.face(polar(foot,-w*.52,d),polar(foot,w*.52,d),polar(top,w*.19,d),polar(top,-w*.19,d),bark);
    }
    if(!broad)return distantCrown(m,p,h,a,type,tone);
    for(let i=0;i<4;i++){
      const b=a+2.392*i,stem=mix(fork,top,.16*i);
      const end=polar(stem,h*(.256-.028*i),b,h*.203);
      const q=mix(stem,end,.471);
      m.tri(stem,polar(stem,.14*w,b,.186),end,bark);
      m.tri(q,polar(q,-.161*w,b,.131),polar(q,h*.154,b+.85,h*.119),bark);
    }
    return m.foliage(()=>distantCrown(m,p,h,a,type,tone));
  }
  if(!type)return fir(m,p,h,a,tone);
  for(let i=0;i<5;i++){
    const b=a+i*2.392,t=i*.2,rad=h*(broad?.263:.214)*(1-.47*t);
    const stem=mix(fork,top,t*.776+.021),elbow=polar(stem,.57*rad,b+.151,h*.053);
    const tip=polar(elbow,.51*rad,b-.178,h*(broad?.119:.068));
    const branch=polar(elbow,.524*rad,b+1.086,h*(broad?.132:.036));
    m.beam(stem,elbow,.287*w,bark,3);
    if(i<3)m.beam(elbow,tip,.206*w,bark,3);
    else m.tri(elbow,polar(elbow,.04,b,.082),tip,bark);
    m.tri(elbow,polar(elbow,-.068,b,.085),branch,bark);
    const leaves=()=>{
      const c=tint(tone,.867+i*.052);
      spray(m,tip,rad*(broad?.924:.967),h*(broad?.181:.118),b,c,i%2?6:5);
      if(i%3!==2)spray(m,branch,rad*.647,h*(broad?.122:.089),b+1.13,tint(c,1.08),4);
    };
    if(broad)m.foliage(leaves);else leaves();
  }
  if(broad){
    for(let i=0;i<3;i++){
      const start=mix(fork,top,.79+.068*i),at=a+2.36*i;
      const end=polar(top,h*.099,at,h*.044);
      m.beam(start,end,.061,bark,3);
      m.beam(mix(start,end,.6),polar(end,h*.077,at+1.61,h*.032),.044,bark,3);
    }
  }
  const crown=()=>spray(m,top,h*(broad?.183:.143),h*.123,a,tint(tone,1.06),5);
  if(broad)m.foliage(crown);else crown();
}

// Mounded planting beds. The darker lower skirt fills gaps between clusters.
function hedge(m,x,z,w,y,h,c,seed) {
  const n=Math.ceil(w/1.13),d=min(1.17,.44+h*.53);
  m.box(x,z,w,d,y-.052,y+h*(m.near?.644:.88),tint(c,.766),0,1,1,c);
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const a=seed+i*2.364,q=x+w*((i+.5)/n-.5);
    const t=h*(.71+.085*sin(a)),r=min(.786,w*.75/n);
    spray(m,[q,y+t,z+.082*sin(a*1.7)],r,h*.4,a,tint(c,1+.095*cos(a)),6);
  }
}

// Dresses the existing riser without extending its collision footprint.
// The upper strips sit below a single step and leave the edges of each
// stair clear. Dimensions follow the six, nine and five step flights.
function joints(m,w,n,base,rise,run=.46) {
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const y=base+(n-i)*rise,z=i*run;
    for(const sign of [-1,1]){
      const x=sign*w*(.197+.054*sin(2.41*i+sign));
      plan(m,x,z+run*.529,.031,run*.899,y+.022,0x938978);
      m.face([x-.014,y-rise+.019,z+run+.048],[x+.014,y-rise+.019,z+run+.048],
        [x+.014,y-.012,z+run+.048],[x-.014,y-.012,z+run+.048],0x978b7a);
    }
  }
}

// A compact facing of irregular fieldstones. The rough face projects less
// than a hand's breadth from the original stone box behind it.
function rubble(m,w,rows,h,seed,shade) {
  if(!m.near)return;
  const dark=tint(shade,.783),l=-w/2,r=w/2;
  m.face([l,-.068,.021],[r,-.068,.021],[r,h,.021],[l,h,.021],dark);
  for(let j=0;j<rows;j++){
    const n=max(1,Math.round(w/(j?.793:1.022))+j%2);
    const cut=i=>i===0?l:i===n?r:l+(i+.16*sin(i*3.22+j+seed))*w/n;
    for(let i=0;i<n;i++){
      const a=seed+i*2.67+j*4.32,x=cut(i)+.015,u=cut(i+1)-.013;
      const y=j*h/rows+.014,t=(j+1)*h/rows-.013;
      const c=tint(shade,.91+.119*sin(a)),s=.052+.009*cos(a);
      const A=[x+.042,y,s],B=[u-.031,y+.008,s],C=[u,t-.093,s+.01];
      const D=[u-.092,t,s],E=[x+.078,t-.013,s-.005],F=[x,y+.107,s];
      m.face(A,B,C,F,c);
      m.face(F,C,D,E,tint(c,1.07));
      if((i+2*j)%3===0)m.tri(E,D,[x+.133,t-.117,.091],tint(c,1.192));
      if((i+2*j)%4===1)m.tri(A,[x+.243,y+.035,.093],F,0x616447);
    }
  }
}
// The slot drain spans the front of the upper court beside Manse Pavilion.
// Its top follows the paving plane without changing the camera or tread.
function drain(m) {
  if(!m.near)return;
  for(let i=-9;i<=9;i++){
    const z=29.84;
    plan(m,i,z,.974,.407,1.517,i%3?0x9e988a:0xb1a898);
    for(const dx of [-.354,-.116,.116,.354])plan(m,i+dx,z,.061,.242,1.541,0x4a493f);
  }
}

function terrace(m) {
  // The clipped hedges stop at both stair mouths and at the northeast walk.
  for(const sign of [-1,1]){
    m.frame(19.5*sign,18,-90*sign*DEG,()=>joints(m,4.6,9,0,1.5/9));
    for(const [z,w] of [[-1.2,22.2],[26.9,9.8]])m.frame(18.94*sign,z,-90*sign*DEG,()=>{
      hedge(m,0,0,w,1.5,.544,0x486239,z);
    });
    if(sign<0)m.frame(-18.94,12.28,90*DEG,()=>hedge(m,0,0,4.58,1.5,.53,0x536742,1.9));
    // Fieldstone shoulders beside the two stair landings.
    for(const [z,w] of [[11.67,7.95],[24.19,7.68]])m.frame(19.5*sign,z,-90*sign*DEG,()=>{
      rubble(m,w,3,1.327,z,0x958873);
      if(m.near)m.box(0,.026,w,.096,1.334,1.483,0xbab3a2);
    });
    hedge(m,6.44*sign,6.86,8.14,1.5,.568,0x4c5833,sign*1.7);
    if(m.near)for(let i=0;i<8;i++){
      const q=[sign*(2.88+i*1.026),2.014+.04*sin(2.3*i),7.02];
      spray(m,q,.39,.187,i,0x82393b,5);
    }
  }
  m.frame(0,6.23,0,()=>joints(m,3.8,6,1.5,.18));
  drain(m);
}

// Rectangular beds west of Nungpha Pavilion. Aerial photos resolve rows
// and hedges but not the planted species. Leave the path to Osil open.
function westGarden(m) {
  hedge(m,-8.3,19.64,12.94,0,.683,0x526b39,2.4);
  m.frame(-15.32,28.13,90*DEG,()=>hedge(m,0,0,17.88,0,.749,0x4f693e,3.1));
  for(const z of [24.17,32.81]){
    m.box(-9.16,z,9.81,7.68,-.16,.067,0x7d694a);
    for(let i=0;i<5;i++){
      const x=-12.99+1.91*i,c=[0x59713b,0x708040,0x657537][i%3];
      if(m.near)m.box(x,z,1.538,7.239,.051,.124,0x93805d);
      m.foliage(()=>{
        m.box(x,z,1.198,7.075,.066,.205,c);
        if(m.near)for(let j=-3;j<=3;j++){
          const a=i*2.315+j*3.173+z;
          spray(m,[x+.17*cos(a),.219,z+.957*j],.61,.174,a,tint(c,1.025+.073*sin(a)),5);
        }
      });
    }
  }
}

function rearWall(m) {
  // Original retaining wall at the back of the three platforms.
  for(const [x,w] of [[4,32],[32.3,12.6]]){
    for(const side of [-1,1])m.frame(x,-32.13+side*.44,side<0?TAU*.5:0,()=>{
      if(side>0)rubble(m,w,4,1.444,x,0x726d5d);
      else if(m.near){
        m.face([-w/2,-.076,.025],[w/2,-.076,.025],[w/2,1.413,.025],[-w/2,1.413,.025],0x777569);
        for(let i=1;i<4;i++)m.face([-w/2,.357*i,.045],[w/2,.357*i,.045],
          [w/2,.357*i+.032,.045],[-w/2,.357*i+.032,.045],0x59584d);
      }
    });
    if(m.near){
      const n=Math.ceil(w/1.43);
      for(let i=0;i<n;i++){
        const u=x+w*((i+.5)/n-.5);
        m.box(u,-32.13,w/n-.043,1.039,1.44,1.64,i%3?0x928c78:0x9a9583);
      }
    }
  }
  // Return the facing at the break leading to Chilsong Hall.
  for(const s of [-1,1])m.frame(23-3*s,-32.13,-90*s*DEG,()=>rubble(m,.86,4,1.43,1+s,0x7d7867));
  m.frame(12.3,-14.8225,0,()=>joints(m,3.8,9,0,.18));
  for(const [x,z] of [[-4.9,-20.6],[29.8,-20.5]])m.frame(x,z+4.4,0,()=>joints(m,2.45,5,0,.18));
}
// Low ground cover at the woodland edge. The centre heights were sampled
// on the same terrain triangles as the stems, outside the masonry.
function underwood(m,x,z,y,w,h,seed) {
  const c=tint(0x4b6238,1+.104*sin(seed));
  const n=max(2,Math.ceil(w/1.47));
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const a=seed+i*2.72,r=.64+.11*sin(a),t=h*(.75+.17*cos(a));
    const q=[x+w*((i+.5)/n-.5),y+.396*t,z+.39*cos(a*.8)];
    spray(m,q,r*1.45,t*.817,a,tint(c,1+.11*sin(a*2.46)),6);
    spray(m,polar(q,.736,a+.92,-.23*t),r*.88,.666*t,a+1.4,tint(c,1.18),5);
  }
}

// Narrow irregular grass margins under the shelter belts. Their shallow
// returns disappear into the rising ground behind the flat path.
function woodFloor(m,sections,c=0x687349) {
  const side=(p,q)=>m.face([p[0],-.13,p[2]],[q[0],-.13,q[2]],q,p,tint(c,.74));
  let left,right;
  for(const [z,x,u] of sections){
    const a=[x,.041,z],b=[u,.041,z];
    if(left){
      m.face(left,a,b,right,tint(c,.982+.04*sin(z)));
      if(m.near){side(left,a);side(b,right);}
    }else if(m.near)side(b,a);
    left=a;right=b;
  }
  if(m.near)side(left,right);
}

export function pohyonEdge(m) {
  terrace(m);
  woodFloor(m,[[-12.32,-26.17,-21.08],[-8.61,-27.25,-20.58],[-4.43,-25.72,-20.34]]);
  woodFloor(m,[[3.46,-21.89,-19.94],[7.18,-22.24,-19.92],[12.31,-23.12,-19.97],[14.42,-22.16,-20.54]]);
  woodFloor(m,[[22.64,-24.3,-20.67],[27.2,-24.87,-20.74],[36.5,-25.72,-21.41],
    [43.81,-26.43,-22.3],[48.8,-26.88,-23.71]]);
  woodFloor(m,[[-15.27,27.4,34.2],[-13.81,20.46,38.67],[-6.21,20.89,37.61],
    [.2,20.53,32.88],[2.77,21.84,26.41]],0x6c7749);
  // Westerly finger, eastern grove, back of Taeung and the Kwanum route.
  for(const p of [
    [-20.9,6.7,0,9.1,309,1],[-24.2,1.4,0,14.2,256,0],[-31.2,-6.1,0,11.9,242,1],
    [-22.2,-7.3,0,11.6,0,0],[-22.4,12.1,0,10.8,18,1],[-22.6,24.4,0,12.7,9,0],
    [-24.3,31.6,0,10.7,3,1],[-22.6,39.4,0,14.2,213,0],[-25.7,47.8,0,11.7,195,1],
    [22.2,-2.7,0,10.3,108,1],[21.6,-10.3,0,12.7,77,0],[28.8,-6,0,13.4,36,1],
    [33.9,-14.8,0,10.3,250,0],[36.4,-4.6,0,8.9,274,1],[-32.4,-16.8,0,15.8,248,0],
    [-24.8,-17.6,0,12.4,311,1],[-19.7,-21.1,0,17.7,93,0],[-14.3,-17.9,0.18,13.5,254,1],
    [-6.4,-20.4,0.55,15.0,242,0],[1.3,-18.5,0,12.2,98,1],[8.3,-21.2,0,17.3,26,0],
    [15.6,-17.6,0,14.0,312,1],[25.1,-20.9,0.51,16.7,343,0],[32.4,-22.2,0.74,12.9,4,1],
    [-29.3,-29.6,3.2,14.3,264,1],[-13.1,-29.3,3.41,17.2,135,0],[-2.7,-32.9,6.09,14.5,198,1],
    [14.6,-29.5,3.46,14.8,297,0],[34.3,-35.9,8.02,14.2,354,1],[100.8,-6.5,0.6,10.1,219,1],
    [104.8,3.2,1.99,9.8,298,0],[110.7,-9.4,3.12,13.6,348,0],[116.2,5.7,4.43,11.1,81,1],
    [-38.3,-27.6,1.32,14.1,20,1],[-24.1,-36.7,8.33,16.7,351,0],[-17.3,-43.4,13.77,12.2,51,1],
    [-4.6,-28.4,2.86,15.2,170,0],[5.3,-31.1,4.81,14.8,256,1],[16.9,-41.8,13.39,16.2,359,1],
    [23.6,-27.5,1.66,16.7,114,0],[31.8,-29.7,3.31,14.4,134,1],[39.3,-41.2,12.51,16.3,331,0]
  ])tree(m,...p);
  for(const p of [
    [-21.72,-7.4,0,2.42,1.264,.6],[-21.77,4.9,0,3.04,.825,2],[-22.4,12.47,0,3.924,1.41,3.6],
    [-22.6,25.5,0,3.332,1.13,8.4],[22.89,-3.47,0,5.78,1.61,3.97],
    [29.12,-5.36,0,4.6,1.055,5.8],[22.92,2.33,0,5.447,.91,7],
    [-15.2,-17.1,0,6.48,1.31,1.45],[-4.6,-18.2,0,7.746,1.42,5.12],
    [8.9,-17.64,0,8.09,1.17,4.2],[17.9,-17.6,0,4.29,.87,.08]
  ])underwood(m,...p);
}

export function pyohunEdge(m) {
  rearWall(m);
  westGarden(m);
  woodFloor(m,[[-37.21,-4.1,14.85],[-35.64,-11.47,18.41],[-32.77,-11.91,19.16]]);
  woodFloor(m,[[-37.8,31.45,35.89],[-36.56,27.41,38.69],[-32.77,27.56,38.35]]);
  woodFloor(m,[[-23.21,-20.95,-15.43],[-17.61,-21.96,-15.12],[-10.57,-21.29,-15.21],
    [-4.47,-20.8,-13.74],[8.14,-21.8,-13.73],[13.83,-21.38,-14.1],[16.06,-20.06,-16.53]]);
  woodFloor(m,[[-29.7,43.14,46.31],[-25.89,40.44,48.96],[-10.22,39.68,49.43],
    [.69,40.56,50.72],[8.85,41.34,48.09]],0x586842);
  // Ridges around the west wing, the rear wall and the eastern timber line.
  for(const p of [
    [-18.3,-25.1,0.31,11.7,162,0],[-20.7,-16.3,0.23,12.8,204,2],[-16.1,-11.1,0,10.9,71,1],
    [-19.3,-3.7,0,15.3,353,0],[-14.7,3.8,0,10.6,345,2],[-21.8,9.1,0.09,13.5,302,0],
    [-17.9,16,0.03,9.4,223,1],[-25.1,17.2,0.12,12.3,311,2],[-26.4,-31.9,6.43,13.1,147,1],
    [-31.9,-18.3,7.04,12.4,282,0],[-27.1,-8.6,0.92,14.8,44,2],[-28.9,2.3,0.61,11,232,1],
    [-35.4,12.1,2.74,13,106,0],[-15.8,-38,2.46,16.6,303,1],[-9.3,-40.8,1.25,13.9,199,0],
    [-4.9,-37.1,0,10.2,98,2],[4.2,-39.6,0,15.9,26,1],[9.3,-36.7,0,11.3,155,0],
    [15.1,-41.8,0,11.8,247,2],[32.35,-42.9,0,11.8,151,1],[32.16,-36.95,0,13.8,274,0],
    [41.8,-42.8,0,15.1,7,2],[-10.5,-49.7,7.72,16.5,85,2],[1.4,-47.1,2.99,14.8,207,1],
    [10.8,-50,3.65,16.3,254,0],[18.1,-49.2,1.53,14.6,29,1],[30.7,-50.4,0,13.3,342,2],
    [45.95,-32,0,12.9,13,1],[42.6,-22.6,0,12.3,88,0],[45.3,-16.8,0,14.5,244,2],
    [41.4,-10,0,10.9,96,1],[44.8,-4.7,0,13.8,263,0],[48.3,4.5,-0.02,14.2,287,1],
    [45.7,11.7,0,11.8,231,2],[49.3,20.9,-0.02,15.2,261,0],[-21.7,31.7,0,11.2,285,1],
    [-18.8,43.7,0,11.4,69,0],[-38.3,-9.7,9.35,14.4,272,1],[-32,-27.3,9.51,15.5,73,0],
    [-35.9,-35.2,15.26,12.1,206,1],[-23.5,-41.4,8.22,17.8,237,0],[-16.8,-51.2,11.21,17.3,123,1],
    [-7.3,-56.9,11.3,14.3,24,0],[6.5,-60.1,10.87,17.1,294,1],[15.7,-55.4,6.62,15.2,23,0],
    [26.8,-58.6,5.38,18.2,147,1],[38.1,-49.7,0.0,16.1,219,0],[51.7,-31.6,0.0,16.9,195,1],
    [53.8,-21.6,-0.03,16.2,187,0],[55.1,-9.5,-0.17,10.4,249,0]
  ])tree(m,...p);
  for(const p of [
    [-16.88,-18.1,0,4.12,1.37,.4],[-16.62,-6.81,0,5.28,1.13,4.27],[-15.3,3.12,0,4.46,1.31,1.32],
    [-18.12,12.76,0,4.28,1.886,2.89],[-16.27,18.21,0,4.89,1.43,1.96],
    [-7.24,-34.93,0,7.2,2.51,6.37],[.42,-35.78,0,6.39,2.7,.97],
    [10.15,-35.24,0,8.51,2.387,1.15],[16.21,-35.46,0,3.63,1.83,5.9],
    [32.82,-35.54,0,8.7,2.51,4.67],[42.31,-28.06,0,4.79,1.71,3.34],
    [42.27,-19.33,0,5.3,1.3,9.21],[41.26,-6.66,0,5.17,1.188,9.9],[42.04,1.87,0,4.19,1.126,2.11]
  ])underwood(m,...p);
}

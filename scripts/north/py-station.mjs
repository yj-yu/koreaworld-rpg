// Pyongyang Station. The square is on local +X in the site data. Author
// in front elevation (+Z towards the square), then rotate the entire rig.
// OSM w1069377138 and its individual parts locate the wings and their
// columns. Glazing, mouldings, step levels and rear bays are estimates.
import { sin, cos, PI, TAU, DEG, abs, max, min, round, sqrt, tint, TEX } from './model-kit.mjs';
import { nameboard, pictures } from './stations.mjs';
import { stationTaxis } from './station-taxis.mjs';

const pair=[-1,1], ivory=0xf8f6ec, cream=0xeee7da, ash=0xc3b7a3;
const stoneGrey=0xb1aba2;
const wall=0xebdfc9, shadow=0x817665, metal=0x535654, roof=0x766e62;
const glass=0x374549, brass=0xa98d5b, white=0xffffff;
const at=(m,x,z,a,draw)=>m.frame(x,z,a*DEG,draw);
const up=([x,y,z],dy)=>[x,y+dy,z];
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const dial=patch(3,3,150,150),coffer=patch(160,3,92,84),capital=patch(160,102,92,51);
const darkSash=patch(3,159,45,93),litSash=patch(54,159,45,93);
const keyBand=patch(103,159,93,21),ruby=patch(185,186,15,22);
const wheel=patch(210,184,42,42),wash=patch(103,184,43,68),shaft=patch(151,184,26,68);
const bead=patch(210,232,42,19),light=patch(185,236,15,12),halo=patch(185,217,15,10);
const arcY=(r,x)=>sqrt(max(0,r*r-x*x));

function panel(m,x,z,w,b,t,art,color=white) {
  const p=[[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z]];
  if(art)m.face(...p,color,TEX.clock,art);
  else m.face(...p,color);
}

// Slender rails and battens above eye level use a pair of folded faces.
// The centre ridge gives both sides depth without hidden end caps.
function batten(m,x,z,w,b,t,depth,c) {
  const p=[x,b,z+depth],q=[x,t,z+depth];
  for(const s of pair){
    const u=x+s*w*.5;
    m.face([u,b,z],p,q,[u,t,z],c);
  }
}

function stone(m,x,z,w,d,b,t,c=wall) {
  if(!m.near)return m.box(x,z,w,d,b,t,tint(c,.954));
  m.box(x,z,w,d,b,t,c,TEX.stone,1.06,.557);
}

// Keep a solid pane behind each set of raised mullions. The brighter
// patch has a separate night colour. Lower sills project from the stone.
function sash(m,x,z,w,b,h,lit=false,deep=false) {
  const t=b+h;
  if(!m.near)return panel(m,x,z+.055,w,b,t,null,glass);
  panel(m,x,z+.046,w+.23,b-.08,t+.118,null,shadow);
  panel(m,x,z+.089,w,b,t,lit?litSash:darkSash);
  const l=x-w/2-.12,d=x+w/2+.12,f=z+.213;
  panel(m,x,f,w+.24,b-.109,b+.014,null,ash);
  for(const v of [b-.109,b+.014])m.face([l,v,z],[d,v,z],[d,v,f],[l,v,f],v>b?cream:shadow);
  for(const u of [l,d])m.face([u,b-.109,z],[u,b-.109,f],[u,b+.014,f],[u,b+.014,z],ash);
  if(!deep)return;
  for(const s of pair)batten(m,x+s*w/6,z+.086,.073,b+.037,t-.031,.081,0xd2cbbd);
  panel(m,x,z+.161,w,b+h*.812,b+h*.812+.07,null,cream);
}

function pediment(m,x,z,b,narrow=false) {
  const t=b+3.42,w=1.91;
  panel(m,x,z+.048,w,b,t,null,metal);
  if(!m.near)return;
  panel(m,x,z+.091,w-.32,b+.047,t-.23,null,0x293235);
  for(const s of pair){
    m.box(x+s*w*.479,z+.125,.204,.28,b-.03,t+.135,ivory);
    m.box(x+s*w*.479,z+.145,.317,.387,t-.228,t+.1,cream);
    m.box(x+s*w*.362,z+.157,.082,.092,b+.047,t-.24,ash);
    m.box(x+s*.079,z+.217,.05,.094,b+.786,b+1.43,brass);
  }
  m.box(x,z+.169,.082,.122,b+.047,t-.224,ash);
  for(const y of [b+.76,t-.795])m.box(x,z+.113,w-.22,.106,y,y+.078,cream);
  m.box(x,z+.135,w+.47,.406,t-.09,t+.12,cream);
  m.box(x,z+.189,w+.785,.457,t+.087,t+.225,ivory);
  const a=[x-w*.65,t+.204,z+.32],u=[x,t+1.147,z+.32],q=[x+w*.65,t+.204,z+.32];
  m.tri(a,u,q,cream);
  m.beam(a,u,.133,ivory);m.beam(q,u,.133,ivory);
  panel(m,x,z+.374,.342,t+.364,t+.706,wheel,0xe4dac7);
  const ledge=narrow?w+.016:w+.653;
  m.box(x,z+.307,ledge,.529,-.096,.153,stoneGrey);
  m.tread(x,z+.307,ledge,.529,.153);
}

// The shallow front plinth ends several metres short of the public footway.
// Each landing and each tread has its own top, including in the entry recess.
function steps(m,z,w,run,count,rise,start=0) {
  if(!m.near){
    m.face([-w/2,start,z+run*count],[w/2,start,z+run*count],
      [w/2,start+rise*count,z],[-w/2,start+rise*count,z],stoneGrey);
    return;
  }
  for(let i=0;i<count;i++){
    const a=z+i*run,e=a+run,t=start+(count-i)*rise;
    m.tread(0,(a+e)/2,w,run,t);
    const l=-w/2,r=w/2;
    m.face([l,t,e],[r,t,e],[r,t,a],[l,t,a],i%2?0xc4c0b9:0xd0c8bd);
    m.face([l,t-rise,e],[r,t-rise,e],[r,t,e],[l,t,e],shadow);
    for(const x of [l,r])m.face([x,-.11,a],[x,-.11,e],[x,t,e],[x,t,a],stoneGrey);
    m.box(0,e,w+.06,.061,t-.087,t-.032,ash);
  }
}

function dentils(m,x,z,w,b,depth,pitch=.518,carved=false) {
  if(!m.near)return;
  const n=max(1,round(w/pitch));
  if(!carved){
    // The long cornices share a relief strip. The lower front row retains
    // individually modelled stones visible from under the colonnade.
    const rows=max(1,round(n/6));
    for(let i=0;i<rows;i++){
      const a=x+w*(i/rows-.5),c=x+w*((i+1)/rows-.5),art=patch(160,90,92,8);
      panel(m,(a+c)*.5,z,c-a,b,b+.202,art);
      m.face([a,b,z-depth],[c,b,z-depth],[c,b,z],[a,b,z],ash,TEX.clock,art);
    }
    return;
  }
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),a=u-.207*pitch,c=u+.207*pitch;
    m.face([a,b,z],[c,b,z],[c,b+.202,z],[a,b+.202,z],cream);
    m.face([a,b,z-depth],[c,b,z-depth],[c,b,z],[a,b,z],ash);
    m.face([a,b,z],[a,b+.202,z],[a,b+.202,z-depth],[a,b,z-depth],stoneGrey);
    m.face([c,b,z],[c,b+.202,z],[c,b+.202,z-depth],[c,b,z-depth],stoneGrey);
  }
}

// A square shaft and carved flared capital on the square. Reverse side
// platform photographs show round shafts under a second, lower cornice.
function column(m,x,z,roundBack=false) {
  const r=roundBack?.717:.719;
  const top=roundBack?11.46:11.77,foot=.39,neck=top-1.36;
  if(roundBack)m.block(Array.from({length:8},(_,j)=>[x+.764*cos(PI*j/4),z+.764*sin(PI*j/4)]),top);
  else m.rect(x,z,1.71,1.624,top);
  if(!m.near){
    m.box(x,z,1.465,1.47,-.19,top+.014,wall);
    return;
  }
  m.box(x,z,1.748,1.67,-.19,foot-.094,stoneGrey);
  m.box(x,z,1.645,1.583,foot-.126,foot+.016,ash);
  if(roundBack){
    m.ring(x,z,r,r,foot,r,r,neck+.15,cream,10,null,0,TEX.stone,16);
    for(const [y,w,c]of [[neck,.786,ash],[top-.23,.964,cream]])
      m.ring(x,z,w,w,y,w,w,y+.245,c,10,null);
  }else{
    for(const a of [0,90,180,-90])at(m,x,z,a,()=>{
      panel(m,0,r,2*r,foot,neck+.125,shaft);
    });
    m.box(x,z,1.59,1.597,neck-.093,neck+.147,ash);
  }
  const n=roundBack?10:4;
  const point=(k,h,r)=>[x+r*cos((k+.5)*TAU/n)/cos(PI/n),h,z+r*sin((k+.5)*TAU/n)/cos(PI/n)];
  for(let k=0;k<n;k++){
    const a=point(k,neck+.082,.782),q=point(k+1,neck+.082,.782);
    const t=point(k+1,top-.113,.979),e=point(k,top-.113,.979);
    m.face(q,a,e,t,roundBack?0xe5e0d4:white,TEX.clock,capital);
  }
  m.box(x,z,1.987,1.966,top-.166,top+.056,ash);
  if(!roundBack){
    m.box(x,z+1.077,1.047,.178,top+.01,top+.541,shadow);
    panel(m,x,z+1.223,.925,top+.049,top+.517,wheel);
    panel(m,x,z+1.033,.355,top-.174,top-.077,light);
    m.face([x-.177,top-.179,z+.726],[x+.177,top-.179,z+.726],
      [x+.177,top-.179,z+1.032],[x-.177,top-.179,z+1.032],white,TEX.clock,light);
    // A projecting carved leaf rises in front of each painted volute.
    for(const s of pair){
      let last;
      for(const [a,b,w] of [[.16,.249,.034],[.26,.479,.074],[.56,.709,.096],
        [.609,.93,.077],[.502,1.053,.046],[.397,.996,.027]]){
        const rib=(u,h)=>[x+s*(a+u),neck+b,z+.786+b*.206+h];
        const p=[rib(-w,.007),rib(0,.081),rib(w,.007)];
        if(last)for(let i=0;i<2;i++)m.face(last[i],last[i+1],p[i+1],p[i],i?0xac8b5c:0xddc192);
        last=p;
      }
    }
  }
}

// Raised red station name inside the fanlight. The strokes stand clear
// of the glazing. The same outlines pick up amber light after sunset.
function letters(m,z) {
  const edge=0x6a361f;
  function relief(a,b,c,d,v=z) {
    const p=[a,b,c,d].map(([x,y])=>[x,y,v]);
    const q=p.map(([x,y])=>[x,y,v-.088]);
    m.face(...p,white,TEX.clock,ruby);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.face(q[i],q[j],p[j],p[i],edge);
    }
  }
  const stem=(x,b,t)=>relief([x-.084,b],[x+.103,b+.053],[x+.136,t-.071],[x-.067,t+.037]);
  const dash=(l,r,y)=>relief([l+.062,y-.118],[r,y-.034],[r-.017,y+.085],[l,y+.079],z+.034);
  const loop=(x,y,rx,ry)=>{
    const n=14;
    function p(i,r,v){
      const a=TAU*i/n;
      return [x+rx*r*cos(a),y+ry*r*sin(a)-.052*r*cos(a),v];
    }
    for(let i=0;i<n;i++) {
      const a=p(i,1,z),b=p(i+1,1,z),c=p(i+1,.563,z),d=p(i,.563,z);
      m.face(a,b,c,d,white,TEX.clock,ruby);
      m.face(a,b,p(i+1,1,z-.087),p(i,1,z-.087),edge);
      m.face(c,d,p(i,.563,z-.087),p(i+1,.563,z-.087),edge);
    }
  };
  // 평
  stem(-1.817,6.263,7.136);stem(-1.355,6.31,7.166);
  dash(-2.115,-1.065,7.122);dash(-2.19,-1.005,6.294);
  stem(-.466,6.088,7.365);
  dash(-.991,-.456,6.858);dash(-.984,-.449,6.483);
  loop(-1.119,5.594,.571,.426);
  // 양
  loop(.696,6.695,.488,.453);
  stem(1.482,6.105,7.393);
  dash(1.521,2.061,6.891);dash(1.481,2.074,6.498);
  loop(1.147,5.586,.563,.428);
}

// The arched reveal is a real, shallow vault in front of the glazing.
// A repeated patch follows arc length along the soffit and continues down
// the flat jambs. No rectangular window projects through the outer curve.
function entrance(m) {
  const z=13.81,glassZ=11.173,r=4.132,h=7.162;
  const n=m.near?30:14;
  // Keep one planar stone pattern over the curved spandrels. Starting a
  // new tile on each arc segment produces visible wedges above the vault.
  const seam=11.626;
  const stoneUV=([x,y])=>[(x+r)/(2*r),(y-h)/(seam-h)];
  if(m.near)m.wall([-r,seam,z],[r,seam,z],[-r,18.655,z],[r,18.655,z],wall,TEX.stone,8,13);
  const arch=(i,radius,v)=>[radius*cos(i*PI/n),h+radius*sin(i*PI/n),v];
  for(let i=0;i<n;i++){
    const a=arch(i,r,z),b=arch(i+1,r,z),u=arch(i,r,glassZ),v=arch(i+1,r,glassZ);
    if(m.near){
      const j=i%5;
      m.face(a,b,v,u,white,TEX.clock,[uv(160,3+j*16.8),uv(160,3+(j+1)*16.8),
        uv(252,3+(j+1)*16.8),uv(252,3+j*16.8)]);
      const strip=[a,b,[b[0],seam,z],[a[0],seam,z]];
      m.face(...strip,wall,TEX.stone,strip.map(stoneUV));
    }else{
      m.face(a,b,v,u,stoneGrey);
      m.face(a,b,[b[0],18.655,z],[a[0],18.655,z],wall);
    }
    const f=arch(i,r,z+.145),q=arch(i+1,r,z+.145);
    m.face(a,b,q,f,cream);
    m.face(f,q,arch(i+1,5.04,z+.145),arch(i,5.04,z+.145),i%3?ivory:0xefece2,TEX.clock,halo);
    m.face(u,v,arch(i+1,3.61,glassZ),arch(i,3.61,glassZ),ivory);
    if(m.near){
      m.face(arch(i,5.006,z+.16),arch(i+1,5.006,z+.16),
        arch(i+1,5.172,z+.16),arch(i,5.172,z+.16),white,TEX.clock,bead);
      m.beam(arch(i,5.187,z+.083),arch(i+1,5.187,z+.083),.128,ivory);
      m.beam(arch(i,3.68,glassZ+.108),arch(i+1,3.68,glassZ+.108),.172,cream);
    }
  }
  const level=.471;
  for(const s of pair){
    const x=s*r;
    if(m.near){
      for(let j=0;j<3;j++){
        const b=h*(j/3),t=h*((j+1)/3);
        m.face([x,b,z],[x,b,glassZ],[x,t,glassZ],[x,t,z],white,TEX.clock,coffer);
      }
      for(let i=0;i<13;i++){
        const a=.12+i*(h-.12)/13,b=.12+(i+1)*(h-.12)/13;
        const l=s*5.006,d=s*5.172,f=z+.16;
        m.face([l,a,f],[l,b,f],[d,b,f],[d,a,f],white,TEX.clock,bead);
      }
      m.box(s*5.218,z+.078,.112,.214,.132,h,ivory);
    }else m.face([x,0,z],[x,0,glassZ],[x,h,glassZ],[x,h,z],stoneGrey);
    m.box(s*(r+4.988)/2,z+.052,5.092-r,.194,.046,h,ivory);
    panel(m,s*(r+4.988)/2,z+.191,5.092-r,.434,h,halo,ivory);
    m.box(s*3.891,glassZ+.037,.543,.138,.013,h,cream);
    m.box(s*4.658,z+.023,1.17,.396,-.134,.434,stoneGrey);
    for(const y of [1.47,6.156])sash(m,s*6.712,z,.747,y,2.22,y>5);
  }
  const radius=3.653;
  const pane=(x,y)=>[x,y,glassZ-.049];
  for(let i=0;i<n;i++){
    const a=radius*cos(i*PI/n),b=radius*cos((i+1)*PI/n);
    m.face(pane(b,4.23),pane(a,4.23),pane(a,h+arcY(radius,a)),pane(b,h+arcY(radius,b)),
      i%3?glass:0x3e4c51);
  }
  m.box(0,11.377,7.5,.515,level-.044,3.473,cream);
  m.box(0,11.723,6.059,.777,level-.037,3.497,ivory);
  m.box(0,11.81,6.753,1.07,3.236,3.514,ivory);
  m.box(0,11.239,7.53,.229,3.4,4.584,cream);
  panel(m,0,12.157,4.422,level,3.095,null,0x242d2f);
  m.rect(0,11.595,6.136,1.25,3.516);
  m.rect(0,11.39,7.56,.594,3.43);
  m.box(0,12.727,8.211,3.013,-.195,level,ash,0,1,1,0xd3ccc1);
  m.tread(0,12.727,8.211,3.013,level);
  steps(m,14.2335,8.211,.397,3,level/3);
  if(m.near){
    for(let j=-4;j<=4;j++){
      const x=.812*j;
      m.box(x,glassZ+.073,.088,.171,4.548,h+arcY(radius,x),0xaeb0a8);
    }
    for(const y of [5.34,7.24,8.97,10.003]){
      const w=2*arcY(radius,max(0,y-h));
      m.box(0,glassZ+.001,w,.099,y,y+.047,0x899490);
    }
    letters(m,glassZ+.348);
    for(const s of pair){
      m.box(s*2.248,12.164,.138,.117,level,3.196,ash);
      m.box(s*.81,11.63,1.545,.145,3.598,4.512,ash);
      panel(m,s*.81,11.741,1.45,3.674,4.445,null,0x7c2c23);
      for(const y of [3.711,4.394])panel(m,s*.81,11.765,1.383,y,y+.025,null,brass);
      for(const u of pair)panel(m,s*.81+u*.683,11.765,.028,3.711,4.402,null,brass);
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.733;
      const s=j%2?-1:1;
      panel(m,x,12.208,.695,level+.105,3.022,null,j%2?0x405053:0x343f43);
      m.box(x-.356,12.279,.067,.113,level,3.091,0x9c9d94);
      m.box(x,12.256,.716,.104,level,level+.194,0x777773);
      m.box(x,12.259,.729,.078,2.567,2.636,ash);
      m.box(x+s*.235,12.34,.044,.057,1.342,1.839,0xd0b27b);
    }
    m.box(0,12.293,4.648,.14,3.04,3.153,ash);
  }
  // The original gold name panel remains separate from the small red
  // station letters mounted directly on the upper glass.
  nameboard(m,14.096,5.064,13.389,1.773);
  if(m.near){
    for(const s of pair){
      m.box(s*2.592,14.087,.14,.193,13.27,15.254,brass);
      for(const y of [13.419,15.083])panel(m,s*2.417,14.236,.187,y-.093,y+.094,wheel);
    }
    for(const y of [13.345,15.205])m.box(0,14.099,5.24,.123,y-.052,y+.052,brass);
  }
}

function wing(m,side) {
  const q=side>0?9.083:-9.4,x=side>0?24.898:-25.15;
  // Adjacent OSM column centres are about 3.71 m apart. The ninth
  // column is followed by a solid, three-storey corner bay.
  for(let j=0;j<9;j++){
    const u=q+side*j*3.71,v=u+side*1.855;
    column(m,u,17.667);
    if(j!==8){
      // Photographs at night show warm light on the masonry behind
      // the columns and a pale, narrow ribbon below the cornice.
      if(m.near)for(const q of pair)panel(m,v+q*.9275,13.899,1.855,.027,11.716,wash);
      sash(m,v,13.936,1.497,1.305,3.196,j%3===1,true);
      sash(m,v,13.936,1.544,6.302,4.364,j%3!==1,true);
    }
  }
  m.box(x,15.86,33.747,5.676,11.716,12.374,0xcab597);
  m.rect(x,15.86,33.627,5.676,14.209,11.716);
  m.box(x,16.29,33.711,4.622,12.309,13.47,0xd5c6ab);
  m.box(x,16.624,33.935,4.876,13.396,13.652,shadow);
  m.box(x,16.432,34.098,5.713,13.612,13.923,cream);
  m.box(x,16.437,34.239,5.867,13.871,14.104,roof);
  if(m.near){
    dentils(m,x,19.129,33.813,13.384,.51,.518,true);
    m.box(x,18.693,33.637,.124,12.441,12.523,0x9a876c);
    m.box(x,18.768,33.464,.073,11.727,11.806,brass);
    panel(m,x,18.831,33.473,11.662,11.732,light,cream);
    for(let j=0;j<8;j++){
      const v=q+side*(j+.5)*3.71;
      panel(m,v,18.787,2.55,11.831,12.241,halo,0xcab597);
    }
    m.box(x,18.284,32.924,.181,14.106,14.219,metal);
    for(let j=0;j<9;j++)m.box(q+side*(j+.5)*3.71,16.28,.331,5.19,11.561,11.85,ash);
  }
}

// Three ranks of narrow windows and the white pedimented side entrance
// are visible in oblique views. The middle rank is inset between pilasters.
function corner(m,s) {
  const x=s*48.651;
  stone(m,s*47.779,0,12.527,37.02,-.458,13.174);
  m.rect(s*47.779,0,12.527,37.02,14.12);
  for(const [z,d]of [[-13.959,9.104],[12.757,11.507]]){
    stone(m,s*54.788,z,1.821,d,-.45,13.194);
    m.rect(s*54.788,z,1.821,d,14.12);
  }
  for(const dir of [0,180])at(m,x,0,dir,()=>{
    pediment(m,0,18.51,.306);
    sash(m,0,18.51,1.687,6.484,1.935);
    sash(m,0,18.51,1.687,10.12,1.832,true);
  });
  m.box(x,0,14.54,37.435,12.274,13.601,0xd7c9b4);
  m.box(x,0,15.017,38.079,13.361,13.762,shadow);
  m.box(x,0,15.231,38.493,13.665,13.919,ash);
  m.box(x,0,15.487,38.825,13.871,14.151,roof);
  if(m.near)for(const d of pair)at(m,x,0,d>0?0:180,()=>dentils(m,0,19.19,13.87,13.473,.47));
  at(m,0,0,-s*90,()=>{
    const front=55.699,back=54.0425;
    for(let j=0;j<4;j++){
      const u=-s*(-6.672+j*3.645);
      stone(m,u,54.796,1.632,1.784,-.37,12.542);
      m.rect(u,54.796,1.632,1.784,12.542);
      if(m.near)m.box(u,54.879,2.063,1.991,11.583,12.121,ash);
      if(m.near)panel(m,u,55.945,1.013,11.645,12.043,wheel);
    }
    for(const [j,q] of [-15.79,-12.14,-8.49,-4.85,-1.2,2.45,6.09,10.13,14.5].entries()){
      const u=-s*q,z=(j>=2&&j<=6)?back:front;
      if(j===4)pediment(m,u,z,.241,true);
      else sash(m,u,z,1.421,1.056,3.39,j===2||j===7);
      sash(m,u,z,1.536,6.032,1.892,j%3===0);
      sash(m,u,z,1.536,9.812,1.887,j%3===1);
    }
    dentils(m,0,56.271,37.92,13.431,.448);
  });
}

// Small, static bronze figures at the two roof corners. No named subjects.
function rooftop(m,x,z,b,coat) {
  const bronze=0x684638,shade=0x513a31;
  m.box(x,z,1.401,1.12,b-.087,b+.212,cream);
  if(!m.near){
    m.ring(x,z,.347,.193,b+.212,.24,.195,b+2.18,shade,6);
    m.disc(x,z,.169,b+2.13,b+2.57,bronze,6);
    return;
  }
  at(m,x,z,coat?-9:12,()=>{
    const y=b+.184;
    for(const s of pair){
      const a=[s*.132,y+1.02,-.032],k=[s*.183,y+.612,s*.087],f=[s*.228,y+.153,s*.083];
      m.beam(a,k,.226,shade,6);m.beam(k,f,.166,bronze,6);
      m.box(s*.228,s*.083+.044,.191,.361,y,y+.156,shade);
    }
    if(coat)m.ring(0,0,.42,.273,y+.347,.254,.191,y+1.2,bronze,8);
    else m.ring(0,0,.297,.192,y+.91,.24,.189,y+1.28,shade,8);
    m.ring(0,0,.226,.159,y+1.145,.359,.213,y+1.838,bronze,8);
    m.ring(0,0,.343,.206,y+1.799,.125,.106,y+1.965,bronze,8);
    m.disc(0,0,.108,y+1.942,y+2.047,shade,8);
    m.ring(0,.018,.116,.117,y+2.016,.169,.164,y+2.249,bronze,8);
    m.ring(0,0,.176,.175,y+2.221,.082,.09,y+2.359,shade,8);
    m.beam([.283,y+1.746,0],[.476,y+1.423,-.024],.136,bronze,6);
    m.beam([.476,y+1.423,-.024],[.294,y+1.229,.139],.129,bronze,6);
    m.beam([-.31,y+1.736,0],[-.432,y+1.398,.043],.146,bronze,6);
    m.beam([-.432,y+1.398,.043],[-.409,y+1.046,.178],.121,bronze,6);
    if(coat)m.ring(-.41,.13,.177,.134,y+.703,.194,.159,y+1.123,shade,6);
  });
}

function hall(m) {
  stone(m,0,-2.332,83.24,26.874,-.467,13.691);
  m.rect(0,-2.332,83.24,26.874,14);
  stone(m,0,-.516,37.942,23.309,13.46,18.725);
  m.rect(0,.745,37.96,26.132,19.483,13.254);
  for(const s of pair)m.box(s*30.311,-1.351,22.803,29.772,12.205,13.914,ash,0,1,1,roof);
  for(const s of pair){
    stone(m,s*11.579,12.401,14.784,2.818,-.451,18.708);
    stone(m,s*30.309,12.412,22.695,2.786,-.463,12.577);
    m.rect(s*22.873,12.394,37.482,2.832,14);
    wing(m,s);
    corner(m,s);
  }
  entrance(m);
  m.rect(0,12.461,8.26,2.71,19.483,7.162);
  // A low parapet seen in front of the octagonal stair drum.
  m.box(0,.771,38.155,26.363,17.746,18.703,cream);
  m.box(0,.758,38.402,26.743,18.645,18.837,stoneGrey);
  m.box(0,.745,38.647,26.99,18.741,19.253,ivory);
  m.box(0,.746,38.981,27.254,19.186,19.458,cream,0,1,1,ash);
  if(m.near){
    for(let j=-4;j<=4;j++)panel(m,j*4.233,13.995,4.233,17.911,18.551,keyBand);
    panel(m,0,14.289,38.532,18.748,19.236,halo,ivory);
    for(const a of [0,180])at(m,0,.745,a,()=>dentils(m,0,13.631,38.548,18.826,.26,.616));
    for(const a of [-90,90])at(m,0,.745,a,()=>dentils(m,0,19.377,26.932,18.826,.23,.616));
  }
  for(const s of pair)rooftop(m,s*17.87,13.421,19.458,s===1);

  // Round return colonnade. The central rear doors and the upper row of
  // windows are inferred from the rhythms visible on the platform edges.
  at(m,0,0,180,()=>{
    m.box(0,16.901,83.42,3.657,11.451,12.368,ash);
    m.box(0,17.514,83.466,3.166,12.324,13.514,wall);
    m.box(0,17.364,83.796,3.659,13.482,13.828,cream);
    m.box(0,17.475,83.456,3.711,13.792,14.084,roof);
    m.rect(0,16.9,83.4,3.69,14.082,11.451);
    for(const s of pair){
      for(let j=0;j<9;j++){
        const u=s*(9.224+3.71*j);
        column(m,u,17.616,true);
        if(j<8){
          sash(m,u+s*1.855,15.769,1.549,1.261,3.498,j%2);
          sash(m,u+s*1.855,15.769,1.614,6.326,3.967,j%3===1);
        }
      }
      pediment(m,s*5.714,15.769,.233);
      sash(m,s*5.714,15.769,1.764,6.237,3.697,true);
    }
    panel(m,0,15.823,6.453,.281,3.71,null,glass);
    if(m.near){
      for(let i=-3;i<=3;i++)m.box(i*1.063,15.885,.108,.161,.241,3.793,cream);
      for(const t of [.274,2.841,3.646])m.box(0,15.964,6.556,.181,t,t+.102,ash);
      for(let i=-1;i<=1;i++)sash(m,i*2.39,15.769,1.913,5.306,4.431,i!==0,true);
      dentils(m,0,19.251,82.963,13.529,.342,.712);
    }
    m.box(0,16.883,8.172,2.345,3.725,4.144,ash);
    m.rect(0,16.883,8.172,2.345,4.144,3.725);
    m.box(0,16.819,7.682,2.192,-.216,.296,stoneGrey);
    m.tread(0,16.819,7.682,2.192,.296);
    steps(m,17.915,7.682,.417,2,.148);
  });
}

// Radii here are distances to a face, not to a vertex. This keeps the
// four clock centres aligned with the game's existing eight moving hands.
const octAngle=PI/8;
function drum(m,r,b,q,t,c,blocks=false,lit=false) {
  const p=(i,u,y)=>[u*cos((2*i+1)*octAngle)/cos(octAngle),y,u*sin((2*i+1)*octAngle)/cos(octAngle)];
  for(let i=0;i<8;i++){
    const a=p(i,r,b),d=p(i+1,r,b),e=p(i+1,q,t),f=p(i,q,t);
    if(m.near&&blocks)m.wall(a,d,f,e,c,TEX.stone,r*.846,(t-b)/.58);
    else if(lit)m.face(a,d,e,f,c,TEX.clock,halo);
    else m.face(a,d,e,f,c);
  }
}
function octagon(m,r,b,t){
  m.block(Array.from({length:8},(_,i)=>[r*cos((2*i+1)*octAngle)/cos(octAngle),
    r*sin((2*i+1)*octAngle)/cos(octAngle)]),t,b);
}

function lunette(m,z,y) {
  const n=m.near?12:6,r=2.384;
  panel(m,0,z,2*r,y-.197,y+.048,null,glass);
  const p=(j,d)=>[d*cos(j*PI/n),y+d*sin(j*PI/n),z];
  for(let i=0;i<n;i++){
    m.tri(p(i,r),p(i+1,r),[0,y,z],glass);
    m.face(p(i,r),p(i+1,r),p(i+1,r+.305),p(i,r+.305),ivory);
  }
  if(m.near){
    for(let j=-3;j<=3;j++){
      const x=j*.587;
      panel(m,x,z+.105,.084,y-.168,y+arcY(r,x),null,ash);
    }
    panel(m,0,z+.12,4.475,y+.85,y+.941,null,ash);
  }
}

function clockTower(m) {
  // Terrace below the dials. The single illustrated pair is on the
  // forward face only and uses precisely the existing station artwork.
  octagon(m,10.22,19.364,26.49);
  drum(m,10.154,19.34,10.154,25.252,0xe2c59d,true);
  drum(m,10.17,25.217,10.396,25.599,ivory);
  drum(m,10.395,25.582,10.424,25.825,cream);
  drum(m,10.424,25.825,8.102,25.848,0xb4aa98);
  m.box(0,10.468,9.923,1.385,19.297,25.521,ivory);
  pictures(m,11.409,19.875,5.186);
  for(let j=0;j<8;j++)at(m,0,0,j*45,()=>{
    const w=8.351;
    if(j)lunette(m,10.221,19.8);
    if(m.near){
      m.box(0,10.086,w,.207,26.415,26.633,ash);
      for(let i=-6;i<=6;i++)batten(m,i*.596,10.032,.21,25.81,26.416,.172,cream);
      m.box(w/2,10.051,.473,.492,25.741,26.887,ash);
      m.disc(w/2,10.051,.247,26.844,27.264,brass,6);
    }
  });
  // A stepped collar behind the stone balustrade.
  drum(m,8.269,25.687,8.271,27.129,ash);
  drum(m,8.271,27.129,8.534,27.552,cream);
  drum(m,8.532,27.548,8.245,27.765,stoneGrey,false,true);
  drum(m,8.245,27.765,8.208,28.879,wall,false,true);
  drum(m,8.208,28.879,8.39,29.259,ash);
  drum(m,8.39,29.259,7.682,29.442,cream);
  drum(m,7.682,29.442,7.682,36.632,wall,true);
  octagon(m,8.279,26.49,37.409);
  for(let j=0;j<8;j++)at(m,0,0,j*45,()=>{
    const z=7.731;
    panel(m,0,z,5.285,29.977,35.817,null,glass);
    if(j%2===0)panel(m,0,7.91,5.193,30.4035,35.5965,dial);
    if(!m.near)return;
    m.box(-3.189,7.698,.756,.732,29.33,36.352,wall,TEX.stone,.92,.556);
    m.box(-3.189,7.69,.972,.969,35.771,36.255,ash);
    panel(m,-3.189,8.214,.614,35.81,36.214,wheel);
    // Oblique faces have three large panes. A low stone rail crosses
    // the sill of every opening, including the four clock faces.
    for(const s of pair)m.box(s*2.73,7.789,.181,.294,29.835,35.952,cream);
    for(const s of pair)batten(m,s*.896,z+.014,.126,30.036,35.868,.09,ash);
    for(const t of [30.106,32.636,34.971,35.778])panel(m,0,z+.085,5.281,t,t+.091,null,ash);
    m.box(0,7.879,5.724,.271,29.921,30.184,ivory);
    for(let k=-5;k<=5;k++)batten(m,k*.487,7.794,.126,29.392,29.99,.118,cream);
    for(let i=0;i<8;i++){
      const x0=5.45*(i/8-.5),x1=5.45*((i+1)/8-.5);
      const p=x=>[x,35.816+.295*(1-(x/2.73)**2),7.994];
      m.beam(p(x0),p(x1),.192,ivory);
    }
    dentils(m,0,8.718,6.964,36.697,.642,.429);
  });
  drum(m,7.682,36.632,8.334,36.702,cream);
  drum(m,8.334,36.702,8.884,36.967,ivory);
  drum(m,8.884,36.967,8.921,37.269,cream,false,true);
  drum(m,8.921,37.269,9.129,37.423,shadow);
  drum(m,9.129,37.423,5.83,37.767,roof);
  drum(m,5.83,37.767,1.013,38.638,0x675f55);
  for(let j=0;j<8;j++)at(m,0,0,j*45+22.5,()=>{
    const a=[0,38.66,1.029],q=[0,37.829,6.31],p=[0,37.576,9.753];
    if(m.near)m.beam(q,p,.21,0x584e42);
    m.beam(p,[0,38.116,10.085],.249,0x564b40);
    if(m.near)m.beam(a,q,.174,0x453e38);
  });
  // Brass ball and openwork terminal at the mapped 41 m summit.
  m.ring(0,0,1.161,1.161,38.562,.357,.357,38.9,shadow,8);
  m.ring(0,0,.393,.393,38.864,.62,.62,39.326,0x795b41,10,null);
  m.ring(0,0,.62,.62,39.326,.278,.278,39.743,0x7e6146,10);
  m.disc(0,0,.148,39.708,40.656,brass,8);
  m.ring(0,0,.113,.113,40.458,.239,.239,40.914,shadow,8);
  if(m.near)for(let j=0;j<6;j++){
    const a=j*PI/3;
    m.beam([.102*cos(a),40.646,.102*sin(a)],[.194*cos(a),41,.194*sin(a)],.059,brass);
  }
}

// Reference levels from the rendered Pyongui Line. The surveyed line
// drifts 44 cm across this apron. Keep 1.85 m to the nearest rail axis,
// including at the ends. The five risers and the 31 cm height above
// rail are estimates from the doors and the people on the platform.
function platforms(m){
  const grey=0xaca99e,stone=0xd4cec1,rim=0xe4dfcb;
  const left=-82.13,right=79.87,x=(left+right)/2,w=right-left;
  const access=-47.19,edge=-59.323,step=.414,base=.148,level=1.028;
  const island=[-80.577,-72.649];
  if(!m.near){
    m.face([left,level,edge],[right,level,edge],[right,level,access],[left,level,access],grey);
    m.face([left,level,island[0]],[right,level,island[0]],[right,level,island[1]],[left,level,island[1]],grey);
    return;
  }
  // Paved approach from the old station hall. Full-width stairs leave
  // the centre and both ends accessible on foot.
  const b=-22.618;
  m.box(x,(access+b)/2,w,b-access,-.31,base-.04,0x968f84);
  m.wall([left,base,b],[right,base,b],[left,base,access],[right,base,access],0xb5b2aa,TEX.paving,95,15);
  m.tread(x,(access+b)/2,w,b-access,base);
  for(let j=0;j<5;j++){
    const top=base+(level-base)*(j+1)/5,z=access-step*(j+.5);
    m.box(x,z,w,step,-.31,top,j%2?grey:0xbab7ae);
    m.tread(x,z,w,step,top);
    m.box(x,z+.145,w,.094,top-.023,top+.017,stone);
  }
  function slab(a,b,edges){
    const z=(a+b)/2;
    m.box(x,z,w,b-a,-.77,level-.053,0x827e73);
    m.wall([left,level,b],[right,level,b],[left,level,a],[right,level,a],
      0xbab9b1,TEX.paving,41,Math.round((b-a)*.5));
    m.tread(x,z,w,b-a,level);
    for(const d of edges){
      const u=d>0?b:a;
      m.box(x,u-d*.254,w,.518,level-.25,level+.013,stone);
      m.box(x,u-d*.626,w,.079,level,level+.019,rim);
      for(let i=1;i<27;i++){
        const h=left+i*6;
        m.face([h,level+.032,u],[h+.038,level+.032,u],
          [h+.038,level+.032,u-d*.52],[h,level+.032,u-d*.52],0x857b6c);
      }
    }
    // Broad shallow landings at each end of the raised platform.
    for(const s of pair)for(let j=0;j<5;j++){
      const h=level-.176*(j+1),l=x+s*(w/2+(j+.5)*step);
      m.box(l,z,step,b-a,-1.25,h,grey);
      m.tread(l,z,step,b-a,h);
    }
  }
  slab(edge,access-step*5,[-1]);
  slab(island[0],island[1],pair);
  // The square column plinths reappear above the raised floor.
  for(let i=0;i<25;i++){
    const u=-181.93+13.5*i;
    if(u<left||u>right)continue;
    for(const z of [-56.431,-74.315,-78.427]){
      m.box(u,z,.757,.747,level-.015,level+.782,0x948f84);
      m.box(u,z,.781,.779,level+.772,level+.844,stone);
    }
  }
}

// The long surveyed roof is w448165311. The platform photographs show
// two different levels, a light trussed train shed and a lower concrete
// island canopy. Both remain open over the mapped rails.
function shed(m) {
  const x=-18.857,w=340.656,steel=0x6d7272,truss=0x4b5257;
  const eave=13.091,top=15,middle=-45.63;
  const left=x-w/2,right=x+w/2;
  const edge=(s,u,y=eave)=>[u,y,middle+s*19.897];
  for(const s of pair){
    const a=edge(s,left),q=edge(s,right);
    const c=[right,top,middle],d=[left,top,middle];
    m.face(a,q,c,d,s>0?0x909997:0x7e878a);
    m.face(up(a,-.273),up(q,-.273),q,a,steel);
    if(m.near){
      m.wall(up(a,-.265),up(q,-.265),up(d,-.265),up(c,-.265),0x686d70,TEX.panel,92,12);
    }
  }
  for(const u of [left,right])m.tri(edge(1,u),edge(-1,u),[u,top,middle],steel);
  m.box(x,-25.918,w,.358,12.12,12.927,steel);
  m.box(x,-65.262,w,.418,12.162,12.877,steel);
  m.rect(x,middle,w,39.794,top,11.254);
  const island=-73.379;
  platforms(m);
  m.box(-16.595,island,335.77,14.71,5.678,6.07,0xc3beb0,0,1,1,0x939790);
  m.rect(-16.595,island,335.77,14.71,6.07,5.678);
  for(let i=0;i<25;i++){
    const u=-181.93+13.5*i;
    for(const a of [-27.881,-56.431,-74.315,-78.427]){
      const main=a>-60,t=main?12.649:5.796;
      if(m.near){
        // Omit faces concealed inside the base and the canopy.
        const c=main?0xb2afaa:0xcac4b5;
        for(const s of pair){
          const v=a+s*.312,h=u+s*.298;
          m.face([u-.298,.82,v],[u+.298,.82,v],[u+.298,t,v],[u-.298,t,v],c);
          m.face([h,.82,a-.312],[h,.82,a+.312],[h,t,a+.312],[h,t,a-.312],c);
        }
      }else{
        // Keep the full support rhythm while the detail stream loads.
        panel(m,u,a,.628,-1.221,t,null,ash);
        m.face([u,-1.221,a-.31],[u,-1.221,a+.31],[u,t,a+.31],[u,t,a-.31],ash);
      }
      m.rect(u,a,.779,.774,t);
      if(!m.near)continue;
      m.box(u,a,.764,.752,-1.228,.89,0x918e88);
      if(main)m.box(u,a,.849,.846,11.159,11.877,steel);
    }
    if(!m.near)continue;
    m.box(u,middle,.341,39.42,11.586,11.888,truss);
    for(const z of [-32.399,-50.638])m.face([u-.144,11.542,z-.72],[u+.144,11.542,z-.72],
      [u+.144,11.542,z+.72],[u-.144,11.542,z+.72],white,TEX.clock,light);
    const point=k=>[u,k%2?11.808:12.633+(7-abs(7-k))*.219,-65.212+k*2.801];
    for(let k=0;k<14;k++){
      const a=point(k),b=point(k+1);
      // A pair of thin webs keeps the truss legible from both the
      // platform and the ends of the long shed.
      const across=([x,y,z])=>[x+.137,y,z];
      m.face(a,b,up(b,.159),up(a,.159),steel);
      m.face(a,b,across(b),across(a),truss);
    }
    if(i<24)for(const z of [-27.881,-56.431]){
      const nodes=k=>[u+2.25*k,k%2?11.412:12.589,z];
      for(let k=0;k<6;k++){
        const a=nodes(k),b=nodes(k+1);
        m.face(a,b,up(b,.177),up(a,.177),steel);
      }
    }
  }
  if(!m.near){
    m.face([-82.13,.148,-47.19],[79.87,.148,-47.19],
      [79.87,.148,-22.618],[-82.13,.148,-22.618],0xb5b2aa);
    return;
  }
  for(const z of [-27.881,-56.431])m.box(x,z,w,.339,11.286,11.625,truss);
  for(let i=0;i<15;i++){
    const z=-64.821+2.748*i,h=14.641-abs(middle-z)*.097;
    m.box(x,z,w,.207,h-.163,h,steel);
  }
  for(const u of [-60.43,61.07]){
    at(m,u,-42.684,-90,()=>{
      for(const s of pair)m.box(1.461*s,0,.057,.058,8.8,11.768,steel);
      m.box(0,0,3.593,.188,7.489,8.884,metal);
      for(const a of [0,180])at(m,0,0,a,()=>panel(m,0,.129,3.475,7.54,8.827,patch(202,159,50,21)));
    });
  }
}

export function station(m) {
  stationTaxis(m);
  m.frame(0,0,-PI/2,()=>{
    hall(m);
    clockTower(m);
    at(m,0,0,-.344,()=>shed(m));
  });
}

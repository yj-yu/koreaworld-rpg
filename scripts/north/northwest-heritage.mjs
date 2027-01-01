// The south gate of Yongbyon and two temple courts on Mt Yaksan.
// OSM anchors and photo references in the site directory. Elevations are
// local estimates. Only the exterior, steps and open galleries are modelled.
import { PI, TAU, DEG, TEX, sin, cos, mix, tint } from './model-kit.mjs';

const pair=[-1,1], ink=TEX.dorm;
const granite=0xcdc5b2, aged=0xada591, sand=0xd1b48e, lime=0xf2e7d2;
const red=0x9d4035, chestnut=0x723325, jade=0x38685e, sage=0x638472;
const gold=0xd6ac69, midnight=0x383539, charcoal=0x51535a, white=0xffffff;
const noise=x=>{const t=sin(x*9.176+77.24)*8374.2;return t-Math.floor(t);};
const up=([x,y,z],h)=>[x,y+h,z];
function uv(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const gateTop=uv(4,4,135,32), gateBase=uv(144,4,81,32), mask=uv(229,4,23,32);
const chonjuPlaques=[4,88,172].map(x=>uv(x,41,79,28));
const daeung=uv(4,74,79,28), pogwang=uv(88,74,79,28);
const blossom=uv(172,74,79,28), lattice=uv(4,108,38,87), green=uv(47,108,38,87);
const guardian=uv(90,108,79,87), dragon=uv(172,108,79,87);
const rafters=uv(4,200,111,23), tiles=uv(4,228,111,23), rubble=uv(120,200,131,51);

function panel(m,x,z,w,y,t,art,c=white) {
  const u=x-w/2,v=x+w/2;
  m.face([u,y,z],[v,y,z],[v,t,z],[u,t,z],c,art?ink:0,art??undefined);
}

function plaque(m,z,y,w,art) {
  const h=w*(art===gateTop ? .232 : art===gateBase ? .394 : .369);
  m.box(0,z,w+.14,.143,y-h/2-.07,y+h/2+.07,0x39231b);
  panel(m,0,z+.104,w,y-h/2,y+h/2,art);
  if(m.near)for(const s of pair) {
    m.box(0,z+.081,w+.126,.044,y+s*(h/2+.034)-.031,y+s*(h/2+.034)+.031,0x8a5835);
    m.box(s*(w/2+.036),z+.081,.061,.046,y-h/2,y+h/2,0x72543a);
  }
}

// Each wall uses short, staggered courses, distinct from the long dressed
// stones of the thresholds. Leave the capping surface free of coplanar trim.
function masonry(m,x,z,w,d,b,t,cap=aged,shade=white) {
  const corners=[[x-w/2,b,z+d/2],[x+w/2,b,z+d/2],[x+w/2,b,z-d/2],[x-w/2,b,z-d/2]];
  const top=corners.map(p=>up(p,t-b));
  for(let i=0;i<4;i++){
    const a=corners[i],v=corners[(i+1)%4];
    const n=m.near?Math.max(1,Math.round((i%2?d:w)/3.66)):1;
    const rows=m.near?Math.max(1,Math.round((t-b)/1.46)):1;
    const p=(s,r)=>up(mix(a,v,s/n),(t-b)*r/rows);
    for(let k=0;k<n;k++)for(let j=0;j<rows;j++)
      m.face(p(k,j),p(k+1,j),p(k+1,j+1),p(k,j+1),tint(shade,.918+.082*noise(j+k*21+x)),ink,rubble);
  }
  m.face(...top,cap);
}

function floor(m,x,z,w,d,b,t,color=granite,texture=TEX.paving) {
  // The game uses the highest surface at each point. The arch therefore
  // gets only the through path, not a second walk surface above its vault.
  if(texture===rubble)masonry(m,x,z,w,d,b,t,color);
  else m.box(x,z,w,d,b,m.near&&texture?t-.024:t,color,m.near&&texture?TEX.stone:0,1.06,.42);
  m.tread(x,z,w,d,t);
  if(!m.near||!texture||texture===rubble)return;
  const a=x-w/2,c=x+w/2,l=z-d/2,r=z+d/2;
  m.wall([a,t,r],[c,t,r],[a,t,l],[c,t,l],color,texture,w/1.17,d/.86);
}

// z marks the top landing. All stair flights descend towards local +Z.
// Long flights can be split by intermediate landings in the run list.
function steps(m,x,z,w,b,t,runs,rail=false,flare=0) {
  const h=(t-b)/runs.length;
  let v=z;
  for(const [i,d] of runs.entries()){
    // On a stepped plinth each lower course wraps around both sides
    // of the previous one, so the outer corners can be climbed as well.
    const y=t-i*h,width=w+2*i*flare,start=flare?z:v,depth=v+d-start;
    m.box(x,start+depth/2,width,depth,b-.075,y,tint(granite,.93+.089*noise(i+x)),m.near?TEX.stone:0,1.12,.33);
    m.tread(x,start+depth/2,width,depth,y);
    if(m.near){
      const n=Math.round(width/1.17);
      for(let j=1;j<n;j++)m.box(x+width*(j/n-.5)+(i%2 ? .09 : -.09),v+d/2,.036,d-.036,y-.1,y+.023,0x988d79);
    }
    v+=d;
  }
  if(!rail)return;
  for(const s of pair){
    const u=x+s*(w/2+.145);
    let p=z;
    for(const [i,d] of runs.entries()){
      const y=t-i*h;
      m.box(u,p+d/2,.31,d,b-.095,y+.112,aged);
      p+=d;
    }
    m.beam([u,t+.271,z],[u,b+.272,v],.284,granite);
    for(const [q,y] of [[z,t],[v,b]]){
      m.box(u,q,.35,.35,y-.17,y+.42,aged);
      m.ring(u,q,.226,.226,y+.41,.097,.097,y+.583,granite,6);
    }
    m.rect(u,(v+z)/2,.31,v-z+.28,t+.58);
  }
}
const flight=(n,d)=>Array(n).fill(d);

// A short exposed riser can be lower than the collision probe but too
// high to be a stair. Add the stone coping just inside its upper edge,
// leaving a gap at the actual stairs.
function kerb(m,x,z,length,y,side=false,c=granite,h=.13) {
  const w=side ? .158 : length,d=side?length:.158;
  m.box(x,z,w,d,y-.067,y+h,c,m.near?TEX.stone:0,1.26,.34);
  m.rect(x,z,w,d,y+h);
}


// Crown the low hipped apron with a shorter gable. All four sides share
// the same bowed corner profile. A collar is the hollow lower roof of
// the gate. A plain gable has no apron and runs to the end walls.
function roof(m,w,d,y,h,bow,{gable=false,collar=null,quiet=false}={}) {
  const depth=quiet ? .196 : .316, pitch=quiet ? .227 : .312;
  const hw=w/2,hd=d/2,edge=quiet ? .12 : .22;
  const dz=gable?hd:collar?collar[1]:hd*.414;
  const dx=gable?hw:collar?collar[0]:Math.max(hw*.32,hw-hd+dz);
  const knee=gable?0:collar?h:h*.43,tip=gable?bow:collar ? .065 : bow*.43;
  const count=a=>m.near?Math.max(2,Math.round(a/2.28)*2):2;
  const arch=(u,r)=>r*Math.pow(Math.abs(u),2.72);
  const capColor=quiet?0x77766e:0x8d8981;
  function roll(a,b,thick,c=capColor) {
    m.beam(up(a,thick*.34),up(b,thick*.34),thick,c);
  }
  function field(a,b,u,v,low,rise,c1,c2,eaves,side=false) {
    const cols=count(a),rows=m.near?(quiet?2:3):1;
    const p=(i,j)=>{
      const f=i*2/cols-1,t=j/rows;
      return [f*(a+(u-a)*t),low+rise*t*(.57+.43*t)+arch(f,c1+(c2-c1)*t),b+(v-b)*t];
    };
    for(let i=0;i<cols;i++){
      for(let j=0;j<rows;j++){
        const q=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)];
        if(m.near)m.face(...q,tint(white,.95+.05*noise(i-j-a)),ink,tiles);
        else m.face(...q,0x696a69);
        if(m.near)m.face(...q.map(t=>up(t,-depth)).reverse(),quiet?0x56362a:0x3c4741);
      }
      if(!eaves)continue;
      const a0=p(i,0),a1=p(i+1,0);
      m.face(up(a0,-depth),up(a1,-depth),a1,a0,m.near?white:chestnut,m.near?ink:0,rafters);
      if(m.near&&!quiet){
        for(let k=0;k<8;k++){
          const [x,t,z]=mix(a0,a1,(k+.22)/8),r=Math.min(.088,a*.106/cols);
          const q=j=>[x+r*cos(j*TAU/6),t-.018+r*sin(j*TAU/6),z+.035];
          for(let j=1;j<=4;j++)m.tri(q(0),q(j),q(j+1),j<3?0xa6a296:0x878278);
          if(k%2===0){
            const a=up(mix(a0,a1,(k+.684)/8),-.326);
            const b=up(mix(p(i,1),p(i+1,1),(k+.684)/8),-.324);
            m.beam(a,b,.129,k%4?0x734338:0x3b584d);
          }
        }
      }
    }
    if(side)return;
    for(const s of pair){
      const i=s<0?0:cols;
      for(let j=0;j<rows;j++){
        const a0=p(i,j),a1=p(i,j+1);
        roll(a0,a1,edge);
        if(!v)m.face(up(a0,-depth),up(a1,-depth),a1,a0,red);
      }
      if(!eaves||gable||!m.near)continue;
      const [x,t,z]=p(i,0);
      m.ring(x,z,edge*.54,edge*.54,t,edge*.31,edge*.31,t+pitch,capColor,6);
      if(!quiet)m.disc(x,z,.092,t+pitch,t+pitch+.1,midnight,6);
    }
  }
  for(const s of pair)m.frame(0,0,s>0?0:PI,()=>{
    if(!gable)field(hw,hd,dx,dz,y,knee,bow,tip,true);
    if(!collar)field(dx,dz,dx,0,y+knee,h-knee,tip,bow*.39,gable);
    if(!gable)m.frame(0,0,PI/2,()=>field(hd,hw,dz,dx,y,knee,bow,tip,true,true));
  });
  if(collar)return;
  const n=count(dx),end=i=>[(i*2/n-1)*dx,y+h+arch(i*2/n-1,bow*.39),0];
  if(!m.near)m.box(0,0,dx*1.98,2*dz,y+knee-depth,y+knee,0x413b34);
  for(let i=0;i<n;i++)roll(end(i),end(i+1),pitch);
  for(const s of pair){
    const [x,t]=end(s<0?0:n);
    const center=[x,t-depth,0];
    const r=quiet ? .121 : .196;
    m.box(x,0,r*1.13,r*1.74,t-.054,t+pitch*1.07,capColor);
    if(m.near&&!quiet){
      m.beam([x, t+pitch*.61,0],[x+s*.2,t+pitch*1.59,0],r*.79,charcoal);
      m.disc(x+s*.2,0,r*.49,t+pitch*1.51,t+pitch*1.79,0x61594c,6);
    }
    for(const q of pair){
      const steps=m.near?(quiet?2:3):1;
      const p=i=>[x,y+knee+tip+(t-y-knee-tip)*(i/steps)*(.57+.43*i/steps)-depth,q*dz*(1-i/steps)];
      const foot=[x,y+knee-depth-.08,0];
      for(let i=0;i<steps;i++){
        const a=p(i),b=i===steps-1?center:p(i+1);
        m.tri(foot,a,b,chestnut);
        if(m.near)m.beam(a,b,.124,red);
      }
      m.tri(foot,p(0),[x,foot[1],q*dz],red);
    }
    if(m.near&&!quiet)for(let k=-3;k<=3;k++){
      const a=Math.abs(k)*.193;
      m.box(x+s*.043,k*dz*.193,.07,.079,y+knee-depth,
        y+knee-depth+tip+(t-y-knee-tip)*(1-a)*(.57+.43*(1-a)),0x9a4939);
    }
  }
}

// Double cantilevers, coloured end blocks and a narrow painted tie beam.
// Counted perimeter positions include the end post only on the next side.
function frieze(m,span,y,bays,depth=2,shade=white,repeat=0) {
  const tall=depth===3?1.52:depth===1 ? .83 : 1.18;
  const h=y-tall;
  m.box(0,0,span+.14,.366,h,h+.325,tint(jade,shade===white?1:.85));
  m.box(0,.24,span+.63,.43,y-.58,y-.19,0x463e2b);
  if(m.near&&depth>1)m.box(0,-.034,span+.19,.32,h+.299,y-.46,0x483833);
  if(!m.near)return;
  const baysWide=repeat||Math.max(1,Math.round(span/3.36));
  for(let k=0;k<baysWide;k++)
    panel(m,span*((k+.5)/baysWide-.5),.211,span/baysWide,h+.012,h+.31,blossom,shade);
  const n=baysWide*bays;
  for(let i=0;i<n;i++){
    const x=span*(i/n-.5);
    for(let j=0;j<depth;j++){
      const t=h+.32+j*(tall-.52)/depth;
      const d=.54+j*.238;
      m.box(x,d*.5-.05,.164,d+.19,t,t+.184,j%2?red:jade);
      m.box(x,d-.14,.41+.15*j,.188,t+.16,t+.291,j%2?sage:0x8c4936);
      m.beam([x,t+.116,d-.12],[x,t+.24,d+.14],.107,tint(gold,.78));
      const c=j===depth-1?gold:lime;
      m.tri([x-.13,t+.14,d+.119],[x+.13,t+.14,d+.119],[x,t+.324,d+.174],c);
      if(depth>1)for(const s of pair){
        const a=x+s*.086;
        m.face([a,t+.209,d+.133],[a,t+.281,d-.043],[a,t+.258,d-.219],
          [a,t+.163,d-.098],j%2?jade:red);
        m.tri([a,t+.226,d+.106],[a+s*.041,t+.365,d+.073],[a,t+.278,d-.059],c);
      }
    }
  }
}

function cornice(m,w,d,y,bays=2,depth=2,shade=white,front=0,side=0) {
  for(const s of pair){
    m.frame(0,s*d/2,s>0?0:PI,()=>frieze(m,w,y,bays,depth,shade,front));
    m.frame(s*w/2,0,s>0?-PI/2:PI/2,()=>frieze(m,d,y,bays,depth,shade,side));
  }
}

function post(m,x,z,b,t,r=.184,plinth=.197,gate=false) {
  if(plinth){
    if(gate)m.box(x,z,r*2.19,r*2.19,b,b+plinth,0xd4cfca);
    else if(m.near)m.ring(x,z,r*1.5,r*1.5,b,r*1.27,r*1.27,b+plinth,granite,8);
  }
  m.ring(x,z,r,r,b+(m.near||gate?plinth:0),r*.907,r*.907,t,gate?0x844041:red,m.near?10:5,null);
  m.rect(x,z,r*2.13,r*2.13,t,b);
  if(!m.near)return;
  m.ring(x,z,r*.978,r*.978,t-.43,r*.978,r*.978,t-.357,gold,9,null);
  m.ring(x,z,r,r,t-.357,r,r,t-.169,jade,9,null);
  m.box(x,z,r*2.63,r*2.63,t-.18,t+.037,chestnut);
}

function screen(m,x,z,w,b,t,count,art,crossed=false) {
  m.box(x,z,w,.17,b,t,0x662c26);
  const n=m.near?count:1;
  for(let i=0;i<n;i++){
    const d=(w-.18)/n,u=x+(i-(n-1)*.5)*d;
    panel(m,u,z+.111,d,b+.113,t-.113,art);
    if(m.near){
      m.box(u-d/2,z+.128,.059,.095,b+.062,t-.062,jade);
      if(crossed){
        const dw=d-.106,h=(t-b)*.654,start=t-.152-h;
        const p=(f,v,s)=>[u+s*dw*(f-.5),start+v,z+.139];
        for(const s of pair)for(let j=-4;j<10;j++){
          const v=j*h*.114,left=Math.max(0,-v/dw),right=Math.min(1,(h-v-.033)/dw);
          if(right-left<.072)continue;
          m.face(p(left,v+left*dw,s),p(right,v+right*dw,s),p(right,v+right*dw+.033,s),
            p(left,v+left*dw+.033,s),0xb9b68f);
        }
      }
      if(count>1)m.box(u+(i%2?-.36:.36)*d,z+.142,.062,.113,b+(t-b)*.405,b+(t-b)*.471,gold);
    }
  }
  if(m.near)for(const v of [b+.034,t-.04])m.box(x,z+.082,w,.162,v-.064,v+.064,chestnut);
}

function galleryRail(m,x,z,w,y) {
  m.box(x,z,w,.094,y+.79,y+.9,red);
  m.box(x,z,w,.122,y+.078,y+.19,0x395e8a);
  if(m.near){
    const n=Math.max(2,Math.ceil(w/.68));
    for(let i=1;i<n;i++){
      const a=x+w*(i/n-.5);
      m.box(a,z,.087,.088,y+.074,y+.826,i%2?jade:red);
      m.ring(a,z,.118,.118,y+.169,.058,.058,y+.406,0x844539,4,null,PI/4);
      m.box(a,z,.176,.146,y+.638,y+.754,sage);
    }
    for(const c of [-1,1])m.box(x+c*w/2,z,.153,.138,y,y+.93,jade);
  }
  m.rect(x,z,w,.14,y+.91);
}

function tuft(m,x,z,y,rx,rz,h,c,seed) {
  const n=m.near?8:5,a=noise(seed)*PI;
  const p=(k,f,t)=>[x+rx*f*cos(a+k*TAU/n),y+t*h,z+rz*f*sin(a+k*TAU/n)];
  const rim=k=>p(k,.8+.22*noise(k%n+seed),.39+.112*noise(k%n+seed*7));
  for(let i=0;i<n;i++){
    const a=rim(i),b=rim(i+1),color=tint(c,.85+.23*noise(i+seed));
    m.tri(a,b,[x,y,z],tint(color,.8));
    if(!m.near){m.tri(b,a,[x,y+h,z],c);continue;}
    const q=p(i,.6,.83),r=p(i+1,.6,.83);
    m.face(b,a,q,r,color);
    m.tri(r,q,[x-rx*.16,y+h,z+rz*.17],tint(color,1.12));
  }
}

function bush(m,x,z,b,r,seed,flower=false) {
  const c=tint(0x506638,.83+.31*noise(seed));
  tuft(m,x,z,b-.094,r,.84*r,1.28*r,c,seed);
  if(m.near)for(let i=0;i<4;i++){
    const a=TAU*i/4+seed;
    tuft(m,x+.52*r*cos(a),z+.52*r*sin(a),b+.32*r,.58*r,.5*r,
      (.64+.32*noise(seed+i))*r,flower&&i!==1?i%2?0xb14c65:0xd97d94:tint(c,1.18),i);
  }
  m.rect(x,z,2.096*r,1.984*r,b+Math.max(.561,1.234*r));
}

function pine(m,x,z,b,h,r,seed) {
  const c=0x544232,lean=.22*noise(seed);
  m.ring(x,z,h*.036,h*.036,b,h*.009,h*.009,b+h*.964,c,m.near?8:5,null);
  m.rect(x,z,h*.069,h*.069,b+h);
  for(let i=0;i<(m.near?7:4);i++){
    const t=i/(m.near?6:3),a=i*2.36+seed,l=r*(.78-.68*t),u=x+l*cos(a),v=z+l*sin(a);
    const y=b+h*(.438+.394*t)+lean;
    if(m.near)m.beam([x,y-h*.042,z],[u,y+h*.068,v],.087+(1-t)*.067,c,5);
    const size=r*(.8-.266*t),green=tint(0x375635,.82+noise(seed-i)*.37);
    tuft(m,u,v,y,size,size*.86,.186*h,green,seed+i);
    if(m.near){
      tuft(m,u+r*.32*sin(a),v-r*.32*cos(a),y+h*.035,size*.72,size*.68,
        h*.11,tint(green,1.16),seed+i*3);
      const tip=[u+cos(a)*size*.54,y+h*.077,v+sin(a)*size*.54];
      m.beam([u,y+h*.051,v],tip,.067,c);
      tuft(m,tip[0],tip[2],y-.076,size*.666,size*.541,h*.098,tint(green,1.144),i*13);
    }
  }
}

// The documentary 8 m platform height includes the rise from the path
// below. The 4.55 m arch starts at the top of the stepped approach.
function vault(m) {
  const gate=2.34,top=7.98,d=5.88,r=2.06,spring=gate+2.76;
  const p=(i,z,add=0)=>{
    const a=PI*(i/n-.5);
    return [(r+add)*sin(a),spring+(1.79+add)*cos(a),z];
  };
  const n=m.near?18:10;
  for(const s of pair){
    masonry(m,s*(8.52+r)/2,0,8.52-r,d*2,-.19,top,aged);
    m.rect(s*(8.52+r)/2,0,8.52-r,d*2,top);
    for(const z of [-4.6,-2.3,0,2.3,4.6]){
      m.box(s*(r-.021),z,.146,.29,gate,spring+.11,0x958674);
      m.rect(s*(r-.021),z,.146,.29,spring+.11);
    }
    // Fold the two iron-faced leaves back against the reveals.
    m.box(s*1.858,1.12,.164,2.12,gate+.09,spring+.51,0x43352c);
    m.rect(s*1.858,1.12,.19,2.14,spring+.51);
    if(m.near)for(let j=0;j<6;j++){
      m.box(s*1.76,.238+j*.353,.061,.292,gate+.142,spring+.45,j%2?0x5d4332:0x563824);
      for(const y of [gate+.38,gate+1.54,spring+.07]){
        if(!j)m.box(s*1.73,1.12,.045,2.076,y-.05,y+.05,0x2c302c);
        m.box(s*1.688,.238+j*.353,.064,.073,y-.05,y+.05,0x8e805d);
      }
    }
  }
  m.rect(0,0,2*r,2*d,top,spring);
  const joint=[-d,-4.2,-2.91,-1.03,.72,2.32,4.1,d];
  for(let i=0;i<n;i++){
    if(m.near){
      for(let k=1;k<joint.length;k++){
        const a=joint[k-1],b=joint[k];
        m.face(p(i,a),p(i,b),p(i+1,b),p(i+1,a),tint(0x796f5d,.81+.25*noise(i*7+k)));
      }
    } else m.face(p(i,-d),p(i,d),p(i+1,d),p(i+1,-d),0x615443);
    for(const s of pair){
      const a=p(i,s*d),b=p(i+1,s*d);
      const upper=p=>[p[0],top,p[2]];
      const inner=p=>[rubble[0][0]+(p[0]+r)/(2*r)*(rubble[1][0]-rubble[0][0]),
        rubble[3][1]-(top-p[1])/(top-spring)*(rubble[3][1]-rubble[0][1])];
      m.face(a,b,upper(b),upper(a),white,ink,[a,b,upper(b),upper(a)].map(inner));
      const o=(i===n/2||i===n/2-1) ? .574 : .49;
      const a0=p(i,s*(d+.176)),b0=p(i+1,s*(d+.176));
      const a1=p(i,s*(d+.124),o),b1=p(i+1,s*(d+.124),o);
      m.face(a0,b0,b1,a1,tint(granite,.9+.136*noise(i*4)));
      m.face(a0,a,b,b0,0x887966);
      m.face(a1,b1,p(i+1,s*d,o),p(i,s*d,o),0x95816e);
    }
  }
  for(const s of pair){
    for(const a of pair){
      const x=a*(r+.246);
      m.box(x,s*(d+.066),.491,.133,gate-.09,spring,0xb7aa95,TEX.stone,.6,.406);
      m.box(x,s*(d+.111),.582,.164,spring-.21,spring+.042,granite);
    }
    m.box(0,s*(d-.036),17.23,.474,top-.093,top+.054,granite);
    if(m.near)for(let k=-3;k<=3;k++){
      const x=k*2.92+.952;
      if(Math.abs(x)<8.1)m.box(x,s*(d+.062),.318,.178,top-.37,top-.19,0x403b34);
    }
  }
  m.box(0,0,16.98,11.54,top-.44,top+.062,aged);
}

// The gallery is also seen from below as the player climbs the steps.
// Cross the purlins with red tie beams, then close each bay with rafters.
function ceiling(m,w,d,y,xs) {
  if(!m.near)return;
  const t=y-.573;
  for(const x of xs){
    m.box(x,0,.34,d+.31,t-.299,t+.127,0x783929);
    for(const s of pair)m.box(x,s*(d/2-.39),.408,.584,t-.306,t+.042,jade);
    m.frame(x,0,PI/2,()=>{
      for(let j=0;j<2;j++)panel(m,d*(j-.5)*.5,.196,d*.496,t-.276,t-.037,blossom,0xe7d6b5);
    });
  }
  for(const s of pair){
    m.box(0,s*d*.26,w+.381,.137,t-.122,t+.059,0x625337);
    m.box(0,s*d*.244,w+.332,.116,t-.163,t-.118,0xc4985c);
  }
  const count=Math.round(w/.503);
  for(let i=0;i<count;i++){
    const x=w*((i+.5)/count-.5);
    m.box(x,0,.105,d+.13,t-.093,t+.065,i%3===0?0x477162:0x7b3928);
  }
  const p=(x,z)=>[x,t-.025,z];
  for(let j=1;j<xs.length;j++){
    const u=(xs[j-1]+xs[j])*.5;
    for(const s of pair)m.face(p(u-.651,s*.584+.25),p(u+.651,s*.584+.25),
      p(u+.651,s*.584-.25),p(u-.651,s*.584-.25),0xe4c6af,ink,blossom);
  }
}

function pathStone(m,x,z,w,d,h,seed) {
  if(!m.near)return;
  const p=(a,b)=>[x+w*a*.5,h,z+d*b*.5],r=.09+.28*noise(seed);
  const pts=[p(-1,1-r),p(-1+r,1),p(.88,.97),p(1,.6),p(.91,-.92),p(-.86,-1),p(-.94,-.64)];
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],c=tint(0xb9a487,.917+.158*noise(seed));
    m.tri(p(.13,.03),a,b,tint(c,.964+.048*noise(i*seed)));
    m.face(up(a,-.052),up(b,-.051),b,a,tint(c,.797));
  }
}

function gatehouse(m) {
  const y=8.04,w=12.67,d=8.3;
  for(const x of [-w/2,-2.462,2.462,w/2]){
    post(m,x,d/2,y,10.24,.258,.704,true);
    post(m,x,-d/2,y,10.24,.252,.164,true);
  }
  for(const x of [-w/2,w/2])for(const z of [-1.42,1.42])
    post(m,x,z,y,10.24,.225,.154,true);
  cornice(m,w,d,11.07,3,2,0xb1ada8,3,3);
  ceiling(m,w,d,11.07,[-w/2,-2.462,2.462,w/2]);
  m.box(0,0,13.36,8.97,10.73,11.07,0x3b2f26);
  roof(m,18.58,13.61,11.07,.94,.732,{collar:[4.88,2.54]});
  m.box(0,0,9.81,5.18,11,13.28,0x44322a);
  for(const s of pair){
    for(const x of [-4.91,-1.93,1.93,4.91])
      m.box(x,s*2.67,.374,.36,11.86,13.33,0x873c34);
    if(m.near){
      for(let k=-6;k<=6;k++)m.box(k*.688,s*2.771,.06,.072,11.95,12.95,0x977655);
      for(const k of [-1,1])m.box(k*4.88,s*.936,.4,.392,11.84,13.2,red);
    }
    m.box(0,s*2.847,9.96,.197,12.01,12.24,0x917253);
  }
  cornice(m,9.86,5.34,14.01,3,2,0xc8beb3);
  m.box(0,0,10.28,6.05,13.58,14.04,0x302b25);
  roof(m,15.19,10.66,14.01,2.13,.67);
  plaque(m,5.062,10.54,2.32,gateBase);
  plaque(m,3.708,13.18,3.92,gateTop);
}

// Roadside earth and worn patches inside the courts. Each short mark is
// deliberately below a normal stair nosing and shares the surrounding tread.
function earth(m,x,z,w,d,h,c) {
  if(!m.near)return;
  const n=Math.ceil(w*d*.286);
  for(let i=0;i<n;i++){
    const a=x+(noise(i+173)-.5)*(w-1.15),v=z+(noise(i-3.8)-.5)*(d-.551);
    const k=.077+.481*noise(i*1.7+x),y=h+.032;
    m.face([a-k,y,v+.128],[a+.563*k,y,v+.092],[a+k,y,v-.061],[a-.32*k,y,v-.199],
      tint(c,.884+.179*noise(i-45)));
  }
}

// Some stretches of the south gate revetment collapse to low grass
// banks. Keep the open space above the steps and a higher wall to the east.
function gateBank(m,s) {
  const east=s>0;
  const edge=[
    [5.875,4.674,5.42,2.719,3.352,8.474,7.76],
    [9.43,4.413,5.416,2.65,3.263,8.437,6.68],
    [10.58,1.925,5.48,2.794,3.197,8.424,6.45],
    [13.61,1.904,5.521,2.241,2.865,8.384,5.746],
    [17.29,1.877,5.667,1.71,2.48,8.292,4.736],
    [20.54,1.926,5.782,1.019,1.731,8.233,3.837],
    [23.05,2.133,5.957,.741,1.412,8.142,2.527],
    [25.81,2.982,6.317,.315,.76,8,1.26],
  ];
  if(!east)edge.push([28.66,3.856,6.775,.205,.281,8.82,.68]);
  const bank=edge.map(([z,a,x,y,h,end,top])=>{
    if(!east)top=Math.max(h+.341,top-Math.min(2.64,(z-5.875)*.324));
    const at=(u,v)=>[s*u,v,z];
    return [at(a,-.174),at(a,y),at(x,h),at(x,top),at(end,top+.13),at(end,-.174)];
  });
  function side(a,b,c,d,shade=white){
    const n=m.near?Math.max(1,Math.round((c[1]-b[1]+d[1]-a[1])/2.945)):1;
    for(let k=0;k<n;k++){
      const f=k/n,t=(k+1)/n;
      m.face(mix(a,d,f),mix(b,c,f),mix(b,c,t),mix(a,d,t),shade,ink,rubble);
    }
  }
  for(let i=0;i<bank.length-1;i++){
    const a=bank[i],b=bank[i+1];
    for(const k of [0,2,4]){
      if(k===4)side(b[5],a[5],a[4],b[4],0xdcd6ca);
      else side(a[k],b[k],b[k+1],a[k+1],tint(white,.824+.123*noise(s*i)));
    }
    for(const k of [1,3])m.face(a[k],b[k],b[k+1],a[k+1],
      tint(k===1?0x778450:0x667340,.952+.086*noise(i+s*k)));
    const plan=q=>[q[0],q[2]];
    m.block([a[0],a[5],b[5],b[0]].map(plan),Math.max(a[4][1],b[4][1]));
    if(m.near){
      const length=Math.ceil(Math.hypot(a[1][0]-b[1][0],a[1][2]-b[1][2])/.494);
      for(let j=0;j<length;j++){
        const [x,y,z]=mix(a[1],b[1],(j+.5)/length);
        m.box(x+s*.088,z,.227,.391,y-.16,y+.047*noise(i*31+j),
          tint(aged,.761+noise(j+i*36)*.341));
      }
      for(let k=0;k<12;k++){
        const p=mix(a[1],b[1],noise(i*12+k)),q=mix(a[2],b[2],noise(i*12+k));
        const [x,y,z]=mix(p,q,.08+.812*noise(k*7+i));
        const color=tint(0x74823a,.742+noise(k+37)*.566);
        m.tri([x-.084,y-.041,z],[x+.102,y-.04,z],[x+.032,y+.246,z-.099],color);
        m.tri([x+.04,y-.073,z-.068],[x,y-.073,z+.103],[x-.012,y+.271,z+.074],color);
      }
    }
  }
  const wall=bank[bank.length-1],t=[wall[2][0],-.174,wall[2][2]];
  side(wall[0],t,wall[2],wall[1]);
  side(t,wall[5],wall[4],wall[3]);
  if(east){
    m.box(4.245,15.638,1.147,.242,2.345,3.749,lime);
    m.box(4.245,15.692,1.304,.456,2.189,2.755,granite);
    if(m.near)for(let j=0;j<8;j++)m.box(4.245,15.794,j ? .741 : .476,.062,3.589-.084*j,3.63-.084*j,j?aged:red);
    bush(m,5.063,11.838,2.881,.922,1);
    bush(m,4.148,17.475,2.005,.439,3);
    pine(m,6.94,8.435,6.749,5.15,1.61,3);
  } else {
    pine(m,-6.515,14.13,2.953,5.281,1.374,2);
    bush(m,-5.244,12.814,2.609,1.41,-1);
    bush(m,-4.863,17.496,2.044,.719,2);
    bush(m,-6.117,20.214,1.767,.674,3);
    pine(m,-9.879,23.58,-.21,8.784,2.422,5);
  }
}

export function manno(m) {
  // Across three narrow stone flights, through the vaulted passage, then
  // down to the inner town. The modern road passes east of these steps.
  floor(m,0,25.85,9.46,11.99,-.18,.08,sand,0);
  steps(m,0,10.34,3.34,.08,2.34,[.46,.44,.51,1.42,.49,.47,.44,1.44,.45,.48,.43,1.76,.5,.45]);
  floor(m,0,-.07,5.09,20.82,-.28,2.34,granite,TEX.paving);
  m.frame(0,-10.48,PI,()=>steps(m,0,0,3.66,.08,2.34,flight(13,.409)));
  floor(m,0,-17.89,5.04,4.52,-.28,.08,sand,0);
  for(const s of pair){
    gateBank(m,s);
    for(const [x,z,w,d,t] of [[5.36,-8.27,6.08,4.86,3.12],[4.44,-12.42,4.62,3.58,1.84],
      [4.24,-15.09,4.35,1.83,.81]]){
      masonry(m,s*x,z,w,d,-.16,t,0x788047,tint(white,.887));
      m.rect(s*x,z,w,d,t);
      if(m.near){
        bush(m,s*(x-.24),z,t,.49+.25*noise(z),x);
        bush(m,s*(x+1.3),z-.62,t,.652,z);
      }
    }
    for(const [x,z,w,d,t] of [[9.742,-.29,2.46,11.17,7.36],[11.84,-.23,1.82,10.09,6.42],
      [13.88,.947,2.35,7.35,5.83],[15.97,1.23,1.84,5.99,4.31],[17.63,2.03,1.5,5.56,3.02]]){
      masonry(m,s*x,z,w,d,-.24,t,0x6f7d4b);
      m.rect(s*x,z,w,d,t);
    }
    pine(m,s*10.15,2.78,7.31,6.17,1.77,s);
    pine(m,s*13.49,-8.82,-.22,8.65,2.49,s*8);
  }
  earth(m,0,26.04,9.04,11.264,.08,sand);
  vault(m);
  gatehouse(m);
}

// The main halls share a 3 by 2 bay plan. The lower hall has a shallow
// veranda, a two-leaf grille and painted panels on three walls. Pogwang
// Hall has a 3, 4, 3 door rhythm and a deeper bracket stack.
function mainHall(m,b,big=false) {
  const w=big?10.28:7.8,d=big?6.95:5.22,y=b+(big?4.76:4.21);
  const art=big?pogwang:daeung,top=y-(big?1.42:1.17);
  m.box(0,0,w-.021,d-.028,b,y-.31,0x81342f);
  m.rect(0,0,w+.28,d+.4,y);
  for(const s of pair){
    for(let i=0;i<=3;i++)post(m,w*(i/3-.5),s*d/2,b,top+.22,big ? .224 : .187,.131);
    post(m,s*w/2,0,b,top+.22,big ? .212 : .194,.136);
    m.frame(s*w/2,0,s>0?-PI/2:PI/2,()=>{
      for(const a of pair){
        const x=a*d/4;
        if(!big){
          panel(m,x,.043,d/2-.199,b+.24,top-.146,a<0?guardian:dragon);
          if(m.near)for(const k of pair)m.box(x+k*(d/4-.13),.071,.074,.09,b+.21,top-.07,gold);
        }
        else panel(m,x,.047,d/2-.186,b+.173,top-.088,null,lime);
      }
      m.box(0,.142,d,.11,b+.061,b+.238,chestnut);
    });
  }
  for(let i=0;i<3;i++){
    const x=w*(i-1)/3;
    const width=w/3-(big ? .51 : .601);
    screen(m,x,d/2+.038,width,b+.091,top-.194,big&&i===1?4:big?3:2,lattice,i===1);
    if(m.near)for(const s of pair){
      m.box(x+s*(width/2+.036),d/2+.16,.072,.09,b+.121,top-.2,0xd7b692);
      m.box(x+s*(width/2+.067),d/2+.174,.036,.088,b+.102,top-.18,jade);
    }
    if(!big)m.frame(0,-d/2,PI,()=>panel(m,x,.058,w/3-.25,b+.203,top-.128,i===1?dragon:guardian));
    else m.frame(0,-d/2,PI,()=>screen(m,x,.098,width,b+.21,top-.153,3,green));
  }
  m.box(0,0,w+.71,d+.71,y-.542,y-.18,0x493732);
  cornice(m,w,d,y,3,big?3:2,white,3,2);
  if(m.near){
    for(const s of pair)for(const j of pair){
      // Bracket-end crest, beak, gilt eye and turned neck.
      const x=s*w/2,z=j*d/2;
      const a=[x+s*.15,y-.66,z+j*.16],q=[x+s*.68,y-.57,z+j*.74];
      m.beam(a,q,.276,0x477463,6);
      m.beam(q,up(q,.324),.219,0x4e967e,6);
      m.disc(q[0],q[2],.165,q[1]+.195,q[1]+.42,0x946333,7);
      m.beam(up(q,.36),[x+s*.91,y-.32,z+j*1.03],.124,gold,5);
      for(const k of pair)m.box(q[0]+k*.145,q[2],.064,.087,q[1]+.264,q[1]+.35,0xffe3a4);
      m.tri(up(q,.41),[x+s*.45,y-.013,z+j*.666],[x+s*.35,y-.222,z+j*.614],0xb03c27);
    }
  }
  roof(m,big?16.94:13.88,big?12.57:10.36,y,big?3.36:2.85,big ? .752 : .648);
  plaque(m,d/2+1.15,y-.833,big?1.66:1.388,art);
}

function annex(m,w,d,b,h,n,porch=false) {
  const y=b+h;
  const edge=d/2-(porch ? .927 : 0);
  m.box(0,(edge-d/2)/2,w,d/2+edge,b,y-.21,lime);
  m.rect(0,(edge-d/2)/2,w+.24,d/2+edge+.386,y);
  for(let i=0;i<=n;i++) {
    const x=w*(i/n-.5);
    post(m,x,d/2,b,y-.32,porch ? .169 : .144,.123);
    m.box(x,-d/2,.196,.177,b,y-.22,chestnut);
    if(i===n)continue;
    screen(m,x+w/(2*n),edge+.057,w/n*.591,b+.147,y-.754,2,green);
    if(m.near)m.frame(0,-d/2,PI,()=>{
      panel(m,x+w/(2*n),.067,w/n*.37,b+h*.549,b+h*.801,green);
    });
  }
  for(const s of pair){
    m.box(s*w/2,edge,.181,.181,b,y-.24,red);
    m.box(0,s*d/2,w+.76,.272,y-.599,y-.128,chestnut);
  }
  if(m.near)friezeAt(m,w,d/2,y);
  roof(m,w+1.68,d+2.48,y,Math.min(2.28,d*.4),.253,{gable:true,quiet:true});
}

function friezeAt(m,w,z,y) {
  m.frame(0,z,0,()=>frieze(m,w,y,1,1,0xc0b0a2));
}

// Short gabled tile capping on a dry stone yard wall.
function yardWall(m,x,z,length,a,base,y) {
  m.frame(x,z,a,()=>{
    masonry(m,0,0,length,.496,base,y,aged);
    m.rect(0,0,length,.51,y+.294);
    const n=m.near?Math.max(1,Math.ceil(length/2.39)):1;
    for(let j=0;j<n;j++){
      const x1=length*(j/n-.5),x2=length*((j+1)/n-.5);
      for(const s of pair){
        m.face([x1,y,s*.383],[x2,y,s*.383],[x2,y+.259,0],[x1,y+.259,0],
          m.near?0xe8e3dd:charcoal,m.near?ink:0,tiles);
      }
    }
    m.box(0,0,length+.053,.134,y+.167,y+.276,charcoal);
    for(const s of pair){
      const u=s*length/2;
      m.tri([u,y,.38],[u,y,-.38],[u,y+.25,0],aged);
    }
  });
}

function notice(m,x,z,b) {
  m.box(x,z,1.328,.688,b,b+.226,granite);
  m.box(x,z,1.086,.294,b+.21,b+1.49,0xe0dbcb);
  m.rect(x,z,1.23,.516,b+1.49);
  if(m.near)for(let i=0;i<9;i++){
    const y=b+1.314-i*.093;
    m.box(x,z+.157,i ? .91 : .43,.046,y,y+(i ? .029 : .057),i?0x988e7d:0x9c533e);
  }
}

function pagoda(m,x,z,b) {
  m.box(x,z,2.32,2.32,b,b+.276,aged);
  m.box(x,z,1.72,1.72,b+.24,b+.785,granite);
  m.box(x,z,2.036,2.036,b+.77,b+.93,0xccbea5);
  m.rect(x,z,2.25,2.25,b+3.29);
  let y=b+.93;
  for(let i=0;i<3;i++){
    const w=1.036-.192*i,h=i===0 ? .711 : .364;
    m.box(x,z,w,w,y,y+h,0xc7baa4);
    if(m.near)for(const s of pair)for(const q of pair)
      m.box(x+s*(w/2-.072),z+q*(w/2-.07),.198,.19,y,y+h,0xbab09d);
    const d=w+.673;
    m.box(x,z,d-.416,d-.416,y+h,y+h+.084,aged);
    m.box(x,z,d-.24,d-.24,y+h+.072,y+h+.174,granite);
    m.box(x,z,d,d,y+h+.146,y+h+.244,0xb6ab97);
    m.ring(x,z,d*.707,d*.707,y+h+.238,w*.71,w*.71,y+h+.392,granite,4,aged,PI/4);
    if(m.near)for(const s of pair)for(const q of pair)
      m.beam([x+s*(d/2-.203),y+h+.254,z+q*(d/2-.203)],[x+s*d/2,y+h+.343,z+q*d/2],.107,granite);
    y+=h+.385;
  }
  m.disc(x,z,.21,y,y+.128,aged,8);
  m.ring(x,z,.167,.167,y+.121,.083,.083,y+.316,granite,8);
}

// One-bay shelter on the eastern edge of the stepped Chonju courtyard.
function spring(m) {
  const b=4.28,y=7.006;
  floor(m,0,0,4.14,4.114,3.58,b);
  steps(m,0,2.057,2.16,3.66,b,flight(4,.356),true);
  for(const s of pair)for(const q of pair)post(m,s*1.57,q*1.206,b,y-.41,.121,.436);
  m.box(0,0,3.49,2.85,y-.5,y-.22,jade);
  if(m.near)friezeAt(m,3.24,1.2,y);
  roof(m,5.32,4.52,y,1.09,.413,{quiet:true});
  m.box(0,-1.12,2.92,.187,b+.19,b+1.73,0x678285);
  m.rect(0,-1.12,2.96,.19,b+1.76);
  m.box(0,-.145,1.04,1.7,b,b+.35,aged);
  m.rect(0,-.145,1.13,1.82,b+.63);
  if(m.near){
    for(const s of pair){
      m.box(s*.495,-.146,.13,1.7,b+.31,b+.599,granite);
      m.box(0,-.146+s*.799,.91,.132,b+.309,b+.588,granite);
    }
    m.box(0,-.137,.87,1.476,b+.38,b+.451,0x475c57);
    m.beam([0,b+.923,-1.1],[0,b+.681,-.112],.198,0x715a41,6);
    for(let i=-2;i<=2;i++)m.box(i*.48,-1.01,.057,.067,b+.19,b+1.781,red);
  }
}

function chonjuTower(m,x,z,w,d,y,art,central) {
  const b=4.16;
  const xs=central?[-w/2,-2.23,2.23,w/2]:[-w/2,0,w/2];
  m.frame(x,z,0,()=>{
    for(const a of xs)for(const q of pair)post(m,a,q*d/2,b,y-.484,central ? .188 : .166,.072);
    for(const q of pair){
      post(m,q*w/2,0,b,y-.484,.163,.072);
      if(!central){
        m.frame(q*w/2,0,q>0?-PI/2:PI/2,()=>galleryRail(m,-q*d*.177,0,d*.588,b));
      }
      if(central)galleryRail(m,q*(w/4+.994),d/2,w/2-1.987,b);
    }
    if(!central)galleryRail(m,0,d/2,w,b);
    m.box(0,0,w+.458,d+.43,y-.53,y-.2,0x4d372e);
    ceiling(m,w,d,y,xs);
    cornice(m,w,d,y,2,1);
    roof(m,w+3.24,d+3.46,y,central?2.244:2.147,central ? .628 : .619);
    plaque(m,d/2+.733,y-.655,central?1.696:1.291,art);
  });
}

function chonjuFront(m) {
  const x=-1.82,b=4.16;
  // Projecting twin wings are linked to the central tower by lower
  // corridors. Their back walls continue into the two gabled residences.
  // Timber decks project beyond the higher back wall. Paired stone
  // feet and short timber props remain visible under the outer balustrade.
  floor(m,-.91,1.84,40.92,8.56,b-.364,b,0x97543f,0);
  masonry(m,-.91,.139,40.91,5.16,-.183,3.842);
  masonry(m,-.91,4.438,40.89,3.454,-.184,2.349,granite,0xd7d2cd);
  m.box(-.91,2.71,40.91,.221,3.572,3.892,chestnut);
  m.box(-.91,5.678,40.91,.293,3.648,3.923,chestnut);
  for(const [a,w,z,t] of [[-16.55,10.43,8.85,1],[15.68,8.90,8.8,2]]){
    floor(m,a,(z+6.084)/2,w,z-6.084,b-.347,b,0x97543f,0);
    masonry(m,a,(z+6.137)/2,w,z-6.137,-.208,1.947,aged);
    m.box(a,z-.355,w,.346,3.491,3.874,chestnut);
    if(m.near)for(let i=0;i<11;i++){
      const u=a+w*(i/10-.5);
      m.box(u,z-1.772,.118,3.509,3.607,3.854,0x844b3e);
    }
    chonjuTower(m,a,5.047,w-2.59,5.79,7.826,chonjuPlaques[t],false);
    m.box(a,z,w,.165,b-.236,b-.108,0x4569a6);
    m.box(a,z,w,.192,b-.106,b+.022,red);
    for(const v of [-1,0,1]){
      const p=a+v*(w/2-1.296);
      m.box(p,z-.341,.554,.537,1.91,2.594,granite);
      m.box(p,z-.341,.384,.381,2.57,b-.14,red);
      m.box(p,z-.341,.488,.493,3.298,3.558,jade);
    }
    masonry(m,a,z+.684,w+.55,1.9,-.25,1.41,0x606239);
    m.rect(a,z+.684,w+.55,1.923,1.41);
    for(let k=0;k<5;k++)bush(m,a+w*(k*.192-.39),z+.636,1.38,
      .784+noise(k+a)*.841,a+k);
  }
  chonjuTower(m,x,2.433,13.283,5.824,7.795,chonjuPlaques[0],true);
  for(const [a,u] of [[-10.81,4.45],[8.72,5.95]]){
    m.frame(a,2.23,0,()=>{
      galleryRail(m,0,2.94,u,b);
      m.box(0,0,u,5.92,6.826,7.196,chestnut);
      m.box(0,2.89,u,.151,6.616,6.938,jade);
      if(m.near){
        for(const j of [-1,-.492,.492,1]){
          const x=j*u*.317;
          m.box(x,.038,.219,5.671,6.58,6.85,0x743b2d);
          for(const q of pair){
            m.frame(x,0,q>0?PI/2:-PI/2,()=>{
              for(let k=-1;k<=1;k++)
                panel(m,k*1.725,.139,1.677,6.592,6.838,blossom,0xdbc5ba);
            });
          }
        }
        for(const q of pair){
          m.box(0,q*1.621,u-.382,.194,6.354,6.622,0x4c5943);
          m.box(0,q*1.621,.498,.211,6.319,6.842,chestnut);
          for(const s of pair)m.frame(0,q*1.621,s>0?0:PI,()=>panel(m,0,.126,.437,6.338,6.816,mask));
        }
      }
      roof(m,u+.92,7.016,7.182,1.616,.16,{gable:true,quiet:true});
    });
  }
  for(const s of pair){
    const width=7.81,center=x+s*(1.929+width/2);
    m.box(center,6.133,width,.156,b-.28,b-.132,0x4565a5);
    m.box(center,6.111,width,.198,b-.136,b+.019,red);
    for(let i=0;i<3;i++){
      const a=x+s*(2.37+i*3.34);
      m.box(a,5.719,.443,.472,2.327,2.734,granite);
      m.box(a,5.719,.324,.334,2.724,b-.141,red);
      m.box(a,5.719,.544,.5,3.467,3.613,jade);
      if(m.near)m.box(a,5.719,.609,.532,3.564,3.651,gold);
    }
  }
  if(m.near)for(const [a,w] of [[x,15.31],[-16.55,8.76],[15.68,7.8]]){
    for(let k=0;k<19;k++)m.box(a+w*(k/18-.5),a===x?2.71:4.55,.031,a===x?6.79:7.66,b-.027,b+.022,0x784133);
  }
  for(const s of pair){
    const a=s<0?-14.41:15.75;
    floor(m,a,-5.21,8.61,13.34,.121,4.117,aged,rubble);
    m.frame(a,-5.18,s*PI/2,()=>annex(m,10.93,6.516,4.117,3.34,4));
  }
  steps(m,x,6.12,3.193,.08,b,flight(22,.371),true);
  m.frame(x,-2.44,PI,()=>steps(m,0,0,3.375,3.66,b,flight(3,.408),true));
  for(const [a,v] of [[-10.13,-3.52],[-.116,11.49]])kerb(m,(a+v)/2,-2.371,v-a,b,false,chestnut,.084);
  for(const a of [-10.146,11.494])kerb(m,a,-7.16,9.45,4.117,true,granite,.094);
}

function chonjuCourt(m) {
  const x=-2.646;
  floor(m,-.26,-7.0,25.12,9.5,-.173,3.66,0xcdb58e,rubble);
  floor(m,-.26,-12.137,22.50,3.714,.028,4.06,0xceba95,rubble);
  for(const [a,u] of [[-10.16,-3.34],[-1.02,10.986]])kerb(m,(a+u)/2,-10.34,u-a,4.06);
  floor(m,-.26,-14.355,22.56,4.31,.183,4.96,0xc9b188,rubble);
  floor(m,-.41,-23.51,23.51,16.5,.115,6.4,0xcdb790,rubble);
  for(const [z,b,t,n] of [[-10.28,3.66,4.06,2],[-12.2,4.06,4.96,5],[-15.26,4.96,6.4,8]])
    steps(m,-2.184,z,2.288,b,t,flight(n,.37),n>3);
  m.frame(x,-22.724,-6.39*DEG,()=>{
    floor(m,0,0,13.84,10.18,6.31,6.591,granite);
    floor(m,0,0,13.09,9.566,6.57,6.778,granite);
    floor(m,0,0,12.25,9.04,6.752,6.956,granite);
    steps(m,0,4.52,4.138,6.4,6.956,flight(3,.377),false,.269);
    mainHall(m,6.956,true);
  });
  m.frame(5.25,-9.21,0,()=>spring(m));
  // A broad, low evergreen beside the path is visible in views from the
  // tower, with the clear stone stair immediately on its eastern edge.
  const cx=-6.596,cz=-6.908;
  m.disc(cx,cz,.251,3.604,5.721,0x604730,8);
  m.rect(cx,cz,.495,.495,5.82);
  for(let i=0;i<8;i++){
    const a=i*TAU/8,u=cx+1.53*cos(a),v=cz+1.31*sin(a),y=5.32+.41*noise(i);
    m.beam([cx,4.62,cz],[u,y+.207,v],.113,0x6f4c30);
    tuft(m,u,v,y-.52,1.744,1.262,1.528,tint(0x556733,.891+.28*noise(i)),i);
  }
  tuft(m,cx,cz,5.43,2.44,2.106,1.629,0x516132,7.9);
  m.rect(cx,cz,4.86,4.07,6.9);
  for(const [a,z,b,r] of [[.747,-13.21,4.96,.995],[-7.917,-13.23,4.96,.83],
    [-9.759,-16.41,6.4,.79],[8.942,-18.702,6.4,.819],[7.743,-14.32,4.96,.788]]){
    bush(m,a,z,b,r,a);
    if(m.near)for(const q of pair)bush(m,a+q*r,z+.187,b,r*.59,z+q,true);
  }
  for(const s of pair)yardWall(m,-.41+s*11.64,-23.5,16.66,PI/2,1.8,7.497);
  yardWall(m,-.41,-31.668,23.39,0,1.51,7.74);
}

export function chonju(m) {
  floor(m,-.681,16.741,51.29,21.418,-.26,.08,sand,0);
  earth(m,-.681,16.741,50.79,21,.08,sand);
  earth(m,-.26,-6.802,20.13,7.187,3.66,0xcdb58e);
  earth(m,-.19,-23.01,22.01,14.42,6.4,0xcdb790);
  chonjuFront(m);
  chonjuCourt(m);
  pagoda(m,-24.14,10.17,.08);
  notice(m,-5.21,14.23,.08);
  for(const s of pair){
    for(let i=0;i<4;i++)bush(m,-1.821+s*(3.716+1.754*i),7.07,.057,
      1.047+noise(i+2.9*s)*1.23,i*1.134+s);
    for(const [x,z,h,r] of [[20.59,12.21,14.33,3.71],[27.98,-5.06,10.22,3.41],[15.11,-23.89,13.37,4.04]]){
      const b=z<-12?2.56:z<0?-.22:0;
      pine(m,s*x,z,b,h,r,s*z);
    }
  }
  if(m.near){
    for(let i=0;i<14;i++){
      const x=-1.815+(noise(i+.11)-.5)*1.79;
      const z=14.61+.861*i;
      pathStone(m,x,z,1.55+noise(i)*.917,.822,.139,i);
      if(i<7)pathStone(m,-1.952+noise(i)*.15,-3.97-i*.807,1.432,.768,3.714,i);
    }
  }
}

// A shallow open stone mill and the weathered upright stone. No invented
// carved text. Their positions within the walled garden are estimates.
function mill(m,x,z,b) {
  m.frame(x,z,0,()=>{
    m.disc(0,0,1.063,b-.036,b+.244,0xa7a08d,14);
    m.disc(.018,0,.58,b+.223,b+.328,0xbab29e,16);
    m.disc(.018,0,.06,b+.327,b+.35,0x474438,8);
    m.rect(0,0,1.978,2.074,b+.638);
    for(let k=0;k<15;k++){
      const a=(k+.97)*TAU/16-PI/2;
      const p=t=>[.958*sin(t),b+.309,.958*cos(t)];
      m.beam(p(a),p(a+TAU/16),.184,tint(granite,.87+.105*noise(k)),5);
    }
    m.box(-1.09,.146,.565,.467,b,b+.239,aged);
  });
  const u=x-2.91,v=z-2.72;
  m.box(u,v,1.472,.792,b,b+.299,aged);
  m.box(u,v,1.033,.312,b+.252,b+1.873,0x999487);
  m.rect(u,v,1.41,.704,b+1.96);
  if(m.near){
    m.ring(u,v,.615,.196,b+1.8,.456,.173,b+1.97,0x9e9988,6);
    for(let i=0;i<36;i++){
      const a=u+noise(i)*.88-.44,q=b+.37+noise(i*7)*1.31;
      m.box(a,v+.166,.043+noise(i-1)*.068,.032,q,q+.069,tint(0xb0ad9e,.827+noise(i+4)*.261));
    }
  }
}

function gardenGate(m,x,z) {
  m.frame(x,z,0,()=>{
    for(const s of pair){
      for(const q of pair){
        post(m,s*1.019,q*.37,.27,2.683,.137,.137);
        m.beam([s*1.026,1.937,q*.382],[s*1.026,2.629,q*.918],.117,aged);
      }
      m.box(s*.953,.05,.133,.875,.29,2.531,0x7b3b32);
      m.rect(s*.953,.05,.148,.916,2.61);
      m.box(0,s*.612,2.715,.191,2.542,2.79,0x755044);
    }
    m.box(0,0,2.97,1.54,2.735,2.866,chestnut);
    roof(m,3.29,2.265,2.881,.766,.09,{gable:true,quiet:true});
  });
}

function kitchenGarden(m) {
  if(!m.near){
    m.box(-5.77,15.187,12.26,5.234,.06,.199,0x768043);
    return;
  }
  // Ordered, low vegetable beds below the tiled garden wall.
  for(let i=0;i<6;i++){
    const z=12.98+i*.871;
    m.box(-5.771,z,12.19,.769,.048,.142,0x887149);
    for(let j=0;j<15;j++){
      const x=-11.23+.769*j+.213*noise(i*30+j);
      const c=tint(i===0||i===5?0x537031:0x758936,.773+.437*noise(i*j+j));
      for(const s of [-1,0,1]){
        const u=x+s*.248,h=s ? .275 : .309;
        m.tri([x-.141,.127,z-.181],[x+.161,.127,z+.178],[u,h,z+.096],c);
        m.tri([x+.137,.132,z-.162],[x-.147,.132,z+.131],[u,h,z-.116],tint(c,1.26));
      }
    }
  }
}

export function soun(m) {
  // The relief falls to the west. The two extant halls face the same
  // courtyard at right angles, behind a narrow covered gate.
  const x=5.32,z=-7.266,b=.44;
  floor(m,2.931,18.264,34.68,14.72,-.217,.08,0xb59970,0);
  floor(m,.844,-1.088,24.91,24.21,-.194,b,0xcca778,rubble);
  floor(m,x,-5.55,15.48,15.26,.306,.84,0xd2b998,rubble);
  kerb(m,-2.363,-5.55,15.26,.84,true);
  for(const [a,v] of [[-2.31,3.65],[6.99,13.08]])kerb(m,(a+v)/2,2.016,v-a,.84);
  steps(m,x,11.017,2.035,.08,b,flight(2,.513));
  steps(m,x,2.08,2.27,b,.84,flight(2,.446),false,.283);
  floor(m,x,z,11.819,8.864,.806,1.96,granite);
  steps(m,x,-2.834,2.128,.84,1.96,flight(6,.409),true);
  floor(m,x,-3.751,8.724,1.404,1.964,2.155,0x98563d,0);
  if(m.near)for(let j=0;j<9;j++)m.box(x+(j-4)*.905,-3.751,.039,1.397,2.103,2.178,chestnut);
  m.box(x,z,7.926,5.332,1.947,2.16,0x4d362b);
  m.frame(x,z,0,()=>mainHall(m,2.155));
  notice(m,7.536,-.93,.84);
  for(const s of pair){
    for(const j of [0,1,2])bush(m,x+s*(3.038+j*.912),-2.103+j*.421,.83,
      .731+noise(j+s)*.31,j+s);
    if(m.near)for(let k=0;k<3;k++)
      bush(m,x+s*(2.342+k*.769),1.458,.819,.363+.061*k,3*k,true);
  }
  m.frame(-7.003,2.4,-PI/2,()=>{
    floor(m,0,0,11.377,5.945,.409,.647,granite);
    floor(m,0,0,9.983,5.119,.625,.841,0x89513e,0);
    steps(m,0,2.554,3.538,b,.841,flight(2,.435));
    annex(m,9.204,4.115,.841,3.034,3,true);
  });
  mill(m,-4.867,-5.484,b);
  yardWall(m,-3.82,11.459,15.844,0,-.195,1.625);
  yardWall(m,9.96,11.459,7.033,0,-.161,1.794);
  gardenGate(m,x,11.459);
  yardWall(m,-11.67,-1.126,25.295,PI/2,-.162,1.683);
  yardWall(m,13.321,7.104,8.871,PI/2,-.16,1.932);
  yardWall(m,13.321,-5.492,16.383,PI/2,-.17,2.372);
  yardWall(m,.833,-13.56,25.233,0,-.208,2.31);
  kitchenGarden(m);
  earth(m,2.931,18.251,34.5,13.88,.08,0xb59970);
  earth(m,.84,6.127,23.118,8.96,b,0xcca778);
  earth(m,x,-5.55,15.32,14.91,.84,0xd2b998);
  for(let i=0;i<9;i++){
    pathStone(m,x+noise(i)*.197-.09,10.21-.832*i,1.164+noise(i+47)*.354,.755,.489,i);
    pathStone(m,x+i*.157,12.53+.856*i,1.224+noise(i+76)*.276,.804,.131,i+9);
  }
  for(const [x,z,b,h,r] of [[-2.5,7.874,.418,9.48,2.85],[15.447,7.22,-.134,10.886,3.041],
    [15.491,-6.697,-.095,8.614,2.52],[-15.14,7.447,-.174,11.56,3.24],
    [1.195,-16.451,-.206,10.925,3.611],[-14.26,-10.304,-.2,7.642,1.95]]){
    pine(m,x,z,b,h,r,x);
  }
  for(const s of pair)for(let j=0;j<3;j++)
    bush(m,-9.457+j*2.876,-11.938+s*.396,b,.711+.09*j,j-2*s,j%2===1);
  for(let i=0;i<6;i++){
    bush(m,-10.11+2.104*i,12.12,.054,.494+.18*noise(i),i,i%3===1);
    bush(m,8.08+i*1.179,12.356,.027,.492+.151*noise(i+1),3*i);
  }
}

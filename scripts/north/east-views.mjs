// Two of the Eight Views of Kwandong. The cape follows OSM w1572297152.
// For Lake Samilpo we use the three inner rings of r3320339, with the
// pavilion on the northern skerry. Heights and individual stones are estimates.
import { PI, TAU, DEG, sin, cos, max, min, abs, hypot, mix, TEX, tint } from './model-kit.mjs';

const sides=[-1,1], pine=0x304d3c, moss=0x61724a, granite=0xb5aa91;
const blue=0x295a58, green=0x467668, lacquer=0x9a4331, wood=0x63362b, gold=0xd4af6c;
const white=0xe8e7df, grey=0xaaa79c, iron=0x4e5456, tile=0x4b5051;
const point=([x,z],y)=>[x,y,z];
const shift=([x,y,z],h)=>[x,y+h,z];

function floor(m,x,z,w,d,b,y,c,cap=c) {
  m.box(x,z,w,d,b,y,c,0,1,1,cap);
  m.tread(x,z,w,d,y);
}

function steps(m,x,z,w,d,y,h,n,color=granite) {
  const count=m.near?n:3;
  for(let i=0;i<count;i++) {
    floor(m,x,z+(i+.5)*d/count,w,d/count,y-.15,y+h*(1-i/count),i%2?color:tint(color,.94));
  }
}

// Pixel boundaries on the traditions sheet. Inset by the same margin as
// the landscape decoder. Crop tall mineral veins at joints in the shaft.
const insets={
  rust:[7,3,4,52,176],ash:[7,59,4,106,176],iron:[7,115,4,162,176],
  granite:[7,172,4,251,176],grain:[7,4,185,251,251],
  chongsok:[8,4,4,167,61],sason:[8,4,71,167,128],
  guide:[8,178,4,251,130],beam:[8,4,136,251,178],
  soffit:[8,4,185,251,210],cloth:[8,4,218,251,251]
};
function image(m,key,a,b,c,d,color=0xffffff,h=0,t=1,l=0,r=1){
  const [cell,x,y,u,v]=insets[key];
  m.face(a,b,c,d,color,cell,[[l,h],[r,h],[r,t],[l,t]].map(
    ([i,j])=>[(x+(u-x)*i-2.304)/251.392,1-(v+(y-v)*j-2.304)/251.392]));
}
function flat(m,x,z,w,y,t,c,mark){
  const a=x-w/2,b=x+w/2,pts=[[a,y,z],[b,y,z],[b,t,z],[a,t,z]];
  if(mark)image(m,mark,...pts,c);
  else m.face(...pts,c);
}
function cover(m,x,z,w,d,y,t,step=1.28){
  if(!m.near)return;
  // The shoulder camera also needs edges inside a deep overhang.
  const n=Math.ceil(w/step),k=Math.ceil(d/step);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,t,y);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,t,y);
}
function shaded(m,p,c){
  for(const i of [0,1,3,1,2,3])m.vertex(p[i],c[i],0,[.5,.5]);
}
function spray(m,x,z,y,w,d,h,c,n) {
  const p=[];
  for(let i=0;i<n;i++){
    const t=2*PI*i/n,r=1+.163*sin(i*4.917+2.32*x);
    p.push([x+r*w*cos(t),y+h*(.452+.112*cos(i+z)),z+r*d*sin(t)]);
  }
  for(let i=0;i<n;i++){
    const u=p[i],v=p[(i+1)%n];
    m.tri([x+.096*w,y+h,z-.125*d],u,v,tint(c,1+.097*cos(i*5.618+x)));
    m.tri(v,u,[x,y,z],tint(c,.736+.063*cos(i*3.693+z)));
  }
}
function bough(m,nodes,radii,bark,sides=3){
  const [x,y,z]=nodes[0],[u,v,w]=nodes.at(-1);
  const a=Math.atan2(w-z,u-x),b=Math.atan2(v-y,hypot(u-x,w-z));
  const p=(j,i)=>{
    const [x,y,z]=nodes[j],r=radii[j],t=i*2*PI/sides+.48;
    const s=r*sin(t),c=r*cos(t);
    return [x-c*sin(a)-s*cos(a)*sin(b),y+s*cos(b),z+c*cos(a)-s*sin(a)*sin(b)];
  };
  for(let i=0;i<sides;i++){
    const c=tint(bark,.927+.118*cos(2*PI*i/sides+.714));
    for(let j=1;j<nodes.length;j++){
      const a=p(j-1,i),b=p(j-1,i+1);
      if(!radii[j])m.tri(a,b,nodes[j],c);
      else m.face(a,b,p(j,i+1),p(j,i),c);
    }
  }
}
function twig(m,p,q,bark,r=.029){
  const [x,y,z]=p,a=Math.atan2(q[2]-z,q[0]-x);
  const b=Math.atan2(q[1]-y,hypot(q[0]-x,q[2]-z));
  const u=r*sin(a),v=r*cos(a),h=r*cos(b);
  m.tri([x+u,y,z-v],[x-u,y,z+v],q,bark);
  m.tri([x-v*sin(b),y+h,z-u*sin(b)],[x+v*sin(b),y-h,z+u*sin(b)],q,bark);
}
function needles(m,x,z,y,w,d,h,c){
  const pt=(j,k)=>{
    const a=(j%7)*2*PI/7+.239*k+x*.637,r=(k?.749:1)*(1+.091*sin(3*a+z));
    return [x+w*r*cos(a),y+h*((k?.744:.346)+.062*cos(a*3+z)),z+d*r*sin(a)];
  };
  const low=[x-.086*w,y,z],top=[x+.123*w,y+h,z+.114*d];
  for(let j=0;j<7;j++){
    const a=pt(j,0),b=pt(j+1,0),p=pt(j,1),q=pt(j+1,1);
    m.tri(a,b,low,tint(c,.79));
    m.face(a,b,q,p,tint(c,.923+.073*cos(j+z)));
    m.tri(p,top,q,tint(c,1.056+.065*sin(j*2+x)));
  }
}
function tuft(m,x,z,y,w,d,h,c,n=8){
  const a=x*.892-z*.437;
  const p=(i,k)=>{
    const t=2*PI*(i%n)/n+a+.114*k;
    const r=(k===0?.708:k===1?1:.76)*(1+.1*cos(3*t+z)+.05*sin(4*t+a));
    return [x+r*w*cos(t),y+h*(.172+.328*k+.051*sin(5*t+z)),z+r*d*sin(t)];
  };
  for(let i=0;i<n;i++){
    const b=tint(c,.941+.063*cos(i*3.183+a));
    const u=tint(b,.803),v=tint(b,1.144);
    m.tri([x,y,z],p(i,0),p(i+1,0),u);
    shaded(m,[p(i,0),p(i+1,0),p(i+1,1),p(i,1)],[u,u,b,b]);
    shaded(m,[p(i,1),p(i+1,1),p(i+1,2),p(i,2)],[b,b,v,v]);
    m.tri([x+.088*w,y+h,z+.051*d],p(i,2),p(i+1,2),v);
  }
}

// The sea wind flattens the upper sprays and leaves part of the bent
// trunk visible. Only deciduous leaf clusters are hidden in winter.
function windPine(m,x,y,z,h,lean,close=false) {
  const bark=0x554034;
  const root=[x,y-.68,z],fold=[x+.16*lean,y+h*.301,z-.028*h],
    fork=[x-.13*lean,y+h*.497,z+.041*h],
    arm=[x+.72*lean,y+h*.742,z+.023*h],tip=[x+lean,y+h*.87,z-.061*h];
  const green=tint(pine,1+.097*cos(x+z));
  if(!m.near) {
    m.beam(root,tip,h*.062,bark,3);
    spray(m,tip[0],tip[2],y+h*.614,h*.476,h*.372,h*.43,green,6);
    return;
  }
  bough(m,[root,fold,fork,arm,tip],[h*.043,h*.034,h*.028,h*.019,0],bark,5);
  if(close){
    m.rect(x,z,h*.109,h*.106,y+.688*h);
    const low=y+max(1.93,.356*h);
    m.rect(x+.42*lean,z,h*1.11+abs(lean),h*.992,y+1.14*h,low);
    m.rect(x+.47*lean,z,h*.74+abs(lean),h*.684,y+1.08*h,low);
    m.rect(x+.14*lean,z,h*.42+abs(lean),h*.38,y+1.02*h,low);
  }
  const pad=(p,r,k,c)=>{
    const [u,v,w]=p;
    needles(m,u,w,v-.27*r,r,.784*r,r*.671,c);
    if(close||k===0)for(const s of sides){
      const a=2.831*s+x+k,b=[u+.688*r*cos(a),v+.08*r*sin(a+z),w+.644*r*sin(a)];
      spray(m,b[0],b[2],b[1]-.25*r,.52*r,.482*r,.535*r,tint(c,.92+.074*s),6);
    }
  };
  pad(tip,h*.312,0,tint(green,1.068));
  for(let j=0;j<3;j++){
    const s=j===1?-1:1,a=x*.684+2.497*j;
    const u=mix(fork,arm,j*.23);
    const v=[x+lean*.39+h*.212*cos(a),u[1]+h*.029,z+h*.186*sin(a)];
    const p=[x+lean*.42+h*.323*cos(a),u[1]+h*.163,z+h*.306*sin(a)];
    bough(m,[u,v,p],[h*.014,h*.008,0],bark);
    pad(p,h*(.287+.022*s),j+1,tint(green,.968+.117*cos(x+a)));
  }
}

function juniper(m,x,z,y,r,k,walk=false) {
  const c=tint(moss,.905+.149*cos(k*2.3));
  tuft(m,x,z,y-.265*r,.81*r,.645*r,.786*r,c,7);
  spray(m,x+r*.332,z-r*.277,y-.107*r,.652*r,.497*r,.733*r,tint(c,1.134),7);
  if(walk)m.rect(x+.051*r,z-.041*r,1.833*r,1.52*r,y+max(.728,r*.779));
}

function willow(m,x,y,z,h,k) {
  const bark=0x655244;
  m.rect(x,z,h*1.117,h*1.078,y+h*1.199);
  for(let j=0;j<4;j++){
    const a=1.721*j+k,b=h*(.86+.19*cos(k+j));
    const p=[x,y-.22,z],q=[x+.133*h*cos(a),y+b*.51,z+.166*h*sin(a)],
      r=[x+.352*h*cos(a),y+b,z+.309*h*sin(a)];
    bough(m,[p,q,r],[.038*h,.021*h,0],bark);
    for(const s of sides){
      const split=mix(q,r,.389+s*.32);
      const tip=[split[0]+h*.196*cos(a+1.2*s),split[1]+h*.273,split[2]+h*.166*sin(a+1.2*s)];
      twig(m,split,tip,bark);
      const v=mix(split,tip,.59);
      twig(m,v,[v[0]+.098*h*sin(a),v[1]+.123*h,v[2]-.131*h*cos(a)],bark,.021);
    }
    m.foliage(()=>{
      const c=tint(0x5c703a,.95+.115*sin(k+j));
      tuft(m,r[0],r[2],r[1]-h*.323,h*.197,h*.151,h*.329,c,7);
      spray(m,r[0]-.136*h,r[2]+.061*h,r[1]-h*.341,h*.171,h*.133,h*.243,tint(c,1.194),7);
    });
  }
}

// The long sides of the roof continue above the corner hips. Individual
// clay rolls stop at the ridge. The edge tiles have pale projecting noses.
function pavilionRoof(m,w,d,y,h) {
  const a=w/2,b=d/2,hip=a-.216*d;
  const clay=0x555655,lime=0xa49c8b,slate=0x716f66;
  const courses=m.near?[0,.215,.47,.745,1]:[0,.47,1];
  const crown=(u,t)=>y+h*(.337*t+.663*t*t+abs(u)**5.5*(.178-.096*t));
  for(const s of sides) {
    const front=(u,t)=>[u*(a+(hip-a)*min(t/.47,1)),crown(u,t),s*b*(1-t)];
    const end=(u,t)=>{
      const p=front(s,t);
      return [p[0],p[1]-.137*h*(1-u**4)*max(0,1-t/.47),u*b*(1-t)];
    };
    for(const side of [false,true]) {
      const edge=side?end:front,width=side?d:w;
      const n=m.near?Math.ceil(width/1.13):4;
      const row=side?courses.filter(t=>t<=.47):courses;
      const inner=([x,v,z])=>[x*.66,v-.538,z*.66];
      for(let i=0;i<n;i++) {
        const u=i*2/n-1,v=(i+1)*2/n-1;
        for(let j=1;j<row.length;j++) {
          const l=row[j-1],r=row[j];
          if(m.near) {
            const c=tint(0xcecbc3,.92+.032*j+.046*cos(i*3.67));
            image(m,'cloth',edge(u,l),edge(v,l),edge(v,r),edge(u,r),c,0,1,0,.511);
          } else m.face(edge(u,l),edge(v,l),edge(v,r),edge(u,r),clay);
        }
        const p=edge(u,0),q=edge(v,0);
        if(!side&&s===1)m.beam(front(u,1),front(v,1),.254,slate);
        if(!m.near){
          m.face(p,q,shift(q,-.209),shift(p,-.209),0x373c3e);
          continue;
        }
        const rosette=(u,v)=>image(m,'soffit',shift(u,-.248),shift(v,-.248),
          shift(v,-.084),shift(u,-.084),0xece2ce,0,1,0,.489);
        m.face(p,q,shift(q,-.101),shift(p,-.101),0x46413c);
        rosette(p,q);
        m.face(shift(p,-.239),shift(q,-.239),inner(q),inner(p),0x273f3a);
        for(const f of [.125,.375,.625,.875]){
          const t=u+(v-u)*f;
          const nose=edge(t,0),tail=inner(nose);
          m.beam(shift(nose,-.218),tail,.108,0x967d5d);
          const delta=(v-u)*.055;
          const arc=k=>{
            const p=edge(t,k);
            if(k===0)return [p[0]*1.015,p[1]+.035,p[2]*1.015];
            return shift(p,.052);
          };
          for(let j=1;j<row.length;j++) {
            const l=row[j-1],r=row[j];
            for(const e of sides)m.face(edge(t+e*delta,l),arc(l),arc(r),edge(t+e*delta,r),
              tint(slate,1.036+e*.121+.054*cos(t*23)));
          }
          m.tri(edge(t-delta*1.45,0),edge(t+delta*1.45,0),arc(0),lime);
        }
      }
    }
    // Deep red gable between the two slopes, trimmed along the curved edge.
    const p=end(-1,.47),q=end(1,.47),r=front(s,1);
    const middle=mix(p,q,.5);
    if(!m.near)m.tri(p,q,r,wood);
    else {
      m.beam(p,q,.162,green);
      m.beam(middle,r,.121,lacquer);
    }
    for(const t of sides) {
      const edge=u=>end(t,u);
      for(let i=1;i<courses.length;i++){
        const a=courses[i-1],b=courses[i];
        m.beam(edge(a),edge(b),.221,i>2?slate:0x7f796d,4);
        if(!m.near)continue;
        if(a>=.47){
          m.tri(middle,edge(a),edge(b),wood);
          for(const f of [.21,.58,.91]) {
            const v=edge(a+(b-a)*f),from=[v[0],middle[1],v[2]];
            m.beam(from,v,.087,0x547064);
          }
        }
        m.beam(shift(edge(a),.106),shift(edge(b),.106),.107,lime);
      }
      if(m.near) {
        const e=edge(0);
        m.beam(shift(e,-.098),[e[0]*1.034,e[1]+.231,e[2]*1.034],.173,slate);
        m.beam(shift(e,-.185),[e[0]*.71,e[1]-.664,e[2]*.71],.21,green);
      }
    }
    if(m.near){
      m.beam(r,[r[0]+s*.163,r[1]+.319,.004],.229,slate);
      for(const f of [0,.19,.42,.71]){
        const b=shift(front(s*(1-f),1),.148);
        m.beam([b[0]-.149,b[1],0],[b[0]+.149,b[1],0],.104,lime);
      }
    }
  }
}

// Two horizontal bars and chamfered low supports. Bay boundaries are
// occupied by round posts, so adjacent bays never emit the same baluster.
function balusters(m,len,y) {
  m.box(0,0,len,.148,y+.276,y+.384,lacquer);
  m.box(0,0,len,.156,y+.776,y+.887,wood);
  m.rect(0,0,len,.171,y+.902);
  if(!m.near)return;
  const n=Math.ceil(len/1.25);
  for(let i=0;i<n;i++) {
    const x=len*((i+.5)/n-.5);
    m.box(x,0,.135,.148,y+.021,y+.272,lacquer);
    m.box(x,0,.194,.16,y+.203,y+.284,0xa46042);
    if(i)m.box(x-len/(2*n),0,.099,.108,y+.359,y+.785,lacquer);
  }
}

function paintedBay(m,width,count,y) {
  const r=width/count;
  m.box(0,0,width+.58,.317,y-.036,y+.313,blue);
  if(!m.near)return;
  m.box(0,0,width+.716,.386,y+.301,y+.385,0x94754d);
  for(let i=0;i<count;i++){
    const x=r*(i+.5)-width/2;
    flat(m,x,.178,r-.25,y-.026,y+.288,0xffffff,'beam');
    flat(m,x,-.178,r-.218,y-.026,y+.288,0xe4dac5,'beam');
    m.box(x,.143,r-.34,.095,y-.051,y+.003,0xb79d77);
  }
  for(let k=0;k<=count;k++){
    const x=r*k-width/2;
    // Double bracket arms with painted outer faces and raked ends.
    for(let j=0;j<2;j++){
      const d=.651+.286*j;
      const u=y+.129+.219*j;
      m.box(x,d*.5,.244,d,u-.096,u+.093,j?blue:green);
      m.beam([x,u-.065,d-.158],[x,u+.14,d+.168],.162,j?blue:0x8b593b);
      flat(m,x,d+.021,.172,u-.064,u+.063,0xffe3c1,'soffit');
    }
    for(const s of sides){
      m.beam([x,y-.139,.168],[x+s*.429,y+.236,.303],.123,0x784832);
      m.beam([x,y+.218,.427],[x+s*.358,y+.508,.622],.117,green);
    }
    m.box(x,.632,.942,.24,y+.441,y+.568,0x467062);
  }
}

function pavilion(m,sea) {
  const w=sea?7.86:6.09,d=sea?6.3:3.76,x=w/2,z=d/2;
  const floorY=sea?.81:3.58,postTop=floorY+(sea?2.99:2.54);
  const base=sea?-.63:floorY-.32;
  const cx=sea?0:-w/3,run=sea?2.02:4.36,foot=sea?0:1.34;
  const rw=sea?11.27:8.98,rd=sea?10.33:6.37,rise=sea?3.11:2.08;
  const length=w+.78,depth=d+.8;
  floor(m,0,0,length,depth,base,floorY,sea?granite:0x968975,0x73513a);
  if(m.near){
    // The landing at Samilpo rises on independent pale square piers.
    // Narrow planks meet the transverse floor beams above them.
    const n=Math.ceil(depth/.318);
    for(let i=0;i<n;i++){
      const a=depth*(i/n-.5)+.014,b=depth*((i+1)/n-.5)-.013;
      image(m,'grain',[-length/2,floorY+.018,b],[length/2,floorY+.018,b],
        [length/2,floorY+.018,a],[-length/2,floorY+.018,a],tint(0xb7936c,.936+.096*sin(i*4.33)));
    }
    for(const s of sides){
      m.box(0,s*(z+.24),w+.82,.358,floorY-.154,floorY-.042,sea?grey:0xb9b09b);
      if(!sea)m.box(0,s*z,w+.88,.315,base-.164,base+.063,0xbcb29d);
      else m.box(0,s*(z+.35),w+.87,.229,.034,.181,0xa8967b);
    }
    for(const i of [-3,-1,1,3]){
      const u=i*x/3;
      if(!sea)m.box(u,0,.321,d+1.057,base-.121,base+.096,granite);
      m.box(u,0,.256,d+.954,postTop+.37,postTop+.59,0x60362b);
    }
  }
  steps(m,cx,z+.4,1.93,run,foot,floorY-foot,sea?5:13,sea?granite:0x9f9682);
  for(const s of sides) {
    if(!sea) {
      const a=[cx+s*.94,floorY+.831,z+.368],b=[a[0],foot+.831,z+.377+run];
      m.beam(a,b,.136,wood);
      m.rect(a[0],(a[2]+b[2])/2,.158,run+.168,floorY+.88);
      if(m.near){
        m.beam(shift(a,-.751),shift(b,-.751),.148,0x837462);
        for(let k=0;k<=3;k++){
          const [x,y,z]=mix(a,b,k/3);
          m.box(x,z,.129,.145,y-.913,y+.098,wood);
          m.box(x,z,.164,.164,y+.071,y+.113,0xad8863);
        }
      }
    }
    m.frame(0,s*z,s===1?0:PI,()=>paintedBay(m,w,3,postTop));
    m.frame(s*x,0,-s*PI/2,()=>paintedBay(m,d,2,postTop));
    m.frame(s*(x+.12),0,s*PI/2,()=>balusters(m,d+.22,floorY));
    for(let i=0;i<3;i++) {
      if(s===1&&i===(sea?1:0))continue;
      m.frame((i-1)*w/3,s*(z+.12),0,()=>balusters(m,w/3,floorY));
    }
    for(const [u,v] of [[-x,s*z],[-x/3,s*z],[x/3,s*z],[x,s*z],[x*s,0]]) {
      const r=sea?.183:.157;
      if(!sea) {
        m.box(u,v,.391,.391,.026,base,0xb6ad9d);
        if(m.near){
          m.box(u,v,.498,.481,base-.313,base-.076,grey);
          m.box(u,v,.551,.529,1.106,1.372,granite);
        }
      }
      m.box(u,v,.427,.44,floorY,floorY+.158,granite);
      m.ring(u,v,r,r,floorY+.158,.92*r,.92*r,postTop,lacquer,m.near?10:5,null);
      m.rect(u,v,.426,.431,postTop);
      if(m.near) {
        m.box(u,v,.459,.469,postTop-.158,postTop+.031,wood);
        m.ring(u,v,r+.025,r+.025,postTop-.331,r+.021,r+.021,postTop-.15,blue,8,null);
        m.ring(u,v,r+.028,r+.028,postTop-.331,r+.028,r+.028,postTop-.294,gold,8,null);
        if(abs(u)>.45*w&&abs(v)>.4*d){
          const a=u>0?1:-1,b=v>0?1:-1;
          const corner=[u+.12*a,floorY+.314,v+.12*b];
          for(const t of [[a,0],[0,b]]){
            const p=[corner[0]+t[0]*.238,corner[1]+.029,corner[2]+t[1]*.238];
            m.beam(corner,p,.113,lacquer);
            m.beam(p,[p[0]+t[0]*.078,p[1]+.192,p[2]+t[1]*.078],.113,lacquer);
          }
        }
      }
    }
  }
  m.box(0,0,w+.45,d+.5,postTop+.598,postTop+.887,0x3b5245);
  if(m.near){
    // Painted ceiling coffers and crossbeams remain visible from the deck.
    const W=w/3,D=d/2;
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const a=-x+W*i,b=a+W,c=-z+D*j,f=c+D,h=postTop+.571;
      const u=(a+b)*.5,v=(c+f)*.5,r=min(.354,W*.202,D*.209);
      m.face([a,h,c],[b,h,c],[b,h,f],[a,h,f],(i+j)%2?0x6c593e:0x65503c);
      image(m,'beam',[u-r,h-.036,v-r],[u+r,h-.036,v-r],
        [u+r,h-.036,v+r],[u-r,h-.036,v+r],0xded1b1,0,1,.413,.587);
      for(const s of sides){
        const q=v+s*(r+.052),p=u+s*(r+.052);
        m.box(u,q,2*r+.183,.084,h-.092,h+.027,green);
        m.box(p,v,.081,2*r+.123,h-.091,h+.034,blue);
      }
    }
    for(const k of [-1,0,1]){
      m.box(0,k*z,w+.411,.188,postTop+.401,postTop+.565,green);
      m.box(0,k*z,w+.268,.136,postTop+.366,postTop+.404,0xb5956a);
    }
    const L=sea?1.948:1.624;
    m.box(0,z+.344,L,.136,postTop-.337,postTop+.307,wood);
    flat(m,0,z+.426,L-.046,postTop-.302,postTop+.281,0xffffff,sea?'chongsok':'sason');
    cover(m,0,0,rw+.688,rd+.698,postTop-.494,postTop+rise+1.56,.731);
  }
  pavilionRoof(m,rw,rd,postTop+.93,rise);
}

// Wetting height follows the coarse water triangles under the cliff.
// It changes the colour of the joints, without moving the sea surface.
function tide(x,z){
  const sat=x=>min(1,max(0,x));
  const shelf=1+4.5*sat((x+23.77)/10)-2.5*sat((x-16.23)/10)-sat((x-56.23)/10);
  return -23+shelf*sat((z+32.46)/10)*max(sat((-x-54)/10),sat((x-96)/10));
}

// Irregular six and eight sided joints. The shorter courses are split by
// transverse cracks. Each shaft has a shallow chipped crown and sloping toe.
function basalt(m,x,z,r,top,k,lean=0) {
  const n=k%4?6:8, h=top+23;
  const colors=[0x8c8077,0x836e62,0x9b8473,0x847c77,0xad8869,0x826e62,0x908273];
  const stone=colors[k%colors.length];
  const wet=min(.58,max(.046,(23+tide(x,z)+.716+.286*sin(k*2.31))/h));
  const large=m.near&&x>-68&&x<92&&top>-14;
  const split=wet+(1-wet)*(.517+.193*cos(k*3.94));
  const rows=large?[-2.07/h,wet,split,.929,1]:m.near?[-2.07/h,wet,1]:[-2.07/h,1];
  const rim=(i,f)=>{
    const a=TAU*(i/n+.215*sin(k)),j=sin(k+2*a);
    const q=r*(1+.087*cos(a*3+k)+.136*(1-f)+(f===1&&large?-.079+.039*j:0));
    const u=x+q*cos(a)+lean*(1-f)+.128*sin(f*PI)*j;
    const v=z+q*sin(a)+f*.13;
    const y=-23+f*h+min(r*.184,.372)*f*sin(a+k);
    return [u,y,v];
  };
  for(let i=0;i<n;i++){
    const c=tint(stone,.909+.113*sin(i*2.38+k));
    const texture=['rust','ash','iron'][(i+2*k)%3];
    for(let j=1;j<rows.length;j++) {
      const low=rows[j-1],high=rows[j];
      const p=[rim(i,low),rim(i+1,low),rim(i+1,high),rim(i,high)];
      if(!m.near)m.face(...p,c);
      else if(j===1)m.face(...p,tint(0x544b43,.814+.161*sin(k+i)));
      else {
        const f=high===1&&large?1.153:1.026+.097*sin(j*2.04+i);
        const offset=.111+.087*sin(i+k),step=.706+.089*cos(i*1.93+k);
        const start=.077+.073*cos(i+k*1.337),end=.877+.121*sin(k);
        const flip=(k+i)%2===0;
        image(m,texture,...p,tint(c,f),offset+(low-wet)*step,offset+(high-wet)*step,
          flip?end:start,flip?start:end);
      }
    }
    const crown=[x+.127*r*sin(k),top+.081,z+.092];
    m.tri(rim(i,1),rim(i+1,1),crown,tint(c,k%8===0?1.397:1.169));
  }
}

// Broken shafts on the lower bench have a visible end face. A slight
// skew separates the fragments instead of laying a continuous ledge.
function fragment(m,x,y,z,r,run,angle,k) {
  const hue=k%2?0x877565:0x76685c;
  m.frame(x,z,angle,()=>{
    const end=(i,s)=>{
      const a=i*TAU/6+.397+.17*k;
      const t=r*(.949+.109*sin(3*a+k));
      return [s*(run*.5+.161*r*cos(2*a+k)),y+.102*s*run+cos(a)*t,sin(a)*t];
    };
    for(let i=0;i<6;i++){
      const a=end(i,-1),b=end(i+1,-1),u=end(i,1),v=end(i+1,1);
      m.face(a,b,v,u,tint(hue,.943+.113*cos(i*2+k)));
      for(const s of sides)m.tri(end(i,s),end(i+1,s),[s*run*.5,y+s*run*.102,0],tint(hue,1+.094*cos(i+k)));
    }
  });
}

function coast(m) {
  // Local metres. Three-dimensional detail is concentrated in the central
  // reach around the pavilion. The return at +X forms the notch by the stacks.
  // The 10 m terrain mesh rolls into the sea. Retain the mapped changes
  // in direction, stepping the outermost joints seaward over that slope.
  const rim=[[-169,-16,-14.7],[-107,-11.7,-13.2],[-55.6,-11.9,-8.1],
    [-38,-13.42,-2.66],[-18,-18.46,-.53],[-5.3,-22.88,-.33],[9.2,-23.1,-2.184],
    [15.6,-22.4,-5.769],[17.6,-19.9,-8.847],[12.7,-16.6,-5.233],[11,-12.1,-2.149],
    [13.3,-7.7,-.62],[21.5,-4.9,-.71],[48.4,-4.7,-1.22],[72.4,-3.41,-3.4],
    [99.6,-2.1,-5.87],[166.8,-4.26,-6.78],[213.8,-3.26,-8.65]];
let seed=23;
  for(let i=1;i<rim.length;i++) {
    const [x,z,t]=rim[i-1],[u,v,h]=rim[i],l=hypot(u-x,v-z),dx=(u-x)/l,dz=(v-z)/l;
    const gap=(m.near?2.22:7.34)*(i<3||i>15?1.73:1);
    const n=Math.ceil(l/gap),radius=.807*l/n;
    for(let j=0;j<n;j++) {
      const f=(j+.5)/n,k=seed++,a=x+(u-x)*f,b=z+(v-z)*f,c=t+(h-t)*f;
      const crest=c+.592*sin(k*2.14)+.246*cos(k*4.51);
      basalt(m,a,b,radius,crest,k,.466*cos(k*1.79));
      if(m.near&&i>2&&i<16&&k%4!==2) {
        const r=radius*(.741+.109*sin(k*1.91)),off=1.409*radius;
        const low=crest-(k%4===1?11.28:3.82)-2.24*sin(k);
        basalt(m,a+dz*off,b-dx*off,r,max(-19.4,low),k+7,.62);
      }
      if(m.near&&j%3===0) {
        const q=2.8+.38*sin(k),u=a+dz*q,v=b-dx*q;
        const y=tide(u,v)+.516+.313*cos(k);
        m.ring(u,v,radius*1.83,radius*1.538,-25.1,radius*.68,radius*.84,y,0x62564c,6);
        if(i>3&&i<14)fragment(m,u+.183*radius,y,v-.713*radius,radius*.542,2.519*radius,k*1.94,k);
      }
      if(m.near&&i>=4&&i<=13&&k%3===0){
        const q=min(.918,radius*.62);
        juniper(m,a,b+.13,crest-.034,q,k);
      }
    }
    // Backfill between the surveyed coast and the rolled terrain mesh.
    const d=dx<0?1.181:min(16.34,l*2.11);
    const a=[x,t-.8,z],b=[u,h-.8,v],q=[u-dz*d,h-2.36,v+dx*d],p=[x-dz*d,t-2.36,z+dx*d];
    m.turf(()=>m.face(a,b,q,p,0x6e754e));
    m.face(a,b,[u,-25,v],[x,-25,z],0x786456);
    m.face(p,q,[q[0],-24,q[2]],[p[0],-24,p[2]],0x655449);
  }
  // Return into the cleft behind the upright group. This staggered
  // second line conceals the single triangular slope of the height grid.
  const fold=[[11.58,-14.16,1.69,-1.44],[13.217,-15.269,1.81,-.873],
    [15.51,-15.124,1.784,-.264],[17.682,-14.675,1.689,-.462],
    [19.681,-12.862,1.841,-1.181],[20.712,-10.431,2.07,-2.323],
    [21.811,-8.316,2.285,-2.684],[23.82,-6.615,1.857,-1.717],
    [20.622,-17.392,2.028,-7.538],[22.412,-18.486,1.965,-10.88],
    [24.186,-20.961,1.896,-14.723]];
  for(const [i,[x,z,r,h]]of fold.entries()){
    basalt(m,x,z,r,h,376+i,.342);
    if(m.near&&i%2===0&&i<=7)juniper(m,x,z+.422,h-.042,1.439,i);
  }
  // Low seated columns along the bay are interrupted by pockets of scree.
  for(let i=0;i<43;i+=(m.near?1:2)) {
    const x=16.2+i*4.67,z=-13.67+2.53*sin(i*1.63);
    const h=max(-18.76,-9.83-.161*i+3.2*cos(i*.61));
    basalt(m,x,z,m.near?3.57:5.281,h,211+i,.93);
    if(m.near&&i%2)m.ring(x+1.42,z-3.22,3.4,4.3,-24.11,2,2.24,tide(x,z)+1.211+sin(i),0x706253,6);
  }
  // Four high groups offshore. Each stands in a broken collar of lower
  // prisms and splinters. Other groups diminish towards both headlands.
  for(const [i,[x,z,r,h]] of [
    [19.95,-24.65,1.65,-5.16],[26.85,-28.7,1.76,-1.77],[33.22,-24.51,1.85,-2.44],
    [40.52,-21.28,1.48,-5.846],[51,-24.15,1.26,-10.94],[60.35,-21.82,1.92,-9.86],
    [-44.01,-20.36,2.01,-8.52],[-53.84,-19.34,1.63,-12.9],[-67.77,-19,2.29,-15.6],
  ].entries()) {
    basalt(m,x,z,r,h,110+i,.41);
    if(m.near)for(const s of sides)basalt(m,x+s*r,z+.3*r,r*.59,h-1.33+s*.83,128+i+s,-.32);
    const y=tide(x,z);
    m.ring(x,z,r*2.27,r*1.82,-25,r*1.45,r*1.34,y+.972,0x625650,7);
    if(m.near){
      for(let j=0;j<3;j++){
        const u=x+r*(j-1)*1.286,v=z-r*(1.151+.433*cos(i+j));
        const h=tide(u,v)+.613+.491*sin(i+j*1.789);
        m.ring(u,v,2.17,1.874,h-2.311,1.428,1.238,h,0x524e46,6,0x766858,.441*j);
        if(j===2)fragment(m,u+.411,h+.033,v-.434,.452,2.481,i*1.79,j+i*11);
      }
      fragment(m,x+.242,y+1.013,z+1.216,.714,6.147,.394+i*1.11,i);
      if(i===1||i===3||i===6)juniper(m,x-.183,z+.131,h-.053,.92,i+73);
      if(i<4)for(let j=0;j<4;j++){
        const a=j*1.573+.691*i;
        basalt(m,x+1.133*r*cos(a),z+1.089*r*sin(a),.653*r,h-5.96+2.471*cos(i*2+j),170+i*4+j,.496*sin(a));
      }
    }
  }
  if(m.near)for(let i=0;i<21;i++){
    const x=-9.624-i*1.835,z=-21.854+2.813*sin(i*3.21);
    const y=tide(x,z)+1.019+.631*cos(i*2.583);
    basalt(m,x,z,1.932,y,i+310,.283);
    fragment(m,x-.47,y+.183,z-.643,.826,3.218,i*2.33,i+71);
  }
}

function redLight(m) {
  // OSM n14323899259, red lattice tower. Light plane absolute 39 m.
  const paint=0x984033, bright=0xc8563e;
  const leg=(x,z,y)=>[x*(2.42-.106*y),y,z*(2.42-.106*y)];
  for(const x of sides)for(const z of sides) {
    m.box(2.38*x,2.38*z,1.02,1.02,-1.08,.52,grey);
    m.rect(2.38*x,2.38*z,1.02,1.02,.52);
    m.beam(leg(x,z,.41),leg(x,z,14.52),.24,paint);
    m.rect(2.28*x,2.28*z,.41,.41,5.2);
    for(let k=0;k<5;k++) {
      const a=.52+k*2.79,b=a+2.79;
      const p=leg(x,z,a),q=x===z?leg(-x,z,b):leg(x,-z,b);
      m.beam(p,q,.124,bright);
      if(m.near) {
        m.beam(x===z?leg(-x,z,a):leg(x,-z,a),leg(x,z,b),.112,paint);
        m.beam(x===z?leg(-x,z,a):leg(x,-z,a),p,.134,paint);
      }
    }
  }
  if(m.near) {
    m.rect(0,0,5.167,5.167,14.661);
    for(const x of sides)m.box(x*.34,0,.086,.085,.09,14.32,iron);
    for(let i=0;i<31;i++)m.box(0,0,.73,.082,.3+i*.45,.39+i*.45,iron);
    m.rect(0,0,.69,.14,14.4);
  }
  m.box(0,0,3.63,3.63,14.24,14.6,paint);
  if(m.near)for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    m.box(0,1.73,3.54,.09,15.53,15.64,bright);
    for(const x of [-1.72,0])m.box(x,1.73,.11,.11,14.56,15.64,bright);
  });
  m.disc(0,0,.77,14.6,15.64,bright,10);
  m.disc(0,0,.61,15.6,16.4,0xffefc2,10);
  m.ring(0,0,.84,.84,16.36,.25,.25,16.78,paint,10);
}

// The cap is broken into overlapping turf pads where the seaward edge
// of the basalt is exposed. Each clump has a low dark underside.
function headland(m) {
  const plants=[
    [-34.43,-13.392,-2.044,3.198],[-29.52,-14.855,-1.581,3.433],
    [-23.954,-16.221,-1.217,3.012],[-19.264,-17.434,-.524,2.427],
    [-15.29,-18.423,-.463,2.167],[-11.929,-19.891,-.475,2.593],
    [-7.296,-21.419,-.391,1.537],[-3.604,-22.853,-.441,1.94],
    [-.782,-23.136,-.762,1.687],[3.343,-22.646,-1.241,2.057],
    [6.576,-22.947,-1.772,1.787],[24.087,-4.067,-.773,3.41],
    [30.432,-4.04,-1.121,3.344],[36.82,-3.914,-1.511,4.671],
    [45.422,-3.91,-1.967,5.154],[54.151,-3.291,-2.398,4.933]
  ];
  for(const [i,[x,z,y,r]] of plants.entries()){
    if(!m.near){
      if(!(i%3))spray(m,x,z,y-.73,r*1.71,r,.684*r,0x606c46,5);
      continue;
    }
    m.turf(()=>tuft(m,x,z,y-1.684,r*1.211,r*.825,1.596+.193*r,0x788250,8));
    const c=tint(0x667d41,1+.114*sin(i*3.56));
    for(let j=0;j<3;j++){
      const u=x+(j-1)*r*.682,v=z+.477*sin(i*2+j);
      needles(m,u,v,y-.456,r*.484,r*.437,r*(.345+.057*cos(j+i)),c);
    }
    if(i===2||i===4||i===13||i===15)
      windPine(m,x,y-.047,z,3.623+.627*sin(x),1.734*cos(z),i===2||i===4);
  }
}

// Narrow coastal shelves have a flat walkable centre and a chipped lip
// that joins the rock face. Only the centre has a walking surface.
function shelf(m,x,z,w,d,y,k){
  const point=(x,z)=>[x,y,z];
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  m.tread(x,z,w,d,y);
  m.turf(()=>image(m,'grain',point(a,e),point(b,e),point(b,c),point(a,c),k<2?0x96a067:0x93935f));
  const edge=(u,v,r,s)=>{
    const length=hypot(r-u,s-v),nx=(s-v)/length,nz=-(r-u)/length;
    const n=m.near?Math.ceil(length/1.88):1;
    const p=i=>{
      const x=u+(r-u)*i/n,z=v+(s-v)*i/n;
      const seed=1.9*x+4.64*z+k,t=1.182+.513*sin(seed);
      return [[x,y,z],[x+nx*t,y-.289+.154*cos(seed),z+nz*t],
        [x+nx*t*1.69,y-2.84+.98*sin(seed),z+nz*t*1.69],[x+nx*t*1.42,-24.26,z+nz*t*1.42]];
    };
    for(let i=0;i<n;i++){
      const [a,b,c,d]=p(i),[q,r,s,t]=p(i+1);
      m.turf(()=>shaded(m,[a,q,r,b],[0x8b965d,0x8b965d,0x777b51,0x7f774f]));
      if(!m.near)continue;
      image(m,'ash',c,s,r,b,tint(0x948466,.917+.083*sin(i*3.66)));
      m.face(c,s,t,d,0x776858);
    }
    return [p(0),p(n)];
  };
  const ends=[edge(a,c,b,c),edge(b,c,b,e),edge(b,e,a,e),edge(a,e,a,c)];
  for(let j=0;j<4;j++){
    const [p,q,r,s]=ends[j][1],[,u,v,w]=ends[(j+1)%4][0];
    m.turf(()=>m.tri(p,q,u,0x858658));
    if(m.near){
      m.face(q,r,v,u,0x887257);
      m.face(r,s,w,v,0x776858);
    }
  }
}

function trail(m,points,seed) {
  const section=(i,s)=>{
    const [x,z,y,r]=points[i];
    const a=points[max(0,i-1)],b=points[min(points.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],f=s*r*(1+.108*cos(i*3.41+seed+s))/hypot(dx,dz);
    return [x+dz*f,y,z-dx*f];
  };
  for(let j=1;j<points.length;j++){
    const p=section(j-1,-1),q=section(j-1,1),u=section(j,1),v=section(j,-1);
    image(m,'grain',p,v,u,q,tint(0xd1b88c,.946+.043*cos(j+seed)));
    for(const s of sides){
      const a=s===1?q:p,b=s===1?u:v;
      const side=([x,y,z],i)=>[x+(x-points[i][0])*.23,y-.024,z+(z-points[i][1])*.23];
      m.face(a,b,side(b,j),side(a,j-1),0xa79b69);
    }
  }
}

// Wind-bent grass, grit and small violet flower heads in the rock cracks.
function margin(m,x,z,y,k){
  m.turf(()=>{
    for(let i=0;i<18;i++){
      const u=x+.784*cos(i*2.111+k),v=z+.417*sin(i*3.83);
      const h=.212+.164*cos(i-k);
      m.tri([u-.083,y-.087,v],[u+.061,y-.087,v+.053],[u+.134,y+h,v+.09],
        i%2?0x91a357:0x66733f);
      if(i%4===2&&h>.147){
        const [a,b,c]=[u+.123,y+h-.024,v+.081];
        m.tri([a-.069,b+.059,c],[a+.073,b+.081,c+.026],[a,b-.051,c],0xb897c1);
        m.tri([a,b+.094,c-.061],[a,b+.079,c+.077],[a,b-.051,c],0xd7a7d7);
      }
    }
  });
}

export function chongsok(m) {
  coast(m);
  headland(m);
  m.frame(0,0,92.78*DEG,()=>pavilion(m,true));
  shelf(m,-17.67,-.71,28.44,5.12,.018,0);
  shelf(m,-21,-7.67,20.8,10.58,-.035,1);
  shelf(m,-.43,-12.75,21.32,10.65,-.051,2);
  shelf(m,.25,-18.9,15.52,3.58,-.12,3);
  for(const [x,z,h,r] of [[-30.5,3.79,4.4,1.25],[-17,11.5,6.72,-1.12],[-9.23,-7.226,5.388,-.831],
    [9.5,-9.7,5.83,-.85],[11.21,-6.4,3.84,1.24],[12.45,12.27,4.5,1.67],
    [27.6,17.43,5.83,-.64],[58,21.7,6.55,1.1],[-26.84,-11.83,4.98,1.628],
    [-33.833,1.823,4.27,.74],[18.441,7.09,5.681,.759]])
      windPine(m,x,-.116,z,h,r,true);
  if(m.near) {
    // Stop at the irregular turf lip. There is no continuous rail in the
    // reference views. Keep the western viewing path and stair clear.
    for(const [x,z,w,d] of [[-31.34,-7.988,.176,10.21],[-21.27,-12.972,20.24,.162],
      [-11.06,-15.57,.161,5.313],[-9.264,-18.017,3.671,.153],[-7.461,-19.31,.152,2.974],
      [.258,-20.661,15.623,.152],[8.022,-19.31,.134,2.854],[9.137,-18.051,2.371,.131],
      [10.186,-14.742,.174,6.78]])m.rect(x,z,w,d,.477);
    trail(m,[[-32.401,-2.277,.043,1.133],[-27.219,-2.064,.049,1.217],
      [-21.773,-1.748,.052,1.429],[-17.539,-1.342,.056,1.169],
      [-12.084,-.848,.048,1.224],[-8.119,-.277,.051,1.117],[-5.463,-.264,.048,1.042]],1);
    trail(m,[[-24.118,-2.873,.032,1.076],[-23.529,-5.172,-.004,1.064],
      [-22.011,-8.422,-.009,1.208],[-18.811,-9.145,-.005,1.133],
      [-14.567,-9.633,-.008,1.269],[-10.602,-10.908,-.002,1.011],
      [-6.116,-12.148,-.019,1.249],[-3.623,-13.184,-.017,1.063],
      [-1.804,-16.352,-.017,1.207],[-.563,-18.257,-.021,1.294],[.842,-19.839,-.089,1.281]],2);
    for(let i=0;i<12;i++)juniper(m,-21+i*2.92,15.5+2.75*sin(2.31*i),-.09,1.82+.35*cos(i),i,true);
    for(const [i,[x,z,r]] of [[-25,3.21,1.62],[-22,3.2,1.58],[-13.48,4.17,1.417],[-11.27,3.77,1.804],
      [-16.263,-11.871,.984],[-8.84,-14.26,1.484],[-4.718,-19.748,1.078],
      [8.61,-11.03,1.152],[10.12,-8.6,1.716],[9.67,-6.26,1.354],[10.84,3.11,1.321],
      [17.66,8.2,2.027],[26,14.17,1.425],[36.1,16.58,2.161],[-28.89,-11.283,1.531],
      [-30.483,-8.627,1.193],[7.44,-16.623,.838],[2.991,-19.962,.872]].entries()) {
      juniper(m,x,z,-.09,r,i,true);
      const u=x+.674*r,v=z+.132*r,t=.315+.128*sin(i*5);
      m.ring(u,v,.517,.476,-.28,.296,.238,t,0x837566,6);
      m.rect(u,v,.947,.837,max(.528,t));
    }
    for(const [i,[x,z,y]] of [[-20.611,-12.166,-.044],[-17.509,-11.822,-.067],[-9.937,-12.417,-.073],
      [-5.604,-19.76,-.136],[3.188,-19.437,-.132],[6.492,-16.371,-.068],[8.57,-12.618,-.065],
      [7.681,-19.715,-.132],[5.373,-19.986,-.136],[5.881,-9.255,-.061],[-29.93,-8.242,-.054],[-13.28,-4.58,-.046]].entries())margin(m,x,z,y,i);
    for(const [x,z,h] of [[-25.71,5.752,2.316],[-20.831,9.772,3.241],[16.412,5.332,2.947],
      [22.18,14.321,3.824]])willow(m,x,-.094,z,h,x);
  }
  m.frame(43.79,13.91,0,()=>redLight(m));
}

// The lake rock rounds over at its shoulders. Neither the dark wet collar
// nor the higher drying line is a new water surface. Both follow the stone.
function graniteRock(m,x,z,w,d,h,c,phase=0,n=12) {
  if(!m.near)n=6;
  const wet=min(.231,h*.216),dry=min(.443,h*.357);
  const rows=m.near&&n>=16?[[1.046,-.666],[1,wet],[.974,dry],[.904,.479*h],
    [.787,.683*h],[.623,.841*h],[.423,.938*h],[.234,.983*h]]
    :m.near?[[1.038,-.716],[1,wet],[.954,dry],[.823,.641*h],[.581,.881*h],[.309,.972*h]]
    :[[1,-.641],[.71,.817*h]];
  const rim=(i,[r,y])=>{
    const a=i*TAU/n+phase,f=r*(1+.067*sin(3*a+phase)+.022*cos(5*a-x))*.5;
    const u=x+w*(cos(a)*f+.086*(1-r)),v=z+d*(sin(a)*f+.075*(1-r));
    const t=y===wet||y===dry?.021*sin(4*a+x):h*.032*r*cos(2*a+phase);
    return [u,y+t,v];
  };
  for(let i=0;i<n;i++) {
    const color=tint(c,.984+.037*sin(i*2.27+phase));
    for(let j=1;j<rows.length;j++) {
      const a=rows[j-1],b=rows[j],points=[rim(i,a),rim(i+1,a),rim(i+1,b),rim(i,b)];
      if(!m.near)m.face(...points,tint(color,.786));
      else if(j<=2)m.face(...points,tint(j===1?0x665946:0x958167,1+.086*cos(i*2.39+phase)));
      else {
        const t=.612+.317*cos(i*1.962+phase);
        image(m,'granite',...points,tint(color,.776+min(j*.061,.319)),.042,t,i%2?.051:.919,i%2?.94:.041);
      }
    }
    const row=rows[rows.length-1];
    m.tri(rim(i,row),rim(i+1,row),[x+w*.083,h,z+d*.074],tint(color,1.023));
  }
}

// The granite at the landing is almost flat. Smooth flanks disguise the
// joins between the walking rectangle and the surrounding rounded rock.
function landing(m,w,d){
  const x=w/2,z=d/2,y=1.34;
  m.tread(0,0,w,d,y);
  if(!m.near){
    m.box(0,0,w,d,.181,y,0xb2a893,0,1,1,0xbfb299);
    return;
  }
  const n=Math.ceil(w/2.25);
  for(let i=0;i<n;i++){
    const u=-x+i*w/n,v=-x+(i+1)*w/n;
    image(m,'granite',[u,y,z],[v,y,z],[v,y,-z],[u,y,-z],0xd1c3a9,.032,.514,i%2?.013:.986,i%2?.98:.023);
    for(const s of sides){
      const p=k=>{
        const a=-x+k*w/n,t=.54+.113*sin(k*4.141);
        return [[a,y,s*z],[a,1.245,s*(z+t)],[a,.914,s*(z+t*1.78)],[a,.026,s*(z+t*2.258)]];
      };
      const a=p(i),b=p(i+1);
      for(let j=0;j<3;j++)image(m,'granite',a[j+1],b[j+1],b[j],a[j],
        [0xcdbfa6,0xbeb09b,0xab9e88][j],0,.213+.091*j);
    }
  }
  for(const s of sides)m.face([s*x,.052,z],[s*x,.052,-z],[s*x,y,-z],[s*x,y,z],0xb8ad96);
}

function pavilionRock(m) {
  // Slightly staggered granite domes and the long tongue running out
  // towards the northeast end of the OSM outline of w245610629.
  graniteRock(m,2.4,-2.75,16.5,15.6,1.99,0xb7ad99,1,18);
  graniteRock(m,8.91,-3.71,8.47,12.44,3.959,0xb8af9d,.4,23);
  graniteRock(m,6.07,-7.93,12.83,10.819,3.671,0xbeb5a8,1.51,23);
  graniteRock(m,4.728,-11.124,9.844,7.322,1.127,0xbfbaa6,.747,15);
  graniteRock(m,9.119,-10.831,8.533,5.132,.963,0xc9baa4,.044);
  graniteRock(m,9.77,2.42,5.243,5.913,1.312,0xb6ab94,2.027);
  graniteRock(m,1.903,2.15,8.991,7.173,1.107,granite,.91);
  graniteRock(m,-6.6,8.47,12,11.77,1.266,0xb5ad93,1.71,16);
  graniteRock(m,-2.6,8.18,8.94,8.6,1.213,0xcabb99,2);
  graniteRock(m,-9.47,12.64,7.6,5.72,1.036,0xc6bca8,.1,16);
  graniteRock(m,-6.71,3.53,3.89,5.7,1.47,0xb1a78e,1.46);
  graniteRock(m,4.78,6.226,5.21,4.28,1.091,0xb4ae9a,.36);
  if(m.near){
    graniteRock(m,11.261,-7.626,4.343,8.158,.811,0xc0b397,1.451);
    graniteRock(m,10.209,-5.741,4.19,6.157,1.845,0xb9ad99,.28);
    graniteRock(m,-4.08,3.913,5.329,5.616,1.302,0xb9ad97,.618);
    graniteRock(m,3.186,1.468,5.838,4.247,2.109,0xada592,.328);
    graniteRock(m,-1.412,-5.77,6.285,6.714,1.448,0xc5b59f,1.123);
    graniteRock(m,3.922,-9.176,5.066,5.462,2.661,0xb6a895,.477);
    m.rect(8.905,-3.906,7.803,8.141,4.034);
    m.rect(5.636,-8.452,10.923,6.863,3.72);
    m.rect(2.668,1.529,3.761,2.774,2.132);
    cover(m,1.8,-3.08,6.95,4.641,2.934,3.657,.756);
  }
  // The steps begin in the left bay. There is no causeway from Waudo.
  m.frame(-4.54,6.91,-34.2*DEG,()=>landing(m,13.2,2.95));
  m.frame(-.22,4.33,0,()=>landing(m,3.54,2.11));
  m.frame(1.8,-3.08,0,()=>pavilion(m,false));
  m.frame(-4.34,3.41,-.44,()=>{
    for(const s of sides) {
      const x=s*.47;
      m.box(x,0,.827,.194,.612,2.462,0xccc9bf);
      if(m.near){
        m.box(x,0,.932,.312,1.263,1.467,0xa69e90);
        m.box(x,0,.867,.229,2.438,2.498,0xdedbd1);
        if(s<0)flat(m,x,.113,.719,1.529,2.388,0xffffff,'guide');
        else image(m,'guide',[x-.338,1.596,.114],[x+.338,1.596,.114],
          [x+.338,2.339,.114],[x-.338,2.339,.114],0xebe8e0,.06,.728);
      }
    }
    m.rect(0,0,1.861,.317,2.496);
  });
  if(m.near){
    // The branch forks seen in the November view stay after autumn.
    for(const [i,[x,z,r,h]] of [[9.6,4.941,1.787,1.911],[7.887,5.697,1.771,1.834],
      [6.544,5.117,1.94,1.729],[7.138,3.937,2.053,1.531],[10.148,5.071,1.243,1.488]].entries()){
      graniteRock(m,x,z,r*1.43,r,.342+.171*sin(i),0x9e9682,i*.71,8);
      willow(m,x,.187,z,h*.864,i);
    }
  }
}

function lakeIslets(m) {
  // Bare rock w245610628 and the steep pine-clad granite shelves of Waudo
  // w211559585. The lower granite skirts meet the lake at y = 0.
  graniteRock(m,-33.4,138.1,9.73,19.44,2.73,granite,.8);
  graniteRock(m,-29.91,141.25,6.27,10.36,1.32,0xbeb196);
  windPine(m,-33.49,2.23,137.31,4.78,1.21);
  const shore=[[46.6,275],[41.1,292],[46.8,307.8],[59.1,316.2],[73.3,319.9],
    [85.6,310.6],[87.5,289.2],[80.9,276.2],[81.8,255.8]];
  for(let i=0;i<shore.length;i++) {
    const [x,z]=shore[i],h=4.8+1.23*cos(i*2.28);
    graniteRock(m,x,z,15.7,20.53,h,i%2?0x948d7e:0xb7aa95,i*.29,10);
    if(m.near)windPine(m,x+.54,h-.51,z,6.97+1.4*sin(i),1.65*cos(i));
  }
  for(let i=0;i<13;i++) {
    const x=64.2+12.42*sin(i*3.92),z=213+7.42*i;
    const c=tint(pine,1+.16*cos(i)),y=8.35+2.41*sin(i*2.43);
    m.ring(x,z,15.4,14.3,-1.17,12.53,11.87,3.743,0x786e5c,7);
    if(!m.near){
      m.ring(x,z,13.87,11.82,1.35,7.38,6.57,y+3.97,c,7);
      continue;
    }
    tuft(m,x,z,1.886,14.816,12.211,y+2.383,c,9);
    for(let j=0;j<4;j++){
      const a=j*1.572+i*.823,u=x+7.122*cos(a),v=z+6.114*sin(a);
      const h=y+2.462*cos(i+j);
      tuft(m,u,v,2.877,6.803,6.712,h,tint(c,1.147+.071*cos(a)),7);
      needles(m,u+.871,v,2.395+h,5.68,5.36,2.516,tint(c,1.212));
    }
  }
}

// Danphung pavilion. The bright headland on the May 2026 52SDH scene
// fixes the approximate position. Curved balcony on piles, aqua roof and
// stepped bathing shore follow photographs from 2014 and 2018.
function lakesideHouse(m) {
  const aqua=0x529e9c,trim=0xc2d4ce,glass=0x465867;
  const at=(i,r,y)=>{
    const a=PI*(i/16-.5);
    return [r*sin(a),y,.14+r*cos(a)];
  };
  // The curved sun room projects beyond a rectilinear, three-storey wing.
  // Its middle level has a round window and the upper one opens to a deck.
  m.box(0,-8.3,16.41,16.4,1.41,11.74,white,0,1,1,trim);
  m.rect(0,-8.3,16.41,16.4,11.74);
  m.box(-2.6,-9.3,13.62,14.29,11.7,12.08,white);
  const hip=[[-9.4,-2.1],[4.2,-2.1],[4.2,-16.46],[-9.4,-16.46]];
  for(let i=0;i<4;i++)m.tri(point(hip[i],12.07),point(hip[(i+1)%4],12.07),[-2.6,13.41,-9.27],aqua,TEX.tile);
  for(const x of [-6.82,-4.61,4.88,6.98]){
    m.box(x,.17,.43,.97,3.91,12.56,white);
    if(m.near)m.box(x,.66,.138,.22,4.1,12.61,trim);
  }
  m.box(-5.71,.16,1.93,.41,4.1,12.62,0xd8d7c9);
  m.box(-2.64,.04,1.48,.38,8.1,10.05,0x916d43);
  m.box(-2.64,.18,2.65,1.41,10.32,10.47,white);
  if(m.near){
    // Pale floral relief on the tall wall between the two white ribs.
    m.box(-5.71,.366,1.52,.078,7.81,11.806,0xede3c9);
    for(let j=0;j<4;j++) {
      const y=8.101+.847*j,u=-5.72+.173*sin(j*2.1),s=j%2?1:-1;
      m.beam([-5.72,y-.228,.49],[u,y+.529,.49],.089,0xbe9d65);
      for(const q of sides){
        const a=[u,y+.333,.524],b=[u+q*.312,y+.436+.156*s*q,.524];
        m.tri(a,b,[u+q*.219,y+.174,.524],q>0?0xc6a678:0xb39866);
        m.beam([u,y+.081,.483],[u+q*.434,y+.253+.091*s*q,.483],.057,0xc7b893);
      }
    }
    for(const x of [-2.979,-2.313])flat(m,x,.257,.548,8.681,9.883,glass);
    m.box(-2.64,.257,.082,.047,8.144,10.014,0x906f4c);
    for(const x of [1.87,3.039,5.565,6.34])for(const y of x>5?[4.731,8.469]:[8.461]){
      flat(m,x,-.052,.662,y,y+1.828,glass);
      m.box(x,.018,.816,.144,y-.116,y,trim);
      m.box(x,-.012,.057,.086,y,y+1.8,trim);
    }
    m.box(4.493,.142,.427,.641,7.74,12.039,white);
    m.box(-.204,.083,1.051,.558,7.74,12.149,white);
    m.box(1.73,.349,3.918,.559,10.771,11.029,white);
    for(let i=0;i<4;i++)m.box(2.44,1.191-.264*i,2.723,.262,7.647,7.794+.153*i,grey);
    // Round porthole to the left of the glass bay.
    const rim=(i,r)=>[-6.144+r*cos(i*TAU/14),5.427+r*sin(i*TAU/14),.461];
    for(let i=0;i<14;i++){
      m.tri(rim(i,.499),rim(i+1,.499),[-6.144,5.427,.461],glass);
      m.face(rim(i,.499),rim(i+1,.499),rim(i+1,.598),rim(i,.598),0xaea58d);
    }
    for(const x of [-6.241,-6.047])m.box(x,.492,.051,.05,4.944,5.912,white);
  }
  for(const s of sides) {
    m.box(8.34*s,-8.34,1.87,16.22,3.42,3.81,white);
    m.box(9.14*s,-8.34,.11,16.13,4.39,4.53,white);
    m.rect(s*8.78,-8.33,1.049,16.37,4.563);
    if(!m.near)continue;
    for(let k=0;k<13;k++)m.box(s*9.14,-.83-k*1.21,.12,.13,3.8,4.45,white);
    m.frame(8.23*s,-8.316,-s*PI/2,()=>{
      for(let i=0;i<6;i++){
        const u=(i-2.5)*2.246;
        for(const y of [4.193,8.128]){
          flat(m,u,.037,1.479,y,y+2.342,glass);
          m.box(u,.089,.076,.135,y,y+2.342,trim);
          m.box(u,.077,1.576,.154,y-.101,y,trim);
        }
      }
      m.box(0,.591,16.658,1.197,7.382,7.734,white);
      m.box(0,1.053,16.478,.13,8.408,8.531,white);
      for(let i=-5;i<=5;i++)m.box(i*1.504,1.053,.101,.097,7.714,8.442,white);
    });
  }
  const n=m.near?16:8,stride=16/n;
  for(let i=0;i<n;i++) {
    const a=i*stride,b=(i+1)*stride;
    for(const y of [3.8,7.66]) {
      const r=y>5?8.3:9.15,rail=y>5?aqua:white;
      m.face(at(a,r,y-.33),at(b,r,y-.33),at(b,r,y),at(a,r,y),white);
      m.tri([0,y,0],at(a,r,y),at(b,r,y),grey);
      m.tri([0,y-.33,0],at(a,r,y-.33),at(b,r,y-.33),0x8b8c85);
      m.beam(at(a,r,y+.811),at(b,r,y+.811),.122,rail);
      m.beam(at(a,r,y),at(a,r,y+.83),.11,white);
      if(m.near) {
        m.beam(at(a,r,y+.149),at(b,r,y+.149),.173,white);
        if(!(i%2)){
          const rosette=t=>at(a+.519+.157*cos(t*PI/4),r,y+.49+.224*sin(t*PI/4));
          for(let j=0;j<8;j++)m.beam(rosette(j),rosette(j+1),.065,rail,3);
        } else for(const j of [.31,.69])m.beam(at(a+j,r,y+.217),at(a+j,r,y+.764),.063,rail);
      }
    }
    m.wall(at(a,5.78,3.81),at(b,5.78,3.81),at(a,5.78,7.38),at(b,5.78,7.38),0x9faeb5,TEX.glass,1,1);
    m.beam(at(a,5.85,3.77),at(a,5.85,7.39),i%4===0?.279:.122,white);
    if(m.near)m.beam(at(a,5.85,6.417),at(b,5.85,6.417),.104,trim);
    if(i%2===0) {
      const [x,,z]=at(a,7.19,0);
      m.disc(x,z,.242,-.542,3.523,grey,7);
      m.rect(x,z,.492,.492,3.55);
      if(m.near){
        m.disc(x,z,.321,.268,.547,0x98917e,8);
        m.disc(x,z,.327,3.164,3.501,0xc6c1b5,8);
      }
    }
  }
  m.block(Array.from({length:n+1},(_,i)=>{
    const [x,,z]=at(i*stride,9.15,0);return [x,z];
  }),7.74,3.47);
  // The real shore is stepped to the water. Resolve the ten shallow
  // treads and continue along the exposed sand under the curved porch.
  floor(m,-17.344,-8,15.617,16.3,-.38,1.986,granite,0xc7b79f);
  steps(m,-17.5,.15,14.86,5.37,.236,1.75,10,0xb6aea0);
  floor(m,-17.51,6.002,14.913,1.025,-.296,.348,0xa59475,0xc9b38e);
  floor(m,-.631,6.148,18.941,1.634,-.347,.411,0xae9c79,0xc8b48e);
  floor(m,-.541,7.492,18.432,1.171,-.426,.298,0xb19875,0xc1a77e);
  m.box(-17,-13.43,10.91,5.76,1.862,4.93,white);
  m.rect(-17,-13.43,11.737,6.767,5.31);
  m.box(-17,-13.43,11.52,6.42,4.92,5.21,white,0,1,1,trim);
  m.box(-16.58,-10.47,1.45,.13,1.9,4.32,0x906c4b);
  m.box(-16.58,-10.37,.095,.14,1.9,4.39,white);
  graniteRock(m,-12.413,8.23,3.774,2.672,.849,granite,.31);
  // On the west bank, low rounded granite extends the quay into the
  // trees. The shore here is below the approach height in the 10 m DEM.
  graniteRock(m,-30.792,-14.748,16.958,22.115,2.233,0xa49782,.625);
  graniteRock(m,-27.664,-4.414,8.812,13.886,1.728,0xb6a787,.96);
  graniteRock(m,-23.844,-20.762,14.862,14.516,2.212,0xaca18e,.448);
  if(m.near) {
    cover(m,0,4.812,18.893,9.791,2.897,8.644,.894);
    for(let j=0;j<6;j++){
      const x=j<3?-20.94+1.22*j:-14.952+1.192*(j-3);
      flat(m,x,-10.471,.923,2.59,4.271,glass);
      m.box(x,-10.429,.058,.116,2.59,4.271,white);
      m.box(x,-10.414,1.009,.161,2.533,2.619,grey);
    }
    for(const x of [-16.918,-16.242])flat(m,x,-10.377,.52,2.748,4.176,glass);
    for(let j=0;j<10;j++){
      const z=.16+.537*j,y=1.988-.175*j;
      m.box(-17.5,z+.491,14.865,.082,y-.044,y+.008,0xd6c8b3);
    }
    // Exposed sand feathers into the water below the walking plane.
    for(const [x,z,w,y] of [[-24.955,6.48,14.892,.333],[-10.097,6.938,.941,.398],[-9.714,8.053,18.367,.287]]){
      const sections=Math.ceil(w/1.71);
      const strip=i=>{
        const u=x+w*i/sections,v=z+1.148+.391*cos(u*1.341);
        return [[u,y,z],[u,y*.718,v-.333],[u,-.122,v+.247]];
      };
      for(let i=0;i<sections;i++){
        const [a,b,c]=strip(i),[d,e,f]=strip(i+1);
        image(m,'grain',b,e,d,a,0xcbb994);
        m.face(c,f,e,b,0xae9673);
      }
    }
    for(let i=0;i<5;i++){
      const x=-8.3+i*3.945;
      m.ring(x,7.825,2.75,1.731,-.349,1.58,.822,.236,0xbba581,9);
    }
    windPine(m,-14.8,1.91,-20.82,7.68,.91,true);
    windPine(m,15.51,1.9,-14.21,8.66,-1.61,true);
    for(let i=0;i<7;i++)juniper(m,12.38+i*1.12,-9.82+sin(i*2),1.9,1.44,i,true);
    for(let i=0;i<6;i++){
      const x=-26.482-.943*i,z=-1.271-2.178*i;
      juniper(m,x,z,1.121+.143*i,1.424+.327*sin(i),i);
    }
    graniteRock(m,-26.043,1.479,5.176,5.824,1.238,0xb7a593,.796);
    graniteRock(m,-29.152,2.218,6.073,4.876,.679,0xa39782,.179);
    for(const [x,z,h,r] of [[-23.783,-19.785,9.24,1.556],[-29.71,-14.952,8.313,.711],
      [-10.681,-26.31,9.187,-1.616],[21.58,-8.224,7.551,1.369]])
        windPine(m,x,z<-24?2.412:2.025,z,h,r);
  }
}

function redBridge(m) {
  const y=8.79,span=42.59,steel=0xb44b36,dark=0x893b2d;
  floor(m,0,0,span+7.5,2.319,y-.343,y,dark,0x70523e);
  if(m.near)for(let i=0;i<115;i++){
    const a=(span+7.5)*(i/115-.5)+.013,b=a+(span+7.5)/115-.026;
    image(m,'grain',[a,y+.019,-1.109],[a,y+.019,1.109],
      [b,y+.019,1.109],[b,y+.019,-1.109],tint(0xad8c71,1+.075*cos(i*2.144)));
  }
  if(m.near) {
    // The hillside curls round the end of the inlet. Leave the middle of
    // the mapped channel open beneath the bridge.
    for(const [x,z,w,d,h,k] of [[12.163,21.293,11.381,13.419,6.062,.86],
      [9.248,24.688,8.83,9.378,3.719,.217],[5.451,26.244,6.171,7.762,1.948,1.437],
      [16.679,19.776,13.736,13.292,10.354,.614],[-13.712,16.442,11.398,12.547,6.407,1.285],
      [-8.116,24.401,10.219,9.667,4.592,.348]])
        graniteRock(m,x,z,w,d,h,0xa59984,k,9);
    windPine(m,16.102,9.952,20.761,7.812,-1.673);
    windPine(m,-13.602,6.221,16.191,6.813,1.798);
    juniper(m,11.761,20.853,5.982,2.314,5);
    juniper(m,9.466,24.611,3.642,2.448,6);
    juniper(m,-8.036,23.68,4.312,2.417,8);
  }
  for(const s of sides) {
    const z=s*1.1;
    m.box(0,z,span+7.68,.099,y+.979,y+1.098,steel);
    m.box(0,z,span+7.68,.076,y+.481,y+.566,steel);
    m.box(0,z,span+7.56,.119,y-.392,y+.136,steel);
    m.rect(0,z,span+7.71,.138,y+1.122);
    if(m.near){
      m.box(0,z,span+7.643,.069,y+.249,y+.305,dark);
      m.box(0,z,span+7.643,.065,y+.729,y+.798,steel);
      for(let k=-16;k<=16;k++)m.box(k*1.519,z,.102,.101,y,y+1.126,steel);
    }
    const x=span*.495*s;
    m.box(x,0,1.71,2.67,y-2.07,y-.19,grey);
    const back=s<0?19.173:12.687;
    graniteRock(m,back*s,0,11.359,11.216,y-.734,0x948c79,.38*s,10);
    for(const j of sides){
      graniteRock(m,(back+.712)*s,j*6.7,14.379,9.551,y-.341,0x8c8777,.294*s*j,10);
      if(!m.near)continue;
      graniteRock(m,(back-.921)*s,j*11.614,14.744,9.742,y-.718,0x928875,.919*s*j,9);
      graniteRock(m,(back-4.687)*s,j*4.832,8.851,8.328,y*.513,0xb5a991,.489*s*j,10);
      graniteRock(m,(back-6.697)*s,j*8.434,5.381,8.135,y*.217,0xb5ab96,.276*j,9);
      if(j===1){
        graniteRock(m,(back+2.885)*s,j*14.983,9.947,12.053,y-.892,0x9d9481,.861*s,9);
        juniper(m,(back+.488)*s,13.68,6.583,3.215,2*s);
        juniper(m,(back-4.812)*s,5.848,3.439,1.417,4*s);
      }
      windPine(m,(back+.298)*s,8.374,j*6.382,7.564+.781*s*j,-1.24*j,true);
      juniper(m,(back+.166)*s,j*4.388,7.462,2.531,j+s,true);
      juniper(m,(back+2.412)*s,j*6.792,7.754,3.231,j*s,true);
      juniper(m,(back+.651)*s,j*9.993,7.052,3.461,j*s);
    }
    // Pale outcrops and wind-bent pines frame the two abutments, leaving
    // a strip of land at either end so the span has no step at the join.
    if(m.near)for(const j of sides) {
      const a=s*24.5,b=j*5.862;
      m.ring(a,b,4.591,3.748,y-5.213,2.731,2.164,y+.432,granite,9);
      windPine(m,a,y+.427,b,9.487+s*j*1.35,-j*1.37,true);
      windPine(m,a+s*3.87,y-.178,b+j,8.722-j*.91,s*.83,true);
      juniper(m,a-1.083*s,b-j*2.162,y-.08,1.8,j*s,true);
      for(let k=0;k<3;k++){
        const u=a+s*(k*6.675-3.293),v=b+j*(7.841+1.541*cos(k+a));
        const h=9.523+1.667*sin(k*2+b);
        windPine(m,u,6.33,v,h,1.316*cos(k+v));
        juniper(m,u,v,6.648,3.971,k);
      }
      m.ring(a-6.419*s,b+.328*j,5.849,4.291,-.776,3.757,2.125,7.891,0x827962,7);
    }
    for(const j of sides){
      m.box(x,j*1.11,.193,.183,y-.334,y+1.826,dark);
      m.rect(x,j*1.11,.211,.202,y+1.852);
    }
    m.beam([-x,y+1.789,z],[x,y+1.789,z],.064,iron);
    if(m.near)for(let i=-6;i<=6;i++) {
      const u=i*3.1;
      m.beam([u-1.54,y-.36,z],[u+1.55,y-1.083,z],.093,steel);
      m.beam([u+1.55,y-1.083,z],[u+1.55,y-.33,z],.093,dark);
      m.beam([u-1.55,y-1.083,z],[u+1.55,y-1.083,z],.096,steel);
    }
  }
}

export function sason(m) {
  // Rotate back into map coordinates inside the diagonal packing frame.
  // This keeps the southern footbridge within the 2 cm vertex grid.
  m.frame(0,0,36*DEG,()=>{
    pavilionRock(m);
    lakeIslets(m);
    m.frame(-146.02,322.28,-PI/2,()=>lakesideHouse(m));
    m.frame(18.96,674.26,28.66*DEG,()=>redBridge(m));
  });
}

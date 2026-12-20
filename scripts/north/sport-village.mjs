// The sports halls follow the mapped footprints and the 2019 street
// photographs in NORTH_PHOTOS.md. Heights and hidden walls are estimated.
// Local +Z faces the entrance. Changing sides of the street turns the frame.
import { PI, TAU, DEG, sin, cos, abs, hypot, max, min, tint } from './model-kit.mjs';

const white=0xffffff, chalk=0xe4ded2, rim=0xf5eddb, dark=0x303639;
const steel=0x959895, brass=0xc59553, paving=0xbcb6aa, slate=0x646a65;
const pair=[-1,1];
function panel(m,x,z,w,y,t,c,cell=0){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,cell);
}
function patch(m,x,z,w,y,t,c,cell,cols,rows){
  const a=x-w/2,b=x+w/2;
  m.wall([a,y,z],[b,y,z],[a,t,z],[b,t,z],c,cell,cols,rows);
}
function band(m,x,z,w,d,y,t,c,top=c){
  m.box(x,z,w,d,y,t,c,m.near?3:0,7,5.4,top);
}
function edge(m,[x,z],[u,v],fn){
  const d=hypot(u-x,v-z);
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(d));
}
// A pitched end panel from two eave heights, with an optional return.
function fold(m,x,b,z,y,h,t,c,depth=0){
  m.face([x,y,z],[b,y,z],[b,t,z],[x,h,z],c);
  if(depth>0){
    m.face([x,h,z],[b,t,z],[b,t,z-depth],[x,h,z-depth],tint(c,.86));
    m.face([b,y,z-depth],[x,y,z-depth],[x,h,z-depth],[b,t,z-depth],tint(c,.76));
    for(const [u,v] of [[x,h],[b,t]])m.face([u,y,z],[u,y,z-depth],[u,v,z-depth],[u,v,z],c);
  }
}
// Vertical roundels have a projecting metal edge and a dedicated face.
// Keep the centre of the texture in the local armature, even for the back.
function roundel(m,x,z,y,r,d,c,cell=0,n=32){
  const p=(i,h)=>[x+r*sin(i*TAU/n),y+r*cos(i*TAU/n),h];
  const uv=i=>[.5+.5*sin(i*TAU/n),.5+.5*cos(i*TAU/n)];
  for(let i=0;i<n;i++){
    const a=p(i,z),b=p(i+1,z),back=p(i+1,z-d),end=p(i,z-d);
    m.tri([x,y,z],b,a,cell?white:c,cell,[[.5,.5],uv(i+1),uv(i)]);
    m.face(a,b,back,end,c);
    m.tri([x,y,z-d],end,back,tint(c,.72));
  }
}
function door(m,x,z,w,y,h,c=steel){
  const t=y+h;
  panel(m,x,z,w,y,t,white,4);
  if(!m.near)return;
  const bar=(dx,b,a,u,r)=>m.box(x+dx,z+.052,b,.115,a,u,r);
  for(const s of [-1,0,1])bar(s*w/2,.097,y,t,c);
  for(const [a,b] of [[y,y+.143],[y+.32,y+.4],[y+h*.78,y+h*.78+.093],[t-.132,t]])bar(0,w+.098,a,b,c);
  for(const s of pair){
    const u=x+s*.153;
    m.beam([u,y+.81,z+.184],[u,y+1.48,z+.184],.046,rim,6);
    for(const h of [.84,1.46])m.box(u,z+.134,.053,.124,y+h-.03,y+h+.03,brass);
  }
}
function sconce(m,x,z,y){
  m.box(x,z,.224,.146,y,y+.824,dark);
  m.box(x,z+.1,.183,.131,y+.073,y+.765,rim);
  panel(m,x,z+.193,.163,y+.12,y+.72,white,7);
}
// All risers are under 20 cm. The pavement under the bottom tread stays
// on the level apron, including the entire width of the flanking stairs.
function stairs(m,x,z,w,landing,n,run,rise,base=0){
  const y=base+n*rise,deep=landing+n*run,top=z+landing;
  if(!m.near){
    m.box(x,z+deep/2,w,deep,-.64,y,paving);
    return y;
  }
  m.box(x,z+landing/2,w,landing,-.51,y,paving,5);
  m.tread(x,z+landing/2,w,landing,y);
  for(let i=0;i<n;i++){
    const h=y-i*rise,a=top+(i+.5)*run;
    m.box(x,a,w,run,-.56,h,i%2?0xb9b7af:0xc7bfb2);
    m.box(x,a+run/2,w,.076,h-.066,h+.006,0xdcd4c3);
    m.tread(x,a,w,run,h);
  }
  return y;
}
function rail(m,x,z,w,y){
  m.box(x,z,w,.082,y+.868,y+.948,steel);
  m.box(x,z,w,.053,y+.387,y+.441,steel);
  const n=Math.ceil(w/1.65);
  for(let i=0;i<=n;i++)m.box(x-w/2+w*i/n,z,.063,.067,y-.03,y+.89,steel);
  m.rect(x,z,w,.123,y+.95,y-.17);
}
function strip(m,x,z,w,d,y,c){
  m.box(x,z,w,d,-.49,y,0x797a6d,5);
  m.turf(()=>m.face([x-w/2,y+.025,z+d/2],[x+w/2,y+.025,z+d/2],
    [x+w/2,y+.025,z-d/2],[x-w/2,y+.025,z-d/2],c));
}
function shrub(m,x,z,y,r,k){
  m.disc(x,z,r*.126,y-.125,y+r*.86,0x524331,6);
  for(let i=0;i<3;i++){
    const dx=r*sin(k+i*TAU/3)*.37,dz=r*cos(k+i*TAU/3)*.37,h=y+(.53+.114*i)*r;
    const a=x+dx,b=z+dz,c=[0x384e30,0x485f34,0x617644][i];
    m.ring(a,b,r*.39,r*.36,h-r*.29,r*.736,r*.61,h,c,8,null);
    m.ring(a,b,r*.736,r*.61,h,r*.46,r*.36,h+r*.327,tint(c,1.08),8,tint(c,1.18));
  }
  m.rect(x,z,r*1.12,r*1.12,y+r*1.09);
}

// Horizontal roofs have a four-sided collision format. Three rectangles
// and their tapered outer sections cover an octagon without a hole inside.
function octagonDeck(m,x,z,r,h,low){
  const a=r*sin(PI/8),b=r*cos(PI/8);
  m.loft(x,z,b*2,a*2,h,low);
  for(const s of pair){
    (m.lofts??=[]).push(m.obstacles.length);
    m.block([[x-b,z+s*a],[x+b,z+s*a],[x+a,z+s*b],[x-a,z+s*b]],h,low);
  }
}
// A low, trimmed hedge. The second tier of leaves follows the seasons.
function border(m,x,z,w,d,y,turn=0){
  m.frame(x,z,turn,()=>{
    strip(m,0,0,w,d,y+.096,0x7e874c);
    const n=Math.ceil(w/1.83);
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5),a=.42+.05*sin(j*7),k=tint(0x435637,1+.08*cos(j*13));
      m.box(u,0,w/n-.075,d-.364,y+.132,y+a,k,0,3.5,3.4,tint(k,1.14));
      m.foliage(()=>m.box(u,0,w/n-.035,d-.343,y+a-.057,y+a+.199,0x637834,0,3.5,3.4,0x829044));
    }
    m.rect(0,0,w-.094,d-.247,y+.623);
  });
}


// Painted steel cycle stand and upright roadsters with mudguards. The
// position and number of parked cycles are scenery, outside the walk lane.
function roadster(m,x,z,angle,colour,bag){
  const tire=0x292b2b,silver=0xc0c2b9;
  m.frame(x,z,angle,()=>{
    const rear=[-.582,.361,0],front=[.539,.361,0];
    const hub=[-.114,.306,0],post=[-.236,.853,0],fork=[.365,.843,0];
    const rod=(a,b,c=colour,d=.037)=>m.beam(a,b,d,c);
    for(const p of [rear,front]){
      const pt=(i,r,d=0)=>[p[0]+r*sin(i*PI/10),p[1]+r*cos(i*PI/10),d];
      for(let i=-10;i<10;i++){
        for(const s of pair){
          const d=s*.029;
          m.face(pt(i,.363,d),pt(i+1,.363,d),pt(i+1,.316,d),pt(i,.316,d),tire);
          m.face(pt(i,.318,d),pt(i+1,.318,d),pt(i+1,.303,d),pt(i,.303,d),silver);
        }
        m.face(pt(i,.36,-.03),pt(i,.36,.03),pt(i+1,.36,.03),pt(i+1,.36,-.03),tire);
        m.tri(p,pt(i,.307),pt(i+.183,.307),steel);
        if(abs(i)<4)m.face(pt(i,.387,-.041),pt(i,.387,.041),pt(i+1,.387,.041),pt(i+1,.387,-.041),colour);
      }
      rod([p[0],.361,-.074],[p[0],.361,.074],silver,.074);
      for(const s of pair)rod([p[0],.36,s*.061],p===front?fork:post);
    }
    rod(hub,rear);rod(hub,fork);rod(hub,post);
    rod([-.167,.541,0],bag?[.291,.553,0]:fork);
    rod(post,[-.252,.921,0],silver);rod([-.376,.932,0],[-.154,.908,0],0x4d3227,.102);
    rod(fork,[.331,1.087,0],silver);
    rod([.331,1.084,-.25],[.331,1.084,.25],silver);
    for(const s of pair){
      rod([.332,1.084,.246*s],[.212,1.073,.249*s],dark,.049);
      const u=.135*s-.114;
      rod(hub,[u,.31,.107*s],slate);
      m.box(u,.134*s,.083,.089,.295,.334,tire);
      rod([-.569,.368,.059*s],[-.721,.802,.106*s],slate);
    }
    m.box(-.63,0,.49,.242,.781,.829,slate);
    rod([-.542,.325,-.078],[-.108,.31,-.078],steel,.091);
    if(bag){
      m.box(.559,0,.274,.343,.832,1.026,0x705241,14,.2,.047);
      m.box(.559,0,.286,.358,1.016,1.047,0x513d31);
      m.box(.559,0,.218,.281,1.04,1.054,0x9c7854);
    }
    m.rect(0,0,1.84,.471,1.073);
  });
}
function racks(m,x,z,a){
  m.frame(x,z,a,()=>{
    for(let i=-2;i<=2;i++){
      const x=.866*i;
      for(const s of pair)m.disc(x,s*.49,.039,-.16,.804,steel,6);
      m.beam([x,.793,-.51],[x,.793,.51],.083,steel,6);
      m.rect(x,0,.091,1.019,.802);
    }
    roadster(m,-1.488,.073,PI*.523,0x38525d,true);
    roadster(m,.244,.245,PI*.493,0x803c3d,false);
    roadster(m,1.229,.149,PI*.526,0x1e3731,true);
  });
}
// Short curved twin lamps visible on the entrance terraces.
function globes(m,x,z){
  const iron=0x425f53;
  m.disc(x,z,.128,-.44,.44,iron,8);
  m.disc(x,z,.067,.29,2.74,iron,8);
  m.rect(x,z,.29,.29,2.78);
  for(const s of pair){
    const top=i=>[x+s*(.407-.407*cos(i*PI/10)),2.69+.421*sin(i*PI/10),z];
    for(let i=0;i<10;i++)m.beam(top(i),top(i+1),.054,iron);
    const u=x+s*.814;
    m.disc(u,z,.102,2.59,2.74,iron,8);
    for(let i=0;i<5;i++){
      const angle=i*PI/5,b=angle+PI/5;
      const r=max(.02,.242*sin(angle)),w=max(.02,.242*sin(b));
      m.ring(u,z,r,r,2.389-.243*cos(angle),w,w,2.389-.243*cos(b),0xf6e5c5,10,null,0,7);
    }
  }
}


// The swimming and combat halls have a sloping brow with a deep splayed
// reveal. Its outline, the lower spandrel and the projecting return all
// change together. Heights here are relative to the pavement.
function brow(m,width,z,outer,inner,depth,face,lining){
  const wall=tint(face,.81);
  for(const s of pair){
    for(let i=1;i<outer.length;i++){
      const a=outer[i-1],b=outer[i],u=inner[i-1],v=inner[i];
      const pt=([x,y],d=0)=>[s*x,y,z+d];
      const quad=(p,q,r,t,c)=>s>0?m.face(p,q,r,t,c):m.face(q,p,t,r,c);
      quad(pt(u),pt(v),pt(b),pt(a),face);
      quad(pt(a),pt(b),pt(b,-depth),pt(a,-depth),wall);
      quad(pt(v),pt(u),pt(u,-depth),pt(v,-depth),lining);
      if(!m.near)continue;
      const border=([x,y],[w,h])=>{
        const k=min(.66,width/(hypot(w-x,h-y)||1));
        return pt([x+(w-x)*k,y+(h-y)*k],.056);
      };
      quad(pt(u,.056),pt(v,.056),border(v,b),border(u,a),lining);
      m.beam(pt(u,.06),pt(v,.06),width*.27,tint(lining,.91));
    }
  }
}
function pitched(m,r,d,y,h,c){
  for(const s of pair){
    const a=[0,h,d],b=[s*r,y,d],p=[s*r,y,-d],q=[0,h,-d];
    if(s===1)m.face(a,b,p,q,c);else m.face(b,a,q,p,c);
    if(m.near){
      for(let i=1;i<9;i++){
        const x=r*i/9;
        const t=h-(h-y)*i/9;
        m.box(s*x,0,.104,d*2-.19,t-.041,t+.092,tint(c,1.16));
      }
      m.box(s*(r-.11),0,.216,d*2,y-.14,y+.135,chalk);
    }
    // The hall's long sides have an eaves gutter and pitched metal roof.
    // Airborne visitors can settle on the higher centre or either wing.
    const n=12;
    for(let i=0;m.near&&i<n;i++){
      const t=h-(h-y)*(i+.5)/n;
      m.loft(s*(i+.5)*r/n,0,r/n+.016,d*2,t,t-.36);
    }
  }
  for(const s of pair)m.frame(0,d*s,s===1?0:PI,()=>{
    m.tri([-r,y-.06,0],[r,y-.06,0],[0,h,0],chalk);
  });
  if(m.near)m.box(0,0,.39,d*2,h-.047,h+.152,tint(c,1.21));
}
function stoneWall(m,x,z,w,d,t,c,cell=3){
  m.box(x,z,w,d,-.61,t,c,cell,4.35,1.92);
  m.box(x,z,w+.183,d+.137,t-.064,t+.094,rim);
  m.rect(x,z,w,d,t+.1);
}


// Combat Sports Gymnasium. A rose-coloured folded portal and a shaded
// boxing-glove marker on the right of the short approach.
function gloveMarker(m){
  const navy=0x344776;
  m.frame(12.61,53.74,27*DEG,()=>{
    m.box(0,0,2.04,.98,-.49,.135,slate);
    m.box(0,0,1.63,.62,.13,.31,navy);
    for(const s of pair)m.box(s*.376,0,.188,.36,.29,.77,navy);
    roundel(m,0,.28,1.8,1.256,.56,rim,9,40);
    m.rect(0,0,2.46,.61,3.052);
    m.rect(0,0,2.04,.934,.28);
  });
}
export function combatHall(m){
  const pink=0xede1d9,red=0x8a4341,wall=0xe2d3c7;
  m.box(0,-.68,60.67,66.98,-3.1,6.91,red);
  band(m,0,-.68,60.67,66.98,6.84,15.33,wall);
  m.rect(0,-.68,60.67,66.98,15.33);
  m.frame(0,-.68,0,()=>pitched(m,30.34,33.49,15.33,19.2,0x948884));
  panel(m,0,32.88,47.4,1.37,14.02,wall);
  m.tri([-23.7,13.98,32.88],[23.7,13.98,32.88],[0,17.62,32.88],wall);
  brow(m,.467,34.03,[[0,19.2],[30.54,15.43],[30.54,7.49],[14.11,1.24]],
    [[0,17.27],[23.71,13.41],[23.71,10.76],[9.46,1.24]],1.295,pink,rim);
  const y=stairs(m,0,32.82,34.65,2.61,8,.384,.182);
  m.box(0,34.02,17.36,3.13,5.76,6.39,steel);
  m.box(0,34.06,17.61,3.27,6.365,6.53,rim);
  panel(m,0,32.98,12.04,y,5.62,dark);
  if(!m.near){
    roundel(m,0,33.09,12.41,1.41,.22,0x866351,0,12);
    return;
  }
  m.loft(0,34.02,17.54,3.18,6.53,5.76);
  for(const s of pair){
    m.box(s*6.47,33.24,.86,1.61,y,5.86,steel);
    m.rect(s*6.47,33.24,.86,1.61,5.86);
    sconce(m,s*6.47,34.06,y+2.04);
    const u=s*23.83;
    m.tri([s*14.04,1.22,32.943],[s*30.318,1.22,32.943],[s*30.318,7.53,32.943],red);
    globes(m,s*24.754,37.88);
    m.box(u,33.58,12.88,2.27,-.64,y,red,12,3.17,1.09);
    m.rect(u,33.58,12.88,2.27,y);
    stoneWall(m,u,35.02,12.88,1.16,y-.071,0xab5b50,12);
    for(const x of [5.88,6.42]){
      const top=17.28-x*.166;
      m.box(x*s,33.01,.322,.33,1.42,top,pink);
    }
    for(const x of [8.91,11.6,14.29,16.98,19.67,22.36]){
      const lo=1.4+max(0,x-9.29)*.644;
      m.box(s*x,32.963,.294,.157,lo,17.33-x*.161,pink);
    }
    m.frame(s*30.355,-1,s===1?-PI/2:PI/2,()=>{
      for(let i=-6;i<=6;i++){
        m.box(i*5,.075,.33,.221,6.71,15.31,pink);
        if(i<6)panel(m,i*5+2.5,.043,3.84,8.9,11.09,white,6);
      }
      m.box(0,.122,66.8,.32,6.55,6.94,chalk);
      m.box(0,.094,66.8,.38,14.96,15.33,chalk);
    });
  }
  for(let i=-2;i<=2;i++)door(m,i*2.287,33.077,2.12,y,3.51,slate);
  for(let i=-15;i<=15;i++)m.box(i*.546,35.62,.041,.085,5.78,6.36,slate);
  roundel(m,0,33.11,12.41,1.455,.243,rim,10,42);
  for(const s of pair){
    border(m,s*26.128,40.574,8.731,1.975,0);
    m.rect(13.65*s,33.335,6.98,1.456,3.04,1.407);
    m.rect(20.448*s,33.335,6.592,1.456,5.17,3.015);
  }
  gloveMarker(m);
}


// Swimming hall. The two long elevations have a narrow, recessed row of
// pool windows above the blue base. The glass end rises into a central fin.
function poolSide(m,s){
  const chalkBlue=0x62a7c9;
  m.frame(37.91*s,-1.13,-s*PI/2,()=>{
    m.box(0,.13,110.36,.62,7.68,14.96,chalk);
    const span=110.28/21;
    if(!m.near){
      panel(m,0,.48,108.7,10.11,12.46,0x395f59);
      return;
    }
    m.box(0,.05,110.54,1.04,7.32,7.68,0x939f9b);
    for(let i=0;i<21;i++){
      const x=(i-10)*span;
      panel(m,x,.468,4.52,9.64,12.46,white,6);
      for(const k of pair)m.box(x+k*1.385,.523,.073,.164,9.6,12.54,dark);
      m.box(x,.571,4.54,.32,9.54,9.69,rim);
      m.box(x-span/2,.543,.286,.37,7.43,15.46,rim);
      m.box(x,.255,5.06,.437,14.91,i%2?15.07:15.28,chalk);
      panel(m,x,.09,1.77,4.22,6.1,white,6);
      m.box(x,.156,2.11,.223,4.05,4.23,chalkBlue);
      if(i%4!==2)m.box(x,.122,1.76,.158,2.24,3.97,0x37799f,3);
      else{
        m.box(x,.107,2.2,.248,2.1,4.072,0x7cc0dc,3);
        m.disc(x-1.901,.309,.082,-.42,7.54,steel,6);
      }
    }
    m.box(0,.219,110.61,.49,2.01,2.19,0x408ab4);
  });
}
function swimmer(m){
  m.frame(0,57.628,0,()=>{
    const outline=0x3e494d;
    roundel(m,.42,.117,23.11,.367,.161,brass,0,21);
    for(let i=0;i<2;i++)for(let j=0;j<12;j++){
      const p=v=>[(v-6)*.219,22.25-i*.418+.19*sin(.56*v),.089];
      m.beam(p(j),p(j+1),.226,outline,5);
      const q=v=>[p(v)[0],p(v)[1]+.031,.168];
      m.beam(q(j),q(j+1),.154,brass,5);
    }
    m.beam([-1.1,22.916,.121],[-.39,23.441,.121],.177,brass,6);
    m.beam([-.39,23.441,.121],[.75,22.319,.121],.286,brass,6);
  });
}
function poolBeds(m,z,h){
  const deep=6.46;
  for(const s of pair){
    for(const x of [21.84,26.24]){
      m.frame(x*s,z,0,()=>{
        const w=4.41,r=w/2;
        const ramp=(a,b,d,c)=>{
          m.face([a,d,deep],[b,d,deep],[b,h+d,0],[a,h+d,0],c);
        };
        for(const t of pair){
          const a=r*t;
          m.tri([a,0,0],[a,0,deep],[a,h,0],paving);
        }
        ramp(-r,r,0,paving);
        m.turf(()=>ramp(-r+.332,r-.332,.05,0x4d6c2a));
        for(const t of pair)m.beam([t*(r-.067),h+.02,0],[t*(r-.067),.048,deep],.151,chalk);
        m.rect(0,deep/2,w,deep,h);
      });
    }
    for(let i=0;i<3;i++){
      const x=(31.54+3.05*i)*s;
      shrub(m,x,z-1.48,h,1.206,i);
    }
  }
}
export function swimmingHall(m){
  const blue=0x529cc1,azure=0x69bce0,lapis=0x21436a;
  m.box(0,-1.13,75.83,111.53,-5.63,9.92,blue);
  band(m,0,-1.13,75.77,111.53,9.39,15.04,chalk);
  m.rect(0,-1.13,75.83,111.53,15.04);
  m.frame(0,-1.13,0,()=>pitched(m,37.92,55.76,15.04,18.83,0x7b908e));
  for(const s of pair)poolSide(m,s);
  const apron=59.29;
  const y=stairs(m,0,54.63,39.34,apron-54.63,16,.403,.191);
  const inner=[[0,18.51],[31.78,15.31],[31.78,10.01],[17.55,5.071],[17.55,y]];
  const outer=[[0,21.36],[38.4,18.21],[38.4,9.12],[22.09,4.34],[22.09,y]];
  brow(m,.443,56.96,outer,inner,2.459,chalk,azure);
  // The reflections share one field across the stepped outline.
  for(const s of pair){
    const glass=(x,y)=>[s*x,y,54.727],uv=([x,t])=>[.5+s*x/63.6,(t-y)/15.65];
    for(let i=1;i<inner.length-1;i++){
      const [a,b]=inner[i-1],[x,h]=inner[i];
      if(x<=a)continue;
      const pts=[[a,y],[x,y],[x,h],[a,b]];
      if(s<0)pts.reverse();
      m.face(...pts.map(p=>glass(...p)),m.near?white:0x376f61,m.near?1:0,pts.map(uv));
    }
    band(m,s*28.834,56.701,18.38,4.98,-.78,y,chalk);
    m.rect(s*28.834,56.701,18.38,4.98,y);
    if(m.near){
      // The outermost panes end at the diagonal returns.
      m.rect(20.11*s,55.815,4.41,2.34,5.21,y-.04);
      m.tri([s*21.91,4.39,55.08],[s*35.7,8.16,55.08],[s*35.7,y,55.08],0x285073);
      m.tri([s*21.91,4.39,55.08],[s*35.7,y,55.08],[s*21.91,y,55.08],0x214267);
      m.box(35.88*s,54.98,1.28,1.376,y,8.83,azure);
      m.box(24.04*s,56.59,8.85,5.477,y-.052,y+.048,0xa8b7b2);
      globes(m,s*31.638,68.11);
      border(m,s*33.581,64.035,6.48,1.596,0);
      rail(m,s*33.356,58.96,8.84,y);
      m.box(s*19.921,57.04,.229,4.58,y-.049,y+.182,rim);
    }
  }
  band(m,0,54.65,9.09,4.24,17.72,23.437,chalk);
  band(m,0,54.67,6.65,5.68,8.96,26.56,azure);
  band(m,0,54.87,4.52,5.51,8.87,27.4,0x2779a3);
  panel(m,0,57.68,5.03,8.759,19.24,lapis);
  panel(m,0,57.73,3.61,8.759,18.86,m.near?white:0x436960,m.near?13:0);
  m.box(0,56.05,15.67,3.46,y,9.03,azure);
  m.rect(0,56.05,15.67,3.46,9.03);
  panel(m,0,57.84,10.94,y,6.54,0x324657);
  m.box(0,58.1,15.37,2.33,6.53,7.94,chalk);
  m.box(0,58.24,15.66,2.36,7.916,8.35,rim);
  if(!m.near)return;
  m.loft(0,54.65,9.09,4.24,23.437,17.72);
  m.loft(0,54.67,6.65,5.68,26.56,8.96);
  m.loft(0,54.87,4.52,5.51,27.4,8.87);
  m.loft(0,58.24,15.66,2.36,8.35,6.53);
  swimmer(m);
  for(const s of pair){
    m.box(2.48*s,57.735,.17,.32,8.31,19.23,0x152f47);
    m.box(2.2*s,57.641,.099,.141,19.23,27.37,0x3c8db2);
    m.box(3.231*s,57.547,.149,.23,8.52,26.54,lapis);
    m.box(6.914*s,57.81,1.73,.216,y,8.64,blue,3);
    sconce(m,6.687*s,57.96,4.83);
  }
  for(const [x,w]of [[-4.19,1.98],[-1.344,2.582],[1.344,2.582],[4.19,1.98]])door(m,x,57.912,w,y,3.27,slate);
  m.box(0,59.306,15.579,.289,6.53,6.8,steel);
  m.box(0,59.03,13.34,.354,8.32,9.558,chalk);
  m.box(0,59.069,13.57,.414,8.324,8.474,0x714d39);
  panel(m,0,59.224,12.89,8.496,9.516,white,8);
  poolBeds(m,apron,y);
}


// Badminton Hall. Each of the eight faces rises towards the corners.
// The two oblique porches carry the same blue gable as the middle one.
function shuttle(m){
  const golden=0xe7c27a;
  m.frame(0,33.29,0,()=>{
    const p=i=>[1.298*cos(TAU*i/28),15.78+.738*sin(TAU*i/28),.061];
    for(let i=0;i<28;i++)m.beam(p(i),p(i+1),.109,golden,5);
    for(let i=-2;i<=2;i++){
      const a=.123*i,b=.327*i;
      m.face([a-.061,16.08,.202],[a+.061,16.08,.202],
        [b+.15,17.791-abs(i)*.062,.216],[b-.15,17.791-abs(i)*.062,.216],golden);
      m.beam([a,16.07,.21],[b,17.756-abs(i)*.052,.219],.047,brass);
    }
    for(const [y,w]of [[16.13,.71],[16.41,.867],[16.74,1.027]])m.box(0,.246,w,.041,y,y+.047,brass);
    m.box(0,.194,.623,.135,15.69,15.984,golden);
    roundel(m,0,.267,15.711,.31,.121,golden,0,18);
  });
}
function bluePeak(m,width,y,front){
  const blue=0x427ebc;
  m.box(0,.29,width,2.38,6.191,6.736,blue);
  m.box(0,.31,width+.084,2.46,5.93,6.33,0x80b3dd);
  for(const s of pair){
    const b=s*width/2;
    fold(m,0,b,1.427,6.681,8.426,6.739,0x38689c,2.18);
    if(m.near){
      m.beam([0,8.437,1.488],[b,6.728,1.488],.121,0x2d4560,4);
      m.box(b,.65,.177,1.441,5.85,6.73,steel);
    }
  }
  if(!m.near)return;
  m.loft(0,.322,width,2.38,6.744,5.918);
  if(front){
    for(const i of [-1,0,1])door(m,i*5.061,-.78,3.099,y,3.42,0x796f5b);
    for(const x of [-7.54,-2.51,2.51,7.54]){
      m.box(x,-.59,1.606,.675,y,6.14,chalk,3);
      sconce(m,x,-.239,y+1.74);
      m.rect(x,-.59,1.606,.675,6.14);
    }
  }
}
export function badmintonHall(m){
  const blue=0x84afd0,cream=0xdddccc,top=0x6d857d;
  const y=2.88,flat=31.62,r=32.971,w=2*Math.tan(PI/8),width=r*w;
  const poly=dist=>Array.from({length:8},(_,i)=>{
    const t=(.5+i)*PI/4,u=dist/cos(PI/8);
    return [u*sin(t),u*cos(t)];
  });
  const cap=poly(31.84);
  m.block(poly(flat),18.03);
  if(m.near){
    octagonDeck(m,0,0,31.84/cos(PI/8),18.01,17.708);
    // Keep the wall crown at the edge so a roof landing remains clear.
    for(let i=0;i<8;i++){
      const a=PI*i/4,d=(r+31.84)/2;
      m.frame(-sin(a)*d,cos(a)*d,a,()=>{
        m.rect(0,0,d*w,r-31.84,19.16,6.01);
        for(const s of pair)m.rect(s*width*.39,0,width*.22,r-31.84,21.48,19.07);
        m.box(0,-1.83,24.06,.214,18,18.172,steel);
        for(const s of pair){
          m.box(s*8.92,-2.55,2.268,1.084,18,18.277,0x858d84);
          m.box(s*8.92,-2.55,2.416,1.198,18.238,18.377,steel);
        }
      });
    }
  }
  for(let i=0;i<8;i++){
    const a=PI*i/4;
    const front=i===0,porch=i<2||i===7;
    const u=cap[i],v=cap[(i+1)%8];
    m.tri([0,18.01,0],[u[0],18.01,u[1]],[v[0],18.01,v[1]],top);
    m.frame(-sin(a)*r,cos(a)*r,a,()=>{
      const wall=flat-r;
      panel(m,0,wall,flat*w+.066,-4.17,6.44,porch?dark:0x9b9e92);
      panel(m,0,wall-.035,flat*w+.078,6.313,18.019,0x6599ae);
      panel(m,0,wall*.71,width,5.98,18.73,blue);
      const span=width/8;
      for(let j=0;j<8;j++){
        const x=span*(j-4),x2=x+span,peak=k=>19.12+abs(k/4-1)*2.38;
        const h=peak(j),t=peak(j+1);
        const gap=m.near?.268:0,a=j===0?x:x+gap,b=j===7?x2:x2-gap;
        const mid=m.near?(j<4?-.144:.144):0;
        if(m.near){
          fold(m,x,x2,-.114,6.25,h,t,blue,.54);
          m.face([a,6.067,mid],[b,6.067,-mid],[b,t,-mid],[a,h,mid],cream);
          m.face([a,h,mid],[b,t,-mid],[b,t,-.675],[a,h,-.675],rim);
          for(const [u,y,d]of [[a,h,mid],[b,t,-mid]]){
            m.face([u,6.071,d],[u,6.071,-.21],[u,y,-.21],[u,y,d],chalk);
          }
        }else fold(m,a,b,0,6,h,t,cream);
      }
      for(const s of pair){
        m.box(s*(width/2-.227),-.16,.484,.543,y,21.48,blue);
        if(!m.near)continue;
        for(const h of [4.31,5.397,18.375,19.943])m.box(s*(width/2-.268),.021,.587,.194,h,h+.34,cream);
        const b=s*(width/2-.54);
        m.face([s*10.14,6.1,.11],[b,2.85,.11],[b,6.25,.11],[s*10.14,6.25,.11],cream);
        m.box(s*(width/2-.807),-.47,.64,1.013,y,6.28,cream);
      }
      if(porch)bluePeak(m,front?20.07:23.34,y,front);
      panel(m,0,wall+.11,24.75,y,6.024,m.near?white:0x4a6c6d,m.near?6:0);
      m.box(0,-.277,width,2.182,-3.86,y,0xbbbbae);
      if(!m.near)return;
      if(!front){
        for(let i=-6;i<=6;i++)m.box(i*1.946,wall+.168,.127,.137,y,6.119,steel);
        m.box(0,wall+.164,24.8,.158,5.508,5.609,steel);
        rail(m,0,.599,24.82,y);
        m.rect(0,-.258,width,2.16,y);
      }
      // Back of the raised crown and shallow roof pan.
      panel(m,0,-1.162,26.68,17.978,18.39,top);
      m.box(0,-1.48,26.26,.29,17.92,18.419,top);
    });
  }
  const landing=3.75;
  stairs(m,0,flat,24.64,landing,16,.389,.18);
  if(!m.near)return;
  shuttle(m);
  // The corners of the lifted upper shell stand either side of the entry.
  for(const s of pair){
    const x=12.539*s;
    m.box(x,flat+landing/2,.429,landing,-.58,y+.316,chalk);
    m.rect(x,flat+landing/2,.477,landing,y+.316);
    const start=flat+landing,depth=6.224;
    for(let j=0;j<16;j++){
      const z=start+(j+.5)*.389,h=y-.18*j;
      m.box(x,z,.42,.39,-.37,h+.219,paving);
      m.rect(x,z,.42,.39,h+.219);
      if(j%4===0)m.disc(x,z,.048,h+.1,h+.939,steel,6);
    }
    m.beam([x,1.016+y,start],[x,1.027,start+depth],.093,steel);
    m.beam([x,y+.355,start],[x,.351,start+depth],.372,chalk);
    m.beam([x,y+1.016,flat+.67],[x,y+1.016,start],.092,steel);
    m.disc(x,flat+.67,.049,y+.184,y+1.044,steel,6);
    const edge=s*17.66;
    globes(m,edge,42.03);
    strip(m,edge,41.866,5.107,1.624,.089,0x728143);
    for(const k of pair)shrub(m,edge+1.507*k,41.87,.136,.837,1+k);
  }
  racks(m,18.96,36.375,.029);
}


// At street scale the shadow gap between the two tiers must survive.
// A continuous strip replaces the inset panes and the paired vertical ribs.
function farDrum(m,x,z,r,y,h,count){
  const lower=y+3.85,brow=h-2.955;
  const bands=[
    [-1.78,r,0x958873],[y,r,0x927963],[y+.74,r-.595,0x3e504e],
    [lower,r-.595,creamStone],[lower+.51,r+.12,slate],
    [lower+1.55,r-2.045,creamStone],[lower+3.79,r-2.045,0xad8769],
    [brow-2.082,r-2.045,creamStone],[brow,r-2.045,creamStone],
    [h,r-3.612,0xbdb5a5]
  ];
  const a=PI/2-PI/count;
  for(let i=1;i<bands.length;i++){
    const [b,r0,c]=bands[i-1],[t,r1]=bands[i];
    m.ring(x,z,r0,r0,b,r1,r1,t,c,count,null,a);
  }
  for(let i=0;i<count;i++){
    const p=t=>[x+(r-3.612)*cos(t),h,z+(r-3.612)*sin(t)];
    m.tri([x,h,z],p(a+TAU*(i+1)/count),p(a+TAU*i/count),0xbdb5a5);
  }
}
function liftingFar(m){
  farDrum(m,-.248,10.446,31.552,3.06,20.97,18);
  farDrum(m,1.12,-41.46,20.66,4.228,18.42,12);
  m.box(.62,-21.048,12.29,4.52,-.76,11.02,creamStone);
  m.box(-1.666,42.91,34.871,11.53,-.62,3.06,paving);
  m.box(-1.736,51.61,31.66,7.027,-.65,2.573,paving);
  for(let i=-1;i<=1;i++){
    const a=i*.311;
    m.frame(-1.635+sin(a)*37.52,10.276+cos(a)*37.52,-a,()=>{
      m.box(0,-5.38,12.92,11.129,2.983,8.253,sand);
      m.box(0,-5.135,13.206,11.984,7.725,8.436,creamStone);
      panel(m,0,.212,12.16,3.048,7.01,0x395051);
    });
  }
}

// Weightlifting Gymnasium. The two unequal drums rise independently.
// Only the larger one has a fan-shaped portico towards the avenue.
const creamStone=0xe8d4b3,sand=0xb79674,rose=0xb79781;
function drum(m,x,z,r,foot,n,cap,front){
  const level=foot+3.85,bandTop=cap-2.955,k=PI/n;
  const circle=(d,h,t,c,top=c,b=d)=>m.ring(x,z,d,d,h,b,b,t,c,n,top,PI/2-k);
  const p=Array.from({length:n},(_,i)=>{
    const a=TAU*i/n-k;
    return [x+sin(a)*r,z+cos(a)*r];
  });
  circle(r,-1.78,foot,0x9e8f77);
  m.block(p,foot);
  circle(r-.762,foot-.026,level,sand);
  circle(r+.12,level,level+.514,creamStone,rim);
  circle(r-2.174,level+.5,level+1.554,slate,0x8b8576);
  circle(r-2.045,level+1.542,bandTop,creamStone);
  circle(r-2.122,bandTop-.186,bandTop+.154,rim);
  circle(r-2.456,bandTop+.121,cap,creamStone,0xbdb5a5,r-3.661);
  circle(r-3.583,cap-.161,cap+.088,chalk,0xc6c0b5);
  const dist=r-.752;
  m.block(p.map(([a,b])=>[x+(a-x)*dist/r,z+(b-z)*dist/r]),level+.54,foot-.117);
  m.block(p.map(([a,b])=>[x+(a-x)*(r-2.15)/r,z+(b-z)*(r-2.15)/r]),cap,level+.34);
  if(m.near){
    octagonDeck(m,x,z,r-3.692,cap+.09,cap-.341);
    octagonDeck(m,x,z,r*.426,cap+.369,cap+.071);
    m.ring(x,z,r*.498,r*.498,cap+.067,r*.42,r*.42,cap+.368,0xada99f,28,0xc4b9a4);
    for(let i=0;i<8;i++){
      const a=i*PI/4,u=x+.637*r*sin(a),v=z+.637*r*cos(a);
      m.disc(u,v,.61,cap+.081,cap+.449,slate,12);
      m.disc(u,v,.773,cap+.444,cap+.562,steel,12);
    }
  }
  for(let i=0;i<n;i++){
    const a=i*TAU/n,dx=-sin(a),dz=cos(a);
    const along=(d,fn)=>m.frame(x+dx*d,z+dz*d,a,fn);
    const w=(r-.762)*2*sin(k);
    const atTraining=front&&i===n*3/4;
    const blocked=front?(i<3||i>n-3||abs(i-n/2)<=1):i<2||i>n-2;
    if(!blocked)along((r-.762)*cos(k),()=>{
      m.box(-w/2,.046,.527,.428,foot,level+.076,creamStone,3);
      m.box(.66-w/2,.046,.174,.29,foot,level+.076,rim);
      if(atTraining){
        door(m,.18,.173,2.19,foot,2.87);
        panel(m,.18,.106,2.489,foot+2.87,level-.251,white,11);
        for(const s of pair)sconce(m,.18+s*1.537,.121,foot+2.218);
      }else{
        panel(m,.236,.076,w*.606,foot+.986,level-.543,white,6);
        m.box(.236,.15,w*.635,.235,foot+.899,foot+1.016,chalk);
        for(const s of pair)m.box(.236+s*w*.312,.097,.109,.156,foot+.84,level-.417,creamStone);
      }
    });
    const u=(r-2.045)*2*sin(k),lo=level+1.58;
    along((r-2.045)*cos(k),()=>{
      const h=bandTop-lo;
      patch(m,0,.06,u*.821,lo+h*.257,lo+h*.726,rose,14,8,7);
      for(const s of pair){
        m.box(-u*.5+s*.173,.113,.223,.384,lo,bandTop,rim);
        m.box(-u*.5+s*.173,.185,.274,.387,lo+h*.57,lo+h*.619,sand);
      }
      m.box(0,.131,u*.816,.144,lo+h*.707,lo+h*.747,sand);
      m.box(0,.092,u*.815,.143,lo+h*.246,lo+h*.273,0xb3846b);
    });
  }
}
function barbell(m){
  const bronze=0x6f583d;
  m.frame(-.25,39.239,0,()=>{
    const v=i=>[1.519*sin(PI*i/18),19.714+1.147*cos(PI*i/18),-.128-.455*cos(PI*i/18)];
    for(let i=0;i<36;i++)m.beam(v(i),v(i+1),.124,bronze,5);
    m.box(0,-.081,2.13,.14,19.748,19.873,bronze);
    for(const s of pair){
      for(const i of [0,1]){
        const h=i?.206:.286;
        m.box(s*(.676+.19*i),-.143,.122,.116,19.811-h,19.811+h,bronze);
      }
      m.beam([s*.461,19.777,-.164],[s*.21,19.171,-.194],.106,bronze);
    }
  });
}
function liftingDoor(m){
  const r=37.953;
  m.frame(-1.635,10.276,0,()=>{
    for(let i=-3;i<=3;i++){
      const a=i*.139;
      m.frame(sin(a)*r,cos(a)*r,-a,()=>{
        const w=5.713;
        band(m,0,-5.19,w,10.418,2.978,7.997,sand);
        m.rect(0,-5.19,w,10.418,7.997,3.08);
        m.box(0,-5.067,w+.123,11.372,7.778,8.247,creamStone);
        m.box(0,-4.993,w+.177,11.764,8.13,8.43,rim);
        m.box(-2.693,.045,.436,.746,3.057,8.083,creamStone);
        m.box(2.689,.046,.369,.731,3.052,8.098,creamStone);
        if(abs(i)<2){
          for(const s of pair)door(m,s*1.084,.114,2.027,3.067,3.954,slate);
          for(const s of pair)sconce(m,s*2.369,.066,5.913);
          m.box(0,.157,1.47,.161,7.073,7.516,0x993735);
        }else panel(m,0,.079,4.067,3.997,7.016,white,6);
        m.loft(0,-.651,w,2.967,8.438,7.803);
      });
    }
  });
}
export function weightsHall(m){
  if(!m.near)return liftingFar(m);
  const y=3.06;
  drum(m,-.248,10.446,31.552,y,32,20.88,true);
  drum(m,1.12,-41.46,20.66,4.228,24,18.33,false);
  band(m,.62,-21.048,12.291,4.52,-.76,11.02,creamStone);
  m.rect(.62,-21.048,12.291,4.52,11.02);
  m.box(-1.65,41.14,33.63,10.575,-.46,y,paving);
  m.rect(-1.65,41.14,33.63,10.575,y);
  liftingDoor(m);
  m.box(-1.666,46.33,34.871,3.58,-.5,y,paving);
  m.rect(-1.666,46.33,34.871,3.58,y);
  stairs(m,-1.736,47.98,31.66,1.442,17,.339,.18);
  m.frame(30.39,10.192,-PI/2,()=>stairs(m,0,0,11.845,2.775,13,.364,2.4/13,.66));
  barbell(m);
  for(const s of pair){
    const x=-1.72+s*17.113;
    stoneWall(m,x,48.89,2.07,1.612,3.128,0x989584);
    rail(m,x,49.33,1.982,3.218);
    m.frame(x+s*2.376,45.398,-s*.742,()=>rail(m,0,0,6.702,3.068));
    m.frame(31.906,10.21+s*6.19,-PI/2,()=>{
      stoneWall(m,0,0,.79,2.89,2.443,0x988979);
      m.box(0,.92,.62,1.186,2.42,2.784,creamStone);
      rail(m,0,.357,.712,2.714);
    });
  }
}

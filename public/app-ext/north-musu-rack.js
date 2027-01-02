// Musu back yard. Scraps of timber rest on brick feet clear of the ground.
import {rod} from './north-moorings.js';
import {wood,rough,paint,rib,brick} from './north-musu-grain.js';

const {sin,cos}=Math;
const rust=0x844534,iron=0x485452,timber=0x946a43,slate=0x487283;
const pine=[0xc99660,0xb79774,0xbc8555,0x93704b,0xcca676];

function board(k,x,y,z,w,d,h,tint){
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  k.face([l,y,b],[r,y,b],[r,y,a],[l,y,a],tint,wood,.92);
  k.front(x,y-h/2,b,w,h,0x826143);
  k.face([r,y-h,b],[r,y-h,a],[r,y,a],[r,y,b],0x785738);
  k.face([l,y-h,a],[l,y-h,b],[l,y,b],[l,y,a],0x886545);
  k.face([r,y-h,a],[l,y-h,a],[l,y,a],[r,y,a],0x826144);
  k.face([l,y-h,a],[r,y-h,a],[r,y-h,b],[l,y-h,b],0x4a3627);
}

export function* skids(k,block){
  const x=-2.148;
  k.box(x,.006,1.616,3.207,.011,1.469,0x756451,rough);
  for(const u of [-3.536,-2.214,-.807]){
    k.box(u,.041,1.628,.102,.068,1.842,timber,wood);
  }
  for(let j=0;j<9;j++){
    const z=.996+j*.159;
    board(k,x+.032*cos(j*34),.117,z,3.105+.042*sin(j*22),.153,.042,pine[j%5]);
    for(const u of [-3.536,-.807])k.box(u,.119,z,.017,.005,.015,iron);
    if(j===4)yield;
  }
  block(x,1.626,1.58,.726,.117).walkableRoof=true;
  for(const x of [-3.536,-2.214,-.807])for(const z of [.807,2.454]){
    block(x,z,.052,.101,.075);
  }
}

function* roof(k){
  const y=v=>2.649-.196*v;
  const front=2.188,back=.073;
  // The underside, flutes and cut edge are separate faces. The ridge
  // levels are shared between sheets, even where the colours change.
  const zinc=[0x748e91,0x66818c,0x719199,0x8a8173];
  for(let i=0;i<31;i++){
    const x=.737+.131*i;
    const col=zinc[Math.floor(i/8)];
    for(let n=0;n<3;n++){
      const a=x+[0,.033,.066][n],b=x+[.033,.066,.131][n];
      const h=n===1?.026:0,l=n===0?.026:0;
      const at=(u,v,r)=>[u,y(v)+r,v];
      const p=at(a,front,h),q=at(b,front,l),r=at(b,back,l),s=at(a,back,h);
      k.face(p,q,r,s,col,rib);
      k.face(s,r,q,p,0x43565c);
      k.face([a,y(front)-.03,front],[b,y(front)-.03,front],q,p,0x644436);
    }
    if(i%5===0)yield;
  }
  for(const v of [.163,1.029,1.914]){
    k.box(2.77,y(v)-.052,v,4.037,.088,.071,timber,wood);
  }
  for(const x of [.879,2.28,3.298,4.638]){
    rod(k,[x,y(.119)-.138,.119],[x,y(2.168)-.138,2.168],.041,iron);
  }
  // Rain groove and a short downpipe held by two collars.
  k.box(2.767,2.162,2.19,4.115,.024,.144,iron);
  k.box(2.767,2.197,2.252,4.115,.067,.018,0x9faca1);
  k.box(2.767,2.217,2.123,4.115,.098,.018,0x849088);
  k.barrel(4.613,2.19,[[.266,.041,0x8b938b],[2.162,.041]],10);
  for(const y of [.701,1.537]){
    k.box(4.614,y,2.102,.038,.043,.158,rust);
    k.barrel(4.613,2.19,[[y,.045,rust],[y+.042,.045]],9);
  }
  rod(k,[4.613,.28,2.19],[4.687,.144,2.341],.036,iron);
}

export function* rack(k,block){
  k.box(2.737,.012,1.143,4.066,.024,2.136,0x776858,rough);
  for(const x of [.921,4.577]){
    for(const z of [.259,1.91]){
      const h=z>1?2.177:2.496;
      k.box(x,.087,z,.243,.161,.249,0x958d80,rough);
      k.box(x,h/2+.076,z,.106,h-.14,.113,0x687660,paint);
      k.box(x,.256,z,.12,.179,.128,0x453b31,paint);
      for(const y of [.225,.297])k.front(x,y,z+.065,.02,.017,0x9ca49c);
      block(x,z,.126,.13,h);
      const sign=x<2?1:-1;
      rod(k,[x,h-.575,z],[x+sign*.532,h-.095,z],.041,timber);
    }
    rod(k,[x,1.75,1.891],[x,2.328,1.185],.032,0x665237);
    yield;
  }
  block(4.614,2.195,.076,.143,2.182);
  // Rough plank screen at the end. Leave the front open to the yard.
  for(let i=0;i<9;i++){
    const v=.427+.16*i,h=2.126-.206*v+.06*sin(71*i);
    k.box(4.55,h/2+.119,v,.047,h,.146,pine[i%5],wood);
  }
  for(const h of [.31,1.58])k.box(4.491,h,1.067,.061,.108,1.61,0x635343,wood);
  block(4.511,1.084,.092,.713,2.14);
  yield* roof(k);
  for(const x of [2.463,3.771,4.211])for(const z of [.488,.883]){
    for(let i=0;i<5;i++){
      k.box(x,.045+i*.071,z,.156,.072,.204,0xab7359,brick);
    }
  }
  for(let j=0;j<4;j++)board(k,3.339,.427,.445+j*.155,2.019,.151,.091,pine[j]);
  block(3.339,.677,1.013,.313,.427);
  yield;
  // Split firewood, wider cut faces outwards.
  for(const z of [1.201,1.523])k.box(3.864,.053,z,1.019,.061,.095,0x563e2a);
  for(let j=0;j<7;j++){
    const h=.146+j*.125,n=j<4?5:4;
    for(let i=0;i<n;i++){
      const u=3.496+i*.168+(j%2)*.079;
      const v=1.628+sin(i*79+j*14)*.047;
      k.box(u,h,v-.266,.157,.125,.54,0x654432,wood);
      k.front(u,h,v+.006,.136,.108,pine[(i+j)%5],wood);
      if((i+j)%2)k.front(u+.011,h-.016,v+.008,.01,.065,0x553728);
    }
    if(j%2===0)yield;
  }
  for(const x of [3.334,4.377])k.box(x,.581,1.437,.069,1.086,.083,slate,paint);
  block(3.869,1.394,.57,.364,1.09);
}

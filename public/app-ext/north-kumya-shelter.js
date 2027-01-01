import {thatch} from './north-kumya-thatch.js';
import {source} from './north-kimchaek-kit.js';
import {wood,dirt} from './north-kumya-paint.js';

// A field shelter raised on four posts. The opening looks across
// the furrows towards the road. Leave the full path to the south.
const hut={x:7.525,z:-.769};
const bark=0x73503c,tie=0xb59764,pole=0x89694a;

// Sink both ends of a diagonal into the post and the cross beam.
function brace(k,foot,rise,across,along){
  const p=(d,w,h)=>[
    foot[0]+across*d+along*w,foot[1]+d*rise+h,foot[2]+along*d-across*w
  ];
  const side=(i,d)=>p(d,i===0||i===3?-.037:.037,i<2?-.061:.061);
  for(let j=0;j<4;j++){
    const i=(j+1)%4;
    k.face(side(j,0),side(i,0),side(i,1),side(j,1),pole,wood,.56);
  }
}

export function* shelter(k,land){
  const {x,z}=hut,base=land(x,z),r=source(1452);
  apron(k,land);
  k.place(x,base,z,90);
  const low=(a,b)=>land(x-b,z+a)-base-.212;
  const deck=2.343,width=.926,depth=.806;
  for(const a of [-width,width]){
    for(const b of [-depth,depth]){
      const y=low(a,b);
      k.box(a,(4.098+y)*.5,b,.126,4.098-y,.128,pole,null,.47);
      brace(k,[a,1.566,b],.538,0,-.67*b);
      brace(k,[a,1.651,b],.581,-.56*a,0);
      brace(k,[a,3.47,b],.481,-.44*a,0);
      for(const v of [1.555,2.073,3.829])k.box(a,v,b,.164,.069,.171,tie);
      k.box(a,.156,b,.143,.361,.142,bark);
    }
    k.box(a,2.101,0,.147,.173,2.252,bark,wood);
  }
  for(const b of [-.86,0,.86])k.box(0,2.228,b,2.445,.126,.121,pole,wood);
  k.box(0,deck-.035,0,2.329,.078,2.07,0xb9946c,wood);
  // The ladder leans away from the front rail. Rungs are level
  // even though the two feet sit on different heights of soil.
  const lean=y=>1.609-y*.241;
  for(const a of [-.701,-.21]){
    const y=low(a,lean(0)),top=deck+.434;
    for(const side of [0,1,2,3]){
      const p=(i,h)=>[a+(i===0||i===3?-.044:.044),h,lean(h)+(i<2?.044:-.044)];
      const next=(side+1)%4;
      k.face(p(side,y),p(next,y),p(next,top),p(side,top),pole,null,.44);
    }
    k.box(a,top,lean(top),.094,.055,.098,tie);
  }
  for(let i=0;i<7;i++){
    const h=.269+i*.312;
    k.box(-.455,h,lean(h)+.023,.571,.059,.076,i%3===1?0xa88555:pole);
  }
  yield;
  // A woven screen wraps the back and two sides. Use the bands
  // in the plank texture upright to separate the stems.
  for(let j=1;j<4;j++){
    const back=j===2,d=back?depth:width,w=back?width:depth;
    k.place(x,base,z,90+j*90);
    const y=deck+.018;
    k.front(0,y+.416,d,2*w,.828,bark);
    for(let i=0;i<6;i++){
      const a=(i/3-1)*w,b=a+w/3,h=y+.806+r()*.105;
      const u=d+.027+r()*.056;
      k.face([a,y,u],[a,h,u],[b,h-.036,u],[b,y,u],0xd5b177,wood,.546);
    }
    for(const v of [.131,.647])k.box(0,y+v,d+.089,w*2+.193,.048,.062,pole);
    k.box(0,3.946,d,2*w+.373,.121,.106,bark);
  }
  k.place(x,base,z,90);
  k.box(0,3.946,depth,2.23,.121,.106,bark);
  yield;
  // A bench under the screened end and a folded woven mat.
  for(const a of [-.612,.578])k.box(a,deck+.144,-.552,.078,.308,.389,bark);
  k.box(0,deck+.322,-.552,1.535,.071,.439,0xb78e5f,wood);
  k.box(.296,deck+.386,-.549,.724,.067,.381,0xf2d994,wood);
  yield* thatch(k,r,bark);
  k.place(0,0,0,0);
}

// The first strip of ground is already painted by the roadside
// verge. A worn patch joins it at the foot of the ladder.
function apron(k,land){
  let back;
  for(let i=0;i<6;i++){
    const x=6.144+i*.687;
    const row=[-3.182,-1.78,-.597,.231,.959].map((v,j)=>{
      const z=v+.103*Math.sin(3.7*j+1.41*i);
      const u=x+(i===5?.192*Math.sin(1.77*j):0);
      return [u,land(u,z)+.057+.005*Math.sin(i+j),z];
    });
    if(back)for(let j=0;j<4;j++){
      const tone=i===1&&j>0?0xba956d:j%2?0x947454:0x957e58;
      k.face(back[j],back[j+1],row[j+1],row[j],tone,dirt,.839);
    }
    back=row;
  }
}

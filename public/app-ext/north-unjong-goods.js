// Portable sales table, looking from behind the counter towards +Z.
// Candy wrappers and case designs are estimates. No photographed artwork.
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';

const {sin,cos,PI}=Math;
const sides=[-1,1], top=.841, paper=0xffefce, steel=0x9faba9, gold=0xf4bf49;
const foil=[0xbb253d,0x237693,0xe27621,0x428451,0x9d345d];

function counter(k){
  // Two folding trestles, hinge plates and rubber feet.
  for(const x of [-1.249,.015,1.249]){
    for(const n of sides){
      const u=x+n*.019;
      rod(k,[u,.031,.805-n*.401],[u,.793,.805+n*.358],.026,steel);
      k.box(u,.024,.805-n*.401,.062,.048,.073,0x3b4949);
      k.box(u,.774,.805+n*.358,.109,.064,.102,0x768887);
      k.box(x+.049*n,.441,.83,.014,.061,.059,0x697576);
    }
    k.box(x,.448,.839,.145,.036,.036,steel);
  }
  for(const z of [.479,1.142])k.box(0,.751,z,3.072,.083,.049,0xa29574);
  k.box(0,.806,.805,3.248,.058,1.118,0x9a6446);
  k.box(0,.834,.805,3.26,.014,1.136,0xe9e6cd);
  // Hem with small uneven folds and gathered corners.
  for(const n of sides){
    for(let j=0;j<26;j++){
      const edge=(i,h)=>{
        const f=sin(3.574*i);
        return [n*(i-13)*.12539,h?top:.624+.016*f,.805+n*(h?.568:.589+.011*f)];
      };
      k.face(edge(j,0),edge(j+1,0),edge(j+1,1),null,0xe1e0c7,null,.74);
      k.face(edge(j,0),edge(j+1,1),edge(j,1),null,0xe1e0c7);
      const line=(i,h)=>{
        const [x,y,z]=edge(i,0);
        return [x,y+h,z+.004*n];
      };
      k.face(line(j,.026),line(j+1,.026),line(j+1,.047),line(j,.047),0x9c6655);
    }
    k.box(n*1.626,.75,.805,.015,.184,1.137,0xd3cfb8);
  }
}

export function gift(k,x,y,z,w,d,h,col,ink){
  k.box(x,y+h*.47,z,w,h*.94,d,col);
  k.box(x,y+h*.81,z,w+.009,h*.38,d+.009,ink);
  k.box(x,y+h*.81,z,w+.011,.009,d+.011,gold);
  k.box(x,y+h+.001,z,w*.587,.003,d*.42,paper);
  const f=z+d*.5+.001;
  k.face([x-w*.28,y+.017,f],[x+w*.23,y+.017,f],[x+w*.23,y+h*.51,f],[x-w*.28,y+h*.51,f],ink);
  // One imprint per lid. A curved root below a fan of leaves.
  const p=(u,v)=>[x+w*u,y+h+.003,z+d*v];
  for(const n of sides){
    k.face(p(-.006,-.053),p(.128*n,-.129),p(.062*n,-.048),null,0x446743);
    k.face(p(0,-.046),p(.159*n,-.006),p(.087*n,.001),null,0x638046);
    k.face(p(0,-.034),p(.072*n,.084),p(.025*n,.064),null,ink);
    k.face(p(.067*n,.067),p(.072*n,.084),p(.063*n,.182),null,ink);
  }
  k.face(p(-.021,-.113),p(0,-.175),p(.023,-.119),p(.002,-.048),0xa53b32);
  k.face(p(-.031,.002),p(0,-.053),p(.025,.041),p(-.003,.157),ink);
}

// A twist at each end, a bright foil collar and a tiny printed flower.
function packet(k,col){
  const sections=[[-.135,.054,.018,-.7],[-.116,.015,.012,.231,paper],
    [-.089,.014,.013,.632,gold],
    [-.055,.059,.044,0,col],[-.044,.064,.047,0,gold],
    [.041,.064,.047,0,col],[.057,.059,.044,0,paper],
    [.094,.013,.012,-.59,col],[.113,.014,.012,-.253,gold],[.135,.055,.018,.76,paper]];
  let prev;
  for(const [x,w,h,tilt,c] of sections){
    const row=[];
    for(let j=0;j<6;j++){
      const t=j*PI/3,h1=h*cos(t),v=w*sin(t);
      row.push([x,h1*cos(tilt)-v*sin(tilt),v*cos(tilt)+h1*sin(tilt)]);
    }
    if(prev)for(let i=0;i<6;i++){
      const j=(i+1)%6;
      if(Math.abs(x)<.061&&Math.abs(prev[i][0])<.061){
        k.face(prev[i],prev[j],row[j],row[i],c);
      }else{
        k.face(prev[i],row[j],row[i],null,c);
        k.face(prev[i],prev[j],row[j],null,c);
      }
    }
    if(Math.abs(x)>.13){
      for(let i=1;i<5;i++)k.face(row[0],row[i],row[i+1],null,col);
    }
    prev=row;
  }
  for(let j=0;j<6;j++){
    const point=(a,r)=>[r*cos(a),.0482-.424*r*Math.abs(sin(a)),r*sin(a)];
    const t=j*PI/3;
    k.face(point(t,.003),point(t-.42,.018),point(t,.032),null,paper);
    k.face(point(t,.003),point(t,.032),point(t+.42,.018),null,paper);
  }
}

export function tin(k,x,y,z,col,logo=paper){
  rings(k,[[x,y,z,.033,.033],[x,y+.009,z,.039,.039,steel],[x,y+.033,z,.04,.04,col],
    [x,y+.045,z,.04,.04,gold],[x,y+.131,z,.04,.04,col],
    [x,y+.143,z,.035,.035,col],[x,y+.149,z,.035,.035,steel]],8);
  k.face([x-.024,y+.089,z+.041],[x,y+.059,z+.041],[x+.024,y+.084,z+.041],
    [x,y+.117,z+.041],logo);
  k.box(x-.001,y+.151,z-.009,.012,.003,.025,0x566067);
}

function bottle(k,x,z,r,c){
  k.barrel(x,z,[[top,r*.91,c],[top+.012,r,c],[top+.04,r,paper],
    [top+.121,r,c],[top+.16,r,c],[top+.191,r*.52,c],[top+.213,r*.51,0x7e4b3c],
    [top+.22,r*.586,gold],[top+.246,r*.58]],7);
  k.box(x,top+.083,z+r,.038,.044,.002,0x874033);
}

export function* produce(k){
  counter(k);
  yield;
  // Individually wrapped sweets, two crossed stacks and a loose row.
  for(let j=0;j<4;j++){
    for(let i=0;i<6;i++){
      const x=-1.41+j*.307+.012*cos(i*17),z=.38+i*.163;
      const hue=foil[(i+3*j)%5];
      packet(frame(k,[x,top+.047,z],12*sin(i+3*j)),hue);
      if(i<5&&(i+j)%3===1)packet(frame(k,[x,top+.136,z+.083],j*24-41),foil[(j+2)%5]);
    }
    yield;
  }
  // Pale cases by the till, darker cases on the outside.
  for(let i=0;i<4;i++){
    const x=.023+i*.434,col=i>1?0xc8a37a:0xe8d5af,ink=[0x834149,0x67876d,0x704638,0x9f4541][i];
    for(let j=0;j<2;j++){
      const z=.804+j*.337;
      if(!i&&j)continue;
      for(let n=0;n<(j===0&&i!==2?2:1);n++)gift(k,x,top+n*.114,z,.396,.301,.109,col,ink);
    }
  }
  yield;
  for(let i=0;i<5;i++)bottle(k,-.177+.091*i,1.234,.038,0x422a26);
  for(let i=0;i<6;i++)bottle(k,1.006+.099*i,.423,.045,0xcd7528);
  for(let i=0;i<7;i++)tin(k,.224+i*.101,top,.44,foil[(i+3)%5]);
}

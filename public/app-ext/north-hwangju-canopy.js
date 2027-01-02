// A broken screen of columnar trees behind the two rows leaves a
// clear approach from the road. Keep the branches through winter.
import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';
import {clover,meadow,spray} from './north-hwangju-pasture.js';

const {cos,sin}=Math;
const line=[[-8.76,-2.73,7.3],[-7.21,-4.6,8.7],[-2.635,-6.02,8.1],
  [3.832,-5.82,9.1],[7.11,-4.08,7.42]];

export function* shelter(k,ground,block){
  const next=source(2491),knots=[];
  k.place(0,0,0,0);
  for(const [x,z,height] of line){
    const h=ground(x,z),r=.128+next()*.064;
    block(x,z,r,r,height*.89);
    k.barrel(x,z,[[h-.18,r*1.37,0x625341],[h+.465,r,0x877253],
      [h+height*.38,r*.632,0x75624b],[h+height*.882,.022]],6);
    for(let i=0;i<13;i++){
      const angle=i*2.41+x,d=.944*(1-i/18)+.253*next();
      const u=x+d*cos(angle),v=z+d*sin(angle),a=h+height*(.398+.043*i);
      rod(k,[x,a-height*.201,z],[u,a,v],.042-i*.002,0x756147);
      // Opposed, tapering tips keep the fork visible in winter.
      const f=.4+.068*sin(7*i+z);
      for(const sign of [-1,1]){
        const b=angle+sign*1.075,t=.021-.00053*i;
        k.face([u-t*cos(b),a-.011,v-t*sin(b)],[u+t*cos(b),a-.011,v+t*sin(b)],
          [u+f*cos(b),a+.579+.15*cos(angle),v+f*sin(b)],null,0x685541);
      }
      knots.push([u,a,v,angle]);
    }
    knots.push([x,h+height*.94,z,0]);
    yield;
  }
  return knots;
}

function fan(k,x,y,z,angle,width,height,lean,col,art){
  const c=cos(angle),s=sin(angle),d=.5*width;
  const pt=(u,v)=>[x+d*c*u-s*lean*v,y+height*v,z+d*s*u+c*lean*v];
  k.face(pt(-1,0),pt(1,0),pt(1,1),pt(-1,1),col,art,.76);
}

export function* growth(k,ground,knots){
  const next=source(45123);
  for(const [x,y,z,a] of knots){
    for(let j=0;j<5;j++){
      const tone=[0x8dab43,0x668e37,0x829942,0xa1bb52,0xabc75a][j];
      const b=a+2.31*j;
      fan(k,x-.27*cos(a),y-.558,z-.27*sin(a),b,1.45+next()*.747,.989+next()*.946,
        j===0?.77:.27+next()*.61,tone,spray);
    }
    if(next()<.19)yield;
  }
  // Brambles below the outside limbs have a ragged top edge.
  for(let i=0;i<24;i++){
    const x=i*.683-7.855,z=-5.3+next()*1.18;
    const h=ground(x,z),w=.73+next()*.63;
    for(let j=0;j<3;j++)fan(k,x,h-.121,z,j*2.338,w,.56+next()*.649,
      .31,j===2?0x8eaa58:0x6c8544,spray);
    if(i%6===5)yield;
  }
  // A worn track at the keeper's feet and under the landing boards.
  for(let i=0;i<159;i++){
    const x=next()*16.4-8.2,z=next()*9.26-4.37;
    if((z>2.18&&z<3.67)||(x>-.953&&x<.82&&z>-.02))continue;
    const a=next()*6.28,h=ground(x,z)-.025;
    const w=.43+next()*.57,t=.126+next()*.16;
    const grass=i%3?meadow:clover;
    for(let j=0;j<2;j++)fan(k,x,h,z,a+1.58*j,w,t,.1,0xfdf3d5,grass);
    if(i%12===0)yield;
  }
}

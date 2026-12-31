import standard from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {hall,radius,half,rose,shade,coping,glass,stone,sides,match} from './north-hyoksin-hall.js';
import {entrance} from './north-hyoksin-entrance.js';

export default Object.assign(draw,standard);

// Give the soffit a closed underside, including at the six mitres.
function belt(m,bottom,h,outer,inner,tint){
  const r=outer/Math.sqrt(3),w=inner/Math.sqrt(3);
  const a=[-r,bottom,outer],b=[r,bottom,outer];
  m.face([a,b,[r,h,outer],[-r,h,outer]],tint);
  m.face([b,a,[-w,bottom,inner],[w,bottom,inner]],shade);
  m.face([[-r,h,outer],[r,h,outer],[w,h,inner],[-w,h,inner]],coping);
}

function side(m,i,bottom){
  const {pane,hit,block}=m;
  if(i===0){
    entrance(m,bottom);
  }else{
    block(0,bottom,radius-.514,2*half,4.952-bottom,1.028,rose);
    block(0,bottom,radius-.483,2*half,.388-bottom,1.074,stone);
    for(let j=-2;j<=2;j++){
      const u=j*4.049;
      if((i===1||i===5)&&j===0)continue;
      pane(u,1.162,radius+.063,1.986,1.762,glass);
      block(u,1.079,radius+.091,2.157,.106,.243,coping);
      block(u,1.166,radius+.096,.136,1.731,.129,shade);
    }
    hit(0,radius-.81,half*2,1.622,10.794);
  }
  belt(m,4.441,5.472,radius+.625,radius-.07,rose);
  block(0,4.917,radius-.513,2*half,5.507,1.026,rose);
  for(const s of sides){
    block(s*(half-.722),.337,radius+.059,1.344,10.003,.34,coping);
    block(s*9.112,5.383,radius+.156,1.274,4.866,.577,rose);
  }
  for(let j=-4;j<=4;j++){
    const u=j*1.909;
    if(!i&&Math.abs(j)<2)continue;
    pane(u,6.891,radius+.098,1.296,2.69,glass);
    block(u,6.782,radius+.166,1.437,.142,.37,coping);
  }
  for(let j=0;j<10;j++){
    if(!i&&(j===4||j===5))continue;
    block(1.909*(j-4.5),5.674,radius+.212,.373,4.615,.694,coping);
  }
  belt(m,10.132,11.113,radius+.925,radius-.212,coping);
  const r=radius-.163,w=r/Math.sqrt(3);
  m.face([[-w,10.821,r],[w,10.821,r],[0,10.821,0]],0x877d77);
  m.face([[w,10.821,r],[-w,10.821,r],[-w,11.119,r],[w,11.119,r]],shade);
  hit(0,radius-1.713,half*2-.567,4.012,11.115,4.425);
}
function draw(...args){
  if(!match(args[0]))return standard(...args);
  const bottom=Math.min(-1.186,args[4]-hall.y-.217);
  for(let i=0;i<6;i++)side(mason({...hall,angle:hall.angle+i*60},args),i,bottom);
  return true;
}

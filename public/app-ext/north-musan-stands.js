import {rod} from './north-moorings.js';
import {cloth} from './north-musan-print.js';

const steel=0x8c8c87,white=0xf2efe7,night=0x263039;
function pennant(k,x,y,z,rise,spread,w,tilt){
  // Rigid metal sockets support pairs of short poles in a fan.
  rod(k,[x,y,z],[x+spread,y+rise+.072,z],.018,steel);
  const height=w*.59;
  for(let i=0;i<5;i++){
    const p=(j,drop)=>{
      const t=j/5;
      return [x+spread*(1-drop/rise)+w*t*tilt,
        y+rise-drop-w*.227*t+.019*Math.sin(t*6),z+.12*Math.sin(t*9)];
    };
    k.face(p(i,height),p(i+1,height),p(i+1,0),p(i,0),0xffffff,
      [cloth[0]+i*cloth[2]/5,cloth[1],cloth[2]/5,cloth[3]],.85);
  }
}

function spray(k,x,z,block){
  const gray=0x707478;
  block(x,z,1.41,1.15,1.08);
  for(const i of [-1,1]){
    k.box(x,1.11,z+i*.45,1.33,.047,.045,steel);
    k.box(x+i*.61,1.11,z,.045,.052,.92,steel);
    k.box(x+i*.602,.196,z,.14,.109,1.04,gray);
    for(const sign of [-1,1]){
      k.box(x+.6*i,.632,z+.42*sign,.062,.998,.057,gray);
      rod(k,[x+i*.55,.42,z+sign*.39],[x+i*1.235,2.119,z+sign*.46],.029,steel);
      pennant(k,x+.48*i,1.13,z+.439*sign,2.575+sign*.34,i*1.02,.791,1);
    }
  }
  for(let i=-1;i<=1;i++)pennant(k,x+i*.327,1.14,z,3.273-.361*Math.abs(i),i*.583,.859,1);
}

function lamp(k,x,z,block){
  k.barrel(x,z,[[.1,.156,night],[.228,.128,night],[.816,.08,night],[2.897,.052]],7);
  k.box(x,2.646,z,.986,.061,.067,night);
  for(const sign of [-1,1]){
    const u=x+sign*.446;
    rod(k,[x,2.302,z],[u,2.662,z],.024,night);
    k.barrel(u,z,[[2.65,.046,night],[2.809,.097,night],[2.876,.106,white],
      [2.953,.161,white],[3.071,.152,white],[3.158,.064]],7);
  }
  block(x,z,.23,.23,2.76);
}

export function* standards(k,block){
  k.box(-9.4,.216,3.184,.926,.21,.918,0xb7b7ac);
  k.barrel(-9.4,3.184,[[.31,.137,steel],[.63,.106,steel],[.74,.072,white],
    [9.33,.042,0xbca464],[9.49,.084]],8);
  pennant(k,-9.4,7.91,3.184,1.268,0,1.893,.74);
  block(-9.4,3.184,.86,.86,1.19);
  for(const x of [-20.06,12.53,30.11]){
    lamp(k,x,2.865,block);
  }
  yield;
  for(const x of [-13.374,14.037,31.368,-31.4]){
    spray(k,x,x< -28?8.415:4.358,block);
    yield;
  }
}

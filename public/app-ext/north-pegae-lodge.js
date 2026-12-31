import {gable,glazing} from './north-pegae-roof.js';

const white=0xede7d6,wood=0x54372d,ochre=0xbf865a;
export function lodge(m,trim,w,d,tone,i,door){
  const high=i===2||i===4,b=i===3?3.152:3.34,h=high?2*b:b;
  m?.block(0,-2.87,0,w,2.978,d,0x8a8275);
  m?.block(0,.017,0,w-.064,b,d-.046,i===1?0x995734:ochre);
  if(high)m?.block(0,b,0,w-.014,b,d-.018,white);
  m?.block(0,b-.14,0,w+.168,.174,d+.189,wood);
  for(const side of [-1,1]){
    const z=side*d/2;
    const n=i===1||i===3?3:5;
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      for(let row=0;row<(high?2:1);row++){
        if(!row&&side===1&&Math.abs(x-door)<1.945)continue;
        glazing(m,trim,x,row*b+.758,z,Math.min(w/n-.74,2.413),1.773,side);
      }
    }
    for(let j=0;j<=n;j++){
      const x=(w-.218)*(j/n-.5);
      if(side===1&&Math.abs(x-door)<.978)continue;
      trim?.block(x,.121,z,.181,h-.144,.166,wood);
    }
    for(let j=0;j<(high?2:1);j++){
      const x=side*(w*.5+.068);
      m?.pane(x,j*b+.741,0,2.715,1.866,0x426074,0,-side);
      trim?.block(x,j*b+.615,0,.211,.161,2.99,white);
      for(const v of [-1,0,1])trim?.block(x,j*b+.719,1.35*v,.124,1.971,.094,white);
    }
    if(trim)for(let j=1;j<14;j++){
      trim.block(0,.211*j,z,w-.063,.027,.073,0x704729);
    }
  }
  gable(m,trim,h+.147,w,d,i===3?2.714:2.526,tone,white);
  m?.block(w*.263,h+1.123,-.83,.587,2.318,.643,0x854934);
  m?.block(w*.263,h+3.382,-.83,.773,.153,.884,0xd0c8b1);
  m?.hit(0,0,w,d,h+2.67);
}

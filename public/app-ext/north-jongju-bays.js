import {lights} from './north-jongju-glazing.js';

const cream=0xdedace,pale=0xe8e5d7,soot=0xb8b4ab,skirt=0x544f4b;
const sides=[-1,1],cast=0xcfcbbc;

export function walls(m){
  m.block(0,-1.018,-6.188,36.78,19.346,64.979,cast);
  m.block(0,-.875,-6.11,37.02,2.311,64.934,skirt);
  m.block(0,1.292,-6.083,37.884,.226,65.031,pale);
  for(const s of sides){
    m.block(s*18.777,18.302,-6.055,.937,.503,65.12,cream);
    m.block(s*18.638,15.82,-6.13,.592,.177,65.044,soot);
    for(let i=0;i<15;i++){
      const z=26.038-i*4.556;
      m.block(s*18.777,1.361,z,.914,17.52,.487,pale);
      m.block(s*19.29,1.495,z,.147,17.342,.175,cream,true);
      m.block(s*18.916,18.88,z,1.074,.123,.546,soot,true);
      if(i===14)break;
      const u=z-2.278;
      lights(m,s*18.39,6.285,u,1.799,3.193,0,-s,3,2);
      lights(m,s*18.39,11.435,u,1.799,3.271,0,-s,3,2);
      if(i%3===0)lights(m,s*18.39,2.48,u,1.723,1.596,0,-s,2,2);
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*4.533;
    lights(m,x,10.126,-38.681,1.987,3.393,-1,0);
    if(i!==0)lights(m,x,5.483,-38.681,1.986,3.091,-1,0);
    m.block(x+2.19,1.313,-38.672,.409,16.817,.62,cream);
  }
  m.block(0,.454,-38.806,4.31,4.096,.417,0x586563);
  m.block(0,4.466,-39.061,5.653,.231,1.526,soot);
  m.hit(0,-6.076,38.7,65.803,18.992);
}

export function crown(m){
  m.block(0,18.293,-6.115,37.142,.176,65.27,0x938f87);
  m.block(0,18.466,-6.052,26.12,.351,55.991,soot);
  for(let j=0;j<5;j++)for(const s of sides){
    const z=j*11.93-29.176;
    m.block(9.61*s,18.806,z,1.671,.796,1.628,cream);
    m.block(9.61*s,19.493,z,1.49,.531,1.459,skirt,true);
    m.block(9.61*s,19.903,z,1.926,.158,1.806,soot);
  }
  for(const s of sides)for(let j=0;j<3;j++){
    const x=18.783*s,z=-32.33+j*24.644;
    m.block(x,1.248,z,.187,17.316,.186,0x625f5b,true);
    for(let i=0;i<5;i++)
      m.block(x,1.82+i*3.676,z,.26,.091,.261,soot,true);
  }
}

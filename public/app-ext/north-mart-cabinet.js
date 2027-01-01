import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {shelf,checks,reflection} from './north-mart-ink.js';

const aluminium=0xc6ccca;
const white=0xf6eee7;
const fabric=[0x205cba,0x214695,0x3260b0,0x2c57ae,0x2852a1];
export const stalls=[-13.591,-8.43,-2.37,1.09,7.003,13.591];
export const runs=[-4.91,-11.57,-18.21];

export function* counters(k,{stop},goods){
  for(const [i,u] of stalls.entries())for(const [j,v]of runs.entries()){
    const index=j*6+i,sign=i%2?-1:1;
    const angle=sign*90;
    const casework=frame(k,[u,.016,v],angle);
    const {box}=casework;
    const col=fabric[index%5];
    // Blue cloth, silver uprights, a recessed shelf and red edging.
    box(0,.437,-.164,4.27,.786,.428,col);
    box(0,.199,.061,4.25,.119,.633,0x74939c);
    box(0,.291,.189,4.24,.057,.359,white);
    box(0,.868,0,4.298,.081,.773,aluminium);
    box(0,.907,0,4.342,.027,.784,white);
    box(0,.876,.404,4.321,.056,.047,index%4?0xb23827:0x788e99);
    for(const d of [-1,1]){
      box(d*2.119,.44,0,.061,.833,.767,aluminium);
      box(1.037*d,.561,.083,1.96,.461,.047,white,index%3?shelf:checks);
      if(index<6){
        const l=d>0?.01:-2.096;
        casework.face([l,.325,.341],[l+2.08,.325,.341],[l+2.08,.827,.341],
          [l,.827,.341],0xf8ffff,reflection);
        rod(casework,[l+.071,.392,.361],[l+.101,.46,.361],.008,aluminium);
      }
    }
    for(let x=-2;x<=2;x++)box(x*1.05,.452,.366,.049,.824,.06,aluminium);
    stop(u,v,.806,4.329,0,.94);
    yield;
    yield* goods(casework,index);
  }
}

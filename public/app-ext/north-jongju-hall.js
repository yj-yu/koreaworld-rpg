import {lights,doors} from './north-jongju-glazing.js';
import {walls,crown} from './north-jongju-bays.js';

const sides=[-1,1],old=0xc9c5b6,cream=0xdedccf;
const white=0xeceadf,cap=0xa5a399,stone=0x605d58;

// Three deeper parts set back at each end of the hall. The seven
// vertical window bays and six fins face the river in the west.
function front(m){
  m.block(0,-1,32.51,38.846,22.564,12.343,cream);
  m.block(0,-.055,32.688,39.054,1.384,12.151,stone);
  m.block(0,19.933,36.241,23.175,3.267,4.687,0xd0cdc3);
  m.block(0,23.129,36.279,23.49,.203,4.981,cap);
  m.block(0,21.563,32.481,38.934,.109,12.47,cap);
  for(let i=-3;i<=3;i++){
    const x=i*4.061;
    for(let j=0;j<3;j++)lights(m,x,6.593+4.916*j,38.685,1.953,3.284,1,0,3,3);
    if(Math.abs(i)>1)lights(m,x,1.766,38.685,1.973,3.102,1,0,3,3);
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*4.061;
    const h=i===0||i===5?22.544:23.891;
    m.block(x,1.189,38.997,.634,h-1.189,.867,white);
    m.block(x+.253,1.192,39.434,.121,h-1.216,.134,old,true);
    m.block(x,h,38.786,.696,.133,1.544,cap,true);
  }
  for(const s of sides){
    m.block(s*16.06,18.053,38.796,5.991,.127,.213,old);
    m.block(s*19.343,1.189,31.448,.583,20.66,.417,white);
    m.block(s*19.684,1.204,35,.218,20.413,.398,cap);
    m.block(s*19.417,1.189,27.089,.836,21.304,.727,white);
    m.block(s*19.484,21.493,32.518,.419,.367,12.434,old,true);
    m.block(s*19.435,1.203,32.4,.702,.247,12.71,old,true);
    m.block(s*11.435,.33,38.795,15.742,.877,.21,0x898277);
    m.block(s*13.827,1.172,38.952,10.87,.156,.37,old);
  }
  doors(m);
  m.hit(0,32.455,39.456,12.887,23.91);
  m.block(0,5.884,41.038,13.967,.362,4.868,old);
  m.block(0,6.191,41.102,14.181,.194,4.937,cap);
  for(const s of sides)for(const d of [3.159,5.926]){
    const x=d*s;
    m.block(x,1.254,42.801,.573,4.723,.634,white);
    m.block(x,1.318,42.801,.698,.318,.749,old);
    m.hit(x,42.801,.665,.681,6.32);
  }
  m.hit(0,41.041,13.964,4.853,6.383,5.82);
}

export function hall(m){
  front(m);
  walls(m);
  crown(m);
}

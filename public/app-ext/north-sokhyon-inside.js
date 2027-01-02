import {shaft} from './north-pegae-tube.js';
import {deep,ink,hot,rim,pearl} from './north-sokhyon-paint.js';

const grips=0xf4b832;

export function riders(k){
  // The stair boxes end below the lower door windows. Two rows
  // of paired seats leave the aisle beside the middle entrance.
  k.box(-.056,1.032,0,10.771,.086,2.281,0x445059);
  k.box(-.05,1.19,-1.156,10.339,.288,.109,0x657780);
  for(const x of [-4.58,-.85,4.57]){
    k.box(x,.678,.998,1.141,.672,.319,ink);
    for(let j=0;j<3;j++)k.box(x,.399+j*.242,1.165-j*.207,.986,.059,.163,pearl);
  }
  const seat=(x,z,col)=>{
    k.box(x,1.272,z,.134,.393,.184,ink);
    k.box(x,1.473,z,.411,.111,.395,col);
    k.box(x-.197,1.756,z,.092,.621,.404,col);
    k.box(x-.226,2.063,z,.056,.04,.358,rim);
  };
  for(let j=0;j<10;j++){
    const x=-4.944+j*.917;
    for(const z of [-.911,-.488])seat(x,z,hot);
    if([2,3,6,7,8,9].includes(j))seat(x,.898,0xb82939);
  }
  for(const f of [-1,1]){
    k.box(-.63,2.542,.509*f,9.376,.047,.047,grips);
    for(let j=0;j<6;j++){
      const x=j*1.685-4.587;
      shaft(k,[x,1.079,.546*f],[x,2.894,.546*f],.023,grips,5);
      k.box(x,2.238,.543*f,.074,.092,.079,ink);
    }
    for(let j=0;j<9;j++){
      const x=j*.953-4.23;
      k.box(x,2.456,.501*f,.031,.19,.022,pearl);
      k.box(x,2.346,.501*f,.137,.043,.041,hot);
    }
  }
  seat(4.232,-.611,deep);
  k.box(4.967,1.289,-.518,.424,.395,1.142,ink);
  k.box(4.809,1.515,-.482,.112,.132,.649,deep);
  for(let j=-2;j<=2;j++)k.box(4.744,1.512,-.512+j*.095,.034,.046,.076,j===0?hot:pearl);
  shaft(k,[4.873,1.177,-.577],[4.656,1.635,-.577],.049,deep);
  shaft(k,[4.671,1.614,-.577],[4.642,1.66,-.577],.223,ink,12,.211,true);
}

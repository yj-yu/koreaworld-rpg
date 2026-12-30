// A long counter with a curved end, a raised central rail and a row
// of pale stools. The reference for the interior is another river boat.
import {deck,pivot,side} from './north-jangja-berth.js';
import {wood,gold,lattice,glass} from './north-jangja-paint.js';
import {rod} from './north-moorings.js';

const ash=0x9e6744,gilt=0xe4bd85,stone=0xa6b8a2,stool=0xf7efdd;
const {sin,cos,PI}=Math;
function end(k,x,z,s){
  for(let i=0;i<9;i++){
    const p=(j,y)=>[x+s*.861*sin(j*PI/9),deck+y,z+.86*cos(j*PI/9)];
    k.face(p(i,.017),p(i+1,.017),p(i+1,.83),p(i,.83),ash,wood);
    k.face(p(i,.83),p(i+1,.83),p(i+1,.901),p(i,.901),gilt);
    k.face([x,deck+.901,z],p(i,.901),p(i+1,.901),null,stone);
  }
}

function* buffet(k,block){
  const x=19.489,z=pivot+2.19;
  k.box(x,deck+.438,z,7.716,.854,1.72,ash,wood);
  k.box(x,deck+.864,z,7.718,.069,1.763,gilt,gold);
  k.box(x,deck+.887,z,7.721,.028,1.756,stone);
  k.box(x,deck+.985,z,7.558,.16,.364,0x73645a);
  for(const s of side)end(k,x+s*3.858,z,s);
  for(let i=0;i<8;i++){
    const a=x+.949*(i-3.5);
    k.box(a,deck+1.083,z,.788,.049,.298,stool);
    k.box(a,deck+1.136,z,.547,.076,.212,i%3?0x9a674f:0xceab63);
    for(const s of side){
      const v=z+1.262*s;
      k.box(a,deck+.102,v,.426,.054,.41,0x9b865e);
      k.box(a,deck+.356,v,.089,.501,.091,gilt);
      k.box(a,deck+.637,v,.496,.098,.432,stool);
      k.box(a,deck+.679,v,.422,.061,.404,0xacc2a0);
      k.box(a,deck+.832,v+.164*s,.423,.338,.069,stool);
      k.box(a,deck+.924,z+.54*s,.33,.037,.329,stool);
    }
    if(i%3===0)yield;
  }
  block(x,deck-.26,z,9.569,3.112,1.544);
}
export function* service(k,block){
  yield* buffet(k,block);
  for(const x of [-3.81,12.984,27.189]){
    const z=pivot-3.776;
    k.box(x,deck+.491,z,4.15,.984,.698,ash,lattice);
    k.box(x,deck+1.016,z,4.352,.092,.722,stone);
    k.box(x,deck+1.17,z-.266,4.112,.316,.172,gilt);
    block(x,deck-.134,z,4.314,.823,1.559);
    for(const s of side){
      k.box(x+s*1.822,deck+1.693,z,.142,1.424,.461,ash);
      k.box(x+s*1.113,deck+1.227,z,.702,.326,.345,0x8cafa1,glass);
      for(let i=0;i<4;i++)k.box(x+s*.571,deck+1.099+i*.04,z,.212,.032,.234,stool);
    }
    k.box(x,deck+2.379,z+.015,4,.154,.618,gilt,wood);
    rod(k,[x-1.857,deck+2.271,z],[x+1.871,deck+2.271,z],.029,stone);
    yield;
  }
}

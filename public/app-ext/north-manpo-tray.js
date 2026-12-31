import { sides, deep, green, light, moss, ink, rust, iron, glint, lamp, amber } from './north-manpo-parts.js';
import { rod } from './north-moorings.js';

// Raised steel ribs break the load bed into three panels on each side.
export const tail=-3.796,head=.186,lip=1.269;
const centre=(head+tail)*.5,length=head-tail;
function hinge(k,x,s){
  k.box(x,1.312,1.214*s,.146,.068,.097,deep);
  k.box(x,1.265,1.256*s,.189,.043,.032,iron);
  k.box(x,1.352,1.248*s,.07,.134,.024,moss);
}

function plank(k,s){
  k.box(centre,1.581,1.149*s,length,.633,.073,green,null,.65);
  for(const y of [1.347,1.842])k.box(centre,y,1.195*s,length,.052,.034,moss);
  k.box(centre,1.911,1.152*s,length+.058,.057,.124,light);
  for(let j=0;j<4;j++){
    const x=tail+.075+j*(length-.15)/3;
    k.box(x,1.573,1.184*s,.078,.708,.077,moss);
    k.box(x,1.554,1.228*s,.046,.407,.016,green);
    for(const y of [1.375,1.797])k.box(x,y,1.235*s,.02,.02,.021,j?iron:rust);
  }
  for(let i=0;i<3;i++){
    const x=tail+.714+i*1.267;
    for(const e of sides)hinge(k,x+e*.397,s);
    k.box(x,1.776,1.192*s,1.04,.012,.018,light);
    k.box(x,1.395,1.192*s,1.04,.009,.018,deep);
  }
  k.box(-3.632,1.727,1.224*s,.153,.181,.022,iron);
  k.box(-3.629,1.742,1.24*s,.092,.157,.023,deep);
  k.box(-3.657,1.857,1.258*s,.203,.031,.039,glint);
}

function tailgate(k){
  k.box(tail,1.568,0,.078,.646,2.286,moss,null,.76);
  for(let i=0;i<4;i++){
    const y=1.34+i*.157;
    k.box(tail-.044,y,0,.02,.138,2.23,i===1?moss:green);
  }
  for(const s of sides){
    for(const z of [.46,1.068]){
      k.box(tail-.082,1.569,z*s,.061,.663,.064,deep);
      k.box(tail-.125,1.264,z*s,.081,.061,.184,iron);
    }
    k.box(tail-.082,1.748,s*.889,.023,.101,.106,lamp);
    k.box(tail+.152,1.012,s*.867,.146,.149,.381,ink);
    k.box(tail+.073,1.017,s*.932,.022,.104,.139,amber);
    k.box(tail+.073,1.017,s*.769,.022,.104,.146,lamp);
    rod(k,[tail+.1,1.255,1.224*s],[tail-.145,1.791,1.137*s],.015,glint);
  }
  k.box(tail,1.913,0,.126,.051,2.426,light);
  k.box(tail+.085,1.038,0,.046,.189,.514,deep);
  k.box(tail+.06,1.04,0,.015,.149,.472,0x375d76);
}

export function* bed(k){
  k.box(centre,1.21,0,length+.067,.128,2.427,deep);
  for(const s of sides){
    plank(k,s);
    k.box(head,1.834,s*1.121,.102,1.336,.093,deep);
    rod(k,[head,2.406,1.121*s],[head-.453,1.919,1.121*s],.026,moss);
    yield;
  }
  for(let j=0;j<4;j++)k.box(head,1.39+j*.23,0,.099,.224,2.27,green);
  k.box(head,2.488,0,.086,.078,2.31,moss);
  for(const z of [-.75,-.394,0,.394,.75])k.box(head,2.333,z,.051,.309,.043,deep);
  tailgate(k);
}

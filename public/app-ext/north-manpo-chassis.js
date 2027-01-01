import { lathe, sides, front, rear, bark, ink, tyre, band, iron, glint, green, deep, rust } from './north-manpo-parts.js';
import { rod } from './north-moorings.js';
import { runningGear } from './north-manpo-ruts.js';

function mudguard(k,x,s){
  const long=x===rear,h=long?1.129:1.246;
  const z=(long?1.239:1.204)*s;
  // The rolled lip follows the two different wing profiles.
  const row=long?[[-.747,.684],[-.58,h],[-.421,h+.02],[.461,h+.02],[.74,.728]]:
    [[-.731,.726],[-.637,1.06],[-.409,1.238],[-.181,h+.05],[.737,h+.039],[.937,1.249],[1.13,1.184]];
  const tint=long?deep:green;
  for(let i=1;i<row.length;i++){
    const [u,a]=row[i-1],[v,b]=row[i];
    k.face([x+u,a,.603*s],[x+u,a,z],[x+v,b,z],[x+v,b,.603*s],tint);
    k.face([x+u,a-.063,z],[x+v,b-.063,z],[x+v,b,z],[x+u,a,z],tint,null,.66);
    rod(k,[x+u,a,z],[x+v,b,z],.009,long?iron:glint);
  }
  k.box(x-.735,.54,.99*s,.026,.422,.426,tyre);
  k.box(x-.75,.356,.99*s,.017,.039,.42,band);
}

export function* chassis(k){
  for(const s of sides){
    k.box(-.092,.779,s*.477,6.713,.203,.107,ink);
    k.box(-.092,.846,s*.477,6.72,.04,.136,bark);
    for(let i=0;i<6;i++)k.box(-3.286+.694*i,.99,.477*s,.197,.274,.14,deep);
    for(const x of [front,rear])mudguard(k,x,s);
    // Ridged step, fuel tank bands and a low boarding stirrup.
    k.box(.724,.781,s*.978,1.409,.092,.465,bark);
    for(let i=0;i<3;i++)k.box(.733,.834,s*(.94+i*.101),1.308,.022,.03,iron);
    k.box(-.493,.698,.851*s,1.031,.58,.473,deep);
    for(const x of [-.867,-.126]){
      k.box(x,.685,.851*s,.074,.639,.516,iron);
      k.box(x,.758,1.115*s,.059,.07,.016,rust);
      rod(k,[x,1.13,.666*s],[x,.683,.531*s],.042,ink);
    }
    for(const x of [.329,.963])rod(k,[x,.752,.967*s],[x,.499,1.137*s],.016,iron);
    k.box(.646,.501,1.14*s,.69,.051,.093,band);
    yield;
  }
  k.box(-.22,.826,0,6.4,.036,1.062,tyre);
  k.box(2.304,.949,0,1.872,.541,1.176,deep);
  k.box(-1.347,1.097,0,4.372,.102,1.48,ink);
  k.box(-3.387,.864,0,.113,.286,2.152,bark);
  lathe(k,-2.952,.682,0,[[-.615,0,ink],[-.615,.22,band],[.615,.22,ink],[.615,0]],10);
  yield* runningGear(k);
}

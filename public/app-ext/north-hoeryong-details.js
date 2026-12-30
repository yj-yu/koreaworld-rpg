// Backless stone benches, the roadster by the entrance and the
// pipes and windbreaks that interrupt the long view down the row.
import {bicycle} from './north-parked-bike.js';
import {rod} from './north-moorings.js';
import {grille} from './north-hoeryong-casements.js';
import {door,moon,lattice,porcelain,curtain} from './north-hoeryong-paint.js';

const stone=0xbdbbb4,grey=0x777575,reed=0xdfdbc8,metal=0x777b79;
const both=[-1,1];

function bench(k,deck,block,x,v){
  const y=deck.at(x,v);
  k.box(x,y+.416,v,1.661,.091,.442,stone);
  k.front(x,y+.405,v+.229,1.659,.063,0xa19d94);
  for(const d of both)k.box(x+d*.584,y+.146,v,.157,.47,.339,0x85827b);
  block(x,y,v,1.652,.462,.489);
}

function drain(k,bay,x){
  const {v,h,rise}=bay,z=v+.178;
  k.box(x,h+rise-.378,z,.163,.218,.178,0x8a887c);
  k.box(x,h+rise*.457,z,.081,rise-.711,.089,metal);
  for(const a of [.515,1.693,2.864,3.491])k.box(x,h+a,z,.119,.089,.124,0x595550);
  rod(k,[x,h+.215,z],[x,h+.091,z+.177],.041,metal);
}

function stack(k,bay,x,twin){
  const {v,h,rise}=bay,top=h+rise+1.478;
  const w=twin?.892:.557,z=v-5.914;
  k.box(x,top-.394,z,w,1.613,.538,stone,porcelain);
  k.box(x,top+.425,z,w+.122,.124,.665,grey);
  for(const u of twin?[-.22,.22]:[0]){
    k.barrel(x+u,z,[[top+.424,.119,0x675955],[top+.842,.105,grey],
      [top+.917,.138,0x554b49],[top+.924,.078]],6);
    k.barrel(x+u,z,[[top+.924,.083,0x49423d],[top+.935,.083]],6);
  }
}

// A pair of lower entrances between groups of projecting porticoes.
// The larger clerestory alternates with a shallower, canopied doorway.
export function sideDoor(k,block,{u,h,v,style}){
  const deep=style===1,w=deep?6.14:4.26,z=v+(deep?.993:.579);
  k.box(u,h-.369,(v+z)/2,w+.414,.751,z-v+.416,grey);
  block(u,h-.552,(v+z)/2,w+.404,z-v+.406,.614);
  k.front(u,h+1.365,v+.041,w,2.749,0xb1b8ae,deep?grille:door);
  k.front(u,h+1.377,v+.078,2.38,2.752,0xefe5ac,door);
  for(const d of both){
    k.box(u+d*1.221,h+1.411,v+.13,.184,2.847,.268,0x486368);
    k.box(u+d*w*.5,h+1.461,z-.176,.359,2.984,.38,reed,porcelain);
    k.box(u+d*w*.5,h+.174,z-.176,.468,.447,.497,stone);
    k.box(u+d*w*.5,h+2.879,z-.176,.453,.269,.456,stone);
    k.front(u+d*.097,h+1.281,v+.103,.041,.417,0xc8bd8f);
  }
  k.box(u,h+3.027,v+.504,w+.712,.297,1.388,0xe3dacc);
  k.front(u,h+3.073,v+1.208,w+.692,.161,deep?0x597369:0x8f544d);
  if(deep){
    k.box(u,h+3.502,v+.336,w+.474,.662,.814,stone,lattice);
    k.box(u,h+3.841,v+.36,w+.615,.147,.913,0x53766a);
  }else{
    k.front(u,h+3.667,v+.073,.877,.868,reed,moon);
    for(const d of both)k.front(u+d*(w*.5+1.146),h+2.08,v+.09,.935,1.851,0xcabfb7,curtain);
  }
}

export function* details(k,deck,block,bays){
  for(const [i,bay] of bays.entries()){
    const {u,v,w,h}=bay;
    const x=u+w*.5-1.132;
    drain(k,bay,x);
    if([0,2,4,6,9].includes(i))stack(k,bay,u-w*.29,i%3===0);
    if([0,2,3,5,8,10].includes(i)){
      bench(k,deck,block,u-5.911,v+.889);
      if(w>19)bench(k,deck,block,u-8.162,v+.889);
    }
    if([1,4,6,7,9].includes(i)){
      k.box(u+w*.5-2.1,h+2.289,v+.134,.601,.853,.244,0x68746c);
      k.front(u+w*.5-2.1,h+2.294,v+.268,.531,.778,0xb8b6a8,curtain);
    }
    yield;
  }
  const x=5.68,z=-15.712;
  bicycle(k,deck.at,x,z,0x364449);
  block(x,deck.at(x,z),z,1.848,.55,1.169);
  yield;
}

import {tiles,stone,glint,menu,blade,fan,notice,flowers,slats,granite} from './north-changgwang-art.js';
import {octagon} from './north-changgwang-shops.js';
import {names} from './north-changgwang-letters.js';

const cream=0xe2d5be,dark=0x3d302c,edge=0x997e69;
function glass(k,lit,x,w,y,h,z,door){
  k.box(x,y+h/2,z,w,h,.119,dark);
  const front=z+.079;
  k.front(x,y+h/2,front,w-.145,h-.134,door?0x45434a:0x51474a,glint,.708);
  k.front(x,y+h*.779,front+.023,w-.051,.065,edge);
  lit.front(x,y+h*.5,front+.015,w-.126,h-.144,door?0x674941:0x906a49,glint);
  if(door){
    k.box(x,y+.131,z+.124,w-.094,.183,.074,edge);
    k.box(x-.393,y+1.119,z+.154,.029,.623,.094,0xdcb16d);
  }else{
    k.front(x-w*.348,y+h*.416,front+.012,w*.17,h*.623,0x896a53);
    k.front(x+w*.32,y+h*.416,front+.012,w*.147,h*.623,0x785c46);
  }
}

function cooler(k,block,x,y,z){
  for(const d of [-1,1])k.box(x+.287*d,y+.067,z,.095,.17,.398,0x514d4d);
  k.box(x,y+.489,z,.967,.703,.399,0xcac7bf,granite);
  k.front(x-.119,y+.483,z+.217,.647,.643,0xffffff,fan);
  k.front(x+.314,y+.312,z+.218,.169,.221,0xe2e1d8,slats);
  k.front(x+.332,y+.71,z+.214,.178,.049,0x525b64);
  block(x,y,z,.961,.41,.819);
}

function entry(k,lit,block,x,s){
  // A pair of offset frames encloses a sheltered door. The side wall
  // returns to a deeper recess on each side of the main dining room.
  const h=4.471,z=-5.079;
  k.box(x,2.114,z-.126,5.392,4.728,.277,0xffffff,tiles);
  k.front(x,2.034,z+.034,5.347,4.542,0xffffff,tiles);
  const door=x-.823*s;
  for(const m of [-1,1])glass(k,lit,door+.549*m,1.082,.106,3.388,z+.158,true);
  octagon(k,x+1.438*s,2.394,z+.117,.944,1.496,lit);
  k.box(x,.089,z+.345,5.521,.188,.866,cream,stone);
  block(x,-.389,z-.009,5.389,.439,4.991);
  for(const d of [-1,1]){
    const a=x+d*2.449;
    k.box(a,2.181,-4.335,.524,4.937,1.967,cream,stone);
    k.box(a,2.128,-3.354,.398,4.536,.094,0xcebda7,stone);
    k.front(a,2.19,-3.282,.074,4.426,0xb1a088);
    block(a,-.36,-4.289,.521,1.936,4.799);
  }
  k.box(x,h,-4.27,5.397,.393,2.129,cream,stone);
  k.box(x,4.873,-4.676,5.399,.514,2.511,0xcfc1a8,granite);
  k.front(x,4.179,-3.438,4.383,.246,0x438977);
  k.box(x,5.762,-7.211,5.361,2.303,7.32,0xcebcab,stone);
  k.front(x,6.109,-3.381,5.37,.351,0xdfd2bc,granite);
  k.box(x+2.54*s,2.278,-6.344,.163,4.546,2.409,0xffffff,tiles);
  block(x+2.54*s,-.34,-6.344,.16,2.427,4.886);
}

export function* hall(k,lit,block){
  entry(k,lit,block,-8.809,-1);
  entry(k,lit,block,10.307,1);
  yield;
  for(let i=0;i<12;i++){
    const x=.75+(i-5.5)*1.083;
    glass(k,lit,x,1.066,.116,3.627,-3.713,i===5||i===6);
  }
  k.box(.75,.052,-3.573,13.697,.173,.704,0xada08f,granite);
  k.box(.75,3.981,-3.569,13.959,.499,.904,cream);
  block(.75,-.266,-3.926,13.635,.679,4.17);
  k.front(.75,4.273,-3.132,13.991,.547,0xf9f0dd,flowers);
  k.box(.75,4.852,-3.443,14.068,.807,.738,0xe4d8c7,stone);
  k.front(.75,4.847,-3.046,3.996,.746,0xffffff,menu);
  for(let i=0;i<5;i++){
    const a=.75+(i-2)*4.833;
    k.box(a,6.128,-3.484,4.823,1.912,.618,0xd5c7b2,stone);
  }
  for(const h of [5.243,5.451,7.074])k.box(.75,h,-3.372,24.214,.094,.642,cream);
  k.box(5.842,3.537,-3.106,.337,.038,1.128,edge);
  k.box(5.842,2.866,-2.599,.327,1.483,.163,cream);
  k.front(5.842,2.878,-2.493,.301,1.429,0xffffff,blade);
  k.front(-5.818,1.902,-3.513,.622,.837,0xffffff,notice);
  for(const x of [-3.18,2.467,3.602,4.758])cooler(k,block,x,.021,-3.129);
  yield;
  names(k,lit);
}

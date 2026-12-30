// The two gaps in the room's shore wall match the two gangways.
import {side,bridges,pivot,deck,upper} from './north-jangja-berth.js';
import {bands} from './north-jangja-stone.js';
import {board,white,gold,wood,runner,curtain,notice,sign} from './north-jangja-paint.js';

export const left=-8.35,right=30.432,r=4.262;
const zinc=0xd9d7c8,tar=0x193537,teak=0xc3a071;
function windows(k,block,a,b,s){
  const z=pivot+s*r,w=b-a,x=(a+b)*.5;
  const n=Math.round(w/2.235);
  k.box(x,deck+.431,z,w,.946,.171,0x305455);
  k.box(x,deck+.928,z,w,.103,.224,zinc);
  k.box(x,deck+2.63,z,w,.61,.208,0x245658);
  k.box(x,deck+2.427,z+s*.114,w,.037,.058,0xe2d4aa,gold);
  k.box(x,deck+2.107,z,w,.042,.092,tar);
  block(x,deck-.227,z,w,.174,3.35);
  for(let j=0;j<=n;j++){
    const u=a+w*j/n;
    k.box(u,deck+1.643,z,.119,1.468,.177,tar);
    k.box(u,deck+1.638,z+s*.097,.061,1.488,.038,zinc);
    if(j%2===1){
      k.box(u,deck+1.624,z-s*.13,.313,1.427,.067,0xe4d8c5,curtain);
      k.box(u,deck+1.498,z-s*.135,.371,.087,.091,teak);
    }
    if(j<n)k.box(u+w*.5/n,deck+2.231,z,w/n-.144,.147,.027,0x637779);
  }
}

function ends(k,block){
  for(const s of side){
    const x=s<0?left:right;
    k.box(x,deck+1.456,pivot,.185,3.03,r*2,0x3d635e,wood);
    block(x,deck-.17,pivot,.218,2*r,3.36);
    for(let j=-2;j<=2;j++){
      const z=pivot+1.58*j;
      k.box(x,deck+1.58,z,.239,1.403,1.218,teak);
      k.box(x,deck+1.58,z,.268,1.273,1.071,0x2c4140);
      k.box(x,deck+1.719,z,.296,.077,1.102,tar);
    }
  }
}

export function* saloon(k,block){
  ends(k,block);
  windows(k,block,left,right,1);
  yield;
  const [a,b]=bridges;
  for(const [l,u] of [[left,a-1.3],[a+1.3,b-1.3],[b+1.3,right]])
    windows(k,block,l,u,-1);
  for(const x of bridges){
    const z=pivot-r;
    k.box(x,deck+2.695,z,2.632,.51,.257,tar);
    k.box(x,deck+2.635,z-.167,1.537,.446,.156,teak);
    // Reverse the shore-facing quad so the letters read from the pier.
    k.face([x+.716,deck+2.441,z-.25],[x-.716,deck+2.441,z-.25],
      [x-.716,deck+2.834,z-.25],[x+.716,deck+2.834,z-.25],0xffffff,notice);
    for(const s of side)k.box(x+s*1.277,deck+1.234,z,.159,2.507,.307,teak);
  }
  yield;
  const d=right-left;
  bands(k,left,right,deck+.008,pivot-r,4.4,board,0xbc956d,2*r);
  bands(k,left,right,deck+.023,pivot-1.98,2.54,runner,0xfffdfa,2.156);
  k.box((right+left)/2,upper-.327,pivot,d,.049,8.573,0xebe4cd);
  for(let i=0;i<13;i++){
    const x=-7.562+3.062*i;
    k.box(x,upper-.348,pivot,.103,.257,8.445,teak);
    for(const z of [pivot-2.153,pivot+1.826]){
      k.box(x+1.014,upper-.417,z,1.206,.151,.368,0x797767);
      k.box(x+1.014,upper-.506,z,1.146,.054,.32,0xf9f3d9,white);
      k.face([x+.441,upper-.537,z-.168],[x+1.585,upper-.537,z-.168],
        [x+1.585,upper-.537,z+.168],[x+.441,upper-.537,z+.168],0xffefd8,gold);
    }
    if(i%4===3)yield;
  }
  k.front(11.28,deck+2.519,pivot+r+.118,2.984,.772,0xffffff,sign);
}

// Short cuts, pinned curls and tied hair on the morning line.
// All faces are anonymous. Keep the head separate for the turn.
import {features} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

export const hair=0x261c1b,ink=0x352729;
export function face(k,i,skin,palm){
  k.place(0,-1.413,0,0);
  features(k,0,hair,skin,palm,.108+.004*(i%3));
  k.place(0,0,0,0);
  const bob=i%3===1;
  rings(k,[[-.074,bob?-.049:.028,0,.039,.071],
    [-.082,.075,0,.048,.096,ink],
    [-.057,.135,0,.069,.099,hair],
    [-.016,.176,0,.107,.099,hair],
    [-.019,.224,0,.082,.08,ink],
    [-.033,.252,0,.031,.046,hair]],11);
  const sign=i%2?1:-1;
  for(let j=0;j<3+(i%3);j++){
    const z=sign*(.033-.024*j);
    rod(k,[.058-.007*j,.214,z],[.092-.005*j,.16+.012*Math.sin(i*2.645+j),z-.022*sign],.016,ink);
  }
  if(bob)return;
  const h=i%3?.096:.161;
  rings(k,[[-.134,h-.048,0,.024,.035],
    [-.152,h,0,.053,.058,ink],
    [-.159,h+.046,0,.047,.057,hair],
    [-.141,h+.076,0,.028,.029,ink]],9);
  if(i%4===0)k.box(-.126,h+.033,.052,.036,.017,.011,0xb6afa6);
}

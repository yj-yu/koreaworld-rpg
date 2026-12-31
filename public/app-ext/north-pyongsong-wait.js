import {limbs} from './north-pyongsong-pose.js';

const {cos,sin}=Math;
// In order from the steps, two companions and a passenger
// checking a slip in front of the centre coach.
const marks=[[-7.106,.986,-.117],[-7.894,1.869,2.369],[-6.985,2.717,2.851],
  [-1.418,1.732,-.552]];

export function waiting(T,j,body,i,ground){
  const [x,z,angle]=marks[i-2],pose=limbs(T,j);
  const c=cos(angle),s=sin(angle);
  const y=ground(x,z);
  body.position.set(x,y,z);body.rotation.y=angle;
  for(const sign of [-1,1]){
    const shoe=j['shoe'+sign];
    const u=.127*sign,v=(i%2?.084:-.053)*sign;
    const h=ground(x+c*u+s*v,z-s*u+c*v);
    shoe.position.set(u,h-y+.077,v);
    shoe.rotation.y=.105*sign;
  }
  return t=>{
    const slow=sin(1.263*t+i);
    const left=j['hand-1'],right=j.hand1;
    const ticket=i===2||i===5;
    const look=i===2?-.565:i===5?.316:.16;
    const h=.893+.011*(i%2)+.0036*slow;
    pose.top(h,.061+.028*slow,ticket?.188+.176*slow:.084,look+sin(.853*t+i)*.29);
    left.position.set(-.262,h-.187,.089);
    right.position.set(.27,h-.18,.109);
    if(ticket){
      const y=h+.265+.094*slow,z=.371-.036*slow;
      left.position.set(-.041,y,z);
      j.ticket.position.copy(left.position);
      j.ticket.rotation.x=.31+.302*slow;
      if(i===5)right.position.set(.073,y+.019,z+.054);
    }else{
      const hand=i===4?left:right;
      hand.position.z=.041+.037*slow;
      hand.position.x*=1.21;
      j.bag.position.copy(hand.position);
      j.bag.rotation.x=slow*.063;
      if(i===3)left.position.set(-.114,h+.151+.079*slow,.324);
    }
    if(j.pack){
      j.pack.position.copy(j.jacket.position);
      j.pack.rotation.copy(j.jacket.rotation);
    }
    for(const side of [-1,1])pose.side(side);
  };
}

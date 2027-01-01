import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {roofs,hall,bays,door,mapped} from './north-insam-bays.js';
import {hip} from './north-insam-tiles.js';

export default Object.assign(draw,homes);

function draw(...args){
  if(!mapped(args[0]))return homes(...args);
  const m=mason(hall,args);
  for(const q of roofs){
    const {x,z,w,d,h}=q;
    m.block(x,-2.048,z,2*w+.021,2.223,2*d+.021,0x928977);
    m.block(x,.169,z,2*w,h-.118,2*d,0xe9dabe);
    m.block(x,h-.26,z,2*w+.273,.316,2*d+.247,0x683f30);
    m.block(x,h-.143,z,2*w+.797,.119,2*d+.836,0x422f26);
    hip(m,q);
    for(const [u,y,v,p,t,a,b]of bays(q))m.pane(u,y,v,p,t,0x484949,a,b);
    m.hit(x,z,2*w+.135,2*d+.129,h+q.rise+.364);
  }
  for(let i=-1;i<=1;i++)m.block(door.x-.975,.148,door.z+2.34*i,.128,.588,1.984,0x63352a);
  return true;
}

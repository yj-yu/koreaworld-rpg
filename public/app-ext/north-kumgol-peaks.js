import {plaster,sides,snow} from './north-kumgol-blocks.js';
import {metal} from './north-kumgol-paint.js';
import {shutter} from './north-kumgol-glass.js';

// Cross gables sit in the downhill roof plane. Meet each main
// pitch at the line of the valley, with a short lip above the bays.
function pediment(k,q,m,r,frost){
  const e=frost?.234:.195,top=e+.497*r;
  const a=6.781-.042*6.781/2.16,b=a-.497*r*6.781/2.16;
  const over=7.199;
  for(const d of sides){
    const x=m+d*r;
    k.face([x,e,over],[m,top,over],[m,top,b],[x,e,a],frost?snow:q.tin,
      frost?null:metal);
    if(!frost){
      k.face([x,e-.183,over],[m,top-.183,over],
        [m,top+.018,over],[x,e+.018,over],plaster);
    }
  }
  if(frost)return;
  k.face([m-r,.112,7.021],[m+r,.112,7.021],[m,top,7.021],null,q.stripe);
  k.front(m,.591,7.043,.54,.545,plaster);
  k.front(m,.592,7.067,.419,.393,0x775644,shutter);
  k.box(m,.063,6.91,r*2,.114,.366,plaster);
}
export function peaks(k,q,frost){
  if(q.style===3)return;
  const many=q.w>28&&(q.style===1||q.style===0);
  if(many)for(const d of sides)pediment(k,q,d*q.w*.336,3.164,frost);
  if(!many||q.w>34)pediment(k,q,0,q.style===4?3.94:2.886,frost);
}

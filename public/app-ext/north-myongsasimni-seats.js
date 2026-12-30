import {rod} from './north-moorings.js';
import {steel,grey,marble,ink,sides} from './north-myongsasimni-enamel.js';
import {lamp,poster,edge,slab} from './north-myongsasimni-finish.js';

function bench(k,block,x,h,z,a){
  k.place(x,h,z,a);
  k.box(0,.311,0,2.739,.079,.131,grey);
  for(const d of sides){
    k.box(d*1.03,.177,0,.124,.293,.15,steel);
    k.box(d*1.03,.046,0,.186,.088,.537,ink);
  }
  for(let j=0;j<4;j++){
    const t=(j-1.5)*.701,col=j===0?0x4a83b4:0x728797;
    k.box(t,.431,0,.634,.116,.495,col);
    k.box(t,.402,.253,.636,.04,.032,steel);
    rod(k,[t,.382,-.213],[t,.893,-.284],.037,grey);
    for(let i=0;i<4;i++){
      k.box(t,.524+.098*i,-.202-i*.021,.616,.088,.066,col);
    }
    rod(k,[t-.33,.405,.128],[t-.33,.601,.128],.018,steel);
    rod(k,[t-.33,.598,.149],[t-.33,.621,-.219],.02,ink);
  }
  block(x,h,z,2.865,.614,.94,a);
}
export function* seats(k,block){
  for(const d of sides){
    for(const z of [-3.463,2.491]){
      bench(k,block,d*7.529,.163,z,d*90);
      yield;
    }
    bench(k,block,16.173*d,4.193,-5.983,d*90);
    // Uprights at the base of each stair wall follow the rise.
    k.place(0,0,0,0);
    for(let i=0;i<15;i++){
      const h=Math.min(3.908,.322+i*.288);
      k.box(8.422*d,h*.5,-.66*i+7.461,.081,h,.039,grey);
    }
    for(let i=0;i<6;i++){
      k.box(8.401*d,1.967,-2.516-i*1.348,.071,3.584,1.313,
        i%2?0xd0c6b3:marble,slab);
    }
    k.box(8.374*d,3.724,-6.068,.127,.163,8.427,0x916d49);
    k.box(8.326*d,.383,-5.148,.166,.376,9.915,0x746654);
    k.place(8.284*d,2.41,-6.317,90*d);
    k.box(0,0,0,3.379,1.621,.087,ink);
    k.front(0,0,.052,3.221,1.439,0xffffff,poster);
    k.box(0,.869,.063,3.21,.089,.117,steel);
    k.front(0,.862,.129,3.113,.031,0xfff6dd,lamp);
    yield;
  }
  k.place(0,0,0,0);
  for(const d of sides){
    for(let j=0;j<10;j++){
      const z=j*2.139-10.186,u=d*3.218;
      k.face([u-.151,.169,z],[u+.151,.169,z],[u+.151,.169,z-2.133],
        [u-.151,.169,z-2.133],0xf0d496,edge);
    }
    k.box(d*3.222,.169,11.265,.303,.012,2.954,0xe9c575);
    k.box(d*2.366,.169,11.447,1.773,.012,.298,0xe2c46b);
  }
}

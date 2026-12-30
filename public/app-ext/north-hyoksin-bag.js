import {rod} from './north-moorings.js';
const oxblood=0x982230,cloth=0xc12636;
export function satchel(k,part,i){
  part('bag');
  const hue=i%3===1?0xab2431:cloth;
  k.box(0,.036,0,.264,.071,.428,oxblood);
  k.box(0,.137,0,.261,.179,.437,hue);
  k.box(.006,.226,0,.246,.043,.426,hue);
  k.box(0,.247,0,.013,.011,.402,0x613638);
  if(i%3)rod(k,[.012,.261,-.194],[.036,.287,.116],.033,0xece2cc);
  for(const s of [-1,1]){
    const a=.105*s,b=.121;
    k.box(.133*s,.123,0,.023,.121,.267,oxblood);
    rod(k,[a,.178,-b],[a,.303,-.072],.019,0xb14a44);
    rod(k,[a,.178,b],[a,.303,.072],.019,0xb14a44);
    rod(k,[a,.303,-.072],[a,.303,.072],.018,0x803033);
  }
  k.box(.151,.163,.084,.008,.026,.047,0xf5d4a8);
}

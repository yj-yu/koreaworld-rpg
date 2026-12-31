import {rod} from './north-moorings.js';
const red=0xb73525,rim=0xceccb7,dark=0x393231;

export function* flask(k,x,y,z){
  k.place(x,y,z,0);
  k.barrel(0,0,[[0,.083,dark],[.032,.088,red],[.084,.089,rim],
    [.095,.089,red],[.311,.088,rim],[.322,.09,red],[.366,.089,red],
    [.396,.055,dark],[.423,.055,rim],[.429,.06,rim],[.466,.061]],16);
  for(const h of [.172,.311])rod(k,[.074,h,0],[.132,h,0],.012,dark);
  rod(k,[.132,.158,0],[.132,.325,0],.014,dark);
  yield;
  const a=-.052,b=.241;
  k.barrel(a,b,[[0,.039,0xdcdac7],[.084,.045,0x294551],
    [.091,.046,rim],[.092,.043,rim],[.016,.033]],14);
  for(const h of [.023,.072])rod(k,[a+.04,h,b],[a+.076,h,b],.007,0x294551);
  rod(k,[a+.076,.021,b],[a+.076,.075,b],.007,0x294551);
  const cloth=0xd0d0c5;
  k.box(.09,.011,.351,.163,.015,.214,cloth);
  for(let i=0;i<8;i++){
    const p=(j,h)=>[.007+.021*j,h,.475+(j%2)*.021+h*.067];
    for(const [u,v,c]of [[.017,-.153,cloth],[-.153,-.17,0x457270],[-.17,-.193,cloth]]){
      k.face(p(i,u),p(i+1,u),p(i+1,v),p(i,v),c,null,.87);
    }
  }
  k.place(0,0,0,0);yield;
}

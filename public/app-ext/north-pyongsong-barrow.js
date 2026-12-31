import {rod} from './north-moorings.js';
import {lathe} from './north-pyongsong-tyres.js';
import {parcels} from './north-pyongsong-parcels.js';
const steel=0x606456,iron=0x414242,wood=0x906d4b;
const {PI,cos,sin}=Math;
export const radius=.281,track=.492;

function rim(k){
  lathe(k,[[-.065,.112,iron],[-.048,.119,steel],[-.058,.166,0x2d3030],
    [-.062,.256,0x363331],[-.044,radius,0x222222],[.043,radius,0x372f2c],
    [.063,.236,0x262527],[.057,.173,steel],[.068,.154,0x887d67],
    [.038,.112,steel],[.042,.071,iron],[.096,.056,steel],[.096,0]],16);
  for(let i=0;i<6;i++){
    const t=i*PI/3;
    lathe(k,[[.035,.017,iron],[.06,.016,steel],[.06,0]],5,.092*cos(t),.092*sin(t));
  }
}
export function* barrow(k,add){
  add('bed');
  k.box(0,0,0,.131,.101,1.115,iron);
  for(let i=-3;i<=3;i++)k.box(.011,.124,i*.112,1.415,.046,.105,i%2?wood:0x82603c);
  for(const s of [-1,1]){
    const v=s*.368;
    k.box(0,.261,v,1.473,.204,.035,0x967658);
    k.box(0,.343,v,1.492,.041,.055,steel);
    k.box(0,.09,v,1.387,.049,.051,steel);
    for(const u of [-.694,-.127,.648]){
      k.box(u,.236,v,.046,.246,.074,steel);
      k.box(u,.267,v+s*.04,.018,.018,.017,iron);
    }
    rod(k,[.128,.084,v],[1.308,.574,s*.297],.025,steel);
    rod(k,[.625,.292,v],[.643,.077,v],.022,steel);
    rod(k,[-.307,.097,v],[-.899,.825,s*.289],.024,steel);
    yield;
  }
  for(const [x,y]of [[1.308,.574],[-.899,.825]]){
    k.box(x,y,0,.048,.042,.635,iron);
    for(const s of [-1,1])k.box(x,y,s*.219,.053,.052,.179,0x593b28);
  }
  k.place(0,.112,0,0);yield* parcels(k);k.place(0,0,0,0);
  for(const s of [-1,1]){add('wheel'+s);rim(k);yield;}
}

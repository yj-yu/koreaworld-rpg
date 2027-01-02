import {door,windows,white,blue,cornice as e} from './north-chonsam-rows.js';
import {lintel,curtains,timber,rock,brick} from './north-chonsam-ink.js';

const plaster=[0xe4d6bb,white,0x96c4c6,0xefdfbf,0xe9e0d4];
const ochre=0x9b6853;
export function* walls(k,s,i){
  const {front,box}=k,col=plaster[i%plaster.length],trim=i===2?0x337a98:white;
  for(const [x,z,w]of [[s*2.785,4.46,8.67],[-s*4.335,2.91,5.57]]){
    front(x,1.465,z+.012,w,e-.308,col,brick);
    front(x,-.221,z+.078,w+.134,.681,0xc1b9ac,rock);
    box(x,.231,z+.057,w,.042,.111,ochre);
    for(const side of [-1,1]){
      box(x+side*(w*.5-.173),1.441,z+.044,.145,2.596,.117,white);
      box(x+side*(w*.5-.261),1.452,z+.111,.034,2.518,.032,ochre);
    }
  }
  for(const [j,[x,z]]of windows(s).entries()){
    const h=1.568;
    front(x,h,z+.086,1.584,1.731,trim,lintel);
    if((i+j)%3===0)front(x-.382,h-.158,z+.058,.677,1.237,0xd6eee0,curtains);
    for(const a of [-1,1])box(x+.753*a,h,z+.077,.082,1.825,.137,trim);
    box(x,.687,z+.095,1.72,.096,.242,white);
    box(x,2.432,z+.049,1.738,.146,.219,trim);
    box(x,2.531,z+.131,1.866,.084,.219,ochre);
  }
  yield;
  const x=door(s),frame=i%2?0x315a64:0xb09979;
  for(const a of [-1,1]){
    box(x+a*.693,1.147,3.079,.101,2.211,.158,trim);
    const u=x+a*.331;
    box(u,1.142,3.042,.639,2.114,.098,frame,timber);
    front(u,1.543,3.106,.524,1.046,0x334445);
    box(u,.515,3.111,.502,.702,.038,frame,timber);
    box(x+a*.103,.921,3.162,.034,.242,.067,0xd8b576);
  }
  box(x,2.338,3.058,1.532,.214,.219,trim);
  box(x,2.546,3.241,2.046,.111,1.043,blue);
  box(x,2.636,3.242,2.255,.071,1.153,white);
  for(const a of [-1,1])box(x+a*.821,2.422,3.303,.121,.228,.651,0x78614c);
  for(const side of [-1,1]){
    const a=7.13*side;
    for(const t of [-1,1])box(a+side*.063,1.51,-1.366+t*.708,.145,1.514,.082,trim);
    for(const y of [.829,1.86,2.2])box(a+side*.074,y,-1.366,.151,.079,1.573,trim);
  }
  for(const [x,z,w]of [[s*2.785,4.67,8.672],[-s*4.384,3.06,5.68]]){
    box(x,e-.194,z,w,.123,.873,0x66513b,timber);
    box(x,e-.137,z+.436,w+.124,.103,.116,blue);
  }
}

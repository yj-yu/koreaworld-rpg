import {sides,ink,cream,iron,town,station,lamp} from './north-chongjin-yard-paint.js';
import {rod} from './north-moorings.js';

const metal=0x386360,pale=0xc8c7bd;
function nameboard(k,block,x,z,h){
  k.place(x,h,z,0);
  for(const d of sides){
    const u=d*1.742;
    k.box(u,.199,0,.241,.4,.244,pale);
    k.box(u,1.294,0,.122,2.532,.13,metal);
    k.box(u,2.592,0,.176,.075,.172,0x609080);
    k.box(u,.416,0,.171,.051,.167,iron);
  }
  k.box(0,1.824,0,3.569,1.136,.199,ink);
  k.box(0,1.264,0,3.729,.082,.276,metal);
  k.box(0,2.416,0,3.736,.112,.327,metal);
  k.box(0,2.473,0,3.818,.04,.391,pale);
  for(const d of sides){
    k.place(x,h,z,d>0?0:180);
    k.front(0,1.942,.113,3.303,.709,0xffffff,town);
    k.front(0,1.453,.113,3.3,.222,0xffffff,station);
    k.box(0,2.361,.134,3.457,.066,.068,cream);
  }
  block(x,h,z,3.761,.31,2.631);
}
function twin(k,block,x,z,h){
  k.place(x,h,z,0);
  k.barrel(0,0,[[-.1,.187,iron],[.281,.187,metal],[.461,.124,ink],
    [1.365,.112,metal],[1.45,.131,pale],[1.545,.082,metal],
    [5.418,.064,iron],[5.655,.086]],10);
  k.box(0,5.343,0,.182,.117,.392,metal);
  for(const d of sides){
    rod(k,[0,5.377,d*.117],[0,5.761,d*1.059],.047,metal);
    rod(k,[0,5.794,d*.979],[0,5.791,d*1.467],.062,iron);
    k.box(0,5.713,d*1.421,.448,.15,.782,metal);
    k.box(0,5.603,d*1.421,.371,.102,.684,0xffeebb,lamp);
    k.box(0,5.811,d*1.421,.343,.079,.593,0x548384);
  }
  block(x,h,z,.347,.346,5.674);
}
export function* boards(k,tracks,block){
  for(const [i,profile] of tracks.entries()){
    for(const d of sides){
      const x=i?d*73.3:d*49.535,[a,b,h]=profile(x);
      nameboard(k,block,x,i?(a+b)*.5:b-1.66,h);
      yield;
    }
    for(let j=-4;j<=4;j++){
      if(!i&&!j)continue;
      const x=j*30,[a,b,h]=profile(x);
      twin(k,block,x,i?(a+b)*.5:b-2.044,h);
      yield;
    }
  }
}

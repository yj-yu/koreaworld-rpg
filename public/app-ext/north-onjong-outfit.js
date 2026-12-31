import {frame} from './north-kimchaek-kit.js';
import {sides} from './north-onjong-plots.js';
import {rings} from './north-arm-poses.js';
import {heels} from './north-pedestrian.js';
import {beater,gong,janggu} from './north-onjong-drum.js';
import {white,sun,scarlet,blue,blossom,tones,bouquet,coat,headdress} from './north-onjong-dress.js';

function skirt(k){
  const n=32;
  const layers=[[.091,.357,.306,0x368f7b],[.124,.371,.321,0xd9ecce],
    [.148,.359,.318,0x8dc2b3],[.173,.351,.309,0x2f8278],
    [.57,.306,.256,0x53b398],[1.133,.19,.161,0x6bbca3]];
  const p=(i,j)=>{
    const [y,w,d]=layers[j],a=i*2*Math.PI/n;
    const r=1-.091*(i%2)+.041*Math.cos(3*a+.4*y);
    return [w*r*Math.cos(a),y+.004*Math.sin(2*a),d*r*Math.sin(a)];
  };
  for(let i=0;i<n;i++)for(let j=1;j<layers.length;j++){
    k.face(p(i,j-1),p(i+1,j-1),p(i+1,j),p(i,j),layers[j][3],null,.89);
  }
}

function feet(k,add,s,host){
  add('foot'+s);
  heels(frame(k,[0,-.107,0],90),[0,0,0]);
  if(host)return;
  add('hip'+s);
  rings(k,[[0,-.441,0,.076,.085],[0,-.228,0,.098,.112,white],
    [0,-.084,.003,.121,.131,0xf1ecdf],[0,.05,0,.094,.116,white]],8);
  add('calf'+s);
  rings(k,[[0,-.392,0,.056,.055],[0,-.342,0,.058,.063,sun],
    [0,-.322,0,.059,.062,scarlet],[0,-.287,0,.067,.056,blue],
    [0,-.244,0,.092,.088,white],[0,-.164,0,.096,.103,white],
    [0,.015,0,.079,.081,0xecedda]],8);
}

function hands(k,add,s,i){
  const tone=tones[i],host=i===2,linen=host?blossom:white;
  add('arm'+s);
  rings(k,[[0,-.319,0,.079,.084],[0,-.169,0,.092,.094,linen],
    [0,-.033,0,.098,.097,linen],[0,.052,0,.069,.064,linen]],8);
  add('cuff'+s);
  rings(k,[[0,-.294,0,.051,.05],[0,-.256,0,.048,.056,tone],
    [0,-.243,0,.076,.077,white],[0,-.194,0,.081,.079,host?0xe07e92:scarlet],
    [0,-.151,0,.08,.081,host?0xe68aa0:sun],[0,-.104,0,.084,.086,host?blossom:blue],
    [0,.021,0,.08,.079,linen]],8);
  add('hand'+s);
  rings(k,[[0,-.047,0,.023,.032],[0,-.032,0,.04,.061,tone],
    [0,.016,0,.045,.059,tone],[0,.048,0,.028,.048,tone]],7);
  k.box(-s*.044,.01,.022,.033,.043,.06,tone);
  if(host){
    if(s<0)bouquet(k);
    else for(let j=0;j<4;j++)k.box(.018*j-.027,.065,.006,.016,.087-.009*(j%2),.033,tone);
  }else if(i===1&&s<0)gong(k);
  else beater(k,i===0&&s<0);
}

export function* people(k,add,i){
  if(i===2){add('silk');skirt(k);}
  for(const s of sides){feet(k,add,s,i===2);yield;}
  add('chest');
  coat(k,i);
  if(!i)yield* janggu(k);
  add('head');
  headdress(k,i);
  yield;
  for(const s of sides){hands(k,add,s,i);yield;}
}

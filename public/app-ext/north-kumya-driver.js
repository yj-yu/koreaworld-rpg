import {features,heels} from './north-pedestrian.js';
import {thigh,shin,elbow,wrist} from './north-gaepung-handler.js';
import {rings} from './north-arm-poses.js';
import {line,bean} from './north-oxen.js';
import {rod} from './north-moorings.js';

const skin=0xc08459,tan=0xa46247,hair=0x292022;
const shirt=0x383e57,hem=0x2a2d3f,seam=0x515772;
const trouser=0x484741,shadow=0x383630,leather=0x573f31;
const sides=[-1,1];
function collar(k){
  rings(k,[[0,.788,0,.108,.164],[.007,.868,0,.134,.189,trouser],
    [0,.91,0,.146,.179,shadow],[0,.963,0,.147,.181,leather],
    [-.006,.964,0,.162,.202,hem],[-.001,1.012,0,.163,.197,shirt],
    [-.008,1.104,0,.135,.176,shirt],[-.024,1.257,0,.144,.199,shirt],
    [-.036,1.358,0,.121,.221,shirt],[-.054,1.408,0,.088,.135,seam],
    [-.054,1.429,0,.07,.075,hem],[-.071,1.498,0,.063,.062,skin]],11);
  for(const s of sides){
    k.face([-.075,1.434,.094*s],[-.148,1.401,.121*s],[-.177,1.335,.059*s],
      [-.147,1.396,.011*s],seam);
  }
  k.face([-.166,1.322,.104],[-.17,1.321,.035],[-.174,1.22,.042],[-.148,1.217,.111],hem);
  rod(k,[-.167,1.297,.115],[-.174,1.295,.039],.004,seam);
  k.box(-.146,.933,0,.018,.031,.061,0xbca477);
  for(let j=0;j<4;j++){
    k.box(-.148-.021*(j>1),1.074+j*.074,0,.015,.013,.014,0xb5b7ac);
  }
  k.place(-.058,.019,0,180);
  features(k,0,hair,skin,tan);
  rings(k,[[0,1.531,0,.081,.083],[0,1.594,0,.105,.092,hair],
    [.005,1.641,.005,.097,.082,0x30272a],
    [.008,1.669,.013,.069,.051,hair]],9);
  k.place(0,0,0,0);
}
function grip(k,s){
  bean(k,0,-.013,0,.048,.053,.036,skin);
  bean(k,-.011,-.024,-.023*s,.031,.025,.027,tan);
  for(let i=0;i<4;i++){
    const x=-.029+i*.017;
    rod(k,[x,-.03,s*.02],[x,-.058,-.01*s],.008,skin);
  }
  if(s>0)return;
  const strand=[];
  for(let j=0;j<=24;j++){
    const a=2*Math.PI*j/11;
    strand.push([.088*Math.sin(a),-.138+.109*Math.cos(a),.002*j]);
  }
  line(k,strand,.006,0xac8756);
}
export function* driver(k,part){
  part('jacket');collar(k);yield;
  for(const s of sides){
    part('hip'+s);
    rings(k,[[0,-thigh-.029,0,.065,.069],[0,-.364,0,.074,.082,shadow],
      [0,-.197,0,.085,.091,trouser],[0,-.056,0,.099,.085,trouser],
      [0,.054,0,.092,.079,trouser]]);
    part('calf'+s);
    rings(k,[[0,-shin-.024,0,.042,.049],[0,-.317,0,.049,.042,tan],
      [0,-.153,0,.064,.055,skin],[0,-.149,0,.078,.063,shadow],
      [0,-.091,0,.083,.067,0x55534d],[0,-.064,0,.067,.071,shadow],
      [0,.028,0,.069,.073,trouser]]);
    part('shoe'+s);
    k.place(.007,-.001,0,180);heels(k,[0,0,0]);k.place(0,0,0,0);
    part('arm'+s);
    rings(k,[[0,-elbow-.033,0,.036,.034],[0,-elbow+.061,0,.054,.053,tan],
      [0,-.157,0,.058,.052,skin],[0,-.153,0,.077,.068,hem],
      [0,-.133,0,.075,.071,seam],[0,-.04,0,.076,.077,shirt],
      [0,.029,0,.059,.066,shirt],[0,.064,0,.041,.039,shirt]]);
    part('sleeve'+s);
    rings(k,[[0,-wrist-.024,0,.025,.027],[0,-.184,0,.033,.038,skin],
      [0,-.105,0,.047,.046,skin],[0,.032,0,.043,.046,tan]]);
    part('hand'+s);grip(k,s);yield;
  }
  for(let j=0;j<7;j++){
    part('rein'+j);
    rod(k,[0,0,0],[1,0,0],.006,0xae885a);
  }
}

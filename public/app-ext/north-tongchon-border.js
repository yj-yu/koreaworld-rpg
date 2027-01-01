import {rod} from './north-moorings.js';
import {source} from './north-kimchaek-kit.js';

const wall=0x8ebaae,lime=0xded8c9,rock=0x898577;
function trough(k,a,b,floor,block){
  const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5;
  const u=b[0]-a[0],v=b[1]-a[1],length=Math.hypot(u,v);
  const angle=Math.atan2(v,u)*180/Math.PI,h=floor(x,z);
  k.place(x,h,z,angle);
  k.box(0,.043,0,length,.203,.762,rock);
  k.box(0,.214,0,length,.184,.512,0x685648);
  for(const d of [-1,1]){
    k.box(0,.185,d*.321,length+.062,.361,.162,wall);
    for(let j=0;j<2;j++){
      const x=(j-.5)*length*.5;
      k.box(x,.38,d*.32,length*.5-.012,.056,.184,lime);
    }
    for(const end of [-1,1]){
      k.box(end*length*.493,.323,d*.301,.154,.693,.201,0xcdc2ab);
      k.box(end*length*.493,.707,d*.302,.169,.095,.223,lime);
    }
  }
  block(x,h,z,length,.777,.723,angle);
  const point=t=>[(t-.5)*length*.961,.691-t*(1-t)*.849,.303];
  for(let j=0;j<11;j++)rod(k,point(j/11),point((j+1)/11),.024,rock);
  const shade=[0x733e2f,0x40512b,0x8c8c48,0x516633,0x6d663a],r=source(Math.round(22031+117*x));
  for(let j=0;j<18;j++){
    const x=(r()-.5)*length*.946,y=.355+r()*.051,z=r()*.353-.168;
    const col=shade[Math.floor(r()*5)];
    k.face([x-.052,y-.065,z],[x+.04,y-.065,z],[x+.072,y+.062,z+.051],
      [x-.069,y+.073,z-.037],col,null,.49);
    k.face([x,y-.061,z-.049],[x,y-.061,z+.039],[x+.093,y+.087,z+.036],
      [x-.041,y+.071,z-.052],col,null,.69);
  }
}
export function* planters(k,floor,block){
  const ends=[[-12.757,-7.096],[-12.851,-4.624],[-13.038,-2.388],[-13.103,.036],
    [-12.896,2.262],[-12.471,4.027],[-11.783,5.674]];
  for(const swap of [false,true]){
    const list=swap?ends.map(([u,v])=>[-v,-u]).reverse():ends;
    for(let i=1;i<list.length;i++){
      trough(k,list[i-1],list[i],floor,block);
      yield;
    }
  }
  k.place(0,0,0,0);
}

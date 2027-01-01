import {entrance,bank} from './north-kumya-yard.js';
import {roof} from './north-kumya-roof.js';

const white=0xf2e9d7,stone=0x827e76,glass=0x4b626b;
const yellow=[0xe2b777,0xe0af69,0xe7c692];
const pink=[0xdea79d,0xe1af99,0xcea38b,0xdc9583];

function window(m,x,y,z,d,w=1.46){
  const l=x-d*(w/2+.13),r=2*x-l,b=y-.118,t=y+1.491,v=z+d*.063;
  m.face([[l,b,v],[r,b,v],[r,t,v],[l,t,v]],white);
  m.pane(x,y,z+d*.134,w,1.361,glass,d,0);
}
export function home(m,x,h,w,d,n,i,free){
  const low=n===1,coat=low?yellow[i%3]:pink[i%4];
  const walls=low?3.011:n*2.822+.227,top=h+walls,front=d/2;
  const rise=Math.min(d*.229,2.018);
  const ridge=free?w+.82:w+.073;
  m.block(x,h-.027,0,w-.035,walls-.05,d,coat);
  m.block(x,h-2.36,0,w-.014,2.425,d+.168,stone);
  roof(m,x,0,ridge,d+.91,top,rise,low?coat:white,false,low?0xae5840:0xc65843);
  const pos=x+(i%2?1:-1)*w*.344;
  m.block(pos,top-.248,-.752,.442,rise+.741,.453,0xb28d77);
  m.block(pos,top+rise+.366,-.752,.546,.153,.559,0x705850);
  const edge=front+.04;
  for(let j=0;j<n;j++){
    const y=h+.834+j*2.822;
    for(const s of [-1,1]){
      for(const q of [.206,.386])window(m,x+w*s*q,y,front,1,w<13?1.321:1.69);
      window(m,x+w*.272*s,y+.069,-front,-1);
    }
  }
  m.rail(x,top-.298,edge,w-.08,.154,.284,white);
  const a=low?1.838:1.692,t=low?h+2.627:top-.385;
  const accent=low?coat:0xc66c58,door=low?(i%2?0x665445:0x3b6665):0x664946;
  if(!low)m.block(x,h-1,front+.321,a*2,t-h+1,.756,accent);
  const z=low?front:front+.699;
  m.block(x,h+.018,z,1.271,2.16,.202,door);
  for(let j=1;j<n;j++)window(m,x,h+2.66*j+.55,z,1,1.742);
  for(const s of [-1,1])m.block(x+s*(a-.161),h-.37,front+1.131,.247,t-h+.347,.277,white);
  roof(m,x,front+.249,2.981,a*2+.417,t,1.217,low?coat:white,true);
  m.hit(x,0,w,d+.163,top+rise);
  m.hit(x,front+.701,a*2,1.364,t+1.217);
  entrance(m,x,h,front,w,low,bank(i));
}

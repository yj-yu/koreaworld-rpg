// Count the mat sections from each end so every row has full
// overhangs even where it stops short of the southern buildings.
import {thatch,ends,cloth,log} from './north-insam-paint.js';
import {pole,gap} from './north-insam-beds.js';
import {rail,truss} from './north-insam-frame.js';

const tints=[0xb49973,0xffe9c6,0xddc6a2,0xd9b891,0xfff4ce];
function canopy(k,read,i,a,b,v,close){
  const top=x=>read(x,v)+pole(x,i);
  const from=top(a),to=top(b),near=v+1.156,back=v-1.192;
  const roll=gap(i,a,b),z=roll?v-.53:near;
  const d=roll?-.39:.191;
  const P=[a,from+d,z],Q=[b,to+d,z],R=[b,to-.614,back],S=[a,from-.614,back];
  const tone=tints[(i*3+Math.floor(a)+512)%5];
  k.face(P,Q,R,S,tone,thatch,.89);
  const below=([x,y,z],e)=>[x,y-e,z];
  k.face(below(P,.438),below(Q,.438),Q,P,0xc49853,ends,.44);
  k.face(below(R,.348),below(S,.348),S,R,0x815e39,ends,.66);
  if(close||roll){
    k.face(below(P,.082),below(Q,.082),below(R,.082),below(S,.082),0xacbac8,cloth,.79);
    rail(k,below(P,.117),below(Q,.117),.049,0xf5dbb1);
    if(roll){
      k.box((a+b)*.5,(from+to)*.5-.355,z-.146,b-a,.18,.31,0xc39960,thatch);
    }
  }
}

export function roof(k,read,q){
  const {i,v,lo,hi}=q,w=hi-lo;
  const n=Math.ceil(w/3.7);
  for(let j=0;j<=n;j++){
    const x=lo+w*j/n;
    const close=x<10&&(i===18||i===19||i===0||i===35);
    truss(k,read,i,x,v,close);
    if(j===n)continue;
    const a=j===0?x-.235:x,b=j===n-1?hi+.224:x+w/n;
    canopy(k,read,i,a,b,v,close);
    if(close&&i!==18)rail(k,[a,read(a,v)+1.253,v-.34],
      [b,read(b,v)+1.253,v-.34],.045,0xd1ba8a,log);
  }
}

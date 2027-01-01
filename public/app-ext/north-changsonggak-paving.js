import {end,rise} from './north-changsonggak-steps.js';
import {step} from './north-changsonggak-hall.js';

const tones=[0xb8b0a0,0xbab2a2,0xb9b2a5,0xbcb5a7,0xb9b3a8];
const stop=65.071,rows=35,pitch=(stop-end)/rows;
const mix=(a,b,t)=>a+t*(b-a);
function left(v){
  if(v>47)return mix(5.577,6.8,(v-47)/(stop-47));
  if(v>31)return mix(.575,5.577,(v-31)/16);
  return mix(-2.941,.575,(v-end)/(31-end));
}
function width(v){
  return mix(5.882,4.671,Math.min(1,(v-end)/13));
}

// Follow the gentle fall to the west. Feather the last two courses
// into the lowest step so there is no extra riser at its corner.
export function* paving(k,land,paths){
  function level(u,v){
    const h=land(u,v)+.041;
    return v>=end+2*pitch?h:mix(step-7*rise,h,(v-end)/(2*pitch));
  }
  paths.push((u,v)=>{
    if(v<end||v>stop||u<left(v)||u>left(v)+width(v))return;
    return level(u,v);
  });
  function pt(f,v){
    const u=left(v)+f*width(v);
    return [u,level(u,v),v];
  }
  for(let i=0;i<rows;i++){
    const v=end+i*pitch,z=v+pitch-.016;
    for(let j=0;j<3;j++){
      const l=j/3+.002,r=(j+1)/3-.002;
      const a=pt(l,v),b=pt(r,v),c=pt(r,z),d=pt(l,z);
      const shade=tones[(i*i+j*17+3*i)%5];
      k.face(a,d,c,b,shade);
      if(i<3){
        for(const [p,q]of [[a,d],[d,c],[c,b]]){
          k.face(p,[p[0],p[1]-.311,p[2]],[q[0],q[1]-.311,q[2]],q,0x877e70);
        }
      }
    }
    for(const [u,w]of [[-.063,-.006],[1.006,1.063]]){
      k.face(pt(u,v),pt(u,z),pt(w,z),pt(w,v),i%3?0x868379:0x928e82);
    }
    if(i%8===6)yield;
  }
}

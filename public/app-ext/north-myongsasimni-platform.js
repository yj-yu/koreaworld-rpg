import {sides,ink,trim,grey} from './north-myongsasimni-enamel.js';
import {slab,edge,band} from './north-myongsasimni-finish.js';
import {lobby} from './north-myongsasimni-flights.js';

// These strips lie between the five track centrelines in the
// railway tiles. Leave the tracks and junctions at their own level.
const strips=[[-17.886,-8.314],[-37.74,-31.29],[-64.441,-53.227]];
const limit=152.921;
function surface(k,x,v,u,z,y,col,art){
  k.face([x,y,z],[u,y,z],[u,y,v],[x,y,v],col,art);
}
function stop(k,block,x,z){
  k.place(x,lobby,z,0);
  for(const d of sides){
    k.box(d*1.834,1.168,0,.092,2.337,.111,ink);
    k.box(d*1.834,.118,0,.233,.261,.259,grey);
    k.box(0,1.657,d*.154,4.217,1.071,.126,trim);
  }
  for(const d of sides){
    k.place(x,lobby,z,d>0?0:180);
    k.front(0,1.668,.223,4.161,1.008,0xffffff,band);
  }
  block(x,lobby,z,4.204,.443,2.24);
}
function ramp(k,x,v,w,z,d){
  const y=lobby-.062;
  k.face([x,y,z],[x+w,y,z],[x+w,lobby,v],[x,lobby,v],trim);
  k.face([x,-.141,z],[x+w,-.141,z],[x+w,y,z],[x,y,z],grey);
  surface(k,x,v-d*.136,x+w,v,lobby+.009,trim);
  surface(k,x,v-d*.737,x+w,v-d*.38,lobby+.01,0xe9cc7c,edge);
}
function rampEnd(k,p,a,b,d){
  const q=p+d*.381,end=lobby-.124;
  k.face([p,lobby,a],[p,lobby,b],[q,end,b],[q,end,a],trim);
  k.face([q,-.161,a],[q,-.161,b],[q,end,b],[q,end,a],grey);
  for(const z of [a,b])k.face([p,-.151,z],[p,lobby,z],[q,end,z],[q,-.151,z],grey);
}
export function* platform(k,block,steps){
  k.place(0,0,0,0);
  const spans=38,w=2*limit/spans;
  for(const [j,[a,b]]of strips.entries()){
    for(let i=0;i<spans;i++){
      const x=i*w-limit,u=x+w;
      const v=j?b:Math.abs(x+w*.5)<19?-13.47:b;
      surface(k,x,a,u,v,lobby,i%4?0xc4c4bb:0xc6c5bd,slab);
      ramp(k,x,a,w,a-.281,-1);
      if(j)ramp(k,x,b,w,b+.281,1);
      if(i===0||i===spans-1){
        const p=i?u:x;
        rampEnd(k,p,a,b,i?1:-1);
      }
      if(i%7===0)yield;
    }
    if(!j){
      for(const d of sides){
        const x=d*91.862;
        k.box(x,.02,-8.077,121.93,.167,.506,grey);
      }
    }
  }
  for(const d of sides){
    stop(k,block,d*61.643,-12.114);
    stop(k,block,d*79.983,-34.484);
    stop(k,block,d*80.113,-57.791);
    yield;
  }
  k.place(0,0,0,0);
  steps.push((u,v)=>{
    const x=Math.abs(u);
    if(x>limit+.381)return;
    for(const [a,b]of strips){
      if(x>limit){
        if(v>=a&&v<=b)return lobby-.326*(x-limit);
        continue;
      }
      if(v>=a&&v<=b)return lobby;
      if(v>a-.281&&v<a)return lobby+.221*(v-a);
      if(v>b&&v<b+.281)return lobby-.221*(v-b);
    }
  });
}

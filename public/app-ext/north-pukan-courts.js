import standard from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {match,court} from './north-pukan-plots.js';
import {openings} from './north-pukan-bays.js';
import {hipped} from './north-pukan-hipped.js';

const granite=0x8e8677,beam=0x63422f;
const lime=[0xe8decb,0xe6dccf,0xe2d4c4,0xf2e8d9];
const clay=[0x43454a,0x474341,0x4c5357,0x373d42,0x444a4b];

export default Object.assign(draw,standard);
function draw(...args){
  const q=match(args[0]);
  if(!q)return standard(...args);
  const m=mason(q,args),{block,hit}=m;
  const base=Math.min(-.67,args[4]-q.y-.198);
  const wall=lime[q.id%lime.length],tiles=clay[q.id%clay.length];
  for(const room of q.rooms){
    const {l,r,b,f,t}=room,z=(b+f)/2;
    const plaster=q.id%3===0?0x935c4d:0xb9835c;
    function volume(a,d){
      const x=(a+d)/2,w=d-a;
      block(x,base,z,w,t+.042-base,f-b,wall);
      block(x,base-.01,z,w+.085,.334-base,f-b+.088,granite);
      block(x,.308,z,w+.025,.861,f-b+.025,plaster);
      hit(x,z,w+.085,f-b+.088,t+1.16);
    }
    openings(q,room,({x,z,a,d},p,w,low,h,style)=>{
      const u=x+a*p-.032*d,v=z+d*p+.032*a;
      const tint=style==='screen'?0xbfb293:style==='vent'?0x4d4845:0x647073;
      if(style==='door'){
        block(u,low,v,a?w:.084,h,a?.084:w,0x3d5c58);
      }else m.pane(u,low,v,w,h,tint,a,d);
    });
    if(q===court&&room===q.rooms[3]){
      volume(l,-1.17);
      volume(1.17,r);
      block(0,2.342,z,2.35,t-2.29,f-b,beam);
      hit(0,z,2.34,f-b,t+1,2.342);
    }else volume(l,r);
    hipped(m,room,tiles);
  }
  return true;
}

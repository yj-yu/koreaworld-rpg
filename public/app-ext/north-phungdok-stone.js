import {path} from './north-phungdok-clay.js';
import {stone} from './north-phungdok-paint.js';

const cream=0xeadfcb;
// Split at one tread per 17 cm. Step zero starts at the terrace.
export function flight(k,x,z,h,u,f,w,read,banks,block,lane){
  let count=3;
  const foot=n=>z+f+.358*n;
  for(let i=0;i<4;i++)count=Math.ceil((h-read(x+u,foot(count)))/.172);
  const step=.358,len=step*count;
  const drop=(h-read(x+u,foot(count)))/(count+1);
  k.place(x,h,z,0);
  for(let i=0;i<count;i++){
    const d=f+(i+1)*step,Y=-drop*(i+1);
    k.face([u-w,Y,d],[u+w,Y,d],[u+w,Y,d-step],[u-w,Y,d-step],
      i%2?0xd7c7a7:0xcabb9f);
    k.front(u,Y+drop/2,d-step,w*2,drop,0xada086);
    k.front(u,Y-.008,d-.003,w*2,.032,0xf0e4ca);
  }
  k.front(u,-count*drop-.174,f+len,w*2,.348,0x968875);
  for(const j of [-1,1]){
    const x0=u+w*j,x1=u+(w+.168)*j;
    const near=a=>[a,.118,f],far=a=>[a,.112-drop*count,f+len+.076];
    k.face(near(x0),far(x0),far(x1),near(x1),cream);
    for(const a of [x0,x1])k.face([a,-1.37,f],[a,-1.37,f+len+.076],far(a),near(a),0xc7beb1);
    k.face([x0,-1.37,f+len+.076],[x1,-1.37,f+len+.076],far(x1),far(x0),0xac9e89);
    block(x+u+(w+.075)*j,h-1.37,z+f+len/2,.138,len,1.479);
  }
  banks(x+u-w,x+u+w,z+f,z+f+len,d=>h-drop*(1+Math.floor(d/step)));
  k.place(0,0,0,0);
  path(k,x+u,z+f+len,w,lane,read);
}

// Face the exposed stone in short, offset lengths. The stairs hide the
// cut in the retaining wall, without introducing a second floor there.
export function wall(k,l,r,v,t){
  const count=Math.ceil((r-l)/3.28);
  for(let i=0;i<count;i++){
    k.front(l+(i+.5)*(r-l)/count,t-.734,v,(r-l)/count,1.468,0xfff7ed,stone);
  }
}

export function landings(){
  const bins=new Map();
  const key=i=>Math.floor(i/8);
  return {
    add(l,r,b,f,level){
      const patch={l,r,b,f,level};
      for(let i=key(l);i<=key(r);i++)for(let j=key(b);j<=key(f);j++){
        const id=i*64+j;
        if(!bins.has(id))bins.set(id,[]);
        bins.get(id).push(patch);
      }
    },
    at(u,v){
      const bands=bins.get(key(u)*64+key(v));
      if(bands)for(const p of bands){
        if(u<p.l||u>p.r||v<p.b||v>p.f)continue;
        const h=typeof p.level==='function'?p.level(v-p.b,u,v):p.level;
        if(h!=null)return h;
      }
    }
  };
}

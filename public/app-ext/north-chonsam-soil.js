import {source} from './north-kimchaek-kit.js';

// A narrow strip below the gate and foliage patterns. The soil is
// broken up with fine grit, broad swept marks and irregular edges.
export const clay=[5,163,199,74],ruts=[217,163,122,74],grit=[355,163,151,74];

export function* dirt(g){
  const r=source(51621);
  for(const art of [clay,ruts,grit]){
    const [x,y,w,h]=art;
    g.fillStyle=art===clay?'#c3ad89':art===grit?'#968468':'#d8c3a1';
    g.fillRect(x-3,y-3,w+6,h+6);
    for(let i=0;i<120;i++){
      const a=x+8+r()*(w-27),b=y+r()*(h-1);
      g.fillStyle=i%4?'#eed9b319':'#53442c20';
      g.fillRect(a,b,3+r()*19,.29+r()*2.76);
    }
    for(let i=0;i<870;i++){
      const a=x+r()*w,b=y+r()*h;
      const t=r()**5*(art===grit?4.16:1.78)+.51;
      g.fillStyle=i%3?'#5e513d61':'#fff6df69';
      g.fillRect(a,b,t,t*.713);
      if(t>1.981){
        g.fillStyle='#f9efdc92';
        g.fillRect(a,b-.423,t*.8,.818);
      }
      if(i%211===210)yield;
    }
    if(art===ruts){
      for(let j=0;j<3;j++){
        const a=x+21*j+7+r()*59;
        g.fillStyle='#84705020';
        g.fillRect(a,y,1+r()*7,h);
      }
    }
  }
}

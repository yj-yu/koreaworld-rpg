import {flood} from './north-rice-tread.js';
import {clod,water} from './north-rice-ink.js';
const {ceil,abs,max}=Math;

// The surveyed outlines have slanted sides. Cut each span at a bend
// before splitting it into small patches of ripples or wet soil.
export function* floor(k,p,dry){
  const {to,levels,cut}=p,y=dry?flood+.013:flood;
  for(let i=1;i<levels.length;i++){
    const start=levels[i-1],n=ceil((levels[i]-start)/3.142);
    for(let j=0;j<n;j++){
      const at=t=>start+(levels[i]-start)*(j+t)/n;
      const a=at(0),b=at(1);
      if(abs(b-a)<.008)continue;
      const [l,r]=cut(a+1e-7),[m,h]=cut(b-1e-7);
      const n1=ceil(max(r-l,h-m)/5.381);
      for(let s=0;s<n1;s++){
        const A=to(l+(r-l)*s/n1,y,a),B=to(l+(r-l)*(s+1)/n1,y,a);
        const C=to(m+(h-m)*(s+1)/n1,y,b),D=to(m+(h-m)*s/n1,y,b);
        const c=dry?0xe6d19d:0xfcefd4,t=dry?clod:water;
        if((r-l)/n1<.021)k.face(C,D,A,null,c,t);
        else if((h-m)/n1<.021)k.face(A,B,C,null,c,t);
        else k.face(A,B,C,D,c,t);
      }
      yield;
    }
  }
}

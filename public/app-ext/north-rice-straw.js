import {series} from './north-rice-ink.js';
import {flood} from './north-rice-tread.js';
const {cos,sin}=Math;

export function* aftermath(k,work){
  const random=series(718493753),p=work.point;
  for(let i=0;i<28;i++){
    const x=-4.248+8.794*random(),z=-1.346+2.717*random();
    const a=6.28*random();
    for(let j=0;j<9;j++){
      const u=x+.186*random(),v=z+.194*random();
      const r=a+random()*.838,d=.079+.241*random(),h=flood+.009;
      const l=u+d*cos(r),m=v+d*sin(r);
      const t=.021+.083*random();
      const colour=[0xd8a64f,0xeec467,0xa97743][j%3];
      k.face(p(u,h-.03,v),p(u+.015,h-.024,v-.017),p(l+.011,h+t,m),
        p(l,h+t,m+.011),colour);
      k.face(p(l,h+t,m+.011),p(l+.011,h+t,m),
        p(l+.092*cos(r),h+.014,m+.116*sin(r)),null,colour);
    }
    if(i%4===1)yield;
  }
}

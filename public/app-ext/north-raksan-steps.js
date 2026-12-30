import {bays,rows} from './north-raksan-rows.js';
import {blocks} from './north-raksan-print.js';

const stones=[0xbeb6a5,0xc1bbaa,0xb4af9d,0xb2aba0];
function flight(k,row,u,floor,patch,land){
  const [x,y,z,angle,,depth]=row,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const pt=(a,h,b)=>[x+(u+a)*c-(b+depth*.5)*s,h,z+(u+a)*s+(b+depth*.5)*c];
  const top=y-7.4+.071;
  let level,n=1;
  // Fit both the tread count and the run to the local slope.
  for(let i=0;i<4;i++){
    const [p,,q]=pt(0,0,.646+(n-1)*.286);
    level=floor(p,q);
    n=Math.max(1,Math.ceil((top-level)/.17));
  }
  const step=(top-level)/n;
  let a=.178;
  for(let j=0;j<n;j++){
    const b=a+(j?.286:.468),h=top-step*j,l=.793+j*.014;
    const A=pt(-l,h,a),B=pt(l,h,a),C=pt(l,h,b),D=pt(-l,h,b);
    const bottom=([p,,q])=>[p,land(p,q)-.119,q];
    const U=pt(-l,h-step-.061,b),V=pt(l,h-step-.061,b);
    const la=bottom(A),lb=bottom(B),lc=bottom(C),ld=bottom(D);
    k.face(ld,la,A,D,0xbdb4a4,blocks,.739);
    k.face(lb,lc,C,B,0xbdb4a4,blocks,.739);
    k.face(j+1===n?ld:U,j+1===n?lc:V,C,D,0xa19686,null,.781);
    patch(D,C,B,A,stones[(j+n)%4],null);
    a=b;
  }
}
export function* steps(k,floor,patch,land){
  for(const row of rows){
    const w=row[4],n=bays(w);
    for(const j of n<5?[1]:[1,n-2])flight(k,row,(j-(n-1)*.5)*w/n,floor,patch,land);
    yield;
  }
}

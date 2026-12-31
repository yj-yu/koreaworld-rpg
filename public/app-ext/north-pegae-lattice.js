import {shaft} from './north-pegae-tube.js';

// The exposed upper span has a different silhouette in winter views.
// Square lattice, flared feet, narrow service grids and a pair of stays.
const steel=0x65737b,rail=0x869397,bracket=0x4c575b;
export function lattice(k,h){
  const H=h-1.064,n=Math.max(3,Math.round(H/1.347));
  function railPoint(i,j){
    const r=.431-.211*j/n;
    return [i%4<2?r:-r,.46+(H-.46)*j/n,(i+1)%4<2?r:-r];
  }
  for(let i=0;i<4;i++){
    shaft(k,railPoint(i,0),railPoint(i,n),.084,steel,3,.056);
    for(let j=0;j<n;j++){
      const l=railPoint(i,j),r=railPoint(i+1,j);
      const a=railPoint(i,j+1),b=railPoint(i+1,j+1);
      shaft(k,l,b,.049,bracket,3);
      if(j===n-1||j===n-2)shaft(k,r,a,.049,steel,3);
      shaft(k,l,r,.048,rail,3);
    }
  }
  for(const s of [-1,1]){
    const end=s*1.617;
    shaft(k,[0,H+.129,0],[end,h+.859,0],.058,bracket);
    shaft(k,[s*1.226,H,0],[end,h+.859,0],.06,bracket);
    shaft(k,[s*1.217,H,0],[s*1.217,h+.26,0],.046,rail);
    for(let j=0;j<7;j++){
      k.box(1.49*s,H,-.823+.268*j,.468,.066,.09,rail);
    }
    for(const x of [1.277,1.693])k.box(s*x,H,0,.079,.089,1.893,bracket);
  }
  shaft(k,[-1.224,h+.26,0],[1.224,h+.26,0],.057,rail);
  shaft(k,[0,H+.09,0],[0,h+.95,0],.041,0xac493b);
}

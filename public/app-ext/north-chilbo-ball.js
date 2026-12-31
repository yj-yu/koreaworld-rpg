import {radius} from './north-chilbo-rally.js';

// Six curved panels meet along the edges of the inscribed cube.
// Stagger the seams on adjacent panels so the spin is legible.
export function stitch(k){
  const ivory=0xfcf1cd,blue=0x4775ac,gold=0xe7a033;
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const at=(u,v)=>{
        const a=(u-3)*s/3,b=(v-3)/3,r=radius/Math.hypot(1,a,b);
        const p=[a*r,b*r,s*r];
        return [p[j],p[(j+1)%3],p[(j+2)%3]];
      };
      for(let i=0;i<6;i++)for(let l=0;l<6;l++){
        const stripe=(j+s)%2?i:l;
        const hue=stripe===2||stripe===3?(s>0?gold:blue):ivory;
        k.face(at(i,l),at(i+1,l),at(i+1,l+1),at(i,l+1),hue);
      }
    }
  }
}

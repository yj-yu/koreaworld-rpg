// The clock dial and the station name are visible above the
// canopy. Use the game clock even when the square is empty.
import {clock,steel,coping} from './north-hyoksin-hall.js';
import {dial,signs,badge,light} from './north-hyoksin-paint.js';

export function header(k){
  const [x,y,z,r]=clock,tau=Math.PI*2;
  for(let i=0;i<48;i++){
    const pt=(j,d,w)=>{
      const a=tau*j/48;
      return [x+Math.cos(a)*w,y+Math.sin(a)*w,z+d];
    };
    k.face(pt(i,-.413,r),pt(i+1,-.413,r),pt(i+1,0,r),pt(i,0,r),0x736e70);
    k.face(pt(i,0,r),pt(i+1,0,r),pt(i+1,.018,r-.071),pt(i,.018,r-.071),0xcfcabe);
  }
  k.front(x,y,z-.033,2*r,2*r,0xffffff,dial);
  k.box(x,y,z-.562,1.289,1.975,.804,steel);
  k.box(x,y,z+.098,.136,.141,.041,0x572421);
  for(const [i,p]of signs.entries()){
    const u=(i-1)*2.259;
    k.box(u,5.717,21.395,1.209,1.176,.523,steel);
    k.front(u,5.717,21.679,1.143,1.112,0xffffff,p);
  }
  k.box(-4.812,5.672,21.407,1.289,1.272,.681,0xb19b99);
  k.front(-4.812,5.674,21.774,1.198,1.198,0xffffff,badge);
  for(const s of [-1,1]){
    k.box(s*2.434,3.637,22.779,1.714,.107,.447,coping);
    k.box(s*2.434,3.571,22.779,1.547,.057,.319,0xffefd3,light);
  }
}

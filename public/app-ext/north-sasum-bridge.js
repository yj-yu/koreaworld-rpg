import {rod} from './north-moorings.js';
import {edge,run,level} from './north-sasum-yard.js';

const steel=0x805337,gold=0xf6bd35,sun=0xffd968,shadow=0x79654e;
const step=.429,dip=.168,toe=step*6+edge;
const start=toe+.465,end=start+4.416,bottom=level-6*dip;
const crown=f=>bottom+.094*4*f*(1-f);
function cheeks(k,a,b,w,y,low,tone){
  k.box(run,(low+y)*.5,(a+b)*.5,w,y-low,b-a,tone);
}

export function bridge(k,paths,block){
  for(let j=0;j<6;j++){
    const a=edge+j*step,y=level-(j+1)*dip;
    cheeks(k,a,a+step,2.421,y-.051,-2.535,j%2?0x998060:0x8d765a);
    cheeks(k,a-.009,a+step+.015,2.468,y,y-.063,0xc6ae89);
  }
  cheeks(k,toe,start,2.373,bottom,-2.568,0xaf9773);
  for(const p of [start,end]){
    cheeks(k,p-.177,p+.177,2.369,bottom-.067,-2.616,0x887159);
    for(const s of [-1,1])k.box(run+1.085*s,bottom-.535,p,.419,1.104,.437,0x9f896b);
  }
  paths.push((x,z)=>{
    const d=Math.abs(x-run);
    if(z<edge||z>end||d>(z<start?1.222:1.042))return;
    if(z<toe)return level-dip*(1+Math.floor((z-edge)/step));
    return z<start?bottom:crown((z-start)/(end-start));
  });
  // A shallow arch on two stringers. The thin diagonal tubes form
  // triangles at the posts. Keep a clear gap between both trusses.
  const at=f=>start+f*(end-start);
  for(let i=0;i<26;i++){
    const a=i/26,b=(i+1)/26,l=at(a),r=at(b);
    const y=crown((a+b)/2);
    cheeks(k,l+.001,r-.001,2.117,y,y-.079,[0x956440,0xb38761,0xaf7854][i%3]);
    for(const s of [-1,1])k.box(run+.842*s,y,l+.054,.032,.009,.029,0x504645);
  }
  for(const s of [-1,1]){
    const pt=(f,h,r=1.011)=>[run+s*r,crown(f)+h,at(f)];
    for(let i=0;i<=4;i++){
      const a=i*.25,b=a+.25;
      k.box(...pt(a,.406),.082,.913,.092,gold);
      k.box(...pt(a,.889),.101,.071,.123,sun);
      k.box(...pt(a,.046),.129,.111,.155,steel);
      if(i===4)continue;
      rod(k,pt(a,.849),pt(b,.849),.036,sun);
      rod(k,pt(a,-.129,.842),pt(b,-.129,.842),.077,shadow);
      rod(k,pt(a,.003),pt(b,.003),.042,gold);
      rod(k,pt(a,i%2?.829:.045),pt(b,i%2?.045:.829),.026,gold);
    }
    block(run+s*1.012,bottom-.245,(start+end)*.5,.109,end-start+.107,1.295);
  }
  return {end,bottom};
}

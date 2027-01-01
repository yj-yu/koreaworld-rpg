import {locate,lap,level,south,north} from './north-kumya-loop.js';
import {source} from './north-kimchaek-kit.js';

// The axle cuts inside each bend. Ease the pale wheel lines away
// from the paved lane and tuck the soil beneath the grass at the edge.
const {max,min,sin,abs}=Math;
const rows=[-2.462,-2.263,-1.552,-.936,-.669,-.389,.359,.679,.945,1.41,2.258,2.462];
const clod=0x977655,bank=0x846e47,sand=0xc4a677,worn=0xa38764;
const shades=[bank,clod,0xaa885e,worn,sand,0xb49567,sand,worn,0xba996e,clod,bank];

function strip(k,p,q,r,s,shade){
  const edge=-1.171;
  const clipped=[];
  let last=s;
  for(const a of [p,q,r,s]){
    if((a[0]<edge)!==(last[0]<edge)){
      const f=(edge-last[0])/(a[0]-last[0]);
      clipped.push([edge,last[1]+f*(a[1]-last[1]),last[2]+f*(a[2]-last[2])]);
    }
    if(a[0]<edge)clipped.push(a);
    last=a;
  }
  for(let i=2;i<clipped.length;i++)k.face(clipped[0],clipped[i-1],clipped[i],null,shade);
}
export function* tracks(k,land){
  const r=source(357),span=lap-(south-north),n=184,state={};
  let prev;
  for(let i=0;i<=n;i++){
    const d=lap-span+span*i/n;
    locate(state,d);
    const {x,z,s,c}=state;
    const drift=min(1,abs(c)*4);
    const row=rows.map((q,j)=>{
      const edge=j===0||j===rows.length-1;
      const a=q+(edge?0:(r()-.5)*.071+.205*drift*max(0,1.475-abs(q)));
      const u=x+s*a,v=z+c*a;
      return [u,land(u,v)+level(u)+(edge?-.077:.002),v];
    });
    if(prev){
      for(let j=0;j<row.length-1;j++){
        const tint=j===5&&sin(i*1.531)>.727?0xb99a72:shades[j];
        strip(k,prev[j],row[j],row[j+1],prev[j+1],tint);
      }
    }
    prev=row;
    if(i%12===0)yield;
  }
}

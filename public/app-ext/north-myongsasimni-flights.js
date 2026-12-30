import {rod} from './north-moorings.js';
import {ink,marble,steel,sides} from './north-myongsasimni-enamel.js';
import {slab} from './north-myongsasimni-finish.js';

export const lobby=.163,upper=4.193;
const low=8.474,high=-1.966,depth=(low-high)/26;
const rise=(upper-lobby)/26,left=8.474,right=12.792,back=-10.174;
const stone=0xe1d4be,lip=0xbcab93,bronze=0x9b7544;
function balustrade(k,block,x,z,u,v,h,t){
  const dx=u-x,dz=v-z,length=Math.hypot(dx,dz),n=Math.ceil(length/1.361);
  const at=(i,y)=>[x+dx*i/n,h+y+(t-h)*i/n,z+dz*i/n];
  for(let i=0;i<=n;i++){
    rod(k,at(i,-.086),at(i,1.018),.033,steel);
    if(i===n)continue;
    k.face(at(i,.124),at(i+1,.124),at(i+1,.764),at(i,.764),0x7c8480);
    for(const a of [.152,.808])rod(k,at(i,a),at(i+1,a),.019,0xb9af99);
  }
  rod(k,at(0,1.018),at(n,1.018),.044,bronze);
  block((x+u)/2,0,(z+v)/2,Math.abs(dx)+.091,Math.abs(dz)+.091,Math.max(h,t)+1.1);
}
export function* flights(k,block,steps){
  const w=right-left,x=(left+right)*.5;
  for(const d of sides){
    for(let j=0;j<26;j++){
      const y=lobby+(j+1)*rise,z=low-j*depth;
      k.box(x*d,y-.5*rise-.031,z-depth*.511,w,rise+.062,depth,stone);
      k.box(x*d,y-.011,z+.013,w,.026,.049,lip);
      if(j%6===0)yield;
    }
    for(const q of [left,right]){
      const a=q*d;
      k.face([a,-.026,low],[a,-.026,high],[a,upper,high],[a,lobby+.12,low],marble);
      balustrade(k,block,a,low,a,high,lobby+.146,upper);
      yield;
    }
    k.box(12.858*d,2.085,(high+back)*.5,8.768,4.216,high-back,marble,slab);
    k.box(12.858*d,3.838,back,8.768,.218,.224,bronze);
    k.box(12.858*d,.354,back,8.768,.331,.14,ink);
    balustrade(k,block,left*d,high,left*d,back,upper,upper);
    balustrade(k,block,left*d,back,17.181*d,back,upper,upper);
    balustrade(k,block,right*d,high,17.181*d,high,upper,upper);
    yield;
  }
  steps.push((u,v)=>{
    const x=Math.abs(u);
    if(x>17.2||v< -13.412||v>12.527)return;
    if(x>=left&&v>=back){
      if(v<=high)return upper;
      if(x<=right&&v<low)return lobby+rise*Math.min(26,Math.floor((low-v)/depth)+1);
    }
    return lobby;
  });
}

// A deciduous crown must leave a branching silhouette when the season
// hides its leaves. Keep all wood in the solid span of the same mesh.
import { sin, cos, hypot, abs, min, max, diff, add, scale, mix, TAU, tint } from './model-kit.mjs';

const unit=a=>scale(a,1/(hypot(...a)||1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function limb(m,a,b,r,t,color,n=3) {
  const d=unit(diff(b,a)),u=unit(cross(d,abs(d[1])>.91?[1,0,0]:[0,1,0])),v=cross(d,u);
  const point=i=>add(scale(u,cos(i*TAU/n)),scale(v,sin(i*TAU/n)));
  for(let i=0;i<n;i++){
    const q=point(i),p=point(i+1);
    const first=add(a,scale(q,r)),last=add(a,scale(p,r));
    if(!t)m.tri(first,last,b,color);
    else m.face(first,last,add(b,scale(p,t)),add(b,scale(q,t)),color);
  }
}

// The first branch starts above head height. Short axial overlaps cover
// the join even on a steep slope or after quantisation to 2 cm.
export function leaflessWood(m,base,tip,h,r,i,d,bark,light=false){
  const dark=tint(bark,.88),c=tint(bark,1.067);
  const trunk=mix(base,tip,.63);
  if(m.near){
    limb(m,base,trunk,d*.58,d*.382,bark,6);
    limb(m,mix(base,tip,.582),tip,d*.395,d*.203,bark,5);
  }else limb(m,base,tip,d*.62,d*.175,bark,4);
  const pos=(p,a,w,l)=>add(p,[cos(a)*w,l,sin(a)*w]);
  const n=light?4:6;
  for(let j=0;j<n+2;j++){
    const crown=j>=n,a=i*5.12+j*2.39;
    const start=crown?tip:mix(base,tip,.399+.484*j/n);
    const radius=r*(crown?.432:.831+.14*sin(a*16));
    const h1=h*(crown?.265:.202+.061*cos(a*3.617));
    const mid=pos(start,a+.19,radius*.565,h1*.497);
    const end=pos(mid,a-.27,radius*.32,h1*.479);
    if(!m.near){
      limb(m,start,end,d*(crown?.19:.314),0,dark);
      continue;
    }
    const w=d*(crown?.186:.226+.05*cos(a));
    limb(m,start,mid,w,w*.621,dark,4);
    limb(m,mix(start,mid,.948),end,w*.641,w*.332,c);
    for(const k of [-1,1]){
      const s=k<0?mid:end,angle=a+k*(1.02+.275*sin(i+j));
      const v=pos(s,angle,radius*(k<0?.469:.297),h*(k<0?.119:.076));
      const size=max(.03,w*(k<0?.46:.397));
      limb(m,s,v,size,0,bark);
      if(!light){
        const p=mix(s,v,.538);
        limb(m,p,pos(p,a+k*.292,radius*.242,h*.073),min(size,.039),0,dark);
        const b=mix(mid,end,k<0?.371:.839);
        limb(m,b,pos(b,a-k*.515,radius*.328,h*.084),.042,0,c);
      }
    }
  }
}

// Heights above the 7 m apron. At the break in the kerb the planks
// sit below the head of the rail. Both track lines are from the packed
// rail page, in the station frame. No second set of rails is added.
import {slab,board} from './north-tanchon-paint.js';
const {min,max,abs}=Math;
const first=u=>19.748-.01028*u;
const inner=u=>first(u)-2.66;
const outer=u=>first(u)+2.66;
const far=u=>30.011-.00511*u-2.69;
const seam=.492,lip=.891;
const white=0xf1f1e6,cement=0xdddcd2,cut=0xa5a7a3;
const stairs=[[-27.142,1.49,-13.26],[27.142,1.49,-13.26],[0,4.81,-14.19]];
const breaks=[-45,-41,-37,-33,-29,-25,-21,-17,-13,-11.23,-6.73,-4.9,-1,3,7,11,15,19,23,27,31,33,37];
const gate=u=>u>=-11.23&&u<=-6.73;
const weight=u=>max(0,min(1,(u+45)/4,(37-u)/4));
const track=u=>[0,inner(u)-8.13,inner(u)-4.45,inner(u),outer(u),outer(u)+2.46,far(u)];
function heights(u){
  const e=weight(u),crossing=gate(u);
  return [seam*e,seam*e,lip*e,crossing?seam:lip*e,crossing?seam:lip*e,lip*e,lip*e];
}

// The visible ramps share their breakpoints with the floor sampler.
export function floor(u,v){
  if(u< -45||u>37)return;
  if(v<0){
    for(const [x,w,edge] of stairs){
      if(abs(x-u)>w)continue;
      if(v>=edge-1.15)return seam;
      const d=edge-v-1.15;
      if(x===0&&abs(u)<1.572){
        if(d<4.17)return seam*(1-d/4.17);
      }else if(d<.78)return d<.39?.328:.164;
    }
    return;
  }
  const a=inner(u),b=outer(u);
  if(v>far(u))return;
  if(v>a&&v<b)return gate(u)?.429:undefined;
  const e=weight(u);
  if(v<=a-4.45)return seam*e+(lip-seam)*max(0,min(e,(v-a+8.13)/3.68));
  // Two triangular shoulders descend to the boards. The diagonal in
  // each concrete panel runs to the low corner of the dropped kerb.
  const along=min(1,(u+13)/1.77,(-4.9-u)/1.83);
  const across=v<=a?1-(a-v)/4.45:1-(v-b)/2.46;
  return lip*e-(lip-seam)*max(0,min(along,across));
}

export function* pave({face,box}){
  for(let i=0;i<breaks.length-1;i++){
    const l=breaks[i],r=breaks[i+1],walk=gate((l+r)/2);
    function column(u){
      const v=track(u),h=heights(u);
      return h.map((y,j)=>[u,y,v[j]]);
    }
    const a=column(l),b=column(r);
    for(const j of [0,1,2,4,5]){
      const tone=(i+2*j)%5===0?0xe9e6de:j===0?white:cement;
      if((j===1&&i===0)||(j===2&&r===-11.23)||(j===4&&l===-6.73))
        face(a[j],a[j+1],b[j+1],b[j],tone,slab);
      else face(a[j+1],b[j+1],b[j],a[j],tone,slab);
      // The joint is inset from the painted coping.
      const [u,t,v]=a[j],[,Y,Z]=a[j+1];
      face([u,Y+.007,Z],[u+.022,Y+.007,Z],[u+.022,t+.007,v],[u,t+.007,v],cut);
    }
    for(const j of [0,3,4,6]){
      const [,,v]=a[j],[,,z]=b[j];
      face([l,-.215,v],[r,-.215,z],b[j],a[j],cut,slab);
      if(!j||(walk&&j!==6))continue;
      const off=j===4?.25:-.25;
      const y=a[j][1]+.014,t=b[j][1]+.014;
      face([l,y,v],[r,t,z],[r,t,z+off],[l,y,v+off],white);
    }
    if(i%5===0)yield;
  }
  // Closely spaced sleeper boards across the passenger cut.
  // Leave the original steel and the inner flange gaps exposed.
  for(const [a,b,n] of [[-2.686,-.823,7],[-.57,.57,5],[.823,2.686,7]]){
    const w=(b-a)/n;
    for(let i=0;i<n;i++){
      const start=a+i*w,end=start+w-.018;
      const p=(u,h,d)=>[u,h,first(u)+d];
      const l=-11.23,r=-6.73,t=.429;
      face(p(l,t,end),p(r,t,end),p(r,t,start),p(l,t,start),i%2?cement:white,board);
      for(const d of [start,end])
        face(p(l,.061,d),p(r,.061,d),p(r,t,d),p(l,t,d),0x796556);
      for(const u of [l,r])face(p(u,.061,start),p(u,.061,end),p(u,t,end),p(u,t,start),0x614b39);
      for(const u of [l+.273,r-.273]){
        const d=first(u)+start+w/2;
        face([u-.037,t+.008,d],[u,t+.008,d+.037],[u+.037,t+.008,d],[u,t+.008,d-.037],0x4f483e);
      }
    }
  }
  for(const [u,w,edge] of stairs){
    box(u,(seam-.24)/2,edge-.564,w*2,seam+.24,1.173,cement);
    const inner=u===0?1.572:0;
    for(const k of [-1,1])for(let j=1;j<=2;j++){
      const top=seam-j*.164;
      const x=u+k*(w+inner)/2,z=edge-1.15-j*.39+.195;
      box(x,top/2-.136,z,w-inner,top+.272,.398,cut);
      box(x,top-.019,z-.018,w-inner,.039,.43,white);
    }
  }
  const l=1.572,start=-15.34,end=start-4.17;
  face([-l,seam,start],[l,seam,start],[l,0,end],[-l,0,end],cement,slab);
  for(const u of [-l,l])face([u,seam,start],[u,-.163,start],[u,-.163,end],[u,0,end],cut);
}

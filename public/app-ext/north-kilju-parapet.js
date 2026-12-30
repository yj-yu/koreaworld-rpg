// Short solid posts alternate with open concrete balusters. Keep the
// slots open in silhouette on the far bank and in the ground shadow.
import {path} from './north-kilju-girders.js';
import {slab,wall} from './north-kilju-cement.js';
import {spans} from './north-spans.js';
const {span:L,edge}=spans.kilju,pitch=L/6;
const pale=0xfff7e3,cream=0xf0e2c8,ochre=0xe2cfae,wear=0xc6af89;
const dark=0x534c43;
function length(k,a,b,s,z,h,w,rise,col,art,top=col,lip=0){
  const t=path(a,s)+h,r=path(b,s)+h;
  const p=(x,y,d)=>[x,y,s*(z+d)];
  const v=w/2;
  for(const d of [-1,1]){
    k.face(p(a,t,v*d),p(b,r,v*d),p(b,r+rise,(v+lip)*d),p(a,t+rise,(v+lip)*d),col,art,.81);
  }
  k.face(p(a,t+rise,-v-lip),p(b,r+rise,-v-lip),p(b,r+rise,v+lip),p(a,t+rise,v+lip),top);
  k.face(p(a,t,-v),p(b,r,-v),p(b,r,v),p(a,t,v),wear);
}

export function* rails(k,block){
  for(const side of [-1,1]){
    const r=edge-.172,z=side*r;
    for(let i=0;i<=12;i++){
      const x=(i-6)*pitch,t=path(x,side);
      const end=i===0||i===12;
      const w=end?.432:.274;
      k.box(x,t+.493,z,w,.988,end?.408:.303,cream,wall,.82);
      k.box(x,t+.997,z,w+.081,.092,end?.451:.368,pale,slab,.91);
      if(i===12)break;
      const a=x+w*.5-.016,b=x+pitch-(i===11?.21:.121);
      length(k,a,b,side,r,-.012,.311,.164,cream,slab);
      length(k,a,b,side,r,.811,.23,.171,pale,slab,pale,.018);
      for(let j=1;j<=5;j++){
        const u=a+j*(b-a)/6;
        k.box(u,path(u,side)+.48,z,.151,.679,.184,i%3?cream:ochre,wall,.78);
      }
    }
    block(0,z,L*2+.41,.326,1.339,-.46);
    // Parapet blocks only at shoulder height. The river path below
    // remains traversable right up to both ends of a pier.
    yield;
  }
}

export function* caps(k){
  for(const side of [-1,1]){
    const r=edge-.172,z=side*r;
    for(let i=0;i<=12;i++){
      const x=(i-6)*pitch,t=path(x,side),end=i===0||i===12;
      const w=end?.432:.274;
      k.box(x,t+.901,z,w+.038,.045,end?.435:.345,wear);
      k.box(x,t+1.052,z,w+.027,.034,end?.396:.312,cream);
      if(end){
        k.box(x,t+.174,z,.527,.392,.501,ochre,wall);
        k.box(x,t+.398,z,.486,.064,.461,cream);
      }
      if(i===12)break;
      const a=x+w*.5-.016,b=x+pitch-(i===11?.21:.121);
      length(k,a,b,side,r,.976,.269,.039,pale,slab,pale,-.033);
      length(k,a,b,side,r,.768,.224,.056,wear,null,cream,.013);
      for(let j=1;j<=5;j++){
        const u=a+j*(b-a)/6;
        k.box(u,path(u,side)+.176,z,.193,.073,.214,ochre,slab);
      }
      if(i%3===0){
        // Rainwater slots in the kerb and a short cast iron outlet.
        const u=a+.147,h=path(u,side);
        k.box(u,h+.07,z-side*.16,.271,.092,.034,dark);
        k.box(u,h-.201,side*(edge+.051),.267,.163,.198,dark);
        k.box(u,h-.107,side*(edge+.077),.325,.047,.223,wear);
        k.box(u,h-.188,side*(edge+.15),.193,.092,.01,0x242420);
      }
    }
    yield;
  }
}

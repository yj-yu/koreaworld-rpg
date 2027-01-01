// Light steel rims, crossed spokes, wrapping mudguards and a
// wire basket, like the everyday bicycles in Kaesong photographs.
import {sides} from './north-insam-beds.js';
import {rod} from './north-moorings.js';

const {cos,sin,PI}=Math;
export const steel=0xa19f99,iron=0x262428,red=0x87282d;
export function wheel(k,d){
  const x=.536*d,n=28,a=PI*2/n;
  const pt=(i,r,z)=>[x+r*cos(i*a),.341+r*sin(i*a),z];
  function strip(i,u,v,h,j,col){
    k.face(pt(i,u,v),pt(i+1,u,v),pt(i+1,h,j),pt(i,h,j),col,null,.806);
  }
  for(let i=0;i<n;i++){
    strip(i,.341,-.017,.341,.017,0x242325);
    for(const s of sides){
      strip(i,.341,.017*s,.305,.024*s,0x393737);
      strip(i,.305,.024*s,.293,.012*s,steel);
      if(i%2===0){
        const z=.026*s;
        k.face(pt(i,.017,z),pt(i+.75,.017,z),pt(i+2*s+.057,.304,0),
          pt(i+2*s,.304,0),0x8c908b);
      }
    }
    strip(i,.293,-.012,.293,.012,0x444141);
    const j=d<0?i+2:i+2.5;
    if(i<13){
      strip(j,.373,-.034,.373,.034,steel);
      for(const s of sides)strip(j,.373,.034*s,.351,.034*s,0x514e4e);
    }
  }
  k.box(x,.341,0,.046,.046,.137,steel);
  for(const d of sides){
    k.box(x,.341,.078*d,.021,.021,.029,iron);
    rod(k,[x,.341,.042*d],[x-.355,.34,.031*d],.0035,steel);
  }
}

export function carrier(k){
  const c=0x343638;
  k.box(.652,.813,0,.294,.01,.297,c);
  for(const d of sides){
    const p=(x,y)=>.652+x*(.148+y*.117);
    const q=(z,y)=>z*(.148+y*.184);
    for(let j=-7;j<=7;j++){
      const t=j/7;
      k.face([p(t,0),.814,q(d,0)],[p(t+.039,0),.814,q(d,0)],
        [p(t+.039,.24),1.054,q(d,.24)],[p(t,.24),1.054,q(d,.24)],c);
      k.face([p(d,0),.814,q(t,0)],[p(d,0),.814,q(t+.045,0)],
        [p(d,.24),1.054,q(t+.045,.24)],[p(d,.24),1.054,q(t,.24)],c);
    }
    for(let j=1;j<=9;j++){
      const y=.0267*j,h=j===9?.011:.004;
      k.face([p(-1,y),.814+y,q(d,y)],[p(1,y),.814+y,q(d,y)],
        [p(1,y),.814+y+h,q(d,y)],[p(-1,y),.814+y+h,q(d,y)],c);
      k.face([p(d,y),.814+y,q(-1,y)],[p(d,y),.814+y,q(1,y)],
        [p(d,y),.814+y+h,q(1,y)],[p(d,y),.814+y+h,q(-1,y)],c);
    }
    rod(k,[.536,.341,d*.064],[.704,.816,d*.104],.0074,iron);
  }
}

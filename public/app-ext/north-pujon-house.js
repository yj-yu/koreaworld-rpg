import {pitch,both,white,soot} from './north-pujon-pitch.js';

const panes=0x48585b;
function casement(m,x,y,z,w,h,n,s=1,paint=white){
  const {pane,face}=m;
  function strip(a,b,c,d,dz){
    const p=(u,v)=>[x+u*s,y+v,z+dz*s];
    face([p(a,b),p(c,b),p(c,d),p(a,d)],paint);
  }
  const l=w/2;
  strip(-l-.086,-.094,l+.086,h+.086,.062);
  pane(x,y,z+.128*s,w,h,panes,s);
  for(let i=1;i<n;i++){
    const u=w*i/n-l;
    strip(u-.044,0,u+.044,h,.175);
  }
  strip(-l,h*.64,l,h*.64+.067,.181);
}

function loft(m,x,open){
  const {block,pane,face}=m;
  if(!open){
    casement(m,x,3.424,4.395,3.106,1.77,4);
    block(x,3.275,4.525,3.525,.142,.441,soot);
    return;
  }
  // Upper verandah with a shadowed transom and turned white rails.
  block(x,3.172,4.641,3.786,.222,.998,white);
  block(x,5.164,4.603,3.787,.132,.914,white);
  for(const s of both){
    block(x+1.758*s,3.316,4.717,.169,1.897,.744,white);
    pane(x+.808*s,3.332,4.543,1.513,1.836,0x39342b);
  }
  block(x,4.025,5.016,3.559,.095,.131,white);
  for(let i=-4;i<=4;i++){
    const u=x+i*.346;
    face([[u-.047,3.33,5.04],[u+.047,3.33,5.04],
      [u+.047,4.061,5.04],[u-.047,4.061,5.04]],white);
  }
}

const timber=[0x9d6845,0x834d35,0x91583b,0x774734];
const sheet=[0x767368,0x736c64,0x91544d,0x69645a,0x707576,0x707571,0x8c4a42];
export function home(m,q,bottom){
  const {id,side:s}=q,{hit,block,pane}=m;
  const wood=timber[id%4],iron=sheet[id%7],x=-s*2.107;
  block(0,bottom,0,15.027,.233-bottom,8.976,0x84827a);
  block(x,.202,0,10.716,2.962,8.79,wood);
  pitch(m,x,0,5.358,4.395,3.164,7.282,iron,wood);
  for(let i=-1;i<=1;i++)casement(m,x+i*3.313,.819,4.395,1.758,1.677,2);
  for(const sign of both){
    casement(m,x+sign*2.64,1.453,-4.395,1.988,1.224,2,-1);
    pane(x-s*5.433,1.307,1.894*sign,1.724,1.357,panes,0,s);
  }
  loft(m,x,id%4===0||id%7===3);
  hit(x,0,10.716,8.79,7.282);

  const b=s*5.295,paint=id%3===2?0xf5eace:wood;
  block(b,.214,0,4.258,2.528,8.534,paint);
  pitch(m,b,0,4.267,2.129,2.742,3.771,iron,paint,true);
  block(b,.136,4.29,1.434,2.299,.237,white);
  block(b,.149,4.415,1.242,2.17,.121,id%3===1?0x4a7581:soot);
  pane(b,1.542,4.534,.952,.586,panes);
  block(b+s*1.4,3.478,-.51,.375,1.462,.411,0x734a3b);
  block(b+s*1.4,4.898,-.51,.556,.167,.578,soot);
  hit(b,0,4.258,8.534,3.771);
}

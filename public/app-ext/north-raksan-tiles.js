import {shape,flue} from './north-raksan-rows.js';

const lime=0xefecde;
const rolls=(w,d)=>[4,4,6*Math.min(39,Math.round(w/.241)),6*Math.min(19,Math.round(d/.298))];
function bead(k,l,r,h,H,b,z,col){
  const a=Math.atan2(z-b,r-l),c=Math.cos(a)*.112,s=Math.sin(a)*.112;
  const A=[l+s,h,b-c],B=[r+s,H,z-c],C=[r-s,H,z+c],D=[l-s,h,b+c];
  const L=[l,h+.146,b],R=[r,H+.146,z];
  k.face(A,L,R,B,col,null,.817);
  k.face(D,C,R,L,col,null,.812);
  k.face(A,D,L,null,col);k.face(C,B,R,null,col);
}

// Two triangular cuts at the hips keep the tile rows parallel to
// the eave. The exposed upper edge of the ridge turns up at each end.
export function tiles(k,row,i){
  const [,,,,,,h,r]=row;
  const {a,b,run,tile,shed}=shape(row,i);
  const H=h+.061,t=H+r;
  const clay=tile===0x955a4b?0xc57a62:i%2?0x98968d:0x888781;
  for(const dir of [-1,1]){
    const x=(a+.037)*dir,v=(b+.038)*dir,m=run*dir;
    const p=[x,H,v],q=[-x,H,v],R=[m,t,0],L=[-m,t,0];
    const center=Math.min(run,5.7)*dir,u=[0,H,v],U=[0,t,0];
    const left=[-m,H,v],right=[m,H,v];
    const span=rolls(Math.abs(center),b);
    k.face(left,u,U,L,clay,span,.88);
    k.face(u,right,R,U,clay,span,.88);
    k.face([-x,h-.12,v],[x,h-.12,v],p,q,0x534b42);
    k.face([x,h-.12,v],[x,h-.12,-v],[x,H,-v],p,0x473f39);
    if(run<a){
      const edge=rolls(a-run,b),back=rolls(b,a-run);
      k.face(q,left,L,null,clay,edge,.88);
      k.face(p,right,R,null,clay,edge,.88);
      const mid=[x,H,0];
      k.face(p,mid,R,null,clay,back,.88);
      k.face([x,H,-v],mid,R,null,clay,back,.88);
      for(const z of [v,-v])bead(k,x,m,H-.028,t-.01,z,0,lime);
    }else{
      for(const z of [v,-v])bead(k,x,x,H-.066,t-.078,z,0,0xc2bcae);
    }
    bead(k,dir*(run-.61),dir*(run+.27),t+.023,t+.171,0,0,shed?0xb3ac9a:lime);
  }
  bead(k,-run+.62,run-.62,t+.027,t+.027,0,0,shed?0xb3ac9a:lime);
  if(!shed){
    const x=flue(a,i);
    k.box(x,t+.647,-.751,.541,.127,.562,0x787975);
    k.box(x,t+.748,-.751,.385,.219,.379,0x574e45);
    k.box(x,t+.844,-.751,.272,.032,.281,0x302f2d);
  }
}

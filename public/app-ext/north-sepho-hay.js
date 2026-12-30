// Open-sided stores for dried forage behind the two wings. The roof
// and rail colours follow the footage of the Sepho hay sheds.
import {both} from './north-sepho-roofs.js';
import {barns} from './north-sepho-plans.js';
import {rod} from './north-moorings.js';
import {tin,straw,feed} from './north-sepho-paint.js';

const metal=0xb8ae9b,red=0x9e493a,cap=0x843e34;
function roof(k,x,y,z){
  const h=y+3.49,b=y+2.843;
  k.box(x,h,z,13.89,.137,.204,cap);
  for(const s of both){
    const v=z+s*2.218;
    for(let i=0;i<5;i++){
      const u=x-6.883+i*2.7532,w=u+2.7532;
      k.face([u,b,v],[w,b,v],[w,h,z],[u,h,z],0xbc5547,tin);
    }
    k.box(x,b,v,13.77,.131,.102,red);
    k.box(x,b-.18,z+1.784*s,13.638,.143,.114,0x674b3e);
  }
}

function bay(k,x,y,z,n,j){
  const h=j===n?1.16:j===n+1?0:2.36+.224*Math.sin(7*x);
  if(!h)return;
  const sides=1.743;
  for(const t of both){
    const u=x+1.559*t,v=z+sides*t;
    k.face([x-1.542,y,v],[x+1.51,y,v],[x+1.498,y+h,v],[x-1.499,y+h,v],0xe2ba6e,straw);
    k.face([u,y,z-sides],[u,y,z+sides],[u,y+h,z+sides],[u,y+h,z-sides],0xe8bd77,straw);
    for(let i=0;i<3;i++){
      const a=x-1.53+i*1.023;
      k.face([a,y+h-.243,v],[a+1.027,y+h-.247,v],
        [a+1.026,y+h+.169,z],[a,y+h+.177,z],0xdfb669,feed);
      if(n===-3)continue;
      const l=y+.201+.197*i;
      for(let d=0;d<9;d++){
        const r=a+.11*d,p=l+h*.617*(d%4)/4;
        const q=p+.04*Math.cos(d+j),b=v+.0015*t;
        k.face([r-.085,p,b],[r,q,b+.073*t],[r+.089,q+.013,b],null,
          d%3===0?0x95662e:0xd5a350);
      }
    }
  }
  k.face([x-1.504,y+h-.3,z-sides],[x+1.51,y+h-.3,z-sides],
    [x+1.51,y+h-.3,z+sides],[x-1.504,y+h-.3,z+sides],0xc5974d,feed);
}

export function* hay(k,ground,block){
  for(const b of barns)for(const s of both){
    const x=b.u+s*14.823,z=18.817+b.v,y=ground(x,z)+.266;
    const m=b.i===1?s+1:-3;
    for(let j=0;j<4;j++){
      const u=x+(j-1.5)*3.23;
      bay(k,u,y,z,m,j);
      if(j!==m+1)block(u,y-1.163,z,3.187,3.543,j===m?2.521:4.3);
    }
    yield;
    for(let i=0;i<5;i++){
      const u=x+(i-2)*3.23;
      for(const t of both){
        const v=z+t*1.775,h=ground(u,v)-.184;
        k.box(u,(h+y)*.5+.12,v,.264,y+.24-h,.268,0x8b8c83);
        k.box(u,y+1.527,v,.138,2.928,.133,metal);
        block(u,h,v,.249,.26,3.532+y-h);
        rod(k,[u,y+2.677,v],[u,y+3.389,z],.048,metal);
      }
      if(i===1||i===3)k.box(u,y+2.625,z,.107,.115,3.76,metal);
    }
    roof(k,x,y,z);
    k.box(x,y-.583,z,13.091,1.178,3.797,0x90785f);
    block(x,y-1.319,z,13.137,3.802,1.371);
    for(const t of both)for(const h of [.577,1.71]){
      k.box(x,y+h,z+t*1.838,13.186,.089,.091,metal);
    }
    yield;
  }
}

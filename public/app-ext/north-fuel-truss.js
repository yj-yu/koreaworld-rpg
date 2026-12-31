import {rod} from './north-moorings.js';

const pale=0xd0d0bd,strut=0xa4a99d;
export function bay({width,arch,height}){
  const rise=x=>arch?Math.max(0,1-(x/5.331)**2)*1.834:0;
  const x=arch?[-width,-8.729,-7.02,-5.331,-4.62,-4,-3.35,-2.68,-2,-1.33,
    -.663,0,.663,1.33,2,2.68,3.35,4,4.62,5.331,7.02,8.729,width]:
    Array.from({length:13},(_,i)=>(i/6-1)*width);
  const z0=height+.964;
  function p(i,z,up){
    const r=rise(x[i]);
    return [x[i],up?z0+r:height+.822*r,z];
  }
  return {x,p,rise,z0};
}

// Every other web leans back toward the nearest column or the crown.
// Transverse trusses share stringers along the full depth of the roof.
export function* cage(k,{depth,col,row,height},{x,p,rise}){
  const lines=[-depth+.058,-row,0,row,depth-.058];
  const tie=(a,b,r=.031,c=strut)=>rod(k,a,b,r,c);
  for(const z of lines){
    for(let i=0;i<x.length;i++){
      tie(p(i,z,false),p(i,z,true));
      if(i){
        tie(p(i-1,z,true),p(i,z,true),.052,pale);
        tie(p(i-1,z,false),p(i,z,false),.048,pale);
        tie(p(i-1,z,i%2),p(i,z,!(i%2)));
      }
      if(!(i%5))yield;
    }
  }
  for(let i=0;i<x.length;i++){
    const end=!i||i===x.length-1;
    tie(p(i,-depth,1),p(i,depth,1),.054);
    if(end||i%2===0){
      tie(p(i,-depth,0),p(i,depth,0),end?.059:.033,pale);
      for(let j=1;j<lines.length;j++){
        const a=lines[j-1],b=lines[j],mid=(a+b)*.5;
        tie(p(i,a,0),p(i,mid,1),.029);
        tie(p(i,mid,1),p(i,b,0),.029);
        if(end)tie(p(i,mid,0),p(i,mid,1));
      }
    }
    if(i%3===0)yield;
  }
  for(const s of [-1,1]){
    const x=s*col;
    k.box(x,height+.008,0,.206,.172,2*depth,pale);
    if(rise(x))for(const v of lines){
      tie([x,height,v],[x,height+rise(x)*.822,v],.072,pale);
    }
    for(const v of [-row,row]){
      k.box(x,height-.047,v,.648,.112,.673,0x9ba499);
      for(const a of [-1,1])tie([x,height-.73,v],[x,height,v+a*.96],.047,pale);
    }
  }
}

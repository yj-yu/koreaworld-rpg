import { slab,grain } from './north-hoeryong-walk-type.js';

const step=2.446;
const edge=[8.115,10.58,13.573,16.566,19.559,21.274];
const tint=[0xc3b7a9,0xc9bcad,0xbdb0a4,0xc7b8a7,0xbeb3a6];

// The inner lip meets the existing walk. Fade down into earth on
// the far side. Keep the cross street and its turning space clear.
export function apron(k,sign,height){
  const from=22.35;
  const lane=pave(k,sign,height,edge,24,from);
  const forecourt=pave(k,sign,height,[...edge.slice(1),23.65,25.719],3,from-3*step);
  return (u,v)=>lane(u,v)??forecourt(u,v);
}

function pave(k,sign,height,edge,rows,start){
  const cols=sign>0?edge:edge.map(x=>-x).reverse();
  const level=(u,v)=>{
    const out=Math.abs(u)===edge.at(-1);
    const end=v===0||v===rows;
    if(Math.abs(u)===8.115)return .267;
    if(rows===3&&v===rows&&Math.abs(u)>=21.274)return .065;
    return out? .065:end? .103:.193;
  };
  const points=Array.from({length:rows+1},(_,j)=>cols.map(u=>{
    const v=start+j*step;
    return [u,height(u,v)+level(u,j),v];
  }));
  k.place(0,0,0,0);
  function skirt(a,b){
    k.face([a[0],a[1]-.412,a[2]],[b[0],b[1]-.412,b[2]],b,a,0x91877c,grain);
  }
  for(let j=0;j<rows;j++){
    const near=points[j],far=points[j+1];
    for(let i=0;i<cols.length-1;i++){
      const stain=tint[(i*2+j*3+Math.floor(j*i/4))%5];
      k.face(far[i],far[i+1],near[i+1],near[i],stain,slab);
      const joint=sign>0?1:cols.length-2;
      if(!j&&(rows===3||i===(sign>0?0:joint)))skirt(near[i+1],near[i]);
      if(j===rows-1&&(rows!==3||Math.abs(near[i][0]+near[i+1][0])>42.55))skirt(far[i],far[i+1]);
    }
    skirt(near[0],far[0]);
    skirt(far.at(-1),near.at(-1));
  }
  // Match the mesh diagonal from far left to near right.
  return (u,v)=>{
    const t=(v-start)/step;
    if(t<0||t>rows||u<cols[0]||u>cols.at(-1))return;
    const j=Math.min(Math.floor(t),rows-1),b=t-j;
    let i=0;
    while(cols[i+1]<u)i++;
    const a=(u-cols[i])/(cols[i+1]-cols[i]);
    const lo=points[j][i][1],hi=points[j+1][i+1][1];
    const l=points[j+1][i][1],r=points[j][i+1][1];
    return a+b<=1?lo+(l-lo)*b+(r-lo)*a:hi+(l-hi)*(1-a)+(r-hi)*(1-b);
  };
}

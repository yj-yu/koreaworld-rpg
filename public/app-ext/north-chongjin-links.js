import {paving,soot} from './north-chongjin-yard-paint.js';
import {cx,cz} from './north-chongjin-circle.js';

// Short links to the existing elevated pavements. Stay under the
// sidewalk at the road end, leaving the traffic lanes unchanged.
function end(k,list,land,x,z,horizontal,width,length){
  const half=width/2,count=Math.ceil(length/.923),step=length/count;
  const height=(u,v)=>land(u,v)+.113;
  const a=x-(horizontal?length:width)/2,b=z-(horizontal?width:length)/2;
  const point=(i,w)=>{
    const u=horizontal?a+i*step:x+w,v=horizontal?z+w:b+i*step;
    return [u,height(u,v),v];
  };
  let left=point(0,-half),right=point(0,half);
  const levels=[[left[1],right[1]]];
  function wall(p,q){
    k.face([p[0],p[1]-.267,p[2]],[q[0],q[1]-.267,q[2]],q,p,0xb3b2a9,soot);
  }
  wall(left,right);
  for(let i=1;i<=count;i++){
    const p=point(i,-half),q=point(i,half);
    k.face(left,p,q,right,0xcfcabc,paving);
    wall(left,p);wall(right,q);
    levels.push([p[1],q[1]]);
    left=p;right=q;
  }
  wall(left,right);
  list.push((u,v)=>{
    const t=(horizontal?u-a:v-b)/step,f=(horizontal?v-b:u-a)/width;
    if(t<0||t>count||f<0||f>1)return;
    const i=Math.min(count-1,Math.floor(t)),m=t-i;
    const [l,r]=levels[i],[p,q]=levels[i+1];
    return m>f?l+(p-l)*m+(q-p)*f:l+(r-l)*f+(q-r)*m;
  });
}
export function* links(k,land,steps){
  const list=[];
  k.place(0,0,0,0);
  end(k,list,land,cx,25.998,false,3.886,.916);
  end(k,list,land,cx,37.492,false,3.886,5.163);
  end(k,list,land,cx,66.393,false,4.971,1.447);
  end(k,list,land,cx,76.312,false,3.886,1.466);
  yield;
  end(k,list,land,-15.924,cz,true,3.842,2.889);
  end(k,list,land,-26.697,cz,true,3.842,1.693);
  end(k,list,land,11.273,cz,true,3.842,2.451);
  end(k,list,land,21.764,cz,true,3.842,1.608);
  steps.push((u,v)=>{
    if(v<25.51||v>77.07||Math.abs(u-cx)>26)return;
    for(const read of list){
      const h=read(u,v);
      if(h!=null)return h;
    }
  });
  yield;
}

const {max,abs,cos,sin}=Math;
export const flood=.043,crest=.193,shoulder=.174,skirt=.49;
function height(edges,x,z){
  let inside=false;
  for(const e of edges){
    if((z<e.z)!==(z<e.v)&&x<e.x+(z-e.z)*e.c/e.s)inside=!inside;
    const a=x-e.x,b=z-e.z,d=a*e.s-b*e.c;
    if(abs(d)>skirt)continue;
    const t=a*e.c+b*e.s;
    if(t<d*e.start||t>e.w+d*e.end)continue;
    const down=max(0,abs(d)-shoulder)/(skirt-shoulder);
    return crest-(crest-(d<0?flood:-.031))*down;
  }
  return inside?flood:undefined;
}

export function tread(site,plots){
  const {x,y,z,angle}=site,r=angle*Math.PI/180,c=cos(r),s=sin(r);
  const live={on:false};
  function floor(X,Z){
    if(!live.on)return;
    const u=c*(X-x)+s*(Z-z),v=c*(Z-z)-s*(X-x);
    if(abs(v)>44)return;
    for(const p of plots){
      const h=height(p.edges,u,v);
      if(h!==undefined)return h+y;
    }
  }
  const range=site.west?113:49;
  return {live,surface:{x0:x-range,z0:z-range,x1:x+range,z1:z+range,floor}};
}

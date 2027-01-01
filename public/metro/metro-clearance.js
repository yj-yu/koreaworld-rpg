// A compact, replaceable index. Station outlines change when detailed
// terrain arrives. The street railway batch can be abandoned mid-build.
export function metroSpace() {
  const cells=new Map(), groups=new Map();
  const cell=x=>Math.floor(x/32);
  function replace(key,segments) {
    const old=groups.get(key);
    if(old) for(const [id,list] of old) {
      const entries=cells.get(id);
      entries.delete(list);
      if(!entries.size) cells.delete(id);
    }
    groups.delete(key);
    if(!segments?.length) return;
    const group=new Map();
    groups.set(key,group);
    for(const [x,z,y,b,c,h,r,top] of segments) {
      const dx=b-x,dz=c-z,dy=h-y, pad=r+12;
      const span={x,z,y,dx,dz,dy,r,top,length:dx*dx+dz*dz || 1};
      for(let i=cell(Math.min(x,b)-pad);i<=cell(Math.max(x,b)+pad);i++)
        for(let j=cell(Math.min(z,c)-pad);j<=cell(Math.max(z,c)+pad);j++) {
          const id=i*65536+j;
          let list=group.get(id);
          if(!list){
            group.set(id,list=[]);
            if(!cells.has(id))cells.set(id,new Set());
            cells.get(id).add(list);
          }
          list.push(span);
        }
    }
  }
  function hits(x,z,y,height,radius,stationOnly=false){
    const groups=cells.get(cell(x)*65536+cell(z));
    if(!groups)return false;
    for(const list of groups)for(const s of list){
      if(stationOnly && !s.top)continue;
      const u=x-s.x,v=z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)/s.length));
      const low=s.y+t*s.dy;
      if(y+height<low || y>low+(s.top||9))continue;
      if((u-t*s.dx)**2+(v-t*s.dz)**2<(s.r+radius)**2)return true;
    }
    return false;
  }
  return {replace,hits};
}

// Use the full footing, including its cap, against both lanes and doorways.
export function pierClear(x,z,r,roads) {
  for(const {ax,az,bx,bz,w} of roads) {
    const dx=bx-ax,dz=bz-az,u=x-ax,v=z-az;
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
    if((u-dx*t)**2+(v-dz*t)**2<(w/2+r+.25)**2)return false;
  }
  return true;
}
export function pierSite(streamer,x,z,y,r) {
  if(streamer?.rail?.metro?.hits(x,z,y-60,61,r,true))return false;
  return pierClear(x,z,r,streamer?.roadSegsAround?.(x,z,28,5)||[]);
}

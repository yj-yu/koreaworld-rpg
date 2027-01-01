// Count the original access roads before the worker splits a way at
// runway and deck edges. Paint only a matching width on dry land.
export function fit(ways,list){
  let n=0,i=0;
  for(const r of ways){
    if(r.c!==5)continue;
    const q=list[i];
    if(n++!==(q>>>7))continue;
    if(!(r.flags&1)&&r.flags>>6!==1&&Math.round(r.w*10)===20+((q>>2)&31))r.trackBed=q&3;
    if(++i===list.length)return;
  }
}


// Bank cuts can insert vertices anywhere inside a strip. Mark the
// connected faces after the road fitter is finished. A coincident
// courtyard or bridge does not share the strip's vertex indices.
function attached(road,ribbons){
  const id=new Uint8Array(road.detail.length),a=road.idx;
  for(const [start,n,kind,w]of ribbons)id.fill(kind*64+Math.round(w*10),start,start+n);
  let more;
  do{
    more=false;
    for(let j=0;j<a.length;j+=3){
      const i=a[j],k=a[j+1],l=a[j+2],v=id[i]||id[k]||id[l];
      if(v&&(!id[i]||!id[k]||!id[l])){
        id[i]=id[k]=id[l]=v;more=true;
      }
    }
  }while(more);
  return id;
}


const earth=[.552,.364,.201],chips=[.435,.39,.303],sand=[.746,.576,.32];
// Paint faces only after the terrain fitter has finished inserting
// vertices. Keep every position, triangle, normal and collision surface.
export function tread(road,ribbons){
  const id=attached(road,ribbons);
  for(let i=0;i<id.length;i++){
    const value=id[i];
    if(!value)continue;
    const kind=value>>6;
    road.col.set(kind===1?earth:kind===2?chips:sand,3*i);
    road.detail[i]=(value&63)/500;
    road.uv[2*i+1]=-16-kind;
  }
}

// The first word gives a road vertex (20 bits), side, material and
// signed millimetres above that vertex. The second gives two centimetre
// offsets and two slope components, each a signed byte. Quantise before
// sampling so a root planted on a diagonal stays on the correct face.
function rand(x,z){
  let q=Math.imul(x,0x4c523b35)^Math.imul(z,0x5ab18e5b);
  q=Math.imul(q^(q>>>15),0x45d9f3b);
  return ((q^(q>>>16))>>>0)/4294967296;
}

export function verge(road,transfers,ribbons,ht,onRoad,house){
  const p=road.pos,markers=[];
  const {round,abs,hypot,fround}=Math;
  for(const [first,n,kind,w,wi] of ribbons){
    for(let i=first+2;i<first+n-2&&i<1048576;i+=2){
      const j=i*3;
      const ax=p[j],az=p[j+2],bx=p[j+3],bz=p[j+5];
      const l=hypot(ax-bx,az-bz);
      if(l<w*.82||l>w*1.23)continue;
      const nx=(ax-bx)/l,nz=(az-bz)/l;
      for(const s of [-1,1]){
        const a=s>0?j:j+3,x=p[a],z=p[a+2];
        const cover=ht(x,z,1);
        if(cover===3||onRoad(x,z,.91,7,wi)||house(x,z))continue;
        const green=cover===11||cover===1||cover===2;
        const grass=green&&kind!==3;
        const u=round(x*10),v=round(z*10),seed=rand(u,v);
        if(grass&&seed<.11)continue;
        const count=grass&&seed>.46?2:1;
        for(let k=0;k<count;k++){
          const pad=grass?.18+.41*rand(u+81*k,v+7):-.34;
          const along=grass?(k?1:-1)*(.06+.74*rand(v+47*k,u-17)):0;
          const dx=round((s*nx*pad+nz*along)*100),dz=round((s*nz*pad-nx*along)*100);
          const px=fround(x+.01*dx),pz=fround(z+.01*dz);
          if(ht(px,pz,1)===3||house(px,pz)||onRoad(px,pz,.43,7,wi))continue;
          const y=ht(px,pz);
          const dy=grass?y-p[a+1]:(p[a+1]-p[a+1+(s>0?3:-3)])*pad/l;
          const rise=round(dy*1000);
          if(abs(rise)>511||abs(p[a+1]+dy-y)>.21)continue;
          const gx=round((ht(px+.25,pz)-ht(px-.25,pz))*400);
          const gz=round((ht(px,pz+.25)-ht(px,pz-.25))*400);
          if(abs(gx)>127||abs(gz)>127)continue;
          markers.push(i|(s<0?1<<20:0)|(grass?1<<21:0)|(rise<<22),
            (dx&255)|((dz&255)<<8)|((gx&255)<<16)|(gz<<24));
        }
      }
    }
  }
  if(markers.length){
    road.verge=new Uint32Array(markers);
    transfers.push(road.verge.buffer);
  }
}

// The airfield cut can split a single road into several strips.
// Keep the identity of those point arrays. A road meeting the same
// coordinates from the opposite direction must not pick up its marks.
export function traces(roads,list){
  fit(roads,list);
  const beds=new WeakMap();
  for(const r of roads)if(r.trackBed){
    r.trace=parts=>{for(const pts of parts)beds.set(pts,r.trackBed);};
  }
  return ways=>{
    const starts=new WeakMap(),ribbons=[];
    ways.forEach(({pts,c,b,w},wi)=>{
      const kind=beds.get(pts);
      if(kind&&c===5&&!b&&pts.length>1)starts.set(pts[0],[kind,w,wi]);
    });
    return {
      add(P,start,n){
        // Densifying the path preserves its first point. These narrow
        // ribbons have exactly two vertices at each station.
        const tag=starts.get(P[0]);
        if(tag&&n===P.length*2){
          ribbons.push([start,n,...tag]);
          starts.delete(P[0]);
        }
      },
      end(road,transfers,ht,onRoad,house){
        if(!ribbons.length)return;
        tread(road,ribbons);
        verge(road,transfers,ribbons,ht,onRoad,house);
      }
    };
  };
}

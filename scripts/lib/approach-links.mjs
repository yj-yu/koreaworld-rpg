// Fit directions only where the surveyed A2 paths give a consistent vote.
// The drawing order in the address file has no traffic meaning.
import { readFileSync } from 'node:fs';
const dir=new URL('../../public/data/hd/',import.meta.url);
const {floor,abs,min,max,hypot}=Math;
const key=(i,j)=>i*131072+j;

export function laneSurvey({ withStops = false } = {}) {
  const ids=JSON.parse(readFileSync(new URL('index.json',dir)));
  const cache=new Map();
  return function at(x,z) {
    const i=floor(x/2000),j=floor(z/2000),id=i+'_'+j;
    if(!ids[id])return;
    if(cache.has(id))return cache.get(id);
    const b=readFileSync(new URL(id+'.bin',dir));
    if(b.readUInt32BE(0)!==0x48445231)throw Error('Invalid HDR1');
    let o=28;
    for(const [k,n] of [4,3,5,5].entries())o+=b.readUInt32LE(4+k*4)*n*2;
    const num=b.readUInt32LE(20),grid=new Map();
    function add(o, stop) {
      const x=i*2000+b.readInt16LE(o)/10,z=j*2000+b.readInt16LE(o+2)/10;
      const X=i*2000+b.readInt16LE(o+4)/10,Z=j*2000+b.readInt16LE(o+6)/10;
      const d=hypot(X-x,Z-z);
      if(d<.5 || stop && d<2)return;
      const s={x,z,X,Z,ux:(X-x)/d,uz:(Z-z)/d,d,lane:stop ? 0 : b.readInt16LE(o+8)};
      if(stop)s.stop=true;
      for(let a=floor((min(x,X)-8)/24);a<=floor((max(x,X)+8)/24);a++)
        for(let h=floor((min(z,Z)-8)/24);h<=floor((max(z,Z)+8)/24);h++) {
          const k=key(a,h);
          if(!grid.has(k))grid.set(k,[]);
          grid.get(k).push(s);
        }
    }
    for(let t=0;t<num;t++,o+=12)add(o,false);
    if(withStops)for(let t=0;t<b.readUInt32LE(4);t++)add(28+t*8,true);
    cache.set(id,grid);
    if(cache.size>16)cache.delete(cache.keys().next().value);
    return grid;
  };
}

// HDR1 assigns each link (up to 40 m) and stop line (52 m) by its midpoint.
// A search disk near a seam can intersect links from multiple tiles.
export function linksAround(survey, x, z, radius) {
  const links = new Set(), reach = radius + 27;
  for (let i = floor((x-reach)/2000); i <= floor((x+reach)/2000); i++) {
    for (let j = floor((z-reach)/2000); j <= floor((z+reach)/2000); j++) {
      const grid = survey(i*2000, j*2000);
      if (!grid) continue;
      for (let a = floor((x-radius)/24); a <= floor((x+radius)/24); a++) {
        for (let b = floor((z-radius)/24); b <= floor((z+radius)/24); b++) {
          const list = grid.get(key(a,b));
          if (list) for (const link of list) links.add(link);
        }
      }
    }
  }
  return links;
}

// Follow only an uninterrupted, single-lane chain. Stop on a fork, a
// break in the survey or an unexpected length. Coordinates are in HDR1
// decimetres, so nearby parallel exits cannot be snapped to each other.
export function laneChain(survey,x,z,endX,endZ,length) {
  const pts=[x,z];
  let L=0;
  while(L<=length+1) {
    const at=survey(x,z)?.get(key(floor(x/24),floor(z/24)));
    const links=at?.filter(s=>s.x===x && s.z===z && s.lane===1);
    if(links?.length!==1)return;
    const s=links[0];
    L+=s.d;
    x=s.X;
    z=s.Z;
    pts.push(x,z);
    if(x===endX && z===endZ)return abs(L-length)<1 ? pts : undefined;
  }
}

export function approachDirection({pts:p,width},survey) {
  let L=0,f=0,b=0,other=0;
  const used=new Set();
  for(let i=2;i<p.length;i+=2) {
    const a=p[i-2],h=p[i-1],dx=p[i]-a,dz=p[i+1]-h,d=hypot(dx,dz);
    const n=Math.ceil(d/4);
    L+=d;
    for(let j=0;j<n;j++) {
      const x=a+dx*(j+.5)/n,z=h+dz*(j+.5)/n;
      const list=survey(x,z)?.get(key(floor(x/24),floor(z/24)));
      if(!list)continue;
      let forward=false,back=false,extra=false;
      for(const s of list) {
        const dot=dx*s.ux+dz*s.uz;
        if(abs(dot)<.94*d)continue;
        const u=x-s.x,v=z-s.z,t=u*s.ux+v*s.uz;
        if(t<-.5 || t>s.d+.5 || abs(u*s.uz-v*s.ux)>min(5.5,width*.5+1))continue;
        if(s.lane!==1)extra=true;
        if(dot>0)forward=true;else back=true;
        used.add(s);
      }
      if(forward)f+=d/n;
      if(back)b+=d/n;
      if(extra)other+=d/n;
    }
  }
  const strong=used.size>=2 && max(f,b)>=max(24,.65*L) && min(f,b)<1 && other<1;
  return {L,f,b,other,links:used.size,sign:strong?(f>b?1:-1):0};
}

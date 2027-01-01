// Estimate distant rows of lights on the major roads along each bank.
// Coordinates and widths come from the local map. Mounting height and
// spacing are estimates. Do not extend a row over an inlet or a side road.
import { readFileSync, existsSync } from 'node:fs';
import { decodeTerrainTile } from '../../src/chunk-format.js';
import { sampleTri } from '../../src/streamer.js';

export function bankLighting(spine,origin,mapRoads) {
  let s=0;
  const centre=spine.map(([lat,lon,w])=>[(lon-origin.lon)*origin.kx,(origin.lat-lat)*origin.kz,w]);
  const segments=centre.slice(1).map(([x,z,w],i)=>{
    const [x0,z0,width]=centre[i];
    const length=Math.hypot(x-x0,z-z0);
    const seg={x0,z0,width,ux:(x-x0)/length,uz:(z-z0)/length,length,s,dw:w-width};
    s+=length;
    return seg;
  });
  // Same cross sections as the mesh in hanriver.js. The third coordinate
  // tracks metres along the river, used below for the lookup on each bank.
  const axes=centre.map(([, ,width],i)=>{
    const a=centre[Math.max(i-1,0)],b=centre[Math.min(centre.length-1,i+1)];
    const x=b[0]-a[0],z=b[1]-a[1],scale=width/Math.hypot(x,z);
    return [-z*scale,x*scale,segments[i]?.s??s];
  });
  const cache=new Map();
  function terrain(x,z) {
    const tile=Math.floor(x/1000)+'_'+Math.floor(z/1000);
    if(!cache.has(tile)) {
      const file=new URL('../../public/chunks/height_'+tile+'.bin',import.meta.url);
      cache.set(tile,existsSync(file)?decodeTerrainTile(readFileSync(file)):null);
    }
    const t=cache.get(tile);
    return t?sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover):0;
  }
  const banks=[new Map(),new Map()];
  function deposit(x,z,dx,dz,kind) {
    let best=1300,section;
    for(const seg of segments) {
      const u=x-seg.x0,v=z-seg.z0;
      const t=Math.max(0,Math.min(seg.length,u*seg.ux+v*seg.uz));
      const d=(u-seg.ux*t)**2+(v-seg.uz*t)**2;
      if(d<best*best) { best=Math.sqrt(d); section=seg; }
    }
    if(!section)return;
    const {x0,z0,width,ux,uz,length,s,dw}=section;
    const along=Math.max(0,Math.min(length,(x-x0)*ux+(z-z0)*uz)), side=(z-z0)*ux-(x-x0)*uz;
    const gap=best-(width+dw*along/length)/2;
    const turn=Math.abs(dx*uz-dz*ux);
    if(turn>.58 || gap< -130 || gap>360)return;
    const bank=banks[+(side>0)], key=Math.floor((s+along)/70);
    const score=Math.abs(gap-75)+kind*62+turn*165;
    if(bank.has(key) && bank.get(key).score<=score)return;
    // A road carried over the edge of the river runs level with the bank beside it.
    let y=terrain(x,z);
    if(y<=4)for(const r of [20,40,60])for(let k=0;y<=4 && k<8;k++)y=terrain(x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4));
    if(y>4 && y<30)bank.set(key,{score,p:[Math.round(x),Math.round(y+8),Math.round(z)]});
  }
  for(const [kind,,...p] of mapRoads) {
    for(let i=2;i<p.length;i+=2) {
      const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z;
      const len=Math.hypot(dx,dz);
      if(!len || Math.abs(z)>8500)continue;
      const count=Math.ceil(len/36);
      for(let j=0;j<count;j++)deposit(x+dx*j/count,z+dz*j/count,dx/len,dz/len,kind);
    }
  }
  // Keep the longest nearly straight chains. Split on bends or large
  // changes of grade. The small gaps between carriageways should stay dark.
  const rows=[];
  for(const [side,bank] of banks.entries()) {
    const keys=[...bank.keys()].sort((a,b)=>a-b);
    const points=keys.map(k=>bank.get(k).p);
    const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
    const valid=(i,j)=>{
      const a=points[i],b=points[j],d=distance(a,b);
      if(d<12 || d>720 || distance(points[j-1],b)>152)return false;
      for(let k=i+1;k<j;k++) {
        const p=points[k],t=distance(a,p)/d;
        if(Math.abs((p[0]-a[0])*(b[2]-a[2])-(p[2]-a[2])*(b[0]-a[0]))>d*18 ||
           Math.abs(p[1]-a[1]-(b[1]-a[1])*t)>5)return false;
      }
      for(let m=20;m<d;m+=36) {
        const h=terrain(a[0]+(b[0]-a[0])*m/d,a[2]+(b[2]-a[2])*m/d);
        if(h<4 || Math.abs(h+8-a[1]-(b[1]-a[1])*m/d)>7)return false;
      }
      return true;
    };
    for(let i=0;i<points.length-1;) {
      let j=i;
      while(j+1<points.length && valid(i,j+1))j++;
      const a=points[i],b=points[j],d=distance(a,b);
      if(d>=80)rows.push({d,a,b,side,mid:35*(keys[i]+keys[j]+1)});
      i=Math.max(i+1,j);
    }
  }
  // In the water pass, interpolate a starting row for each bank at
  // each cross section. The fragment only intersects neighbouring rows.
  const sorted=rows.sort((a,b)=>b.d-a.d).slice(0,128).sort((a,b)=>a.side-b.side || a.mid-b.mid);
  const split=sorted.findIndex(p=>p.side===1);
  const near=(s,side)=>{
    const first=side?split:0, end=side?sorted.length:split;
    let i=first;
    while(i<end-1 && sorted[i].mid<s)i++;
    if(i===first || s>sorted[i].mid)return i;
    return i-(sorted[i].mid-s)/(sorted[i].mid-sorted[i-1].mid);
  };
  return {
    sections:axes.map(([x,z,s])=>[x,z,near(s,0),near(s,1)]),
    shore:sorted.map(({a,b})=>[a,b]), split
  };
}

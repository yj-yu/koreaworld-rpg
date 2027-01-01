// Road footprint polygons from the address map, TL_SPRD_RW (EPSG:5179).
// Stream one province at a time. Index only requested neighbourhoods. This
// layer describes a road footprint, with no lane, level or direction field.
import fs from 'node:fs';
import {join} from 'node:path';
import {readDbfHeader,utmkToXZ} from './road-projection.mjs';

const {abs,min,max,floor}=Math;
const cell=x=>floor(x/100),key=(i,j)=>i*65536+j;
function each(x,z,X,Z,visit) {
  for(let i=cell(x);i<=cell(X);i++)for(let j=cell(z);j<=cell(Z);j++)if(visit(key(i,j)))return true;
  return false;
}

export function surfaceGrid() {
  const cells=new Map();
  function include(x,z,r=32) {
    each(x-r,z-r,x+r,z+r,k=>{if(!cells.has(k))cells.set(k,[]);});
  }
  function add(rings) {
    let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
    for(const q of rings)for(let i=0;i<q.length;i+=2) {
      x=min(x,q[i]);X=max(X,q[i]);z=min(z,q[i+1]);Z=max(Z,q[i+1]);
    }
    const poly={rings,x,z,X,Z};
    each(x,z,X,Z,k=>{cells.get(k)?.push(poly);});
  }
  function read(dir) {
    const stats={regions:0,records:0,indexed:0};
    for(const name of fs.readdirSync(dir).filter(n=>/^\d{5}$/.test(n)).sort()) {
      const get=ext=>fs.readFileSync(join(dir,name,'TL_SPRD_RW.'+ext));
      const shp=get('shp'),dbf=get('dbf'),{hdrLen,recLen,nRec,fields}=readDbfHeader(dbf);
      if(!fields.RW_SN || shp.readUInt32BE(0)!==9994 || shp.readUInt32BE(24)*2!==shp.length ||
          shp.readUInt32LE(32)!==5 || dbf.length<hdrLen+nRec*recLen)throw Error('Invalid TL_SPRD_RW');
      let n=0;
      for(let at=100;at<shp.length;n++) {
        const p=at+8;
        at=p+shp.readUInt32BE(at+4)*2;
        if(at>shp.length || n>=nRec)throw Error('Truncated road footprint');
        if(dbf[hdrLen+recLen*n]===42 || shp.readUInt32LE(p)===0)continue;
        const A=shp.readDoubleLE(p+4),B=shp.readDoubleLE(p+12),C=shp.readDoubleLE(p+20),D=shp.readDoubleLE(p+28);
        const [x,z]=utmkToXZ((A+C)/2,(B+D)/2),r=.6*(C-A+D-B)+1;
        if(!each(x-r,z-r,x+r,z+r,k=>cells.has(k)))continue;
        const parts=shp.readUInt32LE(p+36),length=shp.readUInt32LE(p+40),start=p+44+parts*4;
        if(!parts || start+16*length>at)throw Error('Invalid road footprint');
        const rings=[];
        for(let j=0;j<parts;j++) {
          const i=shp.readUInt32LE(p+44+j*4),end=j+1===parts?length:shp.readUInt32LE(p+48+j*4);
          if(end>length || end-i<4)throw Error('Invalid road ring');
          const points=[];
          for(let q=start+i*16;q<start+end*16;q+=16)
            points.push(...utmkToXZ(shp.readDoubleLE(q),shp.readDoubleLE(q+8)));
          rings.push(points);
        }
        add(rings);
        stats.indexed++;
      }
      if(n!==nRec)throw Error('Road footprint record count mismatch');
      stats.regions++;
      stats.records+=n;
    }
    if(!stats.regions)throw Error('No TL_SPRD_RW provinces');
    return stats;
  }
  function near(x,z,r,visit) {
    const seen=new Set();
    each(x-r,z-r,x+r,z+r,k=>{
      for(const a of cells.get(k)||[]) {
        if(seen.has(a) || a.X<x-r || a.x>x+r || a.Z<z-r || a.z>z+r)continue;
        seen.add(a);
        visit(a.rings);
      }
    });
  }
  // Return all footprint slices on the perpendicular, sorted from left
  // to right. Even-odd winding respects holes and divided carriageways.
  function sections(x,z,u,v,range=40) {
    const spans=[];
    near(x,z,range,rings=>{
      const hits=[];
      for(const a of rings) {
        let f=(a.at(-2)-x)*u+(a.at(-1)-z)*v;
        for(let i=0,j=a.length-2;i<a.length;j=i,i+=2) {
          const g=(a[i]-x)*u+(a[i+1]-z)*v;
          if((f>0)!==(g>0)) {
            const t=f/(f-g);
            hits.push((a[j+1]-z+t*(a[i+1]-a[j+1]))*u-(a[j]-x+t*(a[i]-a[j]))*v);
          }
          f=g;
        }
      }
      hits.sort((a,b)=>a-b);
      for(let i=1;i<hits.length;i+=2)if(hits[i]>=-range && hits[i-1]<=range)spans.push([hits[i-1],hits[i]]);
    });
    const joined=[];
    for(const a of spans.sort((a,b)=>a[0]-b[0])) {
      const b=joined.at(-1);
      if(!b || a[0]>b[1]+.08)joined.push(a);
      else b[1]=max(a[1],b[1]);
    }
    return joined;
  }
  return {include,add,read,near,sections};
}

// N3A_A0070000, Korea 2000 Unified CS. Keep the rings, including holes.
// A rectangular index is a candidate search only. A road crossing under
// a diagonal viaduct can be well inside the rectangle for over a kilometre.
import fs from 'node:fs';
import { unzipSync } from 'three/addons/libs/fflate.module.js';
import { utmkToXZ, readDbfHeader, dbfStr } from './road-projection.mjs';

const {abs, floor, max, min, hypot}=Math;

// Principal direction of the outline, weighted by edge length so a dense
// survey of just one end does not rotate it. Do not infer a direction for a
// square deck or a curved road whose enclosing rectangle is mostly empty.
export function outline(rings,length=0,width=0) {
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  let xx=0,xz=0,zz=0,cx=0,cz=0,weight=0,area=0;
  const X=rings[0][0],Z=rings[0][1];
  for(const p of rings) {
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
      x0=min(x0,p[i]); z0=min(z0,p[i+1]); x1=max(x1,p[i]); z1=max(z1,p[i+1]);
      const a=p[j]-X,b=p[j+1]-Z,x=p[i]-X,z=p[i+1]-Z;
      const d=hypot(x-a,z-b);
      weight+=d; cx+=d*(a+x)/2; cz+=d*(b+z)/2;
      xx+=d*(a*a+a*x+x*x)/3;
      zz+=d*(b*b+b*z+z*z)/3;
      xz+=d*(2*(a*b+x*z)+a*z+x*b)/6;
      area+=(a*z-b*x)/2;
    }
  }
  xx-=cx*cx/weight; zz-=cz*cz/weight; xz-=cx*cz/weight;
  const angle=.5*Math.atan2(2*xz,xx-zz);
  let u=Math.cos(angle),v=Math.sin(angle);
  let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity;
  for(const p of rings)for(let i=0;i<p.length;i+=2) {
    const x=p[i]-X,z=p[i+1]-Z,a=x*u+z*v,b=z*u-x*v;
    a0=min(a,a0); a1=max(a,a1); b0=min(b,b0); b1=max(b,b1);
  }
  const L=a1-a0,W=b1-b0;
  if(!(L>1.6*W && abs(area)>.48*L*W))u=v=0;
  else if(width>length && length>0)[u,v]=[-v,u];
  return {rings,x0,z0,x1,z1,u,v,length,width};
}

const cell=(i,j)=>i*65536+j;
const q=a=>floor(a/100);

export function outlineGrid() {
  const grid=new Map();
  function add(b) {
    for(let i=q(b.x0);i<=q(b.x1);i++)for(let j=q(b.z0);j<=q(b.z1);j++) {
      const k=cell(i,j);
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(b);
    }
  }
  let stamp=0;
  function near(x,z,X,Z,pad,visit) {
    const lo=min(x,X)-pad,hi=max(x,X)+pad,bottom=min(z,Z)-pad,top=max(z,Z)+pad;
    stamp++;
    for(let i=q(lo);i<=q(hi);i++)for(let j=q(bottom);j<=q(top);j++) {
      const list=grid.get(cell(i,j));
      if(list)for(const b of list) {
        if(b.stamp===stamp)continue;
        b.stamp=stamp;
        if(b.x0<=hi && b.x1>=lo && b.z0<=top && b.z1>=bottom)visit(b);
      }
    }
  }
  return {add,near};
}

export function loadBridgeOutlines(path) {
  const wanted=/^(?:.*\/)?N3A_A0070000\.(?:shp|dbf)$/i;
  const files=unzipSync(fs.readFileSync(path),{filter:f=>wanted.test(f.name)});
  const file=ext=>Buffer.from(files[Object.keys(files).find(k=>k.toLowerCase().endsWith(ext))]);
  const shp=file('.shp'),dbf=file('.dbf'),{fields:f,hdrLen,recLen,nRec}=readDbfHeader(dbf);
  if(!f.KIND || !f.LENG || !f.WIDT || shp.readUInt32BE(0)!==9994 ||
     shp.readUInt32BE(24)*2!==shp.length)throw Error('Invalid N3A_A0070000');
  const grid=outlineGrid();
  let k=0,count=0;
  for(let at=100;at<shp.length;k++) {
    const end=at+8+2*shp.readUInt32BE(at+4),s=at+8,r=hdrLen+k*recLen;
    at=end;
    if(end>shp.length || k>=nRec)throw Error('Truncated bridge data');
    // BRK002 footbridges and BRK003 railway bridges carry no cars.
    if(dbf[r]===42 || dbfStr(dbf,r,f.KIND)!=='BRK001' || !shp.readInt32LE(s))continue;
    if(![5,15,25].includes(shp.readInt32LE(s)))throw Error('Expected bridge polygons');
    const parts=shp.readInt32LE(s+36),n=shp.readInt32LE(s+40),base=s+44+parts*4;
    if(parts<1 || n<4 || base+16*n>end)throw Error('Invalid bridge geometry');
    const rings=[];
    for(let j=0;j<parts;j++) {
      const start=shp.readInt32LE(s+44+4*j),stop=j+1<parts?shp.readInt32LE(s+48+4*j):n;
      if(start<0 || stop>n || stop-start<4)throw Error('Invalid bridge ring');
      const p=new Float64Array(2*(stop-start));
      for(let i=start;i<stop;i++) {
        const t=base+16*i;
        const [x,z]=utmkToXZ(shp.readDoubleLE(t),shp.readDoubleLE(t+8));
        p[(i-start)*2]=x; p[(i-start)*2+1]=z;
      }
      rings.push(p);
    }
    const b=outline(rings,+dbfStr(dbf,r,f.LENG),+dbfStr(dbf,r,f.WIDT));
    if(!(b.x1>b.x0 && b.z1>b.z0 && b.x1-b.x0<20000 && b.z1-b.z0<20000))
      throw Error('Invalid bridge extent at '+k);
    grid.add(b);
    count++;
  }
  if(nRec!==k || !count)throw Error('Bridge shape and attribute counts differ');
  return {...grid,count,records:k};
}

// Intersect a unit-speed path with the polygon using the even-odd rule in
// path coordinates. Do not treat the gap between two crossings as a deck.
// A parallel edge very close to a mapped two-way centreline is evidence
// for the median of two adjacent decks, never for a new elevated crossing.
export function deckSpans(grid,x,z,X,Z,w,prior) {
  const dx=X-x,dz=Z-z,L=hypot(dx,dz);
  const spans=[];
  if(!(L>.1))return spans;
  const u=dx/L,v=dz/L,pad=prior?min(9,3+w*.28):0;
  grid.near(x,z,X,Z,pad,b=>{
    const known=b.u!==0 || b.v!==0,dot=abs(u*b.u+v*b.v);
    // A diagonal ramp can be inside the index rectangle of the much
    // wider road it crosses. Do not transfer its level to that road.
    if(known && dot<(b.width>0 && b.width<w*.55?.93:.79) || !prior && (!known || dot<.96))return;
    const cuts=[];
    const sides=[];
    for(const p of b.rings) {
      let a=(p[0]-x)*u+(p[1]-z)*v,c=(p[1]-z)*u-(p[0]-x)*v;
      for(let i=2;i<p.length;i+=2) {
        const A=(p[i]-x)*u+(p[i+1]-z)*v,C=(p[i+1]-z)*u-(p[i]-x)*v;
        if((c>0)!==(C>0))cuts.push(a-c*(A-a)/(C-c));
        if(prior && abs(c)<=pad && abs(C)<=pad && abs(A-a)>2*abs(C-c)) {
          const l=max(0,min(a,A)),r=min(L,max(a,A));
          if(r>l)sides.push([l,r]);
        }
        a=A;c=C;
      }
    }
    cuts.sort((a,b)=>a-b);
    let found=false;
    for(let i=1;i<cuts.length;i+=2) {
      const a=max(0,cuts[i-1]),c=min(L,cuts[i]),s=c-a;
      if(s<.1)continue;
      // Adding a new bridge requires a sustained match along a directed
      // road deck. A short, ambiguous overlap keeps the old ground level.
      if(!prior && (s<max(28,1.4*w) || b.width>0 && b.width<w*.42 ||
                    s<min(.65*b.length,.8*L)))continue;
      spans.push([a,c]);
      found=true;
    }
    if(!found && sides.some(([a,c])=>c-a>=min(.5*L,5)))spans.push(...sides);
  });
  return spans.sort((a,b)=>a[0]-b[0]);
}

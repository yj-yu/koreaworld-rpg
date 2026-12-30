// node scripts/fit-mojeongyo-crossings.mjs
// Refit the two banks of the Mojeongyo intersection on the actual game
// ribbons. HDR1 holds opposing strips in separate boxes. Their bearings,
// offsets and widths differ. A shader period depends on the half-width.
// Align both halves on a common axis. Keep any gap wider than quantisation.
// Reads baked data only. Leave the shared traffic survey intact. Walkers use the fitted mesh.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { decodeChunk } from '../src/chunk-decode.js';
import { hdNear } from '../public/traffic-ext/hd-roads.js';
import { paintKey } from '../public/traffic-ext/paint-key.js';
import { medianSignature } from '../public/structs/road-paint.js';

const round=x=>Math.round(x*1e6)/1e6;
export function fitMojeongyo(ch,hd) {
  assert.equal(medianSignature(ch,hd),3402734698,'review the Mojeongyo survey and roads');
  const roads=new Map(ch.roads.map(r=>[paintKey(r.c,r.w,r.flags,r.pts),r]));
  const crossings={},stops={};
  // South bank west, east. North bank east, west. Outgoing north, incoming south.
  for(const [first,key,stop] of [
    [3,659634122,12],[5,933957006],[7,3677669518,18],
    [9,1747448790],[12,2838513401],[14,2185758475,16]
  ]) {
    const {pts,w,c,flags}=roads.get(key);
    assert.ok(c===2 && flags===2);
    // the middle of the crossing on the road, and the way the road runs there
    const X0=(hd.crossings[first][0]+hd.crossings[first+1][0])/2,Z0=(hd.crossings[first][1]+hd.crossings[first+1][1])/2;
    let best=1e9,x,z,u,v;
    for(let i=2;i<pts.length;i+=2) {
      const dx=pts[i]-pts[i-2],dz=pts[i+1]-pts[i-1],n=Math.hypot(dx,dz);
      const t=Math.max(0,Math.min(1,((X0-pts[i-2])*dx+(Z0-pts[i-1])*dz)/(n*n)));
      const X=pts[i-2]+dx*t,Z=pts[i-1]+dz*t,d=Math.hypot(X-X0,Z-Z0);
      if(d<best) { best=d;x=X;z=Z;u=dx/n;v=dz/n; }
    }
    const along=(X,Z)=>(X-x)*u+(Z-z)*v;
    const point=(s,t=0)=>[x+u*s+v*t,z+v*s-u*t];
    const parts=[first,first+1].map(i=>{
      const [X,Z,U,V,,h]=hd.crossings[i];
      assert.ok(Math.abs(u*U+v*V)>.995 && Math.abs((X-x)*v-(Z-z)*u)<4.2);
      const s=along(X,Z);
      return [s-h,s+h,i];
    }).sort((a,b)=>a[0]-b[0]);
    const box=(lo,hi)=>[...point((lo+hi)/2),u,v,w/2,(hi-lo)/2].map(round);
    const [[lo,m,i],[n,hi,j]]=parts;
    assert.ok(n-m>-.13 && n-m<.55);
    if(n-m<=.1) {
      crossings[first]=box(lo,hi);
      crossings[first+1]=null;
    } else {
      crossings[i]=box(lo,m);
      crossings[j]=box(n,hi);
    }
    if(stop!=null) {
      const [X,Z,Y,W]=hd.stops[stop];
      const s=along((X+Y)/2,(Z+W)/2),r=w/2-.5;
      assert.ok(s<lo-1 && Math.abs(along(X,Z)-along(Y,W))<.3);
      stops[stop]=[...point(s,-r),...point(s,r)].map(round);
    }
  }
  return {crossings,stops};
}

// Print a candidate for workZone() without editing the shared tile.
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root=new URL('../public/',import.meta.url);
  globalThis.fetch=async url=>{
    assert.ok(url.href.startsWith(root.href));
    return new Response(readFileSync(url));
  };
  const ch=decodeChunk(new Uint8Array(readFileSync(new URL('chunks/c_0_-1.bin',root))).buffer);
  const hd=await hdNear(250,-250,250);
  console.log(JSON.stringify(fitMojeongyo(ch,hd)));
}

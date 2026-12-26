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
  // The 0,-1 tile includes the refitted service bend behind Gwangtonggwan.
  // The six road keys and the crossing and stop fits below did not change.
  assert.equal(medianSignature(ch,hd),237301236,'review the Mojeongyo survey and roads');
  const roads=new Map(ch.roads.map(r=>[paintKey(r.c,r.w,r.flags,r.pts),r]));
  const crossings={},stops={};
  // South bank west, east. North bank east, west. Outgoing north, incoming south.
  for(const [first,key,k,stop] of [
    [3,4031862100,1,12],[5,3847950938,1],[7,1565189767,1,18],
    [9,1056555228,1],[12,4157107755,0],[14,4131417826,1,16]
  ]) {
    const {pts,w,c,flags}=roads.get(key);
    assert.ok(c===2 && flags===2);
    const x=pts[2*k],z=pts[2*k+1];
    const dir=i=>{
      const dx=pts[2*i+2]-pts[2*i],dz=pts[2*i+3]-pts[2*i+1],n=Math.hypot(dx,dz);
      return [dx/n,dz/n];
    };
    const [a,b]=dir(k),[p,q]=dir(Math.max(0,k-1)),l=Math.hypot(a+p,b+q);
    const u=(a+p)/l,v=(b+q)/l;
    const along=(X,Z)=>(X-x)*u+(Z-z)*v;
    const point=(s,t=0)=>[x+u*s+v*t,z+v*s-u*t];
    const parts=[first,first+1].map(i=>{
      const [X,Z,U,V,,h]=hd.crossings[i];
      assert.ok(Math.abs(u*U+v*V)>.995 && Math.abs((X-x)*v-(Z-z)*u)<2.6);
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

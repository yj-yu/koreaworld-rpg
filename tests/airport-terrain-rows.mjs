import assert from 'node:assert/strict';
import {airports, nearby, distance, grade, point, pavementLevel} from '../public/airports/layout.js';
import {encodeTerrainTile,decodeTerrainTile} from '../src/chunk-format.js';

// Compare every sample, including halo rows and seams, with a full scan
// of the runway, apron, taxiway and terminal footprints.
function check(field,tx,tz,cell,halo,packed=false){
  const n=1000/cell+1+2*halo;
  const heights=Float32Array.from({length:n*n},(_,i)=>i%277-32);
  const cover=Uint8Array.from(heights,(_,i)=>i%16);
  // A flat zero DEM has zero deltas in every HDE2 row.
  if(packed)heights.fill(0);
  const raw=encodeTerrainTile({tx,tz,n,cell,halo,heights,cover});
  if(packed)new Uint8Array(raw)[3]=0x32;
  const before=raw.slice(0),expected=decodeTerrainTile(raw);
  let nearest=Infinity;
  for(let i=0;i<n*n;i++){
    const x=expected.x0+i%n*cell,z=expected.z0+Math.floor(i/n)*cell;
    const d=distance(field.area,x,z);
    nearest=Math.min(nearest,d);
    if(d>=95)continue;
    const f=Math.max(0,(d-22)/73);
    expected.heights[i]=field.y+(expected.heights[i]-field.y)*f*f*(3-2*f);
    if(d<22)expected.cover[i]=d<8?14:2;
  }
  const result=grade(raw,tx,tz,decodeTerrainTile,encodeTerrainTile);
  const label=field.code+' tile '+tx+','+tz+' cell '+cell+' halo '+halo;
  assert.ok(Buffer.from(raw).equals(Buffer.from(before)),label+' unchanged source');
  const normalized=packed?encodeTerrainTile(decodeTerrainTile(result)):result;
  assert.ok(Buffer.from(normalized).equals(Buffer.from(encodeTerrainTile(expected))),label);
  assert.equal(result===raw,nearest>=95,label+' buffer reuse');
  if(result===raw)reused++;
  return nearest;
}

// The wheel fallback runs before the terrain arrives. A corner of the
// eight-metre shoulder can reach farther than eight metres on a world axis.
function checkPavement(field){
  for(const s of field.area){
    for(const pad of [7.99,8.01]){
      for(const along of [-pad,s.length+pad])for(const side of [-1,1]){
        const [x,z]=point(s,along,side*(s.width/2+pad));
        // A corner outside one strip may still be covered by its neighbour.
        const paved=distance(field.area,x,z)<=8;
        assert.equal(pavementLevel(x,z),paved?field.y:undefined,
          field.code+' shoulder at '+x+','+z);
      }
    }
  }
}

let tiles=0,reused=0,haloOnly=0;
for(const field of airports){
  checkPavement(field);
  const {x,z}=field.terminals[0];
  check(field,Math.floor(x/1000),Math.floor(z/1000),20,5);
  let edge={delta:Infinity};
  for(let tx=Math.floor(field.x0/1000)-1;tx<=Math.floor(field.x1/1000)+1;tx++){
    for(let tz=Math.floor(field.z0/1000)-1;tz<=Math.floor(field.z1/1000)+1;tz++){
      if(nearby(tx*1000+500,tz*1000+500,735)!==field)continue;
      const delta=Math.abs(check(field,tx,tz,10,2)-95);
      if(delta<edge.delta)edge={tx,tz,delta};
      tiles++;
    }
  }
  // Repeat the tile nearest the grading cutoff with and without a halo.
  const core=check(field,edge.tx,edge.tz,10,0);
  const wide=check(field,edge.tx,edge.tz,10,5);
  if(core>=95 && wide<95)haloOnly++;
}
// Rotated approaches that reach only into the outer 100 m of these tiles.
for(const [code,tx,tz] of [['KWJ',-17,271],['HIN',94,275],['HIN',95,276]]){
  const field=airports.find(a=>a.code===code);
  assert.ok(check(field,tx,tz,20,0,true)>=95);
  assert.ok(check(field,tx,tz,20,5,true)<95);
}
assert.ok(tiles>airports.length);
assert.ok(haloOnly>0 && reused>0);
console.log('[PASS] Airport grading:',tiles,'tiles plus 3 variants per airport and 6 packed cases across',airports.length,'airports,',haloOnly,'halo-only edges,',reused,'reused buffers');

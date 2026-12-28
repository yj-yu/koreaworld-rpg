import assert from 'node:assert/strict';
import {airports, nearby, distance, grade} from '../public/airports/layout.js';
import {encodeTerrainTile,decodeTerrainTile} from '../src/chunk-format.js';

// Compare every sample, including halo rows and seams, with a full scan
// of the runway, apron, taxiway and terminal footprints.
function check(field,tx,tz,cell,halo){
  const n=1000/cell+1+2*halo;
  const heights=Float32Array.from({length:n*n},(_,i)=>i%277-32);
  const cover=Uint8Array.from(heights,(_,i)=>i%16);
  const raw=encodeTerrainTile({tx,tz,n,cell,halo,heights,cover});
  const expected=decodeTerrainTile(raw);
  for(let i=0;i<n*n;i++){
    const x=expected.x0+i%n*cell,z=expected.z0+Math.floor(i/n)*cell;
    const d=distance(field.area,x,z);
    if(d>=95)continue;
    const f=Math.max(0,(d-22)/73);
    expected.heights[i]=field.y+(expected.heights[i]-field.y)*f*f*(3-2*f);
    if(d<22)expected.cover[i]=d<8?14:2;
  }
  const result=grade(raw,tx,tz,decodeTerrainTile,encodeTerrainTile);
  assert.ok(Buffer.from(result).equals(Buffer.from(encodeTerrainTile(expected))),
    field.code+' tile '+tx+','+tz+' cell '+cell+' halo '+halo);
}

let tiles=0;
for(const field of airports){
  const {x,z}=field.terminals[0];
  check(field,Math.floor(x/1000),Math.floor(z/1000),20,5);
  for(let tx=Math.floor(field.x0/1000)-1;tx<=Math.floor(field.x1/1000)+1;tx++){
    for(let tz=Math.floor(field.z0/1000)-1;tz<=Math.floor(field.z1/1000)+1;tz++){
      if(nearby(tx*1000+500,tz*1000+500,660)!==field)continue;
      check(field,tx,tz,10,2);
      tiles++;
    }
  }
}
assert.ok(tiles>airports.length);
console.log('[PASS] Full airport grading comparison across',tiles,'tiles and',airports.length,'wide halos');

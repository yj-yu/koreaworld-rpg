// Fit the short north landing to the first 16 cm riser of the 63 Building.
// Model coordinates follow the landmark collision box. Keep the surveyed
// anchor and every shared patch boundary unchanged.
import {readFileSync,writeFileSync} from 'node:fs';
import {decodeTerrainTile, fineHeight} from '../src/chunk-format.js';
import {SEOUL_ORIGIN as origin} from '../src/districts.js';

const file = new URL('../public/chunks/height_-4_5.bin',import.meta.url);
const buf=readFileSync(file), tile=decodeTerrainTile(buf);
const ox=(126.940283-origin.lon)*origin.kx, oz=(origin.lat-37.519811)*origin.kz;
const c=Math.cos(.669), s=Math.sin(.669);
const i=Math.floor(ox/50), j=Math.floor(oz/50);
const h=tile.fine.get(i*2048+j);
if(h?.length!==2601) throw Error('Missing tower survey');
const landing=Math.round(fineHeight(tile,ox,oz)*100)+14;
let changed=0;
for(let z=0;z<=50;z++)for(let x=0;x<=50;x++){
  const dx=i*50+x-ox,dz=j*50+z-oz;
  const across=Math.abs(c*dx-s*dz), away=Math.abs(s*dx+c*dz+16.5);
  const distance=Math.hypot(Math.max(0,across-7.5),Math.max(0,away-1.5));
  if(distance>=4) continue;
  if(!x||!z||x===50||z===50) throw Error('Landing would touch another patch');
  // Limit the slope away from the landing, preserving existing heights inside the envelope.
  const k=z*51+x, allowance=Math.ceil(9*distance);
  const y=Math.max(landing-allowance,Math.min(landing+allowance,h[k]));
  if(y!==h[k]){h[k]=y;changed++}
}
const off=16+tile.n*tile.n*3;
if(buf.toString('ascii',off,off+4)!=='YDM1')throw Error('Missing YDM1');
let found=false;
for(let p=off+6;p<off+6+5206*buf.readUInt16LE(off+4);p+=5206){
  if(buf.readInt16LE(p)!==i||buf.readInt16LE(p+2)!==j)continue;
  for(let k=0;k<2601;k++){
    const d=h[k]-(k?h[k%51?k-1:k-51]:0);
    buf[p+4+k]=d&255;buf[p+4+2601+k]=(d>>8)&255;
  }
  found=true;
}
if(!found)throw Error('No matching tower patch');
console.log('North landing vertices changed',changed);
if(changed && process.argv.includes('--check'))process.exitCode=1;
else if(changed)writeFileSync(file,buf);

// Fit short approaches on the detailed Han surface after regrading the roads.
// Both sites are inside a patch, away from shared survey borders and control points.
import fs from 'node:fs';
import {decodeTerrainTile} from '../src/chunk-format.js';

for (const [x,z,target,radius,fade] of [
  // Caelitus 101 canopy, level with the tower foundation by the entrance.
  [143.183,5508.875,16.99,2,4],
  // The upper road is a bridge at Hannam. Retain the lower street's surveyed grade.
  [3090,3840,18.6,2,7],
]) {
  const file=new URL('../public/chunks/height_'+Math.floor(x/1000)+'_'+Math.floor(z/1000)+'.bin',import.meta.url);
  const bytes=fs.readFileSync(file), tile=decodeTerrainTile(bytes);
  const i=Math.floor(x/50), j=Math.floor(z/50), h=tile.fine.get(i*2048+j);
  if(h?.length!==2927)throw Error('Expected a riverbank survey at '+[x,z]);
  let changed=0;
  for(let k=0;k<2601;k++){
    const u=k%51,v=Math.floor(k/51);
    const d=Math.hypot(i*50+u-x,j*50+v-z);
    if(d>=radius+fade)continue;
    if(!u||!v||u===50||v===50)throw Error('Adjustment touches a shared edge');
    const margin=Math.ceil(Math.max(0,d-radius)*(x===3090?45:12));
    const t=Math.round(target*100), y=Math.max(t-margin,Math.min(t+margin,h[k]));
    if(y!==h[k]){h[k]=y;changed++}
  }
  let p=16+tile.n*tile.n*3;
  if(bytes.toString('ascii',p,p+4)==='YDM1')p+=6+5206*bytes.readUInt16LE(p+4);
  if(bytes.toString('ascii',p,p+4)!=='HBM1')throw Error('Missing bank survey');
  const count=bytes.readUInt16LE(p+4);
  p+=6;
  let found=false;
  for(let q=0;q<count;q++,p+=5858){
    if(bytes.readInt16LE(p)!==i||bytes.readInt16LE(p+2)!==j)continue;
    for(let k=0;k<2601;k++){
      const d=h[k]-(k?h[k%51?k-1:k-51]:0);
      bytes[p+4+k]=d&255;bytes[p+2605+k]=d>>8;
    }
    found=true;
  }
  if(!found)throw Error('Missing survey patch');
  console.log(x,z,changed);
  if(changed)fs.writeFileSync(file,bytes);
}

// Header and local rigid placements only. The glTF geometry, signage
// textures and optional artist replacements are installed once per pack.
export { GLYPH_CELL } from '../../../src/sign-glyphs.js';
import { CANOPY_DX } from '../../../src/props/bus-stops.js';
import { LED_Y,SHELTER_LAMP } from '../../../src/props/streetlights.js';

export function streetBlock(rows) {
  if (!rows?.length) return;
  if (!Array.isArray(rows) || rows.length>224) throw Error('Invalid street layout');
  const out=Buffer.alloc(16+28*rows.length);
  const [height,dim]=SHELTER_LAMP;
  out.writeFloatLE(CANOPY_DX*100,0);
  out.writeFloatLE(height*100,4);
  out.writeFloatLE(dim,8);
  out.writeFloatLE(LED_Y*100,12);
  const limits=[0,160,64];
  for (const [i,row] of rows.entries()) {
    const [kind,x,y,z,c,s,gain]=row;
    if (row.length!==7 || !(gain>0 && gain<=4) || (kind===1 && gain!==1) || !row.every(Number.isFinite) || ![1,2].includes(kind) ||
        --limits[kind]<0 || Math.max(Math.abs(x),Math.abs(y))>500000 ||
        Math.abs(z)>400000 || Math.abs(c*c+s*s-1)>.00001) throw Error('Invalid street pose');
    const at=16+28*i;
    out.writeUInt32LE(kind,at);
    for(let j=1;j<7;j++) out.writeFloatLE(row[j],at+4*j);
  }
  return out;
}

// Header and local rigid placements only. The glTF geometry, signage
// textures and optional artist replacements are installed once per pack.
export { GLYPH_CELL } from '../../../src/sign-glyphs.js';
import { LAYERS } from '../../../public/props-ext/site-lamps.js';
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

// Use the strength in the shared street light map. Keep LED intensity
// independent of pole transforms so dusk cannot recreate an instance.
const row=LAYERS.find(([name])=>name==='KP Onsong lamps');
export function onsongBlock(data) {
  if (!data?.heads?.length || !row?.[2].local) return;
  const {heads,wires,power,glow}=data;
  const gain=(glow??(power>0?1:0))*row[1];
  if (!Array.isArray(heads) || !Array.isArray(wires) || heads.length>60 ||
      wires.length>60 || wires.length>heads.length || !Number.isFinite(power) || power<0 ||
      power>4 || !Number.isFinite(gain) || gain<0 || gain>2) return;
  const bytes=Buffer.alloc(16+20*heads.length+36*wires.length);
  bytes.writeUInt32LE(heads.length);
  bytes.writeUInt32LE(wires.length,4);
  bytes.writeFloatLE(power,8);
  bytes.writeFloatLE(gain,12);
  let at=16;
  for (const list of [heads,wires]) for (const p of list) {
    if (!Array.isArray(p) || p.length!==(list===heads?5:9) || !p.every(Number.isFinite) ||
        Math.abs(p[0])>500000 || Math.abs(p[1])>500000 || Math.abs(p[2])>400000) return;
    if (list===heads) {
      if (Math.abs(p[3]*p[3]+p[4]*p[4]-1)>.00001) return;
    } else {
      const len=Math.hypot(p[3],p[4]);
      if (len<100 || len>20000 || Math.abs(p[5])>5000 || p[6]<1 || p[6]>250 ||
          Math.abs(p[7]+100*p[4]/len)>.001 || Math.abs(p[8]-100*p[3]/len)>.001) return;
    }
    for (const v of p) at=bytes.writeFloatLE(v,at);
  }
  return bytes;
}

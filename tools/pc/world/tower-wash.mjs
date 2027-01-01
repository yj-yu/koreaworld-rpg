// Unwrap the original additive light into height and azimuth for the
// Nanite surface. Preserve the breaks at the observatory glazing. No
// colour or clock is baked into this mask.
import * as T from 'three';
import * as tower from '../../../public/sites/namsan-tower-build.js';
import { storeTexture } from '../ue-textures.mjs';

export function towerMask() {
  const m=tower.wash(T);
  try { return project(m.geometry); }
  finally { m.geometry.dispose();m.material.dispose(); }
}

export function project(g) {
  const {position:p,color:c}=g.attributes,ix=g.index?.array;
  const invalid=()=>{throw Error('Unexpected tower light profile');};
  if (!p || p.count!==c?.count || p.itemSize!==3 || c.itemSize!==3 ||
      p.count%25 || p.count<50 || p.count>2400 || !ix?.length || ix.length%144) invalid();
  const rings=[];
  for (let i=0;i<p.count;i+=25) {
    const r=-p.getZ(i),y=p.getY(i),level=[];
    if (!(r>0 && r<16 && y>=0 && y<256) || rings.length && y<=rings.at(-1).y) invalid();
    for (let j=0;j<=24;j++) {
      const t=j*Math.PI/12,k=i+j,v=c.getX(k);
      if (!(v>=0 && v<=1 && c.getY(k)===v && c.getZ(k)===v && p.getY(k)===y &&
            Math.abs(p.getX(k)-r*Math.sin(t))<.0001 && Math.abs(p.getZ(k)+r*Math.cos(t))<.0001)) invalid();
      // Fold the two identical sides along the north and south radii.
      if (j<=12) level.push(v);
      else if (Math.abs(level[24-j]-v)>.0001) invalid();
    }
    rings.push({r,y,level});
  }
  const bands=[];
  for (let i=0;i<ix.length;i+=144) {
    const a=ix[i],b=a+25;
    if (a%25 || b+24>=p.count || bands.length && bands.at(-1)[1].y>p.getY(a)) invalid();
    for (let j=0;j<24;j++) {
      const tri=[a+j,b+j+1,a+j+1,a+j,b+j,b+j+1];
      if (tri.some((v,k)=>v!==ix[i+j*6+k])) invalid();
    }
    bands.push([rings[a/25],rings[b/25]]);
  }
  // KWT1, linear BGRA, clamped on both axes. One texel per 12.5 cm
  // vertically. Keep two mirrored edge samples away from the mip seam.
  const w=16,h=2048,bytes=Buffer.alloc(24+4*w*h);
  bytes.write('KWT1');
  [w,h,1,1,1].forEach((v,i)=>bytes.writeUInt32LE(v,4+4*i));
  for (let row=0;row<h;row++) {
    const y=(row+.5)*256/h;
    const band=bands.find(([a,b])=>a.y<=y && y<=b.y);
    const near=band ? null : rings.reduce((a,b)=>Math.abs(a.y-y)<Math.abs(b.y-y)?a:b);
    for (let col=0;col<w;col++) {
      const offset=24+4*(row*w+col);
      bytes[offset+3]=255;
      if (!band) {
        // Extend radius through the unlit gaps. Mip filtering then fades
        // the beam without shrinking the illuminated radius to zero.
        bytes[offset+2]=Math.round(255*near.r/16);
        continue;
      }
      const [a,b]=band,f=(y-a.y)/(b.y-a.y),j=Math.min(12,Math.max(0,col-1));
      bytes[offset+1]=Math.round(255*(a.level[j]+(b.level[j]-a.level[j])*f));
      bytes[offset+2]=Math.round(255*(a.r+(b.r-a.r)*f)/16);
    }
  }
  return bytes;
}

export function towerLight(pack,variants) {
  // Drop stale metadata from the cache even if the new art has changed.
  for (const v of variants) for (const p of v.parts || []) delete p.towerLight;
  const base=variants.find(v=>v.tier==='base');
  const skin=base?.parts?.filter(p=>p.material==='prop' && p.nanite && !p.twoSided &&
    !p.alpha && !p.paneGrid && Object.keys(p.maps || {}).length===4 &&
    ['albedo','glow','normal','orm'].every(k=>p.maps?.[k]?.uv===0));
  if (skin?.length!==1) return;
  const [part]=skin;
  try { part.towerLight=storeTexture(pack,towerMask()); }
  catch (e) { console.warn('남산 조명 생략 / Keeping the tower without the wash',e.message); }
}

// Mid-range trees come directly from the web chunk worker. It already
// selects candidates, avoids roads, water and buildings and sends the
// surviving transforms through one common canopy slot.
import { surfaceAt } from '../surface.mjs';

export const treeAsset='models/tree-pine';
export function forest(tx,tz,terrain,lake,chunks) {
  const count=chunks.reduce((n,b)=>n+(b.trees0Mats?.length??0)/16,0);
  if (!count) return;
  // Four 500 m chunks. Each includes at most a 51 x 51 grid of candidates.
  if (!Number.isInteger(count) || count>4*51*51) throw Error('Invalid tree instance count');
  const ground=surfaceAt(terrain);
  const water=lake?.idx?.length ? surfaceAt(lake) : null;
  const data=Buffer.allocUnsafe(16+count*20);
  data.write('KTF1');data.writeInt32LE(tx,4);data.writeInt32LE(tz,8);
  let n=0;
  for (const chunk of chunks) {
    const m=chunk.trees0Mats;
    if (!m?.length) continue;
    if (m.length%16) throw Error('Incomplete tree transform');
    for (let k=0;k<m.length;k+=16) {
      const x=m[k+12],z=m[k+14],scale=m[k+5];
      const east=x-tx*1000,south=z-tz*1000,yaw=-Math.atan2(m[k+8],m[k])*180/Math.PI;
      if (!(east>=0 && east<=1000 && south>=0 && south<=1000 && scale>0 && scale<=100 &&
            Number.isFinite(yaw) && Number.isFinite(m[k+13]))) throw Error('Invalid tree transform');
      // The district mesh has fewer triangles than the DEM that seeded the
      // trees. Keep XZ and orientation, seat the roots on the visible slope.
      const y=ground(x,z);
      if (!Number.isFinite(y) || y < -1000 || y > 4000 || (water && water(x,z)>y)) continue;
      const i=16+20*n++;
      data.writeFloatLE(-south*100,i);
      data.writeFloatLE(east*100,i+4);
      data.writeFloatLE(y*100,i+8);
      data.writeFloatLE(scale,i+12);
      data.writeFloatLE(yaw,i+16);
    }
  }
  if (!n) return;
  data.writeUInt32LE(n,12);
  return data.subarray(0,16+n*20);
}

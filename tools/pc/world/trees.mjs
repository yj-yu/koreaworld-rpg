// KTF1 keeps a fixed record size for existing readers. The district layout
// describes three contiguous runs of trees after the water test.
import { chunkSpecies } from '../../../src/tree-species.js';
import { surfaceAt } from '../surface.mjs';

export const treeAssets=['models/tree-pine','models/tree-zelkova','models/tree-ginkgo'];
export function forest(tx,tz,terrain,lake,chunks,hidden) {
  const groups=[[],[],[]];
  let count=0;
  for (const {x,z,trees0Mats,trees1Mats} of chunks) {
    if (trees0Mats?.length) groups[0].push(trees0Mats);
    if (trees1Mats?.length) {
      if (!Number.isInteger(x) || !Number.isInteger(z) || Math.floor(x/2)!==tx || Math.floor(z/2)!==tz)
        throw Error('Invalid tree chunk');
      groups[chunkSpecies(x,z,trees1Mats)==='ginkgo' ? 2 : 1].push(trees1Mats);
    }
  }
  for (const group of groups) for (const m of group) {
    if (m.length%16) throw Error('Invalid tree instance count');
    count+=m.length/16;
  }
  if (!count) return;
  // Four 500 m chunks. Each includes at most a 51 x 51 grid of candidates,
  // sown up to three times in forest.
  if (count>4*51*51*3) throw Error('Invalid tree instance count');
  const ground=surfaceAt(terrain);
  const water=lake?.idx?.length ? surfaceAt(lake) : null;
  const data=Buffer.allocUnsafe(16+count*20);
  data.write('KTF1');data.writeInt32LE(tx,4);data.writeInt32LE(tz,8);
  let n=0;
  const counts=groups.map(group=>{
    const first=n;
    for (const m of group) for (let k=0;k<m.length;k+=16) {
      if (hidden?.(m,k)) continue;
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
    return n-first;
  });
  if (!n) return;
  data.writeUInt32LE(n,12);
  return {bytes:data.subarray(0,16+n*20),counts};
}

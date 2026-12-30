// The light station stands on the southernmost islet, not on the skywalk.
// In the local frame +v faces the landing. The limits follow OSM way
// 475833895 (© OpenStreetMap contributors, ODbL) in projected metres.
// Ridge heights and the position of each ledge are photo estimates.
import { gulGround } from './gulseom.js';
export const C = .4511022442, S = .8924722770;
export const X = 189605.395355, Z = 274627.45885;
export const top = 28.71;
// v, left and right at sea level, shoulders, height of the ridge
export const sections = [
  [-59.3,-1.8, 0.4, -1.2,-.3, .3],
  [-55.2,-3.2, 7.1, -.5, 2.3, 2.5],
  [-51.4,-4.3,13.6,  .5, 6.2, 4.1],
  [-46.8,-6.1,12.9,  .7, 6.1, 5.2],
  [-42.6,-7.5,16.6, 1.9, 8.3, 7.8],
  [-39.7, 0.2,16.7, 3.9, 8.8, 8.6],
  [-34.1,-5.9,15.6, 1.6, 9.2,12.1],
  [-28.4,-3.2,21.6, .2, 8.3,17.3],
  [-24.2,-9.7,25.8,-4.5, 6.2,19.7],
  [-21.5,-12,28.6,-6.4, 5.5,23.4],
  [-17.8,-9.6,33.8,-5.6, 6,25.8],
  [-13.6,-9.2,39.2,-5.1, 6,27.5],
  [-10.6,-9,40.8,-5.7, 5.8,28.54],
  [-6.8,-8.7,37.4,-5.5, 5.9,28.5],
  [-2.4,-8.1,38.1,-5.3, 5.9,28.52],
  [ 1.6,-7.8,37.9,-5.5, 6.1,28.51],
  [ 6.2,-7.4,36.4,-5.5, 6,28.44],
  [ 9.6,-7.1,35.5,-5.5, 5.9,28.42],
  [11.4,-6.9,30.6,-5.5, 4.6,27.6],
  [14.7,-11.3,29.5,-5.8, 2.5,24.6],
  [18.7,-11.2,29.6,-5.2, 1.1,21.4],
  [22.5,-11.1,29.4,-6.2, 1.8,18.6],
  [26.8,-9.8,29.6,-5.6, 2.6,14.7],
  [30.5,-8.8,26.4,-4.6, 2,11.7],
  [33.6,-6.7,26.2,-2.4, 3.6, 8.7],
  [36.6,-4.3,15.8,-.9, 4.3, 4.2],
  [39.9,-1.2,12.3, 1, 3, 1.88],
  [42.2, 1.1, 9.7, 2.5,4.6,1.3],
  [44.2, 3.2, 4.2, 3.4,3.9,.2],
];

// The 10 m terrain lattice must stay underneath the finer cliff mesh.
// Keep sea between here and the next islet. No tree seeds on the bare rock.
export function paint(x0, z0, n, cell, heights, cover) {
  // Cover 6 is exposed stone. Cover 12 becomes sand in the open sea
  // map and would leave a shallow beach between these cliffs.
  // The fast tile can retain trees and coarse infill between the two
  // islets. Clear this open water even when the shore layer is missing.
  // Stop short of the southern point of Songgotseom to the north.
  const { min, max, ceil } = Math;
  for (let j=max(0,ceil((Z-149-z0)/cell));j<min(n,(Z+135-z0)/cell);j++) {
    for (let i=max(0,ceil((X-135-x0)/cell));i<min(n,(X+135-x0)/cell);i++) {
      const x=x0+i*cell-X, z=z0+j*cell-Z;
      const q=j*n+i, gul=gulGround(x,z);
      heights[q]=gul??0;
      cover[q]=gul==null ? 3 : 6;
      if (gul!=null) continue;
      const u=x*C+z*S, v=z*C-x*S;
      if (v < -69 || v > 57 || u < -14 || u > 57) continue;
      let k=1;
      while (k<sections.length-1 && sections[k][0]<v) k++;
      const a=sections[k-1], b=sections[k];
      const t=max(0,min(1,(v-a[0])/(b[0]-a[0])));
      const pick = q => a[q]+t*(b[q]-a[q]);
      const left=pick(1), right=pick(2);
      const d=min(u-left,right-u,v+59.3,44.2-v);
      if (d < -13) continue;
      const inset = min((u-left-4)/(pick(3)-left), (right-u-5)/(right-pick(4)),1);
      heights[q] = max(0,min(d*1.5,pick(5)*inset-5));
      cover[q] = d > 3.4 ? 6 : 3;
    }
  }
}

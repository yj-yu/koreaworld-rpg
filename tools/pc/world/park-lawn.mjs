// The accepted one-metre runs in small-parks are independent of the
// coarse land cover. Preserve every hole and the soil around each hub.
import {deflateSync} from 'node:zlib';
import {circleIndex} from '../../../src/props/sidewalk-props-placement.js';
import {parkHubs} from './park-clearings.mjs';
import {clearPaving} from './turf.mjs';

export function parkLawn({tx,tz,runs,clear=[],trees=[],lamps=[],street=[],sites=[],paving=[]}) {
  if(!runs.length) return;
  const ox=tx*1000,oz=tz*1000,areas=[...parkHubs(tx,tz)??[],...clear];
  for(const list of [trees,lamps,street]) for(const {location:[n,e],asset} of list) {
    const x=e*.01,z=-n*.01;
    if(x< -4 || z< -4 || x>1004 || z>1004) continue;
    areas.push({x:x+ox,z:z+oz,r:list===trees?.3:/shelter|bench|station/.test(asset)?1.2:.35});
  }
  // Supplemental lamps arrive after the park. Exclude their fitted posts
  // too, including a plaza post with a longer arm than a park fixture.
  for(const {key,part:{pos}} of sites) if(key==='lane-lamps') {
    for(let i=0;i<pos.length;i+=216)
      areas.push({x:ox+.5*(pos[i]+pos[i+18]),z:oz+.5*(pos[i+2]+pos[i+20]),r:.22});
  }
  const mask=new Uint8Array(1000000),cells=[],used=circleIndex(areas);
  for(const {x0,x1,z0,z1} of runs) {
    for(let z=Math.max(z0,oz);z<Math.min(z1,oz+1000);z++) {
      for(let x=Math.max(x0,ox);x<Math.min(x1,ox+1000);x++) {
        if(used.hits(x+.5,z+.5,.71)) continue;
        const k=(z-oz)*1000+x-ox;
        mask[k]=1;cells.push(k);
      }
    }
  }
  if(!cells.length) return;
  clearPaving(paving.filter(p=>p.local),mask,0,0,1);
  clearPaving(paving.filter(p=>!p.local),mask,ox,oz,1);
  const packed=Buffer.alloc(125000);
  let count=0;
  for(const i of cells) if(mask[i]) {
    packed[i>>3]|=1<<(i&7);count++;
  }
  if(count) return deflateSync(packed).toString('base64');
}

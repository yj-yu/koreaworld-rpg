// Runtime placements from the original rooftop manager, independent of
// the static prop bake. Only the artwork is instanced here. Its authored
// detail model already carries a clock-controlled diffuser in the PC pack.
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { cgcFloorAt } from '../../../src/cheonggyecheon.js';
import { readFileSync } from './build-inputs.mjs';
import { locate } from './terrain.mjs';

const read=file=>JSON.parse(readFileSync(new URL('../../../public/data/'+file,import.meta.url)));
const meta=read('rooftop-props-meta.json');
const slot=43+meta.ck.indexOf('L'),radius=meta.cr[slot-38],file=meta.files[slot];
if(slot<43 || !(radius>0) || !file?.startsWith('seoul-stream-path-light-'))
  throw Error('Invalid community path light slot');
const asset='models/'+file,byTile=new Map();
for(const site of read('seoul-community-props.json')) {
  for(const [lat,lon,yaw,offset=0] of site.L??[]) {
    const {tile,x,z}=locate(lat,lon);
    if(![yaw,offset].every(Number.isFinite)) throw Error('Invalid community light placement');
    const key=tile.join(',');
    if(!byTile.has(key)) byTile.set(key,[]);
    byTile.get(key).push({x,z,yaw,offset,community:site.id});
  }
}

export function hasPathLights(tx,tz) {
  return byTile.has(tx+','+tz);
}

export function pathLights({tx,tz,heightAt},props) {
  // Same three points and footing depth as streamHeight in rooftops.js.
  // Finish all elevation queries before committing any rows. sampleSites
  // can retry the whole provider if a probe needs the neighbouring DEM.
  const ground=(x,z)=>cgcFloorAt(x,z)??heightAt(x,z);
  const rows=byTile.get(tx+','+tz)??[];
  const pending=rows.map(({x,z,yaw,offset,community})=>{
    const c=Math.cos(yaw)*radius,s=Math.sin(yaw)*radius;
    const y=Math.min(ground(x,z),ground(x+c,z-s),ground(x-c,z+s))-.015+offset;
    if(!Number.isFinite(y)) throw Error('Invalid community light elevation');
    return {asset,location:[(tz*size-z)*100,(x-tx*size)*100,y*100],
      yaw:-yaw*180/Math.PI,scale:[1,1,1],community};
  });
  for(const item of pending) {
    if(!props.some(p=>p.asset===asset && Math.abs(p.location[0]-item.location[0])<.01 &&
       Math.abs(p.location[1]-item.location[1])<.01)) props.push(item);
  }
  return [];
}

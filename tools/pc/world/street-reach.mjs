import { CHUNK_SIZE as side,TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';

export const streetSearch=240;
// A street view starts on the nearest original road, which can be across
// a tile boundary. Reserve the 200 m street-light and pedestrian range on
// that approach. Keep the rest of the nine-tile inspection at mid detail.
export function inspectionStreets(tx,tz,site) {
  if (site && (![site.x,site.z].every(Number.isFinite) ||
      Math.floor(site.x/size)!==tx || Math.floor(site.z/size)!==tz))
    throw Error('Inspection focus outside the central tile');
  const gap=(p,i)=>Math.max(0,i*side-p,p-(i+1)*side);
  return (x,z)=>{
    if (Math.floor(x*side/size)===tx && Math.floor(z*side/size)===tz) return true;
    return !!site && Math.hypot(gap(site.x,x),gap(site.z,z))<=streetSearch+200;
  };
}

// Reuse the game's own decoded textures on Unreal's terrain, roads and
// facades. Upload once per pack, not once per tile or per material variant.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { encodeTexture,storeTexture } from '../ue-textures.mjs';

const repeat=10497,clamp=33071;
export const mapLibrary={
  ScanTint:['scan_tint',1,clamp], ScanRelief:['scan_relief',1,clamp],
  Turf:['turf',1,repeat], StreetGrain:['street_grain',1,repeat],
  StreetPBR:['street_pbr',1,repeat], StreetWear:['street_wear',1,repeat],
  RoadAge:['road_age',1,repeat], ShopRooms:['shop_rooms_albedo',0,clamp],
  ExteriorFinish:['exterior_finishes',1,clamp]
};
export const libraryStyles=new Set(['road','terrain','shop','wall','glass']);
export async function surfaceLibrary(directory) {
  const surfaceLibrary={};
  for (const [slot,[name,mode,address]] of Object.entries(mapLibrary)) {
    const path=new URL('../../../public/textures/'+name+'.webp',import.meta.url);
    // The original renderer flips images during upload. The scan slopes
    // are linear channels, not a tangent-space normal map.
    const bytes=await encodeTexture(readFileSync(path),mode,address,address,true);
    surfaceLibrary[slot]=storeTexture(directory,bytes);
  }
  const signature=Object.keys(surfaceLibrary).sort().map(k=>k+'/'+surfaceLibrary[k].hash).join('|');
  const libraryKey=createHash('sha256').update(signature).digest('hex').slice(0,24);
  return {surfaceLibrary,libraryKey};
}

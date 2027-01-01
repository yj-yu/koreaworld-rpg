// Dry asphalt scatters light almost evenly. The polish and repair terms made it
// glossy enough to turn low sun into bright swirls across the carriageway.
// Wet, slushy and painted surfaces keep their own gloss.
// Run again after a merge conflict in the shader file: node scripts/patches/dry-asphalt.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const HOOK = 'roughnessFactor=mix(mix(roughnessFactor,.44,rdSl),.88,rdSn);';
export const DRY = '\n/* dry asphalt */\nroughnessFactor=mix(roughnessFactor,.9+.1*roughnessFactor,clamp(stRoad,0.,1.)*(1.-coat)*(1.-max(wetHere,uSnow)));';
export function dryAsphalt(shaders) {
  const part = shaders.road.find(p => Array.isArray(p) && p[1]?.includes(HOOK));
  if (!part) throw new Error('road roughness hook not found');
  if (part[1].includes(DRY)) return false;
  part[1] = part[1].replace(HOOK, HOOK + DRY);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
  const text = fs.readFileSync(file, 'utf8'), shaders = JSON.parse(text);
  if (dryAsphalt(shaders)) fs.writeFileSync(file, JSON.stringify(shaders) + (text.endsWith('\n') ? '\n' : ''));
}

// Dry asphalt seen from a low eye. The stones stand a few millimetres proud of the binder and hide their own glints
// from an eye near the ground. The single smooth lobe of the material does not know that: with a low sun it turned the
// carriageway pale from eight metres ahead to the horizon (about 1.7 times its tone at the feet), which washed out the
// wheel tracks, stains and the contrast with lane paint there.
// The amount is an estimate, matched to a daytime photograph of Gangnam-daero in which asphalt some 20 m ahead is within
// a tenth of the asphalt at the feet and brightens only close to the horizon:
// https://commons.wikimedia.org/wiki/File:20251011_%EA%B0%95%EB%82%A8%EB%8C%80%EB%A1%9C.jpg
// Wet, snowy and painted ground keep their gloss, and the night street keeps its lamp streaks.
// Run again after a merge conflict in the shader file: node scripts/patches/asphalt-sheen.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const HOOK = '/* rain film */\nif(rdWater>.001){\n  vec3 v=normalize(cameraPosition-vR01W);';
export const SHEEN = `/* dry sheen */
{
  float graze=1.-clamp(dot(normalize(mat3(viewMatrix)*vR01N),normalize(vViewPosition)),0.,1.);
  float hide=.7*graze*graze*graze*clamp(stRoad,0.,1.)*(1.-coat)*(1.-max(max(uWet,uSnow),uNight));
  reflectedLight.directSpecular*=1.-hide;
  reflectedLight.indirectSpecular*=1.-hide;
}
`;
export function asphaltSheen(shaders) {
  const part = shaders.road.find(p => Array.isArray(p) && p[0] === 'lights_fragment_end');
  if (!part || part[1].split(HOOK).length !== 2) throw new Error('road light hook not found');
  if (part[1].includes(SHEEN)) return false;
  part[1] = part[1].replace(HOOK, () => SHEEN + HOOK);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
  const text = fs.readFileSync(file, 'utf8'), shaders = JSON.parse(text);
  if (asphaltSheen(shaders)) fs.writeFileSync(file, JSON.stringify(shaders) + (text.endsWith('\n') ? '\n' : ''));
}

// [BLDG-C] Night shoreline (gpu-a shots-1214-a 2: Busan Gwangalli, shots-1214-e 1: Pohang Yeongildae): at night the beach (cover 8 sand)
//   and the sea (cover 3, drawn by the terrain shader water branch) read as one black slab: no waterline, no foam, nothing on the water.
//   Cause: the terrain water colour is diffuse only (its sky reflection is scaled by mix(.15,.06,uNight)), the night ambient is low, the
//   lamp pools are decals (no light), and misc.gl[1] scales terrain emissive by 1 - 0.94 wM over water, so the sea gets almost no light.
// Fix in public/data/streamer-shaders.json (terrain shader, existing paths only, no new uniform, material or mesh):
//   1. terrain[1] water branch: a foam line at the waterline (the sand to sea blend of the 10 m terrain cell, wM 0.02 to 0.9) broken by
//      noise, with swash bands moving shoreward (fract(1.6 wM + 0.09 t)), mixed into the colour by day (white foam 0.62) and, at night, a
//      faint foam glow (0.05) plus a night water sheen: fresnel times (night sky tint 1.2 + a faint warm city glow), so the open sea reads
//      as dark water under a lit sky instead of black, brighter toward the horizon (grazing angles). Both go into wFo (declared before the
//      water branch, zero on land).
//   2. terrain[2] roughness: water 0.45 by day, 0.18 at night (mix by uNight), so the moon (the directional light at night, moved to the
//      moon by src/environment.js moonK) leaves a glitter path on the existing wave normals.
//   3. misc.gl[1]: after the terrain emissive is scaled down over water, add wFo (so the night glow is not cancelled).
//   All values are estimates (no measured foam or reflectance); tuned by a gpu-a A/B (noon, sunset, night) at the two places above.
// Use: node scripts/patches/night-shore.mjs (fails, writing nothing, if a target is not found exactly once or it is already applied)
import fs from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url), raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('streamer-shaders.json is not in JSON.stringify form');
const T = J.terrain, G = J.misc.gl;
if (T[1].includes('vec3 wFo=')) { console.error('night-shore: already applied'); process.exit(1); }
const once = (s, a, what) => { const n = s.split(a).length - 1; if (n !== 1) { console.error(`night-shore: ${what}: target found ${n} times (want 1): ${a}`); process.exit(1); } };
const A1 = 'float wX=0.,wZ=0.,wD=0.,wM=S(.06,.72,tW),', B1 = 'vec3 wFo=vec3(0.);' + A1;
const A2 = 'min(wF*.6,.66)),wM);}diffuseColor.rgb=tL;';
const B2 = 'min(wF*.6,.66)),wM);'
  + 'float fN=trN(r03(vTrL.xz,.32,1024.)+vec2(uTime*.04,-uTime*.03)),fB=S(.02,.3,wM)*(1.-S(.45,.9,wM)),'
  + 'fW=S(.62,.92,fract(wM*1.6+uTime*.09+fN*.5))*S(0.,.3,wM)*(1.-S(.8,1.,wM))*S(.35,.65,fN),'
  + 'fo=clamp(fB*(.45+.55*fN)+fW*.6,0.,1.)*wA;'
  + 'tL=mix(tL,vec3(.62,.64,.62),fo*.8);'
  + 'wFo=uNight*(vec3(.05,.055,.06)*fo+wM*(1.-fo)*min(wF,.85)*(uSkyTint*1.2+vec3(.018,.012,.006)));'
  + '}diffuseColor.rgb=tL;';
const A3 = 'mix(.28,.22,gM),uWet),.55,trSn),.45,wM);', B3 = 'mix(.28,.22,gM),uWet),.55,trSn),mix(.45,.18,uNight),wM);';
const A4 = 'totalEmissiveRadiance*=1.-wM*.94;', B4 = A4 + 'totalEmissiveRadiance+=wFo;';
once(T[1], A1, 'terrain[1] water start'); once(T[1], A2, 'terrain[1] water end'); once(T[2], A3, 'terrain[2] water roughness');
if (G[1] !== A4) { console.error('night-shore: misc.gl[1] changed: ' + G[1]); process.exit(1); }
T[1] = T[1].replace(A1, B1).replace(A2, B2); T[2] = T[2].replace(A3, B3); G[1] = B4;
fs.writeFileSync(P, JSON.stringify(J));
console.log('night-shore: terrain[1] foam line, swash and night water sheen (wFo), terrain[2] night water roughness 0.18, misc.gl[1] adds wFo');

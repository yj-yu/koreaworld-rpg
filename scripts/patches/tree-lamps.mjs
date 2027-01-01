// Street trees pick up the light of the streetlights beside them (public/data/streamer-shaders.json misc.lamp).
//   At night only the ground had a light pool: a tree standing in the pool stayed a black silhouette, about ten times darker than
//   the paving at its foot (Jongno 37.57005,126.98235, night, 2026-12-20: trunk 0.04 against 0.27 to 0.39 scene-linear on the road).
//   The tree materials (crown cards and trunk) now add, per vertex, the light of up to 16 lamp heads near the player (uLamp, xyz =
//   LED position, w = weight x strength; props/streetlights.js treeLampList): a lamp that shines downward (cosine of the angle from
//   straight down) with an inverse-square falloff softened at 3 m. No texture sample, no new draw call; by day uLamp[0].w is 0 and
//   the loop is skipped. Trees further than 230 m from the nearest listed lamp skip it too (the list reaches 100 m at most).
//   The strength is a fit to the existing light pools, not a photometric measurement.
//   LAMP_K (a material define, 1 unless set) lifts the albedo of a card drawn darker than bark: the bare twig cards read about
//   0.1 where bark is about 0.3 (estimate), so streamer.js sets 2.5 for them. The lifted albedo stops at 0.9, so snow on the
//   twigs is not lit past white.
//   Walkers and vehicles take the same list (misc.lampBody, streamer.lampBody). A body has a surface, so each lamp is also
//   weighed by the angle between the surface and the lamp, never below .3 (an estimate of the light the road and walls
//   return): the head, shoulders and roof facing a lamp brighten, the far side stays dim.
//   uTreeNear: the pooled trees within that circle are drawn by public/props-ext/street-trees.js instead. Only crowns and trunks
//   that have a detailed twin carry aNear = 1; a geometry without the attribute reads 0. Shadows do not use this shader, so
//   the pooled trees keep casting them.
// Use: node scripts/patches/tree-lamps.mjs (idempotent)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export const LAMPS = 16;
export const lampPatch = led => [
  [['common', `uniform vec4 uLamp[${LAMPS}];varying float vLamp;uniform vec3 uTreeNear;attribute float aNear;`],
    ['project_vertex', `vLamp=0.;if(uLamp[0].w>0.){vec4 lw=vec4(transformed,1.);
#ifdef USE_INSTANCING
lw=instanceMatrix*lw;
#endif
lw=modelMatrix*lw;vec2 lo=lw.xz-uLamp[0].xz;if(dot(lo,lo)<52900.)for(int i=0;i<${LAMPS};i++){vec4 l=uLamp[i];if(l.w<=0.)break;vec3 d=l.xyz-lw.xyz;float q=dot(d,d);vLamp+=l.w*max(d.y,0.)/((q+9.)*sqrt(q+.01));}}
#ifdef USE_INSTANCING
if(aNear>.5&&distance(instanceMatrix[3].xz,uTreeNear.xy)<uTreeNear.z)gl_Position=vec4(2.,2.,2.,1.);
#endif`]],
  [['common', `varying float vLamp;
#ifndef LAMP_K
#define LAMP_K 1.
#endif`],
    ['lights_fragment_end', `reflectedLight.indirectDiffuse+=min(diffuseColor.rgb*LAMP_K,vec3(.9))*vec3(${led.map(v => v.toFixed(2).replace(/^0/, '').replace(/0+$/, '')).join(',')})*vLamp;`]],
];

// Vehicle paint already has a varying called vLamp (fleet/exterior.js), so bodies carry their own.
export const bodyPatch = led => [
  [['common', `uniform vec4 uLamp[${LAMPS}];varying float vStreetLamp;`],
    ['project_vertex', `vStreetLamp=0.;if(uLamp[0].w>0.){vec4 lw=vec4(transformed,1.);
#ifdef USE_INSTANCING
lw=instanceMatrix*lw;
#endif
lw=modelMatrix*lw;vec2 lo=lw.xz-uLamp[0].xz;if(dot(lo,lo)<52900.){vec3 ln=inverseTransformDirection(transformedNormal,viewMatrix);for(int i=0;i<${LAMPS};i++){vec4 l=uLamp[i];if(l.w<=0.)break;vec3 d=l.xyz-lw.xyz;float q=dot(d,d),r=sqrt(q+.01);vStreetLamp+=l.w*max(d.y,0.)/((q+9.)*r)*(.3+.7*max(dot(ln,d)/r,0.));}}}`]],
  [['common', 'varying float vStreetLamp;'],
    ['lights_fragment_end', `reflectedLight.indirectDiffuse+=min(diffuseColor.rgb,vec3(.9))*vec3(${led.map(v => v.toFixed(2).replace(/^0/, '').replace(/0+$/, '')).join(',')})*vStreetLamp;`]],
];

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const P = 'public/data/streamer-shaders.json', raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
  if (raw !== JSON.stringify(J)) throw new Error('streamer-shaders.json is not in JSON.stringify form');
  const led = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')).led, want = lampPatch(led), body = bodyPatch(led);
  if (JSON.stringify(J.misc.lamp) === JSON.stringify(want) && JSON.stringify(J.misc.lampBody) === JSON.stringify(body)) console.log('tree-lamps: already applied');
  else { J.misc.lamp = want; J.misc.lampBody = body; fs.writeFileSync(P, JSON.stringify(J)); console.log('tree-lamps: misc.lamp and misc.lampBody written'); }
}

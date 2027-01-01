// [BLDG-C] Grass patch edges bleed onto paving as dark "oily" stains in many cities (gpu-a shots-1214-k Mokpo 34.7880,126.3840 and
//   34.7885,126.3855; shots-1214-h Suwon 37.2825,127.0125; shots 1213-w and 1213-z, Centum earlier).
// Cause (one, general): terrain ground colour is per-vertex cover colour on the 10 m terrain grid, and the grass mask tG
//   (terrain[1]: vertex green excess x 9) fades linearly across a whole cell. Built-up lawn from the satellite ground classes
//   (cover 8 -> grass) is often a single 10 m cell inside paving, so one grass vertex fades out to its paved neighbours over 10 m.
//   Near the camera terrain[1] sharpens that fade: threshold at tG 0.5 moved by noise of amplitude 0.4 (edge spread over about 4 m of a
//   0.1 per metre fade). The threshold line wanders so far that the patch breaks into ragged blobs and detached islands of very dark
//   grass (nG about 0.05 to 0.13) up to about 5 m out on light paving: they read as oil stains, and as black puddles at night.
// Fix (terrain[1], existing path, no new uniform, material, mesh or JS):
//   1. Edge noise amplitude 0.4 -> 0.18 (edge wobbles about 1 m, no detached islands); the threshold, the fade with distance (tGs) and
//      the far soft blend are unchanged.
//   2. A light granite planter kerb, 0.28 m wide, on the paving side of the sharpened edge (paved ground only: tU; faded out where a
//      pixel covers more than about 0.1 m, and with tGs), drawn after the paving pattern so it keeps its own colour. A lawn patch then reads
//      as a planter in the paving (as Korean built-up lawns are), not as a stain. Kerb colour and width are estimates.
// Use: node scripts/patches/grass-edge.mjs (fails, writing nothing, if a target is not found exactly once or it is already applied)
import fs from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url), raw = fs.readFileSync(P, 'utf8'), J = JSON.parse(raw);
if (raw !== JSON.stringify(J)) throw new Error('streamer-shaders.json is not in JSON.stringify form');
let t = J.terrain[1];
if (t.includes('kD=tGq/tGw*kP')) { console.error('grass-edge: already applied'); process.exit(1); }
const E = [
  ['+trN(r03(vTrL.xz,2.3,1024.)+5.1)*.3-.5)*.4-.5,', '+trN(r03(vTrL.xz,2.3,1024.)+5.1)*.3-.5)*.18-.5,'],
  ['tB=mix(tB,vec3(.6,.6,.56),pL);}', 'tB=mix(tB,vec3(.6,.6,.56),pL);}'
    + '{float kP=length(fwidth(vTrL.xz)),kD=tGq/tGw*kP,kB=S(-.34,-.27,kD)*(1.-S(-.05,-.01,kD))*(1.-S(.06,.16,kP))*tGs*tU;'
    + 'tB=mix(tB,vec3(.43,.42,.39)*(.9+.12*tMi)*(.96+.08*tMc),kB);}'],
];
for (const [a] of E) { const n = t.split(a).length - 1; if (n !== 1) { console.error(`grass-edge: terrain[1]: target found ${n} times (want 1): ${a}`); process.exit(1); } }
for (const [a, b] of E) t = t.replace(a, b);
J.terrain[1] = t;
fs.writeFileSync(P, JSON.stringify(J));
console.log('grass-edge: terrain[1] grass edge noise 0.4 -> 0.18, granite planter kerb on the paving side');

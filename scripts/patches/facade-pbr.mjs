// public/data/streamer-shaders.json (one-line JSON): CC0 Poly Haven facade, roof and tile textures for ordinary buildings.
// Usage: node scripts/patches/facade-pbr.mjs (base: main 11aa7862). Textures: scripts/textures/build-facade-pbr.py, records in docs/ASSETS.md.
// Two files, two samplers: villa_brick_albedo.webp and facade_detail_atlas.webp (four grey 512 px maps in one 1024 px image).
// - Red brick walls (wall archetype 4 and plain low walls whose colour is brick red): photo brick replaces the procedural brick.
//   The palette colour still sets the tone; the photo adds per-brick variation, grey mortar joints and relief (bump from the brick height tile).
// - About 62% of warm beige villas (archetype 1, picked per building seed): small glazed wall tiles (atlas tile map: luminance + bump).
// - Other painted walls (archetypes 1, 2, 3, 5 and plain walls): painted plaster mottling (atlas plaster map, +-14% luminance).
// - Flat roofs (normal y > 0.9, not giwa): painted concrete luminance detail (atlas roof map); on green roofs (urethane waterproofing, ROOF_PALETTE 1, 2, 12)
//   worn patches show grey concrete, gated by a 16 m noise so the 2.56 m tile does not repeat visibly. Paint is semi-gloss, worn spots rough.
// Texture coordinates use vR01L = world position minus uR01O, an 8192 m grid anchor near the camera (src/streamer.js), so regional cities
// 300 km from the Seoul origin keep full float precision. Tile sizes divide 8192 m: brick 0.941 m (14 courses of 67 mm), tile 1.6 m,
// plaster 2.048 m, roof 2.56 m. Atlas reads inset the tile edge by the mip footprint and fade to the mean past mip 4, so tiles do not bleed.
// uR01Fac stays 0 when either texture fails to load: the old procedural look stays.
// Window glass, window lights, night emissive, wet and snow layers are untouched. Fails without writing if any target is missing or already patched.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const d = JSON.parse(readFileSync(P, 'utf8'));
if (d.ui.pbr.includes('facade_detail_atlas')) { console.error('facade-pbr: already applied'); process.exit(1); }
const hook = (sec, k) => { const p = d[sec].find(([n]) => n === k); if (!p) throw new Error(`missing ${sec}:${k}`); return p; };
let n = 0;
const rep = (pair, a, b) => { const c = pair[1].split(a).length - 1; if (c !== 1) { console.error(`facade-pbr: ${c} matches (expected 1): ${a.slice(0, 80)}`); process.exit(1); } pair[1] = pair[1].replace(a, () => b); n++; };

// vertex: precision safe local position (shared by wall and road; road does not read it)
const rvC = d.misc.r01v.find(([k]) => k === 'common'), rvP = d.misc.r01v.find(([k]) => k === 'project_vertex');
rep(rvC, 'varying float vR01D;', 'varying float vR01D;uniform vec3 uR01O;varying vec3 vR01L;');
rep(rvP, 'vR01D=surfaceDetail;}', 'vR01D=surfaceDetail;vR01L=r01p.xyz-uR01O;}');

const LUM = 'vec3(.2126,.7152,.0722)';
// wall common: uniforms, atlas read, brick colour, plaster and bump helpers
rep(hook('wall', 'common'), 'uniform sampler2D tR01GiwaA,tR01GiwaN,tR01GranA,tR01GranN;',
  'uniform sampler2D tR01GiwaA,tR01GiwaN,tR01GranA,tR01GranN;uniform float uR01Fac;uniform sampler2D tR01BrickA,tR01At;varying vec3 vR01L;'
  + 'float r02At(vec2 u,vec2 o,vec2 dx,vec2 dy,float m){float l=log2(max(max(length(dx),length(dy))*512.,1e-6)),e=(.5*exp2(clamp(l,0.,4.))+.5)/512.;return mix(textureGrad(tR01At,o+clamp(fract(u),e,1.-e)*.5,dx*.5,dy*.5).r,m,S(3.,4.,l));}'
  + `vec3 r02Brk(vec3 c,vec2 m,vec2 dx,vec2 dy){vec3 a=textureGrad(tR01BrickA,m*1.0625,dx*1.0625,dy*1.0625).rgb;float l=dot(a,${LUM}),hi=max(a.r,max(a.g,a.b)),s=(hi-min(a.r,min(a.g,a.b)))/max(hi,1e-3);`
  + 'return mix(c*(l/.112)*mix(vec3(1.),a/max(l,1e-3)*(.112/vec3(.1548,.1019,.0859)),.45),vec3(1.,.98,.95)*clamp(l*1.25,.12,.4),1.-S(.08,.16,s));}'
  + 'float r02Pl(vec2 m,vec2 dx,vec2 dy){return .72+.56*r02At(m*.48828125,vec2(.5),dx*.48828125,dy*.48828125,.5);}'
  + 'vec3 r02Bp(vec2 u,vec2 o,vec2 dx,vec2 dy,float k,vec3 T,vec3 N){float h=r02At(u,o,dx,dy,0.);return normalize(N-k*((r02At(u+vec2(1./512.,0.),o,dx,dy,0.)-h)*T+(r02At(u+vec2(0.,1./512.),o,dx,dy,0.)-h)*cross(N,T)));}');

const col = hook('wall', 'color_fragment');
// top level: local wall/roof coordinates and their screen derivatives (outside any branch), flags read by the normal hook
rep(col, 'wlX=dFdx(wlU),wlY=dFdy(wlU);', 'wlX=dFdx(wlU),wlY=dFdy(wlU);vec2 wqM=vec2(dot(vR01L,wT),vR01L.y),wqX=dFdx(wqM),wqY=dFdy(wqM),rqM=vec2(vR01L.x,-vR01L.z)*.390625,rqX=dFdx(rqM),rqY=dFdy(rqM);float wQb=0.,wQt=0.,rCo=0.,rRg=.86;');
// brick archetype: photo brick replaces the procedural courses (lintel strip kept)
rep(col, 'vec3(.24,.22,.2),mrt*.55),vec3(.06,.065,.072),lnt);', 'vec3(.24,.22,.2),mrt*.55),vec3(.06,.065,.072),lnt);if(uR01Fac>.5){wlC=mix(r02Brk(bC*mix(.82,.94,wOv),wqM,wqX,wqY),vec3(.06,.065,.072),lnt);wQb=1.-lnt;}');
// warm villa archetype: glazed small tiles on most buildings (per building seed)
rep(col, '*mc;shd=1.-.24*S(.72,.8,wFu.y);wRg=.74;wMt=.04;}', '*mc;shd=1.-.24*S(.72,.8,wFu.y);wRg=.74;wMt=.04;if(uR01Fac>.5&&pxH(vec2(float(wCl.x),7.31))<.62){float tq=r02At(wqM*.625,vec2(0.),wqX*.625,wqY*.625,.5);wlC*=.55+.9*tq;wRg=mix(.5,.86,1.-S(.3,.44,tq));wQt=1.;}}');
// painted walls: plaster mottling
rep(col, 'wWm=gMk*wFc;', 'if(uR01Fac>.5&&isR<.5&&wQt<.5&&(wA==1||wA==2||wA==3||wA==5))wlC*=r02Pl(wqM,wqX,wqY);wWm=gMk*wFc;');
// plain walls (no facade grid: low houses): brick red colour gets photo brick, others plaster
rep(col, '}else diffuseColor.rgb*=(.95+.1*pxH(wB+3.1))*(.96+.08*pxH(floor(vec2(wU,vR01W.y)*6.)));}',
  '}else{diffuseColor.rgb*=(.95+.1*pxH(wB+3.1))*(.96+.08*pxH(floor(vec2(wU,vR01W.y)*6.)));vec3 pC=vColor.rgb;if(uR01Fac>.5&&(pC.r-pC.b)/max(pC.r+pC.g+pC.b,1e-4)>=.125){diffuseColor.rgb=r02Brk(diffuseColor.rgb,wqM,wqX,wqY);wQb=1.;}else if(uR01Fac>.5)diffuseColor.rgb*=r02Pl(wqM,wqX,wqY);}}');
// flat roofs: coating detail, worn grey patches on green roofs
rep(col, 'rPl);float wD=step(-.5,vR01D)',
  `rPl);rCo=uR01Fac*S(.9,.97,rN.y)*step(9000.,vR01D)*(1.-rRf)*(1.-tG);if(rCo>.001){vec3 vC=vColor.rgb;float cL=pow(r02At(rqM,vec2(0.,.5),rqX,rqY,.41),2.2),cM=S(.3,.7,trN(vR01L.xz*.06+3.7)),cG=S(.012,.035,vC.g-max(vC.r,vC.b)),cW=S(.19,.34,cL)*(.35+.65*cM);`
  + 'vec3 cB=diffuseColor.rgb*(1.+(.3+.2*cM)*(clamp(cL/.1362,.5,1.8)-1.))*(1.+.12*cW*(1.-cG));float cK=cW*cG*.75;diffuseColor.rgb=mix(diffuseColor.rgb,mix(cB,vec3(.28,.28,.27)*(.85+.3*clamp(cL/.3,0.,1.5)),cK),rCo);rRg=mix(mix(.86,.62,cG),.88,cK);}float wD=step(-.5,vR01D)');
// roughness: roof coat between plinth and wet layers
const rg = hook('wall', 'roughnessmap_fragment');
rep(rg, 'roughnessFactor=mix(mix(mix(mix(mix(roughnessFactor', 'roughnessFactor=mix(mix(mix(mix(mix(mix(roughnessFactor');
rep(rg, ',.58,rPl),.34,wSp)', ',.58,rPl),rRg,rCo),.34,wSp)');
// normals: brick photo normal, tile bump (not on window glass)
const nm = hook('wall', 'normal_fragment_maps');
nm[1] += 'if(wQb*(1.-wWm)>.01)normal=normalize(mix(normal,normalize((viewMatrix*vec4(r02Bp(wqM*1.0625,vec2(.5,0.),wqX*1.0625,wqY*1.0625,1.6,wT,rN),0.)).xyz),wQb*(1.-wWm)*(1.-wS*.75)));'
  + 'if(wQt*(1.-wWm)>.01)normal=normalize(mix(normal,normalize((viewMatrix*vec4(r02Bp(wqM*.625,vec2(0.),wqX*.625,wqY*.625,1.4,wT,rN),0.)).xyz),wQt*(1.-wWm)*.8));';
n++;

// loader tables: textures 13, 14 (after bark 11, 12; 'villa_brick_albedo' ends in o: sRGB, the atlas is linear), uniform set, cache key
d.ui.pbr.push('villa_brick_albedo', 'facade_detail_atlas');
d.ui.r01[0] += ',uR01Fac,tR01BrickA,tR01At';
d.ui.pbrB.push([0, 'uR01Fac', 'tR01BrickA', 'tR01At', 13, 14]);
const hk = d.ui.hk.find(h => h[1] === 'r01-wall-detail-v4-t45'); if (!hk) { console.error('facade-pbr: wall cache key not found'); process.exit(1); }
hk[1] = 'r01-wall-detail-v5-t45';
writeFileSync(P, JSON.stringify(d));
console.log(`facade-pbr: streamer-shaders.json ${n} shader edits + loader tables`);

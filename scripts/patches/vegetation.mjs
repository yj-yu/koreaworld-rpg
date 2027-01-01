// Run with --write to install the vegetation layers, or without it to check them.
import { readFileSync, writeFileSync } from 'node:fs';
import { scans, relief } from './surface-scans.mjs';
import assert from 'node:assert/strict';

const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const original = readFileSync(file, 'utf8');
const data = JSON.parse(original);
const { terrain, ui, misc } = data;
// Start the stem at its first lateral fork, including on winter twigs.
// A dangling stem below a vertical card looks like a truncated branch.
data.tex.stems[0] = [256,409,256,130,4.3];
data.tex.fol.st[1]='rgba(143,128,94,.95)';
if (!ui.pbr.includes('turf')) ui.pbr.push('turf');
if (!terrain[0].includes('tTurf')) terrain[0] += '\nuniform sampler2D tTurf;uniform float uTurf;\n';

for (const name of ['scan_tint', 'scan_relief']) if (!ui.pbr.includes(name)) ui.pbr.push(name);
const marker = '/* surface scans */';
terrain[0] = terrain[0].split(marker)[0].trimEnd() + '\n' + marker + scans + relief;

// Both transforms repeat exactly across 8192 m origin changes. Evaluate
// derivatives outside the mask and rotate the second slope back to world XZ.
const start = terrain[1].indexOf('float gF2=');
const end = terrain[1].indexOf('vec3 tB=mix(', start);
assert.ok(start > 0 && end > start);
const layer = `float gF2=1.-S(.04,.16,length(fwidth(vTrL.xz)));
if(gF2>.001&&grassy){
  float gm=trN(r03(vTrL.xz,8.,1024.)+trN(r03(vTrL.xz,1.9,1024.)+2.)*1.4)*.6+trN(r03(vTrL.xz,15.,1024.)+3.3)*.4;
  nG*=mix(1.,1.-.55*.5+.55*gm,gF2);
}}}
// Reconstruct a worn transition before the terrain and path colours mix.
// Keep the footpath core clear and vary its shoulder at soil and tuft scales.
if(uTrace>1.5 && abs(tGq)<.23 && tGs>.1){
  float sand=trN(r03(vTrL.xz,5.2,1024.));
  float fleck=trN(r03(vTrL.xz,24.,1024.));
  float d=tGq+.11*(sand-.5)+.064*(fleck-.5);
  float verge=1.-S(.012,.17,abs(d));
  tG=mix(tG,S(-.084,.084,d),tGs);
  tU=(1.-tG)*(1.-w0)*(1.-tFd)*(1.-tFld);
  tFm=tG*(1.-S(.38,.44,vColor.g))*(1.-S(1.5,1.8,vColor.r/max(vColor.b,.001)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.108,.072)*(.55+.82*fleck),verge*.85*tGs);
  nG=mix(nG,vec3(.14,.11,.048)*(.62+.81*sand),verge*.82*tGs);
}
// Woods and lawn stop short of a house: a strip of poured concrete runs round its walls, as on any Korean lot, so doors and steps
// do not open onto the forest floor. Its width of about 2.8 m is an estimate. The distance comes from src/wall-map.js.
float apron=0.,apronEdge=0.;
if(uRoadAge>.5&&tG>.01&&distance(vTrW,cameraPosition)<900.){
  float fade=1.-S(600.,900.,distance(vTrW,cameraPosition));
  vec3 wallAt=surfaceRead(tWall,vTrW.xz/2000.,vec2(0.),vec2(0.));
  float wallD=wallAt.r*8.-2.;
  if(wallD<3.2){
    float edge=2.8-wallD+.22*(tMs-.5)+.1*(tMi-.5),soft=max(length(fwidth(vTrL.xz)),.02);
    apron=clamp(edge/soft+.5,0.,1.)*tG*(1.-tW)*fade;
    apronEdge=1.-S(.0,.35,edge);
    tG-=apron;
    tFm*=1.-apron;
  }
}
float groundRough=0.;
vec2 turfSlope=vec2(0.);
{
  vec2 coord=vTrL.xz*.5,dx=dFdx(coord),dy=dFdy(coord);
  float bank=tFm*S(.008,.075,1.-tN.y)*(1.-tW);
  float amount=(1.-S(.01,.055,length(abs(dx)+abs(dy))))*uTurf*tG*(1.-tW)*(1.-.38*tFm);
  if(amount>.001){
    mat2 rot=mat2(.75,.5,-.5,.75);
    vec3 a=textureGrad(tTurf,coord,dx,dy).rgb-.502;
    vec3 b=textureGrad(tTurf,rot*coord,rot*dx,rot*dy).rgb-.502;
    float weight=.18+.56*tMi;
    float blade=mix(a.g,b.g,weight)*amount;
    nG*=clamp(1.+blade*vec3(2.45,2.1,1.55),.42,1.98);
    turfSlope=mix(a.rb,b.rb*rot,weight)*amount;
    // Exposed earth below the canopy, broken up at turf and pebble scales.
    if(bank>.002){
      float humus=S(.32,.69,.47*tCn+.31*tMs+.22*tMi+blade*.7);
      float fleck=S(.12,.29,a.g-b.g);
      vec3 earth=mix(vec3(.057,.041,.024),vec3(.16,.113,.061),tMi);
      earth*=clamp(.91+2.4*blade+.66*fleck,.4,2.);
      nG=mix(nG*(.74+.46*tCn),earth,bank*amount*humus*.92);
      turfSlope*=1.+bank*(.52+fleck);
    }
  }
  // Keep both plant layers in metres. Use different orientations so leaf
  // clumps do not repeat in lockstep with the smaller grass features.
  float footprint=max(length(dx),length(dy));
  float area=sqrt(abs(dx.x*dy.y-dx.y*dy.x));
  float closeUp=uScans*tG*(1.-tW)*(1.-S(.012,.064,max(.39*footprint,area)));
  if(closeUp>.001){
    mat2 turn=mat2(.625,.625,-.625,.625);
    vec2 sight=groundView(cameraPosition-vTrW,tN);
    SurfaceSample lawn=groundScan(vec2(0.,1.),coord,dx,dy,sight,1.32);
    SurfaceSample fall=groundScan(vec2(1.,1.),turn*coord,turn*dx,turn*dy,turn*sight,1.64);
    float canopy=clamp(.85*tFm+.46*bank,0.,1.);
    float debris=S(.41,.72,.5*tCn+.27*tMi+.23*tMs+.18*(fall.tint.r-lawn.tint.g));
    float cover=canopy*debris;
    vec3 green=mix(nG,vec3(.093,.145,.043),.43)*lawn.tint*lawn.tint;
    vec3 litter=vec3(.105,.062,.025)*fall.tint*mix(vec3(.76),fall.tint,.38);
    // Mown and sparse patches must remain visible beyond the blade LOD.
    float thin=S(.50,.74,tMs*.47+tCn*.29+tMi*.24);
    green=mix(green,vec3(.116,.092,.048)*lawn.tint,thin*.52);
    vec3 floorColor=mix(green,litter,cover);
    // Darken the gaps below the grass tips, not the entire lawn.
    float root=S(.37,.79,1.-dot(lawn.tint,vec3(.24,.59,.17)));
    floorColor*=1.-.28*root*(1.-cover);
    // Reintroduce the macro canopy shade in filtered mips.
    floorColor*=mix(1.,.7+.53*tMs,S(.009,.04,footprint));
    // Sample the same cut lawn from root to tip along the sight line.
    // Restrict relief to the existing grass mask. The path, snow, litter
    // and rocks use separate layers, including at tile boundaries.
    float blades=(1.-S(.002,.012,area))*(1.-cover)*(1.-tFm)*amount;
    if(uTrace>1.5 && blades>.001){
      vec2 gust=vec2(.003,.0015)*sin(uTime*2.1+dot(vTrL.xz,vec2(1.53398,.76699))+tMs*4.);
      vec2 parallax=clamp(sight,vec2(-2.),vec2(2.))*(.023-.015*thin);
      vec3 stalks=vec3(0.);
      float occluded=0.;
      for(int j=0;j<6;j++){
        float h=(5.5-float(j))/6.;
        vec2 patchUV=coord+h*(parallax-h*gust);
        vec3 sprig=textureGrad(tTurf,patchUV,dx,dy).rgb;
        float alpha=S(.46,.58,sprig.g-(.112+.066*thin)*h)*(.91-.25*h)*(1.-occluded);
        stalks+=alpha*mix(vec3(.29,.38,.23),vec3(1.95,1.87,1.16),h)*(.72+.56*sprig.g);
        occluded+=alpha;
      }
      floorColor*=mix(vec3(1.),stalks+vec3(.58)*(1.-occluded),blades*.85);
    }
    nG=mix(nG,floorColor*(.68+.52*tCn),closeUp*.94);
    turfSlope=mix(turfSlope,mix(lawn.slope,fall.slope*turn,cover),closeUp*.85);
    groundRough=closeUp*(mix(lawn.rough,fall.rough,cover)-.13);
  }
}
`;
terrain[1] = terrain[1].slice(0, start) + layer + terrain[1].slice(end);
terrain[2] = terrain[2].split(marker)[0].trimEnd() + '\n' + marker + `
roughnessFactor+=groundRough*(1.-trSn)*(1.-gM)*(1.-tRk)*(1.-wM)*(1.-wetHere);
`;
const normal = 'pW=max(pW,f*.82);';
assert.ok(terrain[3].includes(normal));
if (!terrain[3].includes('turfSlope')) terrain[3] = terrain[3].replace(normal,
  normal + 'pN+=vec3(turfSlope.x,0.,turfSlope.y)*(1.-trSn)*(1.-gM)*(1.-tRk)*1.45;');

// Keep fine twigs in the filtered canopy. Use the existing sun for warm
// backlighting on green leaves only, excluding snow and bare branches.
const set = (name, code) => {
  const pair = misc.fol.find(([key]) => key === name);
  if (pair) pair[1] = code;
  else misc.fol.push([name, code]);
};
set('common','uniform float uNight,uWet;');
set('color_fragment', `
#ifdef USE_MAP
float shrunk=length(fwidth(vMapUv));
// Small mips of a leafy card lose their cover: without this a crown a few hundred metres off fails the alpha test and is gone.
diffuseColor.a*=1.+.42*smoothstep(.002,.022,shrunk)+2.2*smoothstep(.012,.05,shrunk);
#endif
`);
// The interpolated crown normal is smooth across the entire spray.
// Pick up the two halves of each leaf without flipping a backlit card.
set('normal_fragment_maps', `
#ifdef USE_MAP
float bladeTone=dot(sampledDiffuseColor.rgb,vec3(.25,.63,.12));
vec2 roll=vec2(dFdx(bladeTone),dFdy(bladeTone));
float bladeDetail=1.-smoothstep(.002,.014,length(fwidth(vMapUv)));
// Folded ribs and a diffuse underside break up broad coplanar highlights.
normal=normalize(normal+vec3(roll,0.)*bladeDetail*1.24);
diffuseColor.rgb*=1.+bladeDetail*(.19*(bladeTone-.36)-(gl_FrontFacing?0.:.082));
float film=uWet*bladeDetail*smoothstep(.002,.035,diffuseColor.g-diffuseColor.b);
roughnessFactor=mix(roughnessFactor,.53+.28*(1.-bladeTone),bladeDetail);
roughnessFactor=mix(roughnessFactor,.22+.12*bladeTone,film);
diffuseColor.rgb*=1.-.16*film;
#endif
`);
set('lights_fragment_end', `
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.13,.06)*(1.-uNight*.85);
#if NUM_DIR_LIGHTS > 0
// Thin-leaf transmission is strongest through the tips facing the viewer.
// Crown normals are smoothed outwards, so face them towards the eye only
// for evaluating transmission. Preserve the diffuse term on the front.
vec3 eye=normalize(vViewPosition),lightDir=directionalLights[0].direction;
vec3 leafNormal=normal*mix(-1.,1.,step(0.,dot(normal,eye)));
float thin=smoothstep(.002,.032,diffuseColor.g-diffuseColor.b)*(1.-uNight);
float vein=clamp(diffuseColor.g*5.5+.45*(1.-min(diffuseColor.a,1.)),0.,1.);
float incidence=clamp(.32-.68*dot(leafNormal,lightDir),0.,1.);
float back=max(dot(-eye,lightDir),0.);
float lobe=back*back; lobe*=lobe;
float shell=1.-abs(dot(leafNormal,eye));
float through=(.06+.18*incidence+.5*lobe*(.32+.68*incidence))*(.42+.58*vein+.19*shell);
vec3 sunFlux=directionalLights[0].color;
vec3 scatter=diffuseColor.rgb*vec3(1.42,1.15,.45)*sunFlux/(1.+.26*sunFlux);
// Forward scattering through the lamina. The narrow peak gives
// translucent margins against the sky without lifting shaded twigs.
float rim=shell*shell*(.14+.45*lobe);
float forward=lobe*lobe;
// A blade is glossy, a spray of small ones is not: at a grazing sun the full
// gloss of the flat card turned whole trees white.
reflectedLight.directSpecular*=.22;
reflectedLight.indirectDiffuse+=scatter*thin*(through+.37*rim+.22*forward*forward*vein);
#ifdef USE_MAP
vec3 halfDir=normalize(lightDir+eye);
float highlight=pow(max(0.,dot(leafNormal,halfDir)),62.);
reflectedLight.directSpecular+=sunFlux*film*highlight*(.07+.25*shell)*(1.-incidence);
#endif
#endif
`);
// A stable phase per tree, independent of pool index, camera and wind.
// Shift normal and pigment UVs together so flakes stay on the same ridges.
misc.barkV=[['common','varying float vCollar;'],['uv_vertex',`
vCollar=1.-smoothstep(.002,.155,position.y);
#if defined(USE_INSTANCING) && defined(USE_MAP) && defined(USE_NORMALMAP)
vec2 offset=fract(instanceMatrix[3].xz*vec2(.171875,.234375));
vMapUv+=offset;
vNormalMapUv+=offset;
#endif
`]];
misc.bark=[['common','varying float vCollar;'],['color_fragment',`
#ifdef USE_MAP
vec2 barkUv=vMapUv*vec2(3.,1.93);
float closeBark=1.-smoothstep(.018,.074,length(fwidth(barkUv)));
vec3 flakes=texture2D(map,barkUv).rgb;
float grain=dot(flakes,vec3(.3,.57,.13));
float fissure=1.-smoothstep(.04,.23,grain);
float stain=smoothstep(.11,.43,grain)*vCollar;
diffuseColor.rgb*=mix(vec3(1.1,1.09,1.035),vec3(.89,1.15,.82),stain);
diffuseColor.rgb*=1.+closeBark*(.41*(grain-.19)-.21*fissure);
#endif
`],['roughnessmap_fragment',`
#ifdef USE_MAP
roughnessFactor=clamp(.84+.11*fissure-.115*vCollar,.64,.97);
#endif
`],['normal_fragment_maps',`
#if defined(USE_MAP) && defined(USE_NORMALMAP_TANGENTSPACE)
vec3 fibre=texture2D(normalMap,barkUv).xyz*2.-1.;
normal=normalize(normal+tbn*vec3(fibre.xy,0.)*(.43*closeBark));
#endif
`]];
const packed = JSON.stringify(data);
if (process.argv.includes('--write')) writeFileSync(file, packed);
else assert.ok(original === packed, 'run node scripts/patches/vegetation.mjs --write');

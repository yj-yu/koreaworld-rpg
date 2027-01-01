// Rebuild with node scripts/patches/wet-pavement.mjs --write.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { scans, relief } from './surface-scans.mjs';
import { rings } from './rain-rings.mjs';

const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const source = readFileSync(path, 'utf8');
const data = JSON.parse(source);
const edit = (part, code) => {
  const pair = data.road.find(([key]) => key === part);
  const mark = '/* rain film */';
  pair[1] = pair[1].split(mark)[0].trimEnd() + '\n' + mark + '\n' + code.trim() + '\n';
};

// Both road projections need explicit gradients inside divergent masks.
// Supply metres per pixel for wear and a roughness footprint for the facade.
const color = data.road.find(([key]) => key === 'color_fragment');
color[1] = color[1].replace('textureGrad(tStreetWear,uv,stDx*flip*.19375,stDy*flip*.19375).rg',
  'roadProjection(tStreetWear,uv,stDx,stDy,flip*.19375)');
// Do not apply a second full-strength grain over scanned asphalt. Leave
// stGrain itself alone: it also locates paint chips and worn edges.
color[1] = color[1].replaceAll('stGrain*1.85)', 'stGrain*1.85*(1.-.85*uScans*stRoad))');
edit('common', `
uniform float uRain,uTime;
uniform sampler2D uFrontage;
${scans}
${relief}
vec2 roadProjection(sampler2D source,vec2 uv,vec2 dx,vec2 dy,vec2 scale){
  return surfaceRead(source,uv,dx*scale,dy*scale).rg;
}
${rings}
// Intersect the reflected ray with the same four street elevations used
// by the tower glazing. Suppress the approximation outside the two avenues.
float wetBlock(vec3 ray,float gloss,float puddle,float footprint){
  vec3 at=vR01W-vec3(4376.574,26.61,7605.622);
  if(dot(at.xz,at.xz)>250000.||textureSize(uFrontage,0).x<2)return 1.;
  mat2 grid=mat2(.934124,.356949,-.356949,.934124);
  vec2 p=grid*at.xz, d=grid*ray.xz;
  float side=0.;
  vec2 axis=abs(p+28.*d);
  if(axis.y<axis.x){p=p.yx;d=d.yx;side=2.;}
  float dir=sign(d.x);
  float t=(33.-dir*p.x)/max(.04,abs(d.x));
  // Outside the projected block the original smoothstep weight is zero.
  if(abs(p.x)>=31. || abs(d.x)<=.06 || t<=2.)return 1.;
  vec2 hit=vec2(p.y,at.y)+vec2(d.y,ray.y)*t;
  float end=side>0.?304.:430.;
  float k=(1.-S(20.,31.,abs(p.x)))*S(.06,.23,abs(d.x))*(1.-S(end,end+50.,abs(hit.x)));
  k*=S(0.,6.,abs(axis.x-axis.y))*S(2.,11.,t)*(1.-S(120.,151.,hit.y))*S(-2.,1.,hit.y);
  float band=side+step(dir,0.);
  vec2 uv=vec2(.5+hit.x/1024.,(band+clamp((240.-hit.y*1.5)/256.,.04,.96))*.25);
  if(k<.001)return 1.;
  float blur=mix(5.6,.82,gloss)+2.1*S(.012,.17,footprint);
  // Only a continuous film resolves the finer skyline. Keep distant
  // reflections footprint-filtered and exposed aggregate rough.
  if(uTrace>1.5)blur*=1.-.36*puddle*gloss*(1.-S(.04,.19,footprint));
  float wall=roadProjection(uFrontage,uv,vec2(1.,0.),vec2(0.,1.),vec2(blur,blur*1.45)/1024.).r;
  return mix(1.,.065+.98*wall*wall,k);
}
// Shop edges contain actual displayed bays and their on/off and tint bits.
// Intersect the nearest one above the road and below the top of the shop.
vec3 wetShop(vec3 ray){
  // Keep the ray tests together. Diving into the bay decoder inside
  // the loop forces neighbouring pixels to take different paths for
  // each candidate. A dark shop still occludes a lit shop behind it.
  int hit=-1;
  float nearest=46.;
  for(int j=0;j<8;j++){
    vec4 a=uShopEdge[2*j];
    if(a.w<=0.)break;
    highp vec4 b=uShopEdge[2*j+1];
    float approach=-dot(ray.xz,b.xy);
    vec2 rel=vR01W.xz-a.xy;
    float t=dot(rel,b.xy)/max(.09,approach);
    float y=vR01W.y-a.z+t*ray.y;
    float x=dot(rel+ray.xz*t,vec2(-b.y,b.x));
    bool closer=approach>=.09 && t>0. && t<nearest && abs(x)<a.w && y>=0. && y<=3.9;
    nearest=closer?t:nearest;
    hit=closer?j:hit;
  }
  if(hit<0)return vec3(0.);
  highp vec4 a=uShopEdge[2*hit],b=uShopEdge[2*hit+1];
  float x=dot(vR01W.xz-a.xy+ray.xz*nearest,vec2(-b.y,b.x));
  float y=vR01W.y-a.z+nearest*ray.y;
  highp int code=int(b.w),n=code&15;
  float bay=(x/a.w+1.)*.5*float(n);
  int tone=(code>>(4+2*int(bay)))&3;
  vec3 lamp=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
  float lens=1.-S(.26,.51,abs(fract(bay)-.5));
  float veil=S(.0,.68,y)*(1.-S(2.5,3.9,y))*(1.-S(28.,46.,nearest));
  return tone==0?vec3(0.):lamp*(veil*lens*b.z);
}
`);

// Preserve the analytic lane coverage before stRoad excludes paint.
// Separate crossing meshes (2..6) already discard unpainted fragments.
if (!color[1].includes('float lanePaint=')) {
  color[1]=color[1].replace('float rdDet=', 'float lanePaint=0.;float rdDet=')
    .replace('stRoad*=1.-anyP;', 'lanePaint=anyP;stRoad*=1.-anyP;');
}
assert.ok(color[1].includes('lanePaint=anyP;'));
// At junctions two ribbons can have different station origins, widths
// and distances to the junction at the same world point. The near lamp
// meshes already light this area. Use one continuous ambient term there,
// blending to the station-based estimate beyond the detailed pools.
// The lamps light the road themselves out to about 440 m, through the light map
// (public/app-ext/street-glow.js) or on low quality through a pool each
// (props/streetlights.js). The estimate is left for the roads beyond.
const spillStart=color[1].indexOf('if(uNight>.3&&hw>3.)');
const spillEnd=color[1].indexOf('float isCb=',spillStart);
assert.ok(spillStart>=0 && spillEnd>spillStart);
color[1]=color[1].slice(0,spillStart)+`
if(uNight>.3&&hw>3.){
  float distanceToEye=length(vR01W-cameraPosition);
  float stationMix=S(300.,430.,distanceToEye);
  vec3 ambient=vec3(.013,.010,.008)*(.84+.32*mac);
  rdSpill=ambient;
  if(stationMix>.0){
    // Beyond the lamp light map the carriageway gets what the map gives it inside: the same two lamp colours by width (lampWhite in
    // public/app-ext/street-glow.js) and the same level. Fitted on screen at High, 21 h, to asphalt medians by distance: Gangnam-daero
    // (22 m) read 50 to 64 inside and 115, orange, beyond (the old values were fitted to lamps four times as strong); now 48 to 50.
    // A 9 m street read 62 to 74 inside, 1.75 times the boulevard's lamp light (its utility poles carry alley lamps too): the 1.85.
    // Estimates (추정) from those two streets; tests/night-street-light.mjs ties the level to STRENGTH.
    // Since then a mast throws a core below itself (POOL in street-glow.js), which lifts the mean on a boulevard by a fifth: the level
    // is a fifth up and the 1.85 is 1.54, so a 9 m street stays where it was. Worked out from the lamp formula, not read off the screen again.
    float widthK=S(3.,10.,hw),edge=absA/max(hw,1.);
    float farK=S(95.,470.,distanceToEye);
    float pool=abs(fract(al/34.+.16)-.5)*2.;
    float d=pool*pool*3.6+(edge-.77)*(edge-.77)*6.;
    float light=mix(1./(1.+d*d),.34,S(5.,26.,rdAz));
    vec3 tint=mix(vec3(1.,.80,.58),vec3(1.,.91,.78),.5*step(4.25,hw)+.5*step(8.5,hw));
    float blend=S(3.,13.,jDist);
    float local=.0053+blend*light*.0122;
    vec3 estimate=tint*(mix(1.54,1.,widthK)*(local+farK*(.036+.111*light)));
    rdSpill=mix(ambient,estimate,stationMix);
  }
}
`.trimStart()+color[1].slice(spillEnd);
// Fade the drain back out at the outer mesh edge. A road end can overlap
// another carriageway there, so a hard wet stripe would cross live lanes.
const drainStart=color[1].indexOf(',gtr=');
const drainEnd=color[1].indexOf('vec3 col=',drainStart);
assert.ok(drainStart>=0 && drainEnd>drainStart);
color[1]=color[1].slice(0,drainStart)+`,gtr=S(hw-.45,hw,absA)*S(0.,2.,jDist);
if(uTrace>1.5){
  float inset=hw-absA;
  float trough=S(.01,.16,inset)*(1.-S(.18,.48,inset));
  gtr=trough*S(1.,5.,jDist)*S(.23,.71,mac+.35*stGrain);
}
`+color[1].slice(drainEnd);
// Footpaths are a separate ribbon over the terrain. Carry its existing
// ragged boundary into the material instead of cutting to asphalt at once.
color[1]=color[1].replace('if(pe<pn*.9-.12)discard;', 'pathEdge=pe-(pn*.3-.06);if(pathEdge<0.)discard;')
  .replace('float lanePaint=0.;float rdDet=', 'float lanePaint=0.;float pathEdge=1.;float rdDet=');
assert.ok(color[1].includes('pathEdge=pe-'));
edit('color_fragment', `
if(uTrace>1.5 && pathEdge<.5 && rdFw<.13){
  float grit=trN(r03(stPos,21.,1024.));
  float patchiness=trN(r03(stPos,6.25,1024.));
  // A small, world-locked fringe exposes the actual grass underneath.
  // Coarse grit fades before it becomes subpixel at grazing angles.
  float detail=1.-S(.009,.041,rdFw);
  float chips=trN(r03(stPos,53.,1024.));
  float shoulder=pathEdge+.17*(grit-.5)+.24*(patchiness-.5)+detail*.11*(chips-.5);
  if(shoulder<.048*detail && pathEdge<.19*detail)discard;
  float edge=1.-S(.012,.29,shoulder);
  vec3 fines=mix(vec3(.10,.065,.037),vec3(.26,.208,.139),grit);
  fines*=.8+.4*chips+.41*S(.68,.83,chips);
  vec3 shoots=vec3(.068,.111,.032)*(.37+.75*grit+.55*chips);
  vec3 verge=mix(fines,shoots,1.-S(-.038,.11,shoulder));
  diffuseColor.rgb=mix(diffuseColor.rgb,verge,edge*(1.-rdSn)*(1.-S(.05,.13,rdFw)));
}
// The road mask already excludes paint, utility lids and sidewalk paving.
// Bitumen stays smoother between the stones under a rain film.
vec3 roadScan=vec3(0.);
vec2 walkSlope=vec2(0.);
vec2 sight=groundView(cameraPosition-vR01W,normalize(vR01N));
float grainMix=uScans*stRoad*rdAsp*(1.-rdSn)*(1.-S(.023,.12,rdFw));
if(grainMix>.001){
  // Finer aggregate. Match both gradients to the new repeat distance so
  // that subpixel chips fade smoothly at a grazing angle.
  SurfaceSample aggregate=groundScan(vec2(0.),stPos*.55,stDx*.55,stDy*.55,sight,.58*(1.-rdPud));
  float grit=dot(aggregate.tint,vec3(.25,.6,.15))-1.;
  roadScan=vec3(aggregate.slope,aggregate.rough-.35*grit)*grainMix;
  diffuseColor.rgb*=mix(vec3(1.),clamp(aggregate.tint-.12*grit,.68,1.36),grainMix);
}
// Concrete aggregate sits under the existing herringbone and tactile ribs.
float poreMix=uScans*stPaved*(1.-rdSn)*(1.-.8*walkSeal)*(1.-S(.017,.085,rdFw));
if(poreMix>.001){
  SurfaceSample pores=groundScan(vec2(1.,0.),stPos,stDx,stDy,sight,.92);
  walkSlope=pores.slope*poreMix;
  if(uTrace>1.5){
    // Recessed joints retain dirt after the paving faces have worn clean.
    float joint=1.-S(-.33,-.035,walkHeight);
    vec3 paving=mix(vec3(.91,.935,.96),vec3(.56,.53,.49),joint);
    diffuseColor.rgb*=mix(vec3(1.),paving,poreMix);
  }
  diffuseColor.rgb*=mix(vec3(1.),clamp(pores.tint,.56,1.4),.86*poreMix);
}
// Pigment wears off the peaks of the aggregate. Lock pits and scuffs to
// the street rather than the camera, fading each scale at its pixel size.
float coat=0.,chips=0.;
vec2 beadSlope=vec2(0.);
if(uTrace>1.5 && rdFw<.14 && vR01N.y>.85){
  float decal=step(1.5,rdDet)*(1.-step(6.5,rdDet));
  coat=max(lanePaint,decal)*(1.-rdSn)*(1.-S(.044,.14,rdFw));
  if(coat>.001){
    float tooth=trN(r03(stPos,45.,1024.));
    float flakes=trN(r03(stPos,12.,1024.));
    float fade=1.-S(.008,.035,rdFw);
    float grain=mix(.5,tooth,fade);
    float worn=trN(r03(stPos,2.75,1024.));
    float pits=.42*flakes+.38*grain+.20*worn+stGrain*.47;
    chips=S(.61,.82,pits)*mix(.26,.78,fade);
    vec3 pigment=diffuseColor.rgb*(.66+.24*worn+.18*grain);
    vec3 base=vec3(.071,.067,.063)*(1.+stGrain);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(pigment,base,chips),coat);
    beadSlope=vec2(grain-.5,flakes-.5)*coat*(.24+.31*chips)*(1.-S(.018,.064,rdFw));
    // Painted crossings share the rain film but retain a different lobe.
    rdAsp=max(rdAsp,coat);
    stRoad=max(stRoad,coat*.76);
  }
  if(stRoad>.1 && rdAsp>.5 && coat<.01){
    float splotch=trN(r03(stPos,.75,1024.));
    float fines=trN(r03(stPos,7.5,1024.));
    float scar=S(.57,.83,splotch*.67+fines*.33)*rdWt*stNear;
    diffuseColor.rgb*=1.-.32*scar;
    rdPud=clamp(rdPud+wetHere*stNear*(.37*(splotch-.5)+.25*scar),0.,1.);
    rdRough-=.13*scar;
  }
}
// Bitumen between the aggregate stays dark. Abrasion exposes mineral
// faces on the wheel paths. The same filtered grain drives colour and relief.
if(uTrace>1.5 && stRoad>.001 && rdAsp>.1){
  float asphalt=clamp(stRoad*(1.-coat)*(1.-rdSn),0.,1.);
  float exposed=S(-.11,.16,stGrain+.31*roadScan.z);
  float binder=(1.-exposed)*stNear*(1.-.36*rdWt);
  float scrub=rdWt*(.05+.12*exposed)*stNear;
  // Aggregate is close to neutral grey. A cold tint here turned dry asphalt navy in the shade.
  vec3 stone=vec3(.69,.7,.715)*(.93+.14*mac+scrub-.24*binder);
  // Night pools and wet patches already absorb some of the skylight.
  float dry=1.-max(.58*rdWet,.55*uNight);
  diffuseColor.rgb*=mix(vec3(1.),stone,asphalt*dry);
  // Water collects between the stones before it covers the high points.
  rdPud=clamp(rdPud+wetHere*asphalt*(.22*binder+.14*rdWt),0.,1.);
}
float rdWater=0.;
vec2 rdRing=vec2(0.);
if(wetHere>.001&&rdAsp>.1&&vR01N.y>.8){
  float edge=(mac-.5)*.4+stGrain+roadScan.z;
  float pool=clamp(rdPud*(1.+edge*1.24+stWear*.7),0.,1.);
  // Micro hollows retain a little water. No standing pools on steep roads.
  pool*=S(.946,.999,vR01N.y);
  if(uTrace>1.5){
    float rim=1.-S(.028,.17,rdFw);
    // Linked hollows at two scales. Preserve dry stone peaks through
    // the light film and let water mask their relief only inside a pool.
    float basin=trN(r03(stPos,.44,1024.)+vec2(17.,4.));
    float worn=trN(r03(stPos,3.25,1024.));
    float fill=S(.48,.68,basin*.49+mac*.24+worn*.27+.14*stWear-.23*roadScan.z);
    float standing=fill*S(.985,.999,vR01N.y)*S(.18,.77,wetHere);
    float ridges=clamp(.77+.65*(worn-.5)+.33*fill-.43*roadScan.z,.38,1.);
    pool=mix(pool,max(standing,S(.22,.87,pool)*(.54+.46*fill))*ridges,rim*.94);
    diffuseColor.rgb*=1.-rim*(.19*pool+.14*(1.-worn));
    // Worn wheel paths displace the shallow film onto the shoulders.
    // Keep full pools in deep hollows and the continuous gutter below.
    float path=clamp(rdWt,0.,1.)*(1.-isWalk)*rim;
    float drain=(1.-S(.46,.94,standing))*path;
    float islands=S(.28,.72,worn+.27*roadScan.z-.14*fill);
    pool*=1.-drain*(.32+.52*islands);
    pool*=1.-.28*islands*rim*(1.-standing);
    rdPud=mix(rdPud,pool,rim*.69);
  }
  // The gutter sheet is one body of water, not hollows between stones.
  pool=max(pool,rdGut);rdPud=max(rdPud,rdGut);
  float film=.16+.19*S(-.21,.19,edge);
  if(uTrace>1.5)film*=1.-.48*clamp(rdWt,0.,1.)*(1.-isWalk)*(1.-S(.026,.13,rdFw));
  rdWater=wetHere*rdAsp*(1.-rdSn)*mix(film,1.,pool)*(1.-S(.14,.65,rdFw));
  // Rained-on paving blocks carry a film of water over the whole face and more in the joints and low blocks, so the pavement
  // has a sheen toward the sky and the lit fronts and rain rings like the road, and reads darker (with road.4 about .44 of dry,
  // .31 in the joints). Film .42, pooled +.30, joint +.28 are estimates: no survey of paving levels is packed.
  if(isWalk>.5)rdWater=max(rdWater,wetHere*(1.-rdSn)*(.42+.30*rdPud+.28*clamp(-9.*walkHeight,0.,1.))*(1.-S(.14,.65,rdFw)));
  if(uRain>.001&&rdWater>.05&&rdFw<.072){
    rdRing=rainSlope(vR01L.xz,uTime,rdFw*.5)*uRain*(1.-S(.014,.072,rdFw));
  }
  diffuseColor.rgb*=1.-.22*rdWater;
}
`);
edit('normal_fragment_maps', `
if(poreMix>.001){
  vec3 bump=mat3(viewMatrix)*vec3(walkSlope.x,0.,walkSlope.y);
  normal=normalize(normal+(bump-normal*dot(bump,normal))*(1.-.6*wetHere));
}
float rdFresnel=0.,rdGloss=0.;
if(coat>.001)normal=normalize(normal+mat3(viewMatrix)*vec3(beadSlope.x,0.,beadSlope.y));
if(rdWater>.001){
  // A filled depression levels the gravel normal but retains the rain waves.
  vec3 up=normalize(mat3(viewMatrix)*vR01N);
  rdGloss=S(.59,.82,1.-roughnessFactor)*rdWater;
  normal=normalize(mix(normal,up,rdGloss*(.42+.43*rdPud))+mat3(viewMatrix)*vec3(rdRing.x,0.,rdRing.y)*(.41*rdWater));
  float g=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  // Schlick water/air interface, n = 1.333. Dampen grazing microfacets
  // on coarse asphalt. This response drives both probes and screen rays.
  rdFresnel=.02037+(.97963-.58*roughnessFactor)*g*g*g*g*g;
}
`);
// The original two layers of amber street lamps only contribute after dusk.
const em = data.road.find(([key]) => key === 'emissivemap_fragment');
// Skip both light layers during daylight, including their three noise
// fields. Reject low-energy streaks before computing their grain and tint.
if (!em[1].includes('if(uNight>.15){vec2 vd=')) {
  em[1] = em[1]
    .replace('vec2 vd=rdV.xz/rdH', 'vec3 nRef=vec3(0.);if(uNight>.15){vec2 vd=rdV.xz/rdH')
    .replace('vec3 nRef=vec3(0.);if(uNight>.15)for(int ly=', 'for(int ly=')
    .replace('vec3 nRef=vec3(0.);for(int ly=', 'for(int ly=')
    .replace('float sh=mix(.88', 'if(st<.001)continue;float sh=mix(.88')
    .replace('*.09*rdPud;totalEmissiveRadiance', '*.09*rdPud;}totalEmissiveRadiance');
}
assert.ok(em[1].includes('if(uNight>.15){vec2 vd=') && em[1].includes('rdPud;}totalEmissiveRadiance'));
// Avoid a second sky highlight in the old additive lamp layer.
em[1]=em[1].replace(/rdFr=\.05[^;]*?,aaS=/,'rdFr=rdFresnel,aaS=')
  .replace('uSkyTint*rdFr*mix(.018,.078,rdPud)*(1.+stOil*.55-.24*stPbr.b)+nRef','nRef');
assert.ok(em[1].includes('rdFr=rdFresnel,aaS='));
// Reuse the prefiltered sky radiance that MeshStandardMaterial has already
// evaluated at the rippled normal. No second environment read.
edit('lights_fragment_end', `
if(rdWater>.001){
  vec3 v=normalize(cameraPosition-vR01W);
  vec3 n=normalize(normal*mat3(viewMatrix));
  vec3 ray=reflect(-v,n);
  ray.y=max(.035,ray.y);
  vec3 sky=uSkyTint;
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
    sky=radiance;
  #endif
  float facade=uNight>.93?1.:wetBlock(ray,rdGloss,rdPud,rdFw);
  // At night retain the dark gaps between pools, including at shallow angles.
  float filmGrain=clamp(.77+1.64*stGrain-.81*roadScan.z+.29*rdPud,.34,1.08);
  // Keep the probe in scene-linear units through ACES. Near the horizon
  // rough lobes sample below the ground, so restore the skylight there.
  vec3 horizon=uSkyTint;
  #if NUM_HEMI_LIGHTS > 0
    horizon=mix(horizon,hemisphereLights[0].skyColor*.49,.45);
  #endif
  float horizonWeight=1.-S(.025,.54,ray.y);
  sky=mix(sky,max(sky,horizon),.68*horizonWeight);
  // At night a low reflected ray ends on the dark street and its fronts, not on the sky glow: standing water is dark between
  // the lamp streaks. .3 of the sky probe at the horizon is an estimate.
  vec3 ref=sky*mix(.16,1.,facade)*(.93+.19*stGrain)*(1.-.7*uNight*(1.-S(.2,.75,ray.y)));
  ref+=vec3(.11,.14,.17)*length(rdRing)*(1.-.76*uNight);
  if(uNight>.2&&rdWater>.15&&isWalk<.5&&uShopEdge[0].w>0.){
    float strength=S(.15,.33,rdWater)*(1.-S(22.,44.,length(vViewPosition)));
    if(strength>.001)ref+=wetShop(ray)*(.86*S(.2,.75,uNight)*strength);
  }
  // Local grain remains visible in the reflection as the view turns.
  float reflectance=uTrace>1.5?mix(filmGrain,1.,rdGloss*.64):1.;
  // Shallow wet tracks return a continuous strip of sky at grazing angles.
  // Keep the screen reflection and the fallback probe on the same mask.
  if(uTrace>1.5){
    float film=stRoad*(1.-coat)*S(.045,.48,rdFresnel);
    rdWater=mix(rdWater,max(rdWater,wetHere*(.52+.36*rdPud)*(1.-rdSn)),film*(1.-S(.08,.38,rdFw)));
  }
  float reflected=min(1.,rdWater*rdFresnel*reflectance);
  reflectedLight.directDiffuse*=1.-reflected;
  reflectedLight.indirectDiffuse*=1.-reflected;
  // The substrate is still visible through the film. Attenuate its
  // reflection on entry and exit instead of replacing it at full coverage.
  reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*(1.-reflected)*(1.-reflected)+ref*reflected;
}
`);
const next=JSON.stringify(data);
if(process.argv.includes('--write')) writeFileSync(path,next);
else assert.ok(next===source, 'regenerate wet pavement shader');

// Build the entire Three.js fog chunk before Vite rewrites the shader library.
// Development has "fogColor, fogFactor", the shipped source "fogColor,fogFactor".
// The former runtime string substitution silently discarded forward scattering.
// The weights below are a visual approximation, independent of the dust model.
// Rebuild with node scripts/patches/air-depth.mjs --write.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ShaderChunk } from 'three';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const tint = `vec3 fgC = fogColor;
#if (defined(STANDARD) || defined(LAMBERT) || defined(PHONG) || defined(TOON)) && NUM_DIR_LIGHTS > 0
{
  vec3 sun = directionalLights[0].color;
  vec3 hue = sun / max(max(sun.r, sun.g), max(sun.b, 1e-4));
  // Thick weather air is one even colour, the same one the sky fades into.
  float open = step(0., fogNear);
  float ray = open * max(dot(normalize(-vViewPosition), directionalLights[0].direction), 0.);
  float cone = ray * ray * ray;
  // Cooler daylight in the middle distance, tapering back to the horizon.
  // Retain the warm solar halo, nearby signs and unlit night scenes.
  float sky = open * smoothstep(.18, .9, sun.b) * smoothstep(.56, .84, hue.b);
  float veil = sky * (1.-cone) * smoothstep(55., 860., vFogDepth) * (1.-fogFactor);
  fgC = mix(fogColor, min(fogColor * (1.1956 + .3904 * hue), vec3(1.)), .7 * cone * cone);
  fgC *= 1. + veil * vec3(-.22, -.085, .065);
  #ifndef FOG_EXP2
  // Integrate a layer whose aerosol density halves per 330 m of elevation.
  // Blend the forward Mie lobe with a broad, bluer Rayleigh contribution.
  // The ordinary weather fog remains the far boundary and night fallback.
  if(open>.5 && vFogDepth>55. && fogFactor<.999 && sun.r>.14){
    vec3 sight=normalize(-vViewPosition);
    float rise=(vec4(sight,0.)*viewMatrix).y;
    float path=min(length(vViewPosition),fogFar);
    float h=clamp(rise*path/330.,-10.,10.);
    float density=exp2(-max(cameraPosition.y,0.)/330.);
    float column=abs(h)<.01 ? 1.-.34657*h : (1.-exp2(-h))/(.693147*h);
    float optical=clamp(density*column,.035,1.);
    float mu=dot(sight,directionalLights[0].direction);
    float den=1.5329-1.46*mu;
    float mie=.073/(den*sqrt(den));
    float blue=.72+.28*mu*mu;
    float lit=smoothstep(.14,1.8,sun.r);
    float amount=smoothstep(55.,340.,vFogDepth)*(1.-fogFactor)*lit;
    float tau=(.14*blue+optical*(.38+.35*min(mie,1.)))*path/max(1.,fogFar);
    float scatter=amount*(1.-exp2(-2.1*tau));
    vec3 air=mix(fogColor*vec3(.69,.84,1.09),hue,clamp(mie*.61,.0,.86));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,air,scatter);
  }
  #endif
}
#endif`;

// Leave the first 55 m unchanged and follow the existing fog horizon. The
// correction goes to zero with its slope at the far plane. With the same
// camera there is one lookup-free calculation for terrain, glass and water.
function depth(f, z, far) {
  return `{float gap=max(${z}-55.,0.);float a=1.-${f};float b=a*a;${f}+=.45*b*b*gap/(gap+.35*${far});}`;
}

// At sunset fogColor can exceed the luminance of the horizon. In the
// linear fog path, distant relief used to become a solid, bright sheet at
// fogFar. Temper the veil on elevated ground and let the remaining terrain
// contrast taper off smoothly beyond that range. Artistic coefficients,
// not calibrated atmospheric measurements. The terrain and distant buildings
// already supply altitude and the night blend. Keep nearby buildings and
// water clear, fading into a cooler shade near the low evening skyline.
// No new uniforms or samples. Other materials compile without this block.
// Rain, snow, fog and dust set a negative fogNear: minus the distance in metres
// over which the air takes 1 - 1/e of the contrast (Beer and Lambert). That air
// starts at the eye, unlike the clear ramp. Clear weather keeps its old numbers.
const thick = (f, z, near) => `if(${near}<0.)${f}=1.-exp(${z}/${near});`;
const ridge = `
#if (defined(KR_RIDGE) || defined(KR_SKYLINE)) && !defined(FOG_EXP2)
if (uNight > .16 && uNight < .8) {
  float fade = 1. - 3.125 * abs(uNight - .48);
#ifdef KR_RIDGE
  float h = vTrW.y;
  float level = smoothstep(18., 120., h) * (1.-wM);
#else
  float h = vHw.y;
  float level = smoothstep(.30*fogFar, .82*fogFar, vFogDepth);
#endif
  float rise = (h-cameraPosition.y)/(1.+vFogDepth);
  float slope = smoothstep(-.075, -.005, rise);
  float k = fade * level * slope;
  float scale = fogFar + .75 * vFogDepth;
  float cool = .10 * (1.-smoothstep(.012, .076, rise));
#if NUM_DIR_LIGHTS > 0
  // Heavily overcast light also cools the granite at the crest. Use the
  // same attenuated sun as the scene, without another weather uniform.
  cool = mix(.16, cool, smoothstep(.95, 1.7, directionalLights[0].color.r));
#endif
  fgC *= 1. - k * (vec3(.31, .27, .22) + cool);
  fogFactor *= scale / (scale + .45 * k * fogFactor * fogFar);
}
#endif`;

const nightVeil = `#if (defined(KR_RIDGE)||defined(KR_SKYLINE))&&!defined(FOG_EXP2)
float airNight=smoothstep(.55,.98,uNight)*smoothstep(160.,600.,cameraPosition.y);
float haze=airNight*smoothstep(.12,.83,vFogDepth/fogFar)*(1.-fogFactor);
fgC+=vec3(.026,.066,.13)*haze;
fogFactor+=.14*haze;
#endif`;
// Clear winter noon: Bukhansan stands about 15 km from Gangnam and is still a
// blue ridge, not a hole in the haze. Weather (negative fogNear, shorter fogFar) or a dim
// sun removes this. The 27% is an estimate picked by eye, not measured.
const clearDay = `#if (defined(KR_RIDGE)||defined(KR_SKYLINE))&&!defined(FOG_EXP2)&&NUM_DIR_LIGHTS>0
float clear=(1.-smoothstep(.02,.16,uNight))*smoothstep(1.,1.6,directionalLights[0].color.r)*step(0.,fogNear)*smoothstep(7600.,9200.,fogFar)*smoothstep(900.,7000.,vFogDepth);
fogFactor*=1.-.27*clear;
fgC*=1.-clear*vec3(.20,.13,.05);
#endif`;
export function fogChunk(source = ShaderChunk.fog_fragment) {
  const s = minifyGLSL(source, false);
  const ramp = 'float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);';
  const mix = 'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);';
  assert.ok(s.includes(mix) && s.includes(ramp), 'review the upstream fog program');
  return s.replace(ramp, ramp + depth('fogFactor','vFogDepth','fogFar') + thick('fogFactor','vFogDepth','fogNear'))
    .replace(mix, minifyGLSL(tint + '\n' + ridge + '\n' + nightVeil + '\n' + clearDay, false)+'\n'+mix.replace('fogColor','fgC'));
}
export const lakeDepth = depth('fg','dm','uFogFar') + thick('fg','dm','uFogNear');
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
  const data = JSON.parse(readFileSync(file));
  const mark = 'float fg=smoothstep(uFogNear,uFogFar,dm);';
  assert.ok(data.lake[1].includes(mark));
  const flag = '#define KR_RIDGE\n', block = '#define KR_SKYLINE\n';
  assert.ok(data.terrain[0].includes('vTrW') && data.terrain[0].includes('uNight') &&
    data.terrain[1].includes('wM=') && data.hlod[1].includes('vHw.y') &&
    data.hlod[1].includes('uNight'), 'review terrain and skyline inputs');
  if (process.argv.includes('--write')) {
    if (!data.terrain[0].includes(flag)) data.terrain[0] = flag + data.terrain[0];
    if (!data.hlod[1].includes(block)) data.hlod[1] = block + data.hlod[1];
    if (!data.lake[1].includes(mark + lakeDepth)) {
      assert.ok(data.lake[1].includes(mark+'col=mix(') || data.lake[1].includes(mark+depth('fg','dm','uFogFar')), 'review the existing lake depth');
      const old = mark + depth('fg','dm','uFogFar');
      data.lake[1] = data.lake[1].includes(old) ? data.lake[1].replace(old, mark + lakeDepth) : data.lake[1].replace(mark, mark + lakeDepth);
    }
    // Let groups of floors outlive individual windows. Use local roof
    // coordinates so the parapet turns with the instanced block.
    const profile = '/* distant floors */';
    data.hlod[0]=data.hlod[0].split(profile)[0]+profile+`
vRoof=position.xz+.5;
`;
    data.hlod[1]=data.hlod[1].split(profile)[0]+profile+`
vec2 roofPixel=max(fwidth(vRoof.xy),vec2(.001));
float levelPixel=max(hFw.y,.001);
float groupBand=sin(hP.y*1.49)*(.16+.065*sin(hP.x*.88));
float ledge=1.-smoothstep(.018,.041+levelPixel,abs(fract(hP.y)-.89));
float storeys=mix(groupBand,-.35*ledge+.064,hA)*(1.-smoothstep(.8,2.6,levelPixel));
float roofEdge=min(.5-abs(vRoof.x-.5),.5-abs(vRoof.y-.5));
float parapet=1.-smoothstep(.015,.035+max(roofPixel.x,roofPixel.y),roofEdge);
float deck=step(.18,vRoof.x)*step(vRoof.x,.55)*step(.33,vRoof.y)*step(vRoof.y,.64);
float roofDetail=(1.-smoothstep(.09,.28,max(roofPixel.x,roofPixel.y)))*(.18*parapet-.24*deck);
diffuseColor.rgb*=(1.+mix(roofDetail-.13,storeys,hS)*(1.-uNight))*(.74+.26*uNight);
// No shadow map reaches this far. Neighbours shade the lower floors, so walls darken towards the street.
diffuseColor.rgb*=1.-.5*hS*(1.-uNight)*(1.-smoothstep(1.,16.+14.*hB,vBlock.z));
`;
    data.ui.fogFragment = fogChunk();
    delete data.ui.sunFog;
    writeFileSync(file,JSON.stringify(data));
  }
  assert.ok(data.terrain[0].includes(flag) && data.hlod[1].includes(block));
  assert.equal(data.ui.fogFragment, fogChunk());
  assert.ok(data.lake[1].includes(mark + lakeDepth));
}

// Shared by the startup draw and detailed landmarks. This module must
// not pull the landmark material builders into the street renderer.
// Shared with street materials. Only the cinematic HDR draw sets this to 2.
export const tracePass = { value: 0 };
// Share of lit rooms by the hour: homes, their spread, offices, shops (night-windows-lit.js).
export const windowRates = { value: [0, 0, 0, 0] };
// Street light and sky glow on walls after dark (facadeFill in the time of day presets), 0 by day.
export const eveningFill = { value: 0 };

// Borrowed by wet pavement while the landmark manager owns the texture.
export const wetFrontage = { value: null };

// One lazy RGB texture, three heights of diffuse irradiance relative to open
// sky. Keep direct sun, artificial lights, reflections and emissive signs.
export const streetIrradiance = { value: null };
export function streetLight(shader) {
  shader.uniforms.uStreetLight = streetIrradiance;
  shader.uniforms.uStreetDetail = tracePass;
  const hook = '#include <aomap_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform sampler2D uStreetLight; uniform float uStreetDetail;').replace(hook, hook + /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
{
  vec3 local = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz - vec3(4376.574,26.61,7605.622);
  vec2 grid = mat2(.934124,.356949,-.356949,.934124)*local.xz;
  float edge = max(abs(grid.x),abs(grid.y));
  if(edge < 240. && local.y < 86. && textureSize(uStreetLight,0).x > 1) {
    vec3 light = textureLod(uStreetLight,grid/480.+.5,0.).rgb;
    float sky = mix(mix(light.r,light.g,smoothstep(2.,15.,local.y)),light.b,smoothstep(15.,45.,local.y));
    float day = smoothstep(.035,.23,hemisphereLights[0].skyColor.g);
    float influence = day*(1.-smoothstep(184.,240.,edge))*(1.-smoothstep(45.,86.,local.y));
    // Sunlit masonry returns warmer light than open blue sky.
    vec3 transmission=1.-vec3(.75,.87,.98)*((1.-sky)*influence);
    if(uStreetDetail>1.5){
      // A vertical face under an overhang can still see sunlit pavement.
      // Estimate its share of open sky from the two higher probes. The
      // reflected term borrows only the energy the lower probe lost.
      float up=(normal*mat3(viewMatrix)).y;
      float facing=1.-smoothstep(-.45,.86,up);
      float opening=clamp((light.b-sky)*1.9,0.,1.);
      float base=smoothstep(-.2,1.25,local.y)*(1.-smoothstep(6.,19.,local.y));
      transmission+=vec3(.68,.53,.38)*(1.-transmission)*opening*facing*base;
    }
    reflectedLight.indirectDiffuse *= transmission;
  }
}
#endif
`);
}

// Roll off only specular energy in linear space. One gain preserves hue and
// leaves diffuse paint, night signs and light through windows untouched.
export function softenHighlights(shader, surface) {
  // Retain a small, brighter sun glint on vertical glazing.
  const shoulder = surface === 'wall' || surface === 'px' ? '1.9' : '1.';
  const end = '#include <lights_fragment_end>';
  shader.fragmentShader = shader.fragmentShader.replace(end, end + `
{
  vec3 glint = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  float excess = max(0., max(glint.r, max(glint.g, glint.b)) - .16);
  float gain = (.16 + excess / (1. + excess / ${shoulder})) / (.16 + excess);
  reflectedLight.directSpecular *= gain;
  reflectedLight.indirectSpecular *= gain;
}`);
}

// Windows and storeys painted in each glass strip, in sheet order (GLASS and PANES in scripts/blender/station_gangnam_*.py).
export const STRIPS = {
  crossing: [13, 18, 10, 6, 16, 16, 8, 19, 15, 21, 21, 17, 14, 14], city: [8, 3, 11, 4, 16, 4, 17, 3, 8, 7, 9, 5],
  south: [14, 21, 17, 15, 12, 12, 14, 10, 16, 16], seocho: [24, 16, 12, 19, 12, 14, 24, 18], yeoksam: [16, 15, 8, 4, 12, 5, 16, 15, 15, 14],
  teheran: [28, 18, 20, 11, 20, 11, 14, 2], greits: [13, 16, 15, 14, 13, 14, 19, 18, 8, 4, 12, 5], kb: [9, 17, 6, 12, 32, 17, 16, 17, 16, 2, 9, 3],
  pagoda: [13, 11, 16, 15, 14, 5, 10, 8, 14, 8, 16, 8], gukgiwon: [6, 12, 9, 3, 2, 1], starplex: [13, 7, 9, 5, 14, 6, 19, 9, 19, 6],
  yuhwa: [8, 4, 15, 13, 13, 9, 10, 11, 14, 13], central: [22, 15, 14, 15, 6, 15, 9, 15, 19, 3, 14, 2], cambridge: [13, 18, 6, 9, 7, 9, 9, 7, 8, 9, 10, 2],
  avenue: [16, 11, 17, 17],
};

// Coplanar road and landmark paving must use the same depth bias.
// Leave vertical masonry and the overhead vault in geometric depth.
export const roadDepth = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };

// Night light of one office window. Tenants, floors and lamp colours are estimates.
//   cell: window column and storey (0 = top). at: place inside it, 0 to 1 from the left and from the ceiling. soft: pixel size in windows.
//   who: a number per wall. rate: windowRates[2], used as it is. Whole tenants of 3 to 6 windows go on and off together.
export const officeNight = /* glsl */ `
float litHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 officeNight(vec2 cell,vec2 at,vec2 soft,float who,float rate){
  float level = litHash(vec2(cell.y,who)), plan = litHash(vec2(cell.y+31.,who));
  float tenant = floor((cell.x+floor(level*4.))/(3.+floor(plan*4.)));
  float share = clamp(rate*.8*(plan<.3 ? .35 : plan<.7 ? 1. : 1.5),0.,.93);
  float own = litHash(vec2(cell.x+cell.y*41.,who+5.)), suite = litHash(vec2(tenant+cell.y*17.,who+11.));
  float on = max(step(suite,share)*step(own,.88),step(.985-.05*share,own));
  float tone = litHash(vec2(tenant+cell.y*23.,who+3.));
  vec3 lamps = tone<.5 ? vec3(.40,.47,.50) : tone<.8 ? vec3(.46,.42,.31) : vec3(.58,.41,.21);
  vec2 edge = smoothstep(vec2(.05,.13)-soft*.5,vec2(.05,.13)+soft*.5,at)*(1.-smoothstep(vec2(.96,.93)-soft*.5,vec2(.96,.93)+soft*.5,at));
  float tube = (1.-smoothstep(.02,.03+soft.y,abs(at.y-.21)))*min(1.,.05/soft.y);
  float low = smoothstep(.72-soft.y,.74+soft.y,at.y)*step(.45,fract(own*13.))*step(abs(at.x-.5),.3);
  vec3 window = on*lamps*(.55+.45*own)*(mix(1.,.3,smoothstep(.16,.95,at.y))*(1.-.7*low)+1.3*tube)*edge.x*edge.y;
  // Windows smaller than a pixel melt into the average of the facade.
  float melt = smoothstep(.45,1.2,max(soft.x,soft.y));
  return mix(window,rate*.8*vec3(.23,.22,.18),melt);
}
`;

// Apply before prewarming so the first visible frame uses the right program.
// GLBs can contain painted masonry and luminous signs alongside the glass.
export const facade = shader => softenHighlights(shader, 'wall');

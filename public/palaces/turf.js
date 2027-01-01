// Turf on the burial mounds and terraces of the royal tombs in Seoul (src/landmarks/index.js calls this once per model, before its shaders
// are built). The models paint turf as flat summer green, one shade per ring of the mound. Here the shader finds those surfaces by their
// colour and gives them the grass of the season, with patches, tufts and blades. No picture and no draw call is added.
// The tones are set by eye against the lawn round the tombs in a noon picture, not measured on site.
import { isMound, lawnDry } from '../props-ext/plaza-season.js';
export const SUMMER = [.105, .165, .042], WINTER = [.208, .168, .062]; // linear
const f = v => v.toFixed(4);
const KEY = 'tomb-turf-1';
// isMound in GLSL. The corners of one face share a colour, so the flag is 0 or 1 all over it.
const VERTEX = `#include <begin_vertex>
vTurf=vec4(position*length(modelMatrix[0].xyz),0.);
#ifdef USE_COLOR
if(color.g>.13&&color.g<.4&&color.g>color.r*1.12&&color.g>color.b*2.2)vTurf.w=1.;
#endif`;
const COMMON = `#include <common>
varying vec4 vTurf;uniform float uTurfDry;
float tfH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
float tfN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tfH(i),tfH(i+vec2(1,0)),f.x),mix(tfH(i+vec2(0,1)),tfH(i+vec2(1,1)),f.x),f.y);}`;
const COLOUR = `#include <color_fragment>
if(vTurf.w>.5){
vec2 p=vTurf.xz+431.;float d=length(vViewPosition),mid=1.-smoothstep(25.,80.,d),near=1.-smoothstep(5.,22.,d);
float big=tfN(p*.13)*.6+tfN(p*.37+7.)*.4,tuft=tfN(p*1.9+3.)*.55+tfN(p*4.7)*.45;
float blade=tfN(vec2(p.x*19.+vTurf.y*9.,p.y*19.-vTurf.y*7.))*.6+tfN(p*47.)*.4;
diffuseColor.rgb=mix(vec3(${SUMMER.map(f)}),vec3(${WINTER.map(f)}),uTurfDry);
diffuseColor.rgb*=1.+(big-.5)*.36+(tuft-.5)*.44*mid+(blade-.5)*.9*near;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,1.06,.8),smoothstep(.55,.8,big)*.5);
}`;
const hasTurf = g => {
  const c = g?.attributes.color;
  if (c) for (let i = 0; i < c.count; i++) if (isMound(c.getX(i), c.getY(i), c.getZ(i))) return true;
  return false;
};
/** Returns how many materials got the turf */
export function growTurf(group, dry = lawnDry()) {
  let n = 0;
  group.traverse(o => {
    const m = o.material;
    if (!o.isMesh || !m?.vertexColors || m.userData.turf || !hasTurf(o.geometry)) return;
    const before = m.onBeforeCompile, key = m.customProgramCacheKey.call(m), uTurfDry = m.userData.turf = { value: dry };
    m.onBeforeCompile = function (s, r) {
      before?.call(this, s, r);
      s.uniforms.uTurfDry = uTurfDry;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vTurf;').replace('#include <begin_vertex>', VERTEX);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', COMMON).replace('#include <color_fragment>', COLOUR);
    };
    m.customProgramCacheKey = () => key + KEY;
    n++;
  });
  return n;
}

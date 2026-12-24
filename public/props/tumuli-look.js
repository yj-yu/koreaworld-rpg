// How a royal tomb mound looks (public/props/heritage-sites.js draws them): a rounded top that runs out into the lawn with a soft toe, and turf
// that follows the season of the ground (props-ext/plaza-season.js lawnDry). The turf pattern lives in the shader: no texture, no extra draw.
// The profile and the patchiness are judged by eye against the mounds of Daereungwon (Cheonmachong is 47 m wide and 12.7 m high), not surveyed.
import { lawnDry } from '../props-ext/plaza-season.js';
export const SOFT = 1.2, rise = r => (1 - Math.min(1, r * r)) ** SOFT;
// Linear multipliers on the summer turf colour, so that a winter mound matches the straw coloured lawn around it (measured in a noon picture)
const WINTER = [1.72, .9, 1.9], SUMMER = [.86, .9, .9];
export function moundGeometry(THREE, SEG = 36, RINGS = 9) {
  const g = new THREE.SphereGeometry(1, SEG, RINGS, 0, 2 * Math.PI, 0, Math.PI / 2), a = g.attributes.position, n = g.attributes.normal, W = SEG + 1;
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i < W; i++) {
    const r = j / RINGS, t = i / SEG * 2 * Math.PI, q = j * W + i, c = Math.cos(t), s = Math.sin(t), k = 2 * SOFT * r * Math.max(0, 1 - r * r) ** (SOFT - 1), l = Math.hypot(k, 1);
    a.setXYZ(q, c * r, rise(r), s * r); n.setXYZ(q, c * k / l, 1 / l, s * k / l);
  }
  // The angle runs the other way round than in the sphere, so turn the faces
  const ix = g.index; for (let f = 0; f < ix.count; f += 3) { const b = ix.getX(f + 1); ix.setX(f + 1, ix.getX(f + 2)); ix.setX(f + 2, b); }
  return g;
}
export function moundMaterial(THREE) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vTm;varying float vTd;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vTm=vec4(position.x*length(instanceMatrix[0].xyz)+mod(instanceMatrix[3].x,97.),position.z*length(instanceMatrix[2].xyz)+mod(instanceMatrix[3].z,89.),position.y,position.y*length(instanceMatrix[1].xyz));
#else
vTm=vec4(position.xz*20.,position.y,position.y*10.);
#endif`).replace('#include <project_vertex>', '#include <project_vertex>\nvTd=-mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vTm;varying float vTd;
float tmH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
float tmN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(tmH(i),tmH(i+vec2(1,0)),f.x),mix(tmH(i+vec2(0,1)),tmH(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 p=vTm.xy;float far=1.-smoothstep(90.,320.,vTd),mid=1.-smoothstep(25.,80.,vTd),near=1.-smoothstep(5.,22.,vTd);
float big=tmN(p*.11)*.6+tmN(p*.31+7.)*.4,tuft=tmN(p*1.7+3.)*.55+tmN(p*4.3)*.45;
float bl=tmN(vec2(p.x*19.+vTm.w*9.,p.y*19.-vTm.w*7.))*.6+tmN(p*47.)*.4;
diffuseColor.rgb*=1.+(big-.5)*.34*far+(tuft-.5)*.42*mid+(bl-.5)*.9*near;
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,1.06,.8),smoothstep(.55,.8,big)*.5);
diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,.1,vTm.z))*mix(.95,1.06,vTm.z);}`);
  };
  m.customProgramCacheKey = () => 'tumuli1';
  const season = t => { const d = lawnDry(t); m.color.setRGB(...SUMMER.map((v, i) => v + (WINTER[i] - v) * d)); return d; };
  season(); m.userData.season = season;
  return m;
}
/** Stepped outlines that stop a walker at the foot (visitors may not climb a royal tomb) and carry whoever lands on top */
export function moundSolids(it, STEPS = [.86, .66, .44, .22], N = 14) {
  const c = Math.cos(it.yaw), s = Math.sin(it.yaw);
  return STEPS.map(k => {
    const p = new Float32Array(N * 2); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < N; i++) { const t = -i / N * 2 * Math.PI, u = Math.cos(t) * it.s[0] * k, v = Math.sin(t) * it.s[2] * k, x = it.x + c * u + s * v, z = it.z - s * u + c * v; p[i * 2] = x; p[i * 2 + 1] = z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    return { pts: p, x0, x1, z0, z1, top: it.y + it.s[1] * rise(k), walkableRoof: true, tumulus: 1 };
  });
}

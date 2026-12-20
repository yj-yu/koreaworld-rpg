// Reuse the original cutouts in the meadow and the folded leaves and
// cloth in the detailed post models. No new draw or per-frame vertex upload.
import { reeds } from './paint.js';

const tips = 1-reeds[1]/1024;
const cards = `
  // The three vegetation patches share a top edge. The bottom edge,
  // fences, warning plates, stones and posts use other atlas rows.
  if (abs(uv.y - ${tips}) < .0001) {
    float height = uv.x > .65 ? .65 : 1.16;
    transformed += kpBend(position,height);
  }
`;
const post = `
  if (gl_VertexID >= kpFirstGrass && gl_VertexID < kpEndGrass) {
    // Only the reeds bend. Leaves on the wall follow the turf range.
    if (position.y > .16) transformed += kpBend(position, position.y-.16);
  } else if (uv.x > .25 && uv.x < .5 && uv.y < .25) {
    // Cell 13 in dmz-scenery.mjs, inset .009 on each side. The hoist
    // is fixed. Subtract the baked wave before adding the moving fold.
    float u = clamp((uv.x*4.-1.009)/.982,0.,1.);
    float v = clamp(1.-(uv.y*4.-.009)/.982,0.,1.);
    float w = smoothstep(0.,.76,u)*min(1.,kpWind.y);
    float q = 8.*u+.51*v;
    float wave = q - 4.2*kpWind.x + .36*sin(1.6*kpWind.x-2.4*u);
    transformed.z += w*(.18+.165*u)*(sin(wave)-sin(q));
    transformed.y += .054*w*u*(sin(wave-u)-sin(q-u));
  }
`;

// Use the global wind direction even where a model's axes turn. The
// frequency multiples meet continuously when time wraps at 20*pi.
const gust = `
  uniform vec2 kpWind;
  uniform int kpFirstGrass, kpEndGrass;
  vec3 kpBend(vec3 p, float h) {
    vec2 dir = vec2(.894427,.447214);
    vec2 at = (modelMatrix*vec4(p,1.)).xz;
    float phase = dot(at,dir)*.43;
    float wave = .048+.074*sin(1.9*kpWind.x-phase)
      +.024*sin(3.1*kpWind.x-.81*phase+dot(at,vec2(.09,-.24)));
    float dx = wave*h*min(1.,.25+.81*h)*kpWind.y;
    return vec3(dx*dot(modelMatrix[0].xz,dir),-.5*dx*dx/max(.12,h),dx*dot(modelMatrix[2].xz,dir));
  }
`;

export function fieldWind(mat, firstGrass, base, phase=new Float32Array(2), endGrass) {
  const atPost = firstGrass !== undefined;
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const wind = { value:phase };
  mat.customProgramCacheKey = () => atPost ? 'kp-post-wind' : 'dmz-field-wind';
  mat.onBeforeCompile = shader => {
    shader.uniforms.kpWind = wind;
    shader.uniforms.kpFirstGrass = { value:firstGrass || 0 };
    shader.uniforms.kpEndGrass = { value:endGrass ?? 0x7fffffff };
    shader.vertexShader = gust + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n' + (atPost ? post : cards));
  };
  mat.onBeforeRender = () => {
    if (base) mat.emissiveIntensity = base.emissiveIntensity;
    const wx=globalThis.__game?.weather?.mode;
    wind.value[0]=performance.now()*.001%(20*Math.PI);
    wind.value[1]=motion?.matches ? 0 : wx==='storm' ? 1.28 : wx==='snow' ? .56 : .82;
  };
  return mat;
}

// A post shares its stone and lamp textures with its static version. Use
// the renderer's own depth format for its shadows when shadows are enabled.
export function postWind(mesh, firstGrass, firstLeaf) {
  const phase=new Float32Array(2);
  mesh.material = fieldWind(mesh.material.clone(), firstGrass, mesh.material, phase, firstLeaf);
  // The baked stream is unindexed and already flat shaded. Derive
  // each face normal from the moving surface, including folds on the flag.
  mesh.material.flatShading = true;
  mesh.onBeforeShadow = (renderer, obj, camera, light, geometry, depth) => {
    mesh.material.onBeforeRender();
    if (depth?.isMeshDepthMaterial && !mesh.customDepthMaterial)
      mesh.customDepthMaterial = fieldWind(depth.clone(), firstGrass, null, phase, firstLeaf);
  };
}

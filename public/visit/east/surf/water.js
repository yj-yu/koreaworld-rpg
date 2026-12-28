// Surface grain for the swell and the broken water, including the little fans from the board.
// Two moving samples of a small, wrapping texture. Mips quiet the glints toward the horizon.
export function water(THREE, rig, time, wake, waves, rows) {
  const { skinIndex, aWave, position } = rig.mesh.geometry.attributes;
  // The puppet reserves negative aWave for lamps. Positive values identify water in this one mesh.
  for (let i = 0; i < aWave.count; i++) {
    const b = skinIndex.getX(i); if (b < wake) continue;
    aWave.setX(i, b < waves ? 1 : (b - waves) % (2 * rows) >= rows ? .75 : .08 + position.getY(i) * .38);
  }
  const pixels = new Uint8Array(64 * 64 * 4);
  let n = 19;
  for (let i = 0; i < pixels.length; i++) { n = (n * 1664525 + 1013904223) >>> 0; pixels[i] = n >>> 24; }
  const grain = new THREE.DataTexture(pixels, 64, 64);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.generateMipmaps = true;
  grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.needsUpdate = true;
  const mat = rig.mat, first = mat.onBeforeCompile, varying = 'varying vec3 vSurf;\n';
  mat.addEventListener('dispose', () => grain.dispose());
  mat.customProgramCacheKey = () => 'visit-surf-water';
  mat.onBeforeCompile = q => {
    first(q); q.uniforms.uSurfT = time; q.uniforms.uGrain = { value: grain };
    q.vertexShader = varying + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvSurf=vec3(transformed.xz,aWave);');
    q.fragmentShader = varying + 'uniform float uSurfT;uniform sampler2D uGrain;\n' + q.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(vSurf.z>.01){
        vec4 chop=texture2D(uGrain,vSurf.xy*vec2(.042,.085)+vec2(.026,-.032)*uSurfT);
        vec4 fine=texture2D(uGrain,vSurf.yx*vec2(.29,.13)+vec2(.041,.017)*uSurfT);
        vec2 slope=.22*(chop.rg-.5)+.14*(fine.rg-.5);
        normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
        float air=.57*chop.b+.43*fine.a;
        if(vSurf.z>.6){
          normal=normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));
          float white=smoothstep(.15,.62,air);
          diffuseColor.rgb=mix(vec3(.08,.27,.34),diffuseColor.rgb,white);
          roughnessFactor=.54;
        }else{
          float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*air),vec3(.6,.78,.9),.36*rim*rim*rim);
          float froth=smoothstep(.4,.46,vSurf.z)*smoothstep(.64,.92,air);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.94,.98),froth);
          roughnessFactor=.21+.22*froth;
        }
      }`);
  };
}

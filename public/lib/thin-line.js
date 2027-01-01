// A screen line is always one pixel wide, so a 3 cm wire 1 km away looked like a black band a metre thick.
// Fade it by the share of the pixel the real wire covers. 먼 전선을 실제 굵기만큼만 옅게 그린다.
// fragment: share = metres of wire / metres of one pixel, and gl_FragCoord.w is 1 / distance.
export function thinLine(line, metres) {
  const m = line.material, share = m.userData.thinLine ||= { value: 1e3, at(r, camera) {
    const h = r.getRenderTarget?.()?.height || r.domElement?.height || 1080;
    return share.value = metres * h * camera.projectionMatrix.elements[5] / 2;
  } };
  if (!m.transparent) {
    m.transparent = true; m.depthWrite = false;
    m.onBeforeCompile = s => {
      s.uniforms.uThin = share;
      s.fragmentShader = 'uniform float uThin;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= min( 1., uThin * gl_FragCoord.w );');
    };
    m.onBeforeRender = (r, scene, camera) => { share.at(r, camera); }; // the WebGPU port calls at() by itself
    m.customProgramCacheKey = () => 'thin-line';
  }
  return line;
}

// Wires of unknown thickness stay as they are up to a distance in metres, then fade down to the least share.
export function farLine(m, metres, least) {
  m.userData.farLine = { metres, least }; // read by the WebGPU port
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vFar;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFar = -mvPosition.z;');
    s.fragmentShader = 'varying float vFar;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.a *= clamp(${metres.toFixed(1)} / max(vFar, 1.), ${least.toFixed(3)}, 1.);`);
  };
  m.customProgramCacheKey = () => `far-line-${metres}-${least}`;
  return m;
}

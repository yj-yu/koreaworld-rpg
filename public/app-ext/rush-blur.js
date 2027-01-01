// Motion blur of the city during fast suit flight. The shutter stays open for a hundredth of a second (an estimate, between the
// half frame of a film camera and what the eye keeps). Every point of the standing city moves by the way flown in that time, so the
// ground close by streaks and the horizon stays sharp. The pilot moves with the camera and is left out. Turning the view adds nothing.
export const SHUTTER = 1 / 100, FROM = 25; // s, m/s

export const rushShader = `
uniform vec3 rush;   // the way flown while the shutter is open, in view space (m). Zero: off
uniform vec4 flyer;  // the pilot: middle in uv, depth (m), radius in uv heights
uniform vec2 lens;   // projection scale
bool aroundFlyer(vec2 uv){
  vec2 d=(uv-flyer.xy)*vec2(lens.y/lens.x,1.);
  return dot(d,d)<flyer.w*flyer.w;
}
bool onFlyer(vec2 uv, float z){ return aroundFlyer(uv) && abs(z-flyer.z)<1.9; }
// Shift of a point over the open shutter, in uv
vec2 rushShift(vec2 uv, float z){
  if(onFlyer(uv,z)) return vec2(0.);
  vec3 p=vec3((uv*2.-1.)*z/lens,-z)-rush;
  vec2 s=.5+.5*lens*p.xy/max(-p.z,.3)-uv;
  return s*min(1.,.05/max(length(s),1e-5));
}
// Looks along the shift: one for every four pixels, two to five
int rushLooks(vec2 run){ return int(clamp(length(run)/4.,2.,5.)); }
// Where the looks start, a little different at each pixel so that no steps show
float rushPhase(){ return .2+.6*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
`;

export function createRush(T, camera, flight) {
  const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const uniforms = { rush: { value: new T.Vector3() }, flyer: { value: new T.Quaternion() }, lens: { value: new T.Vector2(1, 1) }, nearer: { value: 0 } };
  const { rush, flyer, lens } = uniforms, p = new T.Vector3();
  return {
    uniforms,
    update() {
      const st = calm ? null : flight?.(), v = st?.flyVel, speed = v ? v.length() : 0;
      rush.value.set(0, 0, 0); uniforms.nearer.value = 0;
      if (!(speed > FROM)) return false;
      uniforms.nearer.value = Math.min(1, (speed - FROM) / 60);
      const m = camera.projectionMatrix.elements, view = camera.matrixWorldInverse;
      lens.value.set(m[0], m[5]);
      rush.value.copy(v).transformDirection(view).multiplyScalar(speed * SHUTTER * Math.min(1, (speed - FROM) / 25));
      p.copy(st.pos); p.y += 1; p.applyMatrix4(view);
      const z = Math.max(.5, -p.z);
      flyer.value.set(.5 + .5 * m[0] * p.x / z, .5 + .5 * m[5] * p.y / z, z, p.z > -1 ? 0 : .5 * m[5] * 1.7 / z); // first person: no pilot in the picture
      return true;
    },
  };
}

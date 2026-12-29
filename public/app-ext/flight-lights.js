// Loaded by URL from src/main.js. The bundle passes its own modules in.
// Estimated lamps and traffic, sampled along the projected Seoul road network.
// Keep one draw and build in slices on the first night ascent.
export async function flightLights(roads, height, cover, night, time, { THREE, bridgeSurfaceAt, cancelled }) {
  const xyz = [], flow = [];
  let deadline = performance.now() + 3;
  for (const road of roads) {
    const [kind, width] = road;
    if (kind > 2) continue;
    if (performance.now() > deadline) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (cancelled?.()) return null;
      deadline = performance.now() + 3;
    }
    const pitch = [30, 44, 64][kind];
    let next = pitch * .5;
    for (let i = 4; i < road.length; i += 2) {
      const x = road[i-2], z = road[i-1], dx = road[i]-x, dz = road[i+1]-z;
      const length = Math.hypot(dx, dz);
      for (; next < length; next += pitch) {
        const a = x + dx * next/length, b = z + dz * next/length;
        const deck = bridgeSurfaceAt(a, b);
        if (deck == null && cover(a, b) === 3) continue;
        const y = deck ?? height(a, b);
        if (!Number.isFinite(y)) continue;
        xyz.push(a, y + 8, b);
        flow.push(0, 0, kind, 0);
        // Opposing traffic stays within the segment, fading at its ends.
        if (kind || length < 12) continue;
        const sign = next % (pitch*2) < pitch ? 1 : -1;
        const d = Math.min(45, next, length-next);
        if (d < 5) continue;
        xyz.push(a - sign*dz/length*width*.21, y+3, b + sign*dx/length*width*.21);
        flow.push(dx/length*d, dz/length*d, sign*13/d, 1);
      }
      next -= length;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: { night, time, altitude: {value: 0}, horizon: {value: 1} },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 flow;
      uniform float night,time,altitude,horizon;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        float seed=fract(dot(p.xz,vec2(.071,.127)));
        float strength=(.62+.38*seed);
        tint=mix(vec3(1.,.57,.24),vec3(1.,.87,.62),seed*.6);
        if(flow.w>0.){
          float phase=fract(seed+time*.5*flow.z)*2.-1.;
          p.xz+=flow.xy*phase;
          strength*=1.45*(1.-smoothstep(.62,1.,abs(phase)));
          tint=flow.z>0.?vec3(.68,.87,1.):vec3(1.,.12,.035);
        }else strength*=1.-flow.z*.25;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float d=length(mv.xyz);
        strength*=smoothstep(100.,350.,altitude)*smoothstep(.44,.98,night);
        strength*=smoothstep(280.,720.,d)*(1.-smoothstep(.28*horizon,horizon,d));
        tint*=strength;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(7500./max(d,1.),3.,10.);
        if(strength<.01)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        float r=dot(uv,uv);
        // Narrow lamp core and a soft optical halo in the same sprite.
        gl_FragColor=vec4(tint,(.92*exp(-18.*r)+.19*exp(-4.*r))*(1.-smoothstep(.65,1.,r)));
      }`
  });
  const lights = new THREE.Points(geometry, material);
  lights.name = 'Seoul aerial road lights';
  lights.visible = false;
  return lights;
}

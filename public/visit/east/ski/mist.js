// What the fan guns throw at night and between the sessions: a plume of fine snow in front of each running gun near the player.
//   One draw of soft points while they run, none otherwise. All motion is in the shader. Length and drift of the plume are ESTIMATES (a fan
//   gun reaches some 30 to 45 m).
const PER = 130, COUNT = 4;
export function createMist({ THREE, show }) {
  const n = PER * COUNT, seed = new Float32Array(n * 3), gun = new Float32Array(n * 3), way = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) seed[3 * i + k] = (Math.sin(i * 127.1 + k * 311.7) * 43758.5453 % 1 + 1) % 1;
  for (let i = 0; i < n; i++) seed[3 * i] = (i % PER + seed[3 * i]) / PER;          // evenly along the plume
  const G = new THREE.BufferAttribute(gun, 3), W = new THREE.BufferAttribute(way, 3); geo.setAttribute('position', G); geo.setAttribute('aWay', W); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3)); geo.setDrawRange(0, 0);
  const U = { uT: { value: 0 }, uLight: { value: 1 } }, mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aWay,aSeed;uniform float uT;varying float vA;
void main(){float t=fract(aSeed.x+uT*(.11+.03*aSeed.y)),r=1.-pow(1.-t,1.7);vec3 side=vec3(aWay.z,0.,-aWay.x),s=(aSeed-.5)*2.;
vec3 p=position+aWay*r*(26.+12.*aSeed.y)+vec3(0.,r*3.6-t*t*7.6,0.)+(side*s.z+vec3(0.,s.y*.7,0.))*(.25+r*4.6);
vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(260.,(.8+r*3.6)*projectionMatrix[1][1]*520./max(1.,-q.z));vA=smoothstep(0.,.04,t)*(1.-t)*(1.-.55*r)*smoothstep(1.5,8.,-q.z);}`,
    fragmentShader: `uniform float uLight;varying float vA;void main(){vec2 c=gl_PointCoord*2.-1.;float k=max(0.,1.-dot(c,c));gl_FragColor=vec4(vec3(.93,.96,1.)*uLight,k*vA*.3);}`,
  });
  const mesh = new THREE.Points(geo, mat); mesh.name = 'ski-mist'; mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {}; mesh.renderOrder = 3; show(mesh);
  return {
    mesh,
    /** guns: [{ x, z, y0, u, v }] that run, at: where the mesh stands */
    set(guns, x0, y0, z0) { mesh.position.set(x0, y0, z0); mesh.updateMatrixWorld(); const m = Math.min(COUNT, guns.length); for (let g = 0; g < m; g++) { const o = guns[g], l = Math.hypot(o.u, o.v) || 1; for (let i = g * PER; i < (g + 1) * PER; i++) { gun[3 * i] = o.x - x0 + o.u / l * .7; gun[3 * i + 1] = o.y0 + 4.35 - y0; gun[3 * i + 2] = o.z - z0 + o.v / l * .7; way[3 * i] = o.u / l; way[3 * i + 2] = o.v / l; } } G.needsUpdate = W.needsUpdate = true; geo.setDrawRange(0, m * PER); mesh.visible = m > 0; },
    step(t, night) { if (mesh.visible) { U.uT.value = t % 1000; U.uLight.value = 1 - .72 * night; } },
  };
}

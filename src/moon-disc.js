// 밤하늘의 달 원반: 오늘(게임 시각) 달의 실제 고도, 방위, 위상(src/sun-pos.js nightMoon). 해 쪽 가장자리가 밝다(상현은 오른쪽, 하현은 왼쪽).
// 보이는 크기는 지름 0.75도(실제 0.52도보다 조금 크게, 화면에서 보이게 한 추정). 그리기 1회, 안개와 깊이 쓰기 없음, 건물 뒤면 가려짐
import * as THREE from './three-ns.js';
export const MOON_D = 15000, MOON_DEG = .75;
const dirOf = (alt, az, v) => v.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - alt), THREE.MathUtils.degToRad(180 - az));
export function createMoonDisc(camera) {
  const r = MOON_D * Math.tan(THREE.MathUtils.degToRad(MOON_DEG / 2));
  const uL = { value: new THREE.Vector3(0, 0, 1) }, uK = { value: 1 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { uL, uK }, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // 원반 위 점의 구면 법선(바라보는 쪽 +z)과 해 방향 uL로 밝은 쪽을 가림. 어두운 쪽은 지구 빛으로 아주 옅게
    fragmentShader: 'uniform vec3 uL;uniform float uK;varying vec2 vU;void main(){float q=dot(vU,vU);if(q>1.)discard;vec3 n=vec3(vU,sqrt(1.-q));float l=smoothstep(-.04,.06,dot(n,uL));float e=smoothstep(1.,.93,q);vec3 c=mix(vec3(.05,.055,.07),vec3(.93,.92,.86)*(.88+.12*n.z),l);gl_FragColor=vec4(c,e*uK);}',
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), mat);
  mesh.renderOrder = 1001; mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'moon-disc';
  const md = new THREE.Vector3(), sd = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
  let on = false;
  return {
    mesh,
    // m: nightMoon 결과(sunAlt, sunAz 포함) 또는 null(숨김). k: 하늘 밝기에 맞춘 불투명도(구름이 덮으면 줄임)
    set(m, k = 1) {
      on = !!(m && m.up && Number.isFinite(m.sunAlt)); mesh.visible = on; uK.value = k;
      if (!on) return; dirOf(m.alt, m.az, md); dirOf(m.sunAlt, m.sunAz, sd);
      // A time jump or a single-frame capture can draw before the next
      // simulation step. Never leave a 196 m disc at the Seoul origin.
      if (camera) this.frame(camera);
    },
    get dir() { return md; }, get on() { return on; },
    frame(camera) {
      if (!on) return;
      mesh.position.copy(camera.position).addScaledVector(md, MOON_D); mesh.lookAt(camera.position);
      // 해 방향을 원반의 자리 축(오른쪽, 위, 보는 쪽)으로
      mesh.updateMatrixWorld(); const e = mesh.matrixWorld.elements;
      _r.set(e[0], e[1], e[2]).normalize(); _u.set(e[4], e[5], e[6]).normalize(); _f.set(e[8], e[9], e[10]).normalize();
      uL.value.set(sd.dot(_r), sd.dot(_u), sd.dot(_f));
    },
    dispose() { mesh.geometry.dispose(); mat.dispose(); },
  };
}

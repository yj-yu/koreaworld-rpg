// 게임은 WebXR(VR/AR)을 쓰지 않는다. WebGLRenderer가 무조건 만드는 WebXRManager(컨트롤러, 깊이 센싱, ArrayCamera 포함)를
// 같은 표면의 빈 관리자로 바꿔 번들에서 뺀다. renderer.xr.enabled는 늘 false라 렌더 경로는 그대로다.
const STUB = '\0seoul-webxr-stub', UBO = '\0seoul-ubo-stub';
// UniformsGroup(UBO)도 src 어디서도 쓰지 않는다. ShaderMaterial 기본값(빈 배열)은 그대로 통과하고, 실제 그룹이 생기면 경고한다.
const UBO_CODE = `export function WebGLUniformsGroups() {
  let warned = false;
  return { update() { if (!warned) { warned = true; console.warn('UniformsGroup is stripped from this build (scripts/vite-no-webxr.mjs)'); } }, bind() {}, dispose() {} };
}`;
const CODE = `import { EventDispatcher } from '../../core/EventDispatcher.js';
export class WebXRManager extends EventDispatcher {
  constructor() { super(); this.enabled = false; this.isPresenting = false; this.cameraAutoUpdate = true; }
  getEnvironmentBlendMode() {}
  hasDepthSensing() { return false; }
  getDepthSensingMesh() { return null; }
  getCamera() {}
  updateCamera() {}
  setAnimationLoop() {}
  getSession() { return null; }
  dispose() {}
}`;
export function noWebXRPlugin() {
  return {
    name: 'seoul-no-webxr',
    apply: 'build',
    enforce: 'pre',
    resolveId(id, importer) {
      if (id === './webxr/WebXRManager.js' && importer && /three[\\/]src[\\/]renderers[\\/]WebGLRenderer\.js$/.test(importer)) return STUB;
      if (id === './webgl/WebGLUniformsGroups.js' && importer && /three[\\/]src[\\/]renderers[\\/]WebGLRenderer\.js$/.test(importer)) return UBO;
    },
    load(id) {
      if (id === UBO) return UBO_CODE;
      if (id === STUB) return CODE.replace("'../../core/EventDispatcher.js'", JSON.stringify(require_ed()));
    },
  };
}
function require_ed() { return new URL('../node_modules/three/src/core/EventDispatcher.js', import.meta.url).pathname; }

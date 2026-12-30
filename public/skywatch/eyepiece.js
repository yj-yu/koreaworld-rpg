// The view through the eyepiece as a thing in the scene: a sheet close before the camera, black but for the round picture. It is painted in steps and shown when ready.
import { picture } from './picture.js';

const NEAR = 1.6; // times the near plane of the camera
const DISC = .9; // share of the smaller side of the screen that the field takes

export function createEyepiece(THREE, scene, small) {
  const n = small ? 448 : 720;
  const map = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  // the edge of the picture is black and goes on over the rest of the sheet
  const sheet = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.MeshBasicMaterial({ map, depthTest: false, depthWrite: false, fog: false, toneMapped: false, transparent: true });
  const mesh = new THREE.Mesh(sheet, mat);
  mesh.name = 'skywatch-eyepiece';
  mesh.renderOrder = 9000;
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const ahead = new THREE.Vector3();
  let job = null;
  let shape = 0;
  let clock = 0;

  /** the sheet covers the whole screen; the picture keeps its proportions */
  function fit(camera) {
    const wide = camera.aspect;
    if (wide === shape) return;
    shape = wide;
    const [x, y] = wide > 1 ? [wide / DISC, 1 / DISC] : [1 / DISC, 1 / wide / DISC];
    const uv = sheet.attributes.uv;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => uv.setXY(i, .5 + a * x / 2, .5 + b * y / 2));
    uv.needsUpdate = true;
  }
  return {
    mesh,
    get busy() { return !!job; },
    /** paints another target; the old picture stays until the new one is done */
    show(o, night, dome, at, stars) { job = picture(n, o, night, dome, at, stars); },
    /** camera: as it stands in this frame */
    step(dt, camera, slice = 4) {
      if (job) {
        const end = performance.now() + slice;
        let r;
        do r = job.next(); while (!r.done && performance.now() < end);
        if (r.done) { job = null; map.image.data = r.value.data; map.needsUpdate = true; mesh.visible = true; }
      }
      if (!mesh.visible) return;
      fit(camera);
      clock += dt;
      const d = camera.near * NEAR;
      const h = d * Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1);
      // restless air: the picture trembles by a pixel or so
      const shake = h * .0016;
      mesh.position.copy(camera.position).addScaledVector(camera.getWorldDirection(ahead), d);
      mesh.quaternion.copy(camera.quaternion);
      mesh.translateX(shake * Math.sin(clock * 7.3) * Math.sin(clock * 2.1));
      mesh.translateY(shake * Math.sin(clock * 6.1 + 1) * Math.sin(clock * 1.7));
      mesh.scale.set(h * camera.aspect * 1.01, h * 1.01, 1);
      mesh.updateMatrixWorld();
    },
    hide() { mesh.visible = false; job = null; },
    dispose() {
      mesh.removeFromParent();
      sheet.dispose();
      map.dispose();
      mat.dispose();
      job = null;
    },
  };
}

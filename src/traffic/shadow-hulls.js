import { BoxGeometry, DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, Vector3 } from 'three';

// Vehicle models are far too dense for the shadow pass. Every vehicle casts
// from two boxes in one batch instead: the body up to the belt line and
// whatever stands above it. At the 14 cm shadow texel that is the silhouette.
// Estimated shape, not the model outline.
const LAYER = 29, VIEW = 1, SUN = VIEW | 1 << LAYER;
const BELT = .62, ROOF = .74, RIDER = 1.62;
// The pass keeps the faces turned away from the sun, so a vehicle never
// shades itself. The floor sinks below the road to close the gap under it.
// The upper box runs down to that floor too: a base at the belt line would
// face away from the sun and leave a dithered shadow over bonnet and doors.
const SINK = .3;

// Centre and size of the body box, then of the upper box, in model space.
// Mirrors sit above mid height, so the width is read below it.
export function hullFit(geometry, rider = false) {
  const p = geometry.attributes.position;
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const height = y1 - y0, mid = y0 + .5 * height, belt = y0 + BELT * height, roof = y0 + ROOF * height;
  let w0 = Infinity, w1 = -Infinity, l0 = Infinity, l1 = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, top = y1;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    l0 = Math.min(l0, z); l1 = Math.max(l1, z);
    if (y < mid) { w0 = Math.min(w0, x); w1 = Math.max(w1, x); }
    if (y >= roof) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  }
  x0 = Math.max(x0, w0); x1 = Math.min(x1, w1);
  if (rider) {
    // The seated rider is a separate batch. Keep the estimate inside the saddle.
    const x = (w0 + w1) / 2, z = (l0 + l1) / 2;
    x0 = x - .25; x1 = x + .25; z0 = z - .3; z1 = z + .3; top = y0 + RIDER;
  }
  return [(w0 + w1) / 2, (y0 - SINK + belt) / 2, (l0 + l1) / 2, w1 - w0, belt - y0 + SINK, l1 - l0,
    (x0 + x1) / 2, (y0 - SINK + top) / 2, (z0 + z1) / 2, x1 - x0, top - y0 + SINK, z1 - z0];
}

// The signal post, arm, four lamps and pedestrian head. Match the
// original short head until road-models.js fits an arm to the lanes.
// These silhouettes are estimates. They do not grow with view distance.
const short = [0, 2.8, 0, .22, 5.8, .22, 1.75, 5.45, 0, 3.7, .16, .16,
  2.35, 5.45, -.04, 1.55, .48, .28, 0, 3, -.12, .48, .75, .46];

export function shadowHulls(vehicles, posts = 0) {
  const geometry = new BoxGeometry(1, 1, 1), material = new MeshBasicMaterial();
  const mesh = new InstancedMesh(geometry, material, vehicles * 2 + posts * 4);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.name = 'traffic-shadow-hulls';
  mesh.count = 0;
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  // Only the sun's camera sees this layer, so no colour pass draws the boxes.
  mesh.layers.set(LAYER);
  mesh.raycast = () => {};
  const out = mesh.instanceMatrix.array;
  const arm = [0, 3, 0, .24, 6.4, .24, 0, 5.75, 0, 0, .16, .16,
    0, 5.79, -.21, 0, .78, .52, 0, 3.05, -.16, 0, 1, .68];
  const dir = new Vector3(), side = new Vector3(), up = new Vector3(), at = new Vector3();
  let n = 0, half, reach;
  function box(m, o, f, k) {
    const i = n++ * 16;
    for (let c = 0; c < 3; c++) {
      out[i + c] = m[o + c] * f[k + 3];
      out[i + 4 + c] = m[o + 4 + c] * f[k + 4];
      out[i + 8 + c] = m[o + 8 + c] * f[k + 5];
      out[i + 12 + c] = m[o + 12 + c] + m[o + c] * f[k] + m[o + 4 + c] * f[k + 1] + m[o + 8 + c] * f[k + 2];
    }
    out[i + 3] = out[i + 7] = out[i + 11] = 0; out[i + 15] = 1;
  }
  return {
    mesh,
    // The shadow pass follows the view camera's layers unless the sun's camera
    // names one of its own. A camera that shows a single rig keeps that rule.
    begin(sun, camera) {
      n = 0;
      const on = !!sun?.castShadow && camera?.layers.mask === VIEW;
      if (sun) sun.shadow.camera.layers.mask = on ? SUN : VIEW;
      if (on) {
        // Project onto the light's own axes, independent of the view
        // and its FOV. Its camera matrices may still be a frame old.
        at.copy(sun.target.position);
        dir.subVectors(sun.position, at).normalize();
        side.crossVectors(sun.up, dir).normalize();
        up.crossVectors(dir, side);
        half = sun.shadow.camera.right + 14; // long bus or extended arm
        reach = (2 * sun.shadow.camera.right) ** 2;
      }
      mesh.visible = on;
      return on;
    },
    covers(m, o) {
      const x = m[o + 12] - at.x, z = m[o + 14] - at.z;
      return x * x + z * z < reach && Math.abs(side.x * x + side.z * z) < half &&
        Math.abs(up.x * x + up.y * (m[o + 13] - at.y) + up.z * z) < half;
    },
    post(m, o, scale) {
      if (n + 4 > mesh.instanceMatrix.count) return;
      // X scale is a length code. Undo it for the pole and lamp sizes.
      // Retain the full matrix, including a post falling after impact.
      if (scale) {
        const extra = (scale - 1) * 5;
        arm[3] = .24 / scale;
        arm[9] = (5.48 + extra) / scale; arm[6] = arm[9] / 2;
        arm[12] = (3.92 + extra) / scale; arm[15] = 2.32 / scale;
        arm[21] = .64 / scale;
      }
      for (let i = 0; i < 24; i += 6) box(m, o, scale ? arm : short, i);
    },
    add(matrices, offset, fit) {
      if (n + 2 > mesh.instanceMatrix.count) return;
      box(matrices, offset, fit, 0);
      box(matrices, offset, fit, 6);
    },
    end() { mesh.count = n; return n; },
    dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); },
  };
}

// The WebGPU build draws each of the sun's boxes in a render of its own, ahead of the view. Their cameras name the
// view they serve as `viewer`: the cars are picked for that view once, and the view's own render keeps the pick.
export function oncePerView(sync) {
  let picked = null;
  return camera => {
    const view = camera.viewer || camera;
    if (picked !== view) sync(view);
    picked = camera.viewer ? view : null;
  };
}

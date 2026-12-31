// The far city is one instanced draw. Keep stable source slots for tile
// ownership (including blocks straddling two tiles) and preserve their order
// in the draw, so coplanar facades still win the same depth comparisons.
import * as THREE from './three-ns.js';
import { planes, inSphere } from './shell-pool.js';

// The two middle rings of a block only move while the crowns of towers show,
// from this uNight on (hlod.0.glsl). Before that five plain faces draw the same
// picture with 10 triangles in place of 26. Nobody sees the buried underside.
const CROWNS = .35;
export function skylineBox() {
  const g = new THREE.BoxGeometry(1, 1, 1, 1, 3, 1).translate(0, .5, 0);
  const plain = [], rings = [], sides = [0, 1, 4, 5];
  const from = [0, 8, 16, 20, 24, 32]; // first vertex of +x, -x, +y, -y, +z, -z
  for (const f of sides) {
    const v = from[f];
    plain.push(v, v + 6, v + 1, v + 6, v + 7, v + 1);
    for (let r = v; r < v + 6; r += 2) rings.push(r, r + 2, r + 1, r + 2, r + 3, r + 1);
  }
  const roof = [16, 18, 17, 18, 19, 17];
  g.clearGroups();
  g.setIndex([...plain, ...roof, ...rings]);
  g.setDrawRange(0, plain.length + roof.length);
  return g;
}

export function skylineView(scene, blocks, night) {
  const a = blocks.instanceMatrix.array, n = blocks.count;
  const groups = [], owner = new Uint32Array(n);
  // hlod.bin runs are already local. Bound each run of neighbouring boxes,
  // using the rotated edges in the actual float matrices. The unit box
  // starts at y=0, not at -1/2. Never use a chunk centre as a visibility test.
  for (let i = 0, j; i < n; i = j) {
    const start = i * 16, bounds = new THREE.Box3(), p = new THREE.Vector3();
    for (j = i; j < n; j++) {
      const k = 16 * j, x = a[k + 12], y = a[k + 13], z = a[k + 14];
      if ((x - a[start + 12]) ** 2 + (z - a[start + 14]) ** 2 > 900 ** 2) break;
      const dx = (Math.abs(a[k]) + Math.abs(a[k + 8])) / 2;
      const dz = (Math.abs(a[k + 2]) + Math.abs(a[k + 10])) / 2;
      bounds.expandByPoint(p.set(x - dx, y, z - dz));
      bounds.expandByPoint(p.set(x + dx, y + a[k + 5], z + dz));
    }
    owner.fill(groups.length, i, j);
    bounds.getCenter(p);
    // Opposite extremes of a city block rarely belong to the same tower.
    // Bound each rotated footprint and both ends of its height about the
    // shared centre, rather than including empty corners between towers.
    let radius2 = 0;
    for (let k = start; k < j * 16; k += 16) {
      const dx = Math.abs(a[k + 12] - p.x) + (Math.abs(a[k]) + Math.abs(a[k + 8])) / 2;
      const dz = Math.abs(a[k + 14] - p.z) + (Math.abs(a[k + 2]) + Math.abs(a[k + 10])) / 2;
      const y = a[k + 13] - p.y, dy = Math.max(-y, y + a[k + 5]);
      radius2 = Math.max(radius2, dx * dx + dy * dy + dz * dz);
    }
    const r = Math.sqrt(radius2) + .1;
    groups.push({ x: p.x, y: p.y, z: p.z, r, box: [...bounds.min, ...bounds.max], count: j - i, at: -1, dirty: false,
      matrices: a.subarray(start, j * 16), colors: blocks.instanceColor.array.subarray(i * 3, j * 3) });
  }

  const draw = new THREE.InstancedMesh(blocks.geometry, blocks.material, 0);
  // Every visible group is copied on its first appearance. The draw
  // starts empty, so it needs no second copy of the whole source city.
  const mat = draw.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(16 * n), 16);
  const rgb = draw.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * n), 3);
  for (const attr of [mat, rgb]) { attr.onUpload(() => attr.clearUpdateRanges()); attr.keepsArray = true; }
  draw.name = 'seoul-skyline';
  draw.frustumCulled = false;
  // Index layout of skylineBox: plain sides, roof, ringed sides.
  const sides = 24, { geometry } = draw, all = geometry.index.count;
  draw.onBeforeRender = () => {
    if (night?.value > CROWNS) geometry.setDrawRange(sides, all - sides);
    else geometry.setDrawRange(0, sides + 6);
  };
  scene.add(draw);
  const before = scene.onBeforeRender;
  let first = true;
  const changed = [], bySlot = (a, b) => a.at - b.at;
  // Runs after the shell upload (which can mask a block) and before Three
  // submits the instance attributes. An object callback would be a frame late.
  scene.onBeforeRender = function (renderer, s, cam) {
    before.apply(this, arguments);
    draw.visible = blocks.visible;
    if (!draw.visible || !draw.layers.test(cam.layers)) return;
    // Keep the WebGL driver hint. On WebGPU it forces another upload
    // every pass, even if neither the camera nor the tile masks moved.
    if (first) {
      first = false;
      if (!renderer?.isWebGPURenderer) {
        mat.setUsage(THREE.DynamicDrawUsage);
        rgb.setUsage(THREE.DynamicDrawUsage);
      }
    }
    const P = !cam.isArrayCamera && planes(cam, draw.matrixWorld);
    // Keep a narrow fringe around the view. Test the exact current frustum
    // every frame, including camera cuts, but avoid shifting thousands of
    // instances for a head bob. Retire a stale fringe after looking away.
    // On a street the next block hides most of the city behind it (src/horizon.js). It has just been told where the eye is.
    const seen = (g, more) => inSphere(P, g.x, g.y, g.z, g.r + more) && !(cam.userData.main && globalThis.__koopHorizon?.box(...g.box));
    let needed = 0, repack = !P;
    if (P) for (const g of groups) if (seen(g, 0)) {
      if (g.at < 0) { repack = true; break; }
      needed += g.count;
    }
    if (draw.count > needed * 1.5 + 128) repack = true;
    if (!repack && !changed.length) return;
    // A few tile masks usually leave the camera's packing unchanged.
    // Visit just those groups in draw order. For district-wide changes
    // the source list is already sorted and needs no temporary sort.
    const sparse = !repack && changed.length < 64;
    if (sparse && changed.length > 1) changed.sort(bySlot);
    let count = 0, m0 = n, c0 = n, m1 = 0, c1 = 0;
    for (const g of sparse ? changed : groups) {
      if (!repack) {
        if (!g.dirty || g.at < 0) continue;
        count = g.at;
      }
      // Plane 5 is the near plane. Allow 4% of depth for small turns
      // and 24 metres for translations close to the camera.
      if (repack && P && !seen(g, Math.max(24, P[5].distanceToPoint(g) * .04))) {
        g.at = -1;
        continue;
      }
      if (g.at !== count || g.dirty) {
        // Merge gaps up to 32 KiB. Limit the number of extra driver
        // calls even when many streets come into view in one frame.
        if (m1 && count - m1 > 512 && mat.updateRanges.length < 7) {
          mat.addUpdateRange(m0 * 16, (m1 - m0) * 16);
          m0 = n;
        }
        mat.array.set(g.matrices, count * 16);
        m0 = Math.min(m0, count);
        m1 = count + g.count;
        if (g.at !== count) {
          rgb.array.set(g.colors, count * 3);
          c0 = Math.min(c0, count);
          c1 = m1;
        }
        g.dirty = false;
      }
      g.at = count;
      count += g.count;
    }
    changed.length = 0;
    if (repack) draw.count = count;
    if (m1) { mat.addUpdateRange(m0 * 16, (m1 - m0) * 16); mat.needsUpdate = true; }
    if (c1) { rgb.addUpdateRange(c0 * 3, (c1 - c0) * 3); rgb.needsUpdate = true; }
  };
  return i => {
    const g = groups[owner[i]];
    // A group outside the packing will be copied in full on entry.
    if (g.at >= 0 && !g.dirty) { g.dirty = true; changed.push(g); }
  };
}

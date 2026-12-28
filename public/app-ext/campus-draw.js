// A campus whose buildings all have the same material, in one draw.
//
// scripts/gen-kaist-campus.mjs writes one GLB with a node for each building. Drawn one by one they are up to thirty draws and
// thirty more in the shadow. Here they become one mesh with a multi-draw list, picked anew for every camera: buildings out of
// view or behind others are left out, near ones come first, and the thin parts (window recesses, bars and ledges of at most
// FINE metres, last in each building's index list) are drawn only where they are at least a pixel wide. Shadows go without them.
//
// Without multi-draw the nodes stay as they are and draw themselves, with the thin parts switched by src/landmarks/index.js.
import { stage } from './lm-shadow.js';

const FINE = .16, NEAREST = 90, FARTHEST = 260, SLICE = 3;
const HOOK = '#include <map_fragment>';

// Brick, stone and panel are grey, so they are the red, green and blue of one picture. The second value of uv1 names the finish.
// The room picture is one texel high: its y is free to carry that.
export function pickFinish(m) {
  const before = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : () => '' + before;
  m.onBeforeCompile = function (shader, renderer) {
    shader.fragmentShader = shader.fragmentShader.replace(HOOK, /* glsl */ `
      vec3 finishes = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb *= vEmissiveMapUv.y < .3 ? finishes.r : vEmissiveMapUv.y < .7 ? finishes.g : finishes.b;`);
    before.call(this, shader, renderer);
  };
  m.customProgramCacheKey = function () { return key.call(this) + '|campus'; };
  return m;
}

// How far away (metres from the edge of a building) its thin parts are still about a pixel wide.
export function fineReach(camera, height) {
  return Math.min(FARTHEST, Math.max(NEAREST, FINE * camera.projectionMatrix.elements[5] * height / 2));
}

const data = a => a.isInterleavedBufferAttribute ? a.data : a;
const step = a => a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize;

// Give the page a turn whenever SLICE milliseconds are used up.
async function* turns() { for (let t = performance.now(); ; ) { if (performance.now() - t > SLICE) { await new Promise(go => setTimeout(go)); t = performance.now(); } yield; } }

export async function joinBuildings(THREE, nodes) {
  const first = nodes[0].geometry, turn = turns(), items = [];
  let vertices = 0, indices = 0;
  for (const o of nodes) {
    const g = o.geometry, all = g.index.count, standard = o.userData.standardCount || all, skip = o.userData.nearStart || 0; // the first ones are only for the distance
    items.push({ base: vertices, first: indices, all, standard, skip, box: new THREE.Box3(), d: 0, i: items.length });
    vertices += g.attributes.position.count; indices += all;
  }
  const g = new THREE.BufferGeometry(), index = new Uint32Array(indices), box = new THREE.Box3();
  for (const [name, like] of Object.entries(first.attributes)) {
    const wide = step(like), array = new (data(like).array.constructor)(vertices * wide);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i].geometry.attributes[name];
      if (!a || step(a) !== wide || a.itemSize !== like.itemSize || (a.offset || 0) !== (like.offset || 0) || data(a).array.constructor !== array.constructor) throw new Error(`campus: ${name} of ${nodes[i].name} has another layout`);
      array.set(data(a).array.subarray(0, a.count * wide), items[i].base * wide);
      await turn.next();
    }
    g.setAttribute(name, like.isInterleavedBufferAttribute
      ? new like.constructor(new like.data.constructor(array, wide), like.itemSize, like.offset, like.normalized)
      : new THREE.BufferAttribute(array, wide, like.normalized));
  }
  for (let i = 0; i < nodes.length; i++) {
    const { base, first: at } = items[i], src = nodes[i].geometry.index.array;
    for (let k = 0; k < src.length; k++) index[at + k] = src[k] + base;
    const own = nodes[i].geometry;
    if (!own.boundingBox) own.computeBoundingBox();
    box.union(items[i].box.copy(own.boundingBox).applyMatrix4(nodes[i].matrixWorld));
    await turn.next();
  }
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  return { geometry: g, items };
}

export function campusMesh({ THREE, geometry, items, nodes, material }) {
  const n = items.length;
  const places = new THREE.DataTexture(new Float32Array(n * 16), 4, n, THREE.RGBAFormat ?? 1023, THREE.FloatType ?? 1015);
  const order = new THREE.DataTexture(new Uint32Array(n), n, 1, THREE.RedIntegerFormat ?? 1029, THREE.UnsignedIntType ?? 1014);
  nodes.forEach((o, i) => o.matrixWorld.toArray(places.image.data, i * 16));
  places.needsUpdate = order.needsUpdate = true; // both at once: an unsent table draws nothing
  const frustum = new THREE.Frustum(), m4 = new THREE.Matrix4(), eye = new THREE.Vector3(), view = new THREE.Vector3(), world = new THREE.Box3(), queue = [...items];
  const near = (a, b) => a.d - b.d;

  // The bounds stay in the space of the campus, so the camera is brought there.
  function list(renderer, camera, shadow) {
    frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld), camera.coordinateSystem, camera.reversedDepth);
    eye.copy(view.setFromMatrixPosition(camera.matrixWorld)).applyMatrix4(m4.copy(mesh.matrixWorld).invert());
    const reach = shadow || camera.isOrthographicCamera ? -Infinity : fineReach(camera, renderer.domElement?.height || 1080), ids = order.image.data;
    // Asked only while three asks it as well: for the player's own camera (src/horizon.js). A long low building is much smaller
    // than the ball around it, so its box is tested.
    const horizon = !shadow && renderer.occluded && camera.userData.main && globalThis.__koopHorizon;
    for (const e of items) {
      e.d = Infinity;
      if (!frustum.intersectsBox(e.box)) continue;
      if (horizon) {
        const { min: a, max: b } = world.copy(e.box).applyMatrix4(mesh.matrixWorld);
        if (b.y > view.y - 4 && horizon.box(a.x, a.y, a.z, b.x, b.y, b.z)) continue;
      }
      e.d = e.box.distanceToPoint(eye);
    }
    queue.sort(near); // what the near ones cover is not shaded again
    let k = 0, changed = false;
    for (const e of queue) {
      if (e.d === Infinity) break;
      if (ids[k] !== e.i) { ids[k] = e.i; changed = true; }
      const near = e.d < reach;
      mesh._multiDrawStarts[k] = (e.first + (near ? e.skip : 0)) * 4;
      mesh._multiDrawCounts[k++] = near ? e.all - e.skip : e.standard;
    }
    mesh._multiDrawCount = k;
    if (changed) order.needsUpdate = true;
  }

  const mesh = Object.assign(new THREE.Mesh(geometry, material), {
    name: 'campus-buildings', isBatchedMesh: true, frustumCulled: false, raycast() {},
    _matricesTexture: places, _indirectTexture: order, _colorsTexture: null,
    _multiDrawStarts: new Int32Array(n), _multiDrawCounts: new Int32Array(n), _multiDrawCount: 0,
    onBeforeRender: (renderer, scene, camera) => list(renderer, camera, false),
    onBeforeShadow: (renderer, object, camera, light) => list(renderer, light, true),
  });
  geometry.addEventListener('dispose', () => { places.dispose(); order.dispose(); });
  return mesh;
}

// `scene` is the freshly loaded model. Its nodes make way for the one mesh.
export async function prepareCampus(THREE, scene, renderer = globalThis.__koopRenderer || globalThis.__game?.renderer) {
  const mesh = await prepareBuildings(THREE, scene, renderer);
  if (mesh) delete mesh.userData.campus;
  // The lobbies behind the open doorways. A page without them still has its campus.
  // Take the mesh now: by the time the rooms are here it has left this scene.
  let shell = null; scene.traverse(o => { if (o.isMesh) shell ||= o; });
  if (shell && globalThis.document?.baseURI) openCampusDetails(THREE, shell);
  return mesh;
}

// Observe eviction before starting either import. The rooms and courts only
// attach their own disposal listeners once their initial JSON has arrived.
function openCampusDetails(THREE, shell) {
  const visit = new AbortController();
  const { signal } = visit;
  shell.geometry.addEventListener('dispose', () => visit.abort());
  const base = new URL('campus/', document.baseURI);
  async function load(file) {
    const response = await fetch(new URL(file, base), { signal });
    if (!response.ok) throw new Error(file);
    const data = await response.json();
    if (signal.aborted) throw signal.reason;
    return data;
  }
  async function start(file, open) {
    try {
      const module = await import(/* @vite-ignore */ new URL(file, base).href);
      if (signal.aborted) return;
      const layer = await module[open](THREE, shell, { load });
      if (signal.aborted) layer.close();
    } catch (error) {
      if (!signal.aborted) console.warn(error);
    }
  }
  start('rooms.js', 'openLobbies');
  start('yard.js', 'openYard');
}

// A district of a city (scripts/gen-daejeon-districts.mjs): the same single draw, but its buildings stand far apart, so each one is
// set on the terrain as the game has it: `feet` are points of its outline, `share` which of their heights counts (0 lowest, 1 highest).
export async function prepareDistrict(THREE, scene, { game = () => globalThis.__game, renderer = globalThis.__koopRenderer || globalThis.__game?.renderer } = {}) {
  const homes = [];
  scene.traverse(o => { if (o.isMesh) homes.push({ ...o.userData }); });
  const mesh = await prepareBuildings(THREE, scene, renderer);
  if (!mesh) return null;
  const at = new THREE.Vector3(), { items, places } = mesh.userData.campus;
  mesh.userData = { district: scene.name };
  homes.forEach((h, i) => { h.y = places.image.data[i * 16 + 13]; h.box = items[i].box.clone(); h.up = 0; });
  mesh.settle = () => {
    let top = mesh; while (top.parent) top = top.parent;
    const g = game(); if (!top.isScene || !g?.heightAt) return 0;
    mesh.getWorldPosition(at);
    let moved = 0;
    homes.forEach((h, i) => {
      if (!h.feet) return;
      const H = []; for (let k = 0; k < h.feet.length; k += 2) { const y = g.heightAt(at.x + h.feet[k], at.z + h.feet[k + 1]); if (Number.isFinite(y)) H.push(y); }
      if (!H.length) return;
      H.sort((a, b) => a - b);
      const up = H[Math.round((H.length - 1) * (h.share ?? .25))] - at.y - h.floor;
      if (Math.abs(up - h.up) < .03) return;
      h.up = up; places.image.data[i * 16 + 13] = h.y + up; items[i].box.copy(h.box).translate(at.clone().set(0, up, 0)); moved++;
    });
    if (moved) places.needsUpdate = true;
    return moved;
  };
  // Terrain tiles come and go around the walker.
  const timer = setInterval(mesh.settle, 1200); timer.unref?.();
  mesh.geometry.addEventListener('dispose', () => clearInterval(timer));
  return mesh;
}

async function prepareBuildings(THREE, scene, renderer) {
  const nodes = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isMesh) nodes.push(o); });
  if (!nodes.length) return null;
  const { material } = nodes[0];
  pickFinish(material);
  if (nodes.length < 2 || nodes.some(o => o.material !== material) || !(renderer?.drawsLists || renderer?.extensions?.has?.('WEBGL_multi_draw'))) return null;
  const { geometry, items } = await joinBuildings(THREE, nodes);
  const mesh = campusMesh({ THREE, geometry, items, nodes, material });
  mesh.userData.campus = { items, places: mesh._matricesTexture };
  // Send the numbers a megabyte a turn instead of all in the frame that first shows them.
  const gl = renderer.isWebGLRenderer && renderer.getContext();
  if (gl) for (const [a, target] of [...Object.values(geometry.attributes).map(a => [data(a), gl.ARRAY_BUFFER]), [geometry.index, gl.ELEMENT_ARRAY_BUFFER]])
    for (const _ of stage(gl, geometry, a, target)) await new Promise(go => setTimeout(go, 8));
  for (const o of nodes) { o.removeFromParent(); o.geometry.dispose(); }
  scene.add(mesh);
  mesh.updateMatrixWorld(true);
  return mesh;
}

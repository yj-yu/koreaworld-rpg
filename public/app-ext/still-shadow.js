// The sun's shadow of what stands still, drawn once and kept.
//
// The detailed shadow map was drawn anew in every frame: at Gangnam 36 draws and 520,000 triangles, most of them for houses, lamps
// and boxes that never move. Here those go into a map of their own. Each frame copies it and draws only what moves (people, cars,
// swaying trees) on top. The kept map stays good while the sun's box stays where it is, so the box now waits until the player has moved
// on by a twelfth of its half width, or the sun by a thousandth of a radian (10 cm at the foot of a 100 m tower, less than a texel).
//
// While the box moves in every frame (fast travel) all is drawn directly as before, so no frame costs more than it used to.
// Anything not known to stand still is drawn live. Things that change again and again within a second leave the kept map for ten seconds.
// The colour side of the shadow maps, which nobody reads, is one byte a texel instead of four. That pays for the third map.
// A/B: __koopStill.enabled = false, __koopStill.bits = 24.
const KEPT = 26, WAIT = 150, LOOK = 500, RESTLESS = 6, CALM = 10000;
// Props in the street, by the names their makers give them. Both renderers go by this list. City tiles and landmarks carry userData.farShadow.
export const PROPS = /^(?!.*(-tree|cyclist|npc|crowd|hull|rider))(.+-levels|street-(boxes|clutter)|crossing-bollards|(bus-stops|speed-signs|conv-tables|ground-boxes)-(std|far|hi|shadow)|lm-shadow-batch|coast-jangsa)$/;

// A mesh with its own instance attributes says so itself: userData.still = { version }, raised with every change.
const stands = o => !!o.userData.still || PROPS.test(o.name);

export const holds = (want, held, half) => Math.hypot(want.x - held.x, want.y - held.y, want.z - held.z) < half / 12;

// What would show in the map, as numbers: `was` itself while nothing changed, 0 while hidden. A change means the kept map is out of date.
export function mark(o, was) {
  if (!o.parent) return 0;
  for (let p = o; p; p = p.parent) if (!p.visible) return 0;
  const m = o.matrixWorld.elements, count = o.count ?? 1;
  const version = o.instanceMatrix?.version ?? o.userData.still?.version ?? 0;
  const id = o.geometry.id, index = o.geometry.index?.version ?? 0;
  // The whole matrix matters. Most frames need no copy at all.
  if (was && count === was[16] && version === was[17] && id === was[18] && index === was[19]) {
    let i = 0;
    while (i < 16 && m[i] === was[i]) i++;
    if (i === 16) return was;
  }
  const seen = new Float64Array(20);
  seen.set(m);
  seen[16] = count; seen[17] = version; seen[18] = id; seen[19] = index;
  return seen;
}

export function createStillShadow({ THREE, scene, sun, far, renderer, bits = 24 }) {
  const gl = renderer.getContext?.(), props = renderer.properties, shadow = sun.shadow;
  if (!props?.get || !gl?.blitFramebuffer || !renderer.shadowMap?.render) return null;
  const light = new THREE.DirectionalLight(0, 0), kept = light.shadow, dir = new THREE.Vector3(), now3 = new THREE.Vector3();
  const captured = new WeakMap(), targets = [[shadow, 'sun'], [far, 'far']];
  const held = { at: new THREE.Vector3(), from: new THREE.Vector3(), dir: new THREE.Vector3(), half: 0, size: 0 };
  let list = [], marks = new Map(), restless = new WeakMap(), changed = new WeakMap(), enabled = true, rest = 0, stale = true, looked = -1e9, drawn = -1e9, failed = false, count = 0, version;
  light.name = 'still-shadow';
  kept.camera.layers.set(KEPT);
  // A chunk can finish uploading after update(), without changing the mesh
  // or the index buffer object. Draw its page live until the next copy.
  // A removed wall cannot be subtracted from a depth texture.
  const shell = kept.camera.userData.keptShell = {
    frame: 0,
    planes: kept.getFrustum().planes,
    change(mesh, gone) {
      if (!held.good || !marks.has(mesh)) return;
      stale = true;
      if (gone) held.good = false;
      else captured.delete(mesh);
    },
  };

  // Like the map three makes for itself, with a smaller colour side. Numbers, since the game hands over only part of three's names:
  // red 1028, bytes 1009, nearest 1003, linear 1006, depth 1026 in whole numbers 1014 (24 bits) or 1012 (16 bits), compare at most 515 or at least 518.
  // A phone asks for 16 bits: both maps then hold half the depth bytes (2048 map: 8 MB each), and the copy between them needs the same kind.
  // A step is 1/65536 of the sun box's depth (about 1.7 cm in 1,100 m), below the smallest bias the game sets.
  function map(s, name) {
    const { width: w, height: h } = s.mapSize, t = new THREE.WebGLRenderTarget(w, h, { format: 1028, type: 1009, minFilter: 1003, magFilter: 1003 });
    const d = t.depthTexture = new THREE.DepthTexture(w, h, bits === 16 ? 1012 : 1014), back = renderer.state.buffers.depth.getReversed();
    d.name = name + '.shadowMap'; d.format = 1026;
    d.compareFunction = back ? 518 : 515;
    d.minFilter = d.magFilter = 1006;
    s.map = t; s.camera.updateProjectionMatrix();
    renderer.initRenderTarget(t); // a picture may be drawn with it before the first shadow pass
  }
  const next = [], off = [];
  const show = () => { for (const o of off) o.castShadow = true; off.length = 0; };
  function add(o) {
    // A street prop which was changing as it loaded can settle later.
    if (restless.get(o) >= RESTLESS && looked - changed.get(o) < CALM) return;
    o.layers.enable(KEPT);
    next.push(o);
  }
  function part(o) {
    if (o.isMesh && o.castShadow && !o.isSkinnedMesh && !o.customDepthMaterial) add(o);
  }
  const same = (o, i) => list[i] === o;
  function collect(now) {
    looked = now;
    for (const root of scene.children) {
      if (root.userData.farShadow) root.traverse(part);
      else {
        if (root.isMesh && root.castShadow && stands(root)) add(root);
        for (const o of root.children) if (o.isMesh && o.castShadow && !o.isSkinnedMesh && (o.isBatchedMesh && !o.customDepthMaterial && root.name === 'chunk-streamer' || stands(o))) add(o);
      }
    }
    // With the same objects in the same order keep the list and all
    // saved marks. look() still checks every transform on every update.
    if (next.length !== list.length || !next.every(same)) {
      const had = marks; marks = new Map();
      list = next.slice();
      for (const o of list) marks.set(o, had.get(o));
      for (const o of had.keys()) if (!marks.has(o)) { o.layers.disable(KEPT); if (had.get(o)) stale = true; }
    }
    next.length = 0;
  }
  function look(now) {
    for (const o of list) {
      const was = marks.get(o), m = mark(o, was);
      if (m === was) continue;
      marks.set(o, m); stale = true;
      if (was && m) { restless.set(o, now - (changed.get(o) ?? -1e9) < 1000 ? (restless.get(o) || 0) + 1 : 1); changed.set(o, now); }
    }
  }

  // three asks for the viewport right after it has cleared the map and before it draws into it.
  const viewport = shadow.getViewport, box = shadow.getViewport(0);
  shadow.getViewport = function (face) {
    shadow.camera.userData.shellCopy = 0;
    if (enabled && !failed && rest > 1 && list.length && shadow.map && !off.length) {
      const now = performance.now();
      if (stale && (now - drawn > WAIT)) {
        kept.mapSize.copy(shadow.mapSize);
        if (!kept.map || kept.map.width !== shadow.map.width) { kept.map?.dispose(); map(kept, light.name); }
        Object.assign(kept.camera, { left: shadow.camera.left, right: shadow.camera.right, top: shadow.camera.top, bottom: shadow.camera.bottom, near: shadow.camera.near, far: shadow.camera.far });
        kept.camera.updateProjectionMatrix();
        light.position.copy(sun.position); light.target.position.copy(sun.target.position);
        light.updateMatrixWorld(); light.target.updateMatrixWorld();
        shell.frame++;
        renderer.shadowMap.render([light], scene, globalThis.__game?.camera || kept.camera);
        drawn = now; stale = false; held.good = true; count++;
        // A new tile or a mesh becoming visible can join the list between
        // redraws. Only skip the exact version already present in the copy.
        for (const o of list) captured.set(o, marks.get(o));
      }
      if (held.good) {
        shadow.camera.userData.shellCopy = shell.frame;
        const from = props.get(kept.map).__webglFramebuffer, to = props.get(shadow.map).__webglFramebuffer, w = shadow.map.width, h = shadow.map.height;
        // three has the sun's map bound for both. Its own bookkeeping does not follow the reading side, so that is lent and given back here.
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
        gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to);
        for (const o of list) {
          const m = marks.get(o);
          if (m && m === captured.get(o) && o.castShadow) { o.castShadow = false; off.push(o); }
        }
      }
    }
    return viewport.call(this, face) || box;
  };
  // ... and lowers this flag when it is done.
  let asked = shadow.needsUpdate;
  Object.defineProperty(shadow, 'needsUpdate', { configurable: true, get: () => asked, set(v) { asked = v; if (!v) show(); } });

  const lost = () => { held.good = false; stale = true; };
  renderer.domElement.addEventListener?.('webglcontextrestored', lost);
  return globalThis.__koopStill = {
    get enabled() { return enabled; }, set enabled(v) { enabled = !!v; held.half = rest = 0; held.good = false; stale = true; },
    // Depth bits of the maps (A/B: __koopStill.bits = 24). The maps are made anew with the next update.
    get bits() { return bits; }, set bits(v) { bits = v === 16 ? 16 : 24; kept.map?.dispose(); kept.map = null; held.good = false; stale = true; },
    get list() { return list; }, get count() { return count; }, get rest() { return rest; },
    // The coming shadow pass draws the sun's map anew: the far map was asked for, or what stands still is not held yet or is redrawn.
    // The window reflections (skyline-light.js) wait a frame or two then, so both never land in one frame (Jongno, PC High: 256 draws).
    get anew() { return !!far?.needsUpdate || enabled && sun.castShadow && (rest <= 1 || !held.good || stale && performance.now() - drawn > WAIT); },
    // After the game has placed the sun for this frame.
    update(tiles, now = performance.now()) {
      show();
      if (!sun.castShadow || !renderer.shadowMap.enabled) {
        // Release the street we left, including its meshes. Low and medium
        // share a map size, so size alone cannot restart the copy on return.
        if (kept.map || list.length || held.half) {
          kept.map?.dispose(); kept.map = null;
          for (const o of list) o.layers.disable(KEPT);
          list = []; marks.clear(); looked = -1e9;
          held.half = rest = 0; lost();
        }
        return;
      }
      // A map three made for itself before this module came (a phone turning shadows on) has 24 bit depth: the copy needs the same kind.
      for (const [s, name] of targets) if (s && s.map?.depthTexture?.type !== (bits === 16 ? 1012 : 1014)) { s.map?.dispose(); map(s, name); }
      if (!enabled) return;
      const half = shadow.camera.right;
      dir.subVectors(sun.position, sun.target.position).normalize();
      if (half === held.half && shadow.mapSize.x === held.size && holds(now3.copy(sun.target.position), held.at, half) && dir.distanceToSquared(held.dir) < 1e-6) {
        rest++; sun.target.position.copy(held.at); sun.position.copy(held.from);
      } else { held.at.copy(sun.target.position); held.from.copy(sun.position); held.dir.copy(dir); held.half = half; held.size = shadow.mapSize.x; held.good = false; stale = true; rest = 0; drawn = -1e9; }
      if (now - looked > LOOK || tiles !== version) { version = tiles; collect(now); }
      look(now);
    },
  };
}

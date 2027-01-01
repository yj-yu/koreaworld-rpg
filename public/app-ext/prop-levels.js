// Street props come in three versions of the same model: detailed (X-hi), standard (X) and far (X-far).
// One multi-draw call draws every instance of a page, each with the version that fits its distance. Close instances use the
// detailed version only while the sun casts shadows (medium quality and up), and its file is fetched when one is first needed.
// The instanced meshes keep their matrices, order, colours and names: gameplay, signs and collision go on reading those.
// A geometry can hold a pair of props, one in front of the wall and one folded behind it that only mirrored instances show
// (userData.pair, set by props/shop-alley-kit.js). Each instance then draws its own half, not the one inside the wall.
// Things on the outer wall of a building (userData.onWall) are left out while the whole building stands between them and the eye.
// So is everything behind and below the skyline of the houses round the player's own camera (src/horizon.js): from a street that is
// nine in ten of the things on roofs and round the block. Never guessed, and only for the picture on screen. Shadows, reflections and
// other cameras draw all. A/B: __koopViewCull.skyline = false.
// Used by app-ext/rooftops.js for model files (data/prop-levels.json, written by scripts/prop-levels.mjs) and, through
// attachLevels, by props made in code.

// Where the versions change, in metres, for an instance `size` metres across (bounding sphere, scale included) in a 60 degree view:
// under a pixel of difference for shapes made to the prop budgets. Past `end` the whole prop is about two pixels.
export const reach = size => {
  const s = Math.sqrt(size);
  return { hi: Math.max(5, 10 * s), far: Math.max(12, 26 * s), end: Math.max(60, 450 * size) };
};

import { sidePlanes } from '../props-ext/view-cull.js';
const culls = () => { const v = globalThis.__koopViewCull; return v.enabled && v.more; };

// The game hands its Three.js namespace over once (src/props/rooftop-props.js), so callers of attachLevels need not carry it.
let handOver;
export const three = new Promise(r => { handOver = r; });
export const useThree = THREE => handOver(THREE);

const suns = new WeakMap();
const detailed = scene => {
  if (!suns.get(scene)?.parent) suns.set(scene, scene.children.find(o => o.isDirectionalLight) || {});
  return !!suns.get(scene).castShadow;
};
// One instance of a mesh has moved (a door that swings, a sign that falls): pages then look at the few that did, not at all of them.
export function touch(list, i) {
  const m = list.moved, v = list.version;
  if (m && m.to === v && m.at.size < 12) m.at.add(i); else list.moved = { from: v, to: 0, at: new Set([i]) };
  list.needsUpdate = true; list.moved.to = list.version;
}
// Metres the eye has to be behind such a wall, so that it is outside the building again. Up to 50 degrees off the straight line the
// view then ends at that wall or before it.
const BEHIND = 30;
const HI = 0, STD = 1, FAR = 2, WAIT = 10000;
// The skyline is asked for a box a little larger than the model, as some shaders stretch or shift their props (flower pots, awnings).
const WIDER = 1.2, ROUND = .1;
// Whoever was in sight is asked again in one picture of eight, and so is whoever was hidden while the eye stands still.
const AGAIN = 7;
// Eight neighbours in the table, mostly from one house, are first looked at as one box: in the picture at all, behind the houses.
const PACK = 3, EIGHT = 1 << PACK;

function copy(dst, at, a) {
  if (a.array instanceof Float32Array && !a.normalized && !a.isInterleavedBufferAttribute) return dst.set(a.array.subarray(0, a.count * a.itemSize), at);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) dst[at++] = a.getComponent(i, k);
}
const elements = g => g.index ? g.index.count : g.attributes.position.count;
const vertices = g => g.attributes.position.count;

const middle = b => Float64Array.from([0, 1, 2, 3, 4, 5], k => k < 3 ? (b[k] + b[k + 3]) / 2 : (b[k] - b[k - 3]) / 2 * WIDER);

function readSources(sources, ready, pending) {
  for (const s of sources) {
    ready(s.mesh.geometry, pending);
    if (s.hi) ready(s.hi, pending);
    if (s.far) ready(s.far, pending);
  }
}

// sources: [{ mesh, far, hi, room: [vertices, indices], load }]
//   far, hi   geometries with the attributes of mesh.geometry (either may be missing)
//   room      space kept for a detailed version that `load()` (a promise of its geometry) brings later
// mesh.userData.onWall: the props hang on the outside of a building, no further from the wall than their distance to its corners and
//   its top, with +z out of the wall (-z for mirrored ones). See BEHIND.
// share: let the source geometries read the page's copy of their attributes. own: every source draws through this page, colours too.
export function createLevelPage({ THREE, scene, parent = scene, material, sources, cap, name, share, own }) {
  const names = Object.keys(sources[0].mesh.geometry.attributes), size = Object.fromEntries(names.map(k => [k, sources[0].mesh.geometry.attributes[k].itemSize]));
  const fits = g => g && names.every(k => g.attributes[k]?.itemSize === size[k]);
  const square = (n, per, Type, format, type) => {
    let s = Math.ceil(Math.sqrt(n * per));
    if (per > 1) s = Math.max(4, Math.ceil(s / 4) * 4);
    const t = new THREE.DataTexture(new Type(s * s * (Type === Float32Array ? 4 : 1)).fill(+(Type === Float32Array)), s, s, format, type);
    t.needsUpdate = t.whole = true; t.onUpdate = () => { t.whole = false; };
    return t;
  };
  // 1023/1015 RGBA float, 1029/1014 one unsigned integer
  const transforms = square(cap, 4, Float32Array, 1023, 1015), indirect = square(cap, 1, Uint32Array, 1029, 1014);
  const colors = own && sources.some(e => e.mesh.instanceColor) ? square(cap, 1, Float32Array, 1023, 1015) : null;
  const bounds = new Float32Array(cap * 4), steps = new Float32Array(cap * 3), mirrored = new Uint8Array(cap), out = sources.some(e => e.mesh.userData.onWall) ? new Float32Array(cap * 2) : null;
  // behind: the stand of the eye at which an instance was found hidden, 0 in sight. packs: the box of each eight, made when first asked for
  const behind = new Uint16Array(cap), askBox = new Float64Array(8), packs = new Float32Array(cap >> PACK << 3), packBehind = new Uint16Array(cap >> PACK), packMade = new Uint8Array(cap >> PACK);
  let stand = 1, turn = 0, eyeX = NaN, eyeY = 0, eyeZ = 0, houses = 0;
  const local = new THREE.Matrix4(), sphere = new THREE.Sphere(), frustum = new THREE.Frustum(), P = new Float64Array(24);
  let page, wide = 2, alive = true;

  function put(entry, level, g) {
    const r = entry.range[level], { base } = r;
    for (const k of names) copy(page.attributes[k].array, base * size[k], g.attributes[k]);
    const dst = page.index.array, src = g.index?.array, n = r.count = elements(g);
    r.pair = g.userData.pair || 0;
    const p = page.attributes.position.array, b = entry.box ||= [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = base * 3, end = i + vertices(g) * 3; i < end; i += 3) for (let c = 0; c < 3; c++) { if (p[i + c] < b[c]) b[c] = p[i + c]; if (p[i + c] > b[c + 3]) b[c + 3] = p[i + c]; }
    entry.mid = null; packMade.fill(0);
    for (let i = 0; i < n; i++) dst[r.first + i] = base + (src ? src[i] : i);
    if (level !== STD || share) for (const k of names) { // one copy in memory
      const a = g.attributes[k], at = base * size[k];
      if (a.array instanceof Float32Array && !a.normalized && !a.isInterleavedBufferAttribute) a.array = page.attributes[k].array.subarray(at, at + a.count * a.itemSize);
    }
  }
  function layout() {
    page?.dispose();
    let nv = 0, ni = 0;
    for (const e of sources) {
      if (!fits(e.hi)) e.hi = null;
      if (!fits(e.far)) e.far = null;
      const want = [e.hi ? [vertices(e.hi), elements(e.hi)] : e.load && e.room, [vertices(e.mesh.geometry), elements(e.mesh.geometry)], e.far && [vertices(e.far), elements(e.far)]];
      e.range = want.map(w => {
        if (!w) return null;
        const r = { base: nv, first: ni, count: 0, room: w };
        nv += w[0]; ni += w[1];
        return r;
      });
    }
    page = new THREE.BufferGeometry();
    for (const k of names) page.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nv * size[k]), size[k]));
    page.setIndex(new THREE.BufferAttribute(new (nv > 65535 ? Uint32Array : Uint16Array)(ni), 1));
    wide = page.index.array.BYTES_PER_ELEMENT;
    for (const e of sources) {
      put(e, STD, e.mesh.geometry);
      if (e.hi) put(e, HI, e.hi);
      if (e.far) put(e, FAR, e.far);
    }
    if (batch) batch.geometry = page;
  }
  // A detailed version that came later: into the space kept for it, or a new layout.
  async function arrive(e, g) {
    if (!alive || !fits(g)) return;
    const r = e.range[HI], rebuild = !r || vertices(g) > r.room[0] || elements(g) > r.room[1];
    // Keep drawing the standard model while the CPU copies come back. Only a new layout reads the other sources.
    const ready = globalThis.__koopRest?.whole;
    if (ready) {
      const pending = [];
      ready(g, pending);
      if (rebuild) readSources(sources, ready, pending);
      else ready(page, pending);
      if (pending.length) {
        const target = page;
        await Promise.all(pending);
        if (!alive) return;
        if (page !== target) return arrive(e, g); // another arrival rebuilt the page
      }
    }
    e.hi = g;
    if (rebuild) return layout();
    put(e, HI, g);
    for (const k of names) { page.attributes[k].addUpdateRange(r.base * size[k], vertices(g) * size[k]); page.attributes[k].needsUpdate = true; }
    page.index.addUpdateRange(r.first, r.count); page.index.needsUpdate = true;
  }
  function ask(e) {
    const now = performance.now();
    if (now < (e.asked || 0)) return;
    e.asked = Infinity;
    Promise.resolve().then(e.load).then(g => g && arrive(e, g)).catch(() => { e.asked = performance.now() + WAIT; });
  }

  const active = [], fixed = sources.reduce((n, e) => n + e.mesh.instanceMatrix.count, 0) <= cap;
  const whole = table => { table.whole = true; table.clearUpdateRanges?.(); table.needsUpdate = true; };
  let total = 0;
  function update(e, only = false) {
    const m = e.mesh, M = transforms.image.data, S = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere);
    const { moved } = m.instanceMatrix, few = only && moved?.to === m.instanceMatrix.version && moved.from <= e.version && e.version >= 0 && moved.at;
    const one = j => {
      const k = e.offset + j;
      sphere.copy(S).applyMatrix4(local.fromArray(M, k * 16));
      mirrored[k] = local.determinant() < 0; behind[k] = 0; packMade[k >> PACK] = 0;
      sphere.center.toArray(bounds, k * 4);
      bounds[k * 4 + 3] = sphere.radius ? sphere.radius + .01 : -1;
      if (out) { // the way out of the wall: +z of the prop, -z of a mirrored one
        const x = M[k * 16 + 8], z = M[k * 16 + 10], l = (Math.hypot(x, z) || 1) * (mirrored[k] ? -1 : 1);
        out[k * 2] = x / l; out[k * 2 + 1] = z / l;
      }
      const r = reach(sphere.radius * 2);
      steps[k * 3] = r.hi ** 2; steps[k * 3 + 1] = r.far ** 2; steps[k * 3 + 2] = r.end ** 2;
      if (colors && m.instanceColor) for (let c = 0; c < 3; c++) colors.image.data[k * 4 + c] = m.instanceColor.array[j * 3 + c];
    };
    if (few) for (const j of few) { if (j < m.count) { M.set(m.instanceMatrix.array.subarray(j * 16, j * 16 + 16), (e.offset + j) * 16); one(j); send(transforms, 4, e.offset + j, 1); } }
    else {
      M.set(m.instanceMatrix.array.subarray(0, m.count * 16), e.offset * 16);
      for (let j = 0; j < m.count; j++) one(j);
    }
    e.version = m.instanceMatrix.version; e.tint = m.instanceColor?.version; e.count = m.count;
    return !!few;
  }
  // Keep one span per touched row until the GPU consumes it, even if
  // a shadow pass or another source writes to that row before the draw.
  function send(table, per, from, count) {
    const w = table.image.width, y0 = Math.floor(from * per / w), y1 = Math.ceil((from + count) * per / w);
    if (!count) return;
    table.needsUpdate = true;
    if (table.whole || (y1 - y0) * 3 > table.image.height * 2) { table.whole = true; table.clearUpdateRanges?.(); return; }
    const rows = table.pendingRows ||= [];
    if (!table.updateRanges.length) rows.length = 0;
    for (let y = y0; y < y1; y++) {
      const start = Math.max(from * per, y * w) * 4;
      const end = Math.min((from + count) * per, (y + 1) * w) * 4;
      const span = rows[y];
      if (span) {
        const stop = Math.max(end, span.start + span.count);
        span.start = Math.min(start, span.start);
        span.count = stop - span.start;
      } else {
        table.addUpdateRange(start, end - start);
        rows[y] = table.updateRanges[table.updateRanges.length - 1];
      }
    }
  }
  // The box of instance i into askBox. b: middle and half size of the box of its model. Asked a thousand times a frame while walking.
  function boxOf(i, b, M) {
    const o = i * 16, A = Math.abs, x = b[0], y = b[1], z = b[2], hx = b[3], hy = b[4], hz = b[5];
    const a0 = M[o], a1 = M[o + 1], a2 = M[o + 2], b0 = M[o + 4], b1 = M[o + 5], b2 = M[o + 6], c0 = M[o + 8], c1 = M[o + 9], c2 = M[o + 10];
    const mx = a0 * x + b0 * y + c0 * z + M[o + 12], my = a1 * x + b1 * y + c1 * z + M[o + 13], mz = a2 * x + b2 * y + c2 * z + M[o + 14];
    const ux = A(a0) * hx + A(b0) * hy + A(c0) * hz + ROUND, uy = A(a1) * hx + A(b1) * hy + A(c1) * hz + ROUND, uz = A(a2) * hx + A(b2) * hy + A(c2) * hz + ROUND;
    askBox[0] = mx - ux; askBox[1] = my - uy; askBox[2] = mz - uz; askBox[4] = mx + ux; askBox[5] = my + uy; askBox[6] = mz + uz;
  }
  const known = (mark, i) => (mark === 0 || mark === stand) && (i + turn & AGAIN) > 0;
  // Is instance i behind the houses? Stairs and halls below the street can run under a house, as in src/horizon.js.
  function hidden(skyline, i, b, M, Y) {
    if (known(behind[i], i)) return behind[i] > 0;
    boxOf(i, b, M);
    const out = askBox[5] > Y - 4 && skyline.run(askBox, 0);
    behind[i] = out ? stand : 0;
    return out;
  }
  // May the eight from i on be left out together?
  function none(skyline, i, b, M, Y) {
    const g = i >> PACK, o = g * 8, B = packs;
    if (!packMade[g]) {
      packMade[g] = 1; packBehind[g] = 0;
      for (let c = 0; c < 3; c++) { B[o + c] = Infinity; B[o + 4 + c] = -Infinity; }
      for (let j = i; j < i + EIGHT; j++) if (bounds[j * 4 + 3] >= 0) {
        boxOf(j, b, M);
        for (let c = 0; c < 3; c++) { if (askBox[c] < B[o + c]) B[o + c] = askBox[c]; if (askBox[c + 4] > B[o + 4 + c]) B[o + 4 + c] = askBox[c + 4]; }
      }
    }
    if (B[o] > B[o + 4]) return true;
    for (let k = 0; k < 24; k += 4) if (P[k] * B[P[k] > 0 ? o + 4 : o] + P[k + 1] * B[P[k + 1] > 0 ? o + 5 : o + 1] + P[k + 2] * B[P[k + 2] > 0 ? o + 6 : o + 2] + P[k + 3] < 0) return true;
    if (!skyline) return false;
    if (known(packBehind[g], g)) return packBehind[g] > 0;
    const out = B[o + 5] > Y - 4 && skyline.run(B, o);
    packBehind[g] = out ? stand : 0;
    return out;
  }
  const inPlace = m => { for (let k = 0; k < 16; k++) if (m[k] !== (k % 5 ? 0 : 1)) return false; return true; };
  // A shadow uses the light for visibility and its target for range.
  // Turning the head or zooming must not select a different silhouette.
  function list(camera, eye, renderer, shade = false) {
    if (own) follow();
    // Tunnel entrances can still hide an instance after placement. An unchanged source is not copied or uploaded again.
    for (const e of active) {
      const c = e.tint !== e.mesh.instanceColor?.version;
      if (e.version === e.mesh.instanceMatrix.version && !c) continue;
      if (update(e, !c)) continue;
      send(transforms, 4, e.offset, e.count);
      if (c && colors) send(colors, 1, e.offset, e.count);
    }
    const planes = frustum.setFromProjectionMatrix(local.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(batch.matrixWorld), camera.coordinateSystem, camera.reversedDepth).planes;
    for (let k = 0; k < 6; k++) { const { normal: q, constant } = planes[k]; P[k * 4] = q.x; P[k * 4 + 1] = q.y; P[k * 4 + 2] = q.z; P[k * 4 + 3] = constant; }
    // Eye in the page's own space. Zooming in brings everything closer; a flat map view shows the standard version.
    const rich = detailed(scene) && !shade, target = shade && suns.get(scene)?.target;
    const flat = shade ? !target : eye.isOrthographicCamera;
    const zoom = flat || shade ? 1 : Math.min(1, 1.7320508 / eye.projectionMatrix.elements[5]) ** 2;
    const at = sphere.center.setFromMatrixPosition((target || eye).matrixWorld).applyMatrix4(local.copy(batch.matrixWorld).invert());
    const X = at.x, Y = at.y, Z = at.z, ids = indirect.image.data, starts = batch._multiDrawStarts, counts = batch._multiDrawCounts, M = transforms.image.data;
    const walls = out && !shade && !flat && camera === eye && culls();
    // renderer.occluded is there only while the skyline has been made for this very camera (src/shell-pool.js).
    const skyline = !shade && !flat && camera === eye && renderer?.occluded && camera.userData.main && culls() && globalThis.__koopViewCull.skyline !== false && inPlace(batch.matrixWorld.elements) && globalThis.__koopHorizon;
    const group = !flat && culls();
    if (skyline) {
      turn = turn + 1 & AGAIN;
      if (X !== eyeX || Y !== eyeY || Z !== eyeZ || houses !== skyline.walls) { eyeX = X; eyeY = Y; eyeZ = Z; houses = skyline.walls; if (++stand > 65535) { stand = 1; behind.fill(0); packBehind.fill(0); } }
    }
    let n = 0, changed = false;
    for (const e of active) if (!own || e.mesh.visible && e.mesh.parent) {
      const [hi, std, far] = e.range, onWall = walls && e.mesh.userData.onWall, box = e.mid ||= middle(e.box);
      for (let i = e.offset, end = i + e.count; i < end; i++) {
        if (group && !(i & EIGHT - 1) && i + EIGHT <= end && none(skyline, i, box, M, Y)) { i += EIGHT - 1; continue; }
        const x = bounds[i * 4], y = bounds[i * 4 + 1], z = bounds[i * 4 + 2], r = bounds[i * 4 + 3];
        if (r < 0) continue;
        let k = 0;
        while (k < 24 && P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] >= -r) k += 4;
        if (k < 24) continue;
        if (onWall) {
          const u = x - X, w = z - Z, p = u * out[i * 2] + w * out[i * 2 + 1];
          if (p > BEHIND && p * p > .4 * (u * u + w * w) && Y - y < 2 * p) continue;
        }
        let use = shade && flat ? far || std : std;
        if (!flat) {
          const d = ((x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2) * zoom;
          if (d > steps[i * 3 + 2]) continue;
          if (d > steps[i * 3 + 1]) use = far || std;
          else if (rich) {
            if (e.load && !e.hi && d < steps[i * 3] * 2) ask(e);
            if (d < steps[i * 3] && hi?.count) use = hi;
          }
        }
        if (skyline && hidden(skyline, i, box, M, Y)) continue;
        if (ids[n] !== i) { ids[n] = i; changed = true; }
        const back = use.pair && mirrored[i];
        starts[n] = (use.first + (back ? use.pair : 0)) * wide;
        counts[n++] = back ? use.count - use.pair : use.pair || use.count;
      }
    }
    batch._multiDrawCount = n;
    if (changed) indirect.needsUpdate = true;
  }

  let batch;
  layout();
  batch = Object.assign(new THREE.Mesh(page, material), {
    name, isBatchedMesh: true, frustumCulled: false, visible: !!own,
    _matricesTexture: transforms, _indirectTexture: indirect, _colorsTexture: colors,
    _multiDrawStarts: new Int32Array(cap), _multiDrawCounts: new Int32Array(cap), _multiDrawCount: 0,
    raycast() {},
    onBeforeRender: (renderer, world, camera) => list(camera, camera, renderer),
    onBeforeShadow: (renderer, object, camera, light) => list(light, camera, null, true),
  });
  // Pages of attachLevels follow their mesh by themselves.
  function follow() {
    for (const e of sources) if (e.count !== e.mesh.count) { sync(); return; }
  }
  function sync() {
    active.length = total = 0;
    let place = 0;
    for (const e of sources) {
      const n = e.mesh.count;
      // Pages with one place per possible instance leave everybody else where they are.
      if (own && fixed) {
        // Moved along the table, given a new list or grown: both its places and its colours have to be sent again. (A new list
        // starts at version 0 like the old one, and colours that stayed behind painted rubbish bags with a shop board's tint.)
        const { instanceMatrix: list, instanceColor: paint } = e.mesh;
        if (e.count !== n || e.offset !== place || e.list !== list || e.paint !== paint) e.version = e.tint = -1;
        Object.assign(e, { offset: place, count: n, list, paint, drawn: true });
        place += list.count;
        if (n) { active.push(e); total += n; }
        continue;
      }
      // Never split or cut a slot. One that does not fit stays on its usual mesh.
      e.offset = total; e.count = n; e.version = -1;
      e.drawn = own || n > 0 && total + n <= cap;
      if (!e.drawn || !n) continue;
      active.push(e);
      update(e);
      total += n;
    }
    if (total && !(own && fixed)) { whole(transforms); if (colors) whole(colors); }
    return total;
  }
  parent.add(batch);
  return {
    mesh: batch, sync,
    drawn: i => !!sources[i].drawn,
    show(on) { batch.visible = on && total > 0; },
    dispose() {
      if (!alive) return;
      alive = false;
      batch.removeFromParent();
      page.dispose();
      // Only these private tables are done. Source attributes can still
      // point into page geometry when a neighbourhood is laid out again.
      for (const t of [transforms, indirect, colors]) if (t) {
        t.dispose();
        t.image.data.buffer.transfer?.(0);
      }
    },
  };
}

// Three versions for one instanced mesh whose geometry is the standard version. hi and far: a geometry, a promise of one or a
// function that returns either; hi is asked for when an instance is first close enough. Everything else about the mesh stays, so
// code that places, tints, hides or raycasts it does not change. THREE may be left out in the game.
// Multi-draw has no morph weights and no instance attributes, so a morphing mesh, or one whose shader reads instanceColor or
// instanceMatrix itself (split: true), is drawn by three instanced meshes instead.
export function attachLevels({ THREE, scene, mesh, hi, far, split }) {
  const get = async v => typeof v === 'function' ? v() : v;
  const mask = mesh.layers.mask;
  let source = null, group = null, gone = false;
  if (split || mesh.morphTexture) return splitLevels({ THREE, scene, mesh, hi, far, get });
  Promise.all([THREE || three, get(far).catch(() => null)]).then(([THREE, g]) => {
    if (gone) return;
    source = { mesh, far: g, load: hi && (() => get(hi)), get, hi: null, mask };
    group = join(THREE, scene, source);
  });
  return {
    get page() { return group?.page; },
    dispose() { gone = true; if (group) leave(group, source); mesh.layers.mask = mask; },
  };
}

// Props drawn with the very same material object, under the same parent and with the same shadow settings, share one page and so
// one draw. A mesh that joins later waits a moment on its usual mesh, so that a series of them is laid out once.
const groups = new WeakMap(), JOIN = 250;
const signature = m => [m.castShadow, m.receiveShadow, m.renderOrder, m.customDepthMaterial?.uuid, ...Object.entries(m.geometry.attributes).map(([k, a]) => k + a.itemSize)].join();
function join(THREE, scene, source) {
  const m = source.mesh, key = signature(m), parent = m.parent || scene;
  let list = groups.get(m.material); if (!list) groups.set(m.material, list = []);
  let group = list.find(g => g.key === key && g.parent === parent && g.scene === scene);
  if (group) {
    group.sources.push(source);
    group.timer ||= setTimeout(() => { group.timer = 0; if (group.sources.length) open(group); }, JOIN);
    return group;
  }
  list.push(group = { THREE, scene, parent, key, list, sources: [source], page: null, timer: 0 });
  open(group);
  return group;
}
function leave(group, source) {
  const at = group.sources.indexOf(source); if (at < 0) return;
  group.sources.splice(at, 1); source.other?.dispose();
  clearTimeout(group.timer); group.timer = 0;
  group.pending = null;
  if (group.sources.length) return open(group, true);
  group.page?.dispose(); group.page = null;
  group.list.splice(group.list.indexOf(group), 1);
}
function open(group, removed = false) {
  const sources = [...group.sources], ready = globalThis.__koopRest?.whole;
  group.pending = null;
  if (ready) {
    const pending = [];
    readSources(sources, ready, pending);
    if (pending.length) {
      // Appending keeps the previous batch. On removal it would draw a stale
      // source, so use the remaining original meshes until the copies arrive.
      if (removed && group.page) {
        group.page.dispose(); group.page = null; group.hidden = false;
        for (const e of sources) if (!e.other) e.mesh.layers.mask = e.mask;
      }
      group.pending = sources;
      Promise.all(pending).then(() => {
        if (group.pending !== sources) return;
        group.pending = null;
        install(group, sources);
      });
      return;
    }
  }
  install(group, sources);
}
function install(group, sources) {
  const { THREE, scene, parent } = group, first = sources[0].mesh;
  group.page?.dispose();
  // A new table: place everybody again, and repeat a request the old page can no longer take.
  for (const e of sources) { e.count = undefined; if (!e.hi) e.asked = 0; }
  const page = group.page = createLevelPage({ THREE, scene, parent, material: first.material, own: true, name: (first.name || 'prop') + '-levels',
    cap: sources.reduce((n, e) => n + e.mesh.instanceMatrix.count, 0), sources });
  page.mesh.castShadow = first.castShadow; page.mesh.receiveShadow = first.receiveShadow; page.mesh.renderOrder = first.renderOrder;
  if (first.customDepthMaterial) page.mesh.customDepthMaterial = first.customDepthMaterial;
  page.sync();
  // Without the extension Three.js draws a page one instance at a time. The WebGPU renderer walks the list itself (drawsLists).
  const { onBeforeRender, onBeforeShadow } = page.mesh;
  const can = renderer => {
    if (renderer?.extensions?.has('WEBGL_multi_draw') !== false || renderer.drawsLists) return Object.assign(page.mesh, { onBeforeRender, onBeforeShadow });
    page.mesh._multiDrawCount = 0; page.mesh.visible = false;
    for (const e of sources) e.other ||= splitLevels({ THREE, scene, mesh: e.mesh, hi: e.load, far: e.far, get: e.get }); // the scene is being walked: the page stays in it, unseen
  };
  page.mesh.onBeforeRender = (r, ...a) => can(r) && onBeforeRender(r, ...a);
  page.mesh.onBeforeShadow = (r, ...a) => can(r) && onBeforeShadow(r, ...a);
  const hand = () => { for (const e of sources) if (!e.other) e.mesh.layers.mask = 0; }; // the page draws it; children of the mesh are still drawn
  if (!warm(group, page, () => { group.hidden = false; page.mesh.visible = true; hand(); })) hand();
}

// A page draws its material as a batched mesh, a shader no instanced mesh has needed. Made on first sight, it held the frame
// (10 to 60 ms for each new kind of prop on a phone without background compiling, 15 kinds on a walk through Gangnam).
// Ask for it now and change over a few frames later, when the graphics process has linked it. Meanwhile the props stay on their
// usual meshes if those have drawn already, or wait unseen if they are new. A shader that has drawn before changes over at once.
// Tiers of a split mesh (traffic) often wait empty until the first vehicle: asking for their shader now leaves the link done by then.
// Traffic makes its tiers before the game is handed out (window.__game): those ask once it is.
const linked = new WeakSet(), WARM_FRAMES = 4, WARM_MS = 4000, early = [];
function ask(mesh, scene) {
  const g = globalThis.__game, r = g?.renderer;
  if (!g && typeof document !== 'undefined') {
    if (early.push([mesh, scene]) === 1) { const t = setInterval(() => { if (globalThis.__game) { clearInterval(t); for (const [m, s] of early.splice(0)) if (m.parent) ask(m, s); } }, 250); }
    return null;
  }
  if (!r?.compile || !r.properties || !g.camera || r.isWebGPURenderer) return null;
  try { r.compile(mesh, g.camera, scene); return r.properties.get(mesh.material).currentProgram; } catch { return null; }
}
function warm(group, page, go) {
  const r = globalThis.__game?.renderer, mesh = page.mesh;
  if (!r?.properties || typeof requestAnimationFrame !== 'function' || r.extensions?.has?.('WEBGL_multi_draw') === false) return false;
  const had = !!r.properties.get(mesh.material).currentProgram && !group.hidden;
  const p = ask(mesh, group.scene);
  if (!p?.program || linked.has(p)) return false;
  mesh.visible = false;
  if (!had) { group.hidden = true; for (const e of group.sources) if (!e.other) e.mesh.layers.mask = 0; }
  const t0 = performance.now(); let n = 0;
  const poll = () => {
    if (group.page !== page) return;
    const ready = globalThis.__game?.zeroHitch?.programReady;
    if (performance.now() - t0 < WARM_MS && (++n < WARM_FRAMES || (ready ? !ready(p) : p.isReady?.() === false))) return void requestAnimationFrame(poll);
    linked.add(p); go();
  };
  requestAnimationFrame(poll);
  return true;
}

// Split props can leave in any order. Chaining one scene callback per
// mesh kept every earlier mesh alive behind the last one, even after
// disposal. Keep consecutive registrations together without moving
// anyone across another system's onBeforeRender hook.
const splitPasses = new WeakMap();
function splitPass(scene) {
  const before = scene.onBeforeRender;
  let pass = splitPasses.get(before);
  if (pass?.scene === scene) return pass;
  const rows = new Set();
  function draw(renderer, world, camera) {
    before.apply(this, arguments);
    for (const row of rows) row(renderer, camera);
  }
  pass = { scene, before, draw, rows };
  scene.onBeforeRender = draw;
  splitPasses.set(draw, pass);
  return pass;
}
function splitLevels({ THREE: given, scene, mesh, hi, far, get }) {
  let dispose = null, gone = false;
  Promise.resolve(given || three).then(THREE => { if (!gone) dispose = splitMesh({ THREE, scene, mesh, hi, far, get }); });
  return { dispose() { gone = true; dispose?.(); dispose = null; } };
}
const MANY = 12; // fewer are not worth the test
function splitMesh({ THREE, scene, mesh, hi, far, get }) {
  const mask = mesh.layers.mask, cap = mesh.instanceMatrix.count, tiers = [], from = new THREE.Vector3(1e9, 0, 0), eye = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), c = new THREE.Color(), s = new THREE.Sphere(), morphs = !!mesh.morphTexture, weights = { morphTargetInfluences: [...mesh.morphTargetInfluences || [0]] };
  let gone = false, seen = [], asked = false, fresh = false;
  // Turning the camera reorders split tiers. It must not invalidate the
  // whole street's saved shadow, or make a shelter disappear on zoom.
  // Both kinds have a solid low-detail model and a fixed source table.
  const fixed = mesh.castShadow && (mesh.name === 'bus-stops' || mesh.name === 'speed-signs');
  let shade, version;
  function castFromSource(camera) {
    const far = tiers[FAR];
    if (!far) return;
    if (!shade) {
      shade = new THREE.InstancedMesh(far.geometry, mesh.material, 0);
      shade.name = mesh.name + '-shadow';
      shade.layers.set(29);
      shade.castShadow = true;
      shade.raycast = () => {};
      shade.onBeforeShadow = far.onBeforeShadow;
      shade.onAfterShadow = far.onAfterShadow;
      for (const m of tiers) if (m) m.castShadow = false;
      mesh.add(shade);
    }
    const layers = suns.get(scene).shadow?.camera.layers;
    if (layers?.mask === 1 && camera.layers.mask === 1) layers.enable(29);
    const source = mesh.instanceMatrix;
    if (version !== source.version || shade.count !== mesh.count || shade.instanceMatrix !== source) {
      shade.instanceMatrix = source;
      shade.count = mesh.count;
      shade.boundingSphere = null;
      version = source.version;
    }
  }
  // Few props but many triangles, all round the camera: each picture draws those in view, which stand first in the tables. Some round
  // the edge of the view count as well, and whoever is about to come in is looked for before every picture. Shadows, reflections
  // and other renderers draw the whole table.
  const planes = new Float64Array(16), told = new Float64Array(20), here = new Float64Array(20);
  const sign = (camera, to) => { to.set(camera.matrixWorldInverse.elements); const e = camera.projectionMatrix.elements; to[16] = e[0]; to[17] = e[5]; to[18] = e[8]; to[19] = e[9]; return to; };
  const swap = (a, w, i, j) => { for (let k = 0, x = i * w, y = j * w; k < w; k++, x++, y++) { const v = a[x]; a[x] = a[y]; a[y] = v; } };
  const shows = (at, i, edge, turn) => {
    const x = at[i], y = at[i + 1], z = at[i + 2], r = at[i + 3] * 1.2 + edge + (turn && turn * Math.hypot(x - eye.x, y - eye.y, z - eye.z));
    for (let p = 0; p < 16; p += 4) if (planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] < -r) return false;
    return true;
  };
  // A tier reserves space for the entire source. Publish only its live
  // rows, including the ones outside the picture that can cast shadows.
  // A second turn before the draw must keep earlier swaps pending.
  function publish(m, from = 0, end = m.count) {
    for (const a of [m.instanceMatrix, m.instanceColor]) if (a) {
      const w = a.itemSize;
      let start = from * w, stop = end * w;
      if (from || end < m.count) for (const r of a.updateRanges) {
        start = Math.min(start, r.start);
        stop = Math.max(stop, r.start + r.count);
      }
      a.clearUpdateRanges();
      if (stop > start) { a.addUpdateRange(start, stop - start); a.needsUpdate = true; }
    }
    if (morphs) m.morphTexture.needsUpdate = true;
  }
  function crop(camera) {
    const all = fresh; fresh = false;
    sidePlanes(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, tiers[STD].matrixWorld.elements, planes); sign(camera, told);
    for (const m of tiers) if (m?.count) {
      let miss = all;
      for (let i = m.cut; i < m.count && !miss; i++) miss = shows(m.balls, i * 4, .5, 0);
      if (!miss && ++m.age > 40) { // many have left the view: again
        let n = 0; m.age = 0;
        for (let i = 0; i < m.cut; i++) if (shows(m.balls, i * 4, 1, .3)) n++;
        miss = n < m.cut * .7;
      }
      if (!miss) continue;
      let n = 0, from = m.count, end = 0;
      for (let i = 0; i < m.count; i++) if (shows(m.balls, i * 4, 1, .3)) {
        if (i !== n) {
          swap(m.balls, 4, i, n); swap(m.instanceMatrix.array, 16, i, n);
          if (m.instanceColor) swap(m.instanceColor.array, 3, i, n);
          if (morphs) swap(m.morphTexture.image.data, m.morphTexture.image.width, i, n);
          from = Math.min(from, n); end = i + 1;
        }
        n++;
      }
      m.cut = n; m.age = 0;
      if (end) publish(m, from, end);
    }
  }
  // Of a pair every instance draws its own half here too (tier, tier + BACK): the other one, pushed back behind the wall, would
  // come out of the far side of a sharp street corner.
  const BACK = 3, half = (g, from, n) => { const h = new THREE.BufferGeometry(); h.attributes = g.attributes; h.index = g.index; h.setDrawRange(from, n); return h; };
  const tier = (level, g) => {
    if (gone || !g) return;
    const pair = g.userData.pair;
    if (!pair) return add(level, level, g);
    add(level, level, half(g, 0, pair)); add(level, level + BACK, half(g, pair, elements(g) - pair));
  };
  const add = (level, slot, g) => {
    const m = tiers[slot] = new THREE.InstancedMesh(g, mesh.material, cap);
    if (morphs) m.setMorphAt(0, weights);
    // Panes at the end of the index list (userData.solid) cast no shadow.
    if (g.userData.solid) { m.onBeforeShadow = () => g.setDrawRange(0, g.userData.solid); m.onAfterShadow = () => g.setDrawRange(0, Infinity); }
    if (mesh.instanceColor) m.setColorAt(0, c);
    m.name = (mesh.name || 'prop') + ['-hi', '-std', '-far'][level] + (slot === level ? '' : '-back'); m.count = 0; m.boundingSphere = new THREE.Sphere(); m.raycast = () => {};
    m.castShadow = !shade && mesh.castShadow; m.receiveShadow = mesh.receiveShadow;
    m.renderOrder = mesh.renderOrder;
    m.balls = new Float32Array(cap * 4); m.cut = m.age = 0;
    let whole = -1;
    m.onBeforeRender = (r, world, camera) => {
      if (!r?.isWebGLRenderer || !m.cropped || camera !== globalThis.__game?.camera) return;
      sign(camera, here);
      for (let i = 0; i < 20; i++) if (here[i] !== told[i]) return;
      whole = m.count; m.count = m.cut;
    };
    m.onAfterRender = () => { if (whole >= 0) { m.count = whole; whole = -1; } };
    (mesh.parent || scene).add(m); seen = []; ask(m, scene);
    if (level === STD) mesh.layers.mask = 0;
  };
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
  get(far).catch(() => null).then(g => { tier(STD, mesh.geometry); tier(FAR, g); });
  const pass = splitPass(scene);
  function look(r, camera) {
    if (gone || !tiers[STD]) return;
    choose(camera);
    const on = r?.isWebGLRenderer && camera === globalThis.__game?.camera && mesh.parent && mesh.visible && mesh.count >= MANY && culls();
    for (const m of tiers) if (m) m.cropped = on;
    if (on) crop(camera);
  }
  pass.rows.add(look);
  function choose(camera) {
    for (const m of tiers) if (m) m.visible = !!mesh.parent && mesh.visible && m.count > 0;
    // Reflection captures (skyline-light.js) see the main view's levels. Binning
    // for their camera, then again for the main one, redid every module twice a frame.
    if (!mesh.parent || !camera.isPerspectiveCamera || globalThis.__koopCapture) return;
    const rich = detailed(scene), zoom = Math.min(1, 1.7320508 / camera.projectionMatrix.elements[5]) ** 2;
    if (fixed && rich) castFromSource(camera);
    const near = Math.round(zoom * 10), made = mesh.instanceMatrix.version, tint = mesh.instanceColor?.version, morph = mesh.morphTexture?.version;
    eye.setFromMatrixPosition(camera.matrixWorld);
    if (seen[0] === mesh.count && seen[1] === made && seen[2] === tint && seen[3] === morph && seen[4] === rich && seen[5] === near && eye.distanceToSquared(from) < 2) return;
    seen = [mesh.count, made, tint, morph, rich, near]; from.copy(eye); fresh = true;
    for (const m of tiers) if (m) { m.count = 0; m.boundingSphere.makeEmpty(); }
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m4);
      s.copy(mesh.geometry.boundingSphere).applyMatrix4(m4);
      const R = reach(s.radius * 2), d = s.center.distanceToSquared(eye) * zoom;
      if (d > R.end ** 2) continue;
      if (rich && hi && !asked && d < R.hi ** 2 * 2) { asked = true; get(hi).then(g => tier(HI, g)).catch(() => {}); }
      const k = d > R.far ** 2 && tiers[FAR] ? FAR : rich && d < R.hi ** 2 && tiers[HI] ? HI : STD;
      const m = tiers[k + BACK] && m4.determinant() < 0 ? tiers[k + BACK] : tiers[k], n = m.count++;
      m.setMatrixAt(n, m4); m.boundingSphere.union(s);
      s.center.toArray(m.balls, n * 4); m.balls[n * 4 + 3] = s.radius;
      if (mesh.instanceColor) { mesh.getColorAt(i, c); m.setColorAt(n, c); }
      if (morphs) { mesh.getMorphAt(i, weights); m.setMorphAt(n, weights); }
    }
    for (const m of tiers) if (m) {
      m.visible = mesh.visible && m.count > 0;
      publish(m);
    }
  }
  return () => {
    gone = true; mesh.layers.mask = mask;
    pass.rows.delete(look);
    if (!pass.rows.size && scene.onBeforeRender === pass.draw) scene.onBeforeRender = pass.before;
    if (shade) { shade.removeFromParent(); shade.dispose(); }
    for (const m of tiers) if (m) { m.removeFromParent(); m.dispose(); }
  };
}

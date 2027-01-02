// The far cars in one draw. Every kind of vehicle (src/traffic/index.js, "traffic-<kind>-far") was an instanced draw of its own,
// most of them for one to six cars: 11 of the 170 draws at Gangnam. All kinds share one shader and differ in their shape and in a
// few numbers (axles, lamps, cabin). Here their shapes lie in one buffer and a multi-draw gives each car its own piece of it, the
// car's values come from a small texture under the names the shader already uses, and the numbers of its kind from a second one.
//
// The instanced meshes stay the owners of all data: the traffic code fills them as before and they are only hidden from cameras.
// The shader text is the one their own material produces, so later changes there arrive by themselves. Without WEBGL_multi_draw,
// on the WebGPU page, or when the driver refuses the shader, they go on drawing by themselves.
// Cars outside the picture, and for the player's own camera those behind the houses (src/horizon.js), keep their place in the list
// with nothing to draw. A/B: __koopViewCull.more = false.
// A car that stands small in the picture draws a simple outline of the same shape (outline below) out of the same buffer: the same paint,
// glass, wheels and lamps, half the triangles under 12 pixels high and a third under 6 (STEPS). A/B: __koopCars.tiny = false.
// A/B: __koopCars.enabled = false.
import { probe } from './block-watch.js';
import { sidePlanes } from '../props-ext/view-cull.js';
const FAR = /^traffic-.+-far$/;
// Numbers made here and read to the end leave memory at once (src/spent.js), not at the browser's next big clean up.
const spent = a => { const b = a?.buffer; if (b instanceof ArrayBuffer && b.byteLength) b.transfer?.(0); };
// A vehicle shape waits as small whole numbers and unfolds at every look at .array, into floats that then wait for that clean up
// (src/fleet/packed-shape.js). Here it unfolds into an array of our own, which done() empties once it is read.
const floats = a => { const array = a?.fresh?.(); return array ? { array, count: a.count, itemSize: a.itemSize, mine: true } : a; };
const done = a => { if (a?.mine) spent(a.array); };
// Affine transforms end in 1. Store the kind in its place and restore
// that component before any vertex code uses the matrix.
const SPAN = 7, WIDE = 64; // matrix and kind, colour and signal, lamp light, street sides
const INSTANCED = { aSig: ['float', 4, '.w'], aPool: ['vec4', 5, ''], aStreet: ['vec4', 6, ''] };
// Numbers of a kind: name, type, length of the list, first place in the table.
const KIND = [['uA', 'float', 5, 0], ['uW', 'vec3', 0, 5], ['uZ', 'float', 0, 8], ['uLens', 'vec4', 2, 12], ['uCab', 'float', 6, 20]];
export const KIND_WIDE = 7;
const car = at => `texelFetch(tCars,ivec2(gl_DrawID%${WIDE}*${SPAN}+${at},gl_DrawID/${WIDE}),0)`;
const flat = v => typeof v === 'number' ? [v] : v?.isVector4 ? [v.x, v.y, v.z, v.w] : v?.isVector3 ? [v.x, v.y, v.z] : Array.isArray(v) || ArrayBuffer.isView(v) ? [...v].flatMap(flat) : v?.toArray ? v.toArray() : [];
export function kindNumbers(uniforms) {
  const out = new Float32Array(KIND_WIDE * 4);
  for (const [name, type, n, at] of KIND) { const v = flat(uniforms[name]?.value ?? 0); out.set(v.slice(0, (n || 1) * (type === 'float' ? 1 : +type[3])), at); }
  return out;
}
// The kind's numbers stop being uniforms: plain variables, filled at the start of main() in the stage that uses them.
// They are declared at the top, since the original line may stand inside an #ifdef.
function loadKind(text, kind) {
  let read = '', decl = '';
  const used = new Set(), mine = new Map(KIND.map(k => [k[0], k]));
  text = text.replace(/\buniform\s+(float|vec[234])\s+([^;]+);/g, (all, type, list) => {
    const rest = [], moved = [];
    for (const d of list.split(',')) (mine.has(/\w+/.exec(d)[0]) ? moved : rest).push(d.trim());
    if (!moved.length) return all;
    for (const d of moved) if (!used.has(/\w+/.exec(d)[0])) { used.add(/\w+/.exec(d)[0]); decl += `${type} ${d};\n`; }
    return rest.length ? `uniform ${type} ${rest.join(',')};` : '';
  });
  for (const name of used) {
    const [, type, n, at] = mine.get(name), size = type === 'float' ? 1 : +type[3];
    for (let i = 0; i < (n || 1); i++) {
      const from = at + i * size, v = `carKind[${from >> 2}]`;
      read += `${name}${n ? `[${i}]` : ''}=${size === 4 ? v : v + '.' + 'xyzw'.slice(from & 3, (from & 3) + size)};\n`;
    }
  }
  // uW starts in the second number of its texel, so it fits.
  return [decl + text, read && `vec4 carKind[${KIND_WIDE}];for(int i=0;i<${KIND_WIDE};i++)carKind[i]=texelFetch(tCarKinds,ivec2(i,int(${kind}+.5)),0);\n${read}`];
}
// The outline: corners within a cell (m) of the same finish become one of them, triangles that fall flat go, lamps stay whole. Only
// triangles are made, out of the corners the shape already has.
// Pixels high below which a step is drawn, and its cell: about one and a half pixels at that size, so nothing the eye could see goes.
const STEPS = [[6, .4], [12, .2], [18, .13]];
export function outline(position, color, coat, index, cell = STEPS[0][1]) {
  const held = new Map(), to = new Uint32Array(position.count), out = [], had = new Set();
  // Every corner's numbers once, since a packed list unfolds at each look at .array (src/fleet/packed-shape.js).
  const read = a => { const v = a.array, w = a.itemSize; return v instanceof Float32Array ? (i, c) => v[i * w + c] : (i, c) => a.getComponent(i, c); };
  const P = read(position), C = color && read(color), K = coat?.array, kind = i => K ? K[i * 4] : 0, lamp = i => kind(i) >= 3 && kind(i) <= 6;
  for (let i = 0; i < to.length; i++) {
    const at = c => Math.round(P(i, c) / cell), k = kind(i);
    const key = `${at(0)},${at(1)},${at(2)},${k === 1 || k === 2 ? k : 0},${!!C && C(i, 2) < 0}`;
    to[i] = held.get(key) ?? (held.set(key, i), i);
  }
  for (let i = 0; i < index.length; i += 3) {
    let t = [index[i], index[i + 1], index[i + 2]];
    if (!t.every(lamp)) t = t.map(v => to[v]);
    if (t[0] === t[1] || t[1] === t[2] || t[2] === t[0]) continue;
    const key = [...t].sort((a, b) => a - b).join();
    if (!had.has(key)) { had.add(key); out.push(...t); }
  }
  spent(to);
  return out;
}
export function pullCars(sh) {
  let v = sh.vertexShader, decl = '', read = '';
  for (const [name, [type, at, part]] of Object.entries(INSTANCED)) {
    const line = new RegExp(`attribute\\s+${type}\\s+${name}\\s*;`);
    if (!line.test(v)) continue;
    v = v.replace(line, ''); decl += `${type} ${name};\n`; read += `${name}=${car(at)}${part};\n`;
  }
  const [vt, vk] = loadKind(v, 'vCarKind'), [ft, fk] = loadKind(sh.fragmentShader, 'vCarKind');
  const start = (text, body) => text.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/, m => m + '\n' + body);
  // Three defines USE_BATCHING for a multi-draw. From here on the program is the instanced one.
  sh.vertexShader = `#undef USE_BATCHING
#define USE_INSTANCING
#define USE_INSTANCING_COLOR
uniform highp sampler2D tCars,tCarKinds;
flat varying float vCarKind;
mat4 instanceMatrix;
vec3 instanceColor;
${decl}` + start(vt, `instanceMatrix=mat4(${car(0)},${car(1)},${car(2)},${car(3)});
instanceColor=${car(4)}.rgb;
vCarKind=instanceMatrix[3].w;
instanceMatrix[3].w=1.;
${read}${vk}`);
  sh.fragmentShader = 'uniform highp sampler2D tCarKinds;\nflat varying float vCarKind;\n' + start(ft, fk);
}

export function createCarDraw({ THREE, scene, renderer }) {
  const props = renderer.properties;
  if (!props?.get || !renderer.extensions?.has?.('WEBGL_multi_draw')) return null;
  let enabled = true, tiny = true, dead = false, page = null, job = null, root = null, failed = false, next = 0;
  const masks = new WeakMap(); // the layers a kind had before
  const seen = new Set(); // kinds that have been on the road: a mixer lorry nobody met takes no memory
  const texture = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, 1023, 1015); t.needsUpdate = true; return t; };
  // Once per shape: looking at .array unfolds the packed numbers (src/fleet/packed-shape.js), and this runs twice a second
  const shapes = new WeakMap(), shape = g => shapes.get(g) || (shapes.set(g, layout(g)), shapes.get(g));
  // A packed shape always unfolds to floats: asking for its array would unfold all of it for the name alone.
  const type = a => a.fresh ? Float32Array : globalThis.__koopRest?.type(a) ?? a.array.constructor;
  const layout = g => ['position', 'normal', 'color', 'aCoat'].map(k => { const a = g.attributes[k]; return a ? k + a.itemSize + type(a).name + a.normalized : ''; }).join();
  // Kinds that share a shader and the layout of their shapes. The largest such group is drawn together (all cars and lorries); city
  // buses and two-wheelers, each with a shader of their own, stay as they are.
  function family() {
    const by = new Map();
    root.traverse(o => {
      if (!o.isInstancedMesh || !FAR.test(o.name) || !o.geometry.index || o.castShadow || o.material.transparent) return;
      const m = o.material, key = m.customProgramCacheKey() + JSON.stringify(m.defines) + shape(o.geometry);
      by.get(key)?.push(o) || by.set(key, [o]);
    });
    return [...by.values()].sort((a, b) => b.length - a.length)[0] || [];
  }
  // A car may still draw from a buffer whose CPU copy has gone to disk.
  // Wait for that copy, leaving the original draw live. After a slow frame
  // even the same shape may have rested again (lib/geometry-rest.js).
  function* numbers(g) {
    const rest = globalThis.__koopRest, reads = [];
    if (!rest) return;
    // If one file was late, earlier arrays may need another read. A broken
    // cache must not keep the draw job in a loop. Fall back to the sources.
    for (let attempt = 0; !rest.whole(g, reads); attempt++) {
      if (attempt === 2) throw new Error('car shape unavailable');
      yield Promise.all(reads);
      reads.length = 0;
    }
  }
  function* build(meshes) {
    const nv = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0), small = [];
    for (const { geometry } of meshes) {
      const { position, color, aCoat } = geometry.attributes, own = [], P = floats(position), C = floats(color);
      for (const [, cell] of STEPS) {
        yield* numbers(geometry);
        own.push(outline(P, C, aCoat, geometry.index.array, cell));
        yield;
      }
      done(P); done(C);
      small.push(own);
    }
    const ni = meshes.reduce((n, m, j) => n + m.geometry.index.count + small[j].reduce((k, t) => k + t.length, 0), 0);
    const g = new THREE.BufferGeometry(), index = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), pieces = [];
    const names = ['position', 'normal', 'color', 'aCoat'].filter(k => meshes[0].geometry.attributes[k]);
    const out = Object.fromEntries(names.map(k => {
      const a = meshes[0].geometry.attributes[k], Type = type(a);
      return [k, k === 'normal' && Type === Float32Array ? new THREE.BufferAttribute(new Int16Array(nv * 4), 4, true) : new THREE.BufferAttribute(new Type(nv * a.itemSize), a.itemSize, a.normalized)];
    }));
    const kinds = new Float32Array(meshes.length * KIND_WIDE * 4);
    let v = 0, at = 0;
    for (const [j, m] of meshes.entries()) {
      yield* numbers(m.geometry);
      const a = m.geometry.attributes, idx = m.geometry.index.array, n = a.position.count;
      const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], P = a.position;
      for (const k of names) {
        const from = floats(a[k]), src = from.array, dst = out[k].array; // unfolded once: src/fleet/packed-shape.js
        if (dst instanceof Int16Array && src instanceof Float32Array) for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) dst[(v + i) * 4 + c] = Math.round(Math.max(-1, Math.min(1, src[i * 3 + c])) * 32767);
        else dst.set(src, v * a[k].itemSize);
        if (k === 'position') for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const q = src instanceof Float32Array ? src[i * P.itemSize + c] : P.getComponent(i, c); if (q < b[c]) b[c] = q; if (q > b[c + 3]) b[c + 3] = q; }
        done(from);
      }
      for (let i = 0; i < idx.length; i++) index[at + i] = idx[i] + v;
      const piece = [at * index.BYTES_PER_ELEMENT, idx.length, b]; at += idx.length;
      for (const t of small[j]) { for (let i = 0; i < t.length; i++) index[at + i] = t[i] + v; piece.push(at * index.BYTES_PER_ELEMENT, t.length); at += t.length; } // the outlines follow the shape
      pieces.push(piece); v += n;
      kinds.set(kindNumbers(probe(m.material, renderer).uniforms), j * KIND_WIDE * 4);
      yield;
    }
    for (const k of names) g.setAttribute(k, out[k]);
    g.setIndex(new THREE.BufferAttribute(index, 1));
    // Nobody reads the joined numbers again: lib/geometry-rest.js empties them once the card and the disk have them (src/spent.js giveUp).
    for (const a of [...Object.values(g.attributes), g.index]) if ('_a' in a) a._own = a._a;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const cap = meshes.reduce((n, m) => n + m.instanceMatrix.count, 0), lines = Math.ceil(cap / WIDE), line = WIDE * SPAN * 4;
    const data = new Float32Array(lines * line), rows = texture(data, WIDE * SPAN, lines), table = texture(kinds, KIND_WIDE, meshes.length);
    const own = meshes[0].material, mat = own.clone(), change = own.onBeforeCompile, key = own.customProgramCacheKey() + ' cars';
    mat.name = 'far cars'; mat.defines = { ...own.defines };
    mat.onBeforeCompile = (sh, r) => { change.call(own, sh, r); sh.uniforms.tCars = { value: rows }; sh.uniforms.tCarKinds = { value: table }; pullCars(sh); };
    mat.customProgramCacheKey = () => key;
    const mesh = Object.assign(new THREE.Mesh(g, mat), {
      name: 'traffic-cars-far', isBatchedMesh: true, frustumCulled: false, receiveShadow: meshes[0].receiveShadow,
      _matricesTexture: rows, _indirectTexture: rows, _colorsTexture: null,
      _multiDrawStarts: new Int32Array(cap), _multiDrawCounts: new Int32Array(cap), _multiDrawCount: 0, raycast() {},
    });
    const p = { mesh, meshes, pieces, rows, table, data, cap, line, seen: '', live: false };
    mesh.onBeforeRender = (r, world, camera) => { list(p); if (camera) crop(p, r, camera); };
    renderer.compile(mesh, globalThis.__game?.camera || new THREE.PerspectiveCamera(), scene);
    const t0 = performance.now(), game = globalThis.__game;
    const ready = game?.renderer === renderer && game.zeroHitch?.programReady;
    for (;;) {
      const q = props.get(mat).currentProgram;
      if (!q?.isReady || (ready ? ready(q) : q.isReady()) || performance.now() - t0 > 20000) break;
      yield true;
    }
    const q = props.get(mat).currentProgram, gl = renderer.getContext();
    const linked = q?.program && ((game?.renderer === renderer ? game.zeroHitch?.linkStatus?.(q.program) : undefined)
      ?? gl.getProgramParameter(q.program, gl.LINK_STATUS));
    if (!q?.program || !linked && !gl.isContextLost()) { free(p); throw new Error('the driver refused the shader'); }
    return p;
  }
  const shown = m => m.visible && m.parent ? Math.min(m.count, m.instanceMatrix.count) : 0;
  // Copies the cars on show, once for each change (several cameras may ask within one frame).
  function list(p) {
    const { mesh, meshes, pieces, data } = p;
    if (!p.live) { mesh._multiDrawCount = 0; return; }
    let n = 0, key = '';
    for (const [j, m] of meshes.entries()) {
      const c = shown(m); if (!c) continue;
      const a = m.geometry.attributes;
      n += c; key += `${j}:${c}:${m.instanceMatrix.version},${m.instanceColor?.version},${a.aSig.version},${a.aPool?.version},${a.aStreet?.version};`;
    }
    mesh._multiDrawCount = n;
    if (!n || key === p.seen) return;
    p.seen = key;
    let i = 0;
    for (const [j, m] of meshes.entries()) {
      const c = shown(m); if (!c) continue;
      const M = m.instanceMatrix.array, C = m.instanceColor?.array, { aSig, aPool, aStreet } = m.geometry.attributes, S = aSig.array, P = aPool?.array, T = aStreet?.array;
      for (let e = 0; e < c; e++, i++) {
        const o = i * SPAN * 4;
        for (let k = 0; k < 15; k++) data[o + k] = M[e * 16 + k];
        data[o + 15] = j;
        for (let k = 0; k < 3; k++) data[o + 16 + k] = C ? C[e * 3 + k] : 1;
        data[o + 19] = S[e];
        for (let k = 0; k < 4; k++) { data[o + 20 + k] = P ? P[e * 4 + k] : k === 3 ? 1 : 0; data[o + 24 + k] = T ? T[e * 4 + k] : k === 3 ? 1 : 0; }
        mesh._multiDrawStarts[i] = pieces[j][0]; mesh._multiDrawCounts[i] = pieces[j][1];
      }
    }
    p.rows.clearUpdateRanges?.();
    // gl_DrawID only addresses the first n cars. Keep one upload per
    // texture row, stopping after the last car even on a short row.
    if (p.rows.addUpdateRange) for (let y = 0; y * WIDE < n; y++) {
      p.rows.addUpdateRange(y * p.line, Math.min(WIDE, n - y * WIDE) * SPAN * 4);
    }
    p.rows.needsUpdate = true;
  }
  // Metres round a car that count as car: wheels, lamps and lean belong to its shader.
  const ROUND = .5, P = new Float64Array(16), box = new Float64Array(8);
  function crop({ mesh, pieces, data }, r, camera) {
    const counts = mesh._multiDrawCounts, starts = mesh._multiDrawStarts, eye = camera.matrixWorld.elements;
    // half the picture's height in pixels times the lens, the distance at which a metre is one pixel high
    const far = tiny && camera.isPerspectiveCamera ? camera.projectionMatrix.elements[5] * (r?.domElement?.height || 1080) / 2 : Infinity;
    const n = mesh._multiDrawCount, cull = globalThis.__koopViewCull, W = mesh.matrixWorld.elements;
    const on = cull.enabled && cull.more;
    if (on) sidePlanes(camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, W, P);
    const skyline = on && r?.occluded && camera.userData.main && cull.skyline !== false && W.every((v, k) => v === (k % 5 ? 0 : 1)) && globalThis.__koopHorizon;
    for (let i = 0; i < n; i++) {
      const o = i * SPAN * 4, piece = pieces[data[o + 15]], b = piece[2];
      let show = true;
      if (on) {
        for (let c = 0; c < 3; c++) {
          let mid = data[o + 12 + c], half = ROUND;
          for (let k = 0; k < 3; k++) { const v = data[o + k * 4 + c]; mid += v * (b[k] + b[k + 3]) / 2; half += Math.abs(v) * (b[k + 3] - b[k]) / 2; }
          box[c] = mid - half; box[c + 4] = mid + half;
        }
        for (let p = 0; p < 16 && show; p += 4) show = P[p] * box[P[p] > 0 ? 4 : 0] + P[p + 1] * box[P[p + 1] > 0 ? 5 : 1] + P[p + 2] * box[P[p + 2] > 0 ? 6 : 2] + P[p + 3] >= 0;
        if (show && skyline) show = !(box[5] > camera.matrixWorld.elements[13] - 4 && skyline.run(box, 0));
      }
      let at = 0;
      if (show) {
        const high = far * (b[4] - b[1]) / Math.hypot(data[o + 12] - eye[12], data[o + 14] - eye[14]); // pixels
        for (let k = 0; k < STEPS.length && !at; k++) if (high < STEPS[k][0] && piece[4 + k * 2]) at = 3 + k * 2;
      }
      starts[i] = piece[at]; counts[i] = show ? piece[at + 1] : 0;
    }
  }
  function free(p) { p.mesh.removeFromParent(); globalThis.__koopRest?.discard?.(p.mesh.geometry); p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.rows.dispose(); p.table.dispose(); }
  // The sources keep their data on the main side only while the joined draw is on.
  function show(on) {
    if (!page || page.live === on) return;
    page.live = on; page.seen = '';
    for (const m of page.meshes) { if (!masks.has(m)) masks.set(m, m.layers.mask); m.layers.mask = on ? 0 : masks.get(m); }
  }
  function reset() { job = null; if (page) { show(false); free(page); page = null; } root = null; seen.clear(); }
  // The old page draws until the new one is ready.
  function swap(p) {
    if (page) { show(false); free(page); }
    page = p; root.add(p.mesh); show(enabled);
    // Their own copies on the graphics chip are not needed now. They come back by themselves when a kind draws itself again.
    if (enabled) for (const m of p.meshes) m.geometry.dispose();
  }
  function run(steps) {
    const fail = e => { if (job === step) { reset(); failed = true; console.warn('far cars', e); } };
    const step = () => {
      if (job !== step) return;
      const t0 = performance.now(); let hold = false;
      try {
        do {
          const r = steps.next();
          if (r.done) { swap(r.value); job = null; return; }
          // Consume the restored numbers in the turn that delivered them.
          // A busy device may not draw the next frame before they rest again.
          if (r.value?.then) { r.value.then(step, fail); return; }
          hold = r.value === true;
        } while (!hold && performance.now() - t0 < 1.5);
      } catch (e) { fail(e); return; }
      requestAnimationFrame(step);
    };
    job = step;
    requestAnimationFrame(step);
  }
  function tick() {
    if (dead) return;
    if (root && !root.parent) { reset(); failed = false; next = 0; }
    if (job || failed || !enabled) return;
    root ||= scene.getObjectByName('seoul-ai-traffic');
    // Only once traffic drives: by then the meshes have their attributes and nobody waits for the first picture.
    if (!root) return;
    const all = family();
    for (const m of all) if (m.count) seen.add(m);
    const now = performance.now(), list = all.filter(m => seen.has(m));
    if (list.length < 2 || now < next || page && list.every(m => page.meshes.includes(m))) return;
    if (globalThis.__koopRest && !list.every(m => globalThis.__koopRest.whole(m.geometry))) return; // numbers are read back after a lost context
    next = now + 20000; // kinds that turn up later draw themselves until then
    run(build(list));
  }
  const timer = setInterval(tick, 500), restored = () => { reset(); failed = false; next = 0; };
  renderer.domElement.addEventListener?.('webglcontextrestored', restored);
  return globalThis.__koopCars = {
    get enabled() { return enabled; }, set enabled(v) { enabled = !!v; show(enabled); },
    get tiny() { return tiny; }, set tiny(v) { tiny = !!v; },
    get page() { return page; }, get busy() { return !!job; }, tick,
    dispose() { dead = true; clearInterval(timer); renderer.domElement.removeEventListener?.('webglcontextrestored', restored); reset(); },
  };
}

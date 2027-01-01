// The surveyed palace halls carry up to 327 pictures each. Whole, the five halls around Gyeongbokgung take 2.6 GB on the graphics card,
// which closes the page on every phone. From the street the card reads only the small mip levels of most of them.
// So a picture stays a packed file in the page, and only the levels the screen can show from where the camera stands are on the card:
// it is unpacked, sent, packed into blocks (lib/tex-pack.js, phones) and closed again, a few at a time. Walking closer brings the
// finer levels, with a margin so that they are there before they can be seen. Nothing is stretched, so the view is the same.
export const FIRST = 128;     // longest side of the first form, enough from 100 m
const LEAD = 6;               // metres the camera is taken to be closer than it is: finer levels are up before they are needed
const CELL = 3;               // parts of a wall within this many metres are judged together
const OPTIONS = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; // the same as GLTFLoader
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
const phone = globalThis.matchMedia?.('(pointer: coarse)').matches || globalThis.navigator?.deviceMemory <= 4;
// Even small images require a GPU upload and packing pass. Keep at most
// two in flight on mobile so completions do not crowd out the next frame.
export const limits = { bytes: (phone ? 64 : 320) * 2 ** 20, jobs: phone ? 2 : 4 };
const game = () => globalThis.__game;

export function webpSize(b) {
  const s = (o, n = 4) => String.fromCharCode(...b.subarray(o, o + n));
  if (s(0) !== 'RIFF' || s(8) !== 'WEBP') return null;
  const kind = s(12), u24 = o => b[o] | b[o + 1] << 8 | b[o + 2] << 16;
  if (kind === 'VP8X') return [u24(24) + 1, u24(27) + 1];
  if (kind === 'VP8L') { const v = b[21] | b[22] << 8 | b[23] << 16 | b[24] << 24; return [(v & 0x3fff) + 1, (v >>> 14 & 0x3fff) + 1]; }
  return [(b[26] | b[27] << 8) & 0x3fff, (b[28] | b[29] << 8) & 0x3fff];
}

const chain = (w, h) => Math.floor(Math.log2(Math.max(w, h)));
// Graphics memory of a picture without its first `skip` levels.
export const bytesAt = (w, h, skip, packed) => { let s = 0; for (let l = skip; l <= chain(w, h); l++) { const a = Math.max(1, w >> l), b = Math.max(1, h >> l); s += packed ? (a + 3 >> 2) * (b + 3 >> 2) * 16 : a * b * 4; } return s; };

// Where a mesh needs how much: [x, y, z, r, uv units per metre] for each cell, the least stretched part of a cell last to blur.
export function density(mesh, toRoot, most = 6000) {
  const g = mesh.geometry, p = g.attributes.position, t = g.attributes.uv, ix = g.index;
  if (!p || !t) return [];
  const n = (ix ? ix.count : p.count) / 3 | 0, step = Math.max(1, Math.floor(n / most)), cells = new Map(), e = toRoot.elements;
  const at = (i, o) => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); o[0] = e[0] * x + e[4] * y + e[8] * z + e[12]; o[1] = e[1] * x + e[5] * y + e[9] * z + e[13]; o[2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  for (let k = 0; k < n; k += step) {
    const i = ix ? ix.getX(k * 3) : k * 3, j = ix ? ix.getX(k * 3 + 1) : k * 3 + 1, l = ix ? ix.getX(k * 3 + 2) : k * 3 + 2;
    at(i, a); at(j, b); at(l, c);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    const u0 = t.getX(i), v0 = t.getY(i), flat = Math.abs((t.getX(j) - u0) * (t.getY(l) - v0) - (t.getX(l) - u0) * (t.getY(j) - v0));
    if (!(area > 1e-8)) continue;
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3;
    const key = Math.floor(x / CELL) + ',' + Math.floor(y / CELL) + ',' + Math.floor(z / CELL);
    let q = cells.get(key); if (!q) cells.set(key, q = []);
    q.push([Math.sqrt(flat / area), area, x, y, z]);
  }
  const out = [];
  for (const q of cells.values()) {
    q.sort((m, o) => m[0] - o[0]);
    let all = 0, x = 0, y = 0, z = 0; for (const s of q) { all += s[1]; x += s[2]; y += s[3]; z += s[4]; }
    let k = 0, sum = q[0][1]; while (sum < all * .05 && k < q.length - 1) sum += q[++k][1]; // slivers with a stretched picture do not decide
    out.push([x / q.length, y / q.length, z / q.length, q[k][0]]);
  }
  return out;
}

// How many of the finest levels the screen cannot show. dense: least of uv per metre times metres. f: pixels per metre at one metre.
export const levelsToSkip = (w, h, dense, f) => Math.min(Math.max(0, Math.floor(Math.log2(Math.sqrt(w * h) * dense / f))), chain(w, h));

const models = new Set(), streams = new WeakMap(); // not in userData, which three copies as JSON
let running = 0, timer = 0, plannedUntil = 0, queue = [], next = 0;
// A finished decode or upload already yielded to the browser. Fill its slot
// before the next frame, without a fresh timer per image. Several slots may
// open together. One pass checks the camera plan and the same job limit.
let waking = false;
function wake() {
  if (waking) return;
  waking = true;
  queueMicrotask(() => {
    waking = false;
    clearTimeout(timer);
    step();
  });
}
export const stats = { models, get bytes() { let s = 0; for (const m of models) for (const p of m.pictures) s += p.bytes; return s; }, sent: 0, bias: 0 };
globalThis.__koopPictures = stats;

// A hall can embed the same WebP many times. Compare views of its own
// buffer while parsing. Keep only offsets so the model bytes can be freed.
function embeddedSource(buffers, bytes, source) {
  let sizes = buffers.get(bytes.buffer);
  if (!sizes) buffers.set(bytes.buffer, sizes = new Map());
  let entries = sizes.get(bytes.length);
  if (!entries) sizes.set(bytes.length, entries = []);
  for (const entry of entries) {
    const previous = new Uint8Array(bytes.buffer, entry.offset, bytes.length);
    let i = 0;
    while (i < bytes.length && bytes[i] === previous[i]) i++;
    if (i === bytes.length) return entry.source;
  }
  entries.push({ offset: bytes.byteOffset, source });
  return source;
}

// Called with the parser of a hall before it reads its pictures (public/palaces/delivery.js).
export function streamPictures(parser) {
  const renderer = game()?.renderer, Texture = game()?.THREE?.Texture;
  if (!(renderer?.isWebGLRenderer || renderer?.isWebGPURenderer) || !Texture || typeof createImageBitmap === 'undefined' || new URLSearchParams(globalThis.location?.search).get('picstream') === '0') return;
  const images = parser.json.images || [], cache = [], pictures = parser.pictures = [];
  // WebGL reuses the upload by source and sampling settings. WebGPU stores each texture separately.
  const buffers = renderer.isWebGLRenderer && parser.viewBytes && new WeakMap();
  parser.loadImageSource = i => (cache[i] ||= (async () => {
    const def = images[i], type = def.mimeType || 'image/webp';
    const bytes = def.bufferView !== undefined && parser.viewBytes ? await parser.viewBytes(def.bufferView) : new Uint8Array(def.bufferView !== undefined ? await parser.getDependency('bufferView', def.bufferView) : await file(new URL(def.uri, new URL(parser.options.path, document.baseURI)).href));
    const texture = new Texture(null);
    texture.userData.mimeType = type;
    let size = webpSize(bytes);
    if (buffers && size && type === 'image/webp' && def.bufferView !== undefined) {
      // Only the source is shared. Names, transforms and filters belong to the texture.
      const source = embeddedSource(buffers, bytes, texture.source);
      if (source !== texture.source) { texture.source = source; return texture; }
    }
    const blob = new Blob([bytes], { type });
    if (!size) { const b = await createImageBitmap(blob, OPTIONS); size = [b.width, b.height]; b.close(); }
    const picture = create(blob, ...size);
    picture.attach(texture); pictures.push(picture);
    return texture;
  })()).then(t => t.userData.taken ? copy(t) : (t.userData.taken = true, t));
  const copy = t => { const c = t.clone(); return c; }; // shares the source, and so the picture
}
async function file(url) {
  for (let n = 0; ; n++) try { const r = await fetch(url); if (!r.ok) throw Error('HTTP ' + r.status); return await r.arrayBuffer(); } catch (e) { if (n > 1) throw e; await new Promise(f => setTimeout(f, n ? 900 : 250)); }
}

function create(blob, w, h) {
  const none = { width: w, height: h, complete: false }; // three waits for a picture that is not complete
  const p = {
    blob, w, h, textures: new Set(), bitmap: null, have: Infinity, want: 0, bytes: 0, busy: false, dense: 0, first: Math.max(0, chain(w, h) - Math.log2(FIRST) | 0), own: false,
    attach(texture) { p.source = texture.source; Object.defineProperty(texture.source, 'data', { configurable: true, set() {}, get: () => p.bitmap || none }); },
  };
  return p;
}

// scene: the parsed model. ready: every picture is up in its first form. The work starts after the caller has set colours and filters.
export function show(scene, pictures) {
  const model = { scene, pictures: [], parts: [], losses, alive: true };
  const ready = new Promise(f => { model.done = f; });
  model.stop = () => { model.alive = false; models.delete(model); plannedUntil = 0; queue = []; model.done(); };
  streams.set(scene, model); model.ready = ready;
  setTimeout(() => prepare(model, pictures).catch(e => { console.warn('Palace pictures', e); model.done(); }));
}
// The stream of a model, also when it hangs inside another object.
export const streamOf = object => { let found = streams.get(object); object.traverse(o => { found ||= streams.get(o); }); return found; };
// Copies of a model that share its pictures: the nearest one decides.
export const placed = (scene, copies) => { const model = streamOf(scene); if (model) model.places = copies; };
async function prepare(model, pictures) {
  const { scene } = model, bySource = new Map(pictures.map(p => [p.source, p])), parts = new Map(), meshes = [];
  scene.updateWorldMatrix(true, true);
  const Matrix4 = scene.matrixWorld.constructor, inverse = scene.matrixWorld.clone().invert();
  scene.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      let part = parts.get(m);
      if (!part) {
        parts.set(m, part = { cells: [], pictures: new Set(), scale: Infinity });
        for (const k of MAPS) {
          const p = m[k] && bySource.get(m[k].source);
          if (!p) continue;
          p.textures.add(m[k]); part.pictures.add(p);
          part.scale = Math.min(part.scale, m[k].repeat.x, m[k].repeat.y);
        }
      }
      if (part.pictures.size) meshes.push([o, part, new Matrix4().multiplyMatrices(inverse, o.matrixWorld)]);
    }
  });
  for (const p of pictures) for (const t of p.textures) t.addEventListener('dispose', () => { if (!p.own) model.stop(); });
  model.pictures = pictures.filter(p => p.textures.size);
  if (!model.pictures.length) return model.done();
  for (const p of model.pictures) p.owner = model;
  models.add(model); run();
  const most = Math.max(200, Math.min(6000, 90000 / meshes.length | 0)); let from = performance.now();
  for (const [o, part, to] of meshes) {
    for (const c of density(o, to, most)) part.cells.push(...c);
    if (performance.now() - from > 3) { await new Promise(f => setTimeout(f)); from = performance.now(); }
    if (!model.alive) return;
  }
  model.parts = [...parts.values()].filter(p => p.cells.length);
  plannedUntil = 0;
}

let inverse = null, eye = null;
const inScene = o => { while (o.parent) o = o.parent; return o.isScene; };
function judge(model, camera, f, ahead) {
  for (const p of model.pictures) p.dense = Infinity;
  inverse ||= camera.matrixWorld.clone(); eye ||= camera.position.clone();
  for (const place of model.places || [model.scene]) {
    if (!inScene(place)) continue;
    inverse.copy(place.matrixWorld).invert(); eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    const lead = ahead * inverse.getMaxScaleOnAxis() + CELL * .5, { x, y, z } = eye;
    for (const part of model.parts) {
      const c = part.cells; let least = Infinity;
      for (let i = 0; i < c.length; i += 4) {
        const dx = c[i] - x, dy = c[i + 1] - y, dz = c[i + 2] - z;
        const d = Math.max(.5, Math.sqrt(dx * dx + dy * dy + dz * dz) - lead) * c[i + 3];
        if (d < least) least = d;
      }
      least *= part.scale;
      for (const p of part.pictures) if (least < p.dense) p.dense = least;
    }
  }
  for (const p of model.pictures) p.want = p.dense === Infinity ? p.first : Math.min(levelsToSkip(p.w, p.h, p.dense, f), p.first);
}

const packer = () => { const s = game()?.renderer?.texPack; return s?.now ? s : null; };
function lacking() {
  const g = game(), r = g?.renderer, camera = g?.camera;
  if (!r || !camera) return [];
  const f = r.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1)), all = [], packed = !!packer();
  for (const m of models) {
    if (m.losses !== losses) { m.losses = losses; for (const p of m.pictures) { p.have = Infinity; p.bytes = 0; } }
    judge(m, camera, f, LEAD);
    for (const p of m.pictures) all.push(p);
  }
  // Too much in all: first less in advance, then everything one level coarser until it fits.
  const total = b => all.reduce((s, p) => s + bytesAt(p.w, p.h, Math.min(p.want + b, p.first), packed), 0);
  if (total(0) > limits.bytes) for (const m of models) judge(m, camera, f, 1);
  let bias = 0; while (bias < 4 && total(bias) > limits.bytes) bias++;
  stats.bias = bias;
  const list = [];
  for (const p of all) {
    p.want = Math.min(p.want + bias, p.first);
    if (p.busy) continue;
    // Missing ones first, then the ones that lack most. A finer form than needed goes when it is two levels too fine, or one if room is short.
    const s = p.have === Infinity ? 1000 : p.have > p.want ? 10 + p.have - p.want : p.want - p.have >= (bias ? 1 : 2) ? 1 + (p.want - p.have) / 20 : 0;
    if (s > 0) list.push([s, p]);
  }
  return list.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

let losses = 0, watched;
async function load(p) {
  const r = game().renderer, skip = p.want, at = losses;
  p.busy = true; running++;
  try {
    const pack = packer(), w = Math.max(1, p.w >> skip), h = Math.max(1, p.h >> skip);
    const live = () => at === losses && p.owner.alive;
    // With a packer the card makes the levels itself, the same ones it would use from the whole picture. Without, the browser scales it.
    const small = o => createImageBitmap(p.blob, o ? { ...OPTIONS, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' } : OPTIONS);
    p.bitmap = await small(!pack && skip);
    if (!live()) return;
    let packed = !!pack, own = send(p, r);
    if (pack) for (const t of own) { if (!await pack.now(t, skip)) packed = false; if (!live()) return; }
    if (pack && !packed && skip) { // kept whole: the picture would suffer from packing. Scale it instead.
      p.bitmap.close(); p.bitmap = await small(true);
      if (!live()) return;
      own = send(p, r);
    }
    p.have = skip; p.bytes = bytesAt(p.w, p.h, skip, packed) * own.length; stats.sent++;
  } catch (e) { p.have = p.have === Infinity ? p.first : p.have; console.warn('Palace picture', e); }
  finally { p.bitmap?.close(); p.bitmap = null; p.busy = false; running--; wake(); }
}
// Storage of a fixed size cannot shrink or grow, so the textures start afresh, between two frames. Two maps with the same
// settings share one texture on the card. Returns one map for each texture there.
const onCard = (r, t) => { if (r.isWebGLRenderer) return r.properties.get(t).__webglTexture; const d = r.backend.get(t); return d.texture || d.textureGPU; }; // WebGPU, and its fallback to WebGL 2
function send(p, r) {
  const own = new Map(); let sent = false;
  p.own = true; for (const t of p.textures) t.dispose(); p.own = false;
  for (const t of p.textures) {
    if (sent) t.version++; else sent = t.needsUpdate = true; // only the first counts as a new picture
    r.initTexture(t);
    const at = onCard(r, t); if (!own.has(at)) own.set(at, t);
  }
  return [...own.values()];
}

function run() {
  const canvas = game()?.renderer?.domElement;
  if (canvas && canvas !== watched) (watched = canvas).addEventListener?.('webglcontextlost', () => { losses++; plannedUntil = 0; });
  plannedUntil = 0;
  wake();
}
function step() {
  timer = 0;
  if (!models.size) return;
  // Completion frees a slot. Reuse the camera plan across a burst of decodes
  // instead of scanning and sorting every hall once per finished picture.
  if (running < limits.jobs && !game()?.renderer?.getContext().isContextLost()) {
    const now = performance.now();
    if (now >= plannedUntil) {
      queue = lacking(); next = 0;
      plannedUntil = now + 64;
    }
    while (next < queue.length && running < limits.jobs) {
      const p = queue[next];
      next++;
      if (p.owner.alive && !p.busy) load(p);
    }
  }
  for (const m of models) if (!m.resolved && m.pictures.every(p => p.have < Infinity)) {
    m.resolved = true; m.done(); plannedUntil = 0;
  }
  timer = setTimeout(step, running || next < queue.length ? 64 : 300);
}

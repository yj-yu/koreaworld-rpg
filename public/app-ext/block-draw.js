// The modelled blocks around Gangnam station in four draws instead of four or five for each block.
//
// Every block has the same kinds of parts (stone, window frames and recessed lights, glass, screens) with the same shader. Only its
// picture sheet, its place and a few numbers differ. Here the parts of one kind share one multi-draw. The sheets are the layers of one
// array texture, and the numbers are read from a table by the part being drawn. The shader text is the one the part's own material
// makes (src/surface-highlights.js, and snow on top of it), so a change there arrives here by itself.
//
// The models stay in the scene on layer HIDDEN: signs, snow, shadows and rays go on reading them. A model that has just arrived draws
// itself until the next batch is ready, and one that turns transparent takes its parts back.
// globalThis.__koopBlocks.enabled = false gives every part back, to compare pictures.
import { probe } from './block-watch.js';
import { PART, places, seen as shows, split } from './block-parts.js';
export { probe };

export const HIDDEN = 27;
// Draw order of the blocks in the opaque pass: ahead of everything with 0 or more (the map tiles, street detail, the
// ground), and after the few things that ask to be first with -1 or less (the player, a sky, a market hall).
// A modelled block stands around the plain building of the map tiles, which stays in place for the far view. Drawn first,
// the block has written its depth before that building's glass, shop fronts, relief and fins arrive: they fail the depth
// test and are not shaded. Before, they were shaded in full and covered afterwards (at Gangnam station the plain glass
// alone was 46% of the picture with 1% of it seen), and the frame takes 2 ms less on an Apple M5 at 1920x1080.
// The kinds share one order, so among themselves they are drawn as before (node scripts/shade-count.mjs counts it).
export const ORDER = -.5;
// Of two equal depths the later draw is kept. Drawn last, a block won those pixels from the plain building; drawn first
// it would lose them, as thin lines on its glass. One step of depth towards the camera gives them back: what is drawn
// after the block is seen where it is nearer, as before. In seven views at Gangnam station no pixel differs in five,
// and 4 and 28 of two million in the others, where dark specks of something behind a block are gone.
export const NUDGE = -1;
const KIND = { 'Window frames': 'frames', 'Recessed lights': 'frames', Masonry: 'stone', 'Sky glazing': 'glass', 'Station screens': 'screens' };
const NAME = /^lm-near-gangnam-(?!.*street$)/, WAIT = 1500, SLICE = 1.5, AT_LEAST = 3, REACH = 600, AHEAD = 200, SPARE = 4;
// Attributes only one kind has, with their size. Where a block lacks one it reads 0.
const EXTRA = { glass: { aPane: 4 }, stone: { aSoil: 1 } };

const flat = v => typeof v === 'number' || typeof v === 'boolean' ? [+v] : ArrayBuffer.isView(v) || Array.isArray(v) ? [...v] : v?.isVector2 || v?.isVector3 || v?.isVector4 || v?.isColor ? v.toArray() : null;
const same = (a, b) => a === b || a.value === b.value || (x => x && x.every((v, i) => v === flat(b.value)[i]))(flat(a.value));

// The values that differ between the parts become tables read by part number. Returns null when one cannot (two textures, say).
export function tables(probes) {
  const out = {};
  for (const k of Object.keys(probes[0].uniforms)) {
    const all = probes.map(p => p.uniforms[k]);
    if (all.some(u => !u)) return null;
    if (all.every(u => same(all[0], u))) continue;
    const rows = all.map(u => flat(u.value));
    if (rows.some(r => !r || r.length !== rows[0].length)) return null;
    out[k] = rows;
  }
  return out;
}
// uniform vec2 a,b[3]; -> a becomes a[N], b becomes b[3 * N], and every use picks the part's own.
export function tabulate(code, names, n) {
  for (const name of names) {
    let per = 1, found = false;
    code = code.replace(/uniform\s+(?:(highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g, (all, p = '', type, list) => {
      const items = list.split(','), at = items.findIndex(v => v.trim().replace(/\s*\[.*/, '') === name);
      if (at < 0) return all;
      found = true;
      const [own] = items.splice(at, 1);
      per = +(own.match(/\[\s*(\d+)\s*\]/)?.[1] || 1);
      return (items.length ? `uniform ${p} ${type} ${items.join(',')};` : '') + `uniform ${p} ${type} @@${name}[${per * n}];`;
    });
    if (!found) continue;
    const word = new RegExp(`(?<!@@)\\b${name}\\b(\\s*\\[)?`, 'g');
    code = code.replace(word, (_, open) => open ? `@@${name}[blockId*${per}+` : `@@${name}[blockId]`).replaceAll('@@' + name, name);
  }
  return code;
}

const DECLARE = n => `
uniform highp sampler2DArray blockSheets;
uniform vec4 blockPart[${n}];
uniform float blockSun[${n}];
flat in int blockId;
vec4 blockTexel(vec2 at){return texture(blockSheets,vec3(at,blockPart[blockId].x));}
vec4 blockTexel(vec2 at,float lod){return textureLod(blockSheets,vec3(at,blockPart[blockId].x),lod);}
`;
// n: size of the tables. lit: the emissive picture has its own coordinates (uv1).
export function blockShader(shader, C, names, n, lit) {
  const id = '#ifdef USE_BATCHING\nblockId=int(getIndirectIndex(gl_DrawID));\n#else\nblockId=0;\n#endif\n';
  shader.vertexShader = tabulate(shader.vertexShader, names, n)
    .replace('#include <common>', `#include <common>\nflat out int blockId;\nuniform vec4 blockUv[${n}],blockUv1[${n}];\n`)
    .replace('#include <uv_vertex>', id + `#ifdef USE_MAP
vMapUv=uv*blockUv[blockId].xy+blockUv[blockId].zw;
#endif
#ifdef USE_EMISSIVEMAP
vEmissiveMapUv=${lit ? 'uv1' : 'uv'}*blockUv1[blockId].xy+blockUv1[blockId].zw;
#endif
`);
  let f = tabulate(shader.fragmentShader, names, n);
  for (const k of ['map_fragment', 'emissivemap_fragment', 'roughnessmap_fragment', 'metalnessmap_fragment']) f = f.replace(`#include <${k}>`, () => C[k]);
  shader.fragmentShader = f
    .replace(/#include <(emissive)?map_pars_fragment>/g, '')
    .replace(/texture(?:2D|Lod)\s*\(\s*(?:map|emissiveMap)\s*,/g, 'blockTexel(')
    .replace(/textureSize\s*\(\s*(?:map|emissiveMap)\s*,\s*0\s*\)/g, 'textureSize(blockSheets,0).xy')
    .replace(/uniform\s+vec3\s+emissive\s*;/, '')
    .replace(/\bemissive\b/g, 'vec3(blockPart[blockId].y)')
    .replace(/(float\s+roughnessFactor\s*=\s*)roughness\s*;/, '$1blockPart[blockId].z;')
    .replace(/(float\s+metalnessFactor\s*=\s*)metalness\s*;/, '$1blockPart[blockId].w;')
    // Lit glass and screens take no shadow, the frames around them do.
    .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n#define receiveShadow (blockSun[blockId]>.5)\n')
    .replace('#include <common>', '#include <common>' + DECLARE(n));
}

const typed = a => (a.isInterleavedBufferAttribute ? a.data.array : a.array);
const shape = a => a && a.itemSize + (globalThis.__koopRest?.type(a.data || a) ?? typed(a).constructor).name + a.normalized;
// The loops are plain functions: inside a generator the browser runs them many times slower.
function spread(dst, to, wide, src, from, step, n, count) {
  for (let i = 0; i < count; i++, to += wide, from += step) for (let k = 0; k < n; k++) dst[to + k] = src[from + k];
}
function shift(dst, to, src, from, end, by) { for (let i = from; i < end; i++) dst[to + i] = src[i] + by; }
// Copy one attribute into a page, `wide` numbers for each corner (four-byte steps suit the graphics chip).
export function* fill(dst, at, wide, a) {
  const src = typed(a), step = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, from = a.isInterleavedBufferAttribute ? a.offset : 0, all = a.count;
  // The models are packed in the same steps as the page, so their numbers move in one piece.
  if (step === wide && !from && src.length >= all * wide) { dst.set(src.length === all * wide ? src : src.subarray(0, all * wide), at * wide); yield; return; }
  for (let i = 0; i < all; i += 4096) { spread(dst, (at + i) * wide, wide, src, from + i * step, step, a.itemSize, Math.min(4096, all - i)); yield; }
}
// The index of one model, moved on to where its corners begin in the page.
export function* join(dst, at, src, count, base) {
  for (let i = 0; i < count; i += 16384) { shift(dst, at, src, i, Math.min(i + 16384, count), base); yield; }
}

// Each of these arrays is allocated for a page, never a model's own
// attribute. Dropping only the reference leaves megabytes waiting for GC.
function uploaded() {
  const a = this.array;
  this.array = new a.constructor(0);
  a.buffer.transfer?.(0);
}

export function createBlockDraw({ THREE, scene, renderer }) {
  let paused = false;
  // Only the WebGL renderer with real multi-draw gains from this. Everywhere else the models keep drawing themselves.
  if (!renderer.properties?.get || !renderer.copyTextureToTexture || !renderer.extensions?.has?.('WEBGL_multi_draw')) return null;
  const C = THREE.ShaderChunk, probes = new WeakMap(), origin = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), back = new THREE.Matrix4(), frustum = new THREE.Frustum(), ball = new THREE.Sphere(), eye = new THREE.Vector3();
  const sides = new Float64Array(24);
  let whole = false; // draw blocks whole, to compare pictures
  let pages = [], sheets = null, pending = null, job = null, seen = '', since = 0, dead = false, enabled = true;

  const read = m => {
    let p = probes.get(m);
    if (p?.from !== m.onBeforeCompile) { p = probe(m, renderer); p.from = m.onBeforeCompile; probes.set(m, p); }
    return p;
  };
  const straight = t => { if (t.matrixAutoUpdate) t.updateMatrix(); const e = t.matrix.elements; return Math.abs(e[1]) + Math.abs(e[3]) < 1e-9; };
  const size = t => t && (t.source.card || t.image); // lib/picture-release.js: reading `image` would count as an upload
  // Parts that still cast their own shadow wait for app-ext/lm-shadow.js to take that over.
  function fits(o) {
    const m = o.material, g = o.geometry, a = g?.attributes, t = m?.map, img = size(t);
    if (!KIND[m?.name] || !o.isMesh || o.isInstancedMesh || o.castShadow && renderer.shadowMap?.enabled || !m.isMeshStandardMaterial || !g.index || m.vertexColors || m.transparent || m.flatShading) return false;
    if (!img?.width || img.width !== img.height || t.isCompressedTexture || t.flipY || t.premultiplyAlpha || !straight(t) || t.channel) return false;
    const e = m.emissiveMap;
    if (e && (e.source !== t.source || !straight(e) || !a[e.channel ? 'uv' + e.channel : 'uv'] || e.channel > 1)) return false;
    return m.emissive.r === m.emissive.g && m.emissive.g === m.emissive.b && m.color.getHex() === 0xffffff && m.side === THREE.FrontSide
      && a.position.count > 0 && g.index.count > 0 && a.normal && a.uv && g.drawRange.start === 0 && g.drawRange.count === Infinity;
  }
  // Models are fetched up to 270 m before they are due (landmarks-meta.json: near 586 to 688 m, less on slow machines). Until then
  // they cost nothing here. One that has joined stays until its model leaves.
  const met = new WeakSet();
  const reach = () => REACH * (globalThis.__game?.env?.quality === 'low' ? .6 : 1);
  function find() {
    const out = [], me = globalThis.__game?.camera?.position;
    if (enabled) for (const near of scene.getObjectByName('seoul-hero-landmarks')?.children || []) {
      if (!NAME.test(near.name) || !near.visible && !met.has(near) && !(me && Math.hypot(near.position.x - me.x, near.position.z - me.z) < reach())) continue;
      met.add(near);
      for (const o of near.children) if (fits(o)) out.push(o);
    }
    return out;
  }

  // An array texture made here, for three to bind and never to fill: it has no version of its own.
  function adopt(tex, handle, like) {
    const gl = renderer.getContext(), T = gl.TEXTURE_2D_ARRAY, owner = renderer.properties, p = owner.get(tex), any = renderer.extensions.get?.('EXT_texture_filter_anisotropic');
    p.__webglTexture = handle; p.__webglInit = true; p.__version = tex.version;
    renderer.state.bindTexture(T, handle);
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (any && like.anisotropy > 1) gl.texParameterf(T, any.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(like.anisotropy, renderer.capabilities.getMaxAnisotropy()));
    renderer.state.unbindTexture();
    // A restored canvas has the same gl object but a new Three property store.
    // Never hand a handle from the old store to the new context.
    function release() {
      tex.removeEventListener('dispose', release);
      if (!paused && owner === renderer.properties && !gl.isContextLost?.()) gl.deleteTexture(handle);
      owner.remove(tex);
    }
    tex.addEventListener('dispose', release);
  }
  // Blocks around here whose models are still on their way, or that stand a little further on.
  function due(want) {
    const me = globalThis.__game?.camera?.position, all = me && globalThis.__game.landmarks?.entries;
    return all ? all.filter(e => NAME.test('lm-near-' + e.id) && (!e.nearLoaded || e.nearGroup.children.some(o => KIND[o.material?.name] && o.material.map && !want.has(o.material.map.source))) && Math.hypot(e.x - me.x, e.z - me.z) < reach() + AHEAD).length : 0;
  }
  // Array texture with one layer for each sheet. Layers of blocks that left are given to new ones. Where lib/tex-pack.js packs the
  // game's pictures (a quarter of the memory), the layers are packed as well, and a sheet that would lose too much stays out.
  function* layers(list) {
    const want = new Map(list.map(o => [o.material.map.source, o.material.map])), first = [...want.values()][0], wide = size(first).width;
    let table = sheets;
    // A block that has left is not drawn any more, so its layer is free at once.
    if (table) for (const [source, layer] of table.at) if (!want.has(source) && !pages.some(p => p.items.some(e => e.mesh.parent && e.mesh.material.map?.source === source))) { table.used.delete(layer); table.at.delete(source); }
    if (!table || table.size !== wide || [...want.keys()].filter(s => !table.at.has(s) && !table.bad.has(s)).length > table.free().length) {
      // An array can't grow. Without room for the blocks to come, each of them would have every sheet unpacked, sent and packed again.
      const depth = want.size + Math.min(SPARE, due(want)), tex = new THREE.DataTexture(null, wide, wide);
      Object.assign(tex, { isDataTexture: false, isDataArrayTexture: true, layerUpdates: new Set(), clearLayerUpdates() {}, wrapR: 1001, unpackAlignment: 4, flipY: false, generateMipmaps: true, mipmapsAutoUpdate: false });
      for (const k of ['wrapS', 'wrapT', 'magFilter', 'minFilter', 'anisotropy', 'colorSpace', 'format', 'type']) tex[k] = first[k];
      tex.image = { data: null, width: wide, height: wide, depth }; tex.source.dataReady = false;
      const pack = first.wrapS === 1000 && first.wrapT === 1000 && first.minFilter === 1008 && Number.isInteger(Math.log2(wide)) && renderer.texPack?.array?.(wide, depth, first.colorSpace === 'srgb');
      pending.texture = tex;
      if (pack) adopt(tex, pack.tex, first); else tex.needsUpdate = true;
      table = { tex, pack, bad: new Set(), size: wide, at: new Map(), depth, used: new Set(), free: () => [...Array(depth).keys()].filter(i => !table.used.has(i)) };
      yield;
    }
    table.retry = false;
    let fresh = 0;
    for (const [source, map] of want) {
      if (table.at.has(source) || table.bad.has(source)) continue;
      // Sending a picture and packing it are two pieces of work: one frame each. If the card lost it in between, it is sent again.
      const here = () => !source.card || source.card.load(true);
      do { while (!here()) yield true; renderer.initTexture(map); yield true; } while (!here());
      const layer = table.free()[0];
      table.used.add(layer); table.at.set(source, layer);
      if (table.pack) {
        const one = table.pack.put(map, layer);
        do yield true; while (!one.done());
        if (!one.finish()) {
          table.used.delete(layer); table.at.delete(source);
          // A replaced upload may be retried. Only cache a failed quality check.
          if (one.stale) table.retry = true;
          else table.bad.add(source);
        }
        continue;
      }
      renderer.initTexture(map); // the copy is made on the card, from this very texture object: a sheet its sibling brought up is not enough
      renderer.copyTextureToTexture(map, table.tex, null, new THREE.Vector3(0, 0, layer));
      fresh++; yield;
    }
    if (fresh) {
      const gl = renderer.getContext();
      renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(table.tex).__webglTexture);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      renderer.state.unbindTexture();
      yield;
    }
    return table;
  }

  const inView = e => e.mesh.parent?.visible;
  // The page is painted after the parts on show. One that is out of view may lag behind (`ready` leaves it out) and joins later.
  function paint(page) {
    const { items } = page, text = read((items.find(inView) || items[0]).mesh.material).text, ready = items.filter(e => read(e.mesh.material).text === text);
    if (items.some(e => inView(e) && !ready.includes(e))) return null;
    const first = ready[0].mesh.material, differ = tables(ready.map(e => read(e.mesh.material))), lamp = items.find(e => e.mesh.material.emissiveMap)?.mesh.material;
    if (!differ || items.some(e => e.mesh.material.emissiveMap && e.mesh.material.emissiveMap.channel !== lamp.emissiveMap.channel)) return null;
    const n = Math.ceil(items.length / 16) * 16, names = Object.keys(differ);
    const m = new THREE.MeshStandardMaterial({ roughness: first.roughness, metalness: first.metalness, envMapIntensity: first.envMapIntensity, side: first.side, polygonOffset: true, polygonOffsetUnits: NUDGE });
    m.name = 'block ' + page.kind;
    m.defines = { ...first.defines };
    // Placeholders: they switch the picture code on and are never read.
    m.map = page.blank; if (lamp) m.emissiveMap = lamp.emissiveMap.channel ? page.blank1 : page.blank;
    const values = { blockSheets: { value: page.table.tex }, blockPart: { value: page.parts }, blockSun: { value: page.suns }, blockUv: { value: page.uvs }, blockUv1: { value: page.uvs1 } };
    for (const k of names) { const w = differ[k][0].length, v = new Float32Array(w * n); differ[k].forEach((r, i) => v.set(r, ready[i].i * w)); values[k] = { value: v }; }
    const change = first.onBeforeCompile;
    m.onBeforeCompile = (shader, r) => { change.call(first, shader, r); Object.assign(shader.uniforms, values); blockShader(shader, C, names, n, !!lamp?.emissiveMap.channel); };
    const key = page.kind + n + names + text;
    m.customProgramCacheKey = () => key;
    return { m, text, ready };
  }
  // Submit the shader and wait for the driver, so that no frame does.
  function* ready(mesh) {
    renderer.compile(mesh, globalThis.__game?.camera || new THREE.PerspectiveCamera(), scene);
    const t0 = performance.now();
    for (;;) { const p = renderer.properties.get(mesh.material).currentProgram; if (!p?.isReady || p.isReady() || performance.now() - t0 > 6000) return; yield true; }
  }

  // The numbers of a block may rest on the graphics card or on disk (lib/geometry-rest.js). They are fetched from disk just before they
  // are copied: asking the card for them stops the page until it has caught up. The card is only asked if the disk fails.
  function* numbers(meshes) {
    const rest = globalThis.__koopRest, pending = [];
    if (!rest) return;
    for (const m of meshes) rest.whole(m.geometry, pending);
    if (pending.length) { let back = false; Promise.all(pending).then(() => { back = true; }); while (!back) yield true; }
    for (const m of meshes) while (!rest.whole(m.geometry)) yield true;
  }

  function* build(list) {
    const made = [];
    // A context restore or a departure can interrupt any yield below,
    // including copying an attribute or waiting for a shader.
    pending = { made };
    const table = yield* layers(list);
    const home = new THREE.Vector3().setFromMatrixPosition(list[0].matrixWorld);
    for (const kind of new Set(list.map(o => KIND[o.material.name]))) {
      let own = list.filter(o => KIND[o.material.name] === kind);
      const extra = EXTRA[kind] || {}, uv1 = own.some(o => o.material.emissiveMap?.channel === 1), names = ['position', 'normal', 'uv', ...(uv1 ? ['uv1'] : [])];
      const like = names.map(k => shape(own[0].geometry.attributes[k])).join();
      own = own.filter(o => table.at.has(o.material.map.source) && names.map(k => shape(o.geometry.attributes[k])).join() === like && size(o.material.map).width === table.size);
      if (own.length < AT_LEAST) continue;
      let nv = 0, ni = 0;
      const items = own.map(mesh => { const g = mesh.geometry, e = { mesh, base: nv, first: ni, count: g.index.count, on: false, soil: null, soilVersion: -1 }; nv += g.attributes.position.count; ni += e.count; return e; });
      const g = new THREE.BufferGeometry(), index = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
      const page = { kind, items, table, geometry: g };
      made.push(page);
      g.setIndex(new THREE.BufferAttribute(index, 1));
      yield* numbers(own);
      for (const k of names) {
        yield* numbers([own[0]]);
        const a = own[0].geometry.attributes[k], wide = a.itemSize === 3 && typed(a).BYTES_PER_ELEMENT < 4 ? 4 : a.itemSize, array = new (typed(a).constructor)(nv * wide);
        g.setAttribute(k, new THREE.BufferAttribute(array, wide, a.normalized));
        for (const e of items) { yield* numbers([e.mesh]); yield* fill(array, e.base, wide, e.mesh.geometry.attributes[k]); }
      }
      for (const [k, wide] of Object.entries(extra)) {
        const array = new Float32Array(nv * wide);
        const attr = new THREE.BufferAttribute(array, wide);
        // Keep the page writable. Otherwise a late block can wake the whole buffer from the GPU.
        if (k === 'aSoil') attr.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute(k, attr);
        for (const e of items) if (e.mesh.geometry.attributes[k]) {
          yield* numbers([e.mesh]);
          const src = e.mesh.geometry.attributes[k];
          // A new measurement can arrive while fill is yielding.
          if (k === 'aSoil') { e.soil = src; e.soilVersion = src.version; }
          yield* fill(array, e.base, wide, src);
        }
      }
      const at = g.attributes.position, unit = own.map(o => o.matrixWorld.getMaxScaleOnAxis());
      let total = 0;
      for (const [k, e] of items.entries()) {
        yield* numbers([e.mesh]); yield* join(index, e.first, e.mesh.geometry.index.array, e.count, e.base);
        if (!at.normalized && e.count > 15000) e.parts = yield* split(index, e.first, e.count, at.array, at.itemSize, unit[k]);
        total += e.parts ? e.parts.least.length : 1;
      }
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3000); // each part is tested by itself
      // Free the copies in main memory once they are on the graphics chip. aSoil stays: it is measured later, block by block.
      for (const [k, a] of [...Object.entries(g.attributes), ['', g.index]]) if (k !== 'aSoil') a.onUpload(uploaded);
      const n = Math.ceil(items.length / 16) * 16, blank = new THREE.DataTexture(new Uint8Array(4), 1, 1), blank1 = new THREE.DataTexture(new Uint8Array(4), 1, 1);
      blank1.channel = 1;
      Object.assign(page, { blank, blank1, parts: new Float32Array(n * 4), suns: new Float32Array(n), uvs: new Float32Array(n * 4), uvs1: new Float32Array(n * 4),
        places: new THREE.DataTexture(new Float32Array(4 * n * 4 * 4), 16, n, 1023, 1015), order: new THREE.DataTexture(new Uint32Array(total), total, 1, 1029, 1014), live: false, wide: index.BYTES_PER_ELEMENT });
      page.order.needsUpdate = true; // a first picture with only part 0 in view changes nothing in it, and it would never have been sent
      // 16 texels wide: four parts in a row, more rows than needed
      // Both go up at once: with only part 0 in view the order never changes, and an unsent table draws nothing.
      page.places.needsUpdate = page.order.needsUpdate = true;
      items.forEach((e, i) => {
        const m = e.mesh.material, put = (dst, t) => { if (!t) return; const q = t.matrix.elements; dst.set([q[0], q[4], q[6], q[7]], i * 4); };
        put(page.uvs, m.map); put(page.uvs1, m.emissiveMap); page.parts.set([table.at.get(m.map.source), 0, m.roughness, m.metalness], i * 4); page.suns[i] = +e.mesh.receiveShadow;
        if (!e.mesh.geometry.boundingSphere) e.mesh.geometry.computeBoundingSphere();
        e.ball = new THREE.Sphere(); e.d = 0; e.i = i; e.place = new Float64Array(16).fill(NaN);
      });
      yield; // the shader text is work of its own, and so is handing it to the driver below
      const look = paint(page);
      if (!look) { drop(made.pop()); continue; }
      page.text = look.text; page.ready = look.ready; page.queue = [...items];
      const mesh = page.mesh = Object.assign(new THREE.Mesh(g, look.m), {
        name: 'gangnam-blocks-' + kind, renderOrder: ORDER, isBatchedMesh: true, frustumCulled: false, receiveShadow: true, castShadow: false,
        _matricesTexture: page.places, _indirectTexture: page.order, _colorsTexture: null,
        _multiDrawStarts: new Int32Array(total), _multiDrawCounts: new Int32Array(total), _multiDrawCount: 0, raycast() {},
        onBeforeRender: (r, s, camera) => draw(page, r, camera),
      });
      mesh.position.copy(home); mesh.updateMatrixWorld();
      yield true;
      yield* ready(mesh);
      scene.add(mesh); // still draws nothing, but its data goes up
      yield true; yield true;
    }
    return { table, made };
  }

  function draw(page, r, camera) {
    const { mesh, items, queue, parts } = page;
    let n = 0;
    if (page.live) {
      frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
      eye.setFromMatrixPosition(camera.matrixWorld);
      let moved = false;
      for (const e of items) {
        const o = e.mesh, m = o.material;
        e.d = Infinity;
        if (!e.on || !o.visible || !o.parent?.visible) continue;
        const w = o.matrixWorld.elements;
        if (w[13] !== e.place[13] || w[12] !== e.place[12] || w[14] !== e.place[14] || w[0] !== e.place[0]) {
          e.place.set(w); e.ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
          back.copy(mesh.matrixWorld).invert(); m4.multiplyMatrices(back, o.matrixWorld).toArray(page.places.image.data, e.i * 16); moved = true;
          if (e.parts) { e.around = places(e.parts, w); e.back = m4.copy(o.matrixWorld).invert().toArray(); }
        }
        if (!frustum.intersectsSphere(e.ball) || r.occluded?.(o, camera)) continue;
        e.d = e.ball.center.distanceTo(eye) - e.ball.radius;
        parts[e.i * 4 + 1] = m.emissiveMap ? m.emissive.r * m.emissiveIntensity : 0;
      }
      if (moved) page.places.needsUpdate = true;
      queue.sort((a, b) => a.d - b.d); // near ones first: what they cover is not shaded again
      const ids = page.order.image.data, sky = camera.userData?.main && globalThis.__koopHorizon;
      let changed = false, ex = 0, ey = 0, ez = 0;
      for (const e of queue) {
        if (e.d === Infinity) break;
        const all = !e.parts || whole;
        if (!all) {
          // Seen from the block, where its corners are plain numbers: the planes of the picture and the eye, moved into it.
          const w = e.place, b = e.back;
          for (let k = 0; k < 6; k++) {
            const { normal: { x, y, z }, constant } = frustum.planes[k];
            for (let c = 0; c < 4; c++) sides[k * 4 + c] = x * w[c * 4] + y * w[c * 4 + 1] + z * w[c * 4 + 2] + (c === 3 ? constant : 0);
          }
          ex = b[0] * eye.x + b[4] * eye.y + b[8] * eye.z + b[12]; ey = b[1] * eye.x + b[5] * eye.y + b[9] * eye.z + b[13]; ez = b[2] * eye.x + b[6] * eye.y + b[10] * eye.z + b[14];
        }
        for (let i = 0, end = -1, L = e.parts?.list, last = all ? 1 : e.parts.least.length; i < last; i++) {
          if (!all && !shows(e.parts, i, sides, ex, ey, ez) || !all && sky?.run(e.around, i * 8)) continue;
          const first = all ? e.first : L[i * PART], count = all ? e.count : L[i * PART + 1];
          if (first === end) mesh._multiDrawCounts[n - 1] += count;
          else {
            if (ids[n] !== e.i) { ids[n] = e.i; changed = true; }
            mesh._multiDrawStarts[n] = first * page.wide; mesh._multiDrawCounts[n++] = count;
          }
          end = first + count;
        }
      }
      if (changed) page.order.needsUpdate = true;
    }
    mesh._multiDrawCount = n;
  }

  const give = (e, on) => {
    if (e.on === on) return;
    e.on = on; e.mesh.layers.set(on ? HIDDEN : 0);
    const card = e.mesh.material.map?.source.card;
    if (card && !on) card.away = false; // it needs its own sheet again
  };
  function drop(page) {
    for (const e of page.items) if (e.mesh.parent) give(e, false);
    page.mesh?.removeFromParent();
    globalThis.__koopRest?.discard?.(page.geometry);
    page.geometry.dispose(); page.mesh?.material.dispose();
    page.places?.dispose(); page.order?.dispose(); page.blank?.dispose(); page.blank1?.dispose();
  }
  function finish({ table, made }) {
    pending = null;
    const old = pages;
    if (sheets && sheets !== table) sheets.tex.dispose();
    sheets = table; pages = made;
    for (const p of old) drop(p);
    for (const p of made) { p.live = true; for (const e of p.items) if (p.ready.includes(e) && fits(e.mesh)) give(e, true); }
    // The models no longer need their own copies on the graphics chip. They come back by themselves when one is drawn again.
    const kept = new Set(sheets.at.keys());
    for (const s of kept) if (!made.some(p => p.items.some(e => e.mesh.material.map?.source === s))) { sheets.used.delete(sheets.at.get(s)); sheets.at.delete(s); }
    const all = made.flatMap(p => p.items), single = new Set(all.filter(e => !e.on).map(e => e.mesh.material.map?.source));
    for (const { on, mesh } of all) if (on) {
      const m = mesh.material, card = m.map.source.card;
      mesh.geometry.dispose();
      if (single.has(m.map.source)) continue; // another part still draws with this sheet
      m.map.dispose(); m.emissiveMap?.dispose();
      if (card) card.away = true;
    }
  }

  // Snow and rain change the parts' materials one after another. Once all those in view have changed, so does their page.
  function* repaint(page) {
    const look = paint(page);
    if (!look) return;
    const stand = Object.assign(new THREE.Mesh(page.mesh.geometry, look.m), { isBatchedMesh: true, receiveShadow: true, _matricesTexture: page.places, _indirectTexture: page.order, _colorsTexture: null });
    pending = { made: [], material: look.m };
    yield* ready(stand);
    pending = null;
    if (!pages.includes(page)) return look.m.dispose();
    const old = page.mesh.material; page.mesh.material = look.m; page.text = look.text; page.ready = look.ready; old.dispose();
    for (const e of page.items) if (!page.ready.includes(e)) give(e, false);
  }

  function run(steps, done) {
    let hold = false;
    const step = () => {
      const t0 = performance.now();
      try {
        do { const r = steps.next(); if (r.done) { job = null; done?.(r.value); return; } hold = !!r.value; } while (!hold && performance.now() - t0 < SLICE);
      } catch (e) { job = null; enabled = false; reset(); console.warn('Gangnam blocks', e); return; }
      requestAnimationFrame(resume);
    };
    const resume = () => { if (job === step) step(); };
    job = step;
    requestAnimationFrame(resume);
  }
  function reset() {
    job = null;
    if (pending) {
      for (const p of pending.made) drop(p);
      pending.texture?.dispose();
      pending.material?.dispose();
      pending = null;
    }
    for (const p of pages) drop(p);
    pages = []; sheets?.tex.dispose(); sheets = null; seen = '';
  }

  function tick(now = performance.now()) {
    if (dead || paused) return;
    const list = find();
    if (enabled && !list.length && (job || pages.length || sheets)) return reset();
    const key = list.map(o => o.uuid).join();
    for (const p of pages) for (const e of p.items) if (e.mesh.parent) {
      give(e, enabled && p.ready.includes(e) && fits(e.mesh));
      const s = e.mesh.geometry.attributes.aSoil, to = p.mesh.geometry.attributes.aSoil; // measured one block a second (hero-signs.js)
      if (s && to && (s !== e.soil || s.version !== e.soilVersion)) {
        to.array.set(s.array, e.base);
        to.addUpdateRange(e.base, s.count); to.needsUpdate = true;
        e.soil = s; e.soilVersion = s.version;
      }
    }
    if (key !== seen) { seen = key; since = now; return; }
    if (job || !enabled) return;
    const has = new Set(pages.flatMap(p => p.items.map(e => e.mesh)));
    if (list.length && now - since > WAIT && (pages.tried !== key) && list.some(o => !has.has(o))) { pages.tried = key; const tried = key; return run(build(list), r => { finish(r); if (!r.table.retry) pages.tried = tried; }); }
    const stale = pages.find(p => {
      const text = e => read(e.mesh.material).text, shown = p.items.filter(inView);
      return shown.length && text(shown[0]) !== p.text && shown.every(e => text(e) === text(shown[0])) || p.items.some(e => !p.ready.includes(e) && text(e) === p.text);
    });
    if (stale) run(repaint(stale));
  }
  // Stop the next packing step even if the driver takes minutes to return.
  const lost = () => { paused = true; reset(); };
  const restored = () => { reset(); paused = false; };
  renderer.domElement.addEventListener?.('webglcontextlost', lost);
  renderer.domElement.addEventListener?.('webglcontextrestored', restored);
  const api = globalThis.__koopBlocks = {
    tick, get pages() { return pages; }, set whole(on) { whole = !!on; }, get busy() { return !!job; },
    get enabled() { return enabled; }, set enabled(on) { enabled = !!on; if (!on) for (const p of pages) { p.live = false; for (const e of p.items) give(e, false); } else for (const p of pages) { p.live = true; for (const e of p.items) give(e, p.ready.includes(e) && fits(e.mesh)); } },
    dispose() {
      if (dead) return;
      dead = true;
      renderer.domElement.removeEventListener?.('webglcontextlost', lost);
      renderer.domElement.removeEventListener?.('webglcontextrestored', restored);
      reset();
      if (globalThis.__koopBlocks === api) delete globalThis.__koopBlocks;
    },
  };
  return api;
}

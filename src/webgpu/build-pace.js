// A new object costs time in the frame that first draws it. A new kind needs a shader, which Three makes on the spot,
// and even one with a known shader sends its shape and pictures to the card. Arriving in a new street could ask for
// hundreds at once. In the running game a frame gives new objects a few milliseconds and megabytes. What does not fit
// is left out of the picture and has its turn in the next frames.
const BUDGET = 4; // ms a frame. One object always gets through, however long it takes.
const MOST = 8 << 20; // bytes a frame, likewise
// Where frames are long anyway, 4 ms of each would keep a street without its lamps for minutes. New objects then get this
// share of the time: 7 ms at 20 frames a second. The shorter of the last two frames counts, so one stall does not make another.
const SHARE = .15, WIDEST = 12;

export function paceBuilds(renderer, budget = BUDGET, most = MOST) {
  const { _nodes: nodes, _objects: objects, _geometries: geometries, _pipelines: pipelines, backend } = renderer;
  // Objects left out so far. Three named each kind of shader when it first met the object. A mesh that got its colours
  // while it waited would store the coloured shader under the plain name, and the next plain mesh would fail with it.
  const waiting = new Set();
  const built = o => !!(o._nodeBuilderState || nodes.get(o).nodeBuilderState);
  // Three makes a new entry for an object whose material changed. The object is on the screen, so leaving it out for a
  // frame would show as a flicker. The entry it had is either thrown away just before, or belongs to a material that the
  // object no longer has. Only the material counts: when the lamps change, all objects change, and take turns.
  const entries = new WeakMap();
  let leaving = null;
  const follows = o => {
    const same = p => p.context === o.context && p.koopPass === o.koopPass && p.lightsNode === o.lightsNode && p.initialNodesCacheKey === o.initialNodesCacheKey;
    if (leaving?.object === o.object && same(leaving)) return true;
    const now = o.object.material;
    for (const p of entries.get(o.object) || []) {
      const m = p._sourceMaterial || p.material;
      if ((Array.isArray(now) ? !now.includes(m) : now !== m) && same(p) && built(p)) return true;
    }
    return false;
  };
  // Without a shader an object holds nothing on the graphics card. Three would make its bindings only to free them,
  // and with them the camera and the lights that all others share. An object or a shape thrown away while its shader was
  // compiled ahead was built once more on the spot, without the outputs of the world. So such an object is just forgotten.
  const create = objects.createRenderObject;
  objects.createRenderObject = function (...args) {
    const o = create.apply(this, args), free = o.onDispose, pass = args[10];
    o.koopPass = pass; o.koopFollows = follows(o);
    leaving = null;
    let known = entries.get(o.object);
    if (!known) entries.set(o.object, known = new Set());
    known.add(o);
    o.onDispose = () => {
      known.delete(o);
      if (built(o)) { leaving = o; return free(); }
      objects.getChainMap(pass).delete(o.getChainArray());
      objects._renderObjects.delete(o);
    };
    return o;
  };
  // The same for its shape: the lists a shader makes for itself cannot be there yet.
  const strip = geometries.deleteNodeAttributes;
  geometries.deleteNodeAttributes = function (o) { if (built(o)) strip.call(this, o); };

  let begun = 0, gap = 0, wide = 1; // when this frame began, how long the last one took, how much wider the limits are
  let spent = 0, bytes = 0, world = 0, all = 0; // of this frame. world: new objects without the shadows
  let late = false, was = false; // something other than a shadow waits, in this frame and in the last one
  let depth = 0, since = 0, sent = 0, starts = false; // of the object being drawn
  // Three asks for the shader of an object once, when it first draws it.
  const ask = nodes.getForRender, build = backend.createRenderPipeline;
  nodes.getForRender = function (...args) { starts = true; return ask.apply(this, args); };
  backend.createRenderPipeline = function (...args) { starts = true; return build.apply(this, args); };
  const { createAttribute, updateTexture } = backend, isGPU = backend.isWebGPUBackend === true;
  backend.createAttribute = function (attribute, ...more) {
    const a = attribute.isInterleavedBufferAttribute ? attribute.data : attribute, had = isGPU && this.get(a).buffer;
    createAttribute.call(this, attribute, ...more);
    // Asking a shape for its numbers may fetch them from the disk (public/lib/geometry-rest.js), so the card is asked.
    if (depth) sent += !isGPU ? a.array.byteLength : had ? 0 : this.get(a).buffer?.size || 0;
  };
  backend.updateTexture = function (texture, options) {
    if (depth) {
      // pictures.js sends a picture that several textures share only once.
      const { image, mipmaps, source } = texture, known = renderer.shares?.pictureOf(texture);
      if (known?.version !== source.version) sent += mipmaps?.length ? mipmaps.reduce((n, m) => n + (m.data?.byteLength || 0), 0) : image?.data?.byteLength ?? options.width * options.height * (options.depth || 1) * 4;
    }
    return updateTexture.call(this, texture, options);
  };
  // An object that changed to a shader which another one has asked for a moment ago cannot wait for it either.
  if (isGPU) {
    const choose = pipelines.updateForRender;
    pipelines.updateForRender = function (o) {
      choose.call(this, o);
      if (!o.koopFollows) return;
      o.koopFollows = false;
      if (!this.isReady(o)) backend.createRenderPipeline(o, null);
    };
  }
  return {
    on: false, skipped: 0, budget, most, share: SHARE,
    // For tests: what new objects took in this frame.
    get took() { return { objects: all, bytes, spent }; },
    next(scenes) {
      for (const o of waiting) if (objects._renderObjects.has(o) && !built(o) && o.initialCacheKey !== o.getCacheKey()) o.dispose();
      waiting.clear(); leaving = null;
      const now = performance.now(), took = begun ? now - begun : 0;
      wide = Math.max(1, Math.min(WIDEST, Math.min(took, gap) * this.share / BUDGET)); begun = now; gap = took;
      spent = bytes = world = all = 0; was = late; late = false; this.skipped = 0; this.scenes = scenes;
    },
    // Asked before an object is drawn, with the arguments of _renderObjectDirect.
    waits(object, material, scene, camera, lights, group, clipping, pass) {
      // Stills drawn aside, such as portraits, are taken once and must be complete.
      if (!this.on || !this.scenes.includes(scene)) return false;
      // Shadows are drawn first. They get half while things wait, or those would come after all shadows.
      const shadow = material.isShadowPassMaterial === true, part = (shadow && was ? .5 : 1) * wide;
      if (!(shadow ? all : world) || spent < this.budget * part && bytes < this.most * part) return false;
      const o = objects.get(object, material, scene, camera, lights, renderer._currentRenderContext, clipping, pass);
      if (built(o) || o.koopFollows) return false;
      waiting.add(o);
      if (!shadow) late = true;
      this.skipped++;
      return true;
    },
    // Around the drawing of an object that does not wait. False for the steps over the whole picture: the first of them
    // draws the world inside itself, and all of it would count as one object.
    begin(scene) {
      if (!this.on || !this.scenes.includes(scene)) return false;
      if (!depth++) { since = performance.now(); sent = 0; starts = false; }
      return true;
    },
    end(material) {
      if (--depth || !starts) return;
      spent += performance.now() - since; bytes += sent; all++;
      if (material.isShadowPassMaterial !== true) world++;
    },
  };
}

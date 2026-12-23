// A new kind of object needs a shader, and Three makes it in the middle of the frame that first draws the object.
// Arriving in a new street could ask for a hundred at once. In the running game a frame gets a few milliseconds for
// this. What does not fit is left out of the picture and has its turn in the next frames.
const BUDGET = 6; // ms a frame. One shader always gets through, however long it takes.

export function paceBuilds(renderer, budget = BUDGET) {
  const { _nodes: nodes, _objects: objects, _geometries: geometries, backend } = renderer;
  // Objects left out so far. Three named each kind of shader when it first met the object. A mesh that got its colours
  // while it waited would store the coloured shader under the plain name, and the next plain mesh would fail with it.
  const waiting = new Set();
  const built = o => !!(o._nodeBuilderState || nodes.get(o).nodeBuilderState);
  // Without a shader an object holds nothing on the graphics card. Three would make its bindings only to free them,
  // and with them the camera and the lights that all others share. An object or a shape thrown away while its shader was
  // compiled ahead was built once more on the spot, without the outputs of the world. So such an object is just forgotten.
  const create = objects.createRenderObject;
  objects.createRenderObject = function (...args) {
    const o = create.apply(this, args), free = o.onDispose, pass = args[10];
    o.onDispose = () => {
      if (built(o)) return free();
      objects.getChainMap(pass).delete(o.getChainArray());
      objects._renderObjects.delete(o);
    };
    return o;
  };
  // The same for its shape: the lists a shader makes for itself cannot be there yet.
  const strip = geometries.deleteNodeAttributes;
  geometries.deleteNodeAttributes = function (o) { if (built(o)) strip.call(this, o); };
  let spent = 0;
  const timed = (host, name) => {
    const make = host[name];
    host[name] = function (...args) {
      const t = performance.now();
      try { return make.apply(this, args); } finally { spent += performance.now() - t; }
    };
  };
  // Building runs inside getForRender. Known shaders come back at once and cost nothing here.
  timed(nodes, 'getForRender'); timed(backend, 'createRenderPipeline');
  return {
    on: false, skipped: 0,
    next(scenes) {
      for (const o of waiting) if (objects._renderObjects.has(o) && !built(o) && o.initialCacheKey !== o.getCacheKey()) o.dispose();
      waiting.clear();
      spent = 0; this.skipped = 0; this.scenes = scenes;
    },
    // Asked before an object is drawn, with the arguments of _renderObjectDirect.
    waits(object, material, scene, camera, lights, group, clipping, pass) {
      // Stills drawn aside, such as portraits, are taken once and must be complete.
      if (!this.on || spent < budget || !this.scenes.includes(scene)) return false;
      const o = objects.get(object, material, scene, camera, lights, renderer._currentRenderContext, clipping, pass);
      if (built(o) || nodes.nodeBuilderCache.has(o.initialCacheKey)) return false;
      waiting.add(o);
      this.skipped++;
      return true;
    },
  };
}

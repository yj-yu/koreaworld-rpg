// Two things that Three's node renderer keeps in memory for good and the game cannot afford.

// 1. A shader builder leaves its notes on every node it visited, about half a megabyte for a wall. Some nodes keep
// a way back to their builder, so the notes stay alive with the material. Nothing reads them once the shader exists.
const empty = v => v instanceof Set ? new Set() : v instanceof WeakMap ? new WeakMap() : Array.isArray(v) ? [] : typeof v === 'string' ? null : {};
const NOTES = ['nodes', 'sequentialNodes', 'updateNodes', 'updateBeforeNodes', 'updateAfterNodes', 'hashNodes', 'vertexShader', 'fragmentShader', 'flowNodes', 'flowCode',
  'uniforms', 'structs', 'types', 'bindings', 'bindGroups', 'attributes', 'bufferAttributes', 'varyings', 'codes', 'vars', 'declarations', 'chaining', 'stacks', 'flowsData'];
export function forgetBuilders(nodes) {
  const make = nodes._createNodeBuilderState;
  nodes._createNodeBuilderState = function (builder) {
    const state = make.call(this, builder);
    for (const k of NOTES) if (builder[k]) builder[k] = empty(builder[k]);
    for (const c of [builder.cache, builder.globalCache]) c.nodesData = new WeakMap();
    return state;
  };
}

// 2. The game drops its copy of large still meshes in onUpload, which Three calls in WebGLRenderer only. Here a mesh
// may still be repacked by ports/life-buffers.js when it is first drawn, so the copy goes a little later.
const WAIT = 4000; // ms
export function releaseUploads(attributes, now = () => performance.now()) {
  const update = attributes.update, queue = [];
  attributes.update = function (attribute, type) {
    const known = this.has(attribute) && this.get(attribute).version !== undefined;
    // 3. Three sends anything marked as often changed to the GPU for every draw, changed or not. WebGLRenderer looks at
    // the version only. At Gangnam it was 15 MB in 190 parts a frame, a third of the time the renderer took.
    if (known && this.get(attribute).version >= attribute.version) return;
    update.call(this, attribute, type);
    if (!known && Object.hasOwn(attribute, 'onUploadCallback')) queue.push([now() + WAIT, attribute]);
  };
  return () => { while (queue.length && queue[0][0] <= now()) queue.shift()[1].onUploadCallback(); };
}

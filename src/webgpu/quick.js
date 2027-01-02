// The same work as Three does for each draw, with the questions asked once.
//
// Before a draw Three finds the entry of an object through four maps, asks every node of its shader whether it is due,
// and compares every value and picture the shader reads. Most answers are the same for all objects of a picture, or
// never change once the shader is built. On a phone that was about half of the script time of a picture. Here the
// answers that cannot change are kept with the shader. Whatever has really changed is still handled by Three itself.

import { RenderObjectRefreshType, Vector4 } from 'three/webgpu';

// Entries of an object: the ones it is drawn with, one to four, in a short list instead of a chain of maps.
class ShortMap {
  lists = new WeakMap();
  get(keys) {
    const list = this.lists.get(keys[0]);
    if (list) for (let i = 0; i < list.length; i++) {
      const e = list[i], k = e.keys;
      if (k[1] === keys[1] && k[2] === keys[2] && k[3] === keys[3] && k[4] === keys[4]) return e.value;
    }
  }
  set(keys, value) {
    let list = this.lists.get(keys[0]);
    if (!list) this.lists.set(keys[0], list = []);
    const at = this.find(list, keys);
    // The object itself is the key of the outer map, so it is not held here.
    const e = { keys: [null, ...keys.slice(1)], value };
    if (at < 0) list.push(e); else list[at] = e;
    return this;
  }
  delete(keys) {
    const list = this.lists.get(keys[0]), at = list ? this.find(list, keys) : -1;
    if (at < 0) return false;
    list.splice(at, 1);
    return true;
  }
  find(list, keys) { return list.findIndex(({ keys: k }) => k[1] === keys[1] && k[2] === keys[2] && k[3] === keys[3] && k[4] === keys[4]); }
}

const isBuffer = b => b.isNodeUniformsGroup === true || b.isNodeUniformBuffer === true;
const nodeOf = binding => binding.isNodeUniformsGroup ? binding.uniforms.map(u => u.nodeUniform.node) : [binding.nodeUniform?.node || binding.nodeUniform || binding.textureNode];
const kindOf = u => u.isNumberUniform ? 1 : u.isVector2Uniform ? 2 : u.isVector3Uniform ? 3 : u.isVector4Uniform ? 4 : u.isColorUniform ? 5 : 0;

const centre = new Vector4();
// Lists one object, with its distance for the sorting.
export function push(pipe, o, camera, order, items, clipping) {
  if (pipe.isCulled(o, camera)) return;
  const { geometry, material } = o;
  if (o.isSprite) centre.setFromMatrixPosition(o.matrixWorld).applyMatrix4(pipe._projScreenMatrix);
  else {
    if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
    centre.copy(geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(pipe._projScreenMatrix);
  }
  if (!Array.isArray(material)) { if (material.visible) pipe.pushRenderItem(items, o, geometry, material, order, centre.z, null, clipping); return; }
  for (const g of geometry.groups) { const m = material[g.materialIndex]; if (m?.visible) pipe.pushRenderItem(items, o, geometry, m, order, centre.z, g, clipping); }
}

export function quicken(renderer, still, again) {
  const { _nodes: nodes, _objects: objects, _bindings: bindings, _pipelines: pipelines, _geometries: geometries, _attributes: attributes, _textures: textures, backend } = renderer, pipe = renderer.drawingPipeline, quick = { off: false, drawn: 0, written: 0 }, { FULL, SHARED } = RenderObjectRefreshType;
  latest = quick;
  const chains = {}, { info } = renderer;
  // A second picture on the same renderer, as in the tests, starts from Three's own functions again.
  const kept = [[nodes, 'updateForRender'], [objects, 'getChainMap'], [objects, 'createRenderObject'], [objects, 'dispose'], [bindings, 'updateForRender'], [bindings, 'updateSharedForRender'],
    [pipelines, 'updateForRender'], [pipelines, 'isReady'], [pipe, 'project'], [textures, '_destroyTexture'], [renderer, '_renderObjectDirect']].map(([on, name]) => [on, name, Object.getOwnPropertyDescriptor(on, name)]);
  quick.undo = () => { for (const [on, name, was] of kept) if (was) Object.defineProperty(on, name, was); else delete on[name]; };
  objects.getChainMap = (pass = 'default') => chains[pass] ||= new ShortMap();
  // Whether an object has other points now than the ones it was built with. The names are the same each time.
  const build = objects.createRenderObject;
  let direct = false;
  objects.createRenderObject = function (...args) {
    const o = build.apply(this, args);
    if (!direct) {
      direct = true;
      const kind = Object.getPrototypeOf(o), asked = Object.getOwnPropertyDescriptor(kind, 'needsGeometryUpdate').get;
      Object.defineProperty(kind, 'needsGeometryUpdate', { configurable: true, get() {
        const { geometry, attributesId: ids } = this;
        // A shape that was thrown away and sent again has no list to compare with. Its points may be of another kind now (a village that
        // was fitted to the ground has floats for whole numbers), and the old shader would read them as huge triangles across the city.
        if (this.attributes === null) return asked.call(this) || this.initialGeometryCacheKey !== this.getGeometryCacheKey();
        if (latest.off || geometry !== this.object.geometry) return asked.call(this);
        if (this.koopIds !== ids) { this.koopIds = ids; this.koopNames = Object.keys(ids); this.koopOwn = this.getNodeBuilderState().nodeAttributes.some(a => a.node?.attribute); }
        for (const name of this.koopNames) {
          const a = geometry.attributes[name];
          if (a === undefined || (a.isInterleavedBufferAttribute === true ? a.data.uuid : a.id) !== ids[name]) return true;
        }
        return this.koopOwn && asked.call(this);
      } });
    }
    return o;
  };
  const forget = objects.dispose;
  objects.dispose = function () { forget.call(this); for (const k in chains) delete chains[k]; };

  // Nodes that are due once per picture or frame get a place in a table. `turn` counts the changes of picture, also back
  // to an outer one after a picture drawn within it, since the inner one has overwritten the camera and so on.
  let slots = 0, turn = 0, lastRender = -1, lastFrame = -1, done = new Int32Array(1024);
  const places = new WeakMap(), plans = new WeakMap();
  function planOf(state) {
    let p = plans.get(state); if (p) return p;
    const shared = new Set(), own = new Set();
    for (const g of state.bindings) for (const b of g.bindings) for (const n of nodeOf(b)) if (n) (b.groupNode.shared === true ? shared : own).add(n.id);
    p = { due: [], at: [], each: [], common: [], turn: -1 };
    for (const n of state.updateNodes) {
      const type = n.getUpdateType();
      if (type === 'object') {
        p.each.push(n);
        // A value only this object reads is of no use to the values all share.
        const id = (n.node || n.uniformNode || n).id;
        if (!own.has(id) || shared.has(id)) p.common.push(n);
      } else {
        let at = places.get(n);
        if (at === undefined) { places.set(n, at = ++slots); if (at >= done.length) { const more = new Int32Array(done.length * 2); more.set(done); done = more; } }
        p.due.push(n); p.at.push(at);
      }
    }
    if (state.observer) ease(state.observer);
    plans.set(state, p);
    return p;
  }
  const note = frame => { if (frame.renderId !== lastRender || frame.frameId !== lastFrame) { lastRender = frame.renderId; lastFrame = frame.frameId; turn++; } };
  function values(o, all) {
    const frame = nodes.getNodeFrameForRender(o), p = planOf(o.getNodeBuilderState());
    note(frame);
    if (p.turn !== turn) {
      p.turn = turn;
      const { due, at } = p;
      for (let i = 0; i < due.length; i++) if (done[at[i]] !== turn) { done[at[i]] = turn; frame.updateNode(due[i]); }
    }
    const list = all ? p.each : p.common;
    for (let i = 0; i < list.length; i++) { const n = list[i]; n.updateReference(frame); n.update(frame); }
  }

  // Of a block of values only those that differ are handed to Three.
  const blocks = new WeakMap();
  function write(block) {
    let k = blocks.get(block);
    if (!k) blocks.set(block, k = Uint8Array.from(block.uniforms, kindOf));
    const a = block.values, list = block.uniforms;
    let changed = false;
    for (let i = 0; i < list.length; i++) {
      const u = list[i], v = u.nodeUniform.value, at = u.offset;
      switch (k[i]) {
        case 1: if (a[at] === v) continue; break;
        case 2: if (a[at] === v.x && a[at + 1] === v.y) continue; break;
        case 3: if (a[at] === v.x && a[at + 1] === v.y && a[at + 2] === v.z) continue; break;
        case 4: if (a[at] === v.x && a[at + 1] === v.y && a[at + 2] === v.z && a[at + 3] === v.w) continue; break;
        case 5: if (a[at] === v.r && a[at + 1] === v.g && a[at + 2] === v.b) continue; break;
      }
      if (block.updateByType(u)) changed = true;
    }
    return changed;
  }
  // Long lists (lamps, copies of a mesh, bones) carry no mark of a change, so what was sent last is kept beside them.
  const sent = new WeakMap();
  function sameAsSent(binding) {
    const now = binding.buffer;
    if (!(now instanceof Float32Array) || now.length > 4096 || binding.updateRanges.length) { sent.delete(binding); return false; }
    const last = sent.get(binding);
    // An object that comes back has a new buffer on the graphics chip, or a new place in a shared one (shareBlocks in memory.js):
    // the renderer's note about it is new either way.
    const note = backend.get(binding);
    if (!last || last.from !== now || last.note !== note) { sent.set(binding, { from: now, note, copy: now.slice() }); return false; }
    // A list may say how much of it is in use, see light/motion.js. The rest is not looked at and not sent.
    const { copy } = last, used = (binding.nodeUniform.node || binding.nodeUniform).koopUsed ?? copy.length;
    let i = 0;
    while (i < used && copy[i] === now[i]) i++;
    if (i === used) return true;
    copy.set(now.subarray(i, used), i);
    if (used < copy.length) binding.addUpdateRange(0, used);
    return false;
  }
  function send(b) {
    if (b.isNodeUniformsGroup ? write(b) : !sameAsSent(b)) backend.updateBinding(b);
    if (b.updateRanges.length > 0) b.clearUpdateRanges();
  }
  const versions = new WeakMap();
  function sendShared(group) {
    // The members of a shared group stand in one group of values and are due together.
    const { version } = group.bindings[0].groupNode;
    if (versions.get(group) === version) return;
    versions.set(group, version);
    for (const b of group.bindings) send(b);
  }
  const plain = new WeakMap(); // groups this file understands: values and pictures that are only read
  const known = group => {
    let k = plain.get(group);
    if (k === undefined) plain.set(group, k = group.bindings.every(b => b.groupNode && (isBuffer(b) || b.isSampler && b.textureNode && !b.store && b.groupNode.shared !== true)));
    return k;
  };
  function samePictures(group) {
    for (const b of group.bindings) if (b.isSampler) {
      const t = b.textureNode.value;
      if (b.texture !== t || b.version !== t.version || t.isStorageTexture || t.isExternalTexture || t.isVideoTexture) return false;
    }
    return true;
  }

  // A picture may be thrown away and sent again in another size between two draws (lib/picture-stream.js). The groups that
  // held it are noted, since a calm material is not looked at in every picture.
  let gone = 0;
  const lost = new WeakMap(), destroy = textures._destroyTexture;
  textures._destroyTexture = function (texture) {
    const groups = this.has(texture) && this.get(texture).bindGroups;
    if (groups && groups.size) { gone++; for (const g of groups) lost.set(g, gone); }
    destroy.call(this, texture);
  };
  const lostOne = (o, since) => { for (const g of o.getBindings()) if (lost.get(g) > since) return true; return false; };

  // What an object needs is known before pictures inside of it are drawn, so the answer stays with the object.
  const needs = nodes.needsRefresh;
  nodes.needsRefresh = o => { const type = needs.call(nodes, o); o.koopShared = type === SHARED; o.koopStill = type !== FULL; keep(o); return type; };
  const bound = o => { if (o.koopBound === true) return o.getBindings(); o.koopBound = true; return bindings.getForRender(o); };
  const slow = { nodes: nodes.updateForRender, all: bindings.updateForRender, shared: bindings.updateSharedForRender };
  nodes.updateForRender = function (o) { quick.off ? slow.nodes.call(this, o) : values(o, o.koopShared !== true); };
  bindings.updateForRender = function (o) {
    if (quick.off) return slow.all.call(this, o);
    const groups = bound(o);
    for (const g of groups) {
      if (!known(g) || !samePictures(g)) this._update(g, groups);
      else if (g.bindings[0].groupNode.shared === true) sendShared(g);
      else for (const b of g.bindings) if (!b.isSampler) send(b);
    }
  };
  bindings.updateSharedForRender = function (o) {
    if (quick.off) return slow.shared.call(this, o);
    for (const g of bound(o)) if (g.bindings[0].groupNode?.shared === true) known(g) ? sendShared(g) : slow.shared.call(this, o);
  };

  // What an object looked like when its values were last asked for. While all of it is the same, a draw needs no
  // question to Three at all. Everything Three compares is compared here too, only without the search for it.
  const settings = new WeakMap();
  // Things that are the same for all objects of a picture: size, sky, shadow maps. Once for each picture.
  function settingOf(o) {
    // Targets of one kind share a context in Three, so the target is what tells pictures apart.
    const { observer } = o.getNodeBuilderState(), target = observer.getOutputTarget(renderer), id = nodes.nodeFrame.renderId;
    // A quad that clears a shadow box first is a scene of its own. Without its own place here, it would undo what is known
    // of the casters in every picture.
    let scenes = settings.get(target);
    if (!scenes) settings.set(target, scenes = new WeakMap());
    let c = scenes.get(o.scene);
    if (!c) scenes.set(o.scene, c = { turn: -1, stamp: 0, was: [], thrown: 0 });
    if (c.turn === id) return c;
    c.turn = id; c.thrown = o._geometries.attributes.disposeVersion;
    const { environment: sky, environmentIntensity: bright, environmentRotation: turned } = o.scene;
    const now = [o.context.width, o.context.height, sky, sky ? sky.version : 0, sky ? observer.getTextureData(sky)._version : 0, bright, turned.x, turned.y, turned.z, renderer.getMRT()];
    for (const l of observer.getLights(o.lightsNode, id)) now.push(l.map, l.cacheVersion, l.shadowMapWidth, l.shadowMapHeight);
    if (now.length !== c.was.length || now.some((v, i) => v !== c.was[i])) { c.was = now; c.stamp++; }
    return c;
  }
  // One picture drawn into two targets in turn, as the blur of the glow is: other values, nothing else.
  const alike = (k, now) => k.setting.stamp === k.settingStamp && now.was.length === k.setting.was.length && now.was.every((v, i) => v === k.setting.was[i]);
  // Shapes are thrown away all the time while the city streams. That matters to an object only if it draws with one of
  // the lists that went with them.
  const holds = a => attributes.has(a) && backend.has(a.isInterleavedBufferAttribute === true ? a.data : a);
  const onCard = (o, k) => o.attributes.every(holds) && (k.index === null || holds(k.index));
  const versionOf = a => a.isInterleavedBufferAttribute === true ? a.data.version : a.version;
  function keep(o) {
    const { object, geometry, material } = o;
    let k = o.koopKeep;
    if (k === undefined) {
      const state = o.getNodeBuilderState(), s = still.studyOf(o);
      const odd = !state.observer || object.center || state.updateAfterNodes.length;
      o.koopKeep = k = odd ? null : { study: s, entry: s.why ? { stamp: 0 } : still.entryOf(s, material), plan: planOf(state), data: state.observer.getMaterialData(material), world: new Float64Array(16), names: null, list: [], versions: [],
        data2: 0, stamp: -1, setting: null, settingStamp: -1, thrown: 0, gone: 0, passed: [], geometry: null, index: null, indexVersion: 0, version: 0, source: null, copies: null, copiesVersion: 0, tints: null, tintsVersion: 0, tables: [0, 0, 0], shape: false };
    }
    if (k === null) return;
    if (o.lightsNode === null || o.context === null) { k.geometry = null; return; }
    k.setting = settingOf(o); k.settingStamp = k.setting.stamp; k.thrown = k.setting.thrown; k.gone = gone;
    k.data2 = k.data._version; k.stamp = k.entry.stamp; k.version = material.version;
    const source = renderer._currentSourceMaterial; k.source = source === null ? 0 : source.version;
    if (source !== null) for (let i = 0; i < PASSED.length; i++) k.passed[i] = material[PASSED[i]];
    const e = object.matrixWorld.elements; for (let i = 0; i < 16; i++) k.world[i] = e[i];
    if (k.geometry !== geometry || k.names === null) { k.geometry = geometry; k.names = Object.keys(geometry.attributes); }
    k.list.length = k.versions.length = 0;
    for (const name of k.names) { const a = geometry.attributes[name]; if (a) { k.list.push(a); k.versions.push(versionOf(a)); } else k.names = null; if (k.names === null) { k.geometry = null; return; } }
    k.index = geometry.index; k.indexVersion = k.index === null ? 0 : k.index.version;
    if (object.isInstancedMesh === true) { k.copies = object.instanceMatrix; k.copiesVersion = k.copies.version; k.tints = object.instanceColor; k.tintsVersion = k.tints ? k.tints.version : 0; }
    if (object.isBatchedMesh === true) { k.tables[0] = object._matricesTexture.version; k.tables[1] = object._colorsTexture ? object._colorsTexture.version : 0; k.tables[2] = object._indirectTexture.version; }
  }
  // SAME: nothing differs. VALUES: it moved, or a value of it is another one, so its values are written again.
  // OTHER: it has another shape or shader, or was thrown away. That is for Three.
  const SAME = 0, VALUES = 1, OTHER = 2;
  function compare(o, k, object, material) {
    const { geometry } = object;
    if (geometry !== k.geometry || geometry !== o.geometry || o.attributes === null || o.koopReady === undefined || o.koopReady !== o.pipeline || k.version !== material.version || o.version !== material.version) return OTHER;
    const source = renderer._currentSourceMaterial;
    if (k.source !== (source === null ? 0 : source.version)) return OTHER;
    const mixed = source !== null && PASSED.some((name, i) => material[name] !== k.passed[i]);
    const { names, list, versions } = k, a = geometry.attributes;
    let found = SAME;
    for (let i = 0; i < names.length; i++) { if (a[names[i]] !== list[i]) return OTHER; if (versionOf(list[i]) !== versions[i]) found = VALUES; }
    const { index } = geometry;
    if (index !== k.index || index !== null && index.version !== k.indexVersion) found = VALUES;
    if (object.isInstancedMesh === true) {
      const m = object.instanceMatrix, c = object.instanceColor;
      if (m !== k.copies || c !== k.tints) return OTHER;
      if (m.version !== k.copiesVersion || c && c.version !== k.tintsVersion) found = VALUES;
    }
    k.shape = found === VALUES;
    if (mixed || found === VALUES) return VALUES;
    const e = object.matrixWorld.elements, w = k.world;
    for (let i = 0; i < 16; i++) if (e[i] !== w[i]) return VALUES;
    if (object.isBatchedMesh === true && (object._matricesTexture.version !== k.tables[0] || (object._colorsTexture ? object._colorsTexture.version : 0) !== k.tables[1] || object._indirectTexture.version !== k.tables[2])) return VALUES;
    return SAME;
  }
  // The material, once for each picture. One that has been the same for a while is looked at in every fourth picture:
  // a lamp that is switched on may then light up a twentieth of a second later.
  function sameLook(o, k, material) {
    const { data, entry } = k, id = nodes.nodeFrame.renderId;
    const l = entry.look ||= { turn: -1, calm: 0, wait: 0 }, lent = renderer._currentSourceMaterial !== null;
    if (l.turn !== id) {
      l.turn = id;
      if (l.wait > 0) l.wait--;
      else {
        const { stamp } = entry;
        const same = sameMaterial(data, material, lent);
        // The values are noted here, so that this picture writes them and the next one finds them unchanged.
        if (!same) { take(data, material, o.getNodeBuilderState().observer); entry.stamp++; }
        l.calm = still.stampOf(k.study, entry, material) === stamp ? l.calm + 1 : 0;
        if (l.calm > 8) l.wait = 3;
      }
    }
    return (lent || data._version === k.data2) && entry.stamp === k.stamp;
  }
  // Two answers that hold for a whole picture: the name of its lights and sky (with and without shadows on the object)
  // and its setting.
  let pictureTurn = -1, pictureLights = null, setting = null;
  const names = [undefined, undefined];
  function otherShader(o) {
    if (pictureTurn !== turn || pictureLights !== o.lightsNode) { pictureTurn = turn; pictureLights = o.lightsNode; setting = settingOf(o); names[0] = names[1] = undefined; }
    const at = o.object.receiveShadow ? 1 : 0;
    return (names[at] ??= o.getDynamicCacheKey()) !== o.initialNodesCacheKey || o.clippingContext !== null && o.clippingNeedsUpdate;
  }
  // Draws an object that Three has drawn before. Says no when Three has to look at it again.
  quick.draw = (object, material, scene, camera, lights, group, clipping, pass) => {
    if (quick.off || still.off || renderer._currentRenderBundle !== null) return false;
    const chain = chains[pass === undefined ? 'default' : pass], found = chain && chain.lists.get(object);
    if (found === undefined) return false;
    const context = renderer._currentRenderContext, source = renderer._currentSourceMaterial;
    let o = null;
    for (let i = 0; i < found.length; i++) { const { keys } = found[i]; if (keys[1] === material && keys[2] === context && keys[3] === lights && (keys[4] || null) === source) { o = found[i].value; break; } }
    if (o === null || !o.koopKeep || o.clippingContext !== clipping || again.all(o)) return false;
    const k = o.koopKeep;
    let what = compare(o, k, object, material);
    if (what === OTHER) return false;
    o.camera = camera;
    const frame = nodes.getNodeFrameForRender(o);
    note(frame);
    if (otherShader(o)) return false;
    if (setting !== k.setting) { if (!alike(k, setting)) return false; what = VALUES; } else if (setting.stamp !== k.settingStamp) return false;
    if (k.thrown !== setting.thrown) { if (onCard(o, k)) k.thrown = setting.thrown; else { what = VALUES; k.shape = true; } }
    if (k.gone !== gone) { if (lostOne(o, k.gone)) what = VALUES; else k.gone = gone; }
    if (k.study.why || what === SAME && again.one(o)) what = VALUES;
    if (!k.study.why && !sameLook(o, k, material)) what = VALUES;
    o.drawRange = object.geometry.drawRange; o.group = group;
    if (what === VALUES) {
      o.koopShared = false;
      nodes.updateBefore(o);
      if (k.shape) geometries.updateForRender(o);
      values(o, true);
      bindings.updateForRender(o);
      keep(o);
      quick.written++;
    } else if (k.plan.turn !== turn) {
      // The first of its shader in this picture brings the values all share up to date.
      nodes.updateBefore(o);
      values(o, false);
      for (const g of o.getBindings()) if (g.bindings[0].groupNode?.shared === true) { if (known(g)) sendShared(g); else { slow.shared.call(bindings, o); break; } }
    } else { const { events } = k.study; for (let i = 0; i < events.length; i++) events[i].update(frame); }
    quick.drawn++;
    backend.draw(o, info);
    return true;
  };

  // The walk through the scene. Half of its thousand parts are hidden and most of the others have no parts of their own,
  // so both are settled before the next step down. Pools of cars and props with no copy in them are not listed.
  const usual = pipe.project;
  const empty = o => o.isInstancedMesh === true && o.count === 0 && renderer.empty?.has(o) && !Object.hasOwn(o, 'onBeforeRender');
  pipe.project = function (o, camera, order, items, clipping) {
    if (quick.off || o.isLOD || o.isLineLoop || o.isBundleGroup || o.isClippingGroup) return usual.call(this, o, camera, order, items, clipping);
    if (o.visible === false) return;
    if (o.layers.test(camera.layers)) {
      if (o.isGroup) order = o.renderOrder;
      else if (o.isLight) items.pushLight(o);
      else if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && !empty(o)) push(this, o, camera, order, items, clipping);
    }
    const { children } = o;
    for (let i = 0; i < children.length; i++) if (children[i].visible !== false) this.project(children[i], camera, order, items, clipping);
  };

  const usualDraw = renderer._renderObjectDirect;
  renderer._renderObjectDirect = function (object, material, scene, camera, lights, group, clipping, pass) {
    if (!quick.draw(object, material, scene, camera, lights, group, clipping, pass)) usualDraw.call(this, object, material, scene, camera, lights, group, clipping, pass);
  };

  // The settings of a pipeline (sides, blending, formats) are compared whenever an object is written again, which is
  // twice a second at least, and when its material says that it changed.
  const { updateForRender: choose, isReady } = pipelines;
  pipelines.updateForRender = function (o) {
    if (quick.off || !o.koopStill || o.koopReady !== o.pipeline || o.koopVersion !== o.material.version) { choose.call(this, o); o.koopReady = undefined; }
  };
  pipelines.isReady = function (o) {
    if (o.koopReady !== undefined) return true;
    const ready = isReady.call(this, o);
    if (ready) { o.koopReady = o.pipeline; o.koopVersion = o.material.version; }
    return ready;
  };
  return quick;
}

// Three reads thirty settings of a material by name to learn that nothing changed. Most are not set at all, and a shader
// built without them takes no notice. The others are looked at directly; any difference goes to Three as before.
const checks = new WeakMap();
function checksOf(data, material) {
  let c = checks.get(data);
  if (!c || c.version !== material.version) {
    c = { version: material.version, names: [] };
    for (const k in data) if (k !== '_renderId' && k !== '_version' && (data[k] !== null || material[k] != null)) c.names.push(k);
    checks.set(data, c);
  }
  return c.names;
}
// All shadows are drawn with one material, which Three gives these settings of each object's own material in turn.
const PASSED = ['alphaTest', 'alphaMap', 'displacementMap', 'displacementScale', 'displacementBias'];
function sameMaterial(data, material, lent) {
  for (const k of checksOf(data, material)) {
    const was = data[k], now = material[k];
    if (was === now || lent === true && PASSED.includes(k)) continue;
    if (was === null || now == null) return false;
    if (was.isColor === true) { if (was.r !== now.r || was.g !== now.g || was.b !== now.b) return false; }
    else if (was.transform === undefined || now.isTexture !== true) { if (was.equals === undefined || !was.equals(now)) return false; }
    else {
      const t = was.transform;
      if (was.id !== now.id || was.version !== now.version || (now.matrixAutoUpdate === true ? t.rotation !== now.rotation || !t.offset.equals(now.offset) || !t.repeat.equals(now.repeat) || !t.center.equals(now.center) : !t.matrix.equals(now.matrix))) return false;
    }
  }
  return true;
}
// Notes the settings a material has now, in the form Three keeps them.
function take(data, material, observer) {
  for (const k of checksOf(data, material)) {
    const now = material[k];
    if (now == null) data[k] = null;
    else if (now.isTexture === true) data[k] = { id: now.id, version: now.version, cacheVersion: observer.getTextureData(now)._version, transform: observer.getTextureTransformData(now) };
    else data[k] = typeof now === 'object' && now.clone !== undefined ? now.clone() : now;
  }
  data._version++;
}
const eased = new WeakSet();
let latest = { off: false }; // the one renderer of the city
function ease(observer) {
  const kind = Object.getPrototypeOf(observer);
  if (eased.has(kind)) return;
  eased.add(kind);
  // Copies that move often are written again in every picture. The game counts up their version when it moves them, as
  // WebGL needs it to, so the usual comparison finds that out.
  const often = kind.hasDynamicInstancing, equals = kind.equals;
  kind.hasDynamicInstancing = function (object) { return latest.off && often.call(this, object); };
  kind.equals = function (o, lights, turn) {
    const data = this.getMaterialData(o.material);
    // A picture that was thrown away also counts as a change, so now and then Three looks itself.
    if (!latest.off && data._renderId !== turn && turn % 16 !== 0 && sameMaterial(data, o.material)) data._renderId = turn;
    return equals.call(this, o, lights, turn);
  };
}


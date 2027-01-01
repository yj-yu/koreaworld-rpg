// Most of the city stands still, but Three writes every value of an object again in each picture as soon as its
// material holds a node, and all materials here do. That took more than half of the script time of a frame.
//
// This finds out once per shader where its values come from. Values that follow the object itself are left to the
// checks Three makes for plain materials (moved, other colour, new geometry). All other values are the same for every
// object of a material, so they are compared once per material and picture. An object is written again only when
// something it uses has changed. A shader with a value of unknown origin keeps the old way.
import { RenderObjectRefreshType, TextureNode } from 'three/webgpu';
import { materialEnvIntensity, materialEnvRotation, materialRefractionRatio, modelNormalMatrix, modelWorldMatrixInverse } from 'three/tsl';

const { FULL, NONE } = RenderObjectRefreshType, OBJECT = 'object';
// Nodes that need no look, because Three itself compares what they are made of. Others can be added by their makers.
// Three hands out nodes behind a proxy, so they are marked, not collected.
export const followsObject = node => { node.koopPlaced = true; return node; };
for (const n of [modelNormalMatrix, modelWorldMatrixInverse, materialEnvIntensity, materialEnvRotation, materialRefractionRatio]) followsObject(n);
// Nodes that ask the material being drawn: read gives the value for one.
export const asksMaterial = (node, read) => { node.koopRead = read; return node; };

// The turn and the flip of a picture belong to the picture. Three makes both values while it builds a shader.
for (const [name, key] of [['_getMatrixUniform', '_matrixUniform'], ['setupUV', '_flipYUniform']]) {
  const make = TextureNode.prototype[name];
  TextureNode.prototype[name] = function (...args) {
    const out = make.apply(this, args), n = this.getBase()[key];
    if (n && !n.koopRead) asksMaterial(n, () => { n.update(); return n.value; });
    return out;
  };
}

function study(o, state) {
  const { observer } = state, { object } = o, looks = [], ticks = [], events = [], inner = new Map();
  const no = why => ({ why });
  if (observer.hasAnimation || object.isSprite) return no('moving body');
  // A batch makes the list for its shadow while its values are written, see draw-lists.js.
  if (object.isBatchedMesh && o.material.isShadowPassMaterial) return no('shadow of a batch');
  if (state.updateBeforeNodes.some(n => n.getUpdateBeforeType() === OBJECT) || state.updateAfterNodes.some(n => n.getUpdateAfterType() === OBJECT)) return no('work around each draw');
  for (const n of state.updateNodes) {
    if (n.type === 'EventNode') { if (n.getUpdateType() === OBJECT) events.push(n); } else if (/Reference|^ModelNode$/.test(n.type)) inner.set((n.node || n.uniformNode)?.id, n);
  }
  const each = (binding, visit) => binding.isNodeUniformsGroup ? binding.uniforms.forEach(u => visit(u.nodeUniform.node)) : visit(binding.isSampledTexture ? binding.textureNode : binding.nodeUniform?.node || binding.nodeUniform);
  const groups = state.bindings.filter(g => g.bindings[0].groupNode.shared !== true);
  let why = '';
  const visit = n => {
    if (!n) { why ||= 'storage'; return; }
    if (n.isTextureNode) n = n.getBase();
    if (n.koopPlaced) return;
    const from = inner.get(n.id), read = n.koopRead;
    if (read) return void looks.push(read);
    if (from?.type === 'ModelNode') { if (from.scope !== 'worldMatrix') why ||= 'place ' + from.scope; return; }
    if (from?.type === 'MaterialReferenceNode') {
      if (!observer.refreshUniforms.includes(from.properties[0])) looks.push(m => m[from.properties[0]] == null ? null : from.getValueFromReference(m));
      return;
    }
    if (from) { if (from.object) looks.push(() => from.getValueFromReference(from.object)); else why ||= 'reference ' + from.property; return; }
    // Copies of a mesh. Three compares their version itself.
    if (n.type === 'BufferNode') { if (!object.isInstancedMesh) { if (n.value?.length <= 512) looks.push(() => n.value); else why ||= 'buffer'; } return; }
    const type = n.getUpdateType();
    if (type === OBJECT && !n.isTextureNode) { why ||= 'own value ' + n.id; return; }
    if (type !== 'none') ticks.push(n);
    looks.push(() => n.isArrayBufferNode ? n.array : n.value);
  };
  for (const g of groups) for (const b of g.bindings) if (!b.isSampler || b.isSampledTexture) each(b, visit);
  if (why) return no(why);
  observer.hasNode = false;
  return { looks, ticks, events, seen: new WeakMap() };
}

// Compares a value with what was read last time, number by number.
let list = null, at = 0, changed = false;
const put = x => { if (list[at] !== x) { list[at] = x; changed = true; } at++; };
function compare(v) {
  if (v == null || typeof v !== 'object') put(v);
  else if (v.isTexture) { put(v.id); put(v.version); }
  else if (v.elements) for (let i = 0; i < v.elements.length; i++) put(v.elements[i]);
  else if (v.isColor) { put(v.r); put(v.g); put(v.b); }
  else if (typeof v.length === 'number') for (let i = 0; i < v.length; i++) compare(v[i]);
  else if (v.x !== undefined) { put(v.x); put(v.y); put(v.z); put(v.w); }
  else put(v);
}

export function skipStill(renderer) {
  const nodes = renderer._nodes, needs = nodes.needsRefresh, studies = new WeakMap(), stamps = new WeakMap(), reasons = new Map(), still = { reasons, off: false };
  const studyOf = o => {
    const state = o.getNodeBuilderState();
    let s = studies.get(state);
    if (!s) { studies.set(state, s = study(o, state)); if (s.why) reasons.set(s.why, (reasons.get(s.why) || 0) + 1); }
    return s;
  };
  const entryOf = (s, material) => {
    let e = s.seen.get(material);
    if (!e) s.seen.set(material, e = { turn: -1, stamp: 0, list: [] });
    return e;
  };
  // Compares the values of a material, once for each picture. The stamp counts the changes.
  function stampOf(s, e, material) {
    const frame = nodes.nodeFrame;
    if (e.turn !== frame.renderId) {
      e.turn = frame.renderId;
      for (const n of s.ticks) frame.updateNode(n);
      list = e.list; at = 0; changed = false;
      for (const look of s.looks) compare(look(material));
      if (changed) e.stamp++;
    }
    return e.stamp;
  }
  nodes.needsRefresh = o => {
    const s = studyOf(o);
    // off is for tests: every object is written again, as Three does on its own.
    if (still.off) return FULL;
    let type = needs.call(nodes, o);
    if (s.why) return type;
    const stamp = stampOf(s, entryOf(s, o.material), o.material);
    if (stamps.get(o) !== stamp) { stamps.set(o, stamp); type = FULL; }
    // The list of draws in a batch follows the camera.
    if (type === NONE) for (const n of s.events) n.update(nodes.nodeFrame);
    return type;
  };
  return Object.assign(still, { studyOf, entryOf, stampOf });
}

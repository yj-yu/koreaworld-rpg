// When the people are put away and loaded again in the middle of a visit (switch.js), everybody made through avatar.makeDouble() is
// already on a bicycle, in a uniform or in somebody's hands. Their handle stays what it is and gets the newly made body inside.
const jointsOf = o => { let s = null; o.traverse(m => { if (!s && m.isSkinnedMesh && m.skeleton?.bones.some(b => b.name === 'Root')) s = m.skeleton; }); return s?.bones.filter(b => b.name !== 'Root') || []; };

// The same person has the same skeleton, so a pose is carried over joint by joint, and only when somebody has changed it.
function createCopy(THREE, from, to) {
  const now = new Map(to.map(b => [b.name, b])), list = from.filter(b => now.has(b.name)).map(a => ({ a, b: now.get(a.name), q: new THREE.Quaternion(9), p: new THREE.Vector3() }));
  return () => {
    if (list.every(x => x.q.equals(x.a.quaternion) && x.p.equals(x.a.position))) return;
    for (const x of list) { x.b.quaternion.copy(x.q.copy(x.a.quaternion)); x.b.position.copy(x.p.copy(x.a.position)); x.b.matrixAutoUpdate = true; }
  };
}

const OWN = new Set(['obj', 'step', 'dispose', 'detailFace', 'releaseFace', 'earlier']);
export function standIn(THREE, handle, next) {
  const obj = handle.obj, box = new THREE.Group(), copy = createCopy(THREE, jointsOf(obj), jointsOf(next.obj)), first = handle.dispose;
  for (const o of [...obj.children]) o.visible = false;
  box.scale.set(1 / obj.scale.x, 1 / obj.scale.y, 1 / obj.scale.z); box.add(next.obj); obj.add(box);
  // Whoever poses the handle's joints goes on doing so and the new body follows; whoever only steps it moves it that way.
  next.still?.(); copy();
  const follow = box.updateMatrixWorld;
  box.updateMatrixWorld = function (force) { copy(); return follow.call(this, force); };
  handle.step = (...a) => next.step(...a);
  handle.detailFace = (...a) => next.detailFace?.(...a); handle.releaseFace = (...a) => next.releaseFace?.(...a);
  handle.dispose = () => { first.call(handle); next.dispose(); obj.removeFromParent(); };
  // what a body has besides: its gestures, its look, how it sits far away
  for (const k of Object.keys(next)) if (!OWN.has(k)) Object.defineProperty(handle, k, { get: () => next[k], set: v => { next[k] = v; }, configurable: true, enumerable: true });
  handle.earlier = false; return handle;
}

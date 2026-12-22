// When the new people are given up in the middle of a visit, everybody made through avatar.makeDouble() is already on a bicycle,
// in a uniform or in somebody's hands. Their handle stays what it is and gets the earlier body inside.
const bare = n => n.replace('.', ''), rigOf = o => { let s = null; o.traverse(m => { if (!s && m.isSkinnedMesh && m.skeleton?.bones.some(b => b.name === 'Root')) s = m.skeleton; }); return s; };

// Both skeletons share the names of their joints, but neither how a joint is turned at rest nor how far the arms hang from the
// body there. Carried over is where each bone points, measured from the ground under the person (Root).
const NEXT = { Shoulder: 'UpperArm', UpperArm: 'LowerArm', LowerArm: 'Wrist', Wrist: 'Middle1', UpperLeg: 'LowerLeg', LowerLeg: 'Foot' };
const nextOf = name => { const [, part, side] = /^(.*?)([LR])$/.exec(name) || []; return !part ? '' : (NEXT[part] || part.replace(/\d$/, n => +n + 1)) + side; };
function createCopy(THREE, from, to) {
  const rest = s => { const root = s.boneInverses[s.bones.findIndex(b => b.name === 'Root')], out = new Map(); s.bones.forEach((b, i) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); s.boneInverses[i].clone().invert().premultiply(root).decompose(p, q, new THREE.Vector3()); out.set(bare(b.name), { b, p, q }); }); return out; };
  const A = rest(from), B = rest(to), list = [], turned = new Map(), aims = new Map(), up = new THREE.Quaternion(), step = new THREE.Vector3(), body = { a: A.get('Body'), b: B.get('Body') };
  const lean = name => { // from where the earlier bone points at rest to where the new one does; a fingertip goes with its finger
    const n = nextOf(name), dir = S => S.get(n).p.clone().sub(S.get(name).p).normalize();
    if (n && n !== name && A.has(n) && B.has(n)) return new THREE.Quaternion().setFromUnitVectors(dir(B), dir(A));
    return /\d[LR]$/.test(name) ? lean(name.replace(/\d(?=[LR]$)/, k => k - 1)) : new THREE.Quaternion();
  };
  for (const [name, { b, q }] of B) if (name !== 'Root' && A.has(name)) list.push({ name, b, j: A.get(name).b, above: bare(b.parent?.name || ''), over: bare(A.get(name).b.parent?.name || ''), fix: A.get(name).q.clone().invert().multiply(lean(name)).multiply(q), seen: new THREE.Quaternion(9), now: new THREE.Quaternion(), aim: new THREE.Quaternion() });
  // parents before children in either skeleton
  const depth = o => { let n = 0; while ((o = o.parent)) n++; return n; }, down = [...list].sort((x, y) => depth(x.b) - depth(y.b)), across = [...list].sort((x, y) => depth(x.j) - depth(y.j));
  return () => {
    let moved = false; for (const x of list) if (!x.seen.equals(x.j.quaternion)) { x.seen.copy(x.j.quaternion); moved = true; } if (!moved) return;
    turned.clear(); aims.clear();
    for (const x of across) { x.now.copy(x.j.quaternion); const o = turned.get(x.over); if (o) x.now.premultiply(o); turned.set(x.name, x.now); }
    for (const x of down) { aims.set(x.name, x.aim.copy(x.now).multiply(x.fix)); const o = aims.get(x.above); x.b.quaternion.copy(x.aim); if (o) x.b.quaternion.premultiply(up.copy(o).invert()); x.b.matrixAutoUpdate = true; }
    if (body.a && body.b) body.b.b.position.copy(body.a.b.position).sub(body.a.p).add(body.b.p);
    // the earlier feet stand on Root, not on the shin: they have to be put where the leg ends
    for (const side of 'LR') {
      const chain = ['Body', 'UpperLeg' + side, 'LowerLeg' + side, 'Foot' + side].map(n => B.get(n)), foot = chain[3]; if (chain.some(x => !x) || foot.b.parent !== chain[0].b.parent) continue;
      foot.b.position.copy(chain[0].b.position); for (let i = 1; i < 4; i++) foot.b.position.add(step.copy(chain[i].p).sub(chain[i - 1].p).applyQuaternion(up.copy(chain[i - 1].q).invert().premultiply(aims.get(bare(chain[i - 1].b.name)))));
    }
  };
}

export function standIn(THREE, handle, old) {
  const obj = handle.obj, box = new THREE.Group(), from = rigOf(obj), to = rigOf(old.obj), copy = from && to ? createCopy(THREE, from, to) : () => {}, first = handle.dispose;
  for (const o of [...obj.children]) o.visible = false;
  box.scale.set(1 / obj.scale.x, 1 / obj.scale.y, 1 / obj.scale.z); box.add(old.obj); obj.add(box);
  // Whoever poses the handle's joints goes on doing so and the earlier body follows; whoever only steps it moves it that way.
  copy();
  const follow = box.updateMatrixWorld;
  box.updateMatrixWorld = function (force) { copy(); return follow.call(this, force); };
  handle.step = (...a) => old.step(...a);
  handle.detailFace = (...a) => old.detailFace?.(...a); handle.releaseFace = (...a) => old.releaseFace?.(...a);
  handle.dispose = () => { first.call(handle); old.dispose(); obj.removeFromParent(); };
  handle.earlier = true; return handle;
}

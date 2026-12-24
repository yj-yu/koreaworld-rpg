// People in the mirror of a room (the wall of a gym). room-kit.js draws the room a second time behind the glass; this does the
// same for everybody in it, the player included. A reflection borrows the shape and the joints of its person, so it needs no
// model of its own and is drawn with everybody else: no draw call more, only its triangles.
import { getStage } from './stage.js';
import { FAR_BONES } from './parts-layout.js';
import { farNames } from './pose.js';

// The reflection of a pose. Mirroring the joints alone would turn the shape inside out, so left and right change places as
// well: what comes out is a proper body whose right hand moves where the left one was. m: 3x4 joint matrices in rows, plane:
// where the glass stands on that axis in the same space (0: x, 2: z), pair: for each joint the one on the other side.
const keep = [];
export function reflect(m, at, pair, plane, axis = 2) {
  const n = pair.length * 12; for (let i = 0; i < n; i++) keep[i] = m[at + i];
  for (let j = 0; j < pair.length; j++) {
    const f = pair[j] * 12, o = at + j * 12;
    for (let r = 0; r < 3; r++) { const s = r === axis ? -1 : 1, a = f + r * 4, b = o + r * 4; m[b] = -s * keep[a]; m[b + 1] = s * keep[a + 1]; m[b + 2] = s * keep[a + 2]; m[b + 3] = r === axis ? 2 * plane - keep[a + 3] : keep[a + 3]; }
  }
}
const across = name => name.replace(/([LR])$/, s => (s === 'L' ? 'R' : 'L'));
export const pairs = names => names.map((x, i) => { const k = /[._][LR]$|^Skirt\.[FB][LR]$/.test(x) ? names.indexOf(across(x)) : i; return k < 0 ? i : k; });

const known = new WeakMap();
function pairsOf(body, bank) {
  let p = known.get(body.names); if (p) return p; const n = body.names.length; p = pairs(body.names);
  const far = pairs(farNames(bank, body.names)); for (let i = 0; i < FAR_BONES; i++) p.push(n + (far[i] ?? i)); known.set(body.names, p); return p;
}

// plane: the x (axis 0) or z (axis 2) of the glass in the world. player(): the body of the player as player.js drew it, or null.
export async function createMirror({ axis, plane, player }) {
  const { levels, bank } = await getStage(), twins = new Map(); let me = null, off = false;

  function twin(p) {
    const t = levels.add(p.look, Symbol('mirror'), { shape: p.shape }); if (!t) return null; t.of = p; t.size = p.size; t.least = p === me?.src ? 1 : 2; // a mirror stands farther off than the people themselves
    t.follow = () => {
      const q = p.position; t.visible = !p.dead && !off && (p.visible || p === me?.src) && Math.abs((axis ? q.z : q.x) - plane) < 20; if (!t.visible) return;
      t.position.copy(q); t.position.setComponent(axis, 2 * plane - q.getComponent(axis)); t.yaw = axis ? Math.PI - p.yaw : -p.yaw; t.clip = p.clip; t.phase = p.phase; t.farClip = p.farClip; t.footing = p.footing; t.pose = p.pose;
    };
    t.turn = (m, at, origin) => reflect(m, at, pairsOf(p.body, bank), plane - origin.getComponent(axis), axis);
    return t;
  }
  const drop = (p, t) => { levels.remove(t.id); twins.delete(p); };

  // The player is no part of the crowd: a person nobody sees, in the same clothes, takes over their joints for the mirror.
  function self() {
    const o = player(), look = o?.userData.look, person = o?.userData.person; if (me && me.look !== look) { const t = twins.get(me.src); if (t) drop(me.src, t); levels.remove(me.src.id); me = null; }
    if (!look || !person) return; if (!me) { const src = levels.add(look, Symbol('player')); if (!src) return; src.visible = false; me = { look, src }; }
    const { src } = me; me.person = person;
    src.onPose = bones => { for (const n in bones) { const b = me.person.bones[n]; if (b && bones[n].matrixAutoUpdate) { bones[n].quaternion.copy(b.quaternion); bones[n].position.copy(b.position); } } };
    o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; src.position.set(e[12], e[13], e[14]); src.yaw = Math.atan2(e[8], e[10]);
  }

  return {
    // ids: everybody in the room. Once a frame.
    step(ids) {
      if (off) return; self(); const here = new Set(me ? [me.src] : []); for (const id of ids) { const p = levels.people.get(id); if (p) here.add(p); }
      for (const [p, t] of twins) if (!here.has(p) || p.dead) drop(p, t);
      for (const p of here) if (!twins.has(p)) { const t = twin(p); if (t) twins.set(p, t); }
    },
    get count() { return twins.size; },
    dispose() { off = true; for (const [p, t] of twins) drop(p, t); if (me) levels.remove(me.src.id); me = null; },
  };
}

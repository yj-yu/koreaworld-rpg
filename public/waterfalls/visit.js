// One waterfall while the player is near: water, ice and sound follow the season and the rain, and the E key tells about it. It hangs before the still water of
//   its landmark model and is there only while the model is. A visit of public/visit: create(K) -> { near, step, dispose }.
import { createRoar } from '../waterworks/sound.js';
import { FALLS } from './falls.js';
import { flowOf, iceOf, rainOf, soak } from './season.js';
import { createWater } from './water.js';

const { hypot, floor, min } = Math;
const LOOK = .5;     // seconds between two looks at the weather and the model
const LISTEN = 14;   // metres round the pool where one can ask about the fall

const dayOf = now => floor((now - Date.UTC(now.getUTCFullYear(), 0, 1)) / 864e5);

export const open = id => ({ create: K => createFall(K, FALLS[id]) });

export function createFall(K, fall) {
  const { G, scene } = K;
  const water = createWater(K.THREE, fall);
  const roar = createRoar();
  const [px, pz] = K.xz(...fall.at);
  const bank = fall.bank && { x: px + fall.bank[0], z: pz + fall.bank[1], r: 3 };
  const height = fall.parts.reduce((h, p) => Math.max(h, p.h), 0);
  const wide = fall.parts.reduce((w, p) => w + p.w, 0);
  const feet = fall.parts.map(p => p.foot);
  let left = rainOf(G().weather?.mode); // what earlier rain has left in the valley: nobody has watched it, so it starts as the sky looks
  let elapsed = 0;
  let day = -1;
  let ice = 0;
  let flow = 0;
  let model = null;
  let line = -1;

  /** metres from a place in the world to the nearest foot of the water */
  function away(x, z) {
    let d = Infinity;
    const at = model?.matrixWorld.elements;
    if (!at) return d;
    for (const [fx, , fz] of feet) d = min(d, hypot(at[0] * fx + at[8] * fz + at[12] - x, at[2] * fx + at[10] * fz + at[14] - z));
    return d;
  }
  function follow() {
    const near = scene.getObjectByName('lm-near-' + fall.model);
    model = near?.visible && near.children.length ? near : null;
    if (!model) { for (const m of water.meshes()) m.removeFromParent(); return; }
    model.updateWorldMatrix(true, false);
    for (const m of water.meshes()) {
      m.matrixAutoUpdate = false;
      m.matrix.copy(model.matrixWorld);
      m.matrixWorldNeedsUpdate = true;
      if (m.parent !== scene) scene.add(m);
    }
  }
  function look(dt) {
    const today = dayOf(K.kst());
    if (today !== day) {
      day = today;
      ice = iceOf(fall, day);
      water.freeze(ice);
    }
    left = soak(left, rainOf(G().weather?.mode), dt);
    flow = flowOf(fall, day, left, ice);
    water.U.uFalFlow.value = .5 + .5 * flow; // the still water of the model lies behind, so the threads must show even when little runs
    const lamp = G().streamer?.mats?.road?.emissive;
    if (lamp) water.U.uFalFill.value.copy(lamp).multiplyScalar(.5);
    follow();
    const { pos } = G().st;
    // a high or a wide fall is loud, a thread of water is not
    roar.set(model ? flow * min(1, .12 + height * .05 + wide * .012) : 0, away(pos.x, pos.z) * 2.2);
  }
  function tell() {
    const name = K.L(fall.name);
    line = (line + 1) % (fall.facts.length + 1);
    if (line) return K.say('{name}: {fact}', { name, fact: K.L(fall.facts[line - 1]) });
    if (ice > .75) return K.say('{name}: 폭포가 얼어 얼음 기둥이 됐어요', { name });
    if (ice > .04) return K.say('{name}: 얼음 사이로 물이 조금 흘러요', { name });
    if (left > .25) return K.say('{name}: 비가 와서 물이 많이 불었어요', { name });
    return K.say(flow > .5 ? '{name}: 물이 넉넉하게 떨어져요' : '{name}: 물이 가늘게 떨어져요', { name });
  }
  return {
    get state() { return { flow, ice, left, model, water }; },
    destination() { return model && bank && K.onFoot() ? { ...bank, label: K.L('폭포 살펴보기') } : null; },
    near(x, z, out) {
      if (!model || !K.onFoot()) return;
      const gap = bank && hypot(x - bank.x, z - bank.z), shore = bank && gap < bank.r;
      const d = shore ? gap : away(x, z);
      if (shore || d < LISTEN) out.push({ kind: 'visit', x: shore ? bank.x : px, z: shore ? bank.z : pz, d, r: shore ? bank.r : LISTEN, low: -6, icon: '💧', label: K.L('폭포 살펴보기'), run: tell });
    },
    step(dt) {
      elapsed += dt;
      if (day >= 0 && elapsed < LOOK) return;
      // Sample once after a long frame and integrate the entire interval.
      look(elapsed);
      elapsed = 0;
    },
    dispose() { model = null; roar.stop(); water.dispose(); },
  };
}

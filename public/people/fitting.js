// The player in front of the mirror: the wardrobe's preview and the photo on an ID card. Whatever the player was doing, here
// they stand straight with their arms at their sides, so nothing they choose is hidden, and look at whoever is looking.
import { createPoser } from './poser.js';
import { getStage } from './stage.js';

const SLOW = .25, clamp = (x, a) => Math.max(-a, Math.min(a, x));
export async function createFitting() {
  const { bank } = await getStage(); let body = null, poser = null, phase = 0, gaze = [0, 0];
  const own = b => { if (b === body) return; body = b; poser = createPoser(bank, b.person); b.acts.stop(); };
  const stand = (b, look, acts = []) => { own(b); return poser.apply({ clip: 'stand', phase, look: Math.abs(look[0]) + Math.abs(look[1]) > .01 ? look : null }, acts); };
  return {
    // camera: a point in the world. The head follows it a little way round, then gives up and looks ahead again.
    update(b, dt, camera, wave) {
      own(b); if (wave && !b.acts.playing('wave')) b.acts.start('wave');
      phase = (phase + dt * SLOW / 4) % 1; const eye = b.person.bones.Head.getWorldPosition(camera.clone()), to = camera.clone().sub(eye), q = b.obj.parent.getWorldQuaternion(b.obj.quaternion.clone()).invert(); to.applyQuaternion(q);
      const yaw = Math.atan2(to.x, to.z), pitch = -Math.atan2(to.y, Math.hypot(to.x, to.z)), seen = Math.abs(yaw) < 1.25 ? 1 : 0, k = Math.min(1, dt * 5);
      gaze[0] += (clamp(yaw * .55, .55) * seen - gaze[0]) * k; gaze[1] += (clamp(pitch * .5, .2) * seen - gaze[1]) * k; const { mood } = stand(b, gaze, b.acts.step(dt)), face = { ...b.look.mood }; for (const n in mood) face[n] = (face[n] || 0) + mood[n];
      b.person.face.set(face); b.person.face.look(clamp(yaw - gaze[0], .35) * seen, 0); b.person.settle(dt); b.kit.hold(b.acts.needs()); b.kit.update(dt);
    },
    // stands still for one picture, then carries on with what it was doing
    still(b, take) {
      const kept = Object.values(b.person.bones).map(o => [o, o.position.clone(), o.quaternion.clone()]);
      try { stand(b, [0, 0]); b.person.face.set({ ...b.look.mood }); b.person.face.look(0, 0); b.person.settle(0); b.kit.hold([]); return take(); }
      finally { for (const [o, p, q] of kept) { o.position.copy(p); o.quaternion.copy(q); } b.kit.hold(b.acts.needs()); body = null; }
    },
  };
}

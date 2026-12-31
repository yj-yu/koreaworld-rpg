import { citizenAvatar } from '../npc/citizen-avatar.js';
import { canDraw } from './switch.js';
import { GESTURES } from './gestures.js';

// Keep the ordinary walking clip below the waist. Both palms meet the crossbar
// in rig metres, including while the worker lifts the blade to turn around.
GESTURES.push_snow = {
  name: 'push_snow', seconds: 0, ease: .12, need: null,
  run(o) {
    const { y, z, turn } = o.arg;
    o.spine(.22 - .14 * turn);
    o.head(.12);
    for (const side of ['L', 'R']) {
      o.hand(side, {
        point: [side === 'L' ? .215 : -.215, y, z],
        palm: [0, -.65, .75], fingers: [0, -.75, -.65],
        pole: [.8, -.8, -.5], hand: 'shaft', via: 'grip'
      });
    }
  }
};

export async function snowWorker(id, stillNeeded) {
  if (!canDraw() || !stillNeeded()) return null;
  const { getStage } = await import('./stage.js');
  if (!canDraw() || !stillNeeded()) return null;
  const stage = await getStage();
  if (!canDraw() || !stillNeeded()) return null;
  const npc = { uuid: id, age: 36 + id.length % 15, sex: 'm' };
  const profile = citizenAvatar(npc, 'kr-worker', undefined, 1.73);
  profile.acc.hat = ['helmet', '#e7ac22'];
  const actor = await stage.double(profile, {
    id, age: npc.age, job: 'worker', stillNeeded,
    gear: { outfit: { wear: ['cargo #25334a', 'sweater #243349', 'work-vest-orange'], shoes: 'work-boots #282726' } }
  });
  if (!actor) return null;
  const grip = { y: 1, z: .4, turn: 0 };
  actor.acts.start('push_snow', { arg: grip });
  actor.obj.name = 'Snow worker';
  actor.body.handTool = true;
  return {
    obj: actor.obj,
    push(dt, y, z, turn) {
      grip.y = y / actor.obj.scale.y;
      grip.z = z / actor.obj.scale.z;
      grip.turn = turn;
      actor.step(dt, turn ? 0 : 8.2 / 18);
      return actor.body.shown;
    },
    dispose: () => actor.dispose()
  };
}

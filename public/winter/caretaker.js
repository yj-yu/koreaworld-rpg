import { citizenAvatar } from '../npc/citizen-avatar.js';
import { getStage } from '../people/stage.js';
import { GESTURES } from '../people/gestures.js';

// Keep the ordinary walking clip below the waist. Both palms meet the crossbar
// in rig metres, including while the worker lifts the blade to turn around.
GESTURES.clear_entry = {
  name: 'clear_entry', seconds: 0, ease: .12, need: null,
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

export async function caretaker(id, stillNeeded) {
  const stage = await getStage();
  if (!stillNeeded()) return null;
  const npc = { uuid: id, age: 36 + id.length % 15, sex: 'm' };
  const profile = citizenAvatar(npc, 'kr-worker', undefined, 1.73);
  if(!id.endsWith('-0.46'))profile.acc.hat = ['helmet', '#e7ac22'];
  const actor = await stage.double(profile, {
    id, age: npc.age, job: 'worker', stillNeeded,
    gear: { outfit: { wear: id.endsWith('-0.46')?['cargo #29364c','sweater #944b37']:['cargo #25334a', 'sweater #243349', 'work-vest-orange'], shoes: 'work-boots #282726' } }
  });
  if (!actor) return null;
  const grip = { y: 1, z: .4, turn: 0 };
  actor.acts.start('clear_entry', { arg: grip });
  actor.obj.name = 'Snow worker';
  actor.body.handTool = true;
  return {
    obj: actor.obj,
    push(dt, y, z, turn) {
      grip.y = y / actor.obj.scale.y;
      grip.z = z / actor.obj.scale.z;
      grip.turn = turn;
      actor.step(dt, 0);
      return actor.body.shown;
    },
    dispose: () => actor.dispose()
  };
}

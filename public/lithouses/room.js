import { compact, houseMaterials, sheetMap } from './compact.js';
// Inside a literature house: its rooms on the shell of public/walkin/room.js, with the walk, the visitors and the light of the museums.
import { createCrew } from '../museums/crew.js';
import { createSink } from '../museums/mesh.js';
import { hallView, stepper } from '../museums/room.js';
import { createHush } from '../museums/sound.js';
import { enterRoom } from '../walkin/room.js';
import { fitHouse } from './fit.js';
import { createLabels } from './labels.js';
import { planHouse } from './plan.js';

/** ctx: { K, house, at (the door outside), low, onStep(room, dt), near(room, out), onLeave(room, back) } -> the room, or null when the visitor has gone elsewhere */
export async function enterHouse({ K, house, at, low, ...calls }) {
  const { THREE: T } = K, { st: s } = K.G(), P = planHouse(house), job = stepper(build());
  function* build() {
    const made = yield* fitHouse(house, P, createSink);
    const sheet = createLabels(T, house, P);
    try {
      made.solid = yield* compact(made.solid, sheet.mesh.geometry);
      made.map = sheetMap(T, sheet.mesh.material.map.image);
      return made;
    } finally { sheet.dispose(); }
  }
  return enterRoom({
    K, ...calls, work: job.work, abandon: () => job.value?.map.dispose(), door: { ...at, kind: 'lithouse', id: house.id },
    look: { key: 'lh', icon: '📚', title: house.ko, colour: '#14110e', exposure: 1, pitch: .12, distance: 3 },
    furnish: shell => hallView(T, P, job.value, { materials: t => houseMaterials(t, job.value.map), labels: { dispose: () => job.value.map.dispose() }, sound: createHush(), crew: (npc, zero, scene) => createCrew(P, npc, zero, scene, low), s, name: 'lithouse' })(shell),
  });
}

import { visitor } from '../lib/visitor.js';
// Inside a museum: its halls on the shell of public/walkin/room.js.
import { enterRoom } from '../walkin/room.js';
import { createCrew } from './crew.js';
import { fitOut } from './fit.js';
import { createLabels } from './labels.js';
import { createSink, hallMaterials, hallMesh } from './mesh.js';
import { planMuseum } from './plan.js';
import { createHush } from './sound.js';
import { createWalker, placeEye, walk } from './walk.js';
const { PI } = Math;

/** Does the steps of a generator for `ms` milliseconds -> its result once it has ended */
export function stepper(job, ms = 12) {
  let made = null;
  return { get value() { return made; }, work() { for (const t = performance.now(); !made && performance.now() - t < ms;) { const q = job.next(); if (q.done) made = q.value; } return !!made; } };
}
/** What a house of halls gives to the shell. P: a plan as planMuseum() draws it; made: what fitOut() returned; labels: { mesh, dispose } */
export function hallView(T, P, made, { labels, sound, crew, s, name, materials = hallMaterials }) {
  return ({ scene, root, zero, place }) => {
    const c = createWalker(), M = materials(T), solid = hallMesh(T, made.solid, M.solid, name + '-halls'), glass = hallMesh(T, made.glass, M.glass, name + '-glass');
    if (made.solid.index) solid.geometry.setIndex(new T.BufferAttribute(made.solid.index, 1));
    const sky = new T.HemisphereLight(0xfff2e0, 0x6a5f54, 1.5), lamp = new T.DirectionalLight(0xffecd0, 1.5);
    if (P.entry) c.z = P.entry.z;
    glass.renderOrder = 3;
    scene.background = new T.Color(0x060606);
    root.position.set(zero.x, zero.y, zero.z); root.add(solid, glass); if (labels.mesh) root.add(labels.mesh); scene.add(sky, lamp, lamp.target); root.updateMatrixWorld(true);
    return {
      c, plan: { O: zero, act: null, built: { ext: P.ext, walls: P.walls, solid: P.solids, spots: [{ id: 'door', x: 0, z: -.4 }] } },
      room: { plan: P, triangles: made.triangles, to(x, z, yaw = c.yaw) { c.x = x; c.z = z; c.yaw = yaw; place(); s.camYaw = yaw + PI; } },
      walk: (dt, ahead, right, camYaw, hurry) => walk(P, c, dt, ahead, right, camYaw, hurry),
      step: (dt, people) => sound.step(dt, people?.step(dt, c)),
      eye(look, eye, target) { const seen = placeEye(P, c, look, eye, target); M.eye.copy(eye); return seen; },
      light() { lamp.position.copy(s.pos).y += 4; lamp.position.x += 1.4; lamp.target.position.copy(s.pos); lamp.target.updateMatrixWorld(); },
      crew: npc => crew(npc, zero, scene),
      dispose() { sound.stop(); solid.geometry.dispose(); glass.geometry.dispose(); labels.dispose(); M.dispose(); },
    };
  };
}

/** ctx: { K, museum, at (the door outside), low, canEnter?, onStep(room, dt), near(room, out), onLeave(room, back) } -> the room, or null when the visitor has gone elsewhere */
export async function enterMuseum({ K, museum, at, low, ...calls }) {
  const valid = visitor(K), { THREE: T } = K, { st: s } = K.G(), layout = await museum.interior?.();
  if (!valid() || !K.onFoot() || Math.hypot(s.pos.x - at.x, s.pos.z - at.z) > 6 || (calls.canEnter && !calls.canEnter())) return null;
  const P = layout ? layout.plan(museum) : planMuseum(museum), job = stepper((layout?.fit || fitOut)(P, createSink));
  return enterRoom({
    K, ...calls, work: job.work, door: { ...at, kind: 'museum', id: museum.id },
    look: { key: 'mu', icon: '🏛️', title: museum.ko, colour: '#0a0b0c', exposure: 1, pitch: P.entry?.pitch ?? .12, distance: 3.4 },
    furnish: shell => hallView(T, P, job.value, { materials: layout?.materials, labels: (layout?.labels || createLabels)(T, museum, P), sound: createHush(), crew: (npc, zero, scene) => createCrew(P, npc, zero, scene, low), s, name: 'museum' })(shell),
  });
}

// The frame every place of the west shares: waits until the ground is there, builds its one mesh, wakes its people, answers the E key, cleans up.
//   parts: { boards, shadow: false when it casts none, centre: [x, z], ready(), build(c), target(c), near(c, x, z, out), slow(c) twice a second, step(c, dt), leave(c) }
//   c: { K, stage, people, acts, sounds, player() }, handed to every part and kept as `place.c` for tests and pictures
import { createStage } from './stage.js';
import { signSheet } from './signs.js';
import { createPeople } from './people.js';
import { createActs } from './act.js';
import { createSounds } from './sound.js';
import { nightOf } from '../../market-table.js';

const AGAIN = 1, TICK = .5;

export function createPlace(K, name, parts) {
  const player = () => K.G().st.pos, c = { K, player, people: createPeople(K), acts: createActs(K), sounds: createSounds(player), stage: null }; let wait = 0, tick = 0, building = false, dead = false;
  // Surface asynchronous failures on the next frame. The visit owner
  // releases the whole kit and retries while the player is still nearby.
  let failure;
  async function open() {
    building = true;
    try {
      if (parts.load) await parts.load(c); if (dead) return;
      const [x, z] = typeof parts.centre === 'function' ? parts.centre(c) : parts.centre, stage = createStage(K, name, signSheet(K.THREE, parts.boards)).centre(x, K.ground(x, z), z);
      c.stage = stage; parts.build(c); stage.finish({ shadow: parts.shadow !== false }); parts.slow?.(c);
    } catch (e) { if (!dead) failure = e || new Error(name); }
  }
  const here = () => { const [x, z] = typeof parts.centre === 'function' ? [K.place.x, K.place.z] : parts.centre; return Number.isFinite(K.G().heightAt(x, z)) && K.G().streamer?.isChunkLoaded?.(Math.floor(x / 500), Math.floor(z / 500)) !== false && (parts.ready?.(c) ?? true); };
  const ready = () => !dead && !failure && c.stage?.mesh;
  const near = (x, z, out) => { if (ready()) parts.near(c, x, z, out); };
  return {
    c, get mesh() { return c.stage?.mesh; }, people: c.people,
    near,
    destination() { return ready() ? c.acts.destination(near, parts.target?.(c)) : null; },
    step(dt) {
      if (dead) return;
      if (failure) throw failure;
      if (!building) { if ((wait -= dt) <= 0) { wait = AGAIN; if (here()) open(); } return; }
      if (!c.stage?.mesh) return; if ((tick -= dt) <= 0) { tick = TICK; parts.slow?.(c); }
      parts.step?.(c, dt); c.people.step(dt); c.stage.step(nightOf());
    },
    dispose() {
      if (dead) return;
      dead = true;
      try { parts.leave?.(c); }
      finally { c.people.dispose(); c.acts.dispose(); c.stage?.dispose(); K.clear(); }
    },
  };
}

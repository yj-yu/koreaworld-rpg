// Hahoe: two sights that lie half a kilometre apart, the yard of the mask play and the river below the cliff. Each is there only near the player.
import { createPlay } from './play.js';
import { createFire } from './fire.js';

export function create(K) {
  const play = createPlay(K), fire = createFire(K);
  return {
    play, fire,
    near(x, z, out) { play.near(x, z, out); fire.near(x, z, out); },
    destination() { return (play.far <= fire.far ? play : fire).destination(); },
    step(dt) { play.step(dt); fire.step(dt); },
    dispose() { play.dispose(); fire.dispose(); },
  };
}

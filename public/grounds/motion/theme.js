// What moves on the grounds as a theme of the countryside: a module of sites without sites, as public/countryside/people/theme.js. It comes after the themes of the grounds.
import { createMotion } from './index.js';

export const id = 'grounds-motion';
export const R = 0;

export const load = () => ({ motion: null, lamps: null });

export function sites(data, x, z, r, env) {
  const { scene } = globalThis.__game;
  if (!data.motion) {
    data.motion = createMotion(env, scene);
    scene.userData.groundsMotion = data.motion.stats;
    // away() is also called when the player is only back in Seoul
    env.signal?.addEventListener('abort', () => {
      data.motion?.dispose();
      data.motion = null;
    }, { once: true });
  }
  data.lamps ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow;
  data.motion.tick(x, z, data.lamps?.value || 0);
  return [];
}

export function away(data) {
  data.motion?.leave();
  return [];
}

export function* build() {}

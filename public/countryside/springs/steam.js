// The steam over baths and wells. One mesh of quads that face the camera, of the kind that stands over the plants of public/industry/air.js, with its material: one draw call
// within REACH of a spring, none elsewhere. The shader moves the puffs, so a frame only sets the clock.
//   Cold and damp air makes steam denser and lets it be seen longer: plume() of public/industry/rules.js, which knows the weather of the game.
import { STEAM, createAir } from '../../industry/air.js';
import { plume } from '../../industry/rules.js';
import { windMs } from '../../nature/wind-farms.js';
import { frontWall } from '../compact.js';
import { deckAt, waterAt } from './footbath.js';
import { roofPlan } from './roof.js';
import { VENT } from './wellhead.js';

export const REACH = 260;
const MOST = 48;
const FEW = 20;

/** Puffs that leave a point one after another */
const puffs = ([x, y, z], size, strength, n, seconds) => Array.from({ length: n }, (_, i) => [STEAM, x, y, z, size, strength, (i + .3 * (i * .37 % 1)) / n, seconds]);

/** What a site gives off: [type, x, y, z, size, strength, phase, seconds] in world metres. cold: plume() */
export function steamOf(site, H, cold) {
  if (site.role === 'bath') {
    const w = frontWall(site.house, H);
    const { chimney, tall } = roofPlan(site, w);
    return chimney ? puffs([chimney[0], w.base + site.house.h + tall, chimney[1]], .4, .8 * cold, 6, 4 + 7 * cold) : [];
  }
  if (site.role === 'foot') {
    const deck = deckAt(site, H);
    if (!deck) return [];
    const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
    return [-1.7, 0, 1.7].flatMap((u, i) => puffs([site.x + c * u, waterAt(deck), site.z - s * u], .28, .34 * cold, 2, 2 + 2 * cold + i * .3));
  }
  if (site.role === 'well') {
    const [u, h, v] = VENT;
    const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
    return puffs([site.x + c * u + s * v, H(site.x, site.z) + h, site.z - s * u + c * v], .1, .7 * cold, 4, 1.5 + 2.5 * cold);
  }
  return [];
}

export function createSteam(env, scene) {
  const { THREE } = env;
  const air = createAir(THREE, env.low ? FEW : MOST);
  const { mesh, U } = air;
  mesh.name = 'spring-steam';
  mesh.onBeforeRender = () => { U.uAirT.value = performance.now() / 1000 % 7200; };
  scene.add(mesh);
  let was = '';
  return {
    mesh,
    /** sites of springs near the player; twice a second */
    tick(sites, x, z, glow) {
      const W = globalThis.__game?.weather;
      const cold = plume(W?.liveData?.tempC ?? 12, W?.rh ?? 60);
      const from = (+W?.liveData?.windDirDeg || 0) * Math.PI / 180;
      U.uAirWind.value.set(-Math.sin(from), Math.cos(from), Math.max(.3, Math.min(6, windMs(W) * .5)));
      U.uAirNight.value = glow;
      const near = sites.filter(s => s.role !== 'tower' && s.role !== 'inn').map(s => ({ s, d: Math.hypot(s.x - x, s.z - z), y: env.H(s.x, s.z) })).sort((a, b) => a.d - b.d);
      const now = near.map(q => `${Math.round(q.s.x)},${Math.round(q.s.z)},${q.y.toFixed(1)}`).join(';') + Math.round(cold * 12);
      if (now === was) return;
      was = now;
      const [ox, oz] = near.length ? [Math.round(near[0].s.x), Math.round(near[0].s.z)] : [0, 0];
      const list = near.flatMap(q => steamOf(q.s, env.H, cold)).map(([t, a, b, c, ...more]) => [t, a - ox, b, c - oz, ...more]);
      mesh.position.set(ox, 0, oz);
      mesh.updateMatrixWorld();
      air.show(list);
    },
    dispose() { air.dispose(); },
  };
}

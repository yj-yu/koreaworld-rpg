// Steam over cauldrons, pans and steamers, and the cloud when the rice popper is opened: the quads of public/industry/air.js in a mesh of their own, one draw call, and
// only there while such a stall is open near by.
import { STEAM, createAir } from '../industry/air.js';
import { steamOf } from './stalls/kitchen.js';
import { MOUTH } from './stalls/popper.js';

const SEEN = 70;
const FEW = 5;     // puffs over one pot
const CLOUD = 16;  // puffs of one bang

const place = ({ x, z, yaw }, [a, y, b]) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, y, z - Math.sin(yaw) * a + Math.cos(yaw) * b];

/** The puffs of the stalls: [type, x, y, z, size, strength, phase, seconds], places in the world. bursting(trader): whether the drum of a popper is open now */
export function puffsOf(market, x, z, height, bursting) {
  const out = [];
  market.traders.forEach((t, i) => {
    if (market.states[i]?.phase !== 'open') return;
    const from = steamOf(t.kind);
    const pitch = market.pitches[t.no];
    if (!from || Math.hypot(pitch.x - x, pitch.z - z) > SEEN) return;
    const y = height(pitch.x, pitch.z);
    const [a, b, c] = place(pitch, from);
    for (let k = 0; k < FEW; k++) out.push([STEAM, a, y + b, c, .1 + .06 * from[3], .55 * from[3], k / FEW, 1.5]);
    if (t.kind !== 'popper' || !bursting(t)) return;
    const [d, e, f] = place(pitch, MOUTH);
    for (let k = 0; k < CLOUD; k++) out.push([STEAM, d, y + e, f, .34, 1, k / CLOUD, 2.4]);
  });
  return out;
}

export function createSteam(THREE, scene) {
  let air = null;
  return {
    show(list, x, z, seconds) {
      if (!list.length) {
        if (air) air.mesh.visible = false;
        return;
      }
      air ||= createAir(THREE, 120);
      if (!air.mesh.parent) { air.mesh.name = 'fivedays-steam'; scene.add(air.mesh); }
      const [ox, oz] = [Math.round(x), Math.round(z)];
      air.mesh.position.set(ox, 0, oz);
      air.mesh.updateMatrixWorld();
      for (const p of list) { p[1] -= ox; p[3] -= oz; }
      air.show(list);
      air.U.uAirT.value = seconds;
    },
    /** Every frame */
    step(seconds, night) {
      if (!air) return;
      air.U.uAirT.value = seconds;
      air.U.uAirNight.value = night;
    },
    dispose() { air?.dispose(); air = null; },
  };
}

// Dadaepo: fences of split bamboo that hold the blown sand on both beaches, the two rows of boulders beside the stream on the east beach,
//   and the Sunset Fountain.
//   Places read by eye from an aerial view (reference only). Fountain: a round floor 60 m across, water up to 55 m, music show April to
//   October at 20:00 (19:30 from September) and an hour later again at weekends, low play jets May to September at 14, 15, 16 and 17 h,
//   20 minutes each, closed on Mondays (https://www.ktriptips.com/kor/tourspot/769761).
//   ESTIMATES: height of fences and boulders, pattern of the floor, number and place of the jets.
import { gameNow } from '../lib/game-day.js';
import { rnd } from './site-kit.js';
import { boulders, sandFence } from './busan-beach-parts.js';
import { plantPines } from './busan-beach-pines.js';

const { PI, cos, sin, floor } = Math;
export const FENCES = [
  [[175376.2, 279711.9], [175385.2, 279719.5]], [[175407, 279737.5], [175422.4, 279752.3]], [[175425.4, 279767.9], [175436.1, 279777.2]],
  [[175455.5, 279782.8], [175473.2, 279800.8], [175489.8, 279815], [175504.5, 279827.6]], [[175511.8, 279844.2], [175523.4, 279855.9]],
  [[175538.8, 279859.3], [175556.1, 279875.4], [175576.4, 279895.4]],
  // east beach
  [[175727.4, 279679.7], [175723.4, 279656.6], [175721.5, 279632.2], [175722.7, 279603], [175725.1, 279583.5], [175730.5, 279559.1], [175738.8, 279534.8], [175749.4, 279511.6], [175760.1, 279493.4], [175770.7, 279479.2], [175781.4, 279466.1], [175793.9, 279452.4]],
  [[175816.2, 279433.7], [175832.3, 279420.8], [175847.7, 279410], [175864.2, 279398.3], [175883.2, 279385.7], [175902.1, 279375.9], [175921, 279367.9]],
];
export const GROINS = [[[175801.2, 279448.7], [175806.2, 279455.6], [175818.1, 279471]], [[175809.8, 279442.1], [175815.7, 279448.3], [175828.3, 279461.2]]];
export const FOUNTAIN = { x: 175531.9, z: 279521.1, r: 30 };
/** What the fountain does: 'show', 'play' or null. t: the moment (ms), h: the hour of the game's clock */
export function fountainMode(t, h) {
  const d = new Date(t + 9 * 36e5), mo = d.getUTCMonth() + 1, wd = d.getUTCDay();
  if (wd === 1 || mo < 4 || mo > 10) return null;
  const first = mo >= 9 ? 19.5 : 20, on = a => h >= a && h < a + 1 / 3;
  if (on(first) || (wd === 0 || wd === 6) && on(first + 1)) return 'show';
  return mo >= 5 && mo <= 9 && [14, 15, 16, 17].some(on) ? 'play' : null;
}
/** Jets of a mode for app-ext/fountains.js, heights in metres. at: from the middle of the fountain */
export function fountainJets(mode, ground) {
  const { x, z } = FOUNTAIN, jets = [], hue = [[1, .3, .45], [1, .7, .25], [.35, 1, .5], [.3, .6, 1], [.75, .4, 1]];
  const ring = (n, r, h, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * 2 * PI, u = r * cos(a), v = r * sin(a); jets.push({ at: [x + u, ground(x + u, z + v) + .12, z + v], h, phase: i * (mode === 'show' ? 2.1 : 3.7), still: .3, glow: hue[(i + floor(r)) % 5], splash: .6 }); } };
  if (mode === 'show') { ring(1, 0, 55); ring(6, .6, 48); ring(6, 1.3, 40, .5); ring(16, 7, 26); ring(24, 14, 14, .5); ring(36, 22, 7); } else { ring(12, 9, 1.4); ring(20, 16, 1.9, .5); }
  return jets;
}
function floorOf(K, ground) {
  const { x, z } = FOUNTAIN, N = 40, R = [0, 2.5, 6, 6.6, 12, 12.6, 18.4, 19, 24, 30], stone = [0x8d857b, 0x81796f, 0x57534f, 0x978c7e, 0x57534f, 0x8a7d6f, 0x57534f, 0x978c7e, 0x756e66];
  const p = (r, i) => { const a = i / N * 2 * PI, u = x + r * cos(a), v = z + r * sin(a); return [u, ground(u, v) + .09, v]; };
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < N; i++) K.tone(.94 + .1 * rnd(i, k), () => R[k] ? K.quad(p(R[k], i + 1), p(R[k + 1], i + 1), p(R[k + 1], i), p(R[k], i), stone[k]) : K.tri(p(0, 0), p(R[1], i + 1), p(R[1], i), stone[k]));
}
/** The steel head in the middle and the rings of nozzles */
function headOf(K, ground) {
  const { x, z } = FOUNTAIN;
  const y = ground(x, z); K.lathe(x, z, [[2.4, y], [2.2, y + .35], [1.2, y + .6], [0, y + .7]], 0x8f979a, { n: 14 });
  K.near(() => { for (const [n, r, o] of [[16, 7, 0], [24, 14, .5], [36, 22, 0]]) for (let i = 0; i < n; i++) { const a = (i + o) / n * 2 * PI, u = x + r * cos(a), v = z + r * sin(a); K.cyl(u, ground(u, v) + .09, v, .16, .1, 0x858d90, { n: 6 }); } });
}

const clock = () => { const g = globalThis.__game, t = gameNow(), h = g?.hour ?? g?.clockH?.(); return fountainMode(t, Number.isFinite(h) ? h : (t / 36e5 + 9) % 24); };
export const site = {
  id: 'beach-dadaepo', x: 175580, z: 279640, show: 900, near: 170,
  probes: [[175380, 279716], [175473, 279800], [175556, 279875], [175725, 279600], [175780, 279468], [175880, 279388], [175532, 279521], [175400, 279660]],
  *build(K, { ground }) {
    for (let i = 0; i < FENCES.length; i++) { sandFence(K, ground, FENCES[i], i); yield; }
    GROINS.forEach((g, i) => boulders(K, ground, g, i * 7)); yield;
    floorOf(K, ground);
    headOf(K, ground);
  },
  after(mesh, THREE) {
    const g = globalThis.__game, ground = g?.heightAt, fell = plantPines(g, ground); let jets = null, mode = null, at = 0, gone = false;
    // a park path of the map runs through the fountain: the place is pulled forward a little, so that its floor lies over the path
    const own = mesh.material, over = mesh.material = own.clone();
    Object.assign(over, { onBeforeCompile: own.onBeforeCompile, customProgramCacheKey: own.customProgramCacheKey, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
    // The water is made when a show begins and given back when it ends
    const turn = async () => {
      const now = clock(); if (now === mode) return;
      mode = now; jets?.dispose(); jets = null; if (!now) return;
      const { jetField } = await import('../app-ext/fountains.js'); if (gone || mode !== now) return;
      jets = jetField(THREE, mesh.parent, fountainJets(now, ground), 700);
    };
    mesh.onBeforeRender = () => { const t = performance.now(); if (t > at) { at = t + 2000; turn().catch(() => { mode = null; }); } };
    mesh.geometry.addEventListener('dispose', () => { gone = true; jets?.dispose(); over.dispose(); fell(); });
  },
};

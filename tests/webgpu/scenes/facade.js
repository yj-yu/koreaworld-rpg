// Walls, window glass and shop bands with the shipped shader text.
import landmarks from './facade-landmark.js';
import { blocks, camera, converted, daylight, steady, streetMaterials } from './facade-kit.js';

const PLAIN = [[.62, .55, .42], [.5, .52, .55], [.45, .3, .22], [.7, .7, .68], [.3, .36, .5]];
const row = (c, i) => ({ x: i * 16 - 32, z: -14, w: 12, d: 9, h: 20 + i * 7, c, tag: i % 2 });

const street = kind => async T => {
  // A shop row with known opening hours: bays closed, open and unknown in turn, packed as in the chunk worker.
  const known = new Float32Array(new Int32Array([1 << 30 | 0b01100100100100100110]).buffer)[0];
  const { u, make } = await streetMaterials(T), scene = new T.Scene();
  const list = PLAIN.map(row).map((r, i) => kind === 'shop' && i === 2 ? { ...r, c: [known, r.c[1], r.c[2]] } : r), wild = PLAIN.map((c, i) => ({ ...row(c, i), z: -60, detail: i === 0 ? -6000 : i === 1 ? .5 : 6000 + i % 3 * 1000 + (i - 1) % 9 * 10 }));
  scene.add(new T.Mesh(blocks(T, [...list, ...wild]), converted(T, make(kind))));
  daylight(T, scene);
  const near = camera(T, [4, 2, 1], [0, 5, -14], 65), mid = camera(T, [-10, 22, 40], [4, 12, -20]), far = camera(T, [40, 60, 260], [0, 10, -20], 35);
  const set = (night, wet = 0, trace = 0, clad = 0, block = 0, open = 0) => () => { u.uRelief.value.fill(open ? 0xffffffff : 0); steady.value = 0; u.uNight.value = night; u.uWet.value = wet; u.uSnow.value = wet > .5 ? .6 : 0; u.uTrace.value = trace; u.uFacadeFill.value = night * .04; u.uCladding.value = clad; u.uBlockMix.value = block; };
  // The brick relief of the wall is as fine as a pixel here, see steadySlopes. Three views keep the live slopes.
  const calm = f => () => { f(); steady.value = kind === 'wall' ? 1 : 0; };
  return { scene, views: [['near day', near, calm(set(0))], ['near day, scans', near, set(0, 0, 2, 1, 1)], ['near night', near, calm(set(1))], ['wet and snow', mid, set(0, .9, 2)], ['mid day', mid, calm(set(0))], ['mid night', mid, calm(set(1))], ['far dusk', far, set(.6)], ...(kind === 'wall' ? [['openings cut', near, calm(set(0, 0, 0, 0, 0, 1))]] : [])] };
};
export default { ...landmarks, wall: street('wall'), glass: street('glass'), shop: street('shop') };

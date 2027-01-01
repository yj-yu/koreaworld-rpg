import { nightMap } from './night-map.js';

export function geometry(THREE, { head, pos, normal, color, bone, weight, index, lamps }) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 4, true));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4, true));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return { geo, night: nightMap(THREE, geo, head.n, lamps) };
}

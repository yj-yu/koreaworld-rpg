// The game makes a new picture of the sky for reflections whenever the sun or the clouds have moved a little. Three
// ties every shader to that one texture and would build all of them again each time, which held the game for 0.7 s.
// Here each scene keeps one node, and only the texture in it changes.
import { cubeTexture } from 'three/tsl';

const own = new WeakMap();
// Returns true when objects have to look at the new texture.
export function keepEnvironment(scene) {
  const map = scene?.isScene ? scene.environment : null;
  let node = own.get(scene);
  if (scene.environmentNode && scene.environmentNode !== node) return false; // chosen by somebody else
  if (!map?.isCubeTexture) { if (node) scene.environmentNode = null; return false; }
  if (!node) own.set(scene, node = cubeTexture(map));
  scene.environmentNode = node;
  if (node.value === map) return false;
  node.value = map;
  return true;
}

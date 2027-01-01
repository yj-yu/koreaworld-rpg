// One still thing outdoors that belongs to a museum, built in small steps on the ground of the game and built again when finer ground has come in under it.
import { sculpt } from '../nature/kit.js';

/** at: { x, z, yaw, foot: [x, z] where the ground is read }; shape: function* (S, base) of sculpt() at that spot */
export function createOutside(K, name, { x, z, yaw = 0, foot = [x, z] }, shape) {
  const { THREE: T } = K, mat = new T.MeshLambertMaterial({ vertexColors: true }), ground = () => K.G().heightAt(...foot);
  let job = null, mesh = null, base = 0;
  function* build() {
    base = ground();
    const S = sculpt().at(x, base, z, yaw);
    yield* shape(S, base);
    const o = S.done(x, z), geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(o.p, 3)); geo.setAttribute('normal', new T.BufferAttribute(o.v, 4, true)); geo.setAttribute('color', new T.BufferAttribute(o.c, 4, true));
    geo.computeBoundingSphere();
    mesh = new T.Mesh(geo, mat);
    mesh.name = name; mesh.position.set(x, 0, z); mesh.castShadow = mesh.receiveShadow = true;
    K.scene.add(mesh); mesh.updateMatrixWorld();
  }
  function clear() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); } mesh = job = null; }
  return {
    get mesh() { return mesh; }, get base() { return base; },
    step() { if (!mesh) (job ||= build()).next(); },
    clear,
    settle() { if (mesh && Math.abs(ground() - base) > .3) clear(); },
    dispose() { clear(); mat.dispose(); },
  };
}

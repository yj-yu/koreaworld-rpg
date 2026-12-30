// Outside the bundle, which is full (public/app-ext/flight-fx.js starts it). Seen from high up, the near ground is
// drawn after the building walls, so ground that a wall hides fails the depth test and its shader does not run.
//
// The near ground and the walls share one draw order (1, src/streamer.js), and three then sorts by material id: the
// ground, the older material, is shaded first and every wall is shaded on top of it. From the air the ground under and
// behind the walls is a large part of the picture. Timed in turns on one page (Hwaseong, Gangnam, Busan), the later
// ground saves 0.2 to 2 ms of a frame from 110 m up. Lower down a wall hides little ground while its foot runs under
// the ground, and among Gangnam's towers at 70 m the later ground cost 0.1 ms: there nothing changes.
// The picture stays the same, but for single pixels along the foot of a wall where both have one depth: there the
// later of the two wins.

// Draw order of the near ground in the opaque pass: with the walls, or after them. The far overview ground is 2.
export const GROUND_ORDER = [1, 1.5];
// Whether the near ground is drawn after the walls, from the camera's height over the ground in metres. It switches on
// above 100 m and off below 90 m, so a camera that hovers at one height does not flip it every frame.
export const groundAfterWalls = (was, height) => height > (was ? 90 : 100);

/** Starts the switch. It reads the game (camera height, pool pages) just before the main picture is drawn. */
export function groundOrder(scene, game = () => globalThis.__game) {
  const before = scene.onBeforeRender;
  let late = false, seen = 0, tick = 0;
  scene.onBeforeRender = function (renderer, s, camera, ...rest) {
    before.call(this, renderer, s, camera, ...rest);
    if (!camera.userData.main || !renderer.isWebGLRenderer) return;
    const g = game(), root = g?.streamer?.root;
    if (!root) return;
    const e = camera.matrixWorld.elements, on = groundAfterWalls(late, e[13] - g.heightAt(e[12], e[14]));
    // On foot there is nothing to do. High up, pages made since the last look still have the order of their material.
    if (on === late && (!on || root.children.length === seen && ++tick & 31)) return;
    late = on; seen = root.children.length;
    // The ground pages of the pool: its material carries an order and is not the wall material.
    const wall = g.streamer.mats.wall, order = GROUND_ORDER[+on];
    for (const m of root.children) if (m.isBatchedMesh && m.material !== wall && m.material.userData.ro) m.renderOrder = order;
  };
}

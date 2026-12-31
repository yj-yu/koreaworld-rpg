// Rooms with a scene of their own (museums, caves, homes, halls) have lamps of their own, so the same materials need other shaders there.
// Drawn before the driver has built them, the first picture of the room stops the whole page: 4 to 25 s on a first visit on Windows, where a
// shader takes seconds to build. A room orders them here while its curtain is closed and opens it when they are built. The page goes on meanwhile.
import { loadRoom } from '../ui/room-transition.js';

export const PATIENCE = 1200;   // ms behind the bare curtain before the loading screen says what is going on
const sleep = ms => new Promise(done => setTimeout(done, ms));

const drawn = root => { const list = []; root?.traverseVisible?.(o => { if (o.material && (o.isMesh || o.isSprite || o.isPoints || o.isLine)) list.push(o); }); return list; };
// One material can need several programs: for a plain mesh, an instanced one, one with a colour for each copy and a body with bones
const kind = o => [].concat(o.material).map(m => m.uuid).join() + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh + !!o.isBatchedMesh;
// The people of the street come along into the room, the player among them. They are drawn as one crowd (people/stage.js)
const crowd = async () => globalThis.__game?.avatar?.realistic ? (await import('../people/stage.js')).stageNow() : null;

/**
 * Orders the shaders of `scene` seen by `camera` and waits until they are built. Gives back false when the visit was called off.
 *   guests   objects that stand in another scene now and will be drawn in the room, the player for one
 *   people   false for a picture without people in it
 *   layer    the camera layer of the room, where it has one
 *   into     colour space of the picture it is drawn into, when that is not the screen ('srgb-linear'), with T, the three namespace
 *   quit     asked again and again: true ends the wait
 *   name     of the room: a longer wait then shows the loading screen, which can be called off
 *   limit    ms, for a driver that never answers
 */
export async function roomShaders(renderer, scene, camera, { guests = [], people = true, layer = null, into = null, quit = null, name = '', limit = 60000, T = null } = {}) {
  // WebGPU builds its pipelines in the background by itself, and three without compile() has nothing to order with
  if (!renderer?.isWebGLRenderer || !renderer.compile || !renderer.properties) return !quit?.();
  const eye = camera.clone(false), seen = new Set(), programs = new Set(), t0 = performance.now(); let t = t0;
  if (layer != null) eye.layers.set(layer);
  const target = into && T ? new T.WebGLRenderTarget(1, 1, { colorSpace: into, depthBuffer: false }) : null;
  const order = o => {
    const was = renderer.getRenderTarget?.() ?? null; if (target) renderer.setRenderTarget(target);
    let made; try { made = renderer.compile({ traverse: f => f(o), traverseVisible() {}, layers: o.layers }, eye, scene); } finally { if (target) renderer.setRenderTarget(was); }
    for (const m of made || []) { const q = renderer.properties.get(m); for (const p of q.programs?.size ? q.programs.values() : [q.currentProgram]) if (p?.isReady) programs.add(p); } // glass has one for each side
  };
  function* orders(stage) {
    for (const o of [scene, ...guests].flatMap(drawn)) { const k = kind(o); if (!seen.has(k)) { seen.add(k); order(o); yield; } }
    if (stage) yield* stage.lit(scene, order);
  }
  const stage = people ? await crowd() : null; await stage?.light?.(); if (quit?.()) { target?.dispose(); return false; }
  t = performance.now();
  try {
    // Putting the text of a shader together takes a while too: 6 ms at a time
    for (const _ of orders(stage)) if (performance.now() - t > 6) { await sleep(0); if (quit?.()) return false; t = performance.now(); }
  } finally { target?.dispose(); }
  // Without the extension the driver cannot say when it is done. It works through the orders during a short wait
  if (!renderer.extensions?.has?.('KHR_parallel_shader_compile')) { if (programs.size) await sleep(150); return !quit?.(); }
  // A question can hold the page while the driver is busy with another shader: one at a time, and less often the longer it takes
  let pause = 16;
  const wait = async (until, live) => {
    while (!quit?.() && live() && performance.now() < until) {
      let open = false;
      for (const p of programs) { if (!p.isReady()) { open = true; break; } programs.delete(p); }
      if (!open) return true;
      await sleep(pause); pause = Math.min(100, pause * 1.3);
    }
    return !quit?.() && live() && performance.now() >= t0 + limit;
  }, on = () => true;
  if (await wait(name ? Math.min(t0 + limit, performance.now() + PATIENCE) : t0 + limit, on)) return true;
  if (!name || quit?.()) return false;
  let begun = false;
  try { return await loadRoom('room', name, live => { begun = true; return wait(t0 + limit, live || on); }) || !begun && await wait(t0 + limit, on); } // another loading screen is up already
  catch { return false; }                                                                                                                       // called off there
}

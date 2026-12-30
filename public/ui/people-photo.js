// Still pictures of the realistic people: citizen portraits, the ID photo and the wardrobe's thumbnails. One light and one
// lens for all of them, so a person looks the same on every screen.
import { readTarget, whenRead } from './read-target.js';

const LIGHTS = [[-1.5, 1.7, 2.6, 0xfff1e2, 1.6], [2.6, .8, 1.6, 0xe6efff, .5], [2.2, 2.4, -2.8, 0xfff0dc, .5], [-2.6, 1.6, -2.4, 0xdce8ff, .4]];          // key, fill, two from behind for the hair
// view: how many metres of an ordinary grown-up the picture is high, and where the eyes sit in it (0 bottom, 1 top)
export const VIEWS = { eyes: { high: .074, at: .5, look: 0 }, face: { high: .36, at: .565, yaw: .2 }, id: { high: .43, at: .6 }, half: { high: .96, at: .835, yaw: .3 }, full: { high: 1.92, at: .885, yaw: .24 } };

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4)), shown = x => 255 * (x <= .0031308 ? x * 12.92 : 1.055 * Math.min(1, x) ** (1 / 2.4) - .055);

export function lightRoom(T, scene, k = 1) {
  scene.add(new T.HemisphereLight(0xf7f8ff, 0xb9aea6, 1.75 * k));
  for (const [x, y, z, colour, strength] of LIGHTS) { const l = new T.DirectionalLight(colour, strength * k); l.position.set(x, y, z); scene.add(l); }
}

// The highest point of hair and hat, metres above the eyes. A sample of the points is enough to frame a picture.
function crown(T, person, eyes) {
  const v = new T.Vector3(); let top = eyes.y + .1;
  person.group.traverse(o => { if (!o.isSkinnedMesh || !/^(hair|props|worn)/.test(o.name)) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += Math.max(1, n >> 9)) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (v.y > top) top = v.y; } });
  return top - eyes.y;
}

// The game hides whatever is new in the scene until its shaders are ready (src/zero-hitch.js): `visible` then always answers false.
// Writing that answer back later would hide the person for good. Such a body is shown here and stays shown. Gives back what to restore.
export function unveil(obj) {
  const held = !!Object.getOwnPropertyDescriptor(obj, 'visible')?.get, seen = held || obj.visible;
  if (held) delete obj.visible;
  obj.visible = true; return seen;
}

// Nobody blinks or glances aside while the picture is taken. Gives back the way to the living face.
export function holdStill(face) {
  const life = face?.uniforms?.uLife?.value, was = life?.[3]; if (was === undefined) return () => {};
  face.lively(0); return () => face.lively(was);
}

// The studio has lights of its own, so every material needs one more shader. Asking for them ahead and waiting here keeps the picture
// from stopping the game while the graphics driver builds them. On a first visit the driver has the whole city to build and comes to these
// after half a minute: a picture taken before that held the page for 2.3 s, so the wait is as long as the one of the city
// (src/zero-hitch.js, BUILDING). The game also reads the finished shaders in for us, a few in each frame. Without a way to ask the driver
// it waits a moment instead: the graphics process links them meanwhile, and the picture then takes 5 ms a shader, not 15 (ten shaders in
// one frame on a phone).
export async function warm(T, renderer, actor, most = 120000) {
  if (!renderer.info?.programs || !renderer.compile) return;
  const ask = !!renderer.extensions?.has?.('KHR_parallel_shader_compile'), game = globalThis.__game, ready = game?.renderer === renderer && game.zeroHitch?.programReady || (p => p.isReady());
  const scene = new T.Scene(), obj = actor.obj, parent = obj.parent, old = renderer.getRenderTarget(), target = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace }), before = new Set(renderer.info.programs), left = new Set();
  // also what an earlier picture ordered and the driver still has not finished
  try { lightRoom(T, scene); scene.add(obj); renderer.setRenderTarget(target); for (const m of renderer.compile(scene, new T.PerspectiveCamera()) || []) { const p = renderer.properties?.get(m).currentProgram; if (p) left.add(p); } }
  finally { renderer.setRenderTarget(old); target.dispose(); if (parent) parent.add(obj); else obj.removeFromParent(); }
  let fresh = 0; for (const p of renderer.info.programs) if (!before.has(p)) { left.add(p); fresh++; }
  if (!ask) { if (fresh) await new Promise(r => setTimeout(r, 150)); return; }
  for (const t0 = performance.now(); ;) {
    for (const p of left) if (!renderer.info.programs.includes(p) || ready(p)) left.delete(p);
    if (!left.size || performance.now() - t0 >= most) return;
    await new Promise(r => setTimeout(r, 50));
  }
}

// actor: what stage.solo() or makeDouble(raw, { alone: true }) gives. It must not be in the game's scene.
export function photograph(T, renderer, actor, canvas, { view = 'half', background = null, yaw = VIEWS[view].yaw || 0 } = {}) {
  const V = VIEWS[view], width = canvas.width, height = canvas.height, ctx = canvas.getContext('2d'); if (!ctx || !width || !height) return null;
  const scene = new T.Scene(), obj = actor.obj, was = { parent: obj.parent, yaw: obj.rotation.y, at: obj.position.clone(), seen: unveil(obj) }, image = ctx.createImageData(width, height);
  const old = renderer.getRenderTarget(), auto = renderer.autoClear;
  // four samples a pixel each way: strands of hair are thinner than a pixel
  const k = width * height > 3e5 ? 2 : 3, W = width * k, H = height * k, target = new T.WebGLRenderTarget(W, H, { colorSpace: T.SRGBColorSpace });
  const wake = holdStill(actor.person.face);
  try {
    lightRoom(T, scene); scene.add(obj); obj.position.set(0, 0, 0); obj.rotation.y = yaw; obj.updateMatrixWorld(true);
    const eyes = new T.Box3().setFromObject(actor.person.group.getObjectByName('eyes'), true).getCenter(new T.Vector3()), size = Math.max(.62, (actor.look.height || 1.65) / 1.68);
    const small = view === 'full' || view === 'half' ? size : .5 + .5 * size, over = view === 'eyes' ? 0 : crown(T, actor.person, eyes), high = Math.max(V.high * small, (over + .02) / (1 - V.at));
    const cam = new T.PerspectiveCamera(view === 'full' ? 14 : 17, width / height, .05, 40), away = high / 2 / Math.tan(cam.fov * Math.PI / 360), y = eyes.y + (.5 - V.at) * high;
    cam.position.set(view === 'full' ? 0 : eyes.x, y + (view === 'full' ? .12 : .02), away + (view === 'full' ? 0 : eyes.z)); cam.lookAt(cam.position.x, y, 0);
    // Strands of hair leave their own coverage in the alpha of the target, so it cannot tell what is see-through. Without a
    // background the picture is taken before black and before white instead: where both agree there is somebody.
    renderer.autoClear = true; renderer.setRenderTarget(target);
    const take = colour => { scene.background = new T.Color(colour); renderer.clear(); renderer.render(scene, cam); return readTarget(renderer, target, W, H, new Uint8Array(W * H * 4)); };
    return whenRead([take(background ?? 0x000000), background == null ? take(0xffffff) : null], (dark, light) => {
      const out = image.data, all = k * k;
      for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
        let r = 0, g = 0, b = 0, gap = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) { const o = ((H - 1 - j * k - v) * W + i * k + u) * 4; r += LINEAR[dark[o]]; g += LINEAR[dark[o + 1]]; b += LINEAR[dark[o + 2]]; if (light) gap += LINEAR[light[o + 1]] - LINEAR[dark[o + 1]]; }
        const o = (j * width + i) * 4, a = Math.min(1, Math.max(0, 1 - gap / all)); if (a > .004) { out[o] = shown(r / all / a); out[o + 1] = shown(g / all / a); out[o + 2] = shown(b / all / a); out[o + 3] = a * 255; }
      }
      ctx.putImageData(image, 0, 0); return image;
    });
  } finally {
    wake(); renderer.setRenderTarget(old); renderer.autoClear = auto; target.dispose();
    obj.position.copy(was.at); obj.rotation.y = was.yaw; obj.visible = was.seen; if (was.parent) { was.parent.add(obj); obj.updateWorldMatrix(true, true); } else obj.removeFromParent();
  }
}

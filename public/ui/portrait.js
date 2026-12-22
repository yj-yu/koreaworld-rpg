// Render one still per selection with the game renderer so the face atlas is shared.
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { readTarget, whenRead } from './read-target.js';

export async function portrait(game, canvas, citizen, thumbnail) {
  const T = game.THREE, renderer = game.renderer;
  const mgr = game.avatar?.makeDouble ? game.avatar : await game.ensureAvatar();
  const stillNeeded = () => canvas.isConnected;
  const actor = await mgr.makeDouble(citizen ? citizenAvatar(citizen) : mgr.profile, { stillNeeded, alone: true, id: citizen?.uuid, age: +citizen?.age || undefined });
  if (!actor) { if (stillNeeded()) throw Error('no avatar double'); return; }
  const width = canvas.width = thumbnail ? 134 : 536, height = canvas.height = thumbnail ? 200 : 800;
  if (actor.person) { // the realistic people (?people=1 for now)
    try { const { photograph } = await import('./people-photo.js'); if (stillNeeded()) await photograph(T, renderer, actor, canvas, { view: 'half' }); } finally { actor.dispose(); }
    return;
  }
  const target = new T.WebGLRenderTarget(width, height, { colorSpace: T.SRGBColorSpace });
  const original = renderer.getRenderTarget(), clear = renderer.getClearColor(new T.Color());
  const alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
  let drawn;
  try {
    const scene = new T.Scene(), obj = actor.obj;
    scene.add(obj, new T.HemisphereLight(0xfff3ed, 0xb5c9ed, 1.69));
    for (const [x,y,z,tint,intensity] of [[3,4,3,0xfff1d5,1.67],[-4,1,-2,0xadd8ff,3.09],[2,2,-4,0xffd093,2.6]]) {
      const light = new T.DirectionalLight(tint, intensity);
      light.position.set(x,y,z);
      scene.add(light);
    }
    obj.rotation.y = .34;
    obj.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(obj, true), center = box.getCenter(new T.Vector3());
    const h = (box.max.y - box.min.y) * .54;
    center.set(0, box.max.y - h * .46, center.z);
    const cam = new T.PerspectiveCamera(19, width / height, .01, 80);
    cam.position.copy(center);
    cam.position.z += h / 2 / Math.tan(cam.fov * Math.PI / 360);
    cam.lookAt(center);
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0,0);
    renderer.clear();
    renderer.render(scene, cam);
    const pixels = new Uint8Array(width * height * 4);
    drawn = whenRead([readTarget(renderer,target,width,height,pixels)], () => {
      const ctx = canvas.getContext('2d'), image = ctx.createImageData(width,height);
      for (let i = 0; i < height; i++) {
        const offset = (height - i - 1) * width * 4;
        image.data.set(pixels.subarray(offset,offset + width * 4), i * width * 4);
      }
      ctx.putImageData(image,0,0);
    });
  } finally {
    renderer.setRenderTarget(original);
    renderer.setClearColor(clear, alpha);
    renderer.autoClear = auto;
    target.dispose();
    actor.dispose();
  }
  await drawn;
}

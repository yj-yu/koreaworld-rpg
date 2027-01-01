// Naksan Park, the way along the Seoul City Wall and Ihwa mural village. Shapes: naksan-build.js, shop fronts: naksan-signs.js, people and play: naksan-life.js, places: naksan-line.js.
import { build, material, noise, lampLight, flood, floodWall } from './naksan-build.js';
import { shops, covers } from './naksan-signs.js';
import { life } from './naksan-life.js';
import { boards } from '../markets/kit/signs.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { holdFloor } from '../markets/floor.js';
import { createPictures } from '../people/pictures.js';
import { nightOf } from './market-table.js';

// A smooth walking surface for each stair, as at Namsan beacon tower.
// Add both when the square arrives and remove these exact entries on exit.
export function holdStairs(collider, ramps) {
  if (!collider || !ramps.length) return;
  const reg = solidsOf(collider);
  const entries = ramps.map(({ x, z, ux, uz, top, bottom, half, start, end, length }, i) => {
    const pts = [[-half, 0], [half, 0], [half, length], [-half, length]];
    const q = reg.add([{ pts, low: bottom - top - .5, top: 0, rise: [start, 0, end, bottom - top] }], 'site', 'naksan-stairs-' + i);
    reg.move(q, x, top, z, ux, uz);
    return q;
  });
  return () => { for (const q of entries) reg.remove(q); };
}

export function create(K) {
  let freeStairs;
  const { THREE } = K, glow = { value: 0 }; let dead = false, job = null, meshes = [], tex = null, wait = 0, made = null, listed = null, all = null, signs = null, off = null, slow = 0;
  const P = () => K.G().st.pos, ready = () => { const S = K.G().streamer, c = S?.collider, p = P(), cx = Math.floor(p.x / 500), cz = Math.floor(p.z / 500); return c?.roadAt && S.isChunkLoaded?.(cx, cz) && [[5, -4], [5, -3], [5, -2]].filter(([x, z]) => S.isChunkLoaded(x, z)).length > 1; };
  async function start() {
    job = 'wait'; const renderer = K.renderer || K.G().renderer, phone = !!K.G().mobile?.enabled, pictures = createPictures({ THREE, renderer, base: new URL('../textures/', import.meta.url).href, phone });
    const steps = await pictures.levels('naksan', { half: phone }).finally(() => pictures.dispose()); if (dead) return;          // packed for the graphics chip, half size on a phone
    tex = Object.assign(new THREE.Texture(), { flipY: false, generateMipmaps: false, minFilter: 1008, anisotropy: 8, unpackAlignment: 1, colorSpace: THREE.SRGBColorSpace, name: 'naksan', mipmaps: steps, image: { data: steps[0].data, width: steps[0].width, height: steps[0].height }, isCompressedTexture: !!pictures.kind, isDataTexture: !pictures.kind, format: pictures.kind ? pictures.format : THREE.RGBAFormat });
    tex.onUpdate = () => { if (renderer.writeLayer) return; for (const l of steps) l.data = null; tex.image.data = null; }; tex.needsUpdate = true;
    job = all_(K.kst().getUTCMonth() > 10 || K.kst().getUTCMonth() < 3);
  }
  function* all_(winter) {
    const m = yield* build(K, tex, { winter }); yield* lampLight(THREE, m.first, m.lamps); put(m.first);
    freeStairs = holdStairs(K.G().streamer.collider, m.ramps);
    yield; const shop = yield* shops(K, m.dress, { noise }); put(m.finish()); yield;
    K.G().streamer.collider.addExtra?.(listed = m.solids); signs = boards(K, shop.boards); off = holdFloor(K.scene, covers); yield; all = life(K, shop); return m;
  }
  function put(mesh) { mesh.material.dispose(); mesh.material = material(THREE, tex, glow, !meshes.length); K.show(mesh); meshes.push(mesh); }
  function work() { const end = performance.now() + 5; while (job.next && performance.now() < end) { const r = job.next(); if (r.done) { made = r.value; job = 'done'; } } }
  return {
    get state() { return { made, meshes, glow, life: all, signs }; },
    near(x, z, out) { all?.near(x, z, out); },
    destination: () => all?.destination() || null,
    step(dt) {
      if (dead) return;
      if (!job) { if ((wait -= dt) < 0) { wait = .5; if (ready()) start().catch(e => { console.warn('[naksan]', e); job = null; wait = 15; }); } return; }
      if (job.next) { work(); return; } if (!made) return;
      glow.value += (nightOf() - glow.value) * Math.min(1, dt * 2); flood(glow.value); all?.step(dt);
      if ((slow -= dt) < 0) { slow = 2; if (glow.value > .02 || nightOf() > .02) floodWall(K.scene); }          // the pieces of the wall stream in and out
    },
    dispose() { dead = true; flood(0); all?.dispose(); signs?.dispose(); off?.(); freeStairs?.(); if (listed) K.G()?.streamer?.collider?.removeExtra?.(listed); for (const m of meshes) K.drop(m); meshes = []; tex?.dispose(); },
  };
}
